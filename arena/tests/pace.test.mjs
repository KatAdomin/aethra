// Ritmo da luta: pente e recarga de quem atira, golpes lentos e pesados de quem bate de perto.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Match } from '../shared/sim/match.js'; import { BTN, FLAG, IDLE_RELOAD } from '../shared/config.js'; import { CHARACTERS } from '../shared/characters/index.js'; import { MAGS, PACE } from '../shared/characters/pace.js';
import { loadAll } from '../shared/maps/index.js'; import { packMe, packShared, pack, unpack } from '../shared/codec.js';
await loadAll();
const start = hero => { const m = new Match({ seed: 7, config: { fillWithBots: false, phase: { select: 0.01, ended: 50 } } }), p = m.addPlayer({ name: 'A', hero, team: 0 }), q = m.addPlayer({ name: 'B', hero: 'character02', team: 1 }); m.step(); m.step(); Object.assign(p.st, { x: -4, y: 0.7, z: 0, yaw: Math.PI / 2 }); Object.assign(q.st, { x: 30, y: 0.7, z: 0 }); let s = 0; m.takeEvents();
  return { m, p, q, run(t, b = 0) { const ev = []; for (let i = 0; i < Math.round(t * 60); i++) { m.queue(p.id, [[++s, b, 0, 0, Math.PI / 2, 0]]); m.step(); ev.push(...m.takeEvents().filter(e => e[1] === p.id)); } return ev; } }; };
const ranged = Object.values(CHARACTERS).filter(c => c.primary.behavior !== 'melee'), melee = Object.values(CHARACTERS).filter(c => c.primary.behavior === 'melee');

test('todo ataque básico de longe tem pente e recarga; os de perto não têm', () => {
  assert.deepEqual(ranged.map(c => c.id).sort(), Object.keys(MAGS).sort()); for (const c of ranged) assert.ok(c.primary.clip >= 4 && c.primary.reload >= 1 && c.primary.reload <= 2, c.id); for (const c of melee) assert.equal(c.primary.clip, undefined, c.id);
});
test('golpe de perto demora quase meio segundo ou mais e pesa mais que um tiro comum', () => {
  for (const c of melee) { assert.ok(c.primary.interval >= 0.45, `${c.id} ${c.primary.interval}`); assert.ok(Math.min(...c.primary.combo) >= 40, c.id); assert.ok(c.primary.hitDelay < c.primary.interval, c.id); }
});
test('vida bem maior: ninguém começa com menos de 750', () => { for (const c of Object.values(CHARACTERS)) assert.ok(c.health >= 750 && c.health % 5 === 0, `${c.id} ${c.health}`); for (const v of Object.values(PACE.harm)) assert.ok(v >= 1 && v < 1.25); assert.ok(PACE.harm.duelist > PACE.harm.vanguard, 'quem derruba é o duelista'); assert.ok(PACE.care.strategist > PACE.care.vanguard, 'quem cura é o estrategista'); });

for (const { id, primary } of ranged) test(`${id}: esvazia o pente, recarrega sozinho e volta a atirar`, () => {
  const k = start(id); assert.equal(k.p.ammo, primary.clip); const a = k.run(primary.clip * primary.interval + 0.5, BTN.PRIMARY), shots = a.filter(e => e[0] === 'cast' && e[2] === 0).length;
  assert.equal(shots, primary.clip); assert.equal(a.filter(e => e[0] === 'reload').length, 1); assert.ok(k.p.reload > 0); assert.ok(k.m.sharedSnapshot().p.find(q => q[0] === k.p.id).some(v => Number.isInteger(v) && v & FLAG.RELOAD));
  const b = k.run(primary.reload, BTN.PRIMARY); assert.ok(b.some(e => e[0] === 'cast' && e[2] === 0)); assert.ok(k.p.ammo < primary.clip && k.p.ammo > 0);
});
test('R recarrega antes da hora, e com o pente cheio não faz nada', () => {
  const k = start('character01'), P = k.p.def.primary; assert.ok(!k.run(0.1, BTN.RELOAD).some(e => e[0] === 'reload')); k.run(P.interval * 2, BTN.PRIMARY); assert.ok(k.p.ammo < P.clip); assert.equal(k.run(0.1, BTN.RELOAD).filter(e => e[0] === 'reload').length, 1);
  assert.ok(!k.run(P.reload - 0.3, BTN.PRIMARY).some(e => e[0] === 'cast'), 'não atira recarregando'); k.run(0.3); assert.equal(k.p.ammo, P.clip);
});
test('habilidade sai no meio da recarga', () => { const k = start('character01'); k.run(0.3, BTN.PRIMARY); k.run(0.05, BTN.RELOAD); assert.ok(k.run(0.2, BTN.A2).some(e => e[0] === 'cast' && e[2] === 2)); assert.ok(k.p.reload > 0); });
test('parado, o pente se completa sozinho; a suprema também o enche', () => {
  const k = start('character01'), P = k.p.def.primary; k.run(0.3, BTN.PRIMARY); assert.ok(k.p.ammo < P.clip); k.run(IDLE_RELOAD + P.interval + P.reload + 0.2); assert.equal(k.p.ammo, P.clip);
  k.run(0.3, BTN.PRIMARY); k.p.ult = 100; k.run(1.4, BTN.A4); assert.equal(k.p.ammo, P.clip);
});
test('quem bate de perto nunca recarrega', () => { const k = start('character02'); assert.ok(!k.run(4, BTN.PRIMARY | BTN.RELOAD).some(e => e[0] === 'reload')); assert.equal(k.p.reload, 0); });
test('pente e recarga chegam inteiros pela rede', () => {
  const k = start('character16'); k.run(0.6, BTN.PRIMARY); k.run(0.1, BTN.RELOAD); const me = k.m.privateSnapshot(k.p.id), s = pack(packShared(k.m.sharedSnapshot()), packMe(me)), got = unpack(s.buffer.slice(s.byteOffset, s.byteOffset + s.byteLength)).me; assert.equal(got.am, k.p.ammo); assert.ok(me.rl > 0 && Math.abs(got.rl - me.rl) < 0.011);
});
