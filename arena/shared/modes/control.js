// Conquista de áreas: base do modo do altar (uma área) e da Dominação (várias).
import { r2, r3, dist2 } from '../math.js';

export const newPoint = p => ({ ...p, owner: -1, cap: 0, capTeam: -1, contested: 0, n: [0, 0] });
export const inside = (p, a, h = 3) => dist2(p.st, a) < a.r && Math.abs(p.st.y - a.y) < h;
/** Conta quem está em cada área e avança a conquista. Só conquista quem está sozinho nela. */
export function stepPoint(m, a, i, captureTime, dt) {
  const n = a.n = [0, 0]; for (const p of m.players.values()) if (!(p.dead > 0) && inside(p, a)) { n[p.team]++; p.stats.objective += dt; }
  a.contested = n[0] && n[1] ? 1 : 0; const t = n[0] && !n[1] ? 0 : n[1] && !n[0] ? 1 : -1;
  if (t >= 0 && t !== a.owner) {
    if (a.capTeam !== t) { a.cap = Math.max(0, a.cap - dt / captureTime * 2); if (a.cap <= 0) a.capTeam = t; }
    if (a.capTeam === t) { a.cap += dt / captureTime * (1 + 0.25 * (n[t] - 1)); if (a.cap >= 1) { a.owner = t; a.cap = 0; a.capTeam = -1; m.emit('capture', t, i); } }
  } else if (!a.contested) a.cap = Math.max(0, a.cap - dt / captureTime);
}
/** Trava do começo: devolve true enquanto as áreas estiverem fechadas. */
export function locked(m, dt) { const o = m.obj; if (!(o.lock > 0)) return false; o.lock -= dt; if (o.lock <= 0) m.emit('unlock'); return true; }
/** Relógio com prorrogação: acabou o tempo e há empate, segue até alguém passar à frente ou a prorrogação vencer. edge: desempate, devolve a equipe ou -1. */
export function clock(m, dt, extra, edge) {
  const o = m.obj; o.t -= dt; if (o.t > 0) return; const [a, b] = o.score;
  if (a !== b) return m.finish(a > b ? 0 : 1); if (!o.over) { o.over = 1; m.emit('overtime'); } if (o.t < -extra) m.finish(edge ? edge(m) : -1);
}
export const pointState = a => [a.owner, r3(a.cap), a.capTeam, a.contested];
export const base = o => ({ s: o.score.map(r2), lk: r2(Math.max(0, o.lock || 0)), ...o.t === undefined ? {} : { t: r2(Math.max(0, o.t)), ov: o.over || 0 } });
