// Amizades, convites e equipes. As amizades ficam gravadas na conta; as equipes vivem na memória do servidor.
// Quem usa passa um `net`: { at(id) -> 'off'|'lobby'|'train'|'playing', push(id, msg), error(id, msg) }.
import { randomUUID } from 'node:crypto';
import { CONFIG } from '../shared/config.js';

const LIMIT = { friends: 100, pending: 50, found: 8 }, INVITE_MS = 10 * 60e3, AWAY_MS = +process.env.AWAY_MS || 3 * 60e3, AGAIN_MS = 24 * 3600e3;
const str = v => typeof v === 'string' ? v.slice(0, 40) : '';
const drop = (list, x) => { const i = list.indexOf(x); if (i >= 0) list.splice(i, 1); return i >= 0; };

export class Social {
  constructor(accounts, net) { this.accounts = accounts; this.net = net; this.parties = new Map(); this.byMember = new Map(); this.dirty = new Set(); this.timer = null; this.away = new Map(); }
  get(id) { return this.accounts.get(id); }
  /** Listas da conta. Contas antigas não tinham estes campos. */
  lists(a) { a.friends ??= []; a.asks ??= []; a.asked ??= []; a.no ??= {}; return a; }
  isFriend(a, id) { return !!a.friends?.includes(id); }
  card(id) { const a = this.get(id); const b = a && this.accounts.badge(a); return a && { id: a.id, name: a.name, hero: a.hero, ...b && { b } }; }

  // ---- avisar quem precisa ver a mudança (várias seguidas viram um envio só)
  touch(...ids) { for (const id of ids) this.dirty.add(id); this.timer ??= setTimeout(() => this.flush(), 60); }
  /** Nome, personagem ou presença de alguém mudou. */
  changed(id) { const a = this.get(id); if (!a) return; const p = this.byMember.get(id); this.touch(id, ...a.friends || [], ...a.asks || [], ...a.asked || [], ...p?.members || [], ...p?.invites.keys() || []); }
  flush() { clearTimeout(this.timer); this.timer = null; const list = [...this.dirty]; this.dirty.clear(); for (const id of list) if (this.net.at(id) !== 'off') this.net.push(id, this.view(id)); }
  view(id) {
    const a = this.lists(this.get(id)), p = this.byMember.get(id), cards = l => l.map(x => this.card(x)).filter(Boolean);
    return {
      t: 'social', in: cards(a.asks), out: cards(a.asked),
      friends: cards(a.friends).map(f => { const at = this.net.at(f.id); return { ...f, at, ...at === 'off' ? { seen: this.get(f.id).seen } : this.canJoin(a, f.id) ? { join: 1 } : {} }; }),
      party: p ? { lead: p.lead, members: cards(p.members).map(m => ({ ...m, at: this.net.at(m.id), l: this.accounts.look(this.get(m.id), m.hero) })), sent: cards([...p.invites.keys()]) } : null,
      invites: [...this.parties.values()].filter(q => q.invites.has(id)).map(q => ({ p: q.id, from: this.card(q.invites.get(id).from), n: q.members.length })).filter(i => i.from),
    };
  }
  note(to, k, who, more) { this.net.push(to, { t: 'note', k, who: who && this.card(who), ...more }); }

  // ---- procurar e fazer amizade
  find(a, q) {
    const text = str(q).trim(), id = text.replace(/[\s-]/g, '').toUpperCase(), hit = this.get(id); let list = this.accounts.named(text);
    if (hit) list = [hit, ...list]; list = [...new Set(list)].filter(x => x !== a);
    const rank = x => this.isFriend(a, x.id) ? 0 : this.net.at(x.id) !== 'off' ? 1 : 2; list.sort((x, y) => (y === hit) - (x === hit) || rank(x) - rank(y) || y.seen - x.seen);
    this.net.push(a.id, { t: 'found', q: text, list: list.slice(0, LIMIT.found).map(x => this.card(x.id)), more: Math.max(0, list.length - LIMIT.found), self: hit === a });
  }
  friend(a, m) {
    const id = str(m.id), b = this.get(id), no = msg => this.net.error(a.id, msg); if (!b || b === a) return no('Não achei essa pessoa.'); this.lists(a); this.lists(b);
    const link = () => { if (a.friends.length >= LIMIT.friends) return no('Sua lista de amigos está cheia.'); if (b.friends.length >= LIMIT.friends) return no(`A lista de amigos de ${b.name} está cheia.`); drop(a.asks, id); drop(b.asked, a.id); drop(b.asks, a.id); drop(a.asked, id); a.friends.push(id); b.friends.push(a.id); delete a.no[id]; delete b.no[a.id]; this.note(id, 'accepted', a.id); this.note(a.id, 'friends', id); };
    if (m.do === 'add') {
      if (this.isFriend(a, id)) return no(`${b.name} já está na sua lista.`); if (a.asks.includes(id)) link();
      else if (a.asked.includes(id)) return no(`Seu pedido para ${b.name} ainda espera resposta.`);
      else if (Date.now() - (b.no[a.id] || 0) < AGAIN_MS) return no(`Você não pode mandar outro pedido para ${b.name} agora. Tente amanhã.`);
      else if (a.asked.length >= LIMIT.pending) return no('Você tem pedidos demais esperando resposta. Cancele algum antes.');
      else if (b.asks.length >= LIMIT.pending) return no(`${b.name} tem pedidos demais esperando resposta.`);
      else { a.asked.push(id); b.asks.push(a.id); this.note(id, 'request', a.id); this.note(a.id, 'sent', id); }
    } else if (m.do === 'accept') { if (!a.asks.includes(id)) return no('Esse pedido não existe mais.'); link(); }
    else if (m.do === 'refuse') { if (!drop(a.asks, id)) return; drop(b.asked, a.id); a.no = Object.fromEntries(Object.entries(a.no).filter(([, t]) => Date.now() - t < AGAIN_MS).slice(-LIMIT.pending)); a.no[id] = Date.now(); }
    else if (m.do === 'cancel') { if (!drop(a.asked, id)) return; drop(b.asks, a.id); }
    else if (m.do === 'remove') { if (!drop(a.friends, id)) return; drop(b.friends, a.id); for (const p of this.parties.values()) for (const [x, y] of [[id, a.id], [a.id, id]]) if (p.invites.get(x)?.from === y) this.uninvite(p, x); }
    else return;
    this.accounts.save(); this.touch(a.id, id);
  }

  // ---- equipes
  party(id) { return this.byMember.get(id); }
  /** Dá para entrar sem convite? Só na equipe de quem você tem como amigo, com a permissão ligada e lugar sobrando. */
  canJoin(a, friend) { if (!this.isFriend(a, friend) || this.net.at(friend) === 'off') return false; const p = this.byMember.get(friend), lead = this.get(p ? p.lead : friend); return !!lead?.open && this.isFriend(lead, a.id) && !(p && (p.members.includes(a.id) || p.members.length >= CONFIG.teamSize)); }
  ensure(id) { let p = this.byMember.get(id); if (!p) { p = { id: randomUUID(), lead: id, members: [id], invites: new Map() }; this.parties.set(p.id, p); this.byMember.set(id, p); } return p; }
  tell(p, k, who, except) { for (const m of p.members) if (m !== except && m !== who) this.note(m, k, who); }
  all(p) { this.touch(...p.members, ...p.invites.keys()); for (const m of p.members) this.touch(...this.get(m)?.friends || []); }
  /** Equipe de uma pessoa só, sem convite pendente, deixa de existir. */
  tidy(p) { if (p.members.length > 1 || p.members.length && p.invites.size) return; this.all(p); for (const m of p.members) this.byMember.delete(m); this.parties.delete(p.id); }
  uninvite(p, id) { if (!p.invites.delete(id)) return; this.touch(id, ...p.members); this.tidy(p); }
  enter(p, id) { const old = this.byMember.get(id); if (old === p) return; if (old) this.leave(id); p.invites.delete(id); p.members.push(id); this.byMember.set(id, p); this.tell(p, 'joined', id); this.all(p); }
  leave(id, why = 'left') {
    const p = this.byMember.get(id); if (!p) return; this.all(p); drop(p.members, id); this.byMember.delete(id); for (const [to, i] of [...p.invites]) if (i.from === id) { p.invites.delete(to); this.touch(to); }
    if (p.members.length) this.tell(p, why, id); if (p.lead === id && p.members.length) { p.lead = p.members.find(m => this.net.at(m) !== 'off') || p.members[0]; if (p.members.length > 1) this.note(p.lead, 'lead', id); } if (!p.members.length) { for (const to of p.invites.keys()) this.touch(to); p.invites.clear(); } this.tidy(p);
  }
  team(a, m) {
    const id = str(m.id), no = msg => this.net.error(a.id, msg), mine = this.byMember.get(a.id), b = this.get(id), full = 'A equipe já está completa.';
    if (m.do === 'invite') {
      if (!b || !this.isFriend(a, id)) return no('Só dá para convidar quem está na sua lista de amigos.'); if (this.net.at(id) === 'off') return no(`${b.name} não está online.`);
      if (mine?.members.includes(id)) return no(`${b.name} já está na equipe.`); if (mine?.members.length >= CONFIG.teamSize) return no(full); if (mine?.invites.has(id)) return no(`${b.name} já recebeu o convite.`);
      const p = this.ensure(a.id); p.invites.set(id, { from: a.id, until: Date.now() + INVITE_MS }); this.note(id, 'invite', a.id, { p: p.id }); this.note(a.id, 'invited', id); this.touch(id, ...p.members);
    } else if (m.do === 'accept') {
      const p = this.parties.get(str(m.p)); if (!p?.invites.has(a.id)) return no('Esse convite não vale mais.'); if (p.members.length >= CONFIG.teamSize) return no(full); this.enter(p, a.id);
    } else if (m.do === 'refuse') { const p = this.parties.get(str(m.p)), i = p?.invites.get(a.id); if (i) { this.note(i.from, 'refused', a.id); this.uninvite(p, a.id); } }
    else if (m.do === 'uninvite') { if (mine) this.uninvite(mine, id); }
    else if (m.do === 'join') { if (!this.canJoin(a, id)) return no('Não dá mais para entrar nessa equipe sem convite.'); this.enter(this.ensure(id), a.id); }
    else if (m.do === 'leave') this.leave(a.id);
    else if (m.do === 'kick' || m.do === 'lead') {
      if (mine?.lead !== a.id) return no('Só quem lidera a equipe pode fazer isso.'); if (id === a.id || !mine.members.includes(id)) return no('Essa pessoa não está mais na equipe.');
      if (m.do === 'kick') { this.note(id, 'kicked', a.id); this.leave(id, 'out'); } else { mine.lead = id; this.note(id, 'lead', a.id); this.all(mine); }
    }
  }
  /** Chamado de tempos em tempos: convites vencidos e integrantes que sumiram. */
  tick(now = Date.now()) {
    for (const p of [...this.parties.values()]) {
      for (const [id, i] of [...p.invites]) if (i.until < now) this.uninvite(p, id);
      for (const id of [...p.members]) if (this.net.at(id) !== 'off') this.away.delete(id); else if (!this.away.has(id)) this.away.set(id, now); else if (now - this.away.get(id) > AWAY_MS) { this.away.delete(id); this.leave(id); }
    }
    for (const id of this.away.keys()) if (!this.byMember.has(id)) this.away.delete(id);
  }
  close() { clearTimeout(this.timer); }
}
