// Ranking global: todas as contas em ordem de honra, com posição, folhas e quem está logo acima.
import { read, write } from './wire.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { Accounts } from '../server/accounts.js'; import { Lobby } from '../server/lobby.js'; import { settle } from '../shared/honor.js'; import { merge } from '../client/src/lobby/sections/ranking.js';
const store = () => { const s = new Map(); s.touch = s.flush = () => {}; s.durable = true; return s; }, set = (a, now, top = now) => Object.assign(a.honor, { now, top }), make = L => { const A = new Accounts(store()); return [A, ...L.map(([name, now, top], i) => { const { account } = A.create({ name }); account.created = 1000 + i; set(account, now, top); return account; })]; };
test('da maior honra para a menor; empate divide a posição e a seguinte pula', () => {
  const [A, , b, c] = make([['Ana', 40], ['Bia', 300], ['Caio', 120, 120], ['Duda', 120, 500], ['Eva', 0]]), r = A.ranking(c); assert.deepEqual(r.list.map(p => [p.name, p.honor, p.place]), [['Bia', 300, 1], ['Duda', 120, 2], ['Caio', 120, 2], ['Ana', 40, 4], ['Eva', 0, 5]]); assert.equal(r.total, 5);
  assert.deepEqual(r.me, { place: 2, honor: 120, next: { name: 'Bia', d: 181 } }); assert.deepEqual(A.ranking(b).me, { place: 1, honor: 300 });
});
test('acompanha vitórias e derrotas', () => {
  const [A, a, b] = make([['Ana', 100], ['Bia', 95]]); a.honor.by = { character01: { now: 100, top: 100, got: [] } }; b.honor.by = { character01: { now: 95, top: 95, got: [] } }; assert.equal(A.ranking(b).me.place, 2); settle(b.honor, { r: 'w', t: 200, k: 1, a: 0, dmg: 9, heal: 0, obj: 0, h: 'character01' }); A.board = null; assert.equal(A.ranking(b).me.place, 1); assert.equal(A.ranking(a).me.next.name, 'Bia');
});
test('só vai o que é público, mesmo de quem fechou o perfil', () => { const [A, a, b] = make([['Ana', 10], ['Bia', 5]]); a.show = 'none'; a.friends = ['x']; const p = A.ranking(b).list[0]; assert.deepEqual(Object.keys(p).sort(), ['b', 'hero', 'honor', 'id', 'l', 'name', 'place', 'rank']); assert.ok(!JSON.stringify(A.ranking(b)).includes(a.key)); });
test('em folhas de 50, sem repetir ninguém, e a posição vale fora da folha', () => {
  const [A, ...L] = make(Array.from({ length: 119 }, (_, i) => ['P' + i, 1000 - i])), me = L[118]; let rows = []; for (const from of [0, 50, 100]) { const r = A.ranking(me, from); assert.equal(r.list.length, from === 100 ? 19 : 50); assert.equal(r.me.place, 119); rows = merge(rows, r); } assert.equal(new Set(rows.map(p => p.id)).size, 119); assert.equal(rows.at(-1).id, me.id);
  assert.equal(merge(rows, { from: 119, list: [rows[3]] }).length, 119); assert.equal(merge(rows, A.ranking(me, 0)).length, 50); for (const bad of [-1, 1.5, '7', null, {}, 1e99]) assert.equal(A.ranking(me, bad).from, 0); assert.equal(A.ranking(me, 5000).list.length, 0); assert.equal(A.ranking(null).me, undefined);
});
test('muitas contas não pesam: a ordem vale por alguns segundos', () => { const [A, a, b] = make([['Ana', 9], ['Bia', 8]]), one = A.standings(1000); assert.equal(A.standings(3000), one); set(b, 50); const two = A.standings(4100); assert.notEqual(two, one); assert.equal(two.of.get(b.id).place, 1); assert.equal(two.of.get(a.id).place, 2); });
test('servidor: responde a quem está no lobby', () => {
  const [A, a] = make([['Ana', 10], ['Bia', 90]]), L = new Lobby(A), on = {}, ws = { readyState: 1, got: [], on: (k, f) => { on[k] = f; }, send(s) { this.got.push(read(s)); }, close() {} }; clearInterval(L.news); L.connect(ws); on.message(write({ t: 'ranking' })); assert.equal(ws.got.length, 0, 'sem conta, nada'); L.bind(ws, a); L.links.add(ws); on.message(write({ t: 'ranking', from: 0 })); const m = ws.got.at(-1); assert.equal(m.t, 'ranking'); assert.deepEqual(m.list.map(p => p.name), ['Bia', 'Ana']); assert.equal(m.me.place, 2); L.close();
});
test('conta nova e fim de partida entram na hora, sem esperar a lista guardada vencer', () => {
  const [A, a, b] = make([['Ana', 9], ['Bia', 0]]); assert.equal(A.ranking(b).me.place, 2); const { account: c } = A.create({ name: 'Caio' }); assert.equal(A.ranking(c).me?.place, 2); assert.equal(A.ranking(c).total, 3);
  A.finished(b, { r: 'w', t: 300, k: 9, x: 1, a: 2, use: { character01: 300 }, dmg: 900, heal: 0, obj: 20, h: 'character01', m: 'control', p: 'map01', mvp: true }, true); assert.ok(b.honor.now > 9, String(b.honor.now)); assert.equal(A.ranking(b).me.place, 1);
});
