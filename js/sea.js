// sea.js — o Mar Aberto. 4.14: não é mais um lugar separado. É só o mar entre as águas das ilhas, em
// coordenadas do arquipélago: quem navega para longe de uma ilha entra aqui sem tela de carregamento, e daqui
// segue (também sem tela) para as águas da ilha que quiser. As ilhas, os Picos de Aeris, os rochedos e os navios
// distantes ficam no arquipélago visto de longe (farislands.js), que está sempre na cena. Aqui ficam só o mar
// por perto, o Redemoinho (no centro de tudo — a única passagem para Aeris) e a colisão dos rochedos.
import * as THREE from './lib/three.module.min.js';
import { World, SEA } from './world.js';
import { clamp, lerp } from './utils.js';
import { ISLANDS } from './data.js';
import { SEA_REGION } from './content/boats.js';
import { ARCHI, ARCHI_IDS, WHIRL, ARCHI_BOUND } from './content/archipelago.js';
import { SEA_ROCKS } from './farislands.js';

const DEEP = -14;

export class SeaWorld extends World {
  constructor(game) {
    super(game, SEA_REGION);
    this.isSea = true; this.birds = []; this.labels = [];
  }
  makeZones() { return []; }
  makeTheme() {
    return { skyTop: 0x2f86e0, horizon: 0xd2ecff, bottom: 0x8fd0f0, fog: 0xd2ecff, hemiSky: 0xdcefff, hemiGround: 0x4a7a8a, hemi: 1.2, sun: 2.1, sunColor: 0xfff1d6,
      shallow: 0x3fd8d0, deep: 0x125c9a, cloud: 0xffffff, fogMul: 1.35 };
  }
  // fundo do mar: sem terra (a costa mais próxima fica a centenas de metros); o Redemoinho afunda no centro
  baseHeight(x, z) { const dw = Math.hypot(x - WHIRL.x, z - WHIRL.z); return dw < WHIRL.pull * 1.3 ? lerp(-46, DEEP, clamp(dw / (WHIRL.pull * 1.3), 0, 1)) : DEEP; }
  heightAt(x, z) { return this.baseHeight(x, z); }
  getHeight(x, z) { return this.baseHeight(x, z); }
  isPath() { return 99; }
  farIslandList() { return []; }
  // ---------------- construção ----------------
  async build(progress = () => {}) {
    for (const _ of this.buildSteps()) { /* é leve: tudo de uma vez */ }
    progress('Mar aberto', 100);
  }
  *buildSteps() {
    this.H.fill(DEEP);
    this.buildWaterSky(); yield;
    this.buildWhirlpool(); yield;
    this.buildRocks(); yield;
    this.buildMap();
  }
  buildTerrain() { this.H.fill(DEEP); }
  buildRocks() {
    // os rochedos (o visual está no arquipélago visto de longe): aqui só a colisão do barco
    for (const [x, z, r] of SEA_ROCKS) this.col.addCircle(x, z, r * 0.95);
    // gaivotas em volta do Redemoinho
    const bm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.4), bm); w1.position.x = 0.6; w1.rotation.z = 0.3; g.add(w1);
      const w2 = w1.clone(); w2.position.x = -0.6; w2.rotation.z = -0.3; g.add(w2);
      g.userData = { cx: WHIRL.x + Math.sin(i * 2.4) * 160, cz: WHIRL.z + Math.cos(i * 2.4) * 160, r: 30 + (i % 3) * 14, sp: 0.15 + (i % 4) * 0.04, ph: i, h: 22 + (i % 5) * 3 };
      this.scene.add(g); this.birds.push(g);
    }
  }
  // ---------------- o Redemoinho ----------------
  buildWhirlpool() {
    const W = WHIRL;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const ctx = cv.getContext('2d');
    const gr = ctx.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, 'rgba(4,14,30,1)'); gr.addColorStop(0.25, 'rgba(10,50,90,0.95)'); gr.addColorStop(0.7, 'rgba(30,110,170,0.55)'); gr.addColorStop(1, 'rgba(60,160,210,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(235,250,255,0.85)'; ctx.lineCap = 'round';
    for (let arm = 0; arm < 6; arm++) { ctx.lineWidth = 3 + (arm % 2) * 2; ctx.beginPath(); for (let t = 0; t <= 1; t += 0.01) { const r = 10 + t * 112, a = arm * (Math.PI / 3) + t * 5.2; const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    const tex = this.whirlTex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const mk = (r, y, op) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(W.x, y, W.z); m.renderOrder = 3; this.scene.add(m); return m; };
    const outer = mk(W.pull * 1.05, SEA + 0.2, 0.75), inner = mk(W.r * 1.5, SEA + 0.28, 0.95);
    // funil (cone aberto) que afunda no centro
    const fg = new THREE.ConeGeometry(W.r * 1.2, 16, 28, 4, true); fg.rotateX(Math.PI); fg.translate(0, -8, 0);
    const funnel = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    funnel.position.set(W.x, SEA + 0.1, W.z); this.scene.add(funnel);
    // espuma girando
    const foam = []; const fm = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 40; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + (i % 4) * 0.25, 0), fm); p.userData = { a: i * 0.7, r: 8 + (i * 13) % (W.pull - 10) }; this.scene.add(p); foam.push(p); }
    this.whirl = { outer, inner, funnel, foam };
    this.animated.push((dt) => {
      outer.rotation.z += dt * 0.5; inner.rotation.z += dt * 1.6; funnel.rotation.y -= dt * 2.2;
      for (const p of foam) { const u = p.userData; u.a += dt * (60 / u.r); u.r -= dt * 3; if (u.r < 4) u.r = W.pull - 4; p.position.set(W.x + Math.cos(u.a) * u.r, SEA + 0.25 - Math.max(0, (W.r - u.r) * 0.25), W.z + Math.sin(u.a) * u.r); }
    });
  }
  // Carta náutica do arquipélago inteiro (minimapa e mapa grande)
  buildMap() {
    const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const ctx = cv.getContext('2d'), sc = S / this.SIZE, X = (x) => (x + this.SIZE / 2) * sc;
    const gr = ctx.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * 0.6); gr.addColorStop(0, '#2f86c8'); gr.addColorStop(1, '#174f86');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(220,240,255,0.18)'; ctx.lineWidth = 1;
    for (const id of ARCHI_IDS) { const A = ARCHI[id]; ctx.beginPath(); ctx.arc(X(A.x), X(A.z), (A.r + 500) * sc, 0, 7); ctx.stroke(); }
    const far = this.game.far;
    for (const id of ARCHI_IDS) {
      const A = ARCHI[id], M = far?.isl?.[id]?.map;
      if (M) { ctx.drawImage(M.canvas, X(A.x - M.size / 2), X(A.z - M.size / 2), M.size * sc, M.size * sc); continue; }
      ctx.fillStyle = '#ecd59c'; ctx.beginPath(); ctx.arc(X(A.x), X(A.z), A.r * 0.8 * sc, 0, 7); ctx.fill();
      ctx.fillStyle = '#6fb85a'; ctx.beginPath(); ctx.arc(X(A.x), X(A.z), A.r * 0.66 * sc, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#0a2440'; ctx.beginPath(); ctx.arc(X(WHIRL.x), X(WHIRL.z), Math.max(3, WHIRL.pull * sc), 0, 7); ctx.fill();
    ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X(WHIRL.x), X(WHIRL.z), Math.max(3, WHIRL.pull * sc) + 2, 0, 7); ctx.stroke();
    ctx.fillStyle = '#7a7670'; for (const [x, z, r] of SEA_ROCKS) { ctx.beginPath(); ctx.arc(X(x), X(z), Math.max(1, r * sc), 0, 7); ctx.fill(); }
    ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff8e0';
    for (const id of ARCHI_IDS) { const A = ARCHI[id]; ctx.fillText(ISLANDS[id]?.name?.replace(/^(Ilha|Picos|Continente) (d[aoe]s?|de) /, '') || id, X(A.x), X(A.z - A.r) - 3); }
    this.mapCanvas = cv; this.mapSize = this.SIZE;
  }
  // Correnteza do Redemoinho: puxa o barco para o centro, girando (usada pela física do barco)
  currentAt(x, z) {
    const W = WHIRL, dx = W.x - x, dz = W.z - z, d = Math.hypot(dx, dz);
    if (d > W.pull) return null;
    const k = 1 - d / W.pull, s = 4 + k * 16;
    return { x: (dx / d) * s * 0.6 + (-dz / d) * s, z: (dz / d) * s * 0.6 + (dx / d) * s, d, core: d < W.r * 0.6 };
  }
  dispose() {
    this.whirlTex?.dispose();
    super.dispose();
  }
}
SeaWorld.grows = false; // o mar não cresce (escrito assim para funcionar também em iPhones mais antigos)
export { ARCHI_BOUND };
