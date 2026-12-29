// Luta no próprio ritmo: a corda gira, e quem entra na roda perde o passo.
export default {
  id: 'character36', model: 'character36', role: 'vanguard', tag: 'Corda e ritmo',
  health: 950, speed: 6.9, jump: 9.2,
  colors: { main: '#c59bff', alt: '#ffd27a', deep: '#3a2a4f' },
  difficulty: 2, resist: 0.06,
  ai: { range: [1.5, 4.4] },
  primary: { id: 'c36_primary', name: 'Corda Longa', desc: 'Chicotadas de corda que chegam longe.', icon: 'rope', behavior: 'melee', interval: 0.48, combo: [39, 39, 52], range: 5.2, angle: 36, hitDelay: 0.15, lunge: 1.8, knock: 6, fx: 'rope' },
  abilities: [
    { id: 'c36_steps', name: 'Passo de Dança', desc: 'Dois passos seguidos, cada um para onde você estiver andando.', icon: 'dancestep', behavior: 'chain', cooldown: 9, hops: 2, window: 1.6, distance: 6.5, duration: 0.24, damage: 22, knock: 3, lift: 0, radius: 1.5, ai: 'mobility' },
    { id: 'c36_lasso', name: 'Laço', desc: 'Lança a corda e traz de volta quem ela pegar.', icon: 'lasso', behavior: 'hook', cooldown: 10, cast: 0.2, range: 16, speed: 42, radius: 0.55, damage: 40, stun: 0.5, drag: 28, ai: { range: [4, 15] } },
    { id: 'c36_break', name: 'Quebra de Ritmo', desc: 'Gira a corda em volta: rebate projéteis e silencia quem estiver perto.', icon: 'offbeat', behavior: 'whirl', cooldown: 11, cast: 0.15, radius: 4.6, ticks: 4, every: 0.18, damage: 20, mute: 1, knock: 6, lift: 2, ai: { range: [0, 4.8] } },
    { id: 'c36_ultimate', name: 'Roda Sem Fim', desc: 'A corda vira uma roda que anda com você: fere, silencia, puxa e rebate projéteis enquanto durar.', icon: 'endlesswheel', behavior: 'maelstrom', ultimate: true, cast: 0.5, duration: 5, radius: 5.8, every: 0.3, damage: 23, mute: 0.5, pull: 2.5, speed: 1.2, shield: 220, ai: { range: [0, 6] } },
  ],
};
