// inventory.js — inventário com empilhamento, equipamentos (arma, capacete, armadura, anel),
// consumíveis, organização, loja (compra/venda) e forja (evolução +1 a +5).
import { ITEMS, RARITY, RARITY_ORDER, SHOP, SHOPS, ATTRS, EQUIP_TYPES, regionIsland } from './data.js';
import { uid, pick, randInt } from './utils.js';
import { itemStat as rItemStat, itemAttrs as rItemAttrs, gearInfo } from './rules.js';

export const SLOTS = 30;
export const EQUIP_SLOTS = [['weapon', 'Arma'], ['helmet', 'Capacete'], ['armor', 'Armadura'], ['ring', 'Anel'], ['amulet', 'Amuleto'], ['relic', 'Relíquia'], ['gloves', 'Luvas'], ['legs', 'Perneiras'], ['boots', 'Botas']];
const TYPE_ORDER = { weapon: 0, helmet: 1, armor: 2, ring: 3, amulet: 3.3, relic: 3.6, gloves: 2.2, legs: 2.4, boots: 2.6, consumable: 4, material: 5, quest: 6 };
// Categorias do inventário (filtros da interface)
export const INV_CATEGORIES = [['all', 'Tudo'], ['equip', 'Equipamentos'], ['consumable', 'Consumíveis'], ['material', 'Materiais'], ['quest', 'Missão']];
export const itemCategory = (t) => (EQUIP_TYPES.includes(t.type) ? 'equip' : t.type);
const MAX_UP = 5;

export class Inventory {
  constructor(game) {
    this.game = game;
    this.items = new Array(SLOTS).fill(null);
    this.equipment = { weapon: null, helmet: null, armor: null, ring: null, amulet: null, relic: null, gloves: null, legs: null, boots: null };
    this.gold = 0;
  }
  load(d) {
    this.items = new Array(SLOTS).fill(null);
    (d.items || []).forEach((it, i) => { if (it && ITEMS[it.id] && i < SLOTS) this.items[i] = it; });
    this.equipment = { weapon: null, helmet: null, armor: null, ring: null, amulet: null, relic: null, gloves: null, legs: null, boots: null, ...(d.equipment || {}) };
    for (const k of Object.keys(this.equipment)) if (this.equipment[k] && !ITEMS[this.equipment[k].id]) this.equipment[k] = null;
    this.gold = d.gold ?? 0;
  }
  serialize() { return { items: this.items, equipment: this.equipment, gold: this.gold }; }

  make(id, qty = 1) { const t = ITEMS[id]; return { uid: uid(), id, qty, up: 0, rarity: t.rarity, bonus: {} }; }
  tpl(inst) { return ITEMS[inst.id]; }
  rarity(inst) { return inst.rarity || ITEMS[inst.id].rarity; }
  displayName(inst) { return ITEMS[inst.id].name + (inst.up ? ` +${inst.up}` : ''); }
  uidIndex(uid) { return this.items.findIndex((x) => x && x.uid === uid); }
  isEquip(inst) { return EQUIP_TYPES.includes(ITEMS[inst.id].type); }
  // 4.0: peças de assinatura mostram os valores no nível atual do jogador
  plvl() { return this.game?.progression?.level || 1; }
  itemStat(inst, key) { return rItemStat(inst, key, this.plvl()); }
  itemAttrs(inst) { return rItemAttrs(inst, this.plvl()); }
  weaponType() { const w = this.equipment.weapon; return w ? ITEMS[w.id].wtype : 'none'; }
  gearStats() { const G = gearInfo(this, this.plvl()); return { attrs: G.attrs, def: G.def, sets: G.sets, traits: G.traits }; }
  count(id) { let n = 0; for (const it of this.items) if (it && it.id === id) n += it.qty; return n; }
  has(id) { return this.count(id) > 0 || Object.values(this.equipment).some((e) => e && e.id === id); }
  freeSlots() { return this.items.filter((x) => !x).length; }

  add(id, qty = 1, silent = false) {
    const t = ITEMS[id]; if (!t) return false;
    let left = qty;
    if (t.stack) {
      for (const it of this.items) {
        if (!left) break;
        if (it && it.id === id && it.qty < t.stack) { const k = Math.min(left, t.stack - it.qty); it.qty += k; left -= k; }
      }
    }
    while (left > 0) {
      const i = this.items.indexOf(null);
      if (i < 0) { this.game.ui.toast('Inventário cheio!', 'red'); break; }
      const k = t.stack ? Math.min(left, t.stack) : 1;
      this.items[i] = this.make(id, k); left -= k;
    }
    const got = qty - left;
    if (got > 0) {
      if (!silent) this.game.ui.lootToast(t.name + (got > 1 ? ` ×${got}` : ''), RARITY[t.rarity].color);
      this.game.events.emit('itemCollected', { id, qty: got });
      this.changed();
    }
    return got > 0;
  }
  addInstance(inst) {
    const i = this.items.indexOf(null);
    if (i < 0) { this.game.ui.toast('Inventário cheio!', 'red'); return false; }
    this.items[i] = inst;
    this.game.ui.lootToast(this.displayName(inst), RARITY[this.rarity(inst)].color);
    this.changed(); return true;
  }
  remove(id, qty = 1) {
    for (let i = this.items.length - 1; i >= 0 && qty > 0; i--) {
      const it = this.items[i];
      if (it && it.id === id) { const k = Math.min(qty, it.qty); it.qty -= k; qty -= k; if (it.qty <= 0) this.items[i] = null; }
    }
    this.changed();
  }
  addGold(n, silent = false) {
    if (!n) return;
    this.gold += n;
    if (!silent) this.game.ui.lootToast(`${n} ouro`, '#ffd36b');
    this.game.audio.play('coin');
    this.changed();
  }
  changed() { this.game.events.emit('inventoryChanged'); }

  equip(i) {
    const it = this.items[i]; if (!it || !this.isEquip(it)) return;
    const t = ITEMS[it.id];
    if (t.lvl && this.game.progression.level < t.lvl) { this.game.ui.toast(`Requer nível ${t.lvl}`); return; }
    const slot = t.type;
    this.items[i] = this.equipment[slot];
    this.equipment[slot] = it;
    this.afterEquip();
    this.game.audio.play('equip');
  }
  unequip(slot) {
    const it = this.equipment[slot]; if (!it) return;
    const i = this.items.indexOf(null);
    if (i < 0) { this.game.ui.toast('Inventário cheio!', 'red'); return; }
    this.items[i] = it; this.equipment[slot] = null;
    this.afterEquip();
    this.game.audio.play('equip');
  }
  afterEquip() {
    this.game.player.refreshEquipment(this.equipment);
    this.game.events.emit('equipmentChanged');
    this.changed();
  }
  // Consumíveis, selas de montaria e tomos: confirmados pela operação 'use' (servidor quando online)
  use(i) {
    const it = this.items[i]; if (!it) return;
    const t = ITEMS[it.id];
    if (t.type !== 'consumable' && t.type !== 'mount') { if (this.isEquip(it)) this.equip(i); return; }
    const p = this.game.player, st = this.game.progression.stats;
    if (p.dead) return;
    if (t.heal && !t.energy && p.hp >= st.maxHp) { this.game.ui.toast('Vida já está cheia'); return; }
    if (t.energy && !t.heal && p.energy >= st.maxEnergy) { this.game.ui.toast('Energia já está cheia'); return; }
    return this.game.eco.run('use', { uid: it.uid }, { key: 'use:' + it.uid });
  }
  quickPotion(kind) {
    const ids = kind === 'vida' ? ['pocao_vida', 'pocao_vida_g', 'pocao_vida_s'] : ['pocao_energia', 'pocao_energia_g'];
    const p = this.game.player, st = this.game.progression.stats;
    let id = ids.find((x) => this.count(x) > 0);
    if (kind === 'vida' && this.count('pocao_vida_g') > 0 && st.maxHp - p.hp > 120) id = 'pocao_vida_g';
    if (kind === 'vida' && this.count('pocao_vida_s') > 0 && (st.maxHp - p.hp > 300 || !id)) id = 'pocao_vida_s';
    if (kind === 'energia' && this.count('pocao_energia_g') > 0 && (st.maxEnergy - p.energy > 100 || !id)) id = 'pocao_energia_g';
    if (!id) { this.game.ui.toast(kind === 'vida' ? 'Sem poções de vida' : 'Sem poções de energia'); return; }
    this.use(this.items.findIndex((x) => x && x.id === id));
  }
  discard(i) { if (!this.items[i]) return; if (ITEMS[this.items[i].id].type === 'quest') { this.game.ui.toast('Itens de missão não podem ser descartados'); return; } this.items[i] = null; this.changed(); }
  move(from, to) { const t = this.items[to]; this.items[to] = this.items[from]; this.items[from] = t; this.changed(); }
  sort() {
    // junta pilhas e ordena por tipo, raridade e nome
    const merged = [];
    for (const it of this.items.filter(Boolean)) {
      const t = ITEMS[it.id];
      const ex = t.stack && merged.find((m) => m.id === it.id && m.qty < t.stack);
      if (ex) { const k = Math.min(it.qty, t.stack - ex.qty); ex.qty += k; it.qty -= k; if (it.qty > 0) merged.push(it); } else merged.push(it);
    }
    merged.sort((a, b) => (TYPE_ORDER[ITEMS[a.id].type] - TYPE_ORDER[ITEMS[b.id].type]) || (RARITY_ORDER.indexOf(this.rarity(b)) - RARITY_ORDER.indexOf(this.rarity(a))) || ITEMS[a.id].name.localeCompare(ITEMS[b.id].name));
    this.items = new Array(SLOTS).fill(null); merged.forEach((m, i) => (this.items[i] = m));
    this.changed(); this.game.audio.play('click');
  }
  // ---------------- LOJA ----------------
  sellPrice(inst) { return Math.max(1, Math.floor(ITEMS[inst.id].price * 0.4 * RARITY[this.rarity(inst)].mult * (1 + 0.3 * (inst.up || 0)))); }
  sell(i, n = 1) {
    const it = this.items[i]; if (!it) return;
    const t = ITEMS[it.id]; if (t.type === 'quest' || t.noSell) { this.game.ui.toast('Este item não pode ser vendido'); return; }
    return this.game.eco.run('sell', { uid: it.uid, n }, { key: 'sell:' + it.uid });
  }
  buy(id, n = 1) {
    const t = ITEMS[id];
    if (this.gold < t.price * n) { this.game.ui.toast('Ouro insuficiente', 'red'); return; }
    return this.game.eco.run('buy', { id, n }, { key: 'buy:' + id });
  }
  shopList() { const w = this.game.world; return (w && SHOPS[regionIsland(w.id)]) || SHOP; }
  // ---------------- FORJA ----------------
  upgradeCost(inst) {
    const up = inst.up || 0, lvl = ITEMS[inst.id].lvl || 1;
    return { gold: Math.round(40 * (up + 1) * (1 + lvl * 0.3)), mats: [['minerio', 2 + up * 2], ...(up >= 2 ? [['cristal', up - 1]] : []), ...(up >= 4 ? [['nucleo_pedra', 1]] : [])] };
  }
  canUpgrade(inst) {
    if ((inst.up || 0) >= MAX_UP) return { ok: false, reason: 'Evolução máxima (+5)' };
    const c = this.upgradeCost(inst);
    if (this.gold < c.gold) return { ok: false, reason: 'Ouro insuficiente' };
    for (const [id, n] of c.mats) if (this.count(id) < n) return { ok: false, reason: `Falta ${ITEMS[id].name} (${this.count(id)}/${n})` };
    return { ok: true };
  }
  async upgrade(inst) {
    const c = this.canUpgrade(inst);
    if (!c.ok) { this.game.ui.toast(c.reason, 'red'); return false; }
    const r = await this.game.eco.run('upgrade', { uid: inst.uid }, { key: 'up:' + inst.uid });
    return r.ok;
  }
  // Equipamento aleatório com raridade e bônus
  addRandomEquipment(level) {
    const pool = Object.entries(ITEMS).filter(([, t]) => EQUIP_TYPES.includes(t.type) && t.type !== 'relic' && t.rarity !== 'lendario' && (t.lvl || 1) <= level + 1 && (t.lvl || 1) >= level - 12);
    const [id, t] = pick(pool);
    const r = Math.random();
    let rar = r < 0.004 && level >= 20 ? 'lendario' : r < 0.03 ? 'epico' : r < 0.18 ? 'raro' : r < 0.5 ? 'incomum' : 'comum';
    if (RARITY_ORDER.indexOf(rar) < RARITY_ORDER.indexOf(t.rarity)) rar = t.rarity;
    const inst = this.make(id, 1); inst.rarity = rar;
    const nb = RARITY_ORDER.indexOf(rar) - RARITY_ORDER.indexOf(t.rarity);
    for (let k = 0; k < nb; k++) { const a = pick(ATTRS).id; inst.bonus[a] = (inst.bonus[a] || 0) + randInt(1, 1 + Math.floor(level / 3)); }
    this.addInstance(inst);
  }
}
