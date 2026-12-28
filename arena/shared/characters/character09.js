// Linha de frente que aposta alto: pressiona de perto, ergue uma porta de aço e vira a luta na sorte.
export default {
  id: 'character09', model: 'character09', role: 'vanguard', tag: 'Pressão e sorte',
  health: 950, speed: 7, jump: 9,
  colors: { main: '#ff4f7b', alt: '#ffe08a', deep: '#1f4a45' },
  difficulty: 2,
  ai: { range: [0, 2.5] },
  primary: { id: 'c9_primary', name: 'Punhos de Lixa', desc: 'Três socos de energia áspera. Cada acerto comum aumenta a chance de um golpe de sorte, bem mais forte.', icon: 'knuckle', behavior: 'melee', interval: 0.44, combo: [46, 46, 70], range: 3.5, angle: 60, hitDelay: 0.13, lunge: 3.2, knock: 6, fx: 'rough', luck: { chance: 0.1, step: 0.06, mult: 1.6 } },
  abilities: [
    { id: 'c9_double', name: 'Dobrar a Aposta', desc: 'Investe com o ombro. Use de novo em seguida para investir mais longe e com o dobro do dano.', icon: 'double', behavior: 'double', cooldown: 9, distance: 6, duration: 0.2, window: 1.8, raise: 1.35, raiseDamage: 2, damage: 32, radius: 1.5, knock: 9, lift: 4, ai: 'mobility' },
    { id: 'c9_shutter', name: 'Porta de Aço', desc: 'Ergue uma porta que empurra quem está na frente e barra os projéteis inimigos até quebrar.', icon: 'shutter', behavior: 'shutter', cooldown: 13, cast: 0.18, distance: 2.1, width: 4.4, height: 2.9, health: 380, duration: 6, damage: 45, range: 4, angle: 55, knock: 11, lift: 4, ai: { range: [3, 22], hurt: true } },
    { id: 'c9_spheres', name: 'Esferas da Casa', desc: 'Lança cinco esferas de aço que quicam nas paredes. Cada ricochete aumenta o dano.', icon: 'spheres', behavior: 'volley', cooldown: 8, cast: 0.2, count: 5, spread: 5, damage: 28, speed: 27, radius: 0.24, life: 1.5, bounce: 3, bounceMult: 1.4, knock: 2, ai: { range: [2, 13] } },
    { id: 'c9_ultimate', name: 'Sorte Grande', desc: 'Gira os rolos: regenera vida sem parar e recebe um prêmio sorteado (Força, Ritmo ou Fortuna).', icon: 'reels', behavior: 'fortune', ultimate: true, cast: 0.9, duration: 9, speed: 1.12, haste: 1.15, power: 1.15, regen: 48, shield: 120, luck: 0.12,
      results: [{ name: 'Força', power: 1.45 }, { name: 'Ritmo', speed: 1.3, haste: 1.5 }, { name: 'Fortuna', regen: 80, luck: 0.4 }], ai: { range: [0, 8] } },
  ],
};
