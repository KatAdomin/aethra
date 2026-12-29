// Poucos tiros, todos grandes.
export default {
  id: 'character24', model: 'character24', role: 'duelist', tag: 'Canhão de energia',
  health: 640, speed: 6.4, jump: 8.6,
  colors: { main: '#66b8ff', alt: '#fff6c9', deep: '#1c3a7a' },
  difficulty: 1,
  ai: { range: [9, 22] },
  primary: { id: 'c24_primary', name: 'Tiro Cheio', desc: 'Disparos lentos e pesados, que estouram no impacto.', icon: 'fullshot', behavior: 'projectile', interval: 0.64, damage: 44, speed: 54, radius: 0.42, life: 1.1, hand: 1, knock: 3, splash: { radius: 2, damage: 18 }, fx: 'fullshot' },
  abilities: [
    { id: 'c24_boost', name: 'Propulsão', desc: 'Uma explosão nas costas joga você para a frente e afasta quem estava perto.', icon: 'thrust2', behavior: 'dash', cooldown: 8, distance: 10, duration: 0.3, burst: { damage: 30, radius: 4, knock: 11, lift: 4 }, ai: 'mobility' },
    { id: 'c24_curve', name: 'Raios Curvos', desc: 'Quatro raios abrem para os lados e fazem a curva até o alvo.', icon: 'curve', behavior: 'volley', cooldown: 8, cast: 0.2, count: 4, spread: 20, damage: 24, speed: 36, radius: 0.28, life: 1.3, homing: 6, ai: { range: [3, 22] } },
    { id: 'c24_cannon', name: 'Canhão Reto', desc: 'Junta energia e solta um raio que atravessa tudo na linha.', icon: 'cannon', behavior: 'beam', cooldown: 11, cast: 0.6, range: 50, radius: 0.55, damage: 98, knock: 9, ai: { range: [5, 36] } },
    { id: 'c24_ultimate', name: 'Descarga Total', desc: 'Solta tudo de uma vez: um raio enorme e contínuo, que segue a mira.', icon: 'discharge', behavior: 'ray', ultimate: true, cast: 1, range: 60, radius: 1.3, ticks: 17, every: 0.12, damage: 27, knock: 5, shield: 90, ai: { range: [3, 40] } },
  ],
};
