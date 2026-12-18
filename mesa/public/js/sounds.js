// Sons da mesa, gerados no navegador (sem arquivos de áudio): dados batendo, cartas, miniaturas,
// holograma e avisos. Liga/desliga e volume ficam salvos no aparelho (Configurações).
import { store } from './util.js';

const LS_ON = 'mesa.som', LS_VOL = 'mesa.volume';
let ctx = null, master = null, noiseBuf = null;
let lastAt = {};

export const sound = {
  get on() { return store('local', LS_ON) !== 'off'; },
  set on(v) { store('local', LS_ON, v ? 'on' : 'off'); },
  get volume() { const v = parseFloat(store('local', LS_VOL)); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.7; },
  set volume(v) { store('local', LS_VOL, String(Math.min(1, Math.max(0, v)))); if (master) master.gain.value = this.volume; },
  played: [],          // nomes dos últimos sons (ajuda nos testes)
};

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch { return null; }
  master = ctx.createGain();
  master.gain.value = sound.volume;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp); comp.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

// iPhone e Android só tocam som depois de um toque: destrava no primeiro toque ou tecla
export function unlockSound() {
  const go = () => {
    const c = audio();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
    if (c && c.state === 'running') for (const t of ['pointerdown', 'keydown', 'touchend']) window.removeEventListener(t, go, true);
  };
  for (const t of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(t, go, true);
}

function ready(name, gap = 0) {
  sound.played.push(name); if (sound.played.length > 40) sound.played.shift();
  if (!sound.on || document.visibilityState === 'hidden') return null;
  const c = audio();
  if (!c || c.state !== 'running') return null;
  const now = performance.now();
  if (gap && now - (lastAt[name] || 0) < gap) return null;
  lastAt[name] = now;
  return c;
}

function tone(c, { f = 440, f2 = null, type = 'sine', at = 0, dur = 0.2, vol = 0.3, attack = 0.005 }) {
  const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(c, { at = 0, dur = 0.1, vol = 0.3, type = 'bandpass', f = 2000, f2 = null, q = 1 }) {
  const t = c.currentTime + at;
  const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
  src.buffer = noiseBuf;
  flt.type = type; flt.Q.value = q;
  flt.frequency.setValueAtTime(f, t);
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(flt); flt.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.3); src.stop(t + dur + 0.02);
}

const rnd = (a, b) => a + Math.random() * (b - a);

export const sfx = {
  // dado batendo na mesa (força de 0 a 1)
  dice(strength = 0.5) {
    const c = ready('dice', 35); if (!c) return;
    const s = Math.min(1, Math.max(0.15, strength));
    noise(c, { dur: 0.05 + s * 0.04, vol: 0.25 * s, f: rnd(2600, 4200), q: 2.5 });
    tone(c, { f: rnd(700, 1300), f2: rnd(500, 700), type: 'triangle', dur: 0.06 + s * 0.05, vol: 0.22 * s });
    tone(c, { f: rnd(160, 220), type: 'sine', dur: 0.08, vol: 0.18 * s });
  },
  // holograma aparecendo
  holo(kind = '') {
    const c = ready('holo:' + kind); if (!c) return;
    if (kind === 'crit') {
      [523, 659, 784, 1047].forEach((f, i) => { tone(c, { f, type: 'triangle', at: i * 0.08, dur: 0.5, vol: 0.16 }); tone(c, { f: f * 2, at: i * 0.08, dur: 0.35, vol: 0.05 }); });
      noise(c, { at: 0.3, dur: 0.6, vol: 0.05, type: 'highpass', f: 6000 });
    } else if (kind === 'fumble') {
      tone(c, { f: 330, f2: 140, type: 'sawtooth', dur: 0.7, vol: 0.08 });
      tone(c, { f: 220, f2: 90, type: 'triangle', dur: 0.8, vol: 0.14 });
    } else {
      tone(c, { f: 880, f2: 1320, dur: 0.35, vol: 0.12 });
      tone(c, { f: 1320, at: 0.07, dur: 0.45, vol: 0.08 });
      noise(c, { dur: 0.4, vol: 0.03, type: 'highpass', f: 7000 });
    }
  },
  card() { const c = ready('card', 60); if (c) noise(c, { dur: 0.16, vol: 0.28, f: 1200, f2: 5000, q: 0.8 }); },
  flip() {
    const c = ready('flip', 60); if (!c) return;
    noise(c, { dur: 0.09, vol: 0.25, f: 3000, f2: 1500, q: 1.2 });
    noise(c, { at: 0.08, dur: 0.04, vol: 0.3, f: 2500, q: 3 });
  },
  shuffle() {
    const c = ready('shuffle', 300); if (!c) return;
    for (let i = 0; i < 16; i++) noise(c, { at: i * 0.035 + rnd(0, 0.01), dur: 0.03, vol: rnd(0.08, 0.16), f: rnd(2500, 4500), q: 2 });
    noise(c, { at: 0.6, dur: 0.08, vol: 0.2, f: 1800, q: 1.5 });
  },
  pick() { const c = ready('pick', 80); if (c) tone(c, { f: 420, f2: 620, type: 'triangle', dur: 0.07, vol: 0.08 }); },
  drop() {
    const c = ready('drop', 80); if (!c) return;
    tone(c, { f: 190, f2: 120, type: 'sine', dur: 0.12, vol: 0.25 });
    noise(c, { dur: 0.05, vol: 0.12, f: 1500, q: 2 });
  },
  ping() { const c = ready('ping', 250); if (c) { tone(c, { f: 988, dur: 0.18, vol: 0.08 }); tone(c, { f: 1319, at: 0.09, dur: 0.25, vol: 0.07 }); } },
  bell() {
    const c = ready('bell', 400); if (!c) return;
    [0, 0.22].forEach(at => { tone(c, { f: 1568, at, dur: 0.9, vol: 0.12 }); tone(c, { f: 3136, at, dur: 0.5, vol: 0.04 }); tone(c, { f: 784, at, dur: 0.6, vol: 0.06 }); });
  },
  // dente do jacaré: um clique de plástico
  tooth() {
    const c = ready('tooth', 60); if (!c) return;
    noise(c, { dur: 0.03, vol: 0.3, f: 3500, q: 4 });
    tone(c, { f: 900, f2: 600, type: 'square', dur: 0.04, vol: 0.05 });
  },
  // jacaré fechando a boca: estalo forte e um rosnado
  bite() {
    const c = ready('bite', 300); if (!c) return;
    noise(c, { dur: 0.06, vol: 0.5, f: 1800, q: 1.5 });
    tone(c, { f: 140, f2: 60, type: 'sawtooth', at: 0.03, dur: 0.35, vol: 0.16 });
    noise(c, { at: 0.05, dur: 0.3, vol: 0.12, type: 'lowpass', f: 500 });
  },
  // pulinho do boneco andando no mapa 3D: um "boing" bem baixinho
  hop() {
    const c = ready('hop', 120); if (!c) return;
    tone(c, { f: 260 + Math.random() * 60, f2: 520, type: 'sine', dur: 0.09, vol: 0.035 });
  },
  // golpe no ar e pancada no alvo
  swing() {
    const c = ready('swing', 150); if (!c) return;
    noise(c, { dur: 0.18, vol: 0.22, type: 'bandpass', f: 900, f2: 3200, q: 0.8 });
  },
  hit() {
    const c = ready('hit', 120); if (!c) return;
    noise(c, { dur: 0.08, vol: 0.4, type: 'lowpass', f: 900 });
    tone(c, { f: 180, f2: 70, type: 'triangle', dur: 0.18, vol: 0.18 });
  },
  test() { sfx.ping(); },
};
