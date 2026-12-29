// Suporte de voz e passos: cada verso que passa por um aliado também cura.
export default {
  id: 'character13', model: 'character13', role: 'strategist', tag: 'Canto e bênçãos',
  health: 500, speed: 6.5, jump: 8.8,
  colors: { main: '#ffc6d6', alt: '#ff4f6a', deep: '#8e2340' },
  difficulty: 2,
  ai: { range: [7, 17] },
  primary: { id: 'c13_primary', name: 'Verso Guiado', desc: 'Notas que buscam o inimigo. Se passarem por um aliado ferido no caminho, curam ele também.', icon: 'verse', behavior: 'projectile', interval: 0.42, damage: 23.5, speed: 32, radius: 0.28, life: 0.9, hand: 2, homing: 3.4, mend: 16, fx: 'verse' },
  abilities: [
    { id: 'c13_step', name: 'Passo Ritual', desc: 'Desliza na direção em que está andando e recupera um pouco de vida.', icon: 'ritual', behavior: 'glide', cooldown: 8, distance: 8.5, duration: 0.3, mend: 50, ai: 'escape' },
    { id: 'c13_bless', name: 'Refrão Dedicado', desc: 'Canta para o aliado na mira: cura, escudo, mais força e tira os efeitos ruins. Sem ninguém na mira, vale para você.', icon: 'chorus', behavior: 'bless', cooldown: 9, cast: 0.25, range: 32, angle: 14, heal: 95, shield: 60, cleanse: true, boost: { t: 4.5, speed: 1.12, power: 1.2 }, ai: { support: 28 } },
    { id: 'c13_bell', name: 'Sino Sagrado', desc: 'Um sino cai no ponto mirado: cura os aliados em volta, fere os inimigos e corta as habilidades deles por um instante.', icon: 'bell', behavior: 'groundBurst', cooldown: 11, cast: 0.25, range: 22, delay: 0.5, radius: 4, damage: 48, heal: 70, mute: 1.2, ai: { range: [3, 20] } },
    { id: 'c13_ultimate', name: 'Dança dos Cem Passos', desc: 'Uma roda ritual acompanha você: aliados dentro dela se curam, batem mais forte, atacam mais rápido e carregam a suprema.', icon: 'dance', behavior: 'aura', ultimate: true, cast: 0.8, duration: 8, radius: 10, every: 0.5, heal: 18, speed: 1.15, power: 1.25, haste: 1.2, ult: 1.8, shield: 120, ai: { range: [0, 16] } },
  ],
};
