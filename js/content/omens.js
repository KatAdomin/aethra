// content/omens.js — 4.15: presságios. Os eventos dinâmicos não começam mais sozinhos: primeiro aparece um
// presságio no lugar do evento e os jogadores precisam cumpri-lo (derrotar criaturas por perto, seguir rastros,
// juntar pedaços de mapa, romper o selo de um altar…). Só então o evento começa.
// Arquivo compartilhado: o navegador desenha e o servidor confere (online quem decide é o servidor).
import { ISLANDS, SPAWNS, ENEMY_TYPES } from '../data.js';

// kind: 'kills' = derrotar criaturas comuns da ilha perto do presságio; 'clues' = tocar pontos (em ordem se
// order); 'guard' = romper o selo (aparecem guardiões de elite; derrotar todos desperta o evento).
export const OMEN_TYPES = {
  invasao: { name: 'Tambores de Guerra', kind: 'kills', need: 8, r: 60, color: 0xff5a3a,
    desc: 'Tambores de guerra ecoam. Derrote 8 criaturas da ilha perto deles para provocar a invasão.' },
  caravana: { name: 'Carroça Atolada', kind: 'kills', need: 6, r: 55, color: 0xd9a05a,
    desc: 'Uma carroça atolou e as criaturas rondam. Derrote 6 por perto para liberar o caminho.' },
  raro: { name: 'Rastros Frescos', kind: 'clues', need: 3, order: true, color: 0x9bffd8,
    desc: 'Rastros frescos de uma criatura rara. Siga as 3 pegadas, em ordem, para encontrá-la.' },
  tesouro: { name: 'Mapa Rasgado', kind: 'clues', need: 3, order: true, color: 0xffd36b,
    desc: 'Um mapa foi rasgado em 3 pedaços. Junte-os, em ordem, para achar o tesouro.' },
  florada: { name: 'Sementes Adormecidas', kind: 'clues', need: 4, order: false, color: 0x8aff7a,
    desc: 'Sementes raras dormem na terra. Desperte as 4 para fazer a florada brotar.' },
  chefe: { name: 'Altar Profanado', kind: 'guard', need: 3, color: 0xb07bff,
    desc: 'Um altar profanado pulsa. Rompa o selo e derrote os 3 guardiões para despertar o chefe.' },
};
export const OMEN_LIFE = 300;            // segundos que um presságio fica no mundo esperando ser cumprido
export const OMEN_GAP = [360, 600];      // intervalo (s) entre presságios na mesma ilha
export const OMEN_FIRST = 150;           // o primeiro presságio depois de chegar (offline) ou de a ilha ter gente (online)
export const OMEN_SPECIAL_GAP = 150;     // durante a Invasão do Arquipélago / Caçada: presságios mais frequentes
export const OMEN_CLUE_R = 5;            // distância para tocar um rastro/pedaço/semente
export const OMEN_SEAL_R = 7;            // distância para romper o selo do altar
export const EVENT_REWARD_MULT = 1.3;    // eventos dão 30% a mais (dá mais trabalho começá-los)

// Nível do evento: o das criaturas dele (ou do chefe) e, sem criaturas, o mínimo da ilha
export function eventLevel(island, def) {
  const base = ISLANDS[island]?.minLevel || 1;
  if (def.enemies?.length) return Math.max(base, ...def.enemies.map((x) => x[2] || base));
  if (def.boss) return Math.max(base, ENEMY_TYPES[def.boss]?.lvlRef || base);
  return base;
}
// Nível mínimo para cumprir o presságio (quem está abaixo não consegue despertar o evento)
export const omenLevel = (island, def) => Math.max(1, ISLANDS[island]?.minLevel || 1, eventLevel(island, def) - 4);

const rng32 = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Pontos do presságio. Rastros/pedaços/sementes ficam em pontos de criaturas da ilha (terra firme) a 18–90 m do
// evento; sem pontos suficientes, num círculo em volta dele. Mesma semente → mesmos pontos (servidor e navegador).
export function omenPoints(island, def, seed) {
  const T = OMEN_TYPES[def.type]; if (!T || T.kind !== 'clues') return [];
  const rnd = rng32(seed | 0), cx = def.x, cz = def.z;
  const cand = (SPAWNS[island] || []).map((s) => [s.x, s.z]).filter(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return d > 18 && d < 90; });
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const out = [];
  for (const p of cand) { if (out.length >= T.need) break; if (out.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 14)) out.push([p[0] + Math.round((rnd() - 0.5) * 6), p[1] + Math.round((rnd() - 0.5) * 6)]); }
  for (let k = 0; out.length < T.need && k < 20; k++) { const a = rnd() * Math.PI * 2, d = 14 + rnd() * 16; out.push([Math.round(cx + Math.sin(a) * d), Math.round(cz + Math.cos(a) * d)]); }
  // ordem: do mais longe para o mais perto do evento (a última pista leva até ele)
  out.sort((a, b) => Math.hypot(b[0] - cx, b[1] - cz) - Math.hypot(a[0] - cx, a[1] - cz));
  return out;
}
// Guardiões do altar: a criatura comum mais forte da ilha, como elite, no nível do evento
export function omenGuardian(island) {
  const list = (SPAWNS[island] || []).filter((s) => ENEMY_TYPES[s.type] && !ENEMY_TYPES[s.type].boss && !ENEMY_TYPES[s.type].worldBoss && !s.elite);
  list.sort((a, b) => (b.lvl?.[1] || 0) - (a.lvl?.[1] || 0));
  return list[0]?.type || 'wolf';
}
// Texto do andamento
export function omenProgress(o) {
  const T = OMEN_TYPES[o.type]; if (!T) return '';
  const t = `${Math.max(0, Math.ceil(o.left / 60))} min`;
  if (T.kind === 'kills') return `Criaturas derrotadas perto: ${o.got}/${o.need} · ${t}`;
  if (T.kind === 'clues') return `${o.type === 'tesouro' ? 'Pedaços do mapa' : o.type === 'raro' ? 'Pegadas seguidas' : 'Sementes despertas'}: ${o.got}/${o.need} · ${t}`;
  return o.sealed === false ? `Guardiões derrotados: ${o.got}/${o.need} · ${t}` : `Rompa o selo do altar · ${t}`;
}
// Ondas da invasão (4.15): a 1ª é a do evento; a 2ª traz um elite; a 3ª, o capitão (elite mais forte) com escolta.
// Os outros tipos de evento têm uma onda só. Cada item: [tipo, quantidade, nível, elite].
export function eventWaves(def, special) {
  const base = (def.enemies || []).map(([t, n, l, el]) => [t, special === 'invasao' ? n + 2 : n, l, !!el || special === 'cacada']);
  if (def.type !== 'invasao' || !base.length) return [base];
  const [type, n, lvl] = def.enemies[0];
  return [base, [[type, Math.max(2, n - 2), lvl + 1, false], [type, 1, lvl + 1, true]], [[type, 2, lvl + 2, false], [type, 1, lvl + 3, true]]];
}
export const wavesTotal = (waves) => waves.reduce((a, w) => a + w.reduce((b, x) => b + x[1], 0), 0);
