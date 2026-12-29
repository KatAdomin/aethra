// Apoio barulhento: segura uma área com o amplificador e abre espaço no volume.
export default {
  id: 'character14', model: 'character14', role: 'strategist', tag: 'Cordas e distorção',
  health: 630, speed: 6.2, jump: 8.4,
  colors: { main: '#f0b8ff', alt: '#ffe27a', deep: '#4a2a6b' },
  difficulty: 2,
  ai: { range: [7, 15] },
  primary: { id: 'c14_primary', name: 'Acorde Cortante', desc: 'Cordas de energia que estouram onde acertam e pegam quem estiver do lado.', icon: 'chord', behavior: 'projectile', interval: 0.44, damage: 29, speed: 44, radius: 0.34, life: 0.75, hand: 0, splash: { radius: 2.2, damage: 12 }, fx: 'chord' },
  abilities: [
    { id: 'c14_entrance', name: 'Entrada de Palco', desc: 'Avança em linha reta e silencia quem encostar.', icon: 'stage', behavior: 'dash', cooldown: 9, distance: 8.5, duration: 0.28, damage: 34, knock: 5, lift: 3, radius: 1.5, mute: 1, ai: 'mobility' },
    { id: 'c14_amp', name: 'Amplificador', desc: 'Coloca uma caixa de som no chão. Ela pulsa: cura aliados, fere e atrasa inimigos. Pode ser destruída.', icon: 'amp', behavior: 'totem', cooldown: 14, cast: 0.25, range: 14, radius: 6.5, duration: 9, health: 200, every: 0.8, damage: 13, heal: 22, slow: 0.25, ai: { range: [0, 14] } },
    { id: 'c14_power', name: 'Volume no Máximo', desc: 'Um acorde só, alto demais: empurra e atordoa quem estiver na frente.', icon: 'volume', behavior: 'coneBlast', cooldown: 10, cast: 0.28, range: 9.5, angle: 34, damage: 52, knock: 9, lift: 3, stun: 0.5, ai: { range: [0, 8] } },
    { id: 'c14_ultimate', name: 'Solo Final', desc: 'Um solo que não para: ondas seguidas à frente ferem, empurram e enfraquecem. Dá para mirar e andar enquanto toca.', icon: 'solo', behavior: 'torrent', ultimate: true, cast: 0.7, ticks: 11, every: 0.27, range: 16, angle: 30, damage: 32, knock: 3.5, weak: { t: 1.5, mult: 0.75 }, ai: { range: [0, 14] } },
  ],
};
