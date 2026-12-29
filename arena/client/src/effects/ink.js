// Tinta das skins: enquanto um tema está valendo, toda cor pedida pelos efeitos passa por ele. Só muda o desenho, nunca o jogo.
// Sem DOM e sem three.js, para dar para testar no Node.
let now = null;
/** Faz algo com a tinta de uma skin. Sem tema, sai na cor original do personagem. */
export function wear(ink, fn) { const was = now; now = ink || null; try { return fn(); } finally { now = was; } }
export const worn = () => now;
/** A cor que deve ser usada agora. Aceita '#rrggbb' e 0xrrggbb. */
export const paint = c => now && (typeof c === 'string' || typeof c === 'number') ? now.of(c) : c;

const num = c => typeof c === 'number' ? c : parseInt(c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), 16);
export function hsl(c) {
  const n = num(c), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, a = Math.max(r, g, b), i = Math.min(r, g, b), d = a - i, l = (a + i) / 2; if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = a === r ? (g - b) / d % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h / 6 + 1) % 1, s, l];
}
export function hex([h, s, l]) { const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return '#' + [0, 8, 4].map(n => Math.max(0, Math.min(255, f(n))).toString(16).padStart(2, '0')).join(''); }
const turn = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 1 - d); }, clamp = v => Math.max(0, Math.min(1, v));
/** Paleta de uma skin sobre a do personagem. Cada cor vira a que faz o mesmo papel no tema: principal, segunda ou de fundo. Claro continua claro e escuro continua escuro. */
export class Ink {
  constructor(colors, from) { this.colors = colors; this.memo = new Map(); this.pairs = ['main', 'alt', 'deep'].map(k => [hsl(from[k]), hsl(colors[k])]); this.light = hsl(colors.light || colors.main); }
  of(c) { let v = this.memo.get(c); if (v === undefined) this.memo.set(c, v = this.mix(hsl(c))); return v; }
  mix([h, s, l]) {
    const [, main] = this.pairs[0], deep = this.pairs[2][1];
    if (l > 0.9 || s < 0.12 && l > 0.5) return hex([this.light[0], this.light[1] * 0.75, clamp(Math.max(l, 0.88))]);
    if (l < 0.2) return hex([deep[0], Math.min(deep[1], 0.6), l]); if (s < 0.12) return hex([main[0], 0.12, l]);
    let best = this.pairs[0], D = 9; for (const p of this.pairs) { if (p[0][1] < 0.12) continue; const d = turn(h, p[0][0]) + Math.abs(l - p[0][2]) * 0.25; if (d < D) { D = d; best = p; } }
    const [from, to] = best; return hex([to[0], to[1], clamp(to[2] + (l - from[2]) * 0.6)]);
  }
}
