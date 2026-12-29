// Expediente cumprido com precisão: todo golpe tem um ponto certo, e quem acerta o ponto resolve mais rápido.
export default {
  id: 'character35', model: 'character35', role: 'duelist', tag: 'Proporção e disciplina',
  health: 780, speed: 6.8, jump: 8.8,
  colors: { main: '#ffd86b', alt: '#8fd0ff', deep: '#3d4a5e' },
  difficulty: 3,
  ai: { range: [1.7, 3] },
  primary: { id: 'c35_primary', name: 'Sete por Três', desc: 'Golpes de lâmina cega. A sete décimos do alcance fica o ponto fraco: ali, fere bem mais.', icon: 'seventhree', behavior: 'melee', interval: 0.46, combo: [44, 44, 62], range: 4.2, angle: 56, hitDelay: 0.13, lunge: 2.6, knock: 5, ratio: { from: 0.52, to: 0.86, mult: 1.35 }, fx: 'seventhree' },
  abilities: [
    { id: 'c35_punctual', name: 'Pontualidade', desc: 'Chega na hora: um avanço curto e direto.', icon: 'punctual', behavior: 'dash', cooldown: 7, distance: 8.5, duration: 0.26, damage: 34, knock: 3, lift: 0, radius: 1.5, ai: 'mobility' },
    { id: 'c35_collapse', name: 'Desabamento', desc: 'Bate no ponto fraco do chão: pedaços sobem no ponto mirado e jogam quem estiver em cima.', icon: 'rubble', behavior: 'groundBurst', cooldown: 10, cast: 0.25, range: 15, delay: 0.4, radius: 3.6, damage: 66, lift: 8, ai: { range: [1, 13] } },
    { id: 'c35_weakpoint', name: 'Ponto Fraco', desc: 'Marca a proporção no corpo do alvo: por alguns segundos, ele leva mais dano de todos.', icon: 'weakpoint', behavior: 'afflict', cooldown: 11, cast: 0.18, range: 4, angle: 46, damage: 58, lunge: 5, frail: { t: 4, mult: 1.25 }, ai: { range: [0, 3.8] } },
    { id: 'c35_ultimate', name: 'Hora Extra', desc: 'Afrouxa a gravata e libera o que guardou o dia todo: mais rápido, mais forte, e todo golpe acerta o ponto fraco.', icon: 'overtime', behavior: 'awaken', ultimate: true, cast: 0.6, duration: 9, shield: 120, gains: { speed: 1.18, haste: 1.22, power: 1.15, guard: 0.15, ratio: true }, ai: { range: [0, 9] } },
  ],
};
