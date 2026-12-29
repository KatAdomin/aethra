// Cada golpe deixa carga no alvo. Quando a carga sobra, o raio cai sozinho no lugar certo.
export default {
  id: 'character31', model: 'character31', role: 'duelist', tag: 'Raios e bastão',
  health: 770, speed: 7, jump: 9.2,
  colors: { main: '#7fd4ff', alt: '#fff27a', deep: '#22356e' },
  difficulty: 2, maxMarks: 5, markTime: 8,
  ai: { range: [0, 3.8] },
  primary: { id: 'c31_primary', name: 'Bastão Condutor', desc: 'Golpes de bastão que deixam cargas no alvo (até cinco). A ponta fere mais.', icon: 'staff', behavior: 'melee', interval: 0.4, combo: [42, 42, 59], range: 4.2, angle: 58, hitDelay: 0.11, lunge: 2.8, knock: 5, mark: 1, tip: { from: 2.9, mult: 1.2 }, fx: 'staff' },
  abilities: [
    { id: 'c31_flash', name: 'Descarga Veloz', desc: 'Atravessa em linha reta como um raio e deixa duas cargas em quem encostar.', icon: 'boltdash', behavior: 'dash', cooldown: 7, distance: 10, duration: 0.22, damage: 30, knock: 0, lift: 0, radius: 1.7, mark: 2, ai: 'mobility' },
    { id: 'c31_thunder', name: 'Raio Certeiro', desc: 'Um raio cai em cada inimigo com carga e gasta todas. Quanto mais cargas, mais dano; com quatro, atordoa. Precisa de alguém carregado.', icon: 'thunder', behavior: 'thunder', cooldown: 7, cast: 0.22, range: 26, base: 30, perMark: 22, full: 4, stun: 0.5, arc: { radius: 5, damage: 28 }, ai: 'marks' },
    { id: 'c31_rod', name: 'Para-raios', desc: 'Finca o bastão no chão. A cada pulso, ele fere e carrega quem estiver em volta. Pode ser destruído.', icon: 'rod', behavior: 'totem', cooldown: 13, cast: 0.2, range: 13, radius: 5.5, duration: 6, health: 170, every: 0.8, damage: 14, slow: 0.15, mark: 1, ai: { range: [0, 11] } },
    { id: 'c31_ultimate', name: 'Corpo de Raio', desc: 'O corpo vira eletricidade: muito mais rápido e mais forte, mas a transformação consome a própria vida.', icon: 'lightbody', behavior: 'awaken', ultimate: true, cast: 0.6, duration: 8, heal: 60, gains: { speed: 1.3, haste: 1.4, power: 1.25, lifesteal: 0.2, toll: 16 }, ai: { range: [0, 9] } },
  ],
};
