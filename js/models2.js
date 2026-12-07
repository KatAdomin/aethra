// models2.js — modelos 3D low poly da Atualização 2.0: novas armas, capacetes, armaduras,
// amuletos/relíquias visíveis no personagem e 13 criaturas novas (incluindo chefes e o dragão).
import * as THREE from './lib/three.module.min.js';
import { mat, glowMat, addMesh, buildHumanoid, buildWeapon } from './models.js';
import { buildWeapon6, GRIP6 } from './models6.js';
import { buildWeapon8, GRIP8 } from './models8.js';

const G = () => new THREE.Group();
const blade = (color, glow) => (glow ? mat(color, { emissive: glow === true ? color : glow, emissiveIntensity: 0.5 }) : mat(color));

// ---------------------------------------------------------------- ARMAS
// Retorna um grupo no mesmo referencial de buildWeapon (cabo na origem, lâmina em +Y).
export function buildWeapon2(item, glowOn) {
  const m = item.model, c = item.color, gc = item.glowColor || (glowOn ? c : 0);
  const w6 = buildWeapon6(item) || buildWeapon8(item); if (w6) return w6;
  const bm = blade(c, gc ? gc : false);
  const g = G();
  if (m === 'rapier') {
    addMesh(g, new THREE.CylinderGeometry(0.028, 0.028, 0.2, 6), mat(0x3a2a1e));
    addMesh(g, new THREE.TorusGeometry(0.1, 0.018, 4, 10, Math.PI), mat(0xd9d9e0), 0, 0.1, 0, 0, Math.PI / 2, 0);
    addMesh(g, new THREE.BoxGeometry(0.14, 0.035, 0.05), mat(0xd9d9e0), 0, 0.11, 0);
    addMesh(g, new THREE.BoxGeometry(0.035, 0.95, 0.02), bm, 0, 0.6, 0);
    addMesh(g, new THREE.ConeGeometry(0.025, 0.14, 4), bm, 0, 1.14, 0);
  } else if (m === 'greatsword') {
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6), mat(0x3a2a1e), 0, -0.1, 0);
    addMesh(g, new THREE.IcosahedronGeometry(0.06, 0), mat(0x8a8f99), 0, -0.33, 0);
    addMesh(g, new THREE.BoxGeometry(0.46, 0.07, 0.09), mat(0x8a8f99), 0, 0.13, 0);
    addMesh(g, new THREE.BoxGeometry(0.15, 1.25, 0.035), bm, 0, 0.8, 0);
    const t = addMesh(g, new THREE.ConeGeometry(0.106, 0.22, 4), bm, 0, 1.53, 0, 0, Math.PI / 4, 0); t.scale.set(1, 1, 0.3);
    if (item.glowColor) addMesh(g, new THREE.BoxGeometry(0.04, 1.0, 0.04), glowMat(item.glowColor, 1.3), 0, 0.78, 0, 0, 0, 0, false);
  } else if (m === 'runeblade') {
    addMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.24, 6), mat(0x2a2238));
    addMesh(g, new THREE.OctahedronGeometry(0.06), glowMat(c, 1.4), 0, -0.15, 0, 0, 0, 0, false);
    addMesh(g, new THREE.BoxGeometry(0.34, 0.05, 0.07), mat(0x3a2f55), 0, 0.13, 0);
    addMesh(g, new THREE.BoxGeometry(0.1, 0.9, 0.03), mat(0x2f2f3a), 0, 0.6, 0);
    for (let i = 0; i < 4; i++) addMesh(g, new THREE.BoxGeometry(0.05, 0.08, 0.035), glowMat(c, 1.6), 0, 0.3 + i * 0.18, 0, 0, 0, 0, false);
    const t = addMesh(g, new THREE.ConeGeometry(0.07, 0.18, 4), mat(0x2f2f3a), 0, 1.13, 0, 0, Math.PI / 4, 0); t.scale.set(1, 1, 0.3);
  } else if (m === 'doubleaxe' || m === 'greataxe' || m === 'elemaxe') {
    const big = m === 'greataxe' ? 1.35 : 1;
    addMesh(g, new THREE.CylinderGeometry(0.038, 0.044, 1.15 * big, 6), mat(0x4a3220), 0, 0.32 * big, 0);
    const s = new THREE.Shape();
    s.moveTo(0, -0.16); s.quadraticCurveTo(0.36, -0.36, 0.42, -0.02); s.lineTo(0.44, 0.06); s.quadraticCurveTo(0.38, 0.36, 0, 0.16); s.lineTo(0, -0.16);
    const hg = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 3 }); hg.translate(0.03, 0, -0.025); hg.scale(big, big, 1);
    const y = 0.78 * big;
    addMesh(g, hg, bm, 0, y, 0);
    if (m === 'doubleaxe' || m === 'elemaxe') addMesh(g, hg.clone().scale(-1, 1, 1), bm, 0, y, 0);
    addMesh(g, new THREE.BoxGeometry(0.12, 0.24, 0.1), mat(0x555a60), 0, y, 0);
    if (m === 'elemaxe') { addMesh(g, new THREE.OctahedronGeometry(0.08), glowMat(item.element === 'gelo' ? 0x9fe8ff : 0xff6a2a, 1.6), 0, y + 0.22, 0, 0, 0, 0, false); }
    if (item.element === 'fogo' || item.glowColor) addMesh(g, new THREE.BoxGeometry(0.06, 0.3, 0.06), glowMat(0xff6a2a, 1.5), 0.3 * big, y, 0, 0, 0, 0, false);
  } else if (m === 'naturestaff' || m === 'icestaff' || m === 'firestaff') {
    const wood = m === 'icestaff' ? 0xcfd8e0 : m === 'firestaff' ? 0x3a2a2a : 0x5b3a22;
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.05, 1.6, 6), mat(wood), 0, 0.45, 0);
    let orb;
    if (m === 'naturestaff') {
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; addMesh(g, new THREE.ConeGeometry(0.03, 0.34, 4), mat(0x3f7f2a), Math.sin(a) * 0.07, 1.3, Math.cos(a) * 0.07, Math.cos(a) * -0.5, 0, Math.sin(a) * 0.5); }
      addMesh(g, new THREE.IcosahedronGeometry(0.12, 0), mat(0x4fae3a), 0, 1.15, 0);
      orb = addMesh(g, new THREE.IcosahedronGeometry(0.1, 0), mat(c, { emissive: c, emissiveIntensity: 1.1 }), 0, 1.36, 0);
    } else if (m === 'icestaff') {
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; addMesh(g, new THREE.OctahedronGeometry(0.06), glowMat(0xbff2ff, 1), Math.sin(a) * 0.12, 1.28, Math.cos(a) * 0.12, 0, 0, 0, false).scale.set(0.6, 2, 0.6); }
      orb = addMesh(g, new THREE.OctahedronGeometry(0.13), mat(c, { emissive: c, emissiveIntensity: 1.2 }), 0, 1.38, 0); orb.scale.set(0.8, 1.5, 0.8);
    } else {
      addMesh(g, new THREE.TorusGeometry(0.13, 0.025, 4, 8), mat(0x2a1a1a), 0, 1.3, 0);
      orb = addMesh(g, new THREE.IcosahedronGeometry(0.12, 0), mat(c, { emissive: 0xff4a1a, emissiveIntensity: 1.4 }), 0, 1.3, 0);
      addMesh(g, new THREE.ConeGeometry(0.06, 0.22, 5), glowMat(0xffb347, 1.4), 0, 1.47, 0, 0, 0, 0, false);
    }
    g.userData.orb = orb;
  } else if (m === 'twindaggers' || m === 'twinfangs') {
    // duas lâminas curtas: a segunda vai para a mão esquerda (userData.off)
    const fang = m === 'twinfangs';
    const one = () => {
      const d = G();
      addMesh(d, new THREE.CylinderGeometry(0.026, 0.03, 0.16, 6), mat(fang ? 0x2a1a14 : 0x3a2a1e));
      addMesh(d, new THREE.BoxGeometry(0.18, 0.035, 0.05), mat(fang ? 0x3a2a2a : 0xb8b8c0), 0, 0.09, 0);
      if (fang) {
        const sh = new THREE.Shape(); sh.moveTo(-0.04, 0); sh.quadraticCurveTo(0.09, 0.22, 0.02, 0.5); sh.quadraticCurveTo(0.0, 0.25, -0.04, 0);
        const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false, curveSegments: 4 }); fg.translate(0, 0.1, -0.0125);
        addMesh(d, fg, mat(0x3a2020, { emissive: 0xff5a1f, emissiveIntensity: 0.55 }));
        addMesh(d, new THREE.BoxGeometry(0.018, 0.36, 0.03), glowMat(0xffb347, 1.6), 0.0, 0.3, 0, 0, 0, -0.08, false);
      } else {
        addMesh(d, new THREE.BoxGeometry(0.06, 0.42, 0.02), bm, 0, 0.32, 0);
        addMesh(d, new THREE.ConeGeometry(0.043, 0.1, 4), bm, 0, 0.58, 0, 0, Math.PI / 4, 0).scale.set(1, 1, 0.3);
      }
      return d;
    };
    g.add(one()); g.userData.off = one();
  } else if (m === 'fans') {
    const fan = () => {
      const d = G();
      addMesh(d, new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6), mat(0x2a3a34));
      const fg = new THREE.CircleGeometry(0.42, 9, Math.PI / 2 - 0.9, 1.8);
      addMesh(d, fg, new THREE.MeshStandardMaterial({ color: c, emissive: gc || 0, emissiveIntensity: 0.3, side: THREE.DoubleSide, flatShading: true }), 0, 0.06, 0);
      for (let i = 0; i < 5; i++) addMesh(d, new THREE.BoxGeometry(0.012, 0.42, 0.012), mat(0x2a3a34), 0, 0.27, 0, 0, 0, -0.85 + i * 0.425).position.set(Math.sin(-(-0.85 + i * 0.425)) * 0.21, 0.06 + Math.cos(-0.85 + i * 0.425) * 0.21, 0);
      return d;
    };
    g.add(fan()); g.userData.off = fan();
  } else if (m === 'katana') {
    addMesh(g, new THREE.CylinderGeometry(0.028, 0.028, 0.3, 6), mat(0x1a1a2a), 0, -0.04, 0);
    addMesh(g, new THREE.CylinderGeometry(0.075, 0.075, 0.025, 8), mat(0xc9a64a), 0, 0.12, 0);
    const sh = new THREE.Shape(); sh.moveTo(-0.025, 0); sh.lineTo(0.025, 0); sh.quadraticCurveTo(0.05, 0.55, 0.0, 1.05); sh.quadraticCurveTo(0.0, 0.55, -0.025, 0);
    const kg = new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false, curveSegments: 6 }); kg.translate(0, 0.13, -0.009);
    addMesh(g, kg, bm);
    if (gc) addMesh(g, new THREE.BoxGeometry(0.008, 0.8, 0.022), glowMat(gc, 1.4), 0.018, 0.55, 0, 0, 0, -0.03, false);
  } else if (m === 'spear') {
    addMesh(g, new THREE.CylinderGeometry(0.032, 0.036, 2.2, 6), mat(0x3a5a6a), 0, 0.45, 0);
    for (const y of [-0.2, 0.25, 1.2]) addMesh(g, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 6), mat(0xc9a64a), 0, y, 0);
    const tip = addMesh(g, new THREE.ConeGeometry(0.09, 0.42, 4), bm, 0, 1.76, 0, 0, Math.PI / 4, 0); tip.scale.set(1, 1, 0.35);
    addMesh(g, new THREE.TorusGeometry(0.1, 0.02, 4, 10, Math.PI), mat(0x6fd3ff, { emissive: 0x6fd3ff, emissiveIntensity: 0.4 }), 0, 1.5, 0, 0, 0, Math.PI);
  } else if (m === 'hammer') {
    addMesh(g, new THREE.CylinderGeometry(0.038, 0.042, 1.25, 6), mat(0x3a2a1e), 0, 0.35, 0);
    addMesh(g, new THREE.BoxGeometry(0.5, 0.28, 0.28), bm, 0, 0.98, 0);
    for (const x of [-0.27, 0.27]) addMesh(g, new THREE.BoxGeometry(0.05, 0.32, 0.32), mat(0x555a60), x, 0.98, 0);
    addMesh(g, new THREE.OctahedronGeometry(0.09), glowMat(gc || 0xbfd8ff, 1.8), 0, 0.98, 0.15, 0, 0, 0, false);
    addMesh(g, new THREE.OctahedronGeometry(0.09), glowMat(gc || 0xbfd8ff, 1.8), 0, 0.98, -0.15, 0, 0, 0, false);
  } else if (m === 'scythe') {
    addMesh(g, new THREE.CylinderGeometry(0.032, 0.038, 1.9, 6), mat(0x2a2030), 0, 0.42, 0);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.55, 0.25, 0.9, -0.25); sh.quadraticCurveTo(0.5, 0.05, 0, -0.12); sh.lineTo(0, 0);
    const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 6 }); sg.translate(0, 0, -0.015);
    addMesh(g, sg, mat(0x5a4a6a, { emissive: gc || 0x000000, emissiveIntensity: 0.35 }), 0.02, 1.34, 0);
    addMesh(g, new THREE.BoxGeometry(0.1, 0.12, 0.08), mat(0x3a3040), 0, 1.33, 0);
    addMesh(g, new THREE.OctahedronGeometry(0.06), glowMat(gc || 0xa66bff, 1.6), 0, -0.55, 0, 0, 0, 0, false);
  } else if (m === 'flail') {
    addMesh(g, new THREE.CylinderGeometry(0.034, 0.038, 0.5, 6), mat(0x3a2a1e), 0, 0.05, 0);
    addMesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.06, 6), mat(0x555a60), 0, 0.31, 0);
    const chain = G(); chain.position.y = 0.33; g.add(chain);
    for (let i = 0; i < 4; i++) addMesh(chain, new THREE.TorusGeometry(0.035, 0.012, 4, 6), mat(0x8a8f99), 0, 0.06 + i * 0.07, 0, 0, i % 2 ? Math.PI / 2 : 0, 0);
    const ball = addMesh(chain, new THREE.IcosahedronGeometry(0.17, 0), bm, 0, 0.42, 0);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; addMesh(chain, new THREE.ConeGeometry(0.04, 0.12, 4), mat(0x8a8f99), Math.sin(a) * 0.16, 0.42 + (i % 2 ? 0.08 : -0.08), Math.cos(a) * 0.16, Math.cos(a) * 1.5, 0, -Math.sin(a) * 1.5); }
    if (gc) addMesh(chain, new THREE.IcosahedronGeometry(0.07, 0), glowMat(gc, 1.6), 0, 0.42, 0, 0, 0, 0, false);
    g.userData.chain = chain; void ball;
  } else if (m === 'stormstaff') {
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.05, 1.6, 6), mat(0x40485a), 0, 0.45, 0);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; addMesh(g, new THREE.TorusGeometry(0.16, 0.018, 4, 10, Math.PI * 1.2), mat(0x8090a8), 0, 1.3, 0, Math.PI / 2, a, 0); }
    const orb = addMesh(g, new THREE.IcosahedronGeometry(0.11, 0), mat(c, { emissive: c, emissiveIntensity: 1.5 }), 0, 1.3, 0);
    addMesh(g, new THREE.ConeGeometry(0.03, 0.3, 4), glowMat(0xffffff, 1.4), 0.06, 1.55, 0, 0, 0, -0.5, false);
    addMesh(g, new THREE.ConeGeometry(0.03, 0.25, 4), glowMat(0xffffff, 1.4), -0.07, 1.5, 0, 0, 0, 0.6, false);
    g.userData.orb = orb;
  } else if (m === 'voidorb') {
    // esfera que flutua acima da mão, com anéis
    addMesh(g, new THREE.CylinderGeometry(0.05, 0.03, 0.12, 6), mat(0x2a1a3a), 0, 0.02, 0);
    const orb = G(); orb.position.y = 0.32; g.add(orb);
    addMesh(orb, new THREE.IcosahedronGeometry(0.15, 1), new THREE.MeshBasicMaterial({ color: 0x0a0414 }), 0, 0, 0, 0, 0, 0, false);
    addMesh(orb, new THREE.TorusGeometry(0.22, 0.018, 4, 20), glowMat(c, 1.8), 0, 0, 0, Math.PI / 2, 0, 0, false);
    addMesh(orb, new THREE.TorusGeometry(0.27, 0.012, 4, 20), glowMat(0xd0b0ff, 1.4), 0, 0, 0, 0.6, 0.4, 0, false);
    g.userData.orb = orb; g.userData.float = orb;
  } else return buildWeapon(item.wtype, c, glowOn);
  return g;
}
// Como o personagem segura cada modelo: uma mão, duas mãos, haste, cajado, par de armas ou esfera.
export const GRIP = { rapier: 'one', runeblade: 'one', katana: 'one', greatsword: 'two', greataxe: 'two', hammer: 'two', scythe: 'pole', spear: 'pole', flail: 'one', doubleaxe: 'one', elemaxe: 'one', twindaggers: 'dual', twinfangs: 'dual', fans: 'dual', naturestaff: 'staff', icestaff: 'staff', firestaff: 'staff', stormstaff: 'staff', voidorb: 'orb', ...GRIP6, ...GRIP8 };
export const gripOf = (item) => (item ? GRIP[item.model] || ({ sword: 'one', axe: 'one', staff: 'staff' }[item.wtype] || 'none') : 'none');

// ---------------------------------------------------------------- CAPACETES
export function buildHelmet2(item) {
  const g = G(), c = item.color;
  if (item.model === 'hood2') {
    const h = addMesh(g, new THREE.IcosahedronGeometry(0.25, 1), mat(c), 0, 0.24, -0.03); h.scale.set(1.04, 0.98, 1.1);
    addMesh(g, new THREE.ConeGeometry(0.16, 0.32, 5), mat(c), 0, 0.12, -0.27, -2.0, 0, 0);
    addMesh(g, new THREE.TorusGeometry(0.2, 0.025, 4, 10, Math.PI), mat(0x3a2a1e), 0, 0.2, 0.08, 0, 0, Math.PI);
  } else if (item.model === 'greathelm') {
    addMesh(g, new THREE.CylinderGeometry(0.25, 0.25, 0.42, 8), mat(c), 0, 0.22, 0);
    addMesh(g, new THREE.SphereGeometry(0.25, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(c), 0, 0.43, 0);
    addMesh(g, new THREE.BoxGeometry(0.3, 0.035, 0.03), mat(0x1a1a22), 0, 0.24, 0.25);
    addMesh(g, new THREE.BoxGeometry(0.03, 0.18, 0.03), mat(0x1a1a22), 0, 0.16, 0.25);
    addMesh(g, new THREE.BoxGeometry(0.04, 0.12, 0.42), mat(0xc0392b), 0, 0.68, -0.02);
  } else if (item.model === 'flamecrown') {
    addMesh(g, new THREE.CylinderGeometry(0.235, 0.235, 0.08, 8), mat(0x6a4a2a), 0, 0.36, 0);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; addMesh(g, new THREE.ConeGeometry(0.05, 0.2, 4), glowMat(i % 2 ? 0xffb347 : 0xff5a1f, 1.5), Math.sin(a) * 0.22, 0.48, Math.cos(a) * 0.22, 0, 0, 0, false); }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export const HELMET_SHOWS_HAIR = { coroa_ossos: true, coroa_brasas: true };

// ---------------------------------------------------------------- ARMADURAS
// Desenha no rig humanoide: P.chestArmor, P.padR/P.padL e P.legArmor (criado aqui se preciso).
export function buildArmor2(P, item) {
  const c = item.color, m = item.model;
  const gl = item.glowColor;
  if (!P.skirtArmor) { P.skirtArmor = G(); P.hips.add(P.skirtArmor); }
  P.skirtArmor.clear();
  if (m === 'jerkin') {
    addMesh(P.chestArmor, new THREE.CylinderGeometry(0.285, 0.23, 0.48, 7), mat(c), 0, 0.34, 0);
    addMesh(P.chestArmor, new THREE.BoxGeometry(0.05, 0.46, 0.03), mat(0x3a2a1e), 0.08, 0.34, 0.255, 0, 0, 0.25);
    addMesh(P.chestArmor, new THREE.BoxGeometry(0.05, 0.46, 0.03), mat(0x3a2a1e), -0.08, 0.34, 0.255, 0, 0, -0.25);
    for (const [pad, s] of [[P.padR, -1], [P.padL, 1]]) addMesh(pad, new THREE.BoxGeometry(0.17, 0.06, 0.2), mat(c), 0.03 * s, 0.07, 0);
  } else if (m === 'scale') {
    addMesh(P.chestArmor, new THREE.CylinderGeometry(0.295, 0.235, 0.5, 7), mat(c), 0, 0.33, 0);
    for (let r = 0; r < 3; r++) addMesh(P.chestArmor, new THREE.CylinderGeometry(0.3 - r * 0.01, 0.3 - r * 0.01, 0.05, 7), mat(new THREE.Color(c).multiplyScalar(0.75).getHex()), 0, 0.18 + r * 0.14, 0);
    for (const [pad, s] of [[P.padR, -1], [P.padL, 1]]) addMesh(pad, new THREE.SphereGeometry(0.16, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(c), 0.03 * s, 0.02, 0);
    addMesh(P.skirtArmor, new THREE.CylinderGeometry(0.24, 0.32, 0.3, 7), mat(c), 0, -0.12, 0);
  } else if (m === 'plate') {
    addMesh(P.chestArmor, new THREE.CylinderGeometry(0.31, 0.24, 0.54, 8), mat(c), 0, 0.33, 0);
    addMesh(P.chestArmor, new THREE.BoxGeometry(0.34, 0.3, 0.06), mat(new THREE.Color(c).multiplyScalar(1.1).getHex()), 0, 0.42, 0.25);
    if (gl) addMesh(P.chestArmor, new THREE.BoxGeometry(0.05, 0.4, 0.05), glowMat(gl, 1.4), 0, 0.33, 0.29, 0, 0, 0, false);
    for (const [pad, s] of [[P.padR, -1], [P.padL, 1]]) {
      addMesh(pad, new THREE.SphereGeometry(0.19, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(c), 0.04 * s, 0.03, 0);
      addMesh(pad, new THREE.ConeGeometry(0.05, 0.16, 4), gl ? glowMat(gl, 1.2) : mat(c), 0.06 * s, 0.17, 0);
    }
    addMesh(P.skirtArmor, new THREE.CylinderGeometry(0.25, 0.33, 0.32, 8), mat(c), 0, -0.13, 0);
  } else if (m === 'robe') {
    addMesh(P.chestArmor, new THREE.CylinderGeometry(0.28, 0.23, 0.52, 7), mat(c), 0, 0.33, 0);
    addMesh(P.chestArmor, new THREE.BoxGeometry(0.06, 0.5, 0.03), mat(0xe2b33b), 0, 0.33, 0.255);
    addMesh(P.skirtArmor, new THREE.CylinderGeometry(0.24, 0.42, 0.8, 7), mat(c), 0, -0.4, 0);
    for (const [pad, s] of [[P.padR, -1], [P.padL, 1]]) addMesh(pad, new THREE.ConeGeometry(0.16, 0.12, 6), mat(0xe2b33b), 0.02 * s, 0.06, 0);
  }
}

// Amuleto (pingente no peito) e relíquia (orbe que flutua atrás do ombro) — visíveis no personagem.
export function buildAccessories(P, eq, ITEMS) {
  if (!P.acc) { P.acc = G(); P.torso.add(P.acc); P.relic = G(); P.torso.add(P.relic); P.relic.position.set(-0.42, 0.85, -0.28); }
  P.acc.clear(); P.relic.clear();
  const am = eq.amulet && ITEMS[eq.amulet.id];
  if (am) {
    addMesh(P.acc, new THREE.TorusGeometry(0.12, 0.012, 3, 10, Math.PI), mat(0xd9c27a), 0, 0.56, 0.17, 0.35, 0, Math.PI);
    addMesh(P.acc, new THREE.OctahedronGeometry(0.045), glowMat(am.color, 1.2), 0, 0.44, 0.24, 0, 0, 0, false);
  }
  const rl = eq.relic && ITEMS[eq.relic.id];
  if (rl) {
    const o = addMesh(P.relic, new THREE.IcosahedronGeometry(0.075, 0), glowMat(rl.color, 1.5), 0, 0, 0, 0, 0, 0, false);
    P.relic.userData.orb = o;
  }
}

// ---------------------------------------------------------------- CRIATURAS
// Cada builder devolve root com userData.parts e userData.rig ('humanoid'|'quad'|'hover'|'golem'|'hydra'|'dragon').
function quadBase(o) {
  const root = G();
  const body = G(); body.position.y = o.h; root.add(body);
  const legs = [];
  return { root, body, legs };
}

export function buildSpider() {
  const { root, body, legs } = quadBase({ h: 0.75 });
  const c = 0x3a3a48, c2 = 0x24242e;
  addMesh(body, new THREE.IcosahedronGeometry(0.55, 0), mat(c), 0, 0.1, -0.55).scale.set(1, 0.8, 1.2);
  addMesh(body, new THREE.IcosahedronGeometry(0.34, 0), mat(c2), 0, 0, 0.2);
  for (let i = 0; i < 6; i++) addMesh(body, new THREE.BoxGeometry(0.06, 0.06, 0.04), glowMat(0x9bffd8, 1.8), (i % 3 - 1) * 0.08, 0.1 + Math.floor(i / 3) * 0.07, 0.5, 0, 0, 0, false);
  for (const s of [-1, 1]) addMesh(body, new THREE.ConeGeometry(0.04, 0.2, 4), mat(0xd8d0c0), 0.08 * s, -0.12, 0.5, Math.PI * 0.8, 0, 0);
  const head = G(); head.position.set(0, 0, 0.3); body.add(head);
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? -1 : 1, k = i % 4;
    const leg = G(); leg.position.set(0.25 * s, 0.05, 0.35 - k * 0.22); body.add(leg);
    addMesh(leg, new THREE.CylinderGeometry(0.04, 0.035, 0.7, 4), mat(c2), 0.3 * s, 0.15, 0, 0, 0, s * 1.1);
    addMesh(leg, new THREE.CylinderGeometry(0.035, 0.02, 0.8, 4), mat(c2), 0.62 * s, -0.25, 0, 0, 0, -s * 0.35);
    leg.rotation.y = (k - 1.5) * 0.35 * s;
    legs.push(leg);
  }
  root.userData = { parts: { body, head, legs }, rig: 'quad', legSpeed: 3.2 };
  return root;
}
export function buildToad() {
  const { root, body, legs } = quadBase({ h: 0.65 });
  const c = 0x5f8f3a, belly = 0xcfd88a;
  addMesh(body, new THREE.IcosahedronGeometry(0.8, 1), mat(c), 0, 0.2, 0).scale.set(1.1, 0.75, 1.0);
  addMesh(body, new THREE.IcosahedronGeometry(0.62, 0), mat(belly), 0, 0.02, 0.18).scale.set(1, 0.6, 1);
  const head = G(); head.position.set(0, 0.45, 0.55); body.add(head);
  for (const s of [-1, 1]) { addMesh(head, new THREE.SphereGeometry(0.17, 6, 4), mat(c), 0.3 * s, 0.12, 0); addMesh(head, new THREE.SphereGeometry(0.09, 5, 3), mat(0xffd84a), 0.32 * s, 0.17, 0.12, 0, 0, 0, false); }
  addMesh(head, new THREE.BoxGeometry(0.7, 0.05, 0.3), mat(0x7a2a3a), 0, -0.1, 0.1);
  for (let i = 0; i < 5; i++) addMesh(body, new THREE.IcosahedronGeometry(0.1, 0), mat(0x8a6a3a), Math.sin(i * 2.1) * 0.5, 0.65, Math.cos(i * 2.1) * 0.4 - 0.1);
  for (const [x, z, back] of [[-0.55, 0.4, 0], [0.55, 0.4, 0], [-0.6, -0.4, 1], [0.6, -0.4, 1]]) {
    const leg = G(); leg.position.set(x, -0.15, z); body.add(leg);
    addMesh(leg, new THREE.CylinderGeometry(back ? 0.16 : 0.09, 0.08, 0.5, 5), mat(c), 0, -0.2, 0);
    addMesh(leg, new THREE.BoxGeometry(0.25, 0.05, 0.3), mat(c), 0, -0.45, 0.08);
    legs.push(leg);
  }
  root.userData = { parts: { body, head, legs }, rig: 'quad', legSpeed: 1.4, hop: true };
  return root;
}
export function buildSalamander() {
  const { root, body, legs } = quadBase({ h: 0.5 });
  const c = 0xc0392b, c2 = 0xff7a2a;
  addMesh(body, new THREE.CylinderGeometry(0.32, 0.38, 1.5, 7), mat(c), 0, 0, 0, Math.PI / 2, 0, 0);
  for (let i = 0; i < 5; i++) addMesh(body, new THREE.ConeGeometry(0.09, 0.28, 4), glowMat(c2, 1.2), 0, 0.36, 0.55 - i * 0.28, 0, 0, 0, false);
  const head = G(); head.position.set(0, 0.08, 0.85); body.add(head);
  addMesh(head, new THREE.BoxGeometry(0.42, 0.26, 0.55), mat(c), 0, 0, 0.1);
  for (const s of [-1, 1]) addMesh(head, new THREE.BoxGeometry(0.07, 0.06, 0.05), glowMat(0xffe14d, 2), 0.16 * s, 0.1, 0.3, 0, 0, 0, false);
  const tail = G(); tail.position.set(0, 0, -0.75); body.add(tail);
  addMesh(tail, new THREE.ConeGeometry(0.28, 1.4, 6), mat(c), 0, 0, -0.6, -Math.PI / 2, 0, 0);
  addMesh(tail, new THREE.ConeGeometry(0.1, 0.4, 4), glowMat(c2, 1.6), 0, 0, -1.3, -Math.PI / 2, 0, 0, false);
  for (const [x, z] of [[-0.36, 0.45], [0.36, 0.45], [-0.36, -0.45], [0.36, -0.45]]) {
    const leg = G(); leg.position.set(x, -0.08, z); body.add(leg);
    addMesh(leg, new THREE.CylinderGeometry(0.09, 0.07, 0.45, 5), mat(0x8a2a1e), x * 0.3, -0.2, 0, 0, 0, x > 0 ? -0.5 : 0.5);
    legs.push(leg);
  }
  root.userData = { parts: { body, head, legs, tail }, rig: 'quad', legSpeed: 2.6 };
  return root;
}
function humanoidEnemy(o, extra) {
  const r = buildHumanoid(o);
  const P = r.userData.parts;
  extra && extra(P, r);
  r.userData.rig = 'humanoid';
  return r;
}
export function buildKnight() {
  return humanoidEnemy({ skin: 0x6f8f8a, outfit: 0x3f5a5a, pants: 0x2f3f3f, boots: 0x2a2a2a, hair: 0x2f4f4f, cape: 0x2f5f5a }, (P) => {
    addMesh(P.helmet, new THREE.CylinderGeometry(0.25, 0.25, 0.4, 8), mat(0x6f7f7a), 0, 0.24, 0);
    addMesh(P.helmet, new THREE.BoxGeometry(0.28, 0.04, 0.03), glowMat(0x5fe1d0, 2), 0, 0.24, 0.25, 0, 0, 0, false);
    addMesh(P.chestArmor, new THREE.CylinderGeometry(0.3, 0.24, 0.52, 8), mat(0x6f7f7a), 0, 0.33, 0);
    for (let i = 0; i < 4; i++) addMesh(P.chestArmor, new THREE.IcosahedronGeometry(0.05, 0), mat(0x4f8f5a), Math.sin(i * 2) * 0.2, 0.2 + i * 0.1, 0.24);
    for (const pad of [P.padR, P.padL]) addMesh(pad, new THREE.SphereGeometry(0.18, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x6f7f7a), 0, 0.03, 0);
    const w = buildWeapon2({ model: 'greatsword', color: 0x8fa8a5 }); P.weaponSocket.add(w);
    P.hairGroup.visible = false;
  });
}
export function buildMiner() {
  return humanoidEnemy({ skin: 0x9a7a6a, outfit: 0x5a4a3a, pants: 0x3a3028, boots: 0x2a2018, hair: 0x2a2a2a, beard: 0x3a3a3a, apron: 0x6b4426 }, (P) => {
    addMesh(P.helmet, new THREE.SphereGeometry(0.24, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc9a13b), 0, 0.3, 0);
    addMesh(P.helmet, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 6), glowMat(0xff8a3d, 2), 0, 0.36, 0.22, Math.PI / 2, 0, 0, false);
    for (let i = 0; i < 3; i++) addMesh(P.chestArmor, new THREE.BoxGeometry(0.06, 0.06, 0.04), glowMat(0xff6a2a, 1.3), -0.12 + i * 0.12, 0.25 + (i % 2) * 0.15, 0.25, 0, 0, 0, false);
    const pick = G();
    addMesh(pick, new THREE.CylinderGeometry(0.035, 0.04, 1.0, 6), mat(0x5b3a22), 0, 0.3, 0);
    addMesh(pick, new THREE.ConeGeometry(0.05, 0.75, 4), mat(0x8a8f99), 0, 0.78, 0, 0, 0, Math.PI / 2);
    P.weaponSocket.add(pick);
  });
}
export function buildWraith(oracle = false) {
  const root = G();
  const body = G(); body.position.y = 1.0; root.add(body);
  const c = oracle ? 0x2f6f7a : 0x9bd8cf;
  const robe = addMesh(body, new THREE.ConeGeometry(0.45, 1.6, 7, 1, true), mat(c, { transparent: true, opacity: oracle ? 0.95 : 0.7, emissive: c, emissiveIntensity: 0.25, side: THREE.DoubleSide }), 0, 0, 0);
  robe.userData.keep = true;
  const torso = G(); torso.position.y = 0.6; body.add(torso);
  const head = G(); head.position.y = 0.35; torso.add(head);
  addMesh(head, new THREE.ConeGeometry(0.26, 0.5, 6), mat(oracle ? 0x1f4f5a : 0x6fa8a0), 0, 0.1, -0.02);
  for (const s of [-1, 1]) addMesh(head, new THREE.BoxGeometry(0.06, 0.04, 0.03), glowMat(oracle ? 0xffe14d : 0x9bffd8, 2.2), 0.07 * s, 0.0, 0.2, 0, 0, 0, false);
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = G(); arm.position.set(0.32 * s, 0.25, 0); torso.add(arm);
    addMesh(arm, new THREE.ConeGeometry(0.1, 0.6, 5), mat(c, { transparent: true, opacity: 0.8 }), 0, -0.25, 0, Math.PI, 0, 0).userData.keep = true;
    arms.push(arm);
  }
  if (oracle) {
    addMesh(torso, new THREE.TorusGeometry(0.42, 0.03, 4, 14), glowMat(0x9bffd8, 1.4), 0, 0.55, -0.1, 0, 0, 0, false);
    const staff = G(); staff.position.set(0.35, 0, 0.1); torso.add(staff);
    addMesh(staff, new THREE.CylinderGeometry(0.03, 0.03, 1.8, 5), mat(0x3a4a4a), 0, 0, 0);
    addMesh(staff, new THREE.OctahedronGeometry(0.14), glowMat(0x9bffd8, 1.8), 0, 0.95, 0, 0, 0, 0, false);
    root.scale.setScalar(1.35);
  }
  root.userData = { parts: { body, torso, head, arms }, rig: 'hover' };
  return root;
}
export function buildImp() {
  const root = G();
  const body = G(); body.position.y = 0.9; root.add(body);
  const c = 0x8a2a1e;
  addMesh(body, new THREE.IcosahedronGeometry(0.32, 0), mat(c), 0, 0, 0).scale.set(1, 1.2, 0.9);
  const head = G(); head.position.y = 0.45; body.add(head);
  addMesh(head, new THREE.IcosahedronGeometry(0.22, 0), mat(c), 0, 0, 0);
  for (const s of [-1, 1]) { addMesh(head, new THREE.ConeGeometry(0.05, 0.2, 4), mat(0x2a1a1a), 0.13 * s, 0.2, 0, 0, 0, -s * 0.4); addMesh(head, new THREE.BoxGeometry(0.06, 0.04, 0.03), glowMat(0xffe14d, 2), 0.08 * s, 0.03, 0.19, 0, 0, 0, false); }
  const wings = [];
  for (const s of [-1, 1]) {
    const w = G(); w.position.set(0.15 * s, 0.15, -0.2); body.add(w);
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.7 * s, 0.35, -0.1, 0.55 * s, -0.25, -0.1, 0, 0, 0, 0.55 * s, -0.25, -0.1, 0.2 * s, -0.35, 0], 3)); wg.computeVertexNormals();
    addMesh(w, wg, mat(0x4a1a1a, { side: THREE.DoubleSide }), 0, 0, 0);
    wings.push(w);
  }
  addMesh(body, new THREE.IcosahedronGeometry(0.12, 0), glowMat(0xff7a2a, 1.6), 0, 0, 0.26, 0, 0, 0, false);
  const arms = [];
  for (const s of [-1, 1]) { const a = G(); a.position.set(0.3 * s, 0.1, 0); body.add(a); addMesh(a, new THREE.CylinderGeometry(0.05, 0.04, 0.35, 4), mat(c), 0, -0.15, 0); arms.push(a); }
  const tail = G(); tail.position.set(0, -0.3, -0.15); body.add(tail); addMesh(tail, new THREE.ConeGeometry(0.04, 0.5, 4), mat(c), 0, -0.1, -0.2, -2.2, 0, 0);
  root.userData = { parts: { body, head, wings, arms, tail }, rig: 'hover', flap: true };
  return root;
}
export function buildGolemVariant(kind) {
  // magma | colossus | forger — golem de rocha com cores e detalhes próprios
  const root = G();
  const rock = kind === 'magma' ? 0x3a2a2a : kind === 'forger' ? 0x4a4a52 : 0x2a2433;
  const rock2 = kind === 'magma' ? 0x2a1e1e : kind === 'forger' ? 0x34343c : 0x1e1a26;
  const glow = kind === 'colossus' ? 0xb07bff : 0xff6a2a;
  const body = G(); body.position.y = 2.2; root.add(body);
  addMesh(body, new THREE.DodecahedronGeometry(1.25, 0), mat(rock), 0, 0.3, 0).scale.set(1.2, 1, 0.9);
  addMesh(body, new THREE.DodecahedronGeometry(0.8, 0), mat(rock2), 0, -0.6, 0);
  const core = addMesh(body, new THREE.OctahedronGeometry(0.34), glowMat(glow, 1.8), 0, 0.3, 1.05, 0, 0, 0, false);
  for (let i = 0; i < 6; i++) addMesh(body, new THREE.BoxGeometry(0.08, 0.6, 0.08), glowMat(glow, 1.2), Math.sin(i * 1.7) * 0.9, 0.2 + (i % 3) * 0.3, Math.cos(i * 1.7) * 0.75, 0, 0, i * 0.5, false);
  if (kind === 'colossus') for (let i = 0; i < 5; i++) addMesh(body, new THREE.ConeGeometry(0.22, 1.2, 4), mat(0x3a3248), -0.8 + i * 0.4, 1.2 + (i % 2) * 0.3, -0.5, -0.4, 0, (i - 2) * 0.25);
  const head = G(); head.position.set(0, 1.45, 0.25); body.add(head);
  addMesh(head, new THREE.BoxGeometry(0.75, 0.55, 0.65), mat(rock2), 0, 0, 0);
  for (const s of [-1, 1]) addMesh(head, new THREE.BoxGeometry(0.16, 0.08, 0.05), glowMat(glow, 2), 0.18 * s, 0.05, 0.33, 0, 0, 0, false);
  if (kind === 'forger') { addMesh(head, new THREE.ConeGeometry(0.5, 0.35, 6), mat(0x2a2a30), 0, 0.42, 0); addMesh(body, new THREE.BoxGeometry(1.6, 1.0, 0.1), mat(0x5b3a22), 0, -0.2, 1.0); }
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = G(); arm.position.set(1.45 * s, 0.7, 0); body.add(arm);
    addMesh(arm, new THREE.DodecahedronGeometry(0.5, 0), mat(rock), 0, 0, 0);
    addMesh(arm, new THREE.CylinderGeometry(0.32, 0.38, 1.1, 6), mat(rock2), 0, -0.75, 0);
    addMesh(arm, new THREE.DodecahedronGeometry(0.6, 0), mat(rock), 0, -1.5, 0.05);
    arms.push(arm);
  }
  if (kind === 'forger') { // martelo
    const h = G(); h.position.set(0, -1.6, 0.2); arms[0].add(h);
    addMesh(h, new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6), mat(0x3a2a1e), 0, 0, 0.6, Math.PI / 2, 0, 0);
    addMesh(h, new THREE.BoxGeometry(0.9, 0.6, 0.6), mat(0x55555e), 0, 0, 1.4);
    addMesh(h, new THREE.BoxGeometry(0.92, 0.1, 0.62), glowMat(0xff8a3d, 1.6), 0, 0, 1.4, 0, 0, 0, false);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = G(); leg.position.set(0.6 * s, -1.0, 0); body.add(leg);
    addMesh(leg, new THREE.CylinderGeometry(0.42, 0.48, 1.0, 6), mat(rock2), 0, -0.55, 0);
    addMesh(leg, new THREE.BoxGeometry(0.8, 0.3, 1.0), mat(rock), 0, -1.05, 0.1);
    legs.push(leg);
  }
  root.userData = { parts: { body, head, core, arms, legs }, rig: 'golem' };
  return root;
}
export function buildHydra() {
  const root = G();
  const body = G(); body.position.y = 1.2; root.add(body);
  const c = 0x2f6f5a, c2 = 0x4fa88a;
  addMesh(body, new THREE.IcosahedronGeometry(2.2, 1), mat(c), 0, 0, 0).scale.set(1.2, 0.6, 1.1);
  for (let i = 0; i < 8; i++) addMesh(body, new THREE.ConeGeometry(0.25, 0.7, 4), mat(c2), Math.sin(i * 0.8) * 1.6, 0.9, Math.cos(i * 0.8) * 1.3 - 0.4, -0.3, 0, 0);
  const necks = [];
  for (let i = 0; i < 3; i++) {
    const n = G(); n.position.set((i - 1) * 1.1, 0.8, 1.2); n.rotation.z = (i - 1) * -0.25; body.add(n);
    addMesh(n, new THREE.CylinderGeometry(0.32, 0.45, 3.2, 7), mat(c), 0, 1.5, 0);
    const head = G(); head.position.y = 3.1; n.add(head);
    addMesh(head, new THREE.BoxGeometry(0.7, 0.55, 1.1), mat(c), 0, 0, 0.3);
    addMesh(head, new THREE.BoxGeometry(0.6, 0.12, 0.8), mat(0x7a2a3a), 0, -0.25, 0.45);
    for (const s of [-1, 1]) addMesh(head, new THREE.BoxGeometry(0.1, 0.08, 0.05), glowMat(0x9bffd8, 2), 0.24 * s, 0.12, 0.82, 0, 0, 0, false);
    addMesh(head, new THREE.ConeGeometry(0.1, 0.5, 4), mat(c2), 0, 0.4, -0.1, -0.5, 0, 0);
    necks.push(n);
  }
  root.userData = { parts: { body, necks, legs: [] }, rig: 'hydra' };
  return root;
}
export function buildDragon() {
  const root = G();
  const body = G(); body.position.y = 2.3; root.add(body);
  const c = 0x9a1f1f, c2 = 0x5a1414, belly = 0xe0a060;
  addMesh(body, new THREE.IcosahedronGeometry(1.4, 1), mat(c), 0, 0, 0).scale.set(1, 0.85, 1.7);
  addMesh(body, new THREE.IcosahedronGeometry(1.0, 0), mat(belly), 0, -0.55, 0.3).scale.set(1, 0.5, 1.5);
  for (let i = 0; i < 6; i++) addMesh(body, new THREE.ConeGeometry(0.18, 0.6, 4), mat(c2), 0, 1.1, 1.4 - i * 0.55);
  const neck = G(); neck.position.set(0, 0.6, 2.0); neck.rotation.x = -0.7; body.add(neck);
  addMesh(neck, new THREE.CylinderGeometry(0.4, 0.6, 2.0, 7), mat(c), 0, 0.9, 0);
  const head = G(); head.position.y = 1.9; neck.add(head);
  addMesh(head, new THREE.BoxGeometry(0.9, 0.7, 1.5), mat(c), 0, 0, 0.4);
  addMesh(head, new THREE.BoxGeometry(0.75, 0.2, 1.0), mat(c2), 0, -0.4, 0.6);
  for (const s of [-1, 1]) { addMesh(head, new THREE.ConeGeometry(0.12, 0.9, 4), mat(0x2a2020), 0.35 * s, 0.5, -0.3, -1.0, 0, 0); addMesh(head, new THREE.BoxGeometry(0.14, 0.08, 0.05), glowMat(0xffd84a, 2.4), 0.3 * s, 0.15, 1.13, 0, 0, 0, false); }
  addMesh(head, new THREE.BoxGeometry(0.4, 0.12, 0.2), glowMat(0xff6a2a, 1.6), 0, -0.25, 1.15, 0, 0, 0, false);
  const wings = [];
  for (const s of [-1, 1]) {
    const w = G(); w.position.set(0.9 * s, 0.7, 0.5); body.add(w);
    addMesh(w, new THREE.CylinderGeometry(0.1, 0.12, 3.6, 5), mat(c2), 1.8 * s, 0.4, 0, 0, 0, Math.PI / 2 + s * -0.2);
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 3.6 * s, 0.9, 0, 2.6 * s, 0, -2.4, 0, 0, 0, 2.6 * s, 0, -2.4, 0.4 * s, -0.2, -2.2], 3)); wg.computeVertexNormals();
    addMesh(w, wg, mat(0xb83a2a, { side: THREE.DoubleSide }), 0, 0, 0);
    wings.push(w);
  }
  const tail = G(); tail.position.set(0, 0.1, -2.2); body.add(tail);
  addMesh(tail, new THREE.ConeGeometry(0.6, 3.6, 6), mat(c), 0, 0, -1.6, -Math.PI / 2, 0, 0);
  addMesh(tail, new THREE.ConeGeometry(0.35, 0.8, 4), mat(c2), 0, 0, -3.4, -Math.PI / 2, 0, 0);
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

export const CREATURE_BUILDERS = {
  spider: buildSpider, toad: buildToad, salamander: buildSalamander, knight: buildKnight, miner: buildMiner,
  wraith: () => buildWraith(false), oracle: () => buildWraith(true), imp: buildImp, hydra: buildHydra, dragon: buildDragon,
  golem_magma: () => buildGolemVariant('magma'), colossus: () => buildGolemVariant('colossus'), forger: () => buildGolemVariant('forger'),
};
