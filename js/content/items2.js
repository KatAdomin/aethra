// content/items2.js — catálogo da Atualização 2.0. Mesclado em ITEMS por data.js.
// Campos novos (todos opcionais, itens antigos continuam válidos):
//   style  — variação de arma (sword: leve|pesada|magica · axe: batalha|pesado|elemental · staff: natureza|gelo|fogo)
//   model  — modelo 3D próprio (models.js) · spd — multiplicador de velocidade de ataque · reach — alcance
//   element — fogo (queimadura) | gelo (lentidão) | natureza (cura ao acertar) | arcano (dano mágico extra)
//   weight — armaduras: leve | media | pesada (afeta velocidade, custo de esquiva e defesa)
//   buff   — consumíveis/comidas com efeito temporário (ver progression.js)
// Pure data (sem DOM) — também é importado pelo servidor.

export const ITEMS2 = {
  // ---------------- ESPADAS ----------------
  florete_vento: { name: 'Florete do Vento', type: 'weapon', wtype: 'sword', style: 'leve', model: 'rapier', dmg: 19, spd: 1.2, reach: 0.95, rarity: 'incomum', lvl: 10, price: 520, color: 0xd9f2ff, stats: { agi: 3 }, desc: 'Leve e rápida. Combos velozes, menos alcance.' },
  montante_brumas: { name: 'Montante das Brumas', type: 'weapon', wtype: 'sword', style: 'pesada', model: 'greatsword', dmg: 34, spd: 0.78, reach: 1.3, rarity: 'raro', lvl: 12, price: 900, color: 0x9fc7c9, stats: { for: 4 }, desc: 'Espada de duas mãos: golpes lentos, longos e que derrubam.' },
  lamina_runica: { name: 'Lâmina Rúnica', type: 'weapon', wtype: 'sword', style: 'magica', model: 'runeblade', element: 'arcano', dmg: 27, rarity: 'raro', lvl: 14, price: 1100, color: 0x8f7bff, stats: { int: 3, pre: 2 }, desc: 'Runas da civilização esquecida: cada golpe causa dano arcano extra (Inteligência).' },
  espada_obsidiana: { name: 'Espada de Obsidiana', type: 'weapon', wtype: 'sword', style: 'pesada', model: 'greatsword', element: 'fogo', dmg: 54, spd: 0.8, reach: 1.3, rarity: 'epico', lvl: 22, price: 2600, color: 0x3a2f45, glowColor: 0xff6a2a, stats: { for: 5, vit: 2 }, desc: 'Vidro vulcânico afiado. Golpes queimam o alvo.' },
  presa_ignarok: { name: 'Presa de Ignarok', type: 'weapon', wtype: 'sword', style: 'magica', model: 'runeblade', element: 'fogo', dmg: 72, rarity: 'lendario', lvl: 26, price: 6000, color: 0xff7a2a, stats: { for: 4, int: 4, pre: 4 }, desc: 'Arrancada do Dragão Rubro. Arde com fogo vivo.' },
  // ---------------- MACHADOS ----------------
  machado_batalha: { name: 'Machado de Batalha', type: 'weapon', wtype: 'axe', style: 'batalha', model: 'doubleaxe', dmg: 30, rarity: 'incomum', lvl: 11, price: 760, color: 0xaab4be, stats: { for: 3 }, desc: 'Lâmina dupla equilibrada para combate.' },
  machado_geada: { name: 'Machado da Geada', type: 'weapon', wtype: 'axe', style: 'elemental', model: 'elemaxe', element: 'gelo', dmg: 36, rarity: 'raro', lvl: 15, price: 1250, color: 0x8fe8ff, stats: { for: 3, int: 2 }, desc: 'Cada golpe congela e desacelera o alvo.' },
  cutelo_vulcanico: { name: 'Cutelo Vulcânico', type: 'weapon', wtype: 'axe', style: 'pesado', model: 'greataxe', dmg: 58, spd: 0.85, reach: 1.15, rarity: 'raro', lvl: 21, price: 2300, color: 0x6b5a5a, stats: { for: 5 }, desc: 'Enorme e brutal. Mais lento, porém devastador.' },
  machado_magma: { name: 'Machado de Magma', type: 'weapon', wtype: 'axe', style: 'elemental', model: 'elemaxe', element: 'fogo', dmg: 64, rarity: 'epico', lvl: 24, price: 3100, color: 0xff5a1f, stats: { for: 5, vit: 3 }, desc: 'Magma solidificado que ainda queima.' },
  // ---------------- CAJADOS ----------------
  cajado_raizes: { name: 'Cajado das Raízes', type: 'weapon', wtype: 'staff', style: 'natureza', model: 'naturestaff', element: 'natureza', dmg: 19, rarity: 'incomum', lvl: 10, price: 600, color: 0x7dff6a, stats: { esp: 3 }, desc: 'Orbes de seiva. Cada acerto restaura um pouco de vida.' },
  cajado_geada: { name: 'Cajado da Geada', type: 'weapon', wtype: 'staff', style: 'gelo', model: 'icestaff', element: 'gelo', dmg: 25, rarity: 'raro', lvl: 13, price: 1150, color: 0x9fe8ff, stats: { int: 4 }, desc: 'Fragmentos de gelo que desaceleram os inimigos.' },
  cajado_brasas: { name: 'Cajado das Brasas', type: 'weapon', wtype: 'staff', style: 'fogo', model: 'firestaff', element: 'fogo', dmg: 38, rarity: 'raro', lvl: 20, price: 2100, color: 0xff7a2a, stats: { int: 5 }, desc: 'Orbes flamejantes que explodem em pequena área.' },
  cetro_vulcao: { name: 'Cetro do Vulcão', type: 'weapon', wtype: 'staff', style: 'fogo', model: 'firestaff', element: 'fogo', dmg: 52, rarity: 'epico', lvl: 25, price: 3300, color: 0xffb347, stats: { int: 6, esp: 3 }, desc: 'O coração do vulcão pulsa no topo do cetro.' },
  // ---------------- CAPACETES ----------------
  capuz_explorador: { name: 'Capuz de Explorador', type: 'helmet', model: 'hood2', def: 7, rarity: 'incomum', lvl: 10, price: 420, color: 0x4f6b5a, stats: { agi: 2 }, desc: 'Leve e discreto, protege da garoa.' },
  elmo_placas: { name: 'Elmo de Placas', type: 'helmet', model: 'greathelm', def: 15, rarity: 'raro', lvl: 15, price: 980, color: 0xb8c2cc, stats: { vit: 2 }, desc: 'Fechado e resistente.' },
  coroa_brasas: { name: 'Coroa de Brasas', type: 'helmet', model: 'flamecrown', def: 12, rarity: 'epico', lvl: 22, price: 2400, color: 0xffb347, stats: { int: 4, esp: 3 }, desc: 'Pequenas chamas dançam sobre ela.' },
  // ---------------- ARMADURAS ----------------
  gibao_explorador: { name: 'Gibão de Explorador', type: 'armor', model: 'jerkin', weight: 'leve', def: 9, rarity: 'incomum', lvl: 10, price: 520, color: 0x7a5a3a, stats: { agi: 2 }, desc: 'Couro reforçado. Armadura leve.' },
  couraca_escamas: { name: 'Couraça de Escamas', type: 'armor', model: 'scale', weight: 'media', def: 18, rarity: 'raro', lvl: 13, price: 1050, color: 0x4f8f8a, stats: { vit: 2, pre: 1 }, desc: 'Escamas do pântano. Armadura média.' },
  armadura_placas: { name: 'Armadura de Placas', type: 'armor', model: 'plate', weight: 'pesada', def: 30, rarity: 'raro', lvl: 16, price: 1500, color: 0xb8c2cc, stats: { vit: 4 }, desc: 'Proteção máxima, porém pesada.' },
  veste_sabio: { name: 'Veste do Sábio', type: 'armor', model: 'robe', weight: 'leve', def: 12, rarity: 'raro', lvl: 18, price: 1600, color: 0x2f4f8f, stats: { int: 4, esp: 4 }, desc: 'Tecido encantado. Armadura leve.' },
  armadura_magma: { name: 'Armadura de Magma', type: 'armor', model: 'plate', weight: 'pesada', def: 46, rarity: 'epico', lvl: 24, price: 3400, color: 0x4a3a3a, glowColor: 0xff6a2a, stats: { vit: 5, for: 3 }, desc: 'Placas de obsidiana com veios de magma.' },
  // ---------------- ACESSÓRIOS ----------------
  anel_nevoa: { name: 'Anel da Névoa', type: 'ring', rarity: 'incomum', lvl: 10, price: 480, color: 0xbfe6e0, stats: { int: 2, agi: 2 }, desc: 'Frio ao toque.' },
  anel_obsidiana: { name: 'Anel de Obsidiana', type: 'ring', rarity: 'raro', lvl: 20, price: 1500, color: 0x3a2f45, stats: { for: 4, pre: 2 }, desc: 'Pedra negra lapidada.' },
  amuleto_concha: { name: 'Amuleto de Concha', type: 'amulet', rarity: 'comum', lvl: 3, price: 120, color: 0xf4d6c6, stats: { vit: 2, esp: 1 }, desc: 'Uma concha da Praia das Conchas.' },
  amuleto_bruma: { name: 'Amuleto da Bruma', type: 'amulet', rarity: 'raro', lvl: 11, price: 900, color: 0x8fe8d8, stats: { int: 3, esp: 2 }, desc: 'Prende um fio de névoa eterna.' },
  amuleto_brasa: { name: 'Amuleto de Brasa', type: 'amulet', rarity: 'raro', lvl: 21, price: 1900, color: 0xff7a2a, stats: { for: 3, pre: 3 }, desc: 'Uma brasa que nunca se apaga.' },
  reliquia_velmor: { name: 'Relíquia de Velmor', type: 'relic', rarity: 'raro', lvl: 6, price: 0, color: 0xffd36b, stats: { for: 1, agi: 1, vit: 1, int: 1, pre: 1, esp: 1 }, noSell: true, desc: 'Prêmio do cartógrafo da Ilha do Alvorecer.' },
  reliquia_espectral: { name: 'Relíquia Espectral', type: 'relic', rarity: 'epico', lvl: 14, price: 1800, color: 0x9bffd8, stats: { pre: 4, esp: 2 }, desc: 'Fragmento do Oráculo Afogado.' },
  coracao_vulcao: { name: 'Coração do Vulcão', type: 'relic', rarity: 'lendario', lvl: 25, price: 5000, color: 0xff4d1a, stats: { for: 3, vit: 3, int: 3, esp: 3 }, desc: 'Ainda bate. Recompensa exclusiva do Coração do Vulcão.' },
  // ---------------- CONSUMÍVEIS / COMIDAS ----------------
  pocao_vida_s: { name: 'Poção de Vida Superior', type: 'consumable', heal: 420, rarity: 'raro', price: 120, color: 0xff1f4a, stack: 20, desc: 'Restaura 420 de vida.' },
  pocao_energia_g: { name: 'Poção de Energia Grande', type: 'consumable', energy: 150, rarity: 'incomum', price: 50, color: 0x2fa8ff, stack: 20, desc: 'Restaura 150 de energia.' },
  elixir_forca: { name: 'Elixir de Força', type: 'consumable', rarity: 'raro', price: 160, color: 0xff8a3d, stack: 10, buff: { id: 'elixir', name: 'Elixir de Força', dur: 180, dmg: 0.12 }, desc: '+12% de dano por 3 minutos.' },
  peixe_assado: { name: 'Peixe Assado', type: 'consumable', food: true, rarity: 'comum', price: 12, color: 0xd9a066, stack: 20, buff: { id: 'food', name: 'Bem alimentado', dur: 300, hpRegen: 2 }, desc: '+2 de vida por segundo por 5 minutos.' },
  cha_ervas: { name: 'Chá de Ervas', type: 'consumable', food: true, rarity: 'comum', price: 14, color: 0x9be7a0, stack: 20, buff: { id: 'food', name: 'Chá revigorante', dur: 300, energyRegen: 0.25 }, desc: '+25% de regeneração de energia por 5 minutos.' },
  ensopado_cogumelos: { name: 'Ensopado de Cogumelos', type: 'consumable', food: true, rarity: 'incomum', price: 40, color: 0xb5835a, stack: 20, buff: { id: 'food', name: 'Ensopado quente', dur: 300, dmg: 0.08 }, desc: '+8% de dano por 5 minutos.' },
  enguia_grelhada: { name: 'Enguia Grelhada', type: 'consumable', food: true, rarity: 'incomum', price: 60, color: 0x8a9f5a, stack: 20, buff: { id: 'food', name: 'Enguia grelhada', dur: 420, hpRegen: 5, maxHp: 0.05 }, desc: '+5 vida/s e +5% de vida máxima por 7 minutos.' },
  banquete_vulcao: { name: 'Banquete Vulcânico', type: 'consumable', food: true, rarity: 'raro', price: 150, color: 0xff6a3d, stack: 10, buff: { id: 'food', name: 'Banquete vulcânico', dur: 600, dmg: 0.1, speed: 0.06, hpRegen: 4 }, desc: '+10% dano, +6% velocidade e +4 vida/s por 10 minutos.' },
  // ---------------- MATERIAIS ----------------
  prata: { name: 'Minério de Prata', type: 'material', rarity: 'incomum', price: 14, color: 0xdfe6ee, stack: 99, desc: 'Encontrado nas rochas da Ilha das Brumas.' },
  obsidiana: { name: 'Obsidiana', type: 'material', rarity: 'raro', price: 30, color: 0x3a2f45, stack: 99, desc: 'Vidro vulcânico.' },
  rubi_igneo: { name: 'Rubi Ígneo', type: 'material', rarity: 'epico', price: 140, color: 0xff2a4a, stack: 99, desc: 'Gema rara das cavernas do vulcão.' },
  madeira_antiga: { name: 'Madeira Antiga', type: 'material', rarity: 'incomum', price: 10, color: 0x5a4a3a, stack: 99, desc: 'Das árvores milenares das Brumas.' },
  madeira_cinzas: { name: 'Madeira de Cinzas', type: 'material', rarity: 'raro', price: 22, color: 0x4a4040, stack: 99, desc: 'Resistente ao fogo.' },
  musgo_brumal: { name: 'Musgo Brumal', type: 'material', rarity: 'incomum', price: 9, color: 0x8fd8c8, stack: 99, desc: 'Brilha fracamente na névoa.' },
  cogumelo_pantano: { name: 'Cogumelo do Pântano', type: 'material', rarity: 'comum', price: 6, color: 0xb57ad9, stack: 99, desc: 'Comestível depois de cozido.' },
  flor_brasa: { name: 'Flor de Brasa', type: 'material', rarity: 'raro', price: 26, color: 0xff6a3d, stack: 99, desc: 'Cresce perto da lava.' },
  peixe_comum: { name: 'Peixe Prateado', type: 'material', rarity: 'comum', price: 4, color: 0xa8c8e0, stack: 99, desc: 'Pescado nas águas calmas.' },
  enguia_brumas: { name: 'Enguia das Brumas', type: 'material', rarity: 'incomum', price: 12, color: 0x5a8f7a, stack: 99, desc: 'Escorregadia.' },
  peixe_brasa: { name: 'Peixe-Brasa', type: 'material', rarity: 'raro', price: 28, color: 0xff8a5a, stack: 99, desc: 'Vive em águas termais.' },
  lingote_ferro: { name: 'Lingote de Ferro', type: 'material', rarity: 'comum', price: 16, color: 0xa7b1bc, stack: 99, desc: 'Produzido na ferraria.' },
  lingote_prata: { name: 'Lingote de Prata', type: 'material', rarity: 'incomum', price: 34, color: 0xeef3f8, stack: 99, desc: 'Produzido na ferraria.' },
  tabua: { name: 'Tábua', type: 'material', rarity: 'comum', price: 7, color: 0xc9a06b, stack: 99, desc: 'Produzida na carpintaria.' },
  tabua_antiga: { name: 'Tábua Antiga', type: 'material', rarity: 'incomum', price: 24, color: 0x8a6a4a, stack: 99, desc: 'Produzida na carpintaria.' },
  essencia_espectral: { name: 'Essência Espectral', type: 'material', rarity: 'incomum', price: 18, color: 0x9bffd8, stack: 99, desc: 'Resto de um Espectro da Névoa.' },
  escama_pantano: { name: 'Escama do Pântano', type: 'material', rarity: 'comum', price: 9, color: 0x6f9f5a, stack: 99, desc: 'Dura e úmida.' },
  seda_aranha: { name: 'Seda de Aranha', type: 'material', rarity: 'comum', price: 8, color: 0xeeeeee, stack: 99, desc: 'Fio resistente.' },
  carapaca_magma: { name: 'Carapaça de Magma', type: 'material', rarity: 'incomum', price: 20, color: 0x8a3a2a, stack: 99, desc: 'Ainda morna.' },
  cinza_viva: { name: 'Cinza Viva', type: 'material', rarity: 'incomum', price: 16, color: 0x9a8a8a, stack: 99, desc: 'Brasa que flutua sozinha.' },
  fragmento_runico: { name: 'Fragmento Rúnico', type: 'material', rarity: 'raro', price: 60, color: 0x8f7bff, stack: 99, desc: 'Pedaço de uma runa da civilização esquecida.' },
  escama_dragao: { name: 'Escama de Dragão', type: 'material', rarity: 'lendario', price: 400, color: 0xc0392b, stack: 99, desc: 'Escama de Ignarok.' },
  // ---------------- ITENS DE MISSÃO ----------------
  tabuleta_runica: { name: 'Tabuleta Rúnica', type: 'quest', rarity: 'raro', price: 0, color: 0x8f7bff, stack: 1, desc: 'Registro da civilização esquecida das Brumas.' },
  diario_capataz: { name: 'Diário do Capataz', type: 'quest', rarity: 'raro', price: 0, color: 0xd9b07a, stack: 1, desc: 'As últimas páginas falam de vozes nas minas.' },
};

// Peso das armaduras antigas (sem mudar nomes nem atributos).
export const LEGACY_WEIGHTS = { tunica_viajante: 'leve', manto_arcano: 'leve', cota_malha: 'media' };
export const WEIGHTS = {
  leve: { name: 'Leve', speed: 0, dodge: 0, defMult: 1 },
  media: { name: 'Média', speed: -0.03, dodge: 0.1, defMult: 1.05 },
  pesada: { name: 'Pesada', speed: -0.08, dodge: 0.25, defMult: 1.12 },
};
