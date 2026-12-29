// Alma moldável: massa azul-acinzentada que estica, pontos de costura cor-de-rosa e criaturinhas deformadas que correm.
import { THREE, rand, V, UP, col, SPH, energy, basic, heading, slash, lam, part, flat, curve, follow, coil, during, sign, chest, swipe, bits, rays, DROP, HOOP } from './kit.js';
const MAIN = '#a9c4e8', PINK = '#ff8fb0', DEEP = '#3b4a6b', PALE = '#eef4ff';
export const X = flat([[-0.5, 0.36], [-0.36, 0.5], [0, 0.14], [0.36, 0.5], [0.5, 0.36], [0.14, 0], [0.5, -0.36], [0.36, -0.5], [0, -0.14], [-0.36, -0.5], [-0.5, -0.36], [-0.14, 0]]), PALM = flat([[-0.3, -0.5], [0.24, -0.5], [0.36, -0.1], [0.58, 0.06], [0.5, 0.18], [0.3, 0.1], [0.32, 0.5], [0.2, 0.52], [0.14, 0.14], [0.1, 0.62], [-0.03, 0.62], [-0.04, 0.14], [-0.14, 0.56], [-0.26, 0.52], [-0.2, 0.1], [-0.38, 0.36], [-0.48, 0.28], [-0.36, -0.06]]);
export const LIMB = curve(t => [Math.sin(t * 6) * 0.12 * (1 - t), Math.cos(t * 5) * 0.08 * (1 - t), t])(18, 0.09, 6), WAVY = curve(t => { const a = t * 6.283, r = 1 + Math.sin(a * 5) * 0.12; return [Math.cos(a) * r, Math.sin(a * 3) * 0.16, Math.sin(a) * r]; })(60, 0.04);
export const blobs = (fx, p, d, n, v, s = 0.13) => bits(fx, p, d, n, v, { geo: DROP, colors: [MAIN, DEEP, '#7f98c0', PINK], size: s, spread: 0.8, fall: 11, long: 1.5 });
export const stitch = (fx, p, n, r, life = 0.7) => { for (let i = 0; i < n; i++) sign(fx, X, i % 3 ? PINK : PALE, V(p.x + rand(r), p.y + rand(r), p.z + rand(r)), rand(0.6, 1.1) * life, { s: rand(0.12, 0.24), up: 0.25 }); };

const runner = {
  make(fx, e, yaw) { // corpo torto, cabeça grande, dois braços desiguais
    const g = e.g = new THREE.Group(), skin = lam(0x8ea6cb, 0x1a2236), dark = lam(0x4a5b80), eye = basic('#ffffff', 1), pink = lam(0xe07a9c, 0x3a1020); e.o.rotation.y = yaw; e.o.add(g); part(g, DROP, skin, 0, 0.62, 0, [0.27, 0.36, 0.24]).castShadow = true; const h = e.h = new THREE.Group(); h.position.set(0.05, 1.02, 0.1); g.add(h); part(h, DROP, skin, 0, 0.1, 0, [0.27, 0.3, 0.27]); part(h, DROP, pink, 0, -0.02, 0.22, [0.15, 0.06, 0.08]);
    for (const [x, y, s] of [[-0.11, 0.16, 0.075], [0.12, 0.2, 0.05]]) part(h, SPH, eye, x, y, 0.22, s); e.legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(0.13 * s, 0.42, 0); part(l, DROP, dark, 0, -0.2, 0, [0.085, 0.24, 0.09]); g.add(l); return l; }); e.arms = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(0.24 * s, 0.76, 0); part(l, DROP, skin, 0, s > 0 ? -0.26 : -0.18, 0, [0.075, s > 0 ? 0.34 : 0.22, 0.075]); g.add(l); return l; });
  },
  step(fx, e, dt, k) { const v = Math.min(1.3, follow(e, k, dt) / 7), f = e.t * 17; e.legs.forEach((l, i) => { l.rotation.x = Math.sin(f + i * Math.PI) * 1.1 * v; }); e.arms.forEach((l, i) => { l.rotation.x = -0.9 * v + Math.sin(f + i * 2) * 0.7 * v; l.rotation.z = (i ? 1 : -1) * 0.35; }); e.g.position.y = Math.abs(Math.sin(f)) * 0.12 * v; e.g.rotation.z = Math.sin(f) * 0.16 * v; e.g.rotation.x = 0.35 * v; e.h.rotation.z = Math.sin(e.t * 6) * 0.35; e.g.scale.setScalar(Math.min(1, e.t * 5)); if (Math.random() < dt * 9) fx.glow.add(e.o.position.x, e.o.position.y + 0.6, e.o.position.z, 0, 0.6, 0, col(PINK), 0.1, 0.4); },
  end(fx, e, p) { blobs(fx, chest(p, 0.6), UP, 9, 5); stitch(fx, chest(p, 0.8), 3, 0.3); },
};
export default {
  cast: {
    0(fx, ch, { combo: c, def }) { swipe(fx, ch, def, (o, yaw, d, R, q) => { const last = c === 2, s = c % 2 ? -1 : 1; slash(fx, o, { yaw, tilt: last ? 0 : -s * 0.32, radius: R * (last ? 1 : 0.9), half: last ? 1.4 : 1, side: s, width: 0.66, life: 0.3, c1: MAIN, c2: DEEP }); slash(fx, chest(ch.root.position, 1), { yaw, tilt: last ? 0.2 : -s * 0.32, radius: R * 0.62, half: 0.9, side: s, width: 0.3, life: 0.26, c1: PINK, c2: '#b8406a' }); blobs(fx, q, d, last ? 9 : 4, 7, 0.09); }); },
    1(fx, ch, { p }) { blobs(fx, chest(p, 0.6), UP, 14, 5); during(fx, ch, 1, 0.05, (q, i) => { fx.put(SPH, energy(MAIN, DEEP, 0.8), chest(q, 0.6 + (i % 3) * 0.35), 0.42, (k, o) => { o.scale.set(0.42 * (1 - k), 0.3 * (1 - k), 0.42 * (1 - k)); o.material.uniforms.k.value = 0.8 * (1 - k); }); if (i % 3 === 0) fx.disc(q, DEEP, 0.75, 0.6, { o: 0.5, dark: true }); }); },
    2(fx, ch) { fx.follow(ch, 'handL', 0.28, PINK, DEEP, 0.05, 0.22); fx.follow(ch, 'handR', 0.28, MAIN, DEEP, 0.05, 0.22); }, 3(fx, ch) { fx.follow(ch, 'handR', 0.24, '#ffffff', PINK, 0.06, 0.24); coil(fx, ch, 0.25, { r0: 1.2, r1: 0.5, c: PINK, spin: 18, geo: WAVY }); },
    4(fx, ch, { p }) { fx.gather(p, 0.66, [MAIN, PINK, DEEP], 3.4); during(fx, ch, 0.7, 0.1, (q, i) => { coil(fx, ch, 0.35, { r0: 1.6, r1: 0.45, y: 0.4 + i * 0.2, c: i % 2 ? PINK : MAIN, spin: i % 2 ? 15 : -15, geo: WAVY }); stitch(fx, chest(q), 2, 0.6, 0.4); }); },
  },
  ability: {
    2(fx, p, { a, ab, cam }) { if (!a) { fx.burst(chest(p), DEEP, 16, 4, 0.4, 0.5, { dark: true, alpha: 0.7 }); blobs(fx, chest(p), UP, 12, 6); return; } const c = chest(p, 0.6); fx.ball(c, PINK, DEEP, 0.3, ab.radius * 0.8, 0.3, 1); fx.ring(p, PINK, 0.3, ab.radius, 0.35); blobs(fx, c, UP, 14, 8, 0.15); fx.jolt(0.25, p, cam); },
    3(fx, p, { a, b, find, cam }) {
      if (!a) { const d = heading(b), o = p.clone(); fx.put(LIMB, basic(MAIN, 0.9), o, 0.26, (k, q) => { q.rotation.y = b; q.scale.set(2.2 * (1 - k * 0.5), 2.2 * (1 - k * 0.5), 3.2 * Math.min(1, k * 4)); q.material.opacity = 1 - k; }); return void fx.ring(o.clone().addScaledVector(d, 2.4), PINK, 0.2, 1.3, 0.25, { y: 0, normal: d }); }
      sign(fx, PALM, PINK, p, 0.6, { s: 1.5, up: 0, grow: 14 }); sign(fx, PALM, '#ffffff', p, 0.24, { s: 1.2, up: 0, grow: 18 }); fx.ball(p, '#ffe3ec', PINK, 0.2, 1.7, 0.35, 1.1); stitch(fx, p, 9, 0.7, 1); fx.jolt(0.4, p, cam); const t = find(b); during(fx, t, 2, 0.28, (q, i) => { coil(fx, t, 0.5, { r0: 0.75, r1: 0.55, y: 0.5 + (i % 4) * 0.32, c: i % 2 ? PINK : MAIN, geo: WAVY, spin: 7 }); if (i % 2) stitch(fx, chest(q), 2, 0.5, 0.6); });
    },
    4(fx, p, { ab, ch, cam }) { const c = chest(p); fx.ball(c, PALE, PINK, 0.4, 3.2, 0.45, 1); fx.ring(p, MAIN, 0.5, 5.5, 0.5); fx.ring(p, PINK, 0.4, 3.6, 0.4); rays(fx, c, 26, 3, 0.45, { c: MAIN, c2: PINK, w: 1.7 }); blobs(fx, c, UP, 24, 10, 0.17); stitch(fx, c, 10, 1.4); fx.jolt(0.6, p, cam); during(fx, ch, ab.duration, 0.6, (q, i) => { coil(fx, ch, 0.75, { r0: 0.7, r1: 0.85, y: 0.5 + (i % 3) * 0.5, c: i % 2 ? PINK : MAIN, geo: WAVY, spin: i % 2 ? 5 : -5, o: 0.75 }); }); },
  },
  hit(fx, p, slot) { blobs(fx, p, UP, slot ? 8 : 4, 5, 0.1); fx.ring(p, slot === 3 ? PINK : MAIN, 0.1, slot ? 1.1 : 0.7, 0.2, { y: 0, normal: V(rand(), 0.3, rand()).normalize() }); if (Math.random() < 0.5) stitch(fx, p, 1, 0.2, 0.5); },
  entities: { runner },
};
