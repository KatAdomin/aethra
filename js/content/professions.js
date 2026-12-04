// content/professions.js — profissões de coleta e produção (Atualização 2.0). Dados puros.
export const PROF_MAX = 30;
export const profXpToNext = (lvl) => Math.floor(40 * Math.pow(lvl, 1.4));

export const PROFESSIONS = {
  mineracao: { name: 'Mineração', kind: 'coleta', icon: 'pick', desc: 'Extrai minérios e gemas dos veios.' },
  lenhador: { name: 'Corte de Madeira', kind: 'coleta', icon: 'axe', desc: 'Corta árvores para obter madeira.' },
  herbalismo: { name: 'Coleta de Ervas', kind: 'coleta', icon: 'leaf', desc: 'Colhe ervas, musgos e flores.' },
  pesca: { name: 'Pesca', kind: 'coleta', icon: 'fish', desc: 'Pesque nos pontos de pesca (botão no momento certo).' },
  ferraria: { name: 'Ferraria', kind: 'producao', icon: 'anvil', station: 'bigorna', desc: 'Lingotes, armas e armaduras na bigorna.' },
  alquimia: { name: 'Alquimia', kind: 'producao', icon: 'flask', station: 'alambique', desc: 'Poções e elixires no alambique.' },
  carpintaria: { name: 'Carpintaria', kind: 'producao', icon: 'saw', station: 'bancada', desc: 'Tábuas, cajados e relíquias na bancada.' },
  culinaria: { name: 'Culinária', kind: 'producao', icon: 'pot', station: 'fogueira', desc: 'Comidas com efeitos temporários na fogueira.' },
};

export const STATIONS = {
  bigorna: { name: 'Bigorna', prof: 'ferraria' },
  alambique: { name: 'Alambique', prof: 'alquimia' },
  bancada: { name: 'Bancada de Carpintaria', prof: 'carpintaria' },
  fogueira: { name: 'Fogueira', prof: 'culinaria' },
};

// Nós de coleta: kind → profissão, nível exigido, item, XP de profissão.
// Os nós antigos da Ilha do Alvorecer (herb/wood/ore/crystal) continuam funcionando e agora dão XP.
export const NODES = {
  herb: { prof: 'herbalismo', lvl: 1, item: 'erva_lunar', xp: 10, name: 'Erva Lunar' },
  wood: { prof: 'lenhador', lvl: 1, item: 'madeira', xp: 10, name: 'Árvore' },
  ore: { prof: 'mineracao', lvl: 1, item: 'minerio', xp: 10, name: 'Veio de Ferro' },
  crystal: { prof: 'mineracao', lvl: 5, item: 'cristal', xp: 22, name: 'Cristal Arcano' },
  cogumelo: { prof: 'herbalismo', lvl: 5, item: 'cogumelo_pantano', xp: 18, name: 'Cogumelos do Pântano' },
  prata: { prof: 'mineracao', lvl: 10, item: 'prata', xp: 30, name: 'Veio de Prata' },
  madeira_antiga: { prof: 'lenhador', lvl: 10, item: 'madeira_antiga', xp: 30, name: 'Árvore Ancestral' },
  musgo: { prof: 'herbalismo', lvl: 10, item: 'musgo_brumal', xp: 30, name: 'Musgo Brumal' },
  obsidiana: { prof: 'mineracao', lvl: 12, item: 'obsidiana', xp: 45, name: 'Veio de Obsidiana' },
  madeira_cinzas: { prof: 'lenhador', lvl: 18, item: 'madeira_cinzas', xp: 50, name: 'Árvore de Cinzas' },
  flor_brasa: { prof: 'herbalismo', lvl: 18, item: 'flor_brasa', xp: 50, name: 'Flor de Brasa' },
  rubi: { prof: 'mineracao', lvl: 24, item: 'rubi_igneo', xp: 90, name: 'Veio de Rubi Ígneo' },
  pesca: { prof: 'pesca', lvl: 1, item: 'peixe_comum', xp: 14, name: 'Ponto de Pesca', fish: true },
};

// Peixes possíveis por região (o nível de Pesca libera peixes melhores).
export const FISH = {
  alvorecer: [['peixe_comum', 1, 1]],
  brumas: [['peixe_comum', 1, 0.6], ['enguia_brumas', 10, 0.4]],
  vulcao: [['peixe_comum', 1, 0.4], ['peixe_brasa', 20, 0.6]],
};
export const FISH_XP = { peixe_comum: 14, enguia_brumas: 32, peixe_brasa: 55 };

// Receitas: prof, nível, ingredientes, resultado [id, qtd], XP de profissão.
export const RECIPES = {
  // Ferraria
  r_lingote_ferro: { prof: 'ferraria', lvl: 1, in: [['minerio', 3]], out: ['lingote_ferro', 1], xp: 14 },
  r_espada_ferro: { prof: 'ferraria', lvl: 3, in: [['lingote_ferro', 3], ['madeira', 1]], out: ['espada_ferro', 1], xp: 30 },
  r_elmo_ferro: { prof: 'ferraria', lvl: 5, in: [['lingote_ferro', 4]], out: ['elmo_ferro', 1], xp: 40 },
  r_cota_malha: { prof: 'ferraria', lvl: 7, in: [['lingote_ferro', 6], ['presa_lobo', 2]], out: ['cota_malha', 1], xp: 55 },
  r_lingote_prata: { prof: 'ferraria', lvl: 10, in: [['prata', 3]], out: ['lingote_prata', 1], xp: 30 },
  r_florete: { prof: 'ferraria', lvl: 11, in: [['lingote_prata', 3], ['seda_aranha', 2]], out: ['florete_vento', 1], xp: 80 },
  r_machado_batalha: { prof: 'ferraria', lvl: 12, in: [['lingote_prata', 3], ['lingote_ferro', 3]], out: ['machado_batalha', 1], xp: 85 },
  r_couraca: { prof: 'ferraria', lvl: 14, in: [['lingote_prata', 3], ['escama_pantano', 8]], out: ['couraca_escamas', 1], xp: 110 },
  r_elmo_placas: { prof: 'ferraria', lvl: 16, in: [['lingote_prata', 4], ['lingote_ferro', 4]], out: ['elmo_placas', 1], xp: 120 },
  r_placas: { prof: 'ferraria', lvl: 18, in: [['lingote_prata', 6], ['lingote_ferro', 6]], out: ['armadura_placas', 1], xp: 160 },
  r_espada_obsidiana: { prof: 'ferraria', lvl: 22, in: [['obsidiana', 6], ['lingote_prata', 3], ['carapaca_magma', 3]], out: ['espada_obsidiana', 1], xp: 240 },
  r_anel_obsidiana: { prof: 'ferraria', lvl: 24, in: [['obsidiana', 3], ['rubi_igneo', 1], ['lingote_prata', 1]], out: ['anel_obsidiana', 1], xp: 260 },
  // Alquimia
  r_pocao_vida: { prof: 'alquimia', lvl: 1, in: [['erva_lunar', 2]], out: ['pocao_vida', 1], xp: 10 },
  r_pocao_energia: { prof: 'alquimia', lvl: 2, in: [['erva_lunar', 1], ['gel_slime', 2]], out: ['pocao_energia', 1], xp: 12 },
  r_pocao_vida_g: { prof: 'alquimia', lvl: 6, in: [['erva_lunar', 3], ['cristal', 1]], out: ['pocao_vida_g', 1], xp: 28 },
  r_pocao_energia_g: { prof: 'alquimia', lvl: 12, in: [['musgo_brumal', 2], ['essencia_espectral', 1]], out: ['pocao_energia_g', 1], xp: 45 },
  r_pocao_vida_s: { prof: 'alquimia', lvl: 18, in: [['musgo_brumal', 2], ['flor_brasa', 1]], out: ['pocao_vida_s', 1], xp: 70 },
  r_elixir_forca: { prof: 'alquimia', lvl: 22, in: [['flor_brasa', 2], ['cinza_viva', 2]], out: ['elixir_forca', 1], xp: 90 },
  // Carpintaria
  r_tabua: { prof: 'carpintaria', lvl: 1, in: [['madeira', 2]], out: ['tabua', 1], xp: 10 },
  r_cajado_carvalho: { prof: 'carpintaria', lvl: 4, in: [['tabua', 3], ['erva_lunar', 2]], out: ['cajado_carvalho', 1], xp: 35 },
  r_tabua_antiga: { prof: 'carpintaria', lvl: 10, in: [['madeira_antiga', 2]], out: ['tabua_antiga', 1], xp: 28 },
  r_cajado_raizes: { prof: 'carpintaria', lvl: 12, in: [['tabua_antiga', 3], ['musgo_brumal', 3]], out: ['cajado_raizes', 1], xp: 90 },
  r_cajado_geada: { prof: 'carpintaria', lvl: 15, in: [['tabua_antiga', 3], ['essencia_espectral', 3], ['cristal', 2]], out: ['cajado_geada', 1], xp: 120 },
  r_cajado_brasas: { prof: 'carpintaria', lvl: 21, in: [['madeira_cinzas', 4], ['flor_brasa', 2], ['cinza_viva', 3]], out: ['cajado_brasas', 1], xp: 200 },
  r_reliquia_espectral: { prof: 'carpintaria', lvl: 20, in: [['tabua_antiga', 2], ['fragmento_runico', 1], ['essencia_espectral', 5]], out: ['reliquia_espectral', 1], xp: 220 },
  // Culinária
  r_peixe_assado: { prof: 'culinaria', lvl: 1, in: [['peixe_comum', 1]], out: ['peixe_assado', 1], xp: 10 },
  r_cha_ervas: { prof: 'culinaria', lvl: 3, in: [['erva_lunar', 2]], out: ['cha_ervas', 1], xp: 14 },
  r_ensopado: { prof: 'culinaria', lvl: 8, in: [['cogumelo_pantano', 2], ['peixe_comum', 1]], out: ['ensopado_cogumelos', 1], xp: 26 },
  r_enguia: { prof: 'culinaria', lvl: 12, in: [['enguia_brumas', 1], ['musgo_brumal', 1]], out: ['enguia_grelhada', 1], xp: 40 },
  r_banquete: { prof: 'culinaria', lvl: 20, in: [['peixe_brasa', 2], ['flor_brasa', 1], ['cogumelo_pantano', 2]], out: ['banquete_vulcao', 1], xp: 80 },
};
