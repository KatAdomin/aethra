// content/chests.js — conteúdo dos baús fixos das ilhas (fonte única para cliente e servidor).
// As posições continuam definidas por cada ilha; o conteúdo vem daqui (o servidor valida a abertura).
export const CHESTS = {
  ch_floresta: { island: 'alvorecer', loot: [['pocao_vida', 2], ['madeira', 3]], gold: 30 },
  ch_praia: { island: 'alvorecer', loot: [['pocao_energia', 2], ['anel_cobre', 1]], gold: 25 },
  ch_farol: { island: 'alvorecer', loot: [['machado_guerra', 1]], gold: 60 },
  ch_ruinas: { island: 'alvorecer', loot: [['coroa_ossos', 1], ['pocao_vida_g', 1]], gold: 80 },
  ch_caverna: { island: 'alvorecer', loot: [['cajado_cristal', 1], ['cristal', 2]], gold: 90, rich: true },
  ch_pico: { island: 'alvorecer', loot: [['anel_lunar', 1], ['pocao_vida_g', 2]], gold: 120, rich: true },
  ch_ilhota: { island: 'alvorecer', loot: [['manto_arcano', 1]], gold: 200, rich: true },
  ch_lago: { island: 'alvorecer', loot: [['erva_lunar', 2], ['pocao_vida', 1]], gold: 20 },
  bch_floresta: { island: 'brumas', loot: [['pocao_vida_g', 2], ['madeira_antiga', 3]], gold: 90 },
  bch_pantano: { island: 'brumas', loot: [['cogumelo_pantano', 4], ['amuleto_concha', 1]], gold: 110 },
  bch_ruinas: { island: 'brumas', loot: [['fragmento_runico', 1], ['pocao_energia_g', 2]], gold: 150 },
  bch_caverna: { island: 'brumas', loot: [['cajado_geada', 1], ['prata', 3]], gold: 180, rich: true },
  bch_monte: { island: 'brumas', loot: [['anel_nevoa', 1], ['pocao_vida_s', 1]], gold: 220, rich: true },
  bch_cachoeira: { island: 'brumas', loot: [['montante_brumas', 1]], gold: 260, rich: true },
  bch_lago: { island: 'brumas', loot: [['enguia_brumas', 2], ['pocao_vida_g', 1]], gold: 70 },
  vch_minas: { island: 'vulcao', loot: [['obsidiana', 3], ['pocao_vida_s', 1]], gold: 260 },
  vch_ruinas: { island: 'vulcao', loot: [['espada_obsidiana', 1]], gold: 320, rich: true },
  vch_cavernas: { island: 'vulcao', loot: [['rubi_igneo', 1], ['cetro_vulcao', 1]], gold: 300, rich: true },
  vch_fontes: { island: 'vulcao', loot: [['banquete_vulcao', 2], ['anel_obsidiana', 1]], gold: 380, rich: true },
  vch_rio: { island: 'vulcao', loot: [['flor_brasa', 3], ['pocao_energia_g', 2]], gold: 180 },
  vch_obelisco: { island: 'vulcao', loot: [['fragmento_runico', 2], ['amuleto_brasa', 1]], gold: 400, rich: true },
  // Ilha das Almas Perdidas
  ach_lumen: { island: 'almas', loot: [['tonico_espirito', 2], ['madeira_lumen', 3]], gold: 420 },
  ach_floresta: { island: 'almas', loot: [['couro_ancestral', 3], ['elixir_lumen', 1]], gold: 460 },
  ach_lago: { island: 'almas', loot: [['peixe_lunar', 2], ['po_estelar', 3]], gold: 480 },
  ach_ruinas: { island: 'almas', rich: true, loot: [['espada_eryndor', 1], ['pedra_runica', 3]], gold: 600 },
  ach_jardim: { island: 'almas', rich: true, loot: [['flor_estelar', 3], ['anel_eco', 1]], gold: 640 },
  ach_cemiterio: { island: 'almas', rich: true, loot: [['elmo_eryndor', 1], ['ectoplasma_luz', 4]], gold: 620 },
  ach_torre: { island: 'almas', rich: true, loot: [['manto_lumen', 1], ['fragmento_estelar', 1]], gold: 720 },
  ach_mirante: { island: 'almas', rich: true, loot: [['cajado_lumen', 1], ['essencia_antiga', 1]], gold: 800 },
  ach_gruta: { island: 'almas', rich: true, loot: [['machado_sentinela', 1], ['cristal_prismatico', 2]], gold: 800 },
};

// Posições (para o servidor validar a distância ao abrir). Devem coincidir com as ilhas.
export const CHEST_POS = {"ch_floresta": [-108, 22], "ch_praia": [-10, 132], "ch_farol": [-97, 95], "ch_ruinas": [101, 77], "ch_caverna": [-40, -99], "ch_pico": [-4.5, -110.4], "ch_ilhota": [178, 168], "ch_lago": [62, -32], "bch_floresta": [-104, 42], "bch_pantano": [-96, 117], "bch_ruinas": [9, -2], "bch_caverna": [-34, -103], "bch_monte": [3.6, -112.6], "bch_cachoeira": [55, -57], "bch_lago": [64, 2], "vch_minas": [109.7, 49.7], "vch_ruinas": [114, -50], "vch_cavernas": [-112, 27], "vch_fontes": [156, 100], "vch_rio": [-90, 12], "vch_obelisco": [-146, -84], "ach_lumen": [-26, 98], "ach_floresta": [-108, 26], "ach_lago": [70, 60], "ach_ruinas": [4, 10], "ach_jardim": [108, -48], "ach_cemiterio": [-80, 118], "ach_torre": [66, -98], "ach_mirante": [-148, -67], "ach_gruta": [160, 24]};
