// Contas que os comportamentos dividem: quem está no alcance, empurrões, projéteis e pontos do chão.
import { PLAYER } from '../config.js';
import { r2, clamp, aimDir } from '../math.js';
import { groundAt, cameraRay } from '../physics.js';

export const chest = p => ({ x: p.st.x, y: p.st.y + 1.1, z: p.st.z });
export const at = p => [r2(p.x), r2(p.y), r2(p.z)];

/** Inimigos num cone à frente do jogador, sem parede no meio. */
export function inCone(m, p, range, angle) {
  const d = aimDir(p.st.yaw, clamp(p.st.pitch, -0.7, 0.7)), c = Math.cos(angle * Math.PI / 180);
  return m.enemiesOf(p).filter(q => {
    const e = m.seen(p, q), x = e.st.x - p.st.x, y = e.st.y - p.st.y, z = e.st.z - p.st.z, L = Math.hypot(x, y, z);
    return L < range + PLAYER.radius && (L < 1.1 || (x * d.x + y * d.y + z * d.z) / L > c) && m.sees(p, e);
  });
}
export const inSphere = (m, p, c, r) => m.enemiesOf(p).filter(e => Math.hypot(e.st.x - c.x, e.st.y + 0.9 - c.y, e.st.z - c.z) < r + PLAYER.radius);
/** Aliados em volta, contando quem usou. */
export const near = (m, p, r) => m.alliesOf(p).filter(a => Math.hypot(a.st.x - p.st.x, a.st.y - p.st.y, a.st.z - p.st.z) < r);
export const away = (c, e, f = 0, lift) => [e.st.x - c.x || 0.01, e.st.z - c.z, f, lift];
/** Altura do corpo de uma invocação na linha y: as pequenas têm um centro só (0,5 m), as altas podem ser acertadas dos pés à cabeça. */
export const bodyY = (e, y) => e.y + (e.tall ? clamp(y - e.y, 0.5, e.tall - 0.5) : 0.5);
/** Distância de um ponto até o corpo de uma invocação. */
export const bodyGap = (e, c) => Math.hypot(e.x - c.x, bodyY(e, c.y) - c.y, e.z - c.z) - (e.girth || 0);
/** Distância do corpo até uma linha que sai de o na direção d. L: até onde a linha vai. Devolve [distância, lugar na linha]. */
export function bodyRay(e, o, d, L) {
  const x = e.x - o.x, z = e.z - o.z, h = Math.hypot(d.x, d.z), k = h > 1e-4 ? clamp((x * d.x + z * d.z) / (h * h), 0, L) : 0, y = bodyY(e, o.y + d.y * k) - o.y, t = clamp(x * d.x + y * d.y + z * d.z, 0, L);
  return [Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) - (e.girth || 0), t];
}
export const hitSummons = (m, p, c, r, dmg) => { for (const e of m.entities) if (e.hp && e.team !== p.team && bodyGap(e, c) < r + 0.6) hurtSummon(m, p, e, dmg); };
export function hurtSummon(m, p, e, dmg) {
  e.hp -= dmg; m.emit('hit', p.id, 0, r2(e.x), r2(e.y + (e.tall ? e.tall * 0.55 : 0.6)), r2(e.z)); if (e.hp <= 0) e.life = 0;
  if (e.tall) { m.emit('sd', p.id, e.id, Math.round(dmg)); p.ult = Math.min(100, p.ult + dmg * m.cfg.ultimate.perDamage * 0.5); }   // bater em um colosso conta: mostra o número e enche um pouco a suprema
}

export function launch(m, p, ab, slot, dir, o) {
  const q = { id: m.nextId++, owner: p, team: p.team, ab, slot, x: o.x, y: o.y, z: o.z, dx: dir.x, dy: dir.y, dz: dir.z, life: ab.life, hit: ab.pierce ? new Set() : null };
  m.projectiles.push(q); m.emit('ps', q.id, p.id, slot, ...at(o), r2(dir.x * ab.speed), r2(dir.y * ab.speed), r2(dir.z * ab.speed)); return q;
}
/** Ponto do chão sob a mira, limitado ao alcance. */
export function groundTarget(m, p, range) {
  const a = m.aimPoint(p, 60), o = p.st, dx = a.x - o.x, dz = a.z - o.z, L = Math.hypot(dx, dz), k = L > range ? range / L : 1, x = o.x + dx * k, z = o.z + dz * k; let y = groundAt(m.map, x, z, Math.max(a.y + 0.3, o.y)); if (y < -5) y = o.y;
  return { x, y, z };
}
/** Leva alguém até perto de um ponto, pelo mesmo caminho de um avanço (o cliente de quem é levado consegue prever). */
export function dragTo(m, e, to, speed, stop, max = 9) {
  const dx = to.x - e.st.x, dy = to.y - e.st.y, dz = to.z - e.st.z, L = Math.hypot(dx, dz), t = Math.min(max, Math.max(0, L - stop) / speed); if (!m.alive(e) || t < 0.03 || m.invulnerable(e)) return;
  e.st.dashT = e.dragT = t; e.st.surgeT = 0; e.st.dvx = dx / L * speed; e.st.dvz = dz / L * speed; e.st.dvy = clamp(dy / t + 23 * t * 0.25, -10, 12);
}
/** Quem está mais perto da mira, à vista. allies: procura na própria equipe em vez da outra. */
export function underAim(m, p, { range, angle }, allies = false) {
  const d = aimDir(p.st.yaw, p.st.pitch); let best = null, bk = Math.cos(angle * Math.PI / 180);
  for (const e of allies ? m.alliesOf(p) : m.enemiesOf(p)) {
    if (e === p || !allies && (m.invulnerable(e) || m.cloaked(e))) continue;
    const o = cameraRay(p.st).pivot, { st } = m.seen(p, e), x = st.x - o.x, y = st.y + 1 - o.y, z = st.z - o.z, L = Math.hypot(x, y, z), k = (x * d.x + y * d.y + z * d.z) / (L || 1); if (L < range && k > bk && m.sees(p, e)) { bk = k; best = e; }
  }
  return best;
}
/** Arranca escudo e reforços. */
export const strip = e => { e.shield = 0; e.empower = e.boost = e.brace = e.parry = e.shelter = e.charge = null; };
/** Atrasa as habilidades, menos a suprema, em tantos segundos. */
export function setback(e, by) {
  for (let i = 1; i < 4; i++) if (!e.def.abilities[i].ultimate) e.cds[i] = Math.min(e.def.abilities[i].cooldown, e.cds[i] + by);
}
/** Desfaz as invocações e áreas da outra equipe em volta de um ponto. As que vêm de uma suprema só cedem a outra suprema. */
export function quench(m, p, ab, c) {
  for (const e of m.entities) if (e.ab && e.team !== p.team && e.life > 0 && (ab.ultimate || !e.ab.ultimate) && Math.hypot(e.x - c.x, e.z - c.z) < ab.radius && Math.abs(e.y - c.y) < 5) { e.done = true; e.life = 0; }
}
/** Efeitos que uma habilidade pode deixar no alvo, além do dano: só repassa os que a definição traz. */
export const effects = (ab, extra) => ({ root: ab.root, mute: ab.mute, stun: ab.stun, mark: ab.mark, frail: ab.frail, weak: ab.weak, poison: ab.poison, ...extra });
