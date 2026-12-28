// Aço e vento verde-jade: riscos finos, poeira de impacto e armas de verdade caindo do alto.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, col, basic, heading, slash, rubble, mergeGeometries } from './parts.js';
import { bladeGeometry } from '../props.js';
const JADE = '#35dca4', PALE = '#d8fff1', DARK = '#0f8f6a';
const steel = (o = {}) => new THREE.MeshLambertMaterial({ color: 0xdcebea, emissive: 0x24594b, flatShading: true, transparent: true, side: THREE.DoubleSide, ...o });
// lâmina tripla
const WING = (() => { const s = new THREE.Shape(); s.moveTo(-0.1, 0.05); s.quadraticCurveTo(-0.16, 0.6, 0.34, 0.95); s.quadraticCurveTo(0.14, 0.5, 0.14, 0.02); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 5 }).rotateX(Math.PI / 2); })();
const TRI = mergeGeometries([0, 1, 2].map(i => WING.clone().rotateY(i * Math.PI * 2 / 3))), HUB = new THREE.TorusGeometry(0.15, 0.045, 5, 12).rotateX(Math.PI / 2), SPIN = new THREE.RingGeometry(0.45, 1.02, 40).rotateX(-Math.PI / 2);
// arsenal: todas com a ponta para baixo e a origem na ponta
const pole = (len, r = 0.022) => new THREE.CylinderGeometry(r, r, len, 6), ni = g => g.index ? g.toNonIndexed() : g, join = l => mergeGeometries(l.map(g => { const q = ni(g); q.deleteAttribute('uv'); return q; }));
const ARMS = [
  join([bladeGeometry(1.1, 0.06, 0.06).translate(0, 1.1, 0), new THREE.BoxGeometry(0.05, 0.05, 0.3).translate(0, 1.12, 0), pole(0.3).translate(0, 1.28, 0)]),
  join([bladeGeometry(0.5, 0.09, 0).translate(0, 0.5, 0), pole(1.8).translate(0, 1.4, 0)]),
  join([new THREE.CylinderGeometry(0.34, 0.34, 0.05, 9, 1, false, 0, Math.PI).rotateX(Math.PI / 2).translate(0.02, 0.42, 0), pole(1.5, 0.028).translate(0, 0.85, 0)]),
  join([new THREE.ConeGeometry(0.06, 0.5, 4).rotateX(Math.PI).translate(0, 0.25, 0), new THREE.ConeGeometry(0.03, 0.3, 4).rotateX(Math.PI).translate(0.13, 0.42, 0), new THREE.ConeGeometry(0.03, 0.3, 4).rotateX(Math.PI).translate(-0.13, 0.42, 0), new THREE.BoxGeometry(0.32, 0.05, 0.05).translate(0, 0.58, 0), pole(0.4).translate(0, 0.78, 0)]),
];
const disc = {
  make(fx, e) { const g = e.g = new THREE.Group(), a = new THREE.Mesh(TRI, steel()), b = new THREE.Mesh(HUB, steel({ color: 0x31404a })), c = new THREE.Mesh(SPIN, basic(JADE, 0.3)); a.castShadow = true; g.add(a, b, c); g.rotation.z = 0.16; e.o.add(g); },
  step(fx, e, dt, k) { const p = e.o.position, f = 1 - Math.exp(-26 * dt); p.x += (e.tx - p.x) * f; p.y += (e.ty - p.y) * f; p.z += (e.tz - p.z) * f; e.g.rotateY(-26 * dt); fx.glow.add(p.x + rand(0.8), p.y + rand(0.1), p.z + rand(0.8), 0, 0, 0, col(Math.random() < 0.4 ? PALE : JADE), 0.13, 0.26); },
  end(fx, e, p) { fx.burst(p, JADE, 10, 4, 0.12, 0.25); },
};
const barrage = {
  make(fx, e) { const r = e.r = e.def.abilities[3].radius; e.a = new THREE.Mesh(new THREE.RingGeometry(r * 0.96, r, 56).rotateX(-Math.PI / 2), basic(JADE, 0.9)); e.b = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), basic(DARK, 0.2)); for (const o of [e.a, e.b]) { o.userData.own = true; o.position.y = 0.09; o.renderOrder = 3; e.o.add(o); } e.n = 0; e.drop = 0.1; },
  step(fx, e, dt) {
    const p = e.o.position, on = Math.min(1, e.t * 5, e.life * 3); e.a.material.opacity = 0.9 * on; e.b.material.opacity = (0.16 + Math.sin(e.t * 9) * 0.04) * on; if ((e.drop -= dt) > 0 || e.life < 0.35) return; e.drop = 0.085;
    const a = e.n++ * 2.4 + rand(0.3), r = Math.sqrt(((e.n * 0.618) % 1)) * e.r * 0.9, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, m = steel(), tx = rand(0.22), tz = rand(0.22), y = p.y, s = rand(1.05, 1.45);
    fx.put(ARMS[e.n % ARMS.length], m, V(x, y + 11, z), 1.05, (k, o) => { const f = Math.min(1, k / 0.22), h = (1 - f) * 11; o.position.set(x + tz * h, y - 0.12 + h, z - tx * h); m.opacity = Math.min(1, k * 12, (1 - k) * 5); }).o.rotation.set(tx, rand(3.1), tz); fx.list[fx.list.length - 1].o.scale.setScalar(s);
    fx.line(V(x + tz * 6, y + 6, z - tx * 6), V(x, y, z), JADE, 0.05, 0.32);
    fx.later(0.23, () => { const q = V(x, y, z); fx.ring(q, JADE, 0.2, 1.3, 0.28); fx.burst(q, '#cdbfb4', 5, 3.5, 0.3, 0.45, { dark: true, alpha: 0.5, up: 1.5 }); fx.burst(q, PALE, 6, 6, 0.09, 0.25, { up: 2, grav: 9 }); fx.jolt(0.07, q); });
  },
};
export default {
  cast: {
    0(fx, ch, { combo, def }) {
      const c = combo % 3, R = def.primary.range;
      fx.later(0.08, () => {
        const p = ch.root.position, yaw = ch.root.rotation.y, o = V(p.x, p.y + 1.1, p.z);
        if (c < 2) { slash(fx, o, { yaw, tilt: c ? -0.22 : 0.26, radius: R * 0.98, half: 0.95, side: c ? 1 : -1, width: 0.42, life: 0.34, c1: PALE, c2: '#12b585' }); return; }
        const d = heading(yaw), tip = o.clone().addScaledVector(d, R); fx.line(o.clone().addScaledVector(d, 0.9), tip, PALE, 0.045, 0.24); fx.line(o.clone().addScaledVector(d, 0.6), tip, JADE, 0.085, 0.2); for (let i = 0; i < 3; i++) fx.ring(o.clone().addScaledVector(d, 1.8 + i * 1.4), i % 2 ? PALE : JADE, 0.7 - i * 0.16, 0.16, 0.2 + i * 0.03, { y: 0, normal: d }); fx.burst(tip, JADE, 8, 5, 0.1, 0.2);
      });
    },
    1(fx, ch, { p, def }) { fx.burst(p, '#d8cfc6', 16, 3.5, 0.36, 0.5, { dark: true, alpha: 0.5, up: 1 }); fx.ring(p, JADE, 0.3, 1.8, 0.3); fx.aura(ch, def.abilities[0].duration, JADE); },
    3(fx, ch) { fx.follow(ch, 'handL', 0.2, PALE, DARK, 0.06, 0.3); },
    4(fx, ch, { p }) { fx.gather(p, 0.55, [JADE, PALE], 3); fx.ring(p, JADE, 3.4, 0.5, 0.6); fx.later(0.5, () => { const q = V(p.x, p.y + 2.6, p.z); fx.line(q, V(p.x, p.y + 13, p.z), JADE, 0.16, 0.4); fx.burst(q, PALE, 20, 6, 0.13, 0.4, { up: 4 }); }); },
  },
  ability: {
    1(fx, p, { ab, cam, ch }) { const yaw = ch?.root.rotation.y || 0; fx.ring(p, JADE, 0.3, ab.land.radius, 0.35); fx.ring(p, PALE, 0.2, ab.land.radius * 0.6, 0.25); slash(fx, V(p.x, p.y + 1.1, p.z), { yaw: yaw + 0.4, tilt: Math.PI / 2 - 0.35, radius: 3.2, half: 1.35, side: 1, width: 0.24, life: 0.28, c1: PALE, c2: '#12b585' }); fx.burst(p, '#cdbfb4', 22, 6, 0.4, 0.55, { dark: true, alpha: 0.55, up: 2 }); rubble(fx, p, 2.2, 6, 0.5); fx.jolt(0.45, p, cam); },
    2(fx, p, { ab, ch, cam }) {
      for (let i = 0; i < ab.ticks; i++) fx.later(i * ab.every, () => { const q = ch ? ch.root.position : p, c = V(q.x, q.y + 0.95, q.z); for (const s of [0, Math.PI]) slash(fx, c, { yaw: s + i * 1.1, pitch: 0, tilt: (i - 1) * 0.34, radius: ab.radius, half: Math.PI * 0.62, side: -1, width: 0.32, life: 0.4, c1: PALE, c2: '#12b585' }); fx.ring(q, JADE, 1, ab.radius, 0.28, { o: 0.5 }); fx.burst(c, PALE, 10, 11, 0.09, 0.25); fx.jolt(0.12, q, cam); });
    },
    4(fx, p, { ab, cam }) { fx.ring(p, PALE, 0.5, ab.radius, 0.4); fx.jolt(0.3, p, cam); },
  },
  hit(fx, p) { const d = V(rand(), rand(), rand()).normalize(); fx.line(p.clone().addScaledVector(d, -0.55), p.clone().addScaledVector(d, 0.55), PALE, 0.04, 0.16); fx.burst(p, '#ffe9b8', 7, 8, 0.07, 0.22, { grav: 9 }); fx.burst(p, JADE, 5, 4, 0.11, 0.22); },
  entities: { disc, barrage },
};
