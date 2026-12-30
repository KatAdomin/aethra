// Passe de batalha: níveis, as duas trilhas de recompensas e o que cada partida soma. As regras rodam no servidor e no navegador.
// Enquanto shared/season.js estiver com open: false, nenhuma partida soma e nenhum pedido é aceito.
import { SEASON } from './season.js';
import { MIN_TIME } from './record.js';
import { getItem, grant, owns } from './cosmetics.js';
import { ALL_FREE, hasHero } from './honor.js';

/** Recompensas exclusivas de cada temporada, por nível: um item de shared/cosmetics.js ou o personagem do tema. O último nível da trilha livre é o grande prêmio. */
export const PRIZES = {
  t1: { free: { 10: 'title.season1', 30: 'icon.comet' }, plus: { 1: 'card.aurora', 15: 'frame.comet', 30: 'title.season1plus' } },
  curses: {
    free: { 1: 'character40', 8: 'icon.orb', 16: 'trail.eye', 22: 'title.eater', 30: 'skin.character40.monk' },
    plus: { 1: 'card.parade', 6: 'icon.spiral', 12: 'arrival.shadow', 18: 'frame.beads', 24: 'finish.devour', 28: 'gesture.swallow', 30: 'title.master' },
  },
};
/** Com todos os personagens liberados, o do tema já é de todos: no lugar dele o nível dá diamantes. */
const INSTEAD = 25;
const coins = n => ({ kind: 'coins', n }), gems = n => ({ kind: 'gems', n }), prize = id => id.includes('.') ? { kind: 'item', id } : ALL_FREE ? gems(INSTEAD) : { kind: 'hero', id }, P = PRIZES[SEASON.id];
/** Trilha livre: moedas, diamantes a cada 5 níveis. Trilha extra: mais moedas, mais diamantes e os itens dela. */
const free = n => P.free[n] ? prize(P.free[n]) : n % 5 === 0 ? gems(5) : n % 2 ? coins(200) : null;
const plus = n => P.plus[n] ? prize(P.plus[n]) : n % 5 === 0 ? gems(15) : coins(300);
export const LEVELS = Array.from({ length: SEASON.levels }, (_, i) => ({ n: i + 1, free: free(i + 1), plus: plus(i + 1) }));
export const TRACKS = ['free', 'plus'];

/** Nível em que o personagem do tema sai na trilha livre; 0 quando ele já está liberado. */
export const heroLevel = LEVELS.find(l => l.free?.kind === 'hero')?.n || 0;
/** id temporada; xp soma da temporada; plus tem a trilha extra; got recebidas, como 'free3' ou 'plus10'. */
export const emptyPass = (S = SEASON) => ({ id: S.id, xp: 0, plus: false, got: [] });
export function fixPass(p, S = SEASON) {
  const o = emptyPass(S); if (!p || typeof p !== 'object' || p.id !== S.id) return o; if (Number.isSafeInteger(p.xp) && p.xp > 0) o.xp = p.xp; o.plus = p.plus === true;
  if (Array.isArray(p.got)) o.got = LEVELS.flatMap(l => TRACKS.map(t => t + l.n)).filter(k => p.got.includes(k)); return o;
}
/** Com tudo liberado, o nível do personagem dava diamantes. Quem já tinha recebido fica também com o personagem, que agora sai ali. a: conta, com { honor, pass }. */
export function owed(a, now = Date.now()) { const id = heroLevel && LEVELS[heroLevel - 1].free.id; if (id && a.pass?.got.includes('free' + heroLevel) && !hasHero(a.honor, id)) a.honor.heroes[id] = now; }
export const levelOf = (p, S = SEASON) => Math.min(S.levels, Math.floor(p.xp / S.xp.level));
/** Quanto do próximo nível já foi feito, de 0 a 1. */
export const towards = (p, S = SEASON) => levelOf(p, S) >= S.levels ? 1 : p.xp % S.xp.level / S.xp.level;

/** Uma partida que vale honra acabou (Match.report). Devolve a experiência ganha, ou null se não contou. */
export function earnXp(p, g, S = SEASON) {
  if (!S.open || !g || g.t < MIN_TIME || g.r === 'q' || !(g.dmg + g.heal + g.obj + g.k + g.a > 0)) return null;
  const X = S.xp, was = levelOf(p, S), xp = X[g.r] + Math.min(X.bonus, g.k * X.kill + g.a * X.assist); p.xp += xp; const n = levelOf(p, S); return { xp, n, ...n > was ? { up: 1 } : {} };
}
/** 'got' recebida, 'ready' pronta, 'shut' alcançada mas da trilha extra, 'far' ainda não alcançada, '' sem recompensa. */
export const passState = (p, l, t, S = SEASON) => !l[t] ? '' : p.got.includes(t + l.n) ? 'got' : levelOf(p, S) < l.n ? 'far' : t === 'plus' && !p.plus ? 'shut' : 'ready';
/** a: conta, com { honor, pass, items }. Recebe uma recompensa. Devolve o motivo quando não dá, ou ''. */
export function collectPass(a, n, t, S = SEASON, now = Date.now()) {
  if (!S.open) return 'O passe de batalha ainda não abriu.'; const l = Number.isInteger(n) && LEVELS[n - 1]; if (!l || !TRACKS.includes(t) || !l[t]) return 'Essa recompensa não existe.';
  const st = passState(a.pass, l, t, S); if (st === 'got') return 'Você já recebeu essa recompensa.'; if (st === 'far') return `Essa recompensa abre no nível ${n}.`; if (st === 'shut') return 'Essa recompensa é da trilha extra.';
  const r = l[t]; if (r.kind === 'coins') a.honor.coins += r.n; else if (r.kind === 'gems') a.honor.gems += r.n; else if (r.kind === 'hero') { if (!hasHero(a.honor, r.id)) a.honor.heroes[r.id] = now; } else if (!owns(a, getItem(r.id))) grant(a, r.id, now); a.pass.got.push(t + n); return '';
}
/** Quantas recompensas dá para receber agora. */
export const waiting = (p, S = SEASON) => S.open ? LEVELS.reduce((n, l) => n + TRACKS.filter(t => passState(p, l, t, S) === 'ready').length, 0) : 0;
/** Abre a trilha extra com diamantes. */
export function openPlus(a, S = SEASON) {
  if (!S.open) return 'O passe de batalha ainda não abriu.'; if (a.pass.plus) return 'Você já tem a trilha extra.'; if (a.honor.gems < S.price) return `Faltam ${S.price - a.honor.gems} diamantes.`; a.honor.gems -= S.price; a.pass.plus = true; return '';
}
