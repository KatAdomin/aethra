// Vinte e Quatro Quadros: a cena roda em passos, como desenho à mão. Quem errou um quadro virou lâmina de filme, e quebra.
import { THREE, V, rand, pose, running, L, A, H, out, fast, snap, DOTS, CLOUDS, BRUSH, chest, rays, many, QUAD, glow, label, spray, clampK, BOX, streak } from '../kit.js';
import { FRAME, frame } from '../../effects/character21.js';
const TEAL = '#3fd6c0', CREAM = '#fff2b0', DARK = '#1f3a5a';
export default {
  title: 'Vinte e Quatro Quadros', time: 6.2, on2s: t => t < 4.4 ? 1 / 12 : 0, sky: ['#1a4a6a', '#5ad0c8', '#fff2b8'], paint: [DOTS('#ffffff', 0.7, -0.1, 30, 0.35), BRUSH('#ffd87a', 2, 0.58, 0.6, 0.4), CLOUDS('#e8fff4', 0, 0.5, { cover: 0.56 })], floor: 0x3aa0a0, fog: ['#c8f0d8', 14, 60],
  light: { sky: 0xffffff, ground: 0x3a8a90, key: 0xfff4d0, back: '#d8fff0', edge: 0.8 }, shade: '#0f3a50', type: ['#fffdf0', '#3fd6c0', '#0f2436'], bloom: 0.18,
  body: [...running(0, 11, null, 0.166), [1.95, out(pose(L.lunge, A.guard))], [2.3, pose(L.stand, A.hip, { uR: [-1.35, 0, -0.15], lR: [-0.1, 0, 0], hd: [0, 0, 0.1] })], [2.7, pose(L.stand, A.hip, { uR: [-1.4, 0, -0.1], lR: [-0.05, 0, 0], hd: [0, 0, 0.12] })], ...Array.from({ length: 6 }, (_, i) => [2.95 + i * 0.17, i % 3 === 0 ? pose(L.lunge, A.punch) : i % 3 === 1 ? pose(L.kick, A.guard) : pose(L.wide, A.cutOut)]), [4.1, pose(L.lunge, A.wind)], [4.25, fast(pose(L.lunge, A.punch))], [4.6, pose(L.lunge, A.punch)], [5.0, snap(pose(L.lean, A.crossed, { hd: [-0.12, 0.12, 0.16], ch: [-0.1, 0.12, 0.06] }))], [6.2, pose(L.lean, A.crossed, { hd: [-0.16, 0.14, 0.2], ch: [-0.12, 0.12, 0.07] })]],
  path: [[0, -9, 0, 0, Math.PI / 2], [1.85, 0, 0, 0, Math.PI / 2, 'lin'], [2.2, 0, 0, 0, 0.4], [2.8, 0, 0, 0, 0], [2.95, 0, 0, 0.8, 0], [4.6, 0, 0, 1.0, 0]],
  shots: [
    { t: 0, on: 'root', p: [0.5, 1.0, 4.4], q: [0.4, 1.0, 4], l: [0.4, 0.95, 0], f: 42, grip: 60 }, { t: 1.8, p: [-0.9, 0.5, 3], q: [-0.6, 0.6, 2.6], l: [0, 1.15, 0], f: 42, r: 5 }, { t: 2.55, p: [2.2, 1.3, -1.4], q: [2, 1.3, -1.1], l: [0, 1.15, 2.4], f: 48 }, { t: 3.0, p: [-2.6, 1.0, 3], q: [-2.4, 1.1, 2.6], l: [0, 1.15, 1.6], f: 42, r: -5 },
    { t: 3.55, p: [2.4, 0.6, 3.6], q: [2.2, 0.7, 3.2], l: [0, 1.2, 1.7], f: 44, r: 6 }, { t: 4.2, p: [-1.6, 1.3, 5.2], q: [-1.7, 1.35, 5.5], l: [0, 1.2, 1.6], f: 42, e: 'out' }, { t: 4.85, p: [-0.5, 0.75, 4.5], q: [-0.4, 0.95, 3.7], l: [0, 1.25, 1], f: 38, e: 'out' },
  ],
  build(S) {
    // a tira de filme do começo: janelas que passam atrás
    const strip = many(S, FRAME, 26, i => [-14 + i * 1.95, 1.5, -1.8, [1.95, 4.3, 1]], { color: 0x14283c, glow: true }); S.tick(t => { strip.visible = t < 1.85; }); const reel = many(S, FRAME, 26, () => [0, -9, 0, 0.01], { color: 0x14283c, glow: true }); S.tick(t => { reel.visible = t > 1.85; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + t * 0.35, r = 6.6; reel.userData.set(i, Math.sin(a) * r, 2.1 + Math.sin(a * 2 + 0.6) * 0.9, Math.cos(a) * r, [1.6, 2.2, 1], a); } reel.userData.flush(); });
    for (let i = 0; i < 7; i++) glow(S, FRAME, i % 2 ? '#14283c' : '#1f4a66', (i - 3) * 5, 5.4 + (i % 2) * 1.2, -13, [5.4, 6.4, 1]).rotation.z = (i - 3) * -0.06;
    this.foe = S.curse(0, 0, 0, 2.7, 1.1, Math.PI); const card = this.card = new THREE.Group(); S.add(card); glow(card, QUAD, '#c8fff0', 0, 0, 0, [2.2, 1.9, 1], 0.4); glow(card, FRAME, DARK, 0, 0, 0.02, [2.7, 2.9, 1]); const q = this.foe.o; S.tick(t => { const k = clampK(t, 2.72, 2.8); card.visible = t > 2.72 && t < 4.27; card.position.set(0, 1.15, 2.7); card.scale.setScalar(k || 0.01); card.rotation.y = 0; if (t > 2.72 && this.foe.live) { this.foe.still = true; q.scale.set(1.1, 1.1, 0.05); q.position.z = 2.7; if (t > 2.95) { card.position.x = q.position.x = Math.sin(t * 50) * 0.05; } } });
  },
  beats: [
    ...Array.from({ length: 11 }, (_, i) => [0.05 + i * 0.166, S => { S.note('tick', 0.5); S.after(i % 2 ? TEAL : CREAM, 0.35, 0.8); }]), [1.85, S => { S.sound(1); S.note('swish'); }],
    [2.72, S => { S.sound(3); S.flash('#d8fff0', 0.7, 0.15); S.note('stamp'); S.shake(0.4); }], ...Array.from({ length: 6 }, (_, i) => [3.0 + i * 0.17, S => { S.cast(0, i % 3); S.sound('hit'); S.after(i % 2 ? TEAL : CREAM, 0.3); frame(S.fx, V(rand(0.6), 1.2 + rand(0.4), 2.2), rand(0.5), 0.35, { s: 1.4, tilt: rand(0.5), c: i % 2 ? TEAL : CREAM }); S.shake(0.3); }]),
    [4.25, S => { const p = V(0, 1.2, 2.6); S.impact('#fff2b0', 4); S.split(0.06); S.note('boom'); S.sound(4); S.shake(1); S.lines(1, 0.5); S.script.foe.pop(TEAL); for (let i = 0; i < 9; i++) frame(S.fx, V(rand(1.4), 1.2 + rand(1), 2.6 + rand(1)), rand(1.5), 0.7, { s: rand(0.6, 1.5), tilt: rand(1.5), c: i % 2 ? TEAL : CREAM }); spray(S, 'shard', p, 60, [TEAL, CREAM, '#ffffff'], { v: 9, up: 2, size: 0.24, life: 1.2, grav: 5 }); rays(S.fx, p, 18, 4, 0.4, { c: TEAL, c2: CREAM }); }],
    [4.96, S => { S.note('swish'); for (let i = 0; i < 4; i++) frame(S.fx, V(-1.4 + i * 0.9, 1.6 - (i % 2) * 0.5, 0.3), 0, 0.6, { s: 1.1, tilt: 0.2 - i * 0.1, c: i % 2 ? TEAL : CREAM }); }],
  ],
};
