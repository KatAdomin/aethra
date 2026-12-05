// models6.js — modelos low poly da Atualização 4.1: Armas Elementais e Pincel dos Sonhos.
// Mesmo referencial de buildWeapon2 (cabo na origem, arma apontando para +Y).
import * as THREE from './lib/three.module.min.js';
import { mat, glowMat, addMesh } from './models.js';

const G = () => new THREE.Group();
export const GRIP6 = { icedaggers: 'dual', firegloves: 'dual', stormshield: 'one', trident: 'pole', earthmace: 'one', brush: 'one' };

export function buildWeapon6(item) {
  const m = item.model, c = item.color, gc = item.glowColor || c;
  const g = G();
  if (m === 'icedaggers') {
    const one = () => {
      const d = G();
      addMesh(d, new THREE.CylinderGeometry(0.026, 0.03, 0.16, 6), mat(0x34506a));
      addMesh(d, new THREE.OctahedronGeometry(0.05), glowMat(gc, 1.2), 0, 0.09, 0, 0, 0, 0, false);
      const sh = new THREE.Shape(); sh.moveTo(-0.035, 0); sh.lineTo(0.035, 0); sh.lineTo(0.05, 0.22); sh.lineTo(0.0, 0.5); sh.lineTo(-0.03, 0.26); sh.lineTo(-0.035, 0);
      const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); bg.translate(0, 0.11, -0.015);
      addMesh(d, bg, new THREE.MeshLambertMaterial({ color: c, emissive: gc, emissiveIntensity: 0.45, transparent: true, opacity: 0.85, flatShading: true }));
      for (const [x, y] of [[0.05, 0.3], [-0.04, 0.42]]) addMesh(d, new THREE.ConeGeometry(0.018, 0.09, 4), glowMat(0xffffff, 1), x, y, 0, 0, 0, x > 0 ? -0.9 : 0.9, false);
      return d;
    };
    g.add(one()); g.userData.off = one();
  } else if (m === 'firegloves') {
    // luva grossa com chamas: fica na mão (o "golpe" é o próprio punho)
    const one = () => {
      const d = G();
      addMesh(d, new THREE.BoxGeometry(0.17, 0.16, 0.15), mat(c), 0, 0.02, 0);
      addMesh(d, new THREE.BoxGeometry(0.19, 0.05, 0.17), mat(0x3a1a10), 0, -0.07, 0);
      for (let i = 0; i < 4; i++) addMesh(d, new THREE.BoxGeometry(0.035, 0.05, 0.05), mat(0x5a2a1a), -0.06 + i * 0.04, 0.11, 0.05);
      addMesh(d, new THREE.ConeGeometry(0.07, 0.2, 5), glowMat(0xff7a2a, 1.6), 0, 0.16, -0.02, 0, 0, 0, false);
      addMesh(d, new THREE.ConeGeometry(0.045, 0.14, 5), glowMat(0xffd36b, 1.8), 0.04, 0.14, 0.03, 0, 0, -0.3, false);
      d.userData.flame = true;
      return d;
    };
    g.add(one()); g.userData.off = one();
  } else if (m === 'stormshield') {
    addMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), mat(0x2a2a34));
    const plate = G(); plate.position.set(0, 0.26, 0.05); g.add(plate);
    const sh = new THREE.Shape(); sh.moveTo(-0.26, 0.3); sh.lineTo(0.26, 0.3); sh.lineTo(0.24, -0.05); sh.quadraticCurveTo(0.1, -0.32, 0, -0.38); sh.quadraticCurveTo(-0.1, -0.32, -0.24, -0.05); sh.lineTo(-0.26, 0.3);
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }); pg.translate(0, 0, -0.025);
    addMesh(plate, pg, mat(c));
    addMesh(plate, new THREE.TorusGeometry(0.2, 0.018, 4, 16), mat(0xc9a64a), 0, -0.02, 0.04);
    // raio desenhado na frente (brilha)
    const bolt = new THREE.Shape(); bolt.moveTo(0.03, 0.17); bolt.lineTo(-0.07, -0.01); bolt.lineTo(0.0, -0.01); bolt.lineTo(-0.04, -0.19); bolt.lineTo(0.08, 0.03); bolt.lineTo(0.01, 0.03); bolt.lineTo(0.03, 0.17);
    addMesh(plate, new THREE.ExtrudeGeometry(bolt, { depth: 0.02, bevelEnabled: false }), glowMat(gc, 1.8), 0, -0.02, 0.05, 0, 0, 0, false);
  } else if (m === 'trident') {
    addMesh(g, new THREE.CylinderGeometry(0.032, 0.036, 2.1, 6), mat(0x2a5a6a), 0, 0.42, 0);
    for (const y of [-0.25, 0.3, 1.22]) addMesh(g, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 6), mat(0xc9a64a), 0, y, 0);
    addMesh(g, new THREE.BoxGeometry(0.42, 0.05, 0.05), mat(0xc9a64a), 0, 1.5, 0);
    for (const x of [-0.19, 0, 0.19]) {
      addMesh(g, new THREE.CylinderGeometry(0.02, 0.025, x ? 0.32 : 0.42, 5), mat(c, { emissive: gc, emissiveIntensity: 0.3 }), x, x ? 1.66 : 1.71, 0);
      addMesh(g, new THREE.ConeGeometry(0.045, 0.14, 4), mat(c, { emissive: gc, emissiveIntensity: 0.5 }), x, x ? 1.88 : 1.98, 0);
    }
    addMesh(g, new THREE.IcosahedronGeometry(0.06, 0), glowMat(gc, 1.6), 0, 1.5, 0.05, 0, 0, 0, false);
  } else if (m === 'earthmace') {
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.04, 0.78, 6), mat(0x4a3424), 0, 0.2, 0);
    addMesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 6), mat(0x6a5a4a), 0, -0.18, 0);
    const head = addMesh(g, new THREE.IcosahedronGeometry(0.2, 0), mat(c), 0, 0.72, 0); head.scale.set(1, 1.1, 1);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, y = 0.72 + (i % 2 ? 0.1 : -0.08); addMesh(g, new THREE.ConeGeometry(0.06, 0.18, 4), mat(0x8a7a6a), Math.sin(a) * 0.2, y, Math.cos(a) * 0.2, Math.cos(a) * 1.4, 0, -Math.sin(a) * 1.4); }
    addMesh(g, new THREE.IcosahedronGeometry(0.21, 0), new THREE.MeshBasicMaterial({ color: gc, wireframe: true, transparent: true, opacity: 0.55 }), 0, 0.72, 0, 0.3, 0.5, 0, false);
  } else if (m === 'brush') {
    addMesh(g, new THREE.CylinderGeometry(0.03, 0.022, 0.95, 7), mat(0x7a4a2a), 0, 0.25, 0);
    addMesh(g, new THREE.CylinderGeometry(0.04, 0.034, 0.16, 7), mat(0xd9b04a), 0, 0.78, 0);
    addMesh(g, new THREE.CylinderGeometry(0.05, 0.04, 0.08, 7), mat(c), 0, 0.89, 0);
    addMesh(g, new THREE.ConeGeometry(0.05, 0.22, 7), mat(0xff7ad9, { emissive: gc, emissiveIntensity: 0.9 }), 0, 1.04, 0);
    for (const [col, a] of [[0x7ad7ff, 0], [0xffe07a, 2.1], [0x7dff6a, 4.2]]) addMesh(g, new THREE.SphereGeometry(0.018, 5, 4), glowMat(col, 1.5), Math.sin(a) * 0.035, 0.3, Math.cos(a) * 0.035, 0, 0, 0, false);
  } else return null;
  return g;
}
