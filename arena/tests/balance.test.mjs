// Personagem 41 e as regras do balanceamento geral: papéis, atordoamento em sequência, supremas e desempates.
import test from 'node:test'; import assert from 'node:assert/strict';
import { BTN, CONFIG } from '../shared/config.js'; import { CHARACTERS, CHARACTER_IDS } from '../shared/characters/index.js'; import { TRIM } from '../shared/characters/pace.js'; import { Match } from '../shared/sim/match.js'; import { BEHAVIORS } from '../shared/sim/behaviors.js'; import { duel, full } from './duel.mjs';
const H = 'character41', all = Object.values(CHARACTERS), mean = L => L.reduce((a, b) => a + b, 0) / L.length, of = role => all.filter(c => c.role === role);
const hit = c => { const p = c.primary; return p.behavior === 'melee' ? mean(p.combo) / p.interval : (p.damage || 0) * (p.count || 1) * p.clip / (p.clip * p.interval + p.reload); };

test('41: as penas ferem o inimigo e curam o aliado por onde passam; a quarta fere mais', () => {
  const k = duel(H, 'character02', 12, 'character01'); Object.assign(k.f.st, { x: 0, z: 0 }); k.f.hp = 200; k.run(2.2, BTN.PRIMARY); assert.ok(k.f.hp > 210); assert.ok(k.q.hp < full('character02'));
  const D = k.events.filter(e => e[0] === 'dmg' && e[2] === k.q.id).map(e => e[3]); assert.ok(D.length >= 4, String(D)); assert.ok(Math.max(...D) > Math.min(...D) * 1.4, String(D));
});
test('41: as asas levantam voo e devolvem vida', () => { const k = duel(H, 'character02', 20); k.p.hp = 300; const y = k.p.st.y; let top = y; k.run(0.1, BTN.A1); for (let i = 0; i < 20; i++) { k.run(0.1, BTN.JUMP); top = Math.max(top, k.p.st.y); } assert.ok(top > y + 3, String(top - y)); assert.ok(k.p.hp > 330); });
test('41: a luz arranca escudo e reforço, atrasa as habilidades e desfaz a invocação', () => {
  const k = duel(H, 'character32', 12); k.q.shield = 200; k.q.boost = { t: 9, speed: 1.3 }; k.q.cds[2] = 1; BEHAVIORS.summon.fire(k.m, k.q, { ...CHARACTERS.character32.abilities[1], speed: 0 }, 2); assert.equal(k.m.entities.filter(e => e.team === 1).length, 1);
  k.run(0.1, BTN.A2); k.run(1.2); assert.equal(k.q.shield, 0); assert.ok(!k.q.boost); assert.ok(k.q.cds[2] > 1, String(k.q.cds[2])); assert.ok(!k.m.entities.some(e => e.team === 1)); assert.ok(k.q.hp < full('character32'));
});
test('41: o abraço cura, protege e limpa quem está na mira', () => { const k = duel(H, 'character02', 14, 'character01'); k.f.hp = 200; k.f.frail = { t: 9, mult: 1.5 }; k.f.mute = 3; k.at = k.f; k.run(0.4); k.run(0.1, BTN.A3); k.run(0.4); assert.ok(k.f.hp > 270 && k.f.shield > 40 && k.f.boost && !k.f.frail && k.f.mute === 0); });
test('41: dentro da Escada de Jacó o inimigo não usa habilidade, e o fim estoura', () => {
  const k = duel(H, 'character02', 10); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(1.6); assert.ok(k.q.mute > 0); k.q.shield = 100; k.run(0.7); assert.equal(k.q.shield, 0); assert.ok(k.q.mute > 0); k.run(4); assert.equal(k.q.mute, 0, 'acaba com o pilar'); assert.ok(k.q.hp < full('character02') - 200);
});

test('cada função no seu papel: vanguarda aguenta mais, duelista bate mais', () => {
  const life = r => mean(of(r).map(c => c.health)), force = (r, m) => mean(of(r).filter(c => (c.primary.behavior === 'melee') === m && c.primary.damage !== undefined || m && c.primary.combo).map(hit));
  assert.ok(life('vanguard') > life('duelist') * 1.2); assert.ok(life('duelist') > life('strategist')); assert.ok(force('duelist', true) > force('vanguard', true) * 1.15); assert.ok(force('duelist', false) > force('strategist', false) * 1.15);
});
test('acerto individual existe só para personagem do jogo e nunca é exagerado', () => { for (const [id, t] of Object.entries(TRIM)) { assert.ok(CHARACTER_IDS.includes(id), id); for (const v of Object.values(t)) assert.ok(v >= 0.7 && v <= 1.5, `${id} ${v}`); } });
test('atordoar em sequência rende bem menos; depois de um respiro volta ao normal', () => {
  const k = duel('character01', 'character02', 20), D = CONFIG.daze; k.m.daze(k.q, 1); assert.equal(k.q.stun, 1); k.run(1.1); assert.equal(k.q.stun, 0); k.m.daze(k.q, 1); assert.ok(Math.abs(k.q.stun - D.mult) < 1e-9); k.run(1 + D.rest + 0.2); k.m.daze(k.q, 1); assert.equal(k.q.stun, 1);
});
test('escolta: na troca de papéis a suprema e as recargas recomeçam', () => {
  const m = new Match({ mode: 'escort', seed: 3, config: { fillWithBots: false, phase: { select: 0.01, ended: 5 } } }), p = m.addPlayer({ name: 'A', hero: 'character01', team: 0 }); m.addPlayer({ name: 'B', hero: 'character02', team: 1 }); m.step(); m.step(); p.ult = 80; p.cds[1] = 5; m.obj.best[0] = { d: 5, used: 5, done: false }; m.mode.swap(m); assert.equal(p.ult, 0); assert.ok(p.cds.every(v => !(v > 0))); assert.equal(m.obj.attack, 1);
});
test('captura: sem ninguém marcar, a prorrogação acaba e ganha quem carregou por mais tempo', () => {
  const g = carried => { const m = new Match({ mode: 'capture', map: 'map02', seed: 3, config: { fillWithBots: false, phase: { select: 0.01, ended: 5 } } }), a = m.addPlayer({ name: 'A', hero: 'character01', team: 0 }), b = m.addPlayer({ name: 'B', hero: 'character02', team: 1 }); m.step(); m.step(); a.stats.objective = carried[0]; b.stats.objective = carried[1]; m.obj.t = 0.05; m.obj.over = 1; m.obj.t = -89.99; for (let i = 0; i < 5; i++) m.step(); return m; };
  const x = g([4, 11]); assert.equal(x.phase, 'ended'); assert.equal(x.winner, 1); assert.equal(g([9, 2]).winner, 0); assert.equal(g([0, 0]).winner, -1);
});
