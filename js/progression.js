// progression.js — evolução sem classes: XP, níveis, 6 atributos, pontos de evolução,
// árvore de habilidades livre (requisitos por atributo) e estatísticas derivadas.
import * as THREE from './lib/three.module.min.js';
import { ATTRS, SKILLS, xpToNext, MAX_LEVEL, SPECS } from './data.js';
import { computeStats, specEarned, specSpent, canSpec, mainSpec } from './rules.js';

export class Progression {
  constructor(game) {
    this.game = game;
    this.level = 1; this.xp = 0;
    this.base = { for: 5, agi: 5, vit: 5, int: 5, pre: 5, esp: 5 };
    this.attrPoints = 0; this.skillPoints = 1;
    this.skills = {}; this.skillBar = [null, null, null, null];
    this.spec = {}; this.specBonus = 0;
    this.stats = {};
    game.events.on('equipmentChanged', () => this.recompute());
  }
  load(d) {
    this.level = d.level ?? 1; this.xp = d.xp ?? 0; this.base = { ...this.base, ...(d.base || {}) };
    this.attrPoints = d.attrPoints ?? 0; this.skillPoints = d.skillPoints ?? 1;
    this.skills = d.skills || {}; this.skillBar = d.skillBar || [null, null, null, null];
    this.race = d.race; this.racePicked = !!d.racePicked; this.spec = d.spec || {}; this.specBonus = d.specBonus || 0; this.bonusAttr = d.bonusAttr || 0; this.bonusSkill = d.bonusSkill || 0;
    this.recompute();
  }
  serialize() { return { race: this.race, racePicked: !!this.racePicked, level: this.level, xp: this.xp, base: this.base, attrPoints: this.attrPoints, skillPoints: this.skillPoints, skills: this.skills, skillBar: this.skillBar, spec: this.spec, specBonus: this.specBonus, bonusAttr: this.bonusAttr || 0, bonusSkill: this.bonusSkill || 0 }; }
  // ---- Especializações (pontos ganhos por nível; gasto confirmado pela operação 'spec')
  specPoints() { return specEarned(this) - specSpent(this); }
  canSpec(id) { return canSpec(this, id); }
  mainSpec() { return mainSpec(this); }
  async spendSpec(id) { const r = await this.game.eco.run('spec', { node: id }, { key: 'spec' }); return r.ok; }

  totalAttrs() { return { attrs: this.stats.attrs, def: this.stats.defense }; }
  // Estatísticas derivadas: a mesma fórmula usada pelo servidor (rules.js)
  recompute() {
    const inv = this.game.inventory;
    const p = this.game.player, buffs = p?.buffInfo ? Object.entries(p.buffInfo).filter(([id]) => p.buffs[id] > 0).map(([, b]) => b) : [];
    const s = computeStats({ equipment: inv.equipment, items: [] }, this.serialize(), buffs);
    for (const k of Object.keys(this.stats)) delete this.stats[k];
    Object.assign(this.stats, s);
    if (p) { p.hp = Math.min(p.hp, s.maxHp); p.energy = Math.min(p.energy, s.maxEnergy); }
    this.game.events.emit('statsChanged');
  }
  // Soma dos efeitos de buffs ativos (comidas, elixires, bênçãos de grupo…)
  buffTotals() {
    const out = { dmg: 0, hpRegen: 0, energyRegen: 0, maxHp: 0, speed: 0, atkSpeed: 0, dr: 0 };
    const p = this.game.player; if (!p || !p.buffInfo) return out;
    for (const [id, info] of Object.entries(p.buffInfo)) if (p.buffs[id] > 0) for (const k in out) out[k] += info[k] || 0;
    return out;
  }
  addXp(n, pos) {
    if (this.level >= MAX_LEVEL) return;
    this.xp += n;
    if (pos) this.game.effects.text(pos, `+${n} XP`, 'xp');
    while (this.level < MAX_LEVEL && this.xp >= xpToNext(this.level)) {
      this.xp -= xpToNext(this.level); this.level++;
      this.attrPoints += 4; this.skillPoints += 1;
      this.recompute();
      const p = this.game.player;
      p.hp = this.stats.maxHp; p.energy = this.stats.maxEnergy;
      this.game.effects.beam(p.pos, 0xffd36b, 1.6, 1.3);
      this.game.effects.burst(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xffd36b, 40, 6, 0.45, -1);
      this.game.effects.text(p.pos, `Nível ${this.level}!`, 'level big');
      this.game.audio.play('levelup');
      this.game.ui.toast(`Nível ${this.level}! +4 pontos de atributo, +1 ponto de habilidade`, 'gold');
      this.game.events.emit('levelUp', this.level);
      this.game.save.save();
    }
    this.game.events.emit('xpChanged');
  }
  spendAttr(id, n = 1) {
    n = Math.min(n, this.attrPoints);
    if (n <= 0) return;
    this.base[id] += n; this.attrPoints -= n;
    const p = this.game.player, oldMax = this.stats.maxHp;
    this.recompute();
    if (this.stats.maxHp > oldMax) p.hp += this.stats.maxHp - oldMax;
    this.game.audio.play('click');
  }
  canLearn(id) {
    const sk = SKILLS[id], rank = this.skills[id] || 0;
    if (rank >= sk.max) return { ok: false, reason: 'Nível máximo' };
    if (this.skillPoints <= 0) return { ok: false, reason: 'Sem pontos de habilidade' };
    const req = sk.req || {}, A = this.stats.attrs;
    const reqLevel = (req.level || 1) + rank * 2;
    if (this.level < reqLevel) return { ok: false, reason: `Requer nível ${reqLevel}` };
    for (const a of ATTRS) if (req[a.id] && A[a.id] < req[a.id] + rank * 2) return { ok: false, reason: `Requer ${a.name} ${req[a.id] + rank * 2}` };
    if (sk.prereq && !this.skills[sk.prereq]) return { ok: false, reason: `Requer ${SKILLS[sk.prereq].name}` };
    if (sk.spec && !this.spec[sk.spec]) { let nm = sk.spec; for (const T of Object.values(SPECS)) { const n = T.nodes.find((x) => x.id === sk.spec); if (n) nm = `${T.name}: ${n.name}`; } return { ok: false, reason: `Requer especialização ${nm}` }; }
    return { ok: true };
  }
  learn(id) {
    const c = this.canLearn(id);
    if (!c.ok) { this.game.ui.toast(c.reason); return false; }
    this.skillPoints--; this.skills[id] = (this.skills[id] || 0) + 1;
    if (SKILLS[id].kind === 'active' && !this.skillBar.includes(id)) { const i = this.skillBar.indexOf(null); if (i >= 0) this.skillBar[i] = id; }
    this.recompute();
    this.game.audio.play('learn');
    this.game.ui.toast(`${SKILLS[id].name} — nível ${this.skills[id]}`, 'gold');
    this.game.save.save();
    return true;
  }
  setSlot(i, id) {
    const j = this.skillBar.indexOf(id);
    if (j >= 0) this.skillBar[j] = this.skillBar[i];
    this.skillBar[i] = id;
    this.game.events.emit('statsChanged');
  }
}
