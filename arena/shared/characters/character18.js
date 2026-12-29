// Corpo grande que luta de média distância: a água dele empurra os outros para onde ele quer.
export default {
  id: 'character18', model: 'character18', role: 'vanguard', tag: 'Maré e cardumes',
  health: 980, speed: 6.4, jump: 8.4,
  colors: { main: '#39b6d8', alt: '#ff7a5a', deep: '#0f4a63' },
  difficulty: 2, resist: 0.05,
  ai: { range: [4, 13] },
  primary: { id: 'c18_primary', name: 'Jato de Maré', desc: 'Bolhas pesadas de água que empurram quem acertam.', icon: 'jet', behavior: 'projectile', interval: 0.46, damage: 33, speed: 36, radius: 0.42, life: 0.55, hand: 2, knock: 4, fx: 'jet' },
  abilities: [
    { id: 'c18_slide', name: 'Correnteza', desc: 'Desliza e deixa uma trilha de água: aliados se curam nela, inimigos ficam lentos.', icon: 'current', behavior: 'glide', cooldown: 10, distance: 9, duration: 0.4, wake: { drops: 4, radius: 1.9, duration: 4.5, every: 0.5, heal: 9, slow: 0.35 }, ai: 'mobility' },
    { id: 'c18_school', name: 'Cardume', desc: 'Cinco peixes de água perseguem os inimigos à vista.', icon: 'school', behavior: 'flock', cooldown: 9, cast: 0.22, count: 5, every: 0.1, sight: 24, speed: 24, radius: 0.34, life: 1.9, homing: 5, damage: 18, ai: { range: [2, 20] } },
    { id: 'c18_whirlpool', name: 'Redemoinho', desc: 'Abre um redemoinho no ponto mirado, que puxa e gira quem estiver em volta.', icon: 'whirlpool', behavior: 'field', cooldown: 13, cast: 0.25, range: 18, radius: 5.4, duration: 3, every: 0.4, damage: 11, slow: 0.2, pull: 80, ai: { range: [2, 16] } },
    { id: 'c18_ultimate', name: 'Maré Alta', desc: 'Uma parede de água corre para a frente e leva todos os inimigos junto. Os aliados que ela molha se curam e ficam mais rápidos.', icon: 'tidewall', behavior: 'tide', ultimate: true, cast: 0.9, length: 34, speed: 13, width: 12, damage: 190, heal: 130, boost: { t: 5, speed: 1.25 }, ai: { range: [0, 18] } },
  ],
};
