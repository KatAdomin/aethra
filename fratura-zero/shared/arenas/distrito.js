// "Ladeira Nove": bairro urbano japonês fictício, no fim da tarde.
// SÓ DADOS: o servidor lê daqui a colisão; o cliente desenha a partir das mesmas peças.
//
// A arena tem simetria de rotação de 180° (x,z → -x,-z): `both()` cria a peça e a gêmea do outro
// time, então nenhum lado tem vantagem. Medidas em metros; -Z é o norte.
import { CollisionWorld } from '../collision.js';

const FLIP = { '+x': '-x', '-x': '+x', '+z': '-z', '-z': '+z' };
const pieces = [];
const add = p => { pieces.push(p); return p; };
const both = p => {
  add(p);
  add({ ...p, x0: -p.x1, x1: -p.x0, z0: -p.z1, z1: -p.z0, twin: true,
    ...(p.ramp && { ramp: FLIP[p.ramp] }), ...(p.face && { face: FLIP[p.face] }) });
};
/** Peça por centro e tamanho. */
const at = (kind, x, z, w, d, h, extra = {}) =>
  ({ kind, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1: h, ...extra });
const span = (kind, x0, x1, z0, z1, h, extra = {}) => ({ kind, x0, x1, z0, z1, y0: 0, y1: h, ...extra });

const ROOF = 4.2;   // altura dos telhados onde se anda

// Chão
add({ kind: 'ground', x0: -60, x1: 60, z0: -46, z1: 46, y0: -1, y1: 0 });

// Quarteirão noroeste (gêmeo: sudeste)
both(span('building', -20, -9, -19, -10, ROOF, { look: 'loja', color: '#c9553d', walk: true, sign: 'ラーメン' }));
both(span('stairs', -26.5, -20, -19, -16.4, ROOF, { ramp: '+x' }));
both(span('building', -40, -28.5, -29, -10, 13, { look: 'apto', color: '#8fa6a0', sign: '銭湯' }));
both(span('building', -20, -11, -28.5, -22.5, 9, { look: 'escritorio', color: '#d9b27c', sign: '電気' }));

// Quarteirão nordeste (gêmeo: sudoeste)
both(span('building', 9, 20, -19, -10, ROOF, { look: 'loja', color: '#3f7f86', walk: true, sign: '喫茶' }));
both(span('stairs', 20, 26.5, -12.8, -10.2, ROOF, { ramp: '-x' }));
both(span('building', 28.5, 40, -29, -10, 16.5, { look: 'apto', color: '#c98f7a', sign: '花屋' }));
both(span('building', 11, 20, -28.5, -22.5, 6.6, { look: 'escritorio', color: '#6d6f95', sign: '本' }));

// Passarela que liga os dois telhados sobre a avenida
both(span('deck', -9, 9, -16.2, -13, ROOF, { y0: ROOF - 0.45 }));
both(span('rail', -9, 9, -16.3, -16.2, ROOF + 1, { y0: ROOF }));
both(span('rail', -9, 9, -13, -12.9, ROOF + 1, { y0: ROOF }));

// Praça central
add(at('dais', 0, 0, 9, 9, 0.35));
add(at('landmark', 0, 0, 1.6, 1.6, 7.5, { y0: 0.35 }));
both(at('planter', -6.4, -6.4, 2.6, 2.6, 0.95, { tree: true }));
both(at('planter', 6.4, -6.4, 2.6, 2.6, 0.95, { tree: true }));
both(at('barrier', -9.5, 0, 0.6, 4, 1.05));

// Bonde parado no trilho
both(span('tram', -27, -16, 2.2, 4.8, 3.3));

// Galerias (pontos A e C)
both(at('kiosk', -4.6, -26.5, 2.4, 3.2, 2.7, { color: '#e0a13c' }));
both(at('kiosk', 4.6, -26.5, 2.4, 3.2, 2.7, { color: '#d65f58' }));
both(at('crate', 0, -30.6, 1.6, 1.6, 1.3));
both(at('crate', 1.7, -30.9, 1.1, 1.1, 0.8));
both(at('barrier', 0, -20.4, 4, 0.6, 1.05));

// Cobertura nas avenidas e becos
both(at('van', -12.8, -7.2, 3.9, 1.8, 2.0, { face: '-x', color: '#e8e2d2' }));
both(at('van', 33, -6.8, 3.9, 1.8, 2.0, { face: '+x', color: '#5d86a8' }));
both(at('planter', -31, -5.8, 5, 1.4, 0.95));
both(at('barrier', -36, 1.2, 0.6, 3.6, 1.05));
both(at('vending', -21.2, -9.6, 1.1, 0.8, 1.95, { face: '+z', color: '#d8453b' }));
both(at('vending', -22.5, -9.6, 1.1, 0.8, 1.95, { face: '+z', color: '#e9e4d8' }));
both(at('vending', 21.4, -20.2, 1.1, 0.8, 1.95, { face: '+z', color: '#2f78a8' }));
both(at('crate', -24.6, -24.2, 1.5, 1.5, 1.3));
both(at('crate', -24.4, -22.7, 1.1, 1.1, 0.8));
both(at('crate', 24.6, -23.6, 1.6, 1.6, 1.3));
both(at('planter', -31, -31.6, 4, 1.2, 0.95));
both(at('acunit', -12, -12.2, 1.8, 1.2, ROOF + 1.15, { y0: ROOF }));
both(at('acunit', 16.4, -17.2, 2.2, 1.2, ROOF + 1.15, { y0: ROOF }));

// Bases: abrigo da parada do bonde
both(span('shelter', -47.4, -46.8, -5, 5, 3.2));
both(at('barrier', -41.5, -6.8, 0.6, 2.6, 1.05));
both(at('barrier', -41.5, 6.8, 0.6, 2.6, 1.05));

// Postes
for (const x of [-38, -14, 14, 38]) both(at('lamp', x, -8.6, 0.24, 0.24, 5.2));
both(at('lamp', -8.2, -24, 0.24, 0.24, 5.2));
both(at('lamp', 8.2, -31, 0.24, 0.24, 5.2));
for (const x of [-42.5, -27.6, 27.6]) both(at('pole', x, -9.4, 0.32, 0.32, 8.6));

// Fileira de prédios que fecha o bairro
const EDGE = [['#a98f86', 12], ['#6f8791', 17], ['#c4a585', 10], ['#7b6f8a', 20], ['#b97d63', 13], ['#8d9a83', 15], ['#a7a19a', 11], ['#5f7a86', 18]];
let ei = 0;
for (let x = -52; x < 52; x += 13) {
  const [color, h] = EDGE[ei++ % EDGE.length];
  both(span('building', x, x + 12.7, -44, -34, h, { look: ei % 2 ? 'apto' : 'escritorio', color, edge: true }));
}
for (let z = -34; z < 34; z += 13.6) {
  const [color, h] = EDGE[ei++ % EDGE.length];
  both(span('building', -58, -48, z, z + 13.3, h, { look: ei % 2 ? 'escritorio' : 'apto', color, edge: true }));
}

const NOT_SOLID = new Set([]);
const solids = pieces.filter(p => !NOT_SOLID.has(p.kind))
  .map(({ x0, x1, z0, z1, y0, y1, ramp }) => ({ x0, x1, z0, z1, y0, y1, ramp }));

export const distrito = {
  id: 'distrito', name: 'Ladeira Nove', seed: 90210,
  bounds: { x0: -46.7, x1: 46.7, z0: -34, z1: 34 },
  pieces,
  // yaw 0 olha para -Z; o time A nasce a oeste e olha para o leste.
  spawns: {
    a: [-4, -2.4, -0.8, 0.8, 2.4, 4].map(z => ({ x: -44.5, y: 0, z, yaw: -Math.PI / 2 })),
    b: [-4, -2.4, -0.8, 0.8, 2.4, 4].map(z => ({ x: 44.5, y: 0, z, yaw: Math.PI / 2 })),
  },
  // Áreas do modo de controle (Fase 4). Na Fase 1 servem de referência de lugar na tela.
  objectives: [
    { id: 'A', name: 'Galeria Norte', x: 0, z: -26.5, w: 14, d: 11 },
    { id: 'B', name: 'Praça do Cruzamento', x: 0, z: 0, w: 15, d: 15 },
    { id: 'C', name: 'Galeria Sul', x: 0, z: 26.5, w: 14, d: 11 },
  ],
  // Percurso do treinamento: passa por rua, escada, telhado, passarela e becos.
  course: [
    [-30, 0, 0], [-14.5, 4.2, -14.5], [0, 4.2, -14.6], [14.5, 4.2, -14.5], [24, 0, -26],
    [0, 0, -23.4], [0, 0.35, 3.2], [14.5, 4.2, 14.5], [0, 4.2, 14.6], [-14.5, 4.2, 14.5], [-30, 0, 0],
  ].map(([x, y, z]) => ({ x, y, z })),
  showcase: { x: -10.5, y: 0, z: 6.4 },
  createWorld() { return new CollisionWorld(solids, this.bounds); },
};
