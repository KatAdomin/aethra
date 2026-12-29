// O Infinito: maldições saltam nele e param no ar. Ele levanta a venda, junta o azul e o vermelho, e o roxo apaga tudo.
import { THREE, V, rand, SPH, energy, basic, HOOP, pose, L, A, H, out, snap, STARS, NEBULA, DISK, chest, rays, glow, many, BOX } from '../kit.js';
const BLUE = '#6fd3ff', RED = '#ff4d5e', VIO = '#a77bff', cool = pose(L.stand, A.pockets, { hd: [0.04, 0, 0] });
export default {
  title: 'O Infinito', time: 6.5, sky: ['#05030f', '#1b1046', '#3b1f7a'], paint: [NEBULA('#2f4fd8', '#9a5bff', 2.2, 0.85), STARS(0.982, '#dfe8ff', 70), DISK(0, 24, 0.2, '#0a0618', '#8fb8ff', { halo: 1.1, rim: 1 })],
  fog: null, light: { sky: 0xb8c4ff, ground: 0x4a2a8a, soft: 1.9, key: 0xdfe8ff, back: '#8fd8ff', i: 2.2, edge: 1 }, bloom: 0.42, shade: '#24104f',
  body: [[0, cool], [1.5, cool], [1.9, pose(L.stand, A.face, { uL: [0.28, 0, 0.26], lL: [-0.72, 0, -0.42], hd: [0.18, 0, 0] })], [2.6, pose(L.stand, A.face, { uR: [-1.75, 0, 0.45], lR: [-1.9, 0, 0], uL: [0.28, 0, 0.26], lL: [-0.72, 0, -0.42], hd: [-0.1, 0, 0] })], [3.05, out(pose(L.float, A.offer, { hd: [-0.1, 0, 0] }))], [4.1, pose(L.float, A.offer, { uL: [-1.1, 0, 0.75], uR: [-1.1, 0, -0.75], hd: [-0.05, 0, 0] })], [4.45, pose(L.float, A.pray, { uL: [-1.3, 0, -0.3], lL: [-0.9, 0, 0], uR: [-1.3, 0, 0.3], lR: [-0.9, 0, 0] })], [4.95, pose(L.float, A.wind, { hd: [0, 0.5, 0] })], [5.2, snap(pose(L.lunge, A.point, H.proud, { uR: [-1.35, 0, -0.5], uL: [0.28, 0, 0.26], lL: [-0.72, 0, -0.42], hR: [-0.2, 0, 0], pos: [0, -0.06, 0] }))], [6.5, pose(L.lunge, A.point, H.proud, { uR: [-1.35, 0, -0.5], uL: [0.28, 0, 0.26], lL: [-0.72, 0, -0.42], hR: [-0.35, 0, 0], pos: [0, -0.06, 0] })]],
  path: [[0, 0, 0, 0, 0], [2.7, 0, 0, 0, 0], [3.3, 0, 0.55, 0, 0, 'out'], [6.5, 0, 0.7, 0, 0]],
  shots: [
    { t: 0, p: [-0.7, 1.3, -2.6], q: [-0.5, 1.45, -2.1], l: [0.1, 1.35, 4], f: 42 },
    { t: 1.15, p: [1.9, 0.5, 2.3], q: [1.5, 0.7, 2.1], l: [0, 1.2, 0.3], f: 40, r: -7 },
    { t: 1.85, on: 'head', p: [0.25, 0.05, 0.95], q: [0.1, 0.02, 0.72], l: [0, 0.02, 0], f: 30, e: 'out' },
    { t: 3, p: [0, 0.35, 4.6], q: [0, 0.8, 3.5], l: [0, 1.9, 0], m: [0, 1.75, 0], f: 48 },
    { t: 4.4, on: 'root', p: [-1.7, 1.3, 1.9], q: [-1.4, 1.35, 1.7], l: [0, 1.25, 0.4], f: 34, r: 6 },
    { t: 5.1, on: 'root', p: [-0.75, 0.75, 4.1], q: [-0.95, 0.95, 2.8], l: [0, 1.25, 0], f: 34, e: 'out' },
  ],
  build(S) {
    const foes = [[-0.9, 1.0, 1.5, 0], [0.8, 1.3, 1.6, 1], [0.05, 0.4, 2.1, 2], [-1.6, 0.4, 2.3, 1], [1.7, 0.5, 2.4, 0]].map(([x, y, z, k], i) => { const c = S.curse(k, x, y, z, 0.85, Math.PI + Math.atan2(x, z)); c.at = c.o.position.clone(); c.d = i * 0.07; return c; });
    S.tick(t => { for (const c of foes) { const k = Math.min(1, Math.max(0, (t - 0.25 - c.d) / 0.55)); c.o.position.copy(c.at).multiplyScalar(1 + (1 - k) ** 2 * 3.2); c.o.position.y = c.at.y + Math.sin(k * 3.14) * 0.9; if (k >= 1) { c.still = true; c.o.position.x += Math.sin(t * 60) * 0.006; } } });
    // as duas forças giram em volta dele, uma de cada mão, até virarem uma
    const orb = (c1, c2) => glow(S, SPH, c1, 0, -50, 0), m1 = energy('#e4f8ff', '#1667ff', 1.3), m2 = energy('#ffe0e0', '#ff1f3a', 1.3), m3 = energy('#f0e2ff', '#6a2bff', 1.5), [a, b, c] = [m1, m2, m3].map(m => { const o = new THREE.Mesh(SPH, m); o.visible = false; S.add(o); return o; }), hoops = [BLUE, RED, VIO].map(q => { const h = glow(S, HOOP, q, 0, 0, 0, 1, 0.8); h.visible = false; return h; });
    S.tick((t, dt) => {
      const on = t > 3 && t < 4.72; a.visible = b.visible = on; for (const m of [m1, m2, m3]) m.uniforms.t.value += dt * 3; const k = Math.min(1, (t - 3) / 0.35), j = Math.min(1, Math.max(0, (t - 4.2) / 0.5)) ** 2, mid = chest(S.p, 1.5).add(V(0, 0, 0.6));
      if (on) { a.position.copy(S.hand('handL')).add(V(0.1, 0.35, 0.1)).lerp(mid, j); b.position.copy(S.hand('handR')).add(V(-0.1, 0.35, 0.1)).lerp(mid, j); a.scale.setScalar(0.34 * k); b.scale.setScalar(0.34 * k); }
      c.visible = t > 4.7; if (c.visible) { const g = Math.max(0, t - 5.2), q = S.hand('handR'); c.position.copy(q).add(V(0.02, 0.02, 0.28 + g * 0)); c.scale.setScalar(t < 5.2 ? 0.16 : 0.3 + 1.05 * (1 - Math.exp(-g * 5))); if (t > 5.2) c.position.set(S.p.x + 0.35, S.p.y + 1.7, S.p.z - 1.5); }
      hoops.forEach((h, i) => { h.visible = t > 5.2; h.position.set(S.p.x + 0.35, S.p.y + 1.7, S.p.z - 1.5); h.scale.setScalar((1.55 + i * 0.12) * (1 - Math.exp(-(t - 5.2) * 4))); h.rotation.set(0.35 * Math.sin(t + i * 2), 0.35 * Math.cos(t * 1.3 + i * 2), 0); });
    });
    many(S, BOX, 40, i => [rand(9), rand(-3, 8), rand(-14, -3), rand(0.05, 0.3), rand(3), rand(3), 0, [0x3a2a7a, 0x6fd3ff, 0x24104f][i % 3]], {}); this.foes = foes;
  },
  beats: [
    [0.85, S => { S.slow(0.35, 0.35); for (let i = 0; i < 3; i++) S.fx.ring(chest(S.p, 1.1), BLUE, 0.4, 1.7 + i * 0.4, 0.5 + i * 0.1, { y: 0, normal: V(0, 0.1, 1) }); S.sound(2); }], [1.85, S => S.note('swish')],
    [2.5, S => { S.flash('#bfeaff', 0.6, 0.3); S.split(0.03); S.note('chime'); S.fx.burst(S.ch.boneWorld('head').add(V(0, 0.08, 0.15)), BLUE, 16, 2, 0.1, 0.5); }],
    [3.02, S => { S.cast(4); for (const c of S.script.foes) c.pop(VIO); S.lines(0.5, 0.4, '#bfe0ff'); S.shake(0.5); }], [4.7, S => { S.impact('#e9dcff', 3); S.split(0.05); S.fx.ball(chest(S.p, 1.5).add(V(0, 0, 0.6)), '#ffffff', VIO, 0.2, 1.4, 0.4); }],
    [5.2, S => { S.flash('#e4d4ff', 0.95, 0.35); S.sound(4); S.note('boom'); S.shake(1); S.split(0.06); S.lines(0.9, 0.7, '#efe4ff'); rays(S.fx, V(0.3, 2.4, -1.5), 26, 6, 0.7, { c: VIO, c2: '#ffffff', w: 1.6 }); }],
  ],
};
