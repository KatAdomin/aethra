import { NAMES } from './names.js'; import c1 from './character01.js'; import c2 from './character02.js'; import c3 from './character03.js'; import c4 from './character04.js';
import c5 from './character05.js'; import c6 from './character06.js'; import c7 from './character07.js'; import c8 from './character08.js';
import c9 from './character09.js'; import c10 from './character10.js'; import c11 from './character11.js'; import c12 from './character12.js';
import c13 from './character13.js'; import c14 from './character14.js'; import c15 from './character15.js'; import c16 from './character16.js';
import c17 from './character17.js'; import c18 from './character18.js'; import c19 from './character19.js'; import c20 from './character20.js';
import c21 from './character21.js'; import c22 from './character22.js'; import c23 from './character23.js'; import c24 from './character24.js';
import c25 from './character25.js'; import c26 from './character26.js'; import c27 from './character27.js'; import c28 from './character28.js';
/** Para incluir outro personagem: crie o arquivo de definição e acrescente aqui. */
export const CHARACTERS = Object.fromEntries([c1, c2, c3, c4, c5, c6, c7, c8, c9, c10, c11, c12,
  c13, c14, c15, c16, c17, c18, c19, c20, c21, c22, c23, c24, c25, c26, c27, c28].map(c => [c.id, c]));
export const CHARACTER_IDS = Object.keys(CHARACTERS);
export const ROLES = { vanguard: 'Vanguarda', duelist: 'Duelista', strategist: 'Estrategista' };
/** Nome mostrado no jogo (editar em names.js). */
export const shortName = id => NAMES[id] || `Nº ${id.slice(-2)}`;
export const displayName = id => NAMES[id] || `Personagem ${id.slice(-2)}`;
