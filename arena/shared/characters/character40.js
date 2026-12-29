// Não luta sozinho: manda maldições na frente, cerca o alvo com elas e, no fim, funde todas em um disparo só.
export default {
  id: 'character40', model: 'character40', role: 'duelist', tag: 'Maldições invocadas',
  health: 625, speed: 6.6, jump: 8.9,
  colors: { main: '#b58cff', alt: '#f1d795', deep: '#2b1c46' },
  difficulty: 2,
  ai: { range: [6, 16] },
  primary: { id: 'c40_primary', name: 'Enxame de Maldições', desc: 'Maldições pequenas que perseguem de leve. A quinta é maior: fere mais e estoura.', icon: 'cursefly', behavior: 'projectile', interval: 0.36, damage: 27, speed: 44, radius: 0.24, life: 1, hand: 2, homing: 1.4, nth: { n: 5, mult: 1.6, gains: { radius: 0.4, splash: { radius: 2.2, damage: 20 } } }, fx: 'curse' },
  abilities: [
    { id: 'c40_manta', name: 'Arraia Voadora', desc: 'Sobe em uma arraia e voa, atacando lá de cima. Pular sobe mais. Voando você leva 1,5× de dano; use de novo para descer.', icon: 'manta', behavior: 'surge', cooldown: 12, duration: 8.4, speed: 1.35, soar: true, lift: 6, climb: 4.4, ai: 'fly' },
    { id: 'c40_dragon', name: 'Dragão Arco-Íris', desc: 'O dragão avança em linha reta e carrega os inimigos junto. Aliados no caminho ficam mais rápidos.', icon: 'dragon', behavior: 'tide', cooldown: 13, cast: 0.3, length: 19, speed: 17, width: 3.6, damage: 70, heal: 0, boost: { t: 3, speed: 1.25 }, ai: { range: [2, 16] } },
    { id: 'c40_parade', name: 'Desfile de Maldições', desc: 'Três maldições saem da sombra e caçam quem estiver por perto.', icon: 'parade', behavior: 'legion', cooldown: 16, cast: 0.3, count: 3, duration: 7, shield: 30, health: 75, speed: 7.6, sight: 24, range: 1.9, every: 0.8, damage: 16, ai: { range: [0, 16] } },
    { id: 'c40_ultimate', name: 'Uzumaki', desc: 'Funde todas as maldições em uma espiral e dispara: um raio largo, que segue a mira e empurra.', icon: 'uzumaki', behavior: 'ray', ultimate: true, cast: 1, range: 44, radius: 1.2, ticks: 15, every: 0.12, damage: 26, knock: 4, shield: 80, ai: { range: [3, 32] } },
  ],
};
