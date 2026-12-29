// Transforma o chão em perigo: quem fica parado queima.
export default {
  id: 'character16', model: 'character16', role: 'duelist', tag: 'Fogo e vulcões',
  health: 560, speed: 6.4, jump: 8.8,
  colors: { main: '#ff7a1f', alt: '#ffe08a', deep: '#6b1f10' },
  difficulty: 2,
  ai: { range: [8, 18] },
  primary: { id: 'c16_primary', name: 'Brasa Explosiva', desc: 'Bolas de fogo que estouram no impacto.', icon: 'ember', behavior: 'projectile', interval: 0.43, damage: 32, speed: 42, radius: 0.3, life: 1, hand: 1, splash: { radius: 2.3, damage: 18 }, fx: 'ember' },
  abilities: [
    { id: 'c16_jump', name: 'Salto Vulcânico', desc: 'Uma explosão nos pés joga você para longe. A queda solta uma onda de calor.', icon: 'eruption', behavior: 'vault', cooldown: 9, distance: 9, duration: 0.5, lift: 9, land: { damage: 42, radius: 3.6, knock: 6, lift: 5 }, ai: 'escape' },
    { id: 'c16_vent', name: 'Boca de Vulcão', desc: 'Abre um pequeno vulcão no chão, que cospe fogo sozinho em quem aparecer. Pode ser destruído.', icon: 'volcano', behavior: 'turret', cooldown: 14, cast: 0.25, range: 16, health: 170, duration: 9, every: 0.85, sight: 18, wave: { damage: 18, speed: 27, radius: 0.3, life: 1.1, splash: { radius: 1.8, damage: 9 } }, ai: { range: [2, 18] } },
    { id: 'c16_breath', name: 'Sopro de Lava', desc: 'Uma rajada de fogo curta e larga, que segue a mira.', icon: 'lavabreath', behavior: 'torrent', cooldown: 9, cast: 0.16, ticks: 6, every: 0.15, range: 8.8, angle: 27, damage: 17, ai: { range: [0, 8] } },
    { id: 'c16_ultimate', name: 'Meteoro', desc: 'Uma rocha em chamas cai no ponto mirado. Quem estiver no centro leva o pior, e o chão continua queimando.', icon: 'meteor', behavior: 'meteor', ultimate: true, cast: 0.8, range: 30, delay: 1.25, radius: 7.5, damage: 310, burn: { duration: 4.5, radius: 6, every: 0.5, damage: 16, slow: 0.15 }, ai: { range: [5, 26] } },
  ],
};
