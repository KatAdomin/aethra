// Conexões do lobby (identidade e presença), salas e o laço de cada partida. Amizades e equipes ficam em social.js.
import { randomInt } from 'node:crypto';
import { Match } from '../shared/sim/match.js';
import { CONFIG, PROTOCOL } from '../shared/config.js';
import { MODE_IDS, validMode } from '../shared/modes/index.js';
import { loadAll, getMap, validMap, FOR, MAP_IDS } from '../shared/maps/index.js'; import { navOf } from '../shared/sim/nav.js';
import { Social } from './social.js';
import { Pace } from './pace.js';
import { packShared, packMe, pack } from '../shared/codec.js';
import { RANKED, drawMatch, rankOf } from '../shared/rank.js';
import { whyCall } from '../shared/honor.js';
import { Accounts, cleanName, validHero } from './accounts.js';

await loadAll(); for (const id of MAP_IDS) navOf(getMap(id));                                                      // o servidor guarda a forma de todos os mapas; o cliente baixa um por vez
const MAX_ROOMS = +process.env.MAX_ROOMS || 20, HOLD_MS = 20000, AWAY_MS = +process.env.DROP_MS || 60000;   // quanto a sala espera quem foi chamado, e quem caiu
/** Fim de conexão sem despedida: queda de rede, celular bloqueado, página recarregada. Quem escolhe sair fecha de outro jeito. */
const DROPPED = [1001, 1006], ELSEWHERE = 4001;
/** Partida rápida: segundos sem chegar ninguém até os bots começarem a completar, intervalo entre um e outro, e quanto falta para começar quando todos já confirmaram. */
const CALM = 8, EACH = 0.5, GO = 3;
/** Ranqueada: espera mais por pessoas, e quanto o draft aguarda quem ainda está carregando. */
const RANKED_CALM = 15, LOADING = 25;
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 0;

class Room {
  constructor(lobby, code, open, mode, map, ranked = false, foe = null) {
    this.foe = foe; this.ranked = ranked; this.calm = ranked ? RANKED_CALM : CALM; this.lobby = lobby; this.code = code; this.open = open; this.match = new Match({ mode, map, ...ranked ? { config: { phase: { select: 30, ended: 24 } } } : foe ? { config: { foe, phase: { select: 45, ended: 22 } } } : {} }); this.clients = new Map(); this.holds = new Map(); this.away = new Map(); this.empty = 0; this.was = 'select'; this.came = this.botAt = 0;
    this.last = performance.now(); this.acc = 0;
  }
  /** Ranqueada com o draft começado, ou uma Chamada: ninguém mais entra. */
  get shut() { return !!this.foe || this.ranked && !!(this.match.draft || this.match.phase !== 'select'); }
  loop() {
    const now = performance.now(); this.acc = Math.min(this.acc + (now - this.last) / 1000, 0.25); this.last = now;
    while (this.acc >= 1 / CONFIG.tick) { this.acc -= 1 / CONFIG.tick; this.match.step(); if (this.match.phase !== this.was) { this.was = this.match.phase; if (this.was === 'select' && (this.ranked || this.foe)) return this.over(); if (this.was === 'select') { this.came = this.match.time; for (const ws of this.clients.values()) ws.ok = false; } if (this.was === 'ended') { for (const ws of this.clients.values()) this.log(ws.account, ws.pid); for (const [id, h] of this.away) this.log(this.lobby.accounts.get(id), h.pid); } } if (this.open) this.gather(); if (this.match.tick % CONFIG.snapshotEvery === 0) this.broadcast(); }
    for (const [id, h] of this.away) if (h.until < now) this.forget(id);
    if (!this.clients.size && !this.away.size) { if (now - (this.empty ||= now) > 15000) this.lobby.closeRoom(this); } else this.empty = 0;
  }
  /** A ranqueada ou a Chamada acabou: todos voltam ao lobby, porque a próxima é outra partida. */
  over() { for (const ws of this.clients.values()) { ws.room = null; if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'over' })); if (ws.account) this.lobby.social.changed(ws.account.id); } this.clients.clear(); this.away.clear(); this.lobby.closeRoom(this); }
  /** Partida rápida juntando gente: espera por pessoas e, quando para de chegar, completa com bots. Quem chegar depois entra no lugar de um. */
  gather() {
    const m = this.match; if (m.phase !== 'select' || m.draft || !this.clients.size) return; this.free(0); const late = m.time - this.came >= this.calm, full = m.players.size >= m.cfg.teamSize * 2;
    if (late && m.time >= this.botAt) { const kept = [0, 0]; for (const h of this.holds.values()) kept[h.team]++; if (m.addBot(kept)) this.botAt = m.time + EACH; }
    if (this.ranked) { m.phaseT = Math.max(m.phaseT, 5); if (full && !this.holds.size && ([...this.clients.values()].every(ws => ws.ok) || m.time - this.came >= LOADING)) m.beginDraft(); return; }
    if ((late || full) && !this.holds.size && [...this.clients.values()].every(ws => ws.ok)) m.hurry(GO);
  }
  broadcast() {
    const m = this.match, ev = m.takeEvents(), msg = { ...m.sharedSnapshot(), ev }; if (this.open && m.phase === 'select' && !m.draft) msg.q = [this.expected(), Math.max(0, Math.ceil(this.calm - m.time + this.came))];   // pessoas e segundos até os bots
    if (m.rosterDirty) { msg.r = m.roster(); m.rosterDirty = false; }
    const body = packShared(msg);
    for (const [id, ws] of this.clients) {
      if (ws.readyState !== 1) continue; const P = ws.pace; if (!P.due(m.tick, ws.bufferedAmount) && !msg.r) { P.keep(ev); continue; }
      const late = P.take(), r = ws.needRoster && !msg.r, extra = late.length || r ? { ...late.length && { ev: late }, ...r && { r: m.roster() } } : null; ws.needRoster = false; ws.send(pack(body, packMe(m.privateSnapshot(id)), extra));
    }
  }
  /** Lugares livres de um lado, descontando os guardados para outras pessoas. */
  free(team, account) { const now = performance.now(); let n = this.match.cfg.teamSize; for (const p of this.match.players.values()) if (!p.bot && p.team === team) n--; for (const [id, h] of this.holds) if (h.until < now) this.holds.delete(id); else if (h.team === team && id !== account) n--; return n; }
  /** Pessoas na sala ou a caminho dela. */
  expected() { this.free(0); return this.match.humans() + this.holds.size; }
  isFull(account) { return this.free(0, account) + this.free(1, account) <= 0; }
  hold(account, team) { this.holds.set(account, { team, until: performance.now() + HOLD_MS }); }
  join(ws, name, team = null) {
    const id = ws.account?.id, kept = this.holds.get(id)?.team; this.holds.delete(id); this.match.greet(); this.came = this.match.time; team ??= kept ?? null; if (team === null || this.free(team) < 1) team = this.free(0) >= this.free(1) ? 0 : 1;
    const a = ws.account, A = this.lobby.accounts, p = this.match.addPlayer({ name, team, hero: a?.hero, look: a && (hero => A.look(a, hero)), can: hero => A.can(a, hero), rank: a ? rankOf(a.elo.now).n : 0 }); if (this.foe) this.match.fillBots(); this.seat(ws, p);
  }
  seat(ws, p) {
    ws.room = this; ws.pid = p.id; ws.ok = false; ws.pace = Object.assign(new Pace(), { every: ws.every === 2 ? 2 : 1 }); ws.needRoster = true; this.clients.set(p.id, ws);
    ws.send(JSON.stringify({ t: 'welcome', id: p.id, code: this.shut || this.ranked ? null : this.code, open: this.open, ...this.ranked && { ranked: 1 }, hero: p.hero, team: p.team, mode: this.match.mode.id, map: this.match.map.id }));
  }
  /** Partida terminada, ou abandonada, vai para o registro da conta. Quem joga sem conta não tem onde guardar. */
  log(account, pid, left) { const p = this.match.players.get(pid); if (account && p) if (this.foe) this.lobby.called(account, this.foe, this.match.report(p, left)); else this.lobby.finished(account, this.match.report(p, left), this.open, this.ranked); }
  /** Saiu por vontade própria ou caiu. Quem caiu tem o lugar guardado por um minuto. */
  leave(ws, code) {
    if (this.clients.get(ws.pid) !== ws) return; this.clients.delete(ws.pid); ws.room = null; if (this.lobby.closing) return;
    if (ws.account && DROPPED.includes(code)) { this.away.set(ws.account.id, { pid: ws.pid, until: performance.now() + AWAY_MS }); this.match.hold(ws.pid, true); } else this.out(ws.account, ws.pid);
  }
  /** Na ranqueada, sair depois do cara ou coroa já é derrota. */
  out(account, pid) { const play = this.match.phase === 'play' || this.match.phase === 'select' && !!this.match.draft; if (play) this.log(account, pid, true); this.match.removePlayer(pid); if (play && (this.clients.size || this.away.size)) this.match.fillBots(); }
  /** Não voltou a tempo, ou foi jogar em outro lugar: conta como saída. */
  forget(id) { const h = this.away.get(id); if (this.away.delete(id)) this.out(this.lobby.accounts.get(id), h.pid); }
  back(ws) { const { pid } = this.away.get(ws.account.id); this.away.delete(ws.account.id); this.match.hold(pid, false); this.seat(ws, this.match.players.get(pid)); }
}

export class Lobby {
  constructor(accounts = new Accounts()) { this.rooms = new Map(); this.accounts = accounts; this.links = new Set(); this.people = new Map(); this.social = new Social(accounts, { at: id => this.at(id), push: (id, m) => this.push(id, m), error: (id, msg) => this.push(id, { t: 'error', msg }) }); this.told = ''; this.clock = null; this.news = setInterval(() => { this.tell(); this.social.tick(); }, 2000); }
  stats() { let n = 0; for (const r of this.rooms.values()) n += r.clients.size; return { rooms: this.rooms.size, players: n }; }
  /** Números reais do servidor: gente conectada (sem contar duas vezes a mesma conta) e gente em partida. */
  presence() { const on = new Set(), { players } = this.stats(); for (const ws of this.links) on.add(ws.account.id); for (const r of this.rooms.values()) for (const ws of r.clients.values()) on.add(ws.account?.id ?? ws); return { online: on.size, playing: players }; }
  // ---- quem está onde
  bind(ws, a) { ws.account = a; this.people.has(a.id) ? this.people.get(a.id).add(ws) : this.people.set(a.id, new Set([ws])); }
  gone(ws) { const a = ws.account, s = a && this.people.get(a.id); if (!s) return; s.delete(ws); if (!s.size) { this.people.delete(a.id); this.accounts.seen(a); } this.social.changed(a.id); }
  at(id) { const s = this.people.get(id); if (!s) return 'off'; let at = 'lobby'; for (const ws of s) if (ws.room) return 'playing'; else if (ws.training) at = 'train'; return at; }
  /** Sala e lado em que a conta está jogando. */
  playing(id) { for (const ws of this.people.get(id) || []) if (ws.room) return { room: ws.room, team: ws.room.match.players.get(ws.pid)?.team ?? 0 }; }
  /** Sala que guarda o lugar desta conta, que caiu no meio da partida. */
  waiting(id) { for (const r of this.rooms.values()) if (r.away.has(id)) return r; }
  /** Conexão de lobby mais recente da conta. */
  link(id) { return [...this.people.get(id) || []].filter(ws => this.links.has(ws) && ws.readyState === 1).pop(); }
  push(id, m) { const s = JSON.stringify(m); for (const ws of this.people.get(id) || []) if (this.links.has(ws) && ws.readyState === 1) { if (m.t === 'social') { if (ws.saw === s) continue; ws.saw = s; } ws.send(s); } }
  /** Guarda a partida e avisa o lobby aberto por trás dela: conta atualizada e recompensas novas. */
  finished(a, report, open, ranked) { const f = this.accounts.finished(a, report, open, ranked); if (!f) return; const { won, gain } = f; if (gain) this.push(a.id, { t: 'gain', ...gain }); this.push(a.id, { t: 'me', me: this.accounts.own(a) }); if (won.length) this.push(a.id, { t: 'earned', ids: won }); }
  /** O mesmo, para a Chamada. */
  called(a, hero, report) { const gain = this.accounts.called(a, hero, report); if (gain) this.push(a.id, { t: 'gain', ...gain }); this.push(a.id, { t: 'me', me: this.accounts.own(a) }); }
  tell() { const s = JSON.stringify({ t: 'lobby', ...this.presence() }); if (s === this.told) return; this.told = s; for (const ws of this.links) if (ws.readyState === 1) ws.send(s); }
  close() { this.closing = true; clearInterval(this.news); clearInterval(this.clock); this.social.close(); this.accounts.flush(); }
  closeRoom(r) { this.rooms.delete(r.code); if (!this.rooms.size) { clearInterval(this.clock); this.clock = null; } }
  /** Um passo de todas as salas. Um erro em uma delas fecha só essa, sem tirar honra de ninguém. */
  tick() { for (const r of this.rooms.values()) try { r.loop(); } catch (e) { console.error(`Sala ${r.code} fechada por erro:`, e); for (const ws of r.clients.values()) { ws.room = null; ws.close(1011, 'erro na sala'); } this.closeRoom(r); } }
  /** Sem modo, sorteia um que caiba no mapa pedido; sem mapa, vale o recomendado para o modo. */
  newRoom(open, mode, map, ranked, foe) { if (this.rooms.size >= MAX_ROOMS) return null; if (ranked) { ({ mode, map } = drawMatch(() => randomInt(2 ** 32) / 2 ** 32, this.drawn)); this.drawn = mode; } let c; do c = String(randomInt(100000, 1000000)); while (this.rooms.has(c)); const ids = MODE_IDS.filter(id => !map || FOR[id].includes(map)); mode ||= ids[randomInt(ids.length)]; const r = new Room(this, c, open, mode, map || FOR[mode][0], ranked, foe); this.rooms.set(c, r); this.clock ??= setInterval(() => this.tick(), 1000 / CONFIG.tick); return r; }   // um relógio só para todas as salas, parado quando não há nenhuma
  connect(ws) {
    ws.budget = 120; ws.tries = 0; ws.knocks = 0; ws.refill = performance.now();
    ws.on('pong', () => { ws.dead = false; }); ws.on('error', () => {}); ws.on('close', code => { this.links.delete(ws); ws.room?.leave(ws, code); this.gone(ws); });
    ws.on('message', (d, bin) => {
      const now = performance.now(); ws.budget = Math.min(120, ws.budget + (now - ws.refill) * 0.095); ws.refill = now; if (--ws.budget < 0) return ws.close(1008, 'excesso de mensagens');
      if (bin) return; let m; try { m = JSON.parse(d); } catch { return; } if (m && typeof m === 'object') this.handle(ws, m);
    });
  }
  /** Chegada: reconhece a conta pelo token deste aparelho. Sem ele, a página pede nome e senha (`door`). */
  hello(ws, m) {
    const a = this.accounts.find(m.token); if (a) return this.welcome(ws, a); if (!(m.v >= 17)) return ws.send(JSON.stringify({ t: 'error', msg: 'O jogo foi atualizado. Recarregue a página para entrar na sua conta.' })); ws.send(JSON.stringify({ t: 'door' }));
  }
  /** Criar conta ou entrar. Quem está em uma conta antiga, sem senha, dá nome e senha a ela ou passa para outra. */
  async door(ws, m) {
    if (ws.knock) return; if (++ws.knocks > 30) return ws.close(1008, 'muitas tentativas'); ws.knock = true;
    try {
      const old = ws.account, r = await (m.t === 'login' ? this.accounts.login(m) : this.accounts.signup(m, old || this.accounts.find(m.token))); if (r.error) return ws.readyState === 1 && ws.send(JSON.stringify({ t: 'denied', msg: r.error, at: r.at }));
      if (this.closing || ws.readyState !== 1 || ws.room || ws.account !== old) return; if (old && old !== r.account) { this.links.delete(ws); this.gone(ws); ws.account = null; ws.saw = null; if (!this.people.has(old.id)) this.accounts.drop(old); }
      this.welcome(ws, r.account, r.token, m.t);
    } catch (e) { console.error('Erro ao entrar na conta:', e); if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'denied', msg: 'Não consegui entrar agora. Tente de novo.' })); } finally { ws.knock = false; }
  }
  /** Troca de senha: os outros aparelhos desta conta voltam para a tela de entrada; quem está em partida termina a partida. */
  async repass(ws, m) {
    if (ws.knock) return; ws.knock = true; const a = ws.account;
    try { const r = await this.accounts.repass(a, m); if (!r.error) for (const o of [...this.people.get(a.id) || []]) if (o !== ws && !o.room) o.close(4003, 'a senha mudou'); if (ws.readyState === 1) ws.send(JSON.stringify(r.error ? { t: 'passed', error: r.error } : { t: 'passed', token: r.token })); }
    catch (e) { console.error('Erro ao trocar a senha:', e); if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'passed', error: 'Não consegui trocar agora. Tente de novo.' })); } finally { ws.knock = false; }
  }
  /** Conta reconhecida: entra no lobby. O token só viaja quando é novo. how: 'signup' ou 'login', quando a pessoa acabou de digitar. */
  welcome(ws, a, token, how) {
    this.accounts.seen(a); if (ws.account !== a) this.bind(ws, a); this.links.add(ws); ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL, b: this.build, token, how, me: this.accounts.own(a), ...this.waiting(a.id) ? { back: 1 } : {}, ...this.presence() })); this.social.changed(a.id);
  }
  /** Escolhe sala e lado. Quem lidera uma equipe leva junto quem estiver no lobby: os lugares ficam guardados.
   *  Devolve { error } ou { room, team, crew }. */
  seat(a, m) {
    const p = a && this.social.party(a.id), group = p?.members.length > 1 ? p : null, lead = !group || group.lead === a.id, name = group && this.accounts.get(group.lead)?.name, busy = 'O servidor está lotado. Tente de novo em instantes.';
    const crew = group && lead ? group.members.filter(id => id !== a.id && this.link(id) && !this.playing(id)) : [], need = 1 + crew.length, fits = (r, n = need) => { const f = [0, 1].map(t => r.free(t, a?.id)); return f[0] >= f[1] ? f[0] >= n ? 0 : null : f[1] >= n ? 1 : null; };
    const ranked = m.game === RANKED && m.mode !== 'create', game = m.game === undefined ? 'altar' : validMode(m.game);   // null = qualquer modo; quem não informa joga o modo original
    const map = game ? validMap(game, m.map) : null;
    if (m.mode === 'call') {                                          // uma pessoa só, mesmo com equipe; o mapa é sorteado
      if (!a) return { error: 'Entre no lobby antes de fazer a Chamada.' }; const why = whyCall(a.honor, m.hero); if (why) return { error: why }; const room = this.newRoom(false, 'call', MAP_IDS[randomInt(MAP_IDS.length)], false, m.hero); return room ? { room, team: 0, crew: [] } : { error: busy };
    }
    if (m.mode === 'code') {
      const room = this.rooms.get(String(m.code)); if (!room || room.foe) return { error: 'Não achei essa sala. Confira o código.' }; if (room.ranked && !room.holds.has(a?.id)) return { error: 'Essa partida é ranqueada. Entre pelo botão Jogar.' }; if (room.isFull(a?.id)) return { error: 'Essa sala está cheia.' };
      const mate = group?.members.map(id => id !== a.id && this.playing(id)).find(x => x?.room === room), team = room.holds.get(a?.id)?.team ?? (mate && room.free(mate.team) >= need ? mate.team : fits(room)); if (crew.length && team === null) return { error: 'Essa sala não tem lugar para a equipe inteira do mesmo lado.' }; return { room, team, crew };
    }
    if (group && m.mode !== 'create') {
      const mates = group.members.map(id => id !== a.id && this.playing(id)).filter(x => x && !x.room.foe), mate = mates.find(x => !x.room.shut && x.room.free(x.team, a.id) > 0);
      if (mate) return { ...mate, crew: mate.room.free(mate.team, a.id) >= need ? crew : [] }; if (mates.length && !lead) return { error: mates.some(x => x.room.shut) ? 'A ranqueada da sua equipe já começou. Espere ela acabar.' : 'A partida da sua equipe está cheia.' };
    }
    if (ranked && !a) return { error: 'Entre no lobby antes de jogar a ranqueada.' };
    if (!lead) return { error: `Quem começa a partida é ${name}, que lidera a equipe.` };
    if (m.mode === 'create') { const room = this.newRoom(false, game, map); return room ? { room, team: 0, crew } : { error: busy }; }
    const room = [...this.rooms.values()].filter(r => r.open && r.ranked === ranked && !r.shut && (!game || r.match.mode.id === game) && (!map || r.match.map.id === map) && fits(r) !== null).sort((x, y) => y.clients.size - x.clients.size)[0] || this.newRoom(true, game, map, ranked); return room ? { room, team: fits(room), crew } : { error: busy };
  }
  /** Uma conta joga uma partida por vez. Se ela caiu de uma, ou ainda está nela por outra conexão, volta para o mesmo lugar;
   *  se pediu outra sala, sai da anterior. Devolve se voltou. */
  rejoin(ws, a, m) {
    for (const old of [...this.people.get(a.id) || []]) if (old.room) { old.room.leave(old, DROPPED[0]); old.close(ELSEWHERE, 'outra conexão'); }
    const r = this.waiting(a.id); if (!r) return false; if (!['back', 'quick'].includes(m.mode) && String(m.code) !== r.code) { r.forget(a.id); return false; }
    if (!ws.account) this.bind(ws, a); this.links.delete(ws); r.back(ws); this.social.changed(a.id); return true;
  }
  handle(ws, m) {
    const fail = msg => ws.send(JSON.stringify({ t: 'error', msg })), r = ws.room;
    if (m.t === 'hello' && !r && !ws.account) return this.hello(ws, m);
    if ((m.t === 'login' || m.t === 'signup') && !r && !ws.account?.login) return void this.door(ws, m);
    if (m.t === 'pass' && ws.account && !r) return void this.repass(ws, m);
    if (m.t === 'logout' && ws.account && !r) { if (ws.account.login) this.accounts.revoke(ws.account, m.token); return ws.close(1000, 'saiu da conta'); }
    if (m.t === 'me' && ws.account && !r) { this.accounts.update(ws.account, m); this.social.changed(ws.account.id); return ws.send(JSON.stringify({ t: 'me', me: this.accounts.own(ws.account) })); }
    if (m.t === 'bag' && ws.account && !r) { const why = this.accounts.bag(ws.account, m); if (why) return fail(why); this.social.changed(ws.account.id); return ws.send(JSON.stringify({ t: 'me', me: this.accounts.own(ws.account) })); }
    if (m.t === 'join' && !r) {
      if (m.v !== PROTOCOL) return fail('O jogo foi atualizado. Recarregue a página para jogar.'); ws.every = m.every;
      if (m.mode === 'code' && ++ws.tries > 8) return ws.close(1008, 'muitas tentativas');
      const a = ws.account || this.accounts.find(m.token); if (a && this.rejoin(ws, a, m)) return; if (m.mode === 'back') return fail('Essa partida já acabou.');
      const s = this.seat(a, m); if (s.error) return fail(s.error); if (a && !ws.account) this.bind(ws, a);
      this.links.delete(ws); s.room.join(ws, a?.name ?? cleanName(m.name), s.team); if (!a) return; this.accounts.played(a); this.social.changed(a.id);
      for (const id of s.crew) { s.room.hold(id, s.room.match.players.get(ws.pid).team); this.link(id)?.send(JSON.stringify({ t: 'go', code: s.room.code, by: a.name })); } return;
    }
    if (ws.account && !r && ['find', 'friend', 'party', 'at', 'profile', 'ranking'].includes(m.t)) {
      const now = performance.now(), a = ws.account; ws.calls = Math.min(15, (ws.calls ?? 15) + (now - (ws.called || now)) / 1000); ws.called = now; if (ws.calls < 1) return fail('Muitos pedidos seguidos. Espere alguns segundos.'); ws.calls--;
      if (m.t === 'ranking') ws.send(JSON.stringify({ t: 'ranking', ...this.accounts.ranking(a, m.from) })); else if (m.t === 'profile') { const b = this.accounts.get(m.id); ws.send(JSON.stringify({ t: 'profile', id: String(m.id).slice(0, 40), p: b ? this.accounts.profile(b, a) : null })); } else if (m.t === 'find') this.social.find(a, m.q); else if (m.t === 'friend') this.social.friend(a, m); else if (m.t === 'party') this.social.team(a, m); else { ws.training = m.v === 'train'; this.social.changed(a.id); } return;
    }
    if (m.t === 'ping' && !r) return ws.send(JSON.stringify({ t: 'pong', ts: num(m.ts, 0, 1e15) }));
    if (!r) return;
    if (m.t === 'c' && Array.isArray(m.c)) {
      const list = []; for (const c of m.c.slice(-12)) if (Array.isArray(c) && Number.isSafeInteger(c[0]) && c[0] > 0) list.push([c[0], num(c[1], 0, 127) | 0, num(c[2], -1, 1), num(c[3], -1, 1), num(c[4], -10, 10), num(c[5], -1.4, 1.4)]);
      if (Number.isSafeInteger(m.k) && m.k > 0 && m.k <= r.match.tick) ws.pace.seen(m.k, r.match.tick); r.match.queue(ws.pid, list, Number.isSafeInteger(m.v) && m.v > 0 ? m.v : 0);
    } else if (m.t === 'hero' && validHero(m.id)) r.match.setHero(ws.pid, m.id);
    else if (m.t === 'draft' && (m.id === null || validHero(m.id))) r.match.draft?.act(ws.pid, m.id, m.ok === true);
    else if (m.t === 'ping') { const p = r.match.players.get(ws.pid); if (p) p.ping = num(m.rtt, 0, 999) | 0; ws.send(JSON.stringify({ t: 'pong', ts: num(m.ts, 0, 1e15) })); }
    else if (m.t === 'net') { ws.every = ws.pace.every = m.every === 2 ? 2 : 1; }
    else if (m.t === 'gesture') r.match.gesture(ws.pid);
    else if (m.t === 'ready' && r.open) { ws.ok = r.match.phase === 'select'; if (!r.ranked) r.match.choose(ws.pid); }   // o começo é decidido em gather()
    else if (m.t === 'ready' && r.match.choose(ws.pid) && r.expected() === 1) r.match.hurry();
  }
}
