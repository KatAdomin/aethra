// Estrelas e ímãs: linhas finas que ligam pontos, azul-petróleo e magenta girando um em volta do outro, um toque de ouro.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, UP, FRONT, col, basic, energy, heading, SPH } from './parts.js';
const PINK = '#d65cff', TEAL = '#45e6dc', GOLD = '#ffd257', PALE = '#f6eaff', NIGHT = '#3a2f63', MIX = [PINK, TEAL, GOLD];
const starShape = (inner = 0.45) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 1.571, r = i % 2 ? inner : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
export const STAR = new THREE.ShapeGeometry(starShape()), SOLID = new THREE.ExtrudeGeometry(starShape(0.5), { depth: 0.24, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 1 }).translate(0, 0, -0.12), BEAM = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).rotateX(Math.PI / 2);
const OUT = (() => { const s = starShape(0.52), h = new THREE.Path(); starShape(0.52).getPoints().forEach((p, i) => h[i ? 'lineTo' : 'moveTo'](p.x * 0.88, p.y * 0.88)); s.holes.push(h); return new THREE.ShapeGeometry(s); })();
/** Contorno de estrela que se abre (r0 -> r1), de frente para dir. */
const outline = (fx, p, dir, color, r0, r1, life, spin = 1.2, o = 0.95) => { const m = basic(color, o), e = fx.put(OUT, m, p.clone(), life, (k, q, dt) => { q.scale.setScalar(Math.max(0.01, r0 + (r1 - r0) * (1 - (1 - k) ** 3))); q.rotateZ(spin * dt * 3 * (1 - k)); m.opacity = o * Math.min(1, (1 - k) * 2); }); e.o.quaternion.setFromUnitVectors(FRONT, dir); e.o.rotateZ(rand(3)); return e; };
/** Estrelinhas cheias que voam e giram. */
const confetti = (fx, p, n, speed, size = 0.12, life = 0.6, up = 0) => { for (let i = 0; i < n; i++) { const v = V(rand(), rand() + up, rand()).normalize().multiplyScalar(speed * rand(0.4, 1)), m = basic(MIX[i % 3], 1), s = size * rand(0.6, 1.3), a = rand(6); fx.put(STAR, m, p, life * rand(0.6, 1), (k, q) => { const e = 1 - (1 - k) ** 2; q.position.set(p.x + v.x * e * life, p.y + v.y * e * life, p.z + v.z * e * life); q.rotation.set(a + k * 5, a * 2 + k * 6, k * 4); q.scale.setScalar(s * (1 - k)); }); } };
/** Traço de constelação: fio claro com um ponto que corre por ele. */
const thread = (fx, a, b, color, life, w = 0.035) => { fx.line(a, b, color, w, life); const m = basic(PALE, 1); fx.put(STAR, m, a.clone(), life, (k, q) => { q.position.lerpVectors(a, b, Math.min(1, k * 1.6)); q.rotation.z += 0.3; q.scale.setScalar(0.13 * (1 - k * 0.6)); }); };

const link = {
  make(fx, e) { e.lines = []; },
  step(fx, e, dt) {
    const from = fx.find(e.owner)?.root.position, on = e.on || []; if (!from) return; while (e.lines.length < on.length) { const g = new THREE.Group(), a = new THREE.Mesh(BEAM, basic(PALE, 0.95)), b = new THREE.Mesh(BEAM, basic(e.lines.length % 2 ? PINK : TEAL, 0.42)), stars = [0, 1, 2].map(i => { const s = new THREE.Mesh(STAR, basic(MIX[i], 1)); g.add(s); return s; }); g.add(a, b); e.o.parent.add(g); e.lines.push({ g, a, b, stars }); }
    const fade = Math.min(1, e.t * 5, e.life * 3); e.lines.forEach((l, i) => {
      const to = fx.find(on[i])?.root.position; l.g.visible = !!to; if (!to) return; const A = V(from.x, from.y + 1.15, from.z), B = V(to.x, to.y + 1.15, to.z), L = A.distanceTo(B) || 0.01, beat = 1 + Math.sin(e.t * 12.566) * 0.25; for (const [m, w] of [[l.a, 0.022], [l.b, 0.085 * beat]]) { m.position.lerpVectors(A, B, 0.5); m.lookAt(B); m.scale.set(w * fade, w * fade, L); }
      l.stars.forEach((s, j) => { const k = (e.t * 0.55 + j / 3) % 1; s.position.lerpVectors(A, B, j % 2 ? 1 - k : k); if (fx.camera) s.quaternion.copy(fx.camera.quaternion); s.rotateZ(e.t * 4 + j); s.scale.setScalar(0.17 * fade * Math.min(1, k * 8, (1 - k) * 8)); }); if (Math.random() < dt * 14) { const k = Math.random(); fx.glow.add(A.x + (B.x - A.x) * k, A.y + (B.y - A.y) * k, A.z + (B.z - A.z) * k, rand(0.4), rand(0.5), rand(0.4), col(MIX[Math.random() * 3 | 0]), 0.13, 0.5); }
    });
  },
  end(fx, e) { for (const l of e.lines) { l.g.parent?.remove(l.g); fx.free(l.g); } },
};
// o céu: estrelas presas a uma cúpula que gira, ligadas por fios, e um grande desenho no chão
const SKY = (() => { const o = []; for (let i = 0; i < 26; i++) { const y = 0.06 + i / 26 * 0.86, r = Math.sqrt(1 - y * y), a = i * 2.39996; o.push(V(Math.cos(a) * r, y, Math.sin(a) * r)); } return o; })();
const THREADS = (() => { const p = []; SKY.forEach((a, i) => SKY.map((b, j) => [a.distanceTo(b), j]).filter(([d, j]) => j > i).sort((x, y) => x[0] - y[0]).slice(0, 2).forEach(([d, j]) => d < 0.75 && p.push(a.x, a.y, a.z, SKY[j].x, SKY[j].y, SKY[j].z))); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; })();
export const dome = {
  make(fx, e) {
    const R = e.R = e.def.abilities[3].radius, sky = e.sky = new THREE.Group(); e.o.add(sky); e.line = new THREE.LineBasicMaterial({ color: PALE, transparent: true, opacity: 0, depthWrite: false }); sky.add(new THREE.LineSegments(THREADS, e.line));
    e.mats = MIX.map(c => basic(c, 1)); e.stars = SKY.map((p, i) => { const s = new THREE.Mesh(STAR, e.mats[i % 3]); s.position.copy(p); s.quaternion.setFromUnitVectors(FRONT, p.clone().normalize()); sky.add(s); return s; }); sky.scale.setScalar(0.01);
    e.shell = new THREE.Mesh(SPH, energy(PINK, TEAL, 0, 0)); e.o.add(e.shell); e.shell.renderOrder = 3; e.floor = [[OUT, PINK, R * 0.96, 0.7], [OUT, TEAL, R * 0.6, -1.1]].map(([g, c, r, v]) => { const m = new THREE.Mesh(g, basic(c, 0)); m.rotation.x = -Math.PI / 2; m.position.y = 0.09; m.renderOrder = 2; e.o.add(m); return { m, r, v }; });
  },
  step(fx, e, dt, k) {
    const p = e.o.position, me = fx.find(e.owner)?.root.position; if (me) p.copy(me); else { p.x += (e.tx - p.x) * k; p.y += (e.ty - p.y) * k; p.z += (e.tz - p.z) * k; } const f = Math.min(1, e.t * 3, e.life * 2.5), g = e.R * (1 - (1 - Math.min(1, e.t * 2.4)) ** 3);
    e.sky.rotation.y += dt * 0.55; e.sky.scale.setScalar(Math.max(0.01, g)); e.line.opacity = f * 0.5; e.mats.forEach(m => { m.opacity = f; }); e.stars.forEach((s, i) => { s.scale.setScalar((0.045 + 0.016 * Math.sin(e.t * 5 + i * 1.7)) * f + 0.001); s.rotateZ(dt * (i % 2 ? 1 : -1)); });
    e.shell.scale.setScalar(Math.max(0.01, g * 0.99)); e.shell.material.uniforms.k.value = f * 0.42; e.shell.material.uniforms.t.value += dt * 0.35; for (const q of e.floor) { q.m.rotation.z += dt * q.v; q.m.scale.setScalar(Math.max(0.01, q.r * g / e.R)); q.m.material.opacity = f * 0.75; }
    if (Math.random() < dt * 34) { const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * e.R; fx.glow.add(p.x + Math.cos(a) * r, p.y + rand(0.1, 0.6), p.z + Math.sin(a) * r, 0, rand(0.8, 2.2), 0, col(MIX[Math.random() * 3 | 0]), 0.14, 1.1); }
  },
  end(fx, e, p) { const c = V(p.x, p.y + 1, p.z); fx.ring(p, PINK, e.R, e.R * 1.35, 0.4, { o: 0.6 }); confetti(fx, c, 26, 13, 0.24, 0.8, 0.5); },
};
export default {
  cast: {
    0(fx, ch, { combo }) { const h = ch.boneWorld(combo % 2 ? 'handL' : 'handR'); outline(fx, h, heading(ch.root.rotation.y), combo % 2 ? PINK : TEAL, 0.08, 0.34, 0.2); },
    1(fx, ch, { p }) { for (let i = 0; i < 6; i++) fx.later(i * 0.05, () => { const q = ch.root.position; confetti(fx, V(q.x, q.y + 0.6, q.z), 2, 2, 0.15, 0.5); fx.trail(ch, i % 2 ? PINK : TEAL, 2); }); },
    2(fx, ch, { p }) { fx.follow(ch, 'handL', 0.24, PALE, TEAL, 0.05, 0.2); fx.follow(ch, 'handR', 0.24, PALE, PINK, 0.05, 0.2); },
    3(fx, ch, { p }) { fx.follow(ch, 'handL', 0.24, PALE, PINK, 0.06, 0.26); fx.gather(p, 0.2, [PINK, TEAL], 2); },
    4(fx, ch, { p }) { fx.gather(p, 0.65, MIX, 5); for (let i = 0; i < 4; i++) fx.later(i * 0.14, () => { const q = ch.root.position; outline(fx, V(q.x, q.y + 0.1, q.z), UP, MIX[i % 3], 5.5 - i * 0.7, 0.4, 0.42); }); },
  },
  ability: {
    1(fx, p, { ab, cam }) { const c = V(p.x, p.y + 1, p.z), R = ab.burst.radius; outline(fx, V(p.x, p.y + 0.1, p.z), UP, PINK, 0.4, R, 0.45); outline(fx, V(p.x, p.y + 0.12, p.z), UP, TEAL, 0.3, R * 0.68, 0.36, -1.4); fx.ring(p, PALE, 0.4, R, 0.32, { o: 0.6 }); fx.ball(c, PALE, PINK, 0.4, R * 0.62, 0.3, 0.7); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, d = V(Math.cos(a), 0.1, Math.sin(a)); fx.line(c.clone().addScaledVector(d, 0.8), c.clone().addScaledVector(d, R), i % 2 ? TEAL : PINK, 0.035, 0.26); } confetti(fx, c, 12, 13, 0.16, 0.5); fx.jolt(0.4, p, cam); },
    2(fx, p, { a }) { const c = V(p.x, p.y + 0.1, p.z); outline(fx, c, UP, a ? TEAL : PINK, 0.3, a ? 1.4 : 2.4, 0.55); if (a) fx.burst(V(p.x, p.y + 1, p.z), TEAL, 12, 3, 0.13, 0.5, { up: 1.5 }); else confetti(fx, V(p.x, p.y + 1.6, p.z), 10, 6, 0.15, 0.6, 0.6); },
    3(fx, p, { a, b, find, cam }) {
      if (!a) { fx.target = p.clone(); outline(fx, V(p.x, p.y + 0.12, p.z), UP, PINK, 3.2, 0.4, 0.55, 2.2); outline(fx, V(p.x, p.y + 0.14, p.z), UP, TEAL, 2.2, 0.3, 0.55, -2.2); fx.later(0.12, () => fx.ball(V(p.x, p.y + 0.9, p.z), PALE, PINK, 1.6, 0.15, 0.3, 1)); fx.jolt(0.3, p, cam); return; }
      const g = fx.target ? V(fx.target.x, fx.target.y + 0.9, fx.target.z) : p; thread(fx, p, g, a >= 3 ? GOLD : TEAL, 0.38, 0.04 + a * 0.02); outline(fx, p, UP, a >= 3 ? GOLD : PINK, 0.3, 1 + a * 0.4, 0.35); fx.ball(p, PALE, a >= 3 ? GOLD : PINK, 0.2, 0.8 + a * 0.3, 0.26, 1.1); confetti(fx, p, 5 + a * 4, 8 + a * 2, 0.16, 0.5); for (let i = 0; i < 5; i++) fx.later(i * 0.05, () => { const q = find(b)?.root.position; if (q) fx.burst(V(q.x, q.y + 1, q.z), i % 2 ? TEAL : PINK, 4, 1.5, 0.18, 0.35); });
    },
    4(fx, p, { ab, cam }) { const c = V(p.x, p.y + 1.1, p.z); fx.ring(p, PINK, 0.5, ab.radius * 1.2, 0.5); fx.ball(c, PALE, PINK, 0.5, 3.6, 0.5, 0.8); outline(fx, V(p.x, p.y + 0.1, p.z), UP, GOLD, 0.5, ab.radius * 1.1, 0.6); confetti(fx, c, 34, 15, 0.26, 0.9, 0.6); fx.jolt(0.6, p, cam); },
  },
  shot(fx, s) { const o = new THREE.Group(), c = Math.random() < 0.5 ? TEAL : PINK, a = new THREE.Mesh(SOLID, new THREE.MeshBasicMaterial({ color: GOLD })), b = new THREE.Mesh(STAR, basic(c, 0.55)), g = new THREE.Mesh(SPH, basic(c, 0.3)); a.scale.setScalar(0.17); b.scale.setScalar(0.38); b.position.z = -0.08; g.scale.set(0.08, 0.08, 0.7); g.position.z = -0.5; o.add(a, b, g); s.r = [a, b]; s.c = c; return o; },
  shotStep(fx, s, dt) { s.r[0].rotation.z += dt * 13; s.r[1].rotation.z -= dt * 7; if (Math.random() < 0.6) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(0.5), rand(0.5), rand(0.5), col(s.c), 0.12, 0.28); },
  shotEnd(fx, s, q, hit) { const d = s.v.clone().normalize().negate(); outline(fx, q, d, s.c, 0.1, hit ? 0.8 : 0.4, 0.26); confetti(fx, q, hit ? 6 : 3, 5, 0.1, 0.35); if (hit) fx.ball(q, PALE, s.c, 0.08, 0.4, 0.16); },
  hit(fx, p) { outline(fx, p, V(rand(), rand(), rand()).normalize(), Math.random() < 0.5 ? PINK : TEAL, 0.15, 0.85, 0.24); fx.burst(p, TEAL, 6, 5, 0.12, 0.25); },
  entities: { link, dome },
};
