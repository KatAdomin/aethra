// Draft da Ranqueada: cara ou coroa, banimentos e escolhas em ordem. Roda dentro da partida (Match.draft), antes da luta começar,
// então vale igual no servidor e contra bots. Nenhum personagem se repete, nem entre as equipes, e quem foi banido fica fora.
import { CHARACTER_IDS } from './characters/index.js';

/** Segundos de cada etapa, banimentos por equipe e quanto falta para a luta quando o draft acaba. */
export const DRAFT = { coin: 6, ban: 15, pick: 22, bans: 2, ready: 8 };
/** Quantos escolhem em cada vez, alternando as equipes: 1, 2, 2, 2, 1. Quem começa escolhe primeiro; o outro lado escolhe por último. */
const GROUPS = size => { const L = [1]; let left = size * 2 - 1; while (left > 1) { L.push(2); left -= 2; } return left ? [...L, left] : L; };

/** O que uma pessoa pode escolher: os dela que ainda estão livres. Se nenhum sobrou, todos os livres abrem só para esta partida. */
export function options(gone, can) { const free = CHARACTER_IDS.filter(id => !gone.has(id)), mine = can ? free.filter(can) : free; return mine.length ? mine : free; }

export class Draft {
  /** m: partida com as duas equipes completas. */
  constructor(m) {
    this.m = m; this.first = m.rng() < 0.5 ? 0 : 1; this.stage = 'coin'; this.t = DRAFT.coin; this.i = -1; this.bans = [[], []]; this.picks = new Map(); this.hints = new Map(); this.wait = new Map();
    // em cada equipe, pessoas antes dos bots, em ordem sorteada
    this.order = [0, 1].map(t => { const L = m.team(t).map(p => [p.id, (p.bot ? 1 : 0) + m.rng() * 0.9]); return L.sort((a, b) => a[1] - b[1]).map(x => x[0]); });
    const T = this.turns = [], f = this.first, at = [0, 0]; for (let i = 0; i < DRAFT.bans * 2; i++) { const t = i % 2 ? 1 - f : f; T.push({ k: 'ban', t, s: [i >> 1] }); }
    GROUPS(m.cfg.teamSize).forEach((n, i) => { const t = i % 2 ? 1 - f : f, s = []; while (s.length < n) s.push(at[t]++); T.push({ k: 'pick', t, s }); });
  }
  get turn() { return this.turns[this.i]; }
  /** Banidos e escolhidos. */
  get gone() { return new Set([...this.bans.flat(), ...this.picks.values()].filter(Boolean)); }
  /** Quem ainda precisa agir agora. */
  get waiting() { return [...this.wait.keys()]; }
  next() {
    this.i++; this.wait.clear(); const T = this.turn; if (!T) { this.stage = 'done'; this.t = 0; this.m.phaseT = DRAFT.ready; this.m.rosterDirty = true; return; }
    this.stage = T.k; this.t = DRAFT[T.k]; for (const s of T.s) this.wait.set(this.order[T.t][s], 1.5 + this.m.rng() * 2.5);   // o tempo só vale para bots
  }
  step(dt) {
    if (this.stage === 'done') return; const m = this.m; m.phaseT = DRAFT.ready; this.t -= dt; if (this.stage === 'coin') { if (this.t <= 0) this.next(); return; }
    for (const [id, w] of this.wait) { const p = m.players.get(id), alone = !p || p.brain; if (alone) this.wait.set(id, w - dt); if (this.t <= 0 || alone && w <= dt) this.auto(id, p); }
    if (this.stage !== 'coin' && !this.wait.size) this.next();
  }
  /** Bot, ou pessoa sem tempo: quem não baniu fica sem banir; quem não escolheu leva o que estava olhando, ou um sorteado. */
  auto(id, p) {
    const human = p && !p.bot, list = options(this.gone, human ? p.can : null), hint = this.hints.get(id), any = list[Math.floor(this.m.rng() * list.length)];
    if (this.stage === 'ban') this.ban(id, human ? null : any); else this.pick(id, list.includes(hint) ? hint : any);
  }
  ban(id, hero) { this.bans[this.turn.t].push(hero || 0); this.wait.delete(id); this.m.emit('draft', 'ban', this.turn.t, hero || 0); }
  pick(id, hero) { this.picks.set(id, hero); this.wait.delete(id); const p = this.m.players.get(id); if (p) this.wear(p, hero); this.m.emit('draft', 'pick', this.turn.t, hero); }
  wear(p, hero) { this.m.applyHero(p, hero); this.m.spawn(p); }
  /** Pedido de uma pessoa. ok falso: só está olhando este personagem. Devolve se valeu. */
  act(id, hero, ok) {
    const p = this.m.players.get(id); if (!p || this.stage === 'done') return false; const none = hero === null; if (!none && !CHARACTER_IDS.includes(hero)) return false;
    if (!ok) { if (!none) this.hints.set(id, hero); return true; } if (!this.wait.has(id)) return false;
    if (this.stage === 'ban') { if (!none && this.gone.has(hero)) return false; this.ban(id, hero); return true; }
    if (none || !options(this.gone, p.can).includes(hero)) return false; this.pick(id, hero); return true;
  }
  /** Alguém entrou no lugar de quem saiu: herda a posição e, se já havia, o personagem. */
  adopt(p) {
    const O = this.order[p.team], i = O.findIndex(id => !this.m.players.has(id)); if (i < 0) return; const old = O[i]; O[i] = p.id;
    if (this.picks.has(old)) { const h = this.picks.get(old); this.picks.delete(old); this.picks.set(p.id, h); this.wear(p, h); } if (this.wait.has(old)) { this.wait.set(p.id, this.wait.get(old)); this.wait.delete(old); }
  }
  /** s etapa; t segundos; f quem começa; i vez atual; b banidos (0 = ninguém); o ordem de cada equipe; v vezes [tipo, equipe, posições]; p escolhidos; w quem falta agir. */
  snapshot() { return { s: this.stage, t: Math.max(0, Math.round(this.t * 10) / 10), f: this.first, i: this.i, b: this.bans, o: this.order, v: this.turns.map(x => [x.k, x.t, x.s]), p: Object.fromEntries(this.picks), w: this.waiting }; }
}
