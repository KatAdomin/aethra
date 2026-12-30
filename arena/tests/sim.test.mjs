import test from 'node:test'; import assert from 'node:assert/strict';
import { Match } from '../shared/sim/match.js'; import { CONFIG, BTN } from '../shared/config.js'; import { CHARACTERS, CHARACTER_IDS } from '../shared/characters/index.js';
import { loadAll } from '../shared/maps/index.js';
import { BEHAVIORS } from '../shared/sim/behaviors.js';

await loadAll();
const duel = (a, b, d = 6) => {                                       // dois jogadores frente a frente no altar
  const m = new Match({ seed: 7, config: { fillWithBots: false, phase: { select: 0.01, ended: 50 } } });
  const p = m.addPlayer({ name: 'A', hero: a, team: 0 }), q = m.addPlayer({ name: 'B', hero: b, team: 1 }); m.step(); m.step();
  Object.assign(p.st, { x: -d / 2, y: 0.7, z: 0, yaw: Math.PI / 2 }); Object.assign(q.st, { x: d / 2, y: 0.7, z: 0, yaw: -Math.PI / 2 }); let s = 0;
  const aim = () => { const c = p.st, rx = -Math.cos(c.yaw) * .85, rz = Math.sin(c.yaw) * .85; return [Math.atan2(q.st.x - c.x - rx, q.st.z - c.z - rz), Math.atan2(q.st.y + 1 - c.y - 1.72, Math.hypot(q.st.x - c.x, q.st.z - c.z))]; };
  return { m, p, q, run(t, b = 0) { for (let i = 0; i < t * 60; i++) { const [y, k] = aim(); m.queue(p.id, [[++s, b, 0, 0, y, k]]); m.step(); } } };
};

test('definições: 41 personagens, 4 habilidades cada, comportamentos existentes', () => {
  assert.equal(CHARACTER_IDS.length, 41);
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
    k = duel(id, 'character02', ab.behavior === 'whirl' ? 2.4 : d); k.p.ult = 100; if (['detonate', 'resonance', 'attract', 'thunder'].includes(ab.behavior)) k.run(1, BTN.PRIMARY);
    if (ab.behavior === 'constellation') { const a = k.m.addPlayer({ name: 'C', hero: 'character01', team: 0 }); Object.assign(a.st, { x: d, y: 0.7, z: 0 }); }
    const h = k.q.hp; k.p.ult = 100; k.run(0.2, B[i]); k.run(ab.vow ? 6.5 : 2.6); if (['empower', 'colossus', 'fortune', 'overflow', 'encore', 'awaken'].includes(ab.behavior)) assert.ok(k.p.empower); else if (ab.behavior === 'load') assert.ok(k.p.charge); else if (ab.behavior === 'mirror') assert.ok(k.p.cds[i + 1] > 0); else if (ab.behavior === 'shelter') assert.ok(k.p.shelter); else if (ab.behavior === 'ward') assert.ok(k.p.shield > 0); else if (['rally', 'cheer', 'bless', 'aura'].includes(ab.behavior)) assert.ok(k.p.boost); else assert.ok(k.q.hp < h || k.q.dead > 0, ab.id);
    assert.ok(ab.ultimate ? k.p.ult < 60 : k.p.cds[i + 1] > 0, 'recarga ' + ab.id);
  });
});
test('mobilidade desloca e entra em recarga', () => { for (const id of CHARACTER_IDS) { const k = duel(id, 'character02', 14), x = k.p.st.x, z = k.p.st.z; k.run(0.05, BTN.A1); k.run(0.6); if (CHARACTERS[id].abilities[0].behavior !== 'surge') assert.ok(Math.hypot(k.p.st.x - x, k.p.st.z - z) > 3, id); assert.ok(k.p.cds[0] > 0 || k.p.st.rT > 0, id); } });
test('invulnerável durante o mergulho nas sombras', () => { const k = duel('character03', 'character02'); k.run(0.05, BTN.A1); const h = k.p.hp; k.m.damage(k.q, k.p, 100); assert.equal(k.p.hp, h); });
test('eliminação conta, renasce e o objetivo leva à vitória', () => {
  const k = duel('character01', 'character02', 6); k.m.damage(k.p, k.q, 9999); assert.ok(k.q.dead > 0); assert.equal(k.p.stats.kills, 1);
  k.run(CONFIG.respawnTime + 0.2); assert.equal(k.q.dead, 0); assert.ok(k.q.st.x > 40);
  k.run(12 + 4 + 1); assert.equal(k.m.obj.points[0].owner, 0);
  k.run(100 / 0.8 + 1); assert.equal(k.m.winner, 0); assert.equal(k.m.phase, 'ended');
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
test('character09: segunda investida vai mais longe, fere em dobro e só então recarrega', () => {
  const k = duel('character09', 'character02', 14), go = () => { const x = k.p.st.x; k.run(0.05, BTN.A1); k.run(0.5); return k.p.st.x - x; }, a = go(); assert.equal(k.p.cds[0], 0, 'pronto de novo'); const h = k.q.hp, b = go(); assert.ok(b > a * 1.25, `${a} ${b}`); assert.ok(h - k.q.hp > 45); assert.ok(k.p.cds[0] > 7);
});
test('character09: a porta barra projéteis inimigos, deixa passar os da equipe e quebra', () => {
  const k = duel('character09', 'character01', 8); k.run(0.1, BTN.A2); k.run(0.3); const door = k.m.entities.find(e => e.kind === 'shutter'), h = k.p.hp, e = k.q.hp; assert.ok(door); Object.assign(k.q.st, { x: 6, z: 0, yaw: -Math.PI / 2 });
  for (let i = 0; i < 4; i++) { BEHAVIORS.projectile.fire(k.m, k.q, CHARACTERS.character01.primary, 0); k.run(0.3); } assert.equal(k.p.hp, h, 'protegido'); assert.ok(door.hp < CHARACTERS.character09.abilities[1].health);
  k.run(0.1, BTN.A3); k.run(0.8); assert.ok(k.q.hp < e, 'as esferas passam pela própria porta'); door.hp = 1; BEHAVIORS.projectile.fire(k.m, k.q, CHARACTERS.character01.primary, 0); k.run(0.4); assert.ok(!k.m.entities.includes(door), 'quebrou');
});
test('character09: esferas quicam e ficam mais fortes; golpe de sorte vem uma hora', () => {
  const k = duel('character09', 'character02', 3); Object.assign(k.q.st, { x: 0, z: -20 }); k.run(0.1, BTN.A3); let power = 1; for (let i = 0; i < 100; i++) { k.run(1 / 60); for (const q of k.m.projectiles) power = Math.max(power, q.power || 1); } assert.ok(power > 1.3, 'quicou');
  const j = duel('character09', 'character08', 2.4); j.run(6, BTN.PRIMARY); const crit = j.m.takeEvents().filter(e => e[0] === 'dmg' && e[4]).length; assert.ok(crit >= 1 && crit < 12, `${crit}`);
});
test('character09: a última cura sem parar e sorteia um dos três prêmios', () => {
  const got = new Set(); for (let seed = 0; seed < 14; seed++) { const k = duel('character09', 'character02', 14); for (let i = 0; i < seed; i++) k.m.rng(); k.p.ult = 100; k.p.hp = 200; k.run(0.1, BTN.A4); k.run(3); got.add(k.p.empower.name); assert.ok(k.p.hp > 280); } assert.deepEqual([...got].sort(), ['Fortuna', 'Força', 'Ritmo'].sort());
});
test('character10: salto empurra; atração exige marcas, junta os alvos e gasta as marcas', () => {
  let k = duel('character10', 'character02', 3); const x = k.q.st.x; k.run(0.05, BTN.A1); k.run(0.6); assert.ok(k.p.st.x < -6 && k.q.st.x > x + 2);
  k = duel('character10', 'character02', 10); k.run(0.1, BTN.A3); k.run(0.4); assert.equal(k.p.cds[2], 0, 'sem marca não gasta'); const o = k.m.addPlayer({ name: 'C', hero: 'character08', team: 1 }); Object.assign(o.st, { x: 5, y: 0.7, z: 7 }); o.marks.set(k.p.id, { n: 3, t: 7 }); const h = o.hp;
  k.run(0.1, BTN.A3); k.run(0.9); assert.ok(Math.hypot(o.st.x - k.q.st.x, o.st.z - k.q.st.z) < 4, 'juntou'); assert.ok(h - o.hp > 70); assert.equal(o.marks.size, 0);
});
test('character10: constelação cura aliados ligados; firmamento afasta e apaga projéteis', () => {
  let k = duel('character10', 'character02', 6); const a = k.m.addPlayer({ name: 'C', hero: 'character01', team: 0 }); Object.assign(a.st, { x: 6, y: 0.7, z: 0 }); a.hp = 100; const h = k.q.hp; k.run(0.1, BTN.A2); k.run(3); assert.ok(a.hp > 160 && k.q.hp < h - 40, 'cura e corta');
  k = duel('character10', 'character01', 4); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(2.5); assert.ok(Math.hypot(k.q.st.x - k.p.st.x, k.q.st.z - k.p.st.z) > 6); const w = k.p.hp + k.p.shield; Object.assign(k.q.st, { x: 8, z: 0, yaw: -Math.PI / 2 }); BEHAVIORS.projectile.fire(k.m, k.q, CHARACTERS.character01.primary, 0); k.run(0.5); assert.ok(k.p.hp + k.p.shield > w - 10);
});
test('character11: os dardos fazem sangrar, acumulam até quatro e o sangramento acaba', () => {
  const k = duel('character11', 'character02', 8); k.run(2.4, BTN.PRIMARY); assert.equal(k.q.marks.get(k.p.id).n, 4); k.run(0.3); const h = k.q.hp; k.run(2); assert.ok(h - k.q.hp >= 24 && h - k.q.hp <= 40, `${h - k.q.hp}`); k.run(4); const f = k.q.hp; k.run(1); assert.ok(k.q.hp >= f); assert.equal(k.q.marks.size, 0);
});
test('character11: a lança atravessa, para na parede e estoura o orbe maior', () => {
  let k = duel('character11', 'character02', 8); const o = k.m.addPlayer({ name: 'C', hero: 'character08', team: 1 }); Object.assign(o.st, { x: 7.5, y: 0.7, z: 0 }); const a = k.q.hp, b = o.hp; k.run(0.1, BTN.A2); k.run(0.8); assert.ok(k.q.hp < a && o.hp < b, 'os dois');
  const boom = lance => { const k = duel('character11', 'character02', 9), o = k.m.addPlayer({ name: 'C', hero: 'character08', team: 1 }); Object.assign(o.st, { x: 4.5, y: 0.7, z: 5.6 }); const h = o.hp; k.run(0.1, BTN.A3); k.run(0.5); if (lance) k.run(0.1, BTN.A2); k.run(1.6); return h - o.hp; }; assert.equal(boom(false), 0, 'fora do estouro comum'); assert.ok(boom(true) > 80, 'o estouro grande alcança');
});
test('character11: o rastro atrasa e faz sangrar; na suprema o sangramento cura e saem três dardos', () => {
  let k = duel('character11', 'character02', 14); k.run(0.05, BTN.A1); k.run(0.5); const d = k.m.entities.filter(e => e.kind === 'pool'); assert.equal(d.length, 4); Object.assign(k.q.st, { x: d[1].x, y: d[1].y, z: d[1].z }); const h = k.q.hp; k.run(0.4); assert.ok(k.q.st.slow > 0.3 && k.q.hp < h && k.q.marks.size === 1); k.run(4); assert.ok(!k.m.entities.length);
  k = duel('character11', 'character02', 8); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(0.7); k.p.hp = 200; k.run(0.05, BTN.PRIMARY); assert.equal(k.m.projectiles.length, 3); k.run(1.5, BTN.PRIMARY); k.p.hp = 200; k.run(1.2); assert.ok(k.p.hp > 230, `${k.p.hp}`);
});
test('character12: a palma troca os lugares, dobra o golpe seguinte e não gasta sem alvo', () => {
  let k = duel('character12', 'character02', 10); k.run(0.1, BTN.A2); k.run(0.15); assert.ok(k.p.st.x > 3.5 && k.q.st.x < -3.5, `${k.p.st.x} ${k.q.st.x}`); assert.ok(k.p.charge && k.p.cds[1] > 5);
  Object.assign(k.q.st, { x: k.p.st.x + 2.4, y: 0.7, z: 0 }); k.run(0.3); const h = k.q.hp; k.run(0.05, BTN.PRIMARY); k.run(0.25); assert.ok(h - k.q.hp > 60); assert.equal(k.p.charge, null);
  k = duel('character12', 'character02', 10); const a = k.m.addPlayer({ name: 'C', hero: 'character01', team: 0 }); Object.assign(a.st, { x: 4, y: 0.7, z: 0 }); k.q.dead = 5; k.run(0.1, BTN.A2); k.run(0.15); assert.ok(a.shield > 60 && Math.abs(k.p.st.x - 4) < 1, 'aliado');
  k = duel('character12', 'character02', 40); k.run(0.1, BTN.A2); k.run(0.2); assert.equal(k.p.cds[1], 0, 'longe demais');
});
test('character12: a arrancada carrega o alvo; a fenda corre pelo chão; no bis a palma volta logo', () => {
  let k = duel('character12', 'character02', 5); const x = k.q.st.x; k.run(0.05, BTN.A1); k.run(0.5); assert.ok(k.q.st.x > x + 4, `${k.q.st.x}`);
  k = duel('character12', 'character02', 11); const h = k.q.hp; k.run(0.1, BTN.A3); let up = 0; for (let i = 0; i < 60; i++) { k.run(1 / 60); up = Math.max(up, k.q.st.y); } assert.ok(k.q.hp < h && up > 1.8, `${up}`);
  k = duel('character12', 'character02', 10); k.p.ult = 100; k.run(0.1, BTN.A4); k.run(0.9); const e = k.q.hp; k.run(0.1, BTN.A2); k.run(0.15); assert.ok(k.p.cds[1] < 1.3 && e - k.q.hp > 55); k.run(1.3); assert.equal(k.p.cds[1], 0);
});
test('partida só de bots termina com combate e disputa', () => {
  const m = new Match({ seed: 3, config: { phase: { select: 0.1, ended: 3 } } }); CHARACTER_IDS.forEach((hero, i) => m.addPlayer({ name: hero, bot: true, team: i % 2, hero })); let kills = 0, casts = new Set();
  for (let i = 0; i < 60 * 600 && m.phase !== 'ended'; i++) { m.step(); for (const e of m.takeEvents()) { if (e[0] === 'kill') kills++; if (e[0] === 'cast') casts.add(m.players.get(e[1])?.hero + e[2]); } }
  console.log(`   duração ${m.time.toFixed(0)}s, abates ${kills}, placar ${m.obj.score.map(Math.round)}, ações usadas ${casts.size}/60`);
  assert.equal(m.phase, 'ended'); assert.ok(kills > 8); assert.ok(casts.size >= 54, [...casts].sort().join());
});
