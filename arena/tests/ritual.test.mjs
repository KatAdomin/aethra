// O kit refeito do character03: espada de perto, a ave que paralisa e o ritual que só a morte interrompe.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Match } from '../shared/sim/match.js'; import { BTN } from '../shared/config.js'; import { CHARACTERS } from '../shared/characters/index.js'; import { loadAll } from '../shared/maps/index.js';
await loadAll(); const def = CHARACTERS.character03, [, hound, bird, rite] = def.abilities;
function duel(d) {
  const m = new Match({ seed: 5, config: { fillWithBots: false, phase: { select: 0.01, ended: 50 } } }), p = m.addPlayer({ name: 'A', hero: 'character03', team: 0 }), q = m.addPlayer({ name: 'B', hero: 'character02', team: 1 }); m.step(); m.step();
  Object.assign(p.st, { x: -d / 2, y: 0.7, z: 0, yaw: Math.PI / 2 }); Object.assign(q.st, { x: d / 2, y: 0.7, z: 0, yaw: -Math.PI / 2 }); m.takeEvents(); let s = 0; const ev = [];
  return { m, p, q, ev, run(t, b = 0, each) { for (let i = 0; i < t * 60; i++) { m.queue(p.id, [[++s, b, 0, 0, Math.PI / 2, 0]]); m.step(); ev.push(...m.takeEvents()); each?.(); } }, fx: (slot, a) => ev.filter(e => e[0] === 'fx' && e[1] === slot && e[2] === p.id && e[6] === a) };
}
const beast = k => k.m.entities.find(e => e.kind === 'general');

test('espada: acerta de perto, não alcança longe, e o terceiro corte dói mais', () => {
  assert.equal(def.primary.behavior, 'melee'); assert.ok(def.primary.combo[2] > def.primary.combo[0]);
  let k = duel(2.4); k.run(1, BTN.PRIMARY); assert.ok(k.q.hp < k.q.def.health); k = duel(9); k.run(1.5, BTN.PRIMARY); assert.equal(k.q.hp, k.q.def.health);
});
test('ave: voa até o alvo, causa dano e paralisa uma vez só', () => {
  const k = duel(16); k.run(0.2, BTN.A3); k.run(0.3); assert.ok(k.m.entities.some(e => e.kind === 'thunderbird')); let stun = 0; k.run(1.6, 0, () => { stun = Math.max(stun, k.q.st.stun || k.q.stun || 0); });
  assert.equal(k.fx(3, 1).length, 1); assert.equal(k.fx(3, 1)[0][7], k.q.id); assert.ok(stun > bird.stun * 0.5, `paralisia ${stun}`); const lost = k.q.def.health - k.q.hp; assert.ok(lost > 0 && lost <= bird.damage * 1.5, `dano ${lost}`);
});
test('ritual completo: o colosso chega, tem muita vida e persegue', () => {
  const k = duel(12); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(rite.cast - 0.4); assert.ok(!beast(k), 'ainda em preparação'); k.run(0.6); const g = beast(k); assert.ok(g); assert.equal(g.hp, rite.health); assert.ok(g.hp > k.p.def.health * 1.8); k.run(6); assert.ok(k.q.hp < k.q.def.health || k.q.dead > 0, 'bateu no oponente');
  const h = g.hp; k.m.hurtSummon?.(k.q, g, 100); k.run(rite.duration); assert.ok(!beast(k), 'vai embora no fim'); assert.ok(h > 0);
});
test('ritual: atordoar não para, morrer para', () => {
  let k = duel(12); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(0.5); k.m.stun?.(k.p, 1, k.q); k.p.st.stun = 1; k.run(rite.cast); assert.ok(beast(k), 'atordoado, ainda termina');
  k = duel(12); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(rite.cast * 0.6); k.p.shield = 0; k.m.damage(k.q, k.p, 99999); assert.ok(k.p.dead > 0); k.run(3); assert.ok(!beast(k)); assert.equal(k.fx(4, 9).length, 1); assert.equal(k.fx(4, 0).length, 0); assert.ok(k.p.ult < 50, 'a suprema foi gasta');
});
test('o lobo continua o mesmo', () => { assert.equal(hound.behavior, 'summon'); assert.equal(hound.cooldown, 14); });
test('modelo do colosso: esqueleto com roda e cauda', () => { const b = fs.readFileSync(new URL('../client/assets/creatures/general.glb', import.meta.url)), j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), n = j.nodes.map(x => x.name); for (const x of ['wheel', 'tail1', 'tail3', 'handR', 'chest']) assert.ok(n.includes(x), x); assert.ok(b.length < 1.5e6); });
