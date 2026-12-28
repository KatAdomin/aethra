// Muralha: aguenta golpes, devolve a força que recebeu e tira o inimigo do lugar.
export default {
  id: 'character08', model: 'character08', role: 'vanguard', tag: 'Força e resistência',
  health: 1000, speed: 6.6, jump: 8.8,
  colors: { main: '#a9dd4c', alt: '#ffb9c9', deep: '#3d7035' },
  difficulty: 1, resist: 0.1,
  ai: { range: [0, 2.6] },
  primary: { id: 'c8_primary', name: 'Patadas', desc: 'Patadas largas e pesadas; a terceira empurra com força.', icon: 'paw', behavior: 'melee', interval: 0.5, combo: [50, 50, 80], range: 3.8, angle: 72, hitDelay: 0.16, lunge: 2.8, knock: 8, fx: 'paw' },
  abilities: [
    { id: 'c8_roll', name: 'Rolamento', desc: 'Vira uma bola e atropela quem estiver no caminho, recebendo menos dano.', icon: 'roll', behavior: 'surge', cooldown: 9, duration: 1.15, speed: 2.05, damage: 48, radius: 1.5, knock: 9, lift: 5, guard: 0.4, roll: true, ai: 'mobility' },
    { id: 'c8_brace', name: 'Couraça', desc: 'Reduz o dano recebido e o guarda; no fim, devolve tudo em uma explosão.', icon: 'brace', behavior: 'brace', cooldown: 13, cast: 0.12, duration: 2.6, guard: 0.5, store: 0.8, base: 35, max: 180, radius: 5.6, knock: 9, lift: 5, ai: { range: [0, 7], hurt: true } },
    { id: 'c8_toss', name: 'Arremesso', desc: 'Agarra um inimigo próximo e o lança para onde você está olhando.', icon: 'toss', behavior: 'toss', cooldown: 9, cast: 0.2, range: 3.8, angle: 60, damage: 72, throw: 18, lift: 9, stun: 0.5, ai: { range: [0, 3.3] } },
    { id: 'c8_ultimate', name: 'Forma Colossal', desc: 'Cresce por alguns segundos: ganha um escudo enorme e cada patada treme o chão.', icon: 'colossus', behavior: 'colossus', ultimate: true, cast: 0.7, duration: 9, speed: 1.12, haste: 1.15, power: 1.15, lifesteal: 0.15, shield: 280, scale: 1.35, quake: { radius: 3.8, damage: 26, lift: 4 }, ai: { range: [0, 8] } },
  ],
};
