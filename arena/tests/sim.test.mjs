import test from 'node:test'; import assert from 'node:assert/strict';
import { Match } from '../shared/sim/match.js'; import { CONFIG, BTN } from '../shared/config.js'; import { CHARACTERS, CHARACTER_IDS } from '../shared/characters/index.js';
import { navGraph, findPath } from '../shared/sim/bots.js'; import { map01 } from '../shared/maps/map01.js'; import { stepMove, newMoveState } from '../shared/physics.js';
import { BEHAVIORS } from '../shared/sim/behaviors.js';

const duel = (a, b, d = 6) => {                                       // dois jogadores frente a frente no altar
  const m = new Match({ seed: 7, config: { fillWithBots: false, phase: { select: 0.01, ended: 50 } } });
  const p = m.addPlayer({ name: 'A', hero: a, team: 0 }), q = m.addPlayer({ name: 'B', hero: b, team: 1 }); m.step(); m.step();
  Object.assign(p.st, { x: -d / 2, y: 0.7, z: 0, yaw: Math.PI / 2 }); Object.assign(q.st, { x: d / 2, y: 0.7, z: 0, yaw: -Math.PI / 2 }); let s = 0;
  const aim = () => { const c = p.st, rx = -Math.cos(c.yaw) * .85, rz = Math.sin(c.yaw) * .85; return [Math.atan2(q.st.x - c.x - rx, q.st.z - c.z - rz), Math.atan2(q.st.y + 1 - c.y - 1.72, Math.hypot(q.st.x - c.x, q.st.z - c.z))]; };
  return { m, p, q, run(t, b = 0) { for (let i = 0; i < t * 60; i++) { const [y, k] = aim(); m.queue(p.id, [[++s, b, 0, 0, y, k]]); m.step(); } } };
};

test('definições: 8 personagens, 4 habilidades cada, comportamentos existentes', () => {
  assert.equal(CHARACTER_IDS.length, 8);
  for (const c of Object.values(CHARACTERS)) {
    assert.equal(c.abilities.length, 4); assert.equal(c.abilities.filter(a => a.ultimate).length, 1); assert.ok(BEHAVIORS[c.primary.behavior]);
    for (const a of c.abilities.slice(1)) assert.ok(BEHAVIORS[a.behavior], a.behavior);
    for (const a of [c.primary, ...c.abilities]) assert.ok(a.id && a.name && a.desc && a.icon);
  }
});
for (const id of CHARACTER_IDS) test(`${id}: ataque básico e habilidades causam dano`, () => {
  const melee = CHARACTERS[id].primary.behavior === 'melee', d = melee ? 2.4 : 6;
  let k = duel(id, 'character02', d); k.run(1.5, BTN.PRIMARY); assert.ok(k.q.hp < CHARACTERS.character02.health, 'básico');
  const B = [BTN.A2, BTN.A3, BTN.A4];
  CHARACTERS[id].abilities.slice(1).forEach((ab, i) => {
    k = duel(id, 'character02', d); k.p.ult = 100; if (ab.behavior === 'detonate' || ab.behavior === 'resonance') k.run(1, BTN.PRIMARY);
    const h = k.q.hp; k.p.ult = 100; k.run(0.2, B[i]); k.run(2.6); if (['empower', 'colossus'].includes(ab.behavior)) assert.ok(k.p.empower); else if (ab.behavior === 'ward') assert.ok(k.p.shield > 0); else if (ab.behavior === 'rally') assert.ok(k.p.boost); else assert.ok(k.q.hp < h || k.q.dead > 0, ab.id);
    assert.ok(ab.ultimate ? k.p.ult < 60 : k.p.cds[i + 1] > 0, 'recarga ' + ab.id);
  });
});
test('mobilidade desloca e entra em recarga', () => { for (const id of CHARACTER_IDS) { const k = duel(id, 'character02', 14), x = k.p.st.x, z = k.p.st.z; k.run(0.05, BTN.A1); k.run(0.6); if (!['character03', 'character07'].includes(id)) assert.ok(Math.hypot(k.p.st.x - x, k.p.st.z - z) > 3, id); assert.ok(k.p.cds[0] > 0 || k.p.st.rT > 0, id); } });
test('invulnerável durante o mergulho nas sombras', () => { const k = duel('character03', 'character02'); k.run(0.05, BTN.A1); const h = k.p.hp; k.m.damage(k.q, k.p, 100); assert.equal(k.p.hp, h); });
test('eliminação conta, renasce e o objetivo leva à vitória', () => {
  const k = duel('character01', 'character02', 6); k.m.damage(k.p, k.q, 9999); assert.ok(k.q.dead > 0); assert.equal(k.p.stats.kills, 1);
  k.run(CONFIG.respawnTime + 0.2); assert.equal(k.q.dead, 0); assert.ok(k.q.st.x > 40);
  k.run(CONFIG.objective.unlock + CONFIG.objective.captureTime + 1); assert.equal(k.m.obj.owner, 0);
  k.run(100 / CONFIG.objective.scorePerSecond + 1); assert.equal(k.m.winner, 0); assert.equal(k.m.phase, 'ended');
});
test('character05: retorno volta ao ponto de partida e só então recarrega', () => {
  const k = duel('character05', 'character02', 14), x = k.p.st.x; k.run(0.05, BTN.A1); k.run(1); assert.ok(Math.abs(k.p.st.x - x) > 6); assert.equal(k.p.cds[0], 0, 'pronto para voltar');
  k.run(0.05, BTN.A1); assert.ok(Math.abs(k.p.st.x - x) < 0.6, 'voltou'); assert.ok(k.p.cds[0] > 9);
  k.run(11); k.run(0.05, BTN.A1); k.run(3.7); assert.ok(k.p.cds[0] > 9, 'janela perdida também recarrega');
  k.run(11); k.run(1.5, BTN.A1); assert.ok(k.p.st.rT > 0, 'segurar o botão não gasta a volta');
});
test('character05: a mão traz o alvo para perto; o véu e o guardião protegem', () => {
  const k = duel('character05', 'character02', 11); k.run(0.1, BTN.A3); k.run(1.2); assert.ok(Math.abs(k.q.st.x - k.p.st.x) < 4, `ficou a ${k.q.st.x - k.p.st.x}`);
  const g = duel('character05', 'character02', 3); g.p.ult = 100; g.run(0.1, BTN.A4); g.run(3); assert.ok(g.m.entities.some(e => e.kind === 'guardian')); g.run(8); assert.ok(!g.m.entities.some(e => e.kind === 'guardian'));
});
test('character06: a ponta da haste fere mais e o giro apaga projéteis', () => {
  const near = duel('character06', 'character02', 2.4), far = duel('character06', 'character02', 4.6), hit = k => { const h = k.q.hp; k.run(0.25, BTN.PRIMARY); return h - k.q.hp; }; assert.ok(hit(far) > hit(near) * 1.15);
  const k = duel('character06', 'character01', 6), h = k.p.hp; k.run(0.15, BTN.A2); BEHAVIORS.projectile.fire(k.m, k.q, CHARACTERS.character01.primary, 0); assert.equal(k.m.projectiles.length, 1); k.run(0.6); assert.equal(k.p.hp, h); assert.equal(k.m.projectiles.length, 0);
});
test('character07: ordem prende e cala; passo mudo camufla até atacar; avante acelera aliados', () => {
  let k = duel('character07', 'character02', 6); k.run(0.1, BTN.A2); k.run(0.4); assert.ok(k.q.st.root > 0 && k.q.mute > 0); k.q.ult = 100; k.m.queue(k.q.id, [[1, BTN.A4, 0, 0, 0, 0]]); k.run(0.1); assert.equal(k.q.cast, null); assert.equal(k.q.ult >= 100, true);
  k = duel('character07', 'character02', 14); k.run(0.05, BTN.A1); assert.ok(k.m.cloaked(k.p)); k.run(0.1, BTN.PRIMARY); assert.ok(!k.m.cloaked(k.p));
});
test('character08: couraça guarda o dano e devolve; arremesso joga para a frente', () => {
  let k = duel('character08', 'character02', 3); k.run(0.1, BTN.A2); k.run(0.2); const h = k.p.hp, e = k.q.hp; k.m.damage(k.q, k.p, 200); assert.ok(h - k.p.hp < 100, 'reduziu'); k.run(3); assert.ok(e - k.q.hp > 100, 'devolveu');
  k = duel('character08', 'character02', 2.4); const x = k.q.st.x; k.run(0.1, BTN.A3); k.run(0.8); assert.ok(k.q.st.x - x > 3);
});
test('navegação: todo ponto chega ao objetivo', () => {
  const N = navGraph(map01), bad = N.filter(n => !findPath(N, n, map01.objective)); assert.deepEqual(bad.map(n => [n.x, n.z, n.y]), []);
});
test('corpo não atravessa paredes em movimentos aleatórios', () => {
  let r = 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, def = CHARACTERS.character02;
  for (let n = 0; n < 40; n++) {
    const st = Object.assign(newMoveState(), { x: -46, y: 2, z: 0 }); let c = {};
    for (let i = 0; i < 900; i++) {
      if (i % 40 === 0) c = { b: rnd() < .4 ? BTN.JUMP : rnd() < .3 ? BTN.A1 : 0, mx: rnd() * 2 - 1, mz: 1, yaw: rnd() * 6.28, pitch: 0 }; stepMove(st, c, def, map01, 1 / 60);
      assert.ok(Number.isFinite(st.x + st.y + st.z)); for (const s of map01.solids) if (s.t === 'b' && s.y1 > 0) assert.ok(!(st.x > s.x0 + .05 && st.x < s.x1 - .05 && st.z > s.z0 + .05 && st.z < s.z1 - .05 && st.y + .6 < s.y1 && st.y + 1 > s.y0), `dentro de ${s.mat} ${st.x} ${st.y} ${st.z}`);
      if (st.y < -14) break;
    }
  }
});
test('partida só de bots termina com combate e disputa', () => {
  const m = new Match({ seed: 3, config: { phase: { select: 0.1, ended: 3 } } }); CHARACTER_IDS.forEach((hero, i) => m.addPlayer({ name: hero, bot: true, team: i % 2, hero })); let kills = 0, casts = new Set();
  for (let i = 0; i < 60 * 600 && m.phase !== 'ended'; i++) { m.step(); for (const e of m.takeEvents()) { if (e[0] === 'kill') kills++; if (e[0] === 'cast') casts.add(m.players.get(e[1])?.hero + e[2]); } }
  console.log(`   duração ${m.time.toFixed(0)}s, abates ${kills}, placar ${m.obj.score.map(Math.round)}, ações usadas ${casts.size}/40`);
  assert.equal(m.phase, 'ended'); assert.ok(kills > 8); assert.ok(casts.size >= 36, [...casts].sort().join());
});
