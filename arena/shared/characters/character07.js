// Voz de comando: cada palavra vira uma ordem, para o inimigo ou para a própria equipe.
export default {
  id: 'character07', model: 'character07', role: 'strategist', tag: 'Voz de comando',
  health: 500, speed: 6.4, jump: 8.8,
  colors: { main: '#ffd34a', alt: '#ff8ad0', deep: '#6d3fd1' },
  difficulty: 2,
  ai: { range: [8, 17] },
  primary: { id: 'c7_primary', name: 'Onda Sonora', desc: 'Solta ondas de som que se abrem com a distância: fáceis de acertar.', icon: 'sound', behavior: 'projectile', interval: 0.44, damage: 29, speed: 34, radius: 0.28, grow: 0.9, life: 0.72, hand: 0, fx: 'sound' },
  abilities: [
    { id: 'c7_hush', name: 'Passo Mudo', desc: 'Fica quase invisível e mais rápido. Atacar desfaz o efeito.', icon: 'hush', behavior: 'surge', cooldown: 12, duration: 2.6, speed: 1.4, cloak: true, ai: 'escape' },
    { id: 'c7_halt', name: 'Ordem: Parem', desc: 'Todos à frente ficam presos no lugar e sem poder usar habilidades.', icon: 'halt', behavior: 'command', cooldown: 12, cast: 0.34, range: 14, angle: 25, damage: 38, root: 1.3, mute: 2.2, ai: { range: [0, 13] } },
    { id: 'c7_rally', name: 'Ordem: Avante', desc: 'Cura você e os aliados próximos e acelera todos por alguns segundos.', icon: 'rally', behavior: 'rally', cooldown: 12, cast: 0.26, radius: 13, heal: 95, speed: 1.25, duration: 4, ai: { support: 13 } },
    { id: 'c7_ultimate', name: 'Grito Absoluto', desc: 'Uma onda de som se abre em todas as direções, fere, arremessa e atordoa.', icon: 'scream', behavior: 'shockwave', ultimate: true, cast: 0.9, radius: 17, speed: 32, damage: 210, knock: 13, lift: 6, stun: 1, ai: { range: [0, 13] } },
  ],
};
