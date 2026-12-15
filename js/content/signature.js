// content/signature.js — 4.0: ARMADURAS DE ASSINATURA (150 peças: 30 capacetes, 30 peitorais, 30 luvas,
// 30 perneiras e 30 botas). Cada peça tem uma personalidade: um efeito próprio E uma contrapartida.
// Não existe "a melhor": os números das peças acompanham o nível de quem veste (rules.js → sigScale),
// então uma peça da Ilha do Alvorecer continua valendo no nível 50 — a escolha é de estilo, não de nível.
//
// Afinidades: cada peça tem uma (Fera, Maré, Brasa…). Algumas peças crescem com quantas peças da mesma
// afinidade você veste (per), outras com quantas afinidades DIFERENTES (perDistinct) — misturar também compensa.
//
// Chaves de efeito (perk) — todas somadas e interpretadas em rules.js (cliente e servidor usam o mesmo código):
//  fixos:   maxHp maxEnergy regen(% da vida por s) energyRegen speed atkSpeed crit critMult dr dodgeCost heal
//           physDmg magicDmg perfect statusCh costRed gather profXp finisher res{elemento}
//  golpes:  heavy combo skill aoe el{elemento} big small vulnDmg leech critHeal lowHp[lim,v] highHp[lim,v]
//           tgtLow[lim,v] tgtHigh[lim,v] onHit[estado,chance,s] critStatus[estado,s]
//  recebido: tLow[lim,v] tHigh[lim,v] tBig tSmall   (v positivo = recebe MENOS dano)
//  gatilhos: onDodge onBlock onKill onCrit → { heal(% da vida), energy, buff:{ dur, dmg, crit, dr } }
//  sinergia: per:{ tag, …efeitos por peça da afinidade } · perDistinct:{ …efeitos por afinidade diferente }

export const SIG_TAGS = {
  fera: { name: 'Fera', color: '#d99a5b' }, mare: { name: 'Maré', color: '#5fc8e8' }, brasa: { name: 'Brasa', color: '#ff7a3d' },
  sombra: { name: 'Sombra', color: '#a98bd8' }, aurora: { name: 'Aurora', color: '#ffe08a' }, engenho: { name: 'Engenho', color: '#c8b8a0' },
  raiz: { name: 'Raiz', color: '#7dcc6a' }, tempestade: { name: 'Tempestade', color: '#8fb8ff' }, alma: { name: 'Alma', color: '#bfe6ff' },
  festa: { name: 'Festa', color: '#ff8ad8' },
};
export const SIG_SLOTS = { helmet: 'Capacete', armor: 'Peitoral', gloves: 'Luvas', legs: 'Perneiras', boots: 'Botas' };
// Defesa de referência (nível 40) por peça; o peitoral depende do peso.
const DEF = { helmet: 20, gloves: 9, legs: 15, boots: 9, armor: { leve: 30, media: 42, pesada: 56 } };
const SLOT_PRICE = { helmet: 0.7, armor: 1, gloves: 0.5, legs: 0.7, boots: 0.5 };
const ISL = { a: 'alvorecer', b: 'brumas', v: 'vulcao', s: 'almas', e: 'eldoria' };

const T = []; // [slot, id, nome, ilha, nível, afinidade, [modelo, cor, cor2, brilho], atributos, efeito, descrição, opções]
const add = (slot) => (...a) => T.push([slot, ...a]);
const helm = add('helmet'), chest = add('armor'), glove = add('gloves'), leg = add('legs'), boot = add('boots');

// ================================================================ CAPACETES
helm('chapeu_espantalho', 'Chapéu de Espantalho', 'a', 2, 'raiz', ['brim', 0xd8b25a, 0x8a5a2a], { vit: 3, agi: 1 }, { tBig: 0.1, tSmall: -0.05 }, 'Palha velha, botões no lugar dos olhos. Monstros grandes hesitam; os pequenos acham graça.');
helm('elmo_balde', 'Elmo de Balde', 'a', 3, 'engenho', ['bucket', 0x9aa4ac, 0x5a4a3a], { vit: 4, pre: -1 }, { dr: 0.04, crit: -0.02 }, 'Ninguém disse que seria bonito. Ninguém disse que daria para enxergar direito.');
helm('tiara_orvalho', 'Tiara de Orvalho', 'a', 4, 'mare', ['circlet', 0xbfe6ff, 0x7ad7ff, 0x9fe8ff], { esp: 3, int: 1 }, { energyRegen: 0.12, maxHp: -0.04 }, 'Gotas que nunca secam. A mente clareia; o corpo fica um pouco mais frágil.');
helm('capuz_raposa', 'Capuz de Raposa', 'a', 5, 'fera', ['beast', 0xe07a3a, 0xfff0e0], { agi: 3, pre: 1 }, { onDodge: { buff: { dur: 3, crit: 0.15 } }, maxHp: -0.03 }, 'Orelhas atentas. Depois de uma esquiva perfeita, a raposa sabe exatamente onde morder.');
helm('bandana_marujo', 'Bandana do Marujo', 'a', 7, 'mare', ['bandana', 0xc0392b, 0xf4f0e8], { agi: 2, for: 2 }, { combo: 0.08, heavy: -0.08 }, 'Golpes rápidos como remadas. Força bruta? Isso é coisa de capitão.');
helm('coroa_flores', 'Coroa de Flores da Alvorada', 'a', 8, 'aurora', ['flowers', 0x7dcc6a, 0xff8ad8], { esp: 2, vit: 2 }, { heal: 0.15, physDmg: -0.04 }, 'Trançada na primeira manhã do festival. Cura mais quem a usa — e quem está por perto agradece.');
helm('elmo_farol', 'Elmo do Faroleiro', 'b', 10, 'engenho', ['lantern', 0x6a5a4a, 0xffd36b, 0xffd36b], { vit: 3, esp: 2 }, { perfect: 0.05, atkSpeed: -0.04 }, 'Uma lanterna acesa no alto da cabeça: você vê o golpe chegando. O pescoço reclama.');
helm('mascara_nevoa', 'Máscara da Névoa', 'b', 11, 'sombra', ['mask', 0xd8dde3, 0x3a3a48], { agi: 3, pre: 2 }, { tgtHigh: [0.9, 0.2], tgtLow: [0.3, -0.1] }, 'Quem a usa ataca primeiro e some. Terminar a luta já é outra história.');
helm('capacete_mergulho', 'Capacete de Mergulho', 'b', 13, 'mare', ['diving', 0xc89a4a, 0x9fe8ff], { vit: 4, int: 1 }, { res: { gelo: 0.15, natureza: 0.1 }, speed: -0.03 }, 'Bronze, vidro grosso e um cheiro eterno de maresia.');
helm('chapeu_bruxa_pantano', 'Chapéu da Bruxa do Pântano', 'b', 15, 'raiz', ['witch', 0x3a5a3a, 0x7dff6a], { int: 4 }, { onHit: ['poison', 0.12, 5], maxEnergy: -0.06 }, 'Tem um sapo morando na aba. Os golpes às vezes saem envenenados — ninguém sabe se é o chapéu ou o sapo.');
helm('galhada_cervo', 'Galhada do Cervo Branco', 'b', 17, 'aurora', ['antlers', 0xf4f0e8, 0xffe08a], { for: 2, vit: 2 }, { heavy: 0.12, dodgeCost: 0.1 }, 'Pesa como uma promessa antiga. Os golpes pesados ganham o impulso do cervo.');
helm('touca_cozinheiro', 'Touca do Cozinheiro Errante', 'b', 19, 'festa', ['chef', 0xffffff, 0xe8c070], { vit: 2, esp: 2 }, { regen: 0.003, crit: -0.02 }, 'Cheira a sopa. Sempre. E sopa, como se sabe, cura qualquer coisa devagarinho.');
helm('coroa_cinzas', 'Coroa de Cinzas Vivas', 'v', 20, 'brasa', ['spikes', 0x4a3a2a, 0xff5a1f, 0xff7a2a], { int: 3, for: 2 }, { el: { fogo: 0.15 }, res: { gelo: -0.15 } }, 'As brasas nunca apagam. O frio, por outro lado, dói em dobro.');
helm('elmo_forjador', 'Elmo do Forjador', 'v', 22, 'brasa', ['goggles', 0x6a4a3a, 0xffb347], { for: 3, vit: 2 }, { critMult: 0.25, crit: -0.03 }, 'Óculos de forja: você acerta menos vezes, mas quando acerta, acerta no ponto.');
helm('mascara_obsidiana', 'Máscara de Obsidiana', 'v', 24, 'sombra', ['mask', 0x1a1a22, 0xff5a1f], { pre: 4, agi: 1 }, { lowHp: [0.4, 0.18], maxHp: -0.05 }, 'Vidro vulcânico polido. Quanto mais perto do fim, mais afiado o olhar.');
helm('elmo_salamandra', 'Elmo da Salamandra', 'v', 25, 'brasa', ['beast', 0xd84a1a, 0xffd36b], { vit: 3, esp: 2 }, { onKill: { heal: 0.04 }, heal: -0.1 }, 'A salamandra se alimenta da vitória. Poções e curas, porém, parecem sem gosto.');
helm('capacete_pararaios', 'Capacete do Para-Raios', 'v', 27, 'tempestade', ['rod', 0x8a8a9a, 0x8fb8ff, 0x9fd8ff], { pre: 3, int: 2 }, { onCrit: { energy: 4 }, maxHp: -0.04 }, 'Um mastro de cobre na cabeça. Todo crítico é um raio, e todo raio vira energia.');
helm('capuz_peregrino_cinza', 'Capuz do Peregrino das Cinzas', 'v', 29, 'alma', ['hood', 0x7a7470, 0xd8d0c0], { esp: 4, vit: 1 }, { res: { fogo: 0.2 }, energyRegen: -0.06 }, 'Atravessou o vulcão a pé, em silêncio. O silêncio cansa.');
helm('aureola_partida', 'Auréola Partida', 's', 30, 'alma', ['halo', 0xfff0c0, 0xffe08a, 0xfff0a0], { esp: 3, int: 2 }, { critHeal: 0.02, physDmg: -0.06 }, 'Metade de uma auréola ainda é luz. Golpes críticos devolvem um pouco de vida.');
helm('veu_carpideira', 'Véu da Carpideira', 's', 32, 'alma', ['veil', 0x2a2a3a, 0xbfe6ff], { int: 3, pre: 2 }, { per: { tag: 'alma', magicDmg: 0.04 }, maxHp: -0.04 }, 'Chora por todos os que vieram antes. Cada peça de Alma que você veste aumenta o lamento — e a magia.');
helm('capuz_lanterneiro', 'Capuz do Lanterneiro de Almas', 's', 34, 'sombra', ['lantern', 0x2a2a3a, 0x9bffd8, 0x9bffd8], { agi: 3, esp: 2 }, { tgtLow: [0.3, 0.15], tgtHigh: [0.9, -0.08] }, 'Acende a lanterna para guiar quem está indo embora. Ótimo para terminar lutas; ruim para começá-las.');
helm('elmo_corvo', 'Elmo do Corvo', 's', 36, 'fera', ['beak', 0x22222a, 0x6a6a7a], { agi: 3, pre: 2 }, { onKill: { buff: { dur: 4, dmg: 0.12 } }, dr: -0.03 }, 'Bico de ferro, penas de verdade. Cada derrota inimiga deixa o corvo faminto por mais.');
helm('coroa_relampago', 'Coroa do Relâmpago Engarrafado', 's', 37, 'tempestade', ['spikes', 0x3a3a5a, 0x9fd8ff, 0xbfe6ff], { int: 3, agi: 2 }, { skill: 0.1, combo: -0.06 }, 'Garrafas de vidro com tempestades presas. As habilidades estalam; os golpes comuns ficam distraídos.');
helm('chapeu_arlequim', 'Chapéu do Arlequim', 's', 39, 'festa', ['jester', 0xc06bff, 0xffd36b], { agi: 2, pre: 2, esp: 1 }, { perDistinct: { crit: 0.008 }, dr: -0.02 }, 'Guizos em todas as pontas. Quanto mais desencontrado o seu visual, mais sorte você tem — e menos proteção.', { defMul: 0.8 });
helm('elmo_sentinela_vazia', 'Elmo da Sentinela Vazia', 'e', 40, 'engenho', ['greathelm', 0xc8c0b0, 0x5a5a6a], { vit: 5, for: 1 }, { dr: 0.05, speed: -0.04 }, 'Não há ninguém dentro da Sentinela. Agora há você — e todo o peso dela.');
helm('coroa_raizes', 'Coroa de Raízes', 'e', 42, 'raiz', ['antlers', 0x5a4a2a, 0x7dcc6a], { vit: 3, esp: 3 }, { regen: 0.004, res: { fogo: -0.15 } }, 'Raízes que se enroscam e se refazem. Fogo, no entanto, é um assunto delicado.');
helm('elmo_lobo_prata', 'Elmo do Lobo de Prata', 'e', 43, 'fera', ['beast', 0xc8d0d8, 0x7a8a9a], { for: 3, agi: 2 }, { per: { tag: 'fera', physDmg: 0.03 }, magicDmg: -0.05 }, 'A matilha fica mais forte junta: cada peça de Fera que você veste afia os golpes.');
helm('tiara_aurora', 'Tiara da Aurora', 'e', 45, 'aurora', ['circlet', 0xffe08a, 0xff8ad8, 0xffd36b], { int: 3, esp: 3 }, { highHp: [0.8, 0.1], lowHp: [0.35, -0.08] }, 'Brilha enquanto você está inteiro. Apaga quando você mais precisaria dela.');
helm('capuz_olho_tempestade', 'Capuz do Olho da Tempestade', 'e', 46, 'tempestade', ['hood', 0x3a4a6a, 0x8fb8ff], { agi: 3, int: 2 }, { aoe: 0.12, tBig: -0.05 }, 'No centro da tempestade há calma — e muita gente para atingir ao redor.');
helm('mascara_baile', 'Máscara do Baile de Valedouro', 'e', 48, 'festa', ['mask', 0xffd36b, 0xc0392b], { pre: 3, esp: 2 }, { onDodge: { energy: 6 }, physDmg: -0.03 }, 'Usada no baile da coroa. Cada passo de dança perfeito renova o fôlego.');

// ================================================================ PEITORAIS
chest('colete_pescador', 'Colete de Pescador', 'a', 2, 'mare', ['vest', 0x5a7a8a, 0xd8c8a0], { agi: 3, esp: 2 }, { gather: 0.12, profXp: 0.08, physDmg: -0.04 }, 'Bolsos para anzóis, iscas e histórias exageradas. Para quem vive mais de coletar do que de brigar.', { weight: 'leve' });
chest('gibao_retalhos', 'Gibão de Retalhos', 'a', 3, 'festa', ['patch', 0xc06bff, 0x7dcc6a], { for: 1, agi: 1, vit: 1, int: 1, pre: 1, esp: 1 }, { perDistinct: { maxHp: 0.012 }, physDmg: -0.03 }, 'Um pedaço de cada viagem. Quanto mais afinidades diferentes você veste, mais ele te protege.', { weight: 'leve' });
chest('couraca_carvalho', 'Couraça de Casca de Carvalho', 'a', 4, 'raiz', ['bark', 0x6a4a2a, 0x7dcc6a], { vit: 5 }, { tBig: 0.08, res: { fogo: -0.15 } }, 'Uma árvore inteira aceitou proteger você. Ela só pede que fique longe de fogueiras.', { weight: 'media' });
chest('peitoral_guarda_vila', 'Peitoral do Guarda da Vila', 'a', 6, 'engenho', ['plate', 0xa8b0b8, 0x2a5aa8], { vit: 4, for: 2 }, { onBlock: { energy: 8 }, atkSpeed: -0.05 }, 'Polido toda manhã. Cada bloqueio perfeito é um "não passarás" que devolve energia.', { weight: 'pesada' });
chest('manto_aprendiz', 'Manto do Aprendiz Distraído', 'a', 7, 'alma', ['robe', 0x4a5ab8, 0xd8c8a0], { int: 4, esp: 2 }, { costRed: 0.08, maxHp: -0.05 }, 'Cheio de anotações nas mangas. As magias saem mais baratas; tropeçar em escadas continua caro.', { weight: 'leve' });
chest('jaqueta_lobo', 'Jaqueta de Pele de Lobo', 'a', 9, 'fera', ['coat', 0x6a6a72, 0xd8d0c0], { for: 3, agi: 2 }, { combo: 0.08, res: { gelo: 0.1 }, energyRegen: -0.05 }, 'Quente e agressiva. Os combos ficam mais ferozes, o fôlego um pouco mais curto.', { weight: 'media' });
chest('escamas_sereia', 'Escamas da Sereia Muda', 'b', 10, 'mare', ['scale', 0x3aa8a8, 0xbfe6ff], { agi: 3, esp: 3 }, { onDodge: { heal: 0.03 }, heavy: -0.08 }, 'Ela não canta mais, mas dança. Esquivas perfeitas devolvem vida.', { weight: 'media' });
chest('casaco_contrabandista', 'Casaco do Contrabandista', 'b', 12, 'sombra', ['coat', 0x2a2a3a, 0x8a5a2a], { agi: 4, pre: 2 }, { tgtHigh: [0.95, 0.25], maxHp: -0.04 }, 'Bolsos falsos e um primeiro golpe que ninguém vê chegar.', { weight: 'leve' });
chest('armadura_conchas', 'Armadura de Conchas Gigantes', 'b', 14, 'mare', ['shells', 0xf0d8c8, 0xd88a7a], { vit: 6 }, { tSmall: 0.1, speed: -0.03 }, 'Criaturas pequenas batem e escorregam. Andar com ela é outra conversa.', { weight: 'pesada' });
chest('tunica_druida_brejo', 'Túnica do Druida do Brejo', 'b', 15, 'raiz', ['robe', 0x4a6a3a, 0xc8a870], { esp: 4, int: 2 }, { heal: 0.18, magicDmg: -0.05 }, 'Musgo vivo nas costuras. Cura muito melhor; ferir não é a vocação dela.', { weight: 'leve' });
chest('arreio_domador', 'Arreio do Domador', 'b', 17, 'fera', ['harness', 0x8a5a2a, 0xd8c8a0], { for: 3, agi: 3 }, { onKill: { energy: 10 }, dr: -0.03 }, 'Couro e fivelas, quase nada de proteção. Cada criatura derrotada devolve energia.', { weight: 'leve' });
chest('colete_faroleiro', 'Colete do Faroleiro', 'b', 19, 'engenho', ['vest', 0xc0392b, 0xf4f0e8], { vit: 3, pre: 3 }, { perfect: 0.06, dodgeCost: 0.1 }, 'Listras para ser visto de longe. Você também vê tudo de longe — os bloqueios e esquivas perfeitos ficam mais fáceis.', { weight: 'media' });
chest('peitoral_magma', 'Peitoral de Magma Resfriado', 'v', 20, 'brasa', ['plate', 0x3a2a2a, 0xff5a1f, 0xff7a2a], { vit: 4, for: 3 }, { res: { fogo: 0.25, gelo: -0.2 }, el: { fogo: 0.08 } }, 'Rachaduras que ainda brilham por dentro. Fogo é de casa; gelo racha tudo.', { weight: 'pesada' });
chest('avental_chamuscado', 'Avental Chamuscado', 'v', 22, 'brasa', ['apron', 0x6a4a3a, 0x3a2a1e], { for: 3, pre: 3 }, { critMult: 0.2, heal: -0.1 }, 'Quem forja sabe onde bater. Críticos mais fortes; curas encontram couro queimado.', { weight: 'leve' });
chest('couraca_berserker', 'Couraça do Berserker de Cinzas', 'v', 23, 'fera', ['plate', 0x5a3a2a, 0xc0392b], { for: 5, vit: 2 }, { lowHp: [0.5, 0.2], tLow: [0.5, -0.08] }, 'Abaixo da metade da vida, a fúria assume: mais dano causado… e mais dano recebido.', { weight: 'pesada' });
chest('manto_piromante', 'Manto do Piromante Exilado', 'v', 25, 'brasa', ['robe', 0x8a2a1a, 0xffb347], { int: 5, esp: 1 }, { aoe: 0.12, maxHp: -0.05 }, 'Expulso por queimar a biblioteca. Explosões em área são sua especialidade.', { weight: 'leve' });
chest('gibao_eletrizado', 'Gibão Eletrizado', 'v', 27, 'tempestade', ['jerkin', 0x3a4a6a, 0x9fd8ff, 0x9fd8ff], { agi: 4, pre: 2 }, { atkSpeed: 0.06, onHit: ['stun', 0.04, 0.5], maxHp: -0.04 }, 'Os pelos do braço nunca abaixam. Golpes mais rápidos e, às vezes, um choque que atordoa.', { weight: 'leve' });
chest('sobretudo_coveiro', 'Sobretudo do Coveiro', 'v', 29, 'alma', ['coat', 0x3a3a3a, 0x7a7470], { vit: 3, esp: 3 }, { onKill: { heal: 0.03, energy: 4 }, speed: -0.03 }, 'Pá nas costas, terra nas botas. Cada fim é um pequeno descanso.', { weight: 'media' });
chest('mortalha_bordada', 'Mortalha Bordada', 's', 30, 'alma', ['robe', 0xe8e4f0, 0x9bd8ff], { int: 4, esp: 3 }, { per: { tag: 'alma', energyRegen: 0.05 }, physDmg: -0.06 }, 'Bordada por mãos que já não existem. Cada peça de Alma acelera a energia.', { weight: 'leve' });
chest('couraca_juramento', 'Couraça do Juramento Quebrado', 's', 32, 'sombra', ['plate', 0x2a2a3a, 0x6b4bd8], { for: 4, vit: 3 }, { big: 0.12, small: -0.06 }, 'Jurou derrubar gigantes. Esqueceu-se dos pequenos.', { weight: 'pesada' });
chest('peitoral_cristal_espectral', 'Peitoral de Cristal Espectral', 's', 34, 'aurora', ['crystal', 0xbfe6ff, 0xffe08a, 0xbfe6ff], { int: 3, vit: 3 }, { highHp: [0.9, 0.12], maxHp: -0.04 }, 'Cristal perfeito enquanto você estiver inteiro. Uma rachadura e o brilho some.', { weight: 'media' });
chest('arreio_penas_noturnas', 'Arreio das Penas Noturnas', 's', 35, 'sombra', ['feathers', 0x22222a, 0x6a6a8a], { agi: 5, pre: 2 }, { onDodge: { buff: { dur: 3, dmg: 0.15 } }, dr: -0.04 }, 'Leve como a noite. Depois de uma esquiva perfeita, o próximo golpe vem de lugar nenhum.', { weight: 'leve' });
chest('gibao_guardiao_tempestade', 'Gibão do Guardião da Tempestade', 's', 37, 'tempestade', ['scale', 0x4a5a8a, 0xbfe6ff], { vit: 3, agi: 2, int: 2 }, { res: { arcano: 0.15 }, skill: 0.06, combo: -0.05 }, 'Escamas que zumbem. Protege da magia e reforça as habilidades.', { weight: 'media' });
chest('fantasia_bufao', 'Fantasia de Bufão Real', 's', 39, 'festa', ['patch', 0xffd36b, 0xc0392b], { agi: 2, esp: 2, pre: 2 }, { onCrit: { heal: 0.015 }, crit: 0.03, dr: -0.03 }, 'Ninguém leva o bufão a sério — até ele acertar onde dói. E rir de novo.', { weight: 'leve' });
chest('armadura_raizes_reais', 'Armadura de Raízes Reais', 'e', 40, 'raiz', ['bark', 0x5a4a2a, 0x9be7a0], { vit: 5, esp: 2 }, { regen: 0.004, atkSpeed: -0.05 }, 'Cresceu ao redor do trono abandonado. Regenera sem parar; tem a pressa das árvores.', { weight: 'pesada' });
chest('cota_cavaleiro_coroa', 'Cota do Cavaleiro da Coroa', 'e', 42, 'engenho', ['plate', 0xd8d0c0, 0xffd36b], { for: 3, vit: 4 }, { onBlock: { buff: { dur: 4, dmg: 0.15 } }, dodgeCost: 0.1 }, 'Bloquear perfeitamente é só o começo do contra-ataque.', { weight: 'pesada' });
chest('manto_aurora_boreal', 'Manto da Aurora Boreal', 'e', 44, 'aurora', ['robe', 0x2a4a6a, 0x9bffd8, 0x9bffd8], { int: 4, esp: 3 }, { magicDmg: 0.08, res: { fogo: -0.1, gelo: -0.1 } }, 'Tecido com o céu das Montanhas de Gelo. Magia forte; o corpo sente o tempo.', { weight: 'leve' });
chest('casaco_cacador_prata', 'Casaco do Caçador de Prata', 'e', 45, 'fera', ['coat', 0x8a9aa8, 0x3a3a48], { agi: 3, pre: 4 }, { vulnDmg: 0.15, maxHp: -0.03 }, 'Fivelas de prata para cada presa. Alvos com a guarda quebrada sofrem muito mais.', { weight: 'media' });
chest('couraca_para_tempestades', 'Couraça do Para-Tempestades', 'e', 46, 'tempestade', ['crystal', 0x5a6a8a, 0x9fd8ff, 0x9fd8ff], { vit: 4, int: 3 }, { tBig: 0.1, speed: -0.04 }, 'Absorve o golpe dos gigantes como um para-raios absorve o céu.', { weight: 'pesada' });
chest('vestes_mestre_cerimonias', 'Vestes do Mestre de Cerimônias', 'e', 48, 'festa', ['vest', 0x6b2a8a, 0xffd36b], { esp: 3, pre: 2, agi: 2 }, { perDistinct: { energyRegen: 0.02 }, maxHp: -0.03 }, 'Conduz o baile inteiro. Quanto mais variado o seu visual, mais energia na pista.', { weight: 'leve' });

// ================================================================ LUVAS
glove('luvas_jardinagem', 'Luvas de Jardinagem', 'a', 2, 'raiz', ['mitts', 0x7a9a4a, 0x5a4a2a], { vit: 2, esp: 1 }, { gather: 0.15, crit: -0.01 }, 'Terra debaixo das unhas é sinal de colheita boa.');
glove('faixas_pugilista', 'Faixas de Pugilista', 'a', 3, 'fera', ['wraps', 0xf4f0e8, 0xc0392b], { for: 2, agi: 1 }, { combo: 0.06, skill: -0.05 }, 'Esquerda, direita, esquerda. Magias? Para quê?');
glove('luvas_couro_cru', 'Luvas de Couro Cru', 'a', 4, 'fera', ['mitts', 0x8a5a3a, 0x5a3a2a], { agi: 2, vit: 1 }, { atkSpeed: 0.03, dr: -0.02 }, 'Finas o bastante para sentir o cabo da arma. Finas demais para outras coisas.');
glove('manoplas_ferro_velho', 'Manoplas de Ferro Velho', 'a', 6, 'engenho', ['gauntlet', 0x8a8a8a, 0x6a4a2a], { vit: 3 }, { heavy: 0.08, atkSpeed: -0.03 }, 'Dobradiças que rangem e um soco que derruba porta.');
glove('luvas_pescador', 'Luvas de Pescador', 'a', 7, 'mare', ['mitts', 0x5a7a8a, 0xd8c8a0], { agi: 1, esp: 2 }, { res: { gelo: 0.1 }, profXp: 0.06, physDmg: -0.02 }, 'Aguentam água gelada e linha esticada.');
glove('luvas_malabarista', 'Luvas de Malabarista', 'a', 9, 'festa', ['wraps', 0xff8ad8, 0x7ad7ff], { agi: 2, pre: 1 }, { onCrit: { energy: 3 }, maxHp: -0.02 }, 'Três bolas no ar, uma no inimigo. Cada crítico vira energia.');
glove('garras_caranguejo', 'Garras de Caranguejo', 'b', 10, 'mare', ['claws', 0xd85a3a, 0xf0d8c8], { for: 2, vit: 1 }, { onBlock: { heal: 0.03 }, combo: -0.04 }, 'Fecham com força. Bloqueios perfeitos são como uma pinça que segura a vida.');
glove('luvas_seda_fantasma', 'Luvas de Seda Fantasma', 'b', 12, 'sombra', ['wraps', 0xd8dde3, 0x8a8aa8], { agi: 2, pre: 2 }, { crit: 0.03, dr: -0.02 }, 'Quase invisíveis. Os dedos encontram os pontos fracos sozinhos.');
glove('bracadeiras_salgueiro', 'Braçadeiras do Salgueiro', 'b', 13, 'raiz', ['bracer', 0x6a8a4a, 0x3a5a2a], { esp: 2, int: 1 }, { onHit: ['poison', 0.1, 4], heavy: -0.06 }, 'A seiva amarga escorre pela arma.');
glove('manoplas_farol', 'Manoplas do Farol', 'b', 15, 'engenho', ['gauntlet', 0x6a5a4a, 0xffd36b, 0xffd36b], { vit: 2, pre: 1 }, { perfect: 0.04, energyRegen: -0.04 }, 'Uma luz em cada punho. Você enxerga o instante certo do bloqueio.');
glove('luvas_domador_raposas', 'Luvas do Domador de Raposas', 'b', 17, 'fera', ['wraps', 0xe07a3a, 0xfff0e0], { agi: 3 }, { onDodge: { energy: 5 }, heavy: -0.06 }, 'Raposas ensinam a sair do caminho na hora certa.');
glove('luvas_afogado', 'Luvas do Afogado', 'b', 19, 'alma', ['wraps', 0x4a7a6a, 0x9bd8c8], { int: 2, esp: 1 }, { leech: 0.02, maxHp: -0.03 }, 'Frias e úmidas para sempre. Roubam um pouco de vida a cada golpe.');
glove('manoplas_brasa', 'Manoplas de Brasa', 'v', 20, 'brasa', ['gauntlet', 0x3a2a2a, 0xff5a1f, 0xff7a2a], { for: 3 }, { onHit: ['burn', 0.12, 3], res: { gelo: -0.1 } }, 'Os nós dos dedos ainda estão em brasa.');
glove('luvas_amianto', 'Luvas de Amianto', 'v', 22, 'brasa', ['mitts', 0xc8c0b0, 0x8a8a8a], { vit: 2, esp: 1 }, { res: { fogo: 0.2 }, atkSpeed: -0.03 }, 'Grossas como um colchão. Fogo nenhum atravessa.');
glove('garras_basilisco', 'Garras de Basilisco', 'v', 23, 'fera', ['claws', 0x5a7a3a, 0xd8c870], { agi: 2, pre: 2 }, { critStatus: ['slow', 2], dr: -0.02 }, 'O olhar do basilisco ficou nas unhas: críticos deixam o alvo lento.');
glove('punhos_bigorna', 'Punhos de Bigorna', 'v', 25, 'engenho', ['knuckles', 0x4a4a4a, 0xa8b0b8], { for: 3, vit: 1 }, { finisher: 0.12, combo: -0.04 }, 'O último golpe do combo cai como martelo em bigorna.');
glove('luvas_faiscantes', 'Luvas Faiscantes', 'v', 27, 'tempestade', ['wraps', 0x3a4a6a, 0x9fd8ff, 0x9fd8ff], { agi: 2, int: 1 }, { atkSpeed: 0.05, maxEnergy: -0.05 }, 'Os dedos estalam sozinhos. Mãos rápidas, reserva curta.');
glove('maos_cinza_penitente', 'Mãos de Cinza do Penitente', 'v', 29, 'alma', ['bracer', 0x7a7470, 0xd8d0c0], { esp: 3 }, { critHeal: 0.012, critMult: -0.1 }, 'Cada acerto certeiro é uma pequena prece atendida.');
glove('luvas_relojoeiro', 'Luvas do Relojoeiro Fantasma', 's', 30, 'engenho', ['mitts', 0x5a4a6a, 0xffd36b], { pre: 3 }, { costRed: 0.05, physDmg: -0.03 }, 'Ajustam cada engrenagem do feitiço: nada de energia desperdiçada.');
glove('garras_lamento', 'Garras do Lamento', 's', 32, 'sombra', ['claws', 0x2a2a3a, 0x9bffd8], { agi: 2, pre: 2 }, { tgtLow: [0.3, 0.12], big: -0.05 }, 'Ouvem o último suspiro antes de todo mundo.');
glove('bracadeiras_juramento', 'Braçadeiras do Juramento', 's', 34, 'aurora', ['bracer', 0xfff0c0, 0xffd36b, 0xffe08a], { vit: 2, esp: 2 }, { onBlock: { buff: { dur: 3, crit: 0.12 } }, crit: -0.01 }, 'Um juramento renovado a cada bloqueio perfeito.');
glove('luvas_prece', 'Luvas de Prece', 's', 35, 'alma', ['mitts', 0xf4f0e8, 0xbfe6ff], { esp: 3, int: 1 }, { heal: 0.1, critMult: -0.1 }, 'Mãos postas curam melhor.');
glove('manoplas_pararaios', 'Manoplas do Para-Raios', 's', 37, 'tempestade', ['gauntlet', 0x5a5a7a, 0x9fd8ff, 0xbfe6ff], { for: 2, int: 2 }, { el: { arcano: 0.1 }, res: { arcano: -0.1 } }, 'Atraem a energia arcana — a sua e a dos outros.');
glove('luvas_prestidigitador', 'Luvas do Prestidigitador', 's', 39, 'festa', ['wraps', 0xffffff, 0xc06bff], { agi: 1, pre: 2, int: 1 }, { perDistinct: { atkSpeed: 0.006 }, maxHp: -0.02 }, 'Truques diferentes para plateias diferentes: cada afinidade diferente acelera as mãos.');
glove('manoplas_raiz_pedra', 'Manoplas de Raiz-Pedra', 'e', 40, 'raiz', ['gauntlet', 0x6a6a5a, 0x7dcc6a], { vit: 3, for: 1 }, { per: { tag: 'raiz', dr: 0.01 }, speed: -0.02 }, 'Pedra enraizada. Cada peça de Raiz que você veste aprofunda a firmeza.');
glove('luvas_arqueiro_eldoria', 'Luvas de Arqueiro de Eldoria', 'e', 42, 'aurora', ['bracer', 0x5a7a4a, 0xffd36b], { pre: 3, agi: 1 }, { crit: 0.025, heavy: -0.06 }, 'Feitas para mirar, não para empurrar.');
glove('garras_lobo_prata', 'Garras do Lobo de Prata', 'e', 43, 'fera', ['claws', 0xc8d0d8, 0x7a8a9a], { agi: 3, for: 1 }, { per: { tag: 'fera', atkSpeed: 0.015 }, dr: -0.02 }, 'Cada peça de Fera torna as garras mais rápidas.');
glove('maos_fada_corrompida', 'Mãos da Fada Corrompida', 'e', 44, 'sombra', ['wraps', 0x6b2a8a, 0xd06bff, 0xd06bff], { int: 3, pre: 1 }, { onHit: ['vuln', 0.06, 4], maxEnergy: -0.04 }, 'Um toque e a guarda do inimigo se desfaz.');
glove('manoplas_tempestade_ancestral', 'Manoplas da Tempestade Ancestral', 'e', 46, 'tempestade', ['knuckles', 0x3a4a6a, 0xbfe6ff, 0xbfe6ff], { for: 3, int: 1 }, { onKill: { buff: { dur: 4, crit: 0.1 } }, energyRegen: -0.04 }, 'Cada derrota inimiga é um trovão que carrega o próximo golpe.');
glove('luvas_brinde_real', 'Luvas do Brinde Real', 'e', 48, 'festa', ['mitts', 0xffd36b, 0xffffff], { esp: 2, vit: 2 }, { onKill: { heal: 0.025 }, crit: -0.01 }, 'Um brinde a cada vitória — e um gole de vida.');

// ================================================================ PERNEIRAS
leg('calcas_lavrador', 'Calças de Lavrador', 'a', 2, 'raiz', ['trousers', 0x6a5a3a, 0x8a6a3a], { vit: 3, for: 1 }, { gather: 0.1, dodgeCost: 0.05 }, 'Remendadas nos joelhos de tanto colher.');
leg('bermuda_pescador', 'Bermuda de Pescador', 'a', 3, 'mare', ['shorts', 0x3a8aa8, 0xf4f0e8], { agi: 3 }, { speed: 0.03, dr: -0.02 }, 'Pernas livres, vento no joelho.');
leg('perneiras_couro_batido', 'Perneiras de Couro Batido', 'a', 5, 'fera', ['trousers', 0x7a4a2a, 0x3a2a1e], { agi: 2, vit: 2 }, { dodgeCost: -0.08, heavy: -0.05 }, 'Leves para rolar no chão. Firmeza para golpes pesados, nem tanto.');
leg('saiote_festa', 'Saiote de Festa', 'a', 6, 'festa', ['kilt', 0xff8ad8, 0xffd36b], { esp: 2, agi: 2 }, { perDistinct: { speed: 0.006 }, maxHp: -0.02 }, 'Gira quando você corre. Quanto mais cores no visual, mais leve o passo.');
leg('grevas_sucata', 'Grevas de Sucata', 'a', 8, 'engenho', ['greaves', 0x8a8a8a, 0x6a4a2a], { vit: 4 }, { tSmall: 0.06, speed: -0.03 }, 'Pregadas com cuidado. Barulhentas, mas segurando mordidas pequenas.');
leg('calcas_andarilho', 'Calças do Andarilho do Alvorecer', 'a', 9, 'aurora', ['trousers', 0xd8c8a0, 0xffe08a], { vit: 2, esp: 2 }, { regen: 0.002, crit: -0.01 }, 'Caminhar devagar também cura.');
leg('calcas_encharcadas', 'Calças Encharcadas', 'b', 10, 'mare', ['puffy', 0x4a6a8a, 0x9fd8ff], { vit: 2, esp: 2 }, { res: { fogo: 0.15 }, speed: -0.02 }, 'Nunca secam. Pelo menos não pegam fogo.');
leg('calcoes_sombra_umida', 'Calções de Sombra Úmida', 'b', 12, 'sombra', ['trousers', 0x2a2a3a, 0x5a5a7a], { agi: 3, pre: 1 }, { onDodge: { buff: { dur: 2.5, crit: 0.12 } }, maxHp: -0.03 }, 'Some na névoa e reaparece no ponto fraco.');
leg('saiote_xama_brejo', 'Saiote do Xamã do Brejo', 'b', 14, 'raiz', ['kilt', 0x5a6a3a, 0xc8a870], { int: 2, esp: 2 }, { statusCh: 0.06, physDmg: -0.03 }, 'Contas de osso e sementes chacoalham feitiços mais contagiosos.');
leg('perneiras_foca', 'Perneiras de Pele de Foca', 'b', 15, 'fera', ['furred', 0x8a8a8a, 0xf4f0e8], { vit: 3, agi: 1 }, { res: { gelo: 0.2, fogo: -0.1 } }, 'Quentinhas no frio, abafadas no calor.');
leg('grevas_vigia', 'Grevas do Vigia', 'b', 17, 'engenho', ['greaves', 0xa8b0b8, 0x2a5aa8], { vit: 3, pre: 1 }, { perfect: 0.04, speed: -0.02 }, 'Postura de quem passou a noite inteira de guarda.');
leg('calcas_fantasma_cais', 'Calças do Fantasma do Cais', 'b', 19, 'alma', ['trousers', 0xc8d0d8, 0x9bd8ff], { esp: 3, int: 1 }, { energyRegen: 0.08, maxHp: -0.03 }, 'Meio transparentes. Meio cheias de energia.');
leg('grevas_obsidiana', 'Grevas de Obsidiana', 'v', 20, 'brasa', ['plated', 0x1a1a22, 0xff5a1f], { vit: 4, for: 1 }, { res: { fogo: 0.15 }, dodgeCost: 0.08 }, 'Vidro vulcânico nas canelas. Duro para cair, duro para rolar.');
leg('calcas_salamandra', 'Calças de Couro de Salamandra', 'v', 22, 'brasa', ['trousers', 0xd84a1a, 0x3a2a1e], { agi: 3, for: 1 }, { el: { fogo: 0.08 }, res: { gelo: -0.1 } }, 'Quentes, vermelhas e um pouco inflamáveis por dentro.');
leg('saiote_gladiador', 'Saiote do Gladiador', 'v', 23, 'fera', ['kilt', 0x8a5a2a, 0xa8b0b8], { for: 3, vit: 1 }, { big: 0.06, tBig: -0.05 }, 'Feito para a arena: encarar o maior, sempre de frente.');
leg('perneiras_engrenadas', 'Perneiras Engrenadas', 'v', 25, 'engenho', ['plated', 0x8a6a3a, 0xc8b8a0], { vit: 3, agi: 1 }, { speed: 0.03, energyRegen: -0.05 }, 'Molas nos joelhos. Correm sozinhas — e cobram energia por isso.');
leg('calcas_estaticas', 'Calças Estáticas', 'v', 27, 'tempestade', ['puffy', 0x3a4a6a, 0x9fd8ff, 0x9fd8ff], { agi: 2, int: 2 }, { onCrit: { buff: { dur: 2, dmg: 0.08 } }, dr: -0.02 }, 'Cada crítico solta uma faísca que fortalece o próximo golpe.');
leg('perneiras_peregrino', 'Perneiras do Peregrino', 'v', 29, 'alma', ['trousers', 0x7a7470, 0xd8d0c0], { vit: 2, esp: 2 }, { tLow: [0.35, 0.12], physDmg: -0.03 }, 'Quem já atravessou o fogo não cai fácil.');
leg('grevas_sem_nome', 'Grevas do Cavaleiro Sem Nome', 's', 30, 'sombra', ['plated', 0x2a2a3a, 0x6a6a8a], { for: 3, vit: 2 }, { per: { tag: 'sombra', crit: 0.01 }, heal: -0.06 }, 'Sem brasão, sem nome. Cada peça de Sombra deixa o golpe mais preciso.');
leg('saiote_coro_espectral', 'Saiote do Coro Espectral', 's', 32, 'alma', ['kilt', 0xbfe6ff, 0x6a8aa8], { esp: 3, int: 2 }, { skill: 0.06, combo: -0.04 }, 'Cada passo é uma nota do coro. As habilidades cantam mais alto.');
leg('calcas_luz_engarrafada', 'Calças de Luz Engarrafada', 's', 34, 'aurora', ['puffy', 0xfff0c0, 0xffd36b, 0xffe08a], { int: 2, esp: 2 }, { per: { tag: 'aurora', heal: 0.05 }, crit: -0.01 }, 'Frascos de luz no cinto. Cada peça de Aurora aumenta as curas.');
leg('perneiras_lobisomem', 'Perneiras do Lobisomem', 's', 35, 'fera', ['furred', 0x4a3a2a, 0x8a6a4a], { for: 2, agi: 2 }, { lowHp: [0.5, 0.1], heal: -0.08 }, 'A fera acorda quando você sangra.');
leg('grevas_trovao_surdo', 'Grevas do Trovão Surdo', 's', 37, 'tempestade', ['greaves', 0x4a4a6a, 0x8fb8ff], { vit: 3, for: 1 }, { heavy: 0.08, atkSpeed: -0.02 }, 'O chão treme antes do golpe pesado.');
leg('calcas_saltimbanco', 'Calças Listradas do Saltimbanco', 's', 39, 'festa', ['striped', 0xffffff, 0xc0392b], { agi: 3, esp: 1 }, { dodgeCost: -0.1, maxHp: -0.02 }, 'Pernas de quem dá cambalhota na praça desde criança.');
leg('perneiras_casca_ancestral', 'Perneiras de Casca Ancestral', 'e', 40, 'raiz', ['plated', 0x5a4a2a, 0x9be7a0], { vit: 4, esp: 1 }, { per: { tag: 'raiz', regen: 0.001 }, speed: -0.02 }, 'Cada peça de Raiz aprofunda a regeneração.');
leg('grevas_guarda_valedouro', 'Grevas da Guarda de Valedouro', 'e', 42, 'engenho', ['greaves', 0xd8d0c0, 0x2a5aa8], { vit: 4, for: 1 }, { onBlock: { energy: 6 }, dodgeCost: 0.06 }, 'A guarda não recua: bloqueia e se recompõe.');
leg('saiote_dourado', 'Saiote Dourado dos Campos', 'e', 43, 'aurora', ['kilt', 0xffd36b, 0xd8b25a], { esp: 2, vit: 2, agi: 1 }, { highHp: [0.9, 0.06], gather: 0.05, lowHp: [0.3, -0.06] }, 'Trigo dourado ao vento: lindo nos dias bons.');
leg('calcas_escama_dragao', 'Calças de Escama de Dragão Jovem', 'e', 45, 'brasa', ['plated', 0xa82a1a, 0xffb347], { vit: 3, for: 2 }, { res: { fogo: 0.2, arcano: 0.1 }, speed: -0.02 }, 'Escamas trocadas por um dragão jovem — ele cresceu, elas ficaram.');
leg('calcas_mensageiro_vento', 'Calças do Mensageiro do Vento', 'e', 46, 'tempestade', ['trousers', 0x8fb8ff, 0xf4f0e8], { agi: 4 }, { speed: 0.04, maxHp: -0.03 }, 'Entregam recados antes de serem escritos.');
leg('perneiras_mestre_mares', 'Perneiras do Mestre das Marés', 'e', 48, 'mare', ['greaves', 0x2a8a8a, 0xbfe6ff], { vit: 2, int: 2, esp: 1 }, { per: { tag: 'mare', maxHp: 0.015 }, crit: -0.01 }, 'A maré sobe com cada peça de Maré que você veste.');

// ================================================================ BOTAS
boot('tamancos_madeira', 'Tamancos de Madeira', 'a', 2, 'raiz', ['clogs', 0xc89a5a, 0x8a5a2a], { vit: 2 }, { tSmall: 0.04, speed: -0.02 }, 'Toc, toc, toc. Ninguém se aproxima de surpresa.');
boot('sandalias_praia', 'Sandálias de Praia', 'a', 3, 'mare', ['sandals', 0xd8b25a, 0x3a8aa8], { agi: 2 }, { speed: 0.03, dr: -0.015 }, 'Areia entre os dedos e pressa nenhuma — mesmo assim, você chega antes.');
boot('botas_cacador', 'Botas de Caçador', 'a', 4, 'fera', ['boots', 0x6a4a2a, 0x3a2a1e], { agi: 1, pre: 1 }, { tgtHigh: [0.95, 0.1], maxHp: -0.02 }, 'Pisam sem estalar galhos. O primeiro golpe é sempre seu.');
boot('botas_remendadas', 'Botas Remendadas', 'a', 6, 'festa', ['patchboots', 0x8a5a3a, 0xff8ad8], { vit: 1, agi: 1 }, { perDistinct: { dodgeCost: -0.012 }, maxEnergy: -0.02 }, 'Cada remendo de uma cor. Cada afinidade diferente deixa a esquiva mais barata.');
boot('botas_guarda', 'Botas de Cano Alto do Guarda', 'a', 7, 'engenho', ['tall', 0x3a3a48, 0xa8b0b8], { vit: 2, for: 1 }, { onBlock: { heal: 0.02 }, speed: -0.02 }, 'Plantadas no chão, como o guarda na porta.');
boot('sapatilhas_amanhecer', 'Sapatilhas do Amanhecer', 'a', 9, 'aurora', ['curled', 0xffe08a, 0xff8ad8, 0xffe08a], { esp: 2 }, { energyRegen: 0.06, physDmg: -0.02 }, 'Pontas curvas que brilham de leve ao nascer do sol.');
boot('botas_impermeaveis', 'Botas Impermeáveis', 'b', 10, 'mare', ['boots', 0x2a5a4a, 0xd8c8a0], { vit: 2, esp: 1 }, { res: { natureza: 0.12 }, atkSpeed: -0.02 }, 'Pântano nenhum entra. Nem veneno.');
boot('sapatos_silenciosos', 'Sapatos Silenciosos', 'b', 12, 'sombra', ['curled', 0x22222a, 0x5a5a7a], { agi: 2, pre: 1 }, { onDodge: { buff: { dur: 2, dmg: 0.1 } }, dodgeCost: 0.05 }, 'Esquivar custa um pouco mais. O golpe que vem depois compensa.');
boot('botas_musgo', 'Botas de Musgo', 'b', 13, 'raiz', ['fur', 0x4a7a3a, 0x7dcc6a], { vit: 2, esp: 1 }, { regen: 0.0015, speed: -0.02 }, 'O musgo cresce enquanto você anda. E cura enquanto cresce.');
boot('botas_lontra', 'Botas de Pele de Lontra', 'b', 15, 'fera', ['fur', 0x6a4a2a, 0xc8a870], { agi: 2, vit: 1 }, { dodgeCost: -0.06, heavy: -0.04 }, 'Escorregadias como a dona original.');
boot('botas_ferraduras', 'Botas com Ferraduras', 'b', 17, 'engenho', ['sabatons', 0x6a6a6a, 0x8a5a3a], { vit: 2, for: 1 }, { heavy: 0.06, dodgeCost: 0.06 }, 'Para pisar firme antes do golpe pesado.');
boot('chinelos_alem_nevoa', 'Chinelos do Além-Névoa', 'b', 19, 'alma', ['sandals', 0xd8dde3, 0x9bd8ff], { esp: 2, int: 1 }, { costRed: 0.04, maxHp: -0.02 }, 'Pés que não tocam bem o chão — e magias que não pesam bem no bolso.');
boot('botas_andar_brasas', 'Botas de Andar Sobre Brasas', 'v', 20, 'brasa', ['sabatons', 0x3a2a2a, 0xff5a1f, 0xff7a2a], { vit: 2, for: 1 }, { res: { fogo: 0.15, gelo: -0.1 } }, 'Atravessam lava sem pressa. Neve é outra história.');
boot('botas_ferreiro', 'Botas de Ferreiro', 'v', 22, 'brasa', ['boots', 0x4a3a2a, 0xa8b0b8], { vit: 2, pre: 1 }, { critMult: 0.12, speed: -0.02 }, 'Biqueira de aço. Pesada como o martelo.');
boot('pes_basalto', 'Pés de Basalto', 'v', 23, 'engenho', ['sabatons', 0x2a2a2a, 0x5a5a5a], { vit: 3 }, { tBig: 0.05, dodgeCost: 0.08 }, 'Ninguém empurra um vulcão.');
boot('botas_corredor_cinzas', 'Botas do Corredor de Cinzas', 'v', 25, 'fera', ['boots', 0x5a5a5a, 0xff7a2a], { agi: 3 }, { onKill: { energy: 6 }, dr: -0.015 }, 'Correm de uma presa para a próxima.');
boot('botas_trovejantes', 'Botas Trovejantes', 'v', 27, 'tempestade', ['spiked', 0x3a4a6a, 0x9fd8ff, 0x9fd8ff], { agi: 2, for: 1 }, { aoe: 0.08, speed: -0.015 }, 'Cada passo é um trovão: os golpes em área ecoam mais longe.');
boot('sandalias_penitente', 'Sandálias do Penitente', 'v', 29, 'alma', ['sandals', 0x7a7470, 0xd8d0c0], { esp: 3 }, { heal: 0.08, physDmg: -0.03 }, 'Caminhar descalço sobre cinzas ensina a cuidar dos outros.');
boot('botas_arauto_fantasma', 'Botas do Arauto Fantasma', 's', 30, 'alma', ['curled', 0xbfe6ff, 0x6a8aa8, 0xbfe6ff], { int: 2, agi: 1 }, { per: { tag: 'alma', costRed: 0.015 }, maxHp: -0.02 }, 'Anunciam a sua chegada ao além. Cada peça de Alma barateia as magias.');
boot('botas_passo_sombrio', 'Botas de Passo Sombrio', 's', 32, 'sombra', ['winged', 0x22222a, 0x6b4bd8], { agi: 3 }, { onDodge: { energy: 4 }, tBig: -0.04 }, 'Leves como uma sombra que foge da luz.');
boot('grevas_aurora_caida', 'Grevas da Aurora Caída', 's', 34, 'aurora', ['sabatons', 0xfff0c0, 0xffd36b, 0xffe08a], { vit: 2, esp: 1 }, { tLow: [0.3, 0.1], crit: -0.01 }, 'Mesmo caída, a aurora levanta quem a veste.');
boot('botas_penas_coruja', 'Botas de Penas de Coruja', 's', 35, 'fera', ['winged', 0x8a7a6a, 0xd8d0c0], { agi: 2, pre: 1 }, { crit: 0.02, maxHp: -0.02 }, 'Silenciosas e atentas, como a coruja à noite.');
boot('botas_condutoras', 'Botas Condutoras', 's', 37, 'tempestade', ['boots', 0x5a5a7a, 0x9fd8ff], { agi: 1, int: 2 }, { onCrit: { energy: 2 }, heavy: -0.04 }, 'Solas de cobre: cada crítico volta para você como energia.');
boot('sapatos_guizos', 'Sapatos de Guizos', 's', 39, 'festa', ['curled', 0xc06bff, 0xffd36b], { agi: 2, esp: 1 }, { onDodge: { heal: 0.015 }, crit: -0.01 }, 'Plim, plim. Toda esquiva perfeita é uma festa (e um pouco de vida).');
boot('botas_raiz_profunda', 'Botas de Raiz Profunda', 'e', 40, 'raiz', ['fur', 0x5a4a2a, 0x7dcc6a], { vit: 3, esp: 1 }, { tBig: 0.06, speed: -0.03 }, 'Raízes que agarram o chão quando o gigante bate.');
boot('botas_montaria_real', 'Botas de Montaria Real', 'e', 42, 'engenho', ['tall', 0x5a3a2a, 0xffd36b], { vit: 2, agi: 2 }, { speed: 0.03, dodgeCost: 0.05 }, 'Esporas douradas. Feitas para galopar, não para rolar.');
boot('sapatilhas_petala', 'Sapatilhas de Pétala', 'e', 43, 'aurora', ['curled', 0xff8ad8, 0xffe08a], { esp: 2, agi: 2 }, { per: { tag: 'aurora', energyRegen: 0.03 }, dr: -0.015 }, 'Colhidas no Vale das Flores. Cada peça de Aurora perfuma a energia.');
boot('botas_escama_fumegante', 'Botas de Escama Fumegante', 'e', 45, 'brasa', ['spiked', 0x8a2a1a, 0xff7a2a, 0xff7a2a], { for: 2, vit: 2 }, { per: { tag: 'brasa', el: { fogo: 0.04 } }, res: { gelo: -0.08 } }, 'Soltam fumaça. Cada peça de Brasa deixa o fogo mais forte.');
boot('botas_viajante_mares', 'Botas do Viajante das Marés', 'e', 46, 'mare', ['sandals', 0x2a8a8a, 0xd8c8a0], { agi: 2, esp: 2 }, { per: { tag: 'mare', speed: 0.01 }, heavy: -0.04 }, 'Cada peça de Maré é uma corrente a favor.');
boot('botas_bobo_corte', 'Botas Saltitantes do Bobo da Corte', 'e', 48, 'festa', ['curled', 0xffd36b, 0x6b2a8a], { agi: 3, esp: 1 }, { perDistinct: { crit: 0.004 }, dr: -0.01 }, 'Pulam sozinhas. Quanto mais variado o visual, mais sorte nos golpes.');

// ================================================================ 4.17: CONJUNTO DA DIVA (roupa de palco, nível 1, loja de Alvorecer)
helm('fones_diva', 'Fones da Diva', 'a', 1, 'festa', ['circlet', 0x2a2d33, 0x39c5bb, 0x7af5ea], { esp: 2, pre: 1 }, { energyRegen: 0.06, dr: -0.01 }, 'Fones de palco com luz azul-piscina. A música não para, e o fôlego também não.', { set: 'diva' });
chest('blusa_diva', 'Blusa e Saia da Diva', 'a', 1, 'festa', ['tunic', 0xa7b0b5, 0x39c5bb], { agi: 2, esp: 2 }, { speed: 0.02, dr: -0.01 }, 'Blusa cinza sem mangas com gravata azul-piscina e saia preta pregueada com barra colorida.', { set: 'diva' });
glove('mangas_diva', 'Mangas Soltas da Diva', 'a', 1, 'festa', ['wraps', 0x1e2024, 0x39c5bb], { agi: 1, pre: 1 }, { atkSpeed: 0.02, maxHp: -0.01 }, 'Mangas longas e soltas, presas acima do cotovelo, com boca larga e faixa azul-piscina.', { set: 'diva' });
leg('meias_diva', 'Meias Longas da Diva', 'a', 1, 'festa', ['trousers', 0x1e2024, 0x39c5bb], { agi: 2 }, { speed: 0.015, maxHp: -0.01 }, 'Meias pretas até a coxa, com faixa azul-piscina no alto.', { set: 'diva' });
boot('botas_diva', 'Botas Altas da Diva', 'a', 1, 'festa', ['tall', 0x1e2024, 0x39c5bb], { agi: 1, vit: 1 }, { dodgeCost: -0.04, maxEnergy: -0.01 }, 'Botas pretas acima do joelho com sola e faixa azul-piscina. Feitas para dançar no palco.', { set: 'diva' });

// ---------------------------------------------------------------- montagem dos itens
export const SIG_ITEMS = {};
for (const [slot, id, name, isl, lvl, tag, look, stats, perk, desc, o = {}] of T) {
  const [model, color, color2, glow] = look;
  const weight = slot === 'armor' ? o.weight || 'leve' : undefined;
  const def = Math.round((slot === 'armor' ? DEF.armor[weight] : DEF[slot]) * (o.defMul || 1));
  SIG_ITEMS[id] = {
    name, type: slot, sig: true, tag, island: ISL[isl], lvl, model: 'sig_' + model, color, color2, ...(glow ? { glowColor: glow } : {}),
    ...(weight ? { weight } : {}), def, rarity: 'epico', price: Math.round((150 + lvl * lvl * 3.5) * SLOT_PRICE[slot] / 10) * 10,
    stats, perk, desc, ...(o.set ? { set: o.set } : {}),
  };
}
// Lojas: cada ilha vende as 30 peças de lá (6 de cada tipo)
export const SIG_SHOPS = {};
for (const [id, t] of Object.entries(SIG_ITEMS)) (SIG_SHOPS[t.island] ||= []).push(id);

// ---------------------------------------------------------------- texto dos efeitos (gerado dos números: o que está escrito é o que acontece)
const pc = (v) => `${v > 0 ? '+' : '−'}${+(Math.abs(v) * 100).toFixed(1)}%`;
const EL = { fisico: 'físico', fogo: 'fogo', gelo: 'gelo', natureza: 'natureza', arcano: 'arcano', terra: 'terra' };
const ST = { burn: 'queimadura', slow: 'lentidão', poison: 'veneno', stun: 'atordoamento', vuln: 'guarda quebrada', freeze: 'congelamento' };
const SIMPLE = {
  maxHp: 'de vida máxima', maxEnergy: 'de energia máxima', energyRegen: 'de regeneração de energia', speed: 'de velocidade de movimento',
  atkSpeed: 'de velocidade de ataque', crit: 'de chance de crítico', critMult: 'de dano crítico', dr: 'de redução de dano',
  heal: 'de cura recebida e realizada', physDmg: 'de dano físico', magicDmg: 'de dano mágico', statusCh: 'de chance de estados elementais',
  costRed: 'de economia de energia nas habilidades', gather: 'de coleta', profXp: 'de XP de profissões', finisher: 'de dano nos finalizadores de combo',
  heavy: 'de dano nos golpes pesados', combo: 'de dano nos golpes do combo', skill: 'de dano das habilidades', aoe: 'de dano em área',
  big: 'de dano contra chefes e elites', small: 'de dano contra criaturas comuns', vulnDmg: 'de dano contra alvos com a guarda quebrada',
};
function lineOf(k, v) {
  if (k === 'regen') return `${v > 0 ? '+' : '−'}${+(Math.abs(v) * 100).toFixed(2)}% da vida máxima regenerada por segundo`;
  if (k === 'dodgeCost') return `${pc(v)} de custo de esquiva`;
  if (k === 'perfect') return `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2).replace('.', ',')} s na janela de esquiva e bloqueio perfeitos`;
  if (k === 'res') return Object.entries(v).map(([e, x]) => `${x > 0 ? '+' : '−'}${Math.round(Math.abs(x) * 100)}% de resistência a ${EL[e]}`).join(' · ');
  if (k === 'el') return Object.entries(v).map(([e, x]) => `${pc(x)} de dano de ${EL[e]}`).join(' · ');
  if (k === 'leech') return `${pc(v)} do dano causado vira vida`;
  if (k === 'critHeal') return `críticos curam ${+(v * 100).toFixed(1)}% da vida máxima`;
  if (k === 'lowHp') return `${pc(v[1])} de dano com menos de ${Math.round(v[0] * 100)}% de vida`;
  if (k === 'highHp') return `${pc(v[1])} de dano com ${Math.round(v[0] * 100)}% de vida ou mais`;
  if (k === 'tgtLow') return `${pc(v[1])} de dano contra alvos com menos de ${Math.round(v[0] * 100)}% de vida`;
  if (k === 'tgtHigh') return `${pc(v[1])} de dano contra alvos com ${Math.round(v[0] * 100)}% de vida ou mais`;
  if (k === 'onHit') return `golpes da arma: ${Math.round(v[1] * 100)}% de chance de ${ST[v[0]]} (${String(v[2]).replace('.', ',')} s)`;
  if (k === 'critStatus') return `críticos causam ${ST[v[0]]} (${v[1]} s)`;
  if (k === 'tLow') return `${v[1] > 0 ? '−' : '+'}${Math.round(Math.abs(v[1]) * 100)}% de dano recebido com menos de ${Math.round(v[0] * 100)}% de vida`;
  if (k === 'tHigh') return `${v[1] > 0 ? '−' : '+'}${Math.round(Math.abs(v[1]) * 100)}% de dano recebido com ${Math.round(v[0] * 100)}% de vida ou mais`;
  if (k === 'tBig') return `${v > 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)}% de dano recebido de chefes e elites`;
  if (k === 'tSmall') return `${v > 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)}% de dano recebido de criaturas comuns`;
  if (['onDodge', 'onBlock', 'onKill', 'onCrit'].includes(k)) {
    const when = { onDodge: 'Esquiva perfeita', onBlock: 'Bloqueio perfeito', onKill: 'Ao derrotar um inimigo', onCrit: 'Ao acertar um crítico' }[k];
    const p = [];
    if (v.heal) p.push(`cura ${+(v.heal * 100).toFixed(1)}% da vida`);
    if (v.energy) p.push(`+${v.energy} de energia`);
    if (v.buff) { const b = v.buff, q = []; if (b.dmg) q.push(`${pc(b.dmg)} de dano`); if (b.crit) q.push(`${pc(b.crit)} de crítico`); if (b.dr) q.push(`${pc(b.dr)} de redução de dano`); p.push(`${q.join(' e ')} por ${String(b.dur).replace('.', ',')} s`); }
    return `${when}: ${p.join(', ')}`;
  }
  if (k === 'per') { const { tag, ...rest } = v; return `Por peça de ${SIG_TAGS[tag].name} equipada: ${Object.entries(rest).map(([a, b]) => lineOf(a, b)).join(' · ')}`; }
  if (k === 'perDistinct') return `Por afinidade diferente equipada: ${Object.entries(v).map(([a, b]) => lineOf(a, b)).join(' · ')}`;
  if (SIMPLE[k]) return `${pc(v)} ${SIMPLE[k]}`;
  return null;
}
// Linhas do efeito, separadas em vantagens (good) e contrapartidas (bad)
export function perkLines(perk) {
  const out = [];
  for (const [k, v] of Object.entries(perk || {})) {
    const text = lineOf(k, v); if (!text) continue;
    let good;
    if (typeof v === 'number') good = k === 'dodgeCost' ? v < 0 : v > 0;
    else if (Array.isArray(v)) good = ['onHit', 'critStatus'].includes(k) ? true : v[1] > 0;
    else if (k === 'res' || k === 'el') { for (const [e, x] of Object.entries(v)) out.push({ text: lineOf(k, { [e]: x }), good: x > 0 }); continue; }
    else good = true;
    out.push({ text, good });
  }
  return out;
}
