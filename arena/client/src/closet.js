// Inventário e aparência do jogador. No jogo hospedado quem manda é o servidor: aqui só se pede e se guarda a resposta.
// Na versão sem servidor as mesmas regras (shared/cosmetics.js) rodam neste aparelho e ficam salvas nele.
import { claim, emptyBag, getItem, lookOf, owns, purchase, titleOf, wear } from '../../shared/cosmetics.js';
import { emptyRecord, record, reap } from '../../shared/record.js';
import { buy, claimRank, collect, endCall, fixHonor, hasHero, ready, settle } from '../../shared/honor.js';
import { collectForm, giftText, readyAll, readyOf, shareOut, stepState } from '../../shared/formation.js';
import { fixElo, settleElo } from '../../shared/rank.js';
import { SEASON } from '../../shared/season.js';
import { LEVELS, collectPass, earnXp, fixPass, openPlus, owed, waiting } from '../../shared/pass.js';
import { displayName } from '../../shared/characters/index.js';
import { toast } from './toast.js';

export class Closet {
  constructor(app) { this.app = app; this.waiting = null; app.settings.bag ||= emptyBag(); app.settings.honor = fixHonor(app.settings.honor); app.settings.elo = fixElo(app.settings.elo); if (app.offline) shareOut(app.settings.honor, app.settings.record); if (app.offline) claimRank(app.settings.honor, app.settings.elo); if (SEASON.open) { app.settings.pass = fixPass(app.settings.pass); if (app.offline) owed(app.settings); } }
  /** Honra, moedas e personagens liberados. Sem conexão, os últimos números que o servidor mandou. */
  get honor() { return this.app.settings.honor; }
  /** Elo da Ranqueada e o passe da temporada, do mesmo jeito. */
  get elo() { return this.app.settings.elo; }
  get pass() { return this.app.settings.pass ||= fixPass(); }
  can(hero) { return hasHero(this.honor, hero); }
  /** Quantas recompensas do Caminho da honra esperam. */
  get gifts() { return ready(this.honor).length; }
  /** O mesmo, no passe. */
  get passGifts() { return waiting(this.pass); }
  /** Recompensas da Formação: todas, ou as de um personagem. */
  get formGifts() { return readyAll(this.honor); }
  formReady(hero) { return readyOf(this.honor, hero); }
  get bag() { return this.app.settings.bag; }
  /** Dá para mudar alguma coisa agora? */
  get open() { return this.app.offline || this.app.link.up; }
  has(id) { return owns(this.bag, getItem(id)); }
  look(hero) { return lookOf(this.bag, hero); }
  /** Números das partidas: os da conta, ou os deste aparelho na versão sem servidor. null: ainda não chegaram. */
  get record() { return this.app.offline ? this.app.settings.record ||= emptyRecord() : this.app.link.me?.rec || null; }
  /** Só na versão sem servidor: a partida contra bots entra no registro deste aparelho. ranked: vale Elo também. */
  finished(report, ranked) {
    const ok = record(this.record, report), elo = ranked ? settleElo(this.elo, report) : null; if (!ok && !elo) return; if (elo) { const L = claimRank(this.honor, this.elo); if (L.length) elo.heroes = L; } const ids = ok ? reap(this.bag, this.record) : [], H = this.honor, h = ok ? settle(H, report) : null, xp = h ? earnXp(this.pass, report) : null; this.app.save();
    if (h || elo) this.app.gained({ ...h || { r: report.r, honor: 0, now: H.now, run: H.run, coins: 0 }, ...elo && { elo }, ...xp && { xp } }); this.earned(ids);
  }
  /** Só na versão sem servidor: uma luta da Chamada acabou. */
  called(hero, report) { const H = this.honor, call = endCall(H, hero, report); if (!call) return; this.app.save(); this.app.gained({ r: report.r, honor: 0, now: H.now, run: H.run, coins: 0, call }); }
  earned(ids) { const L = ids.map(getItem).filter(Boolean); if (L.length) toast(`${L.length > 1 ? 'Recompensas novas' : 'Recompensa nova'}: ${L.map(i => i.name).join(', ')}.`, { kind: 'good', time: 9000 }); }
  /** Quantos itens foram pegos (sem contar os que todo mundo tem). */
  get count() { return Object.keys(this.bag.items).filter(id => getItem(id) && !['pass', 'form'].includes(getItem(id).by)).length; }

  take(id) { this.ask({ do: 'claim', id }, () => claim(this.bag, id), `${titleOf(getItem(id))} está no seu inventário.`, () => this.has(id)); }
  /** Compra com diamantes. */
  spend(id) { this.ask({ do: 'gems', id }, () => purchase(this.local, id), `${titleOf(getItem(id))} é sua.`, () => this.has(id)); }
  /** id nulo volta ao padrão do espaço. */
  use(hero, slot, id) { this.ask({ do: 'wear', hero, slot, id }, () => wear(this.bag, hero, slot, id), '', () => (this.look(hero)[slot] || null) === id); }
  buy(hero) { this.unlock({ do: 'buy', hero }, () => buy(this.honor, hero)); }
  /** Recompensa do Caminho da honra, pelo id. hero: o escolhido, nas de personagem. */
  collect(at, hero) { if (hero) return this.unlock({ do: 'collect', at, hero }, () => collect(this.honor, at, hero)); this.ask({ do: 'collect', at }, () => collect(this.honor, at), String(at).startsWith('g') ? 'Diamantes recebidos.' : 'Moedas recebidas.', () => this.honor.got.includes(at)); }
  /** Recompensa da Formação de um personagem. */
  form(hero, at) { const what = giftText(hero, at, this.bag); this.ask({ do: 'form', hero, at }, () => collectForm(this.local, hero, at), `Recebido: ${what}.`, () => stepState(this.honor, hero, at) === 'got'); }
  /** A conta deste aparelho, na forma que as regras do passe esperam. */
  get local() { return { honor: this.honor, pass: this.pass, items: this.bag.items }; }
  passTake(n, track) { const r = LEVELS[n - 1]?.[track], done = r?.kind === 'hero' ? `${displayName(r.id)} agora é seu.` : r?.kind === 'item' ? `${titleOf(getItem(r.id))} está no seu inventário.` : 'Recompensa recebida.'; this.ask({ do: 'pass', n, track }, () => collectPass(this.local, n, track), done, () => this.pass.got.includes(track + n)); }
  passPlus() { this.ask({ do: 'plus' }, () => openPlus(this.local), 'A trilha extra é sua.', () => this.pass.plus); }
  /** Personagem novo: já entra em uso. */
  unlock(m, local) { this.ask(m, local, `${displayName(m.hero)} agora é seu.`, () => this.can(m.hero), () => { if (this.app.hero === m.hero) this.app.setHero(m.hero, true); }); }
  /** done: aviso quando der certo; vazio quando a própria tela já mostra. check: a resposta do servidor cumpriu o pedido? */
  ask(m, local, done, check, then) {
    if (this.waiting) return; if (this.app.offline) { const why = local(); if (why) return void toast(why, { kind: 'bad' }); this.app.save(); if (done) toast(done, { kind: 'good' }); then?.(); return this.app.lobby.changed('bag'); }
    if (!this.app.link.send({ t: 'bag', ...m })) return void toast('Sem conexão com o servidor.', { kind: 'bad' }); this.waiting = { done, check, then }; this.app.lobby.changed('bag');
  }
  /** Resposta do servidor: conta atualizada, recusa ou queda. */
  adopt(me) { if (!me.items) return; this.app.settings.bag = { items: me.items, looks: me.looks }; if (me.honor) this.app.settings.honor = fixHonor(me.honor); if (me.elo) this.app.settings.elo = fixElo(me.elo); if (me.pass) this.app.settings.pass = fixPass(me.pass); this.app.save(); }
  settle(ok) { const w = this.waiting; if (!w || ok && !w.check()) return; this.waiting = null; if (ok && w.done) toast(w.done, { kind: 'good' }); if (ok) w.then?.(); this.app.lobby.changed('bag'); }
}
