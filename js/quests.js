// quests.js — sistema de missões (derrotar, coletar, encontrar, explorar, conversar),
// descoberta de locais/segredos e alvos para o mapa.
import { QUESTS, LOCATIONS, ITEMS, ISLANDS, SPAWNS, LORE, STORY_SCENES, regionIsland } from './data.js';

export class QuestSystem {
  constructor(game) {
    this.game = game;
    this.state = {}; // id -> { st: 'active'|'complete', prog: [] }
    this.tracked = null;
    const ev = game.events;
    // 4.0: abates e conversas são contados pela autoridade (servidor online / eco local offline) em sk/tk
    ev.on('enemyKilled', (type) => this.progress((o) => o.type === 'kill' && o.enemy === type, (q, i) => (q.prog[i] = q.sk ? q.sk[i] || 0 : q.prog[i] + 1)));
    ev.on('itemCollected', () => this.refreshCollect());
    ev.on('inventoryChanged', () => this.refreshCollect());
    ev.on('objectFound', (id) => this.progress((o) => o.type === 'find' && o.item === id, (q, i) => (q.prog[i] = 1)));
    ev.on('talkedTo', (npc) => this.onTalk(npc));
    ev.on('crafted', ({ recipe }) => this.progress((o) => o.type === 'craft' && o.recipe === recipe, (q, i) => q.prog[i]++));
    ev.on('x3Changed', () => this.refreshLore());
    ev.on('locationDiscovered', (loc) => this.progress((o) => o.type === 'explore' && o.locations.includes(loc), (q, i, o) => (q.prog[i] = o.locations.filter((l) => this.game.state.discovered.includes(l)).length)));
  }
  load(d) {
    this.state = d.state || {}; this.tracked = d.tracked || null;
    for (const [id, s] of Object.entries(this.state)) {
      if (s?.st !== 'active' || !QUESTS[id]) continue;
      s.prog ||= [];
      QUESTS[id].objectives.forEach((o, i) => { if (o.type === 'kill' && s.sk) s.prog[i] = s.sk[i] || 0; if (o.type === 'talk' && s.tk) s.prog[i] = s.tk[i] ? 1 : 0; });
    }
  }
  async onTalk(npc) {
    const has = Object.entries(this.state).some(([id, s]) => s.st === 'active' && QUESTS[id].objectives.some((o, i) => o.type === 'talk' && o.npc === npc && !(s.prog[i] >= 1)));
    if (!has) return;
    const r = await this.game.eco.run('talk', { npc }, { key: 'talk:' + npc, quiet: true });
    if (r.ok) this.progress((o) => o.type === 'talk' && o.npc === npc, (q, i) => (q.prog[i] = 1));
  }
  // 4.0: escolhas de diálogo (gravadas pela autoridade em x3.story)
  choiceOf(id) { return this.game.x3?.story?.choices?.[id] || null; }
  needsChoice(id, npc) { const q = QUESTS[id]; return !!(q?.choice && this.isActive(id) && !this.choiceOf(id) && q.choice.npc === npc); }
  async choose(id, opt) {
    const r = await this.game.eco.run('choice', { id, opt }, { key: 'choice:' + id });
    if (r.ok) { this.changed(); this.game.events.emit('storyChoice', { id, opt }); }
    return r.ok;
  }
  serialize() { return { state: this.state, tracked: this.tracked }; }

  need(o) { return o.type === 'kill' || o.type === 'collect' || o.type === 'craft' ? o.count : o.type === 'explore' ? o.locations.length : o.type === 'lore' ? (o.ids?.length || o.count || 1) : 1; }
  loreCount(o) { const L = this.game.x3?.lore || []; return o.ids ? o.ids.filter((x) => L.includes(x)).length : L.filter((x) => !o.island || LORE[x]?.island === o.island).length; }
  refreshLore() { this.progress((o) => o.type === 'lore', (q, i, o) => (q.prog[i] = this.loreCount(o))); }
  isActive(id) { return this.state[id]?.st === 'active'; }
  isComplete(id) { return this.state[id]?.st === 'complete'; }
  isAvailable(id) {
    if (this.state[id]) return false;
    if (QUESTS[id].minLevel && this.game.progression.level < QUESTS[id].minLevel) return false;
    return (QUESTS[id].requires || []).every((r) => this.isComplete(r));
  }
  ready(id) {
    const s = this.state[id]; if (!s || s.st !== 'active') return false;
    if (QUESTS[id].choice && !this.choiceOf(id)) return false;
    return QUESTS[id].objectives.every((o, i) => s.prog[i] >= this.need(o));
  }
  // 4.0: aceitar passa pela operação 'qaccept' (o servidor confere nível e requisitos)
  async accept(id) {
    const q = QUESTS[id];
    if (this.state[id]) return false;
    const r = await this.game.eco.run('qaccept', { id }, { key: 'qaccept:' + id });
    if (!r.ok || !this.state[id]) return false;
    this.tracked = id;
    // objetivos já cumpridos (ex.: locais já explorados, itens já no inventário)
    q.objectives.forEach((o, i) => {
      if (o.type === 'explore') this.state[id].prog[i] = o.locations.filter((l) => this.game.state.discovered.includes(l)).length;
      if (o.type === 'find' && this.game.inventory.has(o.item)) this.state[id].prog[i] = 1;
      if (o.type === 'lore') this.state[id].prog[i] = Math.min(this.need(o), this.loreCount(o));
    });
    this.refreshCollect();
    this.game.audio.play('quest');
    this.game.ui.toast(`Nova missão: ${q.name}`, 'gold');
    if (q.scene && q.sceneAt === 'accept') this.game.ui.playScene?.(q.scene, STORY_SCENES[q.scene]);
    this.changed();
    return true;
  }
  // Entrega: recompensas decididas pela operação 'quest' (servidor quando online)
  async turnIn(id) {
    if (!this.ready(id)) return false;
    const r = await this.game.eco.run('quest', { id }, { key: 'quest:' + id });
    if (!r.ok) return false;
    { const q = QUESTS[id]; if (q.scene && q.sceneAt !== 'accept') setTimeout(() => this.game.ui.playScene?.(q.scene, STORY_SCENES[q.scene]), 600); }
    if (this.tracked === id || !this.state[this.tracked]) this.tracked = Object.keys(this.state).find((k) => this.state[k].st === 'active') || null;
    this.changed();
    return true;
  }
  progress(match, apply) {
    let any = false;
    for (const [id, s] of Object.entries(this.state)) {
      if (s.st !== 'active') continue;
      const q = QUESTS[id];
      q.objectives.forEach((o, i) => {
        if (!match(o)) return;
        const wasReady = this.ready(id);
        apply(s, i, o);
        s.prog[i] = Math.min(s.prog[i], this.need(o));
        any = true;
        if (!wasReady && this.ready(id)) { this.game.ui.toast(`Objetivos concluídos: ${q.name} — volte para entregar`, 'gold'); this.game.audio.play('quest'); }
      });
    }
    if (any) this.changed();
  }
  refreshCollect() {
    let changed = false;
    for (const [id, s] of Object.entries(this.state)) {
      if (s.st !== 'active') continue;
      QUESTS[id].objectives.forEach((o, i) => {
        if (o.type !== 'collect') return;
        const v = Math.min(o.count, this.game.inventory.count(o.item));
        if (v !== s.prog[i]) {
          const wasReady = this.ready(id);
          s.prog[i] = v; changed = true;
          if (!wasReady && this.ready(id)) this.game.ui.toast(`Objetivos concluídos: ${QUESTS[id].name}`, 'gold');
        }
      });
    }
    if (changed) this.changed();
  }
  changed() { this.game.events.emit('questsChanged'); }

  // Descoberta de locais (exploração e segredos): o pedido vai para a operação 'discover'
  update(ppos) {
    const st = this.game.state, w = this.game.world;
    if (!w || w.isDungeon) return;
    const isl = w.id;
    this._askT = (this._askT || 0) - 1;
    for (const [id, L] of Object.entries(LOCATIONS)) {
      if (L.island !== isl || st.discovered.includes(id)) continue;
      if (Math.hypot(ppos.x - L.x, ppos.z - L.z) < L.r) {
        if ((this._asked ||= {})[id] && performance.now() - this._asked[id] < 5000) continue;
        this._asked[id] = performance.now();
        this.game.eco.run('discover', { loc: id }, { key: 'disc:' + id, quiet: true });
      }
    }
  }
  islandProgress(isl) {
    const ids = Object.keys(LOCATIONS).filter((k) => LOCATIONS[k].island === isl);
    return { found: ids.filter((k) => this.game.state.discovered.includes(k)).length, total: ids.length };
  }
  objectiveText(id, i) {
    const o = QUESTS[id].objectives[i], s = this.state[id];
    const n = this.need(o);
    return n > 1 ? `${o.label} (${s.prog[i]}/${n})` : o.label + (s.prog[i] >= 1 ? ' ✓' : '');
  }
  // Pontos de interesse para mapa/minimapa
  targets() {
    const out = [];
    const w = this.game.world; if (!w || w.isDungeon) return out;
    const isl = w.id;
    const spawns = { slime: [40, 42], wolf: [-95, -2], skeleton: [95, 82], golem: [-40, -92] };
    for (const [id, s] of Object.entries(this.state)) {
      if (s.st !== 'active') continue;
      const q = QUESTS[id];
      if (this.ready(id)) { const npc = this.game.npcs.get(q.turnIn || q.giver); if (npc) out.push({ x: npc.pos.x, z: npc.pos.z, label: 'Entregar' }); continue; }
      q.objectives.forEach((o, i) => {
        if (s.prog[i] >= this.need(o)) return;
        if ((o.island || q.island || 'alvorecer') !== isl) return;
        if (o.at) { out.push({ x: o.at[0], z: o.at[1], label: o.label }); return; }
        if (o.type === 'kill' && spawns[o.enemy]) out.push({ x: spawns[o.enemy][0], z: spawns[o.enemy][1], label: o.label });
        if (o.type === 'find') out.push({ x: 95, z: 80, label: o.label });
        if (o.type === 'talk') { const npc = this.game.npcs.get(o.npc); if (npc) out.push({ x: npc.pos.x, z: npc.pos.z, label: o.label }); }
        if (o.type === 'explore') for (const l of o.locations) if (!this.game.state.discovered.includes(l) && LOCATIONS[l].island === isl) out.push({ x: LOCATIONS[l].x, z: LOCATIONS[l].z, label: LOCATIONS[l].name });
        if (o.type === 'collect' && (q.island || 'alvorecer') === 'alvorecer') out.push(o.item === 'erva_lunar' ? { x: 80, z: -5, label: ITEMS[o.item].name } : { x: -90, z: 10, label: ITEMS[o.item].name });
        if (o.type === 'lore') for (const [lid, L] of Object.entries(LORE)) if (L.island === isl && !(this.game.x3?.lore || []).includes(lid) && (!o.ids || o.ids.includes(lid)) && (o.ids || o.island === isl)) out.push({ x: L.x, z: L.z, label: L.title });
      });
    }
    return out;
  }
}
