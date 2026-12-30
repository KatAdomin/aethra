// Chamada: um contra um. Pontos de cada lado e a contagem antes de cada um deles.
import { ui as snd } from '../audio.js'; import { side } from './parts.js'; import { DUEL } from '../../../shared/modes/call.js';

export class Call {
  constructor(g) { this.g = g; this.n = 0; }
  /** A contagem: 3, 2, 1. */
  update(t, dt, o) { const n = this.g.lastPhase === 'play' && !(o.pz > 0) ? Math.ceil(o.lk) : 0; if (n !== this.n && n > 0 && n <= 3) { this.g.hud.banner(String(n), 'neutral count'); snd('click'); } this.n = n; }
  get foe() { return [...this.g.roster.values()].find(p => p.team !== this.g.team)?.name || 'O oponente'; }
  clock(o) { return o.lk > 0 || o.pz > 0 ? null : o.t; }
  pips(o) { const T = this.g.team, row = t => Array.from({ length: o.g }, (_, i) => ({ cls: `dot ${i < o.s[t] ? side(t, T) : ''}`, k: 0, kc: 'transparent', t: '' })); return [...row(T).reverse(), ...row(1 - T)]; }
  text(o) {
    const T = this.g.team; if (o.pz > 0) return o.lw === T ? 'Ponto seu. De volta para a base' : `Ponto de ${this.foe}. De volta para a base`; if (o.lk > 0) return `Começa em ${Math.ceil(o.lk)}`;
    return o.ov ? 'Empate: a próxima eliminação decide' : `Primeiro a ${o.g} pontos · ${this.foe} leva ${String(DUEL.power).replace('.', ',')}× de dano`;
  }
  event([k, a, b]) {
    const g = this.g; if (k === 'unlock') { g.hud.banner('Lutem!', 'neutral'); snd('capture', 0.7); return true; } if (k === 'fresh') { g.face(); return true; } if (k !== 'round') return false;
    if (b < DUEL.target) { g.hud.banner(a === g.team ? 'Ponto seu' : `Ponto de ${this.foe}`, side(a, g.team)); snd(a === g.team ? 'capture' : 'lost'); } return true;
  }
}
