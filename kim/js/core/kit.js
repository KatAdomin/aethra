// KIT — construtor de geometria low poly (tudo vira uma malha só, com cor por face)
// e "bake" de luz: oclusão, luz das janelas e das lâmpadas gravadas nos vértices.
import * as THREE from '../../lib/three.module.min.js';
export { THREE };

export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const cc = new Map();
export function cor(hex) { let c = cc.get(hex); if (!c) { const k = new THREE.Color(hex); c = [k.r, k.g, k.b]; cc.set(hex, c); } return c; }
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// ---------- materiais ----------
const RUIDO = `
varying vec3 vPos0;
float kh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float kn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
function patch(mat, { baked, escala = 1 }) {
  mat.userData.u = { uBk: { value: new THREE.Color(0, 0, 0) }, uAo: { value: 1 } };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBk = mat.userData.u.uBk; s.uniforms.uAo = mat.userData.u.uAo;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPos0;\n${baked ? 'attribute float ao; attribute vec3 bk; varying float vAo; varying vec3 vBk;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvPos0=position*${escala.toFixed(2)}+vec3(.013,.017,.011);\n${baked ? 'vAo=ao; vBk=bk;' : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${RUIDO}uniform vec3 uBk; uniform float uAo;\n${baked ? 'varying float vAo; varying vec3 vBk;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n float gr=kn(vPos0*2.3)*.6+kn(vPos0*9.)*.4; diffuseColor.rgb*=.9+gr*.2;`)
      .replace('#include <aomap_fragment>', baked
        ? `reflectedLight.indirectDiffuse*=vAo; reflectedLight.indirectDiffuse+=vBk*diffuseColor.rgb;`
        : `reflectedLight.indirectDiffuse*=uAo; reflectedLight.indirectDiffuse+=uBk*diffuseColor.rgb;`);
  };
  mat.customProgramCacheKey = () => `kim-${baked}-${escala}`;
  return mat;
}
export const matCena = patch(new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.FrontSide }), { baked: true });
export const matCena2 = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { baked: true });
export const novoMatPersonagem = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }), { baked: false, escala: 3 });
// bichos desenhados em lote: material próprio, porque a cor de cada um vem à parte
export const novoMatBicho = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { baked: true, escala: 1.6 });
export const matLuz = new THREE.MeshBasicMaterial({ vertexColors: true });
export const matVidro = new THREE.MeshLambertMaterial({ color: 0x9fb4bd, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide });
export const compartilhados = new Set([matCena, matCena2, matLuz, matVidro]);

// ---------- construtor ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Builder {
  constructor(seed = 7) { this.p = []; this.n = []; this.c = []; this.occ = []; this.solid = []; this.circ = []; this.win = []; this.lamps = []; this.r = rng(seed); this.stack = []; this.m = new THREE.Matrix4(); this.sub = 0; }
  // grupo com transformação: tudo dentro de fn é posicionado/rotacionado
  at(x, y, z, ry, fn) { const a = this.m; this.m = a.clone().multiply(new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z)); fn(this); this.m = a; return this; }
  mat(m4, fn) { const a = this.m; this.m = a.clone().multiply(m4); fn(this); this.m = a; return this; }
  tri(a, b, c, col, j = .05) {
    const A = a.clone().applyMatrix4(this.m), B = b.clone().applyMatrix4(this.m), C = c.clone().applyMatrix4(this.m);
    const n = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
    const k = typeof col === 'number' ? cor(col) : col, f = 1 + (this.r() - .5) * 2 * j;
    for (const v of [A, B, C]) { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(k[0] * f, k[1] * f, k[2] * f); }
  }
  // a,b,c,d em sentido anti-horário visto de fora
  quad(a, b, c, d, col, { sub = this.sub, j = .05 } = {}) {
    if (!sub) { const f = 1 + (this.r() - .5) * j; const k = cor(col).map((v) => v * f); this.tri(a, b, c, k, j * .4); this.tri(a, c, d, k, j * .4); return; }
    const nu = Math.max(1, Math.min(60, Math.round(a.distanceTo(b) / sub))), nv = Math.max(1, Math.min(60, Math.round(b.distanceTo(c) / sub)));
    const f = 1 + (this.r() - .5) * j, k = cor(col).map((v) => v * f);
    const P = (u, v) => a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v);
    for (let i = 0; i < nu; i++) for (let l = 0; l < nv; l++) {
      const p0 = P(i / nu, l / nv), p1 = P((i + 1) / nu, l / nv), p2 = P((i + 1) / nu, (l + 1) / nv), p3 = P(i / nu, (l + 1) / nv);
      if ((i + l) & 1) { this.tri(p0, p1, p2, k, j * .12); this.tri(p0, p2, p3, k, j * .12); } else { this.tri(p0, p1, p3, k, j * .12); this.tri(p1, p2, p3, k, j * .12); }
    }
  }
  aabb(pts, list, extra) {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const q of pts) { const v = q.clone().applyMatrix4(this.m); [v.x, v.y, v.z].forEach((k, i) => { mn[i] = Math.min(mn[i], k); mx[i] = Math.max(mx[i], k); }); }
    const o = { mn, mx, ...extra }; list.push(o); return o;
  }
  // caixa: centro em x,z e BASE em y.  top:[sx,sz] afunila o topo. solid: colide. occ: faz sombra no bake
  box(x, y, z, w, h, d, col, o = {}) {
    const { solid = false, occ = true, top = [1, 1], sub = this.sub, j = .05, ry = 0, rx = 0, rz = 0, skip = '', topCol = col, chao = false } = o;
    const go = () => {
      const a = w / 2, b = d / 2, ta = a * top[0], tb = b * top[1];
      const p = [V(-a, 0, b), V(a, 0, b), V(a, 0, -b), V(-a, 0, -b), V(-ta, h, tb), V(ta, h, tb), V(ta, h, -tb), V(-ta, h, -tb)];
      const q = { sub, j };
      if (!skip.includes('f')) this.quad(p[0], p[1], p[5], p[4], col, q);
      if (!skip.includes('r')) this.quad(p[1], p[2], p[6], p[5], col, q);
      if (!skip.includes('b')) this.quad(p[2], p[3], p[7], p[6], col, q);
      if (!skip.includes('l')) this.quad(p[3], p[0], p[4], p[7], col, q);
      if (!skip.includes('t')) this.quad(p[4], p[5], p[6], p[7], topCol, q);
      if (!skip.includes('d')) this.quad(p[3], p[2], p[1], p[0], col, q);
      if (occ) this.aabb(p, this.occ, {});
      if (solid || chao) this.aabb(p, this.solid, { chao });
    };
    if (ry || rx || rz) this.mat(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z), go);
    else this.mat(new THREE.Matrix4().makeTranslation(x, y, z), go);
    return this;
  }
  // prisma/cilindro em pé; axis 'x' ou 'z' deita
  cyl(x, y, z, r0, r1, h, n, col, o = {}) {
    const { axis = 'y', cap = true, j = .06, occ = false, solid = false, topCol = col, rot = 0, rx = 0, rz = 0, ry = 0 } = o;
    const e = axis === 'x' ? new THREE.Euler(0, ry, -Math.PI / 2, 'YXZ') : axis === 'z' ? new THREE.Euler(Math.PI / 2, ry, 0, 'YXZ') : new THREE.Euler(rx, ry, rz, 'YXZ');
    this.mat(new THREE.Matrix4().makeRotationFromEuler(e).setPosition(x, y, z), () => {
      const A = [], B = [];
      for (let i = 0; i < n; i++) { const t = rot + i / n * Math.PI * 2; A.push(V(Math.sin(t) * r0, 0, Math.cos(t) * r0)); B.push(V(Math.sin(t) * r1, h, Math.cos(t) * r1)); }
      for (let i = 0; i < n; i++) { const k = (i + 1) % n; if (r1 > 1e-4) this.quad(A[i], A[k], B[k], B[i], col, { sub: 0, j }); else this.tri(A[i], A[k], B[i], col, j); }
      if (cap) for (let i = 1; i < n - 1; i++) { if (r1 > 1e-4) this.tri(B[0], B[i], B[i + 1], topCol, j * .3); this.tri(A[0], A[i + 1], A[i], col, j * .3); }
      if (occ) this.aabb([V(-r0 * .8, 0, -r0 * .8), V(r0 * .8, h, r0 * .8)], this.occ, {});
    });
    if (solid) { const c = V(x, y, z).applyMatrix4(this.m); this.circ.push({ x: c.x, z: c.z, r: Math.max(r0, r1), y0: c.y, y1: c.y + h }); }
    return this;
  }
  // bolha facetada (folhagem, pedras, frutas)
  blob(x, y, z, rx, ry, rz, col, o = {}) {
    const { det = 1, irr = .18, j = .09, col2 = null, occ = false } = o;
    const g = new THREE.IcosahedronGeometry(1, det), a = g.attributes.position, map = new Map(), v = [];
    for (let i = 0; i < a.count; i++) { const k = [a.getX(i), a.getY(i), a.getZ(i)].map((t) => t.toFixed(3)).join(); if (!map.has(k)) map.set(k, 1 + (this.r() - .5) * 2 * irr); const f = map.get(k); v.push(V(x + a.getX(i) * rx * f, y + a.getY(i) * ry * f, z + a.getZ(i) * rz * f)); }
    const c1 = cor(col), c2 = cor(col2 ?? col);
    for (let i = 0; i < v.length; i += 3) { const t = clamp(((v[i].y + v[i + 1].y + v[i + 2].y) / 3 - y) / ry * .5 + .5); this.tri(v[i], v[i + 1], v[i + 2], c1.map((q, n) => mix(c2[n], q, t)), j); }
    if (occ) this.aabb([V(x - rx * .7, y - ry * .7, z - rz * .7), V(x + rx * .7, y + ry * .7, z + rz * .7)], this.occ, {});
    return this;
  }
  // tubo por uma sequência de pontos
  tubo(pts, r, col, n = 5) {
    const P = pts.map((p) => V(...p)); const an = [];
    P.forEach((p, i) => { const t = (P[i + 1] || p).clone().sub(P[i - 1] || p).normalize(), u = Math.abs(t.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), s = t.clone().cross(u).normalize(), w = s.clone().cross(t).normalize(); an.push(Array.from({ length: n }, (_, k) => { const a = k / n * 6.2832; return p.clone().addScaledVector(s, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r); })); });
    for (let i = 0; i < an.length - 1; i++) for (let k = 0; k < n; k++) { const l = (k + 1) % n; this.quad(an[i][k], an[i][l], an[i + 1][l], an[i + 1][k], col, { sub: 0 }); }
    return this;
  }
  // terreno: malha quadriculada com cor/altura por função
  terreno(x0, z0, x1, z1, cel, corF, altF = () => 0, j = .05) {
    const nx = Math.ceil((x1 - x0) / cel), nz = Math.ceil((z1 - z0) / cel), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz;
    const jit = (i, l) => (i === 0 || l === 0 || i === nx || l === nz) ? [0, 0] : [((Math.sin(i * 127.1 + l * 311.7) * 43758.5) % 1) * .28 * sx, ((Math.sin(i * 269.5 + l * 183.3) * 43758.5) % 1) * .28 * sz];
    const P = (i, l) => { const q = jit(i, l), x = x0 + i * sx + q[0], z = z0 + l * sz + q[1]; return V(x, altF(x, z), z); };
    for (let i = 0; i < nx; i++) for (let l = 0; l < nz; l++) {
      const a = P(i, l + 1), b = P(i + 1, l + 1), c = P(i + 1, l), d = P(i, l), T = (p, q, r) => this.tri(p, q, r, corF((p.x + q.x + r.x) / 3, (p.z + q.z + r.z) / 3), j);
      if ((i + l) & 1) { T(a, b, c); T(a, c, d); } else { T(a, b, d); T(b, c, d); }
    }
    return this;
  }
  // janela para o bake: centro, metades dos eixos e normal para DENTRO
  luzJanela(c, u, v, n, forca = 1, col = 0xffffff) { const q = (a) => V(...a).transformDirection(this.m), k = cor(col); this.win.push({ c: V(...c).applyMatrix4(this.m), u: q(u).multiplyScalar(V(...u).length()), v: q(v).multiplyScalar(V(...v).length()), n: q(n), k: k.map((t) => t * forca) }); return this; }
  lampada(x, y, z, forca, col, alcance = 7) { this.lamps.push({ p: V(x, y, z).applyMatrix4(this.m), k: cor(col).map((t) => t * forca), a: alcance }); return this; }

  geo(baker) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const N = this.p.length / 3, ao = new Float32Array(N).fill(1), bk = new Float32Array(N * 3);
    if (baker) { const o = new Baker(baker).run(this.p, this.n); ao.set(o.ao); bk.set(o.bk); }
    g.setAttribute('ao', new THREE.BufferAttribute(ao, 1)); g.setAttribute('bk', new THREE.BufferAttribute(bk, 3));
    return g;
  }
  mesh(baker, mat = matCena) { const m = new THREE.Mesh(this.geo(baker), mat); m.castShadow = m.receiveShadow = true; return m; }
}

// ---------- bake ----------
const DIRS = (() => { const o = []; const n = 22; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; o.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return o; })();
// distância até a caixa ao longo do raio (−1 = não bate); sem listas temporárias, porque roda milhões de vezes na montagem da cidade
function hit(b, ox, oy, oz, dx, dy, dz, tm) {
  let t0 = 1e-3, t1 = tm, a, c, q; const mn = b.mn, mx = b.mx;
  if (dx < 1e-7 && dx > -1e-7) { if (ox < mn[0] || ox > mx[0]) return -1; }
  else { a = (mn[0] - ox) / dx; c = (mx[0] - ox) / dx; if (a > c) { q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 >= t1) return -1; }
  if (dy < 1e-7 && dy > -1e-7) { if (oy < mn[1] || oy > mx[1]) return -1; }
  else { a = (mn[1] - oy) / dy; c = (mx[1] - oy) / dy; if (a > c) { q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 >= t1) return -1; }
  if (dz < 1e-7 && dz > -1e-7) { if (oz < mn[2] || oz > mx[2]) return -1; }
  else { a = (mn[2] - oz) / dz; c = (mx[2] - oz) / dz; if (a > c) { q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 >= t1) return -1; }
  return t0;
}
export class Baker {
  constructor({ occ = [], win = [], lamps = [], raio = 1.6, piso = .25, alcance = 7.5 }) { Object.assign(this, { occ, win, lamps, raio, piso, alcance }); this.cells = new Map(); }
  near(x, y, z) {
    const k = `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`; let c = this.cells.get(k); if (c) return c;
    const cx = Math.floor(x) + .5, cy = Math.floor(y) + .5, cz = Math.floor(z) + .5, R1 = this.raio + .9;
    const d = (b) => { const dx = Math.max(b.mn[0] - cx, 0, cx - b.mx[0]), dy = Math.max(b.mn[1] - cy, 0, cy - b.mx[1]), dz = Math.max(b.mn[2] - cz, 0, cz - b.mx[2]); return Math.hypot(dx, dy, dz); };
    c = { ao: this.occ.filter((b) => d(b) < R1), win: this.win.filter((w) => w.c.distanceTo(V(cx, cy, cz)) < this.alcance + 1), lamp: this.lamps.filter((l) => l.p.distanceTo(V(cx, cy, cz)) < l.a + 1) };
    c.far = c.win.length || c.lamp.length ? this.occ.filter((b) => d(b) < this.alcance && (b.mx[0] - b.mn[0]) * (b.mx[1] - b.mn[1]) + (b.mx[1] - b.mn[1]) * (b.mx[2] - b.mn[2]) + (b.mx[0] - b.mn[0]) * (b.mx[2] - b.mn[2]) > .12) : [];
    this.cells.set(k, c); return c;
  }
  ponto(x, y, z, nx, ny, nz) {
    const c = this.near(x, y, z), ox = x + nx * .025, oy = y + ny * .025, oz = z + nz * .025;
    const R = this.raio, perto = c.ao.filter((b) => b.mn[0] < ox + R && b.mx[0] > ox - R && b.mn[1] < oy + R && b.mx[1] > oy - R && b.mn[2] < oz + R && b.mx[2] > oz - R);
    // base ortonormal em volta da normal
    const s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a, tx = 1 + s * nx * nx * a, ty = s * b, tz = -s * nx, ux = b, uy = s + ny * ny * a, uz = -ny;
    let occ = 0, wt = 0;
    for (const [dx, dy, dz] of DIRS) {
      const X = tx * dx + nx * dy + ux * dz, Y = ty * dx + ny * dy + uy * dz, Z = tz * dx + nz * dy + uz * dz; let t = this.raio;
      for (const q of perto) { const h = hit(q, ox, oy, oz, X, Y, Z, t); if (h >= 0) t = h; }
      wt += dy; occ += dy * (1 - t / this.raio);
    }
    const ao = mix(1, this.piso, Math.pow(clamp(occ / wt), .8)); const l = [0, 0, 0];
    const vis = (px, py, pz) => { const dx = px - ox, dy = py - oy, dz = pz - oz; for (const q of c.far) { const h = hit(q, ox, oy, oz, dx, dy, dz, .97); if (h >= 0) return 0; } return 1; };
    for (const w of c.win) for (const [su, sv] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6], [0, 0]]) {
      const px = w.c.x + w.u.x * su + w.v.x * sv, py = w.c.y + w.u.y * su + w.v.y * sv, pz = w.c.z + w.u.z * su + w.v.z * sv;
      const dx = px - ox, dy = py - oy, dz = pz - oz, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + 1e-5;
      const c1 = (dx * nx + dy * ny + dz * nz) / d, c2 = -(dx * w.n.x + dy * w.n.y + dz * w.n.z) / d; if (c1 <= 0 || c2 <= 0) continue;
      const area = 4 * w.u.length() * w.v.length(), e = area * c1 * c2 / (Math.PI * (d2 + area * .25)) / 5; if (e < .002 || !vis(px, py, pz)) continue;
      for (let i = 0; i < 3; i++) l[i] += w.k[i] * e;
    }
    for (const w of c.lamp) {
      const dx = w.p.x - ox, dy = w.p.y - oy, dz = w.p.z - oz, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + 1e-5, c1 = (dx * nx + dy * ny + dz * nz) / d * .85 + .15; if (c1 <= 0 || d > w.a) continue;
      const e = c1 / (1 + d2 * .6) * (1 - (d / w.a) ** 4); if (e < .004 || !vis(w.p.x, w.p.y, w.p.z)) continue;
      for (let i = 0; i < 3; i++) l[i] += w.k[i] * e;
    }
    return [ao, l];
  }
  run(p, n) {
    const N = p.length / 3, ao = new Float32Array(N), bk = new Float32Array(N * 3), cache = new Map();
    for (let i = 0; i < N; i++) {
      const a = i * 3, k = `${Math.round(p[a] * 100)},${Math.round(p[a + 1] * 100)},${Math.round(p[a + 2] * 100)},${Math.round(n[a] * 9)},${Math.round(n[a + 1] * 9)},${Math.round(n[a + 2] * 9)}`;
      let r = cache.get(k); if (!r) { r = this.ponto(p[a], p[a + 1], p[a + 2], n[a], n[a + 1], n[a + 2]); cache.set(k, r); }
      ao[i] = r[0]; bk[a] = r[1][0]; bk[a + 1] = r[1][1]; bk[a + 2] = r[1][2];
    }
    return { ao, bk };
  }
  // luz média num ponto do espaço (para personagens e objetos móveis)
  sonda(x, y, z) { let a = 0; const l = [0, 0, 0]; for (const n of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) { const r = this.ponto(x, y, z, ...n); a += r[0] / 5; for (let i = 0; i < 3; i++) l[i] += r[1][i] / 5; } return [a, l]; }
}

// textura desenhada em canvas (pôster, lousa, telas)
export function textura(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function placa(w, h, tex, { luz = false, transp = false } = {}) { const M = luz ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial; const mt = new M({ map: tex, transparent: transp, ...(transp ? { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 } : {}) }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), luz ? mt : patch(mt, { baked: false })); m.receiveShadow = !luz; m.userData.placa = !luz; return m; }
