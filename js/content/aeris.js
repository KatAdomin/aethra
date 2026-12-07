// content/aeris.js — Picos de Aeris (níveis 70–80), Atualização 4.4.
// Platôs flutuantes sobre um mar de nuvens: a Cidadela de Aeris, jardins suspensos, ninhos de grifos,
// a Forja Estelar, o Templo da Tempestade e a Cidadela das Estrelas, onde a campanha termina.

export const AERIS_INFO = {
  name: 'Picos de Aeris', seed: 8080, active: true, level: '70-80', minLevel: 70, requiresVisit: 'sahrim',
  desc: 'Ilhas que flutuam acima das nuvens, ligadas por pontes de luz. Grifos, valquírias caídas e o trono dos ventos.',
  size: 600, gridN: 140, sky: true,
  bounds: { cx: 0, cz: 0, r: 262 }, respawn: { x: 0, z: 196 }, port: { x: 0, z: 254 }, start: { x: 0, z: 236, f: Math.PI },
  mapReward: { xp: 130000, items: [['amuleto_aeris', 1], ['pocao_vida_a', 5]] },
  weather: { sol: 0.55, chuva: 0.1, neblina: 0.15, tempestade: 0.2 },
};

export const AERIS_LOCATIONS = {
  aer_porto: { island: 'aeris', name: 'Porto Celeste', x: 0, z: 200, r: 36 },
  aer_cidadela: { island: 'aeris', name: 'Cidadela de Aeris', x: 0, z: -40, r: 44 },
  aer_jardins: { island: 'aeris', name: 'Jardins Suspensos', x: -150, z: 120, r: 44 },
  aer_ninho: { island: 'aeris', name: 'Ninho dos Grifos', x: 160, z: 130, r: 42 },
  aer_forja: { island: 'aeris', name: 'Forja Estelar', x: -170, z: -40, r: 34 },
  aer_templo: { island: 'aeris', name: 'Templo da Tempestade', x: 160, z: -110, r: 38 },
  aer_observatorio: { island: 'aeris', name: 'Observatório Astral', x: -90, z: -170, r: 30 },
  aer_ponte: { island: 'aeris', name: 'Ponte do Arco-Íris', x: 70, z: 70, r: 26 },
  aer_bosque: { island: 'aeris', name: 'Bosque de Cristal', x: -40, z: 80, r: 38 },
  aer_trono: { island: 'aeris', name: 'Trono dos Ventos', x: 60, z: -200, r: 26 },
  // segredos
  aer_ilhota: { island: 'aeris', name: 'Ilhota Errante', x: 226, z: 30, r: 10, secret: true },
  aer_sino: { island: 'aeris', name: 'Sino dos Ventos', x: -232, z: 60, r: 9, secret: true },
  aer_estrela: { island: 'aeris', name: 'Cratera da Estrela Caída', x: -20, z: -240, r: 9, secret: true },
};

export const AERIS_ROADS = [
  [[0, 234], [0, 200], [0, 140], [-20, 80], [0, 0], [0, -40]],      // porto → Bosque → Cidadela
  [[0, 200], [70, 160], [70, 70], [160, 130]],                      // porto → Ponte → Ninho
  [[0, 200], [-80, 160], [-150, 120]],                              // porto → Jardins
  [[0, -40], [-90, -40], [-170, -40]],                              // Cidadela → Forja
  [[0, -40], [90, -80], [160, -110]],                               // Cidadela → Templo
  [[-170, -40], [-130, -110], [-90, -170]],                         // Forja → Observatório
  [[160, -110], [100, -170], [60, -200]],                           // Templo → Trono
];

export const AERIS_SPAWNS = {
  aeris: [
    { type: 'grifo_selvagem', x: 70, z: 150, n: 4, lvl: [70, 71], r: 18 },
    { type: 'grifo_selvagem', x: 150, z: 110, n: 3, lvl: [71, 72], r: 16 },
    { type: 'valquiria_caida', x: -40, z: 60, n: 4, lvl: [71, 72], r: 16 },
    { type: 'valquiria_caida', x: 20, z: -10, n: 3, lvl: [72, 73], r: 14 },
    { type: 'elemental_tempestade', x: -150, z: 110, n: 4, lvl: [72, 74], r: 18 },
    { type: 'elemental_tempestade', x: 150, z: -80, n: 3, lvl: [73, 74], r: 14 },
    { type: 'golem_celeste', x: -160, z: -30, n: 3, lvl: [74, 75], r: 14 },
    { type: 'golem_celeste', x: -60, z: -70, n: 2, lvl: [75, 76], r: 10 },
    { type: 'serpente_celeste', x: 90, z: -150, n: 2, lvl: [75, 77], r: 16 },
    { type: 'serpente_celeste', x: -110, z: 40, n: 2, lvl: [76, 77], r: 14 },
    { type: 'sentinela_astral', x: -90, z: -160, n: 4, lvl: [76, 78], r: 16 },
    { type: 'sentinela_astral', x: 50, z: -180, n: 3, lvl: [77, 78], r: 12 },
    // chefes regionais
    { type: 'aethon_grifo_rei', x: 168, z: 144, n: 1, lvl: [77, 77], r: 1 },
    { type: 'tempestarion', x: 164, z: -124, n: 1, lvl: [79, 79], r: 1 },
  ],
  dg_cidadela: [
    { type: 'valquiria_caida', x: 0, z: -34, n: 4, lvl: [78, 78], r: 7, room: 1 },
    { type: 'sentinela_astral', x: 26, z: -68, n: 3, lvl: [78, 79], r: 6, room: 2 },
    { type: 'golem_celeste', x: 26, z: -68, n: 1, lvl: [79, 79], r: 4, room: 2 },
    { type: 'elemental_tempestade', x: 0, z: -102, n: 3, lvl: [79, 80], r: 7, room: 3 },
    { type: 'serpente_celeste', x: 0, z: -102, n: 1, lvl: [80, 80], r: 4, room: 3 },
    { type: 'astraea', x: 0, z: -146, n: 1, lvl: [80, 80], r: 1, room: 4 },
  ],
};

export const AERIS_DUNGEONS = {
  dg_cidadela: { name: 'Cidadela das Estrelas', island: 'aeris', level: '78-80', minLevel: 75, rec: 78, theme: 'cidadela',
    entrance: { x: 0, z: -84 }, exitTo: { x: 0, z: -74 },
    rooms: [[0, 0, 18, 18], [0, -34, 24, 22], [26, -68, 24, 24], [0, -102, 28, 24], [0, -146, 40, 38]],
    traps: [{ kind: 'runas', x: 0, z: -22, w: 8, d: 6, period: 1.9 }, { kind: 'cristais', x: 16, z: -68, w: 6, d: 8, period: 1.7 }, { kind: 'runas', x: 0, z: -122, w: 10, d: 6, period: 1.8 }],
    pillars: { room: 3, list: [[-10, -96], [10, -96], [0, -110]], hp: 1 },
    chests: [{ id: 'dgc_c1', x: 9, z: -42, loot: [['po_estelar_puro', 3], ['pocao_vida_a', 2]], gold: 5400 },
      { id: 'dgc_sec', x: 36, z: -76, secret: true, loot: [['nucleo_astral', 1], ['pena_grifo', 4]], gold: 6400 },
      { id: 'dgc_boss', x: 0, z: -162, rich: true, loot: [['lagrima_astraea', 1], ['espada_astraea', 1], ['cajado_astral', 1]], gold: 12000, afterBoss: true, perRun: true, lootCh: 0.22 }] },
};

export const AERIS_ENEMIES = {
  grifo_selvagem: { name: 'Grifo Selvagem', model: 'wild_griffin', hp: 6200, dmg: 190, speed: 7.4, xp: 8200, gold: [420, 580], aggro: 22, attackRange: 3.2, radius: 1.4, height: 2.8, poise: 2, move: 'melee', lvlRef: 70, scale: 0.9,
    res: { fisico: 0.85, arcano: 0.8, terra: 1.4 }, element: 'fisico', desc: 'Mergulham do alto com as garras abertas. Atacam quem chega perto do ninho.',
    attacks: [{ type: 'melee', range: 3.4, arc: 1.8, windup: 0.5, mult: 1.0, cd: 1.3 }, { type: 'leap', range: 14, windup: 0.7, mult: 1.4, radius: 3, cd: 5 }],
    drops: [{ id: 'pena_grifo', ch: 0.7 }, { id: 'garra_grifo', ch: 0.18 }] },
  valquiria_caida: { name: 'Valquíria Caída', model: 'fallen_valkyrie', hp: 6600, dmg: 198, speed: 6.4, xp: 8600, gold: [430, 600], aggro: 22, attackRange: 3.4, radius: 0.8, height: 2.2, poise: 2, move: 'melee', lvlRef: 71,
    res: { luz: 0.5, arcano: 0.8, fogo: 1.3 }, element: 'luz', desc: 'Guardiãs de Aeris que perderam as asas brancas. As de agora são escuras.',
    attacks: [{ type: 'melee', range: 3.6, arc: 1.6, windup: 0.5, mult: 1.0, cd: 1.3 }, { type: 'lunge', range: 13, windup: 0.6, mult: 1.4, cd: 4.5 }, { type: 'proj', range: [5, 20], windup: 1.0, speed: 34, mult: 1.6, color: 0xb8a8ff, cd: 7 }],
    drops: [{ id: 'pena_negra', ch: 0.7 }, { id: 'aco_celeste', ch: 0.18 }] },
  elemental_tempestade: { name: 'Elemental da Tempestade', model: 'storm_elemental', hp: 6000, dmg: 204, speed: 5.2, xp: 8800, gold: [430, 600], aggro: 24, attackRange: 18, radius: 1.1, height: 3.0, poise: 0, move: 'kite', keepDist: 12, lvlRef: 72, hover: 1.0,
    res: { arcano: 0.3, gelo: 0.7, terra: 1.5 }, element: 'arcano', desc: 'Uma nuvem carregada com vontade própria. Raios em linha reta e em círculo.',
    attacks: [{ type: 'proj', range: [3, 20], windup: 0.5, speed: 30, mult: 0.8, count: 3, spread: 0.2, color: 0xfff07a, cd: 1.9 }, { type: 'aoe', at: 'target', radius: 3.6, windup: 1.0, mult: 1.5, color: 0xfff07a, cd: 5 }, { type: 'blink', range: [0, 6], dist: 10, windup: 0.25, cd: 7 }],
    drops: [{ id: 'nucleo_tempestade', ch: 0.6 }, { id: 'po_estelar_puro', ch: 0.12 }] },
  golem_celeste: { name: 'Golem Celeste', model: 'celestial_golem', hp: 10500, dmg: 220, speed: 3.2, xp: 10200, gold: [500, 700], aggro: 16, attackRange: 4.0, radius: 1.8, height: 4.5, poise: 3, move: 'melee', lvlRef: 74, scale: 0.85,
    res: { fisico: 0.6, luz: 0.5, terra: 0.6, arcano: 1.4 }, element: 'luz', desc: 'Mármore e ouro da Cidadela, ainda cumprindo a última ordem: ninguém passa.',
    attacks: [{ type: 'melee', range: 4.2, arc: 2.2, windup: 0.8, mult: 1.15, cd: 2.0 }, { type: 'aoe', at: 'self', radius: 5.4, windup: 1.3, mult: 1.6, color: 0x9fd8ff, cd: 6 }, { type: 'proj', range: [6, 22], windup: 1.0, speed: 22, mult: 0.9, count: 6, spread: 0.6, color: 0xffd36b, cd: 8 }],
    drops: [{ id: 'marmore_celeste', ch: 0.7 }, { id: 'nucleo_astral', ch: 0.1 }] },
  serpente_celeste: { name: 'Serpente Celeste', model: 'celestial_serpent', hp: 11000, dmg: 228, speed: 6.0, xp: 10800, gold: [520, 720], aggro: 24, attackRange: 10, radius: 1.6, height: 3.0, poise: 3, move: 'melee', lvlRef: 75,
    res: { gelo: 0.4, arcano: 0.7, fogo: 1.4 }, element: 'gelo', desc: 'Dragões esguios que nadam no céu. O sopro congela as nuvens em cristal.',
    attacks: [{ type: 'cone', range: 10, arc: 1.0, windup: 0.9, mult: 1.3, color: 0x9fe8ff, cd: 4 }, { type: 'melee', range: 4.0, arc: 2.0, windup: 0.6, mult: 1.1, cd: 1.7 }, { type: 'meteors', count: 4, radius: 2.6, spread: 7, windup: 1.3, mult: 1.1, color: 0xbff0ff, cd: 9 }],
    drops: [{ id: 'escama_celeste', ch: 0.65 }, { id: 'cristal_nuvem', ch: 0.2 }] },
  sentinela_astral: { name: 'Sentinela Astral', model: 'astral_sentinel', hp: 8200, dmg: 236, speed: 4.6, xp: 11000, gold: [520, 720], aggro: 28, attackRange: 22, radius: 1.0, height: 2.6, poise: 1, move: 'kite', keepDist: 14, lvlRef: 76, hover: 1.4,
    res: { arcano: 0.4, luz: 0.6, fisico: 1.3 }, element: 'arcano', desc: 'Olhos do Observatório. Vigiam as estrelas — e quem se aproxima delas.',
    attacks: [{ type: 'proj', range: [5, 24], windup: 0.7, speed: 36, mult: 1.1, count: 2, spread: 0.1, color: 0x7ad8ff, cd: 2.2 }, { type: 'proj', range: [6, 26], windup: 1.4, speed: 40, mult: 2.2, color: 0xffffff, cd: 8, interrupt: true }, { type: 'blink', range: [0, 6], dist: 10, windup: 0.3, cd: 7 }],
    drops: [{ id: 'lente_astral', ch: 0.6 }, { id: 'po_estelar_puro', ch: 0.2 }] },
  // ---------------- CHEFES REGIONAIS ----------------
  aethon_grifo_rei: { name: 'Aethon, o Grifo-Rei', model: 'griffin_king', boss: true, regionalBoss: true, hp: 150000, dmg: 236, speed: 6.0, xp: 60000, gold: [12000, 15000], aggro: 28, attackRange: 6, radius: 2.8, height: 6, poise: 3, move: 'melee', lvlRef: 77, respawn: 480,
    res: { fisico: 0.7, arcano: 0.7, terra: 1.4 }, element: 'fisico', arena: { x: 168, z: 144, r: 26 },
    desc: 'O primeiro grifo de Aeris. Escolhe quem pode montar nos filhos dele — e quem cai do céu.',
    attacks: [{ type: 'melee', range: 6, arc: 2.4, windup: 0.7, mult: 1.2, cd: 1.8 },
      { type: 'leap', range: 20, windup: 0.9, mult: 1.6, radius: 4.6, cd: 6 },
      { type: 'cone', range: 12, arc: 1.3, windup: 1.0, mult: 1.3, color: 0xfff0a0, cd: 6 }],
    phases: [{ at: 0.66, msg: 'Aethon solta um grito — a revoada do Ninho atende!', add: [{ type: 'summon', enemy: 'grifo_selvagem', count: 3, cd: 22 }] },
      { at: 0.33, msg: 'Aethon bate as asas e arranca as nuvens do chão — rajadas de vento!', speed: 1.2, cdMult: 0.7, add: [{ type: 'meteors', count: 10, radius: 3.2, spread: 14, windup: 1.4, mult: 1.25, color: 0xfff0a0, cd: 8 }, { type: 'aoe', at: 'self', radius: 12, windup: 2.0, mult: 2.0, color: 0xffffff, cd: 12, interrupt: true }] }],
    drops: [{ id: 'coroa_penas', ch: 1 }, { id: 'pena_grifo', ch: 1 }, { id: 'leques_aethon', ch: 0.14 }, { id: 'montaria_grifo', ch: 0.05 }, { id: 'pocao_vida_a', ch: 1 }] },
  tempestarion: { name: 'Tempestarion', model: 'tempestarion', boss: true, regionalBoss: true, hp: 180000, dmg: 246, speed: 2.6, xp: 68000, gold: [13000, 16000], aggro: 28, attackRange: 7, radius: 3.2, height: 10, poise: 3, move: 'melee', lvlRef: 79, scale: 0.8, respawn: 540,
    res: { arcano: 0.3, terra: 0.6, gelo: 0.8, fogo: 1.3 }, element: 'arcano', arena: { x: 164, z: -124, r: 26 },
    desc: 'O Templo da Tempestade foi construído em volta dele para prendê-lo. O templo rachou.',
    attacks: [{ type: 'melee', range: 7, arc: 2.6, windup: 1.0, mult: 1.25, cd: 2.2 },
      { type: 'aoe', at: 'target', radius: 4.8, windup: 1.3, mult: 1.5, color: 0xfff07a, cd: 5 },
      { type: 'proj', range: [6, 30], windup: 0.9, speed: 34, mult: 0.9, count: 6, spread: 0.45, color: 0xfff07a, cd: 6 }],
    phases: [{ at: 0.66, msg: 'Tempestarion chama os elementais do céu!', add: [{ type: 'summon', enemy: 'elemental_tempestade', count: 3, cd: 22 }] },
      { at: 0.33, msg: 'A tempestade inteira desce sobre o Templo!', speed: 1.15, cdMult: 0.7, add: [{ type: 'meteors', count: 12, radius: 3.2, spread: 15, windup: 1.4, mult: 1.3, color: 0xfff07a, cd: 8 }, { type: 'aoe', at: 'self', radius: 13, windup: 2.2, mult: 2.1, color: 0x9fd8ff, cd: 12, interrupt: true }] }],
    drops: [{ id: 'coracao_tempestade', ch: 1 }, { id: 'nucleo_tempestade', ch: 1 }, { id: 'martelo_tempestade', ch: 0.14 }, { id: 'pocao_vida_a', ch: 1 }] },
  // ---------------- CHEFE FINAL DA CAMPANHA ----------------
  astraea: { name: 'Astraea, a Estrela Caída', model: 'astraea', boss: true, dungeonBoss: true, hp: 220000, dmg: 255, speed: 3.6, xp: 80000, gold: [15000, 18000], aggro: 30, attackRange: 20, radius: 1.8, height: 6.5, poise: 3, move: 'kite', keepDist: 9, lvlRef: 80, hover: 1.2,
    res: { luz: 0.3, arcano: 0.5, gelo: 0.8, fogo: 1.2 }, element: 'luz',
    desc: 'A terceira guardiã do selo do Primeiro Eco — a que ficava no céu. Caiu quando o selo rachou e não sabe mais quem protege.',
    attacks: [{ type: 'proj', range: [4, 28], windup: 0.6, speed: 30, mult: 0.85, count: 7, spread: 0.45, color: 0xffe08a, cd: 3 },
      { type: 'meteors', count: 7, radius: 3, spread: 12, windup: 1.4, mult: 1.25, color: 0xffffff, cd: 7 },
      { type: 'blink', range: [0, 8], dist: 12, windup: 0.3, cd: 7 },
      { type: 'cone', range: 14, arc: 1.1, windup: 1.1, mult: 1.4, color: 0xfff4d8, cd: 6 }],
    phases: [{ at: 0.7, msg: 'Astraea: "Vocês não são o Eco… então por que cheiram a ele?" — sentinelas acordam!', add: [{ type: 'summon', enemy: 'sentinela_astral', count: 2, cd: 24 }] },
      { at: 0.4, msg: 'Astraea abre as asas — uma chuva de estrelas cai sobre a Cidadela!', speed: 1.15, cdMult: 0.8, add: [{ type: 'meteors', count: 12, radius: 3.4, spread: 16, windup: 1.5, mult: 1.3, color: 0xffe08a, cd: 8 }] },
      { at: 0.15, msg: 'Astraea brilha como uma supernova — afaste-se!', speed: 1.25, cdMult: 0.65, add: [{ type: 'aoe', at: 'self', radius: 14, windup: 2.4, mult: 2.3, color: 0xffffff, cd: 12, interrupt: true }] }],
    drops: [{ id: 'lagrima_astraea', ch: 1 }, { id: 'po_estelar_puro', ch: 1 }, { id: 'pocao_vida_a', ch: 1 }] },
};

export const AERIS_ITEMS = {
  pocao_vida_a: { name: 'Poção de Vida Celeste', type: 'consumable', heal: 2800, rarity: 'epico', price: 900, color: 0x9fe8ff, stack: 20, desc: 'Restaura 2800 de vida.' },
  pocao_energia_a: { name: 'Poção de Energia Celeste', type: 'consumable', energy: 420, rarity: 'raro', price: 420, color: 0x7a9aff, stack: 20, desc: 'Restaura 420 de energia.' },
  nectar_jardins: { name: 'Néctar dos Jardins', type: 'consumable', rarity: 'epico', price: 360, color: 0xffb8e8, stack: 20, buff: { id: 'nectar', name: 'Néctar dos Jardins', dur: 600, maxHp: 0.14, hpRegen: 20 }, desc: '+14% de vida máxima e +20 vida/s por 10 min.' },
  pena_grifo: { name: 'Pena de Grifo', type: 'material', rarity: 'incomum', price: 240, color: 0xf4f0e8, stack: 99, desc: 'Leve como ar.' },
  garra_grifo: { name: 'Garra de Grifo', type: 'material', rarity: 'raro', price: 440, color: 0xffc84a, stack: 99, desc: 'Curva e afiada como uma foice.' },
  pena_negra: { name: 'Pena Negra', type: 'material', rarity: 'incomum', price: 240, color: 0x3a3050, stack: 99, desc: 'De uma asa que já foi branca.' },
  aco_celeste: { name: 'Aço Celeste', type: 'material', rarity: 'raro', price: 460, color: 0xd8dce4, stack: 99, desc: 'Mais leve que o aço comum e mais duro.' },
  nucleo_tempestade: { name: 'Núcleo de Tempestade', type: 'material', rarity: 'raro', price: 460, color: 0xfff07a, stack: 99, desc: 'Um trovão preso numa esfera.' },
  marmore_celeste: { name: 'Mármore Celeste', type: 'material', rarity: 'incomum', price: 260, color: 0xf0ece4, stack: 99, desc: 'Branco com veios dourados.' },
  nucleo_astral: { name: 'Núcleo Astral', type: 'material', rarity: 'epico', price: 1400, color: 0x9fd8ff, stack: 99, desc: 'Gira devagar, como um planeta.' },
  escama_celeste: { name: 'Escama Celeste', type: 'material', rarity: 'raro', price: 480, color: 0xe8ecf8, stack: 99, desc: 'Fria e transparente nas bordas.' },
  cristal_nuvem: { name: 'Cristal de Nuvem', type: 'material', rarity: 'raro', price: 420, color: 0xbff0ff, stack: 99, desc: 'Uma nuvem que congelou.' },
  lente_astral: { name: 'Lente Astral', type: 'material', rarity: 'raro', price: 480, color: 0x7ad8ff, stack: 99, desc: 'Através dela, as estrelas parecem perto.' },
  po_estelar_puro: { name: 'Pó Estelar Puro', type: 'material', rarity: 'epico', price: 1200, color: 0xfff4d8, stack: 99, desc: 'Brilha mesmo no escuro total.' },
  flor_celeste: { name: 'Flor Celeste', type: 'material', rarity: 'raro', price: 300, color: 0xffb8e8, stack: 99, desc: 'Cresce nos Jardins Suspensos, de cabeça para baixo.' },
  minerio_estelar: { name: 'Minério Estelar', type: 'material', rarity: 'raro', price: 360, color: 0x9fb8ff, stack: 99, desc: 'Caiu do céu. Literalmente.' },
  coroa_penas: { name: 'Coroa de Penas', type: 'material', rarity: 'epico', price: 3200, color: 0xfff0a0, stack: 99, desc: 'As penas douradas da cabeça de Aethon.' },
  coracao_tempestade: { name: 'Coração da Tempestade', type: 'material', rarity: 'epico', price: 3600, color: 0xfff07a, stack: 99, desc: 'Bate como um trovão distante.' },
  lagrima_astraea: { name: 'Lágrima de Astraea', type: 'material', rarity: 'lendario', price: 5200, color: 0xffffff, stack: 99, desc: 'Uma estrela do tamanho de uma gota.' },
  // missão
  carta_ione: { name: 'Relatório de Ione', type: 'quest', rarity: 'epico', price: 0, color: 0x9fd8ff, desc: 'O relatório final da Guardiã Ione para a Comandante Aurora.' },
  montaria_grifo: { name: 'Sela: Grifo de Aeris', type: 'mount', mount: 'grifo', rarity: 'lendario', lvl: 72, price: 0, color: 0xc89a5a, desc: 'Use para aprender a montaria Grifo de Aeris.' },
  // equipamentos 70–80
  elmo_valquiria: { name: 'Elmo da Valquíria', type: 'helmet', model: 'greathelm', def: 64, rarity: 'epico', lvl: 71, price: 52000, color: 0xd8dce4, stats: { vit: 11, for: 8 }, desc: 'Asas de prata nas laterais.' },
  coroa_astral: { name: 'Coroa Astral', type: 'helmet', model: 'hood', def: 46, rarity: 'epico', lvl: 72, price: 51000, color: 0x9fd8ff, stats: { int: 11, esp: 8 }, desc: 'Sete estrelas pequenas giram em volta.' },
  couraca_celeste: { name: 'Couraça Celeste', type: 'armor', model: 'plate', weight: 'pesada', def: 116, rarity: 'epico', lvl: 73, price: 64000, color: 0xf0ece4, stats: { vit: 12, for: 9 }, desc: 'Mármore e Aço Celeste. Leve como deveria ser impossível.' },
  gibao_grifo: { name: 'Gibão de Penas de Grifo', type: 'armor', model: 'tunic', weight: 'media', def: 84, rarity: 'epico', lvl: 74, price: 63000, color: 0xc89a5a, stats: { agi: 12, pre: 8 }, desc: 'Cada pena foi dada, não arrancada.' },
  manto_estelar: { name: 'Manto Estelar', type: 'armor', model: 'robe', weight: 'leve', def: 68, rarity: 'epico', lvl: 75, price: 64000, color: 0x2a2a5a, stats: { int: 12, esp: 9 }, desc: 'O tecido mostra o céu noturno, mesmo de dia.' },
  anel_ventos: { name: 'Anel dos Ventos', type: 'ring', rarity: 'epico', lvl: 76, price: 70000, color: 0xbff0ff, stats: { agi: 8, pre: 7 }, desc: 'Sopra uma brisa leve no dedo.' },
  amuleto_aeris: { name: 'Amuleto de Aeris', type: 'amulet', rarity: 'epico', lvl: 75, price: 70000, color: 0xfff4d8, stats: { vit: 9, esp: 7 }, desc: 'Recompensa de quem explora os Picos de Aeris.' },
  reliquia_trono: { name: 'Pedra do Trono dos Ventos', type: 'relic', rarity: 'lendario', lvl: 78, price: 82000, color: 0x9fd8ff, stats: { for: 6, int: 6, vit: 6, agi: 4 }, desc: 'Gira sozinha, apontando para onde o vento vai.' },
  lanca_valquiria: { name: 'Lança da Valquíria', type: 'weapon', wtype: 'sword', model: 'spear', dmg: 248, spd: 0.95, reach: 1.25, element: 'luz', rarity: 'epico', lvl: 72, price: 72000, color: 0xd8dce4, glowColor: 0xb8a8ff, stats: { for: 8, agi: 6 }, kit: 'lanca', desc: 'Estocadas longas e o Salto do Dragão, do alto das nuvens.' },
  leques_aethon: { name: 'Leques de Aethon', type: 'weapon', wtype: 'sword', model: 'fans', dmg: 260, spd: 1.1, element: 'fisico', rarity: 'epico', lvl: 77, price: 84000, color: 0xffd36b, glowColor: 0xfff0a0, stats: { agi: 10, esp: 6 }, kit: 'leque', desc: 'Penas douradas do Grifo-Rei. Lâminas de vento.' },
  martelo_tempestade: { name: 'Martelo de Tempestarion', type: 'weapon', wtype: 'axe', model: 'hammer', element: 'arcano', dmg: 270, spd: 0.85, reach: 1.15, rarity: 'lendario', lvl: 79, price: 92000, color: 0x4a5a7a, glowColor: 0xfff07a, stats: { for: 11, vit: 6 }, kit: 'trovao', desc: 'Um pedaço do colosso. Cada golpe chama um raio.' },
  cajado_astral: { name: 'Cajado Astral', type: 'weapon', wtype: 'staff', style: 'gelo', model: 'icestaff', element: 'gelo', dmg: 275, rarity: 'lendario', lvl: 80, price: 96000, color: 0xfff4d8, stats: { int: 12, pre: 6 }, kit: 'estelar', desc: 'Feito com uma Lágrima de Astraea. Luta como o Cajado Estelar.' },
  espada_astraea: { name: 'Espada de Astraea', type: 'weapon', wtype: 'sword', style: 'pesada', model: 'greatsword', dmg: 282, spd: 0.85, reach: 1.3, element: 'luz', rarity: 'lendario', lvl: 80, price: 98000, color: 0xfff4d8, glowColor: 0xffe08a, stats: { for: 10, vit: 8 }, kit: 'alvorada', desc: 'A espada da terceira guardiã. Luta como a Alvorada de Aurelion.' },
};

export const AERIS_SHOPS = {
  aeris: ['pocao_vida_a', 'pocao_energia_a', 'nectar_jardins', 'elmo_valquiria', 'coroa_astral', 'couraca_celeste', 'gibao_grifo', 'manto_estelar', 'anel_ventos', 'lanca_valquiria', 'tomo_recomeco'],
};

const R = (xp, gold, items = []) => ({ xp: Math.round(xp / 2), gold, items });
export const AERIS_QUESTS = {
  // --- Capítulo X: Os Picos de Aeris (q_s35 começa em Sahrim)
  q_s35: { island: 'sahrim', category: 'story', chapter: 10, name: 'A Bússola dos Ventos', giver: 'nefer', turnIn: 'ione', requires: ['q_s34'], minLevel: 70,
    text: 'A bússola encontrada na pirâmide aponta para cima. Nefer traduziu a inscrição: "o terceiro guardião vive no céu". A Guardiã Ione espera em Porto Celeste.',
    objectives: [{ type: 'talk', npc: 'ione', label: 'Fale com a Guardiã Ione em Porto Celeste', island: 'aeris' }], reward: R(240000, 13000, [['pocao_vida_a', 3]]), scene: 'aeris' },
  q_s36: { island: 'aeris', category: 'story', chapter: 10, name: 'O Céu Está Caindo', giver: 'ione', requires: ['q_s35'],
    text: 'As ilhas de Aeris descem um pouco a cada dia. As valquírias caíram, os grifos enlouqueceram. Ione precisa de espaço para investigar.',
    objectives: [{ type: 'kill', enemy: 'grifo_selvagem', count: 8, label: 'Derrote 8 Grifos Selvagens' }, { type: 'kill', enemy: 'valquiria_caida', count: 6, label: 'Derrote 6 Valquírias Caídas' }], reward: R(260000, 14000),
    choice: { npc: 'ione', q: 'Ione pergunta: "As valquírias eram minhas irmãs. Você entende por que não consigo lutar contra elas?"', opts: [{ id: 'entende', label: 'Entendo. Eu faço isso por você.', reply: '— Obrigada. Quando tudo acabar, vou lembrar delas como eram.' }, { id: 'lute', label: 'Elas não são mais suas irmãs.', reply: '— …Talvez você tenha razão. Mas ainda não consigo.' }] } },
  q_s37: { island: 'aeris', category: 'story', chapter: 10, name: 'O Mapa das Estrelas', giver: 'soren', requires: ['q_s36'],
    text: 'O Arquimago Soren acha que as estrelas mudaram de lugar. Visite o Observatório, a Forja Estelar e o Templo da Tempestade e registre o que encontrar.',
    objectives: [{ type: 'explore', locations: ['aer_observatorio', 'aer_forja', 'aer_templo'], label: 'Visite o Observatório, a Forja e o Templo' }, { type: 'lore', island: 'aeris', count: 4, label: 'Registre 4 descobertas de Aeris' }], reward: R(260000, 14000) },
  q_s38: { island: 'aeris', category: 'story', chapter: 10, name: 'O Grifo-Rei', giver: 'kaia', requires: ['q_s37'],
    text: 'Aethon, o Grifo-Rei, fechou o céu do Ninho. Ninguém voa enquanto ele não for vencido — nem os grifos dele.',
    objectives: [{ type: 'kill', enemy: 'aethon_grifo_rei', count: 1, label: 'Derrote Aethon, o Grifo-Rei' }], reward: R(320000, 17000, [['pocao_vida_a', 3]]), scene: 'aethon', sceneAt: 'start' },
  q_s39: { island: 'aeris', category: 'story', chapter: 10, name: 'O Templo Rachado', giver: 'soren', requires: ['q_s38'],
    text: 'Tempestarion escapou do Templo da Tempestade. Sem ele preso, as ilhas perdem força para flutuar.',
    objectives: [{ type: 'kill', enemy: 'tempestarion', count: 1, label: 'Derrote Tempestarion' }], reward: R(340000, 18000), scene: 'tempestarion', sceneAt: 'start',
    choice: { npc: 'soren', q: 'Soren pergunta: "Prendemos Tempestarion de novo — ou deixamos a tempestade livre?"', opts: [{ id: 'prende', label: 'Prenda. As ilhas precisam dele.', reply: '— Prudente. O Templo vai ser reconstruído em volta do núcleo.' }, { id: 'livre', label: 'Deixe a tempestade ir embora.', reply: '— Corajoso. Aeris vai ter que aprender a flutuar sozinha. Talvez consiga.' }] } },
  q_s40: { island: 'aeris', category: 'story', chapter: 10, name: 'A Estrela Caída', giver: 'ione', turnIn: 'aurora', requires: ['q_s39'], minLevel: 76,
    text: 'Astraea, a terceira guardiã do selo, caiu na Cidadela das Estrelas e não reconhece mais ninguém. Vença-a para que ela possa voltar a si — e leve o relatório de Ione à Comandante Aurora, no Nexus.',
    objectives: [{ type: 'kill', enemy: 'astraea', count: 1, label: 'Derrote Astraea (Cidadela das Estrelas)' }, { type: 'talk', npc: 'aurora', label: 'Leve o relatório à Comandante Aurora (Nexus)', island: 'nexus' }], reward: R(420000, 24000, [['carta_ione', 1], ['emblema_heroi', 20]]), scene: 'final44', sceneAt: 'end' },
  // --- Missões de Aeris
  q_a2_grifo: { island: 'aeris', category: 'side', name: 'Asas Próprias', giver: 'kaia', requires: ['q_s36'],
    text: 'A domadora Kaia tem um filhote de grifo que escolheu você. Para crescer, ele precisa de penas e garras dos selvagens.',
    objectives: [{ type: 'collect', item: 'pena_grifo', count: 8, label: 'Traga 8 Penas de Grifo' }, { type: 'collect', item: 'garra_grifo', count: 2, label: 'Traga 2 Garras de Grifo' }], reward: R(200000, 8000, [['montaria_grifo', 1]]) },
  q_a2_forja: { island: 'aeris', category: 'side', name: 'A Forja Estelar', giver: 'vulk', requires: ['q_s36'],
    text: 'O forjador Vulk quer reacender a Forja Estelar. Para isso precisa de Minério Estelar — e que os Golems Celestes parem de quebrar tudo.',
    objectives: [{ type: 'kill', enemy: 'golem_celeste', count: 6, label: 'Derrote 6 Golems Celestes' }, { type: 'collect', item: 'minerio_estelar', count: 6, label: 'Traga 6 Minérios Estelares' }], reward: R(230000, 12000) },
  q_a2_serpentes: { island: 'aeris', category: 'side', name: 'Cristais no Céu', giver: 'soren', requires: ['q_s37'],
    text: 'As Serpentes Celestes congelam as nuvens em cristal. Soren quer saber como — e quer elas longe do Observatório.',
    objectives: [{ type: 'kill', enemy: 'serpente_celeste', count: 4, label: 'Derrote 4 Serpentes Celestes' }, { type: 'collect', item: 'cristal_nuvem', count: 3, label: 'Traga 3 Cristais de Nuvem' }], reward: R(240000, 12500) },
  q_a2_sentinelas: { island: 'aeris', category: 'side', name: 'Olhos no Céu', giver: 'soren', requires: ['q_s38'],
    text: 'As Sentinelas Astrais atiram em qualquer coisa que se aproxime do Observatório. Desligue-as.',
    objectives: [{ type: 'kill', enemy: 'sentinela_astral', count: 8, label: 'Derrote 8 Sentinelas Astrais' }], reward: R(250000, 13000) },
  q_a2_tempestades: { island: 'aeris', category: 'side', name: 'Nuvens Carregadas', giver: 'ione', requires: ['q_s36'],
    text: 'Os Elementais da Tempestade cercam os Jardins Suspensos. As flores não abrem com tanto trovão.',
    objectives: [{ type: 'kill', enemy: 'elemental_tempestade', count: 8, label: 'Derrote 8 Elementais da Tempestade' }], reward: R(220000, 11000) },
  q_a2_segredos: { island: 'aeris', category: 'explore', name: 'Onde o Vento Não Chega', giver: 'kaia', requires: ['q_s37'],
    text: 'Kaia conta três histórias de grifo: uma ilhota que muda de lugar, um sino que toca sozinho e a cratera onde uma estrela caiu.',
    objectives: [{ type: 'explore', locations: ['aer_ilhota', 'aer_sino', 'aer_estrela'], label: 'Encontre os três segredos de Aeris' }], reward: R(220000, 13000, [['po_estelar_puro', 1]]) },
  q_a2_nectar: { island: 'aeris', category: 'prof', name: 'Néctar para a Guarda', giver: 'ione', requires: ['q_s35'],
    text: 'A guarda de Porto Celeste vive de Néctar dos Jardins. O estoque acabou.',
    objectives: [{ type: 'craft', recipe: 'r_nectar_jardins', count: 1, label: 'Produza um Néctar dos Jardins' }], reward: R(150000, 9000) },
  q_a2_minerio: { island: 'aeris', category: 'prof', name: 'Estrelas no Chão', giver: 'vulk', requires: ['q_s35'],
    text: 'Vulk paga bem por Minério Estelar. Ele cai do céu — basta saber onde procurar.',
    objectives: [{ type: 'collect', item: 'minerio_estelar', count: 6, label: 'Traga 6 Minérios Estelares' }], reward: R(160000, 10000) },
};

export const AERIS_CHAPTERS = [
  { n: 10, name: 'Os Picos de Aeris', desc: 'Ilhas que caem do céu, o Grifo-Rei, Tempestarion e Astraea, a terceira guardiã do selo.' },
];
export const AERIS_SCENES = {
  aeris: { lines: ['O barco sobe. Sobe mais. Atravessa as nuvens.', 'Os Picos de Aeris.'], pan: true },
  aethon: { lines: ['O Ninho silencia.', 'Aethon abre as asas e cobre o sol.'] },
  tempestarion: { lines: ['O Templo racha de cima a baixo.', 'Tempestarion se levanta da tempestade.'] },
  final44: { lines: ['Astraea pousa, cansada, e finalmente reconhece o céu.', '"Dois guardiões embaixo, um em cima. O selo aguenta — por enquanto."', 'Fim do Capítulo X.'], pan: true },
};

export const AERIS_EVENTS = {
  aeris: [
    { type: 'invasao', name: 'Cerco a Porto Celeste', desc: 'Valquírias Caídas descem sobre Porto Celeste!', x: 0, z: 190, r: 30, dur: 300, enemies: [['valquiria_caida', 6, 75]], goal: 6, reward: { xp: 110000, gold: 13000, items: [['pocao_vida_a', 2]] } },
    { type: 'raro', name: 'Grifo Ancião', desc: 'Um grifo branco enorme pousou na Ponte do Arco-Íris.', x: 70, z: 74, r: 10, dur: 360, enemies: [['grifo_selvagem', 1, 80, true]], goal: 1, reward: { xp: 120000, gold: 14000, items: [['garra_grifo', 2]] } },
    { type: 'tesouro', name: 'Meteoro no Bosque', desc: 'Um meteoro caiu no Bosque de Cristal!', x: -40, z: 90, r: 6, dur: 360, reward: { xp: 50000, gold: 12000, items: [['po_estelar_puro', 1], ['minerio_estelar', 3]] } },
    { type: 'florada', name: 'Primavera Suspensa', desc: 'As Flores Celestes abriram todas de uma vez nos Jardins.', x: -150, z: 120, r: 22, dur: 300, nodes: 6, reward: { xp: 32000, gold: 0, items: [] } },
  ],
};

export const AERIS_NODES = {
  flor_celeste_n: { name: 'Flor Celeste', prof: 'herbalismo', lvl: 30, item: 'flor_celeste', xp: 300, color: 0xffb8e8, kind: 'herb' },
  minerio_estelar_n: { name: 'Minério Estelar', prof: 'mineracao', lvl: 30, item: 'minerio_estelar', xp: 320, color: 0x9fb8ff, kind: 'ore' },
  cristal_nuvem_n: { name: 'Cristal de Nuvem', prof: 'mineracao', lvl: 30, item: 'cristal_nuvem', xp: 340, color: 0xbff0ff, kind: 'crystal' },
};

export const AERIS_RECIPES = {
  r_nectar_jardins: { prof: 'culinaria', lvl: 30, xp: 380, in: [['flor_celeste', 3]], out: ['nectar_jardins', 2] },
  r_pocao_vida_a: { prof: 'alquimia', lvl: 30, xp: 420, in: [['flor_celeste', 2], ['cristal_nuvem', 1]], out: ['pocao_vida_a', 2] },
  r_pocao_energia_a: { prof: 'alquimia', lvl: 30, xp: 380, in: [['nucleo_tempestade', 1], ['flor_celeste', 1]], out: ['pocao_energia_a', 2] },
  r_couraca_celeste: { prof: 'ferraria', lvl: 30, xp: 600, in: [['marmore_celeste', 6], ['aco_celeste', 3], ['minerio_estelar', 2]], out: ['couraca_celeste', 1] },
  r_gibao_grifo: { prof: 'ferraria', lvl: 30, xp: 580, in: [['pena_grifo', 8], ['aco_celeste', 2]], out: ['gibao_grifo', 1] },
  r_manto_estelar: { prof: 'carpintaria', lvl: 30, xp: 580, in: [['pena_negra', 6], ['lente_astral', 2], ['po_estelar_puro', 1]], out: ['manto_estelar', 1] },
};

export const AERIS_CHESTS = {
  ach_porto: { island: 'aeris', x: -22, z: 214, loot: [['nectar_jardins', 2], ['pocao_vida_a', 1]], gold: 5000 },
  ach_jardins: { island: 'aeris', x: -170, z: 134, rich: true, loot: [['flor_celeste', 4], ['manto_estelar', 1]], gold: 7000 },
  ach_ninho: { island: 'aeris', x: 186, z: 112, rich: true, loot: [['pena_grifo', 6], ['gibao_grifo', 1]], gold: 7200 },
  ach_bosque: { island: 'aeris', x: -60, z: 96, loot: [['cristal_nuvem', 3], ['pocao_energia_a', 2]], gold: 5400 },
  ach_forja: { island: 'aeris', x: -188, z: -54, rich: true, loot: [['minerio_estelar', 4], ['aco_celeste', 3]], gold: 7400 },
  ach_observatorio: { island: 'aeris', x: -104, z: -186, rich: true, loot: [['lente_astral', 3], ['coroa_astral', 1]], gold: 7600 },
  ach_templo: { island: 'aeris', x: 182, z: -96, rich: true, loot: [['nucleo_tempestade', 3], ['anel_ventos', 1]], gold: 8000 },
  ach_trono: { island: 'aeris', x: 66, z: -212, rich: true, loot: [['po_estelar_puro', 1], ['reliquia_trono', 1]], gold: 9000 },
  ach_ilhota: { island: 'aeris', x: 230, z: 34, rich: true, loot: [['po_estelar_puro', 2], ['amuleto_aeris', 1]], gold: 9600 },
};

export const AERIS_LORE = {
  l_aer_1: { island: 'aeris', x: 14, z: 222, kind: 'inscricao', title: 'Pedra do Porto', text: '“Daqui para baixo são nuvens. Daqui para cima, só os grifos sabem.”' },
  l_aer_2: { island: 'aeris', x: -16, z: -22, kind: 'estatua', title: 'As Três Guardiãs', text: 'Três estátuas de mãos dadas: uma com a coroa de Eldoria, uma com o sol de Sahrim e uma com uma estrela.' },
  l_aer_3: { island: 'aeris', x: -150, z: 100, kind: 'diario', title: 'Diário da Jardineira', text: '“As raízes ficam para cima e as flores para baixo. Ninguém sabe por quê. Elas parecem felizes.”' },
  l_aer_4: { island: 'aeris', x: -160, z: -56, kind: 'inscricao', title: 'Bigorna Estelar', text: 'Gravado na bigorna: “Aqui foi forjada a espada da terceira guardiã. E aqui será reforjada, se ela cair.”' },
  l_aer_5: { island: 'aeris', x: -80, z: -158, kind: 'mapa', title: 'Carta Celeste', text: 'Um mapa das estrelas — e um círculo vermelho em volta de uma estrela que não existe mais.' },
  l_aer_6: { island: 'aeris', x: 144, z: -96, kind: 'inscricao', title: 'Correntes do Templo', text: 'Correntes de bronze grossas como troncos. Todas arrebentadas de dentro para fora.' },
  l_aer_7: { island: 'aeris', x: 60, z: 60, kind: 'fragmento', relic: 'prisma_arco_iris', title: 'Prisma do Arco-Íris', text: 'Um pedaço da ponte de luz. Projeta um arco-íris pequeno na palma da mão.' },
  l_aer_8: { island: 'aeris', x: -18, z: -236, kind: 'reliquia', relic: 'estrela_caida', title: 'Fragmento da Estrela', text: 'A estrela do círculo vermelho. Ainda morna.' },
};

export const AERIS_FISH = [['peixe_lunar', 26, 0.4], ['peixe_nuvem', 30, 0.6]];
export const AERIS_FISH_ITEMS = {
  peixe_nuvem: { name: 'Peixe-Nuvem', type: 'material', rarity: 'epico', price: 360, color: 0xf0f8ff, stack: 99, desc: 'Nada no mar de nuvens. Pesca-se com isca de pena.' },
};
