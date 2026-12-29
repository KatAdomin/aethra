// Duelista de longe: cada acerto deixa o alvo sangrando, e tudo rende mais em quem já sangra.
export default {
  id: 'character11', model: 'character11', role: 'duelist', tag: 'Precisão e sangramento',
  health: 530, speed: 6.6, jump: 8.8,
  colors: { main: '#ff3350', alt: '#ff9aa6', deep: '#6b3f78' },
  difficulty: 3,
  ai: { range: [9, 19] },
  maxMarks: 4, markTime: 4, bleed: { every: 0.5, damage: 2 },
  primary: { id: 'c11_primary', name: 'Dardos Rubros', desc: 'Dardos rápidos que fazem o alvo sangrar por alguns segundos. O sangramento acumula até quatro vezes.', icon: 'darts', behavior: 'projectile', interval: 0.37, damage: 18, speed: 62, radius: 0.22, life: 1.05, hand: 2, mark: 1, fx: 'dart' },
  abilities: [
    { id: 'c11_wake', name: 'Rastro Rubro', desc: 'Desliza na direção do movimento e deixa um rastro que atrasa e faz sangrar quem pisar nele.', icon: 'wake', behavior: 'glide', cooldown: 9, distance: 9.5, duration: 0.36, wake: { drops: 4, radius: 1.7, duration: 4, every: 0.5, damage: 9, slow: 0.35 }, ai: 'escape' },
    { id: 'c11_lance', name: 'Lança Perfurante', desc: 'Concentra e dispara um feixe fino que atravessa todos no caminho. Fere mais quem já está sangrando.', icon: 'lance', behavior: 'beam', cooldown: 9, cast: 0.5, range: 46, radius: 0.3, damage: 80, perMark: 10, knock: 4, ai: { range: [5, 34] } },
    { id: 'c11_orb', name: 'Orbe Instável', desc: 'Lança uma esfera que para no ar e estoura em estilhaços. Atravessada pela Lança Perfurante, ela estoura na hora e muito maior.', icon: 'burst', behavior: 'mine', cooldown: 11, cast: 0.2, speed: 24, range: 17, delay: 1.1, radius: 4.6, damage: 58, mark: 2, knock: 5, lift: 4, big: { radius: 6.6, damage: 98 }, ai: { range: [4, 16] } },
    { id: 'c11_ultimate', name: 'Fluxo Acelerado', desc: 'Por alguns segundos: mais velocidade, três dardos por ataque e todo sangramento que você causa vira vida.', icon: 'flow', behavior: 'overflow', ultimate: true, cast: 0.6, duration: 8, speed: 1.25, haste: 1.3, power: 1, fan: { count: 3, spread: 3.2, mult: 0.6 }, drain: 1.2, bleed: 2, heal: 90, ai: { range: [4, 20] } },
  ],
};
