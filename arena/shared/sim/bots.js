// Adversários e aliados controlados pelo computador: usam os mesmos comandos de um jogador.
import { BTN, ABILITY_BTN, DT, PLAYER } from '../config.js';
import { wrapAngle, clamp, dist2 } from '../math.js';
import { lineOfSight, cameraRay, groundAt, flying } from '../physics.js'; import { navOf, smooth } from './nav.js';

const NAMES = ['Aurora', 'Brisa', 'Cobalto', 'Delta', 'Eco', 'Faísca', 'Granito', 'Horizonte', 'Íris', 'Jade', 'Lince', 'Maré', 'Nimbo', 'Orla', 'Prisma', 'Rubi'];
export const botName = m => { const used = new Set([...m.players.values()].map(p => p.name)), f = NAMES.filter(n => !used.has(n + ' (bot)')); return f[Math.floor(m.rng() * f.length)] + ' (bot)'; };

export class BotBrain {
  constructor(m, p) { this.m = m; this.p = p; this.skill = 0.45 + m.rng() * 0.4; this.path = null; this.repath = 0; this.look = 0; this.target = null; this.strafe = 1; this.strafeT = 0; this.err = { x: 0, y: 0, t: 0 }; this.react = 0; this.stuck = 0; this.last = { x: 0, z: 0 }; this.goalJ = [0, 0]; this.goal = null; }
  think(dt) {
    const { m, p } = this, st = p.st, r = m.rng, c = p.cmd = { b: 0, mx: 0, mz: 0, yaw: st.yaw, pitch: st.pitch };
    if (m.phase !== 'play') return;
    if ((this.look -= dt) <= 0) { this.look = 0.2 + r() * 0.15; this.pick(); }
    let t = this.target; if (t && !(t.tall ? t.life > 0 && t.hp > 0 : m.alive(t))) t = this.target = null;
    const seen = t && this.canSee, range = p.def.ai.range;
    // destino: cura se estiver ferido, senão o objetivo; corpo a corpo persegue o alvo
    if ((this.repath -= dt) <= 0) { this.repath = 1 + r(); this.goalJ = [(r() - 0.5) * 9, (r() - 0.5) * 9]; this.plan(seen ? t : null); }
    let wx = 0, wz = 0; const d = t ? dist2(st, t.st) : 99;
    const O = this.goal ||= m.mode.goal(m, p), wide = Math.min(1, O.r / 7.5), onPoint = dist2(st, O) < O.r * 0.87 && Math.abs(st.y - O.y) < 1.6;
    if (seen && !O.rush && (range[1] < 5 ? d < 9 : onPoint || d < range[0])) {
      const dx = (t.st.x - st.x) / d, dz = (t.st.z - st.z) / d; if ((this.strafeT -= dt) <= 0) { this.strafeT = 0.5 + r(); this.strafe = r() < 0.5 ? -1 : 1; }
      const f = d > range[1] ? 1 : d < range[0] || p.reload > 0 && d < range[1] ? -0.9 : 0, s = range[1] < 5 ? 0.25 : 0.9; wx = dx * f - dz * this.strafe * s; wz = dz * f + dx * this.strafe * s;
      const ex = st.x + wx * 2.2, ez = st.z + wz * 2.2; if (!(groundAt(m.map, ex, ez, st.y + 0.6) > st.y - 6)) { this.strafe *= -1; wx = O.x - st.x; wz = O.z - st.z; }   // não recua para o vazio
      if (r() < 0.006) c.b |= BTN.JUMP;
    } else if (this.path?.length) {
      const n = this.path[0]; if (dist2(st, n) < 1.1) { this.path.shift(); if (this.path.length > 1 && st.ground) this.path = smooth(m.map, st, this.path, 4); } wx = n.x - st.x; wz = n.z - st.z;
    } else if (!onPoint || !seen) { wx = O.x + this.goalJ[0] * 0.8 * wide - st.x; wz = O.z + this.goalJ[1] * 0.8 * wide - st.z; if (Math.hypot(wx, wz) < 1) wx = wz = 0; }
    // mira
    let yaw = Math.hypot(wx, wz) > 0.2 ? Math.atan2(wx, wz) : st.yaw, pitch = 0;
    if (seen) {
      const pr = p.def.primary, lead = pr.speed ? d / pr.speed * (0.5 + this.skill * 0.5) : 0;
      if ((this.err.t -= dt) <= 0) { const e = (1.15 - this.skill) * 0.085; this.err = { x: (r() - 0.5) * 2 * e, y: (r() - 0.5) * e, t: 0.3 + r() * 0.35 }; }
      const { pivot } = cameraRay(st), tx = t.st.x + t.st.vx * lead - pivot.x, ty = t.st.y + 1.05 - pivot.y, tz = t.st.z + t.st.vz * lead - pivot.z;
      yaw = Math.atan2(tx, tz) + this.err.x; pitch = Math.atan2(ty, Math.hypot(tx, tz)) + this.err.y;
    }
    const turn = (seen ? 7 : 5) * dt * (0.6 + this.skill); c.yaw = wrapAngle(st.yaw + clamp(wrapAngle(yaw - st.yaw), -turn, turn)); c.pitch = clamp(st.pitch + clamp(pitch - st.pitch, -turn, turn), -1.2, 1.2);
    const L = Math.hypot(wx, wz); if (L > 0.15) { wx /= L; wz /= L; const s = Math.sin(c.yaw), k = Math.cos(c.yaw); c.mz = wx * s + wz * k; c.mx = -wx * k + wz * s; }
    // preso em algum canto: pula e refaz o caminho
    if ((this.stuckT = (this.stuckT || 0) + dt) > 0.6) { if (L > 0.15 && Math.hypot(st.x - this.last.x, st.z - this.last.z) < 0.5) { this.stuck++; c.b |= BTN.JUMP; this.strafe *= -1; if (this.stuck > 2) { this.repath = 0; this.stuck = 0; } } else this.stuck = 0; this.last = { x: st.x, z: st.z }; this.stuckT = 0; }
    // ataque e habilidades
    this.react = seen ? this.react + dt : 0; const aimed = seen && Math.abs(wrapAngle(yaw - c.yaw)) < 0.14;
    if (aimed && this.react > 0.45 - this.skill * 0.3) {
      if (d < (p.def.primary.range || p.def.primary.speed * p.def.primary.life * 0.8)) c.b |= BTN.PRIMARY;
      this.useSkills(c, t, d);
    }
    if (p.def.abilities[0].ai === 'fly') this.fly(c, seen, d, dist2(st, O) < O.r);
    else if (p.hp < p.def.health * 0.35 && p.def.abilities[0].ai === 'escape' && this.m.time - p.lastHurt < 0.6) { c.b |= BTN.A1; c.mz = -1; c.mx = 0; }
    else if (p.def.abilities[0].ai === 'mobility' && (seen && d > 5 && d < 15 && range[1] < 5 || p.def.role === 'duelist' && m.time - p.lastHurt < 0.3 && p.hp < p.def.health * 0.5) && r() < 0.05) c.b |= BTN.A1;
  }
  /** Voa para encurtar caminho ou brigar de cima, com vida de sobra e ninguém batendo. Desce no objetivo (no ar não conta) e ao apanhar, porque no ar todo golpe pesa mais. */
  fly(c, seen, d, onPoint) {
    const { m, p } = this, k = p.hp / p.def.health, calm = m.time - p.lastHurt, close = p.def.ai.range[1] < 5, r = m.rng;
    if (!flying(p.st, p.def)) { if (!onPoint && p.st.mobCd <= 0 && k > 0.7 && calm > 1.5 && (seen ? close ? d > 6 && d < 20 : d > 12 : this.path?.length > 8) && r() < 0.03) c.b |= BTN.A1; return; }
    if (onPoint || calm < 0.5 && k < 0.8 || close && seen && d < 5) { if (!p.st.a1Held) c.b |= BTN.A1; }
    else if (!close && seen && p.st.y < groundAt(m.map, p.st.x, p.st.z, p.st.y) + 2 + this.skill * 3) c.b |= BTN.JUMP;
  }
  useSkills(c, t, d) {
    const { p, m } = this; if (m.rng() > 0.05 + this.skill * 0.05) return;
    p.def.abilities.forEach((ab, i) => {
      if (!i || (ab.ultimate ? p.ult < 100 : p.cds[i] > 0)) return;
      if (ab.ai === 'marks') { let n = 0; for (const e of m.enemiesOf(p)) n += e.marks.get(p.id)?.n || 0; if (n >= (ab.ultimate ? 5 : 3)) c.b |= ABILITY_BTN[i]; return; }
      if (ab.ai.support) { if (m.alliesOf(p).filter(a => dist2(a.st, p.st) < ab.ai.support && a.hp < a.def.health * 0.7).length) c.b |= ABILITY_BTN[i]; return; }
      if (ab.ai.hurt && m.time - p.lastHurt > 0.8) return;
      if (d < ab.ai.range[0] || d > ab.ai.range[1] || p.hp < p.def.health * (ab.ai.safe || 0)) return;
      if (ab.ultimate) { const near = m.enemiesOf(p).filter(e => dist2(e.st, t.st) < 7).length; if (near < 2 && m.rng() > 0.05) return; }
      c.b |= ABILITY_BTN[i];
    });
  }
  pick() {
    const { m, p } = this; let b = null, bs = 1e9; this.canSee = false;
    for (const e of m.enemiesOf(p)) { const d = dist2(p.st, e.st); if (d > 38 || m.invulnerable(e) || m.cloaked(e) && d > 4) continue; const v = lineOfSight(m.map, { x: p.st.x, y: p.st.y + PLAYER.eye, z: p.st.z }, { x: e.st.x, y: e.st.y + 1.2, z: e.st.z }); const s = d + (v ? 0 : 60) + e.hp / e.def.health * 6 - (e === this.target ? 4 : 0) - (e.cast?.ab.vow ? 14 : 0); if (s < bs) { bs = s; b = e; this.canSee = v; } }   // quem está em pleno ritual vira prioridade
    for (const e of m.entities) if (e.tall && e.hp > 0 && e.team !== p.team) { const d = dist2(p.st, e); if (d > 38) continue; const v = lineOfSight(m.map, { x: p.st.x, y: p.st.y + PLAYER.eye, z: p.st.z }, { x: e.x, y: e.y + 2, z: e.z }), s = d + (v ? 5 : 60) - (e === this.target ? 4 : 0); if (s < bs) { bs = s; b = e; this.canSee = v; } }
    if (b !== this.target) this.react = 0; this.target = b;
  }
  plan(t) {
    const { m, p } = this; const O = this.goal = m.mode.goal(m, p), wide = Math.min(1, O.r / 7.5); let g = { x: O.x + this.goalJ[0] * 0.5 * wide, z: O.z + this.goalJ[1] * 0.5 * wide, y: O.y };
    if (p.hp < p.def.health * 0.4 && !O.rush) { let bd = 30; m.map.packs.forEach((k, i) => { const d = dist2(k, p.st); if (!(m.packs[i] > 0) && d < bd) { bd = d; g = { ...k, exact: true }; } }); }
    else if (t && !O.rush && p.def.ai.range[1] < 5) g = t.st;
    if (dist2(g, p.st) < Math.min(5, O.r) && Math.abs(g.y - p.st.y) < 1.6 && !g.exact) { this.path = null; return; }
    this.path = navOf(m.map).path(p.st, g); if (this.path) { this.path = p.st.ground ? smooth(m.map, p.st, this.path) : this.path; if (g.exact) this.path.push(g); }
  }
}
export { DT };
