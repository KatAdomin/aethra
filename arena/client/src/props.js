// Armas que aparecem na mão só durante os golpes (as folhas de referência mostram todos de mãos vazias).
import * as THREE from '../lib/three.module.min.js';

const solid = (color, emissive = 0) => new THREE.MeshLambertMaterial({ color, flatShading: true, emissive });
const mesh = (g, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };

/** Lâmina de um só fio, apontando para -y. curve > 0 curva a ponta para +z. */
export function bladeGeometry(len, w, curve = 0, n = 7) {
  const at = k => curve * len * k * k, back = [], edge = [];
  for (let i = 0; i <= n; i++) { const k = i / n, tip = k > 0.86 ? 1 - (k - 0.86) / 0.14 : 1; back.push(new THREE.Vector2(at(k) - w * (0.15 + 0.85 * tip), -len * k)); edge.push(new THREE.Vector2(at(k) + w * (k < 1 ? 1 - (1 - tip) * 0.35 : -0.15), -len * Math.min(k, 1))); }
  const t = Math.min(0.012, w * 0.28), g = new THREE.ExtrudeGeometry(new THREE.Shape([...back, ...edge.reverse()]), { depth: t * 2, bevelEnabled: false }); g.translate(0, 0, -t); return g.rotateY(-Math.PI / 2);
}
function makeHammer() {
  const g = new THREE.Group(), wood = solid(0x8a5a3a), iron = solid(0x5d6270, 0x15161c);
  mesh(g, new THREE.CylinderGeometry(0.018, 0.022, 0.42, 6), wood, 0, -0.12); mesh(g, new THREE.BoxGeometry(0.075, 0.075, 0.2), iron, 0, -0.33); mesh(g, new THREE.ConeGeometry(0.04, 0.12, 4).rotateX(-Math.PI / 2), iron, 0, -0.33, -0.15);
  g.position.set(0, -0.09, 0.02); g.rotation.x = -1.35; return g;
}
function makeKatana() {
  const g = new THREE.Group(), wrap = solid(0x2c2740), gold = solid(0xd9a441, 0x2a1a00), steel = solid(0xeef0fa, 0x4a4560), glow = new THREE.MeshBasicMaterial({ color: 0xc79bff, transparent: true, opacity: 0.38, depthWrite: false });
  mesh(g, new THREE.CylinderGeometry(0.02, 0.018, 0.3, 6), wrap, 0, 0.03); for (const y of [0.12, 0.05, -0.02]) mesh(g, new THREE.TorusGeometry(0.021, 0.006, 4, 6).rotateX(Math.PI / 2), solid(0xd8d0ea), 0, y);
  mesh(g, new THREE.CylinderGeometry(0.058, 0.058, 0.014, 8), gold, 0, -0.13); mesh(g, bladeGeometry(1.1, 0.028, -0.09), steel, 0, -0.14); mesh(g, bladeGeometry(1.14, 0.052, -0.09), glow, 0, -0.14).castShadow = false;
  g.position.set(0, -0.09, 0.02); g.rotation.x = -0.85; g.scale.setScalar(1.08); return g;
}
function makeSpear() {
  const g = new THREE.Group(), wood = solid(0x5a2f2a), iron = solid(0x3c4452, 0x10141c), steel = solid(0xe6f2f2, 0x35524c), glow = new THREE.MeshBasicMaterial({ color: 0x35dca4, transparent: true, opacity: 0.34, depthWrite: false });
  mesh(g, new THREE.CylinderGeometry(0.019, 0.019, 1.9, 6), wood, 0, -0.25); mesh(g, new THREE.CylinderGeometry(0.03, 0.026, 0.1, 6), iron, 0, -1.18); mesh(g, new THREE.ConeGeometry(0.03, 0.12, 6), iron, 0, 0.75);
  for (const y of [-0.62, -0.7, 0.3]) mesh(g, new THREE.CylinderGeometry(0.025, 0.025, 0.03, 6), solid(0xc9a24b), 0, y);
  mesh(g, bladeGeometry(0.56, 0.085, 0.12), steel, 0, -1.22); mesh(g, bladeGeometry(0.6, 0.14, 0.12), glow, 0, -1.22).castShadow = false; mesh(g, new THREE.ConeGeometry(0.03, 0.2, 4).rotateX(-1.1), steel, 0, -1.24, -0.09);
  g.position.set(0, -0.09, 0.02); g.rotation.x = -0.12; return g;
}
const hold = (g, tilt, s = 1) => { g.position.set(0, -0.09, 0.02); g.rotation.x = tilt; g.scale.setScalar(s); return g; };
/** Cabeça de martelo de juiz, deitada em x. Usada também no martelo gigante dos efeitos. */
export const gavelGeometry = () => { const g = new THREE.LatheGeometry([[0, -0.62], [0.3, -0.62], [0.34, -0.56], [0.34, -0.36], [0.26, -0.3], [0.24, 0], [0.26, 0.3], [0.34, 0.36], [0.34, 0.56], [0.3, 0.62], [0, 0.62]].map(p => new THREE.Vector2(...p)), 14); return g.rotateZ(Math.PI / 2); };
function makeGavel() {
  const g = new THREE.Group(), wood = solid(0xa8743e, 0x1a0e04), dark = solid(0x6b4322), gold = solid(0xe0a83a, 0x3a2404);
  mesh(g, new THREE.CylinderGeometry(0.022, 0.03, 0.95, 8), dark, 0, -0.36); mesh(g, new THREE.SphereGeometry(0.04, 8, 6), gold, 0, 0.12); const h = mesh(g, gavelGeometry().rotateY(Math.PI / 2), wood, 0, -0.86); h.scale.setScalar(0.42);
  for (const z of [-0.2, 0.2]) mesh(g, new THREE.TorusGeometry(0.146, 0.014, 5, 16), gold, 0, -0.86, z); return hold(g, -0.9);
}
function makeAxe() {
  const g = new THREE.Group(), wood = solid(0x3b2a35), steel = solid(0xe6e9ff, 0x3a3d5c), iron = solid(0x4b4e66, 0x0c0d16), s = new THREE.Shape(); s.moveTo(0, 0.16); s.lineTo(0.2, 0.2); s.quadraticCurveTo(0.44, 0.36, 0.5, 0.52); s.quadraticCurveTo(0.68, 0, 0.5, -0.52); s.quadraticCurveTo(0.42, -0.3, 0.2, -0.16); s.lineTo(0, -0.14);
  mesh(g, new THREE.CylinderGeometry(0.022, 0.026, 1.75, 7), wood, 0, -0.42); for (const y of [0.1, 0.18, -0.34]) mesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.03, 7), solid(0xb9a06a), 0, y); mesh(g, new THREE.CylinderGeometry(0.036, 0.02, 0.12, 6), iron, 0, 0.5);
  mesh(g, new THREE.BoxGeometry(0.075, 0.36, 0.14), iron, 0, -1.12); mesh(g, new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, -0.015).rotateY(-Math.PI / 2), steel, 0, -1.12, 0.05); mesh(g, new THREE.ConeGeometry(0.05, 0.24, 4).rotateX(-Math.PI / 2), iron, 0, -1.12, -0.17); mesh(g, new THREE.ConeGeometry(0.035, 0.2, 5).rotateX(Math.PI), steel, 0, -1.4); return hold(g, -0.55, 0.95);
}
function makeBlade() {
  const g = new THREE.Group(), wrap = solid(0x3a3148), steel = solid(0xdfe6ea, 0x33363f), iron = solid(0x4b4a58);
  mesh(g, new THREE.CylinderGeometry(0.02, 0.022, 0.24, 6), wrap, 0, 0.02); mesh(g, new THREE.TorusGeometry(0.03, 0.008, 5, 10), iron, 0, 0.17); mesh(g, new THREE.BoxGeometry(0.03, 0.03, 0.16), iron, 0, -0.11); mesh(g, bladeGeometry(0.62, 0.055, 0.1), steel, 0, -0.12); mesh(g, new THREE.ConeGeometry(0.02, 0.16, 4).rotateX(-Math.PI / 2 - 0.5), steel, 0, -0.24, -0.09); return hold(g, -0.85, 1.05);
}
/** Guitarra atravessada no corpo, presa ao peito. */
function makeGuitar() {
  const g = new THREE.Group(), red = solid(0xb0243a, 0x2a040a), dark = solid(0x1c1622), wood = solid(0x8a5a3a), metal = solid(0xdfe3ea, 0x2c2e36), s = new THREE.Shape(); s.moveTo(0, -0.34); s.bezierCurveTo(0.3, -0.38, 0.32, -0.08, 0.19, 0); s.bezierCurveTo(0.12, 0.08, 0.3, 0.2, 0.22, 0.36); s.lineTo(0.1, 0.2); s.lineTo(-0.07, 0.2); s.lineTo(-0.2, 0.32); s.bezierCurveTo(-0.27, 0.16, -0.13, 0.06, -0.2, -0.02); s.bezierCurveTo(-0.33, -0.12, -0.28, -0.38, 0, -0.34);
  mesh(g, new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 7 }), red); mesh(g, new THREE.BoxGeometry(0.055, 0.72, 0.03), wood, 0, 0.5, 0.06); mesh(g, new THREE.BoxGeometry(0.1, 0.17, 0.03), dark, 0.012, 0.93, 0.05); for (const y of [-0.02, 0.1]) mesh(g, new THREE.BoxGeometry(0.15, 0.04, 0.02), dark, 0, y, 0.075); mesh(g, new THREE.BoxGeometry(0.16, 0.03, 0.03), metal, 0, -0.16, 0.075); mesh(g, new THREE.BoxGeometry(0.03, 0.98, 0.004), metal, 0, 0.36, 0.09);
  g.position.set(-0.04, -0.2, 0.27); g.rotation.set(0.1, 0, -1.12); g.scale.setScalar(0.95); g.userData.bone = 'chest'; return g;
}
const HELD = { character04: makeHammer, character05: makeKatana, character06: makeSpear, character14: makeGuitar, character19: makeAxe, character25: makeGavel, character28: makeBlade };

/** Prende a arma ao modelo (mão direita, ou o osso que ela pedir), se o personagem tiver uma. A arma cresce ao ser usada e some depois. */
export function holdProp(ch) {
  const make = HELD[ch.id]; if (!make) return null; const o = make(), size = o.scale.x; let t = 0, k = 0; o.visible = false; (ch.bones[o.userData.bone] || ch.bones.handR).add(o);
  return {
    object: o,
    /** Chamar quando um golpe começa: só mostra a arma se a animação pedir. */
    use(clip) { const c = ch.anim.set.clips[clip]; if (c?.prop) t = Math.max(1.3, c.keys[c.keys.length - 1][0] + 0.25); },
    update(dt) { t = Math.max(0, t - dt); k += ((t > 0 ? 1 : 0) - k) * (1 - Math.exp(-22 * dt)); o.scale.setScalar(Math.max(0.01, k * size)); o.visible = k > 0.05; },
  };
}
