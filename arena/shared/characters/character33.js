// Conta os tiros: cinco comuns, e o sexto resolve.
export default {
  id: 'character33', model: 'character33', role: 'duelist', tag: 'Revólver e mira',
  health: 500, speed: 6.6, jump: 8.8,
  colors: { main: '#ff6f7d', alt: '#ffe0a0', deep: '#3a2030' },
  difficulty: 3,
  ai: { range: [11, 26] },
  primary: { id: 'c33_primary', name: 'Tambor de Seis', desc: 'Tiros precisos de longe. O sexto do tambor fere o dobro.', icon: 'revolver', behavior: 'projectile', interval: 0.44, damage: 38, speed: 105, radius: 0.12, life: 0.55, hand: 1, nth: { n: 6, mult: 2, gains: { radius: 0.2, knock: 5 } }, fx: 'revolver' },
  abilities: [
    { id: 'c33_roll', name: 'Recarga em Fuga', desc: 'Salta para o lado em que estiver andando e deixa o sexto tiro pronto.', icon: 'reload', behavior: 'leap', cooldown: 8, distance: 8, duration: 0.34, lift: 4, prime: true, ai: 'escape' },
    { id: 'c33_forged', name: 'Bala Criada', desc: 'Cria uma bala do nada, mira com calma e atravessa todos na linha, de muito longe.', icon: 'forgedbullet', behavior: 'beam', cooldown: 10, cast: 0.6, range: 70, radius: 0.22, damage: 120, knock: 6, ai: { range: [8, 45] } },
    { id: 'c33_ankle', name: 'Tiro no Pé', desc: 'Um tiro baixo que prende o alvo no lugar.', icon: 'ankleshot', behavior: 'projectile', cooldown: 10, cast: 0.15, damage: 34, speed: 85, radius: 0.3, life: 0.4, hand: 1, root: 1.2, ai: { range: [3, 24] } },
    { id: 'c33_ultimate', name: 'Última Bala', desc: 'Seis tiros seguidos que encontram o alvo sozinhos. O último fere bem mais. Precisa de alguém na mira.', icon: 'lastbullet', behavior: 'salvo', ultimate: true, cast: 0.5, count: 6, every: 0.27, range: 46, angle: 26, damage: 52, last: 140, knock: 9, ai: { range: [3, 40] } },
  ],
};
