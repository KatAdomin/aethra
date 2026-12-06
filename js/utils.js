// utils.js — utilitários matemáticos, ruído procedural, eventos e helpers gerais.

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

// Diferença angular mínima (-PI..PI)
export function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
export function dampAngle(a, b, lambda, dt) {
  return a + angleDiff(a, b) * (1 - Math.exp(-lambda * dt));
}

// PRNG determinístico (mulberry32) — o mundo é sempre igual para o mesmo seed.
export function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ruído de valor 2D suave + fBm
export class Noise2D {
  constructor(seed = 1) {
    const rng = makeRng(seed);
    this.perm = new Uint8Array(512);
    this.vals = new Float32Array(256);
    const p = [];
    for (let i = 0; i < 256; i++) { p.push(i); this.vals[i] = rng() * 2 - 1; }
    for (let i = 255; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }
  hash(x, y) { return this.vals[this.perm[(this.perm[x & 255] + y) & 511]]; }
  noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = this.hash(xi, yi), b = this.hash(xi + 1, yi);
    const c = this.hash(xi, yi + 1), d = this.hash(xi + 1, yi + 1);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  fbm(x, y, oct = 4) {
    let s = 0, amp = 0.5, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { s += this.noise(x * f, y * f) * amp; norm += amp; amp *= 0.5; f *= 2.03; }
    return s / norm;
  }
  ridged(x, y, oct = 4) {
    let s = 0, amp = 0.5, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { const n = 1 - Math.abs(this.noise(x * f, y * f)); s += n * n * amp; norm += amp; amp *= 0.5; f *= 2.1; }
    return s / norm;
  }
}

// Barramento de eventos simples, desacopla os sistemas.
export class EventBus {
  constructor() { this.map = new Map(); }
  on(evt, fn) { if (!this.map.has(evt)) this.map.set(evt, []); this.map.get(evt).push(fn); return () => this.off(evt, fn); }
  off(evt, fn) { const l = this.map.get(evt); if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } }
  emit(evt, ...args) { const l = this.map.get(evt); if (l) for (const fn of [...l]) { try { fn(...args); } catch (e) { console.error('Evento', evt, e); } } }
}

// Distância de ponto a segmento (XZ)
export function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
export function distToPolyline(px, pz, pts) {
  let m = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < m) m = d;
  }
  return m;
}

export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let _uid = Date.now() % 100000;
export const uid = () => (++_uid).toString(36) + Math.floor(Math.random() * 1e4).toString(36);

export const isTouchDevice = () => ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

// Libera da placa de vídeo as geometrias de um objeto que saiu de cena (materiais são compartilhados e ficam).
// O three.js reenvia uma geometria compartilhada sozinho se ela for usada de novo, então isso é sempre seguro.
export function disposeGeometries(root) { root?.traverse?.((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
