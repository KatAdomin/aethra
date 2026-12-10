// models8.js — modelos low poly da Atualização 4.5 "Arsenal Lendário" (51 armas novas)
// e as formas novas de projéteis/objetos dos golpes (flechas, cartas, notas, bolhas, bombas...).
// Mesmo referencial de buildWeapon2: cabo na origem, arma apontando para +Y.
// Armas de duas peças (arco + flecha, espada + escudo, garras...) usam userData.off (mão esquerda).
import * as THREE from './lib/three.module.min.js';
import { mat, glowMat, addMesh } from './models.js';

const G = () => new THREE.Group();
const PI = Math.PI;
const metal = (c, gc, k = 0.3) => mat(c, gc ? { emissive: gc, emissiveIntensity: k } : {});

export const GRIP8 = {
  sling: 'one', gauntlets: 'dual', skygauntlets: 'dual', bow: 'dual', longbow: 'dual', sunbow: 'dual', windbow: 'dual',
  quarterstaff: 'pole', lantern: 'one', whip: 'one', sai: 'dual', kusarigama: 'dual', cards: 'one', bell: 'one', umbrella: 'one',
  warpick: 'two', halberd: 'pole', skyhalberd: 'pole', tonfa: 'dual', bombs: 'one', claws: 'dual', jackalclaws: 'dual', censer: 'one',
  crossbow: 'one', chakram: 'dual', starchakram: 'one', harp: 'one', mirror: 'orb', glaive: 'pole', echoglaive: 'pole', hourglass: 'orb',
  swordshield: 'dual', boomerang: 'one', harpoon: 'pole', forgehammer: 'two', wand: 'one', cutlass: 'one', conch: 'one', coraldaggers: 'dual',
  anchor: 'two', narwhal: 'pole', drums: 'dual', deeptrident: 'pole', khopesh: 'dual', scepter: 'staff', ankh: 'staff', miragestaff: 'staff',
  flute: 'one', cometblade: 'one', eclipsescythe: 'pole',
};

// ---------------------------------------------------------------- peças reutilizáveis
function shaft(g, len, c, y0 = 0, r = 0.032) { addMesh(g, new THREE.CylinderGeometry(r, r * 1.1, len, 6), mat(c), 0, y0 + len / 2 - 0.3, 0); }
function grip(g, c = 0x3a2418, y = 0, h = 0.18) { addMesh(g, new THREE.CylinderGeometry(0.034, 0.034, h, 6), mat(c), 0, y, 0); }
function flatBlade(pts, depth, material) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); sh.lineTo(pts[0][0], pts[0][1]);
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); geo.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geo, material);
}
function arcCurve(R, a0, a1, r, c, gc) { // arco (do arco e flecha, chakram, khopesh...)
  const g = new THREE.TorusGeometry(R, r, 5, 18, a1 - a0); g.rotateZ(a0);
  return new THREE.Mesh(g, metal(c, gc, 0.35));
}
// 4.9: puxa a corda do arco até um ponto (mundo) — null solta a corda (volta reta)
const _bp = new THREE.Vector3(), _bd = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
export function bowPull(holder, world) {
  const B = holder?.userData?.bow; if (!B) return;
  if (!world) { if (!B.str.visible) { B.str.visible = true; B.segA.visible = B.segB.visible = false; } return; }
  B.b.updateWorldMatrix(true, false);
  const p = B.b.worldToLocal(_bp.copy(world));
  // só puxa para trás da corda, até o limite do arco
  p.x = Math.max(B.tipA.x, Math.min(B.tipA.x + B.max, p.x)); p.y = Math.max(-B.tipA.y * 0.5, Math.min(B.tipA.y * 0.5, p.y)); p.z = Math.max(-0.15, Math.min(0.15, p.z));
  for (const [seg, tip] of [[B.segA, B.tipA], [B.segB, B.tipB]]) {
    _bd.copy(p).sub(tip); const L = _bd.length();
    seg.position.copy(tip); seg.quaternion.setFromUnitVectors(_up, _bd.multiplyScalar(1 / (L || 1))); seg.scale.set(1, L, 1); seg.visible = true;
  }
  B.str.visible = false;
}
function bowModel(c, gc, size = 1, deco = null) {
  const b = G();
  const arc = arcCurve(0.62 * size, -PI * 0.36, PI * 0.36, 0.028, c, gc); arc.rotation.z = PI; arc.position.x = 0.5 * size; b.add(arc);
  const sx = 0.5 * size - 0.62 * size * Math.cos(PI * 0.36), sy = 0.62 * size * Math.sin(PI * 0.36), smat = new THREE.MeshBasicMaterial({ color: 0xf0ead8 });
  const str = addMesh(b, new THREE.CylinderGeometry(0.004, 0.004, 1.14 * size, 3), smat, sx, 0, 0, 0, 0, 0, false);
  // 4.9: corda em duas metades, usadas quando a mão puxa a flecha (ver bowPull)
  const half = new THREE.CylinderGeometry(0.004, 0.004, 1, 3).translate(0, 0.5, 0);
  const segA = addMesh(b, half, smat, sx, sy, 0, 0, 0, 0, false), segB = addMesh(b, half, smat, sx, -sy, 0, 0, 0, 0, false);
  segA.visible = segB.visible = false;
  grip(b, 0x3a2418, 0, 0.16);
  if (deco === 'leaf') for (const y of [-0.42, 0.42]) addMesh(b, new THREE.ConeGeometry(0.05, 0.16, 4), glowMat(gc, 1.1), -0.06, y * size, 0, 0, 0, y > 0 ? -0.5 : PI + 0.5, false);
  if (deco === 'sun') { addMesh(b, new THREE.TorusGeometry(0.09, 0.02, 4, 12), glowMat(gc, 1.6), -0.04, 0, 0, 0, PI / 2, 0, false); addMesh(b, new THREE.SphereGeometry(0.05, 6, 5), glowMat(0xffffff, 1.4), -0.04, 0, 0, 0, 0, 0, false); }
  if (deco === 'wind') for (const y of [-0.5, 0.5]) addMesh(b, new THREE.TorusGeometry(0.06, 0.012, 4, 10, PI * 1.4), glowMat(gc, 1.4), -0.05, y * size, 0, 0, PI / 2, 0, false);
  b.rotation.y = PI / 2; // o arco fica de lado para o personagem
  const holder = G(); holder.add(b);
  holder.userData.bow = { b, str, segA, segB, tipA: new THREE.Vector3(sx, sy, 0), tipB: new THREE.Vector3(sx, -sy, 0), max: 0.78 * size };
  return holder;
}
function arrowInHand(c = 0xd9c7a0, tip = 0xc0c4cc) {
  const a = G();
  addMesh(a, new THREE.CylinderGeometry(0.01, 0.01, 0.72, 4), mat(c), 0, 0.3, 0);
  addMesh(a, new THREE.ConeGeometry(0.025, 0.08, 4), mat(tip), 0, 0.7, 0);
  for (const r of [0, 2.1, 4.2]) addMesh(a, new THREE.BoxGeometry(0.003, 0.09, 0.04), mat(0xf0f0f0), Math.sin(r) * 0.02, -0.02, Math.cos(r) * 0.02, 0, r, 0, false);
  return a;
}
function fist(c, gc, knuckle = 0x8a8f99) {
  const d = G();
  addMesh(d, new THREE.BoxGeometry(0.17, 0.16, 0.15), mat(c), 0, 0.02, 0);
  addMesh(d, new THREE.BoxGeometry(0.19, 0.05, 0.17), mat(0x3a2a1a), 0, -0.07, 0);
  for (let i = 0; i < 4; i++) addMesh(d, new THREE.BoxGeometry(0.035, 0.05, 0.05), metal(knuckle, gc, 0.4), -0.06 + i * 0.04, 0.11, 0.05);
  return d;
}
function poleTop(g, len, c) { shaft(g, len, c, 0); }

// ---------------------------------------------------------------- armas
export function buildWeapon8(item) {
  const m = item.model, c = item.color, gc = item.glowColor || 0;
  if (!GRIP8[m]) return null;
  const g = G();
  switch (m) {
    case 'sling': {
      grip(g, 0x5a3a22, 0, 0.14);
      addMesh(g, new THREE.CylinderGeometry(0.008, 0.008, 0.55, 3), mat(0x8a6a4a), 0.02, 0.33, 0, 0, 0, 0.08);
      addMesh(g, new THREE.SphereGeometry(0.07, 6, 4), mat(c), 0.05, 0.62, 0);
      addMesh(g, new THREE.IcosahedronGeometry(0.05, 0), mat(0x9a8a7a), 0.05, 0.64, 0.03);
      break;
    }
    case 'gauntlets': case 'skygauntlets': {
      const one = () => { const d = fist(c, gc); if (m === 'skygauntlets') { addMesh(d, new THREE.OctahedronGeometry(0.05), glowMat(gc, 1.8), 0, 0.03, 0.09, 0, 0, 0, false); for (const s of [-1, 1]) addMesh(d, new THREE.ConeGeometry(0.03, 0.14, 4), metal(0xe8f0ff, gc, 0.5), s * 0.1, 0.02, -0.02, 0, 0, s * -1.2); } return d; };
      g.add(one()); g.userData.off = one(); break;
    }
    case 'bow': case 'longbow': case 'sunbow': case 'windbow': {
      g.add(arrowInHand(m === 'sunbow' ? 0xffb347 : 0xd9c7a0, gc || 0xc0c4cc));
      g.userData.off = bowModel(c, gc, m === 'longbow' ? 1.25 : m === 'bow' ? 0.95 : 1.1, m === 'longbow' ? 'leaf' : m === 'sunbow' ? 'sun' : m === 'windbow' ? 'wind' : null);
      break;
    }
    case 'quarterstaff': {
      shaft(g, 2.0, c, -0.35, 0.03);
      for (const y of [-0.62, 0.0, 1.55]) addMesh(g, new THREE.CylinderGeometry(0.038, 0.038, 0.08, 6), mat(0x5a3a22), 0, y, 0);
      for (const y of [-0.64, 1.64]) addMesh(g, new THREE.CylinderGeometry(0.04, 0.04, 0.05, 6), metal(0xc9a64a), 0, y, 0);
      break;
    }
    case 'lantern': {
      grip(g, 0x3a2418, 0, 0.2); addMesh(g, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), mat(0x5a4a3a), 0, 0.33, 0);
      addMesh(g, new THREE.TorusGeometry(0.06, 0.012, 4, 10, PI), mat(0x5a4a3a), 0, 0.6, 0, 0, 0, PI);
      const lamp = G(); lamp.position.set(0, 0.42, 0.12); g.add(lamp);
      addMesh(lamp, new THREE.CylinderGeometry(0.1, 0.12, 0.04, 6), mat(c), 0, 0.12, 0);
      addMesh(lamp, new THREE.CylinderGeometry(0.12, 0.1, 0.04, 6), mat(c), 0, -0.12, 0);
      addMesh(lamp, new THREE.CylinderGeometry(0.095, 0.095, 0.2, 6, 1, true), new THREE.MeshLambertMaterial({ color: 0xfff2c0, emissive: gc, emissiveIntensity: 0.9, transparent: true, opacity: 0.6, side: THREE.DoubleSide }), 0, 0, 0, 0, 0, 0, false);
      for (let i = 0; i < 3; i++) addMesh(lamp, new THREE.SphereGeometry(0.02, 5, 4), glowMat(gc, 2), Math.sin(i * 2.1) * 0.04, -0.03 + i * 0.03, Math.cos(i * 2.1) * 0.04, 0, 0, 0, false);
      g.userData.orb = lamp; break;
    }
    case 'whip': {
      grip(g, 0x2a1a10, 0, 0.24); addMesh(g, new THREE.SphereGeometry(0.04, 6, 4), metal(0xc9a64a), 0, -0.13, 0);
      let x = 0, y = 0.12, ang = 0.15;
      for (let i = 0; i < 12; i++) { const L = 0.11, r = 0.022 - i * 0.0013; const seg = addMesh(g, new THREE.CylinderGeometry(r * 0.85, r, L, 5), metal(c, gc, 0.3), x + Math.sin(ang) * L / 2, y + Math.cos(ang) * L / 2, 0, 0, 0, -ang); seg.castShadow = false; x += Math.sin(ang) * L; y += Math.cos(ang) * L; ang += 0.17; }
      if (gc) addMesh(g, new THREE.OctahedronGeometry(0.035), glowMat(gc, 1.8), x, y, 0, 0, 0, 0, false);
      break;
    }
    case 'sai': {
      const one = () => { const d = G(); grip(d, 0x2a2a34, 0, 0.14); addMesh(d, new THREE.CylinderGeometry(0.022, 0.012, 0.5, 6), metal(c), 0, 0.33, 0); for (const s of [-1, 1]) { addMesh(d, new THREE.CylinderGeometry(0.012, 0.012, 0.1, 5), metal(c), s * 0.05, 0.1, 0, 0, 0, s * PI / 2); addMesh(d, new THREE.CylinderGeometry(0.012, 0.008, 0.14, 5), metal(c), s * 0.1, 0.16, 0, 0, 0, s * -0.3); } return d; };
      g.add(one()); g.userData.off = one(); break;
    }
    case 'kusarigama': {
      grip(g, 0x3a2418, 0.05, 0.36); g.add(flatBlade([[0, 0], [0.38, 0.04], [0.42, -0.02], [0.3, -0.05], [0, -0.04]], 0.015, metal(c, gc, 0.3)).translateY(0.24));
      const off = G(); addMesh(off, new THREE.IcosahedronGeometry(0.07, 0), metal(0x5a5a62, gc, 0.3), 0, 0.02, 0);
      for (let i = 0; i < 5; i++) addMesh(off, new THREE.TorusGeometry(0.022, 0.007, 3, 6), mat(0x8a8f99), 0, 0.1 + i * 0.04, 0, 0, i % 2 ? PI / 2 : 0, 0, false);
      g.userData.off = off; break;
    }
    case 'cards': {
      for (let i = 0; i < 5; i++) { const card = addMesh(g, new THREE.BoxGeometry(0.14, 0.2, 0.004), new THREE.MeshLambertMaterial({ color: i % 2 ? 0xfff6e0 : 0xf0e0ff, emissive: gc, emissiveIntensity: 0.15 }), (i - 2) * 0.035, 0.12 + Math.abs(i - 2) * -0.01, i * 0.004, 0, 0, (2 - i) * 0.25); card.castShadow = false; }
      addMesh(g, new THREE.OctahedronGeometry(0.03), glowMat(gc, 1.6), 0, 0.16, 0.03, 0, 0, 0, false);
      break;
    }
    case 'bell': {
      grip(g, 0x5a3a22, 0, 0.22);
      addMesh(g, new THREE.CylinderGeometry(0.06, 0.18, 0.24, 10, 1, true), new THREE.MeshLambertMaterial({ color: c, emissive: gc, emissiveIntensity: 0.15, side: THREE.DoubleSide }), 0, 0.26, 0);
      addMesh(g, new THREE.SphereGeometry(0.065, 8, 5, 0, PI * 2, 0, PI / 2), mat(c), 0, 0.37, 0);
      addMesh(g, new THREE.SphereGeometry(0.035, 6, 4), metal(0x5a4a3a), 0, 0.16, 0);
      addMesh(g, new THREE.TorusGeometry(0.18, 0.01, 4, 14), glowMat(gc, 1.2), 0, 0.14, 0, PI / 2, 0, 0, false);
      break;
    }
    case 'umbrella': {
      addMesh(g, new THREE.TorusGeometry(0.06, 0.016, 4, 10, PI), mat(0x2a1a10), 0.06, -0.04, 0, 0, 0, PI);
      addMesh(g, new THREE.CylinderGeometry(0.014, 0.014, 1.05, 5), metal(0xc0c4cc), 0, 0.48, 0);
      addMesh(g, new THREE.ConeGeometry(0.075, 0.68, 8, 1, true), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, flatShading: true }), 0, 0.62, 0, PI, 0, 0);
      addMesh(g, new THREE.ConeGeometry(0.012, 0.12, 5), metal(0xc9a64a), 0, 1.04, 0);
      break;
    }
    case 'warpick': {
      shaft(g, 1.2, 0x4a3424, -0.1); grip(g, 0x2a1a10, -0.05, 0.3);
      addMesh(g, new THREE.BoxGeometry(0.1, 0.12, 0.1), metal(c), 0, 0.82, 0);
      addMesh(g, new THREE.ConeGeometry(0.05, 0.42, 4), metal(c), 0.25, 0.8, 0, 0, 0, -PI / 2 - 0.15);
      addMesh(g, new THREE.BoxGeometry(0.14, 0.1, 0.1), metal(c), -0.12, 0.82, 0);
      break;
    }
    case 'halberd': case 'skyhalberd': {
      poleTop(g, 2.1, m === 'skyhalberd' ? 0xd9d0b0 : 0x4a2a1a);
      const bm = metal(c, gc, 0.45);
      g.add(flatBlade([[0, 0], [0.34, 0.06], [0.36, 0.3], [0.04, 0.42], [0, 0.4]], 0.02, bm).translateY(1.35));
      addMesh(g, new THREE.ConeGeometry(0.05, 0.36, 4), bm, 0, 1.95, 0);
      addMesh(g, new THREE.ConeGeometry(0.03, 0.18, 4), bm, -0.1, 1.55, 0, 0, 0, PI / 2);
      if (m === 'skyhalberd') for (const s of [-1, 1]) addMesh(g, new THREE.ConeGeometry(0.04, 0.3, 3), glowMat(gc, 1.3), s * 0.12, 1.25, 0, 0, 0, s * -0.9, false);
      else addMesh(g, new THREE.OctahedronGeometry(0.05), glowMat(gc, 1.6), 0.14, 1.55, 0.02, 0, 0, 0, false);
      break;
    }
    case 'tonfa': {
      const one = () => { const d = G(); grip(d, 0x2a1a10, 0, 0.14); addMesh(d, new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6), metal(c), 0, 0.12, -0.06, PI / 2, 0, 0); addMesh(d, new THREE.CylinderGeometry(0.046, 0.046, 0.05, 6), metal(0x8a8f99), 0, 0.12, 0.24, PI / 2, 0, 0); return d; };
      g.add(one()); g.userData.off = one(); break;
    }
    case 'bombs': {
      addMesh(g, new THREE.SphereGeometry(0.12, 8, 6), mat(c), 0, 0.12, 0);
      addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6), metal(0x8a8f99), 0, 0.25, 0);
      addMesh(g, new THREE.CylinderGeometry(0.007, 0.007, 0.1, 3), mat(0xd9c7a0), 0.01, 0.31, 0, 0, 0, -0.4);
      addMesh(g, new THREE.SphereGeometry(0.025, 5, 4), glowMat(gc || 0xff6a2a, 2), 0.035, 0.36, 0, 0, 0, 0, false);
      g.userData.flame = true; break;
    }
    case 'claws': case 'jackalclaws': {
      const one = () => { const d = fist(c, gc, 0x3a3028); for (let i = 0; i < 3; i++) addMesh(d, new THREE.ConeGeometry(0.018, 0.34, 4), metal(m === 'claws' ? 0xffd36b : 0xe8d8a0, gc, 0.6), -0.05 + i * 0.05, 0.27, 0.06, 0.12, 0, 0); if (m === 'jackalclaws') addMesh(d, new THREE.ConeGeometry(0.04, 0.12, 3), metal(0xffd36b), 0, 0.1, -0.08, -0.5, 0, 0); return d; };
      g.add(one()); g.userData.off = one(); break;
    }
    case 'censer': {
      grip(g, 0x3a2418, 0, 0.2);
      for (let i = 0; i < 6; i++) addMesh(g, new THREE.TorusGeometry(0.022, 0.006, 3, 6), metal(0xc9a64a), 0, 0.12 + i * 0.045, 0, 0, i % 2 ? PI / 2 : 0, 0, false);
      const ball = G(); ball.position.y = 0.48; g.add(ball);
      addMesh(ball, new THREE.SphereGeometry(0.1, 8, 6), metal(c, gc, 0.2));
      addMesh(ball, new THREE.TorusGeometry(0.1, 0.012, 4, 12), metal(0xc9a64a), 0, 0, 0, PI / 2, 0, 0);
      addMesh(ball, new THREE.ConeGeometry(0.04, 0.08, 6), metal(0xc9a64a), 0, 0.12, 0);
      addMesh(ball, new THREE.SphereGeometry(0.05, 6, 4), glowMat(gc, 1.8), 0, -0.02, 0, 0, 0, 0, false);
      g.userData.flame = true; break;
    }
    case 'crossbow': {
      addMesh(g, new THREE.BoxGeometry(0.06, 0.62, 0.07), mat(0x4a3424), 0, 0.18, 0);
      // 4.9: braços do arco deitados no plano da coronha (antes ficavam de pé, como um arco-íris), corda presa nas pontas
      const limb = arcCurve(0.32, -PI * 0.3, PI * 0.3, 0.024, c, gc); limb.rotation.z = PI / 2; limb.position.y = 0.06; g.add(limb);
      addMesh(g, new THREE.BoxGeometry(0.52, 0.004, 0.004), new THREE.MeshBasicMaterial({ color: 0xf0ead8 }), 0, 0.06 + 0.32 * Math.cos(PI * 0.3), 0.0, 0, 0, 0, false);
      addMesh(g, new THREE.CylinderGeometry(0.012, 0.012, 0.36, 4), mat(0xc0c4cc), 0, 0.36, 0.04);
      addMesh(g, new THREE.TorusGeometry(0.05, 0.012, 4, 8), metal(0x8a8f99), 0, 0.02, -0.05, 0, PI / 2, 0);
      break;
    }
    case 'chakram': case 'starchakram': {
      const one = () => { const d = G(); addMesh(d, new THREE.TorusGeometry(0.2, 0.025, 4, 20), metal(c, gc, 0.6), 0, 0.2, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; addMesh(d, new THREE.ConeGeometry(0.025, 0.08, 3), metal(m === 'starchakram' ? 0xffffff : c, gc, 0.8), Math.sin(a) * 0.24, 0.2 + Math.cos(a) * 0.24, 0, 0, 0, -a, false); } if (m === 'starchakram') addMesh(d, new THREE.OctahedronGeometry(0.05), glowMat(gc, 2), 0, 0.2, 0, 0, 0, 0, false); return d; };
      g.add(one()); if (m === 'chakram') g.userData.off = one(); break;
    }
    case 'harp': {
      grip(g, 0x5a3a22, 0, 0.16);
      const fr = arcCurve(0.28, 0, PI * 1.1, 0.025, c, gc); fr.position.set(0.0, 0.36, 0); g.add(fr);
      addMesh(g, new THREE.CylinderGeometry(0.02, 0.02, 0.62, 5), mat(c), -0.24, 0.32, 0, 0, 0, 0.15);
      for (let i = 0; i < 6; i++) addMesh(g, new THREE.CylinderGeometry(0.003, 0.003, 0.28 + i * 0.04, 3), glowMat(gc || 0xffffff, 1.2), -0.15 + i * 0.06, 0.32 + i * 0.015, 0, 0, 0, 0, false);
      break;
    }
    case 'mirror': {
      const fl = G(); fl.position.y = 0.32; g.add(fl);
      addMesh(fl, new THREE.TorusGeometry(0.16, 0.025, 5, 18), metal(0xc9a64a), 0, 0, 0);
      addMesh(fl, new THREE.CircleGeometry(0.15, 18), new THREE.MeshLambertMaterial({ color: 0xe8f4ff, emissive: gc, emissiveIntensity: 0.7, side: THREE.DoubleSide }), 0, 0, 0, 0, 0, 0, false);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; addMesh(fl, new THREE.ConeGeometry(0.02, 0.07, 3), metal(0xc9a64a), Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0, 0, 0, -a, false); }
      g.userData.float = fl; break;
    }
    case 'glaive': case 'echoglaive': {
      shaft(g, 1.8, m === 'echoglaive' ? 0xe8e0ff : 0x2a2a3a, -0.25);
      const bm = metal(c, gc, 0.6);
      for (const s of [1, -1]) { const b = flatBlade([[-0.07, 0], [0.07, 0], [0.12, 0.25], [0, 0.55], [-0.1, 0.22]], 0.02, bm); b.position.y = s > 0 ? 1.25 : -0.45; if (s < 0) b.rotation.z = PI; g.add(b); }
      if (m === 'echoglaive') for (const y of [1.0, -0.2]) addMesh(g, new THREE.TorusGeometry(0.09, 0.012, 4, 12), glowMat(gc, 1.6), 0, y, 0, PI / 2, 0, 0, false);
      else addMesh(g, new THREE.OctahedronGeometry(0.06), glowMat(gc, 1.6), 0, 1.25, 0.02, 0, 0, 0, false);
      break;
    }
    case 'hourglass': {
      const fl = G(); fl.position.y = 0.34; g.add(fl);
      for (const y of [-0.16, 0.16]) addMesh(fl, new THREE.CylinderGeometry(0.12, 0.12, 0.03, 8), metal(0xc9a64a), 0, y, 0);
      for (const s of [-1, 1]) addMesh(fl, new THREE.ConeGeometry(0.1, 0.14, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide }), 0, s * 0.075, 0, s > 0 ? PI : 0, 0, 0, false);
      addMesh(fl, new THREE.ConeGeometry(0.07, 0.07, 8), glowMat(gc, 1.4), 0, -0.11, 0, 0, 0, 0, false);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; addMesh(fl, new THREE.CylinderGeometry(0.01, 0.01, 0.32, 4), metal(0xc9a64a), Math.sin(a) * 0.11, 0, Math.cos(a) * 0.11); }
      g.userData.float = fl; break;
    }
    case 'swordshield': {
      grip(g, 0x3a2418, 0, 0.18); addMesh(g, new THREE.BoxGeometry(0.28, 0.04, 0.06), metal(0xc9a64a), 0, 0.1, 0);
      g.add(flatBlade([[-0.045, 0], [0.045, 0], [0.04, 0.68], [0, 0.78], [-0.04, 0.68]], 0.02, metal(c, 0xffffff, 0.1)).translateY(0.12));
      const sh = G(); sh.position.set(0, 0.05, 0.06);
      const plate = flatBlade([[-0.24, 0.28], [0.24, 0.28], [0.22, -0.08], [0, -0.34], [-0.22, -0.08]], 0.05, mat(0x2a3a7a)); sh.add(plate);
      addMesh(sh, new THREE.TorusGeometry(0.15, 0.02, 4, 14), metal(0xc9a64a), 0, 0.02, 0.03);
      addMesh(sh, new THREE.ConeGeometry(0.05, 0.08, 6), metal(0xffd36b), 0, 0.02, 0.05, PI / 2, 0, 0);
      const off = G(); sh.rotation.x = -PI / 2; off.add(sh); g.userData.off = off; break;
    }
    case 'boomerang': {
      const bm = mat(c); for (const s of [-1, 1]) { const arm = addMesh(g, new THREE.BoxGeometry(0.07, 0.4, 0.025), bm, s * 0.1, 0.2, 0, 0, 0, s * -0.55); arm.castShadow = false; }
      addMesh(g, new THREE.BoxGeometry(0.03, 0.06, 0.03), mat(0xd9c7a0), 0, 0.03, 0.015);
      for (const s of [-1, 1]) addMesh(g, new THREE.BoxGeometry(0.075, 0.04, 0.03), mat(0xbff7e0), s * 0.18, 0.32, 0, 0, 0, s * -0.55, false);
      break;
    }
    case 'harpoon': {
      shaft(g, 2.0, 0x6a5a4a, -0.3, 0.028);
      addMesh(g, new THREE.ConeGeometry(0.05, 0.3, 4), metal(c, gc, 0.3), 0, 1.84, 0);
      for (const s of [-1, 1]) addMesh(g, new THREE.ConeGeometry(0.025, 0.16, 3), metal(c), s * 0.05, 1.68, 0, 0, 0, s * 2.6);
      for (let i = 0; i < 5; i++) addMesh(g, new THREE.TorusGeometry(0.035, 0.007, 3, 6), mat(0xd9c7a0), 0, -0.2 + i * 0.05, 0, PI / 2, 0, 0, false);
      break;
    }
    case 'forgehammer': {
      shaft(g, 1.25, 0x3a2a1a, -0.15, 0.036);
      addMesh(g, new THREE.BoxGeometry(0.42, 0.2, 0.2), metal(c), 0, 0.92, 0);
      addMesh(g, new THREE.BoxGeometry(0.06, 0.24, 0.24), metal(0x3a3a42), 0.2, 0.92, 0);
      addMesh(g, new THREE.BoxGeometry(0.06, 0.24, 0.24), metal(0x3a3a42), -0.2, 0.92, 0);
      addMesh(g, new THREE.BoxGeometry(0.3, 0.04, 0.21), glowMat(gc, 1.4), 0, 0.92, 0, 0, 0, 0, false);
      g.userData.flame = true; break;
    }
    case 'wand': {
      addMesh(g, new THREE.CylinderGeometry(0.015, 0.022, 0.5, 6), mat(c), 0, 0.15, 0);
      const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.035 : 0.085, a = (i / 10) * PI * 2; i ? star.lineTo(Math.sin(a) * r, Math.cos(a) * r) : star.moveTo(Math.sin(a) * r, Math.cos(a) * r); }
      const sg = new THREE.ExtrudeGeometry(star, { depth: 0.02, bevelEnabled: false }); sg.translate(0, 0, -0.01);
      addMesh(g, sg, glowMat(gc || 0xffe68a, 1.6), 0, 0.46, 0, 0, 0, 0, false);
      for (const s of [-1, 1]) addMesh(g, new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshLambertMaterial({ color: 0xffd6f6, transparent: true, opacity: 0.55, emissive: gc, emissiveIntensity: 0.4 }), s * 0.07, 0.34, 0, 0, 0, 0, false).scale.set(0.5, 1, 0.2);
      break;
    }
    case 'cutlass': {
      grip(g, 0x3a2418, 0, 0.16);
      addMesh(g, new THREE.TorusGeometry(0.08, 0.012, 4, 10, PI), metal(0xc9a64a), 0.02, 0.05, 0, 0, 0, -PI / 2);
      g.add(flatBlade([[-0.03, 0], [0.04, 0], [0.09, 0.4], [0.06, 0.66], [0.0, 0.72], [-0.02, 0.4]], 0.018, metal(c, 0xffffff, 0.08)).translateY(0.09));
      break;
    }
    case 'conch': {
      grip(g, 0xe8d0b0, 0, 0.1);
      const sh = addMesh(g, new THREE.ConeGeometry(0.11, 0.38, 7), new THREE.MeshLambertMaterial({ color: c, flatShading: true }), 0, 0.24, 0); sh.rotation.z = 0.25;
      for (let i = 0; i < 4; i++) addMesh(g, new THREE.TorusGeometry(0.09 - i * 0.018, 0.012, 4, 10), mat(0xffe0e8), -0.02 + i * 0.015, 0.12 + i * 0.07, 0, PI / 2, 0, 0.25, false);
      addMesh(g, new THREE.SphereGeometry(0.03, 6, 4), glowMat(gc, 1.6), 0.04, 0.42, 0, 0, 0, 0, false);
      break;
    }
    case 'coraldaggers': {
      const one = () => { const d = G(); grip(d, 0x2a3a4a, 0, 0.14); const b = flatBlade([[-0.035, 0], [0.035, 0], [0.05, 0.2], [0, 0.42], [-0.04, 0.22]], 0.025, mat(c)); b.position.y = 0.08; d.add(b); for (const [x, y] of [[0.05, 0.22], [-0.05, 0.3]]) addMesh(d, new THREE.ConeGeometry(0.018, 0.08, 4), mat(0xffb8a0), x, y, 0, 0, 0, x > 0 ? -0.9 : 0.9, false); return d; };
      g.add(one()); g.userData.off = one(); break;
    }
    case 'anchor': {
      grip(g, 0x3a2418, 0, 0.2);
      for (let i = 0; i < 7; i++) addMesh(g, new THREE.TorusGeometry(0.035, 0.009, 3, 6), mat(0x8a8f99), 0, 0.13 + i * 0.06, 0, 0, i % 2 ? PI / 2 : 0, 0, false);
      const an = G(); an.position.y = 0.6; g.add(an);
      addMesh(an, new THREE.TorusGeometry(0.06, 0.018, 4, 10), metal(c, gc, 0.2), 0, 0.05, 0);
      addMesh(an, new THREE.CylinderGeometry(0.035, 0.035, 0.6, 6), metal(c, gc, 0.2), 0, 0.38, 0);
      addMesh(an, new THREE.BoxGeometry(0.34, 0.04, 0.04), metal(c, gc, 0.2), 0, 0.15, 0);
      addMesh(an, new THREE.TorusGeometry(0.24, 0.035, 4, 14, PI), metal(c, gc, 0.2), 0, 0.68, 0, 0, 0, PI);
      for (const s of [-1, 1]) addMesh(an, new THREE.ConeGeometry(0.06, 0.12, 4), metal(c, gc, 0.2), s * 0.24, 0.72, 0, 0, 0, s * 0.4);
      g.userData.orb = null; break;
    }
    case 'narwhal': {
      shaft(g, 1.4, 0x2a3a4a, -0.3);
      const horn = new THREE.ConeGeometry(0.07, 1.0, 8, 6); const pos = horn.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), a = y * 9, x = pos.getX(i), z = pos.getZ(i); pos.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)); } horn.computeVertexNormals();
      addMesh(g, horn, new THREE.MeshLambertMaterial({ color: c, emissive: gc, emissiveIntensity: 0.25, flatShading: true }), 0, 1.6, 0);
      addMesh(g, new THREE.CylinderGeometry(0.09, 0.07, 0.08, 8), metal(0xc9a64a), 0, 1.1, 0);
      break;
    }
    case 'drums': {
      const stick = () => { const d = G(); addMesh(d, new THREE.CylinderGeometry(0.014, 0.018, 0.42, 5), mat(0xd9c7a0), 0, 0.15, 0); addMesh(d, new THREE.SphereGeometry(0.035, 6, 4), mat(c), 0, 0.37, 0); return d; };
      g.add(stick());
      const off = G(); addMesh(off, new THREE.CylinderGeometry(0.2, 0.2, 0.12, 12), mat(c), 0, 0.1, 0.12, PI / 2, 0, 0);
      addMesh(off, new THREE.CylinderGeometry(0.205, 0.205, 0.012, 12), new THREE.MeshLambertMaterial({ color: 0xf0e0c0, emissive: gc, emissiveIntensity: 0.3 }), 0, 0.1, 0.185, PI / 2, 0, 0);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; addMesh(off, new THREE.CylinderGeometry(0.006, 0.006, 0.13, 3), mat(0xc9a64a), Math.sin(a) * 0.2, 0.1 + Math.cos(a) * 0.2, 0.12, PI / 2, 0, 0, false); }
      off.add(stick()); g.userData.off = off; break;
    }
    case 'deeptrident': {
      shaft(g, 2.0, 0x1a3a4a, -0.3);
      addMesh(g, new THREE.BoxGeometry(0.46, 0.05, 0.05), metal(0x5ad8c8, gc, 0.4), 0, 1.5, 0);
      for (const x of [-0.21, 0, 0.21]) { addMesh(g, new THREE.CylinderGeometry(0.02, 0.026, x ? 0.36 : 0.48, 5), metal(c, gc, 0.4), x, x ? 1.68 : 1.74, 0); addMesh(g, new THREE.ConeGeometry(0.05, 0.16, 4), metal(c, gc, 0.6), x, x ? 1.92 : 2.04, 0); }
      for (let i = 0; i < 3; i++) addMesh(g, new THREE.TorusGeometry(0.06, 0.01, 4, 10), glowMat(gc, 1.3), 0, 1.25 - i * 0.1, 0, PI / 2, 0, 0, false);
      break;
    }
    case 'khopesh': {
      const one = () => { const d = G(); grip(d, 0x3a2418, 0, 0.16); addMesh(d, new THREE.CylinderGeometry(0.02, 0.02, 0.24, 5), metal(c), 0, 0.2, 0); const hook = arcCurve(0.17, 0, PI * 1.15, 0.026, c, gc); hook.position.set(0.17, 0.32, 0); hook.rotation.z = PI * 0.0; d.add(hook); return d; };
      g.add(one()); g.userData.off = one(); break;
    }
    case 'scepter': {
      shaft(g, 1.6, 0x2a2018, -0.3, 0.03);
      for (const y of [1.0, 0.1]) addMesh(g, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 6), metal(0xc9a64a), 0, y, 0);
      const sc = G(); sc.position.y = 1.4; g.add(sc);
      addMesh(sc, new THREE.SphereGeometry(0.12, 8, 6), metal(c, gc, 0.5), 0, 0, 0).scale.set(1, 0.7, 1.3);
      for (const s of [-1, 1]) addMesh(sc, new THREE.BoxGeometry(0.26, 0.015, 0.14), new THREE.MeshLambertMaterial({ color: 0x5ae8c8, transparent: true, opacity: 0.6, emissive: gc, emissiveIntensity: 0.6, side: THREE.DoubleSide }), s * 0.18, 0.04, -0.02, 0, 0, s * 0.3, false);
      addMesh(sc, new THREE.SphereGeometry(0.05, 6, 4), glowMat(0xff7a2a, 1.6), 0, 0.1, 0, 0, 0, 0, false);
      break;
    }
    case 'ankh': {
      shaft(g, 1.3, 0x5a4a2a, -0.3, 0.03);
      const am = metal(c, gc, 0.5);
      addMesh(g, new THREE.BoxGeometry(0.06, 0.34, 0.06), am, 0, 1.12, 0);
      addMesh(g, new THREE.BoxGeometry(0.36, 0.06, 0.06), am, 0, 1.3, 0);
      addMesh(g, new THREE.TorusGeometry(0.11, 0.032, 5, 14), am, 0, 1.44, 0).scale.set(1, 1.3, 1);
      addMesh(g, new THREE.SphereGeometry(0.05, 6, 4), glowMat(gc, 2), 0, 1.3, 0.03, 0, 0, 0, false);
      break;
    }
    case 'miragestaff': {
      shaft(g, 1.7, 0xd9c7a0, -0.3, 0.028);
      const fl = G(); fl.position.y = 1.55; g.add(fl);
      for (let i = 0; i < 3; i++) addMesh(fl, new THREE.TorusGeometry(0.14 + i * 0.03, 0.01, 4, 16), new THREE.MeshBasicMaterial({ color: gc, transparent: true, opacity: 0.55 - i * 0.12 }), 0, 0, 0, i * 0.9, i * 0.5, 0, false);
      addMesh(fl, new THREE.OctahedronGeometry(0.08), glowMat(gc, 1.8), 0, 0, 0, 0, 0, 0, false);
      g.userData.orb = fl; break;
    }
    case 'flute': {
      addMesh(g, new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), mat(c), 0, 0.2, 0);
      for (let i = 0; i < 5; i++) addMesh(g, new THREE.CylinderGeometry(0.008, 0.008, 0.01, 5), mat(0x2a1a10), 0, 0.05 + i * 0.08, 0.02, PI / 2, 0, 0, false);
      for (const y of [-0.1, 0.5]) addMesh(g, new THREE.CylinderGeometry(0.026, 0.026, 0.03, 8), metal(0xc9a64a), 0, y, 0);
      addMesh(g, new THREE.ConeGeometry(0.03, 0.1, 4), glowMat(gc, 1.4), 0.04, 0.48, 0, 0, 0, -0.8, false);
      break;
    }
    case 'cometblade': {
      grip(g, 0x2a2a4a, 0, 0.18); addMesh(g, new THREE.OctahedronGeometry(0.07), glowMat(gc, 1.8), 0, 0.1, 0, 0, 0, 0, false);
      g.add(flatBlade([[-0.05, 0], [0.05, 0], [0.06, 0.55], [0, 0.95], [-0.06, 0.55]], 0.02, new THREE.MeshLambertMaterial({ color: c, emissive: gc, emissiveIntensity: 0.55, flatShading: true })).translateY(0.12));
      for (let i = 0; i < 4; i++) addMesh(g, new THREE.OctahedronGeometry(0.025), glowMat(0xffffff, 2), (i % 2 ? 1 : -1) * 0.1, 0.35 + i * 0.18, 0, 0, 0, 0, false);
      break;
    }
    case 'eclipsescythe': {
      shaft(g, 1.95, 0x1a1428, -0.3);
      const blade = arcCurve(0.5, PI * 0.05, PI * 0.75, 0.04, c, gc); blade.position.set(-0.32, 1.32, 0); g.add(blade);
      addMesh(g, new THREE.TorusGeometry(0.12, 0.02, 4, 16), glowMat(gc, 1.6), 0, 1.68, 0, 0, 0, 0, false);
      addMesh(g, new THREE.CircleGeometry(0.1, 14), new THREE.MeshBasicMaterial({ color: 0x050208, side: THREE.DoubleSide }), 0, 1.68, 0, 0, 0, 0, false);
      break;
    }
    default: return null;
  }
  return g;
}

// ---------------------------------------------------------------- projéteis e objetos dos golpes
// Devolve um Object3D cujo +Z é a frente (os orientados olham para a velocidade), ou null.
export function projMesh8(shape, col, size = 1) {
  const h = G();
  switch (shape) {
    case 'arrow': case 'bolt': {
      const L = (shape === 'bolt' ? 0.55 : 0.8) * size;
      addMesh(h, new THREE.CylinderGeometry(0.018 * size, 0.018 * size, L, 4).rotateX(PI / 2), mat(shape === 'bolt' ? 0x4a3a2a : 0xd9c7a0), 0, 0, 0, 0, 0, 0, false);
      addMesh(h, new THREE.ConeGeometry(0.045 * size, 0.14 * size, 4).rotateX(PI / 2), glowMat(col, 1.5), 0, 0, L / 2 + 0.05, 0, 0, 0, false);
      for (const r of [0, 2.1, 4.2]) addMesh(h, new THREE.BoxGeometry(0.005, 0.07 * size, 0.12 * size), glowMat(col, 0.8), Math.sin(r) * 0.025, Math.cos(r) * 0.025, -L / 2 + 0.05, 0, 0, r, false);
      return h;
    }
    case 'harpoon': {
      addMesh(h, new THREE.CylinderGeometry(0.03 * size, 0.03 * size, 1.4 * size, 5).rotateX(PI / 2), mat(0x6a5a4a), 0, 0, 0, 0, 0, 0, false);
      addMesh(h, new THREE.ConeGeometry(0.07 * size, 0.3 * size, 4).rotateX(PI / 2), glowMat(col, 1.2), 0, 0, 0.8 * size, 0, 0, 0, false);
      for (const s of [-1, 1]) addMesh(h, new THREE.ConeGeometry(0.03 * size, 0.18 * size, 3).rotateX(-PI / 2), glowMat(col, 1), s * 0.06 * size, 0, 0.6 * size, 0, s * 0.5, 0, false);
      return h;
    }
    case 'rock': { addMesh(h, new THREE.IcosahedronGeometry(0.14 * size, 0), mat(col), 0, 0, 0, 0, 0, 0, false); return h; }
    case 'card': { addMesh(h, new THREE.BoxGeometry(0.24 * size, 0.01, 0.34 * size), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), 0, 0, 0, 0, 0, 0, false); addMesh(h, new THREE.BoxGeometry(0.16 * size, 0.012, 0.24 * size), glowMat(col, 1.4), 0, 0, 0, 0, 0, 0, false); h.userData.spinY = 18; return h; }
    case 'note': {
      addMesh(h, new THREE.SphereGeometry(0.11 * size, 7, 5), glowMat(col, 1.6), 0, 0, 0, 0, 0, 0, false).scale.set(1.2, 0.85, 0.6);
      addMesh(h, new THREE.CylinderGeometry(0.018 * size, 0.018 * size, 0.38 * size, 4), glowMat(col, 1.4), 0.11 * size, 0.18 * size, 0, 0, 0, 0, false);
      addMesh(h, new THREE.BoxGeometry(0.16 * size, 0.05 * size, 0.02), glowMat(col, 1.4), 0.18 * size, 0.35 * size, 0, 0, 0, -0.4, false);
      h.userData.bob = 1; return h;
    }
    case 'wisp': { addMesh(h, new THREE.SphereGeometry(0.1 * size, 6, 5), glowMat(col, 2.2), 0, 0, 0, 0, 0, 0, false); addMesh(h, new THREE.SphereGeometry(0.2 * size, 8, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, 0, 0, 0, false); h.userData.bob = 1; return h; }
    case 'bubble': { addMesh(h, new THREE.SphereGeometry(0.22 * size, 12, 8), new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: 0.45, emissive: col, emissiveIntensity: 0.35, depthWrite: false }), 0, 0, 0, 0, 0, 0, false); addMesh(h, new THREE.SphereGeometry(0.05 * size, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.08 * size, 0.1 * size, 0.12 * size, 0, 0, 0, false); h.userData.bob = 1; return h; }
    case 'bomb': { addMesh(h, new THREE.SphereGeometry(0.17 * size, 8, 6), mat(0x2a2a30), 0, 0, 0, 0, 0, 0, false); addMesh(h, new THREE.SphereGeometry(0.05, 5, 4), glowMat(col, 2.2), 0, 0.2 * size, 0, 0, 0, 0, false); h.userData.fuse = 1; return h; }
    case 'petal': { addMesh(h, new THREE.SphereGeometry(0.1 * size, 6, 4), glowMat(col, 1.6), 0, 0, 0, 0, 0, 0, false).scale.set(0.5, 0.15, 1.2); return h; }
    case 'star': {
      const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.09 : 0.22) * size, a = (i / 10) * PI * 2; i ? st.lineTo(Math.sin(a) * r, Math.cos(a) * r) : st.moveTo(Math.sin(a) * r, Math.cos(a) * r); }
      const g = new THREE.ExtrudeGeometry(st, { depth: 0.05, bevelEnabled: false }); g.translate(0, 0, -0.025);
      addMesh(h, g, glowMat(col, 2), 0, 0, 0, 0, 0, 0, false); h.userData.spinZ = 8; return h;
    }
    case 'scarab': {
      addMesh(h, new THREE.SphereGeometry(0.14 * size, 7, 5), mat(0x1a3a34, { emissive: col, emissiveIntensity: 0.5 }), 0, 0, 0, 0, 0, 0, false).scale.set(0.8, 0.5, 1.1);
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) addMesh(h, new THREE.BoxGeometry(0.12 * size, 0.015, 0.015), mat(0x0a1a14), s * 0.1 * size, -0.03, (k - 1) * 0.08 * size, 0, 0, s * 0.4, false);
      addMesh(h, new THREE.SphereGeometry(0.05, 5, 4), glowMat(0xffd36b, 1.6), 0, 0.02, 0.14 * size, 0, 0, 0, false);
      return h;
    }
    case 'sand': { for (let i = 0; i < 7; i++) addMesh(h, new THREE.OctahedronGeometry(0.06 * size), glowMat(col, 1.4), (Math.random() - 0.5) * 0.3 * size, (Math.random() - 0.5) * 0.3 * size, (Math.random() - 0.5) * 0.3 * size, 0, 0, 0, false); h.userData.spinZ = 5; return h; }
    case 'chakram': {
      addMesh(h, new THREE.TorusGeometry(0.28 * size, 0.035 * size, 4, 18), glowMat(col, 1.6), 0, 0, 0, PI / 2, 0, 0, false);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; addMesh(h, new THREE.ConeGeometry(0.03 * size, 0.1 * size, 3), glowMat(0xffffff, 1.4), Math.sin(a) * 0.33 * size, 0, Math.cos(a) * 0.33 * size, PI / 2, 0, -a, false); }
      h.userData.spinY = 22; return h;
    }
    case 'mirror': { addMesh(h, new THREE.CircleGeometry(0.22 * size, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), 0, 0, 0, 0, 0, 0, false); addMesh(h, new THREE.TorusGeometry(0.22 * size, 0.03, 4, 14), glowMat(col, 1.8), 0, 0, 0, 0, 0, 0, false); h.userData.spinZ = 6; return h; }
    case 'ghost': { addMesh(h, new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.2 * size, 0.6 * size, 3, 8) : new THREE.CylinderGeometry(0.2, 0.2, 0.9, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, PI / 2, 0, 0, false); addMesh(h, new THREE.ConeGeometry(0.06, 0.6 * size, 4).rotateX(PI / 2), glowMat(0xffffff, 1.6), 0.2, 0, 0.3, 0, 0, 0, false); return h; }
    case 'weight': { addMesh(h, new THREE.IcosahedronGeometry(0.16 * size, 0), mat(0x5a5a62, { emissive: col, emissiveIntensity: 0.3 }), 0, 0, 0, 0, 0, 0, false); return h; }
    case 'boomerang': { for (const s of [-1, 1]) addMesh(h, new THREE.BoxGeometry(0.1 * size, 0.03, 0.5 * size), mat(0x9a6a3a, { emissive: col, emissiveIntensity: 0.3 }), s * 0.13 * size, 0, 0.1 * size, 0, s * 0.6, 0, false); return h; }
    case 'anchor': {
      const am = mat(0x4a5058, { emissive: col, emissiveIntensity: 0.3 });
      addMesh(h, new THREE.CylinderGeometry(0.06 * size, 0.06 * size, 0.9 * size, 6), am, 0, 0, 0, 0, 0, 0, false);
      addMesh(h, new THREE.TorusGeometry(0.36 * size, 0.06 * size, 4, 12, PI), am, 0, -0.35 * size, 0, 0, 0, PI, false);
      addMesh(h, new THREE.BoxGeometry(0.5 * size, 0.07 * size, 0.07 * size), am, 0, 0.3 * size, 0, 0, 0, 0, false);
      return h;
    }
    case 'anvil': {
      const am = mat(0x3a3a42, { emissive: col, emissiveIntensity: 0.25 });
      addMesh(h, new THREE.BoxGeometry(0.9, 0.3, 0.5), am, 0, 0.35, 0, 0, 0, 0, false);
      addMesh(h, new THREE.BoxGeometry(0.4, 0.3, 0.35), am, 0, 0.05, 0, 0, 0, 0, false);
      addMesh(h, new THREE.BoxGeometry(0.7, 0.18, 0.45), am, 0, -0.18, 0, 0, 0, 0, false);
      addMesh(h, new THREE.ConeGeometry(0.15, 0.4, 4), am, 0.6, 0.38, 0, 0, 0, -PI / 2, false);
      return h;
    }
    case 'lightspear': {
      addMesh(h, new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), glowMat(col, 2.2), 0, 0, 0, 0, 0, 0, false);
      addMesh(h, new THREE.ConeGeometry(0.2, 0.7, 4), glowMat(0xffffff, 2.2), 0, -1.6, 0, PI, 0, 0, false);
      return h;
    }
  }
  return null;
}
