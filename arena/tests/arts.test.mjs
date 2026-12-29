// Mecânicas dos personagens 13 a 28: cada teste mede o efeito prometido no texto da habilidade.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Match } from '../shared/sim/match.js'; import { BTN, FLAG } from '../shared/config.js'; import { CHARACTERS } from '../shared/characters/index.js'; import { BEHAVIORS } from '../shared/sim/behaviors.js'; import { loadAll } from '../shared/maps/index.js';
await loadAll();
const duel = (a, b, d = 6, mate) => {
  const m = new Match({ seed: 7, config: { fillWithBots: false, phase: { select: 0.01, ended: 50 } } });
  const p = m.addPlayer({ name: 'A', hero: a, team: 0 }), q = m.addPlayer({ name: 'B', hero: b, team: 1 }), f = mate && m.addPlayer({ name: 'C', hero: mate, team: 0 }); m.step(); m.step();
  Object.assign(p.st, { x: -d / 2, y: 0.7, z: 0, yaw: Math.PI / 2 }); Object.assign(q.st, { x: d / 2, y: 0.7, z: 0, yaw: -Math.PI / 2 }); if (f) Object.assign(f.st, { x: -d / 2, y: 0.7, z: 3 }); let s = 0; const events = [];
  const k = { m, p, q, f, events, at: q, move: [0, 0], run(t, b = 0) { for (let i = 0; i < Math.round(t * 60); i++) { const c = p.st, o = k.at.st, rx = -Math.cos(c.yaw) * .85, rz = Math.sin(c.yaw) * .85; m.queue(p.id, [[++s, b, ...k.move, Math.atan2(o.x - c.x - rx, o.z - c.z - rz), Math.atan2(o.y + 1 - c.y - 1.72, Math.hypot(o.x - c.x, o.z - c.z))]]); m.step(); events.push(...m.takeEvents()); } return k; } }; return k;
};
const full = id => CHARACTERS[id].health;

test('13: a nota busca o alvo e cura o aliado no caminho; o refrão fortalece e limpa', () => {
  let k = duel('character13', 'character02', 10, 'character01'); Object.assign(k.f.st, { x: 0, z: 0 }); k.f.hp = 200; k.run(1.2, BTN.PRIMARY); assert.ok(k.f.stats.deaths === 0 && k.f.hp > 220 && k.q.hp < full('character02'));
  k = duel('character13', 'character02', 10, 'character01'); k.f.hp = 200; k.f.frail = { t: 5, mult: 1.5 }; k.f.mute = 3; k.at = k.f; k.run(0.4); k.run(0.1, BTN.A2); k.run(0.35); assert.ok(k.f.hp >= 300 && k.f.shield > 40 && k.f.boost && !k.f.frail && k.f.mute === 0);
});
test('13: a roda acompanha quem dança, cura e carrega a suprema dos aliados', () => { const k = duel('character13', 'character02', 20, 'character01'); k.p.ult = 100; k.f.hp = 150; k.f.ult = 0; k.run(0.1, BTN.A4); k.run(3); assert.ok(k.f.hp > 250 && k.f.ult > 8 && k.f.boost.power > 1); const e = k.m.entities.find(e => e.kind === 'aura'); assert.ok(Math.hypot(e.x - k.p.st.x, e.z - k.p.st.z) < 0.5); });
test('14: a investida silencia; a caixa de som cura uns, fere e atrasa outros, e quebra', () => {
  let k = duel('character14', 'character02', 5); k.run(0.05, BTN.A1); k.run(0.4); assert.ok(k.q.mute > 0);
  k = duel('character14', 'character02', 5, 'character01'); k.f.hp = 150; k.run(0.1, BTN.A2); k.run(2.5); const e = k.m.entities.find(e => e.kind === 'totem'); assert.ok(e && k.f.hp > 190 && k.q.hp < full('character02') && k.q.st.slow > 0.2); for (let i = 0; i < 9; i++) BEHAVIORS.coneBlast.fire(k.m, k.q, CHARACTERS.character01.abilities[2], 3); k.run(0.1); assert.ok(!k.m.entities.some(e => e.kind === 'totem'));
});
test('15: o toque deixa o alvo frágil e atrasa recargas; a forma devolve dano; as criaturas correm e estouram', () => {
  let k = duel('character15', 'character02', 2.6); k.run(0.1, BTN.A3); k.run(0.25); assert.ok(k.q.frail && k.q.cds[2] >= 1.5); const h = k.q.hp; k.m.damage(k.p, k.q, 100); assert.equal(h - k.q.hp, Math.round(120 * 0.85));
  k = duel('character15', 'character02', 2.6); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(0.8); const a = k.q.hp; k.m.damage(k.q, k.p, 100); assert.ok(k.q.hp < a);
  k = duel('character15', 'character02', 14); k.run(0.1, BTN.A2); k.run(0.4); assert.equal(k.m.entities.filter(e => e.kind === 'runner').length, 3); k.run(3); assert.ok(k.q.hp < full('character02') - 60); assert.ok(!k.m.entities.length);
});
test('16: a brasa pega quem está do lado; o vulcão atira sozinho; o meteoro deixa o chão queimando', () => {
  let k = duel('character16', 'character02', 8); const r = k.m.addPlayer({ name: 'D', hero: 'character01', team: 1 }); Object.assign(r.st, { x: 4, y: 0.7, z: 1.5 }); k.run(0.6, BTN.PRIMARY); assert.ok(r.hp < full('character01'));
  k = duel('character16', 'character02', 12); k.run(0.1, BTN.A2); k.run(4); assert.ok(k.m.entities.some(e => e.kind === 'turret') && k.q.hp < full('character02') - 30);
  k = duel('character16', 'character02', 14); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(2.3); assert.ok(k.q.hp < full('character02') - 150); assert.ok(k.m.entities.some(e => e.kind === 'field'));
});
test('17: o avanço prende; o campo enfraquece e devolve vida; o raio devolve vida', () => {
  let k = duel('character17', 'character02', 5); k.run(0.05, BTN.A1); k.run(0.35); assert.ok(k.q.st.root > 0);
  k = duel('character17', 'character02', 4); k.p.hp = 400; k.run(0.1, BTN.A3); k.run(2); assert.ok(k.p.hp > 415 && k.q.weak); const h = k.p.hp, s = k.p.shield; k.m.damage(k.q, k.p, 100); assert.ok(h + s - k.p.hp - k.p.shield < 72);
  k = duel('character17', 'character02', 10); k.p.hp = 400; k.p.ult = 100; k.run(0.1, BTN.A4); k.run(3.6); assert.ok(k.p.hp > 440 && k.q.hp < full('character02') - 150);
});
test('18: cardume persegue; redemoinho puxa; a maré leva o inimigo e cura o aliado', () => {
  let k = duel('character18', 'character02', 14); k.run(0.1, BTN.A2); k.run(2.2); assert.ok(k.q.hp <= full('character02') - 45);
  k = duel('character18', 'character02', 12); Object.assign(k.q.st, { x: 6, z: 3.5 }); k.at = { st: { x: 6, y: -0.6, z: 0 } }; k.run(0.1, BTN.A3); k.run(1.8); assert.ok(Math.abs(k.q.st.z) < 2.4, 'z ' + k.q.st.z);
  k = duel('character18', 'character02', 8, 'character01'); Object.assign(k.f.st, { x: 0, z: 2 }); k.f.hp = 100; k.p.ult = 100; const x = k.q.st.x; k.run(0.1, BTN.A4); k.run(2); assert.ok(k.q.st.x > x + 4 && k.f.hp > 200 && k.f.boost && k.q.hp < full('character02') - 120);
});
test('18: a trilha cura aliados e atrasa inimigos', () => { const k = duel('character18', 'character02', 10, 'character01'); k.f.hp = 100; Object.assign(k.f.st, { x: -4.5, z: 0 }); k.run(0.05, BTN.A1); k.run(1.6); assert.ok(k.f.hp > 115, 'vida ' + k.f.hp); });
test('19: o corvo faz curva; o prêmio aumenta o dano e paga carga de suprema', () => {
  const k = duel('character19', 'character02', 14); k.run(0.1, BTN.A3); k.run(0.3); assert.ok(k.q.frail?.bounty); k.p.ult = 0; k.m.damage(k.f || k.p, k.q, 9999); assert.ok(k.p.ult >= 25);
  const g = duel('character19', 'character02', 14); g.run(0.1, BTN.A2); g.run(0.18); g.q.st.z = 5; g.run(1); assert.ok(g.q.hp < full('character02'));
});
test('20: o corte fere mais quem tem pouca vida; derrubar recarrega o passo; o altar termina quem está caindo', () => {
  const hit = hp => { const k = duel('character20', 'character02', 10); k.q.hp = hp; k.run(0.1, BTN.A2); k.run(0.4); return hp - k.q.hp; }; assert.ok(hit(300) > hit(850) * 1.4);
  let k = duel('character20', 'character02', 6); k.run(0.05, BTN.A1); assert.ok(k.p.st.mobCd > 5); k.m.damage(k.p, k.q, 9999); assert.equal(k.p.st.mobCd, 0);
  k = duel('character20', 'character02', 4); k.q.hp = 150; k.p.ult = 100; k.run(0.1, BTN.A4); k.run(1.4); assert.ok(k.q.dead > 0);
});
test('21: três arrancadas; o ritmo cresce a cada golpe; os quadros saltam de um para outro', () => {
  let k = duel('character21', 'character02', 14); k.move = [0, 1]; const x = k.p.st.x; for (let i = 0; i < 3; i++) { k.run(0.05, BTN.A1); k.run(0.25); if (i < 2) assert.ok(k.p.st.mobCd < 1); } assert.ok(k.p.st.mobCd > 7 && k.p.st.x - x > 10, k.p.st.mobCd + ' ' + (k.p.st.x - x));
  k = duel('character21', 'character02', 2.4); k.run(0.1, BTN.A3); k.run(1.6, BTN.PRIMARY); assert.ok(k.p.empower.n >= 3 && k.p.empower.haste > 1.15);
  k = duel('character21', 'character02', 8); const r = k.m.addPlayer({ name: 'D', hero: 'character08', team: 1 }); Object.assign(r.st, { x: 4, y: 0.7, z: 5 }); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(2.4); assert.ok(k.q.hp < full('character02') - 80 && r.hp < full('character08') - 80);
  k = duel('character21', 'character02', 30); k.p.ult = 100; k.run(0.2, BTN.A4); assert.ok(k.p.ult >= 100, 'sem alvo, não gasta');
});
test('22: cinco estilhaços congelam; a flor cura; o jardim quebra no fim', () => {
  let k = duel('character22', 'character02', 6); let s = 0; for (let i = 0; i < 180; i++) { k.run(1 / 60, BTN.PRIMARY); s = Math.max(s, k.q.stun); } assert.ok(s > 0.7); assert.ok(k.events.some(e => e[0] === 'hit' && e[2] === 7));
  k = duel('character22', 'character02', 8, 'character01'); k.f.hp = 100; k.at = k.f; k.run(0.3); k.run(0.1, BTN.A2); k.run(0.8); assert.ok(k.f.hp > 180);
  k = duel('character22', 'character02', 10); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(3.8); const h = k.q.hp; k.run(1.2); assert.ok(h - k.q.hp > 90, 'fim ' + (h - k.q.hp));
});
test('23: o aceno cura o aliado ferido; conquistar traz o inimigo; ninguém cai com a suprema', () => {
  let k = duel('character23', 'character02', 8, 'character01'); k.f.hp = 100; k.run(0.8, BTN.PRIMARY); assert.ok(k.f.hp > 115);
  k = duel('character23', 'character02', 14); k.run(0.1, BTN.A2); k.run(1); assert.ok(Math.abs(k.q.st.x - k.p.st.x) < 8 && k.q.weak);
  k = duel('character23', 'character02', 8, 'character01'); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(0.7); k.m.damage(k.q, k.f, 9999); assert.ok(!(k.f.dead > 0) && k.f.hp >= 1); k.run(2); assert.ok(k.f.hp > 60); k.run(3); k.m.damage(k.q, k.f, 9999); assert.ok(k.f.dead > 0);
});
test('24: raios fazem a curva; a descarga acerta sem parar', () => {
  let k = duel('character24', 'character02', 14); k.run(0.1, BTN.A2); k.run(1.4); assert.ok(k.q.hp <= full('character02') - 40);
  k = duel('character24', 'character02', 12); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(3.3); assert.ok(k.q.hp < full('character02') - 150);
});
test('25: o confisco tira escudo e reforços; no tribunal ninguém usa habilidade', () => {
  let k = duel('character25', 'character02', 2.6); k.q.shield = 200; k.q.empower = { t: 9, speed: 1, haste: 1, power: 1 }; k.run(0.1, BTN.A2); k.run(0.25); assert.ok(k.q.shield === 0 && !k.q.empower && k.q.mute > 1);
  k = duel('character25', 'character02', 6); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(1.6); assert.ok(k.q.mute > 0 && k.p.empower); k.run(4.6); assert.ok(k.q.hp < full('character02') - 200);
});
test('26: a massa dobra o próximo golpe; o colapso puxa e estoura', () => {
  const hit = load => { const k = duel('character26', 'character02', 2.4); if (load) { k.run(0.1, BTN.A2); k.run(0.15); } const h = k.q.hp; k.run(0.3, BTN.PRIMARY); return h - k.q.hp; }; assert.ok(hit(true) > hit(false) * 1.7);
  const k = duel('character26', 'character02', 11); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(2.1); assert.ok(k.q.st.x - k.p.st.x < 7, 'a ' + (k.q.st.x - k.p.st.x)); k.run(0.5); assert.ok(k.q.hp < full('character02') - 90);
});
test('27: flutua e ataca do alto; o espelho devolve; o céu virado sobe e derruba', () => {
  let k = duel('character27', 'character02', 10); k.run(0.05, BTN.A1); k.run(1, BTN.JUMP); assert.ok(k.p.st.y > 4); const h = k.q.hp; k.run(0.8, BTN.PRIMARY); assert.ok(k.q.hp < h); assert.ok(k.p.st.y > 3); k.run(3.5); assert.ok(k.p.st.y < 1.2);
  k = duel('character27', 'character01', 8); k.run(0.12, BTN.A2); assert.ok(k.p.parry?.back); const a = k.p.hp, b = k.q.hp; k.q.st.yaw = -Math.PI / 2; BEHAVIORS.projectile.fire(k.m, k.q, CHARACTERS.character01.primary, 0); k.run(0.8); assert.equal(k.p.hp, a); assert.ok(k.q.hp < b);
  k = duel('character27', 'character02', 5); k.run(0.1, BTN.A3); let top = 0; for (let i = 0; i < 60; i++) { k.run(1 / 60); top = Math.max(top, k.q.st.y); } assert.ok(top > 2.5 && k.q.hp < full('character02') - 60);
});
test('28: some e volta ao atacar; a corrente puxa até o alvo; pelas costas fere mais; a suprema se prolonga', () => {
  let k = duel('character28', 'character02', 10); k.run(0.05, BTN.A1); assert.ok(k.m.cloaked(k.p)); k.run(0.1, BTN.PRIMARY); assert.ok(!k.m.cloaked(k.p));
  k = duel('character28', 'character02', 14); k.run(0.1, BTN.A2); k.run(1.2); assert.ok(k.q.st.x - k.p.st.x < 4, 'ficou a ' + (k.q.st.x - k.p.st.x));
  const hit = yaw => { const k = duel('character28', 'character02', 2.4); k.q.st.yaw = yaw; k.q.cmd = { ...k.q.cmd, yaw }; const h = k.q.hp; k.run(0.25, BTN.PRIMARY); return h - k.q.hp; }; assert.ok(hit(Math.PI / 2) > hit(-Math.PI / 2) * 1.3);
  k = duel('character28', 'character02', 3); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(0.6); const t = k.p.empower.t; k.m.damage(k.p, k.q, 9999); assert.ok(k.p.empower.t > t + 2);
});
test('os estados novos cabem na foto que vai pela rede', async () => {
  const { packShared, pack, unpack } = await import('../shared/codec.js'); const k = duel('character23', 'character02', 6); k.q.frail = { t: 5, mult: 1.1 }; k.q.weak = { t: 5, mult: 0.9 }; k.p.shelter = { t: 5, guard: 0, undying: true }; const s = k.m.sharedSnapshot(), b = unpack(pack(packShared(s), new Uint8Array(0), null).buffer); const f = id => b.p.find(r => r[0] === id)[11];
  assert.ok(f(k.q.id) & FLAG.FRAIL && f(k.q.id) & FLAG.WEAK && f(k.p.id) & FLAG.SHELTER); assert.equal(b.p.find(r => r[0] === k.q.id)[9], k.q.hp);
});
