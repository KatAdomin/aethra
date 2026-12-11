// world.js — construção da Ilha do Alvorecer: terreno low poly, água estilizada, céu,
// vegetação instanciada, vila medieval, ruínas, caverna, farol, píer, segredos, baús e recursos.
import * as THREE from './lib/three.module.min.js';
import { Noise2D, makeRng, smoothstep, lerp, clamp, distToPolyline } from './utils.js';
import { Batcher, mat, glowMat, mergeColored, makeMatrix, vcMat, pineGeo, roundTreeGeo, palmGeo, bushGeo, rockGeo, grassGeo, flowerGeo, mushroomGeo, buildChest } from './models.js';
import { CollisionWorld } from './collision.js';
import { LOCATIONS, ISLANDS, NODES, STATIONS } from './data.js';
import { LORE } from './content/systems3.js';
import { buildBoat, animateBoat, disposeBoat } from './boat3d.js';
import { boatCfgOf, boatName, hullOf } from './content/boats.js';
import { oceanGeometry, waterMaterial, depthTexture, followCamera } from './ocean.js';
import { originOf } from './content/archipelago.js';

export const SEA = 0;
export const SIZE = 440, N = 120, CELL = SIZE / N;
export const GROW = 1.16; // 4.6: quanto as ilhas cresceram

const PATHS = [
  [[-8, 22], [-30, 20], [-55, 16], [-75, 12]],
  [[12, 32], [30, 46], [55, 62], [80, 76], [92, 82]],
  [[-3, 12], [-8, -15], [-18, -45], [-30, -70], [-38, -82]],
  [[12, 20], [40, 5], [64, -8]],
  [[1, 36], [3, 80], [5, 120], [6, 140]],
  [[-10, 36], [-40, 60], [-72, 84], [-92, 94]],
];
const RIVER = [[96, -16], [122, -6], [148, 6], [190, 20]];

export class World {
  constructor(game, islandId = 'alvorecer') {
    this.game = game;
    this.id = islandId; this.islandId = islandId;
    this.island = ISLANDS[islandId];
    // Tudo o que a região cria fica num grupo próprio: trocar de região = descartar o grupo.
    this.root = new THREE.Group(); this.root.name = 'region:' + islandId;
    game.scene.add(this.root);
    this.scene = this.root;
    this.paths = PATHS;
    this.bounds = this.island.bounds;
    this.theme = this.makeTheme();
    this.noise = new Noise2D(this.island.seed);
    this.rng = makeRng(this.island.seed * 7 + 3);
    this.col = new CollisionWorld();
    // 4.0: cada região pode ter o seu tamanho (Eldoria é um continente bem maior que as ilhas)
    this.SIZE = this.island.size || SIZE; this.N = this.island.gridN || N;
    // 4.6: as ilhas cresceram — a costa avança para fora (o interior, o porto e tudo o que já existia ficam no lugar)
    this.grow = this.constructor.grows !== false && !this.island.sea ? (this.island.grow || GROW) : 1;
    if (this.grow > 1) {
      this.SIZE = Math.round(this.SIZE * (1 + (this.grow - 1) * 0.8) / 8) * 8; this.N = Math.round(this.N * (1 + (this.grow - 1) * 0.6));
      const b = this.island.bounds; this.bounds = { ...b, r: Math.min(b.r * (1 + (this.grow - 1) * 0.85), this.SIZE / 2 - 8) };
    }
    this.CELL = this.SIZE / this.N;
    this.H = new Float32Array((this.N + 1) * (this.N + 1));
    this.interactables = [];
    this.animated = [];
    this.windUniform = { value: 0 };
    this.time = 0;
    this.zones = this.makeZones();
    for (const z of this.zones) if (z.h === undefined) z.h = this.baseHeight(z.x, z.z);
  }
  makeZones() {
    return [
      { x: 0, z: 25, r: 40, h: 4.6 },
      { x: 95, z: 82, r: 28, h: 5.5 },
      { x: -100, z: 98, r: 16, h: 7 },
      { x: -118, z: -24, r: 14 },
      { x: -40, z: -92, r: 17 },
    ];
  }
  // Paleta da região (céu, água, luz, névoa). As ilhas novas sobrescrevem.
  makeTheme() {
    return { skyTop: 0x3b8ee0, horizon: 0xbfe6ff, bottom: 0x8fd0f0, fog: 0xbfe6ff, hemiSky: 0xcfe8ff, hemiGround: 0x6b8f4a, hemi: 1.15, sun: 2.1, sunColor: 0xfff1d6,
      shallow: 0x4fe0d2, deep: 0x1d6fb0, cloud: 0xffffff, fogMul: 1 };
  }
  // Descarta toda a geometria da região (troca de ilha / masmorra).
  dispose() {
    this.game.scene.remove(this.root);
    this.root.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    this.depthTex?.dispose?.(); this.depthTex = null;
    if (this.sun && this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.interactables = []; this.animated = [];
  }

  // ---------------- ALTURA ----------------
  baseHeight(x, z) {
    const n = this.noise;
    const d = Math.hypot(x, z * 1.08) / 172;
    const coast = d + n.fbm(x * 0.011 + 5, z * 0.011 + 9, 3) * 0.22;
    let m = 1 - smoothstep(0.66, 1.0, coast);
    const di = Math.hypot(x - 178, z - 168) / 22 + n.fbm(x * 0.05, z * 0.05, 2) * 0.25;
    m = Math.max(m, 1 - smoothstep(0.45, 1.0, di));
    const land = 4 + (n.fbm(x * 0.018, z * 0.018, 4) + 0.5) * 5;
    const hills = Math.max(0, n.fbm(x * 0.008 + 20, z * 0.008 - 3, 3)) * 14;
    let h = -9 + (land + hills + 9) * m;
    const mm = 1 - smoothstep(0.25, 1.0, Math.hypot(x / 105, (z + 112) / 52) + n.fbm(x * 0.02, z * 0.02, 2) * 0.15);
    if (mm > 0) h += mm * mm * (18 + n.ridged(x * 0.03 + 7, z * 0.03 + 2, 4) * 40) * clamp(m * 1.4, 0, 1);
    // Lago e rio
    const dl = Math.hypot(x - 85, (z + 20) * 1.2) + n.fbm(x * 0.05, z * 0.05, 2) * 6;
    h = lerp(h, -4.5, 1 - smoothstep(14, 30, dl));
    const dr = distToPolyline(x, z, RIVER);
    if (dr < 10) h = lerp(h, Math.min(h, -2.2), 1 - smoothstep(3.5, 9, dr));
    return h;
  }
  // 4.6: anel externo novo. Onde antes era mar raso perto da costa, a ilha continua — o relevo é o da
  // própria costa, esticado para fora. O porto, as áreas marcadas em growKeep() e o interior não mudam.
  growHeight(x, z, h) {
    const k = this.grow; if (!(k > 1)) return h;
    const b = this.island.bounds, dx = x - b.cx, dz = z - b.cz, r = Math.hypot(dx, dz);
    const wr = smoothstep(b.r * 0.42, b.r * 0.58, r); if (wr <= 0) return h;
    let w = wr * this.oceanAt(x, z); if (w <= 0.001) return h;
    const p = this.island.port; if (p) w *= smoothstep(52, 100, Math.hypot(x - p.x, z - p.z));
    for (const [kx, kz, kr] of this.growKeep()) { if (w <= 0) break; w *= smoothstep(kr, kr * 1.6 + 12, Math.hypot(x - kx, z - kz)); }
    if (w <= 0.001) return h;
    const hs = this.baseHeight(b.cx + dx / k, b.cz + dz / k);
    return hs > h ? h + (hs - h) * w : h;
  }
  // Máscara do "mar aberto" (água ligada à borda do mapa). Rios estreitos, lagos e pântanos do interior não
  // contam — assim só o mar em volta vira terra nova. Calculada uma vez, numa grade grossa.
  oceanAt(x, z) {
    if (!this._ocean) this.buildOceanMask();
    const O = this._ocean, C = O.C, n = O.n, fx = clamp((x + this.SIZE / 2) / C, 0, n - 1.001), fz = clamp((z + this.SIZE / 2) / C, 0, n - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, a = O.w;
    return (a[j * n + i] * (1 - tx) + a[j * n + i + 1] * tx) * (1 - tz) + (a[(j + 1) * n + i] * (1 - tx) + a[(j + 1) * n + i + 1] * tx) * tz;
  }
  buildOceanMask() { for (const _ of this.buildOceanMaskGen()); }
  // 4.14: em pedaços (gerador), para poder montar a região em segundo plano enquanto o jogo roda
  *buildOceanMaskGen() {
    const C = 4, n = Math.ceil(this.SIZE / C) + 1, half = this.SIZE / 2, base = this.growBase ?? SEA, N2 = n * n;
    const wet = new Uint8Array(N2);
    for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) wet[j * n + i] = this.baseHeight(-half + i * C, -half + j * C) < base - 0.8 ? 1 : 0; if ((j & 7) === 7) yield; }
    const morph = (src, keep, R) => { const out = new Uint8Array(N2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = keep; for (let b = -R; b <= R && v === keep; b++) for (let a = -R; a <= R; a++) { const ii = i + a, jj = j + b; const s = ii < 0 || jj < 0 || ii >= n || jj >= n ? 1 : src[jj * n + ii]; if (s !== keep) { v = 1 - keep; break; } } out[j * n + i] = v; } return out; };
    yield;
    const er = morph(wet, 1, 2); // erosão: canais de até ~16 m somem
    yield;
    const sea = new Uint8Array(N2), st = [];
    for (let i = 0; i < n; i++) for (const q of [i, (n - 1) * n + i, i * n, i * n + n - 1]) if (er[q] && !sea[q]) { sea[q] = 1; st.push(q); }
    while (st.length) { const q = st.pop(), i = q % n, j = (q / n) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue; const r = jj * n + ii; if (er[r] && !sea[r]) { sea[r] = 1; st.push(r); } } }
    yield;
    const dil = morph(sea, 0, 2);
    yield;
    // suaviza (caixa 7×7): a praia antiga vira encosta, sem deixar uma faixa de areia no meio da ilha
    const R = 3, tmp = new Float32Array(N2), w = new Float32Array(N2);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let a = -R; a <= R; a++) { const ii = Math.min(n - 1, Math.max(0, i + a)); s += dil[j * n + ii]; } tmp[j * n + i] = s / (2 * R + 1); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let b = -R; b <= R; b++) { const jj = Math.min(n - 1, Math.max(0, j + b)); s += tmp[jj * n + i]; } w[j * n + i] = Math.min(1, (s / (2 * R + 1)) * 1.6); }
    this._ocean = { C, n, w };
  }
  growKeep() { return []; }
  // 4.6: o barco do jogador fica amarrado ao lado do píer.
  // 4.14: é dele que você zarpa: navegando, o barco amarrado some (é o mesmo barco) e o cais ganha um anel dourado
  // na água, onde você para para desembarcar. A pé, no píer, aparece "Embarcar".
  showMyBoat() {
    const g = this.game, cfg = boatCfgOf(g.x3), aboard = !!g.aboard;
    if (!this.dockPos || this.isDungeon || this.isSea) return;
    const m = cfg ? this.mooringFor(cfg) : null;
    if (!this.myBoat || this.myBoat.userData.cfg !== cfg) {
      if (this.myBoat) { this.scene.remove(this.myBoat); disposeBoat(this.myBoat); this.myBoat = null; }
      if (this.myBoatCol) { this.myBoatCol.h = -99; this.myBoatCol = null; } // a vaga antiga deixa de bloquear
      if (cfg) {
        const b = buildBoat(cfg);
        b.position.set(m.x, SEA - 0.1, m.z); b.rotation.y = 0; this.scene.add(b); this.myBoat = b;
        this.myBoatCol = this.col.addBox(m.x, m.z, m.beam * 0.5, m.len * 0.5, 0);
        if (!this._myBoatAnim) { this._myBoatAnim = true; this.animated.push((dt) => { const mb = this.myBoat; if (!mb || !mb.visible) return; mb.position.y = SEA - 0.1 + Math.sin(this.time * 1.2) * 0.1; mb.rotation.z = Math.sin(this.time * 0.9) * 0.03; animateBoat(mb, 2, dt); }); }
      }
    }
    if (this.myBoat) this.myBoat.visible = !aboard;
    if (this.myBoatCol) this.myBoatCol.h = aboard ? -99 : 99; // navegando, a vaga fica livre para o seu barco
    this.dockMarks(m, aboard);
  }
  // Vaga do barco ao lado do píer: o lugar de sempre se tiver fundo e estiver livre; senão o mais perto que estiver
  mooringFor(cfg) {
    const H = hullOf(cfg), key = H.id + ':' + this.dockPos.join(',');
    if (this._moor?.key === key) return this._moor;
    const [dx, dz] = this.dockPos, L = H.len, Bm = H.beam;
    let pick = null;
    for (const zo of [2, 5, 8, 11, 14, 18, 22, 27]) {
      for (const [side, extra] of [[-1, 0], [1, 0], [-1, 2.5], [1, 2.5], [-1, 5], [1, 5]]) {
        const x = dx + side * (2.2 + Bm + extra), z = dz + zo;
        if (this.mooringFree(x, z, L, Bm)) { pick = [x, z]; break; }
      }
      if (pick) break;
    }
    if (!pick) pick = [dx - 2.2 - Bm, dz + 2];
    return (this._moor = { key, x: pick[0], z: pick[1], len: L, beam: Bm, hull: H.id });
  }
  mooringFree(x, z, L, Bm) {
    const t = new THREE.Vector3();
    for (let k = -L / 2; k <= L / 2 + 0.01; k += 1.5) for (const s of [-0.5, 0, 0.5]) {
      const px = x + s * Bm, pz = z + k;
      if (this.getHeight(px, pz) > -0.95) return false;
      t.set(px, 0, pz); if (this.col.resolve(t, 0.35, 0)) return false;
    }
    // e a saída para o mar (à frente do barco) também precisa ter fundo
    for (let k = L / 2; k < L / 2 + 30; k += 3) if (this.getHeight(x, z + k) > -0.95) return false;
    return true;
  }
  // Anel dourado (desembarcar) + "Embarcar" no píer
  dockMarks(m, aboard) {
    const g = this.game;
    if (!this.dockRing) {
      const ring = new THREE.Group(); ring.name = 'cais';
      const gold = new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
      const disc = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), gold); disc.rotation.x = -Math.PI / 2; ring.add(disc);
      const beamM = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 16, 12, 1, true), beamM); beam.position.y = 8; ring.add(beam);
      ring.userData = { disc, beam }; ring.visible = false; this.scene.add(ring); this.dockRing = ring;
      this.animated.push(() => { const r = this.dockRing; if (!r?.visible) return; const k = 1 + Math.sin(this.time * 2.4) * 0.05; r.userData.disc.scale.set(k, k, k); r.userData.disc.material.opacity = 0.65 + Math.sin(this.time * 2.4) * 0.2; });
      const self = this;
      this.landIt = this.addInteractable({ kind: 'dock', pos: new THREE.Vector3(0, 0, 0), radius: 0, label: () => 'Desembarcar aqui', marker: false,
        enabled: () => !!g.aboard && !g.player.cinematic && !!self._moorNow, interact: () => g.disembark?.() });
      this.boardIt = this.addInteractable({ kind: 'dock', pos: new THREE.Vector3(0, 0, 0), radius: 0, label: () => `Embarcar no ${boatName(g.x3)}`, marker: false,
        enabled: () => !g.aboard && !g.riding && !!boatCfgOf(g.x3) && !!self._moorNow && !g.player.dead, interact: () => g.setSail?.() });
      // barco de outro jogador parado perto (multiplayer.js escolhe qual e põe a posição aqui)
      this.rideIt = this.addInteractable({ kind: 'dock', pos: new THREE.Vector3(0, -99, 0), radius: 0, label: () => `Subir no barco de ${self.rideIt.target?.name || 'outro jogador'}`, marker: false,
        enabled: () => !!self.rideIt.target && !g.aboard && !g.riding && !g.player.dead, interact: () => { const r = self.rideIt.target; if (r) g.net.rideCmd?.('join', { id: r.id }); } });
    }
    this._moorNow = m;
    const R = this.dockRing;
    if (!m) { R.visible = false; this.landIt.radius = this.boardIt.radius = 0; return; }
    // o anel fica onde o leme do barco amarrado estaria
    const hz = m.z - m.len * 0.3, rr = Math.max(4.5, m.beam * 1.6);
    R.position.set(m.x, SEA + 0.35, hz); R.userData.disc.scale.setScalar(1); R.userData.disc.geometry.dispose();
    R.userData.disc.geometry = new THREE.RingGeometry(rr - 0.45, rr, 48);
    R.visible = aboard;
    this.landIt.pos.set(m.x, 0, hz); this.landIt.radius = rr + 9;
    // "Embarcar": no ponto do píer mais perto do barco
    const [dx, dz] = this.dockPos;
    this.boardIt.pos.set(clamp(m.x, dx - 1.2, dx + 1.2), 1.1, clamp(m.z, dz - 8, dz + 8)); this.boardIt.radius = 4.5;
  }
  heightAt(x, z) {
    let h = this.growHeight(x, z, this.baseHeight(x, z));
    for (const zn of this.zones) {
      const d = Math.hypot(x - zn.x, z - zn.z);
      if (d < zn.r) h = lerp(h, zn.h, 1 - smoothstep(zn.r * 0.55, zn.r, d));
    }
    return h;
  }
  // Altura exata da malha (interpolação triangular igual à geometria renderizada)
  getHeight(x, z) {
    const fx = clamp((x + this.SIZE / 2) / this.CELL, 0, this.N - 0.0001), fz = clamp((z + this.SIZE / 2) / this.CELL, 0, this.N - 0.0001);
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const W = this.N + 1, H = this.H;
    const h00 = H[iz * W + ix], h10 = H[iz * W + ix + 1], h01 = H[(iz + 1) * W + ix], h11 = H[(iz + 1) * W + ix + 1];
    if (tx + tz <= 1) return h00 + (h10 - h00) * tx + (h01 - h00) * tz;
    return h11 + (h01 - h11) * (1 - tx) + (h10 - h11) * (1 - tz);
  }
  groundHeight(x, z, y = 999) {
    return Math.max(this.getHeight(x, z), this.col.platformHeight(x, z, y));
  }
  isPath(x, z) { let m = Infinity; for (const p of this.paths) m = Math.min(m, distToPolyline(x, z, p)); return m; }

  // ---------------- CONSTRUÇÃO ----------------
  async build(progress = () => {}) {
    const step = async (label, pct, fn) => { progress(label, pct); await new Promise((r) => setTimeout(r, 0)); fn.call(this); };
    await step('Moldando o terreno', 10, this.buildTerrain);
    await step('Enchendo os oceanos', 25, this.buildWaterSky);
    await step('Erguendo a vila', 40, this.buildVillage);
    await step('Despertando ruínas', 55, this.buildLandmarks);
    await step('Plantando florestas', 70, this.buildVegetation);
    await step('Escondendo tesouros', 85, this.buildInteractables);
    await step('Desenhando o mapa', 95, this.buildMap);
  }

  // 4.14: a mesma construção de build(), mas como gerador: quem chama decide quanto tempo dar por quadro.
  // Usada para montar a próxima região do arquipélago em segundo plano, enquanto o barco navega.
  *buildSteps() {
    const P = World.prototype;
    if (this.buildTerrain === P.buildTerrain) yield* this.buildTerrainGen(); else this.buildTerrain();
    yield; this.buildWaterSky();
    yield; this.buildVillage();
    yield; this.buildLandmarks();
    yield; if (this.buildVegetation === P.buildVegetation) yield* this.buildVegetationGen(); else this.buildVegetation();
    yield; this.buildInteractables();
    yield; if (this.buildMap === P.buildMap) yield* this.buildMapGen(); else this.buildMap();
  }

  buildTerrain() { for (const _ of this.buildTerrainGen()); }
  *buildTerrainGen() {
    const W = this.N + 1;
    if (this.grow > 1 && !this._ocean) yield* this.buildOceanMaskGen();
    for (let iz = 0; iz <= this.N; iz++) {
      for (let ix = 0; ix <= this.N; ix++) this.H[iz * W + ix] = this.heightAt(-this.SIZE / 2 + ix * this.CELL, -this.SIZE / 2 + iz * this.CELL);
      if ((iz & 3) === 3) yield;
    }
    const tris = this.N * this.N * 2;
    const pos = new Float32Array(tris * 9), colr = new Float32Array(tris * 9);
    const c = new THREE.Color();
    const sand = new THREE.Color(0xecd59c), wet = new THREE.Color(0xcdb27a), g1 = new THREE.Color(0x86c95a), g2 = new THREE.Color(0x5fae4a), forest = new THREE.Color(0x4a8f3c),
      rock = new THREE.Color(0x8e8b86), rock2 = new THREE.Color(0x77736e), snow = new THREE.Color(0xf4f7fb), dirt = new THREE.Color(0xc0935f), sea = new THREE.Color(0xc9b07a);
    let o = 0;
    const n = this.noise;
    const pushTri = (ax, az, bx, bz, cx, cz) => {
      const ha = this.H[az * W + ax], hb = this.H[bz * W + bx], hc = this.H[cz * W + cx];
      const X = (i) => -this.SIZE / 2 + i * this.CELL;
      const p = [X(ax), ha, X(az), X(bx), hb, X(bz), X(cx), hc, X(cz)];
      pos.set(p, o * 9);
      const mx = (p[0] + p[3] + p[6]) / 3, mz = (p[2] + p[5] + p[8]) / 3, mh = (ha + hb + hc) / 3;
      // inclinação aproximada
      const e1x = p[3] - p[0], e1y = p[4] - p[1], e1z = p[5] - p[2], e2x = p[6] - p[0], e2y = p[7] - p[1], e2z = p[8] - p[2];
      const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      const slope = Math.abs(ny) / Math.hypot(nx, ny, nz);
      const v = n.noise(mx * 0.08, mz * 0.08);
      if (this.terrainColor) this.terrainColor(c, mx, mz, mh, slope, v);
      else if (mh < -1.2) c.copy(sea);
      else if (mh < 0.4) c.copy(wet);
      else if (mh < 1.8 + v * 0.6) c.copy(sand);
      else {
        const fz = 1 - smoothstep(35, 70, Math.hypot(mx + 95, mz - 10));
        c.copy(g1).lerp(g2, clamp(v * 0.8 + 0.5, 0, 1)).lerp(forest, fz * 0.8);
        if (this.isPath(mx, mz) < 2.0 + v) c.copy(dirt);
        if (slope < 0.78 || mh > 24 + v * 4) c.copy(rock).lerp(rock2, clamp(v + 0.5, 0, 1));
        if (mh > 44 + v * 5 && slope > 0.6) c.copy(snow);
      }
      const j = 0.94 + ((ax * 7 + az * 13 + bx) % 7) * 0.018;
      c.multiplyScalar(j);
      for (let k = 0; k < 3; k++) { colr[o * 9 + k * 3] = c.r; colr[o * 9 + k * 3 + 1] = c.g; colr[o * 9 + k * 3 + 2] = c.b; }
      o++;
    };
    for (let iz = 0; iz < this.N; iz++) {
      for (let ix = 0; ix < this.N; ix++) {
        pushTri(ix, iz, ix, iz + 1, ix + 1, iz);
        pushTri(ix, iz + 1, ix + 1, iz + 1, ix + 1, iz);
      }
      if ((iz & 7) === 7) yield;
    }
    yield;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    g.computeVertexNormals();
    this.terrain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.terrain.receiveShadow = true;
    this.scene.add(this.terrain);
  }

  buildWaterSky() {
    const scene = this.scene;
    // Luzes
    this.sunDir = new THREE.Vector3(0.55, 0.75, 0.38).normalize();
    const T = this.theme;
    this.hemi = new THREE.HemisphereLight(T.hemiSky, T.hemiGround, T.hemi);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(T.sunColor, T.sun);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 200;
    this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.04;
    scene.add(this.sun); scene.add(this.sun.target);

    // Céu
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Color(T.skyTop) }, uHorizon: { value: new THREE.Color(T.horizon) }, uBottom: { value: new THREE.Color(T.bottom) }, uSun: { value: this.sunDir }, uSunColor: { value: new THREE.Color(0xfff0c0) }, uStars: { value: 0 } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
      fragmentShader: `uniform vec3 uTop,uHorizon,uBottom,uSunColor; uniform vec3 uSun; uniform float uStars; varying vec3 vDir;
        float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
        void main(){ vec3 d = normalize(vDir); float h = d.y;
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.55, h));
          col = mix(col, uBottom, smoothstep(0.0, -0.25, h));
          float s = max(dot(d, normalize(uSun)), 0.0);
          col += uSunColor * (pow(s, 900.0) * 1.5 + pow(s, 12.0) * 0.22);
          if (uStars > 0.01 && h > 0.05) { vec3 q = floor(d * 160.0); float st = step(0.996, hash(q)); col += vec3(st) * uStars * smoothstep(0.05, 0.3, h); }
          gl_FragColor = vec4(col, 1.0); }`,
    });
    this.sky = new THREE.Mesh(new THREE.IcosahedronGeometry(500, 2), skyMat);
    this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    scene.add(this.sky);

    // Água com ondas, espuma na costa e facetas low poly. 4.14: a malha acompanha a câmera e vai até o
    // horizonte; a profundidade vem do terreno da região (textura) e as ondas usam a posição no arquipélago.
    const D = this.isSea ? null : depthTexture(this); this.depthTex = D?.tex || null;
    this.waterMat = waterMaterial({ theme: T, wind: this.windUniform, sunDir: this.sunDir, depth: D, origin: originOf(this.id) });
    const wg = oceanGeometry();
    this.water = new THREE.Mesh(wg, this.waterMat);
    this.water.position.y = SEA; this.water.renderOrder = 2; this.water.frustumCulled = false;
    scene.add(this.water);

    // Nuvens low poly
    this.clouds = [];
    const cloudMat = this.cloudMat = new THREE.MeshLambertMaterial({ color: T.cloud, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.35, transparent: true, opacity: 0.95 });
    for (let i = 0; i < 14; i++) {
      const parts = [];
      const k = 3 + Math.floor(this.rng() * 4);
      for (let j = 0; j < k; j++) parts.push([new THREE.IcosahedronGeometry(3 + this.rng() * 4, 0), 0xffffff, makeMatrix(j * 4 - k * 2, this.rng() * 2, this.rng() * 4 - 2, 0, this.rng() * 3, 0, 1, 0.65, 1)]);
      const m = new THREE.Mesh(mergeColored(parts), cloudMat);
      m.position.set(this.rng() * 500 - 250, 70 + this.rng() * 30, this.rng() * 500 - 250);
      m.userData.speed = 1 + this.rng() * 2;
      scene.add(m); this.clouds.push(m);
    }
    // 4.14: as ilhas distantes agora são as ilhas de verdade do arquipélago (farislands.js). O sorteio que as
    // silhuetas antigas usavam continua sendo feito, para o resto da ilha (árvores, pedras) ficar no mesmo lugar.
    for (let i = 0, n = this.farIslandList().length; i < n; i++) this.rng();
    this.farIslands = null;
  }

  farIslandList() { return [[330, -120, 'brumas'], [-300, -200, 'vulcao'], [-340, 160, null], [250, 280, null]]; }

  // ---------------- HELPERS DE CONSTRUÇÃO ----------------
  minH(x, z, r) { let m = Infinity; for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) m = Math.min(m, this.heightAt(x + dx, z + dz)); return m; }

  house(B, G, x, z, rot, o = {}) {
    const w = o.w ?? 6, d = o.d ?? 5, h = o.h ?? 3.2, roofH = o.roofH ?? 2.6;
    const y = this.minH(x, z, Math.max(w, d) / 2);
    const wall = o.wall ?? 0xf1e3c6, beam = 0x6b4426, stone = 0x9a958c, roof = o.roof ?? 0xc0392b;
    B.setBase(x, y, z, rot); G.setBase(x, y, z, rot);
    B.box(w + 0.4, 1.2, d + 0.4, stone, 0, 0.1, 0);
    B.box(w, h, d, wall, 0, 0.7 + h / 2, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.24, h, 0.24, beam, sx * w / 2, 0.7 + h / 2, sz * d / 2);
    B.box(w + 0.06, 0.2, d + 0.06, beam, 0, 0.7 + h * 0.52, 0);
    B.box(w + 0.06, 0.22, d + 0.06, beam, 0, 0.7 + h, 0);
    for (const sx of [-1, 1]) B.box(0.16, h * 0.5, 0.06, beam, sx * w * 0.2, 0.7 + h * 0.76, d / 2 + 0.02, 0, 0, sx * 0.6);
    B.prism(d + 1.0, roofH, w + 1.0, roof, 0, 0.7 + h + 0.05, 0, Math.PI / 2);
    B.prism(d + 0.2, roofH - 0.3, w - 0.1, wall, 0, 0.7 + h, 0, Math.PI / 2);
    B.box(0.32, 0.32, w + 1.1, new THREE.Color(roof).multiplyScalar(0.7).getHex(), 0, 0.7 + h + roofH + 0.0, 0, 0, Math.PI / 2, Math.PI / 4);
    B.box(1.2, 2.0, 0.14, 0x5b3a22, 0, 0.7 + 1.0, d / 2 + 0.05);
    B.box(1.45, 0.16, 0.2, beam, 0, 0.7 + 2.05, d / 2 + 0.06);
    B.box(0.1, 0.1, 0.1, 0xe2b33b, 0.38, 0.7 + 1.0, d / 2 + 0.14);
    for (const sx of [-1, 1]) {
      G.box(0.85, 0.8, 0.08, 0xffd98a, sx * w * 0.3, 0.7 + h * 0.3 + 0.5, d / 2 + 0.03);
      B.box(1.05, 0.12, 0.18, beam, sx * w * 0.3, 0.7 + h * 0.3 + 0.05, d / 2 + 0.08);
      B.box(0.06, 0.8, 0.1, beam, sx * w * 0.3, 0.7 + h * 0.3 + 0.5, d / 2 + 0.07);
      G.box(0.08, 0.7, 0.75, 0xffd98a, sx * (w / 2 + 0.03), 0.7 + h * 0.3 + 0.5, 0);
      B.box(0.35, 0.8, 0.06, o.shutter ?? 0x2f6f8f, sx * (w * 0.3 + 0.62), 0.7 + h * 0.3 + 0.5, d / 2 + 0.08);
    }
    if (o.chimney !== false) B.box(0.7, 2.6, 0.7, stone, w * 0.28, 0.7 + h + 1.2, -d * 0.18);
    if (o.planter) for (let i = 0; i < 3; i++) B.ico(0.22, [0xff6b8b, 0xffd36b, 0xff8a3d][i], -w * 0.3 - 0.25 + i * 0.25, 0.7 + h * 0.3 + 0.05, d / 2 + 0.25);
    this.col.addBox(x, z, w / 2 + 0.2, d / 2 + 0.2, rot);
    return y;
  }
  barrel(B, x, z) { const y = this.heightAt(x, z); B.setBase(x, y, z, 0); B.cyl(0.42, 0.42, 1.0, 8, 0x8b5a2b, 0, 0.5, 0); B.cyl(0.45, 0.45, 0.08, 8, 0x4a4a4a, 0, 0.25, 0); B.cyl(0.45, 0.45, 0.08, 8, 0x4a4a4a, 0, 0.78, 0); this.col.addCircle(x, z, 0.5); }
  crate(B, x, z, s = 0.8, ry = 0) { const y = this.heightAt(x, z); B.setBase(x, y, z, ry); B.box(s, s, s, 0xb07a44, 0, s / 2, 0); B.box(s + 0.04, 0.1, s + 0.04, 0x7a5230, 0, s * 0.85, 0); B.box(s + 0.04, s * 0.95, 0.1, 0x7a5230, 0, s / 2, 0, 0, 0, 0.78); this.col.addBox(x, z, s / 2, s / 2, ry); }
  lamp(B, G, x, z) {
    const y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
    B.cyl(0.08, 0.12, 3.2, 6, 0x3b3b44, 0, 1.6, 0); B.box(0.7, 0.08, 0.08, 0x3b3b44, 0.3, 3.1, 0);
    B.cone(0.3, 0.25, 4, 0x3b3b44, 0.6, 3.05, 0, 0, Math.PI / 4, 0); G.box(0.24, 0.32, 0.24, 0xffc860, 0.6, 2.8, 0);
    this.col.addCircle(x, z, 0.25);
  }
  fence(B, x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1), rot = Math.atan2(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.round(len / 2.2));
    for (let i = 0; i <= n; i++) {
      const x = lerp(x1, x2, i / n), z = lerp(z1, z2, i / n), y = this.heightAt(x, z);
      B.setBase(x, y, z, rot); B.box(0.18, 1.3, 0.18, 0x7a5230, 0, 0.6, 0); B.cone(0.13, 0.2, 4, 0x7a5230, 0, 1.35, 0);
    }
    const ym = this.heightAt((x1 + x2) / 2, (z1 + z2) / 2);
    B.setBase((x1 + x2) / 2, ym, (z1 + z2) / 2, rot);
    B.box(0.08, 0.14, len, 0x9b6a3c, 0, 0.55, 0); B.box(0.08, 0.14, len, 0x9b6a3c, 0, 1.0, 0);
    this.col.addBox((x1 + x2) / 2, (z1 + z2) / 2, 0.12, len / 2, rot, ym + 1.4);
  }

  // ---------------- VILA ----------------
  buildVillage() {
    const B = new Batcher(), G = new Batcher();
    const cx = 0, cz = 25;
    const polar = (deg, r) => [cx + Math.sin(deg * Math.PI / 180) * r, cz + Math.cos(deg * Math.PI / 180) * r];
    const faceCenter = (x, z) => Math.atan2(cx - x, cz - z);
    // Praça de pedra
    const py = this.heightAt(cx, cz);
    B.setBase(cx, py, cz, 0);
    B.cyl(10, 10.3, 0.3, 10, 0xb8ad9c, 0, 0.0, 0);
    for (let i = 0; i < 26; i++) { const a = i * 2.39, r = 2 + (i % 8); B.box(0.9, 0.08, 0.9, i % 2 ? 0xa59a8a : 0xc9bfae, Math.sin(a) * r, 0.17, Math.cos(a) * r, 0, a, 0); }
    // Poço central
    B.cyl(1.4, 1.5, 1.0, 10, 0x8f8a80, 0, 0.6, 0); B.cyl(1.15, 1.15, 0.1, 10, 0x2f6f9f, 0, 1.05, 0);
    for (const s of [-1, 1]) B.box(0.18, 2.4, 0.18, 0x6b4426, s * 1.2, 1.6, 0);
    B.prism(3.2, 1.0, 1.4, 0xb5462e, 0, 2.75, 0, Math.PI / 2);
    B.box(2.6, 0.1, 0.1, 0x6b4426, 0, 2.5, 0); B.cyl(0.25, 0.2, 0.35, 6, 0x8b5a2b, 0.3, 2.0, 0);
    this.col.addCircle(cx, cz, 1.6);

    const houses = [
      [-150, 22, { roof: 0x2f6fa3, wall: 0xf1e3c6, planter: true }],
      [-118, 22, { roof: 0x3e8e5e, wall: 0xe9d4a8 }],
      [-70, 22, { roof: 0xd9822b, wall: 0xf3e6cf, shutter: 0x8a3a2a }],
      [140, 22, { roof: 0x7b4fa8, wall: 0xf1e3c6, planter: true }],
      [165, 22, { roof: 0xc0392b, wall: 0xeedcb8, w: 7, d: 5.5, h: 3.6 }],
    ];
    for (const [deg, r, o] of houses) { const [x, z] = polar(deg, r); this.house(B, G, x, z, faceCenter(x, z), o); }
    // Taverna (dois andares)
    { const [x, z] = polar(90, 23); const rot = faceCenter(x, z);
      const y = this.house(B, G, x, z, rot, { w: 9, d: 7, h: 5.6, roofH: 3.2, roof: 0x9c2f2f, wall: 0xf3e6cf, planter: true });
      B.setBase(x, y, z, rot); B.box(0.1, 0.1, 1.6, 0x3b3b44, 2.2, 3.4, 4.2); B.box(1.4, 0.9, 0.08, 0x8b5a2b, 2.2, 2.85, 5.0); B.cyl(0.25, 0.25, 0.1, 8, 0xe2b33b, 2.2, 2.85, 5.05, Math.PI / 2, 0, 0);
      this.tavernPos = [x, z];
    }
    // Ferraria / loja da Tessa
    { const [x, z] = polar(28, 21); const rot = faceCenter(x, z); const y = this.minH(x, z, 3);
      B.setBase(x, y, z, rot); G.setBase(x, y, z, rot);
      B.box(7, 0.4, 5, 0x9a958c, 0, 0.2, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.3, 3.4, 0.3, 0x6b4426, sx * 3.2, 2.0, sz * 2.2);
      B.prism(5.6, 1.8, 7.8, 0x5a6b7a, 0, 3.7, 0, Math.PI / 2);
      B.box(7, 2.4, 0.3, 0xd8c3a0, 0, 1.6, -2.3);
      B.box(1.8, 1.4, 1.6, 0x8f8a80, -2.2, 1.1, -1.2); G.box(1.0, 0.5, 0.1, 0xff7a2a, -2.2, 1.2, -0.39);
      B.box(0.6, 2.5, 0.6, 0x8f8a80, -2.2, 3.2, -1.2);
      B.box(0.5, 0.6, 0.4, 0x4a4a52, 0.8, 0.7, 0.6); B.box(0.9, 0.25, 0.35, 0x3b3b44, 0.8, 1.1, 0.6); B.cone(0.12, 0.4, 4, 0x3b3b44, 1.4, 1.1, 0.6, 0, 0, -Math.PI / 2);
      B.box(2.6, 0.9, 1.0, 0x8b5a2b, 2.0, 0.85, 1.5);
      for (let i = 0; i < 3; i++) { B.box(0.06, 0.9, 0.05, 0xc0c8d0, 1.2 + i * 0.8, 1.6, -2.05); B.box(0.25, 0.04, 0.06, 0xe2b33b, 1.2 + i * 0.8, 1.2, -2.05); }
      this.col.addBox(x, z, 3.5, 2.5, rot);
      this.shopPos = [x, z];
    }
    // Barracas de mercado
    const stalls = [[-12, 37, 0xd94141], [12, 13, 0x2f9fd0], [-14, 14, 0xe2b33b]];
    for (const [x, z, c] of stalls) {
      const rot = faceCenter(x, z), y = this.heightAt(x, z);
      B.setBase(x, y, z, rot);
      B.box(2.6, 0.9, 1.2, 0x8b5a2b, 0, 0.45, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.12, 2.4, 0.12, 0x6b4426, sx * 1.25, 1.2, sz * 0.55);
      B.box(3.0, 0.08, 1.8, c, 0, 2.45, 0.1, -0.2, 0, 0);
      for (let i = 0; i < 4; i++) B.box(0.37, 0.09, 1.82, 0xffffff, -1.12 + i * 0.75, 2.46, 0.1, -0.2, 0, 0);
      for (let i = 0; i < 5; i++) B.ico(0.16, [0xff5a4a, 0xffb347, 0x7ad35a, 0xffe066, 0xb05cff][i], -0.9 + i * 0.45, 1.02, 0.15);
      this.col.addBox(x, z, 1.35, 0.65, rot);
    }
    // Lampiões
    for (let i = 0; i < 6; i++) { const [x, z] = polar(i * 60 + 30, 11.5); this.lamp(B, G, x, z); }
    // Barris e caixas
    for (const [x, z] of [[-17, 30], [-18, 31.2], [17, 26], [18, 24.5], [6, 4], [-5, 46]]) this.barrel(B, x, z);
    for (const [x, z, s] of [[16, 17, 0.9], [17, 18.2, 0.7], [-19, 20, 0.9], [-6, 4.5, 0.8]]) this.crate(B, x, z, s, x * 0.3);
    // Quadro de avisos (Capitã Lyra)
    { const x = -9, z = 32.5, y = this.heightAt(x, z), rot = faceCenter(x, z);
      B.setBase(x, y, z, rot); for (const s of [-1, 1]) B.box(0.15, 2.4, 0.15, 0x6b4426, s * 1.0, 1.2, 0);
      B.box(2.3, 1.3, 0.1, 0x9b6a3c, 0, 1.6, 0); B.prism(0.6, 0.35, 2.6, 0x7a3a2a, 0, 2.3, 0, Math.PI / 2);
      for (let i = 0; i < 4; i++) B.box(0.4, 0.5, 0.02, 0xf4ecd8, -0.7 + i * 0.47, 1.6 + (i % 2) * 0.1, 0.07, 0, 0, (i - 1.5) * 0.08);
      this.col.addBox(x, z, 1.2, 0.2, rot);
    }
    // Cercas no perímetro, com aberturas nas estradas
    const gaps = [-169, -96, -45, 0, 59, 117];
    const R = 33;
    for (let a = -180; a < 180; a += 12) {
      const mid = a + 6;
      if (gaps.some((g) => Math.abs(((mid - g + 540) % 360) - 180) < 12)) continue;
      const [x1, z1] = polar(a, R), [x2, z2] = polar(a + 12, R);
      this.fence(B, x1, z1, x2, z2);
    }
    // Plantações
    for (const [fx, fz, crop] of [[40, 28, 0xe8c547], [-10, 62, 0x6fbf4a]]) {
      const y = this.heightAt(fx, fz);
      B.setBase(fx, y, fz, 0.3);
      B.box(11, 0.3, 8, 0x8a5a33, 0, 0.05, 0);
      for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
        if (crop === 0xe8c547) B.cone(0.22, 0.9, 4, crop, -4.4 + c * 1.1, 0.6, -3 + r * 1.5);
        else B.ico(0.3, crop, -4.4 + c * 1.1, 0.4, -3 + r * 1.5, 1, 0.7, 1);
      }
      // espantalho
      B.box(0.1, 2.2, 0.1, 0x6b4426, 5.8, 1.1, 0); B.box(1.6, 0.1, 0.1, 0x6b4426, 5.8, 1.7, 0); B.box(0.6, 0.7, 0.3, 0x8a3a2a, 5.8, 1.6, 0); B.ico(0.25, 0xe8c547, 5.8, 2.25, 0); B.cone(0.4, 0.4, 6, 0x6b4426, 5.8, 2.5, 0);
    }
    // Torre de vigia na estrada do píer
    { const x = 7, z = 60, y = this.heightAt(x, z);
      B.setBase(x, y, z, 0.2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.3, 6, 0.3, 0x6b4426, sx * 1.1, 3, sz * 1.1);
      B.box(3.0, 0.25, 3.0, 0x8b5a2b, 0, 5.2, 0); B.box(3.0, 0.8, 0.1, 0x8b5a2b, 0, 5.7, 1.45); B.box(3.0, 0.8, 0.1, 0x8b5a2b, 0, 5.7, -1.45);
      B.cone(2.4, 1.8, 4, 0xc0392b, 0, 7.2, 0, 0, Math.PI / 4, 0); B.box(0.06, 1.4, 0.06, 0x3b3b44, 0, 8.6, 0); B.box(0.8, 0.5, 0.03, 0xe2b33b, 0.42, 9.0, 0);
      this.col.addBox(x, z, 1.4, 1.4, 0.2);
    }
    this.villageMesh = B.build(); this.scene.add(this.villageMesh);
    this.villageGlow = G.build(new THREE.MeshBasicMaterial({ vertexColors: true }), { cast: false, receive: false }); this.scene.add(this.villageGlow);

    // Moinho com pás animadas
    { const x = -34, z = 2, y = this.minH(x, z, 2.5);
      const M = new Batcher(); M.setBase(x, y, z, 0.6);
      M.cyl(1.8, 2.8, 8, 8, 0xeee3cf, 0, 4, 0); M.cyl(2.9, 2.9, 0.8, 8, 0x9a958c, 0, 0.3, 0);
      M.cone(2.4, 2.6, 8, 0x9c2f2f, 0, 9.3, 0); M.box(1.0, 1.7, 0.2, 0x5b3a22, 0, 0.9, 2.55, -0.3, 0, 0);
      M.box(0.6, 0.6, 0.1, 0x2b3a4a, 0, 5, 2.1, -0.15, 0, 0);
      this.scene.add(M.build());
      const blades = new Batcher();
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; blades.geo(new THREE.BoxGeometry(0.25, 5.2, 0.08), 0x7a5230, Math.sin(a) * 2.6, Math.cos(a) * 2.6, 0, 0, 0, -a); blades.geo(new THREE.BoxGeometry(1.1, 4.0, 0.04), 0xf4ecd8, Math.sin(a) * 2.9 + Math.cos(a) * 0.5, Math.cos(a) * 2.9 - Math.sin(a) * 0.5, 0.05, 0, 0, -a); }
      blades.cyl(0.35, 0.35, 0.6, 8, 0x5b3a22, 0, 0, 0, Math.PI / 2, 0, 0);
      const bm = blades.build(); const pivot = new THREE.Group();
      pivot.position.set(x + Math.sin(0.6) * 3.0, y + 7.6, z + Math.cos(0.6) * 3.0); pivot.rotation.y = 0.6; pivot.add(bm);
      this.scene.add(pivot); this.animated.push((dt) => { bm.rotation.z += dt * 0.6; });
      this.col.addCircle(x, z, 2.9);
    }
    // Árvores decorativas na vila
    this.villageTrees = [[-24, 10], [22, 42], [-22, 40], [24, 4]];
  }

  // ---------------- MARCOS: RUÍNAS, CAVERNA, FAROL, PÍER, SEGREDOS ----------------
  buildLandmarks() {
    const B = new Batcher(), G = new Batcher();
    const stone = 0xb3ab9c, stone2 = 0x958d80, moss = 0x6a9a4a;
    // Ruínas de Velmor
    { const rx = 95, rz = 82, y = this.heightAt(rx, rz);
      B.setBase(rx, y, rz, 0.2);
      B.box(16, 0.6, 12, stone2, 0, 0.05, 0);
      B.box(8, 0.5, 6, stone, 0, 0.55, -1);
      B.box(1.6, 1.0, 1.2, 0x8a8478, 0, 1.3, -2.5);
      G.setBase(rx, y, rz, 0.2); G.box(0.5, 0.08, 0.5, 0xffe9a8, 0, 1.85, -2.5);
      const walls = [[-8, -6, 0, 7, 3.4], [8, -6, 0, 5, 2.2], [-8, 3, Math.PI / 2, 6, 2.6], [8.5, 4, Math.PI / 2, 4, 1.6], [-2, 7, 0, 3, 1.2]];
      for (const [x, z, r, len, h] of walls) {
        B.box(len, h, 0.9, stone, x, h / 2 + 0.2, z, 0, r, 0);
        for (let i = 0; i < len; i += 1.2) B.box(1.0, 0.5 + ((i * 7) % 3) * 0.3, 0.95, stone2, x + Math.cos(r) * (i - len / 2 + 0.5), h + 0.3, z - Math.sin(r) * (i - len / 2 + 0.5), 0, r, 0);
        B.box(len * 0.6, 0.15, 0.95, moss, x, h + 0.25, z, 0, r, 0);
        const c = Math.cos(0.2), s = Math.sin(0.2);
        this.col.addBox(rx + x * c + z * s, rz - x * s + z * c, len / 2, 0.5, r + 0.2);
      }
      const cols = [[-5, -3, 5.5], [5, -3, 3.2], [-5, 3, 2.0], [5, 3, 6.0]];
      for (const [x, z, h] of cols) {
        B.cyl(0.6, 0.7, h, 8, stone, x, h / 2 + 0.3, z); B.box(1.6, 0.4, 1.6, stone2, x, 0.4, z);
        if (h > 5) B.box(1.7, 0.45, 1.7, stone2, x, h + 0.5, z);
        const c = Math.cos(0.2), s = Math.sin(0.2);
        this.col.addCircle(rx + x * c + z * s, rz - x * s + z * c, 0.8);
      }
      B.cyl(0.6, 0.6, 4, 8, stone, 2, 0.8, 6, 0, 0.4, Math.PI / 2);
      B.cyl(0.6, 0.6, 2.6, 8, stone, -9, 0.7, -1, Math.PI / 2, 0.3, Math.PI / 2);
      // Arco
      B.box(1, 4, 1, stone, -1.8, 2.2, 5.5); B.box(1, 4, 1, stone, 1.8, 2.2, 5.5); B.box(4.8, 0.9, 1.1, stone2, 0, 4.6, 5.5);
      // Estátua quebrada
      B.box(1.4, 0.8, 1.4, stone2, 0, 1.3, -5); B.cyl(0.4, 0.5, 1.8, 6, stone, 0, 2.6, -5); B.ico(0.45, stone, 0.6, 0.9, -3.6);
      this.ruinsCenter = [rx, rz];
    }
    // Farol abandonado (construção abandonada)
    { const x = -100, z = 98, y = this.minH(x, z, 4);
      B.setBase(x, y, z, 0.8);
      B.cyl(3.2, 3.6, 1.2, 10, 0x9a958c, 0, 0.3, 0);
      for (let i = 0; i < 5; i++) B.cyl(2.4 - i * 0.22, 2.6 - i * 0.22, 2.4, 10, i % 2 ? 0xc0392b : 0xf4ecd8, 0, 1.6 + i * 2.4, 0);
      B.cyl(1.6, 1.6, 0.4, 10, 0x3b3b44, 0, 13.4, 0);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; B.box(0.15, 1.6, 0.15, 0x3b3b44, Math.sin(a) * 1.4, 14.3, Math.cos(a) * 1.4); }
      B.cone(1.9, 1.3, 10, 0x7a2a2a, 0.5, 15.6, 0, 0.35, 0, 0.2);
      B.box(1.2, 2.0, 0.2, 0x3b2a1e, 0, 1.6, 2.35);
      // cabana em ruínas
      B.box(4, 1.6, 0.4, 0x9a958c, 5, 1.0, 2); B.box(0.4, 2.2, 3.5, 0x9a958c, 7, 1.3, 0.5); B.box(2.5, 1.0, 0.4, 0x9a958c, 5.8, 0.7, -1.2);
      B.box(0.25, 0.25, 4.5, 0x5b3a22, 5.2, 1.9, 0.4, 0.3, 0, 0.2);
      this.col.addCircle(x, z, 3.0);
      const c = Math.cos(0.8), s = Math.sin(0.8);
      this.col.addBox(x + 5 * c + 2 * s, z - 5 * s + 2 * c, 2, 0.3, 0.8); this.col.addBox(x + 7 * c + 0.5 * s, z - 7 * s + 0.5 * c, 0.3, 1.8, 0.8);
    }
    // Píer + barco na Praia das Conchas
    { let zs = 100; while (zs < 200 && this.heightAt(6, zs) > -0.4) zs += 1;
      const x = 6, z0 = zs - 6, len = 18, top = 1.1;
      B.setBase(x, 0, z0 + len / 2, 0);
      B.box(3, 0.25, len, 0xa77748, 0, top - 0.12, 0);
      for (let i = 0; i < 9; i++) B.box(3.1, 0.06, 0.12, 0x7a5230, 0, top + 0.02, -len / 2 + i * 2.2);
      for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) B.cyl(0.15, 0.18, 4, 6, 0x6b4426, s * 1.4, top - 1.8, -len / 2 + i * (len / 4));
      this.col.addPlatform(x, z0 + len / 2, 1.5, len / 2, 0, top);
      // barco
      const bx = x + 4, bz = z0 + len - 3;
      B.setBase(bx, 0, bz, 0.15);
      B.box(1.8, 0.7, 5, 0x8b5a2b, 0, 0.25, 0); B.prism(1.8, 1.2, 0.7, 0x8b5a2b, 0, -0.1, 2.85, 0);
      B.box(1.4, 0.1, 4.2, 0xa77748, 0, 0.55, 0); B.cyl(0.08, 0.08, 4.5, 5, 0x6b4426, 0, 2.6, 0);
      B.box(0.05, 2.8, 2.0, 0xf4ecd8, 0, 2.9, -0.9);
      this.boatAnchor = [bx, bz];
      this.dockPos = [x, z0 + len / 2];
      this.col.addBox(bx, bz, 1.0, 2.8, 0.15, 1.5);
    }
    // Caverna Cristalina — anel de rochas + domo (o teto some quando o jogador está dentro)
    { const cx = -40, cz = -92, cy = this.heightAt(cx, cz), R = 13;
      this.cave = { x: cx, z: cz, y: cy, r: R - 1.2 };
      const rockB = new Batcher();
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        if (Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.45) continue; // abertura ao sul (+z)
        const s = 3.2 + ((i * 37) % 10) * 0.12;
        const x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R;
        rockB.setBase(x, cy, z, a);
        rockB.dodeca(s, i % 2 ? 0x7d7a76 : 0x6e6a66, 0, s * 0.7, 0, 1, 1.5, 0.9, i);
        this.col.addCircle(x, z, s * 0.85);
      }
      // entrada em arco
      rockB.setBase(cx, cy, cz + R, 0);
      rockB.dodeca(2.2, 0x77736e, -3.9, 2.2, 0.5, 1, 1.7, 1); rockB.dodeca(2.2, 0x77736e, 3.9, 2.2, 0.5, 1, 1.7, 1);
      rockB.box(9, 1.6, 3.2, 0x6e6a66, 0, 6.2, 0.3, 0, 0, 0.05);
      this.col.addCircle(cx - 3.9, cz + R + 0.5, 1.7); this.col.addCircle(cx + 3.9, cz + R + 0.5, 1.7);
      this.scene.add(rockB.build());
      const roof = new Batcher(); roof.setBase(cx, cy, cz, 0);
      roof.geo(new THREE.SphereGeometry(R + 2.5, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x858179, 0, 4.6, 0, 0, 0, 0, 1, 0.5, 1);
      this.caveRoof = roof.build(); this.scene.add(this.caveRoof);
      // chão escuro e cristais brilhantes
      B.setBase(cx, cy, cz, 0); B.cyl(R - 0.5, R - 0.5, 0.2, 12, 0x4a4650, 0, 0.05, 0);
      G.setBase(cx, cy, cz, 0);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.3, r = 6 + (i % 5) * 1.2, h = 1 + (i % 4) * 0.6;
        G.geo(new THREE.OctahedronGeometry(0.5, 0), i % 3 ? 0x6fe3ff : 0xc78bff, Math.sin(a) * r, h * 0.5, Math.cos(a) * r, 0.3, a, 0.2, 0.7, h * 1.4, 0.7);
      }
      this.caveLight = new THREE.PointLight(0x7fd8ff, 0, 30, 1.5);
      this.caveLight.position.set(cx, cy + 5, cz); this.scene.add(this.caveLight);
      this.cave.roof = this.caveRoof; this.cave.light = this.caveLight;
    }
    // Santuário do Pico do Vigia
    { let best = -Infinity, bx = 0, bz = -112;
      for (let x = -30; x <= 30; x += 2) for (let z = -140; z <= -90; z += 2) { const h = this.heightAt(x, z); if (h > best) { best = h; bx = x; bz = z; } }
      LOCATIONS.pico.x = bx; LOCATIONS.pico.z = bz;
      this.peak = [bx, bz];
      const y = this.minH(bx, bz, 2.5);
      B.setBase(bx, y, bz, 0);
      B.cyl(2.4, 2.8, 0.8, 8, stone, 0, 0.2, 0);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; B.box(0.5, 3.0, 0.5, stone2, Math.sin(a) * 2, 1.6, Math.cos(a) * 2); }
      B.cyl(0.1, 0.1, 5, 5, 0x6b4426, 2.4, 2.5, -1); B.box(0.05, 1.4, 1.4, 0xd94141, 2.4, 4.2, -0.3);
      G.setBase(bx, y, bz, 0); G.geo(new THREE.OctahedronGeometry(0.6, 0), 0xffe08a, 0, 1.8, 0, 0, 0, 0, 1, 1.6, 1);
    }
    // Clareira das Fadas — anel de cogumelos e pedras rúnicas
    { const cx = -118, cz = -24, y = this.heightAt(cx, cz);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const x = cx + Math.sin(a) * 6.5, z = cz + Math.cos(a) * 6.5;
        B.setBase(x, this.heightAt(x, z), z, a); B.box(0.9, 2.4, 0.6, 0x9a958c, 0, 1.0, 0, 0.05, 0, 0.05);
        G.setBase(x, this.heightAt(x, z), z, a); G.box(0.3, 0.5, 0.05, 0x9bffd8, 0, 1.4, 0.31);
        this.col.addCircle(x, z, 0.6); }
      this.fairyPos = [cx, cz, y];
    }
    // Ilhota Esquecida
    { const x = 178, z = 168, y = this.heightAt(x, z);
      B.setBase(x, y, z, 0);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; B.dodeca(0.7, 0x9a958c, Math.sin(a) * 4, 0.4, Math.cos(a) * 4, 1, 1.4, 1, a); }
    }
    this.landmarkMesh = B.build(); this.scene.add(this.landmarkMesh);
    this.landmarkGlow = G.build(new THREE.MeshBasicMaterial({ vertexColors: true }), { cast: false, receive: false }); this.scene.add(this.landmarkGlow);
  }

  // ---------------- VEGETAÇÃO INSTANCIADA ----------------
  buildVegetation() { for (const _ of this.buildVegetationGen()); }
  *buildVegetationGen() {
    const rng = this.rng;
    const vegMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const wind = this.windUniform;
    vegMat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = wind;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
        float sway = max(position.y - 1.2, 0.0);
        transformed.x += sin(uTime * 1.6 + instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.2) * sway * 0.035;
        transformed.z += cos(uTime * 1.3 + instanceMatrix[3].x * 0.2) * sway * 0.02;
        #endif`);
    };
    this.vegMat = vegMat;
    const types = this.vegTypes ? this.vegTypes() : {
      pine: { geo: pineGeo(), n: 0, max: 520, col: 0.55 },
      pine2: { geo: pineGeo(0x3d8f5a), n: 0, max: 300, col: 0.55 },
      round: { geo: roundTreeGeo(), n: 0, max: 260, col: 0.6 },
      autumn: { geo: roundTreeGeo(0xe0912f), n: 0, max: 90, col: 0.6 },
      palm: { geo: palmGeo(), n: 0, max: 70, col: 0.4 },
      bush: { geo: bushGeo(), n: 0, max: 380, col: 0 },
      rock: { geo: rockGeo(), n: 0, max: 260, col: 1 },
      grass: { geo: grassGeo(), n: 0, max: 3000, col: 0 },
      fl1: { geo: flowerGeo(0xff5d73), n: 0, max: 500, col: 0 },
      fl2: { geo: flowerGeo(0xffe14d), n: 0, max: 500, col: 0 },
      fl3: { geo: flowerGeo(0xf4f4ff), n: 0, max: 400, col: 0 },
      mush: { geo: mushroomGeo(), n: 0, max: 60, col: 0 },
    };
    for (const t of Object.values(types)) t.list = [];
    const blocked = this.vegBlocked ? (x, z, pad = 0) => this.vegBlocked(x, z, pad) : (x, z, pad = 0) => {
      if (Math.hypot(x, z - 25) < 36 + pad) return true;
      if (Math.hypot(x - 95, z - 82) < 17 + pad) return true;
      if (Math.hypot(x + 40, z + 92) < 19 + pad) return true;
      if (Math.hypot(x + 100, z - 98) < 10 + pad) return true;
      if (Math.hypot(x + 118, z + 24) < 8 + pad) return true;
      if (Math.hypot(x + 34, z - 2) < 5 + pad) return true;
      if (Math.abs(x - 6) < 4 && z > 120) return true;
      if (this.isPath(x, z) < 3 + pad) return true;
      return false;
    };
    const place = (type, x, z, s, colR) => {
      const t = types[type]; if (t.list.length >= t.max) return false;
      const y = this.heightAt(x, z);
      t.list.push([x, y - 0.1, z, rng() * Math.PI * 2, s]);
      if (t.col && colR !== false) this.col.addCircle(x, z, t.col * s * (type === 'rock' ? 0.9 : 1), y + (type === 'rock' ? s * 0.6 : 99));
      return true;
    };
    for (let i = 0, NV = Math.round(26000 * Math.min(2.2, (this.SIZE / SIZE) ** 2)); i < NV; i++) {
      if ((i & 255) === 255) yield;
      const x = (rng() - 0.5) * this.SIZE * 0.95, z = (rng() - 0.5) * this.SIZE * 0.95;
      const h = this.heightAt(x, z);
      if (h < 0.3) continue;
      const slopeH = Math.abs(this.heightAt(x + 1.5, z) - h) + Math.abs(this.heightAt(x, z + 1.5) - h);
      if (this.vegRule) { this.vegRule(place, blocked, x, z, h, slopeH, rng); continue; }
      const forest = 1 - smoothstep(30, 72, Math.hypot(x + 95, z - 10));
      const nf = this.noise.fbm(x * 0.03, z * 0.03, 2);
      const r = rng();
      if (h < 2.0) { // praia
        if (!blocked(x, z, 1) && r < 0.06) place('palm', x, z, 0.8 + rng() * 0.4);
        continue;
      }
      if (h > 24 || slopeH > 2.4) { // montanha
        if (r < 0.1) place('rock', x, z, 0.8 + rng() * 1.6);
        else if (r < 0.18 && h < 36 && !blocked(x, z)) place('pine2', x, z, 0.7 + rng() * 0.5);
        continue;
      }
      if (blocked(x, z)) { if (!blocked(x, z, -6) && r < 0.08 && Math.hypot(x, z - 25) > 34) place('grass', x, z, 0.8 + rng() * 0.6); continue; }
      if (forest > 0.15 && r < forest * 0.32 + nf * 0.1) { place(rng() < 0.65 ? 'pine' : 'pine2', x, z, 0.9 + rng() * 0.7); continue; }
      if (r < 0.022 + Math.max(0, nf) * 0.04) { place(nf > 0.15 && rng() < 0.35 ? 'autumn' : 'round', x, z, 0.8 + rng() * 0.6); continue; }
      if (r < 0.06) { place('bush', x, z, 0.7 + rng() * 0.6); continue; }
      if (r < 0.075) { place('rock', x, z, 0.4 + rng() * 0.8); continue; }
      if (r < 0.32) { place('grass', x, z, 0.8 + rng() * 0.7); continue; }
      if (r < 0.36) { place(['fl1', 'fl2', 'fl3'][Math.floor(rng() * 3)], x, z, 0.8 + rng() * 0.6); continue; }
    }
    if (this.vegExtras) this.vegExtras(place);
    else {
      for (const [x, z] of this.villageTrees) place('round', x, z, 1.1);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; place('mush', -118 + Math.sin(a) * 4, -24 + Math.cos(a) * 4, 0.9 + (i % 3) * 0.3); }
      for (let i = 0; i < 5; i++) place('palm', 178 + Math.sin(i * 1.3) * 7, 168 + Math.cos(i * 1.3) * 7, 1);
    }
    const dummy = new THREE.Object3D(), tint = new THREE.Color();
    this.instanced = {};
    for (const [k, t] of Object.entries(types)) {
      if (!t.list.length) continue;
      const im = new THREE.InstancedMesh(t.geo, vegMat, t.list.length);
      t.list.forEach(([x, y, z, ry, s], i) => {
        dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        tint.setHSL(0, 0, 0.88 + rng() * 0.24); im.setColorAt(i, tint);
      });
      im.castShadow = !t.decor && !['grass', 'fl1', 'fl2', 'fl3'].includes(k); im.receiveShadow = true;
      im.userData.full = t.list.length; im.userData.decor = t.decor || ['grass', 'fl1', 'fl2', 'fl3', 'bush'].includes(k);
      this.scene.add(im); this.instanced[k] = im;
      yield;
    }
    // Vagalumes / partículas ambientes (clareira, pântano, brasas…)
    const ff = this.fireflySpot || [this.fairyPos[0], this.fairyPos[1], this.fairyPos[2], 14, 0xc8ffb0];
    const fp = new Float32Array(60 * 3);
    for (let i = 0; i < 60; i++) { fp[i * 3] = ff[0] + (rng() - 0.5) * ff[3]; fp[i * 3 + 1] = ff[2] + 0.5 + rng() * 3; fp[i * 3 + 2] = ff[1] + (rng() - 0.5) * ff[3]; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    this.fireflies = new THREE.Points(fg, new THREE.PointsMaterial({ color: ff[4], size: 0.35, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.scene.add(this.fireflies);
    this.fireflyBase = fp.slice();
    // Gaivotas
    this.birds = [];
    const bg = mergeColored([[new THREE.BoxGeometry(0.9, 0.05, 0.25), 0xffffff, makeMatrix(-0.45, 0, 0, 0, 0, 0.3)], [new THREE.BoxGeometry(0.9, 0.05, 0.25), 0xffffff, makeMatrix(0.45, 0, 0, 0, 0, -0.3)], [new THREE.BoxGeometry(0.15, 0.15, 0.5), 0xdddddd, makeMatrix(0, 0, 0)]]);
    const bc = this.birdCenter || [0, 150];
    for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(bg, this.birdMat || vcMat); b.userData = { cx: bc[0] + rng() * 200 - 100, cz: bc[1] - 30 + rng() * 60, r: 15 + rng() * 25, sp: 0.2 + rng() * 0.3, ph: rng() * 6, h: 18 + rng() * 10 }; this.scene.add(b); this.birds.push(b); }
  }
  setDensity(f) {
    for (const im of Object.values(this.instanced || {})) if (im.userData.decor) im.count = Math.floor(im.userData.full * f);
  }

  // ---------------- INTERAGÍVEIS: BAÚS, RECURSOS, SEGREDOS ----------------
  addInteractable(o) { this.interactables.push(o); return o; }

  buildInteractables() {
    for (const c of this.chestDefs()) this.addChest(c);
    for (const [type, x, z] of this.nodeList()) this.addNode(type, x, z);
    for (const [kind, x, z, rot] of this.stationList()) this.addStation(kind, x, z, rot);
    for (const [x, z] of this.fishingList()) this.addNode('pesca', x, z);
    this.buildSpecials();
    this.buildLore();
  }
  // Descobertas 3.0: inscrições, diários, estátuas e relíquias (brilho azul). O servidor valida a
  // distância e registra no diário; nada é concedido só pelo cliente.
  buildLore() {
    if (this.isDungeon) return;
    this.loreMeshes = {};
    const isl = this.id;
    for (const [id, L] of Object.entries(LORE)) {
      if (L.island !== isl) continue;
      const y = this.groundHeight(L.x, L.z);
      const grp = new THREE.Group(); grp.position.set(L.x, y, L.z);
      const S = new Batcher(); S.setBase(0, 0, 0, 0);
      if (L.kind === 'estatua') { S.box(0.9, 0.4, 0.9, 0x8a8f96, 0, 0.2, 0); S.cyl(0.25, 0.3, 1.4, 6, 0xb0b4ba, 0, 1.1, 0); S.ico(0.3, 0xb0b4ba, 0, 2.0, 0); }
      else if (L.kind === 'inscricao' || L.kind === 'mapa') { S.box(1.0, 1.3, 0.25, 0x77736e, 0, 0.65, 0); S.box(0.7, 0.8, 0.05, 0x5a6a7a, 0, 0.75, 0.14); }
      else if (L.kind === 'diario') { S.box(0.8, 0.5, 0.5, 0x6b4426, 0, 0.25, 0); S.box(0.5, 0.08, 0.35, 0xe8dcc0, 0, 0.54, 0); }
      else { S.box(0.6, 0.6, 0.6, 0x5a5a62, 0, 0.3, 0); S.ico(0.22, 0xffd87a, 0, 0.8, 0); }
      grp.add(S.build());
      const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0x7ad8ff }));
      glow.position.y = 2.6; grp.add(glow);
      this.scene.add(grp); this.col.addCircle(L.x, L.z, 0.6);
      this.loreMeshes[id] = glow;
      const known = () => (this.game.x3?.lore || []).includes(id);
      this.animated.push(() => { glow.visible = !known(); glow.rotation.y = this.time * 2; glow.position.y = 2.6 + Math.sin(this.time * 2 + L.x) * 0.15; });
      let busy = false;
      this.addInteractable({ kind: 'lore', pos: new THREE.Vector3(L.x, y + 1, L.z), radius: 3.2,
        label: () => known() ? `Reler: ${L.title}` : `Examinar: ${L.title}`, enabled: () => !busy,
        interact: async () => {
          if (known()) { this.game.ui.showLore ? this.game.ui.showLore(id) : this.game.ui.toast(L.title + ': ' + L.text); return; }
          busy = true;
          try { const r = await this.game.eco.run('lore', { id }, { key: 'lore:' + id }); if (r?.ok) this.game.ui.showLore ? this.game.ui.showLore(id) : this.game.ui.toast(L.title + ': ' + L.text, 'gold'); }
          finally { busy = false; }
        } });
    }
  }
  // ---- Ilha do Alvorecer (conteúdo original, inalterado) ----
  chestDefs() {
    return [
      { id: 'ch_floresta', x: -108, z: 22, loot: [['pocao_vida', 2], ['madeira', 3]], gold: 30 },
      { id: 'ch_praia', x: -10, z: 132, loot: [['pocao_energia', 2], ['anel_cobre', 1]], gold: 25 },
      { id: 'ch_farol', x: -97, z: 95, loot: [['machado_guerra', 1]], gold: 60 },
      { id: 'ch_ruinas', x: 101, z: 77, loot: [['coroa_ossos', 1], ['pocao_vida_g', 1]], gold: 80 },
      { id: 'ch_caverna', x: -40, z: -99, rich: true, loot: [['cajado_cristal', 1], ['cristal', 2]], gold: 90 },
      { id: 'ch_pico', x: this.peak[0] + 1.5, z: this.peak[1] + 1.6, rich: true, loot: [['anel_lunar', 1], ['pocao_vida_g', 2]], gold: 120 },
      { id: 'ch_ilhota', x: 178, z: 168, rich: true, loot: [['manto_arcano', 1]], gold: 200 },
      { id: 'ch_lago', x: 62, z: -32, loot: [['erva_lunar', 2], ['pocao_vida', 1]], gold: 20 },
    ];
  }
  nodeList() {
    const rng = this.rng, nodes = [];
    const tryPos = (cx, cz, r, cond) => { for (let k = 0; k < 40; k++) { const x = cx + (rng() - 0.5) * r * 2, z = cz + (rng() - 0.5) * r * 2; const h = this.heightAt(x, z); if (cond(h, x, z)) return [x, z]; } return null; };
    this.tryPos = tryPos;
    for (let i = 0; i < 9; i++) { const p = tryPos(85, -20, 36, (h) => h > 0.8 && h < 4); if (p) nodes.push(['herb', ...p]); }
    for (let i = 0; i < 6; i++) { const p = tryPos(-95, 10, 40, (h, x, z) => h > 2 && this.isPath(x, z) > 3); if (p) nodes.push(['herb', ...p]); }
    for (let i = 0; i < 10; i++) { const p = tryPos(-90, 10, 45, (h, x, z) => h > 2 && h < 20 && this.isPath(x, z) > 2.5); if (p) nodes.push(['wood', ...p]); }
    for (let i = 0; i < 10; i++) { const p = tryPos(0, -75, 60, (h, x, z) => h > 10 && h < 30 && Math.hypot(x + 40, z + 92) > 18); if (p) nodes.push(['ore', ...p]); }
    for (let i = 0; i < 4; i++) { const a = 0.8 + i * 1.4; nodes.push(['crystal', -40 + Math.sin(a) * 7, -92 + Math.cos(a) * 7]); }
    return nodes;
  }
  // Estações de produção da Vila Alvorada (profissões) e pontos de pesca.
  stationList() { return [['bigorna', 13.5, 13.5, 0.9], ['alambique', -15, 28.5, -1.2], ['bancada', -20.5, 17, 1.2], ['fogueira', 6, 43, 0]]; }
  fishingList() { return [[66, -24], [100, -8], [9, 118]]; }
  buildSpecials() {
    const game = this.game;
    // Pedra das Fadas (segredo): +2 pontos de atributo, uma vez
    { const [x, z, y] = this.fairyPos;
      const fm = new THREE.Mesh(mergeColored([[new THREE.OctahedronGeometry(0.7, 0), 0x9bffd8, makeMatrix(0, 0, 0, 0, 0, 0, 1, 1.5, 1)]]), new THREE.MeshBasicMaterial({ vertexColors: true }));
      fm.position.set(x, y + 1.6, z); this.scene.add(fm);
      this.animated.push((dt) => { fm.rotation.y += dt; fm.position.y = y + 1.6 + Math.sin(this.time * 2) * 0.2; fm.visible = !game.x3?.shrines?.includes('fairy'); });
      this.addInteractable({ kind: 'secret', pos: new THREE.Vector3(x, y + 1, z), radius: 2.6, label: () => 'Tocar o Cristal das Fadas', enabled: () => !game.x3?.shrines?.includes('fairy'), marker: true,
        interact: async () => { const r = await game.eco.run('shrine', { id: 'fairy' }, { key: 'shrine' }); if (r.ok) game.effects.burst(fm.position.clone(), 0x9bffd8, 40, 6); } });
    }
    // Medalhão (apenas com a missão ativa)
    { const [rx, rz] = this.ruinsCenter; const c = Math.cos(0.2), s = Math.sin(0.2);
      const x = rx + 0 * c + -2.5 * s, z = rz - 0 * s + -2.5 * c, y = this.heightAt(rx, rz) + 1.85;
      this.addQuestObject('medalhao', 'q_medalhao', x, z, y, 'Pegar o Medalhão', 0xffd36b);
    }
    this.addSigns([[-28, 21, 'Floresta Sussurrante ←'], [26, 44, 'Ruínas de Velmor →'], [-6, -2, 'Caverna Cristalina ↑'], [3, 78, 'Praia das Conchas ↓'], [22, 13, 'Lago Espelhado →'], [-30, 52, 'Farol Abandonado ↙'], [10, 112, 'Porto: Ivo (viagens) ↓']]);
  }

  // ---- Construtores genéricos (usados por todas as ilhas) ----
  addChest(c) {
    const game = this.game;
    const m = buildChest(c.rich);
    const y = c.y ?? this.getHeight(c.x, c.z);
    m.position.set(c.x, y, c.z); m.rotation.y = c.rot ?? 0.5;
    this.scene.add(m);
    this.col.addBox(c.x, c.z, 0.55, 0.4, m.rotation.y, y + 0.8);
    const isOpen = () => (c.perRun ? this.runOpened?.has(c.id) : game.state.opened.includes(c.id));
    const it = this.addInteractable({
      id: c.id, kind: 'chest', pos: new THREE.Vector3(c.x, y + 0.5, c.z), radius: 2.4, mesh: m, perRun: c.perRun,
      label: () => (c.afterBoss && !this.bossDefeated ? 'Baú selado (derrote o chefe)' : 'Abrir baú'), marker: true,
      enabled: () => !isOpen(),
      interact: () => {
        if (c.afterBoss && !this.bossDefeated) { game.ui.toast('Uma força mantém o baú selado.', 'red'); return; }
        // abertura confirmada pela operação 'chest' (servidor quando online): o conteúdo vem de lá
        game.eco.run('chest', { id: c.id }, { key: 'chest:' + c.id });
      },
    });
    if (isOpen()) m.userData.lid.rotation.x = -1.9;
    it.chest = m;
    (this.chestMeshes ||= {})[c.id] = { m, c };
    return it;
  }
  // Chamado quando o resultado 'chest' chega (confirmado)
  onChestOpened(id, rich) {
    const e = this.chestMeshes?.[id]; if (!e) return;
    if (e.c.perRun) (this.runOpened ||= new Set()).add(id);
    this.openChest(e.m);
    this.game.effects.burst(e.m.position.clone().add(new THREE.Vector3(0, 1, 0)), 0xffd36b, 26, 5);
    this.game.ui.toast(rich ? 'Baú raro aberto!' : 'Baú aberto', 'gold');
  }
  nodeGeo(type) {
    const def = NODES[type];
    const herb = (leaf, flower) => mergeColored([[new THREE.ConeGeometry(0.35, 0.5, 5), leaf, makeMatrix(0, 0.25, 0)], [new THREE.IcosahedronGeometry(0.17, 0), flower, makeMatrix(0.12, 0.6, 0)], [new THREE.IcosahedronGeometry(0.15, 0), flower, makeMatrix(-0.15, 0.55, 0.1)], [new THREE.IcosahedronGeometry(0.14, 0), flower, makeMatrix(0, 0.65, -0.15)]]);
    const log = (bark, ring) => mergeColored([[new THREE.CylinderGeometry(0.4, 0.4, 2.4, 7), bark, makeMatrix(0, 0.4, 0, 0, 0, Math.PI / 2)], [new THREE.CylinderGeometry(0.42, 0.42, 0.05, 7), ring, makeMatrix(1.2, 0.4, 0, 0, 0, Math.PI / 2)], [new THREE.CylinderGeometry(0.5, 0.6, 0.7, 7), bark, makeMatrix(-0.4, 0.35, 1.2)], [new THREE.CylinderGeometry(0.5, 0.5, 0.05, 7), ring, makeMatrix(-0.4, 0.71, 1.2)]]);
    const ore = (rock, g1, g2) => mergeColored([[new THREE.DodecahedronGeometry(0.9, 0), rock, makeMatrix(0, 0.5, 0, 0, 0, 0, 1, 0.8, 1)], [new THREE.OctahedronGeometry(0.25, 0), g1, makeMatrix(0.5, 0.8, 0.3)], [new THREE.OctahedronGeometry(0.2, 0), g2, makeMatrix(-0.4, 0.9, 0.4)], [new THREE.OctahedronGeometry(0.22, 0), g1, makeMatrix(0.1, 1.1, -0.4)]]);
    switch (type) {
      case 'herb': return [herb(0x3f8f3a, 0x9be7ff), true];
      case 'cogumelo': return [mergeColored([[new THREE.CylinderGeometry(0.08, 0.1, 0.4, 5), 0xeee0cc, makeMatrix(0, 0.2, 0)], [new THREE.ConeGeometry(0.32, 0.25, 6), 0xb57ad9, makeMatrix(0, 0.45, 0)], [new THREE.CylinderGeometry(0.06, 0.08, 0.28, 5), 0xeee0cc, makeMatrix(0.3, 0.14, 0.1)], [new THREE.ConeGeometry(0.2, 0.18, 6), 0xb57ad9, makeMatrix(0.3, 0.32, 0.1)]]), true];
      case 'musgo': return [herb(0x2f6f5a, 0x8fd8c8), true];
      case 'flor_brasa': return [herb(0x3a2a2a, 0xff6a3d), true];
      case 'wood': return [log(0x7a5230, 0xd9b07a), false];
      case 'madeira_antiga': return [log(0x4a3a2a, 0xa88a5a), false];
      case 'madeira_cinzas': return [log(0x3a3030, 0x9a8a8a), false];
      case 'ore': return [ore(0x6e6a66, 0xd0d8e0, 0xc98a5a), false];
      case 'prata': return [ore(0x6e6a72, 0xf4f8ff, 0xdfe8f0), true];
      case 'obsidiana': return [ore(0x4a3a3a, 0x2a2035, 0x3a2f45), false];
      case 'rubi': return [ore(0x3a2a2a, 0xff2a3a, 0xff5a4a), true];
      case 'crystal': return [mergeColored([[new THREE.OctahedronGeometry(0.5, 0), 0xc78bff, makeMatrix(0, 0.8, 0, 0, 0, 0, 0.8, 1.8, 0.8)], [new THREE.OctahedronGeometry(0.3, 0), 0x6fe3ff, makeMatrix(0.4, 0.4, 0.2, 0, 0, 0.5, 0.8, 1.6, 0.8)]]), true];
      case 'pesca': return [mergeColored([[new THREE.TorusGeometry(0.7, 0.05, 3, 14), 0xf2fbff, makeMatrix(0, 0.05, 0, Math.PI / 2)], [new THREE.TorusGeometry(1.2, 0.04, 3, 16), 0xd8f4ff, makeMatrix(0, 0.03, 0, Math.PI / 2)], [new THREE.SphereGeometry(0.12, 5, 4), 0xff4d3d, makeMatrix(0.3, 0.12, 0.2)]]), true];
      default: return [herb(0x3f8f3a, def ? 0xffffff : 0x9be7ff), false];
    }
  }
  addNode(type, x, z) {
    const game = this.game, def = NODES[type] || NODES.herb;
    if (!this._glowNodeMat) this._glowNodeMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x335577, emissiveIntensity: 0.6 });
    const [geo, glow] = this.nodeGeo(type);
    const m = new THREE.Mesh(geo, glow ? this._glowNodeMat : vcMat);
    const y = type === 'pesca' ? SEA + 0.02 : this.getHeight(x, z);
    m.position.set(x, y, z); m.rotation.y = this.rng() * 6; m.castShadow = type !== 'pesca';
    this.scene.add(m);
    if (type === 'pesca') this.animated.push(() => { m.scale.setScalar(1 + Math.sin(this.time * 2 + x) * 0.08); });
    const node = this.addInteractable({
      kind: 'resource', node: type, pos: new THREE.Vector3(x, (type === 'pesca' ? this.getHeight(x, z) + 1 : y + 0.5), z), radius: type === 'pesca' ? 4.2 : 2.2, mesh: m, active: true, timer: 0,
      label: () => game.prof ? game.prof.nodeLabel(type) : def.name,
      enabled: () => node.active,
      interact: async () => {
        if (node.busy) return;
        node.busy = true;
        const ok = game.prof ? await game.prof.gather(type, node) : true;
        node.busy = false;
        if (!ok || !node.active) return;
        node.active = false; node.timer = type === 'pesca' ? 20 : 45; m.visible = false;
        game.effects.burst(m.position.clone().add(new THREE.Vector3(0, 0.6, 0)), type === 'herb' ? 0x9be7ff : type === 'crystal' ? 0xc78bff : 0xd9b07a, 14, 3);
        game.audio.play('gather');
        if (type !== 'pesca') game.player.playGather();
      },
    });
    return node;
  }
  addStation(kind, x, z, rot = 0) {
    const game = this.game, S = new Batcher(), y = this.minH(x, z, 0.8);
    S.setBase(x, y, z, rot);
    if (kind === 'bigorna') { S.box(0.7, 0.5, 0.5, 0x4a4a52, 0, 0.25, 0); S.box(1.1, 0.25, 0.45, 0x3b3b44, 0, 0.62, 0); S.cone(0.2, 0.4, 4, 0x3b3b44, 0.65, 0.62, 0, 0, 0, -Math.PI / 2); S.box(0.5, 0.06, 0.1, 0x6b4426, 0.2, 0.8, 0.1); }
    else if (kind === 'alambique') { S.box(1.2, 0.8, 0.7, 0x8b5a2b, 0, 0.4, 0); S.cyl(0.25, 0.3, 0.5, 8, 0xb87333, -0.25, 1.05, 0); S.cyl(0.04, 0.04, 0.6, 5, 0xb87333, 0.1, 1.3, 0, 0, 0, 1.0); S.ico(0.14, 0x7dff9a, 0.35, 0.95, 0.1); S.ico(0.12, 0xff6b8b, 0.45, 0.92, -0.15); }
    else if (kind === 'bancada') { S.box(1.8, 0.12, 0.8, 0xa77748, 0, 0.85, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.box(0.1, 0.85, 0.1, 0x6b4426, sx * 0.8, 0.42, sz * 0.32); S.box(0.9, 0.08, 0.3, 0xd9b07a, -0.3, 0.95, 0); S.box(0.5, 0.05, 0.05, 0x9aa3ad, 0.5, 0.94, 0.1); }
    else if (kind === 'altar_encanto') { S.cyl(0.8, 0.95, 0.4, 8, 0x5a5a72, 0, 0.2, 0); S.cyl(0.45, 0.55, 0.7, 8, 0x6a6a88, 0, 0.75, 0); S.box(1.0, 0.1, 0.6, 0x3a3a5a, 0, 1.15, 0); S.box(0.35, 0.05, 0.25, 0xe8dcc0, 0, 1.22, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; S.ico(0.12, 0x9bffd8, Math.sin(a) * 0.85, 0.5, Math.cos(a) * 0.85); } }
    else if (kind === 'fogueira') { for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; S.dodeca(0.22, 0x77736e, Math.sin(a) * 0.65, 0.1, Math.cos(a) * 0.65, 1, 0.7, 1, i); } S.box(0.9, 0.12, 0.12, 0x5b3a22, 0, 0.15, 0, 0, 0.5, 0); S.box(0.9, 0.12, 0.12, 0x5b3a22, 0, 0.2, 0, 0, -0.6, 0); S.cyl(0.03, 0.03, 1.2, 4, 0x3b3b44, -0.5, 0.6, 0); S.cyl(0.03, 0.03, 1.2, 4, 0x3b3b44, 0.5, 0.6, 0); S.box(1.1, 0.04, 0.04, 0x3b3b44, 0, 1.18, 0); S.cyl(0.25, 0.2, 0.3, 7, 0x3b3b44, 0, 0.85, 0); }
    const mesh = S.build(); this.scene.add(mesh);
    if (kind === 'altar_encanto') {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0xc89bff }));
      orb.position.set(x, y + 1.7, z); this.scene.add(orb);
      this.animated.push(() => { orb.rotation.y = this.time * 1.5; orb.position.y = y + 1.7 + Math.sin(this.time * 2) * 0.12; });
    }
    if (kind === 'fogueira' || kind === 'bigorna') {
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 5), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85 }));
      fl.position.set(x, y + (kind === 'fogueira' ? 0.45 : 0.9), z); if (kind === 'bigorna') fl.scale.setScalar(0.4);
      this.scene.add(fl);
      if (kind === 'fogueira') this.animated.push(() => { fl.scale.set(1 + Math.sin(this.time * 13) * 0.12, 1 + Math.sin(this.time * 9) * 0.22, 1); });
      this.campfires = (this.campfires || 0) + 1;
    }
    this.col.addCircle(x, z, 0.7);
    this.addInteractable({ kind: 'station', station: kind, pos: new THREE.Vector3(x, y + 0.6, z), radius: 2.6, label: () => `Usar ${STATIONS[kind].name}`, enabled: () => true, interact: () => game.ui.openCraft(kind) });
  }
  addQuestObject(item, quest, x, z, y, label, color) {
    const game = this.game;
    const mm = new THREE.Mesh(item === 'medalhao' ? new THREE.TorusGeometry(0.22, 0.07, 5, 10) : new THREE.BoxGeometry(0.4, 0.5, 0.1), glowMat(color, 0.8));
    mm.position.set(x, y + 0.3, z); this.scene.add(mm);
    const ok = () => game.quests.isActive(quest) && !game.inventory.has(item);
    this.animated.push((dt) => { mm.rotation.y += dt * 2; mm.visible = ok(); });
    this.addInteractable({ kind: 'quest', pos: new THREE.Vector3(x, y, z), radius: 2.6, label: () => label, marker: true, enabled: ok,
      interact: async () => { const r = await game.eco.run('pickup', { item }, { key: 'pickup:' + item }); if (r.ok) game.effects.burst(mm.position.clone(), color, 20, 4); } });
  }
  addSigns(signs) {
    const game = this.game, SB = new Batcher();
    for (const [x, z, text] of signs) {
      const y = this.heightAt(x, z); SB.setBase(x, y, z, 0.3);
      SB.box(0.15, 2.0, 0.15, 0x6b4426, 0, 1.0, 0); SB.box(1.6, 0.5, 0.1, 0xa77748, 0.3, 1.7, 0); SB.cone(0.25, 0.4, 3, 0xa77748, 1.15, 1.7, 0, 0, 0, -Math.PI / 2);
      this.addInteractable({ kind: 'sign', pos: new THREE.Vector3(x, y + 1, z), radius: 2.0, label: () => 'Ler placa', enabled: () => true, interact: () => game.ui.toast(text) });
    }
    this.scene.add(SB.build());
  }
  openChest(m) {
    let t = 0; const lid = m.userData.lid;
    const fn = (dt) => { t += dt; lid.rotation.x = -Math.min(1, t * 2.5) * 1.9; if (t > 0.5) this.animated.splice(this.animated.indexOf(fn), 1); };
    this.animated.push(fn);
  }

  // ---------------- MINIMAPA ----------------
  buildMap() { for (const _ of this.buildMapGen()); }
  *buildMapGen() {
    const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const ctx = cv.getContext('2d'); const img = ctx.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      if (i === 0 && (j & 15) === 15) yield;
      const x = -this.SIZE / 2 + (i / S) * this.SIZE, z = -this.SIZE / 2 + (j / S) * this.SIZE, h = this.getHeight(x, z);
      let r, g, b;
      if (h < SEA) { const d = clamp(-h / 8, 0, 1); r = lerp(90, 30, d); g = lerp(210, 110, d); b = lerp(210, 175, d); }
      else if (h < 1.8) { r = 236; g = 213; b = 156; }
      else if (h > 44) { r = 240; g = 244; b = 250; }
      else if (h > 22) { r = 150; g = 145; b = 138; }
      else { const f = 1 - smoothstep(30, 72, Math.hypot(x + 95, z - 10)); r = lerp(124, 70, f); g = lerp(190, 140, f); b = lerp(86, 60, f); if (this.isPath(x, z) < 2) { r = 196; g = 150; b = 98; } }
      if (this.mapColor) [r, g, b] = this.mapColor(x, z, h, r, g, b);
      const shade = h > SEA ? clamp(1 + (this.getHeight(x - 2, z - 2) - h) * -0.05, 0.75, 1.15) : 1;
      const k = (j * S + i) * 4; img.data[k] = r * shade; img.data[k + 1] = g * shade; img.data[k + 2] = b * shade; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    this.mapCanvas = cv; this.mapSize = this.SIZE;
  }
  worldToMap(x, z, size) { return [((x + this.SIZE / 2) / this.SIZE) * size, ((z + this.SIZE / 2) / this.SIZE) * size]; }

  // ---------------- ATUALIZAÇÃO ----------------
  update(dt, ppos, camera) {
    this.time += dt; this.windUniform.value = this.time;
    for (const f of [...this.animated]) f(dt);
    for (const c of this.clouds) { c.position.x += c.userData.speed * dt; if (c.position.x > 280) c.position.x = -280; }
    this.sky.position.copy(camera.position);
    if (this.water) followCamera(this.water, camera.position);
    // Sombra segue o jogador
    this.sun.position.set(ppos.x + this.sunDir.x * 80, ppos.y + this.sunDir.y * 80, ppos.z + this.sunDir.z * 80);
    this.sun.target.position.copy(ppos);
    // Recursos renascem
    for (const it of this.interactables) if (it.kind === 'resource' && !it.active) { it.timer -= dt; if (it.timer <= 0) { it.active = true; it.mesh.visible = true; } }
    if (this.extraUpdate) this.extraUpdate(dt, ppos);
    // Cavernas: interior escuro, teto invisível por dentro
    let inCave = false;
    for (const cv of this.caves || [this.cave]) {
      if (!cv) continue;
      const inside = Math.hypot(ppos.x - cv.x, ppos.z - cv.z) < cv.r;
      if (cv.roof) cv.roof.visible = !inside;
      if (cv.light) cv.light.intensity = lerp(cv.light.intensity, inside ? 60 : 0, 1 - Math.exp(-4 * dt));
      inCave = inCave || inside;
    }
    this.inCave = inCave || !!this.indoor;
    // Luz: ciclo dia/noite e clima (environment.js) definem o alvo; cavernas escurecem.
    const env = this.game.env;
    const dayHemi = env ? env.hemi : this.theme.hemi, daySun = env ? env.sun : this.theme.sun;
    const targetHemi = this.inCave ? 0.35 : dayHemi, targetSun = this.inCave ? 0.4 : daySun;
    this.hemi.intensity = lerp(this.hemi.intensity, targetHemi, 1 - Math.exp(-4 * dt));
    this.sun.intensity = lerp(this.sun.intensity, targetSun, 1 - Math.exp(-4 * dt));
    // Vagalumes
    if (this.fireflies) {
      const fp = this.fireflies.geometry.attributes.position;
      for (let i = 0; i < fp.count; i++) {
        fp.array[i * 3] = this.fireflyBase[i * 3] + Math.sin(this.time * 0.7 + i) * 0.8;
        fp.array[i * 3 + 1] = this.fireflyBase[i * 3 + 1] + Math.sin(this.time * 1.3 + i * 2) * 0.4;
      }
      fp.needsUpdate = true;
      this.fireflies.material.opacity = this.game.env ? 0.25 + this.game.env.night * 0.75 : 0.9;
    }
    for (const b of this.birds) { const u = b.userData; const a = this.time * u.sp + u.ph; b.position.set(u.cx + Math.cos(a) * u.r, u.h + Math.sin(a * 3) * 1.5, u.cz + Math.sin(a) * u.r); b.rotation.y = -a; b.rotation.z = Math.sin(this.time * 8 + u.ph) * 0.3; }
  }
}
