// Santuário suspenso: mapa com simetria de meia-volta (x,z) -> (-x,-z).
// Descreve-se só a metade da equipe 0 (x < 0); a outra metade é gerada.
const box = (x0, x1, y0, y1, z0, z1, mat = 'stone') => ({ t: 'b', x0, x1, y0, y1, z0, z1, mat });
const cyl = (x, z, r, y0, y1, mat = 'stone') => ({ t: 'c', x, z, r, y0, y1, mat });
const ramp = (x0, x1, y0, y1, z0, z1, axis, up, mat = 'stone') => ({ t: 'r', x0, x1, y0, y1, z0, z1, axis, up, mat });
const spin = s => s.t === 'c' ? { ...s, x: -s.x, z: -s.z } : { ...s, x0: -s.x1, x1: -s.x0, z0: -s.z1, z1: -s.z0, up: s.up ? -s.up : undefined };

const center = [
  box(-31, 31, -3, 0, -23, 23, 'ground'),
  cyl(0, 0, 9.5, 0, 0.35, 'dais'), cyl(0, 0, 7.8, 0.35, 0.7, 'dais'),
];
const half = [
  // base elevada
  box(-54, -35, -3, 2, -17, 17, 'ground'),
  ramp(-35, -28.5, 0, 2, -10, -4.4, 'x', -1, 'stairs'), ramp(-35, -28.5, 0, 2, 4.4, 10, 'x', -1, 'stairs'),
  box(-55, -54, -3, 7, -17, 17, 'wall'), box(-54, -36.6, 2, 6.5, -18, -17, 'wall'), box(-54, -36.6, 2, 6.5, 17, 18, 'wall'),
  box(-37.6, -36.6, 2, 6.5, -17, -10, 'wall'), box(-37.6, -36.6, 2, 6.5, -4.4, 4.4, 'wall'), box(-37.6, -36.6, 2, 6.5, 10, 17, 'wall'),
  // portal principal
  cyl(-20, -3.6, 0.4, 0, 6, 'gate'), cyl(-20, 3.6, 0.4, 0, 6, 'gate'), box(-20.45, -19.55, 6, 6.8, -5.4, 5.4, 'gate'),
  // coberturas do caminho central
  box(-15.2, -14, 0, 2.3, -3.4, 3.4, 'wall'), box(-25.5, -24, 0, 1.3, -1.5, 1.5, 'crate'),
  // pavilhão
  box(-27, -20, 0, 4.4, -13.5, -8.5, 'house'),
  // galeria alta (norte da equipe 0) com rampa
  box(-10, 10, 0, 3.6, -22.5, -16, 'gallery'), ramp(-18, -10, 0, 3.6, -21.5, -17.5, 'x', 1, 'stairs'), ramp(10, 18, 0, 3.6, -21.5, -17.5, 'x', -1, 'stairs'),
  box(-3, 3, 3.6, 4.7, -16.8, -16, 'wall'), cyl(-8.8, -16.8, 0.35, 3.6, 7.4, 'gate'), cyl(8.8, -16.8, 0.35, 3.6, 7.4, 'gate'),
  // pilares do altar
  cyl(-6.7, -6.7, 0.75, 0, 4.6, 'pillar'), cyl(-6.7, 6.7, 0.75, 0, 4.6, 'pillar'),
  // caixas e muretas laterais
  box(-11.5, -9.3, 0, 1.35, -13.2, -11, 'crate'), box(-9.3, -8, 0, 0.8, -12.6, -11.3, 'crate'),
  box(-17, -15.8, 0, 2.2, 8.5, 13.5, 'wall'), box(-23.5, -20.5, 0, 1.4, 14, 15.2, 'crate'), box(-30.6, -29.8, 0, 1.1, 12, 22.5, 'wall'), box(-30.6, -29.8, 0, 1.1, -22.5, -12, 'wall'),
];
const packs = [{ x: -22.5, z: -18.5, y: 0, big: true }, { x: -13, z: 17.5, y: 0, big: false }];
const pads = [{ x: 0, y: 0, z: -13.6, r: 1, power: 14.2, vz: -2.2 }];
const nodes = [
  [-49, 0], [-44, -7], [-44, 7], [-40, -7.2], [-40, 7.2], [-33, -7.2], [-33, 7.2], [-27.5, -5.8], [-27.5, 6], [-22, 0], [-17.5, -6], [-17.5, 5.6], [-12.2, 0], [-9.5, -4.6], [-9.5, 4.6], [-4, 0],
  [-28.5, -16], [-22, -16], [-18.7, -14.5], [-19.5, -19.5], [-9, -19.5], [0, -19.5], [-13.5, -8.5], [-5.5, -11], [0, -10.2], [-26, 11.5], [-19, 11], [-19.5, 18], [-13, 15.5], [-13, 9.5],
];
const mirror2 = a => [...a, ...a.map(n => [-n[0], -n[1]])];
const flip = o => ({ ...o, x: -o.x, z: -o.z, ...(o.vz ? { vz: -o.vz } : {}) });

export const map01 = {
  id: 'map01', name: 'Santuário Suspenso',
  solids: [...center, ...half, ...half.map(spin)],
  packs: [...packs, ...packs.map(flip)],
  pads: [...pads, ...pads.map(flip)],
  nodes: [...mirror2(nodes), [0, 0]],
  /** O que cada modo usa deste mapa. Um modo sem entrada aqui não pode ser jogado nele. */
  layouts: {
    altar: { points: [{ x: 0, y: 0.7, z: 0, r: 7.5 }] },
    zones: { points: [{ x: 0, y: 3.6, z: -19.4, r: 3.1, name: 'A' }, { x: 0, y: 0.7, z: 0, r: 5.6, name: 'B' }, { x: 0, y: 3.6, z: 19.4, r: 3.1, name: 'C' }] },
    // caminho da equipe 0; o da equipe 1 é o mesmo, girado. stops: índices das paradas
    escort: { path: [[-22.8, 0], [-18.5, 0.6], [-17.5, 5.6], [-13, 9.5], [-5.5, 11], [0, 10.2], [0, 0], [0, -10.2], [5.5, -11], [13, -9.5], [17.5, -5.6], [18.5, -0.6], [22.8, 0]], stops: [4, 8] },
    elimination: { center: { x: 0, y: 0.7, z: 0, r: 7.5 } },
    training: {
      spawn: { x: -11.4, y: 0, z: 0, yaw: Math.PI / 2 },
      targets: [{ x: -2, y: 0.7, z: 0, hero: 'character02', name: 'Alvo perto', shoots: true }, { x: 4, y: 0.7, z: -4.4, hero: 'character04', name: 'Alvo médio', phase: 1.4, shoots: true }, { x: 4, y: 0.7, z: 4.4, hero: 'character07', name: 'Alvo médio', phase: 3 }, { x: 11.6, y: 0, z: 0, hero: 'character08', name: 'Alvo longe', phase: 4.6 }],
    },
  },
  spawns: [
    [-8.6, -6.6, 6.6, 8.6].map((z, i) => ({ x: -46 + (i % 2) * 1.6, y: 2, z, yaw: Math.PI / 2 })),
    [8.6, 6.6, -6.6, -8.6].map((z, i) => ({ x: 46 - (i % 2) * 1.6, y: 2, z, yaw: -Math.PI / 2 })),
  ],
  /** Sala de cada equipe: o adversário não entra. */
  spawnRoom: [{ x0: -56, x1: -37.1, z0: -18, z1: 18 }, { x0: 37.1, x1: 56, z0: -18, z1: 18 }],
};
export const MAPS = { map01 };
