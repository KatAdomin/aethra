// Comportamentos das habilidades. Cada um recebe só parâmetros vindos da definição do personagem,
// então qualquer personagem pode usar qualquer comportamento em qualquer espaço.
import { perk } from './passives.js';
import { PLAYER } from '../config.js';
import { r2, clamp, aimDir } from '../math.js';
import { raycast, groundAt, lineOfSight, pushOut, cameraRay } from '../physics.js';
import { rayPlayer } from './match.js';
import { chest, at, inCone, inSphere, near, away, hitSummons, hurtSummon, launch, groundTarget, dragTo, effects, strip, setback, quench } from './common.js';
import { ARTS, ART_STEPS } from './arts.js';
import { FEATS, FEAT_STEPS } from './feats.js';

export const BEHAVIORS = {
  ...ARTS, ...FEATS,
  projectile: {
    fire(m, p, ab, slot) {
      if (ab.burst) { const { count, every } = ab.burst, one = { ...ab, burst: null }, { def } = p; for (let i = 1; i < count; i++) m.after(i * every, () => { if (m.alive(p) && p.def === def && !(p.stun > 0)) this.fire(m, p, one, slot); }); }
      if (ab.nth && p.combo === ab.nth.n - 1) ab = { ...ab, ...ab.nth.gains, damage: ab.damage * ab.nth.mult };
      const o = m.muzzle(p, ab.hand), d = m.aimFrom(p, o), F = slot ? null : p.empower?.fan; if (!F) { launch(m, p, ab, slot, d, o); return; }
      const yaw = Math.atan2(d.x, d.z), pitch = Math.asin(clamp(d.y, -1, 1)); for (let i = 0; i < F.count; i++) launch(m, p, { ...ab, damage: ab.damage * F.mult }, slot, aimDir(yaw + (i - (F.count - 1) / 2) * F.spread * Math.PI / 180, pitch), o);
    },
  },

  volley: {
    fire(m, p, ab, slot) {
      const o = m.muzzle(p, 1), d = m.aimFrom(p, o), yaw = Math.atan2(d.x, d.z), pitch = Math.asin(clamp(d.y, -1, 1));
      for (let i = 0; i < ab.count; i++) launch(m, p, ab, slot, aimDir(yaw + (i - (ab.count - 1) / 2) * ab.spread * Math.PI / 180, pitch), o);
    },
  },

  melee: {
    fire(m, p, ab, slot) {
      const n = p.combo, dmg = ab.combo[n % ab.combo.length], last = n % ab.combo.length === ab.combo.length - 1, haste = (p.empower?.haste || 1) * perk.haste(p);
      if (p.st.ground && p.cmd.mz >= 0) { p.st.vx += Math.sin(p.st.yaw) * ab.lunge; p.st.vz += Math.cos(p.st.yaw) * ab.lunge; }
      m.after(ab.hitDelay / haste, () => {
        if (!m.alive(p)) return; const c = chest(p);
        if (last && ab.wave) { const o = m.muzzle(p, 0); launch(m, p, ab.wave, slot, m.aimFrom(p, o), o); }
        const quake = p.empower?.quake, hits = inCone(m, p, ab.range + (p.empower?.reach || 0), ab.angle), loaded = hits.length && p.charge; if (loaded) p.charge = null;   // depois de uma troca de lugar
        if (quake) {                                                 // a força passa pelo chão e pega quem está em volta
          const q = { x: c.x + Math.sin(p.st.yaw) * 2.2, y: p.st.y + 0.6, z: c.z + Math.cos(p.st.yaw) * 2.2 }; m.emit('fx', 4, p.id, r2(q.x), r2(p.st.y), r2(q.z), 1, 0);
          for (const e of inSphere(m, p, q, quake.radius)) if (!hits.includes(e) && m.sees(p, e)) m.damage(p, e, quake.damage, { knock: away(q, e, 3, quake.lift) });
        }
        for (const e of hits) {
          const L = Math.hypot(e.st.x - p.st.x, e.st.z - p.st.z) / ab.range, spot = ab.ratio && (p.empower?.ratio || L > ab.ratio.from && L < ab.ratio.to), far = ab.tip && Math.hypot(e.st.x - p.st.x, e.st.z - p.st.z) > ab.tip.from, luck = ab.luck && m.lucky(p, ab.luck), back = ab.back && Math.sin(e.st.yaw) * (e.st.x - p.st.x) + Math.cos(e.st.yaw) * (e.st.z - p.st.z) > 0.5 * Math.hypot(e.st.x - p.st.x, e.st.z - p.st.z), mult = spot ? ab.ratio.mult : far ? ab.tip.mult : luck ? ab.luck.mult : loaded ? loaded.mult : back ? ab.back : 1;
          m.damage(p, e, dmg * mult, { crit: spot || luck || loaded || back || far && !last ? 1 : 0, basic: true, mark: ab.mark, knock: last || loaded ? away(c, e, ab.knock, 2.5) : null }); m.emit('hit', p.id, spot || luck || loaded ? 5 : slot, ...at(chest(e)));   // 5: golpe de sorte ou dobrado
        }
        hitSummons(m, p, { x: c.x + Math.sin(p.st.yaw) * 1.6, y: c.y, z: c.z + Math.cos(p.st.yaw) * 1.6 }, 1.8, dmg);
      });
    },
  },

  coneBlast: {
    fire(m, p, ab, slot) {
      const c = chest(p); m.emit('fx', slot, p.id, ...at(c), r2(p.st.yaw), r2(p.st.pitch));
      for (const e of inCone(m, p, ab.range, ab.angle)) { m.damage(p, e, ab.damage, effects(ab, { knock: away(c, e, ab.knock, ab.lift), crit: ab.ultimate ? 1 : 0 })); if (ab.stun) m.emit('hit', p.id, slot, ...at(chest(e))); }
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
      const { x, y, z } = groundTarget(m, p, ab.range);
      m.emit('fx', slot, p.id, r2(x), r2(y), r2(z), 0, 0);
      m.after(ab.delay, () => {
        m.emit('fx', slot, p.id, r2(x), r2(y), r2(z), 1, 0);
        if (ab.quench) quench(m, p, ab, { x, y, z });
        for (const e of m.enemiesOf(p)) if (Math.hypot(e.st.x - x, e.st.z - z) < ab.radius + 0.3 && Math.abs(e.st.y - y) < 2.2) { if (!m.invulnerable(e)) { if (ab.strip) strip(e); if (ab.setback) setback(e, ab.setback); } m.damage(p, e, ab.damage, effects(ab, { knock: ab.lift ? [e.st.x - x || 0.01, e.st.z - z, ab.knock || 0, ab.lift] : null })); }
        if (ab.heal) for (const a of m.alliesOf(p)) if (Math.hypot(a.st.x - x, a.st.z - z) < ab.radius + 0.3 && Math.abs(a.st.y - y) < 2.6) m.heal(p, a, ab.heal);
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

  /** Escudo e cura para quem usa e para os aliados em volta. */
  ward: {
    fire(m, p, ab, slot) {
      m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      for (const a of near(m, p, ab.radius)) { a.shield = Math.max(a.shield, ab.shield); m.heal(p, a, ab.heal); m.emit('fx', slot, p.id, ...at(a.st), 1, a.id); }
    },
  },

  hook: { fire(m, p, ab, slot) { const o = m.muzzle(p), d = m.aimFrom(p, o); launch(m, p, { ...ab, hook: !ab.zip, life: ab.range / ab.speed }, slot, d, o); } },

  guardian: {
    fire(m, p, ab, slot) {
      m.entities = m.entities.filter(e => !(e.owner === p.id && e.kind === 'guardian')); p.shield = Math.max(p.shield, ab.shield);
      m.entities.push({ id: m.nextId++, kind: 'guardian', owner: p.id, team: p.team, ab, slot, x: p.st.x - Math.sin(p.st.yaw) * 1.2, y: p.st.y, z: p.st.z - Math.cos(p.st.yaw) * 1.2, yaw: p.st.yaw, life: ab.duration, t: 0.5 });
    },
  },

  whirl: {
    fire(m, p, ab, slot) {
      p.parry = { t: ab.ticks * ab.every, r: ab.radius, slot }; m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      for (let i = 0; i < ab.ticks; i++) m.after(i * ab.every, () => {
        if (!m.alive(p)) return; const c = chest(p), end = i === ab.ticks - 1;
        for (const e of inSphere(m, p, c, ab.radius)) if (Math.abs(e.st.y - p.st.y) < 2.4 && m.sees(p, e)) { m.damage(p, e, ab.damage, effects(ab, end ? { knock: away(c, e, ab.knock, ab.lift) } : {})); m.emit('hit', p.id, slot, ...at(chest(e))); }
        hitSummons(m, p, c, ab.radius, ab.damage);
      });
    },
  },

  boomerang: {
    fire(m, p, ab, slot) { const o = m.muzzle(p), d = m.aimFrom(p, o); m.entities.push({ id: m.nextId++, kind: 'disc', owner: p.id, team: p.team, ab, slot, ...o, d, gone: 0, back: false, hit: new Set(), yaw: 0, life: 3 }); },
  },

  barrage: { fire(m, p, ab, slot) { const g = groundTarget(m, p, ab.range); m.emit('fx', slot, p.id, ...at(g), 0, 0); m.entities.push({ id: m.nextId++, kind: 'barrage', owner: p.id, team: p.team, ab, slot, ...g, life: ab.duration + ab.delay, t: ab.delay }); } },

  command: {
    fire(m, p, ab, slot) {
      const c = chest(p); m.emit('fx', slot, p.id, ...at({ ...c, y: c.y + 0.4 }), r2(p.st.yaw), r2(p.st.pitch));
      for (const e of inCone(m, p, ab.range, ab.angle)) { m.damage(p, e, ab.damage, { root: ab.root, mute: ab.mute }); m.emit('hit', p.id, slot, ...at(chest(e))); }
    },
  },

  rally: {
    fire(m, p, ab, slot) {
      m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      for (const a of near(m, p, ab.radius)) { m.heal(p, a, ab.heal); a.boost = { t: ab.duration, speed: ab.speed }; m.emit('fx', slot, p.id, ...at(a.st), 1, a.id); }
    },
  },

  shockwave: {
    fire(m, p, ab, slot) {
      const c = chest(p); m.emit('fx', slot, p.id, ...at({ ...c, y: c.y + 0.4 }), 0, 0);
      for (const e of m.enemiesOf(p)) {
        const L = Math.hypot(e.st.x - c.x, e.st.y + 1 - c.y, e.st.z - c.z); if (L > ab.radius || !m.sees(p, e)) continue;
        m.after(L / ab.speed, () => m.damage(p, e, ab.damage * (1 - 0.35 * L / ab.radius), { knock: away(c, e, ab.knock, ab.lift), stun: ab.stun, crit: 1 }));   // mais fraco na borda
      }
      hitSummons(m, p, c, ab.radius, ab.damage);
    },
  },

  brace: { fire(m, p, ab, slot) { p.brace = { t: ab.duration, stored: 0, ab, slot }; m.emit('fx', slot, p.id, ...at(p.st), 0, 0); } },

  toss: {
    fire(m, p, ab, slot) {
      const d = aimDir(p.st.yaw, 0), front = { x: p.st.x + d.x * 1.8, y: p.st.y + 1.1, z: p.st.z + d.z * 1.8 };
      const e = inCone(m, p, ab.range, ab.angle).filter(e => !m.invulnerable(e)).sort((a, b) => Math.hypot(a.st.x - p.st.x, a.st.z - p.st.z) - Math.hypot(b.st.x - p.st.x, b.st.z - p.st.z))[0];
      m.emit('fx', slot, p.id, ...at(e ? chest(e) : front), e ? 1 : 0, r2(p.st.yaw)); if (!e) { hitSummons(m, p, front, 2, ab.damage); return; }
      e.st.vx = e.st.vz = 0; m.damage(p, e, ab.damage, { knock: [d.x, d.z, ab.throw, ab.lift], stun: ab.stun, crit: 1 });
    },
  },

  /** Porta de aço: empurra quem está na frente e fica de pé barrando projéteis (ver doorAhead). */
  shutter: {
    fire(m, p, ab, slot) {
      m.entities = m.entities.filter(e => !(e.owner === p.id && e.kind === 'shutter')); const d = aimDir(p.st.yaw, 0), c = chest(p), L = Math.max(0.8, Math.min(ab.distance, raycast(m.map, c, d, ab.distance + 0.4) - 0.3));
      const x = p.st.x + d.x * L, z = p.st.z + d.z * L, y = Math.max(groundAt(m.map, x, z, p.st.y + 0.6), p.st.y - 1.5);
      m.entities.push({ id: m.nextId++, kind: 'shutter', owner: p.id, team: p.team, ab, slot, x, y, z, yaw: p.st.yaw, life: ab.duration, hp: ab.health }); m.emit('fx', slot, p.id, r2(x), r2(y), r2(z), 0, r2(p.st.yaw));
      for (const e of inCone(m, p, ab.range, ab.angle)) { m.damage(p, e, ab.damage, { knock: [d.x, d.z, ab.knock, ab.lift] }); m.emit('hit', p.id, slot, ...at(chest(e))); }
    },
  },

  /** Sorteia um dos prêmios da definição; o prêmio substitui os valores de base. */
  fortune: {
    fire(m, p, ab, slot) {
      const n = Math.floor(m.rng() * ab.results.length); p.empower = { t: ab.duration, speed: ab.speed, haste: ab.haste, power: ab.power, regen: ab.regen, luck: ab.luck, ...ab.results[n] };
      p.shield = Math.max(p.shield, ab.shield); m.emit('fx', slot, p.id, ...at(p.st), n, 0);
    },
  },

  constellation: {
    fire(m, p, ab, slot) {
      m.entities = m.entities.filter(e => !(e.owner === p.id && e.kind === 'link')); const far = a => Math.hypot(a.st.x - p.st.x, a.st.z - p.st.z), L = near(m, p, ab.radius).filter(a => a !== p).sort((a, b) => far(a) - far(b)).slice(0, ab.links);
      m.entities.push({ id: m.nextId++, kind: 'link', owner: p.id, team: p.team, ab, slot, x: p.st.x, y: p.st.y, z: p.st.z, life: ab.duration, t: 0, to: L.map(a => a.id), on: L.map(a => a.id) });
      m.emit('fx', slot, p.id, ...at(p.st), 0, 0); for (const a of L) m.emit('fx', slot, p.id, ...at(a.st), 1, a.id);
    },
  },

  /** Puxa os inimigos marcados para o ponto mirado e gasta as marcas. */
  attract: {
    targets: (m, p, ab) => m.enemiesOf(p).filter(e => e.marks.has(p.id) && Math.hypot(e.st.x - p.st.x, e.st.z - p.st.z) < ab.range),
    ready(m, p, ab) { return this.targets(m, p, ab).length > 0; },
    fire(m, p, ab, slot) {
      const g = groundTarget(m, p, ab.aim); m.emit('fx', slot, p.id, ...at(g), 0, 0);
      for (const e of this.targets(m, p, ab)) { const n = e.marks.get(p.id).n; e.marks.delete(p.id); m.emit('fx', slot, p.id, ...at(chest(e)), n, e.id); m.damage(p, e, ab.base + ab.perMark * n, { crit: n >= 3, stun: ab.stun }); dragTo(m, e, g, ab.drag, 0.7, ab.pull); }
    },
  },

  firmament: {
    fire(m, p, ab, slot) {
      m.entities = m.entities.filter(e => !(e.owner === p.id && e.kind === 'dome')); p.shield = Math.max(p.shield, ab.shield); p.parry = { t: ab.duration, r: ab.radius / 0.75, slot }; m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      m.entities.push({ id: m.nextId++, kind: 'dome', owner: p.id, team: p.team, ab, slot, x: p.st.x, y: p.st.y, z: p.st.z, life: ab.duration, t: 0 });
    },
  },

  /** Feixe instantâneo que atravessa todos até a primeira parede (ou porta de aço). */
  beam: {
    fire(m, p, ab, slot) {
      const o = m.muzzle(p, 0), d = m.aimFrom(p, o), gate = doorAhead(m, p, o, d, ab.range), L = Math.min(gate ? gate.t : ab.range, raycast(m.map, o, d, ab.range));
      m.emit('fx', slot, p.id, r2(o.x + d.x * L), r2(o.y + d.y * L), r2(o.z + d.z * L), 0, 0); if (gate && gate.t <= L) hurtSummon(m, p, gate.door, ab.damage);
      for (const e of m.enemiesOf(p)) { const t = rayPlayer(o, d, m.seen(p, e), ab.radius); if (t === null || t > L + 0.1) continue; const n = e.marks.get(p.id)?.n || 0, low = ab.missing ? 1 - e.hp / e.def.health : 0; m.damage(p, e, ab.damage + (ab.perMark || 0) * n + (ab.missing || 0) * low, { knock: [d.x, d.z, ab.knock], crit: n >= 3 || low > 0.5 }); m.emit('hit', p.id, slot, r2(o.x + d.x * t), r2(o.y + d.y * t), r2(o.z + d.z * t)); }
      const near = (e, r) => { const x = e.x - o.x, y = e.y - o.y, z = e.z - o.z, t = clamp(x * d.x + y * d.y + z * d.z, 0, L); return Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < r; };
      for (const e of m.entities) if (e.kind === 'orb' && e.owner === p.id && near(e, 0.9)) { e.big = true; e.t = 0; } else if (e.hp > 0 && e.team !== p.team && e.kind !== 'shutter' && near({ ...e, y: e.y + 0.5 }, 0.6 + ab.radius)) hurtSummon(m, p, e, ab.damage);
    },
  },

  /** Esfera que para no ar e estoura depois de um tempo (ver STEP.orb). */
  mine: {
    fire(m, p, ab, slot) {
      if (ab.cost) { p.hp = Math.max(1, p.hp - ab.cost); p.lastHurt = m.time; }
      const o = m.muzzle(p), a = m.aimFrom(p, o), L = Math.min(a.L, ab.range), q = launch(m, p, { ...ab, damage: 0, life: L / ab.speed, radius: 0.3 }, slot, a, o);
      q.end = c => { const y = Math.max(c.y, groundAt(m.map, c.x, c.z, c.y) + 1.1); m.entities.push({ id: m.nextId++, kind: 'orb', owner: p.id, team: p.team, ab, slot, x: c.x, y, z: c.z, life: ab.delay + 0.5, t: ab.delay }); };
    },
  },

  overflow: { fire(m, p, ab, slot) { p.empower = { t: ab.duration, speed: ab.speed, haste: ab.haste, power: ab.power, fan: ab.fan, drain: ab.drain, bleed: ab.bleed }; m.heal(p, p, ab.heal); m.emit('fx', slot, p.id, ...at(p.st), 0, 0); } },

  /** Troca de lugar com quem está mais perto da mira. Sem ninguém à vista, a habilidade não é gasta. */
  swap: {
    pick(m, p, ab) {
      if (m.inSpawn(p)) return null; const d = aimDir(p.st.yaw, p.st.pitch); let best = null, bk = Math.cos(ab.angle * Math.PI / 180);
      for (const e of m.players.values()) {
        if (e === p || e.dead > 0 || m.inSpawn(e) || m.invulnerable(e) || e.team !== p.team && m.cloaked(e)) continue;
        const o = cameraRay(p.st).pivot, { st } = m.seen(p, e), x = st.x - o.x, y = st.y + 1 - o.y, z = st.z - o.z, L = Math.hypot(x, y, z), k = (x * d.x + y * d.y + z * d.z) / (L || 1); if (L < ab.range && k > bk && m.sees(p, e)) { bk = k; best = e; }
      }
      return best;
    },
    ready(m, p, ab) { return !!this.pick(m, p, ab); },
    fire(m, p, ab, slot) {
      const e = this.pick(m, p, ab), E = p.empower?.swap; if (!e) { p.cds[slot - 1] = 0.5; return; } if (E) p.cds[slot - 1] = E.cooldown;
      const a = p.st, b = e.st, A = { x: a.x, y: a.y, z: a.z }; for (const [s, q] of [[a, { x: b.x, y: b.y, z: b.z }], [b, A]]) Object.assign(s, q, { vx: 0, vy: 0, vz: 0, dashT: 0, surgeT: 0 }); e.dragT = 0;
      p.charge = { t: ab.charge.duration, mult: ab.charge.mult }; m.emit('fx', slot, p.id, ...at(a), 0, e.id); m.emit('fx', slot, p.id, ...at(b), 1, e.id);
      if (e.team === p.team) e.shield = Math.max(e.shield, ab.shield); else m.damage(p, e, ab.damage, { root: ab.root });
      if (E) for (const c of [chest(p), chest(e)]) for (const t of inSphere(m, p, c, E.radius)) m.damage(p, t, E.damage, { knock: away(c, t, E.knock, E.lift) });
    },
  },

  /** Fenda que corre pelo chão a partir de quem usou, seguindo o relevo, até uma parede ou o fim do alcance. */
  fissure: {
    fire(m, p, ab, slot) {
      const d = aimDir(p.st.yaw, 0), hit = new Set(), team = p.team; let y = p.st.y; m.emit('fx', slot, p.id, ...at(p.st), 0, r2(p.st.yaw));
      for (let i = 1; i <= ab.length / ab.step; i++) {
        const L = i * ab.step, x = p.st.x + d.x * L, z = p.st.z + d.z * L, px = x - d.x * ab.step, pz = z - d.z * ab.step, g = groundAt(m.map, x, z, y + 0.7);
        if (g < y - 1.6 || raycast(m.map, { x: px, y: y + 0.8, z: pz }, d, ab.step) < ab.step - 0.05) break; y = g; const c = { x, y, z };
        m.after(L / ab.speed, () => {
          if (p.team !== team) return; m.emit('fx', slot, p.id, ...at(c), 1, r2(Math.atan2(d.x, d.z)));
          for (const e of m.enemiesOf(p)) if (!hit.has(e.id) && Math.hypot(e.st.x - c.x, e.st.z - c.z) < ab.width + 0.3 && Math.abs(e.st.y - c.y) < 1.7) { hit.add(e.id); m.damage(p, e, ab.damage, { knock: [d.x, d.z, 2, ab.lift] }); m.emit('hit', p.id, slot, ...at(chest(e))); }
          hitSummons(m, p, { ...c, y: c.y + 0.5 }, ab.width * 0.6, ab.damage);
        });
      }
    },
  },

  encore: { fire(m, p, ab, slot) { p.empower = { t: ab.duration, speed: ab.speed, haste: ab.haste, power: ab.power, lifesteal: ab.lifesteal, swap: ab.swap }; p.shield = Math.max(p.shield, ab.shield); p.cds[1] = 0; m.emit('fx', slot, p.id, ...at(p.st), 0, 0); } },

  colossus: { fire(m, p, ab, slot) { p.empower = { t: ab.duration, speed: ab.speed, haste: ab.haste, power: ab.power, lifesteal: ab.lifesteal, quake: ab.quake }; p.shield = Math.max(p.shield, ab.shield); m.emit('fx', slot, p.id, ...at(p.st), 0, 0); } },
};
/** Queda de um salto que termina em golpe no chão. */
export function landing(m, p, ab) {
  const c = { x: p.st.x, y: p.st.y + 0.6, z: p.st.z }; m.emit('fx', 1, p.id, ...at(p.st), 0, 0);
  for (const e of inSphere(m, p, c, ab.radius)) if (Math.abs(e.st.y - p.st.y) < 2.2) m.damage(p, e, ab.damage, { knock: away(c, e, ab.knock, ab.lift) });
  if (ab.heal) for (const a of near(m, p, ab.radius)) m.heal(p, a, ab.heal);
  hitSummons(m, p, c, ab.radius, ab.damage);
}
/** Poças deixadas ao longo de um avanço. */
export function wake(m, p, ab) {
  const w = ab.wake; for (let i = 0; i < w.drops; i++) m.after(w.drops > 1 ? i * ab.duration / (w.drops - 1) : 0, () => {
    if (!m.alive(p)) return; const y = groundAt(m.map, p.st.x, p.st.z, p.st.y + 0.3); if (y < p.st.y - 5) return; m.entities.push({ id: m.nextId++, kind: 'pool', owner: p.id, team: p.team, ab: w, slot: 1, x: p.st.x, y, z: p.st.z, life: w.duration, t: 0.15 });
  });
}
/** Leva o alvo junto até o fim da investida; se havia uma parede no caminho, ele bate nela. */
export function carry(m, p, e, ab) {
  const s = p.st, t = s.dashT, L = Math.hypot(s.dvx, s.dvz) || 1, d = { x: s.dvx / L, y: 0, z: s.dvz / L }; if (!m.alive(e) || m.invulnerable(e) || t < 0.05) return;
  Object.assign(e.st, { dashT: t, dvx: s.dvx * 1.06, dvz: s.dvz * 1.06, dvy: 1.2, surgeT: 0 }); e.dragT = t;
  m.after(t, () => {
    if (!m.alive(p) || !m.alive(e) || raycast(m.map, chest(e), d, 1.2) > 0.9) return; m.emit('fx', 1, p.id, ...at(chest(e)), 1, r2(Math.atan2(d.x, d.z))); m.damage(p, e, ab.carry.damage, { stun: ab.carry.stun, crit: 1 });
  });
}
/** Empurrão em volta de quem acabou de saltar. */
export function repel(m, p, ab) {
  const c = chest(p); m.emit('fx', 1, p.id, ...at(p.st), 0, 0);
  for (const e of inSphere(m, p, c, ab.radius)) if (m.sees(p, e)) { m.damage(p, e, ab.damage, { knock: away(c, e, ab.knock, ab.lift) }); m.emit('hit', p.id, 1, ...at(chest(e))); }
  hitSummons(m, p, c, ab.radius, ab.damage);
}
/** Fim da couraça: devolve o dano guardado. */
export function release(m, p, { ab, slot, stored }) {
  const dmg = Math.min(ab.max, ab.base + stored), c = { x: p.st.x, y: p.st.y + 0.8, z: p.st.z }; m.emit('fx', slot, p.id, ...at(p.st), 1, r2(dmg / ab.max));
  for (const e of inSphere(m, p, c, ab.radius)) if (Math.abs(e.st.y - p.st.y) < 3) m.damage(p, e, dmg, { knock: away(c, e, ab.knock, ab.lift), crit: dmg > ab.max * 0.6 });
  hitSummons(m, p, c, ab.radius, dmg);
}

// -------------------------------------------------------------------- projéteis
/** Puxa o alvo até perto de quem usou, pelo mesmo caminho de um avanço (o cliente do alvo consegue prever). */
const drag = (m, p, e, ab) => dragTo(m, e, p.st, ab.drag, 1.7);
/** Parte do dano vira cura para o aliado mais ferido por perto. */
function share(m, p, v) { const a = near(m, p, 18).filter(a => a.hp < a.def.health).sort((a, b) => a.hp / a.def.health - b.hp / b.def.health)[0]; if (a) { m.heal(p, a, v); m.emit('hit', p.id, 6, ...at(chest(a))); } }
/** Distância até a porta de aço inimiga mais próxima no trecho que o projétil vai andar. */
function doorAhead(m, q, o, d, L) {
  let door = null, best = L;
  for (const e of m.entities) {
    if (e.kind !== 'shutter' || e.team === q.team || e.hp <= 0) continue;
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw), x = o.x - e.x, z = o.z - e.z, a = x * s + z * c, v = d.x * s + d.z * c; if (Math.abs(v) < 1e-6) continue;
    const t = -a / v; if (t < 0 || t > best) continue; const side = (x + d.x * t) * c - (z + d.z * t) * s, y = o.y + d.y * t - e.y; if (Math.abs(side) < e.ab.width / 2 && y > -0.2 && y < e.ab.height) { best = t; door = e; }
  }
  return door && { door, t: best };
}
/** Direção depois de quicar: inverte o eixo em que há parede logo à frente. */
function rebound(map, o, d) {
  const r = { ...d }; let hit = false;
  for (const k of ['x', 'y', 'z']) if (Math.abs(d[k]) > 0.02) { const a = { x: 0, y: 0, z: 0 }; a[k] = Math.sign(d[k]); if (raycast(map, o, a, 0.4) < 0.39) { r[k] = -d[k]; hit = true; } }
  return hit ? r : { x: -d.x, y: d.y, z: -d.z };
}
/** Vira o projétil aos poucos para o alvo; avisa os clientes de cada curva. */
function steer(m, q, dt) {
  const ab = q.ab; if (!m.alive(q.prey) || q.prey.team === q.team || m.invulnerable(q.prey) || m.cloaked(q.prey)) {
    q.prey = null; let bk = 0.72; for (const e of m.enemiesOf(q.owner)) { if (m.invulnerable(e) || m.cloaked(e) || q.hit?.has(e.id)) continue; const x = e.st.x - q.x, y = e.st.y + 1 - q.y, z = e.st.z - q.z, L = Math.hypot(x, y, z) || 1, k = (x * q.dx + y * q.dy + z * q.dz) / L; if (L < 24 && k > bk && lineOfSight(m.map, q, chest(e))) { bk = k; q.prey = e; } }
  }
  if (!q.prey) return; const e = q.prey.st, far = Math.hypot(e.x - q.x, e.y + 1 - q.y, e.z - q.z) / ab.speed, x = e.x + e.vx * far - q.x, y = e.y + 1 - q.y, z = e.z + e.vz * far - q.z, L = Math.hypot(x, y, z) || 1, k = Math.min(1, ab.homing * dt), a = q.dx + (x / L - q.dx) * k, b = q.dy + (y / L - q.dy) * k, c = q.dz + (z / L - q.dz) * k, D = Math.hypot(a, b, c) || 1; q.dx = a / D; q.dy = b / D; q.dz = c / D;
  if ((q.told = (q.told ?? 0.08) - dt) <= 0) { q.told = 0.08; m.emit('ps', q.id, q.owner.id, q.slot, ...at(q), r2(q.dx * ab.speed), r2(q.dy * ab.speed), r2(q.dz * ab.speed)); }
}
/** Estouro onde o projétil parou. */
function splash(m, q, c, hit) { const S = q.ab.splash; for (const e of inSphere(m, q.owner, c, S.radius)) if (e !== hit && lineOfSight(m.map, c, chest(e))) m.damage(q.owner, e, S.damage, { knock: away(c, e, S.knock || 2, 2) }); hitSummons(m, q.owner, c, S.radius, S.damage); }
export function stepProjectiles(m, dt) {
  const back = [];
  for (const q of m.projectiles) {
    const block = !q.ab.ultimate && m.enemiesOf(q.owner).find(e => e.parry && Math.hypot(q.x - e.st.x, q.y - e.st.y - 1, q.z - e.st.z) < e.parry.r * 0.75);
    if (block && block.parry.back) { const R = block.parry.back, k = -1 / (Math.hypot(q.dx, q.dy, q.dz) || 1); q.life = -1; m.emit('pe', q.id, ...at(q), 0); back.push([block, { ...R, damage: Math.max(R.damage, q.ab.damage * R.mult), radius: R.size, pierce: false, splash: q.ab.splash }, block.parry.slot, { x: q.dx * k, y: q.dy * k, z: q.dz * k }, { x: q.x, y: q.y, z: q.z }]); continue; }
    if (block) { q.life = -1; m.emit('pe', q.id, ...at(q), 0); m.emit('hit', block.id, block.parry.slot, ...at(q)); continue; }     // a arma girando rebate
    if (q.ab.homing) steer(m, q, dt);
    const ab = q.ab, L = Math.min(ab.speed * dt, ab.speed * Math.max(q.life, 0)), d = { x: q.dx, y: q.dy, z: q.dz }, o = { x: q.x, y: q.y, z: q.z };
    q.life -= dt; const radius = ab.radius + (ab.grow ? ab.grow * (1 - Math.max(0, q.life) / ab.life) : 0); let wall = ab.ghost ? L + 1 : raycast(m.map, o, d, L), end = null, target = null; const gate = ab.ghost ? null : doorAhead(m, q, o, d, Math.min(L, wall)); if (gate) wall = gate.t;
    if (ab.damage) {
      let best = Math.min(L, wall) + 0.02;
      for (const e of m.enemiesOf(q.owner)) {
        if (q.hit?.has(e.id) || m.invulnerable(e)) continue;
        if (ab.pierce) { const mx = q.x + d.x * L / 2, my = q.y + d.y * L / 2, mz = q.z + d.z * L / 2; if (Math.hypot(e.st.x - mx, e.st.y + 0.9 - my, e.st.z - mz) < Math.max(ab.radius, radius) + 0.8) { q.hit.add(e.id); m.damage(q.owner, e, ab.damage, ab.ghost ? { knock: [d.x, d.z, 6, 4], crit: 1 } : effects(ab, { basic: q.slot === 0, knock: [d.x, d.z, ab.knock || 0, ab.lift || 0] })); m.emit('hit', q.owner.id, q.slot, ...at(chest(e))); } continue; }
        const t = rayPlayer(o, d, e, radius); if (t !== null && t <= best) { best = t; target = e; }
      }
      for (const e of m.entities) if (e.hp > 0 && e.team !== q.team && e.kind !== 'shutter') {
        const cx = e.x - o.x, cy = e.y + 0.55 - o.y, cz = e.z - o.z, t = clamp(cx * d.x + cy * d.y + cz * d.z, 0, best);
        if (Math.hypot(cx - d.x * t, cy - d.y * t, cz - d.z * t) < 0.6 + radius) { if (ab.pierce) hurtSummon(m, q.owner, e, ab.damage); else { best = t; target = e; } }
      }
      if (target) {
        end = { x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best };
        if (target.kind) hurtSummon(m, q.owner, target, ab.damage);
        else { m.damage(q.owner, target, ab.damage * (q.power || 1), effects(ab, { basic: q.slot === 0, knock: ab.knock ? [d.x, d.z, ab.knock] : null })); if (ab.hook) drag(m, q.owner, target, ab); if (ab.zip) { dragTo(m, q.owner, target.st, ab.zip, 1.6); q.owner.dragT = 0; q.owner.dashHits = new Set(m.enemiesOf(q.owner).map(e => e.id)); } if (ab.share) share(m, q.owner, ab.damage * ab.share); }
      }
    }
    if (!end && gate) { end = { x: o.x + d.x * wall, y: o.y + d.y * wall, z: o.z + d.z * wall }; if (ab.damage) hurtSummon(m, q.owner, gate.door, ab.damage * (q.power || 1)); }
    else if (!end && wall < L && ab.bounce > (q.bounces || 0)) {              // quica e fica mais forte
      const k = Math.max(0, wall - 0.06), b = { x: o.x + d.x * k, y: o.y + d.y * k, z: o.z + d.z * k }, r = rebound(m.map, b, d); q.bounces = (q.bounces || 0) + 1; q.power = (q.power || 1) * ab.bounceMult;
      Object.assign(q, b, { dx: r.x, dy: r.y, dz: r.z }); m.emit('ps', q.id, q.owner.id, q.slot, ...at(b), r2(r.x * ab.speed), r2(r.y * ab.speed), r2(r.z * ab.speed)); continue;
    }
    else if (!end && wall < L) {
      end = { x: o.x + d.x * wall, y: o.y + d.y * wall, z: o.z + d.z * wall };
      if (ab.embed) {
        const mine = m.entities.filter(e => e.kind === 'nail' && e.owner === q.owner.id); if (mine.length >= ab.embed) mine[0].life = 0;
        m.entities.push({ id: m.nextId++, kind: 'nail', owner: q.owner.id, team: q.team, x: end.x, y: end.y, z: end.z, yaw: Math.atan2(d.x, d.z), life: 9, ab });
      }
    }
    if (ab.mend && !end) for (const a of m.alliesOf(q.owner)) if (a !== q.owner && !q.met?.has(a.id) && a.hp < a.def.health && Math.hypot(a.st.x - q.x, a.st.y + 1 - q.y, a.st.z - q.z) < 1.1) { (q.met ||= new Set()).add(a.id); m.heal(q.owner, a, ab.mend); m.emit('hit', q.owner.id, 6, ...at(chest(a))); }
    if (end) { q.life = -1; Object.assign(q, end); if (ab.splash) splash(m, q, end, target); m.emit('pe', q.id, ...at(end), target ? 1 : 0); }
    else { q.x += d.x * L; q.y += d.y * L; q.z += d.z * L; if (q.life <= 0) m.emit('pe', q.id, ...at(q), 0); }
    if (q.life <= 0) q.end?.({ x: q.x, y: q.y, z: q.z });
  }
  for (const [p, ab, slot, d, o] of back) { launch(m, p, ab, slot, d, o); m.emit('hit', p.id, slot, ...at(o)); }
  m.projectiles = m.projectiles.filter(q => q.life > 0);
}

// -------------------------------------------------------------------- zonas e invocações
const STEP = {
  ...ART_STEPS, ...FEAT_STEPS,
  pull(m, e, dt, owner) {
    const ab = e.ab; if (e.follow) { if (owner.dead > 0) { e.life = 0; return; } Object.assign(e, { x: owner.st.x, y: owner.st.y + 1.7, z: owner.st.z }); } e.t -= dt; const tick = e.t <= 0; if (tick) e.t += ab.every;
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
    const s = best ? best.st : owner.st, g = e.spot === undefined ? s : { x: s.x + Math.sin(e.spot) * 1.2, y: s.y, z: s.z + Math.cos(e.spot) * 1.2 }, dx = g.x - e.x, dz = g.z - e.z, L = Math.hypot(dx, dz) || 1, stop = best ? 1.2 : 3; e.t -= dt;
    if (L > stop) {
      const px = e.x, pz = e.z; e.x += dx / L * ab.speed * dt; e.z += dz / L * ab.speed * dt; if (pushOut(m.map, e, 0.45, 1)) { // contorna obstáculos deslizando de lado
        if (Math.hypot(e.x - px, e.z - pz) < ab.speed * dt * 0.4) { e.side = e.side || (m.rng() < 0.5 ? 1 : -1); e.x += -dz / L * ab.speed * dt * e.side; e.z += dx / L * ab.speed * dt * e.side; pushOut(m.map, e, 0.45, 1); } } else e.side = 0;
      e.yaw = Math.atan2(dx, dz);
    }
    const y = groundAt(m.map, e.x, e.z, e.y + 0.2); e.vy -= 23 * dt; e.y += e.vy * dt; if (e.y <= y) { e.y = y; e.vy = 0; } if (e.y < -10) e.life = 0;
    if (best && L < ab.range && Math.abs(g.y - e.y) < 1.8 && e.t <= 0) { e.t = ab.every; m.damage(owner, best, ab.damage); m.emit('fx', e.slot, owner.id, r2(e.x), r2(e.y), r2(e.z), 1, e.id); }
  },
  /** Acompanha o dono, avança sobre o inimigo mais próximo e golpeia em área. */
  guardian(m, e, dt, owner) {
    const ab = e.ab; if (owner.dead > 0) { e.life = 0; return; } let best = null, bd = ab.range;
    for (const t of m.enemiesOf(owner)) { if (m.invulnerable(t) || m.cloaked(t)) continue; const d = Math.hypot(t.st.x - owner.st.x, t.st.y - owner.st.y, t.st.z - owner.st.z); if (d < bd && m.sees(owner, t)) { bd = d; best = t; } }
    const s = owner.st, k = best ? Math.max(0, Math.min(3.4, bd - 1.6)) / Math.max(bd, 0.01) : 0, gx = best ? s.x + (best.st.x - s.x) * k : s.x - Math.sin(s.yaw) * 1.2, gz = best ? s.z + (best.st.z - s.z) * k : s.z - Math.cos(s.yaw) * 1.2, f = 1 - Math.exp(-9 * dt);
    e.x += (gx - e.x) * f; e.y += (s.y - e.y) * f; e.z += (gz - e.z) * f; e.yaw = best ? Math.atan2(best.st.x - e.x, best.st.z - e.z) : s.yaw; e.t -= dt;
    if (best && e.t <= 0) {
      e.t = ab.every; const c = { x: best.st.x, y: best.st.y + 0.9, z: best.st.z }; m.emit('fx', e.slot, owner.id, ...at(c), 1, e.id);
      for (const t of inSphere(m, owner, c, ab.radius)) m.damage(owner, t, t === best ? ab.damage : ab.damage * 0.6, { knock: away(owner.st, t, 2) }); hitSummons(m, owner, c, ab.radius, ab.damage);
    }
  },
  /** Vai até o alcance (ou a parede) e volta para a mão. */
  disc(m, e, dt, owner) {
    const ab = e.ab, o = owner.st, step = ab.speed * dt; let d = e.d;
    if (e.back) { const x = o.x - e.x, y = o.y + 1.2 - e.y, z = o.z - e.z, L = Math.hypot(x, y, z) || 1; if (L < 1 || owner.dead > 0) { e.life = 0; return; } d = { x: x / L, y: y / L, z: z / L }; }
    else if ((e.gone += step) >= ab.range || raycast(m.map, e, d, step + 0.4) < step + 0.4) { e.back = true; e.hit.clear(); }
    e.x += d.x * step; e.y += d.y * step; e.z += d.z * step;
    for (const t of inSphere(m, owner, e, ab.radius)) if (!e.hit.has(t.id)) { e.hit.add(t.id); m.damage(owner, t, ab.damage, { knock: [d.x, d.z, 3] }); m.emit('hit', owner.id, e.slot, ...at(chest(t))); }
    for (const t of m.entities) if (t.hp && t.team !== e.team && !e.hit.has('s' + t.id) && Math.hypot(t.x - e.x, t.y + 0.5 - e.y, t.z - e.z) < ab.radius + 0.6) { e.hit.add('s' + t.id); hurtSummon(m, owner, t, ab.damage); }
  },
  barrage(m, e, dt, owner) {
    const ab = e.ab, inside = p => Math.hypot(p.st.x - e.x, p.st.z - e.z) < ab.radius && Math.abs(p.st.y - e.y) < 4; e.t -= dt; const tick = e.t <= 0; if (tick) e.t += ab.every; if (e.life > ab.duration) return;
    for (const p of m.enemiesOf(owner)) if (inside(p)) { p.st.slow = Math.max(p.st.slow, ab.slow); if (tick) m.damage(owner, p, ab.damage); }
    if (tick) hitSummons(m, owner, e, ab.radius, ab.damage);
  },
  nail() {},
  /** Parada no ar até estourar; a lança do dono adianta e aumenta o estouro. */
  orb(m, e, dt, owner) {
    if ((e.t -= dt) > 0) return; const ab = e.ab, { radius, damage } = e.big ? ab.big : ab; e.life = 0; m.emit('fx', e.slot, owner.id, ...at(e), e.big ? 2 : 1, 0);
    for (const t of inSphere(m, owner, e, radius)) if (lineOfSight(m.map, e, chest(t))) { m.damage(owner, t, damage, { mark: ab.mark, knock: away(e, t, ab.knock, ab.lift), crit: e.big }); m.emit('hit', owner.id, e.slot, ...at(chest(t))); }
    hitSummons(m, owner, e, radius, damage);
  },
  /** Poça no chão: atrasa e faz sangrar. */
  pool(m, e, dt, owner) {
    const ab = e.ab, inside = m.enemiesOf(owner).filter(t => Math.hypot(t.st.x - e.x, t.st.z - e.z) < ab.radius && Math.abs(t.st.y - e.y) < 1.2 && !m.invulnerable(t)); e.t -= dt; const tick = e.t <= 0; if (tick) e.t += ab.every;
    // poças lado a lado contam uma vez só
    for (const t of inside) { t.st.slow = Math.max(t.st.slow, ab.slow); if (tick && m.time - (t.pooled ?? -9) > ab.every - 0.05) { t.pooled = m.time; if (ab.damage) m.damage(owner, t, ab.damage, { mark: ab.mark ?? 1 }); } }
    if (tick && ab.heal) for (const a of m.alliesOf(owner)) if (Math.hypot(a.st.x - e.x, a.st.z - e.z) < ab.radius && Math.abs(a.st.y - e.y) < 1.4 && m.time - (a.pooled ?? -9) > ab.every - 0.05) { a.pooled = m.time; m.heal(owner, a, ab.heal); }
  },
  /** A porta empurra de volta o adversário que tenta atravessá-la. */
  shutter(m, e, dt, owner) {
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw);
    for (const t of m.enemiesOf(owner)) { const x = t.st.x - e.x, z = t.st.z - e.z, f = x * s + z * c, k = f < 0 ? -1 : 1, v = (t.st.vx * s + t.st.vz * c) * k; if (Math.abs(f) > 0.8 || Math.abs(x * c - z * s) > e.ab.width / 2 || Math.abs(t.st.y - e.y) > 2 || m.invulnerable(t) || v > 6) continue; t.st.vx += s * k * (6 - v); t.st.vz += c * k * (6 - v); if (t.st.dashT > 0 && (t.st.dvx * s + t.st.dvz * c) * k < 0) t.st.dashT = 0; }
  },
  /** Linhas entre quem usou e os aliados ligados: curam as pontas e ferem quem encosta. */
  link(m, e, dt, owner) {
    const ab = e.ab, a = owner.st; if (owner.dead > 0) { e.life = 0; return; } Object.assign(e, { x: a.x, y: a.y, z: a.z }); if ((e.t -= dt) > 0) return; e.t += ab.every;
    const L = e.to.map(id => m.players.get(id)).filter(q => m.alive(q) && q.team === e.team && Math.hypot(q.st.x - a.x, q.st.y - a.y, q.st.z - a.z) < ab.reach); e.on = L.map(q => q.id);
    for (const q of [owner, ...L]) m.heal(owner, q, ab.heal);
    for (const t of m.enemiesOf(owner)) if (L.some(q => { const b = q.st, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, k = clamp(((t.st.x - a.x) * dx + (t.st.y - a.y) * dy + (t.st.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1), x = t.st.x - a.x - dx * k, y = t.st.y - a.y - dy * k, z = t.st.z - a.z - dz * k; return Math.hypot(x, z) < ab.width + PLAYER.radius && Math.abs(y) < 1.6; })) { m.damage(owner, t, ab.damage); m.emit('hit', owner.id, e.slot, ...at(chest(t))); }
  },
  /** Céu em volta de quem usou: ninguém da outra equipe consegue chegar perto. */
  dome(m, e, dt, owner) {
    const ab = e.ab, o = owner.st; if (owner.dead > 0) { e.life = 0; return; } Object.assign(e, { x: o.x, y: o.y, z: o.z }); e.t -= dt; const tick = e.t <= 0; if (tick) e.t += ab.every;
    for (const t of inSphere(m, owner, { x: o.x, y: o.y + 0.9, z: o.z }, ab.radius)) {
      if (m.invulnerable(t)) continue; const dx = t.st.x - o.x, dz = t.st.z - o.z, L = Math.hypot(dx, dz) || 1, v = (t.st.vx * dx + t.st.vz * dz) / L, k = Math.max(0, ab.push - v) * Math.min(1, 30 * dt); t.st.vx += dx / L * k; t.st.vz += dz / L * k; if (t.st.dashT > 0 && t.st.dvx * dx + t.st.dvz * dz < 0) t.st.dashT = 0;
      if (tick) { m.damage(owner, t, ab.damage, { mark: 1 }); m.emit('hit', owner.id, e.slot, ...at(chest(t))); }
    }
    if (tick) hitSummons(m, owner, o, ab.radius, ab.damage);
  },
};
export function stepEntities(m, dt) {
  for (const e of m.entities) { const owner = m.players.get(e.owner); if (!owner) { e.life = 0; continue; } e.life -= dt; if (e.life > 0) STEP[e.kind](m, e, dt, owner); }
  if (m.entities.some(e => e.life <= 0)) { for (const e of m.entities) if (e.life <= 0) m.emit('ee', e.id); m.entities = m.entities.filter(e => e.life > 0); }
}
export { lineOfSight };
