// Ranqueada: graus, Elo e o sorteio de modo e mapa. Igual no servidor e no navegador; no jogo hospedado só o servidor muda o Elo.
import { MODE_IDS } from './modes/index.js';
import { FOR } from './maps/index.js';

/** Id da fila. Não é um modo: cada partida ranqueada sorteia um dos modos normais. */
export const RANKED = 'ranked';
/** Elo por vitória. A derrota depende do grau. */
export const WIN = 10;
/** Graus, do mais baixo ao mais alto. at: Elo para entrar nele. loss: quanto uma derrota tira de quem está nele. hero: personagem que só sai ao chegar aqui.
 *  Para criar o Grau 2 basta mais uma linha: a tela, as contas e os textos seguem esta lista. */
export const RANKS = [
  { n: 5, name: 'Grau 5', at: 0, loss: 5 },
  { n: 4, name: 'Grau 4', at: 150, loss: 7 },
  { n: 3, name: 'Grau 3', at: 300, loss: 8, hero: 'character41' },
];
/** now Elo atual; top o maior já alcançado; w, l e d vitórias, derrotas e empates. */
export const emptyElo = () => ({ now: 0, top: 0, w: 0, l: 0, d: 0 });
/** Conta de antes da Ranqueada, ou dado com defeito: completa e limpa. */
export function fixElo(e) { const o = emptyElo(); if (!e || typeof e !== 'object') return o; for (const k in o) if (Number.isSafeInteger(e[k]) && e[k] > 0) o[k] = e[k]; o.top = Math.max(o.top, o.now); return o; }
/** O grau que libera este personagem, ou undefined. */
export const rankFor = hero => RANKS.find(r => r.hero === hero);
export const rankOf = elo => RANKS.findLast(r => elo >= r.at) || RANKS[0];
/** O grau seguinte, ou null para quem já está no maior. */
export const nextRank = elo => RANKS[RANKS.indexOf(rankOf(elo)) + 1] || null;
/** Quanto uma derrota tira de quem tem este Elo. Nunca passa de zero. */
export const lossOf = elo => Math.min(elo, rankOf(elo).loss);
/** Quanto do grau atual já foi feito, de 0 a 1. */
export const progressOf = elo => { const r = rankOf(elo), n = nextRank(elo); return n ? (elo - r.at) / (n.at - r.at) : 1; };

/** Uma ranqueada acabou (Match.report). Muda `e` e devolve o que aconteceu. Sair no meio, já a partir do cara ou coroa, é derrota.
 *  Vitória de quem ficou parado o tempo todo não soma. */
export function settleElo(e, g) {
  if (!g) return null; const was = e.now, from = rankOf(was).n, active = g.dmg + g.heal + g.obj + g.k + g.a > 0;
  if (g.r === 'w') { e.w++; if (active) e.now += WIN; } else if (g.r === 'd') e.d++; else { e.l++; e.now -= lossOf(was); }
  e.top = Math.max(e.top, e.now); const n = rankOf(e.now).n; return { d: e.now - was, now: e.now, n, ...n === from ? {} : { from } };
}

/** Sorteia modo e mapa. rng: função de 0 a 1. last: o modo que acabou de sair, para não repetir em seguida. */
export function drawMatch(rng = Math.random, last = null) {
  const pick = L => L[Math.floor(rng() * L.length)], mode = pick(MODE_IDS.filter(id => id !== last)); return { mode, map: pick(FOR[mode]) };
}
