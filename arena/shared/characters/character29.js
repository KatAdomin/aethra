// Apoio de campo: as criaturas do mar fazem o trabalho, e quem fica perto delas sai curado ou envenenado.
export default {
  id: 'character29', model: 'character29', role: 'strategist', tag: 'Medusas e veneno',
  health: 540, speed: 6.3, jump: 8.8,
  colors: { main: '#8fb8ff', alt: '#ffb3e6', deep: '#2c3a7a' },
  difficulty: 2,
  ai: { range: [8, 17] },
  primary: { id: 'c29_primary', name: 'Ferrão', desc: 'Um ferrão de luz que faz curva atrás do alvo e deixa um pouco de veneno.', icon: 'sting', behavior: 'projectile', interval: 0.46, damage: 24.5, speed: 34, radius: 0.32, life: 0.95, hand: 1, homing: 4, poison: { t: 2, every: 0.5, damage: 4 }, fx: 'sting' },
  abilities: [
    { id: 'c29_cocoon', name: 'Abraço da Água-Viva', desc: 'Uma medusa envolve você: cura na hora e sai voando com você dentro. Pular sobe mais. Voando você leva 1,5× de dano; use de novo para descer.', icon: 'cocoon', behavior: 'surge', cooldown: 3, duration: 6, speed: 1.2, soar: true, lift: 5, climb: 3.6, mend: 80, mendEvery: 18, ai: 'fly' },
    { id: 'c29_jelly', name: 'Medusa de Vigia', desc: 'Deixa uma medusa flutuando no ponto mirado. Ela envenena e atrasa inimigos e cura aliados. Pode ser destruída.', icon: 'jelly', behavior: 'totem', cooldown: 12, cast: 0.25, range: 16, radius: 6, duration: 8, health: 190, every: 0.7, damage: 8, heal: 24, slow: 0.2, poison: { t: 2.5, every: 0.5, damage: 6 }, ai: { range: [0, 15] } },
    { id: 'c29_tentacles', name: 'Rede de Tentáculos', desc: 'Tentáculos saem à frente, prendem no lugar e envenenam.', icon: 'tentacles', behavior: 'coneBlast', cooldown: 11, cast: 0.28, range: 10, angle: 30, damage: 36, root: 1, poison: { t: 4, every: 0.5, damage: 8 }, ai: { range: [0, 9] } },
    { id: 'c29_ultimate', name: 'Medusa Gigante', desc: 'Uma medusa enorme cobre a área: os inimigos embaixo dela flutuam sem apoio e se envenenam; os aliados se curam.', icon: 'giantjelly', behavior: 'field', ultimate: true, cast: 0.7, range: 24, radius: 7.5, tall: 7, duration: 5, every: 0.5, damage: 20, heal: 42, slow: 0.5, float: 1.7, poison: { t: 2.5, every: 0.5, damage: 10 }, ai: { range: [0, 22] } },
  ],
};
