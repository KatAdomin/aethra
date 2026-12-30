// Terceira leva de comportamentos: marcas que chamam raios, posturas, chuvas de objetos, tropas e armaduras.
// Mesma regra dos outros arquivos: tudo vem da definição, então servem em qualquer personagem e em qualquer espaço.
import { PLAYER } from '../config.js';
import { r2, clamp, aimDir } from '../math.js';
import { raycast, groundAt, lineOfSight } from '../physics.js';
import { rayPlayer } from './match.js';
import { only, place, repeat } from './arts.js';
import { chest, at, inCone, inSphere, near, away, hitSummons, hurtSummon, launch, groundTarget, underAim, effects } from './common.js';

const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Inimigos à vista dentro de um raio, do mais perto para o mais longe. */
const around = (m, p, r) => m.enemiesOf(p).filter(e => !m.invulnerable(e) && !m.cloaked(e) && Math.hypot(e.st.x - p.st.x, e.st.y - p.st.y, e.st.z - p.st.z) < r && m.sees(p, e)).sort((a, b) => flatDist(a.st, p.st) - flatDist(b.st, p.st));
/** Algo cai do alto em um ponto. O aviso sai com a = kind; a batida, com a = 10 + kind. */
function drop(m, p, slot, g, D, kind) {
  const { def } = p; m.emit('fx', slot, p.id, ...at(g), kind, r2(D.delay));
  m.after(D.delay, () => {
    if (p.def !== def || !m.players.has(p.id)) return; const c = { x: g.x, y: g.y + 0.8, z: g.z }; m.emit('fx', slot, p.id, ...at(g), 10 + kind, 0);
    for (const e of inSphere(m, p, c, D.radius)) if (lineOfSight(m.map, { ...g, y: g.y + 1.6 }, chest(e))) m.damage(p, e, D.damage * (1 - 0.4 * Math.min(1, flatDist(e.st, g) / D.radius)), { knock: away(g, e, D.knock, D.lift), stun: D.stun, crit: D.stun ? 1 : 0 });
    hitSummons(m, p, c, D.radius, D.damage);
  });
}

export const FEATS = {
  /** Armadura: força enquanto durar e canhões nos ombros que atiram sozinhos em quem estiver à vista. */
  mech: {
    fire(m, p, ab, slot) {
      const E = p.empower = { t: ab.duration, speed: 1, haste: 1, power: 1, name: ab.name, ...ab.gains }; p.shield = Math.max(p.shield, ab.shield); m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      repeat(m, p, Math.floor(ab.duration / ab.every), ab.every, i => {
        if (p.empower !== E || !i) return; const e = around(m, p, ab.sight)[0]; if (!e) return;
        const side = i % 2 ? 0.95 : -0.95, o = { x: p.st.x - Math.cos(p.st.yaw) * side, y: p.st.y + 2.7, z: p.st.z + Math.sin(p.st.yaw) * side }, lead = flatDist(e.st, o) / ab.wave.speed * 0.7, x = e.st.x + e.st.vx * lead - o.x, y = e.st.y + 0.9 - o.y, z = e.st.z + e.st.vz * lead - o.z, L = Math.hypot(x, y, z) || 1;
        launch(m, p, ab.wave, slot, { x: x / L, y: y / L, z: z / L }, o);
      });
    },
  },
  /** Raio em cada inimigo marcado: gasta as marcas e salta para quem estiver ao lado. */
  thunder: {
    targets: (m, p, ab) => m.enemiesOf(p).filter(e => e.marks.has(p.id) && !m.invulnerable(e) && flatDist(e.st, p.st) < ab.range),
    ready(m, p, ab) { return this.targets(m, p, ab).length > 0; },
    fire(m, p, ab, slot) {
      const hit = new Set(); m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      for (const e of this.targets(m, p, ab)) {
        const n = e.marks.get(p.id).n; e.marks.delete(p.id); hit.add(e.id); m.emit('fx', slot, p.id, ...at(e.st), n, e.id); m.damage(p, e, ab.base + ab.perMark * n, { crit: 1, stun: n >= ab.full ? ab.stun : 0 });
        for (const t of inSphere(m, p, chest(e), ab.arc.radius)) if (!hit.has(t.id) && !t.marks.has(p.id)) { hit.add(t.id); m.emit('fx', slot, p.id, ...at(chest(t)), 0, e.id); m.damage(p, t, ab.arc.damage); }
      }
    },
  },
  /** Vários companheiros de uma vez (ver STEP.hound). */
  legion: {
    fire(m, p, ab, slot) {
      only(m, p, 'hound'); p.shield = Math.max(p.shield, ab.shield); m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      for (let i = 0; i < ab.count; i++) { const a = p.st.yaw + (i - (ab.count - 1) / 2) * 0.8, x = p.st.x + Math.sin(a) * 1.8, z = p.st.z + Math.cos(a) * 1.8; place(m, p, 'hound', ab, slot, { x, y: Math.max(groundAt(m.map, x, z, p.st.y + 0.6), p.st.y - 2), z }, { hp: ab.health, vy: 0, t: 0.3 + i * 0.15, spot: i / ab.count * 6.283 }); }
    },
  },
  /** Tiros seguidos que procuram o alvo sozinhos; o último vale mais. Sem ninguém à vista, não é gasta. */
  salvo: {
    ready: (m, p, ab) => !!underAim(m, p, ab),
    fire(m, p, ab, slot) {
      repeat(m, p, ab.count, ab.every, i => {
        const e = underAim(m, p, { range: ab.range + 6, angle: ab.angle * 1.4 }) || around(m, p, ab.range)[0], last = i === ab.count - 1;
        if (!e) { const o = m.muzzle(p), d = m.aimFrom(p, o), L = raycast(m.map, o, d, ab.range); m.emit('fx', slot, p.id, r2(o.x + d.x * L), r2(o.y + d.y * L), r2(o.z + d.z * L), i + 1, 0); return; }
        m.emit('fx', slot, p.id, ...at(chest(e)), last ? 9 : i + 1, e.id); m.damage(p, e, last ? ab.last : ab.damage, { crit: last ? 1 : 0, knock: last ? away(p.st, e, ab.knock, 3) : null });
      });
    },
  },
  /** Postura: rebate projéteis e corta quem entrar no círculo. */
  stance: {
    fire(m, p, ab, slot) {
      const cut = new Map(); p.parry = { t: ab.duration, r: ab.radius / 0.75, slot }; m.emit('fx', slot, p.id, ...at(p.st), 0, 0);
      repeat(m, p, Math.round(ab.duration / 0.1), 0.1, () => {
        for (const e of around(m, p, ab.radius + PLAYER.radius)) { if (cut.get(e.id) > m.time) continue; const first = !cut.has(e.id); cut.set(e.id, m.time + ab.every); m.emit('fx', slot, p.id, ...at(chest(e)), 1, e.id); m.damage(p, e, first ? ab.damage : ab.damage * 0.6, { crit: first ? 1 : 0, knock: away(p.st, e, first ? ab.knock : 1), root: first ? ab.root : 0 }); }
        for (const e of m.entities) if (e.hp > 0 && e.team !== p.team && flatDist(e, p.st) < ab.radius + (e.girth || 0) && !(cut.get('s' + e.id) > m.time)) { cut.set('s' + e.id, m.time + ab.every); hurtSummon(m, p, e, ab.damage); }
      });
    },
  },
  /** Um saque só: atravessa em linha reta e o corte vem depois. */
  iai: {
    fire(m, p, ab, slot) {
      const d = aimDir(p.st.yaw, 0), o = chest(p), L = Math.max(0.6, raycast(m.map, o, d, ab.range) - 0.7), hits = m.enemiesOf(p).filter(e => { const t = rayPlayer(o, d, { st: { ...m.seen(p, e).st, y: e.st.y - 0.6 } }, ab.width); return t !== null && t < L + 1.2 && Math.abs(e.st.y - p.st.y) < 2.4; });
      p.shield = Math.max(p.shield, ab.shield); m.emit('fx', slot, p.id, ...at(o), r2(p.st.yaw), r2(L)); Object.assign(p.st, { dashT: L / 85, dvx: d.x * 85, dvz: d.z * 85, dvy: 0.5, surgeT: 0 }); p.dragT = 0; p.dashHits = new Set(m.enemiesOf(p).map(e => e.id));
      for (const e of m.entities) if (e.hp > 0 && e.team !== p.team) { const x = e.x - o.x, z = e.z - o.z, t = clamp(x * d.x + z * d.z, 0, L); if (Math.hypot(x - d.x * t, z - d.z * t) < ab.width + 0.6 + (e.girth || 0) && Math.abs(e.y - p.st.y) < 2.4) hurtSummon(m, p, e, ab.damage); }
      m.after(ab.delay, () => { for (const e of hits) if (m.alive(e)) { m.emit('fx', slot, p.id, ...at(chest(e)), 9, e.id); m.damage(p, e, ab.damage, { crit: 1, stun: ab.stun }); } });
    },
  },
  /** Roda que acompanha quem usa, fere e cala quem está perto e rebate projéteis (ver FEAT_STEPS.storm). */
  maelstrom: {
    fire(m, p, ab, slot) { only(m, p, 'storm'); p.shield = Math.max(p.shield, ab.shield); p.parry = { t: ab.duration, r: ab.radius * 0.8, slot }; p.boost = { t: ab.duration, speed: ab.speed }; place(m, p, 'storm', ab, slot, p.st, { t: 0.05 }); m.emit('fx', slot, p.id, ...at(p.st), 0, 0); },
  },
  /** Rajada para a frente: joga os inimigos longe e apressa os aliados. */
  gust: {
    fire(m, p, ab, slot) {
      const c = chest(p), d = aimDir(p.st.yaw, 0), k = Math.cos(ab.angle * Math.PI / 180); m.emit('fx', slot, p.id, ...at(c), r2(p.st.yaw), r2(p.st.pitch));
      for (const e of inCone(m, p, ab.range, ab.angle)) { m.damage(p, e, ab.damage, effects(ab, { knock: [d.x, d.z, ab.knock, ab.lift] })); m.emit('hit', p.id, slot, ...at(chest(e))); }
      for (const a of near(m, p, ab.range)) { const x = a.st.x - p.st.x, z = a.st.z - p.st.z, L = Math.hypot(x, z); if (a !== p && L > 1 && (x * d.x + z * d.z) / L < k) continue; a.boost = { ...ab.boost }; if (ab.heal) m.heal(p, a, ab.heal); }
      const back = m.projectiles.filter(q => q.team !== p.team && !q.ab.ultimate && Math.hypot(q.x - c.x, q.z - c.z) < ab.range && ((q.x - c.x) * d.x + (q.z - c.z) * d.z) > k * Math.hypot(q.x - c.x, q.z - c.z)); for (const q of back) { q.life = -1; m.emit('pe', q.id, ...at(q), 0); }   // o vento derruba o que vem voando
      hitSummons(m, p, { x: c.x + d.x * ab.range * 0.5, y: c.y, z: c.z + d.z * ab.range * 0.5 }, ab.range * 0.45, ab.damage);
    },
  },
  /** Vista do alto: mostra onde estão os inimigos em volta, mesmo atrás de paredes, e os deixa frágeis. */
  scout: {
    ready: (m, p, ab) => m.enemiesOf(p).some(e => !m.invulnerable(e) && flatDist(e.st, p.st) < ab.radius),
    fire(m, p, ab, slot) { m.emit('fx', slot, p.id, ...at(p.st), 0, 0); for (const e of m.enemiesOf(p)) if (!m.invulnerable(e) && flatDist(e.st, p.st) < ab.radius) { m.damage(p, e, ab.damage, effects(ab)); m.emit('fx', slot, p.id, ...at(chest(e)), 1, e.id); } },
  },
  /** Um objeto cai no ponto mirado. */
  crate: { fire(m, p, ab, slot) { drop(m, p, slot, groundTarget(m, p, ab.range), ab, 1); } },
  /** Chuva de objetos numa área; no fim, um enorme. */
  downpour: {
    fire(m, p, ab, slot) {
      const g = groundTarget(m, p, ab.range); m.emit('fx', slot, p.id, ...at(g), 0, 0);
      repeat(m, p, ab.count, ab.every, i => {
        const L = m.enemiesOf(p).filter(e => !m.invulnerable(e) && flatDist(e.st, g) < ab.spread + 1), e = i % 3 && L[i % (L.length || 1)], a = m.rng() * 6.283, r = e ? 0.7 : Math.sqrt(m.rng()) * ab.spread, x = (e ? e.st.x : g.x) + Math.cos(a) * r, z = (e ? e.st.z : g.z) + Math.sin(a) * r, y = groundAt(m.map, x, z, g.y + 2.5); if (y > g.y - 6) drop(m, p, slot, { x, y, z }, ab, 1 + i % 4);
      });
      const { def } = p; m.after(ab.count * ab.every + 0.1, () => { if (m.alive(p) && p.def === def) drop(m, p, slot, g, ab.last, 5); });
    },
  },
  /** O corpo estoura: onda em volta, uma segunda leva de estouros ao redor, e a pessoa se refaz. */
  rupture: {
    fire(m, p, ab, slot) {
      const c = { ...p.st, y: p.st.y + 1 }, { def } = p; m.emit('fx', slot, p.id, ...at(p.st), 0, 0); m.heal(p, p, ab.heal); p.shield = Math.max(p.shield, ab.shield);
      for (const e of inSphere(m, p, c, ab.radius)) if (m.sees(p, e)) m.damage(p, e, ab.damage * (1 - 0.4 * Math.min(1, flatDist(e.st, c) / ab.radius)), { knock: away(c, e, ab.knock, ab.lift), crit: 1 });
      hitSummons(m, p, c, ab.radius, ab.damage);
      const S = ab.shards; for (let i = 0; i < S.count; i++) { const a = i / S.count * 6.283 + p.st.yaw, d = { x: Math.sin(a), y: 0, z: Math.cos(a) }, L = Math.min(S.reach, raycast(m.map, c, d, S.reach + 0.5) - 0.5), x = c.x + d.x * L, z = c.z + d.z * L, g = { x, y: groundAt(m.map, x, z, c.y + 0.5), z }; if (g.y < c.y - 6) continue;
        m.after(S.delay + i * 0.05, () => { if (p.def !== def || !m.players.has(p.id)) return; const q = { ...g, y: g.y + 0.8 }; m.emit('fx', slot, p.id, ...at(g), 1, i); for (const e of inSphere(m, p, q, S.radius)) m.damage(p, e, S.damage, { knock: away(q, e, 4, 4) }); hitSummons(m, p, q, S.radius, S.damage); }); }
    },
  },
};

export const FEAT_STEPS = {
  storm(m, e, dt, owner) {
    const ab = e.ab, o = owner.st; if (owner.dead > 0) { e.life = 0; return; } Object.assign(e, { x: o.x, y: o.y, z: o.z, yaw: o.yaw }); if ((e.t -= dt) > 0) return; e.t += ab.every; const c = chest(owner);
    for (const t of inSphere(m, owner, c, ab.radius)) if (Math.abs(t.st.y - o.y) < 2.6 && m.sees(owner, t)) { m.damage(owner, t, ab.damage, effects(ab, { knock: away(t.st, owner, ab.pull) })); m.emit('hit', owner.id, e.slot, ...at(chest(t))); }
    hitSummons(m, owner, c, ab.radius, ab.damage);
  },
};
