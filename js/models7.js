// models7.js — criaturas e chefes da Atualização 4.4: Ilha das Marés Partidas, Deserto de Sahrim,
// Picos de Aeris e o Nexus dos Heróis. Mesmo estilo low-poly; reaproveita os esqueletos animados
// existentes (quad, golem, hover, humanoid, hydra, dragon) e se registra em CREATURE_BUILDERS.
import * as THREE from './lib/three.module.min.js';
import { mat, glowMat, addMesh, buildHumanoid } from './models.js';
import { CREATURE_BUILDERS } from './models2.js';
import { golem, spirit, quad } from './models3.js';
import { buildDragonVariant } from './models4.js';

const G = () => new THREE.Group();
const PI = Math.PI;
const ghostM = (c, o = 0.7) => mat(c, { transparent: true, opacity: o, emissive: c, emissiveIntensity: 0.35, side: THREE.DoubleSide });
const humanoid = (look, extra) => { const r = buildHumanoid(look); const P = r.userData.parts; extra?.(P, r); r.userData.rig = 'humanoid'; return r; };
const blade = (len, color, glow) => { const g = G(); addMesh(g, new THREE.BoxGeometry(0.09, len, 0.03), glow ? glowMat(color, 1.2) : mat(color), 0, len / 2 + 0.15, 0); addMesh(g, new THREE.BoxGeometry(0.34, 0.06, 0.07), mat(0xffd36b), 0, 0.14, 0); return g; };

// ===================================================================== ILHA DAS MARÉS PARTIDAS
// Caranguejo-Rochedo: carapaça de pedra coberta de cracas, duas pinças enormes e seis patas
export function buildRockCrab() {
  return quad({ h: 0.9, color: 0xc8583a, color2: 0x8a3a24, glow: 0xffe08a, legsN: 6, len: 1.6, w: 1.25, legH: 0.8, legSpeed: 4.2, extra: ({ body, head, tail }) => {
    tail.visible = false;
    addMesh(body, new THREE.DodecahedronGeometry(0.9, 0), mat(0x9a8a7a), 0, 0.45, -0.1).scale.set(1.3, 0.55, 1.1); // pedra nas costas
    for (let i = 0; i < 7; i++) addMesh(body, new THREE.CylinderGeometry(0.08, 0.12, 0.16, 6), mat(0xe8e0d0), Math.sin(i * 2.1) * 0.7, 0.85, Math.cos(i * 2.1) * 0.6 - 0.1); // cracas
    for (const s of [-1, 1]) {
      const cl = G(); cl.position.set(0.85 * s, 0.05, 0.75); body.add(cl);
      addMesh(cl, new THREE.CylinderGeometry(0.13, 0.17, 0.7, 6), mat(0xc8583a), 0, 0, 0.3, PI / 2.4, 0, 0);
      addMesh(cl, new THREE.DodecahedronGeometry(0.34, 0), mat(0xd86a48), 0, 0.12, 0.75).scale.set(0.9, 0.7, 1.3);
      addMesh(cl, new THREE.ConeGeometry(0.12, 0.45, 4), mat(0xf0d8c8), 0.08 * s, 0.25, 1.1, PI / 2, 0, 0);
      addMesh(head, new THREE.CylinderGeometry(0.03, 0.03, 0.35, 4), mat(0x8a3a24), 0.12 * s, 0.3, 0.2);
      addMesh(head, new THREE.SphereGeometry(0.07, 5, 4), glowMat(0x1a1a1a, 0.2), 0.12 * s, 0.5, 0.2);
    }
  } });
}
// Pirata Afogado: casaco puído, chapéu tricórnio, pele azulada, alfanje
export function buildDrownedPirate() {
  return humanoid({ skin: 0x7aa8a0, outfit: 0x5a2a2a, pants: 0x3a3a4a, boots: 0x2a2018, hair: 0x2a3a3a, cape: 0x3a1a1a, hairStyle: 2 }, (P) => {
    addMesh(P.helmet, new THREE.CylinderGeometry(0.34, 0.36, 0.08, 3), mat(0x1a1a22), 0, 0.2, 0);
    addMesh(P.helmet, new THREE.CylinderGeometry(0.2, 0.24, 0.2, 8), mat(0x1a1a22), 0, 0.3, 0);
    addMesh(P.helmet, new THREE.BoxGeometry(0.14, 0.08, 0.02), mat(0x1a1a1a), 0.08, 0.02, 0.21); // tapa-olho
    for (let i = 0; i < 4; i++) addMesh(P.torso, new THREE.ConeGeometry(0.05, 0.18, 4), mat(0x4a8a6a), Math.sin(i * 1.7) * 0.2, 0.1 - i * 0.12, 0.2, PI, 0, 0); // algas
    const sw = G(); addMesh(sw, new THREE.BoxGeometry(0.11, 0.9, 0.03), mat(0xb8c0c8), 0.04, 0.6, 0, 0, 0, -0.15); addMesh(sw, new THREE.TorusGeometry(0.1, 0.02, 3, 8, PI), mat(0xffd36b), 0, 0.1, 0); P.weaponSocket.add(sw);
  });
}
// Arpoador Fantasma: marinheiro translúcido com arpão
export function buildGhostHarpooner() {
  return humanoid({ skin: 0x9fd8e8, outfit: 0x2a4a5a, pants: 0x2a3a4a, boots: 0x1a2a3a, hair: 0xd8f0ff, hairStyle: 0, cape: 0x1a3a4a }, (P, r) => {
    r.traverse((o) => { if (o.isMesh && o.material && !o.material.emissive?.r) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.72; } });
    addMesh(P.helmet, new THREE.CylinderGeometry(0.28, 0.3, 0.16, 8), mat(0x2a3a4a), 0, 0.16, 0);
    const hp = G(); addMesh(hp, new THREE.CylinderGeometry(0.025, 0.025, 2.0, 5), mat(0x6a5a4a), 0, 0.6, 0); addMesh(hp, new THREE.ConeGeometry(0.08, 0.35, 4), glowMat(0x9fe8ff, 1.2), 0, 1.75, 0); addMesh(hp, new THREE.TorusGeometry(0.06, 0.015, 3, 6), mat(0xb8c0c8), 0, 1.5, 0); P.weaponSocket.add(hp);
    for (const s of [-1, 1]) addMesh(P.head, new THREE.SphereGeometry(0.04, 4, 3), glowMat(0x9fe8ff, 2), 0.075 * s, 0.21, 0.19, 0, 0, 0, false);
  });
}
// Sereia Abissal: cauda de peixe flutuante, cabelo de algas, cristais de pérola
export function buildAbyssSiren() {
  return spirit({ color: 0x3aa8a0, eyes: 0xfff0a0, robe: 0.7, extra: ({ body, torso, head }) => {
    body.children[0].material = mat(0x2a8a8a); body.children[0].scale.set(0.8, 1, 0.6);
    addMesh(body, new THREE.ConeGeometry(0.5, 0.7, 3), mat(0x5ad8c8), 0, -0.9, 0, 0, 0, 0).scale.set(1.4, 1, 0.25); // barbatana
    addMesh(torso, new THREE.SphereGeometry(0.26, 7, 5), mat(0xbfe8e0), 0, 0, 0).scale.set(1, 1.1, 0.8);
    addMesh(head, new THREE.SphereGeometry(0.23, 7, 5), mat(0xbfe8e0), 0, 0, 0);
    for (let i = 0; i < 7; i++) addMesh(head, new THREE.ConeGeometry(0.06, 0.7, 4), mat(0x2a6a4a), Math.sin(i * 0.9 - 2.7) * 0.2, -0.1, -0.12 + Math.cos(i * 0.9) * 0.05, PI - 0.3, 0, Math.sin(i * 0.9 - 2.7) * 0.4);
    addMesh(head, new THREE.TorusGeometry(0.22, 0.03, 4, 12), glowMat(0xfff0f8, 0.8), 0, 0.16, 0, PI / 2 - 0.3, 0, 0, false);
  } });
}
// Medusa Elétrica: sino translúcido com tentáculos luminosos
export function buildStormJelly() {
  return spirit({ color: 0xb07bff, eyes: 0xe0fbff, robe: 0.2, size: 1.1, extra: ({ body, torso, head }) => {
    body.children[0].visible = false; head.children.forEach((c) => (c.visible = false));
    const bell = addMesh(torso, new THREE.SphereGeometry(0.75, 10, 6, 0, PI * 2, 0, PI / 2), ghostM(0xc8a0ff, 0.6), 0, 0.2, 0); bell.userData.keep = true;
    addMesh(torso, new THREE.SphereGeometry(0.4, 8, 5), glowMat(0xe8d0ff, 0.9), 0, 0.35, 0, 0, 0, 0, false);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; addMesh(torso, new THREE.CylinderGeometry(0.025, 0.01, 1.6 + (i % 3) * 0.4, 4), glowMat(i % 2 ? 0x9fe8ff : 0xe0b0ff, 1.1), Math.sin(a) * 0.45, -0.7, Math.cos(a) * 0.45, Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15, false); }
  } });
}
// Golem de Coral: rochedo vivo de corais coloridos
export function buildCoralGolem() {
  return golem({ rock: 0xe07a7a, rock2: 0xb05a6a, glow: 0x7affe0, runes: 4, size: 1.0, extra: ({ body, head, arms }) => {
    const C = [0xff8a5a, 0xffd36b, 0x9b5ae8, 0x5ad8c8, 0xff5a8a];
    for (let i = 0; i < 9; i++) { const a = i * 1.9; addMesh(body, new THREE.ConeGeometry(0.12, 0.7 + (i % 3) * 0.3, 5), mat(C[i % 5]), Math.sin(a) * 0.9, 0.9 + (i % 3) * 0.2, Math.cos(a) * 0.5 - 0.3, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.4); }
    for (let i = 0; i < 3; i++) addMesh(head, new THREE.IcosahedronGeometry(0.18, 0), mat(C[i + 1]), -0.25 + i * 0.25, 0.35, 0);
    for (const a of arms) addMesh(a, new THREE.TorusGeometry(0.3, 0.08, 4, 8, PI * 1.3), mat(0xffd36b), 0, -1.5, 0.3, 0.4, 0, 0);
  } });
}
// Capitão Tormenta: pirata fantasma gigante, chapéu enorme, casaco esvoaçante, âncora como arma
export function buildCaptainStorm() {
  const r = humanoid({ skin: 0x6a9a98, outfit: 0x1a2a4a, pants: 0x2a2a3a, boots: 0x1a1a1a, hair: 0xe8f0f0, beard: 0xe8f0f0, cape: 0x0a1a3a, hairStyle: 3 }, (P) => {
    addMesh(P.helmet, new THREE.CylinderGeometry(0.5, 0.52, 0.1, 3), mat(0x0a0a14), 0, 0.22, 0);
    addMesh(P.helmet, new THREE.CylinderGeometry(0.24, 0.28, 0.26, 8), mat(0x0a0a14), 0, 0.34, 0);
    addMesh(P.helmet, new THREE.BoxGeometry(0.16, 0.12, 0.02), glowMat(0xe8f0f8, 1.6), 0, 0.36, 0.25);
    for (const s of [-1, 1]) { addMesh(P.head, new THREE.SphereGeometry(0.045, 4, 3), glowMat(0x7fe8ff, 2.4), 0.075 * s, 0.21, 0.19, 0, 0, 0, false); addMesh(P.torso, new THREE.BoxGeometry(0.2, 0.08, 0.2), mat(0xffd36b), 0.28 * s, 0.55, 0); }
    const an = G(); addMesh(an, new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), mat(0x4a4a52), 0, 0.8, 0); addMesh(an, new THREE.TorusGeometry(0.42, 0.07, 5, 12, PI), mat(0x4a4a52), 0, 0.15, 0, PI, 0, 0); addMesh(an, new THREE.TorusGeometry(0.12, 0.03, 4, 8), mat(0x6a6a72), 0, 1.65, 0);
    for (const s of [-1, 1]) addMesh(an, new THREE.ConeGeometry(0.1, 0.22, 4), mat(0x4a4a52), s * 0.42, 0.18, 0, 0, 0, s * 0.6);
    addMesh(an, new THREE.TorusGeometry(0.5, 0.02, 3, 10), glowMat(0x7fe8ff, 1.2), 0, 0.5, 0, PI / 2, 0, 0, false);
    P.weaponSocket.add(an);
  });
  r.scale.setScalar(1.9);
  return r;
}
// Kraken Rei: corpo bulboso no mar, olhos enormes e quatro tentáculos que atacam
export function buildKrakenKing() {
  const root = G(); const body = G(); body.position.y = 1.2; root.add(body);
  const c = 0x8a3a6a, c2 = 0xd87aa8;
  addMesh(body, new THREE.SphereGeometry(2.4, 10, 8), mat(c), 0, 1.0, -0.6).scale.set(1, 1.25, 1);
  addMesh(body, new THREE.SphereGeometry(1.4, 8, 6), mat(c2), 0, -0.2, 0.9).scale.set(1.3, 0.7, 0.8);
  for (const s of [-1, 1]) { addMesh(body, new THREE.SphereGeometry(0.5, 8, 6), mat(0xfff0c0), 0.95 * s, 1.0, 1.35); addMesh(body, new THREE.BoxGeometry(0.16, 0.6, 0.1), mat(0x1a1a1a), 0.95 * s, 1.0, 1.82); }
  for (let i = 0; i < 10; i++) addMesh(body, new THREE.SphereGeometry(0.18, 5, 4), mat(c2), Math.sin(i) * 1.8, 2.2 + (i % 3) * 0.4, Math.cos(i) * 1.4 - 0.6);
  const necks = [];
  for (let i = 0; i < 4; i++) {
    const n = G(); n.position.set((i - 1.5) * 1.3, -0.2, 1.4); body.add(n);
    for (let k = 0; k < 5; k++) addMesh(n, new THREE.CylinderGeometry(0.32 - k * 0.05, 0.38 - k * 0.05, 0.9, 7), mat(k % 2 ? c : 0x9a4a7a), 0, 0.4 + k * 0.85, 0, 0.08 * (k - 2), 0, 0);
    for (let k = 0; k < 4; k++) addMesh(n, new THREE.SphereGeometry(0.09, 5, 4), mat(0xf0c8d8), 0, 0.6 + k * 0.9, 0.3);
    addMesh(n, new THREE.ConeGeometry(0.14, 0.7, 6), mat(c), 0, 4.6, 0);
    necks.push(n);
  }
  root.userData = { parts: { body, necks, legs: [] }, rig: 'hydra' };
  root.scale.setScalar(1.25);
  return root;
}
// Leviatã Ancestral: serpente marinha colossal (rig de dragão sem asas visíveis)
export function buildLeviathan() {
  const r = buildDragonVariant({ c: 0x1a6a8a, c2: 0x0a3a5a, belly: 0x9fe8d8, wing: 0x5ad8c8, eye: 0xfff07a });
  const P = r.userData.parts;
  for (const w of P.wings) w.scale.set(0.45, 0.6, 0.45); // barbatanas
  for (let i = 0; i < 8; i++) addMesh(P.body, new THREE.ConeGeometry(0.14, 0.9, 4), glowMat(0x7affe0, 0.7), 0, 1.25, 1.4 - i * 0.45, -0.3, 0, 0, false);
  addMesh(P.tail, new THREE.ConeGeometry(0.9, 0.4, 3), mat(0x5ad8c8), 0, 0, -3.4, 0, 0, PI / 2).scale.set(1, 1, 0.3);
  return r;
}

// ===================================================================== DESERTO DE SAHRIM
// Escorpião Gigante: carapaça de areia, cauda segmentada com ferrão brilhante
export function buildGiantScorpion() {
  return quad({ h: 0.8, color: 0xc89a4a, color2: 0x8a6a2a, glow: 0xff7a2a, legsN: 6, len: 1.8, w: 1.15, legH: 0.7, legSpeed: 4.6, extra: ({ body, head, tail }) => {
    tail.position.set(0, 0.3, -1.0); tail.children[0].visible = false;
    let seg = tail;
    for (let k = 0; k < 5; k++) { const s = G(); s.position.set(0, 0.32, -0.12); s.rotation.x = -0.55; seg.add(s); addMesh(s, new THREE.DodecahedronGeometry(0.24 - k * 0.02, 0), mat(k % 2 ? 0xc89a4a : 0xb08a3a)); seg = s; }
    addMesh(seg, new THREE.ConeGeometry(0.12, 0.5, 5), glowMat(0xff7a2a, 1.4), 0, 0.2, 0.25, 1.9, 0, 0);
    for (const s of [-1, 1]) {
      const cl = G(); cl.position.set(0.7 * s, 0, 0.9); body.add(cl);
      addMesh(cl, new THREE.CylinderGeometry(0.1, 0.13, 0.7, 5), mat(0xb08a3a), 0, 0, 0.3, PI / 2.2, 0, 0);
      addMesh(cl, new THREE.ConeGeometry(0.22, 0.6, 4), mat(0xc89a4a), 0.06 * s, 0.05, 0.85, PI / 2, 0, 0);
      addMesh(cl, new THREE.ConeGeometry(0.12, 0.45, 4), mat(0xc89a4a), -0.12 * s, 0.05, 0.8, PI / 2, 0, -s * 0.4);
    }
    for (let i = 0; i < 4; i++) addMesh(body, new THREE.BoxGeometry(1.0 - i * 0.1, 0.06, 0.12), mat(0x8a6a2a), 0, 0.5, 0.4 - i * 0.3);
  } });
}
// Múmia Real: ataduras, coroa dourada, olhos verdes, lança-cajado
export function buildRoyalMummy() {
  return humanoid({ skin: 0xd8c8a0, outfit: 0xe0d0a8, pants: 0xc8b890, boots: 0xb8a880, hair: 0xd8c8a0, hairStyle: 0, cape: 0x2a4a8a }, (P) => {
    for (let i = 0; i < 6; i++) addMesh(P.torso, new THREE.TorusGeometry(0.24, 0.02, 3, 10), mat(0xb8a880), 0, -0.05 + i * 0.12, 0, PI / 2, 0, i * 0.3);
    for (let i = 0; i < 3; i++) addMesh(P.head, new THREE.TorusGeometry(0.2, 0.02, 3, 10), mat(0xb8a880), 0, 0.12 + i * 0.08, 0, PI / 2, 0, i * 0.4);
    addMesh(P.helmet, new THREE.CylinderGeometry(0.2, 0.24, 0.18, 8), mat(0xffd36b), 0, 0.3, 0);
    addMesh(P.helmet, new THREE.ConeGeometry(0.05, 0.2, 4), mat(0x2a6aa8), 0, 0.2, 0.24, 0.6, 0, 0);
    for (const s of [-1, 1]) addMesh(P.head, new THREE.SphereGeometry(0.04, 4, 3), glowMat(0x7aff9a, 2.4), 0.075 * s, 0.21, 0.19, 0, 0, 0, false);
    const st = G(); addMesh(st, new THREE.CylinderGeometry(0.03, 0.03, 1.8, 5), mat(0xffd36b), 0, 0.7, 0); addMesh(st, new THREE.TorusGeometry(0.16, 0.03, 4, 10), mat(0xffd36b), 0, 1.7, 0); addMesh(st, new THREE.OctahedronGeometry(0.1, 0), glowMat(0x7aff9a, 1.6), 0, 1.7, 0); P.weaponSocket.add(st);
  });
}
// Guerreiro Chacal: cabeça de chacal, saiote dourado, khopesh
export function buildJackalWarrior() {
  return humanoid({ skin: 0x3a2e28, outfit: 0xe8d8a8, pants: 0x3a2e28, boots: 0x2a2018, hair: 0x1a1410, hairStyle: 0, cape: 0x8a1a1a }, (P) => {
    addMesh(P.head, new THREE.BoxGeometry(0.16, 0.14, 0.3), mat(0x3a2e28), 0, 0.12, 0.26);
    for (const s of [-1, 1]) addMesh(P.head, new THREE.ConeGeometry(0.07, 0.38, 4), mat(0x3a2e28), 0.12 * s, 0.48, -0.02);
    for (const s of [-1, 1]) addMesh(P.head, new THREE.BoxGeometry(0.06, 0.03, 0.02), glowMat(0xffd36b, 2), 0.08 * s, 0.24, 0.2, 0, 0, 0, false);
    addMesh(P.torso, new THREE.CylinderGeometry(0.3, 0.3, 0.1, 10), mat(0xffd36b), 0, 0.5, 0); // colar largo
    addMesh(P.torso, new THREE.CylinderGeometry(0.31, 0.31, 0.04, 10), mat(0x2a6aa8), 0, 0.44, 0);
    const k = G(); addMesh(k, new THREE.CylinderGeometry(0.03, 0.03, 0.45, 5), mat(0x5a3a2a), 0, 0.2, 0); addMesh(k, new THREE.TorusGeometry(0.28, 0.05, 3, 8, PI * 1.1), mat(0xd8c890), 0.25, 0.65, 0, 0, 0, PI * 0.3); P.weaponSocket.add(k);
  });
}
// Elemental de Areia: golem que se desfaz em areia, núcleo solar
export function buildSandElemental() {
  return golem({ rock: 0xe0c080, rock2: 0xc8a060, glow: 0xffb347, runes: 5, size: 1.05, extra: ({ body, head, arms }) => {
    for (let i = 0; i < 12; i++) { const a = i * 0.52; addMesh(body, new THREE.TetrahedronGeometry(0.12, 0), mat(0xe8d090), Math.sin(a) * 1.7, -1.4 + (i % 4) * 0.4, Math.cos(a) * 1.2); }
    addMesh(body, new THREE.TorusGeometry(1.5, 0.06, 4, 20), mat(0xd8b870), 0, -0.6, 0, PI / 2 - 0.2, 0, 0);
    addMesh(head, new THREE.ConeGeometry(0.35, 0.6, 4), mat(0xc8a060), 0, 0.45, 0, 0, PI / 4, 0);
    for (const a of arms) addMesh(a, new THREE.ConeGeometry(0.4, 0.9, 5), mat(0xe0c080), 0, -1.9, 0, PI, 0, 0);
  } });
}
// Djinn da Tempestade: corpo de fumaça azul, turbante, braceletes dourados
export function buildStormDjinn() {
  return spirit({ color: 0x3a8ad8, eyes: 0xfff07a, robe: 0.9, size: 1.15, extra: ({ body, torso, head, arms }) => {
    for (let i = 0; i < 4; i++) addMesh(body, new THREE.TorusGeometry(0.35 - i * 0.07, 0.08, 4, 10), ghostM(0x5aa8f0, 0.5), Math.sin(i) * 0.1, -0.9 - i * 0.25, 0, PI / 2, 0, 0);
    addMesh(torso, new THREE.SphereGeometry(0.34, 8, 6), mat(0x3a7ac8), 0, 0, 0).scale.set(1.3, 1, 0.9);
    addMesh(head, new THREE.SphereGeometry(0.27, 8, 6), mat(0xf0e8d8), 0, 0.15, 0).scale.set(1, 0.7, 1); // turbante
    addMesh(head, new THREE.OctahedronGeometry(0.06, 0), glowMat(0xff3a5a, 1.6), 0, 0.15, 0.27, 0, 0, 0, false);
    for (const a of arms) addMesh(a, new THREE.TorusGeometry(0.1, 0.03, 4, 8), mat(0xffd36b), 0, -0.4, 0, PI / 2, 0, 0);
  } });
}
// Verme das Dunas: emerge da areia com várias bocas (rig hydra: três "pescoços" = cabeça e segmentos)
export function buildDuneWorm() {
  const root = G(); const body = G(); body.position.y = 1.2; root.add(body);
  const inner = G(); inner.position.y = -0.8; body.add(inner);
  addMesh(inner, new THREE.CylinderGeometry(3.2, 3.6, 0.6, 12), mat(0xd8b870), 0, -0.2, 0); // monte de areia
  for (let i = 0; i < 10; i++) addMesh(inner, new THREE.DodecahedronGeometry(0.4, 0), mat(0xc8a060), Math.sin(i * 0.63) * 3, 0.1, Math.cos(i * 0.63) * 3);
  const necks = [];
  for (let i = 0; i < 3; i++) {
    const n = G(); n.position.set((i - 1) * 1.6, 0, i === 1 ? 0.4 : -0.3); inner.add(n);
    const sc = i === 1 ? 1 : 0.7;
    for (let k = 0; k < 6; k++) addMesh(n, new THREE.CylinderGeometry((0.7 - k * 0.04) * sc, (0.75 - k * 0.04) * sc, 0.75, 9), mat(k % 2 ? 0xa86a4a : 0xc8885a), 0, 0.35 + k * 0.7 * sc, 0);
    const mouth = G(); mouth.position.y = 4.4 * sc; n.add(mouth);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; addMesh(mouth, new THREE.ConeGeometry(0.16 * sc, 0.7 * sc, 4), mat(0xf0e8d0), Math.sin(a) * 0.45 * sc, 0.1, Math.cos(a) * 0.45 * sc, -Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); }
    addMesh(mouth, new THREE.CylinderGeometry(0.4 * sc, 0.3 * sc, 0.2, 8), glowMat(0xff5a3a, 0.8), 0, 0, 0, 0, 0, 0, false);
    necks.push(n);
  }
  root.userData = { parts: { body, necks, legs: [] }, rig: 'hydra' };
  return root;
}
// Esfinge Eterna: leoa de pedra dourada com asas e rosto de faraó
export function buildEternalSphinx() {
  const r = quad({ h: 2.2, color: 0xd8b870, color2: 0xb8984a, glow: 0x7affe0, len: 3.2, w: 2.0, legH: 1.9, legSpeed: 1.4, extra: ({ body, head, tail }) => {
    head.scale.setScalar(1.2); head.position.y += 0.7;
    addMesh(head, new THREE.BoxGeometry(0.75, 0.7, 0.5), mat(0xe8c888), 0, 0.15, 0.55); // rosto
    addMesh(head, new THREE.BoxGeometry(1.0, 0.9, 0.3), mat(0x2a5aa8), 0, 0.2, 0.25); // nemes
    for (let i = 0; i < 4; i++) addMesh(head, new THREE.BoxGeometry(1.02, 0.08, 0.32), mat(0xffd36b), 0, -0.1 + i * 0.2, 0.25);
    for (const s of [-1, 1]) {
      addMesh(head, new THREE.BoxGeometry(0.25, 0.9, 0.2), mat(0x2a5aa8), 0.45 * s, -0.35, 0.3);
      const w = G(); w.position.set(0.7 * s, 0.4, 0.1); w.scale.setScalar(0.55); w.rotation.x = -0.5; body.add(w);
      for (let i = 0; i < 5; i++) addMesh(w, new THREE.BoxGeometry(2.4 - i * 0.35, 0.1, 0.45), mat(i % 2 ? 0xffd36b : 0xe8c888), s * (1.2 - i * 0.12), 0.5 + i * 0.32, -0.3 - i * 0.15, 0, 0, s * (0.5 + i * 0.08));
    }
    addMesh(tail, new THREE.SphereGeometry(0.22, 6, 4), mat(0x2a5aa8), 0, 0, -0.75);
  } });
  return r;
}
// Faraó Akhenrah: múmia-rei gigante, máscara dourada, mangual e cetro
export function buildPharaoh() {
  const r = humanoid({ skin: 0xd8c8a0, outfit: 0xffd36b, pants: 0xe8d8a8, boots: 0xc8a050, hair: 0x2a5aa8, hairStyle: 0, cape: 0x2a3a8a, robe: true }, (P) => {
    addMesh(P.helmet, new THREE.BoxGeometry(0.5, 0.5, 0.42), mat(0x2a5aa8), 0, 0.12, -0.02);
    for (let i = 0; i < 5; i++) addMesh(P.helmet, new THREE.BoxGeometry(0.52, 0.04, 0.44), mat(0xffd36b), 0, -0.08 + i * 0.1, -0.02);
    addMesh(P.helmet, new THREE.BoxGeometry(0.42, 0.42, 0.06), mat(0xffd36b), 0, 0.02, 0.22);
    addMesh(P.helmet, new THREE.ConeGeometry(0.06, 0.24, 4), mat(0x2a8a4a), 0, 0.42, 0.2, 0.3, 0, 0); // uraeus
    for (const s of [-1, 1]) addMesh(P.helmet, new THREE.BoxGeometry(0.07, 0.04, 0.02), glowMat(0x7affe0, 2.4), 0.09 * s, 0.08, 0.26, 0, 0, 0, false);
    addMesh(P.torso, new THREE.CylinderGeometry(0.36, 0.36, 0.14, 12), mat(0xffd36b), 0, 0.5, 0);
    const sc = G(); addMesh(sc, new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), mat(0xffd36b), 0, 0.6, 0); addMesh(sc, new THREE.TorusGeometry(0.2, 0.04, 4, 10, PI * 1.5), mat(0x2a5aa8), 0.1, 1.45, 0); addMesh(sc, new THREE.OctahedronGeometry(0.16, 0), glowMat(0x7affe0, 1.6), 0, 1.5, 0); P.weaponSocket.add(sc);
  });
  r.scale.setScalar(2.1);
  return r;
}
// Sol Negro: avatar de um sol eclipsado — esfera escura com coroa de fogo e anéis
export function buildBlackSun() {
  return spirit({ color: 0x1a1020, eyes: 0xffb347, robe: 1.6, size: 2.2, crown: 0xffb347, extra: ({ body, torso, head, arms }) => {
    addMesh(torso, new THREE.SphereGeometry(0.55, 10, 8), mat(0x0a0610), 0, 0.35, 0);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; addMesh(torso, new THREE.ConeGeometry(0.08, 0.5, 4), glowMat(0xff8a2a, 1.6), Math.sin(a) * 0.68, 0.35 + Math.cos(a) * 0.68, -0.05, 0, 0, -a, false); }
    addMesh(torso, new THREE.TorusGeometry(0.95, 0.03, 4, 24), glowMat(0xffd36b, 1.4), 0, 0.35, 0, PI / 2.3, 0, 0, false);
    addMesh(torso, new THREE.TorusGeometry(1.15, 0.02, 4, 24), glowMat(0xff5a2a, 1.4), 0, 0.35, 0, PI / 1.8, 0.6, 0, false);
    for (const a of arms) addMesh(a, new THREE.OctahedronGeometry(0.16, 0), glowMat(0xffb347, 1.6), 0, -0.55, 0, 0, 0, 0, false);
  } });
}

// ===================================================================== PICOS DE AERIS
// Grifo Selvagem: corpo de leão, cabeça de águia, asas
export function buildWildGriffin() {
  return quad({ h: 1.3, color: 0xc89a5a, color2: 0x8a6a3a, glow: 0xffe08a, len: 1.9, w: 1.1, legH: 1.1, legSpeed: 2.6, extra: ({ body, head, tail }) => {
    addMesh(body, new THREE.DodecahedronGeometry(0.62, 0), mat(0xf4f0e8), 0, 0.2, 0.55).scale.set(1.2, 1, 0.9); // peito de penas
    addMesh(head, new THREE.DodecahedronGeometry(0.4, 0), mat(0xf4f0e8), 0, 0.05, 0.1);
    addMesh(head, new THREE.ConeGeometry(0.13, 0.4, 4), mat(0xffc84a), 0, -0.05, 0.55, PI / 2 + 0.3, 0, 0);
    for (const s of [-1, 1]) addMesh(head, new THREE.ConeGeometry(0.06, 0.3, 3), mat(0xe8e0d0), 0.15 * s, 0.35, -0.15, -0.7, 0, 0);
    for (const s of [-1, 1]) {
      const w = G(); w.position.set(0.55 * s, 0.4, 0.2); body.add(w);
      for (let i = 0; i < 5; i++) addMesh(w, new THREE.BoxGeometry(1.7 - i * 0.22, 0.07, 0.34), mat(i % 2 ? 0xe8e0d0 : 0xc89a5a), s * (0.85 - i * 0.08), 0.35 + i * 0.2, -0.1 - i * 0.12, 0, 0, s * (0.45 + i * 0.1));
    }
    addMesh(tail, new THREE.SphereGeometry(0.15, 5, 4), mat(0x8a6a3a), 0, 0, -0.75);
  } });
}
// Valquíria Caída: armadura prateada, asas de penas escuras, lança
export function buildFallenValkyrie() {
  return humanoid({ skin: 0xe8d8d0, outfit: 0xc8ccd8, pants: 0x8a8ea0, boots: 0x5a5e70, hair: 0xf0e8c8, hairStyle: 3, cape: 0x4a3a6a }, (P) => {
    addMesh(P.helmet, new THREE.CylinderGeometry(0.25, 0.27, 0.3, 8), mat(0xd8dce4), 0, 0.18, 0);
    for (const s of [-1, 1]) addMesh(P.helmet, new THREE.BoxGeometry(0.03, 0.3, 0.2), mat(0xf4f4ff), 0.27 * s, 0.3, -0.05, 0.3, 0, s * 0.35);
    for (const s of [-1, 1]) {
      const w = G(); w.position.set(0.15 * s, 0.35, -0.2); P.torso.add(w);
      for (let i = 0; i < 5; i++) addMesh(w, new THREE.BoxGeometry(1.1 - i * 0.14, 0.05, 0.22), mat(i % 2 ? 0x3a3050 : 0x5a4a78), s * (0.6 - i * 0.05), 0.25 + i * 0.14, -0.1, 0, 0, s * (0.6 - i * 0.12));
    }
    const sp = G(); addMesh(sp, new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5), mat(0xd8dce4), 0, 0.7, 0); addMesh(sp, new THREE.ConeGeometry(0.08, 0.45, 4), glowMat(0xb8a8ff, 1.3), 0, 1.95, 0); P.weaponSocket.add(sp);
  });
}
// Elemental da Tempestade: nuvem escura com raios
export function buildStormElemental() {
  return spirit({ color: 0x5a6a8a, eyes: 0xfff07a, robe: 1.1, size: 1.2, extra: ({ body, torso, head }) => {
    for (let i = 0; i < 7; i++) addMesh(torso, new THREE.IcosahedronGeometry(0.35 + (i % 3) * 0.1, 0), ghostM(i % 2 ? 0x6a7a9a : 0x4a5a7a, 0.8), Math.sin(i * 0.9) * 0.45, 0.1 + Math.cos(i * 1.3) * 0.25, Math.cos(i * 0.9) * 0.3);
    for (let i = 0; i < 5; i++) addMesh(body, new THREE.BoxGeometry(0.05, 0.6, 0.05), glowMat(0xfff07a, 2), Math.sin(i * 1.3) * 0.35, -0.5 - (i % 2) * 0.3, Math.cos(i * 1.3) * 0.3, 0, 0, (i % 2 ? 0.5 : -0.5), false);
    head.visible = true;
  } });
}
// Golem Celeste: mármore branco com veios dourados e anel flutuante
export function buildCelestialGolem() {
  return golem({ rock: 0xf0ece4, rock2: 0xc8c4bc, glow: 0x9fd8ff, runes: 8, size: 1.15, extra: ({ body, head }) => {
    addMesh(body, new THREE.TorusGeometry(1.7, 0.05, 4, 24), mat(0xffd36b), 0, 0.3, 0, PI / 2, 0, 0);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; addMesh(body, new THREE.OctahedronGeometry(0.16, 0), glowMat(0x9fd8ff, 1.2), Math.sin(a) * 1.7, 0.3, Math.cos(a) * 1.7, 0, 0, 0, false); }
    addMesh(head, new THREE.CylinderGeometry(0.5, 0.5, 0.06, 10), mat(0xffd36b), 0, 0.32, 0);
  } });
}
// Serpente Celeste: dragão esguio e pálido de asas de cristal
export function buildCelestialSerpent() {
  const r = buildDragonVariant({ c: 0xe8ecf8, c2: 0x9aa8d8, belly: 0xfff4d8, wing: 0xb8d8ff, eye: 0x7affff });
  const P = r.userData.parts;
  P.body.scale.set(0.75, 0.8, 1.15);
  for (const w of P.wings) w.traverse((o) => { if (o.isMesh && o.geometry.type === 'BufferGeometry') { o.material = ghostM(0xb8d8ff, 0.55); } });
  for (let i = 0; i < 6; i++) addMesh(P.body, new THREE.OctahedronGeometry(0.16, 0), glowMat(0x7affff, 1.2), 0, 1.15, 1.2 - i * 0.5, 0, 0, 0, false);
  r.scale.setScalar(0.62);
  return r;
}
// Sentinela Astral: olho flutuante dentro de anéis de bronze, dispara feixes
export function buildAstralSentinel() {
  return spirit({ color: 0x2a2a4a, eyes: 0x9fd8ff, robe: 0.3, size: 1.05, extra: ({ body, torso, head, arms }) => {
    body.children[0].visible = false; for (const a of arms) a.visible = false;
    addMesh(torso, new THREE.SphereGeometry(0.42, 10, 8), mat(0xf4f0ff), 0, 0.2, 0);
    addMesh(torso, new THREE.SphereGeometry(0.2, 8, 6), glowMat(0x7ad8ff, 1.8), 0, 0.2, 0.3, 0, 0, 0, false);
    addMesh(torso, new THREE.SphereGeometry(0.09, 6, 4), mat(0x0a0a1a), 0, 0.2, 0.46);
    for (let i = 0; i < 3; i++) addMesh(torso, new THREE.TorusGeometry(0.65 + i * 0.14, 0.035, 4, 20), mat(0xc8a060), 0, 0.2, 0, i * 1.1, i * 0.7, 0);
    head.visible = false;
  } });
}
// Aethon, o Grifo-Rei: grifo colossal dourado com coroa de penas
export function buildGriffinKing() {
  const r = buildWildGriffin(); const P = r.userData.parts;
  r.traverse((o) => { if (o.isMesh && o.material?.color) { const c = o.material.color.getHex(); if (c === 0xc89a5a) o.material = mat(0xe8b84a); else if (c === 0x8a6a3a) o.material = mat(0xb8882a); } });
  for (let i = 0; i < 7; i++) addMesh(P.head, new THREE.ConeGeometry(0.06, 0.45, 4), glowMat(0xfff0a0, 1.1), -0.3 + i * 0.1, 0.45, -0.1, -0.4, 0, (i - 3) * 0.15, false);
  r.scale.setScalar(2.3); r.userData.legSpeed = 1.6;
  return r;
}
// Tempestarion: colosso de pedra e nuvem com relâmpagos presos no peito
export function buildTempestarion() {
  return golem({ rock: 0x4a5a7a, rock2: 0x2a3a5a, glow: 0xfff07a, runes: 12, size: 2.2, crown: 0x9fd8ff, extra: ({ body, head, arms }) => {
    for (let i = 0; i < 8; i++) addMesh(body, new THREE.IcosahedronGeometry(0.5, 0), ghostM(0x8a9aba, 0.6), Math.sin(i) * 1.4, 1.4 + (i % 2) * 0.3, Math.cos(i) * 0.8 - 0.3);
    for (let i = 0; i < 6; i++) addMesh(body, new THREE.BoxGeometry(0.06, 0.9, 0.06), glowMat(0xfff07a, 2), Math.sin(i * 1.1) * 0.6, 0.3, 1.0, 0, 0, (i % 2 ? 0.6 : -0.6), false);
    for (const a of arms) addMesh(a, new THREE.TorusGeometry(0.5, 0.06, 4, 12), glowMat(0x9fd8ff, 1.2), 0, -1.5, 0, PI / 2, 0, 0, false);
  } });
}
// Astraea, a Estrela Caída: figura alada de luz com halo estelar
export function buildAstraea() {
  return spirit({ color: 0xfff4d8, eyes: 0xffffff, robe: 1.3, size: 2.4, crown: 0xffe08a, staff: 0x9fd8ff, wings: 0xfff0c0, extra: ({ torso, head }) => {
    addMesh(head, new THREE.TorusGeometry(0.34, 0.03, 4, 20), glowMat(0xffe08a, 1.8), 0, 0.2, -0.08, 0.3, 0, 0, false);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; addMesh(torso, new THREE.OctahedronGeometry(0.07, 0), glowMat(0xffffff, 2), Math.sin(a) * 0.9, 0.5 + Math.cos(a) * 0.9, -0.3, 0, 0, 0, false); }
  } });
}

// ===================================================================== NEXUS DOS HERÓIS (chefes de desafio e de evento)
// Valdris, o Campeão Caído: cavaleiro negro e dourado gigante com espada larga flamejante
export function buildFallenChampion() {
  const r = humanoid({ skin: 0x2a2a2a, outfit: 0x2a2a34, pants: 0x1a1a22, boots: 0x14141a, hair: 0x111111, hairStyle: 0, cape: 0x6a1a1a }, (P) => {
    addMesh(P.helmet, new THREE.CylinderGeometry(0.27, 0.29, 0.44, 8), mat(0x2a2a34), 0, 0.12, 0);
    addMesh(P.helmet, new THREE.BoxGeometry(0.3, 0.05, 0.05), glowMat(0xff5a2a, 2), 0, 0.12, 0.27, 0, 0, 0, false);
    for (const s of [-1, 1]) addMesh(P.helmet, new THREE.ConeGeometry(0.06, 0.5, 4), mat(0xffd36b), 0.24 * s, 0.45, 0, 0, 0, -s * 0.5);
    for (const s of [-1, 1]) addMesh(P.torso, new THREE.DodecahedronGeometry(0.2, 0), mat(0xffd36b), 0.32 * s, 0.52, 0);
    P.weaponSocket.add(blade(1.6, 0xff7a2a, true));
  });
  r.scale.setScalar(2.2);
  return r;
}
// Quimera Primordial: leão, cabra e serpente
export function buildPrimalChimera() {
  const r = quad({ h: 1.9, color: 0xa86a3a, color2: 0x6a3a2a, glow: 0xff5a2a, len: 2.8, w: 1.8, legH: 1.6, legSpeed: 1.8, horns: 0x3a2a2a, extra: ({ body, head, tail }) => {
    head.scale.setScalar(1.5);
    addMesh(head, new THREE.DodecahedronGeometry(0.55, 0), mat(0xd88a3a), 0, 0.05, -0.1).scale.set(1.4, 1.3, 1); // juba
    const goat = G(); goat.position.set(0.75, 0.75, 0.4); body.add(goat);
    addMesh(goat, new THREE.CylinderGeometry(0.2, 0.28, 0.8, 6), mat(0xd8d0c0), 0, 0.3, 0);
    addMesh(goat, new THREE.BoxGeometry(0.4, 0.4, 0.6), mat(0xd8d0c0), 0, 0.8, 0.15);
    for (const s of [-1, 1]) addMesh(goat, new THREE.TorusGeometry(0.2, 0.05, 4, 8, PI * 1.2), mat(0x4a3a2a), 0.18 * s, 1.0, 0, 0, PI / 2, 0);
    tail.children[0].visible = false;
    let seg = tail;
    for (let k = 0; k < 5; k++) { const s = G(); s.position.set(0, 0.1, -0.35); s.rotation.x = -0.2; seg.add(s); addMesh(s, new THREE.CylinderGeometry(0.14 - k * 0.015, 0.16 - k * 0.015, 0.4, 6), mat(0x3a8a4a), 0, 0, -0.1, PI / 2, 0, 0); seg = s; }
    addMesh(seg, new THREE.BoxGeometry(0.3, 0.22, 0.45), mat(0x3a8a4a), 0, 0.05, -0.3);
    addMesh(seg, new THREE.BoxGeometry(0.06, 0.05, 0.04), glowMat(0xfff07a, 2), 0.1, 0.12, -0.5, 0, 0, 0, false);
  } });
  return r;
}
// Arconte do Vazio: espectro de capuz com mãos de sombra e um olho roxo
export function buildVoidArchon() {
  return spirit({ color: 0x2a1040, eyes: 0xd07aff, robe: 1.6, size: 2.3, crown: 0x8a3aff, staff: 0xd07aff, extra: ({ torso, head }) => {
    addMesh(head, new THREE.ConeGeometry(0.32, 0.6, 6, 1, true), ghostM(0x1a0a2a, 0.9), 0, 0.1, -0.02);
    for (let i = 0; i < 6; i++) addMesh(torso, new THREE.OctahedronGeometry(0.12, 0), glowMat(0x8a3aff, 1.4), Math.sin(i) * 0.8, -0.2 + (i % 3) * 0.4, Math.cos(i) * 0.5 - 0.3, 0, 0, 0, false);
  } });
}
// Titã de Aethra: colosso de pedra do próprio Nexus, com o emblema dos heróis no peito
export function buildAethraTitan() {
  return golem({ rock: 0x8a8478, rock2: 0x5a564e, glow: 0xffd36b, runes: 14, size: 2.6, crown: 0xffd36b, extra: ({ body, arms }) => {
    addMesh(body, new THREE.TorusGeometry(0.5, 0.08, 4, 6), glowMat(0xffd36b, 1.4), 0, 0.3, 1.05, 0, 0, 0, false);
    for (const a of arms) { addMesh(a, new THREE.BoxGeometry(1.2, 0.5, 1.2), mat(0x5a564e), 0, -1.6, 0); addMesh(a, new THREE.BoxGeometry(1.25, 0.12, 1.25), glowMat(0xffd36b, 1), 0, -1.45, 0, 0, 0, 0, false); }
  } });
}
// Vorthak, o Devorador de Mundos (chefe de evento): dragão de obsidiana com rachaduras de magma
export function buildWorldDevourer() {
  const r = buildDragonVariant({ c: 0x2a2228, c2: 0x14101a, belly: 0xff6a2a, wing: 0x5a1a1a, eye: 0xff3a1a });
  const P = r.userData.parts;
  for (let i = 0; i < 10; i++) addMesh(P.body, new THREE.BoxGeometry(0.1, 0.06, 0.9), glowMat(0xff5a1a, 1.6), Math.sin(i * 1.7) * 1.1, Math.cos(i * 1.1) * 0.6, 1.2 - i * 0.28, 0, i * 0.5, 0, false);
  r.scale.setScalar(1.35);
  return r;
}
// Morvenna, Rainha do Vazio (chefe de evento): rainha espectral com coroa de cristais negros
export function buildVoidQueen() {
  return spirit({ color: 0x5a2a8a, eyes: 0xff7ae0, robe: 1.8, size: 2.6, crown: 0xff7ae0, wings: 0x3a1a5a, extra: ({ torso, head }) => {
    for (let i = 0; i < 7; i++) addMesh(head, new THREE.OctahedronGeometry(0.08, 0), mat(0x1a0a2a), Math.sin(i * 0.9 - 2.7) * 0.22, 0.4, Math.cos(i * 0.9) * 0.05, 0, 0, 0).scale.set(1, 2.6, 1);
    addMesh(torso, new THREE.TorusGeometry(0.7, 0.05, 4, 20), glowMat(0xff7ae0, 1.2), 0, -0.3, 0, PI / 2, 0, 0, false);
  } });
}
// Avatar do Eco (evento raro do Nexus): eco cristalino de todos os chefes
export function buildEchoAvatar() {
  return golem({ rock: 0x9fd8ff, rock2: 0x6a9acf, glow: 0xffffff, runes: 10, size: 1.8, crown: 0xffe08a, extra: ({ body }) => {
    body.traverse((o) => { if (o.isMesh && !o.material.emissive?.r) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.8; } });
  } });
}

Object.assign(CREATURE_BUILDERS, {
  rock_crab: buildRockCrab, drowned_pirate: buildDrownedPirate, ghost_harpooner: buildGhostHarpooner, abyss_siren: buildAbyssSiren,
  storm_jelly: buildStormJelly, coral_golem: buildCoralGolem, captain_storm: buildCaptainStorm, kraken_king: buildKrakenKing, leviathan: buildLeviathan,
  giant_scorpion: buildGiantScorpion, royal_mummy: buildRoyalMummy, jackal_warrior: buildJackalWarrior, sand_elemental: buildSandElemental,
  storm_djinn: buildStormDjinn, dune_worm: buildDuneWorm, eternal_sphinx: buildEternalSphinx, pharaoh: buildPharaoh, black_sun: buildBlackSun,
  wild_griffin: buildWildGriffin, fallen_valkyrie: buildFallenValkyrie, storm_elemental: buildStormElemental, celestial_golem: buildCelestialGolem,
  celestial_serpent: buildCelestialSerpent, astral_sentinel: buildAstralSentinel, griffin_king: buildGriffinKing, tempestarion: buildTempestarion, astraea: buildAstraea,
  fallen_champion: buildFallenChampion, primal_chimera: buildPrimalChimera, void_archon: buildVoidArchon, aethra_titan: buildAethraTitan,
  world_devourer: buildWorldDevourer, void_queen: buildVoidQueen, echo_avatar: buildEchoAvatar,
});
