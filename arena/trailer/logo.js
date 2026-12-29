// O nome, letra por letra, desenhado como corte de lâmina. Cada peça é um polígono numa caixa de altura 100.
export const GLYPH = {
  K: { w: 70, p: [[[4, 0], [25, -7], [22, 100], [8, 106]], [[24, 55], [66, -8], [74, 6], [30, 66]], [[31, 45], [46, 36], [88, 116], [54, 101]]] },
  A: { w: 74, p: [[[38, -12], [47, 14], [13, 106], [-8, 100]], [[38, -12], [54, -6], [82, 100], [58, 108]], [[2, 70], [66, 60], [70, 70], [20, 78]]] },
  I: { w: 30, p: [[[5, -4], [27, -10], [23, 98], [8, 108]]] },
  S: { w: 66, p: [[[66, -6], [60, 14], [26, 17], [4, 34], [6, 12], [22, 0]], [[4, 28], [22, 22], [66, 62], [62, 82], [44, 72]], [[66, 58], [64, 84], [44, 101], [-6, 108], [4, 86], [40, 82]]] },
  E: { w: 62, p: [[[4, -4], [24, -2], [21, 104], [6, 102]], [[10, -4], [68, -10], [58, 11], [12, 15]], [[12, 44], [54, 38], [46, 56], [12, 60]], [[8, 85], [50, 86], [68, 78], [60, 105], [8, 104]]] },
  N: { w: 74, p: [[[4, -2], [22, -8], [20, 100], [6, 108]], [[4, -2], [24, -10], [76, 96], [70, 118], [60, 104]], [[58, 0], [78, -14], [75, 100], [70, 118], [60, 92]]] },
};
export function glyph(x, g, ox, oy, s) { x.beginPath(); for (const p of GLYPH[g].p) { p.forEach(([a, b], i) => i ? x.lineTo(ox + a * s, oy + b * s) : x.moveTo(ox + a * s, oy + b * s)); x.closePath(); } }
export const WORD = [...'KAISEN'], GAP = 13;
export const widths = s => { let o = 0; return WORD.map(c => { const q = o; o += (GLYPH[c].w + GAP) * s; return q; }).concat(o); };
/** Um dos dois talhos do X: 0 desce para a direita, 1 para a esquerda. Entra largo e sai em ponta. k: quanto já foi cortado. */
export function talho(x, i, cx, cy, h, k = 1) { const L = h * (i ? 1.72 : 1.5), a = i ? Math.PI - 0.92 : 0.9, W = h * (i ? 0.3 : 0.32), m = i ? -1 : 1, c = Math.cos(a), s = Math.sin(a), e = -0.5 + k, P = (u, v) => { u = Math.min(u, e) * L; v *= W * m; return [cx + u * c - v * s, cy + u * s + v * c]; }; x.beginPath(); x.moveTo(...P(-0.5, -0.5)); x.lineTo(...P(-0.42, 0.52)); for (let j = 1; j <= 20; j++) { const t = j / 20; x.lineTo(...P(-0.42 + 0.92 * t, 0.52 * (1 - t) ** 0.8 - 0.1 * t)); } for (let j = 1; j <= 20; j++) { const t = 1 - j / 20; x.lineTo(...P(-0.5 + t, -0.5 + 0.4 * t ** 1.6)); } x.closePath(); }
