// Chamada: um contra um para libertar um personagem. Quem ele é e quanto custa ficam em shared/honor.js; aqui, só a luta.
import { r2 } from '../math.js';
import { clock, base } from './control.js';

const OUT = 600;                                                      // eliminado: volta quando a contagem recomeça
/** power: quanto o personagem que está sendo libertado leva de dano a mais. */
export const DUEL = { target: 3, lock: 4, pause: 2.6, time: 480, extra: 60, power: 1.5 };
export default {
  id: 'call', name: 'Chamada', short: 'Chamada', online: true, duel: true, target: DUEL.target, noObjective: true, config: { teamSize: 1, respawnTime: OUT },
  desc: `Um contra um para libertar um personagem. Vence quem fizer ${DUEL.target} pontos.`,
  help: `Você enfrenta o personagem que quer libertar, um contra um. Cada eliminação vale um ponto. A cada ponto os dois voltam para a base e a contagem recomeça. Quem fizer ${DUEL.target} pontos primeiro vence. Para ajudar, ele leva ${String(DUEL.power).replace('.', ',')}× de dano. Se você perder ou sair, ele continua bloqueado. Depois de ${DUEL.time / 60} minutos, vence quem estiver na frente.`,
  init: () => ({ score: [0, 0], round: 1, lock: DUEL.lock, pause: 0, last: -1, t: DUEL.time }),
  start(m) { for (const p of m.players.values()) p.soft = p.bot ? DUEL.power : 1; },
  /** Durante a contagem ninguém sai da base. */
  held: o => o.lock > 0,
  step(m, dt) {
    const o = m.obj; if (o.pause > 0) { if ((o.pause -= dt) <= 0) this.next(m); return; } if (o.lock > 0) { if ((o.lock -= dt) <= 0) m.emit('unlock'); return; } clock(m, dt, DUEL.extra);
  },
  /** Quem cai sozinho também dá o ponto. Com o ponto decidido, nada mais conta até a contagem seguinte. */
  onKill(m, p) { const o = m.obj, w = 1 - p.team; if (m.phase !== 'play' || o.pause > 0) return; o.last = w; m.emit('round', w, ++o.score[w]); if (o.score[w] >= DUEL.target) m.finish(w); else o.pause = DUEL.pause; },
  /** Os dois de volta à base, com vida cheia e recargas prontas. A suprema continua como estava. */
  next(m) { const o = m.obj; Object.assign(o, { round: o.round + 1, lock: DUEL.lock, pause: 0 }); m.clearField(); for (const p of m.players.values()) { p.cds.fill(0); m.spawn(p); } m.emit('fresh', o.round); },
  goal(m, p) { const e = m.enemiesOf(p)[0]; return e && !m.inSpawn(e) && !m.cloaked(e) ? { x: e.st.x, y: e.st.y, z: e.st.z, r: 6 } : m.layout.center; },
  snapshot(m) { const o = m.obj; return { ...base(o), g: DUEL.target, rd: o.round, pz: r2(Math.max(0, o.pause)), lw: o.last }; },
};
