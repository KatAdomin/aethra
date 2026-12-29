// Desfile de maldições: bichos de carne roxa com olhos e dentes demais, um dragão pálido e a espiral que engole todos.
import { THREE, rand, V, UP, col, SPH, energy, basic, heading, part, flat, curve, bits, rays, beam, chest, during, soaring, landing, span, aimed, coil, follow, within, sculpt, clay, BALL, CONE, BOX, DROP, LOOP } from './kit.js';
import { FLESH, DARK, PALE, TOOTH, KIND, eye, teeth, solid, actor, fly, flutter } from './curses.js';
const VIOLET = '#b58cff', DEEP = '#4a2b8c', NIGHT = '#170d28', BONE = '#fbf1da', GOLD = '#f1d795';
// a arraia: corpo e duas asas que batem
export const MANTA = sculpt([[BALL, FLESH, 0, 0, 0, [0.52, 0.15, 0.95]], [BALL, PALE, 0, -0.06, 0.05, [0.42, 0.12, 0.8]], ...[-1, 1].flatMap(s => [[CONE, FLESH, 0.24 * s, -0.01, 1.02, [0.07, 0.4, 0.05], [1.57, 0, 0.35 * s]], ...eye(0.36 * s, 0.09, 0.62, 0.08, 0xe2b84a)]), [CONE, DARK, 0, 0.02, -1.55, [0.07, 1.5, 0.05], [-1.57, 0, 0]], ...[0, 1, 2, 3].map(i => [BALL, DARK, 0, 0.13, 0.3 - i * 0.3, [0.1 - i * 0.015, 0.04, 0.11]])]);
export const MWING = sculpt([[flat([[0, 0.75], [0.5, 0.62], [1.15, 0.2], [1.75, -0.4], [1.2, -0.32], [0.6, -0.42], [0, -0.7]], 0.05).rotateX(-Math.PI / 2), FLESH, 0, 0, 0], [flat([[0.05, 0.5], [0.5, 0.42], [1.05, 0.08], [0.6, -0.2], [0.05, -0.45]], 0.02).rotateX(-Math.PI / 2), PALE, 0, -0.03, 0]]);
// o dragão: cabeça, queixo e gomos do corpo
export const HEAD = sculpt([[BALL, 0xf1ecfb, 0, 0.1, 0, [0.62, 0.5, 0.8]], [BALL, 0xf1ecfb, 0, 0.06, 0.85, [0.4, 0.26, 0.75]], [BALL, 0xd9cdf2, 0, 0.26, 1.42, [0.24, 0.12, 0.16]], ...[-1, 1].flatMap(s => [[CONE, GOLD, 0.34 * s, 0.66, -0.35, [0.1, 1, 0.1], [-0.95, 0, -0.3 * s]], [CONE, GOLD, 0.5 * s, 0.5, -0.62, [0.07, 0.6, 0.07], [-1.2, 0, -0.75 * s]], [CONE, 0xb58cff, 0.6 * s, 0.05, -0.4, [0.16, 0.8, 0.08], [-1.5, 0, -0.7 * s]], [BOX, 0xd9cdf2, 0.3 * s, 0.4, 0.42, [0.26, 0.1, 0.4], [0.2, 0, -0.35 * s]], ...eye(0.38 * s, 0.24, 0.42, 0.13, 0xe2b84a), [CONE, TOOTH, 0.26 * s, -0.22, 1.22, [0.07, 0.34, 0.07], [Math.PI, 0, 0]]]), ...teeth(7, 0.3, -0.14, 1.2, 0.18, -1)]);
export const JAW = sculpt([[BALL, 0xd9cdf2, 0, -0.04, 0.55, [0.34, 0.14, 0.72]], [BALL, 0x8c2f4a, 0, 0.05, 0.5, [0.24, 0.08, 0.55]], ...teeth(7, 0.26, 0.14, 0.98, 0.17), [CONE, GOLD, 0, -0.26, 0.6, [0.08, 0.5, 0.08], [2.7, 0, 0]]]);
const RIB = i => { const s = 1 - i * 0.052, hue = [0xf1ecfb, 0xe6dcfa, 0xd5c7f4][i % 3]; return sculpt([[BALL, hue, 0, 0, 0, [0.52 * s, 0.5 * s, 0.56]], [BALL, 0xfff6df, 0, -0.16 * s, 0, [0.38 * s, 0.38 * s, 0.5]], [CONE, [0xff8fa8, 0xffd27a, 0x9be0b0, 0x7fc4ff, 0xb58cff][i % 5], 0, 0.62 * s, -0.12, [0.1, 0.5 * s, 0.24], [-0.5, 0, 0]], ...(i === 2 || i === 7 ? [-1, 1].flatMap(k => [[CONE, hue, 0.55 * k, -0.35, 0.1, [0.13, 0.7, 0.13], [Math.PI - 0.5, 0, 0.6 * k]], [CONE, GOLD, 0.72 * k, -0.68, 0.32, [0.06, 0.26, 0.06], [2, 0, 0]]]) : [])]); };
const RIBS = Array.from({ length: 13 }, (_, i) => RIB(i));
export const HL = 12, HELIX = [[1, 0, 0.075], [0.8, 2.1, 0.05], [0.92, 4.2, 0.06]].map(([r0, a0, w]) => curve(t => { const a = t * 26 + a0, r = r0 * (0.3 + 0.7 * Math.min(1, t * 5)); return [Math.cos(a) * r, Math.sin(a) * r, t * HL]; })(170, w, 5)), SWIRL = curve(t => { const a = t * 13, r = 0.04 + t * 0.96; return [Math.cos(a) * r, Math.sin(a) * r, 0]; })(110, 0.028, 4), ROD = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
export const smoke = (fx, p, n, r = 0.3, s = 0.4, v = 1.6) => { for (let i = 0; i < n; i++) fx.dark.add(p.x + rand(r), p.y + rand(r), p.z + rand(r), rand(v), rand(0.2, v), rand(v), col(i % 3 ? NIGHT : DEEP), s * rand(0.6, 1.3), rand(0.35, 0.8), -0.4, 2, 0.75); };
export const goo = (fx, p, n, v = 5, s = 0.09) => bits(fx, p, UP, n, v, { geo: DROP, colors: [VIOLET, '#6b43b8', DEEP], size: s, life: 0.55, fall: 12, spread: 0.9, long: 1.3 });
const shade = (fx, p, R, life) => { fx.disc(p, NIGHT, R, life, { o: 0.85, dark: true, grow: 0.5 }); fx.ring(p, VIOLET, 0.2, R * 1.15, 0.4); };
let turn = 0;

export default {
  cast: {
    0(fx, ch, { combo }) { ch.fifth = combo === 4; const h = ch.boneWorld(combo % 2 ? 'handL' : 'handR'), d = heading(ch.root.rotation.y); smoke(fx, h, combo === 4 ? 8 : 3, 0.08, 0.26, 1); fx.ring(h, VIOLET, 0.08, combo === 4 ? 0.9 : 0.5, 0.18, { y: 0, normal: d }); },
    1(fx, ch, { p, def }) {
      const T = def.abilities[0].duration + 0.15, g = new THREE.Group(); solid(g, MANTA); const w = [-1, 1].map(s => { const m = solid(g, MWING, 0.3 * s, 0, 0.05); m.scale.x = s; m.material.side = THREE.DoubleSide; return m; }); shade(fx, p, 1.6, 0.7); smoke(fx, chest(p, 0.2), 18, 0.7, 0.6);
      actor(fx, g, T, (k, o, dt) => { const q = ch.root.position, y = ch.root.rotation.y, t = k * T, a = Math.sin(t * 7) * 0.42; o.visible = ch.root.visible && !!ch.root.parent; o.position.set(q.x, q.y - 0.12 - (1 - Math.min(1, t / 0.2)) * 1.2, q.z); o.rotation.set(-0.06 + Math.sin(t * 7 + 1) * 0.05, y, Math.sin(t * 2.3) * 0.07, 'YXZ'); w[0].rotation.z = -a; w[1].rotation.z = a; o.scale.setScalar(1.15 * span(k, T, 0.2)); });
      landing(fx, ch, fx.list[fx.list.length - 1]); soaring(fx, ch, T - 0.1, 0.07, (q, i) => { const d = heading(ch.root.rotation.y), s = i % 2 ? 1.7 : -1.7; smoke(fx, V(q.x - d.x * 0.9, q.y - 0.15, q.z - d.z * 0.9), 1, 0.4, 0.4, 0.6); fx.glow.add(q.x + d.z * s, q.y, q.z - d.x * s, -d.x * 2, 0, -d.z * 2, col(i % 4 ? VIOLET : GOLD), 0.16, 0.45); });
    },
    2(fx, ch, { p }) { const d = heading(ch.root.rotation.y); shade(fx, V(p.x - d.x, p.y, p.z - d.z), 2, 0.8); fx.gather(p, 0.28, [VIOLET, BONE, GOLD], 2.6); fx.follow(ch, 'handR', 0.28, BONE, VIOLET, 0.06, 0.24); },
    3(fx, ch, { p }) { shade(fx, p, 3, 1); during(fx, ch, 0.3, 0.05, q => smoke(fx, within(q, 2.2, 0.1), 3, 0.2, 0.5)); },
    4(fx, ch, { p }) { // todas as maldições rodam em volta e somem dentro da bola
      shade(fx, p, 4.2, 1.2); fx.gather(p, 0.9, [VIOLET, DEEP, GOLD], 5); const hold = q => ch.boneWorld('handR', q).lerp(ch.boneWorld('handL'), 0.5).addScaledVector(heading(ch.root.rotation.y), 0.45);
      const c = new THREE.Vector3(), g = new THREE.Group(), L = Array.from({ length: 16 }, (_, i) => { const b = i % 4 ? fly(g, rand(1, 1.7)) : solid(g, KIND[(i / 4 | 0) % 3].body, 0, 0, 0, 0.55); b.userData.i = i; return b; });
      actor(fx, g, 0.98, (k, o) => { hold(c); for (const b of L) { const i = b.userData.i, e = Math.max(0, Math.min(1, (k * 1.25 - i * 0.015))), r = 4.2 * (1 - e ** 1.6), a = i * 0.785 + e * 9, s = i % 4 ? 1.4 : 0.55; b.position.set(c.x + Math.cos(a) * r, c.y + Math.sin(a * 1.3 + i) * r * 0.4, c.z + Math.sin(a) * r); b.rotation.set(0, -a, 0); b.scale.setScalar(Math.max(0.01, s * Math.min(1, k * 8) * Math.min(1, r * 0.6))); if (i % 4) flutter(b, k + i); } });
      const m = energy(VIOLET, NIGHT, 1.2); fx.put(SPH, m, p.clone(), 1, (k, o, dt) => { hold(o.position); o.scale.setScalar(0.08 + k * 0.62 + Math.sin(k * 60) * 0.02); m.uniforms.t.value += dt * 3; });
      for (const [c1, s] of [[BONE, 1], [VIOLET, 1.35]]) { const n = basic(c1, 0.9); fx.put(SWIRL, n, p.clone(), 1, (k, o, dt) => { hold(o.position); if (fx.camera) o.quaternion.copy(fx.camera.quaternion); o.rotateZ(k * 16 * s); o.scale.setScalar((0.25 + k * 0.75) * s); n.opacity = 0.9 * Math.min(1, k * 4); }); }
      for (let i = 0; i < 3; i++) coil(fx, ch, 0.95, { r0: 2.8 - i * 0.5, r1: 0.7, y: 0.4 + i * 0.6, c: [VIOLET, GOLD, DEEP][i], geo: LOOP, spin: i % 2 ? -11 : 11 });
    },
  },
  ability: {
    2(fx, p, { b, cam }) { const d = heading(b); smoke(fx, chest(p), 22, 0.9, 0.7, 3); fx.ring(chest(p, 1.2), BONE, 0.4, 3, 0.35, { y: 0, normal: d }); fx.ring(p, VIOLET, 0.5, 3.4, 0.4); fx.jolt(0.5, p, cam); },
    3(fx, p, { a, b, cam }) { if (!a) { fx.ring(p, VIOLET, 0.4, 3.8, 0.5); smoke(fx, p, 26, 1.4, 0.7, 3); goo(fx, chest(p, 0.2), 10, 6); fx.jolt(0.25, p, cam); return; } const e = fx.ents.get(b), q = chest(p, 0.8); if (e) { e.hit = 0.28; q.add(heading(e.o.rotation.y).multiplyScalar(0.9)); } goo(fx, q, 4, 4, 0.07); fx.burst(q, BONE, 5, 6, 0.1, 0.18); smoke(fx, q, 3, 0.15, 0.3); },
    4(fx, p, { a, ch, cam }) {
      const o = ch ? ch.boneWorld('handR').lerp(ch.boneWorld('handL'), 0.5).addScaledVector(heading(ch.root.rotation.y), 0.4) : p.clone(), d = p.clone().sub(o), L = d.length() || 0.01; d.divideScalar(L);
      const core = basic(NIGHT, 0.92); aimed(fx, ROD, core, o, d, 0.26, (k, q) => { const w = 0.62 * (1 - k * 0.5); q.scale.set(w, w, L); core.opacity = 0.92 * (1 - k); }); beam(fx, o, p, { c1: '#e9d8ff', c2: VIOLET, c3: DEEP, w: 0.6, life: 0.24, rings: 0, sparks: 20 });
      HELIX.forEach((g, i) => { const m = basic([VIOLET, GOLD, '#7a4fd0'][i], 0.95), roll = a * 1.9, e = aimed(fx, g, m, o, d, 0.32, (k, q, dt) => { const w = 1.12 + k * 0.3; q.scale.set(w, w, L / HL); q.rotateZ(dt * 20); m.opacity = 0.95 * Math.min(1, (1 - k) * 2.4); }); e.o.rotateZ(roll); });
      const m = basic(BONE, 0.9), s = aimed(fx, SWIRL, m, o, d, 0.3, (k, q, dt) => { q.scale.setScalar(1.1 + k * 0.7); q.rotateZ(dt * 22); m.opacity = 0.9 * (1 - k); }); s.o.rotateZ(a);
      for (let i = 0; i < 3; i++) { const t = rand(1, Math.max(1.5, L * 0.8)), g = new THREE.Group(), h = fly(g, rand(1.3, 2)), r = rand(3), q0 = o.clone().addScaledVector(d, t); g.position.copy(q0); actor(fx, g, 0.3, (k, x) => { x.position.copy(q0).addScaledVector(d, k * 7); x.position.x += Math.cos(r + k * 9) * 0.9; x.position.y += Math.sin(r + k * 9) * 0.9; x.lookAt(x.position.x + d.x, x.position.y + d.y, x.position.z + d.z); flutter(h, k); x.scale.setScalar(Math.min(1, (1 - k) * 4)); }); }
      fx.ball(p, VIOLET, NIGHT, 0.4, 2.4, 0.32, 1.1); smoke(fx, p, 6, 0.8, 0.7, 4); goo(fx, p, 5, 9, 0.12); if (a % 3 === 0) rays(fx, p, 9, 2.6, 0.28, { c: VIOLET, c2: BONE, w: 1.4 }); fx.jolt(a ? 0.22 : 0.8, o, cam);
    },
  },
  shot(fx, s) { const o = new THREE.Group(); s.big = s.bounced ? s.big : !!s.ch?.fifth; s.f = fly(o, s.big ? 2.5 : 1.25); o.userData.roll = rand(0.35); return o; },
  shotStep(fx, s) { flutter(s.f, s.t); s.f.position.y = Math.sin(s.t * 21) * 0.07; s.o.scale.setScalar(Math.min(1, 0.35 + s.t * 7)); fx.dark.add(s.p.x, s.p.y, s.p.z, 0, 0.2, 0, col(NIGHT), 0.28, 0.3, 0, 0, 0.6); if (Math.random() < 0.6) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(0.3), rand(0.3), rand(0.3), col(VIOLET), 0.14, 0.32); },
  shotEnd(fx, s, q, hit) { const b = s.big; goo(fx, q, b ? 12 : hit ? 6 : 3, b ? 7 : 4, 0.07); smoke(fx, q, b ? 10 : 4, b ? 0.4 : 0.1, b ? 0.6 : 0.3); if (b) fx.ball(q, VIOLET, NIGHT, 0.2, 1.9, 0.28, 1.1); fx.ring(q, VIOLET, 0.1, b ? 2.2 : 0.7, 0.2, { y: 0, normal: s.v.clone().normalize() }); },
  hit(fx, p, slot) { goo(fx, p, slot === 4 ? 2 : 5, 5, 0.08); fx.burst(p, slot ? BONE : VIOLET, 6, 6, 0.11, 0.22); fx.ring(p, slot === 2 ? GOLD : VIOLET, 0.12, slot === 2 ? 1.8 : 0.8, 0.22, { y: 0, normal: V(rand(), 0.3, rand()).normalize() }); if (slot === 2) { rays(fx, p, 9, 2, 0.25, { c: BONE, c2: VIOLET }); smoke(fx, p, 5); } },
  entities: {
    hound: {
      make(fx, e, yaw) { const K = e.K = KIND[turn++ % 3]; e.g = new THREE.Group(); e.o.add(e.g); e.b = solid(e.g, K.body); e.j = solid(e.g, K.jaw, ...K.at); e.o.rotation.y = yaw; e.hit = 0; e.o0 = rand(6); shade(fx, e.o.position, 1.1, 0.8); smoke(fx, chest(e.o.position, 0.4), 10, 0.4, 0.6); },
      step(fx, e, dt, k) {
        const v = Math.min(1.3, follow(e, k, dt) / 7), f = e.t * 11 + e.o0; if (e.hit > 0) e.hit -= dt; const h = e.hit > 0 ? Math.sin((1 - e.hit / 0.28) * Math.PI) : 0, rise = Math.min(1, e.t * 3), s = Math.min(1, e.life * 5) * 1.15;
        e.g.position.set(0, e.K.up + (rise - 1) * 1.1 + Math.abs(Math.sin(f)) * 0.12 * (0.4 + v), h * 0.55); e.g.rotation.set(0.12 * v + h * 0.4, 0, Math.sin(f) * 0.1 * (0.3 + v)); e.g.scale.set(s * (1 - Math.sin(f * 2) * 0.05), s * (1 + Math.sin(f * 2) * 0.06), s * (1 + h * 0.15)); e.j.rotation.x = 0.18 + Math.sin(e.t * 4 + e.o0) * 0.1 + h * 0.75; if (Math.random() < dt * 16) smoke(fx, chest(e.o.position, 0.3), 1, 0.3, 0.42, 0.6);
      },
      end(fx, e, p) { smoke(fx, chest(p, 0.6), 20, 0.4, 0.6, 3); goo(fx, chest(p, 0.6), 9, 6); fx.ring(p, VIOLET, 0.2, 1.4, 0.3); },
    },
    tide: {
      make(fx, e, yaw) { e.o.rotation.y = yaw; e.h = new THREE.Group(); e.o.add(e.h); e.a = solid(e.h, HEAD); e.j = solid(e.h, JAW, 0, -0.2, 0.18); e.fio = [-1, 1].map(s => { const w = part(e.h, LOOP, basic(GOLD, 0.9), 0.55 * s, 0.05, 1, [0.55, 0.9, 0.8]); w.rotation.set(0, s > 0 ? 2.2 : -2.6, 0.4 * s); return w; }); e.r = RIBS.map(g => solid(e.o, g)); e.n = 0; },
      step(fx, e, dt, k) {
        follow(e, k, dt); const f = Math.min(1, e.t * 5), g = Math.max(0.01, Math.min(1, e.life * 6)), at = z => [Math.sin(e.t * 9 + z * 0.95) * 0.5 * Math.min(1, -z * 0.35 + 0.25), 1.35 + Math.sin(e.t * 7 + z * 0.8) * 0.4, z];
        e.h.position.set(...at(0)); e.h.position.z = 0.4; e.h.rotation.set(Math.sin(e.t * 7) * 0.12, Math.sin(e.t * 9 + 1.4) * 0.14, Math.sin(e.t * 5) * 0.12); e.h.scale.setScalar(1.25 * f * g); e.j.rotation.x = 0.3 + Math.sin(e.t * 16) * 0.2;
        const run = e.t * e.def.abilities[1].speed + 0.6; e.r.forEach((o, i) => { const z = -0.55 - i * 0.68, a = at(z), b = at(z + 0.1), on = Math.min(1, Math.max(0, run + z)) * g; o.position.set(...a); o.rotation.set(-(b[1] - a[1]) * 7, (b[0] - a[0]) * 7, Math.sin(e.t * 6 - i * 0.5) * 0.25); o.scale.setScalar(Math.max(0.01, 1.25 * on)); });
        const p = e.o.position, d = heading(e.o.rotation.y); for (let i = 0; i < 3; i++) { const z = rand(0, 7), c = ['#ff8fa8', '#ffd27a', '#9be0b0', '#7fc4ff', VIOLET][Math.random() * 5 | 0]; fx.glow.add(p.x - d.x * z + rand(0.8), p.y + rand(0.5, 2.3), p.z - d.z * z + rand(0.8), d.x * 3, rand(0.6), d.z * 3, col(c), 0.24, 0.5); } smoke(fx, V(p.x - d.x * 2, p.y + 0.3, p.z - d.z * 2), 1, 0.9, 0.6); if ((e.n += dt) > 0.1) { e.n = 0; fx.ring(V(p.x + d.x, p.y + 1.35, p.z + d.z), BONE, 0.8, 2.3, 0.3, { y: 0, normal: d, o: 0.6 }); } fx.shake = Math.max(fx.shake, 0.06);
      },
      end(fx, e, p) { const d = heading(e.o.rotation.y); for (let i = 0; i < 7; i++) { const q = V(p.x - d.x * i, p.y + 1.2, p.z - d.z * i); smoke(fx, q, 5, 0.6, 0.7, 2.4); fx.burst(q, ['#ff8fa8', '#ffd27a', '#9be0b0', '#7fc4ff', VIOLET][i % 5], 6, 5, 0.18, 0.5); } fx.ring(p, VIOLET, 0.5, 3, 0.4); },
    },
  },
};
