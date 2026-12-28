// Peças para descrever mapas. Todos têm simetria de meia-volta, (x, z) -> (-x, -z): descreve-se a metade da equipe 0 (x < 0).
export const box = (x0, x1, y0, y1, z0, z1, mat = 'stone') => ({ t: 'b', x0, x1, y0, y1, z0, z1, mat });
export const cyl = (x, z, r, y0, y1, mat = 'stone') => ({ t: 'c', x, z, r, y0, y1, mat });
/** Rampa no eixo x: up 1 sobe para +x, -1 sobe para -x. */
export const ramp = (x0, x1, y0, y1, z0, z1, up, mat = 'stairs') => ({ t: 'r', x0, x1, y0, y1, z0, z1, axis: 'x', up, mat });
/** Barreira invisível acima do que cerca a arena e dos telhados altos: ninguém sai nem fica onde o adversário não alcança. */
export const lid = (x0, x1, y, z0, z1) => box(x0, x1, y, 24, z0, z1, 'clip');
export const spin = s => s.t === 'c' ? { ...s, x: -s.x, z: -s.z } : { ...s, x0: -s.x1, x1: -s.x0, z0: -s.z1, z1: -s.z0, up: s.up ? -s.up : undefined };
const flip = o => ({ ...o, x: -o.x, z: -o.z, ...(o.vz ? { vz: -o.vz } : {}), ...(o.vx ? { vx: -o.vx } : {}) });

/** Monta o mapa inteiro a partir da metade.
 *  center: sólidos que já são simétricos; half, packs, pads, nodes, spawn: metade da equipe 0;
 *  nodes: [x, z] ou [x, z, y] quando há mais de um piso no mesmo ponto; mid: nós que já são simétricos;
 *  room: base da equipe 0; doors: saídas dela { z, y, w, h }; view: câmera do fim da partida { r, h }. */
export function build({ id, center, half, packs, pads = [], nodes, mid = [], spawn, room, doors, view, layouts }) {
  return {
    id, layouts, view, doors, solids: [...center, ...half, ...half.map(spin)], packs: [...packs, ...packs.map(flip)], pads: [...pads, ...pads.map(flip)], nodes: [...nodes, ...nodes.map(([x, z, ...y]) => [-x, -z, ...y]), ...mid],
    spawns: [spawn, spawn.map(s => ({ ...s, x: -s.x, z: -s.z }))].map((l, t) => l.map(s => ({ ...s, yaw: t ? -Math.PI / 2 : Math.PI / 2 }))),
    /** Sala de cada equipe: o adversário não entra. */
    spawnRoom: [room, { x0: -room.x1, x1: -room.x0, z0: -room.z1, z1: -room.z0 }],
  };
}
/** Quatro lugares de renascimento em volta de x, com o piso em y. */
export const four = (x, y, zs) => zs.map((z, i) => ({ x: x + (i % 2) * 1.6, y, z }));
