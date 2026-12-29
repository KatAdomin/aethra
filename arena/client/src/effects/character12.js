// Impacto puro: linhas de choque âmbar, faíscas azuis e a palma que dobra o ar. Nada de esferas: tudo é pancada, anel e poeira.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, UP, FRONT, col, basic, heading, rubble, mergeGeometries } from './parts.js';
const AMBER = '#ffb52e', SKY = '#7fd4ff', PALE = '#fff6df', DUST = '#cbbfb0', HOT = '#ff8a1f';
// estrela de impacto: raios finos e desiguais, sempre com um miolo vazado
const BOLTS = [0, 1, 2].map(() => { const g = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + rand(0.14), r = rand(0.62, 1.05), w = rand(0.05, 0.1), s = new THREE.Shape(); s.moveTo(Math.cos(a - w) * 0.24, Math.sin(a - w) * 0.24); s.lineTo(Math.cos(a) * r, Math.sin(a) * r); s.lineTo(Math.cos(a + w) * 0.24, Math.sin(a + w) * 0.24); g.push(new THREE.ShapeGeometry(s)); } return mergeGeometries(g); });
export const bolt = (fx, p, dir, r, life, c = AMBER, o = 1) => { const m = basic(c, o), e = fx.put(BOLTS[Math.random() * 3 | 0], m, p, life, (k, q) => { q.scale.setScalar(r * (0.4 + 0.6 * (1 - (1 - k) ** 4))); m.opacity = o * Math.min(1, (1 - k) * 2.6); }); e.o.quaternion.setFromUnitVectors(FRONT, dir); e.o.rotateZ(rand(3)); return e; };
const dust = (fx, p, n = 14, v = 4) => fx.burst(p, DUST, n, v, 0.42, 0.55, { dark: true, alpha: 0.5, up: 1.2 });
/** Raio em zigue-zague entre dois pontos. */
const spark = (fx, a, b, c, life, w = 0.03, j = 0.3) => { let q = a.clone(); const n = 5; for (let i = 1; i <= n; i++) { const r = a.clone().lerp(b, i / n); if (i < n) r.add(V(rand(j), rand(j), rand(j))); fx.line(q, r, c, w, life); q = r; } };
/** Onda da palma: dois arcos que se abrem para os lados, a partir das mãos. */
const HALF = new THREE.TorusGeometry(1, 0.014, 4, 32, Math.PI * 0.9).rotateZ(-Math.PI * 0.45);
const clap = (fx, p, yaw, r, life) => { const d = heading(yaw); for (const s of [0, Math.PI]) for (let i = 0; i < 2; i++) { const m = basic(i ? SKY : AMBER, 1), e = fx.put(HALF, m, p, life * (1 + i * 0.3), (k, q) => { const g = (0.12 + r * (1 - (1 - k) ** 3)) * (1 - i * 0.25); q.scale.set(g, g * 1.25, g); m.opacity = Math.min(1, (1 - k) * 2.2); }); e.o.rotation.set(0, yaw, s, 'YXZ'); } bolt(fx, p.clone().addScaledVector(d, 0.1), d, r * 0.8, life * 0.8, PALE); };
/** Silhueta feita de linhas verticais: marca quem saiu e quem chegou. */
const blinkLines = (fx, p, c, up) => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = rand(0.25, 0.6), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = rand(1.2, 2.3); fx.line(V(x, p.y + (up ? 0 : h), z), V(x, p.y + (up ? h : 0), z), i % 3 ? c : PALE, 0.035, rand(0.18, 0.34)); } };
export default {
  cast: {
    0(fx, ch, { combo, def }) {
      const c = combo % 3, R = def.primary.range; fx.later(0.1, () => {
        const p = ch.root.position, d = heading(ch.root.rotation.y), y = c === 2 ? 1.25 : 1.3, q = V(p.x, p.y + y, p.z).addScaledVector(d, R * (c === 2 ? 0.42 : 0.55)); bolt(fx, q, d, c === 2 ? 1.05 : 0.7, 0.18, AMBER); fx.ring(q, PALE, 0.1, c === 2 ? 1.2 : 0.75, 0.18, { y: 0, normal: d });
        for (let i = 0; i < 5; i++) { const o = V(q.x + rand(0.4), q.y + rand(0.4), q.z + rand(0.4)); fx.line(o.clone().addScaledVector(d, -0.9), o.clone().addScaledVector(d, 0.5), i % 2 ? AMBER : PALE, 0.022, 0.15); } if (c === 2) { bolt(fx, q, UP, 1.2, 0.22, SKY, 0.8); dust(fx, p, 8, 3); }
      });
    },
    1(fx, ch, { p }) { dust(fx, p, 18, 5); rubble(fx, p, 0.9, 4, 0.35); for (let i = 0; i < 8; i++) fx.later(i * 0.05, () => { const q = ch.root.position, d = heading(ch.root.rotation.y), o = V(q.x, q.y + 1.1, q.z); fx.ring(o.clone().addScaledVector(d, 0.6), i % 2 ? AMBER : PALE, 0.35, 1.15, 0.16, { y: 0, normal: d }); dust(fx, q, 3, 2); for (let j = 0; j < 2; j++) { const a = V(o.x + rand(0.5), o.y + rand(0.7), o.z + rand(0.5)); fx.line(a, a.clone().addScaledVector(d, -1.6), AMBER, 0.02, 0.16); } }); },
    2(fx, ch) { fx.later(0.08, () => { const a = ch.boneWorld('handL').lerp(ch.boneWorld('handR'), 0.5); clap(fx, a, ch.root.rotation.y, 1.5, 0.26); fx.burst(a, SKY, 9, 7, 0.1, 0.2); }); },
    3(fx, ch, { p }) { fx.follow(ch, 'handR', 0.3, PALE, AMBER, 0.06, 0.24); fx.gather(p, 0.28, [AMBER, SKY], 2); },
    4(fx, ch, { p }) { for (const t of [0.18, 0.44]) fx.later(t, () => { const a = ch.boneWorld('handL').lerp(ch.boneWorld('handR'), 0.5); clap(fx, a, ch.root.rotation.y, 2.2, 0.3); fx.ring(p, AMBER, 0.4, 3.4, 0.35); fx.jolt(0.2, p, fx.camera?.position); }); fx.gather(p, 0.6, [AMBER, SKY, PALE], 3.6); },
  },
  ability: {
    1(fx, p, { b, cam }) { const d = heading(b), w = p.clone().addScaledVector(d, 0.4); bolt(fx, w, d.clone().negate(), 2.1, 0.32, AMBER); bolt(fx, w, d.clone().negate(), 1.2, 0.26, PALE); fx.ring(w, PALE, 0.2, 2, 0.3, { y: 0, normal: d }); dust(fx, w, 20, 5); rubble(fx, V(w.x, w.y - 0.9, w.z), 1.1, 9, 0.6); fx.jolt(0.55, p, cam); },
    // a: 0 = quem usou, no lugar novo; 1 = quem foi trocado
    2(fx, p, { a, b, find, ch, cam }) {
      blinkLines(fx, p, a ? SKY : AMBER, !a); bolt(fx, V(p.x, p.y + 0.08, p.z), UP, 1.7, 0.3, a ? SKY : AMBER, 0.85); fx.ring(p, a ? SKY : AMBER, 0.2, 1.6, 0.3); fx.burst(V(p.x, p.y + 1, p.z), a ? SKY : AMBER, 14, 6, 0.13, 0.35);
      if (!a) { fx.swapAt = p.clone(); return; } if (fx.swapAt) spark(fx, V(fx.swapAt.x, fx.swapAt.y + 1.1, fx.swapAt.z), V(p.x, p.y + 1.1, p.z), PALE, 0.24, 0.035, 0.5);
      if (ch?.u && fx.encore?.has(ch)) for (const q of [p, fx.swapAt || p]) { const c = V(q.x, q.y + 1, q.z), R = 3.6; bolt(fx, V(q.x, q.y + 0.12, q.z), UP, R, 0.34, AMBER, 0.9); fx.ring(q, SKY, 0.4, R, 0.34); fx.ring(c, PALE, 0.3, R * 0.8, 0.26, { y: 0 }); dust(fx, q, 14, 6); fx.jolt(0.35, q, cam); }
    },
    3(fx, p, { a, b, ab, cam }) {
      if (!a) { const d = heading(b), q = V(p.x, p.y, p.z).addScaledVector(d, 0.7); bolt(fx, V(q.x, q.y + 0.1, q.z), UP, 2, 0.35, AMBER, 0.9); dust(fx, q, 14, 5); rubble(fx, q, 1, 6, 0.6); fx.jolt(0.5, p, cam); return; }
      const d = heading(b), s = V(d.z, 0, -d.x); for (const k of [-1, 1]) { const m = new THREE.MeshLambertMaterial({ color: 0xa89c90, flatShading: true, transparent: true }), h = rand(0.7, 1.25), q = V(p.x + s.x * k * rand(0.35, 0.8), p.y, p.z + s.z * k * rand(0.35, 0.8)).addScaledVector(d, rand(0.4)), e = fx.put(new THREE.ConeGeometry(rand(0.26, 0.4), h, 4), m, q, 0.95, (t, o) => { o.position.y = p.y - h * 0.5 + Math.min(1, t * 10) * h * 0.85 - Math.max(0, t - 0.65) * h * 2.6; m.opacity = Math.min(1, (1 - t) * 5); }); e.own = true; e.o.rotation.set(s.z * k * -0.45 + rand(0.2), rand(3), s.x * k * -0.45 + rand(0.2)); }
      const a0 = V(p.x, p.y + 0.1, p.z); spark(fx, a0.clone().addScaledVector(d, -ab.step * 0.6), a0.clone().addScaledVector(d, ab.step * 0.6), HOT, 0.6, 0.075, 0.22); fx.burst(a0, AMBER, 9, 7, 0.14, 0.4, { up: 6, grav: 14 }); dust(fx, p, 6, 3); fx.jolt(0.12, p, cam);
    },
    4(fx, p, { ch, cam, ab }) { const c = V(p.x, p.y + 1.1, p.z); if (ch) { (fx.encore ||= new Set()).add(ch); fx.later(ab.duration, () => fx.encore.delete(ch)); } bolt(fx, V(p.x, p.y + 0.1, p.z), UP, 5, 0.5, AMBER, 0.85); bolt(fx, V(p.x, p.y + 0.12, p.z), UP, 3, 0.4, SKY, 0.85); fx.ring(p, PALE, 0.5, 6, 0.5); for (let i = 0; i < 9; i++) { const g = i / 9 * 6.283; spark(fx, c, V(p.x + Math.cos(g) * 2.6, p.y + rand(0.4, 2.6), p.z + Math.sin(g) * 2.6), i % 2 ? AMBER : SKY, 0.3); } dust(fx, p, 24, 7); rubble(fx, p, 2.2, 8, 0.6); fx.jolt(0.65, p, cam); },
  },
  hit(fx, p, slot) {
    const d = V(rand(), rand(0.4), rand()).normalize(); bolt(fx, p, d, slot ? 1.1 : 0.85, 0.17, AMBER); fx.ring(p, PALE, 0.1, 0.8, 0.16, { y: 0, normal: d }); fx.burst(p, AMBER, 6, 8, 0.1, 0.2, { grav: 8 }); if (slot !== 5) return;                      // golpe dobrado, depois de uma troca
    bolt(fx, p, d, 2.2, 0.32, SKY); bolt(fx, p, d, 1.5, 0.26, PALE); fx.ring(p, SKY, 0.2, 2.3, 0.3, { y: 0, normal: d }); for (let i = 0; i < 6; i++) spark(fx, p, p.clone().add(V(rand(1.7), rand(1.3), rand(1.7))), i % 2 ? SKY : AMBER, 0.26); fx.burst(p, SKY, 22, 12, 0.14, 0.4);
  },
};
