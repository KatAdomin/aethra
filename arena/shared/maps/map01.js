// Santuário Suspenso: arquipélago no céu. Mosteiro no alto ao norte, vila mais baixa ao sul, jardim no caminho do meio, dois santuários
// de lado e uma gruta por dentro das ilhas. Quem sai da borda cai.
import { box, cyl, node, ramp, rampZ, house, bridge, slab, dig, both, build, four } from './kit.js';

const cave = [
  { x0: -56, x1: -45, z0: 7, z1: 12, y: -5.4, open: 1 }, { x0: -45, x1: -30, z0: 7, z1: 12, y: -5.4 }, { x0: -30, x1: -14, z0: 7, z1: 12, y: -5.4 },      // descida no jardim, passagem entre as ilhas e chegada
  { x0: -26, x1: -14, z0: -12.6, z1: -8.8, y: -5.4, open: 1 },                                                                                                  // saída perto do altar
];
const hall = { x0: -14, x1: 14, z0: -14, z1: 14, y: -5.4 };
/** Ilha: chão com base grossa. */
const isle = (x0, x1, y, z0, z1, holes = []) => slab(x0, x1, Math.min(-8, y - 6), y, z0, z1, holes, 'ground');
const center = [
  isle(-30, 30, 0, -26, 26, both(cave).concat(hall)), both(dig(cave.filter(c => c.x0 !== -45), -8.4, 'cave')), dig([hall], -8.4, 'cave'),
  cyl(0, 0, 9.5, 0, 0.35, 'dais'), cyl(0, 0, 7.8, 0.35, 0.7, 'dais'),
];
/** Casa com telhado de duas águas: em cima dele se pisa na altura da cumeeira. */
const hut = (x0, x1, z0, z1, o) => [house(x0, x1, z0, z1, { mat: 'house', win: 4.2, rail: false, top: 'eaves', ...o }), box(x0, x1, (o.y || 0) + (o.h || 3.6), (o.y || 0) + (o.h || 3.6) + 1.9, z0, z1, 'clip')];
const lantern = (x, z, y = 0) => cyl(x, z, 0.32, y, y + 1.7, 'lantern');
const half = [
  // ilha da base
  isle(-118, -84, 4, -24, 24), box(-118, -116, 4, 11, -14, 14, 'wall'), box(-116, -98, 4, 9.2, -13, -12, 'wall'), box(-116, -98, 4, 9.2, 12, 13, 'wall'),
  box(-99, -98, 4, 9.2, -12, -10.4, 'wall'), box(-99, -98, 4, 9.2, -5.6, -2.4, 'wall'), box(-99, -98, 4, 9.2, 2.4, 5.6, 'wall'), box(-99, -98, 4, 9.2, 10.4, 12, 'wall'),
  box(-91.6, -90.4, 4, 5.4, -2.4, 2.4, 'wall'), lantern(-86, -17.6, 4), lantern(-86, 17.6, 4), lantern(-86, 6.8, 4), lantern(-86, -6.8, 4), box(-97, -94, 4, 5.3, 17, 19.6, 'crate'), box(-97, -94, 4, 5.3, -19.6, -17, 'crate'),
  // descidas: três para o jardim, uma para o mosteiro e outra para a vila
  ramp(-84, -73.4, 0, 4, -16, -9, -1), ramp(-84, -73.4, 0, 4, 9, 16, -1), rampZ(-93, -87, 4, 5, -36.4, -24, -1), rampZ(-93, -87, -2, 4, 24, 38.6, -1),
  // jardim
  isle(-73.6, -38, 0, -26, 26, cave), dig([{ ...cave[0] }], -8.4, 'cave'), dig([{ x0: -45, x1: -38, z0: 7, z1: 12, y: -5.4 }], -8.4, 'cave'),
  box(-38, -30, -6.2, -5.4, 6.4, 12.6, 'cave'), box(-38, -30, -1, -0.4, 6.4, 12.6, 'cave'), box(-38, -30, -5.4, -4.2, 6.4, 7, 'cave'), box(-38, -30, -5.4, -4.2, 12, 12.6, 'cave'),
  ramp(-56, -45, -5.4, 0, 7, 12, -1), box(-56, -45, 0, 1, 6.7, 7, 'fence'), box(-56, -45, 0, 1, 12, 12.3, 'fence'), box(-45.3, -45, 0, 1, 7, 12, 'fence'), ...[-43, -38, -33, -28, -22, -16].map(x => node(x, 9.5, -5.4)),
  cyl(-68, -3.6, 0.4, 0, 6, 'gate'), cyl(-68, 3.6, 0.4, 0, 6, 'gate'), box(-68.45, -67.55, 6, 6.8, -5.4, 5.4, 'gate'),
  hut(-62, -48, -20, -10, { h: 4.2, doors: [['s', -55, 3.4], ['n', -58, 3], ['w', -15, 3], ['e', -15, 3]] }), box(-56.4, -53.6, 0, 1.2, -15.8, -14.4, 'crate'),
  box(-60, -58.6, 0, 2.3, -5, -1, 'wall'), box(-52, -50.6, 0, 1.3, 1, 5, 'wall'), box(-70, -67.4, 0, 1.4, 19, 21.6, 'crate'), cyl(-62, 17, 3.2, 0, 0.5, 'pond'), cyl(-62, 17, 1, 0.5, 2.8, 'rock'), box(-47, -45.8, 0, 2.2, 18, 23, 'wall'), box(-44, -42.6, 0, 1.4, -8, -5, 'crate'), lantern(-40, -5.2), lantern(-40, 5.2), box(-70, -68.8, 0, 2.2, -23, -18, 'wall'),
  // pontes do jardim para o centro
  bridge(-38, -30, 0, -4.2, 4.2, 'x', 'wood', 'fence'), bridge(-38, -30, 0, -21, -17, 'x', 'wood', 'fence'), bridge(-38, -30, 0, 17, 21, 'x', 'wood', 'fence'),
  // jardim <-> mosteiro e vila
  rampZ(-66, -61, 0, 5, -39, -26, -1), rampZ(-66, -61, -2, 0, 26, 38.4, -1),
  // mosteiro: claustro de dois andares, torre do sino e pátio
  isle(-100, -34, 5, -62, -36), house(-84, -62, -61, -45, { y: 5, F: 2, h: 3.8, mat: 'house', doors: [['s', -78, 3.4], ['s', -67, 3.4], ['e', -53, 3.4], ['w', -53, 3.4], ['s', -73, 3.4, 2.8, 1]], stairs: [{ x0: -81, x1: -71.6, z0: -60, z1: -57.2, up: 1 }, { x0: -75, x1: -65.6, z0: -48.9, z1: -46.1, up: -1, f: 1 }], win: 4.6, blind: 'n', floor: 'wood', top: 'eaves' }),
  box(-78, -68, 8.5, 8.8, -45, -42.4, 'wood'), box(-78, -68, 8.8, 9.7, -42.6, -42.4, 'fence'), box(-78, -77.8, 8.8, 9.7, -45, -42.6, 'fence'), box(-68.2, -68, 8.8, 9.7, -45, -42.6, 'fence'), cyl(-77.4, -42.8, 0.25, 5, 8.5, 'gate'), cyl(-68.6, -42.8, 0.25, 5, 8.5, 'gate'), box(-74.6, -71.4, 5, 6.2, -54, -52, 'crate'), box(-68, -66, 8.8, 10, -55, -53, 'crate'),
  ...[[-52, -58], [-52, -52], [-46, -58], [-46, -52]].map(([x, z]) => box(x - 0.5, x + 0.5, 5, 10, z - 0.5, z + 0.5, 'gate')), box(-53, -45, 10, 10.5, -59, -51, 'eaves'), box(-50, -48, 5, 6.2, -56, -54, 'bell'),
  box(-96, -94.6, 5, 7.3, -56, -50, 'wall'), box(-58, -56.8, 5, 6.3, -43, -39, 'wall'), box(-42, -40.8, 5, 7.2, -46, -41, 'wall'), box(-90, -87.4, 5, 6.3, -47, -44.4, 'crate'), lantern(-36.4, -54.4, 5), lantern(-36.4, -45.6, 5), box(-40, -38.8, 5, 6.2, -60, -56, 'wall'),
  // mosteiro e vila <-> santuário do norte
  ramp(-34, -24, 2, 5, -53, -47, -1), ramp(24, 34, -2, 2, -53, -47, -1),
  // santuário do norte (o do sul é o mesmo, girado): área aberta, templo em pé sobre colunas e muretas
  isle(-24, 24, 2, -62, -38), ...[[-7, -60], [7, -60], [-7, -55.5], [7, -55.5]].map(([x, z]) => cyl(x, z, 0.45, 2, 6, 'gate')), box(-9, 9, 6, 6.4, -61.6, -54, 'gallery'), ramp(-20, -9, 2, 6.4, -61, -57.4, 1), box(-9, 9, 6.4, 7.3, -54.3, -54, 'fence'), box(-1.4, 1.4, 2, 4.4, -60, -58.6, 'shrine'),
  box(-14, -12.8, 2, 3.3, -47, -43, 'wall'), box(12.8, 14, 2, 3.3, -47, -43, 'wall'), box(-4, 4, 2, 3.1, -41.6, -40.6, 'wall'), box(16, 18.6, 2, 3.4, -58, -55.4, 'crate'), lantern(-21, -44, 2), lantern(21, -44, 2), lantern(22, -56, 2),
  rampZ(-22, -17, 0, 2, -38, -26, -1), rampZ(16, 21, 0, 2, -38, -26, -1),
  // vila: casas baixas, vielas e um mirante
  isle(-100, -34, -2, 38, 62), hut(-84, -72, 42, 51, { y: -2, doors: [['n', -78, 3], ['e', 48, 3], ['w', 46, 3]] }), house(-66, -54, 47, 58, { y: -2, mat: 'house', doors: [['n', -60, 3], ['w', 53, 3], ['e', 52, 3]], win: 4, top: 'eaves', stairs: [{ x0: -64.4, x1: -55.8, z0: 54.8, z1: 57.2, up: 1 }], rail: [['e', 51, 4]] }),
  hut(-48, -38, 40, 49, { y: -2, doors: [['w', 44, 3], ['e', 46, 3], ['s', -43, 3]] }), box(-84, -72, -2, 1.4, 56, 61, 'gallery'), ramp(-94, -84, -2, 1.4, 56.6, 60.4, 1), box(-84, -72, 1.4, 2.3, 56, 56.3, 'fence'), bridge(-54, -49, 1.6, 49.4, 52.6, 'x', 'wood', 'fence'), box(-49, -42, -2, 1.6, 52.4, 57, 'gallery'), ramp(-42, -34.6, -2, 1.6, 53, 56.4, -1),
  box(-68, -65.4, -2, -0.6, 41, 43.6, 'crate'), box(-90, -88.8, -2, 0.3, 44, 49, 'wall'), box(-52, -50.6, -2, -0.6, 40, 43, 'crate'), box(-61, -59.8, -2, -0.6, 41, 44.6, 'wall'), box(-96, -93.4, -2, -0.7, 52, 54.4, 'crate'), lantern(-70, 53.6, -2), lantern(-36.4, 45.6, -2),
  // ilha central: galerias altas, pilares do altar, muretas
  box(-9, 9, 0, 3.6, -25, -19.4, 'gallery'), ramp(-17, -9, 0, 3.6, -24.4, -20.4, 1), box(-3, 3, 3.6, 4.7, -20.2, -19.4, 'wall'), cyl(-7.8, -20.2, 0.35, 3.6, 7.4, 'gate'), cyl(7.8, -20.2, 0.35, 3.6, 7.4, 'gate'),
  cyl(-6.7, -6.7, 0.75, 0.35, 4.6, 'pillar'), cyl(-6.7, 6.7, 0.75, 0.35, 4.6, 'pillar'), box(-15.2, -14, 0, 2.3, -3.4, 3.4, 'wall'), box(-25.5, -24, 0, 1.3, -1.5, 1.5, 'crate'), box(-17.4, -16.2, 0, 2.2, 13.5, 18, 'wall'), box(-10.6, -8, 0, 1.4, 16, 17.2, 'crate'), box(-24, -22.8, 0, 1.3, 12.8, 17, 'wall'), lantern(-28.4, -6), lantern(-28.4, 6), lantern(-28.4, 15.6), lantern(-28.4, -15.6),
  ramp(-26, -14, -5.4, 0, -12.6, -8.8, -1), box(-26, -14, 0, 1, -12.9, -12.6, 'fence'), box(-26, -14, 0, 1, -8.8, -8.5, 'fence'), box(-14.3, -14, 0, 1, -12.6, -8.8, 'fence'),
  // gruta: colunas de pedra e cristais
  cyl(-7, -6, 1.1, -5.4, -0.6, 'rock'), cyl(-6, 7, 0.9, -5.4, -0.6, 'rock'), box(-1.2, 1.2, -5.4, -4.2, -11.6, -10, 'crate'), cyl(-11.6, -1, 0.7, -5.4, -3.2, 'crystal'), cyl(0, 3, 0.8, -5.4, -3.6, 'crystal'),
];
export default build({
  id: 'map01', size: { x: 119, z: 64 }, center, half, view: { r: 16, h: 7 },
  packs: [{ x: -58, y: 5, z: -48, big: true }, { x: -90, y: -2, z: 56, big: true }, { x: -65, y: 8.8, z: -58, big: false }, { x: -58, y: 0, z: -12.4, big: false }, { x: -21, y: 0, z: 22, big: false }, { x: -10, y: -5.4, z: 3, big: false }, { x: 20, y: 2, z: -48, big: false }, { x: -45.6, y: 1.6, z: 54.8, big: false }],
  pads: [{ x: 0, y: 0, z: -16, r: 1, power: 14.2, vz: -2.6 }, { x: -44, y: 0, z: -23.4, r: 1, power: 18.4, vz: -6.4, vx: 1.2 }],
  spawn: four(-110, 4, [-8.6, -6.4, 6.4, 8.6]), room: { x0: -116, x1: -98.5, z0: -12, z1: 12 }, doors: [-8, 0, 8].map(z => ({ z, y: 4, w: 4.8, h: 4.6 })),
  places: [['Gruta', -56, 14, -14, 14, -8, -0.7], ['Claustro', -84, -62, -62, -45], ['Mosteiro', -100, -34, -63, -36], ['Santuário', -34, 34, -63, -38], ['Vila', -100, -34, 38, 63], ['Pavilhão', -62, -48, -20, -10], ['Jardim', -74, -38, -26, 26], ['Galeria', -17, 9, -26, -19], ['Altar', -30, 0, -26, 26], ['Terraço da base', -118, -74, -26, 26]],
  layouts: {
    altar: { points: [{ x: 0, y: 0.7, z: 0, r: 7.5 }] },
    zones: { points: [{ x: 0, y: 2, z: -48.6, r: 5.4, name: 'A' }, { x: 0, y: 0.7, z: 0, r: 5.6, name: 'B' }, { x: 0, y: 2, z: 48.6, r: 5.4, name: 'C' }] },
    // caminho da equipe 0; o da equipe 1 é o mesmo, girado. stops: índices das paradas
    escort: { path: [[-71, 0], [-38, 0], [-28, 2.8], [-20, 5.6], [-12, 6], [-9, 8.4], [0, 11], [9, 8.4], [12, 6], [19.6, 5], [20.4, -4], [28, -2.8], [38, 0], [71, 0]], stops: [3, 10] },
    elimination: { center: { x: 0, y: 0.7, z: 0, r: 7.5 } },
    capture: { home: { x: -65, y: 0, z: 0 } },                        // estandarte da equipe 0; o outro é o mesmo, girado
    rounds: { center: { x: 0, y: 0.7, z: 0, r: 7.5 } },
    call: { center: { x: 0, y: 0.7, z: 0, r: 7.5 } },
  },
  extra: { isles: [[-101, 0, 34, 48], [-55.8, 0, 35.6, 52], [-67, -49, 66, 26], [0, -50, 48, 24], [-67, 50, 66, 24], [0, 0, 60, 52]] },
});
