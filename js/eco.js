// eco.js — operações econômicas e de progresso PURAS (Atualização 3.0).
// O MESMO código roda no navegador (modo offline) e no servidor (modo online). Online, o navegador
// apenas PEDE a operação; o servidor a aplica na sua própria cópia do personagem e devolve o
// resultado — nada de ouro, XP, itens, conquistas ou recompensas é concedido pelo cliente.
// S (estado) = { inv:{items,equipment,gold}, prog, prof, quests:{state,tracked}, state, x3 }
import { ITEMS, RARITY, RARITY_ORDER, ATTRS, EQUIP_TYPES, SHOPS, NODES, FISH, FISH_XP, RECIPES, STATIONS, PROFESSIONS, PROF_MAX, profXpToNext,
  QUESTS, LOCATIONS, ISLANDS, DUNGEONS, CHESTS, CHEST_POS, SPAWNS, ENEMY_TYPES, LORE, RELIC_REWARDS, ACHIEVEMENTS, BESTIARY_PAGES, MOUNTS, COSMETICS,
  DAILY_POOL, WEEKLY_POOL, DAILY_COUNT, WEEKLY_COUNT, ENCHANTS, ENCHANT_TIER_LEVEL, ENCHANT_COST, ENCHANT_XP, QUALITY, SPECIAL_EVENTS,
  enemyXp, xpToNext, isNight, regionIsland, MAX_LEVEL, EXCHANGE, COLISEUM, sanitizeTrial, trialReward, trialEmblems } from './data.js';
import { addXpPure, canSpec, specSpent, computeStats } from './rules.js';
import { RACES, racePickable } from './content/races.js';
import { cleanHeroLook } from './content/heroLook.js';
import { BOATS, HULLS, CUSTOM_PRICE, CUSTOM_DEFAULT, validCfg, parseBoatCfg, customCost } from './content/boats.js';
import { MASTERY, masteryTier, ELEM_IDS, ELEM_RARITY_ROLL, SECRET_SKILLS, secretsOf } from './content/elemental.js';

// 4.1: quem decide se uma arma elemental tem a CONDIÇÃO OCULTA. O servidor instala um oráculo com o seu
// segredo (HMAC do uid); o navegador nunca recebe essa informação até a arma despertar.
let hiddenOracle = () => false;
export const setHiddenOracle = (fn) => { hiddenOracle = typeof fn === 'function' ? fn : () => false; };

export const INV_SLOTS = 30;
const MAX_GOLD = 50_000_000, MAX_UP = 5;
const hex = (rng, n = 12) => { let s = ''; for (let i = 0; i < n; i++) s += Math.floor(rng() * 16).toString(16); return s; };

// ---------------------------------------------------------------- estrutura
// Segredos de bônus permanente (uma vez por personagem). O servidor registra em x3.shrines.
export const SHRINES = {
  fairy: { island: 'alvorecer', attr: 2, text: 'As fadas abençoam você: +2 pontos de atributo!' },
  altarBrumas: { island: 'brumas', sp: 1, text: 'Runas antigas despertam: +1 ponto de habilidade!' },
  obelisco: { island: 'vulcao', x: -150, z: -88, attr: 2, text: 'O obelisco pulsa: +2 pontos de atributo!' },
  coracao_almas: { island: 'almas', x: 0, z: -46, attr: 2, text: 'O Coração da Ilha reconhece você: +2 pontos de atributo!' },
};
function grantShrine(S, SH) {
  if (SH.attr) { S.prog.bonusAttr = (S.prog.bonusAttr || 0) + SH.attr; S.prog.attrPoints = (S.prog.attrPoints || 0) + SH.attr; }
  if (SH.sp) { S.prog.bonusSkill = (S.prog.bonusSkill || 0) + SH.sp; S.prog.skillPoints = (S.prog.skillPoints || 0) + SH.sp; }
}
// 4.0: contadores de abate (sk) e conversa (tk) passam a ser do servidor. Saves antigos: as missões ativas
// herdam uma única vez o progresso que já tinham (marcado com quests.v4), depois só o servidor conta.
function migrateQuests4(S) {
  const Q = S.quests; if (!Q || !Q.state || Q.v4) return;
  for (const [id, s] of Object.entries(Q.state)) {
    if (!s || s.st !== 'active' || !QUESTS[id]) continue;
    const p = Array.isArray(s.prog) ? s.prog : [];
    s.sk = QUESTS[id].objectives.map((o, i) => (o.type === 'kill' ? Math.min(o.count, Math.max(0, Math.floor(p[i]) || 0)) : 0));
    s.tk = QUESTS[id].objectives.map((o, i) => (o.type === 'talk' && p[i] >= 1 ? 1 : 0));
  }
  Q.v4 = 1;
}
export function ensureX3(S) {
  const fresh = !S.x3;
  const x = (S.x3 ||= {});
  x.stats ||= {}; x.ach ||= {}; x.beast ||= {}; x.lore ||= []; x.relics ||= []; x.coll ||= {}; x.mounts ||= []; x.mount ??= null; x.boats ||= []; x.boat ??= null; x.boatCfg ??= null;
  x.cos ||= {}; x.wardrobe ||= []; x.tmog ||= {}; x.titles ||= []; x.title ??= null; x.buffs ||= {}; x.pages ||= []; x.bossSet ||= [];
  x.daily ||= null; x.weekly ||= null; x.fest ||= null;
  x.story ||= { choices: {} }; x.story.choices ||= {}; // 4.0: escolhas de diálogo da campanha (guardadas pela autoridade)
  migrateQuests4(S);
  if (S.inv?.equipment) for (const k of ['gloves', 'legs', 'boots']) S.inv.equipment[k] ??= null; // 4.0: novos espaços (aditivo)
  S.state ||= {}; S.state.opened ||= []; S.state.discovered ||= []; S.state.visited ||= ['alvorecer']; S.state.mapRewards ||= []; S.state.flags ||= {};
  S.prog ||= {}; S.prog.level ||= 1; S.prog.xp ||= 0; S.prog.spec ||= {}; S.prog.specBonus ||= 0;
  S.quests ||= { state: {}, tracked: null }; S.quests.state ||= {};
  S.prof ||= {};
  x.shrines ||= [];
  // saves 2.0: segredos já usados viram bônus registrados (os pontos já estavam no save)
  if (fresh) for (const [id, SH] of Object.entries(SHRINES)) if (S.state.flags[id] && !x.shrines.includes(id)) { x.shrines.push(id); S.prog.bonusAttr = (S.prog.bonusAttr || 0) + (SH.attr || 0); S.prog.bonusSkill = (S.prog.bonusSkill || 0) + (SH.sp || 0); }
  for (const k of Object.keys(PROFESSIONS)) S.prof[k] ||= { lvl: 1, xp: 0 };
  // guarda-roupa: tudo o que já foi equipável no inventário (migração de saves antigos)
  for (const it of [...(S.inv?.items || []), ...Object.values(S.inv?.equipment || {})]) if (it && ITEMS[it.id]) noteItem(S, it.id);
  return S;
}
// Personagem novo (o servidor cria os dados iniciais; o navegador não escolhe o próprio inventário)
// Saves 2.0 usavam paletas menores: converte os índices antigos de aparência para os de 3.0 (uma vez só)
export function remapOldAppearance(a = {}) {
  const hair = { 5: 5, 6: 8 }, outfit = { 2: 2, 4: 5, 5: 6 }, style = { 2: 8, 3: 2 };
  return { ...a, hairColor: hair[a.hairColor] ?? a.hairColor ?? 1, outfit: outfit[a.outfit] ?? a.outfit ?? 0, hairStyle: style[a.hairStyle] ?? a.hairStyle ?? 0 };
}
export function newCharacter(startWeapon, rng = Math.random) {
  const w = ['espada_treino', 'machado_lenhador', 'cajado_aprendiz'].includes(startWeapon) ? startWeapon : 'espada_treino';
  const S = { inv: { items: new Array(INV_SLOTS).fill(null), equipment: { weapon: null, helmet: null, armor: null, ring: null, amulet: null, relic: null, gloves: null, legs: null, boots: null }, gold: 25 },
    prog: { level: 1, xp: 0, base: { for: 5, agi: 5, vit: 5, int: 5, pre: 5, esp: 5 }, attrPoints: 0, skillPoints: 1, skills: {}, skillBar: [null, null, null, null], spec: {}, specBonus: 0 },
    prof: {}, quests: { state: {}, tracked: null }, state: { opened: [], discovered: [], flags: {}, visited: ['alvorecer'], mapRewards: [] }, region: 'alvorecer' };
  S.inv.equipment.weapon = makeItem(w, 1, rng); S.inv.equipment.armor = makeItem('tunica_viajante', 1, rng);
  invAdd(S, 'pocao_vida', 3, null, rng);
  return ensureX3(S);
}
export function makeItem(id, qty = 1, rng = Math.random) {
  const inst = { uid: hex(rng), id, qty, up: 0, rarity: ITEMS[id].rarity, bonus: {} };
  if (ITEMS[id].elem) { // 4.1: armas elementais nascem com raridade sorteada (+ atributos extras como as quedas)
    const r = rng(); let acc = 0, rar = 'comum';
    for (const [k, ch] of ELEM_RARITY_ROLL) { acc += ch; if (r < acc) { rar = k; break; } }
    inst.rarity = rar; inst.mx = 0;
    const nb = RARITY_ORDER.indexOf(rar);
    for (let k = 0; k < nb; k++) { const a = ATTRS[Math.floor(rng() * ATTRS.length)].id; inst.bonus[a] = (inst.bonus[a] || 0) + 1 + Math.floor(rng() * 3); }
  }
  return inst;
}
// 4.1: abate com uma arma elemental equipada → pontos de maestria; desperta a condição oculta e libera as habilidades
function weaponMastery(S, a, def, fx) {
  const w = S.inv.equipment.weapon; if (!w || !ITEMS[w.id]?.elem || a.party) return;
  if (a.lvl < S.prog.level - MASTERY.minLvlGap && !def.boss && !def.worldBoss && !def.regionalBoss && !def.dungeonBoss) return;
  const P = MASTERY.points, pts = def.worldBoss ? P.worldBoss : (def.boss || def.regionalBoss || def.dungeonBoss) ? P.boss : a.elite ? P.elite : P.normal;
  const before = w.mx || 0; w.mx = before + pts;
  if (!w.aw && w.mx >= MASTERY.reveal && hiddenOracle(w.uid)) {
    w.aw = 1; stat(S, 'awakened');
    fx.push({ t: 'msg', text: `✦ A sua ${ITEMS[w.id].name} desperta! Ela escondia uma condição: cada abate agora libera poderes secretos.`, cls: 'gold' }, { t: 'awaken', uid: w.uid, id: w.id }, { t: 'sound', s: 'levelup' });
  }
  if (w.aw) {
    const t0 = masteryTier(before), t1 = masteryTier(w.mx);
    if (t1 > t0) for (const sid of secretsOf(w.id)) if (SECRET_SKILLS[sid].tier === t1) fx.push({ t: 'msg', text: `✦ Maestria ${['I', 'II', 'III'][t1 - 1]}: habilidade secreta "${SECRET_SKILLS[sid].name}" liberada (tecla ${['Z', 'X', 'B'][t1 - 1]}).`, cls: 'gold' }, { t: 'secret', id: sid }, { t: 'sound', s: 'questdone' });
  }
}
function noteItem(S, id) {
  const x = S.x3; if (!x) return;
  x.coll[id] = 1;
  if (EQUIP_TYPES.includes(ITEMS[id].type) && !x.wardrobe.includes(id)) x.wardrobe.push(id);
}

// ---------------------------------------------------------------- inventário puro
export const invCount = (S, id) => S.inv.items.reduce((a, it) => a + (it && it.id === id ? it.qty : 0), 0);
export const invFree = (S) => S.inv.items.filter((x) => !x).length;
export function invFind(S, uid) {
  const i = S.inv.items.findIndex((x) => x && x.uid === uid); if (i >= 0) return { where: 'items', i, it: S.inv.items[i] };
  for (const [k, v] of Object.entries(S.inv.equipment)) if (v && v.uid === uid) return { where: 'equipment', k, it: v };
  return null;
}
// Quantos cabem (para validar antes de mexer em qualquer coisa)
export function roomFor(S, id, qty) {
  const t = ITEMS[id]; let room = 0;
  if (t.stack) { for (const it of S.inv.items) if (it && it.id === id) room += t.stack - it.qty; room += invFree(S) * t.stack; } else room = invFree(S);
  return room >= qty;
}
export function invAdd(S, id, qty, fx, rng = Math.random) {
  const t = ITEMS[id]; if (!t || qty <= 0) return 0;
  let left = qty, last = null;
  if (t.stack) for (const it of S.inv.items) { if (!left) break; if (it && it.id === id && it.qty < t.stack) { const k = Math.min(left, t.stack - it.qty); it.qty += k; left -= k; } }
  while (left > 0) {
    const i = S.inv.items.indexOf(null); if (i < 0) break;
    const k = t.stack ? Math.min(left, t.stack) : 1;
    S.inv.items[i] = makeItem(id, k, rng); left -= k; last = S.inv.items[i];
  }
  const got = qty - left;
  if (got > 0) { noteItem(S, id); fx?.push({ t: 'item', id, qty: got, rarity: t.elem && last ? last.rarity : t.rarity }); }
  if (left > 0) fx?.push({ t: 'msg', text: 'Inventário cheio! Parte dos itens foi perdida.', cls: 'red' });
  return got;
}
export function invAddInstance(S, inst, fx) {
  const i = S.inv.items.indexOf(null); if (i < 0) { fx?.push({ t: 'msg', text: 'Inventário cheio!', cls: 'red' }); return false; }
  S.inv.items[i] = inst; noteItem(S, inst.id); fx?.push({ t: 'item', id: inst.id, qty: inst.qty || 1, rarity: inst.rarity, up: inst.up, q: inst.q }); return true;
}
export function invRemove(S, id, qty) {
  for (let i = S.inv.items.length - 1; i >= 0 && qty > 0; i--) {
    const it = S.inv.items[i];
    if (it && it.id === id) { const k = Math.min(qty, it.qty); it.qty -= k; qty -= k; if (it.qty <= 0) S.inv.items[i] = null; }
  }
}
function addGold(S, n, fx) { if (!n) return; S.inv.gold = Math.max(0, Math.min(MAX_GOLD, S.inv.gold + Math.round(n))); if (n > 0) { stat(S, 'goldEarned', Math.round(n)); fx?.push({ t: 'gold', n: Math.round(n) }); } }
function addXp(S, n, fx) { n = Math.round(n); if (n <= 0 || S.prog.level >= MAX_LEVEL) return; const lv = addXpPure(S.prog, n); fx?.push({ t: 'xp', n }); for (const l of lv) fx?.push({ t: 'level', lvl: l }); }
export function randomEquip(S, level, fx, rng = Math.random) {
  const pool = Object.entries(ITEMS).filter(([, t]) => EQUIP_TYPES.includes(t.type) && t.type !== 'relic' && t.rarity !== 'lendario' && !t.set && !t.trait && (t.lvl || 1) <= level + 1 && (t.lvl || 1) >= level - 12);
  if (!pool.length) return;
  const [id, t] = pool[Math.floor(rng() * pool.length)];
  const r = rng();
  let rar = r < 0.004 && level >= 20 ? 'lendario' : r < 0.03 ? 'epico' : r < 0.18 ? 'raro' : r < 0.5 ? 'incomum' : 'comum';
  if (RARITY_ORDER.indexOf(rar) < RARITY_ORDER.indexOf(t.rarity)) rar = t.rarity;
  const inst = makeItem(id, 1, rng); inst.rarity = rar;
  const nb = RARITY_ORDER.indexOf(rar) - RARITY_ORDER.indexOf(t.rarity);
  for (let k = 0; k < nb; k++) { const a = ATTRS[Math.floor(rng() * ATTRS.length)].id; inst.bonus[a] = (inst.bonus[a] || 0) + 1 + Math.floor(rng() * (1 + Math.floor(level / 3))); }
  invAddInstance(S, inst, fx);
}
export const sellPrice = (inst) => Math.max(1, Math.floor(ITEMS[inst.id].price * 0.4 * RARITY[inst.rarity || ITEMS[inst.id].rarity].mult * (1 + 0.3 * (inst.up || 0))));
export function upgradeCost(inst) {
  const up = inst.up || 0, lvl = ITEMS[inst.id].lvl || 1;
  return { gold: Math.round(40 * (up + 1) * (1 + lvl * 0.3)), mats: [['minerio', 2 + up * 2], ...(up >= 2 ? [['cristal', up - 1]] : []), ...(up >= 4 ? [['nucleo_pedra', 1]] : [])] };
}

// ---------------------------------------------------------------- estatísticas, diárias, conquistas
export function stat(S, key, n = 1) { const s = S.x3.stats; s[key] = (s[key] || 0) + n; }
const dayKey = (now) => new Date(now).toISOString().slice(0, 10);
const weekKey = (now) => { const d = new Date(now); const day = (d.getUTCDay() + 6) % 7; const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)); return m.toISOString().slice(0, 10); };
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function pickSet(pool, n, seed) { const arr = pool.map((p, i) => [hashStr(seed + p.id + i), p]); arr.sort((a, b) => a[0] - b[0]); return arr.slice(0, n).map(([, p]) => p); }
// Renovação diária/semanal pelo relógio do SERVIDOR (UTC). O progresso só conta após a renovação.
export function refreshDailies(S, now) {
  const x = S.x3, dk = dayKey(now), wk = weekKey(now);
  if (!x.daily || x.daily.day !== dk) x.daily = { day: dk, list: pickSet(DAILY_POOL, DAILY_COUNT, 'd' + dk).map((d) => ({ id: d.id, p: 0, claimed: false })) };
  if (!x.weekly || x.weekly.week !== wk) x.weekly = { week: wk, list: pickSet(WEEKLY_POOL, WEEKLY_COUNT, 'w' + wk).map((d) => ({ id: d.id, p: 0, claimed: false })) };
}
export const dailyDef = (id) => DAILY_POOL.find((d) => d.id === id) || WEEKLY_POOL.find((d) => d.id === id);
export function dailyReward(kind, level) {
  return kind === 'daily' ? { gold: 150 + level * 35, xp: Math.round(xpToNext(level) * 0.1), items: level >= 30 ? [['po_estelar', 2]] : [['pocao_vida_g', 2]] }
    : { gold: 900 + level * 160, xp: Math.round(xpToNext(level) * 0.45), items: level >= 30 ? [['essencia_antiga', 1], ['po_estelar', 4]] : [['pocao_vida_s', 3]] };
}
function progress(S, kind, n, fx, ctx) {
  refreshDailies(S, ctx.now);
  for (const L of [S.x3.daily.list, S.x3.weekly.list]) for (const d of L) { const D = dailyDef(d.id); if (D && D.kind === kind && !d.claimed) d.p = Math.min(D.n, d.p + n); }
  fx.push({ t: 'prog', kind, n }); // consumido pelo servidor para missões de guilda/atividades
}
export function statValue(S, key) {
  const x = S.x3, st = S.state;
  switch (key) {
    case 'islands': return (st.visited || []).length;
    case 'discovered': return (st.discovered || []).length;
    case 'mapRewards': return (st.mapRewards || []).length;
    case 'secrets': return (st.discovered || []).filter((l) => LOCATIONS[l]?.secret).length;
    case 'level': return S.prog.level;
    case 'specSpent': return specSpent(S.prog);
    case 'bestiary': return Object.keys(x.beast).length;
    case 'lore': return x.lore.length;
    case 'relics': return x.relics.length;
    case 'collection': return Object.keys(x.coll).length;
    case 'mounts': return x.mounts.length;
    case 'bosses': return x.bossSet.length;
    case 'prof.max': return Math.max(...Object.values(S.prof).map((p) => p.lvl || 1));
  }
  if (key.startsWith('quest:')) return S.quests?.state?.[key.slice(6)]?.st === 'complete' ? 1 : 0;
  if (key.startsWith('visit.')) return (st.visited || []).includes(key.slice(6)) ? 1 : 0;
  if (key.startsWith('prof.')) return S.prof[key.slice(5)]?.lvl || 1;
  return x.stats[key] || 0;
}
function grantReward(S, r, fx, ctx) {
  if (!r) return;
  if (r.gold) addGold(S, r.gold, fx);
  if (r.xp) addXp(S, r.xp, fx);
  for (const [id, n] of r.items || []) if (ITEMS[id]) invAdd(S, id, n, fx, ctx.rng);
  if (r.cosmetic) { const [cat, idx] = r.cosmetic; (S.x3.cos[cat] ||= []); if (!S.x3.cos[cat].includes(idx)) { S.x3.cos[cat].push(idx); fx.push({ t: 'cosmetic', cat, idx }); } }
  if (r.title && !S.x3.titles.includes(r.title)) { S.x3.titles.push(r.title); fx.push({ t: 'title', title: r.title }); }
}
export function checkAchievements(S, fx, ctx) {
  for (let pass = 0; pass < 3; pass++) { // recompensas podem liberar outras conquistas
    let any = false;
    for (const [id, A] of Object.entries(ACHIEVEMENTS)) {
      if (S.x3.ach[id]) continue;
      if (statValue(S, A.stat) >= A.goal) { S.x3.ach[id] = ctx.now; fx.push({ t: 'ach', id }); grantReward(S, A.reward, fx, ctx); any = true; }
    }
    if (!any) break;
  }
}
export function cosmeticUnlocked(S, cat, idx) {
  const e = COSMETICS[cat]?.[idx]; if (!e) return false;
  const u = e[1]; if (!u) return true;
  if (S.x3.cos[cat]?.includes(idx)) return true;
  const [k, v] = u.split(':');
  if (k === 'ach') return !!S.x3.ach[v];
  if (k === 'relics') return S.x3.relics.length >= +v;
  if (k === 'lore') return S.x3.lore.length >= +v;
  if (k === 'level') return S.prog.level >= +v;
  if (k === 'festival') return (S.x3.stats.festival || 0) > 0;
  return false;
}
// Ilhas → criaturas que contam para a página do Bestiário
export function bestiaryIsland(type) {
  for (const [r, list] of Object.entries(SPAWNS)) if (list.some((s) => s.type === type)) return regionIsland(r);
  return null;
}
function checkBestiaryPages(S, fx, ctx) {
  for (const isl of Object.keys(BESTIARY_PAGES)) {
    if (S.x3.pages.includes(isl)) continue;
    const types = new Set(); for (const [r, list] of Object.entries(SPAWNS)) if (regionIsland(r) === isl) for (const s of list) types.add(s.type);
    if (!types.size || ![...types].every((t) => S.x3.beast[t])) continue;
    S.x3.pages.push(isl); fx.push({ t: 'msg', text: `Página do Bestiário completa: ${ISLANDS[isl].name}!`, cls: 'gold' });
    grantReward(S, BESTIARY_PAGES[isl], fx, ctx);
  }
}

// ---------------------------------------------------------------- operações
// ctx: { rng, now, pos:[x,y,z]|null, island, region, internal (servidor/cliente offline), runOpened:Set, bossDefeated, partySize }
export function ecoApply(S, op, ctx) {
  ensureX3(S); refreshDailies(S, ctx.now);
  const fx = [], a = op.a || {};
  const fail = (msg) => ({ ok: false, msg, fx: [] });
  const F = OPS[op.k]; if (!F) return fail('Operação desconhecida.');
  if (F.internal && !ctx.internal) return fail('Operação não permitida.');
  const r = F.fn(S, a, ctx, fx);
  if (r && r.ok === false) return { ok: false, msg: r.msg, fx: [] };
  checkAchievements(S, fx, ctx);
  return { ok: true, fx, res: r?.res };
}
// Posição obrigatória: sem posição conhecida (ex.: logo após entrar na região) a ação é recusada.
// 4.6: perto do porto da ilha atual (onde ficam o barqueiro e o estaleiro)
const atPort = (ctx) => { const I = ISLANDS[ctx.region]; return !!(I && I.port && !I.sea && near(ctx, I.port.x, I.port.z, 64)); };
const near = (ctx, x, z, r) => !!ctx.pos && Math.hypot(ctx.pos[0] - x, ctx.pos[2] - z) <= r;
const bad = (msg) => ({ ok: false, msg });
function questKill(S, type) {
  for (const [id, s] of Object.entries(S.quests?.state || {})) {
    const q = QUESTS[id]; if (!q || s?.st !== 'active') continue;
    q.objectives.forEach((o, i) => { if (o.type === 'kill' && o.enemy === type) { s.sk ||= []; s.sk[i] = Math.min(o.count, (s.sk[i] || 0) + 1); } });
  }
}
const OPS = {
  // ---- recompensas decididas por quem é a autoridade (servidor online / jogo offline)
  kill: { internal: true, fn(S, a, ctx, fx) {
    const def = ENEMY_TYPES[a.type]; if (!def) return bad('?');
    const factor = a.factor ?? 1, plvl = S.prog.level, rng = ctx.rng;
    const xp = Math.round(enemyXp(a.type, a.lvl, plvl) * (a.elite ? 4 : 1) * factor);
    const gold = Math.round((def.gold[0] + rng() * (def.gold[1] - def.gold[0])) * (a.elite ? 3 : 1) * factor);
    addXp(S, xp, fx); addGold(S, gold, fx);
    if (!a.party) {
      for (const dr of def.drops || []) if (rng() < dr.ch * (def.worldBoss ? Math.max(0.5, factor) : 1)) invAdd(S, dr.id, 1, fx, rng);
      if (rng() < (def.boss || def.regionalBoss || a.elite ? 0.5 : 0.045)) randomEquip(S, a.lvl, fx, rng);
      // 4.1: armas elementais também caem das criaturas (raridade sorteada ao nascer)
      if (rng() < (def.boss || def.regionalBoss || def.worldBoss ? 0.06 : a.elite ? 0.03 : 0.004)) invAdd(S, ELEM_IDS[Math.floor(rng() * ELEM_IDS.length)], 1, fx, rng);
    }
    weaponMastery(S, a, def, fx);
    const x = S.x3;
    stat(S, 'kills'); stat(S, 'kill.' + a.type);
    const first = !x.beast[a.type]; x.beast[a.type] = { k: (x.beast[a.type]?.k || 0) + 1, d: x.beast[a.type]?.d || ctx.now };
    if (first) fx.push({ t: 'beast', type: a.type });
    const big = def.boss || def.regionalBoss || def.dungeonBoss || def.worldBoss;
    if (big) { if (!x.bossSet.includes(a.type)) x.bossSet.push(a.type); progress(S, 'boss', 1, fx, ctx); }
    if (def.worldBoss) stat(S, 'worldBosses');
    if (def.dungeonBoss && DUNGEONS[ctx.region]) { stat(S, 'dungeons'); stat(S, 'dg.' + ctx.region); progress(S, 'dungeon', 1, fx, ctx); if ((ctx.partySize || 1) > 1) stat(S, 'dungeonsParty'); fx.push({ t: 'dungeonDone', region: ctx.region }); }
    if (a.lvl >= plvl - 6) progress(S, 'kill', 1, fx, ctx);
    questKill(S, a.type);
    checkBestiaryPages(S, fx, ctx);
    fx.push({ t: 'kill', type: a.type, xp, gold, share: a.share, party: !!a.party, id: a.id });
  } },
  event: { internal: true, fn(S, a, ctx, fx) {
    const r = a.reward || {}; addXp(S, r.xp, fx); addGold(S, r.gold, fx);
    for (const [id, n] of r.items || []) if (ITEMS[id]) invAdd(S, id, n, fx, ctx.rng);
    stat(S, 'events'); progress(S, 'event', 1, fx, ctx);
    fx.push({ t: 'msg', text: `Recompensa do evento: ${a.name} (+${r.xp || 0} XP)`, cls: 'gold' }, { t: 'sound', s: 'questdone' });
  } },
  stat: { internal: true, fn(S, a) { if (typeof a.key === 'string') stat(S, a.key, a.n || 1); } },
  visit: { internal: true, fn(S, a, ctx, fx) { if (ISLANDS[a.island] && !ISLANDS[a.island].sea && !S.state.visited.includes(a.island)) { S.state.visited.push(a.island); fx.push({ t: 'visit', island: a.island }); } } },
  grant: { internal: true, fn(S, a, ctx, fx) { grantReward(S, a.reward, fx, ctx); } },
  // ---- loja de NPC
  buy: { fn(S, a, ctx, fx) {
    const t = ITEMS[a.id], list = SHOPS[regionIsland(ctx.region || ctx.island)] || SHOPS.alvorecer;
    if (!t || !list.includes(a.id)) return bad('Este mercador não vende esse item.');
    const n = Math.max(1, Math.min(t.stack || 1, Math.floor(a.n || 1)));
    if (S.inv.gold < t.price * n) return bad('Ouro insuficiente');
    if (!roomFor(S, a.id, n)) return bad('Inventário cheio!');
    S.inv.gold -= t.price * n; invAdd(S, a.id, n, fx, ctx.rng); fx.push({ t: 'sound', s: 'coin' });
  } },
  sell: { fn(S, a, ctx, fx) {
    const f = invFind(S, a.uid); if (!f || f.where !== 'items') return bad('Item não encontrado.');
    const t = ITEMS[f.it.id]; if (t.type === 'quest' || t.noSell) return bad('Este item não pode ser vendido');
    const n = Math.max(1, Math.min(f.it.qty, Math.floor(a.n || 1)));
    const price = sellPrice(f.it) * n;
    f.it.qty -= n; if (f.it.qty <= 0) S.inv.items[f.i] = null;
    S.inv.gold = Math.min(MAX_GOLD, S.inv.gold + price); fx.push({ t: 'gold', n: price, quiet: true }, { t: 'sound', s: 'coin' });
  } },
  upgrade: { fn(S, a, ctx, fx) {
    const f = invFind(S, a.uid); if (!f || !EQUIP_TYPES.includes(ITEMS[f.it.id].type)) return bad('Item não encontrado.');
    const inst = f.it; if ((inst.up || 0) >= MAX_UP) return bad('Evolução máxima (+5)');
    const c = upgradeCost(inst);
    if (S.inv.gold < c.gold) return bad('Ouro insuficiente');
    for (const [id, n] of c.mats) if (invCount(S, id) < n) return bad(`Falta ${ITEMS[id].name} (${invCount(S, id)}/${n})`);
    S.inv.gold -= c.gold; for (const [id, n] of c.mats) invRemove(S, id, n);
    inst.up = (inst.up || 0) + 1;
    fx.push({ t: 'msg', text: `${ITEMS[inst.id].name} +${inst.up} evoluído!`, cls: 'gold' }, { t: 'sound', s: 'forge' }, { t: 'equip' });
  } },
  // ---- profissões
  gather: { fn(S, a, ctx, fx) {
    const n = NODES[a.node]; if (!n || n.fish) return bad('?');
    const p = S.prof[n.prof]; if (p.lvl < n.lvl) return bad(`Requer ${PROFESSIONS[n.prof].name} nível ${n.lvl}.`);
    const st = computeStats(S.inv, S.prog), rng = ctx.rng;
    const tool = toolFor(S, n.prof);
    const extra = rng() < Math.min(0.5, (p.lvl - n.lvl) * 0.04) + (tool?.extra || 0) + st.gatherBonus ? 1 : 0;
    const qty = 1 + extra + (a.node === 'wood' || a.node === 'ore' ? (rng() < 0.5 ? 1 : 0) : 0);
    if (!roomFor(S, n.item, qty)) return bad('Inventário cheio!');
    invAdd(S, n.item, qty, fx, rng); profXp(S, n.prof, n.xp * (1 + st.profXp), fx);
    stat(S, 'gathers', qty); progress(S, 'gather', qty, fx, ctx);
    fx.push({ t: 'gathered', node: a.node, item: n.item, qty });
  } },
  fish: { fn(S, a, ctx, fx) {
    const lvl = S.prof.pesca.lvl, rng = ctx.rng;
    const pool = (FISH[regionIsland(ctx.island)] || FISH.alvorecer).filter(([, req]) => lvl >= req);
    let tot = pool.reduce((s, [, , w]) => s + w, 0), r = rng() * tot, pick = pool[0][0];
    for (const [id, , w] of pool) { if ((r -= w) <= 0) { pick = id; break; } }
    if (!roomFor(S, pick, 1)) return bad('Inventário cheio!');
    invAdd(S, pick, 1, fx, rng); profXp(S, 'pesca', FISH_XP[pick] || 14, fx);
    stat(S, 'fish'); stat(S, 'gathers'); progress(S, 'fish', 1, fx, ctx);
    fx.push({ t: 'gathered', node: 'pesca', item: pick, qty: 1 }, { t: 'sound', s: 'coin' });
  } },
  craft: { fn(S, a, ctx, fx) {
    const r = RECIPES[a.recipe]; if (!r || STATIONS[a.station]?.prof !== r.prof) return bad('Receita indisponível aqui.');
    if (S.prof[r.prof].lvl < r.lvl) return bad(`Requer ${PROFESSIONS[r.prof].name} ${r.lvl}`);
    for (const [it, n] of r.in) if (invCount(S, it) < n) return bad(`Falta ${ITEMS[it].name}`);
    const [out, qty] = r.out, t = ITEMS[out], eq = EQUIP_TYPES.includes(t.type);
    if (eq ? invFree(S) < 1 : !roomFor(S, out, qty)) return bad('Inventário cheio');
    const st = computeStats(S.inv, S.prog), rng = ctx.rng, tool = toolFor(S, r.prof);
    const saved = st.traits.has('mestria') && rng() < 0.1;
    if (!saved) for (const [it, n] of r.in) invRemove(S, it, n);
    else fx.push({ t: 'msg', text: 'Maestria: nenhum material foi gasto!', cls: 'gold' });
    const lv = S.prof[r.prof].lvl - r.lvl;
    let q = 0;
    if (eq || t.type === 'consumable') { const qc = Math.min(0.6, lv * 0.025) + st.quality + (tool?.quality || 0); for (let k = 0; k < 4; k++) if (rng() < qc * (1 - k * 0.22)) q++; else break; }
    if (eq) {
      const inst = makeItem(out, 1, rng); inst.q = q;
      const order = ['comum', 'incomum', 'raro', 'epico'], base = Math.max(0, order.indexOf(inst.rarity));
      if (lv >= 6 && rng() < Math.min(0.35, lv * 0.03) && base >= 0 && base < order.length - 1) inst.rarity = order[base + 1];
      invAddInstance(S, inst, fx);
    } else invAdd(S, out, qty + (q >= 3 ? 1 : 0), fx, rng);
    if (q) fx.push({ t: 'msg', text: `Qualidade: ${QUALITY[q].name}`, cls: 'gold' });
    if (q >= 4) stat(S, 'masterwork');
    profXp(S, r.prof, r.xp * (1 + st.profXp), fx);
    stat(S, 'crafts'); stat(S, 'craft.' + a.recipe); progress(S, 'craft', 1, fx, ctx);
    fx.push({ t: 'crafted', recipe: a.recipe, item: out }, { t: 'sound', s: r.prof === 'ferraria' ? 'forge' : r.prof === 'alquimia' ? 'potion' : 'gather' });
  } },
  enchant: { fn(S, a, ctx, fx) {
    const f = invFind(S, a.uid); if (!f) return bad('Item não encontrado.');
    const E = ENCHANTS[a.ench], t = ITEMS[f.it.id]; if (!E || !E.slots.includes(t.type)) return bad('Este encanto não serve para esse item.');
    const tier = Math.max(1, Math.min(3, Math.floor(a.tier || 1))), lvl = S.prof.encantamento.lvl;
    if (lvl < ENCHANT_TIER_LEVEL[tier - 1]) return bad(`Requer Encantamento nível ${ENCHANT_TIER_LEVEL[tier - 1]}.`);
    const c = ENCHANT_COST[tier - 1];
    if (S.inv.gold < c.gold) return bad('Ouro insuficiente');
    for (const [id, n] of c.mats) if (invCount(S, id) < n) return bad(`Falta ${ITEMS[id].name} (${invCount(S, id)}/${n})`);
    const tool = toolFor(S, 'encantamento'), rng = ctx.rng;
    S.inv.gold -= c.gold;
    if (tool?.save && rng() < tool.save) fx.push({ t: 'msg', text: 'Pena do Encantador: materiais preservados!', cls: 'gold' });
    else for (const [id, n] of c.mats) invRemove(S, id, n);
    const had = f.it.ench; f.it.ench = { id: a.ench, t: tier }; // um encanto por item: substitui o anterior
    profXp(S, 'encantamento', ENCHANT_XP[tier - 1], fx); stat(S, 'enchants');
    fx.push({ t: 'msg', text: `${t.name}: ${E.name} ${'I'.repeat(tier)}${had ? ' (substituiu o encanto anterior)' : ''}`, cls: 'gold' }, { t: 'sound', s: 'magic' }, { t: 'equip' });
  } },
  // ---- mundo
  chest: { fn(S, a, ctx, fx) {
    const dg = DUNGEONS[ctx.region];
    const c = dg ? dg.chests.find((x) => x.id === a.id) : (CHESTS[a.id]?.island === regionIsland(ctx.region) ? CHESTS[a.id] : null);
    if (!c) return bad('Baú inválido.');
    const cp = c.x != null ? [c.x, c.z] : CHEST_POS[a.id];
    if (!cp || !ctx.pos || !near(ctx, cp[0], cp[1], 10)) return bad('Longe demais do baú.');
    if (c.needs && !ctx.dgFlags?.[c.needs]) return bad('O baú ainda está oculto por magia.');
    if (c.perRun) { if (!ctx.runOpened || ctx.runOpened.has(a.id)) return bad('Baú já aberto nesta incursão.'); }
    else if (S.state.opened.includes(a.id)) return bad('Baú já aberto.');
    if (c.afterBoss && !ctx.bossDefeated) return bad('Uma força mantém o baú selado.');
    if (c.perRun) ctx.runOpened.add(a.id); else S.state.opened.push(a.id);
    // 4.4: Provação personalizada — a recompensa cresce com a dificuldade escolhida (validada pelo servidor)
    const tr = dg?.trial && c.trial ? sanitizeTrial(ctx.trial || {}) : null, mul = tr ? trialReward(tr) : 1;
    addGold(S, Math.round(c.gold * mul), fx);
    for (const [id, q] of c.loot) if (!c.lootCh || ITEMS[id].type !== 'weapon' || ctx.rng() < c.lootCh * Math.min(2, mul)) invAdd(S, id, ITEMS[id].stack ? Math.max(1, Math.round(q * mul)) : q, fx, ctx.rng);
    if (c.rich && c.perRun) randomEquip(S, Math.max(10, S.prog.level), fx, ctx.rng);
    if (tr && c.afterBoss) { invAdd(S, 'emblema_heroi', trialEmblems(tr), fx, ctx.rng); stat(S, 'trials'); if (tr.tier >= 5) stat(S, 'trialsT5'); }
    stat(S, 'chests');
    fx.push({ t: 'chest', id: a.id, rich: !!c.rich }, { t: 'sound', s: 'chest' });
  } },
  // 4.4: troca de Emblemas do Herói com Brom (Nexus)
  exchange: { fn(S, a, ctx, fx) {
    const X = EXCHANGE[a.id]; if (!X || !ITEMS[X.item]) return bad('Troca inválida.');
    if (regionIsland(ctx.region || ctx.island) !== 'nexus') return bad('Trocas só no Nexus dos Heróis.');
    const have = invCount(S, 'emblema_heroi'); if (have < X.cost) return bad(`Emblemas insuficientes (${have}/${X.cost}).`);
    if (!roomFor(S, X.item, X.n)) return bad('Inventário cheio!');
    invRemove(S, 'emblema_heroi', X.cost); invAdd(S, X.item, X.n, fx, ctx.rng); stat(S, 'exchanges');
    fx.push({ t: 'sound', s: 'coin' }, { t: 'msg', text: `Troca feita: ${ITEMS[X.item].name} ×${X.n} por ${X.cost} Emblemas.`, cls: 'gold' });
  } },
  // 4.4: Coliseu dos Ecos — gasta um Selo de Desafio e invoca um campeão (o servidor cria a criatura)
  challenge: { fn(S, a, ctx, fx) {
    const E = ENEMY_TYPES[a.id]; if (!E || !E.challenge) return bad('Campeão desconhecido.');
    if (ctx.region !== 'nexus' || !near(ctx, COLISEUM.x, COLISEUM.z, COLISEUM.r + 14)) return bad('Vá até o Coliseu dos Ecos.');
    if (ctx.chalBusy) return bad('Já há um campeão na arena. Derrote-o primeiro!');
    if (invCount(S, 'selo_desafio') < 1) return bad('Você precisa de um Selo de Desafio (troque com Brom ou derrote chefes).');
    invRemove(S, 'selo_desafio', 1); stat(S, 'challenges');
    fx.push({ t: 'challenge', id: a.id }, { t: 'sound', s: 'bossroar' });
  } },
  discover: { fn(S, a, ctx, fx) {
    const L = LOCATIONS[a.loc]; if (!L || L.island !== ctx.island) return bad('?');
    if (S.state.discovered.includes(a.loc)) return bad('Já descoberto.');
    if (!near(ctx, L.x, L.z, L.r + 10)) return bad('Longe demais.');
    S.state.discovered.push(a.loc);
    addXp(S, L.secret ? 90 : a.loc === 'vila' ? 0 : 25, fx);
    if (isNight(ctx.now / 1000)) stat(S, 'nightDiscover');
    fx.push({ t: 'discover', loc: a.loc, secret: !!L.secret });
    const ids = Object.keys(LOCATIONS).filter((k) => LOCATIONS[k].island === L.island);
    if (ids.every((k) => S.state.discovered.includes(k)) && !S.state.mapRewards.includes(L.island)) {
      S.state.mapRewards.push(L.island); fx.push({ t: 'mapDone', island: L.island });
      grantReward(S, ISLANDS[L.island].mapReward, fx, ctx);
    }
  } },
  lore: { fn(S, a, ctx, fx) {
    const L = LORE[a.id]; if (!L || L.island !== ctx.island) return bad('?');
    if (S.x3.lore.includes(a.id)) return bad('Já registrado no diário.');
    if (!near(ctx, L.x, L.z, 9)) return bad('Longe demais.');
    S.x3.lore.push(a.id); addXp(S, 40 + S.prog.level * 6, fx); progress(S, 'lore', 1, fx, ctx);
    fx.push({ t: 'lore', id: a.id });
    if (L.relic && !S.x3.relics.includes(L.relic)) {
      S.x3.relics.push(L.relic); fx.push({ t: 'msg', text: `Relíquia adicionada à coleção: ${L.title}`, cls: 'gold' });
      for (const R of RELIC_REWARDS) if (S.x3.relics.length === R.n) grantReward(S, R, fx, ctx);
    }
  } },
  pickup: { fn(S, a, ctx, fx) {
    const t = ITEMS[a.item]; if (!t || t.type !== 'quest') return bad('?');
    const need = Object.entries(S.quests.state).some(([id, s]) => s.st === 'active' && QUESTS[id]?.objectives.some((o) => o.type === 'find' && o.item === a.item));
    if (!need || invCount(S, a.item) > 0) return bad('Você não precisa disso agora.');
    invAdd(S, a.item, 1, fx, ctx.rng); fx.push({ t: 'found', item: a.item });
  } },
  // ---- missões (o progresso de abate/conversa é do navegador; o resto é conferido aqui)
  // 4.0: aceitar missão e conversar com NPC são registrados por quem é a autoridade (servidor online)
  qaccept: { fn(S, a, ctx, fx) {
    const q = QUESTS[a.id]; if (!q) return bad('Missão desconhecida.');
    S.quests ||= { state: {}, tracked: null }; S.quests.state ||= {};
    if (S.quests.state[a.id]) return bad('Missão já aceita.');
    if (q.minLevel && S.prog.level < q.minLevel) return bad(`Requer nível ${q.minLevel}.`);
    for (const r of q.requires || []) if (S.quests.state[r]?.st !== 'complete') return bad('Requisitos não cumpridos.');
    const z = q.objectives.map(() => 0);
    S.quests.state[a.id] = { st: 'active', prog: z.slice(), sk: z.slice(), tk: z.slice(), at: ctx.now };
    S.quests.tracked = a.id; S.quests.v4 = 1;
    fx.push({ t: 'qaccept', id: a.id });
  } },
  talk: { fn(S, a, ctx, fx) {
    let n = 0;
    for (const [id, s] of Object.entries(S.quests?.state || {})) {
      const q = QUESTS[id]; if (!q || s?.st !== 'active') continue;
      q.objectives.forEach((o, i) => { if (o.type === 'talk' && o.npc === a.npc) { s.tk ||= []; s.tk[i] = 1; n++; } });
    }
    if (!n) return bad('Nada a registrar.');
  } },
  // 4.0: escolha de diálogo da campanha. Uma vez por missão; a recompensa (quando há) vem daqui, não do navegador.
  choice: { fn(S, a, ctx, fx) {
    const q = QUESTS[a.id], s = S.quests?.state?.[a.id]; if (!q?.choice || !s || s.st !== 'active') return bad('Nada a responder agora.');
    if (S.x3.story.choices[a.id]) return bad('Você já respondeu.');
    const o = q.choice.opts.find((x) => x.id === a.opt); if (!o) return bad('Resposta inválida.');
    S.x3.story.choices[a.id] = o.id;
    if (o.reward?.gold) addGold(S, o.reward.gold, fx);
    for (const [it, n] of o.reward?.items || []) invAdd(S, it, n, fx, ctx.rng);
    fx.push({ t: 'choice', id: a.id, opt: o.id });
  } },
  quest: { fn(S, a, ctx, fx) {
    const q = QUESTS[a.id], s = S.quests.state[a.id]; if (!q || !s || s.st !== 'active') return bad('Missão não está ativa.');
    if (q.choice && !S.x3.story.choices[a.id]) return bad('Responda primeiro à pergunta da missão.');
    if (q.minLevel && S.prog.level < q.minLevel) return bad(`Requer nível ${q.minLevel}.`);
    for (const r of q.requires || []) if (S.quests.state[r]?.st !== 'complete') return bad('Requisitos não cumpridos.');
    for (const [i, o] of q.objectives.entries()) {
      const need = o.type === 'kill' || o.type === 'collect' || o.type === 'craft' ? o.count : o.type === 'explore' ? o.locations.length : o.type === 'lore' ? (o.ids?.length || o.count || 1) : 1;
      if (o.type === 'collect' && invCount(S, o.item) < o.count) return bad(`Falta ${ITEMS[o.item].name}.`);
      if (o.type === 'find' && invCount(S, o.item) < 1) return bad(`Falta ${ITEMS[o.item].name}.`);
      if (o.type === 'explore' && o.locations.some((l) => !S.state.discovered.includes(l))) return bad('Locais ainda não explorados.');
      if (o.type === 'lore' && (o.ids ? o.ids.some((l) => !S.x3.lore.includes(l)) : S.x3.lore.filter((l) => !o.island || LORE[l].island === o.island).length < need)) return bad('Descobertas ainda não registradas.');
      if (o.type === 'kill' && ((s.sk?.[i] || 0) < need || (S.x3.stats['kill.' + o.enemy] || 0) < Math.min(need, 1))) return bad('Objetivos incompletos.');
      if (o.type === 'craft' && (S.x3.stats['craft.' + o.recipe] || 0) < need) return bad('Objetivos incompletos.');
      if (o.type === 'talk' && !(s.tk?.[i] >= 1)) return bad('Objetivos incompletos.');
    }
    for (const o of q.objectives) if (o.type === 'collect') invRemove(S, o.item, o.count);
    for (const o of q.objectives) if (o.type === 'find') invRemove(S, o.item, 1);
    s.st = 'complete'; s.at = ctx.now;
    const r = q.reward || {};
    addGold(S, r.gold, fx); for (const [it, n] of r.items || []) invAdd(S, it, n, fx, ctx.rng);
    if (r.skillPoints) { S.prog.skillPoints = (S.prog.skillPoints || 0) + r.skillPoints; fx.push({ t: 'msg', text: `+${r.skillPoints} ponto de habilidade!`, cls: 'gold' }); }
    if (r.specPoints) { S.prog.specBonus = (S.prog.specBonus || 0) + r.specPoints; fx.push({ t: 'msg', text: `+${r.specPoints} ponto de especialização!`, cls: 'gold' }); }
    addXp(S, r.xp, fx);
    stat(S, 'quests'); progress(S, 'quest', 1, fx, ctx);
    fx.push({ t: 'questDone', id: a.id }, { t: 'sound', s: 'questdone' });
  } },
  // ---- itens especiais
  use: { fn(S, a, ctx, fx) {
    const f = invFind(S, a.uid); if (!f || f.where !== 'items') return bad('Item não encontrado.');
    const t = ITEMS[f.it.id];
    if (t.lvl && S.prog.level < t.lvl && t.type === 'mount') return bad(`Requer nível ${t.lvl}`);
    if (t.type === 'mount') {
      if (S.x3.mounts.includes(t.mount)) return bad('Você já conhece essa montaria.');
      S.x3.mounts.push(t.mount); if (!S.x3.mount) S.x3.mount = t.mount;
      fx.push({ t: 'msg', text: `Montaria aprendida: ${MOUNTS[t.mount].name}! (tecla V ou botão 🐎)`, cls: 'gold' }, { t: 'sound', s: 'learn' }, { t: 'mount', id: t.mount });
    } else if (t.use === 'respec') {
      if (!specSpent(S.prog)) return bad('Nenhum ponto de especialização gasto.');
      S.prog.spec = {}; fx.push({ t: 'msg', text: 'Especializações redefinidas. Redistribua seus pontos.', cls: 'gold' }, { t: 'sound', s: 'learn' }, { t: 'equip' });
    } else if (t.type === 'consumable') {
      if (t.buff) S.x3.buffs[t.buff.id] = { ...t.buff, until: ctx.now + t.buff.dur * 1000 };
      fx.push({ t: 'use', id: f.it.id });
    } else return bad('Este item não pode ser usado.');
    f.it.qty--; if (f.it.qty <= 0) S.inv.items[f.i] = null;
  } },
  spec: { fn(S, a, ctx, fx) { const c = canSpec(S.prog, a.node); if (!c.ok) return bad(c.why); S.prog.spec[a.node] = (S.prog.spec[a.node] || 0) + 1; fx.push({ t: 'equip' }, { t: 'sound', s: 'learn' }); } },
  respecNpc: { fn(S, a, ctx, fx) {
    const cost = 500 + S.prog.level * 60; if (!specSpent(S.prog)) return bad('Nenhum ponto gasto.');
    if (S.inv.gold < cost) return bad(`Custa ${cost} de ouro.`);
    S.inv.gold -= cost; S.prog.spec = {}; fx.push({ t: 'msg', text: `Especializações redefinidas (−${cost} ouro).`, cls: 'gold' }, { t: 'equip' });
  } },
  daily: { fn(S, a, ctx, fx) {
    const L = a.kind === 'weekly' ? S.x3.weekly.list : S.x3.daily.list, d = L.find((x) => x.id === a.id), D = d && dailyDef(d.id);
    if (!d || d.claimed) return bad('Nada a receber.');
    if (d.p < D.n) return bad('Ainda não concluída.');
    d.claimed = true; stat(S, a.kind === 'weekly' ? 'weeklies' : 'dailies');
    grantReward(S, dailyReward(a.kind === 'weekly' ? 'weekly' : 'daily', S.prog.level), fx, ctx);
    fx.push({ t: 'msg', text: `${a.kind === 'weekly' ? 'Semanal' : 'Diária'} concluída: ${D.name}`, cls: 'gold' }, { t: 'sound', s: 'questdone' });
  } },
  festival: { fn(S, a, ctx, fx) {
    const w = calendarWindow('lanternas', ctx.now); if (!w.active) return bad('O Festival das Lanternas não está acontecendo agora.');
    if (S.x3.fest === w.start) return bad('Você já acendeu sua lanterna neste festival.');
    S.x3.fest = w.start; stat(S, 'festival');
    grantReward(S, { gold: 200 + S.prog.level * 20, xp: Math.round(xpToNext(S.prog.level) * 0.05) }, fx, ctx);
    fx.push({ t: 'msg', text: 'Sua lanterna brilha no céu do arquipélago!', cls: 'gold' });
  } },
  // ---- aparência (sem efeito em combate) — validada contra os desbloqueios
  appearance: { fn(S, a, ctx, fx) {
    const ap = a.app || {}, out = {};
    for (const [k, list] of Object.entries({ skin: 8, hairColor: COSMETICS.hairColor.length, hairStyle: COSMETICS.hairStyle.length, outfit: COSMETICS.outfit.length, face: COSMETICS.face.length, hat: COSMETICS.hat.length, cape: COSMETICS.cape.length, mask: COSMETICS.mask.length, accessory: COSMETICS.accessory.length, fx: COSMETICS.fx.length })) {
      const v = Math.floor(ap[k] || 0); if (v < 0 || v >= list) return bad('Opção inválida.');
      if (k !== 'skin' && !cosmeticUnlocked(S, k, v)) return bad('Opção ainda bloqueada.');
      out[k] = v;
    }
    // 4.11: corpo e cores do modelo de teste (índices da paleta; fora dela volta ao padrão)
    S.x3.look = { ...out, ...cleanHeroLook(ap) }; fx.push({ t: 'look' });
  } },
  // 4.2: personagens criados antes das raças escolhem a raça uma única vez (os novos já nascem com ela)
  // 4.13: humanos criados antes da 4.13 também escolhem uma única vez (podem continuar humanos)
  race: { fn(S, a, ctx, fx) {
    if (!racePickable(S.prog)) return bad('A raça já foi escolhida.');
    if (typeof a.race !== 'string' || !Object.prototype.hasOwnProperty.call(RACES, a.race)) return bad('Raça inválida.');
    S.prog.race = a.race; S.prog.racePicked = true; fx.push({ t: 'look' }, { t: 'msg', text: `Agora você é ${RACES[a.race].name}!`, cls: 'gold' });
  } },
  // ---- inventário: descartar e ordenar feitos aqui (no servidor quando online), nunca pelo salvamento
  discard: { fn(S, a) {
    const i = S.inv.items.findIndex((x) => x && x.uid === a.uid); if (i < 0) return bad('Item não encontrado.');
    const it = S.inv.items[i]; if (ITEMS[it.id].type === 'quest') return bad('Itens de missão não podem ser descartados');
    const n = Math.floor(a.qty || it.qty);
    if (n >= it.qty) S.inv.items[i] = null; else if (n > 0) it.qty -= n; else return bad('?');
  } },
  sort: { fn(S) {
    const merged = [];
    for (const it of S.inv.items.filter(Boolean)) {
      const t = ITEMS[it.id], ex = t.stack && merged.find((m) => m.id === it.id && m.qty < t.stack && (m.q || 0) === (it.q || 0));
      if (ex) { const k = Math.min(it.qty, t.stack - ex.qty); ex.qty += k; it.qty -= k; if (it.qty > 0) merged.push(it); } else merged.push(it);
    }
    const TO = { weapon: 0, helmet: 1, armor: 2, gloves: 2.2, legs: 2.4, boots: 2.6, ring: 3, amulet: 3.3, relic: 3.6, consumable: 4, mount: 4.5, material: 5, quest: 6 };
    const rk = (x) => RARITY_ORDER.indexOf(x.rarity || ITEMS[x.id].rarity);
    merged.sort((a, b) => ((TO[ITEMS[a.id].type] ?? 5) - (TO[ITEMS[b.id].type] ?? 5)) || (rk(b) - rk(a)) || ITEMS[a.id].name.localeCompare(ITEMS[b.id].name));
    S.inv.items = new Array(INV_SLOTS).fill(null); merged.forEach((m, i) => (S.inv.items[i] = m));
  } },
  transmog: { fn(S, a, ctx, fx) {
    if (!EQUIP_TYPES.includes(a.slot)) return bad('?');
    if (a.id == null) { delete S.x3.tmog[a.slot]; fx.push({ t: 'look' }); return; }
    if (!S.x3.wardrobe.includes(a.id) || ITEMS[a.id]?.type !== a.slot) return bad('Aparência não está no seu guarda-roupa.');
    S.x3.tmog[a.slot] = a.id; fx.push({ t: 'look' });
  } },
  // ---- 4.6: barcos (comprados e personalizados no porto, com o barqueiro)
  boatBuy: { fn(S, a, ctx, fx) {
    if (!atPort(ctx)) return bad('Fale com o barqueiro, no porto.');
    const id = a.id, B = id === 'custom' ? { name: 'Barco Personalizado', price: CUSTOM_PRICE, lvl: 5 } : BOATS[id];
    if (!B) return bad('Barco desconhecido.');
    if (S.x3.boats.includes(id)) return bad('Você já tem esse barco.');
    if (S.prog.level < B.lvl) return bad(`Requer nível ${B.lvl}.`);
    if (S.inv.gold < B.price) return bad('Ouro insuficiente');
    S.inv.gold -= B.price; S.x3.boats.push(id); S.x3.boat = id;
    if (id === 'custom' && !S.x3.boatCfg) S.x3.boatCfg = CUSTOM_DEFAULT;
    stat(S, 'boats');
    fx.push({ t: 'msg', text: `${B.name} é seu! Fale com o barqueiro e escolha "Zarpar com meu barco".`, cls: 'gold' }, { t: 'sound', s: 'coin' }, { t: 'boat' });
  } },
  boatSet: { fn(S, a, ctx, fx) { if (!S.x3.boats.includes(a.id)) return bad('Você não tem esse barco.'); S.x3.boat = a.id; fx.push({ t: 'boat' }); } },
  boatCustom: { fn(S, a, ctx, fx) {
    if (!S.x3.boats.includes('custom')) return bad('Compre antes o barco personalizado.');
    if (!atPort(ctx)) return bad('Fale com o barqueiro, no porto.');
    if (!validCfg(a.cfg)) return bad('Configuração inválida.');
    const cur = S.x3.boatCfg || CUSTOM_DEFAULT; if (cur === a.cfg) return bad('Nada mudou.');
    const h = HULLS[parseBoatCfg(a.cfg).hull]; if (S.prog.level < h.lvl) return bad(`${h.name}: requer nível ${h.lvl}.`);
    const cost = customCost(cur, a.cfg);
    if (S.inv.gold < cost) return bad(`Custa ${cost} de ouro.`);
    S.inv.gold -= cost; S.x3.boatCfg = a.cfg; S.x3.boat = 'custom';
    fx.push({ t: 'msg', text: cost ? `Estaleiro: barco reformado por ${cost} de ouro.` : 'Barco reformado.', cls: 'gold' }, { t: 'sound', s: 'coin' }, { t: 'boat' });
  } },
  mountSet: { fn(S, a, ctx, fx) { if (a.id != null && !S.x3.mounts.includes(a.id)) return bad('Montaria desconhecida.'); S.x3.mount = a.id; } },
  // Segredos que dão pontos (o servidor guarda que já foi usado)
  shrine: { fn(S, a, ctx, fx) {
    const SH = SHRINES[a.id];
    if (!SH || ctx.island !== SH.island) return bad('?');
    if (SH.x != null && !near(ctx, SH.x, SH.z, 8)) return bad('Longe demais.');
    const used = (S.x3.shrines ||= []); if (used.includes(a.id)) return bad('Você já recebeu esta bênção.');
    used.push(a.id); grantShrine(S, SH); S.state.flags[a.id] = true;
    fx.push({ t: 'msg', text: SH.text, cls: 'gold' }, { t: 'sound', s: 'levelup' });
  } },
  // Derrota: perde 10% do ouro (operação sem argumentos — só pode tirar ouro do próprio personagem)
  death: { fn(S, a, ctx, fx) { const lost = Math.floor(S.inv.gold * 0.1); S.inv.gold -= lost; stat(S, 'deaths'); if (lost) fx.push({ t: 'msg', text: `Você perdeu ${lost} de ouro.`, cls: 'red' }); } },
  title: { fn(S, a) { if (a.title != null && !S.x3.titles.includes(a.title)) return bad('Título não conquistado.'); S.x3.title = a.title; } },
};
function profXp(S, p, n, fx) {
  const d = S.prof[p]; if (!d || d.lvl >= PROF_MAX) return;
  d.xp += Math.round(n);
  while (d.lvl < PROF_MAX && d.xp >= profXpToNext(d.lvl)) { d.xp -= profXpToNext(d.lvl); d.lvl++; fx.push({ t: 'prof', p, lvl: d.lvl }); }
  if (d.lvl >= PROF_MAX) d.xp = 0;
}
function toolFor(S, prof) {
  let best = null;
  for (const it of S.inv.items) if (it && ITEMS[it.id].type === 'tool' && ITEMS[it.id].prof === prof) best = ITEMS[it.id].tool;
  return best;
}

// ---------------------------------------------------------------- calendário (horário do servidor, UTC)
export function calendarWindow(id, now) {
  const E = SPECIAL_EVENTS[id]; const min = Math.floor(now / 60000);
  const d = new Date(now), dow = d.getUTCDay();
  if (E.weekend && (dow === 0 || dow === 6)) { const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); return { active: true, start, end: start + 86400e3 }; }
  const k = Math.floor((min - E.offset) / E.every), start = (k * E.every + E.offset) * 60000;
  const end = start + E.dur * 60000;
  return { active: now >= start && now < end, start, end, next: now < end ? start : start + E.every * 60000 };
}
export function scheduleNext(def, now) {
  const min = Math.floor(now / 60000), k = Math.floor((min - def.offset) / def.every);
  const start = (k * def.every + def.offset) * 60000, end = start + def.dur * 60000;
  return now < end ? { active: now >= start, start, end } : { active: false, start: start + def.every * 60000, end: end + def.every * 60000 };
}

// ---------------------------------------------------------------- validação de saves (servidor)
// Junta o que o navegador pode decidir (posição, organização do inventário, atributos gastos, barra
// de habilidades, progresso de missões em andamento) com o que só o servidor decide (ouro, XP, nível,
// itens, profissões, conquistas, coleções, missões concluídas, locais, baús).
export function mergeClientState(srv, cli, questSP) {
  ensureX3(srv);
  const out = { ...srv };
  // posição e estado volátil
  for (const k of ['region', 'pos', 'aboard', 'hp', 'energy', 'playtime', 'savedAt', 'skillBar', 'created']) if (cli[k] !== undefined) out[k] = cli[k];
  // inventário: só reorganizar, equipar ou diminuir (consumir/descartar). Nada novo, nada maior.
  out.inv = mergeInv(srv.inv, cli.inv, srv.prog?.level || 1);
  // progresso: atributos e habilidades gastos, validados contra o que o nível permite
  const P = { ...srv.prog }, cp = cli.prog || {};
  const lvl = P.level;
  const base = {}; let sum = 0;
  for (const a of ATTRS) { base[a.id] = Math.max(5, Math.min(200, Math.floor(cp.base?.[a.id] ?? P.base?.[a.id] ?? 5))); sum += base[a.id]; }
  const earnedA = 30 + 4 * (lvl - 1) + (P.bonusAttr || 0), cliAttrPts = Math.max(0, Math.floor(cp.attrPoints ?? 0));
  if (sum + cliAttrPts <= earnedA && sum >= 30) { P.base = base; P.attrPoints = earnedA - sum; }
  const skills = {}; let spent = 0;
  for (const [id, r] of Object.entries(cp.skills || {})) { const n = Math.max(0, Math.min(5, Math.floor(r) || 0)); if (n) { skills[id] = n; spent += n; } }
  const earnedS = 1 + (lvl - 1) + questSP + (P.bonusSkill || 0);
  if (spent <= earnedS) { P.skills = skills; P.skillPoints = earnedS - spent; }
  if (Array.isArray(cp.skillBar)) P.skillBar = cp.skillBar.slice(0, 4).map((x) => (typeof x === 'string' ? x.slice(0, 30) : null));
  out.prog = P;
  // missões: o navegador acompanha o progresso das ativas; concluídas só pelo servidor
  const qs = { ...(srv.quests?.state || {}) };
  // 4.0: missões só passam a existir pela operação 'qaccept'; abates (sk) e conversas (tk) são do servidor
  for (const [id, s] of Object.entries(cli.quests?.state || {})) {
    const sv = qs[id];
    if (!QUESTS[id] || !sv || sv.st !== 'active' || !s || s.st !== 'active') continue;
    qs[id] = { ...sv, prog: (Array.isArray(s.prog) ? s.prog : []).slice(0, 8).map((v) => Math.max(0, Math.min(999, Math.floor(v) || 0))) };
  }
  out.quests = { state: qs, tracked: typeof cli.quests?.tracked === 'string' ? cli.quests.tracked : null, v4: 1 };
  out.state = { ...(cli.state || {}), ...pickKeys(srv.state, ['opened', 'discovered', 'visited', 'mapRewards']) };
  out.state.markers = Array.isArray(cli.state?.markers) ? cli.state.markers.slice(0, 30).map((m) => ({ i: String(m.i || '').slice(0, 12), x: +m.x || 0, z: +m.z || 0, c: +m.c || 0 })) : (srv.state.markers || []);
  out.prof = srv.prof; out.x3 = srv.x3;
  return out;
}
const pickKeys = (o, keys) => Object.fromEntries(keys.map((k) => [k, o?.[k] || []]));
// 4.2: o SERVIDOR é o dono do inventário de cada jogador. O navegador só informa a ARRUMAÇÃO
// (em que espaço fica cada item e o que está equipado). Quantidades são sempre as do servidor e
// nenhum item some por causa do salvamento: o que o navegador não listar volta para um espaço livre.
// Tirar itens do inventário só por operações do servidor (usar, vender, descartar, ordenar, trocar…).
export function mergeInv(sv, cv, level = 99) {
  const have = new Map();
  for (const it of [...sv.items, ...Object.values(sv.equipment)]) if (it) have.set(it.uid, it);
  const used = new Set(), out = { items: new Array(INV_SLOTS).fill(null), equipment: { weapon: null, helmet: null, armor: null, ring: null, amulet: null, relic: null, gloves: null, legs: null, boots: null }, gold: sv.gold };
  const take = (c) => {
    if (!c || typeof c !== 'object') return null;
    const s = have.get(c.uid); if (!s || used.has(c.uid)) return null;
    used.add(c.uid);
    return { ...s }; // quantidade e atributos: sempre os do servidor
  };
  (Array.isArray(cv?.items) ? cv.items : []).slice(0, INV_SLOTS).forEach((c, i) => { out.items[i] = take(c); });
  for (const k of Object.keys(out.equipment)) {
    const it = take(cv?.equipment?.[k]); if (!it) continue;
    const t = ITEMS[it.id];
    if (t.type !== k || (t.lvl || 1) > level) { used.delete(it.uid); continue; } // não pode ir nesse espaço: volta abaixo
    out.equipment[k] = it;
  }
  // tudo que o navegador "esqueceu" volta: primeiro ao espaço de equipamento onde estava, depois a um espaço livre
  for (const [k, it] of Object.entries(sv.equipment)) if (it && !used.has(it.uid) && !out.equipment[k]) { out.equipment[k] = { ...it }; used.add(it.uid); }
  for (const it of have.values()) {
    if (used.has(it.uid)) continue;
    const j = out.items.indexOf(null);
    if (j < 0) return JSON.parse(JSON.stringify(sv)); // sem espaço para devolver: ignora a arrumação do navegador
    out.items[j] = { ...it }; used.add(it.uid);
  }
  return out;
}
// Mesmo conteúdo (ids, quantidades e itens), ignorando a arrumação
export function invSig(inv) {
  const l = []; for (const it of [...(inv?.items || []), ...Object.values(inv?.equipment || {})]) if (it) l.push(it.uid + ':' + it.qty);
  return l.sort().join('|') + '#' + (inv?.gold ?? 0);
}
