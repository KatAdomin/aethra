// Adversários e aliados controlados pelo computador: usam os mesmos comandos de um jogador.
import { BTN, ABILITY_BTN, DT, PLAYER } from '../config.js';
import { wrapAngle, clamp, dist2 } from '../math.js';
import { stepMove, newMoveState, lineOfSight, cameraRay, groundAt } from '../physics.js';

const NAMES = ['Aurora', 'Brisa', 'Cobalto', 'Delta', 'Eco', 'Faísca', 'Granito', 'Horizonte', 'Íris', 'Jade', 'Lince', 'Maré', 'Nimbo', 'Orla', 'Prisma', 'Rubi'];
export const botName = m => { const used = new Set([...m.players.values()].map(p => p.name)), f = NAMES.filter(n => !used.has(n + ' (bot)')); return f[Math.floor(m.rng() * f.length)] + ' (bot)'; };

/** Grafo de navegação: liga dois pontos se um corpo consegue andar em linha reta entre eles. */
const graphs = new Map();
export function navGraph(map) {
  if (graphs.has(map.id)) return graphs.get(map.id);
  const def = { speed: 6.5, jump: 8, abilities: [{ cooldown: 1 }] };
  const top = (x, z, lim = 99) => { let y = -99; for (const s of map.solids) if (s.mat !== 'clip' && s.y0 <= lim && (s.t === 'r' || s.y1 <= lim + 0.6) && (s.t !== 'c' ? x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 : Math.hypot(x - s.x, z - s.z) < s.r)) y = Math.max(y, s.t === 'r' ? s.y0 + (s.y1 - s.y0) * (s.up > 0 ? (x - s.x0) / (s.x1 - s.x0) : 1 - (x - s.x0) / (s.x1 - s.x0)) : s.y1); return y; };
  const N = map.nodes.map(([x, z, y]) => ({ x, z, y: top(x, z, y), e: [] }));
  const walk = (a, b) => {
    const x0 = Math.min(a.x, b.x) - 2, x1 = Math.max(a.x, b.x) + 2, z0 = Math.min(a.z, b.z) - 2, z1 = Math.max(a.z, b.z) + 2, near = { ...map, solids: map.solids.filter(s => s.t === 'c' ? s.x + s.r > x0 && s.x - s.r < x1 && s.z + s.r > z0 && s.z - s.r < z1 : s.x1 > x0 && s.x0 < x1 && s.z1 > z0 && s.z0 < z1) };   // só o que está perto do trecho
    const st = Object.assign(newMoveState(), { x: a.x, y: a.y, z: a.z, ground: 1 }), d = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
    for (let i = 0; i < d / 6.5 * 30 * 1.25 + 8; i++) { stepMove(st, { b: 0, mx: 0, mz: 1, yaw, pitch: 0 }, def, near, 1 / 30); if (Math.hypot(st.x - b.x, st.z - b.z) < 0.7) return Math.abs(st.y - b.y) < 0.7; }
    return false;
  };
  N.forEach((a, i) => N.forEach((b, j) => { const d = Math.hypot(a.x - b.x, a.z - b.z); if (i !== j && d < 14 && walk(a, b)) a.e.push([j, d]); }));
  graphs.set(map.id, N); return N;
}
export function findPath(N, from, to) {
  const near = (p, any) => { let b = 0, bd = 1e9; N.forEach((n, i) => { const d = Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 4; if (d < bd && (any || n.e.length)) { bd = d; b = i; } }); return b; };
  const s = near(from), g = near(to), cost = new Map([[s, 0]]), prev = new Map(), open = new Set([s]);
  while (open.size) {
    let c = -1, bf = 1e9; for (const i of open) { const f = cost.get(i) + Math.hypot(N[i].x - N[g].x, N[i].z - N[g].z); if (f < bf) { bf = f; c = i; } }
    if (c === g) { const o = [g]; while (prev.has(o[0])) o.unshift(prev.get(o[0])); return o.map(i => N[i]); }
    open.delete(c); for (const [j, d] of N[c].e) { const k = cost.get(c) + d; if (k < (cost.get(j) ?? 1e9)) { cost.set(j, k); prev.set(j, c); open.add(j); } }
  }
  return null;
}

export class BotBrain {
  constructor(m, p) { this.m = m; this.p = p; this.skill = 0.45 + m.rng() * 0.4; this.path = null; this.repath = 0; this.look = 0; this.target = null; this.strafe = 1; this.strafeT = 0; this.err = { x: 0, y: 0, t: 0 }; this.react = 0; this.stuck = 0; this.last = { x: 0, z: 0 }; this.goalJ = [0, 0]; this.goal = null; }
  think(dt) {
    const { m, p } = this, st = p.st, r = m.rng, c = p.cmd = { b: 0, mx: 0, mz: 0, yaw: st.yaw, pitch: st.pitch };
    if (m.phase !== 'play') return;
    if ((this.look -= dt) <= 0) { this.look = 0.2 + r() * 0.15; this.pick(); }
    let t = this.target; if (t && !m.alive(t)) t = this.target = null;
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
      const n = this.path[0]; if (dist2(st, n) < 1.1) this.path.shift(); wx = n.x - st.x; wz = n.z - st.z;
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
    if (p.hp < p.def.health * 0.35 && p.def.abilities[0].ai === 'escape' && this.m.time - p.lastHurt < 0.6) { c.b |= BTN.A1; c.mz = -1; c.mx = 0; }
    else if (p.def.abilities[0].ai === 'mobility' && (seen && d > 5 && d < 15 && range[1] < 5 || p.def.role === 'duelist' && m.time - p.lastHurt < 0.3 && p.hp < p.def.health * 0.5) && r() < 0.05) c.b |= BTN.A1;
  }
  useSkills(c, t, d) {
    const { p, m } = this; if (m.rng() > 0.05 + this.skill * 0.05) return;
    p.def.abilities.forEach((ab, i) => {
      if (!i || (ab.ultimate ? p.ult < 100 : p.cds[i] > 0)) return;
      if (ab.ai === 'marks') { let n = 0; for (const e of m.enemiesOf(p)) n += e.marks.get(p.id)?.n || 0; if (n >= (ab.ultimate ? 5 : 3)) c.b |= ABILITY_BTN[i]; return; }
      if (ab.ai.support) { if (m.alliesOf(p).filter(a => dist2(a.st, p.st) < ab.ai.support && a.hp < a.def.health * 0.7).length) c.b |= ABILITY_BTN[i]; return; }
      if (ab.ai.hurt && m.time - p.lastHurt > 0.8) return;
      if (d < ab.ai.range[0] || d > ab.ai.range[1]) return;
      if (ab.ultimate) { const near = m.enemiesOf(p).filter(e => dist2(e.st, t.st) < 7).length; if (near < 2 && m.rng() > 0.05) return; }
      c.b |= ABILITY_BTN[i];
    });
  }
  pick() {
    const { m, p } = this; let b = null, bs = 1e9; this.canSee = false;
    for (const e of m.enemiesOf(p)) { const d = dist2(p.st, e.st); if (d > 38 || m.invulnerable(e) || m.cloaked(e) && d > 4) continue; const v = lineOfSight(m.map, { x: p.st.x, y: p.st.y + PLAYER.eye, z: p.st.z }, { x: e.st.x, y: e.st.y + 1.2, z: e.st.z }); const s = d + (v ? 0 : 60) + e.hp / e.def.health * 6 - (e === this.target ? 4 : 0); if (s < bs) { bs = s; b = e; this.canSee = v; } }
    if (b !== this.target) this.react = 0; this.target = b;
  }
  plan(t) {
    const { m, p } = this; const O = this.goal = m.mode.goal(m, p), wide = Math.min(1, O.r / 7.5); let g = { x: O.x + this.goalJ[0] * 0.5 * wide, z: O.z + this.goalJ[1] * 0.5 * wide, y: O.y };
    if (p.hp < p.def.health * 0.4 && !O.rush) { let bd = 22; m.map.packs.forEach((k, i) => { const d = dist2(k, p.st); if (!(m.packs[i] > 0) && d < bd) { bd = d; g = { ...k, exact: true }; } }); }
    else if (t && !O.rush && p.def.ai.range[1] < 5) g = t.st;
    if (dist2(g, p.st) < Math.min(5, O.r) && Math.abs(g.y - p.st.y) < 1.6 && !g.exact) { this.path = null; return; }
    this.path = findPath(navGraph(m.map), p.st, g); if (this.path) { if (this.path.length > 1 && dist2(p.st, this.path[1]) < dist2(this.path[0], this.path[1]) + 0.5) this.path.shift(); if (g.exact) this.path.push(g); }
  }
}
export { DT };
