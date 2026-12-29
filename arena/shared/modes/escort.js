// Escolta: um relicário flutuante anda pelo caminho enquanto a equipe que ataca está por perto e ninguém o disputa.
// São duas etapas, com os papéis trocados. Vence quem levar mais longe; se os dois completarem, quem levar menos tempo.
import { r2, dist2 } from '../math.js';
import { groundAt } from '../physics.js';
import { base } from './control.js';

const RULES = { lock: 15, time: 130, bonus: 60, radius: 6, speed: 1.9, more: 0.3, back: 0.8, idle: 7, pause: 7 };
const tracks = new Map();
/** Caminho de uma equipe: pontos com a distância percorrida até cada um. A equipe 1 usa o mesmo caminho girado. */
export function track(map, team) {
  const key = map.id + team; if (tracks.has(key)) return tracks.get(key);
  const L = map.layouts.escort, k = team ? -1 : 1, pts = L.path.map(([x, z]) => ({ x: x * k, z: z * k, d: 0 })); for (let i = 1; i < pts.length; i++) pts[i].d = pts[i - 1].d + dist2(pts[i], pts[i - 1]);
  const T = { pts, length: pts.at(-1).d, stops: L.stops.map(i => pts[i].d) }; tracks.set(key, T); return T;
}
/** Posição no caminho a uma distância do começo. */
export function along(map, team, d) {
  const { pts } = track(map, team); let i = 1; while (i < pts.length - 1 && pts[i].d < d) i++; const a = pts[i - 1], b = pts[i], k = Math.min(1, Math.max(0, (d - a.d) / (b.d - a.d))), x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k;
  return { x, z, y: Math.max(0, groundAt(map, x, z, 2.5)), yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
const leg = (m, team, limit) => ({ attack: team, d: 0, far: 0, stop: 0, lock: RULES.lock, t: limit ?? RULES.time, used: 0, idle: 0, n: [0, 0], dir: 0, over: 0, pos: along(m.map, team, 0) });

export default {
  id: 'escort', name: 'Escolta', short: 'Escolta', online: true, target: 100, radius: RULES.radius,
  desc: 'Uma equipe leva o relicário até o fim do caminho, a outra impede. Depois os papéis se invertem, e vence quem chegar mais longe.',
  help: `O relicário avança quando há alguém da equipe que ataca dentro do anel e nenhum defensor. Com mais gente, anda mais rápido. Cada parada conquistada dá mais ${RULES.bonus} segundos e não se perde. Depois as equipes trocam de papel, e as supremas recomeçam do zero: vence quem levar mais longe ou, se as duas chegarem ao fim, quem for mais rápida.`,
  init: m => ({ score: [0, 0], round: 1, best: [null, null], pause: 0, ...leg(m, 0) }),
  step(m, dt) {
    const o = m.obj, T = track(m.map, o.attack), D = 1 - o.attack;
    if (o.pause > 0) { if ((o.pause -= dt) <= 0) this.swap(m); return; }
    if (o.lock > 0) { if ((o.lock -= dt) <= 0) m.emit('unlock'); return; }
    const n = o.n = [0, 0]; for (const p of m.players.values()) if (!(p.dead > 0) && dist2(p.st, o.pos) < RULES.radius && Math.abs(p.st.y - o.pos.y) < 3.2) { n[p.team]++; p.stats.objective += dt; }
    o.used += dt; o.t -= dt; const push = n[o.attack] && !n[D]; o.idle = n[o.attack] ? 0 : o.idle + dt;
    const from = o.stop ? T.stops[o.stop - 1] : 0, v = push ? RULES.speed * (1 + RULES.more * (Math.min(3, n[o.attack]) - 1)) : o.idle > RULES.idle && n[D] ? -RULES.back : 0;
    o.dir = Math.sign(v); o.d = Math.min(T.length, Math.max(from, o.d + v * dt)); o.pos = along(m.map, o.attack, o.d); o.far = Math.max(o.far, o.d); o.score[o.attack] = o.far / T.length * 100;   // vale o ponto mais longe: o recuo não tira o que já foi andado
    if (o.stop < T.stops.length && o.d >= T.stops[o.stop]) { o.stop++; if (o.cap === undefined) o.t += RULES.bonus; m.emit('stop', o.attack, o.stop); }
    const rival = o.best[D];                                         // na segunda etapa, passar a marca do adversário já decide
    if (o.d >= T.length) return this.end(m, true); if (rival && !rival.done && o.d > rival.d + 0.05) return this.end(m, false);
    if (o.t > 0) { o.over = 0; return; } if (n[o.attack] && o.cap === undefined) { if (!o.over) { o.over = 1; m.emit('overtime'); } return; } this.end(m, false);   // com alguém no anel, o tempo espera
  },
  end(m, done) {
    const o = m.obj; o.best[o.attack] = { d: done ? o.d : o.far, used: o.used, done }; if (o.round === 1) { o.pause = RULES.pause; o.dir = 0; m.emit('halt', o.attack, Math.round(o.score[o.attack]), done ? 1 : 0); return; }
    const [a, b] = o.best, w = a.done && b.done ? Math.sign(b.used - a.used) : Math.abs(a.d - b.d) < 0.05 ? 0 : Math.sign(a.d - b.d); m.finish(w === 0 ? -1 : w > 0 ? 0 : 1);
  },
  /** Segunda etapa: papéis trocados e todos de volta à base, com a suprema e as recargas do zero: quem ataca depois não leva vantagem. Se o adversário completou, o tempo dele vira o limite. */
  swap(m) { const o = m.obj, first = o.best[o.attack]; Object.assign(o, { round: 2, pause: 0, cap: first.done ? first.used : undefined }, leg(m, 1 - o.attack, first.done ? first.used : undefined)); m.clearField(); for (const p of m.players.values()) { p.ult = 0; p.cds.fill(0); m.spawn(p); } m.emit('round', o.attack); },
  /** Quem ataca acompanha o relicário; quem defende espera adiante dele até a trava abrir. */
  goal(m, p) { const o = m.obj, T = track(m.map, o.attack), wait = o.lock > 0 && p.team !== o.attack; return { ...(wait ? along(m.map, o.attack, T.length * 0.3) : o.pos), r: RULES.radius }; },
  snapshot(m) { const o = m.obj; return { ...base(o), g: 100, a: o.attack, rd: o.round, d: r2(o.d), st: o.stop, dir: o.dir, n: o.n, pz: r2(o.pause), b: o.best.map(b => b ? r2(b.d) : null), cp: o.cap === undefined ? 0 : 1 }; },
};
