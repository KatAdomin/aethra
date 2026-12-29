// Quem foi o melhor da partida. Conta tudo o que ajuda a equipe, não só os abates: quem cura e quem segura o objetivo também leva.
/** Quanto vale cada coisa. A cura vale mais que o dano porque aparece bem menos: assim cada função leva o seu quinhão (medido em partidas de bots). */
export const WEIGHT = { kills: 130, assists: 80, damage: 1, healing: 2.8, objective: 30, deaths: -80 };
/** Quem fica na linha de frente apanha no lugar dos outros, e isso não aparece no placar. */
const FRONT = 1.12;
export const mvpScore = s => Object.entries(WEIGHT).reduce((n, [k, w]) => n + (s[k] || 0) * w, 0);
/** O melhor da equipe que venceu; no empate, o melhor de todos. null quando ninguém fez nada. */
export function pickMvp(players, winner) {
  let best = null, top = 0; for (const p of players) { if (winner >= 0 && p.team !== winner) continue; const n = mvpScore(p.stats) * (p.def?.role === 'vanguard' ? FRONT : 1); if (n > top) { top = n; best = p; } } return best;
}
const NAME = { kills: ['abate', 'abates'], assists: ['assistência', 'assistências'], damage: ['de dano', 'de dano'], healing: ['de cura', 'de cura'], objective: ['s no objetivo', 's no objetivo'] };
/** O que mais pesou na escolha, do maior para o menor: [[valor, nome]]. */
export const highlights = (s, n = 3) => Object.keys(NAME).filter(k => s[k] > 0).sort((a, b) => s[b] * WEIGHT[b] - s[a] * WEIGHT[a]).slice(0, n).map(k => [s[k], NAME[k][s[k] === 1 ? 0 : 1]]);
