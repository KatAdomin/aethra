// Constelação: toca o ar e nascem estrelas; liga uma à outra, e quem estava longe vem voando para o ponto marcado.
import { THREE, V, rand, basic, pose, L, A, H, out, snap, NEBULA, STARS, BRUSH, chest, rays, glow, spray, drift, SPH, clampK } from '../kit.js';
import { STAR } from '../../effects/character10.js';
const PINK = '#d65cff', AQUA = '#45e6dc', PALE = '#ffe6ff';
const MAP = [[-2.6, 2.9], [-1.6, 3.6], [-0.4, 3.1], [0.7, 3.8], [1.9, 3.2], [2.7, 2.2], [1.5, 1.9], [-1.3, 2.1]], LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 2], [2, 7], [7, 0]];
export default {
  title: 'Constelação', time: 6.3, sky: ['#150a3c', '#6a2fb0', '#ff8fd8'], paint: [NEBULA('#ff5fc8', '#45e6dc', 1.7, 0.7), STARS(0.975, '#fff0ff', 58), BRUSH('#ffb0ec', 1.4, 0.68, 0.4)], floor: 0x5a3aa0, fog: ['#d87ad8', 12, 50],
  light: { sky: 0xffe6ff, ground: 0x7a4ac0, key: 0xffe8f4, back: AQUA, edge: 0.95 }, shade: '#3a1070', type: ['#fff4ff', '#45e6dc', '#24104a'], bloom: 0.36,
  body: [[0, pose(L.lean, A.pockets, { hd: [-0.35, 0.2, 0.05] })], [0.9, pose(L.lean, A.pockets, { uR: [-2.3, 0, -0.15], lR: [-0.3, 0, 0], hd: [-0.45, -0.1, 0] })], [1.2, pose(L.lean, A.pockets, { uR: [-2.5, 0, -0.1], lR: [-0.05, 0, 0], hd: [-0.45, -0.1, 0] })], [2, pose(L.stand, A.pockets, { uR: [-2.4, 0, -0.9], lR: [-0.15, 0, 0], uL: [-0.4, 0, 0.5], hd: [-0.4, -0.35, 0] })], [2.6, pose(L.stand, { uR: [-2.4, 0, 0.35], lR: [-0.1, 0, 0], uL: [-0.4, 0, 0.6], hd: [-0.4, 0.3, 0], ch: [0, 0.25, 0] })], [3.1, pose(L.float, A.up, H.up)], [3.5, snap(pose(L.wide, A.pray, { hd: [0.05, 0, 0] }))], [4.2, pose(L.wide, A.pray)], [4.45, snap(pose(L.wide, A.open))], [5.05, snap(pose(L.lean, A.hip, { uR: [-1.35, 0.35, -0.1], lR: [-1.9, 0, 0], hR: [0, 0, 0.3], hd: [0.02, 0.1, 0.22], ch: [-0.06, 0.1, 0.08], hp: [0, 0, -0.1] }))], [6.3, pose(L.lean, A.hip, { uR: [-1.35, 0.35, -0.1], lR: [-1.9, 0, 0], hR: [0, 0, 0.3], hd: [0, 0.12, 0.26], ch: [-0.08, 0.1, 0.1], hp: [0, 0, -0.12] })]],
  shots: [
    { t: 0, p: [-1.6, 0.4, 2.3], q: [-1.3, 0.55, 2.1], l: [0, 1.4, 0], f: 42, r: 5 }, { t: 0.85, p: [0.5, 1.3, 1.5], q: [0.35, 1.4, 1.3], l: [-0.1, 1.95, 0], f: 40 }, { t: 1.55, p: [0, 0.8, 5.4], q: [0, 1, 6.2], l: [0, 2, 0], f: 50 },
    { t: 3.4, p: [0, 2.2, 3.2], q: [0, 1.7, 4.6], l: [0, 1.8, -2], f: 54, e: 'out' }, { t: 4.35, p: [1.9, 0.5, 4], q: [2.3, 0.6, 4.4], l: [0, 1.6, 0], f: 52, r: -7, e: 'out' }, { t: 4.95, p: [-0.5, 0.65, 3.6], q: [-0.4, 0.85, 2.9], l: [0, 1.2, 0], f: 38, e: 'out' },
  ],
  build(S) {
    const st = MAP.map(([x, y], i) => { const o = new THREE.Mesh(STAR, basic(i % 2 ? AQUA : PALE, 1)); o.material.depthTest = true; o.position.set(x, y, -1.8); o.scale.setScalar(0.001); S.add(o); return o; }), ln = LINES.map(([a, b]) => { const p = V(MAP[a][0], MAP[a][1], -1.82), q = V(MAP[b][0], MAP[b][1], -1.82), o = glow(S, SPH, i => i, 0, -9, 0, 0.001); o.material.color.set(PINK); const d = q.clone().sub(p); o.userData = { p, d, L: d.length() }; o.quaternion.setFromUnitVectors(V(0, 0, 1), d.clone().normalize()); return o; });
    S.tick(t => { const all = t > 4.4 ? 1 + Math.min(0.25, (t - 4.4) * 2) : 1; st.forEach((o, i) => { const k = clampK(t, 1.0 + i * 0.13, 1.25 + i * 0.13); o.scale.setScalar(Math.max(0.001, k * (0.32 + Math.sin(t * 5 + i) * 0.04) * all)); o.rotation.z = Math.sin(t * 1.4 + i) * 0.3; }); ln.forEach((o, i) => { const k = clampK(t, 1.9 + i * 0.13, 2.1 + i * 0.13), { p, d, L } = o.userData; o.position.copy(p).addScaledVector(d, k / 2); o.scale.set(0.022, 0.022, Math.max(0.001, L * k / 2)); }); });
    this.foes = [[-7, 1.2, -3, 0], [7, 1.6, -2.5, 1], [-6, 4.6, -4, 2], [6.5, 4.4, -4, 1]].map(([x, y, z, k]) => { const c = S.curse(k, x, y, z, 1, 0); c.at = V(x, y, z); return c; }); const mid = V(0, 2.7, -2.4); S.tick(t => { for (const c of this.foes) if (c.live) { const k = Math.max(0, Math.min(1, (t - 3.55) / 0.75)) ** 3; c.o.position.lerpVectors(c.at, mid, k * 0.94); if (k > 0) c.o.rotation.z = k * 5; } });
    drift(S, 'star', [PALE, AQUA, '#ff9fe0'], { rate: 10, size: 0.1, vy: -0.3, sway: 1 });
  },
  beats: [
    ...MAP.map((_, i) => [1.05 + i * 0.13, S => { S.note('chime', 0.35); spray(S, 'star', V(MAP[i][0], MAP[i][1], -1.7), 5, [PALE, PINK, AQUA], { v: 1.6, up: 0.4, size: 0.1, life: 0.7 }); }]), [1.0, S => S.sound(1)], [1.95, S => S.sound(2)],
    [3.5, S => { S.cast(4); S.flash(PINK, 0.4); S.fx.ring(chest(S.p, 1.2), AQUA, 3, 0.4, 0.5, { y: 0, normal: V(0, 0, 1) }); S.lines(0.6, 0.8, PALE); }],
    [4.33, S => { S.impact('#ffb0ff', 4); S.split(0.05); S.note('boom'); S.shake(0.9); const p = V(0, 2.7, -2.4); for (const c of S.script.foes) c.pop(PINK); rays(S.fx, p, 26, 6, 0.6, { c: PINK, c2: AQUA, w: 1.5 }); spray(S, 'star', p, 60, [PALE, PINK, AQUA], { v: 9, size: 0.26, life: 1.4 }); S.fx.ring(p, AQUA, 0.4, 6, 0.6, { y: 0, normal: V(0, 0, 1) }); }], [5.02, S => { S.note('chime'); spray(S, 'heart', S.hand('handR'), 8, ['#ff8fd0', PINK], { v: 1.5, up: 1.2, size: 0.16 }); }],
  ],
};
