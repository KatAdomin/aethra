// Voo: dura bastante, usar de novo desce, quem está no ar leva 1,5 vez o dano e pode usar tudo.
import test from 'node:test'; import assert from 'node:assert/strict';
import { BTN, FLAG, CONFIG, DT } from '../shared/config.js'; import { CHARACTERS, CHARACTER_IDS } from '../shared/characters/index.js'; import { stepMove } from '../shared/physics.js'; import { duel } from './duel.mjs';
const FLYERS = { character19: 1.5, character27: 9.6, character29: 6, character37: 9, character40: 8.4, character41: 8.4 }, up = k => !!(k.m.flags(k.p) & FLAG.SOAR);
test('quem voa é exatamente quem deveria', () => assert.deepEqual(CHARACTER_IDS.filter(id => CHARACTERS[id].abilities[0].soar), Object.keys(FLYERS)));
for (const id of Object.keys(FLYERS)) {
  const ab = CHARACTERS[id].abilities[0], off = () => { const k = duel(id, 'character02', 12); k.run(0.05, BTN.A1); k.run(1, BTN.JUMP); assert.ok(up(k) && k.p.st.y > 2.5, 'subiu ' + k.p.st.y); return k; };
  test(`${id}: voa o tempo todo, e a recarga só conta depois`, () => { assert.ok(ab.duration >= FLYERS[id]); const k = duel(id, 'character02', 12); k.run(0.05, BTN.A1); k.run(ab.duration - 0.2); assert.ok(up(k)); assert.ok(k.p.cds[0] > ab.cooldown - 0.1); k.run(0.3); assert.ok(!up(k)); k.run(1); assert.ok(k.p.cds[0] < ab.cooldown - 0.8 && k.p.cds[0] > ab.cooldown - 1.5); });
  test(`${id}: usar de novo desce na hora`, () => { const k = off(); k.run(0.05, BTN.A1); assert.ok(!up(k)); k.run(1.8); assert.ok(k.p.st.ground); k.run(0.1, BTN.A1); assert.ok(!up(k), 'em recarga, não decola'); });
  test(`${id}: no ar leva 1,5 vez o dano; no chão, o normal`, () => { const k = off(), hit = () => { const h = k.p.hp + k.p.shield; k.m.damage(k.q, k.p, 100); return h - k.p.hp - k.p.shield; }; assert.equal(hit(), 150); k.run(0.05, BTN.A1); k.p.shield = 0; assert.equal(hit(), 100); });
  test(`${id}: usa todas as habilidades voando`, () => { [BTN.PRIMARY, BTN.A2, BTN.A3, BTN.A4].forEach((b, i) => { const k = off(); k.p.ult = 100; k.events.length = 0; k.run(0.1, b); assert.ok(k.events.some(e => e[0] === 'cast' && e[1] === k.p.id && e[2] === [0, 2, 3, 4][i]), `botão ${i}`); assert.ok(up(k), 'continua no ar'); }); });
}
test('segurar o botão não derruba, e o toque duplo sem querer também não', () => { let k = duel('character37', 'character02', 12); k.run(1.5, BTN.A1); assert.ok(up(k)); k = duel('character37', 'character02', 12); k.run(0.05, BTN.A1); k.run(0.05); k.run(0.05, BTN.A1); assert.ok(up(k)); });
test('há um teto: subir sem parar não leva ninguém para fora da luta', () => { const k = duel('character27', 'character02', 12); k.run(0.05, BTN.A1); let top = 0; for (let i = 0; i < 90; i++) { k.run(0.1, BTN.JUMP); top = Math.max(top, k.p.st.y); } assert.ok(top > 8 && top < CONFIG.flight.ceiling + 3.5, String(top)); });
test('o navegador prevê o voo e a descida iguais ao servidor', () => {
  const k = duel('character40', 'character02', 12), me = structuredClone(k.p.st), def = k.p.def; let s = 1000;
  for (let i = 0; i < 240; i++) { const c = { seq: ++s, b: i < 3 || i > 150 && i < 154 ? BTN.A1 : i < 90 ? BTN.JUMP : 0, mx: 0.2, mz: 1, yaw: 1, pitch: 0 }; k.m.queue(k.p.id, [[c.seq, c.b, c.mx, c.mz, c.yaw, c.pitch]]); k.m.step(); me.spd = k.p.st.spd; stepMove(me, c, def, k.m.map, DT); }
  for (const a of ['x', 'y', 'z', 'surgeT', 'mobCd']) assert.ok(Math.abs(me[a] - k.p.st[a]) < 1e-6, `${a}: ${me[a]} e ${k.p.st[a]}`);
});
/** Decola, cancela e espera a recarga, várias vezes seguidas; devolve quantas vezes veio a cura ou o escudo. */
const spam = (id, times, got) => { const k = duel(id, 'character02', 20); k.m.cfg = { ...k.m.cfg, regenRate: 0 }; let n = 0; for (let i = 0; i < times; i++) { k.p.hp = 300; k.p.shield = 0; k.run(0.05, BTN.A1); k.run(0.5); assert.ok(up(k), 'o voo já voltou'); k.run(0.05, BTN.A1); if (got(k)) n++; k.run(CHARACTERS[id].abilities[0].cooldown + 0.05); } return n; };
test('voo volta em 3 s, menos o da Mei Mei', () => { for (const id of Object.keys(FLYERS)) assert.equal(CHARACTERS[id].abilities[0].cooldown, id === 'character19' ? 8 : 3); });
for (const [id, got] of Object.entries({ character29: k => k.p.hp > 340, character41: k => k.p.hp > 330, character27: k => k.p.shield > 60 })) test(`${id}: decolar e cancelar não rende cura ou escudo toda hora`, () => { assert.equal(spam(id, 5, got), 1); assert.equal(spam(id, 7, got), 2, 'mas volta depois da espera'); });
test('a espera escondida não aparece na tela', () => { const k = duel('character27', 'character02', 20); k.run(0.1); assert.deepEqual(k.m.privateSnapshot(k.p.id).pk, [0, 0, 0]); k.run(0.05, BTN.A1); k.run(0.5); k.run(0.1, BTN.A1); assert.deepEqual(k.m.privateSnapshot(k.p.id).pk, [0, 0, 0]); });
