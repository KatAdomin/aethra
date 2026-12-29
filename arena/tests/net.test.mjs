import { read, write } from './wire.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import path from 'node:path'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import WebSocket from 'ws';
const PORT = 18000 + Math.floor(Math.random() * 2000), url = `http://localhost:${PORT}`;
const wait = ms => new Promise(r => setTimeout(r, ms));
async function client(join) {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { ws, last: null, ev: [], send: m => ws.send(write(m)) };
  ws.on('message', d => { const m = read(d); if (m.t === 's') { c.last = m; c.ev.push(...m.ev); if (m.r) c.roster = m.r; } else c[m.t] = m; }); ws.on('close', k => { c.closed = k; });
  await new Promise(r => ws.on('open', r)); if (join) { c.send({ t: 'join', ...join }); for (let i = 0; i < 50 && !c.welcome && !c.error; i++) await wait(20); } return c;
}
test('servidor: salas, previsão, segurança', async t => {
  const srv = spawn(process.execPath, [path.join(import.meta.dirname, '../server/index.js')], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'arena-')) }, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => srv.kill()); await new Promise(r => srv.stdout.once('data', r));
  await t.test('arquivos: só client/ e shared/', async () => {
    assert.equal((await fetch(url + '/client/')).status, 200); assert.equal((await fetch(url + '/shared/config.js')).status, 200);
    for (const p of ['/server/index.js', '/package.json', '/client/%2e%2e/package.json', '/client/..%2f..%2fREADME.md', '/tools/reference/character01.png']) assert.equal((await fetch(url + p)).status, 404, p);
  });
  const a = await client({ name: 'Ana<script>', mode: 'create' }), b = await client({ name: 'Bia', mode: 'code', code: a.welcome.code }), x = await client({ name: 'X', mode: 'code', code: '000000' });
  await t.test('sala com código e times opostos', async () => { assert.ok(x.error); assert.equal(b.welcome.code, a.welcome.code); assert.notEqual(a.welcome.team, b.welcome.team); await wait(150); assert.equal(a.roster.find(p => p.id === a.welcome.id).name, 'Anascript'); });
  await t.test('mapa: vale o recomendado, o pedido só quando serve para o modo, e página antiga pede para recarregar', async () => {
    const q = (game, map, mode = 'create') => client({ name: 'M', mode, game, map }), auto = await q('escort', null), pick = await q('elimination', 'map02'), wrong = await q('zones', 'map99'), junk = await q('zones', '__proto__'), old = await client({ name: 'M', mode: 'create', game: 'zones', v: 8 });
    assert.equal(auto.welcome.map, 'map03'); assert.equal(pick.welcome.map, 'map02'); assert.equal(wrong.welcome.map, 'map02'); assert.equal(junk.welcome.map, 'map02'); assert.equal(old.welcome, undefined); assert.match(old.error.msg, /Recarregue/);
    const a = await q('elimination', 'map03', 'quick'), b = await q('elimination', 'map02', 'quick'), c = await q('elimination', 'map03', 'quick'); assert.equal(a.welcome.map, 'map03'); assert.equal(b.welcome.map, 'map02'); assert.equal(c.welcome.code, a.welcome.code, 'mesmo modo e mapa, mesma sala');
    const late = await client({ name: 'M', mode: 'code', code: auto.welcome.code }); assert.equal(late.welcome.map, 'map03'); for (const x of [auto, pick, wrong, junk, old, a, b, c, late]) x.ws.close();
  });
  await t.test('modo: a sala diz qual é, valida o pedido e só junta quem escolheu o mesmo', async () => {
    const q = game => client({ name: 'Q', mode: 'quick', ...game && { game } }), [z1, e1, old, bad] = [await q('zones'), await q('escort'), await q(), await q('__proto__')], z2 = await q('zones'), any = await q('any');
    assert.equal(z1.welcome.mode, 'zones'); assert.equal(e1.welcome.mode, 'escort'); assert.equal(old.welcome.mode, 'altar', 'cliente antigo cai no modo original'); assert.ok(['altar', 'zones', 'escort', 'elimination'].includes(bad.welcome.mode));
    assert.equal(z2.welcome.code, z1.welcome.code); assert.equal(any.welcome.code, z1.welcome.code, 'qualquer modo entra na sala mais cheia'); const tr = await client({ name: 'T', mode: 'create', game: 'training' }); assert.notEqual(tr.welcome.mode, 'training', 'treino não existe no servidor');
    await wait(120); assert.equal(z1.last.o.p.length, 3); assert.equal(e1.last.o.a, 0); for (const c of [z1, e1, old, bad, z2, any, tr]) c.ws.close();
  });
  await t.test('comandos movem o jogador e são confirmados', async () => {
    a.send({ t: 'hero', id: 'character03' }); await wait(120); const x0 = a.last.me.st.x, yaw = a.welcome.team ? -Math.PI / 2 : Math.PI / 2;
    for (let i = 0; i < 30; i++) { a.send({ t: 'c', c: [[i * 2 + 1, 0, 0, 1, yaw, 0], [i * 2 + 2, 0, 0, 1, yaw, 0]] }); await wait(33); } await wait(150);
    assert.equal(a.last.me.q, 60); assert.ok(Math.abs(a.last.me.st.x - x0) > 3); const seen = b.last.p.find(p => p[0] === a.welcome.id); assert.ok(Math.abs(seen[1] - a.last.me.st.x) < 0.5); assert.equal(b.roster.find(p => p.id === a.welcome.id).hero, 'character03');
  });
  await t.test('economia de dados: metade das fotos, sem perder o que aconteceu', async () => {
    let n = 0; const count = d => { if (d[0] !== 123) n++; }; b.ws.on('message', count); const ack = setInterval(() => b.send({ t: 'c', k: b.last.k, c: [] }), 40); await wait(1000); const all = n; b.send({ t: 'net', every: 2 }); await wait(100); n = 0; await wait(1000); const half = n; b.send({ t: 'net', every: 1 }); clearInterval(ack); b.ws.off('message', count); assert.ok(all >= 17 && half >= 7 && half <= 12, `${all} e ${half}`);
  });
  await t.test('entrada maliciosa não derruba nem quebra', async () => {
    for (const m of ['x', '[]', 'null', '{"t":"c","c":[[null],[1e99,1],["a"],[70,99999,1e9,null,"z",{}]]}', '{"t":"hero","id":"__proto__"}', '{"t":"hero","id":{}}', '{"t":"join","name":{}}']) b.ws.send(m);
    await wait(150); assert.equal(b.closed, undefined); assert.ok(b.last.p.every(p => p.slice(1).every(Number.isFinite)));
  });
  await t.test('acelerar comandos não acelera o jogador', async () => {
    const x0 = b.last.me.st.x, yaw = b.welcome.team ? -Math.PI / 2 : Math.PI / 2; let q = 1000;
    const t0 = Date.now(); for (let i = 0; i < 40; i++) { b.send({ t: 'c', c: Array.from({ length: 12 }, () => [++q, 0, 0, 1, yaw, 0]) }); await wait(16); } await wait(60); const max = 7.1 * ((Date.now() - t0) / 1000 + 0.3); assert.ok(Math.abs(b.last.me.st.x - x0) < Math.min(max, 11), `andou ${Math.abs(b.last.me.st.x - x0)}`);
  });
  await t.test('inundação de mensagens desconecta só o autor', async () => { for (let i = 0; i < 400; i++) x.send({ t: 'ping', ts: 1 }); await wait(200); assert.ok(x.closed); assert.equal(a.closed, undefined); });
  a.ws.close(); await wait(100); assert.ok(!b.last.p.some(p => p[0] === a.welcome.id)); b.ws.close();
});
