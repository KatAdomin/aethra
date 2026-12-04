// content/almas.js — Ilha das Almas Perdidas (níveis 30–40) e suas masmorras (Atualização 3.0).
// Dados puros: importados pelo cliente e pelo servidor.

export const ALMAS_INFO = {
  name: 'Ilha das Almas Perdidas', seed: 4040, active: true, level: '30-40', minLevel: 28, requiresVisit: 'vulcao',
  desc: 'Florestas de árvores gigantes, ruínas de Eryndor, lagos luminosos, pedras flutuantes e o colossal Coração da Ilha.',
  bounds: { cx: 0, cz: 20, r: 214 }, respawn: { x: 0, z: 112 }, port: { x: 4, z: 152 },
  mapReward: { xp: 9000, items: [['amuleto_lumen', 1], ['pocao_vida_s', 4]] }, weather: { sol: 0.45, neblina: 0.3, chuva: 0.15, tempestade: 0.1 },
  nightFog: true, // a névoa sobe ao anoitecer
};

export const ALMAS_DUNGEONS = {
  dg_biblioteca: { name: 'Biblioteca Esquecida', island: 'almas', level: '32-36', minLevel: 30, rec: 32, theme: 'biblioteca',
    entrance: { x: -72, z: -46 }, exitTo: { x: -66, z: -38 },
    rooms: [[0, 0, 18, 18], [0, -34, 24, 20], [-28, -64, 22, 22], [0, -96, 26, 24], [0, -138, 36, 34]],
    traps: [{ kind: 'runas', x: 0, z: -20, w: 8, d: 6, period: 2.4 }, { kind: 'runas', x: -14, z: -64, w: 6, d: 8, period: 2.0 }, { kind: 'runas', x: 0, z: -116, w: 10, d: 6, period: 2.2 }],
    // sala 2: acender as três runas na ordem certa (a dica está na inscrição da sala)
    puzzle: { room: 2, kind: 'runas', order: [1, 2, 0], pillars: [[-36, -58], [-20, -58], [-28, -72]], hint: 'Primeiro a lua, depois o sol, por fim a estrela.', names: ['Estrela', 'Lua', 'Sol'] },
    chests: [{ id: 'dgl_c1', x: 9, z: -42, loot: [['pagina_arcana', 3], ['pocao_vida_s', 1]], gold: 420 },
      { id: 'dgl_sec', x: -38, z: -72, secret: true, needs: 'puzzle:2', loot: [['tinta_eterna', 2], ['grimorio_fragmento', 1]], gold: 600 },
      { id: 'dgl_boss', x: 0, z: -150, rich: true, loot: [['grimorio_eterno', 1]], gold: 1200, afterBoss: true, perRun: true, lootCh: 0.35 }] },
  dg_abismo: { name: 'Abismo Cristalino', island: 'almas', level: '38-40', minLevel: 35, rec: 38, theme: 'abismo',
    entrance: { x: 124, z: 104 }, exitTo: { x: 118, z: 96 },
    rooms: [[0, 0, 18, 18], [24, -34, 22, 22], [0, -68, 26, 26], [-26, -100, 22, 22], [0, -140, 36, 36]],
    traps: [{ kind: 'cristais', x: 12, z: -34, w: 6, d: 6, period: 2.0 }, { kind: 'cristais', x: -13, z: -100, w: 6, d: 8, period: 1.8 }],
    // sala 2: abismo com plataformas (cair = voltar ao início da sala com dano)
    chasm: { room: 2, x: 0, z: -68, w: 20, d: 14, platforms: [[-6, -64, 3.2], [0, -70, 3.0], [6, -64, 3.2], [0, -58, 3.0], [-4, -75, 2.8], [4, -75, 2.8]], moving: [{ x0: -6, x1: 6, z: -78, r: 2.6, speed: 0.5 }] },
    // sala 3: pilares de cristal precisam ser destruídos para abrir a porta
    pillars: { room: 3, list: [[-32, -94], [-20, -94], [-26, -108]], hp: 1 },
    chests: [{ id: 'dga_c1', x: 30, z: -40, loot: [['cristal_prismatico', 2], ['pocao_vida_s', 2]], gold: 600 },
      { id: 'dga_sec', x: 0, z: -57.5, secret: true, loot: [['fragmento_estelar', 2], ['po_estelar', 3]], gold: 800 },
      { id: 'dga_boss', x: 0, z: -152, rich: true, loot: [['coracao_prismatico', 1], ['montaria_raposa', 1]], gold: 1600, afterBoss: true, perRun: true, lootCh: 0.3 }] },
};

export const ALMAS_LOCATIONS = {
  almas_porto: { island: 'almas', name: 'Porto dos Esquecidos', x: 4, z: 140, r: 20 },
  almas_lumen: { island: 'almas', name: 'Vila de Lúmen', x: 0, z: 104, r: 30 },
  almas_floresta: { island: 'almas', name: 'Floresta dos Antigos', x: -98, z: 34, r: 42 },
  almas_lago: { island: 'almas', name: 'Lago das Almas', x: 92, z: 46, r: 30 },
  almas_eryndor: { island: 'almas', name: 'Ruínas de Eryndor', x: 4, z: 22, r: 26 },
  almas_jardim: { island: 'almas', name: 'Jardim Suspenso', x: 104, z: -44, r: 22 },
  almas_cemiterio: { island: 'almas', name: 'Cemitério dos Reis', x: -92, z: 112, r: 24 },
  almas_biblioteca: { island: 'almas', name: 'Biblioteca Perdida', x: -72, z: -52, r: 18 },
  almas_torre: { island: 'almas', name: 'Torre dos Ecos', x: 62, z: -104, r: 14 },
  almas_santuario: { island: 'almas', name: 'Santuário das Almas', x: -24, z: -118, r: 20 },
  almas_abismo: { island: 'almas', name: 'Abismo Cristalino', x: 124, z: 98, r: 16 },
  almas_coracao: { island: 'almas', name: 'Coração da Ilha', x: 0, z: -46, r: 24 },
  almas_mirante: { island: 'almas', name: 'Mirante das Estrelas', x: -150, z: -70, r: 9, secret: true },
  almas_gruta: { island: 'almas', name: 'Gruta Luminosa', x: 160, z: 20, r: 9, secret: true },
};

export const ALMAS_SPAWNS = {
  almas: [
    { type: 'besta_floresta', x: -98, z: 30, n: 3, lvl: [30, 31], r: 14 },
    { type: 'besta_floresta', x: -60, z: 60, n: 2, lvl: [31, 32], r: 10 },
    { type: 'espirito_errante', x: -90, z: 108, n: 4, lvl: [31, 32], r: 12 },
    { type: 'guardiao_runico', x: 4, z: 20, n: 3, lvl: [32, 33], r: 10 },
    { type: 'arqueiro_esquecido', x: 12, z: 12, n: 2, lvl: [32, 33], r: 10 },
    { type: 'cristalino', x: 92, z: 46, n: 4, lvl: [33, 34], r: 14 },
    { type: 'cristalino', x: 120, z: 90, n: 3, lvl: [35, 36], r: 10 },
    { type: 'sentinela_antiga', x: 104, z: -40, n: 3, lvl: [34, 35], r: 12 },
    { type: 'arqueiro_esquecido', x: 60, z: -96, n: 3, lvl: [35, 36], r: 10 },
    { type: 'sentinela_antiga', x: -72, z: -40, n: 2, lvl: [33, 34], r: 8 },
    { type: 'espirito_errante', x: -40, z: -100, n: 3, lvl: [36, 37], r: 12 },
    { type: 'guardiao_runico', x: 0, z: -36, n: 2, lvl: [37, 38], r: 10 },
    { type: 'aurelion', x: -24, z: -124, n: 1, lvl: [39, 39], r: 1 },
    { type: 'seraphel', x: 0, z: -58, n: 1, lvl: [40, 40], r: 1 },
  ],
  dg_biblioteca: [
    { type: 'tomo_vivo', x: 0, z: -34, n: 3, lvl: [32, 33], r: 6, room: 1 },
    { type: 'espirito_errante', x: 0, z: -38, n: 1, lvl: [33, 33], r: 4, room: 1 },
    { type: 'sentinela_antiga', x: -28, z: -64, n: 2, lvl: [33, 34], r: 5, room: 2 },
    { type: 'tomo_vivo', x: 0, z: -96, n: 3, lvl: [34, 34], r: 7, room: 3 },
    { type: 'guardiao_runico', x: 0, z: -100, n: 1, lvl: [34, 35], r: 4, room: 3 },
    { type: 'bibliotecario', x: 0, z: -140, n: 1, lvl: [36, 36], r: 1, room: 4 },
  ],
  dg_abismo: [
    { type: 'cristalino', x: 24, z: -34, n: 3, lvl: [38, 38], r: 6, room: 1 },
    { type: 'sentinela_antiga', x: 0, z: -84, n: 2, lvl: [38, 39], r: 4, room: 2 },
    { type: 'cristalino', x: -26, z: -100, n: 2, lvl: [39, 39], r: 6, room: 3 },
    { type: 'coracao_cristal', x: 0, z: -142, n: 1, lvl: [40, 40], r: 1, room: 4 },
  ],
};
// Chefes mundiais novos nas outras ilhas (controlados pelo servidor quando online)
export const EXTRA_SPAWNS = {
  brumas: [{ type: 'nyxara', x: -40, z: -30, n: 1, lvl: [20, 20], r: 1 }],
};

export const ALMAS_SHOPS = {
  almas: ['pocao_vida_s', 'pocao_energia_g', 'elixir_lumen', 'tonico_espirito', 'espada_eryndor', 'machado_sentinela', 'cajado_lumen', 'elmo_eryndor', 'manto_lumen', 'anel_eco', 'tomo_recomeco'],
};

// Linha principal (história de Eryndor) + secundárias. category: main | side | prof | explore
export const ALMAS_QUESTS = {
  q_a_chegada: { island: 'almas', category: 'main', name: 'Terra das Almas', giver: 'brask', turnIn: 'lyra_lumen', requires: ['q_v_colosso'], minLevel: 28,
    text: 'Brask ouviu falar de uma ilha onde as almas não descansam. Ao atingir o nível 28, viaje à Ilha das Almas Perdidas e procure Lyra, a líder de Lúmen.',
    objectives: [{ type: 'talk', npc: 'lyra_lumen', label: 'Fale com Lyra em Lúmen', island: 'almas' }], reward: { xp: 9000, gold: 600, items: [['pocao_vida_s', 3]] } },
  q_a_lumen: { island: 'almas', category: 'main', name: 'A Luz de Lúmen', giver: 'lyra_lumen', requires: ['q_a_chegada'],
    text: 'Lyra pede que você fale com Eron, o arqueólogo, e com Thoren, o ferreiro, para entender o que aconteceu com Eryndor.',
    objectives: [{ type: 'talk', npc: 'eron', label: 'Fale com Eron' }, { type: 'talk', npc: 'thoren', label: 'Fale com Thoren' }], reward: { xp: 6000, gold: 400, items: [['tonico_espirito', 3]] } },
  q_a_bestas: { island: 'almas', category: 'side', name: 'Feras dos Antigos', giver: 'lyra_lumen', requires: ['q_a_chegada'],
    text: 'Bestas da Floresta atacam os coletores na Floresta dos Antigos.',
    objectives: [{ type: 'kill', enemy: 'besta_floresta', count: 6, label: 'Derrote Bestas da Floresta', at: [-98, 30] }], reward: { xp: 12000, gold: 700, items: [['capuz_lumen', 1]] } },
  q_a_eryndor: { island: 'almas', category: 'main', name: 'Ecos de Eryndor', giver: 'eron', requires: ['q_a_lumen'],
    text: 'Eron precisa de uma Placa de Eryndor, guardada pelos Guardiões de Pedra Rúnicos nas ruínas.',
    objectives: [{ type: 'kill', enemy: 'guardiao_runico', count: 4, label: 'Derrote Guardiões Rúnicos', at: [4, 20] }, { type: 'find', item: 'placa_eryndor', label: 'Encontre a Placa de Eryndor', at: [4, 16] }],
    reward: { xp: 15000, gold: 900, skillPoints: 1 } },
  q_a_inscricoes: { island: 'almas', category: 'explore', name: 'Inscrições Perdidas', giver: 'eron', requires: ['q_a_lumen'],
    text: 'Eron quer cópias das inscrições antigas espalhadas pela ilha. Procure pedras marcadas e diários (Diário → Descobertas).',
    objectives: [{ type: 'lore', island: 'almas', count: 3, label: 'Registre descobertas na Ilha das Almas' }], reward: { xp: 11000, gold: 800, items: [['tinta_eterna', 2]] } },
  q_a_cristais: { island: 'almas', category: 'prof', name: 'Luz Prismática', giver: 'thoren', requires: ['q_a_lumen'],
    text: 'Thoren precisa de Cristal Prismático (Mineração 26) dos arredores do Lago das Almas.',
    objectives: [{ type: 'collect', item: 'cristal_prismatico', count: 4, label: 'Colete Cristal Prismático', at: [96, 30] }], reward: { xp: 10000, gold: 700, items: [['lingote_lumen', 3]] } },
  q_a_mapa: { island: 'almas', category: 'explore', name: 'Atlas das Almas', giver: 'lyra_lumen', requires: ['q_a_lumen'],
    text: 'Mapeie o lago, o jardim suspenso, o cemitério e a torre dos ecos.',
    objectives: [{ type: 'explore', locations: ['almas_lago', 'almas_jardim', 'almas_cemiterio', 'almas_torre'], label: 'Explore os locais' }], reward: { xp: 14000, gold: 900, specPoints: 1 } },
  q_a_espiritos: { island: 'almas', category: 'main', name: 'Almas Inquietas', giver: 'nym', requires: ['q_a_eryndor'],
    text: 'Nym diz que os Espíritos Errantes do Cemitério dos Reis guardam memórias. Liberte-os.',
    objectives: [{ type: 'kill', enemy: 'espirito_errante', count: 6, label: 'Liberte Espíritos Errantes', at: [-90, 108] }], reward: { xp: 18000, gold: 1000, items: [['amuleto_lumen', 1]] } },
  q_a_cervo: { island: 'almas', category: 'side', name: 'O Cervo Ancestral', giver: 'nym', requires: ['q_a_espiritos'],
    text: 'Um cervo de luz vaga pela floresta. Nym acredita que ele aceitará quem levar Flores Lunares do Jardim Suspenso.',
    objectives: [{ type: 'collect', item: 'flor_estelar', count: 3, label: 'Colete Flor Estelar', at: [104, -40] }, { type: 'talk', npc: 'nym', label: 'Volte a Nym' }], reward: { xp: 16000, gold: 600, items: [['montaria_cervo', 1]] } },
  q_a_biblioteca: { island: 'almas', category: 'main', name: 'A Biblioteca Esquecida', giver: 'eron', requires: ['q_a_espiritos'],
    text: 'O conhecimento de Eryndor está na Biblioteca Esquecida. Entre na masmorra (grupo recomendado) e derrote o Bibliotecário Eterno.',
    objectives: [{ type: 'kill', enemy: 'bibliotecario', count: 1, label: 'Derrote o Bibliotecário Eterno', at: [-72, -46] }], reward: { xp: 26000, gold: 1600, specPoints: 1 } },
  q_a_sentinelas: { island: 'almas', category: 'side', name: 'Olhos da Torre', giver: 'maelis', requires: ['q_a_lumen'],
    text: 'Maelis paga bem por núcleos de Sentinelas Antigas, que flutuam perto da Torre dos Ecos e do Jardim Suspenso.',
    objectives: [{ type: 'kill', enemy: 'sentinela_antiga', count: 5, label: 'Derrote Sentinelas Antigas', at: [104, -40] }], reward: { xp: 17000, gold: 1400, items: [['nucleo_sentinela', 2]] } },
  q_a_aurelion: { island: 'almas', category: 'main', name: 'O Guardião Esquecido', giver: 'nym', requires: ['q_a_biblioteca'],
    text: 'Aurelion, o Guardião Esquecido, ainda protege o Santuário das Almas, mesmo sem ninguém a quem servir. Derrote-o para libertar sua alma.',
    objectives: [{ type: 'kill', enemy: 'aurelion', count: 1, label: 'Derrote Aurelion', at: [-24, -124] }], reward: { xp: 40000, gold: 2600, items: [['montaria_corcel', 1]] } },
  q_a_abismo: { island: 'almas', category: 'main', name: 'O Coração de Cristal', giver: 'lyra_lumen', requires: ['q_a_aurelion'],
    text: 'Com Aurelion em paz, o Abismo Cristalino se abriu. Algo pulsa lá no fundo. Leve um grupo e destrua o Coração de Cristal.',
    objectives: [{ type: 'kill', enemy: 'coracao_cristal', count: 1, label: 'Destrua o Coração de Cristal', at: [124, 104] }], reward: { xp: 60000, gold: 4000, specPoints: 2 } },
  q_a_seraphel: { island: 'almas', category: 'special', name: 'O Eco Eterno', giver: 'nym', requires: ['q_a_abismo'],
    text: 'Seraphel, o Eco Eterno, desperta no Coração da Ilha em horários marcados (veja o Calendário). É um chefe mundial: reúna aventureiros.',
    objectives: [{ type: 'kill', enemy: 'seraphel', count: 1, label: 'Derrote Seraphel', at: [0, -58] }], reward: { xp: 80000, gold: 6000, items: [['eco_seraphel', 1]] } },
};

// Missões novas nas ilhas antigas (3.0)
export const QUESTS3_OLD = {
  q_alv_montaria: { island: 'alvorecer', category: 'side', name: 'Um Cavalo para a Estrada', giver: 'tessa', requires: ['q_ervas'], minLevel: 5,
    text: 'Tessa conhece um criador de cavalos. Leve a ela 10 Madeira e 6 Minério de Ferro para pagar a sela.',
    objectives: [{ type: 'collect', item: 'madeira', count: 10, label: 'Junte Madeira' }, { type: 'collect', item: 'minerio', count: 6, label: 'Junte Minério de Ferro' }], reward: { xp: 400, gold: 100, items: [['montaria_cavalo', 1]] } },
  q_alv_diario: { island: 'alvorecer', category: 'explore', name: 'Histórias da Ilha', giver: 'bram', requires: ['q_medalhao'],
    text: 'Bram conta que viajantes deixaram registros pela ilha. Encontre duas descobertas (pedras, diários ou estátuas).',
    objectives: [{ type: 'lore', island: 'alvorecer', count: 2, label: 'Registre descobertas no Alvorecer' }], reward: { xp: 500, gold: 120, items: [['pocao_vida_g', 2]] } },
  q_alv_pesca: { island: 'alvorecer', category: 'prof', name: 'Isca e Paciência', giver: 'ivo', requires: ['q_despertar'],
    text: 'Ivo quer ver você pescar. Traga 5 Peixes Prateados.',
    objectives: [{ type: 'collect', item: 'peixe_comum', count: 5, label: 'Pesque Peixes Prateados' }], reward: { xp: 350, gold: 90, items: [['peixe_assado', 3]] } },
  q_b_lobo: { island: 'brumas', category: 'side', name: 'O Lobo da Névoa', giver: 'oren', requires: ['q_b_aranhas'],
    text: 'Oren cria lobos brumais. Prove seu valor derrotando 8 aranhas e um Espectro, e ele lhe dará um filhote já crescido.',
    objectives: [{ type: 'kill', enemy: 'aranha', count: 8, label: 'Derrote Aranhas Brumais', at: [-92, 34] }, { type: 'kill', enemy: 'espectro', count: 1, label: 'Derrote um Espectro (noite)', at: [-88, 40] }], reward: { xp: 2600, gold: 300, items: [['montaria_lobo', 1]] } },
  q_b_ruinas_lore: { island: 'brumas', category: 'explore', name: 'Memórias de Aeloria', giver: 'oren', requires: ['q_b_chegada'],
    text: 'Procure registros da civilização de Aeloria espalhados pela ilha.',
    objectives: [{ type: 'lore', island: 'brumas', count: 3, label: 'Registre descobertas nas Brumas' }], reward: { xp: 3000, gold: 350, items: [['fragmento_runico', 1]] } },
  q_b_nyxara: { island: 'brumas', category: 'special', name: 'A Rainha das Brumas', giver: 'oren', requires: ['q_b_hidra'],
    text: 'Nyxara, a Rainha das Brumas, surge sobre a ilha em horários marcados (veja o Calendário). É um chefe mundial.',
    objectives: [{ type: 'kill', enemy: 'nyxara', count: 1, label: 'Derrote Nyxara', at: [-40, -30] }], reward: { xp: 8000, gold: 1200, items: [['veu_nyxara', 1]] } },
  q_v_lagarto: { island: 'vulcao', category: 'side', name: 'Montaria de Fogo', giver: 'hilda', requires: ['q_v_obsidiana'],
    text: 'Hilda doma lagartos vulcânicos. Traga carapaças de magma e um rubi ígneo para pagar a sela de obsidiana.',
    objectives: [{ type: 'collect', item: 'carapaca_magma', count: 8, label: 'Junte Carapaças de Magma' }, { type: 'collect', item: 'rubi_igneo', count: 1, label: 'Junte um Rubi Ígneo' }], reward: { xp: 5200, gold: 500, items: [['montaria_lagarto', 1]] } },
  q_v_forja: { island: 'vulcao', category: 'prof', name: 'Prova da Forja', giver: 'hilda', requires: ['q_v_chegada'],
    text: 'Mostre a Hilda que sabe forjar: produza 3 Lingotes de Prata na bigorna.',
    objectives: [{ type: 'craft', recipe: 'r_lingote_prata', count: 3, label: 'Produza Lingotes de Prata' }], reward: { xp: 3800, gold: 400, items: [['martelo_mestre', 1]] } },
  q_v_lore: { island: 'vulcao', category: 'explore', name: 'Cinzas da História', giver: 'tomas', requires: ['q_v_chegada'],
    text: 'Os antigos mineradores gravavam avisos nas pedras. Encontre três deles.',
    objectives: [{ type: 'lore', island: 'vulcao', count: 3, label: 'Registre descobertas no Vulcão' }], reward: { xp: 5000, gold: 500, items: [['cinza_viva', 4]] } },
};

export const ALMAS_EVENTS = {
  almas: [
    { type: 'invasao', name: 'Despertar dos Guardiões', desc: 'Guardiões Rúnicos marcham sobre Lúmen!', x: 0, z: 96, r: 24, dur: 300, enemies: [['guardiao_runico', 5, 33]], goal: 5, reward: { xp: 9000, gold: 1200, items: [['pocao_vida_s', 2]] } },
    { type: 'raro', name: 'Besta Alfa dos Antigos', desc: 'Uma Besta colossal ruge na Floresta dos Antigos.', x: -98, z: 30, r: 10, dur: 360, enemies: [['besta_floresta', 1, 38, true]], goal: 1, reward: { xp: 11000, gold: 1500, items: [['essencia_antiga', 3]] } },
    { type: 'tesouro', name: 'Relicário de Eryndor', desc: 'A névoa revelou um relicário nas ruínas.', x: 16, z: 8, r: 6, dur: 360, reward: { xp: 7000, gold: 1300, items: [['tinta_eterna', 2]] } },
    { type: 'florada', name: 'Chuva de Estrelas', desc: 'Flores estelares brotaram no Jardim Suspenso.', x: 100, z: -40, r: 16, dur: 300, nodes: 5, reward: { xp: 2500, gold: 0, items: [] } },
    { type: 'caravana', name: 'Peregrinos de Lúmen', desc: 'Escolte os peregrinos do porto até as ruínas.', x: 4, z: 136, path: [[4, 136], [2, 104], [4, 60], [4, 34]], r: 8, dur: 300, enemies: [['espirito_errante', 4, 33]], reward: { xp: 9500, gold: 1300, items: [['po_estelar', 3]] } },
  ],
};
