// Lá de cima dá para ver tudo: quem está escondido, para onde soprar e quem precisa de um empurrão.
export default {
  id: 'character37', model: 'character37', role: 'strategist', tag: 'Vassoura e vento',
  health: 540, speed: 6.5, jump: 9,
  colors: { main: '#ffd36b', alt: '#8fe6c8', deep: '#5a3a5e' },
  difficulty: 2,
  ai: { range: [9, 19] },
  primary: { id: 'c37_primary', name: 'Lâmina de Vento', desc: 'Um corte de vento que atravessa inimigos e cura os aliados por onde passa.', icon: 'windblade', behavior: 'projectile', interval: 0.48, damage: 30, speed: 44, radius: 0.45, life: 0.62, hand: 0, pierce: true, mend: 24, fx: 'windblade' },
  abilities: [
    { id: 'c37_broom', name: 'Voo de Vassoura', desc: 'Sobe na vassoura e voa rápido, atacando do alto. Pular sobe mais. Voando você leva 1,5× de dano; use de novo para descer.', icon: 'broom', behavior: 'surge', cooldown: 13, duration: 9, speed: 1.4, soar: true, lift: 6, climb: 4.6, ai: 'fly' },
    { id: 'c37_gust', name: 'Rajada', desc: 'Um sopro forte: joga os inimigos longe, derruba projéteis, cura um pouco e apressa os aliados à frente.', icon: 'gust', behavior: 'gust', cooldown: 10, cast: 0.2, range: 11, angle: 36, damage: 30, knock: 14, lift: 5, heal: 45, boost: { t: 3, speed: 1.3 }, ai: { range: [0, 9] } },
    { id: 'c37_scout', name: 'Vista do Alto', desc: 'Mostra os inimigos em volta, mesmo atrás das paredes, e os deixa frágeis por alguns segundos.', icon: 'scout', behavior: 'scout', cooldown: 14, cast: 0.25, radius: 26, damage: 8, frail: { t: 5, mult: 1.15 }, ai: { range: [0, 24] } },
    { id: 'c37_ultimate', name: 'Foice do Vendaval', desc: 'Cinco foices de vento enormes, que atravessam até paredes.', icon: 'scythes', behavior: 'volley', ultimate: true, cast: 0.6, count: 5, spread: 11, damage: 120, speed: 30, radius: 1.5, life: 1.3, pierce: true, ghost: true, ai: { range: [2, 28] } },
  ],
};
