// Sombra no chão, aço na mão e as três feras: o lobo, a ave do trovão e o colosso da roda dourada.
import { THREE, rand, V, UP, col, SPH, energy, basic, heading, slash, part, bits, rays, chest, during, swipe, area, follow, rubble, coil, span, TUBE, BALL, CYL, mergeGeometries } from './kit.js';
import { cut } from './character34.js'; import { actor } from './curses.js'; import { makeBird } from './bird.js';
import { makeCreature, loadCreature } from '../character.js'; import general from '../animations/general.js';
const MAIN = '#6b78ff', TEAL = '#37d6c4', INK = '#0c0a1f', NIGHT = '#17142f', GOLD = '#ffd36b', AMBER = '#c98a2b', VOLT = '#bfeeff', SPARK = '#fff3a6', PALE = '#efeaf6';
const SIZE = general.size;

// ---- o lobo
function makeHound(color) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x1c1a33, flatShading: true, emissive: 0x14122a }), e = new THREE.MeshBasicMaterial({ color }), add = (geo, x, y, z, p = g, mt = m) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const body = add(new THREE.CylinderGeometry(0.2, 0.27, 1, 7).rotateX(Math.PI / 2), 0, 0.72, 0); add(new THREE.IcosahedronGeometry(0.3, 0), 0, 0.78, 0.42); const head = new THREE.Group(); head.position.set(0, 1.0, 0.68); g.add(head);
  add(new THREE.BoxGeometry(0.28, 0.26, 0.32), 0, 0, 0, head); add(new THREE.CylinderGeometry(0.07, 0.13, 0.34, 5).rotateX(Math.PI / 2), 0, -0.05, 0.3, head); for (const s of [-1, 1]) { add(new THREE.ConeGeometry(0.08, 0.26, 4), 0.1 * s, 0.22, -0.05, head).rotation.z = -0.2 * s; add(new THREE.SphereGeometry(0.035, 6, 5), 0.09 * s, 0.04, 0.17, head, e); }
  add(new THREE.OctahedronGeometry(0.055), 0, 0.14, 0.17, head, e); const tail = add(new THREE.ConeGeometry(0.09, 0.7, 5).rotateX(-Math.PI / 2 - 0.5), 0, 0.95, -0.72), legs = [];
  for (const [x, z] of [[-0.17, 0.4], [0.17, 0.4], [-0.17, -0.4], [0.17, -0.4]]) { const l = new THREE.Group(); l.position.set(x, 0.65, z); g.add(l); add(new THREE.CylinderGeometry(0.085, 0.045, 0.66, 5), 0, -0.32, 0, l); legs.push(l); }
  return { g, legs, head, tail, body };
}
const smoke = (fx, p, n, r = 0.4, s = 0.5, v = 2, up = 1) => { for (let i = 0; i < n; i++) fx.dark.add(p.x + rand(r), p.y + rand(r * 0.5), p.z + rand(r), rand(v), rand(0.2, v) * up, rand(v), col(i % 4 ? NIGHT : INK), s * rand(0.6, 1.3), rand(0.4, 0.9), -0.3, 2, 0.8); };

// ---- raios: linha quebrada que muda de forma a cada quadro
const BOLT = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), Z = V(0, 0, 1), step = V(0, 0, 0), last = V(0, 0, 0), next = V(0, 0, 0);
export function bolt(fx, a, b, { c = VOLT, w = 0.05, life = 0.16, n = 7, jag = 0.16, off = null } = {}) {
  const m = basic(c, 1), g = new THREE.Group(), S = Array.from({ length: n }, () => part(g, BOLT, m)), L = a.distanceTo(b), jolt = () => { last.copy(a); S.forEach((s, i) => { const k = (i + 1) / n, r = i === n - 1 ? 0 : L * jag; next.copy(a).lerp(b, k).add(step.set(rand(r), rand(r), rand(r))); s.position.copy(last); step.copy(next).sub(last); const l = step.length() || 0.01; s.quaternion.setFromUnitVectors(Z, step.divideScalar(l)); s.userData.l = l; last.copy(next); }); };
  jolt(); let t = 0; return actor(fx, g, life, (k, o, dt) => { if ((t += dt) > 0.05) { t = 0; if (off) off(a, b); jolt(); } const q = w * (1 - k * 0.7); for (const s of S) s.scale.set(q, q, s.userData.l); m.opacity = 1 - k * k; });
}
/** Choque preso a alguém: arcos curtos em volta do corpo enquanto durar a paralisia. */
const shocked = (fx, ch, time) => during(fx, ch, time, 0.07, (p, i) => { const g = i * 2.1, r = rand(0.35, 0.6), y = rand(0.2, 1.5), a = V(p.x + Math.cos(g) * r, p.y + y, p.z + Math.sin(g) * r), b = V(p.x + Math.cos(g + 1.6) * r, p.y + y + rand(0.6), p.z + Math.sin(g + 1.6) * r); bolt(fx, a, b, { c: i % 3 ? VOLT : SPARK, w: 0.035, life: 0.13, n: 4, jag: 0.28 }); if (i % 3 === 0) fx.ring({ x: p.x, y: p.y + 0.1, z: p.z }, VOLT, 0.3, 0.9, 0.25, { o: 0.7 }); });

// ---- ritual
const SEAL = 'float n=floor(8.*(a/6.2832+.5)+.5),g=abs(fract(8.*(a/6.2832+.5)+.5)-.5)*r*.785;float ring=smoothstep(.014,.0,abs(r-.94))+smoothstep(.01,.0,abs(r-.86))*.8+smoothstep(.014,.0,abs(r-.46))+smoothstep(.01,.0,abs(r-.12));float bar=smoothstep(.012,.002,g)*step(.12,r)*step(r,.86);float ball=smoothstep(.075,.055,length(vec2(g,r-.86)));float rune=step(.55,sin(a*46.+floor(r*30.)*2.7+t))*step(.885,r)*step(r,.925);m=clamp(ring+bar+ball+rune*.8,0.,1.);m*=smoothstep(0.,.08,k*1.15-r*.9);q=mix(c2,c1,clamp(m*1.2,0.,1.));m=max(m,(.62+.2*r)*smoothstep(0.,.08,k*1.6-r*.9)*step(r,.97));';
const WHEEL = (() => { const L = [new THREE.TorusGeometry(1, 0.055, 6, 48), new THREE.TorusGeometry(0.22, 0.045, 6, 20)]; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; L.push(new THREE.IcosahedronGeometry(0.2, 1).toNonIndexed().translate(Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0), new THREE.CylinderGeometry(0.035, 0.035, 0.8, 6).translate(0, 0.6, 0).rotateZ(a - Math.PI / 2)); } return mergeGeometries(L.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })).rotateX(Math.PI / 2); })();
/** Tudo o que o ritual põe em cena lê `R.on`: se quem faz o ritual cai, a cena inteira se desfaz junto. */
function rite(fx, ch, p, T) {
  const R = ch.rite = { on: 1, end: false }, tick = dt => { if (R.end) R.on = Math.max(0, R.on - dt * 5); return R.on; };
  const seal = area(fx, p, 5.6, GOLD, INK, SEAL, T + 0.5, { ch, body: 0.9, rise: 1.15, fall: 9 }), was = seal.fn; seal.fn = (k, o, dt) => { was(k, o, dt); o.rotation.y += dt * 0.5; seal.o.material.uniforms.k.value *= tick(dt || 0); };
  const gold = new THREE.MeshLambertMaterial({ color: 0xc9a45a, emissive: 0x6b4a14, flatShading: true, transparent: true }), halo = basic(GOLD, 0.35), g = new THREE.Group(); part(g, WHEEL, gold); part(g, WHEEL, halo, 0, 0, 0, 1.07);
  actor(fx, g, T + 0.25, (k, o, dt) => { const q = ch.root.position, t = k * (T + 0.25), u = Math.min(1, t / (T * 0.8)); o.position.set(q.x, q.y + 2.3 + u * 1.5, q.z); o.rotation.set(0.22 * Math.sin(t * 1.4), o.rotation.y + dt * (0.8 + u * u * 11), 0.16); o.scale.setScalar(Math.max(0.01, (0.3 + u * 0.95) * Math.min(1, t * 4) * R.on)); halo.opacity = 0.25 + 0.2 * Math.sin(t * 18); });
  during(fx, ch, T, 0.045, (q, i) => { if (R.end) return; const u = i * 0.045 / T, a = i * 1.7, r = 5.2 * (1 - u * 0.4) * rand(0.75, 1); fx.dark.add(q.x + Math.cos(a) * r, q.y + 0.1, q.z + Math.sin(a) * r, -Math.cos(a) * 2.2, rand(1.2, 3.4), -Math.sin(a) * 2.2, col(i % 3 ? NIGHT : INK), rand(0.5, 1), 1, -0.4, 0.8, 0.85); fx.glow.add(q.x + Math.cos(-a) * r * 0.8, q.y + 0.1, q.z + Math.sin(-a) * r * 0.8, 0, 2 + u * 4, 0, col(i % 3 ? GOLD : MAIN), rand(0.1, 0.2), 0.8, 0, 0.4); });
  for (let t = 0.55, i = 0; t < T; t += 0.5 - i * 0.035, i++) fx.later(t, () => { if (R.end || !ch.root.parent) return; const q = ch.root.position; fx.ring(q, i % 2 ? MAIN : GOLD, 5.6, 0.6, 0.45, { o: 0.75 }); fx.shake = Math.max(fx.shake, 0.08 + i * 0.03); });
  for (let i = 0; i < 9; i++) fx.later(0.25 + i * 0.24, () => { if (R.end || !ch.root.parent) return; const a = i * 2.4, r = rand(2.8, 4.8), h = rand(0.7, 1.5), m = new THREE.MeshLambertMaterial({ color: 0x16132e, emissive: 0x1b1a44, flatShading: true }), q = ch.root.position, e = fx.put(new THREE.ConeGeometry(0.15, h, 5, 4).translate(0, h / 2, 0), m, V(q.x + Math.cos(a) * r, q.y, q.z + Math.sin(a) * r), T - 0.1 - i * 0.24, (k, o) => { o.scale.set(1, Math.max(0.01, Math.min(1, k * 6) * Math.min(1, (1 - k) * 6) * R.on), 1); o.rotation.set(Math.sin(a) * -0.4 + Math.sin(k * 12 + i) * 0.14, 0, Math.cos(a) * 0.4 + Math.cos(k * 10 + i) * 0.14); }); e.own = true; });
  coil(fx, ch, T, { r0: 1.3, r1: 0.55, y: 0.9, c: MAIN, spin: 7, o: 0.6 });
}
const quake = (fx, p, r, cam, big = 1) => { fx.ring(p, PALE, 0.5, r, 0.45); fx.ring(p, GOLD, 0.3, r * 0.75, 0.35); fx.burst(p, '#8d8496', 34 * big, 9, 0.5, 0.7, { dark: true, alpha: 0.65, up: 3, grav: 8 }); rubble(fx, p, r * 0.7, 8, 0.9, 0x6d6678); bits(fx, V(p.x, p.y + 0.2, p.z), UP, 12, 9, { colors: ['#8d8496', '#5d5768'], size: 0.17, life: 0.8, fall: 18 }); fx.disc(p, INK, r * 0.8, 0.7, { o: 0.45, dark: true, grow: 0.1 }); fx.jolt(0.85 * big, p, cam); };

// ---- barra de vida que acompanha o colosso
const BAR = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0);
function lifeBar(o, color) { const g = new THREE.Group(), mk = (c, z, w, h, op) => { const m = new THREE.Mesh(BAR, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthTest: false, depthWrite: false })); m.scale.set(w, h, 1); m.position.set(-w / 2, 0, z); m.renderOrder = 20 + z * 100; g.add(m); return m; }; mk(0x07060f, 0, 2.3, 0.2, 0.75); const lag = mk(0xffffff, 0.01, 2.22, 0.12, 0.7), fill = mk(color, 0.02, 2.22, 0.12, 1); o.add(g); return { g, fill, set(k, dt) { fill.scale.x = Math.max(0.001, 2.22 * k); lag.scale.x += (fill.scale.x - lag.scale.x) * (1 - Math.exp(-4 * dt)); } }; }
const CLIP = { 1: 'k1', 2: 'k2', 3: 'k3', 4: 'leap' };

export default {
  cast: {
    0(fx, ch, { combo: c, def }) { swipe(fx, ch, def, (o, yaw, d, R, q) => { const end = c === 2, s = c % 2 ? 1 : -1, tilt = end ? 1.45 : s * 0.4; slash(fx, o, { yaw, tilt, radius: R * (end ? 1.1 : 1), half: end ? 1.35 : 1.2, side: s, width: end ? 0.42 : 0.32, life: end ? 0.3 : 0.24, c1: '#dffaf6', c2: end ? TEAL : MAIN }); slash(fx, o, { yaw, tilt: tilt * 1.1, radius: R * 0.86, half: 1.05, side: s, width: 0.5, life: 0.34, c1: MAIN, c2: INK }); smoke(fx, q, end ? 9 : 4, 0.4, 0.4, 1.4); if (end) { fx.ring(V(q.x, q.y - 1.05, q.z), TEAL, 0.2, 1.9, 0.3); fx.disc(V(q.x, q.y - 1.05, q.z), INK, 1.3, 0.5, { o: 0.7, dark: true }); } }); },
    1(fx, ch, { p }) { fx.disc(p, INK, 1.5, 1.35, { o: 0.92, dark: true }); fx.burst(p, '#15122c', 30, 3.5, 0.5, 0.7, { dark: true, up: 1.5, alpha: 0.85 }); fx.ring(p, MAIN, 0.3, 2.2, 0.4); },
    2(fx, ch, { p }) { fx.disc(p, INK, 1.2, 0.7, { o: 0.8, dark: true }); fx.follow(ch, 'handR', 0.35, '#7ff0e0', '#1a1838', 0.08, 0.22); },
    3(fx, ch, { p }) { fx.disc(p, INK, 1.5, 0.7, { o: 0.8, dark: true }); fx.ring(p, VOLT, 2.4, 0.4, 0.3); during(fx, ch, 0.3, 0.045, q => { const a = ch.boneWorld('handR'), g = rand(3.1); bolt(fx, a, V(a.x + Math.cos(g) * 0.7, a.y + rand(0.7), a.z + Math.sin(g) * 0.7), { w: 0.03, life: 0.12, n: 4 }); smoke(fx, chest(q, 1.9), 3, 0.7, 0.5, 1); }); },
    4(fx, ch, { p, def }) { loadCreature('general').catch(() => {}); rite(fx, ch, p, def.abilities[3].cast); },
  },
  ability: {
    2(fx, p) { fx.burst(p.setY(p.y + 0.8), TEAL, 8, 6, 0.12, 0.25); },
    // a: 0 surgiu, 1 atingiu (b: quem), 2 bateu em uma parede
    3(fx, p, { a, b, find, ab, cam }) {
      if (!a) { smoke(fx, p, 20, 0.8, 0.7, 3); fx.ring(p, VOLT, 0.3, 2.6, 0.3, { y: 0, normal: UP }); fx.ball(p, VOLT, MAIN, 0.2, 1.7, 0.25, 0.9); return; }
      fx.ball(p, '#ffffff', '#5fb8ff', 0.3, a === 1 ? 2.6 : 1.8, 0.28, 1.3); rays(fx, p, 11, 2.6, 0.24, { c: SPARK, c2: VOLT, w: 1.3 }); fx.ring(V(p.x, p.y - 1, p.z), VOLT, 0.3, 3.2, 0.4); fx.jolt(0.45, p, cam);
      for (let i = 0; i < 7; i++) { const g = i / 7 * 6.283 + rand(0.3), r = rand(1.4, 2.6); bolt(fx, p.clone(), V(p.x + Math.cos(g) * r, p.y + rand(-1, 1.4), p.z + Math.sin(g) * r), { c: i % 2 ? VOLT : SPARK, w: 0.07, life: 0.22 }); }
      if (a === 1) { bolt(fx, V(p.x + rand(0.8), p.y + 7, p.z + rand(0.8)), V(p.x, p.y - 1, p.z), { c: '#ffffff', w: 0.16, life: 0.26, n: 12, jag: 0.06 }); const t = find(b); if (t) shocked(fx, t, ab.stun); }
    },
    // a: 0 chegou, 1 a 4 golpe preparado, 5 corte, 6 pancada no chão, 7 queda do salto, 9 ritual interrompido
    4(fx, p, { a, b, ch, cam, ab }) {
      const e = fx.ents.get(b);
      if (!a) { if (ch?.rite) ch.rite.end = true; quake(fx, p, 7, cam); fx.ball(chest(p, 1.6), PALE, GOLD, 0.5, 4.6, 0.55, 1.1); rays(fx, chest(p, 1.6), 16, 5.5, 0.45, { c: GOLD, c2: PALE, w: 2 }); smoke(fx, p, 40, 1.6, 1.1, 5, 1.4); return; }
      if (a === 9) { if (ch?.rite) ch.rite.end = true; const q = chest(p, 2.6); fx.ball(q, GOLD, INK, 1.6, 0.2, 0.3, 1.2); bits(fx, q, UP, 26, 8, { colors: [GOLD, AMBER, '#8a5a1a'], size: 0.15, life: 1, fall: 14, lit: true }); fx.ring(p, '#ff5a6a', 5.6, 0.3, 0.45); fx.ring(p, INK, 0.5, 4, 0.5, { dark: true }); smoke(fx, chest(p, 0.4), 34, 1.4, 0.8, 4); fx.jolt(0.35, p, cam); return; }
      if (a < 5) { if (e?.play) e.play(CLIP[a]); if (a === 4) { fx.disc(p, INK, 2, 0.5, { o: 0.6, dark: true }); fx.burst(p, '#8d8496', 14, 5, 0.4, 0.5, { dark: true, alpha: 0.5, up: 1 }); } return; }
      if (a === 7) e?.play?.('land'); if (a > 5) { quake(fx, p, ab.slamRadius * 1.15, cam); return; }
      const y = e ? e.o.rotation.y : 0, o = e ? chest(e.o.position, 2) : chest(p, 1.6), s = e?.side ? 1 : -1; if (e) e.side = !e.side; slash(fx, o, { yaw: y, tilt: s * 0.3, radius: ab.reach + 2.5, half: 1.45, side: s, width: 0.55, life: 0.34, c1: '#ffffff', c2: '#a79bd6' }); slash(fx, o, { yaw: y, tilt: s * 0.36, radius: ab.reach + 1.8, half: 1.25, side: s, width: 0.3, life: 0.42, c1: GOLD, c2: INK }); fx.burst(chest(p, 0.6), '#8d8496', 12, 7, 0.35, 0.4, { dark: true, alpha: 0.5 }); fx.jolt(0.4, p, cam);
    },
  },
  hit(fx, p, slot) { if (slot === 3) { fx.burst(p, VOLT, 12, 8, 0.14, 0.25); return; } const big = slot === 4; cut(fx, p, V(rand(), rand(0.7), rand()).normalize(), big ? 3.4 : 1.8, big ? 0.9 : 0.55, 0.2, big ? '#ffffff' : '#c9fff6'); smoke(fx, p, big ? 7 : 3, 0.2, 0.35, 2); fx.burst(p, big ? GOLD : TEAL, big ? 12 : 7, 6, 0.12, 0.22); },
  entities: {
    hound: {
      make(fx, e, yaw) { const h = makeHound(e.def.colors.alt), p = e.o.position; e.h = h; e.o.add(h.g); e.o.rotation.y = yaw; fx.burst(p, NIGHT, 30, 4, 0.5, 0.7, { dark: true, up: 2, alpha: 0.8 }); fx.disc(p, '#100d26', 1.4, 0.9, { o: 0.8, dark: true }); },
      step(fx, e, dt, k) { const p = e.o.position, v = Math.min(1.4, follow(e, k, dt) / 7), f = e.t * 15; e.h.legs.forEach((l, i) => { l.rotation.x = Math.sin(f + (i < 2 ? 0 : 2.4) + (i % 2) * 0.5) * 0.85 * v; }); e.h.g.position.y = Math.abs(Math.sin(f * 0.5)) * 0.14 * v; e.h.g.rotation.x = Math.sin(f) * 0.07 * v; e.h.tail.rotation.x = Math.sin(e.t * 5) * 0.2; e.h.head.rotation.x = Math.sin(e.t * 2) * 0.08; if (Math.random() < dt * 22) fx.dark.add(p.x + rand(0.3), p.y + rand(0.4, 1.1), p.z + rand(0.4), 0, 0.6, 0, col(NIGHT), 0.35, 0.6, 0, 1, 0.7); },
      end(fx, e, p) { fx.burst(p.setY(p.y + 0.6), NIGHT, 34, 4, 0.5, 0.7, { dark: true, up: 1.5, alpha: 0.85 }); },
    },
    thunderbird: {
      make(fx, e, yaw) { e.b = makeBird(); e.o.add(e.b.g); e.o.rotation.order = 'YXZ'; e.o.rotation.y = yaw; e.o.scale.setScalar(0.3); e.pitch = 0; e.py = e.o.position.y; e.n = 0; },
      step(fx, e, dt, k) {
        const p = e.o.position, y = p.y, v = Math.max(1, follow(e, k, dt)); e.pitch += (Math.atan2((p.y - y) / Math.max(dt, 0.001), v) - e.pitch) * k; e.o.rotation.x = -e.pitch; const s = Math.min(1, 0.3 + e.t * 5) * Math.min(1, e.life * 7 + 0.1); e.o.scale.setScalar(1.15 * s);
        const prep = Math.max(0, Math.sin(Math.min(1, e.t * 1.6) * Math.PI)); e.b.pose(e.t * 17 + 1.4, 0.55 + prep * 0.55, e.on ? 0 : Math.min(1, e.t * 1.5)); if (Math.random() < dt * 30) smoke(fx, p, 1, 0.5, 0.45, 0.8);
        if ((e.n += dt) > 0.04) { e.n = 0; e.o.updateMatrixWorld(true); const [a, b] = e.b.tips(), c = chest(p, 0.1); bolt(fx, Math.random() < 0.5 ? a : b, Math.random() < 0.5 ? c : V(c.x + rand(1.2), c.y + rand(1), c.z + rand(1.2)), { c: Math.random() < 0.3 ? SPARK : VOLT, w: 0.045, life: 0.13, n: 6 }); for (const q of [a, b]) fx.glow.add(q.x, q.y, q.z, 0, 0, 0, col(VOLT), 0.24, 0.32); fx.glow.add(p.x, p.y, p.z, rand(1), rand(1), rand(1), col(SPARK), 0.3, 0.3); }
      },
      end(fx, e, p) { smoke(fx, p, 26, 0.8, 0.7, 3); for (let i = 0; i < 4; i++) bolt(fx, p.clone(), V(p.x + rand(1.6), p.y + rand(1.4), p.z + rand(1.6)), { life: 0.2 }); bits(fx, p, UP, 9, 3, { geo: PLUME, colors: ['#96423a', '#64302e', '#b2574a'], size: 0.3, life: 1.1, fall: 3, spread: 1, spin: 5, lit: true }); },
    },
    general: {
      make(fx, e, yaw) {
        e.o.rotation.y = yaw; e.wait = []; e.play = n => { if (!e.ch) { e.wait = [n]; return; } if (n[0] === 'k') e.ch.anim.spin = (e.ch.anim.spin || 0) + 1; e.ch.anim.play(n, { hold: n === 'leap' }); };
        e.bar = lifeBar(e.o, 0x6fc3ff); e.bar.g.position.y = 4.45; e.max = e.def.abilities[3].health; e.mark = part(e.o, TUBE, basic('#6fc3ff', 0.35), 0, 0.03, 0, [1.4, 0.03, 1.4]);
        makeCreature('general', general, { outline: 0x140f1e, width: 0.008 }).then(ch => { if (e.gone) { ch.dispose(); return; } e.ch = ch; ch.root.scale.setScalar(SIZE); e.o.add(ch.root); ch.anim.play('rise'); for (const n of e.wait) e.play(n); }).catch(() => {});   // sem o modelo ainda há barra, aro e efeitos
      },
      step(fx, e, dt, k) {
        const p = e.o.position, x = p.x, z = p.z, y = p.y, v = Math.min(14, follow(e, k, dt)), up = 1 - Math.min(1, e.t / 0.85), ch = e.ch, yaw = e.o.rotation.y, vx = (p.x - x) / Math.max(dt, 0.001), vz = (p.z - z) / Math.max(dt, 0.001), vy = (p.y - y) / Math.max(dt, 0.001), air = Math.abs(vy) > 3.2;
        if (!e.side0) { e.side0 = 1; if (fx.friend && !fx.friend(e.owner)) for (const m of [e.bar.fill, e.mark]) m.material.color.set('#ff5a5f'); }
        e.bar.set(Math.max(0, Math.min(1, e.hp / e.max)), dt); if (fx.camera) { fx.camera.getWorldQuaternion(e.bar.g.quaternion); e.bar.g.quaternion.premultiply(e.o.getWorldQuaternion(TURN).invert()); }
        if (up > 0 && Math.random() < dt * 60) smoke(fx, p, 2, 1.2, 0.9, 2.5, 1.5);
        if (!ch) return; ch.root.position.y = -3.8 * up * up; const cs = Math.cos(yaw), sn = Math.sin(yaw), f = v > 0.4 ? 1 / SIZE : 0; ch.root.visible = Math.hypot(p.x, p.z) < 9999;
        if (ch.anim.act?.hold && !air && e.fly) ch.anim.stop(); e.fly = air; ch.update(dt, { vx: (vx * cs - vz * sn) * f, vz: (vx * sn + vz * cs) * f, vy, ground: !air });
        if (e.hp < (e.was ?? e.hp)) ch.flash('#ffb0a0', 0.22); e.was = e.hp; const w = Math.floor(ch.anim.phase / Math.PI); if (w !== e.foot && !air && v > 2) { fx.ring(p, '#b9b0c8', 0.4, 1.6, 0.3, { o: 0.4 }); fx.jolt(0.12, p, fx.camera?.position); fx.burst(p, '#8d8496', 5, 3, 0.35, 0.4, { dark: true, alpha: 0.45, up: 1 }); } e.foot = w;
        if (e.life < 1.2) ch.u.fade.value = Math.min(0.95, 1.2 - e.life); if (Math.random() < dt * 14) { const h = ch.boneWorld('wheel'); fx.glow.add(h.x + rand(0.8), h.y + rand(0.2), h.z + rand(0.8), 0, 0.5, 0, col(GOLD), 0.13, 0.7); }
      },
      end(fx, e, p) { e.gone = true; const c = chest(p, 1.7); fx.ball(c, GOLD, INK, 2.2, 0.3, 0.45, 1.1); smoke(fx, c, 60, 1.3, 1.1, 4); smoke(fx, p, 30, 1.4, 1, 3); bits(fx, chest(p, 3.2), UP, 22, 6, { colors: [GOLD, AMBER, PALE], size: 0.17, life: 1.2, fall: 12, lit: true }); fx.disc(p, INK, 3.4, 1, { o: 0.85, dark: true }); fx.ring(p, GOLD, 0.5, 5, 0.6); if (e.ch) { e.ch.root.removeFromParent(); e.ch.dispose(); e.ch = null; } },
    },
  },
};
const TURN = new THREE.Quaternion(), PLUME = new THREE.OctahedronGeometry(1).scale(0.22, 0.05, 0.8);
