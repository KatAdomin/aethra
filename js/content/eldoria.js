// content/eldoria.js — Continente de Eldoria (níveis 40–50) e a campanha "O Despertar dos Antigos" (Atualização 4.0).
// Dados puros: importados pelo cliente e pelo servidor (inimigos compartilhados, missões, lojas).

export const ELDORIA_INFO = {
  name: 'Continente de Eldoria', seed: 5050, active: true, level: '40-50', minLevel: 40, requiresVisit: 'almas',
  desc: 'Um continente inteiro: campos dourados, florestas de árvores gigantes, montanhas nevadas, castelos, ruínas e o Trono da Coroa Antiga.',
  size: 760, gridN: 168, // bem maior que as ilhas (440)
  bounds: { cx: 0, cz: 20, r: 350 }, respawn: { x: 0, z: 214 }, port: { x: 4, z: 318 }, start: { x: 4, z: 300, f: Math.PI },
  mapReward: { xp: 30000, items: [['amuleto_horizonte', 1], ['pocao_vida_x', 5]] },
  weather: { sol: 0.55, chuva: 0.2, neblina: 0.15, tempestade: 0.1 },
};

// Áreas (14) + segredos. "landmark" = visível de longe (torres, castelo, picos).
export const ELDORIA_LOCATIONS = {
  eld_porto: { island: 'eldoria', name: 'Porto de Eldoria', x: 4, z: 300, r: 30 },
  eld_valedouro: { island: 'eldoria', name: 'Vila de Valedouro', x: 0, z: 206, r: 40 },
  eld_campos: { island: 'eldoria', name: 'Campos Dourados', x: 130, z: 170, r: 56 },
  eld_floresta: { island: 'eldoria', name: 'Floresta dos Gigantes', x: -170, z: -40, r: 70 },
  eld_lago: { island: 'eldoria', name: 'Lago Sereno', x: -150, z: 170, r: 46 },
  eld_montanhas: { island: 'eldoria', name: 'Montanhas de Gelo', x: 40, z: -250, r: 80 },
  eld_fortaleza: { island: 'eldoria', name: 'Fortaleza de Arvend', x: 0, z: 70, r: 34 },
  eld_calther: { island: 'eldoria', name: 'Ruínas de Calther', x: 180, z: -100, r: 42 },
  eld_estrada: { island: 'eldoria', name: 'Estrada dos Mercadores', x: 60, z: 120, r: 22 },
  eld_mina: { island: 'eldoria', name: 'Mina dos Anões', x: -70, z: -170, r: 28 },
  eld_vale: { island: 'eldoria', name: 'Vale das Flores', x: 200, z: 40, r: 44 },
  eld_bosque: { island: 'eldoria', name: 'Bosque das Fadas', x: -250, z: 70, r: 34 },
  eld_torre: { island: 'eldoria', name: 'Torre do Horizonte', x: 280, z: -30, r: 20 },
  eld_trono: { island: 'eldoria', name: 'Trono da Coroa Antiga', x: -210, z: -240, r: 30 },
  // segredos (não marcados no mapa)
  eld_cachoeira: { island: 'eldoria', name: 'Cachoeira Escondida', x: -110, z: 110, r: 9, secret: true },
  eld_acampamento: { island: 'eldoria', name: 'Acampamento Abandonado', x: 250, z: 150, r: 10, secret: true },
  eld_pico: { island: 'eldoria', name: 'Pico do Primeiro Rei', x: 20, z: -320, r: 10, secret: true },
  eld_ponte: { island: 'eldoria', name: 'Ponte dos Antigos', x: -60, z: 140, r: 9, secret: true },
};

// Caminhos (estradas de terra) — usados para cor do terreno e NPCs que viajam (Tavin)
export const ELDORIA_ROADS = [
  [[4, 300], [2, 250], [0, 206], [0, 150], [0, 100], [0, 70]],              // porto → Valedouro → Fortaleza
  [[0, 206], [40, 170], [60, 120], [110, 80], [170, 40], [200, 40]],        // Estrada dos Mercadores → Vale das Flores
  [[0, 70], [60, 20], [120, -50], [180, -100]],                              // Fortaleza → Calther
  [[0, 70], [-60, 20], [-120, -20], [-170, -40]],                            // Fortaleza → Floresta
  [[-120, -20], [-90, -110], [-70, -170]],                                   // Floresta → Mina
  [[-70, -170], [-140, -210], [-210, -240]],                                 // Mina → Trono
  [[0, 206], [-70, 190], [-150, 170], [-200, 120], [-250, 70]],              // Valedouro → Lago → Bosque
  [[180, -100], [240, -60], [280, -30]],                                     // Calther → Torre
  [[0, 70], [20, -60], [40, -170]],                                          // Fortaleza → Montanhas
];

export const ELDORIA_SPAWNS = {
  eldoria: [
    { type: 'lobo_prata', x: 110, z: 190, n: 4, lvl: [40, 41], r: 16 },
    { type: 'lobo_prata', x: 160, z: 140, n: 3, lvl: [41, 42], r: 14 },
    { type: 'arqueiro_eldoria', x: 70, z: 110, n: 3, lvl: [41, 42], r: 12 },
    { type: 'arqueiro_eldoria', x: 130, z: 60, n: 2, lvl: [42, 43], r: 10 },
    { type: 'fada_corrompida', x: -240, z: 80, n: 4, lvl: [42, 43], r: 14 },
    { type: 'fada_corrompida', x: -200, z: 120, n: 3, lvl: [42, 44], r: 12 },
    { type: 'guardiao_bosque', x: -170, z: -30, n: 3, lvl: [43, 44], r: 18 },
    { type: 'guardiao_bosque', x: -200, z: -80, n: 3, lvl: [44, 45], r: 16 },
    { type: 'urso_montanha', x: -30, z: -200, n: 3, lvl: [44, 45], r: 16 },
    { type: 'urso_montanha', x: 60, z: -220, n: 3, lvl: [45, 46], r: 18 },
    { type: 'gargula', x: 170, z: -100, n: 4, lvl: [45, 46], r: 16 },
    { type: 'gargula', x: 270, z: -40, n: 3, lvl: [46, 47], r: 12 },
    { type: 'cavaleiro_coroa', x: 200, z: -130, n: 3, lvl: [46, 47], r: 12 },
    { type: 'cavaleiro_coroa', x: -200, z: -220, n: 4, lvl: [47, 48], r: 16 },
    { type: 'dragao_jovem', x: 40, z: -280, n: 2, lvl: [47, 48], r: 18 },
    { type: 'dragao_jovem', x: -150, z: -250, n: 2, lvl: [48, 49], r: 16 },
    { type: 'lobo_prata', x: 210, z: 30, n: 3, lvl: [43, 44], r: 14 },
    { type: 'urso_montanha', x: -100, z: -150, n: 2, lvl: [45, 46], r: 12 },
    { type: 'rei_raizes', x: -180, z: -60, n: 1, lvl: [47, 47], r: 1 },
    { type: 'sentinela_coroa', x: 180, z: -112, n: 1, lvl: [49, 49], r: 1 },
  ],
};

// Criaturas (8) e chefes regionais (2)
export const ELDORIA_ENEMIES = {
  lobo_prata: { name: 'Lobo de Prata', model: 'silver_wolf', hp: 2600, dmg: 78, speed: 7.6, xp: 1500, gold: [80, 120], aggro: 18, attackRange: 2.6, radius: 0.9, height: 1.2, poise: 0, move: 'melee', lvlRef: 40,
    res: { gelo: 0.7, fogo: 1.2 }, element: 'gelo', desc: 'Caçam em matilha pelos Campos Dourados. Uivam antes de avançar.',
    attacks: [{ type: 'melee', range: 2.8, arc: 1.6, windup: 0.5, mult: 1, cd: 1.4 }, { type: 'lunge', range: 9, windup: 0.6, mult: 1.2, cd: 4 }],
    drops: [{ id: 'pelagem_prata', ch: 0.7 }, { id: 'presa_prata', ch: 0.2 }] },
  urso_montanha: { name: 'Urso das Montanhas', model: 'mountain_bear', hp: 4800, dmg: 96, speed: 5.0, xp: 2100, gold: [100, 150], aggro: 14, attackRange: 3.2, radius: 1.5, height: 2.4, poise: 3, move: 'melee', lvlRef: 44, scale: 1.1,
    res: { gelo: 0.6, fisico: 0.9, fogo: 1.3 }, element: 'gelo', desc: 'Enormes e territoriais. O golpe de patas dianteiras derruba quem estiver perto.',
    attacks: [{ type: 'melee', range: 3.4, arc: 2.0, windup: 0.7, mult: 1.1, cd: 1.8 }, { type: 'aoe', at: 'self', radius: 4.6, windup: 1.2, mult: 1.5, color: 0xe8f4ff, cd: 6 }],
    drops: [{ id: 'couro_urso', ch: 0.7 }, { id: 'garra_urso', ch: 0.25 }] },
  arqueiro_eldoria: { name: 'Arqueiro de Eldoria', model: 'eldoria_archer', hp: 2200, dmg: 72, speed: 4.2, xp: 1550, gold: [85, 125], aggro: 28, attackRange: 22, radius: 0.7, height: 2.0, poise: 0, move: 'kite', keepDist: 14, lvlRef: 41,
    res: { fisico: 1.0, natureza: 1.1 }, element: 'fisico', desc: 'Desertores que viraram salteadores na Estrada dos Mercadores. Disparam rajadas de três flechas.',
    attacks: [{ type: 'proj', range: [4, 24], windup: 0.6, speed: 26, mult: 0.7, count: 3, spread: 0.12, color: 0xf0e0c0, cd: 2.2 }, { type: 'proj', range: [6, 24], windup: 1.2, speed: 30, mult: 1.6, color: 0xffd36b, cd: 7, interrupt: true }],
    drops: [{ id: 'flecha_eldoria', ch: 0.6 }, { id: 'insignia_desertor', ch: 0.18 }] },
  guardiao_bosque: { name: 'Guardião da Floresta', model: 'forest_guardian', hp: 5200, dmg: 92, speed: 3.0, xp: 2200, gold: [110, 160], aggro: 15, attackRange: 3.6, radius: 1.4, height: 3.6, poise: 3, move: 'melee', lvlRef: 43, scale: 0.9,
    res: { natureza: 0.5, fogo: 1.6, gelo: 0.9 }, element: 'natureza', desc: 'Árvores que andam. Raízes brotam do chão onde elas pisam com força.',
    attacks: [{ type: 'melee', range: 3.8, arc: 2.2, windup: 0.8, mult: 1.1, cd: 2.0 }, { type: 'aoe', at: 'target', radius: 3.6, windup: 1.3, mult: 1.4, color: 0x7dff6a, cd: 5 }],
    drops: [{ id: 'casca_gigante', ch: 0.7 }, { id: 'seiva_viva', ch: 0.22 }] },
  gargula: { name: 'Gárgula Antiga', model: 'gargoyle', hp: 3600, dmg: 84, speed: 6.2, xp: 1900, gold: [95, 140], aggro: 20, attackRange: 2.8, radius: 1.0, height: 2.2, poise: 2, move: 'melee', lvlRef: 45, hover: 0.6,
    res: { fisico: 0.7, arcano: 1.3, natureza: 1.2 }, element: 'terra', desc: 'Estátuas de Calther que despertam quando alguém se aproxima. Mergulham do alto.',
    attacks: [{ type: 'leap', range: 10, windup: 0.6, mult: 1.3, radius: 2.8, cd: 4 }, { type: 'melee', range: 3.0, arc: 1.8, windup: 0.6, mult: 1, cd: 1.6 }],
    drops: [{ id: 'po_gargula', ch: 0.7 }, { id: 'pedra_runica_calther', ch: 0.2 }] },
  fada_corrompida: { name: 'Fada Corrompida', model: 'corrupt_fairy', hp: 1800, dmg: 70, speed: 6.6, xp: 1450, gold: [75, 115], aggro: 22, attackRange: 14, radius: 0.5, height: 1.0, poise: 0, move: 'kite', keepDist: 10, lvlRef: 42, hover: 1.6,
    res: { arcano: 0.6, natureza: 0.8, fogo: 1.3 }, element: 'arcano', desc: 'Fadas do Bosque tocadas pela mesma sombra que desperta sob Eldoria. Deixam um rastro roxo.',
    attacks: [{ type: 'proj', range: [2, 16], windup: 0.4, speed: 20, mult: 0.6, count: 2, spread: 0.25, color: 0xc78bff, cd: 1.8 }, { type: 'blink', range: [0, 6], dist: 9, windup: 0.25, cd: 6 }],
    drops: [{ id: 'po_fada', ch: 0.75 }, { id: 'asa_fada', ch: 0.16 }] },
  cavaleiro_coroa: { name: 'Cavaleiro da Coroa', model: 'crown_knight', hp: 5600, dmg: 100, speed: 4.4, xp: 2400, gold: [120, 180], aggro: 18, attackRange: 3.4, radius: 0.9, height: 2.3, poise: 3, move: 'melee', lvlRef: 46,
    res: { fisico: 0.7, luz: 0.8, arcano: 1.2 }, element: 'luz', desc: 'A antiga guarda do Trono, presa a um juramento que já não lembra. Bloqueia de frente: ataque pelos lados.',
    attacks: [{ type: 'melee', range: 3.6, arc: 1.8, windup: 0.7, mult: 1.1, cd: 1.6 }, { type: 'lunge', range: 10, windup: 0.8, mult: 1.4, cd: 5 }, { type: 'aoe', at: 'front', dist: 2.6, radius: 3.0, windup: 1.1, mult: 1.6, color: 0xffe08a, cd: 7 }],
    drops: [{ id: 'aco_coroa', ch: 0.6 }, { id: 'selo_coroa', ch: 0.12 }] },
  dragao_jovem: { name: 'Dragão Jovem', model: 'young_dragon', hp: 7800, dmg: 110, speed: 5.4, xp: 3200, gold: [160, 240], aggro: 22, attackRange: 12, radius: 1.8, height: 2.8, poise: 3, move: 'melee', lvlRef: 47, scale: 0.55,
    res: { fogo: 0.4, gelo: 1.4, fisico: 0.9 }, element: 'fogo', desc: 'Filhotes que fizeram ninho nos picos. Pequenos para um dragão — enormes para qualquer outra coisa.',
    attacks: [{ type: 'cone', range: 9, arc: 1.0, windup: 0.9, mult: 1.2, color: 0xff7a2a, cd: 4 }, { type: 'melee', range: 3.8, arc: 2.0, windup: 0.7, mult: 1.1, cd: 1.8 }, { type: 'meteors', count: 4, radius: 2.6, spread: 7, windup: 1.4, mult: 1.0, color: 0xff7a2a, cd: 9 }],
    drops: [{ id: 'escama_dragao_jovem', ch: 0.65 }, { id: 'coracao_dragao_jovem', ch: 0.06 }] },
  // ---------------- CHEFES REGIONAIS ----------------
  rei_raizes: { name: 'Rei das Raízes', model: 'root_king', boss: true, regionalBoss: true, hp: 52000, dmg: 108, speed: 2.4, xp: 18000, gold: [2600, 3400], aggro: 26, attackRange: 6, radius: 2.6, height: 7.5, poise: 3, move: 'melee', lvlRef: 47, scale: 1.0, respawn: 480,
    res: { natureza: 0.4, fogo: 1.5, gelo: 0.9 }, element: 'natureza', arena: { x: -180, z: -64, r: 24 },
    desc: 'A árvore mais antiga da Floresta dos Gigantes. Algo sob Eldoria envenenou suas raízes.',
    attacks: [{ type: 'melee', range: 6.5, arc: 2.6, windup: 1.0, mult: 1.2, cd: 2.4 },
      { type: 'aoe', at: 'target', radius: 4.2, windup: 1.4, mult: 1.4, color: 0x7dff6a, cd: 5 },
      { type: 'meteors', count: 6, radius: 2.8, spread: 10, windup: 1.6, mult: 1.1, color: 0x6a4a2a, cd: 8 }],
    phases: [{ at: 0.66, msg: 'O Rei das Raízes chama seus guardiões!', add: [{ type: 'summon', enemy: 'guardiao_bosque', count: 2, cd: 24 }] },
      { at: 0.33, msg: 'As raízes envenenadas explodem do chão — afaste-se do Rei!', speed: 1.2, cdMult: 0.75, add: [{ type: 'aoe', at: 'self', radius: 11, windup: 2.0, mult: 1.7, color: 0xb07bff, cd: 11, interrupt: true }] }],
    drops: [{ id: 'coracao_raiz', ch: 1 }, { id: 'casca_gigante', ch: 1 }, { id: 'cajado_raiz_real', ch: 0.14 }, { id: 'pocao_vida_x', ch: 1 }] },
  sentinela_coroa: { name: 'Sentinela da Coroa', model: 'crown_sentinel', boss: true, regionalBoss: true, hp: 64000, dmg: 116, speed: 3.2, xp: 22000, gold: [3000, 4000], aggro: 26, attackRange: 6, radius: 2.0, height: 6.4, poise: 3, move: 'melee', lvlRef: 49, scale: 1.0, respawn: 480,
    res: { fisico: 0.7, luz: 0.6, arcano: 1.2 }, element: 'luz', arena: { x: 180, z: -118, r: 24 },
    desc: 'Guardiã das Ruínas de Calther, forjada pelos mesmos mestres que criaram as Sentinelas de Eryndor.',
    attacks: [{ type: 'melee', range: 6, arc: 2.4, windup: 0.9, mult: 1.2, cd: 2.2 },
      { type: 'lunge', range: 14, windup: 0.8, mult: 1.4, cd: 6 },
      { type: 'proj', range: [6, 30], windup: 0.9, speed: 26, mult: 0.8, count: 5, spread: 0.2, color: 0xffe08a, cd: 5 }],
    phases: [{ at: 0.66, msg: 'A Sentinela ativa as gárgulas de Calther!', add: [{ type: 'summon', enemy: 'gargula', count: 2, cd: 22 }] },
      { at: 0.33, msg: 'A Sentinela libera a energia da Coroa: anéis de luz!', cdMult: 0.7, add: [{ type: 'aoe', at: 'self', radius: 10, windup: 1.8, mult: 1.6, color: 0xfff0a0, cd: 10, interrupt: true }, { type: 'meteors', count: 7, radius: 3, spread: 12, windup: 1.5, mult: 1.1, color: 0xffe08a, cd: 8 }] }],
    drops: [{ id: 'nucleo_sentinela_coroa', ch: 1 }, { id: 'selo_coroa', ch: 1 }, { id: 'lamina_calther', ch: 0.14 }, { id: 'pocao_vida_x', ch: 1 }] },
};

// Itens de Eldoria (materiais, consumíveis, equipamentos 40–50). Sem itens pagos.
export const ELDORIA_ITEMS = {
  pocao_vida_x: { name: 'Poção de Vida Real', type: 'consumable', heal: 900, rarity: 'epico', price: 260, color: 0xff2a6a, stack: 20, desc: 'Restaura 900 de vida.' },
  pocao_energia_x: { name: 'Poção de Energia Real', type: 'consumable', energy: 240, rarity: 'raro', price: 120, color: 0x3ab8ff, stack: 20, desc: 'Restaura 240 de energia.' },
  pao_valedouro: { name: 'Pão de Valedouro', type: 'consumable', rarity: 'incomum', price: 90, color: 0xe8b860, stack: 20, buff: { id: 'pao', name: 'Pão de Valedouro', dur: 600, maxHp: 0.08, hpRegen: 6 }, desc: '+8% de vida máxima e +6 vida/s por 10 min.' },
  pelagem_prata: { name: 'Pelagem de Prata', type: 'material', rarity: 'incomum', price: 60, color: 0xd8e0e8, stack: 99, desc: 'Macia e fria ao toque.' },
  presa_prata: { name: 'Presa de Prata', type: 'material', rarity: 'raro', price: 140, color: 0xf0f4ff, stack: 99, desc: 'Brilha à luz da lua.' },
  couro_urso: { name: 'Couro de Urso', type: 'material', rarity: 'incomum', price: 70, color: 0x6a4a2a, stack: 99, desc: 'Espesso o bastante para parar uma flecha.' },
  garra_urso: { name: 'Garra de Urso', type: 'material', rarity: 'raro', price: 150, color: 0xe8e0d0, stack: 99, desc: 'Do tamanho de uma adaga.' },
  flecha_eldoria: { name: 'Flecha de Eldoria', type: 'material', rarity: 'comum', price: 30, color: 0xc8a878, stack: 99, desc: 'Penas de falcão das montanhas.' },
  insignia_desertor: { name: 'Insígnia de Desertor', type: 'material', rarity: 'raro', price: 120, color: 0x8a6a3a, stack: 99, desc: 'A Capitã Elara quer saber quem as usa.' },
  casca_gigante: { name: 'Casca de Árvore Gigante', type: 'material', rarity: 'incomum', price: 70, color: 0x6a5038, stack: 99, desc: 'Dura como pedra.' },
  seiva_viva: { name: 'Seiva Viva', type: 'material', rarity: 'raro', price: 160, color: 0x9bff7a, stack: 99, desc: 'Ainda pulsa.' },
  po_gargula: { name: 'Pó de Gárgula', type: 'material', rarity: 'incomum', price: 65, color: 0x9a9a92, stack: 99, desc: 'O que sobra de uma gárgula.' },
  pedra_runica_calther: { name: 'Pedra Rúnica de Calther', type: 'material', rarity: 'raro', price: 170, color: 0x7fd8ff, stack: 99, desc: 'Runas parecidas com as de Eryndor.' },
  po_fada: { name: 'Pó de Fada', type: 'material', rarity: 'incomum', price: 60, color: 0xe0b0ff, stack: 99, desc: 'Ainda brilha um pouco.' },
  asa_fada: { name: 'Asa de Fada Corrompida', type: 'material', rarity: 'raro', price: 150, color: 0xb07bff, stack: 99, desc: 'Manchada de sombra.' },
  aco_coroa: { name: 'Aço da Coroa', type: 'material', rarity: 'raro', price: 180, color: 0xd8d0b8, stack: 99, desc: 'Forjado antes da queda do Trono.' },
  selo_coroa: { name: 'Selo da Coroa', type: 'material', rarity: 'epico', price: 420, color: 0xffd36b, stack: 99, desc: 'Abre portas que ninguém abre há séculos.' },
  escama_dragao_jovem: { name: 'Escama de Dragão Jovem', type: 'material', rarity: 'raro', price: 200, color: 0xff7a2a, stack: 99, desc: 'Ainda quente.' },
  coracao_dragao_jovem: { name: 'Coração de Dragão Jovem', type: 'material', rarity: 'lendario', price: 1600, color: 0xff4a1a, stack: 99, desc: 'Arde sem consumir nada.' },
  coracao_raiz: { name: 'Coração da Raiz', type: 'material', rarity: 'epico', price: 900, color: 0x7dff6a, stack: 99, desc: 'Retirado do Rei das Raízes.' },
  nucleo_sentinela_coroa: { name: 'Núcleo da Sentinela da Coroa', type: 'material', rarity: 'epico', price: 1000, color: 0xfff0a0, stack: 99, desc: 'A luz que movia a Sentinela da Coroa.' },
  minerio_anao: { name: 'Minério Anão', type: 'material', rarity: 'raro', price: 140, color: 0x8ab0c8, stack: 99, desc: 'Só existe nas galerias da Mina dos Anões.' },
  madeira_gigante: { name: 'Madeira Gigante', type: 'material', rarity: 'raro', price: 120, color: 0x8a6a48, stack: 99, desc: 'Uma tábua basta para uma porta.' },
  flor_dourada: { name: 'Flor Dourada', type: 'material', rarity: 'raro', price: 110, color: 0xffd36b, stack: 99, desc: 'Cresce só nos Campos Dourados.' },
  gelo_eterno: { name: 'Gelo Eterno', type: 'material', rarity: 'epico', price: 380, color: 0xbff0ff, stack: 99, desc: 'Não derrete nem no fogo.' },
  // missão
  carta_veyra: { name: 'Carta de Veyra', type: 'quest', rarity: 'epico', price: 0, color: 0xb07bff, desc: 'Uma carta sem remetente, com o símbolo de Eryndor.' },
  diario_calther: { name: 'Diário de Calther', type: 'quest', rarity: 'raro', price: 0, color: 0xc8b890, desc: 'Escrito pelo último arquivista de Calther.' },
  mapa_trono: { name: 'Mapa do Trono', type: 'quest', rarity: 'raro', price: 0, color: 0xe8d8a8, desc: 'Mostra uma passagem sob as montanhas.' },
  // equipamentos 40–50 (cada peça favorece um estilo; nenhuma é melhor em tudo)
  elmo_arvend: { name: 'Elmo de Arvend', type: 'helmet', model: 'greathelm', def: 34, rarity: 'raro', lvl: 40, price: 7200, color: 0xc8ccd8, stats: { vit: 5, for: 3 }, desc: 'Elmo da guarda da Fortaleza.' },
  capuz_selene: { name: 'Capuz da Pesquisadora', type: 'helmet', model: 'hood', def: 22, rarity: 'raro', lvl: 41, price: 7000, color: 0x5a4a8a, stats: { int: 5, esp: 3 }, desc: 'Selene costurou bolsos para pergaminhos.' },
  couraca_arvend: { name: 'Couraça de Arvend', type: 'armor', model: 'plate', weight: 'pesada', def: 62, rarity: 'raro', lvl: 42, price: 9800, color: 0xc8ccd8, stats: { vit: 6, for: 4 }, desc: 'Pesada e confiável.' },
  gibao_prata: { name: 'Gibão de Pelagem de Prata', type: 'armor', model: 'tunic', weight: 'media', def: 44, rarity: 'raro', lvl: 43, price: 9400, color: 0xd8e0e8, stats: { agi: 6, pre: 4 }, desc: 'Leve, quente e silencioso.' },
  manto_fadas: { name: 'Manto do Bosque', type: 'armor', model: 'robe', weight: 'leve', def: 36, rarity: 'raro', lvl: 44, price: 9600, color: 0x8ad8a0, stats: { int: 6, esp: 5 }, desc: 'Tecido pelas fadas antes da corrupção.' },
  anel_horizonte: { name: 'Anel do Horizonte', type: 'ring', rarity: 'epico', lvl: 46, price: 12000, color: 0xffe08a, stats: { pre: 5, agi: 3 }, desc: 'Visto da Torre, o mundo parece pequeno.' },
  amuleto_horizonte: { name: 'Amuleto do Horizonte', type: 'amulet', rarity: 'epico', lvl: 45, price: 12000, color: 0x9fe8ff, stats: { esp: 4, vit: 4 }, desc: 'Recompensa de quem explora Eldoria inteira.' },
  reliquia_coroa: { name: 'Relíquia da Coroa Antiga', type: 'relic', rarity: 'epico', lvl: 48, price: 16000, color: 0xffd36b, stats: { for: 3, int: 3, vit: 3 }, desc: 'Um pedaço da coroa partida.' },
  cajado_raiz_real: { name: 'Cajado da Raiz Real', type: 'weapon', wtype: 'staff', model: 'naturestaff', dmg: 140, element: 'natureza', rarity: 'epico', lvl: 47, price: 22000, color: 0x7dff6a, stats: { int: 6, esp: 4 }, kit: 'raizes', desc: 'Cortado do Rei das Raízes. Luta como o Cajado das Raízes, com o poder do continente.' },
  lamina_calther: { name: 'Lâmina de Calther', type: 'weapon', wtype: 'sword', style: 'leve', model: 'rapier', dmg: 150, spd: 1.15, reach: 1.0, element: 'luz', rarity: 'epico', lvl: 49, price: 24000, color: 0xfff0a0, stats: { agi: 6, pre: 4 }, kit: 'eryndor', desc: 'Lâmina da guarda de Calther. Luta como a Espada de Eryndor, mais afiada.' },
};

export const ELDORIA_SHOPS = {
  eldoria: ['pocao_vida_x', 'pocao_energia_x', 'pao_valedouro', 'elmo_arvend', 'capuz_selene', 'couraca_arvend', 'gibao_prata', 'manto_fadas', 'anel_horizonte', 'tomo_recomeco'],
};

// ---------------- MISSÕES ----------------
// Campanha principal "O Despertar dos Antigos" (20 capítulos, category 'story') e 16 missões regionais.
// choice: diálogo com escolhas (o servidor guarda a escolha; algumas mudam respostas e recompensas).
// scene: cena curta de apresentação (câmera, até ~6 s, pode ser pulada).
const R = (xp, gold, items = []) => ({ xp: Math.round(xp / 2), gold, items }); // ~60% do caminho 40→50 vem de missões
export const ELDORIA_QUESTS = {
  // --- Capítulo I: O chamado (começa na Ilha das Almas, depois do Coração de Cristal)
  q_s01: { island: 'almas', category: 'story', chapter: 1, name: 'Uma Carta Sem Remetente', giver: 'nym', requires: ['q_a_abismo'], minLevel: 38,
    text: 'Nym encontrou uma carta presa ao altar com o símbolo de Eryndor e uma única frase: "Os ecos não despertaram por acaso." Leve-a a Eron.',
    objectives: [{ type: 'talk', npc: 'eron', label: 'Mostre a carta a Eron' }], reward: R(16000, 900, [['carta_veyra', 1]]), scene: 'carta' },
  q_s02: { island: 'almas', category: 'story', chapter: 1, name: 'Relíquias que Respondem', giver: 'eron', requires: ['q_s01'],
    text: 'As relíquias de Velmor, das Brumas e do Vulcão vibram quando a carta se aproxima. Eron precisa das inscrições de Eryndor para entender por quê.',
    objectives: [{ type: 'lore', island: 'almas', count: 4, label: 'Registre 4 descobertas da Ilha das Almas' }, { type: 'talk', npc: 'nym', label: 'Volte a Nym' }], reward: R(16000, 900),
    choice: { npc: 'nym', q: 'Nym pergunta: "Você confia em quem escreveu esta carta?"', opts: [{ id: 'confia', label: 'Confio. Alguém quer nos avisar.', reply: '— Eu também. As almas dizem que ela já perdeu tudo uma vez.' }, { id: 'desconfia', label: 'Não. Pode ser uma armadilha.', reply: '— Sábio. Mas armadilha ou aviso, o caminho é o mesmo: para o norte.' }] } },
  q_s03: { island: 'almas', category: 'story', chapter: 1, name: 'Além do Arquipélago', giver: 'nym', turnIn: 'elara', requires: ['q_s02'], minLevel: 40,
    text: 'A carta aponta para o norte, além do mar: um continente que as lendas de Eryndor chamavam de Eldoria. A Barqueira Sael aceita levar você. Fale com a Capitã Elara no porto.',
    objectives: [{ type: 'talk', npc: 'elara', label: 'Fale com a Capitã Elara no Porto de Eldoria', island: 'eldoria' }], reward: R(22000, 1200, [['pocao_vida_x', 3]]), scene: 'eldoria' },
  // --- Capítulo II: Valedouro
  q_s04: { island: 'eldoria', category: 'story', chapter: 2, name: 'O Rei de Valedouro', giver: 'elara', requires: ['q_s03'],
    text: 'Elara leva você até o Rei Aldren. O rei quer saber por que um estrangeiro carrega o símbolo de Eryndor.',
    objectives: [{ type: 'talk', npc: 'aldren', label: 'Fale com o Rei Aldren em Valedouro' }], reward: R(20000, 1200),
    choice: { npc: 'aldren', q: 'O Rei Aldren pergunta: "Você veio a serviço de quem?"', opts: [{ id: 'proprio', label: 'De ninguém. Sigo a minha própria jornada.', reply: '— Honesto, ao menos. Mostre o que sabe fazer e terá a confiança de Valedouro.' }, { id: 'arquipelago', label: 'Do povo do arquipélago.', reply: '— Faz um século que nenhum barco do sul atraca aqui. Seja bem-vindo… com cautela.' }, { id: 'carta', label: 'Mostrar a carta de Veyra.', reply: 'O rei lê a carta duas vezes. — Então ela ainda vive. Fique, estrangeiro. Vamos precisar de você.', reward: { gold: 600 } }] } },
  q_s05: { island: 'eldoria', category: 'story', chapter: 2, name: 'Lobos nos Campos', giver: 'aldren', requires: ['q_s04'],
    text: 'Lobos de Prata atacam as colheitas dos Campos Dourados há semanas. Antes de confiar em você, o rei quer ver do que é capaz.',
    objectives: [{ type: 'kill', enemy: 'lobo_prata', count: 6, label: 'Derrote Lobos de Prata' }], reward: R(24000, 1400, [['pao_valedouro', 3]]) },
  q_s06: { island: 'eldoria', category: 'story', chapter: 2, name: 'Os Salteadores da Estrada', giver: 'elara', requires: ['q_s05'],
    text: 'Desertores de Arvend roubam os mercadores. Elara quer as insígnias deles para saber quem os comanda.',
    objectives: [{ type: 'kill', enemy: 'arqueiro_eldoria', count: 5, label: 'Derrote Arqueiros de Eldoria' }, { type: 'collect', item: 'insignia_desertor', count: 2, label: 'Traga 2 Insígnias de Desertor' }], reward: R(26000, 1500),
    choice: { npc: 'elara', q: 'Elara pergunta: "Um dos desertores se rendeu. O que fazemos com ele?"', opts: [{ id: 'poupar', label: 'Poupe-o. Ele pode nos dizer algo.', reply: 'O desertor treme. — Cavaleiros sem rosto… saindo das montanhas. Foi deles que fugimos.', reward: { items: [['flecha_eldoria', 4]] } }, { id: 'prender', label: 'Leve-o à Fortaleza para ser julgado.', reply: '— A lei de Valedouro vale para todos. O tesouro real paga pela captura.', reward: { gold: 800 } }] } },
  q_s07: { island: 'eldoria', category: 'story', chapter: 2, name: 'A Fortaleza de Arvend', giver: 'elara', requires: ['q_s06'],
    text: 'Os desertores fugiam de algo, não do rei. Explore a Fortaleza de Arvend e a Estrada dos Mercadores para entender do quê.',
    objectives: [{ type: 'explore', locations: ['eld_fortaleza', 'eld_estrada', 'eld_campos'], label: 'Explore a Fortaleza, a Estrada e os Campos' }], reward: R(24000, 1300), scene: 'fortaleza' },
  // --- Capítulo III: As raízes
  q_s08: { island: 'eldoria', category: 'story', chapter: 3, name: 'Fadas Que Não Brilham', giver: 'aria', requires: ['q_s07'],
    text: 'Aria, guardiã do Bosque das Fadas, diz que a sombra que corrompe as fadas vem do subsolo da Floresta dos Gigantes.',
    objectives: [{ type: 'kill', enemy: 'fada_corrompida', count: 6, label: 'Liberte Fadas Corrompidas' }], reward: R(28000, 1500, [['po_fada', 4]]) },
  q_s09: { island: 'eldoria', category: 'story', chapter: 3, name: 'O Rei das Raízes', giver: 'aria', requires: ['q_s08'],
    text: 'O Rei das Raízes, a árvore mais antiga de Eldoria, enlouqueceu. Derrote-o e traga o Coração da Raiz para Aria purificar.',
    objectives: [{ type: 'kill', enemy: 'rei_raizes', count: 1, label: 'Derrote o Rei das Raízes' }, { type: 'collect', item: 'coracao_raiz', count: 1, label: 'Traga o Coração da Raiz' }], reward: R(40000, 2600), scene: 'rei_raizes', sceneAt: 'accept', coop: true },
  q_s10: { island: 'eldoria', category: 'story', chapter: 3, name: 'Seiva Negra', giver: 'aria', turnIn: 'selene', requires: ['q_s09'],
    text: 'O coração da árvore estava cheio de uma seiva negra com runas. Aria nunca viu nada igual — mas Selene, a pesquisadora das Ruínas de Calther, talvez já tenha.',
    objectives: [{ type: 'talk', npc: 'selene', label: 'Leve a seiva a Selene em Calther' }], reward: R(26000, 1400),
    choice: { npc: 'selene', q: 'Selene pergunta: "Posso estudar a seiva no meu acampamento? É perigosa."', opts: [{ id: 'estudar', label: 'Estude. Precisamos de respostas.', reply: 'Selene sorri pela primeira vez. — Com o que eu aprender, posso fazer poções que você nem imagina. Tome, as primeiras.', reward: { items: [['pocao_vida_x', 2]] } }, { id: 'destruir', label: 'Destrua-a. Não vale o risco.', reply: 'Selene hesita, mas obedece. — Prudente. Aceite isto pelo incômodo.', reward: { gold: 1500 } }] } },
  // --- Capítulo IV: Calther
  q_s11: { island: 'eldoria', category: 'story', chapter: 4, name: 'Os Arquivos de Calther', giver: 'selene', requires: ['q_s10'],
    text: 'As runas da seiva são de Eryndor — mas mais antigas. Selene precisa das pedras rúnicas guardadas pelas gárgulas de Calther.',
    objectives: [{ type: 'kill', enemy: 'gargula', count: 5, label: 'Derrote Gárgulas Antigas' }, { type: 'collect', item: 'pedra_runica_calther', count: 3, label: 'Traga 3 Pedras Rúnicas de Calther' }], reward: R(32000, 1800) },
  q_s12: { island: 'eldoria', category: 'story', chapter: 4, name: 'O Diário do Arquivista', giver: 'selene', requires: ['q_s11'],
    text: 'Um diário escondido nas ruínas conta que Calther e Eryndor eram uma só civilização, separada pelo mar quando "o Primeiro Eco" foi selado.',
    objectives: [{ type: 'find', item: 'diario_calther', label: 'Encontre o Diário de Calther nas ruínas' }], reward: R(30000, 1700), scene: 'diario' },
  q_s13: { island: 'eldoria', category: 'story', chapter: 4, name: 'A Sentinela da Coroa', giver: 'selene', requires: ['q_s12'],
    text: 'A Sentinela da Coroa guarda a sala onde o selo foi feito. Ela foi forjada pelos mesmos mestres que criaram as Sentinelas de Eryndor e o próprio Aurelion.',
    objectives: [{ type: 'kill', enemy: 'sentinela_coroa', count: 1, label: 'Derrote a Sentinela da Coroa' }], reward: R(46000, 3000), scene: 'sentinela', sceneAt: 'accept', coop: true },
  q_s14: { island: 'eldoria', category: 'story', chapter: 4, name: 'Quem é Veyra?', giver: 'veyra', requires: ['q_s13'],
    text: 'Na sala do selo, uma mulher espera por você: Veyra, a autora da carta. Ela diz ser a última descendente dos guardiões que selaram o Primeiro Eco.',
    objectives: [{ type: 'talk', npc: 'veyra', label: 'Ouça Veyra' }], reward: R(30000, 1600),
    choice: { npc: 'veyra', q: 'Veyra pergunta: "Agora que sabe a verdade, ainda vai me ajudar?"', opts: [{ id: 'ajudar', label: 'Vou. Mas quero saber tudo.', reply: '— Saberá. Tudo, no Trono. Prometo.' }, { id: 'exigir', label: 'Só se contar ao rei o que sabe.', reply: '— Aldren e eu temos uma história difícil. Mas está bem. Ele saberá.' }] } },
  // --- Capítulo V: A coroa partida
  q_s15: { island: 'eldoria', category: 'story', chapter: 5, name: 'O Aço dos Anões', giver: 'borin', requires: ['q_s14'],
    text: 'Para abrir o caminho ao Trono, Mestre Borin precisa forjar uma chave com Minério Anão e o Aço da Coroa.',
    objectives: [{ type: 'collect', item: 'minerio_anao', count: 4, label: 'Traga 4 Minérios Anões' }, { type: 'collect', item: 'aco_coroa', count: 3, label: 'Traga 3 Aços da Coroa' }], reward: R(34000, 2000, [['mapa_trono', 1]]) },
  q_s16: { island: 'eldoria', category: 'story', chapter: 5, name: 'Os Juramentados', giver: 'kael', requires: ['q_s15'],
    text: 'Os Cavaleiros da Coroa ainda guardam o caminho do Trono. Kael acha que, derrotados, eles finalmente descansam.',
    objectives: [{ type: 'kill', enemy: 'cavaleiro_coroa', count: 6, label: 'Derrote Cavaleiros da Coroa' }], reward: R(38000, 2200) },
  q_s17: { island: 'eldoria', category: 'story', chapter: 5, name: 'Ninhos nas Montanhas', giver: 'kael', requires: ['q_s16'],
    text: 'Os Dragões Jovens não nasceram aqui: fugiram do Vulcão quando Ignarok despertou. O despertar dos chefes mundiais começou no mesmo dia em que o selo rachou.',
    objectives: [{ type: 'kill', enemy: 'dragao_jovem', count: 3, label: 'Derrote Dragões Jovens' }, { type: 'explore', locations: ['eld_montanhas', 'eld_mina'], label: 'Explore as Montanhas e a Mina' }], reward: R(42000, 2400), scene: 'dragoes' },
  q_s18: { island: 'eldoria', category: 'story', chapter: 5, name: 'Reviravolta no Trono', giver: 'veyra', requires: ['q_s17'],
    text: 'No Trono da Coroa Antiga, Veyra revela que Aurelion não protegia o Santuário: protegia o selo. E que Seraphel é o eco da energia que vaza por ele.',
    objectives: [{ type: 'explore', locations: ['eld_trono'], label: 'Chegue ao Trono da Coroa Antiga' }, { type: 'talk', npc: 'veyra', label: 'Fale com Veyra no Trono' }], reward: R(40000, 2200), scene: 'trono',
    choice: { npc: 'veyra', q: 'Veyra pede: "Reforçar o selo vai custar a minha força. Você fica comigo até o fim?"', opts: [{ id: 'fico', label: 'Fico. Até o fim.', reply: 'Veyra fecha os olhos. — Obrigada. Não sabia o quanto precisava ouvir isso.' }, { id: 'rei', label: 'Antes, vou avisar o Rei Aldren.', reply: '— Vá. Ele merece saber. Eu espero.' }] } },
  q_s19: { island: 'eldoria', category: 'story', chapter: 6, name: 'O Conselho de Valedouro', giver: 'aldren', requires: ['q_s18'],
    text: 'O rei reúne Elara, Borin, Selene, Aria e Kael. Fale com cada um: Eldoria inteira vai proteger o Trono enquanto Veyra reforça o selo.',
    objectives: [{ type: 'talk', npc: 'elara', label: 'Elara' }, { type: 'talk', npc: 'borin', label: 'Borin' }, { type: 'talk', npc: 'selene', label: 'Selene' }, { type: 'talk', npc: 'aria', label: 'Aria' }], reward: R(42000, 2400), coop: true },
  q_s20: { island: 'eldoria', category: 'story', chapter: 6, name: 'O Despertar dos Antigos', giver: 'veyra', requires: ['q_s19'],
    text: 'Os guardiões do selo despertam todos de uma vez. Derrote os Cavaleiros da Coroa que voltam do Trono e entregue o Selo da Coroa a Veyra para fechar a rachadura. O Primeiro Eco dorme — por enquanto.',
    objectives: [{ type: 'kill', enemy: 'cavaleiro_coroa', count: 8, label: 'Derrote os Cavaleiros que voltam do Trono' }, { type: 'collect', item: 'selo_coroa', count: 2, label: 'Entregue 2 Selos da Coroa' }], reward: R(80000, 6000, [['reliquia_coroa', 1]]), scene: 'final', coop: true },
  // --- Missões regionais de Eldoria (16)
  q_e_tavin: { island: 'eldoria', category: 'side', name: 'Carga Perdida', giver: 'tavin', requires: ['q_s04'],
    text: 'Tavin perdeu a carga para os salteadores. Recupere as flechas que eles usam como prova para os guardas.',
    objectives: [{ type: 'collect', item: 'flecha_eldoria', count: 8, label: 'Traga 8 Flechas de Eldoria' }], reward: R(18000, 1600) },
  q_e_campos: { island: 'eldoria', category: 'side', name: 'Flores do Rei', giver: 'aldren', requires: ['q_s05'],
    text: 'O rei quer Flores Douradas para o festival da colheita.',
    objectives: [{ type: 'collect', item: 'flor_dourada', count: 5, label: 'Colete 5 Flores Douradas' }], reward: R(16000, 1200, [['pao_valedouro', 4]]) },
  q_e_lago: { island: 'eldoria', category: 'explore', name: 'Águas Serenas', giver: 'tavin', requires: ['q_s04'],
    text: 'Tavin jura que há uma cachoeira escondida perto do Lago Sereno. Ninguém acredita nele.',
    objectives: [{ type: 'explore', locations: ['eld_lago', 'eld_cachoeira'], label: 'Encontre o Lago e a cachoeira escondida' }], reward: R(20000, 1400) },
  q_e_ursos: { island: 'eldoria', category: 'side', name: 'Peles para o Inverno', giver: 'borin', requires: ['q_s07'],
    text: 'Os anões precisam de couro de urso para o inverno nas galerias.',
    objectives: [{ type: 'kill', enemy: 'urso_montanha', count: 4, label: 'Derrote Ursos das Montanhas' }, { type: 'collect', item: 'couro_urso', count: 4, label: 'Traga 4 Couros de Urso' }], reward: R(26000, 1600) },
  q_e_mina: { island: 'eldoria', category: 'prof', name: 'Veios Profundos', giver: 'borin', requires: ['q_e_ursos'],
    text: 'Mostre a Borin que sabe minerar: traga Minério Anão das galerias.',
    objectives: [{ type: 'collect', item: 'minerio_anao', count: 6, label: 'Colete 6 Minérios Anões' }], reward: R(22000, 1800) },
  q_e_bosque: { island: 'eldoria', category: 'side', name: 'Asas Partidas', giver: 'aria', requires: ['q_s08'],
    text: 'Aria pode curar as fadas se tiver as asas que elas perderam.',
    objectives: [{ type: 'collect', item: 'asa_fada', count: 3, label: 'Traga 3 Asas de Fada' }], reward: R(22000, 1500, [['po_fada', 6]]) },
  q_e_guardioes: { island: 'eldoria', category: 'side', name: 'Árvores Inquietas', giver: 'aria', requires: ['q_s08'],
    text: 'Os Guardiões da Floresta atacam qualquer um desde que o Rei das Raízes adoeceu.',
    objectives: [{ type: 'kill', enemy: 'guardiao_bosque', count: 6, label: 'Acalme Guardiões da Floresta' }], reward: R(28000, 1700) },
  q_e_torre: { island: 'eldoria', category: 'explore', name: 'O Topo do Mundo', giver: 'kael', requires: ['q_s07'],
    text: 'Kael desafia você a chegar ao alto da Torre do Horizonte e ao Vale das Flores antes dele.',
    objectives: [{ type: 'explore', locations: ['eld_torre', 'eld_vale'], label: 'Chegue à Torre e ao Vale' }], reward: R(24000, 1500) },
  q_e_gargulas: { island: 'eldoria', category: 'side', name: 'Estátuas Que Voam', giver: 'selene', requires: ['q_s11'],
    text: 'As gárgulas não deixam Selene trabalhar. Reduza o número delas.',
    objectives: [{ type: 'kill', enemy: 'gargula', count: 8, label: 'Derrote Gárgulas Antigas' }], reward: R(30000, 1800) },
  q_e_kael1: { island: 'eldoria', category: 'side', name: 'Desafio de Kael: Matilha', giver: 'kael', requires: ['q_s05'],
    text: 'Kael aposta que você não derrota dez Lobos de Prata. Prove que ele está errado.',
    objectives: [{ type: 'kill', enemy: 'lobo_prata', count: 10, label: 'Derrote 10 Lobos de Prata' }], reward: R(26000, 2000) },
  q_e_kael2: { island: 'eldoria', category: 'side', name: 'Desafio de Kael: Escamas', giver: 'kael', requires: ['q_s17'],
    text: 'Agora a aposta é maior: escamas de Dragão Jovem.',
    objectives: [{ type: 'collect', item: 'escama_dragao_jovem', count: 4, label: 'Traga 4 Escamas de Dragão Jovem' }], reward: R(34000, 2600) },
  q_e_cozinha: { island: 'eldoria', category: 'prof', name: 'Receita da Rainha', giver: 'aldren', requires: ['q_e_campos'],
    text: 'O cozinheiro real perdeu a receita do Pão de Valedouro. Produza um na fogueira para provar que ela ainda existe.',
    objectives: [{ type: 'craft', recipe: 'r_pao_valedouro', count: 1, label: 'Produza um Pão de Valedouro' }], reward: R(18000, 1400) },
  q_e_madeira: { island: 'eldoria', category: 'prof', name: 'Vigas para Arvend', giver: 'elara', requires: ['q_s07'],
    text: 'A Fortaleza precisa de vigas novas. Só a Madeira Gigante aguenta o peso.',
    objectives: [{ type: 'collect', item: 'madeira_gigante', count: 5, label: 'Traga 5 Madeiras Gigantes' }], reward: R(22000, 1700) },
  q_e_trono: { island: 'eldoria', category: 'explore', name: 'Caminhos Esquecidos', giver: 'veyra', requires: ['q_s14'],
    text: 'Veyra conta que o primeiro rei subia a um pico para ver o mar. E que havia uma ponte antiga perto do Lago.',
    objectives: [{ type: 'explore', locations: ['eld_pico', 'eld_ponte'], label: 'Encontre o Pico do Primeiro Rei e a Ponte dos Antigos' }], reward: R(28000, 2000) },
  q_e_desertor: { island: 'eldoria', category: 'side', name: 'O Desertor', giver: 'elara', requires: ['q_s06'],
    text: 'O desertor capturado diz que viu "cavaleiros sem rosto" saindo das montanhas. Procure o acampamento que ele abandonou.',
    objectives: [{ type: 'explore', locations: ['eld_acampamento'], label: 'Encontre o Acampamento Abandonado' }], reward: R(20000, 1500) },
  q_e_gelo: { island: 'eldoria', category: 'side', name: 'Gelo Que Não Derrete', giver: 'borin', requires: ['q_s17'],
    text: 'Borin quer Gelo Eterno para temperar o aço anão.',
    objectives: [{ type: 'collect', item: 'gelo_eterno', count: 2, label: 'Colete 2 Gelos Eternos' }], reward: R(30000, 2200) },
};

// Diário narrativo: capítulos da campanha
export const STORY_CHAPTERS = [
  { n: 1, name: 'O Chamado', desc: 'Uma carta sem remetente liga as relíquias das quatro ilhas a um continente além do mar.' },
  { n: 2, name: 'Valedouro', desc: 'O Rei Aldren e a Capitã Elara. Salteadores que fogem de algo pior.' },
  { n: 3, name: 'As Raízes', desc: 'As fadas e o Rei das Raízes, envenenados por uma seiva com runas de Eryndor.' },
  { n: 4, name: 'Calther', desc: 'Eryndor e Calther eram um só povo. O Primeiro Eco. Veyra.' },
  { n: 5, name: 'A Coroa Partida', desc: 'O selo rachou no dia em que os chefes mundiais despertaram.' },
  { n: 6, name: 'O Despertar dos Antigos', desc: 'Eldoria inteira protege o Trono enquanto o selo é reforçado.' },
];

// Cenas curtas (câmera e legendas; até ~6 s; o jogador pode pular a qualquer momento)
export const STORY_SCENES = {
  carta: { lines: ['O altar de Nym brilha por um instante.', '"Os ecos não despertaram por acaso." — V.'] },
  eldoria: { lines: ['Além do mar do norte, um continente surge na névoa.', 'Eldoria.'], pan: true },
  fortaleza: { lines: ['A Fortaleza de Arvend está meio vazia.', 'Os soldados que restam olham para as montanhas.'] },
  rei_raizes: { lines: ['A floresta silencia.', 'O Rei das Raízes desperta.'] },
  diario: { lines: ['"Quando o Primeiro Eco foi selado, o mar separou Calther de Eryndor."'] },
  sentinela: { lines: ['As runas da sala acendem uma a uma.', 'A Sentinela da Coroa se levanta.'] },
  dragoes: { lines: ['Nos picos, ninhos de dragão.', 'Eles fugiram do mesmo despertar.'] },
  trono: { lines: ['O Trono da Coroa Antiga.', 'Sob ele, algo respira.'], pan: true },
  final: { lines: ['O selo se fecha com um clarão.', 'O Primeiro Eco dorme — por enquanto.', 'Fim do Capítulo VI.'], pan: true },
};

export const ELDORIA_EVENTS = {
  eldoria: [
    { type: 'invasao', name: 'Defesa de Valedouro', desc: 'Cavaleiros da Coroa marcham sobre Valedouro!', x: 0, z: 196, r: 30, dur: 300, enemies: [['cavaleiro_coroa', 5, 45]], goal: 5, reward: { xp: 20000, gold: 2400, items: [['pocao_vida_x', 2]] } },
    { type: 'raro', name: 'Urso Alfa das Montanhas', desc: 'Um urso colossal desceu das Montanhas de Gelo.', x: 20, z: -200, r: 10, dur: 360, enemies: [['urso_montanha', 1, 49, true]], goal: 1, reward: { xp: 22000, gold: 2600, items: [['gelo_eterno', 1]] } },
    { type: 'tesouro', name: 'Carroça Tombada', desc: 'Uma carroça de mercador tombou na Estrada.', x: 70, z: 110, r: 6, dur: 360, reward: { xp: 8000, gold: 2000, items: [['pocao_vida_x', 2]] } },
    { type: 'florada', name: 'Florada Dourada', desc: 'Flores Douradas brotaram no Vale das Flores.', x: 200, z: 40, r: 22, dur: 300, nodes: 6, reward: { xp: 6000, gold: 0, items: [] } },
  ],
};

// Pontos de coleta de Eldoria (usa as profissões existentes)
export const ELDORIA_NODES = {
  minerio_anao_n: { name: 'Veio Anão', prof: 'mineracao', lvl: 28, item: 'minerio_anao', xp: 120, color: 0x8ab0c8, kind: 'ore' },
  arvore_gigante_n: { name: 'Árvore Gigante', prof: 'lenhador', lvl: 28, item: 'madeira_gigante', xp: 110, color: 0x8a6a48, kind: 'tree' },
  flor_dourada_n: { name: 'Flor Dourada', prof: 'herbalismo', lvl: 27, item: 'flor_dourada', xp: 100, color: 0xffd36b, kind: 'herb' },
  gelo_eterno_n: { name: 'Gelo Eterno', prof: 'mineracao', lvl: 30, item: 'gelo_eterno', xp: 160, color: 0xbff0ff, kind: 'crystal' },
};

export const ELDORIA_RECIPES = {
  r_pao_valedouro: { prof: 'culinaria', lvl: 26, xp: 140, in: [['flor_dourada', 2]], out: ['pao_valedouro', 2] },
  r_pocao_vida_x: { prof: 'alquimia', lvl: 28, xp: 180, in: [['seiva_viva', 1], ['flor_dourada', 2]], out: ['pocao_vida_x', 2] },
  r_pocao_energia_x: { prof: 'alquimia', lvl: 27, xp: 150, in: [['po_fada', 3]], out: ['pocao_energia_x', 2] },
  r_couraca_arvend: { prof: 'ferraria', lvl: 28, xp: 260, in: [['minerio_anao', 4], ['aco_coroa', 2]], out: ['couraca_arvend', 1] },
  r_gibao_prata: { prof: 'ferraria', lvl: 27, xp: 220, in: [['pelagem_prata', 6], ['couro_urso', 2]], out: ['gibao_prata', 1] },
  r_manto_fadas: { prof: 'carpintaria', lvl: 27, xp: 220, in: [['po_fada', 6], ['madeira_gigante', 2]], out: ['manto_fadas', 1] },
};

// Baús de Eldoria (posições conferidas pelo servidor ao abrir)
export const ELDORIA_CHESTS = {
  ech_valedouro: { island: 'eldoria', x: -26, z: 222, loot: [['pao_valedouro', 3], ['pocao_vida_x', 1]], gold: 900 },
  ech_campos: { island: 'eldoria', x: 154, z: 196, loot: [['flor_dourada', 3], ['pocao_energia_x', 2]], gold: 950 },
  ech_lago: { island: 'eldoria', x: -170, z: 150, loot: [['peixe_lunar', 2], ['pocao_vida_x', 2]], gold: 1000 },
  ech_floresta: { island: 'eldoria', x: -206, z: -16, rich: true, loot: [['madeira_gigante', 4], ['manto_fadas', 1]], gold: 1400 },
  ech_fortaleza: { island: 'eldoria', x: -14, z: 58, rich: true, loot: [['elmo_arvend', 1], ['pocao_vida_x', 2]], gold: 1400 },
  ech_calther: { island: 'eldoria', x: 196, z: -84, rich: true, loot: [['pedra_runica_calther', 2], ['anel_horizonte', 1]], gold: 1600 },
  ech_mina: { island: 'eldoria', x: -82, z: -182, loot: [['minerio_anao', 4], ['pocao_energia_x', 2]], gold: 1100 },
  ech_cachoeira: { island: 'eldoria', x: -114, z: 112, rich: true, loot: [['gibao_prata', 1], ['seiva_viva', 2]], gold: 1800 },
  ech_pico: { island: 'eldoria', x: 22, z: -316, rich: true, loot: [['gelo_eterno', 2], ['reliquia_coroa', 1]], gold: 2400 },
  ech_trono: { island: 'eldoria', x: -222, z: -252, rich: true, loot: [['selo_coroa', 1], ['pocao_vida_x', 3]], gold: 2200 },
};
// Descobertas (diário) de Eldoria
export const ELDORIA_LORE = {
  l_eld_1: { island: 'eldoria', x: 14, z: 290, kind: 'inscricao', title: 'Placa do Porto', text: '“Porto de Eldoria. Último barco do sul: há 103 anos.” Alguém riscou o número e escreveu “hoje”.' },
  l_eld_2: { island: 'eldoria', x: 22, z: 176, kind: 'estatua', title: 'Estátua do Primeiro Rei', text: 'Um rei sem rosto segurando uma coroa inteira. A base diz: “Ele viu o mar do alto do pico e chamou a terra de casa.”' },
  l_eld_3: { island: 'eldoria', x: 100, z: 200, kind: 'diario', title: 'Diário de Colheita', text: '“As flores douradas só nascem onde o primeiro rei caminhou. Por isso os campos são sagrados.”' },
  l_eld_4: { island: 'eldoria', x: -130, z: 186, kind: 'inscricao', title: 'Pedra do Lago Sereno', text: '“Quem se vê refletido no lago sereno vê também quem foi antes de nascer.”' },
  l_eld_5: { island: 'eldoria', x: -190, z: -70, kind: 'fragmento', relic: 'semente_antiga', title: 'Semente Antiga', text: 'Uma semente do tamanho de um punho. Ainda está viva.' },
  l_eld_6: { island: 'eldoria', x: 16, z: 82, kind: 'mapa', title: 'Mapa da Guarda de Arvend', text: 'As rondas da Fortaleza estão marcadas — e todas param nas montanhas. Ninguém ronda além delas.' },
  l_eld_7: { island: 'eldoria', x: 160, z: -116, kind: 'inscricao', title: 'Runas de Calther', text: '“Separamo-nos para que o selo tivesse dois guardiões. Se um cair, o outro lembrará.”' },
  l_eld_8: { island: 'eldoria', x: 286, z: -42, kind: 'estatua', title: 'Vigia do Horizonte', text: 'Uma vigia de pedra apontando para o sul — exatamente na direção do arquipélago.' },
  l_eld_9: { island: 'eldoria', x: -56, z: -150, kind: 'diario', title: 'Registro da Mina', text: '“Galeria 9 fechada. Os mineiros ouvem respiração na pedra.”' },
  l_eld_10: { island: 'eldoria', x: 210, z: 56, kind: 'inscricao', title: 'Banco do Vale', text: 'Gravado na madeira: “Aldren & Veyra”. O nome dela foi riscado; o dele, não.' },
  l_eld_11: { island: 'eldoria', x: -238, z: 92, kind: 'fragmento', relic: 'asa_luminosa', title: 'Asa Luminosa', text: 'A asa de uma fada que nunca foi corrompida. Brilha por conta própria.' },
  l_eld_12: { island: 'eldoria', x: -196, z: -226, kind: 'reliquia', relic: 'coroa_eldoria', title: 'Metade da Coroa Antiga', text: 'A outra metade da coroa partida. Encaixaria perfeitamente na que está na Ilha das Almas.' },
};
