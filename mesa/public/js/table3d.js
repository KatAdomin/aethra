// Mesa 3D: a mesma sala do mapa 2D, vista como uma mesa de madeira de verdade.
// O mapa vira um tabuleiro em cima da mesa e cada token vira uma miniatura de papelão em pé, com base.
// As posições continuam em pixels do mapa (iguais às do 2D), então nada muda no servidor nem nas salas salvas.
//
// Controles
//   computador: arrastar (botão esquerdo) move a miniatura ou a visão; botão direito (ou Shift) gira e inclina;
//               rodinha dá zoom; Q e E giram a mesa.
//   celular:    um dedo move a miniatura ou a visão; dois dedos: pinça dá zoom, girar os dedos gira a mesa
//               e arrastar os dois dedos juntos para cima ou para baixo inclina a câmera.
//   dados:      com "Lançar com a mão", o dado escolhido fica na mão; arrastar na mesa e soltar lança
//               (a velocidade do gesto vira a força); um toque rápido joga para o meio da mesa; Esc cancela.
import * as THREE from './vendor/three.module.min.js';
import { dieMesh, DIE_SCALE } from './dice3d.js';
import { Objects3D } from './objects3d.js';
import { openCard } from './objects.js';
import { h, $, toast } from './util.js';
import { woodTexture } from './wood.js';
import { MapView, snapPiece, tapPiece } from './map.js';
import { sfx } from './sounds.js';
import { qualityConfig } from './settings.js';
import { Props3D } from './props3d.js';
import { Room3D } from './room3d.js';
import { seatYaw } from './seats.js';
import { buildMini } from './mini3d.js';

const COARSE = matchMedia('(pointer: coarse)').matches;
const BOARD = 20;               // lado maior do tabuleiro (unidades da cena)
const BOARD_TOP = 0.1;          // altura da superfície do mapa sobre a mesa
const PITCH_MIN = 0.32, PITCH_MAX = 1.5, PITCH_TABLE = 0.7;
const DIST_MIN = 2.5, DIST_MAX = 95;
const BASE_H = 0.12;            // altura da base da miniatura (proporcional ao tamanho)
const CARD_W = 0.86, CARD_H = 1.16;

export function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

// 'rgba(0,0,0,0.35)' ou '#rrggbb' -> { color, alpha }
function parseColor(str) {
  const m = /rgba?\(([^)]+)\)/i.exec(str || '');
  if (m) {
    const [r, g, b, a = 1] = m[1].split(',').map(Number);
    return { color: new THREE.Color(r / 255, g / 255, b / 255), alpha: a };
  }
  try { return { color: new THREE.Color(str), alpha: 1 }; } catch { return { color: new THREE.Color(0, 0, 0), alpha: 0.35 }; }
}

const imgCache = new Map();
function loadImage(src) {
  if (!imgCache.has(src)) {
    imgCache.set(src, new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => { imgCache.delete(src); resolve(null); };
      im.src = src;
    }));
  }
  return imgCache.get(src);
}

// Frente da miniatura: retrato (ou iniciais) num cartão com moldura na cor do dono.
function cardCanvas(img, name, color) {
  const W = 256, H = Math.round(256 * CARD_H / CARD_W);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = 26, b = 12;
  const rr = (x, y, w, hh, rad) => { g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + hh, rad); g.arcTo(x + w, y + hh, x, y + hh, rad); g.arcTo(x, y + hh, x, y, rad); g.arcTo(x, y, x + w, y, rad); g.closePath(); };
  g.fillStyle = color; rr(0, 0, W, H, r); g.fill();
  g.save(); rr(b, b, W - 2 * b, H - 2 * b, r - b / 2); g.clip();
  g.fillStyle = '#3a2a1b'; g.fillRect(0, 0, W, H);
  if (img) {
    const s = Math.max((W - 2 * b) / img.width, (H - 2 * b) / img.height);
    const w = img.width * s, hh = img.height * s;
    g.drawImage(img, (W - w) / 2, (H - hh) / 2 - (hh - (H - 2 * b)) * 0.15, w, hh);
  } else {
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#5a4128'); grd.addColorStop(1, '#2c1f12');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff4e2'; g.font = 'bold 104px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((name || '?').trim().slice(0, 2).toUpperCase(), W / 2, H / 2);
  }
  g.restore();
  return c;
}

export class Table3D {
  constructor(app) {
    this.app = app;
    this.view = $('#mapView');
    this.empty = $('#mapEmpty');
    this.banner = $('#sceneBanner');
    this.bar = $('#tokenBar');
    this.scene = null;
    this.renderedSceneId = undefined;
    this.tokens = new Map();    // id -> token (dados)
    this.minis = new Map();     // id -> miniatura 3D
    this.selected = null;
    this.drag = null;
    this.pointers = new Map();
    this.gesture = null;
    this.active = false;
    this.cam = { tx: 0, tz: 0, yaw: 0, pitch: PITCH_TABLE, dist: 30 };
    this.camAnim = null;
    this.dirty = true;
    this.board = { s: 1, w: BOARD, d: BOARD * 0.7 };
    this.table = { w: 34, d: 26 };
    this.ray = new THREE.Raycaster();
    this.seats = new Map();     // jogador -> placa e tapete do lugar
    this.hands = new Map();     // jogador -> mão 3D (dos outros)
    this.heldBy = new Map();    // miniatura -> jogador que está segurando
    this.camTouched = false;    // a pessoa mexeu na câmera (aí não recentraliza sozinho)
    this.lastSeat = undefined;
    this.handLast = 0; this.handOn = false;
    this.held = null;           // dados na minha mão, esperando o lançamento
    this.objs = new Map();      // baralhos, cartas, marcadores e anotações (dados do estado)
    this.setup();
    this.o3 = new Objects3D(this);
    this.props = new Props3D(this);
    this.bind();
  }

  // ---------- montagem da cena ----------
  setup() {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    this.canvas = r.domElement;
    this.canvas.className = 'table3d-canvas';
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this.canvas.addEventListener('webglcontextrestored', () => { this.dirty = true; });
    this.labels = h('div', { class: 'labels3d' });
    this.view.prepend(this.canvas, this.labels);
    this.maxTex = Math.min(r.capabilities.maxTextureSize || 4096, COARSE ? 3072 : 4096);
    this.aniso = Math.min(8, r.capabilities.getMaxAnisotropy());

    const s = this.s3 = new THREE.Scene();
    s.background = new THREE.Color(0x1a120c);
    s.fog = new THREE.Fog(0x1a120c, 160, 420);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.4, 420);

    this.hemi = new THREE.HemisphereLight(0xffeedd, 0x3b2615, 1.25);
    s.add(this.hemi);
    const lamp = this.lamp = new THREE.DirectionalLight(0xffe0b5, 2.4);
    lamp.position.set(-9, 34, 14);
    lamp.castShadow = true;
    lamp.shadow.bias = -0.0004;
    lamp.shadow.normalBias = 0.03;
    s.add(lamp, lamp.target);
    const fill = this.fillLight = new THREE.DirectionalLight(0xb9c8ff, 0.35);
    fill.position.set(12, 10, -16);
    s.add(fill);

    // mesa
    this.topMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0 });
    this.topMat.color.setHex(0x8a5a33);
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.6 });
    this.tableTop = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [edgeMat, edgeMat, this.topMat, edgeMat, edgeMat, edgeMat]);
    this.tableTop.receiveShadow = true;
    s.add(this.tableTop);
    // borda elevada em volta da mesa
    this.rims = [0, 1, 2, 3].map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), edgeMat);
      m.castShadow = true; m.receiveShadow = true; s.add(m); return m;
    });
    // a sala em volta (chão, paredes, móveis, lustre, pernas da mesa e cadeiras)
    this.room = new Room3D(this);

    woodTexture().then((url) => {
      if (!url) return;
      new THREE.TextureLoader().load(url, (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = this.aniso;
        this.woodTex = tex;
        this.topMat.map = tex; this.topMat.color.setHex(0xffffff); this.topMat.needsUpdate = true;
        this.layoutTable();
      });
    });

    // tabuleiro (mapa)
    this.boardGroup = new THREE.Group();
    // Moldura: quatro bordas EM VOLTA do mapa, nunca embaixo dele. Superfícies sobrepostas quase na mesma
    // altura piscam em celulares (o iPhone tem menos precisão de profundidade).
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a1c11, roughness: 0.85 });
    this.frame = new THREE.Group();
    this.frameParts = [0, 1, 2, 3].map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), frameMat);
      m.castShadow = true; m.receiveShadow = true; this.frame.add(m); return m;
    });
    // o mapa fica numa "folha" sem nada embaixo além da mesa (bem mais baixa)
    this.mapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    this.mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mapMat);
    this.mapMesh.rotation.x = -Math.PI / 2;
    this.mapMesh.position.y = BOARD_TOP;
    this.mapMesh.receiveShadow = true;
    this.gridMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      extensions: { derivatives: true },
      uniforms: { cells: { value: new THREE.Vector2(10, 10) }, color: { value: new THREE.Color(0, 0, 0) }, alpha: { value: 0.35 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec2 cells; uniform vec3 color; uniform float alpha; varying vec2 vUv;
        void main(){
          vec2 c = vec2(vUv.x, 1.0 - vUv.y) * cells;
          vec2 w = max(fwidth(c), vec2(1e-4));
          vec2 g = abs(fract(c + 0.5) - 0.5) / (w * 1.1);
          float line = 1.0 - min(min(g.x, g.y), 1.0);
          float fade = clamp(1.6 - max(w.x, w.y) * 6.0, 0.0, 1.0);
          gl_FragColor = vec4(color, alpha * line * fade);
        }`,
    });
    this.gridMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.gridMat);
    this.gridMesh.rotation.x = -Math.PI / 2;
    this.gridMesh.position.y = BOARD_TOP + 0.012;
    this.gridMesh.renderOrder = 1;
    this.boardGroup.add(this.frame, this.mapMesh, this.gridMesh);
    this.boardGroup.visible = false;
    s.add(this.boardGroup);

    // peças compartilhadas pelas miniaturas
    this.geo = {
      base: new THREE.CylinderGeometry(0.44, 0.48, BASE_H, 40),
      ring: new THREE.RingGeometry(0.36, 0.47, 40),
      halo: new THREE.RingGeometry(0.5, 0.62, 48),
      card: new THREE.BoxGeometry(CARD_W, CARD_H, 0.025),
    };
    this.baseMat = new THREE.MeshStandardMaterial({ color: 0x17110c, roughness: 0.45, metalness: 0.1 });
    this.handGeo = {
      palm: new THREE.SphereGeometry(0.5, 20, 14),
      finger: new THREE.CapsuleGeometry(0.075, 0.34, 4, 10),
      thumb: new THREE.CapsuleGeometry(0.085, 0.24, 4, 10),
      cuff: new THREE.CylinderGeometry(0.23, 0.25, 0.2, 20),
    };
    this.seatGeo = new THREE.PlaneGeometry(7, 2.6);
    this.cardEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.9 });

    this.applyQuality();
    this.layoutTable();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.view);
    this.loop = this.loop.bind(this);
    this.last = performance.now();
    requestAnimationFrame(this.loop);
  }

  layoutTable() {
    const { w: bw, d: bd } = this.board;
    const tw = this.table.w = Math.max(34, bw + 14), td = this.table.d = Math.max(26, bd + 12);
    this.tableTop.scale.set(tw, 1.4, td);
    this.tableTop.position.set(0, -0.7, 0);
    if (this.woodTex) this.woodTex.repeat.set(tw / 19, td / 19);
    this.room.layout(tw, td);
    const rimW = 0.9, rimH = 0.55;
    const [n, so, e, wv] = this.rims;
    n.scale.set(tw + rimW * 2, rimH, rimW); n.position.set(0, rimH / 2 - 0.05, -td / 2 - rimW / 2);
    so.scale.set(tw + rimW * 2, rimH, rimW); so.position.set(0, rimH / 2 - 0.05, td / 2 + rimW / 2);
    e.scale.set(rimW, rimH, td); e.position.set(tw / 2 + rimW / 2, rimH / 2 - 0.05, 0);
    wv.scale.set(rimW, rimH, td); wv.position.set(-tw / 2 - rimW / 2, rimH / 2 - 0.05, 0);
    const sc = this.lamp.shadow.camera, half = Math.max(tw, td) / 2 + 3;
    sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = 90;
    sc.updateProjectionMatrix();
    this.dirty = true;
  }

  // qualidade gráfica (Configurações): nitidez, sombras e limite de quadros
  applyQuality() {
    const cfg = this.quality = qualityConfig();
    const r = this.renderer, lamp = this.lamp;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.pr));
    const type = cfg.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    const changed = r.shadowMap.enabled !== cfg.shadows || r.shadowMap.type !== type;
    r.shadowMap.enabled = cfg.shadows;
    r.shadowMap.type = type;
    if (lamp.shadow.mapSize.x !== cfg.map) {
      lamp.shadow.mapSize.set(cfg.map, cfg.map);
      lamp.shadow.map?.dispose(); lamp.shadow.map = null;
    }
    r.shadowMap.needsUpdate = true;
    if (changed) this.s3.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    this.resize();
    this.dirty = true;
  }

  resize() {
    const w = this.view.clientWidth, hh = this.view.clientHeight;
    if (!w || !hh) return;
    this.renderer.setSize(w, hh, false);
    this.camera.aspect = w / hh;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  // ---------- coordenadas ----------
  mapToWorld(x, y) {
    const { s } = this.board, sc = this.scene;
    return { x: (x - sc.width / 2) * s, z: (y - sc.height / 2) * s };
  }

  worldToMap(x, z) {
    const { s } = this.board, sc = this.scene;
    return { x: x / s + sc.width / 2, y: z / s + sc.height / 2 };
  }

  // ponto da superfície (altura y) embaixo do dedo/mouse
  groundAt(clientX, clientY, y = BOARD_TOP) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const p = new THREE.Vector3();
    return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p) ? p : null;
  }

  toWorld(clientX, clientY) {
    const p = this.groundAt(clientX, clientY);
    return p && this.scene ? this.worldToMap(p.x, p.z) : { x: 0, y: 0 };
  }

  viewCenter() {
    const r = this.view.getBoundingClientRect();
    const c = this.toWorld(r.left + r.width / 2, r.top + r.height / 2);
    if (!this.scene) return c;
    return { x: Math.min(this.scene.width, Math.max(0, c.x)), y: Math.min(this.scene.height, Math.max(0, c.y)) };
  }

  freeSpot() { return MapView.prototype.freeSpot.call(this); }

  // ---------- câmera ----------
  applyCam(c = this.cam) {
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    this.camera.position.set(c.tx + c.dist * cp * Math.sin(c.yaw), c.dist * sp, c.tz + c.dist * cp * Math.cos(c.yaw));
    this.camera.lookAt(c.tx, 0, c.tz);
    this.camera.updateMatrixWorld();
    this.dirty = true;
  }

  clampCam() {
    const c = this.cam;
    c.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, c.pitch));
    c.dist = Math.min(DIST_MAX, Math.max(DIST_MIN, c.dist));
    const lx = this.table.w / 2 + 2, lz = this.table.d / 2 + 2;
    c.tx = Math.min(lx, Math.max(-lx, c.tx));
    c.tz = Math.min(lz, Math.max(-lz, c.tz));
  }

  animateCam(to, ms = 450) {
    this.camAnim = { from: { ...this.cam }, to: { ...this.cam, ...to }, t0: performance.now(), ms };
    // gira pelo caminho mais curto
    const d = this.camAnim.to.yaw - this.camAnim.from.yaw;
    this.camAnim.to.yaw = this.camAnim.from.yaw + Math.atan2(Math.sin(d), Math.cos(d));
  }

  // distância para o tabuleiro inteiro caber na tela
  fitDist(c) {
    if (!this.scene) return 26;
    const { w, d } = this.board;
    const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => new THREE.Vector3(x, BOARD_TOP, z));
    let lo = DIST_MIN, hi = DIST_MAX;
    const cam0 = { ...this.cam };
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      this.applyCam({ ...c, dist: mid });
      const inside = corners.every(v => { const p = v.clone().project(this.camera); return Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.9 && p.z < 1; });
      if (inside) hi = mid; else lo = mid;
    }
    this.applyCam(cam0);
    return hi;
  }

  fit(animate = true) {
    this.camTouched = false;
    const to = { tx: 0, tz: 0, yaw: this.seatYaw(), pitch: PITCH_TABLE };
    to.dist = Math.min(DIST_MAX, this.fitDist({ ...this.cam, ...to }) * 1.08);   // uma folga para ver a sala em volta
    if (animate && this.active) this.animateCam(to); else { Object.assign(this.cam, to); this.applyCam(); }
  }

  // Cada pessoa olha a mesa do próprio lugar.
  me() { const st = this.app.state; return st && st.players.find(p => p.id === st.you); }
  seatYaw() { const me = this.me(); return me && Number.isInteger(me.seat) ? seatYaw(me.seat) : 0; }

  zoomCenter(f) { this.camTouched = true; this.animateCam({ dist: Math.min(DIST_MAX, Math.max(DIST_MIN, this.cam.dist / f)) }, 220); }
  rotateStep(dir) { this.camTouched = true; this.animateCam({ yaw: this.cam.yaw + dir * Math.PI / 4 }, 380); }
  toggleTop() {
    this.camTouched = true;
    const top = this.cam.pitch > 1.3;
    this.animateCam({ pitch: top ? PITCH_TABLE : PITCH_MAX, yaw: top ? this.cam.yaw : Math.round(this.cam.yaw / (Math.PI / 2)) * (Math.PI / 2) }, 450);
  }

  panPixels(dx, dy) {
    const c = this.cam;
    const wpp = 2 * c.dist * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / (this.view.clientHeight || 600);
    const k = wpp, kf = wpp / Math.max(Math.sin(c.pitch), 0.45);
    const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);       // direita na tela
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);      // para longe da câmera
    c.tx += -rx * dx * k + fx * dy * kf;
    c.tz += -rz * dx * k + fz * dy * kf;
    this.clampCam();
    this.applyCam();
  }

  // ---------- desenho ----------
  setActive(on) {
    this.active = on;
    this.canvas.style.display = on ? '' : 'none';
    this.labels.style.display = on ? '' : 'none';
    if (on) { this.renderedSceneId = undefined; this.resize(); if (this.app.state) this.render(); }
    else { this.drag = null; this.pointers.clear(); this.cancelHold(); this.handOff(); }
  }

  render() {
    if (!this.active) return;
    const st = this.app.state;
    this.room.setTheme(st.theme);
    const scene = st.scenes.find(s => s.id === this.app.viewSceneId()) || null;
    this.scene = scene;
    MapView.prototype.renderBanner.call(this, scene);
    this.afterRender = () => {
      this.renderSeats();
      this.props.sync();
      for (const [id] of this.hands) if (!st.players.some(p => p.id === id && p.online)) this.removeHand(id);
      const seat = this.me()?.seat;
      if (this.lastSeat !== undefined && seat !== this.lastSeat && !this.camTouched) this.fit();
      this.lastSeat = seat;
    };

    if (!scene) {
      MapView.prototype.renderEmpty.call(this);
      this.boardGroup.visible = false;
      if (this.renderedSceneId !== null) { this.board = { s: 1, w: BOARD, d: BOARD * 0.7 }; this.layoutTable(); this.fit(false); }
      for (const id of [...this.minis.keys()]) this.removeMini(id);
      this.tokens.clear();
      this.o3.clear();
      this.renderedSceneId = null;
      this.select(null);
      this.afterRender();
      this.dirty = true;
      return;
    }
    this.empty.style.display = 'none';

    if (this.renderedSceneId !== scene.id) {
      this.renderedSceneId = scene.id;
      const s = BOARD / Math.max(scene.width, scene.height);
      this.board = { s, w: scene.width * s, d: scene.height * s };
      this.mapMesh.scale.set(this.board.w, this.board.d, 1);
      this.gridMesh.scale.set(this.board.w, this.board.d, 1);
      {
        const { w, d } = this.board, t = 0.28, hh = BOARD_TOP + 0.05;   // borda um pouco mais alta que o mapa
        const [n, so, e, wv] = this.frameParts;
        n.scale.set(w + 2 * t, hh, t); n.position.set(0, hh / 2, -d / 2 - t / 2);
        so.scale.set(w + 2 * t, hh, t); so.position.set(0, hh / 2, d / 2 + t / 2);
        e.scale.set(t, hh, d); e.position.set(w / 2 + t / 2, hh / 2, 0);
        wv.scale.set(t, hh, d); wv.position.set(-w / 2 - t / 2, hh / 2, 0);
      }
      this.boardGroup.visible = true;
      this.layoutTable();
      this.loadMap(scene.image);
      for (const id of [...this.minis.keys()]) this.removeMini(id);
      this.tokens.clear();
      this.o3.clear();
      this.select(null);
      this.fit(false);
    }
    this.gridMesh.visible = !!scene.showGrid;
    this.previewGrid(scene.gridSize);
    const gc = parseColor(scene.gridColor || 'rgba(0,0,0,0.35)');
    this.gridMat.uniforms.color.value.copy(gc.color);
    this.gridMat.uniforms.alpha.value = Math.min(1, gc.alpha * 1.25);

    const seen = new Set();
    for (const t of st.tokens.filter(k => k.sceneId === scene.id)) {
      seen.add(t.id);
      this.tokens.set(t.id, t);
      this.drawMini(t);
    }
    for (const id of [...this.minis.keys()]) if (!seen.has(id)) { this.removeMini(id); this.tokens.delete(id); }
    this.o3.sync(scene);
    if (this.selected && !this.tokens.has(this.selected) && !this.objs.has(this.selected)) this.select(null);
    else if (this.selected) this.renderBar();
    this.afterRender();
    this.dirty = true;
  }

  // ---------- lugares ao redor da mesa ----------
  // ponto da borda da mesa na direção do lugar (inset: quanto para dentro)
  seatPoint(yaw, inset = 0) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    const hw = this.table.w / 2 - inset, hd = this.table.d / 2 - inset;
    const tx = Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : Infinity, tz = Math.abs(dz) > 1e-6 ? hd / Math.abs(dz) : Infinity;
    const t = Math.min(tx, tz);
    return { x: dx * t, z: dz * t, edgeYaw: tx < tz ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : (dz > 0 ? 0 : Math.PI) };
  }

  renderSeats() {
    const st = this.app.state;
    this.room.syncChairs(st.players);
    const seen = new Set();
    for (const p of st.players) {
      if (!Number.isInteger(p.seat)) continue;
      seen.add(p.id);
      const isM = p.id === st.masterId;
      const key = [p.name, p.color, p.seat, p.online, this.table.w, this.table.d, isM, p.id === st.you].join('|');
      let s = this.seats.get(p.id);
      if (s && s.key === key) continue;
      if (!s) {
        const plate = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
        const mat = new THREE.Mesh(this.seatGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
        mat.rotation.x = -Math.PI / 2;
        const matG = new THREE.Group(); matG.add(mat);
        this.s3.add(plate, matG);
        s = { plate, mat, matG };
        this.seats.set(p.id, s);
      }
      s.key = key;
      // placa com o nome, em pé na borda (sempre de frente para quem olha)
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = '#1b130cee'; g.strokeStyle = p.color; g.lineWidth = 10;
      g.beginPath(); g.roundRect ? g.roundRect(6, 6, 500, 116, 40) : g.rect(6, 6, 500, 116); g.fill(); g.stroke();
      g.fillStyle = '#fff4e2'; g.font = 'bold 54px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let name = (isM ? '👑 ' : '') + p.name;
      while (g.measureText(name).width > 440 && name.length > 3) name = name.slice(0, -2) + '…';
      g.fillText(name, 256, 68);
      s.plate.material.map?.dispose();
      s.plate.material.map = new THREE.CanvasTexture(c);
      s.plate.material.map.colorSpace = THREE.SRGBColorSpace;
      s.plate.material.opacity = p.online ? 1 : 0.4;
      s.plate.visible = p.id !== st.you;     // a sua própria plaquinha ficaria enorme na frente da câmera
      s.plate.material.needsUpdate = true;
      const yaw = seatYaw(p.seat);
      const edge = this.seatPoint(yaw, 0.1);
      s.plate.position.set(edge.x, 1.35, edge.z);
      s.plate.scale.set(4.2, 1.05, 1);
      // "tapete" na cor do jogador na frente do lugar
      const mp = this.seatPoint(yaw, 1.7);
      s.matG.position.set(mp.x, 0.004, mp.z);
      s.matG.rotation.y = edge.edgeYaw;
      s.mat.material.color.set(p.color);
      s.mat.material.opacity = p.online ? 0.38 : 0.14;
    }
    for (const [id, s] of this.seats) {
      if (seen.has(id)) continue;
      this.s3.remove(s.plate, s.matG);
      s.plate.material.map?.dispose(); s.plate.material.dispose(); s.mat.material.dispose();
      this.seats.delete(id);
    }
    this.dirty = true;
  }

  // ---------- mãos ----------
  makeHand(color) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.45), roughness: 0.7 });
    const root = new THREE.Group(), tilt = new THREE.Group();
    tilt.rotation.x = 0.32;              // dedos apontando um pouco para baixo
    root.add(tilt);
    const palm = new THREE.Mesh(this.handGeo.palm, mat);
    palm.scale.set(0.62, 0.22, 0.7);
    const fingers = [];
    [0.3, 0.38, 0.36, 0.28].forEach((len, i) => {
      const pivot = new THREE.Group();
      pivot.position.set(-0.22 + i * 0.145, 0, 0.3);
      const f = new THREE.Mesh(this.handGeo.finger, mat);
      f.rotation.x = Math.PI / 2; f.scale.set(1, len / 0.34, 1); f.position.z = len / 2 + 0.06;
      pivot.add(f); tilt.add(pivot); fingers.push(pivot);
    });
    const thumb = new THREE.Group();
    thumb.position.set(-0.3, 0, 0.02); thumb.rotation.y = -0.9;
    const tm = new THREE.Mesh(this.handGeo.thumb, mat);
    tm.rotation.x = Math.PI / 2; tm.position.z = 0.2;
    thumb.add(tm);
    const cuff = new THREE.Mesh(this.handGeo.cuff, cuffMat);
    cuff.rotation.x = Math.PI / 2; cuff.position.z = -0.42;
    tilt.add(palm, thumb, cuff);
    root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    root.scale.setScalar(2.1);            // do tamanho de uma mão perto das miniaturas
    root.visible = false;
    this.s3.add(root);
    return { root, fingers, thumb, mats: [mat, cuffMat] };
  }

  remoteHand(m) {
    const st = this.app.state;
    if (!st || m.id === st.you) return;
    const owner = st.players.find(p => p.id === m.id);
    if (!owner) return;
    let hd = this.hands.get(m.id);
    if (m.off) { if (hd) { hd.lastSeen = 0; this.dirty = true; } return; }
    if (m.s && this.scene && m.s !== this.scene.id) return;     // está olhando outro mapa
    if (!hd) {
      hd = { ...this.makeHand(owner.color), color: owner.color, pos: null, target: null, pose: 0, grab: null, lastSeen: 0 };
      hd.label = h('div', { class: 'hand-label' }, owner.name);
      hd.label.style.setProperty('--c', owner.color);
      this.labels.append(hd.label);
      this.hands.set(m.id, hd);
    }
    if (hd.color !== owner.color) { hd.color = owner.color; hd.mats[0].color.set(owner.color); hd.label.style.setProperty('--c', owner.color); }
    hd.grab = m.g && this.tokens.has(m.g) ? m.g : null;
    hd.dice = !!m.k && !hd.grab;
    hd.label.textContent = hd.dice ? `${owner.name} 🎲` : owner.name;
    if (hd.dice && !hd.die) {
      // dado na mão de quem vai lançar
      hd.die = dieMesh(20, owner.diceColor || owner.color);
      hd.die.scale.setScalar(0.36);
      hd.die.position.set(0, -0.5, 0.36);
      hd.root.children[0].add(hd.die);
    }
    const mini = hd.grab && this.minis.get(hd.grab);
    const y = hd.grab ? BOARD_TOP + (mini ? (BASE_H + CARD_H) * mini.D + 0.35 + 0.6 : 1.6) : BOARD_TOP + (hd.dice ? 2.6 : 2.2);
    hd.target = new THREE.Vector3(m.x, y, m.z);
    if (!hd.pos || !hd.root.visible) hd.pos = hd.target.clone();
    // a mão sai do lugar de quem é
    const from = this.seatPoint(seatYaw(owner.seat || 0), 0);
    hd.yaw = Math.atan2(m.x - from.x, m.z - from.z);
    hd.lastSeen = performance.now();
    hd.root.visible = true;
    this.dirty = true;
  }

  removeHand(id) {
    const hd = this.hands.get(id);
    if (!hd) return;
    this.s3.remove(hd.root);
    hd.mats.forEach(m => m.dispose());
    if (hd.die) hd.die.material.forEach(m => m.dispose());
    hd.label.remove();
    this.hands.delete(id);
    this.dirty = true;
  }

  // manda a posição da minha mão para os outros (umas 14 vezes por segundo)
  sendHand(clientX, clientY, force = false) {
    const now = performance.now();
    if (!force && now - this.handLast < 70) return;
    const d = this.drag && this.drag.moved ? this.drag : null;
    const tok = d ? this.tokens.get(d.id) : null;
    if (tok && tok.hidden) { this.handOff(); return; }       // não entrega onde está um token escondido
    let p;
    if (d) { const m = this.minis.get(d.id) || (d.obj && { pos: this.o3.posOf(d.id) }); p = m && m.pos && { x: m.pos.x, z: m.pos.z }; }
    else if (this.held && this.held.target) p = { x: this.held.target.x, z: this.held.target.z };
    else p = this.groundAt(clientX, clientY);
    if (!p || Math.abs(p.x) > this.table.w / 2 + 1 || Math.abs(p.z) > this.table.d / 2 + 1) { this.handOff(); return; }
    this.handLast = now;
    this.handOn = true;
    this.lastHandXY = { x: clientX, y: clientY };
    this.app.net.send('hand', { x: p.x, z: p.z, g: tok ? tok.id : null, k: this.held ? 1 : 0, s: this.scene?.id || null });
  }

  handOff() {
    clearTimeout(this.handOffTimer);
    if (!this.handOn) return;
    this.handOn = false;
    this.app.net.send('hand', { off: true });
  }

  previewGrid(px) {
    if (!this.scene) return;
    this.gridMat.uniforms.cells.value.set(this.scene.width / px, this.scene.height / px);
    this.dirty = true;
  }

  async loadMap(src) {
    this.mapMat.map = null; this.mapMat.color.setHex(0x6d5a44); this.mapMat.needsUpdate = true;
    const img = await loadImage(src);
    if (!img || this.scene?.image !== src) return;
    let source = img;
    const big = Math.max(img.width, img.height);
    if (big > this.maxTex) {
      const k = this.maxTex / big;
      source = document.createElement('canvas');
      source.width = Math.round(img.width * k); source.height = Math.round(img.height * k);
      source.getContext('2d').drawImage(img, 0, 0, source.width, source.height);
    }
    const tex = new THREE.Texture(source);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.aniso;
    tex.needsUpdate = true;
    this.mapTex?.dispose();
    this.mapTex = tex;
    this.mapMat.map = tex; this.mapMat.color.setHex(0xffffff); this.mapMat.needsUpdate = true;
    this.dirty = true;
  }

  drawMini(t) {
    const g = this.scene.gridSize;
    const D = Math.max(0.05, t.size * g * this.board.s);
    let m = this.minis.get(t.id);
    if (!m) {
      const group = new THREE.Group();
      const base = new THREE.Mesh(this.geo.base, this.baseMat);
      base.castShadow = true; base.receiveShadow = true;
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xd8c7a0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      const ring = new THREE.Mesh(this.geo.ring, ringMat);
      ring.rotation.x = -Math.PI / 2; ring.position.y = BASE_H / 2 + 0.012;
      const haloMat = new THREE.MeshBasicMaterial({ color: 0xe8b04a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      const halo = new THREE.Mesh(this.geo.halo, haloMat);
      halo.rotation.x = -Math.PI / 2; halo.position.y = -BASE_H / 2 + 0.03; halo.visible = false;
      const faceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
      const backMat = new THREE.MeshStandardMaterial({ color: 0x8a8070, roughness: 0.85 });
      const card = new THREE.Mesh(this.geo.card, [this.cardEdgeMat, this.cardEdgeMat, this.cardEdgeMat, this.cardEdgeMat, faceMat, backMat]);
      card.castShadow = true;
      card.position.y = BASE_H / 2 + CARD_H / 2 - 0.02;
      const pivot = new THREE.Group();
      pivot.add(card);
      group.add(base, ring, halo, pivot);
      for (const o of [base, card]) o.userData.id = t.id;
      this.s3.add(group);
      const label = h('div', { class: 'mini-label' }, h('span', { class: 'n' }), h('span', { class: 'fx' }));
      this.labels.append(label);
      const p = this.mapToWorld(t.x, t.y);
      m = { group, base, ring, halo, card, pivot, faceMat, backMat, label, key: '', pos: { ...p }, target: { ...p }, lift: 0, D };
      this.minis.set(t.id, m);
    }
    m.D = D;
    m.group.scale.setScalar(D);
    m.group.position.y = BOARD_TOP + BASE_H * D / 2;
    if (!(this.drag && this.drag.id === t.id)) m.target = this.mapToWorld(t.x, t.y);

    const owner = this.app.state.players.find(p => p.id === t.ownerId);
    const color = owner ? owner.color : '#d8c7a0';
    m.ring.material.color.set(color);
    const key = `${t.image || ''}|${t.name || ''}|${color}`;
    if (m.key !== key) {
      m.key = key;
      const want = key;
      (t.image ? loadImage(t.image) : Promise.resolve(null)).then((img) => {
        if (m.key !== want) return;
        const tex = new THREE.CanvasTexture(cardCanvas(img, t.name, color));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = this.aniso;
        m.faceMat.map?.dispose();
        m.faceMat.map = tex; m.backMat.map = tex;
        m.faceMat.needsUpdate = true; m.backMat.needsUpdate = true;
        this.dirty = true;
      });
    }
    // miniatura 3D feita por IA no lugar do papelão (o papelão fica invisível, só para tocar e arrastar)
    const miniKey = t.mini ? JSON.stringify(t.mini) : '';
    if (m.miniKey !== miniKey) {
      m.miniKey = miniKey;
      if (m.model) { m.pivot.remove(m.model.group); m.model.dispose(); m.model = null; }
      if (t.mini) { m.model = buildMini(t.mini, BASE_H / 2, { onChange: () => { this.dirty = true; } }); m.pivot.add(m.model.group); }
      m.card.visible = !t.mini;
    }
    const ghost = !!t.hidden;
    for (const mat of [m.faceMat, m.backMat, ...(m.model ? m.model.materials() : [])]) {
      mat.transparent = ghost; mat.opacity = ghost ? 0.45 : 1; mat.depthWrite = !ghost;
    }
    m.card.castShadow = !ghost && !t.mini;
    m.halo.visible = this.selected === t.id;

    // nome e buffs/debuffs acima da miniatura
    const [n, fx] = m.label.children;
    n.textContent = (t.name || '') + (ghost ? ' (oculto)' : '');
    const fxKey = JSON.stringify(t.effects || []);
    if (fx.dataset.key !== fxKey) {
      fx.dataset.key = fxKey;
      const buffs = (t.effects || []).filter(e => e.kind === 'buff').length, debuffs = (t.effects || []).filter(e => e.kind === 'debuff').length;
      fx.replaceChildren(
        buffs ? h('span', { class: 'b' }, '▲', buffs > 1 ? buffs : '') : '',
        debuffs ? h('span', { class: 'd' }, '▼', debuffs > 1 ? debuffs : '') : '');
    }
    m.label.classList.toggle('mine', t.ownerId === this.app.state.you);
    m.label.classList.toggle('ghost', ghost);
    this.dirty = true;
  }

  removeMini(id) {
    const m = this.minis.get(id);
    if (!m) return;
    this.s3.remove(m.group);
    m.faceMat.map?.dispose(); m.faceMat.dispose(); m.backMat.dispose(); m.ring.material.dispose(); m.halo.material.dispose();
    m.model?.dispose();
    m.label.remove();
    this.minis.delete(id);
    this.dirty = true;
  }

  moveTokenRemote(id, x, y) {
    const o = this.objs.get(id);
    if (o) {
      o.x = x; o.y = y;
      const lo = (this.app.state.objects || []).find(k => k.id === id);
      if (lo) { lo.x = x; lo.y = y; }
      if (!(this.drag && this.drag.id === id)) this.o3.setTarget(id, this.mapToWorld(x, y));
      return;
    }
    const t = this.tokens.get(id);
    if (!t) return;
    t.x = x; t.y = y;
    const live = this.app.state.tokens.find(k => k.id === id);
    if (live) { live.x = x; live.y = y; }
    if (this.drag && this.drag.id === id) return;
    const m = this.minis.get(id);
    if (m) { m.target = this.mapToWorld(x, y); this.dirty = true; }
  }

  // ---------- seleção ----------
  select(id) {
    this.selected = id;
    for (const [tid, m] of this.minis) m.halo.visible = tid === id;
    this.o3?.select(id);
    this.dirty = true;
    this.renderBar();
  }

  renderBar() { MapView.prototype.renderBar.call(this); }

  // ---------- quadro a quadro ----------
  loop(now) {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.active) return;
    if (this.camAnim) {
      const a = this.camAnim, k = Math.min(1, (now - a.t0) / a.ms), e = 1 - Math.pow(1 - k, 3);
      for (const key of ['tx', 'tz', 'yaw', 'pitch', 'dist']) this.cam[key] = a.from[key] + (a.to[key] - a.from[key]) * e;
      this.applyCam();
      if (k >= 1) this.camAnim = null;
    }
    this.heldBy.clear();
    for (const [id, hd] of this.hands) {
      const alive = now - hd.lastSeen < 6000;
      if (!alive) { if (hd.root.visible) { hd.root.visible = false; hd.label.style.display = 'none'; this.dirty = true; } continue; }
      if (hd.grab && now - hd.lastSeen < 1500) this.heldBy.set(hd.grab, id);
      const k = Math.min(1, dt * 14);
      const diff = hd.target.clone().sub(hd.pos);
      const poseTo = hd.grab ? 1 : hd.dice ? 0.75 : 0;
      if (diff.lengthSq() > 1e-6 || Math.abs(poseTo - hd.pose) > 1e-3) {
        hd.pos.addScaledVector(diff, k);
        hd.pose += (poseTo - hd.pose) * Math.min(1, dt * 10);
        this.dirty = true;
      }
    }
    if (this.held) this.animateHold(now, dt);
    if (this.o3.loop(dt)) this.dirty = true;
    if (this.room.tick(now, this.quality)) this.dirty = true;
    for (const m of this.minis.values()) {
      const dx = m.target.x - m.pos.x, dz = m.target.z - m.pos.z;
      const id = this.idOf(m);
      const liftTo = (this.drag && this.drag.id === id && this.drag.moved) || this.heldBy.has(id) ? 0.35 : 0;
      const dl = liftTo - m.lift;
      if (Math.abs(dx) + Math.abs(dz) > 1e-4 || Math.abs(dl) > 1e-3) {
        const k = Math.min(1, dt * 16);
        m.pos.x += dx * k; m.pos.z += dz * k; m.lift += dl * Math.min(1, dt * 14);
        this.dirty = true;
      }
    }
    if (!this.dirty) return;
    // qualidade baixa: no máximo 30 quadros por segundo (economiza bateria)
    if (this.quality.fps && now - (this.lastDraw || 0) < 1000 / this.quality.fps - 3) return;
    this.lastDraw = now;
    this.dirty = false;
    this.draw();
  }

  idOf(m) { return m.base.userData.id; }

  draw() {
    const camYaw = this.cam.yaw;
    for (const m of this.minis.values()) {
      m.group.position.x = m.pos.x; m.group.position.z = m.pos.z;
      m.group.position.y = BOARD_TOP + BASE_H * m.D / 2 + m.lift * Math.max(1, m.D);
      m.pivot.rotation.y = camYaw;            // o papelão sempre de frente para quem olha
    }
    for (const hd of this.hands.values()) {
      if (!hd.root.visible) continue;
      hd.root.position.copy(hd.pos);
      hd.root.rotation.y = hd.yaw;
      for (const f of hd.fingers) f.rotation.x = 0.15 + hd.pose * 1.35;     // aberta -> fechada
      hd.thumb.rotation.x = hd.pose * 0.9;
      if (hd.die) { hd.die.visible = hd.dice; if (hd.dice) hd.die.rotation.y = performance.now() / 400; }
    }
    const w = this.view.clientWidth, hh = this.view.clientHeight;
    const v = new THREE.Vector3();
    this.o3.draw(camYaw, (x, y, z) => {
      v.set(x, y, z).project(this.camera);
      if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) return null;
      return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * hh };
    });
    this.room.beforeDraw(this.camera, this.cam);
    this.renderer.render(this.s3, this.camera);
    // rótulos
    for (const m of this.minis.values()) {
      v.set(m.pos.x, m.group.position.y + (BASE_H / 2 + CARD_H + 0.06) * m.D, m.pos.z).project(this.camera);
      if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) { m.label.style.display = 'none'; continue; }
      m.label.style.display = '';
      m.label.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * hh).toFixed(1)}px) translate(-50%, -100%)`;
    }
    for (const hd of this.hands.values()) {
      if (!hd.root.visible) { hd.label.style.display = 'none'; continue; }
      v.copy(hd.pos).project(this.camera);
      if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) { hd.label.style.display = 'none'; continue; }
      hd.label.style.display = '';
      hd.label.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * hh).toFixed(1)}px) translate(-50%, 14px)`;
    }
  }

  // ---------- entrada ----------
  pick(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const objs = this.o3.pickables();
    for (const m of this.minis.values()) objs.push(m.base, m.card);
    const hits = this.ray.intersectObjects(objs, false);
    this.lastTooth = hits.length && hits[0].object.userData.tooth != null ? hits[0].object.userData.tooth : null;    // dente do jacaré
    const ids = [...new Set(hits.map(i => i.object.userData.id))];
    // com coisas empilhadas, fica com a primeira que a pessoa pode mover
    return ids.find(id => (this.tokens.get(id) || this.objs.get(id))?.movable) || ids[0] || null;
  }

  pickSheet(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    return this.props.pickSheet(this.ray);
  }

  bind() {
    const v = this.view;
    const ignore = (e) => !this.active || e.target.closest('.token-bar, .map-tools, .scene-banner, .requests, .map-empty button, .hand-panel');
    v.addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    v.addEventListener('wheel', (e) => {
      if (!this.active) return;
      e.preventDefault();
      const f = Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0012));
      const before = this.groundAt(e.clientX, e.clientY);
      this.camAnim = null;
      this.camTouched = true;
      this.cam.dist = Math.min(DIST_MAX, Math.max(DIST_MIN, this.cam.dist * f));
      this.applyCam();
      const after = this.groundAt(e.clientX, e.clientY);
      if (before && after) { this.cam.tx += before.x - after.x; this.cam.tz += before.z - after.z; }
      this.clampCam(); this.applyCam();
    }, { passive: false });
    for (const g of ['gesturestart', 'gesturechange']) v.addEventListener(g, (e) => { if (this.active) e.preventDefault(); });
    window.addEventListener('keydown', (e) => {
      if (!this.active || e.target.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey) return;
      if (e.key === 'q' || e.key === 'Q') this.rotateStep(-1);
      if (e.key === 'e' || e.key === 'E') this.rotateStep(1);
      if (e.key === 'Escape' && this.held) this.cancelHold();
    });

    v.addEventListener('pointerdown', (e) => {
      if (ignore(e) || e.target.closest('.throw-hint')) return;
      // dados na mão: o primeiro dedo / botão esquerdo é o gesto de lançar
      if (this.held && this.held.down == null && this.pointers.size === 0 && e.button === 0 && !e.shiftKey) {
        try { v.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ }
        this.camAnim = null;
        this.held.down = e.pointerId;
        this.held.samples = [];
        this.holdAt(e.clientX, e.clientY, true);
        return;
      }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      v.setPointerCapture(e.pointerId);
      this.camAnim = null;
      if (this.pointers.size === 2) {
        this.cancelDrag();
        this.gesture = this.twoFinger();
        this.pan = null;
        return;
      }
      if (this.pointers.size > 2) return;
      const orbit = e.button === 2 || e.button === 1 || e.shiftKey;
      if (!orbit && this.scene) {
        const id = this.pick(e.clientX, e.clientY);
        const isObj = !!(id && this.objs.has(id));
        const t = id && (this.tokens.get(id) || this.objs.get(id));
        const holder = t && !isObj && this.heldBy.get(t.id);
        if (t && t.movable && holder) {
          const who = this.app.state.players.find(p => p.id === holder);
          toast(`${who ? who.name : 'Outra pessoa'} está segurando essa miniatura`);
        } else if (t && t.movable) {
          const w = this.toWorld(e.clientX, e.clientY);
          this.drag = { id, obj: isObj, ox: w.x - t.x, oy: w.y - t.y, x: t.x, y: t.y, moved: false, sx: e.clientX, sy: e.clientY, last: 0, tooth: this.lastTooth };
          return;
        }
        this.clickToken = id;
      } else this.clickToken = null;
      this.pan = { x: e.clientX, y: e.clientY, orbit, moved: false };
    });

    v.addEventListener('pointermove', (e) => {
      if (this.held && this.held.down === e.pointerId) { this.holdAt(e.clientX, e.clientY, true); return; }
      if (!this.active || !this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.gesture && this.pointers.size >= 2) {
        this.camTouched = true;
        const g = this.twoFinger(), p = this.gesture;
        this.cam.dist *= p.d / (g.d || p.d);
        let da = g.a - p.a; da = Math.atan2(Math.sin(da), Math.cos(da));
        this.cam.yaw -= da;
        const mx = g.cx - p.cx, my = g.cy - p.cy;
        // dois dedos juntos para cima/baixo, sem abrir nem girar: inclina
        if (Math.abs(my) > Math.abs(mx) * 1.5 && Math.abs(g.d - p.d) < 6 && Math.abs(da) < 0.03) this.cam.pitch += my * 0.006;
        else this.panPixels(mx, my);
        this.clampCam(); this.applyCam();
        this.gesture = g;
        return;
      }
      if (this.drag) {
        const d = this.drag;
        if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
        if (!d.moved) sfx.pick();
        d.moved = true;
        const w = this.toWorld(e.clientX, e.clientY);
        d.x = Math.min(this.scene.width, Math.max(0, w.x - d.ox));
        d.y = Math.min(this.scene.height, Math.max(0, w.y - d.oy));
        const m = this.minis.get(d.id);
        if (m) { const p = this.mapToWorld(d.x, d.y); m.target = p; m.pos = { ...p }; this.dirty = true; }
        else if (d.obj) this.o3.dragTo(d.id, this.mapToWorld(d.x, d.y));
        const now = performance.now();
        if (now - d.last > 60) { d.last = now; this.app.net.send('token.move', { id: d.id, x: Math.round(d.x), y: Math.round(d.y) }); }
        this.sendHand(e.clientX, e.clientY);
        return;
      }
      if (this.pan) {
        const dx = e.clientX - this.pan.x, dy = e.clientY - this.pan.y;
        if (!this.pan.moved && Math.hypot(dx, dy) < 4) return;
        this.pan.moved = true;
        this.camTouched = true;
        this.pan.x = e.clientX; this.pan.y = e.clientY;
        if (this.pan.orbit) {
          this.cam.yaw -= dx * 0.008;
          this.cam.pitch += dy * 0.006;
          this.clampCam(); this.applyCam();
        } else this.panPixels(dx, dy);
      }
    });

    const end = (e) => {
      if (this.held && this.held.down === e.pointerId) {
        if (e.type === 'pointercancel') { this.held.down = null; return; }
        this.releaseHold(e); return;
      }
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      if (this.gesture) { if (this.pointers.size < 2) this.gesture = null; this.pan = null; return; }
      if (this.drag) {
        const d = this.drag;
        this.drag = null;
        if (d.obj) {
          const o = this.objs.get(d.id);
          if (!d.moved) {
            // tocar de novo numa carta já selecionada abre a carta
            if (this.selected === d.id && o?.kind === 'card' && (o.faceUp || o.peek)) openCard(this.app, o, 'table');
            tapPiece(this.app, o, this.selected === d.id, d.tooth);
            this.select(d.id); return;
          }
          if (o?.kind === 'piece' && o.snap) Object.assign(d, snapPiece(this.scene, d.x, d.y));
          const x = Math.round(d.x), y = Math.round(d.y);
          if (o) { o.x = x; o.y = y; }
          const lo = (this.app.state.objects || []).find(k => k.id === d.id);
          if (lo) { lo.x = x; lo.y = y; }
          this.o3.setTarget(d.id, this.mapToWorld(x, y));
          this.app.net.send('token.move', { id: d.id, x, y, final: true }); sfx.drop();
          this.select(d.id);
          this.sendHand(e.clientX, e.clientY, true);
          if (e.pointerType !== 'mouse') this.handOffTimer = setTimeout(() => this.handOff(), 1500);
          return;
        }
        const t = this.tokens.get(d.id);
        if (!d.moved) { this.select(d.id); this.dirty = true; return; }
        let { x, y } = d;
        if (this.scene.snap && t) {
          const g = this.scene.gridSize, half = (t.size * g) / 2;
          const step = t.size < 1 ? g * t.size : g;
          x = Math.round((x - half) / step) * step + half;
          y = Math.round((y - half) / step) * step + half;
          x = Math.min(this.scene.width, Math.max(0, x));
          y = Math.min(this.scene.height, Math.max(0, y));
        }
        if (t) { t.x = x; t.y = y; }
        const live = this.app.state.tokens.find(k => k.id === d.id);
        if (live) { live.x = x; live.y = y; }
        const m = this.minis.get(d.id);
        if (m) m.target = this.mapToWorld(x, y);
        this.app.net.send('token.move', { id: d.id, x: Math.round(x), y: Math.round(y), final: true }); sfx.drop();
        this.select(d.id);
        this.sendHand(e.clientX, e.clientY, true);       // a mão abre de novo para os outros
        if (e.pointerType !== 'mouse') this.handOffTimer = setTimeout(() => this.handOff(), 1500);
        return;
      }
      if (this.pan && !this.pan.moved && !this.pan.orbit) {
        // tocar na folha de uma ficha abre a ficha
        const sheetId = !this.clickToken && this.pickSheet(e.clientX, e.clientY);
        if (sheetId) { this.pan = null; this.app.sheets.open(sheetId); return; }
        this.select(this.clickToken || null);
      }
      this.pan = null;
    };
    v.addEventListener('pointerup', end);
    v.addEventListener('pointercancel', (e) => { this.cancelDrag(); end(e); });

    // mão: o mouse passando por cima da mesa (sem clicar) também mostra a mão para os outros
    v.addEventListener('pointermove', (e) => {
      if (!this.active || this.gesture || this.drag || e.target.closest('.token-bar, .map-tools, .scene-banner, .requests, .throw-hint, .hand-panel')) return;
      clearTimeout(this.handOffTimer);
      if (this.held && this.held.down == null && e.pointerType === 'mouse') this.holdAt(e.clientX, e.clientY, false);
      this.sendHand(e.clientX, e.clientY);
    });
    v.addEventListener('pointerleave', (e) => { if (this.active && e.pointerType === 'mouse') this.handOff(); });
    v.addEventListener('pointerup', (e) => {
      if (this.active && e.pointerType !== 'mouse') { clearTimeout(this.handOffTimer); this.handOffTimer = setTimeout(() => this.handOff(), 1500); }
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this.handOff(); });
  }

  twoFinger() {
    const [a, b] = [...this.pointers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
  }

  cancelDrag() {
    if (!this.drag) return;
    const d = this.drag;
    this.drag = null;
    const t = this.tokens.get(d.id), m = this.minis.get(d.id);
    if (t && m) m.target = this.mapToWorld(t.x, t.y);
    const o = this.objs.get(d.id);
    if (o) this.o3.setTarget(d.id, this.mapToWorld(o.x, o.y));
    this.dirty = true;
  }

  // Onde os dados caem: um retângulo da mesa na frente de quem olha, em unidades do dado.
  // origin/yaw/scale levam do sistema do dado (x para a direita da tela, z para quem olha) para a cena.
  diceFrame() {
    const c = this.cam;
    const scale = Math.min(1.05, Math.max(0.3, c.dist * 0.021));
    const yaw = c.yaw, cos = Math.cos(yaw), sin = Math.sin(yaw);
    const origin = new THREE.Vector3(c.tx, BOARD_TOP, c.tz);
    const r = this.canvas.getBoundingClientRect();
    const local = (sx, sy) => {
      const p = this.groundAt(r.left + (sx + 1) / 2 * r.width, r.top + (1 - sy) / 2 * r.height);
      if (!p) return null;
      const dx = p.x - c.tx, dz = p.z - c.tz;
      return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
    };
    // cantos da tela (com folga para os botões e o selo do total)
    const tl = local(-0.85, 0.6) || { x: -40, z: -40 }, tr = local(0.85, 0.6) || { x: 40, z: -40 };
    const bl = local(-0.85, -0.85), br = local(0.85, -0.85);
    let hx = Math.min(Math.abs(tl.x), Math.abs(tr.x), bl ? Math.abs(bl.x) : 99, br ? Math.abs(br.x) : 99);
    let zTop = Math.max(tl.z, tr.z), zBot = Math.min(bl ? bl.z : 10, br ? br.z : 10);
    // não deixa o retângulo sair da mesa (os dados cairiam "no ar")
    const lx = this.table.w / 2 - 0.6, lz = this.table.d / 2 - 0.6;
    const inside = () => [[-hx, zTop], [hx, zTop], [-hx, zBot], [hx, zBot]].every(([x, z]) => {
      const wx = c.tx + x * cos + z * sin, wz = c.tz - x * sin + z * cos;
      return Math.abs(wx) <= lx && Math.abs(wz) <= lz;
    });
    for (let i = 0; i < 30 && !inside(); i++) { hx *= 0.92; zTop *= 0.92; zBot *= 0.92; }
    const min = 3.2 * scale;      // espaço mínimo para os dados rolarem
    hx = Math.max(hx, min); zTop = Math.min(zTop, -min); zBot = Math.max(zBot, min);
    return { origin, yaw, scale, bounds: { x: hx / scale, zTop: zTop / scale, zBottom: zBot / scale } };
  }

  // Área dos dados lançados com a mão: a mesa inteira, no sistema do dado. É igual para todo mundo
  // (não depende da câmera), por isso o mesmo arremesso cai igual em todas as telas.
  // Fica dentro do tabuleiro (como uma bandeja), para os dados pararem onde todo mundo está olhando.
  diceArena() {
    const hx = Math.min(this.table.w / 2 - 0.35, Math.max(5, this.board.w / 2 - 0.15)), hz = Math.min(this.table.d / 2 - 0.35, Math.max(5, this.board.d / 2 - 0.15));
    return { origin: new THREE.Vector3(0, BOARD_TOP, 0), bounds: { x: hx / DIE_SCALE, zTop: -hz / DIE_SCALE, zBottom: hz / DIE_SCALE } };
  }

  // ---------- dados na mão ----------
  // sides: dados para mostrar na mão; onThrow({x, z, vx, vz}) recebe o arremesso em unidades da cena.
  holdDice({ sides, color, label, onThrow, onCancel }) {
    this.cancelHold(true);
    const grp = new THREE.Group();
    const n = Math.min(6, sides.length), cols = Math.min(3, n);
    sides.slice(0, n).forEach((sd, i) => {
      const m = dieMesh(sd, color);
      m.position.set(((i % cols) - (cols - 1) / 2) * 2.3, Math.floor(i / 3) * 2, (i % 2) * 0.6);
      m.rotation.set(i * 1.3 + 0.4, i * 0.7, i * 2.1);
      grp.add(m);
    });
    grp.scale.setScalar(DIE_SCALE);
    this.s3.add(grp);
    // começa na frente de quem joga, mais para o lado da própria cadeira
    const r = this.canvas.getBoundingClientRect();
    const start = this.groundAt(r.left + r.width / 2, r.top + r.height * 0.68) || { x: 0, z: 0 };
    const target = this.clampTable({ x: start.x, z: start.z });
    const hint = h('div', { class: 'throw-hint' },
      h('b', {}, '🎲 ' + (label || 'Dados')),
      h('span', { class: 'long' }, COARSE ? 'arraste o dedo na mesa e solte para lançar' : 'arraste na mesa e solte para lançar (Esc cancela)'),
      h('span', { class: 'short' }, 'arraste e solte'),
      h('button', { title: 'Lançar sem gesto, para o meio da mesa', onclick: () => this.releaseHold(null) }, 'Lançar'),
      h('button', { title: 'Cancelar', onclick: () => this.cancelHold() }, '✕'));
    if (color) hint.style.setProperty('--c', color);
    this.view.append(hint);
    this.held = { grp, hint, onThrow, onCancel, target, pos: { ...target }, samples: [], down: null, t0: performance.now() };
    this.handOn = false;
    this.sendHandAt(target, true);
    this.dirty = true;
  }

  clampTable(p) {
    const ar = this.diceArena().bounds, lx = ar.x * DIE_SCALE - 1.2, lz = ar.zBottom * DIE_SCALE - 1.2;
    return { x: Math.max(-lx, Math.min(lx, p.x)), z: Math.max(-lz, Math.min(lz, p.z)) };
  }

  holdAt(clientX, clientY, sample) {
    const hd = this.held;
    const p = this.groundAt(clientX, clientY);
    if (!hd || !p) return;
    hd.target = this.clampTable(p);
    if (sample) {
      hd.samples.push({ x: p.x, z: p.z, t: performance.now() });
      if (hd.samples.length > 16) hd.samples.shift();
    }
    this.sendHandAt(hd.target);
  }

  sendHandAt(p, force = false) {
    const now = performance.now();
    if (!force && now - this.handLast < 70) return;
    this.handLast = now;
    this.handOn = true;
    this.app.net.send('hand', { x: p.x, z: p.z, g: null, k: this.held ? 1 : 0, s: this.scene?.id || null });
  }

  animateHold(now, dt) {
    const hd = this.held;
    const k = Math.min(1, dt * 18);
    hd.pos.x += (hd.target.x - hd.pos.x) * k;
    hd.pos.z += (hd.target.z - hd.pos.z) * k;
    const t = (now - hd.t0) / 1000;
    const shake = hd.down != null ? 0.18 : 0.05;
    hd.grp.position.set(hd.pos.x + Math.sin(t * 31) * shake, BOARD_TOP + 2.1 + Math.sin(t * 3) * 0.12 + Math.abs(Math.sin(t * 23)) * shake, hd.pos.z + Math.cos(t * 27) * shake);
    hd.grp.rotation.set(Math.sin(t * 1.3) * 0.5, t * (hd.down != null ? 5 : 1.2), Math.cos(t * 1.1) * 0.4);
    this.dirty = true;
  }

  // solta os dados: a velocidade do gesto (últimos ~140 ms) vira a força do lançamento
  releaseHold(e) {
    const hd = this.held;
    if (!hd) return;
    const now = performance.now();
    // pega o trecho final do movimento (até ~160 ms antes do último ponto); se o dedo ficou parado
    // antes de soltar, conta como "soltar devagar"
    const last = hd.samples[hd.samples.length - 1];
    let s = last && now - last.t < 450 ? hd.samples.filter(q => q.t >= last.t - 160) : [];
    // aparelho lento (poucos quadros por segundo): usa os dois últimos pontos
    if (s.length < 2 && last && hd.samples.length >= 2 && now - last.t < 450) {
      const prev = hd.samples[hd.samples.length - 2];
      if (last.t - prev.t < 450) s = [prev, last];
    }
    let vx = 0, vz = 0;
    if (e && s.length >= 2) {
      const a = s[0], b = s[s.length - 1], dt = Math.max(0.016, (b.t - a.t) / 1000);
      vx = (b.x - a.x) / dt; vz = (b.z - a.z) / dt;
    }
    let sp = Math.hypot(vx, vz);
    const p = { x: hd.pos.x, z: hd.pos.z };
    if (sp < 4) {
      // toque rápido (ou botão "Lançar"): joga para o meio da mesa
      let dx = -p.x, dz = -p.z, l = Math.hypot(dx, dz);
      if (l < 2) { const y = this.seatYaw(); dx = -Math.sin(y); dz = -Math.cos(y); l = 1; }
      sp = 13; vx = dx / l * sp; vz = dz / l * sp;
    }
    const k = Math.min(24, Math.max(8, sp * 0.5)) / sp;
    vx *= k; vz *= k;
    const cb = hd.onThrow;
    this.dropHold();
    this.sendHandAt(p, true);           // a mão abre para os outros
    if (COARSE) { clearTimeout(this.handOffTimer); this.handOffTimer = setTimeout(() => this.handOff(), 1500); }
    cb({ x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, vx: Math.round(vx * 100) / 100, vz: Math.round(vz * 100) / 100 });
  }

  cancelHold(silent = false) {
    const hd = this.held;
    if (!hd) return;
    this.dropHold();
    if (!silent) { this.handOff(); hd.onCancel?.(); }
  }

  dropHold() {
    const hd = this.held;
    this.held = null;
    this.s3.remove(hd.grp);
    hd.grp.traverse(o => { if (o.isMesh) o.material.forEach(m => m.dispose()); });
    hd.hint.remove();
    this.dirty = true;
  }

  // posição na tela de uma miniatura (usado pelos testes)
  screenOf(id) {
    const m = this.minis.get(id);
    if (!m) return null;
    const r = this.canvas.getBoundingClientRect();
    const v = new THREE.Vector3(m.pos.x, m.group.position.y + (BASE_H / 2 + CARD_H * 0.45) * m.D, m.pos.z).project(this.camera);
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }
}
