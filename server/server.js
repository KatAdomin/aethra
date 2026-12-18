// =====================================================================================
//  Servidor de Aethra — Crônicas do Arquipélago (Atualização 3.0 — O Despertar do Mundo)
//  WebSocket + persistência atômica (arquivo JSON ou PostgreSQL via DATABASE_URL) + cópias por hora.
//  Uso: npm install && npm start · Variáveis: PORT (8080), DATA_DIR (./data), TICK_MS (100), DATABASE_URL (opcional)
//
//  AUTORITATIVO no servidor (o navegador apenas pede; o servidor decide e confirma):
//   • contas (scrypt + sal), sessões (só o hash do token é guardado), reconexão segura
//   • TODA a economia e progressão: ouro, XP, níveis, itens, recompensas de criaturas, baús,
//     missões concluídas, coleta, pesca, produção, qualidade, encantamentos, lojas de NPC,
//     conquistas, bestiário, diário de descobertas, relíquias, montarias, cosméticos,
//     diárias/semanais (renovação pelo relógio do servidor), especializações
//   • dano em criaturas: o navegador informa QUAL golpe acertou QUAL criatura; o servidor calcula
//     dano, crítico, resistência elemental, estados (queimadura, congelamento, lentidão, veneno,
//     atordoamento), interrupções, tempos de recarga e esquiva/bloqueio perfeitos
//   • grupos, guildas (níveis, cofre com registro, cargos e permissões, missões), chat, troca,
//     mercado (custódia + histórico), correio (anexos em custódia), chefes mundiais com agenda,
//     eventos dinâmicos e especiais, rankings, calendário
//  Ainda decidido no navegador (limitação conhecida): o dano que o JOGADOR recebe das criaturas
//  e a movimentação das criaturas (simuladas pelo cliente "controlador" de cada região).
// =====================================================================================
import { WebSocketServer } from 'ws';
import crypto from 'node:crypto';
import http from 'node:http';
import { openStore } from './store.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ITEMS, ENEMY_TYPES, SPAWNS, ISLANDS, DUNGEONS, WORLD_EVENTS, RARITY, SKILLS, QUESTS, MAX_LEVEL, enemyScale, regionIsland,
  WORLD_BOSSES, WB_MIN_SHARE, WB_MIN_HITS, SPECIAL_EVENTS, MAIL, MARKET_DAYS, GUILD_RANKS, GUILD_DEFAULT_PERMS, GUILD_LEVELS, GUILD_MISSION_POOL,
  GUILD_MISSION_COUNT, GUILD_EMBLEMS, GUILD_ACHIEVEMENTS, guildBankSlots, guildMaxMembers, MOUNT_BLOCKED_REGIONS, MOUNTS, COSMETICS, ACHIEVEMENTS,
  sanitizeTrial, trialSpawns, trialKey, COLISEUM, EMOTES, LFG, LFG_ACTS } from '../js/data.js';
import { setHiddenOracle } from '../js/eco.js';
import { ecoApply, ensureX3, newCharacter, remapOldAppearance, mergeClientState, mergeInv, invSig, scheduleNext, calendarWindow, invFind, invFree, statValue } from '../js/eco.js';
import { EQUIP_KEYS, gearTrigger, computeStats, computeHit, kitFor, SKILL_DMG, dotDps, specSpent, mainSpec, moveSkill } from '../js/rules.js';
import { validRace } from '../js/content/races.js';
import { cleanHeroLook, HERO_LOOK_DEFAULT } from '../js/content/heroLook.js';
import { SECRET_SKILLS, BRUSH, MASTERY, classifyTrail, TRAIL_WALL } from '../js/content/elemental.js';
import { normMove } from '../js/content/kits.js';
import { SEA_REGION, SKY_ISLAND, WHIRLPOOL, WHIRL_EXIT, validCfg, boatCfgOf, seatsOf, hullOf } from '../js/content/boats.js';
import { ARCHI, isArchiRegion, toGlobal, regionPlausible, nearestIsland, BOAT_MAX_SPEED, BOARD_MODES, BOARD_RANGE, BOARD_MAX_SPEED, PORT_RANGE, isOldSeaPos, oldSeaIsland } from '../js/content/archipelago.js';
import { OMEN_TYPES, OMEN_LIFE, OMEN_GAP, OMEN_FIRST, OMEN_SPECIAL_GAP, OMEN_CLUE_R, OMEN_SEAL_R, EVENT_REWARD_MULT, omenLevel, omenPoints, omenGuardian, eventLevel, eventWaves, wavesTotal } from '../js/content/omens.js';
import { AI_ON, aiStatus, checkPng, moderateDrawing, interpretAttack, buildBrushMove } from './brush.js';
import { vitalsInit, vitalsTick, spendEnergy, gainEnergy, addHeal, skillHealBudget, itemUseBudget, reportVitals, noteHurt, noteDodge, strikeDamage, strikeCheck, clearOwed, noteShield, SKILL_IFRAMES } from './vitals.js';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;
const DATA_DIR = process.env.DATA_DIR || path.join(__dir, 'data');
const AUDIT_FILE = path.join(DATA_DIR, 'audit.log');
const TICK_MS = Number(process.env.TICK_MS) || 100;
// espera até o primeiro presságio de uma ilha com jogadores (segundos). Padrão: OMEN_FIRST (150 s). Útil em testes locais.
const OMEN_FIRST_S = Math.max(1, Number(process.env.AETHRA_OMEN_FIRST) || OMEN_FIRST);
const PROTOCOL = 3;
const MAX_GOLD = 50_000_000, MAX_CHARS = 3, MARKET_TAX = 0.05, MARKET_MAX = 10;
const PARTY_GRACE = 90e3, INSTANCE_KEEP = 5 * 60e3;
const now = () => Date.now();

// ---------------------------------------------------------------- persistência + cópias de segurança
const defaultLook = () => ({ skin: 1, hairColor: 1, hairStyle: 0, outfit: 0, face: 0, hat: 0, cape: 0, mask: 0, accessory: 0, fx: 0, ...HERO_LOOK_DEFAULT });
let db = { accounts: {}, chars: {}, guilds: {}, market: [], sessions: {}, mail: [], marketHist: [], bossLog: [], seq: 1 };
fs.mkdirSync(DATA_DIR, { recursive: true });
let store;
try {
  store = await openStore({ dataDir: DATA_DIR });
  const raw = await store.load();
  if (raw) {
    const old = JSON.parse(raw);
    // migração 2.0 → 3.0: guarda uma cópia intacta ANTES de alterar qualquer coisa
    if ((old.version || 2) < 3) { await store.keepCopy('pre3-' + Date.now(), raw); console.log('Cópia do banco 2.0 guardada.'); }
    db = { ...db, ...old };
  }
} catch (e) { console.error('Falha ao abrir/ler o banco; abortando para não sobrescrever:', e.message); process.exit(1); }
db.mail ||= []; db.marketHist ||= []; db.bossLog ||= [];
// 4.1: segredo do servidor para a condição oculta das armas elementais (nunca enviado a ninguém)
if (!db.hsecret) { db.hsecret = crypto.randomBytes(32).toString('hex'); }
setHiddenOracle((uid) => parseInt(crypto.createHmac('sha256', db.hsecret).update('oculta:' + String(uid)).digest('hex').slice(0, 8), 16) / 0x100000000 < MASTERY.hiddenChance);
for (const ch of Object.values(db.chars)) migrateChar(ch);
for (const G of Object.values(db.guilds)) migrateGuild(G);
db.version = 3;
// Gravação: o banco inteiro vai de uma vez (atômico). Nunca há duas gravações ao mesmo tempo.
let dirty = true, saving = null;
async function saveNow() {
  if (saving) { await saving; if (!dirty) return; }
  dirty = false;
  const json = JSON.stringify(db);
  saving = store.save(json).catch((e) => { dirty = true; console.error('Falha ao salvar o banco (tentará de novo):', e.code || e.message); }).finally(() => { saving = null; });
  return saving;
}
const markDirty = () => { dirty = true; };
setInterval(() => { if (dirty && !saving) saveNow(); }, process.env.DATABASE_URL ? 3000 : 2000);
async function backup() { try { await store.backup(JSON.stringify(db)); } catch (e) { console.error('Falha na cópia de segurança:', e.code || e.message); } }
setInterval(backup, 3600e3);
let closing = false;
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => {
  if (closing) return; closing = true;
  try { dirty = true; await saveNow(); } catch {}
  await store.close(); process.exit(0);
});
const newId = (p) => p + (db.seq++).toString(36) + crypto.randomBytes(3).toString('hex');

// Registro de operações importantes (JSON por linha). NUNCA registra senhas, tokens ou hashes.
function audit(kind, who, detail = {}) {
  try {
    const line = JSON.stringify({ at: new Date().toISOString(), kind, user: who?.user || null, char: who?.char?.name || who?.name || null, ...detail }) + '\n';
    fs.appendFileSync(AUDIT_FILE, line);
    if (fs.statSync(AUDIT_FILE).size > 20 * 1024 * 1024) fs.renameSync(AUDIT_FILE, AUDIT_FILE + '.1');
  } catch {}
}

function migrateChar(ch) {
  if (!ch.data) return; // será criado no primeiro acesso
  ensureX3(ch.data);
  ch.data.x3.look ||= { ...defaultLook(), ...remapOldAppearance(ch.appearance || {}) }; // personagem 2.0: índices antigos convertidos
  ch.ops ||= [];
  // 4.14: quem saiu navegando no Mar Aberto antigo (outro mapa) volta ao porto da ilha mais perto (nada se perde)
  const D = ch.data;
  if (D.region === SEA_REGION && isOldSeaPos(D.pos)) {
    const lvl = D.prog?.level || 1, vis = D.state?.visited || ['alvorecer'];
    D.region = oldSeaIsland(D.pos, (id) => vis.includes(id) && (ISLANDS[id]?.minLevel || 1) <= lvl); D.pos = null; D.aboard = false;
  }
}
function migrateGuild(G) {
  G.level ||= 1; G.xp ||= 0; G.desc ??= ''; G.emblem ??= 0;
  G.bank ||= { items: [], gold: 0, log: [] }; G.history ||= [{ at: G.created || now(), text: `Guilda ${G.name} fundada.` }];
  G.perms ||= JSON.parse(JSON.stringify(GUILD_DEFAULT_PERMS)); G.posts ||= []; G.ach ||= {}; G.missions ||= null; G.missionsDone ||= 0;
  G.contrib ||= {};
}

// ---------------------------------------------------------------- senhas e sessões
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const hashPass = (pass, salt) => new Promise((res, rej) => crypto.scrypt(pass, salt, 64, SCRYPT, (e, k) => (e ? rej(e) : res(k))));
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
function newSession(user) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[sha(token)] = { user, exp: now() + 30 * 86400e3 };
  markDirty();
  return token;
}
function checkSession(token) {
  if (typeof token !== 'string' || token.length !== 64) return null;
  const s = db.sessions[sha(token)];
  if (!s || s.exp < now()) return null;
  return s.user;
}
setInterval(() => { for (const [k, s] of Object.entries(db.sessions)) if (s.exp < now()) { delete db.sessions[k]; markDirty(); } }, 3600e3);

// ---------------------------------------------------------------- limites de frequência
class Bucket { constructor(rate, burst) { this.rate = rate; this.burst = burst; this.t = burst; this.last = now(); }
  take(n = 1) { const t = now(); this.t = Math.min(this.burst, this.t + ((t - this.last) / 1000) * this.rate); this.last = t; if (this.t < n) return false; this.t -= n; return true; } }
const ipBuckets = new Map();
const ipBucket = (ip, kind, rate, burst) => { const k = ip + '|' + kind; let b = ipBuckets.get(k); if (!b) ipBuckets.set(k, (b = new Bucket(rate, burst))); return b; };
const failedLogins = new Map(); // usuário → {n, until}
// limpeza a cada 10 min: contadores cheios (sem uso recente) e bloqueios vencidos não ficam na memória para sempre
setInterval(() => {
  for (const [k, b] of ipBuckets) { b.take(0); if (b.t >= b.burst) ipBuckets.delete(k); }
  for (const [k, f] of failedLogins) if (f.until < now() && now() - (f.at || 0) > 3600e3) failedLogins.delete(k);
}, 600e3).unref?.();

// ---------------------------------------------------------------- utilidades
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const okName = (s) => /^[A-Za-zÀ-ÿ0-9_ ]{3,16}$/.test(s) && s.trim() === s;
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const send = (c, o) => { if (c.ws && c.ws.readyState === 1) c.ws.send(JSON.stringify(o)); };
const clients = new Set();
const online = (charId) => { for (const c of clients) if (c.char && c.char.id === charId) return c; return null; };
const byName = (name) => { const n = String(name || '').toLowerCase(); for (const c of clients) if (c.char && c.char.name.toLowerCase() === n) return c; return null; };
const charByName = (name) => { const n = String(name || '').toLowerCase(); return Object.values(db.chars).find((x) => x.name.toLowerCase() === n) || null; };
const sys = (c, msg) => send(c, { t: 'system', msg });
const notify = (c, kind, msg, extra) => send(c, { t: 'notify', kind, msg, ...extra });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const questSP = (data) => Object.entries(data?.quests?.state || {}).reduce((a, [id, s]) => a + (s?.st === 'complete' ? QUESTS[id]?.reward?.skillPoints || 0 : 0), 0);

// ---------------------------------------------------------------- economia autoritativa
// Snapshot enviado ao navegador após cada operação confirmada.
function snapshot(d) { return { inv: d.inv, prog: d.prog, prof: d.prof, quests: d.quests, state: { opened: d.state.opened, discovered: d.state.discovered, visited: d.state.visited, mapRewards: d.state.mapRewards }, x3: d.x3 }; }
// Executa uma operação na cópia do servidor. who: cliente conectado OU id de personagem (offline).
function runEco(who, k, a, extra = {}) {
  const c = typeof who === 'string' ? online(who) : who;
  const charId = typeof who === 'string' ? who : who.char.id;
  const ch = db.chars[charId]; if (!ch?.data) return { ok: false, msg: 'Personagem sem dados.' };
  const R = c?.rkey ? regions.get(c.rkey) : null;
  const P = c?.party ? parties.get(c.party) : null;
  const ctx = { rng: Math.random, now: now(), pos: c?.p || null, island: c ? regionIsland(c.region || 'alvorecer') : null, region: c?.region || null,
    runOpened: R ? (R.runOpened.get(charId) || R.runOpened.set(charId, new Set()).get(charId)) : null, bossDefeated: !!R?.bossDefeated, dgFlags: R?.flags || {},
    partySize: P ? [...P.members].filter((id) => online(id)?.rkey === c?.rkey).length : 1, internal: false, trial: R?.trial || null, ...extra };
  const res = ecoApply(ch.data, { k, a }, ctx);
  // estatísticas silenciosas (críticos, estados…) não mudam nada que o navegador salve: sem nova revisão
  const quiet = extra.silent && res.ok && !res.fx.some((f) => f.t === 'ach');
  if (quiet) { markDirty(); return res; }
  if (res.ok) {
    ch.rev++; ch.savedAt = now(); markDirty();
    if (c) { c.save = ch.data; c.statsDirty = true; }
    for (const f of res.fx) {
      if (f.t === 'prog') guildProgress(charId, f.kind, f.n);
      if (f.t === 'ach') { const A = ACHIEVEMENTS[f.id]; audit('achievement', c || ch, { id: f.id }); if (c && A) for (const o of clients) if (o.char && o !== c && o.party && o.party === c.party) notify(o, 'ach', `${c.char.name} conquistou: ${A.name}`); }
    }
    if (['craft', 'enchant', 'chest', 'quest', 'buy', 'sell', 'upgrade', 'use', 'daily', 'respecNpc'].includes(k)) audit('eco.' + k, c || ch, { a: safeArgs(a) });
  }
  if (c) send(c, { t: 'eco', k, opId: extra.opId || null, ok: res.ok, msg: res.msg, fx: res.fx, data: res.ok ? snapshot(ch.data) : undefined, rev: ch.rev });
  return res;
}
const safeArgs = (a) => { const o = {}; for (const [k, v] of Object.entries(a || {})) if (['id', 'uid', 'recipe', 'node', 'loc', 'ench', 'tier', 'kind', 'n', 'item', 'station', 'cfg'].includes(k)) o[k] = typeof v === 'string' ? v.slice(0, 30) : v; return o; };
// Operações que o navegador pode pedir (as demais são internas do servidor)
const CLIENT_OPS = new Set(['buy', 'sell', 'upgrade', 'gather', 'fish', 'craft', 'enchant', 'chest', 'discover', 'lore', 'pickup', 'quest', 'use', 'spec', 'respecNpc', 'daily', 'festival', 'appearance', 'race', 'discard', 'sort', 'transmog', 'mountSet', 'title', 'death', 'shrine', 'qaccept', 'talk', 'choice', 'exchange', 'challenge', 'boatBuy', 'boatSet', 'boatCustom']);
function onEco(c, m) {
  const ch = db.chars[c.char.id];
  const k = String(m.k), opId = clean(m.opId, 40);
  if (!CLIENT_OPS.has(k)) return;
  if ((k === 'boatSet' || k === 'boatCustom') && (c.onBoat || c.ride)) return send(c, { t: 'eco', k, opId, ok: false, msg: 'Desembarque no cais antes de trocar de barco.', rev: ch.rev });
  // proteção contra mensagens duplicadas (reenvio após reconexão): a mesma operação nunca é aplicada duas vezes
  if (opId) {
    const prev = ch.ops.find((o) => o.id === opId);
    if (prev) return send(c, { t: 'eco', k, opId, ok: prev.ok, msg: prev.msg, fx: [], dup: true, data: snapshot(ch.data), rev: ch.rev });
  }
  if (!c.ecoBucket.take()) return send(c, { t: 'eco', k, opId, ok: false, msg: 'Devagar! Muitas operações seguidas.', rev: ch.rev });
  if ((k === 'gather' && !c.gatherBucket.take()) || (k === 'fish' && !c.fishBucket.take())) { c.flags++; return send(c, { t: 'eco', k, opId, ok: false, msg: 'Coleta rápida demais.', rev: ch.rev }); }
  // organização do inventário enviada junto (só vale se baseada na revisão atual)
  // estado do navegador enviado junto (organização do inventário, atributos gastos, progresso de missões):
  // só vale se baseado na revisão atual, e passa pela mesma validação do salvamento
  if (m.cli && typeof m.cli === 'object' && m.rev === ch.rev) {
    try { ch.data = mergeClientState(ch.data, { ...snapshotClient(ch.data), ...pickCli(m.cli) }, questSP(ch.data)); } catch {}
  }
  const a = m.a && typeof m.a === 'object' ? m.a : {};
  // 4.4: o Coliseu só aceita um desafiante por vez (conferido aqui, com as criaturas reais da região)
  const Rc = c.rkey ? regions.get(c.rkey) : null;
  const chalBusy = k === 'challenge' && !!Rc && [...Rc.enemies.values()].some((e) => e.alive && e.def?.challenge);
  const res = runEco(c, k, a, { opId, chalBusy });
  if (res.ok && k === 'challenge' && Rc) spawnChallenge(c, Rc, String(a.id));
  if (opId) { ch.ops.push({ id: opId, ok: res.ok, msg: res.msg }); if (ch.ops.length > 200) ch.ops.splice(0, ch.ops.length - 200); }
  if (res.ok && k === 'use') for (const f of res.fx || []) if (f.t === 'use') itemUseBudget(c, f.id);
  if (res.ok && k === 'appearance') { ch.appearance = { ...ch.data.x3.look }; broadcastLook(c); }
  if (res.ok && (k === 'race' || k === 'transmog' || k === 'mountSet' || k === 'title' || k === 'spec' || k === 'respecNpc' || (k === 'use' && ch.data.x3.mount))) broadcastLook(c);
}
const pickCli = (x) => { const o = {}; for (const k of ['inv', 'prog', 'quests']) if (x[k] && typeof x[k] === 'object') o[k] = x[k]; return o; };
const snapshotClient = (d) => ({ region: d.region, pos: d.pos, hp: d.hp, energy: d.energy, inv: d.inv, prog: d.prog, quests: d.quests, state: d.state });

// ---------------------------------------------------------------- save periódico do navegador
function onSave(c, m) {
  if (!c.saveBucket.take()) return send(c, { t: 'saveAck', ok: false, msg: 'busy' }); // o cliente tenta de novo (antes se perdia em silêncio)
  const ch = db.chars[c.char.id];
  if (m.rev !== ch.rev) return send(c, { t: 'saveAck', ok: false, rev: ch.rev, msg: 'stale' });
  if (!m.data || typeof m.data !== 'object') return;
  const wBefore = ch.data.inv?.equipment?.weapon?.uid || null, eqBefore = eqSigOf(ch.data.inv);
  try { ch.data = mergeClientState(ch.data, m.data, questSP(ch.data)); }
  catch (e) { return send(c, { t: 'saveAck', ok: false, rev: ch.rev, msg: 'save inválido' }); }
  if (c.v) { ch.data.hp = Math.round(c.v.dead ? 0 : c.v.hp); ch.data.energy = Math.round(c.v.en); }
  ch.rev++; ch.savedAt = now(); c.save = ch.data; c.statsDirty = true; markDirty();
  if (wBefore !== (ch.data.inv?.equipment?.weapon?.uid || null)) brushClear(c);
  send(c, { t: 'saveAck', ok: true, rev: ch.rev });
  // o navegador estava com o inventário diferente do servidor (ex.: um item que ele não viu chegar): manda a versão certa
  if (invSig(m.data.inv) !== invSig(ch.data.inv)) send(c, { t: 'eco', k: 'sync', ok: true, fx: [], data: snapshot(ch.data), rev: ch.rev });
  if (eqBefore !== eqSigOf(ch.data.inv)) broadcastLook(c); // os outros veem a armadura nova
}
function eqSigOf(inv) {
  return Object.values(inv?.equipment || {}).map((x) => (x ? x.uid + ':' + (x.up || 0) + ':' + (x.ench?.id || '') : '-')).join('|');
}
// Combate: estatísticas do personagem calculadas pelo servidor (cache invalidado a cada mudança)
function statsOf(c) {
  if (c.statsDirty || !c.stats) {
    const d = db.chars[c.char.id].data, t = now();
    const buffs = Object.values(d.x3.buffs || {}).filter((b) => b.until > t);
    if (c.bencaoUntil > t) buffs.push({ atkSpeed: c.bencaoVal || 0.2 });
    c.stats = computeStats(d.inv, d.prog, buffs); c.statsDirty = false; c.statsAt = t;
  }
  if (now() - c.statsAt > 5000) c.statsDirty = true; // buffs expiram
  return c.stats;
}

// ---------------------------------------------------------------- regiões, instâncias, inimigos
const regions = new Map(); // chave → {key, base, enemies, ctrl, dyn, runOpened, bossDefeated, flags, emptySince}
function regionKey(c, region) {
  if (!DUNGEONS[region]) return region;
  const P = c.party ? parties.get(c.party) : null;
  if (P) { P.inst ||= {}; return `${region}@${(P.inst[region] ||= newId('i'))}`; } // instância do grupo (sobrevive à reconexão)
  return `${region}@${c.char.id}`;
}
const isWorldBoss = (type) => !!WORLD_BOSSES[type];
function getRegion(key, trial) {
  let R = regions.get(key);
  const base = key.split('@')[0], isTrial = !!DUNGEONS[base]?.trial;
  // 4.4: Provação dos Ecos — a configuração (validada) vale para a instância inteira; a instância vazia
  // pode ser refeita com outra configuração
  if (R && isTrial && trial && trialKey(trial) !== trialKey(R.trial) && !regionClients(key).length) { regions.delete(key); R = null; }
  if (R) return R;
  R = { key, base, enemies: new Map(), ctrl: null, dyn: 0, runOpened: new Map(), bossDefeated: false, flags: {}, emptySince: 0, recentAtk: [], trial: isTrial ? sanitizeTrial(trial || {}) : null };
  (isTrial ? trialSpawns(R.trial) : SPAWNS[base] || []).forEach((s, gi) => {
    for (let i = 0; i < s.n; i++) {
      const lvl = s.lvl[0] + Math.floor(Math.random() * (s.lvl[1] - s.lvl[0] + 1));
      const e = addEnemy(R, `${base}#${gi}.${i}`, s.type, lvl, s.x, s.z, { elite: !!s.elite, room: s.room });
      if (isWorldBoss(s.type)) { e.alive = false; e.hp = 0; e.respawnAt = Infinity; e.wb = true; } // só surge na agenda
    }
  });
  regions.set(key, R);
  return R;
}
function addEnemy(R, id, type, lvl, x, z, o) {
  const sc = enemyScale(type, lvl), mult = o.elite ? 4 : 1;
  const e = { id, type, lvl, maxHp: Math.round(sc.hp * mult), hp: Math.round(sc.hp * mult), alive: true, x, z, sx: x, sz: z, dmgBy: new Map(), hitsBy: new Map(), respawnAt: 0, elite: !!o.elite, dyn: !!o.dyn, event: o.event || null, omen: o.omen || null, room: o.room || 0, def: ENEMY_TYPES[type], st: {}, vulnUntil: 0, casting: null, hunt: !!o.hunt };
  R.enemies.set(id, e);
  return e;
}
// 4.4: Coliseu dos Ecos — o desafio pago com o Selo surge no centro da arena por 12 minutos
function spawnChallenge(c, R, type) {
  if (!ENEMY_TYPES[type]?.challenge) return;
  const e = addEnemy(R, `chal#${++R.dyn}`, type, 80, COLISEUM.x, COLISEUM.z - 6, { dyn: true });
  e.chalUntil = now() + 12 * 60 * 1000;
  toRegion(R.key, { t: 'espawn', ...enemyState(e) });
  toRegion(R.key, { t: 'system', msg: `${c.char.name} invocou ${ENEMY_TYPES[type].name} no Coliseu dos Ecos!` });
}
// 4.4: Mural de grupos do Nexus (só na memória do servidor; texto limpo, frequência e quantidade limitadas)
const lfgBoard = new Map(); // charId -> { id, charId, name, lvl, act, text, at }
function lfgList(me) {
  const t = now();
  for (const [k, v] of lfgBoard) if (t - v.at > LFG.ttl || !online(k)) lfgBoard.delete(k);
  return [...lfgBoard.values()].sort((a, b) => b.at - a.at).map((v) => ({ id: v.id, name: v.name, lvl: v.lvl, act: v.act, text: v.text, mine: v.charId === me, age: Math.round((t - v.at) / 1000) }));
}
function onLfg(c, m) {
  if (!c.lfgBucket.take()) return;
  const op = String(m.op || ''), me = c.char.id;
  const reply = () => send(c, { t: 'lfg', list: lfgList(me) });
  if (op === 'list') return reply();
  if (op === 'del') { lfgBoard.delete(me); return reply(); }
  if (op === 'post') {
    if (c.region !== 'nexus') return sys(c, 'O mural de grupos fica no Nexus dos Ecos.');
    const act = String(m.act || ''); if (!LFG_ACTS[act]) return;
    const prev = lfgBoard.get(me); if (prev && now() - prev.at < LFG.cooldown) return sys(c, 'Espere um pouco antes de publicar de novo.');
    if (!prev) lfgList(me);
    if (!prev && lfgBoard.size >= LFG.max) return sys(c, 'O mural está cheio. Tente daqui a pouco.');
    const lvl = db.chars[me]?.data?.prog?.level || 1;
    lfgBoard.set(me, { id: c.id, charId: me, name: c.char.name, lvl, act, text: clean(m.text, LFG.maxText), at: now() });
    audit('lfg.post', c, { act });
    return reply();
  }
}
const regionClients = (key) => [...clients].filter((c) => c.char && c.rkey === key);
const toRegion = (key, o, except) => { for (const c of regionClients(key)) if (c !== except) send(c, o); };
function pickController(R) {
  const cs = regionClients(R.key);
  if (R.ctrl && cs.includes(R.ctrl)) return;
  R.ctrl = cs[0] || null;
  for (const c of cs) send(c, { t: 'ctrl', on: c === R.ctrl });
}
const enemyState = (e) => ({ id: e.id, type: e.type, lvl: e.lvl, hp: e.hp, maxHp: e.maxHp, alive: e.alive, x: +e.x.toFixed(1), z: +e.z.toFixed(1), elite: e.elite, dyn: e.dyn, event: e.event, omen: e.omen || undefined, room: e.room || undefined, chal: e.chalUntil ? 1 : undefined, st: statusView(e) });
const statusView = (e) => { const t = now(), o = {}; for (const [k, v] of Object.entries(e.st)) if (v.until > t) o[k] = +((v.until - t) / 1000).toFixed(1); return o; };
function joinRegion(c, region, p, trial) {
  leaveRegion(c);
  const key = regionKey(c, region), R = getRegion(key, trial); // antes de entrar: a instância vazia pode ser refeita
  c.region = region; c.rkey = key; R.emptySince = 0;
  c.p = p; c.lastMove = now();
  send(c, { t: 'estate', region, key: c.rkey, trial: R.trial || undefined, list: [...R.enemies.values()].map(enemyState), flags: R.flags, bossDefeated: R.bossDefeated, opened: [...(R.runOpened.get(c.char.id) || [])] });
  pickController(R);
  toRegion(c.rkey, { t: 'join', id: c.id, name: c.char.name }, c);
  for (const o of regionClients(c.rkey)) if (o !== c && o.look) send(c, { t: 'look', id: o.id, look: o.look, eq: o.eq, extra: o.lookExtra });
  for (const o of regionClients(c.rkey)) if (o !== c && o.brush) send(c, brushView(o));
  if (c.brush) toRegion(c.rkey, brushView(c), c);
  c.trail = null;
  const ev = activeEvents.get(region); if (ev && !DUNGEONS[region]) send(c, eventMsg(ev, 'start'));
  const om = activeOmens.get(region); if (om && !DUNGEONS[region]) send(c, omenMsg(om, 'start'));
  // primeira visita a uma ilha: registrada pelo servidor (requisito de viagem, conquistas)
  if (ISLANDS[region]) runEco(c, 'visit', { island: region }, { internal: true });
}
function leaveRegion(c) {
  if (!c.rkey) return;
  const key = c.rkey; c.rkey = null;
  toRegion(key, { t: 'leave', id: c.id });
  const R = regions.get(key);
  if (R) { if (R.ctrl === c) R.ctrl = null; pickController(R); if (key.includes('@') && !regionClients(key).length) R.emptySince = now(); }
}

// ---------------------------------------------------------------- combate autoritativo
// Golpes conhecidos por cliente: o servidor confere tempo de recarga, janela da habilidade,
// número de acertos por alvo, intervalo entre golpes do combo e distância.
// 4.1: habilidades com eventos (secretas das armas elementais, Pincel dos Sonhos)
function castMove(c, id) {
  const d = db.chars[c.char.id].data, t = now();
  const mv = id === 'pincel_desenho' ? (c.brush && c.brush.uid === d.inv.equipment.weapon?.uid ? moveSkill(d.inv, id, { brush: c.brush.mv }) : null) : moveSkill(d.inv, id);
  if (!mv) { c.flags++; return send(c, { t: 'castDenied', skill: id, why: 'indisponível' }); }
  const S = SECRET_SKILLS[id], cd = S ? S.cd : id === 'pincel_tinta' ? BRUSH.ink.cd : c.brush.cd, cost = S ? S.cost : id === 'pincel_tinta' ? BRUSH.ink.cost : c.brush.cost;
  if (c.brushLock > t && id === 'pincel_desenho') return send(c, { t: 'castDenied', skill: id, left: +((c.brushLock - t) / 1000).toFixed(1) });
  const ready = c.cds[id] || 0;
  if (t < ready - 350) { c.flags++; return send(c, { t: 'castDenied', skill: id, left: +((ready - t) / 1000).toFixed(1) }); }
  const st = statsOf(c);
  if (!spendEnergy(c, st, t, Math.round(cost * (st.costMult || 1)))) { c.flags++; return send(c, { t: 'castDenied', skill: id, energy: Math.floor(c.v.en), why: 'energia' }); }
  c.cds[id] = t + cd * 1000 * 0.92;
  c.casts.set(id, { t, mv, until: t + (mv.win || 3) * 1000 + 600, hits: new Map() });
  if (mv.lunge && mv.fx.some((e) => e.t === 'dash')) noteDodge(c, t, 500);
}
function onCast(c, m) {
  if (SECRET_SKILLS[m.skill] || ['pincel_desenho', 'pincel_tinta'].includes(m.skill)) return castMove(c, String(m.skill));
  const id = String(m.skill), sk = SKILLS[id]; if (!sk || sk.kind !== 'active') return;
  const d = db.chars[c.char.id].data, rank = d.prog.skills?.[id] || 0;
  const unlocked = rank > 0 && (!sk.spec || (d.prog.spec?.[sk.spec] || 0) > 0);
  if (!unlocked) { c.flags++; return; }
  const t = now(), ready = c.cds[id] || 0;
  if (t < ready - 350) { c.flags++; return send(c, { t: 'castDenied', skill: id, left: +((ready - t) / 1000).toFixed(1) }); }
  // 4.0: energia descontada pelo servidor
  const st = statsOf(c), cost = Math.round((sk.cost || 0) * (st.costMult || 1));
  if (!spendEnergy(c, st, t, cost)) { c.flags++; return send(c, { t: 'castDenied', skill: id, energy: Math.floor(c.v.en), why: 'energia' }); }
  const hb = skillHealBudget(id, rank, st); if (hb) addHeal(c, hb);
  if (id === 'escudo' || id === 'escudo_magico') noteShield(c, t, 10);
  if (SKILL_IFRAMES[id]) noteDodge(c, t, SKILL_IFRAMES[id]);
  c.cds[id] = t + sk.cd * 1000 * 0.92;
  c.casts.set(id, { t, rank, hits: new Map() });
  if (id === 'furia') { c.furiaUntil = t + (8 + rank) * 1000; c.furiaMult = 1.25 + 0.05 * rank; }
}
function onHit(c, m) {
  const R = regions.get(c.rkey); if (!R) return;
  const e = R.enemies.get(String(m.id)); if (!e || !e.alive) return;
  if (!c.hitBucket.take()) return;
  if (c.p && Math.hypot(c.p[0] - e.x, c.p[2] - e.z) > 40) return; // longe demais do alvo
  const src = m.src && typeof m.src === 'object' ? { k: String(m.src.k), i: Math.floor(num(m.src.i)), e: Math.floor(num(m.src.e)), id: m.src.id ? String(m.src.id) : null, n: Math.floor(num(m.src.n)), s: Math.floor(num(m.src.s)), aoe: !!m.src.aoe } : null;
  if (!src) return;
  const st = statsOf(c), t = now(), K = kitFor(st);
  let rank = 0, perfectCombo = false, evHit = 0, ms = null;
  if (src.k === 'combo' || src.k === 'heavy') {
    // Cada arma tem o seu kit (js/content/kits.js). Cada "golpe" (s) pode atingir vários inimigos;
    // cada EVENTO do golpe (corte, onda, campo...) tem um limite de acertos por inimigo, e o golpe
    // só vale durante a sua janela (campos e armas arremessadas acertam depois da animação).
    if (src.k === 'combo' && (src.i < 0 || src.i >= K.combo.length)) return;
    const mv = src.k === 'combo' ? K.combo[src.i] : K.heavy, ev = mv?.fx[src.e];
    if (!mv || !ev || !ev.eh || src.e < 0) return;
    c.swings ||= new Map();
    let sw = c.swings.get(src.s);
    if (!sw) {
      // golpe novo: número maior que o último e respeitando o ritmo da arma
      if (src.s <= (c.lastSwingS || 0)) { c.flags++; return; }
      const last = c.lastSwing;
      const gap = (src.k === 'heavy' ? Math.max(0.45, mv.dur * 0.6) : (mv.gap ?? mv.dur * 0.55)) / st.attackSpeed * 0.6 * 1000;
      if (last && t - last.t < gap) { c.flags++; return; }
      if (src.s === c.deniedS) return;
      if (src.k === 'heavy' && !spendEnergy(c, st, t, K.heavy.cost || 0)) { c.deniedS = src.s; c.flags++; return send(c, { t: 'vfix', en: Math.floor(c.v.en) }); }
      perfectCombo = src.k === 'combo' && src.i === K.combo.length - 1 && K.combo.length > 1 && last && last.k === 'combo' && last.i === src.i - 1 && t - last.t < 1100;
      sw = { s: src.s, t, k: src.k, i: src.i, kit: st.kit, until: t + mv.win * 1000, hits: new Map(), perfect: perfectCombo };
      c.swings.set(src.s, sw); c.lastSwing = sw; c.lastSwingS = src.s;
      if (c.swings.size > 8) c.swings.delete(c.swings.keys().next().value);
      if (perfectCombo) runEco(c, 'stat', { key: 'perfectCombo' }, { internal: true, silent: true });
    }
    if (sw.k !== src.k || sw.i !== src.i || sw.kit !== st.kit || t > sw.until) return; // golpe trocado ou fora da janela
    const key = src.e + ':' + e.id, n = (sw.hits.get(key) || 0) + 1;
    if (n > ev.eh + (src.aoe ? 1 : 0)) return;
    sw.hits.set(key, n); perfectCombo = sw.perfect; evHit = n;
  } else if (src.k === 'mskill') {
    const cast = c.casts.get(src.id); if (!cast || !cast.mv || t > cast.until) { c.flags++; return; }
    const ev = cast.mv.fx[src.e]; if (!ev || !ev.eh || src.e < 0) return;
    const key = src.e + ':' + e.id, n = (cast.hits.get(key) || 0) + 1;
    if (n > ev.eh + (src.aoe ? 1 : 0)) return;
    cast.hits.set(key, n); evHit = n; ms = cast.mv;
    // parede do Traço Vivo: só acerta quem está perto da linha desenhada
    if (cast.wall && !nearWall(cast.wall, e)) return;
  } else if (src.k === 'skill') {
    const cast = c.casts.get(src.id), D = SKILL_DMG[src.id];
    if (!cast || !D || t - cast.t > 4500) { c.flags++; return; }
    const n = (cast.hits.get(e.id) || 0) + 1;
    if (n > D.hits + (src.aoe ? 1 : 0)) return;
    cast.hits.set(e.id, n); rank = cast.rank;
  } else return;
  // 4.5: acertos seguidos no mesmo alvo (especialidades das armas) e distância até ele
  if (c.streak && c.streak.id === e.id && t - c.streak.t < 2500) { c.streak.n++; c.streak.t = t; } else c.streak = { id: e.id, n: 0, t };
  const dist = c.p ? Math.hypot(c.p[0] - e.x, c.p[2] - e.z) : null;
  const res = computeHit(st, src, e.type, { dist, streak: c.streak.n, ms, rank, furia: c.furiaUntil > t ? c.furiaMult : 0, vuln: e.vulnUntil > t, hpFrac: e.hp / e.maxHp, sombra: c.sombraUntil > t, perfectCombo, selfHpFrac: c.hp / Math.max(1, c.mhp), evHit, elite: !!e.elite, gb: c.gbuff && c.gbuff.until > t ? c.gbuff : null });
  if (!res) return;
  applyDamage(R, e, c, res.dmg, { crit: res.crit, el: res.el });
  if (res.crit) gearFire(c, st, 'onCrit', t);
  if (!e.alive) gearFire(c, st, 'onKill', t);
  // estados
  const sv = {};
  for (const [k, dur] of Object.entries(res.status)) {
    if (k === 'echo') continue;
    if (k === 'vuln') { e.vulnUntil = t + dur * 1000; sv.vuln = dur; continue; }
    let d = dur;
    if ((k === 'stun' || k === 'freeze') && (e.def.boss || e.def.worldBoss || e.def.dungeonBoss || e.def.regionalBoss)) d = dur * 0.4; // chefes resistem ao controle
    e.st[k] = { until: t + d * 1000, dps: dotDps(k, res.dmg), by: c.char.id };
    sv[k] = d;
  }
  if (res.bleed) { e.st.bleed = { until: t + 4000, dps: res.bleed, by: c.char.id }; sv.bleed = 4; }
  const stc = Object.keys(sv).length;
  if (stc) { toRegion(R.key, { t: 'estatus', id: e.id, st: sv }); runEco(c, 'stat', { key: 'statuses', n: stc }, { internal: true, silent: true }); }
  if (res.crit) { runEco(c, 'stat', { key: 'crits' }, { internal: true, silent: true }); if (st.critEnergy) { gainEnergy(c, st.critEnergy); send(c, { t: 'energy', n: st.critEnergy }); } }
  if (res.heal) { addHeal(c, res.heal); send(c, { t: 'heal', n: res.heal }); }
  if (res.energy > 0) { gainEnergy(c, res.energy); send(c, { t: 'energy', n: res.energy }); }
  // interrupção de ataque canalizado (golpe pesado ou que atordoa, durante a preparação)
  if (res.interrupt && e.casting && t < e.casting.until) {
    e.casting = null; toRegion(R.key, { t: 'eint', id: e.id, by: c.char.name });
    runEco(c, 'stat', { key: 'interrupts' }, { internal: true, silent: true });
  }
}
function applyDamage(R, e, c, dmg, o = {}) {
  if (!e.alive) return;
  e.hp -= dmg;
  const id = c?.char?.id || o.by;
  if (id) { e.dmgBy.set(id, (e.dmgBy.get(id) || 0) + dmg); e.hitsBy.set(id, (e.hitsBy.get(id) || 0) + 1); }
  e.lastHit = now();
  toRegion(R.key, { t: 'ehp', id: e.id, hp: Math.max(0, e.hp), by: c?.id, dmg, crit: !!o.crit, el: o.el, dot: o.dot || null }, null);
  if (e.hp <= 0) killEnemy(R, e);
}
// 4.0: gatilhos das peças de assinatura (crítico, abate, esquiva/bloqueio perfeitos), decididos pelo servidor.
// A vida entra no livro-caixa (addHeal) e a energia no saldo do servidor; o bônus temporário fica em c.gbuff.
function gearFire(c, st, kind, t, quiet) {
  const r = gearTrigger(st, kind); if (!r) return null;
  if (r.heal > 0) { addHeal(c, r.heal); if (!quiet) send(c, { t: 'heal', n: r.heal }); }
  if (r.energy > 0) { gainEnergy(c, r.energy); if (!quiet) send(c, { t: 'energy', n: r.energy }); }
  if (r.buff) { c.gbuff = { until: t + r.buff.dur * 1000, dmg: r.buff.dmg || 0, crit: r.buff.crit || 0, dr: r.buff.dr || 0 }; if (!quiet) send(c, { t: 'gtrig', k: kind, buff: r.buff }); }
  return r;
}
function killEnemy(R, e) {
  e.alive = false; e.hp = 0; e.st = {}; e.casting = null;
  const def = e.def;
  e.respawnAt = e.dyn || e.wb ? Infinity : now() + (def.respawn ?? 35) * 1000;
  toRegion(R.key, { t: 'edie', id: e.id });
  if (def.dungeonBoss && R.key.includes('@')) { R.bossDefeated = true; toRegion(R.key, { t: 'dgev', ev: 'boss' }); }
  // Recompensas por participação: quem causou dano recebe proporcional; o grupo próximo também ganha
  const total = [...e.dmgBy.values()].reduce((a, b) => a + b, 0) || 1;
  const rewarded = new Set();
  const big = def.boss || def.worldBoss || def.regionalBoss || e.elite;
  for (const [charId, dmg] of e.dmgBy) {
    const c = online(charId);
    if (!c) { offlineKill(charId, R, e, def, dmg / total, big); continue; }
    if (c.rkey !== R.key) continue;
    const share = dmg / total;
    if (def.worldBoss) { if (share < WB_MIN_SHARE && (e.hitsBy.get(charId) || 0) < WB_MIN_HITS) { sys(c, 'Participação insuficiente para a recompensa do chefe mundial.'); continue; } }
    else if (!big && share < 0.05 && e.dmgBy.size > 1) continue;
    rewarded.add(c);
    grantKill(c, e, big ? Math.max(0.35, share) : 1, share, false);
  }
  for (const c of [...rewarded]) {
    const P = c.party && parties.get(c.party); if (!P) continue;
    for (const mid of P.members) {
      const m = online(mid); if (!m || rewarded.has(m) || m.rkey !== R.key || !m.p) continue;
      if (Math.hypot(m.p[0] - e.x, m.p[2] - e.z) > 60) continue;
      rewarded.add(m); grantKill(m, e, 0.6, 0, true);
    }
  }
  if (def.worldBoss) worldBossDefeated(e, [...e.dmgBy.entries()].sort((a, b) => b[1] - a[1]));
  if (e.hunt && Math.random() < 0.06) for (const c of rewarded) runEco(c, 'grant', { reward: { items: [['montaria_dunas', 1]] } }, { internal: true });
  e.dmgBy.clear(); e.hitsBy.clear();
  if (e.event) eventKill(e);
  else omenKill(R, e);
  if (e.dyn) R.enemies.delete(e.id);
}
// 4.0: quem caiu da conexão há pouco (≤ 3 min) e ajudou a derrotar o inimigo recebe a recompensa no próprio save
// (registrada uma única vez, pelo servidor; avisada quando voltar). Antes, a recompensa se perdia.
const OFFLINE_REWARD_MS = 180000;
function offlineKill(charId, R, e, def, share, big) {
  const ch = db.chars[charId]; if (!ch?.data || !ch.lastOff || now() - ch.lastOff > OFFLINE_REWARD_MS) return;
  if (def.worldBoss ? share < WB_MIN_SHARE && (e.hitsBy.get(charId) || 0) < WB_MIN_HITS : !big && share < 0.05 && e.dmgBy.size > 1) return;
  const res = runEco(charId, 'kill', { id: e.id, type: e.type, lvl: e.lvl, elite: e.elite, factor: big ? Math.max(0.35, share) : 1, share: +share.toFixed(2), party: false }, { internal: true, region: R.key.split('@')[0] });
  if (res.ok) { ch.offRewards = (ch.offRewards || 0) + 1; audit('kill.offline', { name: ch.name }, { type: e.type }); }
}
// 4.0: golpes inimigos "claros" — no instante do impacto, jogadores bem dentro da área (metade do alcance),
// sem esquiva registrada, precisam ter recebido o golpe. Se o navegador não informar nada em 1,6 s,
// o servidor cobra o dano mínimo do golpe (vitals.strikeCheck) e corrige a vida do navegador.
// Diagnóstico só para testes (variável de ambiente AETHRA_DEBUG_VITALS=1); não registra dados pessoais.
const DEBUG_VITALS = process.env.AETHRA_DEBUG_VITALS === '1';
function strikeZone(e, a, A, tx, tz) {
  // Mesma geometria do navegador (alcance e ângulo do golpe), com folga a favor do jogador: só é "claro" o que o
  // navegador também consideraria acerto. arc = meio-ângulo; null = sem conferência de ângulo (área circular).
  if (A) {
    if (A.type === 'melee') return { x: e.x, z: e.z, r: (A.range || 3) * 0.85, arc: ((A.arc || 2) / 2) * 0.8 };
    if (A.type === 'aoe') {
      if (A.at === 'self') return { x: e.x, z: e.z, r: (A.radius || 3) * 0.8 };
      if (A.at === 'front') { const dx = tx - e.x, dz = tz - e.z, L = Math.hypot(dx, dz) || 1, D = A.dist || 2; return { x: e.x + dx / L * D, z: e.z + dz / L * D, r: (A.radius || 3) * 0.75 }; }
      return { x: tx, z: tz, r: (A.radius || 3) * 0.6 }; // no alvo: o jogador pode sair do círculo marcado
    }
    if (A.type === 'leap') return { x: tx, z: tz, r: (A.radius || 2.4) * 0.5 };
    return null; // projéteis, investidas e feixes podem errar de verdade: o servidor não presume
  }
  if (a === 'swing') return { x: e.x, z: e.z, r: (e.def.attackRange || 2) * 0.9, arc: 0.75 }; // navegador: alcance + 0,6 e 1,0 rad
  return null;
}
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const inZone = (Z, e, c) => { const dx = c.p[0] - Z.x, dz = c.p[2] - Z.z; if (Math.hypot(dx, dz) >= Z.r) return false; if (Z.arc == null) return true; if (!Number.isFinite(e.f)) return false; return Math.abs(angDiff(e.f, Math.atan2(c.p[0] - e.x, c.p[2] - e.z))) < Z.arc; };
function scheduleStrike(R, e, a, A, tx, tz) {
  const Z = strikeZone(e, a, A, tx, tz); if (!Z) return;
  const wind = ((A?.windup ?? 0.6) * 1000) + 120, at0 = now();
  setTimeout(() => {
    if (!e.alive || !regions.has(R.key)) return;
    // golpe recebido durante a preparação faz criaturas de pouca firmeza cambalear e perder o ataque (como no navegador)
    if ((e.def.poise || 0) <= 1 && (e.lastHit || 0) >= at0) return;
    if (e.st.stun?.until > now() || e.st.freeze?.until > now()) return;
    const t0 = now(), cands = [];
    for (const c of clients) if (c.rkey === R.key && c.p && c.v && !c.v.dead && inZone(Z, e, c) && t0 >= c.v.dodgeUntil) cands.push(c);
    if (DEBUG_VITALS) for (const c of clients) if (c.rkey === R.key && c.p) console.log('[strike]', e.type, a, 'dist', Math.hypot(c.p[0] - Z.x, c.p[2] - Z.z).toFixed(2), 'r', Z.r.toFixed(2), 'ang', Number.isFinite(e.f) ? Math.abs(angDiff(e.f, Math.atan2(c.p[0] - e.x, c.p[2] - e.z))).toFixed(2) : '-', 'dodge', t0 < (c.v?.dodgeUntil || 0), 'cand', cands.includes(c));
    if (!cands.length) return;
    setTimeout(() => {
      for (const c of cands) {
        if (!c.ws || c.ws.readyState !== 1 || !c.v) continue;
        const st = statsOf(c), r = strikeCheck(c, st, now(), e, Math.round(strikeDamage(e, A, st) * 0.7), t0 - 1500);
        if (DEBUG_VITALS) console.log('[strike] cobrado?', !!r, r ? r.dmg : '', 'hurts', JSON.stringify(c.v.hurts.slice(-3).map((h) => [h.e, t0 - h.t])));
        if (r) { c.flags++; send(c, { t: 'vfix', hp: r.hp, dead: r.dead, dmg: r.dmg }); }
      }
    }, 1600);
  }, wind);
}
function grantKill(c, e, factor, share, party) {
  runEco(c, 'kill', { id: e.id, type: e.type, lvl: e.lvl, elite: e.elite, factor, share: +share.toFixed(2), party }, { internal: true });
}
function tickRegions() {
  const t = now();
  for (const R of [...regions.values()]) {
    if (R.emptySince && t - R.emptySince > INSTANCE_KEEP) { regions.delete(R.key); continue; } // instância vazia expira
    for (const e of [...R.enemies.values()]) {
      // 4.4: desafio do Coliseu que passou do tempo: a criatura volta para os Ecos
      if (e.chalUntil && e.alive && t > e.chalUntil) { R.enemies.delete(e.id); toRegion(R.key, { t: 'edie', id: e.id, silent: true }); toRegion(R.key, { t: 'system', msg: 'O tempo do desafio acabou. O eco se desfez no Coliseu.' }); continue; }
      if (!e.alive && t >= e.respawnAt) {
        const sc = enemyScale(e.type, e.lvl);
        e.alive = true; e.maxHp = Math.round(sc.hp * (e.elite ? 4 : 1)); e.hp = e.maxHp; e.x = e.sx; e.z = e.sz; e.st = {};
        toRegion(R.key, { t: 'espawn', ...enemyState(e) });
      }
      // sem ninguém atacando há 20 s: o inimigo se recupera (chefes mundiais não)
      if (e.alive && !e.wb && e.hp < e.maxHp && e.lastHit && t - e.lastHit > 20000) { e.hp = e.maxHp; e.lastHit = 0; e.dmgBy.clear(); e.hitsBy.clear(); toRegion(R.key, { t: 'ehp', id: e.id, hp: e.hp }); }
    }
  }
}
// Dano contínuo (queimadura, veneno, sangramento) — calculado aqui, uma vez por segundo
function tickDots() {
  const t = now();
  for (const R of regions.values()) for (const e of R.enemies.values()) {
    if (!e.alive) continue;
    for (const [k, s] of Object.entries(e.st)) {
      if (s.until <= t) { delete e.st[k]; continue; }
      if (!s.dps) continue;
      const c = online(s.by); if (!c || c.rkey !== R.key) continue;
      applyDamage(R, e, c, Math.max(1, Math.round(s.dps)), { dot: k });
      if (!e.alive) break;
    }
  }
}
// ---------------------------------------------------------------- 4.1: Pincel dos Sonhos
const brushOn = (c) => { const w = db.chars[c.char.id].data.inv.equipment.weapon; return !!(w && ITEMS[w.id]?.brush); };
const clientById = (id) => { for (const o of clients) if (o.id === id) return o; return null; };
function nearWall(W, e) {
  const dx = e.x - W.cx, dz = e.z - W.cz;
  const along = dx * Math.sin(W.ang) + dz * Math.cos(W.ang), across = dx * Math.cos(W.ang) - dz * Math.sin(W.ang);
  return Math.abs(along) <= W.len / 2 + 2 && Math.abs(across) <= 3.2;
}
// castigo por desenho/descrição inapropriados: perde 25% da vida (nunca morre por isso) e fica 1 min sem a habilidade
function brushPunish(c, reason) {
  const t = now(), st = statsOf(c);
  if (c.v && !c.v.dead) { vitalsTick(c, st, t); const dmg = Math.round(c.v.mhp * BRUSH.punish.hpFrac); c.v.hp = Math.max(1, c.v.hp - dmg); c.v.last = c.v.hp; c.v.heal = 0; send(c, { t: 'vfix', hp: Math.round(c.v.hp), dmg }); }
  c.brushLock = t + BRUSH.punish.lockMs; c.brushDraft = null;
  audit('brush.punish', c, {}); // sem o conteúdo
  send(c, { t: 'brush', op: 'punished', reason: reason || 'Conteúdo inapropriado.', lockMs: BRUSH.punish.lockMs });
}
function brushClear(c, quiet) {
  if (!c.brush && !c.brushDraft) return;
  c.brush = null; c.brushDraft = null;
  if (c.rkey) toRegion(c.rkey, { t: 'brushClear', id: c.id });
  if (!quiet) send(c, { t: 'brush', op: 'cleared' });
}
async function onBrush(c, m) {
  const t = now(), d = db.chars[c.char.id].data;
  if (!brushOn(c)) return send(c, { t: 'brush', op: 'error', msg: 'Equipe o Pincel dos Sonhos.' });
  if (m.op === 'cancel') { c.brushDraft = null; return; }
  if (c.brushLock > t) return send(c, { t: 'brush', op: 'locked', left: Math.ceil((c.brushLock - t) / 1000) });
  if (c.brushBusy) return send(c, { t: 'brush', op: 'busy' });
  if (!c.brushBucket.take()) return send(c, { t: 'brush', op: 'error', msg: 'Calma! Espere alguns segundos antes de pintar de novo.' });
  if (m.op === 'img') {
    const b64 = checkPng(m.img); if (!b64) return send(c, { t: 'brush', op: 'error', msg: 'Imagem inválida.' });
    const status = Object.hasOwn(BRUSH.statuses, m.status) ? m.status : 'nenhum';
    const attr = ['for', 'agi', 'vit', 'int', 'pre', 'esp'].includes(m.attr) ? m.attr : 'int';
    const st = statsOf(c), maxDmg = BRUSH.maxDmg(st.attrs[attr] || 1, d.prog.level);
    const dmg = Math.max(1, Math.min(maxDmg, Math.round(num(m.dmg, maxDmg))));
    c.brushBusy = true;
    let r; try { r = await moderateDrawing(b64); } finally { c.brushBusy = false; }
    if (!c.ws || c.ws.readyState !== 1) return;
    if (!r.ok) return brushPunish(c, r.reason);
    c.brushDraft = { b64, status, attr, dmg, maxDmg, moderated: r.ai, uid: d.inv.equipment.weapon.uid, t };
    return send(c, { t: 'brush', op: 'imgOk', moderated: r.ai, maxDmg, dmg, why: r.why || null });
  }
  if (m.op === 'text') {
    const D = c.brushDraft; if (!D || t - D.t > 10 * 60e3 || D.uid !== d.inv.equipment.weapon.uid) return send(c, { t: 'brush', op: 'error', msg: 'Pinte e confirme o desenho primeiro.' });
    const text = clean(m.text, BRUSH.textMax); if (text.length < 3) return send(c, { t: 'brush', op: 'error', msg: 'Descreva o ataque (pelo menos 3 letras).' });
    c.brushBusy = true;
    let r; try { r = await interpretAttack(text, D.b64); } finally { c.brushBusy = false; }
    if (!c.ws || c.ws.readyState !== 1) return;
    if (!r.ok) return brushPunish(c, r.reason);
    const B = buildBrushMove(r.spec, { dmg: D.dmg, maxDmg: D.maxDmg, status: D.status });
    const name = r.spec.nome || 'Obra-Prima';
    // a imagem só vai para os outros jogadores se passou pela moderação da IA
    const img = 'data:image/png;base64,' + D.b64;
    c.brush = { mv: B.mv, cd: B.cd, cost: B.cost, name, frase: r.spec.frase, spec: B.spec, uid: D.uid, img: D.moderated ? img : null, dmg: D.dmg, status: D.status };
    c.brushDraft = null; delete c.cds.pincel_desenho;
    send(c, { t: 'brush', op: 'skill', name, frase: r.spec.frase, spec: B.spec, mv: B.mv, cd: B.cd, cost: B.cost, dmg: D.dmg, status: D.status, ai: r.ai, shared: !!c.brush.img, why: r.why || null });
    if (c.rkey) toRegion(c.rkey, brushView(c), c);
    return;
  }
}
const brushView = (c) => ({ t: 'brushSkill', id: c.id, name: c.brush.name, mv: c.brush.mv, img: c.brush.img });
// Traço Vivo: o servidor grava as posições do próprio jogador por 3 s e reconhece o desenho
function onTrail(c) {
  const t = now(); if (!brushOn(c) || c.trail || !c.p) return;
  const ready = c.cds.pincel_traco || 0;
  if (t < ready - 350) return send(c, { t: 'castDenied', skill: 'pincel_traco', left: +((ready - t) / 1000).toFixed(1) });
  const st = statsOf(c);
  if (!spendEnergy(c, st, t, Math.round(BRUSH.trail.cost * (st.costMult || 1)))) return send(c, { t: 'castDenied', skill: 'pincel_traco', energy: Math.floor(c.v.en), why: 'energia' });
  c.cds.pincel_traco = t + BRUSH.trail.cd * 1000 * 0.92;
  c.trail = { t0: t, pts: [[c.p[0], c.p[2]]] };
  if (c.rkey) toRegion(c.rkey, { t: 'trail', id: c.id, op: 'start' }, c);
}
function trailSample(c) { const T = c.trail; if (!T || !c.p) return; const l = T.pts[T.pts.length - 1]; if (Math.hypot(c.p[0] - l[0], c.p[2] - l[1]) > 0.15) T.pts.push([c.p[0], c.p[2]]); if (T.pts.length > 120) T.pts.shift(); }
function tickTrails() {
  const t = now();
  for (const c of clients) {
    const T = c.trail; if (!T || t - T.t0 < BRUSH.trail.secs * 1000 + 150) continue;
    c.trail = null;
    const res = classifyTrail(T.pts);
    if (!c.rkey || !brushOn(c)) continue;
    if (res.kind === 'line') {
      const mv = normMove(TRAIL_WALL(+res.len.toFixed(1), 0.55));
      const W = { cx: res.cx, cz: res.cz, ang: res.ang, len: res.len };
      c.casts.set('pincel_traco', { t, mv, wall: W, until: t + (BRUSH.trail.wallSecs + 1.5) * 1000, hits: new Map() });
      const msg = { t: 'trailfx', id: c.id, kind: 'line', cx: +W.cx.toFixed(2), cz: +W.cz.toFixed(2), ang: +W.ang.toFixed(3), len: +W.len.toFixed(1) };
      toRegion(c.rkey, msg, c); send(c, { ...msg, mine: 1 });
    } else if (res.kind === 'circle') {
      const st = statsOf(c), n = Math.round(st.maxHp * BRUSH.trail.heal);
      if (c.v && !c.v.dead) { addHeal(c, n); send(c, { t: 'heal', n }); }
      const msg = { t: 'trailfx', id: c.id, kind: 'circle', cx: +res.cx.toFixed(2), cz: +res.cz.toFixed(2), r: +res.r.toFixed(2) };
      toRegion(c.rkey, msg, c); send(c, { ...msg, mine: 1 });
    } else send(c, { t: 'trailfx', id: c.id, kind: 'none', mine: 1 });
  }
}
// Tinta Branca em outro jogador: só cega (sem dano). Quem desligou "brincadeiras" nas configurações não é afetado.
function onPlayerHit(c, m) {
  const t = now(), cast = c.casts.get('pincel_tinta');
  if (!cast || t > cast.until || !c.p) return;
  const o = clientById(String(m.id)); if (!o || o === c || o.rkey !== c.rkey || !o.p || o.dead) return;
  cast.phits ||= new Set(); if (cast.phits.has(o.id)) return;
  if (dist(c.p, o.p) > BRUSH.ink.range + 4) return;
  cast.phits.add(o.id);
  if (o.noPranks) return send(c, { t: 'notify', kind: 'info', msg: `${o.char.name} desligou as brincadeiras de tinta.` });
  if ((o.blindImm || 0) > t) return;
  o.blindImm = t + (BRUSH.ink.blind + BRUSH.ink.blindImmune) * 1000;
  send(o, { t: 'blind', secs: BRUSH.ink.blind, by: c.char.name });
  send(c, { t: 'notify', kind: 'info', msg: `Você cegou ${o.char.name} com tinta branca!` });
}
// Esquiva/bloqueio perfeitos: só contam se uma criatura próxima atacou há pouco (registro do servidor)
function onPerfect(c, m) {
  if (!c.perfBucket.take()) return;
  const R = regions.get(c.rkey); if (!R || !c.p) return;
  const t = now(), win = (statsOf(c).perfectWindow || 0.28) * 1000 + 450;
  const hit = R.recentAtk.find((a) => t - a.t < win && Math.hypot(a.x - c.p[0], a.z - c.p[2]) < 16);
  if (!hit) return;
  R.recentAtk = R.recentAtk.filter((a) => a !== hit);
  const kind = m.k === 'block' ? 'block' : 'dodge', st = statsOf(c);
  runEco(c, 'stat', { key: kind === 'block' ? 'perfectBlock' : 'perfectDodge' }, { internal: true, silent: true });
  if (kind === 'dodge' && st.traits.has('sombra')) c.sombraUntil = t + 4000;
  if (kind === 'block') { clearOwed(c, t); gainEnergy(c, 10); if (st.traits.has('baluarte')) addHeal(c, st.maxHp * 0.06); }
  const gr = gearFire(c, st, kind === 'block' ? 'onBlock' : 'onDodge', t, true);
  send(c, { t: 'perfect', k: kind, sombra: kind === 'dodge' && st.traits.has('sombra'), heal: (kind === 'block' && st.traits.has('baluarte') ? Math.round(st.maxHp * 0.06) : 0) + (gr?.heal || 0), gen: gr?.energy || 0, gbuff: gr?.buff || null });
}

// ---------------------------------------------------------------- chefes mundiais (agenda do servidor)
const wbState = new Map(); // id → {start, spawned, enemy}
function tickWorldBosses() {
  const t = now();
  for (const [id, def] of Object.entries(WORLD_BOSSES)) {
    const w = scheduleNext(def, t), S = wbState.get(id) || {};
    const R = getRegion(def.island);
    const e = [...R.enemies.values()].find((x) => x.type === id);
    if (!e) continue;
    if (w.active && S.start !== w.start) {
      wbState.set(id, { start: w.start, end: w.end });
      const sc = enemyScale(id, e.lvl);
      e.alive = true; e.maxHp = sc.hp; e.hp = e.maxHp; e.x = e.sx; e.z = e.sz; e.st = {}; e.dmgBy.clear(); e.hitsBy.clear(); e.wbStart = t;
      toRegion(R.key, { t: 'espawn', ...enemyState(e) });
      for (const c of clients) if (c.char) send(c, { t: 'wboss', op: 'start', id, island: def.island, msg: def.entrance, end: w.end });
      console.log(`[chefe mundial] ${id} surgiu em ${def.island}`);
    } else if (!w.active && S.start && e.alive && t > S.end) {
      e.alive = false; e.hp = 0; e.st = {}; e.dmgBy.clear();
      toRegion(R.key, { t: 'edie', id: e.id, silent: false, escape: true });
      for (const c of clients) if (c.char) send(c, { t: 'wboss', op: 'escape', id, island: def.island, msg: `${ENEMY_TYPES[id].name} recuou. Volte na próxima aparição.` });
      db.bossLog.push({ id, at: t, ok: false }); if (db.bossLog.length > 100) db.bossLog.shift(); markDirty();
      wbState.set(id, { ...S, start: S.start, done: true });
    }
  }
}
function worldBossDefeated(e, ranking) {
  const names = ranking.slice(0, 5).map(([id, dmg]) => ({ name: db.chars[id]?.name || '?', dmg }));
  db.bossLog.push({ id: e.type, at: now(), ok: true, dur: Math.round((now() - (e.wbStart || now())) / 1000), top: names, n: ranking.length });
  if (db.bossLog.length > 100) db.bossLog.shift(); markDirty();
  for (const c of clients) if (c.char) send(c, { t: 'wboss', op: 'defeated', id: e.type, msg: `${e.def.name} foi derrotado(a) por ${ranking.length} aventureiro(s)! Destaque: ${names[0]?.name || '—'}` });
  audit('worldboss', null, { id: e.type, players: ranking.length });
}

// ---------------------------------------------------------------- movimento
// 4.14: o mar é contínuo (js/content/archipelago.js). Embarcar só no porto, com barco. Navegando, a troca de região
// (águas de uma ilha ↔ mar aberto ↔ ilha vizinha) é conferida pela continuidade da posição no mapa do arquipélago.
// A Ilha do Céu continua só pelo Redemoinho (depois da primeira chegada, a viagem rápida até ela fica liberada).
const flat = (p, q) => Math.hypot(p[0] - q.x, p[2] - q.z);
const hasBoat = (d) => !!(d.x3.boat && d.x3.boats?.includes(d.x3.boat) && boatCfgOf(d.x3));
const nearPort = (region, p, tol = 0) => { const port = ISLANDS[region]?.port; return !!(port && p && flat(p, port) < PORT_RANGE + tol); };
function seaGate(c, region, p, d, via) {
  const from = c.region;
  if (via === 'sail') { // navegando: a mesma posição do arquipélago, do outro lado da linha
    if (!c.onBoat) return 'Você não está navegando.';
    if (!from || from === region || !isArchiRegion(from) || !isArchiRegion(region) || !c.p) return 'Rota inválida.';
    const a = toGlobal(from, c.p[0], c.p[2]), b = toGlobal(region, p[0], p[2]);
    const dt = Math.max(0.05, (now() - c.lastMove) / 1000);
    if (Math.hypot(a.x - b.x, a.z - b.z) > BOAT_MAX_SPEED * dt + 40) return 'Posição de chegada inválida.';
    if (!regionPlausible(region, b.x, b.z)) return 'Essas águas são de outra região.';
    return null;
  }
  if (region === SEA_REGION) {
    if (!hasBoat(d)) return 'Você precisa de um barco. Fale com o barqueiro no porto.';
    if (!from) return null; // retomando a sessão a bordo
    if (from === SKY_ISLAND) return flat(p, WHIRL_EXIT) < 14 ? null : 'Posição de saída inválida.';
    return 'Para chegar ao mar aberto, navegue: embarque no porto e saia das águas da ilha.';
  }
  if (from === SEA_REGION && region === SKY_ISLAND) return c.p && flat(c.p, WHIRLPOOL) < WHIRLPOOL.r + 14 ? null : 'Só o Redemoinho leva à Ilha do Céu.';
  if (region === SKY_ISLAND && !d.state.visited.includes(SKY_ISLAND)) return 'A Ilha do Céu só se alcança pelo Redemoinho, no Mar Aberto.';
  return null;
}
// pode estar nessa região? (nível e ilha anterior visitada) — passageiros também
function regionOk(d, region) {
  const req = ISLANDS[region]?.minLevel ?? DUNGEONS[region]?.minLevel ?? 1;
  if ((d.prog.level || 1) < req) return false;
  const rv = ISLANDS[region]?.requiresVisit; return !(rv && !d.state.visited.includes(rv) && !d.state.visited.includes(region));
}

// ---------------------------------------------------------------- 4.14: barco com passageiros
// O capitão (quem navega o próprio barco) escolhe quem pode subir: só o grupo (padrão), todos ou ninguém.
// Lugares por casco (contando o capitão): bote 2, saveiro 3, caravela 5, drakkar 6, galeão 8. Para subir, o
// barco precisa estar quase parado e perto. Os passageiros acompanham o capitão de região em região; se o capitão
// sai do barco longe de um cais (ou cai a conexão), eles voltam ao porto mais perto.
const byPid = (id) => { for (const o of clients) if (o.id === id && o.char) return o; return null; };
const crewOf = (cap) => [...(cap.crew?.values() || [])].map(byPid).filter((o) => o && o.ride?.cap === cap.id);
function seatsFree(cap) { const d = db.chars[cap.char.id]?.data; const cfg = d && boatCfgOf(d.x3); return cfg ? Math.max(0, seatsOf(cfg) - 1 - (cap.crew?.size || 0)) : 0; }
// O servidor levou o jogador para outro lugar (troca de região do barco, volta ao porto): os estados que o navegador
// mandou antes de saber disso chegam com o número antigo e são ignorados por alguns segundos (sem correção nem alerta).
const serverMoved = (c) => { c.mv = (c.mv || 0) + 1; c.mvUntil = now() + 3000; return c.mv; };
function rideOff(pc, reason, msg) {
  const cap = pc.ride && byPid(pc.ride.cap); if (cap?.crew) for (const [k, v] of cap.crew) if (v === pc.id) cap.crew.delete(k);
  pc.ride = null;
  if (reason === 'dock') { pc.rideOffUntil = now() + 6000; send(pc, { t: 'ride', op: 'off', reason, msg }); return; }
  // longe de um cais: volta ao porto mais perto (de uma ilha que o personagem já pode visitar)
  const d = db.chars[pc.char.id].data, g = pc.p && isArchiRegion(pc.region) ? toGlobal(pc.region, pc.p[0], pc.p[2]) : null;
  let to = ARCHI[pc.region] && regionOk(d, pc.region) ? pc.region : null;
  if (!to && g) { const n = nearestIsland(g.x, g.z).id; if (regionOk(d, n)) to = n; }
  to ||= 'alvorecer';
  const R = ISLANDS[to].respawn, p = [R.x, 2, R.z];
  send(pc, { t: 'ride', op: 'off', reason, msg, region: to, p, mv: serverMoved(pc) });
  if (to !== pc.region) { pc.p = null; joinRegion(pc, to, p); } else { pc.p = p; pc.lastMove = now(); }
}
function dropCrew(cap, reason, msg) { for (const pc of crewOf(cap)) rideOff(pc, reason, msg); cap.crew?.clear(); }
function onRide(c, m) {
  if (!c.rideBucket.take()) return;
  const op = String(m.op || '');
  if (op === 'mode') { const mode = String(m.mode); if (BOARD_MODES.includes(mode)) c.boardMode = mode; return send(c, { t: 'ride', op: 'mode', mode: c.boardMode || 'grupo' }); }
  if (op === 'join') {
    const cap = byPid(String(m.id || ''));
    if (!cap || cap === c || !cap.onBoat || cap.rkey !== c.rkey || !c.p || !cap.p) return sys(c, 'Esse barco não está aqui.');
    if (c.onBoat || c.ride || c.dead) return sys(c, 'Você já está num barco.');
    const mode = cap.boardMode || 'grupo';
    if (mode === 'fechado' || (mode === 'grupo' && (!c.party || c.party !== cap.party))) return sys(c, mode === 'fechado' ? 'O capitão não está levando passageiros.' : 'Esse barco só leva quem é do grupo do capitão.');
    if (!seatsFree(cap)) return sys(c, 'O barco está cheio.');
    const d = db.chars[cap.char.id].data, H = hullOf(boatCfgOf(d.x3));
    if (dist(c.p, cap.p) > BOARD_RANGE + H.len / 2 + 4) return sys(c, 'Chegue mais perto do barco.');
    if ((cap.spd || 0) > BOARD_MAX_SPEED + 1) return sys(c, 'Espere o barco parar.');
    cap.crew ||= new Map();
    let seat = 1; while (cap.crew.has(seat)) seat++;
    cap.crew.set(seat, c.id); c.ride = { cap: cap.id, seat }; c.mt = null;
    send(c, { t: 'ride', op: 'on', cap: cap.id, seat, name: cap.char.name });
    send(cap, { t: 'system', msg: `${c.char.name} subiu no seu barco.` });
    return;
  }
  if (op === 'leave') { // sair do barco: no cais, desce no píer; no mar, volta ao porto mais perto
    if (!c.ride) return;
    const cap = byPid(c.ride.cap), docked = cap && nearPort(cap.region, cap.p, 10) && (cap.spd || 0) < 6;
    send(cap, { t: 'system', msg: `${c.char.name} desceu do seu barco.` });
    return rideOff(c, docked ? 'dock' : 'sea', docked ? null : 'Você voltou ao porto mais perto.');
  }
  if (op === 'kick') { // o capitão tira alguém do barco
    const pc = byPid(String(m.id || '')); if (!pc || pc.ride?.cap !== c.id) return;
    return rideOff(pc, nearPort(c.region, c.p, 10) ? 'dock' : 'sea', `O capitão ${c.char.name} pediu para você descer do barco.`);
  }
}
// embarcar (no porto, com barco) / desembarcar (no cais; a bordo, em qualquer lugar, se o personagem morreu)
function onBoard(c, m) {
  if (!c.rideBucket.take()) return;
  const d = db.chars[c.char.id].data, on = !!m.on;
  if (on) {
    if (c.ride) return sys(c, 'Você está no barco de outro jogador.');
    if (!hasBoat(d)) return send(c, { t: 'boardDenied', why: 'Você precisa de um barco.' });
    if (!isArchiRegion(c.region)) return send(c, { t: 'boardDenied', why: 'Não há mar aqui.' });
    if (!c.onBoat && c.region !== SEA_REGION && !nearPort(c.region, c.p, 30)) return send(c, { t: 'boardDenied', why: 'Vá até o porto para embarcar.' });
    c.onBoat = true; d.aboard = true;
    return;
  }
  if (!c.onBoat) return;
  c.onBoat = false; c.bt = null; d.aboard = false;
  const docked = nearPort(c.region, c.p, 30);
  if (c.crew?.size) dropCrew(c, docked ? 'dock' : 'sea', docked ? `O capitão ${c.char.name} atracou. Bem-vindo(a) à ${ISLANDS[c.region]?.name || 'ilha'}!` : `O capitão ${c.char.name} saiu do barco. Você voltou ao porto mais perto.`);
}
function tpAllowed(region, p) {
  const pts = [];
  const I = ISLANDS[region];
  if (I) { if (I.start) pts.push(I.start); pts.push(I.respawn); for (const dg of Object.values(DUNGEONS)) if (dg.island === region) pts.push(dg.exitTo); }
  if (DUNGEONS[region]) pts.push({ x: 0, z: -2 });
  return pts.some((q) => Math.hypot(q.x - p[0], q.z - p[2]) < 12);
}
function onState(c, m) {
  if (!Array.isArray(m.p) || m.p.length !== 3 || !m.p.every(Number.isFinite)) return;
  const t = now(), dt = Math.max(0.05, (t - c.lastMove) / 1000);
  if (c.mvUntil > t && m.mv !== c.mv) return; // enviado antes de o navegador saber que o servidor o levou (ver serverMoved)
  const d = db.chars[c.char.id].data;
  // montaria: só se o personagem a conhece e a região permite
  const mt = typeof m.mt === 'string' && d.x3.mounts.includes(m.mt) && !MOUNT_BLOCKED_REGIONS.includes(c.region) && !m.sw ? m.mt : null;
  if (c.ride) { // 4.14: passageiro: está no barco do capitão. Longe dele, vale a posição do barco (quem decide é o servidor).
    const cap = byPid(c.ride.cap);
    if (!cap || cap.rkey !== c.rkey || !cap.p) return;
    if (dist(cap.p, m.p) > 26) m.p = cap.p.slice();
  } else if (c.p) {
    const dd = dist(c.p, m.p);
    const maxSpeed = c.onBoat && isArchiRegion(c.region) ? BOAT_MAX_SPEED : mt || c.mt ? 16 * (MOUNTS[mt || c.mt]?.speed || 1.6) * 0.95 : 16;
    // renascer (depois de cair) e descer de um barco no cais são saltos permitidos
    const jumpOk = (c.dead && !m.dead && tpAllowed(c.region, m.p)) || (c.rideOffUntil > t && nearPort(c.region, m.p, 30));
    if (dd > maxSpeed * dt + 6 && !jumpOk) { c.flags++; send(c, { t: 'correct', p: c.p }); return; }
    c.spd = (c.spd || 0) * 0.5 + (dd / dt) * 0.5;
  }
  c.p = m.p; c.lastMove = t; c.mt = c.ride ? null : mt;
  if (c.trail) trailSample(c);
  c.bt = c.onBoat && isArchiRegion(c.region) && typeof m.bt === 'string' && validCfg(m.bt) && m.bt === boatCfgOf(d.x3) ? m.bt : null; // 4.6: só o barco que o personagem tem
  c.f = num(m.f); c.a = clean(m.a, 12); c.sw = !!m.sw; c.blocking = !!m.blk; c.lvl = d.prog.level || 1;
  // 4.0: vida conferida pelo livro-caixa do servidor (vitals.js)
  const st = statsOf(c), fix = reportVitals(c, st, t, num(m.hp, NaN), !!m.dead);
  c.hp = c.v ? c.v.hp : Math.max(0, num(m.hp)); c.mhp = st.maxHp; c.dead = c.v ? c.v.dead : !!m.dead;
  if (fix) send(c, { t: 'vfix', ...fix });
}

// ---------------------------------------------------------------- grupos (com tolerância a quedas de conexão)
const parties = new Map(); // id → {id, leader(charId), members:Set(charId), inst:{região→id}, gone:Map(charId→timer)}
function partyInfo(P) { return { id: P.id, code: P.code && roomCodes.get(P.code) === P.id ? P.code : null, leader: P.leader, members: [...P.members].map((id) => { const m = online(id); return { id: m?.id, charId: id, name: m?.char.name || db.chars[id]?.name, lvl: m?.save?.prog?.level || db.chars[id]?.data?.prog?.level || 1, hp: m?.hp, mhp: m?.mhp, region: m?.region, online: !!m }; }) }; }
function partyBroadcast(P, o) { for (const id of P.members) { const m = online(id); if (m) send(m, o); } }
function partyUpdate(P) { const info = partyInfo(P); partyBroadcast(P, { t: 'party', info }); }
const partyOfChar = (charId) => { for (const P of parties.values()) if (P.members.has(charId)) return P; return null; };
function leavePartyById(charId) {
  const P = partyOfChar(charId); if (!P) return;
  P.members.delete(charId); P.gone?.delete(charId);
  const c = online(charId); if (c) { c.party = null; send(c, { t: 'party', info: null }); }
  if (P.members.size <= 1) { for (const id of P.members) { const m = online(id); if (m) { m.party = null; send(m, { t: 'party', info: null }); sys(m, 'O grupo foi desfeito.'); } } if (P.code) roomCodes.delete(P.code); parties.delete(P.id); return; }
  if (P.leader === charId) P.leader = [...P.members].find((id) => online(id)) || [...P.members][0];
  partyBroadcast(P, { t: 'system', msg: `${db.chars[charId]?.name || '?'} saiu do grupo.` });
  partyUpdate(P);
}
const leaveParty = (c) => leavePartyById(c.char.id);
// Salas com código: o código leva direto ao grupo de quem o criou (máx. 5). Some quando o grupo acaba.
const ROOM_WORDS = ['LOBO', 'URSO', 'RAPOSA', 'CORUJA', 'DRAGAO', 'FENIX', 'TIGRE', 'FALCAO', 'BALEIA', 'POLVO', 'CERVO', 'LINCE', 'GRIFO', 'COBRA', 'TOURO', 'GATO',
  'PEDRA', 'NUVEM', 'TROVAO', 'BRISA', 'CHAMA', 'GELO', 'LUA', 'SOL', 'ESTRELA', 'COMETA', 'RIO', 'ONDA', 'ILHA', 'FAROL', 'TORRE', 'ESPADA', 'ESCUDO', 'MAGO', 'RUNA', 'CRISTAL', 'FLORESTA', 'VULCAO', 'BRUMA', 'AURORA'];
const roomCodes = new Map(); // código -> id do grupo
function newRoomCode() {
  for (let i = 0; i < 50; i++) {
    const code = ROOM_WORDS[crypto.randomInt(ROOM_WORDS.length)] + '-' + (1000 + crypto.randomInt(9000));
    const pid = roomCodes.get(code); if (!pid || !parties.get(pid)) return code;
  }
  return null;
}
function onParty(c, m) {
  const op = m.op;
  if (op === 'room') { // criar sala (ou mostrar o código da sala atual)
    let P = c.party && parties.get(c.party);
    if (!P) { P = { id: newId('g'), leader: c.char.id, members: new Set([c.char.id]), inst: {}, gone: new Map() }; parties.set(P.id, P); c.party = P.id; }
    if (!P.code || roomCodes.get(P.code) !== P.id) { P.code = newRoomCode(); if (!P.code) return sys(c, 'Não foi possível criar a sala agora. Tente de novo.'); roomCodes.set(P.code, P.id); }
    send(c, { t: 'roomcode', code: P.code });
    return partyUpdate(P);
  }
  if (op === 'join') { // entrar com código
    if (!c.roomBucket.take() || !ipBucket(c.ip, 'room', 0.2, 10).take()) return send(c, { t: 'roomjoin', ok: false, msg: 'Muitas tentativas. Aguarde um pouco.' });
    const code = String(m.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^([A-Z]+)(\d+)$/, '$1-$2').slice(0, 20);
    const pid = roomCodes.get(code), P = pid && parties.get(pid);
    if (!P || P.code !== code) return send(c, { t: 'roomjoin', ok: false, msg: 'Código não encontrado. Confira as letras e os números.' });
    if (P.members.has(c.char.id)) return send(c, { t: 'roomjoin', ok: true, msg: 'Você já está nessa sala.' });
    if (P.members.size >= 5) return send(c, { t: 'roomjoin', ok: false, msg: 'A sala está cheia (máx. 5).' });
    leaveParty(c);
    P.members.add(c.char.id); c.party = P.id;
    partyBroadcast(P, { t: 'system', msg: `${c.char.name} entrou na sala pelo código.` });
    runEco(c, 'stat', { key: 'parties' }, { internal: true, silent: true });
    const leader = online(P.leader);
    send(c, { t: 'roomjoin', ok: true, msg: `Você entrou na sala de ${leader?.char.name || db.chars[P.leader]?.name || 'seu amigo'}!`, region: leader?.region || null });
    audit('room.join', c, { code });
    return partyUpdate(P);
  }
  if (op === 'invite') {
    const tc = byName(m.target);
    if (!tc || tc === c) return sys(c, 'Jogador não encontrado.');
    if (tc.party) return sys(c, `${tc.char.name} já está em um grupo.`);
    const P = c.party && parties.get(c.party);
    if (P && P.members.size >= 5) return sys(c, 'O grupo está cheio (máx. 5).');
    tc.invites.set('party', c.char.id);
    send(tc, { t: 'invite', kind: 'party', from: c.char.name });
    sys(c, `Convite de grupo enviado a ${tc.char.name}.`);
  } else if (op === 'accept') {
    const fromId = c.invites.get('party'); const fc = fromId && online(fromId);
    c.invites.delete('party');
    if (!fc) return sys(c, 'O convite expirou.');
    leaveParty(c);
    let P = fc.party && parties.get(fc.party);
    if (!P) { P = { id: newId('g'), leader: fc.char.id, members: new Set([fc.char.id]), inst: {}, gone: new Map() }; parties.set(P.id, P); fc.party = P.id; }
    if (P.members.size >= 5) return sys(c, 'O grupo está cheio.');
    P.members.add(c.char.id); c.party = P.id;
    partyBroadcast(P, { t: 'system', msg: `${c.char.name} entrou no grupo.` });
    runEco(c, 'stat', { key: 'parties' }, { internal: true, silent: true });
    partyUpdate(P);
  } else if (op === 'decline') { c.invites.delete('party'); }
  else if (op === 'leave') leaveParty(c);
  else if (op === 'kick') {
    const P = c.party && parties.get(c.party); if (!P || P.leader !== c.char.id) return sys(c, 'Apenas o líder pode remover membros.');
    const tid = [...P.members].find((id) => db.chars[id]?.name.toLowerCase() === String(m.target || '').toLowerCase());
    if (!tid || tid === c.char.id) return sys(c, 'Membro não encontrado.');
    leavePartyById(tid); const tc = online(tid); if (tc) sys(tc, 'Você foi removido do grupo.');
  }
}

// ---------------------------------------------------------------- guildas 3.0 (persistentes)
const guildOf = (c) => c.char && db.chars[c.char.id]?.guild && db.guilds[db.chars[c.char.id].guild];
const guildRank = (G, charId) => G.members[charId];
const can = (G, charId, perm) => { const r = G.members[charId]; return r === 'lider' || !!G.perms[r]?.[perm]; };
const guildLevelOf = (xp) => { let l = 1; while (l < GUILD_LEVELS.length && xp >= GUILD_LEVELS[l]) l++; return l; };
const weekKeyOf = (t) => { const d = new Date(t); const day = (d.getUTCDay() + 6) % 7; return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10); };
function guildMissions(G) {
  const wk = weekKeyOf(now());
  if (!G.missions || G.missions.week !== wk) {
    const h = (s) => { let x = 7; for (const ch of s) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
    const list = [...GUILD_MISSION_POOL].sort((a, b) => h(wk + G.name + a.id) - h(wk + G.name + b.id)).slice(0, GUILD_MISSION_COUNT);
    G.missions = { week: wk, list: list.map((d) => ({ id: d.id, p: 0, done: false })) }; G.contrib = {}; markDirty();
  }
  return G.missions;
}
function guildLog(G, text) { G.history.unshift({ at: now(), text }); if (G.history.length > 60) G.history.length = 60; }
function guildAddXp(G, n) {
  const before = G.level; G.xp += n; G.level = guildLevelOf(G.xp);
  if (G.level > before) { guildLog(G, `A guilda alcançou o nível ${G.level}!`); guildBroadcast(G, { t: 'notify', kind: 'guild', msg: `Guilda nível ${G.level}! Cofre e limite de membros ampliados.` }); }
  for (const A of GUILD_ACHIEVEMENTS) {
    if (G.ach[A.id]) continue;
    const v = A.stat === 'level' ? G.level : A.stat === 'missions' ? G.missionsDone : Object.keys(G.members).length;
    if (v >= A.goal) { G.ach[A.id] = now(); guildLog(G, `Conquista da guilda: ${A.name}`); guildBroadcast(G, { t: 'notify', kind: 'ach', msg: `Conquista da guilda: ${A.name}` }); }
  }
}
// progresso coletivo: cada operação confirmada de um membro conta para as missões da semana
function guildProgress(charId, kind, n) {
  const key = db.chars[charId]?.guild, G = key && db.guilds[key]; if (!G) return;
  const M = guildMissions(G);
  for (const x of M.list) {
    const D = GUILD_MISSION_POOL.find((d) => d.id === x.id); if (!D || x.done || D.kind !== kind) continue;
    x.p = Math.min(D.n, x.p + n); G.contrib[charId] = (G.contrib[charId] || 0) + n;
    if (x.p >= D.n) {
      x.done = true; G.missionsDone++; G.bank.gold = Math.min(MAX_GOLD, G.bank.gold + D.gold);
      guildLog(G, `Missão concluída: ${D.name} (+${D.gxp} XP da guilda, +${D.gold} ouro no cofre)`);
      guildBroadcast(G, { t: 'notify', kind: 'guild', msg: `Missão da guilda concluída: ${D.name}!` });
      for (const id of Object.keys(G.contrib)) if (G.members[id]) { runEco(id, 'stat', { key: 'guildMissions' }, { internal: true }); runEco(id, 'stat', { key: 'guildContrib', n: G.contrib[id] }, { internal: true }); }
      guildAddXp(G, D.gxp);
    }
    markDirty();
  }
}
function guildInfo(G, viewer) {
  const M = guildMissions(G);
  return { name: G.name, motd: G.motd || '', desc: G.desc, emblem: G.emblem, level: G.level, xp: G.xp, next: GUILD_LEVELS[G.level] ?? null, leader: G.leader, maxMembers: guildMaxMembers(G.level), bankSlots: guildBankSlots(G.level),
    perms: G.perms, myRank: G.members[viewer] || null,
    members: Object.entries(G.members).map(([id, rank]) => ({ name: db.chars[id]?.name || '?', rank, online: !!online(id), lvl: db.chars[id]?.data?.prog?.level || 1, contrib: G.contrib[id] || 0 })),
    bank: { gold: G.bank.gold, items: G.bank.items, log: G.bank.log.slice(0, 40) }, history: G.history.slice(0, 30), posts: G.posts.slice(0, 30),
    missions: M.list.map((x) => ({ ...x, def: GUILD_MISSION_POOL.find((d) => d.id === x.id) })), ach: G.ach, missionsDone: G.missionsDone };
}
function guildBroadcast(G, o) { for (const id of Object.keys(G.members)) { const m = online(id); if (m) send(m, o); } }
const guildRefresh = (G) => { for (const id of Object.keys(G.members)) { const m = online(id); if (m) send(m, { t: 'guild', info: guildInfo(G, id) }); } };
function onGuild(c, m) {
  const ch = db.chars[c.char.id], G = guildOf(c), op = m.op, me = c.char.id;
  if (op === 'create') {
    if (G) return sys(c, 'Você já está em uma guilda.');
    const name = clean(m.name, 20);
    if (!/^[A-Za-zÀ-ÿ0-9 ]{3,20}$/.test(name)) return sys(c, 'Nome de guilda inválido (3–20 letras/números).');
    const key = name.toLowerCase();
    if (db.guilds[key]) return sys(c, 'Já existe uma guilda com esse nome.');
    if ((ch.data.inv.gold || 0) < 500) return sys(c, 'Fundar uma guilda custa 500 de ouro.');
    applyOps(c, [{ gold: -500 }]);
    db.guilds[key] = { name, leader: me, members: { [me]: 'lider' }, created: now(), motd: 'Bem-vindos!' }; migrateGuild(db.guilds[key]);
    ch.guild = key; markDirty(); saveNow(); audit('guild.create', c, { guild: name });
    runEco(c, 'stat', { key: 'guildFounded' }, { internal: true }); runEco(c, 'stat', { key: 'guildJoined' }, { internal: true });
    sys(c, `Guilda ${name} fundada!`); return guildRefresh(db.guilds[key]);
  }
  if (op === 'accept') {
    const key = c.invites.get('guild'); c.invites.delete('guild');
    const T = key && db.guilds[key]; if (!T) return sys(c, 'O convite expirou.');
    if (ch.guild) return sys(c, 'Saia da guilda atual antes.');
    if (Object.keys(T.members).length >= guildMaxMembers(T.level)) return sys(c, 'A guilda está cheia.');
    T.members[me] = 'membro'; ch.guild = key; guildLog(T, `${c.char.name} entrou na guilda.`); markDirty(); saveNow();
    runEco(c, 'stat', { key: 'guildJoined' }, { internal: true }); guildAddXp(T, 0);
    guildBroadcast(T, { t: 'system', msg: `${c.char.name} entrou na guilda.` }); return guildRefresh(T);
  }
  if (!G) return send(c, { t: 'guild', info: null });
  const targetId = () => Object.keys(G.members).find((id) => db.chars[id]?.name.toLowerCase() === String(m.target || '').toLowerCase());
  const rankIdx = (r) => GUILD_RANKS.indexOf(r);
  if (op === 'invite') {
    if (!can(G, me, 'invite')) return sys(c, 'Seu cargo não pode convidar.');
    const tc = byName(m.target); if (!tc) return sys(c, 'Jogador não encontrado.');
    if (db.chars[tc.char.id].guild) return sys(c, 'Esse jogador já tem guilda.');
    tc.invites.set('guild', ch.guild); send(tc, { t: 'invite', kind: 'guild', from: c.char.name, guild: G.name }); return sys(c, 'Convite enviado.');
  }
  if (op === 'leave') {
    delete G.members[me]; ch.guild = null; guildLog(G, `${c.char.name} saiu da guilda.`);
    if (G.leader === me) { const next = Object.keys(G.members).sort((a, b) => rankIdx(G.members[a]) - rankIdx(G.members[b]))[0]; if (next) { G.leader = next; G.members[next] = 'lider'; guildLog(G, `${db.chars[next].name} é o novo líder.`); } else delete db.guilds[G.name.toLowerCase()]; }
    markDirty(); saveNow();
    send(c, { t: 'guild', info: null }); return guildRefresh(G);
  }
  if (op === 'kick' || op === 'promote' || op === 'demote') {
    const tid = targetId(); if (!tid || tid === me) return sys(c, 'Membro não encontrado.');
    const perm = op === 'kick' ? 'kick' : 'promote';
    if (!can(G, me, perm)) return sys(c, 'Seu cargo não permite isso.');
    if (rankIdx(G.members[tid]) <= rankIdx(G.members[me])) return sys(c, 'Você só pode gerenciar cargos abaixo do seu.');
    if (op === 'kick') { delete G.members[tid]; db.chars[tid].guild = null; guildLog(G, `${db.chars[tid].name} foi removido por ${c.char.name}.`); const tc = online(tid); if (tc) { send(tc, { t: 'guild', info: null }); sys(tc, 'Você foi removido da guilda.'); } }
    else {
      const ni = rankIdx(G.members[tid]) + (op === 'promote' ? -1 : 1);
      if (ni < 1 || ni >= GUILD_RANKS.length || ni <= rankIdx(G.members[me])) return sys(c, 'Cargo inválido.');
      G.members[tid] = GUILD_RANKS[ni]; guildLog(G, `${db.chars[tid].name} agora é ${GUILD_RANKS[ni]}.`);
    }
    markDirty(); saveNow(); return guildRefresh(G);
  }
  if (op === 'transfer') { // líder passa a liderança
    if (G.leader !== me) return; const tid = targetId(); if (!tid || tid === me) return;
    G.members[me] = 'oficial'; G.members[tid] = 'lider'; G.leader = tid; guildLog(G, `${c.char.name} passou a liderança para ${db.chars[tid].name}.`); markDirty(); return guildRefresh(G);
  }
  if (op === 'motd') { if (!can(G, me, 'motd')) return; G.motd = clean(m.text, 120); markDirty(); return guildRefresh(G); }
  if (op === 'desc') { if (!can(G, me, 'desc')) return sys(c, 'Seu cargo não pode editar a descrição.'); G.desc = clean(m.text, 300); G.emblem = Math.max(0, Math.min(GUILD_EMBLEMS.length - 1, Math.floor(num(m.emblem, G.emblem)))); guildLog(G, `${c.char.name} atualizou a descrição/emblema.`); markDirty(); return guildRefresh(G); }
  if (op === 'perms') {
    if (G.leader !== me) return sys(c, 'Apenas o líder define as permissões.');
    for (const r of ['oficial', 'veterano', 'membro']) for (const p of Object.keys(GUILD_DEFAULT_PERMS.oficial)) if (typeof m.perms?.[r]?.[p] === 'boolean') G.perms[r][p] = m.perms[r][p];
    guildLog(G, 'O líder alterou as permissões dos cargos.'); markDirty(); return guildRefresh(G);
  }
  if (op === 'post') {
    if (!c.chatBucket.take()) return sys(c, 'Aguarde antes de publicar de novo.');
    const text = clean(m.text, 240); if (!text) return;
    G.posts.unshift({ at: now(), from: c.char.name, text }); if (G.posts.length > 30) G.posts.length = 30; markDirty(); return guildRefresh(G);
  }
  if (op === 'bank_dep' || op === 'bank_wd') {
    if (!c.marketBucket.take()) return sys(c, 'Aguarde um pouco.');
    if (!can(G, me, op)) return sys(c, 'Seu cargo não tem acesso a essa operação do cofre.');
    const B = G.bank;
    try {
      if (op === 'bank_dep') {
        if (m.gold) {
          const g = Math.floor(num(m.gold)); if (g < 1 || ch.data.inv.gold < g) return sys(c, 'Ouro insuficiente.');
          applyOps(c, [{ gold: -g }]); B.gold = Math.min(MAX_GOLD, B.gold + g); B.log.unshift({ at: now(), who: c.char.name, op: 'dep', gold: g });
        } else {
          const it = ch.data.inv.items.find((x) => x && x.uid === m.uid); if (!it) return sys(c, 'Item não encontrado.');
          if (ITEMS[it.id].type === 'quest' || ITEMS[it.id].noTrade) return sys(c, 'Este item não pode ir para o cofre.');
          if (B.items.length >= guildBankSlots(G.level)) return sys(c, 'O cofre está cheio.');
          const qty = Math.max(1, Math.min(it.qty, Math.floor(num(m.qty, it.qty))));
          applyOps(c, [{ remove: it.uid, qty }]);
          B.items.push({ ...it, qty, uid: crypto.randomBytes(6).toString('hex') }); B.log.unshift({ at: now(), who: c.char.name, op: 'dep', item: it.id, qty });
        }
        runEco(c, 'stat', { key: 'guildDeposits' }, { internal: true });
      } else {
        if (m.gold) {
          const g = Math.floor(num(m.gold)); if (g < 1 || B.gold < g) return sys(c, 'O cofre não tem esse ouro.');
          B.gold -= g; applyOps(c, [{ gold: g }]); B.log.unshift({ at: now(), who: c.char.name, op: 'wd', gold: g });
        } else {
          const i = B.items.findIndex((x) => x.uid === m.uid); if (i < 0) return sys(c, 'Item não está mais no cofre.');
          if (!freeSlots(ch.data.inv)) return sys(c, 'Inventário cheio.');
          const it = B.items.splice(i, 1)[0];
          try { applyOps(c, [{ add: it }]); } catch (e) { B.items.push(it); throw e; }
          B.log.unshift({ at: now(), who: c.char.name, op: 'wd', item: it.id, qty: it.qty });
        }
      }
      if (B.log.length > 100) B.log.length = 100;
      audit('guild.' + op, c, { guild: G.name, gold: m.gold ? Math.floor(num(m.gold)) : undefined });
      markDirty(); saveNow(); return guildRefresh(G);
    } catch (e) { return sys(c, 'Cofre: ' + e.message); }
  }
  return send(c, { t: 'guild', info: guildInfo(G, me) });
}

// ---------------------------------------------------------------- chat
function onChat(c, m) {
  if (!c.chatBucket.take()) return sys(c, 'Calma! Você está enviando mensagens rápido demais.');
  const msg = clean(m.msg, 200); if (!msg) return;
  const from = c.char.name, ch = m.ch;
  if (ch === 'grupo') { const P = c.party && parties.get(c.party); if (!P) return sys(c, 'Você não está em um grupo.'); partyBroadcast(P, { t: 'chat', ch, from, msg }); }
  else if (ch === 'guilda') { const G = guildOf(c); if (!G) return sys(c, 'Você não está em uma guilda.'); guildBroadcast(G, { t: 'chat', ch, from, msg }); }
  else if (ch === 'privado') { const tc = byName(m.to); if (!tc) return sys(c, 'Jogador não está online. Envie uma carta pelo correio.'); send(tc, { t: 'chat', ch, from, to: tc.char.name, msg }); send(c, { t: 'chat', ch, from, to: tc.char.name, msg }); }
  else for (const o of clients) if (o.char) send(o, { t: 'chat', ch: 'geral', from, msg });
}

// ---------------------------------------------------------------- movimentações de inventário entre jogadores
// (troca, mercado, correio, cofre): feitas na cópia do servidor; o navegador recebe as mesmas operações.
function applyOps(c, ops) {
  const ch = db.chars[c.char.id];
  const inv = ch.data.inv;
  const snap = JSON.stringify(inv);
  try {
    for (const op of ops) {
      if (op.gold) { if (inv.gold + op.gold < 0) throw new Error('ouro insuficiente'); inv.gold = Math.min(MAX_GOLD, inv.gold + op.gold); }
      if (op.remove) { const i = inv.items.findIndex((x) => x && x.uid === op.remove); if (i < 0) throw new Error('item ausente'); const it = inv.items[i]; if (op.qty && op.qty < it.qty) it.qty -= op.qty; else inv.items[i] = null; }
      if (op.add) { const i = inv.items.indexOf(null); if (i < 0) throw new Error('inventário cheio'); inv.items[i] = op.add; (ch.data.x3.coll ||= {})[op.add.id] = 1; if (EQUIP_KEYS.includes(ITEMS[op.add.id].type) && !ch.data.x3.wardrobe.includes(op.add.id)) ch.data.x3.wardrobe.push(op.add.id); }
    }
  } catch (e) { ch.data.inv = JSON.parse(snap); throw e; } // tudo ou nada
  ch.rev++; ch.savedAt = now(); markDirty();
  if (c.ws) { c.save = ch.data; c.statsDirty = true; send(c, { t: 'invops', ops, rev: ch.rev }); }
}
function opsFor(charId, ops) { const c = online(charId); applyOps(c || { char: { id: charId } }, ops); }
const freeSlots = (inv) => inv.items.filter((x) => !x).length;
// --- troca direta (dupla confirmação + revalidação na cópia do servidor no momento da execução)
const trades = new Map();
function tradeOf(c) { return c.trade && trades.get(c.trade); }
function tradeView(T) { const view = (c) => ({ name: c.char.name, items: T.offer[c.char.id].items.map(([uid, qty]) => { const it = db.chars[c.char.id].data.inv.items.find((x) => x && x.uid === uid); return it ? { ...it, qty } : null; }).filter(Boolean), gold: T.offer[c.char.id].gold, lock: !!T.lock[c.char.id], ok: !!T.ok[c.char.id] }); return { id: T.id, a: view(T.a), b: view(T.b) }; }
function tradeUpdate(T) { const v = tradeView(T); send(T.a, { t: 'trade', op: 'state', view: v, me: 'a' }); send(T.b, { t: 'trade', op: 'state', view: v, me: 'b' }); }
function tradeClose(T, msg) { trades.delete(T.id); for (const c of [T.a, T.b]) { c.trade = null; send(c, { t: 'trade', op: 'closed', msg }); } }
function syncLayout(c, m) {
  const ch = db.chars[c.char.id]; if (!(m.inv && m.rev === ch.rev)) return;
  const before = ch.data.inv.equipment.weapon?.uid || null;
  ch.data.inv = mergeInv(ch.data.inv, m.inv, ch.data.prog?.level || 1);
  // 4.1: desequipar o pincel (ou trocar de arma) apaga a habilidade pintada
  if (before !== (ch.data.inv.equipment.weapon?.uid || null)) { c.statsDirty = true; brushClear(c); }
}
function onTrade(c, m) {
  const op = m.op;
  if (op === 'request') {
    const tc = byName(m.target);
    if (!tc || tc === c) return sys(c, 'Jogador não encontrado.');
    if (tc.rkey !== c.rkey || !tc.p || !c.p || dist(tc.p, c.p) > 12) return sys(c, 'Fique perto do outro jogador para negociar.');
    if (tc.trade || c.trade) return sys(c, 'Alguém já está negociando.');
    tc.invites.set('trade', c.char.id); send(tc, { t: 'invite', kind: 'trade', from: c.char.name }); sys(c, 'Pedido de troca enviado.');
    return;
  }
  if (op === 'accept') {
    const fid = c.invites.get('trade'); c.invites.delete('trade'); const fc = fid && online(fid);
    if (!fc || fc.trade || c.trade) return sys(c, 'O pedido expirou.');
    const T = { id: newId('t'), a: fc, b: c, offer: { [fc.char.id]: { items: [], gold: 0 }, [c.char.id]: { items: [], gold: 0 } }, lock: {}, ok: {} };
    trades.set(T.id, T); fc.trade = c.trade = T.id; tradeUpdate(T); return;
  }
  const T = tradeOf(c); if (!T) return;
  const other = T.a === c ? T.b : T.a;
  if (op === 'cancel') return tradeClose(T, `${c.char.name} cancelou a troca.`);
  if (op === 'offer') {
    if (T.lock[c.char.id]) return;
    syncLayout(c, m);
    const inv = db.chars[c.char.id].data.inv, items = [];
    for (const [uid, qty] of (Array.isArray(m.items) ? m.items : []).slice(0, 8)) {
      const it = inv.items.find((x) => x && x.uid === uid);
      if (!it || ITEMS[it.id].type === 'quest' || ITEMS[it.id].noTrade || items.some((x) => x[0] === uid)) continue;
      items.push([uid, Math.max(1, Math.min(it.qty, Math.floor(num(qty, 1))))]);
    }
    T.offer[c.char.id] = { items, gold: Math.max(0, Math.min(inv.gold, Math.floor(num(m.gold)))) };
    T.lock = {}; T.ok = {}; // qualquer mudança exige nova confirmação dos dois
    return tradeUpdate(T);
  }
  if (op === 'lock') { T.lock[c.char.id] = true; return tradeUpdate(T); }
  if (op === 'confirm') {
    if (!T.lock[c.char.id] || !T.lock[other.char.id]) return sys(c, 'Os dois precisam travar a oferta antes de confirmar.');
    T.ok[c.char.id] = true; tradeUpdate(T);
    if (T.ok[T.a.char.id] && T.ok[T.b.char.id]) executeTrade(T);
  }
}
function executeTrade(T) {
  const A = T.a, B = T.b;
  const oa = T.offer[A.char.id], ob = T.offer[B.char.id];
  const chA = db.chars[A.char.id], chB = db.chars[B.char.id];
  const check = (ch, o) => { if (ch.data.inv.gold < o.gold) return false; for (const [uid, q] of o.items) { const it = ch.data.inv.items.find((x) => x && x.uid === uid); if (!it || it.qty < q) return false; } return true; };
  if (!check(chA, oa) || !check(chB, ob)) return tradeClose(T, 'Troca cancelada: os itens mudaram.');
  if (freeSlots(chA.data.inv) + oa.items.length < ob.items.length || freeSlots(chB.data.inv) + ob.items.length < oa.items.length) return tradeClose(T, 'Troca cancelada: inventário cheio.');
  const take = (ch, o) => o.items.map(([uid, q]) => { const it = ch.data.inv.items.find((x) => x && x.uid === uid); return { ...it, qty: q, uid: crypto.randomBytes(6).toString('hex') }; });
  const itemsA = take(chA, oa), itemsB = take(chB, ob);
  const snapshotT = JSON.stringify([chA.data.inv, chB.data.inv, chA.rev, chB.rev]);
  try {
    applyOps(A, [...oa.items.map(([uid, q]) => ({ remove: uid, qty: q })), { gold: ob.gold - oa.gold }, ...itemsB.map((it) => ({ add: it }))]);
    applyOps(B, [...ob.items.map(([uid, q]) => ({ remove: uid, qty: q })), { gold: oa.gold - ob.gold }, ...itemsA.map((it) => ({ add: it }))]);
  } catch (e) {
    const [ia, ib, ra, rb] = JSON.parse(snapshotT); chA.data.inv = ia; chB.data.inv = ib; chA.rev = ra + 1; chB.rev = rb + 1; // desfaz (tudo ou nada)
    for (const c of [A, B]) send(c, { t: 'eco', k: 'sync', ok: true, fx: [], data: snapshot(db.chars[c.char.id].data), rev: db.chars[c.char.id].rev });
    return tradeClose(T, 'Troca cancelada: ' + e.message);
  }
  saveNow();
  audit('trade', A, { with: B.char.name, gaveItems: oa.items.length, gaveGold: oa.gold, gotItems: ob.items.length, gotGold: ob.gold });
  for (const c of [A, B]) runEco(c, 'stat', { key: 'trades' }, { internal: true });
  tradeClose(T, 'Troca concluída!');
}

// ---------------------------------------------------------------- mercado 3.0 (custódia, histórico, notificações)
const itemCat = (id) => { const t = ITEMS[id].type; return t === 'weapon' ? 'weapon' : ['helmet', 'armor', 'gloves', 'legs', 'boots'].includes(t) ? 'armor' : ['ring', 'amulet', 'relic'].includes(t) ? 'acc' : ['consumable', 'material'].includes(t) ? t : 'other'; };
function marketList(c) {
  const ch = db.chars[c.char.id];
  send(c, { t: 'market', op: 'list', now: now(), list: db.market.map((l) => ({ id: l.id, item: l.item, price: l.price, seller: l.sellerName, mine: l.seller === c.char.id, cat: itemCat(l.item.id), at: l.created, exp: l.created + MARKET_DAYS * 86400e3 })),
    hist: (ch.mhist || []).slice(0, 50) });
}
function priceHistory(id) { return db.marketHist.filter((h) => h.id === id).slice(-30).map((h) => ({ at: h.at, unit: Math.round(h.price / h.qty) })); }
function onMarket(c, m) {
  const ch = db.chars[c.char.id];
  if (!c.marketBucket.take()) return sys(c, 'Aguarde um pouco antes da próxima operação no mercado.');
  const hist = (charId, e) => { const x = db.chars[charId]; if (!x) return; (x.mhist ||= []).unshift({ at: now(), ...e }); if (x.mhist.length > 50) x.mhist.length = 50; };
  try {
    if (m.op === 'list') return marketList(c);
    if (m.op === 'prices') return send(c, { t: 'market', op: 'prices', id: String(m.id), list: priceHistory(String(m.id)) });
    if (m.op === 'sell') {
      syncLayout(c, m);
      if (db.market.filter((l) => l.seller === c.char.id).length >= MARKET_MAX) return sys(c, `Limite de ${MARKET_MAX} anúncios.`);
      const it = ch.data.inv.items.find((x) => x && x.uid === m.uid); if (!it) return sys(c, 'Item não encontrado.');
      if (ITEMS[it.id].type === 'quest' || ITEMS[it.id].noTrade || ITEMS[it.id].noSell) return sys(c, 'Este item não pode ser vendido.');
      const qty = Math.max(1, Math.min(it.qty, Math.floor(num(m.qty, 1)))), price = Math.floor(num(m.price));
      if (price < 1 || price > 10_000_000) return sys(c, 'Preço inválido.');
      const item = { ...it, qty, uid: crypto.randomBytes(6).toString('hex') };
      applyOps(c, [{ remove: it.uid, qty }]);
      db.market.push({ id: newId('m'), seller: c.char.id, sellerName: c.char.name, item, price, created: now() });
      saveNow(); audit('market.sell', c, { id: item.id, qty, price });
      sys(c, `${ITEMS[item.id].name} anunciado por ${price} ouro.`); return marketList(c);
    }
    if (m.op === 'buy') {
      syncLayout(c, m);
      const i = db.market.findIndex((l) => l.id === m.id); if (i < 0) return sys(c, 'Anúncio não existe mais.');
      const L = db.market[i];
      if (L.seller === c.char.id) return sys(c, 'Você não pode comprar o próprio anúncio.');
      if (ch.data.inv.gold < L.price) return sys(c, 'Ouro insuficiente.');
      if (!freeSlots(ch.data.inv)) return sys(c, 'Inventário cheio.');
      db.market.splice(i, 1); // retira primeiro: ninguém mais compra o mesmo anúncio
      try { applyOps(c, [{ gold: -L.price }, { add: { ...L.item } }]); } catch (e) { db.market.splice(i, 0, L); throw e; }
      const net = Math.floor(L.price * (1 - MARKET_TAX));
      opsFor(L.seller, [{ gold: net }]);
      db.marketHist.push({ id: L.item.id, qty: L.item.qty, price: L.price, at: now() }); if (db.marketHist.length > 3000) db.marketHist.splice(0, 500);
      hist(c.char.id, { op: 'buy', id: L.item.id, qty: L.item.qty, price: L.price, other: L.sellerName });
      hist(L.seller, { op: 'sold', id: L.item.id, qty: L.item.qty, price: L.price, net, other: c.char.name });
      const sc = online(L.seller); if (sc) notify(sc, 'sale', `Vendido: ${ITEMS[L.item.id].name} por ${L.price} ouro (você recebeu ${net}).`);
      runEco(c, 'stat', { key: 'marketBuys' }, { internal: true }); runEco(L.seller, 'stat', { key: 'marketSales' }, { internal: true });
      saveNow(); audit('market.buy', c, { id: L.item.id, price: L.price, seller: L.sellerName });
      sys(c, `Você comprou ${ITEMS[L.item.id].name}.`); return marketList(c);
    }
    if (m.op === 'cancel') {
      const i = db.market.findIndex((l) => l.id === m.id && l.seller === c.char.id); if (i < 0) return;
      if (!freeSlots(ch.data.inv)) return sys(c, 'Libere um espaço no inventário.');
      const L = db.market.splice(i, 1)[0];
      try { applyOps(c, [{ add: L.item }]); } catch (e) { db.market.splice(i, 0, L); throw e; }
      saveNow(); return marketList(c);
    }
  } catch (e) { sys(c, 'Mercado: ' + e.message); }
}
// anúncios vencidos voltam ao vendedor pelo correio (nada se perde)
function tickMarket() {
  const t = now(), lim = MARKET_DAYS * 86400e3;
  for (const L of db.market.filter((l) => t - l.created > lim)) {
    db.market = db.market.filter((x) => x !== L);
    systemMail(L.seller, 'Anúncio expirado', `Seu anúncio de ${ITEMS[L.item.id].name} expirou e foi devolvido.`, 0, [L.item]);
  }
}

// ---------------------------------------------------------------- correio (anexos em custódia no servidor)
const mailView = (x, me) => ({ id: x.id, from: x.fromName, to: x.toName, subj: x.subj, text: x.text, gold: x.gold, items: x.items, at: x.at, exp: x.exp, read: !!x.read, claimed: !!x.claimed, mine: x.from === me, sys: !!x.sys, cod: 0 });
function mailList(c) {
  const me = c.char.id;
  send(c, { t: 'mail', op: 'list', inbox: db.mail.filter((x) => x.to === me && !x.delTo).map((x) => mailView(x, me)).reverse(), outbox: db.mail.filter((x) => x.from === me && !x.delFrom).map((x) => mailView(x, me)).reverse().slice(0, 40), limits: MAIL });
}
function systemMail(toId, subj, text, gold, items) {
  if (!db.chars[toId]) return;
  db.mail.push({ id: newId('ml'), to: toId, toName: db.chars[toId].name, from: null, fromName: 'Correio de Aethra', subj, text, gold: gold || 0, items: items || [], at: now(), exp: now() + MAIL.days * 86400e3, sys: true });
  markDirty(); const c = online(toId); if (c) { notify(c, 'mail', `Nova carta: ${subj}`); mailList(c); }
}
function onMail(c, m) {
  const ch = db.chars[c.char.id], me = c.char.id;
  if (m.op === 'list') return mailList(c);
  if (!c.mailBucket.take()) return sys(c, 'Aguarde um pouco antes da próxima carta.');
  try {
    if (m.op === 'send') {
      const opId = clean(m.opId, 40);
      if (opId && (ch.mailOps ||= []).includes(opId)) return mailList(c); // reenvio duplicado: ignora
      const to = charByName(m.to); if (!to) return sys(c, 'Destinatário não encontrado.');
      if (to.id === me) return sys(c, 'Você não pode enviar cartas para si mesmo.');
      const day = new Date().toISOString().slice(0, 10);
      ch.mailDay = ch.mailDay?.d === day ? ch.mailDay : { d: day, n: 0 };
      if (ch.mailDay.n >= MAIL.perDay) return sys(c, `Limite de ${MAIL.perDay} cartas por dia.`);
      if (db.mail.filter((x) => x.to === to.id && !x.delTo).length >= MAIL.maxInbox) return sys(c, 'A caixa de entrada do destinatário está cheia.');
      const subj = clean(m.subj, 40) || '(sem assunto)', text = clean(m.text, MAIL.maxText);
      const gold = Math.max(0, Math.floor(num(m.gold)));
      syncLayout(c, m);
      const uids = (Array.isArray(m.items) ? m.items : []).slice(0, MAIL.maxAttach);
      const ops = [{ gold: -(gold + MAIL.cost) }], items = [];
      for (const [uid, qty] of uids) {
        const it = ch.data.inv.items.find((x) => x && x.uid === uid);
        if (!it || ITEMS[it.id].type === 'quest' || ITEMS[it.id].noTrade || items.some((x) => x.from === uid)) return sys(c, 'Item inválido para envio.');
        const q = Math.max(1, Math.min(it.qty, Math.floor(num(qty, it.qty))));
        ops.push({ remove: uid, qty: q }); items.push({ ...it, qty: q, uid: crypto.randomBytes(6).toString('hex'), from: uid });
      }
      if (ch.data.inv.gold < gold + MAIL.cost) return sys(c, `Ouro insuficiente (custo do envio: ${MAIL.cost}).`);
      applyOps(c, ops); // tudo ou nada: se falhar, nada é removido
      const mail = { id: newId('ml'), to: to.id, toName: to.name, from: me, fromName: c.char.name, subj, text, gold, items: items.map(({ from, ...x }) => x), at: now(), exp: now() + MAIL.days * 86400e3, replyTo: m.replyTo ? clean(m.replyTo, 30) : null };
      db.mail.push(mail); ch.mailDay.n++;
      if (opId) { ch.mailOps.push(opId); if (ch.mailOps.length > 100) ch.mailOps.shift(); }
      saveNow(); audit('mail.send', c, { to: to.name, gold, items: items.length });
      runEco(c, 'stat', { key: 'mailsSent' }, { internal: true });
      const tc = online(to.id); if (tc) { notify(tc, 'mail', `Nova carta de ${c.char.name}: ${subj}`); mailList(tc); }
      sys(c, `Carta enviada para ${to.name}.`); return mailList(c);
    }
    const x = db.mail.find((y) => y.id === m.id); if (!x) return mailList(c);
    if (m.op === 'read') { if (x.to === me) { x.read = true; markDirty(); } return mailList(c); }
    if (m.op === 'claim') {
      if (x.to !== me || x.claimed) return mailList(c);
      if (freeSlots(ch.data.inv) < x.items.length) return sys(c, 'Libere espaço no inventário para receber os anexos.');
      x.claimed = true; // marca ANTES de entregar: um segundo pedido não recebe de novo
      try { applyOps(c, [...(x.gold ? [{ gold: x.gold }] : []), ...x.items.map((it) => ({ add: { ...it } }))]); }
      catch (e) { x.claimed = false; throw e; }
      x.read = true; saveNow(); audit('mail.claim', c, { id: x.id, gold: x.gold, items: x.items.length });
      return mailList(c);
    }
    if (m.op === 'delete') {
      if (x.to === me) { if ((x.gold || x.items.length) && !x.claimed) return sys(c, 'Receba os anexos antes de apagar a carta.'); x.delTo = true; }
      else if (x.from === me) x.delFrom = true;
      if (x.delTo && (x.delFrom || !x.from)) db.mail = db.mail.filter((y) => y !== x);
      markDirty(); return mailList(c);
    }
  } catch (e) { sys(c, 'Correio: ' + e.message); }
}
// cartas vencidas: anexos não recebidos voltam ao remetente
function tickMail() {
  const t = now();
  for (const x of db.mail.filter((y) => y.exp < t)) {
    db.mail = db.mail.filter((y) => y !== x);
    if (!x.claimed && (x.gold || x.items.length) && x.from) systemMail(x.from, 'Carta devolvida', `Sua carta para ${x.toName} não foi recebida a tempo; os anexos voltaram.`, x.gold, x.items);
  }
}

// ---------------------------------------------------------------- eventos dinâmicos e especiais
// 4.15: os eventos não começam sozinhos. Primeiro surge um PRESSÁGIO (js/content/omens.js) e os jogadores precisam
// cumpri-lo — tudo conferido aqui: criaturas derrotadas perto, pistas tocadas de perto e na ordem, selo rompido e
// guardiões derrotados, nível mínimo. Só então o evento começa.
const activeEvents = new Map(); // ilha → evento
const activeOmens = new Map();  // ilha → presságio
const nextEventAt = new Map();  // ilha → quando pode surgir o próximo presságio
const levelOf = (c) => db.chars[c.char?.id]?.data?.prog?.level || 1;
function eventMsg(ev, op) { return { t: 'wevent', op, id: ev.id, island: ev.island, idx: ev.idx, left: Math.max(0, (ev.endsAt - now()) / 1000), kills: ev.kills, goal: ev.goal, wave: ev.wave, waves: ev.waves.length, special: ev.special || null }; }
function omenMsg(o, op) { return { t: 'omen', op, id: o.id, island: o.island, idx: o.idx, type: o.type, pts: o.pts, got: o.got, need: o.need, done: [...o.done], sealed: o.sealed, left: Math.max(0, (o.endsAt - now()) / 1000), req: o.req, special: o.special || null }; }
function startOmen(island, forceType, special) {
  const list = WORLD_EVENTS[island]; if (!list?.length) return;
  let idxs = list.map((d, i) => i).filter((i) => OMEN_TYPES[list[i].type]);
  if (forceType) { const f = idxs.filter((i) => list[i].type === forceType); if (f.length) idxs = f; }
  if (!idxs.length) return;
  const idx = idxs[crypto.randomInt(idxs.length)], def = list[idx], T = OMEN_TYPES[def.type], seed = crypto.randomInt(1e9);
  const pts = omenPoints(island, def, seed);
  const need = T.kind === 'clues' ? pts.length : special && T.kind === 'kills' ? Math.ceil(T.need / 2) : T.need;
  const o = { id: newId('o'), island, idx, def, type: def.type, kind: T.kind, pts, got: 0, need, done: new Set(), sealed: T.kind === 'guard' ? true : undefined, endsAt: now() + OMEN_LIFE * 1000, req: omenLevel(island, def), helpers: new Set(), special };
  activeOmens.set(island, o);
  toRegion(island, omenMsg(o, 'start'));
}
function clearOmenGuards(o) {
  const R = regions.get(o.island); if (!R) return;
  for (const e of [...R.enemies.values()]) if (e.omen === o.id) { R.enemies.delete(e.id); toRegion(R.key, { t: 'edie', id: e.id, silent: true }); }
}
function endOmen(o, ok) {
  if (activeOmens.get(o.island) !== o) return;
  activeOmens.delete(o.island); clearOmenGuards(o);
  toRegion(o.island, { ...omenMsg(o, 'end'), ok });
  if (ok) startEvent(o.island, o.idx, o.special, o.helpers);
}
function omenStep(o, c) { o.got++; if (c) o.helpers.add(c.char.id); if (o.got >= o.need) endOmen(o, true); else toRegion(o.island, omenMsg(o, 'progress')); }
// criatura derrotada: guardião do altar, ou criatura comum da ilha perto dos tambores / da carroça
function omenKill(R, e) {
  const o = activeOmens.get(R.key); if (!o) return;
  if (e.omen) { if (e.omen === o.id && o.sealed === false) { for (const id of e.dmgBy.keys()) o.helpers.add(id); omenStep(o, null); } return; }
  if (o.kind !== 'kills' || e.dyn || e.wb || e.def.boss) return;
  if (Math.hypot(e.x - o.def.x, e.z - o.def.z) > OMEN_TYPES[o.type].r) return;
  const who = [...e.dmgBy.keys()].map(online).filter((c) => c && c.rkey === R.key && levelOf(c) >= o.req);
  if (!who.length) return; // só conta se quem derrotou tem o nível do presságio
  for (const c of who) o.helpers.add(c.char.id);
  omenStep(o, null);
}
function startEvent(island, idx, special, helpers) {
  const list = WORLD_EVENTS[island], def = list?.[idx]; if (!def) return;
  const waves = eventWaves(def, special);
  const ev = { id: newId('e'), island, idx, def, endsAt: now() + def.dur * 1000, kills: 0, goal: def.goal || 1, wave: 1, waves, rewarded: new Set(), participants: new Set(helpers || []), helpers: new Set(helpers || []), special };
  activeEvents.set(island, ev);
  if (def.type === 'invasao' || def.type === 'raro') { ev.goal = wavesTotal(waves); spawnWave(ev, 0); }
  if (def.type === 'chefe') { spawnWaveList(ev, [[def.boss, 1, (ENEMY_TYPES[def.boss].lvlRef || 10) + 2, true]]); ev.goal = 1; }
  toRegion(island, eventMsg(ev, 'start'));
}
function spawnWaveList(ev, list) {
  const R = getRegion(ev.island), def = ev.def;
  for (const [type, n, lvl, elite] of list) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = (def.r || 6) * (0.45 + Math.random() * 0.35);
    const e = addEnemy(R, `dyn#${++R.dyn}`, type, lvl, def.x + Math.sin(a) * d, def.z + Math.cos(a) * d, { dyn: true, event: ev.id, elite, hunt: ev.special === 'cacada' });
    toRegion(R.key, { t: 'espawn', ...enemyState(e) });
  }
}
function spawnWave(ev, k) { ev.wave = k + 1; spawnWaveList(ev, ev.waves[k]); }
function eventKill(e) {
  for (const ev of activeEvents.values()) {
    if (ev.id !== e.event) continue;
    for (const id of e.dmgBy.keys()) ev.participants.add(id);
    ev.kills++;
    // invasão: acabou a onda, vem a próxima
    const R = regions.get(ev.island);
    const left = R ? [...R.enemies.values()].filter((x) => x.event === ev.id && x.alive).length : 0;
    if (!left && ev.wave < ev.waves.length && ev.kills < ev.goal) { spawnWave(ev, ev.wave); toRegion(ev.island, { t: 'system', msg: ev.wave === ev.waves.length ? `${ev.def.name}: o capitão chegou!` : `${ev.def.name}: onda ${ev.wave} de ${ev.waves.length}!` }); }
    toRegion(ev.island, eventMsg(ev, 'progress'));
    if (ev.kills >= ev.goal && ['invasao', 'raro', 'chefe'].includes(ev.def.type)) endEvent(ev, true);
  }
}
function eventReward(c, ev) {
  if (ev.rewarded.has(c.char.id)) return; ev.rewarded.add(c.char.id);
  const r = ev.def.reward, helper = ev.helpers.has(c.char.id), mult = (ev.special ? 1.5 : 1) * EVENT_REWARD_MULT * (helper ? 1.2 : 1);
  runEco(c, 'event', { name: ev.def.name, reward: { xp: Math.round(r.xp * mult), gold: Math.round((r.gold || 0) * mult), items: r.items || [] } }, { internal: true });
  if (helper) sys(c, 'Bônus do presságio: +20% por ter ajudado a despertar o evento.');
}
function endEvent(ev, ok) {
  activeEvents.delete(ev.island);
  if (ok) for (const c of regionClients(ev.island)) {
    const near = c.p && Math.hypot(c.p[0] - ev.def.x, c.p[2] - ev.def.z) < (ev.def.r || 10) + 40;
    if (ev.participants.has(c.char.id) || near) eventReward(c, ev);
  }
  const R = regions.get(ev.island);
  if (R) for (const e of [...R.enemies.values()]) if (e.event === ev.id) { R.enemies.delete(e.id); toRegion(R.key, { t: 'edie', id: e.id, silent: true }); }
  toRegion(ev.island, { ...eventMsg(ev, 'end'), ok });
}
function onEventAct(c, m) {
  if (!c.evBucket.take()) return;
  // 4.15: presságios — pista tocada de perto (e na ordem) ou selo do altar rompido; nível conferido
  if (m.op === 'clue' || m.op === 'seal') {
    const o = activeOmens.get(c.region); if (!o || o.id !== m.id || !c.p) return;
    if (levelOf(c) < o.req) return sys(c, `Você precisa do nível ${o.req} para cumprir este presságio.`);
    if (m.op === 'clue' && o.kind === 'clues') {
      const i = Math.floor(num(m.i, -1)), P = o.pts[i];
      if (!P || o.done.has(i)) return;
      if (OMEN_TYPES[o.type].order && i !== o.got) return sys(c, 'Esta não é a próxima pista.');
      if (Math.hypot(c.p[0] - P[0], c.p[2] - P[1]) > OMEN_CLUE_R + 2) return;
      o.done.add(i); omenStep(o, c);
    } else if (m.op === 'seal' && o.kind === 'guard' && o.sealed) {
      if (Math.hypot(c.p[0] - o.def.x, c.p[2] - o.def.z) > OMEN_SEAL_R + 2) return;
      o.sealed = false; o.helpers.add(c.char.id);
      const R = getRegion(o.island), type = omenGuardian(o.island), lvl = eventLevel(o.island, o.def);
      for (let i = 0; i < o.need; i++) {
        const a = (i / o.need) * Math.PI * 2, e = addEnemy(R, `dyn#${++R.dyn}`, type, lvl, o.def.x + Math.sin(a) * 6, o.def.z + Math.cos(a) * 6, { dyn: true, elite: true, omen: o.id });
        toRegion(R.key, { t: 'espawn', ...enemyState(e) });
      }
      o.endsAt = Math.max(o.endsAt, now() + 180000); // tempo para lutar com os guardiões
      toRegion(o.island, omenMsg(o, 'progress'));
    }
    return;
  }
  const ev = activeEvents.get(c.region); if (!ev || ev.id !== m.id || !c.p) return;
  const d = Math.hypot(c.p[0] - ev.def.x, c.p[2] - ev.def.z);
  if (ev.def.type === 'tesouro' && m.op === 'chest' && d < 8) { ev.participants.add(c.char.id); endEvent(ev, true); }
  else if (ev.def.type === 'florada' && d < ev.def.r + 15) eventReward(c, ev);
  else if (ev.def.type === 'caravana') {
    const end = ev.def.path[ev.def.path.length - 1];
    if (Math.hypot(c.p[0] - end[0], c.p[2] - end[1]) < 20 && now() - (ev.endsAt - ev.def.dur * 1000) > 40000) eventReward(c, ev);
  }
}
const specialActive = (id) => calendarWindow(id, now()).active;
function tickEvents() {
  const t = now();
  for (const ev of [...activeEvents.values()]) if (t > ev.endsAt) endEvent(ev, false);
  for (const o of [...activeOmens.values()]) if (t > o.endsAt) endOmen(o, false);
  // eventos especiais do calendário: anúncio global ao começar
  for (const id of Object.keys(SPECIAL_EVENTS)) {
    const on = specialActive(id);
    if (on && !specialOn.has(id)) { specialOn.add(id); for (const c of clients) if (c.char) send(c, { t: 'special', op: 'start', id, msg: `${SPECIAL_EVENTS[id].name} começou!` }); }
    if (!on && specialOn.has(id)) { specialOn.delete(id); for (const c of clients) if (c.char) send(c, { t: 'special', op: 'end', id }); }
  }
  for (const island of Object.keys(ISLANDS)) {
    if (ISLANDS[island].sea || activeEvents.has(island) || activeOmens.has(island)) continue;
    if (!regionClients(island).length) { nextEventAt.delete(island); continue; }
    const special = specialActive('invasao') ? 'invasao' : specialActive('cacada') ? 'cacada' : null;
    if (!nextEventAt.has(island)) nextEventAt.set(island, t + (special ? Math.min(30, OMEN_FIRST_S) : OMEN_FIRST_S) * 1000);
    if (t >= nextEventAt.get(island)) {
      nextEventAt.set(island, t + (special ? OMEN_SPECIAL_GAP : OMEN_GAP[0] + Math.random() * (OMEN_GAP[1] - OMEN_GAP[0])) * 1000);
      startOmen(island, special === 'invasao' ? 'invasao' : special === 'cacada' ? 'raro' : null, special);
    }
  }
}
const specialOn = new Set();

// ---------------------------------------------------------------- rankings e calendário
let rankCache = null, rankAt = 0;
function rankings() {
  if (rankCache && now() - rankAt < 30000) return rankCache;
  const chars = Object.values(db.chars).filter((c) => c.data);
  const top = (fn) => chars.map((c) => ({ name: c.name, v: fn(c.data) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 20);
  rankCache = {
    level: top((d) => d.prog.level * 1e7 + Math.min(9_999_999, d.prog.xp)).map((x) => ({ name: x.name, v: Math.floor(x.v / 1e7) })),
    achievements: top((d) => Object.keys(d.x3?.ach || {}).length),
    profession: top((d) => Object.values(d.prof || {}).reduce((a, p) => a + (p.lvl || 1), 0)),
    bosses: top((d) => (d.x3?.bossSet?.length || 0) * 1000 + (d.x3?.stats?.worldBosses || 0)).map((x) => ({ name: x.name, v: Math.floor(x.v / 1000), extra: x.v % 1000 })),
    exploration: top((d) => (d.state?.discovered?.length || 0) + (d.x3?.lore?.length || 0)),
    dungeons: top((d) => d.x3?.stats?.dungeons || 0),
    guilds: Object.values(db.guilds).map((G) => ({ name: G.name, v: G.level, extra: G.xp, members: Object.keys(G.members).length })).sort((a, b) => b.v - a.v || b.extra - a.extra).slice(0, 20),
  };
  rankAt = now();
  return rankCache;
}
function calendar() {
  const t = now();
  return { now: t, special: Object.fromEntries(Object.entries(SPECIAL_EVENTS).map(([id]) => [id, calendarWindow(id, t)])),
    bosses: Object.fromEntries(Object.entries(WORLD_BOSSES).map(([id, d]) => [id, { ...scheduleNext(d, t), island: d.island }])),
    log: db.bossLog.slice(-10).reverse(), reset: { daily: Date.UTC(new Date(t).getUTCFullYear(), new Date(t).getUTCMonth(), new Date(t).getUTCDate() + 1) } };
}

// ---------------------------------------------------------------- aparência (validada pelo servidor)
function lookOf(c) {
  const d = db.chars[c.char.id].data, x = d.x3, inv = d.inv;
  const eq = EQUIP_KEYS.map((k) => {
    const it = inv.equipment[k]; if (!it) return null;
    const vis = x.tmog?.[k] && x.wardrobe.includes(x.tmog[k]) ? x.tmog[k] : it.id; // transmutação visual
    return [vis, it.rarity || ITEMS[it.id].rarity, it.up || 0, it.ench?.id === 'brilho' ? it.ench.t : 0];
  });
  return { look: { ...defaultLook(), ...(x.look || db.chars[c.char.id].appearance), race: validRace(d.prog.race) }, eq, extra: { title: x.title, spec: mainSpec(d.prog), mount: x.mount } };
}
function broadcastLook(c) {
  const L = lookOf(c); c.look = L.look; c.eq = L.eq; c.lookExtra = L.extra;
  if (c.rkey) toRegion(c.rkey, { t: 'look', id: c.id, look: c.look, eq: c.eq, extra: c.lookExtra }, c);
}

// ---------------------------------------------------------------- contas e personagens
function charSummary(id) { const ch = db.chars[id]; return { id, name: ch.name, race: validRace(ch.data?.prog?.race), appearance: ch.data?.x3?.look || ch.appearance, level: ch.data?.prog?.level || 1, region: ch.data?.region || 'alvorecer', savedAt: ch.savedAt, guild: ch.guild ? db.guilds[ch.guild]?.name : null }; }
function sendChars(c) { const acc = db.accounts[c.user]; send(c, { t: 'chars', list: acc.chars.filter((id) => db.chars[id]).map(charSummary), max: MAX_CHARS }); }
async function onAuth(c, m) {
  const ip = c.ip;
  if (m.t === 'register') {
    if (!ipBucket(ip, 'reg', 1 / 60, 3).take()) return send(c, { t: 'auth', ok: false, msg: 'Muitos cadastros. Aguarde um minuto.' });
    const user = clean(m.user, 16), pass = String(m.pass || '');
    if (!/^[A-Za-z0-9_]{3,16}$/.test(user)) return send(c, { t: 'auth', ok: false, msg: 'Usuário: 3–16 letras, números ou _.' });
    if (pass.length < 6 || pass.length > 72) return send(c, { t: 'auth', ok: false, msg: 'A senha precisa ter de 6 a 72 caracteres.' });
    const key = user.toLowerCase();
    if (db.accounts[key]) return send(c, { t: 'auth', ok: false, msg: 'Esse usuário já existe.' });
    const salt = crypto.randomBytes(16);
    const hash = await hashPass(pass, salt);
    db.accounts[key] = { user, salt: salt.toString('hex'), hash: hash.toString('hex'), created: now(), chars: [] };
    markDirty(); saveNow(); audit('account.register', { user: key });
    c.user = key; return send(c, { t: 'auth', ok: true, user, token: newSession(key) });
  }
  if (m.t === 'login') {
    if (!ipBucket(ip, 'login', 0.2, 6).take()) return send(c, { t: 'auth', ok: false, msg: 'Muitas tentativas. Aguarde.' });
    const key = clean(m.user, 16).toLowerCase(), pass = String(m.pass || '');
    const lock = failedLogins.get(key); if (lock && lock.until > now()) return send(c, { t: 'auth', ok: false, msg: 'Conta bloqueada temporariamente por tentativas erradas.' });
    const acc = db.accounts[key];
    const hash = await hashPass(pass, acc ? Buffer.from(acc.salt, 'hex') : crypto.randomBytes(16)); // tempo constante mesmo sem conta
    if (!acc || !crypto.timingSafeEqual(hash, Buffer.from(acc.hash, 'hex'))) {
      const f = failedLogins.get(key) || { n: 0, until: 0 }; f.n++; f.at = now(); if (f.n >= 8) { f.until = now() + 5 * 60e3; f.n = 0; } failedLogins.set(key, f);
      audit('account.login_fail', { user: key });
      return send(c, { t: 'auth', ok: false, msg: 'Usuário ou senha incorretos.' });
    }
    failedLogins.delete(key); audit('account.login', { user: key });
    c.user = key; return send(c, { t: 'auth', ok: true, user: acc.user, token: newSession(key) });
  }
  if (m.t === 'resume') {
    const key = checkSession(m.token);
    if (!key || !db.accounts[key]) return send(c, { t: 'auth', ok: false, msg: 'Sessão expirada. Entre novamente.', expired: true });
    c.user = key; return send(c, { t: 'auth', ok: true, user: db.accounts[key].user, resumed: true });
  }
}
// criação: só aceita visuais GRÁTIS (sem requisito de desbloqueio) que existam na tabela; o resto vira o padrão
function freeCos(kind, v, def) { const i = Math.floor(num(v)), list = COSMETICS[kind] || []; return Number.isInteger(i) && i >= 0 && i < list.length && !list[i][1] ? i : def; }
function onChars(c, m) {
  const acc = db.accounts[c.user];
  if (m.t === 'chars') return sendChars(c);
  if (m.t === 'charCreate') {
    if (acc.chars.length >= MAX_CHARS) return sys(c, 'Limite de 3 personagens por conta.');
    const name = clean(m.name, 16);
    if (!okName(name)) return send(c, { t: 'charErr', msg: 'Nome inválido (3–16 caracteres).' });
    if (Object.values(db.chars).some((x) => x.name.toLowerCase() === name.toLowerCase())) return send(c, { t: 'charErr', msg: 'Esse nome já está em uso.' });
    const id = newId('c');
    const ap = m.appearance || {}, appearance = { ...defaultLook(), skin: ((Math.floor(num(ap.skin)) % 8) + 8) % 8, hairColor: freeCos('hairColor', ap.hairColor, 1), hairStyle: freeCos('hairStyle', ap.hairStyle, 0), outfit: freeCos('outfit', ap.outfit, 0), ...cleanHeroLook(ap) };
    const data = newCharacter(m.startWeapon); data.prog.race = validRace(m.race); data.prog.racePicked = true; appearance.race = data.prog.race; data.x3.look = appearance; data.created = now(); // dados iniciais criados AQUI (não pelo navegador)
    db.chars[id] = { id, owner: c.user, name, appearance, startWeapon: data.inv.equipment.weapon.id, created: now(), rev: 1, data, guild: null, ops: [], fresh: true };
    acc.chars.push(id); markDirty(); saveNow(); audit('char.create', { user: c.user, name });
    return sendChars(c);
  }
  if (m.t === 'charDelete') {
    const id = String(m.id); if (!acc.chars.includes(id)) return;
    if (online(id)) return sys(c, 'Esse personagem está em jogo.');
    const ch = db.chars[id];
    if (ch.guild && db.guilds[ch.guild]) { const G = db.guilds[ch.guild]; delete G.members[id]; if (G.leader === id) { const n = Object.keys(G.members)[0]; if (n) { G.leader = n; G.members[n] = 'lider'; } else delete db.guilds[ch.guild]; } }
    for (const L of db.market.filter((l) => l.seller === id)) db.market = db.market.filter((x) => x !== L);
    db.mail = db.mail.filter((x) => x.to !== id);
    delete db.chars[id]; acc.chars = acc.chars.filter((x) => x !== id); markDirty(); saveNow(); audit('char.delete', { user: c.user, name: ch.name });
    return sendChars(c);
  }
  if (m.t === 'charPlay') {
    const id = String(m.id); if (!acc.chars.includes(id)) return;
    const prev = online(id); if (prev && prev !== c) { sys(prev, 'Este personagem entrou em outro dispositivo.'); prev.replaced = true; prev.ws.close(); }
    const ch = db.chars[id];
    if (!ch.data) { ch.data = newCharacter(ch.startWeapon); ch.data.x3.look = { ...defaultLook(), ...ch.appearance }; ch.fresh = true; }
    migrateChar(ch);
    c.char = { id, name: ch.name }; c.save = ch.data; c.statsDirty = true;
    vitalsInit(c, statsOf(c), ch.data, now());
    if (ch.offRewards) { const n = ch.offRewards; ch.offRewards = 0; setTimeout(() => notify(c, 'reward', `Você recebeu ${n} recompensa(s) de combate registradas durante a queda de conexão.`), 1500); }
    const fresh = !!ch.fresh; ch.fresh = false;
    // volta a um grupo do qual caiu há pouco (reconexão)
    const P = partyOfChar(id);
    if (P) { const tm = P.gone?.get(id); if (tm) { clearTimeout(tm); P.gone.delete(id); } c.party = P.id; partyBroadcast(P, { t: 'system', msg: `${ch.name} voltou ao grupo.` }); }
    send(c, { t: 'charData', id, name: ch.name, appearance: ch.data.x3.look, startWeapon: ch.startWeapon, data: ch.data, rev: ch.rev, fresh, now: now() });
    if (P) partyUpdate(P);
    const G = guildOf(c); if (G) { send(c, { t: 'guild', info: guildInfo(G, id) }); guildBroadcast(G, { t: 'system', msg: `${ch.name} (guilda) está online.` }); }
    const unread = db.mail.filter((x) => x.to === id && !x.read && !x.delTo).length; if (unread) notify(c, 'mail', `Você tem ${unread} carta(s) não lida(s).`);
    if (!c.resumedChar) for (const o of clients) if (o.char && o !== c) send(o, { t: 'system', msg: `${ch.name} entrou no mundo.` });
    audit('char.play', c, {});
    return;
  }
}

// ---------------------------------------------------------------- conexão
// HTTP: /health (para acordar o servidor e para o Render saber que está vivo) + os arquivos do jogo
// (assim o próprio endereço do servidor também abre o jogo). Só serve a pasta do cliente, nunca server/.
const WEB_ROOT = path.resolve(__dir, '..');
// Versão dos arquivos do jogo (muda a cada atualização enviada): o navegador compara e avisa "Nova versão disponível".
function buildId() {
  const h = crypto.createHash('sha256');
  const walk = (d) => { for (const n of fs.readdirSync(d).sort()) { const f = path.join(d, n), st = fs.statSync(f); if (st.isDirectory()) walk(f); else if (/\.(js|css|html)$/.test(n)) { h.update(path.relative(WEB_ROOT, f)); h.update(fs.readFileSync(f)); } } };
  try { for (const f of ['index.html', 'style.css']) { h.update(f); h.update(fs.readFileSync(path.join(WEB_ROOT, f))); } walk(path.join(WEB_ROOT, 'js')); } catch (e) { return 'dev'; }
  return h.digest('hex').slice(0, 12);
}
const BUILD = buildId();
let indexCache = null;
const indexHtml = () => (indexCache ||= Buffer.from(fs.readFileSync(path.join(WEB_ROOT, 'index.html'), 'utf8').replace('<head>', `<head>\n<meta name="aethra-build" content="${BUILD}">`)));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const httpServer = http.createServer((req, res) => {
  const base = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
  let u; try { u = new URL(req.url, 'http://x'); } catch { res.writeHead(400, base); return res.end(); }
  // Diagnóstico de hospedagem: mostra só o IP que o servidor enxerga para QUEM pediu (para conferir TRUST_PROXY)
  if (u.pathname === '/meuip') {
    res.writeHead(200, { ...base, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ip: clientIp(req), trustProxy: process.env.TRUST_PROXY === '1', hops: PROXY_HOPS }));
  }
  if (u.pathname === '/health') {
    res.writeHead(200, { ...base, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
    return res.end(JSON.stringify({ ok: true, game: 'aethra', proto: PROTOCOL, build: BUILD }));
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, base); return res.end(); }
  let rel; try { rel = decodeURIComponent(u.pathname); } catch { res.writeHead(400, base); return res.end(); }
  if (rel === '/') rel = '/index.html';
  if (rel === '/lab') rel = '/laboratorio.html'; // laboratório de movimentação e física da capa
  const okPath = /^\/(index\.html|laboratorio\.html|style\.css|(js|assets)\/[A-Za-z0-9_\-./]+)$/.test(rel) && !rel.includes('..') && !/\/\./.test(rel);
  const file = path.resolve(WEB_ROOT, '.' + rel);
  const type = MIME[path.extname(file).toLowerCase()];
  if (!okPath || !type || !file.startsWith(WEB_ROOT + path.sep)) { res.writeHead(404, base); return res.end('Não encontrado'); }
  if (rel === '/index.html') {
    let body; try { body = indexHtml(); } catch { res.writeHead(404, base); return res.end('Não encontrado'); }
    res.writeHead(200, { ...base, 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-cache' });
    return res.end(req.method === 'HEAD' ? undefined : body);
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, base); return res.end('Não encontrado'); }
    // "no-cache" + ETag: o navegador guarda o arquivo, mas confere a cada abertura (resposta 304 é minúscula)
    const etag = `"${BUILD}-${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const head = { ...base, 'Cache-Control': 'no-cache', ETag: etag };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); }
    res.writeHead(200, { ...head, 'Content-Type': type, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
});
const wss = new WebSocketServer({ server: httpServer, maxPayload: 256 * 1024 });
httpServer.listen(PORT);
// Atrás de um proxy (Render), o IP do jogador vem em X-Forwarded-For. Só é usado com TRUST_PROXY=1.
// Usa-se a ÚLTIMA entrada (a que o proxy acrescentou): as anteriores podem ser inventadas pelo navegador.
// TRUST_PROXY_HOPS (padrão 1): quantos proxies da própria hospedagem ficam na frente (conta da direita para a esquerda).
const PROXY_HOPS = Math.max(1, Math.min(5, parseInt(process.env.TRUST_PROXY_HOPS || '1', 10) || 1));
const clientIp = (req) => { if (process.env.TRUST_PROXY === '1') { const l = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean); const ip = l[l.length - PROXY_HOPS]; if (ip) return ip; } return req.socket.remoteAddress || '?'; };
let nextId = 1;
wss.on('connection', (ws, req) => {
  const c = { ws, id: 'p' + nextId++, ip: clientIp(req), user: null, char: null, save: null, rkey: null, region: null, p: null, f: 0, a: 'idle', hp: 100, mhp: 100, party: null, trade: null, invites: new Map(), flags: 0, eq: null, look: null,
    cds: {}, casts: new Map(), swings: new Map(), lastSwing: null, lastSwingS: 0, furiaUntil: 0, sombraUntil: 0, mt: null, seen: [],
    msgBucket: new Bucket(60, 120), chatBucket: new Bucket(1, 5), hitBucket: new Bucket(40, 60), hurtBucket: new Bucket(20, 40), saveBucket: new Bucket(0.5, 4), marketBucket: new Bucket(1, 4),
    ecoBucket: new Bucket(6, 14), brushBucket: new Bucket(1 / 6, 3), gatherBucket: new Bucket(0.8, 3), fishBucket: new Bucket(0.4, 2), mailBucket: new Bucket(0.5, 3), perfBucket: new Bucket(3, 4), infoBucket: new Bucket(2, 6), roomBucket: new Bucket(0.1, 5), rideBucket: new Bucket(1, 4), emoteBucket: new Bucket(0.5, 3), lfgBucket: new Bucket(0.5, 4), evBucket: new Bucket(2, 6) };
  clients.add(c);
  send(c, { t: 'hello', proto: PROTOCOL, build: BUILD, now: now(), brushAi: AI_ON, motd: 'Bem-vindo ao servidor de Aethra 4.17 — Conjunto da Diva no mercador de Alvorecer e 20 cores de cabelo novas. Cabelo Rabos gigantes com física. Presságios: os eventos agora precisam ser despertados. Chefes com Onda de Choque e arenas seladas nas masmorras!' });
  ws.on('message', async (raw) => {
    if (!c.msgBucket.take()) { if (++c.flags > 200) ws.close(); return; }
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    // mensagens com id de operação repetido (reenvio após reconexão) são ignoradas
    if (m.mid) { const mid = String(m.mid).slice(0, 40); if (c.seen.includes(mid)) return; c.seen.push(mid); if (c.seen.length > 300) c.seen.shift(); }
    try {
      if (m.t === 'ping') return send(c, { t: 'pong', id: m.id, now: now() });
      if (m.t === 'register' || m.t === 'login' || m.t === 'resume') return await onAuth(c, m);
      if (m.t === 'logout') { if (m.token) delete db.sessions[sha(String(m.token))]; markDirty(); return ws.close(); }
      if (!c.user) return send(c, { t: 'auth', ok: false, msg: 'Entre na sua conta.' });
      if (['chars', 'charCreate', 'charDelete', 'charPlay'].includes(m.t)) return onChars(c, m);
      if (!c.char) return;
      switch (m.t) {
        case 'save': return onSave(c, m);
        case 'eco': return onEco(c, m);
        case 'emote': { // 4.4: gestos (lista fixa, frequência limitada)
          const e = String(m.e || ''); if (!EMOTES[e] || !c.rkey || !c.emoteBucket.take()) return;
          toRegion(c.rkey, { t: 'emote', id: c.id, e }); return;
        }
        case 'lfg': return onLfg(c, m);
        case 'region': {
          const region = String(m.region);
          if (!ISLANDS[region] && !DUNGEONS[region]) return;
          if (!Array.isArray(m.p) || !m.p.every(Number.isFinite)) return;
          const d = db.chars[c.char.id].data, lvl = d.prog.level || 1;
          const req = ISLANDS[region]?.minLevel ?? DUNGEONS[region]?.minLevel ?? 1;
          const via = m.via === 'sail' ? 'sail' : null;
          if (c.ride) return; // passageiro: quem muda a região dele é o servidor, junto com o capitão
          if (lvl < req) { if (via) send(c, { t: 'seaDenied', region, why: 'Nível insuficiente para essas águas.', via }); return sys(c, 'Nível insuficiente para essa região.'); }
          const rv = ISLANDS[region]?.requiresVisit; if (rv && !d.state.visited.includes(rv) && !d.state.visited.includes(region)) { if (via) send(c, { t: 'seaDenied', region, why: `Visite antes a ${ISLANDS[rv].name}.`, via }); return sys(c, `Visite antes a ${ISLANDS[rv].name}.`); }
          { const why = seaGate(c, region, m.p, d, via); if (why) { send(c, { t: 'seaDenied', region, why, via }); return sys(c, why); } }
          if (!via && c.region && !tpAllowed(region, m.p)) return sys(c, 'Posição de chegada inválida.');
          const from = c.region;
          // retomando a sessão a bordo (o último salvamento estava navegando, com barco)
          if (!from && d.aboard && hasBoat(d) && isArchiRegion(region)) c.onBoat = true;
          if (!via && c.onBoat) { c.onBoat = false; c.bt = null; d.aboard = false; if (c.crew?.size) dropCrew(c, 'sea', `O barco de ${c.char.name} partiu sem você. Você voltou ao porto mais perto.`); }
          c.p = null;
          joinRegion(c, region, m.p, DUNGEONS[region]?.trial ? sanitizeTrial(m.trial || {}) : null);
          // os passageiros acompanham o capitão (quem não pode estar nessas águas desce no porto mais perto)
          if (via && c.crew?.size) for (const pc of crewOf(c)) {
            const pd = db.chars[pc.char.id].data;
            if (!regionOk(pd, region)) { rideOff(pc, 'sea', `Você ainda não pode navegar nas águas da ${ISLANDS[region]?.name || 'região'}: desceu no porto mais perto.`); send(c, { t: 'system', msg: `${pc.char.name} ainda não pode navegar nessas águas e desceu no porto mais perto.` }); continue; }
            send(pc, { t: 'rideRegion', region, from, p: m.p, mv: serverMoved(pc) });
            pc.p = null; joinRegion(pc, region, m.p);
            if (pc.party) partyUpdate(parties.get(pc.party));
          }
          if (c.party) partyUpdate(parties.get(c.party));
          return;
        }
        case 'state': return onState(c, m);
        case 'board': return onBoard(c, m);
        case 'ride': return onRide(c, m);
        case 'tp': if (tpAllowed(c.region, m.p || [])) { c.p = m.p; c.lastMove = now(); } return;
        case 'look': return broadcastLook(c);
        case 'act': if (c.rkey) toRegion(c.rkey, { t: 'act', id: c.id, k: clean(m.k, 10), anim: clean(m.anim, 12), dur: Math.min(3, num(m.dur, 0.5)), w: num(m.w, 0.3), s: num(m.s, 0.55), skill: clean(m.skill, 20), pr: m.pr && Array.isArray(m.pr.p) ? m.pr : undefined, kv: Array.isArray(m.kv) ? [clean(m.kv[0], 16), Math.max(-1, Math.min(9, Math.floor(num(m.kv[1])))), Number.isFinite(m.kv[2]) ? +num(m.kv[2]).toFixed(1) : null, Number.isFinite(m.kv[3]) ? +num(m.kv[3]).toFixed(1) : null] : undefined, lift: m.lift ? Math.min(4, num(m.lift)) : undefined, tu: m.tu ? Math.min(8, num(m.tu)) : undefined }, c); return;
        case 'cast': return onCast(c, m);
        case 'brush': return await onBrush(c, m);
        case 'trail': return onTrail(c);
        case 'phit': return onPlayerHit(c, m);
        case 'prefs': c.noPranks = !!m.noPranks; return;
        case 'hit': return onHit(c, m);
        case 'perfect': return onPerfect(c, m);
        case 'eupd': { // 4.0: posição dos inimigos vinda do controlador, limitada por velocidade e por distância da origem
          const R = regions.get(c.rkey); if (!R || R.ctrl !== c || !Array.isArray(m.l)) return;
          const t = now(), out = [];
          for (const u of m.l.slice(0, 120)) {
            const e = R.enemies.get(u[0]); if (!e || !Number.isFinite(u[1]) || !Number.isFinite(u[2])) continue;
            const dt = Math.max(0.05, Math.min(2, (t - (e.mvT || t - 200)) / 1000)), vmax = 22 * dt + 3;
            let x = u[1], z = u[2]; const dx = x - e.x, dz = z - e.z, L = Math.hypot(dx, dz);
            if (L > vmax) { x = e.x + dx / L * vmax; z = e.z + dz / L * vmax; c.flags++; }
            const leash = e.wb || e.def.boss || e.def.worldBoss ? 90 : e.dyn || e.event ? 120 : 70, ox = x - e.sx, oz = z - e.sz, O = Math.hypot(ox, oz);
            if (O > leash) { x = e.sx + ox / O * leash; z = e.sz + oz / O * leash; }
            e.x = x; e.z = z; e.mvT = t; if (Number.isFinite(u[3])) e.f = u[3];
            out.push(x === u[1] && z === u[2] ? u : [u[0], +x.toFixed(2), +z.toFixed(2), ...u.slice(3)]);
          }
          toRegion(R.key, { t: 'eupd', l: out }, c); return;
        }
        case 'eatk': {
          const R = regions.get(c.rkey); if (!R || R.ctrl !== c) return;
          const e = R.enemies.get(String(m.id)); if (!e || !e.alive) return;
          const A = e.def.attacks?.[num(m.a)], t = now();
          if (A?.interrupt) e.casting = { until: t + (A.windup || 1) * 1000 + 150 };
          if (e.st.stun?.until > t || e.st.freeze?.until > t) return; // atordoado/congelado não ataca
          R.recentAtk.push({ t: t + (A?.windup || 0.6) * 1000, x: e.x, z: e.z }); if (R.recentAtk.length > 40) R.recentAtk.shift();
          toRegion(R.key, { t: 'eatk', id: e.id, a: m.a, tx: num(m.tx), tz: num(m.tz), seed: num(m.seed) }, c);
          scheduleStrike(R, e, m.a, A, num(m.tx), num(m.tz)); return;
        }
        case 'hurt': { // 4.0: golpe recebido; o servidor decide o dano mínimo que ele precisa causar
          if (!c.hurtBucket.take()) return;
          const R = regions.get(c.rkey), e = R?.enemies.get(String(m.e)); if (!e || !e.alive || !c.p) return;
          if (Math.hypot(c.p[0] - e.x, c.p[2] - e.z) > 40) return;
          const st = statsOf(c), minMult = e.def.attacks?.length ? Math.min(1, ...e.def.attacks.map((a) => a.mult || 1)) : 0.5;
          // defesa declarada pelo navegador só vale se houver energia no servidor para ela (8 por golpe, como no jogo)
          const blocked = (m.b || c.blocking) && spendEnergy(c, st, now(), 8);
          const d = strikeDamage(e, { mult: minMult }, st) * 0.55 * (blocked ? 0.25 : 1); // folga para reduções locais (Proteção, Santuário)
          noteHurt(c, now(), e.id, d); return;
        }
        case 'dodge': { const st = statsOf(c); if (spendEnergy(c, st, now(), st.dodgeCost || 20)) noteDodge(c, now()); return; }
        case 'ereset': { const R = regions.get(c.rkey); if (!R || R.ctrl !== c) return; const e = R.enemies.get(String(m.id)); if (e && e.alive && !e.wb) { e.hp = e.maxHp; e.dmgBy.clear(); e.hitsBy.clear(); toRegion(R.key, { t: 'ehp', id: e.id, hp: e.hp }); } return; }
        case 'summon': { const R = regions.get(c.rkey); if (!R || R.ctrl !== c) return; const src = R.enemies.get(String(m.src)); if (!src || !src.alive || !ENEMY_TYPES[m.type]) return; const dynCount = [...R.enemies.values()].filter((e) => e.dyn && !e.event).length; if (dynCount > 16) return; for (let i = 0; i < Math.min(4, num(m.n, 1)); i++) { const a = Math.random() * 6.28; const e = addEnemy(R, `dyn#${++R.dyn}`, m.type, Math.max(1, Math.min(40, num(m.lvl, src.lvl))), src.x + Math.sin(a) * 4, src.z + Math.cos(a) * 4, { dyn: true }); toRegion(R.key, { t: 'espawn', ...enemyState(e) }); } return; }
        case 'dgev': { // progresso compartilhado da masmorra (quebra-cabeça, pilares) — guardado na instância
          const R = regions.get(c.rkey); if (!R || !R.key.includes('@')) return;
          const k = clean(m.ev, 16) + ':' + Math.floor(num(m.i)); if (!/^(puzzle|pillar|room):\d+$/.test(k)) return;
          if (!R.flags[k]) { R.flags[k] = 1; toRegion(R.key, { t: 'dgev', ev: clean(m.ev, 16), i: Math.floor(num(m.i)) }, c); }
          return;
        }
        case 'support': { const P = c.party && parties.get(c.party); if (!P) return; const kind = ['cura', 'protecao', 'bencao', 'santuario'].includes(m.kind) ? m.kind : null; if (!kind) return; const sk = { cura: 'cura_area', protecao: 'protecao_espiritual', bencao: 'bencao_velocidade', santuario: 'santuario' }[kind]; const cast = c.casts.get(sk); if (!cast || now() - cast.t > 2000) return; for (const id of P.members) { const o = online(id); if (o && o !== c && o.rkey === c.rkey && o.p && c.p && dist(o.p, c.p) < 14) { { const val = Math.max(0, Math.min(kind === 'cura' ? 1500 : 5, num(m.val))); if (kind === 'cura') addHeal(o, val); send(o, { t: 'support', kind, val, from: c.char.name }); } if (kind === 'bencao') { o.bencaoUntil = now() + 10000; o.bencaoVal = 0.15 + 0.05 * cast.rank; o.statsDirty = true; } } } return; }
        case 'chat': return onChat(c, m);
        case 'party': return onParty(c, m);
        case 'guild': return onGuild(c, m);
        case 'trade': return onTrade(c, m);
        case 'market': return onMarket(c, m);
        case 'mail': return onMail(c, m);
        case 'evact': return onEventAct(c, m);
        case 'rank': if (c.infoBucket.take()) send(c, { t: 'rank', data: rankings() }); return;
        case 'cal': if (c.infoBucket.take()) send(c, { t: 'cal', data: calendar() }); return;
        case 'sync': if (c.infoBucket.take()) { const ch = db.chars[c.char.id]; send(c, { t: 'eco', k: 'sync', ok: true, fx: [], data: snapshot(ch.data), rev: ch.rev }); } return;
      }
    } catch (e) { console.error('Erro ao processar', m.t, e); }
  });
  ws.on('close', () => {
    clients.delete(c);
    if (c.char && db.chars[c.char.id]) db.chars[c.char.id].lastOff = now();
    if (c.trade) { const T = tradeOf(c); if (T) tradeClose(T, 'O outro jogador desconectou.'); }
    if (c.crew?.size) dropCrew(c, 'sea', `A conexão do capitão ${c.char?.name || ''} caiu. Você voltou ao porto mais perto.`);
    if (c.ride) { const cap = byPid(c.ride.cap); if (cap?.crew) for (const [k, v] of cap.crew) if (v === c.id) cap.crew.delete(k); c.ride = null; }
    leaveRegion(c);
    // grupo: tolerância de 90 s para reconectar sem perder o grupo nem a instância da masmorra
    if (c.party && c.char) {
      const P = parties.get(c.party), id = c.char.id;
      if (P && !c.replaced) { (P.gone ||= new Map()).set(id, setTimeout(() => { if (!online(id)) leavePartyById(id); }, PARTY_GRACE)); partyBroadcast(P, { t: 'system', msg: `${c.char.name} desconectou (aguardando reconexão).` }); partyUpdate(P); }
    }
    if (c.char && !c.replaced) { const G = guildOf(c); if (G) guildRefresh(G); for (const o of clients) if (o.char) send(o, { t: 'system', msg: `${c.char.name} saiu.` }); }
  });
});

// ---------------------------------------------------------------- laço do servidor
let tick = 0;
setInterval(() => {
  tick++;
  const byKey = new Map();
  for (const c of clients) if (c.char && c.rkey && c.p) { if (!byKey.has(c.rkey)) byKey.set(c.rkey, []); byKey.get(c.rkey).push(c); }
  for (const [, list] of byKey) {
    const players = list.map((c) => ({ id: c.id, name: c.char.name, p: c.p, f: c.f, a: c.a, hp: Math.round(c.hp), mhp: Math.round(c.mhp), lvl: c.lvl, sw: c.sw, dead: c.dead, party: c.party, guild: guildOf(c)?.name || null, mt: c.mt, bt: c.bt || undefined, ti: c.lookExtra?.title || null, sp: c.lookExtra?.spec || null, rd: c.ride ? [c.ride.cap, c.ride.seat] : undefined, bm: c.bt ? BOARD_MODES.indexOf(c.boardMode || 'grupo') : undefined, bf: c.bt ? seatsFree(c) : undefined }));
    for (const c of list) send(c, { t: 'snap', players, now: now() });
  }
  tickTrails();
  if (tick % 10 === 0) { tickRegions(); tickDots(); tickEvents(); tickWorldBosses(); for (const P of parties.values()) partyUpdate(P); }
  if (tick % 50 === 0) for (const c of clients) if (c.char && c.rkey) { const R = regions.get(c.rkey); if (R) send(c, { t: 'esync', l: [...R.enemies.values()].map((e) => [e.id, e.alive ? 1 : 0, e.hp]) }); }
  if (tick % 600 === 0) { tickMarket(); tickMail(); }
}, TICK_MS);

backup();
console.log(`Servidor Aethra 4.17 ouvindo na porta ${PORT} (ws:// e http://) · versão ${BUILD} · dados: ${store.kind}`);
