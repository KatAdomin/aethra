import c1 from './character01.js'; import c2 from './character02.js'; import c3 from './character03.js'; import c4 from './character04.js';
/** Para incluir outro personagem: crie o arquivo de definição e acrescente aqui. */
export const CHARACTERS = { [c1.id]: c1, [c2.id]: c2, [c3.id]: c3, [c4.id]: c4 };
export const CHARACTER_IDS = Object.keys(CHARACTERS);
export const ROLES = { vanguard: 'Vanguarda', duelist: 'Duelista', strategist: 'Estrategista' };
/** Nome mostrado no jogo. Defina `displayName` no arquivo do personagem quando tiver o nome oficial. */
export const displayName = id => CHARACTERS[id]?.displayName || `Personagem ${id.slice(-2)}`;
