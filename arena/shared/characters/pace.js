// Ritmo da luta, em um lugar só. Cada personagem tem os próprios números na ficha dele; aqui eles são multiplicados todos juntos,
// uma vez, quando o jogo carrega. O que aparece na tela, na simulação e nos bots já é o resultado final.
export const PACE = {
  life: { mult: 1.3, vanguard: 110, duelist: 190, strategist: 150 },   // vida: multiplica e soma um tanto da função. Os mais frágeis ganham mais, para ninguém cair de um golpe só
  summon: 1.5,       // vida das invocações, barreiras e do que mais dá para quebrar
  // cada função no seu papel: o duelista é quem derruba, o vanguarda é quem aguenta e o estrategista é quem cura
  harm: { vanguard: 1, duelist: 1.22, strategist: 1.04 },         // todo dano: ataque básico, habilidades, supremas, venenos e invocações
  care: { vanguard: 1.35, duelist: 1.35, strategist: 1.6 },    // curas, escudos e regeneração das habilidades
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
/** Acerto individual, medido em partidas (tools/balance.mjs): multiplica a vida, o dano e as curas de um personagem. */
export const TRIM = {
  character01: { life: 0.98, harm: 0.97 },
  character02: { life: 0.99, harm: 0.98 },
  character03: { life: 1.01, harm: 0.99, care: 1.06 },
  character04: { life: 0.95, harm: 0.92 },
  character05: { life: 0.96, harm: 0.96, care: 0.95 },
  character06: { life: 0.98, harm: 0.93 },
  character07: { life: 1.05, harm: 1.04, care: 1.11 },
  character08: { life: 0.97, harm: 0.93 },
  character09: { life: 1.05, harm: 1.09 },
  character10: { life: 1.01, harm: 0.91, care: 0.99 },
  character11: { life: 0.96, harm: 0.90 },
  character12: { life: 1.02, harm: 1.05 },
  character13: { life: 0.99, harm: 0.89, care: 0.83 },
  character14: { life: 0.98, harm: 0.96, care: 1.07 },
  character15: { life: 0.88, harm: 0.81 },
  character16: { life: 0.97, harm: 0.94 },
  character17: { life: 1.00, harm: 1.01 },
  character18: { life: 0.99, harm: 1.00 },
  character19: { life: 0.95, harm: 0.92 },
  character20: { life: 1.00, harm: 1.00 },
  character21: { life: 1.00, harm: 1.00 },
  character22: { life: 1.11, harm: 1.12, care: 1.21 },
  character23: { life: 0.97, harm: 0.90, care: 0.90 },
  character24: { life: 0.96, harm: 0.96 },
  character25: { life: 1.02, harm: 1.02 },
  character26: { life: 1.01, harm: 0.99 },
  character27: { life: 1.04, harm: 1.03 },
  character28: { life: 0.99, harm: 0.97 },
  character29: { life: 1.03, harm: 1.02, care: 0.99 },
  character30: { life: 1.03, harm: 1.05 },
  character31: { life: 0.92, harm: 0.87 },
  character32: { life: 0.92, harm: 0.87 },
  character33: { life: 0.99, harm: 0.98 },
  character34: { life: 0.94, harm: 0.91 },
  character35: { life: 0.94, harm: 0.91 },
  character36: { life: 0.98, harm: 0.98 },
  character37: { life: 1.08, harm: 1.10, care: 1.07 },
  character38: { life: 1.02, harm: 1.01, care: 1.10 },
  character39: { life: 0.99, harm: 0.99 },
  character40: { life: 0.93, harm: 0.85 },
  character41: { life: 1.01, harm: 1.03, care: 0.90 },
};
const HARM = ['damage', 'echoDamage', 'embedDamage', 'base', 'perMark', 'missing', 'last', 'slam', 'tick'], CARE = ['heal', 'mend', 'regen', 'shield', 'ward'], TOLL = ['toll', 'cost'];
const fit = v => v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
function scale(o, harm, care) {
  for (const [k, v] of Object.entries(o)) {
    if (v && typeof v === 'object') scale(v, harm, care); else if (typeof v !== 'number') continue;
    else if (HARM.includes(k)) o[k] = fit(v * harm); else if (CARE.includes(k)) o[k] = fit(v * care); else if (TOLL.includes(k)) o[k] = fit(v * PACE.toll); else if (k === 'health') o[k] = fit(v * PACE.summon);
  }
}
/** Aplica o ritmo na ficha de um personagem. Chamado uma vez para cada um, em index.js. */
export function tune(c) {
  const p = c.primary, M = PACE.melee, T = { life: 1, harm: 1, care: 1, ...TRIM[c.id] }, harm = PACE.harm[c.role] * T.harm, care = PACE.care[c.role] * T.care, life = Math.round((c.health * PACE.life.mult + PACE.life[c.role]) * T.life / 5) * 5;
  for (const a of [p, ...c.abilities]) scale(a, harm, care); if (c.bleed) scale(c.bleed, harm, care); for (const a of c.abilities) if (a.store) a.max = fit(a.max * harm);
  if (p.behavior === 'melee') {
    const H = M.harm[c.role];
    p.combo = p.combo.map(v => Math.round(v * harm * H)); if (p.wave) p.wave.damage = fit(p.wave.damage * H);
    p.interval = Math.round(p.interval * M.interval * 100) / 100; p.hitDelay = Math.round(p.hitDelay * M.windup * 100) / 100; p.lunge *= M.lunge; p.knock *= M.knock;
  } else [p.clip, p.reload] = MAGS[c.id];
  c.health = life; return c;
}
