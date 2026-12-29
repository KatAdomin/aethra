// Corpo de madeira e metal: segura a frente com lâmina e canhões e, no fim, vira uma armadura inteira.
export default {
  id: 'character30', model: 'character30', role: 'vanguard', tag: 'Marionete e canhões',
  health: 900, speed: 6.4, jump: 8.6,
  colors: { main: '#ffb35c', alt: '#7fe3ff', deep: '#4a3626' },
  difficulty: 2, resist: 0.08,
  ai: { range: [4, 13] },
  primary: { id: 'c30_primary', name: 'Rajada do Pulso', desc: 'Três tiros seguidos do canhão que fica na palma da mão.', icon: 'palmgun', behavior: 'projectile', interval: 0.66, damage: 13.5, speed: 62, radius: 0.26, life: 0.55, hand: 1, burst: { count: 3, every: 0.07 }, fx: 'palmgun' },
  abilities: [
    { id: 'c30_boosters', name: 'Propulsores', desc: 'Decola para onde estiver andando e cai com força.', icon: 'boosters', behavior: 'vault', cooldown: 9, distance: 9, duration: 0.42, lift: 8.5, land: { damage: 46, radius: 3.6, knock: 6, lift: 4 }, ai: 'mobility' },
    { id: 'c30_armblade', name: 'Braço Lâmina', desc: 'A lâmina do braço gira em volta: fere, atrasa quem ataca de longe e rebate projéteis.', icon: 'armblade', behavior: 'whirl', cooldown: 9, cast: 0.15, radius: 3.8, ticks: 5, every: 0.16, damage: 24, knock: 7, lift: 3, ai: { range: [0, 4] } },
    { id: 'c30_rocketfist', name: 'Punho Foguete', desc: 'O punho se solta, atravessa quem estiver na frente e volta para o braço.', icon: 'rocketfist', behavior: 'boomerang', cooldown: 8, cast: 0.2, range: 17, speed: 34, radius: 0.9, damage: 46, ai: { range: [2, 16] } },
    { id: 'c30_ultimate', name: 'Armadura Absoluta', desc: 'Entra em uma armadura gigante: mais resistência, mais dano, e os canhões dos ombros atiram sozinhos.', icon: 'mech', behavior: 'mech', ultimate: true, cast: 0.8, duration: 9, shield: 280, scale: 1.75, every: 0.55, sight: 26, gains: { power: 1.2, speed: 0.98, haste: 1.1, guard: 0.2 }, wave: { damage: 30, speed: 38, radius: 0.35, life: 0.9, splash: { radius: 2.4, damage: 18 } }, ai: { range: [0, 16] } },
  ],
};
