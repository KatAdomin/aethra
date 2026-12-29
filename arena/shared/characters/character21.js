// Começa leve e termina impossível de acompanhar.
export default {
  id: 'character21', model: 'character21', role: 'duelist', tag: 'Velocidade e ritmo',
  health: 660, speed: 7.4, jump: 9.2,
  colors: { main: '#3fd6c0', alt: '#fff2b0', deep: '#1f3a5a' },
  difficulty: 3,
  ai: { range: [0, 2.4] },
  primary: { id: 'c21_primary', name: 'Toques Rápidos', desc: 'Quatro golpes curtos e muito velozes.', icon: 'taps', behavior: 'melee', interval: 0.3, combo: [32, 32, 32, 54], range: 3.4, angle: 56, hitDelay: 0.08, lunge: 3, knock: 5, fx: 'taps' },
  abilities: [
    { id: 'c21_frames', name: 'Quadro a Quadro', desc: 'Três arrancadas curtas, uma atrás da outra, cada uma para o lado que você quiser.', icon: 'frames', behavior: 'chain', cooldown: 9, distance: 5.6, duration: 0.15, hops: 3, window: 1.6, ai: 'mobility' },
    { id: 'c21_freeze', name: 'Imagem Parada', desc: 'Encosta no inimigo e ele congela no lugar, como uma foto.', icon: 'still', behavior: 'afflict', cooldown: 10, cast: 0.12, range: 3.7, angle: 46, damage: 32, lunge: 6, stun: 0.85, ai: { range: [0, 3.4] } },
    { id: 'c21_tempo', name: 'Subir o Ritmo', desc: 'Por alguns segundos, cada golpe que acerta deixa você mais rápido e atacando mais rápido.', icon: 'tempo', behavior: 'awaken', cooldown: 13, cast: 0.1, duration: 6, gains: { speed: 1.05, haste: 1.05, ramp: { speed: 0.035, haste: 0.045, max: 8 } }, ai: { range: [0, 6] } },
    { id: 'c21_ultimate', name: 'Vinte e Quatro Quadros', desc: 'Some e reaparece de inimigo em inimigo, golpeando cada um, até o golpe final.', icon: 'framerush', behavior: 'flurry', ultimate: true, cast: 0.45, range: 13, hits: 11, every: 0.15, damage: 30, last: 100, hold: 0.22, shield: 140, ai: { range: [0, 11] } },
  ],
};
