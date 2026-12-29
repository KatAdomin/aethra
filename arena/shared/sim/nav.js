// Malha por onde os bots andam. Ela sai da própria forma do mapa: pontos a cada 4 m em todos os pisos, mais as portas e as rampas,
// ligados quando um corpo consegue ir de um ao outro em linha reta. Descer de um piso alto vale; subir, só por rampa ou degrau.
import { PLAYER } from '../config.js'; import { around, groundAt, pushOut, topAt } from '../physics.js';

const STEP = 4, REACH = 6.4, DROP = 7, graphs = new Map();
/** Dá para ir de a até b em linha reta? 0: não; 1: só descendo; 2: andando, nos dois sentidos. `y` de b precisa bater com o piso onde se chega. */
export function walk(map, a, b, drop = true) {
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / 0.4)), p = { x: a.x, y: a.y, z: a.z }; let fell = false;
  for (let i = 1; i <= n; i++) {
    p.x = a.x + dx * i / n; p.z = a.z + dz * i / n; const g = groundAt(map, p.x, p.z, p.y); if (!(g > p.y - DROP)) return 0; if (p.y - g > 0.55) { if (!drop) return 0; fell = true; }
    if (!drop && !(groundAt(map, p.x + dz / L * 0.7, p.z - dx / L * 0.7, g) > g - 1 && groundAt(map, p.x - dz / L * 0.7, p.z + dx / L * 0.7, g) > g - 1)) return 0;   // atalho rente à borda: não
    p.y = g; const x = p.x, z = p.z; if (pushOut(map, p, PLAYER.radius + 0.06) && Math.hypot(p.x - x, p.z - z) > 0.05) return 0;
  }
  return Math.abs(p.y - b.y) > 0.5 ? 0 : fell ? 1 : 2;
}
/** Pisos em que se pode ficar de pé neste ponto, de baixo para cima. */
export function floors(map, x, z) {
  const out = []; for (const s of around(map, x, z)) { if (s.mat === 'clip') continue; if (s.t === 'c' ? Math.hypot(x - s.x, z - s.z) > s.r : x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; const y = topAt(s, x, z); if (out.some(q => Math.abs(q - y) < 0.3)) continue; if (Math.abs(groundAt(map, x, z, y + 0.02) - y) < 0.3 && !pushOut(map, { x, y, z }, PLAYER.radius + 0.1)) out.push(y); }
  return out.sort((a, b) => a - b);
}
const cell = (x, z) => Math.floor(x / REACH) * 4096 + Math.floor(z / REACH);
class Nav {
  constructor(map) {
    const N = [], cells = new Map(), put = (x, z, y) => { const k = cell(x, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(N.length); N.push({ x, z, y, e: [] }); };
    this.N = N; this.cells = cells; this.map = map; for (const [x, z, y] of map.nodes) { const f = floors(map, x, z), b = y === undefined ? f[0] : f.find(q => Math.abs(q - y) < 0.6); if (b !== undefined) put(x, z, b); }
    const { x: X, z: Z } = map.size; for (let x = -Math.floor(X / STEP) * STEP; x <= X; x += STEP) for (let z = -Math.floor(Z / STEP) * STEP; z <= Z; z += STEP) for (const y of floors(map, x, z)) if (!this.around(x, z, 1.2).some(i => Math.abs(N[i].y - y) < 0.6)) put(x, z, y);
    N.forEach((a, i) => { for (const j of this.around(a.x, a.z, REACH)) if (j > i) { const b = N[j], d = Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y); if (Math.abs(a.y - b.y) > DROP) continue; const w = walk(map, a, b); if (w) a.e.push([j, d]); if (w === 2 || walk(map, b, a)) b.e.push([i, d]); } });
    // fica só a parte ligada nos dois sentidos com o resto da arena: um telhado sem subida não serve de caminho
    const back = N.map(() => []); N.forEach((n, i) => n.e.forEach(([j]) => back[j].push(i))); const from = this.near({ x: 0, y: 0.7, z: 0 }, () => true), flood = next => { const seen = new Uint8Array(N.length), q = [from]; seen[from] = 1; while (q.length) for (const j of next(q.pop())) if (!seen[j]) { seen[j] = 1; q.push(j); } return seen; };
    const go = flood(i => N[i].e.map(e => e[0])), come = flood(i => back[i]); N.forEach((n, i) => { n.on = !!(go[i] && come[i]); }); N.forEach(n => { n.e = n.on ? n.e.filter(([j]) => N[j].on) : []; });
    for (const [k, l] of cells) cells.set(k, l.filter(i => N[i].on)); this.g = new Float64Array(N.length); this.f = new Float64Array(N.length); this.prev = new Int32Array(N.length); this.mark = new Int32Array(N.length); this.turn = 0;
  }
  around(x, z, r) { const out = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const k of this.cells.get(cell(x + i * REACH, z + j * REACH)) || []) if (Math.hypot(this.N[k].x - x, this.N[k].z - z) <= r) out.push(k); return out; }
  /** Nó mais perto de um ponto; diferença de altura pesa mais. */
  near(p, ok = n => n.on) { let b = -1, bd = 1e9; const look = i => { const n = this.N[i]; if (!ok(n)) return; const d = Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 4; if (d < bd) { bd = d; b = i; } }; this.around(p.x, p.z, REACH).forEach(look); if (bd > 9) this.N.forEach((_, i) => look(i)); return b; }
  /** Nó por onde começar: o mais perto a que se chega andando, para não escolher um do outro lado da parede. */
  start(p) { const l = this.around(p.x, p.z, REACH).map(i => [Math.hypot(this.N[i].x - p.x, this.N[i].z - p.z) + Math.abs(this.N[i].y - p.y) * 4, i]).filter(([, i]) => this.N[i].on).sort((a, b) => a[0] - b[0]).slice(0, 8), f = l.find(([, i]) => walk(this.map, p, this.N[i])); return f ? f[1] : this.near(p); }
  /** Caminho mais curto (A*), do nó perto de `from` até o nó perto de `to`; null se não houver. */
  path(from, to) {
    const { N, g, f, prev, mark } = this, s = this.start(from), e = this.near(to), T = ++this.turn, H = [], T0 = N[e], h = i => Math.hypot(N[i].x - T0.x, N[i].z - T0.z, N[i].y - T0.y); if (s < 0 || e < 0) return null;
    const push = i => { let k = H.length; H.push(i); while (k) { const u = (k - 1) >> 1; if (f[H[u]] <= f[i]) break; H[k] = H[u]; k = u; } H[k] = i; }, pop = () => { const top = H[0], x = H.pop(); if (H.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= H.length) break; if (c + 1 < H.length && f[H[c + 1]] < f[H[c]]) c++; if (f[H[c]] >= f[x]) break; H[k] = H[c]; k = c; } H[k] = x; } return top; };
    mark[s] = T; g[s] = 0; f[s] = h(s); prev[s] = -1; push(s);
    while (H.length) { const c = pop(); if (c === e) { const o = []; for (let i = e; i >= 0; i = prev[i]) o.push(N[i]); return o.reverse(); } for (const [j, d] of N[c].e) { const k = g[c] + d; if (mark[j] === T && k >= g[j] - 1e-9) continue; mark[j] = T; g[j] = k; f[j] = k + h(j); prev[j] = c; push(j); } }
    return null;
  }
}
/** Malha do mapa; montada uma vez. */
export function navOf(map) { let g = graphs.get(map.id); if (!g || g.of !== map.solids) { g = new Nav(map); g.of = map.solids; graphs.set(map.id, g); } return g; }
/** Corta as voltas do começo do caminho: vai direto ao ponto mais adiante que se alcança em linha reta. */
export function smooth(map, from, path, ahead = 6) { for (let k = Math.min(ahead, path.length - 1); k > 0; k--) if (Math.hypot(path[k].x - from.x, path[k].z - from.z) < 24 && walk(map, from, path[k], false)) return path.slice(k); return path; }
