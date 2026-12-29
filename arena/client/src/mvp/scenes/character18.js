// Horizonte: medita sobre um mar parado. O cardume sobe em volta, e a onda se levanta atrás como uma parede.
import { THREE, V, rand, pose, L, A, H, out, even, snap, CLOUDS, DISK, BRUSH, chest, rays, many, BALL, tree, drift, spray, clampK, built, CYL, BOX, CONE, wave, lam } from '../kit.js';
import { CREST, water, makeFish } from '../../effects/character18.js';
const SEA = '#39b6d8', CORAL = '#ff7a5a', FOAM = '#e8fbff', lotus = pose(L.lotus, A.pray, { hd: [0.1, 0, 0] });
export default {
  title: 'Horizonte', time: 6.6, sky: ['#1a7ac0', '#7ad8e8', '#fff2cc'], paint: [DISK(180, 12, 0.24, '#fff8dc', '#ffd8a0', { halo: 1 }), CLOUDS('#ffffff', 0.02, 0.6, { cover: 0.5 }), BRUSH('#bff0f4', 2, 0.62, 0.6)], floor: null, fog: ['#c8f0ec', 16, 80],
  light: { sky: 0xffffff, ground: 0x3a90b0, key: 0xfff0d0, back: '#c8fff8', edge: 0.9 }, shade: '#0a3a5a', type: ['#f4ffff', '#ff7a5a', '#08283c'], bloom: 0.24,
  body: [[0, lotus], [1.6, lotus], [2.1, { ...lotus, hd: [-0.05, 0, 0] }], [2.9, even(pose(L.stand, A.offer, { hd: [0, 0, 0] }))], [3.9, out(pose(L.float, A.up, H.up))], [4.7, pose(L.float, A.up, H.up, { ch: [-0.2, 0, 0] })], [5.15, snap(pose(L.wide, { uR: [-1.4, 0, -0.4], lR: [-0.15, 0, 0], hR: [-0.5, 0, 0], uL: [-0.6, 0, 0.9], lL: [-0.6, 0, 0], hL: [0.4, 0, 0], ch: [0, 0.15, 0], hd: [0, -0.1, 0] }))], [6.6, pose(L.wide, { uR: [-1.45, 0, -0.42], lR: [-0.1, 0, 0], hR: [-0.6, 0, 0], uL: [-0.6, 0, 0.95], lL: [-0.55, 0, 0], hL: [0.4, 0, 0], ch: [0, 0.17, 0], hd: [-0.03, -0.12, 0] })]],
  path: [[0, 0, 0.12, 0, 0], [2.4, 0, 0.12, 0, 0], [3, 0, 0.5, 0, 0], [3.9, 0, 1.7, 0, 0, 'out'], [4.7, 0, 1.9, 0, 0], [5.15, 0, 1.45, 0, 0], [6.6, 0, 1.5, 0, 0]],
  shots: [
    { t: 0, p: [0, 0.5, 7.4], q: [0, 0.6, 6], l: [0, 0.9, 0], f: 36 }, { t: 1.35, p: [-1.7, 0.75, 2.1], q: [-1.4, 0.7, 1.9], l: [0, 0.75, 0], m: [0, 1.0, 0], f: 42 }, { t: 2.2, p: [3.2, 0.3, 3], q: [-2.2, 0.9, 3.8], l: [0, 1, 0], m: [0, 2.5, 0], f: 50 }, { t: 3.7, p: [0, 0.35, 6], q: [0, 0.4, 8.6], l: [0, 2.6, 0], m: [0, 3.4, -4], f: 54, e: 'out' },
    { t: 4.95, on: 'root', p: [-0.6, 0.35, 4.4], q: [-0.5, 0.55, 3.6], l: [0, 1.2, 0], f: 42, e: 'out' },
  ],
  build(S) {
    // o mar: uma malha que ondula, mais agitada quando ele se levanta
    const geo = new THREE.PlaneGeometry(90, 90, 56, 56).rotateX(-Math.PI / 2), P = geo.attributes.position, mat = new THREE.MeshLambertMaterial({ color: 0x35b4d0, emissive: 0x0a4a68, flatShading: true }), sea = S.add(new THREE.Mesh(geo, mat)); sea.receiveShadow = true; const h = (x, z, t, k) => Math.sin(x * 0.5 + t * 1.2) * 0.09 * k + Math.cos(z * 0.6 - t * 1.4 + x * 0.2) * 0.12 * k;
    S.tick(t => { const k = 0.35 + clampK(t, 2.2, 4) * 1.6; for (let i = 0; i < P.count; i++) P.setY(i, h(P.getX(i), P.getZ(i), t, k) - 0.05 - clampK(t, 2.2, 3) * 0.12); P.needsUpdate = true; });
    built(S, [[BALL, 0xf0d898, 0, -0.6, 0, [7, 1, 4]], [CYL, 0x8a6040, 1, 1.6, 0, [0.16, 3.4, 0.16], [0, 0, -0.22]], ...[0, 1, 2, 3, 4, 5].map(i => [CONE, i % 2 ? 0x4aa85a : 0x6cc46a, 1.45 + Math.cos(i * 1.05) * 0.85, 3.2, Math.sin(i * 1.05) * 0.85, [0.28, 1.9, 0.08], [Math.sin(i * 1.05) * 1.9, 0, -Math.cos(i * 1.05) * 1.9]])], -13, 0, -17, 1.5);
    const cs = [0xff7a5a, 0x39b6d8, 0xffd86a, 0xf4ffff], fish = Array.from({ length: 34 }, (_, i) => { const f = makeFish(cs[i % 4], rand(0.7, 1.5)); f.k = [i / 34 * 6.283, rand(1.7, 3.8), rand(0.3, 3.4), rand(0.8, 1.5)]; S.add(f); return f; }), a = V(), b = V();
    const spot = (f, t, o) => { const [w, r, y, v] = f.k, q = w + t * v; return o.set(Math.sin(q) * r, y + Math.sin(q * 2) * 0.35 + clampK(t, 3, 4) * 0.8, Math.cos(q) * r); }; S.tick(t => fish.forEach((f, i) => { const k = clampK(t, 2.2 + i * 0.02, 2.9 + i * 0.02); spot(f, t, a); spot(f, t + 0.05, b); a.y = a.y * k - (1 - k) * 1.2; b.y = b.y * k - (1 - k) * 1.2 + (k < 1 && k > 0 ? 0.05 : 0); f.position.copy(a); f.lookAt(b); f.userData.tail.rotation.y = Math.sin(t * 16 + i) * 0.5; f.visible = k > 0 && !(t > 4.94 && f.position.z > 0.5); }));
    const big = this.big = new THREE.Mesh(CREST, water(0.92)); big.rotation.y = 0; S.add(big); S.tick(t => { const k = clampK(t, 3.6, 4.7); big.visible = k > 0; big.position.set(0, -0.6, -8 + k * 2.4); big.scale.set(34, 0.01 + k * 2.6, 2.4); });
  },
  beats: [
    ...[0.5, 1.2].map(t => [t, S => { S.fx.ring(V(0, 0.1, 0), FOAM, 0.4, 5, 1.2); S.note('tick', 0.5); }]), [2.2, S => { S.sound(2); S.fx.ring(V(0, 0.1, 0), SEA, 0.6, 9, 1); spray(S, 'bubble', V(0, 0.2, 0), 40, [FOAM, SEA], { v: 4, up: 4, grav: 3, size: 0.2, life: 1.5 }); }],
    [3.62, S => { S.cast(4); S.note('ult'); S.shake(0.5); }], [3.9, S => { S.sound(4); S.lines(0.4, 0.8, FOAM); for (let i = 0; i < 12; i++) S.fx.later(i * 0.07, () => spray(S, 'bubble', V((i - 5.5) * 1.6, 3 + rand(1), -5), 10, [FOAM, '#ffffff'], { v: 4, up: 3, grav: 6, size: 0.24, life: 1.3 })); }],
    [4.95, S => { S.impact('#e8fbff', 3); S.note('boom'); S.sound('land'); S.shake(0.9); S.split(0.04); spray(S, 'bubble', V(0, 1, -2), 70, [FOAM, SEA, '#fff'], { v: 9, up: 5, grav: 6, size: 0.28, life: 1.7 }); S.fx.ring(V(0, 0.2, 0), FOAM, 0.6, 12, 0.9); }],
  ],
};
