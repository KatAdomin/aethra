// vitals.js — 4.0: vida e energia de cada jogador guardadas pelo servidor.
//
// O navegador continua prevendo vida/energia para o jogo ficar fluido, mas o servidor mantém o seu próprio
// livro-caixa e corrige o navegador quando ele diverge para cima:
//  • ENERGIA: regenera pela fórmula de rules.js (computeStats) e é descontada pelo servidor em cada habilidade
//    e golpe pesado. Sem energia no servidor, a habilidade é recusada (castDenied) e o navegador é corrigido.
//  • VIDA: queda de vida informada pelo navegador é sempre aceita; subida só até o que o servidor sabe explicar
//    (regeneração + curas conhecidas: poções, habilidades de cura, apoio do grupo, traços). Acima disso, corrige.
//    Golpes de inimigos que o navegador "esqueceu" de aplicar são cobrados pelo servidor (enemyStrike).
//  • MORTE/RESSURGIMENTO: vida 0 no servidor = morte; ressurgir só depois de morto há ≥2 s.
import { SKILLS, ITEMS, ENEMY_TYPES, enemyScale } from '../js/data.js';
import { takenMult } from '../js/rules.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const VITALS = { regenSlack: 1.35, healSlack: 1.25, energySlack: 3, hpSlack: 3, respawnMin: 2000, strikeGrace: 1600 };

export function vitalsInit(c, st, d, t) {
  const hp = Number.isFinite(d?.hp) && d.hp > 0 ? d.hp : st.maxHp;
  const en = Number.isFinite(d?.energy) ? d.energy : st.maxEnergy;
  c.v = { hp: clamp(hp, 1, st.maxHp), en: clamp(en, 0, st.maxEnergy), mhp: st.maxHp, men: st.maxEnergy, t, heal: 0, dead: false, deadAt: 0, dodgeUntil: 0, blockUntil: 0, hurts: [], owed: [], fixes: 0, charged: 0, shieldUntil: 0 };
}

export function vitalsTick(c, st, t) {
  const v = c.v; if (!v) return;
  const dt = Math.max(0, Math.min(10, (t - v.t) / 1000)); v.t = t;
  if (st.maxHp > v.mhp) v.heal += st.maxHp - v.mhp; // subiu de nível / trocou equipamento: a vida extra é legítima
  v.mhp = st.maxHp; v.men = st.maxEnergy;
  if (v.dead) return;
  v.en = Math.min(v.men, v.en + st.energyRegen * dt);
  v.hp = Math.min(v.mhp, v.hp + st.hpRegen * dt * VITALS.regenSlack);
  v.heal = Math.min(v.mhp * 3, v.heal);
}

export function spendEnergy(c, st, t, cost) {
  const v = c.v; if (!v) return true;
  vitalsTick(c, st, t);
  if (v.dead) return false;
  if (v.en + VITALS.energySlack < cost) return false;
  v.en = Math.max(0, v.en - cost); return true;
}
export const gainEnergy = (c, n) => { if (c.v && !c.v.dead) c.v.en = Math.min(c.v.men, c.v.en + Math.max(0, n)); };
export const addHeal = (c, n) => { if (c.v && n > 0) c.v.heal += n * VITALS.healSlack; };

// Curas previstas de habilidades (mesma fórmula de combat.js, com folga): crédito de cura para o livro-caixa
export function skillHealBudget(id, rank, st) {
  const e = st.attrs.esp || 0, h = st.healMult || 1;
  if (id === 'cura') return (30 + e * 5) * (1 + 0.35 * (rank - 1)) * h;
  if (id === 'cura_area') return (24 + e * 4.2) * (1 + 0.3 * (rank - 1)) * h;
  if (id === 'santuario') return 8 * (8 + e * 1.4) * (1 + 0.3 * (rank - 1)) * h * (st.supportMult || 1);
  return 0;
}
export function itemUseBudget(c, id) { const t = ITEMS[id]; if (!t) return; if (t.heal) addHeal(c, t.heal); if (t.energy) gainEnergy(c, t.energy); }

// Estado informado pelo navegador (mensagem 'state'). Devolve a vida a impor ao navegador, ou null.
export function reportVitals(c, st, t, hp, dead) {
  const v = c.v; if (!v) return null;
  vitalsTick(c, st, t);
  if (!Number.isFinite(hp)) return null;
  hp = clamp(hp, 0, v.mhp);
  if (v.dead) {
    if (dead) return null;
    if (t - v.deadAt < VITALS.respawnMin) { v.fixes++; return { hp: 0, dead: true }; }
    v.dead = false; v.hp = hp; v.last = hp; v.en = Math.min(v.en, v.men); v.heal = 0; return null; // ressurgiu
  }
  if (dead || hp <= 0) { v.hp = 0; v.dead = true; v.deadAt = t; v.owed.length = 0; return null; }
  const lastRep = v.last ?? v.hp; v.last = hp;
  if (hp < v.hp) { let drop = Math.max(0, lastRep - hp); for (const o of v.owed) { const k = Math.min(drop, o.d); o.d -= k; drop -= k; if (drop <= 0) break; } v.owed = v.owed.filter((o) => o.d > 0.5); v.hp = hp; }
  // golpes informados cujo dano mínimo o navegador não descontou dentro do prazo: o servidor desconta
  let late = 0; v.owed = v.owed.filter((o) => { if (t - o.t > VITALS.strikeGrace) { late += o.d; return false; } return true; });
  if (late > 0) {
    v.hp = Math.max(0, v.hp - late); v.charged += late; v.fixes++;
    if (v.hp <= 0) { v.dead = true; v.deadAt = t; return { hp: 0, dead: true }; }
    if (hp > v.hp) { v.heal = 0; return { hp: Math.round(v.hp), dmg: Math.round(late) }; }
  }
  if (hp <= v.hp) { v.hp = hp; return null; }
  const allowed = v.hp + v.heal + VITALS.hpSlack;
  if (hp <= allowed) { v.heal = Math.max(0, v.heal - (hp - v.hp)); v.hp = hp; return null; }
  v.heal = 0; v.hp = Math.min(v.mhp, allowed - VITALS.hpSlack); v.fixes++;
  return { hp: Math.round(v.hp) };
}

// Navegador avisou que recebeu um golpe (para o servidor não cobrar duas vezes)
// minDmg: dano mínimo que esse golpe causa (calculado pelo servidor); 0 quando há esquiva/escudo registrados.
export function noteHurt(c, t, enemyId, minDmg) {
  const v = c.v; if (!v || v.dead) return;
  v.hurts.push({ t, e: String(enemyId) });
  if (v.hurts.length > 30) v.hurts.splice(0, v.hurts.length - 30);
  if (minDmg > 0 && t >= v.dodgeUntil && t >= v.shieldUntil) { v.owed.push({ t, d: minDmg }); if (v.owed.length > 20) v.owed.shift(); }
}
// bloqueio perfeito confirmado: os golpes recentes não devem nada
export const clearOwed = (c, t) => { if (c.v) c.v.owed = c.v.owed.filter((o) => t - o.t > 1500); };
export const noteShield = (c, t, secs) => { if (c.v) c.v.shieldUntil = t + secs * 1000; };
export const noteDodge = (c, t, ms = 650) => { if (c.v) c.v.dodgeUntil = Math.max(c.v.dodgeUntil, t + ms); };
// habilidades que dão invulnerabilidade curta no navegador (mesmos tempos de combat.js + folga de rede)
export const SKILL_IFRAMES = { investida: 600, avanco_perfurante: 550, passo_fantasma: 700 };

// Dano mínimo garantido de um golpe inimigo contra este jogador (com defesa e redução do jogador).
export function strikeDamage(e, a, st) {
  const sc = enemyScale(e.type, e.lvl), mult = a?.mult || 1;
  // lenient: aplica toda redução das peças de assinatura que PODERIA valer (nunca cobra a mais de um jogador honesto)
  return Math.max(1, Math.round(sc.dmg * mult * (e.elite ? 1.3 : 1) * takenMult(st, { lenient: true })));
}
// Golpe "claro": o jogador estava bem dentro do alcance no instante do impacto, sem esquiva registrada.
// Se em strikeGrace ms o navegador não informar o golpe (nem a vida cair), o servidor cobra o dano.
export function strikeCheck(c, st, t, e, dmg, since) {
  const v = c.v; if (!v || v.dead) return null;
  const reported = v.hurts.some((h) => h.t >= since && h.e === String(e.id));
  if (reported) return null;
  const blocked = c.blocking ? 0.25 : 1;
  const d = Math.max(1, Math.round(dmg * blocked));
  vitalsTick(c, st, t);
  v.hp = Math.max(0, v.hp - d); v.charged += d;
  if (v.hp <= 0) { v.dead = true; v.deadAt = t; }
  return { hp: Math.round(v.hp), dead: v.dead, dmg: d };
}
export { SKILLS, ENEMY_TYPES };
