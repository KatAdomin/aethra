// Inventário e aparência do jogador. No jogo hospedado quem manda é o servidor: aqui só se pede e se guarda a resposta.
// Na versão sem servidor as mesmas regras (shared/cosmetics.js) rodam neste aparelho e ficam salvas nele.
import { claim, emptyBag, getItem, lookOf, owns, titleOf, wear } from '../../shared/cosmetics.js';
import { emptyRecord, record, reap } from '../../shared/record.js';
import { buy, collect, fixHonor, hasHero, ready, settle } from '../../shared/honor.js';
import { displayName } from '../../shared/characters/index.js';
import { toast } from './toast.js';

export class Closet {
  constructor(app) { this.app = app; this.waiting = null; app.settings.bag ||= emptyBag(); app.settings.honor = fixHonor(app.settings.honor); }
  /** Honra, moedas e personagens liberados. Sem conexão, os últimos números que o servidor mandou. */
  get honor() { return this.app.settings.honor; }
  can(hero) { return hasHero(this.honor, hero); }
  /** Quantas recompensas do Caminho da honra esperam. */
  get gifts() { return ready(this.honor).length; }
  get bag() { return this.app.settings.bag; }
  /** Dá para mudar alguma coisa agora? */
  get open() { return this.app.offline || this.app.link.up; }
  has(id) { return owns(this.bag, getItem(id)); }
  look(hero) { return lookOf(this.bag, hero); }
  /** Números das partidas: os da conta, ou os deste aparelho na versão sem servidor. null: ainda não chegaram. */
  get record() { return this.app.offline ? this.app.settings.record ||= emptyRecord() : this.app.link.me?.rec || null; }
  /** Só na versão sem servidor: a partida contra bots entra no registro deste aparelho. */
  finished(report) { if (!record(this.record, report)) return; const ids = reap(this.bag, this.record), gain = settle(this.honor, report); this.app.save(); if (gain) this.app.gained(gain); this.earned(ids); }
  earned(ids) { const L = ids.map(getItem).filter(Boolean); if (L.length) toast(`${L.length > 1 ? 'Recompensas novas' : 'Recompensa nova'}: ${L.map(i => i.name).join(', ')}.`, { kind: 'good', time: 9000 }); }
  /** Quantos itens foram pegos (sem contar os que todo mundo tem). */
  get count() { return Object.keys(this.bag.items).filter(getItem).length; }

  take(id) { this.ask({ do: 'claim', id }, () => claim(this.bag, id), `${titleOf(getItem(id))} está no seu inventário.`, () => this.has(id)); }
  /** id nulo volta ao padrão do espaço. */
  use(hero, slot, id) { this.ask({ do: 'wear', hero, slot, id }, () => wear(this.bag, hero, slot, id), '', () => (this.look(hero)[slot] || null) === id); }
  buy(hero) { this.unlock({ do: 'buy', hero }, () => buy(this.honor, hero)); }
  /** Recompensa do Caminho da honra. hero: o escolhido, nas de personagem. */
  collect(at, hero) { if (hero) return this.unlock({ do: 'collect', at, hero }, () => collect(this.honor, at, hero)); this.ask({ do: 'collect', at }, () => collect(this.honor, at), 'Moedas recebidas.', () => this.honor.got.includes(at)); }
  /** Personagem novo: já entra em uso. */
  unlock(m, local) { this.ask(m, local, `${displayName(m.hero)} agora é seu.`, () => this.can(m.hero), () => { if (this.app.hero === m.hero) this.app.setHero(m.hero, true); }); }
  /** done: aviso quando der certo; vazio quando a própria tela já mostra. check: a resposta do servidor cumpriu o pedido? */
  ask(m, local, done, check, then) {
    if (this.waiting) return; if (this.app.offline) { const why = local(); if (why) return void toast(why, { kind: 'bad' }); this.app.save(); if (done) toast(done, { kind: 'good' }); then?.(); return this.app.lobby.changed('bag'); }
    if (!this.app.link.send({ t: 'bag', ...m })) return void toast('Sem conexão com o servidor.', { kind: 'bad' }); this.waiting = { done, check, then }; this.app.lobby.changed('bag');
  }
  /** Resposta do servidor: conta atualizada, recusa ou queda. */
  adopt(me) { if (!me.items) return; this.app.settings.bag = { items: me.items, looks: me.looks }; if (me.honor) this.app.settings.honor = fixHonor(me.honor); this.app.save(); }
  settle(ok) { const w = this.waiting; if (!w || ok && !w.check()) return; this.waiting = null; if (ok && w.done) toast(w.done, { kind: 'good' }); if (ok) w.then?.(); this.app.lobby.changed('bag'); }
}
