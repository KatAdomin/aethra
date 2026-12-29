// Trata o ar como tecido: dobra, vira e devolve.
export default {
  id: 'character27', model: 'character27', role: 'duelist', tag: 'Céu e espelhos',
  health: 540, speed: 6.7, jump: 9.4,
  colors: { main: '#c9a0ff', alt: '#a8e8ff', deep: '#5a3a7a' },
  difficulty: 3,
  ai: { range: [7, 17] },
  primary: { id: 'c27_primary', name: 'Lasca do Céu', desc: 'Lascas de ar que atravessam os inimigos.', icon: 'skychip', behavior: 'projectile', interval: 0.38, damage: 25, speed: 48, radius: 0.34, life: 0.9, hand: 2, pierce: true, fx: 'skychip' },
  abilities: [
    { id: 'c27_fly', name: 'Andar no Céu', desc: 'Pisa no céu e anda por ele, atacando lá de cima. Segure pular para subir. Voando você leva 1,5× de dano; use de novo para descer.', icon: 'skywalk', behavior: 'surge', cooldown: 11, duration: 9.6, speed: 1.25, soar: true, lift: 8, climb: 4.6, ai: 'fly' },
    { id: 'c27_mirror', name: 'Dobrar o Ar', desc: 'O ar em volta vira espelho: os projéteis que chegarem voltam mais fortes para quem atirou.', icon: 'mirror', behavior: 'mirror', cooldown: 12, cast: 0.06, duration: 1.7, radius: 3, mult: 1.3, damage: 40, speed: 50, size: 0.4, life: 1.2, ai: { range: [3, 24], hurt: true } },
    { id: 'c27_flip', name: 'Céu Virado', desc: 'Vira o espaço à frente: os inimigos sobem e, logo depois, caem com tudo.', icon: 'upheave', behavior: 'upheave', cooldown: 10, cast: 0.2, range: 8.5, angle: 40, damage: 26, lift: 12, hang: 0.7, slam: 54, ai: { range: [0, 7.5] } },
    { id: 'c27_ultimate', name: 'Quebrar o Horizonte', desc: 'Um soco no próprio céu: o ar racha à frente como vidro, fere muito e atordoa.', icon: 'horizon', behavior: 'coneBlast', ultimate: true, cast: 0.8, range: 18, angle: 38, damage: 270, knock: 11, lift: 7, stun: 0.9, ai: { range: [0, 15] } },
  ],
};
