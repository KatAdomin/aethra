// A batalha do pátio: quatro contra quatro, congelada no instante do golpe. O filme abre nela, volta no tempo e só depois a solta.
import { THREE } from './film.js'; import { patio, petal } from './patio.js';
import { V, rand, pose, L, A, many, glow, basic, clampK, BALL, BOX, CYL, CONE, ROCK, NEEDLE, DROP, sculpt, clay, built } from '../client/src/mvp/kit.js';
const R = Math.PI / 2, NAIL = sculpt([[CYL, 0x5d6470, 0, 0, 0, [0.022, 0.42, 0.022], [Math.PI / 2, 0, 0]], [CYL, 0x8d95a4, 0, 0, -0.2, [0.065, 0.03, 0.065], [Math.PI / 2, 0, 0]], [CONE, 0x5d6470, 0, 0, 0.26, [0.022, 0.12, 0.022], [Math.PI / 2, 0, 0]]]);
export const POSE = {
  yuuji: pose(L.leap, A.punch, { hp: [0.3, 0.1, 0], uR: [-1.62, 0, 0.22], hd: [-0.25, -0.3, 0], uL: [0.7, 0, 0.5], lL: [-1.8, 0, 0], ch: [0.1, 0.55, 0] }),
  sukuna: pose(L.wide, { uR: [-1.52, 0, 0.25], lR: [-0.1, 0, 0], hR: [-1.15, 0, 0], ch: [-0.05, 0.5, 0], sp: [0, 0.2, 0], hd: [0.05, -0.55, 0.12], uL: [0.35, 0, 0.75], lL: [-0.7, 0, 0], hL: [-0.4, 0, 0] }),
  megumi: pose(L.low, { uL: [-0.95, -0.82, 0.1], lL: [-1.55, 0, 0], hL: [0.5, 0, 0], uR: [-0.95, 0.82, -0.1], lR: [-1.55, 0, 0], hR: [0.5, 0, 0], hp: [0.25, 0, 0], hd: [-0.35, 0, 0] }),
  nobara: pose(L.leap, { uR: [-2.5, 0, -0.5], lR: [-1.1, 0, 0], uL: [-1.45, 0, 0.25], lL: [-0.1, 0, 0], ch: [-0.1, -0.5, 0], sp: [-0.1, -0.2, 0], hd: [-0.05, 0.5, 0] }),
  gojou: pose(L.float, { uR: [-1.5, 0, 0.15], lR: [-0.15, 0, 0], uL: [0.25, 0, 0.25], lL: [-0.7, 0, -0.35], hd: [0.12, 0, 0.1], ch: [0, 0.3, 0] }),
  mahito: pose(L.lunge, { uR: [-1.5, 0, -0.1], lR: [-0.1, 0, 0], uL: [0.8, 0, 0.9], lL: [-0.6, 0, 0], ch: [0.15, 0.4, 0], hd: [-0.2, -0.75, 0.2] }),
  jogo: pose(L.wide, { uL: [-1.45, 0, 0.12], lL: [-0.25, 0, 0], hL: [-1.0, 0, 0], uR: [-1.45, 0, -0.12], lR: [-0.25, 0, 0], hR: [-1.0, 0, 0], ch: [0.2, 0, 0], hd: [-0.2, 0, 0] }),
  hanami: pose(L.stand, { uL: [-0.2, 0, 1.0], lL: [-0.5, 0, 0], uR: [-2.2, 0, -0.35], lR: [-0.5, 0, 0], hR: [-0.6, 0, 0], ch: [-0.15, 0, 0], hd: [-0.2, 0, 0] }),
};
/** Onde cada um está: [x, y, z, giro, tombo]. */
export const PLACE = { yuuji: [-0.93, 0.42, 0, R, 0.12], megumi: [-3.4, 0, -2.6, R - 0.12], nobara: [-3.3, 1.05, 2.3, R + 0.08], gojou: [-5.2, 2.5, -0.5, R + 0.02], sukuna: [0.98, 0, 0, -R], mahito: [2.6, 0, 2.6, -R + 0.05], jogo: [3.5, 0, -2.7, -R - 0.1], hanami: [5.4, 0, 0.1, -R] };
export const IDS = { yuuji: 'character02', megumi: 'character03', nobara: 'character04', gojou: 'character01', sukuna: 'character20', mahito: 'character15', jogo: 'character16', hanami: 'character17' };
export const NAMES = ['megumi', 'nobara', 'gojou', 'sukuna', 'mahito', 'jogo', 'hanami'], RIM = { yuuji: '#ff9a7a', megumi: '#7aa8ff', nobara: '#62d8ff', gojou: '#9fd0ff', sukuna: '#ff5a3a', mahito: '#ff7ab0', jogo: '#ffae4a', hanami: '#d8ff9a' };
export const cast = (over = {}) => NAMES.map(n => ({ id: IDS[n], name: n, rim: RIM[n], edge: 0.55, arm: n === 'nobara', body: [[0, POSE[n]]], path: [[0, ...PLACE[n]]], ...over[n] }));
const tube = (pts, r0, r1, c, seg = 40) => { const q = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(q, seg, 1, 7), p = g.attributes.position, n = 8, a = new Float32Array(p.count * 3), k = new THREE.Color(c); for (let i = 0; i <= seg; i++) { const t = i / seg, o = q.getPointAt(t), w = (r0 + (r1 - r0) * t) * (1 + 0.25 * Math.sin(i * 1.9)); for (let j = 0; j < n; j++) { const z = i * n + j; p.setXYZ(z, o.x + (p.getX(z) - o.x) * w, o.y + (p.getY(z) - o.y) * w, o.z + (p.getZ(z) - o.z) * w); const s = 0.8 + 0.35 * Math.sin(i * 1.3 + j); a[z * 3] = k.r * s; a[z * 3 + 1] = k.g * s; a[z * 3 + 2] = k.b * s; } } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, clay()); m.castShadow = true; return m; };
/** Raio parado no ar. */
const bolt = (a, b, j, w, c, o = 1) => { const P = [], d = b.clone().sub(a); for (let i = 0; i <= 9; i++) { const k = i / 9, f = Math.sin(k * Math.PI) * j; P.push(a.clone().addScaledVector(d, k).add(V(rand(f), rand(f), rand(f)))); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'catmullrom', 0), 36, w, 4), basic(c, o)); m.material.depthTest = true; return m; };
/** Tudo que está no ar. go: quando o tempo volta a andar (∞ = nunca). */
export function battle(S, { go = Infinity } = {}) {
  patio(S, { veil: () => 1, calm: 0.035 }); const F = new THREE.Group(); S.add(F); S.frozen = F; const put = m => { F.add(m); return m; }, f = { add: m => put(m) };
  // pregos da Nobara, com rastro azul
  const n0 = V(-2.65, 2.35, 2.35), n1 = V(1.7, 1.35, 2.6); S.nails = [0.1, 0.24, 0.4, 0.57, 0.72, 0.88].map((k, i) => { const p = n0.clone().lerp(n1, k).add(V(0, rand(0.16) + Math.sin(k * 3.1) * 0.12, rand(0.3))), m = new THREE.Mesh(NAIL, clay(0x1b4a66)); m.position.copy(p); m.lookAt(n1.x + rand(0.4), n1.y, n1.z + rand(0.3)); put(m); const d = V(0, 0, -1).applyQuaternion(m.quaternion), t = new THREE.Mesh(NEEDLE, basic('#5fd6ff', 0.75)); t.material.depthTest = true; t.position.copy(p).addScaledVector(d, 0.75); t.quaternion.copy(m.quaternion); t.scale.set(0.9, 0.9, 0.75); put(t); const u = t.clone(); u.material = basic('#eafcff', 0.9); u.scale.set(0.35, 0.35, 0.5); u.position.copy(p).addScaledVector(d, 0.45); put(u); return m; });
  // o braço de Mahito, virando outra coisa
  put(tube([V(2.05, 1.3, 2.55), V(1.3, 1.55, 2.75), V(0.5, 1.95, 2.45), V(-0.4, 2.0, 2.75), V(-1.35, 1.72, 2.5), V(-1.95, 1.75, 2.45)], 0.13, 0.05, '#c9a9a4', 60)); for (let i = 0; i < 9; i++) { const k = i / 9, c = new THREE.Mesh(CONE, clay(0x14080c)); c.geometry = sculpt([[CONE, 0xe8dcc8, 0, 0.2, 0, [0.06, 0.4, 0.06]]]); c.position.set(1.6 - k * 3.2, 1.55 + Math.sin(k * 3.1) * 0.45, 2.6 + Math.sin(i * 2.1) * 0.1); c.rotation.set(rand(1.4), rand(3), rand(1.4)); put(c); }
  // fogo de Jogo, esculpido
  const j0 = V(2.9, 1.25, -2.75), dir = V(-1, 0.06, 0.02), N = 150; const fl = many(f, BALL, N, i => { const k = Math.pow(i / N, 0.8), a = i * 2.4, w = 0.14 + k * 0.62; return [j0.x + dir.x * k * 3.5 + rand(0.1), Math.max(0.15, j0.y + Math.sin(a) * w * 0.75 + k * k * 0.12), j0.z + Math.cos(a) * w * 0.7, [0.2 + k * 0.34, (0.14 + k * 0.3) * rand(0.6, 1.1), (0.14 + k * 0.3) * rand(0.6, 1.1)], rand(0.4), rand(3), rand(0.7), ['#ffd98a', '#ffb03a', '#f57a1c', '#d8431a', '#8c1a10'][Math.min(4, k * 4.6 + rand(0.8) | 0)]]; }, { glow: true }); fl.material.transparent = true; fl.material.opacity = 0.96;
  many(f, BALL, 46, i => { const k = rand(0.35, 1.05); return [j0.x - k * 4.1, j0.y + rand(1.3) + 0.3, j0.z + rand(1.2), rand(0.04, 0.13), 0, 0, 0, i % 2 ? '#ffb347' : '#ff5a1a']; }, { glow: true });
  // o cão de sombra no meio do salto
  const h = S.ent('hound', -1.15, 0.75, -2.55, R); h.o.scale.setScalar(1.35); S.tick(() => { h.o.rotation.x = -0.3; }); S.hound = h;
  // raízes de Hanami atrás de Gojou
  for (const [z, y, r, q] of [[1.3, 3.7, 0.2, 0.3], [-1.6, 4.4, 0.24, -0.5]]) { put(tube([V(4.9, -0.2, z * 0.5), V(3.6, y * 0.7, z), V(1.6, y, z * 1.3), V(-1.2, y * 1.08, z * 1.2), V(-3.2, y * 0.96, z * 0.7 + q), V(-4.45, 2.9 + z * 0.3, z * 0.3 - 0.35)], r, 0.03, '#5d4432', 70)); }
  many(f, BALL, 26, i => { const k = rand(0.1, 0.9); return [4.4 - k * 7.6, 2.4 + Math.sin(k * 3) * 1.6 + rand(0.5), rand(1.6), [0.05, 0.1, 0.03], rand(3), rand(3), 0, i % 2 ? 0x9fc25a : 0xffb6cc]; });
  // o ponto azul na ponta do dedo de Gojou
  const g0 = V(-4.35, 4.0, -0.62), orb = S.orb = new THREE.Group(); orb.position.copy(g0); glow(orb, BALL, '#f4fbff', 0, 0, 0, 0.1); glow(orb, BALL, '#6fb8ff', 0, 0, 0, 0.19, 0.55); glow(orb, BALL, '#2f5fff', 0, 0, 0, 0.34, 0.28); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.42 + i * 0.13, 0.008, 4, 48), basic('#bfe0ff', 0.8)); t.rotation.set(rand(3), rand(3), 0); orb.add(t); } put(orb);
  // entre o punho e a palma
  S.place(0); S.ch.update(0.2, { ground: true }); S.scene.updateMatrixWorld(true); const fist = S.ch.boneWorld('handR'), palm = S.actors[NAMES.indexOf('sukuna')].ch.boneWorld('handR'); S.actors[NAMES.indexOf('sukuna')].a.path = [[0, PLACE.sukuna[0] + fist.x + 0.42 - palm.x, fist.y - palm.y, PLACE.sukuna[2] + fist.z - palm.z, -R]]; S.actors[NAMES.indexOf('sukuna')].at(0); const c0 = fist.clone().add(V(0.21, 0.02, 0)); for (let i = 0; i < 12; i++) { const a = -0.3 + i / 11 * 3.75, r = rand(0.3, 0.8), e = c0.clone().add(V(rand(0.3), Math.sin(a) * r, Math.cos(a) * r * 0.5 - 0.35)); put(bolt(c0.clone().add(V(0, Math.sin(a) * 0.1, Math.cos(a) * 0.1 - 0.1)), e, 0.07, rand(0.002, 0.006), i % 3 ? '#14060a' : '#ff2a1e')); }
  S.core = c0; const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.006, 5, 90), basic('#ffd9c8', 0.5)); hoop.rotation.y = R; hoop.position.copy(c0); put(hoop); const hp2 = hoop.clone(); hp2.scale.setScalar(1.5); hp2.material = basic('#ff7a5a', 0.35); put(hp2);
  // água que subiu e parou
  const crown = (x, z, r, hh, n) => many(f, DROP, n, i => { const a = i / n * 6.283 * 7 + rand(0.2), k = Math.random(), y = k * hh; return [x + Math.sin(a) * (r + y * 0.45), y + 0.03, z + Math.cos(a) * (r + y * 0.45), [rand(0.006, 0.019) * (1.3 - k * 0.7), rand(0.012, 0.05) * (1.3 - k * 0.7), rand(0.006, 0.019)], a, 0.45, 0, k > 0.6 ? 0xffe6d8 : 0xa9b2c4]; }, { emissive: 0x57504f });
  crown(-0.95, 0, 0.35, 0.9, 150); crown(1, 0, 0.55, 0.6, 140); crown(-3.4, -2.6, 0.7, 0.5, 90); crown(2.6, 2.6, 0.7, 0.55, 110); crown(-1.9, -2.5, 0.4, 0.9, 80); crown(4.9, 0.2, 0.6, 1.2, 120);
  many(f, DROP, 260, () => [rand(6), rand(0.2, 4.4), rand(4.5), rand(0.005, 0.017), 0, 0, 0, 0xffe2d4], { emissive: 0x80604f }); many(f, ROCK, 70, () => [rand(5.5), rand(0.3, 3.4), rand(4), rand(0.02, 0.075), rand(3), rand(3), rand(3), 0x4a4348]);
  // luz fria de um lado, brasa do outro
  const lamp = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); S.scene.add(l); return l; }; S.lamps = [lamp(0x5a9cff, 8, 9, -4.2, 3.9, 0.7), lamp(0x4ec8ff, 9, 5, -1.4, 2.6, 3.3), lamp(0xff8a2a, 7, 9, 1.8, 2.2, -1.5), lamp(0xffb08a, 3, 4, 0.1, 2.2, 1.2)];
  return F;
}
