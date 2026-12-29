// O Assassino Invisível: chuva, um beco, um relâmpago, e ele já está atrás de você.
import { THREE, V, rand, pose, L, A, H, out, fast, snap, CLOUDS, RAW, chest, rays, many, BOX, CYL, built, glow, label, QUAD, spray, clampK, streak, slash, HOOP } from '../kit.js';
import { smoke, sparks, edge, chainLine, LINK } from '../../effects/character28.js';
const LIL = '#a98be0', STEEL = '#eaf2ea';
export default {
  title: 'O Assassino Invisível', time: 6.2, arm: false, sky: ['#17163a', '#3c3474', '#9a80c8'], paint: [CLOUDS('#0e0c1e', 0, 1, { cover: 0.46, speed: 0.05 })], floor: 0x4a4674, fog: ['#6a5fa0', 10, 44],
  light: { sky: 0xc8c4ff, ground: 0x4a4070, soft: 2.7, key: 0xdce4ff, i: 2.8, back: '#c8a8ff', edge: 1.3 }, shade: '#100c24', type: ['#f4f8f4', '#a98be0', '#0c0a18'], bloom: 0.34,
  body: [[0, pose(L.stand, A.pockets, H.down)], [1.35, pose(L.stand, A.pockets, H.down)], [2.35, pose(L.stand, A.back, H.down, { ch: [0.2, 0, 0] })], [2.6, pose(L.low, A.cutIn, { hd: [0, 0.6, 0] })], [2.75, fast(pose(L.lunge, A.cutOut, { hd: [0, -0.4, 0] }))], [3.15, pose(L.wide, A.overhead)], [3.28, fast(pose(L.land, A.smash))], [3.6, pose(L.low, A.wind)], [3.74, fast(pose(L.lunge, A.punch))], [4.2, pose(L.lunge, A.punch)], [4.5, pose(L.wide, A.cutIn)], [4.95, snap(pose(L.wide, { uR: [-0.2, 0, -0.75], lR: [-0.35, 0, 0], hR: [-0.3, 0, 0], uL: [-0.75, 0, 0.35], lL: [-1.9, 0, 0], ch: [0.08, 0.25, 0], hd: [0.12, -0.2, 0.08] }))], [6.2, pose(L.wide, { uR: [-0.2, 0, -0.82], lR: [-0.3, 0, 0], hR: [-0.3, 0, 0], uL: [-0.75, 0, 0.35], lL: [-1.95, 0, 0], ch: [0.1, 0.28, 0], hd: [0.1, -0.22, 0.1] })]],
  path: [[0, 0, 0, -5, 0], [1.5, 0, 0, -5, 0], [1.51, 0, 0, 0, 0, 'lin'], [2.6, 0, 0, 0, 0], [2.75, 0.4, 0, 1.4, 0, 'out'], [3.28, -0.4, 0, 2.2, 0, 'out'], [3.74, 0, 0, 3.4, 0, 'out'], [4.35, 0, 0, 3.4, 0], [4.36, 0, 0, 0, 0, 'lin'], [6.2, 0, 0, 0, 0]],
  shots: [
    { t: 0, p: [0, 1.1, 4], q: [0, 1.15, 3.2], l: [0, 1.4, -4], f: 40 }, { t: 1.52, p: [0.55, 1.5, -1.1], q: [0.4, 1.5, -0.9], l: [-0.1, 1.4, 3], f: 50, r: 4 }, { t: 2.15, on: 'head', p: [-0.3, 0.05, 0.75], q: [-0.2, 0.05, 0.55], l: [0, 0, 0], f: 34 }, { t: 2.62, p: [-2.4, 0.7, 2.4], q: [-2.2, 0.8, 3.4], l: [0.2, 1, 1.4], m: [0, 1, 2.6], f: 52, r: -7 },
    { t: 3.6, p: [2, 0.5, 4.4], q: [2.2, 0.6, 5], l: [0, 1.2, 3.8], f: 48, r: 8, e: 'out' }, { t: 4.36, p: [-0.7, 0.35, 4], q: [-0.5, 0.55, 3.2], l: [0, 1.2, 0], f: 42, e: 'out' },
  ],
  build(S) {
    for (const s of [-1, 1]) { built(S, [[BOX, 0x57508a, 0, 5, 0, [2, 10, 26]], ...Array.from({ length: 5 }, (_, i) => [BOX, 0x6f68a0, -1.1 * s, 2.6 + (i % 2) * 2.6, -10 + i * 4.4, [0.3, 0.12, 2.2]]), [CYL, 0x7a72a8, -1.15 * s, 5, 3, [0.09, 10, 0.09]], [CYL, 0x7a72a8, -1.15 * s, 5, -6, [0.09, 10, 0.09]]], s * 4.6, 0, -2); for (let i = 0; i < 9; i++) { const w = glow(S, QUAD, i % 3 ? '#ffcf8a' : '#5a5488', s * 3.57, 3 + (i % 3) * 1.9, -11 + i * 1.9, [1, 0.8, 1]); w.rotation.y = -s * Math.PI / 2; } } built(S, [[BOX, 0x453e74, 0, 4, 0, [12, 8, 1]]], 0, 0, -13);
    const n1 = label(S, 'APOSTAS', -2.5, 3.5, -3.4, 0.8, { color: '#ff7ad0', edge: '#2a0a2a' }), n2 = label(S, 'RAMEN', 2.6, 3.1, -4.6, 0.8, { color: '#7fe8ff', edge: '#0a1a2a' }); n1.rotation.y = 0.35; n2.rotation.y = -0.35; S.tick(t => { n2.material.opacity = Math.sin(t * 23) > 0.92 ? 0.3 : 1; });
    // chuva: riscos que caem em volta da câmera, com respingos no chão
    const R = 260, rain = many(S, BOX, R, () => [0, -9, 0, 0.01], { color: 0xa8b0e0, glow: true }), Q = Array.from({ length: R }, () => [rand(5), rand(0, 8), rand(-9, 7), rand(0.8, 1.2)]); rain.material.transparent = true; rain.material.opacity = 0.5; S.tick(t => { Q.forEach(([x, y, z, v], i) => { const h = ((y - t * 15 * v) % 8 + 8) % 8; rain.userData.set(i, x, h, z, [0.008, 0.42, 0.008]); }); rain.userData.flush(); if (Math.random() < 0.7) S.fx.ring(V(rand(3), 0.02, rand(-3, 4)), '#8a90c8', 0.05, 0.35, 0.3); });
    for (const [x, z, r] of [[-1.2, 1.8, 0.9], [1.5, 0.4, 0.7], [0.3, 3.2, 1.1]]) { const p = glow(S, new THREE.CircleGeometry(1, 20), '#5a4f88', x, 0.012, z, r, 0.6); p.rotation.x = -Math.PI / 2; }
    this.foes = [[0.5, 0, 2.6, 0], [-0.6, 0, 3.6, 1], [0.1, 0.1, 5, 2]].map(([x, y, z, k]) => S.curse(k, x, y, z, 1, 0)); S.tick(t => { S.ch.root.visible = !(t > 1.28 && t < 1.56); for (const c of this.foes) if (c.live) c.o.visible = t > 0.6; });
    // a corrente que gira em volta dele no fim
    const ch = many(S, LINK, 54, () => [0, -9, 0, 0.01], { color: 0xc8ccdc, emissive: 0x20222c }); S.tick(t => { const k = clampK(t, 4.5, 4.95); for (let i = 0; i < 54; i++) { const a = i / 54 * 11 + t * 2.4, r = 0.75 + i / 54 * 0.75; ch.userData.set(i, S.p.x + Math.sin(a) * r, 0.25 + i / 54 * 0.95, S.p.z + Math.cos(a) * r, k ? 0.85 * k : 0.001, a + Math.PI / 2, 0, i % 2 ? 1.57 : 0); } ch.userData.flush(); });
  },
  beats: [
    [0.5, S => S.note('tick', 0.6)], [1.2, S => { S.flash('#e8ecff', 0.95, 0.35); S.note('boom', 0.7); }], [1.3, S => { smoke(S.fx, V(0, 1, -5), 26); S.sound(1); }], [1.52, S => { S.note('swish'); S.split(0.03); }], [2.3, S => { S.arm(true); S.note('tick'); }],
    ...[[2.75, 0, 0.2], [3.28, 1, -1.2], [3.74, 2, 0.6]].map(([t, i, a]) => [t, S => { const c = S.script.foes[i], p = c.o.position.clone(); S.impact(i % 2 ? LIL : '#ffffff', 3); S.after(LIL, 0.4); S.sound(0); S.sound('strike'); S.shake(0.6); S.split(0.04); streak(S, chest(p, 0.2), a, 8, '#ffffff', 0.08); streak(S, chest(p, 0.2), a + 0.05, 8, LIL, 0.14); edge(S.fx, p, V(Math.cos(a), Math.sin(a), 0.2), 3.4, 1.6, 0.3); sparks(S.fx, p, V(0, 0.4, 1), 20, 9); c.pop(LIL); }]),
    [3.95, S => { S.cast(4); }], [4.32, S => { S.flash('#e8ecff', 0.95, 0.3); S.note('boom', 0.8); smoke(S.fx, V(0, 0.8, 3.4), 20); }], [4.95, S => { S.sound(2); S.note('stamp', 0.6); }],
  ],
};
