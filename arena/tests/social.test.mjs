// Amizades, convites e equipes, com o servidor de verdade e várias contas ligadas ao mesmo tempo.
import { read, write } from './wire.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import path from 'node:path';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import WebSocket from 'ws';
import { PROTOCOL } from '../shared/config.js';
const PORT = 24000 + Math.floor(Math.random() * 2000), DIR = mkdtempSync(path.join(tmpdir(), 'arena-')), FILE = path.join(DIR, 'accounts.json');
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, why = String(f), ms = 5000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('esperou demais: ' + why); await wait(12); } };
async function server() {
  const p = spawn(process.execPath, [path.join(import.meta.dirname, '../server/index.js')], { env: { ...process.env, PORT, DATA_DIR: DIR, AWAY_MS: 1200 }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(r => p.stdout.once('data', r)); return { p, stop: () => new Promise(r => { p.once('exit', r); p.kill('SIGTERM'); }) };
}
async function open(first) {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { ws, notes: [], errors: [], gos: [], soc: null, send: m => ws.send(write(m)), close: () => ws.close() };
  ws.on('message', d => { const m = read(d); if (m.t === 'social') c.soc = m; else if (m.t === 'note') c.notes.push(m); else if (m.t === 'error') c.errors.push(m.msg); else if (m.t === 'go') c.gos.push(m); else if (m.t === 's') { if (m.r) c.roster = m.r; c.snap = m; } else c[m.t] = m; });
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); c.send(first); return c;
}
const enter = async (name, token) => { const c = await open({ t: 'hello', v: PROTOCOL, name, token }); await until(() => c.hello && c.soc, 'hello'); c.id = c.hello.me.id; c.token = c.hello.token || token; return c; };
const join = async (who, m) => { const c = await open({ t: 'join', token: who.token, ...m }); await until(() => c.welcome || c.errors.length, 'join'); return c; };
const befriend = async (a, b) => { a.send({ t: 'friend', do: 'add', id: b.id }); await until(() => b.soc.in.some(x => x.id === a.id), 'pedido'); b.send({ t: 'friend', do: 'accept', id: a.id }); await until(() => a.soc.friends.some(x => x.id === b.id) && b.soc.friends.some(x => x.id === a.id), 'amizade'); };
const team = async (a, b) => { a.send({ t: 'party', do: 'invite', id: b.id }); await until(() => b.soc.invites.some(i => i.from.id === a.id), 'convite'); b.send({ t: 'party', do: 'accept', p: b.soc.invites.find(i => i.from.id === a.id).p }); await until(() => a.soc.party?.members.some(m => m.id === b.id) && b.soc.party?.members.some(m => m.id === a.id), 'equipe'); };
const at = (c, id) => c.soc.friends.find(f => f.id === id)?.at;

test('amizades e equipes', async t => {
  let s = await server(); t.after(() => s.p.kill());
  let [a, b, c, d, e] = await Promise.all(['Ana', 'Béto', 'Caio', 'Dora', 'Eva'].map(n => enter(n)));
  await t.test('procurar por nome (sem acento) e por identificador', async () => {
    a.send({ t: 'find', q: 'BETO' }); await until(() => a.found); assert.deepEqual(a.found.list, [{ id: b.id, name: 'Béto', hero: 'character01' }]);
    a.found = null; a.send({ t: 'find', q: `${c.id.slice(0, 4)}-${c.id.slice(4)}`.toLowerCase() }); await until(() => a.found); assert.equal(a.found.list[0].id, c.id);
    a.found = null; a.send({ t: 'find', q: a.id }); await until(() => a.found); assert.ok(a.found.self); assert.equal(a.found.list.length, 0);
    a.found = null; a.send({ t: 'find', q: '' }); await until(() => a.found); assert.equal(a.found.list.length, 0);
    assert.ok(!JSON.stringify(a.found).includes('key'));
  });
  await t.test('pedido, recusa, espera para repetir, cancelamento', async () => {
    a.send({ t: 'friend', do: 'add', id: d.id }); await until(() => d.soc.in.length === 1 && a.soc.out.length === 1); assert.equal(d.notes.at(-1).k, 'request'); assert.equal(d.notes.at(-1).who.name, 'Ana');
    a.send({ t: 'friend', do: 'add', id: d.id }); await until(() => a.errors.length === 1); d.send({ t: 'friend', do: 'refuse', id: a.id }); await until(() => !a.soc.out.length && !d.soc.in.length);
    a.send({ t: 'friend', do: 'add', id: d.id }); await until(() => a.errors.length === 2); assert.match(a.errors[1], /amanhã/); assert.equal(d.soc.in.length, 0);
    e.send({ t: 'friend', do: 'add', id: d.id }); await until(() => d.soc.in.length); e.send({ t: 'friend', do: 'cancel', id: d.id }); await until(() => !d.soc.in.length);
    d.send({ t: 'friend', do: 'accept', id: e.id }); await until(() => d.errors.length); assert.equal(d.soc.friends.length, 0, 'ninguém vira amigo sem pedido');
  });
  await t.test('aceitar vale para os dois; pedidos cruzados viram amizade; quem recusou pode adicionar', async () => {
    await befriend(a, b); assert.equal(at(a, b.id), 'lobby'); await befriend(a, c); await befriend(b, c);
    d.send({ t: 'friend', do: 'add', id: a.id }); await until(() => a.soc.in.length); a.send({ t: 'friend', do: 'add', id: d.id }); await until(() => a.soc.friends.length === 3 && !a.soc.in.length && !d.soc.out.length);
  });
  await t.test('presença: treino, partida, nome novo e saída', async () => {
    b.send({ t: 'at', v: 'train' }); await until(() => at(a, b.id) === 'train'); b.send({ t: 'at', v: 'lobby' }); await until(() => at(a, b.id) === 'lobby');
    const g = await join(b, { mode: 'create' }); await until(() => at(a, b.id) === 'playing'); g.close(); await until(() => at(a, b.id) === 'lobby');
    b.send({ t: 'me', name: 'Bento' }); await until(() => a.soc.friends.find(f => f.id === b.id).name === 'Bento'); a.found = null; a.send({ t: 'find', q: 'beto' }); await until(() => a.found); assert.equal(a.found.list.length, 0, 'nome antigo sai da busca');
    d.close(); await until(() => at(a, d.id) === 'off'); assert.ok(a.soc.friends.find(f => f.id === d.id).seen > Date.now() - 5000); d = await enter('', d.token); await until(() => at(a, d.id) === 'lobby');
  });
  await t.test('equipe: só amigos, convite, recusa, permissão para entrar', async () => {
    a.errors = []; a.send({ t: 'party', do: 'invite', id: e.id }); await until(() => a.errors.length); assert.equal(a.soc.party, null);
    a.send({ t: 'party', do: 'invite', id: b.id }); await until(() => b.soc.invites.length); assert.equal(b.notes.at(-1).k, 'invite'); b.send({ t: 'party', do: 'refuse', p: b.soc.invites[0].p }); await until(() => !b.soc.invites.length && a.soc.party === null); assert.equal(a.notes.at(-1).k, 'refused');
    c.errors = []; c.send({ t: 'party', do: 'join', id: a.id }); await until(() => c.errors.length); a.send({ t: 'me', open: true }); await until(() => c.soc.friends.find(f => f.id === a.id).join); c.send({ t: 'party', do: 'join', id: a.id }); await until(() => c.soc.party?.members.length === 2 && a.soc.party?.members.length === 2); assert.equal(c.soc.party.lead, a.id); assert.equal(a.notes.at(-1).k, 'joined');
    a.send({ t: 'me', open: false }); await team(c, b); assert.equal(a.soc.party.members.length, 3);
  });
  await t.test('só a liderança tira gente e passa o posto', async () => {
    b.errors = []; b.send({ t: 'party', do: 'kick', id: c.id }); b.send({ t: 'party', do: 'lead', id: b.id }); await until(() => b.errors.length === 2); assert.equal(a.soc.party.members.length, 3);
    a.send({ t: 'party', do: 'lead', id: b.id }); await until(() => c.soc.party.lead === b.id); b.send({ t: 'party', do: 'kick', id: c.id }); await until(() => c.soc.party === null && a.soc.party.members.length === 2); assert.equal(c.notes.at(-1).k, 'kicked');
    b.send({ t: 'party', do: 'leave' }); await until(() => a.soc.party === null && b.soc.party === null);
  });
  await t.test('a equipe começa junta, na mesma sala e do mesmo lado', async () => {
    await team(a, b); await team(a, c); b.errors = [];
    const no = await join(b, { mode: 'quick' }); assert.match(no.errors[0], /Ana/); no.close();
    const other = await join(e, { mode: 'quick' }), ga = await join(a, { mode: 'quick' }); await until(() => b.gos.length === 1 && c.gos.length === 1); assert.equal(b.gos[0].code, ga.welcome.code); assert.equal(ga.welcome.code, other.welcome.code, 'partida aberta que já existia'); assert.notEqual(ga.welcome.team, other.welcome.team);
    const x = await enter('Xis'), gx = await join(x, { mode: 'quick' }); const [gb, gc] = await Promise.all([b, c].map(p => join(p, { mode: 'code', code: p.gos[0].code })));
    assert.deepEqual([gb.welcome.team, gc.welcome.team], [ga.welcome.team, ga.welcome.team]); assert.equal(gx.welcome.team, other.welcome.team, 'os lugares guardados não são tomados');
    await until(() => at(a, b.id) === 'playing'); gb.close(); await until(() => at(a, b.id) === 'lobby'); const back = await join(b, { mode: 'quick' }); assert.equal(back.welcome.code, ga.welcome.code, 'volta para a partida da equipe'); assert.equal(back.welcome.team, ga.welcome.team);
    for (const g of [ga, back, gc, gx, other]) g.close(); x.close(); await until(() => at(a, b.id) === 'lobby' && at(a, c.id) === 'lobby'); assert.equal(a.soc.party.members.length, 3, 'a equipe continua depois da partida');
  });
  await t.test('sala fechada também leva a equipe; pronto espera quem está a caminho', async () => {
    b.gos = []; const g = await join(a, { mode: 'create' }); await until(() => b.gos.length); g.send({ t: 'ready' }); await wait(150); assert.ok(g.snap.pt > 5, 'não acelera'); g.close();
  });
  await t.test('recarregar mantém a equipe; sumir por muito tempo não', async () => {
    b.close(); await until(() => a.soc.party.members.find(m => m.id === b.id).at === 'off'); b = await enter('', b.token); assert.equal(b.soc.party.members.length, 3);
    a.close(); await until(() => b.soc.party.members.length === 2, 'ausente sai', 9000); assert.notEqual(b.soc.party.lead, a.id); a = await enter('', a.token); assert.equal(a.soc.party, null);
  });
  await t.test('desfazer amizade vale para os dois', async () => { a.send({ t: 'friend', do: 'remove', id: c.id }); await until(() => !at(a, c.id) && !at(c, a.id)); });
  await t.test('entrada inválida e excesso de pedidos não derrubam nada', async () => {
    for (const m of [{ t: 'friend' }, { t: 'friend', do: 'add', id: { x: 1 } }, { t: 'friend', do: 'add', id: '__proto__' }, { t: 'friend', do: 'add', id: e.id.toLowerCase() }, { t: 'party', do: 'accept', p: 7 }, { t: 'party', do: 'kick' }, { t: 'find', q: ['a'] }, { t: 'at', v: {} }]) e.send(m);
    const f = await enter('Fê'); f.send({ t: 'friend', do: 'add', id: f.id }); await until(() => f.errors.length); for (let i = 0; i < 30; i++) f.send({ t: 'find', q: 'x' }); await until(() => f.errors.some(m => /seguidos/.test(m))); assert.equal(f.ws.readyState, 1); f.close();
    const raw = await open({ t: 'find', q: 'Ana' }); await wait(80); assert.equal(raw.found, undefined, 'sem conta não procura'); raw.close();
  });
  await t.test('amizades sobrevivem ao reinício; conta antiga, sem os campos novos, entra', async () => {
    const old = a.token, ids = a.soc.friends.map(f => f.id).sort(); await s.stop(); const db = JSON.parse(readFileSync(FILE, 'utf8')); for (const k of ['friends', 'asks', 'asked', 'no', 'open']) delete db[e.id][k]; writeFileSync(FILE, JSON.stringify(db));
    s = await server(); a = await enter('', old); assert.deepEqual(a.soc.friends.map(f => f.id).sort(), ids); e = await enter('', e.token); assert.deepEqual(e.soc.friends, []); await befriend(e, a);
  });
});
