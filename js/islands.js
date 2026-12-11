// islands.js — Ilha das Brumas (10–20), Ilha do Vulcão Rubro (20–30) e as masmorras
// cooperativas. Cada região estende World e só redefine o que é seu (relevo, cores, construções,
// vegetação, recursos, segredos). Carregadas sob demanda ao viajar (main.js → loadRegion).
import { SeaWorld } from './sea.js';
import * as THREE from './lib/three.module.min.js';
import { World, SEA, SIZE, N, CELL } from './world.js';
import { smoothstep, lerp, clamp, distToPolyline, makeRng } from './utils.js';
import { Batcher, mergeColored, makeMatrix, vcMat, glowMat, pineGeo, roundTreeGeo, bushGeo, rockGeo, grassGeo, flowerGeo, mushroomGeo, palmGeo } from './models.js';
import { LOCATIONS, DUNGEONS, ISLANDS, CHESTS, sanitizeTrial } from './data.js';
import { EldoriaWorld } from './eldoria_world.js';
import { MaresWorld, SahrimWorld, AerisWorld, NexusWorld } from './world44.js';

const addB = (world, B, material, opts) => { const m = B.build(material, opts); if (m) world.scene.add(m); return m; };
const glowBasic = () => new THREE.MeshBasicMaterial({ vertexColors: true });

export function deadTreeGeo(c = 0x4a3a30) {
  return mergeColored([
    [new THREE.CylinderGeometry(0.18, 0.32, 4.2, 5), c, makeMatrix(0, 2.1, 0)],
    [new THREE.CylinderGeometry(0.06, 0.12, 1.8, 4), c, makeMatrix(0.5, 3.2, 0, 0, 0, -0.8)],
    [new THREE.CylinderGeometry(0.05, 0.1, 1.5, 4), c, makeMatrix(-0.45, 2.7, 0.2, 0.3, 0, 0.9)],
    [new THREE.CylinderGeometry(0.04, 0.08, 1.2, 4), c, makeMatrix(0.1, 3.9, -0.4, -0.7, 0, 0)],
  ]);
}
export function giantTreeGeo(leaf = 0x2f5f4a) {
  return mergeColored([
    [new THREE.CylinderGeometry(0.55, 0.95, 6, 7), 0x4a3a2a, makeMatrix(0, 3, 0)],
    [new THREE.CylinderGeometry(0.3, 0.5, 1.6, 5), 0x4a3a2a, makeMatrix(0.9, 0.5, 0, 0, 0, -1.1)],
    [new THREE.CylinderGeometry(0.3, 0.5, 1.6, 5), 0x4a3a2a, makeMatrix(-0.8, 0.5, 0.3, 0, 0, 1.1)],
    [new THREE.IcosahedronGeometry(3.4, 0), leaf, makeMatrix(0, 7.4, 0, 0, 0, 0, 1, 0.7, 1)],
    [new THREE.IcosahedronGeometry(2.4, 0), new THREE.Color(leaf).multiplyScalar(1.2).getHex(), makeMatrix(1.4, 8.6, 0.6, 0, 0, 0, 1, 0.7, 1)],
    [new THREE.IcosahedronGeometry(2.2, 0), new THREE.Color(leaf).multiplyScalar(0.85).getHex(), makeMatrix(-1.5, 8.2, -0.8, 0, 0, 0, 1, 0.7, 1)],
  ]);
}
export function reedGeo() {
  return mergeColored([0, 1, 2, 3].map((i) => [new THREE.CylinderGeometry(0.02, 0.03, 1.4 + i * 0.2, 3), i % 2 ? 0x6f8f4a : 0x8fa85a, makeMatrix(Math.sin(i * 2) * 0.15, 0.7 + i * 0.1, Math.cos(i * 2) * 0.15, Math.sin(i) * 0.1, 0, Math.cos(i) * 0.1)]).concat([[new THREE.CylinderGeometry(0.05, 0.05, 0.3, 4), 0x5a3a2a, makeMatrix(0, 1.6, 0)]]));
}
function spikeGeo(c = 0x2a2035) {
  return mergeColored([[new THREE.ConeGeometry(0.5, 2.6, 4), c, makeMatrix(0, 1.2, 0, 0.1, 0, 0.05)], [new THREE.ConeGeometry(0.3, 1.6, 4), c, makeMatrix(0.5, 0.7, 0.2, 0, 0, -0.3)], [new THREE.ConeGeometry(0.25, 1.2, 4), 0x3a2f45, makeMatrix(-0.4, 0.5, -0.2, 0.3, 0, 0.3)]]);
}

// Píer + barco (igual ao do Alvorecer), procurando a água ao sul a partir de (x, zFrom).
export function buildDock(world, B, x, zFrom) {
  let zs = zFrom; while (zs < world.SIZE / 2 - 10 && world.heightAt(x, zs) > -0.4) zs += 1;
  const z0 = zs - 6, len = 18, top = 1.1;
  B.setBase(x, 0, z0 + len / 2, 0);
  B.box(3, 0.25, len, 0x8a6a48, 0, top - 0.12, 0);
  for (let i = 0; i < 9; i++) B.box(3.1, 0.06, 0.12, 0x6a4a30, 0, top + 0.02, -len / 2 + i * 2.2);
  for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) B.cyl(0.15, 0.18, 4, 6, 0x5b3a22, s * 1.4, top - 1.8, -len / 2 + i * (len / 4));
  world.col.addPlatform(x, z0 + len / 2, 1.5, len / 2, 0, top);
  const bx = x + 4, bz = z0 + len - 3;
  B.setBase(bx, 0, bz, 0.15);
  B.box(1.8, 0.7, 5, 0x7b4a2b, 0, 0.25, 0); B.prism(1.8, 1.2, 0.7, 0x7b4a2b, 0, -0.1, 2.85, 0);
  B.box(1.4, 0.1, 4.2, 0x9a6a48, 0, 0.55, 0); B.cyl(0.08, 0.08, 4.5, 5, 0x5b3a22, 0, 2.6, 0);
  B.box(0.05, 2.8, 2.0, 0xe8dcc8, 0, 2.9, -0.9);
  world.col.addBox(bx, bz, 1.0, 2.8, 0.15, 1.5);
  world.dockPos = [x, z0 + len / 2]; world.boatAnchor = [bx, bz];
}

// =====================================================================================
//                                  ILHA DAS BRUMAS
// =====================================================================================
const B_PATHS = [
  [[10, 112], [8, 80], [4, 40], [0, 18]],               // posto → ruínas
  [[0, 8], [-30, 20], [-60, 28], [-90, 30]],             // ruínas → floresta
  [[-6, 110], [-40, 112], [-70, 110]],                   // posto → pântano
  [[-70, 100], [-100, 86], [-122, 78]],                  // pântano → templo
  [[10, 8], [40, 14], [70, 20]],                         // ruínas → lago
  [[0, 0], [-10, -40], [-26, -82]],                      // ruínas → caverna
  [[6, -30], [14, -70], [20, -100]],                     // trilha do monte
  [[14, 124], [14, 150]],                                // posto → píer
];
const B_RIVER = [[24, -96], [44, -70], [58, -52], [70, -22], [84, 8]];

export class BrumasWorld extends World {
  constructor(game) { super(game, 'brumas'); this.paths = B_PATHS; this.fireflySpot = [-78, 112, 1.5, 34, 0x9bffd8]; this.birdCenter = [92, 20]; }
  makeTheme() {
    return { skyTop: 0x6f8fa8, horizon: 0xc8d4dc, bottom: 0xa8b8c0, fog: 0xb8c6cc, hemiSky: 0xc8d8e8, hemiGround: 0x4f6a5a, hemi: 1.0, sun: 1.5, sunColor: 0xe8f0ff,
      shallow: 0x5fa8a0, deep: 0x1d4f6a, cloud: 0xe0e6ea, fogMul: 0.55 };
  }
  makeZones() {
    return [
      { x: 10, z: 116, r: 34, h: 4.2 }, // posto
      { x: 0, z: 8, r: 30, h: 6 },      // ruínas
      { x: -128, z: 72, r: 18, h: 1.6 },// templo (meio submerso)
      { x: -34, z: -96, r: 17 },        // caverna
      { x: 150, z: 96, r: 11 },         // altar
    ];
  }
  baseHeight(x, z) {
    const n = this.noise;
    const d = Math.hypot(x, (z - 18) * 1.05) / 178;
    const coast = d + n.fbm(x * 0.012 + 3, z * 0.012 - 7, 3) * 0.24;
    const m = 1 - smoothstep(0.64, 1.0, coast);
    const land = 3.5 + (n.fbm(x * 0.02, z * 0.02, 4) + 0.5) * 6;
    const hills = Math.max(0, n.fbm(x * 0.009 - 11, z * 0.009 + 4, 3)) * 16;
    let h = -9 + (land + hills + 9) * m;
    // Monte Nebuloso ao norte
    const mm = 1 - smoothstep(0.2, 1.0, Math.hypot((x - 20) / 80, (z + 112) / 55) + n.fbm(x * 0.02, z * 0.02, 2) * 0.15);
    if (mm > 0) h += mm * mm * (16 + n.ridged(x * 0.03 + 2, z * 0.03 + 9, 4) * 38) * clamp(m * 1.4, 0, 1);
    // Lago profundo
    const dl = Math.hypot((x - 92) * 1.1, z - 20) + n.fbm(x * 0.05, z * 0.05, 2) * 6;
    h = lerp(h, -8, 1 - smoothstep(16, 34, dl));
    // Pântano: terreno baixo e alagadiço
    const ds = Math.hypot(x + 78, (z - 110) * 1.2) + n.fbm(x * 0.04, z * 0.04, 2) * 10;
    const sw = 1 - smoothstep(18, 40, ds);
    if (sw > 0) h = lerp(h, 0.35 + n.noise(x * 0.12, z * 0.12) * 1.1, sw);
    // Rio da cachoeira até o lago
    const dr = distToPolyline(x, z, B_RIVER);
    if (dr < 9) h = lerp(h, Math.min(h, -1.6), 1 - smoothstep(3, 8, dr));
    return h;
  }
  terrainColor(c, mx, mz, mh, slope, v) {
    const swamp = 1 - smoothstep(24, 44, Math.hypot(mx + 78, (mz - 110) * 1.2));
    const forest = 1 - smoothstep(28, 70, Math.hypot(mx + 90, mz - 30));
    if (mh < -1.2) c.setHex(0x8f8a6a);
    else if (mh < 0.3) c.setHex(swamp > 0.3 ? 0x4a4a32 : 0xa89a72);
    else if (mh < 1.4 + v * 0.5 && swamp < 0.3) c.setHex(0xc4b88f);
    else {
      c.setHex(0x6f9a62).lerp(new THREE.Color(0x557f58), clamp(v * 0.8 + 0.5, 0, 1)).lerp(new THREE.Color(0x2f5a44), forest * 0.85).lerp(new THREE.Color(0x4f5a3a), swamp * 0.9);
      if (this.isPath(mx, mz) < 2 + v) c.setHex(0x9a8a6a);
      if (slope < 0.78 || mh > 22 + v * 4) c.setHex(0x7f8588).lerp(new THREE.Color(0x676d70), clamp(v + 0.5, 0, 1));
      if (mh > 40 + v * 5 && slope > 0.6) c.setHex(0xe8eef2);
    }
  }
  mapColor(x, z, h, r, g, b) {
    if (h < SEA) return [r * 0.8, g * 0.85, b * 0.9];
    const sw = 1 - smoothstep(24, 44, Math.hypot(x + 78, (z - 110) * 1.2)), f = 1 - smoothstep(28, 70, Math.hypot(x + 90, z - 30));
    if (h > 22) return [r, g, b];
    if (this.isPath(x, z) < 2) return [170, 150, 112];
    return [lerp(lerp(110, 50, f), 80, sw), lerp(lerp(160, 100, f), 90, sw), lerp(lerp(110, 80, f), 60, sw)];
  }
  farIslandList() { return [[-330, -110, 'alvorecer'], [300, -230, 'vulcao'], [-300, 260, null]]; }

  buildVillage() {
    const B = new Batcher(), G = new Batcher();
    const cx = 10, cz = 116;
    const faceC = (x, z) => Math.atan2(cx - x, cz - z);
    // Paliçada de troncos
    for (let a = 0; a < 360; a += 9) {
      if ((a > 160 && a < 200) || (a > 340 || a < 20) || (a > 255 && a < 285)) continue;
      const r = 27, x = cx + Math.sin(a * Math.PI / 180) * r, z = cz + Math.cos(a * Math.PI / 180) * r, y = this.heightAt(x, z);
      B.setBase(x, y, z, 0); B.cyl(0.35, 0.4, 3.4, 6, 0x6b5238, 0, 1.6, 0); B.cone(0.38, 0.6, 6, 0x5b4228, 0, 3.6, 0);
      this.col.addCircle(x, z, 0.5);
    }
    // Casas de explorador (madeira escura, telhado de musgo)
    const houses = [[-14, 108, { roof: 0x4f6f4a, wall: 0xb8a888 }], [30, 108, { roof: 0x3f5f5a, wall: 0xc8b898 }], [-12, 128, { roof: 0x5a6a4a, wall: 0xa89878, chimney: false }], [32, 128, { roof: 0x4a5a5a, wall: 0xb8a888 }]];
    for (const [x, z, o] of houses) this.house(B, G, x, z, faceC(x, z), o);
    // Tenda de mapas (Oren) e torre de observação
    { const x = 10, z = 102, y = this.heightAt(x, z); B.setBase(x, y, z, 0);
      B.cone(4.2, 3.6, 6, 0x9a8a6a, 0, 2.0, 0); B.box(2.6, 0.9, 1.0, 0x6b4426, 0, 0.45, 2.6); B.box(1.6, 0.05, 1.2, 0xf4ecd8, 0, 0.92, 2.6, 0, 0.2, 0);
      this.col.addCircle(x, z, 3.6);
      const tx = 30, tz = 92, ty = this.heightAt(tx, tz); B.setBase(tx, ty, tz, 0.3);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.3, 8, 0.3, 0x5b4228, sx * 1.2, 4, sz * 1.2);
      B.box(3.2, 0.25, 3.2, 0x6b4426, 0, 7.2, 0); B.cone(2.6, 2, 4, 0x4f6f4a, 0, 9, 0, 0, Math.PI / 4, 0);
      G.setBase(tx, ty, tz, 0.3); G.box(0.3, 0.4, 0.3, 0xffc860, 0, 7.6, 0);
      this.col.addBox(tx, tz, 1.5, 1.5, 0.3);
    }
    // Lampiões com fogo azulado
    for (const [x, z] of [[0, 112], [20, 112], [10, 128], [10, 96], [-4, 120], [24, 120]]) this.lamp(B, G, x, z);
    for (const [x, z] of [[-4, 104], [24, 104], [-2, 134]]) this.barrel(B, x, z);
    for (const [x, z, s] of [[26, 100, 0.9], [27, 101.2, 0.7], [-6, 102, 0.9]]) this.crate(B, x, z, s, x * 0.2);
    buildDock(this, B, 14, 120);
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
    this.villageCenter = [cx, cz];
  }
  buildLandmarks() {
    const B = new Batcher(), G = new Batcher();
    const stone = 0x9aa0a0, stone2 = 0x7a8484, moss = 0x4f7a5a;
    // Ruínas de Aeloria: anel de colunas altas, altar central e arcos
    { const rx = 0, rz = 8, y = this.heightAt(rx, rz); B.setBase(rx, y, rz, 0); G.setBase(rx, y, rz, 0);
      B.cyl(14, 14.5, 0.4, 16, stone2, 0, 0.0, 0);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, h = [7, 3, 6.5, 2, 7, 4.5, 7, 1.5, 6, 3.5, 7, 2.5][i];
        B.cyl(0.7, 0.8, h, 8, stone, Math.sin(a) * 11, h / 2 + 0.2, Math.cos(a) * 11); if (h > 6) B.box(1.9, 0.5, 1.9, stone2, Math.sin(a) * 11, h + 0.4, Math.cos(a) * 11);
        B.box(1.4, 0.15, 0.9, moss, Math.sin(a) * 11, Math.min(h, 3) + 0.3, Math.cos(a) * 11, 0, a, 0);
        this.col.addCircle(rx + Math.sin(a) * 11, rz + Math.cos(a) * 11, 0.9); }
      B.box(3.6, 1.2, 2.4, stone2, 0, 0.6, -4); B.box(2.6, 0.3, 1.6, stone, 0, 1.35, -4);
      G.box(0.6, 0.06, 0.6, 0x8f7bff, 0, 1.52, -4);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; G.box(0.5, 0.05, 0.5, 0x9bffd8, Math.sin(a) * 6, 0.25, Math.cos(a) * 6); }
      this.col.addBox(rx, rz - 4, 1.8, 1.2, 0);
      // arco caído
      B.box(1, 5, 1, stone, -4, 2.5, 9); B.box(1, 3, 1, stone, 4, 1.5, 9); B.box(5, 1, 1.2, stone2, 2, 0.5, 11, 0, 0.4, 0);
      this.col.addCircle(-4, 17, 0.8); this.col.addCircle(4, 17, 0.8);
      this.ruinsCenter = [rx, rz];
    }
    // Templo Submerso (entrada da masmorra) — fachada com escadaria e portal brilhante
    { const tx = -128, tz = 72, y = this.heightAt(tx, tz); B.setBase(tx, y, tz, 0.5); G.setBase(tx, y, tz, 0.5);
      B.box(16, 1.2, 12, stone2, 0, 0.2, -3);
      for (let i = 0; i < 4; i++) B.box(10 - i * 0.8, 0.4, 1.4, stone, 0, 0.9 + i * 0.4, 3.6 - i * 1.0);
      for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4; B.cyl(0.55, 0.6, 7, 8, stone, x, 4.6, -1); }
      B.box(15, 1.2, 3, stone2, 0, 8.6, -1); B.prism(3.4, 3, 16, stone, 0, 9.2, -1, Math.PI / 2);
      B.box(12, 8, 1, stone2, 0, 4.6, -6.5);
      G.box(3.2, 5, 0.2, 0x5fe1d0, 0, 3.6, -5.9);
      const c = Math.cos(0.5), s = Math.sin(0.5);
      this.col.addBox(tx + (-6.5) * s, tz + (-6.5) * c, 6, 0.6, 0.5);
      for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4; this.col.addCircle(tx + x * c + -1 * s, tz - x * s + -1 * c, 0.7); }
      this.templeGate = [tx + (-5) * s, tz + (-5) * c, y];
    }
    // Caverna dos Ecos
    this.buildCaveRing(B, G, -34, -96, 13, 0x6a6e70, [0x9bffd8, 0x6fe3ff]);
    // Monte Nebuloso: marco de pedra no topo
    { let best = -Infinity, bx = 20, bz = -112;
      for (let x = -10; x <= 50; x += 2) for (let z = -140; z <= -90; z += 2) { const h = this.heightAt(x, z); if (h > best) { best = h; bx = x; bz = z; } }
      LOCATIONS.brumas_monte.x = bx; LOCATIONS.brumas_monte.z = bz; this.peak = [bx, bz];
      const y = this.minH(bx, bz, 2); B.setBase(bx, y, bz, 0); B.cyl(2, 2.4, 0.6, 7, stone, 0, 0.2, 0); B.box(0.8, 4, 0.8, stone2, 0, 2.2, 0); G.setBase(bx, y, bz, 0); G.box(0.4, 0.4, 0.85, 0x9bffd8, 0, 3.5, 0);
      this.col.addCircle(bx, bz, 1);
    }
    // Cachoeira do Véu (segredo): queda d'água em degrau de rocha
    { const x = 58, z = -52, y = this.heightAt(x, z);
      B.setBase(x, y, z, 0.6); B.dodeca(4, 0x6e7276, 0, 2, -5, 1.4, 1.6, 1); B.dodeca(3, 0x7e8286, -5, 1.5, -3, 1, 1.4, 1); B.dodeca(3, 0x7e8286, 5, 1.5, -3, 1, 1.4, 1);
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8, 1, 6), new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
      wf.position.set(x + Math.sin(0.6) * -2.4, y + 3.6, z + Math.cos(0.6) * -2.4); wf.rotation.y = 0.6; this.scene.add(wf);
      this.animated.push(() => { wf.material.opacity = 0.62 + Math.sin(this.time * 6) * 0.08; });
      this.col.addCircle(x + Math.sin(0.6) * -5, z + Math.cos(0.6) * -5, 4);
    }
    // Altar Esquecido (segredo)
    { const x = 150, z = 96, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.cyl(3, 3.2, 0.5, 8, stone2, 0, 0.1, 0); B.box(1.6, 1.2, 1, stone, 0, 0.9, 0);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; B.box(0.6, 2.6, 0.6, stone, Math.sin(a) * 2.6, 1.3, Math.cos(a) * 2.6); G.box(0.2, 0.3, 0.62, 0x8f7bff, Math.sin(a) * 2.6, 2.2, Math.cos(a) * 2.6); this.col.addCircle(x + Math.sin(a) * 2.6, z + Math.cos(a) * 2.6, 0.5); }
      this.altarPos = [x, z, y + 1.5];
    }
    // Construções abandonadas no pântano (cabanas sobre palafitas)
    for (const [x, z, r] of [[-96, 120, 0.4], [-60, 124, -0.8], [-84, 92, 1.6]]) {
      const y = Math.max(0.2, this.heightAt(x, z)); B.setBase(x, y, z, r);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl(0.15, 0.15, 2.4, 5, 0x4a3a2a, sx * 1.8, 0.9, sz * 1.4);
      B.box(4.2, 0.2, 3.4, 0x5b4a3a, 0, 2.1, 0); B.box(3.6, 2, 0.15, 0x6a5a48, 0, 3.1, -1.5); B.box(0.15, 2, 3, 0x6a5a48, 1.9, 3.1, 0);
      B.prism(3.8, 1.4, 4.4, 0x3a4a3a, 0, 4.1, 0, Math.PI / 2 + 0.15);
      this.col.addBox(x, z, 2.1, 1.7, r, y + 2.2);
      this.col.addPlatform(x, z, 2.1, 1.7, r, y + 2.2);
    }
    // Pontes de madeira sobre o rio
    for (const [x, z, r] of [[66, -32, 1.2], [80, 2, 1.0]]) {
      B.setBase(x, 0, z, r); B.box(3, 0.25, 12, 0x7a5a3a, 0, 1.0, 0); for (const s of [-1, 1]) B.box(0.12, 0.8, 12, 0x5b3a22, s * 1.4, 1.5, 0);
      this.col.addPlatform(x, z, 1.5, 6, r, 1.1);
    }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }
  buildCaveRing(B, G, cx, cz, R, rockC, crystals) {
    const cy = this.heightAt(cx, cz);
    const cave = { x: cx, z: cz, y: cy, r: R - 1.2 };
    const rockB = new Batcher();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      if (Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.45) continue;
      const s = 3.2 + ((i * 37) % 10) * 0.12;
      const x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R;
      rockB.setBase(x, cy, z, a); rockB.dodeca(s, i % 2 ? rockC : new THREE.Color(rockC).multiplyScalar(0.88).getHex(), 0, s * 0.7, 0, 1, 1.5, 0.9, i);
      this.col.addCircle(x, z, s * 0.85);
    }
    rockB.setBase(cx, cy, cz + R, 0);
    rockB.dodeca(2.2, rockC, -3.9, 2.2, 0.5, 1, 1.7, 1); rockB.dodeca(2.2, rockC, 3.9, 2.2, 0.5, 1, 1.7, 1);
    rockB.box(9, 1.6, 3.2, rockC, 0, 6.2, 0.3, 0, 0, 0.05);
    this.col.addCircle(cx - 3.9, cz + R + 0.5, 1.7); this.col.addCircle(cx + 3.9, cz + R + 0.5, 1.7);
    addB(this, rockB);
    const roof = new Batcher(); roof.setBase(cx, cy, cz, 0);
    roof.geo(new THREE.SphereGeometry(R + 2.5, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), rockC, 0, 4.6, 0, 0, 0, 0, 1, 0.5, 1);
    cave.roof = roof.build(); this.scene.add(cave.roof);
    B.setBase(cx, cy, cz, 0); B.cyl(R - 0.5, R - 0.5, 0.2, 12, 0x3a3a44, 0, 0.05, 0);
    G.setBase(cx, cy, cz, 0);
    for (let i = 0; i < 14; i++) { const a = i * 2.3, r = 6 + (i % 5) * 1.2, h = 1 + (i % 4) * 0.6; G.geo(new THREE.OctahedronGeometry(0.5, 0), crystals[i % crystals.length], Math.sin(a) * r, h * 0.5, Math.cos(a) * r, 0.3, a, 0.2, 0.7, h * 1.4, 0.7); }
    cave.light = new THREE.PointLight(crystals[0], 0, 30, 1.5); cave.light.position.set(cx, cy + 5, cz); this.scene.add(cave.light);
    (this.caves ||= []).push(cave);
    return cave;
  }
  vegTypes() {
    return {
      giant: { geo: giantTreeGeo(), max: 160, col: 0.9 },
      pine: { geo: pineGeo(0x2f5f4a), max: 420, col: 0.55 },
      willow: { geo: roundTreeGeo(0x4f7a6a), max: 160, col: 0.6 },
      dead: { geo: deadTreeGeo(), max: 120, col: 0.4 },
      bush: { geo: bushGeo(0x3f6a4a), max: 320, col: 0 },
      rock: { geo: rockGeo(0x7a8084), max: 260, col: 1 },
      grass: { geo: grassGeo(0x5f8a5a), max: 2600, col: 0 },
      reed: { geo: reedGeo(), max: 500, col: 0, decor: true },
      fl1: { geo: flowerGeo(0x9bffd8), max: 300, col: 0 },
      fl2: { geo: flowerGeo(0xb08aff), max: 300, col: 0 },
      mush: { geo: mushroomGeo(0xb57ad9), max: 160, col: 0 },
    };
  }
  vegBlocked(x, z, pad) {
    if (Math.hypot(x - 10, z - 116) < 30 + pad) return true;
    if (Math.hypot(x, z - 8) < 16 + pad) return true;
    if (Math.hypot(x + 128, z - 72) < 14 + pad) return true;
    if (Math.hypot(x + 34, z + 96) < 18 + pad) return true;
    if (Math.hypot(x - 150, z - 96) < 6 + pad) return true;
    if (Math.abs(x - 14) < 4 && z > 128) return true;
    if (this.isPath(x, z) < 3 + pad) return true;
    return false;
  }
  vegRule(place, blocked, x, z, h, slopeH, rng) {
    const r = rng();
    const forest = 1 - smoothstep(28, 72, Math.hypot(x + 90, z - 30));
    const swamp = 1 - smoothstep(24, 44, Math.hypot(x + 78, (z - 110) * 1.2));
    if (h < 1.6) { if (swamp > 0.3 && !blocked(x, z) && r < 0.12) place('reed', x, z, 0.8 + rng() * 0.6); else if (swamp > 0.3 && r < 0.14) place('dead', x, z, 0.7 + rng() * 0.4); return; }
    if (h > 22 || slopeH > 2.4) { if (r < 0.1) place('rock', x, z, 0.8 + rng() * 1.6); else if (r < 0.2 && h < 34 && !blocked(x, z)) place('pine', x, z, 0.7 + rng() * 0.5); return; }
    if (blocked(x, z)) { if (!blocked(x, z, -6) && r < 0.08) place('grass', x, z, 0.8 + rng() * 0.6); return; }
    if (swamp > 0.3) { if (r < 0.06) place('dead', x, z, 0.8 + rng() * 0.5); else if (r < 0.12) place('willow', x, z, 0.9 + rng() * 0.4); else if (r < 0.3) place('reed', x, z, 0.8 + rng() * 0.5); else if (r < 0.36) place('mush', x, z, 1 + rng() * 0.6); return; }
    if (forest > 0.15 && r < forest * 0.08) { place('giant', x, z, 0.9 + rng() * 0.5); return; }
    if (forest > 0.15 && r < forest * 0.3) { place('pine', x, z, 1.0 + rng() * 0.7); return; }
    if (r < 0.03) { place('willow', x, z, 0.8 + rng() * 0.5); return; }
    if (r < 0.07) { place('bush', x, z, 0.7 + rng() * 0.6); return; }
    if (r < 0.085) { place('rock', x, z, 0.4 + rng() * 0.8); return; }
    if (r < 0.3) { place('grass', x, z, 0.8 + rng() * 0.7); return; }
    if (r < 0.33) place(rng() < 0.5 ? 'fl1' : 'fl2', x, z, 0.8 + rng() * 0.6);
    else if (forest > 0.2 && r < 0.36) place('mush', x, z, 0.8 + rng() * 0.5);
  }
  vegExtras(place) { for (let i = 0; i < 8; i++) place('giant', -90 + Math.sin(i * 0.8) * 22, 30 + Math.cos(i * 0.8) * 22, 1.3); }

  chestDefs() {
    return [
      { id: 'bch_floresta', x: -104, z: 42, loot: [['pocao_vida_g', 2], ['madeira_antiga', 3]], gold: 90 },
      { id: 'bch_pantano', x: -96, z: 117, loot: [['cogumelo_pantano', 4], ['amuleto_concha', 1]], gold: 110, y: Math.max(0.2, this.heightAt(-96, 120)) + 2.2 },
      { id: 'bch_ruinas', x: 9, z: -2, loot: [['fragmento_runico', 1], ['pocao_energia_g', 2]], gold: 150 },
      { id: 'bch_caverna', x: -34, z: -103, rich: true, loot: [['cajado_geada', 1], ['prata', 3]], gold: 180 },
      { id: 'bch_monte', x: this.peak[0] + 1.6, z: this.peak[1] + 1.4, rich: true, loot: [['anel_nevoa', 1], ['pocao_vida_s', 1]], gold: 220 },
      { id: 'bch_cachoeira', x: 55, z: -57, rich: true, loot: [['montante_brumas', 1]], gold: 260 },
      { id: 'bch_lago', x: 64, z: 2, loot: [['enguia_brumas', 2], ['pocao_vida_g', 1]], gold: 70 },
    ];
  }
  nodeList() {
    const rng = this.rng, nodes = [];
    const tryPos = (cx, cz, r, cond) => { for (let k = 0; k < 40; k++) { const x = cx + (rng() - 0.5) * r * 2, z = cz + (rng() - 0.5) * r * 2; const h = this.heightAt(x, z); if (cond(h, x, z)) return [x, z]; } return null; };
    const add = (t, n, cx, cz, r, cond) => { for (let i = 0; i < n; i++) { const p = tryPos(cx, cz, r, cond); if (p) nodes.push([t, ...p]); } };
    const ok = (lo, hi) => (h, x, z) => h > lo && h < hi && this.isPath(x, z) > 2.5;
    add('herb', 5, 0, 60, 40, ok(1.5, 12));
    add('musgo', 9, -90, 30, 38, ok(2, 18));
    add('cogumelo', 8, -78, 110, 26, ok(0.3, 3));
    add('wood', 4, 40, 60, 30, ok(2, 16));
    add('madeira_antiga', 9, -90, 30, 40, ok(2, 18));
    add('ore', 4, -10, -60, 30, ok(8, 30));
    add('prata', 8, 20, -90, 40, ok(10, 34));
    for (let i = 0; i < 4; i++) { const a = 0.8 + i * 1.4; nodes.push([i % 2 ? 'crystal' : 'prata', -34 + Math.sin(a) * 7, -96 + Math.cos(a) * 7]); }
    return nodes;
  }
  stationList() { return [['bigorna', 26, 116, 1.4], ['alambique', -6, 116, -1.4], ['bancada', 18, 130, 3], ['fogueira', 10, 120, 0]]; }
  fishingList() { return [[80, 30], [100, 6], [-70, 116], [22, 156]]; }
  buildSpecials() {
    const game = this.game;
    // Tabuleta Rúnica no altar das ruínas (missão Os Afogados de Aeloria)
    { const [rx, rz] = this.ruinsCenter; const y = this.heightAt(rx, rz) + 1.55; this.addQuestObject('tabuleta_runica', 'q_b_cavaleiros', rx, rz - 4, y, 'Pegar a Tabuleta Rúnica', 0x8f7bff); }
    // Altar Esquecido: bênção (segredo) +1 ponto de habilidade, uma vez
    { const [x, z, y] = this.altarPos;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), glowMat(0x8f7bff, 1.2)); orb.position.set(x, y + 0.8, z); this.scene.add(orb);
      this.animated.push((dt) => { orb.rotation.y += dt; orb.visible = !game.x3?.shrines?.includes('altarBrumas'); });
      this.addInteractable({ kind: 'secret', pos: new THREE.Vector3(x, y, z), radius: 2.8, label: () => 'Tocar o Altar Esquecido', marker: true, enabled: () => !game.x3?.shrines?.includes('altarBrumas'),
        interact: async () => { const r = await game.eco.run('shrine', { id: 'altarBrumas' }, { key: 'shrine' }); if (r.ok) game.effects.burst(orb.position.clone(), 0x8f7bff, 40, 6); } });
    }
    // Portal do Templo Submerso (masmorra)
    { const [x, z, y] = this.templeGate; this.addDungeonGate('dg_brumas', x, z, y + 1); }
    this.addSigns([[2, 92, 'Ruínas de Aeloria ↑'], [-18, 112, 'Pântano Sombrio ←'], [-96, 86, 'Templo Submerso ←'], [30, 18, 'Lago Profundo →'], [-12, -30, 'Caverna dos Ecos ↑'], [14, 136, 'Píer: Maren (viagens) ↓']]);
  }
  addDungeonGate(dgId, x, z, y) {
    const game = this.game, dg = DUNGEONS[dgId];
    this.addInteractable({ kind: 'dungeon', pos: new THREE.Vector3(x, y, z), radius: 4, marker: true, label: () => `Entrar: ${dg.name} (nív. ${dg.level})`, enabled: () => true, interact: () => game.enterDungeon(dgId) });
  }
}

// =====================================================================================
//                               ILHA DO VULCÃO RUBRO
// =====================================================================================
const V_PATHS = [
  [[0, 104], [-4, 70], [-8, 40], [-4, 10], [0, -36]],      // vila → cratera
  [[10, 100], [50, 80], [90, 56], [104, 44]],              // vila → minas
  [[-12, 100], [-50, 70], [-90, 46], [-110, 36]],          // vila → cavernas
  [[90, 50], [112, 10], [112, -30]],                       // minas → ruínas
  [[-8, 40], [-40, 10], [-62, -14]],                       // → portões do coração
  [[4, 120], [4, 150]],                                    // vila → píer
];
export const LAVA_PATH = [[-14, -62], [-40, -48], [-80, -30], [-96, -4], [-118, 0], [-150, -12], [-196, -22]];
const LAVA_Y = 1.25;

export class VulcaoWorld extends World {
  constructor(game) { super(game, 'vulcao'); this.paths = V_PATHS; this.fireflySpot = [-70, -20, 4, 60, 0xff8a3d]; this.birdCenter = [60, 120]; }
  makeTheme() {
    return { skyTop: 0x5a4a5a, horizon: 0xd8a888, bottom: 0x9a7a6a, fog: 0xb89a8a, hemiSky: 0xffd8c0, hemiGround: 0x5a3a2a, hemi: 1.0, sun: 1.9, sunColor: 0xffd8b0,
      shallow: 0x4fa8b8, deep: 0x1d3f6a, cloud: 0x8a7a7a, fogMul: 0.75 };
  }
  makeZones() {
    return [
      { x: 0, z: 108, r: 34, h: 5 },     // vila
      { x: 0, z: -62, r: 26, h: 15 },    // cratera (arena do dragão)
      { x: 112, z: -40, r: 24 },         // ruínas
      { x: 104, z: 44, r: 18 },          // minas
      { x: -112, z: 34, r: 16 },         // cavernas
      { x: -62, z: -18, r: 12 },         // portões
      { x: 150, z: 104, r: 12, h: 2.2 },  // fontes termais
    ];
  }
  lavaMask(x, z) { return distToPolyline(x, z, LAVA_PATH) < 9 || (Math.hypot(x, z + 62) > 26 && Math.hypot(x, z + 62) < 32); }
  baseHeight(x, z) {
    const n = this.noise;
    const d = Math.hypot(x, (z - 18) * 1.05) / 178;
    const coast = d + n.fbm(x * 0.012 - 4, z * 0.012 + 2, 3) * 0.22;
    const m = 1 - smoothstep(0.64, 1.0, coast);
    const land = 4 + (n.fbm(x * 0.02, z * 0.02, 4) + 0.5) * 5;
    let h = -9 + (land + Math.max(0, n.fbm(x * 0.01, z * 0.01, 3)) * 12 + 9) * m;
    // Vulcão: cone largo com cratera
    const dv = Math.hypot(x, (z + 62) * 1.05);
    const cone = Math.max(0, 1 - dv / 120);
    h += cone * cone * 62 * clamp(m * 1.3, 0, 1) + n.ridged(x * 0.04, z * 0.04, 3) * 6 * cone;
    if (dv < 34) h = lerp(h, 15, 1 - smoothstep(24, 34, dv));
    // Rio de lava escava um canal
    const dl = distToPolyline(x, z, LAVA_PATH);
    if (dl < 12) h = lerp(h, Math.min(h, 0.6), 1 - smoothstep(5, 12, dl));
    // trilha de acesso à cratera (rampa ao sul)
    const dp = distToPolyline(x, z, V_PATHS[0]);
    if (dp < 7 && z < 40 && z > -36) h = lerp(h, Math.min(h, 8 + (40 - z) * 0.1), 1 - smoothstep(3, 7, dp));
    return h;
  }
  terrainColor(c, mx, mz, mh, slope, v) {
    const dl = distToPolyline(mx, mz, LAVA_PATH);
    if (mh < -1.2) c.setHex(0x3a3434);
    else if (mh < 1.4 + v * 0.4 && dl > 14) c.setHex(0x4a4444);
    else {
      c.setHex(0x6a5a50).lerp(new THREE.Color(0x4a3f3a), clamp(v * 0.8 + 0.5, 0, 1));
      const green = 1 - smoothstep(20, 60, Math.hypot(mx - 20, mz - 100));
      c.lerp(new THREE.Color(0x6f7a4a), green * 0.7);
      if (this.isPath(mx, mz) < 2 + v) c.setHex(0x8a6a50);
      if (slope < 0.75 || mh > 22) c.setHex(0x4a4044).lerp(new THREE.Color(0x3a3034), clamp(v + 0.5, 0, 1));
      if (dl < 14) c.lerp(new THREE.Color(0x8a2a1a), 1 - smoothstep(6, 14, dl));
      const cr = Math.hypot(mx, mz + 62);
      if (cr < 26) c.setHex(0x3a2e2e).lerp(new THREE.Color(0x5a2a1e), clamp(v + 0.5, 0, 1) * 0.6);
    }
  }
  mapColor(x, z, h, r, g, b) {
    if (h < SEA) return [r * 0.7, g * 0.8, b * 0.9];
    if (this.lavaMask(x, z) && h < LAVA_Y) return [255, 110, 40];
    if (Math.hypot(x, z + 62) < 26) return [80, 60, 60];
    if (this.isPath(x, z) < 2) return [150, 110, 80];
    const k = clamp(h / 50, 0, 1); return [lerp(120, 80, k), lerp(105, 70, k), lerp(95, 70, k)];
  }
  farIslandList() { return [[-320, -60, 'alvorecer'], [-260, 260, 'brumas'], [300, 220, null]]; }
  buildWaterSky() {
    super.buildWaterSky();
    // Lava: plano emissivo animado, visível apenas nos canais (máscara por vértice)
    const S = 440, n = 110, lg = new THREE.PlaneGeometry(S, S, n, n); lg.rotateX(-Math.PI / 2);
    const p = lg.attributes.position, mask = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) mask[i] = this.lavaMask(p.getX(i), p.getZ(i)) ? 1 : 0;
    lg.setAttribute('aMask', new THREE.BufferAttribute(mask, 1));
    this.lavaMat = new THREE.ShaderMaterial({
      uniforms: { uTime: this.windUniform },
      vertexShader: 'attribute float aMask; varying float vMask; varying vec3 vW; void main(){ vMask = aMask; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime; varying float vMask; varying vec3 vW;
        void main(){ if (vMask < 0.5) discard; float t = sin(vW.x * 0.35 + uTime * 1.3) * sin(vW.z * 0.3 - uTime * 0.9) * 0.5 + 0.5;
          float k = sin((vW.x + vW.z) * 0.9 + uTime * 2.0) * 0.5 + 0.5; vec3 c = mix(vec3(0.85,0.18,0.03), vec3(1.0,0.62,0.12), t * 0.8 + k * 0.2);
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.lava = new THREE.Mesh(lg, this.lavaMat); this.lava.position.y = LAVA_Y; this.scene.add(this.lava);
    this.lavaLight = new THREE.PointLight(0xff6a2a, 40, 60, 1.5); this.lavaLight.position.set(-60, 8, -30); this.scene.add(this.lavaLight);
  }
  extraUpdate(dt, ppos) {
    const p = this.game.player;
    if (!this.game.running || p.dead) return;
    if (this.lavaMask(p.pos.x, p.pos.z) && p.pos.y < LAVA_Y + 0.5) {
      this.lavaT = (this.lavaT || 0) - dt;
      if (this.lavaT <= 0) { this.lavaT = 0.5; this.game.combat.envDamage(Math.round(this.game.progression.stats.maxHp * 0.08 + 10), 'A lava queima!'); }
    }
  }
  buildVillage() {
    const B = new Batcher(), G = new Batcher();
    const cx = 0, cz = 108;
    const faceC = (x, z) => Math.atan2(cx - x, cz - z);
    // Casas de pedra escura
    const houses = [[-22, 118, { roof: 0x5a3a3a, wall: 0x9a8a7a }], [22, 118, { roof: 0x4a3a3a, wall: 0x8a7a6a }], [20, 96, { roof: 0x6a3a2a, wall: 0x9a8a7a, w: 7 }], [-8, 126, { roof: 0x5a3a2a, wall: 0x8a7a6a, chimney: true }], [12, 128, { roof: 0x4a2a2a, wall: 0x9a8a7a }]];
    for (const [x, z, o] of houses) this.house(B, G, x, z, faceC(x, z), o);
    // A Grande Forja: galpão de pedra com fornalha e chaminé
    { const x = -20, z = 96, y = this.minH(x, z, 5), rot = faceC(x, z); B.setBase(x, y, z, rot); G.setBase(x, y, z, rot);
      B.box(12, 0.5, 9, 0x5a5050, 0, 0.25, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.6, 5, 0.6, 0x3a3030, sx * 5.6, 2.8, sz * 4.2);
      B.prism(9.6, 2.4, 12.6, 0x3a2a2a, 0, 5.3, 0, Math.PI / 2);
      B.box(4, 3.4, 3, 0x6a5a50, 0, 2.0, -2.6); G.box(2.4, 1.4, 0.1, 0xff6a2a, 0, 1.6, -1.05);
      B.box(1.6, 6, 1.6, 0x5a4a44, 0, 7, -2.6);
      B.box(1.2, 0.8, 0.8, 0x3b3b44, -3, 0.9, 1.6); B.box(1.6, 0.3, 0.6, 0x3b3b44, -3, 1.4, 1.6);
      this.col.addBox(x, z, 6, 4.5, rot, y + 99);
      this.forgePos = [x, z];
      const fl = new THREE.PointLight(0xff6a2a, 30, 24, 1.6); fl.position.set(x, y + 3, z); this.scene.add(fl);
    }
    // Trilhos e carrinhos de mineração
    for (let i = 0; i < 10; i++) { const x = 20 + i * 4, z = 104 - i * 2.6, y = this.heightAt(x, z); B.setBase(x, y, z, -1.0); B.box(2, 0.1, 0.25, 0x5b3a22, 0, 0.05, 0); B.box(0.08, 0.1, 4, 0x6a6a72, 0.6, 0.15, 0); B.box(0.08, 0.1, 4, 0x6a6a72, -0.6, 0.15, 0); }
    for (const [x, z] of [[30, 100], [-6, 98]]) { const y = this.heightAt(x, z); B.setBase(x, y, z, 0.5); B.box(1.4, 0.8, 2, 0x5a4a3a, 0, 0.7, 0); B.ico(0.5, 0x3a2f45, 0, 1.2, 0.2); B.ico(0.4, 0x6e6a66, 0.3, 1.2, -0.4); this.col.addBox(x, z, 0.8, 1.1, 0.5); }
    for (const [x, z] of [[-10, 108], [10, 108], [0, 96], [0, 120], [-14, 104], [14, 112]]) this.lamp(B, G, x, z);
    for (const [x, z] of [[-30, 104], [8, 92], [-4, 132]]) this.barrel(B, x, z);
    buildDock(this, B, 4, 124);
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }
  buildLandmarks() {
    const B = new Batcher(), G = new Batcher();
    const basalt = 0x4a4044, basalt2 = 0x3a3034;
    // Minas Abandonadas: boca de mina com escoras de madeira na encosta
    { const x = 104, z = 44, y = this.heightAt(x, z); B.setBase(x, y, z, 0.9); G.setBase(x, y, z, 0.9);
      B.dodeca(7, 0x5a4a44, 0, 2, -7, 1.6, 1.1, 1); B.box(6, 6, 1.2, 0x2a2020, 0, 3, -2.4);
      for (const s of [-1, 1]) B.box(0.6, 6, 0.6, 0x6b4426, s * 3, 3, -1.6); B.box(7, 0.6, 0.8, 0x6b4426, 0, 6.1, -1.6);
      G.box(0.3, 0.4, 0.3, 0xffb347, 2.6, 4.5, -1.2); G.box(0.3, 0.4, 0.3, 0xffb347, -2.6, 4.5, -1.2);
      for (let i = 0; i < 6; i++) B.box(2, 0.1, 0.25, 0x5b3a22, 0, 0.05, i * 2.2 - 1);
      B.box(1.4, 0.8, 2, 0x5a4a3a, 2.4, 0.7, 4); B.ico(0.5, 0x6e6a66, 2.4, 1.2, 4);
      const c = Math.cos(0.9), s = Math.sin(0.9);
      this.col.addCircle(x + (-7) * s, z + (-7) * c, 8); this.col.addBox(x + 2.4 * c + 4 * s, z - 2.4 * s + 4 * c, 0.8, 1.1, 0.9);
      this.minePos = [x + 6 * s + 1, z + 6 * c + 2];
    }
    // Ruínas de Pyros: templo de basalto com colunas negras
    { const rx = 112, rz = -40, y = this.heightAt(rx, rz); B.setBase(rx, y, rz, -0.4); G.setBase(rx, y, rz, -0.4);
      B.box(20, 0.6, 16, basalt2, 0, 0.1, 0);
      for (let i = 0; i < 8; i++) { const x = i < 4 ? -8 : 8, z = -6 + (i % 4) * 4, h = [6, 3, 5.5, 2][i % 4] + (i > 3 ? 1 : 0);
        B.cyl(0.7, 0.8, h, 6, basalt, x, h / 2 + 0.4, z); G.box(0.12, h * 0.6, 0.12, 0xff6a2a, x, h * 0.45, z + 0.72);
        const c = Math.cos(-0.4), s = Math.sin(-0.4); this.col.addCircle(rx + x * c + z * s, rz - x * s + z * c, 0.9); }
      B.box(4, 2, 3, basalt2, 0, 1.2, -6); G.box(1.4, 0.2, 1.4, 0xff4a1a, 0, 2.3, -6);
      this.ruinsCenter = [rx, rz];
    }
    // Cratera de Ignarok: obeliscos ao redor da arena e ninho
    { const y = this.heightAt(0, -62);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, x = Math.sin(a) * 23, z = -62 + Math.cos(a) * 23; if (Math.abs(a - Math.PI) < 0.5) continue;
        B.setBase(x, this.heightAt(x, z), z, a); B.box(1.2, 7, 1.2, basalt2, 0, 3.5, 0); G.setBase(x, this.heightAt(x, z), z, a); G.box(0.3, 1.2, 1.25, 0xff6a2a, 0, 5.5, 0); this.col.addCircle(x, z, 0.9); }
      B.setBase(0, y, -74, 0); for (let i = 0; i < 9; i++) B.dodeca(1.4, 0x2a2020, Math.sin(i * 0.7) * 5, 0.4, Math.cos(i * 0.7) * 3, 1, 0.6, 1, i);
    }
    // Portões do Coração (entrada da masmorra)
    { const x = -62, z = -18, y = this.heightAt(x, z); B.setBase(x, y, z, 0.8); G.setBase(x, y, z, 0.8);
      B.box(2, 9, 2, basalt, -4, 4.5, 0); B.box(2, 9, 2, basalt, 4, 4.5, 0); B.box(11, 2, 2.4, basalt2, 0, 9.4, 0);
      B.cone(1.4, 3, 4, basalt2, -4, 10.5, 0); B.cone(1.4, 3, 4, basalt2, 4, 10.5, 0);
      G.box(6, 7.4, 0.3, 0xff5a1f, 0, 3.8, -0.2);
      const c = Math.cos(0.8), s = Math.sin(0.8);
      this.col.addCircle(x + (-4) * c, z - (-4) * s, 1.4); this.col.addCircle(x + 4 * c, z - 4 * s, 1.4);
      this.heartGate = [x + Math.sin(0.8) * 1.5, z + Math.cos(0.8) * 1.5, y];
    }
    // Cavernas Minerais
    BrumasWorld.prototype.buildCaveRing.call(this, B, G, -112, 34, 13, 0x4a4044, [0xff4a3a, 0xffb347]);
    // Fontes Termais (segredo): poças de água quente com vapor
    { const x = 150, z = 104, y = this.heightAt(x, z); B.setBase(x, y, z, 0);
      for (let i = 0; i < 3; i++) { const a = i * 2.1, px = Math.sin(a) * 4, pz = Math.cos(a) * 4; B.cyl(2.2, 2.4, 0.4, 9, 0x9a8a7a, px, 0.1, pz); G.setBase(x, y, z, 0); G.cyl(1.9, 1.9, 0.05, 9, 0x6fd8e0, px, 0.33, pz); }
      this.springPos = [x, z, y];
    }
    // Obelisco de Obsidiana (segredo)
    { const x = -150, z = -88, y = this.heightAt(x, z); B.setBase(x, y, z, 0.3); B.box(1.8, 9, 1.8, 0x1e1a26, 0, 4.5, 0); B.cone(1.3, 2, 4, 0x1e1a26, 0, 10, 0, 0, Math.PI / 4, 0);
      G.setBase(x, y, z, 0.3); G.box(0.25, 6, 1.85, 0xb07bff, 0, 4.5, 0); this.col.addCircle(x, z, 1.3); this.obeliskPos = [x, z, y]; }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }
  vegTypes() {
    return {
      dead: { geo: deadTreeGeo(0x3a3030), max: 260, col: 0.4 },
      ash: { geo: pineGeo(0x5a5a4a), max: 160, col: 0.55 },
      palm: { geo: palmGeo(), max: 50, col: 0.4 },
      spike: { geo: spikeGeo(), max: 160, col: 0.6 },
      rock: { geo: rockGeo(0x4a4044), max: 360, col: 1 },
      bush: { geo: bushGeo(0x5a6a3a), max: 200, col: 0 },
      grass: { geo: grassGeo(0x7a7a4a), max: 1400, col: 0 },
      fl1: { geo: flowerGeo(0xff6a3d), max: 200, col: 0 },
    };
  }
  vegBlocked(x, z, pad) {
    if (Math.hypot(x, z - 108) < 32 + pad) return true;
    if (Math.hypot(x, z + 62) < 34 + pad) return true;
    if (Math.hypot(x - 112, z + 40) < 14 + pad) return true;
    if (Math.hypot(x - 104, z - 44) < 12 + pad) return true;
    if (Math.hypot(x + 112, z - 34) < 17 + pad) return true;
    if (Math.hypot(x + 62, z + 18) < 8 + pad) return true;
    if (Math.hypot(x - 150, z - 104) < 9 + pad) return true;
    if (distToPolyline(x, z, LAVA_PATH) < 11) return true;
    if (Math.abs(x - 4) < 4 && z > 128) return true;
    if (this.isPath(x, z) < 3 + pad) return true;
    return false;
  }
  vegRule(place, blocked, x, z, h, slopeH, rng) {
    const r = rng();
    const green = 1 - smoothstep(20, 70, Math.hypot(x - 20, z - 100));
    if (h < 1.6) { if (green > 0.2 && !blocked(x, z, 1) && r < 0.05) place('palm', x, z, 0.8 + rng() * 0.4); return; }
    if (blocked(x, z)) { if (!blocked(x, z, -6) && r < 0.05 && green > 0.3) place('grass', x, z, 0.8 + rng() * 0.6); return; }
    if (h > 20 || slopeH > 2.4) { if (r < 0.12) place('rock', x, z, 0.8 + rng() * 1.8); else if (r < 0.16) place('spike', x, z, 0.7 + rng() * 0.8); return; }
    if (green > 0.2) { if (r < 0.04) place('ash', x, z, 0.9 + rng() * 0.4); else if (r < 0.08) place('bush', x, z, 0.7 + rng() * 0.5); else if (r < 0.3) place('grass', x, z, 0.8 + rng() * 0.6); else if (r < 0.32) place('fl1', x, z, 0.8); return; }
    if (r < 0.03) place('dead', x, z, 0.8 + rng() * 0.5);
    else if (r < 0.05) place('spike', x, z, 0.6 + rng() * 0.7);
    else if (r < 0.1) place('rock', x, z, 0.5 + rng() * 1.0);
    else if (r < 0.12) place('ash', x, z, 0.8 + rng() * 0.3);
  }
  vegExtras() {}
  chestDefs() {
    return [
      { id: 'vch_minas', x: this.minePos[0], z: this.minePos[1], loot: [['obsidiana', 3], ['pocao_vida_s', 1]], gold: 260 },
      { id: 'vch_ruinas', x: 114, z: -50, rich: true, loot: [['espada_obsidiana', 1]], gold: 320 },
      { id: 'vch_cavernas', x: -112, z: 27, rich: true, loot: [['rubi_igneo', 1], ['cetro_vulcao', 1]], gold: 300 },
      { id: 'vch_fontes', x: 156, z: 100, rich: true, loot: [['banquete_vulcao', 2], ['anel_obsidiana', 1]], gold: 380 },
      { id: 'vch_rio', x: -90, z: 12, loot: [['flor_brasa', 3], ['pocao_energia_g', 2]], gold: 180 },
      { id: 'vch_obelisco', x: -146, z: -84, rich: true, loot: [['fragmento_runico', 2], ['amuleto_brasa', 1]], gold: 400 },
    ];
  }
  nodeList() {
    const rng = this.rng, nodes = [];
    const tryPos = (cx, cz, r, cond) => { for (let k = 0; k < 40; k++) { const x = cx + (rng() - 0.5) * r * 2, z = cz + (rng() - 0.5) * r * 2; const h = this.heightAt(x, z); if (cond(h, x, z)) return [x, z]; } return null; };
    const add = (t, n, cx, cz, r, cond) => { for (let i = 0; i < n; i++) { const p = tryPos(cx, cz, r, cond); if (p) nodes.push([t, ...p]); } };
    const ok = (lo, hi) => (h, x, z) => h > lo && h < hi && this.isPath(x, z) > 2.5 && distToPolyline(x, z, LAVA_PATH) > 11 && Math.hypot(x, z + 62) > 34;
    add('obsidiana', 10, -20, -30, 50, ok(6, 40));
    add('ore', 4, 90, 30, 30, ok(2, 30));
    add('prata', 4, 80, 50, 30, ok(2, 30));
    add('madeira_cinzas', 8, 40, 60, 50, ok(2, 20));
    add('flor_brasa', 9, -70, -10, 40, (h, x, z) => h > 1.4 && h < 20 && distToPolyline(x, z, LAVA_PATH) < 18 && distToPolyline(x, z, LAVA_PATH) > 10);
    add('herb', 4, 30, 100, 30, ok(1.5, 10));
    for (let i = 0; i < 5; i++) { const a = 0.8 + i * 1.2; nodes.push([i % 2 ? 'rubi' : 'obsidiana', -112 + Math.sin(a) * 7, 34 + Math.cos(a) * 7]); }
    return nodes;
  }
  stationList() { const [fx, fz] = this.forgePos; return [['bigorna', fx + 4, fz + 6, 0.4], ['alambique', 14, 104, -0.6], ['bancada', -12, 116, 0.8], ['fogueira', 4, 112, 0]]; }
  fishingList() { return [[150, 104], [20, 160], [-40, 150]]; }
  buildSpecials() {
    const game = this.game;
    // Diário do Capataz (missão Vozes nas Minas)
    { const [x, z] = this.minePos; this.addQuestObject('diario_capataz', 'q_v_minas', x + 2, z - 2, this.heightAt(x + 2, z - 2) + 0.6, 'Pegar o Diário do Capataz', 0xd9b07a); }
    // Fontes termais: banho restaura vida e energia
    { const [x, z, y] = this.springPos;
      this.addInteractable({ kind: 'secret', pos: new THREE.Vector3(x, y + 0.5, z), radius: 6, label: () => 'Banhar-se nas Fontes Termais', enabled: () => true, marker: !game.state.flags.springs,
        interact: () => { const p = game.player; p.hp = game.progression.stats.maxHp; p.energy = game.progression.stats.maxEnergy; game.effects.burst(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0x9fe8ff, 30, 3); game.audio.play('heal'); game.ui.toast('As águas termais restauram você.', 'gold'); if (!game.state.flags.springs) { game.state.flags.springs = true; game.save.save(); } } });
    }
    // Obelisco: +2 pontos de atributo (segredo), uma vez
    { const [x, z, y] = this.obeliskPos;
      this.addInteractable({ kind: 'secret', pos: new THREE.Vector3(x, y + 1, z + 1.5), radius: 3, label: () => 'Tocar o Obelisco de Obsidiana', marker: true, enabled: () => !game.x3?.shrines?.includes('obelisco'),
        interact: async () => { const r = await game.eco.run('shrine', { id: 'obelisco' }, { key: 'shrine' }); if (r.ok) game.effects.burst(new THREE.Vector3(x, y + 4, z), 0xb07bff, 40, 6); } });
    }
    { const [x, z, y] = this.heartGate; BrumasWorld.prototype.addDungeonGate.call(this, 'dg_vulcao', x, z, y + 1); }
    this.addSigns([[-2, 86, 'Cratera de Ignarok ↑ (chefe mundial)'], [28, 90, 'Minas Abandonadas →'], [-30, 90, 'Cavernas Minerais ←'], [-36, 18, 'Portões do Coração ↖'], [4, 136, 'Píer: Capitão Brask (viagens) ↓']]);
  }
}

// =====================================================================================
//                                     MASMORRAS
// =====================================================================================
export class DungeonWorld extends World {
  constructor(game, dgId) {
    super(game, DUNGEONS[dgId].island);
    this.id = dgId; this.dungeon = DUNGEONS[dgId]; this.isDungeon = true;
    // 4.4: Provação personalizada — as armadilhas só existem com o modificador 'armadilhas'
    if (this.dungeon.trial) { this.trial = sanitizeTrial(game.trialCfg || {}); if (!(this.trial?.mods || []).includes('armadilhas')) this.dungeon = { ...this.dungeon, traps: [] }; }
    this.vulcao = this.dungeon.theme === 'vulcao';
    this.bounds = { cx: 0, cz: -70, r: 200 };
    this.paths = []; this.indoor = true;
    this.runOpened = new Set(); this.bossDefeated = false; this.dgFlags = {};
  }
  makeZones() { return []; }
  makeTheme() {
    const th = this.dungeon?.theme;
    if (th === 'biblioteca') return { skyTop: 0x0e0a1a, horizon: 0x1a1430, bottom: 0x0e0a1a, fog: 0x1a1430, hemiSky: 0xc8b0ff, hemiGround: 0x1a1430, hemi: 0.95, sun: 0.55, sunColor: 0xd8c0ff, shallow: 0, deep: 0, cloud: 0, fogMul: 0.4 };
    // 4.4: temas das masmorras novas
    if (th === 'naufragio') return { skyTop: 0x04121c, horizon: 0x0a2a3a, bottom: 0x04121c, fog: 0x0a2a3a, hemiSky: 0x7ae8e0, hemiGround: 0x0a2020, hemi: 1.0, sun: 0.65, sunColor: 0x9ff0ff, shallow: 0, deep: 0, cloud: 0, fogMul: 0.42 };
    if (th === 'piramide') return { skyTop: 0x140c04, horizon: 0x2a1a0a, bottom: 0x140c04, fog: 0x2a1a0a, hemiSky: 0xffd08a, hemiGround: 0x2a1a0a, hemi: 1.0, sun: 0.65, sunColor: 0xffc870, shallow: 0, deep: 0, cloud: 0, fogMul: 0.4 };
    if (th === 'cidadela') return { skyTop: 0x0a0a24, horizon: 0x1a1a44, bottom: 0x0a0a24, fog: 0x1a1a44, hemiSky: 0xd8d8ff, hemiGround: 0x1a1a3a, hemi: 1.1, sun: 0.7, sunColor: 0xe8e0ff, shallow: 0, deep: 0, cloud: 0, fogMul: 0.45 };
    if (th === 'eco') return { skyTop: 0x0e0618, horizon: 0x24103a, bottom: 0x0e0618, fog: 0x24103a, hemiSky: 0xd8a8ff, hemiGround: 0x1a0a2a, hemi: 1.0, sun: 0.6, sunColor: 0xc89bff, shallow: 0, deep: 0, cloud: 0, fogMul: 0.42 };
    if (th === 'abismo') return { skyTop: 0x050f1a, horizon: 0x0a1a2a, bottom: 0x050f1a, fog: 0x0a1a2a, hemiSky: 0x9fe8ff, hemiGround: 0x0a1a2a, hemi: 1.0, sun: 0.6, sunColor: 0xbff4ff, shallow: 0, deep: 0, cloud: 0, fogMul: 0.45 };
    return this.dungeon && this.dungeon.theme === 'vulcao'
      ? { skyTop: 0x1a0a08, horizon: 0x2a1410, bottom: 0x1a0a08, fog: 0x2a1410, hemiSky: 0xff9a6a, hemiGround: 0x2a1410, hemi: 0.9, sun: 0.6, sunColor: 0xff8a5a, shallow: 0, deep: 0, cloud: 0, fogMul: 0.35 }
      : { skyTop: 0x0a141a, horizon: 0x10242a, bottom: 0x0a141a, fog: 0x10242a, hemiSky: 0x9adcd0, hemiGround: 0x1a2a2a, hemi: 0.9, sun: 0.6, sunColor: 0x9adcd0, shallow: 0, deep: 0, cloud: 0, fogMul: 0.35 };
  }
  baseHeight() { return 0; }
  walkable(x, z) {
    const rooms = this.dungeon.rooms;
    for (const [cx, cz, w, d] of rooms) if (Math.abs(x - cx) <= w / 2 && Math.abs(z - cz) <= d / 2) return true;
    for (let i = 0; i < rooms.length - 1; i++) {
      const [ax, az] = rooms[i], [bx, bz] = rooms[i + 1];
      // corredor em L: primeiro em Z a partir de A, depois em X até B
      if (Math.abs(x - ax) <= 2.5 && z <= Math.max(az, bz) + 2.5 && z >= Math.min(az, bz) - 2.5) return true;
      if (Math.abs(z - bz) <= 2.5 && x <= Math.max(ax, bx) + 2.5 && x >= Math.min(ax, bx) - 2.5) return true;
    }
    return false;
  }
  buildTerrain() { this.H.fill(0); }
  buildWaterSky() {
    const T = this.theme;
    this.sunDir = new THREE.Vector3(0.3, 1, 0.2).normalize();
    this.hemi = new THREE.HemisphereLight(T.hemiSky, T.hemiGround, T.hemi); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(T.sunColor, T.sun); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 160;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.sky = new THREE.Mesh(new THREE.IcosahedronGeometry(500, 1), new THREE.MeshBasicMaterial({ color: T.skyTop, side: THREE.BackSide, fog: false }));
    this.scene.add(this.sky);
    this.waterMat = { uniforms: { uFogNear: { value: 0 }, uFogFar: { value: 0 }, uFogColor: { value: new THREE.Color() } } };
    this.clouds = []; this.farIslands = null;
  }
  buildVillage() {
    const B = new Batcher(), G = new Batcher();
    const v = this.vulcao, th = this.dungeon.theme;
    const PAL = { biblioteca: [0x4a3a5a, 0x3e3050, 0x5a4a3a, 0xc89bff], abismo: [0x2a3a4a, 0x22303e, 0x3a5060, 0x9fe8ff],
      naufragio: [0x4a3e30, 0x3e3428, 0x2a4a4a, 0x5ff0d8], piramide: [0x8a6a40, 0x7a5c36, 0xa8865a, 0xffc84a], cidadela: [0x5a5a7a, 0x4a4a6a, 0xd8d8e8, 0x9fb8ff], eco: [0x3a2a4a, 0x2e2040, 0x4a3a5a, 0xc89bff] }[th];
    const floorC = PAL ? PAL[0] : v ? 0x3a2e2e : 0x3a4a4a, floorC2 = PAL ? PAL[1] : v ? 0x2e2424 : 0x2e3c3c, wallC = PAL ? PAL[2] : v ? 0x4a3a36 : 0x4f5f5f, glowC = PAL ? PAL[3] : v ? 0xff6a2a : 0x5fe1d0;
    this.glowC = glowC;
    // Piso em ladrilhos 2x2 nas células caminháveis; paredes nas bordas
    const xs = [], zs = [];
    for (const [cx, cz, w, d] of this.dungeon.rooms) { xs.push(cx - w / 2 - 4, cx + w / 2 + 4); zs.push(cz - d / 2 - 4, cz + d / 2 + 4); }
    const x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), z0 = Math.floor(Math.min(...zs)), z1 = Math.ceil(Math.max(...zs));
    const S = 2;
    B.setBase(0, 0, 0, 0); G.setBase(0, 0, 0, 0);
    for (let x = x0; x <= x1; x += S) for (let z = z0; z <= z1; z += S) {
      const c = this.walkable(x + 1, z + 1);
      if (c) { if (!this.inChasm(x + 1, z + 1, 0.2)) B.box(S, 0.4, S, ((x + z) / 2) % 2 ? floorC : floorC2, x + 1, -0.2, z + 1); continue; }
      const nb = this.walkable(x + 3, z + 1) || this.walkable(x - 1, z + 1) || this.walkable(x + 1, z + 3) || this.walkable(x + 1, z - 1);
      if (nb) { B.box(S, 6, S, wallC, x + 1, 3, z + 1); this.col.addBox(x + 1, z + 1, 1, 1, 0); if (((x * 7 + z * 3) & 7) === 0) G.box(0.3, 0.6, 0.3, glowC, x + 1, 3.2, z + 1); }
    }
    // Tochas e pilares nas salas
    this.dungeon.rooms.forEach(([cx, cz, w, d], i) => {
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const px = cx + sx * (w / 2 - 2), pz = cz + sz * (d / 2 - 2);
        B.cyl(0.6, 0.7, 5.5, 7, wallC, px, 2.75, pz); G.box(0.3, 0.5, 0.3, glowC, px, 4.2, pz + 0.6 * -sz); this.col.addCircle(px, pz, 0.8);
      }
      const l = new THREE.PointLight(glowC, i === this.dungeon.rooms.length - 1 ? 60 : 30, w + 10, 1.4); l.position.set(cx, 5, cz); this.scene.add(l);
    });
    // Portal de saída na sala de entrada
    { const [cx, cz] = this.dungeon.rooms[0]; B.box(1, 5, 1, wallC, cx - 2.5, 2.5, cz + 8.3); B.box(1, 5, 1, wallC, cx + 2.5, 2.5, cz + 8.3); B.box(6, 1, 1, wallC, cx, 5, cz + 8.3); G.box(4, 4.2, 0.15, glowC, cx, 2.3, cz + 8.4); this.exitPos = [cx, cz + 7]; }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
    // Portões entre salas (abrem quando a sala anterior é limpa)
    this.doors = [];
    const rooms = this.dungeon.rooms;
    for (let i = 1; i < rooms.length; i++) {
      const [ax, az] = rooms[i - 1], [bx, bz, bw, bd] = rooms[i];
      // a entrada da sala i fica onde o corredor horizontal (z = bz) toca a sala, ou no corredor vertical
      let dx, dz, rot;
      if (ax === bx) { dx = bx; dz = bz + bd / 2 + 0.6; rot = 0; } else { dz = bz; dx = bx + (ax < bx ? -bw / 2 - 0.6 : bw / 2 + 0.6); rot = Math.PI / 2; }
      const gate = new THREE.Group();
      const gm = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5, 0.3), new THREE.MeshLambertMaterial({ color: 0x3a3a40, flatShading: true }));
      gm.position.y = 2.5; gate.add(gm);
      for (let k = -2; k <= 2; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5, 0.4), new THREE.MeshBasicMaterial({ color: glowC })); bar.position.set(k, 2.5, 0); gate.add(bar); }
      gate.position.set(dx, 0, dz); gate.rotation.y = rot; this.scene.add(gate);
      const col = this.col.addBox(dx, dz, 2.6, 0.4, rot);
      this.doors.push({ room: i, prev: i - 1, gate, col, open: false });
    }
    this.trapList = [];
    for (const t of this.dungeon.traps) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(t.w, t.d), new THREE.MeshBasicMaterial({ color: t.kind === 'fire' ? 0xff4a1a : t.kind === 'runas' ? 0xc89bff : t.kind === 'cristais' ? 0x9fe8ff : t.kind === 'agua' ? 0x4ac8ff : t.kind === 'areia' ? 0xe0c070 : 0x8adcd0, transparent: true, opacity: 0.25, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(t.x, 0.03, t.z); this.scene.add(m);
      const sp = new THREE.Group();
      for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.2, 4), new THREE.MeshLambertMaterial({ color: t.kind === 'fire' ? 0xff8a2a : 0xc8d0d8, emissive: t.kind === 'fire' ? 0xff4a1a : 0, flatShading: true })); c.position.set((i % 3 - 1) * t.w * 0.3, 0.6, (Math.floor(i / 3) - 0.5) * t.d * 0.4); sp.add(c); }
      sp.position.set(t.x, -1.3, t.z); this.scene.add(sp);
      this.trapList.push({ ...t, mesh: m, spikes: sp, phase: Math.random() * t.period, hitT: 0 });
    }
  }
  // ---------------- 3.0: abismo com plataformas ----------------
  // Área de queda: a sala do abismo menos a borda de entrada (leste) e a plataforma de saída (sul).
  inChasm(x, z, pad = 0) {
    const C = this.dungeon?.chasm; if (!C) return false;
    const [cx, cz, w, d] = this.dungeon.rooms[C.room];
    if (Math.abs(x - cx) > w / 2 - pad || Math.abs(z - cz) > d / 2 - pad) return false;
    if (x >= cx + w / 2 - 4) return false;                       // borda de entrada
    if (z <= cz - d / 2 + 4 && Math.abs(x - cx) <= 3) return false; // saída
    return true;
  }
  onPlatform(x, z) {
    for (const [px, pz, r] of this.dungeon.chasm.platforms) if (Math.hypot(x - px, z - pz) <= r) return true;
    for (const m of this.movers || []) if (Math.hypot(x - m.pos.x, z - m.pos.z) <= m.r) return true;
    return false;
  }
  buildLandmarks() {
    const th = this.dungeon.theme, D = this.dungeon, B = new Batcher(), G = new Batcher();
    B.setBase(0, 0, 0, 0); G.setBase(0, 0, 0, 0);
    const rng = makeRng(7);
    if (th === 'biblioteca') {
      // estantes nas paredes e velas flutuantes
      D.rooms.forEach(([cx, cz, w, d], i) => {
        for (const side of [-1, 1]) for (let k = -1; k <= 1; k++) {
          const x = cx + side * (w / 2 - 0.8), z = cz + k * (d / 4);
          B.box(1.0, 4.2, 3.2, 0x4a2e1a, x, 2.1, z);
          for (let sh = 0; sh < 4; sh++) for (let b = 0; b < 6; b++) B.box(0.5, 0.75, 0.4, [0x8a2a2a, 0x2a4a8a, 0x2a6a3a, 0x8a6a2a, 0x5a2a6a][(b + sh + i) % 5], x - side * 0.15, 0.6 + sh * 1.0, z - 1.25 + b * 0.5);
          this.col.addBox(x, z, 0.5, 1.6, 0);
        }
        for (let k = 0; k < 5; k++) G.box(0.12, 0.35, 0.12, 0xffe8a0, cx + (rng() - 0.5) * w * 0.7, 3.5 + rng() * 1.5, cz + (rng() - 0.5) * d * 0.7);
      });
    } else if (th === 'naufragio') {
      // costelas de navio, algas que sobem e bolhas
      D.rooms.forEach(([cx, cz, w, d], i) => {
        for (const side of [-1, 1]) for (let k = 0; k < 3; k++) { const z = cz - d / 3 + k * d / 3; B.geo(new THREE.TorusGeometry(2.6, 0.25, 4, 8, Math.PI * 0.6), 0x4a3424, cx + side * (w / 2 - 1.2), 2.6, z, 0, Math.PI / 2, side > 0 ? 0.6 : 2.0); }
        for (let k = 0; k < 6; k++) { const x = cx + (rng() - 0.5) * (w - 4), z = cz + (rng() - 0.5) * (d - 4); if (Math.abs(x - cx) < w / 2 - 3 && Math.abs(z - cz) < d / 2 - 3) continue; B.cyl(0.05, 0.12, 2 + rng() * 2.5, 4, 0x2a8a5a, x, 1.2, z); }
        for (let k = 0; k < 6; k++) G.ico(0.12 + rng() * 0.12, 0xbff8ff, cx + (rng() - 0.5) * w * 0.8, 1 + rng() * 4, cz + (rng() - 0.5) * d * 0.8);
        if (i > 0) { const x = cx + w / 2 - 2.6, z = cz + d / 2 - 2.6; B.box(1.6, 1.1, 1.1, 0x6a4a2a, x, 0.55, z); B.ico(0.3, 0xffd36b, x, 1.2, z); }
      });
    } else if (th === 'piramide') {
      // faixas de hieróglifos dourados, estátuas de chacal e sarcófagos
      D.rooms.forEach(([cx, cz, w, d], i) => {
        for (const side of [-1, 1]) { G.box(0.1, 0.4, d - 4, 0xffc84a, cx + side * (w / 2 - 0.05), 4.6, cz); for (let k = 0; k < 4; k++) B.box(0.1, 0.6, 0.6, [0x3a6ab8, 0xc83a3a, 0x2a2a30][k % 3], cx + side * (w / 2 - 0.06), 3.4, cz - d / 3 + k * d / 4.5); }
        if (i > 0) for (const side of [-1, 1]) { const x = cx + side * (w / 2 - 2.2), z = cz - d / 2 + 2.6; B.box(1.2, 1.2, 2.2, 0xa8865a, x, 0.6, z); B.box(0.9, 1.6, 1.4, 0x2a2a30, x, 2, z - 0.2); B.box(0.7, 0.8, 0.9, 0x2a2a30, x, 3.1, z + 0.5); B.box(0.4, 0.2, 0.6, 0xffd36b, x, 2.9, z + 0.9); this.col.addBox(x, z, 0.7, 1.2, 0); }
        if (i === D.rooms.length - 1) { B.box(2.6, 1.2, 5, 0xffc84a, cx, 0.6, cz - d / 2 + 5); B.box(2.2, 0.4, 4.6, 0x3a6ab8, cx, 1.3, cz - d / 2 + 5); this.col.addBox(cx, cz - d / 2 + 5, 1.4, 2.6, 0); }
      });
    } else if (th === 'cidadela' || th === 'eco') {
      // cristais/estrelas flutuantes e runas no chão
      const c1 = th === 'eco' ? 0xc89bff : 0x9fb8ff, c2 = th === 'eco' ? 0x7af0ff : 0xffe8a0;
      D.rooms.forEach(([cx, cz, w, d]) => {
        for (let k = 0; k < 7; k++) G.geo(new THREE.OctahedronGeometry(0.25 + rng() * 0.3, 0), k % 2 ? c1 : c2, cx + (rng() - 0.5) * w * 0.8, 3 + rng() * 2.5, cz + (rng() - 0.5) * d * 0.8);
        G.geo(new THREE.RingGeometry(Math.min(w, d) * 0.3, Math.min(w, d) * 0.3 + 0.2, 32), c1, cx, 0.03, cz, -Math.PI / 2, 0, 0);
      });
    } else if (th === 'abismo') {
      D.rooms.forEach(([cx, cz, w, d]) => { for (let k = 0; k < 8; k++) { const x = cx + (rng() - 0.5) * (w - 3), z = cz + (rng() - 0.5) * (d - 3); if (this.inChasm(x, z)) continue; if (Math.abs(x - cx) < w / 2 - 3 && Math.abs(z - cz) < d / 2 - 3) continue; G.cone(0.4 + rng() * 0.4, 1.5 + rng() * 2, 5, 0x9fe8ff, x, 0.8, z); } });
    }
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
    if (D.chasm) {
      const C = D.chasm, [cx, cz, w, d] = D.rooms[C.room];
      const voidM = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0x02060c }));
      voidM.rotation.x = -Math.PI / 2; voidM.position.set(cx, -8, cz); this.scene.add(voidM);
      for (let k = 0; k < 14; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.4 + rng() * 0.8, 0), new THREE.MeshBasicMaterial({ color: 0x5fd8ff })); c.position.set(cx + (rng() - 0.5) * w, -7 + rng() * 2, cz + (rng() - 0.5) * d); this.scene.add(c); }
      const pm = new THREE.MeshLambertMaterial({ color: 0x6a8aa0, flatShading: true }), gm = new THREE.MeshBasicMaterial({ color: 0x9fe8ff });
      for (const [px, pz, r] of C.platforms) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.4, 3, 8), pm); m.position.set(px, -1.5, pz); this.scene.add(m);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 4, 16), gm); rim.rotation.x = Math.PI / 2; rim.position.set(px, 0.02, pz); this.scene.add(rim);
      }
      this.movers = (C.moving || []).map((M) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(M.r, M.r * 0.5, 1.2, 8), pm); m.position.set(M.x0, -0.6, M.z); this.scene.add(m); return { ...M, mesh: m, pos: m.position, t: 0 }; });
    }
  }
  buildVegetation() { this.instanced = {}; this.fireflies = null; this.birds = []; }
  buildMap() {
    const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const ctx = cv.getContext('2d');
    ctx.fillStyle = '#141414'; ctx.fillRect(0, 0, S, S);
    for (let j = 0; j < S; j += 2) for (let i = 0; i < S; i += 2) { const [x, z] = this.mapToWorld(i, j, S); if (this.walkable(x, z)) { ctx.fillStyle = this.vulcao ? '#6a4a40' : '#4a6a6a'; ctx.fillRect(i, j, 2, 2); } }
    this.mapCanvas = cv; this.mapSize = SIZE;
  }
  mapToWorld(i, j, S) { return [-SIZE / 2 + (i / S) * SIZE, -SIZE / 2 + (j / S) * SIZE]; }
  chestDefs() { return this.dungeon.chests; }
  nodeList() { return []; }
  stationList() { return []; }
  fishingList() { return []; }
  buildSpecials() {
    const game = this.game, [x, z] = this.exitPos, D = this.dungeon;
    this.addInteractable({ kind: 'portal', pos: new THREE.Vector3(x, 1, z), radius: 3, marker: true, label: () => 'Sair da masmorra', enabled: () => true, interact: () => game.leaveDungeon() });
    // baús secretos ficam ocultos até a condição ser cumprida
    for (const c of D.chests) if (c.needs) { const it = this.interactables.find((i) => i.id === c.id); if (it) { it.mesh.visible = false; const en = it.enabled; it.enabled = () => !!this.dgFlags[c.needs] && en(); } }
    // Biblioteca: três runas que precisam ser acesas na ordem da inscrição
    if (D.puzzle) {
      const P = D.puzzle; this.puzzleSeq = [];
      this.runes = P.pillars.map(([px, pz], i) => {
        const B = new Batcher(); B.setBase(px, 0, pz, 0); B.cyl(0.7, 0.9, 2.4, 6, 0x5a4a6a, 0, 1.2, 0); B.box(1.2, 0.3, 1.2, 0x3e3050, 0, 2.5, 0);
        const base = B.build(); this.scene.add(base); this.col.addCircle(px, pz, 1.0);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0x5a4a7a })); orb.position.set(px, 3.3, pz); this.scene.add(orb);
        this.addInteractable({ kind: 'rune', pos: new THREE.Vector3(px, 1, pz), radius: 2.8, marker: true, label: () => `Acender a runa: ${P.names[i]}`, enabled: () => !this.dgFlags['puzzle:' + P.room] && !this.puzzleSeq.includes(i), interact: () => this.touchRune(i) });
        return orb;
      });
      const [hx, hz] = [P.pillars[0][0] - 4, P.pillars[0][1] + 6];
      const B = new Batcher(); B.setBase(hx, 0, hz, 0); B.box(1.4, 1.8, 0.3, 0x5a4a3a, 0, 0.9, 0); B.box(1.1, 1.3, 0.05, 0xd8c8a0, 0, 1.0, 0.16); this.scene.add(B.build()); this.col.addBox(hx, hz, 0.7, 0.2, 0);
      this.addInteractable({ kind: 'lore', pos: new THREE.Vector3(hx, 1, hz), radius: 2.6, label: () => 'Ler a inscrição', enabled: () => true, interact: () => game.ui.modal(`<div class="lore3"><small>Inscrição</small><h3>As três runas</h3><p>“${P.hint}”</p><p class="muted">Runas: ${P.names.join(', ')}.</p></div>`, [['Fechar', () => {}]]) });
    }
    // Abismo: pilares de cristal que mantêm a porta do chefe selada
    if (D.pillars) {
      this.pillarMeshes = D.pillars.list.map(([px, pz], i) => {
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), new THREE.MeshLambertMaterial({ color: 0x9fe8ff, emissive: 0x2a6a8a, flatShading: true }));
        m.scale.set(0.8, 2.4, 0.8); m.position.set(px, 2.6, pz); this.scene.add(m); const col = this.col.addCircle(px, pz, 1.0);
        this.addInteractable({ kind: 'pillar', pos: new THREE.Vector3(px, 1, pz), radius: 3, marker: true, label: () => 'Quebrar o pilar de cristal', enabled: () => !this.dgFlags['pillar:' + i], interact: () => this.breakPillar(i, true) });
        return { m, col };
      });
    }
  }
  // Sincronização com o grupo: o servidor guarda as marcas da instância e repassa aos outros
  sendDg(ev, i) { this.dgFlags[ev + ':' + i] = 1; const net = this.game.net; if (net.isShared?.()) net.send({ t: 'dgev', ev, i }); }
  applyDungeonFlags(flags) { for (const k of Object.keys(flags || {})) { const [ev, i] = k.split(':'); this.onDungeonEvent({ ev, i: +i, sync: true }); } }
  onDungeonEvent(m) {
    if (m.ev === 'boss') { this.bossDefeated = true; return; }
    if (m.ev === 'puzzle') this.solvePuzzle(false);
    if (m.ev === 'pillar') this.breakPillar(m.i, false);
  }
  touchRune(i) {
    const g = this.game, P = this.dungeon.puzzle;
    this.puzzleSeq.push(i); this.runes[i].material.color.setHex(0xffe08a); g.audio.play('magic');
    const k = this.puzzleSeq.length - 1;
    if (P.order[k] !== i) {
      g.ui.toast('As runas se apagam… a ordem estava errada.', 'red'); g.combat.envDamage(Math.round(g.progression.stats.maxHp * 0.06), 'Descarga rúnica!');
      setTimeout(() => { this.puzzleSeq = []; for (const r of this.runes) r.material.color.setHex(0x5a4a7a); }, 600);
      return;
    }
    if (this.puzzleSeq.length === P.order.length) { this.solvePuzzle(true); }
  }
  solvePuzzle(mine) {
    const P = this.dungeon.puzzle; if (!P || this.dgFlags['puzzle:' + P.room] && !mine) { if (P) for (const r of this.runes || []) r.material.color.setHex(0xffe08a); return; }
    if (mine) this.sendDg('puzzle', P.room); else this.dgFlags['puzzle:' + P.room] = 1;
    for (const r of this.runes) r.material.color.setHex(0xffe08a);
    for (const c of this.dungeon.chests) if (c.needs === 'puzzle:' + P.room) { const it = this.interactables.find((x) => x.id === c.id); if (it) it.mesh.visible = true; }
    this.game.ui.toast('As runas brilham! Uma passagem secreta se revela.', 'gold'); this.game.audio.play('secret');
  }
  breakPillar(i, mine) {
    const P = this.pillarMeshes?.[i]; if (!P || P.broken) return;
    P.broken = true; P.m.visible = false; P.col.h = -999;
    if (mine) this.sendDg('pillar', i); else this.dgFlags['pillar:' + i] = 1;
    const g = this.game; g.effects.burst(P.m.position.clone(), 0x9fe8ff, 30, 6, 0.5, -2); g.audio.play('ice');
    const left = this.pillarMeshes.filter((x) => !x.broken).length;
    g.ui.toast(left ? `Pilar destruído (${left} restante${left > 1 ? 's' : ''}).` : 'Todos os pilares caíram!', 'gold');
  }
  // Uma porta só abre quando a sala anterior foi limpa E o desafio daquela sala foi resolvido
  roomChallengeDone(room) {
    const D = this.dungeon;
    if (D.puzzle && D.puzzle.room === room && !this.dgFlags['puzzle:' + room]) return false;
    if (D.pillars && D.pillars.room === room && !D.pillars.list.every((_, i) => this.dgFlags['pillar:' + i])) return false;
    return true;
  }
  setDensity() {}
  extraUpdate(dt) {
    const game = this.game, p = game.player;
    // portões: abrem quando todos os inimigos da sala anterior morreram
    for (const d of this.doors) {
      if (d.open) {
        // 4.15: arena selada — ao entrar na sala do chefe o portão desce atrás de você e só volta a abrir quando o chefe cai.
        // Decisão local (colisão de cada jogador): quem está fora (ou renasceu na entrada) encontra o portão aberto.
        if (d.room === this.dungeon.rooms.length - 1) {
          const [rx, rz, rw, rd] = this.dungeon.rooms[d.room];
          const inside = !p.dead && Math.abs(p.pos.x - rx) < rw / 2 - 2.5 && Math.abs(p.pos.z - rz) < rd / 2 - 2.5;
          const bossAlive = !this.bossDefeated && game.enemies.list.some((e) => e.spawn.room === d.room && e.boss && e.alive);
          const seal = inside && bossAlive;
          if (seal !== !!d.sealed) {
            d.sealed = seal; d.col.h = seal ? 99 : -999;
            if (seal) { game.ui.toast('O portão se fecha atrás de você! Derrote o guardião para sair.', 'red'); game.audio.play('slam'); game.camera.shake(0.25); }
            else if (!bossAlive) game.ui.toast('O selo da arena se desfaz.', 'gold');
          }
          const ty = d.sealed ? 0 : -5.2; d.gate.position.y += Math.sign(ty - d.gate.position.y) * Math.min(Math.abs(ty - d.gate.position.y), dt * (d.sealed ? 9 : 4));
          continue;
        }
        if (d.gate.position.y > -5.2) d.gate.position.y -= dt * 4; continue;
      }
      const alive = game.enemies.list.some((e) => e.spawn.room === d.prev && e.alive);
      if (!alive && !this.roomChallengeDone(d.prev)) { if (!d.hinted) { d.hinted = true; game.ui.toast(this.dungeon.puzzle?.room === d.prev ? 'O portão está selado por runas. Leia a inscrição da sala.' : 'Os pilares de cristal mantêm o portão selado.', 'gold'); } continue; }
      if (!alive) { d.open = true; d.col.h = -999; game.audio.play('chest'); if (d.room === this.dungeon.rooms.length - 1) game.ui.toast('O portão do chefe se abre…', 'red'); else game.ui.toast('Um portão se abre.', 'gold'); }
    }
    // abismo: plataformas móveis e queda
    for (const m of this.movers || []) { m.t += dt * m.speed; m.pos.x = m.x0 + (m.x1 - m.x0) * (0.5 - 0.5 * Math.cos(m.t * Math.PI)); }
    if (this.dungeon.chasm && game.running && !p.dead && p.pos.y < 0.3 && this.inChasm(p.pos.x, p.pos.z) && !this.onPlatform(p.pos.x, p.pos.z)) {
      const [cx, cz, w] = this.dungeon.rooms[this.dungeon.chasm.room];
      p.pos.set(cx + w / 2 - 2, 0, cz); p.vel.set(0, 0, 0); game.camera.snap?.(p);
      game.combat.envDamage(Math.round(game.progression.stats.maxHp * 0.1), 'Queda no abismo!');
    }
    // armadilhas: alternam entre aviso (translúcido) e ativas (espinhos/fogo)
    for (const t of this.trapList) {
      t.phase = (t.phase + dt) % t.period;
      const active = t.phase > t.period * 0.6, warn = t.phase > t.period * 0.4 && !active;
      t.mesh.material.opacity = active ? 0.7 : warn ? 0.45 + Math.sin(game.time * 30) * 0.15 : 0.18;
      t.spikes.position.y = damp1(t.spikes.position.y, active ? 0 : -1.3, 20, dt);
      t.hitT -= dt;
      if (active && game.running && !p.dead && t.hitT <= 0 && Math.abs(p.pos.x - t.x) < t.w / 2 && Math.abs(p.pos.z - t.z) < t.d / 2 && p.pos.y < 1) {
        t.hitT = 0.8; game.combat.envDamage(Math.round(game.progression.stats.maxHp * 0.12 + 20), ({ fire: 'Chamas!', runas: 'Runas ardentes!', cristais: 'Cristais cortantes!', agua: 'Jatos d\'água!', areia: 'Areia movediça!' })[t.kind] || 'Espinhos!');
      }
    }
  }
}
DungeonWorld.grows = false; // masmorras não crescem
const damp1 = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));

// =====================================================================================
//                         ILHA DAS ALMAS PERDIDAS (Atualização 3.0)
// =====================================================================================
const A_PATHS = [
  [[4, 150], [4, 126], [0, 104]],                         // píer → Lúmen
  [[0, 96], [2, 64], [4, 34], [4, 22]],                   // Lúmen → Ruínas de Eryndor
  [[4, 10], [2, -20], [0, -30]],                          // Ruínas → Coração da Ilha
  [[-6, -64], [-14, -92], [-22, -106]],                   // Coração → Santuário
  [[-12, 104], [-50, 76], [-84, 44], [-98, 36]],          // Lúmen → Floresta dos Antigos
  [[-14, 110], [-50, 114], [-80, 112]],                   // Lúmen → Cemitério
  [[16, 24], [50, 34], [74, 44]],                         // Ruínas → Lago
  [[100, 58], [116, 80], [122, 94]],                      // Lago → Abismo
  [[20, -46], [60, -46], [92, -44]],                      // Coração → Jardim
  [[98, -54], [80, -80], [66, -96]],                      // Jardim → Torre
  [[-20, -48], [-48, -50], [-66, -48]],                   // Coração → Biblioteca
];
const A_LAKES = [[92, 46, 20], [-40, 30, 9], [40, -96, 8]];
export class AlmasWorld extends World {
  constructor(game) {
    super(game, 'almas'); this.paths = A_PATHS;
    this.fireflySpot = [-98, 34, 4, 70, 0x9bffd8]; this.birdCenter = [0, 120];
  }
  makeTheme() {
    return { skyTop: 0x2a3a6a, horizon: 0xb8c8e8, bottom: 0x7a8ab8, fog: 0xa8b8d8, hemiSky: 0xd8e4ff, hemiGround: 0x3a4a5a, hemi: 1.05, sun: 1.7, sunColor: 0xfff0d8,
      shallow: 0x6fe8e0, deep: 0x1d3f7a, cloud: 0xe8e8ff, fogMul: 0.85 };
  }
  makeZones() {
    return [
      { x: 0, z: 104, r: 32, h: 5 },     // Lúmen
      { x: 4, z: 22, r: 26 },            // Ruínas de Eryndor
      { x: 0, z: -46, r: 28, h: 12 },    // Coração da Ilha
      { x: -24, z: -118, r: 20 },        // Santuário (arena de Aurelion)
      { x: -92, z: 112, r: 20 },         // Cemitério
      { x: -72, z: -52, r: 14 },         // Biblioteca
      { x: 62, z: -104, r: 12 },         // Torre dos Ecos
      { x: 124, z: 100, r: 12 },         // Abismo
      { x: 104, z: -44, r: 18, h: 9 },   // Jardim Suspenso (platô)
    ];
  }
  baseHeight(x, z) {
    const n = this.noise;
    const d = Math.hypot(x, (z - 20) * 1.02) / 182;
    const coast = d + n.fbm(x * 0.011 + 7, z * 0.011 - 3, 3) * 0.22;
    const m = 1 - smoothstep(0.62, 1.0, coast);
    const land = 4 + (n.fbm(x * 0.018, z * 0.018, 4) + 0.5) * 6;
    let h = -9 + (land + Math.max(0, n.fbm(x * 0.009 - 2, z * 0.009, 3)) * 16 + 9) * m;
    // colinas ao norte do Coração e penhascos a oeste (Mirante)
    h += Math.max(0, 1 - Math.hypot(x + 140, z + 70) / 40) * 22 * m;
    h += Math.max(0, 1 - Math.hypot(x - 30, z + 120) / 50) * 10 * m;
    // lagos luminosos
    for (const [lx, lz, r] of A_LAKES) { const dl = Math.hypot(x - lx, z - lz); if (dl < r + 8) h = lerp(h, Math.min(h, -2.2), 1 - smoothstep(r - 4, r + 8, dl)); }
    return h;
  }
  lakeDist(x, z) { let m = Infinity; for (const [lx, lz, r] of A_LAKES) m = Math.min(m, Math.hypot(x - lx, z - lz) - r); return m; }
  terrainColor(c, mx, mz, mh, slope, v) {
    if (mh < -1.2) c.setHex(0x2a3a4a);
    else if (mh < 1.4 + v * 0.4) c.setHex(0xc8c0a8);
    else {
      c.setHex(0x4a7a5a).lerp(new THREE.Color(0x3a6a6a), clamp(v * 0.8 + 0.5, 0, 1));
      const forest = 1 - smoothstep(30, 70, Math.hypot(mx + 98, mz - 34));
      c.lerp(new THREE.Color(0x2f5a3a), forest * 0.7);
      if (this.lakeDist(mx, mz) < 6) c.lerp(new THREE.Color(0x7ad8c8), 0.5);
      if (this.isPath(mx, mz) < 2 + v) c.setHex(0xa8a08a);
      if (Math.hypot(mx - 4, mz - 22) < 22 || Math.hypot(mx, mz + 46) < 24) { if (((Math.floor(mx / 3) + Math.floor(mz / 3)) & 1) === 0) c.setHex(0x9a9a92); else c.setHex(0x8a8a84); }
      if (Math.hypot(mx + 92, mz - 112) < 18) c.lerp(new THREE.Color(0x5a5a5a), 0.6);
      if (slope < 0.75 || mh > 26) c.setHex(0x6a6a7a).lerp(new THREE.Color(0x4a4a5a), clamp(v + 0.5, 0, 1));
    }
  }
  mapColor(x, z, h, r, g, b) {
    if (h < SEA) return this.lakeDist(x, z) < 2 ? [120, 230, 220] : [r * 0.7, g * 0.8, b * 0.95];
    if (this.isPath(x, z) < 2) return [170, 160, 140];
    if (Math.hypot(x, z + 46) < 24) return [150, 150, 170];
    const k = clamp(h / 40, 0, 1); return [lerp(80, 110, k), lerp(130, 110, k), lerp(100, 120, k)];
  }
  farIslandList() { return [[-330, -40, 'vulcao'], [300, -200, 'brumas'], [280, 260, 'alvorecer']]; }
  buildWaterSky() {
    super.buildWaterSky();
    // brilho dos lagos luminosos (discos aditivos sob a água + luzes)
    for (const [lx, lz, r] of A_LAKES) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 24), new THREE.MeshBasicMaterial({ color: 0x5fe8d8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(lx, SEA - 0.4, lz); this.scene.add(m);
      this.animated.push(() => { m.material.opacity = 0.22 + Math.sin(this.time * 0.8 + lx) * 0.08 + (this.game.env?.night || 0) * 0.25; });
      const l = new THREE.PointLight(0x7fe8d8, 18, r * 2.2, 1.5); l.position.set(lx, 2, lz); this.scene.add(l);
    }
    // Névoa que sobe ao anoitecer (camadas translúcidas perto do chão)
    const mistMat = new THREE.MeshBasicMaterial({ color: 0xb8c8f0, transparent: true, opacity: 0, depthWrite: false, fog: true });
    this.mist = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, r = 30 + (i * 37) % 140, x = Math.sin(a) * r, z = 20 + Math.cos(a) * r;
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), mistMat); pm.rotation.x = -Math.PI / 2; pm.position.set(x, Math.max(SEA, this.heightAt(x, z)) + 1.2 + (i % 3) * 0.6, z); this.scene.add(pm); this.mist.push(pm);
    }
    this.mistMat = mistMat;
  }
  extraUpdate(dt) {
    const night = this.game.env?.night || 0;
    if (this.mistMat) { this.mistMat.opacity = night * (this.game.settings.reducedFx ? 0.07 : 0.12); for (const [i, m] of this.mist.entries()) m.rotation.z += dt * 0.01 * (i % 2 ? 1 : -1); }
    if (this.heart) { this.heart.rotation.y += dt * 0.6; this.heart.position.y = this.heartY + Math.sin(this.time * 1.2) * 0.4; }
    for (const f of this.floaters || []) { f.m.position.y = f.y + Math.sin(this.time * f.s + f.p) * f.a; f.m.rotation.y += dt * f.s * 0.2; }
  }
  buildVillage() {
    const B = new Batcher(), G = new Batcher();
    const cx = 0, cz = 104, faceC = (x, z) => Math.atan2(cx - x, cz - z);
    // Casas de pedra clara e telhados azuis
    const houses = [[-22, 112, { roof: 0x3a5a8a, wall: 0xd8d0c0 }], [22, 112, { roof: 0x2a4a7a, wall: 0xe0d8c8 }], [-20, 90, { roof: 0x4a6a9a, wall: 0xd0c8b8, w: 7 }], [20, 92, { roof: 0x3a5a8a, wall: 0xd8d0c0, chimney: true }], [-8, 124, { roof: 0x2a4a7a, wall: 0xe0d8c8 }], [12, 126, { roof: 0x4a6a9a, wall: 0xd8d0c0 }]];
    for (const [x, z, o] of houses) this.house(B, G, x, z, faceC(x, z), o);
    // Árvore-lanterna no centro da praça
    { const y = this.heightAt(cx, cz); B.setBase(cx, y, cz, 0); G.setBase(cx, y, cz, 0);
      B.cyl(1.2, 1.6, 0.6, 10, 0x9a9a92, 0, 0.3, 0); B.cyl(0.5, 0.8, 7, 7, 0x5a4a3a, 0, 4, 0);
      B.ico(3.2, 0x3a7a6a, 0, 8.4, 0, 1, 0.7, 1); B.ico(2.2, 0x4a8a7a, 1.5, 9.4, 0.8, 1, 0.7, 1);
      for (let i = 0; i < 10; i++) { const a = i * 0.63; G.box(0.3, 0.4, 0.3, i % 2 ? 0xffe8a0 : 0x9fe8ff, Math.sin(a) * 2.6, 6.6 + (i % 3) * 0.6, Math.cos(a) * 2.6); }
      this.col.addCircle(cx, cz, 1.6);
      const l = new THREE.PointLight(0xffe8a0, 24, 26, 1.6); l.position.set(cx, y + 7, cz); this.scene.add(l);
    }
    for (const [x, z] of [[-10, 104], [10, 104], [0, 92], [0, 118], [-14, 98], [14, 110], [4, 136]]) this.lamp(B, G, x, z);
    for (const [x, z] of [[-30, 100], [28, 102], [-4, 132]]) this.barrel(B, x, z);
    buildDock(this, B, 4, 132);
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
  }
  buildLandmarks() {
    const B = new Batcher(), G = new Batcher();
    const stone = 0xbab4a4, stone2 = 0x8a867a, rune = 0x7fd8ff;
    // Ruínas de Eryndor: colunatas, arcos quebrados e um pátio
    { const rx = 4, rz = 22, y = this.heightAt(rx, rz); B.setBase(rx, y, rz, 0.1); G.setBase(rx, y, rz, 0.1);
      B.box(22, 0.5, 18, stone2, 0, 0.1, 0);
      for (let i = 0; i < 10; i++) { const x = i < 5 ? -9 : 9, z = -8 + (i % 5) * 4, h = [7, 4, 6, 2.5, 5][i % 5];
        B.cyl(0.7, 0.8, h, 8, stone, x, h / 2 + 0.3, z); if (h > 4) B.box(1.8, 0.5, 1.8, stone, x, h + 0.5, z);
        const c = Math.cos(0.1), sn = Math.sin(0.1); this.col.addCircle(rx + x * c + z * sn, rz - x * sn + z * c, 0.9); }
      B.box(2, 6, 2, stone, -4, 3, -10); B.box(2, 6, 2, stone, 4, 3, -10); B.box(10, 1.4, 2, stone, 0, 6.6, -10);
      G.box(4.5, 0.15, 0.3, rune, 0, 6.6, -8.95);
      B.box(4, 1.2, 3, stone2, 0, 0.9, -6); G.box(3, 0.08, 2, rune, 0, 1.55, -6);
      this.col.addCircle(rx - 4, rz - 10, 1.4); this.col.addCircle(rx + 4, rz - 10, 1.4);
      this.ruinsCenter = [rx, rz];
    }
    // Coração da Ilha: anel de monólitos e o grande cristal flutuante (arena de Seraphel)
    { const cx = 0, cz = -46, y = this.heightAt(cx, cz);
      B.setBase(cx, y, cz, 0); B.cyl(24, 24.5, 0.6, 32, 0x9a9aa8, 0, 0.1, 0); G.setBase(cx, y, cz, 0);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) > 0) continue; const x = Math.sin(a) * 25, z = Math.cos(a) * 25;
        B.setBase(cx + x, y, cz + z, a); B.box(1.6, 9 + (i % 3) * 2, 1.6, 0x7a7a8a, 0, 4.5 + (i % 3), 0); G.setBase(cx + x, y, cz + z, a); G.box(0.3, 3, 1.65, 0xc8a8ff, 0, 6, 0); this.col.addCircle(cx + x, cz + z, 1.1); }
      const heart = new THREE.Mesh(mergeColored([[new THREE.OctahedronGeometry(3.2, 0), 0xc8a8ff, makeMatrix(0, 0, 0, 0, 0, 0, 1, 1.6, 1)], [new THREE.OctahedronGeometry(2.0, 0), 0x9fe8ff, makeMatrix(0, 0, 0, 0, 0.7, 0, 1.2, 1.2, 1.2)]]), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
      this.heartY = y + 16; heart.position.set(cx, this.heartY, cz); this.scene.add(heart); this.heart = heart;
      const l = new THREE.PointLight(0xc8a8ff, 60, 70, 1.4); l.position.set(cx, y + 14, cz); this.scene.add(l);
      this.heartPos = [cx, cz, y];
    }
    // Santuário das Almas (arena de Aurelion): estátuas de cavaleiros ajoelhados
    { const cx = -24, cz = -118, y = this.heightAt(cx, cz); B.setBase(cx, y, cz, 0); B.cyl(18, 18.5, 0.5, 24, 0xd8d0b8, 0, 0.05, 0);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, x = cx + Math.sin(a) * 19, z = cz + Math.cos(a) * 19; if (Math.abs(a - 0.2) < 0.01) continue;
        B.setBase(x, this.heightAt(x, z), z, a + Math.PI); B.box(1.6, 1, 1.6, stone2, 0, 0.5, 0); B.box(0.9, 1.4, 0.7, 0xe8e0c8, 0, 1.8, 0); B.ico(0.4, 0xe8e0c8, 0, 2.8, 0); B.box(0.12, 2.2, 0.12, 0xd8d8e0, 0.5, 2, 0.4);
        this.col.addCircle(x, z, 1.1); }
    }
    // Cemitério dos Reis: lápides, mausoléu e cerca
    { const cx = -92, cz = 112, y = this.heightAt(cx, cz);
      for (let i = 0; i < 18; i++) { const x = cx - 12 + (i % 6) * 4.5, z = cz - 8 + Math.floor(i / 6) * 6; const yy = this.heightAt(x, z); B.setBase(x, yy, z, 0.1 * (i % 3)); B.box(1.1, 1.4 + (i % 3) * 0.3, 0.3, 0x7a7a7a, 0, 0.7, 0); if (i % 4 === 0) B.box(0.9, 0.2, 0.3, 0x7a7a7a, 0, 1.4, 0); this.col.addBox(x, z, 0.6, 0.2, 0); }
      B.setBase(cx + 14, this.heightAt(cx + 14, cz + 4), cz + 4, -0.5); B.box(6, 4, 5, 0x6a6a6a, 0, 2, 0); B.prism(6.6, 1.8, 5.6, 0x4a4a4a, 0, 4.9, 0, Math.PI / 2); G.setBase(cx + 14, this.heightAt(cx + 14, cz + 4), cz + 4, -0.5); G.box(1.4, 2.4, 0.1, 0x9fe8ff, 0, 1.2, 2.55);
      this.col.addBox(cx + 14, cz + 4, 3.1, 2.6, -0.5);
    }
    // Biblioteca Perdida (entrada da masmorra)
    { const x = -72, z = -52, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.box(16, 9, 8, 0x8a7a6a, 0, 4.5, -5); B.prism(17, 3.6, 9, 0x5a3a4a, 0, 10.8, -5, Math.PI / 2);
      for (let i = -2; i <= 2; i++) B.cyl(0.5, 0.55, 8, 7, stone, i * 3.2, 4, -0.6);
      G.box(4, 5, 0.2, 0xffb0e0, 0, 2.6, -0.9); this.col.addBox(x, z - 5, 8, 4, 0);
      this.libraryGate = [x, z + 6, y];
    }
    // Torre dos Ecos
    { const x = 62, z = -104, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      B.cyl(4, 4.6, 24, 10, 0x9a9488, 0, 12, 0); B.cone(5, 6, 10, 0x3a4a6a, 0, 27, 0);
      for (let i = 0; i < 6; i++) G.box(0.5, 1.4, 0.3, 0xffe8a0, Math.sin(i) * 4.1, 6 + i * 3, Math.cos(i) * 4.1);
      this.col.addCircle(x, z, 4.6);
    }
    // Abismo Cristalino (entrada da masmorra): fenda com cristais
    { const x = 124, z = 100, y = this.heightAt(x, z); B.setBase(x, y, z, 0.6); G.setBase(x, y, z, 0.6);
      B.dodeca(5, 0x3a3a5a, -6, 2.5, -4, 1, 1.4, 1); B.dodeca(5, 0x3a3a5a, 6, 2.5, -4, 1, 1.4, 1);
      for (let i = 0; i < 8; i++) G.geo(new THREE.OctahedronGeometry(0.8, 0), i % 2 ? 0xc78bff : 0x9fe8ff, -4 + i, 1 + (i % 3), -3 + (i % 2), 0.2, i, 0, 0.8, 2.2, 0.8);
      const c = Math.cos(0.6), s = Math.sin(0.6); this.col.addCircle(x - 6 * c - 4 * s, z + 6 * s - 4 * c, 4.5); this.col.addCircle(x + 6 * c - 4 * s, z - 6 * s - 4 * c, 4.5);
      this.abyssGate = [x, z + 3, y];
    }
    // Jardim Suspenso: terraços com flores e pedras flutuantes
    { const x = 104, z = -44, y = this.heightAt(x, z); B.setBase(x, y, z, 0); G.setBase(x, y, z, 0);
      for (let i = 0; i < 4; i++) { B.cyl(5 - i, 5.5 - i, 0.8, 10, 0xc8c0a8, (i - 1.5) * 4, 0.4 + i * 0.1, (i % 2) * 4 - 2); G.cyl(4.6 - i, 4.6 - i, 0.05, 10, [0xff9ac8, 0xfff07a, 0x9be7ff, 0xc8a8ff][i], (i - 1.5) * 4, 0.85 + i * 0.1, (i % 2) * 4 - 2); }
    }
    // Mirante das Estrelas (segredo) e Gruta Luminosa (segredo)
    { const x = -150, z = -70, y = this.heightAt(x, z); B.setBase(x, y, z, 0); B.cyl(3, 3.4, 0.8, 9, stone, 0, 0.4, 0); for (let i = 0; i < 5; i++) B.cyl(0.25, 0.3, 3, 5, stone, Math.sin(i * 1.26) * 2.6, 1.5, Math.cos(i * 1.26) * 2.6); G.setBase(x, y, z, 0); G.geo(new THREE.OctahedronGeometry(0.6, 0), 0xfff0c0, 0, 3.6, 0); }
    BrumasWorld.prototype.buildCaveRing.call(this, B, G, 160, 20, 11, 0x4a4a6a, [0x9fe8ff, 0xc78bff]);
    addB(this, B); addB(this, G, glowBasic(), { cast: false, receive: false });
    // Pedras flutuantes (animadas)
    this.floaters = [];
    const fm = new THREE.MeshLambertMaterial({ color: 0x8a8a9a, flatShading: true });
    for (let i = 0; i < 22; i++) {
      const a = i * 2.39, r = 20 + (i * 53) % 150, x = Math.sin(a) * r, z = 10 + Math.cos(a) * r;
      if (this.isPath(x, z) < 6 || Math.hypot(x, z - 104) < 30) continue;
      const g = new THREE.Group(); const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + (i % 4) * 0.6, 0), fm); rock.scale.y = 0.6; g.add(rock);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.8 + (i % 4) * 0.5, 2 + (i % 3), 5), fm); cone.rotation.x = Math.PI; cone.position.y = -1.4; g.add(cone);
      if (i % 3 === 0) { const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), glowMat(0x9fe8ff, 1)); cr.position.y = 1; g.add(cr); }
      const y = Math.max(SEA, this.heightAt(x, z)) + 7 + (i % 5) * 2.5; g.position.set(x, y, z); this.scene.add(g);
      this.floaters.push({ m: g, y, s: 0.4 + (i % 4) * 0.15, p: i, a: 0.6 + (i % 3) * 0.3 });
    }
  }
  vegTypes() {
    return {
      giant: { geo: giantTreeGeo(0x2f6a5a), max: 120, col: 1.0 },
      blue: { geo: pineGeo(0x3a6a7a), max: 220, col: 0.5 },
      round: { geo: roundTreeGeo(0x4a8a6a), max: 200, col: 0.5 },
      rock: { geo: rockGeo(0x7a7a8a), max: 260, col: 1 },
      bush: { geo: bushGeo(0x3a7a5a), max: 260, col: 0 },
      grass: { geo: grassGeo(0x5a9a6a), max: 1600, col: 0 },
      fl1: { geo: flowerGeo(0x9fe8ff), max: 260, col: 0 },
      fl2: { geo: flowerGeo(0xffe8a0), max: 200, col: 0 },
      mush: { geo: mushroomGeo(0x7fd8ff), max: 160, col: 0 },
      reed: { geo: reedGeo(), max: 160, col: 0 },
    };
  }
  vegBlocked(x, z, pad) {
    for (const zn of this.zones) if (Math.hypot(x - zn.x, z - zn.z) < zn.r + pad) return true;
    if (Math.hypot(x + 150, z + 70) < 6 + pad || Math.hypot(x - 160, z - 20) < 14 + pad) return true;
    if (Math.abs(x - 4) < 4 && z > 128) return true;
    if (this.isPath(x, z) < 3 + pad) return true;
    return false;
  }
  vegRule(place, blocked, x, z, h, slopeH, rng) {
    const r = rng(), forest = 1 - smoothstep(25, 70, Math.hypot(x + 98, z - 34)), ld = this.lakeDist(x, z);
    if (h < 1.4) { if (ld < 6 && ld > -1 && !blocked(x, z, 1) && r < 0.25) place('reed', x, z, 0.8 + rng() * 0.4); return; }
    if (blocked(x, z)) { if (!blocked(x, z, -6) && r < 0.06) place('grass', x, z, 0.8 + rng() * 0.6); return; }
    if (h > 26 || slopeH > 2.4) { if (r < 0.12) place('rock', x, z, 0.8 + rng() * 1.6); return; }
    if (forest > 0.2) { if (r < 0.035) place('giant', x, z, 1.2 + rng() * 0.8); else if (r < 0.07) place('blue', x, z, 1 + rng() * 0.5); else if (r < 0.1) place('mush', x, z, 0.8 + rng() * 0.6); else if (r < 0.2) place('grass', x, z, 0.8); else if (r < 0.22) place('fl1', x, z, 0.8); return; }
    if (r < 0.012) place('giant', x, z, 1 + rng() * 0.6);
    else if (r < 0.03) place('round', x, z, 0.9 + rng() * 0.5);
    else if (r < 0.04) place('blue', x, z, 0.9 + rng() * 0.4);
    else if (r < 0.07) place('bush', x, z, 0.7 + rng() * 0.5);
    else if (r < 0.08) place('rock', x, z, 0.5 + rng());
    else if (r < 0.26) place('grass', x, z, 0.8 + rng() * 0.6);
    else if (r < 0.28) place(rng() < 0.5 ? 'fl1' : 'fl2', x, z, 0.8);
  }
  vegExtras() {}
  chestDefs() {
    const P = { ach_lumen: [-26, 98], ach_floresta: [-108, 26], ach_lago: [70, 60], ach_ruinas: [4, 10], ach_jardim: [108, -48], ach_cemiterio: [-80, 118], ach_torre: [66, -98], ach_mirante: [-148, -67], ach_gruta: [160, 24] };
    return Object.entries(P).map(([id, [x, z]]) => ({ id, x, z, ...CHESTS[id] }));
  }
  nodeList() {
    const rng = this.rng, nodes = [];
    const tryPos = (cx, cz, r, cond) => { for (let k = 0; k < 40; k++) { const x = cx + (rng() - 0.5) * r * 2, z = cz + (rng() - 0.5) * r * 2; const h = this.heightAt(x, z); if (cond(h, x, z)) return [x, z]; } return null; };
    const add = (t, n, cx, cz, r, cond) => { for (let i = 0; i < n; i++) { const p = tryPos(cx, cz, r, cond); if (p) nodes.push([t, ...p]); } };
    const ok = (lo, hi) => (h, x, z) => h > lo && h < hi && this.isPath(x, z) > 2.5 && !this.vegBlocked(x, z, 2);
    add('madeira_lumen', 10, -98, 34, 40, ok(1.5, 24));
    add('prata_lumen', 8, 30, -110, 40, ok(2, 40));
    add('cristal_prismatico', 6, 96, 30, 30, (h, x, z) => h > 1.5 && h < 20 && this.lakeDist(x, z) < 14 && this.lakeDist(x, z) > 3);
    add('flor_estelar', 6, 104, -40, 26, ok(1.5, 30));
    add('herb', 4, -40, 60, 30, ok(1.5, 14));
    add('ore', 3, -140, -60, 20, ok(4, 40));
    for (let i = 0; i < 4; i++) { const a = 0.8 + i * 1.4; nodes.push(['cristal_prismatico', 160 + Math.sin(a) * 6, 20 + Math.cos(a) * 6]); }
    return nodes;
  }
  stationList() { return [['bigorna', 26, 100, 1.4], ['alambique', -26, 106, -1.4], ['bancada', 16, 118, 3], ['fogueira', 8, 112, 0], ['altar_encanto', -8, 92, 0.3]]; }
  fishingList() { return [[80, 40], [104, 52], [-40, 22], [22, 158]]; }
  buildSpecials() {
    const game = this.game;
    this.addQuestObject('placa_eryndor', 'q_a_eryndor', 4, 16, this.heightAt(4, 16) + 1.6, 'Pegar a Placa de Eryndor', 0x7fd8ff);
    // Coração da Ilha: bênção única (+2 atributos) para quem já derrotou Aurelion
    { const [x, z, y] = this.heartPos;
      this.addInteractable({ kind: 'secret', pos: new THREE.Vector3(x, y + 1, z), radius: 4, marker: true, label: () => (game.quests.isComplete('q_a_aurelion') ? 'Tocar o Coração da Ilha' : 'O Coração da Ilha está adormecido'),
        enabled: () => !game.x3?.shrines?.includes('coracao_almas'),
        interact: async () => { if (!game.quests.isComplete('q_a_aurelion')) { game.ui.toast('O cristal não responde. Talvez quando Aurelion descansar…'); return; } const r = await game.eco.run('shrine', { id: 'coracao_almas' }, { key: 'shrine' }); if (r.ok) game.effects.burst(new THREE.Vector3(x, y + 6, z), 0xc8a8ff, 50, 8); } });
    }
    { const [x, z, y] = this.libraryGate; BrumasWorld.prototype.addDungeonGate.call(this, 'dg_biblioteca', x, z, y + 1); }
    { const [x, z, y] = this.abyssGate; BrumasWorld.prototype.addDungeonGate.call(this, 'dg_abismo', x, z, y + 1); }
    this.addSigns([[6, 84, 'Ruínas de Eryndor ↑ · Coração da Ilha ↑↑'], [-24, 96, 'Floresta dos Antigos ← · Cemitério ↙'], [26, 30, 'Lago das Almas → · Abismo ↗'], [16, -40, 'Jardim Suspenso → · Torre dos Ecos ↘'], [-18, -50, 'Biblioteca ← · Santuário ↓'], [6, 140, 'Píer: Barqueira Sael (viagens) ↓']]);
  }
}

export function createRegionWorld(game, region) {
  if (DUNGEONS[region]) return new DungeonWorld(game, region);
  if (region === 'brumas') return new BrumasWorld(game);
  if (region === 'vulcao') return new VulcaoWorld(game);
  if (region === 'almas') return new AlmasWorld(game);
  if (region === 'eldoria') return new EldoriaWorld(game);
  if (region === 'mares') return new MaresWorld(game);
  if (region === 'sahrim') return new SahrimWorld(game);
  if (region === 'aeris') return new AerisWorld(game);
  if (region === 'nexus') return new NexusWorld(game);
  if (region === 'mar') return new SeaWorld(game);
  return new World(game, 'alvorecer');
}
