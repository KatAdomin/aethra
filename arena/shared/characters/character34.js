// Um passo, um corte, e a espada volta para a bainha. A paciência é a arma principal.
export default {
  id: 'character34', model: 'character34', role: 'duelist', tag: 'Espada e postura',
  health: 690, speed: 7, jump: 9,
  colors: { main: '#7fb4ff', alt: '#eaf4ff', deep: '#24386b' },
  difficulty: 2,
  ai: { range: [0, 3.4] },
  primary: { id: 'c34_primary', name: 'Corte da Bainha', desc: 'Cortes limpos de katana; o terceiro vem de cima e empurra.', icon: 'sheathcut', behavior: 'melee', interval: 0.42, combo: [42, 42, 64], range: 4, angle: 56, hitDelay: 0.11, lunge: 3, knock: 5, fx: 'sheathcut' },
  abilities: [
    { id: 'c34_step', name: 'Passo Leve', desc: 'Um avanço rápido que corta quem estiver no caminho.', icon: 'lightstep', behavior: 'dash', cooldown: 7, distance: 8.5, duration: 0.24, damage: 38, knock: 2, lift: 0, radius: 1.6, ai: 'mobility' },
    { id: 'c34_domain', name: 'Círculo Simples', desc: 'Entra em postura: por um instante, corta tudo o que entrar no círculo e desvia projéteis.', icon: 'simplecircle', behavior: 'stance', cooldown: 10, cast: 0.12, duration: 1.8, radius: 4.4, damage: 62, every: 0.55, knock: 6, root: 0.4, ai: { range: [0, 5.5] } },
    { id: 'c34_crescent', name: 'Meia-lua', desc: 'Um corte de luz que atravessa todos à frente.', icon: 'crescent', behavior: 'projectile', cooldown: 8, cast: 0.2, damage: 54, speed: 38, radius: 0.9, life: 0.55, hand: 0, pierce: true, knock: 3, ai: { range: [2, 18] } },
    { id: 'c34_ultimate', name: 'Saque Final', desc: 'Respira, segura o cabo e, em um piscar de olhos, está do outro lado. O corte vem depois.', icon: 'finaldraw', behavior: 'iai', ultimate: true, cast: 0.8, range: 16, width: 1.5, delay: 0.32, damage: 290, stun: 0.6, shield: 120, ai: { range: [2, 14] } },
  ],
};
