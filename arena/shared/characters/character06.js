// Especialista em armas: mantém o adversário na ponta da haste e corta o que vier voando.
export default {
  id: 'character06', model: 'character06', role: 'duelist', tag: 'Armas e alcance',
  health: 700, speed: 7, jump: 9.2,
  colors: { main: '#35dca4', alt: '#e8f4ff', deep: '#17614e' },
  difficulty: 2,
  ai: { range: [0, 4.4] },
  primary: { id: 'c6_primary', name: 'Golpes de Haste', desc: 'Golpes longos. Acertar com a ponta da arma causa mais dano.', icon: 'spear', behavior: 'melee', interval: 0.46, combo: [44, 44, 62], range: 5.2, angle: 36, hitDelay: 0.13, lunge: 2.2, knock: 5, fx: 'thrust', tip: { from: 3.3, mult: 1.3 } },
  abilities: [
    { id: 'c6_vault', name: 'Salto com Haste', desc: 'Salta por cima da linha inimiga e golpeia o chão ao cair.', icon: 'vault', behavior: 'vault', cooldown: 8, distance: 9.5, duration: 0.5, lift: 7.5, land: { damage: 48, radius: 3.3, knock: 5, lift: 5 }, ai: 'mobility' },
    { id: 'c6_whirl', name: 'Giro Cortante', desc: 'Gira a arma em volta do corpo: vários golpes e destrói projéteis comuns.', icon: 'whirl', behavior: 'whirl', cooldown: 9, cast: 0.12, ticks: 3, every: 0.22, radius: 4.7, damage: 32, knock: 8, lift: 3, ai: { range: [0, 4.6] } },
    { id: 'c6_disc', name: 'Lâmina de Ida e Volta', desc: 'Arremessa uma lâmina tripla que atravessa inimigos na ida e na volta.', icon: 'disc', behavior: 'boomerang', cooldown: 8, cast: 0.2, range: 15, speed: 25, radius: 0.9, damage: 42, ai: { range: [3, 15] } },
    { id: 'c6_ultimate', name: 'Arsenal Completo', desc: 'Todas as armas caem sobre a área mirada, ferindo e atrasando quem ficar nela.', icon: 'arsenal', behavior: 'barrage', ultimate: true, cast: 0.7, range: 28, radius: 6.5, duration: 3.4, delay: 0.45, every: 0.34, damage: 37, slow: 0.4, ai: { range: [3, 24] } },
  ],
};
