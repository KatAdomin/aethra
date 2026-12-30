// Honra, moedas e personagens liberados: quanto cada partida vale, o Caminho da honra e o preço dos personagens.
// Igual no servidor e no navegador. No jogo hospedado só o servidor muda estes números; o navegador pede e mostra.
import { CHARACTER_IDS } from './characters/index.js';
import { MIN_TIME } from './record.js';
import { RANKS, rankFor } from './rank.js';
import { SEASON } from './season.js';
import { earn, fixForms, formOf, total } from './formation.js';

/** true: todos os personagens liberados para todo mundo, inclusive o do passe. Só não vale para os da Ranqueada (`hero`, em rank.js). Não mexe nas contas: voltando para false, cada uma fica com os que liberou de verdade. */
const FREE = false;
export const ALL_FREE = FREE || !!globalThis.ARENA_FREE;              // os testes ligam ARENA_FREE para conferir também o jogo com tudo liberado (tests/open.mjs)
/** Personagens que toda conta já tem. São quatro, um por lugar da equipe: assim sempre sobra um livre para quem está começando. */
export const STARTERS = ['character01', 'character02', 'character03', 'character04'];
/** Personagem do passe aberto: só sai de lá, a não ser com ALL_FREE. Quando a temporada fecha, ele entra na Loja e no Caminho, e quem já recebeu continua com ele. */
export const PASS_HERO = SEASON.open && !ALL_FREE ? SEASON.hero : null;
export const LOCKED = CHARACTER_IDS.filter(id => !STARTERS.includes(id) && id !== PASS_HERO && !rankFor(id));
/** win: vitória. streak: a mais por vitória seguida depois da primeira. loss: quanto desce em uma derrota ou ao sair antes do fim. */
export const HONOR = { win: 20, streak: 2, loss: 10 };
/** Moedas por partida. bonus é o máximo que eliminações, assistências e tempo no objetivo somam. */
export const COINS = { w: 100, d: 70, l: 40, kill: 4, assist: 2, objective: 0.2, bonus: 60 };
/** Preço de um personagem, em moedas. */
export const PRICE = 15000;
/** Chamada: a cada `wins` vitórias em partidas que valem honra, uma luta para libertar um personagem (shared/modes/call.js). */
export const CALL = { wins: 5 };
/** Caminho da honra: uma recompensa a cada `small` de honra; a cada `big`, a escolha de um personagem. Cresce sozinho quando entra personagem novo. */
export const ROAD = { small: 100, big: 500, coins: 300 };
const END = LOCKED.length * ROAD.big;
/** Diamantes, a moeda rara: `amount` a cada `every` de honra do Caminho. Também vêm do passe de batalha (shared/pass.js). */
export const GEMS = { every: 150, amount: 10 };
/** id: o que fica guardado em `got`. As de moedas e personagem usam o próprio número, como sempre foi; as de diamantes, 'g' e o número. */
export const STAGES = [
  ...Array.from({ length: END / ROAD.small }, (_, i) => { const at = (i + 1) * ROAD.small; return at % ROAD.big ? { id: at, at, kind: 'coins', coins: ROAD.coins } : { id: at, at, kind: 'hero' }; }),
  ...Array.from({ length: Math.floor(END / GEMS.every) }, (_, i) => { const at = (i + 1) * GEMS.every; return { id: 'g' + at, at, kind: 'gems', gems: GEMS.amount }; }),
].sort((a, b) => a.at - b.at);

/** now honra atual, a soma da honra de todos os personagens; by a de cada um (shared/formation.js); old a de antes da Formação que não deu para dividir; shared a divisão já foi feita; top a maior já alcançada (vale para o Caminho); run vitórias seguidas; best a maior sequência;
 *  paid quanto valia cada recompensa de diamantes quando as de `got` foram recebidas: se o valor sobe, a conta ganha a diferença.
 *  call vitórias guardadas para a Chamada; coins moedas; gems diamantes; got recompensas do Caminho já recebidas; heroes personagens liberados, com a data. */
export const emptyHonor = () => ({ now: 0, top: 0, run: 0, best: 0, call: 0, coins: 0, gems: 0, got: [], heroes: {}, by: {}, old: 0, shared: 1, paid: GEMS.amount });
/** Conta antiga, sem honra, ou dado com defeito: completa e limpa. */
export function fixHonor(h) {
  const o = emptyHonor(), int = v => Number.isSafeInteger(v) && v > 0 ? v : 0; if (!h || typeof h !== 'object') return o; o.by = fixForms(h.by); o.old = int(h.old); if (!h.shared) delete o.shared;
  for (const k of ['now', 'top', 'run', 'best', 'call', 'coins', 'gems']) o[k] = int(h[k]); if (o.shared) o.now = total(o); o.top = Math.max(o.top, o.now); o.best = Math.max(o.best, o.run);
  if (Array.isArray(h.got)) o.got = STAGES.map(s => s.id).filter(id => h.got.includes(id)); o.gems += Math.max(0, GEMS.amount - (int(h.paid) || 5)) * o.got.filter(id => String(id)[0] === 'g').length;
  for (const id of CHARACTER_IDS) if (!STARTERS.includes(id) && Object.hasOwn(h.heroes || {}, id)) o.heroes[id] = h.heroes[id]; return o;
}
export const hasHero = (h, id) => ALL_FREE && LOCKED.includes(id) || STARTERS.includes(id) || Object.hasOwn(h?.heroes || {}, id);
/** Entrega os personagens dos graus já alcançados. Vale o maior Elo da conta: cair de grau depois não tira. Devolve os que acabaram de sair. */
export function claimRank(h, elo, now = Date.now()) { const L = RANKS.filter(r => r.hero && elo.top >= r.at && !hasHero(h, r.hero)).map(r => r.hero); for (const id of L) h.heroes[id] = now; return L; }
/** Quanto vale a próxima vitória. */
export const nextWin = h => HONOR.win + HONOR.streak * h.run;

/** Uma partida que vale honra acabou (Match.report). A honra vai para o personagem mais usado nela (g.h), e a da conta é a soma. A sequência de vitórias é da conta: trocar de personagem não zera.
 *  Muda `h` e devolve o que aconteceu, ou null se ela foi curta demais para contar.
 *  Sair antes do fim conta como derrota e não dá moedas. Empate não mexe na honra nem na sequência. */
export function settle(h, g) {
  if (!g || g.t < MIN_TIME) return null; const was = h.now, broke = h.run, hero = CHARACTER_IDS.includes(g.h) ? g.h : null, active = g.dmg + g.heal + g.obj + g.k + g.a > 0; let coins = 0, form = null; const give = n => { if (hero) form = earn(h, hero, n); };
  if (g.r === 'w' && active) { give(nextWin(h)); h.run++; h.call++; h.best = Math.max(h.best, h.run); }
  else if (g.r === 'l' || g.r === 'q') { give(-HONOR.loss); h.run = 0; }
  if (g.r !== 'q' && active) coins = COINS[g.r] + Math.min(COINS.bonus, Math.round(g.k * COINS.kill + g.a * COINS.assist + g.obj * COINS.objective));   // parado o tempo todo não ganha nada
  h.coins += coins; return { r: g.r, honor: h.now - was, now: h.now, ...hero && { hero, form: form || { d: 0, now: formOf(h, hero).now } }, run: h.run, coins, ...g.r === 'w' && active ? { calls: h.call } : {}, ...active ? {} : { idle: 1 }, ...h.run ? {} : broke > 1 ? { broke } : {} };
}

/** 'got' recebida, 'ready' pronta para receber, 'far' ainda não alcançada. */
export const stageState = (h, s) => h.got.includes(s.id) ? 'got' : h.top >= s.at ? 'ready' : 'far';
/** Recompensas que dá para receber agora. A de personagem fica guardada se todos já estiverem liberados. */
export const ready = h => STAGES.filter(s => stageState(h, s) === 'ready' && (s.kind !== 'hero' || LOCKED.some(id => !hasHero(h, id))));
/** Recebe uma recompensa do Caminho, pelo id. hero: o escolhido, nas de personagem. Devolve o motivo quando não dá, ou ''. */
export function collect(h, id, hero, now = Date.now()) {
  const s = STAGES.find(x => x.id === id); if (!s) return 'Essa recompensa não existe.'; const st = stageState(h, s); if (st === 'got') return 'Você já recebeu essa recompensa.'; if (st === 'far') return `Essa recompensa abre com ${s.at} de honra.`;
  if (s.kind === 'hero') { if (!LOCKED.includes(hero)) return 'Escolha um personagem.'; if (hasHero(h, hero)) return 'Você já tem esse personagem.'; h.heroes[hero] = now; } else if (s.kind === 'gems') h.gems += s.gems; else h.coins += s.coins;
  h.got.push(id); return '';
}
/** Compra um personagem com moedas. */
export function buy(h, hero, now = Date.now()) {
  if (hero && hero === PASS_HERO) return 'Esse personagem é do passe de batalha.'; if (rankFor(hero)) return `Esse personagem só sai na Ranqueada, no ${rankFor(hero).name}.`; if (!LOCKED.includes(hero)) return 'Esse personagem não está à venda.'; if (hasHero(h, hero)) return 'Você já tem esse personagem.';
  if (h.coins < PRICE) return `Faltam ${(PRICE - h.coins).toLocaleString('pt-BR')} moedas.`; h.coins -= PRICE; h.heroes[hero] = now; return '';
}
/** Quem dá para libertar na Chamada: os bloqueados comuns. O personagem do passe e o prêmio da Ranqueada têm o próprio caminho. */
export const callable = h => LOCKED.filter(id => !hasHero(h, id));
export const callReady = h => h.call >= CALL.wins;
/** Por que esta conta não pode chamar este personagem agora, ou ''. */
export function whyCall(h, hero) {
  if (!LOCKED.includes(hero)) return 'Esse personagem não pode ser libertado na Chamada.'; if (hasHero(h, hero)) return 'Você já tem esse personagem.';
  const n = CALL.wins - h.call; return n > 0 ? `${n === 1 ? 'Falta 1 vitória' : `Faltam ${n} vitórias`} para a próxima Chamada.` : '';
}
/** A luta da Chamada acabou (Match.report). Gasta a Chamada de qualquer jeito; só a vitória liberta. Devolve { hero, won, left }, ou null se não valia. */
export function endCall(h, hero, g, now = Date.now()) {
  if (!g || whyCall(h, hero)) return null; h.call -= CALL.wins; const won = g.r === 'w'; if (won) h.heroes[hero] = now; return { hero, won, left: h.call };
}
