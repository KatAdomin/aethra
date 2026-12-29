// Partida rápida: espera por pessoas e, se demorar para encher, completa com bots.
import test from 'node:test'; import assert from 'node:assert/strict'; import path from 'node:path'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os';
import { read, write } from './wire.mjs'; process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), 'arena-')); const { Lobby } = await import('../server/lobby.js');

/** Servidor sem rede e com o relógio na mão. */
function setup() {
  const L = new Lobby(); clearInterval(L.news);
  const enter = (join = {}) => { const on = {}, ws = { readyState: 1, bufferedAmount: 0, got: [], on: (k, f) => { on[k] = f; }, send(s) { this.got.push(read(s)); }, close() {}, say: m => on.message(write(m)), end: () => on.close(1000), last: k => ws.got.filter(m => m.t === k).at(-1) }; L.connect(ws); ws.say({ t: 'join', mode: 'quick', game: 'zones', name: 'P', ...join }); clearInterval(L.clock); return ws; };
  const run = (r, s) => { for (let i = 0; i < s * 60; i++) { r.last = performance.now() - 1000 / 60 - 0.01; r.acc = 0; r.loop(); } };
  const count = r => { const p = [...r.match.players.values()]; return { bots: p.filter(x => x.bot).length, people: p.filter(x => !x.bot).length, sides: [0, 1].map(t => p.filter(x => x.team === t).length) }; };
  return { L, enter, run, count, end: () => L.close() };
}
test('duas pessoas: procura mais gente, depois os bots completam aos poucos e a partida começa cheia', t => {
  const x = setup(); t.after(x.end); const a = x.enter(), b = x.enter(), r = a.room; assert.equal(b.room, r); assert.notEqual(a.last('welcome').team, b.last('welcome').team);
  x.run(r, 5.1); assert.equal(x.count(r).bots, 0); assert.deepEqual(a.last('s').q, [2, 3]); x.run(r, 4.2); const n = x.count(r).bots; assert.ok(n >= 1 && n < 6, String(n)); x.run(r, 3); assert.deepEqual(x.count(r), { bots: 6, people: 2, sides: [4, 4] }); assert.equal(r.match.phase, 'select'); x.run(r, 10); assert.equal(r.match.phase, 'play'); assert.equal(a.last('s').q, undefined); assert.deepEqual(x.count(r).sides, [4, 4]);
});
test('quem chega depois recomeça a espera e fica com o lugar de um bot, na escolha ou com a luta em andamento', t => {
  const x = setup(); t.after(x.end); const a = x.enter(), r = a.room; x.run(r, 7); const b = x.enter(); x.run(r, 4); assert.equal(x.count(r).bots, 0, 'chegou gente: espera mais'); x.run(r, 9); assert.deepEqual(x.count(r), { bots: 6, people: 2, sides: [4, 4] });
  const c = x.enter(); assert.equal(c.room, r); assert.deepEqual(x.count(r), { bots: 5, people: 3, sides: [4, 4] }); x.run(r, 30); assert.equal(r.match.phase, 'play'); const d = x.enter(); assert.equal(d.room, r); assert.deepEqual(x.count(r), { bots: 4, people: 4, sides: [4, 4] }); b.end(); assert.deepEqual(x.count(r), { bots: 5, people: 3, sides: [4, 4] });
});
test('todos confirmaram: começa logo depois da espera; falta um confirmar, vale a contagem', t => {
  const x = setup(); t.after(x.end); const a = x.enter(), b = x.enter(), r = a.room; a.say({ t: 'ready' }); x.run(r, 9); assert.ok(r.match.phaseT > 5); b.say({ t: 'ready' }); x.run(r, 1); assert.ok(r.match.phaseT <= 3); x.run(r, 3); assert.equal(r.match.phase, 'play'); assert.deepEqual(x.count(r).sides, [4, 4]);
  const y = x.enter({ game: 'escort' }); y.say({ t: 'ready' }); x.run(y.room, 5); assert.equal(y.room.match.phase, 'select', 'sozinho também espera um pouco por gente'); x.run(y.room, 7); assert.equal(y.room.match.phase, 'play');
});
test('sala cheia de pessoas não ganha bot nenhum e não precisa esperar', t => {
  const x = setup(); t.after(x.end); const all = Array.from({ length: 8 }, () => x.enter()), r = all[0].room; assert.ok(all.every(w => w.room === r)); for (const w of all) w.say({ t: 'ready' }); x.run(r, 4); assert.equal(r.match.phase, 'play'); assert.deepEqual(x.count(r), { bots: 0, people: 8, sides: [4, 4] }); assert.notEqual(x.enter().room, r);
});
test('lugar guardado para a equipe não é ocupado por bot, e a partida não começa sem ela', t => {
  const x = setup(); t.after(x.end); const a = x.enter(), r = a.room; r.hold('amigo', 0); r.hold('amiga', 0); a.say({ t: 'ready' }); x.run(r, 13); assert.deepEqual(x.count(r).sides, [2, 4]); assert.equal(r.match.phase, 'select'); assert.equal(a.last('s').q[0], 3);
});
test('sala com código não junta bots antes da hora: espera os amigos', t => {
  const x = setup(); t.after(x.end); const a = x.enter({ mode: 'create' }), r = a.room; x.enter({ mode: 'code', code: r.code }); x.run(r, 14); assert.equal(x.count(r).bots, 0); assert.equal(a.last('s').q, undefined); x.run(r, 8); assert.equal(r.match.phase, 'play'); assert.deepEqual(x.count(r).sides, [4, 4]);
});
test('rodada seguinte: os bots já estão lá e a confirmação vale na hora', t => {
  const x = setup(); t.after(x.end); const a = x.enter(), r = a.room; a.say({ t: 'ready' }); x.run(r, 12); r.match.finish(0); x.run(r, r.match.cfg.phase.ended + 1); assert.equal(r.match.phase, 'select'); assert.ok(r.match.phaseT > 10, 'a confirmação da rodada anterior não vale'); a.say({ t: 'ready' }); x.run(r, 3.5); assert.equal(r.match.phase, 'play');
});
