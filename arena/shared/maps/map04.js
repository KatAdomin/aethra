// Centro de Treinamento: arena central com arquibancadas, ginásio com mezanino, casa de simulação sem teto, pista de obstáculos,
// piscina rebaixada, vestiários e um corredor técnico por baixo da arena.
import { box, cyl, node, lid, ramp, rampZ, tower, house, bridge, slab, dig, both, build, four } from './kit.js';

const under = [
  { x0: -58, x1: -47, z0: -5.6, z1: -1.4, y: -4.6, open: 1 }, { x0: -47, x1: -20, z0: -5.6, z1: -1.4, y: -4.6 },          // descida na alameda e corredor
  { x0: -24, x1: -20, z0: -1.4, z1: 20, y: -4.6 }, { x0: -20, x1: -9, z0: 16, z1: 20, y: -4.6, open: 1 },                    // corredor de lado e saída dentro da arena
];
const store = { x0: -20, x1: 20, z0: -6, z1: 6, y: -4.6 }, pool = { x0: -78, x1: -54, z0: 46, z1: 57, y: -1.6, open: 1 };
const mezz = z => [box(-10, 10, 2.7, 3, z - 3, z + 3, 'deck'), ...[-9.4, -3.2, 3.2, 9.4].map(x => box(x - 0.25, x + 0.25, 0, 2.7, z - 0.25, z + 0.25, 'post'))];
const center = [
  slab(-124, 124, -8, 0, -68, 68, both([...under, pool]).concat(store), 'court'), both(dig(under, -8, 'under', 'court')), dig([store], -8, 'under', 'court'), both(dig([pool], -8, 'tile')),
  cyl(0, 0, 3.4, 0, 0.45, 'podium'), ...mezz(-22), ...mezz(22),
];
const half = [
  // vestiário: base da equipe
  box(-100, -99.4, 0, 4.8, -12, -10.4, 'lodge'), box(-100, -99.4, 0, 4.8, -5.6, -2.4, 'lodge'), box(-100, -99.4, 0, 4.8, 2.4, 5.6, 'lodge'), box(-100, -99.4, 0, 4.8, 10.4, 12, 'lodge'), box(-118, -98.6, 4.8, 5.2, -12, 12, 'awning'),
  tower(-124, -99.4, 7, -68, -12, 'lodge'), tower(-124, -99.4, 7, 12, 68, 'lodge'), tower(-124, -116, 8, -12, 12, 'lodge'), [box(-99.4, 0, 0, 4, -68, -61, 'rim'), lid(-99.4, 0, 4, -68, -61)], [box(-99.4, 0, 0, 4, 61, 68, 'rim'), lid(-99.4, 0, 4, 61, 68)],
  // arena central: muro oeste com o portão grande e duas portas; arquibancada no norte e no sul, com passagem embaixo
  box(-34.6, -34, 0, 4, -34, -21, 'lodge'), box(-34.6, -34, 0, 4, -17, -6, 'lodge'), box(-34.6, -34, 0, 4, 6, 17, 'lodge'), box(-34.6, -34, 0, 4, 21, 34, 'lodge'),
  box(-34, -12, 0, 3, -34, -28, 'stand'), box(-6, 0, 0, 3, -34, -28, 'stand'), box(-12, -6, 2.7, 3, -34, -28, 'stand'), box(0, 6, 0, 3, -34, -28, 'stand'), box(6, 12, 2.7, 3, -34, -28, 'stand'), box(12, 34, 0, 3, -34, -28, 'stand'),
  box(-34, -2, 3, 4, -34, -33.7, 'guard'), box(2, 34, 3, 4, -34, -33.7, 'guard'), rampZ(-2, 2, 0, 3, -43, -34, 1, 'stairs'), ramp(-33, -24, 0, 3, -28, -24.6, -1), box(-34, -33, 0, 3, -28, -24.6, 'stand'), bridge(-8.6, -5.6, 3, -28, -25, 'z', 'deck', 'guard'), box(-20, -14, 3, 4.1, -30.6, -29.6, 'blockA'), box(14, 20, 3, 4.1, -30.6, -29.6, 'blockB'),
  // rampas dos mezaninos e obstáculos em volta do pódio
  ramp(10, 18.8, 0, 3, -23.6, -20.4, -1), box(-18.4, -17.5, 0, 2.5, -6.4, -2.6, 'panel'), box(-18.4, -17.5, 0, 2.5, 3, 7.4, 'panel'), box(-12.4, -10, 0, 1.2, -8.8, -6.4, 'blockB'), box(-10.6, -8.2, 0, 1.2, 7, 9.4, 'blockA'),
  cyl(-13.6, -12.4, 0.7, 0, 4.2, 'bollard'), cyl(-14.4, 12.6, 0.7, 0, 4.2, 'bollard'), box(-27.4, -26.4, 0, 1.25, -3.4, 3.4, 'hurdle'), box(-24.6, -23.6, 0, 1.25, -12, -8.6, 'hurdle'), box(-28, -25.6, 0, 1.2, 10, 12.4, 'blockA'), box(-3.4, 3.4, 0, 1.2, -13.4, -12.6, 'hurdle'), box(-30, -28, 0, 2.4, -20, -14, 'tower'),
  // corredor técnico
  ramp(-58, -47, -4.6, 0, -5.6, -1.4, -1, 'steps'), box(-58, -47, 0, 1, -5.9, -5.6, 'guard'), box(-58, -47, 0, 1, -1.4, -1.1, 'guard'), box(-47.3, -47, 0, 1, -5.6, -1.4, 'guard'), ramp(-20, -9, -4.6, 0, 16, 20, 1, 'steps'), box(-20, -9, 0, 1, 15.7, 16, 'guard'), box(-20, -19.7, 0, 1, 16, 20, 'guard'),
  ...[-44, -38, -32, -26, -21].map(x => node(x, -3.5, -4.6)), ...[2, 7, 12, 18].map(z => node(-22, z, -4.6)), box(-12, -9.6, -4.6, -2.6, -6, -3, 'shelf'), box(-14, -11, -4.6, -3.4, 2, 4, 'blockA'), cyl(-6, 0, 0.5, -4.6, -0.6, 'post2'),
  // ginásio: quadra coberta com mezanino em L, parede de escalada e blocos
  house(-86, -48, -42, -12, { h: 8, mat: 'gym', doors: [['s', -78, 5, 3.6], ['s', -58, 5, 3.6], ['n', -67, 5, 3.6], ['w', -27, 4, 3.4], ['e', -27, 5, 3.6]], win: 0, rail: false, top: 'gymroof' }), lid(-86, -48, 8, -42, -12),
  slab(-85.5, -48.5, 3.7, 4, -41.5, -36, [{ x0: -69.6, x1: -64.4, z0: -42, z1: -40 }], 'deck'), box(-85.5, -80, 3.7, 4, -36, -23.4, 'deck'), rampZ(-83.6, -80, 0, 4, -23.4, -15, -1), ramp(-60, -50, 0, 4, -36, -33.2, 1), box(-50, -48.5, 3.7, 4, -36, -33.2, 'deck'), box(-79.9, -60, 4, 4.9, -36.2, -36, 'guard'), box(-80.2, -80, 4, 4.9, -36, -26, 'guard'), ...[-79.6, -70, -60.4].map(x => box(x - 0.25, x + 0.25, 0, 3.7, -36.6, -36.1, 'post')), box(-80.6, -80.1, 0, 3.7, -27, -26.5, 'post'),
  box(-73, -69.6, 0, 1.15, -30, -26.6, 'blockA'), box(-72, -69.6, 1.15, 2.3, -30, -26.6, 'blockB'), box(-64, -60.6, 0, 1.15, -22, -18.6, 'blockC'), box(-56, -54, 0, 2.4, -30, -24, 'panel'), box(-76, -72, 0, 1.2, -19, -18, 'hurdle'), box(-78, -74.6, 4, 5.1, -40, -38.6, 'blockA'), box(-60, -56.6, 4, 5.1, -40, -38.6, 'blockB'),
  // casa de simulação: salas sem teto e passarela de observação por cima
  ...[wallS(-86, -50, 12), wallS(-86, -50, 36)], ...[box(-86, -85.6, 0, 3.2, 12, 20, 'sim'), box(-86, -85.6, 0, 3.2, 24, 36.4, 'sim'), box(-50.4, -50, 0, 3.2, 12, 27, 'sim'), box(-50.4, -50, 0, 3.2, 31, 36.4, 'sim')],
  box(-74, -73.6, 0, 3.2, 12.4, 18, 'sim'), box(-74, -73.6, 0, 3.2, 21.4, 28, 'sim'), box(-74, -73.6, 0, 3.2, 31.4, 36, 'sim'), box(-62, -61.6, 0, 3.2, 12.4, 15, 'sim'), box(-62, -61.6, 0, 3.2, 18.4, 26, 'sim'), box(-62, -61.6, 0, 3.2, 29.4, 36, 'sim'), box(-85.6, -80.4, 0, 3.2, 26, 26.4, 'sim'), box(-77, -74, 0, 3.2, 26, 26.4, 'sim'), box(-73.6, -70, 0, 3.2, 23, 23.4, 'sim'), box(-66.6, -62, 0, 3.2, 23, 23.4, 'sim'), box(-61.6, -58, 0, 3.2, 25, 25.4, 'sim'), box(-54.6, -50.4, 0, 3.2, 25, 25.4, 'sim'),
  bridge(-86, -46.6, 3.5, 22.6, 25.8, 'x', 'deck', 'guard'), ramp(-96, -86, 0, 3.5, 22.6, 25.8, 1), ramp(-46.6, -37, 0, 3.5, 22.6, 25.8, -1), ...[-84, -79, -74, -69, -64, -59, -54, -49].map(x => node(x, 24.2, 3.5)), box(-82, -80, 0, 1.2, 16, 18, 'crate'), box(-69, -67, 0, 1.2, 29, 31, 'crate'), box(-58, -56, 0, 1.2, 18, 20, 'crate'), box(-66, -65, 0, 2, 15, 18, 'dummy'), box(-80, -79, 0, 2, 31, 33, 'dummy'), box(-55, -54, 0, 2, 31, 33, 'dummy'),
  // pista de obstáculos: muros baixos, torre de escalada, viga e degraus
  box(-90, -89, 0, 1.25, -56, -48, 'hurdle'), box(-84, -83, 0, 1.25, -54, -46, 'hurdle'), box(-78, -72, 0, 3.4, -58, -52, 'tower'), ramp(-72, -63, 0, 3.4, -56.6, -53.4, -1), box(-90, -78, 3.1, 3.4, -55.6, -54.4, 'beam2'), box(-91, -90, 0, 3.4, -57, -53, 'tower'), box(-60, -57, 0, 1.1, -52, -47, 'blockA'), box(-57, -54, 0, 2.2, -52, -47, 'blockB'), box(-54, -51, 0, 1.1, -52, -47, 'blockC'), box(-44, -43, 0, 2.5, -58, -54, 'panel'), box(-44, -43, 0, 2.5, -50, -46, 'panel'), box(-36, -35, 0, 1.25, -54, -48, 'hurdle'), box(-28, -22, 0, 3, -58, -52, 'tower'), ramp(-22, -14, 0, 3, -56.6, -53.4, -1), box(-28, -27.6, 3, 3.9, -58, -52, 'guard'), box(-30, -27, 0, 1.2, -42, -39.6, 'blockA'), cyl(-14, -40, 0.7, 0, 4.2, 'bollard'), box(-10, -8, 0, 1.2, -51, -47, 'blockB'), box(-68, -63, 0, 1.25, -46.6, -45.6, 'hurdle'),
  // piscina, trampolim e vestiários
  ramp(-78, -74, -1.6, 0, 46, 57, -1, 'poolramp'), ramp(-58, -54, -1.6, 0, 46, 57, 1, 'poolramp'), box(-68, -64, 0, 3.2, 57, 61, 'tower'), ramp(-78, -68, 0, 3.2, 57.8, 60.4, 1), box(-67, -65, 2.9, 3.2, 53, 57, 'deck'), box(-66.6, -65.4, -1.6, -0.6, 48, 50.4, 'float'),
  house(-48, -26, 42, 54, { h: 3.8, mat: 'lodgeHouse', doors: [['w', 48, 3.4], ['n', -42, 3], ['n', -31, 3], ['e', 48, 3.4], ['s', -37, 3]], win: 4.4, rail: [['w', 48, 3], ['e', 47, 3]], stairs: [{ x0: -45.6, x1: -36.6, z0: 50.4, z1: 53, up: 1 }] }), box(-37.4, -36.6, 0, 2.2, 42.5, 46.4, 'shelf'), box(-32, -30, 0, 1.2, 49, 51, 'blockC'),
  box(-92, -90.8, 0, 1.25, 44, 50, 'hurdle'), box(-84, -82, 0, 1.2, 40, 42, 'blockA'), box(-54, -50, 0, 1.25, 41, 42, 'hurdle'), box(-20, -19, 0, 2.5, 46, 50, 'panel'), box(-16, -13.6, 0, 1.2, 54, 56.4, 'blockA'), box(-12, -11, 0, 1.25, 38, 42, 'hurdle'), cyl(-22, 40, 0.7, 0, 4.2, 'bollard'),
  // alameda
  box(-92, -91, 0, 1.25, -3, 3, 'hurdle'), box(-76, -73.6, 0, 1.2, 3, 5.4, 'blockB'), box(-68, -67, 0, 2.5, -7, -3, 'panel'), box(-62, -58.6, 0, 1.2, 5, 7.4, 'blockA'), box(-42, -41, 0, 1.25, 1.8, 6, 'hurdle'), box(-42, -39.6, 0, 1.2, -20, -17.6, 'blockC'), box(-42, -41, 0, 2.5, 12, 16, 'panel'), cyl(-84, -7, 0.7, 0, 4.2, 'bollard'), cyl(-84, 7, 0.7, 0, 4.2, 'bollard'), cyl(-45, -9, 0.7, 0, 4.2, 'bollard'), cyl(-45, 9, 0.7, 0, 4.2, 'bollard'), box(-94, -92, 0, 1.2, -30, -28, 'blockA'), box(-94, -92, 0, 2.5, 30, 34, 'panel'),
];
function wallS(x0, x1, z) { return z < 20 ? [box(x0, -82, 0, 3.2, z, z + 0.4, 'sim'), box(-78.4, -70, 0, 3.2, z, z + 0.4, 'sim'), box(-66.4, -58, 0, 3.2, z, z + 0.4, 'sim'), box(-54.4, x1, 0, 3.2, z, z + 0.4, 'sim')] : [box(x0, -80, 0, 3.2, z, z + 0.4, 'sim'), box(-76.4, -69, 0, 3.2, z, z + 0.4, 'sim'), box(-65.4, -57, 0, 3.2, z, z + 0.4, 'sim'), box(-53.4, x1, 0, 3.2, z, z + 0.4, 'sim')]; }
export default build({
  id: 'map04', size: { x: 118, z: 62 }, center, half, view: { r: 14, h: 6.5 },
  packs: [{ x: -67, y: 0, z: -39, big: true }, { x: -66, y: -1.6, z: 54, big: true }, { x: -82, y: 4, z: -30, big: false }, { x: -68, y: 0, z: 20, big: false }, { x: -9, y: 0, z: -31, big: false }, { x: -5, y: -4.6, z: 4, big: false }, { x: -42, y: 0, z: 46, big: false }, { x: -75, y: 3.4, z: -57, big: false }],
  pads: [{ x: -31, y: 0, z: 14.4, r: 1, power: 13.4, vz: 4 }, { x: -3.4, y: 0, z: 16.4, r: 1, power: 13.2, vz: 2.2 }, { x: -46, y: 0, z: -44.6, r: 1, power: 17, vx: 4 }],
  spawn: four(-110, 0, [-8.4, -6.2, 6.2, 8.4]), room: { x0: -116, x1: -99.7, z0: -12, z1: 12 }, doors: [-8, 0, 8].map(z => ({ z, y: 0, w: 4.8, h: 4.6 })),
  places: [['Corredor Técnico', -58, 20, -6, 20, -8, -0.7], ['Ginásio', -86, -48, -42, -12], ['Casa de Simulação', -86, -50, 12, 36.4], ['Piscina', -80, -52, 44, 61], ['Vestiários', -48, -26, 42, 54], ['Arquibancada', -34, 34, -34, -28, 2.5, 9], ['Arena Central', -34, 0, -28, 28], ['Pista de Obstáculos', -99, 0, -62, -34], ['Praça das Águas', -99, 0, 34, 62], ['Alameda', -99, -34, -12, 12], ['Pátio', -99, -34, -34, 34], ['Base', -118, -99, -62, 62]],
  layouts: {
    altar: { points: [{ x: 0, y: 0.45, z: 0, r: 7.5 }] },
    zones: { points: [{ x: 0, y: 0, z: -48, r: 5.6, name: 'A' }, { x: 0, y: 0.45, z: 0, r: 6, name: 'B' }, { x: 0, y: 0, z: 48, r: 5.6, name: 'C' }] },
    escort: { path: [[-82, 0], [-64, 0.8], [-44, 0], [-36, 0], [-30, 4.8], [-22, 5], [-20, 0], [-14, 0], [0, 0], [14, 0], [20, 0], [22, -5], [30, -4.8], [36, 0], [44, 0], [64, -0.8], [82, 0]], stops: [5, 12] },
    elimination: { center: { x: 0, y: 0.45, z: 0, r: 7.5 } },
    capture: { home: { x: -80, y: 0, z: 0 } },                      // estandarte da equipe 0; o outro é o mesmo, girado
    rounds: { center: { x: 0, y: 0.45, z: 0, r: 7.5 } },
    call: { center: { x: 0, y: 0.45, z: 0, r: 7.5 } },
    training: {
      spawn: { x: -14.4, y: 0, z: 0, yaw: Math.PI / 2 },
      targets: [{ x: -1, y: 0.45, z: 0, hero: 'character02', name: 'Alvo perto', shoots: true }, { x: 6.4, y: 0, z: -4.4, hero: 'character04', name: 'Alvo médio', phase: 1.4, shoots: true }, { x: 6.4, y: 0, z: 4.4, hero: 'character07', name: 'Alvo médio', phase: 3 }, { x: 14, y: 0, z: 0, hero: 'character08', name: 'Alvo longe', phase: 4.6 }],
    },
  },
});
