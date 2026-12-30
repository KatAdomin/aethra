// Todos os sons são sintetizados aqui, sem arquivos. Cada personagem tem suas próprias receitas.
import more from './sounds.js';
let ctx = null, master = null, noiseBuf = null, volume = 0.7; const listener = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
export function unlockAudio() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); master = ctx.createGain(); master.gain.value = volume; const c = ctx.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 6; master.connect(c).connect(ctx.destination); noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export function setVolume(v) { volume = v; if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.02); }
export function setListener(p, yaw) { listener.x = p.x; listener.y = p.y; listener.z = p.z; listener.rx = -Math.cos(yaw); listener.rz = Math.sin(yaw); }
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function tone(out, { f, to = f, d = 0.2, v = 0.3, type = 'sine', a = 0.004, at = 0, fm = 0, fr = 0 }) { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + a + d); if (fm) { const m = ctx.createOscillator(), mg = ctx.createGain(); m.frequency.value = fr; mg.gain.value = fm; m.connect(mg).connect(o.frequency); m.start(t); m.stop(t + a + d + 0.05); } env(g, t, a, d, v); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + 0.05); }
function noise(out, { f = 1000, to = f, q = 0.8, d = 0.2, v = 0.3, type = 'bandpass', a = 0.003, at = 0 }) { const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + a + d); env(g, t, a, d, v); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + a + d + 0.05); }
const T = tone, Z = noise;
const SFX = {
  // Character01: cristalino, com graves que "sugam" e "empurram"
  character01: {
    0: o => { T(o, { f: 1250, to: 420, d: 0.16, v: 0.22 }); T(o, { f: 2500, to: 1500, d: 0.09, v: 0.08, type: 'triangle' }); Z(o, { f: 5200, to: 1800, d: 0.09, v: 0.1 }); },
    1: o => { T(o, { f: 180, to: 1900, d: 0.13, v: 0.22 }); Z(o, { f: 900, to: 7000, d: 0.16, v: 0.2, q: 2 }); T(o, { f: 2600, to: 900, d: 0.2, v: 0.1, at: 0.1 }); },
    2: o => { T(o, { f: 620, to: 90, d: 0.7, v: 0.3, fm: 60, fr: 22 }); Z(o, { f: 3000, to: 200, d: 0.6, v: 0.18, a: 0.2 }); },
    3: o => { T(o, { f: 90, to: 45, d: 0.5, v: 0.6 }); Z(o, { f: 500, to: 3500, d: 0.28, v: 0.45, q: 0.5 }); T(o, { f: 900, to: 160, d: 0.25, v: 0.2, type: 'sawtooth' }); },
    4: o => { T(o, { f: 70, to: 380, d: 0.95, v: 0.3, a: 0.4, fm: 40, fr: 13 }); T(o, { f: 440, to: 1320, d: 0.9, v: 0.12, a: 0.5 }); T(o, { f: 120, to: 28, d: 1.5, v: 0.75, at: 1.0 }); Z(o, { f: 300, to: 60, d: 1.4, v: 0.5, at: 1.0, type: 'lowpass' }); T(o, { f: 1800, to: 200, d: 0.7, v: 0.16, at: 1.0, type: 'triangle' }); },
    hit: o => { T(o, { f: 1500, to: 700, d: 0.08, v: 0.2, type: 'triangle' }); },
  },
  // Character02: impactos secos, corpo a corpo
  character02: {
    0: o => { Z(o, { f: 700, to: 2600, d: 0.1, v: 0.22, q: 1.2 }); },
    1: o => { Z(o, { f: 300, to: 2800, d: 0.3, v: 0.35 }); T(o, { f: 110, to: 260, d: 0.25, v: 0.25, type: 'triangle' }); },
    2: o => { Z(o, { f: 400, to: 1500, d: 0.3, v: 0.14, a: 0.15 }); T(o, { f: 130, to: 32, d: 0.6, v: 0.8, at: 0.35 }); Z(o, { f: 900, to: 90, d: 0.55, v: 0.6, type: 'lowpass', at: 0.35 }); },
    3: o => { T(o, { f: 170, to: 60, d: 0.18, v: 0.55, at: 0.2 }); Z(o, { f: 1600, to: 300, d: 0.14, v: 0.4, at: 0.2 }); T(o, { f: 95, to: 30, d: 0.4, v: 0.7, at: 0.62 }); T(o, { f: 700, to: 90, d: 0.3, v: 0.22, at: 0.62, type: 'sawtooth' }); },
    4: o => { T(o, { f: 55, to: 160, d: 0.6, v: 0.5, type: 'sawtooth', a: 0.3 }); Z(o, { f: 200, to: 1800, d: 0.7, v: 0.35, a: 0.3 }); T(o, { f: 220, to: 110, d: 0.7, v: 0.25, at: 0.6, type: 'square' }); },
    hit: o => { T(o, { f: 190, to: 55, d: 0.13, v: 0.6 }); Z(o, { f: 1900, to: 500, d: 0.07, v: 0.4 }); },
  },
  // Character03: aço curto na sombra, o trovão da ave e os passos do colosso
  character03: {
    0: o => { Z(o, { f: 5200, to: 1500, d: 0.12, v: 0.24, q: 2.4 }); T(o, { f: 1980, to: 1320, d: 0.18, v: 0.07, type: 'triangle' }); T(o, { f: 240, to: 110, d: 0.1, v: 0.14, type: 'triangle' }); },
    1: o => { T(o, { f: 220, to: 50, d: 0.7, v: 0.35, fm: 25, fr: 7 }); Z(o, { f: 1200, to: 160, d: 0.7, v: 0.25, type: 'lowpass' }); },
    2: o => { T(o, { f: 160, to: 70, d: 0.5, v: 0.4, type: 'sawtooth', fm: 45, fr: 31, at: 0.3 }); Z(o, { f: 500, to: 180, d: 0.5, v: 0.3, at: 0.3 }); T(o, { f: 520, to: 260, d: 0.45, v: 0.14, at: 0.42, type: 'triangle' }); },
    3: o => { Z(o, { f: 300, to: 2600, d: 0.35, v: 0.26, q: 2, a: 0.15 }); T(o, { f: 90, to: 240, d: 0.3, v: 0.25, a: 0.12, type: 'sawtooth', fm: 60, fr: 47 }); },
    4: o => { T(o, { f: 46, to: 62, d: 2.9, v: 0.6, a: 1 }); T(o, { f: 138, to: 185, d: 2.7, v: 0.16, a: 1.2, type: 'sawtooth', fm: 7, fr: 3 }); Z(o, { f: 160, to: 1100, d: 2.7, v: 0.28, a: 1.4 }); for (let i = 0; i < 5; i++) { T(o, { f: 74, to: 38, d: 0.3, v: 0.5, at: 0.5 + i * 0.46 - i * i * 0.02 }); T(o, { f: 1108 + i * 90, d: 0.5, v: 0.05, at: 0.5 + i * 0.46 - i * i * 0.02, type: 'triangle' }); } },
    hit: o => { Z(o, { f: 3000, to: 900, d: 0.08, v: 0.32, q: 2 }); T(o, { f: 180, to: 70, d: 0.1, v: 0.3 }); }, bite: o => { Z(o, { f: 900, to: 250, d: 0.12, v: 0.4 }); T(o, { f: 240, to: 100, d: 0.12, v: 0.25, type: 'sawtooth' }); },
    cry: o => { T(o, { f: 1250, to: 2100, d: 0.12, v: 0.13, type: 'sawtooth', fm: 160, fr: 58 }); T(o, { f: 2100, to: 820, d: 0.42, v: 0.14, at: 0.11, type: 'sawtooth', fm: 210, fr: 41 }); Z(o, { f: 700, to: 2400, d: 0.4, v: 0.24, q: 1.2 }); },
    thunder: o => { Z(o, { f: 7000, to: 1800, d: 0.09, v: 0.5 }); Z(o, { f: 2400, to: 90, d: 0.8, v: 0.5, type: 'lowpass', at: 0.03 }); T(o, { f: 120, to: 36, d: 0.6, v: 0.6, at: 0.02 }); for (let i = 0; i < 4; i++) Z(o, { f: 5200, to: 3000, d: 0.04, v: 0.22, at: 0.14 + i * 0.09, q: 3 }); },
    arrive: o => { T(o, { f: 92, to: 26, d: 1.4, v: 0.95 }); Z(o, { f: 1600, to: 70, d: 1.1, v: 0.6, type: 'lowpass' }); T(o, { f: 105, to: 72, d: 1.5, v: 0.34, at: 0.45, a: 0.12, type: 'sawtooth', fm: 38, fr: 27 }); T(o, { f: 554, d: 1.6, v: 0.12, at: 0.1, type: 'triangle' }); },
    swing: o => { T(o, { f: 150, to: 88, d: 0.4, v: 0.22, type: 'sawtooth', fm: 26, fr: 23 }); }, roar: o => { T(o, { f: 120, to: 66, d: 0.7, v: 0.32, type: 'sawtooth', fm: 40, fr: 29 }); Z(o, { f: 300, to: 900, d: 0.5, v: 0.24 }); },
    sweep: o => { Z(o, { f: 1700, to: 260, d: 0.26, v: 0.5, q: 1.3 }); T(o, { f: 130, to: 46, d: 0.24, v: 0.5 }); }, stomp: o => { T(o, { f: 105, to: 28, d: 0.7, v: 0.9 }); Z(o, { f: 1300, to: 80, d: 0.6, v: 0.55, type: 'lowpass' }); },
    broken: o => { T(o, { f: 660, to: 110, d: 0.7, v: 0.2, type: 'triangle' }); Z(o, { f: 3600, to: 500, d: 0.35, v: 0.3, q: 1.6 }); T(o, { f: 130, to: 40, d: 0.5, v: 0.45 }); },
  },
  // Character04: metal, martelo e faíscas
  character04: {
    0: o => { T(o, { f: 2100, to: 1900, d: 0.14, v: 0.16, type: 'triangle' }); T(o, { f: 3370, to: 3200, d: 0.09, v: 0.1 }); Z(o, { f: 3500, to: 6000, d: 0.05, v: 0.25 }); },
    1: o => { Z(o, { f: 500, to: 2400, d: 0.25, v: 0.26 }); T(o, { f: 300, to: 620, d: 0.15, v: 0.14, type: 'triangle' }); },
    2: o => { T(o, { f: 900, to: 900, d: 0.05, v: 0.25, type: 'square' }); Z(o, { f: 2600, to: 200, d: 0.4, v: 0.5, at: 0.14 }); T(o, { f: 150, to: 40, d: 0.4, v: 0.55, at: 0.14 }); },
    3: o => { for (let i = 0; i < 5; i++) T(o, { f: 1700 + i * 260, d: 0.13, v: 0.13, at: 0.28 + i * 0.018, type: 'triangle' }); Z(o, { f: 2500, d: 0.08, v: 0.4, at: 0.28 }); T(o, { f: 260, to: 90, d: 0.14, v: 0.4, at: 0.28 }); },
    4: o => { T(o, { f: 180, to: 540, d: 0.8, v: 0.2, a: 0.5, type: 'triangle' }); T(o, { f: 1480, d: 1.4, v: 0.25, at: 0.88 }); T(o, { f: 2217, d: 1.1, v: 0.15, at: 0.88 }); T(o, { f: 2960, d: 0.8, v: 0.1, at: 0.88 }); T(o, { f: 90, to: 32, d: 0.9, v: 0.7, at: 0.9 }); Z(o, { f: 1500, to: 120, d: 0.7, v: 0.4, at: 0.9 }); },
    hit: o => { T(o, { f: 2600, to: 2300, d: 0.07, v: 0.16, type: 'triangle' }); Z(o, { f: 4000, d: 0.04, v: 0.2 }); },
  },
  // Character05: aço que canta e um coro distante
  character05: {
    0: o => { Z(o, { f: 6200, to: 2200, d: 0.13, v: 0.2, q: 2.5 }); T(o, { f: 2350, to: 1760, d: 0.22, v: 0.08, type: 'triangle' }); T(o, { f: 440, to: 330, d: 0.14, v: 0.07 }); },
    1: o => { Z(o, { f: 1200, to: 5200, d: 0.18, v: 0.2, q: 1.6 }); T(o, { f: 392, to: 784, d: 0.2, v: 0.14, type: 'triangle' }); T(o, { f: 784, to: 392, d: 0.4, v: 0.07, at: 0.12 }); },
    2: o => { [392, 494, 587, 784].forEach((f, i) => T(o, { f, d: 0.8, v: 0.1, a: 0.12, at: 0.2 + i * 0.05, fm: 5, fr: 5.5 })); Z(o, { f: 900, to: 3400, d: 0.6, v: 0.08, a: 0.2 }); },
    3: o => { T(o, { f: 130, to: 70, d: 0.55, v: 0.35, type: 'sawtooth', fm: 26, fr: 19 }); Z(o, { f: 700, to: 2600, d: 0.3, v: 0.28, at: 0.2, q: 1.4 }); T(o, { f: 587, to: 294, d: 0.4, v: 0.1, at: 0.22 }); },
    4: o => { [147, 220, 294, 440, 587].forEach((f, i) => T(o, { f, to: f * 1.02, d: 1.6, v: 0.13, a: 0.5, at: i * 0.06, fm: 4, fr: 5 })); T(o, { f: 65, to: 42, d: 1.5, v: 0.6, a: 0.1, at: 0.75 }); Z(o, { f: 300, to: 2600, d: 1.1, v: 0.22, a: 0.6 }); },
    hit: o => { Z(o, { f: 4200, to: 1600, d: 0.08, v: 0.26, q: 2 }); T(o, { f: 1760, to: 1320, d: 0.1, v: 0.1, type: 'triangle' }); }, strike: o => { Z(o, { f: 2600, to: 420, d: 0.2, v: 0.34 }); T(o, { f: 170, to: 62, d: 0.24, v: 0.45, type: 'triangle' }); T(o, { f: 587, to: 392, d: 0.3, v: 0.08 }); },
  },
  // Character06: vento cortado, madeira e ferro
  character06: {
    0: o => { Z(o, { f: 520, to: 1900, d: 0.15, v: 0.26, q: 1.1 }); T(o, { f: 980, to: 860, d: 0.07, v: 0.09, type: 'square', at: 0.09 }); },
    1: o => { T(o, { f: 340, to: 300, d: 0.06, v: 0.3, type: 'triangle' }); Z(o, { f: 400, to: 2200, d: 0.4, v: 0.22, a: 0.08 }); },
    2: o => { for (let i = 0; i < 3; i++) { Z(o, { f: 700 + i * 160, to: 2600, d: 0.17, v: 0.28, at: 0.1 + i * 0.22, q: 1.3 }); T(o, { f: 1480 + i * 130, to: 1300, d: 0.1, v: 0.07, at: 0.16 + i * 0.22, type: 'triangle' }); } },
    3: o => { for (let i = 0; i < 6; i++) Z(o, { f: 2300, to: 3400, d: 0.05, v: 0.2, at: 0.18 + i * 0.085, q: 4 }); T(o, { f: 1250, to: 1100, d: 0.4, v: 0.09, at: 0.18, type: 'triangle', fm: 120, fr: 12 }); },
    4: o => { T(o, { f: 523, to: 1046, d: 0.55, v: 0.14, a: 0.3, type: 'triangle' }); for (let i = 0; i < 11; i++) { T(o, { f: 1500 + (i * 397) % 900, d: 0.12, v: 0.1, at: 1.1 + i * 0.32, type: 'triangle' }); T(o, { f: 150, to: 60, d: 0.12, v: 0.3, at: 1.12 + i * 0.32 }); } },
    hit: o => { T(o, { f: 1180, to: 980, d: 0.06, v: 0.16, type: 'square' }); Z(o, { f: 1500, to: 600, d: 0.08, v: 0.34 }); }, land: o => { T(o, { f: 210, to: 48, d: 0.3, v: 0.55 }); Z(o, { f: 1400, to: 160, d: 0.28, v: 0.4, type: 'lowpass' }); T(o, { f: 1320, d: 0.2, v: 0.08, type: 'triangle' }); },
  },
  // Character07: voz sintetizada, com vogais e eco
  character07: {
    0: o => { T(o, { f: 330, to: 262, d: 0.13, v: 0.16, type: 'sawtooth', fm: 14, fr: 38 }); T(o, { f: 990, to: 786, d: 0.12, v: 0.07 }); T(o, { f: 330, to: 262, d: 0.1, v: 0.05, at: 0.12, type: 'sawtooth' }); },
    1: o => { Z(o, { f: 5200, to: 7600, d: 0.42, v: 0.13, a: 0.08, q: 3 }); T(o, { f: 523, to: 131, d: 0.5, v: 0.1 }); },
    2: o => { T(o, { f: 175, to: 165, d: 0.42, v: 0.34, type: 'sawtooth', at: 0.28, fm: 9, fr: 27 }); T(o, { f: 700, to: 660, d: 0.38, v: 0.16, at: 0.28, fm: 14, fr: 27 }); T(o, { f: 1100, to: 1040, d: 0.34, v: 0.09, at: 0.28 }); T(o, { f: 88, to: 40, d: 0.5, v: 0.5, at: 0.3 }); },
    3: o => { [262, 330, 392, 523].forEach((f, i) => { T(o, { f, to: f * 1.01, d: 0.4, v: 0.12, type: 'sawtooth', at: 0.18 + i * 0.07, fm: 6, fr: 6 }); T(o, { f: f * 2, d: 0.4, v: 0.06, at: 0.18 + i * 0.07 }); }); },
    4: o => { Z(o, { f: 900, to: 3600, d: 0.7, v: 0.16, a: 0.5 }); for (const f of [147, 220, 294]) T(o, { f, to: f * 0.72, d: 1.5, v: 0.24, type: 'sawtooth', at: 0.9, fm: f * 0.09, fr: 31 }); T(o, { f: 880, to: 520, d: 1.2, v: 0.14, at: 0.9, fm: 60, fr: 17 }); T(o, { f: 80, to: 26, d: 1.4, v: 0.75, at: 0.9 }); Z(o, { f: 2400, to: 200, d: 1.1, v: 0.35, at: 0.9 }); },
    hit: o => { T(o, { f: 660, to: 440, d: 0.08, v: 0.16, type: 'sawtooth', fm: 40, fr: 60 }); },
  },
  // Character08: graves pesados e abafados, de quem pesa muito
  character08: {
    0: o => { Z(o, { f: 260, to: 1100, d: 0.18, v: 0.34, q: 0.8 }); T(o, { f: 120, to: 85, d: 0.15, v: 0.2, type: 'triangle' }); },
    1: o => { for (let i = 0; i < 5; i++) { T(o, { f: 92, to: 45, d: 0.14, v: 0.42, at: i * 0.21 }); Z(o, { f: 320, to: 140, d: 0.16, v: 0.24, at: i * 0.21, type: 'lowpass' }); } },
    2: o => { T(o, { f: 95, to: 190, d: 0.3, v: 0.4, type: 'triangle' }); T(o, { f: 285, to: 380, d: 0.4, v: 0.12, at: 0.05 }); Z(o, { f: 500, to: 200, d: 0.25, v: 0.3, type: 'lowpass' }); },
    3: o => { Z(o, { f: 420, to: 200, d: 0.12, v: 0.4 }); T(o, { f: 105, to: 70, d: 0.18, v: 0.45, type: 'sawtooth', at: 0.16, fm: 18, fr: 24 }); Z(o, { f: 300, to: 1700, d: 0.3, v: 0.3, at: 0.2 }); },
    4: o => { T(o, { f: 72, to: 105, d: 0.9, v: 0.45, type: 'sawtooth', a: 0.35, fm: 16, fr: 21 }); T(o, { f: 144, to: 84, d: 0.8, v: 0.3, type: 'sawtooth', at: 0.7, fm: 26, fr: 29 }); for (let i = 0; i < 3; i++) T(o, { f: 110, to: 48, d: 0.13, v: 0.6, at: 0.95 + i * 0.16 }); Z(o, { f: 200, to: 900, d: 0.8, v: 0.3, a: 0.4 }); },
    hit: o => { T(o, { f: 130, to: 42, d: 0.16, v: 0.65 }); Z(o, { f: 700, to: 220, d: 0.1, v: 0.4, type: 'lowpass' }); }, quake: o => { T(o, { f: 82, to: 28, d: 0.4, v: 0.7, at: 0.14 }); Z(o, { f: 600, to: 80, d: 0.4, v: 0.45, type: 'lowpass', at: 0.14 }); }, release: o => { T(o, { f: 160, to: 34, d: 0.6, v: 0.8 }); Z(o, { f: 2000, to: 120, d: 0.5, v: 0.55 }); T(o, { f: 380, to: 190, d: 0.4, v: 0.16 }); },
  },
  // Character09: lixa no metal, aço que bate e sinos de máquina
  character09: {
    0: o => { Z(o, { f: 900, to: 3300, d: 0.12, v: 0.24, q: 0.7 }); T(o, { f: 150, to: 95, d: 0.12, v: 0.2, type: 'sawtooth', fm: 60, fr: 90 }); },
    1: o => { Z(o, { f: 350, to: 2600, d: 0.26, v: 0.36, q: 0.6 }); T(o, { f: 140, to: 300, d: 0.2, v: 0.22, type: 'sawtooth', fm: 50, fr: 70 }); T(o, { f: 1175, d: 0.12, v: 0.08, at: 0.03, type: 'triangle' }); },
    2: o => { for (let i = 0; i < 6; i++) Z(o, { f: 2100 + i * 160, d: 0.035, v: 0.24, at: 0.05 + i * 0.032, q: 3 }); T(o, { f: 120, to: 48, d: 0.4, v: 0.65, at: 0.2 }); T(o, { f: 610, to: 560, d: 0.6, v: 0.13, at: 0.2, type: 'square', fm: 90, fr: 143 }); Z(o, { f: 1400, to: 260, d: 0.3, v: 0.4, at: 0.2 }); },
    3: o => { for (let i = 0; i < 5; i++) { T(o, { f: 1900 + (i * 370) % 800, d: 0.16, v: 0.12, at: 0.16 + i * 0.03, type: 'triangle' }); } Z(o, { f: 1200, to: 3400, d: 0.18, v: 0.25, at: 0.14 }); },
    4: o => { for (let i = 0; i < 12; i++) T(o, { f: i % 2 ? 880 : 740, d: 0.045, v: 0.12, at: i * 0.07, type: 'square' }); Z(o, { f: 600, to: 2400, d: 0.8, v: 0.14, a: 0.3 }); T(o, { f: 98, to: 196, d: 0.8, v: 0.25, a: 0.4, type: 'triangle' }); },
    hit: o => { T(o, { f: 165, to: 50, d: 0.13, v: 0.55 }); Z(o, { f: 2600, to: 900, d: 0.1, v: 0.4, q: 0.6 }); T(o, { f: 420, to: 260, d: 0.06, v: 0.1, type: 'sawtooth' }); }, prize: o => { [659, 784, 988, 1319, 1568].forEach((f, i) => { T(o, { f, d: 0.4, v: 0.14, at: i * 0.075, type: 'triangle' }); T(o, { f: f * 2, d: 0.2, v: 0.05, at: i * 0.075 }); }); T(o, { f: 82, to: 41, d: 0.7, v: 0.6 }); Z(o, { f: 900, to: 4200, d: 0.5, v: 0.2 }); },
  },
  // Character10: caixinha de música com um zumbido magnético por baixo
  character10: {
    0: o => { T(o, { f: 1319, to: 1397, d: 0.18, v: 0.14 }); T(o, { f: 2637, d: 0.1, v: 0.06 }); Z(o, { f: 6200, to: 3600, d: 0.08, v: 0.1, q: 2 }); },
    1: o => { T(o, { f: 98, to: 220, d: 0.24, v: 0.45, type: 'triangle', fm: 40, fr: 55 }); Z(o, { f: 700, to: 4200, d: 0.26, v: 0.26 }); T(o, { f: 1047, to: 1568, d: 0.25, v: 0.12, at: 0.04 }); },
    2: o => { [784, 988, 1175, 1568].forEach((f, i) => { T(o, { f, d: 0.7, v: 0.13, at: 0.12 + i * 0.09 }); T(o, { f: f * 2.01, d: 0.3, v: 0.05, at: 0.12 + i * 0.09 }); }); T(o, { f: 196, d: 0.9, v: 0.12, a: 0.2, type: 'triangle' }); },
    3: o => { T(o, { f: 440, to: 1760, d: 0.24, v: 0.13 }); T(o, { f: 70, to: 140, d: 0.3, v: 0.35, type: 'sawtooth', fm: 20, fr: 50 }); },
    4: o => { [523, 659, 784, 988, 1175, 1319].forEach((f, i) => T(o, { f, d: 1.6, v: 0.1, a: 0.06, at: i * 0.11, fm: 4, fr: 5 })); T(o, { f: 65, to: 98, d: 1.8, v: 0.5, a: 0.5, type: 'triangle', fm: 14, fr: 6 }); Z(o, { f: 1800, to: 7000, d: 1.2, v: 0.12, a: 0.6, q: 2 }); },
    hit: o => { T(o, { f: 1760, to: 1480, d: 0.09, v: 0.16 }); T(o, { f: 180, to: 90, d: 0.07, v: 0.2, type: 'triangle' }); }, pull: o => { T(o, { f: 980, to: 160, d: 0.3, v: 0.2, fm: 60, fr: 48 }); T(o, { f: 120, to: 50, d: 0.3, v: 0.45, at: 0.06 }); T(o, { f: 1568, d: 0.35, v: 0.08, at: 0.12 }); },
  },
  // Character11: líquido sob pressão, estalos molhados e um zunido fino
  character11: {
    0: o => { Z(o, { f: 2600, to: 6800, d: 0.07, v: 0.2, q: 2.2 }); T(o, { f: 520, to: 1250, d: 0.06, v: 0.12 }); T(o, { f: 190, to: 120, d: 0.07, v: 0.14, type: 'triangle' }); },
    1: o => { Z(o, { f: 420, to: 1700, d: 0.36, v: 0.28, q: 1.4 }); for (let i = 0; i < 5; i++) T(o, { f: 260 + (i * 137) % 220, to: 620, d: 0.06, v: 0.12, at: i * 0.07 }); },
    2: o => { T(o, { f: 300, to: 1900, d: 0.46, v: 0.13, a: 0.3 }); Z(o, { f: 900, to: 5200, d: 0.44, v: 0.12, a: 0.34, q: 5 }); T(o, { f: 2900, to: 380, d: 0.24, v: 0.2, at: 0.5, type: 'sawtooth' }); Z(o, { f: 7200, to: 1400, d: 0.3, v: 0.4, at: 0.5, q: 0.7 }); T(o, { f: 130, to: 42, d: 0.35, v: 0.6, at: 0.5 }); },
    3: o => { T(o, { f: 180, to: 420, d: 0.2, v: 0.24, fm: 60, fr: 26 }); Z(o, { f: 700, to: 2200, d: 0.2, v: 0.2, q: 1.8, at: 0.04 }); T(o, { f: 640, to: 1500, d: 1.0, v: 0.05, at: 0.35, a: 0.8, fm: 90, fr: 14 }); },
    4: o => { for (let i = 0; i < 6; i++) { T(o, { f: 62, to: 40, d: 0.12, v: 0.6, at: i * 0.13 - i * i * 0.004 }); T(o, { f: 92, to: 55, d: 0.08, v: 0.3, at: 0.05 + i * 0.12 }); } Z(o, { f: 300, to: 4200, d: 0.6, v: 0.24, a: 0.45, q: 1.2 }); T(o, { f: 196, to: 392, d: 0.7, v: 0.18, at: 0.6, type: 'sawtooth', fm: 12, fr: 9 }); },
    hit: o => { Z(o, { f: 1900, to: 520, d: 0.07, v: 0.32, q: 1.5 }); T(o, { f: 760, to: 260, d: 0.06, v: 0.14 }); },
    burst: o => { T(o, { f: 150, to: 40, d: 0.3, v: 0.6 }); Z(o, { f: 5200, to: 700, d: 0.26, v: 0.5, q: 0.7 }); for (let i = 0; i < 6; i++) T(o, { f: 1800 + (i * 530) % 1500, to: 900, d: 0.05, v: 0.09, at: 0.02 + i * 0.022 }); },
    nova: o => { T(o, { f: 130, to: 26, d: 0.65, v: 0.9 }); Z(o, { f: 6400, to: 260, d: 0.6, v: 0.65, q: 0.5 }); T(o, { f: 1300, to: 180, d: 0.4, v: 0.2, type: 'sawtooth' }); for (let i = 0; i < 9; i++) T(o, { f: 1600 + (i * 610) % 2000, to: 800, d: 0.07, v: 0.09, at: 0.03 + i * 0.03 }); },
  },
  // Character12: palmas secas, pancada grave e pedra rachando
  character12: {
    0: o => { Z(o, { f: 380, to: 1700, d: 0.13, v: 0.3, q: 0.9 }); T(o, { f: 105, to: 70, d: 0.12, v: 0.25, type: 'triangle' }); },
    1: o => { for (let i = 0; i < 4; i++) { T(o, { f: 88, to: 44, d: 0.1, v: 0.5, at: i * 0.1 }); Z(o, { f: 260, to: 120, d: 0.1, v: 0.2, at: i * 0.1, type: 'lowpass' }); } Z(o, { f: 300, to: 2000, d: 0.38, v: 0.26 }); },
    2: o => { for (const t of [0.09, 0.098, 0.108]) Z(o, { f: 1500, to: 1100, d: 0.045, v: 0.6, at: t, q: 0.8, a: 0.001 }); T(o, { f: 240, to: 160, d: 0.06, v: 0.3, at: 0.09, type: 'triangle' }); },
    3: o => { Z(o, { f: 300, to: 900, d: 0.28, v: 0.14, a: 0.2 }); T(o, { f: 115, to: 30, d: 0.5, v: 0.85, at: 0.32 }); Z(o, { f: 1300, to: 120, d: 0.45, v: 0.55, at: 0.32, type: 'lowpass' }); },
    4: o => { for (const t of [0.18, 0.44, 0.7]) { Z(o, { f: 1400, to: 900, d: 0.06, v: 0.6, at: t, q: 0.7, a: 0.001 }); T(o, { f: 70, to: 48, d: 0.2, v: 0.6, at: t }); } T(o, { f: 98, to: 147, d: 0.8, v: 0.3, at: 0.7, type: 'sawtooth', fm: 14, fr: 20 }); T(o, { f: 294, to: 440, d: 0.7, v: 0.12, at: 0.72, type: 'square' }); },
    hit: o => { T(o, { f: 150, to: 44, d: 0.16, v: 0.7 }); Z(o, { f: 1500, to: 320, d: 0.08, v: 0.42 }); },
    swap: o => { T(o, { f: 420, to: 1500, d: 0.1, v: 0.18 }); T(o, { f: 1500, to: 420, d: 0.12, v: 0.16, at: 0.06 }); Z(o, { f: 800, to: 5200, d: 0.16, v: 0.22, q: 2 }); },
    crack: o => { T(o, { f: 95 + Math.random() * 40, to: 40, d: 0.12, v: 0.34 }); Z(o, { f: 900 + Math.random() * 700, to: 260, d: 0.12, v: 0.3 }); },
    wall: o => { T(o, { f: 90, to: 28, d: 0.45, v: 0.9 }); Z(o, { f: 1800, to: 140, d: 0.4, v: 0.6 }); T(o, { f: 300, to: 110, d: 0.12, v: 0.3, type: 'square' }); },
  },
  ...more(T, Z),
};
const UI = {
  click: o => T(o, { f: 660, to: 880, d: 0.06, v: 0.12, type: 'triangle' }), select: o => { T(o, { f: 440, d: 0.12, v: 0.14, type: 'triangle' }); T(o, { f: 660, d: 0.2, v: 0.14, at: 0.07, type: 'triangle' }); },
  hitmark: o => T(o, { f: 1900, to: 1500, d: 0.035, v: 0.12, type: 'square' }), crit: o => T(o, { f: 2500, to: 1700, d: 0.06, v: 0.14, type: 'square' }), kill: o => { T(o, { f: 520, d: 0.1, v: 0.2, type: 'triangle' }); T(o, { f: 780, d: 0.1, v: 0.2, at: 0.08, type: 'triangle' }); T(o, { f: 1040, d: 0.28, v: 0.2, at: 0.16, type: 'triangle' }); },
  hurt: o => { T(o, { f: 170, to: 80, d: 0.12, v: 0.32, type: 'triangle' }); }, death: o => T(o, { f: 300, to: 50, d: 0.9, v: 0.35, type: 'sawtooth' }), heal: o => { T(o, { f: 600, to: 1200, d: 0.25, v: 0.16 }); T(o, { f: 900, to: 1800, d: 0.25, v: 0.1, at: 0.07 }); }, jump: o => Z(o, { f: 400, to: 900, d: 0.08, v: 0.08 }), land: o => T(o, { f: 110, to: 50, d: 0.09, v: 0.22 }), step: o => Z(o, { f: 260 + Math.random() * 120, d: 0.045, v: 0.09, type: 'lowpass' }),
  ult: o => { T(o, { f: 392, d: 0.15, v: 0.15, type: 'triangle' }); T(o, { f: 587, d: 0.15, v: 0.15, at: 0.1, type: 'triangle' }); T(o, { f: 784, d: 0.4, v: 0.18, at: 0.2, type: 'triangle' }); }, capture: o => { [523, 659, 784].forEach((f, i) => T(o, { f, d: 0.35, v: 0.15, at: i * 0.1, type: 'triangle' })); }, lost: o => { [523, 440, 349].forEach((f, i) => T(o, { f, d: 0.35, v: 0.15, at: i * 0.1, type: 'triangle' })); },
  // cenas de MVP: corte de câmera, quadro final e o nome batendo
  swish: o => { Z(o, { f: 500, to: 3800, d: 0.22, v: 0.2, a: 0.08, q: 0.9 }); T(o, { f: 90, to: 60, d: 0.2, v: 0.12 }); }, boom: o => { T(o, { f: 120, to: 28, d: 0.7, v: 0.9 }); Z(o, { f: 2600, to: 120, d: 0.5, v: 0.5, type: 'lowpass' }); }, tick: o => T(o, { f: 1800, to: 1500, d: 0.04, v: 0.12, type: 'triangle' }), chime: o => [1047, 1319, 1568].forEach((f, i) => T(o, { f, d: 0.5, v: 0.08, at: i * 0.06 })),
  mvp: o => { T(o, { f: 58, to: 34, d: 1.1, v: 0.8 }); Z(o, { f: 5200, to: 300, d: 0.5, v: 0.35, q: 0.5 }); [392, 523, 659, 784, 1047].forEach((f, i) => { T(o, { f, d: 1.3 - i * 0.1, v: 0.12, at: 0.22 + i * 0.045, type: 'triangle' }); T(o, { f: f * 0.5, d: 1.1, v: 0.09, at: 0.22 + i * 0.045, type: 'sawtooth', fm: 3, fr: 5 }); }); },
  stamp: o => { T(o, { f: 170, to: 42, d: 0.26, v: 0.8 }); Z(o, { f: 1600, to: 240, d: 0.12, v: 0.45 }); },
  win: o => [523, 659, 784, 1047].forEach((f, i) => { T(o, { f, d: 0.6, v: 0.17, at: i * 0.14, type: 'triangle' }); T(o, { f: f / 2, d: 0.6, v: 0.12, at: i * 0.14 }); }), lose: o => [392, 349, 311, 261].forEach((f, i) => T(o, { f, d: 0.7, v: 0.16, at: i * 0.18, type: 'triangle' })), reload: o => { Z(o, { f: 1700, to: 900, d: 0.05, v: 0.2, q: 2 }); T(o, { f: 300, to: 210, d: 0.07, v: 0.16, type: 'triangle', at: 0.05 }); }, loaded: o => { T(o, { f: 420, to: 640, d: 0.05, v: 0.2, type: 'triangle' }); Z(o, { f: 3200, d: 0.03, v: 0.22, at: 0.05, q: 2 }); T(o, { f: 980, d: 0.1, v: 0.12, at: 0.06, type: 'triangle' }); }, beep: o => T(o, { f: 880, d: 0.09, v: 0.12 }), pad: o => T(o, { f: 260, to: 1100, d: 0.28, v: 0.25 }),
};
let active = 0;
function play(fn, pos, gain = 1) {
  if (!fn || !ctx || ctx.state !== 'running') return; const g = ctx.createGain(); let v = gain, pan = 0;
  if (pos) { const dx = pos.x - listener.x, dz = pos.z - listener.z, d = Math.hypot(dx, dz, pos.y - listener.y); v *= Math.min(1, 7 / (d + 3)) * Math.max(0, 1 - d / 60); if (v < 0.02) return; pan = d > 0.5 ? (dx * listener.rx + dz * listener.rz) / d * 0.75 : 0; }
  // na briga cheia, os sons fracos cedem a vez; os do próprio jogador e os de perto sempre tocam
  if (active > (v > 0.5 ? 44 : 22)) return; g.gain.value = v; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(master); } else g.connect(master);
  active++; fn(g); setTimeout(() => active--, 600); setTimeout(() => g.disconnect(), 3000);
}
export const sfx = (hero, key, pos, gain) => play(SFX[hero]?.[key], pos, gain);
export const ui = (key, gain, pos) => play(UI[key], pos, gain);
export const SOUND_KEYS = Object.fromEntries(Object.entries(SFX).map(([k, v]) => [k, Object.keys(v)]));
