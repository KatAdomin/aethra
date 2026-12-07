// npcs44.js — Atualização 4.4: moradores das Marés Partidas, de Sahrim, de Aeris e do Nexus dos Heróis.
// Só devolve as definições; o NPCManager (npcs.js) cria os NPCs com a sua classe.
export const NAMES44 = {
  nerissa: 'Capitã Nerissa', tobias: 'Velho Tobias', lia: 'Lia, a Curandeira', dante: 'Dante, Caçador de Piratas', maru: 'Maru, o Cartógrafo',
  omar: 'Omar, o Caravaneiro', zahra: 'Sultana Zahra', nefer: 'Nefer, a Escriba', rashid: 'Rashid, o Caçador', samira: 'Samira, a Vidraceira',
  ione: 'Guardiã Ione', soren: 'Soren, o Astrônomo', kaia: 'Kaia, Cavaleira de Grifos', vulk: 'Vulk, Ferreiro Estelar',
  aurora: 'Comandante Aurora', ilan: 'Ilan, o Navegador', mila: 'Mila, a Taverneira', brom: 'Brom, Guardião dos Emblemas', garrick: 'Garrick, Mestre do Coliseu',
  ysolde: 'Ysolde, Guardiã das Provações', oswin: 'Oswin, o Cronista', kora: 'Kora, Mestra da Forja',
};
export const ISLAND44 = {
  nerissa: 'mares', tobias: 'mares', lia: 'mares', dante: 'mares', maru: 'mares',
  omar: 'sahrim', zahra: 'sahrim', nefer: 'sahrim', rashid: 'sahrim', samira: 'sahrim',
  ione: 'aeris', soren: 'aeris', kaia: 'aeris', vulk: 'aeris',
  aurora: 'nexus', ilan: 'nexus', mila: 'nexus', brom: 'nexus', garrick: 'nexus', ysolde: 'nexus', oswin: 'nexus', kora: 'nexus',
};
export const REGIONS44 = ['mares', 'sahrim', 'aeris', 'nexus'];

export function defs44(mgr, region) {
  const g0 = mgr.game, w = g0.world, [dx, dz] = w.dockPos || [0, 250];
  const done = (g, id) => g.quests.isComplete(id);
  const shop = (g) => ({ label: 'Comprar e vender', cls: 'shop', fn: () => { g.ui.openShop(); return null; } });
  const craft = (st, label) => (g) => ({ label, cls: 'shop', fn: () => { g.ui.openCraft(st); return null; } });
  const forge = (g) => ({ label: 'Forja: evoluir equipamento', cls: 'shop', fn: () => { g.ui.openForge(); return null; } });
  const talk = (label, text) => ({ label, fn: () => ({ text, options: [] }) });
  const travel = (g) => mgr.travelOption(g);
  const R = { defs: [], villagers: [] };

  if (region === 'mares') {
    R.defs = [
      { id: 'nerissa', name: 'Capitã Nerissa', role: 'travel', x: dx - 3, z: dz - 6, facing: Math.PI,
        look: { skin: 0x9a6a4a, hair: 0x1a1a2a, outfit: 0x2a7a9a, hairStyle: 3, cape: 0x1a4a6a, hat: 'merchant', hatColor: 0x2a3a4a }, weapon: 'sword', weaponColor: 0xd8e0e8,
        greeting: (g) => done(g, 'q_s28') ? 'O mar está calmo pela primeira vez em anos. Para onde vamos, herói?' : done(g, 'q_m_caranguejos') ? 'Os caranguejos sumiram do cais. Agora só falta o resto do mar se comportar.' : 'Nerissa, capitã do porto. Bem-vindo às Marés Partidas — a ilha que o mar tenta engolir um pouco por dia.',
        extra: (g) => [travel(g), talk('Fale sobre a ilha', 'Ao norte, a Selva das Palmeiras e, além dela, a Fossa do Kraken. A leste, o Recife Arco-Íris e a Enseada dos Piratas. A oeste, o Manguezal, a Lagoa Turquesa e o Cemitério de Navios. No extremo norte, o Farol da Tormenta — e embaixo do penhasco, a Gruta das Pérolas.')] },
      { id: 'tobias', name: 'Velho Tobias', role: 'quests', x: -24, z: 222, facing: 2.4,
        look: { skin: 0xc8946a, hair: 0xe8e8e8, outfit: 0x5a6a7a, beard: 0xe8e8e8, hairStyle: 0, hat: 'merchant', hatColor: 0x6a5a3a }, weapon: 'staff', weaponColor: 0x8a6a48, nightLine: '(Tobias remenda uma rede e cantarola uma canção de marinheiro.)',
        greeting: (g) => done(g, 'q_s28') ? 'O leviatã dorme de novo. Meu diário finalmente tem um final feliz.' : done(g, 'q_s25') ? 'A Lia leu o meu diário? Então você já sabe o que vi naquela noite.' : 'Cinquenta anos pescando aqui e nunca vi o mar tão bravo. O porto afunda, herói. Um palmo por semana.',
        extra: () => [talk('O que aconteceu com a ilha?', 'Há cinquenta anos a ilha era uma só. Numa noite de tempestade, algo enorme se mexeu no fundo da Fossa e a terra se partiu em duas. Desde então, as marés não obedecem mais à lua.')] },
      { id: 'lia', name: 'Lia, a Curandeira', role: 'quests', x: -22, z: 200, facing: 1.4,
        look: { skin: 0xe8c0a0, hair: 0x2a8a8a, outfit: 0xe8f0f0, hairStyle: 1, robe: true }, weapon: 'staff', weaponColor: 0x7affe0,
        greeting: (g) => done(g, 'q_s26') ? 'O farol voltou a brilhar. Os barcos voltam para casa de novo.' : 'Lia. Curo pescadores, mergulhadores e, ultimamente, muitos queimados por medusas.',
        extra: (g) => [craft('alambique', 'Usar o alambique (Alquimia)')(g), talk('As medusas', 'Elas descarregam eletricidade quando você chega perto. Ataque e se afaste antes do pulso — o brilho delas fica mais forte um segundo antes.')] },
      { id: 'dante', name: 'Dante, Caçador de Piratas', role: 'quests', x: 16, z: 184, facing: -0.4,
        look: { skin: 0xb07a50, hair: 0x2a1a0a, outfit: 0x7a2a2a, beard: 0x2a1a0a, hairStyle: 2, cape: 0x3a1a1a }, weapon: 'sword', weaponColor: 0xc8ccd4,
        greeting: (g) => done(g, 'q_s27') ? 'O Kraken caiu. Nunca pensei que viveria para ver isso.' : 'Piratas afogados não morrem duas vezes, dizem. Eu digo que é só bater com mais força.',
        extra: (g) => [shop(g), talk('Os piratas afogados', 'A tripulação do Capitão Tormenta. Afundaram com o navio há cinquenta anos e voltaram com a maré. Ficam na Enseada e no Cemitério de Navios.')] },
      { id: 'maru', name: 'Maru, o Cartógrafo', role: 'quests', x: 8, z: 214, facing: Math.PI,
        look: { skin: 0xd9a066, hair: 0x3a3a3a, outfit: 0x4a6a3a, hairStyle: 0, hat: 'wizard', hatColor: 0x3a5a2a }, weapon: 'staff', weaponColor: 0xe8c890,
        greeting: (g) => done(g, 'q_s29') ? 'A Sultana Zahra recebeu a carta? Ótimo. As rotas do leste estão abertas.' : done(g, 'q_s28') ? 'O mar está livre. Agora posso desenhar a rota até Sahrim — o deserto do leste.' : 'Maru, cartógrafo. Cada maré muda a costa, e cada mudança é um mapa novo. Trabalho não me falta.',
        extra: () => [talk('O que há além do mar?', 'A leste, o Deserto de Sahrim. Mais além, dizem que há ilhas que flutuam acima das nuvens. E entre todas elas, um lugar onde os heróis se encontram: o Nexus.')] },
    ];
    R.villagers = [
      { id: 'm_pescador', name: 'Pescador', role: 'villager', x: -6, z: 240, look: { skin: 0xa8784a, hair: 0x2a2a2a, outfit: 0x3a6a8a, hairStyle: 0 }, path: [[-6, 240], [6, 240], [4, 228], [-8, 228]], speed: 1.0, nightPos: [-14, 232] },
      { id: 'm_crianca', name: 'Criança', role: 'villager', x: 4, z: 196, look: { skin: 0xc8946a, hair: 0x1a1a1a, outfit: 0xffc84a, hairStyle: 2 }, path: [[4, 196], [-8, 194], [-6, 206], [8, 206]], speed: 2.4, nightPos: [12, 172] },
      { id: 'm_mergulhadora', name: 'Mergulhadora', role: 'villager', x: -30, z: 60, look: { skin: 0x8a5a3a, hair: 0x5a2a1a, outfit: 0x2a9a9a, hairStyle: 3 }, path: [[-18, 54], [-28, 46], [-40, 44], [-28, 50]], speed: 1.1, nightPos: [-26, 210] },
    ];
  }

  if (region === 'sahrim') {
    R.defs = [
      { id: 'omar', name: 'Omar, o Caravaneiro', role: 'travel', x: dx - 3, z: dz - 6, facing: Math.PI,
        look: { skin: 0xa8744a, hair: 0x1a1a1a, outfit: 0xe8d8b0, beard: 0x1a1a1a, hairStyle: 0, hat: 'merchant', hatColor: 0xf0e8d8 }, weapon: 'sword', weaponColor: 0xd8c890,
        greeting: (g) => done(g, 'q_h_caravana') ? 'Minha caravana voltou inteira graças a você. Sahrim tem memória longa para dívidas — e para favores.' : 'Omar. Levo e trago gente, sal e segredos. Os navios também são meus. Para onde vai?',
        extra: (g) => [travel(g), shop(g), talk('Como sobreviver no deserto', 'Ande pelas estradas: as dunas engolem quem sai delas. O Oásis fica ao sul, a Grande Pirâmide ao norte. O Vale dos Reis é a oeste da pirâmide; o Cânion Escarlate, a leste do Mar de Vidro. E se vir uma cidade brilhando no meio-dia… não confie nela.')] },
      { id: 'zahra', name: 'Sultana Zahra', role: 'quests', x: 4, z: 222, facing: Math.PI, gesture: true,
        look: { skin: 0x9a6a44, hair: 0x1a0a0a, outfit: 0x8a2a5a, hairStyle: 1, robe: true, cape: 0xffc84a, hat: 'crown', hatColor: 0xffd36b }, weapon: 'staff', weaponColor: 0xffd36b,
        greeting: (g) => done(g, 'q_s34') ? 'O Sol Negro se apagou e o sol de verdade voltou a nascer sobre Sahrim. O oásis é sua casa.' : done(g, 'q_s30') ? 'As caravanas voltaram a cruzar a areia. Mas a pirâmide… a pirâmide ainda pulsa à noite.' : 'Zahra, guardiã do Oásis. A carta de Maru diz que você derrotou um leviatã. Ótimo. Aqui temos um faraó.',
        extra: (g) => [talk('O Faraó Akhenrah', 'O último faraó de Sahrim quis viver para sempre e fez um pacto com algo que chamou de "Sol Negro". O sol o enterrou vivo. Agora o Vale dos Reis acorda toda noite.')] },
      { id: 'nefer', name: 'Nefer, a Escriba', role: 'quests', x: -14, z: 198, facing: 0.6,
        look: { skin: 0xc8946a, hair: 0x0a0a0a, outfit: 0xf0e8d0, hairStyle: 1, robe: true, hat: 'wizard', hatColor: 0x2a4a8a }, weapon: 'staff', weaponColor: 0x7af0ff, nightLine: '(Nefer traduz hieróglifos à luz de uma lamparina.)',
        greeting: (g) => done(g, 'q_s35') ? 'A bússola aponta para o céu. Sempre para o céu. Aeris existe, e você vai até lá.' : done(g, 'q_s32') ? 'A Esfinge respondeu? Ninguém sai vivo da pergunta dela. Exceto você, ao que parece.' : 'Nefer. Leio as paredes que os outros só olham. As de Sahrim têm muito a dizer — e quase tudo é aviso.',
        extra: (g) => [craft('altar_encanto', 'Usar o altar de encantamento')(g), talk('O que dizem as paredes?', '"Quando o sol escurecer ao meio-dia, a pirâmide abrirá sua boca." Escrito há três mil anos. Ontem, ao meio-dia, uma nuvem preta cobriu o sol por um minuto inteiro.')] },
      { id: 'rashid', name: 'Rashid, o Caçador', role: 'quests', x: 32, z: 190, facing: -1.2,
        look: { skin: 0x8a5a34, hair: 0x2a1a0a, outfit: 0x8a6a3a, hairStyle: 2, cape: 0xb8583a }, weapon: 'sword', weaponColor: 0x8a6a48,
        greeting: (g) => done(g, 'q_h_rashid') ? 'Três vermes em uma semana. Você caça como um nascido nas dunas.' : 'Rashid. Caço vermes das dunas. Ou eles me caçam. Depende do dia.',
        extra: () => [talk('Vermes das dunas', 'Eles nadam sob a areia e saltam quando você para. Continue andando, ouça o chão tremer, e ataque quando a cabeça sair.')] },
      { id: 'samira', name: 'Samira, a Vidraceira', role: 'merchant', x: 14, z: 204, facing: 2.6,
        look: { skin: 0xb07a50, hair: 0x3a1a2a, outfit: 0x2a6ab8, hairStyle: 3, apron: 0x7a5a3a }, weapon: 'staff', weaponColor: 0x9fe8ff,
        greeting: (g) => done(g, 'q_h_djinn') ? 'O djinn me mandou um presente: um vento fresco ao meio-dia. Agradeça a ele por mim, se o encontrar de novo.' : 'Samira. Faço vitrais com o vidro do deserto — onde um raio cai na areia, nasce vidro. E onde há vidro, há quem compre.',
        extra: (g) => [shop(g), craft('bancada', 'Usar a bancada (Artesanato)')(g), { label: 'Montaria: Camelo do Deserto', cls: 'shop', fn: () => ({ text: 'O Camelo do Deserto está à venda na loja. Resistente, paciente e — dizem — mais esperto que o dono.', options: [] }) }] },
    ];
    R.villagers = [
      { id: 's_mercador', name: 'Mercador de Tapetes', role: 'villager', x: -6, z: 208, look: { skin: 0xa8744a, hair: 0x1a1a1a, outfit: 0xc83a3a, hairStyle: 0, beard: 0x1a1a1a }, path: [[-6, 208], [10, 220], [18, 210], [2, 200]], speed: 1.0, nightPos: [-20, 218] },
      { id: 's_aguadeira', name: 'Aguadeira', role: 'villager', x: -16, z: 186, look: { skin: 0x9a6a44, hair: 0x0a0a0a, outfit: 0xe8d8b0, hairStyle: 1 }, path: [[-16, 186], [-26, 194], [-8, 196]], speed: 0.9, nightPos: [-18, 198] },
      { id: 's_guarda', name: 'Guarda do Oásis', role: 'villager', x: 12, z: 176, look: { skin: 0x8a5a34, hair: 0x1a1a1a, outfit: 0x3a6ab8, hairStyle: 0 }, path: [[12, 176], [0, 160], [-12, 176]], speed: 1.2, nightPos: [26, 188] },
    ];
  }

  if (region === 'aeris') {
    R.defs = [
      { id: 'ione', name: 'Guardiã Ione', role: 'travel', x: dx - 3, z: dz - 6, facing: Math.PI,
        look: { skin: 0xf0d8c8, hair: 0xf0f0ff, outfit: 0x4a7ad8, hairStyle: 1, cape: 0xffd36b }, weapon: 'sword', weaponColor: 0xe8f0ff,
        greeting: (g) => done(g, 'q_s40') ? 'A estrela caída voltou ao céu. Leve meu relatório para a Comandante Aurora — o Nexus precisa saber.' : done(g, 'q_s36') ? 'O céu parou de cair, por enquanto. Os ventos ainda estão inquietos.' : 'Uma bússola de Sahrim? Então você é o herói das areias. Sou Ione, guardiã do Porto Celeste. Bem-vindo acima das nuvens.',
        extra: (g) => [travel(g), shop(g), talk('Sobre Aeris', 'O porto fica no planalto mais baixo. Subindo: o Bosque de Cristal e a Cidadela. A oeste, os Jardins Suspensos e a Forja Estelar; a leste, o Ninho dos Grifos e o Templo da Tempestade. No ponto mais alto, o Trono dos Ventos. Cair nas nuvens não mata — mas a subida é longa.')] },
      { id: 'soren', name: 'Soren, o Astrônomo', role: 'quests', x: -16, z: 214, facing: 1.6,
        look: { skin: 0xe8c8a8, hair: 0x8a8aa8, outfit: 0x2a2a5a, beard: 0x8a8aa8, hairStyle: 0, robe: true, hat: 'wizard', hatColor: 0x2a2a6a }, weapon: 'staff', weaponColor: 0xffe8a0, nightLine: '(Soren aponta a luneta para as estrelas e murmura números.)',
        greeting: (g) => done(g, 'q_s39') ? 'O templo está selado e as estrelas voltaram aos lugares. Quase todas.' : 'Soren. Mapeio as estrelas. Ultimamente, elas não ficam paradas tempo suficiente.',
        extra: (g) => [craft('alambique', 'Usar o alambique (Alquimia)')(g), talk('Por que as estrelas caem?', 'Astraea, a guardiã das estrelas, foi corrompida pelo mesmo eco que você enfrentou em Eldoria. Cada estrela que cai é um pedaço do céu que ela não consegue mais segurar.')] },
      { id: 'kaia', name: 'Kaia, Cavaleira de Grifos', role: 'quests', x: 16, z: 214, facing: -1.6,
        look: { skin: 0xc8946a, hair: 0xc85a2a, outfit: 0x6a4a2a, hairStyle: 3, cape: 0xe8e0d0 }, weapon: 'sword', weaponColor: 0xd8c890,
        greeting: (g) => done(g, 'q_a2_grifo') ? 'Seu grifo já reconhece a sua voz. Voe com cuidado — o céu é dele também.' : done(g, 'q_s38') ? 'Aethon descansa. Os grifos jovens voltaram a pousar no ninho.' : 'Kaia. Monto grifos desde os nove anos. Os selvagens não gostam de estranhos — nem de mim, às vezes.',
        extra: () => [talk('Posso ter um grifo?', 'Se provar que é digno. Traga penas e garras de grifos selvagens e eu falo com o ninho. Um grifo não é comprado — é conquistado.')] },
      { id: 'vulk', name: 'Vulk, Ferreiro Estelar', role: 'merchant', x: 22, z: 200, facing: -1.2,
        look: { skin: 0x8a6a5a, hair: 0x3a3a4a, outfit: 0x3a3a4a, apron: 0x2a2a3a, beard: 0x5a5a6a, hairStyle: 0 }, weapon: 'axe', weaponColor: 0x9fb8ff,
        greeting: (g) => done(g, 'q_a2_forja') ? 'A Forja Estelar voltou a queimar. Traga minério estelar e eu forjo o que você quiser.' : 'Vulk. Forjo com metal que cai do céu. Quando cai.',
        extra: (g) => [shop(g), forge(g), craft('bigorna', 'Usar a bigorna (Ferraria)')(g)] },
    ];
    R.villagers = [
      { id: 'a_guarda', name: 'Guarda Celeste', role: 'villager', x: -8, z: 196, look: { skin: 0xf0d8c8, hair: 0xd8c890, outfit: 0x4a7ad8, hairStyle: 0 }, path: [[-8, 196], [8, 196], [8, 218], [-8, 218]], speed: 1.2, nightPos: [-20, 222] },
      { id: 'a_jardineira', name: 'Jardineira', role: 'villager', x: -144, z: 112, look: { skin: 0xe8c0a0, hair: 0xff9ad8, outfit: 0x5aa86a, hairStyle: 1 }, path: [[-144, 112], [-156, 116], [-150, 130], [-138, 124]], speed: 0.9, nightPos: [-150, 112] },
    ];
  }

  if (region === 'nexus') {
    R.defs = [
      { id: 'ilan', name: 'Ilan, o Navegador', role: 'travel', x: dx - 3, z: dz - 6, facing: Math.PI,
        look: { skin: 0xc8946a, hair: 0x5a3a2a, outfit: 0x2a4a7a, hairStyle: 2, cape: 0x3a4a9a, hat: 'merchant', hatColor: 0x2a3a5a }, weapon: 'sword', weaponColor: 0xd8dce4,
        greeting: () => 'Ilan. Do Nexus partem barcos para todas as ilhas que você já visitou. Para onde?',
        extra: (g) => [travel(g)] },
      { id: 'aurora', name: 'Comandante Aurora', role: 'quests', x: 0, z: 56, facing: 0, gesture: true,
        look: { skin: 0xe8c8a8, hair: 0xffd8a0, outfit: 0xe8e0d0, hairStyle: 1, cape: 0x3a4a9a, robe: false }, weapon: 'sword', weaponColor: 0xffe08a,
        greeting: (g) => done(g, 'q_s40') ? 'O relatório de Ione está nas minhas mãos. Três ilhas salvas. O Nexus inteiro sabe o seu nome.' : done(g, 'q_s22') ? 'Os heróis do Nexus estão à sua disposição. E a Fenda dos Eventos… fique de olho nela.' : 'Aurora, comandante do Nexus dos Heróis. Veyra falou de você. Aqui, gente como você se encontra — e se prepara para o que vem.',
        extra: (g) => [talk('O que é o Nexus?', 'Uma cidadela construída sobre um eco do Primeiro Eco, entre todas as ilhas. Aqui os heróis formam grupos, treinam no Coliseu, enfrentam Provações e, quando a Fenda se abre, defendem o mundo de coisas que vêm do outro lado.'),
          { label: 'Mural de grupos', cls: 'quest', fn: () => { if (g.ui.openLfg) g.ui.openLfg(); else g.ui.toast('O mural de grupos está na Taverna.', 'gold'); return null; } }] },
      { id: 'mila', name: 'Mila, a Taverneira', role: 'merchant', x: -46, z: 62, facing: 0.9,
        look: { skin: 0xf0c8a8, hair: 0xc85a2a, outfit: 0x8a3a2a, hairStyle: 3, apron: 0xe8e0d0 }, weapon: null,
        greeting: (g) => done(g, 'q_n_conhecer') ? 'Agora você conhece todo mundo. E todo mundo conhece você. Um hidromel?' : 'Bem-vindo ao Último Brinde! Hidromel do Herói, mesas para grupos e o mural de quem procura companhia.',
        extra: (g) => [shop(g), { label: 'Mural de grupos', cls: 'quest', fn: () => { if (g.ui.openLfg) g.ui.openLfg(); return null; } }, { label: 'Emotes', fn: () => { if (g.ui.openEmotes) g.ui.openEmotes(); return null; } }] },
      { id: 'brom', name: 'Brom, Guardião dos Emblemas', role: 'merchant', x: 44, z: 46, facing: -1.2,
        look: { skin: 0xa8744a, hair: 0x3a3a3a, outfit: 0x5a4a2a, beard: 0x8a8a8a, hairStyle: 0, cape: 0xffc84a }, weapon: 'axe', weaponColor: 0xffd36b,
        greeting: () => 'Brom. Cada Emblema do Herói foi ganho com sangue, suor ou muita teimosia. Troco por equipamento lendário, selos e montarias.',
        extra: (g) => [{ label: 'Trocar Emblemas do Herói', cls: 'shop', fn: () => { if (g.ui.openExchange) g.ui.openExchange(); return null; } }] },
      { id: 'garrick', name: 'Garrick, Mestre do Coliseu', role: 'quests', x: 6, z: -46, facing: 0,
        look: { skin: 0x8a5a34, hair: 0x1a1a1a, outfit: 0x7a2a2a, beard: 0x1a1a1a, hairStyle: 0, cape: 0xffc84a }, weapon: 'axe', weaponColor: 0xc8ccd4,
        greeting: (g) => done(g, 'q_n_coliseu') ? 'O primeiro campeão caiu. Restam três. E eles são piores.' : 'Garrick. No Coliseu dos Ecos, os maiores campeões do passado lutam de novo. Traga um Selo de Desafio e escolha o seu.',
        extra: (g) => [{ label: 'Desafiar um campeão', cls: 'quest', fn: () => { if (g.ui.openColiseum) g.ui.openColiseum(); return null; } }, talk('Como funciona?', 'Cada desafio custa um Selo de Desafio. O campeão aparece no centro da arena e qualquer herói pode ajudar. Se ninguém o vencer em 12 minutos, ele volta para o eco.')] },
      { id: 'ysolde', name: 'Ysolde, Guardiã das Provações', role: 'quests', x: 84, z: -34, facing: 2.2,
        look: { skin: 0xe8d8e8, hair: 0xb07bff, outfit: 0x3a2a5a, hairStyle: 1, robe: true, cape: 0x6a3aa8, hat: 'wizard', hatColor: 0x3a2a5a }, weapon: 'staff', weaponColor: 0xc89bff,
        greeting: (g) => done(g, 'q_n_provacao') ? 'Você voltou inteiro da Provação. Quer tentar um nível mais alto?' : 'Ysolde. O Portal das Provações cria uma masmorra só sua: escolha o tema, a dificuldade e os modificadores. Quanto mais difícil, maior a recompensa.',
        extra: (g) => [{ label: 'Configurar uma Provação', cls: 'quest', fn: () => { if (g.ui.openTrial) g.ui.openTrial(); return null; } }] },
      { id: 'oswin', name: 'Oswin, o Cronista', role: 'quests', x: -12, z: 30, facing: 0.4,
        look: { skin: 0xe8c8a8, hair: 0xd8d8d8, outfit: 0x4a3a2a, beard: 0xd8d8d8, hairStyle: 0, robe: true, hat: 'merchant', hatColor: 0x3a2a1a }, weapon: 'staff', weaponColor: 0xc8a050,
        greeting: () => 'Oswin. Escrevo a crônica dos heróis do Nexus — os nomes, os feitos e, às vezes, as derrotas mais engraçadas.',
        extra: (g) => [{ label: 'Rankings dos heróis', cls: 'quest', fn: () => { g.ui.openPanel('social'); g.ui.socialTab = 'rank'; g.ui.renderPanel(); return null; } }] },
      { id: 'kora', name: 'Kora, Mestra da Forja', role: 'merchant', x: 50, z: 6, facing: -1.6,
        look: { skin: 0x9a6a44, hair: 0x1a1a1a, outfit: 0x4a4a52, apron: 0x6b4426, hairStyle: 3 }, weapon: 'axe', weaponColor: 0xff8a3a,
        greeting: () => 'Kora. Tudo o que entra na minha forja sai melhor — inclusive os ferreiros.',
        extra: (g) => [forge(g), craft('bigorna', 'Usar a bigorna (Ferraria)')(g), craft('bancada', 'Usar a bancada (Artesanato)')(g)] },
    ];
    R.villagers = [
      { id: 'n_guarda', name: 'Guarda do Nexus', role: 'villager', x: -10, z: 90, look: { skin: 0xc8946a, hair: 0x2a2a2a, outfit: 0x3a4a9a, hairStyle: 0 }, path: [[-10, 90], [10, 90], [10, 70], [-10, 70]], speed: 1.2, nightPos: [-12, 100] },
      { id: 'n_bardo', name: 'Bardo', role: 'villager', x: -52, z: 66, look: { skin: 0xf0c8a8, hair: 0xe8c547, outfit: 0x8a3ab8, hairStyle: 2, hat: 'merchant', hatColor: 0x6a2a8a }, path: [[-52, 66], [-40, 60], [-30, 50]], speed: 0.8, nightPos: [-50, 60] },
      { id: 'n_aprendiz', name: 'Aprendiz de Herói', role: 'villager', x: 10, z: 30, look: { skin: 0xe8c0a0, hair: 0x5a3a1a, outfit: 0x2f8f6a, hairStyle: 2 }, path: [[10, 30], [-10, 30], [-10, 20], [0, 0], [0, -30], [0, 0], [10, 20]], speed: 1.6, nightPos: [-44, 56] },
    ];
  }
  return R;
}
