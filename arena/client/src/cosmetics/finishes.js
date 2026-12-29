// Eliminações: tocam em quem foi derrotado. (fx, p, C, yaw) => nada; C são as cores de quem eliminou.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, slash, heading } from '../effects/parts.js';
import { JAWS, actor, solid } from '../effects/curses.js';

export const FINISHES = {
  'finish.shards'(fx, p, C) {
    const F = fx.flakes('shard'), q = V(p.x, p.y + 1, p.z); fx.ball(q, '#ffffff', C.alt, 0.2, 1.2, 0.18, 0.9);
    for (let i = 0; i < 38; i++) { const g = rand(0, 6.283), y = rand(0.15, 1.75), s = rand(1.8, 6); F.add(p.x + Math.cos(g) * 0.28, p.y + y, p.z + Math.sin(g) * 0.28, Math.cos(g) * s, rand(1, 4.5), Math.sin(g) * s, i % 3 ? C.main : i % 2 ? '#ffffff' : C.alt, rand(0.1, 0.3), rand(0.7, 1.2), { grav: 11, drag: 0.9, spin: 11 }); }
    fx.burst(q, '#ffffff', 16, 7, 0.1, 0.35); fx.ring(p, C.main, 0.3, 2, 0.4);
  },
  'finish.cross'(fx, p, C, yaw = 0) {
    const q = V(p.x, p.y + 1, p.z), o = q.clone().addScaledVector(heading(yaw), -2.25), cut = side => slash(fx, o, { yaw, pitch: -0.04, tilt: side * 0.85, radius: 2.5, half: 0.85, side, width: 0.2, life: 0.46, c1: '#ffffff', c2: C.main });
    cut(1); fx.later(0.13, () => { cut(-1); fx.burst(q, '#14102a', 20, 6, 0.34, 0.6, { dark: true, up: 2, grav: 9, alpha: 0.9 }); fx.burst(q, C.alt, 14, 8, 0.11, 0.35); }); fx.later(0.2, () => fx.ring(p, '#14102a', 0.3, 1.8, 0.5, { o: 0.6 }));
  },
  'finish.devour'(fx, p, C, yaw = 0) {
    // duas metades de uma boca, com dobradiça no chão: abrem, fecham de uma vez, mastigam e afundam. A abertura fica virada para quem olha
    const g = new THREE.Group(), L = [1, -1].map(s => { const h = new THREE.Group(); solid(h, JAWS, -0.2, 0, 0, 0.88); h.rotation.y = s > 0 ? 0 : Math.PI; const q = new THREE.Group(); q.add(h); q.userData.s = s; g.add(q); return q; }), life = 1.5, shut = 0.3;
    g.position.set(p.x, p.y, p.z); const e = fx.camera?.position; g.rotation.y = e ? Math.atan2(e.x - p.x, e.z - p.z) : yaw; fx.disc(p, '#120a1e', 1.7, life, { o: 0.9, dark: true, grow: 0.1 }); fx.ring(p, C.main, 0.4, 2.2, 0.4);
    actor(fx, g, life, k => { const t = k * life, up = Math.min(1, t / 0.16), bite = Math.min(1, Math.max(0, (t - 0.2) / (shut - 0.2))), chew = t > shut && t < 1.05 ? Math.abs(Math.sin((t - shut) * 13)) * 0.13 : 0, down = Math.min(1, Math.max(0, (t - 1.08) / 0.36)); g.position.y = p.y - 2.2 * (1 - up) - 2.5 * down * down; for (const q of L) q.rotation.z = -q.userData.s * (0.95 * (1 - bite * bite) + chew); });
    fx.later(shut, () => { const q = V(p.x, p.y + 1.2, p.z); fx.ball(q, '#ffffff', C.main, 0.3, 1.5, 0.2, 0.9); fx.burst(q, C.alt, 18, 9, 0.12, 0.4); fx.burst(p, '#170d28', 26, 6, 0.42, 0.7, { dark: true, up: 2, grav: 4, alpha: 0.85 }); fx.ring(p, C.alt, 0.5, 2.6, 0.4); });
    fx.later(1.2, () => fx.burst(p, '#2b1c46', 18, 3.5, 0.4, 0.6, { dark: true, up: 2, grav: 3, alpha: 0.8 }));
  },
  'finish.implode'(fx, p, C) {
    fx.gather(p, 0.38, [C.main, C.alt, '#ffffff'], 1.9); fx.ring(p, C.main, 2.2, 0.2, 0.4); fx.ball(V(p.x, p.y + 1.1, p.z), '#ffffff', C.main, 1.1, 0.12, 0.4, 0.8);
    fx.later(0.4, () => { const q = V(p.x, p.y + 1.1, p.z); fx.ball(q, '#ffffff', C.alt, 0.15, 1.7, 0.3, 1.2); fx.burst(q, C.main, 34, 10, 0.2, 0.55); fx.burst(q, '#ffffff', 10, 6, 0.12, 0.3); fx.ring(p, C.alt, 0.3, 2.6, 0.45); });
  },
};
