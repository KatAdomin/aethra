// Dança dos Cem Passos: portais acesos, leque, passos lentos, e o sino que responde ao último giro.
import { V, rand, pose, flip, L, A, H, out, even, snap, DISK, CLOUDS, STARS, chest, rays, torii, tree, drift, spray, built, glow, SPH, CYL, BOX, BALL, wave, sign, clampK, THREE, clay, lam, basic } from '../kit.js';
import { BELL, FAN, petals } from '../../effects/character13.js';
const PINK = '#ffc6d6', RED = '#ff4f6a', GOLD = '#ffe2a0', s1 = pose(L.stand, { uR: [-1.9, 0, -0.7], lR: [-0.5, 0, 0], uL: [-0.5, 0, 0.7], lL: [-0.6, 0, 0], hd: [-0.05, -0.25, 0.12], ch: [0, -0.2, 0.06] }), s2 = pose(L.lean, { uL: [-1.7, 0, 0.8], lL: [-0.45, 0, 0], uR: [-0.8, 0.3, -0.5], lR: [-0.9, 0, 0], hd: [0.08, 0.35, -0.12], ch: [0, 0.25, -0.06] });
export default {
  title: 'Dança dos Cem Passos', time: 6.8, sky: ['#2a1a5a', '#b04a8a', '#ffc0b0'], paint: [STARS(0.985, '#fff0e8', 50), DISK(180, 24, 0.24, '#fff4e4', '#ffb0c8', { halo: 0.9 }), CLOUDS('#ff9ab0', 0, 0.5, { cover: 0.54, o: 0.7 })], floor: 0xb06a80, fog: ['#f0a0b4', 12, 52],
  light: { sky: 0xffeaf0, ground: 0xa05a80, key: 0xffe8d0, back: '#ffd8c0', edge: 0.85 }, shade: '#5a1838', type: ['#fff8f4', '#ff4f6a', '#3a0f28'], bloom: 0.32,
  body: { keys: [[0, pose(L.stand, A.pray, H.down)], [0.9, pose(L.stand, A.pray, H.down)], [1.7, even(s1)], [2.5, even(s2)], [3.3, even(s1)], [4.0, even(pose(L.stand, A.open, { hd: [-0.1, 0, 0] }))], [4.75, pose(L.stand, A.up, H.up)], [5.35, snap(pose(L.lean, { uR: [-2.1, 0, -0.55], lR: [-0.55, 0, 0], hR: [0.3, 0, 0], uL: [-0.75, 0, 0.85], lL: [-0.75, 0, 0], hL: [0.5, 0, 0], ch: [-0.05, 0.12, 0.07], hd: [0.03, -0.1, -0.12] }))], [6.8, pose(L.lean, { uR: [-2.15, 0, -0.58], lR: [-0.5, 0, 0], hR: [0.3, 0, 0], uL: [-0.75, 0, 0.9], lL: [-0.7, 0, 0], hL: [0.5, 0, 0], ch: [-0.07, 0.12, 0.09], hd: [0, -0.1, -0.15] })]] },
  path: [[0, 0, 0, 0, 0], [0.9, 0, 0, 0, 0], [2.5, 0, 0, 0, 1.4, 'io'], [4.0, 0, 0, 0, 6.283, 'io'], [4.75, 0, 0.35, 0, 9.4, 'io'], [5.35, 0, 0, 0, 12.566, 'out'], [6.8, 0, 0, 0, 12.566]],
  shots: [
    { t: 0, p: [0, 0.4, 6.6], q: [0, 0.6, 5.2], l: [0, 1.5, 0], f: 40 }, { t: 1.1, p: [-1.7, 1.2, 2.6], q: [0.9, 1.25, 2.9], l: [0, 1.2, 0], f: 38 }, { t: 2.6, p: [2.6, 0.35, 2.4], q: [2, 0.4, 2.8], l: [0, 1.15, 0], f: 46, r: -5 }, { t: 3.6, p: [0, 3.9, 3.6], q: [0, 2.6, 5.2], l: [0, 1.2, 0], m: [0, 2, -0.8], f: 48 },
    { t: 5.2, p: [-0.55, 0.5, 4.0], q: [-0.45, 0.7, 3.3], l: [0, 1.25, 0], f: 40, e: 'out' },
  ],
  build(S) {
    for (let i = 0; i < 5; i++) torii(S, 0, -3 - i * 2.6, 1.25); for (const [x, z, s] of [[-5, -4, 1.7], [5.4, -5, 1.9], [-8, -9, 2.2], [8.6, -9, 2.3]]) tree(S, x, z, s, 0xff9fb8, 0x5a3444); drift(S, 'petal', [PINK, '#ff8aa4', '#ffffff'], { rate: 26, r: 6, size: 0.17, sway: 1.2, wind: [0.7, 0.2] });
    for (const x of [-2.2, 2.2]) for (let i = 0; i < 4; i++) { const z = 1.2 - i * 2.2; built(S, [[CYL, 0x5a4a52, 0, 0.35, 0, [0.1, 0.7, 0.1]], [BOX, 0x7a6670, 0, 0.75, 0, [0.42, 0.1, 0.42]], [BOX, 0x7a6670, 0, 1.2, 0, [0.52, 0.1, 0.52]]], x, 0, z); const g = glow(S, BOX, GOLD, x, 0.97, z, [0.26, 0.34, 0.26]); S.tick(t => { g.material.color.set(t > 0.3 + i * 0.12 ? GOLD : '#6a4050'); }); }
    const bell = new THREE.Mesh(BELL, lam(0xe0a83a, 0x4a2c08)); bell.castShadow = true; S.add(bell); S.tick(t => { const k = clampK(t, 3.7, 4.6); bell.position.set(0, 6.4 - k * 2.6, -1.9); bell.scale.setScalar(1.35); bell.rotation.z = t > 4.75 ? Math.sin((t - 4.75) * 9) * 0.32 * Math.exp(-(t - 4.75)) : 0; });
    const fan = new THREE.Mesh(FAN, new THREE.MeshLambertMaterial({ color: 0xff4f6a, side: THREE.DoubleSide, emissive: 0x4a0a18 })); fan.scale.setScalar(0.42); S.add(fan); S.tick(t => { fan.visible = t > 1.2; fan.position.copy(S.hand('handR')); fan.quaternion.copy(S.camera.quaternion); fan.rotateZ(-0.35); fan.scale.setScalar(0.42 * clampK(t, 1.2, 1.4) + 0.001); });
  },
  beats: [
    ...[0.3, 0.42, 0.54, 0.66].map(t => [t, S => S.note('tick', 0.6)]), [0.95, S => { S.sound(1); petals(S.fx, S.p, 14, 1.2); }], [1.2, S => S.note('swish', 0.5)], [2.5, S => { S.sound(2); petals(S.fx, S.p, 20, 1.6); }], [3.6, S => { S.cast(4); petals(S.fx, S.p, 24, 2); }],
    [4.76, S => { S.sound(3); S.note('boom', 0.5); S.impact('#ffe2a0', 2); S.shake(0.6); const p = V(0, 4.2, -1.9); for (let i = 0; i < 4; i++) S.fx.later(i * 0.16, () => S.fx.ring(p, i % 2 ? RED : GOLD, 0.6, 7, 0.9, { y: 0, normal: V(0, 0.15, 1) })); petals(S.fx, S.p, 60, 4, 4); }], [5.3, S => { S.note('chime'); S.flash('#ffe8ee', 0.4); rays(S.fx, chest(S.p, 1.6), 14, 3.4, 0.6, { c: PINK, c2: GOLD }); petals(S.fx, S.p, 40, 2.4, 3); }],
  ],
};
