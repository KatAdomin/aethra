// Lobby: identidade, gravação em disco, presença e convivência com clientes antigos.
import { read, write } from './wire.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import path from 'node:path';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import WebSocket from 'ws';
import { PROTOCOL } from '../shared/config.js';
const PORT = 21000 + Math.floor(Math.random() * 2000), DIR = mkdtempSync(path.join(tmpdir(), 'arena-')), FILE = path.join(DIR, 'accounts.json');
const until = async (f, ms = 4000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('esperou demais: ' + f); await new Promise(r => setTimeout(r, 15)); } };
async function server() {
  const p = spawn(process.execPath, [path.join(import.meta.dirname, '../server/index.js')], { env: { ...process.env, PORT, DATA_DIR: DIR }, stdio: ['ignore', 'pipe', 'pipe'] }); p.err = ''; p.stderr.on('data', d => { p.err += d; });
  await new Promise(r => p.stdout.once('data', r)); return { p, stop: () => new Promise(r => { p.once('exit', r); p.kill('SIGTERM'); }) };
}
async function open(first) { const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { ws, got: {}, send: m => ws.send(write(m)) }; ws.on('message', d => { const m = read(d); c.got[m.t] = m; }); ws.on('close', () => { c.closed = true; }); await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); if (first) c.send(first); return c; }
const hello = async m => { const c = await open({ t: 'hello', v: PROTOCOL, ...m }); await until(() => c.got.hello); c.me = c.got.hello.me; return c; };

test('lobby', async t => {
  let s = await server(); t.after(() => s.p.kill());
  const a = await hello({ name: '  Ana <b>  Lima ', hero: 'character03' }), token = a.got.hello.token;
  await t.test('conta nova: identificador, nome limpo, personagem', () => { assert.match(a.me.id, /^[2-9A-HJ-NP-Z]{8}$/); assert.equal(a.me.name, 'Ana b Lima'); assert.equal(a.me.hero, 'character03'); assert.ok(a.me.saved); assert.ok(token.length >= 32); assert.equal(a.me.key, undefined); assert.equal(a.got.hello.v, PROTOCOL); });
  await t.test('o mesmo token volta para a mesma conta; token errado ou nenhum pede nome e senha', async () => {
    const again = await hello({ token, name: 'Outro' }); assert.equal(again.me.id, a.me.id); assert.equal(again.me.name, 'Ana b Lima'); assert.equal(again.got.hello.token, undefined);
    const saved = () => { try { return readFileSync(FILE, 'utf8'); } catch { return ''; } }; await until(() => saved().includes(a.me.id)); const size = Object.keys(JSON.parse(saved())).length; for (const x of [{ token: token.slice(0, -1) + (token.endsWith('_') ? '-' : '_'), name: 'Intruso' }, { bare: 1, name: 'Intruso' }]) { const c = await open({ t: 'hello', v: PROTOCOL, ...x }); await until(() => c.got.door); assert.equal(c.got.hello, undefined); c.send({ t: 'me', name: 'Nada' }); c.send({ t: 'ranking' }); c.send({ t: 'ping', ts: 3 }); await until(() => c.got.pong); assert.equal(c.got.me, undefined); assert.equal(c.got.ranking, undefined); c.ws.close(); } assert.equal(Object.keys(JSON.parse(saved())).length, size, 'nenhuma conta criada');
    const past = await open({ t: 'hello', v: 16, bare: 1 }); await until(() => past.got.error); assert.match(past.got.error.msg, /Recarregue/); past.ws.close(); again.ws.close();
  });
  await t.test('mudança de nome e personagem; valores inválidos são ignorados', async () => {
    a.send({ t: 'me', name: 'Bia', hero: 'character04' }); await until(() => a.got.me); assert.deepEqual([a.got.me.me.name, a.got.me.me.hero], ['Bia', 'character04']);
    a.got.me = null; a.send({ t: 'me', hero: '__proto__', id: 'AAAAAAAA', created: 1 }); await until(() => a.got.me); assert.equal(a.got.me.me.hero, 'character04'); assert.equal(a.got.me.me.id, a.me.id); assert.equal(a.got.me.me.created, a.me.created);
  });
  await t.test('presença conta pessoas, não conexões', async () => {
    await until(() => a.got.lobby?.online === 1 || a.got.hello.online === 1); const b = await hello({ name: 'Beto' }), b2 = await hello({ token: b.got.hello.token }); assert.equal(b2.got.hello.online, 2);
    const g = await open({ t: 'join', mode: 'create', token: b.got.hello.token, name: 'mentira' }); await until(() => g.got.s && a.got.lobby?.playing === 1); assert.equal(a.got.lobby.online, 2);
    assert.ok(g.got.s.p.length); g.ws.close(); await until(() => a.got.lobby.playing === 0); b.ws.close(); b2.ws.close(); await until(() => a.got.lobby.online === 1);
  });
  await t.test('na partida vale o nome da conta; cliente antigo, sem token, continua entrando', async () => {
    const g = await open({ t: 'join', mode: 'create', token, name: 'mentira' }), old = await open(); await until(() => g.got.welcome && g.got.s); let r; g.ws.on('message', d => { r = read(d).r || r; });
    old.send({ t: 'join', mode: 'code', code: g.got.welcome.code, name: 'Antigo' }); await until(() => old.got.welcome && r?.some(p => p.name === 'Antigo')); assert.ok(r.some(p => p.name === 'Bia')); assert.ok(!r.some(p => p.name === 'mentira')); g.ws.close(); old.ws.close();
  });
  await t.test('ping no lobby e lixo na entrada', async () => { a.send({ t: 'ping', ts: 7 }); await until(() => a.got.pong); assert.equal(a.got.pong.ts, 7); for (const m of ['x', 'null', '[]', '{"t":"me","name":{},"hero":[]}', '{"t":"hello","token":{}}']) a.ws.send(m); a.got.pong = null; a.send({ t: 'ping', ts: 8 }); await until(() => a.got.pong); for (const m of [{ t: 'hello', v: PROTOCOL, token: { x: 1 }, name: null, hero: 5 }, { t: 'signup', name: {}, pass: [] }, { t: 'login', name: 7, pass: { x: 1 } }, { t: 'login' }, { t: 'pass' }, { t: 'logout' }]) { const j = await open(m); j.send({ t: 'ping', ts: 1 }); await until(() => j.got.pong); assert.equal(j.got.hello, undefined); j.ws.close(); } const j = await hello({ hero: 5, name: 'Torto' }); assert.equal(j.me.hero, 'character01'); j.ws.close(); });
  await t.test('sobrevive ao reinício e não guarda o token', async () => {
    a.send({ t: 'me', name: 'Carla' }); await new Promise(r => setTimeout(r, 60)); await s.stop(); const raw = readFileSync(FILE, 'utf8'); assert.ok(!raw.includes(token)); assert.ok(raw.includes('Carla'));
    s = await server(); const back = await hello({ token }); assert.equal(back.me.id, a.me.id); assert.equal(back.me.name, 'Carla'); back.ws.close();
  });
  await t.test('os dados não saem pelo HTTP', async () => { for (const p of ['/data/accounts.json', '/client/../data/accounts.json', '/client/%2e%2e/data/accounts.json']) assert.equal((await fetch(`http://localhost:${PORT}${p}`)).status, 404); });
  await t.test('arquivo estragado é guardado, não apagado', async () => { await s.stop(); writeFileSync(FILE, '{"x":'); s = await server(); assert.ok(readdirSync(DIR).some(f => f.includes('corrompido'))); assert.ok((await hello({ name: 'D' })).me.id); });
});
