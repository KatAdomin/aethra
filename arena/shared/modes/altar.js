// Conquista do Altar: uma área no centro. Quem a controla pontua; não há limite de tempo.
import { newPoint, stepPoint, locked, pointState, base } from './control.js';

const RULES = { unlock: 16, capture: 4, perSecond: 0.8, target: 100 };
export default {
  id: 'altar', name: 'Conquista do Altar', short: 'Altar', online: true, target: RULES.target,
  desc: `Controle o altar no centro até marcar ${RULES.target} pontos.`,
  help: `Fique dentro do círculo no centro do mapa sem inimigos por perto para conquistá-lo. Enquanto ele for da sua equipe, a pontuação sobe. Quem chegar a ${RULES.target} primeiro vence.`,
  init: m => ({ score: [0, 0], lock: RULES.unlock, points: m.layout.points.map(newPoint) }),
  step(m, dt) {
    if (locked(m, dt)) return; const o = m.obj, a = o.points[0]; stepPoint(m, a, 0, RULES.capture, dt); if (a.owner < 0) return;
    const s = o.score, other = a.n[1 - a.owner] > 0; s[a.owner] = Math.min(other ? RULES.target - 0.5 : RULES.target, s[a.owner] + RULES.perSecond * dt);   // prorrogação enquanto houver disputa
    if (s[a.owner] >= RULES.target) m.finish(a.owner);
  },
  goal: m => m.obj.points[0],
  snapshot: m => ({ ...base(m.obj), g: RULES.target, p: m.obj.points.map(pointState) }),
};
