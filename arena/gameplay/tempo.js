// Entra antes do jogo: troca o relógio do navegador por um que só anda quando o gravador manda. Assim cada quadro sai inteiro, no tempo certo.
(() => {
  globalThis.ARENA_OFFLINE = true; const R = { now: performance.now.bind(performance), raf: requestAnimationFrame.bind(globalThis), to: setTimeout.bind(globalThis), ct: clearTimeout.bind(globalThis), date: Date.now.bind(Date) };
  const V = globalThis.VT = { on: false, t: 0, id: 1e6, jobs: new Map(), rafs: [], real: R, audio: 0 };
  performance.now = () => V.on ? V.t : R.now(); Date.now = () => V.on ? 1.8e12 + V.t : R.date(); let rid = 1;
  globalThis.requestAnimationFrame = f => { if (!V.on) return R.raf(t => V.on ? V.rafs.push({ id: 0, f }) : f(t)); V.rafs.push({ id: ++rid, f }); return rid; };
  globalThis.setTimeout = (f, ms = 0, ...a) => { if (!V.on) return R.to(f, ms, ...a); const id = ++V.id; V.jobs.set(id, { at: V.t + Math.max(0, +ms || 0), f, a }); return id; };
  globalThis.clearTimeout = id => V.jobs.delete(id) || R.ct(id);
  /** Avança o relógio: tempo do jogo (ms), temporizadores vencidos e animações da interface. */
  V.step = ms => {
    V.t += ms; for (const [id, j] of [...V.jobs].sort((a, b) => a[1].at - b[1].at)) if (j.at <= V.t) { V.jobs.delete(id); j.f(...j.a); }
    const L = V.rafs; V.rafs = []; for (const { f } of L) f(V.t);
    for (const a of document.getAnimations()) { if (a.playState === 'finished' || a.playState === 'idle') continue; if (a.vt === undefined) { a.pause(); a.vt = +a.currentTime || 0; } else { a.vt += ms; } const end = a.effect?.getComputedTiming().endTime ?? Infinity; if (a.vt >= end) { try { a.finish(); } catch { a.currentTime = end; } } else a.currentTime = a.vt; }
  };
  // som: tudo é marcado em um contexto que grava em memória, na hora do vídeo. Nada se desliga antes da hora: a memória só é preenchida no fim
  V.sound = secs => { const c = new OfflineAudioContext(2, Math.ceil(secs * 48000), 48000); Object.defineProperty(c, 'currentTime', { get: () => V.audio }); Object.defineProperty(c, 'state', { get: () => V.live ? 'running' : 'suspended' }); c.resume = async () => {}; const G = c.createGain.bind(c); c.createGain = () => { const g = G(); g.disconnect = () => {}; return g; }; V.ctx = c; return c; };
  globalThis.AudioContext = globalThis.webkitAudioContext = function () { return V.ctx || V.sound(1); };
})();
