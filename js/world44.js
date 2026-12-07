// world44.js — Atualização 4.4: as quatro regiões novas.
//   MaresWorld   — Ilha das Marés Partidas (50–60): recifes, manguezal, enseada pirata, cemitério de navios, farol.
//   SahrimWorld  — Deserto de Sahrim (60–70): dunas, oásis, Grande Pirâmide, Vale dos Reis, cânion, Mar de Vidro.
//   AerisWorld   — Picos de Aeris (70–80): planaltos sobre um mar de nuvens, cidadela, ninho de grifos, trono dos ventos.
//   NexusWorld   — Nexus dos Heróis (50+): cidade-encontro com coliseu, portal das provações e a fenda dos eventos.
// Cada classe estende World e só redefine o que é seu (mesmo padrão de eldoria_world.js).
import * as THREE from './lib/three.module.min.js';
import { World, SEA } from './world.js';
import { smoothstep, lerp, clamp, distToPolyline } from './utils.js';
import { Batcher, mergeColored, makeMatrix, vcMat, glowMat, palmGeo, bushGeo, rockGeo, grassGeo, flowerGeo, roundTreeGeo, pineGeo } from './models.js';
import { CHESTS, CHEST_POS, MARES_ROADS, SAHRIM_ROADS, AERIS_ROADS, COLISEUM, TRIAL_PORTAL } from './data.js';
import { buildDock, giantTreeGeo, reedGeo, deadTreeGeo, BrumasWorld } from './islands.js';

const addB = (world, B, material, opts) => { const m = B.build(material, opts); if (m) world.scene.add(m); return m; };
const glowBasic = () => new THREE.MeshBasicMaterial({ vertexColors: true });
const TC = new THREE.Color();
const bumpF = (x, z, cx, cz, r, h) => { const d = Math.hypot(x - cx, z - cz) / r; return d < 1 ? (1 - d * d) * (1 - d * d) * h : 0; };

// ---------------- Geometrias de vegetação novas ----------------
function coralGeo(a, b) {
  const p = [];
  for (let i = 0; i < 5; i++) { const ang = i * 1.3, r = 0.25 + (i % 2) * 0.2; p.push([new THREE.CylinderGeometry(0.06, 0.12, 0.9 + (i % 3) * 0.3, 5), i % 2 ? a : b, makeMatrix(Math.sin(ang) * r, 0.45, Math.cos(ang) * r, Math.sin(ang) * 0.4, 0, Math.cos(ang) * 0.4)]); p.push([new THREE.IcosahedronGeometry(0.13, 0), b, makeMatrix(Math.sin(ang) * r * 1.8, 0.95 + (i % 3) * 0.2, Math.cos(ang) * r * 1.8)]); }
  p.push([new THREE.DodecahedronGeometry(0.35, 0), a, makeMatrix(0, 0.15, 0, 0, 0, 0, 1, 0.6, 1)]);
  return mergeColored(p);
}
function brainCoralGeo(c) { return mergeColored([[new THREE.IcosahedronGeometry(0.6, 1), c, makeMatrix(0, 0.3, 0, 0, 0, 0, 1, 0.65, 1)], [new THREE.IcosahedronGeometry(0.3, 0), 0xfff0a0, makeMatrix(0.5, 0.2, 0.3)]]); }
function mangroveGeo() {
  const p = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.05; p.push([new THREE.CylinderGeometry(0.05, 0.09, 1.8, 4), 0x5a4a32, makeMatrix(Math.sin(a) * 0.7, 0.7, Math.cos(a) * 0.7, Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55)]); }
  p.push([new THREE.CylinderGeometry(0.18, 0.26, 2.6, 6), 0x5a4a32, makeMatrix(0, 2.6, 0)]);
  p.push([new THREE.IcosahedronGeometry(1.7, 0), 0x3a7a3a, makeMatrix(0, 4.4, 0, 0, 0, 0, 1.3, 0.7, 1.3)]);
  p.push([new THREE.IcosahedronGeometry(1.1, 0), 0x4a8a42, makeMatrix(0.9, 4.0, 0.6, 0, 0, 0, 1.2, 0.7, 1.2)]);
  return mergeColored(p);
}
function fernGeo(c = 0x3a9a4a) {
  const p = [];
  for (let i = 0; i < 7; i++) { const a = i * 0.9; p.push([new THREE.BoxGeometry(0.22, 0.04, 1.3), c, makeMatrix(Math.sin(a) * 0.55, 0.45, Math.cos(a) * 0.55, -0.6 * Math.cos(a), a, 0)]); }
  return mergeColored(p);
}
function bananaGeo() {
  const p = [[new THREE.CylinderGeometry(0.16, 0.22, 2.4, 6), 0x7a8a42, makeMatrix(0, 1.2, 0)]];
  for (let i = 0; i < 6; i++) { const a = i * 1.05; p.push([new THREE.BoxGeometry(0.5, 0.04, 2.0), i % 2 ? 0x4aa83a : 0x3a9a32, makeMatrix(Math.sin(a) * 0.9, 2.5, Math.cos(a) * 0.9, -0.5 * Math.cos(a), a, 0)]); }
  p.push([new THREE.IcosahedronGeometry(0.22, 0), 0xffd84a, makeMatrix(0.2, 2.0, 0.1, 0, 0, 0, 1, 1.6, 1)]);
  return mergeColored(p);
}
function dryBushGeo() {
  const p = [];
  for (let i = 0; i < 7; i++) { const a = i * 0.9; p.push([new THREE.CylinderGeometry(0.02, 0.04, 0.9, 3), 0x8a6a40, makeMatrix(Math.sin(a) * 0.2, 0.4, Math.cos(a) * 0.2, Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6)]); }
  p.push([new THREE.IcosahedronGeometry(0.4, 0), 0x9a8a4a, makeMatrix(0, 0.5, 0, 0, 0, 0, 1.3, 0.6, 1.3)]);
  return mergeColored(p);
}
function boneGeo() {
  return mergeColored([
    [new THREE.CylinderGeometry(0.08, 0.08, 1.8, 5), 0xeae0c8, makeMatrix(0, 0.12, 0, 0, 0, Math.PI / 2)],
    ...[-0.6, -0.2, 0.2, 0.6].map((x) => [new THREE.TorusGeometry(0.45, 0.06, 3, 8, Math.PI), 0xeae0c8, makeMatrix(x, 0.12, 0, 0, Math.PI / 2, 0)]),
    [new THREE.DodecahedronGeometry(0.28, 0), 0xf0e8d0, makeMatrix(1.1, 0.25, 0)],
  ]);
}
function glassShardGeo() {
  return mergeColored([[new THREE.OctahedronGeometry(0.45, 0), 0xbff4ff, makeMatrix(0, 0.6, 0, 0.3, 0, 0.2, 0.6, 1.8, 0.6)], [new THREE.OctahedronGeometry(0.3, 0), 0x8fe0ff, makeMatrix(0.4, 0.35, 0.2, -0.4, 0, -0.5, 0.6, 1.5, 0.6)], [new THREE.OctahedronGeometry(0.25, 0), 0xe8fbff, makeMatrix(-0.3, 0.3, -0.2, 0.2, 0, 0.6, 0.6, 1.4, 0.6)]]);
}
function crystalTreeGeo() {
  return mergeColored([
    [new THREE.CylinderGeometry(0.16, 0.3, 2.6, 6), 0xd8e8ff, makeMatrix(0, 1.3, 0)],
    [new THREE.OctahedronGeometry(1.4, 0), 0xa8d8ff, makeMatrix(0, 3.6, 0, 0, 0.4, 0, 1, 1.5, 1)],
    [new THREE.OctahedronGeometry(0.8, 0), 0xe0c8ff, makeMatrix(0.9, 3.0, 0.4, 0, 0, 0.5, 1, 1.4, 1)],
    [new THREE.OctahedronGeometry(0.7, 0), 0xc8f0ff, makeMatrix(-0.8, 3.2, -0.3, 0, 0, -0.5, 1, 1.4, 1)],
  ]);
}
function cloudTreeGeo(leaf = 0xffd8ec) {
  return mergeColored([
    [new THREE.CylinderGeometry(0.18, 0.3, 2.8, 6), 0xe8e0d8, makeMatrix(0, 1.4, 0)],
    [new THREE.IcosahedronGeometry(1.5, 0), leaf, makeMatrix(0, 3.4, 0, 0, 0, 0, 1.2, 0.8, 1.2)],
    [new THREE.IcosahedronGeometry(1.0, 0), 0xffffff, makeMatrix(1.0, 3.0, 0.3)],
    [new THREE.IcosahedronGeometry(0.9, 0), leaf, makeMatrix(-0.9, 3.1, -0.4)],
  ]);
}
function skyFlowerGeo(c) { return mergeColored([[new THREE.CylinderGeometry(0.03, 0.04, 0.6, 3), 0x5aa86a, makeMatrix(0, 0.3, 0)], [new THREE.OctahedronGeometry(0.2, 0), c, makeMatrix(0, 0.65, 0, 0, 0, 0, 1.4, 0.6, 1.4)], [new THREE.IcosahedronGeometry(0.07, 0), 0xffffff, makeMatrix(0, 0.72, 0)]]); }

// ---------------- Base comum às regiões 4.4 ----------------
class Isle44 extends World {
  constructor(game, id, roads) { super(game, id); this.paths = roads || []; this.blocks = []; }
  bump(x, z, cx, cz, r, h) { return bumpF(x, z, cx, cz, r, h); }
  // máscara de costa (1 = terra) com uma baía ao sul para o píer
  coastMask(x, z, R, bay) {
    const n = this.noise, d = Math.hypot(x, z) / R + n.fbm(x * 0.008 + 7, z * 0.008 - 3, 3) * 0.1;
    let m = 1 - smoothstep(0.86, 1.0, d);
    if (bay) m *= smoothstep(bay[2], bay[3], Math.hypot(x - bay[0], (z - bay[1]) * 0.9));
    return m;
  }
  chestDefs() { return Object.entries(CHESTS).filter(([, c]) => c.island === this.islandId).map(([id, c]) => ({ id, x: CHEST_POS[id][0], z: CHEST_POS[id][1], ...c })); }
  nodeGeo(type) {
    const herb = (leaf, fl) => mergeColored([[new THREE.ConeGeometry(0.35, 0.5, 5), leaf, makeMatrix(0, 0.25, 0)], [new THREE.IcosahedronGeometry(0.17, 0), fl, makeMatrix(0.12, 0.6, 0)], [new THREE.IcosahedronGeometry(0.15, 0), fl, makeMatrix(-0.15, 0.55, 0.1)], [new THREE.IcosahedronGeometry(0.14, 0), fl, makeMatrix(0, 0.65, -0.15)]]);
    const ore = (rock, g1, g2) => mergeColored([[new THREE.DodecahedronGeometry(0.9, 0), rock, makeMatrix(0, 0.5, 0, 0, 0, 0, 1, 0.8, 1)], [new THREE.OctahedronGeometry(0.25, 0), g1, makeMatrix(0.5, 0.8, 0.3)], [new THREE.OctahedronGeometry(0.2, 0), g2, makeMatrix(-0.4, 0.9, 0.4)], [new THREE.OctahedronGeometry(0.22, 0), g1, makeMatrix(0.1, 1.1, -0.4)]]);
    const cry = (a, b) => mergeColored([[new THREE.OctahedronGeometry(0.5, 0), a, makeMatrix(0, 0.8, 0, 0, 0, 0, 0.8, 1.8, 0.8)], [new THREE.OctahedronGeometry(0.3, 0), b, makeMatrix(0.4, 0.4, 0.2, 0, 0, 0.5, 0.8, 1.6, 0.8)], [new THREE.OctahedronGeometry(0.26, 0), a, makeMatrix(-0.35, 0.35, -0.2, 0, 0, -0.5, 0.8, 1.5, 0.8)]]);
    switch (type) {
      case 'alga_dourada_n': return [herb(0x2a8a6a, 0xe8c84a), true];
      case 'naufragio_n': return [mergeColored([[new THREE.BoxGeometry(2.6, 0.3, 0.8), 0x6a5038, makeMatrix(0, 0.2, 0, 0, 0.3, 0.1)], [new THREE.BoxGeometry(2.0, 0.3, 0.7), 0x5a4030, makeMatrix(0.2, 0.5, 0.3, 0, -0.4, -0.1)], [new THREE.CylinderGeometry(0.15, 0.18, 1.6, 6), 0x4a3424, makeMatrix(-0.8, 0.8, -0.3, 0.3, 0, 0.4)]]), false];
      case 'coral_n': return [coralGeo(0xff7a8a, 0xffb0c0), true];
      case 'tamareira_n': return [herb(0x5a8a3a, 0xc8884a), true];
      case 'vidro_n': return [cry(0xbff4ff, 0x8fe0ff), true];
      case 'ouro_n': return [ore(0x8a7a5a, 0xffd36b, 0xffe08a), true];
      case 'flor_celeste_n': return [herb(0x6ac8a0, 0xffb8e8), true];
      case 'minerio_estelar_n': return [ore(0x5a5a7a, 0x9fb8ff, 0xffffff), true];
      case 'cristal_nuvem_n': return [cry(0xf4fbff, 0xbff0ff), true];
      default: return super.nodeGeo(type);
    }
  }
  vegBlocked(x, z, pad) {
    for (const zn of this.zones) if (Math.hypot(x - zn.x, z - zn.z) < zn.r + pad) return true;
    for (const [bx, bz, br] of this.blocks) if (Math.hypot(x - bx, z - bz) < br + pad) return true;
    if (this.isPath(x, z) < 3 + pad) return true;
    return false;
  }
  okNode(lo, hi) { return (h, x, z) => h > lo && h < hi && this.isPath(x, z) > 2.5 && !this.vegBlocked(x, z, 2); }
  scatterNodes(specs) {
    const rng = this.rng, nodes = [];
    for (const [t, n, cx, cz, r, lo, hi] of specs) for (let i = 0; i < n; i++) for (let k = 0; k < 50; k++) {
      const x = cx + (rng() - 0.5) * r * 2, z = cz + (rng() - 0.5) * r * 2, h = this.heightAt(x, z);
      if (this.okNode(lo, hi)(h, x, z)) { nodes.push([t, x, z]); break; }
    }
    return nodes;
  }
  gate(dgId, x, z) { BrumasWorld.prototype.addDungeonGate.call(this, dgId, x, z, this.heightAt(x, z) + 1); }
  light(color, intensity, dist, x, y, z) { const l = new THREE.PointLight(color, intensity, dist, 1.6); l.position.set(x, y, z); this.scene.add(l); return l; }
  // telhado de palha + parede clara: casa tropical/desértica com o helper da vila
  hut(B, G, x, z, rot, o) { return this.house(B, G, x, z, rot, o); }
  // casco de navio (inteiro ou naufragado) — base no nível y
  ship(B, G, x, y, z, rot, o = {}) {
    const wood = o.wood ?? 0x6a4a30, dark = 0x3a2a1c, sail = o.sail ?? 0xe8dcc8, L = o.len ?? 14;
    B.setBase(x, y, z, rot); G.setBase(x, y, z, rot);
    B.box(4.4, 2.6, L, wood, 0, 1.3, 0); B.box(4.0, 0.3, L - 0.4, 0x9a7a54, 0, 2.6, 0);
    B.cyl(0.02, 2.4, 4.4, 4, wood, 0, 1.4, L / 2 + 2.1, Math.PI / 2, Math.PI / 4, 0);
    B.box(4.6, 0.25, L + 0.2, dark, 0, 0.5, 0); B.box(4.6, 0.25, L + 0.2, dark, 0, 2.0, 0);
    B.box(4.2, 2.2, 3.4, wood, 0, 3.7, -L / 2 + 1.8); B.box(4.4, 0.3, 3.6, dark, 0, 4.85, -L / 2 + 1.8);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.box(0.1, 0.5, 0.5, 0x1a1410, s * 2.22, 1.7, -L / 2 + 3.5 + i * 2.4);
    if (o.wreck) {
      B.box(0.1, 1.4, 2.4, 0x0a0806, 2.23, 1.0, 1.5); B.box(0.1, 1.0, 1.6, 0x0a0806, -2.23, 1.2, -2.5);
      B.cyl(0.22, 0.28, 6, 6, dark, 0, 5.4, 1, 0.35, 0, 0.2); B.box(0.06, 2.6, 3.2, 0xb8ac94, 0.3, 6.2, 1.8, 0.35, 0, 0.2);
    } else {
      B.cyl(0.24, 0.3, 12, 6, dark, 0, 8.4, 1.2); B.cyl(0.2, 0.26, 9, 6, dark, 0, 7.0, -3);
      B.box(0.08, 5.0, 6.0, sail, 0, 9.4, 1.2, 0, Math.PI / 2, 0); B.box(0.08, 3.6, 4.6, sail, 0, 7.8, -3, 0, Math.PI / 2, 0);
      B.box(0.05, 1.2, 2.0, o.flag ?? 0x1a1a1a, 0, 15, 1.2 + 1.0, 0, Math.PI / 2, 0);
      if (o.flag === 0x1a1a1a || o.pirate) G.box(0.06, 0.4, 0.4, 0xf0f0f0, 0.04, 15.1, 2.1);
    }
  }
}

// =====================================================================================
//                              ILHA DAS MARÉS PARTIDAS
// =====================================================================================
const M_LAGOON = [-40, 60, 24], M_FOSSA = [10, -84], M_MANGUE = [-150, 120, 50], M_REEF = [168, 168];
export class MaresWorld extends Isle44 {
  constructor(game) {
    super(game, 'mares', MARES_ROADS);
    this.fireflySpot = [M_MANGUE[0], M_MANGUE[1], 1.5, 70, 0xb8ffb0]; this.birdCenter = [60, 120];
    this.blocks = [[84, -196, 6], [222, -24, 10], [-206, -60, 12], [-90, -196, 12], [150, -150, 6], [232, 96, 4]];
  }
  makeTheme() {
    return { skyTop: 0x1f8fe8, horizon: 0xd8f6ff, bottom: 0x8fe0f0, fog: 0xc8eef8, hemiSky: 0xe8f8ff, hemiGround: 0x6a9a6a, hemi: 1.2, sun: 2.3, sunColor: 0xfff2d8,
      shallow: 0x38f0dc, deep: 0x0a62b0, cloud: 0xffffff, fogMul: 1.7 };
  }
  makeZones() {
    return [
      { x: 0, z: 200, r: 40, h: 4.2 },     // Porto Coralino
      { x: 0, z: 232, r: 14, h: 2.6 },     // cais
      { x: 96, z: -206, r: 18 },           // arena do Capitão Tormenta
      { x: 76, z: -198, r: 8 },            // farol
      { x: 10, z: -112, r: 16 },           // margem da Fossa (Kraken)
      { x: -90, z: -182, r: 12 },          // boca da Gruta das Pérolas
      { x: 184, z: -16, r: 16, h: 2.2 },   // acampamento pirata
      { x: -170, z: -60, r: 18, h: 1.6 },  // cemitério de navios
      { x: 70, z: 40, r: 12 },             // clareira da selva (ídolo)
    ];
  }
  baseHeight(x, z) {
    const n = this.noise;
    let m = this.coastMask(x, z, 268, [0, 304, 40, 64]);
    m *= smoothstep(16, 34, Math.hypot(x - 238, (z + 22) * 1.2));          // Enseada dos Piratas
    m *= smoothstep(18, 40, Math.hypot(x + 238, z + 64));                    // baía do cemitério de navios
    const land = 3 + (n.fbm(x * 0.012, z * 0.012, 4) + 0.5) * 5;
    const hills = Math.max(0, n.fbm(x * 0.006 + 20, z * 0.006 - 3, 3)) * 12;
    let h = -9 + (land + hills + 9) * m;
    h += (this.bump(x, z, -104, -214, 50, 22) + this.bump(x, z, 100, -216, 36, 14) + this.bump(x, z, 150, -150, 22, 12) + this.bump(x, z, 120, 70, 40, 9) + this.bump(x, z, -20, -10, 34, 8)) * m;
    h -= this.bump(x, z, M_REEF[0] - 18, M_REEF[1] - 18, 40, 1.6) * m;
    { const dl = Math.hypot(x - M_LAGOON[0], (z - M_LAGOON[1]) * 1.1) + n.fbm(x * 0.05, z * 0.05, 2) * 5; h = lerp(h, -0.75, 1 - smoothstep(M_LAGOON[2] - 4, M_LAGOON[2] + 8, dl)); }
    { const df = Math.hypot(x - M_FOSSA[0], z - M_FOSSA[1]); h = lerp(h, -9, 1 - smoothstep(9, 15, df)); h += this.bump(x, z, M_FOSSA[0], M_FOSSA[1], 22, 3) * (df > 12 ? 1 : 0); }
    { const dm = Math.hypot(x - M_MANGUE[0], z - M_MANGUE[1]); const k = 1 - smoothstep(28, M_MANGUE[2], dm); if (k > 0) h = lerp(h, Math.max(-0.95, 0.1 + n.fbm(x * 0.06, z * 0.06, 2) * 2.4), k); }
    { const ds = Math.hypot(x + 64, z - 150); h = lerp(h, -0.9, 1 - smoothstep(5, 9, ds)); }
    { const dt = Math.hypot(x - 232, z - 96); if (dt < 30) { h = lerp(h, -0.7, 1 - smoothstep(13, 28, dt)); if (dt < 12) h = Math.max(h, 3.0 * (1 - (dt / 12) ** 2) + 0.2); } }
    return h;
  }
  terrainColor(c, mx, mz, mh, slope, v) {
    if (mh < -1.2) { c.setHex(0x2a8a8a); return; }
    if (mh < 0.2) { c.setHex(0xe8d8a8).lerp(TC.setHex(0xd0e8c8), 0.2); return; }
    if (mh < 1.6 + v * 0.5) { c.setHex(0xf4e4b8); return; }
    c.setHex(0x5ab84a).lerp(TC.setHex(0x3a9a3a), clamp(v * 0.8 + 0.5, 0, 1));
    const jungle = 1 - smoothstep(30, 70, Math.hypot(mx - 70, mz - 40));
    if (jungle > 0) c.lerp(TC.setHex(0x2a7a32), jungle * 0.7);
    const mg = 1 - smoothstep(24, M_MANGUE[2], Math.hypot(mx - M_MANGUE[0], mz - M_MANGUE[1]));
    if (mg > 0) c.lerp(TC.setHex(0x5a6a3a), mg * 0.7);
    if (Math.hypot(mx + 170, mz + 60) < 26) c.setHex(0xd8c8a0).lerp(TC.setHex(0xa89878), clamp(v + 0.5, 0, 1) * 0.5);
    if (Math.hypot(mx - 184, mz + 16) < 16) c.setHex(0xe0cca0);
    if (this.isPath(mx, mz) < 2.6 + v) c.setHex(0xd8c090);
    if (Math.hypot(mx, mz - 200) < 18) c.setHex(((Math.floor(mx / 3) + Math.floor(mz / 3)) & 1) ? 0xe8d8c0 : 0xd8c8b0);
    if (slope < 0.72) c.setHex(0x8a8070).lerp(TC.setHex(0x6a6258), clamp(v + 0.5, 0, 1));
  }
  mapColor(x, z, h, r, g, b) {
    if (h < SEA) return h > -1.2 ? [96, 228, 216] : [r * 0.6, g * 0.85, b];
    if (this.isPath(x, z) < 2.5) return [216, 192, 144];
    if (Math.hypot(x - M_MANGUE[0], z - M_MANGUE[1]) < 44) return [96, 110, 64];
    if (h < 1.6) return [244, 228, 184];
    if (Math.hypot(x - 70, z - 40) < 60) return [48, 120, 56];
    return [90, 176, 80];
  }
  farIslandList() { return [[0, 470, 'eldoria'], [-460, -260, null], [470, -200, null], [380, 330, null]]; }
  buildWaterSky() {
    super.buildWaterSky();
    // lagoa turquesa: brilho; Fossa: redemoinho
    const lg = new THREE.Mesh(new THREE.CircleGeometry(M_LAGOON[2], 28), new THREE.MeshBasicMaterial({ color: 0x7ffff0, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    lg.rotation.x = -Math.PI / 2; lg.position.set(M_LAGOON[0], SEA + 0.05, M_LAGOON[1]); this.scene.add(lg);
    const wp = new THREE.Mesh(new THREE.RingGeometry(1.5, 12, 24, 1, 0, Math.PI * 1.7), new THREE.MeshBasicMaterial({ color: 0x0a2a4a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
    wp.rotation.x = -Math.PI / 2; wp.position.set(M_FOSSA[0], SEA + 0.1, M_FOSSA[1]); this.scene.add(wp); this.whirl = wp;
    const wf = new THREE.Mesh(new THREE.RingGeometry(3, 10, 24, 1, 0, Math.PI * 0.9), new THREE.MeshBasicMaterial({ color: 0xeaffff, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
    wf.rotation.x = -Math.PI / 2; wf.position.set(M_FOSSA[0], SEA + 0.14, M_FOSSA[1]); this.scene.add(wf); this.whirl2 = wf;
  }
  extraUpdate(dt) {
    if (this.whirl) { this.whirl.rotation.z += dt * 1.4; this.whirl2.rotation.z += dt * 2.2; }
    if (this.beam) this.beam.rotation.y += dt * 0.9;
    if (this.bell) this.bell.rotation.z = Math.sin(this.time * 0.8) * 0.08;
    for (const f of this.flags || []) f.rotation.y = f.userData.r + Math.sin(this.time * 3 + f.userData.p) * 0.25;
  }

  // ---------------- PORTO CORALINO ----------------
  buildVillage() {
    const B = new Batcher(), G = new Batcher();
    const cx = 0, cz = 200, faceC = (x, z) => Math.atan2(cx - x, cz - z);
    const walls = [0xf8e0c0, 0xc8f0e8, 0xf8d0d8, 0xd8e8ff, 0xfff0c8], roofs = [0xc8a060, 0x2a9a9a, 0xd87a4a, 0xb89050];
    const houses = [[-26, 190], [-26, 210, { w: 7 }], [26, 192], [26, 212, { w: 7 }], [-14, 230, { w: 5 }], [14, 230, { w: 5 }], [-36, 198, { w: 5 }], [36, 200, { w: 5 }], [-12, 170], [12, 170, { w: 7 }]];
    houses.forEach(([x, z, o = {}], i) => this.house(B, G, x, z, faceC(x, z), { roof: roofs[i % 4], wall: walls[i % 5], shutter: [0x2a8aba, 0x3aa86a, 0xe8604a][i % 3], planter: i % 2 === 0, chimney: false, ...o }));
    // Fonte de coral na praça
    { const y = this.heightAt(cx, cz); B.setBase(cx, y, cz, 0); G.setBase(cx, y, cz, 0);
      B.cyl(4.2, 4.4, 0.8, 14, 0xe8dcc8, 0, 0.4, 0); B.cyl(3.6, 3.6, 0.1, 14, 0x48e0d8, 0, 0.82, 0);
      for (let i = 0; i < 6; i++) { const a = i * 1.047; B.geo(new THREE.CylinderGeometry(0.12, 0.3, 2.4, 5), i % 2 ? 0xff7a8a : 0xffa070, Math.sin(a) * 0.8, 1.9, Math.cos(a) * 0.8, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3); }
      B.ico(0.9, 0xff9aaa, 0, 3.2, 0); G.ico(0.35, 0xbffff8, 0, 4.2, 0); G.cyl(0.18, 0.5, 1.2, 6, 0x9ff8ff, 0, 1.4, 0);
      this.col.addCircle(cx, cz, 4.4); }
    // Barracas com toldos listrados, redes de pesca e peixes secando
    for (const [x, z, c] of [[-12, 186, 0x2a9a9a], [12, 186, 0xe8604a], [-16, 216, 0xffc84a], [16, 218, 0x3a7ad8]]) {
      const y = this.heightAt(x, z), r = faceC(x, z); B.setBase(x, y, z, r);
      B.box(3, 1, 1.6, 0x9a7a54, 0, 0.5, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl(0.07, 0.07, 2.6, 4, 0x6b4426, sx * 1.4, 1.3, sz * 0.75);
      B.prism(1.9, 0.7, 3.2, c, 0, 2.6, 0, Math.PI / 2); for (let k = 0; k < 4; k++) B.box(0.5, 0.18, 0.3, [0x6ab0d8, 0xd8a86a, 0xc8d8e0][k % 3], -1 + k * 0.65, 1.1, 0);
      this.col.addBox(x, z, 1.6, 0.9, r);
    }
    for (const [x, z] of [[-30, 224], [30, 226]]) { const y = this.heightAt(x, z); B.setBase(x, y, z, 0.3); for (const s of [-1, 1]) B.cyl(0.08, 0.1, 2.6, 4, 0x6b4426, s * 1.6, 1.3, 0); B.box(3.2, 1.6, 0.04, 0xc8b890, 0, 1.6, 0); for (let k = 0; k < 4; k++) B.box(0.18, 0.5, 0.06, 0x8ab0c8, -1.1 + k * 0.7, 2.2, 0.06); this.col.addBox(x, z, 1.7, 0.3, 0.3); }
    for (const [x, z] of [[-10, 200], [10, 200], [0, 214], [0, 186], [-6, 244], [6, 244], [-20, 176], [20, 176]]) this.lamp(B, G, x, z);
    for (const [x, z] of [[-34, 186], [34, 186], [-8, 238], [8, 238]]) this.barrel(B, x, z);
    for (const [x, z] of [[-6, 236], [6, 234], [-30, 216]]) this.crate(B, x, z, 0.9, 0.4);
    // Cais e o navio mercante atracado
    buildDock(this, B, 0, 240);
    { const [dx, dz] = this.dockPos; this.ship(B, G, dx - 8, -1.1, dz + 2, 0.08, { sail: 0xf4f0e0, flag: 0x2a9a9a }); this.col.addBox(dx - 8, dz + 2, 2.4, 8, 0.08); }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }

  // ---------------- MARCOS DA ILHA ----------------
  buildLandmarks() {
    const B = new Batcher(), G = new Batcher(), stone = 0xb8b0a0, wood = 0x6a4a30;
    this.flags = [];
    // Farol da Tormenta
    { const x = 76, z = -198, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.cyl(4, 5, 2.4, 12, 0x8a8478, 0, 1.2, 0); B.cyl(2.6, 3.6, 22, 12, 0xf4f0e6, 0, 13, 0);
      for (let i = 0; i < 5; i++) B.cyl(2.7 - i * 0.2, 2.8 - i * 0.2, 1.4, 12, 0x2a5aa8, 0, 4 + i * 4.2, 0);
      B.cyl(3.4, 3.4, 0.5, 12, 0x2a2a34, 0, 24.3, 0); for (let i = 0; i < 10; i++) B.cyl(0.08, 0.08, 1.4, 4, 0x2a2a34, Math.sin(i * 0.628) * 3.2, 25.2, Math.cos(i * 0.628) * 3.2);
      G.cyl(1.6, 1.6, 2.6, 10, 0xbfe8ff, 0, 26, 0); B.cone(2.8, 3.2, 12, 0x2a5aa8, 0, 29, 0); B.cyl(0.1, 0.1, 3, 4, 0x2a2a34, 0, 31.6, 0);
      B.box(1.4, 2.2, 0.3, 0x3a2a1c, 0, 1.6, 3.4); this.col.addCircle(x, z, 4.2);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(5, 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      beam.rotation.z = Math.PI / 2; beam.position.x = 30; const bg = new THREE.Group(); bg.add(beam); bg.position.set(x, y + 26, z); this.scene.add(bg); this.beam = bg;
      this.light(0xbfe8ff, 30, 70, x, y + 26, z);
      // arena do capitão: estacas com correntes e âncora gigante
      const ax = 96, az = -206, ay = this.heightAt(ax, az);
      for (let i = 0; i < 10; i++) { const a = i * 0.628, px = ax + Math.sin(a) * 17, pz = az + Math.cos(a) * 17; if (Math.cos(a) > 0.8) continue; B.setBase(px, this.heightAt(px, pz), pz, a); B.cyl(0.3, 0.4, 3.4, 6, wood, 0, 1.4, 0); this.col.addCircle(px, pz, 0.45); }
      B.setBase(ax + 10, ay, az - 8, 0.6); B.cyl(0.35, 0.35, 6, 6, 0x4a4a52, 0, 3, 0, 0.3, 0, 0); B.geo(new THREE.TorusGeometry(2.2, 0.35, 5, 10, Math.PI), 0x4a4a52, 0, 0.8, -0.9, Math.PI, 0, 0); this.col.addCircle(ax + 10, az - 8, 1.2);
    }
    // Enseada dos Piratas: navio pirata ancorado, barracos e bandeiras
    { this.ship(B, G, 224, -1.4, -24, 1.3, { pirate: true, flag: 0x1a1a1a, sail: 0x3a3030 }); this.col.addBox(224, -24, 2.4, 8, 1.3);
      for (const [hx, hz, r] of [[176, -2, 2.2], [196, -4, -2.6], [178, -32, 0.6]]) { const hy = this.heightAt(hx, hz); B.setBase(hx, hy, hz, r);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl(0.15, 0.18, 3.2, 5, wood, sx * 2, 1.0, sz * 1.6); B.box(4.4, 0.2, 3.6, 0x8a6a44, 0, 0.6, 0);
        B.box(4.2, 2.0, 0.15, 0x7a5a3a, 0, 1.7, -1.7); B.prism(4.2, 1.4, 4.8, 0x5a4a3a, 0, 2.6, 0, Math.PI / 2); this.col.addBox(hx, hz, 2.3, 1.9, r); }
      { const fx = 186, fz = -16, fy = this.heightAt(fx, fz); B.setBase(fx, fy, fz, 0); for (let i = 0; i < 8; i++) B.dodeca(0.32, 0x5a5a5a, Math.sin(i * 0.785) * 1.1, 0.16, Math.cos(i * 0.785) * 1.1); G.setBase(fx, fy, fz, 0); G.cone(0.6, 1.4, 6, 0xff8a2a, 0, 0.6, 0); G.cone(0.35, 1.0, 6, 0xffd84a, 0, 0.7, 0); this.col.addCircle(fx, fz, 1.3); }
      for (const [bx, bz] of [[170, -14], [172, -18], [200, -30], [190, 2]]) this.barrel(B, bx, bz);
      for (const [px, pz] of [[166, -22], [204, -12]]) { const py = this.heightAt(px, pz); B.setBase(px, py, pz, 0); B.cyl(0.1, 0.12, 7, 5, wood, 0, 3.5, 0); this.col.addCircle(px, pz, 0.3);
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshLambertMaterial({ color: 0x1a1a1a, side: THREE.DoubleSide })); fl.geometry.translate(1.2, 0, 0); fl.position.set(px, py + 6.2, pz); fl.userData = { r: 0.5, p: px }; this.scene.add(fl); this.flags.push(fl);
        const sk = new THREE.Mesh(new THREE.CircleGeometry(0.35, 8), new THREE.MeshBasicMaterial({ color: 0xf0f0f0, side: THREE.DoubleSide })); sk.position.set(1.2, 0, 0.01); fl.add(sk); }
    }
    // Cemitério de Navios: cascos partidos na praia e na água
    { for (const [sx, sz, r, sy] of [[-200, -44, 0.4, -1.0], [-214, -76, -0.9, -1.6], [-186, -86, 2.2, 0.2], [-168, -34, 1.2, 0.6], [-226, -56, 0.2, -2.6]]) { this.ship(B, G, sx, this.heightAt(sx, sz) * 0.5 + sy, sz, r, { wreck: true, wood: 0x5a4a3c }); this.col.addBox(sx, sz, 2.4, 7.5, r); }
      for (let i = 0; i < 9; i++) { const a = i * 0.7, rx = -160 + Math.sin(a) * 18, rz = -66 + Math.cos(a * 1.3) * 16; const ry = this.heightAt(rx, rz); B.setBase(rx, ry, rz, a); B.geo(new THREE.TorusGeometry(1.6, 0.14, 3, 8, Math.PI), 0x4a3a2c, 0, 0, 0, 0, Math.PI / 2, 0); }
      for (let i = 0; i < 6; i++) { const gx = -150 - i * 6, gz = -50 - (i % 2) * 8, gy = this.heightAt(gx, gz); G.setBase(gx, gy, gz, 0); G.ico(0.22, 0x9fe8d8, 0, 1.4 + (i % 3) * 0.4, 0); }
    }
    // Fossa do Kraken: rochas afiadas ao redor e tentáculos de pedra
    { const [fx, fz] = M_FOSSA;
      for (let i = 0; i < 14; i++) { const a = i * 0.449, r = 16 + (i % 3) * 2, px = fx + Math.sin(a) * r, pz = fz + Math.cos(a) * r; if (Math.cos(a) < -0.85) continue; B.setBase(px, this.heightAt(px, pz), pz, a); B.geo(new THREE.ConeGeometry(1.2 + (i % 2), 4 + (i % 4) * 1.4, 5), 0x4a5a62, 0, 1.8, 0, 0.2, 0, 0.15); this.col.addCircle(px, pz, 1.4); }
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4, px = fx + Math.sin(a) * 6, pz = fz + Math.cos(a) * 6; B.setBase(px, -3, pz, a); B.geo(new THREE.CylinderGeometry(0.4, 1.1, 9, 6), 0x3a6a5a, 0, 4, 0, 0.5, 0, 0); B.ico(0.6, 0x3a6a5a, 0, 8, 2.2); }
    }
    // Gruta das Pérolas: boca de caverna no penhasco, com pérolas que brilham
    { const x = -90, z = -194, y = this.heightAt(-90, -184); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.dodeca(7, 0x6a6a72, -8, 3.5, -4, 1, 1.3, 1.1); B.dodeca(7, 0x6a6a72, 8, 3.5, -4, 1, 1.3, 1.1); B.dodeca(8, 0x5a5a62, 0, 9, -7, 1.5, 0.8, 1.1);
      B.box(7, 6, 0.4, 0x0a1218, 0, 3, -2.4);
      for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; G.ico(0.32, i % 2 ? 0xf8f4ff : 0xffd8f0, Math.sin(a) * 4.2, 0.6 + Math.cos(a) * 5.4, 0.4); }
      this.col.addCircle(x - 8, z - 4, 6.4); this.col.addCircle(x + 8, z - 4, 6.4);
      this.light(0xd8f0ff, 18, 26, x, y + 3, z + 2);
    }
    // Recife Arco-Íris: arcos de coral e estrela-do-mar gigante (o resto do coral é vegetação)
    { for (const [ax, az, r] of [[150, 160, 0.8], [176, 140, -0.3]]) { const ay = this.heightAt(ax, az); B.setBase(ax, ay, az, r); B.geo(new THREE.TorusGeometry(4, 0.9, 6, 12, Math.PI), 0xff8a9a, 0, 0, 0); B.ico(0.7, 0xffd84a, -3.6, 0.6, 0); B.ico(0.6, 0x9a6aff, 3.8, 0.8, 0.3); const c = Math.cos(r), s = Math.sin(r); this.col.addCircle(ax - 4 * c, az + 4 * s, 1.1); this.col.addCircle(ax + 4 * c, az - 4 * s, 1.1); }
      const sx = 160, sz = 176, sy = this.heightAt(sx, sz); B.setBase(sx, sy, sz, 0.3); for (let i = 0; i < 5; i++) B.box(0.9, 0.3, 3.2, 0xff7a3a, Math.sin(i * 1.257) * 1.4, 0.15, Math.cos(i * 1.257) * 1.4, 0, i * 1.257, 0); }
    // Selva das Palmeiras: ídolo de pedra coberto de musgo
    { const x = 70, z = 34, y = this.heightAt(x, z); B.setBase(x, y, z, 0.2); G.setBase(x, y, z, 0.2);
      B.box(4, 1, 4, 0x7a8a6a, 0, 0.5, 0); B.box(2.6, 5, 2.2, 0x8a9a7a, 0, 3.5, 0); B.box(3.2, 1.4, 2.6, 0x6a7a5a, 0, 6.6, 0); B.box(2.8, 0.6, 0.3, 0x4a5a3a, 0, 4.6, 1.15);
      G.box(0.5, 0.4, 0.1, 0x7affb0, -0.7, 5.4, 1.13); G.box(0.5, 0.4, 0.1, 0x7affb0, 0.7, 5.4, 1.13); this.col.addBox(x, z, 2, 2, 0.2); }
    // Manguezal: passarelas de madeira sobre a lama
    { const pts = [[-110, 130], [-130, 124], [-150, 120], [-170, 132], [-186, 146]];
      for (let i = 0; i < pts.length - 1; i++) { const [x1, z1] = pts[i], [x2, z2] = pts[i + 1], mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, len = Math.hypot(x2 - x1, z2 - z1), rot = Math.atan2(x2 - x1, z2 - z1), top = 1.5;
        B.setBase(mx, 0, mz, rot); B.box(2.2, 0.2, len, 0x7a5a3a, 0, top, 0); for (let k = 0; k <= 3; k++) for (const s of [-1, 1]) B.cyl(0.1, 0.12, 2.6, 5, 0x4a3424, s * 1.0, top - 1.0, -len / 2 + k * len / 3);
        this.col.addPlatform(mx, mz, 1.1, len / 2, rot, top + 0.1); }
    }
    // Lagoa Turquesa: deque e barquinho
    { const x = -18, z = 54, rot = -1.2; B.setBase(x, 0, z, rot); B.box(2.4, 0.25, 9, 0x8a6a48, 0, 1.1, 0); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) B.cyl(0.13, 0.15, 2.6, 6, 0x5b3a22, s * 1.1, -0.1, -4 + i * 2.7); this.col.addPlatform(x, z, 1.2, 4.5, rot, 1.22);
      B.setBase(-34, 0, 70, 0.8); B.box(1.4, 0.5, 3.2, 0x8a5a3a, 0, 0.0, 0); B.cyl(0.02, 0.7, 1.2, 4, 0x8a5a3a, 0, 0, 2.0, Math.PI / 2, Math.PI / 4, 0); }
    // Ilhota do Tesouro (segredo): palmeira torta e um X de pedras
    { const x = 232, z = 96, y = this.heightAt(x, z); B.setBase(x, y, z, 0.5); for (let i = -2; i <= 2; i++) { B.dodeca(0.25, 0xb8481a, i * 0.5, 0.1, i * 0.5); B.dodeca(0.25, 0xb8481a, i * 0.5, 0.1, -i * 0.5); } B.cyl(0.08, 0.08, 1.4, 4, 0x6b4426, -2, 0.7, 1); B.box(1, 0.6, 0.05, 0xe8d8b0, -2, 1.3, 1); }
    // Sino Submerso (segredo)
    { const x = -64, z = 150; G.setBase(x, -0.9, z, 0); const bg = new THREE.Group(); const bell = new THREE.Mesh(mergeColored([[new THREE.CylinderGeometry(0.9, 1.6, 2.4, 10, 1, true), 0x8a7a3a, makeMatrix(0, 0, 0)], [new THREE.SphereGeometry(0.9, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x8a7a3a, makeMatrix(0, 1.2, 0)], [new THREE.TorusGeometry(0.3, 0.1, 4, 8), 0x6a5a2a, makeMatrix(0, 2.2, 0)]]), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
      bell.position.y = 0.3; bell.rotation.x = 0.35; bg.add(bell); bg.position.set(x, -0.9, z); this.scene.add(bg); this.bell = bg; this.col.addCircle(x, z, 1.6); }
    // Ninho das Gaivotas (segredo)
    { const x = 150, z = -150, y = this.heightAt(x, z); B.setBase(x, y, z, 0); B.geo(new THREE.TorusGeometry(1.6, 0.6, 5, 10), 0x8a7a5a, 0, 0.4, 0, Math.PI / 2, 0, 0); for (let i = 0; i < 3; i++) B.ico(0.32, 0xf4f0e8, Math.sin(i * 2) * 0.6, 0.5, Math.cos(i * 2) * 0.6, 1, 1.3, 1); this.col.addCircle(x, z, 2); }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }

  // ---------------- VEGETAÇÃO ----------------
  vegTypes() {
    return {
      palm: { geo: palmGeo(), max: 520, col: 0.4 },
      giant: { geo: giantTreeGeo(0x2a6a32), max: 140, col: 1.0 },
      round: { geo: roundTreeGeo(0x3aa83a), max: 220, col: 0.6 },
      mangrove: { geo: mangroveGeo(), max: 220, col: 0.6 },
      banana: { geo: bananaGeo(), max: 260, col: 0 },
      fern: { geo: fernGeo(), max: 700, col: 0 },
      bush: { geo: bushGeo(0x2f9a4a), max: 380, col: 0 },
      rock: { geo: rockGeo(0x8a8478), max: 420, col: 1 },
      grass: { geo: grassGeo(0x5ac24a), max: 3200, col: 0 },
      fl1: { geo: flowerGeo(0xff3a5a), max: 420, col: 0 },
      fl2: { geo: flowerGeo(0xffb02a), max: 420, col: 0 },
      fl3: { geo: flowerGeo(0xff7ae0), max: 300, col: 0 },
      reed: { geo: reedGeo(), max: 420, col: 0 },
      coral1: { geo: coralGeo(0xff6a8a, 0xffb0c0), max: 260, col: 0, decor: true },
      coral2: { geo: coralGeo(0xffa040, 0xffe080), max: 220, col: 0, decor: true },
      coral3: { geo: brainCoralGeo(0x9a6aff), max: 160, col: 0, decor: true },
    };
  }
  vegRule(place, blocked, x, z, h, slopeH, rng) {
    const r = rng();
    const dm = Math.hypot(x - M_MANGUE[0], z - M_MANGUE[1]), dj = Math.hypot(x - 70, z - 40);
    if (h < 1.6) {
      if (dm < 46) { if (!blocked(x, z, 1) && r < 0.12) place('mangrove', x, z, 0.9 + rng() * 0.6); else if (r < 0.3) place('reed', x, z, 0.8 + rng() * 0.5); return; }
      if (!blocked(x, z, 1) && r < 0.045) place('palm', x, z, 0.8 + rng() * 0.5);
      return;
    }
    if (blocked(x, z)) { if (!blocked(x, z, -6) && r < 0.06) place('grass', x, z, 0.8 + rng() * 0.6); return; }
    if (slopeH > 2.6 || h > 24) { if (r < 0.12) place('rock', x, z, 0.8 + rng() * 1.6); else if (r < 0.16) place('palm', x, z, 0.8); return; }
    if (dm < 48) { if (r < 0.1) place('mangrove', x, z, 0.9 + rng() * 0.6); else if (r < 0.2) place('reed', x, z, 0.9); else if (r < 0.3) place('fern', x, z, 0.9); return; }
    if (dj < 64) { const k = 1 - dj / 64; if (r < 0.03 * k + 0.01) place('giant', x, z, 1.4 + rng() * 1.2); else if (r < 0.1 * k + 0.02) place('palm', x, z, 1 + rng() * 0.6); else if (r < 0.16) place('banana', x, z, 0.9 + rng() * 0.4); else if (r < 0.32) place('fern', x, z, 0.9 + rng() * 0.6); else if (r < 0.36) place('fl1', x, z, 1); else if (r < 0.5) place('grass', x, z, 1); return; }
    if (r < 0.02) place('palm', x, z, 0.9 + rng() * 0.5);
    else if (r < 0.03) place('round', x, z, 0.9 + rng() * 0.5);
    else if (r < 0.05) place('banana', x, z, 0.8 + rng() * 0.4);
    else if (r < 0.08) place('bush', x, z, 0.7 + rng() * 0.6);
    else if (r < 0.1) place('fern', x, z, 0.8);
    else if (r < 0.11) place('rock', x, z, 0.5 + rng() * 0.8);
    else if (r < 0.32) place('grass', x, z, 0.8 + rng() * 0.6);
    else if (r < 0.36) place(['fl1', 'fl2', 'fl3'][Math.floor(rng() * 3)], x, z, 0.9);
  }
  vegExtras(place) {
    const rng = this.rng;
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; place('palm', Math.sin(a) * 42, 200 + Math.cos(a) * 42, 1.1); }
    // recife: corais na água rasa e na areia molhada
    for (let i = 0; i < 1600; i++) {
      const x = 120 + rng() * 140, z = 110 + rng() * 140, h = this.heightAt(x, z);
      if (h > 0.6 || h < -3.5 || Math.hypot(x, z) > 258) continue;
      const k = rng(); place(k < 0.4 ? 'coral1' : k < 0.75 ? 'coral2' : 'coral3', x, z, 0.8 + rng() * 0.9, false);
    }
    for (let i = 0; i < 400; i++) { const a = rng() * Math.PI * 2, d = 4 + rng() * 22, x = M_LAGOON[0] + Math.sin(a) * d, z = M_LAGOON[1] + Math.cos(a) * d; if (this.heightAt(x, z) < 0.2) place(rng() < 0.5 ? 'coral2' : 'coral3', x, z, 0.6 + rng() * 0.5, false); }
    for (let i = 0; i < 4; i++) place('palm', 232 + Math.sin(i * 1.6) * 5, 96 + Math.cos(i * 1.6) * 5, 1);
  }

  // ---------------- INTERAGÍVEIS ----------------
  nodeList() {
    return this.scatterNodes([
      ['alga_dourada_n', 8, M_LAGOON[0], M_LAGOON[1], 34, -0.9, 3], ['alga_dourada_n', 6, M_MANGUE[0], M_MANGUE[1], 40, -0.9, 3],
      ['naufragio_n', 8, -170, -60, 36, 0.2, 8], ['naufragio_n', 4, 190, -20, 26, 0.2, 8],
      ['coral_n', 8, 160, 160, 40, -0.6, 3], ['coral_n', 4, 10, -100, 30, -0.4, 12],
      ['herb', 4, 70, 40, 40, 1.5, 20], ['wood', 4, 70, 40, 50, 1.5, 20], ['ore', 4, -100, -150, 30, 2, 40],
    ]);
  }
  stationList() { return [['bigorna', 26, 216, 1.5], ['alambique', -28, 206, -1.4], ['bancada', 22, 230, 3], ['fogueira', -6, 224, 0], ['altar_encanto', 8, 182, 0.3], ['bigorna', 180, -24, 0.6]]; }
  fishingList() { return [[-40, 46], [-56, 70], [-150, 104], [14, 262], [-240, -60], [204, 150]]; }
  buildSpecials() {
    this.gate('dg_naufragio', -90, -188);
    this.addSigns([[8, 246, 'Porto Coralino ↑ · Cais ↓'], [-10, 178, 'Manguezal Sussurrante ↖ · Recife Arco-Íris ↗ · Selva ↑'], [48, 86, 'Selva das Palmeiras ↑ · Fossa do Kraken ↓'],
      [24, -40, 'Fossa do Kraken ↓ · Enseada dos Piratas →'], [-60, 40, 'Lagoa Turquesa · Cemitério de Navios ↙'], [-150, -100, 'Gruta das Pérolas ↘ (masmorra)'], [40, -130, 'Farol da Tormenta ↘'], [-4, 252, 'Cais: Capitã Nerissa (viagens)']]);
  }
}

// =====================================================================================
//                                  DESERTO DE SAHRIM
// =====================================================================================
const S_POND = [-22, 180, 12], S_GLASS = [60, 90, 40], S_VILLAGE = [8, 210];
const S_MESAS = [[146, 8, 15, 16], [202, 18, 17, 20], [198, 72, 13, 15], [138, 72, 13, 12], [176, 104, 11, 10], [214, 46, 9, 24]];
export class SahrimWorld extends Isle44 {
  constructor(game) {
    super(game, 'sahrim', SAHRIM_ROADS);
    this.fireflySpot = [S_POND[0], S_POND[1], 3, 40, 0xfff0a0]; this.birdCenter = [0, 160];
    this.blocks = [[0, -150, 36], [-186, -90, 10], [150, -176, 12], [80, -40, 14], [-200, -170, 5], [230, -60, 4]];
  }
  makeTheme() {
    return { skyTop: 0x2f86d8, horizon: 0xffe8c4, bottom: 0xe8c890, fog: 0xf2dcb4, hemiSky: 0xfff0d8, hemiGround: 0xa88a5a, hemi: 1.15, sun: 2.5, sunColor: 0xffe8b8,
      shallow: 0x3ad8c8, deep: 0x1a6a9a, cloud: 0xfff8ec, fogMul: 1.7 };
  }
  makeZones() {
    return [
      { x: S_VILLAGE[0], z: S_VILLAGE[1], r: 30, h: 3.2 }, // vila do Oásis
      { x: 0, z: 234, r: 12, h: 2.6 },                     // cais
      { x: 0, z: -150, r: 46, h: 4 },                      // Grande Pirâmide
      { x: 0, z: -112, r: 10, h: 4 },                      // portão da pirâmide
      { x: -166, z: -104, r: 18, h: 3.6 },                 // arena do Faraó
      { x: 150, z: -150, r: 26, h: 5 },                    // Templo do Sol / Esfinge
      { x: -150, z: 110, r: 28, h: 3.2 },                  // Cidade-Miragem
      { x: -70, z: 20, r: 24, h: 3.6 },                    // Ruínas de Qadesh
      { x: 80, z: -40, r: 22, h: 3.4 },                    // Colossos
      { x: 170, z: 40, r: 12, h: 2.6 },                    // fundo do cânion
    ];
  }
  baseHeight(x, z) {
    const n = this.noise;
    const m = this.coastMask(x, z, 268, [0, 304, 40, 64]);
    const land = 3 + (n.fbm(x * 0.01, z * 0.01, 3) + 0.5) * 3;
    // dunas: cristas longas e curvas
    const w = n.noise(x * 0.004 + 3, z * 0.004);
    const d1 = n.noise(x * 0.014 + w * 1.6, z * 0.007 - w), ridge = (1 - Math.abs(d1)) ** 3;
    let dmask = smoothstep(4, 16, this.roadDist(x, z));
    dmask *= smoothstep(S_GLASS[2] - 6, S_GLASS[2] + 10, Math.hypot(x - S_GLASS[0], z - S_GLASS[1]));
    let h = -9 + (land + ridge * 9 * dmask + 9) * m;
    // Vale dos Reis (paredões) e cânion de mesas
    h += (this.bump(x, z, -208, -96, 40, 24) + this.bump(x, z, -150, -146, 30, 18) + this.bump(x, z, -122, -100, 18, 12) + this.bump(x, z, -214, -40, 26, 12)) * m;
    for (const [mx, mz, r, mh] of S_MESAS) { const d = Math.hypot(x - mx, z - mz) + n.fbm(x * 0.08, z * 0.08, 2) * 3; if (d < r + 3) { const k = 1 - smoothstep(r - 1.5, r + 1.5, d); const t = Math.floor(k * 3) / 3; h = Math.max(h, lerp(h, 3 + mh * (0.55 + 0.45 * t), smoothstep(0, 0.15, k))); } }
    { const dp = Math.hypot(x - S_POND[0], (z - S_POND[1]) * 1.15) + n.fbm(x * 0.06, z * 0.06, 2) * 3; h = lerp(h, -2.0, 1 - smoothstep(S_POND[2] - 4, S_POND[2] + 5, dp)); }
    { const dp = Math.hypot(x + 226, z + 2); h = lerp(h, -1.4, 1 - smoothstep(4, 8, dp)); }
    { const dg = Math.hypot(x - S_GLASS[0], z - S_GLASS[1]); h = lerp(h, 2.6, 1 - smoothstep(S_GLASS[2] - 4, S_GLASS[2] + 6, dg)); }
    return h;
  }
  roadDist(x, z) { let m = Infinity; for (const p of SAHRIM_ROADS) m = Math.min(m, distToPolyline(x, z, p)); return m; }
  terrainColor(c, mx, mz, mh, slope, v) {
    if (mh < -1.0) { c.setHex(0x3a8a8a); return; }
    if (mh < 0.6) { c.setHex(0xc8b080); return; }
    c.setHex(0xecc88a).lerp(TC.setHex(0xe0b070), clamp(v * 0.8 + 0.5, 0, 1));
    if (Math.hypot(mx - S_POND[0], mz - S_POND[1]) < S_POND[2] + 10) c.lerp(TC.setHex(0x8ab84a), 0.65);
    if (Math.hypot(mx + 226, mz + 2) < 14) c.lerp(TC.setHex(0x8ab84a), 0.6);
    const dg = Math.hypot(mx - S_GLASS[0], mz - S_GLASS[1]);
    if (dg < S_GLASS[2]) { c.setHex(0xbfe8f0).lerp(TC.setHex(0xe8fbff), clamp(v + 0.5, 0, 1)); return; }
    let canyon = 0; for (const [x0, z0, r] of S_MESAS) canyon = Math.max(canyon, 1 - smoothstep(r, r + 18, Math.hypot(mx - x0, mz - z0)));
    if (canyon > 0) { const band = (Math.floor(mh * 0.8) & 1) ? 0xc8583a : 0xb84a2a; c.lerp(TC.setHex(band), canyon * 0.9); }
    if (mh > 9 && mx < -110 && mz < -30) c.setHex((Math.floor(mh * 0.6) & 1) ? 0xc8a070 : 0xb89060);
    if (this.isPath(mx, mz) < 2.6 + v) c.setHex(0xd0aa78);
    const pave = (x0, z0, r) => Math.hypot(mx - x0, mz - z0) < r && c.setHex(((Math.floor(mx / 3) + Math.floor(mz / 3)) & 1) ? 0xe0cca0 : 0xd0b888);
    pave(0, -150, 42); pave(150, -150, 22); pave(-70, 20, 18); pave(S_VILLAGE[0], S_VILLAGE[1], 14);
    if (slope < 0.7) c.setHex(0xb88a58).lerp(TC.setHex(0xa0764a), clamp(v + 0.5, 0, 1));
  }
  mapColor(x, z, h, r, g, b) {
    if (h < SEA) return [r * 0.6, g * 0.85, b];
    if (this.isPath(x, z) < 2.5) return [206, 170, 120];
    if (Math.hypot(x - S_GLASS[0], z - S_GLASS[1]) < S_GLASS[2]) return [190, 232, 240];
    if (Math.hypot(x - S_POND[0], z - S_POND[1]) < S_POND[2] + 10) return [130, 180, 80];
    for (const [mx, mz, mr] of S_MESAS) if (Math.hypot(x - mx, z - mz) < mr + 4) return [200, 110, 70];
    if (h > 9 && x < -110 && z < -30) return [196, 150, 100];
    return h > 8 ? [244, 214, 156] : [236, 200, 138];
  }
  farIslandList() { return [[0, 480, 'mares'], [-470, -240, null], [460, -260, null]]; }
  buildWaterSky() {
    super.buildWaterSky();
    // Mar de Vidro: disco brilhante sobre o chão nivelado
    const gm = new THREE.Mesh(new THREE.CircleGeometry(S_GLASS[2] - 3, 40), new THREE.MeshPhongMaterial({ color: 0xd8f6ff, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.45, depthWrite: false }));
    gm.rotation.x = -Math.PI / 2; gm.position.set(S_GLASS[0], 2.66, S_GLASS[1]); this.scene.add(gm); this.glassMat = gm.material;
  }
  extraUpdate(dt) {
    if (this.sunDisk) this.sunDisk.rotation.z += dt * 0.4;
    if (this.eclipse) this.eclipse.rotation.y += dt * 0.6;
    if (this.mirage) { const day = 1 - (this.game.env?.night ?? 0); this.mirage.opacity = (0.12 + day * 0.32) * (0.8 + Math.sin(this.time * 1.7) * 0.2); }
    if (this.glassMat) this.glassMat.opacity = 0.4 + Math.sin(this.time * 0.9) * 0.08;
  }

  buildVillage() {
    const B = new Batcher(), G = new Batcher();
    const [cx, cz] = S_VILLAGE, faceC = (x, z) => Math.atan2(cx - x, cz - z);
    const sand = 0xe8d0a0, clay = 0xd8b080;
    // casas de adobe com telhado plano, ameias e toldos
    const adobe = (x, z, w, d, h, rot, awn) => { const y = this.minH(x, z, Math.max(w, d) / 2); B.setBase(x, y, z, rot); G.setBase(x, y, z, rot);
      B.box(w, h, d, sand, 0, h / 2, 0); B.box(w + 0.3, 0.4, d + 0.3, clay, 0, h + 0.2, 0);
      for (let i = 0; i < Math.floor(w / 1.4); i++) B.box(0.5, 0.5, 0.5, clay, -w / 2 + 0.6 + i * 1.4, h + 0.6, d / 2);
      B.box(1.2, 2.2, 0.1, 0x6a4426, 0, 1.1, d / 2 + 0.05); G.box(0.7, 0.7, 0.06, 0xffd98a, -w * 0.3, h * 0.6, d / 2 + 0.04); G.box(0.7, 0.7, 0.06, 0xffd98a, w * 0.3, h * 0.6, d / 2 + 0.04);
      if (awn) { B.box(w * 0.6, 0.06, 1.6, awn, 0, 2.6, d / 2 + 0.8, -0.25, 0, 0); B.cyl(0.05, 0.05, 2.5, 4, 0x6a4426, -w * 0.28, 1.25, d / 2 + 1.5); B.cyl(0.05, 0.05, 2.5, 4, 0x6a4426, w * 0.28, 1.25, d / 2 + 1.5); }
      this.col.addBox(x, z, w / 2 + 0.2, d / 2 + 0.2, rot); };
    const H = [[-18, 198, 6, 5, 3.6, 0xc83a3a], [-20, 220, 7, 5, 4.2, 0x2a6ab8], [30, 200, 6, 5, 3.4, 0xe8a030], [32, 222, 7, 6, 4.6, 0x3a9a6a], [-4, 234, 5, 4, 3.2, 0x8a3ab8], [20, 236, 6, 4, 3.4, 0xc83a3a], [-8, 188, 5, 4, 3, null]];
    for (const [x, z, w, d, h, awn] of H) adobe(x, z, w, d, h, faceC(x, z), awn);
    // Torre de vigia (Omar) com cúpula
    { const x = 26, z = 182, y = this.heightAt(x, z); B.setBase(x, y, z, 0); B.cyl(2.6, 3, 10, 8, sand, 0, 5, 0); B.cyl(3.1, 3.1, 0.5, 8, clay, 0, 10.2, 0); B.geo(new THREE.SphereGeometry(2.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x3a8ab8, 0, 10.4, 0); B.cone(0.3, 1.6, 6, 0xffd36b, 0, 13.4, 0); this.col.addCircle(x, z, 3); }
    // Poço central e mercado de tapetes
    { const y = this.heightAt(cx, cz); B.setBase(cx, y, cz, 0); B.cyl(1.8, 2, 1.1, 10, 0xc8a878, 0, 0.55, 0); B.cyl(1.4, 1.4, 0.08, 10, 0x3a7ab8, 0, 1.0, 0); for (const s of [-1, 1]) B.box(0.2, 2.6, 0.2, 0x6a4426, s * 1.6, 1.8, 0); B.box(3.6, 0.2, 0.25, 0x6a4426, 0, 3.1, 0); this.col.addCircle(cx, cz, 2); }
    for (const [x, z, c] of [[-6, 204, 0xc83a3a], [10, 222, 0x2a6ab8], [18, 210, 0xe8a030], [-8, 216, 0x8a3ab8]]) { const y = this.heightAt(x, z), r = faceC(x, z); B.setBase(x, y, z, r);
      B.box(2.6, 0.06, 1.8, c, 0, 0.04, 1.6); B.box(2.6, 0.9, 1.2, 0x9a7a54, 0, 0.45, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl(0.06, 0.06, 2.6, 4, 0x6b4426, sx * 1.3, 1.3, sz * 0.6); B.prism(1.5, 0.6, 2.8, c, 0, 2.6, 0, Math.PI / 2);
      for (let k = 0; k < 3; k++) B.ico(0.25, [0xd8883a, 0x9a3a2a, 0xffd36b][k], -0.8 + k * 0.8, 1.1, 0); this.col.addBox(x, z, 1.4, 0.7, r); }
    for (const [x, z] of [[-10, 196], [16, 196], [0, 226], [-14, 210], [24, 212]]) this.lamp(B, G, x, z);
    for (const [x, z] of [[-26, 206], [36, 210], [12, 240]]) this.barrel(B, x, z);
    // camelos de carga (estátua simples) e tendas na margem do oásis
    for (const [x, z, r, c] of [[-38, 194, 0.4, 0xc83a3a], [-44, 172, 1.2, 0xe8d8b0], [-6, 162, 2.4, 0x2a6ab8]]) { const y = this.heightAt(x, z); B.setBase(x, y, z, r); B.prism(4, 2.6, 4.4, c, 0, 0, 0, 0); B.box(0.2, 1.6, 0.2, 0x6a4426, 0, 0.8, 2.2); this.col.addBox(x, z, 2.1, 2.3, r); }
    buildDock(this, B, 0, 238);
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }

  buildLandmarks() {
    const B = new Batcher(), G = new Batcher(), sand = 0xe0c890, sand2 = 0xc8a870, gold = 0xffd36b;
    // Grande Pirâmide: degraus, revestimento liso, ápice de ouro e portal ao sul
    { const x = 0, z = -150, y = this.heightAt(x, z) - 0.3, L = 10; B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      for (let i = 0; i < L; i++) { const s = 60 - i * 6, hh = 4.2; B.box(s, hh, s, i % 2 ? sand : sand2, 0, hh / 2 + i * hh, 0); }
      B.cone(4.2, 5, 4, gold, 0, 44.5, 0, 0, Math.PI / 4, 0); G.ico(0.9, 0xfff0a0, 0, 47.6, 0);
      // portal monumental (a porta é a entrada da masmorra)
      B.box(12, 12, 4, sand2, 0, 6, 31); B.box(7, 9, 0.4, 0x1a120a, 0, 4.5, 33.1); B.box(14, 1.6, 4.6, gold, 0, 12.6, 31);
      for (const s of [-1, 1]) { B.box(1.6, 10, 1.6, sand, s * 7.6, 5, 33.4); B.cone(1.0, 2.6, 4, gold, s * 7.6, 11.3, 33.4, 0, Math.PI / 4, 0); }
      for (let i = 0; i < 6; i++) G.box(0.6, 0.6, 0.1, 0x7af0ff, -2.5 + i, 10.2, 33.05);
      this.col.addBox(x, z, 30, 30, 0); this.col.addBox(x, z + 31, 6, 2, 0);
      // avenida de estátuas de chacal
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const px = s * 9, pz = z + 44 + i * 9, py = this.heightAt(px, pz); B.setBase(px, py, pz, s > 0 ? -Math.PI / 2 : Math.PI / 2);
        B.box(1.6, 1.4, 3.4, sand2, 0, 0.7, 0); B.box(1.2, 1.6, 2.4, 0x2a2a30, 0, 2.2, -0.3); B.box(0.9, 1.1, 1.2, 0x2a2a30, 0, 3.4, 0.9); for (const e of [-1, 1]) B.cone(0.18, 0.7, 4, 0x2a2a30, e * 0.3, 4.2, 0.9); B.box(0.5, 0.3, 0.8, gold, 0, 3.2, 1.6); this.col.addBox(px, pz, 0.9, 1.8, 0); }
      this.light(0xffd38a, 20, 40, 0, y + 6, z + 36);
    }
    // Vale dos Reis: portas de tumbas nos paredões e o sarcófago do Faraó
    { for (const [tx, tz, r] of [[-188, -84, Math.PI / 2], [-184, -112, Math.PI / 2], [-150, -128, 0.1], [-134, -96, -Math.PI / 2]]) { const ty = this.heightAt(tx, tz); B.setBase(tx, ty, tz, r); G.setBase(tx, ty, tz, r);
        B.box(6, 7, 1.2, sand2, 0, 3.5, 0); B.box(3.2, 5, 0.3, 0x14100a, 0, 2.5, 0.5); B.box(6.6, 1, 1.6, gold, 0, 7.2, 0); G.box(1.2, 0.5, 0.05, 0x7af0ff, 0, 6.2, 0.62); this.col.addBox(tx, tz, 3, 0.8, r); }
      const ax = -166, az = -104, ay = this.heightAt(ax, az); B.setBase(ax, ay, az, 0.2); G.setBase(ax, ay, az, 0.2);
      for (let i = 0; i < 8; i++) { const a = i * 0.785; B.cyl(0.8, 0.9, 6, 8, sand, Math.sin(a) * 17, 3, Math.cos(a) * 17); B.box(2, 0.6, 2, gold, Math.sin(a) * 17, 6.2, Math.cos(a) * 17); }
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; this.col.addCircle(ax + Math.sin(a) * 17, az + Math.cos(a) * 17, 1); }
      G.cyl(5, 5, 0.06, 20, 0xffc84a, 0, 0.05, 0);
    }
    // Templo do Sol: colunata, disco solar dourado e a estátua da Esfinge
    { const x = 150, z = -150, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.box(36, 1, 30, sand2, 0, 0.5, 0);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; if (Math.cos(a) > 0.9) continue; const px = Math.sin(a) * 15, pz = Math.cos(a) * 13; B.cyl(0.9, 1, 9, 10, sand, px, 5.5, pz); B.box(2.4, 0.8, 2.4, gold, px, 10.3, pz); this.col.addCircle(x + px, z + pz, 1.1); }
      B.box(18, 14, 4, sand, 0, 7, -24); B.box(20, 1.4, 4.6, gold, 0, 14.6, -24); this.col.addBox(x, z - 24, 9, 2, 0);
      const disk = new THREE.Mesh(mergeColored([[new THREE.CylinderGeometry(4.5, 4.5, 0.6, 24), 0xffc84a, makeMatrix(0, 0, 0, Math.PI / 2)], ...Array.from({ length: 12 }, (_, i) => [new THREE.ConeGeometry(0.7, 2.6, 4), 0xffe08a, makeMatrix(Math.sin(i * 0.5236) * 6, Math.cos(i * 0.5236) * 6, 0, 0, 0, -i * 0.5236)])]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x8a5a10, flatShading: true }));
      disk.position.set(x, y + 22, z - 21.6); this.scene.add(disk); this.sunDisk = disk;
      this.light(0xffc84a, 26, 50, x, y + 14, z - 14);
      // esfinge de pedra (estátua) ao lado do templo
      const sx = x + 26, sz = z - 6, sy = this.heightAt(sx, sz); B.setBase(sx, sy, sz, -0.3);
      B.box(5, 3, 11, sand2, 0, 1.5, 0); B.box(4.2, 5, 4, sand, 0, 5, 3.6); B.box(3.2, 3.2, 3, sand, 0, 8.6, 4.4); B.box(5.4, 3.4, 0.6, 0x3a6ab8, 0, 8.6, 3.1); B.box(1.6, 0.8, 4, sand2, 1.6, 0.4, 7); B.box(1.6, 0.8, 4, sand2, -1.6, 0.4, 7);
      this.col.addBox(sx, sz, 2.8, 6, -0.3);
    }
    // Ruínas de Qadesh: muros partidos, arco e obelisco caído
    { const x = -70, z = 20, y = this.heightAt(x, z);
      for (const [wx, wz, len, rot, hh] of [[-14, -10, 12, 0, 5], [12, -12, 10, 0.3, 3], [-16, 10, 9, Math.PI / 2, 4], [14, 12, 8, 1.2, 2.6], [0, -18, 6, 0.9, 6]]) { B.setBase(x + wx, y, z + wz, rot); B.box(1.4, hh, len, sand2, 0, hh / 2, 0); for (let k = 0; k < len / 2.6; k++) B.box(1.5, 0.6, 1.2, sand, 0, hh + 0.3 - (k % 2) * 0.6, -len / 2 + 1 + k * 2.6); this.col.addBox(x + wx, z + wz, 0.8, len / 2, rot); }
      B.setBase(x, y, z - 4, 0); for (const s of [-1, 1]) B.box(1.6, 8, 1.6, sand, s * 4, 4, 0); B.box(10, 1.6, 1.8, sand, 0, 8.6, 0); this.col.addCircle(x - 4, z - 4, 1); this.col.addCircle(x + 4, z - 4, 1);
      B.setBase(x + 8, y, z + 4, 0.6); B.box(1.6, 1.6, 12, sand2, 0, 0.8, 0); B.cone(1.1, 2, 4, gold, 0, 0.8, 7, Math.PI / 2, Math.PI / 4, 0); this.col.addBox(x + 8, z + 4, 0.9, 6, 0.6);
    }
    // Colossos de Areia: dois reis sentados meio enterrados e uma cabeça caída
    { for (const [cx, cz, r] of [[68, -54, 0.3], [94, -52, -0.3]]) { const cy = this.heightAt(cx, cz) - 1.5; B.setBase(cx, cy, cz, r);
        B.box(6, 6, 6, sand2, 0, 3, 0); B.box(5, 9, 4, sand, 0, 10, -0.6); B.box(2.6, 3, 2.6, sand, 0, 16, 0.2); B.box(3.6, 3.6, 0.5, 0x3a6ab8, 0, 16.4, -1); B.box(1.6, 1.4, 5, sand2, -1.6, 6.7, 1.6); B.box(1.6, 1.4, 5, sand2, 1.6, 6.7, 1.6);
        this.col.addBox(cx, cz, 3.2, 3.2, r); }
      const hx = 82, hz = -28, hy = this.heightAt(hx, hz); B.setBase(hx, hy, hz, 1.1); B.box(3.4, 3, 3.4, sand, 0, 1.2, 0, 0, 0, 0.5); B.box(4.2, 4, 0.6, 0x3a6ab8, 0, 1.6, -1.6, 0, 0, 0.5); this.col.addCircle(hx, hz, 2.6);
    }
    // Cidade-Miragem: prédios translúcidos que tremulam (sem colisão — é uma miragem!)
    { const M = new Batcher(); const x0 = -150, z0 = 110;
      for (let i = 0; i < 12; i++) { const a = i * 0.52, r = 10 + (i % 3) * 6, px = x0 + Math.sin(a) * r, pz = z0 + Math.cos(a) * r, py = this.heightAt(px, pz), hh = 5 + (i * 7) % 8;
        M.setBase(px, py, pz, a); M.box(4, hh, 4, 0xfff0e0, 0, hh / 2, 0); if (i % 3 === 0) M.geo(new THREE.SphereGeometry(2, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x9fe8ff, 0, hh, 0); else M.box(4.4, 0.5, 4.4, 0xffe8c0, 0, hh + 0.25, 0); }
      M.setBase(x0, this.heightAt(x0, z0), z0, 0); M.cyl(1.4, 2, 18, 8, 0xfff0e0, 0, 9, 0); M.geo(new THREE.SphereGeometry(2.4, 10, 6), 0xffd36b, 0, 19, 0); M.cone(0.4, 3, 6, 0xffd36b, 0, 22, 0);
      const mm = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.35, depthWrite: false, flatShading: true, emissive: 0x403020 });
      const mesh = M.build(mm, { cast: false, receive: false }); if (mesh) this.scene.add(mesh); this.mirage = mm;
    }
    // Segredos: Tumba do Escriba, Pedra do Eclipse, Oásis Perdido
    { const x = -200, z = -170, y = this.heightAt(x, z); B.setBase(x, y, z, 0.7); B.box(5, 3, 4, sand2, 0, 1.5, 0); B.prism(5, 1.6, 4.4, sand, 0, 3, 0, Math.PI / 2); B.box(1.6, 2.2, 0.2, 0x14100a, 0, 1.1, 2.05); this.col.addBox(x, z, 2.6, 2.1, 0.7); }
    { const x = 230, z = -60, y = this.heightAt(x, z); B.setBase(x, y, z, 0); B.box(1.6, 7, 1.2, 0x1a1420, 0, 3.5, 0); G.setBase(x, y, z, 0); G.ico(0.5, 0xffd36b, 0, 7.6, 0); this.col.addCircle(x, z, 1.2);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 4, 28), new THREE.MeshBasicMaterial({ color: 0xffc84a })); ring.position.set(x, y + 5, z); this.scene.add(ring); this.eclipse = ring; }
    // ossadas e caravana abandonada
    { const x = 110, z = 140, y = this.heightAt(x, z); B.setBase(x, y, z, 0.8); B.box(2.2, 0.9, 3.6, 0x8a6a48, 0, 0.9, 0, 0, 0, 0.3); B.cyl(0.55, 0.55, 0.15, 10, 0x5b3a22, 1.3, 0.5, 1.2, 0, 0, Math.PI / 2); B.prism(2.4, 1.2, 3.6, 0xd8c8a0, 0, 1.8, 0, 0); this.col.addBox(x, z, 1.3, 1.9, 0.8); }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }

  vegTypes() {
    return {
      palm: { geo: palmGeo(), max: 220, col: 0.4 },
      dry: { geo: dryBushGeo(), max: 700, col: 0 },
      dead: { geo: deadTreeGeo(0x6a5038), max: 90, col: 0.5 },
      rock: { geo: rockGeo(0xc89a6a), max: 520, col: 1 },
      redrock: { geo: rockGeo(0xb8583a), max: 260, col: 1 },
      grass: { geo: grassGeo(0xb8b060), max: 1400, col: 0 },
      green: { geo: grassGeo(0x6ab84a), max: 900, col: 0 },
      bush: { geo: bushGeo(0x5a9a3a), max: 160, col: 0 },
      reed: { geo: reedGeo(), max: 220, col: 0 },
      fl1: { geo: flowerGeo(0xff5a3a), max: 200, col: 0 },
      bone: { geo: boneGeo(), max: 60, col: 0, decor: true },
      glass: { geo: glassShardGeo(), max: 320, col: 0.4 },
    };
  }
  vegRule(place, blocked, x, z, h, slopeH, rng) {
    const r = rng();
    const dp = Math.hypot(x - S_POND[0], z - S_POND[1]), dlost = Math.hypot(x + 226, z + 2);
    if (h < 1.2) { if ((dp < S_POND[2] + 8 || dlost < 12) && r < 0.3) place('reed', x, z, 0.9 + rng() * 0.4); return; }
    if (dp < S_POND[2] + 22 || dlost < 18) { if (blocked(x, z)) return; if (r < 0.08) place('palm', x, z, 1 + rng() * 0.6); else if (r < 0.14) place('bush', x, z, 0.9); else if (r < 0.4) place('green', x, z, 1); else if (r < 0.44) place('fl1', x, z, 0.9); return; }
    if (blocked(x, z)) return;
    const dg = Math.hypot(x - S_GLASS[0], z - S_GLASS[1]);
    if (dg < S_GLASS[2] + 2) { if (r < 0.03) place('glass', x, z, 0.8 + rng() * 1.4); return; }
    let canyon = false; for (const [x0, z0, rr] of S_MESAS) if (Math.hypot(x - x0, z - z0) < rr + 20) canyon = true;
    if (canyon) { if (r < 0.04) place('redrock', x, z, 0.8 + rng() * 1.6); else if (r < 0.06) place('dry', x, z, 0.8); return; }
    if (slopeH > 2.6) { if (r < 0.08) place('rock', x, z, 0.8 + rng() * 1.4); return; }
    if (r < 0.004) place('dead', x, z, 0.9 + rng() * 0.5);
    else if (r < 0.03) place('dry', x, z, 0.7 + rng() * 0.6);
    else if (r < 0.04) place('rock', x, z, 0.5 + rng() * 1.2);
    else if (r < 0.042) place('bone', x, z, 0.8 + rng() * 0.6);
    else if (r < 0.07) place('grass', x, z, 0.7 + rng() * 0.5);
  }
  vegExtras(place) { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; place('palm', S_POND[0] + Math.sin(a) * 15, S_POND[1] + Math.cos(a) * 15, 1.1 + (i % 3) * 0.15); } for (let i = 0; i < 5; i++) place('palm', -226 + Math.sin(i * 1.3) * 8, -2 + Math.cos(i * 1.3) * 8, 1); }
  nodeList() {
    return this.scatterNodes([
      ['tamareira_n', 8, S_POND[0], S_POND[1], 30, 0.8, 8], ['tamareira_n', 3, -226, -2, 14, 0.5, 8],
      ['vidro_n', 10, S_GLASS[0], S_GLASS[1], 36, 1.5, 6],
      ['ouro_n', 6, -166, -96, 40, 2, 30], ['ouro_n', 4, 170, 40, 40, 1.5, 30],
      ['ore', 4, 150, -110, 30, 2, 20], ['herb', 3, -150, 110, 26, 1.5, 10],
    ]);
  }
  stationList() { return [['bigorna', 34, 204, 1.6], ['alambique', -28, 214, -1.4], ['bancada', 18, 244, 3], ['fogueira', -12, 226, 0], ['altar_encanto', 4, 192, 0], ['bigorna', -60, 30, 0.6]]; }
  fishingList() { return [[-22, 166], [-34, 182], [-10, 190], [-224, -4], [24, 262]]; }
  buildSpecials() {
    this.gate('dg_piramide', 0, -114);
    this.addSigns([[8, 246, 'Oásis de Zahra ↑ · Cais ↓'], [4, 160, 'Ruínas de Qadesh ↖ · Mar de Vidro ↗ · Cidade-Miragem ←'], [-60, 0, 'Grande Pirâmide ↘ · Vale dos Reis ↙'],
      [60, 130, 'Mar de Vidro ↓ · Cânion Escarlate →'], [8, -100, 'Grande Pirâmide (masmorra) ↑'], [100, -70, 'Templo do Sol ↘ · Colossos ↖'], [-4, 250, 'Cais: Omar (viagens)']]);
  }
}

// =====================================================================================
//                                  PICOS DE AERIS
// =====================================================================================
// [x, z, raio, altura] — planaltos que flutuam sobre o mar de nuvens
const A_PLAT = [
  [0, 210, 48, 2.4], [-30, 92, 40, 9], [0, -40, 50, 15], [0, -92, 22, 15], [-150, 120, 42, 11], [160, 130, 40, 17], [-170, -40, 34, 13], [160, -110, 38, 20],
  [-90, -170, 30, 24], [60, -200, 24, 28], [70, 70, 18, 10], [226, 30, 12, 14], [-232, 60, 12, 12], [-20, -238, 16, 19], [96, -150, 16, 22], [-110, 40, 16, 11], [-60, -72, 16, 14],
];
const A_CLOUD = -7;
function aerisNominal(x, z) { let best = null, bd = Infinity; for (const p of A_PLAT) { const d = Math.hypot(x - p[0], z - p[1]) / p[2]; if (d < bd) { bd = d; best = p; } } return best[3]; }
const A_SEGS = []; for (const road of AERIS_ROADS) for (let i = 0; i < road.length - 1; i++) A_SEGS.push([road[i], road[i + 1], aerisNominal(...road[i]), aerisNominal(...road[i + 1])]);
export class AerisWorld extends Isle44 {
  constructor(game) {
    super(game, 'aeris', AERIS_ROADS);
    this.fireflySpot = [-150, 120, 12, 60, 0xffd8f8]; this.birdCenter = [0, 60];
    this.birdMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.blocks = [[0, -96, 14], [168, 144, 8], [-170, -48, 8], [-90, -176, 8], [60, -206, 6], [160, -116, 6]];
  }
  growHeight(x, z, h) { return h; }
  makeTheme() {
    return { skyTop: 0x3a7ae8, horizon: 0xf0f6ff, bottom: 0xffffff, fog: 0xe6eefc, hemiSky: 0xf4f8ff, hemiGround: 0x9aa8c8, hemi: 1.25, sun: 2.3, sunColor: 0xfff4e0,
      shallow: 0xffffff, deep: 0xd8e4f8, cloud: 0xffffff, fogMul: 1.6 };
  }
  makeZones() {
    return [
      { x: 0, z: 206, r: 30, h: 2.6 },     // Porto Celeste
      { x: 0, z: -40, r: 30, h: 15 },      // pátio da Cidadela
      { x: 0, z: -90, r: 14, h: 15 },      // portão da Cidadela das Estrelas
      { x: 168, z: 144, r: 16, h: 17 },    // arena do Rei-Grifo
      { x: 164, z: -124, r: 16, h: 20 },   // arena de Tempestarion
      { x: -170, z: -40, r: 16, h: 13 },   // Forja Estelar
      { x: -90, z: -170, r: 12, h: 24 },   // Observatório
      { x: 60, z: -200, r: 12, h: 28 },    // Trono dos Ventos
      { x: -150, z: 120, r: 16, h: 11 },   // Jardins
    ];
  }
  baseHeight(x, z) {
    const n = this.noise;
    let h = A_CLOUD;
    const gk = this.grow > 1 ? this.grow : 1; // 4.6: cada platô flutuante ficou maior (no mesmo lugar)
    for (const [px, pz, r0, ph] of A_PLAT) {
      const r = r0 * gk;
      const d = Math.hypot(x - px, z - pz); if (d > r * 1.2) continue;
      const dd = d + n.fbm(x * 0.03 + px, z * 0.03 + pz, 2) * r * 0.16;
      const k = 1 - smoothstep(r * 0.8, r, dd); if (k <= 0) continue;
      const top = ph + n.fbm(x * 0.025, z * 0.025, 3) * 3 + Math.max(0, n.fbm(x * 0.05 + 9, z * 0.05, 2)) * 3;
      h = Math.max(h, lerp(A_CLOUD - 2, top, Math.min(1, k * 1.6)));
    }
    // pontes naturais de rocha ao longo dos caminhos
    for (const [[ax, az], [bx, bz], ha, hb] of A_SEGS) {
      const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz; let t = ((x - ax) * vx + (z - az) * vz) / L2; t = clamp(t, 0, 1);
      const d = Math.hypot(x - (ax + vx * t), z - (az + vz * t)); if (d > 9) continue;
      const target = lerp(ha, hb, smoothstep(0, 1, t)) + 0.2;
      h = Math.max(h, lerp(A_CLOUD - 2, target, 1 - smoothstep(3.6, 8.5, d)));
    }
    return h;
  }
  terrainColor(c, mx, mz, mh, slope, v) {
    if (mh < A_CLOUD + 2.5) { c.setHex(0xd8e0f0); return; }
    if (slope < 0.62) { c.setHex(0x9a98b0).lerp(TC.setHex(0x7a7a94), clamp(v + 0.5, 0, 1)); return; }
    c.setHex(0x8ad87a).lerp(TC.setHex(0x6ac8a0), clamp(v * 0.8 + 0.5, 0, 1));
    if (Math.hypot(mx + 150, mz - 120) < 40) c.lerp(TC.setHex(0xc8f0a0), 0.4);
    if (Math.hypot(mx + 30, mz - 92) < 38) c.lerp(TC.setHex(0xa8d8f0), 0.45);
    if (Math.hypot(mx - 160, mz - 130) < 38) c.lerp(TC.setHex(0xc8b880), 0.55);
    if (Math.hypot(mx - 160, mz + 110) < 36) c.lerp(TC.setHex(0x8a8aa8), 0.55);
    if (this.isPath(mx, mz) < 2.6 + v) c.setHex(0xf0e8d8);
    const pave = (x0, z0, r) => Math.hypot(mx - x0, mz - z0) < r && c.setHex(((Math.floor(mx / 3) + Math.floor(mz / 3)) & 1) ? 0xf4f0e8 : 0xe0dcd4);
    pave(0, -40, 26); pave(0, -92, 12); pave(0, 206, 16); pave(-170, -40, 12); pave(60, -200, 10);
  }
  mapColor(x, z, h, r, g, b) {
    if (h < A_CLOUD + 2.5) return [236, 242, 252];
    if (this.isPath(x, z) < 2.5) return [240, 232, 216];
    return [140, 210, 130];
  }
  farIslandList() { return []; }
  buildWaterSky() {
    super.buildWaterSky();
    // ilhotas flutuantes distantes e tufos de nuvem sobre o mar
    const B = new Batcher(); this.floaters = [];
    for (let i = 0; i < 16; i++) { const a = i * 0.39 + this.rng() * 0.2, r = 300 + this.rng() * 120, x = Math.sin(a) * r, z = Math.cos(a) * r, y = 10 + this.rng() * 40, s = 6 + this.rng() * 14;
      B.setBase(x, y, z, a); B.cyl(s, s * 0.9, s * 0.3, 7, 0x8ad87a, 0, 0, 0); B.cone(s * 0.9, s * 1.6, 7, 0x8a88a0, 0, -s, 0, Math.PI, 0, 0); if (i % 3 === 0) B.cone(s * 0.4, s * 0.8, 6, 0xffffff, s * 0.3, s * 0.5, 0); }
    const far = B.build(vcMat, { cast: false, receive: false }); this.scene.add(far);
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4, flatShading: true, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 26; i++) { const g = mergeColored(Array.from({ length: 4 }, (_, j) => [new THREE.IcosahedronGeometry(4 + this.rng() * 5, 0), 0xffffff, makeMatrix(j * 5 - 8, this.rng() * 2, this.rng() * 5 - 2, 0, 0, 0, 1, 0.5, 1)]));
      const m = new THREE.Mesh(g, cm); let x, z; do { x = (this.rng() - 0.5) * 560; z = (this.rng() - 0.5) * 560; } while (this.baseHeight(x, z) > A_CLOUD + 2);
      m.position.set(x, SEA + 0.5, z); m.userData.p = this.rng() * 6; this.scene.add(m); this.floaters.push(m); }
  }
  extraUpdate(dt) {
    for (const f of this.floaters || []) f.position.y = SEA + 0.5 + Math.sin(this.time * 0.4 + f.userData.p) * 0.4;
    for (const r of this.windRings || []) r.rotation.z += dt * r.userData.s;
    if (this.storm) { this.storm.rotation.y += dt * 0.5; this.flashT = (this.flashT ?? 3) - dt; if (this.flashT < 0) { this.flashT = 2 + Math.random() * 5; this.flash.intensity = 120; } this.flash.intensity *= Math.exp(-dt * 10); }
    for (const s of this.motes || []) { s.rotation.y += dt * 0.6; s.position.y = s.userData.y + Math.sin(this.time * 1.2 + s.userData.p) * 0.6; }
    if (this.spire) this.spire.rotation.y += dt * 0.8;
  }

  buildVillage() {
    const B = new Batcher(), G = new Batcher(), white = 0xf4f0e8, blue = 0x4a7ad8, gold = 0xffd36b;
    const cx = 0, cz = 206, faceC = (x, z) => Math.atan2(cx - x, cz - z);
    for (const [x, z, o] of [[-24, 196, {}], [-24, 216, { w: 7 }], [24, 196, {}], [24, 216, { w: 7 }], [-12, 182, { w: 5 }], [12, 182, { w: 5 }]]) this.house(B, G, x, z, faceC(x, z), { wall: white, roof: blue, shutter: gold, chimney: false, planter: true, ...o });
    // Mirante central com cata-vento de cristal
    { const y = this.heightAt(cx, cz); B.setBase(cx, y, cz, 0); G.setBase(cx, y, cz, 0);
      B.cyl(5, 5.4, 0.6, 16, 0xe0dcd4, 0, 0.3, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; B.cyl(0.25, 0.3, 5, 6, white, Math.sin(a) * 4, 2.8, Math.cos(a) * 4); } B.cyl(5, 5, 0.4, 16, white, 0, 5.4, 0); B.cone(5.6, 3, 16, blue, 0, 7.1, 0);
      G.geo(new THREE.OctahedronGeometry(0.8, 0), 0x9fe8ff, 0, 9.4, 0); for (let i = 0; i < 6; i++) this.col.addCircle(cx + Math.sin(i * 1.047) * 4, cz + Math.cos(i * 1.047) * 4, 0.4); }
    for (const [x, z] of [[-10, 206], [10, 206], [0, 222], [0, 190], [-6, 236], [6, 236]]) this.lamp(B, G, x, z);
    for (const [x, z] of [[-32, 206], [32, 206]]) this.barrel(B, x, z);
    // Cais aéreo: plataforma sobre as nuvens e um dirigível ancorado
    buildDock(this, B, 0, 236);
    { const [dx, dz] = this.dockPos, y = 1.1; B.setBase(dx - 9, y, dz + 2, 0);
      B.geo(new THREE.SphereGeometry(3.2, 12, 8), 0xe8d8c0, 0, 8, 0, 0, 0, 0, 1, 1, 2.6); for (let i = 0; i < 5; i++) B.box(0.1, 6.4, 0.2, 0x8a6a48, 0, 8, -6 + i * 3, 0, 0, Math.PI / 2);
      B.box(2.4, 1.4, 5, 0x8a5a3a, 0, 3.2, 0); for (const s of [-1, 1]) for (const t of [-1, 1]) B.cyl(0.04, 0.04, 3.2, 3, 0x6a4a30, s * 1.1, 5.2, t * 2.2);
      B.box(0.1, 2, 2.6, 0xc83a3a, 0, 8, -9, 0, 0, 0); B.box(2.6, 2, 0.1, 0xc83a3a, 0, 8, -9);
      this.col.addBox(dx - 9, dz + 2, 1.3, 2.6, 0); }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }

  buildLandmarks() {
    const B = new Batcher(), G = new Batcher(), white = 0xf4f0e8, white2 = 0xdcd8d0, blue = 0x4a7ad8, gold = 0xffd36b;
    this.windRings = []; this.motes = [];
    // Cidadela de Aeris: muralha circular, torres com cúpulas azuis, torre central e o portão das estrelas ao norte
    { const cx = 0, cz = -40, y = 15, R = 30;
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; if (Math.cos(a) > 0.93 || Math.cos(a) < -0.93) continue; const x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R; B.setBase(x, y, z, a); B.box(10, 6, 1.6, white2, 0, 3, 0); B.box(10.4, 0.6, 2, white, 0, 6.3, 0); for (let k = -2; k <= 2; k++) B.box(1, 1, 1, white, k * 2, 7.1, 0); this.col.addBox(x, z, 5, 0.9, a); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6, x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R; B.setBase(x, y, z, 0); B.cyl(3, 3.4, 14, 10, white, 0, 7, 0); B.cyl(3.4, 3.4, 0.6, 10, gold, 0, 14.2, 0); B.geo(new THREE.SphereGeometry(3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), blue, 0, 14.4, 0); B.cone(0.3, 3, 6, gold, 0, 18.6, 0); this.col.addCircle(x, z, 3.4); }
      // torre central (sem colisão no térreo aberto: arcos)
      B.setBase(cx, y, cz - 6, 0); G.setBase(cx, y, cz - 6, 0);
      for (let i = 0; i < 8; i++) { const a = i * 0.785; B.cyl(0.6, 0.7, 8, 8, white, Math.sin(a) * 6, 4, Math.cos(a) * 6); this.col.addCircle(cx + Math.sin(a) * 6, cz - 6 + Math.cos(a) * 6, 0.8); }
      B.cyl(7, 7, 1, 16, white2, 0, 8.5, 0); B.cyl(4, 5, 18, 12, white, 0, 18, 0); B.cyl(4.6, 4.6, 0.8, 12, gold, 0, 27.4, 0); B.cone(4.6, 12, 12, blue, 0, 34, 0);
      G.cyl(5, 5, 0.06, 24, 0x9fe8ff, 0, 0.05, 0);
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(2, 0), new THREE.MeshBasicMaterial({ color: 0xbff0ff })); sp.position.set(cx, y + 43, cz - 6); this.scene.add(sp); this.spire = sp;
      this.light(0xbff0ff, 34, 70, cx, y + 20, cz - 6);
      // portão das estrelas (masmorra) no fundo do pátio
      const gx = 0, gz = -94; B.setBase(gx, y, gz, 0); G.setBase(gx, y, gz, 0);
      B.box(20, 16, 6, white2, 0, 8, -3); for (const s of [-1, 1]) { B.cyl(2.4, 2.8, 22, 10, white, s * 10, 11, -3); B.cone(2.8, 6, 10, blue, s * 10, 25, -3); }
      B.box(7, 10, 0.4, 0x1a1a3a, 0, 5, 0.1); G.box(6, 9, 0.1, 0x6a5aff, 0, 5, 0.35); for (let i = 0; i < 9; i++) G.ico(0.18, 0xffffff, -2.4 + (i % 3) * 2.4, 2 + Math.floor(i / 3) * 3, 0.45);
      this.col.addBox(gx, gz - 3, 10, 3, 0); this.col.addCircle(gx - 10, gz - 3, 2.8); this.col.addCircle(gx + 10, gz - 3, 2.8);
    }
    // Ninho dos Grifos: ninho gigante de galhos, ovos e penas
    { const x = 168, z = 152, y = this.heightAt(x, z); B.setBase(x, y, z, 0);
      B.geo(new THREE.TorusGeometry(9, 2.2, 6, 18), 0x8a6a40, 0, 1.2, 0, Math.PI / 2, 0, 0); B.geo(new THREE.TorusGeometry(10.5, 1.2, 5, 18), 0x6a5030, 0, 0.6, 0, Math.PI / 2, 0.3, 0);
      for (let i = 0; i < 3; i++) B.ico(1.1, [0xf4ecd8, 0xd8e8f8, 0xf0d8a8][i], Math.sin(i * 2.1) * 9, 3.2, Math.cos(i * 2.1) * 9, 1, 1.35, 1);
      for (let i = 0; i < 6; i++) { const a = i * 1.047; B.box(0.5, 0.06, 4, 0xfff4e0, Math.sin(a) * 13, 0.3, Math.cos(a) * 13, 0, a, 0.3); }
      for (let i = 0; i < 14; i++) { const a = i * 0.449; this.col.addCircle(x + Math.sin(a) * 9.5, z + Math.cos(a) * 9.5, 2.2, y + 3); }
    }
    // Templo da Tempestade: pilares com para-raios, nuvem negra girando e relâmpagos
    { const x = 160, z = -110, y = this.heightAt(x, z);
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, px = x + Math.sin(a) * 18, pz = z - 14 + Math.cos(a) * 18, py = this.heightAt(px, pz); B.setBase(px, py, pz, a); G.setBase(px, py, pz, a);
        B.cyl(1, 1.2, 10, 8, 0x6a6a8a, 0, 5, 0); B.box(2.4, 0.6, 2.4, 0x4a4a6a, 0, 10.3, 0); B.cyl(0.06, 0.06, 4, 4, 0xc8c8d8, 0, 12.6, 0); G.ico(0.3, 0x9fe8ff, 0, 14.7, 0); this.col.addCircle(px, pz, 1.2); }
      B.setBase(x, y, z - 28, 0); B.box(14, 10, 4, 0x5a5a7a, 0, 5, 0); B.prism(4.6, 4, 15, 0x3a3a5a, 0, 10, 0, Math.PI / 2); this.col.addBox(x, z - 28, 7, 2, 0);
      const st = new THREE.Mesh(mergeColored(Array.from({ length: 9 }, (_, i) => [new THREE.IcosahedronGeometry(5 + (i % 3) * 2, 0), 0x3a3a52, makeMatrix(Math.sin(i * 0.7) * 10, (i % 2) * 2, Math.cos(i * 0.7) * 10, 0, 0, 0, 1, 0.5, 1)])), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.9 }));
      st.position.set(x, y + 34, z - 14); this.scene.add(st); this.storm = st;
      this.flash = this.light(0xbff0ff, 0, 90, x, y + 26, z - 14);
    }
    // Forja Estelar: bigorna de meteoro, chaminés e brasas azuis
    { const x = -170, z = -48, y = this.heightAt(x, z); B.setBase(x, y, z, 0.4); G.setBase(x, y, z, 0.4);
      B.box(14, 7, 9, 0x6a6a7a, 0, 3.5, -6); B.prism(10, 3.4, 15, 0x3a3a5a, 0, 7, -6, Math.PI / 2); for (const s of [-1, 1]) B.cyl(1, 1.3, 10, 8, 0x4a4a5a, s * 5, 9, -8);
      B.box(3, 1.4, 1.6, 0x2a2a3a, 0, 0.7, 2); B.box(4, 0.8, 1.8, 0x5a5a8a, 0, 1.8, 2); G.box(4.4, 0.2, 2.4, 0x6ab8ff, 0, 1.0, -1.6); G.box(6, 4, 0.1, 0x6ab8ff, 0, 2, -1.45);
      this.col.addBox(x, z, 7.4, 4.8, 0.4); this.light(0x6ab8ff, 22, 30, x, y + 4, z + 2);
    }
    // Observatório Astral: cúpula com telescópio e anéis armilares
    { const x = -90, z = -176, y = this.heightAt(x, z); B.setBase(x, y, z, 0.5); G.setBase(x, y, z, 0.5);
      B.cyl(7, 7.6, 6, 14, white, 0, 3, 0); B.geo(new THREE.SphereGeometry(7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x3a4a8a, 0, 6, 0); B.cyl(0.9, 1.3, 9, 8, 0xc8a050, 2, 11, 0, 0, 0, -0.7); B.box(1.6, 2.6, 0.3, 0x3a2a1c, 0, 1.3, 7.4);
      this.col.addCircle(x, z, 7.6);
      for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(3 + i, 0.08, 4, 32), new THREE.MeshBasicMaterial({ color: [0xffd36b, 0x9fe8ff, 0xd8a8ff][i] })); ring.position.set(x + 12, y + 6, z + 6); ring.rotation.set(i * 0.9, i * 0.5, 0); ring.userData.s = 0.5 + i * 0.4; this.scene.add(ring); this.windRings.push(ring); }
    }
    // Trono dos Ventos: trono no pico e anéis de vento
    { const x = 60, z = -204, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      for (let i = 0; i < 3; i++) B.box(9 - i * 2, 0.8, 7 - i * 1.6, white2, 0, 0.4 + i * 0.8, -1 + i * 0.6); B.box(4, 1.4, 3, white, 0, 3, 0.4); B.box(4, 9, 1, white, 0, 7, -1); for (const s of [-1, 1]) B.box(0.8, 2.4, 3, white, s * 2.2, 4.3, 0.4);
      B.box(4.4, 0.6, 1.2, gold, 0, 11.6, -1); G.ico(0.8, 0x9fe8ff, 0, 13, -1); this.col.addBox(x, z, 4.5, 3.6, 0);
      for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(9 + i * 3, 0.12, 4, 40), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.6 })); ring.position.set(x, y + 8 + i * 3, z); ring.rotation.x = Math.PI / 2 + (i - 1) * 0.2; ring.userData.s = 0.6 - i * 0.5; this.scene.add(ring); this.windRings.push(ring); }
    }
    // Jardins Suspensos: arcos de flores, fontes que caem nas nuvens
    { const x = -150, z = 120, y = this.heightAt(x, z);
      for (let i = 0; i < 6; i++) { const a = i * 1.047, px = x + Math.sin(a) * 14, pz = z + Math.cos(a) * 14, py = this.heightAt(px, pz); B.setBase(px, py, pz, a);
        B.geo(new THREE.TorusGeometry(2.6, 0.3, 5, 10, Math.PI), white, 0, 0, 0); for (let k = 0; k < 6; k++) B.ico(0.35, [0xff9ad8, 0xffd36b, 0xb88aff][k % 3], Math.cos(k * 0.6) * 2.6, Math.sin(k * 0.6) * 2.6, 0.2); this.col.addCircle(px + Math.cos(a) * 2.6, pz - Math.sin(a) * 2.6, 0.4); this.col.addCircle(px - Math.cos(a) * 2.6, pz + Math.sin(a) * 2.6, 0.4); }
      B.setBase(x, y, z, 0); B.cyl(3.6, 4, 0.8, 14, white, 0, 0.4, 0); B.cyl(3, 3, 0.1, 14, 0x9fe8ff, 0, 0.82, 0); B.cyl(0.6, 0.8, 2.6, 8, white, 0, 1.8, 0); this.col.addCircle(x, z, 4);
      const fm = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
      for (const [fx, fz, r] of [[-188, 128, 1.4], [-160, 158, 0.2]]) { const fy = this.heightAt(fx, fz); const f = new THREE.Mesh(new THREE.PlaneGeometry(3, fy - A_CLOUD), fm); f.position.set(fx, (fy + A_CLOUD) / 2, fz); f.rotation.y = r; this.scene.add(f); }
    }
    // Ponte do Arco-Íris: faixas coloridas brilhantes sobre a ponte natural
    { const [[ax, az], [bx, bz]] = [[70, 160], [70, 70]]; const cols = [0xff5a5a, 0xffa84a, 0xffe84a, 0x6ae86a, 0x5ab8ff, 0xa86aff];
      for (let i = 0; i < 24; i++) { const t = i / 23, x = lerp(ax, bx, t), z = lerp(az, bz, t), y = this.heightAt(x, z); G.setBase(x, y, z, 0); cols.forEach((c, k) => G.box(0.5, 0.05, 4.2, c, -1.5 + k * 0.6, 0.08, 0)); }
      for (const [x, z] of [[70, 160], [70, 70]]) { const y = this.heightAt(x, z); B.setBase(x, y, z, 0); for (const s of [-1, 1]) { B.cyl(0.4, 0.5, 5, 8, white, s * 3.4, 2.5, 0); G.ico(0.45, 0xffe84a, s * 3.4, 5.4, 0); this.col.addCircle(x + s * 3.4, z, 0.5); } }
    }
    // Bosque de Cristal: anel de menires
    { const x = -40, z = 84; for (let i = 0; i < 7; i++) { const a = i * 0.9, px = x + Math.sin(a) * 9, pz = z + Math.cos(a) * 9, py = this.heightAt(px, pz); G.setBase(px, py, pz, a); G.geo(new THREE.OctahedronGeometry(0.9, 0), 0xc8e8ff, 0, 2, 0, 0, 0, 0, 0.6, 2.4, 0.6); this.col.addCircle(px, pz, 0.6); } }
    // Segredos: Sino dos Ventos, Cratera da Estrela, Ilhota Errante
    { const x = -232, z = 60, y = this.heightAt(x, z); B.setBase(x, y, z, 0); for (const s of [-1, 1]) B.box(0.4, 5, 0.4, white, s * 1.6, 2.5, 0); B.box(3.6, 0.4, 0.5, white, 0, 5.1, 0); B.cyl(0.5, 0.9, 1.4, 8, gold, 0, 4.1, 0); this.col.addCircle(x, z, 1.8); }
    { const x = -20, z = -238, y = this.heightAt(x, z); G.setBase(x, y, z, 0); G.geo(new THREE.OctahedronGeometry(1.2, 0), 0xfff0a0, 0, 1.4, 0, 0.3, 0.5, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; G.geo(new THREE.OctahedronGeometry(0.3, 0), 0xffe08a, Math.sin(a) * 3, 0.3, Math.cos(a) * 3); } this.col.addCircle(x, z, 1.2); this.light(0xfff0a0, 14, 20, x, y + 3, z); }
    { const x = 226, z = 30, y = this.heightAt(x, z); B.setBase(x, y, z, 0); B.cyl(0.08, 0.08, 4, 4, 0x6a4a30, 0, 2, 0); B.box(0.05, 1.2, 1.8, 0x4a7ad8, 0, 3.4, 0.9); }
    // poeira estelar flutuante
    for (let i = 0; i < 18; i++) { const p = A_PLAT[i % A_PLAT.length]; const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), glowMat(i % 2 ? 0xbff0ff : 0xffe8a0, 2)); const yy = p[3] + 6 + (i % 4); m.position.set(p[0] + Math.sin(i) * p[2] * 0.4, yy, p[1] + Math.cos(i) * p[2] * 0.4); m.userData = { y: yy, p: i }; this.scene.add(m); this.motes.push(m); }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }

  vegTypes() {
    return {
      cloudtree: { geo: cloudTreeGeo(0xffd8ec), max: 220, col: 0.6 },
      cloudtree2: { geo: cloudTreeGeo(0xd8e8ff), max: 200, col: 0.6 },
      crystal: { geo: crystalTreeGeo(), max: 160, col: 0.6 },
      pine: { geo: pineGeo(0x3a8a6a), max: 200, col: 0.55 },
      round: { geo: roundTreeGeo(0x6ac86a), max: 200, col: 0.6 },
      bush: { geo: bushGeo(0x6ab86a), max: 300, col: 0 },
      rock: { geo: rockGeo(0xb8b8c8), max: 360, col: 1 },
      grass: { geo: grassGeo(0x8ad87a), max: 3000, col: 0 },
      fl1: { geo: skyFlowerGeo(0xffb8e8), max: 600, col: 0 },
      fl2: { geo: skyFlowerGeo(0xbfe0ff), max: 500, col: 0 },
      fl3: { geo: skyFlowerGeo(0xffe08a), max: 400, col: 0 },
    };
  }
  vegRule(place, blocked, x, z, h, slopeH, rng) {
    if (h < A_CLOUD + 3) return;
    const r = rng();
    if (blocked(x, z)) { if (!blocked(x, z, -6) && r < 0.06) place('grass', x, z, 0.8 + rng() * 0.6); return; }
    if (slopeH > 3) { if (r < 0.1) place('rock', x, z, 0.7 + rng() * 1.4); return; }
    if (Math.hypot(x + 30, z - 92) < 38) { if (r < 0.05) place('crystal', x, z, 0.9 + rng() * 0.8); else if (r < 0.08) place('cloudtree2', x, z, 1); else if (r < 0.2) place('fl2', x, z, 1); else if (r < 0.4) place('grass', x, z, 0.9); return; }
    if (Math.hypot(x + 150, z - 120) < 40) { if (r < 0.04) place('cloudtree', x, z, 1 + rng() * 0.5); else if (r < 0.24) place(['fl1', 'fl2', 'fl3'][Math.floor(rng() * 3)], x, z, 1 + rng() * 0.4); else if (r < 0.4) place('grass', x, z, 0.9); return; }
    if (r < 0.018) place('cloudtree', x, z, 0.9 + rng() * 0.6);
    else if (r < 0.03) place('cloudtree2', x, z, 0.9 + rng() * 0.5);
    else if (r < 0.04) place('pine', x, z, 0.9 + rng() * 0.5);
    else if (r < 0.05) place('round', x, z, 0.9 + rng() * 0.4);
    else if (r < 0.07) place('bush', x, z, 0.8);
    else if (r < 0.08) place('rock', x, z, 0.6 + rng());
    else if (r < 0.34) place('grass', x, z, 0.8 + rng() * 0.6);
    else if (r < 0.4) place(['fl1', 'fl2', 'fl3'][Math.floor(rng() * 3)], x, z, 0.9);
  }
  vegExtras(place) { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; place('cloudtree', Math.sin(a) * 34, 206 + Math.cos(a) * 30, 1.1); } }
  nodeList() {
    return this.scatterNodes([
      ['flor_celeste_n', 10, -150, 120, 36, 5, 30], ['flor_celeste_n', 4, -30, 92, 30, 5, 30],
      ['minerio_estelar_n', 8, -170, -40, 30, 8, 40], ['minerio_estelar_n', 4, -90, -170, 24, 8, 40],
      ['cristal_nuvem_n', 8, -30, 92, 34, 5, 30], ['cristal_nuvem_n', 4, 160, -110, 30, 10, 40],
      ['herb', 3, 160, 130, 30, 8, 40], ['wood', 3, -150, 120, 30, 5, 30],
    ]);
  }
  stationList() { return [['bigorna', 26, 206, 1.5], ['alambique', -26, 206, -1.5], ['bancada', 20, 228, 3], ['fogueira', -8, 226, 0], ['altar_encanto', 0, 186, 0], ['bigorna', -160, -34, 0.4]]; }
  fishingList() { return [[24, 262], [-24, 262], [-198, 128], [96, 70]]; }
  buildSpecials() {
    this.gate('dg_cidadela', 0, -84);
    this.addSigns([[8, 240, 'Porto Celeste ↑ · Cais ↓'], [6, 166, 'Bosque de Cristal ↑ · Jardins ↖ · Ninho dos Grifos ↗'], [-12, 0, 'Cidadela de Aeris ↑'], [-60, -40, 'Forja Estelar ←'],
      [60, -60, 'Templo da Tempestade ↘'], [-140, -96, 'Observatório Astral ↘'], [120, -160, 'Trono dos Ventos ↙'], [74, 120, 'Ponte do Arco-Íris'], [-4, 246, 'Cais: Guardiã Ione (viagens)']]);
  }
}

// =====================================================================================
//                                  NEXUS DOS HERÓIS
// =====================================================================================
export const NEXUS_ROADS = [
  [[0, 140], [0, 90], [0, 40]], [[0, 40], [-56, 52]], [[0, 40], [56, 52]], [[0, 40], [-58, 0]], [[0, 40], [58, 0]], [[0, 40], [0, -46]],
  [[58, 0], [92, -40]], [[-58, 0], [-96, -64]], [[56, 52], [110, 70]],
];
const N_RIFT = [-96, -64];
export class NexusWorld extends Isle44 {
  constructor(game) {
    super(game, 'nexus', NEXUS_ROADS);
    this.fireflySpot = [N_RIFT[0], N_RIFT[1], 4, 50, 0xc89bff]; this.birdCenter = [0, 40];
    this.blocks = [[0, -80, 40], [TRIAL_PORTAL.x, TRIAL_PORTAL.z, 8], [N_RIFT[0], N_RIFT[1], 26], [110, 70, 8]];
  }
  makeTheme() {
    return { skyTop: 0x2a3a8a, horizon: 0xf0c8d8, bottom: 0x9a8ac8, fog: 0xd8c8e8, hemiSky: 0xece4ff, hemiGround: 0x5a5a7a, hemi: 1.2, sun: 2.1, sunColor: 0xffead0,
      shallow: 0x6ae0e8, deep: 0x2a3a9a, cloud: 0xfff0f8, fogMul: 1.2 };
  }
  makeZones() {
    return [
      { x: 0, z: 40, r: 34, h: 4 }, { x: -56, z: 52, r: 14, h: 4 }, { x: 56, z: 52, r: 14, h: 4 }, { x: -58, z: 0, r: 18, h: 4 }, { x: 58, z: 0, r: 14, h: 4 },
      { x: 0, z: -80, r: 42, h: 4 }, { x: 92, z: -44, r: 14, h: 4 }, { x: 0, z: 124, r: 14, h: 3 }, { x: 0, z: 88, r: 14, h: 4 },
    ];
  }
  baseHeight(x, z) {
    const n = this.noise;
    const m = this.coastMask(x, z, 180, [0, 198, 30, 50]);
    const land = 3.5 + (n.fbm(x * 0.015, z * 0.015, 3) + 0.5) * 2.5;
    let h = -9 + (land + 9) * m;
    h += (this.bump(x, z, 110, 70, 26, 12) + this.bump(x, z, -130, 40, 30, 8) + this.bump(x, z, 120, -110, 34, 10)) * m;
    h -= this.bump(x, z, N_RIFT[0], N_RIFT[1], 30, 2.6) * m;
    return h;
  }
  terrainColor(c, mx, mz, mh, slope, v) {
    if (mh < -1.2) { c.setHex(0x3a6a8a); return; }
    if (mh < 1.4 + v * 0.4) { c.setHex(0xe0d4b8); return; }
    c.setHex(0x6ab86a).lerp(TC.setHex(0x4a9a5a), clamp(v * 0.8 + 0.5, 0, 1));
    const dr = Math.hypot(mx - N_RIFT[0], mz - N_RIFT[1]);
    if (dr < 32) { c.lerp(TC.setHex(0x3a2a4a), 1 - smoothstep(10, 32, dr)); const crack = Math.abs(Math.sin(Math.atan2(mz - N_RIFT[1], mx - N_RIFT[0]) * 5 + dr * 0.15)); if (crack < 0.08 && dr < 26) c.setHex(0xb07bff); return; }
    const dc = Math.hypot(mx - COLISEUM.x, mz - COLISEUM.z);
    if (dc < COLISEUM.r) { c.setHex(0xe0c890).lerp(TC.setHex(0xd0b070), clamp(v + 0.5, 0, 1)); return; }
    if (this.isPath(mx, mz) < 3 + v * 0.5 || Math.hypot(mx, mz - 40) < 30 || (dc < 42 && dc > 34)) { c.setHex(((Math.floor(mx / 2.5) + Math.floor(mz / 2.5)) & 1) ? 0xd8d0c8 : 0xc8c0b8); return; }
    if (slope < 0.72) c.setHex(0x8a8a92);
  }
  mapColor(x, z, h, r, g, b) {
    if (h < SEA) return [r * 0.6, g * 0.8, b];
    if (Math.hypot(x - N_RIFT[0], z - N_RIFT[1]) < 26) return [90, 60, 120];
    if (Math.hypot(x - COLISEUM.x, z - COLISEUM.z) < COLISEUM.r + 8) return [200, 180, 140];
    if (this.isPath(x, z) < 3 || Math.hypot(x, z - 40) < 30) return [214, 206, 198];
    return [110, 180, 110];
  }
  farIslandList() { return [[0, 330, 'eldoria'], [-340, -60, 'mares'], [300, -200, 'sahrim'], [260, 240, null]]; }
  extraUpdate(dt) {
    if (this.portal) { this.portal.rotation.z += dt * 1.2; this.portal2.rotation.z -= dt * 2; }
    for (const s of this.shards || []) { const u = s.userData; u.a += dt * u.s; s.position.set(N_RIFT[0] + Math.cos(u.a) * u.r, u.y + Math.sin(this.time * 1.5 + u.p) * 0.8, N_RIFT[1] + Math.sin(u.a) * u.r); s.rotation.y += dt; }
    for (const f of this.braziers || []) f.scale.y = 1 + Math.sin(this.time * 9 + f.userData.p) * 0.15;
    if (this.riftLight) this.riftLight.intensity = 26 + Math.sin(this.time * 2.3) * 8;
    // offline: o campeão do Coliseu se desfaz depois de 12 minutos (online quem cuida é o servidor)
    if ((this.chalT = (this.chalT || 0) + dt) > 2) {
      this.chalT = 0; const g = this.game, t = performance.now();
      for (const e of [...(g.enemies?.list || [])]) if (e.chalUntil && t > e.chalUntil && !g.net?.playing) { g.enemies.removeDynamic(e); g.ui.toast('O tempo do desafio acabou. O eco se desfez no Coliseu.'); }
    }
  }
  buildVillage() {
    const B = new Batcher(), G = new Batcher(), stone = 0xd8d0c8, stone2 = 0xb8b0a8, gold = 0xffd36b, roofB = 0x3a4a9a;
    // Praça dos Heróis: estátua do herói e espelho d'água
    { const x = 0, z = 40, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.cyl(9, 9.4, 0.7, 24, stone2, 0, 0.35, 0); B.cyl(8.2, 8.2, 0.1, 24, 0x5ad8e8, 0, 0.72, 0);
      B.box(4, 3, 4, stone, 0, 1.5, 0); B.box(4.6, 0.5, 4.6, gold, 0, 3.2, 0);
      const bronze = 0xc8a060; B.box(0.7, 2.2, 0.7, bronze, -0.5, 4.6, 0); B.box(0.7, 2.2, 0.7, bronze, 0.5, 4.6, 0); B.box(2.0, 2.6, 1.2, bronze, 0, 7, 0); B.ico(0.75, bronze, 0, 8.9, 0);
      B.box(0.5, 2.2, 0.5, bronze, 1.3, 8.4, 0, 0, 0, -0.4); B.box(0.25, 4.4, 0.12, 0xe8e8f0, 2.1, 11.2, 0, 0, 0, -0.2); B.box(1.2, 0.2, 0.3, gold, 1.75, 9.2, 0, 0, 0, -0.2);
      B.box(0.5, 2.0, 0.5, bronze, -1.3, 6.6, 0.3, 0.3, 0, 0.2); B.box(2.2, 3.2, 0.12, 0x8a1a2a, 0, 6.4, -0.75, -0.15, 0, 0);
      G.ico(0.5, 0xfff0a0, 2.5, 13.4, 0); this.col.addCircle(x, z, 3);
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.785, bx = x + Math.sin(a) * 12, bz = z + Math.cos(a) * 12; B.setBase(bx, y, bz, a); B.cyl(0.15, 0.18, 8, 6, 0x5a5a62, 0, 4, 0); B.box(0.08, 3.6, 2, [0x2a9a9a, 0xe8a030, 0x9fd8ff, 0xc83a3a][i], 0, 5.8, 1.05); this.col.addCircle(bx, bz, 0.3); }
      for (let i = 0; i < 8; i++) { const a = i * 0.785, bx = x + Math.sin(a) * 20, bz = z + Math.cos(a) * 20; if (Math.abs(Math.sin(a)) < 0.2 || Math.abs(Math.cos(a)) < 0.2) continue; B.setBase(bx, y, bz, a); B.box(3, 0.5, 0.9, 0x8a6a48, 0, 0.6, 0); B.box(0.3, 0.6, 0.8, stone2, -1.2, 0.3, 0); B.box(0.3, 0.6, 0.8, stone2, 1.2, 0.3, 0); this.col.addBox(bx, bz, 1.5, 0.5, a); }
      this.light(0xfff0d0, 20, 40, x, y + 10, z);
    }
    // Taverna do Último Brinde (2 andares) com mesas do lado de fora
    { const x = -56, z = 52, rot = Math.atan2(56, -12); this.house(B, G, x, z, rot, { w: 11, d: 8, h: 5.4, roofH: 3.4, wall: 0xe8d4b0, roof: 0x8a3a2a, chimney: true, planter: true });
      const y = this.heightAt(x, z); B.setBase(x, y, z, rot); G.setBase(x, y, z, rot); B.box(0.1, 1.2, 2.2, 0x6a4426, 0, 4.8, 4.4); G.box(0.12, 0.8, 1.6, 0xffd36b, 0, 4.8, 4.5);
      for (const [tx, tz] of [[-4, 8], [0, 9], [4, 8]]) { B.cyl(0.9, 0.9, 0.12, 8, 0x8a6a48, tx, 1.0, tz); B.cyl(0.12, 0.15, 1, 5, 0x6a4426, tx, 0.5, tz); this.col.addCircle(x + tx * Math.cos(rot) + tz * Math.sin(rot), z - tx * Math.sin(rot) + tz * Math.cos(rot), 0.9); } }
    // Salão dos Campeões: colunata com troféus
    { const x = 56, z = 52, y = this.heightAt(x, z), rot = Math.atan2(-56, -12); B.setBase(x, y, z, rot); G.setBase(x, y, z, rot);
      B.box(14, 1, 10, stone2, 0, 0.5, 0); B.box(12, 7, 7, stone, 0, 4.5, -1); B.prism(9, 3, 15, stone, 0, 8, -0.5, Math.PI / 2); B.box(14, 0.6, 10, gold, 0, 8.1, -0.5);
      for (let i = 0; i < 6; i++) B.cyl(0.5, 0.55, 7, 8, 0xf0ece4, -6 + i * 2.4, 4.5, 3.8); B.box(3, 4.6, 0.2, 0x3a2a1c, 0, 3.3, 2.55);
      for (let i = 0; i < 3; i++) { G.cyl(0.3, 0.2, 0.8, 6, gold, -3.6 + i * 3.6, 9.4, 4); G.ico(0.3, gold, -3.6 + i * 3.6, 10, 4); }
      this.col.addBox(x, z, 7, 4.2, rot); }
    // Mercado dos Heróis: barracas em círculo
    { for (let i = 0; i < 8; i++) { const a = i * 0.785, x = -58 + Math.sin(a) * 12, z = Math.cos(a) * 12, y = this.heightAt(x, z), r = a + Math.PI; B.setBase(x, y, z, r);
        const c = [0xc83a3a, 0x2a6ab8, 0xe8a030, 0x3a9a6a, 0x8a3ab8, 0x2a9a9a, 0xe8604a, 0xffc84a][i];
        B.box(3, 1, 1.6, 0x8a6a48, 0, 0.5, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl(0.07, 0.07, 2.6, 4, 0x5b3a22, sx * 1.4, 1.3, sz * 0.75); B.prism(1.9, 0.7, 3.2, c, 0, 2.6, 0, Math.PI / 2);
        for (let k = 0; k < 3; k++) B.ico(0.24, [0xff6a3a, 0x7ad8ff, 0xffd36b][(k + i) % 3], -0.8 + k * 0.8, 1.15, 0); this.col.addBox(x, z, 1.6, 0.9, r); }
      const y = this.heightAt(-58, 0); B.setBase(-58, y, 0, 0); B.cyl(1.4, 1.6, 4, 8, stone, 0, 2, 0); G.setBase(-58, y, 0, 0); G.ico(0.8, 0x9fe8ff, 0, 4.8, 0); this.col.addCircle(-58, 0, 1.6); }
    // Forja do Nexus
    { const x = 62, z = 0, y = this.heightAt(x, z), rot = -Math.PI / 2; this.house(B, G, x + 4, z, rot, { w: 9, d: 7, wall: 0x9a948a, roof: 0x3a3a44, chimney: true });
      B.setBase(x - 4, y, z, rot); G.setBase(x - 4, y, z, rot); B.box(2, 1.2, 1, 0x3a3a40, 0, 0.6, 0); B.box(2.6, 0.5, 1.1, 0x5a5a62, 0, 1.4, 0); G.box(3, 0.1, 2, 0xff8a3a, 0, 0.05, -3);
      this.col.addBox(x - 4, z, 1.3, 0.8, rot); }
    // Píer, lampiões e caminho até a praça
    buildDock(this, B, 0, 136);
    for (const [x, z] of [[-6, 120], [6, 120], [-6, 96], [6, 96], [-6, 72], [6, 72], [-16, 24], [16, 24], [-20, 52], [20, 52], [-4, -20], [4, -20], [-30, 4], [30, 4], [76, -20], [-76, -30]]) this.lamp(B, G, x, z);
    // arco de boas-vindas
    { const y = this.heightAt(0, 104); B.setBase(0, y, 104, 0); G.setBase(0, y, 104, 0); for (const s of [-1, 1]) { B.box(1.6, 9, 1.6, stone, s * 6, 4.5, 0); this.col.addCircle(s * 6, 104, 1); } B.box(14, 1.8, 2, stone, 0, 9.6, 0); B.box(8, 1.2, 0.2, roofB, 0, 9.6, 1.05); G.box(6, 0.5, 0.1, gold, 0, 9.6, 1.15); }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }
  buildLandmarks() {
    const B = new Batcher(), G = new Batcher(), stone = 0xd8d0c8, stone2 = 0xa8a098, gold = 0xffd36b;
    this.braziers = [];
    // Coliseu dos Ecos: anel de muralhas com arcos, arquibancadas e portão sul
    { const { x: cx, z: cz, r: R } = COLISEUM, y = this.heightAt(cx, cz), seg = 28, W = R + 3;
      for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; const gateS = Math.cos(a) > 0.97; const x = cx + Math.sin(a) * W, z = cz + Math.cos(a) * W, len = (2 * Math.PI * W) / seg + 0.3;
        B.setBase(x, y, z, a);
        if (gateS) { B.box(len, 2, 2, stone, 0, 8, 0); continue; }
        B.box(len, 9, 2, stone, 0, 4.5, 0); B.box(len * 0.55, 4, 2.1, 0x2a2420, 0, 2, 0); B.box(len + 0.2, 0.6, 2.4, gold, 0, 9.2, 0);
        for (let t = 0; t < 4; t++) B.box(len, 1.2, 2.2, stone2, 0, 0.6 + t * 1.6, 2 + t * 2.2);
        this.col.addBox(x, z, len / 2, 1.2, a); this.col.addBox(x + Math.sin(a) * 5.4, z + Math.cos(a) * 5.4, len / 2, 3.6, a); }
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, x = cx + Math.sin(a) * (R - 1.5), z = cz + Math.cos(a) * (R - 1.5); B.setBase(x, y, z, 0); B.cyl(0.6, 0.8, 3, 8, 0x4a4a52, 0, 1.5, 0); B.cyl(1.0, 0.7, 0.6, 8, 0x4a4a52, 0, 3.2, 0); this.col.addCircle(x, z, 0.8);
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.8, 6), new THREE.MeshBasicMaterial({ color: 0xff9a3a })); f.position.set(x, y + 4.2, z); f.userData.p = i; this.scene.add(f); this.braziers.push(f); }
      G.setBase(cx, y, cz, 0); G.geo(new THREE.RingGeometry(9, 9.4, 40), 0xffd36b, 0, 0.06, 0, -Math.PI / 2, 0, 0); G.geo(new THREE.RingGeometry(3, 3.3, 24), 0xffd36b, 0, 0.06, 0, -Math.PI / 2, 0, 0);
      // camarote com o estandarte do Nexus (norte)
      B.setBase(cx, y, cz - W - 6, 0); B.box(12, 12, 6, stone, 0, 6, 0); B.box(13, 1, 7, gold, 0, 12.4, 0); B.box(0.1, 6, 4, 0x3a4a9a, 0, 6, 3.05, 0, Math.PI / 2, 0); this.col.addBox(cx, cz - W - 6, 6, 3, 0);
      this.light(0xffb060, 26, 60, cx, y + 8, cz);
    }
    // Portal das Provações: anel de pedra rúnica em pé com o vórtice
    { const { x, z } = TRIAL_PORTAL, y = this.heightAt(x, z), rot = Math.atan2(58 - x, 0 - z); B.setBase(x, y, z, rot); G.setBase(x, y, z, rot);
      B.box(12, 1, 6, stone2, 0, 0.5, 0); B.geo(new THREE.TorusGeometry(4.6, 0.8, 6, 20), 0x5a5a6a, 0, 5.6, 0); for (let i = 0; i < 10; i++) { const a = i * 0.628; G.box(0.4, 0.4, 0.2, 0xc89bff, Math.sin(a) * 4.6, 5.6 + Math.cos(a) * 4.6, 0.8); }
      for (const s of [-1, 1]) { B.box(1.6, 3, 1.6, stone2, s * 5, 1.5, 0); this.col.addCircle(x + s * 5 * Math.cos(rot), z - s * 5 * Math.sin(rot), 1.1); }
      const p1 = new THREE.Mesh(new THREE.CircleGeometry(4, 24), new THREE.MeshBasicMaterial({ color: 0x8a5aff, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
      const p2 = new THREE.Mesh(new THREE.RingGeometry(1, 3.6, 5, 1), new THREE.MeshBasicMaterial({ color: 0xe8d8ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
      for (const p of [p1, p2]) { p.position.set(x, y + 5.6, z); p.rotation.y = rot; this.scene.add(p); } p2.position.y += 0.01;
      this.portal = p1; this.portal2 = p2; this.light(0xa87aff, 24, 30, x, y + 5, z);
    }
    // Fenda dos Eventos: cristais do vazio, pedras flutuando ao redor
    { const [x, z] = N_RIFT, y = this.heightAt(x, z);
      for (let i = 0; i < 16; i++) { const a = i * 0.39 + 0.2, r = 18 + (i % 4) * 2.5, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, py = this.heightAt(px, pz); G.setBase(px, py, pz, a); G.geo(new THREE.OctahedronGeometry(0.9 + (i % 3) * 0.4, 0), i % 2 ? 0xb07bff : 0x5a3aa8, 0, 1.4, 0, 0.2, 0, 0.3, 0.6, 2.4, 0.6); this.col.addCircle(px, pz, 0.8); }
      G.setBase(x, y, z, 0); G.geo(new THREE.RingGeometry(4, 5, 30), 0xb07bff, 0, 0.08, 0, -Math.PI / 2, 0, 0);
      this.shards = []; const sm = new THREE.MeshLambertMaterial({ color: 0x4a3a5a, flatShading: true });
      for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + (i % 3) * 0.6, 0), sm); m.userData = { a: i * 0.63, r: 10 + (i % 4) * 3, s: 0.15 + (i % 3) * 0.08, y: y + 5 + (i % 5) * 1.5, p: i }; this.scene.add(m); this.shards.push(m); }
      this.riftLight = this.light(0xb07bff, 30, 50, x, y + 4, z);
    }
    // Mirante das Ilhas (segredo): torre com luneta
    { const x = 110, z = 70, y = this.heightAt(x, z); B.setBase(x, y, z, 0); B.cyl(2.4, 2.8, 6, 8, stone, 0, 3, 0); B.cyl(3, 3, 0.4, 8, stone2, 0, 6.2, 0); for (let i = 0; i < 8; i++) B.box(0.5, 1, 0.5, stone, Math.sin(i * 0.785) * 2.8, 6.9, Math.cos(i * 0.785) * 2.8); B.cyl(0.25, 0.35, 2.4, 8, 0xc8a050, 0.6, 7.4, -0.6, 0.6, 0, 0); this.col.addCircle(x, z, 2.8); }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }
  vegTypes() {
    return {
      round: { geo: roundTreeGeo(0x5aae5a), max: 200, col: 0.6 },
      cherry: { geo: roundTreeGeo(0xffa8d0), max: 120, col: 0.6 },
      pine: { geo: pineGeo(0x3a7a5a), max: 120, col: 0.55 },
      bush: { geo: bushGeo(0x4a9a4a), max: 300, col: 0 },
      rock: { geo: rockGeo(0x9a9aa4), max: 200, col: 1 },
      grass: { geo: grassGeo(0x6ac25a), max: 2200, col: 0 },
      fl1: { geo: flowerGeo(0xff7ab8), max: 300, col: 0 },
      fl2: { geo: flowerGeo(0xffe14d), max: 300, col: 0 },
      fl3: { geo: flowerGeo(0xb07bff), max: 300, col: 0 },
      palm: { geo: palmGeo(), max: 60, col: 0.4 },
    };
  }
  vegRule(place, blocked, x, z, h, slopeH, rng) {
    const r = rng();
    if (h < 1.6) { if (!blocked(x, z, 1) && r < 0.03) place('palm', x, z, 0.9); return; }
    if (blocked(x, z)) return;
    if (slopeH > 2.6) { if (r < 0.1) place('rock', x, z, 0.8 + rng()); return; }
    if (r < 0.02) place('round', x, z, 0.9 + rng() * 0.5);
    else if (r < 0.03) place('cherry', x, z, 0.9 + rng() * 0.4);
    else if (r < 0.036) place('pine', x, z, 1 + rng() * 0.4);
    else if (r < 0.06) place('bush', x, z, 0.8);
    else if (r < 0.065) place('rock', x, z, 0.6 + rng() * 0.6);
    else if (r < 0.3) place('grass', x, z, 0.8 + rng() * 0.6);
    else if (r < 0.34) place(['fl1', 'fl2', 'fl3'][Math.floor(rng() * 3)], x, z, 0.9);
  }
  vegExtras(place) { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; place('cherry', Math.sin(a) * 36, 40 + Math.cos(a) * 36, 1.15); } }
  nodeList() { return this.scatterNodes([['herb', 4, -120, 60, 30, 2, 20], ['wood', 4, 120, -100, 30, 2, 20], ['ore', 4, 120, -110, 26, 4, 30], ['prata', 3, -130, 40, 24, 4, 30]]); }
  stationList() { return [['bigorna', 54, -6, -1.57], ['bancada', 54, 8, -1.57], ['alambique', -44, 14, 0.8], ['fogueira', -46, 64, 0], ['altar_encanto', 44, 64, 0]]; }
  fishingList() { return [[-16, 156], [18, 158], [-150, 60], [140, 40]]; }
  buildSpecials() {
    const game = this.game;
    // Portal das Provações: abre a tela de configuração (sistemas do Nexus)
    { const { x, z } = TRIAL_PORTAL; this.addInteractable({ kind: 'dungeon', pos: new THREE.Vector3(x, this.heightAt(x, z) + 1, z), radius: 5, marker: true, label: () => 'Portal das Provações (masmorra personalizada)', enabled: () => true, interact: () => (game.ui.openTrial ? game.ui.openTrial() : game.enterDungeon('dg_provacao')) }); }
    // Coliseu: pedestal do desafio no centro da arena
    { const { x, z } = COLISEUM, y = this.heightAt(x, z); const B = new Batcher(); B.setBase(x, y, z, 0); B.cyl(1.2, 1.5, 1.2, 8, 0x4a4a52, 0, 0.6, 0); B.box(1.4, 0.3, 1.4, 0xffd36b, 0, 1.35, 0); this.scene.add(B.build()); this.col.addCircle(x, z, 1.4);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: 0xff7a5a })); orb.position.set(x, y + 2.3, z); this.scene.add(orb); this.animated.push((dt) => { orb.rotation.y += dt * 2; });
      this.addInteractable({ kind: 'challenge', pos: new THREE.Vector3(x, y + 1, z), radius: 3.2, marker: true, label: () => 'Pedestal do Desafio (Coliseu dos Ecos)', enabled: () => true, interact: () => (game.ui.openColiseum ? game.ui.openColiseum() : game.ui.toast('Fale com Garrick para desafiar um campeão.', 'gold')) }); }
    this.addSigns([[8, 112, 'Nexus dos Heróis ↑ · Píer ↓'], [-12, 62, 'Taverna do Último Brinde ←'], [12, 62, 'Salão dos Campeões →'], [-26, 14, 'Mercado dos Heróis ← · Fenda dos Eventos ↙'],
      [26, 14, 'Forja do Nexus → · Portal das Provações ↘'], [6, -40, 'Coliseu dos Ecos ↑'], [-70, -36, 'Fenda dos Eventos — chefes de evento aparecem aqui'], [-4, 146, 'Píer: Ilan (viagens)']]);
  }
}
