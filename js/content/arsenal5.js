// content/arsenal5.js — Atualização 4.5 "Arsenal Lendário": 50 armas novas, cada uma com estilo de luta,
// animações e especialidade próprias. Dados puros (cliente e servidor).
//
// Cada arma tem:
//   - um KIT único (combo + golpe pesado), no mesmo formato de content/kits.js (o servidor confere evento a evento);
//   - uma ESPECIALIDADE (kit.perk), bônus condicional calculado em rules.kitPerks com dados que o servidor conhece
//     (distância, vida do alvo/jogador, acertos seguidos, tamanho do alvo, vulnerabilidade...);
//   - um modelo 3D novo (models8.js) e animações novas (player.js).
// Onde conseguir: lojas das ilhas (comum/incomum/raro), chefes (épico/lendário) e troca de Emblemas no Nexus.

const M = (at, range, arc, o = {}) => ({ t: 'melee', at, range, arc, ...o });
const P = (at, o = {}) => ({ t: 'proj', at, noHome: o.homing ? undefined : 1, ...o });

// Dano base por nível (mesma curva das armas existentes) e raridade
const CURVE = [[1, 10], [10, 22], [20, 42], [30, 84], [40, 130], [50, 155], [60, 200], [70, 240], [80, 280]];
const RF = { comum: 0.9, incomum: 0.95, raro: 1, epico: 1.06, lendario: 1.12 };
function dmgAt(lvl, rarity, wtype) {
  let v = CURVE[CURVE.length - 1][1];
  for (let i = 1; i < CURVE.length; i++) if (lvl <= CURVE[i][0]) { const [l0, d0] = CURVE[i - 1], [l1, d1] = CURVE[i]; v = d0 + ((lvl - l0) / (l1 - l0)) * (d1 - d0); break; }
  return Math.round(v * RF[rarity] * (wtype === 'axe' ? 1.08 : wtype === 'staff' ? 0.97 : 1));
}
const PRICE = { comum: 1, incomum: 1.4, raro: 2, epico: 3, lendario: 5 };
const priceAt = (lvl, rarity) => Math.round(((20 + lvl * lvl * 3) * PRICE[rarity]) / 10) * 10;

// ---------------------------------------------------------------- as 50 armas
// [id, nome, modelo, tipo, nível, raridade, elemento, cor, brilho, atributos, onde, descrição]
const W = [
  // ===== Ilha do Alvorecer (1–10)
  ['funda_pastor', 'Funda do Pastor', 'sling', 'sword', 2, 'comum', null, 0x8a6a4a, 0, { agi: 1 }, 'shop:alvorecer', 'Pedras redondas do riacho. Simples e certeira.'],
  ['manoplas_couro', 'Manoplas de Couro', 'gauntlets', 'sword', 3, 'comum', null, 0x8a5a3a, 0, { for: 1 }, 'shop:alvorecer', 'Luvas reforçadas de boxeador da vila.'],
  ['arco_cacador', 'Arco do Caçador', 'bow', 'sword', 4, 'incomum', null, 0x7a5a32, 0, { pre: 2 }, 'shop:alvorecer', 'Madeira de teixo e corda de linho.'],
  ['bastao_monge', 'Bastão do Monge', 'quarterstaff', 'sword', 6, 'incomum', null, 0x9a7a4a, 0, { agi: 2 }, 'shop:alvorecer', 'Leve, longo e rápido como o vento.'],
  ['lanterna_vagalume', 'Lanterna dos Vaga-lumes', 'lantern', 'staff', 8, 'raro', 'luz', 0xc9a64a, 0xffe68a, { int: 3 }, 'drop:golem', 'Vaga-lumes encantados moram aqui dentro.'],
  // ===== Ilha das Brumas (10–20)
  ['chicote_espinhos', 'Chicote de Espinhos', 'whip', 'sword', 11, 'incomum', 'natureza', 0x4a7a3a, 0, { agi: 2, pre: 1 }, 'shop:brumas', 'Trançado com vinhas espinhosas das brumas.'],
  ['sais_gemeos', 'Sais Gêmeos', 'sai', 'sword', 12, 'raro', null, 0xc0c4cc, 0, { agi: 3 }, 'shop:brumas', 'Desarmam o inimigo com um giro de punho.'],
  ['kusarigama_nevoa', 'Kusarigama da Névoa', 'kusarigama', 'sword', 14, 'raro', null, 0x9ab0c0, 0x9fe8ff, { agi: 2, for: 2 }, 'shop:brumas', 'Foice e peso unidos por uma corrente.'],
  ['baralho_vidente', 'Baralho da Vidente', 'cards', 'staff', 16, 'raro', 'arcano', 0x8a3aaa, 0xd0b0ff, { int: 4 }, 'drop:oraculo', 'As cartas sempre sabem onde cair.'],
  ['sino_brumas', 'Sino das Brumas', 'bell', 'staff', 18, 'raro', 'arcano', 0xb8a070, 0xbfe6ff, { int: 3, esp: 2 }, 'drop:hidra', 'Cada badalada sacode a névoa — e os inimigos.'],
  ['sombrinha_duelo', 'Sombrinha de Duelo', 'umbrella', 'sword', 19, 'raro', null, 0x5a3a6a, 0, { agi: 3, pre: 2 }, 'shop:brumas', 'Elegante na chuva, mortal no duelo.'],
  // ===== Ilha do Vulcão (20–30)
  ['picareta_guerra', 'Picareta de Guerra', 'warpick', 'axe', 21, 'incomum', null, 0x7a7a82, 0, { for: 3 }, 'shop:vulcao', 'Fura armaduras como fura rocha.'],
  ['alabarda_brasa', 'Alabarda de Brasa', 'halberd', 'axe', 22, 'raro', 'fogo', 0x8a3a2a, 0xff7a2a, { for: 3, vit: 1 }, 'shop:vulcao', 'A lâmina nunca esfria.'],
  ['tonfas_ferreiro', 'Tonfas do Ferreiro', 'tonfa', 'sword', 23, 'raro', null, 0x5a4a3a, 0, { for: 2, agi: 2 }, 'shop:vulcao', 'Duas barras de ferro batido para bater e defender.'],
  ['bolsa_bombas', 'Bolsa de Bombas', 'bombs', 'sword', 24, 'raro', 'fogo', 0x3a3a40, 0xff6a2a, { pre: 3, agi: 1 }, 'shop:vulcao', 'Pólvora vulcânica. Não sacuda.'],
  ['garras_salamandra', 'Garras da Salamandra', 'claws', 'sword', 26, 'epico', 'fogo', 0xd04a1a, 0xffb347, { agi: 4, for: 2 }, 'drop:colosso', 'Arranham e queimam ao mesmo tempo.'],
  ['incensario_cinzas', 'Incensário de Cinzas', 'censer', 'staff', 28, 'epico', 'fogo', 0x6a4a2a, 0xff8a3a, { int: 5, esp: 2 }, 'drop:forjador', 'A fumaça sagrada vira brasa nos inimigos.'],
  // ===== Ilha das Almas Perdidas (30–40)
  ['besta_sentinela', 'Besta da Sentinela', 'crossbow', 'sword', 31, 'raro', null, 0x6a6a72, 0, { pre: 4, agi: 2 }, 'shop:almas', 'Mecanismo de catraca: dispara em rajadas.'],
  ['chakrams_lua', 'Chakrams Lunares', 'chakram', 'sword', 33, 'epico', 'luz', 0xd9e0ff, 0xbfd8ff, { agi: 5, pre: 2 }, 'drop:bibliotecario', 'Voltam para a mão como a lua volta ao céu.'],
  ['harpa_almas', 'Harpa das Almas', 'harp', 'staff', 34, 'epico', 'arcano', 0xe8d8a0, 0xd0b0ff, { int: 5, esp: 3 }, 'drop:aurelion', 'Toca a canção que as almas perdidas lembram.'],
  ['espelho_reflexos', 'Espelho dos Reflexos', 'mirror', 'staff', 36, 'epico', 'luz', 0xc0c8d8, 0xe8f4ff, { int: 6, pre: 2 }, 'drop:coracao_cristal', 'O inimigo vê a própria luz voltar contra ele.'],
  ['glaive_almas', 'Glaive das Almas', 'glaive', 'sword', 38, 'epico', 'arcano', 0x3a3a5a, 0xa66bff, { for: 4, agi: 4 }, 'drop:seraphel', 'Uma haste, duas lâminas, mil almas.'],
  ['ampulheta_eterna', 'Ampulheta Eterna', 'hourglass', 'staff', 39, 'lendario', 'arcano', 0xc9a64a, 0xffe08a, { int: 8, esp: 3 }, 'drop:seraphel', 'Quem segura a areia, segura o tempo.'],
  // ===== Eldoria (40–50)
  ['espada_escudo_real', 'Espada e Escudo Real', 'swordshield', 'sword', 41, 'raro', null, 0xc0c4cc, 0, { for: 4, vit: 4 }, 'shop:eldoria', 'O par clássico dos cavaleiros da Coroa.'],
  ['bumerangue_vento', 'Bumerangue do Vento', 'boomerang', 'sword', 42, 'raro', null, 0x9a6a3a, 0, { agi: 5, pre: 3 }, 'shop:eldoria', 'Sempre volta. Às vezes acerta duas vezes.'],
  ['chicote_relampago', 'Chicote Relâmpago', 'whip', 'sword', 43, 'epico', 'arcano', 0x3a4a8a, 0xbfd8ff, { agi: 5, int: 3 }, 'drop:sentinela_coroa', 'A corrente salta de inimigo em inimigo.'],
  ['arco_longo_elfico', 'Arco Longo Élfico', 'longbow', 'sword', 44, 'epico', 'natureza', 0x4a7a3a, 0x9fe86a, { pre: 6, agi: 3 }, 'drop:rei_raizes', 'Feito do galho mais alto da Floresta Antiga.'],
  ['arpao_baleeiro', 'Arpão do Baleeiro', 'harpoon', 'sword', 45, 'raro', 'gelo', 0x6a8a9a, 0, { for: 5, pre: 2 }, 'shop:eldoria', 'Arremessa, fisga e puxa.'],
  ['martelo_forja', 'Martelo da Forja', 'forgehammer', 'axe', 46, 'epico', 'fogo', 0x5a5a62, 0xff7a2a, { for: 7, vit: 2 }, 'drop:rei_raizes', 'Cada pancada solta faíscas — e às vezes uma bigorna.'],
  ['varinha_fada', 'Varinha da Fada', 'wand', 'staff', 47, 'epico', 'natureza', 0xe8c8f0, 0xff9ae8, { int: 7, esp: 3 }, 'drop:sentinela_coroa', 'Pó de fada: brilha, pula e cura.'],
  // ===== Ilha das Marés Partidas (50–60)
  ['sabre_corsario', 'Sabre do Corsário', 'cutlass', 'sword', 51, 'raro', null, 0xd0d4dc, 0, { agi: 5, for: 4 }, 'shop:mares', 'Cortes de abordagem e um chute no convés.'],
  ['concha_sereia', 'Concha da Sereia', 'conch', 'staff', 53, 'epico', 'gelo', 0xf0b8c8, 0x9fe8ff, { int: 8, esp: 3 }, 'drop:capitao_tormenta', 'Sopre e o mar responde.'],
  ['adagas_coral', 'Adagas de Coral', 'coraldaggers', 'sword', 54, 'raro', 'natureza', 0xff8a6a, 0, { agi: 6, pre: 3 }, 'shop:mares', 'Marcam a presa; depois, atravessam.'],
  ['corrente_ancora', 'Corrente da Âncora', 'anchor', 'axe', 55, 'epico', null, 0x4a5058, 0x6fd3ff, { for: 9, vit: 3 }, 'drop:kraken_rei', 'Uma âncora de navio de guerra, numa corrente.'],
  ['lanca_narval', 'Lança do Narval', 'narwhal', 'sword', 57, 'epico', 'gelo', 0xe8f0f8, 0x9fe8ff, { agi: 5, for: 5 }, 'drop:kraken_rei', 'O chifre espiralado do narval-rei.'],
  ['tambores_tormenta', 'Tambores da Tormenta', 'drums', 'staff', 59, 'lendario', 'arcano', 0x8a5a3a, 0xbfd8ff, { int: 10, esp: 4 }, 'drop:leviata_ancestral', 'O ritmo da tempestade em suas mãos.'],
  ['tridente_profundo', 'Tridente das Profundezas', 'deeptrident', 'sword', 60, 'lendario', 'gelo', 0x2a5a7a, 0x5ad8c8, { for: 7, agi: 5 }, 'drop:leviata_ancestral', 'Comanda as correntes do abismo.'],
  // ===== Deserto de Sahrim (60–70)
  ['khopesh_gemeos', 'Khopesh Gêmeos', 'khopesh', 'sword', 61, 'raro', 'terra', 0xc9a64a, 0, { agi: 6, for: 4 }, 'shop:sahrim', 'Lâminas em gancho: puxam antes de cortar.'],
  ['cetro_escaravelho', 'Cetro do Escaravelho', 'scepter', 'staff', 63, 'epico', 'terra', 0x2a6a5a, 0x5ae8c8, { int: 10, esp: 3 }, 'drop:esfinge_eterna', 'Escaravelhos sagrados obedecem ao portador.'],
  ['ankh_vida', 'Ankh da Vida', 'ankh', 'staff', 64, 'epico', 'luz', 0xffd36b, 0xffe68a, { int: 9, vit: 5 }, 'drop:farao_akhenrah', 'A chave da vida: fere a escuridão, cura quem a segura.'],
  ['arco_sol_poente', 'Arco do Sol Poente', 'sunbow', 'sword', 66, 'lendario', 'fogo', 0xd06a2a, 0xffb347, { pre: 9, agi: 5 }, 'drop:sol_negro', 'Cada flecha leva um pedaço do pôr do sol.'],
  ['garras_chacal', 'Garras do Chacal', 'jackalclaws', 'sword', 67, 'epico', 'terra', 0x3a3028, 0xffd36b, { agi: 8, for: 4 }, 'drop:farao_akhenrah', 'Os chacais de Anubira caçam em bando — e você também.'],
  ['bastao_miragem', 'Bastão da Miragem', 'miragestaff', 'staff', 69, 'lendario', 'arcano', 0x9ae8e8, 0xd0f8ff, { int: 12, pre: 4 }, 'drop:sol_negro', 'O que você vê nem sempre está lá.'],
  // ===== Picos de Aeris e Nexus (70–80)
  ['alabarda_celeste', 'Alabarda Celeste', 'skyhalberd', 'axe', 72, 'epico', 'luz', 0xe8f0ff, 0xffe08a, { for: 11, vit: 4 }, 'drop:aethon_grifo_rei', 'Forjada para derrubar dragões do céu.'],
  ['manoplas_celestes', 'Manoplas Celestes', 'skygauntlets', 'sword', 74, 'epico', 'arcano', 0x8aa0d8, 0xbfd8ff, { for: 8, agi: 6 }, 'drop:tempestarion', 'Socos que trovejam.'],
  ['arco_vendaval', 'Arco do Vendaval', 'windbow', 'sword', 73, 'epico', null, 0xbff7e0, 0xe8fff8, { pre: 10, agi: 6 }, 'drop:aethon_grifo_rei', 'O vento leva as flechas aonde você quiser.'],
  ['flauta_ventos', 'Flauta dos Ventos', 'flute', 'staff', 76, 'epico', null, 0xd9c7a0, 0xbff7e0, { int: 12, esp: 4 }, 'drop:tempestarion', 'A melodia corta como lâmina.'],
  ['chakram_estelar', 'Chakram Estelar', 'starchakram', 'sword', 75, 'lendario', 'arcano', 0x2a2a5a, 0xd0b0ff, { agi: 10, pre: 6 }, 'drop:astraea', 'Um anel de estrelas que nunca para de girar.'],
  ['lamina_cometa', 'Lâmina Cometa', 'cometblade', 'sword', 78, 'lendario', 'luz', 0xe8f4ff, 0x9fe8ff, { for: 9, agi: 7 }, 'drop:astraea', 'Deixa estrelas onde corta.'],
  ['foice_eclipse', 'Foice do Eclipse', 'eclipsescythe', 'axe', 79, 'lendario', 'arcano', 0x1a1428, 0xff5a8a, { for: 12, vit: 5 }, 'exchange:70', 'Quando o sol e a lua se cruzam, a foice colhe vidas.'],
  ['glaive_ecos', 'Glaive dos Ecos', 'echoglaive', 'sword', 80, 'lendario', 'arcano', 0xd0b0ff, 0xffffff, { for: 9, agi: 9 }, 'exchange:90', 'Cada golpe ecoa uma segunda vez.'],
];

// ---------------------------------------------------------------- estilos de luta (um por arma)
// m = multiplicador por acerto. Orçamento parecido com as armas existentes do mesmo tipo.
export const ARSENAL_KITS = {
  funda_pastor: {
    name: 'Pedrada', spec: 'Primeiro Tiro: +30% de dano em alvos com a vida cheia.', perk: [{ k: 'opener', above: 0.95, add: 0.3 }],
    desc: 'Gira a funda e arremessa pedras em arco que atordoam por um instante. Pesado: rajada de cinco pedras em leque.',
    combo: [
      { m: 1.1, gap: 0.3, st: { stun: 0.25 }, anim: 'toss', dur: 0.5, fx: [P(0.5, { shape: 'rock', speed: 22, lob: 5, life: 1.4, size: 0.9, color: 0x9a8a7a })] },
      { m: 1.3, gap: 0.34, st: { stun: 0.35 }, anim: 'toss', dur: 0.55, fx: [P(0.52, { shape: 'rock', speed: 24, lob: 5, life: 1.4, size: 1.1, color: 0x9a8a7a, endAoe: 1.6 })] },
    ],
    heavy: { m: 0.55, cost: 12, anim: 'twirl', dur: 0.8, strike: 0.6, fx: [P(0.62, { shape: 'rock', n: 5, cap: 5, spread: 0.2, speed: 24, lob: 4, life: 1.2, color: 0x9a8a7a })] },
  },
  manoplas_couro: {
    name: 'Boxe de Taverna', spec: 'Corpo a Corpo: +20% de dano colado no inimigo; cada soco recupera 1 de energia.', perk: [{ k: 'near', max: 2.6, add: 0.2 }, { k: 'energy', n: 1 }],
    desc: 'Jab, jab, gancho e um soco para cima. Muito rápido, pouco alcance. Pesado: soco carregado que arremessa longe.',
    combo: [
      { m: 0.8, gap: 0.16, anim: 'jabR', dur: 0.3, lunge: 2.5, fx: [M(0.45, 2.2, 1.2, { knock: 0.6 })] },
      { m: 0.8, gap: 0.16, anim: 'jabL', dur: 0.3, lunge: 2.5, fx: [M(0.45, 2.2, 1.2, { knock: 0.6 })] },
      { m: 1.1, gap: 0.22, anim: 'hook', dur: 0.4, lunge: 3, fx: [M(0.5, 2.3, 2.0, { knock: 1.5 })] },
      { m: 1.5, gap: 0.3, st: { stun: 0.4 }, anim: 'uppercut', dur: 0.5, lunge: 2, fx: [M(0.5, 2.3, 1.4, { knock: 3, slash: 1, tilt: 1.5 })] },
    ],
    heavy: { m: 2.6, cost: 12, anim: 'jabR', dur: 0.75, windup: 0.5, strike: 0.62, lunge: 8, force: 1, lf: 0.45, lt: 0.62, fx: [M(0.58, 2.5, 1.4, { knock: 9, ring: 1 })] },
  },
  arco_cacador: {
    name: 'Tiro Certeiro', spec: 'Olho de Águia: +25% de dano a 9 metros ou mais.', perk: [{ k: 'far', min: 9, add: 0.25 }],
    desc: 'Duas flechas rápidas e um tiro triplo. Pesado: puxa a corda até o fim e solta uma flecha que atravessa tudo.',
    combo: [
      { m: 1.0, gap: 0.26, anim: 'draw', dur: 0.48, fx: [P(0.55, { shape: 'arrow', speed: 38, life: 0.9, homing: 1, color: 0xd9c7a0 })] },
      { m: 1.0, gap: 0.26, anim: 'draw', dur: 0.48, fx: [P(0.55, { shape: 'arrow', speed: 38, life: 0.9, homing: 1, color: 0xd9c7a0 })] },
      { m: 0.55, gap: 0.32, anim: 'draw', dur: 0.6, fx: [P(0.6, { shape: 'arrow', n: 3, cap: 3, spread: 0.14, speed: 38, life: 0.9, color: 0xd9c7a0 })] },
    ],
    heavy: { m: 2.6, cost: 12, anim: 'draw', dur: 1.0, windup: 0.75, strike: 0.82, fx: [P(0.8, { shape: 'arrow', size: 1.6, speed: 55, life: 0.8, pierce: 1, color: 0xffe08a, knock: 4 })] },
  },
  bastao_monge: {
    name: 'Caminho do Bastão', spec: 'Ritmo: cada acerto seguido no mesmo alvo dá +5% de dano (até +30%).', perk: [{ k: 'streak', per: 0.05, max: 0.3 }],
    desc: 'Quatro golpes velozes de haste: ponta, giro, chute e varrida. Pesado: salto com apoio no bastão que cai chutando.',
    combo: [
      { m: 0.8, gap: 0.18, anim: 'spear', dur: 0.34, lunge: 3.5, fx: [M(0.45, 3.4, 1.0)] },
      { m: 0.8, gap: 0.18, anim: 'sweepR', dur: 0.38, fx: [M(0.45, 3.2, 3.0, { slash: 1 })] },
      { m: 0.9, gap: 0.2, anim: 'kick', dur: 0.4, lunge: 3, fx: [M(0.5, 2.4, 1.5, { knock: 3 })] },
      { m: 1.2, gap: 0.26, st: { slow: 1.5 }, anim: 'sweep', dur: 0.55, windup: 0.2, fx: [M(0.45, 3.5, 7, { ring: 1, low: 1, knock: 2 })] },
    ],
    heavy: { m: 2.2, cost: 12, anim: 'vault', dur: 0.85, windup: 0.25, strike: 0.7, lunge: 9, lf: 0.25, lt: 0.7, lift: 1.8, toTarget: 1, fx: [{ t: 'nova', at: 0.72, r: 2.8, fx: 'quake', color: 0xd9c7a0, knock: 5 }] },
  },
  lanterna_vagalume: {
    name: 'Luz dos Vaga-lumes', magic: true, spec: 'Iluminar: +25% de dano em alvos vulneráveis.', perk: [{ k: 'vuln', add: 0.25 }],
    desc: 'Solta vaga-lumes que perseguem o alvo. O terceiro golpe é um enxame. Pesado: a lanterna explode em luz e deixa os inimigos vulneráveis.',
    combo: [
      { m: 1.0, gap: 0.26, anim: 'cast', dur: 0.46, fx: [P(0.45, { shape: 'wisp', homing: 1, speed: 16, life: 1.8, color: 0xffe68a, curve: 1 })] },
      { m: 1.0, gap: 0.26, anim: 'cast', dur: 0.46, fx: [P(0.45, { shape: 'wisp', homing: 1, speed: 16, life: 1.8, color: 0xffe68a, curve: 1 })] },
      { m: 0.35, gap: 0.32, anim: 'raise', dur: 0.62, fx: [P(0.5, { shape: 'wisp', n: 5, cap: 5, radial: 1, homing: 1, speed: 13, life: 2, color: 0xffe68a, curve: 1 })] },
    ],
    heavy: { m: 2.0, cost: 14, st: { vuln: 5 }, anim: 'raise', dur: 0.8, windup: 0.4, fx: [{ t: 'nova', at: 0.55, r: 4.5, fx: 'light', color: 0xffe68a, knock: 3 }] },
  },
  chicote_espinhos: {
    name: 'Açoite de Vinhas', spec: 'Espinhos: 30% de chance de envenenar por 4 s.', perk: [{ k: 'onHit', st: 'poison', ch: 0.3, d: 4 }],
    desc: 'Chicotadas de longo alcance (estreitas). A terceira laça o inimigo e o puxa para perto. Pesado: gira o chicote em volta.',
    combo: [
      { m: 1.0, gap: 0.26, anim: 'whipR', dur: 0.46, fx: [M(0.5, 5.6, 0.7, { slash: 1, color: 0x7dff6a, knock: 0.5 })] },
      { m: 1.05, gap: 0.26, anim: 'whipL', dur: 0.46, fx: [M(0.5, 5.6, 0.7, { slash: 1, rev: 1, color: 0x7dff6a, knock: 0.5 })] },
      { m: 1.3, gap: 0.32, st: { slow: 2 }, anim: 'whipR', dur: 0.6, fx: [M(0.5, 6.2, 0.8, { slash: 1, color: 0x7dff6a, knock: -5 })] },
    ],
    heavy: { m: 0.8, cost: 12, anim: 'whirl', turns: 2, dur: 0.9, windup: 0.15, fx: [0.35, 0.6, 0.85].map((at) => M(at, 5, 7, { ring: 1, color: 0x7dff6a, knock: 2 })) },
  },
  sais_gemeos: {
    name: 'Desarme', spec: 'Precisão: +12% de chance de crítico.', perk: [{ k: 'crit', add: 0.12 }],
    desc: 'Estocadas alternadas muito rápidas; o terceiro golpe gira os sais e atordoa. Pesado: aparar (invulnerável) e contra-atacar com seis estocadas.',
    combo: [
      { m: 0.75, gap: 0.15, anim: 'stab', dur: 0.3, lunge: 3, fx: [M(0.45, 2.6, 1.0)] },
      { m: 0.75, gap: 0.15, anim: 'stab2', dur: 0.3, lunge: 3, fx: [M(0.45, 2.6, 1.0)] },
      { m: 1.2, gap: 0.24, st: { stun: 0.6 }, anim: 'twinX', dur: 0.48, lunge: 2, fx: [M(0.5, 2.8, 2.0, { slash: 1, knock: 2 })] },
    ],
    heavy: { m: 0.55, cost: 12, iframe: 0.45, anim: 'flurry', dur: 0.95, windup: 0.3, fx: [{ t: 'flurry', at: 0.35, to: 0.9, n: 6, range: 3, arc: 1.4, color: 0xe8f0ff }] },
  },
  kusarigama_nevoa: {
    name: 'Foice e Corrente', spec: 'Laço: +20% de dano em alvos vulneráveis (o peso deixa vulnerável) e +3% por acerto seguido (até +15%).', perk: [{ k: 'vuln', add: 0.2 }, { k: 'streak', per: 0.03, max: 0.15 }],
    desc: 'Corte com a foice e arremesso do peso, que vai e volta. Pesado: gira a corrente em volta, puxando os inimigos.',
    combo: [
      { m: 1.0, gap: 0.22, anim: 'slashR', dur: 0.42, lunge: 3, fx: [M(0.45, 3, 2.2, { slash: 1, color: 0x9fe8ff })] },
      { m: 0.8, gap: 0.3, st: { vuln: 3 }, anim: 'throw', dur: 0.5, fx: [{ t: 'boom', at: 0.45, dist: 8, speed: 24, color: 0x9ab0c0, shape: 'weight' }] },
      { m: 1.3, gap: 0.28, anim: 'slashL', dur: 0.46, lunge: 4, fx: [M(0.45, 3.2, 2.4, { slash: 1, rev: 1, color: 0x9fe8ff, knock: 3 })] },
    ],
    heavy: { m: 0.45, cost: 14, anim: 'twirl', dur: 1.1, strike: 0.85, fx: [{ t: 'field', at: 0.2, r: 4.2, dur: 1.2, ticks: 4, fx: 'wind', color: 0x9fe8ff, follow: 1, pull: 1 }] },
  },
  baralho_vidente: {
    name: 'Leitura da Sorte', magic: true, spec: 'Sorte: +15% de chance de crítico.', perk: [{ k: 'crit', add: 0.15 }],
    desc: 'Arremessa cartas em leque; o terceiro golpe lança cartas que ricocheteiam entre inimigos. Pesado: Roda da Fortuna — cartas giram em volta e disparam juntas.',
    combo: [
      { m: 0.4, gap: 0.24, anim: 'toss', dur: 0.42, fx: [P(0.48, { shape: 'card', n: 3, cap: 3, spread: 0.12, speed: 30, life: 0.9, color: 0xd0b0ff })] },
      { m: 0.4, gap: 0.24, anim: 'toss', dur: 0.42, fx: [P(0.48, { shape: 'card', n: 3, cap: 3, spread: 0.12, speed: 30, life: 0.9, color: 0xff8ab0 })] },
      { m: 1.0, gap: 0.3, anim: 'toss', dur: 0.55, fx: [P(0.5, { shape: 'card', homing: 1, bounce: 3, speed: 24, life: 1.6, color: 0xffd36b })] },
    ],
    heavy: { m: 0.6, cost: 14, anim: 'raise', dur: 1.0, windup: 0.2, fx: [{ t: 'orbit', at: 0.25, add: 1 }, { t: 'orbit', at: 0.4, add: 1 }, { t: 'orbit', at: 0.55, add: 1 }, { t: 'orbit', at: 0.8, fire: 1, n: 6, shape: 'card', color: 0xd0b0ff, m: 0.6 }] },
  },
  sino_brumas: {
    name: 'Badalada', magic: true, spec: 'Eco do Sino: +20% de dano contra criaturas comuns (não chefes).', perk: [{ k: 'small', add: 0.2 }],
    desc: 'Cada badalada solta uma onda sonora em volta de você; a terceira é tão forte que atordoa. Pesado: o sino ecoa várias vezes, deixando tudo lento.',
    combo: [
      { m: 0.9, gap: 0.3, anim: 'ring', dur: 0.5, fx: [{ t: 'nova', at: 0.5, r: 3.2, fx: 'arcane', color: 0xbfe6ff, knock: 2 }] },
      { m: 0.9, gap: 0.3, anim: 'ring', dur: 0.5, fx: [{ t: 'nova', at: 0.5, r: 3.6, fx: 'arcane', color: 0xbfe6ff, knock: 2 }] },
      { m: 1.3, gap: 0.36, st: { stun: 0.8 }, anim: 'raise', dur: 0.7, windup: 0.35, fx: [{ t: 'nova', at: 0.55, r: 4.8, fx: 'arcane', color: 0xffffff, knock: 4 }] },
    ],
    heavy: { m: 0.5, cost: 15, st: { slow: 2 }, anim: 'ring', dur: 0.9, fx: [{ t: 'field', at: 0.4, r: 5, dur: 2.4, ticks: 5, fx: 'notes', color: 0xbfe6ff, follow: 1 }] },
  },
  sombrinha_duelo: {
    name: 'Duelo na Chuva', spec: 'Compostura: +18% de dano com a vida acima de 70%.', perk: [{ k: 'calm', above: 0.7, add: 0.18 }],
    desc: 'Estocadas de florete; o terceiro golpe abre a sombrinha e gira, empurrando tudo. Pesado: salta para trás planando e dispara uma chuva de gotas.',
    combo: [
      { m: 0.9, gap: 0.2, anim: 'thrust', dur: 0.36, lunge: 4, fx: [M(0.45, 3.3, 0.9, { color: 0xd0b0ff })] },
      { m: 0.9, gap: 0.2, anim: 'stab2', dur: 0.36, lunge: 4, fx: [M(0.45, 3.3, 0.9, { color: 0xd0b0ff })] },
      { m: 1.2, gap: 0.3, anim: 'spin', dur: 0.6, windup: 0.2, fx: [M(0.5, 3.2, 7, { ring: 1, knock: 5, color: 0xd0b0ff })] },
    ],
    heavy: { m: 0.42, cost: 13, anim: 'flip', dur: 0.85, windup: 0.15, strike: 0.6, lunge: -7, force: 1, lf: 0.1, lt: 0.5, lift: 1.4, iframe: 0.4, fx: [P(0.6, { shape: 'bubble', n: 6, cap: 6, spread: 0.16, speed: 26, life: 0.9, color: 0x9fe8ff })] },
  },
  picareta_guerra: {
    name: 'Quebra-Couraça', spec: 'Perfurar: +22% de dano em alvos vulneráveis.', perk: [{ k: 'vuln', add: 0.22 }],
    desc: 'Golpes por cima que furam a armadura: o segundo deixa o alvo vulnerável. Pesado: crava a picareta no chão e espinhos de pedra brotam à frente.',
    combo: [
      { m: 1.1, gap: 0.36, anim: 'overhead', dur: 0.62, windup: 0.4, strike: 0.58, lunge: 2.5, fx: [M(0.5, 3, 1.4, { knock: 2, slash: 1, tilt: 1.3 })] },
      { m: 1.6, gap: 0.42, st: { vuln: 4 }, anim: 'execute', dur: 0.78, windup: 0.42, strike: 0.6, lunge: 2.5, fx: [M(0.55, 3.1, 1.2, { knock: 3, slash: 1, tilt: 1.5 })] },
    ],
    heavy: { m: 1.0, cost: 15, anim: 'plant', dur: 0.85, windup: 0.4, strike: 0.55, fx: [{ t: 'spikes', at: 0.55, n: 5, step: 1.6, start: 1.8, r: 1.3, every: 0.07, fx: 'rock' }] },
  },
  alabarda_brasa: {
    name: 'Varredura de Brasa', spec: 'Mata-Gigantes: +22% de dano contra chefes e elites.', perk: [{ k: 'big', add: 0.22 }],
    desc: 'Varrida larga, estocada longa e golpe por cima que deixa fogo no chão. Pesado: gira a alabarda num círculo de chamas.',
    combo: [
      { m: 1.0, gap: 0.32, anim: 'sweepR', dur: 0.55, fx: [M(0.48, 4, 3.2, { slash: 1, color: 0xff7a2a })] },
      { m: 1.2, gap: 0.32, anim: 'spear', dur: 0.5, lunge: 5, fx: [M(0.5, 4.6, 0.9, { color: 0xff7a2a, knock: 3 })] },
      { m: 1.5, gap: 0.4, anim: 'overhead', dur: 0.72, windup: 0.42, strike: 0.58, fx: [M(0.52, 4.2, 1.6, { slash: 1, tilt: 1.3, knock: 4, color: 0xff7a2a }), { t: 'field', at: 0.6, center: 'front', dist: 3.2, r: 1.8, dur: 1.6, ticks: 2, fx: 'fire', color: 0xff5a1f, m: 0.35 }] },
    ],
    heavy: { m: 0.9, cost: 15, anim: 'whirl', turns: 2, dur: 1.0, windup: 0.25, fx: [M(0.45, 4.4, 7, { ring: 1, fire: 1, knock: 4, color: 0xff7a2a }), M(0.8, 4.4, 7, { ring: 1, fire: 1, knock: 4, color: 0xff7a2a }), { t: 'nova', at: 0.85, r: 4.4, fx: 'fire', color: 0xff5a1f, m: 0.6 }] },
  },
  tonfas_ferreiro: {
    name: 'Bigorna Viva', spec: 'Martelar: cada acerto recupera 2 de energia.', perk: [{ k: 'energy', n: 2 }],
    desc: 'Socos giratórios com as tonfas, rápidos e pesados. Pesado: postura de defesa (invulnerável) e contra-ataque com as duas tonfas.',
    combo: [
      { m: 0.9, gap: 0.2, anim: 'twinR', dur: 0.36, lunge: 3, fx: [M(0.45, 2.6, 1.8, { knock: 1.5 })] },
      { m: 0.9, gap: 0.2, anim: 'twinL', dur: 0.36, lunge: 3, fx: [M(0.45, 2.6, 1.8, { knock: 1.5 })] },
      { m: 1.3, gap: 0.28, st: { stun: 0.5 }, anim: 'cross', dur: 0.55, windup: 0.4, strike: 0.6, fx: [M(0.55, 2.8, 1.8, { knock: 4, ring: 1 })] },
    ],
    heavy: { m: 2.4, cost: 12, iframe: 0.6, anim: 'bash', dur: 0.9, windup: 0.6, strike: 0.72, lunge: 6, lf: 0.6, lt: 0.75, fx: [M(0.7, 2.8, 2.2, { knock: 8, ring: 1 })] },
  },
  bolsa_bombas: {
    name: 'Alquimia Explosiva', spec: 'Pólvora: 35% de chance de queimar por 3 s.', perk: [{ k: 'onHit', st: 'burn', ch: 0.35, d: 3 }],
    desc: 'Arremessa bombas em arco que explodem no chão. O terceiro golpe é uma bomba de fumaça que deixa lento. Pesado: chuva de bombas em volta do alvo.',
    combo: [
      { m: 1.1, gap: 0.32, anim: 'toss', dur: 0.5, fx: [P(0.5, { shape: 'bomb', speed: 18, lob: 7, life: 1.6, aoe: 2.2, color: 0xff6a2a })] },
      { m: 1.1, gap: 0.32, anim: 'toss', dur: 0.5, fx: [P(0.5, { shape: 'bomb', speed: 18, lob: 7, life: 1.6, aoe: 2.2, color: 0xff6a2a })] },
      { m: 0.4, gap: 0.36, st: { slow: 3 }, anim: 'toss', dur: 0.55, fx: [{ t: 'field', at: 0.55, center: 'target', range: 14, r: 3, dur: 2, ticks: 3, fx: 'smoke', color: 0x9a9aa0 }] },
    ],
    heavy: { m: 0.9, cost: 15, anim: 'raise', dur: 0.85, windup: 0.3, fx: [{ t: 'meteor', at: 0.5, n: 5, r: 1.8, every: 0.12, delay: 0.5, spread: 3, fx: 'bomb', color: 0xff6a2a, range: 14, knock: 4 }] },
  },
  garras_salamandra: {
    name: 'Frenesi da Salamandra', spec: 'Sangue Quente: +25% de dano com a vida abaixo de 50%, e cada acerto rouba 3% do dano em vida.', perk: [{ k: 'berserk', below: 0.5, add: 0.25 }, { k: 'leech', pct: 0.03 }],
    desc: 'Arranhões rapidíssimos e um bote que atravessa o alvo. Pesado: frenesi de oito garradas de fogo.',
    combo: [
      { m: 0.45, gap: 0.2, anim: 'twinR', dur: 0.34, lunge: 3, fx: [{ t: 'flurry', at: 0.3, to: 0.6, n: 2, range: 2.6, arc: 1.8, color: 0xffb347 }] },
      { m: 0.45, gap: 0.2, anim: 'twinL', dur: 0.34, lunge: 3, fx: [{ t: 'flurry', at: 0.3, to: 0.6, n: 2, range: 2.6, arc: 1.8, color: 0xffb347 }] },
      { m: 1.3, gap: 0.3, iframe: 0.3, anim: 'pounce', dur: 0.55, fx: [{ t: 'dash', at: 0.15, to: 0.6, r: 1.8, hits: 1, color: 0xff6a2a }] },
    ],
    heavy: { m: 0.42, cost: 14, anim: 'flurry', dur: 1.0, windup: 0.15, fx: [{ t: 'flurry', at: 0.15, to: 0.9, n: 8, range: 2.8, arc: 2.2, color: 0xff6a2a, fire: 1 }] },
  },
  incensario_cinzas: {
    name: 'Rito das Cinzas', magic: true, spec: 'Fumaça Sagrada: +20% de dano em alvos vulneráveis e 25% de chance de queimar.', perk: [{ k: 'vuln', add: 0.2 }, { k: 'onHit', st: 'burn', ch: 0.25, d: 3 }],
    desc: 'Balança o incensário na corrente: cada golpe deixa uma nuvem de brasas que queima por um tempo. Pesado: uma nuvem enorme segue você.',
    combo: [
      { m: 0.9, gap: 0.3, anim: 'whipR', dur: 0.5, fx: [M(0.5, 4, 2.4, { fire: 1, color: 0xff8a3a }), { t: 'field', at: 0.55, center: 'front', dist: 3, r: 1.8, dur: 1.8, ticks: 3, fx: 'fire', color: 0xff8a3a, m: 0.3 }] },
      { m: 0.9, gap: 0.3, anim: 'whipL', dur: 0.5, fx: [M(0.5, 4, 2.4, { fire: 1, color: 0xff8a3a }), { t: 'field', at: 0.55, center: 'front', dist: 3, r: 1.8, dur: 1.8, ticks: 3, fx: 'fire', color: 0xff8a3a, m: 0.3 }] },
    ],
    heavy: { m: 0.4, cost: 16, st: { vuln: 3 }, anim: 'twirl', dur: 0.9, strike: 0.6, fx: [{ t: 'field', at: 0.6, r: 4.2, dur: 3, ticks: 6, fx: 'smoke', color: 0xff8a3a, follow: 1 }] },
  },
  besta_sentinela: {
    name: 'Rajada de Virotes', spec: 'Emboscada: +35% de dano em alvos com a vida cheia.', perk: [{ k: 'opener', above: 0.95, add: 0.35 }],
    desc: 'Virotes rápidos que atravessam o alvo; o terceiro explode. Pesado: rajada de cinco virotes seguidos.',
    combo: [
      { m: 1.0, gap: 0.28, anim: 'aim', dur: 0.45, fx: [P(0.5, { shape: 'bolt', speed: 46, life: 0.7, pierce: 1, color: 0xc0c4cc })] },
      { m: 1.0, gap: 0.28, anim: 'aim', dur: 0.45, fx: [P(0.5, { shape: 'bolt', speed: 46, life: 0.7, pierce: 1, color: 0xc0c4cc })] },
      { m: 1.4, gap: 0.36, anim: 'aim', dur: 0.6, fx: [P(0.55, { shape: 'bolt', speed: 40, life: 0.8, aoe: 2.4, color: 0xff7a2a, homing: 1 })] },
    ],
    heavy: { m: 0.6, cost: 14, anim: 'aim', dur: 1.0, windup: 0.2, fx: [0.3, 0.42, 0.54, 0.66, 0.78].map((at) => P(at, { shape: 'bolt', speed: 46, life: 0.7, pierce: 1, color: 0xc0c4cc, cap: 1 })) },
  },
  chakrams_lua: {
    name: 'Fases da Lua', spec: 'Órbita: cada acerto seguido dá +4% de dano (até +24%).', perk: [{ k: 'streak', per: 0.04, max: 0.24 }],
    desc: 'Arremessa um chakram de cada mão; eles acertam na ida e na volta. Pesado: os dois giram em volta de você cortando tudo.',
    combo: [
      { m: 0.7, gap: 0.26, anim: 'fanR', dur: 0.45, fx: [{ t: 'boom', at: 0.45, dist: 9, speed: 24, color: 0xbfd8ff, shape: 'chakram', hand: 'R', ang: 0.3 }] },
      { m: 0.7, gap: 0.26, anim: 'fanL', dur: 0.45, fx: [{ t: 'boom', at: 0.45, dist: 9, speed: 24, color: 0xbfd8ff, shape: 'chakram', hand: 'L', ang: -0.3 }] },
      { m: 0.6, gap: 0.32, anim: 'throw2', dur: 0.55, fx: [{ t: 'boom', at: 0.45, dist: 11, speed: 26, color: 0xe8f0ff, shape: 'chakram', ang: 0.5 }, { t: 'boom', at: 0.45, dist: 11, speed: 26, color: 0xe8f0ff, shape: 'chakram', ang: -0.5 }] },
    ],
    heavy: { m: 0.5, cost: 14, anim: 'whirl', turns: 3, dur: 1.1, windup: 0.1, fx: [{ t: 'field', at: 0.15, r: 3.6, dur: 1.2, ticks: 5, fx: 'blades', color: 0xbfd8ff, follow: 1 }] },
  },
  harpa_almas: {
    name: 'Canção das Almas', magic: true, spec: 'Melodia: cada acerto cura 5% do dano causado.', perk: [{ k: 'leech', pct: 0.05 }],
    desc: 'Notas musicais que perseguem o alvo; o terceiro golpe é um acorde de três notas. Pesado: Canção de Ninar — notas giram em volta, deixando os inimigos lentos.',
    combo: [
      { m: 1.0, gap: 0.26, anim: 'strum', dur: 0.46, fx: [P(0.45, { shape: 'note', homing: 1, speed: 20, life: 1.5, color: 0xd0b0ff, curve: 1 })] },
      { m: 1.0, gap: 0.26, anim: 'strum', dur: 0.46, fx: [P(0.45, { shape: 'note', homing: 1, speed: 20, life: 1.5, color: 0xffd36b, curve: 1 })] },
      { m: 0.6, gap: 0.32, anim: 'strum', dur: 0.6, fx: [P(0.5, { shape: 'note', n: 3, cap: 3, spread: 0.3, homing: 1, speed: 18, life: 1.6, color: 0x9fe8ff, curve: 1 })] },
    ],
    heavy: { m: 0.45, cost: 15, st: { slow: 2.5 }, anim: 'strum', dur: 0.9, fx: [{ t: 'field', at: 0.35, r: 5, dur: 2.6, ticks: 6, fx: 'notes', color: 0xd0b0ff, follow: 1 }] },
  },
  espelho_reflexos: {
    name: 'Reflexo', magic: true, spec: 'Brilho Ofuscante: +10% de chance de crítico e +15% de dano no último golpe do combo.', perk: [{ k: 'crit', add: 0.1 }, { k: 'finisher', add: 0.15 }],
    desc: 'Reflete um raio de luz em linha reta; o terceiro golpe se divide em três raios. Pesado: quatro espelhos surgem em volta e disparam juntos.',
    combo: [
      { m: 1.0, gap: 0.3, anim: 'cast', dur: 0.5, fx: [{ t: 'beam', at: 0.45, len: 14, w: 0.8, color: 0xe8f4ff }] },
      { m: 1.0, gap: 0.3, anim: 'cast', dur: 0.5, fx: [{ t: 'beam', at: 0.45, len: 14, w: 0.8, color: 0xe8f4ff }] },
      { m: 0.6, gap: 0.36, anim: 'bigcast', dur: 0.62, fx: [P(0.5, { shape: 'shard', n: 3, cap: 3, spread: 0.3, speed: 34, life: 0.8, pierce: 1, color: 0xffffff })] },
    ],
    heavy: { m: 0.7, cost: 15, anim: 'raise', dur: 1.0, windup: 0.2, fx: [{ t: 'orbit', at: 0.2, add: 1 }, { t: 'orbit', at: 0.35, add: 1 }, { t: 'orbit', at: 0.5, add: 1 }, { t: 'orbit', at: 0.8, fire: 1, n: 4, shape: 'mirror', color: 0xe8f4ff, m: 0.7 }] },
  },
  glaive_almas: {
    name: 'Dança do Glaive', spec: 'Ceifar: +35% de dano em alvos com menos de 30% de vida.', perk: [{ k: 'exec', below: 0.3, add: 0.35 }],
    desc: 'Giros da haste com as duas lâminas; o terceiro solta uma onda de almas. Pesado: arremessa o glaive girando, que acerta na ida e na volta.',
    combo: [
      { m: 0.6, gap: 0.24, anim: 'spin', dur: 0.5, windup: 0.15, fx: [M(0.35, 3.6, 7, { ring: 1, color: 0xa66bff }), M(0.6, 3.6, 7, { ring: 1, color: 0xa66bff })] },
      { m: 1.1, gap: 0.26, anim: 'sweepL', dur: 0.48, fx: [M(0.48, 3.8, 3.2, { slash: 1, rev: 1, color: 0xa66bff })] },
      { m: 1.2, gap: 0.32, anim: 'sweepR', dur: 0.55, fx: [M(0.45, 3.8, 3, { slash: 1, color: 0xa66bff }), { t: 'wave', at: 0.5, len: 12, color: 0xa66bff, m: 0.6 }] },
    ],
    heavy: { m: 1.3, cost: 14, anim: 'throw', dur: 0.65, fx: [{ t: 'boom', at: 0.4, dist: 12, speed: 22, color: 0xa66bff, shape: 'axe', hide: 1 }] },
  },
  ampulheta_eterna: {
    name: 'Areias do Tempo', magic: true, spec: 'Tempo Parado: +25% de dano em alvos vulneráveis; a areia deixa lento.', perk: [{ k: 'vuln', add: 0.25 }, { k: 'onHit', st: 'slow', ch: 0.5, d: 2 }],
    desc: 'Grãos de areia lentos e perfurantes; o terceiro golpe abre uma área onde o tempo corre devagar. Pesado: Parar o Tempo — congela tudo em volta e explode no fim.',
    combo: [
      { m: 1.1, gap: 0.3, anim: 'cast', dur: 0.5, fx: [P(0.45, { shape: 'sand', speed: 16, life: 1.6, pierce: 1, color: 0xffe08a, size: 1.2 })] },
      { m: 1.1, gap: 0.3, anim: 'cast', dur: 0.5, fx: [P(0.45, { shape: 'sand', speed: 16, life: 1.6, pierce: 1, color: 0xffe08a, size: 1.2 })] },
      { m: 0.45, gap: 0.36, st: { slow: 3, vuln: 3 }, anim: 'bigcast', dur: 0.65, fx: [{ t: 'field', at: 0.5, center: 'target', range: 16, r: 3.4, dur: 2.4, ticks: 4, fx: 'sand', color: 0xffe08a }] },
    ],
    heavy: { m: 0.5, cost: 18, anim: 'raise', dur: 0.95, windup: 0.4, fx: [{ t: 'field', at: 0.5, r: 5, dur: 2.4, ticks: 4, fx: 'sand', color: 0xffe08a, st: { freeze: 1.2 }, last: { m: 2.0 } }] },
  },
  espada_escudo_real: {
    name: 'Guarda Real', spec: 'Escudo Firme: +16% de dano com a vida acima de 70%; o golpe de escudo atordoa.', perk: [{ k: 'calm', above: 0.7, add: 0.16 }],
    desc: 'Corte, pancada de escudo que atordoa e corte por cima. Pesado: investida com o escudo à frente (invulnerável no trajeto).',
    combo: [
      { m: 1.0, gap: 0.24, anim: 'slashR', dur: 0.44, lunge: 3.5, fx: [M(0.45, 3, 2.3, { slash: 1 })] },
      { m: 0.9, gap: 0.28, st: { stun: 0.7 }, anim: 'bash', dur: 0.5, lunge: 4, fx: [M(0.5, 2.4, 1.6, { knock: 4 })] },
      { m: 1.5, gap: 0.3, anim: 'overhead', dur: 0.62, windup: 0.4, strike: 0.58, lunge: 3, fx: [M(0.5, 3.3, 1.8, { slash: 1, tilt: 1.3, knock: 4 })] },
    ],
    heavy: { m: 1.6, cost: 13, iframe: 0.5, anim: 'bash', dur: 0.8, windup: 0.2, lunge: 14, force: 1, lf: 0.2, lt: 0.7, fx: [{ t: 'dash', at: 0.2, to: 0.7, r: 2.2, hits: 1, color: 0xffd36b }, M(0.72, 2.6, 2, { knock: 7, ring: 1 })] },
  },
  bumerangue_vento: {
    name: 'Ida e Volta', spec: 'Revoada: +20% de dano contra criaturas comuns.', perk: [{ k: 'small', add: 0.2 }],
    desc: 'Arremessos em curva que acertam na ida e na volta; o terceiro joga dois bumerangues ao mesmo tempo. Pesado: um bumerangue gigante abre um redemoinho no fim do caminho.',
    combo: [
      { m: 0.75, gap: 0.28, anim: 'throw', dur: 0.46, fx: [{ t: 'boom', at: 0.45, dist: 10, speed: 22, color: 0xd9a060, shape: 'boomerang', ang: 0.6 }] },
      { m: 0.75, gap: 0.28, anim: 'throw', dur: 0.46, fx: [{ t: 'boom', at: 0.45, dist: 10, speed: 22, color: 0xd9a060, shape: 'boomerang', ang: -0.6 }] },
      { m: 0.6, gap: 0.34, anim: 'throw2', dur: 0.55, fx: [{ t: 'boom', at: 0.45, dist: 11, speed: 24, color: 0xd9a060, shape: 'boomerang', ang: 0.8 }, { t: 'boom', at: 0.45, dist: 11, speed: 24, color: 0xd9a060, shape: 'boomerang', ang: -0.8 }] },
    ],
    heavy: { m: 0.5, cost: 14, anim: 'throw', dur: 0.75, windup: 0.35, fx: [{ t: 'boom', at: 0.45, dist: 13, speed: 20, color: 0xbff7e0, shape: 'boomerang', size: 2 }, { t: 'field', at: 0.7, center: 'front', dist: 11, r: 3, dur: 1.4, ticks: 3, fx: 'tornado', color: 0xbff7e0, pull: 1 }] },
  },
  chicote_relampago: {
    name: 'Açoite do Trovão', spec: 'Corrente: cada acerto seguido dá +4% de dano (até +24%).', perk: [{ k: 'streak', per: 0.04, max: 0.24 }],
    desc: 'Chicotadas longas; cada uma solta um relâmpago que salta para mais dois inimigos. Pesado: o chicote estala no ar e raios caem em volta.',
    combo: [
      { m: 0.9, gap: 0.26, anim: 'whipR', dur: 0.46, fx: [M(0.5, 5.6, 0.7, { slash: 1, color: 0xbfd8ff }), { t: 'chain', at: 0.55, n: 2, range: 7, color: 0xbfd8ff, m: 0.35 }] },
      { m: 0.9, gap: 0.26, anim: 'whipL', dur: 0.46, fx: [M(0.5, 5.6, 0.7, { slash: 1, rev: 1, color: 0xbfd8ff }), { t: 'chain', at: 0.55, n: 2, range: 7, color: 0xbfd8ff, m: 0.35 }] },
      { m: 1.2, gap: 0.32, st: { stun: 0.5 }, anim: 'whipR', dur: 0.6, fx: [M(0.5, 6.2, 0.8, { slash: 1, color: 0xffffff }), { t: 'chain', at: 0.55, n: 4, range: 8, color: 0xffffff, m: 0.4 }] },
    ],
    heavy: { m: 0.8, cost: 15, anim: 'twirl', dur: 0.9, strike: 0.55, fx: [{ t: 'meteor', at: 0.55, n: 5, r: 1.6, every: 0.09, delay: 0.05, fx: 'bolt', color: 0xbfd8ff, pick: 'enemies', range: 9, cap: 2 }] },
  },
  arco_longo_elfico: {
    name: 'Chuva de Flechas', spec: 'Olho de Elfo: +25% de dano a 10 metros ou mais.', perk: [{ k: 'far', min: 10, add: 0.25 }],
    desc: 'Flechas rápidas e certeiras; o terceiro golpe atira para o alto e as flechas chovem sobre o alvo. Pesado: flecha-raiz que prende os inimigos com espinhos.',
    combo: [
      { m: 1.0, gap: 0.26, anim: 'draw', dur: 0.46, fx: [P(0.55, { shape: 'arrow', speed: 44, life: 0.9, homing: 1, color: 0x9fe86a })] },
      { m: 1.0, gap: 0.26, anim: 'draw', dur: 0.46, fx: [P(0.55, { shape: 'arrow', speed: 44, life: 0.9, homing: 1, color: 0x9fe86a })] },
      { m: 0.5, gap: 0.34, anim: 'volley', dur: 0.65, fx: [{ t: 'meteor', at: 0.55, n: 6, r: 1.4, every: 0.06, delay: 0.45, spread: 2.2, fx: 'arrows', color: 0x9fe86a, range: 18 }] },
    ],
    heavy: { m: 1.6, cost: 14, st: { stun: 1.0 }, anim: 'draw', dur: 1.0, windup: 0.7, strike: 0.8, fx: [P(0.8, { shape: 'arrow', size: 1.5, speed: 50, life: 0.9, homing: 1, color: 0x7dff6a, endAoe: 2.6 }), { t: 'spikes', at: 0.88, ring: 6, r: 1.1, ringR: 2.2, center: 'target', fx: 'thorn', m: 0.5, range: 20 }] },
  },
  arpao_baleeiro: {
    name: 'Fisgada', spec: 'Primeira Fisgada: +30% de dano em alvos com a vida cheia.', perk: [{ k: 'opener', above: 0.95, add: 0.3 }],
    desc: 'Estocadas longas; o terceiro golpe arremessa o arpão, que fisga e puxa o alvo para você. Pesado: arpão gigante que atravessa a fila de inimigos e congela.',
    combo: [
      { m: 1.0, gap: 0.26, anim: 'spear', dur: 0.46, lunge: 4, fx: [M(0.5, 4.6, 0.8, { color: 0x9fe8ff })] },
      { m: 1.1, gap: 0.26, anim: 'spear', dur: 0.46, lunge: 4, fx: [M(0.5, 4.6, 0.8, { color: 0x9fe8ff })] },
      { m: 1.3, gap: 0.34, st: { slow: 2 }, anim: 'throw', dur: 0.55, fx: [P(0.45, { shape: 'harpoon', speed: 34, life: 0.6, homing: 1, color: 0x9fe8ff, knock: -6 })] },
    ],
    heavy: { m: 2.0, cost: 14, st: { freeze: 1.0 }, anim: 'throw', dur: 0.8, windup: 0.45, strike: 0.6, fx: [P(0.58, { shape: 'harpoon', size: 1.8, speed: 40, life: 0.75, pierce: 1, color: 0x9fe8ff, knock: 3 })] },
  },
  martelo_forja: {
    name: 'Fogo da Forja', spec: 'Mata-Gigantes: +25% de dano contra chefes e elites.', perk: [{ k: 'big', add: 0.25 }],
    desc: 'Marteladas que soltam faíscas; o terceiro golpe faz uma bigorna cair do céu no alvo. Pesado: martelada no chão que solta uma onda de fogo.',
    combo: [
      { m: 1.2, gap: 0.38, anim: 'axeR', dur: 0.66, windup: 0.4, strike: 0.6, lunge: 2.5, fx: [M(0.5, 3.3, 2.4, { knock: 3, slash: 1, fire: 1, color: 0xff7a2a })] },
      { m: 1.3, gap: 0.4, anim: 'overhead', dur: 0.72, windup: 0.42, strike: 0.58, fx: [M(0.52, 3.4, 1.6, { knock: 4, slash: 1, tilt: 1.3, color: 0xff7a2a }), { t: 'nova', at: 0.56, center: 'front', dist: 2.2, r: 2.2, fx: 'fire', color: 0xff7a2a, m: 0.4 }] },
      { m: 1.8, gap: 0.42, st: { stun: 1.0 }, anim: 'raise', dur: 0.8, windup: 0.4, fx: [{ t: 'meteor', at: 0.5, n: 1, r: 2.6, delay: 0.45, fx: 'anvil', color: 0x8a8f99, range: 14, knock: 6 }] },
    ],
    heavy: { m: 1.6, cost: 16, anim: 'slam', dur: 0.85, windup: 0.4, strike: 0.58, fx: [{ t: 'nova', at: 0.58, r: 3, fx: 'quake', color: 0xff7a2a, knock: 5 }, { t: 'wave', at: 0.62, len: 12, color: 0xff6a2a, m: 0.7 }] },
  },
  varinha_fada: {
    name: 'Pó de Fada', magic: true, spec: 'Encanto: cada acerto cura 6% do dano causado.', perk: [{ k: 'leech', pct: 0.06 }],
    desc: 'Faíscas rápidas como agulhas; o terceiro golpe solta uma estrela que pula entre três inimigos. Pesado: Círculo de Fadas — uma roda de cogumelos que pulsa em volta de você.',
    combo: [
      { m: 0.6, gap: 0.18, anim: 'cast', dur: 0.34, fx: [P(0.4, { shape: 'petal', n: 2, cap: 2, spread: 0.08, speed: 34, life: 0.8, homing: 1, color: 0xff9ae8 })] },
      { m: 0.6, gap: 0.18, anim: 'cast', dur: 0.34, fx: [P(0.4, { shape: 'petal', n: 2, cap: 2, spread: 0.08, speed: 34, life: 0.8, homing: 1, color: 0xff9ae8 })] },
      { m: 1.1, gap: 0.3, anim: 'bigcast', dur: 0.55, fx: [P(0.48, { shape: 'star', homing: 1, bounce: 3, speed: 22, life: 1.6, color: 0xffe68a })] },
    ],
    heavy: { m: 0.5, cost: 15, anim: 'pray', dur: 0.85, windup: 0.3, fx: [{ t: 'field', at: 0.4, r: 4.4, dur: 2.6, ticks: 5, fx: 'fairy', color: 0xff9ae8 }] },
  },
  sabre_corsario: {
    name: 'Abordagem', spec: 'Ataque Surpresa: +30% de dano em alvos com a vida cheia.', perk: [{ k: 'opener', above: 0.95, add: 0.3 }],
    desc: 'Dois cortes rápidos e um chute no peito que empurra. Pesado: salto de abordagem que cai com um corte em X.',
    combo: [
      { m: 1.0, gap: 0.2, anim: 'slashR', dur: 0.38, lunge: 3.5, fx: [M(0.45, 3, 2.3, { slash: 1 })] },
      { m: 1.05, gap: 0.2, anim: 'slashL', dur: 0.38, lunge: 3.5, fx: [M(0.45, 3, 2.3, { slash: 1, rev: 1 })] },
      { m: 1.3, gap: 0.28, st: { stun: 0.4 }, anim: 'kick', dur: 0.48, lunge: 3, fx: [M(0.5, 2.6, 1.6, { knock: 7 })] },
    ],
    heavy: { m: 1.2, cost: 13, anim: 'leap', dur: 0.85, windup: 0.25, strike: 0.7, lunge: 10, lf: 0.25, lt: 0.7, lift: 2.2, toTarget: 1, fx: [M(0.72, 3.2, 2.4, { slash: 1, knock: 4 }), M(0.78, 3.2, 2.4, { slash: 1, rev: 1, knock: 4 })] },
  },
  concha_sereia: {
    name: 'Canto do Mar', magic: true, spec: 'Maré Fria: 40% de chance de deixar lento por 2 s; +15% contra alvos vulneráveis.', perk: [{ k: 'onHit', st: 'slow', ch: 0.4, d: 2 }, { k: 'vuln', add: 0.15 }],
    desc: 'Sopra bolhas que flutuam e estouram em água; o terceiro golpe é uma bolha gigante. Pesado: Maremoto, uma onda enorme que varre tudo à frente.',
    combo: [
      { m: 1.0, gap: 0.28, anim: 'cast', dur: 0.48, fx: [P(0.45, { shape: 'bubble', speed: 14, life: 1.6, homing: 1, aoe: 1.8, color: 0x9fe8ff, curve: 1 })] },
      { m: 1.0, gap: 0.28, anim: 'cast', dur: 0.48, fx: [P(0.45, { shape: 'bubble', speed: 14, life: 1.6, homing: 1, aoe: 1.8, color: 0x9fe8ff, curve: 1 })] },
      { m: 1.5, gap: 0.36, st: { vuln: 3 }, anim: 'bigcast', dur: 0.65, fx: [P(0.5, { shape: 'bubble', size: 2.2, speed: 11, life: 2, homing: 1, aoe: 3.2, color: 0xbfefff, knock: 4 })] },
    ],
    heavy: { m: 1.4, cost: 16, anim: 'raise', dur: 0.85, windup: 0.35, fx: [{ t: 'wave', at: 0.5, len: 14, color: 0x6fd3ff, m: 1.4, big: 1 }, { t: 'nova', at: 0.5, center: 'front', dist: 2.5, r: 2.6, fx: 'water', color: 0x9fe8ff, m: 0.5 }] },
  },
  adagas_coral: {
    name: 'Marca do Recife', spec: 'Presa Marcada: +30% de dano em alvos vulneráveis.', perk: [{ k: 'vuln', add: 0.3 }],
    desc: 'Cortes rápidos alternados; o terceiro golpe marca o alvo (fica vulnerável). Pesado: some num lampejo e atravessa o alvo três vezes.',
    combo: [
      { m: 0.75, gap: 0.15, anim: 'twinR', dur: 0.3, lunge: 3, fx: [M(0.45, 2.6, 2.0, { slash: 1, color: 0xff8a6a })] },
      { m: 0.75, gap: 0.15, anim: 'twinL', dur: 0.3, lunge: 3, fx: [M(0.45, 2.6, 2.0, { slash: 1, rev: 1, color: 0xff8a6a })] },
      { m: 1.0, gap: 0.24, st: { vuln: 4 }, anim: 'twinX', dur: 0.45, lunge: 2, fx: [M(0.5, 2.8, 2.0, { slash: 1, color: 0xffd36b, knock: 1 })] },
    ],
    heavy: { m: 0.8, cost: 13, iframe: 0.6, anim: 'dash', dur: 0.85, windup: 0.1, lunge: 12, force: 1, lf: 0.1, lt: 0.8, fx: [{ t: 'dash', at: 0.1, to: 0.8, r: 2, hits: 3, every: 0.2, color: 0xff8a6a }] },
  },
  corrente_ancora: {
    name: 'Peso do Mar', spec: 'Mata-Gigantes: +25% de dano contra chefes e elites.', perk: [{ k: 'big', add: 0.25 }],
    desc: 'Arremessa a âncora na corrente: ela acerta na ida e na volta; o segundo golpe gira a âncora em volta. Pesado: uma âncora gigante cai do céu.',
    combo: [
      { m: 1.0, gap: 0.4, anim: 'throw', dur: 0.62, windup: 0.35, fx: [{ t: 'boom', at: 0.45, dist: 8, speed: 18, color: 0x6fd3ff, shape: 'anchor' }] },
      { m: 0.85, gap: 0.45, anim: 'whirl', turns: 1, dur: 0.75, windup: 0.25, fx: [M(0.5, 4.4, 7, { ring: 1, knock: 5, color: 0x6fd3ff }), M(0.85, 4.4, 7, { ring: 1, knock: 5, color: 0x6fd3ff })] },
    ],
    heavy: { m: 2.6, cost: 17, st: { stun: 1.2 }, anim: 'raise', dur: 0.95, windup: 0.4, fx: [{ t: 'meteor', at: 0.5, n: 1, r: 3.4, delay: 0.55, fx: 'anchor', color: 0x6fd3ff, range: 14, knock: 7 }, { t: 'nova', at: 0.5, center: 'target', range: 14, r: 1, fx: 'water', color: 0x9fe8ff, fxOnly: 1 }] },
  },
  lanca_narval: {
    name: 'Investida do Narval', spec: 'Correnteza: cada acerto seguido dá +5% de dano (até +25%).', perk: [{ k: 'streak', per: 0.05, max: 0.25 }],
    desc: 'Estocada longa, giro da lança e uma investida que atravessa o alvo. Pesado: Chifre do Narval — avança girando como uma broca e congela quem atravessa.',
    combo: [
      { m: 1.0, gap: 0.24, anim: 'spear', dur: 0.44, lunge: 5, fx: [M(0.5, 4.6, 0.8, { color: 0x9fe8ff })] },
      { m: 0.6, gap: 0.26, anim: 'spin', dur: 0.5, windup: 0.15, fx: [M(0.4, 4, 7, { ring: 1, color: 0x9fe8ff }), M(0.65, 4, 7, { ring: 1, color: 0x9fe8ff })] },
      { m: 1.4, gap: 0.3, iframe: 0.3, anim: 'dash', dur: 0.5, lunge: 13, force: 1, lf: 0.1, lt: 0.6, fx: [{ t: 'dash', at: 0.1, to: 0.6, r: 1.8, hits: 1, color: 0x9fe8ff }] },
    ],
    heavy: { m: 0.6, cost: 15, st: { freeze: 0.8 }, iframe: 0.7, anim: 'dash', dur: 0.95, windup: 0.15, lunge: 15, force: 1, lf: 0.15, lt: 0.85, fx: [{ t: 'dash', at: 0.15, to: 0.85, r: 2.2, hits: 4, every: 0.15, color: 0xe8f8ff }] },
  },
  tambores_tormenta: {
    name: 'Ritmo da Tormenta', magic: true, spec: 'Batida: cada acerto recupera 2 de energia; +4% de dano por acerto seguido (até +20%).', perk: [{ k: 'energy', n: 2 }, { k: 'streak', per: 0.04, max: 0.2 }],
    desc: 'Cada batida solta uma onda em volta de você, cada vez maior (pequena, média, grande com raios). Pesado: Ritmo de Guerra — os tambores tocam sozinhos e soltam relâmpagos.',
    combo: [
      { m: 0.9, gap: 0.26, anim: 'stomp', dur: 0.44, fx: [{ t: 'nova', at: 0.5, r: 3, fx: 'arcane', color: 0xbfd8ff, knock: 2 }] },
      { m: 1.0, gap: 0.28, anim: 'stomp', dur: 0.46, fx: [{ t: 'nova', at: 0.5, r: 3.8, fx: 'arcane', color: 0xbfd8ff, knock: 2.5 }] },
      { m: 1.0, gap: 0.34, anim: 'slam', dur: 0.62, windup: 0.4, strike: 0.58, fx: [{ t: 'nova', at: 0.58, r: 4.8, fx: 'arcane', color: 0xffffff, knock: 4 }, { t: 'chain', at: 0.62, n: 3, range: 8, color: 0xbfd8ff, m: 0.4 }] },
    ],
    heavy: { m: 0.45, cost: 18, anim: 'stomp', dur: 0.8, fx: [{ t: 'field', at: 0.4, r: 5.5, dur: 3, ticks: 6, fx: 'bolt', color: 0xbfd8ff, follow: 1 }] },
  },
  tridente_profundo: {
    name: 'Correntes do Abismo', spec: 'Pressão Abissal: +30% de dano em alvos com menos de 35% de vida.', perk: [{ k: 'exec', below: 0.35, add: 0.3 }],
    desc: 'Três estocadas do tridente que puxam o alvo; a terceira abre um redemoinho de água. Pesado: crava o tridente e jatos d\'água explodem em volta.',
    combo: [
      { m: 1.0, gap: 0.26, anim: 'spear', dur: 0.46, lunge: 4, fx: [M(0.5, 4.4, 1.0, { color: 0x5ad8c8, knock: -2 })] },
      { m: 1.05, gap: 0.26, anim: 'spear', dur: 0.46, lunge: 4, fx: [M(0.5, 4.4, 1.0, { color: 0x5ad8c8, knock: -2 })] },
      { m: 0.45, gap: 0.34, st: { slow: 2 }, anim: 'thrust', dur: 0.58, lunge: 3, fx: [M(0.45, 4.4, 1.0, { color: 0x5ad8c8, knock: 2 }), { t: 'field', at: 0.55, center: 'front', dist: 4, r: 2.6, dur: 1.6, ticks: 3, fx: 'whirlpool', color: 0x5ad8c8, pull: 1 }] },
    ],
    heavy: { m: 1.0, cost: 16, anim: 'plant', dur: 0.85, windup: 0.4, strike: 0.55, fx: [{ t: 'meteor', at: 0.55, n: 5, r: 1.8, every: 0.08, delay: 0.1, fx: 'geyser', color: 0x5ad8c8, pick: 'enemies', range: 8, cap: 2, knock: 5 }] },
  },
  khopesh_gemeos: {
    name: 'Ganchos das Dunas', spec: 'Dança de Areia: cada acerto seguido dá +4% de dano (até +28%).', perk: [{ k: 'streak', per: 0.04, max: 0.28 }],
    desc: 'Cortes em gancho que puxam o inimigo para perto; o terceiro é um X. Pesado: Dança da Areia — gira três vezes num redemoinho de lâminas.',
    combo: [
      { m: 0.9, gap: 0.2, anim: 'twinR', dur: 0.38, lunge: 3, fx: [M(0.45, 3, 2.2, { slash: 1, color: 0xe0c070, knock: -2 })] },
      { m: 0.9, gap: 0.2, anim: 'twinL', dur: 0.38, lunge: 3, fx: [M(0.45, 3, 2.2, { slash: 1, rev: 1, color: 0xe0c070, knock: -2 })] },
      { m: 1.3, gap: 0.28, anim: 'twinX', dur: 0.5, lunge: 3, fx: [M(0.5, 3.1, 2.2, { slash: 1, color: 0xffd36b, knock: 3 })] },
    ],
    heavy: { m: 0.55, cost: 14, anim: 'whirl', turns: 3, dur: 1.1, windup: 0.1, fx: [0.25, 0.45, 0.65, 0.85].map((at) => M(at, 3.6, 7, { ring: 1, color: 0xe0c070, knock: 1.5 })) },
  },
  cetro_escaravelho: {
    name: 'Enxame Sagrado', magic: true, spec: 'Picada: 40% de chance de envenenar por 5 s.', perk: [{ k: 'onHit', st: 'poison', ch: 0.4, d: 5 }],
    desc: 'Escaravelhos correm pelo chão até o alvo e pulam para o próximo. Pesado: um enxame cobre a área do alvo e pica tudo várias vezes.',
    combo: [
      { m: 0.9, gap: 0.28, anim: 'cast', dur: 0.48, fx: [P(0.45, { shape: 'scarab', homing: 1, bounce: 1, speed: 18, life: 1.8, color: 0x5ae8c8, low: 1 })] },
      { m: 0.9, gap: 0.28, anim: 'cast', dur: 0.48, fx: [P(0.45, { shape: 'scarab', homing: 1, bounce: 1, speed: 18, life: 1.8, color: 0x5ae8c8, low: 1 })] },
      { m: 0.45, gap: 0.34, anim: 'summon', dur: 0.6, fx: [P(0.5, { shape: 'scarab', n: 4, cap: 4, radial: 1, homing: 1, speed: 15, life: 2, color: 0x5ae8c8 })] },
    ],
    heavy: { m: 0.4, cost: 16, anim: 'summon', dur: 0.85, windup: 0.3, fx: [{ t: 'field', at: 0.45, center: 'target', range: 16, r: 3.6, dur: 3, ticks: 7, fx: 'swarm', color: 0x5ae8c8 }] },
  },
  ankh_vida: {
    name: 'Luz da Vida', magic: true, spec: 'Vida Eterna: cada acerto cura 7% do dano causado.', perk: [{ k: 'leech', pct: 0.07 }],
    desc: 'Raios curtos de luz dourada; o terceiro golpe é uma explosão sagrada à frente. Pesado: Santuário — um pilar de luz castiga os inimigos em volta de você.',
    combo: [
      { m: 1.0, gap: 0.28, anim: 'cast', dur: 0.46, fx: [{ t: 'beam', at: 0.45, len: 10, w: 1.0, color: 0xffe68a }] },
      { m: 1.0, gap: 0.28, anim: 'cast', dur: 0.46, fx: [{ t: 'beam', at: 0.45, len: 10, w: 1.0, color: 0xffe68a }] },
      { m: 1.5, gap: 0.36, anim: 'pray', dur: 0.62, windup: 0.35, fx: [{ t: 'nova', at: 0.55, center: 'front', dist: 3.5, r: 3, fx: 'light', color: 0xffe68a, knock: 3 }] },
    ],
    heavy: { m: 0.55, cost: 16, anim: 'raise', dur: 0.85, windup: 0.3, fx: [{ t: 'field', at: 0.45, r: 4.5, dur: 2.8, ticks: 5, fx: 'sun', color: 0xffe68a, follow: 1 }] },
  },
  arco_sol_poente: {
    name: 'Crepúsculo', spec: 'Horizonte: +25% de dano a 10 metros ou mais; 30% de chance de queimar.', perk: [{ k: 'far', min: 10, add: 0.25 }, { k: 'onHit', st: 'burn', ch: 0.3, d: 3 }],
    desc: 'Flechas de fogo; o terceiro golpe atira uma flecha para o céu que cai como meteoro. Pesado: Sol Nascente — um raio solar atravessa a linha inteira.',
    combo: [
      { m: 1.0, gap: 0.26, anim: 'draw', dur: 0.46, fx: [P(0.55, { shape: 'arrow', speed: 46, life: 0.9, homing: 1, color: 0xffb347 })] },
      { m: 1.0, gap: 0.26, anim: 'draw', dur: 0.46, fx: [P(0.55, { shape: 'arrow', speed: 46, life: 0.9, homing: 1, color: 0xffb347 })] },
      { m: 1.6, gap: 0.36, anim: 'volley', dur: 0.66, fx: [{ t: 'meteor', at: 0.55, n: 1, r: 2.8, delay: 0.5, fx: 'fire', color: 0xff6a2a, range: 20, knock: 5 }] },
    ],
    heavy: { m: 2.4, cost: 16, anim: 'draw', dur: 1.0, windup: 0.7, strike: 0.8, fx: [{ t: 'beam', at: 0.8, len: 22, w: 1.4, color: 0xffb347 }] },
  },
  garras_chacal: {
    name: 'Caçada do Chacal', spec: 'Instinto: +35% de dano em alvos com menos de 30% de vida.', perk: [{ k: 'exec', below: 0.3, add: 0.35 }],
    desc: 'Bote que atravessa o alvo e quatro garradas rápidas. Pesado: Uivo — deixa os inimigos em volta vulneráveis e você parte para o frenesi.',
    combo: [
      { m: 1.1, gap: 0.26, iframe: 0.25, anim: 'pounce', dur: 0.48, fx: [{ t: 'dash', at: 0.15, to: 0.6, r: 1.8, hits: 1, color: 0xffd36b }] },
      { m: 0.45, gap: 0.2, anim: 'twinR', dur: 0.4, lunge: 2, fx: [{ t: 'flurry', at: 0.2, to: 0.7, n: 2, range: 2.8, arc: 1.8, color: 0xffd36b }] },
      { m: 0.45, gap: 0.2, anim: 'twinL', dur: 0.4, lunge: 2, fx: [{ t: 'flurry', at: 0.2, to: 0.7, n: 2, range: 2.8, arc: 1.8, color: 0xffd36b }] },
    ],
    heavy: { m: 0.4, cost: 15, anim: 'shout', dur: 1.0, windup: 0.25, fx: [{ t: 'nova', at: 0.3, r: 5, fx: 'arcane', color: 0xffd36b, st: { vuln: 5 }, knock: 2, m: 0.5 }, { t: 'flurry', at: 0.5, to: 0.95, n: 5, range: 3, arc: 7, ring: 1, color: 0xffd36b }] },
  },
  bastao_miragem: {
    name: 'Ilusão', magic: true, spec: 'Engano: +14% de chance de crítico e +15% no golpe pesado.', perk: [{ k: 'crit', add: 0.14 }, { k: 'heavy', add: 0.15 }],
    desc: 'Duas lâminas de miragem surgem dos lados e voam até o alvo. Pesado: cinco miragens suas aparecem em volta e atacam juntas.',
    combo: [
      { m: 0.6, gap: 0.26, anim: 'cast', dur: 0.46, fx: [P(0.45, { shape: 'blade', n: 2, cap: 2, spread: 0.6, homing: 1, speed: 26, life: 1.2, color: 0xd0f8ff, rise: 1, off: 0.5 })] },
      { m: 0.6, gap: 0.26, anim: 'cast', dur: 0.46, fx: [P(0.45, { shape: 'blade', n: 2, cap: 2, spread: 0.6, homing: 1, speed: 26, life: 1.2, color: 0xd0f8ff, rise: 1, off: -0.5 })] },
      { m: 0.45, gap: 0.32, anim: 'bigcast', dur: 0.6, fx: [P(0.5, { shape: 'blade', n: 4, cap: 4, radial: 1, homing: 1, speed: 24, life: 1.4, color: 0x9ae8e8 })] },
    ],
    heavy: { m: 0.8, cost: 16, anim: 'raise', dur: 1.0, windup: 0.2, fx: [{ t: 'orbit', at: 0.2, add: 1 }, { t: 'orbit', at: 0.35, add: 1 }, { t: 'orbit', at: 0.5, add: 1 }, { t: 'orbit', at: 0.82, fire: 1, n: 5, shape: 'ghost', color: 0xd0f8ff, m: 0.8 }] },
  },
  alabarda_celeste: {
    name: 'Queda do Céu', spec: 'Mata-Dragões: +25% de dano contra chefes e elites.', perk: [{ k: 'big', add: 0.25 }],
    desc: 'Varrida e estocada de luz; o terceiro golpe solta um crescente de luz. Pesado: salto altíssimo até o alvo e queda com uma lança de luz do céu.',
    combo: [
      { m: 1.0, gap: 0.32, anim: 'sweepR', dur: 0.55, fx: [M(0.48, 4.2, 3.2, { slash: 1, color: 0xffe08a })] },
      { m: 1.2, gap: 0.32, anim: 'spear', dur: 0.5, lunge: 5, fx: [M(0.5, 4.8, 0.9, { color: 0xffe08a, knock: 3 })] },
      { m: 1.0, gap: 0.38, anim: 'overhead', dur: 0.68, windup: 0.4, strike: 0.58, fx: [M(0.52, 4.2, 1.6, { slash: 1, tilt: 1.3, knock: 3, color: 0xffe08a }), { t: 'wave', at: 0.55, len: 13, color: 0xffe08a, m: 0.7 }] },
    ],
    heavy: { m: 1.5, cost: 17, anim: 'leap', dur: 1.0, windup: 0.25, strike: 0.75, lunge: 11, lf: 0.25, lt: 0.75, lift: 3.2, toTarget: 1, fx: [{ t: 'meteor', at: 0.5, n: 1, r: 3, delay: 0.25, fx: 'lightspear', color: 0xffe08a, range: 14, knock: 6 }, { t: 'nova', at: 0.78, r: 3.4, fx: 'light', color: 0xffe08a, knock: 5, m: 0.8 }] },
  },
  manoplas_celestes: {
    name: 'Punho do Céu', spec: 'Trovão Interior: +22% de dano colado no inimigo; cada soco recupera 2 de energia.', perk: [{ k: 'near', max: 2.8, add: 0.22 }, { k: 'energy', n: 2 }],
    desc: 'Socos muito rápidos; o terceiro solta um relâmpago que salta para outros inimigos. Pesado: salta e soca o chão, atordoando tudo em volta.',
    combo: [
      { m: 0.8, gap: 0.16, anim: 'jabR', dur: 0.3, lunge: 2.5, fx: [M(0.45, 2.3, 1.3, { knock: 0.8, color: 0xbfd8ff })] },
      { m: 0.8, gap: 0.16, anim: 'jabL', dur: 0.3, lunge: 2.5, fx: [M(0.45, 2.3, 1.3, { knock: 0.8, color: 0xbfd8ff })] },
      { m: 1.0, gap: 0.24, anim: 'hook', dur: 0.42, lunge: 3, fx: [M(0.5, 2.4, 2.0, { knock: 2, color: 0xbfd8ff }), { t: 'chain', at: 0.55, n: 3, range: 7, color: 0xbfd8ff, m: 0.35 }] },
    ],
    heavy: { m: 2.0, cost: 15, st: { stun: 1.2 }, anim: 'slam', dur: 0.85, windup: 0.4, strike: 0.6, lift: 1.6, fx: [{ t: 'nova', at: 0.6, r: 4.4, fx: 'quake', color: 0xbfd8ff, knock: 6 }, { t: 'meteor', at: 0.6, n: 3, r: 1.4, every: 0.06, delay: 0.05, fx: 'bolt', color: 0xbfd8ff, pick: 'enemies', range: 6, cap: 1, m: 0.5 }] },
  },
  arco_vendaval: {
    name: 'Flechas do Vento', spec: 'Rajada: +25% de dano a 10 metros ou mais.', perk: [{ k: 'far', min: 10, add: 0.25 }],
    desc: 'Flechas que fazem curva no ar; o terceiro golpe dispara cinco flechas em leque. Pesado: flecha-ciclone que vira um tornado no alvo, puxando todos.',
    combo: [
      { m: 1.0, gap: 0.24, anim: 'draw', dur: 0.44, fx: [P(0.55, { shape: 'arrow', speed: 40, life: 1.0, homing: 1, curve: 1, color: 0xbff7e0, ang: 0.3 })] },
      { m: 1.0, gap: 0.24, anim: 'draw', dur: 0.44, fx: [P(0.55, { shape: 'arrow', speed: 40, life: 1.0, homing: 1, curve: 1, color: 0xbff7e0 })] },
      { m: 0.4, gap: 0.32, anim: 'draw', dur: 0.6, fx: [P(0.6, { shape: 'arrow', n: 5, cap: 5, spread: 0.14, speed: 40, life: 0.9, color: 0xe8fff8 })] },
    ],
    heavy: { m: 0.5, cost: 15, anim: 'draw', dur: 0.95, windup: 0.65, strike: 0.75, fx: [P(0.75, { shape: 'arrow', size: 1.5, speed: 48, life: 0.8, homing: 1, color: 0xbff7e0 }), { t: 'field', at: 0.85, center: 'target', range: 22, r: 3.4, dur: 2, ticks: 5, fx: 'tornado', color: 0xbff7e0, pull: 1 }] },
  },
  flauta_ventos: {
    name: 'Melodia Cortante', magic: true, spec: 'Ventania: +20% de dano contra criaturas comuns e +3% por acerto seguido (até +15%).', perk: [{ k: 'small', add: 0.2 }, { k: 'streak', per: 0.03, max: 0.15 }],
    desc: 'Cada nota é uma lâmina de vento que atravessa a fila; o terceiro golpe toca três notas em leque. Pesado: Ciclone — uma melodia que gira em volta e puxa os inimigos.',
    combo: [
      { m: 0.9, gap: 0.24, anim: 'strum', dur: 0.42, fx: [{ t: 'wave', at: 0.45, len: 12, color: 0xbff7e0, m: 0.9 }] },
      { m: 0.9, gap: 0.24, anim: 'strum', dur: 0.42, fx: [{ t: 'wave', at: 0.45, len: 12, color: 0xbff7e0, rev: 1, m: 0.9 }] },
      { m: 0.6, gap: 0.3, anim: 'strum', dur: 0.55, fx: [P(0.5, { shape: 'note', n: 3, cap: 3, spread: 0.35, speed: 28, life: 1.0, pierce: 1, color: 0xe8fff8 })] },
    ],
    heavy: { m: 0.45, cost: 16, anim: 'strum', dur: 0.9, fx: [{ t: 'field', at: 0.35, r: 5, dur: 2.4, ticks: 6, fx: 'tornado', color: 0xbff7e0, follow: 1, pull: 1 }] },
  },
  chakram_estelar: {
    name: 'Anel de Estrelas', spec: 'Constelação: cada acerto seguido dá +5% de dano (até +30%).', perk: [{ k: 'streak', per: 0.05, max: 0.3 }],
    desc: 'O chakram ricocheteia entre os inimigos; o terceiro golpe o lança girando no lugar como uma serra. Pesado: Supernova — chakrams de estrelas explodem em todas as direções.',
    combo: [
      { m: 0.8, gap: 0.26, anim: 'fanR', dur: 0.45, fx: [P(0.45, { shape: 'chakram', homing: 1, bounce: 2, speed: 28, life: 1.4, color: 0xd0b0ff })] },
      { m: 0.8, gap: 0.26, anim: 'fanL', dur: 0.45, fx: [P(0.45, { shape: 'chakram', homing: 1, bounce: 2, speed: 28, life: 1.4, color: 0xd0b0ff })] },
      { m: 0.4, gap: 0.34, anim: 'throw', dur: 0.55, fx: [{ t: 'field', at: 0.5, center: 'target', range: 14, r: 2.4, dur: 1.6, ticks: 5, fx: 'blades', color: 0xd0b0ff }] },
    ],
    heavy: { m: 0.9, cost: 16, anim: 'raise', dur: 0.85, windup: 0.35, fx: [{ t: 'nova', at: 0.45, r: 2.5, fx: 'arcane', color: 0xd0b0ff, knock: 3 }, P(0.5, { shape: 'chakram', n: 8, radial: 1, speed: 24, life: 0.9, pierce: 1, color: 0xd0b0ff })] },
  },
  lamina_cometa: {
    name: 'Rastro de Cometa', spec: 'Impacto: +30% de dano em alvos com menos de 35% de vida.', perk: [{ k: 'exec', below: 0.35, add: 0.3 }],
    desc: 'Cortes que deixam estrelas no ar; elas caem um instante depois onde você cortou. Pesado: salta altíssimo e cai como um cometa.',
    combo: [
      { m: 1.0, gap: 0.24, anim: 'slashR', dur: 0.42, lunge: 3.5, fx: [M(0.42, 3.1, 2.4, { slash: 1, color: 0x9fe8ff }), { t: 'meteor', at: 0.5, n: 1, r: 1.6, delay: 0.35, fx: 'star', color: 0x9fe8ff, range: 6, m: 0.35 }] },
      { m: 1.0, gap: 0.24, anim: 'slashL', dur: 0.42, lunge: 3.5, fx: [M(0.42, 3.1, 2.4, { slash: 1, rev: 1, color: 0x9fe8ff }), { t: 'meteor', at: 0.5, n: 1, r: 1.6, delay: 0.35, fx: 'star', color: 0x9fe8ff, range: 6, m: 0.35 }] },
      { m: 1.3, gap: 0.3, anim: 'thrust', dur: 0.55, lunge: 6, fx: [M(0.45, 3.6, 1.1, { knock: 3, color: 0xffffff }), { t: 'meteor', at: 0.55, n: 3, r: 1.6, every: 0.1, delay: 0.3, spread: 1.6, fx: 'star', color: 0x9fe8ff, range: 8, m: 0.35 }] },
    ],
    heavy: { m: 2.6, cost: 17, iframe: 0.6, anim: 'leap', dur: 1.1, windup: 0.2, strike: 0.78, lunge: 12, lf: 0.2, lt: 0.78, lift: 4, toTarget: 1, fx: [{ t: 'nova', at: 0.8, r: 4.2, fx: 'light', color: 0x9fe8ff, knock: 7 }] },
  },
  foice_eclipse: {
    name: 'Eclipse', spec: 'Fome do Eclipse: rouba 8% do dano em vida; +20% de dano com a vida abaixo de 50%.', perk: [{ k: 'leech', pct: 0.08 }, { k: 'berserk', below: 0.5, add: 0.2 }],
    desc: 'Ceifadas largas em volta que puxam os inimigos; o terceiro golpe é uma ceifada dupla. Pesado: Eclipse Total — um sol negro puxa todos e implode.',
    combo: [
      { m: 1.0, gap: 0.34, anim: 'reap', dur: 0.6, windup: 0.3, fx: [M(0.5, 4, 5.5, { ring: 1, color: 0xff5a8a, knock: -3 })] },
      { m: 1.0, gap: 0.34, anim: 'reapL', dur: 0.6, windup: 0.3, fx: [M(0.5, 4, 5.5, { ring: 1, color: 0xff5a8a, knock: -3 })] },
      { m: 0.9, gap: 0.4, anim: 'whirl', turns: 2, dur: 0.8, windup: 0.2, fx: [M(0.5, 4.2, 7, { ring: 1, color: 0xff5a8a, knock: 2 }), M(0.8, 4.2, 7, { ring: 1, color: 0x8a4dff, knock: 4 })] },
    ],
    heavy: { m: 0.55, cost: 18, anim: 'raise', dur: 0.9, windup: 0.4, fx: [{ t: 'field', at: 0.5, center: 'target', range: 16, r: 4.4, dur: 2.6, ticks: 6, fx: 'void', color: 0xff5a8a, pull: 1, last: { m: 2.4 } }] },
  },
  glaive_ecos: {
    name: 'Eco Duplo', spec: 'Ressonância: +4% de dano por acerto seguido (até +24%) e +10% de chance de crítico.', perk: [{ k: 'streak', per: 0.04, max: 0.24 }, { k: 'crit', add: 0.1 }],
    desc: 'Cada golpe acerta e, meio segundo depois, um eco repete o corte. Pesado: Eco Final — três ecos seus avançam juntos atravessando os inimigos.',
    combo: [
      { m: 0.65, gap: 0.26, anim: 'sweepR', dur: 0.5, fx: [M(0.45, 3.8, 3, { slash: 1, color: 0xd0b0ff }), M(0.95, 3.8, 3, { slash: 1, color: 0xffffff, delayHit: 0.4 })] },
      { m: 0.65, gap: 0.26, anim: 'sweepL', dur: 0.5, fx: [M(0.45, 3.8, 3, { slash: 1, rev: 1, color: 0xd0b0ff }), M(0.95, 3.8, 3, { slash: 1, rev: 1, color: 0xffffff, delayHit: 0.4 })] },
      { m: 0.7, gap: 0.32, anim: 'spin', dur: 0.6, windup: 0.15, fx: [M(0.45, 4, 7, { ring: 1, color: 0xd0b0ff }), { t: 'wave', at: 0.6, len: 12, color: 0xffffff, m: 0.7 }] },
    ],
    heavy: { m: 0.7, cost: 17, iframe: 0.6, anim: 'dash', dur: 0.95, windup: 0.1, lunge: 13, force: 1, lf: 0.1, lt: 0.8, fx: [{ t: 'dash', at: 0.1, to: 0.8, r: 2.4, hits: 3, every: 0.2, color: 0xd0b0ff, clone: 1 }] },
  },
};

// ---------------------------------------------------------------- itens (montados a partir da tabela)
export const ARSENAL_ITEMS = {};
export const ARSENAL_SHOP = {};     // ilha -> [ids]
export const ARSENAL_DROPS = {};    // chefe -> [{ id, ch }]
export const ARSENAL_EXCHANGE = {}; // id da troca -> { item, n, cost }
for (const [id, name, model, wtype, lvl, rarity, element, color, glow, stats, src, lore] of W) {
  const t = { name, type: 'weapon', wtype, model, dmg: dmgAt(lvl, rarity, wtype), rarity, lvl, price: priceAt(lvl, rarity), color, stats, desc: lore, arsenal: 1 };
  if (element) t.element = element;
  if (glow) t.glowColor = glow;
  if (wtype === 'sword') { t.spd = ['bow', 'longbow', 'sunbow', 'windbow', 'crossbow'].includes(model) ? 1.0 : ['gauntlets', 'skygauntlets', 'sai', 'claws', 'jackalclaws', 'coraldaggers'].includes(model) ? 1.15 : 1.05; }
  if (wtype === 'axe') t.spd = 0.9;
  if (['halberd', 'skyhalberd', 'glaive', 'echoglaive', 'harpoon', 'narwhal', 'deeptrident', 'quarterstaff', 'whip'].includes(model)) t.reach = 1.2;
  t.kit = id;
  ARSENAL_ITEMS[id] = t;
  const [kind, where] = src.split(':');
  if (kind === 'shop') (ARSENAL_SHOP[where] ||= []).push(id);
  else if (kind === 'drop') (ARSENAL_DROPS[where] ||= []).push({ id, ch: rarity === 'lendario' ? 0.08 : 0.14 });
  else if (kind === 'exchange') ARSENAL_EXCHANGE['x_' + id] = { item: id, n: 1, cost: +where };
}
export const ARSENAL_IDS = W.map((w) => w[0]);
// Rótulos e grips dos modelos novos
export const ARSENAL_LABEL = { sling: 'Funda', gauntlets: 'Manoplas', skygauntlets: 'Manoplas', bow: 'Arco', longbow: 'Arco longo', sunbow: 'Arco', windbow: 'Arco', quarterstaff: 'Bastão', lantern: 'Lanterna', whip: 'Chicote', sai: 'Sais', kusarigama: 'Kusarigama', cards: 'Cartas', bell: 'Sino', umbrella: 'Sombrinha', warpick: 'Picareta', halberd: 'Alabarda', skyhalberd: 'Alabarda', tonfa: 'Tonfas', bombs: 'Bombas', claws: 'Garras', jackalclaws: 'Garras', censer: 'Incensário', crossbow: 'Besta', chakram: 'Chakrams', starchakram: 'Chakram', harp: 'Harpa', mirror: 'Espelho', glaive: 'Glaive', echoglaive: 'Glaive', hourglass: 'Ampulheta', swordshield: 'Espada e escudo', boomerang: 'Bumerangue', harpoon: 'Arpão', forgehammer: 'Martelo', wand: 'Varinha', cutlass: 'Sabre', conch: 'Concha', coraldaggers: 'Adagas', anchor: 'Âncora', narwhal: 'Lança', drums: 'Tambores', deeptrident: 'Tridente', khopesh: 'Khopesh', scepter: 'Cetro', ankh: 'Ankh', miragestaff: 'Bastão', flute: 'Flauta', cometblade: 'Espada', eclipsescythe: 'Foice' };
