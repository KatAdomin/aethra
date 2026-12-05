// models5.js — 4.0: visual das Armaduras de Assinatura (capacete, peitoral, luvas, perneiras, botas).
// Tudo low-poly e procedural, no mesmo estilo dos outros modelos. Cada peça usa cor principal (color),
// cor de detalhe (color2) e, se tiver, brilho (glowColor). Os grupos ficam presos às partes do rig humanoide.
import * as THREE from './lib/three.module.min.js';
import { mat, glowMat, addMesh, optimizeRig } from './models.js';

const G = () => new THREE.Group();
const C = (c) => new THREE.Color(c);
const dark = (c, k = 0.65) => C(c).multiplyScalar(k).getHex();
const accent = (it) => (it.glowColor ? glowMat(it.glowColor, 1.3) : mat(it.color2 ?? 0xe2b33b));
const SHOW_HAIR = new Set(['sig_brim', 'sig_circlet', 'sig_bandana', 'sig_flowers', 'sig_mask', 'sig_witch', 'sig_antlers', 'sig_chef', 'sig_spikes', 'sig_goggles', 'sig_halo', 'sig_jester']);
export const sigHelmetShowsHair = (item) => SHOW_HAIR.has(item.model);

// ---------------------------------------------------------------- CAPACETES (filhos de P.helmet, origem no pescoço)
export function buildSigHelmet(it) {
  const g = G(), c = it.color, c2 = it.color2 ?? 0xe2b33b, m = it.model.slice(4);
  const cap = (col = c, r = 0.225) => addMesh(g, new THREE.SphereGeometry(r, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(col), 0, 0.24, -0.01);
  const band = (col = c2, y = 0.3, r = 0.215) => addMesh(g, new THREE.CylinderGeometry(r, r, 0.07, 9), mat(col), 0, y, 0);
  if (m === 'brim') {
    addMesh(g, new THREE.CylinderGeometry(0.4, 0.42, 0.03, 10), mat(c), 0, 0.33, 0);
    addMesh(g, new THREE.CylinderGeometry(0.17, 0.21, 0.2, 9), mat(c), 0, 0.44, 0);
    addMesh(g, new THREE.CylinderGeometry(0.212, 0.212, 0.05, 9), mat(c2), 0, 0.37, 0);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; addMesh(g, new THREE.BoxGeometry(0.03, 0.02, 0.1), mat(dark(c, 0.8)), Math.sin(a) * 0.43, 0.32, Math.cos(a) * 0.43, 0, a, 0.3); }
  } else if (m === 'bucket') {
    addMesh(g, new THREE.CylinderGeometry(0.25, 0.23, 0.34, 9, 1, true), mat(c, { side: THREE.DoubleSide }), 0, 0.33, 0);
    addMesh(g, new THREE.CylinderGeometry(0.25, 0.25, 0.02, 9), mat(c), 0, 0.5, 0);
    addMesh(g, new THREE.TorusGeometry(0.2, 0.012, 3, 10, Math.PI), mat(c2), 0, 0.5, 0, 0, 0, 0);
    addMesh(g, new THREE.BoxGeometry(0.26, 0.04, 0.03), mat(0x1a1a22), 0, 0.27, 0.235);
    addMesh(g, new THREE.BoxGeometry(0.05, 0.05, 0.02), mat(dark(c)), 0.12, 0.4, 0.24);
  } else if (m === 'circlet') {
    addMesh(g, new THREE.TorusGeometry(0.215, 0.018, 4, 12), mat(c), 0, 0.31, 0, Math.PI / 2, 0, 0);
    addMesh(g, new THREE.OctahedronGeometry(0.05, 0), accent(it), 0, 0.33, 0.22, 0, 0, 0, false);
    for (const s of [-1, 1]) addMesh(g, new THREE.OctahedronGeometry(0.025, 0), accent(it), 0.15 * s, 0.33, 0.16, 0, 0, 0, false);
  } else if (m === 'beast') {
    cap(c, 0.235); addMesh(g, new THREE.CylinderGeometry(0.24, 0.25, 0.24, 9, 1, true, Math.PI / 2 + 0.2, Math.PI - 0.4), mat(c, { side: THREE.DoubleSide }), 0, 0.17, -0.01);
    addMesh(g, new THREE.BoxGeometry(0.3, 0.28, 0.1), mat(c), 0, 0.12, -0.21);
    for (const s of [-1, 1]) {
      addMesh(g, new THREE.ConeGeometry(0.08, 0.2, 4), mat(c), 0.13 * s, 0.5, -0.02, 0, 0, -0.25 * s);
      addMesh(g, new THREE.ConeGeometry(0.045, 0.12, 4), mat(c2), 0.13 * s, 0.49, 0.015, 0, 0, -0.25 * s);
    }
    addMesh(g, new THREE.CylinderGeometry(0.242, 0.242, 0.03, 9), mat(c2), 0, 0.3, 0);
    addMesh(g, new THREE.ConeGeometry(0.06, 0.14, 4), mat(dark(c)), 0, 0.42, 0.2, 1.1, 0, 0); // focinho na testa
  } else if (m === 'bandana') {
    band(c, 0.32, 0.218);
    addMesh(g, new THREE.SphereGeometry(0.205, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2.4), mat(c), 0, 0.31, -0.01);
    addMesh(g, new THREE.BoxGeometry(0.08, 0.06, 0.05), mat(c), 0, 0.3, -0.22);
    for (const s of [-1, 1]) addMesh(g, new THREE.BoxGeometry(0.05, 0.18, 0.02), mat(c), 0.04 * s, 0.2, -0.24, 0.3, 0, 0.3 * s);
    for (let i = 0; i < 5; i++) addMesh(g, new THREE.SphereGeometry(0.018, 4, 3), mat(c2), Math.sin(i * 1.3) * 0.2, 0.4, Math.cos(i * 1.3) * 0.17, 0, 0, 0, false);
  } else if (m === 'flowers') {
    addMesh(g, new THREE.TorusGeometry(0.215, 0.022, 4, 12), mat(c), 0, 0.33, 0, Math.PI / 2, 0, 0);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const col = i % 2 ? c2 : 0xffe08a; addMesh(g, new THREE.IcosahedronGeometry(0.045, 0), mat(col), Math.sin(a) * 0.215, 0.35, Math.cos(a) * 0.215, 0, 0, 0, false); }
  } else if (m === 'lantern') {
    cap(c, 0.235);
    addMesh(g, new THREE.CylinderGeometry(0.24, 0.24, 0.05, 9), mat(dark(c)), 0, 0.26, 0);
    addMesh(g, new THREE.CylinderGeometry(0.015, 0.015, 0.1, 4), mat(0x3a2a1e), 0, 0.5, 0);
    addMesh(g, new THREE.BoxGeometry(0.11, 0.13, 0.11), accent(it), 0, 0.6, 0, 0, 0.6, 0, false);
    addMesh(g, new THREE.ConeGeometry(0.09, 0.06, 4), mat(dark(c)), 0, 0.7, 0, 0, Math.PI / 4, 0);
  } else if (m === 'mask') {
    const f = addMesh(g, new THREE.BoxGeometry(0.3, 0.22, 0.06), mat(c), 0, 0.22, 0.18); f.scale.set(1, 1, 1);
    for (const s of [-1, 1]) addMesh(g, new THREE.BoxGeometry(0.07, 0.04, 0.02), mat(0x0e0e14), 0.075 * s, 0.24, 0.215, 0, 0, 0.2 * s, false);
    addMesh(g, new THREE.BoxGeometry(0.32, 0.03, 0.04), mat(c2), 0, 0.33, 0.19);
    for (const s of [-1, 1]) addMesh(g, new THREE.ConeGeometry(0.03, 0.12, 4), mat(c2), 0.17 * s, 0.35, 0.17, 0, 0, -0.6 * s);
    addMesh(g, new THREE.TorusGeometry(0.21, 0.01, 3, 10, Math.PI), mat(0x3a2a1e), 0, 0.24, 0, Math.PI / 2, 0, Math.PI);
  } else if (m === 'diving') {
    const s = addMesh(g, new THREE.IcosahedronGeometry(0.3, 1), mat(c), 0, 0.22, 0); s.scale.set(1, 1.02, 1);
    addMesh(g, new THREE.CylinderGeometry(0.13, 0.13, 0.04, 10), mat(c2, { emissive: c2, emissiveIntensity: 0.25 }), 0, 0.22, 0.28, Math.PI / 2, 0, 0, false);
    addMesh(g, new THREE.TorusGeometry(0.135, 0.02, 4, 10), mat(dark(c)), 0, 0.22, 0.29);
    for (const s2 of [-1, 1]) addMesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8), mat(c2), 0.27 * s2, 0.22, 0, 0, 0, Math.PI / 2);
    addMesh(g, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 10), mat(dark(c)), 0, 0.0, 0);
  } else if (m === 'witch') {
    addMesh(g, new THREE.CylinderGeometry(0.38, 0.38, 0.03, 10), mat(c), 0, 0.33, 0);
    addMesh(g, new THREE.ConeGeometry(0.2, 0.36, 8), mat(c), 0, 0.52, -0.02, -0.12, 0, 0);
    addMesh(g, new THREE.ConeGeometry(0.1, 0.22, 6), mat(c), 0, 0.75, -0.1, -0.7, 0, 0);
    addMesh(g, new THREE.CylinderGeometry(0.205, 0.205, 0.05, 9), mat(c2), 0, 0.37, 0);
    addMesh(g, new THREE.IcosahedronGeometry(0.05, 0), mat(0x5aa83a), 0.28, 0.38, 0.12); // o sapo
    for (const s of [-1, 1]) addMesh(g, new THREE.SphereGeometry(0.015, 4, 3), mat(0xffe08a), 0.28 + 0.02 * s, 0.42, 0.15, 0, 0, 0, false);
  } else if (m === 'antlers') {
    band(c, 0.31, 0.212);
    for (const s of [-1, 1]) {
      addMesh(g, new THREE.CylinderGeometry(0.018, 0.026, 0.3, 5), mat(c2), 0.16 * s, 0.48, 0, 0, 0, -0.5 * s);
      addMesh(g, new THREE.CylinderGeometry(0.012, 0.018, 0.16, 5), mat(c2), 0.27 * s, 0.6, 0.02, 0.4, 0, -1.0 * s);
      addMesh(g, new THREE.CylinderGeometry(0.012, 0.018, 0.14, 5), mat(c2), 0.2 * s, 0.66, -0.03, -0.3, 0, -0.1 * s);
      addMesh(g, new THREE.CylinderGeometry(0.01, 0.015, 0.12, 5), mat(c2), 0.31 * s, 0.72, 0, 0, 0, -0.3 * s);
    }
  } else if (m === 'chef') {
    addMesh(g, new THREE.CylinderGeometry(0.205, 0.215, 0.1, 9), mat(c2), 0, 0.34, 0);
    addMesh(g, new THREE.CylinderGeometry(0.22, 0.18, 0.22, 9), mat(c), 0, 0.49, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; addMesh(g, new THREE.IcosahedronGeometry(0.11, 0), mat(c), Math.sin(a) * 0.12, 0.63, Math.cos(a) * 0.12); }
  } else if (m === 'spikes') {
    band(c, 0.33, 0.22);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, h = i === 0 ? 0.26 : 0.17; addMesh(g, new THREE.ConeGeometry(0.04, h, 4), accent(it), Math.sin(a) * 0.21, 0.37 + h / 2, Math.cos(a) * 0.21, 0, 0, 0, false); }
  } else if (m === 'goggles') {
    cap(c, 0.228);
    addMesh(g, new THREE.CylinderGeometry(0.232, 0.232, 0.05, 9), mat(0x2a1a12), 0, 0.33, 0);
    for (const s of [-1, 1]) {
      addMesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), mat(0x3a2a1e), 0.08 * s, 0.36, 0.2, Math.PI / 2 - 0.4, 0, 0);
      addMesh(g, new THREE.CylinderGeometry(0.045, 0.045, 0.02, 8), mat(c2, { emissive: c2, emissiveIntensity: 0.4 }), 0.08 * s, 0.375, 0.23, Math.PI / 2 - 0.4, 0, 0, false);
    }
  } else if (m === 'rod') {
    cap(c, 0.235);
    addMesh(g, new THREE.CylinderGeometry(0.238, 0.238, 0.05, 9), mat(dark(c)), 0, 0.26, 0);
    addMesh(g, new THREE.CylinderGeometry(0.012, 0.018, 0.4, 5), mat(0xc87a3a), 0, 0.66, 0);
    addMesh(g, new THREE.IcosahedronGeometry(0.045, 0), accent(it), 0, 0.88, 0, 0, 0, 0, false);
    for (const y of [0.56, 0.66, 0.76]) addMesh(g, new THREE.TorusGeometry(0.03, 0.008, 3, 8), mat(0xc87a3a), 0, y, 0, Math.PI / 2, 0, 0);
  } else if (m === 'hood') {
    const h = addMesh(g, new THREE.IcosahedronGeometry(0.25, 1), mat(c), 0, 0.24, -0.03); h.scale.set(1.04, 0.98, 1.1);
    addMesh(g, new THREE.ConeGeometry(0.16, 0.34, 5), mat(c), 0, 0.1, -0.27, -2.0, 0, 0);
    addMesh(g, new THREE.TorusGeometry(0.2, 0.025, 4, 10, Math.PI), mat(c2), 0, 0.2, 0.08, 0, 0, Math.PI);
    addMesh(g, new THREE.CylinderGeometry(0.28, 0.3, 0.06, 8), mat(c), 0, -0.02, -0.02);
  } else if (m === 'halo') {
    addMesh(g, new THREE.TorusGeometry(0.2, 0.022, 4, 14, Math.PI * 1.55), accent(it), 0, 0.6, -0.04, Math.PI / 2 - 0.55, 0, 0.3, false);
    addMesh(g, new THREE.OctahedronGeometry(0.03, 0), accent(it), 0.18, 0.6, 0.08, 0, 0, 0, false);
  } else if (m === 'veil') {
    cap(c, 0.226);
    addMesh(g, new THREE.CylinderGeometry(0.24, 0.3, 0.38, 9, 1, true), mat(c, { side: THREE.DoubleSide, transparent: true, opacity: 0.8 }), 0, 0.14, 0, 0, 0, 0, false);
    addMesh(g, new THREE.TorusGeometry(0.226, 0.016, 3, 12), mat(c2), 0, 0.31, 0, Math.PI / 2, 0, 0);
    addMesh(g, new THREE.OctahedronGeometry(0.035, 0), glowMat(c2, 1.2), 0, 0.33, 0.23, 0, 0, 0, false);
  } else if (m === 'beak') {
    cap(c, 0.238);
    addMesh(g, new THREE.CylinderGeometry(0.24, 0.24, 0.16, 9), mat(c), 0, 0.2, 0);
    addMesh(g, new THREE.ConeGeometry(0.08, 0.3, 4), mat(c2), 0, 0.19, 0.33, Math.PI / 2, Math.PI / 4, 0);
    for (let i = 0; i < 4; i++) addMesh(g, new THREE.BoxGeometry(0.03, 0.2 - i * 0.03, 0.05), mat(dark(c, 0.5)), 0, 0.52 - i * 0.02, -0.06 - i * 0.07, -0.6 - i * 0.2, 0, 0);
    for (const s of [-1, 1]) addMesh(g, new THREE.BoxGeometry(0.06, 0.03, 0.02), mat(0x0e0e14), 0.08 * s, 0.25, 0.235, 0, 0, 0, false);
  } else if (m === 'jester') {
    band(c2, 0.31, 0.215);
    addMesh(g, new THREE.SphereGeometry(0.21, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(c), 0, 0.33, 0);
    for (const [s, col] of [[-1, c], [0, c2], [1, c]]) {
      addMesh(g, new THREE.ConeGeometry(0.07, 0.34, 5), mat(col), 0.18 * s, 0.56, s === 0 ? -0.12 : 0, s === 0 ? -0.7 : 0, 0, -0.9 * s);
      addMesh(g, new THREE.SphereGeometry(0.035, 5, 4), mat(0xffd36b, { emissive: 0xffd36b, emissiveIntensity: 0.3 }), 0.33 * s, s === 0 ? 0.62 : 0.66, s === 0 ? -0.3 : 0, 0, 0, 0, false);
    }
  } else { // greathelm e qualquer outro
    addMesh(g, new THREE.CylinderGeometry(0.25, 0.25, 0.42, 8), mat(c), 0, 0.22, 0);
    addMesh(g, new THREE.SphereGeometry(0.25, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(c), 0, 0.43, 0);
    addMesh(g, new THREE.BoxGeometry(0.3, 0.035, 0.03), mat(0x1a1a22), 0, 0.24, 0.25);
    addMesh(g, new THREE.BoxGeometry(0.03, 0.18, 0.03), mat(0x1a1a22), 0, 0.16, 0.25);
    addMesh(g, new THREE.BoxGeometry(0.04, 0.12, 0.42), mat(c2), 0, 0.68, -0.02);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------- PEITORAIS (P.chestArmor, ombreiras P.padR/L, saia P.skirtArmor)
const BASIC_CHEST = { sig_jerkin: 'jerkin', sig_scale: 'scale', sig_plate: 'plate', sig_robe: 'robe' };
export function sigChestBase(it) { return BASIC_CHEST[it.model] || null; }
export function buildSigChest(P, it) {
  const c = it.color, c2 = it.color2 ?? 0xe2b33b, m = it.model.slice(4);
  if (!P.skirtArmor) { P.skirtArmor = G(); P.hips.add(P.skirtArmor); }
  P.skirtArmor.clear();
  const body = (col = c, r1 = 0.29, r2 = 0.23, h = 0.5) => addMesh(P.chestArmor, new THREE.CylinderGeometry(r1, r2, h, 8), mat(col), 0, 0.33, 0);
  const pads = (fn) => { for (const [pad, s] of [[P.padR, -1], [P.padL, 1]]) fn(pad, s); };
  if (m === 'vest') {
    body(c, 0.285, 0.23, 0.48);
    addMesh(P.chestArmor, new THREE.BoxGeometry(0.12, 0.46, 0.03), mat(dark(c, 0.5)), 0, 0.33, 0.255);
    for (const y of [0.22, 0.32, 0.42]) addMesh(P.chestArmor, new THREE.SphereGeometry(0.02, 4, 3), mat(c2), 0.07, y, 0.27, 0, 0, 0, false);
    for (const s of [-1, 1]) addMesh(P.chestArmor, new THREE.BoxGeometry(0.1, 0.08, 0.03), mat(c2), 0.15 * s, 0.22, 0.25, 0, 0.3 * s, 0);
  } else if (m === 'patch') {
    body(c, 0.288, 0.232, 0.5);
    const cols = [c2, 0xffd36b, 0x5fc8e8, 0x7dcc6a, 0xff7a3d];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; addMesh(P.chestArmor, new THREE.BoxGeometry(0.11, 0.1, 0.03), mat(cols[i % cols.length]), Math.sin(a) * 0.27, 0.22 + (i % 3) * 0.1, Math.cos(a) * 0.27, 0, a, 0.2); }
    pads((pad, s) => addMesh(pad, new THREE.BoxGeometry(0.17, 0.06, 0.2), mat(cols[s < 0 ? 2 : 3]), 0.03 * s, 0.07, 0));
  } else if (m === 'bark') {
    body(c, 0.31, 0.25, 0.54);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; addMesh(P.chestArmor, new THREE.BoxGeometry(0.06, 0.5, 0.05), mat(dark(c, 0.75 + (i % 3) * 0.12)), Math.sin(a) * 0.29, 0.33, Math.cos(a) * 0.29, 0, a, 0.05 * (i % 2 ? 1 : -1)); }
    for (let i = 0; i < 4; i++) addMesh(P.chestArmor, new THREE.IcosahedronGeometry(0.04, 0), mat(c2), Math.sin(i * 1.7) * 0.3, 0.2 + i * 0.1, Math.cos(i * 1.7) * 0.3, 0, 0, 0, false);
    pads((pad, s) => addMesh(pad, new THREE.DodecahedronGeometry(0.15, 0), mat(dark(c, 0.85)), 0.04 * s, 0.05, 0));
    addMesh(P.skirtArmor, new THREE.CylinderGeometry(0.25, 0.32, 0.3, 8), mat(dark(c, 0.8)), 0, -0.12, 0);
  } else if (m === 'coat') {
    body(c, 0.29, 0.24, 0.52);
    addMesh(P.chestArmor, new THREE.BoxGeometry(0.06, 0.5, 0.03), mat(c2), 0, 0.33, 0.26);
    addMesh(P.chestArmor, new THREE.TorusGeometry(0.2, 0.05, 4, 10, Math.PI), mat(c2), 0, 0.58, 0.02, Math.PI / 2 + 0.3, 0, 0);
    addMesh(P.skirtArmor, new THREE.CylinderGeometry(0.25, 0.36, 0.6, 8, 1, true), mat(c, { side: THREE.DoubleSide }), 0, -0.28, -0.02);
    pads((pad, s) => addMesh(pad, new THREE.BoxGeometry(0.17, 0.05, 0.19), mat(c), 0.03 * s, 0.07, 0));
  } else if (m === 'harness') {
    for (const s of [-1, 1]) addMesh(P.chestArmor, new THREE.BoxGeometry(0.06, 0.62, 0.03), mat(c), 0.08 * s, 0.33, 0.25, 0, 0, 0.45 * s);
    addMesh(P.chestArmor, new THREE.CylinderGeometry(0.28, 0.28, 0.07, 8), mat(c), 0, 0.2, 0);
    addMesh(P.chestArmor, new THREE.TorusGeometry(0.05, 0.015, 3, 8), mat(c2), 0, 0.33, 0.27);
    pads((pad, s) => { addMesh(pad, new THREE.SphereGeometry(0.14, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(c), 0.03 * s, 0.03, 0); addMesh(pad, new THREE.ConeGeometry(0.03, 0.1, 4), mat(c2), 0.05 * s, 0.14, 0); });
  } else if (m === 'shells') {
    body(c, 0.305, 0.25, 0.52);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + r * 0.4; const sh = addMesh(P.chestArmor, new THREE.SphereGeometry(0.075, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(i % 2 ? c2 : c), Math.sin(a) * 0.3, 0.18 + r * 0.15, Math.cos(a) * 0.3, Math.PI / 2, 0, -a); sh.scale.set(1, 0.6, 1); }
    pads((pad, s) => addMesh(pad, new THREE.ConeGeometry(0.17, 0.16, 7), mat(c2), 0.03 * s, 0.06, 0));
    addMesh(P.skirtArmor, new THREE.CylinderGeometry(0.25, 0.33, 0.3, 8), mat(c), 0, -0.12, 0);
  } else if (m === 'apron') {
    body(0x5a4a3a, 0.28, 0.23, 0.48);
    addMesh(P.chestArmor, new THREE.BoxGeometry(0.34, 0.5, 0.03), mat(c), 0, 0.3, 0.25);
    addMesh(P.chestArmor, new THREE.BoxGeometry(0.16, 0.1, 0.02), mat(c2), 0, 0.2, 0.27);
    for (const [x, y, w] of [[-0.11, 0.46, 0.06], [0.09, 0.12, 0.05], [0.12, 0.38, 0.04]]) addMesh(P.chestArmor, new THREE.BoxGeometry(w, w * 0.7, 0.01), mat(0x1a1210), x, y, 0.27, 0, 0, 0.5);
    addMesh(P.skirtArmor, new THREE.BoxGeometry(0.34, 0.36, 0.03), mat(c), 0, -0.16, 0.25);
  } else if (m === 'feathers') {
    body(c, 0.28, 0.23, 0.48);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; addMesh(P.chestArmor, new THREE.ConeGeometry(0.04, 0.18, 3), mat(r === 1 ? c2 : c), Math.sin(a) * 0.29, 0.2 + r * 0.13, Math.cos(a) * 0.29, Math.PI + 0.3, a, 0); }
    pads((pad, s) => { for (let i = 0; i < 3; i++) addMesh(pad, new THREE.ConeGeometry(0.05, 0.28, 3), mat(i === 1 ? c2 : c), 0.05 * s + i * 0.03 * s, 0.0, -0.05 + i * 0.05, Math.PI, 0, -0.5 * s); });
  } else if (m === 'crystal') {
    body(c, 0.3, 0.24, 0.52);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; addMesh(P.chestArmor, new THREE.OctahedronGeometry(0.09, 0), glowMat(it.glowColor ?? c2, 0.9), Math.sin(a) * 0.29, 0.3 + (i % 2) * 0.1, Math.cos(a) * 0.29, 0, a, 0, false); }
    pads((pad, s) => { addMesh(pad, new THREE.SphereGeometry(0.17, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(c), 0.04 * s, 0.03, 0); addMesh(pad, new THREE.OctahedronGeometry(0.08, 0), glowMat(it.glowColor ?? c2, 1.2), 0.06 * s, 0.18, 0, 0, 0, 0, false); });
    addMesh(P.skirtArmor, new THREE.CylinderGeometry(0.25, 0.33, 0.3, 8), mat(c), 0, -0.12, 0);
  }
  return true;
}

// ---------------------------------------------------------------- LUVAS (antebraços: P.foreR/L)
export function buildSigGloves(P, it) {
  for (const k of ['R', 'L']) { const f = P['fore' + k]; if (!P['glove' + k]) { P['glove' + k] = G(); f.add(P['glove' + k]); } P['glove' + k].clear(); }
  if (!it) return;
  const c = it.color, c2 = it.color2 ?? 0xe2b33b, m = it.model.slice(4);
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    const g = P['glove' + k];
    if (m === 'mitts') {
      addMesh(g, new THREE.BoxGeometry(0.125, 0.13, 0.125), mat(c), 0, -0.31, 0);
      addMesh(g, new THREE.CylinderGeometry(0.075, 0.07, 0.08, 6), mat(c2), 0, -0.22, 0);
    } else if (m === 'wraps') {
      addMesh(g, new THREE.BoxGeometry(0.118, 0.125, 0.118), mat(c), 0, -0.31, 0);
      for (let i = 0; i < 4; i++) addMesh(g, new THREE.CylinderGeometry(0.068 - i * 0.002, 0.068 - i * 0.002, 0.025, 6), mat(i % 2 ? c2 : c), 0, -0.24 + i * 0.045, 0, 0.15 * (i % 2 ? 1 : -1), 0, 0);
    } else if (m === 'gauntlet') {
      addMesh(g, new THREE.BoxGeometry(0.135, 0.14, 0.135), mat(c), 0, -0.31, 0);
      addMesh(g, new THREE.CylinderGeometry(0.09, 0.07, 0.16, 6), mat(c), 0, -0.2, 0);
      addMesh(g, new THREE.BoxGeometry(0.14, 0.03, 0.06), it.glowColor ? glowMat(it.glowColor, 1.2) : mat(c2), 0, -0.27, 0.06, 0, 0, 0, !it.glowColor);
    } else if (m === 'claws') {
      addMesh(g, new THREE.BoxGeometry(0.12, 0.12, 0.12), mat(c), 0, -0.31, 0);
      for (let i = 0; i < 3; i++) addMesh(g, new THREE.ConeGeometry(0.018, 0.13, 4), mat(c2), (i - 1) * 0.035, -0.43, 0.04, 0.2, 0, 0);
      addMesh(g, new THREE.CylinderGeometry(0.072, 0.065, 0.1, 6), mat(dark(c)), 0, -0.21, 0);
    } else if (m === 'bracer') {
      addMesh(g, new THREE.CylinderGeometry(0.082, 0.07, 0.2, 7), mat(c), 0, -0.2, 0);
      addMesh(g, new THREE.BoxGeometry(0.04, 0.16, 0.03), it.glowColor ? glowMat(it.glowColor, 1.1) : mat(c2), 0, -0.2, 0.08 * -s, 0, 0, 0, !it.glowColor);
      addMesh(g, new THREE.BoxGeometry(0.115, 0.12, 0.115), mat(dark(c, 0.8)), 0, -0.31, 0);
    } else { // knuckles
      addMesh(g, new THREE.BoxGeometry(0.13, 0.13, 0.13), mat(c), 0, -0.31, 0);
      for (let i = 0; i < 4; i++) addMesh(g, new THREE.BoxGeometry(0.03, 0.03, 0.03), it.glowColor ? glowMat(it.glowColor, 1.2) : mat(c2), (i - 1.5) * 0.03, -0.37, 0.07, 0, 0, 0, false);
      addMesh(g, new THREE.CylinderGeometry(0.075, 0.068, 0.1, 6), mat(c2), 0, -0.21, 0);
    }
    optimizeRig(g);
  }
}

// ---------------------------------------------------------------- PERNEIRAS (coxas P.legR/L e canelas P.shinR/L)
export function buildSigLegs(P, it) {
  for (const k of ['R', 'L']) for (const part of ['leg', 'shin']) { const key = 'lg' + part + k; if (!P[key]) { P[key] = G(); P[part + k].add(P[key]); } P[key].clear(); }
  if (!it) return;
  const c = it.color, c2 = it.color2 ?? 0xe2b33b, m = it.model.slice(4);
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    const th = P['lgleg' + k], sh = P['lgshin' + k];
    const thigh = (col = c, r1 = 0.108, r2 = 0.088) => addMesh(th, new THREE.CylinderGeometry(r1, r2, 0.47, 7), mat(col), 0, -0.23, 0);
    const shin = (col = c, r1 = 0.088, r2 = 0.072, h = 0.3) => addMesh(sh, new THREE.CylinderGeometry(r1, r2, h, 7), mat(col), 0, -0.15, 0);
    if (m === 'trousers') { thigh(); shin(); addMesh(sh, new THREE.CylinderGeometry(0.075, 0.075, 0.04, 7), mat(c2), 0, -0.3, 0); }
    else if (m === 'shorts') { addMesh(th, new THREE.CylinderGeometry(0.115, 0.1, 0.28, 7), mat(c), 0, -0.13, 0); addMesh(th, new THREE.CylinderGeometry(0.102, 0.102, 0.04, 7), mat(c2), 0, -0.26, 0); }
    else if (m === 'puffy') { const p = addMesh(th, new THREE.IcosahedronGeometry(0.13, 1), mat(c), 0, -0.24, 0); p.scale.set(1, 1.8, 1); shin(c2, 0.08, 0.07, 0.2); if (it.glowColor) addMesh(th, new THREE.TorusGeometry(0.11, 0.012, 3, 8), glowMat(it.glowColor, 1.1), 0, -0.2, 0, Math.PI / 2, 0, 0, false); }
    else if (m === 'greaves') { thigh(dark(c, 0.7)); addMesh(sh, new THREE.CylinderGeometry(0.095, 0.08, 0.32, 7), mat(c), 0, -0.15, 0.01); addMesh(sh, new THREE.SphereGeometry(0.08, 6, 4), mat(c2), 0, 0.0, 0.05); }
    else if (m === 'plated') { thigh(c, 0.115, 0.095); for (let i = 0; i < 3; i++) addMesh(th, new THREE.CylinderGeometry(0.118 - i * 0.008, 0.118 - i * 0.008, 0.03, 7), mat(c2), 0, -0.08 - i * 0.13, 0); addMesh(sh, new THREE.CylinderGeometry(0.095, 0.08, 0.32, 7), mat(c), 0, -0.15, 0.01); addMesh(sh, new THREE.ConeGeometry(0.05, 0.1, 4), mat(c2), 0, 0.02, 0.08, Math.PI / 2, 0, 0); }
    else if (m === 'furred') { thigh(c, 0.12, 0.1); const f = addMesh(sh, new THREE.IcosahedronGeometry(0.11, 0), mat(c2), 0, -0.1, 0); f.scale.set(1, 1.6, 1); }
    else if (m === 'striped') { thigh(c); shin(c); for (let i = 0; i < 4; i++) addMesh(th, new THREE.CylinderGeometry(0.1 - i * 0.004, 0.1 - i * 0.004, 0.05, 7), mat(c2), 0, -0.06 - i * 0.11, 0); for (let i = 0; i < 2; i++) addMesh(sh, new THREE.CylinderGeometry(0.082, 0.082, 0.05, 7), mat(c2), 0, -0.06 - i * 0.12, 0); }
    else if (m === 'kilt' && s < 0) { /* saiote: uma peça só nos quadris (abaixo) */ }
    optimizeRig(th); optimizeRig(sh);
  }
  if (m === 'kilt') {
    if (!P.kilt) { P.kilt = G(); P.hips.add(P.kilt); }
    P.kilt.clear();
    addMesh(P.kilt, new THREE.CylinderGeometry(0.235, 0.33, 0.36, 9, 1, true), mat(c, { side: THREE.DoubleSide }), 0, -0.16, 0);
    addMesh(P.kilt, new THREE.CylinderGeometry(0.24, 0.24, 0.05, 9), mat(c2), 0, 0.0, 0);
    addMesh(P.kilt, new THREE.CylinderGeometry(0.332, 0.332, 0.04, 9, 1, true), mat(c2, { side: THREE.DoubleSide }), 0, -0.33, 0);
    addMesh(P.kilt, new THREE.BoxGeometry(0.07, 0.07, 0.03), mat(c2), 0, -0.02, 0.245);
  } else if (P.kilt) P.kilt.clear();
}

// ---------------------------------------------------------------- BOTAS (pé no fim de P.shinR/L, em y −0.41)
export function buildSigBoots(P, it) {
  for (const k of ['R', 'L']) { if (!P['boot' + k]) { P['boot' + k] = G(); P['shin' + k].add(P['boot' + k]); } P['boot' + k].clear(); }
  if (!it) return;
  const c = it.color, c2 = it.color2 ?? 0xe2b33b, m = it.model.slice(4);
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    const g = P['boot' + k];
    const foot = (col = c, w = 0.165, h = 0.13, d = 0.28) => addMesh(g, new THREE.BoxGeometry(w, h, d), mat(col), 0, -0.41, 0.045);
    if (m === 'boots') { foot(); addMesh(g, new THREE.CylinderGeometry(0.09, 0.085, 0.16, 7), mat(c), 0, -0.3, 0); addMesh(g, new THREE.CylinderGeometry(0.094, 0.094, 0.03, 7), mat(c2), 0, -0.22, 0); }
    else if (m === 'tall') { foot(); addMesh(g, new THREE.CylinderGeometry(0.1, 0.088, 0.3, 7), mat(c), 0, -0.25, 0); addMesh(g, new THREE.CylinderGeometry(0.106, 0.106, 0.04, 7), mat(c2), 0, -0.1, 0); addMesh(g, new THREE.BoxGeometry(0.03, 0.03, 0.06), mat(c2), 0, -0.42, -0.12); }
    else if (m === 'sandals') { addMesh(g, new THREE.BoxGeometry(0.17, 0.04, 0.29), mat(c), 0, -0.46, 0.045); for (const z of [0.1, -0.02]) addMesh(g, new THREE.BoxGeometry(0.17, 0.03, 0.03), mat(c2), 0, -0.4, z); addMesh(g, new THREE.CylinderGeometry(0.075, 0.075, 0.025, 7), mat(c2), 0, -0.32, 0); }
    else if (m === 'sabatons') { foot(c, 0.175, 0.14, 0.3); for (let i = 0; i < 3; i++) addMesh(g, new THREE.BoxGeometry(0.18, 0.02, 0.06), it.glowColor && i === 1 ? glowMat(it.glowColor, 1.1) : mat(c2), 0, -0.34 - i * 0.01, 0.12 - i * 0.07, -0.3, 0, 0, false); addMesh(g, new THREE.CylinderGeometry(0.095, 0.088, 0.14, 7), mat(c), 0, -0.3, 0); }
    else if (m === 'fur') { foot(c); const f = addMesh(g, new THREE.IcosahedronGeometry(0.11, 0), mat(c2), 0, -0.29, 0); f.scale.set(1, 0.8, 1); }
    else if (m === 'curled') { addMesh(g, new THREE.BoxGeometry(0.15, 0.11, 0.26), mat(c), 0, -0.42, 0.04); addMesh(g, new THREE.ConeGeometry(0.05, 0.18, 5), mat(c), 0, -0.4, 0.22, Math.PI / 2 + 0.6, 0, 0); addMesh(g, new THREE.SphereGeometry(0.025, 5, 4), it.glowColor ? glowMat(it.glowColor, 1.2) : mat(c2), 0, -0.33, 0.27, 0, 0, 0, false); }
    else if (m === 'winged') { foot(c); for (let i = 0; i < 3; i++) addMesh(g, new THREE.ConeGeometry(0.03, 0.16 - i * 0.03, 3), mat(c2), 0.09 * s, -0.3 + i * 0.03, -0.04 - i * 0.04, -0.9, 0, 0.9 * s); }
    else if (m === 'spiked') { foot(c); for (let i = 0; i < 3; i++) addMesh(g, new THREE.ConeGeometry(0.025, 0.08, 4), it.glowColor ? glowMat(it.glowColor, 1.1) : mat(c2), (i - 1) * 0.05, -0.33, 0.12, 0.4, 0, 0, false); addMesh(g, new THREE.CylinderGeometry(0.09, 0.085, 0.14, 7), mat(c), 0, -0.3, 0); }
    else if (m === 'clogs') { addMesh(g, new THREE.BoxGeometry(0.17, 0.12, 0.3), mat(c), 0, -0.43, 0.05); addMesh(g, new THREE.BoxGeometry(0.15, 0.02, 0.1), mat(c2), 0, -0.36, 0.1); }
    else if (m === 'patchboots') { foot(c); addMesh(g, new THREE.CylinderGeometry(0.09, 0.085, 0.16, 7), mat(c), 0, -0.3, 0); addMesh(g, new THREE.BoxGeometry(0.07, 0.06, 0.02), mat(c2), 0.03, -0.3, 0.09); addMesh(g, new THREE.BoxGeometry(0.06, 0.05, 0.02), mat(0x5fc8e8), -0.04, -0.4, 0.19); }
    optimizeRig(g);
  }
}
