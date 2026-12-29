// Perde pedaços sem se importar: eles explodem, e logo crescem de novo.
export default {
  id: 'character39', model: 'character39', role: 'vanguard', tag: 'Explosões e regeneração',
  health: 910, speed: 6.6, jump: 8.8,
  colors: { main: '#ff8f5c', alt: '#c9f07a', deep: '#5a2f3a' },
  difficulty: 2, resist: 0.05,
  ai: { range: [3, 11] },
  primary: { id: 'c39_primary', name: 'Dentes Explosivos', desc: 'Arremessa dentes que estouram onde batem.', icon: 'teeth', behavior: 'projectile', interval: 0.5, damage: 38, speed: 40, radius: 0.3, life: 0.45, hand: 2, knock: 1.5, splash: { radius: 2.5, damage: 22 }, fx: 'teeth' },
  abilities: [
    { id: 'c39_blastjump', name: 'Pulo Detonado', desc: 'Estoura o chão para saltar e explode de novo ao cair.', icon: 'blastjump', behavior: 'vault', cooldown: 9, distance: 9.5, duration: 0.42, lift: 9, land: { damage: 54, radius: 3.8, knock: 7, lift: 5 }, ai: 'mobility' },
    { id: 'c39_eye', name: 'Olho-bomba', desc: 'Gasta um pouco da própria vida para lançar uma bomba que para no ar e explode com força.', icon: 'eyebomb', behavior: 'mine', cooldown: 8, cast: 0.2, cost: 40, speed: 26, range: 16, delay: 0.7, radius: 4.8, damage: 98, knock: 8, lift: 6, big: { radius: 4.8, damage: 98 }, ai: { range: [2, 15] } },
    { id: 'c39_regrow', name: 'Crescer de Novo', desc: 'O corpo se refaz: recupera muita vida em três segundos, leva menos dano e tira os efeitos ruins.', icon: 'regrow', behavior: 'awaken', cooldown: 14, cast: 0.15, duration: 3, cleanse: true, gains: { regen: 75, guard: 0.2 }, ai: { hurt: true, range: [0, 20] } },
    { id: 'c39_ultimate', name: 'Corpo Inteiro', desc: 'Explode tudo de uma vez. Uma segunda leva de estouros vem em volta, e o corpo se refaz no meio da fumaça.', icon: 'wholebody', behavior: 'rupture', ultimate: true, cast: 0.7, radius: 9, damage: 250, knock: 13, lift: 8, heal: 320, shield: 150, shards: { count: 6, reach: 6, delay: 0.55, radius: 3, damage: 66 }, ai: { range: [0, 7] } },
  ],
};
