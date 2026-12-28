// Linha de frente corpo a corpo: aguenta dano e segura o objetivo.
export default {
  id: 'character02', displayName: null, model: 'character02', role: 'vanguard', tag: 'Linha de frente',
  health: 425, speed: 7.1, jump: 9.4,
  colors: { main: '#ff5a4d', alt: '#ffb24a', deep: '#4fb7ff' },
  difficulty: 1, resist: 0.15,
  ai: { range: [0, 2.4] },
  primary: { id: 'c2_primary', name: 'Sequência de Socos', desc: 'Três golpes; o terceiro é mais forte e empurra.', icon: 'fist', behavior: 'melee', interval: 0.4, combo: [40, 40, 66], range: 3.6, angle: 62, hitDelay: 0.12, lunge: 3.2, knock: 6, fx: 'punch' },
  abilities: [
    { id: 'c2_dash', name: 'Investida', desc: 'Avança e atinge quem estiver no caminho.', icon: 'dash', behavior: 'dash', cooldown: 7, distance: 10, duration: 0.32, damage: 50, knock: 7, lift: 5, radius: 1.5, ai: 'mobility' },
    { id: 'c2_slam', name: 'Impacto Sísmico', desc: 'Golpeia o chão: dano em volta e escudo para você.', icon: 'slam', behavior: 'slam', cooldown: 11, cast: 0.35, radius: 6, damage: 55, lift: 7, shield: 75, ai: { range: [0, 5] } },
    { id: 'c2_echo', name: 'Punho Duplo', desc: 'Um soco pesado e, logo depois, um segundo impacto que atordoa.', icon: 'echo', behavior: 'echoStrike', cooldown: 8, cast: 0.2, range: 4.6, angle: 40, damage: 42, delay: 0.42, echoDamage: 72, stun: 0.55, ai: { range: [0, 4] } },
    { id: 'c2_ultimate', name: 'Força Total', desc: 'Por alguns segundos: mais velocidade, golpes rápidos e cura ao acertar.', icon: 'rage', behavior: 'empower', ultimate: true, cast: 0.6, duration: 8, speed: 1.28, haste: 1.65, power: 1.25, lifesteal: 0.45, heal: 150, ai: { range: [0, 9] } },
  ],
};
