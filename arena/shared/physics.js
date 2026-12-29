// Colisão e movimento. O mesmo código roda no servidor e na previsão do cliente.
import { CONFIG, PLAYER, BTN } from './config.js';
import { clamp, aimDir } from './math.js';

// Os mapas têm centenas de sólidos: um índice em quadrados de 6 m deixa cada conta olhar só os que estão perto.
const CELL = 6, SLACK = 1.3, NONE = [];
const extent = s => s.t === 'c' ? [s.x - s.r, s.x + s.r, s.z - s.r, s.z + s.r] : [s.x0, s.x1, s.z0, s.z1];
/** near: sólidos a até SLACK do quadrado, na ordem do mapa; tight: índices dos que tocam o quadrado, para os raios. */
function index(map) {
  if (map.ix?.of === map.solids) return map.ix; const of = map.solids, E = of.map(extent), x0 = Math.min(...E.map(e => e[0])) - 2, z0 = Math.min(...E.map(e => e[2])) - 2, nx = Math.ceil((Math.max(...E.map(e => e[1])) + 2 - x0) / CELL), nz = Math.ceil((Math.max(...E.map(e => e[3])) + 2 - z0) / CELL);
  const make = () => Array.from({ length: nx * nz }, () => []), near = make(), tight = make(), each = (e, m, fn) => { for (let i = Math.max(0, Math.floor((e[0] - m - x0) / CELL)); i <= Math.min(nx - 1, Math.floor((e[1] + m - x0) / CELL)); i++) for (let j = Math.max(0, Math.floor((e[2] - m - z0) / CELL)); j <= Math.min(nz - 1, Math.floor((e[3] + m - z0) / CELL)); j++) fn(i + j * nx); };
  of.forEach((s, i) => { each(E[i], SLACK, c => near[c].push(s)); each(E[i], 0.01, c => tight[c].push(i)); }); return map.ix = { of, x0, z0, nx, nz, near, tight, seen: new Int32Array(of.length), turn: 0 };
}
/** Sólidos que podem tocar um círculo de raio r em (x,z). */
export function around(map, x, z, r = 0) {
  if (r > SLACK) return map.solids; const g = index(map), i = Math.floor((x - g.x0) / CELL), j = Math.floor((z - g.z0) / CELL); return i >= 0 && j >= 0 && i < g.nx && j < g.nz ? g.near[i + j * g.nx] : NONE;
}

/** Altura do topo de um sólido em (x,z). */
export function topAt(s, x, z) {
  if (s.t !== 'r') return s.y1;
  const u = s.axis === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0);
  const k = clamp(s.up > 0 ? u : 1 - u, 0, 1);
  return s.y0 + (s.y1 - s.y0) * k;
}
const overlaps = (s, x, z, r) => {
  if (s.t === 'c') return Math.hypot(x - s.x, z - s.z) < s.r + r;
  const dx = x - clamp(x, s.x0, s.x1), dz = z - clamp(z, s.z0, s.z1);
  return dx * dx + dz * dz < r * r || (dx === 0 && dz === 0);
};
export function groundAt(map, x, z, y, r = PLAYER.radius * 0.7) {
  let g = -Infinity;
  for (const s of around(map, x, z, r)) {
    if (!overlaps(s, x, z, r)) continue;
    const t = topAt(s, x, z);
    if (t <= y + PLAYER.step && t > g) g = t;
  }
  return g;
}
function ceilingAt(map, x, z, y) {
  let c = Infinity;
  for (const s of around(map, x, z, PLAYER.radius)) {
    const b = s.y0;
    if (b >= y - 0.05 && b < c && overlaps(s, x, z, PLAYER.radius * 0.7)) c = b;
  }
  return c;
}
/** Empurra o círculo do jogador para fora das paredes. Devolve true se encostou. */
export function pushOut(map, p, r = PLAYER.radius, h = PLAYER.height) {
  let hit = false;
  for (let k = 0; k < 2; k++) for (const s of around(map, p.x, p.z, r)) {
    if (p.y + h <= s.y0 + 0.02 || p.y + PLAYER.step >= topAt(s, p.x, p.z)) continue;
    if (s.t === 'c') {
      const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r;
      if (d < m) { const q = d > 1e-5 ? m / d : 0; p.x = s.x + (q ? dx * q : m); p.z = s.z + dz * q; hit = true; }
      continue;
    }
    const cx = clamp(p.x, s.x0, s.x1), cz = clamp(p.z, s.z0, s.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-9) { const d = Math.sqrt(d2), q = r / d; p.x = cx + dx * q; p.z = cz + dz * q; }
    else {
      const e = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], i = e.indexOf(Math.min(...e));
      if (i === 0) p.x = s.x0 - r; else if (i === 1) p.x = s.x1 + r; else if (i === 2) p.z = s.z0 - r; else p.z = s.z1 + r;
    }
    hit = true;
  }
  return hit;
}

/** Distância até o primeiro sólido no raio, ou max. */
export function raycast(map, o, d, max) {
  const g = index(map), turn = ++g.turn; let best = max;
  // atravessa os quadrados na ordem em que o raio passa por eles e para no primeiro que já fica depois da batida
  let i = Math.floor((o.x - g.x0) / CELL), j = Math.floor((o.z - g.z0) / CELL); const si = d.x > 0 ? 1 : -1, sj = d.z > 0 ? 1 : -1, ax = Math.abs(d.x) < 1e-9 ? Infinity : CELL / Math.abs(d.x), az = Math.abs(d.z) < 1e-9 ? Infinity : CELL / Math.abs(d.z);
  let tx = ax === Infinity ? Infinity : (g.x0 + (i + (si > 0)) * CELL - o.x) / d.x, tz = az === Infinity ? Infinity : (g.z0 + (j + (sj > 0)) * CELL - o.z) / d.z;
  for (let t = 0; t < best;) {
    if (i >= 0 && j >= 0 && i < g.nx && j < g.nz) for (const q of g.tight[i + j * g.nx]) if (g.seen[q] !== turn) { g.seen[q] = turn; const h = hit(g.of[q], o, d, best); if (h < best) best = h; }
    if (tx === Infinity && tz === Infinity) break; if (tx < tz) { t = tx; tx += ax; i += si; } else { t = tz; tz += az; j += sj; }
  }
  return best;
}
/** Onde o raio encontra um sólido, ou max. */
function hit(s, o, d, max) {
  let t0 = 0, t1 = max;
  if (s.t === 'c') {
    const ox = o.x - s.x, oz = o.z - s.z, a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - s.r * s.r;
    if (a < 1e-9) { if (c > 0) return max; }
    else { const q = b * b - a * c; if (q < 0) return max; const w = Math.sqrt(q); t0 = Math.max(t0, (-b - w) / a); t1 = Math.min(t1, (-b + w) / a); }
  } else {
    let miss = false;
    for (const [p, v, a, b] of [[o.x, d.x, s.x0, s.x1], [o.z, d.z, s.z0, s.z1]]) {
      if (Math.abs(v) < 1e-9) { if (p < a || p > b) { miss = true; break; } continue; }
      const i = (a - p) / v, j = (b - p) / v; t0 = Math.max(t0, Math.min(i, j)); t1 = Math.min(t1, Math.max(i, j));
    }
    if (miss) return max;
  }
  if (Math.abs(d.y) < 1e-9) { if (o.y < s.y0 || o.y > s.y1) return max; }
  else { const i = (s.y0 - o.y) / d.y, j = (s.y1 - o.y) / d.y; t0 = Math.max(t0, Math.min(i, j)); t1 = Math.min(t1, Math.max(i, j)); }
  if (t0 > t1) return max;
  if (s.t === 'r') {           // dentro da caixa da rampa: procura onde o raio cruza a superfície
    let found = -1;
    for (let t = t0; t <= t1 + 0.1; t += 0.1) if (o.y + d.y * t <= topAt(s, o.x + d.x * t, o.z + d.z * t)) { found = t; break; }
    if (found < 0) return max; t0 = found;
  }
  return Math.min(t0, max);
}
export function lineOfSight(map, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz);
  return L < 0.01 || raycast(map, a, { x: dx / L, y: dy / L, z: dz / L }, L) >= L - 0.05;
}

/** Posição da câmera e raio da mira para um jogador (mesma conta no cliente e no servidor). */
export function cameraRay(p, yaw = p.yaw, pitch = p.pitch) {
  const c = CONFIG.camera, d = aimDir(yaw, pitch), rx = -Math.cos(yaw), rz = Math.sin(yaw);
  const pivot = { x: p.x + rx * c.side, y: p.y + c.height, z: p.z + rz * c.side };
  return { pivot, dir: d, origin: { x: pivot.x - d.x * c.dist, y: pivot.y - d.y * c.dist, z: pivot.z - d.z * c.dist } };
}

/** Estado de movimento que o servidor envia e o cliente prevê. */
export const newMoveState = () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, ground: 0, dashT: 0, dvx: 0, dvy: 0, dvz: 0, mobCd: 0, root: 0, slow: 0, spd: 1, jumpHeld: 0, mobSeq: 0, surgeT: 0, busy: 0, a1Held: 0, rT: 0, rx: 0, ry: 0, rz: 0 });

/** Está voando por conta da própria habilidade? */
export const flying = (st, def) => st.surgeT > 0 && !!def.abilities[0].soar;

/** Habilidades de movimento: rodam dentro do passo para que o cliente possa prevê-las. */
export const MOBILITY = {
  blink(st, ab, cmd, map) {
    const d = moveDir(cmd) || { x: Math.sin(st.yaw), z: Math.cos(st.yaw) };
    const q = { x: st.x, y: st.y, z: st.z };
    for (let i = 0; i < ab.distance / 0.35; i++) {
      const n = { x: q.x + d.x * 0.35, y: q.y, z: q.z + d.z * 0.35 };
      if (pushOut(map, n) && Math.hypot(n.x - q.x, n.z - q.z) < 0.12) break;
      const g = groundAt(map, n.x, n.z, n.y); if (g > n.y) n.y = g;
      q.x = n.x; q.y = n.y; q.z = n.z;
    }
    st.x = q.x; st.y = q.y; st.z = q.z; st.vy = Math.max(0, st.vy); st.dashT = 0.12; st.dvx = d.x * 9; st.dvz = d.z * 9; st.dvy = 0;
  },
  dash(st, ab, cmd) {
    const d = aimDir(st.yaw, clamp(st.pitch, -0.3, 0.55)), v = ab.distance / ab.duration;
    st.dashT = ab.duration; st.dvx = d.x * v; st.dvy = d.y * v + 1; st.dvz = d.z * v;
  },
  /** Avanço rente ao chão, para o lado em que a pessoa está andando. */
  glide(st, ab, cmd) {
    const d = moveDir(cmd) || { x: Math.sin(st.yaw), z: Math.cos(st.yaw) }, v = ab.distance / ab.duration;
    st.dashT = ab.duration; st.dvx = d.x * v; st.dvz = d.z * v; st.dvy = 1;
  },
  /** soar: voo de verdade. A recarga só começa no fim (ver stepMove), e usar de novo desce na hora. */
  surge(st, ab) { st.dashT = 0; st.surgeT = ab.duration; if (ab.soar) { st.vy = ab.lift; st.ground = 0; st.y += 0.05; } },
  /** Várias investidas curtas seguidas, dentro da janela; a recarga começa na última. rx conta quantas faltam. */
  chain(st, ab, cmd) {
    const d = moveDir(cmd) || { x: Math.sin(st.yaw), z: Math.cos(st.yaw) }, v = ab.distance / ab.duration, left = st.rT > 0 ? st.rx - 1 : ab.hops - 1;
    st.rx = left; if (left > 0) { st.rT = ab.window; st.mobCd = ab.duration + 0.04; } else st.rT = 0;
    st.dashT = ab.duration; st.dvx = d.x * v; st.dvz = d.z * v; st.dvy = 1;
  },
  leap(st, ab, cmd) {
    const d = moveDir(cmd) || { x: -Math.sin(st.yaw), z: -Math.cos(st.yaw) }, v = ab.distance / ab.duration;
    st.dashT = ab.duration; st.dvx = d.x * v; st.dvz = d.z * v; st.dvy = ab.lift;
  },
  vault(st, ab, cmd) {
    const d = moveDir(cmd) || { x: Math.sin(st.yaw), z: Math.cos(st.yaw) }, v = ab.distance / ab.duration;
    st.dashT = ab.duration; st.dvx = d.x * v; st.dvz = d.z * v; st.dvy = ab.lift;
  },
  /** Primeiro uso: investida curta. Segundo uso, dentro da janela: investida mais longa, e só então recarrega. */
  double(st, ab, cmd) {
    const again = st.rT > 0, d = moveDir(cmd) || { x: Math.sin(st.yaw), z: Math.cos(st.yaw) }, v = ab.distance * (again ? ab.raise : 1) / ab.duration;
    if (again) st.rT = 0; else { st.rT = ab.window; st.mobCd = ab.duration + 0.08; }
    st.dashT = ab.duration; st.dvx = d.x * v; st.dvz = d.z * v; st.dvy = 1;
  },
  /** Primeiro uso: avança e guarda a posição. Segundo uso, dentro da janela: volta para ela. */
  recall(st, ab, cmd) {
    if (st.rT > 0) { st.x = st.rx; st.y = st.ry; st.z = st.rz; st.vx = st.vy = st.vz = 0; st.dashT = 0; st.rT = 0; return; }
    const d = moveDir(cmd) || { x: Math.sin(st.yaw), z: Math.cos(st.yaw) }, v = ab.distance / ab.duration;
    st.rx = st.x; st.ry = st.y; st.rz = st.z; st.rT = ab.window; st.mobCd = ab.duration + 0.08;
    st.dashT = ab.duration; st.dvx = d.x * v; st.dvz = d.z * v; st.dvy = 1;
  },
};
function moveDir(cmd) {
  const L = Math.hypot(cmd.mx, cmd.mz); if (L < 0.15) return null;
  const s = Math.sin(cmd.yaw), c = Math.cos(cmd.yaw), fx = cmd.mz / L, rx = cmd.mx / L;
  return { x: s * fx - c * rx, z: c * fx + s * rx };
}

/** Um passo de movimento. Não depende de nada além de (estado, comando, definição, mapa). */
export function stepMove(st, cmd, def, map, dt) {
  st.yaw = cmd.yaw; st.pitch = clamp(cmd.pitch, -1.35, 1.35);
  const mob = def.abilities[0], up = flying(st, def);
  st.mobCd = up ? mob.cooldown : Math.max(0, st.mobCd - dt); st.surgeT = Math.max(0, (st.surgeT || 0) - dt);
  if (st.rT > 0 && (st.rT = Math.max(0, st.rT - dt)) === 0) st.mobCd = mob.cooldown;            // a janela de retorno acabou
  const held = st.a1Held; st.a1Held = cmd.b & BTN.A1 ? 1 : 0;
  if (up) { if (st.a1Held && !held && st.surgeT < mob.duration - CONFIG.flight.grace) st.surgeT = 0; }   // de novo: desce
  else if (cmd.b & BTN.A1 && st.mobCd <= 0 && !(st.root > 0) && !st.busy && !(held && mob.window)) {
    st.mobCd = mob.cooldown; st.mobSeq = (st.mobSeq + 1) & 255; MOBILITY[mob.behavior](st, mob, cmd, map);
  }
  if (st.surgeT > 0 && mob.roll && !moveDir(cmd)) cmd = { ...cmd, mx: 0, mz: 1 };                // parado, rola para a frente
  const rooted = st.root > 0, d = rooted ? null : moveDir(cmd);
  const amt = d ? Math.min(1, Math.hypot(cmd.mx, cmd.mz)) : 0;
  let sp = def.speed * st.spd * (1 - st.slow * (def.passive?.grit ?? 1)) * (cmd.mz < -0.3 ? 0.88 : 1);
  if (st.surgeT > 0) sp *= mob.speed;
  const tx = d ? d.x * sp * amt : 0, tz = d ? d.z * sp * amt : 0;
  const over = Math.hypot(st.vx, st.vz) > sp * 1.3;                 // empurrões perdem força devagar
  const a = 1 - Math.exp(-(st.ground ? (over ? 5 : 14) : (over ? 1.2 : 4)) * dt);
  st.vx += (tx - st.vx) * a; st.vz += (tz - st.vz) * a;
  if (cmd.b & BTN.JUMP) { if (st.ground && !st.jumpHeld && !rooted) { st.vy = def.jump; st.ground = 0; } st.jumpHeld = 1; } else st.jumpHeld = 0;
  let vx = st.vx, vz = st.vz;
  if (st.dashT > 0) {
    st.dashT -= dt; vx = st.dvx; vz = st.dvz; st.vy = st.dvy; st.dvy -= CONFIG.gravity * dt * 0.5; st.vx = vx * 0.45; st.vz = vz * 0.45; st.ground = 0;
  } else if (st.surgeT > 0 && mob.soar) st.vy += ((cmd.b & BTN.JUMP && st.y < groundAt(map, st.x, st.z, st.y) + CONFIG.flight.ceiling ? mob.climb : -0.4) - st.vy) * (1 - Math.exp(-3.2 * dt));   // paira; pular sobe
  else st.vy -= CONFIG.gravity * dt * (st.vy < 0 && def.fall ? def.fall : 1);
  if (st.vy < -28) st.vy = -28;
  const n = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / 0.25));
  for (let i = 0; i < n; i++) {
    st.x += vx * dt / n; st.z += vz * dt / n; pushOut(map, st);
    const g = groundAt(map, st.x, st.z, st.y); if (g > st.y) st.y = g;
  }
  const was = st.ground, y0 = st.y; st.y += st.vy * dt;
  if (st.vy > 0) { const c = ceilingAt(map, st.x, st.z, y0 + PLAYER.height); if (st.y + PLAYER.height > c) { st.y = c - PLAYER.height; st.vy = 0; } }
  const g = groundAt(map, st.x, st.z, y0);
  if (st.vy <= 0 && (st.y <= g + 0.001 || (was && y0 - g < 0.45 && y0 >= g))) { st.y = g; st.vy = 0; st.ground = 1; if (st.dashT > 0 && st.dvy < 0) st.dvy = 0; }
  else st.ground = 0;
  for (const p of map.pads) if (st.vy <= 0.01 && Math.hypot(st.x - p.x, st.z - p.z) < p.r && Math.abs(st.y - p.y) < 0.4) { st.vy = p.power; st.ground = 0; st.y += 0.05; st.vx += p.vx || 0; st.vz += p.vz || 0; }
}

/** Salas de renascimento: o adversário não entra; na escolha de personagem ninguém sai. */
export function clampRooms(s, team, phase, map) {
  const r = map.spawnRoom[1 - team];
  if (s.x > r.x0 && s.x < r.x1 && s.z > r.z0 && s.z < r.z1) { s.x = team === 0 ? r.x0 : r.x1; s.vx = 0; }
  if (phase === 'select') { const h = map.spawnRoom[team]; s.x = clamp(s.x, h.x0 + 1, h.x1 - 1); }
}
