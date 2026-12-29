// Escolhe o alvo, põe um preço nele e cobra com o machado.
export default {
  id: 'character19', model: 'character19', role: 'duelist', tag: 'Machado e corvos',
  health: 790, speed: 6.9, jump: 9,
  colors: { main: '#8fb8ff', alt: '#e6e9ff', deep: '#3c2a66' },
  difficulty: 2,
  ai: { range: [0, 3.6] },
  primary: { id: 'c19_primary', name: 'Machado Longo', desc: 'Golpes abertos e pesados.', icon: 'axe', behavior: 'melee', interval: 0.52, combo: [62, 62, 94], range: 4.4, angle: 58, hitDelay: 0.16, lunge: 3, knock: 6, fx: 'axe' },
  abilities: [
    { id: 'c19_flight', name: 'Voo Emprestado', desc: 'Os corvos erguem você pelos ombros e levam embora, voando baixo e rápido. Pular sobe mais. Voando você leva 1,5× de dano; use de novo para descer.', icon: 'flight', behavior: 'surge', cooldown: 8, duration: 3, speed: 1.65, soar: true, lift: 6, climb: 3, ai: 'fly' },
    { id: 'c19_crow', name: 'Corvo Rasante', desc: 'Um corvo mergulha atrás do inimigo na mira e estoura no impacto.', icon: 'crow', behavior: 'projectile', cooldown: 8, cast: 0.24, damage: 66, speed: 30, radius: 0.4, life: 1.4, hand: 1, homing: 4.5, splash: { radius: 2.6, damage: 30 }, ai: { range: [3, 22] } },
    { id: 'c19_bounty', name: 'Cabeça a Prêmio', desc: 'Marca um inimigo de longe: ele leva mais dano de todo mundo. Se cair marcado, você ganha carga de suprema.', icon: 'bounty', behavior: 'seize', cooldown: 12, cast: 0.16, range: 30, angle: 12, damage: 15, frail: { t: 6, mult: 1.22, bounty: 25 }, ai: { range: [0, 24] } },
    { id: 'c19_ultimate', name: 'Nuvem de Corvos', desc: 'Um bando inteiro mergulha, um atrás do outro, nos inimigos à vista.', icon: 'flock', behavior: 'flock', ultimate: true, cast: 0.8, count: 16, every: 0.13, sight: 32, speed: 27, radius: 0.36, life: 2, homing: 5.5, damage: 31, splash: { radius: 1.8, damage: 12 }, ai: { range: [0, 26] } },
  ],
};
