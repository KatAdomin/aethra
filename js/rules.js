// rules.js — regras PURAS compartilhadas por cliente e servidor (Atualização 3.0).
// Atributos derivados, itens (qualidade/encantos/conjuntos), especializações e o cálculo de dano.
// Online, o servidor usa exatamente estas funções sobre a SUA cópia do personagem para decidir
// o dano de cada golpe (o navegador só informa qual golpe acertou qual inimigo).
import { KITS, kitIdOf } from './content/kits.js';
import { ITEMS, RARITY, ATTRS, WEIGHTS, SKILLS, SETS, SPECS, SPEC_LEVELS, ENCHANTS, QUALITY, ENEMY_TYPES, MAX_LEVEL, xpToNext } from './data.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ELEMENTS = { fisico: 'Físico', fogo: 'Fogo', gelo: 'Gelo', natureza: 'Natureza', arcano: 'Arcano', terra: 'Terra' };
export const STATUS_INFO = {
  burn: { name: 'Queimadura', color: '#ff8a3d', icon: '🔥' }, freeze: { name: 'Congelado', color: '#9fe8ff', icon: '❄️' },
  slow: { name: 'Lentidão', color: '#8fb8ff', icon: '🐌' }, poison: { name: 'Veneno', color: '#7dff6a', icon: '☠️' },
  stun: { name: 'Atordoado', color: '#ffd36b', icon: '💫' }, vuln: { name: 'Guarda quebrada', color: '#c06bff', icon: '🛡️' },
};

// ---------------------------------------------------------------- itens
export const qualityOf = (inst) => clamp(Math.floor(inst?.q || 0), 0, QUALITY.length - 1);
export function itemStat(inst, key) {
  const t = ITEMS[inst.id]; const base = t[key] || 0;
  const rar = RARITY[inst.rarity] ? inst.rarity : t.rarity;
  return Math.round(base * RARITY[rar].mult / RARITY[t.rarity].mult * (1 + 0.12 * (inst.up || 0)) * QUALITY[qualityOf(inst)].mult);
}
export function enchantInfo(inst) {
  const e = inst?.ench; if (!e || !ENCHANTS[e.id]) return null;
  const tier = clamp(Math.floor(e.t || 1), 1, 3);
  return { id: e.id, tier, def: ENCHANTS[e.id], eff: ENCHANTS[e.id].tiers[tier - 1] };
}
export function itemAttrs(inst) {
  const out = { ...(ITEMS[inst.id].stats || {}) };
  for (const [k, v] of Object.entries(inst.bonus || {})) out[k] = (out[k] || 0) + v;
  if (inst.up >= 3) for (const k of Object.keys(out)) out[k] += 1;
  const en = enchantInfo(inst);
  if (en?.eff.attrs) for (const [k, v] of Object.entries(en.eff.attrs)) out[k] = (out[k] || 0) + v;
  return out;
}
export const EQUIP_KEYS = ['weapon', 'helmet', 'armor', 'ring', 'amulet', 'relic'];
export function weaponDamage(inv) { const w = inv.equipment?.weapon; return w ? itemStat(w, 'dmg') : 5; }
export function weaponType(inv) { const w = inv.equipment?.weapon; return w ? ITEMS[w.id].wtype : 'none'; }

// Soma do equipamento: atributos, defesa, conjuntos, características (traits) e encantos.
export function gearInfo(inv) {
  const attrs = {}, sets = {}, traits = new Set(), extra = { crit: 0, energyRegen: 0, gather: 0, res: {}, glow: 0 };
  let def = 0;
  for (const slot of EQUIP_KEYS) {
    const it = inv.equipment?.[slot]; if (!it || !ITEMS[it.id]) continue;
    const t = ITEMS[it.id];
    def += itemStat(it, 'def');
    for (const [k, v] of Object.entries(itemAttrs(it))) attrs[k] = (attrs[k] || 0) + v;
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
  return { attrs, def, sets, traits, extra, setBonus };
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
  const G = gearInfo(inv), SB = specBonus(prog), B = { dmg: 0, hpRegen: 0, energyRegen: 0, maxHp: 0, speed: 0, atkSpeed: 0, dr: 0, crit: 0 };
  for (const b of buffs) for (const k in B) B[k] += b?.[k] || 0;
  const base = { for: 5, agi: 5, vit: 5, int: 5, pre: 5, esp: 5, ...(prog.base || {}) };
  const A = {}; for (const a of ATTRS) A[a.id] = (base[a.id] || 0) + (G.attrs[a.id] || 0);
  const r = (id) => prog.skills?.[id] || 0;
  const wt = weaponType(inv), lvl = prog.level || 1;
  const armor = inv.equipment?.armor, wname = (armor && ITEMS[armor.id]?.weight) || 'leve', W = WEIGHTS[wname];
  const sb = G.setBonus, s = { attrs: A, wtype: wt, weight: wname, traits: G.traits, sets: G.sets, spec: SB, glow: G.extra.glow };
  s.maxHp = Math.round((80 + A.vit * 12 + lvl * 8) * (1 + 0.05 * r('pele_pedra')) * (1 + B.maxHp + (sb.maxHp || 0) + (SB.maxHp || 0)));
  s.maxEnergy = Math.round(60 + A.esp * 6 + lvl * 2);
  s.hpRegen = 0.5 + A.vit * 0.12 + B.hpRegen + r('vigor_inabalavel') + (SB.hpRegen || 0);
  s.energyRegen = (7 + A.esp * 0.6) * (1 + 0.2 * r('mente_arcana')) * (1 + B.energyRegen + (sb.energyRegen || 0) + (SB.energyRegen || 0) + G.extra.energyRegen);
  const pm = 1 + (sb.physDmg || 0) + (SB.physDmg || 0), mm = 1 + (sb.magicDmg || 0) + (SB.magicDmg || 0);
  s.physMult = { sword: (1 + A.for * 0.025 + A.agi * 0.025) * pm, axe: (1 + A.for * 0.05) * pm, none: (1 + A.for * 0.03) * pm, staff: 1 };
  s.magicMult = (1 + A.int * 0.055 + r('mente_arcana') * 0.06) * mm;
  s.magicSkillMult = (1 + r('mente_arcana') * 0.06 + (wt === 'staff' ? 0.15 : 0)) * mm;
  const wp = inv.equipment?.weapon, wt2 = wp ? ITEMS[wp.id] : null;
  s.attackSpeed = clamp(1 + A.agi * 0.012, 1, 1.6) * (wt2?.spd || 1) * (1 + B.atkSpeed + (SB.atkSpeed || 0));
  s.reach = wt2?.reach || 1;
  s.element = wt2?.element || null;
  s.kit = kitIdOf(wt2);
  s.dmgBonus = B.dmg;
  s.crit = clamp(0.05 + A.pre * 0.008 + A.agi * 0.002 + r('olho_aguia') * 0.04 + G.extra.crit + (sb.crit || 0) + (SB.crit || 0) + B.crit, 0, 0.75);
  s.critMult = 1.5 + A.pre * 0.02;
  s.defense = Math.round(itemDefSum(G) * W.defMult + A.vit * 0.6 + r('pele_pedra') * 4);
  s.dr = Math.min(0.75, s.defense / (s.defense + 60));
  s.dmgTaken = Math.max(0.4, 1 - B.dr - (sb.dr || 0) - (SB.dr || 0));
  s.moveSpeed = 4.4 * (1 + A.agi * 0.004 + r('passo_agil') * 0.05) * (1 + W.speed + B.speed + (sb.speed || 0));
  s.dodgeCost = Math.round(20 * (1 - 0.15 * r('passo_agil')) * Math.max(0.6, 1 - A.agi * 0.006) * (1 + W.dodge));
  s.healMult = (1 + A.esp * 0.03) * (1 + 0.1 * r('vigor_inabalavel')) * (1 + (sb.heal || 0) + (SB.heal || 0));
  s.costMult = Math.max(0.5, 1 - (SB.costRed || 0) - (G.traits.has('sobrecarga') ? 0.15 : 0));
  s.perfectWindow = 0.28 + (SB.perfect || 0);
  s.statusCh = SB.statusCh || 0;
  s.finisher = SB.finisher || 0;
  s.critEnergy = SB.critEnergy || 0;
  s.supportMult = 1 + (SB.support || 0);
  s.gatherBonus = G.extra.gather + (G.traits.has('trilha') ? 0.15 : 0);
  s.profXp = (sb.profXp || 0) + (G.traits.has('trilha') ? 0.15 : 0);
  s.quality = (sb.quality || 0) + (G.traits.has('mestria') ? 0.1 : 0);
  s.res = { ...G.extra.res };
  s.weaponDmg = weaponDamage(inv);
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
export function computeHit(s, src, enemyType, ctx = {}) {
  if (ctx.furia) s = { ...s, furia: ctx.furia };
  const rng = ctx.rng || Math.random, K = kitFor(s);
  let base, el = null, status = {}, heavy = false, critBonus = 0, interrupt = false, bleed = 0, weaponHit = false;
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
  } else if (src.k === 'skill') {
    const D = SKILL_DMG[src.id]; if (!D || !ctx.rank) return null;
    base = D.f(s, ctx.rank, src.n | 0); el = D.el || null; status = { ...(D.status || {}) }; heavy = !!D.heavy; critBonus = D.critBonus || 0; interrupt = !!(D.interrupt || D.status?.stun);
    if (D.bleed && src.n) bleed = D.bleed(s, ctx.rank);
  } else return null;
  if (src.aoe) base *= 0.85;
  if (weaponHit && el === 'arcano') base += s.attrs.int * 0.9;
  const crit = rng() < s.crit + critBonus + (ctx.sombra ? 0.25 : 0);
  let dmg = base * (0.9 + rng() * 0.2) * (crit ? s.critMult : 1) * (ctx.vuln ? 1.25 : 1);
  dmg *= resOf(enemyType, el || 'fisico');
  const T = s.traits;
  if (T?.has('eco') && rng() < 0.15) { dmg *= 1.4; status.echo = 1; }
  if (T?.has('executor') && ctx.hpFrac != null && ctx.hpFrac < 0.3) dmg *= 1.25;
  if (T?.has('furia_sangue') && ctx.selfHpFrac != null && ctx.selfHpFrac < 0.5) dmg *= 1.12;
  if (weaponHit && el) {
    const ch = 0.35 + (s.statusCh || 0);
    if (el === 'gelo' && rng() < ch + 0.4) status.slow = Math.max(status.slow || 0, 2);
    if (el === 'fogo' && rng() < ch + 0.4) status.burn = 3;
    if (el === 'natureza' && rng() < ch) status.poison = 5;
  }
  if (T?.has('prisma') && rng() < 0.2) { const k = ['burn', 'slow', 'poison'][Math.floor(rng() * 3)]; status[k] = Math.max(status[k] || 0, k === 'poison' ? 5 : 3); }
  dmg = Math.max(1, Math.round(dmg));
  const heal = (weaponHit && el === 'natureza' ? Math.round(dmg * 0.04) : 0) + (crit && T?.has('alvorada') ? Math.round(s.maxHp * 0.03) : 0);
  return { dmg, crit, el: el || 'fisico', status, heavy, interrupt, bleed: Math.round(bleed), heal };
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
