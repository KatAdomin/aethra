// Combate em equipe: cada eliminação vale um ponto. Vence quem chegar ao limite ou estiver na frente quando o tempo acabar.
import { dist2 } from '../math.js';
import { clock, base } from './control.js';

const RULES = { target: 40, time: 420, extra: 60 };
export default {
  id: 'elimination', name: 'Combate em Equipe', short: 'Combate', online: true, target: RULES.target, noObjective: true, config: { respawnTime: 5 },
  desc: `Cada eliminação vale um ponto. Vence quem fizer ${RULES.target} ou estiver na frente aos ${RULES.time / 60} minutos.`,
  help: `Não há objetivo no mapa: cada oponente eliminado vale um ponto para a equipe. Vence quem chegar a ${RULES.target} ou estiver na frente quando o tempo acabar. Se estiver empatado, a próxima eliminação decide.`,
  init: () => ({ score: [0, 0], t: RULES.time }),
  step(m, dt) { clock(m, dt, RULES.extra); },
  onKill(m, p) { if (m.phase !== 'play') return; const t = 1 - p.team, s = m.obj.score; s[t]++; if (s[t] >= RULES.target) m.finish(t); },
  /** Os bots procuram o oponente mais próximo; sem ninguém fora da base, vão para o centro. */
  goal(m, p) { let b = null, d = 1e9; for (const e of m.enemiesOf(p)) { const k = dist2(e.st, p.st); if (k < d && !m.inSpawn(e) && !m.cloaked(e)) { d = k; b = e; } } return b ? { x: b.st.x, y: b.st.y, z: b.st.z, r: 6 } : m.layout.center; },
  snapshot: m => ({ ...base(m.obj), g: RULES.target }),
};
