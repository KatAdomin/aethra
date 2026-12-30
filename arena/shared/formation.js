// Formação: a honra de cada personagem. Quem joga ganha honra para o personagem da partida, e a honra da conta (o Caminho) é a soma de todos.
// Igual no servidor e no navegador. No jogo hospedado só o servidor muda estes números.
import { CHARACTER_IDS, displayName } from './characters/index.js';
import { ITEMS, RARITIES, getItem, grant, owns, titleOf } from './cosmetics.js';

/** As cinco recompensas de cada personagem, da primeira à última. O texto diz o que é em qualquer um deles. */
export const STEPS = [
  { at: 200, kind: 'frame', name: 'Moldura', desc: 'Uma borda para a sua foto de perfil.' },
  { at: 400, kind: 'card', name: 'Perfil', desc: 'O fundo do seu perfil com a arte dele, e um título.' },
  { at: 600, kind: 'arrival', name: 'Surgimento', desc: 'Um jeito só dele de aparecer na partida.' },
  { at: 800, kind: 'finish', name: 'Eliminação', desc: 'Um jeito só dele de derrotar alguém.' },
  { at: 1000, kind: 'skin', name: 'Skin rara', desc: 'De graça.' },
];
export const TOP = STEPS.at(-1).at;
const key = id => id.slice(-2);
/** Skins raras do personagem, na ordem do catálogo. Quando entra uma nova em shared/cosmetics.js, quem já tem a honra recebe. */
export const raresOf = hero => ITEMS.filter(i => i.slot === 'skin' && i.character === hero && i.rarity === 'rare' && i.by === 'gems');
/** Os itens que uma recompensa entrega. skin: a primeira rara que falta; vazio se o personagem ainda não tem nenhuma ou se todas já são da conta. */
export function giftsOf(hero, at, bag) {
  const s = STEPS.find(x => x.at === at); if (!s) return []; if (s.kind === 'skin') { const L = raresOf(hero), i = L.find(x => !owns(bag, x)); return i ? [i] : bag ? [] : L.slice(0, 1); }
  return [getItem(`${s.kind}.m${key(hero)}`), ...s.kind === 'card' ? [getItem(`title.m${key(hero)}`)] : []];
}

/** Um personagem dentro da honra da conta: now honra atual; top a maior já alcançada (é ela que abre as recompensas); got as já recebidas. */
const EMPTY = Object.freeze({ now: 0, top: 0, got: Object.freeze([]) });
export const formOf = (h, hero) => h?.by && Object.hasOwn(h.by, hero) ? h.by[hero] : EMPTY;
/** Quantas das cinco recompensas já abriram: é o nível mostrado no personagem. */
export const gradeOf = f => STEPS.filter(s => f.top >= s.at).length;
export const total = h => Object.values(h.by).reduce((n, f) => n + f.now, h.old || 0);
/** Completa e limpa o que veio gravado. */
export function fixForms(by) {
  const o = {}, int = v => Number.isSafeInteger(v) && v > 0 ? v : 0; for (const id of CHARACTER_IDS) if (by && typeof by === 'object' && Object.hasOwn(by, id) && by[id]) { const f = by[id], now = int(f.now), top = Math.max(now, int(f.top)); if (top) o[id] = { now, top, got: STEPS.map(s => s.at).filter(a => Array.isArray(f.got) && f.got.includes(a)) }; } return o;
}
/** Honra de antes da Formação: vai para os personagens com que a conta venceu, na proporção das vitórias. O que não der para dividir fica em `old` e continua na soma. */
export function shareOut(h, rec) {
  if (h.shared) return; h.shared = 1; const L = Object.entries(rec?.heroes || {}).filter(([id, r]) => CHARACTER_IDS.includes(id) && r.w > 0).sort((a, b) => b[1].w - a[1].w), all = L.reduce((n, [, r]) => n + r.w, 0); let left = h.now - total(h) + (h.old || 0); h.old = Math.max(0, left);
  if (!all || h.old <= 0) return; const pot = h.old; for (const [id, r] of L) { const n = Math.floor(pot * r.w / all); if (n) { const f = h.by[id] ??= { now: 0, top: 0, got: [] }; f.now += n; f.top = Math.max(f.top, f.now); h.old -= n; } } if (h.old && L[0]) { const f = h.by[L[0][0]] ??= { now: 0, top: 0, got: [] }; f.now += h.old; f.top = Math.max(f.top, f.now); h.old = 0; }
}
/** Soma (ou tira) honra de um personagem. Ninguém fica abaixo de zero. Devolve o quanto mudou, com o que abriu agora. */
export function earn(h, hero, n) {
  const f = h.by[hero] ??= { now: 0, top: 0, got: [] }, was = f.now, before = f.top; f.now = Math.max(0, f.now + n); f.top = Math.max(f.top, f.now); if (!f.top) delete h.by[hero]; h.now = total(h); h.top = Math.max(h.top, h.now);
  const open = STEPS.filter(s => before < s.at && f.top >= s.at).map(s => s.at); return { d: f.now - was, now: f.now, ...open.length && { open } };
}

/** 'got' recebida, 'ready' pronta, 'soon' alcançada mas a skin rara ainda não existe, 'far' ainda não alcançada. */
export function stepState(h, hero, at) { const f = formOf(h, hero); return f.got.includes(at) ? 'got' : f.top < at ? 'far' : at === TOP && !raresOf(hero).length ? 'soon' : 'ready'; }
export const readyOf = (h, hero) => STEPS.filter(s => stepState(h, hero, s.at) === 'ready').length;
/** Quantas recompensas da Formação esperam na conta inteira. */
export const readyAll = h => Object.keys(h.by).reduce((n, id) => n + readyOf(h, id), 0);
/** Recebe uma recompensa. a: a conta, { items, honor }. Quem já comprou a skin rara recebe o preço dela em diamantes. Devolve o motivo quando não dá, ou ''. */
export function collectForm(a, hero, at, now = Date.now()) {
  if (!CHARACTER_IDS.includes(hero) || !STEPS.some(s => s.at === at)) return 'Essa recompensa não existe.'; const st = stepState(a.honor, hero, at);
  if (st === 'got') return 'Você já recebeu essa recompensa.'; if (st === 'far') return `Essa recompensa abre com ${at} de honra com ${displayName(hero)}.`; if (st === 'soon') return `A skin rara de ${displayName(hero)} ainda está sendo feita. Ela fica guardada para você.`;
  const L = giftsOf(hero, at, a); if (L.length) for (const i of L) grant(a, i.id, now); else a.honor.gems += RARITIES.rare.price; a.honor.by[hero].got.push(at); return '';
}
/** O que dizer quando a recompensa chega. */
export const giftText = (hero, at, bag) => { const L = giftsOf(hero, at, bag); return L.length ? L.map(titleOf).join(' e ') : `${RARITIES.rare.price} diamantes`; };
