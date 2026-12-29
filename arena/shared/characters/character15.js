// Brinca com o próprio corpo e com a defesa dos outros: marca com o toque e solta as criaturas atrás.
export default {
  id: 'character15', model: 'character15', role: 'duelist', tag: 'Corpo que muda de forma',
  health: 700, speed: 6.9, jump: 9,
  colors: { main: '#a9c4e8', alt: '#ff8fb0', deep: '#3b4a6b' },
  difficulty: 3,
  ai: { range: [0, 3.4] },
  primary: { id: 'c15_primary', name: 'Mãos Moldadas', desc: 'Os braços viram lâminas e martelos. Alcança mais longe do que parece.', icon: 'mold', behavior: 'melee', interval: 0.42, combo: [45, 45, 64], range: 4.3, angle: 48, hitDelay: 0.12, lunge: 2.8, knock: 5, fx: 'mold' },
  abilities: [
    { id: 'c15_fluid', name: 'Corpo Fluido', desc: 'O corpo amolece: corre muito mais rápido, leva menos dano e recupera um pouco de vida.', icon: 'fluid', behavior: 'surge', cooldown: 9, duration: 1, speed: 2, guard: 0.55, mend: 45, ai: 'mobility' },
    { id: 'c15_brood', name: 'Criaturas Moldadas', desc: 'Solta três criaturas pequenas que correm atrás dos inimigos e estouram ao encostar.', icon: 'brood', behavior: 'runners', cooldown: 12, cast: 0.3, count: 3, duration: 7, speed: 8.6, health: 40, damage: 32, radius: 2.3, sight: 24, ai: { range: [2, 20] } },
    { id: 'c15_touch', name: 'Toque na Alma', desc: 'Um toque que desfaz a defesa: o alvo leva mais dano por alguns segundos e as habilidades dele demoram mais.', icon: 'soul', behavior: 'afflict', cooldown: 9, cast: 0.18, range: 3.6, angle: 52, damage: 58, lunge: 5, frail: { t: 4, mult: 1.2 }, delay: 2, ai: { range: [0, 3.4] } },
    { id: 'c15_ultimate', name: 'Forma Verdadeira', desc: 'Assume outra forma: leva menos dano, alcança mais longe, bate mais forte e devolve parte do que recebe.', icon: 'trueform', behavior: 'awaken', ultimate: true, cast: 0.7, duration: 9, shield: 150, scale: 1.14, gains: { speed: 1.15, haste: 1.15, power: 1.2, guard: 0.28, thorns: 0.3, reach: 1.2, lifesteal: 0.15 }, ai: { range: [0, 8] } },
  ],
};
