// Ateliê de bonecos: feltro, botões, costura à mão, e punhos que levantam poeira e algodão.
import { THREE, rand, V, UP, col, SPH, energy, basic, heading, slash, part, flat, bits, rays, chest, during, swipe, sign, floor, wall, glowUp, within, follow, rubble, sculpt, clay, BOX, CYL, CONE, BALL, DROP, LOOP, coil } from './kit.js';
const ORANGE = '#ff9d5c', MINT = '#9fe0a0', CREAM = '#fff1d8', DUST = '#a89888';
const IMPACT = flat(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 6.283, r = i % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; })), CROSS = flat([[-0.5, 0.34], [-0.34, 0.5], [0, 0.15], [0.34, 0.5], [0.5, 0.34], [0.15, 0], [0.5, -0.34], [0.34, -0.5], [0, -0.15], [-0.34, -0.5], [-0.5, -0.34], [-0.15, 0]]);
// quatro bonecos: urso, coelho, gato e cachorro. Cores de feltro, olhos de botão, luvas de boxe.
const KIND = [
  { c: 0xb9824f, l: 0xf0d3a4, g: 0xd8433f, ears: (c, l) => [-1, 1].flatMap(s => [[BALL, c, 0.21 * s, 0.24, 0, [0.12, 0.12, 0.07]], [BALL, l, 0.21 * s, 0.24, 0.045, [0.07, 0.07, 0.04]]]) },
  { c: 0xf3e6ea, l: 0xffc2d2, g: 0x4b7fd6, ears: (c, l) => [-1, 1].flatMap(s => [[BALL, c, 0.12 * s, 0.44, -0.02, [0.075, 0.27, 0.06], [0, 0, -0.14 * s]], [BALL, l, 0.12 * s, 0.44, 0.025, [0.04, 0.2, 0.035], [0, 0, -0.14 * s]]]) },
  { c: 0x6f7688, l: 0xdfe5f0, g: 0xf0b63c, ears: (c, l) => [-1, 1].flatMap(s => [[CONE, c, 0.18 * s, 0.31, 0, [0.12, 0.22, 0.08], [0, 0, -0.25 * s]], [CONE, l, 0.18 * s, 0.3, 0.035, [0.07, 0.14, 0.05], [0, 0, -0.25 * s]]]) },
  { c: 0x8ccf90, l: 0xf4f7df, g: 0xe0703a, ears: c => [-1, 1].map(s => [BALL, c, 0.29 * s, 0.05, 0, [0.075, 0.2, 0.11], [0, 0, 0.25 * s]]) },
].map(({ c, l, g, ears }) => ({
  c, body: sculpt([[BALL, c, 0, 0, 0, [0.25, 0.28, 0.21]], [BALL, l, 0, -0.01, 0.09, [0.17, 0.2, 0.14]], ...[-0.09, 0.01, 0.11].map(y => [BOX, 0x4b3420, 0, y, 0.232, [0.06, 0.014, 0.01]]), [BOX, 0x4b3420, 0, 0.01, 0.23, [0.012, 0.25, 0.01]]]),
  head: sculpt([[BALL, c, 0, 0.06, 0, [0.31, 0.28, 0.27]], [BALL, l, 0, -0.02, 0.2, [0.14, 0.1, 0.1]], [BALL, 0x2a2020, 0, 0.03, 0.3, [0.045, 0.032, 0.03]], ...[-1, 1].flatMap(s => [[CYL, 0x1c1a22, 0.12 * s, 0.11, 0.235, [0.05, 0.03, 0.05], [1.5, 0, 0]], [BOX, 0xffffff, 0.12 * s, 0.12, 0.256, [0.05, 0.01, 0.01], [0, 0, 0.8]], [BOX, 0x4b3420, 0.13 * s, 0.2, 0.235, [0.1, 0.02, 0.02], [0, 0, 0.35 * s]]]), ...ears(c, l)]),
  arm: sculpt([[BALL, c, 0, -0.1, 0, [0.075, 0.16, 0.075]], [BALL, g, 0, -0.27, 0.02, [0.13, 0.125, 0.14]], [CYL, 0xffffff, 0, -0.18, 0, [0.085, 0.04, 0.085]]]), leg: sculpt([[BALL, c, 0, -0.08, 0, [0.1, 0.15, 0.1]], [BALL, l, 0, -0.2, 0.05, [0.105, 0.07, 0.15]]]),
}));
export function plush(o, i) { const K = KIND[i % 4], g = new THREE.Group(), q = { g, K }; o.add(g); const add = (geo, x, y, z) => { const m = part(g, geo, clay(0x120c08), x, y, z); m.castShadow = true; return m; }; q.body = add(K.body, 0, 0.5, 0); q.head = add(K.head, 0, 0.86, 0); q.arms = [-1, 1].map(s => add(K.arm, 0.25 * s, 0.62, 0)); q.legs = [-1, 1].map(s => add(K.leg, 0.13 * s, 0.27, 0)); return q; }
export const cotton = (fx, p, n, r = 0.4, v = 2.6) => { for (let i = 0; i < n; i++) fx.dark.add(p.x + rand(r), p.y + rand(r), p.z + rand(r), rand(v), rand(0.2, v), rand(v), col(i % 3 ? '#ffffff' : CREAM), rand(0.16, 0.4), rand(0.4, 0.9), 3, 2, 0.95); };
const dust = (fx, p, n, r) => { for (let i = 0; i < n; i++) fx.dark.add(p.x + rand(r), p.y + rand(0.1, 0.4), p.z + rand(r), rand(2.4), rand(0.3, 1.6), rand(2.4), col(DUST), rand(0.35, 0.75), rand(0.4, 0.8), 0, 2, 0.45); };
export const buttons = (fx, p, n, v = 6) => bits(fx, p, UP, n, v, { geo: CYL, colors: [0xd8433f, 0x4b7fd6, 0xf0b63c, 0xffffff], lit: true, size: 0.07, long: 0.4, life: 0.8, fall: 14 });
export const pow = (fx, p, s, c = ORANGE) => { sign(fx, IMPACT, c, p, 0.2, { s, up: 0, spin: 0.4 }); sign(fx, IMPACT, '#ffffff', p, 0.15, { s: s * 0.6, up: 0, spin: -0.5 }); };
let turn = 0;

export default {
  cast: {
    0(fx, ch, { combo: c, def }) { swipe(fx, ch, def, (o, yaw, d, R, q) => { const last = c === 2, h = o.clone().addScaledVector(d, R * 0.5); for (let i = 0; i < (last ? 4 : 3); i++) fx.ring(o.clone().addScaledVector(d, 0.7 + i * 0.65), i % 2 ? CREAM : ORANGE, 0.2, 0.75 + i * (last ? 0.24 : 0.12), 0.18 + i * 0.04, { y: 0, normal: last ? V(d.x, 0.9, d.z).normalize() : d }); rays(fx, h, last ? 9 : 5, last ? 2.6 : 1.8, 0.2, { c: CREAM, c2: ORANGE, dir: d, w: 1.6 }); if (last) { slash(fx, o, { yaw, tilt: 1.35, radius: R, half: 1.3, side: 1, width: 0.6, life: 0.28, c1: CREAM, c2: ORANGE }); fx.jolt(0.2, q, null); } }); },
    1(fx, ch, { p, yaw }) { const d = heading(yaw); dust(fx, p, 14, 0.5); fx.ring(p, ORANGE, 0.4, 2, 0.3); during(fx, ch, 0.36, 0.045, (q, i) => { dust(fx, q, 3, 0.3); if (i % 2 === 0) fx.ring(chest(q, 1).addScaledVector(d, 0.6), i % 4 ? CREAM : ORANGE, 0.3, 1.3, 0.22, { y: 0, normal: d }); }); },
    2(fx, ch) { cotton(fx, ch.boneWorld('handR'), 5, 0.1, 1); }, 3(fx, ch, { p }) { fx.gather(p, 0.3, [MINT, CREAM], 2.4); },
    4(fx, ch, { p }) { fx.gather(p, 0.55, [ORANGE, MINT, CREAM], 4); for (let i = 0; i < 3; i++) coil(fx, ch, 0.6, { r0: 2.4 - i * 0.5, r1: 1, y: 0.4 + i * 0.6, c: [ORANGE, MINT, CREAM][i], geo: LOOP, spin: i % 2 ? -9 : 9 }); for (let i = 0; i < 5; i++) sign(fx, CROSS, i % 2 ? ORANGE : CREAM, V(p.x + rand(1.2), p.y + rand(0.8, 2.2), p.z + rand(1.2)), 0.7, { s: 0.26, up: 0.6 }); },
  },
  ability: {
    1(fx, p, { a, cam }) { const q = chest(p); pow(fx, q, a ? 1.7 : 1); fx.ring(q, CREAM, 0.3, 2.6, 0.3, { y: 0 }); rubble(fx, p, 0.8, 7, 0.8); dust(fx, p, 12, 0.7); fx.jolt(0.6, p, cam); },
    2(fx, p, { a, b, cam }) { const q = chest(p, 0.8); if (!a) { cotton(fx, q, 16, 0.5); buttons(fx, q, 4); fx.ring(p, ORANGE, 0.3, 1.8, 0.35); return; } const e = fx.ents.get(b); if (e) { e.hit = 0.26; q.add(heading(e.o.rotation.y).multiplyScalar(0.9)); } pow(fx, q, 0.6); cotton(fx, q, 4, 0.1, 2); },
    3(fx, p, { a, ab, cam }) { if (!a) { fx.ring(p, MINT, 0.4, ab.radius, 0.5); cotton(fx, chest(p), 20, 0.8, 3.4); dust(fx, p, 14, 1); buttons(fx, chest(p), 6); fx.jolt(0.35, p, cam); return; } fx.ring(p, MINT, 0.8, ab.radius, 0.55); fx.ball(chest(p, 0.9), CREAM, MINT, 0.9, 1.9, 0.35, 0.5); for (let i = 0; i < 4; i++) sign(fx, CROSS, i % 2 ? MINT : CREAM, within(p, ab.radius * 0.8, rand(0.6, 1.2)), 0.8, { s: 0.2, up: 0.8 }); },
    4(fx, p, { a, b, cam }) { if (a) { const e = fx.ents.get(b), q = chest(p, 0.8); if (e) { e.hit = 0.26; q.add(heading(e.o.rotation.y).multiplyScalar(0.9)); } pow(fx, q, 0.55, MINT); cotton(fx, q, 3, 0.1, 2); return; } fx.ring(p, ORANGE, 0.5, 5.5, 0.5); fx.ring(p, MINT, 0.3, 3.6, 0.45); fx.ball(chest(p), CREAM, ORANGE, 0.5, 2.6, 0.35); cotton(fx, chest(p), 40, 1.6, 5); buttons(fx, chest(p), 14, 9); fx.jolt(0.6, p, cam); },
  },
  hit(fx, p, slot) { if (slot) { cotton(fx, p, 3, 0.15); fx.ring(p, MINT, 0.15, 0.8, 0.2, { y: 0 }); return; } pow(fx, p, 0.7); fx.burst(p, CREAM, 7, 8, 0.12, 0.2); fx.ring(p, ORANGE, 0.2, 1.2, 0.2, { y: 0, normal: V(rand(), 0.2, rand()).normalize() }); },
  entities: {
    hound: {
      make(fx, e, yaw) { e.q = plush(e.o, turn++); e.o.rotation.y = yaw; e.hit = 0; e.n = 0; e.o0 = rand(6); cotton(fx, chest(e.o.position, 0.7), 12, 0.4); fx.ring(e.o.position, ORANGE, 0.2, 1.2, 0.3); },
      step(fx, e, dt, k) {
        const q = e.q, v = Math.min(1.3, follow(e, k, dt) / 7), f = e.t * 16 + e.o0, h = e.hit > 0 ? Math.sin((1 - e.hit / 0.26) * Math.PI) : 0; if (e.hit > 0 && (e.hit -= dt) <= 0) e.n++; const b = Math.abs(Math.sin(f)) * v;
        q.legs.forEach((l, i) => { l.rotation.x = Math.sin(f + i * Math.PI) * 1.1 * v; }); q.arms.forEach((l, i) => { const on = h && e.n % 2 === i; l.rotation.set(on ? -1.7 * h - 0.6 : -1.1 + Math.sin(f + i * Math.PI) * 0.5 * v, 0, (i ? 1 : -1) * 0.28); l.position.z = on ? h * 0.32 : 0.05; }); const s = Math.min(1, e.t * 5) * Math.min(1, e.life * 6) * 1.3; q.g.position.y = b * 0.17; q.g.scale.set(s * (1 + (0.06 - b * 0.06)), s * (0.95 + b * 0.09), s); q.g.rotation.x = 0.16 * v + h * 0.25; q.g.rotation.y = h * (e.n % 2 ? -0.5 : 0.5); q.head.rotation.z = Math.sin(e.t * 5 + e.o0) * 0.14; q.body.rotation.z = Math.sin(f) * 0.07 * v;
      },
      end(fx, e, p) { const q = chest(p, 0.7); cotton(fx, q, 26, 0.4, 4); buttons(fx, q, 4); bits(fx, q, UP, 6, 5, { geo: DROP, colors: [e.q.K.c, 0xf0d3a4], lit: true, size: 0.11 }); },
    },
    totem: {
      make(fx, e, yaw) { const R = e.R = e.def.abilities[2].radius; e.q = plush(e.o, 0); e.q.legs.forEach((l, i) => { l.rotation.x = -1.4; l.rotation.z = (i ? 1 : -1) * 0.3; l.position.set((i ? 1 : -1) * 0.17, 0.2, 0.1); }); e.q.body.position.y = 0.34; e.q.head.position.y = 0.7; e.q.arms.forEach((l, i) => { l.position.y = 0.47; l.rotation.set(-1.35, 0, (i ? -1 : 1) * 0.35); }); e.o.rotation.y = yaw;
        e.f = floor(R, MINT, ORANGE, 'float b=smoothstep(.015,.0,abs(r-.965)),s=smoothstep(.016,.0,abs(r-.88))*step(.4,fract(a*7.639)),i=smoothstep(.016,.0,abs(r-.42))*step(.4,fract(a*3.82)),x=smoothstep(.02,.0,abs(abs(fract(a*1.273+.5)-.5)*r*1.6-abs(r-.65)))*step(abs(r-.65),.07);m=.10+b*.9+(s+i)*.85+x*.9;q=mix(c1,c2,clamp(s+i,0.,1.));', 0.5); e.w = wall(R, 0.8, MINT, CREAM, 'm=pow(1.-u.y,1.8)*(.22+.5*step(.5,fract(u.x*60.))*step(u.y,.12));', 0.3); e.o.add(e.f, e.w); },
      step(fx, e, dt) { glowUp(e, [e.f, e.w], dt); const f = Math.min(1, e.t * 4), d = Math.max(0, 1 - f) ** 2 * 5, s = Math.min(1, e.life * 5) * 2.6, b = Math.sin(e.t * 3) * 0.02, l = e.t > 0.25 && e.t < 0.6 ? Math.sin((e.t - 0.25) / 0.35 * Math.PI) * 0.16 : 0; e.q.g.position.y = d; e.q.g.scale.set(s * (1 + l), s * (1 - l + b), s * (1 + l)); e.q.head.rotation.z = Math.sin(e.t * 1.4) * 0.12; e.q.head.rotation.y = Math.sin(e.t * 0.8) * 0.3; if (Math.random() < dt * 7) { const q = within(e.o.position, e.R * 0.85, 0.2); fx.glow.add(q.x, q.y, q.z, 0, 1, 0, col(MINT), 0.16, 0.8, 0, 0.4); } },
      end(fx, e, p) { cotton(fx, chest(p), 40, 0.9, 5); buttons(fx, chest(p), 8); fx.ring(p, MINT, e.R, 0.5, 0.45); },
    },
  },
};
