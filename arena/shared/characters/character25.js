// Tira dos outros aquilo que eles mais usam, depois bate o martelo.
export default {
  id: 'character25', model: 'character25', role: 'vanguard', tag: 'Martelo e julgamento',
  health: 910, speed: 6.8, jump: 8.8,
  colors: { main: '#e9dcc0', alt: '#e0a83a', deep: '#23302b' },
  difficulty: 2, resist: 0.05,
  ai: { range: [0, 2.8] },
  primary: { id: 'c25_primary', name: 'Martelo da Sentença', desc: 'Golpes curtos e pesados, com um terceiro que joga longe.', icon: 'gavel', behavior: 'melee', interval: 0.48, combo: [48, 48, 78], range: 3.8, angle: 62, hitDelay: 0.14, lunge: 3.2, knock: 8, fx: 'gavel' },
  abilities: [
    { id: 'c25_objection', name: 'Objeção', desc: 'Salta sobre a discussão e termina batendo o martelo no chão.', icon: 'objection', behavior: 'vault', cooldown: 9, distance: 9, duration: 0.46, lift: 7, land: { damage: 46, radius: 3.5, knock: 4, lift: 6 }, ai: 'mobility' },
    { id: 'c25_seize', name: 'Confisco', desc: 'Tira do inimigo o escudo e os reforços, e o deixa sem habilidades por um instante.', icon: 'confiscate', behavior: 'afflict', cooldown: 11, cast: 0.18, range: 4, angle: 46, damage: 45, lunge: 5, strip: true, mute: 1.6, ai: { range: [0, 3.8] } },
    { id: 'c25_order', name: 'Ordem na Sala', desc: 'Um martelo enorme cai no ponto mirado e atordoa quem estiver embaixo.', icon: 'order', behavior: 'groundBurst', cooldown: 10, cast: 0.25, range: 14, delay: 0.55, radius: 3.4, damage: 74, stun: 0.6, ai: { range: [1, 12] } },
    { id: 'c25_ultimate', name: 'Tribunal', desc: 'Abre a sessão em volta: lá dentro ninguém da outra equipe usa habilidades e todos batem mais fraco. No fim, a sentença.', icon: 'court', behavior: 'field', ultimate: true, cast: 0.8, here: true, radius: 8.5, duration: 5, every: 0.4, damage: 12, mute: 0.5, weak: { t: 0.6, mult: 0.8 }, shield: 170, gains: { power: 1.2, haste: 1.15 }, finale: { radius: 8.5, damage: 150, knock: 6, lift: 6 }, tall: 4, ai: { range: [0, 7.5] } },
  ],
};
