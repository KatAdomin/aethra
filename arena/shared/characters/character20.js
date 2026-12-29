// Vence quem já está ferido: quanto menos vida o outro tem, mais fundo o corte vai.
export default {
  id: 'character20', model: 'character20', role: 'duelist', tag: 'Cortes e fogo',
  health: 740, speed: 7, jump: 9.2,
  colors: { main: '#ffd0c2', alt: '#ff2a2a', deep: '#3a0a10' },
  difficulty: 3,
  ai: { range: [0, 3.6] },
  primary: { id: 'c20_primary', name: 'Cortes Invisíveis', desc: 'Sequência rápida; o terceiro solta um corte que atravessa inimigos.', icon: 'slashes', behavior: 'melee', interval: 0.37, combo: [40, 40, 52], range: 3.8, angle: 58, hitDelay: 0.1, lunge: 3, knock: 3, fx: 'slashes', wave: { damage: 30, speed: 44, radius: 0.5, life: 0.42, pierce: true, knock: 2 } },
  abilities: [
    { id: 'c20_step', name: 'Passo do Rei', desc: 'Atravessa os inimigos cortando. Derrubar alguém recarrega na hora.', icon: 'kingstep', behavior: 'dash', cooldown: 9, distance: 9, duration: 0.24, damage: 36, knock: 2, lift: 0, radius: 1.5, reset: true, ai: 'mobility' },
    { id: 'c20_cleave', name: 'Partir ao Meio', desc: 'Um corte reto à distância. Fere mais quem já perdeu vida.', icon: 'cleave', behavior: 'beam', cooldown: 9, cast: 0.34, range: 26, radius: 0.45, damage: 58, missing: 75, knock: 3, ai: { range: [2, 22] } },
    { id: 'c20_arrow', name: 'Flecha em Chamas', desc: 'Arma uma flecha de fogo que explode onde acertar.', icon: 'firearrow', behavior: 'projectile', cooldown: 11, cast: 0.5, damage: 78, speed: 50, radius: 0.36, life: 1.1, hand: 0, knock: 5, splash: { radius: 3.4, damage: 46, knock: 6 }, ai: { range: [5, 26] } },
    { id: 'c20_ultimate', name: 'Altar Cortante', desc: 'O chão vira um altar e tudo em volta é cortado sem parar. Quem estiver quase caindo cai na hora.', icon: 'shrine', behavior: 'field', ultimate: true, cast: 0.9, here: true, radius: 9.5, duration: 5, every: 0.3, damage: 20, slow: 0.2, execute: 0.16, tall: 5, ai: { range: [0, 9] } },
  ],
};
