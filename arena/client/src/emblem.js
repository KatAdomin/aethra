// Emblema de cada grau da Ranqueada: um escudo com o número, mais trabalhado a cada grau.
import { RANKS, nextRank, progressOf, rankOf } from '../../shared/rank.js';

const LOOK = { 5: ['#a9785a', '#5a3a2c', '#f3d9bd'], 4: ['#b9c6dc', '#4e5b78', '#ffffff'], 3: ['#ffcf5a', '#8a4d12', '#fff6d8'] };
const WINGS = { 5: '', 4: '<path d="M10 20 1 14l3 17 8 7zM54 20l9-6-3 17-8 7z" fill="A"/>', 3: '<path d="M10 16 0 6l2 15 5 3-6 1 5 14 8 6zM54 16 64 6l-2 15-5 3 6 1-5 14-8 6z" fill="A"/><path d="m32-2 4 7-4 6-4-6z" fill="C"/>' };
/** n: número do grau. */
export function emblem(n) {
  const [a, b, c] = LOOK[n] || LOOK[5], paint = s => s.replaceAll('"A"', `"${a}"`).replaceAll('"C"', `"${c}"`);
  return `<svg class="emblem" viewBox="0 0 64 64" role="img" aria-label="Grau ${n}">${paint(WINGS[n] ?? WINGS[3])}<path d="M32 5 54 14v18q0 18-22 28Q10 50 10 32V14z" fill="${a}"/><path d="M32 11 49 18v14q0 14-17 22-17-8-17-22V18z" fill="${b}"/><text x="32" y="44" text-anchor="middle" font-family="Barlow C, Arial Narrow, sans-serif" font-weight="700" font-style="italic" font-size="32" fill="${c}">${n}</text></svg>`;
}
/** Grau, Elo e quanto falta para o próximo. */
export function rankCard(elo) {
  const r = rankOf(elo), n = nextRank(elo); return `<div class="rankcard">${emblem(r.n)}<div><b>${r.name}</b><span>${elo} de Elo</span><u class="meter" style="--k:${progressOf(elo)}"></u><small>${n ? `Faltam ${n.at - elo} para o ${n.name}` : 'O maior grau por enquanto'}</small></div></div>`;
}
/** "Grau 5 perde 5, Grau 4 perde 7…" para os textos. */
export const losses = () => RANKS.map(r => `${r.name}, ${r.loss}`).join('; ');
