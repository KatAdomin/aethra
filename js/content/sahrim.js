// content/sahrim.js — Deserto de Sahrim (níveis 60–70), Atualização 4.4.
// Dunas douradas, um oásis-cidade, pirâmides, o Vale dos Reis, um mar de vidro e a Pirâmide do Sol Negro.

export const SAHRIM_INFO = {
  name: 'Deserto de Sahrim', seed: 7070, active: true, level: '60-70', minLevel: 60, requiresVisit: 'mares',
  desc: 'Dunas sem fim, o Oásis de Zahra, a Grande Pirâmide, o Vale dos Reis, cânions escarlates e uma cidade que só existe ao meio-dia.',
  size: 600, gridN: 140,
  bounds: { cx: 0, cz: 0, r: 262 }, respawn: { x: 0, z: 196 }, port: { x: 0, z: 256 }, start: { x: 0, z: 238, f: Math.PI },
  mapReward: { xp: 90000, items: [['amuleto_sahrim', 1], ['pocao_vida_s2', 5]] },
  weather: { sol: 0.8, chuva: 0.02, neblina: 0.08, tempestade: 0.1 },
};

export const SAHRIM_LOCATIONS = {
  sah_oasis: { island: 'sahrim', name: 'Oásis de Zahra', x: 0, z: 196, r: 40 },
  sah_piramide: { island: 'sahrim', name: 'Grande Pirâmide', x: 0, z: -150, r: 44 },
  sah_vale: { island: 'sahrim', name: 'Vale dos Reis', x: -160, z: -90, r: 46 },
  sah_canion: { island: 'sahrim', name: 'Cânion Escarlate', x: 170, z: 40, r: 48 },
  sah_miragem: { island: 'sahrim', name: 'Cidade-Miragem', x: -150, z: 110, r: 40 },
  sah_templo: { island: 'sahrim', name: 'Templo do Sol', x: 150, z: -140, r: 36 },
  sah_vidro: { island: 'sahrim', name: 'Mar de Vidro', x: 60, z: 90, r: 44 },
  sah_qadesh: { island: 'sahrim', name: 'Ruínas de Qadesh', x: -70, z: 20, r: 36 },
  sah_colossos: { island: 'sahrim', name: 'Colossos de Areia', x: 80, z: -40, r: 36 },
  // segredos
  sah_perdido: { island: 'sahrim', name: 'Oásis Perdido', x: -232, z: 4, r: 10, secret: true },
  sah_tumba: { island: 'sahrim', name: 'Tumba do Escriba', x: -200, z: -170, r: 9, secret: true },
  sah_eclipse: { island: 'sahrim', name: 'Pedra do Eclipse', x: 230, z: -60, r: 9, secret: true },
};

export const SAHRIM_ROADS = [
  [[0, 236], [0, 196], [0, 140], [-30, 80], [-70, 20]],             // porto → oásis → Qadesh
  [[0, 196], [60, 150], [60, 90], [120, 60], [170, 40]],            // oásis → Mar de Vidro → Cânion
  [[0, 196], [-80, 150], [-150, 110]],                              // oásis → Cidade-Miragem
  [[-70, 20], [-30, -60], [0, -76], [0, -110]],                               // Qadesh → Pirâmide
  [[-70, 20], [-120, -40], [-160, -90]],                            // Qadesh → Vale dos Reis
  [[0, -110], [80, -40], [120, -100], [150, -140]],                 // Pirâmide → Colossos → Templo
];

export const SAHRIM_SPAWNS = {
  sahrim: [
    { type: 'escorpiao_gigante', x: 50, z: 150, n: 4, lvl: [60, 61], r: 18 },
    { type: 'escorpiao_gigante', x: -60, z: 150, n: 3, lvl: [60, 62], r: 16 },
    { type: 'chacal_anubiano', x: -70, z: 30, n: 4, lvl: [61, 62], r: 16 },
    { type: 'chacal_anubiano', x: -20, z: -60, n: 3, lvl: [62, 63], r: 14 },
    { type: 'elemental_areia', x: 70, z: 90, n: 3, lvl: [63, 64], r: 18 },
    { type: 'elemental_areia', x: 160, z: 60, n: 3, lvl: [64, 65], r: 16 },
    { type: 'mumia_real', x: -150, z: -70, n: 4, lvl: [63, 65], r: 16 },
    { type: 'mumia_real', x: -40, z: -130, n: 3, lvl: [65, 66], r: 14 },
    { type: 'djinn_tempestade', x: -150, z: 110, n: 4, lvl: [65, 66], r: 18 },
    { type: 'djinn_tempestade', x: 170, z: 10, n: 3, lvl: [66, 67], r: 14 },
    { type: 'verme_dunas', x: 80, z: -40, n: 2, lvl: [67, 68], r: 14 },
    { type: 'verme_dunas', x: 140, z: -100, n: 2, lvl: [68, 69], r: 12 },
    // chefes regionais
    { type: 'esfinge_eterna', x: 150, z: -154, n: 1, lvl: [67, 67], r: 1 },
    { type: 'farao_akhenrah', x: -166, z: -104, n: 1, lvl: [69, 69], r: 1 },
  ],
  dg_piramide: [
    { type: 'chacal_anubiano', x: 0, z: -34, n: 4, lvl: [68, 68], r: 7, room: 1 },
    { type: 'mumia_real', x: -26, z: -68, n: 3, lvl: [68, 69], r: 6, room: 2 },
    { type: 'escorpiao_gigante', x: -26, z: -68, n: 2, lvl: [69, 69], r: 6, room: 2 },
    { type: 'djinn_tempestade', x: 0, z: -102, n: 3, lvl: [69, 70], r: 7, room: 3 },
    { type: 'elemental_areia', x: 0, z: -102, n: 1, lvl: [70, 70], r: 4, room: 3 },
    { type: 'sol_negro', x: 0, z: -146, n: 1, lvl: [70, 70], r: 1, room: 4 },
  ],
};

export const SAHRIM_DUNGEONS = {
  dg_piramide: { name: 'Pirâmide do Sol Negro', island: 'sahrim', level: '68-70', minLevel: 65, rec: 68, theme: 'piramide',
    entrance: { x: 0, z: -114 }, exitTo: { x: 0, z: -104 },
    rooms: [[0, 0, 18, 18], [0, -34, 24, 22], [-26, -68, 24, 24], [0, -102, 28, 24], [0, -146, 38, 36]],
    traps: [{ kind: 'fire', x: 0, z: -22, w: 8, d: 6, period: 2.0 }, { kind: 'areia', x: -14, z: -68, w: 6, d: 8, period: 1.8 }, { kind: 'fire', x: 0, z: -122, w: 10, d: 6, period: 1.9 }],
    puzzle: { room: 2, kind: 'runas', order: [2, 0, 1], pillars: [[-34, -60], [-18, -60], [-26, -76]], hint: 'O sol nasce, o escaravelho rola, a lua engole.', names: ['Escaravelho', 'Lua', 'Sol'] },
    chests: [{ id: 'dgp_c1', x: 9, z: -42, loot: [['ouro_faraonico', 3], ['pocao_vida_s2', 2]], gold: 3800 },
      { id: 'dgp_sec', x: -36, z: -78, secret: true, needs: 'puzzle:2', loot: [['fragmento_solar', 2], ['papiro_antigo', 3]], gold: 4600 },
      { id: 'dgp_boss', x: 0, z: -160, rich: true, loot: [['coracao_sol_negro', 1], ['foice_sol', 1], ['montaria_camelo', 1]], gold: 8500, afterBoss: true, perRun: true, lootCh: 0.25 }] },
};

export const SAHRIM_ENEMIES = {
  escorpiao_gigante: { name: 'Escorpião Gigante', model: 'giant_scorpion', hp: 4600, dmg: 150, speed: 6.2, xp: 6000, gold: [300, 420], aggro: 18, attackRange: 3.0, radius: 1.4, height: 1.8, poise: 2, move: 'melee', lvlRef: 60,
    res: { fisico: 0.75, terra: 0.6, gelo: 1.4 }, element: 'natureza', desc: 'A cauda brilha antes de picar. O veneno queima por vários segundos.',
    attacks: [{ type: 'melee', range: 3.2, arc: 1.8, windup: 0.5, mult: 1.0, cd: 1.3 }, { type: 'lunge', range: 9, windup: 0.6, mult: 1.3, cd: 4.5 }, { type: 'aoe', at: 'front', dist: 2.4, radius: 2.6, windup: 0.9, mult: 1.6, color: 0xff7a2a, cd: 6 }],
    drops: [{ id: 'ferrao_escorpiao', ch: 0.7 }, { id: 'veneno_dunas', ch: 0.2 }] },
  chacal_anubiano: { name: 'Guerreiro Chacal', model: 'jackal_warrior', hp: 4800, dmg: 154, speed: 6.6, xp: 6300, gold: [310, 430], aggro: 20, attackRange: 2.8, radius: 0.8, height: 2.2, poise: 1, move: 'melee', lvlRef: 61,
    res: { arcano: 0.7, luz: 0.8, fogo: 1.3 }, element: 'arcano', desc: 'Guardas das tumbas. Lutam em dupla e saltam por cima de quem bloqueia.',
    attacks: [{ type: 'melee', range: 3.0, arc: 1.8, windup: 0.45, mult: 1.0, cd: 1.2 }, { type: 'leap', range: 10, windup: 0.6, mult: 1.3, radius: 2.6, cd: 5 }],
    drops: [{ id: 'pelagem_chacal', ch: 0.7 }, { id: 'amuleto_anubiano', ch: 0.14 }] },
  elemental_areia: { name: 'Elemental de Areia', model: 'sand_elemental', hp: 7600, dmg: 168, speed: 3.2, xp: 7400, gold: [340, 480], aggro: 16, attackRange: 3.8, radius: 1.7, height: 4.0, poise: 3, move: 'melee', lvlRef: 63, scale: 0.8,
    res: { terra: 0.3, fisico: 0.7, fogo: 0.8, gelo: 1.5 }, element: 'terra', desc: 'Uma duna que decidiu andar. Cada passo levanta uma tempestade de areia.',
    attacks: [{ type: 'melee', range: 4.0, arc: 2.2, windup: 0.8, mult: 1.15, cd: 2.0 }, { type: 'aoe', at: 'self', radius: 5.2, windup: 1.3, mult: 1.5, color: 0xe0c080, cd: 6 }, { type: 'aoe', at: 'target', radius: 3.4, windup: 1.2, mult: 1.3, color: 0xffb347, cd: 5 }],
    drops: [{ id: 'areia_viva', ch: 0.7 }, { id: 'fragmento_solar', ch: 0.12 }] },
  mumia_real: { name: 'Múmia Real', model: 'royal_mummy', hp: 5600, dmg: 160, speed: 4.0, xp: 6900, gold: [330, 460], aggro: 18, attackRange: 14, radius: 0.8, height: 2.0, poise: 1, move: 'kite', keepDist: 9, lvlRef: 63,
    res: { arcano: 0.5, gelo: 0.8, fogo: 1.6, luz: 1.5 }, element: 'arcano', desc: 'Sacerdotes do Faraó, enfaixados e ainda rezando. Maldições verdes que pesam nas pernas.',
    attacks: [{ type: 'proj', range: [3, 16], windup: 0.6, speed: 18, mult: 0.8, count: 3, spread: 0.25, color: 0x7aff9a, cd: 2.2 }, { type: 'aoe', at: 'target', radius: 3.6, windup: 1.3, mult: 1.4, color: 0x5aff7a, cd: 6 }, { type: 'summon', enemy: 'escorpiao_gigante', count: 1, cd: 26 }],
    drops: [{ id: 'atadura_real', ch: 0.7 }, { id: 'papiro_antigo', ch: 0.2 }] },
  djinn_tempestade: { name: 'Djinn da Tempestade', model: 'storm_djinn', hp: 5200, dmg: 166, speed: 6.8, xp: 7200, gold: [340, 470], aggro: 24, attackRange: 18, radius: 0.8, height: 3.0, poise: 0, move: 'kite', keepDist: 12, lvlRef: 65, hover: 0.9,
    res: { arcano: 0.4, fogo: 0.7, terra: 1.4 }, element: 'arcano', desc: 'Prenderam-no numa lâmpada por mil anos. Não quer voltar.',
    attacks: [{ type: 'proj', range: [3, 20], windup: 0.5, speed: 26, mult: 0.75, count: 4, spread: 0.35, color: 0x5aa8f0, cd: 2.0 }, { type: 'cone', range: 10, arc: 1.1, windup: 0.9, mult: 1.3, color: 0x9fd8ff, cd: 5 }, { type: 'blink', range: [0, 7], dist: 11, windup: 0.25, cd: 6 }],
    drops: [{ id: 'fumaca_djinn', ch: 0.7 }, { id: 'lampada_vazia', ch: 0.12 }] },
  verme_dunas: { name: 'Verme das Dunas', model: 'dune_worm', hp: 9400, dmg: 182, speed: 2.0, xp: 9400, gold: [420, 600], aggro: 18, attackRange: 6, radius: 2.6, height: 5, poise: 3, move: 'melee', lvlRef: 67, scale: 0.75,
    res: { terra: 0.4, fisico: 0.8, gelo: 1.4 }, element: 'terra', desc: 'Três bocas sob a areia. Quando o chão treme, corra.',
    attacks: [{ type: 'melee', range: 6.5, arc: 2.6, windup: 0.9, mult: 1.2, cd: 2.2 }, { type: 'meteors', count: 4, radius: 2.8, spread: 8, windup: 1.4, mult: 1.2, color: 0xd8b870, cd: 8 }, { type: 'aoe', at: 'self', radius: 6.5, windup: 1.5, mult: 1.6, color: 0xc8885a, cd: 9 }],
    drops: [{ id: 'dente_verme', ch: 0.7 }, { id: 'veneno_dunas', ch: 0.3 }] },
  // ---------------- CHEFES REGIONAIS ----------------
  esfinge_eterna: { name: 'Esfinge Eterna', model: 'eternal_sphinx', boss: true, regionalBoss: true, hp: 110000, dmg: 188, speed: 4.2, xp: 40000, gold: [8000, 10000], aggro: 26, attackRange: 6, radius: 2.4, height: 5, poise: 3, move: 'melee', lvlRef: 67, scale: 1.2, respawn: 480,
    res: { arcano: 0.5, terra: 0.5, luz: 0.6, gelo: 1.3 }, element: 'arcano', arena: { x: 150, z: -154, r: 24 },
    desc: 'Guarda o Templo do Sol há três mil anos. Faz uma pergunta — e não espera a resposta.',
    attacks: [{ type: 'melee', range: 6, arc: 2.4, windup: 0.8, mult: 1.2, cd: 2.0 },
      { type: 'leap', range: 16, windup: 0.9, mult: 1.5, radius: 4.2, cd: 7 },
      { type: 'proj', range: [6, 30], windup: 0.9, speed: 24, mult: 0.85, count: 5, spread: 0.3, color: 0x7affe0, cd: 6 },
      { type: 'cone', range: 12, arc: 1.0, windup: 1.2, mult: 1.4, color: 0xffd36b, cd: 8 }],
    phases: [{ at: 0.66, msg: 'A Esfinge: "Quem caminha com quatro pés, depois dois, depois três?" — o chão se enche de runas!', add: [{ type: 'meteors', count: 8, radius: 3, spread: 12, windup: 1.4, mult: 1.2, color: 0x7affe0, cd: 8 }] },
      { at: 0.33, msg: 'A Esfinge desperta os Colossos de Areia!', speed: 1.15, cdMult: 0.75, add: [{ type: 'summon', enemy: 'elemental_areia', count: 2, cd: 24 }, { type: 'aoe', at: 'self', radius: 11, windup: 2.0, mult: 1.9, color: 0xffd36b, cd: 12, interrupt: true }] }],
    drops: [{ id: 'olho_esfinge', ch: 1 }, { id: 'fragmento_solar', ch: 1 }, { id: 'garra_esfinge', ch: 0.14 }, { id: 'pocao_vida_s2', ch: 1 }] },
  farao_akhenrah: { name: 'Faraó Akhenrah', model: 'pharaoh', boss: true, regionalBoss: true, hp: 130000, dmg: 196, speed: 3.6, xp: 46000, gold: [9000, 11000], aggro: 28, attackRange: 18, radius: 1.8, height: 5, poise: 3, move: 'kite', keepDist: 10, lvlRef: 69, respawn: 540,
    res: { arcano: 0.4, luz: 0.6, fogo: 1.4, gelo: 1.1 }, element: 'arcano', arena: { x: -166, z: -104, r: 26 },
    desc: 'O último faraó de Sahrim. Fez um pacto com o Sol Negro para não morrer — e cumpriu.',
    attacks: [{ type: 'proj', range: [4, 26], windup: 0.7, speed: 24, mult: 0.9, count: 5, spread: 0.3, color: 0x7affe0, cd: 3 },
      { type: 'aoe', at: 'target', radius: 4.4, windup: 1.3, mult: 1.5, color: 0x5aff7a, cd: 5 },
      { type: 'blink', range: [0, 7], dist: 12, windup: 0.3, cd: 8 },
      { type: 'summon', enemy: 'mumia_real', count: 2, cd: 26 }],
    phases: [{ at: 0.66, msg: 'Faraó Akhenrah: "Meus servos não descansam!" — chacais saem das tumbas!', add: [{ type: 'summon', enemy: 'chacal_anubiano', count: 3, cd: 24 }] },
      { at: 0.33, msg: 'O Faraó invoca o eclipse — o Vale escurece e o sol cai em pedaços!', speed: 1.2, cdMult: 0.7, add: [{ type: 'meteors', count: 10, radius: 3.2, spread: 14, windup: 1.5, mult: 1.25, color: 0xffb347, cd: 8 }, { type: 'aoe', at: 'self', radius: 12, windup: 2.2, mult: 2.0, color: 0x1a1020, cd: 12, interrupt: true }] }],
    drops: [{ id: 'mascara_farao', ch: 1 }, { id: 'ouro_faraonico', ch: 1 }, { id: 'cetro_farao', ch: 0.14 }, { id: 'pocao_vida_s2', ch: 1 }] },
  sol_negro: { name: 'Sol Negro', model: 'black_sun', boss: true, dungeonBoss: true, hp: 160000, dmg: 205, speed: 2.8, xp: 54000, gold: [10000, 12000], aggro: 30, attackRange: 18, radius: 2.2, height: 6, poise: 3, move: 'kite', keepDist: 8, lvlRef: 70, hover: 1.0,
    res: { fogo: 0.3, arcano: 0.6, luz: 0.5, gelo: 1.5 }, element: 'fogo',
    desc: 'Um sol que se apagou e não aceitou. O pacto do Faraó o mantinha preso na pirâmide.',
    attacks: [{ type: 'proj', range: [4, 26], windup: 0.6, speed: 22, mult: 0.85, count: 7, spread: 0.5, color: 0xff8a2a, cd: 3 },
      { type: 'meteors', count: 6, radius: 3, spread: 11, windup: 1.4, mult: 1.2, color: 0xffb347, cd: 7 },
      { type: 'aoe', at: 'self', radius: 7, windup: 1.4, mult: 1.5, color: 0xff5a2a, cd: 6 }],
    phases: [{ at: 0.6, msg: 'O Sol Negro se expande — o salão inteiro arde!', add: [{ type: 'cone', range: 14, arc: 1.4, windup: 1.2, mult: 1.5, color: 0xff7a2a, cd: 6 }] },
      { at: 0.3, msg: 'Eclipse total! Fragmentos do Sol Negro despertam!', speed: 1.2, cdMult: 0.7, add: [{ type: 'summon', enemy: 'elemental_areia', count: 2, cd: 26 }, { type: 'aoe', at: 'self', radius: 13, windup: 2.4, mult: 2.0, color: 0x1a1020, cd: 12, interrupt: true }] }],
    drops: [{ id: 'coracao_sol_negro', ch: 1 }, { id: 'fragmento_solar', ch: 1 }, { id: 'pocao_vida_s2', ch: 1 }] },
};

export const SAHRIM_ITEMS = {
  pocao_vida_s2: { name: 'Poção de Vida do Oásis', type: 'consumable', heal: 2000, rarity: 'epico', price: 640, color: 0x3ad8a8, stack: 20, desc: 'Restaura 2000 de vida.' },
  pocao_energia_s2: { name: 'Poção de Energia do Oásis', type: 'consumable', energy: 360, rarity: 'raro', price: 300, color: 0x3a7aff, stack: 20, desc: 'Restaura 360 de energia.' },
  cha_tamaras: { name: 'Chá de Tâmaras', type: 'consumable', rarity: 'raro', price: 240, color: 0xc8884a, stack: 20, buff: { id: 'cha', name: 'Chá de Tâmaras', dur: 600, maxHp: 0.12, hpRegen: 14 }, desc: '+12% de vida máxima e +14 vida/s por 10 min.' },
  ferrao_escorpiao: { name: 'Ferrão de Escorpião', type: 'material', rarity: 'incomum', price: 170, color: 0xff7a2a, stack: 99, desc: 'Ainda pinga veneno.' },
  veneno_dunas: { name: 'Veneno das Dunas', type: 'material', rarity: 'raro', price: 300, color: 0x9aff4a, stack: 99, desc: 'Uma gota derruba um camelo.' },
  pelagem_chacal: { name: 'Pelagem de Chacal', type: 'material', rarity: 'incomum', price: 170, color: 0x3a2e28, stack: 99, desc: 'Preta como a noite do deserto.' },
  amuleto_anubiano: { name: 'Amuleto Anubiano', type: 'material', rarity: 'raro', price: 320, color: 0xffd36b, stack: 99, desc: 'Um chacal de ouro com olhos de lápis-lazúli.' },
  areia_viva: { name: 'Areia Viva', type: 'material', rarity: 'incomum', price: 180, color: 0xe0c080, stack: 99, desc: 'Se mexe sozinha dentro do saco.' },
  fragmento_solar: { name: 'Fragmento Solar', type: 'material', rarity: 'epico', price: 820, color: 0xffb347, stack: 99, desc: 'Quente demais para segurar sem luva.' },
  atadura_real: { name: 'Atadura Real', type: 'material', rarity: 'incomum', price: 180, color: 0xe0d0a8, stack: 99, desc: 'Linho de três mil anos.' },
  papiro_antigo: { name: 'Papiro Antigo', type: 'material', rarity: 'raro', price: 320, color: 0xe8d8a8, stack: 99, desc: 'Hieróglifos que Nefer sabe ler.' },
  fumaca_djinn: { name: 'Fumaça de Djinn', type: 'material', rarity: 'incomum', price: 190, color: 0x5aa8f0, stack: 99, desc: 'Presa num frasco. Ela tenta sair.' },
  lampada_vazia: { name: 'Lâmpada Vazia', type: 'material', rarity: 'epico', price: 900, color: 0xffd36b, stack: 99, desc: 'O dono foi embora.' },
  dente_verme: { name: 'Dente de Verme', type: 'material', rarity: 'raro', price: 340, color: 0xf0e8d0, stack: 99, desc: 'Do tamanho de um braço.' },
  ouro_faraonico: { name: 'Ouro Faraônico', type: 'material', rarity: 'epico', price: 900, color: 0xffd36b, stack: 99, desc: 'Ouro que nunca escurece.' },
  tamara_dourada: { name: 'Tâmara Dourada', type: 'material', rarity: 'raro', price: 220, color: 0xc8884a, stack: 99, desc: 'Só cresce no Oásis de Zahra.' },
  vidro_solar: { name: 'Vidro Solar', type: 'material', rarity: 'raro', price: 260, color: 0x9fe8ff, stack: 99, desc: 'Areia que o sol transformou em vidro.' },
  olho_esfinge: { name: 'Olho da Esfinge', type: 'material', rarity: 'epico', price: 2200, color: 0x7affe0, stack: 99, desc: 'Ainda faz perguntas.' },
  mascara_farao: { name: 'Máscara do Faraó', type: 'material', rarity: 'epico', price: 2600, color: 0xffd36b, stack: 99, desc: 'Ouro maciço — e fria.' },
  coracao_sol_negro: { name: 'Coração do Sol Negro', type: 'material', rarity: 'lendario', price: 3600, color: 0x1a1020, stack: 99, desc: 'Escuro por fora, um sol por dentro.' },
  // missão
  pergaminho_nefer: { name: 'Tradução de Nefer', type: 'quest', rarity: 'raro', price: 0, color: 0xe8d8a8, desc: 'A tradução da inscrição do Vale dos Reis.' },
  bussola_aeris: { name: 'Bússola dos Ventos', type: 'quest', rarity: 'epico', price: 0, color: 0x9fd8ff, desc: 'Aponta sempre para cima. Para Aeris.' },
  montaria_camelo: { name: 'Sela: Camelo de Sahrim', type: 'mount', mount: 'camelo', rarity: 'epico', lvl: 60, price: 60000, color: 0xd8b070, desc: 'Use para aprender a montaria Camelo de Sahrim.' },
  // equipamentos 60–70
  elmo_anubiano: { name: 'Elmo Anubiano', type: 'helmet', model: 'greathelm', def: 52, rarity: 'raro', lvl: 61, price: 32000, color: 0x3a2e28, stats: { vit: 9, for: 6 }, desc: 'Orelhas de chacal em bronze.' },
  turbante_djinn: { name: 'Turbante do Djinn', type: 'helmet', model: 'hood', def: 38, rarity: 'raro', lvl: 62, price: 31000, color: 0xf0e8d8, stats: { int: 9, esp: 6 }, desc: 'Tem uma pedra vermelha que pisca.' },
  couraca_escarlate: { name: 'Couraça Escarlate', type: 'armor', model: 'plate', weight: 'pesada', def: 94, rarity: 'raro', lvl: 63, price: 40000, color: 0xb83a2a, stats: { vit: 10, for: 7 }, desc: 'Forjada no Cânion, temperada em veneno.' },
  veste_nomade: { name: 'Veste do Nômade', type: 'armor', model: 'tunic', weight: 'media', def: 68, rarity: 'raro', lvl: 64, price: 39000, color: 0xd8b070, stats: { agi: 10, pre: 6 }, desc: 'Fresca de dia, quente à noite.' },
  manto_sacerdote: { name: 'Manto do Sacerdote Solar', type: 'armor', model: 'robe', weight: 'leve', def: 56, rarity: 'raro', lvl: 65, price: 40000, color: 0xffd36b, stats: { int: 10, esp: 7 }, desc: 'Bordado com fios de Ouro Faraônico.' },
  anel_escaravelho: { name: 'Anel do Escaravelho', type: 'ring', rarity: 'epico', lvl: 66, price: 46000, color: 0x2a8a6a, stats: { agi: 6, pre: 6 }, desc: 'O escaravelho rola o sol — e a sorte.' },
  amuleto_sahrim: { name: 'Amuleto de Sahrim', type: 'amulet', rarity: 'epico', lvl: 65, price: 46000, color: 0xffb347, stats: { vit: 7, esp: 6 }, desc: 'Recompensa de quem explora Sahrim inteira.' },
  reliquia_eclipse: { name: 'Pedra do Eclipse', type: 'relic', rarity: 'epico', lvl: 68, price: 52000, color: 0x1a1020, stats: { for: 5, int: 5, vit: 5 }, desc: 'Metade luz, metade sombra.' },
  khopesh_dunas: { name: 'Khopesh das Dunas', type: 'weapon', wtype: 'sword', style: 'leve', model: 'rapier', dmg: 210, spd: 1.15, reach: 1.0, element: 'terra', rarity: 'raro', lvl: 63, price: 48000, color: 0xd8c890, stats: { agi: 7, for: 5 }, kit: 'eryndor', desc: 'Lâmina curva dos guardas de Zahra. Luta como a Espada de Eryndor.' },
  garra_esfinge: { name: 'Garras da Esfinge', type: 'weapon', wtype: 'sword', model: 'twindaggers', dmg: 222, spd: 1.2, reach: 0.9, element: 'arcano', rarity: 'epico', lvl: 67, price: 62000, color: 0x7affe0, stats: { agi: 9, pre: 6 }, kit: 'adagas', desc: 'Duas garras de pedra viva. Ataques rapidíssimos.' },
  cetro_farao: { name: 'Cetro do Faraó', type: 'weapon', wtype: 'staff', style: 'natureza', model: 'naturestaff', element: 'luz', dmg: 228, rarity: 'epico', lvl: 69, price: 66000, color: 0xffd36b, stats: { int: 10, esp: 5 }, kit: 'lumen', desc: 'O cetro de Akhenrah. Luta como o Cajado de Lúmen, com o poder do sol.' },
  foice_sol: { name: 'Foice do Sol Negro', type: 'weapon', wtype: 'axe', model: 'scythe', element: 'fogo', dmg: 240, reach: 1.15, rarity: 'lendario', lvl: 70, price: 76000, color: 0x1a1020, glowColor: 0xff8a2a, stats: { for: 9, agi: 6 }, kit: 'foice', desc: 'Forjada no Coração do Sol Negro. Ceifadas em círculo que deixam brasas.' },
};

export const SAHRIM_SHOPS = {
  sahrim: ['pocao_vida_s2', 'pocao_energia_s2', 'cha_tamaras', 'elmo_anubiano', 'turbante_djinn', 'couraca_escarlate', 'veste_nomade', 'manto_sacerdote', 'anel_escaravelho', 'khopesh_dunas', 'montaria_camelo', 'tomo_recomeco'],
};

const R = (xp, gold, items = []) => ({ xp: Math.round(xp / 2), gold, items });
export const SAHRIM_QUESTS = {
  // --- Capítulo IX: As Areias de Sahrim (q_s29 começa nas Marés)
  q_s29: { island: 'mares', category: 'story', chapter: 9, name: 'A Rota do Leste', giver: 'maru', turnIn: 'zahra', requires: ['q_s28'], minLevel: 60,
    text: 'A carta marítima do Leviatã mostra uma rota até um deserto chamado Sahrim. Maru diz que lá governa uma sultana que "conversa com o sol". O Caravaneiro Omar leva você.',
    objectives: [{ type: 'talk', npc: 'zahra', label: 'Fale com a Sultana Zahra no Oásis', island: 'sahrim' }], reward: R(160000, 9000, [['pocao_vida_s2', 3]]), scene: 'sahrim' },
  q_s30: { island: 'sahrim', category: 'story', chapter: 9, name: 'As Caravanas Não Chegam', giver: 'zahra', requires: ['q_s29'],
    text: 'Nenhuma caravana chega ao Oásis há um mês. Escorpiões e chacais atacam tudo que sai das tumbas — como se guardassem algo.',
    objectives: [{ type: 'kill', enemy: 'escorpiao_gigante', count: 8, label: 'Derrote 8 Escorpiões Gigantes' }, { type: 'kill', enemy: 'chacal_anubiano', count: 6, label: 'Derrote 6 Guerreiros Chacal' }], reward: R(170000, 9400),
    choice: { npc: 'zahra', q: 'A Sultana pergunta: "O sol fala comigo. Você acredita nisso?"', opts: [{ id: 'sim', label: 'Já vi coisas mais estranhas.', reply: '— Ótimo. Porque ele parou de falar no dia em que a pirâmide escureceu.' }, { id: 'nao', label: 'Acho que é o calor.', reply: '— Ha! Talvez. Mas o calor não explica por que o sol nasce mais fraco a cada dia.' }] } },
  q_s31: { island: 'sahrim', category: 'story', chapter: 9, name: 'Hieróglifos', giver: 'nefer', requires: ['q_s30'],
    text: 'A escriba Nefer precisa ver as inscrições do Vale dos Reis e do Templo do Sol para entender o pacto do último faraó.',
    objectives: [{ type: 'explore', locations: ['sah_vale', 'sah_templo'], label: 'Visite o Vale dos Reis e o Templo do Sol' }, { type: 'lore', island: 'sahrim', count: 4, label: 'Registre 4 descobertas de Sahrim' }], reward: R(170000, 9400, [['pergaminho_nefer', 1]]) },
  q_s32: { island: 'sahrim', category: 'story', chapter: 9, name: 'A Pergunta da Esfinge', giver: 'nefer', requires: ['q_s31'],
    text: 'A Esfinge Eterna guarda o Templo do Sol. Para passar, alguém precisa responder à pergunta dela — ou vencê-la.',
    objectives: [{ type: 'kill', enemy: 'esfinge_eterna', count: 1, label: 'Derrote a Esfinge Eterna' }], reward: R(220000, 11000, [['pocao_vida_s2', 3]]), scene: 'esfinge', sceneAt: 'start' },
  q_s33: { island: 'sahrim', category: 'story', chapter: 9, name: 'O Último Faraó', giver: 'zahra', requires: ['q_s32'],
    text: 'Akhenrah, o último faraó, despertou no Vale dos Reis. Ele quer o trono de volta — e o sol junto.',
    objectives: [{ type: 'kill', enemy: 'farao_akhenrah', count: 1, label: 'Derrote o Faraó Akhenrah' }], reward: R(240000, 12000), scene: 'farao', sceneAt: 'start',
    choice: { npc: 'zahra', q: 'Zahra pergunta: "Akhenrah era meu ancestral. O que faço com o nome dele?"', opts: [{ id: 'apaga', label: 'Apague-o das paredes.', reply: '— Sim. Que ninguém faça um pacto como o dele outra vez.' }, { id: 'lembra', label: 'Mantenha, como aviso.', reply: '— Um aviso… Sim. A memória protege mais que o esquecimento.' }] } },
  q_s34: { island: 'sahrim', category: 'story', chapter: 9, name: 'A Pirâmide do Sol Negro', giver: 'zahra', requires: ['q_s33'], minLevel: 66,
    text: 'O pacto do Faraó prendia algo dentro da Grande Pirâmide. Sem ele, o Sol Negro está livre. Entre e apague-o de vez.',
    objectives: [{ type: 'kill', enemy: 'sol_negro', count: 1, label: 'Derrote o Sol Negro (Pirâmide do Sol Negro)' }], reward: R(280000, 14000, [['bussola_aeris', 1]]), scene: 'sol_negro', sceneAt: 'end' },
  // --- Missões de Sahrim
  q_h_caravana: { island: 'sahrim', category: 'side', name: 'A Caravana Perdida', giver: 'omar', requires: ['q_s29'],
    text: 'A caravana de Omar sumiu no Mar de Vidro. Os camelos voltaram sozinhos. Afaste os Elementais de Areia e traga o que sobrou da carga.',
    objectives: [{ type: 'kill', enemy: 'elemental_areia', count: 6, label: 'Derrote 6 Elementais de Areia' }, { type: 'collect', item: 'vidro_solar', count: 4, label: 'Traga 4 Vidros Solares' }], reward: R(120000, 5000, [['montaria_camelo', 1]]) },
  q_h_rashid: { island: 'sahrim', category: 'side', name: 'A Caçada de Rashid', giver: 'rashid', requires: ['q_s30'],
    text: 'O caçador Rashid aposta que você não traz três dentes de Verme das Dunas antes dele.',
    objectives: [{ type: 'kill', enemy: 'verme_dunas', count: 3, label: 'Derrote 3 Vermes das Dunas' }, { type: 'collect', item: 'dente_verme', count: 3, label: 'Traga 3 Dentes de Verme' }], reward: R(150000, 8000) },
  q_h_djinn: { island: 'sahrim', category: 'side', name: 'Mil Anos na Lâmpada', giver: 'samira', requires: ['q_s30'],
    text: 'Samira vende lâmpadas. Os Djinns da Cidade-Miragem querem todas quebradas — e ela também.',
    objectives: [{ type: 'kill', enemy: 'djinn_tempestade', count: 8, label: 'Derrote 8 Djinns da Tempestade' }], reward: R(130000, 7200) },
  q_h_mumias: { island: 'sahrim', category: 'side', name: 'Orações Sem Fim', giver: 'nefer', requires: ['q_s31'],
    text: 'As Múmias Reais rezam pelo Faraó dia e noite. Nefer quer as ataduras delas: os hieróglifos estão escritos por dentro.',
    objectives: [{ type: 'kill', enemy: 'mumia_real', count: 8, label: 'Derrote 8 Múmias Reais' }, { type: 'collect', item: 'atadura_real', count: 5, label: 'Traga 5 Ataduras Reais' }], reward: R(140000, 7600) },
  q_h_segredos: { island: 'sahrim', category: 'explore', name: 'O Que a Areia Esconde', giver: 'rashid', requires: ['q_s31'],
    text: 'Rashid conhece três lugares que não aparecem em nenhum mapa: um oásis que some, a tumba do escriba que traiu o faraó e uma pedra que escurece ao meio-dia.',
    objectives: [{ type: 'explore', locations: ['sah_perdido', 'sah_tumba', 'sah_eclipse'], label: 'Encontre os três segredos de Sahrim' }], reward: R(130000, 8000, [['fragmento_solar', 1]]) },
  q_h_cha: { island: 'sahrim', category: 'prof', name: 'Chá para a Sultana', giver: 'zahra', requires: ['q_s29'],
    text: 'O chá de tâmaras da sultana acabou. O cozinheiro jura que a receita está "na cabeça de quem sabe cozinhar".',
    objectives: [{ type: 'craft', recipe: 'r_cha_tamaras', count: 1, label: 'Produza um Chá de Tâmaras' }], reward: R(90000, 6000) },
  q_h_vidro: { island: 'sahrim', category: 'prof', name: 'Vitrais do Templo', giver: 'samira', requires: ['q_s29'],
    text: 'Samira quer Vidro Solar para refazer os vitrais do Templo do Sol.',
    objectives: [{ type: 'collect', item: 'vidro_solar', count: 6, label: 'Traga 6 Vidros Solares' }], reward: R(100000, 6600) },
};

export const SAHRIM_CHAPTERS = [
  { n: 9, name: 'As Areias de Sahrim', desc: 'A Sultana que conversa com o sol, a Esfinge, o último faraó e a pirâmide que escureceu.' },
];
export const SAHRIM_SCENES = {
  sahrim: { lines: ['Depois de três dias de mar, dunas douradas até o horizonte.', 'Sahrim.'], pan: true },
  esfinge: { lines: ['As runas do Templo acendem.', '"Responda, viajante."'] },
  farao: { lines: ['O Vale dos Reis escurece ao meio-dia.', 'Akhenrah se levanta do sarcófago.'] },
  sol_negro: { lines: ['O Sol Negro se apaga com um suspiro.', 'Na parede, uma bússola de bronze aponta para cima. Para o céu.', 'Fim do Capítulo IX.'], pan: true },
};

export const SAHRIM_EVENTS = {
  sahrim: [
    { type: 'invasao', name: 'Ataque ao Oásis', desc: 'Guerreiros Chacal cercam o Oásis de Zahra!', x: 0, z: 186, r: 30, dur: 300, enemies: [['chacal_anubiano', 6, 65]], goal: 6, reward: { xp: 76000, gold: 8400, items: [['pocao_vida_s2', 2]] } },
    { type: 'raro', name: 'Verme Colossal', desc: 'A areia do Mar de Vidro afunda em espiral…', x: 60, z: 100, r: 10, dur: 360, enemies: [['verme_dunas', 1, 70, true]], goal: 1, reward: { xp: 84000, gold: 9200, items: [['fragmento_solar', 1]] } },
    { type: 'tesouro', name: 'Caravana Soterrada', desc: 'Uma tempestade de areia revelou uma caravana enterrada.', x: 100, z: 80, r: 6, dur: 360, reward: { xp: 34000, gold: 8000, items: [['pocao_vida_s2', 2], ['ouro_faraonico', 1]] } },
    { type: 'florada', name: 'Chuva no Deserto', desc: 'Choveu em Sahrim! Tâmaras Douradas amadurecem no Oásis Perdido.', x: -220, z: 10, r: 22, dur: 300, nodes: 6, reward: { xp: 22000, gold: 0, items: [] } },
  ],
};

export const SAHRIM_NODES = {
  tamareira_n: { name: 'Tamareira Dourada', prof: 'herbalismo', lvl: 30, item: 'tamara_dourada', xp: 240, color: 0xc8884a, kind: 'herb' },
  vidro_n: { name: 'Vidro Solar', prof: 'mineracao', lvl: 30, item: 'vidro_solar', xp: 260, color: 0x9fe8ff, kind: 'crystal' },
  ouro_n: { name: 'Veio de Ouro Antigo', prof: 'mineracao', lvl: 30, item: 'ouro_faraonico', xp: 300, color: 0xffd36b, kind: 'ore' },
};

export const SAHRIM_RECIPES = {
  r_cha_tamaras: { prof: 'culinaria', lvl: 30, xp: 300, in: [['tamara_dourada', 2]], out: ['cha_tamaras', 2] },
  r_pocao_vida_s2: { prof: 'alquimia', lvl: 30, xp: 340, in: [['tamara_dourada', 2], ['veneno_dunas', 1]], out: ['pocao_vida_s2', 2] },
  r_pocao_energia_s2: { prof: 'alquimia', lvl: 30, xp: 300, in: [['fumaca_djinn', 3]], out: ['pocao_energia_s2', 2] },
  r_couraca_escarlate: { prof: 'ferraria', lvl: 30, xp: 480, in: [['ferrao_escorpiao', 6], ['ouro_faraonico', 1]], out: ['couraca_escarlate', 1] },
  r_veste_nomade: { prof: 'ferraria', lvl: 30, xp: 460, in: [['pelagem_chacal', 6], ['areia_viva', 3]], out: ['veste_nomade', 1] },
  r_manto_sacerdote: { prof: 'carpintaria', lvl: 30, xp: 460, in: [['atadura_real', 6], ['ouro_faraonico', 1]], out: ['manto_sacerdote', 1] },
};

export const SAHRIM_CHESTS = {
  sch_oasis: { island: 'sahrim', x: 24, z: 214, loot: [['cha_tamaras', 3], ['pocao_vida_s2', 1]], gold: 3400 },
  sch_vidro: { island: 'sahrim', x: 82, z: 108, loot: [['vidro_solar', 3], ['pocao_energia_s2', 2]], gold: 3600 },
  sch_miragem: { island: 'sahrim', x: -170, z: 126, rich: true, loot: [['fumaca_djinn', 4], ['turbante_djinn', 1]], gold: 4800 },
  sch_canion: { island: 'sahrim', x: 196, z: 56, rich: true, loot: [['ferrao_escorpiao', 6], ['veste_nomade', 1]], gold: 5000 },
  sch_qadesh: { island: 'sahrim', x: -86, z: 36, loot: [['papiro_antigo', 3], ['pocao_vida_s2', 2]], gold: 3800 },
  sch_vale: { island: 'sahrim', x: -186, z: -70, rich: true, loot: [['atadura_real', 6], ['anel_escaravelho', 1]], gold: 5400 },
  sch_templo: { island: 'sahrim', x: 170, z: -120, rich: true, loot: [['fragmento_solar', 1], ['reliquia_eclipse', 1]], gold: 6200 },
  sch_perdido: { island: 'sahrim', x: -236, z: 8, rich: true, loot: [['tamara_dourada', 6], ['amuleto_sahrim', 1]], gold: 5600 },
  sch_tumba: { island: 'sahrim', x: -204, z: -174, rich: true, loot: [['ouro_faraonico', 3], ['papiro_antigo', 4]], gold: 9000 },
};

export const SAHRIM_LORE = {
  l_sah_1: { island: 'sahrim', x: 14, z: 222, kind: 'inscricao', title: 'Placa do Oásis', text: '“Água para quem chega. Sombra para quem fica. Nada para quem trai.”' },
  l_sah_2: { island: 'sahrim', x: -176, z: -80, kind: 'inscricao', title: 'Porta do Vale', text: 'O nome de Akhenrah aparece trinta vezes — e trinta vezes alguém tentou apagá-lo.' },
  l_sah_3: { island: 'sahrim', x: 140, z: -124, kind: 'estatua', title: 'Estátua Sem Rosto', text: 'Uma rainha sem rosto segura um sol partido. A base diz: “a primeira guardiã”.' },
  l_sah_4: { island: 'sahrim', x: -60, z: 30, kind: 'mapa', title: 'Mapa de Qadesh', text: 'Qadesh era um porto. O mar ia até aqui — antes de alguém “mover o horizonte”.' },
  l_sah_5: { island: 'sahrim', x: 60, z: 70, kind: 'fragmento', relic: 'ampulheta_vidro', title: 'Ampulheta de Vidro', text: 'A areia dentro dela sobe em vez de cair.' },
  l_sah_6: { island: 'sahrim', x: -140, z: 130, kind: 'diario', title: 'Diário do Mercador', text: '“Cheguei à Cidade-Miragem ao meio-dia. Às 12h01 eu estava sozinho no deserto.”' },
  l_sah_7: { island: 'sahrim', x: 6, z: -126, kind: 'inscricao', title: 'Selo da Pirâmide', text: 'Runas de Eryndor, de novo: “dois guardiões”. Mas aqui alguém acrescentou: “e um terceiro, no céu”.' },
  l_sah_8: { island: 'sahrim', x: 226, z: -56, kind: 'reliquia', relic: 'pedra_eclipse', title: 'Lasca do Eclipse', text: 'Uma pedra metade clara, metade escura. A linha entre as duas se move devagar.' },
};

export const SAHRIM_FISH = [['peixe_comum', 1, 0.3], ['peixe_areia', 30, 0.7]];
export const SAHRIM_FISH_ITEMS = {
  peixe_areia: { name: 'Peixe-da-Areia', type: 'material', rarity: 'raro', price: 240, color: 0xe0c080, stack: 99, desc: 'Nada no oásis e na areia molhada.' },
};
