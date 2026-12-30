// Feras maiores: a ave que mergulha em linha e o colosso que só aparece se o ritual chegar ao fim.
// Mesma regra dos outros arquivos: os números vêm da definição, então servem em qualquer personagem e em qualquer espaço.
import { r2, clamp } from '../math.js';
import { raycast, groundAt, lineOfSight, pushOut } from '../physics.js';
import { navOf } from './nav.js';
import { only, place } from './arts.js';
import { chest, at, inSphere, away, hitSummons, hurtSummon, underAim, bodyGap } from './common.js';

const GRAVITY = 23, turnTo = (e, yaw, k) => { const d = yaw - e.yaw; e.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, k); };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const BEASTS = {
  /** Uma ave sai de trás de quem usou e voa até o inimigo sob a mira (ou em linha reta). Quem ela atinge fica paralisado. */
  swoop: {
    fire(m, p, ab, slot) {
      const s = p.st, up = Math.min(1.3, raycast(m.map, chest(p), { x: 0, y: 1, z: 0 }, 1.6) - 0.3), o = { x: s.x, y: s.y + 1.1 + up, z: s.z }, prey = underAim(m, p, ab), d = prey ? unit(o, chest(prey)) : m.aimFrom(p, o);
      const e = place(m, p, 'thunderbird', ab, slot, o, { d, prey: prey?.id, hit: new Set(), yaw: Math.atan2(d.x, d.z), life: ab.range / ab.speed }); m.emit('fx', slot, p.id, ...at(o), 0, e.id);
    },
  },
  /** Só chega aqui quem sobreviveu ao ritual inteiro (veja `vow` em match.js). */
  ritual: {
    fire(m, p, ab, slot) {
      only(m, p, 'general'); const s = p.st, k = Math.max(0, raycast(m.map, chest(p), { x: Math.sin(s.yaw), y: 0, z: Math.cos(s.yaw) }, 4) - 1.2), f = Math.min(k, 2.8); let x = s.x + Math.sin(s.yaw) * f, z = s.z + Math.cos(s.yaw) * f, y = groundAt(m.map, x, z, s.y + 0.6);
      if (Math.abs(y - s.y) > 3) { x = s.x; z = s.z; y = Math.max(groundAt(m.map, x, z, s.y + 0.6), s.y - 4); }
      const e = place(m, p, 'general', ab, slot, { x, y, z }, { hp: ab.health, tall: ab.tall, girth: ab.girth, vy: 0, age: 0, n: 0, rest: 0, hop: 2, look: 0, st: { x, y, z, vx: 0, vy: 0, vz: 0 }, safe: { x, y, z } }); m.emit('fx', slot, p.id, ...at(e), 0, e.id);
    },
  },
};
const unit = (a, b) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z) || 1; return { x: x / L, y: y / L, z: z / L }; };

/** Pancada do colosso. O dano dele não enche a suprema de quem o chamou: senão um ritual pagaria o próximo. */
function pound(m, e, owner, c, r, dmg, force, lift, stun) {
  const u = owner.ult, eye = { x: e.x, y: e.y + 1.8, z: e.z };
  for (const t of inSphere(m, owner, { x: c.x, y: c.y + 0.9, z: c.z }, r)) if (lineOfSight(m.map, eye, chest(t))) { m.emit('hit', owner.id, e.slot, ...at(chest(t))); m.damage(owner, t, dmg, { knock: away(e, t, force, lift), stun }); }
  hitSummons(m, owner, c, r, dmg); owner.ult = u;
}
const ahead = (e, f) => ({ x: e.x + Math.sin(e.yaw) * f, y: e.y, z: e.z + Math.cos(e.yaw) * f });
/** Inimigo mais perto; andares diferentes pesam mais. Continua no mesmo alvo se a diferença for pequena. */
function hunt(m, e, owner) {
  let best = null, bd = e.ab.sight; for (const t of m.enemiesOf(owner)) { if (m.invulnerable(t) || m.cloaked(t)) continue; const d = flat(t.st, e) + Math.abs(t.st.y - e.y) * 2 - (t.id === e.prey ? 3 : 0); if (d < bd) { bd = d; best = t; } } e.prey = best?.id; return best;
}
/** Um passo pelo chão: sobe degraus altos, escorrega nas paredes. Devolve quanto andou. */
function stride(m, e, g, v, dt) {
  const dx = g.x - e.x, dz = g.z - e.z, L = Math.hypot(dx, dz) || 1, q = { x: e.x + dx / L * v * dt, y: e.y + 0.5, z: e.z + dz / L * v * dt }; pushOut(m.map, q, 0.75, 1.6);
  if (flat(q, e) < v * dt * 0.4) { e.side ||= m.rng() < 0.5 ? 1 : -1; q.x += -dz / L * v * dt * e.side; q.z += dx / L * v * dt * e.side; pushOut(m.map, q, 0.75, 1.6); } else e.side = 0;
  const d = flat(q, e); if (groundAt(m.map, q.x, q.z, e.y + 0.9) < e.y - 7) return 0; e.x = q.x; e.z = q.z; turnTo(e, Math.atan2(dx, dz), 9 * dt); return d;   // não anda para o vazio
}
function fall(m, e, dt) { const y = groundAt(m.map, e.x, e.z, e.y + 0.9); e.vy -= GRAVITY * dt; e.y += e.vy * dt; const down = e.y <= y; if (down) { e.y = y; e.vy = 0; if (!e.leap) e.safe = { x: e.x, y, z: e.z }; } else if (e.y < -8) { Object.assign(e, e.safe, { vy: 0, leap: null }); } return down; }

export const BEAST_STEPS = {
  thunderbird(m, e, dt, owner) {
    const ab = e.ab, prey = m.players.get(e.prey), L = ab.speed * dt; let d = e.d;
    if (prey && m.alive(prey) && !m.invulnerable(prey)) { const w = unit(e, chest(prey)), k = Math.min(1, ab.turn * dt); d = e.d = unit({ x: 0, y: 0, z: 0 }, { x: d.x + (w.x - d.x) * k, y: d.y + (w.y - d.y) * k, z: d.z + (w.z - d.z) * k }); }
    if (e.gone) d.y = Math.min(0.75, d.y + 2.6 * dt);                 // depois de atingir alguém, sobe e some
    const wall = raycast(m.map, e, d, L + 0.5); if (wall < L + 0.5) { e.life = 0; m.emit('fx', e.slot, owner.id, ...at(e), 2, e.id); if (!e.gone) shock(m, e, owner); return; }
    e.x += d.x * L; e.y += d.y * L; e.z += d.z * L; e.yaw = Math.atan2(d.x, d.z); if (!e.gone) shock(m, e, owner);
  },
  general(m, e, dt, owner) {
    const ab = e.ab, s = e.st, px = e.x, pz = e.z; e.age += dt; e.hop -= dt; e.rest -= dt;
    if (e.leap) {
      const l = e.leap; if ((l.wait -= dt) > 0) { turnTo(e, l.yaw, 10 * dt); fall(m, e, dt); }
      else { if (!l.up) { l.up = true; e.vy = l.vy; e.y += 0.05; } const q = { x: e.x + l.vx * dt, y: e.y + 0.5, z: e.z + l.vz * dt }; pushOut(m.map, q, 0.75, 1.6); e.x = q.x; e.z = q.z; if (fall(m, e, dt) && l.wait < -0.15) { e.leap = null; e.hop = ab.leapEvery; e.rest = 0.45; m.emit('fx', e.slot, owner.id, ...at(e), 7, e.id); pound(m, e, owner, e, ab.slamRadius, ab.leap, 7, 6); } }
    } else {
      fall(m, e, dt); if (e.age > ab.rise) {
        if ((e.look -= dt) <= 0) { e.look = 0.25; hunt(m, e, owner); } const t = m.players.get(e.prey), on = t && m.alive(t);
        if (e.act) {
          const a = e.act; if (on && a.t > 0.16) turnTo(e, Math.atan2(t.st.x - e.x, t.st.z - e.z), 7 * dt); if (on && flat(t.st, e) > 2.2) stride(m, e, ahead(e, 3), 2.4, dt);
          if ((a.t -= dt) <= 0) { e.act = null; const heavy = a.k === 3, c = ahead(e, heavy ? 2.1 : 2.2); m.emit('fx', e.slot, owner.id, ...at(c), heavy ? 6 : 5, e.id); pound(m, e, owner, c, heavy ? ab.slamRadius : ab.reach, heavy ? ab.slam : ab.damage, heavy ? 4 : 7, heavy ? 7 : 2.5); }
        } else if (on) {
          const D = flat(t.st, e), dy = t.st.y - e.y, sees = lineOfSight(m.map, { x: e.x, y: e.y + 2.4, z: e.z }, chest(t));
          if (D < ab.reach + 1.1 && Math.abs(dy) < 2.6 && sees) { if (e.rest <= 0) { const k = ++e.n % 3 || 3, w = k === 3 ? ab.wind * 1.5 : ab.wind; e.act = { k, t: w }; e.rest = ab.every; m.emit('fx', e.slot, owner.id, ...at(e), k, e.id); } else turnTo(e, Math.atan2(t.st.x - e.x, t.st.z - e.z), 6 * dt); }
          else if (e.hop <= 0 && e.rest <= 0 && sees && D > 3 && D < ab.leapRange && dy < 7 && (D > 8 || Math.abs(dy) > 1.6 || e.stuck > 0.5)) { const T = clamp(D / 17, 0.6, 1.15) + Math.max(0, dy) * 0.04; e.leap = { wait: 0.32, yaw: Math.atan2(t.st.x - e.x, t.st.z - e.z), vx: (t.st.x - e.x) / T, vz: (t.st.z - e.z) / T, vy: dy / T + GRAVITY * T / 2 }; e.stuck = 0; m.emit('fx', e.slot, owner.id, ...at(e), 4, e.id); }
          else {                                                       // sem visão direta, dá a volta pelo mesmo caminho que os bots usam
            let g = t.st; if (!sees || Math.abs(dy) > 1.6) { if ((e.plan = (e.plan || 0) - dt) <= 0) { e.plan = 0.7; e.path = navOf(m.map).path(e, t.st); } while (e.path?.length && flat(e.path[0], e) < 1.4) e.path.shift(); if (e.path?.length) g = e.path[0]; } else e.path = null;
            const v = ab.speed * dt; e.stuck = stride(m, e, g, ab.speed, dt) < v * 0.3 ? (e.stuck || 0) + dt : 0;
          }
        } else if (m.alive(owner) && flat(owner.st, e) > 5) stride(m, e, owner.st, ab.speed * 0.8, dt);
      }
    }
    Object.assign(s, { vx: (e.x - px) / dt, vz: (e.z - pz) / dt, x: e.x, y: e.y, z: e.z });
  },
};
/** Descarga no caminho da ave: fere e paralisa cada um uma vez só. */
function shock(m, e, owner) {
  const ab = e.ab, L = inSphere(m, owner, { x: e.x, y: e.y, z: e.z }, ab.radius).filter(t => !e.hit.has(t.id) && !m.invulnerable(t));
  for (const t of L) { e.hit.add(t.id); m.emit('fx', e.slot, owner.id, ...at(chest(t)), 1, t.id); m.damage(owner, t, ab.damage, { stun: ab.stun, knock: [e.d.x, e.d.z, ab.knock] }); }
  for (const t of m.entities) if (t.hp > 0 && t.team !== e.team && !e.hit.has('s' + t.id) && bodyGap(t, e) < ab.radius + 0.5) { e.hit.add('s' + t.id); L.push(t); m.emit('fx', e.slot, owner.id, ...at(e), 1, 0); hurtSummon(m, owner, t, ab.damage); }
  if (L.length) { e.gone = 1; e.prey = 0; e.life = Math.min(e.life, 0.55); }
}
