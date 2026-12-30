// Fundo das Sombras: um sinal de mão diante da lua, a sombra engole o chão e as feras saem dela; por último, o colosso.
import { V, rand, col, pose, L, A, H, out, snap, STARS, DISK, CLOUDS, chest, rays, rocks, tree, many, CONE, clampK } from '../kit.js'; import { loadCreature } from '../../character.js';
const INK = '#0c0a1f', TEAL = '#37d6c4', MAIN = '#6b78ff', sign = { uL: [-0.95, -0.82, 0.1], lL: [-1.55, 0, 0], hL: [0.5, 0, 0], uR: [-0.95, 0.82, -0.1], lR: [-1.55, 0, 0], hR: [0.5, 0, 0] };
export default {
  title: 'Fundo das Sombras', time: 6.3, sky: ['#060818', '#152050', '#3a4a8f'], paint: [STARS(0.985, '#cfe0ff', 60), DISK(180, 17, 0.34, '#e8f0ff', '#8fa8ff', { halo: 0.7 }), CLOUDS('#24306b', 0, 0.35, { cover: 0.5 })], floor: 0x2a3560, fog: ['#27336e', 12, 60],
  light: { sky: 0xb8c8ff, ground: 0x2a2f6a, key: 0xdfe8ff, i: 2.4, back: '#9fc0ff', edge: 1 }, shade: '#0c0a1f', type: ['#eef4ff', '#6b78ff', '#07061a'],
  body: [[0, pose(L.stand, sign, H.down)], [0.9, pose(L.stand, sign, H.down)], [1.25, out(pose(L.stand, sign, { uL: [-1.15, -0.82, 0.1], uR: [-1.15, 0.82, -0.1], hd: [0.02, 0, 0] }))], [1.95, pose(L.stand, sign)], [2.2, snap(pose(L.low, sign, { hp: [0.3, 0, 0], hd: [-0.35, 0, 0], ch: [0.25, 0, 0] }))], [3, pose(L.low, A.back, H.up, { hp: [0.35, 0, 0], ch: [0.2, 0, 0] })], [4.4, pose(L.low, A.back, H.up, { hp: [0.35, 0, 0], ch: [0.2, 0, 0] })], [4.9, snap(pose(L.low, H.up, { hp: [0.28, 0.2, 0], ch: [0.18, 0, 0], uL: [-0.5, 0, 0.55], lL: [-0.4, 0, 0], hL: [0.6, 0, 0], uR: [-1.25, 0, -0.55], lR: [-0.35, 0, 0], hR: [-0.6, 0, 0] }))], [6.3, pose(L.low, H.up, { hp: [0.28, 0.2, 0], ch: [0.2, 0, 0], uL: [-0.5, 0, 0.6], lL: [-0.4, 0, 0], hL: [0.6, 0, 0], uR: [-1.35, 0, -0.6], lR: [-0.3, 0, 0], hR: [-0.7, 0, 0] })]],
  shots: [
    { t: 0, p: [0.35, 1.25, 1.7], q: [0.2, 1.3, 1.3], l: [0, 1.4, 0], f: 34 }, { t: 1.2, on: 'handL', p: [0.05, 0.05, 0.85], q: [0, 0.1, 0.55], l: [-0.05, 0.08, 0], f: 34, e: 'out' },
    { t: 1.95, p: [0.5, 5.2, 3.2], q: [0.3, 6.6, 3.6], l: [0, 0, 0.2], f: 46, r: -8, s: 6 }, { t: 3, p: [1.1, 0.35, 5.2], q: [0.6, 0.3, 4.6], l: [0, 0.95, 0], f: 50 }, { t: 3.85, p: [-3.6, 0.9, 2.6], q: [-3.4, 1, 3.2], l: [0.6, 0.9, 5.2], m: [0.6, 1, 6], f: 44, r: 6 },
    { t: 4.7, p: [-0.9, 0.35, 4.6], q: [-0.75, 0.5, 3.7], l: [0, 1.15, 0], f: 42, e: 'out' },
  ],
  build(S) {
    loadCreature('general').catch(() => {});
    rocks(S, 18, 9, 17, 0x1c2450, 2.2); for (const [x, z, s] of [[-7, -8, 1.8], [7.5, -9, 2.1], [-11, -5, 2.3], [12, -4, 2]]) tree(S, x, z, s, 0x141a3c, 0x0f1330, true);
    this.prey = [[0.4, 0, 6.2, 1], [-1.6, 0, 6.8, 0], [2, 0, 7, 2]].map(([x, y, z, k]) => S.curse(k, x, y, z, 1.05, Math.PI)); const spikes = many(S, CONE, 26, () => [0, -9, 0, 0.01], { color: 0x15122c, emissive: 0x100e2c }), P = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283, r = rand(3.2, 6.5); return [Math.sin(a) * r, Math.cos(a) * r, rand(1.6, 4.4), rand(0.3), rand(0.4)]; });
    S.tick(t => { P.forEach(([x, z, h, a, d], i) => { const k = z > 1.5 ? 0 : clampK(t, 4.55 + d * 0.3, 5 + d * 0.3); spikes.userData.set(i, x, h * k / 2 - 0.1, z - 1.6, [0.34, h * k + 0.01, 0.34], 0, a, a); }); spikes.userData.flush(); });
    S.tick((t, dt) => { for (const e of this.pack || []) { if (t > 3 && t < 4.6) { e.tz += dt * 5.4; e.tx += (e.go - e.tx) * dt * 3; } if (Math.random() < dt * 20) S.fx.dark.add(e.o.position.x, 0.3, e.o.position.z, 0, 1, 0, col(INK), 0.5, 0.6, 0, 1, 0.7); } });
  },
  beats: [
    [0.5, S => S.note('tick')], [1.25, S => { S.cast(2); S.split(0.02); }], [2.2, S => { S.flash('#0c0a1f', 0.8, 0.35); S.fx.disc(S.p, INK, 9, 5, { o: 0.94, dark: true, grow: 0.12 }); S.sound(4); S.note('boom', 0.7); S.shake(0.7); S.fx.ring(S.p, TEAL, 0.4, 9, 0.8); S.fx.ring(S.p, MAIN, 0.4, 6, 0.6); S.fx.burst(S.p, INK, 50, 7, 0.8, 0.9, { dark: true, up: 3, alpha: 0.9 }); }],
    [2.9, S => { const T = S.script; T.pack = [[-1.3, 0.2, -1.5], [1.35, 0.1, 1.9]].map(([x, z, go], i) => Object.assign(S.ent('hound', x, 0, z, 0), { go: i ? 1.7 : 0.2 })); S.sound(2); S.shake(0.4); }], [3.3, S => S.lines(0.6, 0.9, '#b8c8ff')],
    [4.15, S => { S.impact('#7ff0e0', 3); S.sound('bite'); for (const c of S.script.prey) c.pop(TEAL); rays(S.fx, V(0.3, 1, 6), 16, 4, 0.4, { c: TEAL, c2: '#ffffff' }); }],
    [4.7, S => { const T = S.script, p = T.pack; for (const e of p) { e.life = -1; S.fx.ents.forEach((v, k) => v === e && (S.fx.ents.delete(k), S.fx.endEntity(e))); } T.pack = [[-1.35, 0.35, 0.15], [1.45, 0.2, -0.2]].map(([x, z, y]) => Object.assign(S.ent('hound', x, 0, z, y), { go: x })); const big = S.ent('general', 0.15, 0, -2.5, 0); big.bar.g.visible = big.mark.visible = false; S.fx.disc(S.p, INK, 7, 5, { o: 0.92, dark: true }); S.fx.ring(S.p, TEAL, 0.5, 6, 0.6); S.note('boom'); S.shake(0.8); S.flash('#6b78ff', 0.4); }],
  ],
};
