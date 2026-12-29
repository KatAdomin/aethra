// Centro de Treinamento: arena ampla cercada, com pódio no centro, dois mezaninos, torres e blocos de obstáculo.
import { box, cyl, lid, ramp, build, four } from './kit.js';

const mezz = z => [box(-10, 10, 2.7, 3, z - 4.2, z + 4.2, 'deck'), ...[-9.4, -3.2, 3.2, 9.4].map(x => box(x - 0.25, x + 0.25, 0, 2.7, z - 0.25, z + 0.25, 'post'))];
const center = [box(-58, 58, -2, 0, -32, 32, 'court'), cyl(0, 0, 3.4, 0, 0.45, 'podium'), ...mezz(-20.8), ...mezz(20.8)];
const half = [
  // vestiário: base da equipe
  box(-40.6, -40, 0, 4.6, -10, -7.6, 'lodge'), box(-40.6, -40, 0, 4.6, -2.4, 2.4, 'lodge'), box(-40.6, -40, 0, 4.6, 7.6, 10, 'lodge'),
  box(-58, -40, 0, 6, -32, -10, 'lodge'), box(-58, -40, 0, 6, 10, 32, 'lodge'), box(-58, -55, 0, 6, -10, 10, 'lodge'),
  // borda da arena; a parte de cima só segura quem salta
  box(-40, 0, 0, 3, -32, -26, 'rim'), box(-40, 0, 0, 3, 26, 32, 'rim'), lid(-40, 0, 3, -32, -26.4), lid(-40, 0, 3, 26.4, 32), lid(-58, -40, 5.15, -32, 32),
  // rampas dos mezaninos
  ramp(-18.8, -10, 0, 3, -24.4, -21.2, 1), ramp(10, 18.8, 0, 3, -24.4, -21.2, -1),
  // torre com rampa e pilha de blocos
  box(-30, -24, 0, 2.4, -19, -13, 'tower'), ramp(-24, -17, 0, 2.4, -16, -13, -1), box(-30, -29.4, 2.4, 3.3, -19, -13, 'guard'),
  box(-30, -22.6, 0, 1.15, 12.6, 19, 'blockA'), box(-30, -26.2, 1.15, 2.3, 12.6, 19, 'blockB'), box(-30, -28, 2.3, 3.45, 15.6, 19, 'blockC'),
  // obstáculos em volta da área central
  box(-18.4, -17.5, 0, 2.5, -6.4, -2.6, 'panel'), box(-18.4, -17.5, 0, 2.5, 3, 7.4, 'panel'), box(-12.4, -10, 0, 1.2, -8.8, -6.4, 'blockB'), box(-10.6, -8.2, 0, 1.2, 7, 9.4, 'blockA'),
  cyl(-13.6, -12.4, 0.7, 0, 4.2, 'bollard'), cyl(-14.4, 12.6, 0.7, 0, 4.2, 'bollard'), box(-33, -32, 0, 1.25, -4, 4, 'hurdle'), box(-24.6, -23.6, 0, 1.25, -8.4, -5, 'hurdle'), box(-24.6, -23.6, 0, 1.25, 2.4, 5.8, 'hurdle'), box(-3.4, 3.4, 0, 1.2, -12.8, -12, 'hurdle'),
];
const nodes = [
  [-50, 0], [-45, -5], [-45, 5], [-40.3, -5], [-40.3, 5], [-36.5, -5.4], [-36.5, 5.4], [-28.5, 0], [-28.5, -9.4], [-28.5, 9.4], [-36, -15], [-36, -22.5], [-36, 15], [-36, 22.5], [-29, -22.6], [-29, 22.6], [-20.8, 0], [-21, -9.4], [-21, 9.4], [-15.8, -9.6], [-15.6, 9.4],
  [-16, -14.5], [-25.6, -14.5], [-27, -17], [-20.2, -18.6], [-20.4, -22.8], [-9, -22.8], [-6, -18.4], [0, -21], [-13.6, -18.6], [-6.4, -21, 0], [-6.4, -15], [0, -21, 0], [0, -14.4], [-6.4, -10], [-13.8, 0], [-8, -3.5], [-6.6, 4], [-5.6, 11.6], [-12.4, 15.6], [-20.4, 16], [-20.4, 22.8], [0, -9.6],
];
export default build({
  id: 'map04', center, half, nodes, mid: [[0, 0]], view: { r: 13, h: 5.5 },
  packs: [{ x: -27, y: 0, z: -22.6, big: true }, { x: -6.4, y: 0, z: 20.8, big: false }],
  pads: [{ x: -20.4, y: 0, z: 10.6, r: 1, power: 13.4, vx: -3, vz: 2.4 }, { x: -3.4, y: 0, z: 15, r: 1, power: 13.2, vz: 2.2 }],
  spawn: four(-49, 0, [-6.2, -4.2, 4.2, 6.2]), room: { x0: -55, x1: -40.3, z0: -10, z1: 10 }, doors: [{ z: -5, y: 0, w: 5.2, h: 4.4 }, { z: 5, y: 0, w: 5.2, h: 4.4 }],
  layouts: {
    altar: { points: [{ x: 0, y: 0.45, z: 0, r: 7.5 }] },
    elimination: { center: { x: 0, y: 0.45, z: 0, r: 7.5 } },
    capture: { home: { x: -28.5, y: 0, z: 0 } },                      // estandarte da equipe 0; o outro é o mesmo, girado
    rounds: { center: { x: 0, y: 0.45, z: 0, r: 7.5 } },
    training: {
      spawn: { x: -14.4, y: 0, z: 0, yaw: Math.PI / 2 },
      targets: [{ x: -1, y: 0.45, z: 0, hero: 'character02', name: 'Alvo perto', shoots: true }, { x: 6.4, y: 0, z: -4.4, hero: 'character04', name: 'Alvo médio', phase: 1.4, shoots: true }, { x: 6.4, y: 0, z: 4.4, hero: 'character07', name: 'Alvo médio', phase: 3 }, { x: 14, y: 0, z: 0, hero: 'character08', name: 'Alvo longe', phase: 4.6 }],
    },
  },
});
