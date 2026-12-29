// Segunda leva de comportamentos: campos, invocações, bênçãos, rajadas contínuas e investidas em série.
// Mesma regra de behaviors.js: tudo vem da definição, então servem em qualquer personagem e em qualquer espaço.
import { r2, clamp, aimDir } from '../math.js';
import { raycast, groundAt, pushOut, lineOfSight } from '../physics.js';
import { rayPlayer } from './match.js';
import { chest, at, inCone, inSphere, near, away, hitSummons, hurtSummon, launch, groundTarget, dragTo, underAim, effects } from './common.js';

export const only = (m, p, kind) => { m.entities = m.entities.filter(e => !(e.owner === p.id && e.kind === kind)); };
export const place = (m, p, kind, ab, slot, c, extra) => { const e = { id: m.nextId++, kind, owner: p.id, team: p.team, ab, slot, x: c.x, y: c.y, z: c.z, yaw: p.st.yaw, life: ab.duration, t: 0, ...extra }; m.entities.push(e); return e; };
/** Repete fn por alguns instantes, enquanto quem usou estiver de pé e com o mesmo personagem. */
export const repeat = (m, p, n, every, fn) => { const { def } = p; for (let i = 0; i < n; i++) m.after(i * every, () => { if (m.alive(p) && p.def === def && !(p.stun > 0)) fn(i); }); };

export const ARTS = {
  /** Cura, escudo e impulso para o aliado sob a mira; sem ninguém lá, para quem usou. */
  bless: {
    fire(m, p, ab, slot) {
      const a = p.brain ? near(m, p, ab.ai.support).sort((a, b) => a.hp / a.def.health - b.hp / b.def.health)[0] || p : underAim(m, p, ab, true) || p; if (ab.cleanse) m.cleanse(a); if (ab.shield) a.shield = Math.max(a.shield, ab.shield); m.heal(p, a, ab.heal); if (ab.boost) a.boost = { ...ab.boost };
      m.emit('fx', slot, p.id, ...at(a.st), 0, a.id);
    },
  },
  /** Festa em volta: cura, escudo, impulso e tira os males. */
  cheer: {
    fire(m, p, ab, slot) {
      m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      for (const a of near(m, p, ab.radius)) { m.cleanse(a); m.heal(p, a, ab.heal); a.shield = Math.max(a.shield, ab.shield); if (ab.boost) a.boost = { ...ab.boost }; m.emit('fx', slot, p.id, ...at(a.st), 1, a.id); }
    },
  },
  /** Roda que acompanha quem usou (ver ART_STEPS.aura). */
  aura: { fire(m, p, ab, slot) { only(m, p, 'aura'); if (ab.shield) p.shield = Math.max(p.shield, ab.shield); place(m, p, 'aura', ab, slot, p.st); m.emit('fx', slot, p.id, ...at(p.st), 0, 0); } },
  /** Aparelho no chão que pulsa: fere e atrasa quem é da outra equipe, cura quem é da sua. */
  totem: { fire(m, p, ab, slot) { only(m, p, 'totem'); const g = groundTarget(m, p, ab.range); place(m, p, 'totem', ab, slot, g, { hp: ab.health, t: 0.3 }); m.emit('fx', slot, p.id, ...at(g), 0, 0); } },
  /** Peça no chão que atira sozinha em quem estiver à vista. */
  turret: { fire(m, p, ab, slot) { only(m, p, 'turret'); const g = groundTarget(m, p, ab.range); place(m, p, 'turret', ab, slot, g, { hp: ab.health, t: 0.5 }); m.emit('fx', slot, p.id, ...at(g), 0, 0); } },
  /** Criaturas pequenas que correm até o inimigo mais próximo e estouram. */
  runners: {
    fire(m, p, ab, slot) {
      for (let i = 0; i < ab.count; i++) { const a = p.st.yaw + (i - (ab.count - 1) / 2) * 0.7, x = p.st.x + Math.sin(a) * 1.4, z = p.st.z + Math.cos(a) * 1.4; place(m, p, 'runner', ab, slot, { x, y: Math.max(groundAt(m.map, x, z, p.st.y + 0.6), p.st.y - 2), z }, { hp: ab.health, vy: 0, yaw: a }); }
      m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
    },
  },
  /** Vários sopros em cone, seguindo a mira de quem usa. */
  torrent: {
    fire(m, p, ab, slot) {
      repeat(m, p, ab.ticks, ab.every, i => {
        const c = chest(p); m.emit('fx', slot, p.id, ...at({ ...c, y: c.y + 0.3 }), r2(p.st.yaw), r2(p.st.pitch));
        for (const e of inCone(m, p, ab.range, ab.angle)) { m.damage(p, e, ab.damage, effects(ab, { knock: ab.knock && [e.st.x - c.x, e.st.z - c.z, ab.knock] })); m.emit('hit', p.id, slot, ...at(chest(e))); }
        const d = aimDir(p.st.yaw, p.st.pitch); hitSummons(m, p, { x: c.x + d.x * ab.range * 0.5, y: c.y, z: c.z + d.z * ab.range * 0.5 }, ab.range * 0.45, ab.damage);
      });
    },
  },
  /** Feixe largo que continua ligado e acompanha a mira. */
  ray: {
    fire(m, p, ab, slot) {
      p.shield = Math.max(p.shield, ab.shield || 0);
      repeat(m, p, ab.ticks, ab.every, i => {
        const o = m.muzzle(p, 0), d = m.aimFrom(p, o), L = raycast(m.map, o, d, ab.range); m.emit('fx', slot, p.id, r2(o.x + d.x * L), r2(o.y + d.y * L), r2(o.z + d.z * L), i, 0); p.st.slow = Math.max(p.st.slow, 0.4);
        for (const e of m.enemiesOf(p)) { const t = rayPlayer(o, d, m.seen(p, e), ab.radius); if (t !== null && t < L + 0.3) { const real = m.damage(p, e, ab.damage, { knock: [d.x, d.z, ab.knock] }); if (ab.leech) m.heal(p, p, real * ab.leech, true); m.emit('hit', p.id, slot, ...at(chest(e))); } }
        for (const e of m.entities) if (e.hp > 0 && e.team !== p.team) { const x = e.x - o.x, y = e.y + 0.6 - o.y, z = e.z - o.z, t = clamp(x * d.x + y * d.y + z * d.z, 0, L + 0.5); if (Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < ab.radius + 0.8) hurtSummon(m, p, e, ab.damage); }
      });
    },
  },
  /** Golpe curto que deixa um mal em quem acerta. strip: tira escudo e reforços; delay: atrasa as recargas; steal: rouba suprema. */
  afflict: {
    fire(m, p, ab, slot) {
      const d = aimDir(p.st.yaw, 0), front = { x: p.st.x + d.x * 1.9, y: p.st.y + 1.1, z: p.st.z + d.z * 1.9 }, hits = inCone(m, p, ab.range, ab.angle); m.emit('fx', slot, p.id, ...at(front), 0, r2(p.st.yaw)); if (ab.lunge) { p.st.vx += d.x * ab.lunge; p.st.vz += d.z * ab.lunge; }
      for (const e of hits) {
        if (m.invulnerable(e)) continue; if (ab.strip) { e.shield = 0; e.empower = e.boost = e.brace = e.parry = e.shelter = e.charge = null; }
        if (ab.delay) for (let i = 1; i < 4; i++) if (!e.def.abilities[i].ultimate) e.cds[i] = Math.min(e.def.abilities[i].cooldown, e.cds[i] + ab.delay);
        if (ab.steal) { const s = Math.min(e.ult, ab.steal); e.ult -= s; p.ult = Math.min(100, p.ult + s); }
        m.damage(p, e, ab.damage, effects(ab, { crit: 1, knock: ab.knock ? [d.x, d.z, ab.knock, ab.lift] : null })); m.emit('fx', slot, p.id, ...at(chest(e)), 1, e.id);
      }
      hitSummons(m, p, front, 2.2, ab.damage);
    },
  },
  /** Transformação: tudo o que está em `gains` vale enquanto durar (ver Match.damage e stepStatus). */
  awaken: { fire(m, p, ab, slot) { p.empower = { t: ab.duration, speed: 1, haste: 1, power: 1, name: ab.name, ...ab.gains }; if (ab.cleanse) m.cleanse(p); if (ab.shield) p.shield = Math.max(p.shield, ab.shield); if (ab.heal) m.heal(p, p, ab.heal); m.emit('fx', slot, p.id, ...at(p.st), 0, 0); } },
  /** Guarda força: o próximo golpe corpo a corpo sai multiplicado. */
  load: { fire(m, p, ab, slot) { p.charge = { t: ab.duration, mult: ab.mult }; p.shield = Math.max(p.shield, ab.shield); m.emit('fx', slot, p.id, ...at(p.st), 0, 0); } },
  /** Algo enorme cai no ponto mirado e o chão fica queimando. */
  meteor: {
    fire(m, p, ab, slot) {
      const g = groundTarget(m, p, ab.range), { def } = p; m.emit('fx', slot, p.id, ...at(g), 0, 0);
      m.after(ab.delay, () => {
        if (p.def !== def || !m.players.has(p.id)) return; m.emit('fx', slot, p.id, ...at(g), 1, 0); const c = { ...g, y: g.y + 0.8 };
        for (const e of inSphere(m, p, c, ab.radius)) if (lineOfSight(m.map, { ...g, y: g.y + 1.6 }, chest(e))) { const L = Math.hypot(e.st.x - g.x, e.st.z - g.z); m.damage(p, e, ab.damage * (1 - 0.5 * Math.min(1, L / ab.radius)), { knock: away(g, e, 9, 8), crit: L < ab.radius * 0.4 }); }
        hitSummons(m, p, c, ab.radius, ab.damage); if (ab.burn) place(m, p, 'field', ab.burn, slot, g);
      });
    },
  },
  /** Área no chão com regras próprias (ver ART_STEPS.field). here: nasce onde a pessoa está. */
  field: {
    fire(m, p, ab, slot) {
      const g = ab.here ? { x: p.st.x, y: Math.max(groundAt(m.map, p.st.x, p.st.z, p.st.y), p.st.y - 4), z: p.st.z } : groundTarget(m, p, ab.range); if (ab.shield) p.shield = Math.max(p.shield, ab.shield); if (ab.gains) p.empower = { t: ab.duration, speed: 1, haste: 1, power: 1, name: ab.name, ...ab.gains };
      only(m, p, 'field'); place(m, p, 'field', ab, slot, g); m.emit('fx', slot, p.id, ...at(g), 0, 0); if (ab.grab) for (const e of inField(m, p, ab, g)) m.damage(p, e, 1, { root: ab.grab });
    },
  },
  /** Onda larga que corre em linha reta e leva todo mundo junto. */
  tide: {
    fire(m, p, ab, slot) { place(m, p, 'tide', { ...ab, duration: ab.length / ab.speed }, slot, { x: p.st.x, y: p.st.y, z: p.st.z }, { hit: new Set(), d: aimDir(p.st.yaw, 0) }); m.emit('fx', slot, p.id, ...at(p.st), 0, r2(p.st.yaw)); },
  },
  /** Um projétil atrás do outro, cada um atrás de um inimigo à vista. */
  flock: {
    fire(m, p, ab, slot) {
      m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      repeat(m, p, ab.count, ab.every, i => {
        const o = { x: p.st.x + Math.sin(i * 2.4) * 1.1, y: p.st.y + 2.3 + (i % 3) * 0.3, z: p.st.z + Math.cos(i * 2.4) * 1.1 }, L = m.enemiesOf(p).filter(e => !m.invulnerable(e) && !m.cloaked(e) && Math.hypot(e.st.x - o.x, e.st.z - o.z) < ab.sight && lineOfSight(m.map, o, chest(e))), e = L[i % (L.length || 1)], a = e ? chest(e) : m.aimPoint(p), x = a.x - o.x, y = a.y - o.y, z = a.z - o.z, D = Math.hypot(x, y, z) || 1;
        const q = launch(m, p, ab, slot, { x: x / D, y: y / D, z: z / D }, o); if (e) q.prey = e;
      });
    },
  },
  /** Prende à distância quem estiver sob a mira. Sem ninguém à vista, a habilidade não é gasta. */
  seize: {
    ready: (m, p, ab) => !!underAim(m, p, ab),
    fire(m, p, ab, slot) {
      const e = underAim(m, p, { ...ab, angle: ab.angle * 1.6, range: ab.range + 3 }); if (!e) { p.cds[slot - 1] = 0.5; m.emit('fx', slot, p.id, ...at(chest(p)), 0, 0); return; }
      m.emit('fx', slot, p.id, ...at(chest(e)), 1, e.id); m.damage(p, e, ab.damage, effects(ab)); if (ab.drag) dragTo(m, e, p.st, ab.drag, 2);
    },
  },
  /** Ninguém da equipe por perto pode cair enquanto durar. */
  shelter: {
    fire(m, p, ab, slot) { m.emit('fx', slot, p.id, ...at(p.st), 0, 0); for (const a of near(m, p, ab.radius)) { m.cleanse(a); a.shelter = { t: ab.duration, guard: ab.guard, regen: ab.regen, undying: true, by: p.id }; m.emit('fx', slot, p.id, ...at(a.st), 1, a.id); } },
  },
  /** Puxa tudo em volta de quem usou e estoura. */
  collapse: {
    fire(m, p, ab, slot) {
      const { def } = p; p.shield = Math.max(p.shield, ab.shield); const c = chest(p), e = place(m, p, 'pull', { ...ab, radius: ab.reach, damage: ab.tick, force: ab.force }, slot, { ...c, y: c.y + 0.6 }, { on: null }); e.follow = true; m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      m.after(ab.duration, () => {
        if (!m.alive(p) || p.def !== def) return; const c = chest(p); m.emit('fx', slot, p.id, ...at(p.st), 1, 0);
        for (const t of inSphere(m, p, c, ab.radius)) if (m.sees(p, t)) { const L = Math.hypot(t.st.x - c.x, t.st.z - c.z); m.damage(p, t, ab.damage * (1 - 0.35 * Math.min(1, L / ab.radius)), { knock: away(c, t, ab.knock, ab.lift), crit: 1 }); }
        hitSummons(m, p, c, ab.radius, ab.damage);
      });
    },
  },
  /** Devolve os projéteis para quem atirou (ver stepProjectiles). */
  mirror: { fire(m, p, ab, slot) { p.parry = { t: ab.duration, r: ab.radius, slot, back: ab }; m.emit('fx', slot, p.id, ...at(p.st), 0, 0); } },
  /** Joga para o alto e, no topo, derruba com força. */
  upheave: {
    fire(m, p, ab, slot) {
      const c = chest(p), hits = inCone(m, p, ab.range, ab.angle); m.emit('fx', slot, p.id, ...at(c), 0, r2(p.st.yaw)); hitSummons(m, p, c, ab.range * 0.7, ab.damage);
      for (const e of hits) { m.damage(p, e, ab.damage, { knock: [0.01, 0, 0, ab.lift] }); m.emit('hit', p.id, slot, ...at(chest(e))); }
      m.after(ab.hang, () => { for (const e of hits) if (m.alive(e) && !m.invulnerable(e)) { e.st.vy = Math.min(e.st.vy, -20); m.emit('fx', slot, p.id, ...at(e.st), 1, e.id); m.damage(p, e, ab.slam, { crit: 1, root: 0.35 }); } });
    },
  },
  /** Corre de inimigo em inimigo, golpeando cada um, e termina com um estrondo. */
  flurry: {
    targets: (m, p, ab, from = p.st) => m.enemiesOf(p).filter(e => !m.invulnerable(e) && !m.cloaked(e) && !m.inSpawn(e) && Math.hypot(e.st.x - from.x, e.st.y - from.y, e.st.z - from.z) < ab.range && lineOfSight(m.map, { x: from.x, y: from.y + 1.3, z: from.z }, chest(e))),
    ready(m, p, ab) { return this.targets(m, p, ab).length > 0; },
    fire(m, p, ab, slot) {
      const seen = new Map(); m.emit('fx', slot, p.id, ...at(p.st), 0, 0); p.shield = Math.max(p.shield, ab.shield);
      repeat(m, p, ab.hits, ab.every, i => {
        const n = e => seen.get(e.id) || 0, last = i === ab.hits - 1, e = this.targets(m, p, ab).sort((a, b) => n(a) - n(b) || Math.hypot(a.st.x - p.st.x, a.st.z - p.st.z) - Math.hypot(b.st.x - p.st.x, b.st.z - p.st.z))[0]; if (!e) return; seen.set(e.id, n(e) + 1);
        const a = i * 2.4, to = { x: e.st.x + Math.sin(a) * 1.3, y: e.st.y, z: e.st.z + Math.cos(a) * 1.3 }; pushOut(m.map, to); if (groundAt(m.map, to.x, to.z, to.y + 0.5) < to.y - 4) Object.assign(to, { x: e.st.x, z: e.st.z });
        Object.assign(p.st, to, { vx: 0, vy: 0, vz: 0, dashT: 0, surgeT: 0 }); m.emit('fx', slot, p.id, ...at(chest(e)), last ? 2 : 1, e.id); m.damage(p, e, last ? ab.last : ab.damage, { stun: ab.hold, crit: last ? 1 : 0, knock: last ? away(p.st, e, 8, 4) : null });
      });
    },
  },
};
const inField = (m, owner, ab, e) => m.enemiesOf(owner).filter(t => !m.invulnerable(t) && Math.hypot(t.st.x - e.x, t.st.z - e.z) < ab.radius && Math.abs(t.st.y - e.y) < (ab.tall || 3.4));

export const ART_STEPS = {
  /** Cura, dá força e apressa a suprema de quem estiver na roda. */
  aura(m, e, dt, owner) {
    const ab = e.ab, o = owner.st; if (owner.dead > 0) { e.life = 0; return; } Object.assign(e, { x: o.x, y: o.y, z: o.z }); if ((e.t -= dt) > 0) return; e.t += ab.every;
    for (const a of near(m, owner, ab.radius)) { m.heal(owner, a, ab.heal); a.boost = { t: ab.every + 0.15, speed: ab.speed, power: ab.power, haste: ab.haste }; if (a !== owner && ab.ult) a.ult = Math.min(100, a.ult + ab.ult); }
  },
  totem(m, e, dt, owner) {
    const ab = e.ab, inside = p => Math.hypot(p.st.x - e.x, p.st.z - e.z) < ab.radius && Math.abs(p.st.y - e.y) < 3; for (const t of m.enemiesOf(owner)) if (inside(t) && !m.invulnerable(t)) t.st.slow = Math.max(t.st.slow, ab.slow);
    if ((e.t -= dt) > 0) return; e.t += ab.every; m.emit('fx', e.slot, owner.id, ...at(e), 1, 0);
    for (const t of m.enemiesOf(owner)) if (inside(t)) m.damage(owner, t, ab.damage, effects(ab)); for (const a of m.alliesOf(owner)) if (inside(a)) { if (ab.heal) m.heal(owner, a, ab.heal); if (ab.ward) a.shield = Math.max(a.shield, ab.ward); }
  },
  turret(m, e, dt, owner) {
    const ab = e.ab, o = { x: e.x, y: e.y + 1.2, z: e.z }; let best = null, bd = ab.sight; for (const t of m.enemiesOf(owner)) { if (m.invulnerable(t) || m.cloaked(t)) continue; const d = Math.hypot(t.st.x - e.x, t.st.y - e.y, t.st.z - e.z); if (d < bd && lineOfSight(m.map, o, chest(t))) { bd = d; best = t; } }
    if (best) e.yaw = Math.atan2(best.st.x - e.x, best.st.z - e.z); if ((e.t -= dt) > 0 || !best) { e.t = Math.max(e.t, 0); return; } e.t = ab.every;
    const lead = bd / ab.wave.speed, x = best.st.x + best.st.vx * lead * 0.7 - o.x, y = best.st.y + 1 - o.y, z = best.st.z + best.st.vz * lead * 0.7 - o.z, L = Math.hypot(x, y, z) || 1; launch(m, owner, ab.wave, e.slot, { x: x / L, y: y / L, z: z / L }, o);
  },
  runner(m, e, dt, owner) {
    const ab = e.ab; let best = null, bd = ab.sight; for (const t of m.enemiesOf(owner)) { if (m.invulnerable(t) || m.cloaked(t)) continue; const d = Math.hypot(t.st.x - e.x, t.st.z - e.z) + Math.abs(t.st.y - e.y) * 2; if (d < bd) { bd = d; best = t; } }
    const g = best ? best.st : { x: owner.st.x + Math.sin(e.id * 2) * 2, y: owner.st.y, z: owner.st.z + Math.cos(e.id * 2) * 2 }, dx = g.x - e.x, dz = g.z - e.z, L = Math.hypot(dx, dz) || 1;
    if (L > 0.5) { const px = e.x, pz = e.z, v = Math.min(ab.speed * dt, L); e.x += dx / L * v; e.z += dz / L * v; if (pushOut(m.map, e, 0.35, 0.9) && Math.hypot(e.x - px, e.z - pz) < v * 0.4) { e.side ||= m.rng() < 0.5 ? 1 : -1; e.x -= dz / L * v * e.side; e.z += dx / L * v * e.side; pushOut(m.map, e, 0.35, 0.9); } e.yaw = Math.atan2(dx, dz); }
    const y = groundAt(m.map, e.x, e.z, e.y + 0.2); e.vy -= 23 * dt; e.y += e.vy * dt; if (e.y <= y) { e.y = y; e.vy = 0; } if (e.y < -10) e.life = 0;
    if (!best || L > 1.3 || Math.abs(g.y - e.y) > 1.8) return; e.life = 0; const c = { x: e.x, y: e.y + 0.7, z: e.z }; m.emit('fx', e.slot, owner.id, ...at(c), 1, 0); for (const t of inSphere(m, owner, c, ab.radius)) m.damage(owner, t, ab.damage, effects(ab, { knock: away(c, t, 4, 3) })); hitSummons(m, owner, c, ab.radius, ab.damage);
  },
  /** Regras possíveis: float (tira do chão), damage, slow, mark, weak, mute, pull, leech (vira vida), execute (derruba quem está quase caindo), heal, finale (estouro no fim). */
  field(m, e, dt, owner) {
    const ab = e.ab, inside = inField(m, owner, ab, e), end = ab.finale && !e.done && e.life < 0.1; e.t -= dt; const tick = e.t <= 0; if (tick) e.t += ab.every; let drunk = 0;
    for (const t of inside) {
      if (ab.slow) t.st.slow = Math.max(t.st.slow, ab.slow); if (ab.float) { t.st.vy += (Math.min(3, (e.y + ab.float - t.st.y) * 2.4) - t.st.vy) * Math.min(1, 6 * dt) + 23 * dt; t.st.ground = 0; if (t.st.y - e.y < 0.05) t.st.y += 0.03; } if (ab.pull) { const dx = e.x - t.st.x, dz = e.z - t.st.z, L = Math.hypot(dx, dz) || 1, k = Math.min(1, L / 1.2) * ab.pull * dt; t.st.vx += (dx * 1 - dz * 0.6) / L * k; t.st.vz += (dz * 1 + dx * 0.6) / L * k; }
      if (tick) { const real = m.damage(owner, t, ab.damage, effects(ab)); drunk += real; if (real) m.emit('hit', owner.id, e.slot, ...at(chest(t))); if (ab.execute && m.alive(t) && t.hp < t.def.health * ab.execute) { m.emit('fx', e.slot, owner.id, ...at(chest(t)), 2, t.id); m.damage(owner, t, (t.hp + t.shield) * 3 + 9, { crit: 1 }); } }
    }
    if (tick) { hitSummons(m, owner, { x: e.x, y: e.y + 0.8, z: e.z }, ab.radius, ab.damage); if (ab.leech && drunk) m.heal(owner, owner, drunk * ab.leech, true); if (ab.heal) for (const a of m.alliesOf(owner)) if (Math.hypot(a.st.x - e.x, a.st.z - e.z) < ab.radius && Math.abs(a.st.y - e.y) < 4) m.heal(owner, a, ab.heal); }
    if (end) { e.done = true; const F = ab.finale, c = { x: e.x, y: e.y + 0.9, z: e.z }; m.emit('fx', e.slot, owner.id, ...at(e), 1, 0); for (const t of inSphere(m, owner, c, F.radius)) m.damage(owner, t, F.damage, { knock: away(c, t, F.knock, F.lift), crit: 1 }); hitSummons(m, owner, c, F.radius, F.damage); }
  },
  tide(m, e, dt, owner) {
    const ab = e.ab, d = e.d, step = ab.speed * dt; e.x += d.x * step; e.z += d.z * step; const y = groundAt(m.map, e.x, e.z, e.y + 1.5); if (y > -5) e.y += clamp(y - e.y, -8 * dt, 8 * dt);
    const rel = t => { const x = t.x - e.x, z = t.z - e.z; return { f: x * d.x + z * d.z, s: Math.abs(x * d.z - z * d.x) }; };
    for (const t of m.enemiesOf(owner)) {
      const { f, s } = rel(t.st); if (m.invulnerable(t) || s > ab.width / 2 || f < -1.4 || f > 1.2 || Math.abs(t.st.y - e.y) > 3.6) continue; const v = t.st.vx * d.x + t.st.vz * d.z, k = Math.max(0, ab.speed * 0.92 - v); t.st.vx += d.x * k; t.st.vz += d.z * k; t.st.dashT = 0;
      if (!e.hit.has(t.id)) { e.hit.add(t.id); m.damage(owner, t, ab.damage, { knock: [d.x, d.z, 0, 4.5], crit: 1 }); m.emit('hit', owner.id, e.slot, ...at(chest(t))); }
    }
    for (const a of m.alliesOf(owner)) { const { f, s } = rel(a.st); if (s < ab.width / 2 && Math.abs(f) < 1.6 && !e.hit.has(a.id)) { e.hit.add(a.id); m.heal(owner, a, ab.heal); a.boost = { ...ab.boost }; } }
    for (const t of m.entities) if (t.hp > 0 && t.team !== e.team && !e.hit.has('s' + t.id)) { const { f, s } = rel(t); if (s < ab.width / 2 && Math.abs(f) < 1.6) { e.hit.add('s' + t.id); hurtSummon(m, owner, t, ab.damage); } }
  },
};
