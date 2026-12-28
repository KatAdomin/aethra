// A voz desenhada: anéis ondulados amarelos e rosa que saem da gola.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, UP, col, SPH, energy, basic, heading, wave, rubble, WAVE } from './parts.js';
const SUN = '#ffd34a', PINK = '#ff8ad0', CREAM = '#fff6d2', VIOLET = '#8a5cff';
const mouth = ch => { const p = ch.boneWorld('head'), y = ch.root.rotation.y; p.x += Math.sin(y) * 0.2; p.z += Math.cos(y) * 0.2; p.y += 0.03; return p; };
export default {
  cast: {
    0(fx, ch, { combo }) { const d = heading(ch.root.rotation.y); wave(fx, mouth(ch), d, combo % 2 ? PINK : SUN, 0.06, 0.34, 0.2, { move: 0.5 }); },
    1(fx, ch, { p }) { const c = V(p.x, p.y + 1, p.z); for (let i = 0; i < 4; i++) wave(fx, V(p.x, p.y + 0.3 + i * 0.5, p.z), UP, i % 2 ? PINK : VIOLET, 1.1, 0.3, 0.35 + i * 0.06, { o: 0.8 }); fx.burst(c, VIOLET, 26, 2.5, 0.2, 0.6, { spread: 0.4 }); },
    2(fx, ch, { p }) { for (let i = 0; i < 3; i++) fx.later(i * 0.09, () => wave(fx, mouth(ch), heading(ch.root.rotation.y), i % 2 ? PINK : SUN, 0.9, 0.12, 0.2, { move: -0.1 })); },
    3(fx, ch, { p }) { fx.gather(p, 0.24, [SUN, PINK], 1.8); wave(fx, mouth(ch), UP, PINK, 0.7, 0.15, 0.24); },
    4(fx, ch, { p }) { fx.gather(p, 0.85, [SUN, PINK, CREAM], 5); for (let i = 0; i < 6; i++) fx.later(i * 0.13, () => wave(fx, V(ch.root.position.x, ch.root.position.y + 1.3, ch.root.position.z), UP, i % 2 ? PINK : SUN, 4.6 - i * 0.4, 0.3, 0.32, { o: 0.8 })); },
  },
  ability: {
    2(fx, p, { a, b, ab, cam }) {
      const d = heading(a, b), w = Math.tan(ab.angle * Math.PI / 180); fx.cone(p, d, SUN, ab.range, ab.angle, 0.32); for (let i = 0; i < 6; i++) fx.later(i * 0.035, () => { const L = 1.4 + i * 2.3; wave(fx, p.clone().addScaledVector(d, L), d, i % 2 ? PINK : SUN, 0.2 + L * w * 0.35, 0.3 + L * w, 0.42, { move: 1.4, spin: i }); });
      for (let i = 0; i < 26; i++) { const s = rand(12, 26), q = d.clone().add(V(rand(0.4), rand(0.3), rand(0.4))); fx.glow.add(p.x, p.y, p.z, q.x * s, q.y * s, q.z * s, col(i % 3 ? SUN : CREAM), 0.15, 0.45, 0, 2.5); } fx.jolt(0.4, p, cam);
    },
    3(fx, p, { a, b, find, ab }) {
      if (!a) { wave(fx, V(p.x, p.y + 0.35, p.z), UP, PINK, 0.6, ab.radius, 0.6, { big: true }); wave(fx, V(p.x, p.y + 0.9, p.z), UP, SUN, 0.5, ab.radius * 0.8, 0.5, { big: true }); return; }
      for (let i = 0; i < 3; i++) fx.later(i * 0.1, () => { const q = find(b)?.root.position || p; wave(fx, V(q.x, q.y + 0.15, q.z), UP, i % 2 ? SUN : PINK, 0.75, 0.6, 0.55, { move: 1.9, o: 0.85 }); }); for (let i = 0; i < 12; i++) fx.glow.add(p.x + rand(0.5), p.y + rand(0, 1), p.z + rand(0.5), 0, rand(1.5, 3), 0, col(i % 2 ? SUN : PINK), 0.16, 0.7, 0, 0.8);
    },
    4(fx, p, { ab, cam }) {
      const L = ab.radius / ab.speed * 1.25; fx.ball(p, CREAM, PINK, 0.5, ab.radius, L, 1.1); fx.later(0.05, () => fx.ball(p, SUN, VIOLET, 0.4, ab.radius * 0.8, L, 0.9));
      for (let i = 0; i < 7; i++) { const n = i ? V(rand(0.5), 1, rand(0.5)).normalize() : UP.clone(); fx.later(i * 0.05, () => wave(fx, V(p.x, p.y - 0.3, p.z), n, [SUN, PINK, CREAM][i % 3], 0.5, ab.radius * (1 - i * 0.06), L * 1.15, { big: true, ease: 1.6 })); }
      const f = V(p.x, p.y - 1.3, p.z); fx.ring(f, SUN, 0.6, ab.radius, L * 1.2, { o: 0.7 }); fx.burst(f, '#cdbfb4', 46, 15, 0.5, 0.8, { dark: true, alpha: 0.5, up: 2 }); fx.burst(p, SUN, 60, 22, 0.2, 0.7); rubble(fx, f, 3.4, 10, 0.9); fx.jolt(1, p, cam);
    },
  },
  shot(fx, s) { const o = new THREE.Group(); s.w = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(WAVE, basic([SUN, PINK, CREAM][i], 0.95 - i * 0.2)); m.position.z = -i * 0.34; m.scale.setScalar(1 - i * 0.22); o.add(m); s.w.push(m); } const c = new THREE.Mesh(SPH, energy(CREAM, SUN, 1)); c.scale.set(0.12, 0.12, 0.26); o.add(c); o.scale.setScalar(0.3); return o; },
  shotStep(fx, s, dt) { const k = Math.min(1, s.t / s.ab.life); s.o.scale.setScalar(0.3 + k * 0.85); s.w.forEach((m, i) => { m.rotation.z += dt * (i % 2 ? -5 : 5); }); if (Math.random() < 0.5) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(1), rand(1), rand(1), col(SUN), 0.12, 0.2); },
  shotEnd(fx, s, q, hit) { const d = s.v.clone().normalize(), z = 0.3 + Math.min(1, s.t / s.ab.life) * 0.85; wave(fx, q, d, SUN, z * 0.6, z * (hit ? 1.7 : 1.1), 0.24, {}); if (hit) { wave(fx, q, d, PINK, 0.1, z * 1.2, 0.2); fx.burst(q, SUN, 9, 5, 0.12, 0.25); } },
  hit(fx, p, slot) { if (slot === 2) for (let i = 0; i < 3; i++) wave(fx, V(p.x, p.y - 0.6 + i * 0.6, p.z), UP, i % 2 ? PINK : SUN, 1.5, 0.62, 0.9 + i * 0.1, { ease: 6 }); else fx.burst(p, SUN, 7, 5, 0.12, 0.22); },
};
