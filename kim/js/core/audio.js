// ÁUDIO — tudo sintetizado na hora: ambiente em camadas, efeitos, vozes e violão.
import { THREE, rng, clamp } from './kit.js';
import { engine } from './engine.js';
const SR = 22050;
let ac, master, busSfx, busAmb, busMus, rev, revMus;
const bufs = {}, r = rng(77);
const mkBuf = (d, sr = SR) => { const b = ac.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); return b; };
const noise = (n) => { const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; return d; };
const loopar = (d, f) => { for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[d.length - f + i] * (1 - k); } return d.subarray(0, d.length - f); };

// voz: pulso + dois formantes. estilo: 'fala' | 'riso'
const VOG = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [440, 1020], [640, 1190]];
function voz(out, ini, dur, f0, estilo, vol, R) {
  let t = ini * SR | 0; const fim = Math.min(out.length, (ini + dur) * SR | 0); let ph = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0, sil = 0;
  while (t < fim) {
    const riso = estilo === 'riso', len = (riso ? .15 + R() * .03 : .1 + R() * .14) * SR | 0, pausa = !riso && R() < .16 ? (.12 + R() * .5) * SR | 0 : 0;
    const [F1, F2] = riso ? [800, 1250] : VOG[R() * VOG.length | 0], f = f0 * (riso ? 1.5 - sil * .06 : .88 + R() * .28), nz = riso ? .5 : .1 + R() * .12;
    const w1 = 2 * Math.PI * F1 / SR, w2 = 2 * Math.PI * F2 / SR, q1 = .96, q2 = .95;
    for (let i = 0; i < len && t < fim; i++, t++) {
      const k = i / len, env = riso ? Math.exp(-k * 5) * Math.min(1, k * 14) : Math.min(1, k * 7) * Math.min(1, (1 - k) * 5);
      ph += f * (1 - k * .08) / SR; if (ph > 1) ph -= 1; const s = ((ph < .4 ? Math.sin(ph / .4 * Math.PI) : 0) - .25 + (R() - .5) * nz) * env;
      const o1 = s + 2 * q1 * Math.cos(w1) * a1 - q1 * q1 * a2; a2 = a1; a1 = o1; const o2 = s + 2 * q2 * Math.cos(w2) * b1 - q2 * q2 * b2; b2 = b1; b1 = o2;
      out[t] += (o1 * .09 + o2 * .055) * vol;
    }
    t += pausa; sil++;
    if (riso && sil > 5 + R() * 4) break;
  }
}
function multidao(sec, n, f0a, f0b, risos = 0) { const d = new Float32Array(sec * SR); const R = rng(n * 31); for (let i = 0; i < n; i++) { let t = R() * 2; while (t < sec) { const l = 1 + R() * 3.5; voz(d, t, l, f0a + R() * (f0b - f0a), 'fala', .15 + R() * .3, R); t += l + R() * 4; } } for (let i = 0; i < risos; i++) voz(d, R() * (sec - 2), 1.6, f0a + R() * (f0b - f0a), 'riso', .25, R); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return loopar(d, SR / 2); }

// choro abafado: soluços curtos que descem, e uma puxada de ar trêmula
function choro(sec = 13) {
  const d = new Float32Array(sec * SR), R = rng(41); let t = .4; const bp = (x, st, f, q) => { const w = 2 * Math.PI * f / SR, o = x + 2 * q * Math.cos(w) * st[0] - q * q * st[1]; st[1] = st[0]; st[0] = o; return o; };
  while (t < sec - 2.4) {
    const n = 2 + R() * 4 | 0; let f0 = 330 + R() * 60; for (let i = 0; i < n; i++) { const L = (.15 + R() * .13) * SR | 0, i0 = t * SR | 0, a = [0, 0], b = [0, 0], v = (.9 - i * .11) * (.7 + R() * .3); let ph = 0; for (let k = 0; k < L; k++) { const u = k / L, e = Math.min(1, u * 9) * (1 - u) ** 1.4; ph = (ph + f0 * (1.05 - u * .22 + Math.sin(k / SR * 38) * .012) / SR) % 1; const x = ((ph < .45 ? Math.sin(ph / .45 * Math.PI) : 0) - .28 + (R() - .5) * .5) * e; d[i0 + k] += (bp(x, a, 620, .965) * .07 + bp(x, b, 1250, .95) * .03) * v; } t += L / SR + .05 + R() * .1; f0 *= .955; }
    const L = (.35 + R() * .3) * SR | 0, i0 = (t + .1) * SR | 0, a = [0, 0]; for (let k = 0; k < L; k++) { const u = k / L; d[i0 + k] += bp((R() - .5) * Math.sin(u * 3.14) * (.7 + .3 * Math.sin(k / SR * 60)), a, 1500, .93) * .045; } t += L / SR + .5 + R() * 1.7;
  }
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return loopar(d, SR / 4 | 0);
}
// vozes alteradas e batidas do outro lado da parede: dá para notar, não dá para entender
function briga(sec = 19) {
  const d = new Float32Array(sec * SR), R = rng(23); let t = .3, q = 0; while (t < sec - 3) { const l = .7 + R() * 1.7, h = q % 2 === 0; voz(d, t, l, h ? 150 + R() * 35 : 300 + R() * 60, 'fala', h ? .95 : .6, R); t += l * (R() < .3 ? .55 : 1) + R() * .7; q += R() < .8 ? 1 : 2; }
  for (const [b, v] of [[1.9, .8], [2.25, .6], [6.4, 1], [10.8, .7], [11.1, .95], [15.6, .85]]) { const i0 = b * SR | 0; let y = 0; for (let k = 0; k < SR * .5; k++) { const u = k / SR; y += ((R() * 2 - 1) - y) * .06; d[i0 + k] += (Math.sin(2 * Math.PI * (62 - u * 30) * u) * .9 * Math.exp(-u * 13) + y * 2.2 * Math.exp(-u * 19)) * v; } }
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return loopar(d, SR / 2);
}
// respiração de quem correu ou levou um susto: puxa e solta o ar, com um pouco de voz
function folego(sec = 9) {
  const d = new Float32Array(sec * SR), R = rng(61); let t = .1; while (t < sec - 1.2) for (const [dur, f, v] of [[.26 + R() * .06, 2100, .6], [.32 + R() * .08, 1150, 1]]) { const i0 = t * SR | 0, L = dur * SR | 0, a = [0, 0], w = 2 * Math.PI * f / SR; for (let k = 0; k < L; k++) { const u = k / L, x = (R() - .5) * Math.sin(u * 3.14) ** 1.3 * v, o = x + 2 * .9 * Math.cos(w) * a[0] - .81 * a[1]; a[1] = a[0]; a[0] = o; d[i0 + k] += o * .3; } t += dur + .05 + R() * .07; }
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return loopar(d, SR / 8 | 0);
}
// televisão: um locutor e uma vinheta de tempos em tempos, sem palavras
function tv(sec = 16) {
  const d = new Float32Array(sec * SR), R = rng(88); let t = .2; while (t < sec - 3) { const l = 1.4 + R() * 2.4; voz(d, t, l, R() < .6 ? 128 : 205, 'fala', .55, R); t += l + .25 + R() * .5; }
  for (const b of [5.2, 11.4]) [0, 4, 7, 12].forEach((n, i) => { const f = 392 * 2 ** (n / 12), i0 = (b + i * .16) * SR | 0; for (let k = 0; k < SR * .5; k++) d[i0 + k] += Math.sin(2 * Math.PI * f * k / SR) * Math.exp(-k / SR * 7) * .35; });
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return loopar(d, SR / 2);
}
// zumbido no ouvido durante a crise: apitos agudos que batem um contra o outro e um chiado fino por cima
function chiado(sec = 8) {
  const d = new Float32Array(sec * SR), R = rng(52); let a = 0; const T = [[3150, .5], [3163, .42], [4720, .26], [6310, .2], [6333, .16]];
  for (let i = 0; i < d.length; i++) { const t = i / SR, n = R() * 2 - 1, h = n - a; a += h * .72; let s = h * .22; for (const [f, v] of T) s += Math.sin(6.28318 * f * t) * v; d[i] = s * (.86 + .14 * Math.sin(t * 2.3) * Math.sin(t * 5.1)); }
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return loopar(d, SR / 2);
}
// rodinhas do skate no asfalto: ronco grave, chiado e o estalo das emendas
function rolamento(sec = 5) {
  const d = new Float32Array(sec * SR), R = rng(19); let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, n = R() * 2 - 1; a += (n - a) * .05; b += (n - b) * .4; d[i] = a * 3.2 * (.8 + .2 * Math.sin(t * 61)) + (b - a) * .4; if (R() < .0004) for (let k = 0; k < 90 && i + k < d.length; k++) d[i + k] += (R() - .5) * .5 * (1 - k / 90); }
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return loopar(d, SR / 2);
}
// ronronar: um motorzinho que vai e volta com a respiração
function ronrom(sec = 6) { const d = new Float32Array(sec * SR), R = rng(29); let a = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, r = .55 + .45 * Math.sin(t * 2.1), p = (t * 25) % 1; a += ((R() * 2 - 1) - a) * .09; d[i] = a * Math.exp(-p * 5) * r * 3; } let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m; return loopar(d, SR / 2); }
const FONTES = { choro, briga, folego, tv, chiado, rolamento, ronrom };

// corda dedilhada (Karplus-Strong)
function corda(midi, abaf = .5) {
  const f = 440 * 2 ** ((midi - 69) / 12), N = SR / f, L = Math.floor(N), fr = N - L, d = new Float32Array(SR * 3.2), b = new Float32Array(L + 2); let y = 0;
  for (let i = 0; i < b.length; i++) { y = y * (1 - abaf) + (r() * 2 - 1) * abaf; b[i] = y; }
  const g = .4985 - Math.max(0, midi - 60) * .00005; let i0 = 0, lp = 0;
  for (let i = 0; i < d.length; i++) { const a = b[i0], c = b[(i0 + 1) % L]; const v = (a * (1 - fr) + c * fr); d[i] = v; b[i0] = (a + c) * g; i0 = (i0 + 1) % L; lp += (d[i] - lp) * .55; d[i] = lp * Math.min(1, (d.length - i) / 4000); }
  return d;
}
// músicas: [batida, nota, força]
const ACO = { Am: [45, 52, 57, 60, 64], F: [41, 53, 57, 60, 65], C: [48, 55, 60, 64, 67], G: [43, 50, 55, 59, 67], Em: [40, 52, 55, 59, 64], D: [50, 57, 62, 66, 69], Dm: [50, 57, 62, 65, 69], E: [40, 52, 56, 59, 64], A: [45, 52, 57, 61, 64], Bm: [47, 54, 59, 62, 66] };
const DED = [0, 2, 3, 4, 3, 2, 1, 3];
const arp = (seq, vel = .5, pad = DED) => seq.flatMap((a, c) => pad.map((s, i) => [c * 4 + i * .5, ACO[a][s], vel * (i === 0 ? 1 : .62 + (i % 2) * .08)]));
// batida de estrada: baixo no tempo forte e o acorde rasgado nos outros
const ritmo = (seq, vel = .4) => seq.flatMap((a, c) => { const A = ACO[a], b = c * 4, rasga = (t, v) => [2, 3, 4].map((s, i) => [b + t + i * .035, A[s], vel * v]); return [[b, A[0], vel], ...rasga(1, .62), ...rasga(1.5, .4), [b + 2, A[1], vel * .85], ...rasga(3, .66), ...rasga(3.5, .42)]; });
const MUS = {
  // CAPÍTULO 1. viagem: abertura na estrada, com começo, meio e fim (20 compassos, 38 s)
  viagem: { bpm: 126, notas: [...arp(['D', 'G'], .42), ...ritmo(['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A', 'Em', 'G', 'D', 'A', 'Bm', 'G', 'D', 'A', 'G'], .4), [76, 50, .5], [76.04, 57, .4], [76.08, 62, .4], [76.12, 66, .4], [76.16, 74, .45], ...[[2, 74], [4, 71], [6, 69], [8, 78], [9.5, 76], [10, 74], [12, 74], [13.5, 71], [14, 74], [16, 71], [17.5, 74], [18, 76], [19, 79], [20, 76], [22, 73], [24, 78], [25.5, 76], [26, 74], [27, 78], [28, 81], [30, 78], [32, 79], [33.5, 78], [34, 76], [35, 74], [36, 76], [38, 69], [40, 71], [41, 76], [42, 79], [43, 78], [44, 74], [45.5, 71], [46, 74], [48, 78], [49, 76], [50, 74], [51, 69], [52, 73], [54, 76], [56, 78], [57.5, 79], [58, 81], [59, 78], [60, 79], [61.5, 78], [62, 74], [64, 78], [65, 76], [66, 74], [68, 73], [69, 76], [70, 73], [72, 71], [73, 74], [74, 79]].map(([t, n]) => [t, n, .46])], comp: 80, loop: false },
  // passeio: a cidadezinha, bem espaçada para não cansar
  passeio: { bpm: 58, notas: [...arp(['C', 'G', 'Am', 'F', 'C', 'Em', 'F', 'G'], .27, [0, 2, 3, 4, 2, 3, 1, 2]), [2, 76, .22], [4, 74, .2], [10, 72, .2], [12, 69, .22], [18, 76, .2], [20, 79, .22], [22, 76, .16], [26, 72, .2], [28, 74, .22]], comp: 40, loop: true },
  // contemplativa: depois da cidade, o Kim tocando sem pressa
  contemplativa: { bpm: 72, notas: [...arp(['G', 'D', 'Em', 'C', 'G', 'Bm', 'C', 'D'], .4, [0, 2, 3, 4, 3, 2, 3, 1]), ...[[1, 71], [3, 74], [4, 73], [6, 69], [8, 71], [10, 67], [12, 72], [13.5, 71], [14, 67], [17, 74], [18, 79], [20, 78], [22, 74], [24, 76], [26, 72], [28, 74], [30, 69]].map(([t, n]) => [t, n, .32])], comp: 32, loop: true },
  // companhia: os gatos na bolsa
  companhia: { bpm: 138, notas: [...ritmo(['C', 'F', 'C', 'G', 'Am', 'F', 'G', 'C'], .36), ...[[0, 76], [.5, 79], [1, 76], [2, 72], [3, 74], [4, 77], [4.5, 76], [5, 74], [6, 72], [8, 76], [8.5, 79], [9, 84], [10, 79], [11, 76], [12, 74], [13, 71], [14, 74], [16, 76], [16.5, 76], [17, 72], [18, 69], [19, 72], [20, 77], [20.5, 79], [21, 77], [22, 72], [24, 74], [24.5, 76], [25, 77], [26, 79], [27, 71], [28, 72], [29, 67], [30, 72]].map(([t, n]) => [t, n, .44])], comp: 32, loop: true },
  menu: { bpm: 66, notas: [...arp(['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'E'], .42), [2, 76, .3], [6.5, 72, .3], [10, 79, .28], [13, 74, .28], [18, 76, .3], [21, 77, .26], [26, 76, .3], [30, 71, .28]], comp: 32, loop: true },
  narracao: { bpm: 60, notas: [...arp(['F', 'C', 'G', 'Am'], .4)], comp: 16, loop: true },
  moto: { bpm: 104, notas: [...arp(['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D'], .55, [0, 2, 3, 2, 4, 3, 2, 3]), [0, 74, .35], [3, 71, .3], [4, 69, .35], [8, 71, .35], [11, 67, .3], [12, 64, .35], [16, 74, .35], [19, 76, .3], [20, 78, .35], [24, 76, .35], [28, 74, .4]], comp: 32, loop: true },
  despedida: { bpm: 58, notas: [...arp(['Am', 'F', 'C', 'G', 'F', 'C', 'Dm', 'E'], .42), [0, 72, .34], [3, 71, .3], [4, 69, .34], [8, 67, .34], [11, 69, .3], [12, 71, .34], [16, 72, .34], [20, 76, .36], [24, 74, .32], [28, 71, .32]], comp: 32, loop: true },
  // última caminhada: o tema da despedida do irmão, mais lento e com menos notas
  partida: { bpm: 46, notas: [...arp(['Am', 'F', 'C', 'G', 'Dm', 'F', 'C', 'E'], .36, [0, 2, 3, 4, 3, 4, 2, 3]), [4, 72, .3], [7, 71, .24], [8, 67, .32], [11, 69, .24], [12, 71, .3], [16, 69, .3], [19, 72, .26], [20, 76, .32], [23, 74, .24], [24, 72, .3], [27, 71, .22], [28, 68, .3]], comp: 32, loop: true },
  final: { bpm: 52, notas: [[0, 45, .5], [1, 57, .35], [2, 60, .35], [3, 64, .35], [4, 41, .5], [5, 57, .35], [6, 60, .32], [7, 65, .32], [8, 48, .45], [9, 60, .32], [10, 64, .3], [11, 67, .3], [12, 40, .45], [13, 59, .3], [14, 64, .28]], comp: 18, loop: false },
};

const amb = {}, alvo = {}; let musAt = null, tPass = 0, tClock = 0, tPrato = 0, tSwell = 0, vol = { geral: .9, musica: .8, efeitos: .9 };
const g = (v, d) => { const n = ac.createGain(); n.gain.value = v; if (d) n.connect(d); return n; };
const fil = (tp, f, q = .7) => { const n = ac.createBiquadFilter(); n.type = tp; n.frequency.value = f; n.Q.value = q; return n; };
const src = (b, o = {}) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = !!o.loop; s.playbackRate.value = o.rate || 1; return s; };
function saida(pos, bus = busSfx, ref = 2.2) { if (!pos) return bus; const p = ac.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.1; p.positionX.value = pos[0]; p.positionY.value = pos[1]; p.positionZ.value = pos[2]; p.connect(bus); return p; }
// rajada de ruído com filtro e envelope
function raj({ t = 0, d = .1, f = 1000, f2, q = 1, tipo = 'bandpass', v = .3, a = .003, pos, bus, rate = 1 }) { const T = ac.currentTime + t, s = src(bufs.ruido, { rate, loop: true }), F = fil(tipo, f, q), G = g(0, saida(pos, bus)); F.frequency.setValueAtTime(f, T); if (f2) F.frequency.exponentialRampToValueAtTime(f2, T + d); G.gain.setValueAtTime(0, T); G.gain.linearRampToValueAtTime(v, T + a); G.gain.exponentialRampToValueAtTime(.0001, T + d); s.connect(F).connect(G); s.start(T, r() * 1.5); s.stop(T + d + .02); }
function tom({ t = 0, d = .1, f = 440, f2, v = .2, tipo = 'sine', a = .004, pos, bus, sus = false }) { const T = ac.currentTime + t, o = ac.createOscillator(), G = g(0, saida(pos, bus)); o.type = tipo; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + d); G.gain.setValueAtTime(0, T); G.gain.linearRampToValueAtTime(v, T + a); if (sus) { G.gain.setValueAtTime(v, T + d - .01); G.gain.linearRampToValueAtTime(0, T + d); } else G.gain.exponentialRampToValueAtTime(.0001, T + d); o.connect(G); o.start(T); o.stop(T + d + .02); }
const toca = (b, { v = .5, rate = 1, pos, t = 0, lp } = {}) => { const s = src(b, { rate }), G = g(v, saida(pos)); if (lp) s.connect(fil('lowpass', lp)).connect(G); else s.connect(G); s.start(ac.currentTime + t); return s; };

const PASSOS = {
  madeira: (k) => { raj({ d: .07, f: 240, q: 1.4, v: .34 * k }); raj({ t: .045, d: .05, f: 900, q: 1, v: .06 * k }); if (r() < .07) tom({ t: .04, d: .18, f: 330 + r() * 90, f2: 240, v: .012, tipo: 'sawtooth' }); },
  piso: (k) => { raj({ d: .045, f: 1250, q: .9, v: .16 * k }); raj({ d: .07, f: 260, v: .2 * k }); },
  concreto: (k) => { raj({ d: .06, f: 650, q: .7, v: .2 * k }); raj({ t: .04, d: .07, f: 2600, q: .6, v: .045 * k }); },
  terra: (k) => { raj({ d: .1, f: 700, f2: 420, q: .6, v: .17 * k, a: .008 }); raj({ d: .08, f: 210, v: .16 * k }); },
  grama: (k) => { raj({ d: .14, f: 1900, f2: 900, q: .5, v: .11 * k, a: .02 }); raj({ d: .08, f: 200, v: .17 * k }); },
  tapete: (k) => { raj({ d: .09, f: 190, q: .9, v: .22 * k, tipo: 'lowpass' }); },
};
const SFX = {
  alarme: (o) => { for (let i = 0; i < 4; i++) tom({ t: i * .13, d: .075, f: 1960, v: .09, tipo: 'square', sus: true, ...o }); },
  tapa: (o) => { raj({ d: .06, f: 700, v: .5, ...o }); tom({ d: .07, f: 160, f2: 90, v: .3, ...o }); },
  pano: (o) => { for (let i = 0; i < 4; i++) raj({ t: i * .19 + r() * .05, d: .2, f: 2200 + r() * 1200, q: .5, a: .06, v: .13, ...o }); },
  lencol: (o) => { raj({ d: .5, f: 1500, q: .4, a: .15, v: .12, ...o }); raj({ t: .35, d: .5, f: 1100, q: .4, a: .15, v: .1, ...o }); },
  porta: (o) => { raj({ d: .03, f: 2600, q: 3, v: .3, ...o }); tom({ t: .05, d: .03, f: 420, v: .12, tipo: 'triangle', ...o }); for (let i = 0; i < 9; i++) tom({ t: .12 + i * .06 + r() * .02, d: .06, f: 300 + i * 22 + r() * 40, v: .011, tipo: 'sawtooth', ...o }); },
  portaFecha: (o) => { raj({ d: .12, f: 180, v: .6, tipo: 'lowpass', ...o }); raj({ t: .03, d: .03, f: 2300, q: 3, v: .22, ...o }); },
  trancada: (o) => { for (const t of [0, .11]) { raj({ t, d: .035, f: 1900, q: 4, v: .28, ...o }); tom({ t, d: .05, f: 190, v: .1, ...o }); } },
  escova: (o) => { for (let i = 0; i < 14; i++) raj({ t: i * .17, d: .13, f: i % 2 ? 4200 : 3300, q: 1.2, a: .03, v: .13, ...o }); },
  agua: (o) => { raj({ d: 2.6, f: 3000, q: .35, a: .15, v: .22, ...o }); raj({ d: 2.5, f: 700, q: .8, a: .15, v: .12, ...o }); for (let i = 0; i < 10; i++) tom({ t: .3 + r() * 2, d: .05, f: 600 + r() * 900, f2: 1200 + r() * 700, v: .025, ...o }); },
  papel: (o) => { for (let i = 0; i < 6; i++) raj({ t: i * .05 + r() * .03, d: .07, f: 3800 + r() * 2500, q: .8, v: .12, ...o }); },
  comer: (o) => { for (let i = 0; i < 6; i++) { raj({ t: i * .34, d: .07, f: 1500 + r() * 900, q: .9, v: .13, ...o }); raj({ t: i * .34 + .06, d: .1, f: 420, v: .09, ...o }); } },
  prato: (o) => { for (const f of [2350, 3720, 5230]) tom({ d: .32, f: f * (1 + r() * .05), v: .022, ...o }); raj({ d: .02, f: 4200, v: .07, ...o }); },
  pega: (o) => { raj({ d: .07, f: 900, v: .2, ...o }); raj({ t: .07, d: .1, f: 420, v: .15, ...o }); },
  skate: (o) => { raj({ d: .05, f: 1000, v: .32, ...o }); tom({ d: .1, f: 230, f2: 170, v: .18, tipo: 'triangle', ...o }); for (let i = 0; i < 7; i++) raj({ t: .16 + i * .05, d: .03, f: 3300, q: 5, v: .07, ...o }); },
  clique: (o) => { raj({ d: .018, f: 1700, q: 2, v: .12, ...o }); }, nota: (o) => { tom({ d: .28, f: 587, v: .035, ...o }); tom({ t: .08, d: .4, f: 880, v: .03, ...o }); },
  feito: (o) => { raj({ d: .1, f: 5200, f2: 3000, q: 1.5, a: .02, v: .055, ...o }); tom({ t: .05, d: .25, f: 660, v: .02, ...o }); },
  item: (o) => { raj({ d: .09, f: 1400, q: .6, v: .1, ...o }); tom({ t: .04, d: .34, f: 494, v: .04, tipo: 'triangle', ...o }); tom({ t: .15, d: .55, f: 740, v: .035, tipo: 'triangle', ...o }); },
  certo: () => { tom({ d: .3, f: 659, v: .05, tipo: 'triangle' }); tom({ t: .11, d: .5, f: 880, v: .05, tipo: 'triangle' }); }, errado: () => { tom({ d: .28, f: 311, v: .055, tipo: 'triangle' }); tom({ t: .14, d: .45, f: 262, v: .055, tipo: 'triangle' }); },
  toque: (o) => { const m = [76, 79, 83, 81, 79, 76]; m.forEach((n, i) => tom({ t: i * .15, d: .22, f: 440 * 2 ** ((n - 69) / 12), v: .07, tipo: 'triangle', ...o })); }, vibra: (o) => { for (const t of [0, .42]) tom({ t, d: .24, f: 128, v: .055, tipo: 'sawtooth', sus: true, ...o }); },
  atende: () => { tom({ d: .09, f: 480, v: .05, sus: true }); tom({ t: .1, d: .1, f: 620, v: .05, sus: true }); }, desliga: () => { for (const t of [0, .22]) tom({ t, d: .12, f: 425, v: .045, sus: true }); },
  chute: (o) => { raj({ d: .07, f: 420, v: .7, tipo: 'lowpass', ...o }); tom({ d: .13, f: 170, f2: 80, v: .55, ...o }); }, passe: (o) => { raj({ d: .05, f: 480, v: .4, tipo: 'lowpass', ...o }); tom({ d: .09, f: 180, f2: 110, v: .32, ...o }); }, quica: (o) => { tom({ d: .09, f: 200, f2: 120, v: .2, ...o }); },
  queda: () => { raj({ d: .3, f: 210, v: .9, tipo: 'lowpass' }); tom({ d: .22, f: 95, f2: 45, v: .7 }); raj({ t: .06, d: .55, f: 1700, f2: 700, q: .5, v: .34 }); raj({ t: .3, d: .35, f: 1500, q: .5, a: .05, v: .16 }); }, arrasta: () => { raj({ d: .5, f: 1500, f2: 800, q: .5, a: .12, v: .16 }); raj({ t: .1, d: .3, f: 260, v: .2 }); },
  buzina: (o) => { for (const [t, d] of [[0, .16], [.27, .42]]) for (const f of [415, 523]) tom({ t, d, f, v: .16, tipo: 'sawtooth', sus: true, ...o }); }, giz: (o) => { for (let i = 0; i < 5; i++) raj({ t: i * .15, d: .1, f: 4200 + r() * 900, q: 4, a: .02, v: .1, ...o }); },
  sino: (o) => { for (let i = 0; i < 26; i++) for (const f of [1240, 2310, 3170]) tom({ t: i * .065, d: .1, f, v: .018, ...o }); }, carro: (o) => { raj({ d: .16, f: 160, v: .8, tipo: 'lowpass', ...o }); raj({ d: .05, f: 1500, v: .2, ...o }); },
  guitarra: () => { [40, 47, 52, 55, 59, 64].forEach((n, i) => nota(n, .5, i * .045)); }, geladeira: (o) => { raj({ d: .08, f: 300, v: .35, ...o }); raj({ t: .05, d: .5, f: 900, q: .5, a: .1, v: .06, ...o }); }, tecla: (o) => { for (let i = 0; i < 3; i++) raj({ t: i * .11, d: .025, f: 2100 + r() * 700, q: 2, v: .16, ...o }); },
  fruta: (o) => { raj({ d: .05, f: 520, v: .2, ...o }); }, livro: (o) => { raj({ d: .1, f: 330, v: .28, ...o }); raj({ t: .08, d: .12, f: 3300, q: .7, v: .08, ...o }); }, apito: (o) => { for (const [t, d] of [[0, .16], [.22, .5]]) { for (const f of [2780, 2860]) tom({ t, d, f, v: .035, tipo: 'triangle', sus: true, ...o }); raj({ t, d, f: 2900, q: 3, a: .01, v: .1, ...o }); } }, rede: (o) => { raj({ d: .3, f: 2600, f2: 1100, q: .5, a: .01, v: .22, ...o }); }, trave: (o) => { for (const f of [410, 1130, 1740]) tom({ d: .5, f, v: .06, ...o }); },
  mordida: (o) => { raj({ d: .06, f: 2300, q: .8, v: .34, ...o }); raj({ t: .035, d: .09, f: 1100, q: .8, v: .26, ...o }); raj({ t: .09, d: .05, f: 3000, q: 1, v: .12, ...o }); }, soquinho: (o) => { raj({ d: .05, f: 520, v: .5, tipo: 'lowpass', ...o }); tom({ d: .07, f: 190, f2: 120, v: .2, ...o }); }, envia: (o) => { tom({ d: .13, f: 620, f2: 980, v: .05, ...o }); tom({ t: .09, d: .16, f: 1240, v: .03, ...o }); },
  // buzina de caminhão: acorde grave e muito alto; curta = os dois toques depois
  buzinao: (o = {}) => { const { curta, ...e } = o; for (const [t, d] of curta ? [[0, .17], [.3, .2]] : [[0, 2.1]]) { for (const f of [233, 294, 370]) { tom({ t, d, f, v: curta ? .1 : .2, tipo: 'sawtooth', a: .012, sus: true, ...e }); tom({ t, d, f: f * 1.007, v: curta ? .05 : .11, tipo: 'square', a: .012, sus: true, ...e }); } raj({ t, d, f: 900, q: .6, v: curta ? .05 : .12, a: .01, ...e }); } },
  freada: (o) => { for (const f of [780, 1130, 1490]) tom({ d: 1.5, f: f * 1.12, f2: f * .82, v: .05, tipo: 'sawtooth', a: .05, ...o }); raj({ d: 1.7, f: 2400, f2: 900, q: 1.1, a: .05, v: .5, ...o }); raj({ d: 1.6, f: 210, v: .5, tipo: 'lowpass', a: .08, ...o }); raj({ t: 1.55, d: .8, f: 3600, f2: 5200, q: .6, a: .03, v: .16, ...o }); },
  grito: (o) => { tom({ d: .62, f: 520, f2: 660, v: .1, tipo: 'sawtooth', a: .03, ...o }); tom({ d: .62, f: 1050, f2: 1340, v: .05, tipo: 'triangle', a: .03, ...o }); raj({ d: .6, f: 1250, q: 1.4, a: .03, v: .3, ...o }); },
  miau: (o = {}) => { const { k = 1, ...e } = o; tom({ d: .2, f: 540 * k, f2: 840 * k, v: .07, tipo: 'triangle', a: .03, ...e }); tom({ t: .17, d: .42, f: 840 * k, f2: 470 * k, v: .085, tipo: 'triangle', a: .02, ...e }); tom({ d: .2, f: 1090 * k, f2: 1700 * k, v: .022, tipo: 'sawtooth', a: .03, ...e }); tom({ t: .17, d: .36, f: 1690 * k, f2: 930 * k, v: .026, tipo: 'sawtooth', a: .02, ...e }); raj({ t: .02, d: .4, f: 2300 * k, q: 2, v: .025, a: .06, ...e }); },
  injecao: () => { raj({ d: .05, f: 2600, q: 3, v: .14 }); tom({ t: .1, d: .5, f: 392, f2: 590, v: .045, tipo: 'triangle', a: .05 }); tom({ t: .3, d: .7, f: 590, f2: 784, v: .04, tipo: 'triangle', a: .08 }); },
  folhagem: (o) => { for (let i = 0; i < 7; i++) raj({ t: i * .09 + r() * .05, d: .2, f: 2400 + r() * 2200, q: .5, a: .03, v: .13, ...o }); }, chocalho: (o) => { for (let i = 0; i < 4; i++) raj({ t: i * .06, d: .04, f: 3000 + r() * 2000, q: 2, v: .08, ...o }); },
  sinal: (o) => { tom({ d: .7, f: 880, v: .05, tipo: 'triangle', ...o }); tom({ t: .22, d: .9, f: 698, v: .05, tipo: 'triangle', ...o }); }, caixa: (o) => { SFX.gaveta(o); tom({ t: .05, d: .5, f: 2350, v: .03, ...o }); },
  coracao: (o) => { tom({ d: .16, f: 62, f2: 40, v: .5, a: .012, ...o }); tom({ t: .2, d: .18, f: 54, f2: 36, v: .36, a: .012, ...o }); },
  rangido: (o) => { for (let i = 0; i < 22; i++) tom({ t: i * .105 + r() * .05, d: .09, f: 250 + Math.sin(i * .7) * 40 + i * 5 + r() * 30, v: .012 + r() * .008, tipo: 'sawtooth', a: .02, ...o }); },
  baque: (o) => { raj({ d: .35, f: 130, v: .9, tipo: 'lowpass', ...o }); tom({ d: .28, f: 74, f2: 38, v: .6, ...o }); raj({ t: .16, d: .3, f: 170, v: .35, tipo: 'lowpass', ...o }); },
  batida: (o) => { raj({ d: .2, f: 210, v: 1, tipo: 'lowpass', ...o }); raj({ d: .07, f: 1600, v: .3, ...o }); tom({ d: .2, f: 98, f2: 60, v: .4, ...o }); },
  varre: (o) => { raj({ d: .42, f: 3200, f2: 2200, q: .5, a: .12, v: .11, ...o }); }, gaveta: (o) => { raj({ d: .5, f: 620, f2: 900, q: .8, a: .1, v: .16, ...o }); for (let i = 0; i < 5; i++) tom({ t: .1 + i * .07 + r() * .03, d: .09, f: 2100 + r() * 1700, v: .012, ...o }); raj({ t: .46, d: .05, f: 420, v: .2, ...o }); },
  sineta: (o) => { for (const t of [0, .16]) for (const f of [2480, 3730]) tom({ t, d: .5, f, v: .035, ...o }); }, corrente: (o) => { for (let i = 0; i < 3; i++) raj({ t: i * .045, d: .02, f: 3900, q: 5, v: .05, ...o }); }, clicaTv: (o) => { raj({ d: .02, f: 1900, q: 3, v: .2, ...o }); tom({ t: .04, d: .5, f: 7800, f2: 9600, v: .006, ...o }); },
  riso: (o = {}) => { toca(bufs.riso[(r() * 4) | 0], { v: .3, lp: 2600, ...o }); },
};
const cordas = new Map();
function nota(m, v, t = 0, bus = busMus) { if (!cordas.has(m)) cordas.set(m, mkBuf(corda(m))); const s = src(cordas.get(m)), G = g(v * .75, bus); s.connect(G); G.connect(revMus); s.start(ac.currentTime + t); return s; }

const CAMADAS = {
  vento: () => { const s = src(bufs.rosa, { loop: true }), f = fil('lowpass', 420), l = ac.createOscillator(), lg = g(190); l.frequency.value = .09; l.connect(lg).connect(f.frequency); l.start(); s.connect(f); s.start(); return [f, .55]; },
  folhas: () => { const s = src(bufs.rosa, { loop: true, rate: 1.3 }), f = fil('bandpass', 3200, .4), w = g(.5), l = ac.createOscillator(), lg = g(.4); l.frequency.value = .13; l.connect(lg).connect(w.gain); l.start(); s.connect(f).connect(w); s.start(); return [w, .16]; },
  sala: () => { const s = src(bufs.marrom, { loop: true }), f = fil('lowpass', 170); s.connect(f); s.start(); return [f, .32]; },
  geladeira: () => { const o = g(1); for (const [f, v] of [[60, .5], [120, .3], [181, .09]]) { const s = ac.createOscillator(), q = g(v, o); s.frequency.value = f; s.connect(q); s.start(); } return [o, .045]; },
  gente: () => { const s = src(bufs.gente, { loop: true }), f = fil('lowpass', 1700); s.connect(f); s.start(); return [f, .3]; }, jovens: () => { const s = src(bufs.jovens, { loop: true }), f = fil('lowpass', 2100); s.connect(f); s.start(); return [f, .28]; },
  chapa: () => { const s = src(bufs.ruido, { loop: true }), f = fil('highpass', 5200), t = src(bufs.rosa, { loop: true, rate: 6 }), w = g(.6); t.connect(g(1.4, w.gain)); t.start(); s.connect(f).connect(w); s.start(); return [w, .03]; },
  rua: () => { const s = src(bufs.marrom, { loop: true, rate: 1.4 }), f = fil('lowpass', 330); s.connect(f); s.start(); return [f, .4]; },
  carro: () => { const s = src(bufs.marrom, { loop: true, rate: 1.8 }), f = fil('lowpass', 240), o = ac.createOscillator(), q = g(.05, f); o.type = 'sawtooth'; o.frequency.value = 46; o.connect(q); o.start(); s.connect(f); s.start(); const h = src(bufs.rosa, { loop: true }), hf = fil('bandpass', 900, .5), hg = g(.12); h.connect(hf).connect(hg); h.start(); const m = g(1); f.connect(m); hg.connect(m); return [m, .7]; },
  grilos: () => { const o = ac.createOscillator(), a = g(0), l = ac.createOscillator(), lg = g(.5), l2 = ac.createOscillator(), a2 = g(.5), lg2 = g(.5); o.frequency.value = 4300; l.type = 'square'; l.frequency.value = 27; l.connect(lg).connect(a.gain); l2.frequency.value = .8; l2.connect(lg2).connect(a2.gain); o.connect(a).connect(a2); o.start(); l.start(); l2.start(); return [a2, .014]; },
  luz: () => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; const f = fil('bandpass', 960, 2); o.connect(f); o.start(); return [f, .03]; },
};
function passaro() {
  const a = r() * 6.28, d = 9 + r() * 22, c = engine.cam.position, pos = [c.x + Math.cos(a) * d, c.y + 5, c.z + Math.sin(a) * d], v = .1 * alvo.passaros, k = r(), b = 2300 + r() * 1700;
  if (k < .4) for (let i = 0, n = 2 + r() * 4 | 0; i < n; i++) tom({ t: i * .16, d: .1, f: b * 1.25, f2: b * .85, v, pos, bus: busAmb });
  else if (k < .7) for (let i = 0, n = 6 + r() * 7 | 0; i < n; i++) tom({ t: i * .065, d: .05, f: b * (1 + (i % 2) * .16), f2: b * 1.1, v: v * .8, pos, bus: busAmb });
  else { tom({ d: .26, f: b * .75, f2: b * 1.05, v, pos, bus: busAmb }); tom({ t: .33, d: .34, f: b * 1.05, f2: b * .7, v, pos, bus: busAmb }); }
}

export const audio = { FONTES, // geradores expostos para os testes
  ok: false,
  async iniciar() {
    if (this.ok) { ac.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { ac = new C({ latencyHint: 'interactive' }); } catch { return; } this.ok = true; ac.resume?.();
    const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 4; cp.connect(ac.destination); master = g(vol.geral, cp); busSfx = g(vol.efeitos, master); busAmb = g(vol.efeitos, master); busMus = g(vol.musica * .55, master);
    const TX = ac.sampleRate, imp = ac.createBuffer(2, TX * 2.4, TX); for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { l += ((r() * 2 - 1) - l) * .2; d[i] = l * Math.exp(-i / TX * 2.6); } }
    revMus = ac.createConvolver(); revMus.buffer = imp; revMus.connect(g(.5, busMus));
    const R = noise(SR * 3); bufs.ruido = mkBuf(R); let b0 = 0, b1 = 0, b2 = 0, m = 0; const N = SR * 7, ro = new Float32Array(N), ma = new Float32Array(N);
    for (let i = 0; i < N; i++) { const w = r() * 2 - 1; b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0527; ro[i] = (b0 + b1 + b2 + w * .1848) * .16; m = (m + .02 * w) / 1.02; ma[i] = m * 3.2; }
    bufs.rosa = mkBuf(loopar(ro, SR)); bufs.marrom = mkBuf(loopar(ma, SR)); this.vogais = VOG.map((_, i) => { const d = new Float32Array(SR * .16); voz(d, 0, .13, 150, 'fala', .55, rng(i * 7 + 3)); return mkBuf(d); });
    bufs.riso = [0, 1, 2, 3].map((i) => { const d = new Float32Array(SR * 1.7); voz(d, 0, 1.6, 150 + i * 12, 'riso', .8, rng(i + 9)); return mkBuf(d); });
    setTimeout(() => { bufs.gente = mkBuf(multidao(9, 9, 95, 235, 2)); this._pronto('gente'); }, 60); setTimeout(() => { bufs.jovens = mkBuf(multidao(9, 10, 150, 290, 4)); this._pronto('jovens'); }, 260);
    for (const k in alvo) this._camada(k); if (this._mus) { const q = this._mus; this._mus = null; this.musica(q); }
  },
  _pronto(k) { if (alvo[k]) this._camada(k); },
  _camada(k) {
    if (!this.ok || !CAMADAS[k] || ((k === 'gente' || k === 'jovens') && !bufs[k])) return; const v = alvo[k] || 0;
    if (!amb[k]) { if (!v) return; const [n, b] = CAMADAS[k](), G = g(0, busAmb); n.connect(G); amb[k] = { G, b }; } const G = amb[k].G.gain; G.cancelScheduledValues(ac.currentTime); G.setTargetAtTime(v * amb[k].b, ac.currentTime, .7);
  },
  // níveis 0..1: {vento, folhas, passaros, sala, geladeira, relogio, gente, jovens, chapa, pratos, rua, carro, grilos, luz}
  ambiente(n) { for (const k in alvo) if (!(k in n)) alvo[k] = 0; Object.assign(alvo, n); for (const k in alvo) this._camada(k); },
  nivel(k, v) { if (alvo[k] === v) return; alvo[k] = v; this._camada(k); },
  sfx(n, pos, ex) { if (!this.ok || !SFX[n]) return; SFX[n]({ ...(pos ? { pos } : {}), ...ex }); },
  passo(sup, k) { if (this.ok) (PASSOS[sup] || PASSOS.madeira)(k * (.85 + r() * .3)); },
  // sílaba murmurada enquanto o texto aparece
  silaba(tom0 = 1, v = .1, pos) { if (this.ok) toca(this.vogais[r() * 6 | 0], { v, rate: tom0 * (.93 + r() * .14), lp: 1500, pos }); },
  musica(n, sai = 2.5) {
    this._mus = n; if (!this.ok) return; if (musAt) { const q = musAt; q.vivo = false; q.G.gain.setTargetAtTime(0, ac.currentTime, sai / 4); setTimeout(() => q.G.disconnect(), sai * 1500 + 3000); musAt = null; }
    if (!n) return; const M = MUS[n], G = g(1, busMus); musAt = { M, G, vivo: true, t0: ac.currentTime + .25, i: 0, volta: 0, ord: [...M.notas].sort((a, b) => a[0] - b[0]) };
  },
  // uma corda da guitarra na hora: abafada = nota errada; t = atraso em segundos
  corda(m, v = .5, t = 0, abafada = false) { if (!this.ok) return; if (!abafada) { nota(m, v, t); return; } const s = nota(m, v * .5, t); s.stop(ac.currentTime + t + .09); raj({ t, d: .05, f: 700, q: 1.2, v: .06, bus: busMus }); },
  // som contínuo preso a um lugar (choro, briga): some com a distância e com o filtro da parede
  laco(n, { pos, v = .5, lp = 800, ref = 1.6, entra = 2 } = {}) {
    if (!this.ok) return { vol() { }, filtro() { }, parar() { } }; const b = bufs[n] ||= mkBuf(FONTES[n]()), s = src(b, { loop: true }), f = fil('lowpass', lp, .5), G = g(0, saida(pos, busSfx, ref)); s.connect(f).connect(G); s.start(); G.gain.setTargetAtTime(v, ac.currentTime, entra / 3);
    const M = { filtro: (q, t = .3) => { f.frequency.setTargetAtTime(q, ac.currentTime, t / 3); }, vol: (x, t = 1) => { G.gain.cancelScheduledValues(ac.currentTime); G.gain.setTargetAtTime(x, ac.currentTime, t / 3); }, parar: (t = .5) => { if (M.fim) return; M.fim = 1; motores.delete(M); M.vol(0, t); s.stop(ac.currentTime + t * 1.6 + .1); } }; motores.add(M); return M;
  },
  // motor de moto: devolve {giro(0..1), vol, pos, parar}
  motor(pos) {
    if (!this.ok) return { giro() { }, pos() { }, parar() { } }; const p = saida(pos || [0, 0, 0], busSfx, 4), G = g(0, pos ? p : busSfx), f = fil('lowpass', 500, 1.2), o = ac.createOscillator(), o2 = ac.createOscillator(), n = src(bufs.marrom, { loop: true, rate: 3 }), am = g(.6), l = ac.createOscillator(), lg = g(.4); o.type = 'sawtooth'; o2.type = 'square'; l.type = 'sawtooth'; l.connect(lg).connect(am.gain);
    o.connect(g(.3, am)); o2.connect(g(.14, am)); n.connect(g(.6, am)); am.connect(f).connect(G); for (const s of [o, o2, n, l]) s.start(); const T = () => ac.currentTime; G.gain.setTargetAtTime(.3, T(), .12);
    const giro = (v, vo = 1) => { const F = 42 + v * 92; o.frequency.setTargetAtTime(F, T(), .09); o2.frequency.setTargetAtTime(F * .5, T(), .09); l.frequency.setTargetAtTime(F * .5, T(), .09); f.frequency.setTargetAtTime(330 + v * 1300, T(), .09); G.gain.setTargetAtTime((.17 + v * .14) * vo, T(), .12); }; giro(0);
    const M = { giro, pos: (x, y, z) => { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; }, parar: (s = .5) => { if (M.fim) return; M.fim = 1; motores.delete(M); G.gain.cancelScheduledValues(T()); G.gain.setTargetAtTime(0, T(), s / 3); for (const q of [o, o2, n, l]) q.stop(T() + s * 2 + .1); } }; motores.add(M); return M;
  },
  pararMotores() { for (const m of [...motores]) m.parar(.4); },
  volumes(v) { Object.assign(vol, v); if (!this.ok) return; const T = ac.currentTime; master.gain.setTargetAtTime(vol.geral, T, .05); busSfx.gain.setTargetAtTime(vol.efeitos, T, .05); busAmb.gain.setTargetAtTime(vol.efeitos, T, .05); busMus.gain.setTargetAtTime(vol.musica * .55, T, .05); },
  suspender(s) { if (this.ok) s ? ac.suspend?.() : ac.resume?.(); },
  atualizar(dt) {
    if (!this.ok) return; const c = engine.cam, L = ac.listener, f = c.getWorldDirection(new THREE.Vector3()), p = c.position;
    if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
    if (alvo.passaros > 0) { tPass -= dt; if (tPass < 0) { tPass = (1.8 + r() * 5.5) / clamp(alvo.passaros + .3, .3, 1.3); passaro(); } }
    if (alvo.relogio > 0) { tClock -= dt; if (tClock < 0) { tClock += 1; if (tClock < 0) tClock = 1; this._tk = !this._tk; const w = engine.mundo?.relogioPos; raj({ d: .02, f: this._tk ? 2600 : 2100, q: 5, v: .11 * alvo.relogio, pos: w, bus: busAmb }); } }
    if (alvo.pratos > 0) { tPrato -= dt; if (tPrato < 0) { tPrato = 2 + r() * 5; const a = r() * 6.28; SFX.prato({ pos: [p.x + Math.cos(a) * 5, p.y, p.z + Math.sin(a) * 5], bus: busAmb }); } }
    if (musAt) { const m = musAt, bt = 60 / m.M.bpm; for (; ;) { if (m.i >= m.ord.length) { if (!m.M.loop) break; m.i = 0; m.volta++; } const [b, n, v] = m.ord[m.i], T = m.t0 + (b + m.volta * m.M.comp) * bt - ac.currentTime; if (T > .35) break; if (T > -.1) nota(n, v * (.9 + r() * .2), Math.max(0, T + r() * .012), m.G); m.i++; } }
  },
};
const motores = new Set();
