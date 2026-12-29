// Melhor Amigo: cada palma troca o lugar de alguém. A última troca põe a maldição na frente do punho, e o palco vira show.
import { V, rand, pose, L, A, H, out, fast, snap, RAYS, DOTS, STARS, chest, rays, crowd, spotlight, spray, drift, label, built, BOX, glow, TUBE, TUBE as T2 } from '../kit.js';
import { bolt } from '../../effects/character12.js';
const AMB = '#ffb52e', SKY = '#7fd4ff', PINK = '#ff7ac0', apart = pose(L.wide, { uL: [-1.1, 0.35, 0.3], lL: [-0.75, 0, 0], uR: [-1.1, -0.35, -0.3], lR: [-0.75, 0, 0] }), clap = pose(L.wide, { uL: [-1.05, -0.55, 0.05], lL: [-0.85, 0, 0], uR: [-1.05, 0.55, -0.05], lR: [-0.85, 0, 0], ch: [0.08, 0, 0] });
export default {
  title: 'Melhor Amigo', time: 6.3, sky: ['#141a4a', '#3a3aa0', '#ff8ac8'], paint: [RAYS(180, 6, 16, '#ff9ad8', 0.32, 0.18), DOTS('#7fd4ff', 0.05, 0.9, 26, 0.35), STARS(0.985, '#fff4d8', 48)], floor: 0x2c3070, fog: null,
  light: { sky: 0xe8e4ff, ground: 0x6a4aa0, key: 0xffeccc, back: '#ff9ad8', edge: 0.9 }, shade: '#2a1660', type: ['#fff8e4', '#ffb52e', '#1a1440'], bloom: 0.3,
  body: [[0, pose(L.wide, A.crossed, H.proud)], [0.75, pose(L.wide, A.crossed, H.proud)], [1.05, out(apart)], [1.2, fast(clap)], [1.75, clap], [2, out(apart)], [2.1, fast(clap)], [2.5, clap], [2.65, out(apart)], [2.75, fast(clap)], [3.0, clap], [3.2, pose(L.lunge, A.wind, { pos: [0, -0.2, -0.05] })], [3.42, fast(pose(L.lunge, A.punch))], [4.1, pose(L.lunge, A.punch)], [4.45, out(pose(L.wide, A.overhead))], [4.95, snap(pose(L.wide, { uL: [-0.5, 0, 1.5], lL: [-0.1, 0, 1.75], uR: [-1.35, 0, -0.25], lR: [-0.05, 0, 0], ch: [-0.08, 0.2, 0], hd: [0, -0.2, 0.08] }))], [6.3, pose(L.wide, { uL: [-0.5, 0, 1.55], lL: [-0.1, 0, 1.85], uR: [-1.42, 0, -0.25], lR: [0, 0, 0], ch: [-0.1, 0.22, 0], hd: [-0.02, -0.22, 0.1] })]],
  path: [[0, 0, 0, 0, 0], [1.2, 0, 0, 0, 0], [1.21, 2.4, 0, 3.1, Math.PI, 'lin'], [2.1, 2.4, 0, 3.1, Math.PI], [2.11, -2.2, 0, 2.4, 1.9, 'lin'], [2.75, -2.2, 0, 2.4, 1.9], [2.76, 0, 0, 0, 0, 'lin'], [6.3, 0, 0, 0, 0]],
  shots: [
    { t: 0, p: [0, 0.5, 3.2], q: [0, 0.7, 2.6], l: [0, 1.3, 0], f: 40 }, { t: 1.0, on: 'chest', p: [0.35, 0.1, 1.5], q: [0.2, 0.1, 1.3], l: [0, 0, 0.3], f: 40, r: -4, grip: 90 }, { t: 1.21, p: [0, 1.5, 6.8], q: [0, 1.4, 6.3], l: [0.6, 1.1, 1.5], f: 50 },
    { t: 2.11, p: [-0.4, 0.4, 4.6], q: [-0.5, 0.4, 4.3], l: [-1.4, 1.2, 2.2], f: 50, r: 7 }, { t: 2.76, p: [-1.6, 1.1, 2.6], q: [-1.4, 1.15, 2.2], l: [0.1, 1.25, 0.8], f: 42 }, { t: 3.38, p: [2.5, 1.0, 2.5], q: [2.9, 1.1, 2.8], l: [0, 1.2, 1.3], f: 46, r: -6, e: 'out' }, { t: 4.35, p: [-0.5, 0.35, 4.3], q: [-0.45, 0.5, 3.4], l: [0, 1.3, 0], f: 42, e: 'out' },
  ],
  build(S) {
    crowd(S, 56, -7.5, 0x1a1848, [PINK, SKY, AMB, '#ffffff'], 11); for (const [x, c, z] of [[-5, PINK, 0.3], [-2, SKY, 0.12], [2, AMB, -0.12], [5, PINK, -0.3]]) { const m = spotlight(S, x, -3, c, { tip: z, o: 0.2, h: 9, w: 2 }); S.tick(t => { m.rotation.z = z + Math.sin(t * 2.4 + x) * 0.25; m.material.uniforms.o.value = 0.16 + Math.max(0, Math.sin(t * 7 + x)) * 0.14; }); }
    built(S, [[BOX, 0x20204c, 0, 0, 0, [20, 0.5, 1]], [BOX, 0x4a4aa8, 0, 0.3, 0.1, [20, 0.12, 1]]], 0, 0.1, -5.6); for (let i = -8; i <= 8; i++) glow(S, BOX, i % 2 ? PINK : AMB, i * 1.15, 0.15, -5.05, [0.5, 0.14, 0.05]);
    const f = this.foe = S.curse(0, 2.4, 0, 3.1, 1.15, Math.PI), at = f.o.position, y = at.y, put = (x, z, a) => { at.set(x, y, z); f.o.rotation.y = a; }; S.tick((t, dt) => { if (t > 1.2 && t < 2.1) put(0, 0, 0.7); else if (t >= 2.1 && t < 2.75) put(2.4, 3.1, -1.9); else if (t >= 2.75 && t < 3.44) put(0, 1.5, Math.PI); else if (t >= 3.44 && f.live) { at.z += dt * 11; at.y += dt * 4; f.o.rotation.x -= dt * 12; } });
    this.banner = label(S, 'MELHOR AMIGO!', 0, 5.2, -5.4, 1.5, { color: '#fff4d8', edge: '#ff5fb0' }); S.tick(t => { this.banner.visible = t > 4.3; this.banner.scale.y = 1.5 * (1 + Math.max(0, Math.sin(t * 9)) * 0.08); });
  },
  beats: [
    ...[1.2, 2.1, 2.75].map((t, i) => [t, S => { S.impact(i % 2 ? SKY : AMB, 2, 0.04); S.sound(i === 2 ? 4 : 2); S.note('stamp', 0.7); const p = chest(S.p, 1.25).add(V(0, 0, 0.4)); bolt(S.fx, p, V(0, 0, 1), 1.6, 0.35, i % 2 ? SKY : AMB); S.fx.ring(p, SKY, 0.2, 2.6, 0.4, { y: 0, normal: V(0, 0, 1) }); S.shake(0.35); }]), [3.3, S => S.slow(0.35, 0.14)],
    [3.43, S => { const p = V(0, 1.3, 1.3); S.impact('#ffb52e', 4); S.sound(3); S.note('boom'); S.split(0.06); S.shake(1); S.lines(1, 0.5); for (let i = 0; i < 3; i++) S.fx.later(i * 0.05, () => bolt(S.fx, p, V(0, 0, 1), 2.6 + i, 0.4, [AMB, SKY, '#ffffff'][i])); rays(S.fx, p, 18, 4, 0.4, { c: AMB, c2: SKY }); }], [4.0, S => S.script.foe.pop(AMB)],
    [4.9, S => { S.note('win', 0.6); S.flash('#ffd8f0', 0.5); for (const x of [-3, 3]) spray(S, 'confetti', V(x, 0.4, -2.5), 60, [PINK, SKY, AMB, '#fff'], { v: 5, up: 8, grav: 6, size: 0.18, life: 2.2, sway: 1 }); spray(S, 'heart', chest(S.p, 1.6), 12, [PINK, '#ffb0dc'], { v: 2.5, up: 2, size: 0.24 }); }],
  ],
};
