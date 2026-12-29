// Linha de frente que planta o pé: prende, enfraquece e se alimenta de quem fica perto.
export default {
  id: 'character17', model: 'character17', role: 'vanguard', tag: 'Raízes e flores',
  health: 980, speed: 6.6, jump: 8.6,
  colors: { main: '#8fcf8a', alt: '#ff5f8a', deep: '#3d5a3a' },
  difficulty: 2, resist: 0.08,
  ai: { range: [0, 3.4] },
  primary: { id: 'c17_primary', name: 'Galhos Vivos', desc: 'Golpes com galhos; o terceiro faz uma raiz correr para a frente.', icon: 'branch', behavior: 'melee', interval: 0.5, combo: [48, 48, 62], range: 4.1, angle: 60, hitDelay: 0.15, lunge: 2.6, knock: 6, fx: 'branch', wave: { damage: 28, speed: 26, radius: 0.6, life: 0.5, pierce: true, knock: 2 } },
  abilities: [
    { id: 'c17_charge', name: 'Avanço Enraizado', desc: 'Avança com o ombro e prende no chão quem estiver no caminho.', icon: 'rooted', behavior: 'dash', cooldown: 9, distance: 9.5, duration: 0.36, damage: 38, knock: 2, lift: 0, radius: 1.6, root: 0.8, ai: 'mobility' },
    { id: 'c17_roots', name: 'Raízes Ascendentes', desc: 'Raízes sobem do chão no ponto mirado e jogam para o alto quem estiver em cima.', icon: 'roots', behavior: 'groundBurst', cooldown: 10, cast: 0.25, range: 18, delay: 0.45, radius: 3.5, damage: 60, lift: 9.5, ai: { range: [2, 16] } },
    { id: 'c17_field', name: 'Campo Florido', desc: 'Flores crescem em volta. Os inimigos ali batem mais fraco, e o que eles perdem de vida volta para você.', icon: 'bloomfield', behavior: 'field', cooldown: 14, cast: 0.3, here: true, radius: 6.2, duration: 5, every: 0.5, damage: 10, weak: { t: 0.8, mult: 0.75 }, leech: 0.9, shield: 60, ai: { range: [0, 5.5] } },
    { id: 'c17_ultimate', name: 'Luz da Rosa', desc: 'A flor do braço se abre e solta um raio largo, que segue a mira e devolve vida para você.', icon: 'roselight', behavior: 'ray', ultimate: true, cast: 0.9, range: 38, radius: 1.1, ticks: 15, every: 0.15, damage: 26, knock: 2, shield: 200, leech: 0.4, ai: { range: [2, 26] } },
  ],
};
