// Dois jeitos de jogar com a mesma interface: partida local no navegador ou servidor pela rede.
import { Match } from '../../shared/sim/match.js'; import { CONFIG, PROTOCOL } from '../../shared/config.js'; import { unpack } from '../../shared/codec.js'; import { DATA } from './net/options.js'; import { MODES } from '../../shared/modes/index.js'; import { FOR, loadMap } from '../../shared/maps/index.js'; import { rankOf } from '../../shared/rank.js';

class Base { constructor() { this.on = {}; } emit(k, v) { return this.on[k]?.(v); } /** Opções de conexão, na entrada e no meio da partida. */ tune() {} /** Confirma a última foto recebida quando não há comandos para mandar. */ ack() {} }

/** Treinamento e partida contra bots: a própria simulação do servidor roda aqui. */
export class LocalSession extends Base {
  /** foe: o personagem a libertar, na Chamada. */
  constructor(name, hero, mode, map = FOR[mode][0], look = null, can = null, seed = (Math.random() * 1e9) | 0, elo = null, foe = null) { super(); Object.assign(this, { foe, local: true, rtt: 0, name, hero, mode, map, look, can, seed, elo, ranked: elo !== null, acc: 0, paused: false }); }
  async open() {
    await loadMap(this.map); const { name, hero, mode, map, seed, look, can } = this; this.match = new Match({ mode, map, seed, config: MODES[mode].online ? { foe: this.foe, phase: { select: 90, ended: 22 } } : {} }); this.p = this.match.addPlayer({ name, hero, team: this.ranked && seed % 2 ? 1 : 0, look, can, rank: this.ranked ? rankOf(this.elo).n : 0 }); if (MODES[mode].online) this.match.fillBots(); this.id = this.p.id; this.team = this.p.team;
    await this.emit('welcome', { id: this.id, team: this.team, hero: this.p.hero, code: null, mode, map, ranked: this.ranked }); this.match.rosterDirty = true; this.push();
  }
  update(dt) { if (this.paused || !this.match) return; this.acc = Math.min(0.2, this.acc + dt); while (this.acc >= 1 / CONFIG.tick) { this.acc -= 1 / CONFIG.tick; const was = this.match.phase; this.match.step(); if ((this.ranked || this.foe) && was === 'ended' && this.match.phase === 'select') { this.paused = true; return void setTimeout(() => this.emit('over')); } if (this.match.tick % CONFIG.snapshotEvery === 0) this.push(); } }
  push() { const m = this.match, s = { t: 's', ...m.sharedSnapshot(), ev: m.takeEvents(), me: m.privateSnapshot(this.id) }; if (m.rosterDirty) { s.r = m.roster(); m.rosterDirty = false; } this.emit('snap', s); }
  sendCmds(c, view) { this.match.queue(this.id, c, view); } setHero(id) { this.match.setHero(this.id, id); } draft(id, ok) { this.match.draft?.act(this.id, id, ok); } gesture() { this.match.gesture(this.id); } ready() { const m = this.match; if (this.ranked) return m.beginDraft(); m.choose(this.id); if (m.mode.online) m.hurry(); else m.phaseT = Math.min(m.phaseT, 0.05); } close() { this.paused = true; }
}
/** Uma conta joga em um lugar por vez: a conexão mais nova fica com a partida. */
const ELSEWHERE = 4001, BACK_MS = 60000, nap = ms => new Promise(r => setTimeout(r, ms));
export class NetSession extends Base {
  constructor(url, join, net) { super(); this.url = url; this.join = join; this.net = net; this.rtt = 0; this.bytes = 0; this.local = false; this.down = false; }
  get hi() { return { t: 'join', v: PROTOCOL, every: DATA[this.net.data].every }; }
  open() { return this.dial({ ...this.hi, ...this.join }, 9000); }
  tune(net) { this.net = net; this.send({ t: 'net', every: DATA[net.data].every }); }
  ping() { this.send({ t: 'ping', ts: performance.now(), rtt: Math.round(this.rtt) }); }
  /** Abre a conexão e espera o servidor dar o lugar. */
  dial(join, limit) {
    return new Promise((ok, bad) => {
      let done = false, ws; const fail = (m, final) => { if (!done) { done = true; clearTimeout(to); bad(Object.assign(new Error(m), { final })); } }; const to = setTimeout(() => { fail('O servidor não respondeu.'); ws?.close(); }, limit);
      try { ws = this.ws = new WebSocket(this.url); ws.binaryType = 'arraybuffer'; } catch { return fail('Endereço de servidor inválido.', true); }
      ws.onopen = () => this.send(join); ws.onerror = () => fail('Não consegui conectar ao servidor.');
      ws.onclose = e => { if (ws !== this.ws) return; clearInterval(this.pinger); if (!done) fail('O servidor recusou a conexão.'); else if (this.id && !this.closed && !this.down) e.code === ELSEWHERE ? this.emit('lost', 'Sua conta entrou nesta partida por outra janela.') : this.redial(); };
      ws.onmessage = e => { const raw = typeof e.data !== 'string', m = raw ? unpack(e.data) : JSON.parse(e.data); this.bytes += raw ? e.data.byteLength : e.data.length; if (raw) this.emit('snap', m); else if (m.t === 'welcome') { done = true; clearTimeout(to); for (let i = 0; i < 6; i++) setTimeout(() => this.ping(), i * 200); clearInterval(this.pinger); this.pinger = setInterval(() => this.ping(), 2000); if (this.id) return ok(); this.id = m.id; this.team = m.team; this.code = m.code; Promise.resolve(this.emit('welcome', m)).then(ok, () => { bad(new Error('Não consegui carregar o mapa. Confira a conexão e tente de novo.')); this.close(); }); } else if (m.t === 'over') { this.closed = true; this.emit('over'); } else if (m.t === 'pong') this.rtt = this.rtt ? this.rtt * 0.7 + (performance.now() - m.ts) * 0.3 : performance.now() - m.ts; else if (m.t === 'error') { fail(m.msg, true); if (!this.id) this.close(); } };
    });
  }
  /** A conexão caiu no meio da partida: o servidor guarda o lugar por um minuto. Com a tela apagada o tempo passa sem tentativas, então valem pelo menos três. */
  async redial() {
    const LOST = 'A conexão com o servidor caiu.'; if (!this.join.token) return this.emit('lost', LOST); this.down = true; this.emit('link', false); const until = Date.now() + BACK_MS;
    for (let n = 0; !this.closed && (n < 3 || Date.now() < until); n++) {
      try { await this.dial({ ...this.hi, mode: 'back', token: this.join.token, map: 'any' }, 6000); this.down = false; return this.emit('link', true); } catch (e) { if (this.closed) return; if (e.final) return this.closed || this.emit('lost', `${LOST} ${e.message}`); }
      await nap(Math.min(4000, 800 + n * 600));
    }
    if (!this.closed) this.emit('lost', LOST);
  }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); } update() {}
  sendCmds(c, v, k) { this.send({ t: 'c', v, k, c }); } ack(k) { this.send({ t: 'c', k, c: [] }); } setHero(id) { this.send({ t: 'hero', id }); } draft(id, ok) { this.send({ t: 'draft', id, ok }); } gesture() { this.send({ t: 'gesture' }); } ready() { this.send({ t: 'ready' }); } close() { this.closed = true; clearInterval(this.pinger); this.ws?.close(); }
}
