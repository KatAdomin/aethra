// Complexo Industrial: usina no centro com duas alturas de passarelas, pátio de contêineres com guindaste ao norte, canal de
// drenagem ao sul, oficina e administração no caminho e uma galeria de serviço que liga os canais por baixo da usina.
import { box, cyl, node, lid, ramp, rampZ, tower, house, bridge, slab, dig, both, build, four } from './kit.js';

const canal = [
  { x0: -84, x1: -26, z0: 42, z1: 49, y: -3.6, open: 1 }, { x0: -26, x1: -18, z0: 42, z1: 49, y: -3.6 },               // canal aberto e a boca da galeria
  { x0: -26, x1: -18, z0: 13, z1: 42, y: -3.6 }, { x0: -26, x1: -21.4, z0: 3, z1: 13, y: -3.6 }, { x0: -21.4, x1: -18, z0: 3, z1: 13, y: -3.6, open: 1 },   // galeria e a escada dentro da usina
];
const cellar = { x0: -26, x1: 26, z0: -3, z1: 3, y: -3.6 }, well = { x0: -5, x1: 5, z0: -3, z1: 3, y: -3.6, open: 1 };
const holes = both(canal).concat(cellar);
const center = [
  slab(-124, 124, -8, 0, -68, 68, holes, 'concrete'), both(dig(canal, -8, 'canal', 'concrete')), box(-26, 26, -8, -3.6, -3, 3, 'canal'), box(-26, -5, -0.6, 0, -3, 3, 'concrete'), box(5, 26, -0.6, 0, -3, 3, 'concrete'), box(-5, 5, -0.25, 0, -3, 3, 'grate'),
  // usina: telhado, passarelas de 4 m dos quatro lados e a ponte de 8 m
  box(-30, 30, 13, 13.5, -25, 25, 'roof'), lid(-30, 30, 13.5, -25, 25),
  box(-29.4, 29.4, 3.8, 4, -24.4, -20.4, 'grate'), box(-29.4, 29.4, 3.8, 4, 20.4, 24.4, 'grate'), box(-2, 2, 7.8, 8, -20.4, 20.4, 'grate'),
];
const half = [
  // base: portaria
  box(-100, -99, 0, 5.4, -12, -10.4, 'sheet'), box(-100, -99, 0, 5.4, -5.6, -2.4, 'sheet'), box(-100, -99, 0, 5.4, 2.4, 5.6, 'sheet'), box(-100, -99, 0, 5.4, 10.4, 12, 'sheet'), box(-118, -98.4, 5.4, 5.8, -12, 12, 'awning'),
  tower(-124, -99, 10, -68, -12, 'shed'), tower(-124, -99, 8.5, 12, 68, 'shed'), tower(-124, -116, 12, -12, 12, 'shed'), tower(-99, 0, 8, -68, -60, 'fence'), tower(-99, 0, 8, 58, 68, 'fence'),
  // usina: paredes com portões, portas laterais e saídas altas
  box(-30, -29.4, 0, 13, -25, -10.6, 'sheet'), box(-30, -29.4, 6, 13, -10.6, -2, 'sheet'), box(-30, -29.4, 0, 13, -2, 2, 'sheet'), box(-30, -29.4, 6, 13, 2, 10.6, 'sheet'), box(-30, -29.4, 0, 13, 10.6, 13.6, 'sheet'), box(-30, -29.4, 0, 4, 13.6, 17.2, 'sheet'), box(-30, -29.4, 7, 13, 13.6, 17.2, 'sheet'), box(-30, -29.4, 0, 13, 17.2, 25, 'sheet'),
  box(-29.4, -20, 0, 13, -25, -24.4, 'sheet'), box(-20, -14, 3.6, 13, -25, -24.4, 'sheet'), box(-14, 14, 0, 4, -25, -24.4, 'sheet'), box(-14, -3, 4, 13, -25, -24.4, 'sheet'), box(-3, 3, 7, 13, -25, -24.4, 'sheet'), box(3, 29.4, 4, 13, -25, -24.4, 'sheet'), box(14, 29.4, 0, 4, -25, -24.4, 'sheet'),
  // subidas de dentro: para 4 m e para 8 m; escritório do supervisor pendurado no canto
  ramp(-27, -17, 0, 4, 17.8, 20.4, -1, 'grateRamp'), box(-29.4, -27, 3.8, 4, 13, 20.4, 'grate'), ramp(-13, -2, 4, 8, -23, -20.4, 1, 'grateRamp'), box(-2, 2, 7.8, 8, -24.4, -20.4, 'grate'),
  ramp(-17, -7, 0, 4, -20.4, -17.8, -1, 'grateRamp'),
  // máquinas do salão, esteira e o poço por onde se vê a galeria
  box(-16, -11, 0, 1.4, -12, -9.6, 'machine'), box(-15, -10.6, 0, 2.7, 9, 12, 'press'), box(-24, -22.8, 0, 1.15, -3, 3, 'jersey'), box(-9, -7.6, 0, 2.4, -7.4, -3.2, 'machine'), box(-9, -7.8, 0, 1.2, 4, 7, 'crate'), cyl(-22, -14, 1.7, 0, 7, 'boiler'), cyl(-25.4, 11, 1.2, 0, 6, 'boiler'), box(-5.3, -5, 0, 0.9, -3, 3, 'rail'),
  rampZ(-21.4, -18, -3.6, 0, 4.6, 13, 1, 'steps'), box(-21.6, -21.4, 0, 0.9, 3, 13, 'rail'), box(-18, -17.8, 0, 0.9, 3, 13, 'rail'), box(-21.4, -18, 0, 0.9, 2.8, 3, 'rail'),
  // oficina (norte do caminho): dois andares, ponte para o outro lado e escada externa
  house(-78, -56, -32, -12, { F: 2, h: 4, mat: 'sheetHouse', doors: [['s', -72, 4, 3.2], ['s', -61, 3], ['n', -67, 4, 3.2], ['e', -22, 3], ['w', -26, 3], ['s', -66, 3, 2.7, 1], ['e', -28, 3, 2.7, 1]], stairs: [{ x0: -75.6, x1: -65.6, z0: -30.6, z1: -28, up: 1 }, { x0: -75.6, x1: -65.6, z0: -20, z1: -17.4, up: -1, f: 1 }], win: 5.4 }), box(-70, -65, 0, 1.3, -24.5, -22, 'machine'), box(-61.4, -59, 4, 5.2, -20, -17.4, 'crate'),
  // administração (sul): dois andares
  house(-78, -54, 12, 32, { F: 2, h: 4, mat: 'office', doors: [['n', -73, 3], ['n', -59, 3], ['s', -66, 4], ['e', 24, 3], ['w', 20, 3], ['n', -66, 3, 2.7, 1], ['e', 15.6, 3, 2.7, 1]], stairs: [{ x0: -75.6, x1: -65.6, z0: 27.6, z1: 30.4, up: 1 }, { x0: -75, x1: -65, z0: 19, z1: 21.6, up: -1, f: 1 }], win: 4.6, rail: [['e', 24, 3]] }), box(-64, -59, 0, 1.2, 20, 21.4, 'counter'), box(-61, -57.6, 4, 5.1, 25, 26.4, 'counter'),
  bridge(-67.6, -64.4, 4, -12, 12, 'z', 'grate'), ...[-10, -5, 0, 5, 10].map(z => node(-66, z, 4)), bridge(-54, -30, 4, 14, 17, 'x', 'grate'), ...[-52, -48, -44, -40, -36, -32, -28.4].map(x => node(x, 15.5, 4)), ...[-48, -38].flatMap(x => [14.3, 16.7].map(z => box(x - 0.2, x + 0.2, 0, 3.7, z - 0.2, z + 0.2, 'beam'))),
  // pátio da frente
  cyl(-42, -4, 3.6, 0, 10, 'tank'), lid(-45.6, -38.4, 10, -7.6, -0.4), box(-92, -91, 0, 1.15, -3, 3, 'jersey'), box(-52, -51, 0, 1.15, 2.6, 6.4, 'jersey'), box(-49, -47, 0, 1.3, -9.6, -7.6, 'crate'), box(-36, -34.8, 0, 1.15, 7, 10.6, 'jersey'), box(-86, -84, 0, 1.3, 14, 16, 'crate'), box(-90, -83.9, 0, 2.6, -24, -21.5, 'container'), box(-50, -43.9, 0, 2.6, -21, -18.5, 'container2'), box(-44, -37.9, 0, 2.6, 22, 24.5, 'container'), box(-49, -46.8, 0, 1.3, 27, 29.2, 'crate'), box(-85, -82.6, 0, 1.15, -6, -5, 'jersey'),
  // linha de trem entre a oficina e os contêineres
  box(-58, -46, 0, 3.2, -38.6, -36, 'wagon'), box(-42, -30, 0, 3.2, -38.6, -36, 'wagon'), box(-90, -78, 0, 3.2, -38.6, -36, 'wagon'), box(-20, -14, 0, 1.1, -38.8, -35.4, 'dock'), box(-14, -13, 0, 0.5, -38.8, -35.4, 'dock'),
  // pátio de contêineres: labirinto, pilhas e a passarela do guindaste
  box(-92, -85.9, 0, 2.6, -52, -49.5, 'container'), box(-92, -85.9, 2.6, 5.2, -52, -49.5, 'container2'), box(-82, -75.9, 0, 2.6, -47, -44.5, 'container2'), box(-82, -75.9, 0, 2.6, -57.6, -55.1, 'container'), box(-72, -65.9, 0, 2.6, -52.6, -50.1, 'container'), box(-72, -65.9, 2.6, 5.2, -52.6, -50.1, 'container2'), box(-62, -55.9, 0, 2.6, -47.4, -44.9, 'container'), box(-62, -55.9, 0, 2.6, -58, -55.5, 'container2'), box(-52, -45.9, 0, 2.6, -52, -49.5, 'container2'), box(-41, -38.5, 0, 2.6, -58, -51.9, 'container'), box(-41, -38.5, 0, 2.6, -47.6, -43, 'container2'), box(-33, -26.9, 0, 2.6, -50.4, -47.9, 'container'), box(-33, -26.9, 2.6, 5.2, -50.4, -47.9, 'container2'), box(-24, -17.9, 0, 2.6, -57, -54.5, 'container'), box(-13, -11.7, 0, 1.3, -47, -43.4, 'jersey'), box(-9, -7, 0, 1.3, -54, -52, 'crate'), box(-22, -20.4, 0, 1.3, -45, -42, 'crate'),
  ramp(-68, -57, 0, 5.2, -43.4, -40.8, 1, 'grateRamp'), box(-57, -20, 5, 5.2, -43.4, -40.8, 'grate'), ramp(-20, -9, 0, 5.2, -43.4, -40.8, -1, 'grateRamp'), ...[-56.6, -47, -37, -28, -20.4].flatMap(x => [-43.2, -41].map(z => box(x - 0.2, x + 0.2, 0, 5, z - 0.2, z + 0.2, 'beam'))), ...[-54, -49, -44, -39, -34, -29, -24].map(x => node(x, -42.1, 5.2)),
  // canal: descidas, pontes e obstáculos
  ramp(-84, -74, -3.6, 0, 42, 45.4, -1, 'steps'), ramp(-38, -28, -3.6, 0, 45.8, 49, 1, 'steps'), bridge(-64, -60, 0.1, 41.6, 49.4, 'z', 'grate'), bridge(-46, -42, 0.1, 41.6, 49.4, 'z', 'grate'), box(-56, -53.6, -3.6, -2.4, 43.6, 45.4, 'crate'), box(-70, -68.6, -3.6, -2.2, 46, 48.4, 'pipe'), box(-50, -47.6, -3.6, -2.4, 42.4, 44.4, 'crate'), ...[-66, -58, -50, -42].map(x => node(x, 47, -3.6)), ...[6, 12, 18, 24, 30, 36].map(z => node(-23.6, z, -3.6)), node(-30, 43.8, -3.6), node(-36, 43.8, -3.6), box(-20.2, -18, -3.6, -1.6, 24, 26.4, 'machine'),
  // margens do canal: tanques, casa de bombas e mureta
  cyl(-88, 54, 3, 0, 9, 'tank'), lid(-91, -85, 9, 51, 57), cyl(-78, 54, 3, 0, 9, 'tank'), lid(-81, -75, 9, 51, 57), house(-58, -46, 50.6, 58, { h: 3.8, mat: 'sheetHouse', doors: [['n', -52, 3], ['w', 54, 3], ['e', 54, 3]], win: 4, blind: 's', roof: true, rail: false }), box(-40, -34, 0, 2.6, 53, 55.5, 'container'), box(-70, -67.4, 0, 1.3, 53, 55.6, 'crate'), box(-24, -20, 0, 1.15, 50.6, 51.6, 'jersey'), box(-14, -12.8, 0, 1.3, 42, 45.6, 'jersey'), box(-10, -7.4, 0, 1.3, 50, 52.6, 'crate'),
  box(-86, -79.9, 0, 2.6, 34, 36.5, 'container'), box(-60, -57.6, 0, 1.3, 35.6, 38, 'crate'), box(-50, -43.9, 0, 2.6, 34.6, 37.1, 'container2'), box(-34, -32.8, 0, 1.15, 30, 34, 'jersey'), box(-16, -9.9, 0, 2.6, 33, 35.5, 'container'),
];
export default build({
  id: 'map03', size: { x: 118, z: 62 }, center, half, view: { r: 13, h: 7 },
  packs: [{ x: -78.8, y: 0, z: -53.6, big: true }, { x: -52, y: 0, z: 52.4, big: true }, { x: -22, y: -3.6, z: 33, big: false }, { x: -59.6, y: 4, z: -25, big: false }, { x: -58, y: 4, z: 28.6, big: false }, { x: -26, y: 0, z: -20, big: false }, { x: -45, y: 5.2, z: -42.1, big: false }, { x: -38, y: 0, z: 19.6, big: false }],
  pads: [{ x: -26.6, y: 0, z: -16, r: 1, power: 14.8, vz: -4.4 }, { x: -33.6, y: 0, z: -53, r: 1, power: 16.6, vz: 3.6, vx: 2 }],
  spawn: four(-110, 0, [-8.4, -6.2, 6.2, 8.4]), room: { x0: -116, x1: -99.6, z0: -12, z1: 12 }, doors: [-8, 0, 8].map(z => ({ z, y: 0, w: 4.8, h: 4.6 })),
  places: [['Galeria de Serviço', -26, 26, -42, 42, -8, -0.7], ['Canal', -84, -18, 42, 49, -8, -0.7], ['Oficina', -78, -56, -32, -12], ['Administração', -78, -54, 12, 32], ['Casa de Bombas', -58, -46, 50, 58], ['Usina', -30, 0, -25, 25], ['Guindaste', -57, -20, -44, -40, 4, 9], ['Pátio de Contêineres', -99, 0, -62, -34], ['Margem do Canal', -99, 0, 34, 62], ['Pátio da Usina', -99, -30, -34, 34], ['Portaria', -118, -99, -62, 62]],
  layouts: {
    altar: { points: [{ x: 0, y: 0, z: 0, r: 7.5 }] },
    zones: { points: [{ x: 0, y: 0, z: -46, r: 5.6, name: 'A' }, { x: 0, y: 0, z: 0, r: 6, name: 'B' }, { x: 0, y: 0, z: 46, r: 5.6, name: 'C' }] },
    escort: { path: [[-82, 0], [-54, 0], [-46, 4.4], [-37, 0], [-31, -6], [-26, -6], [-12, 0], [0, 0], [12, 0], [26, 6], [31, 6], [37, 0], [46, -4.4], [54, 0], [82, 0]], stops: [5, 10] },
    elimination: { center: { x: 0, y: 0, z: 0, r: 7.5 } },
    capture: { home: { x: -80, y: 0, z: 0 } },                      // estandarte da equipe 0; o outro é o mesmo, girado
    rounds: { center: { x: 0, y: 0, z: 0, r: 7.5 } },
    call: { center: { x: 0, y: 0, z: 0, r: 7.5 } },
  },
});
