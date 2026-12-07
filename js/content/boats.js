// content/boats.js — Atualização 4.6 "Navegação": barcos, estaleiro e o Mar Aberto.
// Dados puros, usados pelo navegador (modelos, loja, mar) e pelo servidor (preços, validação, posições).
//
// - Barcos PRONTOS (pré-moldados) são comprados no Porto, com o pescador/barqueiro de cada ilha.
// - O BARCO PERSONALIZADO: compra-se uma vez e depois troca-se casco, cores, vela, emblema, carranca
//   e bandeira no estaleiro. Cada troca custa ouro; o casco define a velocidade.
// - O Mar Aberto liga todas as ilhas. A Ilha do Céu (Picos de Aeris) não tem porto no mar: só se chega
//   a ela pelo Redemoinho, que engole o barco e o arremessa até as nuvens.

// Cascos: velocidade (m/s), giro (rad/s), tamanho e nível mínimo
export const HULLS = [
  { id: 'bote', name: 'Bote', speed: 15, turn: 1.9, len: 5, beam: 2.0, lvl: 1, price: 0, masts: 1, oars: true, desc: 'Pequeno e ágil. Remos e uma vela simples.' },
  { id: 'saveiro', name: 'Saveiro', speed: 19, turn: 1.7, len: 7, beam: 2.4, lvl: 10, price: 2500, masts: 1, desc: 'Vela grande, bom para as primeiras rotas.' },
  { id: 'caravela', name: 'Caravela', speed: 23, turn: 1.45, len: 9, beam: 3.0, lvl: 25, price: 9000, masts: 2, desc: 'Dois mastros e um castelo de popa. Rápida no vento.' },
  { id: 'drakkar', name: 'Drakkar', speed: 25, turn: 1.75, len: 10, beam: 2.6, lvl: 35, price: 18000, masts: 1, shields: true, oars: true, desc: 'Casco longo de guerra, com escudos nas bordas.' },
  { id: 'galeao', name: 'Galeão', speed: 27, turn: 1.25, len: 12, beam: 3.6, lvl: 50, price: 40000, masts: 3, desc: 'O maior navio do arquipélago. Três mastros e canhões.' },
];
export const BOAT_COLORS = [
  [0x8b5a2b, 'Carvalho'], [0x5b3a22, 'Nogueira'], [0xc8a070, 'Pinho claro'], [0x2a2a30, 'Ébano'], [0xf0ece0, 'Marfim'],
  [0x9c2f2f, 'Carmesim'], [0x2f6fa3, 'Azul do mar'], [0x2e7d4f, 'Verde musgo'], [0x6a3a8a, 'Púrpura real'], [0xd4a017, 'Ouro velho'],
  [0x2a9a9a, 'Turquesa'], [0xe07a3a, 'Coral'],
];
export const SAIL_COLORS = [
  [0xf4ecd8, 'Lona'], [0xffffff, 'Branca'], [0x9c2f2f, 'Vermelha'], [0x2f4f8f, 'Azul-marinho'], [0x2a2a30, 'Negra'],
  [0xe8c547, 'Dourada'], [0x5aa05a, 'Verde'], [0x9a6ad8, 'Lilás'], [0x2a9a9a, 'Turquesa'], [0xff9a5a, 'Pôr do sol'],
];
export const EMBLEMS = [
  ['nada', 'Sem emblema'], ['sol', 'Sol'], ['lua', 'Lua'], ['ancora', 'Âncora'], ['caveira', 'Caveira'],
  ['estrela', 'Estrela'], ['onda', 'Onda'], ['dragao', 'Dragão'], ['coroa', 'Coroa'], ['rosa', 'Rosa dos ventos'],
];
export const FIGUREHEADS = [
  ['nada', 'Sem carranca'], ['dragao', 'Dragão'], ['sereia', 'Sereia'], ['leao', 'Leão'], ['aguia', 'Águia'], ['cisne', 'Cisne'], ['caveira', 'Caveira'],
];
export const FLAG_COLORS = [
  [0x9c2f2f, 'Vermelha'], [0x2f6fa3, 'Azul'], [0xe8c547, 'Amarela'], [0x2e7d4f, 'Verde'], [0x2a2a30, 'Negra'], [0xffffff, 'Branca'], [0x9a6ad8, 'Lilás'], [0xff7ae0, 'Rosa'],
];
// Partes do barco personalizado, na ordem da configuração (texto "casco.madeira.detalhe.vela.emblema.carranca.bandeira")
export const BOAT_PARTS = [
  { key: 'hull', name: 'Casco', list: HULLS.map((h) => [h.id, h.name]) },
  { key: 'wood', name: 'Cor do casco', list: BOAT_COLORS },
  { key: 'trim', name: 'Cor dos detalhes', list: BOAT_COLORS },
  { key: 'sail', name: 'Vela', list: SAIL_COLORS },
  { key: 'emblem', name: 'Emblema da vela', list: EMBLEMS },
  { key: 'figure', name: 'Carranca', list: FIGUREHEADS },
  { key: 'flag', name: 'Bandeira', list: FLAG_COLORS },
];
export const PART_PRICE = 150; // trocar uma cor, o emblema, a carranca ou a bandeira
export const CUSTOM_PRICE = 1500; // comprar o barco personalizado (vem como um bote)
export const CUSTOM_DEFAULT = '0.0.4.0.0.0.0';

// Converte o texto da configuração em objeto (sempre válido: índices fora da faixa voltam para 0)
export function parseBoatCfg(s) {
  const p = String(s || CUSTOM_DEFAULT).split('.').map((v) => Math.floor(Number(v)));
  const o = {};
  BOAT_PARTS.forEach((part, i) => { const v = p[i]; o[part.key] = Number.isInteger(v) && v >= 0 && v < part.list.length ? v : 0; });
  return o;
}
export const cfgString = (o) => BOAT_PARTS.map((p) => o[p.key] | 0).join('.');
// Texto de configuração enviado pelo navegador: só aceita o formato exato
export function validCfg(s) {
  if (typeof s !== 'string' || s.length > 30 || !/^\d{1,2}(\.\d{1,2}){6}$/.test(s)) return false;
  return cfgString(parseBoatCfg(s)) === s;
}
// Preço para trocar de uma configuração para outra (o casco novo custa o preço dele)
export function customCost(from, to) {
  const a = parseBoatCfg(from), b = parseBoatCfg(to);
  let c = 0;
  for (const p of BOAT_PARTS) if (a[p.key] !== b[p.key]) c += p.key === 'hull' ? HULLS[b.hull].price : PART_PRICE;
  return c;
}

// Barcos prontos: modelo fixo (mesma configuração do personalizado) + preço e nível
export const BOATS = {
  bote: { name: 'Bote do Pescador', cfg: '0.0.2.0.0.0.1', price: 250, lvl: 1, desc: 'Um bote simples de madeira. Leva você a qualquer ilha — devagar.' },
  saveiro: { name: 'Saveiro das Marés', cfg: '1.2.4.1.6.4.1', price: 3200, lvl: 10, desc: 'Vela branca com a onda das marés. Firme e veloz.' },
  caravela: { name: 'Caravela Dourada', cfg: '2.4.9.5.1.3.2', price: 12000, lvl: 25, desc: 'Velas douradas, casco de marfim e um leão na proa.' },
  drakkar: { name: 'Drakkar Rubro', cfg: '3.1.5.2.7.1.0', price: 24000, lvl: 35, desc: 'O barco dos saqueadores do norte. Escudos nas bordas e um dragão na proa.' },
  corsario: { name: 'Corsário Negro', cfg: '2.3.5.4.4.6.4', price: 30000, lvl: 40, desc: 'Velas negras e caveira. Ninguém pergunta de onde veio.' },
  galeao: { name: 'Galeão Real', cfg: '4.8.9.1.8.4.1', price: 52000, lvl: 50, desc: 'Três mastros, coroa nas velas. Digno de um rei.' },
  coral: { name: 'Barca de Coral', cfg: '3.10.11.8.5.2.7', price: 60000, lvl: 55, desc: 'Construída pelos mestres das Marés Partidas. Corta as ondas como uma sereia.' },
};
export const BOAT_IDS = Object.keys(BOATS);
// Configuração e casco de um barco que o personagem possui (pronto ou personalizado)
export function boatCfgOf(x3, id = x3?.boat) {
  if (!id) return null;
  if (id === 'custom') return x3?.boatCfg && validCfg(x3.boatCfg) ? x3.boatCfg : CUSTOM_DEFAULT;
  return BOATS[id]?.cfg || null;
}
export const boatName = (x3, id = x3?.boat) => (id === 'custom' ? (x3?.boatName || 'Meu Barco') : BOATS[id]?.name || 'Barco');
export function hullOf(cfg) { return HULLS[parseBoatCfg(cfg).hull]; }

// ------------------------------------------------------------------ Mar Aberto
// Mapa do mar (metros). Cada ilha aparece como uma silhueta, com um cais voltado para o centro.
export const SEA_REGION = 'mar';
export const SEA_SIZE = 1600;
export const SEA_ISLANDS = {
  alvorecer: { x: 0, z: 560, r: 62, h: 16, color: 0x6fb85a, sand: 0xecd59c, look: 'vila' },
  nexus: { x: 360, z: 430, r: 48, h: 12, color: 0x6ab86a, sand: 0xe0d4b8, look: 'coliseu' },
  brumas: { x: -440, z: 360, r: 64, h: 18, color: 0x4a7a5a, sand: 0xbfb08a, look: 'brumas' },
  vulcao: { x: -600, z: -40, r: 66, h: 34, color: 0x5a3a30, sand: 0x6a5a50, look: 'vulcao' },
  almas: { x: -400, z: -430, r: 66, h: 20, color: 0x6a8a7a, sand: 0xd8d0b8, look: 'almas' },
  eldoria: { x: 40, z: -600, r: 104, h: 26, color: 0x5aa04a, sand: 0xd8c8a0, look: 'castelo' },
  mares: { x: 460, z: -360, r: 74, h: 14, color: 0x5ab84a, sand: 0xf4e4b8, look: 'palmeiras' },
  sahrim: { x: 610, z: 90, r: 76, h: 16, color: 0xe0b070, sand: 0xecc88a, look: 'deserto' },
};
// O cais de cada silhueta fica do lado voltado para o centro do mar
export function seaDock(id) {
  const I = SEA_ISLANDS[id]; if (!I) return null;
  const L = Math.hypot(I.x, I.z) || 1, ux = -I.x / L, uz = -I.z / L;
  const d = I.r + 14;
  return { x: I.x + ux * d, z: I.z + uz * d, f: Math.atan2(ux, uz) };
}
// Redemoinho: no meio do arquipélago, sob os Picos de Aeris (que flutuam lá no alto)
export const WHIRLPOOL = { x: 40, z: -40, r: 26, pull: 90 };
export const WHIRL_EXIT = { x: 40, z: 70, f: 0 }; // onde quem desce de Aeris volta ao mar
export const SKY_ISLAND = 'aeris';
export const SEA_BOUNDS = { cx: 0, cz: 0, r: 760 };
export const SEA_MAX_SPEED = 30; // limite do servidor (o casco mais rápido + folga)
