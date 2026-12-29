// Sem truques: chega sem ser visto, tira a proteção e termina.
export default {
  id: 'character28', model: 'character28', role: 'duelist', tag: 'Emboscada e arsenal',
  health: 880, speed: 7.2, jump: 9.4,
  colors: { main: '#a98be0', alt: '#eaf2ea', deep: '#2a2436' },
  difficulty: 3,
  ai: { range: [0, 3.4] },
  primary: { id: 'c28_primary', name: 'Lâmina Curta', desc: 'Cortes rápidos. Pelas costas, ferem bem mais.', icon: 'shortblade', behavior: 'melee', interval: 0.38, combo: [43, 43, 60], range: 3.7, angle: 54, hitDelay: 0.1, lunge: 3, knock: 3, fx: 'shortblade', back: 1.4 },
  abilities: [
    { id: 'c28_vanish', name: 'Presença Zero', desc: 'Some da vista e corre mais. Atacar revela. Derrubar alguém recarrega na hora.', icon: 'vanish', behavior: 'surge', cooldown: 13, duration: 2.8, speed: 1.35, cloak: true, reset: true, ai: 'escape' },
    { id: 'c28_chain', name: 'Corrente Sem Fim', desc: 'Arremessa a corrente; se pegar em alguém, você é puxado até lá.', icon: 'chain', behavior: 'hook', cooldown: 9, cast: 0.18, range: 20, speed: 48, radius: 0.5, damage: 44, zip: 32, ai: { range: [4, 18] } },
    { id: 'c28_null', name: 'Lâmina que Anula', desc: 'Um golpe que corta o escudo, os reforços e atrasa as habilidades do inimigo.', icon: 'nullblade', behavior: 'afflict', cooldown: 10, cast: 0.16, range: 3.9, angle: 48, damage: 64, lunge: 5, strip: true, delay: 3, ai: { range: [0, 3.6] } },
    { id: 'c28_ultimate', name: 'Sem Amarras', desc: 'Solta toda a força do corpo: mais rápido, mais forte e mais resistente. Cada adversário derrubado prolonga o efeito.', icon: 'unbound', behavior: 'awaken', ultimate: true, cast: 0.5, duration: 8, heal: 80, gains: { speed: 1.28, haste: 1.3, power: 1.25, guard: 0.18, lifesteal: 0.22, extend: 2.5 }, ai: { range: [0, 10] } },
  ],
};
