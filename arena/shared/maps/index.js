// Catálogo de mapas. Aqui só há nome e em que modos cada um serve; a forma vem de um arquivo próprio, carregado quando é preciso.
// Para criar outro: um arquivo com a forma, uma linha em CATALOG, o id em FOR e a parte visual em client/src/maps/.
export const CATALOG = {
  map01: { name: 'Santuário Suspenso', desc: 'Templos sobre ilhas no céu, com um altar no centro.', load: () => import('./map01.js') },
  map02: { name: 'Distrito Urbano', desc: 'Ruas, becos e telhados de uma cidade à noite.', load: () => import('./map02.js') },
  map03: { name: 'Complexo Industrial', desc: 'Galpão, passarelas e pátios de carga.', load: () => import('./map03.js') },
  map04: { name: 'Centro de Treinamento', desc: 'Arena aberta com plataformas e obstáculos.', load: () => import('./map04.js') },
};
export const MAP_IDS = Object.keys(CATALOG);
/** Mapas de cada modo. O primeiro é o recomendado. */
export const FOR = {
  altar: ['map01', 'map04'], zones: ['map02', 'map01'], escort: ['map03', 'map01'], elimination: ['map04', 'map02', 'map03', 'map01'],
  capture: ['map02', 'map04', 'map03', 'map01'], rounds: ['map04', 'map01', 'map02', 'map03'], training: ['map04'],
};
export const mapName = id => CATALOG[id].name;
/** O id, se esse mapa serve para o modo; senão null. */
export const validMap = (mode, id) => typeof id === 'string' && FOR[mode]?.includes(id) ? id : null;

const ready = new Map();
export const getMap = id => { const m = ready.get(id); if (!m) throw new Error(`mapa não carregado: ${id}`); return m; };
export async function loadMap(id) { if (!ready.has(id)) ready.set(id, (await CATALOG[id].load()).default); return ready.get(id); }
export const loadAll = () => Promise.all(MAP_IDS.map(loadMap));
