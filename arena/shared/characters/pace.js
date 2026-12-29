// Ritmo da luta, em um lugar só. Cada personagem tem os próprios números na ficha dele; aqui eles são multiplicados todos juntos,
// uma vez, quando o jogo carrega. O que aparece na tela, na simulação e nos bots já é o resultado final.
export const PACE = {
  life: { mult: 1.3, vanguard: 110, duelist: 190, strategist: 150 },   // vida: multiplica e soma um tanto da função. Os mais frágeis ganham mais, para ninguém cair de um golpe só
  summon: 1.5,       // vida das invocações, barreiras e do que mais dá para quebrar
  harm: 1.12,        // todo dano: ataque básico, habilidades, supremas, venenos e invocações
  care: 1.35,        // curas, escudos e regeneração das habilidades
  toll: 1.5,         // vida que o próprio personagem gasta
  // ataque básico de curto alcance: bem mais lento, e cada golpe pesa mais
  melee: { interval: 1.65, harm: { vanguard: 1.3, duelist: 1.5, strategist: 1.42 }, windup: 1.6, lunge: 1.25, knock: 1.15 },
};
/** Ataque básico de média e longa distância: [tiros no pente, segundos para recarregar]. Rajadas e leques gastam um só. */
export const MAGS = {
  character01: [9, 1.5], character03: [14, 1.5], character04: [10, 1.4], character07: [8, 1.5], character10: [10, 1.4], character11: [12, 1.5], character13: [9, 1.4], character14: [9, 1.5],
  character16: [9, 1.6], character18: [8, 1.5], character22: [12, 1.4], character23: [9, 1.4], character24: [6, 1.8], character27: [10, 1.4], character29: [8, 1.5], character30: [6, 1.6],
  character33: [6, 1.25], character37: [8, 1.5], character38: [7, 1.5], character39: [7, 1.6], character40: [10, 1.5], character41: [12, 1.4],
};
const HARM = ['damage', 'echoDamage', 'embedDamage', 'base', 'perMark', 'missing', 'last', 'slam', 'tick'], CARE = ['heal', 'mend', 'regen', 'shield', 'ward'], TOLL = ['toll', 'cost'];
const fit = v => v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
function scale(o) {
  for (const [k, v] of Object.entries(o)) {
    if (v && typeof v === 'object') scale(v); else if (typeof v !== 'number') continue;
    else if (HARM.includes(k)) o[k] = fit(v * PACE.harm); else if (CARE.includes(k)) o[k] = fit(v * PACE.care); else if (TOLL.includes(k)) o[k] = fit(v * PACE.toll); else if (k === 'health') o[k] = fit(v * PACE.summon);
  }
}
/** Aplica o ritmo na ficha de um personagem. Chamado uma vez para cada um, em index.js. */
export function tune(c) {
  const p = c.primary, M = PACE.melee, life = Math.round((c.health * PACE.life.mult + PACE.life[c.role]) / 5) * 5; for (const a of [p, ...c.abilities]) scale(a); if (c.bleed) scale(c.bleed); for (const a of c.abilities) if (a.store) a.max = fit(a.max * PACE.harm);
  if (p.behavior === 'melee') {
    const H = M.harm[c.role];
    p.combo = p.combo.map(v => Math.round(v * PACE.harm * H)); if (p.wave) p.wave.damage = fit(p.wave.damage * H);
    p.interval = Math.round(p.interval * M.interval * 100) / 100; p.hitDelay = Math.round(p.hitDelay * M.windup * 100) / 100; p.lunge *= M.lunge; p.knock *= M.knock;
  } else [p.clip, p.reload] = MAGS[c.id];
  c.health = life; return c;
}
