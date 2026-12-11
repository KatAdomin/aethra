// data.js — definições de conteúdo (itens, habilidades, inimigos, missões, locais, ilhas).
// Todo conteúdo é declarativo: novas ilhas, itens e missões são adicionados aqui.

import { SEA_REGION, SEA_SIZE, SEA_BOUNDS, WHIRL_EXIT } from './content/boats.js';
import { ITEMS2, LEGACY_WEIGHTS, WEIGHTS } from './content/items2.js';
import { SKILLS2 } from './content/skills2.js';
import { ENEMY_TYPES2, LEGACY_HEIGHTS } from './content/enemies2.js';
import { ISLAND_INFO, DUNGEONS, LOCATIONS2, SPAWNS, SHOPS, QUESTS2, WORLD_EVENTS } from './content/regions.js';
export { WEIGHTS, DUNGEONS, SPAWNS, SHOPS, WORLD_EVENTS };
import { PROFESSIONS, STATIONS, NODES, RECIPES, FISH, FISH_XP, PROF_MAX, profXpToNext } from './content/professions.js';
export { PROFESSIONS, STATIONS, NODES, RECIPES, FISH, FISH_XP, PROF_MAX, profXpToNext };
// Atualização 3.0
import { ALMAS_INFO, ALMAS_DUNGEONS, ALMAS_LOCATIONS, ALMAS_SPAWNS, EXTRA_SPAWNS, ALMAS_SHOPS, ALMAS_QUESTS, QUESTS3_OLD, ALMAS_EVENTS } from './content/almas.js';
import { ENEMY_TYPES3, ENEMY_PATCH3 } from './content/enemies3.js';
import { ITEMS3 } from './content/items3.js';
import { ITEMS4 } from './content/items4.js';
import { WEAPON_KIT } from './content/kits.js';
import { SIG_ITEMS, SIG_SHOPS } from './content/signature.js';
import { ELEM_ITEMS, ELEM_IDS } from './content/elemental.js';
import { ELDORIA_INFO, ELDORIA_LOCATIONS, ELDORIA_SPAWNS, ELDORIA_ENEMIES, ELDORIA_ITEMS, ELDORIA_SHOPS, ELDORIA_QUESTS, ELDORIA_EVENTS, ELDORIA_NODES, ELDORIA_RECIPES, ELDORIA_CHESTS, ELDORIA_LORE } from './content/eldoria.js';
import { LORE as LORE_ALL } from './content/systems3.js';
import { CHESTS as CHESTS_ALL, CHEST_POS as CHEST_POS_ALL } from './content/chests.js';
// Atualização 4.4: Marés Partidas, Deserto de Sahrim, Picos de Aeris e Nexus dos Heróis
import * as MARES from './content/mares.js';
import * as SAHRIM from './content/sahrim.js';
import * as AERIS from './content/aeris.js';
import * as NEXUS from './content/nexus.js';
import { ARSENAL_ITEMS, ARSENAL_SHOP, ARSENAL_DROPS, ARSENAL_EXCHANGE } from './content/arsenal5.js';
import { STORY_CHAPTERS as STORY_CH_ALL, STORY_SCENES as STORY_SC_ALL } from './content/eldoria.js';
import { WORLD_BOSSES as WB_ALL } from './content/systems3.js';
export { MARES_ROADS } from './content/mares.js';
export { SAHRIM_ROADS } from './content/sahrim.js';
export { AERIS_ROADS } from './content/aeris.js';
export { COLISEUM, TRIAL_PORTAL, TRIAL_THEMES, TRIAL_MODS, TRIAL_TIERS, trialLevel, sanitizeTrial, trialKey, trialReward, trialEmblems, trialSpawns, EXCHANGE, EMOTES, LFG_ACTS, LFG } from './content/nexus.js';
export { STORY_CHAPTERS, STORY_SCENES, ELDORIA_ROADS } from './content/eldoria.js';
import { PROFESSIONS3, STATIONS3, NODES3, FISH3, FISH_XP3, RECIPES3, SKILLS3 } from './content/systems3.js';
export * from './content/systems3.js';
export { CHESTS, CHEST_POS } from './content/chests.js';

export const ATTRS = [
  { id: 'for', name: 'Força', desc: 'Dano corpo a corpo (machados ++, espadas +).' },
  { id: 'agi', name: 'Agilidade', desc: 'Velocidade de ataque, movimento e custo de esquiva.' },
  { id: 'vit', name: 'Vitalidade', desc: 'Vida máxima, regeneração e defesa.' },
  { id: 'int', name: 'Inteligência', desc: 'Dano mágico (cajados e feitiços).' },
  { id: 'pre', name: 'Precisão', desc: 'Chance e dano de crítico, lâminas espectrais.' },
  { id: 'esp', name: 'Espírito', desc: 'Energia máxima, regeneração de energia e cura.' },
];

export const RARITY = {
  comum: { name: 'Comum', color: '#d8dde3', mult: 1 },
  incomum: { name: 'Incomum', color: '#5fd068', mult: 1.12 },
  raro: { name: 'Raro', color: '#4aa8ff', mult: 1.25 },
  epico: { name: 'Épico', color: '#c06bff', mult: 1.45 },
  lendario: { name: 'Lendário', color: '#ff9f1a', mult: 1.7 },
};
export const RARITY_ORDER = ['comum', 'incomum', 'raro', 'epico', 'lendario'];

// type: weapon | helmet | armor | ring | consumable | material | quest
// wtype: sword | axe | staff
export const ITEMS = {
  // Espadas
  espada_treino: { name: 'Espada de Treino', type: 'weapon', wtype: 'sword', dmg: 9, rarity: 'comum', lvl: 1, price: 20, color: 0xc9ced6, desc: 'Leve e equilibrada. Ideal para combos rápidos.' },
  espada_ferro: { name: 'Espada de Ferro', type: 'weapon', wtype: 'sword', dmg: 15, rarity: 'comum', lvl: 3, price: 140, color: 0xb8c4d0, desc: 'Forjada na vila. Confiável.' },
  lamina_aurora: { name: 'Lâmina da Aurora', type: 'weapon', wtype: 'sword', dmg: 26, rarity: 'raro', lvl: 6, price: 600, color: 0xffc95a, stats: { agi: 3, pre: 3 }, desc: 'Brilha com a primeira luz do arquipélago.' },
  // Machados
  machado_lenhador: { name: 'Machado de Lenhador', type: 'weapon', wtype: 'axe', dmg: 14, rarity: 'comum', lvl: 1, price: 25, color: 0x9aa3ad, desc: 'Pesado. Golpes lentos e devastadores.' },
  machado_guerra: { name: 'Machado de Guerra', type: 'weapon', wtype: 'axe', dmg: 23, rarity: 'incomum', lvl: 4, price: 260, color: 0x8f9aa6, stats: { for: 2 }, desc: 'Lâmina dupla de aço temperado.' },
  machado_titan: { name: 'Rachador Titânico', type: 'weapon', wtype: 'axe', dmg: 40, rarity: 'epico', lvl: 8, price: 1200, color: 0x6fe3ff, stats: { for: 5, vit: 3 }, desc: 'Esculpido do núcleo do Guardião de Pedra.' },
  // Cajados
  cajado_aprendiz: { name: 'Cajado de Aprendiz', type: 'weapon', wtype: 'staff', dmg: 9, rarity: 'comum', lvl: 1, price: 25, color: 0x7ad7ff, desc: 'Dispara orbes arcanos.' },
  cajado_carvalho: { name: 'Cajado de Carvalho Antigo', type: 'weapon', wtype: 'staff', dmg: 15, rarity: 'incomum', lvl: 3, price: 180, color: 0x8dff9a, stats: { esp: 2 }, desc: 'A seiva ainda pulsa com magia.' },
  cajado_cristal: { name: 'Cajado de Cristal', type: 'weapon', wtype: 'staff', dmg: 25, rarity: 'raro', lvl: 6, price: 650, color: 0xd38cff, stats: { int: 4 }, desc: 'Cristal da caverna, frio ao toque.' },
  // Capacetes
  capuz_couro: { name: 'Capuz de Couro', type: 'helmet', def: 2, rarity: 'comum', lvl: 1, price: 30, color: 0x8a5a3b, desc: 'Proteção simples.' },
  elmo_ferro: { name: 'Elmo de Ferro', type: 'helmet', def: 6, rarity: 'incomum', lvl: 4, price: 220, color: 0xa7b1bc, stats: { vit: 1 }, desc: 'Elmo de guarda da vila.' },
  coroa_ossos: { name: 'Coroa de Ossos', type: 'helmet', def: 4, rarity: 'raro', lvl: 5, price: 380, color: 0xe9e3cf, stats: { int: 3, esp: 2 }, desc: 'Sussurra segredos antigos.' },
  // Armaduras
  tunica_viajante: { name: 'Túnica de Viajante', type: 'armor', def: 3, rarity: 'comum', lvl: 1, price: 40, color: 0x3f7fbf, desc: 'Confortável para longas jornadas.' },
  cota_malha: { name: 'Cota de Malha', type: 'armor', def: 10, rarity: 'incomum', lvl: 4, price: 320, color: 0x9aa6b2, stats: { vit: 2 }, desc: 'Anéis de aço entrelaçados.' },
  manto_arcano: { name: 'Manto Arcano', type: 'armor', def: 5, rarity: 'raro', lvl: 5, price: 420, color: 0x6b4bd8, stats: { int: 4, esp: 3 }, desc: 'Bordado com runas de foco.' },
  // Anéis
  anel_cobre: { name: 'Anel de Cobre', type: 'ring', rarity: 'comum', lvl: 1, price: 60, color: 0xd28a4a, stats: { pre: 2 }, desc: 'Um anel simples, mas bem feito.' },
  anel_vigor: { name: 'Anel do Vigor', type: 'ring', rarity: 'incomum', lvl: 3, price: 200, color: 0xff6b6b, stats: { vit: 3, for: 1 }, desc: 'Aquece o sangue.' },
  anel_lobo: { name: 'Anel do Lobo', type: 'ring', rarity: 'incomum', lvl: 3, price: 220, color: 0xb0b8c8, stats: { agi: 3, pre: 1 }, desc: 'Presa de alfa engastada em prata.' },
  anel_lunar: { name: 'Anel Lunar', type: 'ring', rarity: 'raro', lvl: 5, price: 450, color: 0xbfd8ff, stats: { int: 3, esp: 3 }, desc: 'Brilha suavemente à noite.' },
  // Consumíveis
  pocao_vida: { name: 'Poção de Vida', type: 'consumable', heal: 70, rarity: 'comum', price: 15, color: 0xff4d5e, stack: 20, desc: 'Restaura 70 de vida.' },
  pocao_vida_g: { name: 'Poção de Vida Grande', type: 'consumable', heal: 180, rarity: 'incomum', price: 45, color: 0xff2244, stack: 20, desc: 'Restaura 180 de vida.' },
  pocao_energia: { name: 'Poção de Energia', type: 'consumable', energy: 60, rarity: 'comum', price: 15, color: 0x4dc3ff, stack: 20, desc: 'Restaura 60 de energia.' },
  // Materiais
  madeira: { name: 'Madeira', type: 'material', rarity: 'comum', price: 3, color: 0x9b6a3c, stack: 99, desc: 'Tronco cortado. Usado na forja.' },
  minerio: { name: 'Minério de Ferro', type: 'material', rarity: 'comum', price: 6, color: 0x9aa0a8, stack: 99, desc: 'Essencial para evoluir equipamentos.' },
  erva_lunar: { name: 'Erva Lunar', type: 'material', rarity: 'comum', price: 5, color: 0x9be7ff, stack: 99, desc: 'Flor azulada de propriedades curativas.' },
  gel_slime: { name: 'Gel de Geleia', type: 'material', rarity: 'comum', price: 3, color: 0x6ee06e, stack: 99, desc: 'Pegajoso e brilhante.' },
  presa_lobo: { name: 'Presa de Lobo', type: 'material', rarity: 'comum', price: 8, color: 0xf0ead6, stack: 99, desc: 'Afiada como uma adaga.' },
  osso: { name: 'Osso Antigo', type: 'material', rarity: 'comum', price: 7, color: 0xe6dfc8, stack: 99, desc: 'Resto dos guardiões de Velmor.' },
  cristal: { name: 'Cristal Arcano', type: 'material', rarity: 'incomum', price: 25, color: 0xc78bff, stack: 99, desc: 'Energia mágica condensada.' },
  nucleo_pedra: { name: 'Núcleo de Pedra', type: 'material', rarity: 'raro', price: 120, color: 0x5fe1ff, stack: 99, desc: 'O coração do Guardião.' },
  // Missão
  medalhao: { name: 'Medalhão de Velmor', type: 'quest', rarity: 'raro', price: 0, color: 0xffd36b, stack: 1, desc: 'Pertenceu à família do Ancião Bram.' },
};

// Habilidades — sem classes: qualquer personagem pode aprender, desde que atenda aos requisitos.
export const SKILLS = {
  investida: { name: 'Investida', kind: 'active', max: 3, cost: 18, cd: 5, req: { level: 1 }, desc: 'Avança rapidamente, atingindo inimigos no caminho.', school: 'fisico' },
  giro: { name: 'Lâmina Giratória', kind: 'active', max: 3, cost: 25, cd: 6, req: { level: 2, for: 7 }, desc: 'Gira a arma em 360°, atingindo todos ao redor.', school: 'fisico' },
  bola_fogo: { name: 'Bola de Fogo', kind: 'active', max: 3, cost: 28, cd: 4, req: { level: 2, int: 7 }, desc: 'Projétil que explode em área. Escala com Inteligência.', school: 'magia' },
  laminas: { name: 'Lâminas Espectrais', kind: 'active', max: 3, cost: 22, cd: 5, req: { level: 3, pre: 8 }, desc: 'Lança três adagas espectrais. Escala com Precisão.', school: 'fisico' },
  cura: { name: 'Luz Restauradora', kind: 'active', max: 3, cost: 32, cd: 12, req: { level: 2, esp: 7 }, desc: 'Restaura vida. Escala com Espírito.', school: 'magia' },
  furia: { name: 'Grito de Fúria', kind: 'active', max: 3, cost: 30, cd: 20, req: { level: 3, for: 8 }, desc: 'Aumenta dano e velocidade por 8 segundos.', school: 'fisico' },
  terremoto: { name: 'Impacto Sísmico', kind: 'active', max: 3, cost: 40, cd: 10, req: { level: 4, for: 10 }, prereq: 'giro', desc: 'Golpeia o chão, causando dano em área e atordoando.', school: 'fisico' },
  nova_gelo: { name: 'Nova de Gelo', kind: 'active', max: 3, cost: 35, cd: 9, req: { level: 4, int: 10 }, prereq: 'bola_fogo', desc: 'Explosão gélida que causa dano e lentidão.', school: 'magia' },
  pele_pedra: { name: 'Pele de Pedra', kind: 'passive', max: 3, req: { level: 2, vit: 7 }, desc: '+4 de defesa e +5% de vida por nível.' },
  passo_agil: { name: 'Passo Ágil', kind: 'passive', max: 3, req: { level: 2, agi: 7 }, desc: '+5% de velocidade e -15% de custo de esquiva por nível.' },
  mente_arcana: { name: 'Mente Arcana', kind: 'passive', max: 3, req: { level: 3, esp: 8 }, desc: '+20% de regeneração de energia e +6% de dano mágico por nível.' },
  olho_aguia: { name: 'Olho de Águia', kind: 'passive', max: 3, req: { level: 3, pre: 8 }, desc: '+4% de chance de crítico por nível.' },
};

export const ENEMY_TYPES = {
  slime: { name: 'Geleia', hp: 42, dmg: 6, speed: 3.2, xp: 16, gold: [2, 6], aggro: 12, attackRange: 2.2, radius: 0.8, poise: 0,
    drops: [{ id: 'gel_slime', ch: 0.75 }, { id: 'pocao_vida', ch: 0.08 }, { id: 'capuz_couro', ch: 0.03 }] },
  wolf: { name: 'Lobo Sombrio', hp: 80, dmg: 10, speed: 7.8, xp: 36, gold: [4, 10], aggro: 17, attackRange: 2.4, radius: 0.9, poise: 0,
    drops: [{ id: 'presa_lobo', ch: 0.65 }, { id: 'anel_lobo', ch: 0.04 }, { id: 'pocao_vida', ch: 0.1 }] },
  skeleton: { name: 'Guerreiro Esqueleto', hp: 120, dmg: 15, speed: 3.4, xp: 58, gold: [8, 18], aggro: 15, attackRange: 2.6, radius: 0.7, poise: 1,
    drops: [{ id: 'osso', ch: 0.7 }, { id: 'espada_ferro', ch: 0.05 }, { id: 'coroa_ossos', ch: 0.03 }, { id: 'pocao_vida_g', ch: 0.06 }, { id: 'minerio', ch: 0.3 }] },
  archer: { name: 'Arqueiro Esqueleto', hp: 85, dmg: 12, speed: 3.2, xp: 52, gold: [8, 16], aggro: 24, attackRange: 18, radius: 0.7, poise: 0, ranged: true,
    drops: [{ id: 'osso', ch: 0.7 }, { id: 'anel_cobre', ch: 0.05 }, { id: 'pocao_energia', ch: 0.1 }] },
  golem: { name: 'Guardião de Pedra', hp: 900, dmg: 26, speed: 2.7, xp: 450, gold: [120, 180], aggro: 16, attackRange: 4.2, radius: 2.0, poise: 3, boss: true, respawn: 180,
    drops: [{ id: 'nucleo_pedra', ch: 1 }, { id: 'machado_titan', ch: 0.4 }, { id: 'cristal', ch: 1 }, { id: 'pocao_vida_g', ch: 1 }] },
};

// Locais nomeados (exploração e segredos). Coordenadas em XZ do mundo.
export const LOCATIONS = {
  vila: { name: 'Vila Alvorada', x: 0, z: 25, r: 34 },
  floresta: { name: 'Floresta Sussurrante', x: -95, z: 10, r: 40 },
  lago: { name: 'Lago Espelhado', x: 85, z: -20, r: 32 },
  ruinas: { name: 'Ruínas de Velmor', x: 95, z: 82, r: 26 },
  caverna: { name: 'Caverna Cristalina', x: -40, z: -92, r: 13 },
  farol: { name: 'Farol Abandonado', x: -100, z: 98, r: 14 },
  praia: { name: 'Praia das Conchas', x: 6, z: 150, r: 28 },
  pico: { name: 'Pico do Vigia', x: 0, z: -118, r: 9, secret: true },
  ilhota: { name: 'Ilhota Esquecida', x: 178, z: 168, r: 16, secret: true },
  clareira: { name: 'Clareira das Fadas', x: -118, z: -24, r: 10, secret: true },
};

export const QUESTS = {
  q_despertar: {
    name: 'Um Novo Despertar', giver: 'bram', turnIn: 'lyra',
    text: 'O Ancião Bram pediu que você se apresente à Capitã Lyra, que coordena a defesa da vila.',
    objectives: [{ type: 'talk', npc: 'lyra', label: 'Fale com a Capitã Lyra' }],
    reward: { xp: 60, gold: 30, items: [['pocao_vida', 3]] },
  },
  q_geleias: {
    name: 'Praga de Geleias', giver: 'lyra', requires: ['q_despertar'],
    text: 'Geleias estão invadindo as plantações ao redor da vila. Derrote-as nos campos próximos.',
    objectives: [{ type: 'kill', enemy: 'slime', count: 5, label: 'Derrote Geleias' }],
    reward: { xp: 130, gold: 50, items: [['anel_cobre', 1]] },
  },
  q_ervas: {
    name: 'Ervas da Mercadora', giver: 'tessa', requires: ['q_despertar'],
    text: 'Tessa precisa de Ervas Lunares e Madeira para preparar poções. Ervas crescem perto da água e da floresta.',
    objectives: [{ type: 'collect', item: 'erva_lunar', count: 4, label: 'Colete Ervas Lunares' }, { type: 'collect', item: 'madeira', count: 3, label: 'Colete Madeira' }],
    reward: { xp: 150, gold: 40, items: [['pocao_vida', 2], ['pocao_energia', 2]] },
  },
  q_alcateia: {
    name: 'Alcateia Faminta', giver: 'lyra', requires: ['q_geleias'],
    text: 'Lobos Sombrios atacam viajantes na Floresta Sussurrante, a oeste. Reduza a alcateia.',
    objectives: [{ type: 'kill', enemy: 'wolf', count: 4, label: 'Derrote Lobos Sombrios' }],
    reward: { xp: 220, gold: 80, items: [['anel_vigor', 1]] },
  },
  q_medalhao: {
    name: 'O Medalhão Perdido', giver: 'bram', requires: ['q_geleias'],
    text: 'Bram perdeu o medalhão da família nas Ruínas de Velmor, a sudeste. Cuidado com os esqueletos.',
    objectives: [{ type: 'find', item: 'medalhao', label: 'Encontre o Medalhão de Velmor' }],
    reward: { xp: 280, gold: 100, items: [['elmo_ferro', 1]] },
  },
  q_ecos: {
    name: 'Ecos do Arquipélago', giver: 'lyra', requires: ['q_geleias'],
    text: 'Mapeie a ilha: visite a floresta, o lago, as ruínas e a caverna ao norte.',
    objectives: [{ type: 'explore', locations: ['floresta', 'lago', 'ruinas', 'caverna'], label: 'Explore os locais' }],
    reward: { xp: 300, gold: 60, skillPoints: 1, items: [['pocao_vida_g', 2]] },
  },
  q_guardiao: {
    name: 'O Guardião de Pedra', giver: 'bram', requires: ['q_medalhao', 'q_ecos'],
    text: 'Um antigo Guardião de Pedra despertou na Caverna Cristalina. Derrote-o antes que ele chegue à vila.',
    objectives: [{ type: 'kill', enemy: 'golem', count: 1, label: 'Derrote o Guardião de Pedra' }],
    reward: { xp: 650, gold: 300, items: [['lamina_aurora', 1]] },
  },
};

export const SHOP = ['pocao_vida', 'pocao_vida_g', 'pocao_energia', 'espada_ferro', 'machado_guerra', 'cajado_carvalho', 'capuz_couro', 'tunica_viajante', 'cota_malha', 'anel_cobre', 'minerio'];

// Registro de ilhas — estrutura preparada para novas ilhas.
export const ISLANDS = ISLAND_INFO;

export const MAX_LEVEL = 80; // 4.4: nível máximo 80 (Marés, Sahrim, Aeris); era 50 na 4.0 e 40 na 3.0
// Até o 40 a curva é a mesma da 3.0 (ninguém perde progresso); do 40 ao 50 cada nível custa 4×.
export const xpToNext = (lvl) => Math.floor(60 * Math.pow(lvl, 1.55) * (lvl >= 40 ? 4 : 1));

// ---------------- Atualização 2.0: mescla do conteúdo novo ----------------
// Nada antigo é renomeado ou removido; apenas acrescentado.
Object.assign(ITEMS, ITEMS2);
for (const [id, w] of Object.entries(LEGACY_WEIGHTS)) ITEMS[id].weight = w;
Object.assign(SKILLS, SKILLS2);
Object.assign(ENEMY_TYPES, ENEMY_TYPES2);
for (const [id, h] of Object.entries(LEGACY_HEIGHTS)) ENEMY_TYPES[id].height = h;
for (const l of Object.values(LOCATIONS)) l.island = 'alvorecer';
Object.assign(LOCATIONS, LOCATIONS2);
for (const q of Object.values(QUESTS)) q.island = 'alvorecer';
Object.assign(QUESTS, QUESTS2);
SHOPS.alvorecer = SHOP;

// ---------------- Atualização 3.0: mescla do conteúdo novo (nada antigo removido) ----------------
Object.assign(ITEMS, ITEMS3);
// Arsenal Vivo: armas novas e o estilo de luta (kit) de cada arma
Object.assign(ITEMS, ITEMS4);
for (const [id, t] of Object.entries(ITEMS)) if (t.type === 'weapon') t.kit = WEAPON_KIT[id] || t.wtype;
ITEMS.presa_ignarok.model = 'twinfangs';
SHOP.push('adagas_gemeas');
SHOPS.brumas.push('mangual_estrela', 'lanca_mares', 'cajado_tempestade', 'martelo_trovao');
SHOPS.vulcao.push('leques_vendaval', 'foice_sombria', 'katana_lua');
Object.assign(SKILLS, SKILLS3);
Object.assign(ENEMY_TYPES, ENEMY_TYPES3);
for (const [id, patch] of Object.entries(ENEMY_PATCH3)) if (ENEMY_TYPES[id]) Object.assign(ENEMY_TYPES[id], patch);
ISLAND_INFO.almas = ALMAS_INFO;
Object.assign(DUNGEONS, ALMAS_DUNGEONS);
Object.assign(LOCATIONS, ALMAS_LOCATIONS);
Object.assign(SPAWNS, ALMAS_SPAWNS);
for (const [r, list] of Object.entries(EXTRA_SPAWNS)) SPAWNS[r] = [...(SPAWNS[r] || []), ...list];
Object.assign(SHOPS, ALMAS_SHOPS);
SHOPS.almas.push('orbe_vazio');
Object.assign(QUESTS, ALMAS_QUESTS, QUESTS3_OLD);
Object.assign(WORLD_EVENTS, ALMAS_EVENTS);
Object.assign(PROFESSIONS, PROFESSIONS3);
Object.assign(STATIONS, STATIONS3);
Object.assign(NODES, NODES3);
Object.assign(FISH, FISH3);
Object.assign(FISH_XP, FISH_XP3);
Object.assign(RECIPES, RECIPES3);
// ---------------- Atualização 4.0: Continente de Eldoria (nada antigo removido) ----------------
ISLAND_INFO.eldoria = ELDORIA_INFO;
Object.assign(ITEMS, ELDORIA_ITEMS);
for (const [id, t] of Object.entries(ELDORIA_ITEMS)) if (t.type === 'weapon' && !t.kit) t.kit = WEAPON_KIT[id] || t.wtype;
Object.assign(ENEMY_TYPES, ELDORIA_ENEMIES);
Object.assign(LOCATIONS, ELDORIA_LOCATIONS);
Object.assign(SPAWNS, ELDORIA_SPAWNS);
Object.assign(SHOPS, ELDORIA_SHOPS);
Object.assign(QUESTS, ELDORIA_QUESTS);
Object.assign(WORLD_EVENTS, ELDORIA_EVENTS);
Object.assign(NODES, ELDORIA_NODES);
Object.assign(RECIPES, ELDORIA_RECIPES);
for (const [id, c] of Object.entries(ELDORIA_CHESTS)) { const { x, z, ...rest } = c; CHESTS_ALL[id] = rest; CHEST_POS_ALL[id] = [x, z]; }
Object.assign(LORE_ALL, ELDORIA_LORE);
FISH.eldoria = [['peixe_comum', 1, 0.3], ['peixe_lunar', 26, 0.7]];
// ---------------- 4.0: Armaduras de Assinatura (150 peças; novos espaços: luvas, perneiras, botas) ----------------
Object.assign(ITEMS, SIG_ITEMS);
for (const [isl, ids] of Object.entries(SIG_SHOPS)) (SHOPS[isl] ||= []).push(...ids);
// ---------------- 4.1: Armas Elementais (condição oculta + maestria) e Pincel dos Sonhos ----------------
Object.assign(ITEMS, ELEM_ITEMS);
for (const isl of ['alvorecer', 'brumas', 'vulcao', 'almas', 'eldoria']) if (SHOPS[isl]) SHOPS[isl].push(...ELEM_IDS);
// ---------------- 4.4: três ilhas novas (50–80) e o Nexus dos Heróis (nada antigo removido) ----------------
for (const [id, M, P] of [['mares', MARES, 'MARES'], ['sahrim', SAHRIM, 'SAHRIM'], ['aeris', AERIS, 'AERIS'], ['nexus', NEXUS, 'NEXUS']]) {
  ISLAND_INFO[id] = M[P + '_INFO'];
  Object.assign(ITEMS, M[P + '_ITEMS'], M[P + '_FISH_ITEMS'] || {});
  for (const t of Object.values(M[P + '_ITEMS'])) if (t.type === 'weapon' && !t.kit) t.kit = WEAPON_KIT[t.id] || t.wtype;
  Object.assign(ENEMY_TYPES, M[P + '_ENEMIES']);
  Object.assign(LOCATIONS, M[P + '_LOCATIONS']);
  Object.assign(SPAWNS, M[P + '_SPAWNS']);
  Object.assign(DUNGEONS, M[P + '_DUNGEONS']);
  Object.assign(SHOPS, M[P + '_SHOPS']);
  Object.assign(QUESTS, M[P + '_QUESTS']);
  Object.assign(WORLD_EVENTS, M[P + '_EVENTS']);
  Object.assign(NODES, M[P + '_NODES'] || {});
  Object.assign(RECIPES, M[P + '_RECIPES'] || {});
  for (const [cid, c] of Object.entries(M[P + '_CHESTS'] || {})) { const { x, z, ...rest } = c; CHESTS_ALL[cid] = rest; CHEST_POS_ALL[cid] = [x, z]; }
  Object.assign(LORE_ALL, M[P + '_LORE']);
  if (M[P + '_FISH']) FISH[id] = M[P + '_FISH'];
  STORY_CH_ALL.push(...M[P + '_CHAPTERS']); Object.assign(STORY_SC_ALL, M[P + '_SCENES']);
  if (SHOPS[id] && id !== 'nexus') SHOPS[id].push(...ELEM_IDS);
}
STORY_CH_ALL.sort((a, b) => a.n - b.n);
Object.assign(FISH_XP, { peixe_coral: 160, peixe_areia: 200, peixe_nuvem: 260 });
Object.assign(WB_ALL, NEXUS.NEXUS_WORLD_BOSSES);
SHOPS.alvorecer.push('pincel_sonhos', 'montaria_cavalo'); // o Cavalo das Planícies também é vendido pela Tessa (como a coleção promete)

// ---------------- 4.5: Arsenal Lendário — 50 armas novas (lojas, chefes e troca de Emblemas) ----------------
for (const [id, t] of Object.entries(ARSENAL_ITEMS)) if (!ITEMS[id]) ITEMS[id] = t;
for (const [isl, ids] of Object.entries(ARSENAL_SHOP)) (SHOPS[isl] ||= []).push(...ids);
for (const [boss, list] of Object.entries(ARSENAL_DROPS)) if (ENEMY_TYPES[boss]) (ENEMY_TYPES[boss].drops ||= []).push(...list);
// 4.15: última fase de cada chefe ganha a Onda de Choque (anel que cresce do chefe — pule para desviar), na cor do chefe.
// Chefes com fase única ganham uma 2ª fase aos 25% de vida. Golpes acrescentados no fim da lista: o índice dos golpes antigos
// não muda (o servidor confere golpes pelo índice da lista base).
for (const d of Object.values(ENEMY_TYPES)) {
  if (!d.boss || !d.model || !Array.isArray(d.attacks) || d.attacks.some((a) => a.type === 'wave')) continue;
  const color = d.attacks.find((a) => a.color)?.color || 0xff6a2a;
  const big = (d.phases?.length || 0) >= 3 || d.worldBoss;
  const wave = { type: 'wave', radius: big ? 20 : 16, speed: big ? 12 : 10.5, count: big ? 2 : 1, gap: 0.8, windup: 1.3, mult: 0.9, color, cd: big ? 10 : 12 };
  if (!d.phases?.length) d.phases = [];
  if (d.phases.length < 2 && !d.phases.some((p) => p.at <= 0.3)) d.phases.push({ at: 0.25, msg: `${d.name} libera toda a sua fúria!`, cdMult: 0.85 });
  const last = d.phases.reduce((a, b) => (b.at < a.at ? b : a));
  (last.add ||= []).push(wave);
}

Object.assign(NEXUS.EXCHANGE, ARSENAL_EXCHANGE);
// ---------------- 4.6: Navegação — o Mar Aberto entre as ilhas (região especial, sem criaturas) ----------------
// 4.14: o Mar Aberto é contínuo — o mar entre as águas das ilhas, em coordenadas do arquipélago (sem terreno).
ISLAND_INFO[SEA_REGION] = { name: 'Mar Aberto', sea: true, hidden: true, seed: 4646, active: true, level: 'livre', minLevel: 1,
  desc: 'O mar que liga todas as ilhas. Navegue com seu barco até as águas de qualquer ilha — e, no meio de tudo, o Redemoinho.',
  size: SEA_SIZE, gridN: 4, bounds: SEA_BOUNDS, respawn: WHIRL_EXIT, start: WHIRL_EXIT,
  weather: { sol: 0.6, chuva: 0.2, neblina: 0.1, tempestade: 0.1 } };
// categoria de missão (painel de missões 3.0); as antigas recebem uma categoria compatível
for (const [id, q] of Object.entries(QUESTS)) q.category ||= q.requires?.length ? 'main' : 'side';
// Região (ilha ou masmorra) → ilha "dona" (para mapa, locais, clima).
export const regionIsland = (r) => (DUNGEONS[r] ? DUNGEONS[r].island : r);
export const EQUIP_TYPES = ['weapon', 'helmet', 'armor', 'ring', 'amulet', 'relic', 'gloves', 'legs', 'boots'];
// Ciclo dia/noite compartilhado por todos (servidor e clientes usam o mesmo relógio).
export const DAY_LENGTH = 1200; // segundos reais por dia
export const dayPhase = (t = Date.now() / 1000) => ((t / DAY_LENGTH) + 0.3) % 1; // 0..1 (0.25 = meio-dia? ver isNight)
export const isNight = (t) => { const p = dayPhase(t); return p > 0.72 || p < 0.06; };

// Escala de inimigos por nível — usada igualmente pelo cliente e pelo servidor.
for (const [type, def] of Object.entries(ENEMY_TYPES)) {
  if (!def.model) continue;
  let ref = 99;
  for (const list of Object.values(SPAWNS)) for (const s of list) if (s.type === type) ref = Math.min(ref, s.lvl[0]);
  def.lvlRef = ref === 99 ? (NEXUS.NEXUS_ENEMIES[type] ? def.lvlRef : 1) : ref; // 4.4: chefes do Nexus (fora das listas de criaturas) mantêm o nível de referência
}
export function enemyScale(type, lvl) {
  const d = ENEMY_TYPES[type];
  if (!d.model) return { hp: Math.round(d.hp * (1 + 0.18 * (lvl - 1))), dmg: d.dmg * (1 + 0.12 * (lvl - 1)) };
  const k = lvl - (d.lvlRef || 1);
  // 4.15: piso de 30% — bem abaixo do nível de referência (Sandbox, desafios) a vida e o dano ficavam negativos
  return { hp: Math.round(d.hp * Math.max(0.3, 1 + 0.07 * k)), dmg: d.dmg * Math.max(0.3, 1 + 0.05 * k) };
}
export function enemyXp(type, lvl, playerLevel) {
  const d = ENEMY_TYPES[type];
  return Math.round(d.xp * (1 + 0.1 * (lvl - (d.lvlRef || 1))) * Math.min(1.5, Math.max(0.3, 1 + (lvl - playerLevel) * 0.1)));
}
