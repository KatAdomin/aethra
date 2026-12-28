// Altar (uma área) e Dominação (três áreas).
import { ui as snd } from '../audio.js'; import { Area, point, side } from './parts.js';

const color = c => `var(--${c || 'cream'})`;
class Points {
  constructor(g, beacon) { this.g = g; this.areas = g.map.layouts[g.mode.id].points.map(a => new Area(g.scene, a, beacon)); }
  update(t, dt, o, focus) { this.areas.forEach((a, i) => a.update(t, point(o.p[i], o.lk), this.g.team, focus)); }
  pips(o) { const T = this.g.team; return o.p.map((p, i) => ({ cls: side(p[0], T), k: p[1], kc: color(side(p[2], T)), hot: p[3], t: this.areas[i].a.name || (o.lk > 0 ? Math.ceil(o.lk) : '') })); }
  marks(o) { return this.areas.map((n, i) => ({ p: n.a, up: this.up, cls: side(o.p[i][0], this.g.team), t: n.a.name, near: n.a.r })); }
  event([k, a, b]) {
    const g = this.g, own = a === g.team; if (k === 'unlock') { g.hud.banner(this.open, 'neutral'); snd('capture', 0.7); return true; } if (k !== 'capture') return false;
    g.hud.banner(this.took(own, this.areas[b].a.name), (own ? 'ally' : 'enemy') + this.size); snd(own ? 'capture' : 'lost'); const q = this.areas[b].a; g.fx.ring(q, own ? '#3fa9ff' : '#ff4757', 1, q.r * 1.6, 0.8); return true;
  }
}
export class Altar extends Points {
  constructor(g) { super(g, 1); this.up = 5.2; this.open = 'Objetivo liberado'; this.size = ''; }
  took(own) { return own ? 'Objetivo conquistado' : 'O inimigo tomou o objetivo'; }
  text(o) { const T = this.g.team, [own, cap, by, war] = o.p[0]; return o.lk > 0 ? 'O objetivo abre em instantes' : war ? 'Em disputa' : cap > 0 ? by === T ? 'Conquistando' : 'O inimigo está conquistando' : own === T ? 'Sua equipe controla o objetivo' : own >= 0 ? 'O inimigo controla o objetivo' : 'Conquiste o objetivo'; }
}
export class Zones extends Points {
  constructor(g) { super(g, 0.6); this.up = 3.4; this.open = 'Áreas liberadas'; this.size = ' small'; }
  clock(o) { return o.lk > 0 ? null : o.t; }
  took(own, n) { return own ? `Área ${n} conquistada` : `O inimigo tomou a área ${n}`; }
  text(o) {
    if (o.lk > 0) return `As áreas abrem em ${Math.ceil(o.lk)}`; if (o.ov) return 'Prorrogação: quem passar à frente vence'; const g = this.g, i = this.areas.findIndex(n => Math.hypot(g.st.x - n.a.x, g.st.z - n.a.z) < n.a.r && Math.abs(g.st.y - n.a.y) < 3), p = o.p[i], N = i >= 0 && this.areas[i].a.name;
    if (p?.[3]) return `Área ${N} em disputa`; if (p && p[1] > 0) return p[2] === g.team ? `Conquistando a área ${N}` : `O inimigo está conquistando a área ${N}`; const n = o.p.filter(q => q[0] === g.team).length; return n ? `Sua equipe controla ${n} de ${o.p.length} áreas` : 'Conquiste uma área';
  }
}
