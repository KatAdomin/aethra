// sea.js — o Mar Aberto (Atualização 4.6). Região própria, sem criaturas: as ilhas aparecem como
// silhuetas com um cais cada, navios de pescadores passam ao longe e, no meio do arquipélago, gira o
// Redemoinho — a única passagem para os Picos de Aeris, que flutuam lá no alto, acima das nuvens.
import * as THREE from './lib/three.module.min.js';
import { World, SEA } from './world.js';
import { Batcher, vcMat, glowMat, mergeColored, makeMatrix } from './models.js';
import { smoothstep, lerp, clamp, makeRng } from './utils.js';
import { ISLANDS } from './data.js';
import { SEA_REGION, SEA_ISLANDS, WHIRLPOOL, BOATS, seaDock } from './content/boats.js';
import { buildBoat, animateBoat, disposeBoat } from './boat3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const skyMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false });

export class SeaWorld extends World {
  constructor(game) {
    super(game, SEA_REGION);
    this.isSea = true; this.birds = []; this.labels = []; this.ships = [];
    // ilhotas de pedra espalhadas (fora das rotas mais óbvias e longe do redemoinho)
    const rng = makeRng(4646), rocks = [];
    for (let k = 0; rocks.length < 34 && k < 600; k++) {
      const x = (rng() - 0.5) * 1440, z = (rng() - 0.5) * 1440, r = 5 + rng() * 9;
      if (Math.hypot(x, z) > 720) continue;
      if (Math.hypot(x - WHIRLPOOL.x, z - WHIRLPOOL.z) < WHIRLPOOL.pull + 70) continue;
      if (Object.keys(SEA_ISLANDS).some((id) => { const I = SEA_ISLANDS[id], d = seaDock(id); return Math.hypot(x - I.x, z - I.z) < I.r + 60 || Math.hypot(x - d.x, z - d.z) < 60; })) continue;
      rocks.push([x, z, r, 2 + rng() * 5]);
    }
    this.rocks = rocks;
  }
  makeZones() { return []; }
  makeTheme() {
    return { skyTop: 0x2f86e0, horizon: 0xd2ecff, bottom: 0x8fd0f0, fog: 0xd2ecff, hemiSky: 0xdcefff, hemiGround: 0x4a7a8a, hemi: 1.2, sun: 2.1, sunColor: 0xfff1d6,
      shallow: 0x3fd8d0, deep: 0x125c9a, cloud: 0xffffff, fogMul: 1.75 };
  }
  islandAt(x, z) { let best = null, bd = Infinity; for (const [id, I] of Object.entries(SEA_ISLANDS)) { const d = Math.hypot(x - I.x, z - I.z) / I.r; if (d < bd) { bd = d; best = I; } } return best; }
  baseHeight(x, z) {
    const n = this.noise;
    let h = -15 + n.fbm(x * 0.004, z * 0.004, 3) * 6;
    for (const I of Object.values(SEA_ISLANDS)) {
      const d = Math.hypot(x - I.x, z - I.z); if (d > I.r * 1.6) continue;
      const dd = d + n.fbm(x * 0.025 + I.x * 0.01, z * 0.025 + I.z * 0.01, 2) * I.r * 0.22;
      const k = 1 - smoothstep(I.r * 0.62, I.r * 1.12, dd); if (k <= 0) continue;
      const c = clamp(1 - dd / I.r, 0, 1);
      let top = 1.6 + Math.pow(c, 1.3) * I.h * 0.7 + Math.max(0, n.fbm(x * 0.04, z * 0.04, 2)) * 4;
      if (I.look === 'vulcao') top = 2 + Math.pow(c, 1.8) * I.h * 1.4 - (c > 0.86 ? (c - 0.86) * 60 : 0);
      if (I.look === 'deserto') top = 1.8 + c * 4 + Math.abs(n.noise(x * 0.03, z * 0.012)) * 3;
      h = Math.max(h, lerp(-15, top, Math.min(1, k * 1.25)));
    }
    for (const [rx, rz, r, rh] of this.rocks || []) { const d = Math.hypot(x - rx, z - rz); if (d < r) h = Math.max(h, -4 + (1 - (d / r) ** 2) * (rh + 4)); }
    const dw = Math.hypot(x - WHIRLPOOL.x, z - WHIRLPOOL.z);
    if (dw < WHIRLPOOL.pull * 1.3) h = Math.min(h, lerp(-46, h, smoothstep(0, WHIRLPOOL.pull * 1.3, dw)));
    return h;
  }
  terrainColor(c, mx, mz, mh, slope, v) {
    if (mh < -1.2) { c.setHex(0x2a6a7a).lerp(TC.setHex(0x1a3a5a), clamp(-mh / 30, 0, 1)); return; }
    const I = this.islandAt(mx, mz);
    if (mh < 1.5 + v * 0.4) { c.setHex(I?.sand ?? 0xecd59c); return; }
    c.setHex(I?.color ?? 0x6fb85a).lerp(TC.setHex(0xffffff), clamp(v * 0.12, 0, 0.12));
    if (slope < 0.7) c.setHex(I?.look === 'deserto' ? 0xc89a60 : 0x8a8680);
    if (I?.look === 'vulcao' && mh > 32) c.setHex(0x3a2a2a);
    if (I?.look === 'almas' && v > 0.25) c.setHex(0xa8b8c0);
  }
  mapColor(x, z, h, r, g, b) {
    if (h < SEA) { const dw = Math.hypot(x - WHIRLPOOL.x, z - WHIRLPOOL.z); if (dw < WHIRLPOOL.pull) return [lerp(40, r, dw / WHIRLPOOL.pull), lerp(60, g, dw / WHIRLPOOL.pull), lerp(120, b, dw / WHIRLPOOL.pull)]; return [r, g, b]; }
    const I = this.islandAt(x, z), col = new THREE.Color(h < 1.6 ? I.sand : I.color);
    return [col.r * 255, col.g * 255, col.b * 255];
  }
  // ---------------- construção ----------------
  async build(progress = () => {}) {
    const step = async (label, pct, fn) => { progress(label, pct); await new Promise((r) => setTimeout(r, 0)); fn.call(this); };
    await step('Moldando o mar', 15, this.buildTerrain);
    await step('Enchendo os oceanos', 35, this.buildWaterSky);
    await step('Erguendo as ilhas no horizonte', 55, this.buildIslands);
    await step('Despertando o Redemoinho', 75, this.buildWhirlpool);
    await step('Içando as velas', 88, this.buildLife);
    await step('Desenhando a carta náutica', 96, this.buildMap);
  }
  isPath() { return 99; }
  farIslandList() { return []; }
  buildIslands() {
    const B = new Batcher(), G = new Batcher();
    const tree = (x, z, s, leaf, trunk = 0x6b4426) => { const y = this.heightAt(x, z); if (y < 1) return; B.setBase(x, y, z, 0, s); B.cyl(0.4, 0.5, 3, 5, trunk, 0, 1.5, 0); B.cone(2.4, 5, 6, leaf, 0, 5, 0); B.cone(1.8, 3.6, 6, leaf, 0, 7.2, 0); };
    const palm = (x, z, s) => { const y = this.heightAt(x, z); if (y < 0.8) return; B.setBase(x, y, z, x * 0.1, s); B.cyl(0.25, 0.35, 6, 5, 0x8a6a48, 0.4, 3, 0, 0, 0, 0.12); for (let i = 0; i < 5; i++) B.box(3.4, 0.1, 0.8, 0x4aa04a, 0.8 + Math.sin(i * 1.26) * 1.4, 6.1, Math.cos(i * 1.26) * 1.4, 0, i * 1.26, -0.35); };
    const house = (x, z, rot, wall, roof, s = 1) => { const y = this.heightAt(x, z); B.setBase(x, y, z, rot, s); B.box(5, 3.6, 4, wall, 0, 1.8, 0); B.prism(5.6, 2.4, 4.6, roof, 0, 3.6, 0, Math.PI / 2); };
    const tower = (x, z, r, h, wall, roof) => { const y = this.heightAt(x, z); B.setBase(x, y, z, 0); B.cyl(r, r * 1.1, h, 8, wall, 0, h / 2, 0); B.cone(r * 1.35, r * 2.2, 8, roof, 0, h + r * 1.1, 0); };
    const rng = makeRng(99);
    for (const [id, I] of Object.entries(SEA_ISLANDS)) {
      const R = (a, f) => [I.x + Math.sin(a) * I.r * f, I.z + Math.cos(a) * I.r * f];
      switch (I.look) {
        case 'vila': {
          for (let i = 0; i < 7; i++) { const [x, z] = R(i * 0.9 + 0.3, 0.25 + (i % 3) * 0.08); house(x, z, i, 0xf0e0c0, 0x9c3f2f); }
          for (let i = 0; i < 26; i++) { const [x, z] = R(rng() * 6.28, 0.35 + rng() * 0.45); tree(x, z, 0.9 + rng() * 0.5, 0x4a8f3c); }
          const d = seaDock(id), lx = d.x + (I.x - d.x) * 0.18 + 22, lz = d.z + (I.z - d.z) * 0.18; const y = this.heightAt(lx, lz);
          if (y > 0.5) { B.setBase(lx, y, lz, 0); B.cyl(2, 2.6, 16, 8, 0xf4ecd8, 0, 8, 0); B.cyl(2.1, 2.1, 2, 8, 0x9c3f2f, 0, 12, 0); G.setBase(lx, y, lz, 0); G.cyl(1.4, 1.4, 2, 8, 0xffe08a, 0, 17, 0); B.setBase(lx, y, lz, 0); B.cone(2.2, 2.6, 8, 0x9c3f2f, 0, 19.3, 0); }
          break; }
        case 'coliseu': {
          const y = this.heightAt(I.x, I.z);
          for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; B.setBase(I.x + Math.sin(a) * 18, y, I.z + Math.cos(a) * 18, a); B.box(5.6, 8 + (i % 2) * 1.5, 2.4, 0xe0d0b0, 0, 4, 0); }
          for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; const x = I.x + Math.sin(a) * 26, z = I.z + Math.cos(a) * 26; tower(x, z, 2.2, 10, 0xd8d0c8, 0x6a3aa8); G.setBase(x, this.heightAt(x, z), z, 0); G.box(0.2, 3, 2, 0xb07bff, 0, 13, 0); }
          for (let i = 0; i < 12; i++) { const [x, z] = R(rng() * 6.28, 0.6 + rng() * 0.25); tree(x, z, 0.8, 0x5a9a5a); }
          break; }
        case 'brumas': {
          for (let i = 0; i < 40; i++) { const [x, z] = R(rng() * 6.28, rng() * 0.8); tree(x, z, 1 + rng() * 0.6, 0x2f5a3a, 0x3a2a1a); }
          const [rx, rz] = R(2.4, 0.2); const y = this.heightAt(rx, rz); for (let i = 0; i < 6; i++) { B.setBase(rx + Math.sin(i) * 8, y, rz + Math.cos(i) * 8, i); B.box(1.4, 6 + (i % 3) * 2, 1.4, 0x8a8a90, 0, 3, 0); }
          break; }
        case 'vulcao': {
          const y = this.heightAt(I.x, I.z); G.setBase(I.x, y - 6, I.z, 0); G.cyl(7, 9, 6, 9, 0xff5a1a, 0, 3, 0);
          for (let i = 0; i < 5; i++) { const a = i * 1.25; const x0 = I.x + Math.sin(a) * 8, z0 = I.z + Math.cos(a) * 8; G.setBase(x0, 0, z0, a); for (let k = 0; k < 6; k++) { const f = 0.15 + k * 0.12, x = I.x + Math.sin(a) * I.r * f, z = I.z + Math.cos(a) * I.r * f; G.setBase(x, this.heightAt(x, z) + 0.1, z, a); G.box(1.6, 0.2, I.r * 0.13, 0xff6a2a, 0, 0, 0); } }
          for (let i = 0; i < 10; i++) { const [x, z] = R(rng() * 6.28, 0.75 + rng() * 0.15); tree(x, z, 0.8, 0x3a3a2a, 0x2a1a1a); }
          this.smokeAt = V(I.x, y + 2, I.z);
          break; }
        case 'almas': {
          for (let i = 0; i < 30; i++) { const [x, z] = R(rng() * 6.28, rng() * 0.8); tree(x, z, 0.9 + rng() * 0.5, 0xc8d8e0, 0xe0e0e8); }
          for (let i = 0; i < 6; i++) { const [x, z] = R(i * 1.05, 0.45); const y = this.heightAt(x, z); G.setBase(x, y, z, i); G.geo(new THREE.OctahedronGeometry(1.6, 0), 0x9fe8ff, 0, 4, 0, 0, 0, 0, 0.8, 2.4, 0.8); }
          break; }
        case 'castelo': {
          const y = this.heightAt(I.x, I.z);
          B.setBase(I.x, y, I.z, 0); B.box(28, 10, 22, 0xd8d0c0, 0, 5, 0); B.box(30, 1.5, 24, 0xc0b8a8, 0, 10.5, 0);
          for (const [dx, dz] of [[-14, -11], [14, -11], [-14, 11], [14, 11]]) tower(I.x + dx, I.z + dz, 3, 16, 0xe0d8c8, 0x2f4f8f);
          tower(I.x, I.z - 4, 4.4, 26, 0xe8e0d0, 0x2f4f8f);
          for (let i = 0; i < 50; i++) { const [x, z] = R(rng() * 6.28, 0.35 + rng() * 0.5); tree(x, z, 1 + rng() * 0.5, 0x4a8f3c); }
          for (let i = 0; i < 8; i++) { const [x, z] = R(i * 0.8 + 3.2, 0.32); house(x, z, i, 0xf0e8d0, 0x7a3a2a); }
          break; }
        case 'palmeiras': {
          for (let i = 0; i < 30; i++) { const [x, z] = R(rng() * 6.28, 0.3 + rng() * 0.6); palm(x, z, 0.9 + rng() * 0.4); }
          for (let i = 0; i < 5; i++) { const [x, z] = R(i * 1.2 + 0.4, 0.3); house(x, z, i, 0xe8d8b0, 0xc8a050, 0.9); }
          break; }
        case 'deserto': {
          const [px, pz] = R(3.6, 0.3); const y = this.heightAt(px, pz); B.setBase(px, y, pz, Math.PI / 4); B.cone(20, 22, 4, 0xe8c070, 0, 11, 0); G.setBase(px, y, pz, 0); G.ico(1, 0xffd36b, 0, 22.5, 0);
          const [qx, qz] = R(1.5, 0.3); const y2 = this.heightAt(qx, qz); B.setBase(qx, y2, qz, Math.PI / 4); B.cone(11, 12, 4, 0xe0b868, 0, 6, 0);
          for (let i = 0; i < 14; i++) { const [x, z] = R(rng() * 6.28, 0.5 + rng() * 0.35); palm(x, z, 0.9); }
          for (let i = 0; i < 6; i++) { const [x, z] = R(i * 0.5 + 0.2, 0.55); house(x, z, i, 0xf0dcb0, 0xe0c090, 0.8); }
          break; }
      }
      // cais voltado para o centro do mar: píer de madeira, lanternas e boias
      const d = seaDock(id), ux = Math.sin(d.f), uz = Math.cos(d.f);
      let s0 = 0; for (let k = 0; k < 80; k++) { if (this.heightAt(d.x - ux * k, d.z - uz * k) > 0.3) { s0 = k; break; } }
      const len = Math.max(10, s0 - 4), cx = d.x - ux * (len / 2 + 6), cz = d.z - uz * (len / 2 + 6);
      B.setBase(cx, 0, cz, d.f); B.box(3.4, 0.3, len, 0x8a6a48, 0, 1.0, 0);
      for (let i = 0; i <= Math.floor(len / 4); i++) for (const sd of [-1, 1]) B.cyl(0.18, 0.2, 4, 6, 0x5b3a22, sd * 1.5, -0.8, -len / 2 + i * 4);
      for (const sd of [-1, 1]) { B.setBase(d.x - ux * 6 + sd * uz * 2.2, 0, d.z - uz * 6 - sd * ux * 2.2, d.f); B.cyl(0.12, 0.14, 3.4, 5, 0x3a2a1a, 0, 2.6, 0); G.setBase(d.x - ux * 6 + sd * uz * 2.2, 0, d.z - uz * 6 - sd * ux * 2.2, 0); G.box(0.45, 0.5, 0.45, 0xffd36b, 0, 4.4, 0); }
      for (const sd of [-1, 1]) { const bx = d.x + sd * uz * 10, bz = d.z - sd * ux * 10; B.setBase(bx, 0, bz, 0); B.cyl(0.6, 0.8, 1.4, 8, sd > 0 ? 0xd83a2a : 0x2a9a3a, 0, 0.3, 0); B.cone(0.5, 1.2, 6, 0xf0f0f0, 0, 1.5, 0); }
      // anel brilhante na água marcando onde atracar
      const ring = new THREE.Mesh(new THREE.RingGeometry(7.5, 8.4, 36), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(d.x, SEA + 0.15, d.z); ring.renderOrder = 3; this.scene.add(ring);
      this.animated.push(() => { ring.material.opacity = 0.75 + Math.sin(this.time * 3) * 0.2; ring.scale.setScalar(1 + Math.sin(this.time * 2) * 0.05); });
      this.addInteractable({ kind: 'dock', island: id, pos: V(d.x, SEA, d.z), radius: 24, marker: true,
        label: () => `Atracar: ${ISLANDS[id].name}`, enabled: () => !this.game.player.cinematic, interact: () => this.game.dockAt(id) });
      this.addLabel(`${ISLANDS[id].name}`, `Nível ${ISLANDS[id].level}`, V(I.x, I.h + 26, I.z));
      // colisão: o barco contorna a ilha (a costa também bloqueia pela altura do terreno)
      this.col.addCircle(I.x, I.z, I.r * 0.72);
    }
    for (const [rx, rz, r] of this.rocks) { B.setBase(rx, -1, rz, rx); B.dodeca(r * 0.55, 0x7a7670, 0, 1.5, 0, 1, 0.7, 1); this.col.addCircle(rx, rz, r * 0.6); }
    const m = B.build(vcMat); if (m) this.scene.add(m);
    const gm = G.build(glowMat, { cast: false, receive: false }); if (gm) this.scene.add(gm);
    if (this.smokeAt) {
      const puffs = []; const mat = new THREE.MeshLambertMaterial({ color: 0x4a4048, transparent: true, opacity: 0.6, flatShading: true });
      for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(4, 0), mat); p.userData.k = i / 8; this.scene.add(p); puffs.push(p); }
      this.animated.push((dt) => { for (const p of puffs) { p.userData.k = (p.userData.k + dt * 0.06) % 1; const k = p.userData.k; p.position.set(this.smokeAt.x + Math.sin(k * 7) * 4, this.smokeAt.y + k * 40, this.smokeAt.z + k * 12); p.scale.setScalar(0.6 + k * 2.2); } });
    }
  }
  // ---------------- o Redemoinho ----------------
  buildWhirlpool() {
    const W = WHIRLPOOL;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const ctx = cv.getContext('2d');
    const gr = ctx.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, 'rgba(4,14,30,1)'); gr.addColorStop(0.25, 'rgba(10,50,90,0.95)'); gr.addColorStop(0.7, 'rgba(30,110,170,0.55)'); gr.addColorStop(1, 'rgba(60,160,210,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(235,250,255,0.85)'; ctx.lineCap = 'round';
    for (let arm = 0; arm < 6; arm++) { ctx.lineWidth = 3 + (arm % 2) * 2; ctx.beginPath(); for (let t = 0; t <= 1; t += 0.01) { const r = 10 + t * 112, a = arm * (Math.PI / 3) + t * 5.2; const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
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
    this.addLabel('Redemoinho', '↑ Picos de Aeris', V(W.x, 30, W.z));
    // Picos de Aeris flutuando lá no alto (só a silhueta — a ilha de verdade é outra região)
    const A = new Batcher(), ay = 210;
    A.setBase(W.x, ay, W.z, 0);
    A.cone(46, 60, 9, 0x8a8aa0, 0, -30, 0, Math.PI); A.cyl(46, 44, 6, 9, 0x6ac88a, 0, 2, 0);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; A.cone(14 - i, 22, 7, 0x9a98b0, Math.sin(a) * 30, -12, Math.cos(a) * 30, Math.PI); A.cyl(12 - i, 11 - i, 4, 7, 0x8ad87a, Math.sin(a) * 30, 3 + i, Math.cos(a) * 30); }
    A.cyl(5, 6, 30, 8, 0xf0f0f8, 0, 20, 0); A.cone(7, 14, 8, 0x6a8ad8, 0, 42, 0);
    for (const [dx, dz] of [[-16, 8], [14, -10], [10, 16]]) { A.cyl(2.6, 3, 16, 8, 0xe8e8f4, dx, 12, dz); A.cone(3.6, 8, 8, 0x6a8ad8, dx, 24, dz); }
    for (let i = 0; i < 10; i++) { const a = i * 0.63; A.ico(10 + (i % 3) * 4, 0xffffff, Math.sin(a) * 58, -16 + (i % 2) * 6, Math.cos(a) * 58, 1.6, 0.5, 1.2); }
    const sky = new THREE.Mesh(mergeColored(A.parts), skyMat); this.scene.add(sky);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 12, ay - 20, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.position.set(W.x, ay / 2 - 10, W.z); this.scene.add(beam);
    this.animated.push(() => { sky.position.y = Math.sin(this.time * 0.4) * 3; beam.material.opacity = 0.08 + Math.sin(this.time * 1.5) * 0.04; });
  }
  // ---------------- vida no mar: navios de pescadores e gaivotas ----------------
  buildLife() {
    const ids = Object.keys(BOATS), isl = Object.values(SEA_ISLANDS);
    for (let i = 0; i < 5; i++) {
      const b = buildBoat(BOATS[ids[(i * 3 + 1) % ids.length]].cfg); this.scene.add(b);
      const I = isl[(i * 2 + 1) % isl.length];
      this.ships.push({ b, cx: I.x * 0.62, cz: I.z * 0.62, r: 70 + i * 18, a: i * 1.3, sp: 0.05 + i * 0.01 });
    }
    this.animated.push((dt) => { for (const s of this.ships) { s.a += dt * s.sp; s.b.position.set(s.cx + Math.cos(s.a) * s.r, SEA + Math.sin(this.time * 1.4 + s.a) * 0.12, s.cz + Math.sin(s.a) * s.r); s.b.rotation.y = -s.a + Math.PI; s.b.rotation.z = Math.sin(this.time * 1.1 + s.a) * 0.04; animateBoat(s.b, 12, dt); } });
    const bm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 14; i++) {
      const I = isl[i % isl.length], g = new THREE.Group();
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.4), bm); w1.position.x = 0.6; w1.rotation.z = 0.3; g.add(w1);
      const w2 = w1.clone(); w2.position.x = -0.6; w2.rotation.z = -0.3; g.add(w2);
      g.userData = { cx: I.x, cz: I.z, r: I.r * 0.8 + (i % 3) * 14, sp: 0.15 + (i % 4) * 0.04, ph: i, h: 22 + (i % 5) * 3 };
      this.scene.add(g); this.birds.push(g);
    }
  }
  addLabel(name, sub, pos) {
    const el = document.createElement('div'); el.className = 'npc-label sea-label'; el.innerHTML = `<b></b><small></small>`;
    el.querySelector('b').textContent = name; el.querySelector('small').textContent = sub;
    document.getElementById('label-layer').appendChild(el); this.labels.push({ el, pos });
  }
  extraUpdate(dt, ppos) {
    const cam = this.game.cam, v = this.tmpV || (this.tmpV = new THREE.Vector3());
    for (const L of this.labels) {
      v.copy(L.pos); v.project(cam);
      const d = Math.hypot(L.pos.x - ppos.x, L.pos.z - ppos.z);
      if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2 || d > 900) { L.el.style.display = 'none'; continue; }
      L.el.style.display = 'block'; L.el.style.opacity = d < 140 ? 1 : 0.85;
      L.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
      const sm = L.el.querySelector('small'); const t = `${L.sub ??= sm.textContent} · ${Math.round(d)} m`; if (sm.textContent !== t) sm.textContent = t;
    }
  }
  // Correnteza do Redemoinho: puxa o barco para o centro, girando (usada pela física do barco)
  currentAt(x, z) {
    const W = WHIRLPOOL, dx = W.x - x, dz = W.z - z, d = Math.hypot(dx, dz);
    if (d > W.pull) return null;
    const k = 1 - d / W.pull, s = 4 + k * 16;
    return { x: (dx / d) * s * 0.6 + (-dz / d) * s, z: (dz / d) * s * 0.6 + (dx / d) * s, d, core: d < W.r * 0.6 };
  }
  dispose() {
    for (const L of this.labels) L.el.remove(); this.labels = [];
    for (const s of this.ships) disposeBoat(s.b);
    super.dispose();
  }
}
const TC = new THREE.Color();
SeaWorld.grows = false; // o mar não cresce (escrito assim para funcionar também em iPhones mais antigos)
