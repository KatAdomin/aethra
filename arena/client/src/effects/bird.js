// A ave do trovão, montada pena por pena a partir da folha de referência (docs/PERSONAGEM-03-REFEITO.md).
// As medidas são as da folha, em pixels: x para fora, y para cima, a partir do meio do peito.
import { THREE, V, mergeGeometries, sculpt, BALL, CONE, BOX, CYL } from './kit.js';
const K = 1 / 165, RED = 0x96423a, LIT = 0xb2574a, SOFT = 0xa34c40, DEEP = 0x64302e, DARK = 0x4a2224, INK = 0x1a0c10, BONE = 0xcdb9ad, PALE = 0xe6d3c6, LEG = 0x5a4d3b, HORN = 0x7d7058;

/** Pena de ponta quebrada: duas faces de cada lado, com a nervura no meio, e um contorno escuro por baixo. a → b no espaço da peça; n: face de cima. */
function feather(out, a, b, w, n, up = RED, low = DEEP, sharp = false, th = 0.022) {
  const d = b.clone().sub(a), L = d.length(); d.divideScalar(L); const s = new THREE.Vector3().crossVectors(n, d).normalize(), o = new THREE.Vector3().crossVectors(d, s).normalize(), at = (u, v, h) => a.clone().addScaledVector(d, u * L).addScaledVector(s, v * w).addScaledVector(o, h);
  const U = sharp ? [[0, 0.42, 0.42], [0.4, 0.5, 0.5], [0.7, 0.34, 0.34], [0.88, 0.16, 0.16], [1, 0.01, 0.01]] : [[0, 0.3, 0.3], [0.45, 0.48, 0.5], [0.8, 0.5, 0.46], [0.93, 0.34, 0.1], [1, 0.06, -0.06]], tri = (p, q, r, c) => out.push([p, q, r, c]);
  for (const [k, g, h] of [[1, 0, 0], [0, 0.03, 0]]) for (const side of k ? [1, -1] : [0]) for (let i = 0; i < 4; i++) {     // k = 1: penas; 0: contorno
    const [u0, l0, r0] = U[i], [u1, l1, r1] = U[i + 1], e = g / w, x = g / L * (i === 3 ? 1 : 0);
    if (!k) { const c = INK, A = at(u0 - (i ? 0 : g / L), l0 + e, 0), B = at(u1 + x, l1 + e, 0), C = at(u1 + x, -r1 - e, 0), D = at(u0 - (i ? 0 : g / L), -r0 - e, 0); tri(A, B, C, c); tri(A, C, D, c); continue; }
    const m = v => side * th * (1 - 0.7 * v), c1 = side > 0 ? up : low, c2 = side > 0 ? low === DEEP ? SOFT : low : DARK, M0 = at(u0, 0, m(u0)), M1 = at(u1, 0, m(u1)), h0 = side * 0.004;
    tri(at(u0, l0, h0), at(u1, l1, h0), M1, c1); tri(at(u0, l0, h0), M1, M0, c1); tri(M0, M1, at(u1, -r1, h0), c2); tri(M0, at(u1, -r1, h0), at(u0, -r0, h0), c2);
  }
}
/** Triângulos soltos → geometria com cor por vértice, do mesmo formato das peças de sculpt. */
function solidify(tris) {
  const P = new Float32Array(tris.length * 9), C = new Float32Array(tris.length * 9), c = new THREE.Color(); tris.forEach(([a, b, d, k], i) => { a.toArray(P, i * 9); b.toArray(P, i * 9 + 3); d.toArray(P, i * 9 + 6); c.set(k); for (let j = 0; j < 3; j++) c.toArray(C, i * 9 + j * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const join = (tris, parts) => { const a = solidify(tris); if (!parts) return a; const b = sculpt(parts); return mergeGeometries([a, b]); };
const UP = V(0, 1, 0);

// ---- asa: aberta no plano xz, com o bordo de ataque para a frente (+z). Duas metades: braço e mão, que dobram no punho
const W = (x, y, h = 0) => V(x * K, h, y * K), WRIST = [128, 86];
const TIPS = [[287, 168, 37], [300, 120, 39], [303, 70, 41], [290, 18, 41], [270, -24, 40], [238, -62, 38]], INNER = [[204, -76, 36], [164, -86, 36], [128, -92, 35], [96, -104, 33], [68, -118, 30]];
function wingParts() {
  const hand = [], arm = [], rel = (x, y, h) => W(x - WRIST[0], y - WRIST[1], h);
  TIPS.forEach(([x, y, w], i) => feather(hand, rel(138 - i * 9, 92 - i * 13, -0.004 * i), rel(x, y, -0.012 * i), w * K, UP, i % 2 ? RED : SOFT, DEEP));
  INNER.forEach(([x, y, w], i) => feather(arm, W(100 - i * 17, 48 - i * 9, -0.024 - 0.004 * i), W(x, y, -0.07 - 0.01 * i), w * K, UP, i % 2 ? SOFT : RED, DEEP));
  // duas fileiras de penas curtas cobrindo a raiz das longas
  [[212, 92], [218, 62], [206, 32], [190, 6], [168, -14]].forEach(([x, y], i) => { for (const h of [0.03, -0.045]) feather(hand, rel(126 - i * 5, 86 - i * 9, h * 0.6), rel(x, y, h), 30 * K, UP, i % 2 ? LIT : SOFT, RED); });
  [[142, -20], [114, -30], [88, -38], [64, -48]].forEach(([x, y], i) => { for (const h of [0.02, -0.09]) feather(arm, W(94 - i * 17, 50 - i * 9, h * 0.6), W(x, y, h), 31 * K, UP, i % 2 ? SOFT : LIT, RED); });
  [[176, 98], [170, 70], [156, 48]].forEach(([x, y], i) => { for (const h of [0.05, -0.06]) feather(hand, rel(122 - i * 6, 92 - i * 7, h * 0.7), rel(x, y, h), 24 * K, UP, LIT, SOFT); });
  [[134, 34], [110, 20], [86, 8], [62, -6]].forEach(([x, y], i) => { for (const h of [0.045, -0.1]) feather(arm, W(100 - i * 19, 62 - i * 11, h * 0.7), W(x, y, h), 25 * K, UP, i % 2 ? LIT : SOFT, SOFT); });
  const bone = (list, a, b, r) => list.push([CYL, LIT, ...a.clone().lerp(b, 0.5).toArray(), [r, a.distanceTo(b), r * 0.8], new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())).toArray().slice(0, 3)]), A = [], H = [];
  bone(A, W(8, 14), W(128, 88), 0.062); bone(H, rel(126, 86), rel(232, 146), 0.048); H.push([BALL, LIT, 0, 0, 0, 0.066]);
  return { arm: join(arm, A), hand: join(hand, H) };
}
// ---- corpo em pé, como na folha: cabeça para cima, peito para +z. A cabeça é uma peça à parte, para olhar para onde voa
function trunk() {
  const f = [], P = (x, y, z) => V(x * K, y * K, z * K); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const g = (i + (r % 2) * 0.5) / 9 * 6.283, s = Math.sin(g), c = Math.cos(g), y = 20 - r * 30, R = [44, 54, 55, 47][r]; feather(f, P(s * R * 0.86, y + 20, c * R * 0.76), P(s * R * 1.12, y - 26, c * R * 1.0), 42 * K, V(s, 0.35, c), (i + r) % 3 ? RED : SOFT, r % 2 ? DEEP : RED); }
  for (const [x, l, z, w] of [[0, -258, -58, 44], [-26, -232, -52, 42], [26, -232, -52, 42], [-50, -200, -42, 40], [50, -200, -42, 40]]) feather(f, P(x * 0.5, -78, -34), P(x * 1.25, l, z), w * K, V(0, 0.2, -1), x ? RED : LIT, DEEP);   // cauda
  return join(f, [[BALL, RED, 0, 0.02, 0, [0.33, 0.44, 0.29]], [BALL, SOFT, 0, -0.42, 0.02, [0.29, 0.36, 0.27]], [BALL, LIT, 0, 0.12, 0.09, [0.26, 0.28, 0.24]]]);
}
function skull() {
  const f = [], P = (x, y, z) => V(x * K, y * K, z * K);
  for (const [x, y, z, w] of [[0, 74, 4, 25], [-20, 64, 2, 23], [20, 64, 2, 23], [-40, 48, -2, 22], [40, 48, -2, 22], [-52, 26, -8, 21], [52, 26, -8, 21], [0, 62, -26, 25], [-26, 50, -30, 24], [26, 50, -30, 24], [0, 40, -48, 26], [-34, 26, -40, 24], [34, 26, -40, 24]]) feather(f, P(x * 0.45, y * 0.18, z * 0.5 - 4), P(x * 1.06, y * 1.12, z * 1.25 - 6), w * K, V(0, 0.4, z > -20 ? 1 : -1), Math.abs(x) % 40 ? RED : LIT, DEEP, true);   // penacho
  for (const [x, y, w] of [[-46, 2, 22], [46, 2, 22], [-44, -20, 22], [44, -20, 22], [-32, -44, 22], [32, -44, 22], [-15, -60, 22], [15, -60, 22], [0, -70, 21]]) feather(f, P(x * 0.55, y * 0.35 + 4, 22), P(x * 1.18, y * 1.1, 26 - Math.abs(x) * 0.25), w * K, V(x * 0.01, 0, 1), y % 40 ? SOFT : LIT, RED, true);   // barba e bochechas
  const eyes = [-1, 1].flatMap(s => [[BALL, BONE, 0.105 * s, 0.05, 0.185, [0.135, 0.115, 0.07], [0, 0.35 * s, 0]], [BALL, INK, 0.115 * s, 0.045, 0.228, [0.08, 0.056, 0.05], [0, 0.25 * s, 0.2 * s]], [BALL, 0xf2c62c, 0.115 * s, 0.043, 0.243, [0.066, 0.047, 0.045], [0, 0.25 * s, 0]], [BALL, 0x0d0608, 0.113 * s, 0.043, 0.283, [0.013, 0.04, 0.012]],
    [BALL, PALE, 0.112 * s, 0.11, 0.25, [0.12, 0.036, 0.06], [0.15, 0.3 * s, 0.42 * s]], [BALL, BONE, 0.115 * s, -0.03, 0.235, [0.1, 0.026, 0.05], [-0.2, 0.3 * s, -0.15 * s]]]);
  const teeth = [-0.054, -0.018, 0.018, 0.054].flatMap(x => [[BOX, 0xe2d6cd, x, -0.128, 0.3 - Math.abs(x) * 0.5, [0.03, 0.05, 0.02]], [BOX, 0xcfc0b6, x, -0.18, 0.29 - Math.abs(x) * 0.5, [0.03, 0.042, 0.02]]]);
  return join(f, [[BALL, RED, 0, 0, 0, [0.26, 0.27, 0.25]], [BOX, INK, 0, -0.15, 0.255, [0.15, 0.13, 0.06]], ...eyes, ...teeth, [BALL, BONE, 0, 0.03, 0.262, [0.045, 0.12, 0.06]], [CONE, 0xb5a59b, 0, -0.045, 0.345, [0.05, 0.2, 0.075], [2.55, 0, 0]], [BALL, 0xb5a59b, 0, 0.012, 0.3, [0.052, 0.062, 0.07]]]);
}
function leg() {
  const toe = [-0.42, 0, 0.42].flatMap(a => [[CYL, LEG, Math.sin(a) * 0.1, -0.62, 0.02 + Math.cos(a) * 0.1, [0.026, 0.2, 0.026], [1.45, 0, -a]], [CONE, HORN, Math.sin(a) * 0.22, -0.655, 0.02 + Math.cos(a) * 0.22, [0.026, 0.14, 0.026], [2.05, 0, -a * 0.9]]]);
  return sculpt([[BALL, LIT, 0, -0.1, 0, [0.155, 0.25, 0.17]], [CONE, RED, 0, -0.3, 0, [0.12, 0.2, 0.12], [Math.PI, 0, 0]], [CYL, LEG, 0, -0.38, -0.02, [0.04, 0.18, 0.04], [0.35, 0, 0]], [CYL, LEG, 0, -0.53, -0.01, [0.033, 0.2, 0.033], [-0.2, 0, 0]], [BALL, LEG, 0, -0.62, 0, 0.05], ...toe, [CONE, HORN, 0, -0.64, -0.12, [0.024, 0.16, 0.024], [-1.9, 0, 0]]]);
}
/** Contorno: a mesma peça, virada do avesso e um pouco maior. */
function shellOf(g, w = 0.014) {
  const p = g.attributes.position, n = g.attributes.normal, M = new Map(), key = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`, o = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = key(i), v = M.get(k) || V(0, 0, 0); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); M.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = M.get(key(i)), L = v.length() || 1; o[i * 3] = p.getX(i) + v.x / L * w; o[i * 3 + 1] = p.getY(i) + v.y / L * w; o[i * 3 + 2] = p.getZ(i) + v.z / L * w; }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(o, 3)); return q;
}
let kit = null; const parts = () => kit ||= (() => { const w = wingParts(), t = trunk(), s = skull(), l = leg(); return { ...w, trunk: t, skull: s, leg: l, lines: { trunk: shellOf(t), skull: shellOf(s, 0.011), leg: shellOf(l, 0.011) } }; })();

/** A ave inteira, olhando para +z. pose(t, força da batida, garras 0..1). */
export function makeBird() {
  const G = parts(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, emissive: 0x2a0f0d }), ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), g = new THREE.Group();
  const add = (p, geo, line, m = mat) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; p.add(o); if (line) p.add(new THREE.Mesh(line, ink)); return o; }, group = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
  const body = group(g, 0, 0, 0); add(body, G.trunk, G.lines.trunk); const head = group(g, 0, 0.14, 0.42); add(head, G.skull, G.lines.skull);
  const wings = [1, -1].map(s => { const root = group(g, 0.14 * s, 0.13, 0.16), flip = group(root, 0, 0, 0); flip.scale.x = s; add(flip, G.arm); const wrist = group(flip, WRIST[0] * K, 0, WRIST[1] * K); add(wrist, G.hand); return { root, flip, wrist }; });
  const legs = [1, -1].map(s => { const l = group(g, 0.16 * s, -0.12, -0.42); add(l, G.leg, G.lines.leg); return l; });
  const pose = (t, beat = 1, claws = 0) => {
    const a = Math.sin(t) * 0.75 * beat + 0.18, b = Math.sin(t - 0.9) * 0.6 * beat; wings.forEach(({ root, flip, wrist }, i) => { const s = i ? -1 : 1; root.rotation.set(0.12, 0, s * a); wrist.rotation.z = b; });
    body.rotation.x = 1.12 - claws * 0.5; head.rotation.x = -0.06 + Math.sin(t) * 0.05; legs.forEach((l, i) => { l.rotation.x = 1.05 - claws * 1.9 + Math.sin(t + i) * 0.08; l.position.y = -0.12 - claws * 0.12; l.position.z = -0.42 + claws * 0.3; });
  }; pose(0); return { g, body, head, wings, legs, pose, tips: () => wings.map(({ wrist }) => wrist.localToWorld(V(1.0, 0, 0.1))) };
}
