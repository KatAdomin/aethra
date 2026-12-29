// Captura: cada equipe guarda um estandarte na frente da base. Leve o do adversário até o lugar do seu para marcar.
import { r2, dist2 } from '../math.js';
import { groundAt } from '../physics.js';
import { clock, base } from './control.js';

const RULES = { target: 3, time: 480, extra: 90, grab: 1.7, score: 2.4, slow: 0.12, back: 14 };
/** by: quem carrega (0 = ninguém). t: segundos até voltar sozinho, quando está no chão. */
const planted = home => ({ home, pos: { ...home }, by: 0, t: 0 });
const atHome = f => !f.by && !(f.t > 0);
const send = (m, f, i, why, id = 0) => { Object.assign(f, { pos: { ...f.home }, by: 0, t: 0 }); m.emit('flag', why, i, id); };
/** Cai no chão, onde a pessoa estava. No vazio, volta direto. */
function drop(m, f, i) { const y = groundAt(m.map, f.pos.x, f.pos.z, f.pos.y + 0.6); if (!(y > -3)) return send(m, f, i, 'home'); Object.assign(f, { pos: { x: f.pos.x, y, z: f.pos.z }, by: 0, t: RULES.back }); m.emit('flag', 'drop', i, 0); }
/** Desempate: a equipe que passou mais tempo carregando o estandarte do adversário. */
const carried = m => { const [a, b] = [0, 1].map(t => m.team(t).reduce((s, p) => s + p.stats.objective, 0)); return Math.abs(a - b) < 0.5 ? -1 : a > b ? 0 : 1; };
export default {
  id: 'capture', name: 'Captura do Estandarte', short: 'Captura', online: true, target: RULES.target, config: { respawnTime: 6 }, reach: RULES.score,
  desc: `Pegue o estandarte do adversário e leve até o seu. Vence quem fizer ${RULES.target} capturas ou estiver na frente aos ${RULES.time / 60} minutos.`,
  help: `Cada equipe tem um estandarte na frente da base. Encoste no do adversário para pegá-lo e leve até o lugar do seu para marcar. Quem carrega anda um pouco mais devagar e aparece para todo mundo. Se cair, o estandarte fica no chão: um aliado do dono devolve ao encostar, e ele volta sozinho depois de ${RULES.back} segundos. Vence quem fizer ${RULES.target} capturas ou estiver na frente quando o tempo acabar. Se nem a prorrogação desempatar, ganha quem carregou o estandarte por mais tempo.`,
  init: m => { const h = m.layout.home; return { score: [0, 0], t: RULES.time, flags: [planted(h), planted({ x: 0 - h.x, y: h.y, z: 0 - h.z })] }; },
  step(m, dt) {
    const o = m.obj;
    o.flags.forEach((f, i) => {
      const c = f.by && m.players.get(f.by); if (f.by && (!c || c.dead > 0)) return drop(m, f, i);
      if (c) {
        const s = c.st; f.pos = { x: s.x, y: s.y, z: s.z }; s.slow = Math.max(s.slow, RULES.slow); c.stats.objective += dt;
        if (dist2(s, o.flags[1 - i].home) < RULES.score && Math.abs(s.y - o.flags[1 - i].home.y) < 2.5) { const t = 1 - i; o.score[t]++; send(m, f, i, 'score', c.id); if (o.score[t] >= RULES.target) m.finish(t); } return;
      }
      if (f.t > 0 && (f.t -= dt) <= 0) return send(m, f, i, 'home');
      for (const p of m.players.values()) if (!(p.dead > 0) && dist2(p.st, f.pos) < RULES.grab && Math.abs(p.st.y - f.pos.y) < 2.2) { if (p.team === i) { if (f.t > 0) return send(m, f, i, 'save', p.id); } else { f.by = p.id; f.t = 0; m.emit('flag', 'take', i, p.id); return; } }
    });
    if (m.phase === 'play') clock(m, dt, RULES.extra, carried);
  },
  onKill(m, p) { m.obj.flags.forEach((f, i) => { if (f.by === p.id) { f.pos = { x: p.st.x, y: p.st.y, z: p.st.z }; drop(m, f, i); } }); },
  /** Quem carrega volta correndo; dois vão atrás de quem levou o nosso; um guarda a casa; o resto ataca ou acompanha quem carrega. */
  goal(m, p) {
    const [mine, his] = [m.obj.flags[p.team], m.obj.flags[1 - p.team]]; if (his.by === p.id) return { ...mine.home, r: 1.2, rush: 1 };
    const team = m.team(p.team).filter(q => !(q.dead > 0)), order = f => [...team].filter(q => q.id !== his.by).sort((a, b) => dist2(a.st, f.pos) - dist2(b.st, f.pos)).indexOf(p);
    if (!atHome(mine) && order(mine) < 2) return { ...mine.pos, r: mine.by ? 4 : 1, rush: mine.by ? 0 : 1 };
    if (his.by) return { ...his.pos, r: 5 }; if (m.team(p.team).indexOf(p) === m.cfg.teamSize - 1 && atHome(his)) return { ...mine.home, r: 7 }; return { ...his.pos, r: 1, rush: dist2(p.st, his.pos) < 9 ? 1 : 0 };
  },
  snapshot: m => ({ ...base(m.obj), g: RULES.target, f: m.obj.flags.map(f => [r2(f.pos.x), r2(f.pos.y), r2(f.pos.z), f.by, r2(f.t)]) }),
};
