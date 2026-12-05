// models3.js — criaturas da Atualização 3.0 (Ilha das Almas Perdidas, masmorras e chefes mundiais).
// Usa os mesmos esqueletos animados de models2 (quad, humanoid, hover, golem) e se registra
// em CREATURE_BUILDERS.
import * as THREE from './lib/three.module.min.js';
import { mat, glowMat, addMesh, buildHumanoid } from './models.js';
import { CREATURE_BUILDERS, buildWeapon2 } from './models2.js';

const G = () => new THREE.Group();
const ghost = (c, o = 0.7) => mat(c, { transparent: true, opacity: o, emissive: c, emissiveIntensity: 0.35, side: THREE.DoubleSide });

// golem genérico (rig 'golem': body, arms[2], legs[2], core)
export function golem({ rock, rock2, glow, size = 1, crown, runes = 6, extra }) {
  const root = G();
  const body = G(); body.position.y = 2.2; root.add(body);
  addMesh(body, new THREE.DodecahedronGeometry(1.2, 0), mat(rock), 0, 0.3, 0).scale.set(1.15, 1, 0.9);
  addMesh(body, new THREE.DodecahedronGeometry(0.8, 0), mat(rock2), 0, -0.6, 0);
  const core = addMesh(body, new THREE.OctahedronGeometry(0.32), glowMat(glow, 1.8), 0, 0.3, 1.0, 0, 0, 0, false);
  for (let i = 0; i < runes; i++) addMesh(body, new THREE.BoxGeometry(0.22, 0.06, 0.04), glowMat(glow, 1.2), Math.sin(i * 1.3) * 0.8, -0.2 + (i % 3) * 0.35, 0.95, 0, 0, i * 0.7, false);
  const head = G(); head.position.set(0, 1.4, 0.2); body.add(head);
  addMesh(head, new THREE.BoxGeometry(0.7, 0.5, 0.6), mat(rock2));
  addMesh(head, new THREE.BoxGeometry(0.5, 0.07, 0.04), glowMat(glow, 2), 0, 0.04, 0.31, 0, 0, 0, false);
  if (crown) for (let i = 0; i < 5; i++) addMesh(head, new THREE.ConeGeometry(0.08, 0.35, 4), glowMat(crown, 0.8), -0.3 + i * 0.15, 0.4, 0);
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = G(); arm.position.set(1.4 * s, 0.7, 0); body.add(arm);
    addMesh(arm, new THREE.DodecahedronGeometry(0.48, 0), mat(rock));
    addMesh(arm, new THREE.CylinderGeometry(0.3, 0.36, 1.1, 6), mat(rock2), 0, -0.75, 0);
    addMesh(arm, new THREE.DodecahedronGeometry(0.55, 0), mat(rock), 0, -1.45, 0.05);
    addMesh(arm, new THREE.BoxGeometry(0.06, 0.5, 0.06), glowMat(glow, 1.4), 0, -0.75, 0.35, 0, 0, 0, false);
    arms.push(arm);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = G(); leg.position.set(0.6 * s, -1.0, 0); body.add(leg);
    addMesh(leg, new THREE.CylinderGeometry(0.4, 0.46, 1.0, 6), mat(rock2), 0, -0.55, 0);
    addMesh(leg, new THREE.BoxGeometry(0.78, 0.3, 0.95), mat(rock), 0, -1.05, 0.1);
    legs.push(leg);
  }
  extra?.({ body, head, arms, core });
  root.scale.setScalar(size);
  root.userData = { parts: { body, arms, legs, core, head }, rig: 'golem' };
  return root;
}

// espírito / criaturas flutuantes (rig 'hover': body, arms, head)
export function spirit({ color, eyes, crown, staff, robe = 1, size = 1, wings, extra }) {
  const root = G();
  const body = G(); body.position.y = 1.0; root.add(body);
  const r = addMesh(body, new THREE.ConeGeometry(0.45 * robe, 1.6, 7, 1, true), ghost(color, 0.65), 0, 0, 0); r.userData.keep = true;
  for (let i = 0; i < 4; i++) addMesh(body, new THREE.TorusGeometry(0.2 + i * 0.07, 0.015, 3, 10), glowMat(eyes, 0.7), 0, -0.6 + i * 0.25, 0, Math.PI / 2, 0, 0, false);
  const torso = G(); torso.position.y = 0.6; body.add(torso);
  const head = G(); head.position.y = 0.35; torso.add(head);
  addMesh(head, new THREE.SphereGeometry(0.22, 7, 5), ghost(color, 0.85));
  for (const s of [-1, 1]) addMesh(head, new THREE.SphereGeometry(0.045, 5, 3), glowMat(eyes, 2.2), 0.08 * s, 0.02, 0.18, 0, 0, 0, false);
  if (crown) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; addMesh(head, new THREE.ConeGeometry(0.04, 0.22, 4), glowMat(crown, 1.2), Math.sin(a) * 0.2, 0.25, Math.cos(a) * 0.2, 0, 0, 0, false); }
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = G(); arm.position.set(0.32 * s, 0.25, 0); torso.add(arm);
    const m = addMesh(arm, new THREE.ConeGeometry(0.09, 0.6, 5), ghost(color, 0.75), 0, -0.25, 0, Math.PI, 0, 0); m.userData.keep = true;
    arms.push(arm);
  }
  if (staff) { const st = G(); st.position.set(0.35, 0, 0.1); torso.add(st); addMesh(st, new THREE.CylinderGeometry(0.03, 0.03, 1.8, 5), mat(0x3a3a4a)); addMesh(st, new THREE.OctahedronGeometry(0.15), glowMat(staff, 1.8), 0, 0.95, 0, 0, 0, 0, false); }
  const wingsArr = [];
  if (wings) for (const s of [-1, 1]) {
    const w = G(); w.position.set(0.15 * s, 0.4, -0.2); torso.add(w);
    for (let i = 0; i < 4; i++) addMesh(w, new THREE.BoxGeometry(0.9 - i * 0.15, 0.06, 0.18), ghost(wings, 0.6), s * (0.5 - i * 0.05), 0.25 - i * 0.18, 0, 0, 0, s * (0.5 - i * 0.2), false);
    wingsArr.push(w);
  }
  extra?.({ body, torso, head, arms });
  root.scale.setScalar(size);
  root.userData = { parts: { body, torso, head, arms, wings: wingsArr.length ? wingsArr : undefined }, rig: 'hover' };
  return root;
}

export function quad({ h, color, color2, glow, legsN = 4, len = 1.4, w = 0.7, legH, horns, spikes, extra, legSpeed = 2.2 }) {
  const root = G();
  const body = G(); body.position.y = h; root.add(body);
  addMesh(body, new THREE.DodecahedronGeometry(0.7, 0), mat(color), 0, 0, 0).scale.set(w, 0.75, len * 0.75);
  addMesh(body, new THREE.DodecahedronGeometry(0.55, 0), mat(color2), 0, 0.05, -len * 0.35).scale.set(w * 1.1, 0.8, 0.9);
  const head = G(); head.position.set(0, 0.15, len * 0.55); body.add(head);
  addMesh(head, new THREE.DodecahedronGeometry(0.38, 0), mat(color), 0, 0, 0.15).scale.set(1, 0.85, 1.25);
  for (const s of [-1, 1]) addMesh(head, new THREE.BoxGeometry(0.08, 0.05, 0.04), glowMat(glow, 2), 0.15 * s, 0.08, 0.5, 0, 0, 0, false);
  if (horns) for (const s of [-1, 1]) addMesh(head, new THREE.ConeGeometry(0.07, 0.6, 4), mat(horns), 0.22 * s, 0.35, 0, -0.5, 0, -s * 0.5);
  if (spikes) for (let i = 0; i < 6; i++) addMesh(body, new THREE.OctahedronGeometry(0.16, 0), glowMat(spikes, 0.9), (i % 2 ? 0.15 : -0.15), 0.5, len * 0.3 - i * 0.22, 0, 0, 0, false);
  const legs = []; const LH = legH || h * 0.8;
  for (let i = 0; i < legsN; i++) {
    const s = i % 2 ? 1 : -1, z = (Math.floor(i / 2) ? -1 : 1) * len * 0.32;
    const leg = G(); leg.position.set(0.38 * w * 1.4 * s, -0.15, z); body.add(leg);
    addMesh(leg, new THREE.CylinderGeometry(0.11, 0.08, LH, 5), mat(color2), 0, -LH / 2, 0);
    legs.push(leg);
  }
  const tail = G(); tail.position.set(0, 0.1, -len * 0.6); body.add(tail);
  addMesh(tail, new THREE.ConeGeometry(0.1, 0.8, 4), mat(color2), 0, 0, -0.35, -Math.PI / 2, 0, 0);
  extra?.({ body, head, tail });
  root.userData = { parts: { body, head, legs, tail }, rig: 'quad', legSpeed };
  return root;
}

export function buildRunicGolem() { return golem({ rock: 0x6a6a72, rock2: 0x4a4a55, glow: 0x7fd8ff, runes: 8 }); }
export function buildSpirit() { return spirit({ color: 0xbfe0ff, eyes: 0xe8fbff }); }
export function buildCrystalBeast() {
  return quad({ h: 1.0, color: 0x6a7a9a, color2: 0x4a5a7a, glow: 0xc8a8ff, spikes: 0x9fe8ff, legSpeed: 3, extra: ({ body }) => { for (let i = 0; i < 4; i++) addMesh(body, new THREE.OctahedronGeometry(0.3, 0), glowMat(0xc78bff, 0.8), Math.sin(i * 2) * 0.35, 0.45, -0.2 + i * 0.1, 0, 0, 0.4, false); } });
}
export function buildForestBeast() {
  return quad({ h: 1.2, color: 0x4a5a3a, color2: 0x3a2a1e, glow: 0x9bffd8, horns: 0x8a6a4a, len: 1.8, w: 0.9, legSpeed: 2.6, extra: ({ body }) => { for (let i = 0; i < 6; i++) addMesh(body, new THREE.ConeGeometry(0.12, 0.4, 4), mat(0x3f8f3a), Math.sin(i) * 0.4, 0.55, 0.5 - i * 0.25); } });
}
export function buildForgottenArcher() {
  const r = buildHumanoid({ skin: 0xb8c8c0, outfit: 0x4a5a5a, pants: 0x3a4040, boots: 0x2a2a2a, hair: 0x9aa8b0, cape: 0x3a4a5a, bones: true });
  const P = r.userData.parts;
  addMesh(P.helmet, new THREE.ConeGeometry(0.26, 0.4, 6), ghost(0x6a8a9a, 0.9), 0, 0.25, -0.02);
  for (const s of [-1, 1]) addMesh(P.helmet, new THREE.BoxGeometry(0.05, 0.035, 0.03), glowMat(0x9fe8ff, 2), 0.08 * s, 0.05, 0.2, 0, 0, 0, false);
  const bow = G(); addMesh(bow, new THREE.TorusGeometry(0.55, 0.03, 4, 12, Math.PI), mat(0x5a4a3a), 0, 0.5, 0, 0, 0, Math.PI / 2); addMesh(bow, new THREE.CylinderGeometry(0.006, 0.006, 1.1, 3), glowMat(0x9fe8ff, 1), 0, 0.5, 0, 0, 0, 0, false);
  P.weaponSocket.add(bow); P.hairGroup.visible = false;
  r.userData.rig = 'humanoid';
  return r;
}
export function buildSentinel() {
  return spirit({ color: 0x8a8070, eyes: 0xffd36b, robe: 0.8, extra: ({ body, head }) => {
    addMesh(body, new THREE.OctahedronGeometry(0.5, 0), mat(0x7a7062), 0, 0.6, 0).scale.set(1, 1.4, 1);
    addMesh(head, new THREE.SphereGeometry(0.16, 8, 6), glowMat(0xffd36b, 1.6), 0, 0, 0.12, 0, 0, 0, false);
    for (let i = 0; i < 3; i++) addMesh(body, new THREE.TorusGeometry(0.75, 0.04, 4, 16), mat(0x9a8a6a), 0, 0.6, 0, Math.PI / 2 + i * 0.6, i, 0);
  } });
}
export function buildTome() {
  const root = G(); const body = G(); body.position.y = 1.0; root.add(body);
  addMesh(body, new THREE.BoxGeometry(0.7, 0.14, 0.5), mat(0x5a2a3a), 0, 0, 0);
  const pages = G(); body.add(pages); addMesh(pages, new THREE.BoxGeometry(0.66, 0.1, 0.46), mat(0xf0e8d0), 0, 0.1, 0);
  const arms = [];
  for (const s of [-1, 1]) { const a = G(); a.position.set(0.35 * s, 0.07, 0); body.add(a); addMesh(a, new THREE.BoxGeometry(0.7, 0.04, 0.5), mat(0x6a3a4a), s * 0.35, 0, 0); arms.push(a); }
  addMesh(body, new THREE.OctahedronGeometry(0.1), glowMat(0xffb0e0, 2), 0, 0.3, 0, 0, 0, 0, false);
  for (let i = 0; i < 4; i++) addMesh(body, new THREE.BoxGeometry(0.12, 0.002, 0.16), glowMat(0xffe8a0, 1), Math.sin(i * 1.6) * 0.5, 0.35 + i * 0.08, Math.cos(i * 1.6) * 0.35, 0, i, 0, false);
  root.userData = { parts: { body, arms }, rig: 'hover', flap: true };
  return root;
}
export function buildAurelion() {
  const r = buildHumanoid({ skin: 0xdce8ff, outfit: 0xe8e0c8, pants: 0xbfb8a0, boots: 0x8a8070, hair: 0xffffff, cape: 0xd9b84a });
  const P = r.userData.parts;
  addMesh(P.helmet, new THREE.CylinderGeometry(0.26, 0.24, 0.42, 8), mat(0xe8d080), 0, 0.24, 0);
  for (let i = 0; i < 5; i++) addMesh(P.helmet, new THREE.ConeGeometry(0.04, 0.28, 4), glowMat(0xffe8a0, 1.2), -0.16 + i * 0.08, 0.55, 0, 0, 0, 0, false);
  addMesh(P.helmet, new THREE.BoxGeometry(0.3, 0.04, 0.03), glowMat(0xbfefff, 2), 0, 0.24, 0.25, 0, 0, 0, false);
  addMesh(P.chestArmor, new THREE.CylinderGeometry(0.32, 0.26, 0.55, 8), mat(0xe8d080), 0, 0.33, 0);
  addMesh(P.chestArmor, new THREE.OctahedronGeometry(0.1), glowMat(0xbfefff, 2), 0, 0.4, 0.28, 0, 0, 0, false);
  for (const pad of [P.padR, P.padL]) addMesh(pad, new THREE.SphereGeometry(0.2, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe8d080), 0, 0.03, 0);
  P.weaponSocket.add(buildWeapon2({ model: 'greatsword', color: 0xdfefff, glowColor: 0xbfefff }));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 4, 20), glowMat(0xffe8a0, 1.5)); halo.position.set(0, 0.55, -0.15); P.head.add(halo);
  P.hairGroup.visible = false;
  r.scale.setScalar(1.0);
  r.userData.rig = 'humanoid';
  return r;
}
export function buildLibrarian() {
  return spirit({ color: 0x5a3a7a, eyes: 0xffb0e0, crown: 0xffd36b, staff: 0xffb0e0, robe: 1.3, size: 1.5, extra: ({ torso }) => {
    for (let i = 0; i < 5; i++) { const b = G(); b.position.set(Math.sin(i * 1.25) * 1.1, 0.4 + (i % 2) * 0.3, Math.cos(i * 1.25) * 1.1); torso.add(b); addMesh(b, new THREE.BoxGeometry(0.3, 0.08, 0.22), mat([0x7a2a3a, 0x2a4a7a, 0x3a6a3a][i % 3])); }
  } });
}
export function buildCrystalHeart() {
  return golem({ rock: 0x3a3a5a, rock2: 0x2a2a44, glow: 0xc78bff, size: 1.1, crown: 0x9fe8ff, runes: 10, extra: ({ body, core }) => {
    core.scale.setScalar(2.2);
    for (let i = 0; i < 8; i++) addMesh(body, new THREE.OctahedronGeometry(0.4, 0), glowMat(i % 2 ? 0x9fe8ff : 0xc78bff, 0.9), Math.sin(i * 0.8) * 1.5, 1.2 + (i % 3) * 0.4, Math.cos(i * 0.8) * 1.0 - 0.3, 0, 0, i * 0.4, false);
  } });
}
export function buildNyxara() {
  return spirit({ color: 0x3a2a5a, eyes: 0xb8a8ff, crown: 0xb8a8ff, wings: 0x6a5a9a, robe: 1.5, size: 2.0 });
}
export function buildSeraphel() {
  return spirit({ color: 0xe8f4ff, eyes: 0xffffff, crown: 0xffe8a0, wings: 0xfff0c0, staff: 0xfff0c0, robe: 1.7, size: 2.4, extra: ({ torso }) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 4, 28), glowMat(0xffe8a0, 1.4)); ring.position.set(0, 0.6, -0.3); torso.add(ring);
  } });
}

Object.assign(CREATURE_BUILDERS, {
  runic_golem: buildRunicGolem, spirit: buildSpirit, crystal_beast: buildCrystalBeast, forest_beast: buildForestBeast,
  forgotten_archer: buildForgottenArcher, sentinel: buildSentinel, tome: buildTome, aurelion: buildAurelion,
  librarian: buildLibrarian, crystal_heart: buildCrystalHeart, nyxara: buildNyxara, seraphel: buildSeraphel,
});
