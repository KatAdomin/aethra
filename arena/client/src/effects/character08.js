// Força bruta: marcas de garra verde-bambu, poeira, pedra e ondas no chão.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, heading, slash, rubble, col } from './parts.js';
const LIME = '#a9dd4c', PINK = '#ffb9c9', LIGHT = '#f0ffd0', DEEP = '#3d7035', DUST = '#cdbfb4';
const dust = (fx, p, n = 16, v = 5, a = 0.5) => fx.burst(p, DUST, n, v, 0.45, 0.6, { dark: true, alpha: a, up: 1.5 });
const claws = (fx, p, yaw, side, tilt, R, life = 0.28) => { for (let i = -1; i < 2; i++) slash(fx, V(p.x, p.y + 1.15 + i * 0.34, p.z), { yaw, tilt, radius: R - Math.abs(i) * 0.22, half: 1.15, side, width: 0.26, life, c1: LIGHT, c2: '#6fb41c' }); };
export default {
  cast: {
    0(fx, ch, { combo, def }) {
      const c = combo % 3; fx.later(0.1, () => {
        const p = ch.root.position, yaw = ch.root.rotation.y, big = ch.root.scale.x, R = def.primary.range * 0.92 * (0.6 + 0.4 * big);
        if (c < 2) return claws(fx, p, yaw, c ? -1 : 1, c ? -0.4 : 0.4, R, 0.34);
        const d = heading(yaw), q = V(p.x + d.x * 2, p.y, p.z + d.z * 2); claws(fx, p, yaw + 0.4, 1, Math.PI / 2 - 0.35, R, 0.36); claws(fx, p, yaw - 0.4, -1, Math.PI / 2 + 0.35, R, 0.36); fx.ring(q, LIME, 0.3, 2.2, 0.32); dust(fx, q, 12, 5);
      });
    },
    1(fx, ch, { p, def }) { dust(fx, p, 20, 5); fx.ring(p, LIME, 0.4, 2, 0.35); const n = Math.round(def.abilities[0].duration / 0.07); for (let i = 1; i < n; i++) fx.later(i * 0.07, () => { const q = ch.root.position; fx.burst(q, DUST, 4, 2.5, 0.42, 0.5, { dark: true, alpha: 0.5, up: 1 }); fx.glow.add(q.x + rand(0.5), q.y + rand(0.2, 1.3), q.z + rand(0.5), 0, 0.4, 0, col(LIME), 0.2, 0.35); }); },
    3(fx, ch) { fx.follow(ch, 'handL', 0.2, LIGHT, DEEP, 0.12, 0.34); fx.follow(ch, 'handR', 0.2, LIGHT, DEEP, 0.12, 0.34); },
    4(fx, ch, { p }) { fx.gather(p, 0.6, [LIME, LIGHT, PINK], 4); fx.ring(p, LIME, 4, 0.6, 0.65); },
  },
  ability: {
    2(fx, p, { a, b, ab, cam }) {
      if (!a) { fx.ring(p, LIME, 0.4, 2.6, 0.35); fx.burst(p, LIGHT, 12, 5, 0.13, 0.35, { up: 2 }); dust(fx, p, 8, 3); return; }
      const c = V(p.x, p.y + 1, p.z); fx.ring(p, LIME, 0.6, ab.radius, 0.45); fx.ring(p, LIGHT, 0.4, ab.radius * 0.7, 0.35); fx.ball(c, LIGHT, DEEP, 0.6, 2 + ab.radius * 0.6 * b, 0.4, 0.7 + b * 0.5); fx.burst(c, LIME, 18 + b * 40, 8 + b * 8, 0.2, 0.55); dust(fx, p, 26, 9); rubble(fx, p, 3.4, 5 + Math.round(b * 7), 0.5 + b * 0.6); fx.jolt(0.45 + b * 0.5, p, cam);
    },
    3(fx, p, { a, b, cam }) {
      const d = heading(b, 0.45); if (!a) { dust(fx, V(p.x, p.y - 0.8, p.z), 8, 3); return; }
      fx.ring(p, LIGHT, 0.2, 1.8, 0.24, { y: 0, normal: d }); fx.ring(p, LIME, 0.3, 2.6, 0.32, { y: 0, normal: d }); fx.line(p.clone(), p.clone().addScaledVector(d, 4.5), LIME, 0.2, 0.3); for (let i = 0; i < 18; i++) { const s = rand(6, 17); fx.glow.add(p.x, p.y, p.z, (d.x + rand(0.3)) * s, (d.y + rand(0.3)) * s, (d.z + rand(0.3)) * s, col(i % 3 ? LIME : PINK), 0.15, 0.4, 0, 2.5); } dust(fx, V(p.x, p.y - 0.9, p.z), 14, 4); fx.jolt(0.4, p, cam);
    },
    4(fx, p, { a, ab, cam }) {
      if (a) { fx.ring(p, LIME, 0.4, ab.quake.radius, 0.35); fx.ring(p, PINK, 0.3, ab.quake.radius * 0.6, 0.28); dust(fx, p, 14, 6); rubble(fx, p, ab.quake.radius * 0.75, 6, 0.55); fx.jolt(0.3, p, cam); return; }
      fx.ring(p, LIME, 0.6, 6.5, 0.6); fx.ring(p, PINK, 0.5, 4.5, 0.5); fx.ball(V(p.x, p.y + 1.2, p.z), LIGHT, DEEP, 0.6, 3.2, 0.5); fx.burst(V(p.x, p.y + 1, p.z), LIME, 50, 9, 0.26, 0.8, { up: 4 }); dust(fx, p, 34, 10); rubble(fx, p, 3.6, 12, 1); fx.jolt(0.8, p, cam);
    },
  },
  hit(fx, p) { fx.ring(p, LIGHT, 0.2, 1.1, 0.18, { y: 0, normal: V(rand(), rand(), rand()).normalize() }); fx.burst(p, LIME, 10, 7, 0.14, 0.24); fx.burst(p, DUST, 5, 4, 0.3, 0.35, { dark: true, alpha: 0.5 }); },
};
