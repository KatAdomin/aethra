// ROTA — por onde alguém consegue andar num mundo: grade de meio metro, menor caminho (A*) e o que tapa a visão.
import { clamp } from './kit.js';
const P = .5;
export class Rota {
  // r = raio de quem anda. Portõezinhos (s.portao) contam como passagem
  constructor(w, [x0, z0, x1, z1], r = .3) {
    this.x0 = x0; this.z0 = z0; const W = this.W = Math.ceil((x1 - x0) / P), H = this.H = Math.ceil((z1 - z0) / P), g = this.g = new Uint8Array(W * H), marca = (a, b, c, d, f) => { for (let j = Math.max(0, Math.floor((b - z0) / P)); j <= Math.min(H - 1, Math.floor((d - z0) / P)); j++) for (let i = Math.max(0, Math.floor((a - x0) / P)); i <= Math.min(W - 1, Math.floor((c - x0) / P)); i++) { const x = x0 + (i + .5) * P, z = z0 + (j + .5) * P; if (f(x, z)) g[j * W + i] = 1; } };
    for (const s of w.solidos) { if (s.portao || s.chao || s.mx[1] < .4 || s.mn[1] > 1.6) continue; marca(s.mn[0] - r, s.mn[2] - r, s.mx[0] + r, s.mx[2] + r, (x, z) => Math.hypot(x - clamp(x, s.mn[0], s.mx[0]), z - clamp(z, s.mn[2], s.mx[2])) < r); }
    for (const c of w.circulos) if (c.y1 > .4 && !c.off) marca(c.x - c.r - r, c.z - c.r - r, c.x + c.r + r, c.z + c.r + r, (x, z) => Math.hypot(x - c.x, z - c.z) < c.r + r);
  }
  cel(x, z) { const i = Math.floor((x - this.x0) / P), j = Math.floor((z - this.z0) / P); return i < 0 || j < 0 || i >= this.W || j >= this.H ? -1 : j * this.W + i; }
  livre(x, z) { const c = this.cel(x, z); return c >= 0 && !this.g[c]; }
  pt(c) { return [this.x0 + (c % this.W + .5) * P, this.z0 + (Math.floor(c / this.W) + .5) * P]; }
  // célula livre mais próxima de um ponto
  perto(x, z, R = 9) { const c = this.cel(x, z); if (c >= 0 && !this.g[c]) return c; let m = -1, b = 1e9; const n = Math.ceil(R / P), i0 = Math.floor((x - this.x0) / P), j0 = Math.floor((z - this.z0) / P); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = i0 + i, e = j0 + j; if (a < 0 || e < 0 || a >= this.W || e >= this.H || this.g[e * this.W + a]) continue; const d = i * i + j * j; if (d < b) { b = d; m = e * this.W + a; } } return m; }
  reto(ax, az, bx, bz) { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / .2); for (let i = 0; i <= n; i++) if (!this.livre(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }
  // lista de pontos [x, z] de a até b, já sem as curvas desnecessárias. null = não tem como
  acha(ax, az, bx, bz) {
    const W = this.W, H = this.H, s = this.perto(ax, az), t = this.perto(bx, bz); if (s < 0 || t < 0) return null; if (s === t) return [[bx, bz]]; const N = W * H, G = this._G ||= new Float32Array(N), D = this._D ||= new Int32Array(N), V = this._V ||= new Uint32Array(N), v = this._v = (this._v || 0) + 1, heap = [], tx = t % W, tz = Math.floor(t / W), h = (c) => { const dx = Math.abs(c % W - tx), dz = Math.abs(Math.floor(c / W) - tz); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    const poe = (c, f) => { let i = heap.push([f, c]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, tira = () => { const r = heap[0], u = heap.pop(); if (heap.length) { heap[0] = u; let i = 0; for (; ;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k][0] < heap[m][0]) m = k; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r[1]; };
    G[s] = 0; V[s] = v; D[s] = -1; poe(s, h(s)); let ok = false; const feito = this._F ||= new Uint32Array(N); while (heap.length) { const c = tira(); if (c === t) { ok = true; break; } if (feito[c] === v) continue; feito[c] = v; const x = c % W, z = (c - x) / W; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const a = x + i, b = z + j; if (a < 0 || b < 0 || a >= W || b >= H) continue; const n = b * W + a; if (this.g[n] || (i && j && (this.g[z * W + a] || this.g[b * W + x]))) continue; const q = G[c] + (i && j ? 1.414 : 1); if (V[n] === v && q >= G[n]) continue; V[n] = v; G[n] = q; D[n] = c; poe(n, q + h(n)); } }
    if (!ok) return null; const C = []; for (let c = t; c >= 0; c = D[c]) C.push(this.pt(c)); C.reverse(); const R = [], fim = this.livre(bx, bz) ? [bx, bz] : C[C.length - 1]; let a = [ax, az], i = 0; if (!this.livre(ax, az)) { a = C[0]; R.push(a); } while (i < C.length - 1) { let k = Math.min(C.length - 1, i + 40); while (k > i + 1 && !this.reto(a[0], a[1], C[k][0], C[k][1])) k--; R.push(k === C.length - 1 ? fim : C[k]); a = C[k]; i = k; } return R.length ? R : [fim];
  }
}
// dá para ver de a até b? Cercas não tapam; paredes, casinhas, tratores e fardos sim (tudo com altura própria)
export function enxerga(w, ax, ay, az, bx, by, bz) {
  const O = [ax, ay, az], D = [bx - ax, by - ay, bz - az];
  for (const s of w.solidos) { if (s.off || s.vaza || s.chao || s.mx[1] < .5) continue; let t0 = 0, t1 = .985, k = true; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-6) { if (O[i] < s.mn[i] || O[i] > s.mx[i]) { k = false; break; } continue; } let p = (s.mn[i] - O[i]) / D[i], q = (s.mx[i] - O[i]) / D[i]; if (p > q) [p, q] = [q, p]; if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 >= t1) { k = false; break; } } if (k) return false; }
  const L2 = D[0] * D[0] + D[2] * D[2] || 1; for (const c of w.tapa || []) { const t = clamp(((c.x - ax) * D[0] + (c.z - az) * D[2]) / L2); if (t > .02 && t < .98 && Math.hypot(ax + D[0] * t - c.x, az + D[2] * t - c.z) < c.r && ay + D[1] * t < c.h) return false; }
  return true;
}
