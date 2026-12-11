// archipelago.js — 4.14: o mar contínuo. Todas as ilhas ficam num só mapa (o arquipélago), em volta do
// Redemoinho. Cada ilha continua com o seu próprio sistema de coordenadas (o porto, as missões, os inimigos e o
// servidor não mudam): a posição "global" é só a posição local somada ao centro da ilha no arquipélago.
// Navegando, o jogador passa das águas de uma ilha para o mar aberto (ou direto para a ilha vizinha) sem
// tela de carregamento — o jogo prepara a próxima região aos poucos, enquanto o barco se aproxima.
// Este arquivo é usado pelo navegador E pelo servidor (as mesmas regras dos dois lados).

export const OPEN_SEA = 'mar';

// Centro de cada ilha no arquipélago e o raio da costa (a distância do centro até o ponto de terra mais
// afastado, medida no terreno de verdade). Um anel em volta do Redemoinho, na mesma ordem do mapa antigo,
// com 800 m de mar entre as costas de ilhas vizinhas.
export const ARCHI = {
  alvorecer: { x: 0, z: 1727, r: 246 },
  nexus: { x: 1165, z: 1275, r: 204 },
  sahrim: { x: 1725, z: 88, r: 308 },
  mares: { x: 1211, z: -1231, r: 308 },
  eldoria: { x: -246, z: -1710, r: 426 },
  almas: { x: -1456, z: -929, r: 214 },
  vulcao: { x: -1708, z: 255, r: 196 },
  brumas: { x: -1148, z: 1291, r: 182 },
};
export const ARCHI_IDS = Object.keys(ARCHI);

// "Águas" de uma ilha: até 500 m além da costa a região ativa continua sendo a ilha (o terreno dela continua
// carregado). Mais longe que isso é o mar aberto. Entre ilhas vizinhas (800 m) a troca é no meio do caminho.
export const WATERS = 500;
export const HYST = 25; // folga para não ficar trocando de região indo e voltando na linha
// Redemoinho no centro do arquipélago (no mar aberto) e o lugar onde quem desce de Aeris cai no mar
export const WHIRL = { x: 0, z: 0, r: 26, pull: 90 };
export const WHIRL_OUT = { x: 0, z: 120, f: 0 };
export const AERIS_SKY = { x: 0, y: 240, z: 0 }; // os Picos de Aeris flutuam lá no alto, sobre o Redemoinho
// Borda do mundo navegável (a partir do centro do arquipélago)
export const ARCHI_BOUND = 2700;
// Velocidade máxima de um barco (casco mais rápido + correnteza + folga) — limite do servidor
export const BOAT_MAX_SPEED = 30;

export const isArchiRegion = (id) => id === OPEN_SEA || !!ARCHI[id];
// Centro (no arquipélago) do sistema de coordenadas de uma região. O mar aberto usa as coordenadas globais.
export function originOf(region) { const a = ARCHI[region]; return a ? a : region === OPEN_SEA ? { x: 0, z: 0 } : null; }
export function toGlobal(region, x, z) { const o = originOf(region); return o ? { x: x + o.x, z: z + o.z } : null; }
export function toLocal(region, gx, gz) { const o = originOf(region); return o ? { x: gx - o.x, z: gz - o.z } : null; }
// Distância (global) até a "costa" aproximada de uma ilha (negativa = dentro do círculo da costa)
export function edgeDist(id, gx, gz) { const a = ARCHI[id]; return Math.hypot(gx - a.x, gz - a.z) - a.r; }
export function nearestIsland(gx, gz) {
  let best = null, bd = Infinity;
  for (const id of ARCHI_IDS) { const d = edgeDist(id, gx, gz); if (d < bd) { bd = d; best = id; } }
  return { id: best, d: bd };
}
// Qual região deve estar ativa num ponto do arquipélago. `cur` (a região atual) dá a folga (histerese):
// só troca quando o ponto já passou um pouco da linha.
export function regionAt(gx, gz, cur) {
  const n = nearestIsland(gx, gz);
  if (cur && ARCHI[cur]) {
    const dc = edgeDist(cur, gx, gz);
    if (dc < WATERS + HYST && !(n.id !== cur && n.d < dc - 2 * HYST)) return cur;
  }
  const th = cur === OPEN_SEA ? WATERS - HYST : ARCHI[cur] ? WATERS + HYST : WATERS;
  return n.d < th ? n.id : OPEN_SEA;
}
// Regra do servidor (sem histerese, com tolerância): a região `region` é aceitável para o ponto global?
export function regionPlausible(region, gx, gz, tol = 60) {
  if (Math.hypot(gx, gz) > ARCHI_BOUND + tol) return false;
  if (ARCHI[region]) {
    const d = edgeDist(region, gx, gz); if (d > WATERS + HYST + tol) return false;
    const n = nearestIsland(gx, gz); return n.id === region || d < n.d + 2 * HYST + tol;
  }
  if (region === OPEN_SEA) return nearestIsland(gx, gz).d > WATERS - HYST - tol;
  return false;
}

// Lugares em cada casco (contando o capitão). Ordem dos cascos igual a HULLS em boats.js.
// O capitão fica no leme; os passageiros sentam no convés: [lado × boca do casco, posição × comprimento]
// (posição: + é a proa, - é a popa — coordenadas do próprio barco).
export const PAX_SEATS = [
  [[0, 0.3]], // bote
  [[-0.24, 0.28], [0.24, 0.28]], // saveiro
  [[-0.24, 0.3], [0.24, 0.3], [-0.24, 0.04], [0.24, 0.04]], // caravela
  [[-0.24, 0.3], [0.24, 0.3], [-0.24, 0.08], [0.24, 0.08], [0, 0.4]], // drakkar
  [[-0.24, 0.34], [0.24, 0.34], [-0.24, 0.12], [0.24, 0.12], [-0.24, -0.1], [0.24, -0.1], [0, 0.44]], // galeão
];
export const HULL_SEATS = PAX_SEATS.map((s) => s.length + 1); // [2, 3, 5, 6, 8]
// Posição de um assento (1 = primeiro passageiro) relativa ao capitão, que está no leme (z = -0,3 × comprimento).
export function seatLocal(hullIdx, seat, len, beam) {
  const s = PAX_SEATS[hullIdx]?.[seat - 1]; if (!s) return null;
  return { x: s[0] * beam, z: s[1] * len + len * 0.3 + 0.2 };
}
// Quem pode subir no barco: 'grupo' (só o seu grupo), 'todos' ou 'fechado'
export const BOARD_MODES = ['grupo', 'todos', 'fechado'];
export const BOARD_RANGE = 12; // distância máxima (m) para subir no barco de alguém
export const BOARD_MAX_SPEED = 2.5; // o barco precisa estar quase parado
export const PORT_RANGE = 70; // embarcar/desembarcar: perto do porto

// Ilhas no mapa do Mar Aberto antigo (4.6 a 4.13). Só para levar quem saiu do jogo navegando naquele mapa ao
// porto da ilha mais perto dele (`ok(id)` diz se o personagem pode ir para a ilha). Nada se perde.
const OLD_SEA = { alvorecer: [0, 560], nexus: [360, 430], brumas: [-440, 360], vulcao: [-600, -40], almas: [-400, -430], eldoria: [40, -600], mares: [460, -360], sahrim: [610, 90] };
export const isOldSeaPos = (pos) => !(pos && pos.sv >= 2);
export function oldSeaIsland(pos, ok = () => true) {
  if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) return 'alvorecer';
  let best = 'alvorecer', bd = Infinity;
  for (const [id, [x, z]] of Object.entries(OLD_SEA)) {
    if (id !== 'alvorecer' && !ok(id)) continue;
    const d = Math.hypot(pos.x - x, pos.z - z); if (d < bd) { bd = d; best = id; }
  }
  return best;
}
