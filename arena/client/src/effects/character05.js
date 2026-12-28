// Luas lilases, véus dourados e um guardião mascarado feito de tecido fantasma.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, col, SPH, energy, basic, heading, slash, wave, ghost } from './parts.js';
const LILAC = '#d3adff', GOLD = '#fff0c2', DEEP = '#7a45e0';
const MOON = new THREE.RingGeometry(0.62, 1, 32, 1, Math.PI * 0.12, Math.PI * 0.76).rotateX(Math.PI / 2), up = p => p.clone().setY(p.y + 1.05);

// ---- guardião
const ROBE = new THREE.LatheGeometry([[0.03, 2.0], [0.2, 1.92], [0.42, 1.68], [0.5, 1.42], [0.44, 1.1], [0.52, 0.75], [0.7, 0.35], [0.86, 0]].map(q => new THREE.Vector2(...q)), 11), HOOD = new THREE.LatheGeometry([[0.24, -0.26], [0.36, -0.1], [0.38, 0.14], [0.27, 0.36], [0.06, 0.55], [0, 0.6]].map(q => new THREE.Vector2(...q)), 9), HALO = new THREE.TorusGeometry(0.62, 0.022, 5, 40), RAY = new THREE.OctahedronGeometry(1).scale(0.03, 0.13, 0.02), MASK = new THREE.SphereGeometry(0.25, 9, 8).scale(0.84, 1.12, 0.46), SLEEVE = new THREE.CylinderGeometry(0.1, 0.24, 0.85, 8, 1, true).translate(0, -0.42, 0), FINGER = new THREE.ConeGeometry(0.04, 0.34, 4).rotateX(Math.PI), PALM = new THREE.IcosahedronGeometry(0.13, 0).scale(1, 0.9, 0.6);
function hand(mat) { const g = new THREE.Group(); g.add(new THREE.Mesh(PALM, mat)); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(FINGER, mat); f.position.set(-0.09 + i * 0.06, -0.24 - (i % 3 ? 0.03 : 0), 0.02); f.rotation.set(-0.25, 0, (i - 1.5) * 0.13); g.add(f); } const t = new THREE.Mesh(FINGER, mat); t.position.set(0.15, -0.09, 0.03); t.rotation.z = 0.9; t.scale.setScalar(0.75); g.add(t); return g; }
function spirit() {
  const g = new THREE.Group(), cloth = ghost(LILAC, '#3f2c80', { fade: [0.05, 1.0], k: 0.94 }), hood = ghost(LILAC, '#33246c', { fade: [-9, -8] }), bone = new THREE.MeshLambertMaterial({ color: 0xf4eefc, emissive: 0x6a5c86, flatShading: true }), gold = basic('#ffdf8a', 0.95), dark = new THREE.MeshBasicMaterial({ color: 0x241743 }), arms = [];
  const robe = new THREE.Mesh(ROBE, cloth), head = new THREE.Group(); head.position.set(0, 2.18, 0.05); g.add(robe, head); head.add(new THREE.Mesh(HOOD, hood)); const mask = new THREE.Mesh(MASK, bone); mask.position.set(0, 0.02, 0.27); head.add(mask);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(SPH, gold); e.scale.set(0.055, 0.016, 0.02); e.position.set(0.09 * s, 0.05, 0.375); e.rotation.z = 0.2 * s; head.add(e); const l = new THREE.Mesh(RAY, dark); l.scale.set(0.35, 0.7, 0.4); l.position.set(0.09 * s, -0.09, 0.372); head.add(l); }
  const halo = new THREE.Group(); halo.position.set(0, 0.14, -0.2); halo.add(new THREE.Mesh(HALO, gold)); for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(RAY, gold), a = i / 12 * 6.283; r.position.set(Math.sin(a) * 0.76, Math.cos(a) * 0.76, 0); r.rotation.z = -a; halo.add(r); } head.add(halo);
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(0.44 * s, 1.72, 0.02); const sl = new THREE.Mesh(SLEEVE, ghost(LILAC, '#46328c', { fade: [-9, -8], k: 0.92 })), h = hand(bone); h.position.y = -0.98; h.scale.set(1.5 * s, 1.5, 1.5); a.add(sl, h); g.add(a); arms.push(a); }
  g.scale.setScalar(1.3); return { g, robe, head, halo, arms };
}
const guardian = {
  make(fx, e, yaw) { e.s = spirit(); e.o.add(e.s.g); e.o.rotation.y = yaw; e.hitT = 9; e.arm = 0; const p = e.o.position; fx.ball(up(p), GOLD, DEEP, 0.4, 3, 0.5); fx.burst(up(p), LILAC, 50, 6, 0.22, 0.9, { up: 2 }); },
  step(fx, e, dt, k) {
    const p = e.o.position, S = e.s, t = e.t; p.x += (e.tx - p.x) * k; p.y += (e.ty + 0.25 + Math.sin(t * 2) * 0.1 - p.y) * k; p.z += (e.tz - p.z) * k; const d = Math.atan2(Math.sin(e.tyaw - e.o.rotation.y), Math.cos(e.tyaw - e.o.rotation.y)); e.o.rotation.y += d * k;
    e.hitT += dt; const w = Math.max(0, 1 - e.hitT / 0.42), grow = Math.min(1, t * 2.4), end = Math.min(1, e.life * 2.2); S.g.scale.setScalar(1.3 * (0.3 + 0.7 * grow) * (0.4 + 0.6 * end)); S.halo.rotation.z += dt * (0.6 + w * 9); S.robe.rotation.y = Math.sin(t * 1.3) * 0.12; S.head.rotation.x = w * 0.3 + Math.sin(t * 1.1) * 0.05;
    S.arms.forEach((a, i) => { const s = i ? 1 : -1, on = i === e.arm ? w : w * 0.25; a.rotation.set(-0.45 - on * 1.9 + Math.sin(t * 1.7 + i * 2) * 0.12, 0, s * (0.5 - on * 0.85) + Math.sin(t * 1.4 + i) * 0.06); });
    if (Math.random() < dt * 26) fx.glow.add(p.x + rand(0.7), p.y + rand(0, 1.4), p.z + rand(0.7), 0, rand(0.4, 1.4), 0, col(Math.random() < 0.3 ? '#ffe9a8' : LILAC), rand(0.1, 0.22), 0.8, 0, 0.6);
  },
  end(fx, e, p) { fx.ball(up(p), GOLD, DEEP, 1.8, 0.4, 0.4); fx.burst(up(p), LILAC, 40, 4, 0.2, 0.9, { up: 2, spread: 0.6 }); },
};

export default {
  cast: {
    0(fx, ch, { combo, yaw, def }) {
      const last = combo % 3 === 2, side = combo % 3 ? 1 : -1, R = def.primary.range;
      fx.later(0.07, () => { const p = ch.root.position; slash(fx, V(p.x, p.y + 1.12, p.z), { yaw: ch.root.rotation.y + (last ? 0.42 : 0), tilt: last ? Math.PI / 2 - 0.35 : side * 0.4, radius: R * (last ? 0.92 : 0.86), half: last ? 1.15 : 1.25, side, width: last ? 0.62 : 0.6, life: last ? 0.38 : 0.32, c1: GOLD, c2: '#8a4dff' }); });
    },
    1(fx, ch, { from, p, def }) {
      const a = V(...from), far = a.distanceTo(p) > 2.5; if (far) { for (const q of [a, p]) { fx.ball(up(q), GOLD, DEEP, 0.3, 1.5, 0.3, 0.8); fx.burst(up(q), LILAC, 18, 5, 0.16, 0.45); } fx.line(up(a), up(p), LILAC, 0.14, 0.32); return; }
      fx.burst(up(p), LILAC, 16, 4, 0.16, 0.4); fx.ring(p, GOLD, 1.4, 0.4, 0.4); fx.aura(ch, def.abilities[0].duration + 0.05, LILAC);
    },
    2(fx, ch, { p }) { fx.gather(p, 0.3, [GOLD, LILAC], 2); fx.ring(p, GOLD, 2.2, 0.4, 0.34); },
    3(fx, ch) { fx.follow(ch, 'handL', 0.26, GOLD, DEEP, 0.08, 0.42); },
    4(fx, ch, { p }) { fx.gather(p, 0.8, [LILAC, GOLD, DEEP], 4); fx.ring(p, LILAC, 5, 0.6, 0.8); for (let i = 0; i < 3; i++) fx.later(i * 0.2, () => wave(fx, V(p.x, p.y + 0.3 + i * 0.8, p.z), V(0, 1, 0), i % 2 ? GOLD : LILAC, 2.2, 0.7, 0.5)); },
  },
  ability: {
    2(fx, p, { a, b, find, ab }) {
      if (!a) { fx.ring(p, LILAC, 0.6, ab.radius, 0.55, { o: 0.75 }); fx.ring(p, GOLD, 0.4, ab.radius * 0.7, 0.45); return; }
      const at = () => { const c = find(b); return c ? c.root.position : p; }, m = energy(GOLD, LILAC, 0.9, 0); fx.put(SPH, m, up(p), 0.9, (k, o, dt) => { o.position.copy(up(at())); const s = Math.min(1, k * 7); o.scale.set(0.85 * s, 1.25 * s, 0.85 * s); m.uniforms.t.value += dt; m.uniforms.k.value = 0.9 * Math.min(1, (1 - k) * 2); });
      fx.ring(p, GOLD, 0.3, 1.5, 0.45); fx.burst(up(p), GOLD, 14, 2.5, 0.14, 0.8, { up: 1.6 });
    },
    4(fx, p, { a, b, cam }) {
      if (!a) return; const e = fx.ents.get(b), yaw = e ? e.o.rotation.y : 0; if (e) { e.hitT = 0; e.arm ^= 1; }
      const side = e?.arm ? 1 : -1, back = heading(yaw).multiplyScalar(-1.7); for (let i = -1; i < 2; i++) slash(fx, V(p.x + back.x, p.y + 0.15 + i * 0.32, p.z + back.z), { yaw, tilt: side * 0.55, radius: 2.7 - Math.abs(i) * 0.25, half: 0.95, side, width: 0.16, life: 0.3, c1: GOLD, c2: '#8a4dff' });
      fx.burst(p, LILAC, 18, 8, 0.16, 0.4); fx.ring(p, GOLD, 0.2, 1.8, 0.25, { y: 0 }); fx.jolt(0.25, p, cam);
    },
  },
  shot(fx, s) {
    const o = new THREE.Group();
    if (s.ab.hook) { const h = hand(new THREE.MeshLambertMaterial({ color: 0xf4eefc, emissive: 0x7a5cc0, flatShading: true })); h.scale.setScalar(2.1); h.rotation.x = -Math.PI / 2; const glow = new THREE.Mesh(SPH, energy(LILAC, DEEP, 0.8, 0)); glow.scale.setScalar(0.55); o.add(h, glow); s.e = [glow]; return o; }
    const a = new THREE.Mesh(MOON, basic(LILAC, 0.85)), b = new THREE.Mesh(MOON, basic('#ffffff', 0.95)); a.scale.setScalar(1.25); b.scale.set(1.18, 1, 1.12); b.position.z = 0.09; o.add(a, b); o.userData.roll = 1.35; return o;
  },
  shotStep(fx, s, dt) {
    if (!s.ab.hook) { fx.glow.add(s.p.x + rand(0.5), s.p.y + rand(0.7), s.p.z + rand(0.5), 0, 0, 0, col(LILAC), 0.16, 0.25); return; }
    if (s.ch && (s.link = (s.link || 0) - dt) <= 0) { s.link = 0.03; fx.line(s.ch.boneWorld('handL'), s.p.clone(), LILAC, 0.05, 0.14); }
    fx.glow.add(s.p.x + rand(0.2), s.p.y + rand(0.2), s.p.z + rand(0.2), 0, rand(0.6), 0, col(GOLD), 0.18, 0.3);
  },
  shotEnd(fx, s, q, hit) {
    if (s.ab.hook) { fx.burst(q, LILAC, hit ? 26 : 10, 6, 0.17, 0.45); if (hit) { fx.ball(q, GOLD, DEEP, 0.2, 1.1, 0.3); if (s.ch) for (let i = 0; i < 6; i++) fx.later(i * 0.05, () => fx.line(s.ch.boneWorld('handL'), q.clone().lerp(s.ch.boneWorld('handL'), i / 7), LILAC, 0.07, 0.12)); } return; }
    fx.burst(q, LILAC, 10, 5, 0.14, 0.3);
  },
  hit(fx, p) { const d = V(rand(), rand(0.7), rand()).normalize(); fx.line(p.clone().addScaledVector(d, -0.7), p.clone().addScaledVector(d, 0.7), GOLD, 0.05, 0.18); fx.burst(p, LILAC, 8, 6, 0.12, 0.24); },
  entities: { guardian },
};
