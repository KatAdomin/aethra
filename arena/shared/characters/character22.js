// Cada estilhaço esfria o alvo; no quinto, ele congela.
export default {
  id: 'character22', model: 'character22', role: 'strategist', tag: 'Gelo e cura',
  health: 560, speed: 6.5, jump: 8.8,
  colors: { main: '#a8ecff', alt: '#ffffff', deep: '#2a5a86' },
  difficulty: 3, maxMarks: 5, markTime: 5, freeze: { at: 5, stun: 0.65 },
  ai: { range: [8, 17] },
  primary: { id: 'c22_primary', name: 'Estilhaços de Gelo', desc: 'Cada acerto esfria o alvo. Com cinco, ele congela por um instante.', icon: 'shard', behavior: 'projectile', interval: 0.34, damage: 18, speed: 52, radius: 0.24, life: 0.9, hand: 2, mark: 1, fx: 'shard' },
  abilities: [
    { id: 'c22_skate', name: 'Patinar', desc: 'Desliza e deixa gelo no caminho: inimigos ficam lentos, aliados se curam.', icon: 'skate', behavior: 'glide', cooldown: 9, distance: 9, duration: 0.34, wake: { drops: 4, radius: 1.7, duration: 4, every: 0.5, damage: 6, heal: 7, slow: 0.4, mark: 1 }, ai: 'escape' },
    { id: 'c22_flower', name: 'Flor de Gelo', desc: 'Uma flor se abre no ponto mirado: cura bastante os aliados e fere os inimigos.', icon: 'iceflower', behavior: 'groundBurst', cooldown: 10, cast: 0.22, range: 24, delay: 0.35, radius: 4, damage: 42, heal: 95, mark: 2, ai: { support: 20 } },
    { id: 'c22_breath', name: 'Sopro Congelante', desc: 'Um sopro gelado que segue a mira. Quem ficar nele congela.', icon: 'frost', behavior: 'torrent', cooldown: 12, cast: 0.18, ticks: 6, every: 0.15, range: 9.5, angle: 28, damage: 11, mark: 1, ai: { range: [0, 9] } },
    { id: 'c22_ultimate', name: 'Jardim Congelado', desc: 'O chão congela na área mirada: aliados se curam, inimigos quase não andam. No fim, todo o gelo quebra de uma vez.', icon: 'garden', behavior: 'field', ultimate: true, cast: 0.8, range: 26, radius: 8, duration: 4, every: 0.5, damage: 12, heal: 26, slow: 0.35, finale: { radius: 8.4, damage: 140, knock: 4, lift: 6 }, ai: { range: [2, 24] } },
  ],
};
