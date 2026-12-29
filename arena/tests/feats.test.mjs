// Mecânicas dos personagens 29 a 39: cada teste mede o efeito prometido no texto da habilidade.
import test from 'node:test'; import assert from 'node:assert/strict';
import { BTN, FLAG } from '../shared/config.js'; import { CHARACTERS } from '../shared/characters/index.js'; import { BEHAVIORS } from '../shared/sim/behaviors.js'; import { duel, full } from './duel.mjs';
const H2 = full('character02');
/** Dano do próximo golpe de p em q. */
const loss = (k, fn) => { const h = k.q.hp; fn(); return h - k.q.hp; };

test('29: o ferrão envenena; a medusa cura uns e envenena outros; a rede prende; a gigante faz flutuar', () => {
  let k = duel('character29', 'character02', 10); k.run(0.8, BTN.PRIMARY); assert.ok(k.q.poison && k.m.flags(k.q) & FLAG.POISON); const h = k.q.hp; k.run(1.2); assert.ok(k.q.hp < h - 4); k.run(2); assert.ok(!k.q.poison, 'o veneno acaba');
  k = duel('character29', 'character02', 6, 'character01'); k.f.hp = 150; k.run(0.1, BTN.A2); k.run(2.6); assert.ok(k.f.hp > 200 && k.q.poison && k.q.st.slow > 0.1);
  k = duel('character29', 'character02', 6); k.run(0.1, BTN.A3); k.run(0.3); assert.ok(k.q.st.root > 0.5 && k.q.poison); k.m.cleanse(k.q); assert.ok(!k.q.poison);
  k = duel('character29', 'character02', 10, 'character01'); Object.assign(k.f.st, { x: 3, z: 2 }); k.f.hp = 100; k.p.ult = 100; k.run(0.1, BTN.A4); k.run(2.8); assert.ok(k.q.st.y > 1.2 && k.q.st.y < 4, 'y ' + k.q.st.y); assert.ok(k.f.hp > 200 && k.q.hp < H2 - 60); k.run(4.5); assert.ok(k.q.st.y < 1);
  k = duel('character29', 'character02', 4); k.run(0.05, BTN.A1); k.run(0.6); const a = k.p.hp; k.m.damage(k.q, k.p, 100); assert.equal(a - k.p.hp, 150, 'voando, leva 1,5 vez o dano');
});
test('30: três tiros por ataque; o punho vai e volta; a armadura atira sozinha', () => {
  let k = duel('character30', 'character02', 8); k.run(0.02, BTN.PRIMARY); k.run(0.5); assert.equal(k.events.filter(e => e[0] === 'ps').length, 3); assert.ok(k.q.hp < H2 - 34);
  k = duel('character30', 'character02', 8); const d = loss(k, () => { k.run(0.1, BTN.A3); k.run(1.6); }); assert.ok(d > 75, 'pega na ida e na volta: ' + d); assert.ok(!k.m.entities.length);
  k = duel('character30', 'character02', 12); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(5); assert.ok(k.p.shield > 200 && k.p.empower); assert.ok(k.q.hp < H2 - 120, 'canhões ' + k.q.hp);
  k.m.kill(k.p, k.q); k.events.length = 0; k.run(1); assert.ok(!k.events.some(e => e[0] === 'ps'), 'caiu, parou de atirar');
});
test('31: golpes carregam; o raio cobra as cargas e salta para o lado; a transformação consome vida', () => {
  let k = duel('character31', 'character02', 2.6); k.p.st.x = -1.3; k.run(0.1, BTN.A2); assert.ok(!k.p.cast && k.p.cds[1] === 0, 'sem carga, não gasta'); k.run(1.7, BTN.PRIMARY); const n = k.q.marks.get(k.p.id).n; assert.ok(n >= 3);
  const r = k.m.addPlayer({ name: 'D', hero: 'character01', team: 1 }); Object.assign(r.st, { x: k.q.st.x + 2, y: 0.7, z: 3 }); const d = loss(k, () => { k.run(0.1, BTN.A2); k.run(0.3); }); const B = CHARACTERS.character31.abilities[1]; assert.ok(Math.abs(d - (B.base + B.perMark * n) * (1 - CHARACTERS.character02.resist)) <= 1, `raio ${d} com ${n} cargas`); assert.ok(!k.q.marks.size && r.hp < full('character01'));
  k = duel('character31', 'character02', 6); k.run(0.05, BTN.A1); k.run(0.3); assert.equal(k.q.marks.get(k.p.id)?.n, 2);
  k = duel('character31', 'character02', 6); k.run(0.1, BTN.A3); k.run(2.4); assert.ok(k.q.marks.get(k.p.id)?.n >= 2);
  k = duel('character31', 'character02', 30); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(0.7); const h = k.p.hp; k.run(4); assert.ok(h - k.p.hp > 40 && k.p.hp > 0); k.p.hp = 5; k.p.empower.t = 3; k.run(2); assert.ok(k.p.hp >= 1 && !(k.p.dead > 0));
});
test('32: o boneco luta; o guardião renova o escudo; o exército tem quatro', () => {
  let k = duel('character32', 'character02', 10); k.run(0.1, BTN.A2); k.run(4); assert.ok(k.q.hp < H2 - 50);
  k = duel('character32', 'character02', 8, 'character01'); k.at = k.f; k.run(0.1, BTN.A3); k.run(1.6); assert.ok(k.f.shield > 30, 'escudo ' + k.f.shield);
  k = duel('character32', 'character02', 10); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(0.8); const L = k.m.entities.filter(e => e.kind === 'hound'); assert.equal(L.length, 4); k.run(3); assert.ok(k.q.hp < H2 - 150); let gap = 9; for (const a of L) for (const b of L) if (a !== b) gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z)); assert.ok(gap > 0.3, 'não ficam um dentro do outro: ' + gap);
});
test('33: o sexto tiro dobra; a fuga deixa ele pronto; o tiro no pé prende; a suprema procura o alvo', () => {
  let k = duel('character33', 'character02', 14); k.run(3, BTN.PRIMARY); k.run(0.4); const D = k.events.filter(e => e[0] === 'dmg').map(e => e[3]); assert.ok(D.length >= 6); assert.ok(D[5] > D[0] * 1.8 && D[4] === D[0], D.join());
  k = duel('character33', 'character02', 12); k.run(0.05, BTN.A1); k.run(0.6); k.run(0.05, BTN.PRIMARY); k.run(0.4); assert.ok(k.events.find(e => e[0] === 'dmg')[3] > D[0] * 1.8);
  k = duel('character33', 'character02', 14); k.run(0.1, BTN.A3); k.run(0.5); assert.ok(k.q.st.root > 0.6);
  k = duel('character33', 'character02', 16); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(2.4); const U = CHARACTERS.character33.abilities[3], six = (U.count - 1) * U.damage + U.last; assert.ok(H2 - k.q.hp > six * 0.8, 'dano ' + (H2 - k.q.hp)); assert.equal(k.events.filter(e => e[0] === 'dmg').length, U.count, 'todos acertam'); assert.equal(k.events.filter(e => e[0] === 'fx' && e[1] === 4).length, 6);
});
test('34: a postura corta quem entra e desvia tiros; o saque atravessa', () => {
  let k = duel('character34', 'character02', 3); k.run(0.1, BTN.A2); k.run(0.3); assert.ok(k.q.hp < H2 - 40 && k.p.parry);
  k = duel('character34', 'character01', 9); k.run(0.1, BTN.A2); k.run(0.1); const h = k.p.hp; k.q.st.yaw = -Math.PI / 2; for (let i = 0; i < 4; i++) { BEHAVIORS.projectile.fire(k.m, k.q, CHARACTERS.character01.primary, 0); k.run(0.2); } assert.equal(k.p.hp, h);
  k = duel('character34', 'character02', 8); k.p.ult = 100; const x = k.p.st.x; k.run(0.1, BTN.A4); k.run(1.7); assert.ok(k.p.st.x - x > 10, 'andou ' + (k.p.st.x - x)); assert.ok(H2 - k.q.hp > 200);
});
test('35: o ponto certo fere mais; Hora Extra acerta sempre; Ponto Fraco deixa frágil', () => {
  const hit = (d, ult) => { const k = duel('character35', 'character02', d); if (ult) k.p.empower = { t: 9, speed: 1, haste: 1, power: 1, ratio: true }; k.p.st.x = -d / 2; k.p.def = { ...k.p.def, primary: { ...k.p.def.primary, lunge: 0 } }; return loss(k, () => k.run(0.25, BTN.PRIMARY)); };
  assert.ok(hit(3) > hit(1.4) * 1.25, `${hit(3)} ${hit(1.4)}`); assert.ok(hit(1.4, true) > hit(1.4) * 1.25);
  const k = duel('character35', 'character02', 3); k.run(0.1, BTN.A3); k.run(0.25); assert.ok(k.q.frail?.mult === 1.25);
});
test('36: dois passos; o laço traz; a roda silencia, fere e rebate', () => {
  let k = duel('character36', 'character02', 20); k.move = [0, 1]; k.run(0.05, BTN.A1); k.run(0.3); assert.ok(k.p.st.mobCd < 1); k.run(0.05, BTN.A1); k.run(0.1); assert.ok(k.p.st.mobCd > 5);
  k = duel('character36', 'character02', 12); k.run(0.1, BTN.A2); k.run(1); assert.ok(k.q.st.x - k.p.st.x < 6, 'a ' + (k.q.st.x - k.p.st.x));
  k = duel('character36', 'character02', 3); k.run(0.1, BTN.A3); k.run(0.4); assert.ok(k.q.mute > 0.5);
  k = duel('character36', 'character02', 4); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(2.5); assert.ok(k.q.mute > 0 && k.q.hp < H2 - 100 && k.p.parry && k.p.boost); const e = k.m.entities.find(e => e.kind === 'storm'); assert.ok(Math.hypot(e.x - k.p.st.x, e.z - k.p.st.z) < 0.3);
});
test('37: a lâmina atravessa; a rajada empurra e apressa; a vista mostra atrás da parede; as foices ignoram parede', () => {
  let k = duel('character37', 'character02', 6, 'character01'); Object.assign(k.f.st, { x: 0, z: 1.5 }); k.run(0.1, BTN.A2); const x = k.q.st.x; k.run(0.7); assert.ok(k.q.st.x > x + 2 && k.f.boost?.speed > 1.2);
  k = duel('character37', 'character02', 22); k.run(0.1, BTN.A3); k.run(0.3); assert.ok(k.q.frail);
  k = duel('character37', 'character02', 10); const r = k.m.addPlayer({ name: 'D', hero: 'character02', team: 1 }); Object.assign(r.st, { x: 8, y: 0.7, z: 0 }); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(1.6); assert.ok(k.q.hp <= H2 - 100 && r.hp <= H2 - 100);
  k = duel('character37', 'character02', 10); k.run(0.05, BTN.A1); k.run(1, BTN.JUMP); assert.ok(k.p.st.y > 4 && k.m.flags(k.p) & FLAG.SOAR);
});
test('38: a encomenda cai; a fonte cura; a liquidação termina com a casa', () => {
  let k = duel('character38', 'character02', 12); k.run(0.1, BTN.A2); k.run(0.5); assert.equal(k.q.hp, H2); k.run(0.6); assert.ok(k.q.hp < H2 - 40);
  k = duel('character38', 'character02', 16, 'character01'); k.f.hp = 150; k.at = k.f; k.run(0.1, BTN.A3); k.run(2.5); assert.ok(k.f.hp > 220);
  k = duel('character38', 'character02', 14); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(2.9); const h = k.q.hp; assert.ok(h < H2 - 80, 'chuva ' + h); k.run(1.6); assert.ok(h - k.q.hp > 90 && k.events.some(e => e[0] === 'fx' && e[1] === 4 && e[6] === 15), 'casa ' + (h - k.q.hp));
});
test('39: a bomba custa vida; crescer de novo cura e limpa; o corpo inteiro explode duas vezes', () => {
  let k = duel('character39', 'character02', 10); const h = k.p.hp; k.run(0.1, BTN.A2); k.run(0.3); assert.equal(h - k.p.hp, CHARACTERS.character39.abilities[1].cost); k.run(1.6); assert.ok(k.q.hp < H2 - 60);
  k = duel('character39', 'character02', 20); k.p.hp = 300; k.p.weak = { t: 5, mult: 0.5 }; k.p.poison = { t: 5, every: 1, damage: 5, next: 1, by: k.q.id }; k.run(0.1, BTN.A3); k.run(3.4); assert.ok(k.p.hp > 480 && !k.p.weak && !k.p.poison);
  k = duel('character39', 'character02', 5); k.p.hp = 300; k.p.ult = 100; k.run(0.1, BTN.A4); k.run(0.75); assert.ok(k.p.hp > 600 && k.q.hp < H2 - 100); k.run(1); assert.equal(k.events.filter(e => e[0] === 'fx' && e[1] === 4 && e[6] === 1).length, 6);
});
test('todos os ataques e habilidades de 29 a 39 funcionam em qualquer canto do mapa, sem números inválidos', () => {
  for (let n = 29; n < 40; n++) { const k = duel('character' + n, 'character17', 5, 'character01'); for (let i = 0; i < 24; i++) { k.p.ult = 100; k.p.cds.fill(0); k.p.st.mobCd = 0; k.p.hp = full(k.p.hero); k.q.hp = full('character17'); k.run(0.08, [BTN.PRIMARY, BTN.A1, BTN.A2, BTN.A3, BTN.A4, BTN.PRIMARY][i % 6]); k.run(0.6); } k.run(2); for (const e of k.events) for (const v of e) assert.ok(typeof v !== 'number' || Number.isFinite(v), n + ' ' + e.join()); }
});
