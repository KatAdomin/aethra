// Sons dos personagens 13 em diante. Tudo é sintetizado na hora: T é uma nota (f → to, d duração, v volume, fm/fr vibração) e Z é chiado filtrado.
// Cada personagem tem um timbre próprio: sino, corda elétrica, carne, lava, madeira, água, pena, fio de lâmina, quadro de filme, gelo, palco, plasma, martelo, estrela, vidro e metal seco.
export default (T, Z) => {
  const bell = (o, f, v = 0.14, d = 0.8, at = 0) => { T(o, { f, d, v, at }); T(o, { f: f * 2.76, d: d * 0.5, v: v * 0.4, at }); T(o, { f: f * 5.4, d: d * 0.22, v: v * 0.2, at }); };
  const string = (o, f, v = 0.2, d = 0.4, at = 0) => { T(o, { f, d, v, at, type: 'sawtooth', fm: f * 0.012, fr: 6 }); T(o, { f: f * 1.498, d: d * 0.9, v: v * 0.6, at, type: 'sawtooth' }); T(o, { f: f / 2, d, v: v * 0.5, at, type: 'square' }); };
  const boom = (o, v = 0.8, d = 0.5, at = 0, f = 120) => { T(o, { f, to: 28, d, v, at }); Z(o, { f: f * 12, to: f, d: d * 0.85, v: v * 0.6, at, type: 'lowpass' }); };
  const air = (o, f, to, d, v = 0.25, at = 0, q = 1) => Z(o, { f, to, d, v, at, q });
  const many = (n, step, fn, at = 0) => { for (let i = 0; i < n; i++) fn(at + i * step, i); };
  const crack = (o, v = 0.35, at = 0) => { Z(o, { f: 4200, to: 900, d: 0.06, v, at, q: 0.8, a: 0.001 }); T(o, { f: 320, to: 110, d: 0.06, v: v * 0.6, at, type: 'square' }); };
  const cut = (o, v = 0.24, at = 0) => { Z(o, { f: 3000, to: 9000, d: 0.09, v, at, q: 2.4 }); T(o, { f: 2600, to: 1300, d: 0.05, v: v * 0.35, at, type: 'triangle' }); };
  const ice = (o, v = 0.1, at = 0, n = 5) => many(n, 0.028, (t, i) => T(o, { f: 2100 + (i * 730) % 2300, to: 1700 + (i * 410) % 1500, d: 0.09, v, at: at + t }));
  return {
    // 13: sinos de cerimônia e canto baixo
    character13: {
      0: o => { bell(o, 988, 0.12, 0.3); T(o, { f: 494, to: 523, d: 0.14, v: 0.08 }); }, 1: o => { air(o, 500, 2600, 0.36, 0.2); many(4, 0.07, (t, i) => bell(o, [1319, 1175, 988, 1319][i], 0.07, 0.3, t)); },
      2: o => { [392, 494, 587, 784].forEach((f, i) => T(o, { f, to: f * 1.01, d: 0.9, v: 0.11, a: 0.08, at: 0.1 + i * 0.07, fm: 5, fr: 5.5 })); bell(o, 1568, 0.07, 0.7, 0.2); }, 3: o => { bell(o, 1319, 0.1, 0.4); air(o, 900, 300, 0.35, 0.1); },
      4: o => { [0.1, 0.42, 0.74].forEach((t, i) => { T(o, { f: 82, to: 60, d: 0.25, v: 0.5, at: t }); bell(o, [988, 1175, 1319][i], 0.12, 0.7, t); }); [294, 392, 494, 587].forEach((f, i) => T(o, { f, d: 1.6, v: 0.09, a: 0.3, at: 0.6 + i * 0.05, fm: 4, fr: 5 })); },
      hit: o => { bell(o, 1480, 0.12, 0.16); T(o, { f: 220, to: 120, d: 0.06, v: 0.2, type: 'triangle' }); }, toll: o => { bell(o, 262, 0.42, 1.6); T(o, { f: 65, to: 52, d: 0.7, v: 0.55 }); Z(o, { f: 1800, to: 400, d: 0.12, v: 0.3 }); },
    },
    // 14: corda elétrica com distorção
    character14: {
      0: o => { string(o, 165, 0.15, 0.22); Z(o, { f: 2400, to: 900, d: 0.04, v: 0.16 }); }, 1: o => { T(o, { f: 98, to: 392, d: 0.34, v: 0.2, type: 'sawtooth' }); air(o, 600, 3000, 0.3, 0.2); },
      2: o => { Z(o, { f: 300, to: 120, d: 0.14, v: 0.4, at: 0.26, type: 'lowpass' }); T(o, { f: 60, d: 0.8, v: 0.14, at: 0.32, type: 'sawtooth' }); T(o, { f: 1900, to: 2500, d: 0.4, v: 0.05, at: 0.35 }); }, 3: o => { string(o, 82, 0.42, 0.7, 0.28); string(o, 123, 0.26, 0.7, 0.28); boom(o, 0.6, 0.4, 0.28); },
      4: o => { string(o, 82, 0.34, 0.6); [330, 392, 440, 494, 587, 494, 440, 392, 587, 659, 784].forEach((f, i) => { string(o, f, 0.12, 0.26, 0.6 + i * 0.27); T(o, { f: 82, to: 55, d: 0.12, v: 0.4, at: 0.6 + i * 0.27 }); }); },
      hit: o => { string(o, 247, 0.12, 0.09); Z(o, { f: 1900, to: 600, d: 0.06, v: 0.26 }); }, pulse: o => { T(o, { f: 98, to: 82, d: 0.3, v: 0.22, type: 'sawtooth' }); T(o, { f: 392, d: 0.25, v: 0.08 }); },
    },
    // 15: carne que estica e estala
    character15: {
      0: o => { Z(o, { f: 700, to: 2200, d: 0.12, v: 0.24, q: 1.4 }); T(o, { f: 170, to: 330, d: 0.1, v: 0.14, fm: 60, fr: 32 }); }, 1: o => { T(o, { f: 120, to: 420, d: 0.5, v: 0.22, fm: 90, fr: 18 }); Z(o, { f: 380, to: 1400, d: 0.6, v: 0.28, q: 2 }); },
      2: o => many(3, 0.12, (t, i) => { T(o, { f: 240 + i * 60, to: 700 + i * 90, d: 0.16, v: 0.2, at: 0.28 + t, fm: 120, fr: 40 }); Z(o, { f: 900, to: 300, d: 0.1, v: 0.24, at: 0.28 + t }); }), 3: o => { T(o, { f: 90, to: 300, d: 0.17, v: 0.3, fm: 50, fr: 24 }); air(o, 1200, 5200, 0.14, 0.24, 0.12); },
      4: o => { many(7, 0.075, (t, i) => crack(o, 0.18 + i * 0.03, t)); T(o, { f: 55, to: 165, d: 0.7, v: 0.5, a: 0.3, type: 'sawtooth', fm: 22, fr: 17 }); boom(o, 0.8, 0.6, 0.56); T(o, { f: 660, to: 330, d: 0.6, v: 0.14, at: 0.6, fm: 90, fr: 9 }); },
      hit: o => { Z(o, { f: 800, to: 240, d: 0.09, v: 0.42, type: 'lowpass' }); T(o, { f: 190, to: 70, d: 0.09, v: 0.35 }); }, pop: o => { T(o, { f: 420, to: 90, d: 0.12, v: 0.4 }); Z(o, { f: 1600, to: 300, d: 0.18, v: 0.45 }); }, touch: o => { T(o, { f: 1200, to: 140, d: 0.4, v: 0.24, fm: 160, fr: 28 }); boom(o, 0.5, 0.3); },
    },
    // 16: borbulha, rugido e pedra quente
    character16: {
      0: o => { Z(o, { f: 900, to: 2800, d: 0.12, v: 0.28, q: 0.8 }); T(o, { f: 150, to: 80, d: 0.12, v: 0.3 }); }, 1: o => { boom(o, 0.7, 0.4); air(o, 300, 2600, 0.6, 0.35); }, 2: o => { boom(o, 0.6, 0.4, 0.24, 90); many(5, 0.07, (t, i) => T(o, { f: 180 + (i * 90) % 200, to: 420, d: 0.06, v: 0.13, at: 0.4 + t })); },
      3: o => { Z(o, { f: 260, to: 1100, d: 1.05, v: 0.5, at: 0.15, type: 'lowpass' }); air(o, 700, 2400, 0.95, 0.26, 0.18); T(o, { f: 62, d: 1, v: 0.35, at: 0.15, fm: 14, fr: 22 }); }, 4: o => { T(o, { f: 40, to: 110, d: 1.3, v: 0.6, a: 0.9, type: 'sawtooth', fm: 8, fr: 13 }); air(o, 200, 1600, 1.4, 0.4, 0, 0.7); T(o, { f: 900, to: 220, d: 0.8, v: 0.12, at: 0.6 }); },
      hit: o => { Z(o, { f: 1400, to: 300, d: 0.12, v: 0.4 }); T(o, { f: 120, to: 50, d: 0.1, v: 0.4 }); }, land: o => { boom(o, 0.95, 0.6); many(5, 0.05, t => crack(o, 0.16, t)); }, impact: o => { boom(o, 1, 1.1, 0, 95); Z(o, { f: 5000, to: 200, d: 0.8, v: 0.55, q: 0.4 }); many(8, 0.07, t => crack(o, 0.18, 0.05 + t)); },
    },
    // 17: madeira que range e folhas
    character17: {
      0: o => { T(o, { f: 130, to: 210, d: 0.1, v: 0.24, type: 'triangle', fm: 40, fr: 44 }); Z(o, { f: 600, to: 1800, d: 0.12, v: 0.24 }); }, 1: o => { many(5, 0.06, (t, i) => T(o, { f: 90 + i * 14, to: 60, d: 0.1, v: 0.35, at: t, type: 'square' })); air(o, 300, 1500, 0.36, 0.28); }, 2: o => { T(o, { f: 70, to: 160, d: 0.5, v: 0.3, type: 'sawtooth', fm: 30, fr: 31 }); many(6, 0.06, t => crack(o, 0.1, 0.1 + t)); },
      3: o => { [523, 659, 784, 1047].forEach((f, i) => T(o, { f, d: 0.8, v: 0.09, a: 0.05, at: 0.2 + i * 0.07 })); air(o, 2400, 6500, 0.9, 0.16, 0.2); }, 4: o => { T(o, { f: 110, to: 440, d: 0.95, v: 0.24, a: 0.7, type: 'triangle' }); air(o, 1500, 5200, 0.9, 0.16, 0, 3); T(o, { f: 220, to: 233, d: 2.4, v: 0.26, at: 0.95, type: 'sawtooth', fm: 6, fr: 24 }); Z(o, { f: 1800, to: 2600, d: 2.3, v: 0.22, at: 0.95 }); },
      hit: o => { T(o, { f: 210, to: 90, d: 0.09, v: 0.42, type: 'triangle' }); crack(o, 0.2); }, sprout: o => { boom(o, 0.7, 0.35); many(5, 0.03, t => crack(o, 0.24, t)); },
    },
    // 18: água sob pressão e mergulhos
    character18: {
      0: o => { Z(o, { f: 1500, to: 4200, d: 0.12, v: 0.3, q: 1.2 }); T(o, { f: 260, to: 640, d: 0.08, v: 0.18 }); }, 1: o => { Z(o, { f: 300, to: 1500, d: 0.55, v: 0.42, q: 0.8 }); many(6, 0.07, (t, i) => T(o, { f: 220 + (i * 97) % 240, to: 560, d: 0.07, v: 0.12, at: t })); }, 2: o => many(6, 0.055, (t, i) => { T(o, { f: 300 + i * 50, to: 760 + i * 60, d: 0.09, v: 0.16, at: 0.24 + t }); Z(o, { f: 1200, to: 3000, d: 0.08, v: 0.2, at: 0.24 + t }); }),
      3: o => { Z(o, { f: 260, to: 800, d: 1.5, v: 0.4, type: 'lowpass', a: 0.2 }); T(o, { f: 160, to: 60, d: 1.2, v: 0.34, fm: 40, fr: 5 }); }, 4: o => { Z(o, { f: 140, to: 1300, d: 1.8, v: 0.75, a: 0.8, type: 'lowpass' }); T(o, { f: 38, to: 66, d: 1.8, v: 0.65, a: 0.7 }); air(o, 1400, 5000, 1.2, 0.3, 0.85, 0.7); },
      hit: o => { Z(o, { f: 1300, to: 500, d: 0.12, v: 0.4, q: 1.1 }); T(o, { f: 500, to: 200, d: 0.07, v: 0.18 }); },
    },
    // 19: machado pesado, asas e grasnado
    character19: {
      0: o => { Z(o, { f: 260, to: 1500, d: 0.2, v: 0.38, q: 0.9 }); T(o, { f: 1500, to: 1150, d: 0.18, v: 0.06, at: 0.05, type: 'triangle' }); }, 1: o => many(4, 0.09, t => Z(o, { f: 380, to: 1100, d: 0.09, v: 0.34, at: t })), 2: o => { caw(o, 0.2); many(3, 0.08, t => Z(o, { f: 500, to: 1200, d: 0.07, v: 0.22, at: 0.12 + t })); }, 3: o => { [1319, 1760].forEach((f, i) => bell(o, f, 0.1, 0.35, i * 0.08)); },
      4: o => { many(9, 0.17, (t, i) => caw(o, 0.12 + (i % 3) * 0.02, t + (i * 0.037) % 0.09, 0.85 + (i * 0.23) % 0.4)); Z(o, { f: 300, to: 1300, d: 1.7, v: 0.42, a: 0.5 }); T(o, { f: 73, to: 110, d: 1.3, v: 0.4, a: 0.5, type: 'triangle' }); },
      hit: o => { Z(o, { f: 2400, to: 380, d: 0.1, v: 0.45 }); T(o, { f: 140, to: 48, d: 0.14, v: 0.55 }); T(o, { f: 1900, to: 1500, d: 0.12, v: 0.07, type: 'triangle' }); }, mark: o => { many(4, 0.05, (t, i) => bell(o, 1568 + i * 262, 0.09, 0.22, t)); T(o, { f: 196, to: 98, d: 0.3, v: 0.3 }); },
    },
    // 20: cortes secos, silêncio e fogo
    character20: {
      0: o => { cut(o, 0.26); cut(o, 0.14, 0.03); }, 1: o => { T(o, { f: 60, to: 120, d: 0.24, v: 0.5 }); air(o, 900, 5200, 0.22, 0.24); }, 2: o => { air(o, 1000, 200, 0.3, 0.12); cut(o, 0.5, 0.32); T(o, { f: 2100, to: 120, d: 0.3, v: 0.2, at: 0.33, type: 'sawtooth' }); boom(o, 0.6, 0.35, 0.36); }, 3: o => { air(o, 240, 1700, 0.5, 0.38, 0, 0.8); T(o, { f: 110, to: 330, d: 0.48, v: 0.22, a: 0.35, type: 'sawtooth' }); Z(o, { f: 900, to: 5000, d: 0.35, v: 0.5, at: 0.5, q: 0.7 }); },
      4: o => { T(o, { f: 49, d: 1.9, v: 0.6, a: 0.4, fm: 6, fr: 4 }); bell(o, 147, 0.28, 1.6, 0.8); many(14, 0.09, (t, i) => cut(o, 0.12 + (i % 3) * 0.05, 0.85 + t)); }, hit: o => { cut(o, 0.34); T(o, { f: 180, to: 60, d: 0.08, v: 0.4 }); }, sever: o => { cut(o, 0.55); cut(o, 0.4, 0.06); boom(o, 0.8, 0.5, 0.05); },
    },
    // 21: obturador, película correndo e pancadas curtas
    character21: {
      0: o => { Z(o, { f: 1400, to: 3200, d: 0.06, v: 0.26 }); click(o, 0.12); }, 1: o => { many(4, 0.028, t => click(o, 0.16, t)); air(o, 900, 7000, 0.15, 0.32); }, 2: o => { click(o, 0.3); click(o, 0.24, 0.06); T(o, { f: 1760, to: 1740, d: 0.35, v: 0.07, at: 0.1 }); }, 3: o => { many(14, 0.03, (t, i) => click(o, 0.08 + i * 0.008, t * (1 - i * 0.02))); T(o, { f: 220, to: 880, d: 0.45, v: 0.18, type: 'sawtooth' }); },
      4: o => { many(18, 0.024, (t, i) => click(o, 0.08 + i * 0.006, t)); air(o, 500, 6000, 0.45, 0.3); T(o, { f: 110, to: 330, d: 0.45, v: 0.3, a: 0.3, type: 'sawtooth' }); }, hit: o => { T(o, { f: 260, to: 80, d: 0.07, v: 0.45 }); Z(o, { f: 2400, to: 700, d: 0.05, v: 0.34 }); }, strike: o => { click(o, 0.22); T(o, { f: 200, to: 60, d: 0.08, v: 0.5 }); Z(o, { f: 2000, to: 500, d: 0.06, v: 0.36 }); }, last: o => { boom(o, 1, 0.55); click(o, 0.4); T(o, { f: 1200, to: 200, d: 0.25, v: 0.2, type: 'sawtooth' }); },
    },
    // 22: cristal e vento gelado
    character22: {
      0: o => { ice(o, 0.08, 0, 3); air(o, 3600, 7600, 0.08, 0.16, 0, 2); }, 1: o => { Z(o, { f: 4200, to: 7600, d: 0.4, v: 0.18, q: 3 }); ice(o, 0.05, 0.06, 6); }, 2: o => { T(o, { f: 330, to: 660, d: 0.4, v: 0.12 }); ice(o, 0.06, 0.12, 5); }, 3: o => { Z(o, { f: 1600, to: 3200, d: 1.1, v: 0.32, at: 0.14, a: 0.12, q: 0.8 }); many(5, 0.18, (t, i) => ice(o, 0.05, 0.2 + t, 3)); },
      4: o => { [196, 294, 440, 587].forEach((f, i) => T(o, { f, d: 1.7, v: 0.1, a: 0.3, at: i * 0.1, fm: 3, fr: 5 })); Z(o, { f: 900, to: 4200, d: 1.4, v: 0.26, a: 0.7 }); ice(o, 0.1, 0.72, 12); boom(o, 0.6, 0.5, 0.7); }, hit: o => { ice(o, 0.11, 0, 3); Z(o, { f: 5200, to: 1800, d: 0.06, v: 0.28 }); }, bloom: o => { ice(o, 0.12, 0, 8); boom(o, 0.45, 0.3); }, shatter: o => { ice(o, 0.16, 0, 16); Z(o, { f: 7600, to: 900, d: 0.5, v: 0.6, q: 0.5 }); boom(o, 0.8, 0.5); },
    },
    // 23: metais de palco, plateia e purpurina
    character23: {
      0: o => { T(o, { f: 880, to: 1175, d: 0.1, v: 0.12, type: 'triangle' }); T(o, { f: 1760, d: 0.1, v: 0.05, at: 0.03 }); }, 1: o => { [523, 659, 784, 1047].forEach((f, i) => T(o, { f, d: 0.16, v: 0.12, at: i * 0.05, type: 'triangle' })); air(o, 500, 2600, 0.4, 0.2); }, 2: o => { T(o, { f: 440, to: 880, d: 0.4, v: 0.14, fm: 14, fr: 7 }); T(o, { f: 554, to: 1109, d: 0.4, v: 0.1, fm: 14, fr: 7 }); },
      3: o => { brass(o, [392, 494, 587], 0.16, 0.5, 0.2); T(o, { f: 98, to: 80, d: 0.25, v: 0.45, at: 0.36 }); }, 4: o => { brass(o, [392, 494, 587], 0.13, 0.2); brass(o, [440, 554, 659], 0.13, 0.2, 0.18); brass(o, [523, 659, 784, 1047], 0.15, 1.1, 0.4); boom(o, 0.6, 0.4, 0.42); Z(o, { f: 2000, to: 3400, d: 1.5, v: 0.2, at: 0.45, a: 0.3, q: 0.5 }); },
      hit: o => { T(o, { f: 1319, to: 1047, d: 0.09, v: 0.16, type: 'triangle' }); T(o, { f: 180, to: 90, d: 0.07, v: 0.24 }); }, charm: o => { many(5, 0.045, (t, i) => T(o, { f: 880 * 1.19 ** i, d: 0.2, v: 0.11, at: t })); }, gift: o => { T(o, { f: 784, d: 0.25, v: 0.1 }); T(o, { f: 1175, d: 0.35, v: 0.1, at: 0.07 }); },
    },
    // 24: canhão de energia, sempre grave
    character24: {
      0: o => { T(o, { f: 420, to: 70, d: 0.18, v: 0.5 }); Z(o, { f: 2600, to: 500, d: 0.14, v: 0.34 }); }, 1: o => { boom(o, 0.75, 0.4); air(o, 700, 3200, 0.3, 0.3); }, 2: o => many(4, 0.05, (t, i) => { T(o, { f: 600 - i * 50, to: 180, d: 0.14, v: 0.22, at: 0.22 + t }); Z(o, { f: 2200, to: 900, d: 0.08, v: 0.18, at: 0.22 + t }); }), 3: o => { T(o, { f: 90, to: 720, d: 0.58, v: 0.26, a: 0.45, type: 'sawtooth' }); boom(o, 1, 0.8, 0.6, 140); T(o, { f: 1300, to: 90, d: 0.5, v: 0.3, at: 0.6, type: 'sawtooth' }); },
      4: o => { T(o, { f: 55, to: 440, d: 1, v: 0.34, a: 0.8, type: 'sawtooth', fm: 10, fr: 19 }); boom(o, 0.95, 0.6, 1); T(o, { f: 98, to: 92, d: 2.2, v: 0.5, at: 1, type: 'sawtooth', fm: 12, fr: 31 }); Z(o, { f: 700, to: 1100, d: 2.2, v: 0.5, at: 1, type: 'lowpass' }); }, hit: o => { T(o, { f: 260, to: 50, d: 0.14, v: 0.55 }); Z(o, { f: 2200, to: 400, d: 0.1, v: 0.4 }); }, blast: o => boom(o, 0.8, 0.45, 0, 150),
    },
    // 25: madeira batendo em madeira, sala vazia
    character25: {
      0: o => { Z(o, { f: 300, to: 1300, d: 0.17, v: 0.32 }); }, 1: o => { air(o, 400, 1500, 0.4, 0.28); T(o, { f: 196, to: 294, d: 0.3, v: 0.12, type: 'triangle' }); }, 2: o => { T(o, { f: 740, to: 370, d: 0.2, v: 0.16, type: 'square' }); knock(o, 0.3, 0.17); }, 3: o => { T(o, { f: 73, to: 98, d: 0.7, v: 0.35, a: 0.5 }); air(o, 1800, 300, 0.55, 0.2, 0.15); }, 4: o => { [0.12, 0.36, 0.8].forEach((t, i) => knock(o, 0.45 + i * 0.15, t)); [110, 165, 220, 277].forEach(f => T(o, { f, d: 1.8, v: 0.1, a: 0.4, at: 0.4, type: 'triangle' })); },
      hit: o => { knock(o, 0.45); }, land: o => { knock(o, 0.7); boom(o, 0.7, 0.4); }, verdict: o => { knock(o, 1); knock(o, 0.3, 0.16); boom(o, 0.95, 0.7); bell(o, 110, 0.2, 1.2); },
    },
    // 26: massa enorme em pouco espaço
    character26: {
      0: o => { Z(o, { f: 420, to: 1600, d: 0.14, v: 0.3 }); T(o, { f: 82, to: 60, d: 0.14, v: 0.35 }); }, 1: o => { air(o, 500, 6000, 0.34, 0.3); T(o, { f: 220, to: 880, d: 0.32, v: 0.16, type: 'triangle' }); boom(o, 0.4, 0.25); }, 2: o => { T(o, { f: 330, to: 55, d: 0.3, v: 0.5 }); boom(o, 0.6, 0.45, 0.14, 80); T(o, { f: 1319, d: 0.4, v: 0.07, at: 0.15 }); }, 3: o => { T(o, { f: 150, to: 500, d: 0.24, v: 0.2, fm: 60, fr: 24 }); boom(o, 0.7, 0.3, 0.27); Z(o, { f: 900, to: 3000, d: 0.2, v: 0.3, at: 0.27 }); },
      4: o => { T(o, { f: 180, to: 24, d: 2.2, v: 0.7, a: 0.5, fm: 6, fr: 7 }); Z(o, { f: 5200, to: 160, d: 2.2, v: 0.4, a: 1.4, q: 1.2 }); T(o, { f: 880, to: 110, d: 2.1, v: 0.1, a: 1 }); }, hit: o => { T(o, { f: 130, to: 34, d: 0.2, v: 0.75 }); Z(o, { f: 1300, to: 240, d: 0.09, v: 0.45 }); }, nova: o => { boom(o, 1, 1.3, 0.02, 90); Z(o, { f: 9000, to: 160, d: 1.1, v: 0.7, q: 0.4 }); [523, 784, 1047].forEach((f, i) => T(o, { f, to: f / 2, d: 1.2, v: 0.08, at: 0.1 + i * 0.04 })); },
    },
    // 27: vidro e tecido puxado
    character27: {
      0: o => { T(o, { f: 1700, to: 2300, d: 0.09, v: 0.1 }); Z(o, { f: 5200, to: 8200, d: 0.08, v: 0.18, q: 3 }); }, 1: o => { T(o, { f: 294, to: 880, d: 0.6, v: 0.14, a: 0.15 }); air(o, 600, 3200, 0.7, 0.24); }, 2: o => { T(o, { f: 1175, to: 1568, d: 0.35, v: 0.12 }); T(o, { f: 2349, to: 3136, d: 0.3, v: 0.06 }); air(o, 2000, 6800, 0.3, 0.16, 0, 3); }, 3: o => { T(o, { f: 90, to: 480, d: 0.4, v: 0.35, fm: 20, fr: 9 }); air(o, 300, 2600, 0.45, 0.34); boom(o, 0.75, 0.5, 0.86); },
      4: o => { T(o, { f: 98, to: 784, d: 0.74, v: 0.24, a: 0.6 }); ice(o, 0.05, 0.35, 8); boom(o, 1, 0.8, 0.76, 140); ice(o, 0.14, 0.78, 18); Z(o, { f: 8800, to: 600, d: 0.8, v: 0.6, at: 0.76, q: 0.4 }); }, hit: o => { ice(o, 0.1, 0, 2); T(o, { f: 320, to: 110, d: 0.08, v: 0.32 }); }, slam: o => { boom(o, 0.7, 0.35); ice(o, 0.08, 0, 5); },
    },
    // 28: aço sem brilho nenhum
    character28: {
      0: o => { Z(o, { f: 2200, to: 7000, d: 0.09, v: 0.26, q: 1.6 }); T(o, { f: 3100, to: 2300, d: 0.05, v: 0.05, type: 'triangle' }); }, 1: o => { Z(o, { f: 1400, to: 200, d: 0.35, v: 0.2 }); T(o, { f: 75, to: 45, d: 0.35, v: 0.35 }); }, 2: o => { many(8, 0.045, (t, i) => T(o, { f: 1500 + (i * 370) % 900, to: 1100, d: 0.04, v: 0.12, at: 0.16 + t, type: 'square' })); air(o, 700, 2600, 0.4, 0.24, 0.16); }, 3: o => { air(o, 400, 6500, 0.2, 0.3); cut(o, 0.44, 0.17); T(o, { f: 700, to: 60, d: 0.35, v: 0.3, at: 0.18, fm: 200, fr: 60 }); },
      4: o => { many(4, 0.1, (t, i) => T(o, { f: 58, to: 40, d: 0.12, v: 0.4 + i * 0.12, at: t })); boom(o, 0.9, 0.6, 0.42); T(o, { f: 82, to: 123, d: 0.8, v: 0.24, at: 0.44, type: 'sawtooth', fm: 9, fr: 13 }); cut(o, 0.4, 0.46); }, hit: o => { cut(o, 0.3); T(o, { f: 170, to: 55, d: 0.09, v: 0.5 }); },
    },
    // 29: água funda, bolhas e um sino que treme
    character29: {
      0: o => { T(o, { f: 620, to: 1240, d: 0.12, v: 0.12, fm: 60, fr: 24 }); air(o, 1400, 3600, 0.1, 0.14); }, 1: o => { bubbles(o, 0.12, 0, 7); T(o, { f: 330, to: 494, d: 0.6, v: 0.13, a: 0.1, fm: 8, fr: 6 }); air(o, 300, 1200, 0.6, 0.22); }, 2: o => { bell(o, 740, 0.1, 0.9, 0.18); bubbles(o, 0.09, 0.15, 5); }, 3: o => { Z(o, { f: 400, to: 1900, d: 0.3, v: 0.32, at: 0.22, q: 1.6 }); T(o, { f: 180, to: 420, d: 0.26, v: 0.24, at: 0.22, fm: 70, fr: 30 }); },
      4: o => { T(o, { f: 82, to: 110, d: 2, v: 0.4, a: 0.7, fm: 5, fr: 4 }); [370, 494, 740].forEach((f, i) => bell(o, f, 0.12, 1.5, 0.6 + i * 0.14)); bubbles(o, 0.1, 0.3, 14); air(o, 200, 1400, 1.2, 0.28, 0.5); }, hit: o => { T(o, { f: 900, to: 380, d: 0.1, v: 0.18, fm: 90, fr: 34 }); Z(o, { f: 1500, to: 500, d: 0.07, v: 0.26 }); }, pulse: o => { bell(o, 740, 0.05, 0.5); bubbles(o, 0.05, 0, 3); },
    },
    // 30: servo, pistão e canhão pequeno
    character30: {
      0: o => many(3, 0.07, t => { Z(o, { f: 2600, to: 500, d: 0.07, v: 0.28, at: t, a: 0.001 }); T(o, { f: 420, to: 120, d: 0.07, v: 0.24, at: t, type: 'square' }); }), 1: o => { air(o, 300, 2400, 0.55, 0.42); T(o, { f: 70, to: 180, d: 0.5, v: 0.4, type: 'sawtooth' }); }, 2: o => { servo(o, 240, 700, 0.16, 0.14); many(5, 0.16, t => cut(o, 0.2, 0.15 + t)); }, 3: o => { servo(o, 180, 500, 0.18, 0.16); boom(o, 0.6, 0.3, 0.2, 140); air(o, 500, 2800, 0.45, 0.3, 0.2); },
      4: o => { many(4, 0.17, (t, i) => { servo(o, 140 + i * 40, 320 + i * 60, 0.14, 0.18, t); knock(o, 0.35 + i * 0.1, t + 0.13); }); boom(o, 1, 0.8, 0.8, 90); T(o, { f: 55, d: 1.2, v: 0.4, at: 0.8, type: 'sawtooth', fm: 4, fr: 12 }); }, hit: o => { Z(o, { f: 2200, to: 500, d: 0.06, v: 0.34 }); T(o, { f: 260, to: 90, d: 0.07, v: 0.32, type: 'square' }); }, land: o => { boom(o, 0.9, 0.5); knock(o, 0.4, 0.03); },
    },
    // 31: descarga elétrica e metal girando
    character31: {
      0: o => { Z(o, { f: 900, to: 3600, d: 0.13, v: 0.26, q: 1.3 }); zap(o, 0.12, 0.06); }, 1: o => { zap(o, 0.32, 0, 0.2); air(o, 900, 6000, 0.22, 0.3); }, 2: o => { T(o, { f: 160, to: 900, d: 0.24, v: 0.14, type: 'sawtooth' }); zap(o, 0.18, 0.05, 0.18); }, 3: o => { knock(o, 0.6, 0.22); bell(o, 392, 0.12, 0.6, 0.23); zap(o, 0.24, 0.25, 0.25); },
      4: o => { T(o, { f: 55, to: 440, d: 0.6, v: 0.3, a: 0.4, type: 'sawtooth', fm: 20, fr: 30 }); many(7, 0.08, (t, i) => zap(o, 0.1 + i * 0.02, t, 0.08)); thunderclap(o, 0.9, 0.58); }, hit: o => { zap(o, 0.24, 0, 0.09); T(o, { f: 240, to: 90, d: 0.08, v: 0.34, type: 'triangle' }); }, strike: o => { thunderclap(o, 1); zap(o, 0.35, 0, 0.16); }, pulse: o => { zap(o, 0.16, 0, 0.14); bell(o, 392, 0.05, 0.4); },
    },
    // 32: pancada surda e costura esticando
    character32: {
      0: o => { Z(o, { f: 380, to: 1300, d: 0.14, v: 0.3 }); T(o, { f: 110, to: 72, d: 0.13, v: 0.26 }); }, 1: o => { air(o, 280, 1600, 0.36, 0.36); T(o, { f: 85, to: 60, d: 0.35, v: 0.4 }); }, 2: o => { T(o, { f: 523, to: 784, d: 0.12, v: 0.14, type: 'triangle', at: 0.2 }); T(o, { f: 659, to: 988, d: 0.14, v: 0.14, type: 'triangle', at: 0.34 }); Z(o, { f: 700, to: 300, d: 0.12, v: 0.3, at: 0.24, type: 'lowpass' }); }, 3: o => { boom(o, 0.5, 0.35, 0.3, 100); [392, 523, 659].forEach((f, i) => T(o, { f, d: 0.4, v: 0.1, at: 0.32 + i * 0.07, type: 'triangle' })); },
      4: o => { [392, 494, 587, 784].forEach((f, i) => { T(o, { f, to: f * 1.4, d: 0.16, v: 0.16, at: 0.5 + i * 0.14, type: 'triangle' }); Z(o, { f: 600, to: 260, d: 0.12, v: 0.34, at: 0.54 + i * 0.14, type: 'lowpass' }); }); T(o, { f: 98, to: 147, d: 0.6, v: 0.3, a: 0.4 }); }, hit: o => { T(o, { f: 140, to: 46, d: 0.15, v: 0.66 }); Z(o, { f: 900, to: 240, d: 0.1, v: 0.4, type: 'lowpass' }); }, punch: o => { Z(o, { f: 800, to: 260, d: 0.09, v: 0.34, type: 'lowpass' }); T(o, { f: 320, to: 180, d: 0.08, v: 0.18, type: 'triangle' }); }, pulse: o => { [523, 659].forEach((f, i) => T(o, { f, d: 0.25, v: 0.06, at: i * 0.05, type: 'triangle' })); },
    },
    // 33: estalo de tambor e tiro seco
    character33: {
      0: o => gun(o, 0.6), 1: o => { air(o, 700, 2600, 0.24, 0.22); many(6, 0.045, t => click(o, 0.2, 0.08 + t)); click(o, 0.4, 0.4); }, 2: o => { T(o, { f: 880, to: 1760, d: 0.5, v: 0.08, a: 0.3 }); T(o, { f: 1320, to: 2640, d: 0.5, v: 0.04, a: 0.3 }); click(o, 0.36, 0.42); gun(o, 1, 0.6); boom(o, 0.6, 0.6, 0.6, 110); }, 3: o => { gun(o, 0.6, 0.14); T(o, { f: 1500, to: 500, d: 0.16, v: 0.1, at: 0.18 }); },
      4: o => { many(8, 0.04, t => click(o, 0.24, t)); click(o, 0.5, 0.38); T(o, { f: 110, to: 98, d: 1.8, v: 0.16, a: 0.4, type: 'triangle' }); }, hit: o => { Z(o, { f: 2800, to: 700, d: 0.05, v: 0.36, a: 0.001 }); T(o, { f: 380, to: 130, d: 0.06, v: 0.32, type: 'square' }); }, shot: o => gun(o, 0.75), last: o => { gun(o, 1); boom(o, 0.9, 0.8, 0, 100); },
    },
    // 34: aço fino, respiração e silêncio antes do corte
    character34: {
      0: o => { air(o, 1500, 6400, 0.12, 0.26, 0, 1.8); T(o, { f: 2700, to: 2200, d: 0.1, v: 0.05, type: 'triangle' }); }, 1: o => { air(o, 800, 4800, 0.22, 0.3); cut(o, 0.24, 0.12); }, 2: o => { T(o, { f: 587, d: 0.9, v: 0.09, a: 0.08 }); T(o, { f: 880, d: 0.8, v: 0.05, a: 0.1 }); air(o, 2400, 900, 0.4, 0.14); }, 3: o => { air(o, 900, 5600, 0.26, 0.34, 0.16, 1.6); T(o, { f: 1760, to: 1175, d: 0.35, v: 0.1, at: 0.2 }); },
      4: o => { air(o, 500, 260, 0.7, 0.14); T(o, { f: 294, d: 0.75, v: 0.1, a: 0.5 }); click(o, 0.3, 0.62); air(o, 1200, 9000, 0.16, 0.5, 0.8, 1.4); T(o, { f: 3520, to: 3300, d: 0.9, v: 0.05, at: 0.84 }); }, hit: o => { cut(o, 0.3); T(o, { f: 200, to: 80, d: 0.07, v: 0.34 }); }, cut: o => { cut(o, 0.42); T(o, { f: 1760, to: 1480, d: 0.2, v: 0.1 }); }, final: o => { cut(o, 0.6); boom(o, 0.85, 0.7); bell(o, 1175, 0.12, 1); },
    },
    // 35: relógio de ponto, batida exata
    character35: {
      0: o => { Z(o, { f: 500, to: 1900, d: 0.13, v: 0.3 }); T(o, { f: 170, to: 120, d: 0.1, v: 0.16, type: 'triangle' }); }, 1: o => { air(o, 400, 2200, 0.28, 0.32); click(o, 0.3); click(o, 0.3, 0.12); }, 2: o => { knock(o, 0.7, 0.24); boom(o, 0.6, 0.35, 0.25); }, 3: o => { [494, 494, 740].forEach((f, i) => T(o, { f, d: 0.07, v: 0.14, at: i * 0.07, type: 'square' })); air(o, 500, 2600, 0.16, 0.3, 0.14); },
      4: o => { many(8, 0.075, (t, i) => click(o, 0.2 + i * 0.03, t)); bell(o, 587, 0.2, 1.4, 0.6); bell(o, 440, 0.16, 1.4, 0.72); boom(o, 0.8, 0.6, 0.6); T(o, { f: 73, to: 147, d: 0.8, v: 0.3, at: 0.6, type: 'sawtooth' }); }, hit: o => { knock(o, 0.5); T(o, { f: 130, to: 50, d: 0.12, v: 0.5 }); }, rise: o => { boom(o, 0.85, 0.5); many(6, 0.035, t => crack(o, 0.2, t)); }, mark: o => { knock(o, 0.8); bell(o, 988, 0.14, 0.5); },
    },
    // 36: corda no ar, tambor de mão
    character36: {
      0: o => { air(o, 500, 3400, 0.18, 0.3); crack(o, 0.26, 0.15); drum(o, 0.2, 0.02); }, 1: o => { drum(o, 0.4); drum(o, 0.28, 0.1, 1.4); air(o, 500, 1800, 0.22, 0.24); }, 2: o => { many(3, 0.09, t => air(o, 600, 1800, 0.09, 0.22, t)); air(o, 700, 3800, 0.3, 0.34, 0.26); }, 3: o => { many(4, 0.18, (t, i) => { air(o, 500, 2200, 0.16, 0.3, 0.12 + t); drum(o, 0.4, 0.12 + t, i % 2 ? 1.5 : 1); }); },
      4: o => { many(12, 0.15, (t, i) => { drum(o, 0.42, 0.42 + t, [1, 1.5, 1, 2][i % 4]); if (i % 2 === 0) air(o, 400, 2000, 0.26, 0.26, 0.42 + t); }); boom(o, 0.6, 0.5, 0.42); }, hit: o => { crack(o, 0.34); T(o, { f: 200, to: 80, d: 0.09, v: 0.4 }); },
    },
    // 37: vento e apito de palha
    character37: {
      0: o => { air(o, 700, 3800, 0.2, 0.3, 0, 1.6); T(o, { f: 1047, to: 784, d: 0.14, v: 0.06 }); }, 1: o => { air(o, 300, 2400, 0.8, 0.4); [659, 784, 988].forEach((f, i) => T(o, { f, d: 0.2, v: 0.09, at: i * 0.08, type: 'triangle' })); }, 2: o => { air(o, 260, 1900, 0.55, 0.6, 0.18, 0.7); T(o, { f: 196, to: 330, d: 0.4, v: 0.14, at: 0.2 }); }, 3: o => { [988, 1319, 1568].forEach((f, i) => T(o, { f, d: 0.5, v: 0.08, a: 0.02, at: 0.22 + i * 0.09 })); caw(o, 0.06, 0.24, 1.7); },
      4: o => { air(o, 200, 1500, 0.6, 0.34, 0, 0.8); many(5, 0.05, t => air(o, 600, 5200, 0.42, 0.34, 0.58 + t, 1.4)); T(o, { f: 147, to: 294, d: 0.9, v: 0.24, at: 0.5 }); }, hit: o => { air(o, 2600, 900, 0.1, 0.34); T(o, { f: 420, to: 190, d: 0.07, v: 0.26, type: 'triangle' }); }, mark: o => T(o, { f: 1568, to: 1319, d: 0.2, v: 0.08, type: 'triangle' }),
    },
    // 38: papel, caixa registradora e coisas pesadas
    character38: {
      0: o => many(3, 0.025, (t, i) => Z(o, { f: 4200 + i * 700, to: 7600, d: 0.07, v: 0.2, at: t, q: 1.8 })), 1: o => { register(o, 0.16); air(o, 400, 2400, 0.4, 0.26); }, 2: o => { register(o, 0.2); air(o, 2400, 300, 0.6, 0.24, 0.2); }, 3: o => { register(o, 0.12); bubbles(o, 0.11, 0.3, 12); air(o, 500, 1300, 1, 0.24, 0.3); }, 4: o => { many(5, 0.13, (t, i) => register(o, 0.1 + i * 0.03, t)); air(o, 3000, 260, 2.6, 0.26, 0.6); T(o, { f: 65, to: 98, d: 2.4, v: 0.3, a: 1.2, at: 0.5 }); },
      hit: o => { Z(o, { f: 5200, to: 1600, d: 0.06, v: 0.3 }); T(o, { f: 300, to: 140, d: 0.06, v: 0.24, type: 'triangle' }); }, crash: o => { boom(o, 0.75, 0.45); many(4, 0.03, t => crack(o, 0.22, t)); knock(o, 0.5); }, house: o => { boom(o, 1, 1.2, 0, 85); many(12, 0.05, (t, i) => { crack(o, 0.3 - i * 0.015, t); knock(o, 0.4 - i * 0.02, t + 0.02); }); },
    },
    // 39: estouro abafado e carne que cresce
    character39: {
      0: o => { air(o, 500, 2000, 0.12, 0.26); T(o, { f: 300, to: 190, d: 0.07, v: 0.18, type: 'square' }); }, 1: o => { boom(o, 0.8, 0.4, 0, 140); air(o, 400, 2200, 0.4, 0.28); }, 2: o => { T(o, { f: 260, to: 90, d: 0.14, v: 0.26, fm: 80, fr: 30 }); air(o, 400, 1800, 0.3, 0.26, 0.2); }, 3: o => { T(o, { f: 110, to: 330, d: 0.9, v: 0.26, a: 0.2, fm: 40, fr: 14 }); many(7, 0.12, t => Z(o, { f: 500, to: 1300, d: 0.1, v: 0.22, at: t, q: 2 })); [392, 494, 587].forEach((f, i) => T(o, { f, d: 0.6, v: 0.07, at: 0.4 + i * 0.12 })); },
      4: o => { T(o, { f: 60, to: 240, d: 0.68, v: 0.4, a: 0.5, type: 'sawtooth', fm: 16, fr: 19 }); boom(o, 1, 1.1, 0.7, 120); Z(o, { f: 7000, to: 180, d: 0.9, v: 0.6, at: 0.7, q: 0.4 }); }, hit: o => { Z(o, { f: 1600, to: 260, d: 0.13, v: 0.46, type: 'lowpass' }); T(o, { f: 150, to: 45, d: 0.12, v: 0.5 }); }, land: o => boom(o, 1, 0.6, 0, 130), boom: o => { boom(o, 0.9, 0.6, 0, 140); Z(o, { f: 4200, to: 300, d: 0.3, v: 0.4 }); },
    },
    // 40: gemido de maldição, asas grandes e o ronco da espiral
    character40: {
      0: o => { moan(o, 260, 0.13, 0.16); air(o, 700, 2600, 0.14, 0.22); }, 1: o => { air(o, 240, 1500, 0.8, 0.42, 0, 0.8); many(3, 0.22, (t, i) => air(o, 900, 300, 0.2, 0.2, 0.1 + t)); moan(o, 140, 0.5, 0.16); }, 2: o => { T(o, { f: 70, to: 210, d: 0.4, v: 0.42, a: 0.12, type: 'sawtooth', fm: 26, fr: 21 }); T(o, { f: 180, to: 95, d: 0.9, v: 0.3, at: 0.3, type: 'sawtooth', fm: 40, fr: 17 }); air(o, 300, 2400, 0.9, 0.42, 0.25, 0.7); },
      3: o => { boom(o, 0.4, 0.4, 0.2, 80); many(3, 0.12, (t, i) => moan(o, [190, 250, 150][i], 0.4, 0.15, 0.18 + t)); }, 4: o => { many(9, 0.1, (t, i) => moan(o, 130 + (i * 70) % 230, 0.3, 0.07 + i * 0.008, t)); T(o, { f: 45, to: 190, d: 1, v: 0.42, a: 0.8, type: 'sawtooth', fm: 18, fr: 23 }); boom(o, 1, 0.9, 1, 110); T(o, { f: 74, to: 60, d: 1.9, v: 0.5, at: 1, type: 'sawtooth', fm: 30, fr: 15 }); air(o, 500, 2600, 1.8, 0.42, 1, 0.6); },
      hit: o => { Z(o, { f: 1300, to: 320, d: 0.1, v: 0.38, type: 'lowpass' }); moan(o, 320, 0.09, 0.2); }, bite: o => { crack(o, 0.2); Z(o, { f: 800, to: 240, d: 0.1, v: 0.34, type: 'lowpass' }); moan(o, 210, 0.12, 0.14); },
    },
    // 41: sinos limpos, coro e bater de asas
    character41: {
      0: o => { air(o, 1400, 4200, 0.12, 0.2, 0, 1.6); T(o, { f: 1568, to: 1319, d: 0.16, v: 0.07, type: 'triangle' }); }, 1: o => { many(3, 0.17, (t, i) => air(o, 260, 1500, 0.22, 0.42 - i * 0.08, t, 0.7)); [784, 988, 1175].forEach((f, i) => T(o, { f, d: 0.35, v: 0.07, at: 0.05 + i * 0.07, type: 'triangle' })); }, 2: o => { T(o, { f: 2093, to: 523, d: 0.6, v: 0.09, a: 0.05 }); choir(o, 392, 0.7, 0.05, 0.08); air(o, 5200, 900, 0.55, 0.2, 0.15); },
      3: o => { [659, 880, 1109, 1319].forEach((f, i) => bell(o, f, 0.09, 0.7, 0.08 + i * 0.06)); air(o, 400, 1700, 0.4, 0.26, 0.1, 0.7); }, 4: o => { choir(o, 220, 2.6, 0.09, 0.1); choir(o, 330, 2.3, 0.07, 0.35); T(o, { f: 55, to: 110, d: 0.9, v: 0.34, a: 0.6 }); bell(o, 880, 0.18, 2, 0.8); bell(o, 1320, 0.12, 2, 0.86); boom(o, 0.9, 1, 0.8, 100); air(o, 7000, 500, 1.1, 0.34, 0.5, 0.6); },
      hit: o => { T(o, { f: 1175, to: 880, d: 0.09, v: 0.14, type: 'triangle' }); Z(o, { f: 3200, to: 1200, d: 0.06, v: 0.26 }); T(o, { f: 260, to: 120, d: 0.07, v: 0.26 }); }, strike: o => { boom(o, 0.65, 0.5, 0, 130); bell(o, 1047, 0.18, 1); bell(o, 1568, 0.1, 0.9, 0.03); Z(o, { f: 6200, to: 900, d: 0.35, v: 0.3, q: 0.5 }); }, last: o => { boom(o, 1, 1.1, 0, 95); [523, 784, 1047, 1568].forEach((f, i) => bell(o, f, 0.13, 1.6, i * 0.04)); choir(o, 262, 1.2, 0.07); },
    },
  };
  function choir(o, f, d, v, at = 0) { for (const [k, w] of [[1, 1], [1.26, 0.7], [1.5, 0.8], [2, 0.45]]) T(o, { f: f * k, d, v: v * w, at, a: d * 0.35, type: 'triangle', fm: f * 0.012, fr: 5.4 }); }
  function bubbles(o, v, at = 0, n = 6) { many(n, 0.055, (t, i) => T(o, { f: 380 + (i * 170) % 420, to: 900 + (i * 230) % 600, d: 0.055, v, at: at + t })); }
  function servo(o, f, to, d, v, at = 0) { T(o, { f, to, d, v, at, type: 'sawtooth', fm: 14, fr: 48 }); Z(o, { f: f * 9, to: to * 9, d, v: v * 0.5, at, q: 4 }); }
  function zap(o, v, at = 0, d = 0.1) { T(o, { f: 130, to: 90, d, v, at, type: 'sawtooth', fm: 420, fr: 97 }); Z(o, { f: 5200, to: 2600, d: d * 0.8, v: v * 1.1, at, q: 0.8, a: 0.001 }); }
  function thunderclap(o, v, at = 0) { Z(o, { f: 7000, to: 240, d: 0.5, v: v * 0.7, at, q: 0.3, a: 0.001 }); boom(o, v, 0.9, at, 100); }
  function gun(o, v, at = 0) { Z(o, { f: 5200, to: 420, d: 0.13, v: v * 0.75, at, q: 0.5, a: 0.001 }); T(o, { f: 260, to: 48, d: 0.13, v: v * 0.8, at }); Z(o, { f: 900, to: 220, d: 0.3, v: v * 0.22, at: at + 0.03, type: 'lowpass' }); }
  function drum(o, v, at = 0, k = 1) { T(o, { f: 165 * k, to: 98 * k, d: 0.13, v, at }); Z(o, { f: 900 * k, to: 400 * k, d: 0.03, v: v * 0.6, at, a: 0.001 }); }
  function register(o, v, at = 0) { click(o, v * 1.4, at); bell(o, 1976, v * 0.7, 0.45, at + 0.05); bell(o, 2637, v * 0.4, 0.4, at + 0.08); }
  function caw(o, v, at = 0, k = 1) { T(o, { f: 820 * k, to: 540 * k, d: 0.16, v, at, type: 'sawtooth', fm: 160, fr: 62 }); Z(o, { f: 1700 * k, to: 1100 * k, d: 0.15, v: v * 0.8, at, q: 2.5 }); }
  function moan(o, f, d, v, at = 0) { T(o, { f, to: f * 0.62, d, v, at, a: 0.02, type: 'sawtooth', fm: f * 0.16, fr: 27 }); T(o, { f: f * 1.51, to: f * 0.9, d: d * 0.8, v: v * 0.4, at, type: 'triangle', fm: f * 0.2, fr: 9 }); }
  function click(o, v, at = 0) { Z(o, { f: 3400, to: 2600, d: 0.014, v, at, q: 1, a: 0.001 }); T(o, { f: 1100, to: 700, d: 0.012, v: v * 0.6, at, type: 'square' }); }
  function brass(o, fs, v, d, at = 0) { for (const f of fs) { T(o, { f, d, v, at, a: 0.02, type: 'sawtooth', fm: 3, fr: 6 }); T(o, { f: f / 2, d, v: v * 0.4, at, type: 'square' }); } }
  function knock(o, v, at = 0) { T(o, { f: 230, to: 150, d: 0.09, v, at, type: 'triangle' }); T(o, { f: 620, to: 420, d: 0.04, v: v * 0.5, at, type: 'square' }); Z(o, { f: 1500, to: 700, d: 0.05, v: v * 0.7, at, a: 0.001 }); }
};
