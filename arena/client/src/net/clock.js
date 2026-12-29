// Relógio das fotos do mundo. Mede quanto a chegada delas oscila e decide com quanto atraso mostrar os outros jogadores:
// pouco em conexão firme, mais em conexão que oscila, para o movimento não travar. Sem rede nem tela: dá para testar no Node.
/** share: parte das fotos que precisa chegar a tempo; pad: folga (s); min e max do atraso (s). */
export const SMOOTH = [{ share: 0.95, pad: 0.012, min: 0.065, max: 0.35 }, { share: 0.8, pad: 0.004, min: 0.05, max: 0.2 }, { share: 0.99, pad: 0.05, min: 0.14, max: 0.5 }];
export class SnapClock {
  /** local: partida neste aparelho. Lá um salto grande é sempre a pausa, então o relógio acompanha na hora. */
  constructor(mode = 0, local = false) { this.mode = mode; this.patience = local ? 0 : 20; this.reset(); }
  reset() { this.off = []; this.clock = null; this.base = 0; this.delay = 0.1; this.goal = 0.1; this.gap = 0.05; this.last = null; this.jitter = 0; this.odd = 0; }
  /** now: hora de chegada; st: hora da foto na partida. Em segundos. */
  push(now, st) {
    const o = now - st; if (this.clock === null || o < this.base - 0.5 || o > this.base + 0.5 && ++this.odd > this.patience) { const { delay } = this; this.reset(); this.delay = delay; this.clock = this.base = o; } else if (o <= this.base + 0.5) this.odd = 0;
    if (this.last !== null && st > this.last) this.gap += (Math.min(0.5, st - this.last) - this.gap) * 0.1; this.last = st;
    this.off.push(o); if (this.off.length > 80) this.off.shift(); const s = [...this.off].sort((a, b) => a - b), M = SMOOTH[this.mode] || SMOOTH[0]; this.base = s[0];
    this.jitter = s[Math.min(s.length - 1, Math.floor(s.length * M.share))] - this.base; this.goal = Math.min(M.max, Math.max(M.min, this.gap + this.jitter + M.pad));
  }
  /** Chamado a cada quadro: o atraso muda devagar, sem pular. Devolve a hora da partida a mostrar. */
  at(now, dt) {
    const near = (v, t, up, down) => v + Math.max(-down * dt, Math.min(up * dt, t - v)); this.clock = near(this.clock, this.base, 0.12, 0.12); this.delay = near(this.delay, this.goal, 0.3, 0.04); return now - this.clock - this.delay;
  }
}
