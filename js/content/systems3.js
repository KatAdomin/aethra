// content/systems3.js — dados dos sistemas da Atualização 3.0 (puros: cliente e servidor).
// Conjuntos, especializações, montarias, cosméticos, descobertas (lore), relíquias, conquistas,
// bestiário, diárias/semanais, calendário, chefes mundiais, encantamentos, guildas.

// ---------------------------------------------------------------- CONJUNTOS
// Bônus por peças equipadas (2 / 4 / 5). Valores somados em rules.js → computeStats.
export const SETS = {
  combatente: { name: 'Conjunto do Combatente', b2: { physDmg: 0.06 }, b4: { physDmg: 0.06, maxHp: 0.06 }, b5: { trait: 'furia_sangue' }, desc5: '+12% de dano com menos de 50% de vida.' },
  arcanista: { name: 'Conjunto do Arcanista', b2: { magicDmg: 0.06 }, b4: { magicDmg: 0.06, energyRegen: 0.15 }, b5: { trait: 'sobrecarga' }, desc5: 'Habilidades custam 15% menos energia.' },
  guardiao: { name: 'Conjunto do Guardião', b2: { dr: 0.04 }, b4: { dr: 0.04, heal: 0.15 }, b5: { trait: 'baluarte' }, desc5: 'Bloqueios perfeitos curam 6% da vida máxima.' },
  explorador: { name: 'Conjunto do Explorador de Lúmen', b2: { speed: 0.04 }, b4: { speed: 0.03, crit: 0.03 }, b5: { trait: 'trilha' }, desc5: '+15% de XP de profissões de coleta e coleta mais rápida.' },
  diva: { name: 'Conjunto da Diva', b2: { speed: 0.04 }, b4: { energyRegen: 0.12, crit: 0.03 }, b5: { heal: 0.1, physDmg: 0.04, magicDmg: 0.04 }, desc5: '+10% de cura, +4% de dano físico e +4% de dano mágico.' },
  artesao: { name: 'Conjunto do Mestre Artesão', b2: { profXp: 0.1 }, b4: { profXp: 0.1, quality: 0.08 }, b5: { trait: 'mestria' }, desc5: '+10% de chance de qualidade superior e de não gastar materiais.' },
};
export const TRAITS = {
  alvorada: 'Acertos críticos restauram 3% da vida máxima.',
  eco: '15% de chance de o golpe ecoar e causar +40% de dano.',
  prisma: 'Acertos têm 20% de chance de aplicar queimadura, lentidão ou veneno.',
  sombra: 'Esquivas perfeitas concedem +25% de chance de crítico por 4 s.',
  executor: '+25% de dano contra alvos com menos de 30% de vida.',
  furia_sangue: '+12% de dano com menos de 50% de vida.',
  sobrecarga: 'Habilidades custam 15% menos energia.',
  baluarte: 'Bloqueios perfeitos curam 6% da vida máxima.',
  trilha: '+15% de XP de coleta e coleta 15% mais rápida.',
  mestria: '+10% de chance de qualidade superior e de não gastar materiais.',
};

// ---------------------------------------------------------------- ESPECIALIZAÇÕES
// Pontos: 1 a cada 3 níveis a partir do 10 (10, 13, … 40) + missões. Livres: combine as trilhas.
export const SPEC_LEVELS = [10, 13, 16, 19, 22, 25, 28, 31, 34, 37, 40];
export const SPECS = {
  combatente: { name: 'Combatente', color: '#ff7a5a', aura: 0xff5a3a, desc: 'Armas físicas, resistência e combate corpo a corpo.',
    nodes: [
      { id: 'c_mao', name: 'Mão Pesada', max: 3, desc: '+4% de dano físico por nível.', bonus: { physDmg: 0.04 } },
      { id: 'c_pele', name: 'Pele Curtida', max: 3, desc: '+3% de vida máxima por nível.', bonus: { maxHp: 0.03 } },
      { id: 'c_sede', name: 'Sede de Batalha', max: 2, desc: 'Acertos críticos recuperam 4 de energia por nível.', bonus: { critEnergy: 4 } },
      { id: 'c_combo', name: 'Executar Combo', max: 2, desc: 'Finalizadores de combo causam +12% de dano por nível.', bonus: { finisher: 0.12 } },
      { id: 'c_furia', name: 'Fúria Desperta', max: 1, req: 6, desc: 'Libera a habilidade Golpe Tempestade e a aura do Combatente.', bonus: { skill: 'golpe_tempestade', aura: 'combatente' } },
      { id: 'c_mestre', name: 'Mestre de Armas', max: 3, req: 8, desc: '+3% de velocidade de ataque por nível.', bonus: { atkSpeed: 0.03 } },
    ] },
  arcanista: { name: 'Arcanista', color: '#b07bff', aura: 0xb07bff, desc: 'Magia, elementos, longo alcance e controle.',
    nodes: [
      { id: 'a_foco', name: 'Foco Arcano', max: 3, desc: '+4% de dano mágico por nível.', bonus: { magicDmg: 0.04 } },
      { id: 'a_fluxo', name: 'Fluxo de Mana', max: 3, desc: '+6% de regeneração de energia por nível.', bonus: { energyRegen: 0.06 } },
      { id: 'a_elem', name: 'Afinidade Elemental', max: 2, desc: '+8% de chance de aplicar estados elementais por nível.', bonus: { statusCh: 0.08 } },
      { id: 'a_prec', name: 'Precisão Mística', max: 2, desc: '+3% de chance de crítico por nível.', bonus: { crit: 0.03 } },
      { id: 'a_conv', name: 'Convergência', max: 1, req: 6, desc: 'Libera a habilidade Prisão Arcana e a aura do Arcanista.', bonus: { skill: 'prisao_arcana', aura: 'arcanista' } },
      { id: 'a_sobre', name: 'Sobrecarga', max: 3, req: 8, desc: '-4% de custo de energia por nível.', bonus: { costRed: 0.04 } },
    ] },
  guardiao: { name: 'Guardião', color: '#ffd36b', aura: 0xffd36b, desc: 'Proteção, cura, suporte e sobrevivência.',
    nodes: [
      { id: 'g_baluarte', name: 'Baluarte', max: 3, desc: '-2% de dano recebido por nível.', bonus: { dr: 0.02 } },
      { id: 'g_maos', name: 'Mãos Curadoras', max: 3, desc: '+6% de cura por nível.', bonus: { heal: 0.06 } },
      { id: 'g_reflexo', name: 'Reflexo', max: 2, desc: 'Janela de esquiva e bloqueio perfeitos +0,05 s por nível.', bonus: { perfect: 0.05 } },
      { id: 'g_vinculo', name: 'Vínculo', max: 2, desc: 'Habilidades de suporte +10% de efeito por nível.', bonus: { support: 0.1 } },
      { id: 'g_santuario', name: 'Santuário', max: 1, req: 6, desc: 'Libera a habilidade Santuário e a aura do Guardião.', bonus: { skill: 'santuario', aura: 'guardiao' } },
      { id: 'g_inabalavel', name: 'Inabalável', max: 3, req: 8, desc: '+3% de vida máxima e +2 de vida/s por nível.', bonus: { maxHp: 0.03, hpRegen: 2 } },
    ] },
};
// Habilidades liberadas pelas especializações (custos e tempos de recarga validados no servidor)
export const SKILLS3 = {
  golpe_tempestade: { name: 'Golpe Tempestade', kind: 'active', max: 3, cost: 38, cd: 12, req: { level: 22 }, spec: 'c_furia', school: 'fisico', desc: 'Salto e impacto que atordoa e interrompe canalizações.' },
  prisao_arcana: { name: 'Prisão Arcana', kind: 'active', max: 3, cost: 42, cd: 15, req: { level: 22 }, spec: 'a_conv', school: 'magia', desc: 'Prende inimigos numa área: congelados por 2 s e +15% de dano mágico recebido.' },
  santuario: { name: 'Santuário', kind: 'active', max: 3, cost: 50, cd: 26, req: { level: 22 }, spec: 'g_santuario', school: 'suporte', party: true, desc: 'Círculo sagrado: cura contínua e -20% de dano recebido para o grupo por 8 s.' },
};

// ---------------------------------------------------------------- MONTARIAS
export const MOUNTS = {
  cavalo: { name: 'Cavalo das Planícies', model: 'horse', color: 0x8a5a3a, mane: 0x2b1d14, speed: 1.6, source: 'Missão "Um Cavalo para a Estrada" (Tessa) ou loja da Tessa.' },
  lobo: { name: 'Lobo das Brumas', model: 'wolf', color: 0x8fa8b0, mane: 0xdfe6ee, speed: 1.7, source: 'Missão "O Lobo da Névoa" (Oren) · raro de Nyxara.' },
  javali: { name: 'Javali de Guerra', model: 'boar', color: 0x5a3a2a, mane: 0x2a1a10, speed: 1.6, source: 'Conquista "Caçador Implacável".' },
  raposa: { name: 'Raposa Cristalina', model: 'fox', color: 0x9fe8ff, mane: 0xffffff, speed: 1.8, glow: 0x9fe8ff, source: 'Coração de Cristal (Abismo Cristalino).' },
  lagarto: { name: 'Lagarto Vulcânico', model: 'lizard', color: 0xc0392b, mane: 0xff7a2a, speed: 1.7, glow: 0xff6a2a, source: 'Missão "Montaria de Fogo" (Hilda).' },
  cervo: { name: 'Cervo Ancestral', model: 'stag', color: 0xe8d8a0, mane: 0x7dff9a, speed: 1.8, glow: 0xfff0a0, source: 'Missão "O Cervo Ancestral" (Nym).' },
  dunas: { name: 'Escaravelho das Dunas', model: 'beetle', color: 0xd9b07a, mane: 0x6a4a2a, speed: 1.7, source: 'Evento especial "Caçada das Criaturas Raras".' },
  corcel: { name: 'Corcel das Almas', model: 'horse', color: 0xbfe0ff, mane: 0xffffff, speed: 2.0, glow: 0xbfe0ff, ghost: true, source: 'Aurelion (missão) · raro de Seraphel.' },
  tartaruga: { name: 'Tartaruga das Marés', model: 'turtle', color: 0x5aa88a, mane: 0x2a6a6a, speed: 1.75, glow: 0x7affe0, source: 'Missão "Casco de Coral" (Lia) · raro do Kraken Rei.' },
  camelo: { name: 'Camelo de Sahrim', model: 'camel', color: 0xd8b070, mane: 0x8a5a2a, speed: 1.9, source: 'Missão "A Caravana Perdida" (Omar) ou loja da Samira.' },
  grifo: { name: 'Grifo de Aeris', model: 'griffin', color: 0xc89a5a, mane: 0xffd36b, speed: 2.1, glow: 0xfff0a0, source: 'Missão "Asas Próprias" (Kaia) · raro de Aethon.' },
};
export const MOUNT_BLOCKED_REGIONS = ['dg_brumas', 'dg_vulcao', 'dg_biblioteca', 'dg_abismo', 'dg_naufragio', 'dg_piramide', 'dg_cidadela', 'dg_provacao', 'mar'];

// ---------------------------------------------------------------- COSMÉTICOS (sem vantagem em combate)
// unlock: null (livre) | 'ach:<id>' | 'relics:<n>' | 'lore:<n>' | 'festival' | 'level:<n>'
export const COSMETICS = {
  hairStyle: [['Curto', null], ['Longo', null], ['Rabo', null], ['Ondulado', null], ['Raspado', null], ['Moicano', null], ['Coque', null], ['Tranças', null], ['Espetado', 'level:15'], ['Real', 'ach:lenda'],
    // 4.13: penteados novos (sempre no fim da lista: os números dos antigos não mudam)
    ['Careca', null], ['Chanel', null], ['Longo com franja', null], ['Maria-chiquinha', null], ['Black power', null], ['Dreads', null], ['Samurai', null], ['Topete', null], ['Desgrenhado', null], ['Cacheado', null], ['Lateral raspada', null], ['Trança única', null],
    // 4.16
    ['Rabos gigantes', null]],
  hairColor: [['#2b1d14', null], ['#5a3825', null], ['#b5651d', null], ['#e8c547', null], ['#dcdcdc', null], ['#b5451d', null], ['#2f2f3a', null], ['#7b4fa8', null], ['#3a7bd5', null], ['#2e9e6a', null], ['#ff6a9a', 'ach:colecionador'], ['#9bffd8', 'relics:4'],
    // 4.17: mais cores livres
    ['#39c5bb', null], ['#7af5ea', null], ['#1fa3c9', null], ['#0d5c6e', null], ['#c2f0ff', null], ['#ffffff', null], ['#b0b8c8', null], ['#111111', null], ['#7a1020', null], ['#e0182d', null], ['#ff8c1a', null], ['#ffd1dc', null], ['#ff4fb4', null], ['#c86bff', null], ['#4b2a8a', null], ['#a6e22e', null], ['#3c7a2a', null], ['#f5deb3', null], ['#8b5a2b', null], ['#2a3f8f', null]],
  outfit: [['#3f7fbf', null], ['#2e9e6a', null], ['#b5451d', null], ['#7b4fa8', null], ['#6d7b8a', null], ['#d9822b', null], ['#2a2a32', null], ['#e8dcc0', null], ['#8a3a5a', null], ['#3a5a4a', null], ['#c8a040', 'ach:rico'], ['#e8f4ff', 'ach:almas']],
  face: [['Sereno', null], ['Determinado', null], ['Sorridente', null], ['Cicatriz', 'ach:combate100'], ['Pintura de guerra', 'ach:chefe5']],
  hat: [['Nenhum', null], ['Chapéu de Explorador', null], ['Chapéu de Bruxo', 'level:10'], ['Coroa de Flores', 'ach:herbalista'], ['Chapéu-Lanterna', 'festival'], ['Tiara de Lúmen', 'relics:8'], ['Coroa de Ignarok', 'ach:dragao']],
  cape: [['Nenhuma', null], ['Capa Vermelha', null], ['Capa Azul', null], ['Capa Verde', 'level:10'], ['Capa Real', 'ach:guilda'], ['Capa Estelar', 'lore:20']],
  mask: [['Nenhuma', null], ['Bandana', null], ['Máscara de Raposa', 'ach:explorador'], ['Máscara de Eryndor', 'ach:bestiario']],
  accessory: [['Nenhum', null], ['Brincos', null], ['Faixa de testa', null], ['Óculos de Artesão', 'ach:artesao']],
  fx: [['Nenhum', null], ['Vaga-lumes', 'ach:vagalume'], ['Brasas', 'ach:vulcao'], ['Estrelas', 'ach:almas'], ['Pétalas', 'festival']],
};
export const CAPE_COLORS = [null, 0x9c2f2f, 0x2f5f9c, 0x2f7a4a, 0x6a2a8a, 0x1a2a5a];
export const COSMETIC_FX = [null, 0xd8ff7a, 0xff8a3d, 0xfff0c0, 0xff9ac8];

// ---------------------------------------------------------------- DESCOBERTAS (diário) E RELÍQUIAS
// kind: diario | inscricao | mapa | reliquia | estatua | fragmento · relic: entrada da coleção de relíquias
export const LORE = {
  // Ilha do Alvorecer
  l_alv_1: { island: 'alvorecer', x: -118, z: 60, kind: 'diario', title: 'Diário do Lenhador', text: 'Dia 12: os lobos não temem mais o fogo. Algo mudou desde que o Guardião acordou na caverna.' },
  l_alv_2: { island: 'alvorecer', x: 120, z: 40, kind: 'inscricao', title: 'Pedra das Marés', text: '“Quando as cinco ilhas cantarem juntas, Eryndor lembrará seu nome.”' },
  l_alv_3: { island: 'alvorecer', x: 60, z: 120, kind: 'reliquia', relic: 'concha_ancestral', title: 'Concha Ancestral', text: 'Uma concha gravada com runas idênticas às das Brumas. Alguém atravessou o mar há muito tempo.' },
  l_alv_4: { island: 'alvorecer', x: -60, z: -60, kind: 'estatua', title: 'Estátua sem Rosto', text: 'Uma estátua antiga cujo rosto foi raspado. Na base: “Ao primeiro rei, que dormiu sob a luz”.' },
  l_alv_5: { island: 'alvorecer', x: 140, z: 120, kind: 'mapa', title: 'Mapa Incompleto', text: 'Um mapa com quatro ilhas desenhadas. A quarta tem uma torre e um coração no centro.' },
  l_alv_6: { island: 'alvorecer', x: -150, z: -10, kind: 'fragmento', relic: 'moeda_velmor', title: 'Moeda de Velmor', text: 'Moeda de ouro com uma coroa e uma estrela de sete pontas.' },
  // Ilha das Brumas
  l_bru_1: { island: 'brumas', x: -130, z: 20, kind: 'diario', title: 'Diário de Oren (antigo)', text: 'A névoa fala. Juro que ouvi meu nome no pântano.' },
  l_bru_2: { island: 'brumas', x: 40, z: 60, kind: 'inscricao', title: 'Coluna de Aeloria', text: '“Aeloria foi a filha de Eryndor. Seus cavaleiros juraram guardar a ponte entre as ilhas.”' },
  l_bru_3: { island: 'brumas', x: 120, z: -20, kind: 'reliquia', relic: 'lagrima_nevoa', title: 'Lágrima da Névoa', text: 'Uma gema que chora gotas de névoa. Pertencia a uma rainha.' },
  l_bru_4: { island: 'brumas', x: -40, z: 140, kind: 'estatua', title: 'Cavaleiro de Pedra', text: 'Um cavaleiro ajoelhado, voltado para o sul. Para onde ele olha, há uma ilha que não aparece nos mapas.' },
  l_bru_5: { island: 'brumas', x: 80, z: -90, kind: 'fragmento', relic: 'runa_aeloria', title: 'Runa de Aeloria', text: 'Uma runa partida. O outro pedaço deve estar em Eryndor.' },
  l_bru_6: { island: 'brumas', x: -150, z: -40, kind: 'mapa', title: 'Carta Náutica', text: 'Correntes desenhadas entre as ilhas. Uma seta aponta para além do Vulcão.' },
  // Ilha do Vulcão
  l_vul_1: { island: 'vulcao', x: 60, z: 20, kind: 'diario', title: 'Diário do Minerador', text: 'As vozes pedem que cavemos mais fundo. Tomas diz que é o calor. Não é o calor.' },
  l_vul_2: { island: 'vulcao', x: -40, z: 120, kind: 'inscricao', title: 'Aviso Gravado', text: '“NÃO ACORDEM O DRAGÃO. Ele guarda o caminho para a ilha das almas.”' },
  l_vul_3: { island: 'vulcao', x: 140, z: 0, kind: 'reliquia', relic: 'escama_antiga', title: 'Escama Petrificada', text: 'Uma escama de dragão transformada em pedra há séculos.' },
  l_vul_4: { island: 'vulcao', x: -120, z: 80, kind: 'estatua', title: 'O Ferreiro de Pyros', text: 'Uma estátua de um ferreiro segurando uma estrela. Ao lado: “Eu forjei a luz de Eryndor”.' },
  l_vul_5: { island: 'vulcao', x: 80, z: -100, kind: 'fragmento', relic: 'martelo_pyros', title: 'Cabeça de Martelo', text: 'Um martelo de obsidiana com o símbolo de Pyros e de Eryndor juntos.' },
  l_vul_6: { island: 'vulcao', x: -150, z: 40, kind: 'mapa', title: 'Rota dos Peregrinos', text: 'Uma trilha marcada do porto até o mar ao sul — e uma nota: “a quarta ilha só aparece para quem já viu o fogo”.' },
  // Ilha das Almas Perdidas
  l_alm_1: { island: 'almas', x: -140, z: 60, kind: 'diario', title: 'Diário da Última Escriba', text: 'O rei ordenou que os guardiões continuassem de pé mesmo depois que todos partissem. Eles ainda obedecem.' },
  l_alm_2: { island: 'almas', x: 30, z: 40, kind: 'inscricao', title: 'Lápide Real', text: '“Aqui dorme Eryndor, que trocou sua vida pela luz da ilha.”' },
  l_alm_3: { island: 'almas', x: 140, z: -70, kind: 'reliquia', relic: 'coroa_eryndor', title: 'Coroa Partida', text: 'Metade da coroa de Eryndor. A outra metade nunca foi encontrada.' },
  l_alm_4: { island: 'almas', x: -110, z: -100, kind: 'estatua', title: 'Estátua de Aurelion', text: 'Aurelion antes da queda: sorrindo, com uma criança nos ombros.' },
  l_alm_5: { island: 'almas', x: 40, z: -150, kind: 'fragmento', relic: 'pena_seraphel', title: 'Pena de Luz', text: 'Uma pena feita de luz sólida. Ecoa quando tocada.' },
  l_alm_6: { island: 'almas', x: -40, z: 70, kind: 'mapa', title: 'Planta da Biblioteca', text: 'A planta da Biblioteca Esquecida: “três runas guardam a sala de leitura — lua, sol e estrela”.' },
  l_alm_7: { island: 'almas', x: 150, z: 70, kind: 'reliquia', relic: 'calice_lumen', title: 'Cálice de Lúmen', text: 'Um cálice que se enche de luz ao amanhecer.' },
  l_alm_8: { island: 'almas', x: -170, z: 10, kind: 'inscricao', title: 'Pedra do Mirante', text: '“Do alto, as quatro ilhas formam uma estrela. No centro, o coração.”' },
};
export const RELIC_REWARDS = [{ n: 4, cosmetic: ['hairColor', 11], gold: 1000 }, { n: 8, cosmetic: ['hat', 5], gold: 3000, title: 'Guardião da Memória' }];

// ---------------------------------------------------------------- CONQUISTAS (66)
// stat: chave avaliada em rules.statValue · goal: meta · reward: { gold, xp, cosmetic:[cat, idx], title, items }
export const ACH_CATEGORIES = { exploracao: 'Exploração', combate: 'Combate', masmorras: 'Masmorras', profissoes: 'Profissões', social: 'Social', guildas: 'Guildas', colecao: 'Colecionismo', chefes: 'Chefes', eventos: 'Eventos', progressao: 'Progressão' };
const A = (id, cat, name, desc, icon, stat, goal, reward = {}) => [id, { cat, name, desc, icon, stat, goal, reward }];
export const ACHIEVEMENTS = Object.fromEntries([
  // Exploração (10)
  A('primeiro_passo', 'exploracao', 'Primeiro Passo', 'Visite a primeira ilha.', '👣', 'islands', 1, { gold: 50 }),
  A('viajante', 'exploracao', 'Viajante', 'Visite duas ilhas.', '⛵', 'islands', 2, { gold: 200 }),
  A('arquipelago', 'exploracao', 'Explorador do Arquipélago', 'Visite todas as quatro ilhas.', '🗺️', 'islands', 4, { gold: 2000, title: 'Explorador' }),
  A('descobridor', 'exploracao', 'Descobridor', 'Descubra 10 locais.', '📍', 'discovered', 10, { gold: 300 }),
  A('cartografo', 'exploracao', 'Cartógrafo', 'Descubra 30 locais.', '🧭', 'discovered', 30, { gold: 1500 }),
  A('aventureiro', 'exploracao', 'Aventureiro Completo', 'Descubra todos os locais de uma ilha.', '🏝️', 'mapRewards', 1, { gold: 800 }),
  A('explorador', 'exploracao', 'Mestre Explorador', 'Descubra todos os locais de três ilhas.', '🦊', 'mapRewards', 3, { cosmetic: ['mask', 2] }),
  A('segredos', 'exploracao', 'Caçador de Segredos', 'Encontre 5 locais secretos.', '🔍', 'secrets', 5, { gold: 1200 }),
  A('vagalume', 'exploracao', 'Noite de Vaga-lumes', 'Explore 3 locais à noite.', '✨', 'nightDiscover', 3, { cosmetic: ['fx', 1] }),
  A('almas', 'exploracao', 'Terra das Almas', 'Chegue à Ilha das Almas Perdidas.', '🌟', 'visit.almas', 1, { cosmetic: ['outfit', 11] }),
  // Combate (10)
  A('primeiro_sangue', 'combate', 'Primeiro Sangue', 'Derrote 1 criatura.', '🗡️', 'kills', 1),
  A('combate100', 'combate', 'Veterano', 'Derrote 100 criaturas.', '⚔️', 'kills', 100, { cosmetic: ['face', 3] }),
  A('combate1000', 'combate', 'Caçador Implacável', 'Derrote 1000 criaturas.', '🐗', 'kills', 1000, { items: [['montaria_javali', 1]], title: 'Implacável' }),
  A('criticos', 'combate', 'Olho Certeiro', 'Acerte 200 golpes críticos.', '🎯', 'crits', 200, { gold: 500 }),
  A('esquiva', 'combate', 'Dança da Esquiva', 'Faça 25 esquivas perfeitas.', '💨', 'perfectDodge', 25, { gold: 600 }),
  A('bloqueio', 'combate', 'Muralha', 'Faça 25 bloqueios perfeitos.', '🛡️', 'perfectBlock', 25, { gold: 600 }),
  A('combos', 'combate', 'Mestre dos Combos', 'Execute 50 finalizadores de combo perfeitos.', '🔥', 'perfectCombo', 50, { gold: 800 }),
  A('interrupcao', 'combate', 'Interruptor', 'Interrompa 10 ataques canalizados.', '✋', 'interrupts', 10, { gold: 900 }),
  A('elementos', 'combate', 'Elementalista', 'Aplique 100 estados elementais.', '🌀', 'statuses', 100, { gold: 700 }),
  A('sobrevivente', 'combate', 'Ressurgido', 'Seja derrotado 10 vezes (e volte!).', '💀', 'deaths', 10, { gold: 100 }),
  // Masmorras (7)
  A('masmorra1', 'masmorras', 'Desbravador', 'Conclua uma masmorra.', '🚪', 'dungeons', 1, { gold: 500 }),
  A('templo', 'masmorras', 'Templo Purificado', 'Conclua o Templo Submerso.', '🌊', 'dg.dg_brumas', 1, { gold: 800 }),
  A('vulcao', 'masmorras', 'Coração Frio', 'Conclua o Coração do Vulcão.', '🌋', 'dg.dg_vulcao', 1, { cosmetic: ['fx', 2] }),
  A('biblioteca', 'masmorras', 'Leitor Voraz', 'Conclua a Biblioteca Esquecida.', '📚', 'dg.dg_biblioteca', 1, { gold: 2500 }),
  A('abismo', 'masmorras', 'Luz no Abismo', 'Conclua o Abismo Cristalino.', '💎', 'dg.dg_abismo', 1, { gold: 4000 }),
  A('masmorra10', 'masmorras', 'Rato de Masmorra', 'Conclua 10 masmorras.', '🗝️', 'dungeons', 10, { gold: 3000 }),
  A('masmorra_grupo', 'masmorras', 'Juntos até o Fim', 'Conclua uma masmorra em grupo (online).', '🤝', 'dungeonsParty', 1, { gold: 1000 }),
  // Profissões (8)
  A('coletor', 'profissoes', 'Coletor', 'Colete 100 recursos.', '🧺', 'gathers', 100, { gold: 300 }),
  A('herbalista', 'profissoes', 'Herbalista', 'Coleta de Ervas nível 15.', '🌸', 'prof.herbalismo', 15, { cosmetic: ['hat', 3] }),
  A('pescador', 'profissoes', 'Pescador Experiente', 'Pesque 50 peixes.', '🎣', 'fish', 50, { items: [['vara_mestre', 1]] }),
  A('mestre_forja', 'profissoes', 'Mestre da Forja', 'Ferraria nível 30.', '⚒️', 'prof.ferraria', 30, { gold: 5000, title: 'Mestre da Forja' }),
  A('artesao', 'profissoes', 'Artesão', 'Produza 100 itens.', '🛠️', 'crafts', 100, { cosmetic: ['accessory', 3] }),
  A('obra_prima', 'profissoes', 'Obra-Prima', 'Produza um item de qualidade Obra-prima.', '🏅', 'masterwork', 1, { gold: 2000 }),
  A('encantador', 'profissoes', 'Encantador', 'Faça 10 encantamentos.', '🔮', 'enchants', 10, { gold: 1500 }),
  A('grao_mestre', 'profissoes', 'Grão-Mestre', 'Alcance nível 30 em qualquer profissão.', '👑', 'prof.max', 30, { gold: 4000 }),
  // Social (6)
  A('grupo', 'social', 'Companheiros', 'Entre em um grupo.', '👥', 'parties', 1, { gold: 200 }),
  A('negociante', 'social', 'Negociante', 'Conclua 5 trocas.', '🤝', 'trades', 5, { gold: 500 }),
  A('carteiro', 'social', 'Carteiro', 'Envie 5 cartas.', '✉️', 'mailsSent', 5, { gold: 300 }),
  A('mercador', 'social', 'Mercador', 'Venda 10 itens no mercado.', '🏪', 'marketSales', 10, { gold: 1000 }),
  A('comprador', 'social', 'Freguês', 'Compre 10 itens no mercado.', '🛍️', 'marketBuys', 10, { gold: 500 }),
  A('rico', 'social', 'Bolsos Cheios', 'Acumule 100.000 de ouro ganho.', '💰', 'goldEarned', 100000, { cosmetic: ['outfit', 10] }),
  // Guildas (5)
  A('uniao', 'guildas', 'União de Aço', 'Entre em uma guilda.', '🏰', 'guildJoined', 1, { gold: 300 }),
  A('guilda', 'guildas', 'Pilar da Guilda', 'Contribua para 3 missões de guilda concluídas.', '🎖️', 'guildMissions', 3, { cosmetic: ['cape', 4] }),
  A('cofre', 'guildas', 'Generoso', 'Deposite 10 vezes no cofre da guilda.', '🏦', 'guildDeposits', 10, { gold: 500 }),
  A('guilda_contrib', 'guildas', 'Trabalho em Equipe', 'Contribua com 500 pontos em missões de guilda.', '📈', 'guildContrib', 500, { gold: 2000 }),
  A('fundador', 'guildas', 'Fundador', 'Funde uma guilda.', '🏳️', 'guildFounded', 1, { gold: 0, title: 'Fundador' }),
  // Colecionismo (7)
  A('bestiario', 'colecao', 'Naturalista', 'Registre 20 criaturas derrotadas no Bestiário.', '📖', 'bestiary', 20, { cosmetic: ['mask', 3] }),
  A('bestiario_all', 'colecao', 'Enciclopédia Viva', 'Registre 35 criaturas no Bestiário.', '📕', 'bestiary', 35, { gold: 6000, title: 'Naturalista' }),
  A('diario5', 'colecao', 'Leitor de Pedras', 'Registre 5 descobertas no diário.', '📜', 'lore', 5, { gold: 500 }),
  A('diario20', 'colecao', 'Historiador', 'Registre 20 descobertas no diário.', '🏛️', 'lore', 20, { gold: 3000 }),
  A('reliquias', 'colecao', 'Relicário', 'Reúna 4 relíquias antigas.', '🏺', 'relics', 4, { gold: 1000 }),
  A('colecionador', 'colecao', 'Colecionador', 'Tenha 40 tipos de item no catálogo de coleção.', '🗃️', 'collection', 40, { cosmetic: ['hairColor', 10] }),
  A('estabulo', 'colecao', 'Estábulo', 'Aprenda 3 montarias.', '🐎', 'mounts', 3, { gold: 1500 }),
  // Chefes (7)
  A('guardiao', 'chefes', 'Quebra-Pedras', 'Derrote o Guardião de Pedra.', '🗿', 'kill.golem', 1, { gold: 200 }),
  A('hidra', 'chefes', 'Três Cabeças', 'Derrote a Hidra das Brumas.', '🐍', 'kill.hidra', 1, { gold: 800 }),
  A('dragao', 'chefes', 'Matador de Dragões', 'Derrote Ignarok.', '🐉', 'kill.ignarok', 1, { cosmetic: ['hat', 6], title: 'Matador de Dragões' }),
  A('aurelion', 'chefes', 'Descanse, Guardião', 'Derrote Aurelion.', '🕊️', 'kill.aurelion', 1, { gold: 3000 }),
  A('chefe5', 'chefes', 'Caçador de Chefes', 'Derrote 5 chefes diferentes.', '🏆', 'bosses', 5, { cosmetic: ['face', 4] }),
  A('mundial', 'chefes', 'Lenda Compartilhada', 'Derrote 3 chefes mundiais.', '🌍', 'worldBosses', 3, { gold: 5000 }),
  A('seraphel', 'chefes', 'Silêncio do Eco', 'Derrote Seraphel.', '🔔', 'kill.seraphel', 1, { gold: 8000, title: 'Eco Eterno' }),
  // Eventos (5)
  A('evento1', 'eventos', 'Na Hora Certa', 'Conclua um evento dinâmico.', '⏰', 'events', 1, { gold: 200 }),
  A('evento10', 'eventos', 'Herói do Povo', 'Conclua 10 eventos dinâmicos.', '🎉', 'events', 10, { gold: 1500 }),
  A('diarias', 'eventos', 'Rotina de Herói', 'Conclua 10 missões diárias.', '📅', 'dailies', 10, { gold: 1500 }),
  A('semanais', 'eventos', 'Compromisso', 'Conclua 3 missões semanais.', '🗓️', 'weeklies', 3, { gold: 3000 }),
  A('festival', 'eventos', 'Luz das Lanternas', 'Participe do Festival das Lanternas.', '🏮', 'festival', 1, { cosmetic: ['hat', 4] }),
  // Progressão (6)
  A('nivel10', 'progressao', 'Aprendiz', 'Alcance o nível 10.', '⭐', 'level', 10, { gold: 300 }),
  A('nivel20', 'progressao', 'Experiente', 'Alcance o nível 20.', '🌟', 'level', 20, { gold: 1000 }),
  A('nivel30', 'progressao', 'Mestre', 'Alcance o nível 30.', '💫', 'level', 30, { gold: 3000 }),
  A('lenda', 'progressao', 'Lenda do Arquipélago', 'Alcance o nível 40 (o máximo da 3.0).', '👑', 'level', 40, { cosmetic: ['hairStyle', 9], title: 'Lenda do Arquipélago' }),
  A('lenda_eldoria', 'progressao', 'Lenda de Eldoria', 'Alcance o nível 50.', '🏰', 'level', 50, { title: 'Lenda de Eldoria' }),
  A('despertar', 'progressao', 'O Despertar dos Antigos', 'Conclua a campanha principal de Eldoria.', '📜', 'quest:q_s20', 1, { title: 'Guardião do Selo' }),
  A('missoes25', 'progressao', 'Prestativo', 'Conclua 25 missões.', '📌', 'quests', 25, { gold: 1200 }),
  A('especialista', 'progressao', 'Especialista', 'Gaste 10 pontos de especialização.', '🧠', 'specSpent', 10, { gold: 2000 }),
  // 4.4: Ilha das Marés Partidas, Deserto de Sahrim, Picos de Aeris e Nexus dos Heróis
  A('mares', 'exploracao', 'Ventos de Sal', 'Chegue à Ilha das Marés Partidas.', '🐚', 'visit.mares', 1, { gold: 3000 }),
  A('sahrim', 'exploracao', 'Areias do Tempo', 'Chegue ao Deserto de Sahrim.', '🏜️', 'visit.sahrim', 1, { gold: 4000 }),
  A('aeris', 'exploracao', 'Acima das Nuvens', 'Chegue aos Picos de Aeris.', '☁️', 'visit.aeris', 1, { gold: 5000 }),
  A('nexus', 'exploracao', 'Entre Heróis', 'Chegue ao Nexus dos Heróis.', '🏛️', 'visit.nexus', 1, { items: [['emblema_heroi', 3]] }),
  A('capitao_tormenta', 'chefes', 'Fim da Tormenta', 'Derrote o Capitão Tormenta.', '🏴‍☠️', 'kill.capitao_tormenta', 1, { gold: 6000 }),
  A('kraken_rei', 'chefes', 'Mar Calmo', 'Derrote o Kraken Rei.', '🦑', 'kill.kraken_rei', 1, { gold: 8000 }),
  A('leviata', 'chefes', 'Caçador do Abismo', 'Derrote o Leviatã Ancestral.', '🐋', 'kill.leviata_ancestral', 1, { gold: 15000, title: 'Senhor das Marés' }),
  A('esfinge', 'chefes', 'A Resposta Certa', 'Derrote a Esfinge Eterna.', '🦁', 'kill.esfinge_eterna', 1, { gold: 9000 }),
  A('farao', 'chefes', 'Fim da Dinastia', 'Derrote o Faraó Akhenrah.', '👁️', 'kill.farao_akhenrah', 1, { gold: 11000 }),
  A('sol_negro', 'chefes', 'Eclipse Desfeito', 'Derrote o Sol Negro.', '🌑', 'kill.sol_negro', 1, { gold: 18000, title: 'Filho do Sol' }),
  A('aethon', 'chefes', 'Rei dos Céus', 'Derrote Aethon, o Grifo-Rei.', '🦅', 'kill.aethon_grifo_rei', 1, { gold: 12000 }),
  A('tempestarion', 'chefes', 'Olho da Tempestade', 'Derrote Tempestarion.', '⚡', 'kill.tempestarion', 1, { gold: 14000 }),
  A('astraea', 'chefes', 'A Estrela que Caiu', 'Derrote Astraea, a Estrela Caída.', '🌠', 'kill.astraea', 1, { gold: 22000, title: 'Guardião das Estrelas' }),
  A('devorador', 'chefes', 'O Mundo Continua', 'Derrote Vorthak, o Devorador de Mundos.', '🌋', 'kill.devorador_mundos', 1, { items: [['emblema_heroi', 10]] }),
  A('rainha_vazio', 'chefes', 'Luz no Vazio', 'Derrote Morvenna, a Rainha do Vazio.', '🕳️', 'kill.rainha_vazio', 1, { items: [['emblema_heroi', 10]] }),
  A('coliseu1', 'chefes', 'Gladiador', 'Desafie um campeão no Coliseu dos Ecos.', '⚔️', 'challenges', 1, { gold: 5000 }),
  A('coliseu10', 'chefes', 'Campeão do Coliseu', 'Desafie 10 campeões no Coliseu dos Ecos.', '🏟️', 'challenges', 10, { title: 'Campeão do Coliseu' }),
  A('provacao1', 'masmorras', 'Provado', 'Conclua uma Provação dos Ecos.', '🔮', 'trials', 1, { gold: 6000 }),
  A('provacao5', 'masmorras', 'Provação Máxima', 'Conclua uma Provação dos Ecos com 5 estrelas.', '🌟', 'trialsT5', 1, { title: 'Eco Inquebrável' }),
  A('emblemas', 'colecao', 'Intendente Satisfeito', 'Faça 5 trocas de Emblemas do Herói.', '🏅', 'exchanges', 5, { gold: 4000 }),
  A('lenda_aethra', 'progressao', 'Lenda de Aethra', 'Alcance o nível máximo atual (80).', '🏆', 'level', 80, { title: 'Lenda de Aethra' }),
]);
// Recompensas por página completa do Bestiário (todas as criaturas da ilha derrotadas ao menos 1 vez)
export const BESTIARY_PAGES = {
  alvorecer: { gold: 300, items: [['pocao_vida_g', 3]] }, brumas: { gold: 1200, items: [['pocao_vida_s', 2]] },
  vulcao: { gold: 2500, items: [['elixir_forca', 3]] }, almas: { gold: 6000, items: [['essencia_antiga', 2]] },
};

// ---------------------------------------------------------------- DIÁRIAS E SEMANAIS (renovação pelo servidor, UTC)
// kind: kill | gather | fish | craft | event | boss | dungeon | lore — progresso só conta a partir do aceite.
export const DAILY_POOL = [
  { id: 'd_cacada', kind: 'kill', n: 30, name: 'Caçada do Dia', desc: 'Derrote 30 criaturas do seu nível (até 6 abaixo).' },
  { id: 'd_coleta', kind: 'gather', n: 15, name: 'Reabastecer', desc: 'Colete 15 recursos.' },
  { id: 'd_pesca', kind: 'fish', n: 6, name: 'Pesca Fresca', desc: 'Pesque 6 peixes.' },
  { id: 'd_oficina', kind: 'craft', n: 5, name: 'Oficina', desc: 'Produza 5 itens.' },
  { id: 'd_evento', kind: 'event', n: 1, name: 'Mão Amiga', desc: 'Conclua 1 evento dinâmico.' },
  { id: 'd_chefe', kind: 'boss', n: 1, name: 'Desafio do Chefe', desc: 'Derrote 1 chefe (regional, de masmorra ou mundial).' },
  { id: 'd_elite', kind: 'kill', n: 60, name: 'Limpeza Pesada', desc: 'Derrote 60 criaturas do seu nível.' },
];
export const WEEKLY_POOL = [
  { id: 'w_masmorras', kind: 'dungeon', n: 3, name: 'Desbravador da Semana', desc: 'Conclua 3 masmorras.' },
  { id: 'w_mundial', kind: 'boss', n: 4, name: 'Caçador de Lendas', desc: 'Derrote 4 chefes.' },
  { id: 'w_cacada', kind: 'kill', n: 300, name: 'Grande Caçada', desc: 'Derrote 300 criaturas do seu nível.' },
  { id: 'w_artesao', kind: 'craft', n: 30, name: 'Artesão da Semana', desc: 'Produza 30 itens.' },
  { id: 'w_eventos', kind: 'event', n: 6, name: 'Guardião do Arquipélago', desc: 'Conclua 6 eventos.' },
];
export const DAILY_COUNT = 3, WEEKLY_COUNT = 2;

// ---------------------------------------------------------------- CALENDÁRIO (horário do servidor, UTC)
// every/offset/dur em minutos. weekend: ativo o dia todo sábado e domingo.
export const SPECIAL_EVENTS = {
  lanternas: { name: 'Festival das Lanternas', desc: 'As vilas se enchem de lanternas. Fale com a Lanterneira Aya, acenda as lanternas e ganhe o Chapéu-Lanterna.', every: 24 * 60, offset: 20 * 60, dur: 180, weekend: true, color: '#ffb347' },
  cacada: { name: 'Caçada das Criaturas Raras', desc: 'Criaturas raras (elite) surgem em todas as ilhas. Chance de Sela: Escaravelho das Dunas.', every: 4 * 60, offset: 30, dur: 40, color: '#9bffd8' },
  invasao: { name: 'Invasão do Arquipélago', desc: 'Criaturas atacam as vilas de todas as ilhas. Defenda-as para ganhar recompensas.', every: 6 * 60, offset: 2 * 60, dur: 30, color: '#ff6b6b' },
};
export const WORLD_BOSSES = {
  ignarok: { island: 'vulcao', x: 0, z: -62, every: 3 * 60, offset: 0, dur: 25, entrance: 'Ignarok desperta na Cratera!' },
  nyxara: { island: 'brumas', x: -40, z: -30, every: 3 * 60, offset: 60, dur: 25, entrance: 'Nyxara emerge da névoa sobre as Brumas!' },
  seraphel: { island: 'almas', x: 0, z: -58, every: 3 * 60, offset: 120, dur: 25, entrance: 'Seraphel ecoa no Coração da Ilha!' },
};
// Participação mínima para recompensa de chefe mundial: 1% do dano total OU 8 acertos validados.
export const WB_MIN_SHARE = 0.01, WB_MIN_HITS = 8;

// ---------------------------------------------------------------- ENCANTAMENTO
// Um encantamento por item (substituir troca o anterior). Nível máximo do encanto limitado pela profissão.
export const ENCHANTS = {
  forca: { name: 'Força', slots: ['weapon', 'ring', 'amulet', 'gloves'], tiers: [{ attrs: { for: 2 } }, { attrs: { for: 4 } }, { attrs: { for: 6 } }] },
  agilidade: { name: 'Agilidade', slots: ['weapon', 'ring', 'amulet', 'boots'], tiers: [{ attrs: { agi: 2 } }, { attrs: { agi: 4 } }, { attrs: { agi: 6 } }] },
  intelecto: { name: 'Intelecto', slots: ['weapon', 'ring', 'amulet'], tiers: [{ attrs: { int: 2 } }, { attrs: { int: 4 } }, { attrs: { int: 6 } }] },
  vigor: { name: 'Vigor', slots: ['helmet', 'armor', 'relic', 'legs'], tiers: [{ attrs: { vit: 2 } }, { attrs: { vit: 4 } }, { attrs: { vit: 6 } }] },
  critico: { name: 'Precisão Letal', slots: ['weapon', 'ring', 'gloves'], tiers: [{ crit: 0.02 }, { crit: 0.03 }, { crit: 0.04 }] },
  energia: { name: 'Fluxo', slots: ['amulet', 'ring', 'relic'], tiers: [{ energyRegen: 0.08 }, { energyRegen: 0.14 }, { energyRegen: 0.2 }] },
  coleta: { name: 'Mãos Ágeis', slots: ['ring', 'amulet', 'relic', 'gloves'], tiers: [{ gather: 0.08 }, { gather: 0.14 }, { gather: 0.2 }] },
  res_fogo: { name: 'Resistência ao Fogo', slots: ['helmet', 'armor', 'legs', 'boots'], tiers: [{ res: { fogo: 0.06 } }, { res: { fogo: 0.1 } }, { res: { fogo: 0.15 } }] },
  res_gelo: { name: 'Resistência ao Gelo', slots: ['helmet', 'armor', 'legs', 'boots'], tiers: [{ res: { gelo: 0.06 } }, { res: { gelo: 0.1 } }, { res: { gelo: 0.15 } }] },
  res_arcano: { name: 'Resistência Arcana', slots: ['helmet', 'armor', 'legs', 'boots'], tiers: [{ res: { arcano: 0.06 } }, { res: { arcano: 0.1 } }, { res: { arcano: 0.15 } }] },
  brilho: { name: 'Brilho (visual)', slots: ['weapon'], tiers: [{ glow: 1 }, { glow: 2 }, { glow: 3 }] },
};
export const ENCHANT_TIER_LEVEL = [1, 12, 24];
export const ENCHANT_COST = [
  { gold: 300, mats: [['po_estelar', 2], ['cristal', 2]] },
  { gold: 1200, mats: [['po_estelar', 4], ['tinta_eterna', 1], ['fragmento_runico', 1]] },
  { gold: 4000, mats: [['essencia_antiga', 1], ['fragmento_estelar', 1], ['po_estelar', 6]] },
];
export const ENCHANT_XP = [40, 120, 300];
export const QUALITY = [{ name: 'Comum', mult: 1, color: '#c8ccd2' }, { name: 'Boa', mult: 1.03, color: '#9be7a0' }, { name: 'Ótima', mult: 1.06, color: '#7ab8ff' }, { name: 'Excelente', mult: 1.1, color: '#d09bff' }, { name: 'Obra-prima', mult: 1.15, color: '#ffb347' }];

// ---------------------------------------------------------------- PROFISSÕES 3.0 (acréscimos)
export const PROFESSIONS3 = { encantamento: { name: 'Encantamento', kind: 'producao', icon: 'rune', station: 'altar_encanto', desc: 'Adiciona efeitos especiais a equipamentos no altar de encantamento.' } };
export const STATIONS3 = { altar_encanto: { name: 'Altar de Encantamento', prof: 'encantamento' } };
export const NODES3 = {
  prata_lumen: { prof: 'mineracao', lvl: 26, item: 'prata_lumen', xp: 120, name: 'Veio de Prata de Lúmen' },
  cristal_prismatico: { prof: 'mineracao', lvl: 28, item: 'cristal_prismatico', xp: 150, name: 'Cristal Prismático' },
  madeira_lumen: { prof: 'lenhador', lvl: 26, item: 'madeira_lumen', xp: 120, name: 'Árvore de Lúmen' },
  flor_estelar: { prof: 'herbalismo', lvl: 26, item: 'flor_estelar', xp: 130, name: 'Flor Estelar' },
};
export const FISH3 = { almas: [['peixe_comum', 1, 0.3], ['peixe_lunar', 26, 0.7]] };
export const FISH_XP3 = { peixe_lunar: 110 };
export const RECIPES3 = {
  r_lingote_lumen: { prof: 'ferraria', lvl: 26, in: [['prata_lumen', 3], ['cristal_prismatico', 1]], out: ['lingote_lumen', 1], xp: 160 },
  r_lamina_prismatica: { prof: 'ferraria', lvl: 30, in: [['lingote_lumen', 4], ['cristal_prismatico', 3], ['pedra_runica', 4]], out: ['lamina_prismatica', 1], xp: 420, rare: true },
  r_machado_ancestral: { prof: 'ferraria', lvl: 31, in: [['lingote_lumen', 4], ['couro_ancestral', 4], ['madeira_lumen', 2]], out: ['machado_ancestral', 1], xp: 440, rare: true },
  r_elmo_combatente: { prof: 'ferraria', lvl: 32, in: [['lingote_lumen', 3], ['nucleo_sentinela', 1]], out: ['elmo_combatente', 1], xp: 460 },
  r_peitoral_combatente: { prof: 'ferraria', lvl: 34, in: [['lingote_lumen', 6], ['couro_ancestral', 4], ['nucleo_sentinela', 2]], out: ['peitoral_combatente', 1], xp: 560 },
  r_anel_combatente: { prof: 'ferraria', lvl: 32, in: [['lingote_lumen', 2], ['rubi_igneo', 1]], out: ['anel_combatente', 1], xp: 420 },
  r_picareta: { prof: 'ferraria', lvl: 14, in: [['lingote_prata', 4], ['tabua_antiga', 2]], out: ['picareta_mestre', 1], xp: 120 },
  r_machadinha: { prof: 'ferraria', lvl: 14, in: [['lingote_prata', 3], ['tabua_antiga', 3]], out: ['machadinha_mestre', 1], xp: 120 },
  r_tonico: { prof: 'alquimia', lvl: 26, in: [['flor_estelar', 1], ['ectoplasma_luz', 2]], out: ['tonico_espirito', 2], xp: 150 },
  r_elixir_lumen: { prof: 'alquimia', lvl: 29, in: [['flor_estelar', 2], ['po_estelar', 2], ['essencia_antiga', 1]], out: ['elixir_lumen', 1], xp: 220, rare: true },
  r_cajado_estelar: { prof: 'carpintaria', lvl: 32, in: [['madeira_lumen', 5], ['po_estelar', 4], ['cristal_prismatico', 2]], out: ['cajado_estelar', 1], xp: 460, rare: true },
  r_orbe_arcanista: { prof: 'carpintaria', lvl: 34, in: [['madeira_lumen', 3], ['pagina_arcana', 6], ['tinta_eterna', 1]], out: ['reliquia_arcanista', 1], xp: 520 },
  r_capuz_arcanista: { prof: 'carpintaria', lvl: 32, in: [['pagina_arcana', 5], ['ectoplasma_luz', 4]], out: ['capuz_arcanista', 1], xp: 440 },
  r_foice: { prof: 'carpintaria', lvl: 14, in: [['tabua_antiga', 3], ['lingote_prata', 2]], out: ['foice_mestre', 1], xp: 120 },
  r_vara: { prof: 'carpintaria', lvl: 12, in: [['tabua_antiga', 4], ['seda_aranha', 4]], out: ['vara_mestre', 1], xp: 110 },
  r_sopa_lunar: { prof: 'culinaria', lvl: 28, in: [['peixe_lunar', 2], ['flor_estelar', 1]], out: ['sopa_lunar', 1], xp: 180 },
  // Conjunto do Mestre Artesão (uma peça por profissão)
  r_chapeu_artesao: { prof: 'carpintaria', lvl: 20, in: [['tabua_antiga', 4], ['seda_aranha', 6]], out: ['chapeu_artesao', 1], xp: 200 },
  r_avental_artesao: { prof: 'ferraria', lvl: 20, in: [['lingote_prata', 4], ['escama_pantano', 6]], out: ['avental_artesao', 1], xp: 220 },
  r_anel_artesao: { prof: 'ferraria', lvl: 21, in: [['lingote_prata', 3], ['obsidiana', 2]], out: ['anel_artesao', 1], xp: 230 },
  r_amuleto_artesao: { prof: 'alquimia', lvl: 21, in: [['flor_brasa', 3], ['cristal', 3]], out: ['amuleto_artesao', 1], xp: 230 },
  r_reliquia_artesao: { prof: 'culinaria', lvl: 20, in: [['peixe_brasa', 3], ['madeira_cinzas', 3]], out: ['reliquia_artesao', 1], xp: 220 },
};

// ---------------------------------------------------------------- GUILDAS 3.0
export const GUILD_RANKS = ['lider', 'oficial', 'veterano', 'membro'];
export const GUILD_RANK_NAMES = { lider: 'Líder', oficial: 'Oficial', veterano: 'Veterano', membro: 'Membro' };
export const GUILD_PERMS = { invite: 'Convidar', kick: 'Remover membros', promote: 'Promover/rebaixar', motd: 'Mensagem do dia', desc: 'Descrição e emblema', bank_dep: 'Depositar no cofre', bank_wd: 'Retirar do cofre', missions: 'Iniciar missões' };
export const GUILD_DEFAULT_PERMS = {
  oficial: { invite: true, kick: true, promote: false, motd: true, desc: true, bank_dep: true, bank_wd: true, missions: true },
  veterano: { invite: true, kick: false, promote: false, motd: false, desc: false, bank_dep: true, bank_wd: true, missions: true },
  membro: { invite: false, kick: false, promote: false, motd: false, desc: false, bank_dep: true, bank_wd: false, missions: false },
};
export const GUILD_LEVELS = [0, 1000, 3000, 7000, 14000, 25000, 40000, 60000, 90000, 130000]; // XP para nível 1..10
export const guildBankSlots = (lvl) => 10 + lvl * 4;
export const guildMaxMembers = (lvl) => 20 + lvl * 5;
export const GUILD_MISSION_POOL = [
  { id: 'gm_cacada', kind: 'kill', n: 400, name: 'Caçada Coletiva', desc: 'Os membros derrotam 400 criaturas.', gxp: 1500, gold: 600 },
  { id: 'gm_coleta', kind: 'gather', n: 250, name: 'Coleta de Recursos Raros', desc: 'Os membros coletam 250 recursos.', gxp: 1200, gold: 500 },
  { id: 'gm_masmorra', kind: 'dungeon', n: 5, name: 'Desafio de Masmorra', desc: 'Os membros concluem 5 masmorras.', gxp: 2000, gold: 900 },
  { id: 'gm_defesa', kind: 'event', n: 8, name: 'Defesa das Vilas', desc: 'Os membros concluem 8 eventos dinâmicos.', gxp: 1600, gold: 700 },
  { id: 'gm_chefes', kind: 'boss', n: 6, name: 'Caçada a Criaturas Especiais', desc: 'Os membros derrotam 6 chefes.', gxp: 2200, gold: 1000 },
  { id: 'gm_ruinas', kind: 'lore', n: 10, name: 'Exploração de Ruínas', desc: 'Os membros registram 10 descobertas.', gxp: 1400, gold: 600 },
  { id: 'gm_oficina', kind: 'craft', n: 80, name: 'Oficina da Guilda', desc: 'Os membros produzem 80 itens.', gxp: 1300, gold: 550 },
];
export const GUILD_MISSION_COUNT = 3;
export const GUILD_EMBLEMS = ['⚔️', '🛡️', '🐉', '🦅', '🌙', '☀️', '🌊', '🔥', '🌿', '💎', '🐺', '👑'];
export const GUILD_ACHIEVEMENTS = [
  { id: 'ga_nivel3', name: 'Guilda Respeitada', desc: 'Alcance o nível 3.', stat: 'level', goal: 3 },
  { id: 'ga_nivel5', name: 'Guilda Renomada', desc: 'Alcance o nível 5.', stat: 'level', goal: 5 },
  { id: 'ga_nivel10', name: 'Lenda das Ilhas', desc: 'Alcance o nível 10.', stat: 'level', goal: 10 },
  { id: 'ga_missoes1', name: 'Primeira Missão', desc: 'Conclua 1 missão de guilda.', stat: 'missions', goal: 1 },
  { id: 'ga_missoes10', name: 'Máquina de Guerra', desc: 'Conclua 10 missões de guilda.', stat: 'missions', goal: 10 },
  { id: 'ga_membros10', name: 'Casa Cheia', desc: 'Tenha 10 membros.', stat: 'members', goal: 10 },
];

// ---------------------------------------------------------------- MERCADO
export const MARKET_CATEGORIES = [['all', 'Tudo'], ['weapon', 'Armas'], ['armor', 'Armaduras'], ['acc', 'Acessórios'], ['consumable', 'Consumíveis'], ['material', 'Materiais'], ['other', 'Outros']];
export const MARKET_DAYS = 7; // anúncios expiram e voltam por correio
export const MAIL = { maxInbox: 60, maxAttach: 3, perDay: 20, days: 30, cost: 10, maxText: 400 };
