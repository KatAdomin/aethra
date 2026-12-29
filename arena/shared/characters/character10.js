// Controle por estrelas: marca o adversário, decide quem se aproxima e liga os aliados em constelação.
export default {
  id: 'character10', model: 'character10', role: 'strategist', tag: 'Estrelas e magnetismo',
  health: 480, speed: 6.6, jump: 8.8,
  colors: { main: '#d65cff', alt: '#45e6dc', deep: '#3a2f63' },
  difficulty: 3,
  ai: { range: [8, 18] },
  primary: { id: 'c10_primary', name: 'Estrela Marcada', desc: 'Dispara pequenas estrelas. Cada acerto prende uma marca no alvo (até 3).', icon: 'star', behavior: 'projectile', interval: 0.37, damage: 21.5, speed: 46, radius: 0.26, life: 0.85, hand: 2, mark: 1, fx: 'star' },
  maxMarks: 3, markTime: 7,
  abilities: [
    { id: 'c10_repel', name: 'Polo Contrário', desc: 'Salta para trás (ou para onde estiver andando) e empurra quem estiver perto.', icon: 'repel', behavior: 'leap', cooldown: 9, distance: 7.5, duration: 0.42, lift: 6.5, burst: { damage: 25, radius: 4.6, knock: 13, lift: 4 }, ai: 'escape' },
    { id: 'c10_link', name: 'Constelação', desc: 'Liga você a até três aliados. As linhas curam quem está ligado e ferem inimigos que as cruzam.', icon: 'constellation', behavior: 'constellation', cooldown: 13, cast: 0.25, radius: 15, reach: 21, links: 3, duration: 5, every: 0.5, heal: 13, damage: 16, width: 0.75, ai: { support: 15 } },
    { id: 'c10_attract', name: 'Atração', desc: 'Puxa todos os inimigos marcados para o ponto da mira. Quanto mais marcas, mais dano.', icon: 'attract', behavior: 'attract', cooldown: 9, cast: 0.22, range: 32, aim: 24, base: 26, perMark: 22, drag: 24, pull: 0.5, stun: 0.3, ai: 'marks' },
    { id: 'c10_ultimate', name: 'Firmamento', desc: 'Um céu de estrelas gira à sua volta: afasta os inimigos, marca-os e apaga projéteis.', icon: 'firmament', behavior: 'firmament', ultimate: true, cast: 0.7, duration: 6.5, radius: 6.5, push: 9, every: 0.5, damage: 30, shield: 150, ai: { range: [0, 9] } },
  ],
};
