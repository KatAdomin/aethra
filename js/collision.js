// collision.js — colisões estáticas em XZ (círculos e caixas orientadas) com hash espacial,
// além de plataformas (píer, pontes) que servem de chão acima da água/terreno.

const CELL = 8;

export class CollisionWorld {
  constructor() { this.grid = new Map(); this.platforms = []; this._seen = new Set(); }
  _key(cx, cz) { return cx * 73856093 ^ cz * 19349663; }
  _insert(obj, minX, minZ, maxX, maxZ) {
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++)
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const k = this._key(cx, cz);
        if (!this.grid.has(k)) this.grid.set(k, []);
        this.grid.get(k).push(obj);
      }
  }
  addCircle(x, z, r, h = 99) {
    const o = { t: 'c', x, z, r, h };
    this._insert(o, x - r, z - r, x + r, z + r);
    return o;
  }
  // Caixa orientada: centro, meia-largura (X local), meia-profundidade (Z local), rotação Y.
  addBox(x, z, hw, hd, rot = 0, h = 99) {
    const o = { t: 'b', x, z, hw, hd, rot, c: Math.cos(rot), s: Math.sin(rot), h };
    const R = Math.hypot(hw, hd);
    this._insert(o, x - R, z - R, x + R, z + R);
    return o;
  }
  addPlatform(x, z, hw, hd, rot, top) {
    this.platforms.push({ x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot), top });
  }
  platformHeight(x, z, y) {
    let best = -Infinity;
    for (const p of this.platforms) {
      const dx = x - p.x, dz = z - p.z;
      const lx = dx * p.c - dz * p.s, lz = dx * p.s + dz * p.c;
      if (Math.abs(lx) <= p.hw && Math.abs(lz) <= p.hd && y >= p.top - 0.8 && p.top > best) best = p.top;
    }
    return best;
  }
  // Empurra a posição (x,z) para fora dos colisores. y = altura dos pés.
  resolve(pos, radius, y = 0) {
    const cx0 = Math.floor((pos.x - radius) / CELL), cx1 = Math.floor((pos.x + radius) / CELL);
    const cz0 = Math.floor((pos.z - radius) / CELL), cz1 = Math.floor((pos.z + radius) / CELL);
    const seen = this._seen; seen.clear();
    let hit = false;
    for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
      const list = this.grid.get(this._key(cx, cz));
      if (!list) continue;
      for (const o of list) {
        if (seen.has(o)) continue; seen.add(o);
        if (y > o.h) continue;
        if (o.t === 'c') {
          const dx = pos.x - o.x, dz = pos.z - o.z;
          const d = Math.hypot(dx, dz), min = o.r + radius;
          if (d < min && d > 1e-5) { pos.x = o.x + (dx / d) * min; pos.z = o.z + (dz / d) * min; hit = true; }
        } else {
          const dx = pos.x - o.x, dz = pos.z - o.z;
          let lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
          const qx = Math.max(-o.hw, Math.min(o.hw, lx)), qz = Math.max(-o.hd, Math.min(o.hd, lz));
          let ex = lx - qx, ez = lz - qz;
          let d = Math.hypot(ex, ez);
          if (d < radius) {
            if (d < 1e-5) { // dentro da caixa: sai pelo lado mais próximo
              const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz);
              if (px < pz) { lx = Math.sign(lx || 1) * (o.hw + radius); } else { lz = Math.sign(lz || 1) * (o.hd + radius); }
            } else { lx = qx + (ex / d) * radius; lz = qz + (ez / d) * radius; }
            pos.x = o.x + lx * o.c + lz * o.s;
            pos.z = o.z - lx * o.s + lz * o.c;
            hit = true;
          }
        }
      }
    }
    return hit;
  }
}
