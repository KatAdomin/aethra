// Registro de partidas: o que fica guardado, como se soma e que recompensas saem daí. Igual no servidor e no navegador.
// No jogo hospedado só o servidor escreve aqui, a partir da partida que ele mesmo simulou; o navegador apenas recebe pronto.
import { CHARACTER_IDS } from './characters/index.js';
import { MODE_IDS } from './modes/index.js';
import { MAP_IDS } from './maps/index.js';
import { ITEMS, grant, owns } from './cosmetics.js';

/** Quem jogou menos que isto não entra no registro, e quantas partidas o histórico guarda. */
export const MIN_TIME = 30, LOG = 20;
/** n partidas terminadas; w l d vitórias, derrotas e empates; q saídas antes do fim; k x a eliminações, quedas e assistências;
 *  dmg heal obj dano, cura em aliados e segundos no objetivo; t segundos em jogo; heroes modes maps o mesmo, separado; log as últimas. */
export const emptyRecord = () => ({ n: 0, w: 0, l: 0, d: 0, q: 0, k: 0, x: 0, a: 0, dmg: 0, heal: 0, obj: 0, t: 0, heroes: {}, modes: {}, maps: {}, log: [] });

/** Soma uma partida (Match.report) e devolve se ela contou. */
export function record(rec, g, at = Date.now()) {
  if (!g || g.t < MIN_TIME) return false; const done = g.r !== 'q', row = (box, id, zero) => box[id] ??= { ...zero };
  if (done) { rec.n++; rec[g.r]++; } else rec.q++;
  for (const k of ['k', 'x', 'a', 'dmg', 'heal', 'obj', 't']) rec[k] += g[k];
  for (const [id, s] of Object.entries(g.use)) row(rec.heroes, id, { n: 0, w: 0, t: 0 }).t += s;
  if (done) for (const x of [row(rec.heroes, g.h, { n: 0, w: 0, t: 0 }), row(rec.modes, g.m, { n: 0, w: 0 }), row(rec.maps, g.p, { n: 0, w: 0 })]) { x.n++; if (g.r === 'w') x.w++; }
  const { use, ...line } = g; rec.log.unshift({ at, ...line }); rec.log.length = Math.min(rec.log.length, LOG); return true;
}

const having = (box, ids, k) => ids.filter(id => box[id]?.[k] > 0).length;
/** Contas que não são uma soma direta. */
const METERS = { heroes: r => having(r.heroes, CHARACTER_IDS, 'n'), maps: r => having(r.maps, MAP_IDS, 'n'), modes: r => having(r.modes, MODE_IDS, 'w') };
/** Quanto falta para uma recompensa: [feito, meta]. */
export const progress = (item, rec) => { const [k, need] = item.goal; return [Math.min(need, Math.floor(rec ? (METERS[k] ? METERS[k](rec) : rec[k]) : 0)), need]; };
/** Entrega as recompensas cuja meta já foi cumprida. Devolve os itens novos. */
export function reap(bag, rec, now) { const out = []; for (const i of ITEMS) if (i.goal && !owns(bag, i) && progress(i, rec)[0] >= i.goal[1] && grant(bag, i.id, now)) out.push(i.id); return out; }
/** Partes que não somem numa conta antiga ou gravada pela metade. */
export const fixRecord = r => Object.assign(emptyRecord(), r);
/** O registro sem o histórico, para andar junto com a conta. */
export const totals = ({ log, ...r }) => r;
