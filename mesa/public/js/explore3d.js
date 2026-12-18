// Mapa 3D explorável: o navegador olha a imagem do mapa (de graça, sem IA paga) e monta um mundo 3D
// grande em cima dela. Paredes escuras viram muros, água afunda e brilha, verde-escuro vira floresta,
// verde-claro vira grama, laranja forte vira lava. O chão usa a própria imagem, então fica fiel ao mapa.
// Cada jogador anda com o próprio boneco (pulinhos), olha em volta e, no combate, ataca.
import * as THREE from './vendor/three.module.min.js';
import { buildMini } from './mini3d.js';
import { h, $, toast } from './util.js';
import { sfx } from './sounds.js';
import { qualityConfig } from './settings.js';
import { T, PROPS, sampleImage, buildTerrain } from './mapmodel.js';
import { buildProps } from './mapprops.js';
import { fetchGlb, fitModel } from './modelmap.js';
import { buildWalk } from './modelwalk.js';

export { T };

const CELL = 1.6;          // um quadrado da grade = 1,6 no mundo (o boneco tem ~1 de altura: o mapa fica grande)
const WALL_H = 2.5;
const HOUSE_H = 3.2;
const WALK = 2.6 * CELL;   // velocidade andando (por segundo)
const RANGED = ['arco', 'pistola', 'varinha', 'cajado'];
const COARSE = matchMedia('(pointer: coarse)').matches;

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
// número "aleatório" fixo por posição: todo mundo vê as mesmas árvores no mesmo lugar
const hash = (x, y, k = 0) => { let n = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
}

// Altura do chão em cada amostra (a água afunda, a grama ondula de leve), suavizada
function heights(grid) {
  const { cols, rows, cls } = grid;
  let hgt = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const c = cls[y * cols + x];
    hgt[y * cols + x] = c === T.WATER ? -0.55 : c === T.LAVA ? -0.2
      : c === T.GRASS || c === T.FOREST ? vnoise(x / 9, y / 9) * 0.35 + vnoise(x / 3, y / 3) * 0.06
      : c === T.SNOW ? vnoise(x / 7, y / 7) * 0.25 : c === T.SAND ? vnoise(x / 11, y / 11) * 0.18 : c === T.ROAD ? -0.02 : 0;
  }
  for (let pass = 0; pass < 2; pass++) {
    const nh = new Float32Array(hgt.length);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let s = 0, k = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = Math.min(cols - 1, Math.max(0, x + dx)), yy = Math.min(rows - 1, Math.max(0, y + dy));
        s += hgt[yy * cols + xx]; k++;
      }
      nh[y * cols + x] = s / k;
    }
    hgt = nh;
  }
  return hgt;
}

function loadImage(src) {
  return new Promise((ok, fail) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => fail(new Error('Não consegui abrir a imagem do mapa'));
    im.src = src;
  });
}

function textSprite(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(250, g.measureText(text).width + 28);
  g.fillStyle = 'rgba(20,14,8,0.72)'; g.beginPath(); g.roundRect?.(128 - w / 2, 10, w, 44, 22); g.fill();
  g.fillStyle = color || '#fff4e2'; g.fillText(text, 128, 33, 230);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set(1.6, 0.4, 1);
  return sp;
}

// plaquinha com a foto, para quem não tem boneco 3D
function standee(img, name, color) {
  const W = 192, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  g.fillStyle = '#3a2a1b'; g.fillRect(10, 10, W - 20, H - 20);
  if (img) {
    const s = Math.max((W - 20) / img.width, (H - 20) / img.height);
    g.save(); g.beginPath(); g.rect(10, 10, W - 20, H - 20); g.clip();
    g.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s); g.restore();
  } else {
    g.fillStyle = '#fff4e2'; g.font = 'bold 80px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((name || '?').trim().slice(0, 2).toUpperCase(), W / 2, H / 2);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const edge = new THREE.MeshStandardMaterial({ color });
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.88, 0.04), [edge, edge, edge, edge, face, face]);
  m.position.y = 0.5; m.castShadow = true;
  const grp = new THREE.Group(); grp.add(m);
  return { group: grp, dispose() { tex.dispose(); face.dispose(); edge.dispose(); m.geometry.dispose(); } };
}


// textura de pedra das paredes, aplicada pela posição no mundo (não estica nos blocos compridos)
function stoneMaterial() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#5b5650'; g.fillRect(0, 0, 256, 256);
  const rows = 8, bh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 32 : 0;
    for (let x = -64; x < 256; x += 64) {
      const v = 175 + Math.floor(Math.random() * 60);
      g.fillStyle = `rgb(${v},${v - 6},${v - 14})`;
      g.fillRect(x + off + 3, r * bh + 3, 58, bh - 6);
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(x + off + 3 + Math.random() * 54, r * bh + 3 + Math.random() * (bh - 8), 4, 3); }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.93 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.stoneMap = { value: tex };
    sh.vertexShader = 'varying vec3 vWP;\nvarying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wpS = vec4(transformed, 1.0);
      vec3 wnS = normal;
      #ifdef USE_INSTANCING
        wpS = instanceMatrix * wpS; wnS = mat3(instanceMatrix) * wnS;
      #endif
      wpS = modelMatrix * wpS; vWP = wpS.xyz; vWN = normalize(mat3(modelMatrix) * wnS);`);
    sh.fragmentShader = 'uniform sampler2D stoneMap;\nvarying vec3 vWP;\nvarying vec3 vWN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 anS = abs(vWN);
      vec2 uvS = anS.y > 0.5 ? vWP.xz : (anS.x > 0.5 ? vWP.zy : vWP.xy);
      diffuseColor.rgb *= texture2D(stoneMap, uvS * 0.55).rgb * 1.25;`);
  };
  m.userData.tex = tex;
  return m;
}

export class Explore3D {
  constructor(app) {
    this.app = app;
    this.open = false;
    this.avatars = new Map();
    this.keys = new Set();
    this.joy = { x: 0, y: 0 };
    this.cam = { yaw: 0, pitch: 0.42, dist: 4.6 };
    this.free = { x: 0, z: 0 };       // câmera livre (mestre ou quem não tem personagem)
    this.controlId = null;            // token que eu controlo
    this.fx = [];                     // efeitos passageiros (números, projéteis)
  }

  // ---------- abrir e fechar ----------
  async start(sc) {
    if (this.open) return;
    this.open = true;
    this.sceneId = sc.id;
    this.app.map.setActive(false);
    document.body.classList.add('exploring');
    this.root = h('div', { class: 'explore' }, h('div', { class: 'explore-loading' }, '🏞 Montando o mapa 3D…'));
    $('#mapView').append(this.root);
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
    try {
      const img = await loadImage(sc.image);
      this.modelObj = sc.model ? await fetchGlb(sc.model) : null;
      if (!this.open) return;
      this.build(sc, img);
    } catch (e) {
      console.warn(e);
      toast(e.message || 'Não deu para montar o mapa 3D neste aparelho', 'error');
      this.stop();
      return;
    }
    this.render();
    this.loop();
  }

  stop(quiet = false) {
    if (!this.open) return;
    this.open = false;
    cancelAnimationFrame(this.raf);
    this.sendFinal();
    this.unbind?.();
    for (const id of [...this.avatars.keys()]) this.removeAvatar(id);
    for (const f of this.fx) f.dispose?.();
    this.fx = [];
    if (this.scene) this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) { for (const k of ['map', 'emissiveMap', 'alphaMap']) m[k]?.dispose?.(); m.userData.tex?.dispose(); m.dispose(); }
    });
    this.groundTex?.dispose();
    this.propsDispose?.(); this.propsDispose = null;
    this.walk = null; this.modelObj = null;
    this.torchLights = null; this.colliders = [];
    this.renderer?.dispose();
    this.renderer?.forceContextLoss?.();
    this.renderer = null; this.scene = null;
    this.root?.remove();
    document.body.classList.remove('exploring');
    this.app.map.setActive(true);
    if (!quiet) this.app.onExploreClosed?.();
  }

  // ---------- montar o mundo ----------
  build(sc, img) {
    const q = qualityConfig();
    const many = q.level === 'baixa' ? 0.3 : q.level === 'media' ? 0.6 : 1;
    this.sc = sc;
    this.S = CELL / sc.gridSize;                         // pixels do mapa -> mundo
    this.W = sc.width * this.S; this.D = sc.height * this.S;
    const sample = sampleImage(img, sc);
    const cls = buildTerrain(sample, sc.layout);
    const grid = this.grid = { cols: sample.cols, rows: sample.rows, cls, color: sample.color };
    const { cols, rows, color } = grid;
    this.layoutKey = JSON.stringify(sc.layout || null);
    this.hgt = heights(grid);
    this.cw = this.W / cols; this.ch = this.D / rows;

    const renderer = this.renderer = new THREE.WebGLRenderer({ antialias: q.level !== 'baixa', powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(q.pr, devicePixelRatio || 1));
    renderer.shadowMap.enabled = q.shadows;
    renderer.shadowMap.type = q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    this.canvas = renderer.domElement;
    this.canvas.className = 'explore-canvas';

    const scene = this.scene = new THREE.Scene();
    this.blockers = [];
    this.ray = new THREE.Raycaster();
    // céu: a cor puxa a média do mapa (masmorra escura = céu de entardecer; campo = céu azul)
    let ar = 0, ag = 0, ab = 0, walls = 0;
    for (let i = 0; i < cols * rows; i++) { ar += color[i * 3]; ag += color[i * 3 + 1]; ab += color[i * 3 + 2]; if (cls[i] === T.WALL) walls++; }
    const dungeon = !this.modelObj && walls / (cols * rows) > 0.28;
    const sky = new THREE.Color(dungeon ? '#2a2233' : '#9fc9ee');
    const skyC = document.createElement('canvas'); skyC.width = 2; skyC.height = 256;
    const sg = skyC.getContext('2d'), grd = sg.createLinearGradient(0, 0, 0, 256);
    if (dungeon) { grd.addColorStop(0, '#120d1c'); grd.addColorStop(1, '#3d2f3f'); }
    else { grd.addColorStop(0, '#4f8fd8'); grd.addColorStop(0.6, '#a8d2f2'); grd.addColorStop(1, '#e9f2f6'); }
    sg.fillStyle = grd; sg.fillRect(0, 0, 2, 256);
    const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = skyTex;
    scene.fog = new THREE.Fog(sky, 30, dungeon ? 70 : 120);
    scene.add(new THREE.HemisphereLight(dungeon ? 0xb9a8d8 : 0xdff0ff, dungeon ? 0x3a2a20 : 0x6a5a3a, dungeon ? 1.25 : 1.15));
    const sun = this.sun = new THREE.DirectionalLight(dungeon ? 0xffd9a8 : 0xfff2d8, dungeon ? 1.5 : 2.3);
    sun.castShadow = q.shadows;
    sun.shadow.mapSize.set(q.map, q.map);
    const sh = sun.shadow.camera; sh.left = -20; sh.right = 20; sh.top = 20; sh.bottom = -20; sh.near = 1; sh.far = 80;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);
    if (this.modelObj) this.buildModel(scene, dungeon); else {

    // chão: a própria imagem do mapa, com relevo
    const tex = this.groundTex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.needsUpdate = true;
    const lava = document.createElement('canvas'); lava.width = cols; lava.height = rows;
    const lg = lava.getContext('2d'), ld = lg.createImageData(cols, rows);
    let hasLava = false;
    for (let i = 0; i < cols * rows; i++) if (cls[i] === T.LAVA) { hasLava = true; ld.data[i * 4] = 255; ld.data[i * 4 + 1] = 110; ld.data[i * 4 + 2] = 20; ld.data[i * 4 + 3] = 255; } else ld.data[i * 4 + 3] = 255;
    lg.putImageData(ld, 0, 0);
    const lavaTex = new THREE.CanvasTexture(lava); lavaTex.colorSpace = THREE.SRGBColorSpace;
    const seg = (n) => Math.min(n, 256);
    const geo = new THREE.PlaneGeometry(this.W, this.D, seg(cols), seg(rows));
    geo.rotateX(-Math.PI / 2);
    geo.translate(this.W / 2, 0, this.D / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, this.groundAt(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();
    this.groundMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, emissiveMap: lavaTex, emissive: new THREE.Color(hasLava ? 0xffffff : 0x000000), emissiveIntensity: 1 });
    const ground = new THREE.Mesh(geo, this.groundMat);
    ground.receiveShadow = true;
    scene.add(ground);
    this.hasLava = hasLava;
    // borda: terra escura em volta, para o mapa não "flutuar"
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(this.W + 400, this.D + 400), new THREE.MeshStandardMaterial({ color: dungeon ? 0x1c1714 : 0x4a5a32, roughness: 1 }));
    skirt.rotation.x = -Math.PI / 2; skirt.position.set(this.W / 2, -0.7, this.D / 2);
    scene.add(skirt);

    // água: superfície brilhante que se mexe
    if (cls.some(c => c === T.WATER)) {
      const wc = document.createElement('canvas'); wc.width = wc.height = 128;
      const wg = wc.getContext('2d');
      for (let i = 0; i < 260; i++) {
        wg.strokeStyle = `rgba(255,255,255,${0.08 + Math.random() * 0.18})`; wg.lineWidth = 1 + Math.random() * 2;
        const x = Math.random() * 128, y = Math.random() * 128; wg.beginPath(); wg.moveTo(x, y); wg.quadraticCurveTo(x + 6, y - 3, x + 12 + Math.random() * 10, y); wg.stroke();
      }
      const wt = this.waterTex = new THREE.CanvasTexture(wc);
      wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(this.W / 6, this.D / 6);
      let wr = 0, wgc = 0, wb = 0, wn = 0;
      for (let i = 0; i < cols * rows; i++) if (cls[i] === T.WATER) { wr += color[i * 3]; wgc += color[i * 3 + 1]; wb += color[i * 3 + 2]; wn++; }
      const wcol = new THREE.Color(`rgb(${Math.round(wr / wn)},${Math.round(wgc / wn)},${Math.round(wb / wn)})`);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(this.W, this.D),
        new THREE.MeshStandardMaterial({ color: wcol, map: wt, transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0.2, depthWrite: false }));
      water.rotation.x = -Math.PI / 2; water.position.set(this.W / 2, -0.2, this.D / 2);
      scene.add(water);
    }

    const tmp = new THREE.Object3D(), col = new THREE.Color(), stone = new THREE.Color('#8a837b'), darkStone = new THREE.Color('#6a645d');
    const cellColor = (j) => col.setRGB(color[j * 3] / 255, color[j * 3 + 1] / 255, color[j * 3 + 2] / 255, THREE.SRGBColorSpace);
    const near = (x, y, t) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < cols && yy < rows && cls[yy * cols + xx] === t) return true; } return false; };

    // muros: cada sequência de amostras escuras numa linha vira um bloco
    const runs = [];
    for (let y = 0; y < rows; y++) {
      let x = 0;
      while (x < cols) {
        if (cls[y * cols + x] !== T.WALL) { x++; continue; }
        const x0 = x; let r = 0, g = 0, b = 0;
        while (x < cols && cls[y * cols + x] === T.WALL) { const j = y * cols + x; r += color[j * 3]; g += color[j * 3 + 1]; b += color[j * 3 + 2]; x++; }
        const n = x - x0;
        runs.push({ x0, n, y, r: r / n, g: g / n, b: b / n });
      }
    }
    if (runs.length) {
      const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stoneMaterial(), runs.length);
      runs.forEach((r, i) => {
        const hh = WALL_H * (0.88 + hash(r.x0, r.y, 3) * 0.24);
        tmp.position.set((r.x0 + r.n / 2) * this.cw, hh / 2 - 0.15, (r.y + 0.5) * this.ch);
        tmp.scale.set(r.n * this.cw + 0.002, hh + 0.3, this.ch + 0.002);
        tmp.rotation.set(0, 0, 0);
        tmp.updateMatrix(); wm.setMatrixAt(i, tmp.matrix);
        col.setRGB(r.r / 255, r.g / 255, r.b / 255, THREE.SRGBColorSpace);
        col.lerp(lum(r.r, r.g, r.b) < 30 ? darkStone : stone, 0.75).offsetHSL(0, 0, (hash(r.x0, r.y, 9) - 0.5) * 0.06);
        wm.setColorAt(i, col);
      });
      wm.castShadow = true; wm.receiveShadow = true;
      scene.add(wm);
      this.blockers.push(wm);
    }

    // casas: cada pedaço marcado como construção vira um bloco alto; o telhado é a própria imagem do mapa
    const bruns = [];
    for (let y = 0; y < rows; y++) {
      let x = 0;
      while (x < cols) {
        if (cls[y * cols + x] !== T.BUILDING) { x++; continue; }
        const x0 = x;
        while (x < cols && cls[y * cols + x] === T.BUILDING) x++;
        bruns.push({ x0, n: x - x0, y });
      }
    }
    if (bruns.length) {
      const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.houseMaterial(tex), bruns.length);
      bruns.forEach((r, i) => {
        tmp.position.set((r.x0 + r.n / 2) * this.cw, HOUSE_H / 2 - 0.15, (r.y + 0.5) * this.ch);
        tmp.scale.set(r.n * this.cw + 0.002, HOUSE_H + 0.3, this.ch + 0.002);
        tmp.rotation.set(0, 0, 0);
        tmp.updateMatrix(); bm.setMatrixAt(i, tmp.matrix);
      });
      bm.castShadow = true; bm.receiveShadow = true;
      scene.add(bm);
      this.blockers.push(bm);
    }

    // objetos que a IA (ou o mestre) marcou: mesas, barris, poços, fogueiras…
    const objs = (sc.layout?.objects || []).filter(o => PROPS.includes(o.k));
    this.colliders = [];
    const propTrees = [], propLights = [];
    if (objs.length) {
      const pc = new THREE.Color();
      const props = buildProps(objs, {
        W: this.W, D: this.D,
        groundAt: (x, z) => this.groundAt(x, z),
        colorAt: (x, z) => {
          const j = Math.min(rows - 1, Math.max(0, Math.floor(z / this.ch))) * cols + Math.min(cols - 1, Math.max(0, Math.floor(x / this.cw)));
          return pc.setRGB(color[j * 3] / 255, color[j * 3 + 1] / 255, color[j * 3 + 2] / 255, THREE.SRGBColorSpace).clone();
        },
      });
      scene.add(props.group);
      this.propsDispose = props.dispose;
      this.colliders = props.colliders;
      for (const t of props.trees) {
        const j = Math.min(rows - 1, Math.floor(t.z / this.ch)) * cols + Math.min(cols - 1, Math.floor(t.x / this.cw));
        propTrees.push({ x: t.x, z: t.z, j, s: t.s, pine: false });
        this.colliders.push({ x: t.x, z: t.z, r: 0.2 * t.s });
      }
      propLights.push(...props.lights);
      this.propCount = objs.length;
    } else this.propCount = 0;

    // árvores na floresta, grama e flores no campo, pedras perto dos muros
    const trees = [...propTrees], tufts = [], flowers = [], rocks = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const j = y * cols + x, c = cls[j], r1 = hash(x, y, 1), r2 = hash(x, y, 2);
      const wx = (x + r1) * this.cw, wz = (y + r2) * this.ch;
      if (c === T.FOREST && r1 < 0.42 * Math.max(0.5, many)) trees.push({ x: wx, z: wz, j, s: 0.75 + hash(x, y, 4) * 0.65, pine: hash(x, y, 5) < 0.45 });
      else if (c === T.GRASS) {
        if (r2 < 0.55 * many) tufts.push({ x: wx, z: wz, j });
        if (hash(x, y, 6) < 0.05 * many) flowers.push({ x: (x + r2) * this.cw, z: (y + r1) * this.ch });
        if (hash(x, y, 7) < 0.004) trees.push({ x: wx, z: wz, j, s: 0.9 + r2 * 0.5, pine: false });
      } else if ((c === T.FLOOR || c === T.SAND || c === T.SNOW) && hash(x, y, 8) < 0.05 && near(x, y, T.WALL)) rocks.push({ x: wx, z: wz, s: 0.12 + r1 * 0.25 });
    }
    if (trees.length) {
      const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.13, 1, 6), new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 1 }), trees.length);
      const pines = trees.filter(t => t.pine), rounds = trees.filter(t => !t.pine);
      const pineM = pines.length ? new THREE.InstancedMesh(new THREE.ConeGeometry(0.55, 1.5, 7), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), pines.length * 2) : null;
      const roundM = rounds.length ? new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.7, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), rounds.length) : null;
      let pi = 0, ri = 0;
      const leaf = new THREE.Color('#3f7a2e');
      trees.forEach((t, i) => {
        const y0 = this.groundAt(t.x, t.z);
        const th = (t.pine ? 0.7 : 1.0) * t.s;
        tmp.position.set(t.x, y0 + th / 2, t.z); tmp.rotation.set(0, 0, 0); tmp.scale.set(t.s, th, t.s); tmp.updateMatrix(); trunk.setMatrixAt(i, tmp.matrix);
        cellColor(t.j).lerp(leaf, 0.45).offsetHSL(0, 0.05, (hash(t.x * 7 | 0, t.z * 7 | 0) - 0.5) * 0.12);
        if (t.pine) {
          for (let k = 0; k < 2; k++) {
            tmp.position.set(t.x, y0 + th + (0.55 + k * 0.7) * t.s, t.z); tmp.rotation.set(0, t.x * 3, 0);
            tmp.scale.setScalar(t.s * (1 - k * 0.3)); tmp.updateMatrix();
            pineM.setMatrixAt(pi, tmp.matrix); pineM.setColorAt(pi++, col);
          }
        } else {
          tmp.position.set(t.x, y0 + th + 0.45 * t.s, t.z); tmp.rotation.set(t.x, t.z, 0);
          tmp.scale.set(t.s * 1.05, t.s * 0.9, t.s * 1.05); tmp.updateMatrix();
          roundM.setMatrixAt(ri, tmp.matrix); roundM.setColorAt(ri++, col);
        }
      });
      for (const m of [trunk, pineM, roundM]) if (m) { m.castShadow = true; m.receiveShadow = true; scene.add(m); this.blockers.push(m); }
    }
    if (tufts.length) {
      const tm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.26, 3), new THREE.MeshStandardMaterial({ roughness: 1 }), tufts.length * 3);
      let k = 0;
      tufts.forEach((t) => {
        cellColor(t.j).offsetHSL(0.01, 0.1, 0.06);
        for (let b = 0; b < 3; b++) {
          const x = t.x + (hash(k, b, 11) - 0.5) * 0.14, z = t.z + (hash(k, b, 12) - 0.5) * 0.14;
          tmp.position.set(x, this.groundAt(x, z) + 0.1, z); tmp.rotation.set((hash(k, b, 13) - 0.5) * 0.6, 0, (hash(k, b, 14) - 0.5) * 0.6);
          tmp.scale.set(1, 0.7 + hash(k, b, 15) * 0.8, 1); tmp.updateMatrix(); tm.setMatrixAt(k * 3 + b, tmp.matrix); tm.setColorAt(k * 3 + b, col);
        }
        k++;
      });
      tm.receiveShadow = true;
      scene.add(tm);
    }
    if (flowers.length) {
      const palette = ['#f4e04d', '#f27ea9', '#ffffff', '#b58cf0', '#ff8a3d'].map(c => new THREE.Color(c));
      const fm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), flowers.length);
      flowers.forEach((f, i) => { tmp.position.set(f.x, this.groundAt(f.x, f.z) + 0.14, f.z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1); tmp.updateMatrix(); fm.setMatrixAt(i, tmp.matrix); fm.setColorAt(i, palette[i % palette.length]); });
      scene.add(fm);
    }
    if (rocks.length) {
      const rm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a847c, roughness: 0.95, flatShading: true }), rocks.length);
      rocks.forEach((r, i) => { tmp.position.set(r.x, this.groundAt(r.x, r.z) + r.s * 0.4, r.z); tmp.rotation.set(r.x, r.z, r.x * r.z); tmp.scale.set(r.s * 1.2, r.s * 0.8, r.s); tmp.updateMatrix(); rm.setMatrixAt(i, tmp.matrix); });
      rm.castShadow = true; rm.receiveShadow = true;
      scene.add(rm);
    }
    // tochas nas paredes que dão para o chão (masmorras ficam com luz quentinha)
    const torches = [];
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      if (cls[y * cols + x] !== T.WALL || hash(x, y, 21) > 0.09) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c2 = cls[(y + dy) * cols + x + dx];
        if (c2 === T.WALL || c2 === T.WATER || c2 === T.BUILDING) continue;
        const tx = (x + 0.5 + dx * 0.62) * this.cw, tz = (y + 0.5 + dy * 0.62) * this.ch;
        if (torches.some(t => Math.hypot(t.x - tx, t.z - tz) < 4.5)) break;
        torches.push({ x: tx, z: tz, y: 1.45 });
        break;
      }
      if (torches.length >= 160) break;
    }
    if (torches.length) {
      const stick = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 0.45, 6), new THREE.MeshStandardMaterial({ color: 0x4a3020 }), torches.length);
      const flame = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 0.26, 7), new THREE.MeshBasicMaterial({ color: 0xffb040 }), torches.length);
      torches.forEach((t, i) => {
        tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1);
        tmp.position.set(t.x, t.y, t.z); tmp.updateMatrix(); stick.setMatrixAt(i, tmp.matrix);
        tmp.position.set(t.x, t.y + 0.33, t.z); tmp.updateMatrix(); flame.setMatrixAt(i, tmp.matrix);
      });
      scene.add(stick, flame);
      this.torchLights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffa050, 0, 8, 1.6); scene.add(l); return l; });
    }
    this.torches = torches.concat(propLights.map(l => ({ x: l.x, z: l.z, y: l.y - 0.45 })));
    if (!this.torchLights && this.torches.length) this.torchLights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffa050, 0, 8, 1.6); scene.add(l); return l; });

    this.counts = { torches: torches.length, walls: runs.length, trees: trees.length, tufts: tufts.length, flowers: flowers.length, rocks: rocks.length, lava: hasLava, houses: bruns.length, props: this.propCount, roads: cls.reduce((a, c) => a + (c === T.ROAD), 0), wallCells: cls.reduce((a, c) => a + (c === T.WALL), 0) };
    }

    // poeirinha flutuando no ar (dá vida à cena)
    const motes = new Float32Array(240 * 3);
    for (let i = 0; i < 240; i++) { motes[i * 3] = Math.random() * 24 - 12; motes[i * 3 + 1] = Math.random() * 4; motes[i * 3 + 2] = Math.random() * 24 - 12; }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(motes, 3));
    this.motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: dungeon ? 0xffc870 : 0xffffff, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false }));
    scene.add(this.motes);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.05, 260);
    this.buildHud();
    this.root.replaceChildren(this.canvas, this.hud);
    this.bind();
    this.resize();
    // começa olhando o próprio personagem (ou o meio do mapa)
    this.free = { x: this.W / 2, z: this.D / 2 };
    if (this.reopenKeep) { Object.assign(this, { cam: this.reopenKeep.cam, controlId: this.reopenKeep.controlId, userPicked: this.reopenKeep.userPicked, free: this.reopenKeep.free }); this.reopenKeep = null; }
  }

  // material das casas: em cima, o telhado tirado da própria imagem do mapa; dos lados, parede de reboco com vigas
  houseMaterial(mapTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#d9cbb0'; g.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(90,70,40,${Math.random() * 0.08})`; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 2); }
    g.fillStyle = '#5a3c22';
    g.fillRect(0, 0, 128, 10); g.fillRect(0, 118, 128, 10); g.fillRect(0, 0, 9, 128);
    g.save(); g.translate(64, 64); g.rotate(Math.PI / 4); g.fillRect(-90, -4, 180, 8); g.restore();
    g.fillStyle = '#2d3a4a'; g.fillRect(48, 40, 30, 30); g.fillStyle = '#5a3c22'; g.fillRect(61, 40, 4, 30); g.fillRect(48, 53, 30, 4);
    const side = new THREE.CanvasTexture(c);
    side.colorSpace = THREE.SRGBColorSpace; side.wrapS = side.wrapT = THREE.RepeatWrapping;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    const W = this.W, D = this.D;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.sideMap = { value: side };
      sh.uniforms.roofMap = { value: mapTex };
      sh.uniforms.mapSize = { value: new THREE.Vector2(W, D) };
      sh.vertexShader = 'varying vec3 vWP;\nvarying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wpH = vec4(transformed, 1.0);
        vec3 wnH = normal;
        #ifdef USE_INSTANCING
          wpH = instanceMatrix * wpH; wnH = mat3(instanceMatrix) * wnH;
        #endif
        wpH = modelMatrix * wpH; vWP = wpH.xyz; vWN = normalize(mat3(modelMatrix) * wnH);`);
      sh.fragmentShader = 'uniform sampler2D sideMap;\nuniform sampler2D roofMap;\nuniform vec2 mapSize;\nvarying vec3 vWP;\nvarying vec3 vWN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec3 anH = abs(vWN);
        if (anH.y > 0.5) {
          diffuseColor.rgb *= texture2D(roofMap, vec2(vWP.x / mapSize.x, 1.0 - vWP.z / mapSize.y)).rgb;
        } else {
          vec2 uvH = anH.x > 0.5 ? vWP.zy : vWP.xy;
          diffuseColor.rgb *= texture2D(sideMap, vec2(uvH.x * 0.45, (uvH.y + 0.15) / 3.2)).rgb;
        }`);
    };
    m.userData.tex = side;
    return m;
  }

  // mundo feito do modelo 3D que o mestre enviou
  buildModel(scene, dungeon) {
    const { holder } = fitModel(this.modelObj, this.W);
    const drop = [];
    holder.traverse((o) => {
      if (o.isLight || o.isCamera) drop.push(o);
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    for (const o of drop) o.parent?.remove(o);
    scene.add(holder);
    this.walk = buildWalk(holder, this.W, this.D);
    this.blockers = [];
    this.colliders = [];
    // chão escuro em volta, para o modelo não flutuar no nada
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(this.W + 400, this.D + 400), new THREE.MeshStandardMaterial({ color: dungeon ? 0x1c1714 : 0x3e4a2c, roughness: 1 }));
    skirt.rotation.x = -Math.PI / 2; skirt.position.set(this.W / 2, -0.05, this.D / 2); skirt.receiveShadow = true;
    scene.add(skirt);
    this.torches = [];
    this.counts = { model: true, tris: this.walk.tris, walkCells: this.walk.cells, grid: [this.walk.cols, this.walk.rows] };
  }

  // altura do chão num ponto do mundo (no modelo 3D: o chão alcançável a partir da altura fromY)
  groundAt(x, z, fromY) {
    if (this.walk) return this.walk.floor(x, z, fromY ?? Infinity) ?? 0;
    const { cols, rows } = this.grid;
    const fx = Math.min(cols - 1, Math.max(0, x / this.cw - 0.5)), fz = Math.min(rows - 1, Math.max(0, z / this.ch - 0.5));
    const x0 = Math.floor(fx), z0 = Math.floor(fz), x1 = Math.min(cols - 1, x0 + 1), z1 = Math.min(rows - 1, z0 + 1);
    const tx = fx - x0, tz = fz - z0, H = this.hgt;
    const a = H[z0 * cols + x0], b = H[z0 * cols + x1], c = H[z1 * cols + x0], d = H[z1 * cols + x1];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }
  cellAt(x, z) {
    if (this.walk) return x < 0 || z < 0 || x > this.W || z > this.D ? T.WALL : T.FLOOR;
    const { cols, rows, cls } = this.grid;
    const cx = Math.floor(x / this.cw), cz = Math.floor(z / this.ch);
    if (cx < 0 || cz < 0 || cx >= cols || cz >= rows) return T.WALL;
    return cls[cz * cols + cx];
  }
  // dá para ficar aqui? (o boneco tem um "raio" de 0,22)
  free_(x, z, fy) {
    const r = 0.22;
    if (this.walk) return [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => this.walk.canStand(x + dx, z + dz, fy ?? Infinity));
    if (![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => { const c = this.cellAt(x + dx, z + dz); return c !== T.WALL && c !== T.BUILDING; })) return false;
    for (const o of this.colliders || []) if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + r) ** 2) return false;
    return true;
  }

  // ---------- interface ----------
  buildHud() {
    const app = this.app;
    this.ctlSel = h('select', { class: 'explore-ctl', title: 'Quem você controla', onchange: (e) => { this.controlId = e.target.value || null; this.userPicked = true; e.target.blur(); this.canvas?.focus?.(); this.render(); } });
    this.combatBtn = h('button', { class: 'btn small master-only', onclick: (e) => { e.currentTarget.blur(); app.net.send('combat.set', { on: !app.state.combat }); } });
    this.banner = h('div', { class: 'explore-combat hidden' }, '⚔ COMBATE');
    this.info = h('div', { class: 'explore-info' });
    this.joyKnob = h('div', { class: 'joy-knob' });
    this.joyEl = h('div', { class: 'explore-joy' }, this.joyKnob);
    this.atkBtn = h('button', { class: 'explore-btn atk hidden', title: 'Atacar (F)', onpointerdown: (e) => { e.preventDefault(); this.attack(); } }, '⚔');
    this.jumpBtn = h('button', { class: 'explore-btn jump', title: 'Pular (espaço)', onpointerdown: (e) => { e.preventDefault(); this.jump(); } }, '⤒');
    this.help = h('div', { class: 'explore-help' }, COARSE
      ? 'Bolinha da esquerda: andar · arraste a tela: olhar · ⤒ pular'
      : 'WASD ou setas: andar · Shift: correr · arraste: olhar · rodinha: zoom · Espaço: pular · F: atacar');
    this.hud = h('div', { class: 'explore-hud' },
      h('div', { class: 'explore-top' },
        h('button', { class: 'btn small explore-exit', onclick: () => this.stop() }, '✕ Sair do 3D'),
        this.ctlSel, this.combatBtn,
        h('button', { class: 'btn small master-only', title: 'Corrigir o que é muro, estrada, casa…', onclick: (e) => { e.currentTarget.blur(); this.keys.clear(); app.openMapEditor?.(this.sceneId); } }, '🧱 Montar')),
      this.banner, this.info, this.help,
      COARSE ? this.joyEl : null,
      h('div', { class: 'explore-btns' }, this.atkBtn, this.jumpBtn));
    setTimeout(() => this.help.classList.add('fade'), 9000);
  }

  bind() {
    const c = this.canvas;
    const look = new Map();
    const down = (e) => {
      if (e.target !== c) return;
      c.setPointerCapture?.(e.pointerId);
      look.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const move = (e) => {
      const p = look.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (look.size === 2) { this.cam.dist = Math.min(14, Math.max(1.6, this.cam.dist * (1 + dy * 0.004))); return; }
      this.cam.yaw -= dx * 0.006;
      this.cam.pitch = Math.min(1.35, Math.max(-0.15, this.cam.pitch + dy * 0.005));
    };
    const up = (e) => look.delete(e.pointerId);
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    const wheel = (e) => { e.preventDefault(); this.cam.dist = Math.min(14, Math.max(1.6, this.cam.dist * (1 + Math.sign(e.deltaY) * 0.1))); };
    c.addEventListener('wheel', wheel, { passive: false });
    const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
    const kd = (e) => {
      if (typing(e) || document.querySelector('#modal:not(.hidden), .ask-wrap, .mapedit')) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' ', 'f', 'q', 'e'].includes(k)) e.preventDefault();
      if (k === ' ' && !e.repeat) this.jump();
      if (k === 'f' && !e.repeat) this.attack();
      if (k === 'escape') this.stop();
      this.keys.add(k);
    };
    const ku = (e) => this.keys.delete(e.key.toLowerCase());
    const blur = () => this.keys.clear();
    addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', blur);
    // joystick (celular)
    let jid = null, jc = null;
    const jd = (e) => { e.preventDefault(); jid = e.pointerId; this.joyEl.setPointerCapture?.(e.pointerId); const r = this.joyEl.getBoundingClientRect(); jc = { x: r.left + r.width / 2, y: r.top + r.height / 2, R: r.width / 2 }; jm(e); };
    const jm = (e) => {
      if (e.pointerId !== jid) return;
      let x = (e.clientX - jc.x) / jc.R, y = (e.clientY - jc.y) / jc.R;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      this.joy = { x, y };
      this.joyKnob.style.transform = `translate(${x * 36}px, ${y * 36}px)`;
    };
    const ju = (e) => { if (e.pointerId !== jid) return; jid = null; this.joy = { x: 0, y: 0 }; this.joyKnob.style.transform = ''; };
    this.joyEl.addEventListener('pointerdown', jd); this.joyEl.addEventListener('pointermove', jm);
    this.joyEl.addEventListener('pointerup', ju); this.joyEl.addEventListener('pointercancel', ju);
    const ro = new ResizeObserver(() => this.resize()); ro.observe(this.root);
    const vis = () => { if (document.visibilityState === 'hidden') { this.keys.clear(); this.sendFinal(); } };
    document.addEventListener('visibilitychange', vis);
    this.unbind = () => {
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', vis); ro.disconnect();
    };
  }

  resize() {
    if (!this.renderer || !this.root) return;
    const w = this.root.clientWidth || 1, hh = this.root.clientHeight || 1;
    this.renderer.setSize(w, hh, false);
    this.camera.aspect = w / hh; this.camera.updateProjectionMatrix();
  }

  // ---------- dados da sala ----------
  render() {
    if (!this.open || !this.scene) return;
    const st = this.app.state, isM = this.app.isMaster;
    const sc = st.scenes.find(s => s.id === this.sceneId);
    if (!sc || !sc.explore3d || (!isM && st.activeSceneId !== sc.id)) { toast('O mapa 3D foi fechado pelo mestre'); this.stop(); return; }
    if (sc.image !== this.sc.image || sc.model !== this.sc.model || sc.gridSize !== this.sc.gridSize || JSON.stringify(sc.layout || null) !== this.layoutKey) {
      // o mapa mudou (imagem, grade ou o que a IA/o mestre marcou): monta de novo, mantendo a câmera
      const keep = { cam: { ...this.cam }, controlId: this.controlId, userPicked: this.userPicked, free: { ...this.free } };
      this.stop(true); this.reopenKeep = keep; this.app.openExplore?.(sc); return;
    }
    const toks = st.tokens.filter(t => t.sceneId === sc.id);
    const mine = toks.filter(t => t.movable && (isM || t.ownerId === st.you));
    if (this.controlId && !mine.some(t => t.id === this.controlId)) this.controlId = null;
    if (!this.controlId && !this.userPicked && !isM) this.controlId = mine[0]?.id || null;
    // lista de quem controlar
    const opts = [h('option', { value: '' }, '🎥 Câmera livre'), ...mine.map(t => h('option', { value: t.id, selected: t.id === this.controlId }, '🧍 ' + (t.name || 'Token')))];
    this.ctlSel.replaceChildren(...opts);
    this.ctlSel.value = this.controlId || '';
    this.ctlSel.style.display = mine.length ? '' : 'none';
    this.combatBtn.textContent = st.combat ? '🏳 Encerrar combate' : '⚔ Começar combate';
    this.banner.classList.toggle('hidden', !st.combat);
    this.atkBtn.classList.toggle('hidden', !st.combat || !this.controlId);
    const ownNotMovable = !isM && toks.some(t => t.ownerId === st.you && !t.movable);
    this.info.textContent = this.controlId ? '' : ownNotMovable ? 'O mestre ainda não liberou mover o seu personagem: você está com a câmera livre.' : !mine.length && !isM ? 'Você não tem personagem neste mapa: câmera livre.' : '';
    this.info.classList.toggle('hidden', !this.info.textContent);
    const seen = new Set();
    for (const t of toks) { seen.add(t.id); this.syncAvatar(t); }
    for (const id of [...this.avatars.keys()]) if (!seen.has(id)) this.removeAvatar(id);
    if (this.controlId && this.lastControl !== this.controlId) {
      const a = this.avatars.get(this.controlId);
      if (a) this.cam.yaw = a.yaw + Math.PI;
    }
    this.lastControl = this.controlId;
  }

  toWorld(t) { return { x: t.x * this.S, z: t.y * this.S }; }

  syncAvatar(t) {
    let a = this.avatars.get(t.id);
    const owner = this.app.state.players.find(p => p.id === t.ownerId);
    const color = owner ? owner.color : '#d8c7a0';
    if (!a) {
      const p = this.toWorld(t);
      const group = new THREE.Group(), body = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02;
      group.add(ring, shadow, body);
      this.scene.add(group);
      a = { id: t.id, group, body, ring, shadow, pos: { ...p }, target: { ...p }, yaw: Math.PI, hop: 0, moving: false, key: '', lunge: 0, hit: 0, jump: 0 };
      this.avatars.set(t.id, a);
    }
    a.ring.material.color.set(color);
    a.hidden = !!t.hidden;
    const key = (t.mini ? JSON.stringify(t.mini) : 'img:' + (t.image || '')) + '|' + t.name + '|' + color + '|' + (t.size || 1);
    if (a.key !== key) {
      a.key = key;
      if (a.model) { a.body.remove(a.model.group); a.model.dispose(); a.model = null; }
      if (a.label) { a.group.remove(a.label); a.label.material.map.dispose(); a.label.material.dispose(); }
      const sz = Math.max(0.5, Math.min(3, t.size || 1));
      if (t.mini) {
        a.model = buildMini(t.mini, 0);
        a.model.group.scale.setScalar(0.95 * sz);
        a.body.add(a.model.group);
      } else {
        const want = key;
        a.model = { group: new THREE.Group(), dispose() {} };
        a.body.add(a.model.group);
        (t.image ? loadImage(t.image).catch(() => null) : Promise.resolve(null)).then((img) => {
          if (a.key !== want || !this.open) return;
          a.body.remove(a.model.group);
          a.model = standee(img, t.name, color);
          a.model.group.scale.setScalar(sz);
          a.body.add(a.model.group);
          a.model.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
        });
      }
      a.model.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
      a.label = textSprite(t.name || 'Token', color);
      a.label.position.y = 1.45 * sz;
      a.group.add(a.label);
      a.ring.scale.setScalar(sz); a.shadow.scale.setScalar(sz);
    }
    a.group.visible = true;
    a.body.traverse(o => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { m.transparent = a.hidden; m.opacity = a.hidden ? 0.45 : 1; } } });
    // posição: o meu boneco eu mesmo mexo; os outros seguem o que chega
    if (t.id !== this.controlId || !this.driving()) a.target = this.toWorld(t);
  }

  removeAvatar(id) {
    const a = this.avatars.get(id);
    if (!a) return;
    this.scene?.remove(a.group);
    a.model?.dispose();
    a.group.traverse(o => { if (o.geometry && o !== a.model?.group) o.geometry.dispose?.(); if (o.material && !Array.isArray(o.material)) { o.material.map?.dispose?.(); o.material.dispose?.(); } });
    this.avatars.delete(id);
  }

  moveTokenRemote(id, x, y) {
    if (!this.open || !this.scene) return;
    const a = this.avatars.get(id);
    if (!a) return;
    // o servidor não devolve o meu próprio movimento: se chegou um para o meu boneco, foi o mestre que mexeu
    if (id === this.controlId) { this.lastInput = 0; this.needFinal = false; }
    a.target = { x: x * this.S, z: y * this.S };
  }

  // alguém atacou: o atacante dá um bote, o alvo treme e aparece o resultado
  onLog(e) {
    if (!this.open || !this.scene || !e.attack) return;
    const from = this.avatars.get(e.attack.from), to = this.avatars.get(e.attack.to);
    if (from && e.from !== this.app.state.you) this.strike(from, to, e.attack.ranged);
    if (to) setTimeout(() => {
      if (!this.open) return;
      to.hit = 1; sfx.hit();
      this.floatText(to, `🎲 ${e.total}`, e.outcome ? (e.outcome.success ? '#7be07b' : '#ff7a6a') : '#ffe08a');
    }, e.attack.ranged ? 420 : 260);
  }

  driving() { return performance.now() - (this.lastInput || 0) < 900; }

  // ---------- ações ----------
  jump() { const a = this.avatars.get(this.controlId); if (a && a.jump <= 0) { a.jump = 1; sfx.hop(); } }

  attack() {
    const st = this.app.state;
    if (!st.combat) return toast('O mestre ainda não começou um combate');
    const me = this.avatars.get(this.controlId);
    const tok = st.tokens.find(t => t.id === this.controlId);
    if (!me || !tok) return toast('Escolha um personagem para controlar');
    const ranged = !!(tok.mini && RANGED.includes(tok.mini.arma));
    const reach = (ranged ? 12 : 1.9) * CELL;
    let best = null, bestScore = Infinity;
    const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
    for (const [id, a] of this.avatars) {
      if (id === this.controlId || !a.group.visible) continue;
      const dx = a.pos.x - me.pos.x, dz = a.pos.z - me.pos.z, d = Math.hypot(dx, dz);
      if (d > reach) continue;
      const front = d ? (dx * fx + dz * fz) / d : 1;   // 1 = bem na frente
      const score = d * (2 - front);
      if (score < bestScore) { bestScore = score; best = id; }
    }
    if (!best) return toast(ranged ? 'Ninguém ao alcance' : 'Chegue mais perto de alguém para atacar');
    const target = this.avatars.get(best);
    me.yaw = Math.atan2(target.pos.x - me.pos.x, target.pos.z - me.pos.z);
    this.sendMove(true);
    this.strike(me, target, ranged);
    this.app.net.request('attack', { tokenId: this.controlId, targetId: best }).catch(err => toast(err.message, 'error'));
  }

  strike(from, to, ranged) {
    from.lunge = 1; sfx.swing();
    if (to) from.yaw = Math.atan2(to.pos.x - from.pos.x, to.pos.z - from.pos.z);
    if (ranged && to) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
      const glow = new THREE.PointLight(0xffc860, 2, 3);
      m.add(glow);
      this.scene.add(m);
      const t0 = performance.now(), A = { ...from.pos }, ay = from.group.position.y + 0.7;
      this.fx.push({
        step: (now) => {
          const k = Math.min(1, (now - t0) / 380), B = to.pos, by = to.group.position.y + 0.6;
          m.position.set(A.x + (B.x - A.x) * k, ay + (by - ay) * k + Math.sin(k * Math.PI) * 0.5, A.z + (B.z - A.z) * k);
          return k < 1;
        },
        dispose: () => { this.scene?.remove(m); m.geometry.dispose(); m.material.dispose(); glow.dispose?.(); },
      });
    }
  }

  floatText(a, text, color) {
    const sp = textSprite(text, color);
    sp.scale.set(2.2, 0.55, 1);
    this.scene.add(sp);
    const t0 = performance.now();
    this.fx.push({
      step: (now) => {
        const k = (now - t0) / 2200;
        sp.position.set(a.pos.x, a.group.position.y + 1.9 + k * 0.9, a.pos.z);
        sp.material.opacity = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
        return k < 1;
      },
      dispose: () => { this.scene?.remove(sp); sp.material.map.dispose(); sp.material.dispose(); },
    });
  }

  // manda a posição do meu boneco para a sala (em pixels do mapa)
  sendMove(final = false) {
    const a = this.avatars.get(this.controlId);
    if (!a) return;
    const x = Math.round(a.pos.x / this.S), y = Math.round(a.pos.z / this.S);
    if (!final && x === this.sentX && y === this.sentY) return;
    this.sentX = x; this.sentY = y;
    this.app.net.send('token.move', { id: this.controlId, x, y, ...(final ? { final: true } : {}) });
    this.needFinal = !final;
  }
  sendFinal() { if (this.needFinal) this.sendMove(true); }

  // ---------- quadro a quadro ----------
  loop() {
    let last = performance.now(), sent = 0;
    const frame = (now) => {
      if (!this.open || !this.renderer) return;
      this.raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (document.visibilityState === 'hidden') return;
      // entrada: teclado ou joystick, relativo para onde a câmera olha
      let ix = 0, iz = 0;
      const k = this.keys;
      if (k.has('w') || k.has('arrowup')) iz += 1;
      if (k.has('s') || k.has('arrowdown')) iz -= 1;
      if (k.has('a') || k.has('arrowleft')) ix -= 1;
      if (k.has('d') || k.has('arrowright')) ix += 1;
      if (k.has('q')) this.cam.yaw += dt * 2;
      if (k.has('e')) this.cam.yaw -= dt * 2;
      ix += this.joy.x; iz -= this.joy.y;
      const il = Math.hypot(ix, iz);
      const fwd = { x: -Math.sin(this.cam.yaw), z: -Math.cos(this.cam.yaw) }, right = { x: Math.cos(this.cam.yaw), z: -Math.sin(this.cam.yaw) };
      const me = this.avatars.get(this.controlId);
      if (il > 0.08) {
        const n = Math.min(1, il) / il;
        const dx = (fwd.x * iz + right.x * ix) * n, dz = (fwd.z * iz + right.z * ix) * n;
        const run = k.has('shift') || il > 0.95 && COARSE ? 1.6 : 1;
        if (me) {
          this.lastInput = now;
          const wet = this.cellAt(me.pos.x, me.pos.z) === T.WATER ? 0.6 : 1;
          const sp = WALK * run * wet * dt * Math.min(1, il);
          const stuck = !this.free_(me.pos.x, me.pos.z, me.fy);       // começou dentro do muro: deixa sair
          const nx = Math.min(this.W - 0.2, Math.max(0.2, me.pos.x + dx * sp)), nz = Math.min(this.D - 0.2, Math.max(0.2, me.pos.z + dz * sp));
          if (stuck || this.free_(nx, me.pos.z, me.fy)) me.pos.x = nx;
          if (stuck || this.free_(me.pos.x, nz, me.fy)) me.pos.z = nz;
          me.target = { ...me.pos };
          me.yaw = turn(me.yaw, Math.atan2(dx, dz), dt * 12);
          me.moving = true;
          if (now - sent > 110) { sent = now; this.sendMove(); }
        } else {
          const sp = WALK * 2 * run * dt;
          this.free.x = Math.min(this.W, Math.max(0, this.free.x + dx * sp));
          this.free.z = Math.min(this.D, Math.max(0, this.free.z + dz * sp));
        }
      } else if (me && this.needFinal && now - (this.lastInput || 0) > 200) this.sendMove(true);

      // bonecos: seguem o alvo pulando
      for (const [id, a] of this.avatars) {
        const mine = id === this.controlId;
        if (!mine || !this.driving()) {
          const dx = a.target.x - a.pos.x, dz = a.target.z - a.pos.z, d = Math.hypot(dx, dz);
          if (d > 8 * CELL) { a.pos = { ...a.target }; a.moving = false; a.fy = null; }
          else if (d > 0.02) {
            const step = Math.min(d, WALK * 1.25 * dt * (d > 2 ? 2 : 1));
            a.pos.x += dx / d * step; a.pos.z += dz / d * step;
            a.yaw = turn(a.yaw, Math.atan2(dx, dz), dt * 10);
            a.moving = true;
          } else if (!mine) a.moving = false;
        }
        if (mine && il <= 0.08 && this.driving() && now - this.lastInput > 120) a.moving = false;
        // pulinhos: sobe e desce, amassa ao cair (bem fofinho)
        const prev = a.hop;
        if (a.moving) a.hop += dt * 11; else if (a.hop % Math.PI > 0.05) a.hop += dt * 11; else a.hop = 0;
        if (mine && a.moving && Math.floor(a.hop / Math.PI) !== Math.floor(prev / Math.PI)) sfx.hop();
        const hb = Math.abs(Math.sin(a.hop));
        if (a.jump > 0) a.jump = Math.max(0, a.jump - dt * 1.6);
        const jy = a.jump > 0 ? Math.sin((1 - a.jump) * Math.PI) * 1.1 : 0;
        let gy;
        if (this.walk) {
          if (a.fy == null) a.fy = this.walk.start(a.pos.x, a.pos.z);
          const f = this.walk.floor(a.pos.x, a.pos.z, a.fy);
          if (f !== null) a.fy = f;
          gy = a.fy;
        } else gy = this.groundAt(a.pos.x, a.pos.z);
        a.group.position.set(a.pos.x, Math.max(gy, this.cellAt(a.pos.x, a.pos.z) === T.WATER ? -0.25 : gy), a.pos.z);
        a.body.position.y = hb * 0.3 + jy;
        const sq = a.moving || a.jump > 0 ? hb : 0;
        a.body.scale.set(1.06 - 0.1 * sq, 0.88 + 0.2 * sq, 1.06 - 0.1 * sq);
        a.shadow.scale.setScalar((1 - (hb * 0.3 + jy) * 0.35) * (a.ring.scale.x));
        // bote do ataque e tremidinha de quem levou
        if (a.lunge > 0) a.lunge = Math.max(0, a.lunge - dt * 3.5);
        const lg = Math.sin((1 - a.lunge) * Math.PI) * 0.35 * (a.lunge > 0 ? 1 : 0);
        a.body.position.x = Math.sin(a.yaw) * lg; a.body.position.z = Math.cos(a.yaw) * lg;
        a.body.rotation.set(lg * 0.6, a.yaw, 0, 'YXZ');
        if (a.hit > 0) {
          a.hit = Math.max(0, a.hit - dt * 2.5);
          a.body.position.x += Math.sin(now / 25) * 0.08 * a.hit;
          a.body.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissive.setRGB(a.hit * 0.8, 0, 0); });
          if (a.hit === 0) a.body.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissive.setRGB(0, 0, 0); });
        }
      }

      // câmera atrás do boneco (ou livre)
      const focus = me ? { x: me.pos.x, y: me.group.position.y + 0.85, z: me.pos.z } : { x: this.free.x, y: this.groundAt(this.free.x, this.free.z) + 0.8, z: this.free.z };
      const c = this.cam, cp = Math.cos(c.pitch);
      let cx = focus.x + Math.sin(c.yaw) * cp * c.dist, cz = focus.z + Math.cos(c.yaw) * cp * c.dist, cy = focus.y + Math.sin(c.pitch) * c.dist;
      // se um muro ou árvore fica entre a câmera e o boneco, a câmera chega mais perto
      if (!me || [T.WALL, T.BUILDING].includes(this.cellAt(focus.x, focus.z))) this.camHit = 1;
      else if (this.walk) {
        // modelo 3D: anda pelo raio da câmera e para antes da primeira parede ou laje
        const len = Math.hypot(cx - focus.x, cy - focus.y, cz - focus.z), steps = Math.ceil(len / 0.15);
        let k = 1;
        for (let i = 2; i <= steps; i++) {
          const t = i / steps;
          if (this.walk.solid(focus.x + (cx - focus.x) * t, focus.y + (cy - focus.y) * t, focus.z + (cz - focus.z) * t)) { k = Math.max(0.15, t - 0.25 / len); break; }
        }
        this.camHit = k;
      }
      else if ((this.frameN = (this.frameN || 0) + 1) % 2 === 0 || this.camHit === undefined) {
        const from = new THREE.Vector3(focus.x, focus.y, focus.z), dir = new THREE.Vector3(cx - focus.x, cy - focus.y, cz - focus.z);
        const len = dir.length(); dir.normalize();
        this.ray.set(from, dir); this.ray.far = len;
        const hit = this.ray.intersectObjects(this.blockers, false)[0];
        this.camHit = hit ? Math.max(0.6, hit.distance - 0.25) / len : 1;
      }
      // chega perto na hora; volta devagar (sem tranco)
      this.camK = this.camK == null || this.camHit < this.camK ? this.camHit : this.camK + (this.camHit - this.camK) * Math.min(1, dt * 3);
      const kk = this.camK;
      cx = focus.x + (cx - focus.x) * kk; cy = focus.y + (cy - focus.y) * kk; cz = focus.z + (cz - focus.z) * kk;
      cy = Math.max(cy, this.groundAt(cx, cz, this.walk ? cy : undefined) + 0.35);
      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(focus.x, focus.y, focus.z);
      // sol e sombras acompanham quem está jogando
      this.sun.position.set(focus.x + 12, 22, focus.z + 8);
      this.sun.target.position.set(focus.x, 0, focus.z);
      this.motes.position.set(focus.x, focus.y - 1, focus.z);
      this.motes.rotation.y += dt * 0.02;
      if (this.torchLights && now - (this.torchAt || 0) > 400) {
        this.torchAt = now;
        const near = this.torches.map(t => [Math.hypot(t.x - focus.x, t.z - focus.z), t]).sort((p, q) => p[0] - q[0]).slice(0, this.torchLights.length);
        this.torchLights.forEach((l, i) => { const t = near[i]?.[1]; l.visible = !!t && near[i][0] < 26; if (t) l.position.set(t.x, t.y + 0.45, t.z); });
      }
      if (this.torchLights) this.torchLights.forEach((l, i) => { l.intensity = 2.6 + Math.sin(now / 90 + i * 1.7) * 0.35 + Math.sin(now / 37 + i) * 0.2; });
      if (this.waterTex) { this.waterTex.offset.x += dt * 0.02; this.waterTex.offset.y += dt * 0.012; }
      if (this.hasLava) this.groundMat.emissiveIntensity = 0.75 + Math.sin(now / 500) * 0.25;
      this.fx = this.fx.filter(f => { const alive = f.step(now); if (!alive) f.dispose(); return alive; });
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(frame);
  }
}

function turn(a, b, k) {
  let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * Math.min(1, k);
}
