// Todos os sons são sintetizados aqui, sem arquivos. Cada personagem tem suas próprias receitas.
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
  // Character03: sopros graves e sussurros de sombra
  character03: {
    0: o => { Z(o, { f: 3800, to: 900, d: 0.12, v: 0.22, q: 3 }); T(o, { f: 300, to: 130, d: 0.1, v: 0.12, type: 'triangle' }); },
    1: o => { T(o, { f: 220, to: 50, d: 0.7, v: 0.35, fm: 25, fr: 7 }); Z(o, { f: 1200, to: 160, d: 0.7, v: 0.25, type: 'lowpass' }); },
    2: o => { T(o, { f: 160, to: 70, d: 0.5, v: 0.4, type: 'sawtooth', fm: 45, fr: 31, at: 0.3 }); Z(o, { f: 500, to: 180, d: 0.5, v: 0.3, at: 0.3 }); T(o, { f: 520, to: 260, d: 0.45, v: 0.14, at: 0.42, type: 'triangle' }); },
    3: o => { Z(o, { f: 240, to: 1400, d: 0.5, v: 0.3, q: 2, a: 0.2 }); T(o, { f: 80, to: 170, d: 0.4, v: 0.3, a: 0.2 }); T(o, { f: 190, to: 60, d: 0.35, v: 0.45, at: 0.65, type: 'triangle' }); },
    4: o => { T(o, { f: 52, to: 40, d: 2.2, v: 0.6, a: 0.7 }); T(o, { f: 156, to: 98, d: 2, v: 0.2, a: 0.7, type: 'sawtooth', fm: 8, fr: 3 }); Z(o, { f: 180, to: 700, d: 1.8, v: 0.3, a: 0.8 }); },
    hit: o => { Z(o, { f: 2400, to: 700, d: 0.08, v: 0.32, q: 2 }); }, bite: o => { Z(o, { f: 900, to: 250, d: 0.12, v: 0.4 }); T(o, { f: 240, to: 100, d: 0.12, v: 0.25, type: 'sawtooth' }); },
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
};
const UI = {
  click: o => T(o, { f: 660, to: 880, d: 0.06, v: 0.12, type: 'triangle' }), select: o => { T(o, { f: 440, d: 0.12, v: 0.14, type: 'triangle' }); T(o, { f: 660, d: 0.2, v: 0.14, at: 0.07, type: 'triangle' }); },
  hitmark: o => T(o, { f: 1900, to: 1500, d: 0.035, v: 0.12, type: 'square' }), crit: o => T(o, { f: 2500, to: 1700, d: 0.06, v: 0.14, type: 'square' }), kill: o => { T(o, { f: 520, d: 0.1, v: 0.2, type: 'triangle' }); T(o, { f: 780, d: 0.1, v: 0.2, at: 0.08, type: 'triangle' }); T(o, { f: 1040, d: 0.28, v: 0.2, at: 0.16, type: 'triangle' }); },
  hurt: o => { T(o, { f: 170, to: 80, d: 0.12, v: 0.32, type: 'triangle' }); }, death: o => T(o, { f: 300, to: 50, d: 0.9, v: 0.35, type: 'sawtooth' }), heal: o => { T(o, { f: 600, to: 1200, d: 0.25, v: 0.16 }); T(o, { f: 900, to: 1800, d: 0.25, v: 0.1, at: 0.07 }); }, jump: o => Z(o, { f: 400, to: 900, d: 0.08, v: 0.08 }), land: o => T(o, { f: 110, to: 50, d: 0.09, v: 0.22 }), step: o => Z(o, { f: 260 + Math.random() * 120, d: 0.045, v: 0.09, type: 'lowpass' }),
  ult: o => { T(o, { f: 392, d: 0.15, v: 0.15, type: 'triangle' }); T(o, { f: 587, d: 0.15, v: 0.15, at: 0.1, type: 'triangle' }); T(o, { f: 784, d: 0.4, v: 0.18, at: 0.2, type: 'triangle' }); }, capture: o => { [523, 659, 784].forEach((f, i) => T(o, { f, d: 0.35, v: 0.15, at: i * 0.1, type: 'triangle' })); }, lost: o => { [523, 440, 349].forEach((f, i) => T(o, { f, d: 0.35, v: 0.15, at: i * 0.1, type: 'triangle' })); },
  win: o => [523, 659, 784, 1047].forEach((f, i) => { T(o, { f, d: 0.6, v: 0.17, at: i * 0.14, type: 'triangle' }); T(o, { f: f / 2, d: 0.6, v: 0.12, at: i * 0.14 }); }), lose: o => [392, 349, 311, 261].forEach((f, i) => T(o, { f, d: 0.7, v: 0.16, at: i * 0.18, type: 'triangle' })), beep: o => T(o, { f: 880, d: 0.09, v: 0.12 }), pad: o => T(o, { f: 260, to: 1100, d: 0.28, v: 0.25 }),
};
let active = 0;
function play(fn, pos, gain = 1) {
  if (!fn || !ctx || ctx.state !== 'running' || active > 26) return; const g = ctx.createGain(); let v = gain, pan = 0;
  if (pos) { const dx = pos.x - listener.x, dz = pos.z - listener.z, d = Math.hypot(dx, dz, pos.y - listener.y); v *= Math.min(1, 7 / (d + 3)) * Math.max(0, 1 - d / 60); if (v < 0.02) return; pan = d > 0.5 ? (dx * listener.rx + dz * listener.rz) / d * 0.75 : 0; }
  g.gain.value = v; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(master); } else g.connect(master);
  active++; fn(g); setTimeout(() => { active--; g.disconnect(); }, 3000);
}
export const sfx = (hero, key, pos, gain) => play(SFX[hero]?.[key], pos, gain);
export const ui = (key, gain, pos) => play(UI[key], pos, gain);
export const SOUND_KEYS = Object.fromEntries(Object.entries(SFX).map(([k, v]) => [k, Object.keys(v)]));
