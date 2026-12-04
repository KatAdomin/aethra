// professions.js — profissões de coleta (mineração, madeira, ervas, pesca) e de produção
// (ferraria, alquimia, carpintaria, culinária). Níveis 1–30, XP própria, receitas por estação.
// Tudo isto é progresso do PERSONAGEM (salvo no navegador ou na conta online). O que envolve
// outros jogadores (troca, mercado) é validado pelo servidor — veja server/server.js.
import { PROFESSIONS, NODES, RECIPES, STATIONS, PROF_MAX, profXpToNext, ITEMS } from './data.js';

export class Professions {
  constructor(game) { this.game = game; this.data = {}; this.fishing = null; this.load({}); }
  load(d = {}) {
    this.data = {};
    for (const k of Object.keys(PROFESSIONS)) {
      const v = d[k] || {};
      this.data[k] = { lvl: Math.max(1, Math.min(PROF_MAX, Math.floor(v.lvl) || 1)), xp: Math.max(0, Math.floor(v.xp) || 0) };
    }
  }
  serialize() { return JSON.parse(JSON.stringify(this.data)); }
  level(p) { return this.data[p]?.lvl || 1; }
  addXp(p, n) {
    const d = this.data[p]; if (!d || d.lvl >= PROF_MAX) return;
    d.xp += Math.round(n);
    while (d.lvl < PROF_MAX && d.xp >= profXpToNext(d.lvl)) {
      d.xp -= profXpToNext(d.lvl); d.lvl++;
      this.game.ui.toast(`${PROFESSIONS[p].name} subiu para o nível ${d.lvl}!`, 'gold');
      this.game.audio.play('learn');
      this.game.events.emit('profLevel', { prof: p, lvl: d.lvl });
    }
    if (d.lvl >= PROF_MAX) d.xp = 0;
    this.game.events.emit('profChanged');
  }
  nodeLabel(type) {
    const n = NODES[type]; if (!n) return 'Coletar';
    const ok = this.level(n.prof) >= n.lvl;
    const verb = n.fish ? 'Pescar' : n.prof === 'mineracao' ? 'Minerar' : n.prof === 'lenhador' ? 'Cortar' : 'Colher';
    return ok ? `${verb}: ${n.name}` : `${n.name} (requer ${PROFESSIONS[n.prof].name} ${n.lvl})`;
  }
  // Coleta: o resultado (quantidade, XP) é decidido pela operação 'gather' (servidor quando online).
  // Devolve uma Promise<boolean>: true quando o nó deve ser consumido.
  async gather(type, node) {
    const g = this.game, n = NODES[type]; if (!n) return true;
    if (this.level(n.prof) < n.lvl) { g.ui.toast(`Requer ${PROFESSIONS[n.prof].name} nível ${n.lvl}.`, 'red'); return false; }
    if (n.fish) { this.startFishing(node); return false; }
    const r = await g.eco.run('gather', { node: type }, { key: 'gather' });
    return !!r.ok;
  }
  // ---------------- PESCA (minijogo de tempo) ----------------
  startFishing(node) {
    const g = this.game;
    if (this.fishing) return;
    const lvl = this.level('pesca');
    this.fishing = { node, t: 0, wait: 1.2 + Math.random() * 2.2, phase: 'wait', pos: 0, dir: 1, speed: 1.1 + Math.random() * 0.5,
      zone: [0.5 - (0.1 + Math.min(0.12, lvl * 0.006)), 0.5 + (0.1 + Math.min(0.12, lvl * 0.006))], tries: 0 };
    const c = 0.25 + Math.random() * 0.5, half = (this.fishing.zone[1] - this.fishing.zone[0]) / 2;
    this.fishing.zone = [c - half, c + half];
    g.player.playGather();
    g.ui.fishingUI(this.fishing);
    g.audio.play('throw');
  }
  cancelFishing(msg) { if (!this.fishing) return; this.fishing = null; this.game.ui.fishingUI(null); if (msg) this.game.ui.toast(msg); }
  pull() {
    const f = this.fishing, g = this.game; if (!f) return;
    if (f.phase === 'wait') { this.cancelFishing('Puxou cedo demais — o peixe fugiu.'); return; }
    const ok = f.pos >= f.zone[0] && f.pos <= f.zone[1];
    if (!ok) { f.tries++; g.audio.play('block'); if (f.tries >= 2) this.cancelFishing('A linha arrebentou. Tente de novo.'); else g.ui.toast('Quase! Mais uma chance.'); return; }
    const node = f.node;
    this.fishing = null; g.ui.fishingUI(null);
    g.eco.run('fish', {}, { key: 'fish' }).then((r) => {
      if (!r.ok) return;
      g.effects.burst(node.pos.clone(), 0x9fe8ff, 16, 3);
      node.active = false; node.timer = 20; node.mesh.visible = false;
    });
  }
  update(dt) {
    const f = this.fishing; if (!f) return;
    const g = this.game, p = g.player;
    if (p.dead || Math.hypot(p.pos.x - f.node.pos.x, p.pos.z - f.node.pos.z) > 7 || p.action) { this.cancelFishing('Pescaria interrompida.'); return; }
    f.t += dt;
    if (f.phase === 'wait' && f.t >= f.wait) { f.phase = 'bite'; f.t = 0; g.audio.play('slime'); }
    if (f.phase === 'bite') {
      f.pos += f.dir * f.speed * dt;
      if (f.pos > 1) { f.pos = 1; f.dir = -1; } if (f.pos < 0) { f.pos = 0; f.dir = 1; }
      if (f.t > 6) { this.cancelFishing('O peixe se soltou.'); return; }
    }
    if (g.input.consume('interact') || g.input.consume('attack')) this.pull();
    g.ui.fishingUI(f);
  }
  // ---------------- PRODUÇÃO ----------------
  recipesFor(station) {
    const prof = STATIONS[station]?.prof;
    return Object.entries(RECIPES).filter(([, r]) => r.prof === prof).sort((a, b) => a[1].lvl - b[1].lvl);
  }
  canCraft(id) {
    const r = RECIPES[id]; if (!r) return { ok: false, why: 'Receita desconhecida' };
    if (this.level(r.prof) < r.lvl) return { ok: false, why: `Requer ${PROFESSIONS[r.prof].name} ${r.lvl}` };
    for (const [it, n] of r.in) if (this.game.inventory.count(it) < n) return { ok: false, why: `Falta ${ITEMS[it].name}` };
    if (!ITEMS[r.out[0]].stack && this.game.inventory.freeSlots() < 1) return { ok: false, why: 'Inventário cheio' };
    return { ok: true };
  }
  // Produção: materiais, qualidade e XP decididos pela operação 'craft'
  async craft(id, station) {
    const g = this.game, r = RECIPES[id];
    if (!r || STATIONS[station]?.prof !== r.prof) return false;
    const c = this.canCraft(id); if (!c.ok) { g.ui.toast(c.why, 'red'); return false; }
    const res = await g.eco.run('craft', { recipe: id, station }, { key: 'craft' });
    if (!res.ok) return false;
    g.audio.play(r.prof === 'ferraria' ? 'block' : r.prof === 'alquimia' || r.prof === 'encantamento' ? 'potion' : 'gather');
    return true;
  }
  // Encantamento de um equipamento (operação 'enchant')
  async enchant(uid, ench, tier, station) {
    const res = await this.game.eco.run('enchant', { uid, ench, tier, station }, { key: 'enchant' });
    if (res.ok) this.game.audio.play('learn');
    return !!res.ok;
  }
}
