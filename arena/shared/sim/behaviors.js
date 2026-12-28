// Comportamentos das habilidades. Cada um recebe só parâmetros vindos da definição do personagem,
// então qualquer personagem pode usar qualquer comportamento em qualquer espaço.
import { PLAYER } from '../config.js';
import { r2, clamp, aimDir } from '../math.js';
import { raycast, groundAt, lineOfSight, pushOut } from '../physics.js';
import { rayPlayer } from './match.js';

const chest = p => ({ x: p.st.x, y: p.st.y + 1.1, z: p.st.z });
const at = p => [r2(p.x), r2(p.y), r2(p.z)];

/** Inimigos num cone à frente do jogador, sem parede no meio. */
function inCone(m, p, range, angle) {
  const d = aimDir(p.st.yaw, clamp(p.st.pitch, -0.7, 0.7)), c = Math.cos(angle * Math.PI / 180);
  return m.enemiesOf(p).filter(e => {
    const x = e.st.x - p.st.x, y = e.st.y - p.st.y, z = e.st.z - p.st.z, L = Math.hypot(x, y, z);
    return L < range + PLAYER.radius && (L < 1.1 || (x * d.x + y * d.y + z * d.z) / L > c) && m.sees(p, e);
  });
}
function inSphere(m, p, c, r) { return m.enemiesOf(p).filter(e => Math.hypot(e.st.x - c.x, e.st.y + 0.9 - c.y, e.st.z - c.z) < r + PLAYER.radius); }
const away = (c, e, f, lift) => [e.st.x - c.x || 0.01, e.st.z - c.z, f, lift];
const hitSummons = (m, p, c, r, dmg) => { for (const e of m.entities) if (e.hp && e.team !== p.team && Math.hypot(e.x - c.x, e.y + 0.5 - c.y, e.z - c.z) < r + 0.6) hurtSummon(m, p, e, dmg); };
function hurtSummon(m, p, e, dmg) { e.hp -= dmg; m.emit('hit', p.id, 0, r2(e.x), r2(e.y + 0.6), r2(e.z)); if (e.hp <= 0) e.life = 0; }

function launch(m, p, ab, slot, dir, o) {
  const q = { id: m.nextId++, owner: p, team: p.team, ab, slot, x: o.x, y: o.y, z: o.z, dx: dir.x, dy: dir.y, dz: dir.z, life: ab.life, hit: ab.pierce ? new Set() : null };
  m.projectiles.push(q); m.emit('ps', q.id, p.id, slot, ...at(o), r2(dir.x * ab.speed), r2(dir.y * ab.speed), r2(dir.z * ab.speed)); return q;
}

export const BEHAVIORS = {
  projectile: { fire(m, p, ab, slot) { const o = m.muzzle(p, ab.hand), d = m.aimFrom(p, o); launch(m, p, ab, slot, d, o); } },

  volley: {
    fire(m, p, ab, slot) {
      const o = m.muzzle(p, 1), d = m.aimFrom(p, o), yaw = Math.atan2(d.x, d.z), pitch = Math.asin(clamp(d.y, -1, 1));
      for (let i = 0; i < ab.count; i++) launch(m, p, ab, slot, aimDir(yaw + (i - (ab.count - 1) / 2) * ab.spread * Math.PI / 180, pitch), o);
    },
  },

  melee: {
    fire(m, p, ab, slot) {
      const n = p.combo, dmg = ab.combo[n % ab.combo.length], last = n % ab.combo.length === ab.combo.length - 1, haste = p.empower?.haste || 1;
      if (p.st.ground && p.cmd.mz >= 0) { p.st.vx += Math.sin(p.st.yaw) * ab.lunge; p.st.vz += Math.cos(p.st.yaw) * ab.lunge; }
      m.after(ab.hitDelay / haste, () => {
        if (!m.alive(p)) return; const c = chest(p);
        for (const e of inCone(m, p, ab.range, ab.angle)) { m.damage(p, e, dmg, last ? { knock: away(c, e, ab.knock, 2.5) } : {}); m.emit('hit', p.id, slot, ...at(chest(e))); }
        hitSummons(m, p, { x: c.x + Math.sin(p.st.yaw) * 1.6, y: c.y, z: c.z + Math.cos(p.st.yaw) * 1.6 }, 1.8, dmg);
      });
    },
  },

  coneBlast: {
    fire(m, p, ab, slot) {
      const c = chest(p); m.emit('fx', slot, p.id, ...at(c), r2(p.st.yaw), r2(p.st.pitch));
      for (const e of inCone(m, p, ab.range, ab.angle)) m.damage(p, e, ab.damage, { knock: away(c, e, ab.knock, ab.lift) });
      hitSummons(m, p, c, ab.range * 0.7, ab.damage);
    },
  },

  pullField: {
    fire(m, p, ab, slot) {
      const o = m.muzzle(p), a = m.aimFrom(p, o), L = Math.min(a.L, ab.range);
      const q = launch(m, p, { ...ab, damage: 0, life: L / ab.speed, radius: 0.35 }, slot, a, o);
      q.end = c => { const y = Math.max(c.y, groundAt(m.map, c.x, c.z, c.y) + 1); m.entities.push({ id: m.nextId++, kind: 'pull', owner: p.id, team: p.team, ab, slot, x: c.x, y, z: c.z, life: ab.duration, t: 0 }); };
    },
  },

  piercingSphere: {
    fire(m, p, ab, slot) { const o = m.muzzle(p), d = m.aimFrom(p, o); launch(m, p, { ...ab, pierce: true, ghost: true }, slot, d, { x: o.x + d.x * 2, y: o.y + d.y * 2 + 0.3, z: o.z + d.z * 2 }); },
  },

  slam: {
    fire(m, p, ab, slot) {
      const c = { x: p.st.x, y: p.st.y + 0.6, z: p.st.z }; m.emit('fx', slot, p.id, ...at(p.st), 0, 0); p.shield = Math.max(p.shield, ab.shield);
      for (const e of inSphere(m, p, c, ab.radius)) if (Math.abs(e.st.y - p.st.y) < 2.6) m.damage(p, e, ab.damage, { knock: away(c, e, 4, ab.lift) });
      hitSummons(m, p, c, ab.radius, ab.damage);
    },
  },

  echoStrike: {
    fire(m, p, ab, slot) {
      const hits = inCone(m, p, ab.range, ab.angle), d = aimDir(p.st.yaw, 0), front = { x: p.st.x + d.x * 2, y: p.st.y + 1.1, z: p.st.z + d.z * 2 };
      p.st.vx += d.x * 5; p.st.vz += d.z * 5; m.emit('fx', slot, p.id, ...at(front), 0, 0);
      for (const e of hits) { m.damage(p, e, ab.damage); m.emit('hit', p.id, slot, ...at(chest(e))); }
      hitSummons(m, p, front, 2.2, ab.damage);
      m.after(ab.delay, () => {                                      // o segundo impacto acompanha quem levou o primeiro
        if (!hits.length) { m.emit('fx', slot, p.id, ...at(front), 1, 0); return; }
        for (const e of hits) if (m.alive(e)) { m.emit('fx', slot, p.id, ...at(chest(e)), 1, 0); m.damage(p, e, ab.echoDamage, { stun: ab.stun, knock: away(p.st, e, 8, 3), crit: 1 }); }
      });
    },
  },

  empower: { fire(m, p, ab, slot) { p.empower = { t: ab.duration, speed: ab.speed, haste: ab.haste, power: ab.power, lifesteal: ab.lifesteal }; m.heal(p, p, ab.heal); m.emit('fx', slot, p.id, ...at(p.st), 0, 0); } },

  summon: {
    fire(m, p, ab, slot) {
      m.entities = m.entities.filter(e => !(e.owner === p.id && e.kind === 'hound'));
      const x = p.st.x + Math.sin(p.st.yaw) * 1.4, z = p.st.z + Math.cos(p.st.yaw) * 1.4, y = Math.max(groundAt(m.map, x, z, p.st.y + 0.6), p.st.y - 2);
      m.entities.push({ id: m.nextId++, kind: 'hound', owner: p.id, team: p.team, ab, slot, x, y, z, yaw: p.st.yaw, vy: 0, life: ab.duration, hp: ab.health, t: 0.4 });
    },
  },

  groundBurst: {
    fire(m, p, ab, slot) {
      const a = m.aimPoint(p, 60), o = p.st; let dx = a.x - o.x, dz = a.z - o.z; const L = Math.hypot(dx, dz), k = L > ab.range ? ab.range / L : 1;
      const x = o.x + dx * k, z = o.z + dz * k; let y = groundAt(m.map, x, z, Math.max(a.y + 0.3, o.y)); if (y < -5) y = o.y;
      m.emit('fx', slot, p.id, r2(x), r2(y), r2(z), 0, 0);
      m.after(ab.delay, () => {
        m.emit('fx', slot, p.id, r2(x), r2(y), r2(z), 1, 0);
        for (const e of m.enemiesOf(p)) if (Math.hypot(e.st.x - x, e.st.z - z) < ab.radius + 0.3 && Math.abs(e.st.y - y) < 2.2) m.damage(p, e, ab.damage, { root: ab.root });
        hitSummons(m, p, { x, y, z }, ab.radius, ab.damage);
      });
    },
  },

  zone: { fire(m, p, ab, slot) { m.entities.push({ id: m.nextId++, kind: 'zone', owner: p.id, team: p.team, ab, slot, x: p.st.x, y: Math.max(groundAt(m.map, p.st.x, p.st.z, p.st.y), p.st.y - 4), z: p.st.z, life: ab.duration, t: 0 }); } },

  detonate: {
    targets: (m, p, ab) => m.enemiesOf(p).filter(e => e.marks.has(p.id) && Math.hypot(e.st.x - p.st.x, e.st.z - p.st.z) < ab.range),
    ready(m, p, ab) { return this.targets(m, p, ab).length > 0 || m.entities.some(e => e.kind === 'nail' && e.owner === p.id); },
    fire(m, p, ab, slot) {
      for (const e of this.targets(m, p, ab)) { const n = e.marks.get(p.id).n; e.marks.delete(p.id); m.emit('fx', slot, p.id, ...at(chest(e)), n, 0); m.damage(p, e, ab.base + ab.perMark * n, { crit: n >= 4 }); }
      for (const q of m.entities) if (q.kind === 'nail' && q.owner === p.id) {
        q.life = 0; m.emit('fx', slot, p.id, ...at(q), 1, 0);
        for (const e of inSphere(m, p, q, ab.radius)) m.damage(p, e, ab.embedDamage, { knock: away(q, e, 5, 3) });
      }
    },
  },

  resonance: {
    fire(m, p, ab, slot) {
      m.emit('fx', slot, p.id, ...at(chest(p)), 0, 0);
      for (const e of m.enemiesOf(p)) {
        const k = e.marks.get(p.id); if (!k || Math.hypot(e.st.x - p.st.x, e.st.z - p.st.z) > ab.range) continue;
        const n = k.n; e.marks.delete(p.id); m.emit('fx', slot, p.id, ...at(chest(e)), n, 1); m.damage(p, e, ab.base + ab.perMark * n, { stun: ab.stun, crit: 1 });
      }
    },
  },
};

// -------------------------------------------------------------------- projéteis
export function stepProjectiles(m, dt) {
  for (const q of m.projectiles) {
    const ab = q.ab, L = Math.min(ab.speed * dt, ab.speed * Math.max(q.life, 0)), d = { x: q.dx, y: q.dy, z: q.dz }, o = { x: q.x, y: q.y, z: q.z };
    q.life -= dt; let wall = ab.ghost ? L + 1 : raycast(m.map, o, d, L), end = null, target = null;
    if (ab.damage) {
      let best = Math.min(L, wall) + 0.02;
      for (const e of m.enemiesOf(q.owner)) {
        if (q.hit?.has(e.id) || m.invulnerable(e)) continue;
        if (ab.pierce) { const mx = q.x + d.x * L / 2, my = q.y + d.y * L / 2, mz = q.z + d.z * L / 2; if (Math.hypot(e.st.x - mx, e.st.y + 0.9 - my, e.st.z - mz) < ab.radius + 0.8) { q.hit.add(e.id); m.damage(q.owner, e, ab.damage, { knock: [d.x, d.z, 6, 4], crit: 1 }); } continue; }
        const t = rayPlayer(o, d, e, ab.radius); if (t !== null && t <= best) { best = t; target = e; }
      }
      for (const e of m.entities) if (e.hp > 0 && e.team !== q.team) {
        const cx = e.x - o.x, cy = e.y + 0.55 - o.y, cz = e.z - o.z, t = clamp(cx * d.x + cy * d.y + cz * d.z, 0, best);
        if (Math.hypot(cx - d.x * t, cy - d.y * t, cz - d.z * t) < 0.6 + ab.radius) { if (ab.pierce) hurtSummon(m, q.owner, e, ab.damage); else { best = t; target = e; } }
      }
      if (target) {
        end = { x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best };
        if (target.kind) hurtSummon(m, q.owner, target, ab.damage);
        else m.damage(q.owner, target, ab.damage, { mark: ab.mark, knock: ab.knock ? [d.x, d.z, ab.knock] : null });
      }
    }
    if (!end && wall < L) {
      end = { x: o.x + d.x * wall, y: o.y + d.y * wall, z: o.z + d.z * wall };
      if (ab.embed) {
        const mine = m.entities.filter(e => e.kind === 'nail' && e.owner === q.owner.id); if (mine.length >= ab.embed) mine[0].life = 0;
        m.entities.push({ id: m.nextId++, kind: 'nail', owner: q.owner.id, team: q.team, x: end.x, y: end.y, z: end.z, yaw: Math.atan2(d.x, d.z), life: 9, ab });
      }
    }
    if (end) { q.life = -1; Object.assign(q, end); m.emit('pe', q.id, ...at(end), target ? 1 : 0); }
    else { q.x += d.x * L; q.y += d.y * L; q.z += d.z * L; if (q.life <= 0) m.emit('pe', q.id, ...at(q), 0); }
    if (q.life <= 0) q.end?.({ x: q.x, y: q.y, z: q.z });
  }
  m.projectiles = m.projectiles.filter(q => q.life > 0);
}

// -------------------------------------------------------------------- zonas e invocações
const STEP = {
  pull(m, e, dt, owner) {
    const ab = e.ab; e.t -= dt; const tick = e.t <= 0; if (tick) e.t += ab.every;
    for (const t of inSphere(m, owner, e, ab.radius)) {
      if (m.invulnerable(t)) continue; const dx = e.x - t.st.x, dy = e.y - 0.9 - t.st.y, dz = e.z - t.st.z, L = Math.hypot(dx, dy, dz) || 1, k = ab.force * dt * Math.min(1, L / 1.5);
      t.st.vx += dx / L * k * 3; t.st.vz += dz / L * k * 3; if (dy > 0.3) { t.st.vy += dy / L * k * 1.6 + 23 * dt * 0.5; t.st.ground = 0; }
      if (tick) m.damage(owner, t, ab.damage);
    }
  },
  zone(m, e, dt, owner) {
    const ab = e.ab, inside = p => Math.hypot(p.st.x - e.x, p.st.z - e.z) < ab.radius && Math.abs(p.st.y - e.y) < 4; e.t -= dt; const tick = e.t <= 0; if (tick) e.t += ab.every;
    for (const p of m.players.values()) if (!(p.dead > 0) && inside(p)) {
      if (p.team !== e.team) { p.st.slow = Math.max(p.st.slow, ab.slow); if (tick) m.damage(owner, p, ab.damage); }
      else if (tick) m.heal(owner, p, ab.heal);
    }
  },
  hound(m, e, dt, owner) {
    const ab = e.ab; let best = null, bd = ab.sight;
    for (const t of m.enemiesOf(owner)) { if (m.invulnerable(t)) continue; const d = Math.hypot(t.st.x - e.x, t.st.z - e.z) + Math.abs(t.st.y - e.y) * 3; if (d < bd) { bd = d; best = t; } }
    const g = best ? best.st : owner.st, dx = g.x - e.x, dz = g.z - e.z, L = Math.hypot(dx, dz) || 1, stop = best ? 1.2 : 3; e.t -= dt;
    if (L > stop) {
      const px = e.x, pz = e.z; e.x += dx / L * ab.speed * dt; e.z += dz / L * ab.speed * dt; if (pushOut(m.map, e, 0.45, 1)) { // contorna obstáculos deslizando de lado
        if (Math.hypot(e.x - px, e.z - pz) < ab.speed * dt * 0.4) { e.side = e.side || (m.rng() < 0.5 ? 1 : -1); e.x += -dz / L * ab.speed * dt * e.side; e.z += dx / L * ab.speed * dt * e.side; pushOut(m.map, e, 0.45, 1); } } else e.side = 0;
      e.yaw = Math.atan2(dx, dz);
    }
    const y = groundAt(m.map, e.x, e.z, e.y + 0.2); e.vy -= 23 * dt; e.y += e.vy * dt; if (e.y <= y) { e.y = y; e.vy = 0; } if (e.y < -10) e.life = 0;
    if (best && L < ab.range && Math.abs(g.y - e.y) < 1.8 && e.t <= 0) { e.t = ab.every; m.damage(owner, best, ab.damage); m.emit('fx', e.slot, owner.id, r2(e.x), r2(e.y), r2(e.z), 1, e.id); }
  },
  nail() {},
};
export function stepEntities(m, dt) {
  for (const e of m.entities) { const owner = m.players.get(e.owner); if (!owner) { e.life = 0; continue; } e.life -= dt; if (e.life > 0) STEP[e.kind](m, e, dt, owner); }
  if (m.entities.some(e => e.life <= 0)) { for (const e of m.entities) if (e.life <= 0) m.emit('ee', e.id); m.entities = m.entities.filter(e => e.life > 0); }
}
export { lineOfSight };
