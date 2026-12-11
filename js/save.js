// save.js — salvamento no navegador (localStorage) com 3 espaços de personagem,
// salvamento automático, configurações globais e exportação/importação de código de save.

import { ensureX3, remapOldAppearance } from './eco.js';
import { ISLANDS } from './data.js';
import { oldSeaIsland } from './content/archipelago.js';

const KEY = 'aethra_save_v1';
const VERSION = 3;

export const DEFAULT_SETTINGS = {
  quality: 'auto', resScale: 1, autoRes: true, shadows: true, density: 1, fps: false,
  sensitivity: 1, invertY: false, autoCam: true, autoRun: false, pointerLock: true,
  sfx: 0.8, music: 0.4, damageNumbers: true, joyFixed: false, fpsCap: 0,
  // 3.0: desempenho, áudio, acessibilidade e controles por toque
  renderDist: 1, effects: 1, ambient: 0.6, ui: 0.8, uiScale: 1, reducedShake: false, reducedFx: false,
  hideMinimap: false, hideChat: false, hideNames: false, hideDamage: false, hideNotify: false,
  touchSize: 1, touchOpacity: 0.85, highContrast: false, textSize: 1,
  heroTest: true, // 4.7: modelo de teste (.glb) no lugar do boneco gerado por código
};

export class SaveSystem {
  constructor(game) {
    this.game = game;
    this.available = true;
    this.data = { version: VERSION, slots: [null, null, null], settings: { ...DEFAULT_SETTINGS }, lastSlot: 0 };
    this.slot = -1;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && Array.isArray(d.slots)) {
          // Migração de versões antigas: cópia de segurança do save antes de alterar qualquer coisa
          // (aethra_save_v1_backup = antes da 2.0; aethra_save_v1_backup_v2 = antes da 3.0).
          const v = d.version || 1;
          if (v < 2 && !localStorage.getItem(KEY + '_backup')) localStorage.setItem(KEY + '_backup', raw);
          if (v < 3 && !localStorage.getItem(KEY + '_backup_v2')) localStorage.setItem(KEY + '_backup_v2', raw);
          this.data = migrate({ ...this.data, ...d, settings: { ...DEFAULT_SETTINGS, ...(d.settings || {}) } });
          if (d.sandbox) this.data.slots[4] = d.sandbox;
          delete this.data.sandbox;
        }
      }
      localStorage.setItem(KEY + '_test', '1'); localStorage.removeItem(KEY + '_test');
    } catch (e) { this.available = false; console.warn('localStorage indisponível — o progresso ficará apenas na memória desta sessão.', e); }
  }
  get settings() { return this.data.settings; }
  persist() {
    if (!this.available) return false;
    // o personagem online (índice 3) nunca vai para o localStorage: ele mora no servidor
    // o personagem do Modo Sandbox (índice 4) fica guardado à parte, em 'sandbox'
    try { localStorage.setItem(KEY, JSON.stringify({ ...this.data, slots: this.data.slots.slice(0, 3), sandbox: this.data.slots[4] || null })); return true; }
    catch (e) { this.available = false; this.game.ui?.toast('Não foi possível salvar no navegador', 'red'); return false; }
  }
  saveSettings() { this.persist(); }
  // Monta o estado atual do personagem no espaço ativo
  save(quiet = false) {
    const g = this.game;
    if (this.slot < 0 || !g.running) return;
    const p = g.player;
    const prev = this.data.slots[this.slot] || {};
    this.data.slots[this.slot] = {
      name: prev.name, appearance: prev.appearance, created: prev.created, startWeapon: prev.startWeapon, online: prev.online,
      playtime: (prev.playtime || 0) + (g.time - (this._lastSaveTime ?? g.time)),
      savedAt: Date.now(),
      prog: g.progression.serialize(),
      inv: g.inventory.serialize(),
      quests: g.quests.serialize(),
      prof: g.prof ? g.prof.serialize() : prev.prof,
      state: g.state,
      ...this.positionFor(g, p),
      hp: Math.round(p.hp), energy: Math.round(p.energy),
      skillBar: g.progression.skillBar,
      x3: g.x3,
    };
    this._lastSaveTime = g.time;
    if (this.slot === 3) { if (!quiet) g.net?.requestSave(); if (!quiet) g.ui?.saveIndicator(); return; }
    if (this.slot < 3) this.data.lastSlot = this.slot;
    if (this.persist()) g.ui?.saveIndicator();
  }
  // Dentro de masmorras, salva a posição de saída (a masmorra recomeça ao voltar).
  positionFor(g, p) {
    const dg = g.world?.isDungeon ? g.world.dungeon : null;
    if (dg) return { region: dg.island, pos: { ...dg.exitTo, y: 0, f: 0 } };
    // 4.14: "aboard" = navegando (volta a bordo ao entrar). sv 2 = coordenadas do mar contínuo (arquipélago).
    const region = g.world?.id || 'alvorecer', aboard = !!g.aboard && !p.dead;
    const pos = p.dead ? null : { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), f: +p.facing.toFixed(2) };
    if (pos && region === 'mar') pos.sv = 2;
    return { region, pos, aboard };
  }
  createSlot(i, name, appearance, startWeapon) {
    this.data.slots[i] = { name, appearance, startWeapon, created: Date.now(), playtime: 0, fresh: true };
    this.persist();
  }
  deleteSlot(i) { this.data.slots[i] = null; this.persist(); }
  exportCode() { return btoa(unescape(encodeURIComponent(JSON.stringify(this.data)))); }
  importCode(code) {
    const d = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!d || !Array.isArray(d.slots)) throw new Error('Código inválido');
    this.data = migrate({ ...this.data, ...d, settings: { ...DEFAULT_SETTINGS, ...(d.settings || {}) } });
    this.persist();
  }
}

// Atualiza saves de versões anteriores sem perder nada.
export function migrate(d) {
  d.slots = (d.slots || []).slice(0, 3); while (d.slots.length < 3) d.slots.push(null);
  for (const s of d.slots) {
    if (!s) continue;
    if (!s.region) s.region = 'alvorecer';
    if (!s.prof) s.prof = {};
    s.state ||= {}; s.state.visited ||= ['alvorecer']; s.state.mapRewards ||= [];
    if (s.inv && s.inv.equipment) { s.inv.equipment.amulet ??= null; s.inv.equipment.relic ??= null; s.inv.equipment.gloves ??= null; s.inv.equipment.legs ??= null; s.inv.equipment.boots ??= null; }
    // 3.0: conquistas, coleções, especializações… (bestiário/coleção partem do que o save já tem)
    if (s.prog) { const had = !!s.x3; ensureX3(s); if (!had && !s.x3.look) s.x3.look = { face: 0, hat: 0, cape: 0, mask: 0, accessory: 0, fx: 0, ...remapOldAppearance(s.appearance || {}) }; }
    // 4.14: o Mar Aberto antigo (antes do mar contínuo) tinha outro mapa: quem saiu do jogo navegando volta ao porto
    // da ilha que estava mais perto naquele mapa (nada se perde: só a posição no mar é trocada pelo porto).
    if (s.region === 'mar' && !(s.pos && s.pos.sv >= 2)) { s.region = oldSeaIsland(s.pos, (id) => s.state.visited.includes(id) && (ISLANDS[id]?.minLevel || 1) <= (s.prog?.level || 1)); s.pos = null; s.aboard = false; }
  }
  d.version = VERSION;
  return d;
}
