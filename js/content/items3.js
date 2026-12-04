// content/items3.js — itens da Atualização 3.0: equipamentos 30–40, conjuntos com bônus por peça,
// lendários com características próprias (trait), materiais, consumíveis, montarias e ferramentas.
// Campos novos (opcionais): set — conjunto · trait — efeito especial (rules.js → TRAITS)
//   type 'mount' (usar = aprender a montaria) · type 'tool' (ferramenta de profissão: basta carregar)
//   use: 'respec' (redistribui especializações) · q (instância): qualidade de produção 0–4
export const ITEMS3 = {
  // ---------------- ARMAS 30–40 ----------------
  espada_eryndor: { name: 'Espada de Eryndor', type: 'weapon', wtype: 'sword', style: 'leve', model: 'rapier', dmg: 82, spd: 1.15, reach: 1.0, rarity: 'raro', lvl: 30, price: 5200, color: 0xe8f4ff, stats: { agi: 5, pre: 3 }, desc: 'Lâmina leve da guarda real de Eryndor.' },
  lamina_prismatica: { name: 'Lâmina Prismática', type: 'weapon', wtype: 'sword', style: 'magica', model: 'runeblade', element: 'gelo', dmg: 96, rarity: 'epico', lvl: 34, price: 8200, color: 0x9fe8ff, glowColor: 0xbfe6ff, stats: { int: 5, pre: 5 }, desc: 'Forjada com cristal prismático. Golpes deixam o alvo lento.' },
  machado_sentinela: { name: 'Machado da Sentinela', type: 'weapon', wtype: 'axe', style: 'batalha', model: 'doubleaxe', dmg: 92, rarity: 'raro', lvl: 30, price: 5400, color: 0xd8c8a0, stats: { for: 6, vit: 2 }, desc: 'Lâminas gêmeas com o selo da Sentinela.' },
  machado_ancestral: { name: 'Machado Ancestral', type: 'weapon', wtype: 'axe', style: 'elemental', model: 'elemaxe', element: 'natureza', dmg: 108, rarity: 'epico', lvl: 35, price: 8800, color: 0x7dff6a, stats: { for: 6, esp: 3 }, desc: 'Madeira de Lúmen petrificada. Cada acerto restaura vida.' },
  cajado_lumen: { name: 'Cajado de Lúmen', type: 'weapon', wtype: 'staff', style: 'natureza', model: 'naturestaff', element: 'arcano', dmg: 78, rarity: 'raro', lvl: 30, price: 5300, color: 0xffe08a, stats: { int: 6, esp: 3 }, desc: 'Ilumina o caminho e o inimigo.' },
  cajado_estelar: { name: 'Cajado Estelar', type: 'weapon', wtype: 'staff', style: 'gelo', model: 'icestaff', element: 'gelo', dmg: 94, rarity: 'epico', lvl: 35, price: 9000, color: 0xbfd8ff, stats: { int: 7, pre: 3 }, desc: 'Pó estelar condensado em madeira de Lúmen.' },
  // Lendários (cada um com uma característica própria)
  alvorada_aurelion: { name: 'Alvorada de Aurelion', type: 'weapon', wtype: 'sword', style: 'pesada', model: 'greatsword', dmg: 128, spd: 0.85, reach: 1.3, rarity: 'lendario', lvl: 38, price: 16000, color: 0xfff0a0, glowColor: 0xffd36b, trait: 'alvorada', stats: { for: 6, vit: 4, esp: 4 }, desc: 'A espada do Guardião Esquecido. Acertos críticos restauram vida.' },
  grimorio_eterno: { name: 'Grimório Eterno', type: 'weapon', wtype: 'staff', style: 'fogo', model: 'firestaff', element: 'arcano', dmg: 118, rarity: 'lendario', lvl: 36, price: 16000, color: 0xd0b0ff, trait: 'eco', stats: { int: 8, esp: 5 }, desc: 'O último livro do Bibliotecário. Às vezes um feitiço ecoa e acerta de novo.' },
  // ---------------- CONJUNTO DO COMBATENTE ----------------
  elmo_combatente: { name: 'Elmo do Combatente', type: 'helmet', model: 'greathelm', set: 'combatente', def: 26, rarity: 'epico', lvl: 33, price: 4200, color: 0xc8b090, stats: { for: 3, vit: 2 }, desc: 'Conjunto do Combatente.' },
  peitoral_combatente: { name: 'Peitoral do Combatente', type: 'armor', model: 'plate', weight: 'pesada', set: 'combatente', def: 62, rarity: 'epico', lvl: 34, price: 6400, color: 0xc8b090, stats: { for: 4, vit: 4 }, desc: 'Conjunto do Combatente.' },
  anel_combatente: { name: 'Anel do Combatente', type: 'ring', set: 'combatente', rarity: 'epico', lvl: 32, price: 3600, color: 0xd8a060, stats: { for: 5, pre: 2 }, desc: 'Conjunto do Combatente.' },
  amuleto_combatente: { name: 'Amuleto do Combatente', type: 'amulet', set: 'combatente', rarity: 'epico', lvl: 33, price: 3800, color: 0xd8a060, stats: { for: 4, agi: 3 }, desc: 'Conjunto do Combatente.' },
  reliquia_combatente: { name: 'Estandarte do Combatente', type: 'relic', set: 'combatente', rarity: 'epico', lvl: 35, price: 4400, color: 0xc0392b, stats: { for: 4, vit: 3 }, desc: 'Conjunto do Combatente.' },
  // ---------------- CONJUNTO DO ARCANISTA ----------------
  capuz_arcanista: { name: 'Capuz do Arcanista', type: 'helmet', model: 'hood2', set: 'arcanista', def: 14, rarity: 'epico', lvl: 33, price: 4200, color: 0x6b4bd8, stats: { int: 4, esp: 2 }, desc: 'Conjunto do Arcanista.' },
  manto_arcanista: { name: 'Manto do Arcanista', type: 'armor', model: 'robe', weight: 'leve', set: 'arcanista', def: 26, rarity: 'epico', lvl: 34, price: 6400, color: 0x4a3ab8, stats: { int: 6, esp: 4 }, desc: 'Conjunto do Arcanista.' },
  anel_arcanista: { name: 'Anel do Arcanista', type: 'ring', set: 'arcanista', rarity: 'epico', lvl: 32, price: 3600, color: 0xb07bff, stats: { int: 5, pre: 2 }, desc: 'Conjunto do Arcanista.' },
  amuleto_arcanista: { name: 'Amuleto do Arcanista', type: 'amulet', set: 'arcanista', rarity: 'epico', lvl: 33, price: 3800, color: 0xb07bff, stats: { int: 4, esp: 3 }, desc: 'Conjunto do Arcanista.' },
  reliquia_arcanista: { name: 'Orbe do Arcanista', type: 'relic', set: 'arcanista', rarity: 'epico', lvl: 35, price: 4400, color: 0xd0b0ff, stats: { int: 5, esp: 2 }, desc: 'Conjunto do Arcanista.' },
  // ---------------- CONJUNTO DO GUARDIÃO ----------------
  elmo_guardiao: { name: 'Elmo do Guardião', type: 'helmet', model: 'greathelm', set: 'guardiao', def: 30, rarity: 'epico', lvl: 33, price: 4200, color: 0xfff0c0, stats: { vit: 4, esp: 2 }, desc: 'Conjunto do Guardião.' },
  egide_guardiao: { name: 'Égide do Guardião', type: 'armor', model: 'scale', weight: 'media', set: 'guardiao', def: 56, rarity: 'epico', lvl: 34, price: 6400, color: 0xe8d8a0, stats: { vit: 5, esp: 4 }, desc: 'Conjunto do Guardião.' },
  anel_guardiao: { name: 'Anel do Guardião', type: 'ring', set: 'guardiao', rarity: 'epico', lvl: 32, price: 3600, color: 0xfff0a0, stats: { vit: 4, esp: 3 }, desc: 'Conjunto do Guardião.' },
  amuleto_guardiao: { name: 'Amuleto do Guardião', type: 'amulet', set: 'guardiao', rarity: 'epico', lvl: 33, price: 3800, color: 0xfff0a0, stats: { esp: 5, vit: 2 }, desc: 'Conjunto do Guardião.' },
  reliquia_guardiao: { name: 'Lanterna do Guardião', type: 'relic', set: 'guardiao', rarity: 'epico', lvl: 35, price: 4400, color: 0xffe08a, stats: { vit: 4, esp: 3 }, desc: 'Conjunto do Guardião.' },
  // ---------------- CONJUNTO DO EXPLORADOR DE LÚMEN ----------------
  capuz_lumen: { name: 'Capuz do Explorador de Lúmen', type: 'helmet', model: 'hood2', set: 'explorador', def: 18, rarity: 'raro', lvl: 30, price: 2600, color: 0x5a7a6a, stats: { agi: 4, pre: 2 }, desc: 'Conjunto do Explorador.' },
  gibao_lumen: { name: 'Gibão do Explorador de Lúmen', type: 'armor', model: 'jerkin', weight: 'leve', set: 'explorador', def: 34, rarity: 'raro', lvl: 31, price: 3800, color: 0x6a5a3a, stats: { agi: 5, vit: 2 }, desc: 'Conjunto do Explorador.' },
  anel_lumen: { name: 'Anel do Explorador de Lúmen', type: 'ring', set: 'explorador', rarity: 'raro', lvl: 30, price: 2400, color: 0x9be7a0, stats: { agi: 3, pre: 3 }, desc: 'Conjunto do Explorador.' },
  amuleto_lumen: { name: 'Amuleto de Lúmen', type: 'amulet', set: 'explorador', rarity: 'raro', lvl: 29, price: 2400, color: 0xffe08a, stats: { agi: 3, esp: 3 }, desc: 'Conjunto do Explorador. Brilha como a vila.' },
  reliquia_lumen: { name: 'Bússola de Lúmen', type: 'relic', set: 'explorador', rarity: 'raro', lvl: 32, price: 2800, color: 0xd9b07a, stats: { agi: 3, pre: 3 }, desc: 'Conjunto do Explorador.' },
  // ---------------- CONJUNTO DO MESTRE ARTESÃO (profissões) ----------------
  chapeu_artesao: { name: 'Chapéu do Mestre Artesão', type: 'helmet', model: 'hood2', set: 'artesao', def: 10, rarity: 'raro', lvl: 20, price: 1800, color: 0x8a6a4a, stats: { esp: 2, pre: 2 }, desc: 'Conjunto do Artesão: melhora as profissões.' },
  avental_artesao: { name: 'Avental do Mestre Artesão', type: 'armor', model: 'jerkin', weight: 'leve', set: 'artesao', def: 18, rarity: 'raro', lvl: 20, price: 2200, color: 0x6b4426, stats: { vit: 2, esp: 2 }, desc: 'Conjunto do Artesão.' },
  anel_artesao: { name: 'Anel do Mestre Artesão', type: 'ring', set: 'artesao', rarity: 'raro', lvl: 20, price: 1600, color: 0xd28a4a, stats: { pre: 3 }, desc: 'Conjunto do Artesão.' },
  amuleto_artesao: { name: 'Amuleto do Mestre Artesão', type: 'amulet', set: 'artesao', rarity: 'raro', lvl: 20, price: 1600, color: 0xd28a4a, stats: { esp: 3 }, desc: 'Conjunto do Artesão.' },
  reliquia_artesao: { name: 'Caixa de Ferramentas do Mestre', type: 'relic', set: 'artesao', rarity: 'raro', lvl: 20, price: 2000, color: 0x9a8a7a, stats: { for: 1, pre: 2 }, desc: 'Conjunto do Artesão.' },
  // ---------------- AVULSOS / LENDÁRIOS ----------------
  elmo_eryndor: { name: 'Elmo de Eryndor', type: 'helmet', model: 'greathelm', def: 22, rarity: 'raro', lvl: 30, price: 3000, color: 0xe8f4ff, stats: { vit: 3, for: 2 }, desc: 'Elmo da guarda real.' },
  manto_lumen: { name: 'Manto de Lúmen', type: 'armor', model: 'robe', weight: 'leve', def: 28, rarity: 'raro', lvl: 30, price: 4200, color: 0xffe8b0, stats: { int: 4, esp: 4 }, desc: 'Tecido que guarda a luz do dia.' },
  anel_eco: { name: 'Anel do Eco', type: 'ring', rarity: 'raro', lvl: 30, price: 2800, color: 0xbfe0ff, stats: { pre: 4, agi: 2 }, desc: 'Sussurra de volta tudo o que você diz.' },
  veu_nyxara: { name: 'Véu de Nyxara', type: 'helmet', model: 'hood2', def: 18, rarity: 'lendario', lvl: 20, price: 9000, color: 0x4fe0d2, trait: 'sombra', stats: { agi: 4, pre: 4, int: 3 }, desc: 'Esquivas perfeitas concedem +25% de chance de crítico por 4 s.' },
  coracao_prismatico: { name: 'Coração Prismático', type: 'relic', rarity: 'lendario', lvl: 38, price: 18000, color: 0x9fe8ff, trait: 'prisma', stats: { int: 5, for: 5, pre: 4 }, desc: 'Acertos têm 20% de chance de aplicar queimadura, lentidão ou veneno.' },
  eco_seraphel: { name: 'Eco de Seraphel', type: 'amulet', rarity: 'lendario', lvl: 40, price: 22000, color: 0xfff0a0, trait: 'executor', stats: { for: 4, int: 4, pre: 5, vit: 3 }, desc: '+25% de dano contra alvos com menos de 30% de vida.' },
  // ---------------- CONSUMÍVEIS ----------------
  elixir_lumen: { name: 'Elixir de Lúmen', type: 'consumable', rarity: 'raro', price: 320, color: 0xffe08a, stack: 10, buff: { id: 'elixir', name: 'Elixir de Lúmen', dur: 240, dmg: 0.15, energyRegen: 0.2 }, desc: '+15% de dano e +20% de energia por 4 minutos.' },
  tonico_espirito: { name: 'Tônico do Espírito', type: 'consumable', heal: 900, energy: 120, rarity: 'raro', price: 260, color: 0xbfe0ff, stack: 20, desc: 'Restaura 900 de vida e 120 de energia.' },
  sopa_lunar: { name: 'Sopa Lunar', type: 'consumable', food: true, rarity: 'raro', price: 220, color: 0xbfd8ff, stack: 10, buff: { id: 'food', name: 'Sopa lunar', dur: 600, hpRegen: 8, maxHp: 0.08, dr: 0.05 }, desc: '+8 vida/s, +8% de vida máxima e -5% de dano recebido por 10 minutos.' },
  tomo_recomeco: { name: 'Tomo do Recomeço', type: 'consumable', use: 'respec', rarity: 'epico', price: 2500, color: 0xd0b0ff, stack: 5, desc: 'Devolve todos os pontos de especialização para redistribuir.' },
  // ---------------- MATERIAIS ----------------
  pedra_runica: { name: 'Pedra Rúnica', type: 'material', rarity: 'incomum', price: 40, color: 0x9bd8ff, stack: 99, desc: 'Fragmento de um Guardião Rúnico.' },
  essencia_antiga: { name: 'Essência Antiga', type: 'material', rarity: 'epico', price: 260, color: 0xfff0a0, stack: 99, desc: 'Energia pura de Eryndor. Usada em encantamentos.' },
  ectoplasma_luz: { name: 'Ectoplasma de Luz', type: 'material', rarity: 'incomum', price: 36, color: 0xbfe0ff, stack: 99, desc: 'Resto de um Espírito Errante.' },
  cristal_prismatico: { name: 'Cristal Prismático', type: 'material', rarity: 'raro', price: 90, color: 0x9fe8ff, stack: 99, desc: 'Refrata a luz em sete cores.' },
  po_estelar: { name: 'Pó Estelar', type: 'material', rarity: 'incomum', price: 44, color: 0xe8f0ff, stack: 99, desc: 'Brilha mesmo no escuro. Usado em encantamentos.' },
  flecha_eryndor: { name: 'Flecha de Eryndor', type: 'material', rarity: 'comum', price: 18, color: 0xe8d8b0, stack: 99, desc: 'Ponta de prata antiga.' },
  couro_ancestral: { name: 'Couro Ancestral', type: 'material', rarity: 'incomum', price: 42, color: 0x6a8a4a, stack: 99, desc: 'Coberto de musgo que nunca seca.' },
  nucleo_sentinela: { name: 'Núcleo de Sentinela', type: 'material', rarity: 'raro', price: 120, color: 0xffe08a, stack: 99, desc: 'O olho de uma Sentinela Antiga.' },
  pagina_arcana: { name: 'Página Arcana', type: 'material', rarity: 'incomum', price: 38, color: 0xf4ecd8, stack: 99, desc: 'Ainda contém palavras de poder.' },
  tinta_eterna: { name: 'Tinta Eterna', type: 'material', rarity: 'raro', price: 140, color: 0x3a2a6a, stack: 99, desc: 'Nunca seca. Usada em encantamentos.' },
  grimorio_fragmento: { name: 'Fragmento de Grimório', type: 'material', rarity: 'epico', price: 300, color: 0xd0b0ff, stack: 99, desc: 'Parte de um livro de magia antiga.' },
  fragmento_estelar: { name: 'Fragmento Estelar', type: 'material', rarity: 'epico', price: 320, color: 0xfff8e0, stack: 99, desc: 'Caiu do céu sobre o Abismo.' },
  flor_estelar: { name: 'Flor Estelar', type: 'material', rarity: 'raro', price: 70, color: 0xe8e0ff, stack: 99, desc: 'Floresce no Jardim Suspenso.' },
  madeira_lumen: { name: 'Madeira de Lúmen', type: 'material', rarity: 'raro', price: 48, color: 0xd8c890, stack: 99, desc: 'Madeira clara que brilha ao entardecer.' },
  lingote_lumen: { name: 'Lingote de Luz', type: 'material', rarity: 'raro', price: 160, color: 0xfff0c0, stack: 99, desc: 'Prata de Lúmen fundida com cristal.' },
  prata_lumen: { name: 'Prata de Lúmen', type: 'material', rarity: 'raro', price: 64, color: 0xf8f0d8, stack: 99, desc: 'Veios claros nas ruínas.' },
  peixe_lunar: { name: 'Peixe Lunar', type: 'material', rarity: 'raro', price: 60, color: 0xbfd8ff, stack: 99, desc: 'Brilha no Lago das Almas.' },
  // ---------------- ITENS DE MISSÃO ----------------
  placa_eryndor: { name: 'Placa de Eryndor', type: 'quest', rarity: 'raro', price: 0, color: 0x9bd8ff, stack: 1, desc: 'Inscrições sobre a queda de Eryndor.' },
  // ---------------- MONTARIAS (usar = aprender) ----------------
  montaria_cavalo: { name: 'Sela: Cavalo das Planícies', type: 'mount', mount: 'cavalo', rarity: 'incomum', lvl: 5, price: 1500, color: 0x9a6a3a, desc: 'Use para aprender a montaria Cavalo das Planícies.' },
  montaria_lobo: { name: 'Sela: Lobo das Brumas', type: 'mount', mount: 'lobo', rarity: 'raro', lvl: 12, price: 0, color: 0x8fa8b0, noSell: true, desc: 'Use para aprender a montaria Lobo das Brumas.' },
  montaria_javali: { name: 'Sela: Javali de Guerra', type: 'mount', mount: 'javali', rarity: 'raro', lvl: 10, price: 0, color: 0x6a4a3a, noSell: true, desc: 'Use para aprender a montaria Javali de Guerra.' },
  montaria_raposa: { name: 'Sela: Raposa Cristalina', type: 'mount', mount: 'raposa', rarity: 'epico', lvl: 30, price: 0, color: 0x9fe8ff, desc: 'Use para aprender a montaria Raposa Cristalina.' },
  montaria_lagarto: { name: 'Sela: Lagarto Vulcânico', type: 'mount', mount: 'lagarto', rarity: 'raro', lvl: 20, price: 0, color: 0xc0392b, noSell: true, desc: 'Use para aprender a montaria Lagarto Vulcânico.' },
  montaria_cervo: { name: 'Sela: Cervo Ancestral', type: 'mount', mount: 'cervo', rarity: 'epico', lvl: 30, price: 0, color: 0xfff0a0, noSell: true, desc: 'Use para aprender a montaria Cervo Ancestral.' },
  montaria_dunas: { name: 'Sela: Escaravelho das Dunas', type: 'mount', mount: 'dunas', rarity: 'epico', lvl: 15, price: 0, color: 0xd9b07a, desc: 'Use para aprender a montaria Escaravelho das Dunas (Criatura das Dunas).' },
  montaria_corcel: { name: 'Sela: Corcel das Almas', type: 'mount', mount: 'corcel', rarity: 'lendario', lvl: 35, price: 0, color: 0xbfe0ff, desc: 'Use para aprender a montaria Corcel das Almas.' },
  // ---------------- FERRAMENTAS DE PROFISSÃO (basta estar no inventário) ----------------
  picareta_mestre: { name: 'Picareta de Mestre', type: 'tool', prof: 'mineracao', tool: { speed: 0.25, extra: 0.1 }, rarity: 'raro', lvl: 10, price: 1800, color: 0xb8c4d0, desc: 'Mineração: coleta 25% mais rápida e +10% de chance de material extra.' },
  machadinha_mestre: { name: 'Machadinha de Mestre', type: 'tool', prof: 'lenhador', tool: { speed: 0.25, extra: 0.1 }, rarity: 'raro', lvl: 10, price: 1800, color: 0x9a6a3a, desc: 'Corte de Madeira: coleta 25% mais rápida e +10% de chance de material extra.' },
  foice_mestre: { name: 'Foice de Mestre', type: 'tool', prof: 'herbalismo', tool: { speed: 0.25, extra: 0.1 }, rarity: 'raro', lvl: 10, price: 1800, color: 0x9be7a0, desc: 'Coleta de Ervas: 25% mais rápida e +10% de chance de material extra.' },
  vara_mestre: { name: 'Vara de Pesca de Mestre', type: 'tool', prof: 'pesca', tool: { zone: 0.05 }, rarity: 'raro', lvl: 10, price: 1800, color: 0xd9b07a, desc: 'Pesca: faixa verde maior.' },
  martelo_mestre: { name: 'Martelo de Mestre', type: 'tool', prof: 'ferraria', tool: { quality: 0.1 }, rarity: 'raro', lvl: 10, price: 0, color: 0x8a8f99, desc: 'Ferraria: +10% de chance de qualidade superior.' },
  pena_encantador: { name: 'Pena do Encantador', type: 'tool', prof: 'encantamento', tool: { save: 0.15 }, rarity: 'epico', lvl: 20, price: 4200, color: 0xd0b0ff, desc: 'Encantamento: 15% de chance de não gastar o material principal.' },
};
