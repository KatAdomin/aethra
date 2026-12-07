// content/nexus.js — Nexus dos Heróis (nível 50+), Atualização 4.4.
// Ponto de encontro dos jogadores de nível alto: praça, taverna, mural de grupos, salão dos campeões,
// Coliseu dos Ecos (chefes de desafio invocados com Selos), Portal das Provações (masmorra personalizada),
// Fenda dos Eventos (chefes de evento agendados) e troca de Emblemas do Herói.

export const NEXUS_INFO = {
  name: 'Nexus dos Heróis', seed: 9090, active: true, level: '50+', minLevel: 50, requiresVisit: 'eldoria', hub: true,
  desc: 'Uma cidadela entre as ilhas, construída sobre um eco do Primeiro Eco. Heróis se encontram, formam grupos e enfrentam desafios.',
  size: 400, gridN: 100,
  bounds: { cx: 0, cz: 0, r: 168 }, respawn: { x: 0, z: 90 }, port: { x: 0, z: 150 }, start: { x: 0, z: 128, f: Math.PI },
  mapReward: { xp: 40000, items: [['emblema_heroi', 5], ['selo_desafio', 1]] },
  weather: { sol: 0.7, chuva: 0.1, neblina: 0.15, tempestade: 0.05 },
};

export const NEXUS_LOCATIONS = {
  nex_praca: { island: 'nexus', name: 'Praça dos Heróis', x: 0, z: 40, r: 30 },
  nex_taverna: { island: 'nexus', name: 'Taverna do Último Brinde', x: -56, z: 52, r: 16 },
  nex_salao: { island: 'nexus', name: 'Salão dos Campeões', x: 56, z: 52, r: 16 },
  nex_mercado: { island: 'nexus', name: 'Mercado dos Heróis', x: -58, z: 0, r: 20 },
  nex_forja: { island: 'nexus', name: 'Forja do Nexus', x: 58, z: 0, r: 16 },
  nex_coliseu: { island: 'nexus', name: 'Coliseu dos Ecos', x: 0, z: -78, r: 34 },
  nex_portal: { island: 'nexus', name: 'Portal das Provações', x: 92, z: -40, r: 16 },
  nex_fenda: { island: 'nexus', name: 'Fenda dos Eventos', x: -96, z: -64, r: 30 },
  nex_pier: { island: 'nexus', name: 'Píer do Nexus', x: 0, z: 132, r: 18 },
  nex_mirante: { island: 'nexus', name: 'Mirante das Ilhas', x: 110, z: 70, r: 9, secret: true },
};

// Coliseu: centro da arena onde os desafios aparecem
export const COLISEUM = { x: 0, z: -80, r: 26 };
// Portal das Provações (entrada da masmorra personalizada)
export const TRIAL_PORTAL = { x: 92, z: -46 };

export const NEXUS_SPAWNS = {
  // os chefes de evento só aparecem na agenda (como os chefes mundiais)
  nexus: [
    { type: 'devorador_mundos', x: -96, z: -66, n: 1, lvl: [80, 80], r: 1 },
    { type: 'rainha_vazio', x: -96, z: -66, n: 1, lvl: [80, 80], r: 1 },
  ],
  dg_provacao: [], // gerado por trialSpawns(cfg)
};
export const NEXUS_WORLD_BOSSES = {
  devorador_mundos: { island: 'nexus', x: -96, z: -66, every: 2 * 60, offset: 30, dur: 25, entrance: 'Vorthak, o Devorador de Mundos, rasga a Fenda dos Eventos no Nexus!' },
  rainha_vazio: { island: 'nexus', x: -96, z: -66, every: 2 * 60, offset: 90, dur: 25, entrance: 'Morvenna, a Rainha do Vazio, atravessa a Fenda dos Eventos no Nexus!' },
};

export const NEXUS_DUNGEONS = {
  dg_provacao: { name: 'Provação dos Ecos', island: 'nexus', level: '72-84', minLevel: 70, rec: 75, theme: 'eco', trial: true,
    entrance: { x: 92, z: -46 }, exitTo: { x: 92, z: -32 },
    rooms: [[0, 0, 18, 18], [0, -34, 26, 22], [-26, -68, 26, 24], [0, -102, 28, 26], [0, -146, 40, 38]],
    traps: [{ kind: 'runas', x: 0, z: -24, w: 10, d: 6, period: 1.8 }, { kind: 'cristais', x: -14, z: -68, w: 6, d: 10, period: 1.6 }, { kind: 'fire', x: 0, z: -122, w: 12, d: 6, period: 1.7 }],
    chests: [{ id: 'dgt_c1', x: 10, z: -42, loot: [['pocao_vida_a', 2]], gold: 4000, perRun: true, trial: true },
      { id: 'dgt_boss', x: 0, z: -160, rich: true, loot: [['emblema_heroi', 2], ['po_estelar_puro', 1]], gold: 9000, afterBoss: true, perRun: true, trial: true }] },
};

// ---------------- PROVAÇÕES PERSONALIZADAS ----------------
export const TRIAL_THEMES = {
  mares: { name: 'Marés', pool: ['pirata_afogado', 'sereia_abissal', 'arpoador_fantasma', 'golem_coral', 'medusa_eletrica', 'caranguejo_rochedo'], bosses: ['capitao_tormenta', 'kraken_rei'], color: 0x5ad8c8 },
  sahrim: { name: 'Sahrim', pool: ['escorpiao_gigante', 'chacal_anubiano', 'mumia_real', 'elemental_areia', 'djinn_tempestade', 'verme_dunas'], bosses: ['esfinge_eterna', 'farao_akhenrah'], color: 0xffb347 },
  aeris: { name: 'Aeris', pool: ['grifo_selvagem', 'valquiria_caida', 'elemental_tempestade', 'golem_celeste', 'serpente_celeste', 'sentinela_astral'], bosses: ['aethon_grifo_rei', 'tempestarion'], color: 0x9fd8ff },
  eco: { name: 'Ecos (tudo misturado)', pool: ['pirata_afogado', 'arpoador_fantasma', 'mumia_real', 'djinn_tempestade', 'valquiria_caida', 'sentinela_astral', 'golem_coral', 'elemental_areia', 'golem_celeste'], bosses: ['capitao_tormenta', 'esfinge_eterna', 'aethon_grifo_rei'], color: 0xd0b0ff },
};
export const TRIAL_MODS = {
  horda: { name: 'Horda', desc: '+50% de criaturas em cada sala.', reward: 0.25 },
  furia: { name: 'Fúria', desc: 'Criaturas 3 níveis acima.', reward: 0.3 },
  elite: { name: 'Elites', desc: 'Uma criatura de elite em cada sala.', reward: 0.3 },
  chefe_duplo: { name: 'Chefe Duplo', desc: 'Um chefe regional acompanha o Guardião.', reward: 0.45 },
  armadilhas: { name: 'Armadilhas', desc: 'As salas ganham armadilhas.', reward: 0.15 },
};
export const TRIAL_TIERS = [1, 2, 3, 4, 5];
export const trialLevel = (tier) => 72 + (tier - 1) * 3; // 72, 75, 78, 81, 84
// Valida e normaliza a configuração vinda do navegador (o servidor nunca confia no que chega).
export function sanitizeTrial(t) {
  const theme = t && TRIAL_THEMES[t.theme] ? t.theme : 'eco';
  const tier = Math.max(1, Math.min(5, Math.floor(Number(t?.tier) || 1)));
  const mods = Array.isArray(t?.mods) ? [...new Set(t.mods.filter((m) => TRIAL_MODS[m]))].sort() : [];
  return { theme, tier, mods };
}
export const trialKey = (c) => `${c.theme}:${c.tier}:${c.mods.join(',')}`;
export const trialReward = (c) => 1 + (c.tier - 1) * 0.35 + c.mods.reduce((s, m) => s + TRIAL_MODS[m].reward, 0);
export const trialEmblems = (c) => c.tier * 2 + c.mods.length * 2;
// Gera as criaturas da provação de forma determinística (mesmos ids e posições no servidor e no navegador).
export function trialSpawns(cfg) {
  const c = sanitizeTrial(cfg), T = TRIAL_THEMES[c.theme];
  let seed = 0; for (const ch of trialKey(c)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = () => T.pool[Math.floor(rnd() * T.pool.length)];
  const L = trialLevel(c.tier) + (c.mods.includes('furia') ? 3 : 0), horde = c.mods.includes('horda') ? 1.5 : 1;
  const rooms = [[0, -34], [-26, -68], [0, -102]];
  const out = [];
  rooms.forEach(([x, z], i) => {
    const room = i + 1, a = pick(); let b = pick(); if (b === a) b = pick();
    out.push({ type: a, x, z, n: Math.ceil((2 + (i > 0 ? 1 : 0)) * horde), lvl: [L + i, L + i], r: 7, room });
    out.push({ type: b, x, z, n: Math.ceil(2 * horde), lvl: [L + i, L + i], r: 6, room });
    if (c.mods.includes('elite')) out.push({ type: pick(), x, z: z - 4, n: 1, lvl: [L + i, L + i], r: 2, room, elite: true });
  });
  out.push({ type: 'guardiao_provacao', x: 0, z: -146, n: 1, lvl: [L + 3, L + 3], r: 1, room: 4, trialBoss: true });
  if (c.mods.includes('chefe_duplo')) out.push({ type: T.bosses[Math.floor(rnd() * T.bosses.length)], x: 8, z: -150, n: 1, lvl: [L + 2, L + 2], r: 1, room: 4 });
  return out;
}

// ---------------- CRIATURAS DO NEXUS ----------------
export const NEXUS_ENEMIES = {
  // chefes de desafio do Coliseu (invocados com um Selo do Desafio)
  campeao_valdris: { name: 'Valdris, o Campeão Caído', model: 'fallen_champion', boss: true, challenge: true, hp: 260000, dmg: 262, speed: 5.0, xp: 90000, gold: [16000, 20000], aggro: 40, attackRange: 6, radius: 1.6, height: 5, poise: 3, move: 'melee', lvlRef: 80,
    res: { fisico: 0.6, luz: 0.7, fogo: 0.6, arcano: 1.2 }, element: 'fogo', arena: { x: 0, z: -80, r: 28 },
    desc: 'O primeiro campeão do Coliseu. Venceu tantas vezes que o eco dele não aceita perder.',
    attacks: [{ type: 'melee', range: 6, arc: 2.2, windup: 0.6, mult: 1.2, cd: 1.6 }, { type: 'lunge', range: 18, windup: 0.7, mult: 1.5, cd: 5 }, { type: 'cone', range: 12, arc: 1.2, windup: 1.0, mult: 1.5, color: 0xff7a2a, cd: 6 }],
    phases: [{ at: 0.66, msg: 'Valdris: "A multidão quer sangue!" — a espada pega fogo.', speed: 1.1, add: [{ type: 'meteors', count: 8, radius: 3, spread: 12, windup: 1.3, mult: 1.25, color: 0xff7a2a, cd: 8 }] },
      { at: 0.33, msg: 'Valdris entra em fúria — golpes giratórios!', speed: 1.25, cdMult: 0.7, add: [{ type: 'aoe', at: 'self', radius: 9, windup: 1.6, mult: 2.0, color: 0xff5a2a, cd: 9, interrupt: true }] }],
    drops: [{ id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 0.5 }, { id: 'gladio_campeao', ch: 0.08 }, { id: 'pocao_vida_a', ch: 1 }] },
  quimera_primordial: { name: 'Quimera Primordial', model: 'primal_chimera', boss: true, challenge: true, hp: 280000, dmg: 258, speed: 5.4, xp: 94000, gold: [16000, 20000], aggro: 40, attackRange: 6, radius: 2.4, height: 4.5, poise: 3, move: 'melee', lvlRef: 80, scale: 1.3,
    res: { fogo: 0.5, natureza: 0.6, gelo: 1.3 }, element: 'fogo', arena: { x: 0, z: -80, r: 28 },
    desc: 'Leão, cabra e serpente — cada cabeça ataca do seu jeito, ao mesmo tempo.',
    attacks: [{ type: 'melee', range: 5, arc: 2.2, windup: 0.6, mult: 1.15, cd: 1.6 }, { type: 'cone', range: 11, arc: 1.1, windup: 0.9, mult: 1.3, color: 0xff7a2a, cd: 4 }, { type: 'proj', range: [5, 24], windup: 0.7, speed: 24, mult: 0.9, count: 4, spread: 0.3, color: 0x7aff6a, cd: 5 }, { type: 'leap', range: 16, windup: 0.8, mult: 1.4, radius: 4, cd: 7 }],
    phases: [{ at: 0.5, msg: 'As três cabeças da Quimera rugem juntas!', speed: 1.2, cdMult: 0.75, add: [{ type: 'aoe', at: 'self', radius: 10, windup: 1.8, mult: 1.9, color: 0x7aff6a, cd: 10, interrupt: true }] }],
    drops: [{ id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 0.6 }, { id: 'presa_quimera', ch: 0.08 }, { id: 'pocao_vida_a', ch: 1 }] },
  arconte_vazio: { name: 'Arconte do Vazio', model: 'void_archon', boss: true, challenge: true, hp: 270000, dmg: 270, speed: 4.4, xp: 96000, gold: [17000, 21000], aggro: 40, attackRange: 20, radius: 1.6, height: 5.5, poise: 3, move: 'kite', keepDist: 10, lvlRef: 80, hover: 1.0,
    res: { arcano: 0.3, luz: 1.5, gelo: 0.8 }, element: 'arcano', arena: { x: 0, z: -80, r: 28 },
    desc: 'Um eco do que existia antes das ilhas. Some e reaparece atrás de quem pisca.',
    attacks: [{ type: 'proj', range: [4, 26], windup: 0.6, speed: 26, mult: 0.85, count: 6, spread: 0.45, color: 0xd07aff, cd: 2.6 }, { type: 'blink', range: [0, 8], dist: 12, windup: 0.25, cd: 5 }, { type: 'aoe', at: 'target', radius: 4.6, windup: 1.2, mult: 1.5, color: 0x8a3aff, cd: 5 }, { type: 'summon', enemy: 'sentinela_astral', count: 2, cd: 28 }],
    phases: [{ at: 0.5, msg: 'O Arconte abre um buraco no Coliseu — o Vazio puxa tudo!', speed: 1.15, cdMult: 0.7, add: [{ type: 'meteors', count: 12, radius: 3.2, spread: 15, windup: 1.4, mult: 1.3, color: 0x8a3aff, cd: 8 }] }],
    drops: [{ id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 0.7 }, { id: 'orbe_arconte', ch: 0.08 }, { id: 'pocao_vida_a', ch: 1 }] },
  tita_aethra: { name: 'Titã de Aethra', model: 'aethra_titan', boss: true, challenge: true, hp: 320000, dmg: 280, speed: 2.4, xp: 110000, gold: [20000, 24000], aggro: 40, attackRange: 8, radius: 3.4, height: 11, poise: 3, move: 'melee', lvlRef: 80, scale: 0.75,
    res: { fisico: 0.5, terra: 0.4, luz: 0.7, arcano: 1.3 }, element: 'terra', arena: { x: 0, z: -80, r: 28 },
    desc: 'O colosso que sustenta o Nexus. Acorda quando alguém prova ser digno — e testa até o fim.',
    attacks: [{ type: 'melee', range: 8, arc: 2.8, windup: 1.0, mult: 1.3, cd: 2.2 }, { type: 'aoe', at: 'target', radius: 5, windup: 1.3, mult: 1.6, color: 0xffd36b, cd: 5 }, { type: 'meteors', count: 8, radius: 3.2, spread: 13, windup: 1.5, mult: 1.25, color: 0x8a8478, cd: 8 }],
    phases: [{ at: 0.66, msg: 'O Titã chama os golems do Nexus!', add: [{ type: 'summon', enemy: 'golem_celeste', count: 2, cd: 26 }] },
      { at: 0.33, msg: 'O Titã bate no chão — o Coliseu inteiro treme!', speed: 1.2, cdMult: 0.7, add: [{ type: 'aoe', at: 'self', radius: 14, windup: 2.4, mult: 2.2, color: 0xffd36b, cd: 11, interrupt: true }] }],
    drops: [{ id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'nucleo_tita', ch: 0.1 }, { id: 'pocao_vida_a', ch: 1 }] },
  // guardião final das Provações
  guardiao_provacao: { name: 'Guardião das Provações', model: 'echo_avatar', boss: true, dungeonBoss: true, hp: 140000, dmg: 230, speed: 3.4, xp: 60000, gold: [8000, 10000], aggro: 30, attackRange: 6, radius: 2.4, height: 7, poise: 3, move: 'melee', lvlRef: 72, scale: 0.8,
    res: { fisico: 0.8, arcano: 0.8, luz: 0.8, fogo: 0.8, gelo: 0.8, natureza: 0.8, terra: 0.8 }, element: 'arcano',
    desc: 'Um eco cristalino de todos os chefes que já caíram no Nexus. Fica mais forte a cada nível de provação.',
    attacks: [{ type: 'melee', range: 6, arc: 2.4, windup: 0.8, mult: 1.2, cd: 2.0 }, { type: 'aoe', at: 'target', radius: 4.4, windup: 1.2, mult: 1.5, color: 0x9fd8ff, cd: 5 }, { type: 'proj', range: [6, 28], windup: 0.9, speed: 26, mult: 0.85, count: 6, spread: 0.4, color: 0xffffff, cd: 6 }],
    phases: [{ at: 0.6, msg: 'O Guardião copia os ataques de quem o enfrenta — estrelas caem!', add: [{ type: 'meteors', count: 9, radius: 3, spread: 13, windup: 1.4, mult: 1.2, color: 0x9fd8ff, cd: 8 }] },
      { at: 0.3, msg: 'O Guardião se parte em ecos!', speed: 1.2, cdMult: 0.75, add: [{ type: 'aoe', at: 'self', radius: 12, windup: 2.0, mult: 1.9, color: 0xffffff, cd: 11, interrupt: true }] }],
    drops: [{ id: 'emblema_heroi', ch: 1 }, { id: 'pocao_vida_a', ch: 1 }] },
  // chefes de evento (agenda do servidor, como os chefes mundiais)
  devorador_mundos: { name: 'Vorthak, o Devorador de Mundos', model: 'world_devourer', boss: true, worldBoss: true, hp: 600000, dmg: 270, speed: 4.2, xp: 160000, gold: [30000, 40000], aggro: 46, attackRange: 14, radius: 3.4, height: 8, poise: 3, move: 'melee', lvlRef: 80, respawn: 99999,
    res: { fogo: 0.3, terra: 0.6, fisico: 0.8, gelo: 1.4 }, element: 'fogo',
    desc: 'Um dragão que come ilhas inteiras. Aparece pela Fenda dos Eventos — e só vai embora quando vencido ou saciado.',
    attacks: [{ type: 'cone', range: 16, arc: 1.2, windup: 1.0, mult: 1.3, color: 0xff5a1a, cd: 4 }, { type: 'melee', range: 6, arc: 2.4, windup: 0.8, mult: 1.2, cd: 2 }, { type: 'meteors', count: 10, radius: 3.4, spread: 16, windup: 1.5, mult: 1.25, color: 0xff5a1a, cd: 8 }],
    phases: [{ at: 0.66, msg: 'Vorthak engole a luz — dragões jovens saem da Fenda!', add: [{ type: 'summon', enemy: 'dragao_jovem', count: 3, cd: 26 }] },
      { at: 0.33, msg: 'Vorthak abre as asas — o céu do Nexus pega fogo!', speed: 1.2, cdMult: 0.7, add: [{ type: 'aoe', at: 'self', radius: 16, windup: 2.6, mult: 2.4, color: 0xff3a1a, cd: 12, interrupt: true }] }],
    drops: [{ id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'escama_vorthak', ch: 1 }, { id: 'selo_desafio', ch: 0.5 }, { id: 'pocao_vida_a', ch: 1 }] },
  rainha_vazio: { name: 'Morvenna, Rainha do Vazio', model: 'void_queen', boss: true, worldBoss: true, hp: 560000, dmg: 276, speed: 4.6, xp: 160000, gold: [30000, 40000], aggro: 46, attackRange: 22, radius: 2.2, height: 7, poise: 3, move: 'kite', keepDist: 10, lvlRef: 80, hover: 1.4, respawn: 99999,
    res: { arcano: 0.3, gelo: 0.6, luz: 1.5 }, element: 'arcano',
    desc: 'Rainha de um reino que deixou de existir. Quer um trono novo — e o Nexus serve.',
    attacks: [{ type: 'proj', range: [4, 28], windup: 0.6, speed: 26, mult: 0.85, count: 8, spread: 0.5, color: 0xff7ae0, cd: 3 }, { type: 'aoe', at: 'target', radius: 5, windup: 1.2, mult: 1.5, color: 0x8a3aff, cd: 5 }, { type: 'blink', range: [0, 8], dist: 14, windup: 0.3, cd: 6 }],
    phases: [{ at: 0.66, msg: 'Morvenna: "Ajoelhem-se!" — servos do Vazio aparecem.', add: [{ type: 'summon', enemy: 'sentinela_astral', count: 3, cd: 24 }] },
      { at: 0.33, msg: 'A coroa de Morvenna se parte — uma chuva de cristais negros cai!', speed: 1.2, cdMult: 0.7, add: [{ type: 'meteors', count: 14, radius: 3.2, spread: 16, windup: 1.4, mult: 1.3, color: 0xff7ae0, cd: 8 }] }],
    drops: [{ id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'coroa_vazio', ch: 1 }, { id: 'selo_desafio', ch: 0.5 }, { id: 'pocao_vida_a', ch: 1 }] },
  // eventos da Fenda (invasão e eco raro)
  eco_heroi: { name: 'Eco de Herói', model: 'fallen_champion', hp: 7000, dmg: 200, speed: 5.4, xp: 8000, gold: [400, 560], aggro: 22, attackRange: 3.4, radius: 0.9, height: 2.4, poise: 2, move: 'melee', lvlRef: 74, scale: 0.45,
    res: { arcano: 0.7 }, element: 'arcano', desc: 'Ecos de heróis antigos que saem da Fenda. Lutam como lembravam lutar.',
    attacks: [{ type: 'melee', range: 3.6, arc: 1.8, windup: 0.5, mult: 1.0, cd: 1.3 }, { type: 'lunge', range: 12, windup: 0.6, mult: 1.3, cd: 5 }],
    drops: [{ id: 'emblema_heroi', ch: 0.15 }, { id: 'po_estelar_puro', ch: 0.05 }] },
  avatar_eco: { name: 'Avatar do Eco', model: 'echo_avatar', boss: true, hp: 160000, dmg: 236, speed: 3.0, xp: 70000, gold: [10000, 13000], aggro: 30, attackRange: 6, radius: 2.4, height: 7, poise: 3, move: 'melee', lvlRef: 78, scale: 0.8,
    res: { arcano: 0.6, fisico: 0.8 }, element: 'arcano', desc: 'Às vezes a Fenda devolve algo grande demais.',
    attacks: [{ type: 'melee', range: 6, arc: 2.4, windup: 0.8, mult: 1.2, cd: 2.0 }, { type: 'aoe', at: 'target', radius: 4.4, windup: 1.2, mult: 1.5, color: 0x9fd8ff, cd: 5 }, { type: 'meteors', count: 7, radius: 3, spread: 12, windup: 1.4, mult: 1.2, color: 0xffffff, cd: 8 }],
    drops: [{ id: 'emblema_heroi', ch: 1 }, { id: 'emblema_heroi', ch: 1 }, { id: 'selo_desafio', ch: 0.25 }] },
};

// ---------------- ITENS DO NEXUS ----------------
export const NEXUS_ITEMS = {
  emblema_heroi: { name: 'Emblema do Herói', type: 'material', rarity: 'epico', price: 0, color: 0xffd36b, stack: 999, noSell: true, desc: 'Moeda do Nexus. Troque com o Intendente Brom por selos, equipamentos e consumíveis.' },
  selo_desafio: { name: 'Selo do Desafio', type: 'material', rarity: 'lendario', price: 0, color: 0xff7a2a, stack: 20, desc: 'Leve ao Arauto Garrick no Coliseu dos Ecos para invocar um chefe de desafio.' },
  hidromel_heroi: { name: 'Hidromel do Herói', type: 'consumable', rarity: 'epico', price: 600, color: 0xe8b84a, stack: 20, buff: { id: 'hidromel', name: 'Hidromel do Herói', dur: 1200, maxHp: 0.1, hpRegen: 16, atkSpeed: 0.06 }, desc: 'Descanso da Taverna: +10% de vida, +16 vida/s e +6% de velocidade de ataque por 20 min.' },
  escama_vorthak: { name: 'Escama de Vorthak', type: 'material', rarity: 'lendario', price: 6000, color: 0x2a2228, stack: 99, desc: 'Preta, com magma correndo por dentro.' },
  coroa_vazio: { name: 'Coroa do Vazio', type: 'material', rarity: 'lendario', price: 6000, color: 0x5a2a8a, stack: 99, desc: 'Os cristais ainda murmuram ordens.' },
  nucleo_tita: { name: 'Núcleo do Titã', type: 'material', rarity: 'lendario', price: 8000, color: 0xffd36b, stack: 99, desc: 'O emblema dos heróis, em pedra viva.' },
  // equipamentos do Nexus (troca por Emblemas ou raros dos desafios)
  elmo_heroi: { name: 'Elmo do Herói', type: 'helmet', model: 'greathelm', def: 74, rarity: 'lendario', lvl: 80, price: 0, color: 0xffd36b, stats: { vit: 12, for: 8, esp: 4 }, desc: 'Entregue apenas a quem venceu no Nexus.' },
  coroa_heroi: { name: 'Diadema do Herói', type: 'helmet', model: 'hood', def: 54, rarity: 'lendario', lvl: 80, price: 0, color: 0xffd36b, stats: { int: 12, esp: 8, vit: 4 }, desc: 'Um aro de ouro com o emblema do Nexus.' },
  couraca_heroi: { name: 'Couraça do Herói', type: 'armor', model: 'plate', weight: 'pesada', def: 128, rarity: 'lendario', lvl: 80, price: 0, color: 0xffd36b, stats: { vit: 14, for: 10 }, desc: 'Ouro e Aço Celeste.' },
  gibao_heroi: { name: 'Gibão do Herói', type: 'armor', model: 'tunic', weight: 'media', def: 94, rarity: 'lendario', lvl: 80, price: 0, color: 0xc8a050, stats: { agi: 14, pre: 10 }, desc: 'Leve e resistente.' },
  manto_heroi: { name: 'Manto do Herói', type: 'armor', model: 'robe', weight: 'leve', def: 76, rarity: 'lendario', lvl: 80, price: 0, color: 0x8a2a2a, stats: { int: 14, esp: 10 }, desc: 'Vermelho e ouro, as cores do Nexus.' },
  anel_heroi: { name: 'Anel do Herói', type: 'ring', rarity: 'lendario', lvl: 80, price: 0, color: 0xffd36b, stats: { for: 6, int: 6, agi: 6 }, desc: 'O mesmo anel de todos os campeões do Nexus.' },
  amuleto_heroi: { name: 'Amuleto do Herói', type: 'amulet', rarity: 'lendario', lvl: 80, price: 0, color: 0xffd36b, stats: { vit: 10, esp: 8 }, desc: 'Brilha mais perto de outros heróis.' },
  // raros dos desafios
  gladio_campeao: { name: 'Gládio do Campeão', type: 'weapon', wtype: 'sword', style: 'pesada', model: 'greatsword', dmg: 290, spd: 0.85, reach: 1.3, element: 'fogo', rarity: 'lendario', lvl: 80, price: 0, color: 0x2a2a34, glowColor: 0xff7a2a, stats: { for: 11, vit: 8 }, kit: 'alvorada', desc: 'A espada flamejante de Valdris.' },
  presa_quimera: { name: 'Presa da Quimera', type: 'weapon', wtype: 'sword', model: 'twindaggers', dmg: 276, spd: 1.2, reach: 0.9, element: 'natureza', rarity: 'lendario', lvl: 80, price: 0, color: 0x7aff6a, stats: { agi: 12, pre: 8 }, kit: 'adagas', desc: 'Duas presas, uma de leão e uma de serpente.' },
  orbe_arconte: { name: 'Orbe do Arconte', type: 'weapon', wtype: 'staff', model: 'voidorb', element: 'arcano', dmg: 284, rarity: 'lendario', lvl: 80, price: 0, color: 0x8a3aff, stats: { int: 13, esp: 6 }, kit: 'vazio', desc: 'O Vazio em forma de esfera. Abre buracos negros.' },
};

// Troca de Emblemas (Intendente Brom). O servidor confere tudo (eco.js → exchange).
export const EXCHANGE = {
  x_selo: { item: 'selo_desafio', n: 1, cost: 6 },
  x_pocao: { item: 'pocao_vida_a', n: 5, cost: 2 },
  x_hidromel: { item: 'hidromel_heroi', n: 3, cost: 2 },
  x_po: { item: 'po_estelar_puro', n: 2, cost: 4 },
  x_elmo: { item: 'elmo_heroi', n: 1, cost: 40 },
  x_coroa: { item: 'coroa_heroi', n: 1, cost: 40 },
  x_couraca: { item: 'couraca_heroi', n: 1, cost: 60 },
  x_gibao: { item: 'gibao_heroi', n: 1, cost: 60 },
  x_manto: { item: 'manto_heroi', n: 1, cost: 60 },
  x_anel: { item: 'anel_heroi', n: 1, cost: 50 },
  x_amuleto: { item: 'amuleto_heroi', n: 1, cost: 50 },
  x_grifo: { item: 'montaria_grifo', n: 1, cost: 80 },
};

export const NEXUS_SHOPS = {
  nexus: ['hidromel_heroi', 'pocao_vida_m', 'pocao_vida_s2', 'pocao_vida_a', 'pocao_energia_a', 'tomo_recomeco'],
};

const R = (xp, gold, items = []) => ({ xp: Math.round(xp / 2), gold, items });
export const NEXUS_QUESTS = {
  // --- Capítulo VII: O Nexus dos Heróis (começa em Eldoria, depois do Capítulo VI)
  q_s21: { island: 'eldoria', category: 'story', chapter: 7, name: 'Um Chamado Além do Selo', giver: 'veyra', turnIn: 'aurora', requires: ['q_s20'], minLevel: 50,
    text: 'O selo aguenta, mas Veyra sentiu outros dois ecos: um no mar, outro no céu. Há um lugar onde os heróis de todas as ilhas se reúnem — o Nexus. A Comandante Aurora vai receber você.',
    objectives: [{ type: 'talk', npc: 'aurora', label: 'Fale com a Comandante Aurora no Nexus dos Heróis', island: 'nexus' }], reward: R(80000, 4000, [['emblema_heroi', 3]]), scene: 'nexus' },
  q_s22: { island: 'nexus', category: 'story', chapter: 7, name: 'Os Heróis do Nexus', giver: 'aurora', requires: ['q_s21'],
    text: 'Aurora quer que você conheça o Nexus: o Coliseu dos Ecos, o Portal das Provações e o Salão dos Campeões. Depois, fale com a Mestra Ysolde.',
    objectives: [{ type: 'explore', locations: ['nex_coliseu', 'nex_portal', 'nex_salao'], label: 'Visite o Coliseu, o Portal e o Salão' }, { type: 'talk', npc: 'ysolde', label: 'Fale com a Mestra Ysolde' }], reward: R(80000, 4000, [['selo_desafio', 1]]),
    choice: { npc: 'ysolde', q: 'Ysolde pergunta: "Você luta para ficar mais forte ou para proteger alguém?"', opts: [{ id: 'forca', label: 'Para ficar mais forte.', reply: '— Honesto. As Provações vão gostar de você.' }, { id: 'proteger', label: 'Para proteger quem não pode lutar.', reply: '— Então você já é um herói. O Nexus só vai confirmar.' }] } },
  q_s23: { island: 'nexus', category: 'story', chapter: 7, name: 'O Eco no Mar', giver: 'aurora', turnIn: 'tobias', requires: ['q_s22'],
    text: 'O primeiro eco está numa ilha partida ao meio, ao sul. Os pescadores a chamam de Marés Partidas. Fale com o Velho Tobias em Porto Coralino.',
    objectives: [{ type: 'talk', npc: 'tobias', label: 'Fale com o Velho Tobias em Porto Coralino', island: 'mares' }], reward: R(90000, 5000, [['pocao_vida_m', 3]]), scene: 'mares' },
  // --- Missões do Nexus
  q_n_conhecer: { island: 'nexus', category: 'side', name: 'Rostos do Nexus', giver: 'mila', requires: ['q_s21'],
    text: 'Mila, da taverna, diz que ninguém é herói no Nexus sem conhecer quem mantém o lugar de pé.',
    objectives: [{ type: 'talk', npc: 'brom', label: 'Fale com o Intendente Brom' }, { type: 'talk', npc: 'garrick', label: 'Fale com o Arauto Garrick' }, { type: 'talk', npc: 'oswin', label: 'Fale com o Cronista Oswin' }], reward: R(50000, 3000, [['hidromel_heroi', 2], ['emblema_heroi', 2]]) },
  q_n_cronica: { island: 'nexus', category: 'explore', name: 'A Crônica do Nexus', giver: 'oswin', requires: ['q_s21'],
    text: 'O Cronista Oswin escreve a história do Nexus. Faltam algumas páginas — as que estão gravadas nas paredes.',
    objectives: [{ type: 'lore', island: 'nexus', count: 4, label: 'Registre 4 descobertas do Nexus' }, { type: 'explore', locations: ['nex_mirante'], label: 'Encontre o Mirante das Ilhas' }], reward: R(60000, 4000, [['emblema_heroi', 3]]) },
  q_n_provacao: { island: 'nexus', category: 'side', name: 'A Primeira Provação', giver: 'ysolde', requires: ['q_s22'], minLevel: 70,
    text: 'Entre no Portal das Provações, escolha o tema e a dificuldade, e vença o Guardião das Provações.',
    objectives: [{ type: 'kill', enemy: 'guardiao_provacao', count: 1, label: 'Vença o Guardião das Provações' }], reward: R(200000, 10000, [['emblema_heroi', 5]]) },
  q_n_coliseu: { island: 'nexus', category: 'side', name: 'O Primeiro Campeão', giver: 'garrick', requires: ['q_s22'], minLevel: 75,
    text: 'Garrick quer ver você na arena. Use um Selo do Desafio com ele e vença Valdris, o Campeão Caído.',
    objectives: [{ type: 'kill', enemy: 'campeao_valdris', count: 1, label: 'Vença Valdris no Coliseu dos Ecos' }], reward: R(300000, 16000, [['emblema_heroi', 6]]) },
  q_n_vorthak: { island: 'nexus', category: 'side', name: 'O Devorador de Mundos', giver: 'aurora', requires: ['q_s22'], minLevel: 75, coop: true,
    text: 'Vorthak aparece pela Fenda dos Eventos de tempos em tempos. Nenhum herói o vence sozinho. Reúna aliados no Mural de Grupos.',
    objectives: [{ type: 'kill', enemy: 'devorador_mundos', count: 1, label: 'Derrote Vorthak (evento)' }], reward: R(400000, 22000, [['emblema_heroi', 8]]) },
  q_n_morvenna: { island: 'nexus', category: 'side', name: 'A Rainha Sem Reino', giver: 'aurora', requires: ['q_s22'], minLevel: 75, coop: true,
    text: 'Morvenna quer o Nexus como reino. Esteja na Fenda quando ela aparecer.',
    objectives: [{ type: 'kill', enemy: 'rainha_vazio', count: 1, label: 'Derrote Morvenna (evento)' }], reward: R(400000, 22000, [['emblema_heroi', 8]]) },
  q_n_ecos: { island: 'nexus', category: 'side', name: 'Ecos na Fenda', giver: 'garrick', requires: ['q_s22'], minLevel: 70,
    text: 'Quando a Fenda se abre, Ecos de Herói saem lutando. Mostre a eles como se luta hoje.',
    objectives: [{ type: 'kill', enemy: 'eco_heroi', count: 6, label: 'Derrote 6 Ecos de Herói (eventos da Fenda)' }], reward: R(180000, 9000, [['emblema_heroi', 4]]) },
};

export const NEXUS_CHAPTERS = [
  { n: 7, name: 'O Nexus dos Heróis', desc: 'Dois ecos além do selo: um no mar, outro no céu. A Comandante Aurora reúne os heróis.' },
];
export const NEXUS_SCENES = {
  nexus: { lines: ['Uma cidadela entre as ilhas, construída sobre um eco antigo.', 'O Nexus dos Heróis.'], pan: true },
};

export const NEXUS_EVENTS = {
  nexus: [
    { type: 'invasao', name: 'Ecos na Fenda', desc: 'Ecos de Herói saem da Fenda dos Eventos!', x: -96, z: -60, r: 28, dur: 300, enemies: [['eco_heroi', 6, 76]], goal: 6, reward: { xp: 90000, gold: 10000, items: [['emblema_heroi', 2]] } },
    { type: 'raro', name: 'Avatar do Eco', desc: 'Algo enorme atravessou a Fenda…', x: -96, z: -66, r: 10, dur: 420, enemies: [['avatar_eco', 1, 78]], goal: 1, reward: { xp: 120000, gold: 14000, items: [['emblema_heroi', 3]] } },
    { type: 'tesouro', name: 'Chuva de Estrelas', desc: 'Estrelas caíram na Praça dos Heróis!', x: 20, z: 30, r: 6, dur: 360, reward: { xp: 40000, gold: 9000, items: [['po_estelar_puro', 1], ['emblema_heroi', 1]] } },
  ],
};

export const NEXUS_CHESTS = {
  nch_mirante: { island: 'nexus', x: 114, z: 74, rich: true, loot: [['emblema_heroi', 3], ['hidromel_heroi', 2]], gold: 6000 },
  nch_coliseu: { island: 'nexus', x: -30, z: -104, loot: [['pocao_vida_a', 3], ['emblema_heroi', 1]], gold: 4000 },
};

export const NEXUS_LORE = {
  l_nex_1: { island: 'nexus', x: 12, z: 46, kind: 'estatua', title: 'Estátua dos Primeiros Heróis', text: 'Quatro heróis de costas uns para os outros, um olhando para cada ilha. Há um pedestal vazio — “para o próximo”.' },
  l_nex_2: { island: 'nexus', x: -64, z: 62, kind: 'inscricao', title: 'Balcão da Taverna', text: 'Centenas de nomes riscados na madeira. Mila diz que é tradição: quem volta da Provação 5 assina.' },
  l_nex_3: { island: 'nexus', x: 64, z: 62, kind: 'inscricao', title: 'Parede dos Campeões', text: '“Valdris venceu cem vezes. Na centésima primeira, decidiu nunca mais sair da arena.”' },
  l_nex_4: { island: 'nexus', x: 14, z: -54, kind: 'inscricao', title: 'Portão do Coliseu', text: '“Aqui, os ecos lutam de novo. E perdem de novo. É o que os mantém em paz.”' },
  l_nex_5: { island: 'nexus', x: 84, z: -30, kind: 'diario', title: 'Nota de Ysolde', text: '“O Portal mostra o que o herói teme. Por isso cada Provação é diferente.”' },
  l_nex_6: { island: 'nexus', x: -82, z: -46, kind: 'fragmento', relic: 'eco_fenda', title: 'Eco da Fenda', text: 'Um cristal que repete, baixinho, a última coisa que alguém disse perto dele.' },
};

// Emotes (relayados pelo servidor com limite de frequência)
export const EMOTES = { acenar: '👋 Acenar', aplaudir: '👏 Aplaudir', danca: '💃 Dançar', reverencia: '🙇 Reverência', comemorar: '🎉 Comemorar', sentar: '🪑 Sentar', rir: '😂 Rir', apontar: '👉 Apontar' };
// Mural de Grupos (LFG)
export const LFG_ACTS = { coliseu: 'Coliseu dos Ecos', provacao: 'Provação dos Ecos', evento: 'Chefe de evento (Fenda)', masmorra: 'Masmorra', chefe: 'Chefe regional', missao: 'Missões', conversa: 'Só conversar' };
export const LFG = { max: 40, ttl: 15 * 60 * 1000, cooldown: 30 * 1000, maxText: 80 };
