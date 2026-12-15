// interface.js — HUD, menus (personagem, inventário, habilidades, missões, mapa, online,
// configurações), loja, forja, diálogos, telas de título/seleção/criação e minimapa.
import { HERO_BODIES, HERO_PALETTE, HERO_PARTS, HERO_LOOK_DEFAULT } from './content/heroLook.js';
import { ITEMS, RARITY, SKILLS, ATTRS, QUESTS, LOCATIONS, xpToNext, MAX_LEVEL, ISLANDS, DUNGEONS, PROFESSIONS, RECIPES, STATIONS, NODES, PROF_MAX, profXpToNext, regionIsland } from './data.js';
import { EQUIP_SLOTS, INV_CATEGORIES, itemCategory } from './inventory.js';
import { SIG_TAGS, perkLines } from './content/signature.js';
import { NPC_ISLAND } from './npcs.js';
import { WEATHER_NAMES } from './environment.js';
import { SKIN_COLORS, HAIR_COLORS, OUTFIT_COLORS, HAIR_STYLES } from './player.js';
import { escapeHtml as esc } from './utils.js';
import { NET_STATUS, ONLINE_SLOT } from './multiplayer.js';
import { OFFICIAL_SITE, detectHomeServer } from './config.js';
import { kitOf } from './content/kits.js';
import { ARSENAL_LABEL } from './content/arsenal5.js';
import { RACES, RACE_IDS, raceOf } from './content/races.js';
import { COSMETICS } from './content/systems3.js';
import { raceNoHair } from './content/heroLookStyles.js';
import { Painter } from './painter.js';
import { MASTERY, masteryTier, SECRET_SKILLS, secretsOf, BRUSH_SKILLS, SECRET_KEYS } from './content/elemental.js';
// nome do tipo de arma pelo modelo (armas novas têm formas próprias)
const WEAPON_LABEL = { icedaggers: 'Adagas', firegloves: 'Luvas de combate', stormshield: 'Escudo', trident: 'Tridente', earthmace: 'Maça', brush: 'Pincel', twindaggers: 'Adagas', twinfangs: 'Lâminas duplas', spear: 'Lança', katana: 'Katana', fans: 'Leques', hammer: 'Martelo', scythe: 'Foice', flail: 'Mangual', voidorb: 'Orbe', greatsword: 'Espada de duas mãos', greataxe: 'Machado grande', rapier: 'Florete' };
Object.assign(WEAPON_LABEL, ARSENAL_LABEL); // 4.5
export const weaponLabel = (t) => WEAPON_LABEL[t.model] || ({ sword: 'Espada', axe: 'Machado', staff: 'Cajado' }[t.wtype] || 'Arma');

const $ = (s) => document.querySelector(s);
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

// Ícones SVG desenhados com traço (currentColor)
const ICON = {
  twindaggers: '<path d="M4 20l7-7M9 11l3 3"/><path d="M20 20l-7-7M15 11l-3 3"/><path d="M11 13l6-9M13 13L7 4"/>',
  twinfangs: '<path d="M5 21c2-6 5-10 9-14M7 15l3 3"/><path d="M19 21c-2-6-5-10-9-14M17 15l-3 3"/>',
  spear: '<path d="M4 21L18 7"/><path d="M18 7l3-4-4 1zM14 8l2 2"/>',
  katana: '<path d="M4 21l3-3M6 16l2 2"/><path d="M8 16C13 12 17 8 21 3"/>',
  fans: '<path d="M4 20l6-6M20 20l-6-6"/><path d="M10 14L4 8a8 8 0 0 1 8-4z"/><path d="M14 14l6-6a8 8 0 0 0-8-4z"/>',
  hammer: '<path d="M6 21l8-10"/><path d="M11 6l5-3 5 7-5 3z"/>',
  scythe: '<path d="M7 21L17 4"/><path d="M17 4c-5-1-10 1-13 5 4-2 8-2 11-1"/>',
  flail: '<path d="M4 21l5-6M9 15l2-2"/><path d="M11 13l2-2 2-1"/><circle cx="17" cy="8" r="3.5"/><path d="M17 3v1.5M21.5 8H20M17 13v-1.5"/>',
  voidorb: '<circle cx="12" cy="10" r="4"/><ellipse cx="12" cy="10" rx="8" ry="2.5"/><path d="M8 21c1-3 7-3 8 0"/>',
  sword: '<path d="M19 3l2 0 0 2-11 11-2-2z"/><path d="M6 13l5 5M4 20l3-3M7 15l-3 3 2 2 3-3"/>',
  axe: '<path d="M8 21L18 5"/><path d="M14 4c3-2 7 0 7 4-2 0-4 1-5 3z"/>',
  staff: '<path d="M6 21L16 8"/><circle cx="18" cy="6" r="3"/><path d="M14 4l-1-2M21 9l2 1"/>',
  helmet: '<path d="M4 15a8 8 0 0 1 16 0v3H4z"/><path d="M12 7v11M4 15h16"/>',
  armor: '<path d="M6 4l3-1h6l3 1 3 4-3 2v10H6V10L3 8z"/><path d="M9 3c0 3 6 3 6 0"/>',
  gloves: '<path d="M7 21v-7L5 10l1-1 3 3V4h2v6V3h2v7V4h2v7l1-4h2l-1 7-2 7z"/>',
  legs: '<path d="M7 3h10l1 18h-4l-2-11-2 11H6z"/><path d="M7 7h10"/>',
  boots: '<path d="M8 3h5v10l6 3v4H5v-4l3-2z"/><path d="M5 18h14"/>',
  ring: '<circle cx="12" cy="14" r="6"/><path d="M9 6l3-3 3 3-3 2z"/>',
  potion: '<path d="M9 3h6M10 3v5L5 17a3 3 0 0 0 3 4h8a3 3 0 0 0 3-4l-5-9V3"/><path d="M7 14h10"/>',
  log: '<ellipse cx="17" cy="12" rx="3" ry="5"/><path d="M17 7H6a3 5 0 0 0 0 10h11"/>',
  ore: '<path d="M4 17l4-9 6-3 6 6-2 8H6z"/><path d="M10 11l2 2M15 10l1 3"/>',
  herb: '<path d="M12 21v-9M12 12c-5 0-7-4-7-8 4 0 7 3 7 8zM12 14c4 0 6-3 6-7-4 0-6 3-6 7z"/>',
  gem: '<path d="M6 4h12l4 6-10 11L2 10z"/><path d="M2 10h20M9 4l3 17 3-17"/>',
  fang: '<path d="M6 3c0 9 3 15 6 18 3-3 6-9 6-18z"/>',
  bone: '<path d="M7 7l10 10"/><circle cx="5" cy="6" r="2"/><circle cx="6" cy="4" r="2"/><circle cx="19" cy="18" r="2"/><circle cx="18" cy="20" r="2"/>',
  blob: '<path d="M4 18c0-7 3-12 8-12s8 5 8 12z"/><circle cx="10" cy="13" r="1"/><circle cx="14" cy="13" r="1"/>',
  medal: '<circle cx="12" cy="15" r="6"/><path d="M8 3l4 6 4-6M12 12v6M9 15h6"/>',
  investida: '<path d="M3 12h12M11 6l6 6-6 6M19 5v14"/>',
  giro: '<path d="M20 12a8 8 0 1 1-3-6.3"/><path d="M17 2v4h4"/><circle cx="12" cy="12" r="2"/>',
  bola_fogo: '<path d="M12 22c-4 0-7-3-7-7 0-4 4-6 4-11 3 2 4 4 4 6 1-1 2-2 2-4 2 2 4 5 4 9 0 4-3 7-7 7z"/>',
  laminas: '<path d="M4 20L14 4M10 20L18 6M16 20l5-11"/>',
  cura: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
  furia: '<path d="M12 3v6M5 6l4 5M19 6l-4 5M4 14h5M15 14h5"/><circle cx="12" cy="17" r="4"/>',
  terremoto: '<path d="M2 18h20M5 18l3-6 3 4 3-8 3 6 2-2"/>',
  nova_gelo: '<path d="M12 2v20M3 7l18 10M21 7L3 17"/><path d="M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  pele_pedra: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
  passo_agil: '<path d="M5 20l4-8 4 2 2-6 4 1"/><path d="M3 14h4M2 10h5"/>',
  mente_arcana: '<circle cx="12" cy="12" r="8"/><path d="M12 6v12M6 12h12"/><circle cx="12" cy="12" r="3"/>',
  olho_aguia: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  icedaggers: '<path d="M4 20l5-5M7 13l3 3"/><path d="M9 15l7-12 1 6z"/><path d="M20 20l-5-5M17 13l-3 3"/>',
  firegloves: '<path d="M7 21v-6L5 11l1-1 3 3V6h2v5V5h2v6V6h2v7l2-3h2l-2 7-2 4z"/><path d="M12 3c1 1 2 2 1 3"/>',
  stormshield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M13 7l-3 5h3l-2 5"/>',
  trident: '<path d="M12 22V8"/><path d="M7 3v5h10V3M12 3v5"/><path d="M9 13h6"/>',
  earthmace: '<path d="M6 21l7-9"/><circle cx="15" cy="8" r="4"/><path d="M15 2v2M21 8h-2M19 3l-1.5 1.5M11 3l1.5 1.5"/>',
  brush: '<path d="M4 21c2 0 4-1 4-3 0-1.5-1-2.5-2.5-2.5S3 17 3 19c0 1-.5 1.5-1 2z"/><path d="M8 15L20 3l1 1L9 16"/>',
  pincel_desenho: '<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M8 21l4-4 4 4"/><path d="M7 13c2-4 4-1 6-5 1 3 3 3 4 1"/>',
  pincel_traco: '<path d="M3 18c3-6 6 2 9-4s5-6 9-8"/><circle cx="12" cy="14" r="1"/>',
  pincel_tinta: '<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/><path d="M9 14a3 3 0 0 0 3 3"/>',
  secret: '<path d="M12 2l2.5 7H22l-6 4.5 2.3 7.5L12 16.5 5.7 21 8 13.5 2 9h7.5z"/>',
  amulet: '<path d="M6 3c0 5 3 8 6 9 3-1 6-4 6-9"/><path d="M12 12v2"/><path d="M12 14l4 4-4 4-4-4z"/><circle cx="12" cy="18" r="1"/>',
  relic: '<path d="M12 2l7 6-3 13H8L5 8z"/><path d="M5 8h14M12 2v19M8.5 8L12 21l3.5-13"/>',
  tool: '<path d="M4 21l10-10"/><path d="M9 6c4-3 9-3 12 0-3 0-6 1-8 4z"/><path d="M13 7l4 4"/>',
  mount: '<path d="M4 12c0-3 3-5 8-5s8 2 8 5v2H4z"/><path d="M7 7c0-2 2-4 5-4s5 2 5 4"/><path d="M6 14v5M18 14v5"/><circle cx="6" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M9 11h6"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9 10h5M9 14h5"/>',
};

// 4.5: ícones das armas do Arsenal Lendário
Object.assign(ICON, {
  bow: '<path d="M7 3c8 3 8 15 0 18"/><path d="M7 3v18M3 12h14M14 9l3 3-3 3"/>',
  crossbow: '<path d="M12 21V6M4 8c4-3 12-3 16 0"/><path d="M4 8l8 4 8-4M10 6l2-3 2 3"/>',
  whip: '<path d="M4 21l4-5"/><path d="M8 16c4-4 0-9 5-11s7 3 4 6-6 1-4-2"/>',
  gauntlets: '<rect x="5" y="9" width="10" height="9" rx="2"/><path d="M7 9V6M10 9V5M13 9V6M15 12h3v4h-3M6 18v3h8v-3"/>',
  claws: '<path d="M6 21v-5h8v5"/><path d="M7 16L5 4M10 16l0-13M13 16l3-12"/>',
  chakram: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  halberd: '<path d="M5 22L17 6"/><path d="M17 6l3-4M14 6c-2-3 1-6 5-5-1 3-2 5-5 5zM16 9l3 2"/>',
  glaive: '<path d="M5 19L19 5"/><path d="M19 5c1-2 2-3 3-3-1 3-1 5-4 6zM5 19c-1 2-2 3-3 3 1-3 1-5 4-6z"/>',
  sai: '<path d="M6 21l3-3M9 18L19 3"/><path d="M8 13l3 2 0-4M14 11l3 1"/>',
  kusarigama: '<path d="M4 21l6-8"/><path d="M10 13c0-5 5-8 10-8-3 2-5 4-6 7"/><path d="M10 13c2 2 3 4 3 6"/><circle cx="14" cy="20" r="1.5"/>',
  cards: '<rect x="4" y="6" width="9" height="13" rx="1" transform="rotate(-12 8 12)"/><rect x="10" y="5" width="9" height="13" rx="1" transform="rotate(12 15 11)"/>',
  bell: '<path d="M12 3v2M6 17c0-6 1-11 6-11s6 5 6 11z"/><path d="M4 17h16M11 20h2"/>',
  umbrella: '<path d="M3 11a9 7 0 0 1 18 0z"/><path d="M12 11v8a2 2 0 0 1-4 0"/>',
  warpick: '<path d="M7 21L15 9"/><path d="M8 6c5 0 9 2 12 6M15 9l-3-3"/>',
  tonfa: '<path d="M6 3v18M6 9h4M10 7v4"/><path d="M15 3v18M15 9h4M19 7v4"/>',
  bombs: '<circle cx="11" cy="14" r="6"/><path d="M14 9l3-3M17 6c1-1 2-1 3 0M19 3l1 1"/>',
  censer: '<path d="M12 2v8"/><path d="M6 14a6 5 0 0 0 12 0z"/><path d="M6 14h12M9 10h6M10 20h4M8 6c1 1 1 2 0 3"/>',
  harp: '<path d="M6 21V4c6 0 12 4 12 12v5z"/><path d="M9 7v14M12 8v13M15 11v10"/>',
  mirror: '<ellipse cx="12" cy="9" rx="6" ry="7"/><path d="M12 16v6M9 22h6M9 6l3-2"/>',
  hourglass: '<path d="M6 3h12M6 21h12M7 3c0 6 10 6 10 9s-10 3-10 9M17 3c0 6-10 6-10 9s10 3 10 9"/>',
  swordshield: '<path d="M4 4h9v7c0 5-4 8-4.5 9-1-1-4.5-4-4.5-9z"/><path d="M14 20l7-14M17 15l3 2"/>',
  boomerang: '<path d="M4 18L12 5l8 13-3 1-5-8-5 8z"/>',
  harpoon: '<path d="M3 21L18 6"/><path d="M18 6l3-3M15 6h3v3M13 8l3 3M5 17l2 2"/>',
  wand: '<path d="M4 20L14 10"/><path d="M17 3l1 3h3l-2 2 1 3-3-2-3 2 1-3-2-2h3z"/>',
  conch: '<path d="M5 19c0-8 4-14 14-15-2 4-1 8-4 12s-7 5-10 3z"/><path d="M9 15c2-3 4-6 7-8"/>',
  anchor: '<circle cx="12" cy="4" r="2"/><path d="M12 6v15M7 10h10M4 14c1 5 5 7 8 7s7-2 8-7"/>',
  drums: '<ellipse cx="12" cy="10" rx="8" ry="3"/><path d="M4 10v7c0 2 4 3 8 3s8-1 8-3v-7"/><path d="M3 3l6 5M21 3l-6 5"/>',
  deeptrident: '<path d="M12 22V8M7 3v5h10V3M12 3v5"/><path d="M9 14c2 1 4 1 6 0"/>',
  khopesh: '<path d="M6 21l3-4M9 17V9c0-4 4-6 8-5 3 1 3 5 0 6"/>',
  scepter: '<path d="M12 22V10"/><ellipse cx="12" cy="7" rx="4" ry="3"/><path d="M8 7L3 5M16 7l5-2"/>',
  ankh: '<path d="M12 22V11M7 12h10"/><ellipse cx="12" cy="6" rx="3.5" ry="4.5"/>',
  flute: '<path d="M4 20L20 4"/><circle cx="9" cy="15" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="15" cy="9" r=".8"/>',
  lantern: '<path d="M12 2v3M9 5h6M8 8h8l-1 11H9z"/><path d="M8 8l-1-2h10l-1 2M10 12c1 1 3 1 4 0"/>',
  sling: '<path d="M5 21c0-6 2-10 7-13M12 8c3-1 6 0 7 3"/><circle cx="19" cy="13" r="2.5"/>',
  quarterstaff: '<path d="M4 21L20 3M6 17l2 2M16 5l2 2"/>',
});
for (const [k, v] of Object.entries({'skygauntlets': 'gauntlets', 'jackalclaws': 'claws', 'starchakram': 'chakram', 'longbow': 'bow', 'sunbow': 'bow', 'windbow': 'bow', 'skyhalberd': 'halberd', 'echoglaive': 'glaive', 'forgehammer': 'hammer', 'cutlass': 'katana', 'coraldaggers': 'twindaggers', 'narwhal': 'spear', 'miragestaff': 'staff', 'cometblade': 'sword', 'eclipsescythe': 'scythe'})) ICON[k] = ICON[v];
const MAT_ICON = { madeira: 'log', minerio: 'ore', erva_lunar: 'herb', gel_slime: 'blob', presa_lobo: 'fang', osso: 'bone', cristal: 'gem', nucleo_pedra: 'gem' };
export function itemIcon(id, colorOverride) {
  const t = ITEMS[id]; let k;
  if (t.type === 'weapon') k = ICON[t.model] ? t.model : t.wtype; else if (t.type === 'consumable') k = 'potion'; else if (t.type === 'material') k = MAT_ICON[id] || 'gem'; else if (t.type === 'quest') k = 'medal'; else k = t.type;
  // 4.0: peças de assinatura muito escuras usam a cor de detalhe no ícone (fica visível no fundo escuro)
  const col = !colorOverride && t.sig && (((t.color >> 16) & 255) * 0.3 + ((t.color >> 8) & 255) * 0.59 + (t.color & 255) * 0.11) < 60 ? t.color2 ?? t.color : t.color;
  return `<svg viewBox="0 0 24 24" style="color:${colorOverride || hex(col)}">${ICON[k]}</svg>`;
}
const skillIcon = (id, c = '#ffd36b') => `<svg viewBox="0 0 24 24" style="color:${c}">${ICON[id] || (SECRET_SKILLS[id] ? ICON.secret : ICON.gem)}</svg>`;
const TABS = [['character', 'Personagem'], ['inventory', 'Inventário'], ['skills', 'Habilidades'], ['spec', 'Especializações'], ['profs', 'Profissões'], ['quests', 'Missões'], ['journal', 'Diário'], ['collection', 'Coleção'], ['look', 'Visual'], ['map', 'Mapa'], ['social', 'Social'], ['online', 'Online'], ['settings', 'Config']];
const BUFF_NAMES = { furia: 'Fúria', escudo: 'Escudo', grito: 'Grito de Guerra', vigor: 'Vigor', foco: 'Foco', pele: 'Pele de Pedra', forca: 'Força', regen: 'Regeneração', velocidade: 'Velocidade' };
const TYPE_NAMES = { helmet: 'Capacete', armor: 'Armadura', ring: 'Anel', amulet: 'Amuleto', relic: 'Relíquia', gloves: 'Luvas', legs: 'Perneiras', boots: 'Botas', consumable: 'Consumível', material: 'Material', quest: 'Item de missão' };

export class UI {
  constructor(game) {
    this.game = game;
    this.panelOpen = false; this.tab = null; this.sel = null; this.moveMode = false; this.forgeSel = null;
    this.cache = {};
    this.painter = new Painter(game); this.painterOpen = false;
    this.hudMode = 0;
    this.mm = $('#minimap').getContext('2d');
    this.chat = [];
    this.bindStatic();
    const ev = game.events;
    const rr = () => { if (this.panelOpen) this.renderPanel(); this.updateSkillbar(true); this.updateTracker(); };
    for (const e of ['inventoryChanged', 'statsChanged', 'questsChanged', 'netStatus', 'xpChanged']) ev.on(e, rr);
  }

  // ---------------- LIGAÇÕES ----------------
  bindStatic() {
    const g = this.game;
    // Menu compacto: o botão de três traços abre/fecha a lista; escolher um item fecha a lista.
    const drop = $('#menu-btns'), mbtn = $('#btn-menu');
    this.menuOpen = (open) => { drop.classList.toggle('hidden', !open); document.body.classList.toggle('menu-open', open); mbtn.classList.toggle('open', open); mbtn.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    mbtn.addEventListener('click', (e) => { e.stopPropagation(); g.audio.unlock(); g.audio.play?.('click'); this.menuOpen(drop.classList.contains('hidden')); });
    document.addEventListener('pointerdown', (e) => { if (!drop.classList.contains('hidden') && !drop.contains(e.target) && !mbtn.contains(e.target)) this.menuOpen(false); }, true);
    for (const b of document.querySelectorAll('.mbtn[data-menu]')) b.addEventListener('click', () => { g.audio.unlock(); this.menuOpen(false); this.hotkey(b.dataset.menu); });
    $('#btn-hide').addEventListener('click', () => { this.menuOpen(false); this.hotkey('hideui'); });
    // Trava de câmera: normal -> alvo -> mira -> normal
    $('#btn-lock').addEventListener('click', (e) => { e.stopPropagation(); g.audio.unlock(); g.camlock.cycle(); e.currentTarget.blur(); });
    $('#btn-show').addEventListener('click', () => { this.hudMode = 2; this.hotkey('hideui'); });
    $('#panel-close').addEventListener('click', () => this.closePanel());
    $('#panel').addEventListener('pointerdown', (e) => { if (e.target.id === 'panel') this.closePanel(); });
    $('#btn-play').addEventListener('click', () => { g.audio.unlock(); g.audio.play('click'); this.showScreen('select'); this.renderSlots(); });
    $('#btn-title-settings').addEventListener('click', () => { g.audio.unlock(); this.openPanel('settings'); });
    $('#btn-controls').addEventListener('click', () => this.modal(CONTROLS_TEXT, [['Fechar', () => {}]]));
    $('#btn-select-back').addEventListener('click', () => this.showScreen('title'));
    $('#btn-sandbox').addEventListener('click', () => {
      g.audio.unlock(); g.audio.play('click');
      if (g.save.data.slots[4]) this.modal('Modo Sandbox: tudo liberado para explorar e testar. O progresso do Sandbox fica separado dos seus personagens.', [['Continuar', () => g.sandbox.start(false)], ['Recriar do zero', () => g.sandbox.start(true)], ['Cancelar', () => {}]]);
      else g.sandbox.start(true);
    });
    $('#btn-online').addEventListener('click', () => { g.audio.unlock(); g.audio.play('click'); this.openAccount(); });
    $('#btn-acc-back').addEventListener('click', () => this.showScreen('title'));
    $('#btn-create-back').addEventListener('click', () => { g.camera.menuFocus = null; if (this.createOnline) this.openAccount(); else this.showScreen('select'); });
    $('#btn-create-ok').addEventListener('click', () => this.finishCreate());
    $('#btn-respawn').addEventListener('click', () => { this.showScreen(null); g.respawn(); });
    $('#btn-rotate-ok').addEventListener('click', () => { this.rotateDismissed = true; $('#rotate').classList.add('hidden'); });
    window.addEventListener('resize', () => this.checkRotate());
    this.checkRotate();
  }
  checkRotate() {
    const portrait = innerHeight > innerWidth && (('ontouchstart' in window) || navigator.maxTouchPoints > 0);
    $('#rotate').classList.toggle('hidden', !portrait || this.rotateDismissed);
  }
  showScreen(id) {
    for (const s of ['loading', 'title', 'select', 'create', 'death', 'account']) $('#' + s)?.classList.toggle('hidden', s !== id);
  }
  setLoading(label, pct) { $('#load-text').textContent = label + '…'; $('#load-fill').style.width = pct + '%'; }

  hotkey(k) {
    const g = this.game;
    if (k === 'camlock') { if (g.running && !this.panelOpen && !this.dialogNpc) g.camlock.cycle(); return; }
    if (k === 'escape') {
      if (this.sceneOn) { this.endScene(); return; }
      if (!$('#menu-btns').classList.contains('hidden')) { this.menuOpen(false); return; }
      if (!$('#modal').classList.contains('hidden')) { if ($('#modal').dataset.locked) return; $('#modal').classList.add('hidden'); const nx = this.modalQueue?.shift(); if (nx) this.modal(...nx); return; }
      if (this.dialogNpc) { this.closeDialog(); return; }
      if (this.panelOpen) { this.closePanel(); return; }
      if (g.input.locked) { document.exitPointerLock?.(); }
      if (g.running) this.openPanel('settings');
      return;
    }
    if (!g.running) return;
    if (k === 'hideui') {
      this.hudMode = (this.hudMode + 1) % 3;
      document.body.classList.toggle('minimal', this.hudMode === 1);
      $('#hud').classList.toggle('hidden', this.hudMode === 2);
      $('#btn-show').classList.toggle('hidden', this.hudMode !== 2);
      for (const sel of ['#tracker', '#log', '#minimap-wrap']) $(sel).classList.toggle('hidden', this.hudMode === 1);
      this.toast(['Interface completa', 'Interface mínima', 'Modo foto — toque no olho para voltar'][this.hudMode]);
      return;
    }
    if (k === 'chat') { this.openPanel('online'); setTimeout(() => $('#chat-in')?.focus(), 50); return; }
    if (this.panelOpen && this.tab === k) { this.closePanel(); return; }
    this.openPanel(k);
  }

  // ---------------- HUD ----------------
  update(dt) {
    const g = this.game, p = g.player, st = g.progression.stats;
    this.setBar('.bar.hp', p.hp / st.maxHp, `${Math.ceil(p.hp)} / ${st.maxHp}`);
    this.setBar('.bar.en', p.energy / st.maxEnergy, `${Math.floor(p.energy)} / ${st.maxEnergy}`);
    const lvl = g.progression.level;
    if (this.cache.lvl !== lvl) { $('#lvl').textContent = lvl; this.cache.lvl = lvl; }
    const xpf = lvl >= MAX_LEVEL ? 1 : g.progression.xp / xpToNext(lvl);
    if (Math.abs((this.cache.xp ?? -1) - xpf) > 0.001) { $('#xpbar i').style.transform = `scaleX(${xpf})`; $('#xpbar span').textContent = lvl >= MAX_LEVEL ? 'Nível máximo' : `XP ${g.progression.xp} / ${xpToNext(lvl)}`; this.cache.xp = xpf; }
    $('#vignette').classList.toggle('low', p.hp / st.maxHp < 0.25 && !p.dead);
    $('#dot-attr').classList.toggle('on', g.progression.attrPoints > 0);
    $('#dot-skill').classList.toggle('on', g.progression.skillPoints > 0);
    $('#dot-net').classList.toggle('on', g.net.online);
    const sbx = !!g.sandbox?.active; if (sbx !== this.cache.sbx) { this.cache.sbx = sbx; $('#mb-sandbox').classList.toggle('hidden', !sbx); $('#sbx-badge').classList.toggle('hidden', !sbx); }
    $('#dot-menu').classList.toggle('on', g.progression.attrPoints > 0 || g.progression.skillPoints > 0 || !!document.querySelector('.mbtn .mdot:not(.hidden)'));
    const bf = Object.entries(p.buffs).map(([k, v]) => `<span class="buff">${esc(p.buffInfo?.[k]?.name || BUFF_NAMES[k] || k)} ${Math.ceil(v)}s</span>`).join('');
    if (bf !== this.cache.bf) { $('#buffs').innerHTML = bf; this.cache.bf = bf; }
    this.updateSkillbar();
    // alvo
    const t = this.target;
    if (t && (!t.alive || g.time - this.targetTime > 6)) { this.target = null; $('#target').classList.add('hidden'); }
    else if (t) this.setBar('.bar.thp', t.hp / t.maxHp, `${Math.ceil(t.hp)} / ${t.maxHp}`);
    if (this.boss) { if (!this.boss.alive || Math.hypot(this.boss.pos.x - p.pos.x, this.boss.pos.z - p.pos.z) > 45) this.bossBar(null); else $('#bossbar .bar i').style.transform = `scaleX(${Math.max(0, this.boss.hp / this.boss.maxHp)})`; }
    this.drawMinimap();
  }
  setBar(sel, f, text) {
    f = Math.max(0, Math.min(1, f));
    const c = this.cache[sel] || (this.cache[sel] = { el: $(sel) });
    if (Math.abs((c.f ?? -1) - f) > 0.002) { c.el.querySelector('i').style.transform = `scaleX(${f})`; const b = c.el.querySelector('b'); if (b) b.style.transform = `scaleX(${f})`; c.f = f; }
    if (c.t !== text) { c.el.querySelector('span').textContent = text; c.t = text; }
  }
  updateSkillbar(force = false) {
    const g = this.game, prog = g.progression, p = g.player;
    // 4.1: o Pincel troca as três primeiras habilidades; armas despertadas mostram Z/X/B
    const C = g.combat, bar = C.effBar ? C.effBar() : prog.skillBar, mult = g.progression.stats.costMult || 1;
    const defOf = (id) => SKILLS[id] || C.skillDef?.(id);
    document.querySelectorAll('#skillbar .skill:not(.secret)').forEach((el) => {
      const i = +el.dataset.i, id = bar[i];
      const D = id && defOf(id);
      const key = (id || '') + (prog.skills[id] || 0) + (D?.name || '');
      if (force || el.dataset.k !== key) { el.querySelector('.ic').innerHTML = id ? skillIcon(id, BRUSH_SKILLS[id] ? '#ff9ae0' : '#ffd36b') : ''; el.dataset.k = key; el.title = D ? D.name : 'Vazio'; el.classList.toggle('brushslot', !!BRUSH_SKILLS[id]); }
      if (D) {
        const cd = C.cooldowns[id] || 0;
        el.querySelector('.cd').style.transform = `scaleY(${Math.min(1, cd / (D.cd || 1))})`;
        el.classList.toggle('nores', p.energy < Math.round((D.cost || 0) * mult));
      } else el.querySelector('.cd').style.transform = 'scaleY(0)';
    });
    const sl = C.secretList ? C.secretList() : [];
    document.querySelectorAll('#skillbar .skill.secret').forEach((el) => {
      const i = +el.dataset.s, s = sl[i];
      el.classList.toggle('hidden', !s);
      if (!s) return;
      const S = SECRET_SKILLS[s.id], key = s.id + s.ready;
      if (force || el.dataset.k !== key) { el.querySelector('.ic').innerHTML = skillIcon(s.id, s.ready ? '#9fe8ff' : '#556'); el.dataset.k = key; el.title = s.ready ? `${S.name} (${SECRET_KEYS[i]})` : `${S.name}: requer Maestria ${['I', 'II', 'III'][S.tier - 1]}`; el.classList.toggle('locked', !s.ready); }
      const cd = C.cooldowns[s.id] || 0;
      el.querySelector('.cd').style.transform = `scaleY(${s.ready ? Math.min(1, cd / S.cd) : 1})`;
      el.classList.toggle('nores', s.ready && p.energy < Math.round(S.cost * mult));
    });
    const inv = g.inventory;
    const hpN = inv.count('pocao_vida') + inv.count('pocao_vida_g'), enN = inv.count('pocao_energia');
    if (force || this.cache.pot !== hpN + ':' + enN) {
      this.cache.pot = hpN + ':' + enN;
      $('#pot-hp .ic').innerHTML = itemIcon('pocao_vida'); $('#pot-hp b').textContent = hpN;
      $('#pot-en .ic').innerHTML = itemIcon('pocao_energia'); $('#pot-en b').textContent = enN;
      $('#pot-hp').classList.toggle('nores', !hpN); $('#pot-en').classList.toggle('nores', !enN);
    }
  }
  openPainter() { this.painter.show(); }
  updateTracker() {
    const g = this.game, q = g.quests;
    let html = '';
    const active = Object.keys(q.state).filter((id) => q.state[id].st === 'active');
    active.sort((a, b) => (b === q.tracked) - (a === q.tracked));
    for (const id of active.slice(0, g.worldEvents?.active || g.worldEvents?.omen ? 1 : 2)) {
      const ready = q.ready(id);
      html += `<div class="tq"><h4>${esc(QUESTS[id].name)}</h4>${ready ? `<div class="done">Entregar a ${esc(g.npcs.nameOf(QUESTS[id].turnIn || QUESTS[id].giver))}</div>` : QUESTS[id].objectives.map((o, i) => `<div class="${q.state[id].prog[i] >= q.need(o) ? 'done' : ''}">${esc(q.objectiveText(id, i))}</div>`).join('')}</div>`;
    }
    if (!active.length) {
      const isl = regionIsland(g.world.id);
      const avail = Object.keys(QUESTS).find((id) => q.isAvailable(id) && NPC_ISLAND[QUESTS[id].giver] === isl) || Object.keys(QUESTS).find((id) => q.isAvailable(id));
      if (avail) html = `<div class="tq"><h4>Próximo passo</h4><div>Fale com ${esc(g.npcs.nameOf(QUESTS[avail].giver))} (!)${NPC_ISLAND[QUESTS[avail].giver] !== regionIsland(g.world.id) ? ` em ${esc(ISLANDS[NPC_ISLAND[QUESTS[avail].giver]].name)}` : ''}</div></div>`;
    }
    const ev = g.worldEvents?.active;
    if (ev) html = `<div class="tq ev"><h4>⚑ ${esc(ev.def.name)}</h4><div>${esc(g.worldEvents.progressText(ev))}</div></div>` + html;
    const om = g.worldEvents?.omen; // 4.15: presságio esperando ser cumprido
    if (om && !ev) html = `<div class="tq ev omen"><h4>☽ Presságio: ${esc(om.T.name)}</h4><div>${esc(g.worldEvents.omenText())}</div></div>` + html;
    $('#tracker').innerHTML = html;
  }
  setPlayerInfo(name, app = {}) {
    $('#pname').textContent = name;
    $('#portrait .pface').style.fill = hex(SKIN_COLORS[app.skin ?? 1]);
    $('#portrait .pbody').style.stroke = hex(OUTFIT_COLORS[app.outfit ?? 0]);
  }
  setTarget(e) {
    if (!e) { this.target = null; $('#target').classList.add('hidden'); return; }
    if (e.def.boss) return;
    this.target = e; this.targetTime = this.game.time;
    $('#target').classList.remove('hidden');
    $('#target .tname').textContent = `${e.name} · Nv ${e.level}`;
  }
  bossBar(e) { this.boss = e; $('#bossbar').classList.toggle('hidden', !e); if (e) $('#bossbar .tname').textContent = `${e.name} · Nv ${e.level}`; }
  setPrompt(it) {
    const label = it ? it.label() : null;
    if (label === this.cache.prompt) return;
    this.cache.prompt = label;
    $('#prompt').classList.toggle('hidden', !label);
    if (label) $('#prompt span').textContent = label;
    $('#t-interact').classList.toggle('ready', !!label);
  }
  showJoystick(x, y, dx, dy) { const j = $('#joy'); j.classList.remove('hidden'); j.style.left = x + 'px'; j.style.top = y + 'px'; $('#joy-knob').style.transform = `translate(${dx}px, ${dy}px)`; }
  hideJoystick() {
    const g = this.game;
    if (g.settings.joyFixed && g.running && g.input.touchMode) { const b = g.input.joyBase(); this.showJoystick(b.x, b.y, 0, 0); $('#joy').classList.add('fixed'); return; }
    $('#joy').classList.add('hidden'); $('#joy').classList.remove('fixed');
  }
  flashDamage() { const v = $('#vignette'); v.classList.add('on'); clearTimeout(this._vt); this._vt = setTimeout(() => v.classList.remove('on'), 140); }
  toast(msg, cls = '') {
    const box = $('#toasts');
    if (box.children.length > 3) box.firstChild.remove();
    const d = document.createElement('div'); d.className = 'toast ' + cls; d.textContent = msg; box.appendChild(d);
    setTimeout(() => d.remove(), 3300);
  }
  lootToast(text, color) {
    const box = $('#loot'); if (box.children.length > 5) box.firstChild.remove();
    const d = document.createElement('div'); d.className = 'lt'; d.style.color = color; d.textContent = '+ ' + text; box.appendChild(d);
    setTimeout(() => d.remove(), 3100);
  }
  log(msg) {
    const box = $('#log'); if (box.children.length > 5) box.firstChild.remove();
    const d = document.createElement('div'); d.textContent = msg; box.appendChild(d);
    setTimeout(() => d.remove(), 6100);
  }
  notEnough(what) { if (this.game.time - (this._ne || -9) > 1) { this._ne = this.game.time; this.toast(`Sem ${what} suficiente`, 'red'); } }
  // 4.0: cena curta da campanha (faixas de cinema, legendas e câmera girando devagar). Pode ser pulada
  // a qualquer momento (botão, Esc ou toque) e nunca passa de ~7 s. Desativável nas configurações.
  playScene(id, scene) {
    const g = this.game; if (!scene || g.settings?.skipScenes) return;
    this.endScene();
    const el = document.createElement('div'); el.id = 'scene'; el.className = 'scene';
    el.innerHTML = '<div class="bar top"></div><div class="bar bot"><p></p><button class="btn small">Pular ›</button></div>';
    document.body.appendChild(el); this.sceneOn = { el, t: 0, i: -1, id, lines: scene.lines.slice(0, 3), pan: !!scene.pan, yaw0: g.camera?.yaw };
    el.querySelector('button').onclick = (e) => { e.stopPropagation(); this.endScene(); };
    el.addEventListener('pointerdown', () => this.endScene());
    const per = 2.2, total = Math.min(7, this.sceneOn.lines.length * per + 0.6);
    let last = performance.now();
    const tick = (now) => {
      const S = this.sceneOn; if (!S || S.el !== el) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now; S.t += dt;
      const i = Math.min(S.lines.length - 1, Math.floor(S.t / per));
      if (i !== S.i) { S.i = i; const p = el.querySelector('p'); p.textContent = S.lines[i]; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; }
      if (g.camera && S.pan) g.camera.yaw += dt * 0.25;
      if (S.t >= total) { this.endScene(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  endScene() { const S = this.sceneOn; if (!S) return; this.sceneOn = null; S.el.classList.add('out'); setTimeout(() => S.el.remove(), 300); }
  banner(small, big) { const b = $('#banner'); b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; b.querySelector('small').textContent = small; b.querySelector('strong').textContent = big; clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.add('hidden'), 4000); }
  saveIndicator() { const s = $('#savedot'); s.classList.remove('hidden'); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; clearTimeout(this._st); this._st = setTimeout(() => s.classList.add('hidden'), 1600); }
  showDeath() { this.closePanel(); this.closeDialog(); setTimeout(() => this.showScreen('death'), 1200); }

  drawMinimap() {
    const g = this.game, w = g.world, ctx = this.mm, S = 150, p = g.player;
    if (!w.mapCanvas || $('#minimap-wrap').offsetParent === null) return;
    const ppu = 256 / w.mapSize, zoom = 2.6, s = ppu * zoom;
    const yaw = g.camera.yaw;
    const th = -Math.PI / 2 - Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
    const [mx, my] = w.worldToMap(p.pos.x, p.pos.z, 256);
    ctx.fillStyle = '#1d6fb0'; ctx.fillRect(0, 0, S, S);
    ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(th);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(w.mapCanvas, -mx * zoom, -my * zoom, 256 * zoom, 256 * zoom);
    const dot = (x, z, c, r) => { const dx = (x - p.pos.x) * s / ppu * ppu, dz = (z - p.pos.z) * s; if (Math.abs(dx) > 90 || Math.abs(dz) > 90) return; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(dx, dz, r, 0, 7); ctx.fill(); };
    for (const e of g.enemies.list) if (e.alive) dot(e.pos.x, e.pos.z, e.def.boss ? '#ff7a2a' : '#ff4d4d', e.def.boss ? 4 : 2.2);
    for (const n of g.npcs.list) dot(n.pos.x, n.pos.z, n.markerState() ? '#ffd23f' : '#f6ecd2', n.markerState() ? 3.5 : 2.2);
    for (const r of g.net.remotes.values()) if (r.inRegion) dot(r.pos.x, r.pos.z, r.partyMate ? '#7dff9a' : '#9fe8ff', 3);
    const evt = g.worldEvents?.target();
    for (const t of evt ? [...g.quests.targets(), evt] : g.quests.targets()) {
      let dx = (t.x - p.pos.x) * s, dz = (t.z - p.pos.z) * s; const d = Math.hypot(dx, dz);
      if (d > 62) { dx *= 62 / d; dz *= 62 / d; }
      ctx.save(); ctx.translate(dx, dz); ctx.rotate(-th); ctx.fillStyle = '#ffd36b'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2;
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 2.4 : 5.5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    }
    ctx.restore();
    // jogador
    const fa = th + Math.atan2(Math.cos(p.facing), Math.sin(p.facing));
    ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(fa);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, 5); ctx.lineTo(-2, 0); ctx.lineTo(-5, -5); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    // bússola: norte = -z
    const na = th - Math.PI / 2;
    const c = $('#compass'), R = 44;
    c.style.left = `calc(50% + ${Math.cos(na) * R}%)`; c.style.top = `calc(50% + ${Math.sin(na) * R}% - 8px)`;
  }

  // ---------------- PAINEL ----------------
  openPanel(tab) {
    const g = this.game;
    if (!g.running && tab !== 'settings') return;
    this.closeDialog();
    this.panelOpen = true; this.tab = tab; this.sel = null; this.moveMode = false;
    $('#panel').classList.remove('hidden');
    const special = { shop: 'Loja', forge: 'Forja', craft: 'Produção', travel: 'Viagem', trade: 'Troca', port: 'Porto' }[tab];
    const tabs = special ? [[tab, tab === 'craft' ? STATIONS[this.station]?.name || special : special]] : g.running ? (g.sandbox?.active ? [['sandbox', 'Sandbox'], ...TABS] : TABS) : [['settings', 'Configurações']];
    $('#tabs').innerHTML = tabs.map(([id, n]) => `<button class="tab ${id === tab ? 'on' : ''}" data-tab="${id}">${n}</button>`).join('');
    for (const b of document.querySelectorAll('#tabs .tab')) b.onclick = () => { this.tab = b.dataset.tab; this.sel = null; this.moveMode = false; for (const x of document.querySelectorAll('#tabs .tab')) x.classList.toggle('on', x === b); this.renderPanel(); g.audio.play('click'); };
    if (g.input.locked) document.exitPointerLock?.();
    g.input.reset();
    this.renderPanel();
    g.audio.play('click');
  }
  closePanel() {
    if (!this.panelOpen) return;
    if (this.tab === 'trade' && this.game.net.trade) this.game.net.tradeCmd('cancel');
    this.panelOpen = false; $('#panel').classList.add('hidden');
    this.game.input.reset();
    if (this.game.running) this.game.save.save();
  }
  renderPanel() {
    const body = $('#panel-body');
    const keep = body.scrollTop;
    const fn = { character: this.pCharacter, inventory: this.pInventory, skills: this.pSkills, quests: this.pQuests, map: this.pMap, online: this.pOnline, settings: this.pSettings, shop: this.pShop, forge: this.pForge, craft: this.pCraft, travel: this.pTravel, profs: this.pProfs, social: this.pSocial, trade: this.pTrade }[this.tab] || this['p3_' + this.tab];
    if (fn) fn.call(this, body);
    body.scrollTop = keep;
  }
  bindAll(root, sel, fn) { for (const el of root.querySelectorAll(sel)) el.addEventListener('click', (e) => { e.stopPropagation(); fn(el, e); }); }

  itemDetail(inst, ctx = {}) {
    const g = this.game, inv = g.inventory, t = ITEMS[inst.id], rar = inv.rarity(inst);
    const lines = [];
    lines.push(`<span style="color:${RARITY[rar].color}">${RARITY[rar].name}</span> · ${t.type === 'weapon' ? (weaponLabel(t) + (t.weight ? ` · ${t.weight === 'pesada' ? 'pesada' : t.weight === 'leve' ? 'leve' : 'média'}` : '') + (t.element ? ` · ${t.element}` : '')) : (TYPE_NAMES[t.type] || t.type)}${t.weight && t.type === 'armor' ? ` · ${t.weight}` : ''}${t.lvl ? ` · Requer nível ${t.lvl}` : ''}`);
    const eq = t.type in inv.equipment ? inv.equipment[t.type] : null;
    if (t.dmg) { const v = inv.itemStat(inst, 'dmg'); const cur = eq && eq !== inst ? inv.itemStat(eq, 'dmg') : null; lines.push(`Dano: <b>${v}</b>${cur !== null ? ` <span style="color:${v >= cur ? '#7dff9a' : '#ff8a80'}">(${v >= cur ? '+' : ''}${v - cur})</span>` : ''}`); }
    if (t.def) { const v = inv.itemStat(inst, 'def'); const cur = eq && eq !== inst ? inv.itemStat(eq, 'def') : null; lines.push(`Defesa: <b>${v}</b>${cur !== null ? ` <span style="color:${v >= cur ? '#7dff9a' : '#ff8a80'}">(${v >= cur ? '+' : ''}${v - cur})</span>` : ''}`); }
    if (t.heal) lines.push(`Cura: <b>${t.heal}</b>`); if (t.energy) lines.push(`Energia: <b>${t.energy}</b>`);
    if (t.buff) lines.push(`<span style="color:#9fe8ff">Efeito: ${esc(t.buff.name || BUFF_NAMES[t.buff.id] || t.buff.id)} por ${t.buff.dur}s</span>`);
    if (t.bonus) lines.push(`<span style="color:#9fe8ff">${esc(Object.entries(t.bonus).map(([k, v]) => `${{ dmg: 'Dano', hpRegen: 'Regeneração de vida', energyRegen: 'Regeneração de energia', maxHp: 'Vida', speed: 'Velocidade', atkSpeed: 'Vel. de ataque', dr: 'Redução de dano', crit: 'Crítico' }[k] || k} +${v < 1 && v > 0 ? Math.round(v * 100) + '%' : v}`).join(' · '))}</span>`);
    const at = inv.itemAttrs(inst);
    const atxt = Object.entries(at).map(([k, v]) => `<span style="color:${v >= 0 ? '#7dff9a' : '#ff8a80'}">${v >= 0 ? '+' : '−'}${Math.abs(v)} ${ATTRS.find((a) => a.id === k).name}</span>`).join(' · ');
    if (atxt) lines.push(atxt);
    if (t.sig) {
      const tg = SIG_TAGS[t.tag];
      lines.push(`<span class="sigtag" style="color:${tg.color}">◆ Afinidade: ${esc(tg.name)}</span> <small class="muted">· Assinatura: valores no seu nível (${inv.plvl()})</small>`);
      for (const L of perkLines(t.perk)) lines.push(`<span class="${L.good ? 'perk-good' : 'perk-bad'}">${L.good ? '▲' : '▼'} ${esc(L.text)}</span>`);
    }
    if (inst.up) lines.push(`Evolução: <b class="gold">+${inst.up}</b>`);
    if (t.type === 'weapon') { const K = kitOf(t); lines.push(`<span style="color:#ffd36b">Estilo: <b>${esc(K.name)}</b></span> <small class="muted">${esc(K.desc)}</small>`); if (K.spec) lines.push(`<span style="color:#9fe8ff">Especialidade: <b>${esc(K.spec)}</b></span>`); }
    if (t.elem) {
      // a condição oculta só aparece depois de despertar (o servidor decide e guarda isso)
      if (inst.aw) {
        const tier = masteryTier(inst.mx || 0), next = MASTERY.tiers[tier];
        lines.push(`<span class="awk">✦ Condição Oculta despertada · Maestria ${['—', 'I', 'II', 'III'][tier]}</span> <small class="muted">${inst.mx || 0}${next ? ` / ${next}` : ''} pontos</small>`);
        secretsOf(inst.id).forEach((id, i) => { const S = SECRET_SKILLS[id], ok = tier >= S.tier; lines.push(`<span class="${ok ? 'perk-good' : 'muted'}">${ok ? '◆' : '◇'} [${SECRET_KEYS[i]}] <b>${esc(S.name)}</b> · ${MASTERY.tiers[S.tier - 1]} pts · ${S.cost} energia · ${S.cd}s — ${esc(S.desc)}</span>`); });
      } else lines.push(`<small class="muted">Arma elemental: algumas raras escondem um segredo que só desperta em batalha.</small>`);
    }
    if (t.brush) for (const [id, B] of Object.entries(BRUSH_SKILLS)) lines.push(`<span style="color:#ff9ae0">[${B.key}] <b>${esc(B.name)}</b></span> <small class="muted">${esc(B.desc)}</small>`);
    return `<div class="detail"><div style="display:flex;gap:10px;align-items:center"><div class="cell">${itemIcon(inst.id)}</div><h3 style="color:${RARITY[rar].color}">${esc(inv.displayName(inst))}</h3></div>${lines.map((l) => `<p>${l}</p>`).join('')}<p class="muted">${esc(t.desc || '')}</p>${ctx.actions || ''}</div>`;
  }

  pCharacter(body) {
    const g = this.game, prog = g.progression, st = prog.stats, inv = g.inventory;
    const pts = prog.attrPoints;
    const gear = inv.gearStats().attrs;
    const eqHtml = EQUIP_SLOTS.map(([s, n]) => { const it = inv.equipment[s]; return `<div class="eslot"><button class="cell ${this.sel === 'eq:' + s ? 'sel' : ''}" data-eq="${s}">${it ? itemIcon(it.id) + (it.up ? `<u>+${it.up}</u>` : '') : ''}</button>${n}</div>`; }).join('');
    const selEq = this.sel && this.sel.startsWith('eq:') ? inv.equipment[this.sel.slice(3)] : null;
    body.innerHTML = `<div class="cols">
      <div class="box"><h3>${esc(g.save.data.slots[g.save.slot]?.name || '')} · Nível ${prog.level}</h3>
        <div class="equip">${eqHtml}</div>
        ${Object.keys(st.sigTags || {}).length ? `<p class="muted">Afinidades: ${Object.entries(st.sigTags).map(([k, n]) => `<b style="color:${SIG_TAGS[k].color}">${esc(SIG_TAGS[k].name)} ×${n}</b>`).join(' · ')}</p>` : ''}
        ${selEq ? this.itemDetail(selEq, { actions: '<div class="acts"><button class="btn small" id="unequip">Desequipar</button></div>' }) : '<p class="muted">Toque em um equipamento para ver detalhes. Equipe itens pelo Inventário.</p>'}
        <h3 style="margin-top:12px">Estatísticas</h3>
        <div class="stats">
          <span>Vida máxima</span><span>${st.maxHp}</span><span>Energia máxima</span><span>${st.maxEnergy}</span>
          <span>Dano da arma</span><span>${Math.round(g.combat.weaponDamage())}</span>
          <span>Mult. corpo a corpo</span><span>×${(st.physMult[inv.weaponType()] || st.physMult.none).toFixed(2)}</span>
          <span>Mult. mágico</span><span>×${st.magicMult.toFixed(2)}</span>
          <span>Chance de crítico</span><span>${Math.round(st.crit * 100)}%</span><span>Dano crítico</span><span>×${st.critMult.toFixed(2)}</span>
          <span>Velocidade de ataque</span><span>×${st.attackSpeed.toFixed(2)}</span>
          <span>Defesa</span><span>${st.defense} (−${Math.round(st.dr * 100)}% dano)</span>
          <span>Regeneração</span><span>${st.hpRegen.toFixed(1)} vida/s · ${st.energyRegen.toFixed(1)} en/s</span>
          <span>Custo de esquiva</span><span>${st.dodgeCost} energia</span>
          <span>Ouro</span><span class="gold">${inv.gold}</span>
        </div></div>
      <div class="box"><h3>Atributos</h3><p class="muted">Pontos disponíveis: <b class="gold">${pts}</b> · Sem classes: combine atributos livremente.</p>
        ${ATTRS.map((a) => `<div class="attr"><div><b>${a.name}</b><small>${a.desc}</small></div><div class="v">${prog.base[a.id]}${gear[a.id] ? ` <i>+${gear[a.id]}</i>` : ''}</div><button class="plus" data-attr="${a.id}" ${pts ? '' : 'disabled'} aria-label="Aumentar ${a.name}">+</button></div>`).join('')}
      </div></div>`;
    this.bindAll(body, '[data-attr]', (el) => { prog.spendAttr(el.dataset.attr); g.save.save(); });
    this.bindAll(body, '[data-eq]', (el) => { this.sel = this.sel === 'eq:' + el.dataset.eq ? null : 'eq:' + el.dataset.eq; this.renderPanel(); });
    const u = body.querySelector('#unequip'); if (u) u.onclick = () => { inv.unequip(this.sel.slice(3)); this.sel = null; this.renderPanel(); };
  }

  pInventory(body, shop = false) {
    const g = this.game, inv = g.inventory;
    const cat = this.invCat || 'all', q = (this.invQuery || '').toLowerCase();
    const match = (it) => !it ? (cat === 'all' && !q) : (cat === 'all' || itemCategory(ITEMS[it.id]) === cat) && (!q || ITEMS[it.id].name.toLowerCase().includes(q));
    const filters = `<div class="invfilter">${INV_CATEGORIES.map(([id, n]) => `<button class="chip ${cat === id ? 'on' : ''}" data-cat="${id}">${n}</button>`).join('')}<input id="invq" placeholder="Buscar item" value="${esc(this.invQuery || '')}" autocomplete="off"></div>`;
    const cells = inv.items.map((it, i) => `<button class="cell ${this.sel === i ? 'sel' : ''} ${match(it) ? '' : 'dim'}" data-i="${i}">${it ? itemIcon(it.id) + (it.qty > 1 ? `<b>${it.qty}</b>` : '') + (it.up ? `<u>+${it.up}</u>` : '') : ''}</button>`).join('');
    const it = typeof this.sel === 'number' ? inv.items[this.sel] : null;
    let actions = '';
    if (it) {
      const t = ITEMS[it.id];
      const a = [];
      if (inv.isEquip(it)) a.push('<button class="btn small primary" data-act="equip">Equipar</button>');
      if (t.type === 'consumable') a.push('<button class="btn small primary" data-act="use">Usar</button>');
      if (t.type === 'mount') a.push(`<button class="btn small primary" data-act="use">${this.game.x3?.mounts?.includes(t.mount) ? 'Já aprendida' : 'Aprender montaria'}</button>`);
      a.push(`<button class="btn small" data-act="move">${this.moveMode ? 'Cancelar mover' : 'Mover'}</button>`);
      if (shop) a.push(`<button class="btn small" data-act="sell">Vender (${inv.sellPrice(it)} ouro)</button>`);
      else if (t.type !== 'quest') a.push('<button class="btn small" data-act="drop">Descartar</button>');
      actions = `<div class="acts">${a.join('')}</div>`;
    }
    body.innerHTML = `<div class="cols"><div><div class="invtop"><span class="gold">${itemIconSmall()} ${inv.gold} ouro</span><span class="muted">${inv.freeSlots()} espaços livres</span><button class="btn small" id="sort">Organizar</button></div>
      ${filters}${this.moveMode ? '<p class="gold">Toque no espaço de destino.</p>' : ''}<div class="grid">${cells}</div></div>
      <div class="box">${it ? this.itemDetail(it, { actions }) : `<h3>Equipados</h3><div class="equip">${EQUIP_SLOTS.map(([s, n]) => `<div class="eslot"><div class="cell">${inv.equipment[s] ? itemIcon(inv.equipment[s].id) : ''}</div>${n}</div>`).join('')}</div><p class="muted">Toque em um item para ver atributos, equipar, usar ou organizar. ${shop ? 'Itens selecionados podem ser vendidos.' : ''}</p>`}</div></div>`;
    this.bindAll(body, '.grid .cell', (el) => {
      const i = +el.dataset.i;
      if (this.moveMode && typeof this.sel === 'number') { inv.move(this.sel, i); this.moveMode = false; this.sel = i; this.renderPanel(); return; }
      this.sel = inv.items[i] ? (this.sel === i ? null : i) : null; this.renderPanel(); g.audio.play('click');
    });
    body.querySelector('#sort').onclick = () => { this.sel = null; inv.sort(); };
    this.bindAll(body, '[data-cat]', (el) => { this.invCat = el.dataset.cat; this.renderPanel(); });
    const iq = body.querySelector('#invq');
    iq.oninput = () => { this.invQuery = iq.value; for (const el of body.querySelectorAll('.grid .cell')) { const it = inv.items[+el.dataset.i]; el.classList.toggle('dim', !match.call(null, it) && !(!it && !iq.value && cat === 'all')); } };
    iq.onkeydown = (e) => e.stopPropagation();
    this.bindAll(body, '[data-act]', (el) => {
      const i = this.sel, a = el.dataset.act;
      if (a === 'equip') { inv.equip(i); this.sel = null; }
      if (a === 'use') { inv.use(i); if (!inv.items[i]) this.sel = null; }
      if (a === 'move') { this.moveMode = !this.moveMode; }
      if (a === 'drop') { const name = inv.displayName(inv.items[i]); this.modal(`Descartar ${name}?`, [['Descartar', () => { inv.discard(i); this.sel = null; this.renderPanel(); }], ['Cancelar', () => {}]]); return; }
      if (a === 'sell') { inv.sell(i); if (!inv.items[i]) this.sel = null; }
      this.renderPanel();
    });
  }

  pSkills(body) {
    const g = this.game, prog = g.progression;
    const bar = prog.skillBar.map((id, i) => `<div class="eslot"><div class="cell">${id ? skillIcon(id) : ''}</div>Espaço ${i + 1}</div>`).join('');
    const list = Object.entries(SKILLS).map(([id, s]) => {
      const rank = prog.skills[id] || 0, c = prog.canLearn(id);
      const req = s.req || {};
      const reqTxt = [`Nível ${(req.level || 1) + rank * 2}`, ...ATTRS.filter((a) => req[a.id]).map((a) => `${a.name} ${req[a.id] + rank * 2}`), ...(s.prereq ? [SKILLS[s.prereq].name] : [])].join(', ');
      const slotBtns = s.kind === 'active' && rank ? [0, 1, 2, 3].map((i) => `<button class="btn small ${prog.skillBar[i] === id ? 'primary' : ''}" data-slot="${i}" data-id="${id}">${i + 1}</button>`).join('') : '';
      return `<div class="sk ${rank ? '' : 'locked'}"><div class="ic">${skillIcon(id, rank ? '#ffd36b' : '#8aa')}</div><div><h4>${s.name}</h4><span class="rk">${s.kind === 'active' ? `Ativa · ${s.cost} energia · ${s.cd}s` : 'Passiva'} · Nível ${rank}/${s.max}</span><p>${s.desc}</p>
        <div class="acts">${rank < s.max ? `<button class="btn small ${c.ok ? 'primary' : ''}" data-learn="${id}" ${c.ok ? '' : 'disabled'}>${rank ? 'Melhorar' : 'Aprender'}</button>` : ''}${slotBtns}</div>
        ${rank < s.max ? `<p class="muted" style="margin-top:4px">Requer: ${reqTxt}${c.ok ? '' : ` — <span style="color:#ff8a80">${c.reason}</span>`}</p>` : ''}</div></div>`;
    }).join('');
    body.innerHTML = `<div class="box" style="margin-bottom:10px"><h3>Pontos de habilidade: <span class="gold">${prog.skillPoints}</span></h3><p class="muted">Habilidades não pertencem a classes. Qualquer combinação é possível — os requisitos dependem dos seus atributos. Use os botões 1–4 para colocar habilidades ativas na barra.</p><div class="barslots">${bar}</div></div><div class="skills">${list}</div>`;
    this.bindAll(body, '[data-learn]', (el) => { prog.learn(el.dataset.learn); this.renderPanel(); });
    this.bindAll(body, '[data-slot]', (el) => { prog.setSlot(+el.dataset.slot, el.dataset.id); this.renderPanel(); g.save.save(); });
  }

  pQuests(body) {
    const g = this.game, q = g.quests;
    const act = [], avail = [], done = [];
    for (const [id, d] of Object.entries(QUESTS)) {
      const s = q.state[id];
      if (s?.st === 'active') act.push(`<div class="qi"><h4>${esc(d.name)}</h4><p>${esc(d.text)}</p>${d.objectives.map((o, i) => `<div class="${s.prog[i] >= q.need(o) ? 'gold' : ''}">• ${esc(q.objectiveText(id, i))}</div>`).join('')}<p class="muted">${q.ready(id) ? `Pronta para entregar a ${esc(g.npcs.nameOf(d.turnIn || d.giver))}` : `Recompensa: ${d.reward.xp} XP${d.reward.gold ? `, ${d.reward.gold} ouro` : ''}${d.reward.items ? ', ' + d.reward.items.map(([it, n]) => ITEMS[it].name + (n > 1 ? ' ×' + n : '')).join(', ') : ''}`}</p>${q.tracked === id ? '<span class="gold">Acompanhando</span>' : `<button class="btn small" data-track="${id}">Acompanhar</button>`}</div>`);
      else if (s?.st === 'complete') done.push(`<div class="qi done"><h4>${esc(d.name)} ✓</h4></div>`);
      else if (q.isAvailable(id)) avail.push(`<div class="qi"><h4>${esc(d.name)}</h4><p class="muted">Disponível com ${esc(g.npcs.nameOf(d.giver))} (${esc(ISLANDS[NPC_ISLAND[d.giver] || 'alvorecer'].name)})</p></div>`);
    }
    body.innerHTML = `<div class="cols"><div class="ql"><h3 style="color:var(--gold)">Em andamento</h3>${act.join('') || '<p class="muted">Nenhuma missão ativa. Procure NPCs com “!” na vila.</p>'}</div><div class="ql"><h3 style="color:var(--gold)">Disponíveis</h3>${avail.join('') || '<p class="muted">Nenhuma no momento.</p>'}<h3 style="color:var(--gold)">Concluídas</h3>${done.join('') || '<p class="muted">—</p>'}</div></div>`;
    this.bindAll(body, '[data-track]', (el) => { q.tracked = el.dataset.track; this.updateTracker(); this.renderPanel(); });
  }

  pMap(body) {
    const g = this.game, w = g.world, isl = regionIsland(w.id);
    const dg = w.isDungeon ? DUNGEONS[w.id] : null;
    const prog = g.quests.islandProgress(isl);
    const islands = Object.entries(ISLANDS).filter(([, I]) => !I.sea).map(([id, I]) => { const pr = g.quests.islandProgress(id); const v = (g.state.visited || []).includes(id); return `<div class="isl ${id === isl ? 'on' : ''}"><b>${esc(I.name)}</b><small>Nível ${I.level} · ${v ? `${pr.found}/${pr.total} locais${(g.state.mapRewards || []).includes(id) ? ' · ✓ explorada' : ''}` : 'não visitada'}</small></div>`; }).join('');
    const env = g.env;
    body.innerHTML = `<div class="cols mapcols"><div class="mapwrap"><canvas width="512" height="512" id="bigmap"></canvas><div id="pins"></div></div>
      <div class="box"><h3>${esc(dg ? dg.name : ISLANDS[isl].name)}</h3><p class="muted">${esc(dg ? `Masmorra · nível ${dg.level}` : ISLANDS[isl].desc)}</p>
      ${dg ? '' : `<p>Locais descobertos: <b class="gold">${prog.found}/${prog.total}</b></p><p class="muted">Descubra todos os locais da ilha para ganhar a recompensa de exploração (${ISLANDS[isl].mapReward.xp} XP + itens).</p>`}
      <p class="muted">${env ? `Hora: ${env.timeLabel} · ${env.night > 0.5 ? 'Noite' : 'Dia'} · ${WEATHER_NAMES[env.weather] || ''}` : ''}</p>
      <h3>Arquipélago</h3><div class="isls">${islands}</div><p class="muted">Viaje pelos barqueiros nos portos (Ivo, Maren, Brask, Sael e a Capitã Elara em Eldoria).</p></div></div>`;
    const c = body.querySelector('#bigmap'), ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false; ctx.drawImage(w.mapCanvas, 0, 0, 512, 512);
    const pins = [];
    const pos = (x, z) => { const [mx, my] = w.worldToMap(x, z, 100); return `left:${mx}%;top:${my}%`; };
    for (const [id, L] of Object.entries(LOCATIONS)) {
      if (dg || L.island !== isl) continue;
      const known = g.state.discovered.includes(id);
      if (L.secret && !known) continue;
      pins.push(`<div class="pin ${L.secret ? 's' : known ? '' : 'u'}" style="${pos(L.x, L.z)}">${esc(known ? L.name : '???')}</div>`);
    }
    for (const t of g.quests.targets()) pins.push(`<div class="pin q" style="${pos(t.x, t.z + 5)}">★</div>`);
    for (const n of g.npcs.list) if (n.markerState()) pins.push(`<div class="pin q" style="${pos(n.pos.x, n.pos.z - 6)}">${n.markerState()}</div>`);
    const et = g.worldEvents?.target(); if (et) pins.push(`<div class="pin ev" style="${pos(et.x, et.z)}">⚑ ${esc(et.label)}</div>`);
    for (const r of g.net.remotes.values()) if (r.inRegion) pins.push(`<div class="pin r" style="${pos(r.pos.x, r.pos.z)}">● ${esc(r.name)}</div>`);
    pins.push(`<div class="pin" style="${pos(g.player.pos.x, g.player.pos.z)};color:#fff;font-size:18px">▲</div>`);
    body.querySelector('#pins').innerHTML = pins.join('');
  }

  pOnline(body) {
    const g = this.game, net = g.net;
    const stTxt = { [NET_STATUS.OFFLINE]: 'Offline (modo single-player)', [NET_STATUS.CONNECTING]: 'Conectando…', [NET_STATUS.ONLINE]: net.playing ? `Online · ${net.remotes.size} jogador(es) nesta região` : 'Conectado (sem personagem online)', [NET_STATUS.ERROR]: 'Erro de conexão' }[net.status];
    const ch = this.chatCh || 'geral';
    const chans = [['geral', 'Geral'], ['grupo', 'Grupo'], ['guilda', 'Guilda'], ['privado', 'Privado']];
    body.innerHTML = `<div class="cols"><div class="box"><h3>Servidor</h3>
      <p>Status: <span class="netst ${net.status}">${stTxt}</span></p>${net.lastError ? `<p class="muted" style="color:#ff8a80">${esc(net.lastError)}</p>` : ''}
      ${net.playing ? `<p>Conta: <b>${esc(net.user || '')}</b> · Personagem online</p>` : g.save.slot === ONLINE_SLOT ? '' : '<p class="muted">Você está jogando com um personagem OFFLINE (salvo neste navegador). Para jogar com outras pessoas, volte ao título e escolha <b>Jogar online</b>: o personagem online fica guardado no servidor.</p>'}
      <p class="muted">Este jogo não inventa jogadores: sem um servidor real você joga sozinho. Todos os jogadores conectados ao MESMO servidor (computador, Android ou iPhone) se veem quando estão na mesma ilha. O servidor está na pasta <b>server/</b> do projeto.</p>
      <p class="muted">Comandos: /w Nome mensagem · /grupo convidar Nome · /guilda criar Nome · /troca Nome</p></div>
      <div class="box"><h3>Chat</h3><div class="chans">${chans.map(([id, n]) => `<button class="chip ${ch === id ? 'on' : ''}" data-ch="${id}">${n}</button>`).join('')}</div>
      <div class="chatlog" id="chatlog">${this.chat.filter((c) => !c.ch || ch === 'geral' || c.ch === ch).map((c) => `<div class="${c.cls} ch-${c.ch || 'sys'}">${c.ch && c.ch !== 'geral' ? `<i>[${c.ch}${c.to ? ' → ' + esc(c.to) : ''}]</i> ` : ''}${c.from ? `<b>${esc(c.from)}:</b> ` : ''}${esc(c.msg)}</div>`).join('') || '<div class="sys">Nenhuma mensagem.</div>'}</div>
      <form class="chatin" id="chatform">${ch === 'privado' ? `<input id="chat-to" style="max-width:110px" placeholder="Para" value="${esc(this.chatTo || '')}" autocomplete="off">` : ''}<input id="chat-in" maxlength="200" placeholder="${net.playing ? 'Digite uma mensagem' : 'Offline — entre online para conversar'}" autocomplete="off"><button class="btn small">Enviar</button></form></div></div>`;
    const log = body.querySelector('#chatlog'); log.scrollTop = log.scrollHeight;
    this.bindAll(body, '[data-ch]', (el) => { this.chatCh = el.dataset.ch; this.renderPanel(); });
    for (const i of body.querySelectorAll('input')) i.onkeydown = (e) => e.stopPropagation();
    body.querySelector('#chatform').onsubmit = (e) => {
      e.preventDefault();
      const inp = body.querySelector('#chat-in'), msg = inp.value.trim(); if (!msg) return;
      inp.value = '';
      if (msg.startsWith('/')) return this.chatCommand(msg);
      const to = body.querySelector('#chat-to')?.value.trim(); if (to) this.chatTo = to;
      if (ch === 'privado' && !to) { this.chatSystem('Informe o destinatário.'); return; }
      if (net.sendChat(msg, ch, to)) return;
      this.chatSystem('Você está offline: a mensagem não foi enviada a ninguém.');
    };
  }
  chatCommand(msg) {
    const net = this.game.net;
    const [cmd, ...rest] = msg.slice(1).split(' ');
    if (!net.playing) { this.chatSystem('Este recurso requer um personagem online.'); return; }
    if (cmd === 'w' || cmd === 'p') { net.sendChat(rest.slice(1).join(' '), 'privado', rest[0]); return; }
    if (cmd === 'grupo') { const op = { convidar: 'invite', aceitar: 'accept', sair: 'leave', expulsar: 'kick' }[rest[0]]; if (!op) return this.chatSystem('Use /grupo convidar|aceitar|sair|expulsar Nome'); net.command('party', { op, target: rest.slice(1).join(' ') }); return; }
    if (cmd === 'guilda') { const op = { criar: 'create', convidar: 'invite', aceitar: 'accept', sair: 'leave', expulsar: 'kick', promover: 'promote' }[rest[0]]; if (!op) return this.chatSystem('Use /guilda criar|convidar|aceitar|sair|expulsar|promover'); net.command('guild', { op, name: rest.slice(1).join(' '), target: rest.slice(1).join(' ') }); return; }
    if (cmd === 'troca') { net.command('trade', { op: 'request', target: rest.join(' ') }); return; }
    this.chatSystem('Comando desconhecido.');
  }
  chatSystem(msg) { this.chat.push({ msg, cls: 'sys' }); if (this.chat.length > 120) this.chat.shift(); if (this.panelOpen && this.tab === 'online') this.renderPanel(); this.log(msg); }
  chatMessage(from, msg, ch = 'geral', to) { this.chat.push({ from, msg, ch, to, cls: from === this.game.save.data.slots[this.game.save.slot]?.name ? 'me' : '' }); if (this.chat.length > 120) this.chat.shift(); if (this.panelOpen && this.tab === 'online') this.renderPanel(); else this.log(`${ch !== 'geral' ? `[${ch}] ` : ''}${from}: ${msg}`); }

  // ---------------- CONTA ONLINE ----------------
  openAccount() {
    this.showScreen('account'); this.renderAccount();
    const g = this.game, net = g.net;
    if (this.homeServer === undefined) {
      this.homeServer = 'checking'; this.renderAccount();
      detectHomeServer().then((u) => { this.homeServer = u; if (u && !net.online && net.status !== NET_STATUS.CONNECTING) this.connectTo(u); else this.renderAccount(); });
    } else if (this.homeServer && this.homeServer !== 'checking' && !net.online && net.status !== NET_STATUS.CONNECTING) this.connectTo(this.homeServer);
  }
  connectTo(u) {
    const g = this.game, net = g.net;
    net.connect(u); this.renderAccount();
    // servidor grátis "cochila" sem tráfego HTTP: enquanto há alguém jogando, um sinal leve a cada 4 min o mantém acordado
    if (!this._keepAwake) this._keepAwake = setInterval(() => { if (net.online && this.homeServer && this.homeServer !== 'checking') fetch('/health', { cache: 'no-store' }).catch(() => {}); }, 240000);
    const iv = setInterval(() => { if (net.status !== NET_STATUS.CONNECTING) { clearInterval(iv); this.accountChanged(); } }, 300);
  }
  accountChanged() { if (!$('#account').classList.contains('hidden')) this.renderAccount(); }
  accountMsg(msg) { this.accMsg = msg; this.accountChanged(); if (this.game.running) this.toast(msg, 'red'); }
  renderAccount() {
    const g = this.game, net = g.net, b = $('#acc-body');
    const url = net.url || g.save.settings.server || '';
    let html = '';
    if (!net.online) {
      const hs = this.homeServer, conn = net.status === NET_STATUS.CONNECTING;
      const manual = `<div class="row"><input id="acc-url" placeholder="wss://endereço ou ws://IP:8080" value="${esc(url)}"><button class="btn" id="acc-conn">${conn ? 'Conectando…' : 'Conectar'}</button></div>`;
      if (hs === 'checking') html = `<p class="gold">Procurando o servidor… (se ele estava dormindo, pode levar até 1 minuto para acordar)</p>`;
      else if (hs) html = `<p>Servidor oficial: <b>${esc(location.host)}</b></p>
        <div class="row"><button class="btn primary" id="acc-home">${conn ? 'Conectando…' : 'Conectar ao servidor oficial'}</button></div>
        <details><summary class="muted">Outro servidor (avançado)</summary>${manual}</details>`;
      else html = `<p>O modo online funciona abrindo o jogo <b>pelo endereço do servidor</b>${OFFICIAL_SITE ? ':' : '.'}</p>
        ${OFFICIAL_SITE ? `<p><a class="btn primary" href="${esc(OFFICIAL_SITE)}" target="_blank" rel="noopener">Abrir o Aethra online</a></p><p class="muted">Endereço: <b>${esc(OFFICIAL_SITE.replace(/^https?:\/\//, ''))}</b></p>` : ''}
        <p class="muted">Dentro do Claude (link do artefato) o navegador bloqueia conexões com servidores externos, então aqui o jogo funciona só offline.</p>
        <details><summary class="muted">Conectar a outro servidor (avançado)</summary>${manual}</details>`;
      html += net.lastError ? `<p style="color:#ff8a80">${esc(net.lastError)}</p>` : '';
    } else if (!net.user) {
      html = `<p>Conectado a <b>${esc(net.url)}</b>.</p>
        <div class="row"><input id="acc-user" placeholder="Usuário" autocomplete="username" maxlength="16"></div>
        <div class="row"><input id="acc-pass" type="password" placeholder="Senha (mín. 6)" autocomplete="current-password" maxlength="72"></div>
        <div class="row"><button class="btn primary" id="acc-login">Entrar</button><button class="btn" id="acc-reg">Criar conta</button><button class="btn ghost" id="acc-disc">Desconectar</button></div>
        <p class="muted">Sua senha é guardada no servidor apenas embaralhada (hash scrypt). ${/^wss:/.test(net.url || '') ? 'Conexão protegida (wss://).' : 'Atenção: conexão sem cadeado (ws://) — use só na sua rede de casa.'}</p>`;
    } else {
      const cards = net.chars.map((c) => `<div class="slotcard"><div><h3>${esc(c.name)}</h3><p>Nível ${c.level} · ${esc((ISLANDS[c.region] || DUNGEONS[c.region] || {}).name || '')}</p>${c.guild ? `<p>‹${esc(c.guild)}›</p>` : ''}</div><div class="row"><button class="btn primary" data-oplay="${c.id}">Jogar</button><button class="btn ghost" data-odel="${c.id}">Excluir</button></div></div>`);
      for (let i = net.chars.length; i < net.maxChars; i++) cards.push(`<button class="slotcard empty" data-onew="1"><h3>+ Criar personagem online</h3><p>Espaço ${i + 1}</p></button>`);
      html = `<p>Conta <b>${esc(net.user)}</b> · ${esc(net.url)} <button class="btn small ghost" id="acc-out">Sair da conta</button></p><div id="oslots">${cards.join('')}</div>`;
    }
    b.innerHTML = html + (this.accMsg ? `<p class="gold">${esc(this.accMsg)}</p>` : '');
    this.accMsg = '';
    for (const i of b.querySelectorAll('input')) i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') b.querySelector('#acc-login, #acc-conn')?.click(); };
    const on = (id, fn) => { const el = b.querySelector(id); if (el) el.onclick = fn; };
    on('#acc-conn', () => { const u = b.querySelector('#acc-url').value.trim(); g.save.settings.server = u; g.save.saveSettings(); this.connectTo(u); });
    on('#acc-home', () => this.connectTo(this.homeServer));
    on('#acc-login', () => net.login(b.querySelector('#acc-user').value.trim(), b.querySelector('#acc-pass').value));
    on('#acc-reg', () => net.login(b.querySelector('#acc-user').value.trim(), b.querySelector('#acc-pass').value, true));
    on('#acc-disc', () => { net.disconnect(); this.renderAccount(); });
    on('#acc-out', () => { net.logout(); this.renderAccount(); });
    this.bindAll(b, '[data-oplay]', (el) => { g.audio.play('click'); net.playChar(el.dataset.oplay); });
    this.bindAll(b, '[data-onew]', () => this.openCreate(ONLINE_SLOT, true));
    this.bindAll(b, '[data-odel]', (el) => { const c = net.chars.find((x) => x.id === el.dataset.odel); this.modal(`Excluir ${c.name} do servidor? Esta ação não pode ser desfeita.`, [['Excluir', () => net.send({ t: 'charDelete', id: c.id })], ['Cancelar', () => {}]]); });
  }

  // ---------------- SOCIAL: grupo, guilda, troca e mercado ----------------
  socialChanged() { if (this.panelOpen && (this.tab === 'social' || this.tab === 'trade')) this.renderPanel(); }
  partyHud(P) {
    const el = $('#partyhud');
    if (!P) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.innerHTML = P.members.filter((m) => m.name !== this.game.save.data.slots[this.game.save.slot]?.name).map((m) => `<div class="pm ${m.online ? '' : 'off'}"><b>${esc(m.name)}</b> <small>Nv ${m.lvl}${m.region && m.region !== this.game.world.id ? ' · ' + esc((ISLANDS[m.region] || DUNGEONS[m.region] || {}).name || '') : ''}</small><i><u style="width:${m.hp != null ? Math.max(0, Math.min(100, (m.hp / (m.mhp || 1)) * 100)) : 0}%"></u></i></div>`).join('');
  }
  showInvite(m) {
    const net = this.game.net;
    const txt = m.kind === 'party' ? `${m.from} convidou você para um grupo.` : m.kind === 'guild' ? `${m.from} convidou você para a guilda ${m.guild}.` : `${m.from} quer negociar com você.`;
    const t = m.kind === 'party' ? 'party' : m.kind === 'guild' ? 'guild' : 'trade';
    this.modal(txt, [['Aceitar', () => net.command(t, { op: 'accept' })], ['Recusar', () => { if (t === 'party') net.command('party', { op: 'decline' }); }]]);
  }
  pSocial(body) {
    const g = this.game, net = g.net;
    if (!net.playing) { body.innerHTML = '<div class="box"><h3>Social</h3><p class="muted">Grupos, guildas, troca e mercado funcionam apenas com um personagem online conectado a um servidor real (título → Jogar online). Nada aqui é simulado.</p></div>'; return; }
    const P = net.party, G = net.guild, me = g.save.data.slots[g.save.slot]?.name;
    const near = [...net.remotes.values()].map((r) => `<div class="near"><b>${esc(r.name)}</b> <small>Nv ${r.lvl}</small><button class="btn small" data-pinv="${esc(r.name)}">Grupo</button><button class="btn small" data-trade="${esc(r.name)}">Trocar</button>${G ? `<button class="btn small" data-ginv="${esc(r.name)}">Guilda</button>` : ''}</div>`).join('') || '<p class="muted">Nenhum jogador nesta região.</p>';
    const myRank = G?.members.find((m) => m.name === me)?.rank;
    const market = net.market.map((l) => `<div class="shoprow"><div class="cell">${itemIcon(l.item.id)}${l.item.qty > 1 ? `<b>${l.item.qty}</b>` : ''}</div><div><b style="color:${RARITY[l.item.rarity || ITEMS[l.item.id].rarity].color}">${esc(ITEMS[l.item.id].name)}${l.item.up ? ' +' + l.item.up : ''}</b><small>${esc(l.seller)}</small></div>${l.mine ? `<button class="btn small" data-mcancel="${l.id}">Retirar</button>` : `<button class="btn small primary" data-mbuy="${l.id}" ${g.inventory.gold >= l.price ? '' : 'disabled'}>${l.price} ouro</button>`}</div>`).join('') || '<p class="muted">Nenhum anúncio. Toque em Atualizar.</p>';
    const sellable = g.inventory.items.map((it, i) => (it && ITEMS[it.id].type !== 'quest' ? `<option value="${it.uid}">${esc(ITEMS[it.id].name)}${it.qty > 1 ? ' ×' + it.qty : ''}${it.up ? ' +' + it.up : ''}</option>` : '')).join('');
    body.innerHTML = `<div class="cols social"><div>
      <div class="box"><h3>Grupo ${P ? `(${P.members.length}/5)` : ''}</h3>${P ? P.members.map((m) => `<div class="near"><b>${esc(m.name)}</b> <small>Nv ${m.lvl} ${m.charId === P.leader ? '· líder' : ''}${m.online ? '' : ' · offline'}</small></div>`).join('') + '<button class="btn small" id="pleave">Sair do grupo</button>' : '<p class="muted">Convide jogadores próximos. Membros perto dividem experiência e entram juntos nas masmorras.</p>'}</div>
      <div class="box"><h3>Jogadores na região</h3>${near}<div class="row"><input id="sname" placeholder="Nome do jogador"><button class="btn small" id="sinv">Convidar</button></div></div>
      <div class="box"><h3>Guilda</h3>${G ? `<p><b class="gold">${esc(G.name)}</b> · ${G.members.length} membros</p><p class="muted">${esc(G.motd)}</p>${G.members.map((m) => `<div class="near"><b>${esc(m.name)}</b> <small>${m.rank} · Nv ${m.lvl} ${m.online ? '· online' : ''}</small>${myRank === 'lider' && m.name !== me ? `<button class="btn small" data-gprom="${esc(m.name)}">${m.rank === 'oficial' ? 'Rebaixar' : 'Promover'}</button><button class="btn small" data-gkick="${esc(m.name)}">Expulsar</button>` : ''}</div>`).join('')}<button class="btn small" id="gleave">Sair da guilda</button>` : `<p class="muted">Crie uma guilda (500 ouro) ou aceite um convite. Guildas ficam salvas no servidor.</p><div class="row"><input id="gname" placeholder="Nome da guilda" maxlength="20"><button class="btn small primary" id="gcreate">Fundar</button></div>`}</div>
      </div><div class="box"><h3>Mercado</h3><p class="muted">Os itens anunciados ficam guardados no servidor até a venda (taxa de 5%).</p><button class="btn small" id="mref">Atualizar</button>${market}
      <h4>Anunciar</h4><div class="row"><select id="msel">${sellable}</select><input id="mqty" type="number" min="1" value="1" style="max-width:70px"><input id="mprice" type="number" min="1" placeholder="Preço" style="max-width:110px"><button class="btn small primary" id="msell">Anunciar</button></div></div></div>`;
    for (const i of body.querySelectorAll('input')) i.onkeydown = (e) => e.stopPropagation();
    const on = (id, fn) => { const el = body.querySelector(id); if (el) el.onclick = fn; };
    this.bindAll(body, '[data-pinv]', (el) => net.command('party', { op: 'invite', target: el.dataset.pinv }));
    this.bindAll(body, '[data-ginv]', (el) => net.command('guild', { op: 'invite', target: el.dataset.ginv }));
    this.bindAll(body, '[data-trade]', (el) => net.command('trade', { op: 'request', target: el.dataset.trade }));
    this.bindAll(body, '[data-gkick]', (el) => net.command('guild', { op: 'kick', target: el.dataset.gkick }));
    this.bindAll(body, '[data-gprom]', (el) => net.command('guild', { op: G.members.find((m) => m.name === el.dataset.gprom)?.rank === 'oficial' ? 'demote' : 'promote', target: el.dataset.gprom }));
    this.bindAll(body, '[data-mbuy]', (el) => net.marketCmd('buy', { id: el.dataset.mbuy }));
    this.bindAll(body, '[data-mcancel]', (el) => net.marketCmd('cancel', { id: el.dataset.mcancel }));
    on('#sinv', () => net.command('party', { op: 'invite', target: body.querySelector('#sname').value.trim() }));
    on('#pleave', () => net.command('party', { op: 'leave' }));
    on('#gleave', () => this.modal('Sair da guilda?', [['Sair', () => net.command('guild', { op: 'leave' })], ['Cancelar', () => {}]]));
    on('#gcreate', () => net.command('guild', { op: 'create', name: body.querySelector('#gname').value.trim() }));
    on('#mref', () => net.marketCmd('list'));
    on('#msell', () => { const uid = body.querySelector('#msel').value, price = +body.querySelector('#mprice').value, qty = +body.querySelector('#mqty').value || 1; if (!uid || !(price > 0)) return this.toast('Escolha o item e o preço', 'red'); net.marketCmd('sell', { uid, qty, price }); });
  }
  openTrade() { if (this.tab !== 'trade' || !this.panelOpen) { this.tradeSel = []; this.tradeGold = 0; this.openPanel('trade'); } else this.renderPanel(); }
  pTrade(body) {
    const g = this.game, net = g.net, T = net.trade;
    if (!T) { body.innerHTML = '<p class="muted">Nenhuma troca em andamento.</p>'; return; }
    const mine = T.view[T.me], theirs = T.view[T.me === 'a' ? 'b' : 'a'];
    const list = (side) => side.items.map((it) => `<div class="cell" title="${esc(ITEMS[it.id].name)}">${itemIcon(it.id)}${it.qty > 1 ? `<b>${it.qty}</b>` : ''}${it.up ? `<u>+${it.up}</u>` : ''}</div>`).join('') || '<span class="muted">—</span>';
    const inv = g.inventory.items.map((it, i) => (it && ITEMS[it.id].type !== 'quest' ? `<button class="cell ${this.tradeSel.includes(it.uid) ? 'sel' : ''}" data-tsel="${it.uid}" title="${esc(ITEMS[it.id].name)}">${itemIcon(it.id)}${it.qty > 1 ? `<b>${it.qty}</b>` : ''}</button>` : '')).join('');
    body.innerHTML = `<div class="cols"><div class="box"><h3>Sua oferta ${mine.lock ? '🔒' : ''}${mine.ok ? ' ✓' : ''}</h3><div class="grid tgrid">${list(mine)}</div><p class="gold">${mine.gold} ouro</p>
      <h4>Seu inventário (toque para incluir)</h4><div class="grid tgrid">${inv}</div><div class="row"><input id="tgold" type="number" min="0" value="${this.tradeGold || 0}" style="max-width:120px"> ouro <button class="btn small" id="toffer" ${mine.lock ? 'disabled' : ''}>Atualizar oferta</button></div></div>
      <div class="box"><h3>Oferta de ${esc(theirs.name)} ${theirs.lock ? '🔒' : ''}${theirs.ok ? ' ✓' : ''}</h3><div class="grid tgrid">${list(theirs)}</div><p class="gold">${theirs.gold} ouro</p>
      <p class="muted">1) Os dois travam a oferta. 2) Os dois confirmam. Qualquer mudança desfaz as confirmações. A troca é executada pelo servidor, tudo ou nada.</p>
      <div class="row"><button class="btn" id="tlock" ${mine.lock ? 'disabled' : ''}>Travar</button><button class="btn primary" id="tconf" ${mine.lock && theirs.lock && !mine.ok ? '' : 'disabled'}>Confirmar</button><button class="btn ghost" id="tcancel">Cancelar</button></div></div></div>`;
    for (const i of body.querySelectorAll('input')) i.onkeydown = (e) => e.stopPropagation();
    this.bindAll(body, '[data-tsel]', (el) => { const u = el.dataset.tsel; this.tradeSel = this.tradeSel.includes(u) ? this.tradeSel.filter((x) => x !== u) : [...this.tradeSel, u].slice(0, 8); this.renderPanel(); });
    body.querySelector('#toffer').onclick = () => { this.tradeGold = Math.max(0, +body.querySelector('#tgold').value || 0); net.tradeOffer(this.tradeSel.map((u) => [u, g.inventory.items.find((x) => x && x.uid === u)?.qty || 1]), this.tradeGold); };
    body.querySelector('#tlock').onclick = () => net.tradeCmd('lock');
    body.querySelector('#tconf').onclick = () => net.tradeCmd('confirm');
    body.querySelector('#tcancel').onclick = () => net.tradeCmd('cancel');
  }

  pSettings(body) {
    const g = this.game, s = g.save.settings;
    const tog = (k, label, sub = '') => `<div class="set"><label>${label}<small>${sub}</small></label><button class="toggle ${s[k] ? 'on' : ''}" data-tog="${k}" aria-label="${label}"></button></div>`;
    const rng = (k, label, min, max, step, sub = '') => `<div class="set"><label>${label} <b class="gold" id="v-${k}">${(+s[k]).toFixed(step < 1 ? 2 : 0)}</b><small>${sub}</small></label><input type="range" data-rng="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"></div>`;
    body.innerHTML = `<div class="cols"><div class="box"><h3>Gráficos e desempenho</h3>
      <div class="set"><label>Qualidade<small>Automático detecta celulares e ajusta</small></label><select id="q">${[['auto', 'Automático'], ['baixo', 'Baixa'], ['medio', 'Média'], ['alto', 'Alta']].map(([v, n]) => `<option value="${v}" ${s.quality === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="set"><label>Limite de FPS<small>Menos FPS = menos calor e bateria. Navegador entregando: ${Math.round(1000 / (g.rafDt || 16.7))} Hz</small></label><select id="fpscap">${[[0, 'Sem limite (taxa da tela)'], [30, '30 FPS'], [45, '45 FPS'], [60, '60 FPS'], [90, '90 FPS'], [120, '120 FPS'], [144, '144 FPS']].map(([v, n]) => `<option value="${v}" ${(+s.fpsCap || 0) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      ${rng('resScale', 'Resolução', 0.5, 1, 0.05, 'Menor = mais rápido')}
      ${tog('autoRes', 'Resolução adaptável', 'Reduz a resolução se o FPS cair')}
      ${tog('shadows', 'Sombras')}
      ${rng('density', 'Densidade de vegetação', 0.2, 1, 0.1)}
      ${tog('fps', 'Mostrar FPS')}
      ${tog('damageNumbers', 'Números de dano')}
      ${tog('noPranks', 'Recusar Tinta Branca', 'Outros jogadores não conseguem te cegar com o Pincel')}
      <h3 style="margin-top:12px">Áudio</h3>${rng('sfx', 'Efeitos', 0, 1, 0.05)}${rng('music', 'Música', 0, 1, 0.05)}</div>
      <div class="box"><h3>Controles</h3>${rng('sensitivity', 'Sensibilidade da câmera', 0.3, 2.5, 0.1)}${tog('invertY', 'Inverter eixo vertical')}${tog('autoCam', 'Câmera automática (toque)', 'Alinha atrás do personagem ao andar')}${tog('autoRun', 'Correr por padrão (teclado)', 'Shift passa a andar')}${tog('pointerLock', 'Travar mouse ao clicar', 'Controle a câmera movendo o mouse')}${tog('joyFixed', 'Travar joystick (toque)', 'O joystick fica fixo no canto inferior esquerdo, sempre visível')}
      <button class="btn small" id="ctrl" style="margin-top:8px">Ver controles</button>
      <h3 style="margin-top:12px">Progresso</h3>
      <p class="muted">${g.save.available ? 'Salvamento automático no navegador ativo.' : 'Este navegador bloqueou o armazenamento: o progresso não será mantido ao fechar. Use o código de exportação.'}</p>
      <div class="row" style="flex-wrap:wrap">${g.running ? '<button class="btn small" id="savenow">Salvar agora</button>' : ''}<button class="btn small" id="exp">Copiar código de save</button></div>
      <textarea class="code" id="code" placeholder="Cole aqui um código de save para importar"></textarea>
      <div class="row"><button class="btn small" id="imp">Importar código</button>${g.running ? '<button class="btn small" id="quit">Sair para o menu</button>' : ''}</div></div></div>`;
    this.bindAll(body, '[data-tog]', (el) => { s[el.dataset.tog] = !s[el.dataset.tog]; g.applySettings(); g.save.saveSettings(); if (el.dataset.tog === 'noPranks' && g.net?.isShared?.()) g.net.send({ t: 'prefs', noPranks: !!s.noPranks }); this.renderPanel(); });
    for (const el of body.querySelectorAll('[data-rng]')) el.addEventListener('input', () => { const k = el.dataset.rng; s[k] = +el.value; body.querySelector('#v-' + k).textContent = (+el.value).toFixed(+el.step < 1 ? 2 : 0); g.applySettings(); });
    for (const el of body.querySelectorAll('[data-rng]')) el.addEventListener('change', () => g.save.saveSettings());
    body.querySelector('#fpscap').onchange = (e) => { s.fpsCap = +e.target.value; g.lastDraw = 0; const hz = Math.round(1000 / (g.rafDt || 16.7)); g.save.saveSettings(); this.toast(s.fpsCap > hz + 2 ? `Limite ${s.fpsCap}, mas o navegador/sistema entrega só ${hz} Hz agora` : s.fpsCap ? `FPS limitado a ${s.fpsCap}` : `FPS sem limite (navegador: ${hz} Hz)`); };
    body.querySelector('#q').onchange = (e) => { s.quality = e.target.value; g.applySettings(true); g.save.saveSettings(); };
    body.querySelector('#ctrl').onclick = () => this.modal(CONTROLS_TEXT, [['Fechar', () => {}]]);
    const sv = body.querySelector('#savenow'); if (sv) sv.onclick = () => { g.save.save(); this.toast('Jogo salvo'); };
    body.querySelector('#exp').onclick = async () => {
      if (g.running) g.save.save();
      const code = g.save.exportCode();
      body.querySelector('#code').value = code;
      try { await navigator.clipboard.writeText(code); this.toast('Código copiado'); } catch (_) { this.toast('Copie o código na caixa de texto'); body.querySelector('#code').select(); }
    };
    body.querySelector('#imp').onclick = () => {
      try { g.save.importCode(body.querySelector('#code').value); this.toast('Save importado'); if (g.running) g.quitToMenu(); else this.renderSlots(); this.closePanel(); }
      catch (e) { this.toast('Código inválido', 'red'); }
    };
    const q = body.querySelector('#quit'); if (q) q.onclick = () => { this.closePanel(); g.quitToMenu(); };
  }

  // ---------------- LOJA E FORJA ----------------
  openShop() { this.openPanel('shop'); }
  openCraft(station) { this.station = station; this.craftSel = null; this.openPanel('craft'); }
  openTravel() { this.openPanel('travel'); }
  profBar(id) {
    const d = this.game.prof.data[id], need = profXpToNext(d.lvl);
    return `<div class="pbar"><i style="width:${d.lvl >= PROF_MAX ? 100 : Math.min(100, (d.xp / need) * 100)}%"></i><span>Nv ${d.lvl}${d.lvl >= PROF_MAX ? ' (máx.)' : ` · ${d.xp}/${need}`}</span></div>`;
  }
  pProfs(body) {
    const g = this.game;
    const row = (id) => { const P = PROFESSIONS[id]; return `<div class="prof"><div><b>${esc(P.name)}</b><small>${esc(P.desc)}</small></div>${this.profBar(id)}</div>`; };
    const ids = Object.keys(PROFESSIONS);
    const nodes = Object.values(NODES).map((n) => `<li class="${g.prof.level(n.prof) >= n.lvl ? '' : 'muted'}">${esc(n.name)} — ${esc(PROFESSIONS[n.prof].name)} ${n.lvl}</li>`).join('');
    body.innerHTML = `<div class="cols"><div class="box"><h3>Coleta</h3>${ids.filter((i) => PROFESSIONS[i].kind === 'coleta').map(row).join('')}<h3 style="margin-top:12px">Produção</h3>${ids.filter((i) => PROFESSIONS[i].kind === 'producao').map(row).join('')}</div>
      <div class="box"><h3>Como evoluir</h3><p class="muted">Colete recursos no mundo (tecla E / botão Usar) e produza itens nas estações: Bigorna (Ferraria), Alambique (Alquimia), Bancada (Carpintaria) e Fogueira (Culinária). Cada ilha tem estações e recursos próprios. Níveis altos liberam recursos raros e chance de qualidade superior.</p><h3>Recursos</h3><ul class="nodes">${nodes}</ul></div></div>`;
  }
  pCraft(body) {
    const g = this.game, st = this.station, prof = STATIONS[st].prof, inv = g.inventory;
    const list = g.prof.recipesFor(st);
    const sel = this.craftSel || list.find(([id]) => g.prof.canCraft(id).ok)?.[0] || list[0]?.[0];
    const r = RECIPES[sel];
    const rows = list.map(([id, rc]) => { const c = g.prof.canCraft(id), locked = g.prof.level(prof) < rc.lvl; return `<button class="rec ${id === sel ? 'sel' : ''} ${locked ? 'locked' : c.ok ? 'ok' : ''}" data-rec="${id}"><span class="cell">${itemIcon(rc.out[0])}</span><span><b style="color:${RARITY[ITEMS[rc.out[0]].rarity].color}">${esc(ITEMS[rc.out[0]].name)}${rc.out[1] > 1 ? ` ×${rc.out[1]}` : ''}</b><small>${locked ? `Requer nível ${rc.lvl}` : c.ok ? 'Pode produzir' : esc(c.why)}</small></span></button>`; }).join('');
    const c = r ? g.prof.canCraft(sel) : { ok: false };
    const det = r ? `<h3>${esc(ITEMS[r.out[0]].name)}</h3><p class="muted">${esc(ITEMS[r.out[0]].desc || '')}</p><h4>Ingredientes</h4>${r.in.map(([it, n]) => { const have = inv.count(it); return `<div class="ing ${have >= n ? 'ok' : 'no'}"><span class="cell sm">${itemIcon(it)}</span>${esc(ITEMS[it].name)} <b>${have}/${n}</b></div>`; }).join('')}<p>Nível exigido: ${esc(PROFESSIONS[prof].name)} ${r.lvl} · +${r.xp} XP de profissão</p><div class="acts"><button class="btn primary" id="docraft" ${c.ok ? '' : 'disabled'}>Produzir</button></div>${c.ok ? '' : `<p style="color:#ff8a80">${esc(c.why)}</p>`}` : '<p class="muted">Sem receitas.</p>';
    body.innerHTML = `<div class="cols"><div><div class="box"><h3>${esc(PROFESSIONS[prof].name)}</h3>${this.profBar(prof)}</div><div class="recs">${rows}</div></div><div class="box">${det}</div></div>`;
    this.bindAll(body, '[data-rec]', (el) => { this.craftSel = el.dataset.rec; this.renderPanel(); g.audio.play('click'); });
    const b = body.querySelector('#docraft'); if (b) b.onclick = async () => { b.disabled = true; await g.prof.craft(sel, st); this.renderPanel(); };
  }
  pTravel(body) {
    const g = this.game, cur = regionIsland(g.world.id);
    const cards = Object.entries(ISLANDS).filter(([, I]) => !I.sea).map(([id, I]) => {
      const c = g.canTravel(id), here = id === cur;
      return `<div class="tcard ${here ? 'here' : c.ok ? '' : 'locked'}"><h3>${esc(I.name)}</h3><p class="gold">Nível ${I.level}</p><p class="muted">${esc(I.desc)}</p>${here ? '<p><b>Você está aqui</b></p>' : `<button class="btn ${c.ok ? 'primary' : ''}" data-go="${id}" ${c.ok ? '' : 'disabled'}>${c.ok ? 'Zarpar' : esc(c.why)}</button>`}</div>`;
    }).join('');
    body.innerHTML = `<p class="muted">Escolha o destino. Ilhas mais difíceis exigem experiência — o barqueiro não leva ninguém despreparado.</p><div class="tcards">${cards}</div>`;
    this.bindAll(body, '[data-go]', (el) => { g.travel(el.dataset.go); });
  }
  // Pesca: barra com marcador oscilante; puxe quando estiver na faixa verde.
  fishingUI(f) {
    let el = $('#fishing');
    if (!f) { if (el) el.classList.add('hidden'); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'fishing';
      el.innerHTML = '<p></p><div class="fbar"><i class="zone"></i><b class="mark"></b></div><button class="btn primary" id="fish-pull">Puxar (E)</button>';
      $('#hud').appendChild(el);
      el.querySelector('#fish-pull').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.game.prof.pull(); });
    }
    el.classList.remove('hidden');
    el.querySelector('p').textContent = f.phase === 'wait' ? 'Aguardando o peixe morder…' : 'Fisgou! Puxe quando o marcador estiver na faixa verde.';
    const z = el.querySelector('.zone'); z.style.left = f.zone[0] * 100 + '%'; z.style.width = (f.zone[1] - f.zone[0]) * 100 + '%';
    z.style.opacity = f.phase === 'wait' ? 0.3 : 1;
    el.querySelector('.mark').style.left = f.pos * 100 + '%';
  }
  eventHud() { this.updateTracker(); }
  // Tela de transição (viagem de barco / entrada de masmorra)
  transition(on, kind, name, level) {
    const el = $('#transition');
    el.classList.toggle('hidden', !on);
    if (!on) return;
    el.className = 'screen ' + (kind === 'dungeon' ? 'tr-dungeon' : 'tr-boat');
    el.querySelector('h2').textContent = name;
    el.querySelector('small').textContent = kind === 'dungeon' ? 'Descendo às profundezas…' : kind === 'sky' ? 'O Redemoinho arremessa você acima das nuvens…' : kind === 'sail' ? 'Içando as velas…' : kind === 'descend' ? 'Descendo das nuvens até o mar…' : `Navegando${level ? ` · Nível ${level}` : ''}`;
    if (kind === 'sky') el.className = 'screen tr-sky';
    el.querySelector('i').style.width = '0%';
  }
  transitionProgress(label, pct) { const el = $('#transition'); el.querySelector('p').textContent = label + '…'; el.querySelector('i').style.width = pct + '%'; }
  openForge() { this.forgeSel = null; this.openPanel('forge'); }
  pShop(body) {
    const g = this.game, inv = g.inventory;
    // 4.0: filtro por tipo (as peças de assinatura de cada ilha ficam no fim da lista)
    const F = this.shopFilter || 'all', list = inv.shopList();
    const kinds = [['all', 'Tudo'], ['base', 'Mercadorias'], ...EQUIP_SLOTS.filter(([s]) => ['helmet', 'armor', 'gloves', 'legs', 'boots'].includes(s) && list.some((id) => ITEMS[id].sig && ITEMS[id].type === s)).map(([s, n]) => [s, n])];
    const show = list.filter((id) => { const t = ITEMS[id]; return F === 'all' || (F === 'base' ? !t.sig : t.sig && t.type === F); });
    const rows = show.map((id) => { const t = ITEMS[id], inst = { id };
      const extra = t.sig ? `<span style="color:${SIG_TAGS[t.tag].color}">◆ ${esc(SIG_TAGS[t.tag].name)}</span> · ${esc(TYPE_NAMES[t.type])}${t.weight ? ' ' + t.weight : ''} · ` + perkLines(t.perk).map((L) => `<span class="${L.good ? 'perk-good' : 'perk-bad'}">${esc(L.text)}</span>`).join(' · ') + '<br>' : '';
      return `<div class="shoprow"><div class="cell">${itemIcon(id)}</div><div><b style="color:${RARITY[t.rarity].color}">${t.name}</b><small>${extra}${t.dmg ? 'Dano ' + t.dmg + ' · ' : ''}${t.def ? 'Defesa ' + (t.sig ? inv.itemStat(inst, 'def') : t.def) + ' · ' : ''}${t.lvl ? 'Nível ' + t.lvl + ' · ' : ''}${esc(t.desc)}</small></div><button class="btn small ${inv.gold >= t.price ? 'primary' : ''}" data-buy="${id}" ${inv.gold >= t.price ? '' : 'disabled'}>${t.price} ouro</button></div>`; }).join('');
    const chips = kinds.length > 2 ? `<div class="subtabs shopf">${kinds.map(([k, n]) => `<button class="btn small ${k === F ? 'primary' : ''}" data-sf="${k}">${n}</button>`).join('')}</div>` : '';
    body.innerHTML = `<div class="cols"><div><h3 style="color:var(--gold);margin-bottom:8px">Comprar</h3>${chips}${rows || '<p class="muted">Nada nesta categoria.</p>'}</div><div><h3 style="color:var(--gold);margin-bottom:8px">Vender</h3><div id="sellinv"></div></div></div>`;
    this.bindAll(body, '[data-sf]', (el) => { this.shopFilter = el.dataset.sf; this.renderPanel(); });
    this.bindAll(body, '[data-buy]', (el) => { inv.buy(el.dataset.buy); });
    this.pInventory(body.querySelector('#sellinv'), true);
  }
  pForge(body) {
    const g = this.game, inv = g.inventory;
    const items = [...EQUIP_SLOTS.map(([s]) => inv.equipment[s]).filter(Boolean), ...inv.items.filter((it) => it && inv.isEquip(it))];
    const sel = items.find((x) => x.uid === this.forgeSel);
    let right = '<p class="muted">Escolha um equipamento para evoluir. Cada evolução aumenta dano/defesa em 12%. Na evolução +3 todos os bônus de atributo ganham +1.</p>';
    if (sel) {
      const c = inv.upgradeCost(sel), can = inv.canUpgrade(sel);
      right = this.itemDetail(sel) + ((sel.up || 0) < 5 ? `<h3 style="margin-top:10px">Custo da evolução +${(sel.up || 0) + 1}</h3><p class="gold">${c.gold} ouro (você tem ${inv.gold})</p>${c.mats.map(([id, n]) => `<p>${ITEMS[id].name}: <b style="color:${inv.count(id) >= n ? '#7dff9a' : '#ff8a80'}">${inv.count(id)}/${n}</b></p>`).join('')}<button class="btn primary" id="doup" ${can.ok ? '' : 'disabled'}>Evoluir</button>${can.ok ? '' : `<p class="muted">${can.reason}</p>`}` : '<p class="gold">Evolução máxima alcançada.</p>');
    }
    body.innerHTML = `<div class="cols"><div><h3 style="color:var(--gold);margin-bottom:8px">Seus equipamentos</h3><div class="grid">${items.map((it) => `<button class="cell ${it.uid === this.forgeSel ? 'sel' : ''}" data-u="${it.uid}">${itemIcon(it.id)}${it.up ? `<u>+${it.up}</u>` : ''}</button>`).join('') || '<p class="muted">Nenhum equipamento.</p>'}</div></div><div class="box">${right}</div></div>`;
    this.bindAll(body, '[data-u]', (el) => { this.forgeSel = el.dataset.u; this.renderPanel(); });
    const b = body.querySelector('#doup'); if (b) b.onclick = async () => { await inv.upgrade(sel); this.renderPanel(); };
  }

  // ---------------- DIÁLOGO / MODAL ----------------
  openDialog(npc) {
    this.dialogNpc = npc;
    this.game.input.reset();
    this.renderDialog(npc.dialog(), true);
  }
  renderDialog(node, root = false) {
    if (!node) { this.closeDialog(); return; }
    const npc = this.dialogNpc;
    $('#dialog').classList.remove('hidden');
    $('#dialog .dname').textContent = npc.name;
    $('#dialog .dtext').textContent = node.text;
    $('#dialog .dsub').textContent = node.sub || '';
    const opts = [...(node.options || [])];
    if (!root) opts.push({ label: 'Voltar', fn: () => npc.dialog(), back: true });
    opts.push({ label: 'Até logo', fn: () => null, close: true });
    const box = $('#dialog .dopts'); box.innerHTML = '';
    opts.forEach((o) => {
      const b = document.createElement('button'); b.className = 'btn ' + (o.cls || ''); b.textContent = o.label;
      b.onclick = async () => { this.game.audio.play('click'); let r = o.fn(); if (r && typeof r.then === 'function') { box.querySelectorAll('button').forEach((x) => (x.disabled = true)); r = await r; } if (o.close || !r) { this.closeDialog(); return; } if (this.dialogNpc === npc) this.renderDialog(r, !!o.back); };
      box.appendChild(b);
    });
  }
  closeDialog() { $('#dialog').classList.add('hidden'); this.dialogNpc = null; }
  // Janelas de aviso/convite entram numa fila: uma nova nunca apaga a que ainda está esperando resposta.
  // opts.locked: só fecha pelos botões (Esc não fecha), para avisos que exigem uma escolha
  modal(text, buttons, opts = {}) {
    const m = $('#modal');
    if (!m.classList.contains('hidden')) {
      (this.modalQueue ||= []);
      if (!this.modalQueue.some((q) => q[0] === text) && m.querySelector('p').textContent !== text) this.modalQueue.push([text, buttons, opts]);
      return;
    }
    m.classList.remove('hidden'); m.dataset.locked = opts.locked ? '1' : '';
    m.querySelector('p').textContent = text;
    const box = m.querySelector('.mopts'); box.innerHTML = '';
    for (const [label, fn] of buttons) { const b = document.createElement('button'); b.className = 'btn small'; b.textContent = label;
      b.onclick = () => { m.classList.add('hidden'); try { fn(); } finally { const nx = this.modalQueue?.shift(); if (nx) this.modal(...nx); } }; box.appendChild(b); }
  }

  // ---------------- SELEÇÃO E CRIAÇÃO ----------------
  renderSlots() {
    const g = this.game, slots = g.save.data.slots.slice(0, 3);
    $('#slots').innerHTML = slots.map((s, i) => s ? `<div class="slotcard"><div><h3>${esc(s.name)}</h3><p>${raceOf(s.prog?.race || s.appearance?.race).icon} ${esc(raceOf(s.prog?.race || s.appearance?.race).name)} · Nível ${s.prog?.level || 1} · ${s.prog ? Math.floor((s.playtime || 0) / 60) + ' min jogados' : 'Novo'}</p><p>${s.inv?.gold ?? 0} ouro · ${Object.values(s.quests?.state || {}).filter((q) => q.st === 'complete').length} missões</p></div><div class="row"><button class="btn primary" data-play="${i}">Jogar</button><button class="btn ghost" data-del="${i}">Excluir</button></div></div>`
      : `<button class="slotcard empty" data-new="${i}"><h3>+ Criar personagem</h3><p>Espaço ${i + 1}</p></button>`).join('');
    this.bindAll($('#slots'), '[data-play]', (el) => { g.audio.play('click'); g.startSlot(+el.dataset.play); });
    this.bindAll($('#slots'), '[data-del]', (el) => this.modal(`Excluir ${slots[+el.dataset.del].name}? Esta ação não pode ser desfeita.`, [['Excluir', () => { g.save.deleteSlot(+el.dataset.del); this.renderSlots(); }], ['Cancelar', () => {}]]));
    this.bindAll($('#slots'), '[data-new]', (el) => this.openCreate(+el.dataset.new));
  }
  openCreate(slot, online = false) {
    const g = this.game;
    this.createSlot = slot; this.createOnline = online;
    this.app = { skin: 1, hairColor: 1, hairStyle: 0, outfit: 0, race: 'humano', ...HERO_LOOK_DEFAULT };
    this.startWeapon = 'espada_treino';
    $('#c-name').value = '';
    const freeN = (cat) => { const L = COSMETICS[cat] || []; const i = L.findIndex((x) => x[1]); return i < 0 ? L.length : i; }; // cores livres na criação (as bloqueadas liberam depois)
    // 4.17: 'skip' = índices que não aparecem (cores que só liberam depois); o número de cada cor continua o da lista
    const sw = (id, colors, key, skip) => { $(id).innerHTML = colors.map((c, i) => (skip && skip(i) ? '' : `<button class="sw ${this.app[key] === i ? 'on' : ''}" style="background:${hex(c)}" data-k="${key}" data-v="${i}" aria-label="Cor ${i + 1}"></button>`)).join(''); };
    const render = () => {
      $('#c-race').innerHTML = RACE_IDS.map((id) => `<button class="race ${this.app.race === id ? 'on' : ''}" data-race="${id}"><b>${RACES[id].icon}</b>${esc(RACES[id].name)}</button>`).join('');
      const R = RACES[this.app.race];
      // 4.13: raças sem cabelo (dracônico; corvino tem penas na cor do cabelo)
      const noHair = raceNoHair(this.app.race) ? `<p class="muted">${this.app.race === 'corvino' ? 'Sem cabelo: a cor do cabelo pinta as penas.' : 'Sem cabelo (o penteado não aparece).'}</p>` : '';
      $('#c-race-info').innerHTML = `<p>${esc(R.lore)}</p><ul>${R.buffs.map((t) => `<li class="up">${esc(t)}</li>`).join('')}${R.nerfs.map((t) => `<li class="down">${esc(t)}</li>`).join('')}</ul>${noHair}`;
      for (const b of document.querySelectorAll('#create [data-race]')) b.onclick = () => { this.app.race = b.dataset.race; render(); g.previewCharacter(this.app, this.startWeapon); g.audio.play('click'); };
      $('#c-body').innerHTML = HERO_BODIES.map(([, n], i) => `<button class="chip ${this.app.body === i ? 'on' : ''}" data-k="body" data-v="${i}">${n}</button>`).join('');
      for (const [k] of HERO_PARTS) sw('#c-' + k, HERO_PALETTE.map((c) => parseInt(c.slice(1), 16)), k); // 4.11: cores do modelo
      sw('#c-skin', R.skins.map((c) => parseInt(c.slice(1), 16)), 'skin'); sw('#c-hair', HAIR_COLORS, 'hairColor', (i) => !!COSMETICS.hairColor[i]?.[1]); sw('#c-outfit', OUTFIT_COLORS.slice(0, freeN('outfit')), 'outfit');
      // 4.13: penteados que pedem desbloqueio aparecem com cadeado (liberam na aba Visual)
      $('#c-style').innerHTML = HAIR_STYLES.map((n, i) => (COSMETICS.hairStyle[i]?.[1] ? `<button class="chip" disabled title="Libera depois, na aba Visual">🔒 ${esc(n)}</button>` : `<button class="chip ${this.app.hairStyle === i ? 'on' : ''}" data-k="hairStyle" data-v="${i}">${esc(n)}</button>`)).join('');
      $('#c-weapon').innerHTML = [['espada_treino', 'Espada'], ['machado_lenhador', 'Machado'], ['cajado_aprendiz', 'Cajado']].map(([id, n]) => `<button class="chip ${this.startWeapon === id ? 'on' : ''}" data-w="${id}">${n}</button>`).join('');
      for (const b of document.querySelectorAll('#create [data-k]')) b.onclick = () => { this.app[b.dataset.k] = +b.dataset.v; render(); g.previewCharacter(this.app, this.startWeapon); g.audio.play('click'); };
      for (const b of document.querySelectorAll('#create [data-w]')) b.onclick = () => { this.startWeapon = b.dataset.w; render(); g.previewCharacter(this.app, this.startWeapon); g.audio.play('click'); };
    };
    render();
    this.showScreen('create');
    g.previewCharacter(this.app, this.startWeapon);
  }
  finishCreate() {
    const name = $('#c-name').value.trim().replace(/\s+/g, ' ');
    if (name.length < 2) { this.toast('Digite um nome com pelo menos 2 letras', 'red'); $('#c-name').focus(); return; }
    if (this.createOnline) {
      if (name.length < 3) { this.toast('Personagens online precisam de 3 a 16 letras', 'red'); return; }
      this.game.net.send({ t: 'charCreate', name, appearance: this.app, race: this.app.race, startWeapon: this.startWeapon });
      this.game.camera.menuFocus = null; this.game.player.root.visible = false;
      this.openAccount(); return;
    }
    this.game.save.createSlot(this.createSlot, name, this.app, this.startWeapon);
    this.game.camera.menuFocus = null;
    this.game.startSlot(this.createSlot);
  }
}

function itemIconSmall() { return ''; }

const CONTROLS_TEXT = `COMPUTADOR
WASD / setas: mover · Shift: correr · Espaço: pular
Clique / J: atacar (segure para golpe pesado)
Botão direito / F: defender (no instante certo = bloqueio perfeito)
Q ou Ctrl: esquivar · E: interagir · 1–4: habilidades
R: poção de vida · T: poção de energia
Mouse: arraste (ou clique para travar o cursor) para girar a câmera · Roda: zoom
Tab: trava de câmera (1×: trava no inimigo mais próximo · 2×: modo mira com retícula no centro · 3×: câmera normal)
Dá para andar enquanto ataca (mais devagar)
I inventário · C personagem · K habilidades · L missões · M mapa · O online · H ocultar interface · Esc fecha
Botão ☰ no canto: todos os menus

IPHONE / TOQUE
Lado esquerdo: joystick (empurre até a borda para correr)
Lado direito: arraste para girar a câmera, pinça para zoom
Botões: atacar (segure para golpe pesado), esquiva, pulo, defesa, usar, habilidades e poções
Botão de alvo (acima do pulo): Normal → Alvo → Mira → Normal
Botão ☰ no canto: todos os menus`;
