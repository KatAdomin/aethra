// content/mares.js — Ilha das Marés Partidas (níveis 50–60), Atualização 4.4.
// Arquipélago tropical partido por uma tempestade antiga: recifes, manguezais, piratas afogados e o Kraken Rei.
// Dados puros: importados pelo cliente e pelo servidor.

export const MARES_INFO = {
  name: 'Ilha das Marés Partidas', seed: 6060, active: true, level: '50-60', minLevel: 50, requiresVisit: 'eldoria',
  desc: 'Recifes de coral, manguezais, uma enseada de piratas afogados, um cemitério de navios e o farol que nunca apaga.',
  size: 600, gridN: 140,
  bounds: { cx: 0, cz: 0, r: 262 }, respawn: { x: 0, z: 196 }, port: { x: 0, z: 256 }, start: { x: 0, z: 238, f: Math.PI },
  mapReward: { xp: 60000, items: [['amuleto_mares', 1], ['pocao_vida_m', 5]] },
  weather: { sol: 0.5, chuva: 0.25, neblina: 0.05, tempestade: 0.2 },
};

export const MARES_LOCATIONS = {
  mar_porto: { island: 'mares', name: 'Porto Coralino', x: 0, z: 200, r: 36 },
  mar_recife: { island: 'mares', name: 'Recife Arco-Íris', x: 150, z: 150, r: 44 },
  mar_manguezal: { island: 'mares', name: 'Manguezal Sussurrante', x: -150, z: 120, r: 48 },
  mar_enseada: { island: 'mares', name: 'Enseada dos Piratas', x: 190, z: -20, r: 40 },
  mar_cemiterio: { island: 'mares', name: 'Cemitério de Navios', x: -170, z: -60, r: 44 },
  mar_farol: { island: 'mares', name: 'Farol da Tormenta', x: 90, z: -190, r: 30 },
  mar_lagoa: { island: 'mares', name: 'Lagoa Turquesa', x: -40, z: 60, r: 40 },
  mar_selva: { island: 'mares', name: 'Selva das Palmeiras', x: 70, z: 40, r: 50 },
  mar_gruta: { island: 'mares', name: 'Gruta das Pérolas', x: -90, z: -170, r: 28 },
  mar_fossa: { island: 'mares', name: 'Fossa do Kraken', x: 10, z: -100, r: 36 },
  // segredos
  mar_tesouro: { island: 'mares', name: 'Ilhota do Tesouro', x: 232, z: 96, r: 10, secret: true },
  mar_sino: { island: 'mares', name: 'Sino Submerso', x: -64, z: 150, r: 9, secret: true },
  mar_ninho: { island: 'mares', name: 'Ninho das Gaivotas', x: 150, z: -150, r: 9, secret: true },
};

// Trilhas de areia batida (cor do terreno e NPCs que caminham)
export const MARES_ROADS = [
  [[0, 236], [0, 200], [20, 140], [50, 80], [70, 40]],             // porto → selva
  [[0, 200], [-50, 160], [-110, 130], [-150, 120]],                 // porto → manguezal
  [[0, 200], [70, 180], [150, 150]],                                // porto → recife
  [[70, 40], [130, 10], [190, -20]],                                // selva → enseada
  [[70, 40], [20, -40], [10, -100]],                                // selva → fossa
  [[10, -100], [60, -150], [90, -190]],                             // fossa → farol
  [[-40, 60], [-110, 0], [-170, -60]],                              // lagoa → cemitério
  [[-170, -60], [-130, -130], [-90, -170]],                         // cemitério → gruta
];

export const MARES_SPAWNS = {
  mares: [
    { type: 'caranguejo_rochedo', x: 60, z: 186, n: 4, lvl: [50, 51], r: 16 },
    { type: 'caranguejo_rochedo', x: -70, z: 176, n: 3, lvl: [50, 52], r: 14 },
    { type: 'caranguejo_rochedo', x: 200, z: 110, n: 3, lvl: [51, 52], r: 12 },
    { type: 'medusa_eletrica', x: -40, z: 70, n: 4, lvl: [52, 53], r: 18 },
    { type: 'medusa_eletrica', x: -10, z: 30, n: 3, lvl: [52, 54], r: 14 },
    { type: 'pirata_afogado', x: 180, z: -10, n: 4, lvl: [51, 53], r: 16 },
    { type: 'pirata_afogado', x: 210, z: -50, n: 3, lvl: [52, 54], r: 12 },
    { type: 'pirata_afogado', x: -160, z: -40, n: 3, lvl: [54, 55], r: 14 },
    { type: 'sereia_abissal', x: -150, z: 110, n: 4, lvl: [53, 55], r: 18 },
    { type: 'sereia_abissal', x: -190, z: 150, n: 3, lvl: [54, 55], r: 12 },
    { type: 'golem_coral', x: 150, z: 150, n: 3, lvl: [55, 56], r: 18 },
    { type: 'golem_coral', x: 110, z: 110, n: 2, lvl: [55, 57], r: 12 },
    { type: 'arpoador_fantasma', x: -180, z: -80, n: 4, lvl: [56, 57], r: 16 },
    { type: 'arpoador_fantasma', x: 80, z: -170, n: 3, lvl: [57, 58], r: 14 },
    { type: 'golem_coral', x: 40, z: -60, n: 2, lvl: [57, 58], r: 10 },
    // chefes regionais
    { type: 'capitao_tormenta', x: 96, z: -206, n: 1, lvl: [58, 58], r: 1 },
    { type: 'kraken_rei', x: 10, z: -112, n: 1, lvl: [60, 60], r: 1 },
  ],
  dg_naufragio: [
    { type: 'pirata_afogado', x: 0, z: -34, n: 4, lvl: [58, 58], r: 7, room: 1 },
    { type: 'sereia_abissal', x: 26, z: -68, n: 3, lvl: [58, 59], r: 7, room: 2 },
    { type: 'arpoador_fantasma', x: 26, z: -68, n: 2, lvl: [59, 59], r: 6, room: 2 },
    { type: 'golem_coral', x: 0, z: -102, n: 2, lvl: [59, 59], r: 5, room: 3 },
    { type: 'medusa_eletrica', x: 0, z: -102, n: 3, lvl: [59, 60], r: 7, room: 3 },
    { type: 'leviata_ancestral', x: 0, z: -146, n: 1, lvl: [60, 60], r: 1, room: 4 },
  ],
};

export const MARES_DUNGEONS = {
  dg_naufragio: { name: 'Leviatã Naufragado', island: 'mares', level: '58-60', minLevel: 55, rec: 58, theme: 'naufragio',
    entrance: { x: -90, z: -188 }, exitTo: { x: -84, z: -178 },
    rooms: [[0, 0, 18, 18], [0, -34, 24, 22], [26, -68, 24, 24], [0, -102, 28, 24], [0, -146, 38, 36]],
    traps: [{ kind: 'agua', x: 0, z: -22, w: 8, d: 6, period: 2.2 }, { kind: 'agua', x: 16, z: -68, w: 6, d: 8, period: 1.9 }, { kind: 'agua', x: 0, z: -122, w: 10, d: 6, period: 2.0 }],
    pillars: { room: 3, list: [[-10, -96], [10, -96], [0, -110]], hp: 1 },
    chests: [{ id: 'dgn_c1', x: 9, z: -42, loot: [['perola_negra', 2], ['pocao_vida_m', 2]], gold: 2600 },
      { id: 'dgn_sec', x: 36, z: -76, secret: true, loot: [['escama_leviata', 1], ['coral_vivo', 4]], gold: 3200 },
      { id: 'dgn_boss', x: 0, z: -160, rich: true, loot: [['escama_leviata', 2], ['lamina_leviata', 1], ['montaria_tartaruga', 1]], gold: 6000, afterBoss: true, perRun: true, lootCh: 0.25 }] },
};

// ---------------- CRIATURAS (níveis 50–60) ----------------
export const MARES_ENEMIES = {
  caranguejo_rochedo: { name: 'Caranguejo-Rochedo', model: 'rock_crab', hp: 3400, dmg: 115, speed: 5.6, xp: 3500, gold: [180, 260], aggro: 16, attackRange: 3.0, radius: 1.4, height: 1.8, poise: 3, move: 'melee', lvlRef: 50,
    res: { fisico: 0.6, gelo: 0.5, arcano: 1.5 }, element: 'gelo', desc: 'Carrega uma rocha inteira nas costas. Golpes físicos quicam — use magia ou raio.',
    attacks: [{ type: 'melee', range: 3.2, arc: 1.8, windup: 0.6, mult: 1.1, cd: 1.6 }, { type: 'aoe', at: 'front', dist: 2.2, radius: 2.8, windup: 1.0, mult: 1.5, color: 0xffb080, cd: 6 }],
    drops: [{ id: 'carapaca_rochedo', ch: 0.7 }, { id: 'perola_negra', ch: 0.08 }] },
  medusa_eletrica: { name: 'Medusa Elétrica', model: 'storm_jelly', hp: 3200, dmg: 118, speed: 3.6, xp: 3600, gold: [170, 250], aggro: 20, attackRange: 14, radius: 1.0, height: 2.4, poise: 0, move: 'kite', keepDist: 9, lvlRef: 52, hover: 1.2,
    res: { arcano: 0.3, gelo: 0.6, fogo: 1.4 }, element: 'arcano', desc: 'Flutua sobre a Lagoa Turquesa. Descargas elétricas em círculo: não fique colado.',
    attacks: [{ type: 'proj', range: [3, 16], windup: 0.5, speed: 18, mult: 0.7, count: 3, spread: 0.3, color: 0x9fe8ff, cd: 2.0 }, { type: 'aoe', at: 'self', radius: 5, windup: 1.1, mult: 1.4, color: 0xd0a0ff, cd: 6 }],
    drops: [{ id: 'gel_eletrico', ch: 0.7 }, { id: 'perola_negra', ch: 0.06 }] },
  pirata_afogado: { name: 'Pirata Afogado', model: 'drowned_pirate', hp: 3600, dmg: 122, speed: 5.2, xp: 3700, gold: [200, 280], aggro: 18, attackRange: 2.8, radius: 0.8, height: 2.0, poise: 1, move: 'melee', lvlRef: 51,
    res: { gelo: 0.6, luz: 1.4, arcano: 0.8 }, element: 'gelo', desc: 'A tripulação do Capitão Tormenta. Morreram juntos e continuam obedecendo.',
    attacks: [{ type: 'melee', range: 3.0, arc: 1.8, windup: 0.5, mult: 1.0, cd: 1.3 }, { type: 'lunge', range: 10, windup: 0.6, mult: 1.3, cd: 4.5 }, { type: 'proj', range: [5, 18], windup: 0.9, speed: 30, mult: 1.2, color: 0xffd36b, cd: 8 }],
    drops: [{ id: 'dobrao_amaldicoado', ch: 0.7 }, { id: 'mapa_rasgado', ch: 0.14 }] },
  sereia_abissal: { name: 'Sereia Abissal', model: 'abyss_siren', hp: 3800, dmg: 126, speed: 6.0, xp: 4000, gold: [210, 300], aggro: 22, attackRange: 16, radius: 0.7, height: 2.4, poise: 0, move: 'kite', keepDist: 12, lvlRef: 53, hover: 0.6,
    res: { gelo: 0.3, natureza: 0.8, arcano: 1.5 }, element: 'gelo', desc: 'O canto delas atrai marinheiros para o manguezal. Lança ondas e desaparece na água.',
    attacks: [{ type: 'proj', range: [3, 18], windup: 0.5, speed: 22, mult: 0.75, count: 2, spread: 0.2, color: 0x5ad8c8, cd: 1.8 }, { type: 'cone', range: 9, arc: 1.0, windup: 0.9, mult: 1.2, color: 0x7affe0, cd: 5 }, { type: 'blink', range: [0, 6], dist: 10, windup: 0.3, cd: 7 }],
    drops: [{ id: 'escama_sereia', ch: 0.7 }, { id: 'perola_negra', ch: 0.1 }] },
  golem_coral: { name: 'Golem de Coral', model: 'coral_golem', hp: 6000, dmg: 140, speed: 3.0, xp: 4600, gold: [240, 340], aggro: 15, attackRange: 3.6, radius: 1.6, height: 3.6, poise: 3, move: 'melee', lvlRef: 55, scale: 0.85,
    res: { fisico: 0.7, gelo: 0.5, natureza: 0.8, arcano: 1.4 }, element: 'natureza', desc: 'O próprio recife se levantou. Cada golpe espalha corais cortantes.',
    attacks: [{ type: 'melee', range: 3.8, arc: 2.2, windup: 0.8, mult: 1.15, cd: 2.0 }, { type: 'aoe', at: 'target', radius: 3.6, windup: 1.3, mult: 1.45, color: 0xff8a7a, cd: 5 }],
    drops: [{ id: 'coral_vivo', ch: 0.7 }, { id: 'nucleo_coral', ch: 0.15 }] },
  arpoador_fantasma: { name: 'Arpoador Fantasma', model: 'ghost_harpooner', hp: 4200, dmg: 145, speed: 4.4, xp: 4800, gold: [250, 360], aggro: 26, attackRange: 22, radius: 0.7, height: 2.0, poise: 1, move: 'kite', keepDist: 13, lvlRef: 56,
    res: { fisico: 0.8, arcano: 0.5, luz: 1.5 }, element: 'arcano', desc: 'Baleeiros que caçaram o Leviatã — e perderam. Seus arpões atravessam escudos.',
    attacks: [{ type: 'proj', range: [5, 24], windup: 0.8, speed: 32, mult: 1.3, color: 0x9fe8ff, cd: 2.6 }, { type: 'proj', range: [6, 24], windup: 1.3, speed: 36, mult: 2.0, color: 0xe0fbff, cd: 8, interrupt: true }, { type: 'blink', range: [0, 5], dist: 8, windup: 0.3, cd: 8 }],
    drops: [{ id: 'arpao_espectral', ch: 0.6 }, { id: 'essencia_mare', ch: 0.18 }] },
  // ---------------- CHEFES REGIONAIS ----------------
  capitao_tormenta: { name: 'Capitão Tormenta', model: 'captain_storm', boss: true, regionalBoss: true, hp: 80000, dmg: 150, speed: 4.2, xp: 26000, gold: [5000, 6500], aggro: 26, attackRange: 5, radius: 1.6, height: 4.2, poise: 3, move: 'melee', lvlRef: 58, respawn: 480,
    res: { gelo: 0.4, arcano: 0.7, luz: 1.4 }, element: 'gelo', arena: { x: 96, z: -206, r: 24 },
    desc: 'Afundou o próprio navio para não entregá-lo. Agora guarda o Farol da Tormenta com uma âncora do tamanho de uma porta.',
    attacks: [{ type: 'melee', range: 5.5, arc: 2.4, windup: 0.8, mult: 1.2, cd: 2.0 },
      { type: 'lunge', range: 14, windup: 0.8, mult: 1.4, cd: 6 },
      { type: 'aoe', at: 'target', radius: 4.2, windup: 1.3, mult: 1.5, color: 0x7fe8ff, cd: 6 },
      { type: 'proj', range: [6, 28], windup: 1.0, speed: 30, mult: 0.9, count: 5, spread: 0.25, color: 0xffd36b, cd: 7 }],
    phases: [{ at: 0.66, msg: 'Capitão Tormenta: "Tripulação! Ao convés!"', add: [{ type: 'summon', enemy: 'pirata_afogado', count: 3, cd: 22 }] },
      { at: 0.33, msg: 'A tempestade responde ao Capitão — raios caem por todo o farol!', speed: 1.15, cdMult: 0.75, add: [{ type: 'meteors', count: 8, radius: 3, spread: 12, windup: 1.4, mult: 1.2, color: 0xfff07a, cd: 8 }, { type: 'aoe', at: 'self', radius: 10, windup: 2.0, mult: 1.8, color: 0x7fe8ff, cd: 12, interrupt: true }] }],
    drops: [{ id: 'chapeu_tormenta', ch: 1 }, { id: 'essencia_mare', ch: 1 }, { id: 'ancora_tormenta', ch: 0.14 }, { id: 'pocao_vida_m', ch: 1 }] },
  kraken_rei: { name: 'Kraken Rei', model: 'kraken_king', boss: true, regionalBoss: true, hp: 95000, dmg: 158, speed: 1.2, xp: 30000, gold: [5600, 7200], aggro: 28, attackRange: 9, radius: 3.4, height: 9, poise: 3, move: 'melee', lvlRef: 60, respawn: 540,
    res: { gelo: 0.3, fisico: 0.8, arcano: 1.4, fogo: 1.2 }, element: 'gelo', arena: { x: 10, z: -112, r: 26 },
    desc: 'Dorme na Fossa desde que a ilha se partiu. Quatro tentáculos que se movem sozinhos.',
    attacks: [{ type: 'melee', range: 9, arc: 2.8, windup: 1.0, mult: 1.2, cd: 2.2 },
      { type: 'aoe', at: 'target', radius: 4.6, windup: 1.4, mult: 1.5, color: 0xd87aa8, cd: 5 },
      { type: 'proj', range: [6, 30], windup: 0.9, speed: 20, mult: 0.8, count: 6, spread: 0.4, color: 0x2a1a3a, cd: 6 },
      { type: 'cone', range: 12, arc: 1.2, windup: 1.2, mult: 1.4, color: 0x5ad8c8, cd: 8 }],
    phases: [{ at: 0.66, msg: 'O Kraken chama as criaturas do fundo!', add: [{ type: 'summon', enemy: 'medusa_eletrica', count: 3, cd: 22 }] },
      { at: 0.33, msg: 'O Kraken agita a fossa inteira — redemoinhos por toda parte!', cdMult: 0.7, add: [{ type: 'meteors', count: 9, radius: 3.2, spread: 13, windup: 1.5, mult: 1.2, color: 0x5ad8c8, cd: 8 }, { type: 'aoe', at: 'self', radius: 12, windup: 2.2, mult: 1.9, color: 0x8a3a6a, cd: 12, interrupt: true }] }],
    drops: [{ id: 'olho_kraken', ch: 1 }, { id: 'perola_negra', ch: 1 }, { id: 'cajado_tentaculo', ch: 0.14 }, { id: 'montaria_tartaruga', ch: 0.05 }, { id: 'pocao_vida_m', ch: 1 }] },
  // ---------------- CHEFE DA MASMORRA ----------------
  leviata_ancestral: { name: 'Leviatã Ancestral', model: 'leviathan', boss: true, dungeonBoss: true, hp: 120000, dmg: 165, speed: 3.6, xp: 36000, gold: [6500, 8000], aggro: 30, attackRange: 9, radius: 2.4, height: 5, poise: 3, move: 'melee', lvlRef: 60, scale: 0.85,
    res: { gelo: 0.25, fisico: 0.75, arcano: 1.5 }, element: 'gelo',
    desc: 'O navio-baleia dos arpoadores era, na verdade, o próprio Leviatã — e ele ainda vive dentro do casco.',
    attacks: [{ type: 'cone', range: 11, arc: 1.1, windup: 1.0, mult: 1.3, color: 0x5ad8c8, cd: 4 },
      { type: 'melee', range: 4.5, arc: 2.2, windup: 0.7, mult: 1.2, cd: 1.8 },
      { type: 'lunge', range: 16, windup: 0.9, mult: 1.5, cd: 7 }],
    phases: [{ at: 0.6, msg: 'O Leviatã inunda o salão — ondas caem do teto!', add: [{ type: 'meteors', count: 8, radius: 3, spread: 12, windup: 1.4, mult: 1.2, color: 0x7affe0, cd: 8 }] },
      { at: 0.3, msg: 'O Leviatã chama os arpoadores que o caçaram!', speed: 1.2, cdMult: 0.75, add: [{ type: 'summon', enemy: 'arpoador_fantasma', count: 2, cd: 24 }, { type: 'aoe', at: 'self', radius: 11, windup: 2.0, mult: 1.9, color: 0x1a6a8a, cd: 12, interrupt: true }] }],
    drops: [{ id: 'escama_leviata', ch: 1 }, { id: 'perola_negra', ch: 1 }, { id: 'pocao_vida_m', ch: 1 }] },
};

// ---------------- ITENS ----------------
export const MARES_ITEMS = {
  pocao_vida_m: { name: 'Poção de Vida das Marés', type: 'consumable', heal: 1400, rarity: 'epico', price: 420, color: 0x2ad8c8, stack: 20, desc: 'Restaura 1400 de vida.' },
  pocao_energia_m: { name: 'Poção de Energia das Marés', type: 'consumable', energy: 300, rarity: 'raro', price: 200, color: 0x3a8aff, stack: 20, desc: 'Restaura 300 de energia.' },
  ensopado_coral: { name: 'Ensopado Coralino', type: 'consumable', rarity: 'raro', price: 160, color: 0xff8a6a, stack: 20, buff: { id: 'ensopado', name: 'Ensopado Coralino', dur: 600, maxHp: 0.1, hpRegen: 10 }, desc: '+10% de vida máxima e +10 vida/s por 10 min.' },
  carapaca_rochedo: { name: 'Carapaça de Rochedo', type: 'material', rarity: 'incomum', price: 110, color: 0xc8583a, stack: 99, desc: 'Pedra e casca, grudadas para sempre.' },
  gel_eletrico: { name: 'Gel Elétrico', type: 'material', rarity: 'incomum', price: 110, color: 0xc8a0ff, stack: 99, desc: 'Dá choque se apertar.' },
  dobrao_amaldicoado: { name: 'Dobrão Amaldiçoado', type: 'material', rarity: 'incomum', price: 120, color: 0xffd36b, stack: 99, desc: 'Ouro pirata. Frio como água do fundo.' },
  mapa_rasgado: { name: 'Mapa Rasgado', type: 'material', rarity: 'raro', price: 220, color: 0xe8d8a8, stack: 99, desc: 'Um pedaço de um mapa do tesouro.' },
  escama_sereia: { name: 'Escama de Sereia', type: 'material', rarity: 'incomum', price: 120, color: 0x5ad8c8, stack: 99, desc: 'Muda de cor com a luz.' },
  coral_vivo: { name: 'Coral Vivo', type: 'material', rarity: 'raro', price: 200, color: 0xff7a8a, stack: 99, desc: 'Ainda cresce, devagar.' },
  nucleo_coral: { name: 'Núcleo de Coral', type: 'material', rarity: 'epico', price: 520, color: 0x7affe0, stack: 99, desc: 'O coração de um Golem de Coral.' },
  arpao_espectral: { name: 'Arpão Espectral', type: 'material', rarity: 'raro', price: 230, color: 0x9fe8ff, stack: 99, desc: 'Atravessa a mão de quem segura errado.' },
  essencia_mare: { name: 'Essência da Maré', type: 'material', rarity: 'epico', price: 560, color: 0x2ad8c8, stack: 99, desc: 'Sobe e desce no frasco como a maré.' },
  perola_negra: { name: 'Pérola Negra', type: 'material', rarity: 'epico', price: 620, color: 0x2a2a3a, stack: 99, desc: 'Moeda dos piratas e ingrediente de encantamentos.' },
  alga_dourada: { name: 'Alga Dourada', type: 'material', rarity: 'raro', price: 160, color: 0xe8c84a, stack: 99, desc: 'Cresce só nas pedras do recife.' },
  madeira_naufragio: { name: 'Madeira de Naufrágio', type: 'material', rarity: 'raro', price: 170, color: 0x6a5038, stack: 99, desc: 'Encharcada há cem anos e ainda firme.' },
  chapeu_tormenta: { name: 'Chapéu do Capitão Tormenta', type: 'material', rarity: 'epico', price: 1400, color: 0x1a1a22, stack: 99, desc: 'Ainda pinga.' },
  olho_kraken: { name: 'Olho do Kraken', type: 'material', rarity: 'epico', price: 1600, color: 0xfff0c0, stack: 99, desc: 'Às vezes pisca.' },
  escama_leviata: { name: 'Escama do Leviatã', type: 'material', rarity: 'lendario', price: 2400, color: 0x1a6a8a, stack: 99, desc: 'Maior que um escudo.' },
  // missão
  diario_tobias: { name: 'Diário do Velho Tobias', type: 'quest', rarity: 'raro', price: 0, color: 0xc8b890, desc: 'Anotações sobre a noite em que a ilha se partiu.' },
  carta_maritima: { name: 'Carta Marítima de Sahrim', type: 'quest', rarity: 'epico', price: 0, color: 0xe8c890, desc: 'A rota até o deserto, desenhada por Maru.' },
  montaria_tartaruga: { name: 'Sela: Tartaruga das Marés', type: 'mount', mount: 'tartaruga', rarity: 'epico', lvl: 52, price: 0, color: 0x5aa88a, desc: 'Use para aprender a montaria Tartaruga das Marés.' },
  // equipamentos 50–60
  elmo_coral: { name: 'Elmo de Coral', type: 'helmet', model: 'greathelm', def: 42, rarity: 'raro', lvl: 51, price: 18000, color: 0xff8a7a, stats: { vit: 7, for: 4 }, desc: 'Cresce um pouco a cada mês.' },
  bandana_corsario: { name: 'Bandana do Corsário', type: 'helmet', model: 'hood', def: 30, rarity: 'raro', lvl: 52, price: 17500, color: 0x8a1a1a, stats: { agi: 7, pre: 4 }, desc: 'Dante jura que dá sorte.' },
  couraca_rochedo: { name: 'Couraça de Rochedo', type: 'armor', model: 'plate', weight: 'pesada', def: 78, rarity: 'raro', lvl: 53, price: 24000, color: 0xc8583a, stats: { vit: 8, for: 5 }, desc: 'Carapaças de Caranguejo-Rochedo fundidas.' },
  casaco_corsario: { name: 'Casaco do Corsário', type: 'armor', model: 'tunic', weight: 'media', def: 56, rarity: 'raro', lvl: 54, price: 23500, color: 0x3a2a4a, stats: { agi: 8, pre: 5 }, desc: 'Botões de dobrão e forro de escama.' },
  manto_sereia: { name: 'Manto da Sereia', type: 'armor', model: 'robe', weight: 'leve', def: 46, rarity: 'raro', lvl: 55, price: 24000, color: 0x5ad8c8, stats: { int: 8, esp: 6 }, desc: 'Tecido com escamas que guardam o som do mar.' },
  anel_perola: { name: 'Anel da Pérola Negra', type: 'ring', rarity: 'epico', lvl: 56, price: 28000, color: 0x2a2a3a, stats: { int: 5, pre: 5 }, desc: 'A pérola gira dentro do aro.' },
  amuleto_mares: { name: 'Amuleto das Marés', type: 'amulet', rarity: 'epico', lvl: 55, price: 28000, color: 0x2ad8c8, stats: { vit: 6, esp: 5 }, desc: 'Recompensa de quem explora as Marés Partidas.' },
  reliquia_farol: { name: 'Lente do Farol', type: 'relic', rarity: 'epico', lvl: 58, price: 32000, color: 0xfff0a0, stats: { for: 4, int: 4, vit: 4 }, desc: 'A lente que guiava navios até a tempestade.' },
  tridente_coralino: { name: 'Tridente Coralino', type: 'weapon', wtype: 'sword', model: 'spear', dmg: 172, spd: 0.95, reach: 1.25, element: 'gelo', rarity: 'raro', lvl: 54, price: 30000, color: 0xff8a7a, stats: { for: 5, agi: 4 }, kit: 'lanca', desc: 'Estocadas longas e o Salto do Dragão — agora com corais nas pontas.' },
  ancora_tormenta: { name: 'Âncora da Tormenta', type: 'weapon', wtype: 'axe', model: 'hammer', element: 'arcano', dmg: 192, spd: 0.85, reach: 1.15, rarity: 'epico', lvl: 57, price: 42000, color: 0x6a6a72, glowColor: 0x7fe8ff, stats: { for: 8, vit: 4 }, kit: 'trovao', desc: 'A âncora do Capitão. Luta como o Martelo do Trovão, com o peso do mar.' },
  cajado_tentaculo: { name: 'Cajado do Tentáculo', type: 'weapon', wtype: 'staff', model: 'stormstaff', element: 'gelo', dmg: 188, rarity: 'epico', lvl: 59, price: 44000, color: 0xd87aa8, stats: { int: 8, esp: 4 }, kit: 'tempestade', desc: 'Um tentáculo do Kraken petrificado. Relâmpagos que saltam entre inimigos.' },
  lamina_leviata: { name: 'Lâmina do Leviatã', type: 'weapon', wtype: 'sword', model: 'katana', dmg: 205, spd: 1.05, element: 'gelo', rarity: 'lendario', lvl: 60, price: 52000, color: 0x5ad8c8, glowColor: 0x7affe0, stats: { agi: 8, pre: 6 }, kit: 'iai', desc: 'Forjada com uma escama do Leviatã. Saque relâmpago através das ondas.' },
};

export const MARES_SHOPS = {
  mares: ['pocao_vida_m', 'pocao_energia_m', 'ensopado_coral', 'elmo_coral', 'bandana_corsario', 'couraca_rochedo', 'casaco_corsario', 'manto_sereia', 'anel_perola', 'tridente_coralino', 'tomo_recomeco'],
};

const R = (xp, gold, items = []) => ({ xp: Math.round(xp / 2), gold, items });
export const MARES_QUESTS = {
  // --- Capítulo VIII: As Marés Partidas
  q_s24: { island: 'mares', category: 'story', chapter: 8, name: 'O Porto que Afunda', giver: 'tobias', requires: ['q_s23'],
    text: 'O Velho Tobias conta que Porto Coralino afunda um palmo por ano desde que a tripulação do Capitão Tormenta voltou do fundo. Afaste os piratas da Enseada.',
    objectives: [{ type: 'kill', enemy: 'pirata_afogado', count: 8, label: 'Derrote 8 Piratas Afogados' }], reward: R(90000, 5200, [['pocao_vida_m', 3]]) },
  q_s25: { island: 'mares', category: 'story', chapter: 8, name: 'O Diário de Tobias', giver: 'tobias', turnIn: 'lia', requires: ['q_s24'],
    text: 'Tobias entrega o diário que escreveu na noite em que a ilha se partiu. Mergulhadora Lia sabe ler as marcas das marés: registre o que a ilha guarda e leve o diário a ela.',
    objectives: [{ type: 'lore', island: 'mares', count: 4, label: 'Registre 4 descobertas das Marés' }, { type: 'talk', npc: 'lia', label: 'Leve o diário à Mergulhadora Lia' }], reward: R(90000, 5200, [['diario_tobias', 1]]),
    choice: { npc: 'lia', q: 'Lia pergunta: "Tobias diz que a ilha se partiu sozinha. Você acredita?"', opts: [{ id: 'acredita', label: 'Acredito no velho.', reply: '— Ele nunca mentiu para mim. Mas as marés dizem outra coisa: algo puxou a ilha por baixo.' }, { id: 'duvida', label: 'Ilhas não se partem sozinhas.', reply: '— Exato. A Fossa do Kraken fica bem no meio da fenda. Coincidência demais.' }] } },
  q_s26: { island: 'mares', category: 'story', chapter: 8, name: 'O Farol da Tormenta', giver: 'lia', requires: ['q_s25'],
    text: 'O Capitão Tormenta mantém o Farol aceso para atrair navios até as pedras. Apague a luz dele — e o Capitão junto.',
    objectives: [{ type: 'kill', enemy: 'capitao_tormenta', count: 1, label: 'Derrote o Capitão Tormenta' }], reward: R(130000, 7000, [['pocao_vida_m', 3]]), scene: 'tormenta', sceneAt: 'start' },
  q_s27: { island: 'mares', category: 'story', chapter: 8, name: 'O Que Dorme na Fossa', giver: 'dante', requires: ['q_s26'],
    text: 'Com o Capitão derrotado, o corsário Dante admite: a tripulação não afundou o navio. Foi o Kraken. Desça à Fossa.',
    objectives: [{ type: 'kill', enemy: 'kraken_rei', count: 1, label: 'Derrote o Kraken Rei' }], reward: R(140000, 7500), scene: 'kraken', sceneAt: 'start',
    choice: { npc: 'dante', q: 'Dante pergunta: "E o tesouro do Capitão? Dividimos?"', opts: [{ id: 'divide', label: 'Fique com tudo. Não vim pelo ouro.', reply: '— Ha! Você é o primeiro herói honesto que eu conheço. Vou espalhar isso pelos portos.' }, { id: 'metade', label: 'Metade é justo.', reply: '— Metade! Gosto de quem sabe fazer conta. Fechado.' }] } },
  q_s28: { island: 'mares', category: 'story', chapter: 8, name: 'O Leviatã Naufragado', giver: 'maru', requires: ['q_s27'], minLevel: 56,
    text: 'A xamã Maru ouviu o Kraken gritar um nome antes de cair: Leviatã. O navio-baleia na Gruta das Pérolas não é um navio. Entre na masmorra e acabe com o que vive no casco.',
    objectives: [{ type: 'kill', enemy: 'leviata_ancestral', count: 1, label: 'Derrote o Leviatã Ancestral (Leviatã Naufragado)' }], reward: R(170000, 9000, [['carta_maritima', 1]]), scene: 'leviata', sceneAt: 'end' },
  // --- Missões das Marés
  q_m_caranguejos: { island: 'mares', category: 'side', name: 'Pinças no Cais', giver: 'nerissa',
    text: 'Os Caranguejos-Rochedo estão roubando cordas e redes do cais. A Capitã Nerissa quer o cais livre antes da próxima maré.',
    objectives: [{ type: 'kill', enemy: 'caranguejo_rochedo', count: 8, label: 'Derrote 8 Caranguejos-Rochedo' }], reward: R(60000, 3600, [['ensopado_coral', 2]]) },
  q_m_medusas: { island: 'mares', category: 'side', name: 'Choque na Lagoa', giver: 'lia', requires: ['q_s24'],
    text: 'Lia não consegue mergulhar com tantas Medusas Elétricas na Lagoa Turquesa. Traga o gel delas: ela faz luvas isolantes.',
    objectives: [{ type: 'kill', enemy: 'medusa_eletrica', count: 6, label: 'Derrote 6 Medusas Elétricas' }, { type: 'collect', item: 'gel_eletrico', count: 5, label: 'Traga 5 Géis Elétricos' }], reward: R(70000, 4200) },
  q_m_sereias: { island: 'mares', category: 'side', name: 'O Canto do Manguezal', giver: 'maru', requires: ['q_s24'],
    text: 'Três pescadores entraram no manguezal seguindo um canto. Maru quer que o canto pare.',
    objectives: [{ type: 'kill', enemy: 'sereia_abissal', count: 8, label: 'Derrote 8 Sereias Abissais' }], reward: R(76000, 4400) },
  q_m_recife: { island: 'mares', category: 'side', name: 'O Recife se Levanta', giver: 'tobias', requires: ['q_s25'],
    text: 'O recife inteiro está andando. Tobias acha que os Golems de Coral fogem de algo vindo do fundo.',
    objectives: [{ type: 'kill', enemy: 'golem_coral', count: 6, label: 'Derrote 6 Golems de Coral' }, { type: 'collect', item: 'coral_vivo', count: 4, label: 'Traga 4 Corais Vivos' }], reward: R(84000, 4800) },
  q_m_arpoadores: { island: 'mares', category: 'side', name: 'Os Baleeiros', giver: 'dante', requires: ['q_s26'],
    text: 'Os Arpoadores Fantasma ainda caçam o Leviatã — e atiram em qualquer coisa que se mexa no Cemitério de Navios.',
    objectives: [{ type: 'kill', enemy: 'arpoador_fantasma', count: 8, label: 'Derrote 8 Arpoadores Fantasma' }], reward: R(92000, 5200) },
  q_m_tesouro: { island: 'mares', category: 'explore', name: 'O Mapa em Pedaços', giver: 'dante', requires: ['q_s24'],
    text: 'Dante juntou três pedaços de mapa. Falta um — e falta coragem para ir até onde ele aponta.',
    objectives: [{ type: 'collect', item: 'mapa_rasgado', count: 1, label: 'Encontre o último Mapa Rasgado (piratas)' }, { type: 'explore', locations: ['mar_tesouro'], label: 'Encontre a Ilhota do Tesouro' }], reward: R(70000, 6000, [['perola_negra', 1]]) },
  q_m_segredos: { island: 'mares', category: 'explore', name: 'Sinos e Gaivotas', giver: 'tobias', requires: ['q_s25'],
    text: 'Tobias jura que ouve um sino tocar debaixo d\'água nas noites calmas. E as gaivotas fazem ninho num lugar onde nenhum barco chega.',
    objectives: [{ type: 'explore', locations: ['mar_sino', 'mar_ninho'], label: 'Encontre o Sino Submerso e o Ninho das Gaivotas' }], reward: R(66000, 4000) },
  q_m_tartaruga: { island: 'mares', category: 'side', name: 'Casco de Coral', giver: 'lia', requires: ['q_m_medusas'],
    text: 'Uma tartaruga gigante segue Lia desde filhote. Ela aceita carregar alguém — se o casco dela for reforçado com coral e pérola.',
    objectives: [{ type: 'collect', item: 'coral_vivo', count: 6, label: 'Traga 6 Corais Vivos' }, { type: 'collect', item: 'perola_negra', count: 1, label: 'Traga 1 Pérola Negra' }], reward: R(80000, 3000, [['montaria_tartaruga', 1]]) },
  q_m_cozinha: { island: 'mares', category: 'prof', name: 'O Ensopado de Porto Coralino', giver: 'nerissa', requires: ['q_m_caranguejos'],
    text: 'A taverna do porto fechou: o cozinheiro foi embora. Prove que o Ensopado Coralino ainda existe.',
    objectives: [{ type: 'craft', recipe: 'r_ensopado_coral', count: 1, label: 'Produza um Ensopado Coralino' }], reward: R(56000, 3800) },
  q_m_madeira: { island: 'mares', category: 'prof', name: 'Remendos para o Cais', giver: 'nerissa', requires: ['q_s24'],
    text: 'Madeira de Naufrágio é a única que não apodrece no cais. Há muita no Cemitério de Navios.',
    objectives: [{ type: 'collect', item: 'madeira_naufragio', count: 6, label: 'Traga 6 Madeiras de Naufrágio' }], reward: R(60000, 4200) },
};

export const MARES_CHAPTERS = [
  { n: 8, name: 'As Marés Partidas', desc: 'Piratas afogados, o Farol da Tormenta, o Kraken Rei e o Leviatã que vive num casco.' },
];
export const MARES_SCENES = {
  mares: { lines: ['Uma ilha partida ao meio por uma tempestade antiga.', 'As Marés Partidas.'], pan: true },
  tormenta: { lines: ['O Farol gira sozinho.', '"Ninguém passa da minha luz." — Capitão Tormenta'] },
  kraken: { lines: ['A água da Fossa ferve.', 'Quatro tentáculos sobem ao mesmo tempo.'] },
  leviata: { lines: ['O casco do navio-baleia para de respirar.', 'No fundo, uma carta marítima aponta para o leste: Sahrim.', 'Fim do Capítulo VIII.'], pan: true },
};

export const MARES_EVENTS = {
  mares: [
    { type: 'invasao', name: 'Abordagem em Porto Coralino', desc: 'Piratas Afogados sobem pelo cais!', x: 10, z: 196, r: 30, dur: 300, enemies: [['pirata_afogado', 6, 55]], goal: 6, reward: { xp: 46000, gold: 5200, items: [['pocao_vida_m', 2]] } },
    { type: 'raro', name: 'Caranguejo Ancião', desc: 'Um Caranguejo-Rochedo do tamanho de uma casa saiu do recife.', x: 160, z: 160, r: 10, dur: 360, enemies: [['caranguejo_rochedo', 1, 59, true]], goal: 1, reward: { xp: 50000, gold: 5600, items: [['perola_negra', 1]] } },
    { type: 'tesouro', name: 'Baú à Deriva', desc: 'Um baú de pirata encalhou na Lagoa Turquesa.', x: -30, z: 80, r: 6, dur: 360, reward: { xp: 20000, gold: 4800, items: [['pocao_vida_m', 2], ['dobrao_amaldicoado', 4]] } },
    { type: 'florada', name: 'Maré de Algas Douradas', desc: 'A maré baixa revelou Algas Douradas no Recife.', x: 140, z: 140, r: 22, dur: 300, nodes: 6, reward: { xp: 14000, gold: 0, items: [] } },
  ],
};

export const MARES_NODES = {
  alga_dourada_n: { name: 'Alga Dourada', prof: 'herbalismo', lvl: 29, item: 'alga_dourada', xp: 180, color: 0xe8c84a, kind: 'herb' },
  naufragio_n: { name: 'Destroço de Navio', prof: 'lenhador', lvl: 29, item: 'madeira_naufragio', xp: 190, color: 0x6a5038, kind: 'tree' },
  coral_n: { name: 'Coral Vivo', prof: 'mineracao', lvl: 30, item: 'coral_vivo', xp: 210, color: 0xff7a8a, kind: 'crystal' },
};

export const MARES_RECIPES = {
  r_ensopado_coral: { prof: 'culinaria', lvl: 29, xp: 220, in: [['alga_dourada', 2], ['carapaca_rochedo', 1]], out: ['ensopado_coral', 2] },
  r_pocao_vida_m: { prof: 'alquimia', lvl: 29, xp: 260, in: [['alga_dourada', 2], ['escama_sereia', 1]], out: ['pocao_vida_m', 2] },
  r_pocao_energia_m: { prof: 'alquimia', lvl: 29, xp: 220, in: [['gel_eletrico', 3]], out: ['pocao_energia_m', 2] },
  r_couraca_rochedo: { prof: 'ferraria', lvl: 29, xp: 380, in: [['carapaca_rochedo', 6], ['coral_vivo', 2]], out: ['couraca_rochedo', 1] },
  r_casaco_corsario: { prof: 'ferraria', lvl: 29, xp: 360, in: [['dobrao_amaldicoado', 6], ['escama_sereia', 3]], out: ['casaco_corsario', 1] },
  r_manto_sereia: { prof: 'carpintaria', lvl: 29, xp: 360, in: [['escama_sereia', 6], ['madeira_naufragio', 2]], out: ['manto_sereia', 1] },
};

export const MARES_CHESTS = {
  mch_porto: { island: 'mares', x: -22, z: 214, loot: [['ensopado_coral', 3], ['pocao_vida_m', 1]], gold: 2200 },
  mch_recife: { island: 'mares', x: 176, z: 170, loot: [['coral_vivo', 3], ['pocao_energia_m', 2]], gold: 2400 },
  mch_manguezal: { island: 'mares', x: -178, z: 134, rich: true, loot: [['escama_sereia', 4], ['manto_sereia', 1]], gold: 3200 },
  mch_enseada: { island: 'mares', x: 214, z: -34, rich: true, loot: [['dobrao_amaldicoado', 6], ['bandana_corsario', 1]], gold: 3400 },
  mch_cemiterio: { island: 'mares', x: -196, z: -78, rich: true, loot: [['madeira_naufragio', 4], ['anel_perola', 1]], gold: 3600 },
  mch_farol: { island: 'mares', x: 74, z: -206, rich: true, loot: [['essencia_mare', 1], ['reliquia_farol', 1]], gold: 4200 },
  mch_selva: { island: 'mares', x: 92, z: 62, loot: [['alga_dourada', 3], ['pocao_vida_m', 2]], gold: 2400 },
  mch_tesouro: { island: 'mares', x: 236, z: 100, rich: true, loot: [['perola_negra', 2], ['dobrao_amaldicoado', 10], ['pocao_vida_m', 3]], gold: 7000 },
  mch_sino: { island: 'mares', x: -60, z: 154, rich: true, loot: [['essencia_mare', 1], ['amuleto_mares', 1]], gold: 3800 },
};

export const MARES_LORE = {
  l_mar_1: { island: 'mares', x: 14, z: 226, kind: 'inscricao', title: 'Marca da Maré', text: 'Riscos na pedra do cais, um por ano. O último está quase na altura do joelho.' },
  l_mar_2: { island: 'mares', x: -150, z: 98, kind: 'diario', title: 'Bilhete do Pescador', text: '“Ela cantava o meu nome. Eu nunca disse o meu nome a ninguém aqui.”' },
  l_mar_3: { island: 'mares', x: 200, z: -6, kind: 'mapa', title: 'Rol da Tripulação', text: 'Trinta e dois nomes. Todos riscados com a mesma tinta, no mesmo dia.' },
  l_mar_4: { island: 'mares', x: -160, z: -76, kind: 'estatua', title: 'Figura de Proa', text: 'Uma figura de proa em forma de baleia — com dentes demais para ser uma baleia.' },
  l_mar_5: { island: 'mares', x: 84, z: -176, kind: 'inscricao', title: 'Porta do Farol', text: '“Enquanto a luz girar, nenhum navio volta para casa.”' },
  l_mar_6: { island: 'mares', x: -32, z: 46, kind: 'fragmento', relic: 'concha_cantante', title: 'Concha Cantante', text: 'Encostada no ouvido, não se ouve o mar: ouve-se alguém respirando.' },
  l_mar_7: { island: 'mares', x: 24, z: -84, kind: 'inscricao', title: 'Beira da Fossa', text: 'Runas de Eryndor gravadas na rocha da fenda. A mesma frase de Calther: “dois guardiões”.' },
  l_mar_8: { island: 'mares', x: -100, z: -160, kind: 'reliquia', relic: 'perola_eryndor', title: 'Pérola de Eryndor', text: 'Uma pérola com o símbolo de Eryndor por dentro. Ninguém sabe como ele entrou.' },
};

export const MARES_FISH = [['peixe_comum', 1, 0.2], ['peixe_lunar', 26, 0.5], ['peixe_coral', 32, 0.3]];
export const MARES_FISH_ITEMS = {
  peixe_coral: { name: 'Peixe-Coral', type: 'material', rarity: 'raro', price: 180, color: 0xff8a5a, stack: 99, desc: 'Listras de todas as cores do recife.' },
};
