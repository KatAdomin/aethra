// Líquido rubro com vontade própria: gotas, fitas que giram e agulhas finas. Vermelho escuro por fora, quase branco no centro.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, UP, FRONT, col, basic, energy, heading, SPH } from './parts.js';
const RED = '#ff3350', PALE = '#ffd9dd', DEEP = '#7a0a1f', ROSE = '#ff9aa6';
const NEEDLE = new THREE.OctahedronGeometry(1).scale(0.05, 0.05, 1), DROP = new THREE.IcosahedronGeometry(1, 1);
/** Gotas que voam e caem. */
export const drops = (fx, p, dir, n, speed, { spread = 0.6, size = 0.08, life = 0.5, fall = 9 } = {}) => { for (let i = 0; i < n; i++) { const v = dir.clone().add(V(rand(spread), rand(spread), rand(spread))).normalize().multiplyScalar(speed * rand(0.4, 1)), m = basic(i % 3 ? '#e01c3a' : i % 2 ? ROSE : DEEP, 1), s = size * rand(0.5, 1.3), T = life * rand(0.7, 1.1); const e = fx.put(DROP, m, p, T, (k, q) => { const t = k * T; q.position.set(p.x + v.x * t, p.y + v.y * t - fall * t * t * 0.5, p.z + v.z * t); q.scale.set(s, s * (1 + 1.2 * k), s).multiplyScalar(1 - k * 0.7); }); e.o.renderOrder = 5; } };
/** Agulhas que partem de um centro. */
export const needles = (fx, p, n, r, life, { flat = 0, c = RED, w = 1 } = {}) => { for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996 + rand(0.3), d = V(Math.cos(a) * q, y * (1 - flat), Math.sin(a) * q).normalize(), m = basic(i % 4 ? c : PALE, 1), L = r * rand(0.75, 1.05), e = fx.put(NEEDLE, m, p, life * rand(0.8, 1.1), (k, o) => { const g = 1 - (1 - k) ** 3; o.position.copy(p).addScaledVector(d, L * g * 0.75); const s = 0.32 + L * 0.13; o.scale.set(s * w * 1.8 * (1 - k), s * w * 1.8 * (1 - k), s * 2 * (1 - k * 0.6)); m.opacity = Math.min(1, (1 - k) * 2.5); }); e.o.quaternion.setFromUnitVectors(FRONT, d); } };
/** Fita que dá uma volta em torno de um eixo, como líquido girando. */
class Swirl extends THREE.Curve { constructor(n, h) { super(); this.n = n; this.h = h; } getPoint(t, v = new THREE.Vector3()) { const a = t * this.n * Math.PI * 2, r = 0.55 + 0.45 * Math.sin(t * Math.PI); return v.set(Math.cos(a) * r, (t - 0.5) * this.h, Math.sin(a) * r); } }
const RIBBON = new THREE.TubeGeometry(new Swirl(1.6, 0.9), 60, 0.035, 5), BAND = new THREE.TubeGeometry(new Swirl(1, 0.15), 40, 0.05, 5);
const ribbon = (fx, ch, life, { r0 = 0.5, r1 = 1, y = 1, c = RED, spin = 9, geo = RIBBON, o = 0.95 } = {}) => { const m = basic(c, o); return fx.put(geo, m, ch.root.position.clone(), life, (k, q, dt) => { const p = ch.root.position; q.position.set(p.x, p.y + y, p.z); q.rotation.y += spin * dt; q.scale.setScalar(r0 + (r1 - r0) * k); m.opacity = o * Math.min(1, k * 6, (1 - k) * 3); }); };
const splash = (() => { const pts = [], n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = i % 2 ? 0.62 + Math.sin(i * 2.7) * 0.08 : 0.86 + Math.sin(i * 5.1) * 0.14; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); } const s = new THREE.Shape(); s.moveTo(pts[0].x, pts[0].y); s.splineThru([...pts.slice(1), pts[0]]); return new THREE.ShapeGeometry(s, 5).rotateX(-Math.PI / 2); })();

const orb = {
  make(fx, e) { e.core = new THREE.Mesh(SPH, energy(PALE, '#d3122f', 1.1)); e.skin = new THREE.Mesh(SPH, energy(ROSE, RED, 0.8, 0)); e.bands = [0, 1, 2].map(i => { const b = new THREE.Mesh(BAND, basic(i ? RED : DEEP, 0.95)); b.rotation.set(i * 1.1, 0, i * 0.8); return b; }); e.spikes = Array.from({ length: 14 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, y, Math.sin(a) * r), m = new THREE.Mesh(NEEDLE, basic(i % 3 ? RED : PALE, 1)); m.quaternion.setFromUnitVectors(FRONT, d); m.userData.d = d; return m; }); e.o.add(e.core, e.skin, ...e.bands, ...e.spikes); },
  step(fx, e, dt) {
    const T = e.def.abilities[2].delay, k = Math.min(1, e.t / T), s = 0.36 + 0.1 * k + Math.sin(e.t * (12 + k * 40)) * 0.03 * (1 + k * 2); e.core.scale.setScalar(s); e.core.material.uniforms.t.value += dt * 3; e.skin.scale.setScalar(s * 1.6); e.skin.material.uniforms.t.value += dt * 2;
    e.bands.forEach((b, i) => { b.scale.setScalar(s * (1.7 + i * 0.25)); b.rotateY(dt * (7 + k * 14) * (i % 2 ? -1 : 1)); }); for (const m of e.spikes) { const L = s * (0.3 + k * 1.1); m.scale.set(1.6, 1.6, L); m.position.copy(m.userData.d).multiplyScalar(s + L * 0.4); }
    if (Math.random() < dt * 40) { const a = rand(0, 6.283), r = rand(0.8, 1.6), p = e.o.position; fx.glow.add(p.x + Math.cos(a) * r, p.y + rand(0.8), p.z + Math.sin(a) * r, -Math.cos(a) * r * 3, 0, -Math.sin(a) * r * 3, col(RED), 0.14, 0.3, 0, 0); }
  },
};
const pool = {
  make(fx, e) { const R = e.def.abilities[0].wake.radius; e.R = R; e.a = new THREE.Mesh(splash, basic('#a50f28', 0)); e.b = new THREE.Mesh(splash, basic(RED, 0)); e.a.position.y = 0.05; e.b.position.y = 0.07; e.a.rotation.y = rand(3); e.b.rotation.y = rand(3); e.a.renderOrder = 2; e.b.renderOrder = 3; e.o.add(e.a, e.b); drops(fx, V(e.o.position.x, e.o.position.y + 0.2, e.o.position.z), UP, 6, 4, { spread: 0.9, size: 0.07 }); },
  step(fx, e, dt) { const f = Math.min(1, e.t * 6, e.life * 2.5); e.a.scale.setScalar(e.R * 1.15 * f); e.b.scale.setScalar(e.R * (0.72 + Math.sin(e.t * 5) * 0.05) * f); e.a.material.opacity = 0.72 * f; e.b.material.opacity = 0.55 * f; e.b.rotation.y += dt * 0.7; if (Math.random() < dt * 7) { const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * e.R * 0.8, p = e.o.position; fx.glow.add(p.x + Math.cos(a) * r, p.y + 0.1, p.z + Math.sin(a) * r, 0, rand(0.8, 1.6), 0, col(ROSE), 0.11, 0.5); } },
};
export default {
  cast: {
    0(fx, ch, { combo }) { const h = ch.boneWorld(combo % 2 ? 'handR' : 'handL'), d = heading(ch.root.rotation.y); fx.ball(h, PALE, RED, 0.05, 0.24, 0.13); drops(fx, h, d, 3, 5, { size: 0.05, life: 0.3 }); },
    1(fx, ch, { p }) { ribbon(fx, ch, 0.45, { r0: 0.9, r1: 0.6, y: 0.8, spin: 16 }); drops(fx, V(p.x, p.y + 0.4, p.z), UP, 12, 6, { spread: 1, size: 0.09 }); for (let i = 0; i < 8; i++) fx.later(i * 0.045, () => { const q = ch.root.position; fx.trail(ch, i % 2 ? RED : ROSE, 3); drops(fx, V(q.x, q.y + 0.5, q.z), UP, 2, 3, { spread: 1, size: 0.06 }); }); },
    2(fx, ch, { p }) { const m = energy(PALE, RED, 1.2), a = V(0, 0, 0), b = V(0, 0, 0); fx.put(SPH, m, p, 0.5, (k, o, dt) => { ch.boneWorld('handR', a); ch.boneWorld('handL', b); o.position.lerpVectors(a, b, 0.5).addScaledVector(heading(ch.root.rotation.y), 0.12); o.scale.setScalar(0.05 + k * 0.17); m.uniforms.t.value += dt * 4; }); fx.gather(p, 0.45, [RED, ROSE, '#c01030'], 2.4); ribbon(fx, ch, 0.5, { r0: 1.5, r1: 0.45, y: 1.2, spin: -14 }); ribbon(fx, ch, 0.5, { r0: 1.7, r1: 0.4, y: 1.25, c: DEEP, spin: 11 }); },
    3(fx, ch) { fx.follow(ch, 'handR', 0.24, PALE, RED, 0.05, 0.22); fx.follow(ch, 'handL', 0.24, PALE, RED, 0.05, 0.22); ribbon(fx, ch, 0.28, { r0: 1, r1: 0.6, y: 1.1 }); },
    4(fx, ch, { p }) { fx.gather(p, 0.6, [RED, DEEP, ROSE], 4); fx.ring(p, RED, 4, 0.5, 0.6); for (let i = 0; i < 3; i++) ribbon(fx, ch, 0.62, { r0: 2 - i * 0.3, r1: 0.6, y: 0.5 + i * 0.5, c: i % 2 ? DEEP : RED, spin: (i % 2 ? -1 : 1) * 13 }); },
  },
  ability: {
    2(fx, p, { ch, cam }) {
      const o = ch ? ch.boneWorld('handR').lerp(ch.boneWorld('handL'), 0.5) : p.clone(), d = p.clone().sub(o), L = d.length() || 1; d.normalize();
      fx.line(o, p, '#c80d2b', 0.17, 0.34); fx.line(o, p, RED, 0.095, 0.3); fx.line(o, p, '#ffffff', 0.04, 0.22); for (let i = 1; i <= 3; i++) fx.ring(o.clone().addScaledVector(d, i * 1.1), i % 2 ? RED : ROSE, 0.1, 0.95 - i * 0.2, 0.26 + i * 0.04, { y: 0, normal: d });
      for (let i = 0; i < Math.min(26, L * 0.9); i++) { const q = o.clone().addScaledVector(d, rand(0.5, L)); fx.glow.add(q.x, q.y, q.z, rand(1.4), rand(1.4), rand(1.4), col(i % 3 ? RED : ROSE), 0.15, 0.45, 5); }
      fx.ball(o, PALE, RED, 0.15, 0.85, 0.2); needles(fx, p, 10, 1.3, 0.28); drops(fx, p, d.clone().negate(), 12, 8, { size: 0.08 }); fx.ball(p, PALE, RED, 0.1, 0.8, 0.22); fx.jolt(0.35, o, cam);
    },
    3(fx, p, { a, ab, cam }) {
      if (!a) return; const big = a > 1, R = big ? ab.big.radius : ab.radius; fx.ball(p, PALE, RED, 0.4, R * 0.62, big ? 0.42 : 0.32, 1); needles(fx, p, big ? 58 : 34, R, big ? 0.5 : 0.4, { w: big ? 1.35 : 1 }); needles(fx, p, 14, R * 0.6, 0.3, { c: ROSE });
      drops(fx, p, UP, big ? 34 : 20, big ? 12 : 9, { spread: 1.6, size: 0.1, life: 0.7 }); fx.ring(V(p.x, p.y - 0.9, p.z), RED, 0.4, R, 0.4); fx.burst(p, RED, big ? 34 : 20, 10, 0.18, 0.4); fx.jolt(big ? 0.8 : 0.45, p, cam);
      if (big) { fx.ring(p, PALE, 0.3, R * 0.9, 0.3, { y: 0, normal: V(rand(), 0.4, rand()).normalize() }); fx.ring(p, RED, 0.3, R * 1.05, 0.45, { y: 0, normal: V(rand(), 0.4, rand()).normalize() }); }
    },
    4(fx, p, { ch, cam }) { const c = V(p.x, p.y + 1.1, p.z); fx.ball(c, PALE, RED, 0.5, 3, 0.4, 0.9); fx.ring(p, RED, 0.5, 5.5, 0.5); needles(fx, c, 24, 3.2, 0.42); drops(fx, c, UP, 26, 9, { spread: 1.4, size: 0.1, life: 0.8 }); fx.jolt(0.5, p, cam); if (ch) for (let i = 0; i < 10; i++) fx.later(i * 0.75, () => { if (ch.root.parent) ribbon(fx, ch, 0.85, { r0: 0.85, r1: 0.7, y: 0.6 + i % 3 * 0.45, c: i % 2 ? RED : DEEP, spin: (i % 2 ? -1 : 1) * 8, o: 0.7 }); }); },
  },
  shot(fx, s) {
    const o = new THREE.Group(); if (s.slot === 3) { const a = new THREE.Mesh(SPH, energy(PALE, '#d3122f', 1.1)), b = new THREE.Mesh(BAND, basic(RED, 0.95)); a.scale.setScalar(0.3); b.scale.setScalar(0.52); o.add(a, b); s.g = a; s.b = b; return o; }
    const a = new THREE.Mesh(NEEDLE, basic('#fff0f1', 1)), b = new THREE.Mesh(NEEDLE, basic(RED, 0.95)), c = new THREE.Mesh(NEEDLE, basic('#a50f28', 0.7)); a.scale.set(0.9, 0.9, 0.36); b.scale.set(2.1, 2.1, 0.55); c.scale.set(1.6, 1.6, 0.95); a.position.z = 0.12; c.position.z = -0.45; o.add(c, b, a); return o;
  },
  shotStep(fx, s, dt) { if (s.g) { s.g.material.uniforms.t.value += dt * 4; s.b.rotation.x += dt * 9; s.b.rotation.y += dt * 13; } if (Math.random() < 0.55) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(0.5), rand(0.5), rand(0.5), col(Math.random() < 0.6 ? RED : ROSE), s.g ? 0.2 : 0.1, 0.24, 4); },
  shotEnd(fx, s, q, hit) { if (s.slot === 3) return; const d = s.v.clone().normalize().negate(); needles(fx, q, hit ? 7 : 4, hit ? 0.7 : 0.4, 0.2); drops(fx, q, d, hit ? 7 : 4, 5, { size: 0.055, life: 0.4 }); if (hit) fx.ball(q, PALE, RED, 0.06, 0.34, 0.14); },
  hit(fx, p, slot) { needles(fx, p, slot ? 10 : 5, slot ? 1.1 : 0.6, 0.22); drops(fx, p, UP, slot ? 9 : 4, 5, { spread: 1, size: 0.07 }); if (slot === 2) fx.ring(p, RED, 0.15, 1.3, 0.25, { y: 0, normal: V(rand(), 0.2, rand()).normalize() }); },
  entities: { orb, pool },
};
