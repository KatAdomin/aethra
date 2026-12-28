// Mundo de colisão: blocos alinhados aos eixos e rampas, em uma grade para consulta rápida.
// Não depende de Three.js, então roda igual no navegador e no Node.
//
// Sólido: { x0,x1, z0,z1, y0,y1, ramp? }
//   ramp: '+x' | '-x' | '+z' | '-z' = lado para onde sobe (de y0 até y1).
const CELL = 8;

export function solidTop(s, x, z) {
  if (!s.ramp) return s.y1;
  let t;
  if (s.ramp === '+x') t = (x - s.x0) / (s.x1 - s.x0);
  else if (s.ramp === '-x') t = (s.x1 - x) / (s.x1 - s.x0);
  else if (s.ramp === '+z') t = (z - s.z0) / (s.z1 - s.z0);
  else t = (s.z1 - z) / (s.z1 - s.z0);
  return s.y0 + (s.y1 - s.y0) * (t < 0 ? 0 : t > 1 ? 1 : t);
}

export class CollisionWorld {
  constructor(solids, bounds) {
    this.solids = solids;
    this.bounds = bounds;       // { x0,x1,z0,z1 }: limite jogável
    this.grid = new Map();
    this.stamp = new Uint32Array(solids.length);
    this.query = 0;
    this.found = [];
    solids.forEach((s, i) => {
      for (let cx = Math.floor(s.x0 / CELL); cx <= Math.floor(s.x1 / CELL); cx++)
        for (let cz = Math.floor(s.z0 / CELL); cz <= Math.floor(s.z1 / CELL); cz++) {
          const k = cx * 4096 + cz;
          if (!this.grid.has(k)) this.grid.set(k, []);
          this.grid.get(k).push(i);
        }
    });
  }

  /** Sólidos perto de um retângulo. O vetor devolvido é reutilizado na próxima chamada. */
  near(x0, x1, z0, z1) {
    const out = this.found; out.length = 0;
    const q = ++this.query;
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++)
      for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) {
        const cell = this.grid.get(cx * 4096 + cz);
        if (!cell) continue;
        for (const i of cell) if (this.stamp[i] !== q) { this.stamp[i] = q; out.push(this.solids[i]); }
      }
    return out;
  }

  /** Superfície mais alta sob um círculo, sem passar de `maxY`. -Infinity se não houver. */
  groundAt(x, z, r, maxY) {
    let best = -Infinity;
    for (const s of this.near(x - r, x + r, z - r, z + r)) {
      const nx = Math.max(s.x0, Math.min(x, s.x1)), nz = Math.max(s.z0, Math.min(z, s.z1));
      if ((x - nx) ** 2 + (z - nz) ** 2 > r * r) continue;
      const top = solidTop(s, nx, nz);
      if (top <= maxY && top > best) best = top;
    }
    return best;
  }

  /** Teto mais baixo acima de `y`. Infinity se não houver. */
  ceilingAt(x, z, r, y) {
    let best = Infinity;
    for (const s of this.near(x - r, x + r, z - r, z + r)) {
      const nx = Math.max(s.x0, Math.min(x, s.x1)), nz = Math.max(s.z0, Math.min(z, s.z1));
      if ((x - nx) ** 2 + (z - nz) ** 2 > r * r) continue;
      if (s.y0 >= y && s.y0 < best) best = s.y0;
    }
    return best;
  }

  /** Empurra um cilindro para fora das paredes. Altera `pos`; soma em `hit` a direção do empurrão. */
  pushOut(pos, r, height, step, hit) {
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const s of this.near(pos.x - r, pos.x + r, pos.z - r, pos.z + r)) {
        if (s.y0 >= pos.y + height) continue;
        const nx = Math.max(s.x0, Math.min(pos.x, s.x1)), nz = Math.max(s.z0, Math.min(pos.z, s.z1));
        if (solidTop(s, nx, nz) <= pos.y + step) continue;
        let dx = pos.x - nx, dz = pos.z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-10) {
          const d = Math.sqrt(d2), k = (r - d) / d;
          dx *= k; dz *= k;
        } else { // centro dentro do bloco: sai pela face mais próxima
          const l = pos.x - s.x0, R = s.x1 - pos.x, b = pos.z - s.z0, f = s.z1 - pos.z;
          const m = Math.min(l, R, b, f);
          dx = m === l ? -(l + r) : m === R ? R + r : 0;
          dz = dx ? 0 : m === b ? -(b + r) : f + r;
        }
        pos.x += dx; pos.z += dz; hit.x += dx; hit.z += dz; moved = true;
      }
      if (!moved) break;
    }
    const b = this.bounds;
    if (b) {
      pos.x = Math.max(b.x0 + r, Math.min(b.x1 - r, pos.x));
      pos.z = Math.max(b.z0 + r, Math.min(b.z1 - r, pos.z));
    }
  }

  /** Raio contra os sólidos. Devolve a distância do primeiro toque, até `max`. */
  raycast(ox, oy, oz, dx, dy, dz, max) {
    let best = max;
    const ex = ox + dx * max, ez = oz + dz * max;
    for (const s of this.near(Math.min(ox, ex), Math.max(ox, ex), Math.min(oz, ez), Math.max(oz, ez))) {
      let t0 = 0, t1 = best;
      const axis = (o, d, lo, hi) => {
        if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
        let a = (lo - o) / d, b = (hi - o) / d;
        if (a > b) { const c = a; a = b; b = c; }
        if (a > t0) t0 = a;
        if (b < t1) t1 = b;
        return t0 <= t1;
      };
      if (!axis(ox, dx, s.x0, s.x1) || !axis(oz, dz, s.z0, s.z1) || !axis(oy, dy, s.y0, s.y1)) continue;
      if (!s.ramp) { if (t0 < best) best = t0; continue; }
      // Rampa: altura do raio menos a da rampa é linear no trecho, basta achar o zero.
      const gap = t => oy + dy * t - solidTop(s, ox + dx * t, oz + dz * t);
      const g0 = gap(t0), g1 = gap(t1);
      if (g0 <= 0) { if (t0 < best) best = t0; } else if (g1 < 0) {
        const t = t0 + (t1 - t0) * g0 / (g0 - g1);
        if (t < best) best = t;
      }
    }
    return best;
  }
}
