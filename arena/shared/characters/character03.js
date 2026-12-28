// Invocador: controla áreas com sombras e um companheiro que caça sozinho.
export default {
  id: 'character03', displayName: null, model: 'character03', role: 'strategist', tag: 'Invocação e controle',
  health: 250, speed: 6.4, jump: 8.8,
  colors: { main: '#6b78ff', alt: '#37d6c4', deep: '#1a1838' },
  difficulty: 2,
  ai: { range: [8, 18] },
  primary: { id: 'c3_primary', name: 'Lâminas de Sombra', desc: 'Lança lâminas escuras em sequência.', icon: 'blades', behavior: 'projectile', interval: 0.3, damage: 20, speed: 58, radius: 0.24, life: 1.05, hand: 2, fx: 'blade' },
  abilities: [
    { id: 'c3_sink', name: 'Mergulho nas Sombras', desc: 'Desliza dentro da própria sombra: rápido e intocável, mas sem atacar.', icon: 'sink', behavior: 'surge', cooldown: 10, duration: 1.3, speed: 1.85, invulnerable: true, ai: 'escape' },
    { id: 'c3_hound', name: 'Caçador Sombrio', desc: 'Invoca uma fera que persegue o inimigo mais próximo.', icon: 'hound', behavior: 'summon', cooldown: 14, cast: 0.35, health: 130, duration: 12, speed: 9, damage: 22, every: 0.65, range: 2, sight: 26, ai: { range: [0, 24] } },
    { id: 'c3_snare', name: 'Laço de Sombras', desc: 'Tentáculos surgem no ponto mirado e prendem quem estiver ali.', icon: 'snare', behavior: 'groundBurst', cooldown: 10, cast: 0.2, range: 22, delay: 0.5, radius: 3.2, damage: 48, root: 1.3, ai: { range: [4, 20] } },
    { id: 'c3_ultimate', name: 'Domínio Sombrio', desc: 'Uma área de sombras fere e atrasa inimigos e cura aliados.', icon: 'domain', behavior: 'zone', ultimate: true, cast: 0.8, radius: 10, duration: 7, damage: 26, heal: 20, slow: 0.45, every: 0.5, ai: { range: [0, 11] } },
  ],
};
