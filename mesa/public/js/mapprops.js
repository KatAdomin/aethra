// Modelos 3D dos objetos reconhecidos no mapa (mesa, barril, cama, poço, fogueira…).
// Cada um ocupa a caixa que a IA (ou o mestre) marcou e usa a cor da própria imagem naquele lugar.
import * as THREE from './vendor/three.module.min.js';

const WOOD = '#7a5230', DARKWOOD = '#4a3020', STONE = '#8d877f', METAL = '#55585e', GOLD = '#d8b04a';

// Monta os objetos. ctx: { W, D, groundAt(x,z), colorAt(x,z) -> THREE.Color }
// Devolve { group, trees, colliders, lights, dispose }
export function buildProps(objects, ctx) {
  const group = new THREE.Group();
  const geos = [], mats = new Map();
  const trees = [], colliders = [], lights = [];
  const G = (g) => { geos.push(g); return g; };
  const mat = (color, opt = {}) => {
    const c = new THREE.Color(color);
    const key = c.getHexString() + JSON.stringify(opt);
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...opt }));
    return mats.get(key);
  };
  const glow = (color) => mat(color, { emissive: new THREE.Color(color), emissiveIntensity: 1.2, roughness: 0.4 });
  const add = (parent, geo, m, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
    o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  };
  const box = (w, h, d) => G(new THREE.BoxGeometry(Math.max(0.02, w), Math.max(0.02, h), Math.max(0.02, d)));
  const cyl = (rt, rb, h, seg = 12) => G(new THREE.CylinderGeometry(rt, rb, h, seg));
  const tint = (c, base, k) => new THREE.Color(base).lerp(c, k);

  for (const o of objects) {
    const [y0, x0, y1, x1] = o.b;
    const X0 = x0 / 1000 * ctx.W, X1 = x1 / 1000 * ctx.W, Z0 = y0 / 1000 * ctx.D, Z1 = y1 / 1000 * ctx.D;
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
    let w = Math.max(0.15, X1 - X0), d = Math.max(0.15, Z1 - Z0);
    const long = w >= d;                              // eixo comprido: x
    const L = Math.max(w, d), S = Math.min(w, d);
    const c = ctx.colorAt(cx, cz);
    const g = new THREE.Group();
    g.position.set(cx, ctx.groundAt(cx, cz), cz);
    const rot = long ? 0 : Math.PI / 2;              // modelos feitos ao longo de x; giram se a caixa for em pé
    const solid = (r = S / 2) => colliders.push({ x: cx, z: cz, r: Math.max(0.15, r) });
    switch (o.k) {
      case 'arvore': trees.push({ x: cx, z: cz, s: Math.min(2.4, Math.max(0.6, L / 1.5)), color: c, pine: false }); continue;
      case 'arbusto': {
        const m = mat(tint(c, '#3f7a2e', 0.6), { flatShading: true });
        const r = Math.min(0.9, S / 2);
        add(g, G(new THREE.IcosahedronGeometry(r, 1)), m, 0, r * 0.7, 0).scale.set(w / (2 * r), 0.8, d / (2 * r));
        break;
      }
      case 'pedra': {
        const r = Math.min(1.4, S / 2);
        add(g, G(new THREE.DodecahedronGeometry(1, 0)), mat(tint(c, STONE, 0.5), { flatShading: true }), 0, r * 0.45, 0, cx, cz).scale.set(w / 2, r * 0.8, d / 2);
        solid(S / 2 * 0.85); break;
      }
      case 'mesa': {
        const m = mat(tint(c, WOOD, 0.55)), h = 0.55;
        add(g, box(w * 0.96, 0.07, d * 0.96), m, 0, h, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, cyl(0.035, 0.04, h, 6), mat(DARKWOOD), sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08));
        solid(S / 2 * 0.9); break;
      }
      case 'cadeira': {
        const m = mat(tint(c, WOOD, 0.5));
        add(g, box(w * 0.8, 0.05, d * 0.8), m, 0, 0.32, 0);
        add(g, box(long ? 0.05 : w * 0.8, 0.42, long ? d * 0.8 : 0.05), m, long ? -w * 0.38 : 0, 0.55, long ? 0 : -d * 0.38);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, cyl(0.025, 0.025, 0.32, 5), mat(DARKWOOD), sx * w * 0.35, 0.16, sz * d * 0.35);
        break;
      }
      case 'cama': {
        add(g, box(w, 0.25, d), mat(DARKWOOD), 0, 0.13, 0);
        add(g, box(w * 0.92, 0.12, d * 0.88), mat(tint(c, '#b04040', 0.7)), 0, 0.31, 0);
        add(g, box(long ? w * 0.18 : w * 0.7, 0.1, long ? d * 0.7 : d * 0.18), mat('#f2eee4'), long ? -w * 0.36 : 0, 0.41, long ? 0 : -d * 0.36);
        solid(S / 2 * 0.9); break;
      }
      case 'barril': {
        const r = Math.min(0.55, S / 2 * 0.9), h = Math.max(0.5, r * 2.2);
        add(g, cyl(r * 0.9, r * 0.9, h, 14), mat(tint(c, WOOD, 0.4)), 0, h / 2, 0);
        for (const k of [0.2, 0.8]) add(g, cyl(r * 0.95, r * 0.95, 0.05, 14), mat(METAL), 0, h * k, 0);
        solid(r); break;
      }
      case 'caixa': {
        const h = Math.min(0.7, S * 0.9);
        add(g, box(w * 0.92, h, d * 0.92), mat(tint(c, '#9a7040', 0.4)), 0, h / 2, 0);
        add(g, box(w * 0.94, 0.06, d * 0.94), mat(DARKWOOD), 0, h * 0.5, 0);
        solid(S / 2 * 0.9); break;
      }
      case 'bau': {
        const h = Math.min(0.45, S * 0.7);
        add(g, box(w * 0.9, h, d * 0.9), mat(tint(c, WOOD, 0.4)), 0, h / 2, 0);
        const lid = add(g, G(new THREE.CylinderGeometry(S * 0.45, S * 0.45, L * 0.9, 12, 1, false, 0, Math.PI)), mat(tint(c, DARKWOOD, 0.3)), 0, h, 0, rot, 0, Math.PI / 2);
        lid.rotation.set(0, rot, Math.PI / 2, 'YXZ');
        add(g, box(0.1, 0.12, 0.1), mat(GOLD, { metalness: 0.6, roughness: 0.3 }), long ? 0 : S * 0.46, h * 0.85, long ? S * 0.46 : 0);
        solid(S / 2); break;
      }
      case 'estante': {
        const h = 1.5;
        add(g, box(w, h, d), mat('#3e2a1a'), 0, h / 2, 0);
        const cols = ['#8a2b2b', '#2b4f8a', '#2b7a4a', '#b08a2b', '#6a2b8a'];
        for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
          const t = (k + 0.5) / 5 - 0.5;
          add(g, box(long ? L / 6 : S * 1.02, 0.26, long ? S * 1.02 : L / 6), mat(cols[(r * 2 + k) % 5]), long ? t * L : 0, 0.22 + r * 0.34, long ? 0 : t * L);
        }
        solid(S / 2 + 0.1); break;
      }
      case 'lareira': {
        const h = 1.2;
        add(g, box(w, h, d), mat(tint(c, STONE, 0.3)), 0, h / 2, 0);
        add(g, box(w * 0.6, h * 0.45, d * 0.6), mat('#1a1410'), 0, h * 0.24, 0);
        add(g, G(new THREE.ConeGeometry(Math.min(0.3, S * 0.25), 0.4, 7)), glow('#ff9a30'), 0, 0.25, 0);
        lights.push({ x: cx, y: g.position.y + 0.6, z: cz });
        solid(S / 2 + 0.1); break;
      }
      case 'fogueira': {
        const r = Math.min(0.6, S / 2);
        for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; add(g, G(new THREE.DodecahedronGeometry(0.09, 0)), mat(STONE, { flatShading: true }), Math.cos(a) * r, 0.06, Math.sin(a) * r); }
        for (let k = 0; k < 3; k++) add(g, cyl(0.05, 0.05, r * 1.4, 6), mat(DARKWOOD), 0, 0.08, 0, k * Math.PI / 3, 0, Math.PI / 2);
        add(g, G(new THREE.ConeGeometry(r * 0.45, r * 1.2, 7)), glow('#ff8a20'), 0, r * 0.65, 0);
        add(g, G(new THREE.ConeGeometry(r * 0.25, r * 0.8, 7)), glow('#ffe070'), 0, r * 0.55, 0);
        lights.push({ x: cx, y: g.position.y + 0.7, z: cz });
        break;
      }
      case 'poco': {
        const r = Math.min(0.9, S / 2);
        add(g, cyl(r, r, 0.6, 16), mat(tint(c, STONE, 0.4)), 0, 0.3, 0);
        add(g, cyl(r * 0.75, r * 0.75, 0.02, 16), mat('#1d3550', { roughness: 0.1 }), 0, 0.55, 0);
        for (const s of [-1, 1]) add(g, cyl(0.05, 0.05, 1.3, 6), mat(DARKWOOD), s * r * 0.9, 0.65, 0);
        add(g, G(new THREE.ConeGeometry(r * 1.25, 0.5, 4)), mat('#7a3b2a'), 0, 1.5, 0, Math.PI / 4);
        solid(r); break;
      }
      case 'estatua': {
        const r = Math.min(0.7, S / 2);
        add(g, box(r * 1.8, 0.35, r * 1.8), mat(STONE), 0, 0.18, 0);
        const sm = mat(tint(c, '#a9a49b', 0.3));
        add(g, cyl(r * 0.35, r * 0.5, 1.0, 10), sm, 0, 0.85, 0);
        add(g, G(new THREE.SphereGeometry(r * 0.3, 12, 10)), sm, 0, 1.5, 0);
        solid(r); break;
      }
      case 'pilar': {
        const r = Math.min(0.7, S / 2 * 0.85), h = 2.6;
        add(g, box(r * 2.3, 0.2, r * 2.3), mat(STONE), 0, 0.1, 0);
        add(g, cyl(r, r * 1.05, h, 14), mat(tint(c, STONE, 0.35)), 0, h / 2, 0);
        add(g, box(r * 2.3, 0.2, r * 2.3), mat(STONE), 0, h, 0);
        solid(r); break;
      }
      case 'escada': {
        const steps = 5, m = mat(tint(c, STONE, 0.5));
        for (let k = 0; k < steps; k++) {
          const t = (k + 0.5) / steps - 0.5, hh = 0.12 * (k + 1);
          add(g, box(long ? L / steps : S, hh, long ? S : L / steps), m, long ? t * L : 0, hh / 2, long ? 0 : t * L);
        }
        break;
      }
      case 'carroca': {
        const m = mat(tint(c, WOOD, 0.4));
        add(g, box(long ? L * 0.75 : S * 0.8, 0.3, long ? S * 0.8 : L * 0.75), m, 0, 0.55, 0);
        for (const s of [-1, 1]) {
          const wheel = add(g, cyl(0.32, 0.32, 0.08, 14), mat(DARKWOOD), long ? 0 : s * S * 0.45, 0.32, long ? s * S * 0.45 : 0);
          wheel.rotation.set(Math.PI / 2, 0, 0); if (!long) wheel.rotation.set(0, 0, Math.PI / 2);
        }
        add(g, box(long ? L * 0.3 : 0.06, 0.06, long ? 0.06 : L * 0.3), mat(DARKWOOD), long ? L * 0.5 : 0, 0.45, long ? 0 : L * 0.5);
        solid(S / 2 + 0.1); break;
      }
      case 'barco': {
        const m = mat(tint(c, WOOD, 0.4));
        add(g, box(long ? L * 0.9 : S * 0.8, 0.35, long ? S * 0.8 : L * 0.9), m, 0, 0.1, 0);
        add(g, G(new THREE.ConeGeometry(S * 0.4, S * 0.8, 4)), m, long ? L * 0.5 : 0, 0.1, long ? 0 : L * 0.5, 0, 0, long ? -Math.PI / 2 : 0).rotation.set(long ? 0 : Math.PI / 2, Math.PI / 4, long ? -Math.PI / 2 : 0);
        if (L > 1.6) {
          add(g, cyl(0.04, 0.05, 2, 6), mat(DARKWOOD), 0, 1.1, 0);
          add(g, box(long ? 0.03 : S * 0.6, 1.2, long ? S * 0.6 : 0.03), mat('#efe8d8', { side: THREE.DoubleSide }), 0, 1.3, 0);
        }
        break;
      }
      case 'tenda': {
        const h = Math.min(2, Math.max(1, S));
        add(g, G(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4)), mat(tint(c, '#c9b48a', 0.7), { flatShading: true }), 0, h / 2, 0, Math.PI / 4).scale.set(w, h, d);
        solid(S / 2 * 0.9); break;
      }
      case 'cerca': {
        const n = Math.max(2, Math.round(L / 0.5)), m = mat(tint(c, WOOD, 0.4));
        for (let k = 0; k <= n; k++) {
          const t = k / n - 0.5;
          add(g, box(0.07, 0.7, 0.07), m, long ? t * L : 0, 0.35, long ? 0 : t * L);
          colliders.push({ x: cx + (long ? t * L : 0), z: cz + (long ? 0 : t * L), r: 0.18 });
        }
        for (const y of [0.25, 0.55]) add(g, box(long ? L : 0.04, 0.05, long ? 0.04 : L), m, 0, y, 0);
        break;
      }
      case 'tocha': {
        add(g, cyl(0.04, 0.05, 1.3, 6), mat(DARKWOOD), 0, 0.65, 0);
        add(g, G(new THREE.ConeGeometry(0.1, 0.28, 7)), glow('#ffb040'), 0, 1.42, 0);
        lights.push({ x: cx, y: g.position.y + 1.6, z: cz });
        break;
      }
      case 'altar': {
        add(g, box(w, 0.8, d), mat(tint(c, STONE, 0.4)), 0, 0.4, 0);
        add(g, box(w * 1.02, 0.04, d * 0.5), mat(tint(c, '#7a1f2b', 0.6)), 0, 0.82, 0);
        solid(S / 2 + 0.05); break;
      }
      case 'tumulo': {
        add(g, box(w * 0.9, 0.25, d * 0.9), mat(STONE), 0, 0.13, 0);
        add(g, box(long ? 0.15 : S * 0.7, 0.8, long ? S * 0.7 : 0.15), mat('#9a958e'), long ? -L * 0.4 : 0, 0.5, long ? 0 : -L * 0.4);
        solid(S / 2); break;
      }
      case 'cristal': {
        const m = mat(tint(c, '#7fd7ff', 0.5), { emissive: tint(c, '#4ab8ff', 0.5), emissiveIntensity: 0.8, roughness: 0.2, flatShading: true });
        for (let k = 0; k < 5; k++) {
          const a = k / 5 * Math.PI * 2, hh = 0.5 + (k % 3) * 0.35;
          add(g, G(new THREE.ConeGeometry(0.12, hh, 5)), m, Math.cos(a) * S * 0.25, hh / 2, Math.sin(a) * S * 0.25, 0, Math.cos(a) * 0.3, Math.sin(a) * 0.3);
        }
        solid(S / 2 * 0.8); break;
      }
      default: continue;
    }
    group.add(g);
  }
  return {
    group, trees, colliders, lights,
    dispose() { for (const g of geos) g.dispose(); for (const m of mats.values()) m.dispose(); },
  };
}
