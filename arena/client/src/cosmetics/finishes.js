// Eliminações: tocam em quem foi derrotado. (fx, p, C, yaw) => nada; C são as cores de quem eliminou.
import { rand, V, slash, heading } from '../effects/parts.js';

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
  'finish.implode'(fx, p, C) {
    fx.gather(p, 0.38, [C.main, C.alt, '#ffffff'], 1.9); fx.ring(p, C.main, 2.2, 0.2, 0.4); fx.ball(V(p.x, p.y + 1.1, p.z), '#ffffff', C.main, 1.1, 0.12, 0.4, 0.8);
    fx.later(0.4, () => { const q = V(p.x, p.y + 1.1, p.z); fx.ball(q, '#ffffff', C.alt, 0.15, 1.7, 0.3, 1.2); fx.burst(q, C.main, 34, 10, 0.2, 0.55); fx.burst(q, '#ffffff', 10, 6, 0.12, 0.3); fx.ring(p, C.alt, 0.3, 2.6, 0.45); });
  },
};
