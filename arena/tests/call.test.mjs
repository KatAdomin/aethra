// Chamada: a cada cinco vitórias, um contra um para libertar um personagem.
import { read, write } from './wire.mjs'; import test from 'node:test'; import assert from 'node:assert/strict';
import { ALL_FREE, CALL, LOCKED, PASS_HERO, STARTERS, callReady, callable, emptyHonor, endCall, fixHonor, hasHero, settle, whyCall } from '../shared/honor.js'; import { RANKS } from '../shared/rank.js'; import { DUEL } from '../shared/modes/call.js'; import { MODES, MODE_IDS, validMode } from '../shared/modes/index.js';
import { emptyPass, heroLevel, owed } from '../shared/pass.js'; import { CONFIG, PROTOCOL } from '../shared/config.js'; import { MAP_IDS, loadAll } from '../shared/maps/index.js'; import { Match } from '../shared/sim/match.js'; import { BotBrain } from '../shared/sim/bots.js'; import { CHARACTERS } from '../shared/characters/index.js';
await loadAll(); const FOE = 'character10', win = { r: 'w', t: 200, k: 3, x: 0, a: 0, dmg: 900, heal: 0, obj: 0, h: 'character01' };
const duel = (o = {}) => { const m = new Match({ mode: 'call', map: o.map || 'map04', seed: o.seed || 3, config: { foe: o.foe || FOE, phase: { select: 60, ended: 3 } } }), p = m.addPlayer({ name: 'Ana', team: 0, hero: o.hero || 'character01' }); m.fillBots(); const foe = [...m.players.values()].find(x => x !== p), run = s => { for (let i = 0; i < s * CONFIG.tick; i++) m.step(); }; if (!o.wait) { m.choose(p.id); m.hurry(); run(3); if (!o.live) foe.brain.think = () => {}; } return { m, p, foe, run, ev: k => m.takeEvents().filter(e => e[0] === k) }; };

test('cada vitória que vale honra enche um pedaço; derrota, empate e quem fica parado não mexem', () => {
  const h = emptyHonor(); assert.equal(ALL_FREE, false); assert.equal(CALL.wins, 5); for (let i = 1; i <= 4; i++) assert.equal(settle(h, win).calls, i); assert.ok(!callReady(h)); assert.match(whyCall(h, FOE), /Falta 1 vitória/);
  for (const r of ['l', 'd', 'q']) assert.equal(settle(h, { ...win, r }).calls, undefined); settle(h, { ...win, k: 0, dmg: 0 }); settle(h, { ...win, t: 5 }); assert.equal(h.call, 4); settle(h, win); assert.ok(callReady(h)); assert.equal(whyCall(h, FOE), ''); settle(h, win); assert.equal(h.call, 6, 'as que sobram ficam para a próxima'); assert.equal(fixHonor(JSON.parse(JSON.stringify(h))).call, 6); assert.equal(fixHonor({ call: -3 }).call, 0);
});
test('vencer liberta e gasta a Chamada; perder, empatar ou sair só gasta', () => {
  for (const [r, won] of [['w', true], ['l', false], ['d', false], ['q', false]]) { const h = { ...emptyHonor(), call: 7 }; assert.deepEqual(endCall(h, FOE, { r }), { hero: FOE, won, left: 2 }); assert.equal(hasHero(h, FOE), won); assert.equal(endCall(h, FOE, { r: 'w' }), null, 'sem outra Chamada não vale'); assert.equal(h.call, 2); assert.equal(h.now, 0); }
});
test('só entram os bloqueados comuns: nem os seus, nem o do passe, nem o prêmio da Ranqueada', () => {
  const h = { ...emptyHonor(), call: 5 }; h.heroes[FOE] = 1; assert.equal(callable(h).length, LOCKED.length - 1); for (const id of [STARTERS[0], FOE, PASS_HERO, RANKS.find(r => r.hero).hero, 'x', null, '__proto__']) assert.notEqual(whyCall(h, id), '', String(id));
});
test('quem recebeu diamantes no nível do personagem do passe fica com ele agora', () => {
  assert.ok(heroLevel > 0); const a = { honor: emptyHonor(), pass: emptyPass() }; owed(a); assert.ok(!hasHero(a.honor, PASS_HERO)); a.pass.got = ['free' + heroLevel]; owed(a); assert.ok(hasHero(a.honor, PASS_HERO));
});
test('o modo não aparece nas listas nem no sorteio', () => { assert.ok(MODES.call.duel); assert.equal(MODES.call.name, 'Chamada'); assert.ok(!MODE_IDS.includes('call')); assert.equal(validMode('call'), null); });
test('um contra um: do outro lado está o personagem chamado', () => { const { m, p, foe } = duel({ wait: 1 }); assert.equal(m.players.size, 2); assert.deepEqual([foe.hero, foe.team, foe.bot, foe.name], [FOE, 1, true, CHARACTERS[FOE] && foe.name]); assert.equal(m.isFull(), false); assert.ok(m.setHero(p.id, 'character02')); assert.equal(m.players.size, 2); });
test('ele leva 1,5× de dano; você, o normal', () => {
  const { m, p, foe, run } = duel(); run(DUEL.lock + 0.2); for (const x of [p, foe]) Object.assign(x.st, { x: 0, z: 0 }); const hit = (a, b) => { b.hp = b.def.health; b.shield = 0; m.damage(a, b, 100); return b.def.health - b.hp; }; const base = new Match({ mode: 'elimination', map: 'map04', seed: 3, config: { fillWithBots: false, phase: { select: 0.1 } } }), a = base.addPlayer({ name: 'a', team: 0, hero: 'character01' }), b = base.addPlayer({ name: 'b', team: 1, hero: FOE }); for (let i = 0; i < 60; i++) base.step(); for (const x of [a, b]) Object.assign(x.st, { x: 0, z: 0 });
  const plain = (s, d) => { d.hp = d.def.health; base.damage(s, d, 100); return d.def.health - d.hp; }; assert.ok(Math.abs(hit(p, foe) - plain(a, b) * 1.5) < 0.01); assert.ok(Math.abs(hit(foe, p) - plain(b, a)) < 0.01);
});
test('a cada ponto os dois voltam para a base e a contagem recomeça; com três acaba', () => {
  const { m, p, foe, run } = duel(); assert.ok(m.obj.lock > 0); const door = m.map.spawnRoom[0]; p.st.x = 0; m.step(); assert.ok(p.st.x <= door.x1, 'ninguém sai durante a contagem'); run(DUEL.lock); assert.equal(m.obj.lock <= 0, true); p.st.x = 0; m.step(); assert.ok(Math.abs(p.st.x) < 2);
  m.kill(foe, p); m.kill(p, foe); assert.deepEqual(m.obj.score, [1, 0], 'depois do ponto, nada conta'); run(DUEL.pause + 0.1); assert.ok(m.alive(p) && m.alive(foe) && m.inSpawn(p) && m.inSpawn(foe)); assert.ok(m.obj.lock > DUEL.lock - 0.3); assert.equal(foe.hp, foe.def.health); assert.equal(foe.soft, DUEL.power);
  run(DUEL.lock); m.kill(p, null, 'fall'); assert.deepEqual(m.obj.score, [1, 1], 'cair sozinho dá o ponto'); run(DUEL.pause + DUEL.lock + 0.3); m.kill(foe, p); run(DUEL.pause + DUEL.lock + 0.3); assert.equal(m.phase, 'play'); m.kill(foe, p); assert.equal(m.phase, 'ended'); assert.equal(m.winner, 0); assert.equal(m.report(p).r, 'w');
});
test('ninguém prende a sala: no fim do tempo vence quem está na frente, e empate não liberta', () => {
  const a = duel(); a.run(DUEL.lock + 0.2); a.m.obj.score = [0, 1]; a.m.obj.t = 0.5; a.run(1); assert.equal(a.m.report(a.p).r, 'l'); const b = duel(); b.run(DUEL.lock + 0.2); b.m.obj.t = 0.5; b.run(DUEL.extra + 2); assert.equal(b.m.phase, 'ended'); assert.equal(b.m.report(b.p).r, 'd');
});
test('os bots se encontram e a luta termina, nos quatro mapas', () => {
  MAP_IDS.forEach((map, i) => { const { m, p, run } = duel({ map, seed: 11 + i, live: 1, foe: LOCKED[i * 7], hero: STARTERS[i] }); p.brain = new BotBrain(m, p); for (let t = 0; t < 600 && m.phase === 'play'; t += 5) run(5); assert.equal(m.phase, 'ended', map); assert.ok(Math.max(...m.obj.score) === DUEL.target, `${map}: ${m.obj.score}`); });
});
test('servidor: abre só para quem pode, ninguém mais entra, e o resultado vai para a conta', async () => {
  const { Lobby } = await import('../server/lobby.js'), L = new Lobby(); clearInterval(L.news);
  const sock = on => ({ readyState: 1, bufferedAmount: 0, got: [], on: (k, f) => { on[k] = f; }, send(s) { this.got.push(read(s)); }, close() {}, say: m => on.message(write(m)), end: c => on.close(c), last(k) { return this.got.filter(m => m.t === k).at(-1); } });
  const person = name => { const { account, token } = L.accounts.create({ name }), link = sock({}); L.bind(link, account); L.links.add(link); return { account, link, enter: more => { const ws = sock({}); L.connect(ws); ws.say({ t: 'join', v: PROTOCOL, mode: 'call', token, ...more }); clearInterval(L.clock); return ws; } }; };
  const a = person('Ana'), b = person('Bia'); assert.match(a.enter({ hero: FOE }).last('error').msg, /Faltam 5 vitórias/); a.account.honor.call = 11; assert.ok(a.enter({ hero: PASS_HERO }).last('error')); assert.ok(a.enter({}).last('error'));
  let ws = a.enter({ hero: FOE }); const w = ws.last('welcome'), room = ws.room; assert.equal(w.mode, 'call'); assert.equal(w.code, null); assert.ok(MAP_IDS.includes(w.map)); assert.equal(room.match.players.size, 2); assert.ok(b.enter({ mode: 'code', code: room.code }).last('error'), 'nem com o código');
  ws.say({ t: 'ready' }); const step = s => { for (let i = 0; i < s * CONFIG.tick; i++) room.match.step(); }; step(3); assert.equal(room.match.phase, 'play'); assert.equal(a.account.honor.call, 11, 'só gasta no fim');
  room.match.finish(0); room.was = 'play'; const seat = room.clients.get(ws.pid); room.log(seat.account, seat.pid); assert.ok(L.accounts.can(a.account, FOE)); assert.equal(a.account.honor.call, 6); assert.deepEqual(a.link.last('gain').call, { hero: FOE, won: true, left: 6 }); assert.equal(a.link.last('me').me.honor.call, 6); assert.equal(a.account.rec?.n || 0, 0, 'não entra no registro'); room.over(); assert.ok(ws.last('over')); assert.equal(ws.room, null);
  ws = a.enter({ hero: 'character12' }); const second = ws.room; ws.say({ t: 'ready' }); for (let i = 0; i < 3 * CONFIG.tick; i++) second.match.step(); second.leave(ws, 1000); assert.equal(a.account.honor.call, 1, 'sair no meio gasta'); assert.ok(!L.accounts.can(a.account, 'character12')); assert.equal(a.link.last('gain').r, 'q');
  a.account.honor.call = 5; ws = a.enter({ hero: 'character12' }); ws.room.leave(ws, 1000); assert.equal(a.account.honor.call, 5, 'desistir na escolha não gasta'); clearInterval(L.clock); L.close();
});
