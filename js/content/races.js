// races.js — raças escolhidas na criação do personagem (4.2).
// Só dados: usados pelo navegador e pelo servidor. Os efeitos entram em rules.js → computeStats,
// então o servidor calcula vida, dano e velocidade com a raça (o navegador não decide nada).
// attrs: somados aos atributos · mods: multiplicadores/somas aplicados às estatísticas derivadas.
// skins: tons de pele/escamas/pelagem da raça (índice escolhido na criação; 8 por raça).
// body: proporções do corpo (largura, altura, profundidade) e tamanho da cabeça.
export const RACES = {
  humano: {
    name: 'Humano', icon: '🧑', lore: 'Versáteis e teimosos, os humanos se adaptam a qualquer ilha.',
    attrs: { for: 1, agi: 1, vit: 1, int: 1, pre: 1, esp: 1 }, mods: { profXp: 0.15, critMult: -0.15 },
    buffs: ['+1 em todos os atributos', '+15% XP de profissões'], nerfs: ['−15% de dano crítico'],
    skins: ['#f6d3b3', '#f1c27d', '#d9a066', '#a86b3d', '#6b4226', '#ffe0c8', '#8d5a3b', '#4a2e1c'],
    body: [1, 1, 1, 1],
  },
  elfo: {
    name: 'Elfo da Bruma', icon: '🧝', lore: 'Altos e esguios, nascidos nas florestas enevoadas. Rápidos e precisos, mas frágeis.',
    attrs: { agi: 3, int: 2, pre: 2, vit: -2 }, mods: { speed: 0.08, maxHp: -0.05 },
    buffs: ['+3 Agilidade, +2 Inteligência, +2 Precisão', '+8% velocidade de movimento'], nerfs: ['−2 Vitalidade', '−5% de vida máxima'],
    skins: ['#fbe9dc', '#f3d9c4', '#e6c7a8', '#d8e6d0', '#cfd8ea', '#c9a27e', '#9a7a62', '#e9dff5'],
    body: [0.92, 1.1, 0.92, 0.95],
  },
  anao: {
    name: 'Anão das Rochas', icon: '🧔', lore: 'Baixos, largos e duros como pedra. Mineram e coletam como ninguém, mas não correm.',
    attrs: { vit: 4, for: 2, agi: -3 }, mods: { dmgTaken: -0.08, gather: 0.2, speed: -0.1 },
    buffs: ['+4 Vitalidade, +2 Força', '−8% de dano recebido', '+20% de coleta'], nerfs: ['−3 Agilidade', '−10% velocidade de movimento'],
    skins: ['#f2c9a8', '#e5b48c', '#cf9668', '#b07850', '#8a5a3a', '#f7dcc6', '#c98d6e', '#6e4630'],
    body: [1.22, 0.78, 1.15, 1.12],
  },
  orc: {
    name: 'Orc', icon: '👹', lore: 'Guerreiros enormes de pele verde e presas. Batem forte, mas a magia não é com eles.',
    attrs: { for: 5, vit: 2, int: -4, esp: -2 }, mods: { physDmg: 0.1, magicDmg: -0.15 },
    buffs: ['+5 Força, +2 Vitalidade', '+10% de dano físico'], nerfs: ['−4 Inteligência, −2 Espírito', '−15% de dano mágico'],
    skins: ['#7fa35a', '#6b8f3f', '#58772f', '#8aa86e', '#4f6b3a', '#9b9a5a', '#6e7f5f', '#3f5a33'],
    body: [1.2, 1.1, 1.15, 1.02],
  },
  draconico: {
    name: 'Dracônico', icon: '🐲', lore: 'Descendentes dos dragões do vulcão: escamas, chifres e cauda. Fortes e sábios, porém pesados.',
    attrs: { for: 3, int: 3, agi: -2 }, mods: { maxHp: 0.1, energyRegen: -0.2, dodgeCost: 0.15 },
    buffs: ['+3 Força, +3 Inteligência', '+10% de vida máxima'], nerfs: ['−2 Agilidade', '−20% de regeneração de energia', 'Esquiva 15% mais cara'],
    skins: ['#b8402e', '#2e7a8a', '#3a8a46', '#c7922e', '#5a3a8a', '#8a8f9a', '#1f2a3a', '#d9c06a'],
    body: [1.1, 1.12, 1.1, 1.05],
  },
  felideo: {
    name: 'Felídeo', icon: '🐱', lore: 'Povo felino das savanas de Eldoria: orelhas, cauda e reflexos afiados. Pouca resistência.',
    attrs: { agi: 4, pre: 2, vit: -2 }, mods: { crit: 0.05, dodgeCost: -0.15, maxHp: -0.06 },
    buffs: ['+4 Agilidade, +2 Precisão', '+5% de chance de crítico', 'Esquiva 15% mais barata'], nerfs: ['−2 Vitalidade', '−6% de vida máxima'],
    skins: ['#e0a050', '#c97a3a', '#f2e2c4', '#8a8a8a', '#3a3030', '#f5f0e8', '#b5651d', '#d9b38c'],
    body: [0.95, 1, 0.95, 1.05],
  },
  feerico: {
    name: 'Feérico', icon: '🧚', lore: 'Pequenos seres de asas luminosas. Magia e cura poderosas, corpo delicado.',
    attrs: { esp: 4, int: 3, for: -4 }, mods: { heal: 0.2, energyRegen: 0.15, maxHp: -0.15 },
    buffs: ['+4 Espírito, +3 Inteligência', '+20% de cura', '+15% de regeneração de energia'], nerfs: ['−4 Força', '−15% de vida máxima'],
    skins: ['#ffd9ec', '#e6d4ff', '#cdeffd', '#d6ffd9', '#fff1c2', '#ffc9b8', '#b8c7ff', '#f0f0ff'],
    body: [0.78, 0.78, 0.78, 1.25],
  },
  errante: {
    name: 'Errante', icon: '👻', lore: 'Almas perdidas que voltaram a ter corpo. Regeneram sozinhas, mas a cura comum quase não pega.',
    attrs: { esp: 3, vit: 1, for: -1 }, mods: { hpRegen: 0.6, heal: -0.25, speed: -0.04 },
    buffs: ['+3 Espírito, +1 Vitalidade', '+60% de regeneração de vida'], nerfs: ['−1 Força', '−25% de cura', '−4% velocidade de movimento'],
    skins: ['#b9c6d6', '#9fb0c4', '#c9d2dc', '#8f9fb8', '#a8b8b0', '#d6d0e6', '#7f8aa0', '#e2e8ee'],
    body: [0.95, 1.04, 0.95, 1],
  },
};
export const RACE_IDS = Object.keys(RACES);
export const raceOf = (id) => RACES[id] || RACES.humano;
export const validRace = (id) => (typeof id === 'string' && RACES[id] ? id : 'humano');
export const raceSkin = (race, i) => { const s = raceOf(race).skins; return parseInt(s[((Math.floor(i) || 0) % s.length + s.length) % s.length].slice(1), 16); };
