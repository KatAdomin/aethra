// Dados 3D rolando na mesa, com física (three.js + cannon-es).
// O resultado vem do servidor: primeiro a física é simulada até os dados pararem, depois as faces são
// numeradas para que a face de cima mostre exatamente o número sorteado, e só então a animação é exibida.
import * as THREE from './vendor/three.module.min.js';
import * as CANNON from './vendor/cannon-es.min.js';

const PHI = (1 + Math.sqrt(5)) / 2;
const FPS = 60;
const MAX_DICE = 24;
// Tamanho do dado na mesa 3D (unidades do dado -> unidades da cena). Igual para todo mundo.
export const DIE_SCALE = 0.6;
// Amortecimento por quadro já calculado (0.92^(1/60) e 0.9^(1/60)). Fica escrito como número para a
// simulação dar exatamente igual em qualquer navegador (Math.pow pode variar no último dígito).
const LIN_DAMP = 0.9986112716945181, ANG_DAMP = 0.9982455322867291;

// Sorteio com semente (mulberry32): a mesma semente dá a mesma sequência em todo aparelho.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// arredonda para todo navegador usar exatamente os mesmos números
const fix = (x) => Math.round(x * 1e6) / 1e6;

// ---------- formas ----------
function d10Vertices() {
  const c = Math.cos(Math.PI / 5);
  const a = (1 - c) / (1 + c);            // altura do anel que deixa as faces (pipas) planas
  const v = [[0, 1, 0], [0, -1, 0]];
  for (let i = 0; i < 10; i++) {
    const ang = i * Math.PI / 5;
    v.push([Math.cos(ang), i % 2 ? -a : a, Math.sin(ang)]);
  }
  return v;
}

const SHAPES = {
  4: { verts: [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]], radius: 1.45, font: 0.2 },
  6: { verts: [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z]))), radius: 1.2, font: 0.5 },
  8: { verts: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], radius: 1.25, font: 0.3 },
  10: { verts: d10Vertices(), radius: 1.2, font: 0.3 },
  12: {
    verts: [
      ...[-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z]))),
      ...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [[0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [b * PHI, 0, a / PHI]])),
    ],
    radius: 1.25, font: 0.36,
  },
  20: {
    verts: [-1, 1].flatMap(a => [-1, 1].flatMap(b => [[0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]])),
    radius: 1.3, font: 0.28,
  },
};

// Acha as faces de um poliedro convexo a partir dos vértices (com a ordem anti-horária vista de fora).
function hull(verts) {
  const V = verts.map(v => new THREE.Vector3(...v));
  const eps = 1e-4;
  const faces = [];
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) for (let k = j + 1; k < V.length; k++) {
    const n = new THREE.Vector3().subVectors(V[j], V[i]).cross(new THREE.Vector3().subVectors(V[k], V[i]));
    if (n.lengthSq() < 1e-10) continue;
    n.normalize();
    let d = n.dot(V[i]);
    let pos = 0, neg = 0;
    for (const p of V) { const s = n.dot(p) - d; if (s > eps) pos++; else if (s < -eps) neg++; }
    if (pos && neg) continue;
    if (pos) { n.negate(); d = -d; }
    if (faces.some(f => f.normal.dot(n) > 0.9999)) continue;     // plano já encontrado
    const idx = V.map((p, m) => (Math.abs(n.dot(p) - d) < eps ? m : -1)).filter(m => m >= 0);
    const c = idx.reduce((acc, m) => acc.add(V[m]), new THREE.Vector3()).divideScalar(idx.length);
    const u = new THREE.Vector3().subVectors(V[idx[0]], c).normalize();
    const w = new THREE.Vector3().crossVectors(n, u);
    idx.sort((a, b) => {
      const pa = new THREE.Vector3().subVectors(V[a], c), pb = new THREE.Vector3().subVectors(V[b], c);
      return Math.atan2(pa.dot(w), pa.dot(u)) - Math.atan2(pb.dot(w), pb.dot(u));
    });
    faces.push({ idx, normal: n, center: c });
  }
  return { V, faces };
}

const shapeCache = new Map();
function getShape(sides) {
  if (shapeCache.has(sides)) return shapeCache.get(sides);
  const def = SHAPES[sides];
  const maxLen = Math.max(...def.verts.map(v => Math.hypot(...v)));
  const scaled = def.verts.map(v => v.map(x => x / maxLen * def.radius));
  const { V, faces } = hull(scaled);
  for (const f of faces) f.center = f.idx.reduce((acc, m) => acc.add(V[m]), new THREE.Vector3()).divideScalar(f.idx.length);
  const shape = { sides, V, faces, font: def.font };
  shapeCache.set(sides, shape);
  return shape;
}

// ---------- texturas com os números ----------
const texCache = new Map();
const TEX = 256;

function textColorFor(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 150 ? '#1a1208' : '#fff8ea';
}

function baseCanvas(color) {
  const c = document.createElement('canvas');
  c.width = c.height = TEX;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, TEX, TEX);
  return { c, g };
}

function drawNumber(g, text, x, y, size, color, angle = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = color;
  g.font = `800 ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 0, 0);
  if (text === '6' || text === '9') g.fillRect(-size * 0.22, size * 0.42, size * 0.44, size * 0.08);   // sublinhado
  g.restore();
}

function labelTexture(text, color, font) {
  const key = `${text}|${color}|${font}`;
  if (texCache.has(key)) return texCache.get(key);
  const { c, g } = baseCanvas(color);
  const size = TEX * font * (text.length > 1 ? 0.82 : 1);
  drawNumber(g, text, TEX / 2, TEX / 2, size, textColorFor(color));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

// d4: cada face mostra 3 números, um perto de cada canto; vale o número do canto de cima.
function d4Texture(face, uvs, vertexLabels, color) {
  const key = `d4|${face.idx.map(i => vertexLabels[i]).join(',')}|${color}`;
  if (texCache.has(key)) return texCache.get(key);
  const { c, g } = baseCanvas(color);
  const col = textColorFor(color);
  face.idx.forEach((vi, k) => {
    const [u, v] = uvs[k];
    const cx = TEX / 2, cy = TEX / 2;
    const px = u * TEX, py = (1 - v) * TEX;
    const x = cx + (px - cx) * 0.55, y = cy + (py - cy) * 0.55;
    drawNumber(g, vertexLabels[vi], x, y, TEX * 0.2, col, Math.atan2(py - cy, px - cx) + Math.PI / 2);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

// Geometria com uma "fatia" por face (cada face tem seu material/número) e coordenadas de textura planas.
function buildGeometry(shape) {
  const pos = [], nor = [], uv = [], faceUVs = [];
  const geo = new THREE.BufferGeometry();
  let start = 0;
  shape.faces.forEach((f, fi) => {
    const pts = f.idx.map(i => shape.V[i]);
    let up;
    if (shape.sides === 4) up = new THREE.Vector3().subVectors(pts[0], f.center).normalize();
    else up = new THREE.Vector3().addVectors(pts[0], pts[1]).multiplyScalar(0.5).sub(f.center).normalize();
    const right = new THREE.Vector3().crossVectors(up, f.normal).normalize();
    const ext = Math.max(...pts.map(p => p.distanceTo(f.center))) * 1.02;
    const toUV = (p) => {
      const d = new THREE.Vector3().subVectors(p, f.center);
      return [0.5 + d.dot(right) / (2 * ext), 0.5 + d.dot(up) / (2 * ext)];
    };
    faceUVs.push(pts.map(toUV));
    const cUV = toUV(f.center);
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k], b = pts[(k + 1) % pts.length];
      for (const [p, t] of [[f.center, cUV], [a, toUV(a)], [b, toUV(b)]]) {
        pos.push(p.x, p.y, p.z);
        nor.push(f.normal.x, f.normal.y, f.normal.z);
        uv.push(t[0], t[1]);
      }
    }
    const count = pts.length * 3;
    geo.addGroup(start, count, fi);
    start += count;
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return { geo, faceUVs };
}

const geoCache = new Map();
function getGeometry(sides) {
  if (!geoCache.has(sides)) geoCache.set(sides, buildGeometry(getShape(sides)));
  return geoCache.get(sides);
}

// ---------- quais dados mostrar ----------
// Cada dado: { sides, target (texto da face que deve ficar para cima), labels (texto de cada face/vértice), kept }
function diceFromEntry(entry) {
  const list = [];
  for (const group of entry.dice || []) {
    group.results.forEach((value, i) => {
      const kept = group.kept ? group.kept[i] : true;
      const s = group.sides;
      if (s === 100) {
        const tens = value === 100 ? 0 : Math.floor(value / 10);
        list.push({ sides: 10, labels: Array.from({ length: 10 }, (_, k) => `${k}0`), target: `${tens}0`, kept });
        list.push({ sides: 10, labels: Array.from({ length: 10 }, (_, k) => String(k)), target: String(value % 10), kept });
      } else if (SHAPES[s]) {
        list.push({ sides: s, labels: Array.from({ length: s }, (_, k) => String(k + 1)), target: String(value), kept });
      }
    });
  }
  return list.slice(0, MAX_DICE);
}

// Um dado solto (para mostrar na mão antes de lançar).
export function dieMesh(sides, color) {
  const s = SHAPES[sides] ? sides : 20;
  const shape = getShape(s);
  const { geo, faceUVs } = getGeometry(s);
  const labels = Array.from({ length: s }, (_, k) => String(k + 1));
  const c = /^#[0-9a-f]{6}$/i.test(color || '') ? color : '#e6b450';
  const mats = shape.faces.map((f, fi) => new THREE.MeshStandardMaterial({
    map: s === 4 ? d4Texture(f, faceUVs[fi], labels, c) : labelTexture(labels[fi], c, shape.font),
    roughness: 0.38, metalness: 0.04,
  }));
  const mesh = new THREE.Mesh(geo, mats);
  mesh.castShadow = true;
  return mesh;
}

// ---------- mesa ----------
export class DiceTable {
  constructor(container) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.canvas = this.renderer.domElement;
    this.canvas.className = 'dice-canvas';
    container.append(this.canvas);
    this.badge = document.createElement('div');
    this.badge.className = 'dice-total';
    container.append(this.badge);

    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xfff3e0, 0x2a1a0e, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-7, 20, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 4;
    this.sun = sun;
    this.scene.add(sun, sun.target);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.42 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);

    this.queue = [];
    this.busy = false;
    this.meshes = [];
  }

  // Mesa 3D: os dados passam a cair DENTRO da cena dela (ficam na mesa quando a câmera mexe, fazem sombra
  // com a luz da mesa). Sem host, desenha numa camada própria por cima do mapa 2D.
  setHost(host) {
    if (host === this.host) return;
    this.clear();
    this.host = host || null;
  }

  // Ajusta câmera e bordas da mesa ao tamanho atual do mapa na tela.
  layout() {
    const w = this.container.clientWidth, hgt = this.container.clientHeight;
    if (!w || !hgt) return false;
    this.renderer.setSize(w, hgt, false);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = hgt + 'px';
    const diePx = Math.max(46, Math.min(84, Math.min(w, hgt) * 0.13));
    const unitsH = hgt * 2.4 / diePx;                 // altura visível da mesa, em unidades do dado
    const fov = this.camera.fov * Math.PI / 180;
    const dist = unitsH / 2 / Math.tan(fov / 2);
    this.camera.aspect = w / hgt;
    this.camera.position.set(0, dist * 0.95, dist * 0.3);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();   // sem isto, a 1ª rolagem usava a câmera antiga e as bordas saíam erradas
    // canto da tela -> ponto na mesa (y = 0)
    const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    const at = (x, y) => { ray.setFromCamera(new THREE.Vector2(x, y), this.camera); return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null; };
    const tl = at(-1, 1), tr = at(1, 1), bl = at(-1, -1), br = at(1, -1);
    if (!tl || !tr || !bl || !br) return false;
    const m = 0.94;
    this.bounds = {
      x: Math.min(Math.abs(tl.x), Math.abs(tr.x), Math.abs(bl.x), Math.abs(br.x)) * m,
      zTop: Math.max(tl.z, tr.z) * m,
      zBottom: Math.min(bl.z, br.z) * m,
    };
    const span = Math.max(this.bounds.x * 2, this.bounds.zBottom - this.bounds.zTop);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 1; sc.far = 80;
    sc.updateProjectionMatrix();
    return true;
  }

  // Devolve uma promessa que se cumpre quando os dados param (ou quando a animação não acontece),
  // para o resultado só ser revelado no chat depois do suspense.
  play(entry) {
    if (document.visibilityState === 'hidden') return Promise.resolve();
    return new Promise((resolve) => {
      try { if (!this.enqueue(entry, resolve)) resolve(); }
      catch (e) { console.warn('Falha ao animar os dados:', e); resolve(); this.clear(); }
    });
  }

  enqueue(entry, done = () => {}) {
    const dice = diceFromEntry(entry);
    if (!dice.length) return false;
    if (this.queue.length >= 3) this.queue.shift().done();
    this.queue.push({ entry, dice, done });
    if (!this.busy) this.next();
    return true;
  }

  clear() {
    cancelAnimationFrame(this.fadeRaf);
    for (const j of this.queue) j.done();
    this.current?.done();
    this.current = null;
    this.queue = [];
    cancelAnimationFrame(this.raf);
    clearTimeout(this.fadeTimer);
    this.removeMeshes();
    this.canvas.classList.remove('show');
    this.badge.classList.remove('show');
    this.busy = false;
  }

  next() {
    try { this.run(); }
    catch (e) { console.warn('Falha ao animar os dados:', e); this.clear(); }
  }


  run() {
    const job = this.queue.shift();
    if (!job) { this.busy = false; return; }
    this.busy = true;
    this.current = job;
    clearTimeout(this.fadeTimer);
    cancelAnimationFrame(this.fadeRaf);
    this.removeMeshes();
    const t = job.entry.throw;
    let thr = null;
    if (this.host && t && Number.isFinite(t.x) && this.host.diceArena) {
      // lançamento compartilhado: a mesa inteira é a área, igual para todos (o mesmo arremesso em toda tela)
      const ar = this.host.diceArena();
      this.bounds = ar.bounds;
      this.group = new THREE.Group();
      this.group.position.copy(ar.origin);
      this.group.scale.setScalar(DIE_SCALE);
      this.host.s3.add(this.group);
      thr = { seed: t.seed >>> 0, x: t.x / DIE_SCALE, z: t.z / DIE_SCALE, vx: t.vx / DIE_SCALE, vz: t.vz / DIE_SCALE };
    } else if (this.host) {
      // área da mesa na frente de quem olha, no sistema do dado (x para a direita, z para quem olha)
      const fr = this.host.diceFrame();
      this.bounds = fr.bounds;
      this.group = new THREE.Group();
      this.group.position.copy(fr.origin);
      this.group.rotation.y = fr.yaw;
      this.group.scale.setScalar(fr.scale);
      this.host.s3.add(this.group);
    } else if (!this.layout()) { job.done(); this.current = null; this.busy = false; return; }
    const sim = this.simulate(job.dice, thr);
    this.prepareMeshes(job, sim);
    if (!this.host) this.canvas.classList.add('show');
    this.badge.classList.remove('show');
    this.animate(job, sim);
  }

  // Simula o arremesso inteiro antes de mostrar, guardando posição e rotação de cada quadro.
  // thr (opcional): arremesso compartilhado { seed, x, z, vx, vz } já em unidades do dado. Com ele, todos os
  // aparelhos simulam exatamente o mesmo lançamento; sem ele, sorteia um lançamento da beirada de baixo.
  simulate(dice, thr = null) {
    const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -42, 0) });
    world.allowSleep = true;
    world.solver.iterations = 12;
    const diceMat = new CANNON.Material('dado'), tableMat = new CANNON.Material('mesa'), wallMat = new CANNON.Material('borda');
    world.addContactMaterial(new CANNON.ContactMaterial(diceMat, tableMat, { friction: 0.28, restitution: 0.32 }));
    world.addContactMaterial(new CANNON.ContactMaterial(diceMat, diceMat, { friction: 0.12, restitution: 0.4 }));
    world.addContactMaterial(new CANNON.ContactMaterial(diceMat, wallMat, { friction: 0.05, restitution: 0.55 }));

    const floor = new CANNON.Body({ mass: 0, material: tableMat, shape: new CANNON.Plane() });
    floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(floor);
    const b = this.bounds;
    const wall = (x, z, rotY) => {
      const body = new CANNON.Body({ mass: 0, material: wallMat, shape: new CANNON.Plane() });
      body.position.set(x, 0, z);
      body.quaternion.setFromEuler(0, rotY, 0);
      world.addBody(body);
    };
    wall(-b.x, 0, Math.PI / 2);      // esquerda (normal para +x)
    wall(b.x, 0, -Math.PI / 2);      // direita
    wall(0, b.zTop, 0);              // fundo (normal para +z)
    wall(0, b.zBottom, Math.PI);     // frente

    const rnd = thr ? seeded(thr.seed) : Math.random;
    const R = () => rnd() * 2 - 1;
    let dir = null;
    if (thr) {
      const len = Math.sqrt(thr.vx * thr.vx + thr.vz * thr.vz) || 1;
      dir = { x: thr.vx / len, z: thr.vz / len };
    }
    const bodies = dice.map((d, i) => {
      const shape = getShape(d.sides);
      const poly = new CANNON.ConvexPolyhedron({
        vertices: shape.V.map(v => new CANNON.Vec3(fix(v.x), fix(v.y), fix(v.z))),
        faces: shape.faces.map(f => f.idx),
      });
      const body = new CANNON.Body({ mass: 1, material: diceMat, shape: poly,
        linearDamping: 0, angularDamping: 0, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.3 });
      if (dir) {
        // saem juntos da mão, espalhados de lado, na direção do gesto
        const side = ((i % 4) - 1.5) * 1.15 + R() * 0.3, back = Math.floor(i / 4) * 1.2 + rnd() * 0.3;
        const lim = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
        body.position.set(
          lim(thr.x - dir.z * side - dir.x * back, -b.x + 1.4, b.x - 1.4),
          2.2 + rnd() * 1.4 + Math.floor(i / 4) * 0.8,
          lim(thr.z + dir.x * side - dir.z * back, b.zTop + 1.4, b.zBottom - 1.4));
        const k = 0.88 + rnd() * 0.24, sideV = R() * 2.2;
        body.velocity.set(thr.vx * k - dir.z * sideV, 1 + rnd() * 3, thr.vz * k + dir.x * sideV);
      } else {
        // jogados da beirada de baixo da tela (lado de quem rola) para o meio da mesa
        const spread = Math.min(b.x * 0.7, 1.6 + dice.length * 0.5);
        body.position.set(R() * spread, 2.5 + (i % 4) * 1.4, b.zBottom - 1.2 - (i % 3) * 0.9);
        body.velocity.set(R() * 5, 1 + rnd() * 3, -(16 + rnd() * 8));
      }
      body.angularVelocity.set(R() * 22, R() * 22, R() * 22);
      // giro inicial sorteado sem seno/cosseno (que podem variar de um navegador para outro)
      let qx = R(), qy = R(), qz = R(), qw = R();
      const ql = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
      if (ql < 1e-3) { qx = qy = qz = 0; qw = 1; } else { qx /= ql; qy /= ql; qz /= ql; qw /= ql; }
      body.quaternion.set(qx, qy, qz, qw);
      world.addBody(body);
      return body;
    });

    const frames = [];
    const n = bodies.length;
    let still = 0;
    for (let step = 0; step < FPS * 8; step++) {
      world.step(1 / FPS);
      for (const bd of bodies) { bd.velocity.scale(LIN_DAMP, bd.velocity); bd.angularVelocity.scale(ANG_DAMP, bd.angularVelocity); }
      const f = new Float32Array(n * 7);
      bodies.forEach((bd, i) => {
        f.set([bd.position.x, bd.position.y, bd.position.z, bd.quaternion.x, bd.quaternion.y, bd.quaternion.z, bd.quaternion.w], i * 7);
      });
      frames.push(f);
      const slow = bodies.every(bd => bd.sleepState === CANNON.Body.SLEEPING ||
        (bd.velocity.lengthSquared() < 0.01 && bd.angularVelocity.lengthSquared() < 0.01));
      still = slow ? still + 1 : 0;
      if (still > 12 && step > FPS * 0.6) break;
    }
    return { frames, n };
  }

  // Descobre a face que parou para cima e troca os números para ela mostrar o resultado do servidor.
  prepareMeshes(job, sim) {
    const last = sim.frames[sim.frames.length - 1];
    const color = /^#[0-9a-f]{6}$/i.test(job.entry.color || '') ? job.entry.color : '#e6b450';
    job.dice.forEach((d, i) => {
      const shape = getShape(d.sides);
      const q = new THREE.Quaternion(last[i * 7 + 3], last[i * 7 + 4], last[i * 7 + 5], last[i * 7 + 6]);
      const labels = d.labels.slice();
      const items = d.sides === 4 ? shape.V : shape.faces.map(f => f.normal);
      let best = 0, bestY = -Infinity;
      items.forEach((v, k) => { const y = v.clone().applyQuaternion(q).y; if (y > bestY) { bestY = y; best = k; } });
      const want = labels.indexOf(d.target);
      if (want >= 0) [labels[best], labels[want]] = [labels[want], labels[best]];

      const { geo, faceUVs } = getGeometry(d.sides);
      const mats = shape.faces.map((f, fi) => new THREE.MeshStandardMaterial({
        map: d.sides === 4 ? d4Texture(f, faceUVs[fi], labels, color) : labelTexture(labels[fi], color, shape.font),
        roughness: 0.38, metalness: 0.04, transparent: true, opacity: 1,
      }));
      const mesh = new THREE.Mesh(geo, mats);
      mesh.castShadow = true;
      mesh.userData.kept = d.kept;
      mesh.userData.top = labels[best];      // face que ficou para cima (para conferência)
      mesh.userData.target = d.target;
      (this.host ? this.group : this.scene).add(mesh);
      this.meshes.push(mesh);
    });
  }

  animate(job, sim) {
    const t0 = performance.now();
    const total = sim.frames.length;
    const draw = () => {
      const k = Math.min(total - 1, Math.floor((performance.now() - t0) / 1000 * FPS));
      const f = sim.frames[k];
      this.meshes.forEach((m, i) => {
        m.position.set(f[i * 7], f[i * 7 + 1], f[i * 7 + 2]);
        m.quaternion.set(f[i * 7 + 3], f[i * 7 + 4], f[i * 7 + 5], f[i * 7 + 6]);
      });
      this.draw();
      if (k < total - 1) { this.raf = requestAnimationFrame(draw); return; }
      this.landed(job);
    };
    this.raf = requestAnimationFrame(draw);
  }

  landed(job) {
    job.done();
    if (this.current === job) this.current = null;
    // dados descartados (kh/kl) ficam apagados
    for (const m of this.meshes) if (!m.userData.kept) for (const mat of m.material) mat.opacity = 0.32;
    this.draw();
    const e = job.entry;
    this.badge.replaceChildren();
    const who = document.createElement('span');
    who.textContent = `${e.name}${e.label ? ' · ' + e.label : ''}`;
    const tot = document.createElement('b');
    tot.textContent = String(e.total);
    this.badge.append(who, tot);
    if (e.outcome) {
      const o = document.createElement('em');
      o.textContent = e.outcome.text;
      o.className = e.outcome.success ? 'ok' : 'fail';
      this.badge.append(o);
    }
    this.badge.style.setProperty('--c', /^#[0-9a-f]{6}$/i.test(e.color || '') ? e.color : '#e6b450');
    this.badge.classList.add('show');
    const hold = this.queue.length ? 900 : 2200;
    this.fadeTimer = setTimeout(() => {
      this.badge.classList.remove('show');
      if (this.queue.length) { this.next(); return; }
      const finish = () => { this.removeMeshes(); this.busy = false; if (this.queue.length) this.next(); };
      if (!this.host) { this.canvas.classList.remove('show'); this.fadeTimer = setTimeout(finish, 450); return; }
      // na mesa 3D os dados somem aos poucos
      const t0 = performance.now(), start = this.meshes.map(m => m.material[0].opacity);
      const fade = () => {
        const k = Math.min(1, (performance.now() - t0) / 450);
        this.meshes.forEach((m, i) => { for (const mat of m.material) mat.opacity = start[i] * (1 - k); });
        this.draw();
        if (k < 1) this.fadeRaf = requestAnimationFrame(fade); else finish();
      };
      this.fadeRaf = requestAnimationFrame(fade);
    }, hold);
  }

  draw() {
    if (this.host) this.host.dirty = true;
    else this.renderer.render(this.scene, this.camera);
  }

  removeMeshes() {
    for (const m of this.meshes) {
      m.parent?.remove(m);
      for (const mat of m.material) mat.dispose();
    }
    this.meshes = [];
    if (this.group) { this.group.parent?.remove(this.group); this.group = null; }
    if (this.host) this.host.dirty = true;
  }
}
