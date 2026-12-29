// Gelo: cristais facetados de verdade, flocos de seis pontas, névoa rasteira e um jardim inteiro que se parte.
import { THREE, rand, V, UP, FRONT, col, SPH, energy, basic, heading, lam, part, flat, floor, wall, glowUp, coil, during, sign, within, chest, bits, rays, jet, sprout, LOOP, mergeGeometries, BOX } from './kit.js';
const ICE = '#a8ecff', WHITE = '#ffffff', DEEP = '#2a5a86', MID = '#6cc6ee';
export const CRYSTAL = mergeGeometries([new THREE.CylinderGeometry(0.16, 0.2, 0.7, 6).translate(0, 0.35, 0).toNonIndexed(), new THREE.ConeGeometry(0.16, 0.36, 6).translate(0, 0.88, 0).toNonIndexed()]), SHARD = new THREE.OctahedronGeometry(1).scale(0.09, 0.09, 0.5);
export const FLAKE = mergeGeometries(Array.from({ length: 6 }, (_, i) => mergeGeometries([new THREE.PlaneGeometry(0.07, 1).translate(0, 0.5, 0), new THREE.PlaneGeometry(0.06, 0.34).rotateZ(0.9).translate(0.13, 0.6, 0), new THREE.PlaneGeometry(0.06, 0.34).rotateZ(-0.9).translate(-0.13, 0.6, 0), new THREE.PlaneGeometry(0.05, 0.22).rotateZ(0.9).translate(0.09, 0.84, 0), new THREE.PlaneGeometry(0.05, 0.22).rotateZ(-0.9).translate(-0.09, 0.84, 0)]).rotateZ(i * Math.PI / 3)));
export const FLAKEF = FLAKE.clone().rotateX(-Math.PI / 2);
const ice = (o = 0.86) => { const m = lam(0xb6ecff, 0x1d5c80, o); return m; };
export const splinters = (fx, p, d, n, v, s = 0.16) => bits(fx, p, d, n, v, { geo: SHARD, colors: [0xffffff, 0xa8ecff, 0x6cc6ee], size: s * 2.4, life: 0.65, fall: 10, spread: 0.9, lit: true });
export const mist = (fx, p, r, n) => { for (let i = 0; i < n; i++) { const q = within(p, r, rand(0.1, 0.5)); fx.dark.add(q.x, q.y, q.z, rand(0.7), rand(0.1, 0.5), rand(0.7), col('#dff6ff'), rand(0.7, 1.4), rand(0.8, 1.4), 0, 0.8, 0.3); } };
const snow = (fx, p, r, n) => { for (let i = 0; i < n; i++) { const q = within(p, r, rand(1, 3)); fx.glow.add(q.x, q.y, q.z, rand(0.5), -0.6, rand(0.5), col(i % 2 ? WHITE : ICE), 0.09, 1.2, 0.3); } };
const cluster = (fx, p, r, n, h, life) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(0.2), q = i % 4 ? r * rand(0.55, 1) : r * rand(0, 0.35), x = Math.cos(a), z = Math.sin(a), s = rand(0.8, 1.7); sprout(fx, V(p.x + x * q, p.y - 0.05, p.z + z * q), CRYSTAL, ice(), life * rand(0.85, 1.1), { s: [s, h * rand(0.6, 1.2) * (1.25 - q / r * 0.5), s], tilt: rand(0.34), rise: 11 }); } };

export default {
  cast: {
    0(fx, ch, { combo }) { const h = ch.boneWorld(combo % 2 ? 'handL' : 'handR'); sign(fx, FLAKE, ICE, h, 0.2, { s: 0.3, up: 0, spin: 2, grow: 12 }); fx.glow.add(h.x, h.y, h.z, 0, 0, 0, col(WHITE), 0.3, 0.12); },
    1(fx, ch, { p }) { fx.ring(p, ICE, 0.3, 1.9, 0.35); splinters(fx, chest(p, 0.2), UP, 8, 5); during(fx, ch, 0.36, 0.035, q => { snow(fx, V(q.x, q.y - 0.6, q.z), 0.5, 3); mist(fx, q, 0.4, 1); }); }, 2(fx, ch) { fx.follow(ch, 'handR', 0.2, WHITE, MID, 0.05, 0.22); },
    3(fx, ch, { p }) { fx.gather(chest(p, 0.4), 0.17, [WHITE, ICE], 1.7); }, 4(fx, ch, { p }) { fx.gather(p, 0.75, [ICE, WHITE, MID], 5); for (let i = 0; i < 3; i++) coil(fx, ch, 0.78, { r0: 2.2 - i * 0.4, r1: 0.7, y: 0.4 + i * 0.6, c: i % 2 ? WHITE : ICE, geo: LOOP, spin: i % 2 ? -9 : 9 }); snow(fx, p, 4, 34); mist(fx, p, 3, 12); },
  },
  ability: {
    2(fx, p, { a, ab, cam }) { if (!a) { const m = basic(ICE, 0.9); fx.put(FLAKEF, m, V(p.x, p.y + 0.08, p.z), ab.delay + 0.1, (k, o) => { o.scale.setScalar(ab.radius * Math.min(1, k * 1.5)); o.rotation.y = k * 0.5; }); fx.disc(p, DEEP, ab.radius, ab.delay + 0.1, { o: 0.3 }); fx.ring(p, WHITE, ab.radius, ab.radius * 0.95, ab.delay); return; }
      cluster(fx, p, ab.radius * 0.85, 20, 1.7, 1.2); fx.ring(p, WHITE, 0.4, ab.radius, 0.35); fx.ball(chest(p, 0.4), WHITE, MID, 0.4, ab.radius * 0.7, 0.35, 0.9); splinters(fx, chest(p, 0.4), UP, 16, 8); mist(fx, p, ab.radius, 12); fx.jolt(0.35, p, cam); },
    3(fx, p, { a, b, ab, ch }) { const d = heading(a, b), o = ch ? ch.boneWorld('head').addScaledVector(d, 0.2) : p; jet(fx, o, d, ab.range, ab.angle, [WHITE, ICE, MID], 30, { size: 0.36, life: 0.5 }); jet(fx, o, d, ab.range * 0.9, ab.angle, ['#dff6ff'], 12, { size: 1.1, life: 0.6, dark: true, alpha: 0.35 }); splinters(fx, o, d, 4, 17, 0.09); fx.cone(o, d, ICE, ab.range * 0.85, ab.angle * 0.7, 0.18); const q = o.clone().addScaledVector(d, rand(3, 7)); sign(fx, FLAKE, WHITE, V(q.x + rand(1.2), q.y + rand(0.6), q.z + rand(1.2)), 0.5, { s: 0.35, up: 0.2, spin: 2 }); },
    4(fx, p, { a, ab, cam }) { if (!a) { fx.ring(p, ICE, 0.6, ab.radius, 0.7); fx.jolt(0.35, p, cam); mist(fx, p, ab.radius * 0.8, 20); return; } const R = ab.finale.radius; fx.ball(chest(p), WHITE, MID, 0.8, R * 0.9, 0.55, 1.1); fx.ring(p, WHITE, 0.6, R * 1.1, 0.5); splinters(fx, chest(p), UP, 46, 15, 0.26); splinters(fx, chest(p, 0.4), UP, 30, 9, 0.16); rays(fx, chest(p, 0.5), 34, R, 0.45, { c: ICE, c2: WHITE, w: 1.6, tall: 0.4 }); snow(fx, p, R, 40); mist(fx, p, R, 24); fx.jolt(0.9, p, cam); },
  },
  shot(fx, s) { const o = new THREE.Group(); part(o, SHARD, basic(WHITE, 1), 0, 0, 0.08, [1.1, 1.1, 0.7]); part(o, SHARD, ice(0.95), 0, 0, 0, [1.7, 1.7, 1.05]); part(o, SHARD, basic(MID, 0.45), 0, 0, -0.25, [1.8, 1.8, 1.5]); return o; },
  shotStep(fx, s, dt) { s.o.rotateZ(dt * 10); if (Math.random() < 0.5) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(0.4), rand(0.4), rand(0.4), col(Math.random() < 0.5 ? WHITE : ICE), 0.1, 0.3); },
  shotEnd(fx, s, q, hit) { splinters(fx, q, s.v.clone().normalize().negate(), hit ? 6 : 3, 5, 0.08); if (hit) sign(fx, FLAKE, ICE, q, 0.25, { s: 0.4, up: 0, spin: 2, grow: 10 }); },
  hit(fx, p, slot) { if (slot === 7) { const f = V(p.x, p.y - 1, p.z); cluster(fx, f, 0.7, 9, 1.9, 1.3); fx.ball(p, WHITE, MID, 0.3, 1.3, 0.3, 1.2); sign(fx, FLAKE, WHITE, V(p.x, p.y + 1.4, p.z), 0.9, { s: 0.55, up: 0.2, spin: 1 }); mist(fx, f, 0.8, 6); return; } splinters(fx, p, UP, slot ? 5 : 3, 4, 0.07); fx.ring(p, ICE, 0.1, 0.6, 0.18, { y: 0, normal: V(rand(), 0.3, rand()).normalize() }); },
  entities: {
    pool: {
      make(fx, e) { const R = e.R = e.def.abilities[0].wake.radius; e.f = floor(R, WHITE, MID, `float n=ns(p*4.+3.),c=smoothstep(.035,.0,abs(fract(ns(p*2.6)*5.)-.5));float e=1.-smoothstep(.78+n*.16,.86+n*.16,r);m=e*(.5+c*.45);q=mix(c2,c1,c*.8+n*.25);`, 0.8); e.s = part(e.o, FLAKEF, basic(WHITE, 0.8), 0, 0.12, 0, 0.01); e.o.rotation.y = rand(3); e.o.add(e.f); for (let i = 0; i < 5; i++) { const a = i * 1.26, c = part(e.o, CRYSTAL, ice(), Math.cos(a) * R * 0.85, 0, Math.sin(a) * R * 0.85, [0.5, rand(0.3, 0.55), 0.5]); c.rotation.z = rand(0.4); } },
      step(fx, e, dt) { const f = glowUp(e, [e.f], dt, { rise: 7, fall: 2.5 }); e.s.scale.setScalar(e.R * 0.7 * f + 0.01); e.s.material.opacity = 0.75 * f; e.o.scale.y = Math.max(0.01, f); if (Math.random() < dt * 5) mist(fx, e.o.position, e.R * 0.7, 1); },
      end(fx, e, p) { splinters(fx, chest(p, 0.1), UP, 5, 4, 0.08); },
    },
    field: {
      make(fx, e) { const R = e.R = e.def.abilities[3].radius; e.f = floor(R, WHITE, MID, `float n=ns(p*6.),c=smoothstep(.03,.0,abs(fract(ns(p*3.4)*6.)-.5)),s=abs(sin(a*3.)),b=smoothstep(.95,.98,r),g=smoothstep(.05,.0,abs(s))*smoothstep(1.,.3,r);m=.42+c*.35+b*.5+g*.4;q=mix(c2,c1,clamp(c*.7+n*.3+b+g,0.,1.));`, 0.85); e.w = wall(R, 2, WHITE, MID, `float n=ns(vec2(u.x*50.,u.y*4.+t*.6));m=pow(1.-u.y,2.)*(.3+n*.6);q=mix(c2,c1,n);`, 0.6); e.o.add(e.f, e.w); e.c = Array.from({ length: 30 }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + 0.6) / 30) * R * 0.95, h = rand(0.8, 2.3), c = part(e.o, CRYSTAL, ice(0.8), Math.cos(a) * r, 0, Math.sin(a) * r); c.rotation.set(rand(0.25), rand(3), rand(0.25)); c.userData = { h, s: rand(0.8, 1.5), d: r / R * 0.35 }; return c; }); },
      step(fx, e, dt) { glowUp(e, [e.f, e.w], dt); for (const c of e.c) { const u = c.userData, f = Math.max(0.01, Math.min(1, (e.t - u.d) * 6)); c.scale.set(u.s * f, u.h * f, u.s * f); } if (e.life < 0.5) e.o.position.x += rand(0.02); if (Math.random() < dt * 22) snow(fx, e.o.position, e.R, 2); if (Math.random() < dt * 9) mist(fx, e.o.position, e.R * 0.9, 1); },
      end() {},
    },
  },
};
