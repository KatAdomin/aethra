// Distrito Urbano: avenida que leva à praça central, uma rua de comércio de cada lado, prédios em que se entra, garagem de três
// pisos, passarela sobre a avenida e um metrô que cruza a praça por baixo.
import { box, cyl, move, node, ramp, tower, house, bridge, slab, dig, both, build, four } from './kit.js';

const metro = [
  { x0: -66, x1: -54, z0: 14, z1: 20, y: -5.4, open: 1 }, { x0: -54, x1: -7, z0: 14, z1: 20, y: -5.4 },          // descida no mercado e túnel
  { x0: -16.8, x1: -7, z0: -19.6, z1: -15.4, y: -5.4, open: 1 },                                                       // saída para a praça
];
const hall = { x0: -7, x1: 7, z0: -20, z1: 20, y: -5.4 };
const center = [
  slab(-124, 124, -8, 0, -68, 68, both(metro).concat(hall), 'asphalt'), both(dig(metro, -8, 'metro', 'paving')), dig([hall], -8, 'metro', 'paving'),
  box(-8.5, 8.5, 0, 0.3, -8, 8, 'plaza'),
];
const half = [
  // estação: base da equipe
  box(-100, -99, 0, 5, -12, -10.4, 'station'), box(-100, -99, 0, 5, -5.6, -2.4, 'station'), box(-100, -99, 0, 5, 2.4, 5.6, 'station'), box(-100, -99, 0, 5, 10.4, 12, 'station'), box(-118, -98.4, 5, 5.4, -12, 12, 'awning'),
  tower(-124, -99, 15, -68, -12), tower(-124, -99, 12, 12, 68), tower(-124, -116, 19, -12, 12),
  // beiradas da cidade
  tower(-99, -76, 16, -68, -46), tower(-76, -52, 12, -68, -56), tower(-52, -28, 19, -68, -56), tower(-28, 28, 13, -68, -51),
  tower(-99, -62, 13, 46, 68), tower(-62, -38, 17, 57, 68), tower(-38, -28, 11, 46, 68),
  // rua norte: fliperama e karaokê, com um beco entre os dois
  house(-76, -57, -56, -46, { h: 4, mat: 'shop', doors: [['s', -72, 3], ['s', -61, 3], ['e', -51, 3]], win: 4.6, blind: 'nw' }), tower(-57, -52, 10, -56, -54, 'block'),
  house(-52, -30, -56, -46, { h: 4, mat: 'arcade', doors: [['s', -48, 3], ['s', -35, 3], ['w', -51, 3], ['e', -49.5, 3]], win: 4.6, blind: 'n' }), box(-43.5, -38.5, 0, 1.3, -52, -50.4, 'counter'), box(-70, -63, 0, 1.3, -52, -50.6, 'counter'),
  // garagem: dois andares abertos e a cobertura
  slab(-84, -60, 3.3, 3.6, -34, -8, [{ x0: -78.8, x1: -72, z0: -33, z1: -28.6 }], 'deck'), slab(-84, -60, 6.9, 7.2, -34, -8, [{ x0: -76.8, x1: -70, z0: -14.4, z1: -10 }], 'deck'),
  ramp(-82, -72, 0, 3.6, -33, -28.6, 1, 'rampway'), ramp(-80, -70, 3.6, 7.2, -14.4, -10, 1, 'rampway'),
  ...[-83, -72, -61].flatMap(x => [-9, -21, -33.4].map(z => box(x - 0.4, x + 0.4, 0, 6.9, z - 0.4, z + 0.4, 'column'))),
  box(-84, -60, 3.6, 4.6, -8.3, -8, 'parapet'), box(-84, -83.7, 3.6, 4.6, -34, -8.3, 'parapet'), box(-84, -60, 3.6, 4.6, -34, -33.7, 'parapet'), box(-60.3, -60, 3.6, 4.6, -33.7, -17, 'parapet'), box(-60.3, -60, 3.6, 4.6, -12, -8.3, 'parapet'),
  box(-84, -60, 7.2, 8.1, -8.3, -8, 'parapet'), box(-84, -83.7, 7.2, 8.1, -34, -8.3, 'parapet'), box(-84, -60, 7.2, 8.1, -34, -33.7, 'parapet'), box(-60.3, -60, 7.2, 8.1, -33.7, -23, 'parapet'), box(-60.3, -60, 7.2, 8.1, -19, -8.3, 'parapet'),
  box(-81, -76.8, 0, 1.35, -19.4, -17.6, 'car'), box(-69, -64.8, 0, 1.35, -26.4, -24.6, 'car'), box(-69, -64.8, 3.6, 4.95, -21, -19.2, 'car'), box(-80.5, -76.3, 3.6, 4.95, -25, -23.2, 'car'), box(-68, -63.8, 7.2, 8.55, -29, -27.2, 'car'),
  // hotel: dois andares e terraço, ligado à garagem
  house(-56, -40, -34, -8, { F: 2, doors: [['s', -48, 3.2], ['n', -48, 3.2], ['w', -22, 3], ['e', -22, 3], ['w', -14.5, 3, 2.6, 1]], stairs: [{ x0: -53.6, x1: -44.8, z0: -32.6, z1: -29.8, up: 1 }, { x0: -53, x1: -44.2, z0: -11.9, z1: -9.1, up: -1, f: 1 }], rail: [['w', -21, 4]] }),
  bridge(-60, -56, 3.6, -16.2, -12.8), bridge(-60, -56, 7.2, -23, -19), box(-50, -46, 0, 1.2, -21.6, -19.6, 'counter'), box(-49, -45, 3.6, 4.6, -20.5, -19.5, 'counter'),
  ...move(-1, 0, [
  // café com varanda para a praça
  house(-32, -18, -34, -10, { F: 2, mat: 'block', doors: [['w', -22, 3], ['e', -13, 3], ['n', -25, 3], ['s', -29.6, 3], ['e', -26, 3.4, 2.7, 1], ['s', -25, 3, 2.7, 1]], stairs: [{ x0: -29.6, x1: -20.8, z0: -32.6, z1: -30, up: 1 }, { x0: -29.4, x1: -20.6, z0: -18.6, z1: -16, up: -1, f: 1 }] }),
  box(-18, -15.2, 3.3, 3.6, -31, -21, 'balcony'), box(-15.4, -15.2, 3.6, 4.5, -31, -21, 'rail'), box(-18, -15.4, 3.6, 4.5, -31, -30.8, 'rail'), box(-26.6, -24.4, 0, 1.2, -22, -18.4, 'counter'),
  // passarela sobre a avenida e prédio de escritórios
  bridge(-26.6, -23.4, 3.6, -10, 10, 'z'), ...[-8, -4, 0, 4, 8].map(z => node(-25, z, 3.6)),
  house(-32, -18, 10, 34, { F: 2, mat: 'glass', doors: [['e', 22, 4], ['w', 27, 3], ['w', 14, 3], ['s', -25, 3], ['n', -25, 3, 2.7, 1], ['e', 28, 3, 2.7, 1]], stairs: [{ x0: -29.6, x1: -20.8, z0: 30, z1: 32.6, up: 1 }, { x0: -29.4, x1: -20.6, z0: 16.4, z1: 19, up: -1, f: 1 }] }),
  box(-18, -15.6, 3.3, 3.6, 25, 31, 'balcony'), box(-15.8, -15.6, 3.6, 4.5, 25, 31, 'rail'), box(-26.6, -23.4, 0, 1.2, 21, 22.6, 'counter'),
  ]),
  // mercado: restaurante, barracas, cobertura com subida e a entrada do metrô
  house(-84, -72, 8, 20, { h: 3.8, mat: 'shop', doors: [['n', -78, 3], ['e', 17, 3], ['s', -80, 3]], win: 4 }), box(-80, -76, 0, 1.2, 13, 14.4, 'counter'),
  box(-66, -54, 0, 1, 13.7, 14, 'rail'), box(-66, -54, 0, 1, 20, 20.3, 'rail'), box(-54.3, -54, 0, 1, 14, 20, 'rail'), ramp(-66, -54, -5.4, 0, 14, 20, -1, 'steps'),
  slab(-72, -56, 3.7, 4, 25, 33, [], 'canopy'), ...[-71.5, -64, -56.5].flatMap(x => [25.5, 32.5].map(z => cyl(x, z, 0.22, 0, 3.7, 'pole2'))), ramp(-82, -72, 0, 4, 28, 31.5, 1, 'steps'),
  box(-70, -66.6, 0, 2.5, 27.6, 30.2, 'stall'), box(-62.4, -59, 0, 2.5, 27.6, 30.2, 'stall'), box(-50, -46.6, 0, 2.5, 13, 15.6, 'stall'),
  house(-54, -40, 24, 34, { h: 3.8, mat: 'shop', doors: [['n', -50, 3], ['s', -44, 3], ['e', 29, 3]], win: 4.4 }), box(-49, -45, 0, 1.2, 28.6, 29.8, 'counter'),
  // rua sul: academia
  house(-62, -38, 46, 57, { h: 4, mat: 'arcade', doors: [['n', -57, 3], ['n', -43, 3]], win: 4.8, blind: 'swe' }), box(-53, -47, 0, 1.3, 50.6, 52, 'counter'),
  // metrô: saída, colunas, bancos e um trem parado
  ramp(-16.8, -7, -5.4, 0, -19.6, -15.4, -1, 'steps'), box(-16.8, -7, 0, 1, -19.9, -19.6, 'rail'), box(-16.8, -7, 0, 1, -15.4, -15.1, 'rail'), box(-7.3, -7, 0, 1, -19.6, -15.4, 'rail'),
  cyl(-3.4, -11, 0.5, -5.4, -0.6, 'column'), cyl(-3.4, 0, 0.5, -5.4, -0.6, 'column'), cyl(-3.4, 11, 0.5, -5.4, -0.6, 'column'), box(-7, -5, -5.4, -2.6, -10, 4, 'train'), box(-0.8, 0.8, -5.4, -4.4, 5, 7, 'bench'), ...[-50, -44, -38, -32, -26, -20, -14, -8].map(x => node(x, 17, -5.4)), box(-42, -40.8, -5.4, -3, 14, 16, 'vend'), box(-28, -26.8, -5.4, -4.2, 17.6, 19.8, 'crate'),
  // praça: quiosque com terraço, canteiros e carros
  box(-8, 8, 0, 3.6, -29, -24, 'kiosk'), box(-8, 8, 3.6, 4.5, -24.35, -24, 'parapet'), ramp(8, 17, 0, 3.6, -28.6, -25.4, -1, 'steps'),
  box(-8.2, -7.1, 0.3, 1.4, -5.6, -2.6, 'planter'), box(-6.4, -3, 0.3, 1.4, 6.7, 7.8, 'planter'), box(-15, -13.8, 0, 1.2, -10, -6, 'planter'), box(-15, -13.8, 0, 1.2, 8, 12, 'planter'), box(-14, -9.8, 0, 1.35, 23, 24.8, 'car'),
  // avenida
  box(-96, -86.5, 0, 2.9, -22, -19.3, 'bus'), box(-92, -87.8, 0, 1.35, 24, 25.8, 'car'), box(-93, -92, 0, 1.2, -3, 3, 'planter'), box(-66, -56.5, 0, 2.9, -6.4, -3.7, 'bus'), box(-74, -69.8, 0, 1.35, 4, 5.8, 'car'), box(-52, -47.8, 0, 1.35, 3.6, 5.4, 'car'), box(-34.6, -33.5, 0, 1.2, -6, -2.4, 'planter'), box(-38, -37, 0, 1.2, 12, 16, 'planter'), box(-39.6, -38.5, 0, 1.2, -31, -27, 'planter'),
  // rua norte e rua sul
  box(-90, -83.6, 0, 3, -45, -42.6, 'truck'), box(-68, -63.8, 0, 1.35, -38, -36.2, 'car'), box(-46, -39.6, 0, 3, -38.4, -36, 'truck'), box(-24, -22.9, 0, 1.2, -47, -43.8, 'planter'), box(-24, -22.9, 0, 1.2, -38.4, -35.4, 'planter'), box(-14, -12.9, 0, 1.2, -50, -47, 'planter'), box(-12, -10.8, 0, 2, -37.5, -35.1, 'vend'),
  box(-80, -75.8, 0, 1.35, 43.6, 45.4, 'car'), box(-70, -66.6, 0, 2.5, 36.6, 39.2, 'stall'), box(-51, -44.6, 0, 3, 36.2, 38.6, 'truck'), box(-33, -28.8, 0, 1.35, 42.6, 44.4, 'car'), box(-20, -18.9, 0, 1.2, 36.4, 39.6, 'planter'), box(-13, -9.6, 0, 2.5, 46.6, 49.2, 'stall'), box(-10, -8.9, 0, 1.2, 35.4, 38.6, 'planter'),
  // postes
  ...[[-85.4, -36], [-56.8, -36.4], [-34, -36.4], [-85.4, 36], [-56, 36.4], [-34, 36.4], [-85.4, -8.6], [-85.4, 8.6], [-41, 8.6], [-39.2, -7.2], [-17, 9.2], [-17, -36]].map(([x, z]) => cyl(x, z, 0.17, 0, 8, 'pole')),
];
export default build({
  id: 'map02', size: { x: 118, z: 62 }, center, half, view: { r: 13, h: 7 },
  packs: [{ x: -54.5, y: 0, z: -52, big: true }, { x: -47, y: 0, z: 31.6, big: true }, { x: -76, y: 3.6, z: -17, big: false }, { x: -34, y: -5.4, z: 17, big: false }, { x: -29.6, y: 3.6, z: -21, big: false }, { x: -21, y: 0, z: 15, big: false }, { x: -57, y: 0, z: 54, big: false }],
  pads: [{ x: -13, y: 0, z: -12.6, r: 1, power: 13.6, vx: -5, vz: -5.4 }, { x: -58, y: 0, z: -27, r: 1, power: 18.6, vx: -3.4 }],
  spawn: four(-110, 0, [-8.4, -6.2, 6.2, 8.4]), room: { x0: -116, x1: -99.6, z0: -12, z1: 12 }, doors: [-8, 0, 8].map(z => ({ z, y: 0, w: 4.8, h: 4.6 })),
  places: [['Metrô', -66, -7, 13, 21, -8, -0.7], ['Plataforma', -7, 7, -21, 21, -8, -0.7], ['Garagem', -84, -60, -34, -8], ['Hotel', -56, -40, -34, -8], ['Café', -33, -16, -34, -10], ['Escritórios', -33, -16, 10, 34], ['Passarela', -28, -24, -10, 10, 3, 9], ['Karaokê', -52, -30, -56, -46], ['Fliperama', -76, -57, -56, -46], ['Academia', -62, -38, 46, 57], ['Mercado', -84, -40, 8, 34], ['Praça Central', -18, 0, -34, 34], ['Rua do Comércio', -99, 0, -62, -34], ['Rua das Barracas', -99, 0, 34, 62], ['Avenida', -99, 0, -8, 8], ['Estação', -118, -84, -62, 62]],
  layouts: {
    altar: { points: [{ x: 0, y: 0.3, z: 0, r: 7.5 }] },
    zones: { points: [{ x: 0, y: 0, z: -42, r: 5.6, name: 'A' }, { x: 0, y: 0.3, z: 0, r: 6, name: 'B' }, { x: 0, y: 0, z: 42, r: 5.6, name: 'C' }] },
    // caminho da equipe 0; o da equipe 1 é o mesmo, girado. stops: índices das paradas
    escort: { path: [[-82, 0], [-36, 0], [-12, 0], [36, 0], [36, 41], [86, 41]], stops: [2, 4] },
    elimination: { center: { x: 0, y: 0.3, z: 0, r: 7.5 } },
    capture: { home: { x: -80, y: 0, z: 0 } },                      // estandarte da equipe 0; o outro é o mesmo, girado
    rounds: { center: { x: 0, y: 0.3, z: 0, r: 7.5 } },
    call: { center: { x: 0, y: 0.3, z: 0, r: 7.5 } },
  },
});
