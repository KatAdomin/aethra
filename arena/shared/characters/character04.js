// Atiradora: crava pregos que marcam o alvo e depois detona as marcas.
export default {
  id: 'character04', displayName: null, model: 'character04', role: 'duelist', tag: 'Marcas e explosões',
  health: 225, speed: 6.5, jump: 8.8,
  colors: { main: '#ff9a3d', alt: '#5ee0ff', deep: '#c93b2b' },
  difficulty: 2,
  ai: { range: [10, 22] },
  primary: { id: 'c4_primary', name: 'Pregos', desc: 'Arremessa pregos. Cada acerto deixa uma marca (até 5).', icon: 'nail', behavior: 'projectile', interval: 0.38, damage: 23, speed: 72, radius: 0.2, life: 1.1, hand: 1, mark: 1, embed: 6, fx: 'nail' },
  maxMarks: 5, markTime: 8,
  abilities: [
    { id: 'c4_leap', name: 'Recuo Ágil', desc: 'Salta para trás (ou na direção do movimento).', icon: 'leap', behavior: 'leap', cooldown: 7.5, distance: 9, duration: 0.42, lift: 5.5, ai: 'escape' },
    { id: 'c4_detonate', name: 'Detonar Marcas', desc: 'Explode todos os pregos cravados em inimigos e no cenário.', icon: 'detonate', behavior: 'detonate', cooldown: 7, cast: 0.15, base: 14, perMark: 20, embedDamage: 36, radius: 2.8, range: 45, ai: 'marks' },
    { id: 'c4_volley', name: 'Martelada', desc: 'Golpeia cinco pregos de uma vez, em leque.', icon: 'hammer', behavior: 'volley', cooldown: 9, cast: 0.3, count: 5, spread: 6, damage: 17, speed: 66, radius: 0.24, life: 0.8, knock: 3, mark: 1, fx: 'nail', ai: { range: [0, 14] } },
    { id: 'c4_ultimate', name: 'Ressonância', desc: 'Fere todos os inimigos marcados, mesmo atrás de paredes; quanto mais marcas, mais dano.', icon: 'resonance', behavior: 'resonance', ultimate: true, cast: 0.9, range: 45, base: 80, perMark: 38, stun: 0.8, ai: 'marks' },
  ],
};
