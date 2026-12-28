// Dois jeitos de jogar com a mesma interface: partida local no navegador ou servidor pela rede.
import { Match } from '../../shared/sim/match.js'; import { CONFIG } from '../../shared/config.js'; import { MODES } from '../../shared/modes/index.js'; import { FOR, loadMap } from '../../shared/maps/index.js';

class Base { constructor() { this.on = {}; } emit(k, v) { return this.on[k]?.(v); } }

/** Treinamento e partida contra bots: a própria simulação do servidor roda aqui. */
export class LocalSession extends Base {
  constructor(name, hero, mode, map = FOR[mode][0], look = null, seed = (Math.random() * 1e9) | 0) { super(); Object.assign(this, { local: true, rtt: 0, name, hero, mode, map, look, seed, acc: 0, paused: false }); }
  async open() {
    await loadMap(this.map); const { name, hero, mode, map, seed, look } = this; this.match = new Match({ mode, map, seed, config: MODES[mode].online ? { phase: { select: 90, ended: 12 } } : {} }); this.p = this.match.addPlayer({ name, hero, team: 0, look }); this.id = this.p.id; this.team = 0;
    await this.emit('welcome', { id: this.id, team: this.team, hero: this.p.hero, code: null, mode, map }); this.match.rosterDirty = true; this.push();
  }
  update(dt) { if (this.paused || !this.match) return; this.acc = Math.min(0.2, this.acc + dt); while (this.acc >= 1 / CONFIG.tick) { this.acc -= 1 / CONFIG.tick; this.match.step(); if (this.match.tick % CONFIG.snapshotEvery === 0) this.push(); } }
  push() { const m = this.match, s = { t: 's', ...m.sharedSnapshot(), ev: m.takeEvents(), me: m.privateSnapshot(this.id) }; if (m.rosterDirty) { s.r = m.roster(); m.rosterDirty = false; } this.emit('snap', s); }
  sendCmds(c) { this.match.queue(this.id, c); } setHero(id) { this.match.setHero(this.id, id); } gesture() { this.match.gesture(this.id); } ready() { this.match.phaseT = Math.min(this.match.phaseT, 0.05); } close() { this.paused = true; }
}
export class NetSession extends Base {
  constructor(url, join) { super(); this.url = url; this.join = join; this.rtt = 0; this.local = false; }
  open() {
    return new Promise((ok, bad) => {
      let done = false; const fail = m => { if (!done) { done = true; clearTimeout(to); bad(new Error(m)); } }; const to = setTimeout(() => { fail('O servidor não respondeu.'); this.ws?.close(); }, 9000);
      try { this.ws = new WebSocket(this.url); } catch { return fail('Endereço de servidor inválido.'); }
      this.ws.onopen = () => this.send({ t: 'join', ...this.join }); this.ws.onerror = () => fail('Não consegui conectar ao servidor.');
      this.ws.onclose = () => { clearInterval(this.pinger); if (!done) fail('O servidor recusou a conexão.'); else if (!this.closed) this.emit('lost'); };
      this.ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 's') this.emit('snap', m); else if (m.t === 'welcome') { done = true; clearTimeout(to); this.id = m.id; this.team = m.team; this.code = m.code; this.pinger = setInterval(() => this.send({ t: 'ping', ts: performance.now(), rtt: Math.round(this.rtt) }), 2000); Promise.resolve(this.emit('welcome', m)).then(ok, () => { bad(new Error('Não consegui carregar o mapa. Confira a conexão e tente de novo.')); this.close(); }); } else if (m.t === 'pong') this.rtt = this.rtt ? this.rtt * 0.7 + (performance.now() - m.ts) * 0.3 : performance.now() - m.ts; else if (m.t === 'error') { fail(m.msg); this.close(); } };
    });
  }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); } update() {}
  sendCmds(c) { this.send({ t: 'c', c }); } setHero(id) { this.send({ t: 'hero', id }); } gesture() { this.send({ t: 'gesture' }); } ready() { this.send({ t: 'ready' }); } close() { this.closed = true; clearInterval(this.pinger); this.ws?.close(); }
}
