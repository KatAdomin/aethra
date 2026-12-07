// models4.js — criaturas do Continente de Eldoria (Atualização 4.0), no mesmo estilo low-poly
// geométrico das ilhas. Reaproveita os esqueletos animados existentes (quad, golem, hover, humanoid,
// dragon) e se registra em CREATURE_BUILDERS.
import * as THREE from './lib/three.module.min.js';
import { mat, glowMat, addMesh, buildHumanoid } from './models.js';
import { CREATURE_BUILDERS } from './models2.js';
import { golem, spirit, quad } from './models3.js';

const G = () => new THREE.Group();

// Lobo de Prata: corpo esguio, juba clara e olhos azuis
export function buildSilverWolf() {
  return quad({ h: 0.85, color: 0xc8d0dc, color2: 0x8a94a4, glow: 0x9fe8ff, len: 1.5, w: 0.6, legSpeed: 3.2, extra: ({ body, head, tail }) => {
    addMesh(body, new THREE.DodecahedronGeometry(0.45, 0), mat(0xeef2f8), 0, 0.2, 0.45).scale.set(1.1, 0.9, 0.8); // juba
    for (const s of [-1, 1]) addMesh(head, new THREE.ConeGeometry(0.09, 0.25, 4), mat(0xb8c0cc), 0.16 * s, 0.32, 0.05);
    addMesh(head, new THREE.BoxGeometry(0.2, 0.16, 0.35), mat(0xb8c0cc), 0, -0.08, 0.5);
    addMesh(tail, new THREE.ConeGeometry(0.16, 0.9, 5), mat(0xeef2f8), 0, 0.15, -0.4, -Math.PI / 2.4, 0, 0);
  } });
}
// Urso das Montanhas: massivo, pelagem escura com gelo nas costas
export function buildMountainBear() {
  return quad({ h: 1.3, color: 0x5a4a3e, color2: 0x3e3028, glow: 0xffd36b, len: 1.9, w: 1.25, legH: 1.1, legSpeed: 1.8, extra: ({ body, head }) => {
    for (let i = 0; i < 5; i++) addMesh(body, new THREE.OctahedronGeometry(0.22, 0), mat(0xdff4ff), Math.sin(i * 1.7) * 0.4, 0.62, 0.4 - i * 0.28).scale.set(1, 1.6, 1);
    for (const s of [-1, 1]) addMesh(head, new THREE.SphereGeometry(0.11, 5, 4), mat(0x3e3028), 0.26 * s, 0.32, -0.05);
    addMesh(head, new THREE.BoxGeometry(0.3, 0.22, 0.3), mat(0x8a7a6a), 0, -0.1, 0.5);
  } });
}
// Arqueiro de Eldoria: desertor de capuz verde, arco longo
export function buildEldoriaArcher() {
  const r = buildHumanoid({ skin: 0xd9a066, outfit: 0x4a6a3a, pants: 0x3a3a2a, boots: 0x2a2018, hair: 0x3a2a1a, cape: 0x3a5a2a, hairStyle: 0 });
  const P = r.userData.parts;
  addMesh(P.helmet, new THREE.ConeGeometry(0.27, 0.42, 6), mat(0x3a5a2a), 0, 0.24, -0.04);
  addMesh(P.helmet, new THREE.BoxGeometry(0.42, 0.1, 0.04), mat(0x2a2a2a), 0, -0.02, 0.2);
  const bow = G();
  addMesh(bow, new THREE.TorusGeometry(0.62, 0.03, 4, 12, Math.PI), mat(0x7a5a3a), 0, 0.5, 0, 0, 0, Math.PI / 2);
  addMesh(bow, new THREE.CylinderGeometry(0.006, 0.006, 1.24, 3), mat(0xf0e0c0), 0, 0.5, 0);
  P.weaponSocket.add(bow);
  const quiver = addMesh(P.torso || r, new THREE.CylinderGeometry(0.09, 0.09, 0.6, 6), mat(0x6b4426), 0.12, 0.4, -0.24, 0.3, 0, 0.2);
  for (let i = 0; i < 3; i++) addMesh(quiver, new THREE.ConeGeometry(0.03, 0.1, 3), mat(0xf0e0c0), -0.03 + i * 0.03, 0.35, 0);
  r.userData.rig = 'humanoid';
  return r;
}
// Guardião da Floresta: golem de madeira com copa de folhas
export function buildForestGuardian() {
  return golem({ rock: 0x6a5038, rock2: 0x4a3828, glow: 0x9bff7a, runes: 4, size: 1.05, extra: ({ body, head, arms }) => {
    for (let i = 0; i < 5; i++) addMesh(head, new THREE.IcosahedronGeometry(0.55 - i * 0.05, 0), mat(i % 2 ? 0x3f8f3a : 0x2f6f3a), Math.sin(i * 1.3) * 0.5, 0.7 + (i % 2) * 0.3, Math.cos(i * 1.3) * 0.3);
    for (const a of arms) for (let i = 0; i < 3; i++) addMesh(a, new THREE.ConeGeometry(0.08, 0.5, 4), mat(0x4a3828), (i - 1) * 0.18, -1.85, 0.1, Math.PI, 0, (i - 1) * 0.3);
    addMesh(body, new THREE.IcosahedronGeometry(0.3, 0), mat(0x3f8f3a), 0.8, 1.1, -0.3);
  } });
}
// Gárgula Antiga: pedra, asas de morcego, chifres
export function buildGargoyle() {
  return spirit({ color: 0x8a8a84, eyes: 0xffa84a, robe: 0.8, wings: 0x6a6a64, extra: ({ body, torso, head }) => {
    body.children[0].material = mat(0x7a7a74); body.children[0].material.transparent = false;
    addMesh(torso, new THREE.DodecahedronGeometry(0.42, 0), mat(0x8a8a84), 0, 0, 0).scale.set(1.2, 1, 0.9);
    addMesh(head, new THREE.BoxGeometry(0.4, 0.34, 0.4), mat(0x7a7a74), 0, 0, 0);
    for (const s of [-1, 1]) addMesh(head, new THREE.ConeGeometry(0.06, 0.4, 4), mat(0x5a5a54), 0.16 * s, 0.3, -0.05, -0.4, 0, -s * 0.4);
    addMesh(head, new THREE.BoxGeometry(0.2, 0.06, 0.12), mat(0x5a5a54), 0, -0.14, 0.2);
  } });
}
// Fada Corrompida: pequena, asas roxas translúcidas, rastro de sombra
export function buildCorruptFairy() {
  return spirit({ color: 0xb07bff, eyes: 0xff7ae0, robe: 0.5, size: 0.6, wings: 0xc78bff, extra: ({ torso, head }) => {
    addMesh(head, new THREE.SphereGeometry(0.24, 7, 5), mat(0xe8d0ff), 0, 0.05, 0);
    for (let i = 0; i < 5; i++) addMesh(head, new THREE.ConeGeometry(0.06, 0.3, 4), mat(0x3a1a4a), Math.sin(i * 1.25) * 0.18, 0.24, Math.cos(i * 1.25) * 0.18 - 0.05, -0.3, 0, 0);
    for (let i = 0; i < 4; i++) addMesh(torso, new THREE.OctahedronGeometry(0.06, 0), glowMat(0x8a3aff, 1.2), Math.sin(i * 1.6) * 0.4, -0.5 - i * 0.18, Math.cos(i * 1.6) * 0.2, 0, 0, 0, false);
  } });
}
// Cavaleiro da Coroa: armadura dourada envelhecida, elmo fechado, escudo e espada
export function buildCrownKnight() {
  const r = buildHumanoid({ skin: 0x3a3a3a, outfit: 0xb8a878, pants: 0x8a7a58, boots: 0x5a4a38, hair: 0x222222, cape: 0x6a1a2a, hairStyle: 0 });
  const P = r.userData.parts;
  addMesh(P.helmet, new THREE.CylinderGeometry(0.25, 0.27, 0.42, 8), mat(0xc8b888), 0, 0.12, 0);
  addMesh(P.helmet, new THREE.BoxGeometry(0.3, 0.04, 0.04), glowMat(0xfff0a0, 1.6), 0, 0.12, 0.26, 0, 0, 0, false);
  for (let i = 0; i < 5; i++) addMesh(P.helmet, new THREE.ConeGeometry(0.04, 0.16, 4), mat(0xffd36b), -0.16 + i * 0.08, 0.38, 0);
  const sw = G(); addMesh(sw, new THREE.BoxGeometry(0.08, 1.2, 0.03), mat(0xd8d0b8), 0, 0.7, 0); addMesh(sw, new THREE.BoxGeometry(0.32, 0.06, 0.06), mat(0xffd36b), 0, 0.1, 0);
  P.weaponSocket.add(sw);
  if (P.armL) { const sh = addMesh(P.armL, new THREE.BoxGeometry(0.08, 0.7, 0.55), mat(0xb8a878), -0.12, -0.45, 0.05); addMesh(sh, new THREE.OctahedronGeometry(0.1, 0), mat(0xffd36b), -0.05, 0, 0); }
  r.userData.rig = 'humanoid';
  return r;
}
// Dragão (parametrizado: Dragão Jovem de Eldoria)
export function buildDragonVariant({ c = 0xd8641a, c2 = 0x7a2e10, belly = 0xffd08a, wing = 0xff9a4a, eye = 0xfff07a } = {}) {
  const root = G();
  const body = G(); body.position.y = 2.3; root.add(body);
  addMesh(body, new THREE.IcosahedronGeometry(1.4, 1), mat(c), 0, 0, 0).scale.set(1, 0.85, 1.7);
  addMesh(body, new THREE.IcosahedronGeometry(1.0, 0), mat(belly), 0, -0.55, 0.3).scale.set(1, 0.5, 1.5);
  for (let i = 0; i < 6; i++) addMesh(body, new THREE.ConeGeometry(0.18, 0.6, 4), mat(c2), 0, 1.1, 1.4 - i * 0.55);
  const neck = G(); neck.position.set(0, 0.6, 2.0); neck.rotation.x = -0.7; body.add(neck);
  addMesh(neck, new THREE.CylinderGeometry(0.4, 0.6, 2.0, 7), mat(c), 0, 0.9, 0);
  const head = G(); head.position.y = 1.9; neck.add(head);
  addMesh(head, new THREE.BoxGeometry(0.9, 0.7, 1.5), mat(c), 0, 0, 0.4);
  addMesh(head, new THREE.BoxGeometry(0.75, 0.2, 1.0), mat(c2), 0, -0.4, 0.6);
  for (const s of [-1, 1]) { addMesh(head, new THREE.ConeGeometry(0.12, 0.9, 4), mat(0x2a2020), 0.35 * s, 0.5, -0.3, -1.0, 0, 0); addMesh(head, new THREE.BoxGeometry(0.14, 0.08, 0.05), glowMat(eye, 2.4), 0.3 * s, 0.15, 1.13, 0, 0, 0, false); }
  const wings = [];
  for (const s of [-1, 1]) {
    const w = G(); w.position.set(0.9 * s, 0.7, 0.5); body.add(w);
    addMesh(w, new THREE.CylinderGeometry(0.1, 0.12, 3.6, 5), mat(c2), 1.8 * s, 0.4, 0, 0, 0, Math.PI / 2 + s * -0.2);
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 3.6 * s, 0.9, 0, 2.6 * s, 0, -2.4, 0, 0, 0, 2.6 * s, 0, -2.4, 0.4 * s, -0.2, -2.2], 3)); wg.computeVertexNormals();
    addMesh(w, wg, mat(wing, { side: THREE.DoubleSide }), 0, 0, 0).userData.keep = true;
    wings.push(w);
  }
  const tail = G(); tail.position.set(0, 0.1, -2.2); body.add(tail);
  addMesh(tail, new THREE.ConeGeometry(0.6, 3.6, 6), mat(c), 0, 0, -1.6, -Math.PI / 2, 0, 0);
  const legs = [];
  for (const [x, z] of [[-0.9, 1.1], [0.9, 1.1], [-0.9, -1.0], [0.9, -1.0]]) {
    const leg = G(); leg.position.set(x, -0.5, z); body.add(leg);
    addMesh(leg, new THREE.CylinderGeometry(0.35, 0.25, 1.4, 6), mat(c), 0, -0.6, 0);
    addMesh(leg, new THREE.BoxGeometry(0.6, 0.25, 0.8), mat(c2), 0, -1.3, 0.15);
    legs.push(leg);
  }
  root.userData = { parts: { body, head, neck, wings, tail, legs }, rig: 'dragon' };
  return root;
}
// Rei das Raízes: árvore colossal andante, com coroa de galhos e veios roxos da corrupção
export function buildRootKing() {
  return golem({ rock: 0x5a4030, rock2: 0x3e2c20, glow: 0xb07bff, runes: 10, size: 2.1, crown: 0x9bff7a, extra: ({ body, head, arms }) => {
    for (let i = 0; i < 8; i++) addMesh(head, new THREE.IcosahedronGeometry(0.7 - (i % 3) * 0.12, 0), mat(i % 2 ? 0x2f6f3a : 0x4a8a3a), Math.sin(i * 0.8) * 0.9, 0.9 + (i % 3) * 0.35, Math.cos(i * 0.8) * 0.5);
    for (let i = 0; i < 6; i++) addMesh(body, new THREE.CylinderGeometry(0.06, 0.12, 1.2, 4), mat(0x3e2c20), Math.sin(i) * 0.9, -1.5, Math.cos(i) * 0.6, Math.cos(i) * 0.6, 0, Math.sin(i) * 0.6);
    for (const a of arms) for (let i = 0; i < 3; i++) addMesh(a, new THREE.ConeGeometry(0.1, 0.7, 4), mat(0x3e2c20), (i - 1) * 0.22, -1.95, 0.1, Math.PI, 0, (i - 1) * 0.35);
  } });
}
// Sentinela da Coroa: colosso de pedra clara e ouro, com halo de luz
export function buildCrownSentinel() {
  return golem({ rock: 0xd8d0b8, rock2: 0xa89a78, glow: 0xfff0a0, runes: 10, size: 1.8, crown: 0xffd36b, extra: ({ body, head, arms }) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 4, 28), glowMat(0xfff0a0, 1.4)); ring.position.set(0, 0.6, -0.6); body.add(ring);
    addMesh(arms[1], new THREE.BoxGeometry(0.14, 2.4, 0.06), mat(0xe8e0c8), 0, -2.6, 0.3);
    addMesh(arms[0], new THREE.BoxGeometry(0.16, 1.6, 1.2), mat(0xc8b888), -0.2, -1.4, 0.2);
    addMesh(head, new THREE.BoxGeometry(0.76, 0.12, 0.66), mat(0xffd36b), 0, 0.3, 0);
  } });
}

Object.assign(CREATURE_BUILDERS, {
  silver_wolf: buildSilverWolf, mountain_bear: buildMountainBear, eldoria_archer: buildEldoriaArcher, forest_guardian: buildForestGuardian,
  gargoyle: buildGargoyle, corrupt_fairy: buildCorruptFairy, crown_knight: buildCrownKnight, young_dragon: () => buildDragonVariant(),
  root_king: buildRootKing, crown_sentinel: buildCrownSentinel,
});
