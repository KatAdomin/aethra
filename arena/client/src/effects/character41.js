// Luz que vem de cima: penas douradas, pilares claros e degraus de luz. Nada explode: tudo desce, abre e apaga.
import { THREE, rand, V, UP, col, SPH, energy, basic, heading, wave, part, flat, floor, wall, glowUp, coil, during, soaring, within, chest, area, ride, rays, LOOP, HOOP, TUBE } from './kit.js';
const GOLD = '#ffd76a', WARM = '#fff3cf', WHITE = '#ffffff', PALE = '#d9dcf5', DEEP = '#8a6a2a';
export const FEATHER = flat([[0, -0.6], [0.13, -0.3], [0.17, 0.05], [0.12, 0.38], [0, 0.62], [-0.12, 0.38], [-0.17, 0.05], [-0.13, -0.3]]).rotateX(Math.PI / 2);
const QUILL = flat([[-0.015, -0.72], [0.015, -0.72], [0.006, 0.6], [-0.006, 0.6]]).rotateX(Math.PI / 2);
export const WING = (() => { const s = []; for (let i = 0; i < 6; i++) { const a = 1.25 - i * 0.34, L = 1.05 - i * 0.12; s.push([a, L]); } const pts = [[0, 0]]; for (const [a, L] of s) { pts.push([Math.cos(a + 0.12) * L * 0.72, Math.sin(a + 0.12) * L * 0.72], [Math.cos(a) * L, Math.sin(a) * L], [Math.cos(a - 0.15) * L * 0.66, Math.sin(a - 0.15) * L * 0.66]); } return flat(pts); })();
/** Penas soltas que caem devagar. */
export const drift = (fx, p, n, r, up = 1) => { for (let i = 0; i < n; i++) fx.flakes('petal').add(p.x + rand(r), p.y + rand(0.3, 1.9), p.z + rand(r), rand(0.6), rand(0.2, up), rand(0.6), i % 3 ? WHITE : GOLD, rand(0.14, 0.26), rand(1, 1.8), { grav: 0.6, sway: 0.8 }); };
/** Pilar de luz que desce, brilha e afina. */
const PILLAR = 'float n=ns(vec2(u.x*22.,u.y*2.-t*2.6)),s=smoothstep(.45,.95,sin(u.x*62.8)*.5+.5);m=(.05+n*n*.26+s*n*.24)*(1.-u.y*.6)+smoothstep(.025,.0,u.y)*.5;q=mix(c2,c1,clamp(n*n*.9+s*.3-.1,0.,1.));';
export const pillar = (fx, p, R, H, life, { k = 1, from = 0.18 } = {}) => {
  for (const [r, a] of [[1, 0.75], [0.55, 1]]) { const w = wall(R * r, H, WHITE, GOLD, PILLAR, 0.4), u = w.material.uniforms; fx.put(w.geometry, w.material, p, life, (q, o, dt) => { u.t.value += dt; const f = Math.min(1, q / from), g = q < from ? 1 : 1 - (q - from) / (1 - from); o.position.set(p.x, p.y + H * (1 - f) * (1 - f), p.z); o.scale.set(R * r * (0.35 + 0.65 * g), H, R * r * (0.35 + 0.65 * g)); u.k.value = a * k * Math.min(1, f * 2) * g; }).o.renderOrder = 3; }
};
const RINGS = 'float b=smoothstep(.93,.98,r),g=smoothstep(.018,.0,abs(r-.7)),h=smoothstep(.016,.0,abs(r-.38)),l=smoothstep(.93,1.,abs(cos(a*6.)))*smoothstep(.38,.45,r)*smoothstep(.72,.66,r),n=ns(p*5.+t*.4);m=.20+b*.9+g*.8+h*.8+l*.7+n*.14;q=mix(c2,c1,clamp(b+g+h+l,0.,1.));';
/** Par de asas de luz que se fecha em volta de alguém. */
const cradle = (fx, ch, life, s = 1.5) => { for (const k of [1, -1]) { const m = basic(k > 0 ? WARM : GOLD, 0.8); m.side = THREE.DoubleSide; ride(fx, ch, WING, m, life, (q, o, dt, p, yaw) => { const f = Math.min(1, q * 5), c = Math.min(1, Math.max(0, q - 0.12) * 2.6); o.position.set(p.x, p.y + 0.75, p.z).addScaledVector(heading(yaw), -0.35 + c * 0.1); o.rotation.set(0, yaw + (k > 0 ? 0 : Math.PI) + k * (0.5 - c * 1.9), 0); o.scale.setScalar(s * f); m.opacity = 0.8 * Math.min(1, (1 - q) * 3); }); } };

export default {
  cast: {
    0(fx, ch, { combo }) { ch.fourth = combo === 3; const h = ch.boneWorld(combo % 2 ? 'handL' : 'handR'); fx.ball(h, WHITE, GOLD, 0.06, combo === 3 ? 0.5 : 0.26, 0.16); },
    1(fx, ch, { p, def }) { fx.ring(p, GOLD, 0.4, 2.8, 0.45); fx.ring(p, WHITE, 0.2, 1.7, 0.35); drift(fx, p, 18, 0.9, 2.4); wave(fx, V(p.x, p.y + 0.2, p.z), UP, WARM, 0.3, 2.2, 0.4); soaring(fx, ch, def.abilities[0].duration, 0.16, w => { drift(fx, w, 1, 0.8, 0.4); }); },
    2(fx, ch) { fx.follow(ch, 'handR', 0.28, WHITE, GOLD, 0.08, 0.34); }, 3(fx, ch, { p }) { fx.gather(p, 0.2, [GOLD, WHITE], 1.8); },
    4(fx, ch, { p }) { fx.gather(p, 0.75, [GOLD, WHITE, WARM], 5); for (let i = 0; i < 3; i++) coil(fx, ch, 0.9, { r0: 2.2 - i * 0.5, r1: 0.6, y: 0.5 + i * 0.7, c: [GOLD, WHITE, WARM][i], spin: i % 2 ? -7 : 7, geo: LOOP }); drift(fx, p, 22, 2, 3); pillar(fx, p, 0.8, 9, 0.9, { k: 0.6, from: 0.5 }); },
  },
  ability: {
    2(fx, p, { a, ab, cam }) {
      if (!a) { fx.ring(p, GOLD, ab.radius, ab.radius * 0.92, ab.delay + 0.1, { o: 0.85 }); area(fx, p, ab.radius, WHITE, DEEP, RINGS, ab.delay + 0.3, { body: 0.35, rise: 8, fall: 4 }); for (let i = 0; i < 4; i++) fx.later(i * 0.11, () => fx.ring(V(p.x, p.y + 6 - i * 1.7, p.z), i % 2 ? GOLD : WHITE, ab.radius * 0.9, ab.radius * 0.35, 0.36, { y: 0, o: 0.8 })); return; }
      pillar(fx, p, ab.radius * 0.85, 13, 0.6); fx.ring(p, WHITE, 0.6, ab.radius * 1.15, 0.45); fx.ring(p, GOLD, 0.3, ab.radius, 0.6, { o: 0.8 }); wave(fx, V(p.x, p.y + 0.2, p.z), UP, GOLD, 0.6, ab.radius, 0.5, { big: true }); fx.ball(V(p.x, p.y + 0.8, p.z), WHITE, GOLD, 0.5, 2.6, 0.3, 0.9); rays(fx, V(p.x, p.y + 0.5, p.z), 14, 3.6, 0.45, { c: WHITE, c2: GOLD }); drift(fx, p, 14, ab.radius * 0.7, 2.6); fx.jolt(0.35, p, cam);
    },
    3(fx, p, { ch, find, b }) {
      const t = find(b) || ch, q = t ? t.root.position : p, o = ch ? ch.boneWorld('handR') : chest(p), e = chest(q), d = e.clone().sub(o), L = d.length(); if (L > 1.5) { fx.line(o, e, GOLD, 0.05, 0.3); for (let i = 1; i <= 6; i++) fx.later(i * 0.025, () => drift(fx, V(o.x + d.x * i / 6, o.y + d.y * i / 6 - 1, o.z + d.z * i / 6), 1, 0.15, 0.4)); }
      fx.ring(q, GOLD, 1.7, 0.6, 0.5); fx.ring(q, WHITE, 0.3, 1.7, 0.6); if (t) { cradle(fx, t, 0.95); during(fx, t, 2.6, 0.5, w => drift(fx, w, 1, 0.5, 0.5)); } drift(fx, q, 8, 0.7, 1.8);
    },
    4(fx, p, { a, ab, cam }) {
      if (!a) { pillar(fx, p, ab.radius * 0.95, 26, 1.1, { from: 0.25 }); fx.ring(p, WHITE, 0.8, ab.radius * 1.1, 0.7); fx.ring(p, GOLD, 0.4, ab.radius * 0.8, 0.55); drift(fx, p, 34, 5, 4); fx.jolt(0.7, p, cam); return; }
      pillar(fx, p, ab.radius, 26, 0.7, { from: 0.06 }); for (let i = 0; i < 3; i++) fx.later(i * 0.08, () => { fx.ring(p, i % 2 ? WHITE : GOLD, 0.6, ab.finale.radius * (1 + i * 0.12), 0.55); wave(fx, V(p.x, p.y + 0.2 + i * 0.3, p.z), UP, i % 2 ? WHITE : GOLD, 0.8, ab.radius, 0.55, { big: true }); }); fx.ball(V(p.x, p.y + 1.2, p.z), WHITE, GOLD, 0.8, 5.5, 0.4, 0.9); rays(fx, V(p.x, p.y + 1, p.z), 26, 7, 0.6, { c: WHITE, c2: GOLD }); drift(fx, p, 40, 5, 5); fx.jolt(0.9, p, cam);
    },
  },
  shot(fx, s) { const big = s.big = s.bounced ? s.big : !!s.ch?.fourth, o = new THREE.Group(), k = big ? 1.7 : 1, m = basic(WHITE, 0.95), g = basic(GOLD, 0.9); m.side = g.side = THREE.DoubleSide; s.f = new THREE.Group(); part(s.f, FEATHER, g, 0, 0, 0, [1.15 * k, 1, 1.05 * k]); part(s.f, FEATHER, m, 0, 0.012, 0.03, [0.72 * k, 1, 0.8 * k]); part(s.f, FEATHER, m, 0, -0.012, 0.03, [0.72 * k, 1, 0.8 * k]); part(s.f, QUILL, basic(DEEP, 0.9), 0, 0.02, 0, k); o.add(s.f); return o; },
  shotStep(fx, s, dt) { s.o.lookAt(s.p.x + s.v.x, s.p.y + s.v.y, s.p.z + s.v.z); s.f.rotation.z += dt * 7; if (Math.random() < 0.6) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(0.4), rand(0.4), rand(0.4), col(Math.random() < 0.6 ? GOLD : WHITE), 0.12, 0.34); },
  shotEnd(fx, s, q, hit) { fx.ring(q, GOLD, 0.08, s.big ? 1.7 : hit ? 0.8 : 0.45, 0.22, { y: 0, normal: s.v.clone().normalize() }); drift(fx, V(q.x, q.y - 0.8, q.z), hit ? 3 : 1, 0.2, 0.8); },
  hit(fx, p, slot) { if (slot === 6) { fx.heal(V(p.x, p.y - 1, p.z)); drift(fx, V(p.x, p.y - 1, p.z), 2, 0.4, 1); return; } fx.burst(p, slot ? WHITE : GOLD, slot ? 12 : 6, 5, 0.12, 0.32); fx.ring(p, GOLD, 0.1, slot ? 1.2 : 0.6, 0.24, { y: 0, normal: V(rand(), 0.4, rand()).normalize() }); },
  entities: {
    field: {
      make(fx, e) {
        const R = e.R = e.def.abilities[3].radius; e.f = floor(R, WHITE, GOLD, RINGS, 0.55); e.w = wall(R, 22, WHITE, GOLD, 'float n=ns(vec2(u.x*26.,u.y*3.-t*1.5)),s=smoothstep(.7,.98,sin(u.x*75.4+t*.5)*.5+.5);m=(.02+n*n*.12+s*n*.2)*pow(1.-u.y,.6)+smoothstep(.02,.0,u.y)*.7;q=mix(c2,c1,clamp(n*.4+s*.5-.1,0.,1.));', 0.2); e.i = wall(R * 0.32, 24, WARM, GOLD, PILLAR, 0.25); e.o.add(e.f, e.w, e.i);
        e.steps = Array.from({ length: 7 }, (_, i) => part(e.o, HOOP, basic(i % 2 ? WHITE : GOLD, 0.8), 0, 0, 0, 0.01)); for (const s of e.steps) s.rotation.x = Math.PI / 2;
      },
      step(fx, e, dt) {
        const f = glowUp(e, [e.f, e.w, e.i], dt, { rise: 3 }); e.steps.forEach((s, i) => { const h = (i / 7 + e.t * 0.09) % 1; s.position.y = 0.4 + h * 17; s.scale.setScalar(Math.max(0.01, e.R * (0.95 - h * 0.62) * f)); s.rotation.z += dt * (i % 2 ? 0.5 : -0.5); s.material.opacity = 0.8 * Math.min(1, h * 6, (1 - h) * 3) * f; });
        if (Math.random() < dt * 30) { const p = within(e.o.position, e.R * 0.9, rand(1, 7)); fx.glow.add(p.x, p.y, p.z, 0, -2.2, 0, col(Math.random() < 0.5 ? GOLD : WHITE), 0.2, 1.1, 0, 0.5); } if (Math.random() < dt * 9) drift(fx, within(e.o.position, e.R * 0.8, rand(1, 4)), 1, 0.4, 0.4);
      },
      end(fx, e, p) { fx.ring(p, GOLD, e.R, 0.8, 0.6); drift(fx, p, 20, 5, 3); },
    },
  },
};
