// Meteoro: a cabeça ferve, a cratera responde, e o céu cai em cima de tudo.
import { THREE, V, rand, pose, L, A, H, out, fast, snap, CLOUDS, DISK, BRUSH, STARS, chest, rays, rocks, many, CONE, CYL, drift, built, rubble, jet, spray, clampK, glow, SPH, energy } from '../kit.js';
import { boulder } from '../../effects/character16.js';
const FIRE = '#ff7a1f', GOLD = '#ffe08a', RED = '#ff3b08';
export default {
  title: 'Meteoro', time: 6.4, sky: ['#1a0408', '#7a1608', '#ff8a2a'], paint: [CLOUDS('#2a0808', 0.02, 0.8, { cover: 0.48, scale: 2.2, speed: 0.06 }), BRUSH('#ffb02a', 1.6, 0.66, 0.6, 0.6), STARS(0.99, '#ffd08a', 40)], floor: 0x3a1a1a, fog: ['#c8401a', 12, 60],
  light: { sky: 0xffd8b8, ground: 0xc04a1a, key: 0xffd8a0, back: '#ffb04a', edge: 1.1 }, shade: '#3a0404', type: ['#fff4d0', '#ff5a10', '#1f0604'], bloom: 0.4,
  body: [[0, pose(L.wide, A.crossed, { hd: [0.1, 0, 0] })], [0.9, pose(L.wide, A.crossed, { hd: [0.05, 0, 0] })], [1.4, out(pose(L.wide, A.offer, { hd: [-0.15, 0, 0], uL: [-0.5, 0, 0.8], uR: [-0.5, 0, -0.8] }))], [2.2, pose(L.wide, A.up, H.up)], [3.5, pose(L.wide, A.up, H.up, { ch: [-0.25, 0, 0] })], [3.75, fast(pose(L.low, A.smash, { hd: [-0.2, 0, 0] }))], [4.6, pose(L.low, A.smash, { hd: [-0.2, 0, 0] })], [5.1, snap(pose(L.wide, { uR: [-1.0, 0, -0.55], lR: [-1.35, 0, 0], hR: [0.7, 0, 0], uL: [0.45, 0, 0.62], lL: [-1.55, 0, -0.9], ch: [-0.12, 0.12, 0], hd: [-0.08, 0, 0.1] }))], [6.4, pose(L.wide, { uR: [-1.05, 0, -0.58], lR: [-1.3, 0, 0], hR: [0.7, 0, 0], uL: [0.45, 0, 0.62], lL: [-1.55, 0, -0.9], ch: [-0.15, 0.12, 0], hd: [-0.1, 0, 0.13] })]],
  shots: [
    { t: 0, p: [1.4, 0.4, 3], q: [1.1, 0.5, 2.6], l: [0, 1.05, 0], f: 40, r: -5 }, { t: 0.95, on: 'head', p: [0.35, 0.1, 1.1], q: [0.2, 0.16, 0.85], l: [0, 0.1, 0], f: 40 }, { t: 1.8, p: [-0.6, 0.2, 2.4], q: [-0.5, 0.15, 2.9], l: [0, 1.6, 0], m: [0, 3.6, -1], f: 56 }, { t: 3.1, p: [3.4, 1.0, 5], q: [3.6, 1.2, 5.4], l: [0, 2.2, -3], f: 56, r: 6 },
    { t: 3.95, p: [0, 1.2, 8], q: [0, 1.4, 9], l: [0, 2, -4], f: 54 }, { t: 4.85, p: [-0.6, 0.45, 3.9], q: [-0.5, 0.6, 3.1], l: [0, 1.05, 0], f: 42, e: 'out' },
  ],
  build(S) {
    rocks(S, 26, 7, 15, 0x2a1214, 2.4); many(S, CONE, 7, i => [(i - 3) * 9 + rand(2), 4.2, -26 - rand(5), [rand(6, 9), rand(8, 13), rand(6, 9)], 0, 0, 0, i % 2 ? 0x2a0c10 : 0x3a1014]);
    // rachaduras de lava no chão
    many(S, CONE, 34, i => { const a = i / 34 * 6.283 + rand(0.1), r = rand(1.4, 7); return [Math.sin(a) * r, 0.02, Math.cos(a) * r, [rand(0.05, 0.13), rand(0.8, 2), 0.02], 0, Math.PI / 2, 0, i % 3 ? 0xff7a1f : 0xffd06a]; }, { glow: true }).rotation.y = 0.2; drift(S, 'ember', [FIRE, GOLD, RED], { rate: 34, r: 6, vy: 1.3, grav: -0.4, size: 0.12, h: 3 });
    const m = this.met = boulder(2.6, 1.5); S.add(m); S.tick((t, dt) => { m.visible = t > 1.9 && t < 3.98; const k = clampK(t, 1.9, 3.5) * 0.45 + Math.max(0, Math.min(1, (t - 3.72) / 0.26)) ** 2 * 0.55; m.position.set(4 - k * 4.4, 17 - k * 15.6, -14 + k * 8.5); m.rotation.x += dt * 1.6; m.rotation.y += dt; if (m.visible) for (let i = 0; i < 4; i++) S.fx.glow.add(m.position.x + rand(1.6), m.position.y + rand(1.6), m.position.z + rand(1.6), 2, 4, -1, new THREE.Color(i % 2 ? FIRE : GOLD), rand(0.7, 1.6), 0.7); });
    S.tick(t => { if (t > 0.7 && t < 6.4) { const h = S.ch.boneWorld('head'); for (let i = 0; i < (t > 0.95 && t < 1.8 ? 3 : 1); i++) S.fx.flakes('ember').add(h.x + rand(0.05), h.y + 0.26, h.z, rand(0.7), rand(1.5, 4), rand(0.7), i % 2 ? FIRE : GOLD, rand(0.08, 0.16), 0.8, { grav: 5 }); } });
  },
  beats: [
    [1.0, S => { S.sound(3); S.note('boom', 0.5); S.shake(0.5); const h = S.ch.boneWorld('head').add(V(0, 0.3, 0)); spray(S, 'ember', h, 46, [FIRE, GOLD, RED], { v: 2.4, up: 6, grav: 8, size: 0.16 }); }], [1.9, S => { S.cast(4); S.note('ult'); S.flash('#ff9a3a', 0.5); }], ...[2.3, 2.7, 3.1].map((t, i) => [t, S => { S.shake(0.35); S.sound(2); jet(S.fx, V([-3, 3.4, -4.4][i], 0, -3 - i), 0.5, 5, 0.8, '#fff0b0', RED); }]), [3.55, S => S.slow(0.35, 0.2)],
    [3.98, S => { const p = V(-0.4, 0.6, -6); S.impact('#ff7a1f', 5); S.split(0.08); S.sound('land'); S.note('boom', 1.2); S.shake(1.4); S.fx.ball(p, '#fff6d0', RED, 1, 9, 0.9); S.fx.ring(V(0, 0.1, -6), GOLD, 1, 16, 0.9); S.fx.ring(V(0, 0.1, -6), RED, 1, 11, 0.8); rubble(S.fx, V(0, 0, -5), 6, 40, 3, 0x3a1a18); rays(S.fx, p, 26, 9, 0.6, { c: FIRE, c2: GOLD, w: 2 }); S.lines(1, 0.7, '#ffe8b0'); for (let i = 0; i < 6; i++) S.fx.later(0.05 + i * 0.05, () => jet(S.fx, V((i - 2.5) * 2.1, 0, -5 - (i % 2) * 2), 0.9, rand(6, 9), 1.9, '#fff0b0', RED)); }],
    [5.05, S => { S.flash('#ffd08a', 0.45); S.note('stamp'); spray(S, 'ember', S.hand('handR'), 20, [FIRE, GOLD], { v: 2, up: 2 }); for (let i = 0; i < 5; i++) jet(S.fx, V((i - 2) * 3, 0, -5), 0.6, rand(4, 7), 2.6, '#fff0b0', RED); }],
  ],
  last(S) { const h = S.hand('handR'); S.fx.ball(h.add(V(0, 0.28, 0.05)), '#fff6d0', RED, 0.24, 0.3, 9); },
};
