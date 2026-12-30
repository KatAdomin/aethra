// Tela de carregamento: uma das artes, sorteada, com a barra embaixo. A primeira, da abertura, já vem em index.html, que
// aparece antes de qualquer módulo; aqui ficam as seguintes. Para somar uma arte: assets/loading/screenNN.webp, ARTS e o ponto dela em style.css (.art).
import { el, esc } from './dom.js';

export const ARTS = 4;
const url = n => new URL(`../assets/loading/screen0${n}.webp`, import.meta.url).href;
const TIPS = ['Cada vitória seguida vale 2 de honra a mais que a anterior.', 'A cada 5 vitórias, a Chamada deixa você lutar para libertar um personagem.', 'As cruzes verdes recuperam vida.', 'Seis segundos sem levar dano e a vida começa a voltar.', 'Dá para trocar de personagem dentro da base, sem esperar cair.', 'A suprema carrega mais rápido causando dano e curando aliados.', 'No treino dá para testar qualquer personagem, até os que você ainda não tem.', 'Caiu a conexão? Seu lugar na partida fica guardado por um minuto.'];
let last = globalThis.ARENA_ART || 1, shown = 0;
/** Sorteia uma arte diferente da última. */
const next = () => { let n = 1 + Math.floor(Math.random() * (ARTS - 1)); if (n >= last) n++; return last = n; };
/** Baixa as outras artes quando o lobby já está na tela, para não aparecerem pela metade. */
export function warm() { for (let n = 1; n <= ARTS; n++) if (n !== last) new Image().src = url(n); }

export const bar = '<div class="lbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i><u></u></i><b>0%</b></div>';
/** Avança a barra (0 a 1). Ela nunca volta. */
export function fill(node, k) { const b = node?.querySelector('.lbar'); if (!b) return; const v = Math.round(Math.max(+b.getAttribute('aria-valuenow'), Math.min(1, k) * 100)); b.setAttribute('aria-valuenow', v); b.style.setProperty('--k', v / 100); b.lastElementChild.textContent = v + '%'; }
/** Segundos a mais de propósito, com tudo já pronto: o jogo prepara os efeitos por trás e a conexão assenta antes de a pessoa entrar. */
export const HOLD = 3000;
/** Leva a barra de onde está até o fim em `ms`, ou mais se `work` ainda não terminou (até `limit`). say(texto) troca o título. gone(): a pessoa cancelou. */
export async function hold(node, work, { ms = HOLD, limit = 9000, gone = () => false } = {}) {
  const h = node?.querySelector('h2'), from = +(node?.querySelector('.lbar')?.getAttribute('aria-valuenow') || 0) / 100, t0 = performance.now(); let done = false;
  Promise.resolve().then(() => work(t => { if (h && !gone()) h.textContent = t; })).catch(() => {}).then(() => { done = true; });
  while (!gone()) { const t = performance.now() - t0, k = Math.min(1, t / ms); fill(node, from + (1 - from) * (done || k < 0.95 ? k : 0.95)); if (k === 1 && done || t > limit) break; await new Promise(r => setTimeout(r, 60)); } if (!gone()) fill(node, 1);
}
/** A arte que está na tela agora, para a tela de entrada continuar de onde a abertura parou. */
export const art = () => `<img class="art a${last}" src="${url(last)}" alt="">`;
/** Tela inteira. title: o que está acontecendo. */
export function screen(title) { const n = next(); return el(`<section class="screen loadart" role="status"><img class="art a${n}" src="${url(n)}" alt=""><div class="lbox"><h2>${esc(title)}</h2>${bar}<p>${esc(TIPS[shown++ % TIPS.length])}</p></div></section>`); }
