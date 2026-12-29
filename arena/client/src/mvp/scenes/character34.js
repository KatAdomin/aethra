// Um Corte, Um Passo: lua cheia, uma pétala que cai devagar, e um saque que só se vê depois.
import { THREE, V, rand, pose, L, A, H, out, even, fast, snap, DISK, CLOUDS, BRUSH, STARS, chest, rays, many, tree, BOX, CYL, built, spray, drift, clampK, glow, QUAD, streak, HOOP, flat, clay, torii } from '../kit.js';
import { slips, cut } from '../../effects/character34.js';
const BLUE = '#7fb4ff', ICE = '#eaf4ff', iai = { uL: [-0.15, 0.3, 0.2], lL: [-1.25, 0, 0], uR: [-0.75, 0.95, -0.05], lR: [-1.35, 0, 0], ch: [0.3, 0.45, 0], hd: [0.05, -0.4, 0] };
export default {
  title: 'Um Corte, Um Passo', time: 6.4, arm: true, sky: ['#101a4a', '#3450a8', '#c0b0f0'], paint: [DISK(180, 17, 0.15, '#f8fbff', '#b0c8ff', { halo: 0.45 }), STARS(0.985, '#ffffff', 60), CLOUDS('#7a90e0', 0, 0.5, { cover: 0.52, scale: 2.2 }), BRUSH('#e8b8f0', 1.4, 0.66, 0.4)], floor: 0x5a6ab0, fog: ['#a8a0e0', 12, 52],
  light: { sky: 0xeef4ff, ground: 0x6a6ab8, key: 0xf0f4ff, back: '#c8dcff', edge: 1.1 }, shade: '#1a2468', type: ['#ffffff', '#5a9aff', '#121c48'], bloom: 0.32,
  body: [[0, pose(L.stand, { ...iai, ch: [0.05, 0.15, 0], hd: [0.25, -0.1, 0] })], [1.0, pose(L.stand, { ...iai, ch: [0.05, 0.15, 0], hd: [0.25, -0.1, 0] })], [1.6, out(pose(L.low, iai))], [2.9, even(pose(L.low, iai, { ch: [0.38, 0.5, 0], pos: [0, -0.36, 0] }))], [3.02, fast(pose(L.lunge, A.cutOut, { hd: [0, -0.2, 0] }))], [4.0, pose(L.lunge, A.cutOut, { hd: [0, -0.2, 0] })], [4.4, pose(L.stand, { uL: [-0.15, 0.3, 0.2], lL: [-1.25, 0, 0], uR: [-0.9, 0.5, -0.35], lR: [-1.5, 0, 0], ch: [0.05, 0.2, 0], hd: [0.2, -0.15, 0] })], [4.72, fast(pose(L.stand, { ...iai, ch: [0.12, 0.3, 0], hd: [0.3, -0.2, 0] }))], [5.3, snap(pose(L.lean, { uR: [-0.55, 0, -0.85], lR: [-0.5, 0, 0], hR: [-0.2, 0, 0], uL: [-0.15, 0.2, 0.3], lL: [-1.15, 0, 0], ch: [0, 0.15, 0], hd: [0.02, -0.1, 0.08] }))], [6.4, pose(L.lean, { uR: [-0.6, 0, -0.92], lR: [-0.45, 0, 0], hR: [-0.2, 0, 0], uL: [-0.15, 0.2, 0.32], lL: [-1.1, 0, 0], ch: [-0.03, 0.17, 0], hd: [-0.02, -0.12, 0.12] })]],
  path: [[0, 0, 0, -3, 0], [2.95, 0, 0, -3, 0], [3.05, 0, 0, 3, 0, 'lin'], [4.95, 0, 0, 3, 0], [4.96, 0, 0, 0, 0, 'lin'], [6.4, 0, 0, 0, 0]],
  shots: [
    { t: 0, p: [0, 1.5, 4.6], q: [0, 1.4, 3], l: [0, 1.6, -3], f: 42 }, { t: 1.45, p: [-0.5, 0.95, -0.4], q: [-0.35, 0.95, -0.8], l: [0.1, 0.95, -3], f: 38, r: 4 }, { t: 2.2, on: 'head', p: [0.55, -0.03, 0.85], q: [0.4, -0.02, 0.68], l: [0, 0, 0], f: 34 }, { t: 2.94, p: [5.4, 1.1, 0], q: [5.6, 1.1, 0.1], l: [0, 1.1, 0], f: 58 },
    { t: 3.55, p: [0.7, 1.3, 5.4], q: [0.5, 1.35, 5.1], l: [0, 1.3, 0], f: 46 }, { t: 4.96, p: [-0.6, 0.4, 3.9], q: [-0.5, 0.55, 3.1], l: [0, 1.2, 0], f: 42, e: 'out' },
  ],
  build(S) {
    for (const [x, z, s] of [[-5.4, -5.5, 2.4], [5.6, -7, 2.6], [-8.5, -10, 2.4], [9.5, -11, 2.6], [-6.4, 5, 2]]) tree(S, x, z, s, 0xff9ad0, 0x4a3a6a); torii(S, 0, -9, 2.2, 0xd8434f, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { built(S, [[CYL, 0x8a92c8, 0, 0.5, 0, [0.11, 1, 0.11]], [BOX, 0x8a92c8, 0, 1.25, 0, [0.42, 0.5, 0.42]], [BOX, 0x6a72a8, 0, 1.6, 0, [0.66, 0.14, 0.66]]], s * 2.5, 0, -7.6 + i * 3); glow(S, BOX, '#ffe0a0', s * 2.5, 1.25, -7.6 + i * 3, [0.44, 0.26, 0.44]); }
    drift(S, 'petal', ['#ffc8e8', '#ffffff', '#ff9ad0'], { rate: 13, size: 0.13, wind: [0.5, 0.2] });
    // a pétala que ele espera: cai, e se parte em duas
    const P = [[0, -0.14], [0.1, -0.04], [0.08, 0.1], [0, 0.07], [-0.08, 0.1], [-0.1, -0.04]], hp = [-1, 1].map(s => { const m = glow(S, flat(P.map(([x, y]) => [Math.max(0, x * s) * s, y])), '#ffb0dc', 0, -9, 0, 1.2); m.material.side = THREE.DoubleSide; return m; }); S.tick(t => { const k = clampK(t, 0.2, 2.95), g = Math.max(0, t - 3.6), y = 3 - k * 1.7; hp.forEach((m, i) => { const s = i * 2 - 1; m.visible = t < 4.5; m.position.set(Math.sin(t * 1.7) * 0.2 * (1 - k) + s * g * 0.35, Math.max(0.05, y - g * 0.9), -0.7); m.rotation.set(-0.3 + g * 2, 0, Math.sin(t * 1.7) * 0.4 * (1 - k) + s * g * 2); }); });
    const c1 = glow(S, HOOP, BLUE, 0, 0.04, -3, 0.1), c2 = glow(S, HOOP, ICE, 0, 0.05, -3, 0.1); S.tick(t => { const k = clampK(t, 1.55, 2.1), on = t > 1.5 && t < 3.02; [c1, c2].forEach((c, i) => { c.visible = on; c.rotation.x = Math.PI / 2; c.scale.setScalar((i ? 1.75 : 2) * k + 0.01); }); });
    this.foes = [[-0.9, 0, -0.9, 0], [0.8, 0, 0.2, 1], [-0.5, 0, 1.3, 2]].map(([x, y, z, k]) => { const c = S.curse(k, x, y, z, 1.05, Math.PI); c.o.visible = false; return c; }); S.tick(t => { for (const c of this.foes) if (c.live) c.o.visible = t > 2.9; });
    // depois: a lua inteira atravessada por um risco
    const mk = [ICE, BLUE].map((c, i) => { const m = glow(S, BOX, c, 0, 3.2, -7.5, 0.01); m.rotation.z = 0.38; m.k = i ? 0.09 : 0.035; m.position.z -= i * 0.05; return m; }); S.tick(t => { const k = clampK(t, 5.05, 5.25); mk.forEach(m => { m.visible = t > 5.05; m.scale.set(22 * k + 0.01, m.k, 0.01); }); });
  },
  beats: [
    [0.6, S => S.note('tick', 0.4)], [1.6, S => { S.sound(1); S.note('stamp', 0.4); S.fx.ring(V(0, 0.05, -3), BLUE, 0.3, 3, 0.6); }], [2.5, S => S.note('tick')],
    [3.0, S => { S.sound(0); S.sound('strike'); S.note('swish'); S.split(0.06); S.after(BLUE, 0.6); S.flash('#ffffff', 0.9, 0.18); cut(S.fx, V(0, 1.1, 0), V(0, 0, 1), 9, 0.05, 0.6, ICE); }], [3.12, S => { S.impact('#7fb4ff', 5); S.slow(0.22, 0.4); }],
    [4.72, S => { S.note('chime'); S.note('stamp', 0.8); S.shake(0.9); S.sound(3); S.script.foes.forEach((c, i) => { const p = c.o.position.clone().add(V(0, 0.9, 0)); streak(S, p, 0.5 - i * 0.6, 7, '#ffffff', 0.07, 0.4); streak(S, p, 0.5 - i * 0.6, 7, BLUE, 0.16, 0.4); slips(S.fx, p, V(0, 1, 0.4), 14, 7); c.pop(BLUE); }); spray(S, 'petal', V(0, 1, 0), 60, ['#ffc8e8', '#fff', BLUE], { v: 5, up: 2, size: 0.15, life: 2.4, sway: 1, grav: 1 }); }],
    [5.08, S => { S.sound(4); S.flash(ICE, 0.7, 0.3); S.split(0.04); S.shake(0.3); }],
  ],
};
