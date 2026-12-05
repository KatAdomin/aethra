// eldoria_world.js — Continente de Eldoria (Atualização 4.0, níveis 40–50).
// Um continente bem maior que as ilhas (760 m de lado): campos dourados, florestas de árvores gigantes,
// montanhas nevadas, a capital Valedouro, a Fortaleza de Arvend, as Ruínas de Calther, a Torre do Horizonte
// e o Trono da Coroa Antiga. Estende World e só redefine o que é seu.
import * as THREE from './lib/three.module.min.js';
import { World, SEA } from './world.js';
import { smoothstep, lerp, clamp, distToPolyline } from './utils.js';
import { Batcher, mergeColored, makeMatrix, vcMat, glowMat, pineGeo, roundTreeGeo, bushGeo, rockGeo, grassGeo, flowerGeo, mushroomGeo } from './models.js';
import { CHESTS, CHEST_POS, ELDORIA_ROADS } from './data.js';
import { buildDock, giantTreeGeo, reedGeo } from './islands.js';

const addB = (world, B, material, opts) => { const m = B.build(material, opts); if (m) world.scene.add(m); return m; };
const glowBasic = () => new THREE.MeshBasicMaterial({ vertexColors: true });

const RIVER = [[-112, 104], [-84, 122], [-60, 140], [-44, 176], [-32, 236], [-38, 300], [-44, 360]];
const LAKE = [-150, 170, 28];
const FIELDS = [130, 170, 62], FOREST = [-170, -40, 92], GROVE = [-250, 70, 46], VALE = [200, 40, 52];

function wheatGeo() {
  const parts = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 0.18; parts.push([new THREE.CylinderGeometry(0.02, 0.03, 1.1, 3), 0xc8a040, makeMatrix(Math.sin(a) * r, 0.55, Math.cos(a) * r, Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12)]); parts.push([new THREE.ConeGeometry(0.06, 0.3, 4), 0xf0d060, makeMatrix(Math.sin(a) * r * 1.2, 1.2, Math.cos(a) * r * 1.2)]); }
  return mergeColored(parts);
}
function snowPineGeo() {
  return mergeColored([
    [new THREE.CylinderGeometry(0.15, 0.22, 1.2, 5), 0x5a3a28, makeMatrix(0, 0.6, 0)],
    [new THREE.ConeGeometry(1.4, 2.0, 7), 0x2f5a4a, makeMatrix(0, 1.9, 0)], [new THREE.ConeGeometry(1.42, 0.5, 7), 0xf4f8ff, makeMatrix(0, 2.55, 0)],
    [new THREE.ConeGeometry(1.0, 1.7, 7), 0x2f5a4a, makeMatrix(0, 3.1, 0)], [new THREE.ConeGeometry(1.02, 0.45, 7), 0xf4f8ff, makeMatrix(0, 3.65, 0)],
    [new THREE.ConeGeometry(0.6, 1.3, 7), 0xf4f8ff, makeMatrix(0, 4.3, 0)],
  ]);
}
function iceGeo() {
  return mergeColored([[new THREE.OctahedronGeometry(0.6, 0), 0xbff0ff, makeMatrix(0, 0.9, 0, 0, 0, 0.1, 0.7, 2.2, 0.7)], [new THREE.OctahedronGeometry(0.4, 0), 0xdff8ff, makeMatrix(0.5, 0.5, 0.2, 0, 0, -0.5, 0.7, 1.8, 0.7)], [new THREE.OctahedronGeometry(0.35, 0), 0x9fe0ff, makeMatrix(-0.4, 0.4, -0.2, 0.3, 0, 0.4, 0.7, 1.6, 0.7)]]);
}
function fairyMushGeo() {
  return mergeColored([[new THREE.CylinderGeometry(0.12, 0.16, 0.9, 6), 0xf0e8ff, makeMatrix(0, 0.45, 0)], [new THREE.SphereGeometry(0.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0xc78bff, makeMatrix(0, 0.85, 0)], [new THREE.CylinderGeometry(0.08, 0.1, 0.5, 6), 0xf0e8ff, makeMatrix(0.5, 0.25, 0.2)], [new THREE.SphereGeometry(0.28, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x7ad8ff, makeMatrix(0.5, 0.5, 0.2)]]);
}

export class EldoriaWorld extends World {
  constructor(game) {
    super(game, 'eldoria');
    this.paths = ELDORIA_ROADS;
    this.fireflySpot = [GROVE[0], GROVE[1], 4, 70, 0xe0b0ff]; this.birdCenter = [60, 160];
    this.fireflySpot[2] = this.heightAt(GROVE[0], GROVE[1]);
  }
  makeTheme() {
    return { skyTop: 0x3a86d8, horizon: 0xd8ecff, bottom: 0x9ad0f0, fog: 0xcfe4f4, hemiSky: 0xe0eeff, hemiGround: 0x6a7a4a, hemi: 1.15, sun: 2.2, sunColor: 0xfff0d0,
      shallow: 0x5ad8d0, deep: 0x1a5aa0, cloud: 0xffffff, fogMul: 1.9 };
  }
  makeZones() {
    return [
      { x: 0, z: 204, r: 44, h: 6 },          // Valedouro
      { x: 4, z: 292, r: 20, h: 3.2 },        // Porto
      { x: 0, z: 70, r: 32 },                 // Fortaleza de Arvend
      { x: 180, z: -104, r: 34 },             // Ruínas de Calther (arena da Sentinela)
      { x: -210, z: -240, r: 28 },            // Trono da Coroa Antiga
      { x: -245, z: 70, r: 18 },              // Bosque das Fadas (clareira)
      { x: -66, z: -164, r: 14 },             // Mina dos Anões
      { x: 280, z: -30, r: 14 },              // Torre do Horizonte
      { x: 150, z: 190, r: 10 },              // moinho
      { x: 250, z: 150, r: 9 },               // acampamento
      { x: -180, z: -64, r: 24 },             // arena do Rei das Raízes
    ];
  }
  bump(x, z, cx, cz, r, h) { const d = Math.hypot(x - cx, z - cz) / r; return d < 1 ? (1 - d * d) * (1 - d * d) * h : 0; }
  baseHeight(x, z) {
    const n = this.noise;
    const d = Math.hypot(x, z * 0.98) / 372;
    const coast = d + n.fbm(x * 0.006 + 7, z * 0.006 - 3, 3) * 0.12;
    let m = 1 - smoothstep(0.88, 1.0, coast);
    m *= smoothstep(44, 76, Math.hypot(x - 4, (z - 374) * 0.9)); // baía do porto (sul)
    const land = 4 + (n.fbm(x * 0.012, z * 0.012, 4) + 0.5) * 6;
    const hills = Math.max(0, n.fbm(x * 0.006 + 20, z * 0.006 - 3, 3)) * 16;
    let h = -9 + (land + hills + 9) * m;
    // Montanhas de Gelo (norte) e cordilheira atrás do Trono
    const mt = 1 - smoothstep(0.15, 1.0, Math.hypot((x - 30) / 190, (z + 280) / 80) + n.fbm(x * 0.015, z * 0.015, 2) * 0.18);
    if (mt > 0) h += mt * mt * (30 + n.ridged(x * 0.02 + 7, z * 0.02 + 2, 4) * 40) * clamp(m * 1.4, 0, 1);
    h += (this.bump(x, z, 20, -320, 34, 26) + this.bump(x, z, -200, -290, 64, 34) + this.bump(x, z, -92, -204, 48, 26)) * m;
    h += this.bump(x, z, 280, -30, 46, 12) * m; // colina da Torre
    h += this.bump(x, z, -128, 92, 26, 16) * m; // penhasco da cachoeira
    h -= this.bump(x, z, VALE[0], VALE[1], 60, 3) * m; // Vale das Flores, levemente rebaixado
    // Lago Sereno e o rio que nasce na cachoeira
    { const dl = Math.hypot(x - LAKE[0], (z - LAKE[1]) * 1.15) + n.fbm(x * 0.05, z * 0.05, 2) * 6; h = lerp(h, -3.2, 1 - smoothstep(LAKE[2] - 6, LAKE[2] + 10, dl)); }
    { const dr = distToPolyline(x, z, RIVER); if (dr < 12) h = lerp(h, Math.min(h, -2.0), 1 - smoothstep(3.5, 10, dr)); }
    return h;
  }
  lakeDist(x, z) { return Math.min(Math.hypot(x - LAKE[0], (z - LAKE[1]) * 1.15) - LAKE[2], distToPolyline(x, z, RIVER) - 4); }
  terrainColor(c, mx, mz, mh, slope, v) {
    if (mh < -1.2) { c.setHex(0x3a5a5a); return; }
    if (mh < 1.4 + v * 0.4) { c.setHex(0xd8c8a0); return; }
    c.setHex(0x6aa84a).lerp(new THREE.Color(0x4a8a3a), clamp(v * 0.8 + 0.5, 0, 1));
    const df = Math.hypot(mx - FIELDS[0], mz - FIELDS[1]);
    if (df < FIELDS[2]) { const k = 1 - smoothstep(FIELDS[2] - 16, FIELDS[2], df); const stripe = (Math.floor((mx * 0.7 + mz * 0.3) / 7) & 1) ? 0xe0c050 : 0xc8a848; c.lerp(new THREE.Color(stripe), k * 0.85); }
    const forest = 1 - smoothstep(FOREST[2] * 0.5, FOREST[2], Math.hypot(mx - FOREST[0], mz - FOREST[1]));
    if (forest > 0) c.lerp(new THREE.Color(0x2f5a2a), forest * 0.7);
    const grove = 1 - smoothstep(20, GROVE[2], Math.hypot(mx - GROVE[0], mz - GROVE[1]));
    if (grove > 0) c.lerp(new THREE.Color(0x3a7a6a), grove * 0.6);
    const vale = 1 - smoothstep(25, VALE[2], Math.hypot(mx - VALE[0], mz - VALE[1]));
    if (vale > 0) c.lerp(new THREE.Color(0x8ac86a), vale * 0.6);
    if (this.lakeDist(mx, mz) < 5) c.lerp(new THREE.Color(0x8ad8a0), 0.4);
    if (this.isPath(mx, mz) < 2.6 + v) c.setHex(0xb8a070);
    const pave = (x0, z0, r) => Math.hypot(mx - x0, mz - z0) < r && (((Math.floor(mx / 3) + Math.floor(mz / 3)) & 1) ? c.setHex(0xb0aaa0) : c.setHex(0xa09a90));
    pave(0, 204, 20); pave(0, 70, 20); pave(180, -104, 16); pave(-210, -240, 18);
    if (mh > 24 + v * 4) c.setHex(0xeef4ff).lerp(new THREE.Color(0xd8e4f4), clamp(v + 0.5, 0, 1));
    if (slope < 0.72) c.setHex(mh > 24 ? 0x8a94a4 : 0x7a7a72).lerp(new THREE.Color(0x5a5a62), clamp(v + 0.5, 0, 1));
  }
  mapColor(x, z, h, r, g, b) {
    if (h < SEA) return [r * 0.7, g * 0.82, b * 0.95];
    if (this.isPath(x, z) < 2.5) return [184, 160, 112];
    if (h > 26) return [236, 242, 250];
    if (Math.hypot(x - FIELDS[0], z - FIELDS[1]) < FIELDS[2]) return [210, 186, 90];
    if (Math.hypot(x - FOREST[0], z - FOREST[1]) < FOREST[2] * 0.8) return [56, 100, 56];
    const k = clamp(h / 40, 0, 1); return [lerp(100, 130, k), lerp(160, 130, k), lerp(80, 120, k)];
  }
  farIslandList() { return [[40, 560, 'almas'], [-520, 420, 'vulcao'], [540, 360, 'brumas']]; }
  buildWaterSky() {
    super.buildWaterSky();
    // brilho do Lago Sereno
    const m = new THREE.Mesh(new THREE.CircleGeometry(LAKE[2] * 0.8, 24), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(LAKE[0], SEA - 0.3, LAKE[1]); this.scene.add(m);
  }
  extraUpdate(dt) {
    if (this.blades) this.blades.rotation.z += dt * 0.8;
    if (this.fall) this.fall.material.map && (this.fall.material.map.offset.y -= dt * 1.2);
    if (this.fallMat) this.fallMat.opacity = 0.55 + Math.sin(this.time * 6) * 0.05;
    if (this.beacon) { this.beacon.rotation.y += dt; this.beacon.material.color.setHSL(0.13, 1, 0.6 + Math.sin(this.time * 2) * 0.1); }
    for (const f of this.fairies || []) { f.m.position.set(f.x + Math.sin(this.time * f.s + f.p) * f.r, f.y + Math.sin(this.time * 2 * f.s + f.p) * 0.6, f.z + Math.cos(this.time * f.s + f.p) * f.r); }
  }

  // ---------------- VALEDOURO E PORTO ----------------
  buildVillage() {
    const B = new Batcher(), G = new Batcher();
    const cx = 0, cz = 204, faceC = (x, z) => Math.atan2(cx - x, cz - z);
    const houses = [[-26, 196], [-24, 214, { w: 7 }], [26, 198, { chimney: true }], [24, 216], [-14, 232], [14, 234, { w: 7 }], [-38, 206, { w: 5 }], [38, 210, { w: 5 }], [-30, 228], [30, 230]];
    const roofs = [0x2a5aa8, 0xb83a2a, 0x3a7a4a, 0xa86a2a];
    houses.forEach(([x, z, o = {}], i) => this.house(B, G, x, z, faceC(x, z), { roof: roofs[i % 4], wall: i % 2 ? 0xf1e3c6 : 0xe8d8b8, planter: i % 3 === 0, ...o }));
    // Fonte da praça
    { const y = this.heightAt(cx, cz); B.setBase(cx, y, cz, 0); G.setBase(cx, y, cz, 0);
      B.cyl(4, 4.2, 0.8, 12, 0xb0aaa0, 0, 0.4, 0); B.cyl(3.4, 3.4, 0.1, 12, 0x5ab8e0, 0, 0.82, 0); B.cyl(0.5, 0.7, 2.6, 8, 0xc8c0b0, 0, 1.6, 0); B.cyl(1.4, 1.2, 0.3, 10, 0xc8c0b0, 0, 2.9, 0);
      G.cyl(0.25, 0.4, 1.4, 6, 0x9fe8ff, 0, 3.6, 0); this.col.addCircle(cx, cz, 4.2); }
    // Castelo do Rei Aldren (ao norte da praça)
    { const x = 0, z = 166, y = this.heightAt(x, z) - 0.4; B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.box(24, 12, 14, 0xd8d0c0, 0, 6, 0); B.box(25, 1.2, 15, 0xb0a898, 0, 12.4, 0);
      for (let i = -5; i <= 5; i++) B.box(1.2, 1.2, 1.2, 0xd8d0c0, i * 2.3, 13.6, 7);
      for (const [tx, tz] of [[-13, -7], [13, -7], [-13, 7], [13, 7]]) { B.cyl(3, 3.3, 18, 10, 0xd0c8b8, tx, 9, tz); B.cone(3.8, 6, 10, 0x2a5aa8, tx, 21, tz); G.box(0.6, 1.4, 0.1, 0xffd98a, tx, 12, tz + 3.05); }
      B.box(8, 10, 8, 0xe0d8c8, 0, 17, -2); B.cone(6, 7, 4, 0x2a5aa8, 0, 25.5, -2, 0, Math.PI / 4, 0);
      B.box(4, 6, 0.4, 0x5b3a22, 0, 3, 7.1); G.box(2.4, 2.6, 0.1, 0xffd98a, -7, 7, 7.05); G.box(2.4, 2.6, 0.1, 0xffd98a, 7, 7, 7.05);
      for (const s of [-1, 1]) { B.box(0.1, 4, 1.6, 0x8a1a2a, s * 4, 8, 7.15); B.box(0.12, 0.6, 1.0, 0xffd36b, s * 4, 9.4, 7.2); }
      this.col.addBox(x, z, 13, 7.5, 0); for (const [tx, tz] of [[-13, -7], [13, -7], [-13, 7], [13, 7]]) this.col.addCircle(x + tx, z + tz, 3.3);
    }
    // Barracas do mercado
    for (const [x, z, c] of [[-12, 190, 0xb83a2a], [12, 190, 0x2a5aa8], [-16, 220, 0x3a8a4a], [16, 222, 0xe0a030]]) {
      const y = this.heightAt(x, z); B.setBase(x, y, z, faceC(x, z));
      B.box(3, 1, 1.6, 0x8a6a48, 0, 0.5, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl(0.07, 0.07, 2.6, 4, 0x5b3a22, sx * 1.4, 1.3, sz * 0.75);
      B.prism(1.9, 0.7, 3.2, c, 0, 2.6, 0, Math.PI / 2); B.ico(0.25, 0xff6a3a, -0.8, 1.15, 0); B.ico(0.22, 0xffd36b, 0, 1.12, 0.2); B.ico(0.25, 0x7ad83a, 0.8, 1.15, 0);
      this.col.addBox(x, z, 1.6, 0.9, faceC(x, z));
    }
    for (const [x, z] of [[-10, 204], [10, 204], [0, 216], [0, 192], [-20, 244], [20, 244], [4, 260], [4, 280], [-6, 180], [6, 180]]) this.lamp(B, G, x, z);
    for (const [x, z] of [[-34, 196], [32, 190], [-8, 240]]) this.barrel(B, x, z);
    // Porto: píer, armazéns, farol
    buildDock(this, B, 4, 302);
    this.house(B, G, -18, 290, 0.6, { roof: 0x6a4a3a, wall: 0xc8b8a0, w: 9, d: 6, chimney: false });
    this.house(B, G, 26, 288, -0.6, { roof: 0x6a4a3a, wall: 0xc8b8a0, w: 8, d: 6, chimney: false });
    for (const [x, z] of [[-10, 300], [-8, 302], [16, 300], [14, 296]]) this.crate(B, x, z, 0.9, 0.3);
    { const x = 36, z = 308, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.cyl(2.4, 3.2, 16, 10, 0xf0ece0, 0, 8, 0); for (let i = 0; i < 4; i++) B.cyl(2.5 - i * 0.15, 2.6 - i * 0.15, 1.2, 10, 0xb83a2a, 0, 2 + i * 4, 0);
      B.cyl(2.6, 2.6, 0.4, 10, 0x3a3a44, 0, 16.2, 0); G.cyl(1.4, 1.4, 2.2, 8, 0xfff0b0, 0, 17.5, 0); B.cone(2.2, 2.4, 10, 0xb83a2a, 0, 19.8, 0);
      this.col.addCircle(x, z, 3.3); const l = new THREE.PointLight(0xfff0b0, 30, 60, 1.6); l.position.set(x, y + 17.5, z); this.scene.add(l); }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }

  // ---------------- MARCOS DO CONTINENTE ----------------
  buildLandmarks() {
    const B = new Batcher(), G = new Batcher();
    const stone = 0xc8c0b0, stone2 = 0x9a948a, gold = 0xffd36b;
    // Fortaleza de Arvend: muralhas com portões nos quatro lados, torres e torre de menagem
    { const cx = 0, cz = 70, y = this.heightAt(cx, cz), H = 7, R = 24;
      const wall = (x1, z1, x2, z2) => { const len = Math.hypot(x2 - x1, z2 - z1), rot = Math.atan2(x2 - x1, z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
        B.setBase(cx + mx, y, cz + mz, rot); B.box(1.8, H, len, stone2, 0, H / 2 - 0.5, 0); for (let i = 0; i < len / 2.4; i++) B.box(2, 1, 1, stone2, 0, H, -len / 2 + 1 + i * 2.4);
        this.col.addBox(cx + mx, cz + mz, 1, len / 2, rot); };
      for (const s of [-1, 1]) { wall(-R, s * R, -5, s * R); wall(5, s * R, R, s * R); wall(s * R, -R, s * R, -5); wall(s * R, 5, s * R, R); }
      for (const [tx, tz] of [[-R, -R], [R, -R], [-R, R], [R, R]]) { B.setBase(cx + tx, y, cz + tz, 0); B.cyl(3.4, 3.8, 12, 10, stone, 0, 5.5, 0); B.cone(4.2, 5, 10, 0x8a2a2a, 0, 14, 0); this.col.addCircle(cx + tx, cz + tz, 3.8); }
      for (const [gx, gz, r] of [[0, R, 0], [0, -R, 0], [R, 0, Math.PI / 2], [-R, 0, Math.PI / 2]]) { B.setBase(cx + gx, y, cz + gz, r); for (const s of [-1, 1]) B.box(2.2, H + 3, 2.2, stone, s * 5.6, (H + 3) / 2 - 0.5, 0); B.box(13, 1.6, 2.2, stone, 0, H + 1.8, 0); B.box(1, 3, 0.1, 0x8a1a2a, 0, H - 0.6, 1.15); }
      { const kx = -12, kz = 72; B.setBase(cx + kx, y, kz, 0); B.box(10, 14, 10, stone, 0, 6.5, 0); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { B.box(1, 1, 1, stone, -4 + i * 2.7, 14, s * 4.6); B.box(1, 1, 1, stone, s * 4.6, 14, -4 + i * 2.7); } B.box(3, 4, 0.3, 0x5b3a22, 5.05, 2, 0, 0, Math.PI / 2, 0); G.setBase(cx + kx, y, kz, 0); G.box(0.1, 1.6, 1, 0xffd98a, 5.06, 8, -2.5); G.box(0.1, 1.6, 1, 0xffd98a, 5.06, 8, 2.5); this.col.addBox(cx + kx, kz, 5.2, 5.2, 0); }
      { const bx = 13, bz = 60; B.setBase(cx + bx, y, bz, 0); B.box(8, 4, 6, 0xd8c8a8, 0, 2, 0); B.prism(6.6, 2.2, 8.8, 0x8a2a2a, 0, 4, 0, Math.PI / 2); this.col.addBox(cx + bx, bz, 4.2, 3.2, 0); }
      for (let i = 0; i < 4; i++) { B.setBase(cx + 10 + i * 2, y, cz + 14, 0); B.box(0.2, 1.6, 0.2, 0x6b4426, 0, 0.8, 0); B.box(1.4, 0.15, 0.15, 0x6b4426, 0, 1.4, 0); }
      this.fortress = [cx, cz, y];
    }
    // Ruínas de Calther: colunatas, arcos e a Sala do Selo (arena da Sentinela da Coroa)
    { const cx = 180, cz = -104, y = this.heightAt(cx, cz);
      B.setBase(cx, y, cz - 14, 0); B.cyl(15, 15.6, 0.5, 28, 0xd8d0b8, 0, 0.1, 0); G.setBase(cx, y, cz - 14, 0);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; G.box(1.2, 0.06, 0.3, 0x7fd8ff, Math.sin(a) * 12.5, 0.4, Math.cos(a) * 12.5, 0, a, 0); }
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.1, r = 21 + (i % 3), x = cx + Math.sin(a) * r, z = cz - 14 + Math.cos(a) * r, hh = [8, 5, 3, 7, 2.4][i % 5];
        if (Math.cos(a) > 0.85) continue; // abertura para a estrada (sul)
        B.setBase(x, this.heightAt(x, z), z, a); B.cyl(0.9, 1.0, hh, 8, stone, 0, hh / 2, 0); if (hh > 4) B.box(2.2, 0.6, 2.2, stone, 0, hh + 0.3, 0); this.col.addCircle(x, z, 1.1); }
      for (const [ax, az, r] of [[cx - 12, cz + 14, 0.4], [cx + 16, cz + 10, -0.6]]) { B.setBase(ax, this.heightAt(ax, az), az, r); B.box(2, 7, 2, stone2, -4, 3.5, 0); B.box(2, 7, 2, stone2, 4, 3.5, 0); B.box(10, 1.6, 2, stone2, 0, 7.6, 0); G.setBase(ax, this.heightAt(ax, az), az, r); G.box(5, 0.15, 0.3, 0x7fd8ff, 0, 7.6, 1.05);
        const c = Math.cos(r), s = Math.sin(r); this.col.addCircle(ax - 4 * c, az + 4 * s, 1.4); this.col.addCircle(ax + 4 * c, az - 4 * s, 1.4); }
      // acampamento de Selene
      { const x = 164, z = -84, yy = this.heightAt(x, z); B.setBase(x, yy, z, 0.5); B.prism(3.2, 2.4, 4, 0x8a6aa8, 0, 0, 0, 0); B.box(2.4, 0.9, 1.2, 0x8a6a48, 3.2, 0.45, -1); B.box(0.6, 0.1, 0.4, 0xe8dcc0, 3.2, 0.95, -1); this.col.addBox(x, z, 1.8, 2.2, 0.5); }
      this.calther = [cx, cz, y];
    }
    // Torre do Horizonte: a construção mais alta do continente (farol de luz no topo)
    { const x = 280, z = -30, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.cyl(6, 7, 3, 12, stone2, 0, 1.5, 0); B.cyl(4.2, 5.2, 40, 12, stone, 0, 22, 0); for (let i = 0; i < 5; i++) B.cyl(4.6 - i * 0.12, 4.6 - i * 0.12, 0.6, 12, stone2, 0, 8 + i * 8, 0);
      B.cyl(6, 6, 1, 12, stone2, 0, 42.5, 0); for (let i = 0; i < 8; i++) B.cyl(0.3, 0.3, 3, 5, stone, Math.sin(i * 0.785) * 5.5, 44.5, Math.cos(i * 0.785) * 5.5); B.cone(6.6, 6, 12, 0x2a5aa8, 0, 49, 0);
      for (let i = 0; i < 10; i++) G.box(0.6, 1.6, 0.3, 0xffe8a0, Math.sin(i * 2.1) * 4.6, 6 + i * 3.6, Math.cos(i * 2.1) * 4.6, 0, i * 2.1, 0);
      this.col.addCircle(x, z, 6.2);
      const bm = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshBasicMaterial({ color: 0xfff0a0 })); bm.position.set(x, y + 45, z); this.scene.add(bm); this.beacon = bm;
      const l = new THREE.PointLight(0xfff0a0, 40, 90, 1.4); l.position.set(x, y + 45, z); this.scene.add(l);
    }
    // Trono da Coroa Antiga: estrado com escadas, o trono gigante e pilares partidos
    { const cx = -210, cz = -240, y = this.heightAt(cx, cz); B.setBase(cx, y, cz, 0.6); G.setBase(cx, y, cz, 0.6);
      for (let i = 0; i < 4; i++) B.box(18 - i * 3, 0.8, 14 - i * 2.4, stone2, 0, 0.4 + i * 0.8, -4 + i * 1.2);
      B.box(6, 1.6, 4, 0xa89a78, 0, 3.8, 0); B.box(6, 11, 1.4, 0xa89a78, 0, 9, -1.5); for (const s of [-1, 1]) B.box(1.2, 3, 4, 0xa89a78, s * 3.2, 5, 0);
      for (let i = 0; i < 5; i++) B.cone(0.5, 2.4, 4, gold, -2.4 + i * 1.2, 15.6, -1.5); G.box(1.6, 1.6, 0.2, 0xb07bff, 0, 11, -0.75);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = 20, x = Math.sin(a) * r, z = Math.cos(a) * r, hh = 4 + (i * 37) % 9; if (Math.abs(a - Math.PI) < 0.4) continue; B.cyl(1, 1.1, hh, 8, stone, x, hh / 2, z); }
      const c = Math.cos(0.6), s = Math.sin(0.6); this.col.addBox(cx, cz, 7, 5, 0.6);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; if (Math.abs(a - Math.PI) < 0.4) continue; const lx = Math.sin(a) * 20, lz = Math.cos(a) * 20; this.col.addCircle(cx + lx * c + lz * s, cz - lx * s + lz * c, 1.2); }
      const l = new THREE.PointLight(0xb07bff, 26, 40, 1.6); l.position.set(cx, y + 10, cz); this.scene.add(l);
    }
    // Mina dos Anões: entrada escorada, trilhos e carrinhos
    { const x = -66, z = -176, y = this.heightAt(x, z + 8); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.dodeca(7, 0x6a6a6e, -8, 3, -6, 1, 1.2, 1); B.dodeca(7, 0x6a6a6e, 8, 3, -6, 1, 1.2, 1); B.dodeca(8, 0x5a5a5e, 0, 8, -10, 1.4, 0.8, 1);
      B.box(1, 6, 1, 0x6b4426, -3.2, 3, 0); B.box(1, 6, 1, 0x6b4426, 3.2, 3, 0); B.box(8, 1, 1.2, 0x6b4426, 0, 6.2, 0); B.box(6, 5.5, 0.3, 0x1a1418, 0, 2.8, -0.8);
      G.box(0.4, 0.5, 0.4, 0xffc860, -2.6, 4.6, 0.6); G.box(0.4, 0.5, 0.4, 0xffc860, 2.6, 4.6, 0.6);
      for (let i = 0; i < 8; i++) { B.box(2.2, 0.12, 0.3, 0x6b4426, 0, 0.08, 2 + i * 1.6); } B.box(0.12, 0.12, 13, 0x8a8a92, -0.7, 0.2, 7.6); B.box(0.12, 0.12, 13, 0x8a8a92, 0.7, 0.2, 7.6);
      B.box(1.6, 1, 2.2, 0x6a5a4a, 0, 0.8, 6); B.ico(0.5, 0x8ab0c8, 0, 1.5, 6);
      this.col.addCircle(x - 8, z - 6, 6.5); this.col.addCircle(x + 8, z - 6, 6.5); this.col.addBox(x, z - 1, 3, 1, 0); this.col.addBox(x, z + 6, 0.9, 1.2, 0);
    }
    // Campos Dourados: moinho de vento, cercas e fardos de feno
    { const x = 150, z = 190, y = this.heightAt(x, z); B.setBase(x, y, z, -0.4);
      B.cyl(2.6, 3.4, 10, 8, 0xe8dcc8, 0, 5, 0); B.cone(3.4, 4, 8, 0x8a3a2a, 0, 12, 0); B.box(1.2, 2, 0.2, 0x5b3a22, 0, 1, 3.2);
      this.col.addCircle(x, z, 3.4);
      const blades = new THREE.Group(); const bg = mergeColored([0, 1, 2, 3].map((i) => [new THREE.BoxGeometry(0.9, 7, 0.1), 0xf0e8d8, makeMatrix(Math.sin(i * Math.PI / 2) * 3.6, Math.cos(i * Math.PI / 2) * 3.6, 0, 0, 0, -i * Math.PI / 2)]));
      blades.add(new THREE.Mesh(bg, vcMat)); blades.position.set(x + Math.sin(-0.4) * 3.6, y + 9, z + Math.cos(-0.4) * 3.6); blades.rotation.y = -0.4; this.scene.add(blades); this.blades = blades.children[0];
      for (const [hx, hz] of [[120, 150], [140, 160], [110, 190], [166, 168], [130, 206]]) { const hy = this.heightAt(hx, hz); B.setBase(hx, hy, hz, hx * 0.1); B.cyl(1.1, 1.1, 1.6, 8, 0xe0c060, 0, 0.8, 0, Math.PI / 2, 0, 0); this.col.addCircle(hx, hz, 1); }
    }
    this.fence(B, 96, 132, 96, 200); this.fence(B, 96, 132, 150, 128); this.fence(B, 176, 150, 190, 200);
    // Estrada dos Mercadores: marcos de distância e carroças
    for (const [x, z] of [[40, 170], [60, 122], [110, 82], [170, 42]]) { const y = this.heightAt(x + 3, z); B.setBase(x + 3, y, z, 0); B.box(0.6, 1.4, 0.4, stone2, 0, 0.7, 0); B.box(0.62, 0.2, 0.42, gold, 0, 1.2, 0); this.col.addCircle(x + 3, z, 0.4); }
    { const x = 74, z = 112, y = this.heightAt(x, z); B.setBase(x, y, z, 1.1); B.box(2.2, 0.9, 3.6, 0x8a6a48, 0, 1.1, 0); for (const s of [-1, 1]) for (const t of [-1, 1]) B.cyl(0.55, 0.55, 0.15, 10, 0x5b3a22, s * 1.2, 0.55, t * 1.2, 0, 0, Math.PI / 2); B.prism(2.4, 1.2, 3.6, 0xe8dcc8, 0, 2.1, 0, 0); this.col.addBox(x, z, 1.2, 1.9, 1.1); }
    // Acampamento Abandonado (segredo)
    { const x = 250, z = 150, y = this.heightAt(x, z); for (const [tx, tz, r] of [[-4, 2, 0.5], [4, 3, -0.6], [0, -4, 2.8]]) { B.setBase(x + tx, y, z + tz, r); B.prism(3, 2.2, 3.4, 0x8a7a5a, 0, 0, 0, 0); this.col.addBox(x + tx, z + tz, 1.6, 1.8, r); }
      B.setBase(x, y, z, 0); for (let i = 0; i < 7; i++) B.dodeca(0.3, 0x6a6a6a, Math.sin(i) * 1.1, 0.15, Math.cos(i) * 1.1); B.cyl(0.08, 0.08, 1.2, 4, 0x3a2a1a, 0, 0.3, 0, 0, 0, 1.2); }
    // Lago Sereno: deque de pesca
    { const x = -128, z = 186, y = 1.2; B.setBase(x, 0, z, -0.7); B.box(2.4, 0.25, 10, 0x8a6a48, 0, y, 0); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) B.cyl(0.14, 0.16, 3, 6, 0x5b3a22, s * 1.1, y - 1.4, -4.5 + i * 3);
      this.col.addPlatform(x, z, 1.2, 5, -0.7, y + 0.12); }
    // Ponte dos Antigos (segredo) sobre o rio
    { const x = -60, z = 140, rot = Math.atan2(16, 24) + Math.PI / 2, y = Math.max(this.heightAt(x - 8, z + 5), this.heightAt(x + 8, z - 5), 1) + 1.2;
      B.setBase(x, 0, z, rot); B.box(3.2, 0.6, 16, stone2, 0, y, 0); for (const s of [-1, 1]) { B.box(0.4, 0.8, 16, stone, s * 1.5, y + 0.7, 0); for (let i = 0; i < 5; i++) B.box(0.5, 1.2, 0.5, stone, s * 1.5, y + 0.9, -7 + i * 3.5); }
      B.cyl(1.2, 1.6, y + 3, 8, stone2, 0, (y - 3) / 2, 0); this.col.addPlatform(x, z, 1.4, 8, rot, y + 0.3); }
    // Cachoeira Escondida (segredo): queda d'água no penhasco
    { const x = -118, z = 102, top = this.heightAt(-128, 92), base = Math.max(SEA, this.heightAt(x, z));
      const fm = new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(5, Math.max(4, top - base + 2)), fm); fall.position.set(x - 3, (top + base) / 2, z - 3); fall.rotation.y = Math.atan2(1, 1); this.scene.add(fall); this.fallMat = fm;
      const foam = new THREE.Mesh(new THREE.CircleGeometry(4, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); foam.rotation.x = -Math.PI / 2; foam.position.set(x - 1, SEA + 0.05, z + 1); this.scene.add(foam); }
    // Pico do Primeiro Rei (segredo): marco de pedras e estandarte
    { const x = 20, z = -320, y = this.heightAt(x, z); B.setBase(x, y, z, 0); for (let i = 0; i < 5; i++) B.dodeca(1.2 - i * 0.2, 0x8a8a92, 0, 0.5 + i * 0.8, 0); B.cyl(0.08, 0.08, 6, 4, 0x5b3a22, 1.6, 3, 0); B.box(0.05, 1.4, 2.2, 0xb83a2a, 1.6, 5.2, 1.1); this.col.addCircle(x, z, 1.4); }
    // Bosque das Fadas: anel de cogumelos luminosos e luzes flutuantes
    { const [x, z] = GROVE, y = this.heightAt(x, z);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; G.setBase(x + Math.sin(a) * 7, y, z + Math.cos(a) * 7, a); G.cyl(0.08, 0.1, 0.5, 5, 0xf0e8ff, 0, 0.25, 0); G.cone(0.4, 0.3, 6, i % 2 ? 0xc78bff : 0x7ad8ff, 0, 0.6, 0); }
      this.fairies = [];
      for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat(i % 3 ? 0xe0b0ff : 0x9fe8ff, 2)); const fx = x + Math.sin(i * 2.4) * 14, fz = z + Math.cos(i * 2.4) * 14; this.scene.add(m); this.fairies.push({ m, x: fx, z: fz, y: this.heightAt(fx, fz) + 2 + (i % 3), r: 1.5 + (i % 4), s: 0.6 + (i % 3) * 0.3, p: i }); }
      const l = new THREE.PointLight(0xc78bff, 22, 34, 1.6); l.position.set(x, y + 4, z); this.scene.add(l); }
    // Arena do Rei das Raízes: raízes retorcidas ao redor da clareira
    { const cx = -180, cz = -64, y = this.heightAt(cx, cz);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = cx + Math.sin(a) * 22, z = cz + Math.cos(a) * 22; B.setBase(x, this.heightAt(x, z), z, a); B.cyl(0.5, 0.9, 5, 5, 0x4a3828, 0, 1.6, 0, 0.6, 0, 0); this.col.addCircle(x, z, 0.9); }
      G.setBase(cx, y, cz, 0); for (let i = 0; i < 8; i++) { const a = i * 0.785; G.box(0.3, 0.05, 4, 0xb07bff, Math.sin(a) * 6, 0.08, Math.cos(a) * 6, 0, a, 0); } }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }

  // ---------------- VEGETAÇÃO ----------------
  vegTypes() {
    return {
      giant: { geo: giantTreeGeo(0x2f6a3a), max: 260, col: 1.0 },
      pine: { geo: pineGeo(0x2f6f4a), max: 300, col: 0.55 },
      snowpine: { geo: snowPineGeo(), max: 360, col: 0.55 },
      round: { geo: roundTreeGeo(0x4a9a4a), max: 360, col: 0.6 },
      autumn: { geo: roundTreeGeo(0xe0912f), max: 120, col: 0.6 },
      bush: { geo: bushGeo(0x3a8a4a), max: 420, col: 0 },
      rock: { geo: rockGeo(0x8a8a86), max: 520, col: 1 },
      ice: { geo: iceGeo(), max: 140, col: 0.6 },
      grass: { geo: grassGeo(0x6aaa4a), max: 3600, col: 0 },
      wheat: { geo: wheatGeo(), max: 2400, col: 0, decor: true },
      fl1: { geo: flowerGeo(0xff7ab8), max: 500, col: 0 },
      fl2: { geo: flowerGeo(0xffe14d), max: 500, col: 0 },
      fl3: { geo: flowerGeo(0xf4f4ff), max: 400, col: 0 },
      fl4: { geo: flowerGeo(0xb07bff), max: 400, col: 0 },
      mush: { geo: fairyMushGeo(), max: 180, col: 0 },
      reed: { geo: reedGeo(), max: 220, col: 0 },
    };
  }
  vegBlocked(x, z, pad) {
    for (const zn of this.zones) if (Math.hypot(x - zn.x, z - zn.z) < zn.r + pad) return true;
    if (Math.abs(x - 4) < 5 && z > 296) return true;
    if (Math.hypot(x - 36, z - 308) < 5 + pad) return true;
    if (this.isPath(x, z) < 3 + pad) return true;
    return false;
  }
  vegRule(place, blocked, x, z, h, slopeH, rng) {
    const r = rng(), ld = this.lakeDist(x, z);
    if (h < 1.4) { if (ld < 6 && ld > -2 && !blocked(x, z, 1) && r < 0.3) place('reed', x, z, 0.8 + rng() * 0.4); return; }
    if (blocked(x, z)) { if (!blocked(x, z, -6) && r < 0.06) place('grass', x, z, 0.8 + rng() * 0.6); return; }
    if (h > 30 || slopeH > 2.6) { if (r < 0.1) place('rock', x, z, 0.8 + rng() * 1.8); else if (r < 0.13 && h > 24) place('ice', x, z, 0.8 + rng() * 0.8); else if (r < 0.17 && h < 42) place('snowpine', x, z, 0.8 + rng() * 0.5); return; }
    if (h > 20 && z < -150) { if (r < 0.06) place('snowpine', x, z, 0.9 + rng() * 0.6); else if (r < 0.1) place('rock', x, z, 0.6 + rng() * 1.2); else if (r < 0.12) place('ice', x, z, 0.6 + rng() * 0.6); return; }
    const dfield = Math.hypot(x - FIELDS[0], z - FIELDS[1]);
    if (dfield < FIELDS[2] - 6) { if (r < 0.5) place('wheat', x, z, 0.9 + rng() * 0.3); else if (r < 0.503) place('round', x, z, 1 + rng() * 0.4); return; }
    const forest = 1 - smoothstep(FOREST[2] * 0.5, FOREST[2], Math.hypot(x - FOREST[0], z - FOREST[1]));
    if (forest > 0.15) { if (r < 0.05 * forest) place('giant', x, z, 1.8 + rng() * 1.4); else if (r < 0.08) place('pine', x, z, 1.1 + rng() * 0.6); else if (r < 0.1) place('round', x, z, 1 + rng() * 0.5); else if (r < 0.12) place('bush', x, z, 0.9); else if (r < 0.3) place('grass', x, z, 0.9); return; }
    const grove = 1 - smoothstep(16, GROVE[2], Math.hypot(x - GROVE[0], z - GROVE[1]));
    if (grove > 0) { if (r < 0.05) place('mush', x, z, 0.8 + rng() * 1.2); else if (r < 0.08) place('round', x, z, 1 + rng() * 0.5); else if (r < 0.18) place('fl4', x, z, 0.9); else if (r < 0.34) place('grass', x, z, 0.8); return; }
    const vale = 1 - smoothstep(20, VALE[2], Math.hypot(x - VALE[0], z - VALE[1]));
    if (vale > 0) { if (r < 0.32 * vale) place(['fl1', 'fl2', 'fl3', 'fl4'][Math.floor(rng() * 4)], x, z, 0.9 + rng() * 0.5); else if (r < 0.34) place('round', x, z, 0.9); else if (r < 0.5) place('grass', x, z, 0.8); return; }
    if (r < 0.016) place('round', x, z, 0.9 + rng() * 0.6);
    else if (r < 0.022) place('autumn', x, z, 0.9 + rng() * 0.5);
    else if (r < 0.03) place('pine', x, z, 0.9 + rng() * 0.5);
    else if (r < 0.06) place('bush', x, z, 0.7 + rng() * 0.6);
    else if (r < 0.068) place('rock', x, z, 0.5 + rng() * 0.9);
    else if (r < 0.3) place('grass', x, z, 0.8 + rng() * 0.7);
    else if (r < 0.33) place(['fl1', 'fl2', 'fl3'][Math.floor(rng() * 3)], x, z, 0.8);
  }
  vegExtras(place) { for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; place('round', Math.sin(a) * 38, 204 + Math.cos(a) * 38, 1.1); } }

  // ---------------- INTERAGÍVEIS ----------------
  chestDefs() {
    return Object.entries(CHESTS).filter(([, c]) => c.island === 'eldoria').map(([id, c]) => ({ id, x: CHEST_POS[id][0], z: CHEST_POS[id][1], ...c }));
  }
  nodeGeo(type) {
    const alias = { minerio_anao_n: 'prata', gelo_eterno_n: 'crystal', arvore_gigante_n: 'madeira_antiga', flor_dourada_n: 'flor_brasa' }[type];
    const r = super.nodeGeo(alias || type);
    return r;
  }
  nodeList() {
    const rng = this.rng, nodes = [];
    const tryPos = (cx, cz, r, cond) => { for (let k = 0; k < 50; k++) { const x = cx + (rng() - 0.5) * r * 2, z = cz + (rng() - 0.5) * r * 2; const h = this.heightAt(x, z); if (cond(h, x, z)) return [x, z]; } return null; };
    const add = (t, n, cx, cz, r, cond) => { for (let i = 0; i < n; i++) { const p = tryPos(cx, cz, r, cond); if (p) nodes.push([t, ...p]); } };
    const ok = (lo, hi) => (h, x, z) => h > lo && h < hi && this.isPath(x, z) > 2.5 && !this.vegBlocked(x, z, 2);
    add('minerio_anao_n', 10, -70, -186, 34, ok(2, 60));
    add('gelo_eterno_n', 6, 40, -250, 60, ok(22, 70));
    add('arvore_gigante_n', 10, FOREST[0], FOREST[1], 60, ok(1.5, 30));
    add('flor_dourada_n', 8, FIELDS[0], FIELDS[1], 50, ok(1.5, 20));
    add('flor_dourada_n', 4, VALE[0], VALE[1], 30, ok(1.0, 20));
    add('herb', 4, -200, 120, 30, ok(1.5, 16));
    add('ore', 4, 100, -200, 30, ok(4, 50));
    add('wood', 4, 40, 240, 30, ok(1.5, 20));
    return nodes;
  }
  stationList() { return [['bigorna', 30, 220, 1.4], ['alambique', -30, 218, -1.4], ['bancada', 20, 238, 3], ['fogueira', -8, 226, 0], ['altar_encanto', 10, 186, 0.3], ['bigorna', -56, -168, 0.8]]; }
  fishingList() { return [[-150, 150], [-134, 192], [-170, 176], [-38, 280], [30, 320]]; }
  buildSpecials() {
    this.addQuestObject('diario_calther', 'q_s12', 196, -122, this.heightAt(196, -122) + 0.8, 'Pegar o Diário de Calther', 0xc8b890);
    this.addSigns([[8, 250, 'Valedouro ↑ · Porto ↓'], [-12, 186, 'Fortaleza de Arvend ↑ · Lago Sereno ←'], [22, 180, 'Estrada dos Mercadores → Campos Dourados'], [6, 100, 'Fortaleza de Arvend ↑'], [30, 40, 'Ruínas de Calther ↗ · Floresta dos Gigantes ↖ · Montanhas ↑'],
      [130, 50, 'Vale das Flores → · Calther ↑'], [-110, -10, 'Floresta dos Gigantes ← · Mina dos Anões ↓'], [-80, -140, 'Mina dos Anões · Trono da Coroa Antiga ↙'], [230, -70, 'Torre do Horizonte →'], [-90, 196, 'Lago Sereno ← · Bosque das Fadas ←←'], [12, 288, 'Píer: Capitã Elara (viagens)']]);
  }
}
