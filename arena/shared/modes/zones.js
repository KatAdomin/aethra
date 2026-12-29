// Dominação: várias áreas ao mesmo tempo. Cada uma rende pontos para quem a controla. Vence por pontuação ou por tempo.
import { dist2 } from '../math.js';
import { newPoint, stepPoint, locked, clock, pointState, base } from './control.js';

const RULES = { unlock: 15, capture: 3.5, perSecond: 0.4, target: 150, time: 480, extra: 60 };
export default {
  id: 'zones', name: 'Dominação', short: 'Dominação', online: true, target: RULES.target,
  desc: `Três áreas no mapa, e cada uma soma pontos para quem a controla. Vence quem chegar a ${RULES.target} ou estiver na frente aos ${RULES.time / 60} minutos.`,
  help: `Há três áreas: A, B e C. Fique dentro de uma sem inimigos para conquistá-la. Ela continua da sua equipe mesmo depois que você sai, e cada uma soma pontos o tempo todo. Vence quem chegar a ${RULES.target} pontos ou estiver na frente quando o tempo acabar.`,
  init: m => ({ score: [0, 0], lock: RULES.unlock, t: RULES.time, points: m.layout.points.map(newPoint) }),
  step(m, dt) {
    if (locked(m, dt)) return; const o = m.obj, s = o.score; o.points.forEach((a, i) => { stepPoint(m, a, i, RULES.capture, dt); if (a.owner >= 0) s[a.owner] = Math.min(RULES.target, s[a.owner] + RULES.perSecond * dt); });
    if (s[0] >= RULES.target || s[1] >= RULES.target) return m.finish(s[0] === s[1] ? -1 : s[0] > s[1] ? 0 : 1);
    clock(m, dt, RULES.extra);
  },
  /** Cada bot escolhe uma área que precise dele: as que faltam, as em disputa e as que têm menos aliados a caminho. */
  goal(m, p) {
    const o = m.obj, team = m.team(p.team), k = team.indexOf(p), mates = team.filter(q => q !== p && !(q.dead > 0)); let best = o.points[0], low = 1e9;
    o.points.forEach((a, i) => {
      const there = mates.filter(q => q.brain ? q.brain.zone === i : dist2(q.st, a) < a.r + 3).length, mine = a.owner === p.team, danger = a.n[1 - p.team] > 0;
      const cost = dist2(p.st, a) * 0.45 + there * 13 + (mine ? danger ? 4 : 30 : 0) - (p.brain?.zone === i ? 7 : 0) + (k * 7 + (p.team ? o.points.length - 1 - i : i) * 5) % 11; if (cost < low) { low = cost; best = a; if (p.brain) p.brain.next = i; }
    });
    if (p.brain) p.brain.zone = p.brain.next; return best;
  },
  snapshot: m => ({ ...base(m.obj), g: RULES.target, p: m.obj.points.map(pointState) }),
};
