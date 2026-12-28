// Controle à distância: atrai, repele e atravessa a linha inimiga.
export default {
  id: 'character01', displayName: null, model: 'character01', role: 'duelist', tag: 'Controle de espaço',
  health: 225, speed: 6.4, jump: 8.6, fall: 0.75,
  colors: { main: '#6fd3ff', alt: '#ff4d5e', deep: '#8a5bff' },
  difficulty: 3,
  ai: { range: [9, 20] },
  primary: { id: 'c1_primary', name: 'Pulso Concentrado', desc: 'Dispara um pulso azul de energia.', icon: 'orb', behavior: 'projectile', interval: 0.42, damage: 28, speed: 50, radius: 0.28, life: 1.2, hand: 1, fx: 'orb' },
  abilities: [
    { id: 'c1_blink', name: 'Salto Espacial', desc: 'Teleporta na direção do movimento.', icon: 'blink', behavior: 'blink', cooldown: 7, distance: 11, ai: 'mobility' },
    { id: 'c1_pull', name: 'Esfera de Atração', desc: 'Lança uma esfera que puxa os inimigos próximos para o centro.', icon: 'pull', behavior: 'pullField', cooldown: 11, cast: 0.22, speed: 26, range: 20, radius: 6.5, duration: 1.4, force: 26, damage: 11, every: 0.2, ai: { range: [5, 20] } },
    { id: 'c1_push', name: 'Onda de Repulsão', desc: 'Explosão em cone que fere e arremessa para longe.', icon: 'push', behavior: 'coneBlast', cooldown: 9, cast: 0.18, range: 9, angle: 42, damage: 65, knock: 17, lift: 5, ai: { range: [0, 8] } },
    { id: 'c1_ultimate', name: 'Convergência', desc: 'Une as duas forças em uma esfera que atravessa tudo.', icon: 'converge', behavior: 'piercingSphere', ultimate: true, cast: 1.0, speed: 21, radius: 2.7, life: 2, damage: 320, ai: { range: [4, 26] } },
  ],
};
