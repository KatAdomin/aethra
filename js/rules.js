// rules.js — regras PURAS compartilhadas por cliente e servidor (Atualização 3.0).
// Atributos derivados, itens (qualidade/encantos/conjuntos), especializações e o cálculo de dano.
// Online, o servidor usa exatamente estas funções sobre a SUA cópia do personagem para decidir
// o dano de cada golpe (o navegador só informa qual golpe acertou qual inimigo).
import { KITS, kitIdOf } from './content/kits.js';
import { SECRET_SKILLS, MASTERY, masteryTier, INK_MOVE } from './content/elemental.js';
import { ITEMS, RARITY, ATTRS, WEIGHTS, SKILLS, SETS, SPECS, SPEC_LEVELS, ENCHANTS, QUALITY, ENEMY_TYPES, MAX_LEVEL, xpToNext } from './data.js';
import { raceOf, validRace } from './content/races.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ELEMENTS = { fisico: 'Físico', fogo: 'Fogo', gelo: 'Gelo', natureza: 'Natureza', arcano: 'Arcano', terra: 'Terra' };
export const STATUS_INFO = {
  burn: { name: 'Queimadura', color: '#ff8a3d', icon: '🔥' }, freeze: { name: 'Congelado', color: '#9fe8ff', icon: '❄️' },
  slow: { name: 'Lentidão', color: '#8fb8ff', icon: '🐌' }, poison: { name: 'Veneno', color: '#7dff6a', icon: '☠️' },
  stun: { name: 'Atordoado', color: '#ffd36b', icon: '💫' }, vuln: { name: 'Guarda quebrada', color: '#c06bff', icon: '🛡️' },
};

// ---------------------------------------------------------------- itens
export const qualityOf = (inst) => clamp(Math.floor(inst?.q || 0), 0, QUALITY.length - 1);
// 4.0: peças de assinatura (content/signature.js) acompanham o nível de quem veste — referência no nível 40
export const sigScale = (lvl) => clamp((10 + (lvl || 1)) / 50, 0.22, 1.2);
export function itemStat(inst, key, lvl) {
  const t = ITEMS[inst.id]; const base = (t[key] || 0) * (t.sig || t.lvscale ? sigScale(lvl ?? 40) : 1);
  const rar = RARITY[inst.rarity] ? inst.rarity : t.rarity;
  return Math.round(base * RARITY[rar].mult / RARITY[t.rarity].mult * (1 + 0.12 * (inst.up || 0)) * QUALITY[qualityOf(inst)].mult);
}
export function enchantInfo(inst) {
  const e = inst?.ench; if (!e || !ENCHANTS[e.id]) return null;
  const tier = clamp(Math.floor(e.t || 1), 1, 3);
  return { id: e.id, tier, def: ENCHANTS[e.id], eff: ENCHANTS[e.id].tiers[tier - 1] };
}
export function itemAttrs(inst, lvl) {
  const t0 = ITEMS[inst.id], sc = t0.sig || t0.lvscale ? sigScale(lvl ?? 40) : 1;
  const out = {};
  for (const [k, v] of Object.entries(t0.stats || {})) out[k] = sc === 1 ? v : Math.sign(v) * Math.max(1, Math.round(Math.abs(v) * sc));
  for (const [k, v] of Object.entries(inst.bonus || {})) out[k] = (out[k] || 0) + v;
  if (inst.up >= 3) for (const k of Object.keys(out)) out[k] += 1;
  const en = enchantInfo(inst);
  if (en?.eff.attrs) for (const [k, v] of Object.entries(en.eff.attrs)) out[k] = (out[k] || 0) + v;
  return out;
}
export const EQUIP_KEYS = ['weapon', 'helmet', 'armor', 'ring', 'amulet', 'relic', 'gloves', 'legs', 'boots'];

// ---------------------------------------------------------------- 4.0: efeitos das peças de assinatura
// Soma os efeitos (perk) das peças equipadas num único objeto. Números somam; limiares viram listas;
// gatilhos somam cura/energia e juntam os bônus temporários. Sinergias multiplicam pelo nº de peças.
const PERK_LISTS = ['lowHp', 'highHp', 'tgtLow', 'tgtHigh', 'tLow', 'tHigh', 'onHit', 'critStatus'];
const PERK_TRIG = ['onDodge', 'onBlock', 'onKill', 'onCrit'];
function mergePerk(A, perk, f = 1) {
  for (const [k, v] of Object.entries(perk || {})) {
    if (k === 'per' || k === 'perDistinct') continue;
    if (typeof v === 'number') A[k] = (A[k] || 0) + v * f;
    else if (PERK_LISTS.includes(k)) (A[k] ||= []).push(k === 'onHit' ? [v[0], v[1] * f, v[2]] : k === 'critStatus' ? v : [v[0], v[1] * f]);
    else if (PERK_TRIG.includes(k)) {
      const T = (A[k] ||= { heal: 0, energy: 0, buff: null });
      T.heal += (v.heal || 0) * f; T.energy += (v.energy || 0) * f;
      if (v.buff) { const b = (T.buff ||= { dur: 0, dmg: 0, crit: 0, dr: 0 }); b.dur = Math.max(b.dur, v.buff.dur); for (const x of ['dmg', 'crit', 'dr']) b[x] += (v.buff[x] || 0) * f; }
    } else if (typeof v === 'object') { const o = (A[k] ||= {}); for (const [e, x] of Object.entries(v)) o[e] = (o[e] || 0) + x * f; }
  }
}
// Limites dos atributos secundários (nenhuma combinação passa disso)
export const PERK_CAPS = { speed: [-0.2, 0.15], atkSpeed: [-0.2, 0.2], crit: [-0.1, 0.12], critMult: [-0.3, 0.5], dr: [-0.12, 0.12], regen: [0, 0.01],
  leech: [0, 0.05], perfect: [0, 0.12], dodgeCost: [-0.3, 0.4], energyRegen: [-0.25, 0.4], costRed: [-0.1, 0.15], maxHp: [-0.2, 0.15], maxEnergy: [-0.2, 0.2],
  heal: [-0.3, 0.4], physDmg: [-0.2, 0.2], magicDmg: [-0.2, 0.2], critHeal: [0, 0.04] };
export function sigPerks(inv) {
  const A = {}, tags = {}, list = [];
  for (const slot of EQUIP_KEYS) { const it = inv.equipment?.[slot], t = it && ITEMS[it.id]; if (t?.perk) { list.push(t); if (t.tag) tags[t.tag] = (tags[t.tag] || 0) + 1; } }
  const distinct = Object.keys(tags).length;
  for (const t of list) {
    mergePerk(A, t.perk);
    if (t.perk.per) { const { tag, ...rest } = t.perk.per; mergePerk(A, rest, tags[tag] || 0); }
    if (t.perk.perDistinct) mergePerk(A, t.perk.perDistinct, distinct);
  }
  for (const [k, [lo, hi]] of Object.entries(PERK_CAPS)) if (A[k] != null) A[k] = clamp(A[k], lo, hi);
  return { perk: A, tags, distinct, count: list.length };
}
const isBig = (type) => { const d = ENEMY_TYPES[type]; return !!(d && (d.boss || d.worldBoss || d.dungeonBoss || d.regionalBoss || d.elite)); };
// Multiplicador do dano RECEBIDO (cliente e servidor). ctx: { selfHpFrac, attacker (tipo), elite, gb (bônus temporário), lenient }
// lenient (servidor, dano mínimo obrigatório): aplica toda redução possível e nenhum aumento condicional.
export function takenMult(s, ctx = {}) {
  let m = (1 - s.dr) * (s.dmgTaken || 1);
  const P = s.gp; if (!P) return m;
  let r = 0;
  const big = ctx.elite || (ctx.attacker && isBig(ctx.attacker));
  const pick = (v, cond) => { if (ctx.lenient) { if (v > 0) r += v; } else if (cond) r += v; };
  if (P.tBig) pick(P.tBig, big); if (P.tSmall) pick(P.tSmall, !big && ctx.attacker != null);
  const hf = ctx.selfHpFrac;
  for (const [at, v] of P.tLow || []) pick(v, hf != null && hf < at);
  for (const [at, v] of P.tHigh || []) pick(v, hf != null && hf >= at);
  if (ctx.gb?.dr) r += ctx.gb.dr;
  return m * clamp(1 - r, 0.7, 1.3);
}
// Gatilho de um evento (esquiva/bloqueio perfeitos, abate, crítico): { heal (vida), energy, buff } ou null
export function gearTrigger(s, kind) {
  const T = s.gp?.[kind]; if (!T) return null;
  return { heal: Math.round((T.heal || 0) * s.maxHp), energy: Math.round(T.energy || 0), buff: T.buff && T.buff.dur ? { ...T.buff } : null };
}
export function weaponDamage(inv, lvl) { const w = inv.equipment?.weapon; return w ? itemStat(w, 'dmg', lvl) : 5; }
export function weaponType(inv) { const w = inv.equipment?.weapon; return w ? ITEMS[w.id].wtype : 'none'; }

// Soma do equipamento: atributos, defesa, conjuntos, características (traits) e encantos.
export function gearInfo(inv, lvl) {
  const attrs = {}, sets = {}, traits = new Set(), extra = { crit: 0, energyRegen: 0, gather: 0, res: {}, glow: 0 };
  let def = 0;
  for (const slot of EQUIP_KEYS) {
    const it = inv.equipment?.[slot]; if (!it || !ITEMS[it.id]) continue;
    const t = ITEMS[it.id];
    def += itemStat(it, 'def', lvl);
    for (const [k, v] of Object.entries(itemAttrs(it, lvl))) attrs[k] = (attrs[k] || 0) + v;
    if (t.set) sets[t.set] = (sets[t.set] || 0) + 1;
    if (t.trait) traits.add(t.trait);
    const en = enchantInfo(it);
    if (en) {
      const e = en.eff;
      if (e.crit) extra.crit += e.crit; if (e.energyRegen) extra.energyRegen += e.energyRegen; if (e.gather) extra.gather += e.gather;
      if (e.glow) extra.glow = Math.max(extra.glow, e.glow);
      for (const [k, v] of Object.entries(e.res || {})) extra.res[k] = (extra.res[k] || 0) + v;
    }
  }
  const setBonus = {};
  for (const [id, n] of Object.entries(sets)) {
    const S = SETS[id]; if (!S) continue;
    const add = (b) => { for (const [k, v] of Object.entries(b || {})) { if (k === 'trait') traits.add(v); else setBonus[k] = (setBonus[k] || 0) + v; } };
    if (n >= 2) add(S.b2); if (n >= 4) add(S.b4); if (n >= 5) add(S.b5);
  }
  const sig = sigPerks(inv);
  return { attrs, def, sets, traits, extra, setBonus, sig };
}

// ---------------------------------------------------------------- especializações
export function specEarned(prog) { const lvl = prog.level || 1; return SPEC_LEVELS.filter((l) => lvl >= l).length + (prog.specBonus || 0); }
export function specSpent(prog) { return Object.values(prog.spec || {}).reduce((a, b) => a + (b || 0), 0); }
export function specNode(id) { for (const [tree, T] of Object.entries(SPECS)) { const n = T.nodes.find((x) => x.id === id); if (n) return { tree, node: n }; } return null; }
export function treeSpent(prog, tree) { return SPECS[tree].nodes.reduce((a, n) => a + (prog.spec?.[n.id] || 0), 0); }
export function canSpec(prog, id) {
  const f = specNode(id); if (!f) return { ok: false, why: 'Desconhecido' };
  const r = prog.spec?.[id] || 0;
  if (r >= f.node.max) return { ok: false, why: 'Nível máximo' };
  if (specEarned(prog) - specSpent(prog) <= 0) return { ok: false, why: 'Sem pontos de especialização' };
  if (f.node.req && treeSpent(prog, f.tree) < f.node.req) return { ok: false, why: `Requer ${f.node.req} pontos em ${SPECS[f.tree].name}` };
  return { ok: true };
}
export function specBonus(prog) {
  const out = { skills: [], auras: [] };
  for (const T of Object.values(SPECS)) for (const n of T.nodes) {
    const r = prog.spec?.[n.id] || 0; if (!r) continue;
    for (const [k, v] of Object.entries(n.bonus)) {
      if (k === 'skill') out.skills.push(v); else if (k === 'aura') out.auras.push(v); else out[k] = (out[k] || 0) + v * r;
    }
  }
  return out;
}
// Trilha dominante (aura visual): a que tiver mais pontos (mínimo 6)
export function mainSpec(prog) { let best = null, bn = 5; for (const t of Object.keys(SPECS)) { const n = treeSpent(prog, t); if (n > bn) { bn = n; best = t; } } return best; }

// ---------------------------------------------------------------- atributos derivados
// buffs: lista de objetos ativos { dmg, hpRegen, energyRegen, maxHp, speed, atkSpeed, dr, crit }
export function computeStats(inv, prog, buffs = []) {
  const G = gearInfo(inv, prog.level || 1), SB = specBonus(prog), GP = G.sig.perk, B = { dmg: 0, hpRegen: 0, energyRegen: 0, maxHp: 0, speed: 0, atkSpeed: 0, dr: 0, crit: 0 };
  for (const b of buffs) for (const k in B) B[k] += b?.[k] || 0;
  const base = { for: 5, agi: 5, vit: 5, int: 5, pre: 5, esp: 5, ...(prog.base || {}) };
  const RC = raceOf(prog.race), RA = RC.attrs, R = RC.mods; // 4.2: raça (atributos e modificadores)
  const A = {}; for (const a of ATTRS) A[a.id] = Math.max(1, (base[a.id] || 0) + (G.attrs[a.id] || 0) + (RA[a.id] || 0));
  const r = (id) => prog.skills?.[id] || 0;
  const wt = weaponType(inv), lvl = prog.level || 1;
  const armor = inv.equipment?.armor, wname = (armor && ITEMS[armor.id]?.weight) || 'leve', W = WEIGHTS[wname];
  const sb = { ...G.setBonus }, s = { race: validRace(prog.race), attrs: A, wtype: wt, weight: wname, traits: G.traits, sets: G.sets, spec: SB, glow: G.extra.glow, gp: GP, sigTags: G.sig.tags };
  // peças de assinatura: os efeitos fixos entram junto com os bônus de conjunto
  for (const k of ['maxHp', 'energyRegen', 'speed', 'crit', 'dr', 'heal', 'physDmg', 'magicDmg', 'profXp']) if (GP[k]) sb[k] = (sb[k] || 0) + GP[k];
  s.maxHp = Math.round((80 + A.vit * 12 + lvl * 8) * (1 + 0.05 * r('pele_pedra')) * (1 + B.maxHp + (sb.maxHp || 0) + (SB.maxHp || 0) + (R.maxHp || 0)));
  s.maxEnergy = Math.round((60 + A.esp * 6 + lvl * 2) * (1 + (GP.maxEnergy || 0)));
  s.hpRegen = 0.5 + A.vit * 0.12 + B.hpRegen + r('vigor_inabalavel') + (SB.hpRegen || 0) + (GP.regen || 0) * s.maxHp;
  s.hpRegen *= 1 + (R.hpRegen || 0);
  s.energyRegen = (7 + A.esp * 0.6) * (1 + 0.2 * r('mente_arcana')) * (1 + B.energyRegen + (sb.energyRegen || 0) + (SB.energyRegen || 0) + G.extra.energyRegen + (R.energyRegen || 0));
  const pm = 1 + (sb.physDmg || 0) + (SB.physDmg || 0) + (R.physDmg || 0), mm = 1 + (sb.magicDmg || 0) + (SB.magicDmg || 0) + (R.magicDmg || 0);
  s.physMult = { sword: (1 + A.for * 0.025 + A.agi * 0.025) * pm, axe: (1 + A.for * 0.05) * pm, none: (1 + A.for * 0.03) * pm, staff: 1 };
  s.magicMult = (1 + A.int * 0.055 + r('mente_arcana') * 0.06) * mm;
  s.magicSkillMult = (1 + r('mente_arcana') * 0.06 + (wt === 'staff' ? 0.15 : 0)) * mm;
  const wp = inv.equipment?.weapon, wt2 = wp ? ITEMS[wp.id] : null;
  s.attackSpeed = clamp(1 + A.agi * 0.012, 1, 1.6) * (wt2?.spd || 1) * (1 + B.atkSpeed + (SB.atkSpeed || 0) + (GP.atkSpeed || 0));
  s.reach = wt2?.reach || 1;
  s.element = wt2?.element || null;
  s.kit = kitIdOf(wt2);
  s.dmgBonus = B.dmg;
  s.crit = clamp(0.05 + A.pre * 0.008 + A.agi * 0.002 + r('olho_aguia') * 0.04 + G.extra.crit + (sb.crit || 0) + (SB.crit || 0) + B.crit + (R.crit || 0), 0, 0.75);
  s.critMult = 1.5 + A.pre * 0.02 + (GP.critMult || 0) + (R.critMult || 0);
  s.defense = Math.round(itemDefSum(G) * W.defMult + A.vit * 0.6 + r('pele_pedra') * 4);
  s.dr = Math.min(0.75, s.defense / (s.defense + 60));
  s.dmgTaken = clamp(1 - B.dr - (sb.dr || 0) - (SB.dr || 0) + (R.dmgTaken || 0), 0.4, 1.2);
  s.moveSpeed = 4.4 * (1 + A.agi * 0.004 + r('passo_agil') * 0.05) * Math.max(0.75, 1 + W.speed + B.speed + (sb.speed || 0)) * (1 + (R.speed || 0));
  s.dodgeCost = Math.round(20 * (1 - 0.15 * r('passo_agil')) * Math.max(0.6, 1 - A.agi * 0.006) * (1 + W.dodge) * (1 + (GP.dodgeCost || 0)) * (1 + (R.dodgeCost || 0)));
  s.healMult = (1 + A.esp * 0.03) * (1 + 0.1 * r('vigor_inabalavel')) * (1 + (sb.heal || 0) + (SB.heal || 0)) * (1 + (R.heal || 0));
  s.costMult = Math.max(0.5, 1 - (SB.costRed || 0) - (G.traits.has('sobrecarga') ? 0.15 : 0) - (GP.costRed || 0));
  s.perfectWindow = 0.28 + (SB.perfect || 0) + (GP.perfect || 0);
  s.statusCh = (SB.statusCh || 0) + (GP.statusCh || 0);
  s.finisher = (SB.finisher || 0) + (GP.finisher || 0);
  s.critEnergy = SB.critEnergy || 0;
  s.supportMult = 1 + (SB.support || 0);
  s.gatherBonus = G.extra.gather + (G.traits.has('trilha') ? 0.15 : 0) + (GP.gather || 0) + (R.gather || 0);
  s.profXp = (sb.profXp || 0) + (G.traits.has('trilha') ? 0.15 : 0) + (R.profXp || 0);
  s.quality = (sb.quality || 0) + (G.traits.has('mestria') ? 0.1 : 0);
  s.res = { ...G.extra.res }; for (const [k, v] of Object.entries(GP.res || {})) s.res[k] = (s.res[k] || 0) + v;
  s.weaponDmg = weaponDamage(inv, lvl);
  s.skillsUnlocked = SB.skills;
  return s;
}
function itemDefSum(G) { return G.def; }

// ---------------------------------------------------------------- golpes e dano
// Ataques básicos: cada arma tem o seu kit (content/kits.js). Aqui só o que decide dano:
// multiplicador por acerto, acertos por evento e estados. A animação/efeitos ficam em combat.js.
export { KITS };
export const kitFor = (s) => KITS[s.kit] || KITS[s.wtype] || KITS.none;
const rm = (rank) => 1 + 0.3 * (rank - 1);
// Habilidades: fórmula de dano, elemento, estados e limite de acertos por alvo (anti-abuso no servidor).
export const SKILL_DMG = {
  investida: { hits: 1, f: (s, r) => phys(s, 1.3 * rm(r)), knock: 5 },
  giro: { hits: 2, f: (s, r) => phys(s, 0.9 * rm(r)), knock: 3 },
  bola_fogo: { hits: 2, magic: true, el: 'fogo', f: (s, r) => (16 + s.attrs.int * 2.4) * rm(r) * s.magicSkillMult, status: { burn: 3 } },
  laminas: { hits: 3, f: (s, r) => (8 + s.attrs.pre * 1.7 + s.weaponDmg * 0.45) * rm(r), critBonus: 0.15 },
  terremoto: { hits: 1, el: 'terra', f: (s, r) => phys(s, 1.6 * rm(r)) + s.attrs.for * 1.5, status: { stun: 1.5 }, heavy: true },
  nova_gelo: { hits: 1, magic: true, el: 'gelo', f: (s, r) => (14 + s.attrs.int * 1.7) * rm(r) * s.magicSkillMult, status: { slow: 4 } },
  corte_cruzado: { hits: 2, f: (s, r, n) => phys(s, (n ? 1.2 : 1.1) * rm(r)), bleed: (s, r) => phys(s, 0.18 * rm(r)) },
  avanco_perfurante: { hits: 1, f: (s, r) => phys(s, 1.6 * rm(r)), critBonus: 0.1 },
  quebra_defesa: { hits: 1, f: (s, r) => phys(s, 1.5 * rm(r)), status: { vuln: 8, stun: 0.6 }, heavy: true },
  danca_laminas: { hits: 6, f: (s, r) => phys(s, 0.6 * rm(r)) },
  lanca_gelo: { hits: 1, magic: true, el: 'gelo', f: (s, r) => (14 + s.attrs.int * 2.0) * rm(r) * s.magicSkillMult, status: { slow: 3, stun: 0.7 } },
  raio_arcano: { hits: 1, magic: true, el: 'arcano', f: (s, r, n) => (18 + s.attrs.int * 2.2) * rm(r) * s.magicSkillMult * (n ? 0.75 : 1) },
  chuva_meteoros: { hits: 11, magic: true, el: 'fogo', f: (s, r) => (20 + s.attrs.int * 2.6) * rm(r) * s.magicSkillMult, status: { burn: 2 } },
  golpe_tempestade: { hits: 1, f: (s, r) => phys(s, 2.2 * rm(r)) + s.attrs.for * 2, status: { stun: 1.2 }, heavy: true, interrupt: true },
  prisao_arcana: { hits: 1, magic: true, el: 'arcano', f: (s, r) => (16 + s.attrs.int * 2.0) * rm(r) * s.magicSkillMult, status: { freeze: 2, vuln: 4 } },
};
// Dano físico base (equivalente a combat.physDamage, sem o fator aleatório)
export function phys(s, mult) {
  const wt = s.wtype || 'none';
  const base = s.weaponDmg * (wt === 'staff' ? s.magicMult * 0.6 : s.physMult[wt] || s.physMult.none);
  return base * mult * (s.furia ? s.furia : 1) * (1 + (s.dmgBonus || 0));
}
export function magic(s, mult) { return s.weaponDmg * s.magicMult * mult * (s.furia ? 1.1 : 1) * (1 + (s.dmgBonus || 0)); }
export const resOf = (type, el) => { const d = ENEMY_TYPES[type]; return (d?.res && el && d.res[el] != null) ? d.res[el] : 1; };

// src (o que o navegador informa): { k:'combo', i, e } | { k:'heavy', e } (e = evento do golpe) | { k:'skill', id, n } | aoe: true (explosão, 85%)
// ctx: { rank, furia, vuln, hpFrac, sombra, perfectCombo, rng }
// Devolve { dmg, crit, el, status:{}, heavy, interrupt, bleed, heal } ou null se o golpe for inválido.
// 4.5: especialidades das armas (kit.perk). Tudo vem do contexto do acerto que o servidor conhece:
// distância até o alvo, vida do alvo e do jogador, acertos seguidos no mesmo alvo, tamanho e estado do alvo.
export function kitPerks(K, src, ctx, enemyType) {
  const o = { add: 0, crit: 0, leech: 0, energy: 0, st: [] };
  for (const p of K.perk || []) {
    switch (p.k) {
      case 'far': if (ctx.dist != null && ctx.dist >= p.min) o.add += p.add; break;
      case 'near': if (ctx.dist != null && ctx.dist <= p.max) o.add += p.add; break;
      case 'exec': if (ctx.hpFrac != null && ctx.hpFrac < p.below) o.add += p.add; break;
      case 'opener': if (ctx.hpFrac != null && ctx.hpFrac >= p.above) o.add += p.add; break;
      case 'berserk': if (ctx.selfHpFrac != null && ctx.selfHpFrac < p.below) o.add += p.add; break;
      case 'calm': if (ctx.selfHpFrac != null && ctx.selfHpFrac >= p.above) o.add += p.add; break;
      case 'streak': o.add += Math.min(p.max, (ctx.streak || 0) * p.per); break;
      case 'big': if (isBig(enemyType) || ctx.elite) o.add += p.add; break;
      case 'small': if (!isBig(enemyType) && !ctx.elite) o.add += p.add; break;
      case 'vuln': if (ctx.vuln) o.add += p.add; break;
      case 'finisher': if (src.k === 'combo' && (src.i | 0) === K.combo.length - 1) o.add += p.add; break;
      case 'heavy': if (src.k === 'heavy') o.add += p.add; break;
      case 'crit': o.crit += p.add; break;
      case 'leech': o.leech += p.pct; break;
      case 'energy': o.energy += p.n; break;
      case 'onHit': o.st.push([p.st, p.ch, p.d]); break;
    }
  }
  return o;
}
export function computeHit(s, src, enemyType, ctx = {}) {
  if (ctx.furia) s = { ...s, furia: ctx.furia };
  const rng = ctx.rng || Math.random, K = kitFor(s);
  let base, el = null, status = {}, heavy = false, critBonus = 0, interrupt = false, bleed = 0, weaponHit = false, perk = null;
  if (src.k === 'combo' || src.k === 'heavy') {
    const mv = src.k === 'combo' ? K.combo[src.i | 0] : K.heavy; if (!mv) return null;
    const ev = mv.fx[src.e | 0]; if (!ev || !ev.eh) return null;
    let m = ev.m ?? mv.m;
    status = { ...(ev.st || mv.st || {}) };
    if (ev.last && ctx.evHit === ev.eh) { if (ev.last.m) m = ev.last.m; for (const [k, v] of Object.entries(ev.last)) if (k !== 'm') status[k] = v; }
    base = K.magic ? magic(s, m) : phys(s, m);
    heavy = src.k === 'heavy'; weaponHit = true; el = s.element;
    if (src.k === 'combo' && (src.i | 0) === K.combo.length - 1 && K.combo.length > 1 && ctx.perfectCombo) base *= 1 + (s.finisher || 0) + 0.1;
    if (heavy || status.stun) interrupt = true;
    perk = kitPerks(K, src, ctx, enemyType);
    critBonus += perk.crit;
  } else if (src.k === 'mskill') {
    // 4.1: habilidades secretas, Pincel dos Sonhos (golpes com eventos, como os kits). ctx.ms = golpe já validado
    const mv = ctx.ms; if (!mv) return null;
    const ev = mv.fx[src.e | 0]; if (!ev || !ev.eh) return null;
    let m = ev.m ?? mv.m ?? 1;
    status = { ...(ev.st || mv.st || {}) };
    if (ev.last && ctx.evHit === ev.eh) { if (ev.last.m) m = ev.last.m; for (const [k, v] of Object.entries(ev.last)) if (k !== 'm') status[k] = v; }
    base = mv.fixed ? mv.fixed * m : mv.magic ? magic(s, m) : phys(s, m);
    el = mv.el || (mv.fixed ? null : s.element); heavy = !!mv.heavy; interrupt = !!status.stun;
    if (mv.bleed) bleed = base * 0.2;
  } else if (src.k === 'skill') {
    const D = SKILL_DMG[src.id]; if (!D || !ctx.rank) return null;
    base = D.f(s, ctx.rank, src.n | 0); el = D.el || null; status = { ...(D.status || {}) }; heavy = !!D.heavy; critBonus = D.critBonus || 0; interrupt = !!(D.interrupt || D.status?.stun);
    if (D.bleed && src.n) bleed = D.bleed(s, ctx.rank);
  } else return null;
  if (src.aoe) base *= 0.85;
  if (weaponHit && el === 'arcano') base += s.attrs.int * 0.9;
  const GP = s.gp || {}, gb = ctx.gb || null;
  const crit = rng() < s.crit + critBonus + (ctx.sombra ? 0.25 : 0) + (gb?.crit || 0);
  let dmg = base * (0.9 + rng() * 0.2) * (crit ? s.critMult : 1) * (ctx.vuln ? 1.25 : 1);
  dmg *= resOf(enemyType, el || 'fisico');
  const T = s.traits;
  if (T?.has('eco') && rng() < 0.15) { dmg *= 1.4; status.echo = 1; }
  if (T?.has('executor') && ctx.hpFrac != null && ctx.hpFrac < 0.3) dmg *= 1.25;
  if (T?.has('furia_sangue') && ctx.selfHpFrac != null && ctx.selfHpFrac < 0.5) dmg *= 1.12;
  // peças de assinatura: bônus condicionais somados e limitados (−40% … +60%)
  {
    let g = gb?.dmg || 0;
    if (src.k === 'heavy') g += GP.heavy || 0;
    if (src.k === 'combo') g += GP.combo || 0;
    if (src.k === 'skill' || src.k === 'mskill') g += GP.skill || 0;
    if (src.aoe) g += GP.aoe || 0;
    g += GP.el?.[el || 'fisico'] || 0;
    const big = isBig(enemyType) || !!ctx.elite;
    g += big ? GP.big || 0 : GP.small || 0;
    if (ctx.vuln) g += GP.vulnDmg || 0;
    const sh = ctx.selfHpFrac, th = ctx.hpFrac;
    for (const [at, v] of GP.lowHp || []) if (sh != null && sh < at) g += v;
    for (const [at, v] of GP.highHp || []) if (sh != null && sh >= at) g += v;
    for (const [at, v] of GP.tgtLow || []) if (th != null && th < at) g += v;
    for (const [at, v] of GP.tgtHigh || []) if (th != null && th >= at) g += v;
    if (g) dmg *= 1 + clamp(g, -0.4, 0.6);
    if (weaponHit) for (const [k, ch, d] of GP.onHit || []) if (rng() < ch) status[k] = Math.max(status[k] || 0, d);
    if (crit) for (const [k, d] of GP.critStatus || []) status[k] = Math.max(status[k] || 0, d);
  }
  // 4.5: especialidade da arma (bônus condicional, limitado a +60%) e estados extras
  if (perk) {
    if (perk.add) dmg *= 1 + Math.min(0.6, perk.add);
    for (const [k, ch, d] of perk.st) if (rng() < ch) status[k] = Math.max(status[k] || 0, d);
  }
  if (weaponHit && el) {
    const ch = 0.35 + (s.statusCh || 0);
    if (el === 'gelo' && rng() < ch + 0.4) status.slow = Math.max(status.slow || 0, 2);
    if (el === 'fogo' && rng() < ch + 0.4) status.burn = 3;
    if (el === 'natureza' && rng() < ch) status.poison = 5;
  }
  if (T?.has('prisma') && rng() < 0.2) { const k = ['burn', 'slow', 'poison'][Math.floor(rng() * 3)]; status[k] = Math.max(status[k] || 0, k === 'poison' ? 5 : 3); }
  dmg = Math.max(1, Math.round(dmg));
  const heal = (weaponHit && el === 'natureza' ? Math.round(dmg * 0.04) : 0) + (crit && T?.has('alvorada') ? Math.round(s.maxHp * 0.03) : 0)
    + (GP.leech > 0 ? Math.max(1, Math.round(dmg * GP.leech)) : 0) + (crit ? Math.round(s.maxHp * (GP.critHeal || 0)) : 0)
    + (perk?.leech > 0 ? Math.max(1, Math.round(dmg * perk.leech)) : 0);
  return { dmg, crit, el: el || 'fisico', status, heavy, interrupt, bleed: Math.round(bleed), heal, energy: perk?.energy || 0 };
}
// Dano por segundo dos estados (aplicado pelo servidor; offline pelo cliente)
export const dotDps = (kind, hitDmg) => (kind === 'burn' ? hitDmg * 0.12 : kind === 'poison' ? hitDmg * 0.08 : 0);

// ---------------------------------------------------------------- progressão (XP e níveis)
// Aplica XP a um prog puro. Devolve os níveis ganhos (para efeitos visuais no cliente).
export function addXpPure(prog, n) {
  const gained = [];
  if ((prog.level || 1) >= MAX_LEVEL || !(n > 0)) return gained;
  prog.xp = (prog.xp || 0) + Math.round(n);
  while (prog.level < MAX_LEVEL && prog.xp >= xpToNext(prog.level)) {
    prog.xp -= xpToNext(prog.level); prog.level++;
    prog.attrPoints = (prog.attrPoints || 0) + 4; prog.skillPoints = (prog.skillPoints || 0) + 1;
    gained.push(prog.level);
  }
  if (prog.level >= MAX_LEVEL) prog.xp = 0;
  return gained;
}
// Pontos de atributo/habilidade possíveis para o nível (validação de saves no servidor)
export function maxAttrTotal(level) { return 30 + 4 * (level - 1); }
export function skillPointsEarned(level, questSP) { return 1 + (level - 1) + questSP; }
export function skillRanksSpent(prog) { return Object.entries(prog.skills || {}).reduce((a, [id, r]) => a + (SKILLS[id] ? Math.max(0, Math.floor(r) || 0) : 0), 0); }

// ---------------------------------------------------------------- 4.1: armas elementais e Pincel dos Sonhos
// Habilidade secreta disponível com a arma equipada? (desperta = aw; limiar de maestria = mx)
export function secretReady(inv, id) {
  const S = SECRET_SKILLS[id], w = inv?.equipment?.weapon; if (!S || !w || w.id !== S.weapon) return false;
  return !!w.aw && masteryTier(w.mx) >= S.tier;
}
// Golpe de uma habilidade com eventos (src.k === 'mskill'). extra: { brush (golpe do desenho), wall (parede do traço) }
export function moveSkill(inv, id, extra = {}) {
  if (SECRET_SKILLS[id]) return secretReady(inv, id) ? SECRET_SKILLS[id].mv : null;
  const w = inv?.equipment?.weapon, brush = !!(w && ITEMS[w.id]?.brush);
  if (!brush) return null;
  if (id === 'pincel_tinta') return INK_MOVE;
  if (id === 'pincel_desenho') return extra.brush || null;
  if (id === 'pincel_traco') return extra.wall || null;
  return null;
}
export { MASTERY, masteryTier };
