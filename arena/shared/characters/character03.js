// De perto, com a espada na mão, enquanto as feras fazem o resto. Se o ritual chegar ao fim, a luta muda de dono.
export default {
  id: 'character03', model: 'character03', role: 'strategist', tag: 'Espada e invocações',
  health: 700, speed: 6.6, jump: 8.8,
  colors: { main: '#6b78ff', alt: '#37d6c4', deep: '#1a1838' },
  difficulty: 2,
  ai: { range: [0, 3.2] },
  primary: { id: 'c3_primary', name: 'Kento', desc: 'Cortes de espada bem de perto; o terceiro vem de cima, dói mais e empurra.', icon: 'kento', behavior: 'melee', interval: 0.41, combo: [48, 48, 70], range: 3.9, angle: 56, hitDelay: 0.11, lunge: 3, knock: 4.5, fx: 'kento' },
  abilities: [
    { id: 'c3_sink', name: 'Mergulho nas Sombras', desc: 'Desliza dentro da própria sombra: rápido e intocável, mas sem atacar.', icon: 'sink', behavior: 'surge', cooldown: 10, duration: 1.3, speed: 1.85, invulnerable: true, ai: 'escape' },
    { id: 'c3_hound', name: 'Caçador Sombrio', desc: 'Invoca uma fera que persegue o inimigo mais próximo.', icon: 'hound', behavior: 'summon', cooldown: 14, cast: 0.35, health: 130, duration: 12, speed: 9, damage: 20, every: 0.65, range: 2, sight: 26, ai: { range: [0, 24] } },
    { id: 'c3_bird', name: 'Ave do Trovão', desc: 'Uma ave carregada de eletricidade voa até o inimigo na sua mira. Quem ela atinge fica paralisado.', icon: 'thunderbird', behavior: 'swoop', cooldown: 11, cast: 0.3, range: 32, angle: 24, speed: 25, turn: 5, radius: 1.5, damage: 58, stun: 1.1, knock: 2, ai: { range: [3, 26] } },
    { id: 'c3_ultimate', name: 'Ritual da Roda', desc: 'Um ritual longo e parado. Se você sobreviver até o fim, um colosso com muita vida e muita força luta ao seu lado. Se cair no meio, ele não vem.', icon: 'goldwheel', behavior: 'ritual', ultimate: true, vow: true, cast: 2.8, duration: 15, rise: 0.9, health: 1500, tall: 3.8, girth: 0.8, sight: 60, speed: 6.4, damage: 122, slam: 170, leap: 138, reach: 2.9, slamRadius: 4.2, every: 1.2, wind: 0.42, leapEvery: 5, leapRange: 24, ai: { range: [0, 18], safe: 0.5 } },
  ],
};
