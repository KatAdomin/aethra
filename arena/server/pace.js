// Ritmo de envio de cada pessoa. A conexão que não dá conta recebe menos fotos do mundo, sempre recentes, em vez de uma fila de fotos velhas.
import { CONFIG } from '../shared/config.js';
const WINDOW = 5 * CONFIG.tick;                                         // passos; o atraso normal é o menor das duas últimas janelas
const MS = 1000 / CONFIG.tick, FULL = 16384;                          // bytes parados no servidor que já indicam entupimento
export class Pace {
  /** every: 1 = todas as fotos (20 por segundo); 2 = metade, a escolha de quem quer gastar menos dados. */
  constructor() { this.every = 1; this.slow = 1; this.ack = null; this.was = this.min = Infinity; this.turn = 0; this.n = 0; this.ev = []; this.good = this.bad = 0; }
  /** A página avisou qual foi a última foto recebida. */
  seen(tick, now) { if (this.ack === null || tick > this.ack) { this.ack = tick; if (now - this.turn > WINDOW) { this.was = this.min; this.min = Infinity; this.turn = now; } this.min = Math.min(this.min, (now - tick) * MS); } }
  /** Quanto a conexão está atrasada além do normal dela, em ms. Sem avisos (página que não os manda), não dá para saber. */
  late(now) { return this.ack === null ? 0 : Math.max(0, (now - this.ack) * MS - Math.min(this.was, this.min)); }
  /** Manda a foto deste momento? buffered: o que ainda não saiu do servidor. */
  due(now, buffered) {
    const late = this.late(now), want = buffered > FULL || late > 900 ? 10 : late > 450 ? 4 : late > 220 ? 2 : 1;
    if (want > this.slow) { this.good = 0; if (++this.bad > 3 || want === 10) { this.slow = want; this.bad = 0; } } else if (want < this.slow && ++this.good > 12) { this.slow = Math.max(want, Math.ceil(this.slow / 2)); this.good = 0; } else this.bad = 0;   // um tropeço não conta; desce logo e volta aos poucos
    return buffered < FULL * 4 && ++this.n % (this.every * this.slow) === 0;
  }
  /** Foto não enviada: o que aconteceu nela vai na próxima. */
  keep(ev) { this.ev.push(...ev); if (this.ev.length > 160) this.ev.splice(0, this.ev.length - 160); }
  take() { const e = this.ev; this.ev = []; return e; }
}
