// Linha de frente que bagunça a posição de todo mundo: a palma troca os lugares, e o golpe seguinte sai dobrado.
export default {
  id: 'character12', model: 'character12', role: 'vanguard', tag: 'Força e troca de lugar',
  health: 940, speed: 7, jump: 9,
  colors: { main: '#ffb52e', alt: '#7fd4ff', deep: '#2c3560' },
  difficulty: 2, resist: 0.05,
  ai: { range: [0, 2.6] },
  primary: { id: 'c12_primary', name: 'Mãos Pesadas', desc: 'Direto, gancho e joelhada. Logo depois de uma troca de lugar, o primeiro golpe que acertar sai bem mais forte.', icon: 'palm', behavior: 'melee', interval: 0.46, combo: [48, 48, 72], range: 3.7, angle: 60, hitDelay: 0.14, lunge: 3.2, knock: 7, fx: 'heavy' },
  abilities: [
    { id: 'c12_ram', name: 'Arrancada', desc: 'Investe e carrega o primeiro inimigo pela frente. Se ele bater em uma parede, leva mais dano e fica atordoado.', icon: 'ram', behavior: 'dash', cooldown: 9, distance: 10.5, duration: 0.4, damage: 40, knock: 5, lift: 2, radius: 1.5, carry: { damage: 45, stun: 0.7 }, ai: 'mobility' },
    { id: 'c12_swap', name: 'Palma Trocada', desc: 'Bate palma e troca de lugar com quem estiver na mira, inimigo ou aliado. O inimigo perde o equilíbrio; o aliado ganha escudo.', icon: 'swap', behavior: 'swap', cooldown: 7, cast: 0.12, range: 26, angle: 12, damage: 18, root: 0.3, shield: 90, charge: { duration: 3, mult: 1.6 }, ai: { range: [5, 24] } },
    { id: 'c12_rift', name: 'Fenda', desc: 'Soca o chão e abre uma fenda que corre em linha reta e joga para o alto quem estiver em cima.', icon: 'rift', behavior: 'fissure', cooldown: 10, cast: 0.32, length: 15, step: 1.5, speed: 24, width: 1.7, damage: 66, lift: 9.5, ai: { range: [2, 12] } },
    { id: 'c12_ultimate', name: 'Bis', desc: 'Ganha um escudo, bate mais forte e pode trocar de lugar quase sem parar. Cada troca solta um estrondo nas duas pontas.', icon: 'encore', behavior: 'encore', ultimate: true, cast: 0.7, duration: 9, speed: 1.15, haste: 1.2, power: 1.2, lifesteal: 0.2, shield: 170, swap: { cooldown: 1.2, radius: 3.6, damage: 42, knock: 5, lift: 5 }, ai: { range: [0, 14] } },
  ],
};
