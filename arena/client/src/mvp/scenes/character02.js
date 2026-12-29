// Faísca Negra: corre na direção de uma maldição enorme, desvia por baixo e acerta o soco com a energia no mesmo instante.
import { THREE, V, rand, basic, pose, running, L, A, H, out, fast, snap, CLOUDS, DISK, BRUSH, chest, rays, bits, rubble, heading, skyline, drift, flat, sign } from '../kit.js';
const RED = '#ff2a3a', BLACK = '#0a0508', HOT = '#ff5a4d';
const ZIG = [0, 1, 2].map(i => flat([[-0.04, 0.5], [0.12, 0.5], [0.02, 0.2 + i * 0.05], [0.16, 0.2], [-0.02, -0.12], [0.1, -0.12], [-0.12, -0.55], [-0.02, -0.18], [-0.13, -0.18], [-0.02, 0.1], [-0.12, 0.1]]));
export default {
  title: 'Faísca Negra', time: 5.9, sky: ['#2a3f8f', '#ff9a5a', '#ffd9a0'], paint: [DISK(0, 9, 0.24, '#fff0c8', '#ffb45a', { halo: 0.8 }), CLOUDS('#ff6f5a', 0.05, 0.6, { cover: 0.52, scale: 2.4 }), BRUSH('#ffe6b8', 1.6, 0.62, 0.5)], floor: 0xc98a6a, fog: ['#ffb98a', 16, 70],
  light: { sky: 0xffd9c0, ground: 0xa8604a, key: 0xffe0b0, from: [3, 4, -4], behind: [-2, 3, 5], back: '#ffd0a0', edge: 0.9 }, shade: '#5a1020', type: ['#fff4e4', '#ff4a42', '#1a0a14'],
  body: [...running(0, 9), [1.55, out(pose(L.low, A.guard, H.up, { hp: [0.2, 0.5, 0] }))], [2.05, pose(L.low, A.wind, H.up, { hp: [0.15, -0.3, 0] })], [2.75, pose(L.lunge, A.wind, { hd: [-0.1, 0.6, 0], pos: [0, -0.24, -0.05] })], [2.9, fast(pose(L.lunge, A.punch, { hd: [-0.1, -0.5, 0] }))], [3.75, pose(L.lunge, A.punch, { hd: [-0.1, -0.5, 0] })], [4.2, pose(L.wide, A.crossed)], [4.75, snap(pose(L.lunge, A.punch, { uR: [-1.5, 0, -0.42], ch: [0.05, 0.6, 0], hd: [0.02, -0.75, 0.06], tL: [-0.8, 0, 0.2], kL: [0.8, 0, 0], pos: [0, -0.14, 0] }))], [5.9, pose(L.lunge, A.punch, { uR: [-1.5, 0, -0.42], ch: [0.05, 0.66, 0], hd: [0.02, -0.8, 0.06], tL: [-0.8, 0, 0.2], kL: [0.8, 0, 0], pos: [0, -0.15, 0] })]],
  path: [[0, 0, 0, -9, 0], [1.45, 0, 0, -0.4, 0, 'lin'], [1.8, 0.25, 0, 0.1, 0, 'out'], [2.8, 0, 0, 0.2, 0], [2.92, 0, 0, 0.9, 0, 'out'], [3.9, 0, 0, 0.9, 0], [4.3, 0, 0, 0.9, 0]],
  shots: [
    { t: 0, on: 'root', p: [0.9, 0.35, 2.5], q: [0.5, 0.45, 2.1], l: [0, 1.15, 0], f: 48, r: -5, grip: 30 }, { t: 0.85, on: 'root', p: [-1.9, 0.9, 0.2], q: [-1.7, 0.9, 0.5], l: [0, 0.95, 0.6], f: 40, grip: 30 },
    { t: 1.45, p: [2.6, 0.45, -1.8], q: [2.3, 0.5, -1.4], l: [0.2, 1.4, 1.4], f: 50, r: 5 }, { t: 2.2, on: 'handR', p: [-0.5, 0.35, -0.9], q: [-0.35, 0.22, -0.65], l: [0.05, 0, 0.3], f: 36 },
    { t: 2.86, p: [-2.6, 1.2, 1.9], q: [-3.2, 1.3, 2.1], l: [0, 1.25, 1.6], f: 42, e: 'out' }, { t: 3.95, p: [-0.9, 0.95, 3.7], q: [-0.55, 1.05, 3.0], l: [0, 1.2, 0.9], f: 44, e: 'out' },
  ],
  build(S) {
    skyline(S, 26, 34, 52, 0x8a4a5a, 0xffe0a0, { from: 0.5, to: 5.8, h: [5, 15] }); const f = this.big = S.curse(0, 0, 0, 2.7, 2.3, Math.PI), j = f.o; drift(S, 'leaf', ['#ff8a4a', '#ffd27a', '#c9483a'], { rate: 12, wind: [1.6, -0.6], size: 0.2 });
    S.tick((t, dt) => { if (t > 1.3 && t < 1.75) { j.rotation.x = Math.sin((t - 1.3) / 0.45 * 3.14) * 0.6; } if (t > 2.95 && f.live) { j.position.z += dt * 1.2; j.scale.set(2.3 * (1 + Math.sin(t * 90) * 0.03), 2.1, 1.9); } if (t < 1.5 && Math.random() < dt * 30) S.fx.dark.add(S.p.x + rand(0.2), 0.1, S.p.z - 0.3, rand(0.5), rand(0.4, 1.4), -1, new THREE.Color('#e8b890'), 0.4, 0.5, 0, 1, 0.5); });
    this.bolts = (p, n, r, s) => { for (let i = 0; i < n; i++) S.fx.later(i * 0.018, () => { const q = V(p.x + rand(r), p.y + rand(r), p.z + rand(r * 0.5)), k = s * rand(0.6, 1.4); sign(S.fx, ZIG[i % 3], RED, q, 0.24, { s: k * 1.25, up: 0, grow: 30, spin: rand(0.6) }); sign(S.fx, ZIG[i % 3], BLACK, q, 0.24, { s: k, up: 0, grow: 30, spin: rand(0.6) }).o.renderOrder = 7; }); };
  },
  beats: [
    [0.05, S => { S.lines(0.45, 1.3, '#fff2dc'); S.cast(1); }], [1.42, S => { S.note('swish'); S.after(HOT, 0.4); }], [1.55, S => { rubble(S.fx, V(0, 0, 0.9), 1.4, 12, 1.2, 0xb87a5a); S.shake(0.6); S.note('boom', 0.6); }],
    [2.25, S => { S.fx.gather(chest(S.p, 0), 0.6, [HOT, '#4fb7ff'], 1.8); S.fx.follow(S.ch, 'handR', 0.65, '#bfe4ff', '#1f8dff', 0.1, 0.24); S.note('ult', 0.7); }], [2.72, S => S.slow(0.4, 0.25)],
    [2.92, S => { const p = V(0, 1.35, 1.75); S.impact('#ff2a3a', 5, 0.05); S.sound(3); S.note('boom'); S.split(0.07); this_(S).bolts(p, 26, 1.3, 1.3); S.fx.ball(p, '#ffffff', RED, 0.2, 1.8, 0.4); S.shake(1); S.lines(1, 0.6, '#1a0508'); rays(S.fx, p, 18, 4, 0.5, { c: RED, c2: '#ffffff', w: 1.6 }); }],
    [3.1, S => S.slow(0.3, 0.7)], [3.55, S => { const c = this_(S).big; S.fx.jolt(1, S.p); c.pop(RED); bits(S.fx, V(0, 1.4, 3), V(0, 0.4, 1), 26, 12, { colors: ['#6b43b8', '#2b1c46', RED], size: 0.26, life: 1, fall: 8 }); S.fx.ring(V(0, 0.1, 3), HOT, 0.6, 6, 0.6); rubble(S.fx, V(0, 0, 3), 3, 18, 1.6, 0xb87a5a); this_(S).bolts(V(0, 1.4, 2.6), 14, 1.6, 1); S.flash('#ffd0c0', 0.7); S.sound('hit'); }],
    [4.72, S => { this_(S).bolts(S.hand('handR'), 10, 0.5, 0.6); S.note('swish'); S.lines(0.7, 0.6, '#ffe6d0'); }],
  ],
  last(S) { this.bolts(V(0.2, 1.4, 0.2), 9, 1.4, 1.2); },
};
const this_ = S => S.script;
