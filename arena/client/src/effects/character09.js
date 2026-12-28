// Energia áspera como lixa: estilhaços rosa-choque, aço de verdade e uma máquina de rolos para a última habilidade.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, UP, FRONT, col, basic, energy, heading, slash, rubble, SPH, mergeGeometries } from './parts.js';
const HOT = '#ff4f7b', GOLD = '#ffe08a', PALE = '#fff3f6', TEAL = '#58b8a8', DARK = '#8f1140', DUST = '#cdbfb4';

// ---- estouro dentado: uma mancha cheia de pontas, sempre diferente
const JAGS = [0, 1, 2, 3].map(() => { const s = new THREE.Shape(), n = 26; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, r = i % 2 ? rand(0.5, 0.72) : rand(0.82, 1.12); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); });
const jag = (fx, p, dir, r, life, c = HOT, o = 0.95) => { const m = basic(c, o), e = fx.put(JAGS[Math.random() * 4 | 0], m, p, life, (k, q) => { q.scale.setScalar(r * (0.35 + 0.65 * (1 - (1 - k) ** 4))); m.opacity = o * Math.min(1, (1 - k) * 2.4); }); e.o.quaternion.setFromUnitVectors(FRONT, dir); e.o.rotateZ(rand(3)); return e; };
/** Lascas de energia que voam em volta de uma direção. */
const SHARD = new THREE.TetrahedronGeometry(1);
const shards = (fx, p, dir, n, speed, spread = 0.7, size = 0.1) => { for (let i = 0; i < n; i++) { const v = dir.clone().add(V(rand(spread), rand(spread), rand(spread))).normalize().multiplyScalar(speed * rand(0.45, 1)), m = basic(i % 3 ? HOT : i % 2 ? PALE : GOLD, 1), s = size * rand(0.6, 1.4), a = rand(9); fx.put(SHARD, m, p, rand(0.22, 0.42), (k, q) => { q.position.set(p.x + v.x * k * 0.4, p.y + v.y * k * 0.4 - k * k * 0.5, p.z + v.z * k * 0.4); q.rotation.set(a + k * 9, a * 2 + k * 7, 0); q.scale.set(s, s * 2.2, s * 0.5).multiplyScalar(1 - k * 0.8); }); } };
const dust = (fx, p, n = 14, v = 4) => fx.burst(p, DUST, n, v, 0.42, 0.55, { dark: true, alpha: 0.5, up: 1.2 });

// ---- porta de aço
const SLATS = (() => { const g = []; for (let i = 0; i < 11; i++) g.push(new THREE.BoxGeometry(1, 0.075, 0.09).rotateX(0.5).translate(0, (i + 0.5) / 11, 0)); return mergeGeometries(g); })();
const shutter = {
  make(fx, e, yaw) {
    const ab = e.def.abilities[1], W = ab.width, H = ab.height, steel = new THREE.MeshLambertMaterial({ color: 0x9fb4b4, flatShading: true, emissive: 0x1c2e2e, transparent: true }), frame = new THREE.MeshLambertMaterial({ color: 0x3f5a57, flatShading: true, emissive: 0x101a19, transparent: true }), glow = basic(HOT, 0.9), box = (w, h, d, x, y, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, 0); o.userData.own = true; e.o.add(o); return o; };
    const s = e.s = new THREE.Mesh(SLATS, steel); s.scale.set(W - 0.3, 0.01, 1); s.castShadow = true; e.o.add(s); e.posts = [box(0.16, H, 0.2, -W / 2, H / 2, frame), box(0.16, H, 0.2, W / 2, H / 2, frame), box(W + 0.3, 0.3, 0.34, 0, H, frame)]; e.lines = [box(0.05, H, 0.24, -W / 2 + 0.11, H / 2, glow), box(0.05, H, 0.24, W / 2 - 0.11, H / 2, glow), box(W, 0.05, 0.38, 0, H - 0.17, glow)];
    e.mats = [steel, frame]; e.glow = glow; e.o.rotation.y = yaw; e.H = H; e.hit = 0;
  },
  // quem está do lado de dentro precisa enxergar através da porta
  ready(fx, e) { e.dim = fx.friend?.(e.owner) ?? false; for (const m of e.mats) { m.opacity = e.dim ? 0.38 : 1; m.depthWrite = !e.dim; } },
  step(fx, e, dt) {
    const k = Math.min(1, e.t / 0.16), full = e.def.abilities[1].health; e.s.scale.y = e.H * Math.max(0.01, k); e.o.scale.y = 0.3 + 0.7 * k; if (e.was !== undefined && e.hp < e.was - 0.5) { e.hit = 1; const p = e.o.position; fx.burst(V(p.x, p.y + 1.4, p.z), GOLD, 8, 7, 0.08, 0.25, { grav: 9, spread: 0.8 }); } e.was = e.hp;
    e.hit = Math.max(0, e.hit - dt * 5); const low = 1 - e.hp / full; e.glow.opacity = (0.55 + 0.35 * Math.sin(e.t * (6 + low * 22))) * Math.min(1, e.life * 2); e.s.position.z = e.hit * 0.07 * Math.sin(e.t * 90); e.mats[0].emissive.setRGB(0.11 + low * 0.35 + e.hit * 0.4, 0.18 - low * 0.08 + e.hit * 0.3, 0.18 + e.hit * 0.3);
  },
  end(fx, e, p) { const d = heading(e.o.rotation.y), s = V(d.z, 0, -d.x); for (let i = 0; i < 14; i++) { const w = rand(e.s.scale.x / 2), h = rand(0.2, e.H), m = new THREE.MeshLambertMaterial({ color: 0x8ba3a2, flatShading: true, transparent: true }), q = V(p.x + s.x * w, p.y + h, p.z + s.z * w), vx = rand(2.4), vz = rand(2.4), up = rand(1, 3), r = rand(3), x = fx.put(new THREE.BoxGeometry(rand(0.3, 0.8), 0.16, 0.05), m, q, 0.75, (k, o) => { o.position.set(q.x + vx * k * 0.75, Math.max(p.y + 0.05, q.y + up * k - 6 * k * k), q.z + vz * k * 0.75); o.rotation.set(r + k * 6, r, k * 5); m.opacity = Math.min(1, (1 - k) * 3); }); x.own = true; } dust(fx, p, 16, 4); fx.burst(V(p.x, p.y + 1.4, p.z), HOT, 20, 8, 0.12, 0.35); },
};

// ---- rolos: três símbolos (punho, raio, estrela), um para cada prêmio
let strip = null;
function symbols() {
  if (strip) return strip; const c = document.createElement('canvas'); c.width = 384; c.height = 128; const x = c.getContext('2d'), bg = ['#ffe3ea', '#e6fbf6', '#fff5d6'];
  bg.forEach((b, i) => { x.fillStyle = b; x.fillRect(i * 128, 0, 128, 128); x.fillStyle = 'rgba(70,10,35,.18)'; x.fillRect(i * 128, 0, 128, 7); x.fillRect(i * 128, 121, 128, 7); });
  x.fillStyle = '#d61e56'; x.beginPath(); x.roundRect(30, 38, 66, 54, 14); x.fill(); x.fillRect(42, 88, 42, 18); x.fillStyle = '#ffe3ea'; for (const k of [46, 61, 76]) x.fillRect(k, 38, 4, 26); x.fillStyle = '#d61e56'; x.beginPath(); x.roundRect(24, 62, 40, 17, 8); x.fill();
  x.fillStyle = '#148f7c'; x.beginPath(); for (const [i, [a, b]] of [[210, 16], [158, 72], [188, 72], [172, 114], [226, 54], [194, 54]].entries()) x[i ? 'lineTo' : 'moveTo'](a, b); x.fill();
  x.fillStyle = '#e09a10'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571, r = i % 2 ? 22 : 50; x.lineTo(320 + Math.cos(a) * r, 67 + Math.sin(a) * r); } x.fill();
  strip = new THREE.CanvasTexture(c); strip.colorSpace = THREE.SRGBColorSpace; strip.anisotropy = 4; return strip;
}
const DRUM = (() => { const g = []; for (let i = 0; i < 6; i++) { const p = new THREE.PlaneGeometry(0.4, 0.36), u = p.attributes.uv; for (let j = 0; j < u.count; j++) u.setX(j, (i % 3 + u.getX(j)) / 3); g.push(p.translate(0, 0, 0.312).rotateX(-i * Math.PI / 3)); } return mergeGeometries(g); })();
function reels(fx, ch) {
  const g = new THREE.Group(), R = { stop: null, t: 0, at: 0 }, m = new THREE.MeshBasicMaterial({ map: symbols(), transparent: true }), dark = basic('#2a0f1f', 0.94), rim = basic(HOT, 1), drums = [-1, 0, 1].map(i => { const d = new THREE.Mesh(DRUM, m); d.position.x = i * 0.44; d.rotation.x = rand(3); g.add(d); return d; });
  const bar = (w, h, x, y, z, k) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), k); o.position.set(x, y, z); o.userData.own = true; g.add(o); }; for (const s of [-1, 1]) { bar(1.5, 0.17, 0, s * 0.27, 0.34, dark); bar(1.5, 0.035, 0, s * 0.2, 0.35, rim); bar(0.09, 0.7, s * 0.72, 0, 0.34, dark); bar(0.05, 0.7, s * 0.22, 0, 0.34, dark); }
  const holder = fx.put(new THREE.BufferGeometry(), basic(HOT, 0), V(0, 0, 0), 3.4, (k, o, dt) => {
    if (!ch.root.parent || R.stop === null && R.t > 1.4) { g.visible = false; holder.t = 9; return; } R.t += dt; const p = ch.root.position, c = fx.camera?.position; g.position.set(p.x, p.y + 2.62 * ch.root.scale.x, p.z); if (c) g.rotation.y = Math.atan2(c.x - p.x, c.z - p.z);
    const end = R.stop === null ? 0 : R.t - R.at; g.scale.setScalar(Math.min(1, R.t * 6) * (end > 1.5 ? Math.max(0.01, 1 - (end - 1.5) * 5) : 1) * (end > 0.32 && end < 0.5 ? 1.12 : 1)); if (end > 1.72) { g.visible = false; holder.t = 9; }
    drums.forEach((d, i) => { const goal = R.stop === null ? null : R.stop * Math.PI / 3; if (goal === null || end < i * 0.14) d.rotation.x += dt * (19 + i * 3); else { let q = goal - d.rotation.x % (Math.PI * 2); q = Math.atan2(Math.sin(q), Math.cos(q)); d.rotation.x += q * Math.min(1, dt * 26); } }); rim.color.set(Math.sin(R.t * 26) > 0 || end > 0.4 ? GOLD : HOT);
  });
  holder.own = true; holder.o.add(g); return R;
}
export default {
  cast: {
    0(fx, ch, { combo, def }) {
      const c = combo % 3, R = def.primary.range; fx.later(0.09, () => {
        const p = ch.root.position, yaw = ch.root.rotation.y, d = heading(yaw), o = V(p.x, p.y + 1.15, p.z), q = o.clone().addScaledVector(d, c < 2 ? R * 0.62 : R * 0.6);
        if (c < 2) { slash(fx, o, { yaw, tilt: c ? 0.2 : -0.2, radius: R * 0.92, half: 0.8, side: c ? 1 : -1, width: 0.5, life: 0.24, c1: PALE, c2: HOT }); jag(fx, q, d, 0.62, 0.17); jag(fx, q, d, 0.36, 0.14, PALE); shards(fx, q, d, 7, 13); }
        else { slash(fx, o, { yaw: yaw + 0.25, tilt: Math.PI / 2 - 0.2, radius: R, half: 1.2, side: 1, width: 0.55, life: 0.3, c1: PALE, c2: HOT }); slash(fx, o, { yaw: yaw - 0.25, tilt: Math.PI / 2 + 0.2, radius: R, half: 1.2, side: -1, width: 0.55, life: 0.3, c1: PALE, c2: HOT }); const f = V(q.x, p.y + 0.12, q.z); jag(fx, f, UP, 2.1, 0.3, HOT, 0.75); jag(fx, f, UP, 1.2, 0.24, GOLD, 0.85); shards(fx, f, UP, 14, 15, 1.1, 0.13); dust(fx, f, 10); }
      });
    },
    1(fx, ch, { p }) { const c = V(p.x, p.y + 1, p.z), d = heading(ch.root.rotation.y); jag(fx, c, d, 1.1, 0.24); dust(fx, p, 14, 5); for (let i = 0; i < 6; i++) fx.later(i * 0.035, () => { const q = ch.root.position; shards(fx, V(q.x + rand(0.3), q.y + rand(0.4, 1.4), q.z + rand(0.3)), d.clone().negate(), 3, 8, 0.4); fx.trail(ch, i % 2 ? GOLD : HOT, 3); }); },
    2(fx, ch, { p }) { const d = heading(ch.root.rotation.y); fx.burst(V(p.x + d.x * 1.6, p.y + 0.1, p.z + d.z * 1.6), TEAL, 14, 3, 0.16, 0.3, { up: 3 }); },
    3(fx, ch) { fx.follow(ch, 'handR', 0.2, PALE, HOT, 0.06, 0.26); },
    4(fx, ch, { p }) { fx.gather(p, 0.8, [HOT, GOLD, PALE], 3.4); fx.ring(p, HOT, 3.6, 0.6, 0.85); ch.reels = reels(fx, ch); },
  },
  ability: {
    2(fx, p, { b, cam }) { const d = heading(b), c = V(p.x, p.y + 1.2, p.z).addScaledVector(d, 0.5); jag(fx, c, d, 2.2, 0.26, HOT, 0.6); shards(fx, c, d, 16, 17, 0.9, 0.13); dust(fx, p, 22, 6); rubble(fx, p, 2, 6, 0.5); fx.jolt(0.45, p, cam); },
    4(fx, p, { a, cam, ch, C }) {
      if (ch) { const R = ch.reels ||= reels(fx, ch); R.stop = a; R.at = R.t; }
      const c = V(p.x, p.y + 1.1, p.z); jag(fx, V(p.x, p.y + 0.1, p.z), UP, 4.6, 0.45, HOT, 0.6); fx.ring(p, GOLD, 0.5, 6, 0.6); fx.later(0.4, () => { const q = ch ? ch.root.position : p, h = V(q.x, q.y + 2.2, q.z); fx.ball(V(q.x, q.y + 1.1, q.z), PALE, [HOT, TEAL, GOLD][a] || C.main, 0.5, 3, 0.45, 0.9); fx.burst(h, GOLD, 46, 9, 0.17, 1.0, { up: 5, grav: 11 }); fx.burst(h, HOT, 24, 8, 0.15, 0.9, { up: 4, grav: 9 }); }); shards(fx, c, UP, 22, 16, 1.3, 0.14); fx.jolt(0.6, p, cam);
    },
  },
  shot(fx, s) { const o = new THREE.Group(), a = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xdfe9ea })), h = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0x6d8486 })), g = new THREE.Mesh(SPH, energy(PALE, HOT, 0.9, 0)); a.scale.setScalar(0.13); a.position.set(0, 0.035, -0.02); h.scale.setScalar(0.155); g.scale.setScalar(0.3); o.add(h, a, g); s.g = g; if (s.bounced) { jag(fx, s.p, s.v.clone().normalize(), 0.55, 0.16, GOLD); fx.burst(s.p, GOLD, 7, 6, 0.07, 0.2, { grav: 8 }); } return o; },
  shotStep(fx, s) { s.g.material.uniforms.t.value += 0.1; fx.glow.add(s.p.x, s.p.y, s.p.z, 0, 0, 0, col(HOT), 0.17, 0.2); if (Math.random() < 0.3) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(1.5), rand(1.5), rand(1.5), col(GOLD), 0.08, 0.25); },
  shotEnd(fx, s, q, hit) { const d = s.v.clone().normalize(); jag(fx, q, d, hit ? 0.8 : 0.4, 0.18); shards(fx, q, d.negate(), hit ? 8 : 4, 9); fx.burst(q, GOLD, 6, 6, 0.07, 0.22, { grav: 9 }); },
  hit(fx, p, slot) {
    const d = V(rand(), rand(0.4), rand()).normalize(); jag(fx, p, d, 0.75, 0.16); jag(fx, p, d, 0.4, 0.13, PALE); shards(fx, p, d, 5, 10); if (slot !== 5) return;      // golpe de sorte
    jag(fx, p, d, 1.7, 0.3, GOLD, 0.9); fx.ring(p, GOLD, 0.3, 2, 0.3, { y: 0, normal: d }); fx.burst(p, GOLD, 26, 11, 0.16, 0.5, { up: 2, grav: 8 }); shards(fx, p, UP, 12, 14, 1.2, 0.14);
  },
  entities: { shutter },
};
