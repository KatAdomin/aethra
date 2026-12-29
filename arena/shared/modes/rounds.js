// Última Equipe: rodadas sem renascimento. Uma barreira se fecha em volta do centro e obriga o encontro.
import { r2, dist2 } from '../math.js';
import { base } from './control.js';

const OUT = 600;                                                      // eliminado: só volta na próxima rodada
const RULES = { target: 4, max: 9, lock: 5, time: 105, close: 25, shrink: 55, wide: 134, tight: 9, hurt: 0.05, more: 0.09, pause: 4.5, late: 8 };
/** Raio da barreira com `u` segundos de rodada: espera, fecha até um círculo pequeno e, no fim do tempo, some de vez. */
export const barrier = u => u < RULES.close ? RULES.wide : u < RULES.close + RULES.shrink ? RULES.wide - (RULES.wide - RULES.tight) * (u - RULES.close) / RULES.shrink : Math.max(0, RULES.tight * (RULES.time - u) / (RULES.time - RULES.close - RULES.shrink));
const alive = (m, t) => m.team(t).filter(p => !(p.dead > 0)).length;
export default {
  id: 'rounds', name: 'Última Equipe', short: 'Última Equipe', online: true, target: RULES.target, noObjective: true, config: { respawnTime: OUT },
  desc: `Rodadas sem renascer, com uma barreira que se fecha. Vence a equipe que ganhar ${RULES.target} rodadas.`,
  help: `Quem é eliminado só volta na rodada seguinte. Ganha a rodada a equipe que ficar de pé. Depois de ${RULES.close} segundos, uma barreira começa a se fechar em volta do centro, e ficar fora dela tira vida até dentro da base. Vence quem ganhar ${RULES.target} rodadas primeiro.`,
  init: () => ({ score: [0, 0], round: 1, lock: RULES.lock, u: 0, pause: 0, last: -1 }),
  step(m, dt) {
    const o = m.obj; if (o.pause > 0) { if ((o.pause -= dt) <= 0) this.next(m); return; } if (o.lock > 0) { if ((o.lock -= dt) <= 0) m.emit('unlock'); return; }
    o.u += dt; const R = barrier(o.u), c = m.layout.center, k = RULES.hurt + RULES.more * Math.max(0, o.u - RULES.close) / (RULES.time - RULES.close);
    for (const p of m.players.values()) if (!(p.dead > 0) && dist2(p.st, c) > R) { p.hp -= p.def.health * k * dt; p.lastHurt = m.time; if (p.hp < 0.01) m.kill(p, m.lastAttacker(p), 'zone'); }   // 0.01: resto de conta não decide rodada
    const n = [alive(m, 0), alive(m, 1)]; if (n[0] && n[1]) return;
    const w = n[0] ? 0 : n[1] ? 1 : -1, s = o.score; o.last = w; if (w >= 0) s[w]++; m.emit('round', w, o.round); if (w >= 0 && s[w] >= RULES.target) return m.finish(w);
    if (o.round >= RULES.max) return m.finish(s[0] === s[1] ? -1 : s[0] > s[1] ? 0 : 1); o.pause = RULES.pause;
  },
  /** Todos de volta à base, com a vida cheia e as recargas prontas. A suprema continua como estava. */
  next(m) { const o = m.obj; Object.assign(o, { round: o.round + 1, lock: RULES.lock, u: 0, pause: 0, last: -1 }); m.clearField(); for (const p of m.players.values()) { p.cds.fill(0); m.spawn(p); } m.emit('fresh', o.round); },
  /** Quem chega com a rodada em andamento espera a próxima. */
  onJoin(m, p) { const o = m.obj; if (o.pause > 0 || o.u > RULES.late) { p.hp = 0; p.dead = OUT; } },
  /** Persegue o oponente mais próximo, sem deixar a barreira alcançar. */
  goal(m, p) {
    const o = m.obj, c = m.layout.center, R = barrier(o.u + 6); if (dist2(p.st, c) > R - 2) return { ...c, r: Math.max(2, Math.min(c.r, R * 0.7)), rush: dist2(p.st, c) > R + 3 ? 1 : 0 };
    let b = null, d = 1e9; for (const e of m.enemiesOf(p)) { const k = dist2(e.st, p.st); if (k < d && !m.inSpawn(e) && !m.cloaked(e) && dist2(e.st, c) < R) { d = k; b = e; } } return b ? { x: b.st.x, y: b.st.y, z: b.st.z, r: 6 } : c;
  },
  snapshot(m) { const o = m.obj; return { ...base(o), g: RULES.target, rd: o.round, n: [alive(m, 0), alive(m, 1)], r: r2(barrier(o.u)), t: r2(Math.max(0, RULES.time - o.u)), pz: r2(Math.max(0, o.pause)), lw: o.last, cl: r2(Math.max(0, RULES.close - o.u)) }; },
};
