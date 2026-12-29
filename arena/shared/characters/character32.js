// Mãos pesadas e bonecos fiéis: enquanto eles seguram o inimigo, os socos chegam.
export default {
  id: 'character32', model: 'character32', role: 'vanguard', tag: 'Bonecos e punhos',
  health: 970, speed: 6.5, jump: 8.6,
  colors: { main: '#ff9d5c', alt: '#9fe0a0', deep: '#4b3420' },
  difficulty: 1, resist: 0.08,
  ai: { range: [0, 2.6] },
  primary: { id: 'c32_primary', name: 'Punho Calejado', desc: 'Socos pesados; o terceiro empurra.', icon: 'heavyfist', behavior: 'melee', interval: 0.5, combo: [50, 50, 74], range: 3.7, angle: 60, hitDelay: 0.14, lunge: 3, knock: 8, fx: 'heavyfist' },
  abilities: [
    { id: 'c32_charge', name: 'Passo Firme', desc: 'Avança com o ombro e leva junto o primeiro que encontrar.', icon: 'firmstep', behavior: 'dash', cooldown: 9, distance: 9, duration: 0.34, damage: 36, knock: 4, lift: 2, radius: 1.6, carry: { damage: 30, stun: 0.6 }, ai: 'mobility' },
    { id: 'c32_plush', name: 'Boneco Lutador', desc: 'Um boneco de pelúcia entra na briga: persegue o inimigo mais próximo e bate até cair.', icon: 'plush', behavior: 'summon', cooldown: 13, cast: 0.25, duration: 11, health: 240, speed: 7.4, sight: 20, range: 1.9, every: 0.55, damage: 28, ai: { range: [0, 14] } },
    { id: 'c32_guard', name: 'Boneco Guardião', desc: 'Um boneco grande senta no ponto mirado e protege: renova o escudo dos aliados em volta e atrasa inimigos.', icon: 'guarddoll', behavior: 'totem', cooldown: 15, cast: 0.3, range: 10, radius: 5.5, duration: 7, health: 300, every: 0.8, damage: 10, heal: 10, ward: 60, slow: 0.25, ai: { range: [0, 10] } },
    { id: 'c32_ultimate', name: 'Exército de Pelúcia', desc: 'Quatro bonecos de uma vez, cada um com vontade própria. Você ganha um escudo para ir junto.', icon: 'plushes', behavior: 'legion', ultimate: true, cast: 0.6, count: 4, duration: 10, shield: 260, health: 150, speed: 8, sight: 28, range: 1.9, every: 0.6, damage: 26, ai: { range: [0, 14] } },
  ],
};
