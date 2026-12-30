// Contas: identidade do jogador. Não há senha: o navegador guarda um segredo (token) e o servidor só o resumo dele.
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { FileStore } from './store.js';
import { CHARACTERS } from '../shared/characters/index.js';
import { claim, purchase, wear, publicLook, badgeOf } from '../shared/cosmetics.js';
import { record, reap, emptyRecord, fixRecord, totals } from '../shared/record.js';
import { STARTERS, buy, collect, claimRank, endCall, fixHonor, hasHero, settle } from '../shared/honor.js';
import { fixElo, settleElo } from '../shared/rank.js';
import { collectForm, formOf, shareOut } from '../shared/formation.js';
import { SEASON } from '../shared/season.js';
import { collectPass, earnXp, fixPass, openPlus, owed } from '../shared/pass.js';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', DAY = 86400e3, MAX = 50000, IDLE_DAYS = 90, PER_MINUTE = 120;
const digest = t => createHash('sha256').update(t).digest('hex');
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim() || 'Jogador';
/** Nome sem acento nem maiúscula, para procurar. */
const fold = s => cleanName(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Quem pode ver estatísticas e partidas de uma conta. */
export const VIEWERS = ['all', 'friends', 'none'];
export const validHero = id => typeof id === 'string' && Object.hasOwn(CHARACTERS, id);

export class Accounts {
  constructor(store = new FileStore('accounts')) {
    this.store = store; this.byToken = new Map(); this.byName = new Map(); this.made = []; const old = Date.now() - IDLE_DAYS * DAY;
    // conta criada só por abrir a página, que nunca jogou nem voltou, sai depois de 90 dias
    for (const a of [...store.values()]) if (!a.joins && !a.friends?.length && !a.items && a.seen < old) store.delete(a.id); else { this.byToken.set(a.key, a); this.index(a); a.honor = fixHonor(a.honor); shareOut(a.honor, a.rec); a.elo = fixElo(a.elo); claimRank(a.honor, a.elo); if (a.pass || SEASON.open) a.pass = fixPass(a.pass); owed(a); if (!this.can(a, a.hero)) a.hero = STARTERS[0]; }   // contas de antes da honra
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
    this.store.set(id, a); this.byToken.set(a.key, a); this.index(a); return { account: a, token };
  }
  update(a, { name, hero, open, show }) { if (name !== undefined) { const old = fold(a.name); a.name = cleanName(name); this.index(a, old); } if (typeof open === 'boolean') a.open = open; if (VIEWERS.includes(show)) a.show = show; if (this.can(a, hero)) a.hero = hero; this.store.touch(); }
  // ---- cosméticos: `items` e `looks` ficam na própria conta (contas antigas não tinham)
  /** Pedido do jogador: pegar ou comprar na Loja, usar, comprar personagem ou receber do Caminho da honra. Devolve o motivo quando não dá. */
  bag(a, m) { const why = m.do === 'claim' ? claim(a, m.id) : m.do === 'gems' ? purchase(a, m.id) : m.do === 'wear' ? wear(a, m.hero, m.slot, m.id) : m.do === 'buy' ? buy(a.honor, m.hero) : m.do === 'collect' ? collect(a.honor, m.at, m.hero) : m.do === 'form' ? collectForm(a, m.hero, m.at) : m.do === 'pass' ? collectPass(a, m.n, m.track) : m.do === 'plus' ? openPlus(a) : 'Não entendi o pedido.'; if (!why) this.store.touch(); return why; }
  /** Uma partida acabou para esta conta (Match.report). Soma no registro, entrega as recompensas cumpridas e, se a
   *  partida vale honra (open), acerta honra, moedas e o passe. ranked: vale Elo, mesmo saindo antes de a luta começar.
   *  Devolve { won, gain }, ou null se nada contou. */
  finished(a, report, open, ranked) {
    const rec = a.rec ? fixRecord(a.rec) : emptyRecord(), ok = record(rec, report), elo = ranked ? settleElo(a.elo, report) : null; if (!ok && !elo) return null; if (elo) { const L = claimRank(a.honor, a.elo); if (L.length) elo.heroes = L; } if (ok) a.rec = rec; const won = ok ? reap(a, rec) : [], h = ok && open ? settle(a.honor, report) : null, xp = h && a.pass ? earnXp(a.pass, report) : null;
    this.store.touch(); return { won, gain: h || elo ? { ...h || { r: report.r, honor: 0, now: a.honor.now, run: a.honor.run, coins: 0 }, ...elo && { elo }, ...xp && { xp } } : null };
  }
  /** Uma luta da Chamada acabou para esta conta. Não entra no registro nem mexe em honra e moedas. Devolve o aviso para a tela. */
  called(a, hero, report) { const call = endCall(a.honor, hero, report); if (!call) return null; this.store.touch(); return { r: report.r, honor: 0, now: a.honor.now, run: a.honor.run, coins: 0, call }; }
  /** Ícone, moldura e título em uso, para as listas. */
  badge(a) { return badgeOf(a); }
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
  /** O que o próprio jogador recebe. Nunca inclui `key`. */
  own(a) { return { id: a.id, name: a.name, hero: a.hero, created: a.created, open: !!a.open, items: a.items || {}, looks: a.looks || {}, honor: a.honor, elo: a.elo, ...a.pass && SEASON.open ? { pass: a.pass } : {}, rec: totals(fixRecord(a.rec)), show: a.show || 'all', saved: this.store.durable }; }
  flush() { this.store.flush(); }
}
