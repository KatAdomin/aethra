// Uma Palavra: neve, silêncio, o zíper desce, e basta uma palavra. Depois, o lanche.
import { THREE, V, rand, pose, L, A, H, out, snap, CLOUDS, STARS, chest, rays, wave, many, tree, label, drift, built, BALL, CONE, BOX, spray, clampK, FRONT } from '../kit.js';
const SUN = '#ffd34a', PINK = '#ff8ad0', VIO = '#6d3fd1';
const TRI = new THREE.CylinderGeometry(0.5, 0.5, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), SNACK = [[TRI, 0xfffdf4, 0, 0, 0, [1, 1.04, 0.36]], [TRI, 0xfffdf4, 0, 0.02, 0, [0.88, 0.92, 0.44]], [BOX, 0x1f3326, 0, -0.14, 0, [0.34, 0.26, 0.47]], [BALL, 0xff8a5a, 0, 0.22, 0.2, [0.08, 0.07, 0.05]]];
export default {
  title: 'Uma Palavra', time: 6.4, sky: ['#7a9ad8', '#c8d8f6', '#fff0f4'], paint: [CLOUDS('#ffffff', 0, 0.6, { cover: 0.5, o: 0.8 })], floor: 0xf2f4ff, fog: ['#eef2ff', 10, 46],
  light: { sky: 0xffffff, ground: 0xb8c0e8, soft: 2, key: 0xfff0e0, i: 2, back: '#ffffff', edge: 0.8 }, shade: '#5a4a9a', type: ['#fffdf4', '#ffd34a', '#2c1f5a'], bloom: 0.12,
  body: [[0, pose(L.stand, A.pockets, { hd: [0.15, 0, 0] })], [0.8, pose(L.stand, A.pockets, { hd: [0.1, 0, 0] })], [1.25, pose(L.stand, A.chin, { uL: [0.28, 0, 0.26], lL: [-0.72, 0, -0.42] })], [1.95, pose(L.stand, A.chin, { uR: [-0.5, 0.75, -0.1], lR: [-1.75, 0, 0], uL: [0.28, 0, 0.26], lL: [-0.72, 0, -0.42] })], [2.5, pose(L.wide, A.back, { ch: [-0.25, 0, 0], hd: [-0.25, 0, 0], sp: [-0.1, 0, 0] })], [2.85, snap(pose(L.lunge, A.back, { ch: [0.35, 0, 0], sp: [0.15, 0, 0], hd: [-0.35, 0, 0] }))], [3.9, pose(L.lunge, A.back, { ch: [0.32, 0, 0], sp: [0.15, 0, 0], hd: [-0.32, 0, 0] })], [4.4, pose(L.stand, A.pockets, { uR: [-1.1, 0, -0.35], lR: [-0.7, 0, 0], hR: [0.8, 0, 0], hd: [-0.35, 0, 0] })], [5.0, snap(pose(L.lean, A.pockets, { uR: [-0.95, 0, -0.55], lR: [-1.25, 0, 0], hR: [0.9, 0, 0], uL: [-1.35, 0, 0.55], lL: [-1.35, 0, 0], hd: [0.02, 0.05, 0.16] }))], [6.4, pose(L.lean, A.pockets, { uR: [-0.95, 0, -0.55], lR: [-1.25, 0, 0], hR: [0.9, 0, 0], uL: [-1.35, 0, 0.55], lL: [-1.35, 0, 0], hd: [0, 0.05, 0.2] })]],
  shots: [
    { t: 0, p: [3.4, 1.1, 3.2], q: [2.6, 1.15, 2.6], l: [0, 1.05, 1.2], f: 38 }, { t: 1.15, on: 'head', p: [0.3, 0.06, 0.86], q: [0.12, 0.05, 0.6], l: [0, 0.05, 0], f: 34 }, { t: 2.2, p: [0, 1.2, 2.8], q: [0, 1.35, 1.7], l: [0, 1.4, 0], f: 42, e: 'in' },
    { t: 2.8, p: [1.9, 1.4, -2.2], q: [2.4, 1.7, -3.2], l: [0, 1.3, 4], f: 54, r: -6, e: 'out' }, { t: 3.55, p: [-2.5, 0.8, 6.4], q: [-2.8, 0.9, 6.9], l: [0.2, 1.2, 3.8], f: 46, r: 5 }, { t: 4.2, p: [-0.5, 1.0, 3.3], q: [-0.4, 1.1, 2.6], l: [0, 1.25, 0], f: 36, e: 'out' },
  ],
  build(S) {
    for (const [x, z, s] of [[-5, -5, 1.4], [6, -7, 1.8], [-9, -9, 2], [10, -3, 1.6], [2.5, -11, 1.9]]) tree(S, x, z, s, 0xffffff, 0x5a5068); many(S, BALL, 30, i => { const a = i / 30 * 6.283, r = rand(9, 20); return [Math.sin(a) * r, -0.3, Math.cos(a) * r, [rand(1.5, 4), rand(0.4, 1.3), rand(1.5, 4)]]; }, { color: 0xffffff }); drift(S, 'snow', ['#ffffff', '#e8f0ff'], { rate: 34, r: 8, size: 0.1, vy: -0.8 });
    this.foes = [[0, 0, 4.2, 0], [-1.7, 0, 5, 1], [1.8, 0.2, 4.8, 2], [0.4, 1.5, 5.6, 1], [-3, 0, 6.2, 0], [3.2, 0, 6.4, 2]].map(([x, y, z, k]) => { const c = S.curse(k, x, y, z, 1.1, Math.PI); c.at = z; return c; }); S.tick(t => { for (const c of this.foes) if (!c.still) c.o.position.z = c.at + Math.max(0, 2.6 - t) * 1.6; });
    this.word = label(S, 'EXPLODAM!', 0, 1.6, 1, 1.5, { color: SUN, edge: '#4a1f8a' }); const w = this.word, W = w.userData.w; w.visible = false; S.tick(t => { w.visible = t > 2.85 && t < 4; const k = clampK(t, 2.85, 3.2); w.position.z = 0.8 + k * 2.6; w.scale.set(W * (0.2 + k * 0.9), 1.5 * (0.2 + k * 0.9), 1); w.rotation.y = t > 3.5 ? -0.5 : Math.PI + 0.35; w.position.y = 2 + k * 0.6; });
    const bun = built(S, SNACK, 0, -9, 0, 0.3, 0x2a2a28); bun.castShadow = true; S.tick(t => { if (t < 4.25) return; const h = S.hand('handR'), k = Math.min(1, (t - 4.25) / 0.55); bun.position.set(h.x, h.y + 0.17 + (1 - k * k) * 2.2, h.z + 0.05); bun.rotation.set(0, 0.2, (1 - k) * 6); });
  },
  beats: [
    [1.3, S => S.note('tick')], [1.6, S => { S.note('swish', 0.6); S.fx.gather(S.p, 1, [SUN, PINK], 1.6); }], [2.5, S => S.cast(4)],
    [2.86, S => { S.impact('#ffd34a', 3); S.split(0.06); S.shake(1); S.note('boom'); const m = S.ch.boneWorld('head').add(V(0, -0.05, 0.2)); for (let i = 0; i < 6; i++) S.fx.later(i * 0.07, () => wave(S.fx, m, FRONT, [SUN, PINK, '#ffffff'][i % 3], 0.2, 4.5, 0.8, { move: 6 })); S.lines(0.7, 0.6, '#ffffff'); for (const c of S.script.foes) c.still = true; }],
    ...[0, 1, 2, 3, 4, 5].map(i => [3.45 + i * 0.09, S => { const c = S.script.foes[i], p = c.o.position; if (!i) S.impact('#ff8ad0', 2); c.pop(PINK); S.fx.ball(p, '#fff6d0', PINK, 0.2, 1.8, 0.35); S.sound('hit'); spray(S, 'spark', p, 10, [SUN, PINK, '#ffffff'], { v: 5 }); S.shake(0.35); }]),
    [4.8, S => { S.note('chime'); spray(S, 'star', S.hand('handR').add(V(0, 0.2, 0)), 14, [SUN, PINK, '#fff'], { v: 2.4, up: 1.5, grav: 2, size: 0.14 }); }],
  ],
};
