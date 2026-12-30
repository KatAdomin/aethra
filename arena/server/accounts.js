// Contas: identidade do jogador. Entra-se com nome e senha (secret.js); cada aparelho em que a pessoa entrou guarda um segredo
// próprio (token) e o servidor só o resumo dele. Contas de antes das senhas têm só o token, até a pessoa criar nome e senha.
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { FileStore } from './store.js';
import { Brake, check, seal } from './secret.js';
import { fold as plain, nameProblem, passProblem, tidy } from '../shared/login.js';
import { CHARACTERS } from '../shared/characters/index.js';
import { claim, purchase, wear, publicLook, badgeOf } from '../shared/cosmetics.js';
import { record, reap, emptyRecord, fixRecord, totals } from '../shared/record.js';
import { STARTERS, buy, collect, claimRank, endCall, fixHonor, hasHero, settle } from '../shared/honor.js';
import { fixElo, rankOf, settleElo } from '../shared/rank.js';
import { collectForm, formOf, shareOut } from '../shared/formation.js';
import { SEASON } from '../shared/season.js';
import { collectPass, earnXp, fixPass, openPlus, owed } from '../shared/pass.js';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', DAY = 86400e3, MAX = 50000, IDLE_DAYS = 90, PER_MINUTE = 120, FRESH = 3000, PAGE = 50, DEVICES = 8, FULL = 'Muita gente entrando agora. Tente de novo em um minuto.', WRONG = 'Nome ou senha errados.';
const digest = t => createHash('sha256').update(t).digest('hex');
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim() || 'Jogador';
/** Nome sem acento nem maiúscula, para procurar. */
const fold = s => cleanName(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Quem pode ver estatísticas e partidas de uma conta. */
export const VIEWERS = ['all', 'friends', 'none'];
export const validHero = id => typeof id === 'string' && Object.hasOwn(CHARACTERS, id);

export class Accounts {
  constructor(store = new FileStore('accounts')) {
    this.store = store; this.byToken = new Map(); this.byName = new Map(); this.byLogin = new Map(); this.brake = new Brake(); this.made = []; this.board = null; const old = Date.now() - IDLE_DAYS * DAY;
    // conta criada só por abrir a página, que nunca jogou nem voltou, sai depois de 90 dias
    for (const a of [...store.values()]) if (!a.login && !a.joins && !a.friends?.length && !a.items && a.seen < old) store.delete(a.id); else { for (const k of this.keys(a)) this.byToken.set(k, a); if (a.login) this.byLogin.set(a.login, a); this.index(a); a.honor = fixHonor(a.honor); shareOut(a.honor, a.rec); a.elo = fixElo(a.elo); claimRank(a.honor, a.elo); if (a.pass || SEASON.open) a.pass = fixPass(a.pass); owed(a); if (!this.can(a, a.hero)) a.hero = STARTERS[0]; }   // contas de antes da honra
  }
  get(id) { return typeof id === 'string' ? this.store.get(id) : undefined; }
  index(a, old) { if (old !== undefined) this.byName.get(old)?.delete(a); const k = fold(a.name); this.byName.has(k) ? this.byName.get(k).add(a) : this.byName.set(k, new Set([a])); if (old !== undefined && !this.byName.get(old)?.size) this.byName.delete(old); }
  /** Contas com exatamente este nome (sem contar acento e maiúscula). */
  /** A conta pode jogar com este personagem? Quem joga sem conta tem só os iniciais. */
  can(a, hero) { return validHero(hero) && hasHero(a?.honor, hero); }
  named(name) { return name ? [...this.byName.get(fold(name)) || []] : []; }
  find(token) { return typeof token === 'string' && token.length < 100 ? this.byToken.get(digest(token)) : undefined; }
  create({ name, hero }) {
    const now = Date.now(); this.made = this.made.filter(t => now - t < 60000); if (this.made.length >= PER_MINUTE || this.store.size >= MAX) return null; this.made.push(now);
    let id; do id = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(''); while (this.store.has(id));
    const token = randomBytes(24).toString('base64url'), a = { id, key: digest(token), name: cleanName(name), hero: this.can(null, hero) ? hero : STARTERS[0], created: now, seen: now, joins: 0, honor: fixHonor(), elo: fixElo(), ...SEASON.open ? { pass: fixPass() } : {} };
    this.store.set(id, a); this.byToken.set(a.key, a); this.index(a); this.board = null; return { account: a, token };
  }
  // ---- nome e senha
  /** Resumos dos tokens de todos os aparelhos em que a conta está aberta. `key` é o único das contas antigas. */
  keys(a) { return [a.key, ...a.keys || []].filter(Boolean); }
  /** Um token novo para mais um aparelho. O mais antigo sai quando passam de oito. */
  grant(a) { const token = randomBytes(24).toString('base64url'), k = digest(token); if (!a.key) a.key = k; else { a.keys = [...a.keys || [], k]; while (a.keys.length >= DEVICES) this.byToken.delete(a.keys.shift()); } this.byToken.set(k, a); this.store.touch(); return token; }
  /** Encerra a sessão deste token. */
  revoke(a, token) { const k = digest(String(token)); if (this.byToken.get(k) !== a) return; this.byToken.delete(k); if (a.key === k) a.key = ''; a.keys = (a.keys || []).filter(x => x !== k); this.store.touch(); }
  /** Cria uma conta com nome e senha. Com `from` (conta antiga, sem senha), é ela que ganha nome e senha, com todo o progresso. Devolve { error } ou { account, token }. */
  async signup({ name, pass, hero }, from) {
    if (from?.login) from = null;
    const no = nameProblem(name) || passProblem(pass, name), login = plain(name), taken = { error: 'Esse nome já tem dono. Escolha outro ou entre com a senha dele.', at: 'name' }; if (no) return { error: no, at: nameProblem(name) ? 'name' : 'pass' }; if (this.byLogin.has(login)) return taken;
    const lock = await seal(pass); if (!lock) return { error: FULL }; if (this.byLogin.has(login)) return taken; if (from?.login) return { error: 'Essa conta já tem nome e senha.' };
    let token, a = from; if (a && this.store.get(a.id) === a) this.update(a, { name: tidy(name) }); else { const made = this.create({ name: tidy(name), hero }); if (!made) return { error: FULL }; a = made.account; token = made.token; }
    a.login = login; a.user = tidy(name); a.lock = lock; this.byLogin.set(login, a); this.store.touch(); return { account: a, token };
  }
  /** Entra com nome e senha. O erro não diz qual dos dois está errado. */
  async login({ name, pass }) {
    const login = plain(name), a = this.byLogin.get(login), id = 'l:' + login.slice(0, 40), wait = this.brake.wait(id); if (typeof pass !== 'string' || !login || !pass || pass.length > 200) return { error: WRONG }; if (wait) return { error: `Muitas tentativas com esse nome. Tente de novo em ${wait < 60 ? `${wait} segundos` : `${Math.ceil(wait / 60)} min`}.` };
    this.brake.miss(id); const ok = await check(pass, a?.lock); if (ok === null) { this.brake.clear(id); return { error: FULL }; } if (!ok) return { error: WRONG }; this.brake.clear(id); return { account: a, token: this.grant(a) };   // o erro conta antes da conferência: pedidos ao mesmo tempo não furam o freio
  }
  /** Troca a senha e encerra os outros aparelhos. Devolve o motivo quando não dá, ou { token } novo. */
  async repass(a, { old, pass }) {
    const id = 'p:' + a.id, wait = this.brake.wait(id); if (!a.login) return { error: 'Crie nome e senha primeiro.' }; if (wait) return { error: `Muitas tentativas. Tente de novo em ${wait < 60 ? `${wait} segundos` : `${Math.ceil(wait / 60)} min`}.` }; const no = passProblem(pass, a.user); if (no) return { error: no };
    if (typeof old !== 'string' || !old || old.length > 200) return { error: 'A senha atual está errada.' }; this.brake.miss(id); const ok = await check(old, a.lock); if (ok === null) { this.brake.clear(id); return { error: FULL }; } if (!ok) return { error: 'A senha atual está errada.' }; this.brake.clear(id);
    const lock = await seal(pass); if (!lock) return { error: FULL }; a.lock = lock; for (const k of this.keys(a)) this.byToken.delete(k); a.key = ''; a.keys = []; return { token: this.grant(a) };
  }
  /** Conta antiga que nunca foi usada e que a pessoa trocou por outra: sai, para não encher o Ranking. */
  drop(a) { if (a.login || a.joins || a.friends?.length || a.items || a.honor.top) return false; for (const k of this.keys(a)) this.byToken.delete(k); const k = fold(a.name), s = this.byName.get(k); s?.delete(a); if (!s?.size) this.byName.delete(k); this.board = null; this.store.delete(a.id); return true; }
  update(a, { name, hero, open, show }) { if (name !== undefined) { const old = fold(a.name); a.name = cleanName(name); this.index(a, old); } if (typeof open === 'boolean') a.open = open; if (VIEWERS.includes(show)) a.show = show; if (this.can(a, hero)) a.hero = hero; this.store.touch(); }
  // ---- cosméticos: `items` e `looks` ficam na própria conta (contas antigas não tinham)
  /** Pedido do jogador: pegar ou comprar na Loja, usar, comprar personagem ou receber do Caminho da honra. Devolve o motivo quando não dá. */
  bag(a, m) { const why = m.do === 'claim' ? claim(a, m.id) : m.do === 'gems' ? purchase(a, m.id) : m.do === 'wear' ? wear(a, m.hero, m.slot, m.id) : m.do === 'buy' ? buy(a.honor, m.hero) : m.do === 'collect' ? collect(a.honor, m.at, m.hero) : m.do === 'form' ? collectForm(a, m.hero, m.at) : m.do === 'pass' ? collectPass(a, m.n, m.track) : m.do === 'plus' ? openPlus(a) : 'Não entendi o pedido.'; if (!why) this.store.touch(); return why; }
  /** Uma partida acabou para esta conta (Match.report). Soma no registro, entrega as recompensas cumpridas e, se a
   *  partida vale honra (open), acerta honra, moedas e o passe. ranked: vale Elo, mesmo saindo antes de a luta começar.
   *  Devolve { won, gain }, ou null se nada contou. */
  finished(a, report, open, ranked) {
    this.board = null;                                                  // a honra vai mudar: o próximo pedido do Ranking já vem com a ordem nova
    const rec = a.rec ? fixRecord(a.rec) : emptyRecord(), ok = record(rec, report), elo = ranked ? settleElo(a.elo, report) : null; if (!ok && !elo) return null; if (elo) { const L = claimRank(a.honor, a.elo); if (L.length) elo.heroes = L; } if (ok) a.rec = rec; const won = ok ? reap(a, rec) : [], h = ok && open ? settle(a.honor, report) : null, xp = h && a.pass ? earnXp(a.pass, report) : null;
    this.store.touch(); return { won, gain: h || elo ? { ...h || { r: report.r, honor: 0, now: a.honor.now, run: a.honor.run, coins: 0 }, ...elo && { elo }, ...xp && { xp } } : null };
  }
  /** Uma luta da Chamada acabou para esta conta. Não entra no registro nem mexe em honra e moedas. Devolve o aviso para a tela. */
  called(a, hero, report) { const call = endCall(a.honor, hero, report); if (!call) return null; this.store.touch(); return { r: report.r, honor: 0, now: a.honor.now, run: a.honor.run, coins: 0, call }; }
  /** Ícone, moldura e título em uso, para as listas. */
  badge(a) { return badgeOf(a); }
  // ---- Ranking global
  /** Todas as contas, da maior honra para a menor. Quem empata divide a posição; na lista, vem antes quem já chegou mais alto e, depois, a conta mais antiga. Vale por alguns segundos, para não ordenar a cada pedido. */
  standings(now = Date.now()) {
    if (this.board && now - this.board.at < FRESH) return this.board; const list = [...this.store.values()].map(a => ({ a, honor: a.honor.now })).sort((x, y) => y.honor - x.honor || y.a.honor.top - x.a.honor.top || x.a.created - y.a.created), at = new Map();
    list.forEach((x, i) => { x.place = i && list[i - 1].honor === x.honor ? list[i - 1].place : i + 1; at.set(x.a.id, x); }); return this.board = { at: now, list, of: at };
  }
  /** Uma folha do Ranking a partir de `from`, e a posição de `who`. A honra e a posição são públicas; o resto do perfil segue a escolha do dono. */
  ranking(who, from = 0) {
    from = Number.isSafeInteger(from) && from > 0 ? from : 0; const { list, of } = this.standings(), me = of.get(who?.id), up = me && me.place > 1 ? list[me.place - 2] : null;
    return { from, size: PAGE, total: list.length, list: list.slice(from, from + PAGE).map(({ a, honor, place }) => ({ id: a.id, name: a.name, hero: a.hero, l: this.look(a, a.hero), b: this.badge(a), rank: rankOf(a.elo.now).n, honor, place })), ...me && { me: { place: me.place, honor: me.honor, ...up && { next: { name: up.a.name, d: up.honor - me.honor + 1 } } } } };
  }
  /** O que `who` pode ver do perfil de `a`. Nome, identificador, aparência e cartão são sempre públicos; estatísticas e partidas, conforme a escolha do dono. */
  profile(a, who) {
    const mine = a === who, show = a.show || 'all', see = mine || show === 'all' || show === 'friends' && !!a.friends?.includes(who?.id), rec = see && fixRecord(a.rec);
    return { id: a.id, name: a.name, hero: a.hero, created: a.created, l: this.look(a, a.hero), b: this.badge(a), ...see ? { rec: totals(rec), log: rec.log, honor: { now: a.honor.now, top: a.honor.top, best: a.honor.best, by: Object.fromEntries(Object.keys(a.honor.by).map(id => [id, formOf(a.honor, id).now])) }, elo: { now: a.elo.now, top: a.elo.top } } : { closed: show } };
  }
  /** Aparência que os outros veem quando a conta usa este personagem. */
  look(a, hero) { return publicLook(a, hero); }
  seen(a) { a.seen = Date.now(); this.store.touch(); }
  save() { this.store.touch(); }
  played(a) { a.joins++; this.store.touch(); }
  /** O que o próprio jogador recebe. Nunca inclui os resumos de token e de senha. `login` é o nome para entrar; null na conta antiga, sem senha. */
  own(a) { return { id: a.id, login: a.login ? a.user : null, name: a.name, hero: a.hero, created: a.created, open: !!a.open, items: a.items || {}, looks: a.looks || {}, honor: a.honor, elo: a.elo, ...a.pass && SEASON.open ? { pass: a.pass } : {}, rec: totals(fixRecord(a.rec)), show: a.show || 'all', saved: this.store.durable }; }
  flush() { this.store.flush(); }
}
