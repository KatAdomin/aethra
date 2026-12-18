// Por onde dá para andar dentro de um modelo 3D enviado pelo mestre.
// Os triângulos do modelo são "carimbados" numa grade vista de cima:
//   - os que olham para cima viram chão (cada quadradinho guarda até 6 alturas: térreo, andar de cima, telhado…);
//   - paredes e tetos viram faixas de altura que bloqueiam.
// O boneco fica no chão mais alto que ele alcança (degrau de até STEP) e não entra onde algo bloqueia a altura do corpo.
const K = 6;          // chãos por quadradinho
const KW = 4;         // faixas de bloqueio por quadradinho
export const STEP = 0.55;     // sobe degrau/rampa até esta altura
const BODY_LO = 0.45, BODY_HI = 1.35;   // parte do corpo que não pode bater em nada

export function buildWalk(root, W, D, opts = {}) {
  const cell = Math.max(opts.cell || 0.22, Math.max(W, D) / (opts.max || 640));
  const cols = Math.max(2, Math.ceil(W / cell)), rows = Math.max(2, Math.ceil(D / cell));
  const n = cols * rows;
  const surf = new Float32Array(n * K), ns = new Uint8Array(n);
  const wall = new Float32Array(n * KW * 2), nw = new Uint8Array(n);
  const addSurf = (j, y) => {
    const o = j * K, c = ns[j];
    for (let i = 0; i < c; i++) if (Math.abs(surf[o + i] - y) < 0.12) { if (y > surf[o + i]) surf[o + i] = y; return; }
    if (c < K) { surf[o + c] = y; ns[j] = c + 1; return; }
    // cheio: troca o mais parecido
    let bi = 0, bd = Infinity;
    for (let i = 0; i < K; i++) { const d = Math.abs(surf[o + i] - y); if (d < bd) { bd = d; bi = i; } }
    surf[o + bi] = Math.max(surf[o + bi], y);
  };
  const addWall = (j, a, b) => {
    const o = j * KW * 2;
    for (let i = 0; i < nw[j]; i++) {
      const lo = wall[o + i * 2], hi = wall[o + i * 2 + 1];
      if (a <= hi + 0.1 && b >= lo - 0.1) { wall[o + i * 2] = Math.min(lo, a); wall[o + i * 2 + 1] = Math.max(hi, b); return; }
    }
    if (nw[j] < KW) { wall[o + nw[j] * 2] = a; wall[o + nw[j] * 2 + 1] = b; nw[j]++; return; }
    wall[o + (KW - 1) * 2] = Math.min(wall[o + (KW - 1) * 2], a); wall[o + (KW - 1) * 2 + 1] = Math.max(wall[o + (KW - 1) * 2 + 1], b);
  };
  const ix = (x) => Math.floor(x / cell), iz = (z) => Math.floor(z / cell);
  let tris = 0;
  root.updateMatrixWorld(true);
  const va = [0, 0, 0], vb = [0, 0, 0], vc = [0, 0, 0];
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position) return;
    if (o.userData.noWalk) return;
    const pos = o.geometry.attributes.position, idx = o.geometry.index, e = o.matrixWorld.elements;
    const get = (i, out) => {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      out[0] = e[0] * x + e[4] * y + e[8] * z + e[12];
      out[1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      out[2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    };
    const count = idx ? idx.count : pos.count;
    for (let t = 0; t + 2 < count; t += 3) {
      get(idx ? idx.getX(t) : t, va); get(idx ? idx.getX(t + 1) : t + 1, vb); get(idx ? idx.getX(t + 2) : t + 2, vc);
      tris++;
      const ux = vb[0] - va[0], uy = vb[1] - va[1], uz = vb[2] - va[2];
      const wx = vc[0] - va[0], wy = vc[1] - va[1], wz = vc[2] - va[2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-9) continue;
      const up = ny / nl;
      if (up > 0.45 || up < -0.45) {
        // chão/rampa (para cima) ou teto (para baixo): cada centro de quadradinho dentro do triângulo pega a altura dali
        const mark = up > 0 ? (j, y) => addSurf(j, y) : (j, y) => addWall(j, y - 0.06, y + 0.06);
        const x0 = Math.max(0, ix(Math.min(va[0], vb[0], vc[0]))), x1 = Math.min(cols - 1, ix(Math.max(va[0], vb[0], vc[0])));
        const z0 = Math.max(0, iz(Math.min(va[2], vb[2], vc[2]))), z1 = Math.min(rows - 1, iz(Math.max(va[2], vb[2], vc[2])));
        const det = ux * wz - wx * uz;
        if (Math.abs(det) < 1e-12) continue;
        let hit = false;
        for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
          const px = (gx + 0.5) * cell - va[0], pz = (gz + 0.5) * cell - va[2];
          const s = (px * wz - wx * pz) / det, r = (ux * pz - px * uz) / det;
          if (s < -1e-4 || r < -1e-4 || s + r > 1 + 1e-4) continue;
          mark(gz * cols + gx, va[1] + s * uy + r * wy); hit = true;
        }
        // triângulo menor que um quadradinho: marca pelo menos o centro dele
        if (!hit && up > 0) {
          const cx = ix((va[0] + vb[0] + vc[0]) / 3), cz = iz((va[2] + vb[2] + vc[2]) / 3);
          if (cx >= 0 && cz >= 0 && cx < cols && cz < rows) addSurf(cz * cols + cx, (va[1] + vb[1] + vc[1]) / 3);
        }
      } else {
        // parede: bloqueia a faixa de altura por onde ela passa
        const lo = Math.min(va[1], vb[1], vc[1]), hi = Math.max(va[1], vb[1], vc[1]);
        for (const [p, q] of [[va, vb], [vb, vc], [vc, va]]) {
          const len = Math.hypot(q[0] - p[0], q[2] - p[2]), steps = Math.max(1, Math.ceil(len / (cell * 0.5)));
          for (let k = 0; k <= steps; k++) {
            const x = p[0] + (q[0] - p[0]) * k / steps, z = p[2] + (q[2] - p[2]) * k / steps;
            const gx = ix(x), gz = iz(z);
            if (gx >= 0 && gz >= 0 && gx < cols && gz < rows) addWall(gz * cols + gx, lo, hi);
          }
        }
      }
    }
  });

  const J = (x, z) => { const gx = ix(x), gz = iz(z); return gx < 0 || gz < 0 || gx >= cols || gz >= rows ? -1 : gz * cols + gx; };
  // há algo na altura do corpo de quem está no chão f?
  const blockedAt = (j, f) => {
    const o = j * K;
    for (let i = 0; i < ns[j]; i++) { const s = surf[o + i]; if (s > f + STEP && s < f + BODY_HI) return true; }
    const w = j * KW * 2;
    for (let i = 0; i < nw[j]; i++) if (wall[w + i * 2] < f + BODY_HI && wall[w + i * 2 + 1] > f + BODY_LO) return true;
    return false;
  };
  const walk = {
    cols, rows, cell, tris,
    cells: ns.reduce((a, c) => a + (c > 0), 0),
    // chão mais alto que dá para alcançar a partir de fromY (null = sem chão aqui)
    floor(x, z, fromY = Infinity) {
      const j = J(x, z); if (j < 0) return null;
      let best = null;
      for (let i = 0; i < ns[j]; i++) { const s = surf[j * K + i]; if (s <= fromY + STEP && (best === null || s > best)) best = s; }
      return best;
    },
    // onde um boneco começa: o chão mais baixo que tem espaço em cima
    start(x, z) {
      const j = J(x, z); if (j < 0) return 0;
      const list = Array.from(surf.subarray(j * K, j * K + ns[j])).sort((a, b) => a - b);
      for (const s of list) if (!blockedAt(j, s)) return s;
      return list.length ? list[list.length - 1] : 0;
    },
    // dá para ficar em (x,z) vindo da altura fromY?
    canStand(x, z, fromY) {
      const j = J(x, z); if (j < 0) return false;
      const f = walk.floor(x, z, fromY);
      if (f === null || f < fromY - 6) return false;      // buraco sem fundo
      return !blockedAt(j, f);
    },
    // um ponto do ar está dentro de parede/laje? (câmera)
    solid(x, y, z) {
      const j = J(x, z); if (j < 0) return false;
      for (let i = 0; i < ns[j]; i++) { const s = surf[j * K + i]; if (y < s + 0.02 && y > s - 0.3) return true; }
      const w = j * KW * 2;
      for (let i = 0; i < nw[j]; i++) if (y >= wall[w + i * 2] && y <= wall[w + i * 2 + 1]) return true;
      return false;
    },
  };
  return walk;
}
