// Apoio de linha de frente: lâmina na mão, um guardião espectral protegendo a equipe.
export default {
  id: 'character05', model: 'character05', role: 'strategist', tag: 'Guardião e apoio',
  health: 700, speed: 6.7, jump: 8.8,
  colors: { main: '#d3adff', alt: '#fff0c2', deep: '#5d3fa8' },
  difficulty: 3,
  ai: { range: [0, 3.2] },
  primary: { id: 'c5_primary', name: 'Corte Espectral', desc: 'Sequência de cortes; o terceiro solta uma lua de energia que atravessa inimigos.', icon: 'katana', behavior: 'melee', interval: 0.42, combo: [42, 42, 54], range: 4, angle: 56, hitDelay: 0.11, lunge: 2.8, knock: 3, fx: 'crescent', wave: { damage: 34, speed: 32, radius: 0.55, life: 0.5, pierce: true, knock: 2 } },
  abilities: [
    { id: 'c5_recall', name: 'Passo de Retorno', desc: 'Avança e deixa um eco no lugar. Use de novo para voltar até ele.', icon: 'recall', behavior: 'recall', cooldown: 10, distance: 8.5, duration: 0.24, window: 3.5, ai: 'mobility' },
    { id: 'c5_ward', name: 'Véu Guardião', desc: 'Envolve você e os aliados próximos: escudo e um pouco de cura.', icon: 'veil', behavior: 'ward', cooldown: 13, cast: 0.3, radius: 10, shield: 110, heal: 50, ai: { support: 10 } },
    { id: 'c5_hook', name: 'Mão do Além', desc: 'A mão do guardião agarra o primeiro inimigo e o traz até você.', icon: 'grasp', behavior: 'hook', cooldown: 11, cast: 0.24, range: 17, speed: 44, radius: 0.55, damage: 55, stun: 0.45, drag: 26, ai: { range: [4, 15] } },
    { id: 'c5_ultimate', name: 'Guardião Desperto', desc: 'O espírito se manifesta por inteiro e luta ao seu lado, atacando quem chegar perto.', icon: 'guardian', behavior: 'guardian', ultimate: true, cast: 0.8, duration: 9, range: 10, radius: 2.6, damage: 62, every: 0.7, shield: 180, ai: { range: [0, 10] } },
  ],
};
