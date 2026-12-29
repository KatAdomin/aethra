// Rede: formato das fotos, ritmo de envio, atraso adaptável, golpes contra o que se vê na tela, opções e tela de carregamento.
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import path from 'node:path'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { setTimeout as wait } from 'node:timers/promises';
import { Match } from '../shared/sim/match.js'; import { MODES, MODE_IDS } from '../shared/modes/index.js'; import { FOR, loadMap } from '../shared/maps/index.js'; import { BTN, FLAG } from '../shared/config.js'; import { pack, packMe, packShared, unpack } from '../shared/codec.js'; import { Pace } from '../server/pace.js'; import { modules, page } from '../server/page.js';
import { SnapClock, SMOOTH } from '../client/src/net/clock.js'; import { DATA, SMOOTH_NAMES, fixNet, quality } from '../client/src/net/options.js'; import { fixGraphics, AutoScale, CAPS } from '../client/src/graphics/levels.js';

const near = (a, b, e, w) => assert.ok(Math.abs(a - b) <= e, `${w}: ${a} ≠ ${b}`);
test('foto em bytes: volta igual à da simulação, em todos os modos, e bem menor que em JSON', async () => {
  for (const mode of MODE_IDS) {
    await loadMap(FOR[mode][0]); const m = new Match({ mode, map: FOR[mode][0], seed: 5, config: { phase: { select: 0.2 } } }), a = m.addPlayer({ name: 'Ana', hero: 'character09', team: 0 }); m.addPlayer({ name: 'Zé', hero: 'character11', team: 1 }); let small = 0, big = 0, n = 0;
    for (let i = 0; i < 60 * 40; i++) {
      m.step(); if (i % 3) continue; const s = { ...m.sharedSnapshot(), ev: m.takeEvents() }, me = m.privateSnapshot(a.id); if (m.rosterDirty) { s.r = m.roster(); m.rosterDirty = false; }
      const bytes = pack(packShared(s), packMe(me), null), o = unpack(bytes.buffer); if (!s.r) { small += bytes.length; big += JSON.stringify({ t: 's', ...s, me }).length; n++; }
      assert.deepEqual({ ph: o.ph, o: o.o, e: o.e, ev: o.ev, h: o.h, k: o.k, r: o.r || null }, JSON.parse(JSON.stringify({ ph: s.ph, o: s.o, e: s.e, ev: s.ev, h: s.h, k: s.k, r: s.r || null })), mode); assert.equal(o.p.length, s.p.length);
      s.p.forEach((q, j) => { for (let x = 0; x < 9; x++) near(o.p[j][x], q[x], x > 6 ? 0.0006 : 0.006, `${mode} jogador ${x}`); assert.deepEqual(o.p[j].slice(9), q.slice(9).map(Math.round)); });
      assert.equal(o.me.q, me.q); assert.equal(o.me.nh, me.nh); assert.equal(o.me.prize || null, me.prize || null); assert.deepEqual(Object.keys(o.me.st), Object.keys(me.st)); for (const k in me.st) near(o.me.st[k], +me.st[k], 0.001, `st.${k}`); me.cd.forEach((c, j) => near(o.me.cd[j], c, 0.006, 'cd')); near(o.me.dead, me.dead, 0.006, 'dead');
    }
    assert.ok(small < big * 0.72, `${mode}: ${small / n | 0} contra ${big / n | 0} bytes`);
  }
});
test('partes só de uma pessoa: lista de jogadores e o que ficou para trás vêm antes do que é novo', () => {
  const s = { t: 's', k: 9, ph: 'play', p: [], e: [], ev: [['b']] }, o = unpack(pack(packShared(s), packMe(null), { ev: [['a']], r: [{ id: 1 }] }).buffer); assert.deepEqual(o.ev, [['a'], ['b']]); assert.deepEqual(o.r, [{ id: 1 }]); assert.equal(o.me, undefined);
});
test('ritmo de envio: conexão boa recebe tudo; a que atrasa recebe menos e volta ao normal; nada do que aconteceu se perde', () => {
  const run = (P, from, ticks, lag, buffered = 0) => { let sent = 0; for (let k = from; k < from + ticks; k += 3) { P.seen(k - lag, k); if (P.due(k, buffered)) sent++; } return sent; };
  const P = new Pace(); assert.equal(run(P, 100, 300, 12), 100, 'atraso constante, mesmo alto, é só distância'); const bad = run(P, 400, 300, 60); assert.ok(bad < 40, String(bad)); assert.ok(run(P, 700, 300, 12) > 80); assert.equal(run(P, 1000, 300, 12), 100);
  assert.ok(run(new Pace(), 100, 300, 0, 20000) < 15); assert.equal(run(new Pace(), 100, 300, 0, 1e6), 0); const half = new Pace(); half.every = 2; assert.equal(run(half, 100, 300, 5), 50);
  P.keep([['x']]); P.keep([['y']]); assert.deepEqual(P.take(), [['x'], ['y']]); assert.deepEqual(P.take(), []);
});

/** Chegada das fotos com atraso variável. Devolve o relógio e quantas vezes faltou foto para mostrar. */
function play(mode, jitter, seconds = 30) {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, C = new SnapClock(mode), arrive = []; for (let k = 0; k < seconds * 20; k++) arrive.push({ st: k / 20, at: Math.max(k / 20 + 0.06 + rnd() * jitter, arrive[k - 1]?.at || 0) });
  let i = 0, newest = 0, dry = 0, n = 0, was = -1, back = 0; for (let t = 0.2; t < seconds; t += 1 / 60) { while (arrive[i]?.at <= t) { C.push(arrive[i].at, arrive[i].st); newest = arrive[i++].st; } if (C.clock === null) continue; const v = C.at(t, 1 / 60); if (t > 8) { n++; if (v > newest) dry++; if (v < was) back++; } was = v; } return { C, dry: dry / n, back };
}
test('atraso adaptável: curto em conexão firme, maior na que oscila, sem voltar no tempo nem faltar foto', () => {
  const good = play(0, 0.004), bad = play(0, 0.12); assert.ok(good.C.delay < 0.08, String(good.C.delay)); assert.ok(bad.C.delay > 0.13 && bad.C.delay < 0.24, String(bad.C.delay)); for (const x of [good, bad]) { assert.ok(x.dry < 0.06, String(x.dry)); assert.equal(x.back, 0); }
  assert.ok(play(1, 0.12).C.delay < bad.C.delay); assert.ok(play(2, 0.12).C.delay > bad.C.delay); assert.equal(SMOOTH.length, SMOOTH_NAMES.length);
});
test('atraso adaptável: pausa na partida local acerta na hora; na rede um tropeço não mexe no relógio', () => {
  const C = new SnapClock(0, true); for (let k = 0; k < 40; k++) C.push(k / 20, k / 20); C.push(12, 2); assert.ok(Math.abs(12 - C.at(12, 0.016) - 10) < 0.2); const N = new SnapClock(); for (let k = 0; k < 40; k++) N.push(k / 20, k / 20); N.push(3.2, 2); assert.ok(N.clock < 0.01);
});

const duel = async (hero, dist) => { await loadMap('map01'); const m = new Match({ mode: 'elimination', map: 'map01', seed: 2, config: { fillWithBots: false, phase: { select: 0.02 } } }), a = m.addPlayer({ name: 'A', hero, team: 0 }), b = m.addPlayer({ name: 'B', hero: 'character08', team: 1 }); for (let i = 0; i < 5; i++) m.step(); const at = (p, x, z, yaw) => { Object.assign(p.st, { x, y: 0.7, z, yaw, vx: 0, vz: 0 }); }; at(a, 0, 0, 0); at(b, 0, dist, 3.14); b.brain = a.brain = null; m.step(); return { m, a, b, at }; };
test('golpe vale contra o que se via na tela, só até 250 ms atrás, e nunca depois de um teleporte', async () => {
  const strike = async (view, jump = 0, from = 0) => {
    const { m, a, b, at } = await duel('character02', 2); for (let i = 0; i < 20; i++) { at(b, 0, 2, 3.14); b.protect = 0; m.step(); } const saw = m.tick; const away = jump || 3.9, hp = b.hp; let q = 1;
    for (let i = 0; i < 50; i++) { at(b, i < 1 ? 1.6 : away, 2, 3.14); m.queue(a.id, [[q++, i >= from && i < from + 3 ? BTN.PRIMARY : 0, 0, 0, 0, 0]], view === null ? 0 : view === 'live' ? Math.max(saw, m.tick - 12) : saw - view); m.step(); } return hp - b.hp;
  };
  assert.equal(await strike(null), 0, 'sem compensação erra'); assert.ok(await strike('live') > 0, 'com ela acerta'); assert.equal(await strike(200, 0, 20), 0, 'pedir um passado distante não adianta'); assert.equal(await strike('live', 14), 0, 'quem se teleportou não é acertado onde estava');
});
test('quem entra na escolha de personagem ganha tempo para carregar, sem segurar a sala para sempre', () => {
  const m = new Match({ mode: 'altar', map: 'map01' }); m.phaseT = 3; m.greet(); assert.equal(m.phaseT, 16); m.phaseT = 3; m.greet(); assert.equal(m.phaseT, 10); m.phaseT = 3; m.greet(); assert.equal(m.phaseT, 3); m.phase = 'play'; m.waited = 0; m.phaseT = 0; m.greet(); assert.equal(m.phaseT, 0);
});
test('opções de conexão: padrão, economia do aparelho e dados com defeito', () => {
  assert.deepEqual(fixNet(undefined, null), { data: 1, smooth: 0, show: false }); assert.equal(fixNet(undefined, { saveData: true }).data, 0); assert.equal(fixNet(undefined, { effectiveType: '2g' }).data, 0); assert.equal(fixNet({ data: 2 }, { saveData: true }).data, 2); for (const bad of [null, 7, 'x', { data: 9, smooth: -1, show: 'a' }, { data: 1.5 }]) { const n = fixNet(bad, null); assert.ok(DATA[n.data] && SMOOTH_NAMES[n.smooth]); }
  assert.deepEqual([quality(40, 5, 0.05), quality(180, 5, 0.05), quality(40, 200, 0.05), quality(40, 5, 2)], [0, 1, 2, 2]);
});
test('limite de quadros: só valores da lista, e a resolução automática não estranha o limite', () => {
  assert.equal(fixGraphics({ cap: 30 }).cap, 30); assert.equal(fixGraphics({ cap: 7 }).cap, 0); assert.ok(CAPS.includes(0)); const a = new AutoScale(); for (let i = 0; i < 30 * 60; i++) assert.equal(a.tick(1 / 30, 30), false); for (let i = 0; i < 18 * 12; i++) a.tick(a.k / 18, 30); assert.ok(a.k < 1);
});
test('barra de carregamento: dura o tempo pedido, espera o trabalho, tem limite e para quando a pessoa cancela', async () => {
  globalThis.document ??= { createElement: () => ({}) }; const { hold, HOLD } = await import('../client/src/loading.js'); assert.equal(HOLD, 3000); const time = async (work, opt) => { const t = performance.now(); await hold(null, work, opt); return performance.now() - t; };
  assert.ok(await time(() => {}, { ms: 200 }) >= 200); assert.ok(await time(() => wait(400), { ms: 100 }) >= 390); assert.ok(await time(() => new Promise(() => {}), { ms: 50, limit: 300 }) < 600); assert.ok(await time(() => Promise.reject(new Error('x')), { ms: 100 }) < 400); let out = false; setTimeout(() => { out = true; }, 100); assert.ok(await time(() => {}, { ms: 3000, gone: () => out }) < 400);
});
test('página: todos os módulos vão na lista, cada um existe, e o servidor entrega comprimido e com validade certa', async t => {
  const root = path.resolve(import.meta.dirname, '..'), list = modules(root, 'client/src/main.js'); assert.ok(list.length > 80); for (const u of ['/client/src/game.js', '/shared/sim/match.js', '/client/lib/three.module.min.js', '/shared/codec.js']) assert.ok(list.includes(u), u); assert.ok(!list.some(u => /src\/maps\/map0/.test(u))); assert.match(page('<head></head>', ['/a.js'], 'x1'), /modulepreload" href="\/v-x1\/a.js"/);
  const PORT = 21000 + Math.floor(Math.random() * 2000), url = `http://localhost:${PORT}`, srv = spawn(process.execPath, [path.join(root, 'server/index.js')], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(path.join(tmpdir(), 'arena-')) }, stdio: ['ignore', 'pipe', 'inherit'] }); t.after(() => srv.kill()); await new Promise(r => srv.stdout.once('data', r));
  const get = (p, h) => fetch(url + p, { headers: h }), html = await get('/client/', { 'accept-encoding': 'br' }); assert.equal(html.headers.get('content-encoding'), 'br'); assert.equal(html.headers.get('cache-control'), 'no-store'); const doc = await html.text(), v = /src="(\/v-[0-9a-f]{12})\/client\/src\/main\.js"/.exec(doc)[1]; assert.ok(doc.includes(`modulepreload" href="${v}/client/src/game.js"`) && doc.includes(`href="${v}/client/lobby.css"`)); assert.equal(`ARENA_BUILD="${v.slice(3)}"`, /ARENA_BUILD="\w+"/.exec(doc)[0]); assert.equal((await get('/client/', { 'accept-encoding': 'gzip' })).headers.get('content-encoding'), 'gzip');
  const js = await get('/client/src/main.js'); assert.equal(js.headers.get('cache-control'), 'no-cache'); await js.text(); assert.match((await get('/client/assets/logo/logo.webp')).headers.get('cache-control'), /max-age=3600/); assert.equal((await get('/client/src/main.js', { 'if-none-match': js.headers.get('etag') })).status, 304);
  // endereço com versão: guardado para sempre só quando a versão é a do servidor; modelos vão para o endereço do próprio conteúdo
  const right = await get(v + '/client/src/main.js'), old = await get('/v-000000000000/client/src/main.js'); assert.match(right.headers.get('cache-control'), /immutable/); assert.equal(old.headers.get('cache-control'), 'no-store'); assert.equal(await right.text(), await old.text());
  const model = await fetch(url + v + '/client/assets/logo/logo.webp', { redirect: 'manual' }), to = model.headers.get('location'); assert.equal(model.status, 302); assert.match(to, /^\/a-[0-9a-f]{12}\/client\/assets\/logo\/logo\.webp$/); assert.match((await get(to)).headers.get('cache-control'), /immutable/); assert.equal((await get(to.replace(/a-\w+/, 'a-000000000000'))).headers.get('cache-control'), 'no-store');
  assert.equal((await get(v + '/server/index.js')).status, 404); assert.equal((await get(v + '/shared/../server/index.js')).status, 404);
});
