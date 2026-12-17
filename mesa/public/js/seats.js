// Lugares ao redor da mesa. O número do lugar é guardado pelo servidor (engine.js); aqui fica
// para que lado da mesa cada lugar fica. "yaw" é a direção do centro da mesa até o lugar:
// 0 = lado de baixo (onde o mestre senta, na cabeceira), PI = lado oposto, PI/2 = direita do mestre.
export const MAX_SEATS = 12;

const SEATS = [
  [0, 'Cabeceira'],
  [Math.PI, 'Ponta oposta'],
  [Math.PI / 2, 'Direita do mestre'],
  [-Math.PI / 2, 'Esquerda do mestre'],
  [Math.PI - 0.55, 'Ponta oposta, à direita'],
  [Math.PI + 0.55, 'Ponta oposta, à esquerda'],
  [0.55, 'Ao lado do mestre, à direita'],
  [-0.55, 'Ao lado do mestre, à esquerda'],
  [Math.PI / 2 - 0.6, 'Direita, perto do mestre'],
  [Math.PI / 2 + 0.6, 'Direita, perto da ponta'],
  [-Math.PI / 2 + 0.6, 'Esquerda, perto do mestre'],
  [-Math.PI / 2 - 0.6, 'Esquerda, perto da ponta'],
];

export function seatYaw(i) { return SEATS[((i % MAX_SEATS) + MAX_SEATS) % MAX_SEATS][0]; }
export function seatName(i) { return SEATS[((i % MAX_SEATS) + MAX_SEATS) % MAX_SEATS][1]; }
