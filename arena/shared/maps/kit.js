// Peças para descrever mapas. Todos têm simetria de meia-volta, (x, z) -> (-x, -z): descreve-se a metade da equipe 0 (x < 0).
// Norte é z negativo. As listas podem ter listas dentro; tudo vira uma lista só em `build`.
export const TOP = 30;                                                // altura até onde se pode voar
export const box = (x0, x1, y0, y1, z0, z1, mat = 'stone') => ({ t: 'b', x0, x1, y0, y1, z0, z1, mat });
export const cyl = (x, z, r, y0, y1, mat = 'stone') => ({ t: 'c', x, z, r, y0, y1, mat });
/** Rampa: up 1 sobe para o lado positivo do eixo, -1 para o negativo. */
export const ramp = (x0, x1, y0, y1, z0, z1, up, mat = 'stairs', axis = 'x') => ({ t: 'r', x0, x1, y0, y1, z0, z1, axis, up, mat });
export const rampZ = (x0, x1, y0, y1, z0, z1, up, mat) => ramp(x0, x1, y0, y1, z0, z1, up, mat, 'z');
/** Ponto por onde os bots devem passar (o resto da malha sai sozinho da forma do mapa). */
export const node = (x, z, y) => ({ t: 'n', x, z, y });
/** Barreira invisível em cima do que é alto demais: ninguém fica onde o adversário não alcança. */
export const lid = (x0, x1, y, z0, z1) => box(x0, x1, y, TOP + 6, z0, z1, 'clip');
/** Prédio maciço. */
export const tower = (x0, x1, h, z0, z1, mat = 'tower') => [box(x0, x1, 0, h, z0, z1, mat), lid(x0, x1, h, z0, z1)];
const TURN = { n: 's', s: 'n', e: 'w', w: 'e' };
export const spin = s => s.t === 'd' ? { ...s, x0: -s.x1, x1: -s.x0, z0: -s.z1, z1: -s.z0, gaps: s.gaps.map(g => ({ ...g, side: TURN[g.side], at: -g.at })) } : s.t === 'c' || s.t === 'n' ? { ...s, x: -s.x, z: -s.z } : { ...s, x0: -s.x1, x1: -s.x0, z0: -s.z1, z1: -s.z0, up: s.up ? -s.up : undefined };
const flip = o => ({ ...o, x: -o.x, z: -o.z, ...(o.vz ? { vz: -o.vz } : {}), ...(o.vx ? { vx: -o.vx } : {}) });
/** A lista deslocada. */
export const move = (dx, dz, l) => l.flat(9).map(s => s.t === 'c' || s.t === 'n' ? { ...s, x: s.x + dx, z: s.z + dz } : { ...s, x0: s.x0 + dx, x1: s.x1 + dx, z0: s.z0 + dz, z1: s.z1 + dz, ...s.gaps && { gaps: s.gaps.map(g => ({ ...g, at: g.at + (g.side === 'n' || g.side === 's' ? dx : dz) })) } });
/** A lista e o reflexo dela, para o que é descrito em `center`. */
export const both = l => [l, l.flat(9).map(spin)].flat(9);

/** Retângulo menos os furos, em poucos retângulos. */
export function cut({ x0, x1, z0, z1 }, holes) {
  const H = holes.filter(h => h.x1 > x0 && h.x0 < x1 && h.z1 > z0 && h.z0 < z1), inside = (v, a, b) => v.filter(q => q > a && q < b), Z = [...new Set([z0, z1, ...inside(H.flatMap(h => [h.z0, h.z1]), z0, z1)])].sort((a, b) => a - b), out = []; let last = [];
  for (let i = 0; i + 1 < Z.length; i++) {
    const m = (Z[i] + Z[i + 1]) / 2, row = []; let x = x0; for (const h of H.filter(h => h.z0 < m && h.z1 > m).sort((a, b) => a.x0 - b.x0)) { if (h.x0 > x) row.push([x, h.x0]); x = Math.max(x, h.x1); } if (x < x1) row.push([x, x1]);
    if (last.length === row.length && row.every((r, k) => r[0] === last[k].x0 && r[1] === last[k].x1)) last.forEach(r => { r.z1 = Z[i + 1]; }); else { last = row.map(([a, b]) => ({ x0: a, x1: b, z0: Z[i], z1: Z[i + 1] })); out.push(...last); }
  }
  return out;
}
/** Piso com furos: topo em y, base em y0. */
export const slab = (x0, x1, y0, y, z0, z1, holes = [], mat = 'floor') => cut({ x0, x1, z0, z1 }, holes).map(r => box(r.x0, r.x1, y0, y, r.z0, r.z1, mat));
/** Escavações no chão (topo em 0): cada uma { x0, x1, z0, z1, y, open }. Devolve o fundo e, nas fechadas, o teto de volta. Os furos vão para `slab`. */
export const dig = (list, bottom = -8, mat = 'under', top = 'ground') => list.map(r => [box(r.x0, r.x1, bottom, r.y, r.z0, r.z1, mat), r.open ? [] : box(r.x0, r.x1, -0.6, 0, r.z0, r.z1, top)]);

/** Parede reta de um lado de um retângulo, com vãos: { at, w, y (peitoril), h (altura do topo do vão) }. */
export function wall(side, x0, x1, z0, z1, y, h, gaps, mat, t = 0.5) {
  const alongX = side === 'n' || side === 's', a0 = alongX ? x0 : z0 + t, a1 = alongX ? x1 : z1 - t, put = (a, b, lo, hi) => b - a > 0.01 && hi - lo > 0.01 ? [alongX ? box(a, b, lo, hi, side === 'n' ? z0 : z1 - t, side === 'n' ? z0 + t : z1, mat) : box(side === 'w' ? x0 : x1 - t, side === 'w' ? x0 + t : x1, lo, hi, a, b, mat)] : [], out = []; let a = a0;
  for (const g of [...gaps].sort((p, q) => p.at - q.at)) { const l = Math.max(a0, g.at - g.w / 2), r = Math.min(a1, g.at + g.w / 2); out.push(put(a, l, y, y + h), put(l, r, y, y + (g.y || 0)), put(l, r, y + g.h, y + h)); a = r; } out.push(put(a, a1, y, y + h)); return out;
}
/** Prédio em que se entra: paredes com portas e janelas, um piso por andar, escadas por dentro e, com `stairs` até o topo, terraço.
 *  doors: [lado, posição, largura, altura, andar]; stairs: { x0, x1, z0, z1, up, axis, f (andar de onde sai) }; win: distância entre janelas (0 = nenhuma);
 *  rail: true ou os vãos da mureta do terraço [lado, posição, largura]; blind: lados sem janelas. */
export function house(x0, x1, z0, z1, { y = 0, h = 3.6, F = 1, mat = 'block', floor = 'floor', top = 'top', doors = [], stairs = [], win = 5, blind = '', rail = true, roof = true, railMat = 'parapet' } = {}) {
  const T = 0.5, all = [], out = [{ t: 'd', x0, x1, z0, z1, y, h, F, mat, flat: !!rail, roof, gaps: all }], S = stairs.map(s => ({ f: 0, axis: 'x', ...s })), hole = s => { const k = 0.32; return s.axis === 'x' ? { ...s, x0: s.up > 0 ? s.x0 + (s.x1 - s.x0) * k : s.x0, x1: s.up > 0 ? s.x1 : s.x1 - (s.x1 - s.x0) * k } : { ...s, z0: s.up > 0 ? s.z0 + (s.z1 - s.z0) * k : s.z0, z1: s.up > 0 ? s.z1 : s.z1 - (s.z1 - s.z0) * k }; };
  for (let f = 0; f < F; f++) {
    const Y = y + f * h, last = f === F - 1, H = last && roof ? h - 0.3 : h;
    for (const side of 'nswe') {
      const alongX = side === 'n' || side === 's', a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, gaps = doors.filter(d => d[0] === side && (d[4] || 0) === f).map(([, at, w = 3, dh = 2.9]) => ({ at, w, y: 0, h: dh }));
      for (const g of gaps) for (const o of [-1.5, 0.25, 2]) { const inner = side === 'n' ? z0 + o : side === 's' ? z1 - o : side === 'w' ? x0 + o : x1 - o; out.push(alongX ? node(g.at, inner, Y) : node(inner, g.at, Y)); }
      if (win && !blind.includes(side)) { const n = Math.floor((a1 - a0 - 1.4) / win), s = (a1 - a0) / (n || 1); for (let i = 0; i < n; i++) { const at = a0 + s * (i + 0.5); if (gaps.every(g => Math.abs(g.at - at) > g.w / 2 + 1.7)) gaps.push({ at, w: 2.2, y: 1.1, h: 2.7 }); } }
      for (const g of gaps) all.push({ side, at: g.at, w: g.w, lo: Y + g.y, hi: Y + g.h, door: !g.y });
      out.push(wall(side, x0, x1, z0, z1, Y, H, gaps, mat, T));
    }
    if (f) out.push(slab(x0 + T, x1 - T, Y - 0.3, Y, z0 + T, z1 - T, S.filter(s => s.f === f - 1).map(hole), floor));
  }
  const R = y + F * h; if (roof) out.push(slab(x0, x1, R - 0.3, R, z0, z1, S.filter(s => s.f === F - 1).map(hole), top));
  for (const s of S) out.push(ramp(s.x0, s.x1, y + s.f * h, y + (s.f + 1) * h, s.z0, s.z1, s.up, 'steps', s.axis));
  if (rail && roof) for (const side of 'nswe') out.push(wall(side, x0, x1, z0, z1, R, 0.9, (Array.isArray(rail) ? rail : []).filter(g => g[0] === side).map(([, at, w]) => ({ at, w, y: 0, h: 0.9 })), railMat, 0.3));
  return out;
}
/** Passarela com guarda-corpo dos dois lados. */
export const bridge = (x0, x1, y, z0, z1, axis = 'x', mat = 'bridge', rail = 'rail') => [box(x0, x1, y - 0.3, y, z0, z1, mat), axis === 'x' ? [box(x0, x1, y, y + 0.95, z0, z0 + 0.15, rail), box(x0, x1, y, y + 0.95, z1 - 0.15, z1, rail)] : [box(x0, x0 + 0.15, y, y + 0.95, z0, z1, rail), box(x1 - 0.15, x1, y, y + 0.95, z0, z1, rail)]];

/** Monta o mapa inteiro a partir da metade.
 *  center: sólidos que já são simétricos; half, packs, pads, spawn, places: metade da equipe 0; size: metade do comprimento e da largura;
 *  room: base da equipe 0; doors: saídas dela { z, y, w, h }; view: câmera do fim da partida { r, h };
 *  places: nomes dos lugares [nome, x0, x1, z0, z1, y0, y1], do mais específico para o mais geral; extra: dados só para o desenho. */
export function build({ id, size, center, half, packs, pads = [], spawn, room, doors, view, layouts, places = [], extra = {} }) {
  const H = half.flat(9), all = [...center.flat(9), ...H, ...H.map(spin)], solids = all.filter(s => s.t !== 'n' && s.t !== 'd'), { x: X, z: Z } = size, nodes = all.filter(s => s.t === 'n').map(n => [n.x, n.z, n.y]);
  for (const s of solids) if (s.t === 'r') {                          // pé, meio e topo de cada rampa, com um ponto de cada lado para dar a volta nela
    const q = s.axis === 'x', c = q ? (s.z0 + s.z1) / 2 : (s.x0 + s.x1) / 2, w = (q ? s.z1 - s.z0 : s.x1 - s.x0) / 2 + 0.9, a = q ? s.x0 : s.z0, b = q ? s.x1 : s.z1, at = (v, y, side = 0) => nodes.push(q ? [v, c + side, y] : [c + side, v, y]), lo = s.up > 0 ? s.y0 : s.y1, hi = s.up > 0 ? s.y1 : s.y0;
    for (const o of [0.55, 1.4]) { at(a - o, lo); at(b + o, hi); } for (const d of [-w, w]) { at(a - 1, lo, d); at(b + 1, hi, d); } at((a + b) / 2, (s.y0 + s.y1) / 2);
  }
  solids.push(box(-X - 6, X + 6, TOP, TOP + 6, -Z - 6, Z + 6, 'clip'), box(-X - 6, -X, -24, TOP, -Z - 6, Z + 6, 'clip'), box(X, X + 6, -24, TOP, -Z - 6, Z + 6, 'clip'), box(-X, X, -24, TOP, -Z - 6, -Z, 'clip'), box(-X, X, -24, TOP, Z, Z + 6, 'clip'));
  return {
    id, layouts, view, doors, size, solids, nodes, extra, houses: all.filter(s => s.t === 'd'), packs: [...packs, ...packs.map(flip)], pads: [...pads, ...pads.map(flip)], places: places.flatMap(([name, x0, x1, z0, z1, y0 = -99, y1 = 99]) => [{ name, x0, x1, z0, z1, y0, y1 }, { name, x0: -x1, x1: -x0, z0: -z1, z1: -z0, y0, y1 }]),
    spawns: [spawn, spawn.map(s => ({ ...s, x: -s.x, z: -s.z }))].map((l, t) => l.map(s => ({ ...s, yaw: t ? -Math.PI / 2 : Math.PI / 2 }))),
    /** Sala de cada equipe: o adversário não entra. */
    spawnRoom: [room, { x0: -room.x1, x1: -room.x0, z0: -room.z1, z1: -room.z0 }],
  };
}
/** Quatro lugares de renascimento em volta de x, com o piso em y. */
export const four = (x, y, zs) => zs.map((z, i) => ({ x: x + (i % 2) * 1.6, y, z }));
/** Nome do lugar onde se está, ou ''. */
export const placeAt = (map, p) => map.places.find(a => p.x > a.x0 && p.x < a.x1 && p.z > a.z0 && p.z < a.z1 && p.y > a.y0 && p.y < a.y1)?.name || '';
