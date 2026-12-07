// audio.js — efeitos sonoros e música ambiente sintetizados com Web Audio (sem arquivos externos).
// O áudio só inicia após o primeiro toque/clique (exigência do iOS/Safari: nada toca antes disso).
// 3.0: quatro volumes separados (efeitos, música, ambiente, interface), ambiente sonoro por ilha
// (vento, mar, fogo, sussurros) e trilha procedural com escala própria de cada ilha.

export class AudioSystem {
  constructor(game) { this.game = game; this.ctx = null; this.sfxVol = 0.8; this.musicVol = 0.4; this.ambVol = 0.6; this.uiVol = 0.8; this.last = {}; this.region = 'alvorecer'; this.night = 0; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
      this.sfx = this.ctx.createGain(); this.sfx.gain.value = this.sfxVol; this.sfx.connect(this.master);
      this.mus = this.ctx.createGain(); this.mus.gain.value = this.musicVol * 0.25; this.mus.connect(this.master);
      this.amb = this.ctx.createGain(); this.amb.gain.value = this.ambVol * 0.5; this.amb.connect(this.master);
      this.uib = this.ctx.createGain(); this.uib.gain.value = this.uiVol; this.uib.connect(this.master);
      const len = this.ctx.sampleRate * 1; this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.startMusic(); this.startAmbience();
    } catch (e) { this.ctx = null; }
  }
  setVolumes(sfx, music, amb = this.ambVol, ui = this.uiVol) {
    this.sfxVol = sfx; this.musicVol = music; this.ambVol = amb; this.uiVol = ui;
    if (this.ctx) { this.sfx.gain.value = sfx; this.mus.gain.value = music * 0.25; this.amb.gain.value = amb * 0.5; this.uib.gain.value = ui; }
  }
  setRegion(region, night = 0) { this.region = region || 'alvorecer'; this.night = night; }
  tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0, dest) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.dest || this.sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, vol = 0.3, f0 = 2000, f1 = 400, q = 1, delay = 0, type = 'bandpass') {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.dest || this.sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  play(name) {
    if (!this.ctx) return;
    if (UI_SOUNDS.has(name)) { if (this.uiVol <= 0) return; this.dest = this.uib; } else { if (this.sfxVol <= 0) return; this.dest = null; }
    const now = performance.now();
    if (this.last[name] && now - this.last[name] < 45) return;
    this.last[name] = now;
    const r = 1 + (Math.random() - 0.5) * 0.12;
    switch (name) {
      case 'swing': this.noise(0.16, 0.25, 3500 * r, 600, 1.5); break;
      case 'swingHeavy': this.noise(0.28, 0.35, 1800 * r, 250, 1.2); break;
      case 'hit': this.noise(0.12, 0.5, 900, 120, 0.8, 0, 'lowpass'); this.tone(150 * r, 0.12, 'triangle', 0.35, 0.5); break;
      case 'crit': this.noise(0.18, 0.55, 1400, 150, 0.8, 0, 'lowpass'); this.tone(880 * r, 0.15, 'square', 0.12, 0.6); this.tone(220, 0.18, 'triangle', 0.35, 0.4); break;
      case 'hurt': this.tone(220 * r, 0.22, 'sawtooth', 0.18, 0.5); this.noise(0.15, 0.3, 700, 150, 1, 0, 'lowpass'); break;
      case 'block': this.tone(1200 * r, 0.12, 'square', 0.1, 0.8); this.noise(0.08, 0.3, 4000, 2000, 2); break;
      case 'parry': this.tone(1500, 0.3, 'triangle', 0.22, 1.2); this.tone(2250, 0.3, 'sine', 0.15, 1.2, 0.03); break;
      case 'dodge': this.noise(0.25, 0.2, 800, 2400, 1); break;
      case 'jump': this.tone(300 * r, 0.12, 'sine', 0.12, 1.8); break;
      case 'magic': this.tone(600 * r, 0.25, 'sine', 0.18, 2.2); this.tone(900 * r, 0.2, 'triangle', 0.08, 1.6, 0.02); break;
      case 'fire': this.noise(0.4, 0.35, 600, 2500, 0.7); this.tone(200, 0.35, 'sawtooth', 0.08, 2); break;
      case 'explosion': this.noise(0.6, 0.6, 1200, 60, 0.5, 0, 'lowpass'); this.tone(90, 0.5, 'sine', 0.4, 0.4); break;
      case 'ice': this.tone(1800, 0.5, 'sine', 0.12, 0.6); this.noise(0.5, 0.25, 6000, 2000, 3); break;
      case 'heal': [523, 659, 784].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.12, 1, i * 0.08)); break;
      case 'shout': this.tone(140, 0.45, 'sawtooth', 0.2, 1.4); this.noise(0.4, 0.2, 500, 900, 1); break;
      case 'slam': this.noise(0.7, 0.7, 500, 40, 0.5, 0, 'lowpass'); this.tone(60, 0.6, 'sine', 0.5, 0.5); break;
      case 'dash': this.noise(0.3, 0.3, 1000, 4000, 1); break;
      case 'throw': this.noise(0.15, 0.25, 2500, 5000, 2); break;
      case 'charge': this.tone(200, 0.4, 'triangle', 0.08, 2.5); break;
      case 'bow': this.tone(400, 0.1, 'triangle', 0.12, 0.5); this.noise(0.15, 0.2, 3000, 6000, 2); break;
      case 'growl': this.tone(90 * r, 0.35, 'sawtooth', 0.15, 0.7); break;
      case 'slime': this.tone(300 * r, 0.18, 'sine', 0.18, 0.4); break;
      case 'die': this.tone(300 * r, 0.4, 'triangle', 0.15, 0.3); this.noise(0.3, 0.2, 1500, 200, 1); break;
      case 'bossdie': this.noise(1.4, 0.7, 800, 40, 0.5, 0, 'lowpass'); [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.6, 'triangle', 0.15, 1, 0.3 + i * 0.12)); break;
      case 'coin': this.tone(1320, 0.08, 'square', 0.06, 1); this.tone(1760, 0.12, 'square', 0.06, 1, 0.06); break;
      case 'chest': [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.15, 1, i * 0.07)); break;
      case 'thunder': this.noise(1.8, 0.55, 300, 30, 0.4, 0, 'lowpass'); this.tone(45, 1.2, 'sine', 0.3, 0.6); break;
      case 'splash': this.noise(0.35, 0.3, 2500, 600, 1); break;
      case 'gather': this.tone(700 * r, 0.1, 'triangle', 0.12, 1.3); this.noise(0.1, 0.15, 3000, 1500, 2); break;
      case 'potion': this.tone(500, 0.25, 'sine', 0.15, 1.8); this.tone(800, 0.2, 'sine', 0.1, 1.5, 0.08); break;
      case 'equip': this.noise(0.1, 0.25, 3000, 1500, 3); this.tone(900, 0.08, 'square', 0.05, 1); break;
      case 'click': this.tone(800, 0.05, 'square', 0.05, 1); break;
      case 'learn': [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.12, 1, i * 0.06)); break;
      case 'levelup': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.14, 1, i * 0.09)); break;
      case 'quest': [587, 784].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.14, 1, i * 0.1)); break;
      case 'questdone': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.15, 1, i * 0.11)); break;
      case 'discover': [392, 523, 659].forEach((f, i) => this.tone(f, 0.6, 'sine', 0.12, 1, i * 0.15)); break;
      case 'secret': [659, 831, 988, 1319].forEach((f, i) => this.tone(f, 0.7, 'sine', 0.12, 1, i * 0.13)); break;
      case 'achievement': [659, 784, 988, 1319].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.13, 1, i * 0.1)); this.tone(1976, 0.8, 'sine', 0.05, 1, 0.45); break;
      case 'notify': this.tone(880, 0.12, 'sine', 0.08, 1); this.tone(1175, 0.16, 'sine', 0.06, 1, 0.07); break;
      case 'mail': this.tone(1047, 0.12, 'triangle', 0.08, 1); this.tone(1319, 0.12, 'triangle', 0.08, 1, 0.1); break;
      case 'error': this.tone(220, 0.15, 'square', 0.05, 0.8); break;
      case 'mount': this.noise(0.3, 0.2, 600, 300, 1, 0, 'lowpass'); this.tone(180, 0.25, 'triangle', 0.1, 1.3); break;
      case 'hoof': this.noise(0.06, 0.12, 900, 300, 2, 0, 'lowpass'); break;
      case 'enchant': [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.09, 1.02, i * 0.07)); this.noise(0.6, 0.12, 6000, 3000, 4); break;
      case 'status': this.tone(500 * r, 0.15, 'sine', 0.08, 0.7); break;
      case 'interrupt': this.tone(1000, 0.12, 'square', 0.08, 0.5); this.noise(0.1, 0.3, 3000, 800, 2); break;
      case 'perfect': this.tone(1760, 0.35, 'sine', 0.14, 1); this.tone(2637, 0.35, 'sine', 0.08, 1, 0.05); break;
      case 'bossroar': this.tone(70, 1.2, 'sawtooth', 0.25, 0.6); this.noise(1.2, 0.4, 400, 60, 0.6, 0, 'lowpass'); break;
      case 'forge': this.tone(1500, 0.4, 'square', 0.08, 0.9); this.noise(0.2, 0.4, 5000, 2000, 2); this.tone(1500, 0.4, 'square', 0.06, 0.9, 0.25); break;
    }
  }
  // Música ambiente procedural: arpejos com a escala de cada ilha
  startMusic() {
    const chords = [[0, 2, 4], [3, 5, 7], [1, 3, 5], [2, 4, 6]];
    let step = 0;
    const tick = () => {
      if (!this.ctx) return;
      if (this.musicVol > 0 && this.ctx.state === 'running') {
        const scale = SCALES[ISLAND_OF(this.region)] || SCALES.alvorecer;
        const ch = chords[Math.floor(step / 8) % chords.length];
        if (step % 8 === 0) for (const i of ch) this.tone(scale[i] / 2, 3.2, 'sine', 0.05, 1, 0, this.mus);
        if (Math.random() < 0.55) this.tone(scale[ch[Math.floor(Math.random() * 3)]] * (Math.random() < 0.3 ? 2 : 1), 1.2, 'triangle', 0.045, 1, 0, this.mus);
      }
      step++;
      setTimeout(tick, (ISLAND_OF(this.region) === 'almas' ? 560 : 420));
    };
    tick();
  }
  // Ambiente sonoro por ilha: camada contínua (vento/mar/lava) + eventos ocasionais
  startAmbience() {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    this.ambF = c.createBiquadFilter(); this.ambF.type = 'lowpass'; this.ambF.frequency.value = 500; this.ambF.Q.value = 0.7;
    this.ambG = c.createGain(); this.ambG.gain.value = 0.12;
    src.connect(this.ambF); this.ambF.connect(this.ambG); this.ambG.connect(this.amb); src.start();
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 0.05; lfo.connect(lg); lg.connect(this.ambG.gain); lfo.start();
    const tick = () => {
      if (!this.ctx) return;
      const isl = ISLAND_OF(this.region), dg = this.region.startsWith('dg_');
      const A = dg ? { f: 260, g: 0.08 } : AMB[isl] || AMB.alvorecer;
      const t = c.currentTime;
      this.ambF.frequency.setTargetAtTime(A.f, t, 1.5); this.ambG.gain.setTargetAtTime(A.g * (this.ambVol > 0 ? 1 : 0), t, 1.5);
      if (this.ambVol > 0 && c.state === 'running') {
        const d = this.amb, r = Math.random();
        if (dg) { if (r < 0.25) this.tone(1200 + Math.random() * 800, 0.08, 'sine', 0.03, 0.9, 0, d); } // goteiras
        else if (isl === 'alvorecer') { if (!this.night && r < 0.35) [0, 0.09].forEach((dl) => this.tone(2400 + Math.random() * 900, 0.07, 'sine', 0.025, 1.3, dl, d)); else if (this.night && r < 0.3) this.tone(4200, 0.05, 'square', 0.006, 1, 0, d); }
        else if (isl === 'brumas') { if (r < 0.2) this.tone(330 + Math.random() * 60, 1.6, 'sine', 0.02, 0.8, 0, d); }
        else if (isl === 'vulcao') { if (r < 0.45) { const s2 = c.createBufferSource(); s2.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const g = c.createGain(); g.gain.setValueAtTime(0.05, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.05); s2.connect(f); f.connect(g); g.connect(d); s2.start(c.currentTime, Math.random()); s2.stop(c.currentTime + 0.08); } }
        else if (isl === 'mares') { if (r < 0.3) [0, 0.12].forEach((dl) => this.tone(1800 + Math.random() * 500, 0.1, 'sine', 0.02, 0.7, dl, d)); }
        else if (isl === 'sahrim') { if (r < 0.15) this.tone(587 * [1, 1.06, 1.26][Math.floor(Math.random() * 3)], 1.4, 'sine', 0.012, 1, 0, d); }
        else if (isl === 'aeris') { if (r < 0.25) this.tone(1046 * [1, 1.25, 1.5, 2][Math.floor(Math.random() * 4)], 1.8, 'sine', 0.014, 1, 0, d); }
        else if (isl === 'nexus') { if (r < 0.12) this.tone(392 * [1, 1.5][Math.floor(Math.random() * 2)], 0.6, 'triangle', 0.015, 1, 0, d); }
        else if (isl === 'almas') { if (r < 0.22) { const b = 392 * [1, 1.2, 1.5, 1.8][Math.floor(Math.random() * 4)]; this.tone(b, 2.4, 'sine', 0.018, 1, 0, d); this.tone(b * 1.005, 2.4, 'sine', 0.014, 1, 0.02, d); } }
      }
      setTimeout(tick, 900);
    };
    tick();
  }
}
const UI_SOUNDS = new Set(['click', 'notify', 'mail', 'error', 'coin', 'equip']);
const ISLAND_OF = (r) => ({ dg_brumas: 'brumas', dg_vulcao: 'vulcao', dg_biblioteca: 'almas', dg_abismo: 'almas', dg_naufragio: 'mares', dg_piramide: 'sahrim', dg_cidadela: 'aeris', dg_provacao: 'nexus' })[r] || r || 'alvorecer';
const SCALES = {
  alvorecer: [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3],
  brumas: [220.0, 246.9, 261.6, 329.6, 349.2, 440.0, 493.9, 523.3],
  vulcao: [196.0, 207.7, 246.9, 261.6, 293.7, 392.0, 415.3, 493.9],
  almas: [293.7, 329.6, 370.0, 440.0, 493.9, 587.3, 659.3, 740.0],
  mares: [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3],   // pentatônica maior (ilha tropical)
  sahrim: [293.7, 311.1, 370.0, 392.0, 440.0, 466.2, 554.4, 587.3],  // hijaz
  aeris: [349.2, 392.0, 440.0, 493.9, 523.3, 587.3, 659.3, 698.5],   // lídio
  nexus: [196.0, 220.0, 246.9, 261.6, 293.7, 329.6, 349.2, 392.0],   // mixolídio heroico
};
const AMB = { alvorecer: { f: 700, g: 0.09 }, brumas: { f: 380, g: 0.14 }, vulcao: { f: 220, g: 0.16 }, almas: { f: 900, g: 0.07 }, mares: { f: 480, g: 0.15 }, sahrim: { f: 950, g: 0.08 }, aeris: { f: 1300, g: 0.1 }, nexus: { f: 600, g: 0.06 } };
