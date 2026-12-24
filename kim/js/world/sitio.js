// MAPA DA FAZENDA — onde fica cada coisa. A porteira fica em z = 0 e a propriedade vai para -z.
export const CELEIRO = { x0: -14, x1: 14, z0: -84, z1: -52, alt: 7.6, cume: 13, porta: [14, -58] }, CASINHA = [29, -112];
export const LAMA = [21, -60];
// cercados: retângulo, bicho e o lado do portãozinho
export const CERCADOS = [
  { id: 'porcos', r: [-22, -20, -6, -6], porta: [-6, -13], bicho: 'porco', n: 6 },
  { id: 'galinhas', r: [-22, -39, -6, -24], porta: [-6, -31], bicho: 'galinha', n: 11 },
  { id: 'vacas', r: [-56, -42, -26, -6], porta: [-26, -22], bicho: 'vaca', n: 7 },
  { id: 'ovelhas', r: [6, -20, 22, -6], porta: [6, -13], bicho: 'ovelha', n: 7 },
  { id: 'gansos', r: [6, -39, 22, -24], porta: [6, -31], bicho: 'ganso', n: 7 },
  { id: 'cavalos', r: [26, -42, 56, -6], porta: [26, -22], bicho: 'cavalo', n: 5 },
];
// os quatro do caminho até a casinha: cada um tem uma história que o fazendeiro conta
export const VIZINHOS = [
  { id: 'v-vaca', r: [28, -58.5, 38, -51], porta: [28, -55] }, { id: 'v-porco', r: [28, -67, 38, -59.5], porta: [28, -63] }, { id: 'v-galinha', r: [28, -75.5, 38, -68], porta: [28, -72] }, { id: 'v-cavalo', r: [28, -84, 38, -76.5], porta: [28, -80] },
];
