// Vulcão: línguas de fogo facetadas, pedra preta com veios acesos, crateras que ficam no chão.
import { THREE, rand, V, UP, col, SPH, energy, basic, heading, lam, part, flat, floor, wall, glowUp, during, sign, within, chest, bits, rays, jet, sprout, rubble, ROCK, DROP } from './kit.js';
const FIRE = '#ff7a1f', GOLD = '#ffe08a', DARK = '#6b1f10', ASH = '#2a1a18';
const TONGUE = new THREE.ConeGeometry(0.34, 1, 6, 3).translate(0, 0.5, 0), CRAG = new THREE.CylinderGeometry(0.42, 1, 1, 8, 2).translate(0, 0.5, 0), SPIKE = new THREE.ConeGeometry(0.4, 1, 5).translate(0, 0.5, 0);
const flames = (fx, p, r, n, h, life = 0.6) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(0.3), q = r * rand(0.5, 1), s = rand(0.6, 1.1); sprout(fx, V(p.x + Math.cos(a) * q, p.y, p.z + Math.sin(a) * q), TONGUE, basic(i % 3 ? FIRE : GOLD, 0.92), life * rand(0.7, 1.2), { s: [s, h * rand(0.6, 1.2), s], tilt: rand(0.25), rise: 5, sway: 0.16, sink: 2 }); } };
const smoke = (fx, p, n, v = 3, s = 0.7) => fx.burst(p, ASH, n, v, s, 1, { dark: true, alpha: 0.6, up: 2 });
const hot = (fx, p, d, n, v, s = 0.13) => { bits(fx, p, d, n, v, { colors: [FIRE, GOLD, '#ff4a12'], size: s, life: 0.7, spread: 0.7, fall: 14 }); bits(fx, p, d, n >> 1, v * 0.8, { colors: [0x2a1a18, 0x4a2418], size: s * 1.3, life: 0.8, spread: 0.8, fall: 14, lit: true }); };
export const boulder = (r, heat = 1) => { const g = new THREE.Group(); part(g, ROCK, lam(0x33201c, 0x2a0a02), 0, 0, 0, r); part(g, SPH, energy(GOLD, '#ff3b08', heat, 0), 0, 0, 0, r * 1.28); part(g, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: FIRE, wireframe: true, transparent: true, opacity: 0.8 }), 0, 0, 0, r * 1.02).userData.own = true; return g; };

export default {
  cast: {
    0(fx, ch) { const h = ch.boneWorld('handR'); fx.ball(h, GOLD, FIRE, 0.06, 0.34, 0.16); fx.burst(h, FIRE, 5, 3, 0.14, 0.25); },
    1(fx, ch, { p }) { flames(fx, p, 0.9, 7, 1.3); hot(fx, p, UP, 14, 9); smoke(fx, p, 12); during(fx, ch, 0.5, 0.035, q => { fx.burst(chest(q, 0.2), FIRE, 4, 1.5, 0.34, 0.4); fx.dark.add(q.x, q.y, q.z, rand(0.4), 0, rand(0.4), col(ASH), 0.5, 0.7, 0, 1, 0.6); }); },
    2(fx, ch) { fx.follow(ch, 'handR', 0.24, GOLD, FIRE, 0.06, 0.26); }, 3(fx, ch, { p }) { fx.gather(p, 0.16, [FIRE, GOLD], 1.8); const h = ch.boneWorld('head'); for (let i = 0; i < 6; i++) fx.glow.add(h.x, h.y + 0.35, h.z, rand(0.6), rand(2, 4), rand(0.6), col(FIRE), 0.3, 0.5); },
    4(fx, ch, { p }) { fx.gather(p, 0.75, [FIRE, GOLD, '#ff3b08'], 5); fx.ring(p, FIRE, 5, 0.6, 0.8); during(fx, ch, 0.8, 0.12, q => { const h = ch.boneWorld('head'); fx.burst(h.setY(h.y + 0.4), GOLD, 7, 4, 0.2, 0.5, { up: 5 }); flames(fx, q, 1.6, 3, 1, 0.5); }); },
  },
  ability: {
    1(fx, p, { ab, cam }) { const R = ab.land.radius; flames(fx, p, R * 0.75, 12, 2.2, 0.7); fx.ring(p, FIRE, 0.4, R, 0.4); rubble(fx, p, R * 0.8, 14, 1.3, 0x3a2622); hot(fx, p, UP, 24, 11); smoke(fx, p, 18, 5); fx.ball(chest(p, 0.4), GOLD, '#ff3b08', 0.4, R * 0.7, 0.3); fx.jolt(0.6, p, cam); },
    2(fx, p, { cam }) { rubble(fx, p, 1.3, 10, 0.9, 0x3a2622); hot(fx, p, UP, 16, 8); smoke(fx, p, 12); fx.ring(p, FIRE, 0.3, 2.2, 0.4); fx.jolt(0.3, p, cam); },
    3(fx, p, { a, b, ab, ch, cam }) { const d = heading(a, b), o = ch ? ch.boneWorld('head').addScaledVector(d, 0.3) : p; jet(fx, o, d, ab.range, ab.angle, [FIRE, GOLD, '#ff4a12', FIRE], 40, { size: 0.75, life: 0.42, up: 2 }); jet(fx, o, d, ab.range * 0.9, ab.angle * 0.8, [ASH, DARK], 10, { size: 0.9, life: 0.6, dark: true, up: 2, alpha: 0.6 }); fx.cone(o, d, FIRE, ab.range * 0.9, ab.angle * 0.7, 0.2); hot(fx, o, d, 4, 16, 0.1); fx.jolt(0.12, p, cam); },
    4(fx, p, { a, ab, cam }) {
      if (!a) { // a rocha desce crescendo, com a sombra marcando onde cai
        fx.ring(p, '#ff3b08', ab.radius, ab.radius * 0.96, ab.delay + 0.05, { o: 0.95 }); fx.disc(p, DARK, ab.radius, ab.delay + 0.1, { o: 0.5, dark: true, grow: 0.95 }); fx.later(ab.delay * 0.5, () => fx.ring(p, GOLD, ab.radius, 0.6, ab.delay * 0.5));
        const g = boulder(2.6, 1.5), from = V(p.x + 9, p.y + 30, p.z + 6); g.position.copy(from); fx.scene.add(g); fx.list.push({ o: null, t: 0, life: ab.delay, fn: (k, _, dt) => { g.position.lerpVectors(from, V(p.x, p.y + 1, p.z), k ** 1.5); g.rotation.x += dt * 3; g.rotation.z += dt * 2; for (let i = 0; i < 3; i++) { fx.glow.add(g.position.x + rand(1.8), g.position.y + rand(1.8), g.position.z + rand(1.8), rand(1), 4, rand(1), col(i ? FIRE : GOLD), 1.1, 0.5); } if (Math.random() < 0.6) fx.dark.add(g.position.x + rand(1.5), g.position.y + 1.5, g.position.z + rand(1.5), 0, 3, 0, col(ASH), 1.3, 1, 0, 1, 0.6); if (k >= 1) { fx.scene.remove(g); fx.free(g); } } }); return;
      }
      const R = ab.radius, c = chest(p, 0.8); fx.ball(c, GOLD, '#ff3b08', 0.8, R, 0.6, 1.3); fx.ball(c, '#ffffff', GOLD, 0.5, R * 0.55, 0.35, 1.2); fx.ring(p, FIRE, 1, R * 1.25, 0.6); fx.ring(p, GOLD, 0.6, R * 0.8, 0.45); flames(fx, p, R * 0.8, 20, 4, 1); rubble(fx, p, R * 0.85, 26, 2.6, 0x3a2622); hot(fx, c, UP, 46, 17, 0.22); smoke(fx, c, 40, 9, 1.3); fx.jolt(1, p, cam);
    },
  },
  shot(fx, s) { const r = s.slot === 2 ? 0.2 : 0.17, o = boulder(r); s.g = o; s.e = [o.children[1]]; return o; },
  shotStep(fx, s, dt) { s.g.rotateX(dt * 9); fx.glow.add(s.p.x + rand(0.06), s.p.y + rand(0.06), s.p.z + rand(0.06), 0, 0.8, 0, col(Math.random() < 0.6 ? FIRE : GOLD), 0.34, 0.26); if (Math.random() < 0.3) fx.dark.add(s.p.x, s.p.y, s.p.z, 0, 1, 0, col(ASH), 0.26, 0.5, 0, 1, 0.5); },
  shotEnd(fx, s, q) { const R = s.ab.splash.radius; fx.ball(q, GOLD, '#ff3b08', 0.15, R * 0.62, 0.26, 1.2); fx.ring(q, FIRE, 0.2, R * 0.85, 0.28, { y: 0 }); hot(fx, q, UP, 8, 7, 0.1); smoke(fx, q, 5, 2, 0.45); },
  hit(fx, p, slot) { fx.burst(p, FIRE, slot ? 14 : 7, 6, 0.18, 0.35, { up: 1 }); if (slot) hot(fx, p, UP, 5, 6, 0.09); },
  entities: {
    turret: {
      make(fx, e) { const g = e.g = new THREE.Group(), stone = lam(0x3a2622, 0x120402); part(g, CRAG, stone, 0, 0, 0, [0.95, 1.25, 0.95]).castShadow = true; for (let i = 0; i < 6; i++) { const a = i * 1.05; part(g, SPIKE, stone, Math.cos(a) * 0.72, -0.1, Math.sin(a) * 0.72, [0.55, 0.75, 0.55]).rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); } e.m = part(g, SPH, energy(GOLD, '#ff3b08', 1.2), 0, 1.2, 0, [0.36, 0.16, 0.36]); for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, v = part(g, TONGUE, basic(i % 2 ? FIRE : GOLD, 1), Math.cos(a) * 0.42, 1.2, Math.sin(a) * 0.42, [0.2, -rand(0.6, 1.05), 0.2]); v.rotation.set(-Math.sin(a) * 0.44, 0, Math.cos(a) * 0.44); } e.o.add(g); },
      step(fx, e, dt) { const f = Math.min(1, e.t * 5, e.life * 4), b = Math.exp(-(((e.t + 0.35) % 0.85) * 8)); e.g.scale.set(f * (1 + b * 0.12), Math.max(0.01, f * (1 - b * 0.1)), f * (1 + b * 0.12)); e.m.material.uniforms.t.value += dt * 3; const p = e.o.position; if (Math.random() < dt * 24) fx.glow.add(p.x + rand(0.25), p.y + 1.3, p.z + rand(0.25), rand(0.5), rand(1.5, 3.5), rand(0.5), col(Math.random() < 0.6 ? FIRE : GOLD), 0.2, 0.6, 3); if (Math.random() < dt * 8) fx.dark.add(p.x, p.y + 1.5, p.z, rand(0.3), 1.6, rand(0.3), col(ASH), 0.5, 1.1, 0, 0.6, 0.5); },
      end(fx, e, p) { hot(fx, chest(p, 0.7), UP, 16, 8); smoke(fx, p, 12); rubble(fx, p, 0.9, 9, 0.9, 0x3a2622); },
    },
    field: {
      make(fx, e) { const R = e.R = e.def.abilities[3].burn.radius; e.f = floor(R, GOLD, '#ff3b08', `vec2 z=p*5.;float n=ns(z+vec2(t*.25,0.))*.6+ns(z*2.3-vec2(0.,t*.3))*.4,v=smoothstep(.1,.0,abs(n-.48)),e=1.-smoothstep(.72+n*.24,.8+n*.24,r);m=e*(.72+v*.28);q=mix(vec3(.10,.03,.02),mix(c2,c1,v),smoothstep(.0,1.,v)*1.2+smoothstep(.55,.8,n)*.5);`, 1); e.o.add(e.f); },
      step(fx, e, dt) { glowUp(e, [e.f], dt, { rise: 6, fall: 1.2 }); if (Math.random() < dt * 22) sprout(fx, within(e.o.position, e.R * 0.85, 0), TONGUE, basic(Math.random() < 0.6 ? FIRE : GOLD, 0.9), 0.55, { s: [0.7, rand(0.7, 1.6), 0.7], rise: 4, sink: 2, sway: 0.2 }); if (Math.random() < dt * 20) { const q = within(e.o.position, e.R * 0.9); fx.glow.add(q.x, q.y, q.z, rand(0.4), rand(1.5, 3.5), rand(0.4), col(GOLD), 0.13, 0.9); } },
      end() {},
    },
  },
};
