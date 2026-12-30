// Catálogo de mapas. Aqui só há nome e em que modos cada um serve; a forma vem de um arquivo próprio, carregado quando é preciso.
// Para criar outro: um arquivo com a forma, uma linha em CATALOG, o id em FOR e a parte visual em client/src/maps/.
export const CATALOG = {
  map01: { name: 'Santuário Suspenso', desc: 'Arquipélago no céu: mosteiro, vila, jardim, dois santuários e uma gruta por dentro das ilhas.', load: () => import('./map01.js') },
  map02: { name: 'Distrito Urbano', desc: 'Avenida, ruas de comércio, prédios abertos, garagem e um metrô que passa por baixo da praça.', load: () => import('./map02.js') },
  map03: { name: 'Complexo Industrial', desc: 'Usina com passarelas, pátio de contêineres, canal e uma galeria de serviço subterrânea.', load: () => import('./map03.js') },
  map04: { name: 'Centro de Treinamento', desc: 'Arena com arquibancadas, ginásio, casa de simulação, piscina e pista de obstáculos.', load: () => import('./map04.js') },
};
export const MAP_IDS = Object.keys(CATALOG);
/** Mapas de cada modo. Os quatro servem a todos; o primeiro é o recomendado. */
export const FOR = {
  altar: ['map01', 'map02', 'map03', 'map04'], zones: ['map02', 'map01', 'map03', 'map04'], escort: ['map03', 'map02', 'map01', 'map04'], elimination: ['map04', 'map02', 'map03', 'map01'],
  capture: ['map02', 'map04', 'map03', 'map01'], rounds: ['map04', 'map01', 'map02', 'map03'], call: ['map04', 'map02', 'map03', 'map01'], training: ['map04'],
};
export const mapName = id => CATALOG[id].name;
/** O id, se esse mapa serve para o modo; senão null. */
export const validMap = (mode, id) => typeof id === 'string' && FOR[mode]?.includes(id) ? id : null;

const ready = new Map();
export const getMap = id => { const m = ready.get(id); if (!m) throw new Error(`mapa não carregado: ${id}`); return m; };
export async function loadMap(id) { if (!ready.has(id)) ready.set(id, (await CATALOG[id].load()).default); return ready.get(id); }
export const loadAll = () => Promise.all(MAP_IDS.map(loadMap));
