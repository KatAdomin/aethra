// A festa vai onde essa pessoa vai: o ataque dela já cura, e ninguém fica para trás.
export default {
  id: 'character23', model: 'character23', role: 'strategist', tag: 'Carisma e união',
  health: 490, speed: 6.6, jump: 9,
  colors: { main: '#ff7ac6', alt: '#fff0a8', deep: '#7a2a5f' },
  difficulty: 1,
  ai: { range: [7, 16] },
  primary: { id: 'c23_primary', name: 'Aceno', desc: 'Uma mão de luz acerta o inimigo e devolve vida ao aliado mais ferido por perto.', icon: 'greet', behavior: 'projectile', interval: 0.42, damage: 21.5, speed: 40, radius: 0.32, life: 0.85, hand: 2, share: 0.65, fx: 'greet' },
  abilities: [
    { id: 'c23_exit', name: 'Saída Triunfal', desc: 'Um salto com pirueta que também cura.', icon: 'pirouette', behavior: 'leap', cooldown: 8, distance: 8.5, duration: 0.42, lift: 7, mend: 45, ai: 'escape' },
    { id: 'c23_charm', name: 'Conquistar', desc: 'O inimigo na mira vem até você e bate mais fraco por alguns segundos.', icon: 'charm', behavior: 'seize', cooldown: 11, cast: 0.2, range: 22, angle: 11, damage: 22, root: 0.9, weak: { t: 3, mult: 0.7 }, drag: 15, ai: { range: [3, 20] } },
    { id: 'c23_hug', name: 'Abraço Coletivo', desc: 'Cura, escudo, velocidade e fim dos efeitos ruins para todos os aliados em volta.', icon: 'hug', behavior: 'cheer', cooldown: 13, cast: 0.25, radius: 12, heal: 75, shield: 70, boost: { t: 3, speed: 1.15 }, ai: { support: 12 } },
    { id: 'c23_ultimate', name: 'Ninguém Fica Para Trás', desc: 'Enquanto durar, nenhum aliado por perto pode cair: todos levam menos dano e se curam.', icon: 'everyone', behavior: 'shelter', ultimate: true, cast: 0.6, radius: 14, duration: 4, guard: 0.35, regen: 45, ai: { support: 14 } },
  ],
};
