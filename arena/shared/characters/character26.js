// Um soco de cada vez, mas cada um pesa como um carro.
export default {
  id: 'character26', model: 'character26', role: 'vanguard', tag: 'Massa e impacto',
  health: 930, speed: 7, jump: 9,
  colors: { main: '#ffe9a8', alt: '#6a7dff', deep: '#2a2f6b' },
  difficulty: 2, resist: 0.05,
  ai: { range: [0, 2.6] },
  primary: { id: 'c26_primary', name: 'Punho Denso', desc: 'Socos lentos e muito fortes.', icon: 'dense', behavior: 'melee', interval: 0.52, combo: [54, 54, 86], range: 3.7, angle: 60, hitDelay: 0.15, lunge: 3.4, knock: 9, fx: 'dense' },
  abilities: [
    { id: 'c26_rush', name: 'Arrancada Estelar', desc: 'Avança com todo o peso e derruba quem estiver na frente.', icon: 'starrush', behavior: 'dash', cooldown: 8, distance: 10, duration: 0.33, damage: 48, knock: 9, lift: 5, radius: 1.6, ai: 'mobility' },
    { id: 'c26_mass', name: 'Massa Extra', desc: 'Ganha um escudo e guarda peso no punho: o próximo golpe que acertar sai quase dobrado.', icon: 'mass', behavior: 'load', cooldown: 9, cast: 0.15, duration: 5, mult: 1.9, shield: 90, ai: { range: [0, 7] } },
    { id: 'c26_ball', name: 'Companheira Redonda', desc: 'Chuta uma criatura enrolada como bola. Ela quica nas paredes e bate mais forte a cada quique.', icon: 'ball', behavior: 'projectile', cooldown: 9, cast: 0.25, damage: 58, speed: 36, radius: 0.5, life: 1.8, hand: 0, bounce: 4, bounceMult: 1.2, knock: 8, ai: { range: [3, 20] } },
    { id: 'c26_ultimate', name: 'Colapso', desc: 'Fica tão pesada que puxa tudo em volta. Depois, a pressão estoura.', icon: 'collapse', behavior: 'collapse', ultimate: true, cast: 0.6, duration: 1.7, reach: 13, force: 30, every: 0.2, tick: 8, radius: 8.5, damage: 260, knock: 14, lift: 8, shield: 230, ai: { range: [0, 8] } },
  ],
};
