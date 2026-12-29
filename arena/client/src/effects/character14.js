// Som elétrico: anéis serrados roxos, raios amarelos em zigue-zague e uma caixa de som de verdade no palco.
import { THREE, rand, V, UP, col, SPH, energy, basic, heading, wave, lam, part, flat, floor, glowUp, coil, during, sign, within, chest, bits, BOX, LOOP, aimed, rubble } from './kit.js';
const MAIN = '#f0b8ff', YEL = '#ffe27a', DEEP = '#4a2a6b', HOT = '#b45cff';
export const ZIG = flat([[-0.5, 0.04], [-0.22, 0.24], [-0.16, 0.06], [0.1, 0.26], [0.12, 0.02], [0.5, 0], [0.2, -0.24], [0.14, -0.05], [-0.12, -0.24], [-0.14, -0.04]]), BOLT = flat([[0.1, 0.5], [-0.24, -0.04], [-0.02, -0.04], [-0.12, -0.5], [0.26, 0.1], [0.04, 0.1], [0.24, 0.5]]);
export const PICK = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(0, -0.6); s.quadraticCurveTo(0.62, 0.2, 0.42, 0.42); s.quadraticCurveTo(0, 0.6, -0.42, 0.42); s.quadraticCurveTo(-0.62, 0.2, 0, -0.6); return s; })(), { depth: 0.08, bevelEnabled: false }).rotateX(-Math.PI / 2);
export const bolts = (fx, p, n, r, s = 0.4) => { for (let i = 0; i < n; i++) sign(fx, BOLT, i % 3 ? YEL : MAIN, V(p.x + rand(r), p.y + rand(r * 0.6), p.z + rand(r)), rand(0.12, 0.26), { s: s * rand(0.6, 1.3), up: 0.1, grow: 20, spin: 1 }); };
/** Descarga em zigue-zague entre dois pontos. */
export const arc = (fx, a, b, c = YEL, w = 0.05, life = 0.18) => { let q = a.clone(); const n = 5; for (let i = 1; i <= n; i++) { const e = a.clone().lerp(b, i / n); if (i < n) e.add(V(rand(0.35), rand(0.35), rand(0.35))); fx.line(q, e, c, w, life); q = e; } };
const strum = (fx, p, d, r = 0.5) => { for (let i = 0; i < 2; i++) wave(fx, p, d, i ? YEL : HOT, 0.06, r * (1 + i * 0.4), 0.2 + i * 0.06, { move: 0.5, spin: rand(3) }); };

export default {
  cast: {
    0(fx, ch) { const d = heading(ch.root.rotation.y), h = ch.boneWorld('handR'); strum(fx, h, d); bolts(fx, h, 2, 0.3, 0.22); },
    1(fx, ch, { p }) { bolts(fx, chest(p), 8, 0.9); fx.burst(p, '#cfc3da', 14, 4, 0.35, 0.45, { dark: true, alpha: 0.5 }); during(fx, ch, 0.34, 0.045, (q, i) => { sign(fx, ZIG, i % 2 ? YEL : MAIN, V(q.x, q.y + rand(0.3, 1.6), q.z), 0.22, { s: 0.8, up: 0 }); fx.trail(ch, i % 2 ? HOT : YEL, 2); }); },
    2(fx, ch, { p }) { fx.gather(p, 0.24, [HOT, YEL], 1.8); }, 3(fx, ch, { p }) { fx.gather(p, 0.26, [MAIN, YEL, HOT], 3); coil(fx, ch, 0.3, { r0: 1.8, r1: 0.4, c: YEL, geo: LOOP, spin: 20 }); },
    4(fx, ch, { p }) { fx.gather(p, 0.6, [HOT, YEL, MAIN], 4); fx.ring(p, YEL, 5, 0.5, 0.65); during(fx, ch, 0.6, 0.08, q => { const c = chest(q, 1.4); arc(fx, c, V(c.x + rand(2), c.y + rand(1.2), c.z + rand(2))); }); },
  },
  ability: {
    2(fx, p, { a, ab, cam }) {
      if (!a) { fx.burst(p, '#b3a5c2', 18, 5, 0.4, 0.5, { dark: true, alpha: 0.6, up: 1 }); rubble(fx, p, 1.1, 7, 0.4); fx.ring(p, YEL, 0.3, 2.4, 0.4); fx.jolt(0.25, p, cam); return; }
      wave(fx, V(p.x, p.y + 0.2, p.z), UP, HOT, 0.5, ab.radius, 0.55, { big: true }); fx.ring(p, MAIN, 0.6, ab.radius, 0.5, { o: 0.5 });
    },
    3(fx, p, { a, b, ab, cam }) { const d = heading(a, b); for (let i = 0; i < 6; i++) wave(fx, p.clone().addScaledVector(d, 0.4 + i * 0.5), d, [HOT, YEL, MAIN][i % 3], 0.3, 1.4 + i * 0.85, 0.42 + i * 0.03, { move: 3.4, spin: i * 0.5 }); fx.cone(p, d, HOT, ab.range, ab.angle * 0.8, 0.3); for (let i = 0; i < 7; i++) arc(fx, p, p.clone().addScaledVector(d.clone().add(V(rand(0.6), rand(0.4), rand(0.6))).normalize(), rand(4, ab.range)), i % 2 ? YEL : MAIN, 0.07, 0.24); fx.burst(p.clone().addScaledVector(d, 1.5), YEL, 24, 10, 0.16, 0.35); fx.jolt(0.55, p, cam); },
    4(fx, p, { a, b, ab, cam, ch }) {
      const d = heading(a, b), o = p.clone().addScaledVector(d, 0.6); for (let i = 0; i < 3; i++) wave(fx, o.clone().addScaledVector(d, i * 1.2), d, [YEL, HOT, MAIN][i], 0.5, 4.4 + i * 1.3, 0.5, { move: ab.range * 0.55, spin: rand(3), o: 0.8 });
      for (let i = 0; i < 4; i++) arc(fx, o, o.clone().addScaledVector(d.clone().add(V(rand(0.5), rand(0.3), rand(0.5))).normalize(), rand(7, ab.range)), i % 2 ? YEL : MAIN, 0.09, 0.26); fx.ring(p, HOT, 0.4, 3.2, 0.3, { y: -0.9 }); if (ch) bolts(fx, chest(ch.root.position, 1.4), 4, 1.2, 0.5); fx.jolt(0.28, p, cam);
    },
  },
  shot(fx, s) { const o = new THREE.Group(); s.k = part(o, PICK, basic(YEL, 1), 0, 0, 0.1, 0.3); s.w = [0, 1].map(i => part(o, SPH, basic(i ? MAIN : HOT, i ? 0.8 : 0.45), 0, 0, -0.1 - i * 0.1, [0.16 + i * 0.09, 0.05, 0.34])); return o; },
  shotStep(fx, s, dt) { s.k.rotation.z += dt * 16; if ((s.n = (s.n || 0) + dt) > 0.07) { s.n = 0; wave(fx, s.p, s.v, HOT, 0.05, 0.34, 0.2, { o: 0.7 }); } if (Math.random() < 0.4) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(1.5), rand(1.5), rand(1.5), col(YEL), 0.1, 0.2); },
  shotEnd(fx, s, q, hit) { wave(fx, q, s.v, HOT, 0.2, s.ab.splash.radius * 0.6, 0.28); wave(fx, q, UP, YEL, 0.1, s.ab.splash.radius * 0.75, 0.3); bolts(fx, q, hit ? 5 : 3, 0.5, 0.35); fx.burst(q, MAIN, 8, 6, 0.12, 0.3); },
  hit(fx, p, slot) { bolts(fx, p, slot ? 6 : 3, 0.5, slot ? 0.5 : 0.3); wave(fx, p, V(rand(), 0.3, rand()), slot ? YEL : HOT, 0.1, slot ? 1.1 : 0.6, 0.22); },
  entities: {
    totem: {
      make(fx, e, yaw) {
        const R = e.R = e.def.abilities[1].radius, g = e.g = new THREE.Group(), box = lam(0x2b2238), rim = lam(0x6b4a1f, 0x1a1003), cone = lam(0x15121c), gold = basic(YEL, 1); e.o.rotation.y = yaw; e.o.add(g);
        for (const [y, s] of [[0.52, 1], [1.42, 0.82]]) { part(g, BOX, box, 0, y, 0, [1.15 * s, 1 * s, 0.7 * s]).castShadow = true; for (const z of [1, -1]) { part(g, BOX, rim, 0, y, 0.352 * s * z, [1.06 * s, 0.9 * s, 0.02]); const c = part(g, new THREE.CylinderGeometry(0.34 * s, 0.2 * s, 0.06, 14).rotateX(Math.PI / 2 * z), cone, 0, y, 0.38 * s * z); c.userData.own = true; const h = part(g, HALO, gold, 0, y, 0.42 * s * z, 0.34 * s); h.userData.cone = true; } }
        part(g, BOX, lam(0xb45cff, 0x3a1060), 0, 1.92, 0, [0.7, 0.16, 0.4]); e.halos = g.children.filter(o => o.userData.cone); e.f = floor(R, MAIN, HOT, `float w=fract(r*1.0-t*1.25);float b=smoothstep(.05,.0,abs(w-.9+sin(a*28.)*.02));m=smoothstep(.95,.985,r)*.8+b*(1.-r)*.9+.05;q=mix(c2,c1,b);`, 0.6); e.o.add(e.f);
      },
      step(fx, e, dt) { const f = glowUp(e, [e.f], dt), b = Math.exp(-((e.t % 0.8) * 7)); e.g.scale.set(f * (1 + b * 0.05), f * (1 - b * 0.04) || 0.01, f * (1 + b * 0.05)); for (const h of e.halos) h.scale.setScalar((h.userData.s ??= h.scale.x) * (1 + b * 0.35)); if (Math.random() < dt * 7) { const p = e.o.position; arc(fx, V(p.x, p.y + 1.9, p.z), V(p.x + rand(1.2), p.y + rand(1.5, 2.8), p.z + rand(1.2)), YEL, 0.035, 0.14); } },
      end(fx, e, p) { bits(fx, chest(p, 0.8), UP, 16, 6, { geo: BOX, colors: [0x2b2238, 0x6b4a1f, 0x15121c], size: 0.24, life: 0.9, lit: true, spread: 1 }); bolts(fx, chest(p), 7, 0.8, 0.6); fx.burst(chest(p), YEL, 20, 8, 0.15, 0.4); },
    },
  },
};
const HALO = new THREE.TorusGeometry(1, 0.09, 5, 28);
