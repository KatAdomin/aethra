// Honra, moedas e personagens liberados: as contas, o que o servidor aceita e a volta de quem caiu.
import { read, write } from './wire.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import path from 'node:path'; import WebSocket from 'ws';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { createHash } from 'node:crypto';
import { HONOR, COINS, LOCKED, PASS_HERO, PRICE, ROAD, STAGES, STARTERS, buy, collect, emptyHonor, fixHonor, hasHero, ready, settle, stageState } from '../shared/honor.js';
import { CHARACTER_IDS, displayName } from '../shared/characters/index.js'; import { Match } from '../shared/sim/match.js'; import { loadAll } from '../shared/maps/index.js'; import { PROTOCOL } from '../shared/config.js'; import { RANKS } from '../shared/rank.js';
const g = (r, more) => ({ r, h: 'character01', t: 300, k: 0, x: 0, a: 0, dmg: 500, heal: 0, obj: 0, ...more });

test('começam liberados os quatro primeiros', () => { assert.deepEqual(STARTERS.map(displayName), ['Gojou', 'Yuuji', 'Megumi', 'Nobara']); assert.equal(LOCKED.length, CHARACTER_IDS.length - 4 - (PASS_HERO ? 1 : 0) - RANKS.filter(r => r.hero).length); for (const id of STARTERS) assert.ok(hasHero(emptyHonor(), id)); for (const id of LOCKED) assert.ok(!hasHero(emptyHonor(), id)); });
test('vitória 20, cada seguida 2 a mais, derrota tira 10 e zera a sequência', () => {
  const h = emptyHonor(), win = () => settle(h, g('w')).honor; assert.deepEqual([win(), win(), win(), win()], [20, 22, 24, 26]); assert.equal(h.now, 92); assert.equal(h.run, 4);
  assert.deepEqual([settle(h, g('d')).honor, h.run], [0, 4], 'empate não mexe'); const l = settle(h, g('l')); assert.deepEqual([l.honor, l.broke, h.now, h.run, h.best, h.top], [-10, 4, 82, 0, 4, 92]); assert.equal(win(), 20);
});
test('a honra não fica negativa; sair vale como derrota e não dá moedas', () => { const h = emptyHonor(); assert.equal(settle(h, g('l')).honor, 0); settle(h, g('w')); const c = h.coins, q = settle(h, g('q')); assert.deepEqual([q.honor, q.coins, h.run, h.coins], [-10, 0, 0, c]); });
test('partida curta não conta e quem não fez nada não ganha', () => { const h = emptyHonor(); assert.equal(settle(h, g('w', { t: 29 })), null); assert.equal(settle(h, null), null); const r = settle(h, g('w', { dmg: 0 })); assert.deepEqual([r.honor, r.coins, h.run], [0, 0, 0]); });
test('moedas: base mais o desempenho, com teto', () => { const h = emptyHonor(); assert.equal(settle(h, g('w', { k: 5, a: 3 })).coins, COINS.w + 26); assert.equal(settle(h, g('l', { k: 99 })).coins, COINS.l + COINS.bonus); assert.ok(PRICE > (COINS.w + COINS.bonus) * 80, 'personagem é bem caro'); });
test('caminho: um personagem a cada 500, um para cada bloqueado, moedas no meio', () => { const heroes = STAGES.filter(s => s.kind === 'hero'); assert.deepEqual(heroes.map(s => s.at), LOCKED.map((_, i) => (i + 1) * 500)); assert.ok(STAGES.filter(s => s.kind !== 'gems').every((s, i) => s.at === (i + 1) * ROAD.small && s.id === s.at)); });
test('diamantes: 10 a cada 150 de honra, sem tirar o lugar das outras recompensas', () => {
  const G = STAGES.filter(s => s.kind === 'gems'); assert.ok(G.every((s, i) => s.at === (i + 1) * 150 && s.gems === 10)); assert.equal(new Set(STAGES.map(s => s.id)).size, STAGES.length); assert.deepEqual(STAGES.map(s => s.at), STAGES.map(s => s.at).sort((a, b) => a - b));
  const h = emptyHonor(); h.top = 310; assert.match(collect(h, 'g450'), /450/); assert.equal(collect(h, 'g150'), ''); assert.equal(collect(h, 300), ''); assert.equal(collect(h, 'g300'), ''); assert.match(collect(h, 'g300'), /já recebeu/); assert.deepEqual([h.gems, h.coins], [20, ROAD.coins]);
  const old = fixHonor({ now: 310, top: 310, coins: 9, got: [100, 200] }); assert.equal(old.gems, 0); assert.equal(fixHonor({ now: 310, top: 310, gems: 3, got: ['g150', 'g300'] }).gems, 13, 'quem recebeu quando valia 5 ganha a diferença'); assert.equal(fixHonor(fixHonor({ now: 310, top: 310, gems: 3, got: ['g150', 'g300'] })).gems, 13, 'uma vez só'); assert.deepEqual(ready(old).map(s => s.id), ['g150', 300, 'g300'], 'conta antiga recebe os que já alcançou'); assert.deepEqual(fixHonor({ ...h }).got.sort(), h.got.sort());
});
test('receber: uma vez só, na ordem que quiser, e o que abriu não fecha', () => {
  const h = emptyHonor(); assert.match(collect(h, 100), /abre com 100/); Object.assign(h, { now: 40, top: 510 }); assert.equal(ready(h).length, 8); assert.equal(collect(h, 100), ''); assert.equal(h.coins, ROAD.coins); assert.match(collect(h, 100), /já recebeu/);
  assert.match(collect(h, 500), /Escolha/); assert.match(collect(h, 500, 'character01'), /Escolha/); assert.match(collect(h, 500, '__proto__'), /Escolha/); assert.equal(collect(h, 500, 'character08'), ''); assert.ok(hasHero(h, 'character08')); assert.match(collect(h, 500, 'character09'), /já recebeu/); assert.match(collect(h, 777), /não existe/);
});
test('comprar: preço certo, sem repetir; com todos liberados a escolha fica guardada', () => {
  const h = emptyHonor(); assert.match(buy(h, LOCKED[0]), /Faltam/); h.coins = PRICE * LOCKED.length + 5; for (const id of LOCKED) assert.equal(buy(h, id), ''); assert.equal(h.coins, 5); assert.match(buy(h, LOCKED[0]), /já tem/); assert.match(buy(h, STARTERS[0]), /não está à venda/);
  h.top = 500; assert.equal(stageState(h, STAGES[4]), 'ready'); assert.ok(!ready(h).some(s => s.kind === 'hero'));
});
test('o personagem do passe não se compra nem sai do Caminho; quem o recebeu fica com ele', () => {
  assert.equal(PASS_HERO, 'character40'); const h = emptyHonor(); h.coins = PRICE; h.top = 500; assert.ok(!LOCKED.includes(PASS_HERO)); assert.ok(!hasHero(h, PASS_HERO)); assert.match(buy(h, PASS_HERO), /passe/); assert.match(collect(h, 500, PASS_HERO), /Escolha/); assert.equal(h.coins, PRICE);
  h.heroes[PASS_HERO] = 5; assert.ok(hasHero(h, PASS_HERO)); assert.deepEqual(fixHonor(h).heroes, { [PASS_HERO]: 5 }, 'sobrevive à leitura da conta');
});
test('dado com defeito ou de conta antiga vira uma honra válida', () => { const old = () => { const o = emptyHonor(); delete o.shared; return o; };   // sem a marca, a honra ainda vai ser dividida entre os personagens
  for (const x of [undefined, null, 5, 'a', [], { now: -3, got: 'x', heroes: null }]) assert.deepEqual(fixHonor(x), x && typeof x === 'object' ? old() : emptyHonor()); assert.deepEqual(fixHonor({ now: 30, top: 1e99, run: 2.5, got: [100, 100, 101], heroes: { character05: 1, character01: 1, outro: 1 } }), { ...old(), now: 30, top: 30, got: [100], heroes: { character05: 1 } }); });
test('na partida só entra quem está liberado, e quatro contas novas nunca repetem', async () => {
  await loadAll(); for (let seed = 1; seed < 30; seed++) { const m = new Match({ seed }), can = id => STARTERS.includes(id), p = [0, 1, 2, 3].map(i => m.addPlayer({ name: 'p' + i, team: 0, can })); assert.equal(new Set(p.map(x => x.hero)).size, 4); assert.ok(p.every(x => can(x.hero))); assert.equal(m.setHero(p[0].id, 'character08'), false); assert.ok(m.setHero(p[0].id, 'character02')); }
});

// ---- servidor de verdade
const PORT = 23000 + Math.floor(Math.random() * 2000), DIR = mkdtempSync(path.join(tmpdir(), 'arena-honra-')), FILE = path.join(DIR, 'accounts.json'), wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 5000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('esperou demais: ' + f); await wait(15); } };
async function open(first) { const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { ws, got: {}, all: [], send: m => ws.send(write(m)) }; ws.on('message', d => { const m = read(d); c.got[m.t] = m; if (m.r) c.r = m.r; if (m.t !== 's') c.all.push(m); }); ws.on('close', k => { c.closed = k; }); await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); if (first) c.send(first); return c; }
const token = 'segredo-de-teste-'.padEnd(32, 'x'), rich = 'outra-conta-de-teste-'.padEnd(32, 'y'), key = t => createHash('sha256').update(t).digest('hex');
test('servidor: compra, caminho, honra e volta de quem caiu', async t => {
  // conta de antes da honra, com um personagem que agora é bloqueado, e outra com moedas
  writeFileSync(FILE, JSON.stringify({ AAAAAAAA: { id: 'AAAAAAAA', key: key(token), name: 'Antiga', hero: 'character09', created: 1, seen: Date.now(), joins: 3 }, BBBBBBBB: { id: 'BBBBBBBB', key: key(rich), name: 'Rica', hero: 'character01', created: 1, seen: Date.now(), joins: 3, honor: { now: 480, top: 510, run: 1, coins: PRICE + 10 } } }));
  const p = spawn(process.execPath, [path.join(import.meta.dirname, '../server/index.js')], { env: { ...process.env, PORT, DATA_DIR: DIR, DROP_MS: 2500 }, stdio: ['ignore', 'pipe', 'inherit'] }); t.after(() => p.kill()); await new Promise(r => p.stdout.once('data', r));
  const a = await open({ t: 'hello', v: PROTOCOL, token }), b = await open({ t: 'hello', v: PROTOCOL, token: rich }); await until(() => a.got.hello && b.got.hello); const ask = async (c, m) => { c.got.me = c.got.error = null; c.send(m); await until(() => c.got.me || c.got.error); return c.got.error?.msg || c.got.me.me; };
  await t.test('conta antiga começa com os quatro iniciais', () => { assert.equal(a.got.hello.me.hero, 'character01'); assert.deepEqual(a.got.hello.me.honor, emptyHonor()); });
  await t.test('não dá para escolher, comprar sem moedas nem se dar honra', async () => { assert.equal((await ask(a, { t: 'me', hero: 'character05', honor: { coins: 1e6 } })).hero, 'character01'); assert.match(await ask(a, { t: 'bag', do: 'buy', hero: 'character05' }), /Faltam/); assert.match(await ask(a, { t: 'bag', do: 'collect', at: 500, hero: 'character05' }), /abre com 500/); });
  await t.test('compra e recompensa ficam na conta', async () => { const m = await ask(b, { t: 'bag', do: 'buy', hero: 'character06' }); assert.equal(m.honor.coins, 10); assert.ok(m.honor.heroes.character06); const n = await ask(b, { t: 'bag', do: 'collect', at: 500, hero: 'character07' }); assert.ok(n.honor.heroes.character07); assert.equal((await ask(b, { t: 'me', hero: 'character07' })).hero, 'character07'); });
  const j = await open({ t: 'join', mode: 'create', token, name: 'x' }); await until(() => j.r);
  await t.test('na sala o bloqueado é recusado', async () => { j.send({ t: 'hero', id: 'character09' }); await wait(200); const me = () => j.r.find(x => x.id === j.got.welcome.id); assert.ok(STARTERS.includes(me().hero)); j.send({ t: 'hero', id: 'character04' }); await until(() => me().hero === 'character04'); });
  await t.test('caiu: o lugar espera, o lobby avisa, e a volta é no mesmo corpo', async () => {
    j.send({ t: 'ready' }); await until(() => j.got.s.ph === 'play'); const id = j.got.welcome.id, code = j.got.welcome.code, v = await open({ t: 'join', mode: 'code', code, name: 'Visita' }); await until(() => v.r); j.ws.terminate(); await until(() => v.r.find(x => x.id === id)?.off);
    const a2 = await open({ t: 'hello', v: PROTOCOL, token }); await until(() => a2.got.hello); assert.equal(a2.got.hello.back, 1); a2.ws.close();
    const k = await open({ t: 'join', mode: 'back', token, map: 'any' }); await until(() => k.got.welcome && k.r); assert.deepEqual([k.got.welcome.id, k.got.welcome.code, k.r.find(x => x.id === id).hero], [id, code, 'character04']); await until(() => !v.r.find(x => x.id === id).off);
    const q = k.got.s.me.st, yaw = 0; let n = 0; const go = setInterval(() => k.send({ t: 'c', c: [1, 2, 3].map(() => [++n, 0, 0, 1, yaw, 0]) }), 50); await wait(600); clearInterval(go); assert.ok(Math.hypot(k.got.s.me.st.x - q.x, k.got.s.me.st.z - q.z) > 0.5, 'os comandos recomeçam do zero');
    // outra janela da mesma conta assume o lugar, sem dobrar a pessoa
    const w = await open({ t: 'join', mode: 'back', token, map: 'any' }); await until(() => w.got.welcome && k.closed); assert.equal(k.closed, 4001); assert.equal(w.got.welcome.id, id);
    w.ws.terminate(); await until(() => v.r.find(x => x.id === id)?.off); await until(() => !v.r.some(x => x.id === id)); const z = await open({ t: 'join', mode: 'back', token, map: 'any' }); await until(() => z.got.error); assert.match(z.got.error.msg, /já acabou/); z.ws.close(); v.ws.close();
  });
  await t.test('outra pessoa vê a honra no perfil', async () => { a.send({ t: 'profile', id: 'BBBBBBBB' }); await until(() => a.got.profile); assert.deepEqual(a.got.profile.p.honor, { now: 480, top: 510, best: 1, by: {} }); });
  p.kill('SIGTERM'); await new Promise(r => p.once('exit', r)); const d = JSON.parse(readFileSync(FILE, 'utf8')); assert.ok(d.BBBBBBBB.honor.heroes.character06); assert.equal(d.BBBBBBBB.honor.now, 480);
});

// ---- sala dentro do próprio teste, com o tempo acelerado
test('sala: aberta vale honra, com código não; quem cai no fim recebe e quem sai perde', async t => {
  process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), 'arena-sala-')); const { Lobby } = await import('../server/lobby.js'), L = new Lobby(); t.after(() => L.close());
  const sock = () => ({ readyState: 1, bufferedAmount: 0, got: [], send(s) { this.got.push(read(s)); }, close(k) { this.shut = k; } }), person = name => { const { account, token } = L.accounts.create({ name }), link = sock(); L.bind(link, account); L.links.add(link); return { account, token, link, gain: () => link.got.filter(m => m.t === 'gain').at(-1) }; };
  const enter = (p, open, code) => { const r = code ? L.rooms.get(code) : L.newRoom(open, 'altar'), ws = sock(); clearInterval(L.clock); L.bind(ws, p.account); r.join(ws, p.account.name, 0); return { r, ws, me: r.match.players.get(ws.pid) }; };
  const play = (r, s) => { r.match.phaseT = Math.min(r.match.phaseT, 0.01); for (let i = 0; i < s * 60; i++) r.match.step(); }, end = (r, team) => { r.match.finish(team); r.last = performance.now(); r.acc = 1.5 / 60; r.loop(); };
  const a = person('Ana'), b = person('Bia'), x = enter(a, true), y = enter(b, true, x.r.code); play(x.r, 35); x.me.stats.damage = y.me.stats.damage = 100;
  y.r.leave(y.ws, 1006); assert.ok(y.me.brain && y.me.off); assert.equal(L.waiting(b.account.id), y.r); end(x.r, 0); assert.deepEqual([a.gain().r, a.gain().honor, a.account.honor.run], ['w', 20, 1]); assert.equal(b.gain().honor, 20, 'caiu, mas a partida acabou dentro do prazo'); assert.ok(a.gain().coins >= COINS.w);
  const c = enter(a, true); play(c.r, 35); c.r.leave(c.ws, 1005); assert.deepEqual([a.gain().r, a.gain().honor, a.gain().coins, a.account.honor.now, a.account.honor.run], ['q', -10, 0, 10, 0]);
  const d = enter(a, true); play(d.r, 35); d.r.leave(d.ws, 1001); d.r.away.get(a.account.id).until = 0; d.r.last = performance.now(); d.r.loop(); assert.equal(a.account.honor.now, 0, 'não voltou'); assert.ok(!d.r.match.players.has(d.ws.pid));
  const n = a.link.got.filter(m => m.t === 'gain').length, e = enter(b, false), was = b.account.honor.now, games = b.account.rec.n; play(e.r, 35); e.me.stats.damage = 100; end(e.r, 0); assert.equal(b.account.honor.now, was); assert.equal(b.account.rec.n, games + 1, 'mas entra nas estatísticas'); assert.equal(a.link.got.filter(m => m.t === 'gain').length, n);
  x.r.forget(b.account.id); e.r.leave(e.ws, 1005);
  // mesma conta em duas conexões: a nova assume, sem contar duas vezes
  const f = enter(b, true), w = sock(); play(f.r, 1); L.handle(w, { t: 'join', v: PROTOCOL, mode: 'quick', token: b.token, map: 'any' }); assert.equal(f.ws.shut, 4001); assert.equal(w.pid, f.ws.pid); assert.equal(f.r.clients.size, 1); assert.equal(f.r.match.humans(), 1);
  // erro em uma sala fecha só ela
  const bad = enter(a, true), err = console.error; console.error = () => {}; bad.r.match.step = () => { throw new Error('de propósito'); }; bad.r.last = 0; L.tick(); console.error = err; assert.equal(bad.ws.shut, 1011); assert.ok(!L.rooms.has(bad.r.code)); assert.ok(L.rooms.has(f.r.code)); assert.equal(a.account.honor.now, 0);
});
