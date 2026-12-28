// Regras de cada modo: vitória por pontuação e por tempo, disputa, empate, paradas, troca de papéis e treinamento.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Match } from '../shared/sim/match.js'; import { BTN } from '../shared/config.js'; import { CHARACTERS } from '../shared/characters/index.js'; import { MODES, MODE_IDS, validMode } from '../shared/modes/index.js';
import { MAPS } from '../shared/maps/map01.js'; import { track, along } from '../shared/modes/escort.js'; import { LESSONS } from '../shared/modes/training.js'; import { groundAt } from '../shared/physics.js'; import { navGraph, findPath } from '../shared/sim/bots.js';
import { readFileSync } from 'node:fs';

/** Dois jogadores sem bots; put() segura cada um onde o teste quer. */
const game = mode => {
  const m = new Match({ mode, seed: 3, config: { fillWithBots: false, phase: { select: 0.01, ended: 5 } } }), a = m.addPlayer({ name: 'A', hero: 'character01', team: 0 }), b = m.addPlayer({ name: 'B', hero: 'character02', team: 1 }); m.step(); m.step(); const ev = []; let at = {};
  const g = { m, a, b, ev, o: () => m.obj, put(p, x, y, z) { at[p.id] = typeof x === 'function' ? x : x === null ? undefined : () => ({ x, y, z }); }, run(t) { for (let i = 0; i < t * 60 && m.phase !== 'ended'; i++) { for (const p of [a, b]) if (at[p.id] && !(p.dead > 0)) Object.assign(p.st, at[p.id](), { vx: 0, vy: 0, vz: 0, ground: 1 }); m.step(); ev.push(...m.takeEvents()); } return g; } }; return g;
};
const has = (g, k) => g.ev.some(e => e[0] === k);

test('todo modo tem textos, estado, dados no mapa e retrato serializável', () => {
  for (const [id, M] of Object.entries(MODES)) { assert.equal(M.id, id); for (const k of ['name', 'short', 'desc', 'help']) assert.ok(M[k], `${id}.${k}`); for (const k of ['init', 'step', 'goal', 'snapshot']) assert.equal(typeof M[k], 'function', `${id}.${k}`); assert.ok(MAPS.map01.layouts[id], `${id} no mapa`); const g = game(id), s = g.m.sharedSnapshot().o; assert.deepEqual(JSON.parse(JSON.stringify(s)), s); assert.equal(s.s.length, 2); }
  assert.deepEqual(MODE_IDS, ['altar', 'zones', 'escort', 'elimination']); for (const x of ['training', '__proto__', 'constructor', null, 3, {}]) assert.equal(validMode(x), null);
});
test('áreas e percurso: chão firme, bots chegam, simetria entre as equipes', () => {
  const map = MAPS.map01, N = navGraph(map); for (const id of ['altar', 'zones']) for (const p of map.layouts[id].points) { assert.ok(Math.abs(groundAt(map, p.x, p.z, p.y + 0.3) - p.y) < 0.05); assert.ok(map.layouts[id].points.some(q => Math.abs(q.x + p.x) < 0.01 && Math.abs(q.z + p.z) < 0.01 && q.r === p.r && q.y === p.y), 'espelho'); for (const s of map.spawns) assert.ok(findPath(N, s[0], p)); }
  const T = track(map, 0); assert.equal(track(map, 1).length, T.length); for (let d = 0; d <= T.length; d += 0.5) { const a = along(map, 0, d), b = along(map, 1, d); assert.ok(Math.abs(a.x + b.x) < 1e-6 && Math.abs(a.z + b.z) < 1e-6 && Math.abs(a.y - b.y) < 0.02); assert.ok(a.y >= 0 && a.y < 1); assert.ok(groundAt(map, a.x, a.z, a.y + 0.1) > -1); }
});
test('dominação: áreas independentes, disputa trava, pontua sem ninguém dentro e vence por pontuação', () => {
  const g = game('zones'), [A, B, C] = MAPS.map01.layouts.zones.points; g.put(g.a, B.x, B.y, B.z); g.run(9); assert.equal(g.o().points[1].cap, 0, 'fechada no começo'); g.run(6); assert.equal(g.o().points[1].owner, 0);
  g.put(g.a, A.x, A.y, A.z); g.put(g.b, C.x, C.y, C.z); g.run(4); assert.deepEqual(g.o().points.map(p => p.owner), [0, 0, 1]); assert.ok(g.o().score[0] > g.o().score[1]);
  g.put(g.a, C.x + 1, C.y, C.z); g.run(3); assert.equal(g.o().points[2].contested, 1); assert.equal(g.o().points[2].owner, 1); assert.equal(g.o().points[2].cap, 0);
  g.put(g.a, -45, 2, 0); g.run(250); assert.equal(g.m.phase, 'ended'); assert.equal(g.m.winner, 0); assert.equal(g.o().score[0], 150);
});
test('dominação: embaixo da galeria não conta como dentro da área', () => { const g = game('zones'), A = MAPS.map01.layouts.zones.points[0]; g.put(g.a, A.x, 0, -14.5); g.run(16); assert.equal(g.o().points[0].owner, -1); });
test('dominação: por tempo, com prorrogação no empate', () => {
  let g = game('zones'); g.run(11); g.o().t = 1; g.o().score = [10, 12]; g.run(2); assert.equal(g.m.winner, 1);
  g = game('zones'); g.run(11); g.o().t = 1; g.run(2); assert.equal(g.m.phase, 'play'); assert.ok(has(g, 'overtime')); const B = MAPS.map01.layouts.zones.points[1]; g.put(g.b, B.x, B.y, B.z); g.run(5); assert.equal(g.m.winner, 1);
  g = game('zones'); g.run(11); g.o().t = 0.1; g.run(62); assert.equal(g.m.phase, 'ended'); assert.equal(g.m.winner, -1);
});
test('combate: conta eliminações, vence no limite ou no tempo, empate decide na próxima', () => {
  const field = () => { const g = game('elimination'); g.put(g.a, -3, 0.7, 0); g.put(g.b, 3, 0.7, 0); return g.run(0.1); }; let g = field(); assert.equal(g.m.inSpawn(g.a), false); g.m.damage(g.a, g.b, 9999); assert.deepEqual(g.o().score, [1, 0]); assert.equal(g.b.dead, 5); g.m.kill(g.a, null, 'fall'); assert.deepEqual(g.o().score, [1, 1], 'cair do mapa dá ponto ao outro lado');
  g.o().score = [39, 0]; g.run(6); g.m.damage(g.a, g.b, 9999); assert.equal(g.m.phase, 'ended'); assert.equal(g.m.winner, 0); assert.equal(g.m.sharedSnapshot().w, 0);
  g = field(); g.o().t = 0.2; g.run(1); assert.equal(g.m.phase, 'play'); assert.ok(has(g, 'overtime')); g.m.damage(g.b, g.a, 9999); g.run(0.1); assert.equal(g.m.winner, 1);
  g = field(); g.o().score = [3, 1]; g.o().t = 0.2; g.run(1); assert.equal(g.m.winner, 0);
});
const ride = (g, p, off = 1) => g.put(p, () => ({ x: g.o().pos.x + off, y: g.o().pos.y, z: g.o().pos.z }));
test('escolta: anda com o atacante, para na disputa, volta sozinha até a última parada', () => {
  const g = game('escort'), o = g.o(), T = track(g.m.map, 0); g.put(g.b, 45, 2, 0); g.run(13); assert.equal(o.d, 0, 'ninguém perto'); ride(g, g.a); g.run(4); const d = o.d; assert.ok(d > 3.5 && d < 5);
  ride(g, g.b, -1); g.run(2); assert.ok(o.d - d < 0.1, 'em disputa'); g.put(g.a, -45, 2, 0); g.run(10); assert.ok(o.d < d - 1, 'voltou'); g.put(g.b, 45, 2, 0); o.d = T.stops[0] - 0.1; const t = o.t; ride(g, g.a); g.run(0.5); assert.equal(o.stop, 1); assert.ok(o.t > t + 55, 'tempo extra'); assert.ok(has(g, 'stop'));
  g.put(g.a, -45, 2, 0); ride(g, g.b); g.run(20); assert.ok(Math.abs(o.d - T.stops[0]) < 0.01, 'a parada não se perde');
});
test('escolta: troca de papéis, tempo a bater e vitória de quem foi mais longe', () => {
  const g = game('escort'), o = g.o(); g.put(g.b, 45, 2, 0); ride(g, g.a); g.run(17); g.put(g.a, -45, 2, 0); o.t = 0.1; g.run(0.5); assert.ok(o.pause > 0); assert.ok(o.best[0].d > 4 && !o.best[0].done); g.run(8); assert.equal(o.round, 2); assert.equal(o.attack, 1); assert.equal(o.d, 0); assert.equal(o.pos.x > 0, true); assert.ok(has(g, 'round'));
  ride(g, g.b); g.run(20); assert.equal(g.m.phase, 'ended'); assert.equal(g.m.winner, 1);
});
test('escolta: com as duas equipes completas, vence a mais rápida', () => {
  const g = game('escort'), o = g.o(), L = track(g.m.map, 0).length; g.put(g.b, 45, 2, 0); ride(g, g.a); g.run(13); o.d = L - 0.5; o.used = 50; g.run(2); assert.ok(o.best[0].done); g.run(8); assert.ok(Math.abs(o.t - o.best[0].used) < 1, 'o tempo do adversário vira o limite');
  g.put(g.a, -45, 2, 0); ride(g, g.b); g.run(13); o.d = L - 0.5; g.run(2); assert.equal(g.m.winner, 1); assert.equal(o.score[1], 100);
});
test('escolta: ninguém avança, empate', () => { const g = game('escort'), o = g.o(); g.put(g.a, -45, 2, 0); g.put(g.b, 45, 2, 0); g.run(13); o.t = 0.1; g.run(8); o.lock = 0; o.t = 0.1; g.run(1); assert.equal(g.m.phase, 'ended'); assert.equal(g.m.winner, -1); });
test('depois do fim a rodada recomeça do zero em todos os modos', () => { for (const id of MODE_IDS) { const g = game(id); g.o().score[0] = 9; g.m.finish(0); for (let i = 0; i < 310; i++) g.m.step(); assert.equal(g.m.winner, -1, id); assert.deepEqual(g.o().score, [0, 0], id); } });

const school = hero => { const m = new Match({ mode: 'training', seed: 5 }), p = m.addPlayer({ name: 'Eu', hero, team: 0 }); m.phaseT = 0.01; let s = 0; const run = (t, b = 0, mz = 0, yaw = Math.PI / 2, pitch = 0) => { for (let i = 0; i < t * 60; i++) { m.queue(p.id, [[++s, b, 0, mz, yaw, pitch]]); m.step(); } }; run(0.1); return { m, p, run, dummies: [...m.players.values()].filter(q => q.brain) }; };
test('treinamento: sozinho com os alvos, sem fim, recargas e troca livres', () => {
  const k = school('character01'), { m, p, run } = k; assert.equal(m.phase, 'play'); assert.equal(m.humans(), 1); assert.equal(k.dummies.length, 4); assert.ok(p.st.x > -13 && Math.abs(p.st.z) < 1); run(5); assert.ok(k.dummies.every(d => Math.hypot(d.st.x - d.brain.home.x, d.st.z - d.brain.home.z) < 1), 'parados');
  p.cds[1] = 5; m.obj.opt.cooldowns = false; run(0.05); assert.equal(p.cds[1], 0); m.obj.opt.ultimate = true; run(0.05); assert.equal(p.ult, 100); m.setHero(p.id, 'character08'); assert.equal(p.hero, 'character08', 'troca na hora'); assert.equal(p.hp, CHARACTERS.character08.health);
  m.damage(k.dummies[0], p, 99999); assert.ok(p.hp > 0 && !(p.dead > 0), 'não é eliminado'); m.obj.opt.immortal = false; m.damage(k.dummies[0], p, 99999); assert.ok(p.dead > 0); run(2.2); assert.equal(p.dead, 0);
  m.obj.opt.immortal = true; m.obj.opt.targets = 'attack'; let h = false; for (let i = 0; i < 40 && !h; i++) { run(0.25); h = p.hp < p.def.health; } assert.ok(h, 'alvos revidam'); m.damage(p, k.dummies[1], 99999); assert.ok(k.dummies[1].dead > 0); run(2.2); assert.equal(k.dummies[1].dead, 0); assert.equal(m.phase, 'play');
});
for (const hero of Object.keys(CHARACTERS)) test(`lições completas com ${hero}`, () => {
  const { m, p, run, dummies } = school(hero), id = () => LESSONS[m.obj.lesson]?.id; assert.equal(id(), 'move'); run(3, 0, 1); assert.equal(id(), 'jump'); for (let i = 0; i < 2; i++) { run(0.1, BTN.JUMP); run(1.2); } assert.equal(id(), 'attack');
  const face = () => { const d = dummies.find(q => !(q.dead > 0)) || dummies[0]; Object.assign(p.st, { x: d.st.x - 1.9, y: d.st.y, z: d.st.z, vx: 0, vz: 0 }); return m.aimAt(p, d); }; for (let i = 0; i < 60 && id() === 'attack'; i++) { const a = face(); run(0.2, BTN.PRIMARY, 0, a.yaw, a.pitch); } assert.equal(id(), 'a1');
  for (const [k, b] of [['a1', BTN.A1], ['a2', BTN.A2], ['a3', BTN.A3], ['a4', BTN.A4]]) { assert.equal(id(), k); for (let i = 0; i < 20 && id() === k; i++) { const a = face(); run(0.3, i % 2 ? b : BTN.PRIMARY, 0, a.yaw, a.pitch); run(0.5); } } assert.equal(id(), undefined); assert.equal(m.obj.lesson, LESSONS.length);
});
test('cada modo tem a sua vista no cliente e um ícone', () => { const v = readFileSync(new URL('../client/src/modes/index.js', import.meta.url), 'utf8'), i = readFileSync(new URL('../client/src/icons.js', import.meta.url), 'utf8'); for (const id of Object.keys(MODES)) assert.match(v, new RegExp(`\\b${id}: `)); for (const id of ['any', ...MODE_IDS]) assert.match(i, new RegExp(`\\n  ${id}: '`)); });
