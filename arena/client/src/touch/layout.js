// Posição, tamanho e transparência dos controles de toque. Sem DOM, para dar para testar no Node; quem aplica é place().
// Cada controle guarda a distância do centro até a borda mais próxima, em pontos: assim serve em telas de tamanhos diferentes.
const at = (h, x, v, y) => ({ h, x, v, y, s: 1, o: 1 });
export const CONTROLS = {
  stick: { label: 'Direcional', sel: '#stick', size: 116 }, fire: { label: 'Ataque básico', sel: '.fire', size: 88 }, jump: { label: 'Pular', sel: '.jump', size: 58 },
  a1: { label: 'Habilidade 1', sel: '.t0', size: 58 }, a2: { label: 'Habilidade 2', sel: '.t1', size: 58 }, a3: { label: 'Habilidade 3', sel: '.t2', size: 58 }, a4: { label: 'Suprema', sel: '.t3', size: 68 }, reload: { label: 'Recarregar', sel: '.rel', size: 48 },
  menu: { label: 'Pausa', sel: '#tmenu', size: 46 }, score: { label: 'Placar', sel: '#ttab', size: 46 }, gesture: { label: 'Gesto', sel: '#tgest', size: 46 },
};
export const CONTROL_IDS = Object.keys(CONTROLS), SETS = 3, SIZE = [0.6, 1.8], FADE = [0.15, 1];
const TOP = { menu: at('l', 35, 't', 33), score: at('l', 87, 't', 33), gesture: at('l', 139, 't', 33) };
/** Padrão com a tela deitada e em pé. */
export const DEFAULTS = {
  land: { stick: at('l', 110, 'b', 110), fire: at('r', 136, 'b', 110), jump: at('r', 47, 'b', 65), a1: at('r', 47, 'b', 137), a2: at('r', 75, 'b', 205), a3: at('r', 147, 'b', 205), a4: at('r', 224, 'b', 174), reload: at('r', 222, 'b', 94), ...TOP },
  port: { stick: at('l', 84, 'b', 150), fire: at('r', 118, 'b', 128), jump: at('r', 40, 'b', 84), a1: at('r', 40, 'b', 152), a2: at('r', 46, 'b', 220), a3: at('r', 114, 'b', 214), a4: at('r', 182, 'b', 236), reload: at('r', 40, 'b', 284), ...TOP },
};
export const orient = (w, h) => h > w ? 'port' : 'land';
const num = (v, lo, hi, d) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
/** Conserta o que veio do armazenamento: { use, sets: [{ land: { controle: posição }, port }] }. Só o que foi mudado fica guardado. */
export function fixTouch(t) {
  const sets = Array.from({ length: SETS }, (_, i) => { const out = { land: {}, port: {} }; for (const o of ['land', 'port']) for (const id of CONTROL_IDS) { const p = t?.sets?.[i]?.[o]?.[id], d = DEFAULTS[o][id]; if (!p) continue; out[o][id] = { h: p.h === 'l' || p.h === 'r' ? p.h : d.h, x: num(p.x, 0, 4000, d.x), v: p.v === 't' || p.v === 'b' ? p.v : d.v, y: num(p.y, 0, 4000, d.y), s: num(p.s, ...SIZE, 1), o: num(p.o, ...FADE, 1) }; } return out; });
  return { use: Number.isInteger(t?.use) && t.use >= 0 && t.use < SETS ? t.use : 0, sets };
}
export const spot = (set, o, id) => set?.[o]?.[id] || DEFAULTS[o][id];
/** Centro na tela, sempre inteiro dentro da área útil. box: { w, h, l, r, t, b } com as margens do aparelho. */
export function center(p, id, { w, h, l = 0, r = 0, t = 0, b = 0 }) {
  const k = CONTROLS[id].size * p.s / 2, fit = (v, lo, hi) => Math.max(lo, Math.min(hi, v)); return { x: fit(p.h === 'l' ? l + p.x : w - r - p.x, l + k, w - r - k), y: fit(p.v === 't' ? t + p.y : h - b - p.y, t + k, h - b - k) };
}
/** Caminho de volta: de um ponto da tela para a distância até a borda mais próxima. */
export function anchor(x, y, { w, h, l = 0, r = 0, t = 0, b = 0 }) { const left = x - l < w - r - x, top = y - t < h - b - y; return { h: left ? 'l' : 'r', x: Math.round(left ? x - l : w - r - x), v: top ? 't' : 'b', y: Math.round(top ? y - t : h - b - y) }; }
/** Margens do aparelho (entalhe e barra inferior), lidas do CSS. */
export function area(root) { const s = getComputedStyle(root), q = k => parseFloat(s[k]) || 0; return { w: innerWidth, h: innerHeight, t: q('paddingTop'), r: q('paddingRight'), b: q('paddingBottom'), l: q('paddingLeft') }; }
/** Coloca os controles na tela. Com o direcional na metade direita, os lados de andar e mirar trocam. */
export function place(root, set) {
  const box = area(root), o = orient(box.w, box.h); for (const id of CONTROL_IDS) { const n = root.querySelector(CONTROLS[id].sel), p = spot(set, o, id), c = center(p, id, box); n.style.left = c.x + 'px'; n.style.top = c.y + 'px'; n.style.scale = p.s; n.style.setProperty('--o', p.o); if (id === 'stick') { root.classList.toggle('swap', c.x > box.w / 2); root.home = { ...c, s: p.s }; } } return o;
}
