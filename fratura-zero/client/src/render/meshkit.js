// Construtor de malhas low-poly: junta tudo em UMA geometria com cor, brilho próprio e pesos de osso
// por vértice. Um personagem inteiro (ou um quarteirão) vira uma única chamada de desenho.
import * as THREE from 'three';

const _c = new THREE.Color();
const cache = new Map();
/** Cor hex → [r,g,b] linear, com ajuste opcional de claridade. */
export function rgb(hex, light = 1) {
  if (Array.isArray(hex)) return light === 1 ? hex : hex.map(v => v * light);
  let v = cache.get(hex);
  if (!v) { _c.set(hex); v = [_c.r, _c.g, _c.b]; cache.set(hex, v); }
  return light === 1 ? v : v.map(n => n * light);
}

export class MeshKit {
  constructor({ skinned = false, bones = null, rng = Math.random, jitter = 0 } = {}) {
    this.pos = []; this.nor = []; this.col = []; this.glow = [];
    this.si = skinned ? [] : null; this.sw = skinned ? [] : null;
    this.bones = bones;           // nome → índice
    this.rng = rng; this.jitter = jitter;
  }
  get empty() { return !this.pos.length; }

  /** Triângulo com normal plana. a,b,c: [x,y,z]; cor única ou uma por vértice; w: pesos por vértice. */
  tri(a, b, c, color, glow = 0, w = null, colors = null) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-12) return;
    nx /= l; ny /= l; nz /= l;
    const j = this.jitter ? 1 + (this.rng() - 0.5) * this.jitter : 1;
    [a, b, c].forEach((p, i) => {
      this.pos.push(p[0], p[1], p[2]); this.nor.push(nx, ny, nz);
      const k = colors ? colors[i] : color;
      this.col.push(k[0] * j, k[1] * j, k[2] * j); this.glow.push(glow);
      if (this.si) {
        const ws = w ? (Array.isArray(w[0]?.[0]) ? w[i] : w) : [['hips', 1]];
        for (let n = 0; n < 4; n++) { this.si.push(ws[n] ? this.bones[ws[n][0]] : 0); this.sw.push(ws[n] ? ws[n][1] : 0); }
      }
    });
  }
  quad(a, b, c, d, color, glow = 0, w = null, colors = null) {
    const multi = w && Array.isArray(w[0]?.[0]);
    this.tri(a, b, c, color, glow, multi ? [w[0], w[1], w[2]] : w, colors && [colors[0], colors[1], colors[2]]);
    this.tri(a, c, d, color, glow, multi ? [w[0], w[2], w[3]] : w, colors && [colors[0], colors[2], colors[3]]);
  }

  /** Caixa alinhada aos eixos. `ao` escurece a base (sombra de contato barata). `skip`: faces a omitir. */
  box(x0, x1, y0, y1, z0, z1, color, { glow = 0, ao = 1, top = null, skip = '', w = null } = {}) {
    const c = rgb(color), d = rgb(color, ao), t = top ? rgb(top) : c;
    const side = (a, b) => this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c, glow, w, [d, d, c, c]);
    if (!skip.includes('+z')) side([x0, z1], [x1, z1]);
    if (!skip.includes('-z')) side([x1, z0], [x0, z0]);
    if (!skip.includes('+x')) side([x1, z1], [x1, z0]);
    if (!skip.includes('-x')) side([x0, z0], [x0, z1]);
    if (!skip.includes('+y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], t, glow, w);
    if (!skip.includes('-y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], d, glow, w);
  }

  /**
   * Superfície por anéis. ring: { p:centro, r:[rx,ry], u:eixo1, v:eixo2, c:cor, w:pesos, sq:quadratura, glow }
   * Padrão: u = +X, v = +Z (anéis horizontais, para tronco e membros).
   */
  loft(rings, sides = 8, { caps = true, phase = 0.5, glow = 0, w = null, open = null } = {}) {
    const pts = rings.map(k => {
      const u = k.u || [1, 0, 0], v = k.v || [0, 0, 1], rx = k.r[0], ry = k.r[1] ?? k.r[0], e = k.sq || 1;
      const out = [];
      for (let i = 0; i < sides; i++) {
        const a = (i + phase) / sides * Math.PI * 2;
        let ca = Math.cos(a), sa = Math.sin(a);
        if (e !== 1) { ca = Math.sign(ca) * Math.abs(ca) ** e; sa = Math.sign(sa) * Math.abs(sa) ** e; }
        out.push([0, 1, 2].map(n => k.p[n] + u[n] * ca * rx + v[n] * sa * ry));
      }
      return out;
    });
    const mid = [0, 1, 2].map(n => rings.at(-1).p[n] - rings[0].p[n]);
    const u = rings[0].u || [1, 0, 0], v = rings[0].v || [0, 0, 1];
    const cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const flip = cr[0] * mid[0] + cr[1] * mid[1] + cr[2] * mid[2] < 0;   // mantém as faces para fora
    for (let r = 0; r < rings.length - 1; r++) {
      const A = rings[r], B = rings[r + 1], c = rgb(B.c || A.c), g = B.glow ?? glow;
      const wa = A.w || w, wb = B.w || w;
      for (let i = 0; i < sides; i++) {
        if (open && open(i, sides, r)) continue;
        const j = (i + 1) % sides;
        const q = flip ? [pts[r][j], pts[r][i], pts[r + 1][i], pts[r + 1][j]] : [pts[r][i], pts[r][j], pts[r + 1][j], pts[r + 1][i]];
        this.quad(...q, c, g, wa && [wa, wa, wb, wb]);
      }
    }
    if (caps) for (const e of [0, rings.length - 1]) {
      const k = rings[e], c = rgb(k.c || rings[Math.max(0, e - 1)].c), ws = k.w || w;
      if (Math.max(...k.r) < 1e-4) continue;
      for (let i = 1; i < sides - 1; i++) {
        const f = flip !== (e === 0);
        this.tri(pts[e][0], pts[e][f ? i + 1 : i], pts[e][f ? i : i + 1], c, k.glow ?? glow, ws);
      }
    }
  }

  /** Tubo ao longo de um caminho qualquer. */
  tube(path, radii, color, { sides = 5, w = null, glow = 0, flat = 1, up = [0, 0, 1], caps = true, colors = null } = {}) {
    const n = path.length;
    const V = i => new THREE.Vector3(...path[i]);
    let ref = new THREE.Vector3(...up);
    this.loft(path.map((p, i) => {
      const t = V(Math.min(n - 1, i + 1)).sub(V(Math.max(0, i - 1))).normalize();
      if (Math.abs(t.dot(ref)) > 0.95) ref = Math.abs(t.x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const u = new THREE.Vector3().crossVectors(ref, t).normalize();
      const v = new THREE.Vector3().crossVectors(t, u);
      const r = Array.isArray(radii) ? radii[i] : radii;
      return { p, r: [r, r * flat], u: u.toArray(), v: v.toArray(), c: colors ? colors[i] : color, w: Array.isArray(w) && typeof w[0] === 'function' ? w[0](i / (n - 1)) : w };
    }), sides, { glow, caps });
  }

  cylinder(x, y0, y1, z, r0, r1, color, sides = 8, opt = {}) {
    this.loft([{ p: [x, y0, z], r: [r0, r0], c: color }, { p: [x, y1, z], r: [r1, r1], c: color }], sides, opt);
  }

  geometry() {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new F(this.pos, 3));
    g.setAttribute('normal', new F(this.nor, 3));
    g.setAttribute('color', new F(this.col, 3));
    g.setAttribute('glow', new F(this.glow, 1));
    if (this.si) {
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new F(this.sw, 4));
    }
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
