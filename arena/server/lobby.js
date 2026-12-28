// Conexões do lobby (identidade e presença), salas e o laço de cada partida.
import { randomInt } from 'node:crypto';
import { Match } from '../shared/sim/match.js';
import { CONFIG, PROTOCOL } from '../shared/config.js';
import { Accounts, cleanName, validHero } from './accounts.js';

const MAX_ROOMS = +process.env.MAX_ROOMS || 20;
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 0;

class Room {
  constructor(lobby, code, open) {
    this.lobby = lobby; this.code = code; this.open = open; this.match = new Match(); this.clients = new Map(); this.empty = 0;
    this.last = performance.now(); this.acc = 0; this.timer = setInterval(() => this.loop(), 1000 / CONFIG.tick);
  }
  loop() {
    const now = performance.now(); this.acc = Math.min(this.acc + (now - this.last) / 1000, 0.25); this.last = now;
    while (this.acc >= 1 / CONFIG.tick) { this.acc -= 1 / CONFIG.tick; this.match.step(); if (this.match.tick % CONFIG.snapshotEvery === 0) this.broadcast(); }
    if (!this.clients.size) { if (now - (this.empty ||= now) > 15000) this.lobby.closeRoom(this); } else this.empty = 0;
  }
  broadcast() {
    const m = this.match, ev = m.takeEvents(), msg = { t: 's', ...m.sharedSnapshot(), ev }; if (m.rosterDirty) { msg.r = m.roster(); m.rosterDirty = false; }
    const body = JSON.stringify(msg).slice(0, -1);
    for (const [id, ws] of this.clients) if (ws.readyState === 1 && ws.bufferedAmount < 262144) ws.send(`${body},"me":${JSON.stringify(m.privateSnapshot(id))}${ws.needRoster && !msg.r ? `,"r":${JSON.stringify(m.roster())}` : ''}}`), ws.needRoster = false;
  }
  join(ws, name) {
    const p = this.match.addPlayer({ name }); ws.room = this; ws.pid = p.id; ws.needRoster = true; this.clients.set(p.id, ws);
    ws.send(JSON.stringify({ t: 'welcome', id: p.id, code: this.code, open: this.open, hero: p.hero, team: p.team }));
  }
  leave(ws) { this.clients.delete(ws.pid); this.match.removePlayer(ws.pid); if (this.match.phase === 'play' && this.clients.size) this.match.fillBots(); ws.room = null; }
}

export class Lobby {
  constructor(accounts = new Accounts()) { this.rooms = new Map(); this.accounts = accounts; this.links = new Set(); this.told = ''; this.news = setInterval(() => this.tell(), 2000); }
  stats() { let n = 0; for (const r of this.rooms.values()) n += r.clients.size; return { rooms: this.rooms.size, players: n }; }
  /** Números reais do servidor: gente conectada (sem contar duas vezes a mesma conta) e gente em partida. */
  presence() { const on = new Set(), { players } = this.stats(); for (const ws of this.links) on.add(ws.account.id); for (const r of this.rooms.values()) for (const ws of r.clients.values()) on.add(ws.account?.id ?? ws); return { online: on.size, playing: players }; }
  tell() { const s = JSON.stringify({ t: 'lobby', ...this.presence() }); if (s === this.told) return; this.told = s; for (const ws of this.links) if (ws.readyState === 1) ws.send(s); }
  close() { clearInterval(this.news); for (const r of this.rooms.values()) clearInterval(r.timer); this.accounts.flush(); }
  closeRoom(r) { clearInterval(r.timer); this.rooms.delete(r.code); }
  newRoom(open) { if (this.rooms.size >= MAX_ROOMS) return null; let c; do c = String(randomInt(100000, 1000000)); while (this.rooms.has(c)); const r = new Room(this, c, open); this.rooms.set(c, r); return r; }
  connect(ws) {
    ws.budget = 90; ws.tries = 0; ws.refill = performance.now();
    ws.on('pong', () => { ws.dead = false; }); ws.on('error', () => {}); ws.on('close', () => { this.links.delete(ws); ws.room?.leave(ws); });
    ws.on('message', (d, bin) => {
      const now = performance.now(); ws.budget = Math.min(90, ws.budget + (now - ws.refill) * 0.07); ws.refill = now; if (--ws.budget < 0) return ws.close(1008, 'excesso de mensagens');
      if (bin) return; let m; try { m = JSON.parse(d); } catch { return; } if (m && typeof m === 'object') this.handle(ws, m);
    });
  }
  /** Entrada no lobby: reconhece a conta pelo token ou cria uma. O token só viaja na criação. */
  hello(ws, m) {
    let token, a = this.accounts.find(m.token);
    if (a) this.accounts.seen(a); else { const made = this.accounts.create(m); if (!made) return ws.send(JSON.stringify({ t: 'error', msg: 'Muita gente entrando agora. Tente de novo em um minuto.' })); a = made.account; token = made.token; }
    ws.account = a; this.links.add(ws); ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL, token, me: this.accounts.own(a), ...this.presence() }));
  }
  handle(ws, m) {
    const fail = msg => ws.send(JSON.stringify({ t: 'error', msg })), r = ws.room;
    if (m.t === 'hello' && !r && !ws.account) return this.hello(ws, m);
    if (m.t === 'me' && ws.account && !r) { this.accounts.update(ws.account, m); return ws.send(JSON.stringify({ t: 'me', me: this.accounts.own(ws.account) })); }
    if (m.t === 'join' && !r) {
      ws.account ||= this.accounts.find(m.token); const name = ws.account?.name ?? cleanName(m.name); let room;
      if (m.mode === 'code') { if (++ws.tries > 8) return ws.close(1008, 'muitas tentativas'); room = this.rooms.get(String(m.code)); if (!room) return fail('Não achei essa sala. Confira o código.'); if (room.match.isFull()) return fail('Essa sala está cheia.'); }
      else if (m.mode === 'create') room = this.newRoom(false);
      else room = [...this.rooms.values()].filter(x => x.open && !x.match.isFull()).sort((a, b) => b.clients.size - a.clients.size)[0] || this.newRoom(true);
      if (!room) return fail('O servidor está lotado. Tente de novo em instantes.');
      this.links.delete(ws); room.join(ws, name); if (ws.account) this.accounts.played(ws.account); return;
    }
    if (m.t === 'ping' && !r) return ws.send(JSON.stringify({ t: 'pong', ts: num(m.ts, 0, 1e15) }));
    if (!r) return;
    if (m.t === 'c' && Array.isArray(m.c)) {
      const list = []; for (const c of m.c.slice(-12)) if (Array.isArray(c) && Number.isSafeInteger(c[0]) && c[0] > 0) list.push([c[0], num(c[1], 0, 63) | 0, num(c[2], -1, 1), num(c[3], -1, 1), num(c[4], -10, 10), num(c[5], -1.4, 1.4)]);
      r.match.queue(ws.pid, list);
    } else if (m.t === 'hero' && validHero(m.id)) r.match.setHero(ws.pid, m.id);
    else if (m.t === 'ping') { const p = r.match.players.get(ws.pid); if (p) p.ping = num(m.rtt, 0, 999) | 0; ws.send(JSON.stringify({ t: 'pong', ts: num(m.ts, 0, 1e15) })); }
    else if (m.t === 'ready' && r.match.phase === 'select' && r.match.humans() === 1) r.match.phaseT = Math.min(r.match.phaseT, 1);
  }
}
