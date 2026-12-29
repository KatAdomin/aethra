// Cerimônia: pautas de canto que ondulam, sinos de verdade, leques e pétalas rosadas. Tudo gira devagar, no tempo da dança.
import { THREE, rand, V, UP, col, SPH, energy, basic, heading, wave, lam, part, flat, floor, wall, glowUp, follow, coil, during, sign, within, chest, LOOP, HOOP, rays, sprout } from './kit.js';
const MAIN = '#ffc6d6', RED = '#ff4f6a', DEEP = '#8e2340', GOLD = '#ffd98a';
const NOTE = flat([[-0.5, -0.5], [-0.3, -0.62], [-0.06, -0.56], [0, -0.38], [0.02, 0.36], [0.5, 0.5], [0.5, 0.72], [-0.1, 0.6], [-0.1, -0.24], [-0.34, -0.2], [-0.5, -0.32]]);
export const FAN = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const a = 0.5 + i / 12 * (Math.PI - 1), r = i % 2 ? 0.95 : 1; s.lineTo(Math.cos(a) * r, Math.sin(a) * r); } s.lineTo(0, 0); return new THREE.ShapeGeometry(s); })();
export const BELL = new THREE.LatheGeometry([[0.02, 1], [0.24, 0.96], [0.38, 0.8], [0.44, 0.45], [0.52, 0.16], [0.66, 0], [0.6, 0], [0.46, 0.12]].map(p => new THREE.Vector2(...p)), 14);
export const petals = (fx, p, n, r, up = 1.4) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.283), q = Math.sqrt(Math.random()) * r; fx.flakes('petal').add(p.x + Math.cos(a) * q, p.y + rand(0.1, 1.6), p.z + Math.sin(a) * q, -Math.sin(a) * 1.4, rand(0.3, up), Math.cos(a) * 1.4, i % 3 ? MAIN : RED, rand(0.13, 0.24), rand(1, 1.8), { grav: 0.7, sway: 0.7 }); } };
const notes = (fx, p, n, r, color = MAIN) => { for (let i = 0; i < n; i++) fx.later(i * 0.07, () => sign(fx, NOTE, i % 2 ? color : GOLD, V(p.x + rand(r), p.y + rand(0.4, 1.5), p.z + rand(r)), 0.9, { s: rand(0.16, 0.26), up: 0.9 })); };

export default {
  cast: {
    0(fx, ch, { combo }) { const h = ch.boneWorld(combo % 2 ? 'handL' : 'handR'), d = heading(ch.root.rotation.y); wave(fx, h, d, combo % 2 ? RED : MAIN, 0.05, 0.42, 0.22, { move: 0.4 }); },
    1(fx, ch, { p }) { petals(fx, p, 18, 0.8); coil(fx, ch, 0.55, { r0: 0.8, r1: 1.1, c: RED, spin: 13 }); coil(fx, ch, 0.55, { r0: 1, r1: 0.8, y: 0.7, c: MAIN, spin: -10, geo: LOOP }); during(fx, ch, 0.35, 0.06, q => petals(fx, q, 3, 0.4, 0.6)); },
    2(fx, ch) { fx.follow(ch, 'handR', 0.24, '#ffffff', MAIN, 0.04, 0.16); notes(fx, chest(ch.root.position, 0.4), 4, 0.6); },
    3(fx, ch) { fx.follow(ch, 'handR', 0.25, '#fff6d8', GOLD, 0.05, 0.2); },
    4(fx, ch, { p }) { fx.gather(p, 0.7, [MAIN, RED, GOLD], 4); for (let i = 0; i < 3; i++) coil(fx, ch, 0.85, { r0: 2.4 - i * 0.5, r1: 0.7, y: 0.4 + i * 0.6, c: [RED, MAIN, GOLD][i], spin: i % 2 ? -8 : 8, geo: LOOP }); petals(fx, p, 26, 2.4, 2.4); },
  },
  ability: {
    2(fx, p, { ch, find, b }) {
      const t = find(b) || ch, q = t ? t.root.position : p, o = ch ? ch.boneWorld('handR') : chest(p), e = chest(q), d = e.clone().sub(o), L = d.length(); if (L > 1.5) for (let i = 1; i <= 5; i++) fx.later(i * 0.03, () => wave(fx, o.clone().addScaledVector(d, i / 5), d, i % 2 ? MAIN : RED, 0.1, 0.5, 0.3));
      fx.ring(q, RED, 1.6, 0.6, 0.6); fx.ring(q, MAIN, 0.3, 1.8, 0.6); if (t) { coil(fx, t, 0.9, { r0: 0.7, r1: 0.9, c: MAIN, spin: 9 }); during(fx, t, 4, 0.7, w => sign(fx, NOTE, Math.random() < 0.5 ? MAIN : GOLD, V(w.x + rand(0.5), w.y + rand(0.8, 1.6), w.z + rand(0.5)), 0.9, { s: 0.18, up: 0.8 })); } notes(fx, q, 7, 0.8, RED);
    },
    3(fx, p, { a, ab, cam }) {
      if (!a) { // o sino desce do alto
        const g = basic(GOLD, 0), top = V(p.x, p.y + 5, p.z); fx.ring(p, RED, ab.radius, ab.radius * 0.9, ab.delay + 0.1, { o: 0.8 }); fx.ring(p, MAIN, ab.radius * 0.3, ab.radius, ab.delay); fx.disc(p, DEEP, ab.radius, ab.delay + 0.1, { o: 0.32 }); const m = lam(0xd9a441, 0x4a2c08, 1);
        const e = fx.put(BELL, m, top, ab.delay + 0.85, (k, o) => { const t = k * (ab.delay + 0.85), f = Math.min(1, t / ab.delay); o.position.y = p.y + 0.35 + 5.2 * (1 - f * f); const w = Math.max(0, t - ab.delay); o.rotation.z = Math.sin(w * 26) * 0.16 * Math.exp(-w * 4); o.scale.setScalar(1.9 * Math.min(1, f * 4)); m.opacity = Math.min(1, (1 - k) * 4); }); e.o.renderOrder = 0; g.dispose(); return;
      }
      const c = V(p.x, p.y + 0.9, p.z); for (let i = 0; i < 4; i++) fx.later(i * 0.09, () => { wave(fx, V(p.x, p.y + 0.15 + i * 0.12, p.z), UP, i % 2 ? RED : GOLD, 0.6, ab.radius * (1.02 - i * 0.06), 0.55, { big: true }); fx.ring(p, i % 2 ? MAIN : GOLD, 0.5, ab.radius, 0.45, { o: 0.6 }); }); fx.ball(c, '#fff6dc', GOLD, 0.5, 2.4, 0.35, 0.9); fx.burst(c, GOLD, 26, 9, 0.15, 0.5); petals(fx, p, 20, ab.radius * 0.7, 3); fx.jolt(0.4, p, cam);
    },
    4(fx, p, { ab, cam }) { fx.ring(p, RED, 0.6, ab.radius, 0.8); fx.ring(p, GOLD, 0.4, ab.radius * 0.7, 0.6); fx.ball(chest(p), '#fff2f5', RED, 0.5, 3, 0.45, 0.8); petals(fx, p, 44, 4, 5); fx.burst(chest(p), MAIN, 34, 9, 0.2, 0.8, { up: 3 }); fx.jolt(0.4, p, cam); },
  },
  shot(fx, s) { const o = new THREE.Group(); s.r = [0, 1].map(i => part(o, HOOP, basic(i ? RED : MAIN, 0.95), 0, 0, -i * 0.16, 0.24 - i * 0.07)); part(o, SPH, energy('#ffffff', MAIN, 1), 0, 0, 0.05, 0.1); return o; },
  shotStep(fx, s, dt) { s.r[0].scale.setScalar(0.22 + Math.sin(s.t * 26) * 0.05); s.r[1].scale.setScalar(0.17 - Math.sin(s.t * 26) * 0.05); if (Math.random() < 0.45) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(0.4), rand(0.4), rand(0.4), col(Math.random() < 0.6 ? MAIN : RED), 0.11, 0.3); if ((s.n = (s.n || 0) + dt) > 0.12) { s.n = 0; sign(fx, NOTE, GOLD, s.p, 0.4, { s: 0.13, up: 0.3 }); } },
  shotEnd(fx, s, q, hit) { wave(fx, q, s.v, hit ? RED : MAIN, 0.08, hit ? 0.75 : 0.45, 0.24); fx.burst(q, MAIN, hit ? 8 : 4, 4, 0.1, 0.3); },
  hit(fx, p, slot) { if (slot === 6) { fx.heal(V(p.x, p.y - 1, p.z)); sign(fx, NOTE, GOLD, p, 0.7, { s: 0.24, up: 0.8 }); return; } fx.burst(p, slot ? GOLD : MAIN, slot ? 14 : 6, 5, 0.12, 0.3); fx.ring(p, RED, 0.1, slot ? 1.1 : 0.55, 0.22, { y: 0, normal: V(rand(), 0.4, rand()).normalize() }); },
  entities: {
    aura: {
      make(fx, e) {
        const R = e.R = e.def.abilities[3].radius; e.f = floor(R, MAIN, RED, `float n=abs(sin(a*6.+sin(r*9.-t)*.6)),b=smoothstep(.93,.975,r),g=smoothstep(.02,.0,abs(r-.62-sin(a*12.+t*1.5)*.02)),h=smoothstep(.03,.0,abs(r-.34-sin(a*8.-t*2.)*.03));m=b*.9+g*.8+h*.8+.10+pow(1.-n,7.)*.35*smoothstep(.2,.6,r);q=mix(c2,c1,clamp(g+h+(1.-n)*.4,0.,1.));`, 0.7);
        e.w = wall(R, 1.7, MAIN, RED, `float s=0.;for(int i=0;i<4;i++){float y=.2+float(i)*.16+sin(u.x*37.7+t*1.6)*.045;s+=smoothstep(.022,.0,abs(u.y-y));}m=s*.75*(1.-u.y)+pow(1.-u.y,3.)*.3;q=mix(c2,c1,s);`, 0.6); e.o.add(e.f, e.w);
        e.fans = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); part(g, FAN, basic(i % 2 ? RED : MAIN, 0.9), 0, -0.4, 0, 0.75); part(g, FAN, basic(GOLD, 0.95), 0, -0.38, 0.02, 0.3); e.o.add(g); return g; });
      },
      step(fx, e, dt, k) { follow(e, k, dt, false); const f = glowUp(e, [e.f, e.w], dt); e.fans.forEach((g, i) => { const a = i / 6 * 6.283 + e.t * 0.7, r = 2.6 + Math.sin(e.t * 1.4 + i) * 0.25; g.position.set(Math.cos(a) * r, 1.5 + Math.sin(e.t * 2 + i * 1.1) * 0.35, Math.sin(a) * r); g.rotation.set(0.2, -a + Math.PI / 2, Math.sin(e.t * 2 + i) * 0.4); g.scale.setScalar(Math.max(0.01, f)); }); if (Math.random() < dt * 26) petals(fx, within(e.o.position, e.R * 0.8), 1, 0.4, 0.8); if (Math.random() < dt * 5) sign(fx, NOTE, Math.random() < 0.5 ? MAIN : GOLD, within(e.o.position, e.R * 0.7, 0.4), 1.2, { s: 0.22, up: 1.4 }); },
      end(fx, e, p) { fx.ring(p, RED, e.R, 0.6, 0.6); petals(fx, p, 22, 4, 3); },
    },
  },
};
