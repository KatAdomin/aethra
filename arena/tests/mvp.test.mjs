// MVP: a escolha do melhor da partida e as cenas, uma de cada personagem, rodadas inteiras sem navegador.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync } from 'node:fs';
import * as THREE from '../client/lib/three.module.min.js';
globalThis.document ??= { createElement: () => ({ style: {}, getContext: () => new Proxy({}, { get: (o, k) => k === 'measureText' ? () => ({ width: 400 }) : () => ({ addColorStop() {} }), set: () => true }) }) };
import { BONES } from '../client/src/animator.js'; import { Stage, lengthOf } from '../client/src/mvp/stage.js'; import { CHARACTER_IDS } from '../shared/characters/index.js'; import { CONFIG } from '../shared/config.js'; import { Match } from '../shared/sim/match.js'; import { pickMvp, mvpScore, highlights } from '../shared/mvp.js'; import { loadAll } from '../shared/maps/index.js'; import { pack, packShared, unpack, packMe } from '../shared/codec.js';
await loadAll();
const Z = { kills: 0, deaths: 0, assists: 0, damage: 0, healing: 0, objective: 0 }, who = (team, s, role = 'duelist') => ({ team, stats: { ...Z, ...s }, def: { role } });

test('escolha: o melhor de quem venceu', () => {
  const a = who(0, { damage: 9000, kills: 6 }), b = who(0, { damage: 4000 }), c = who(1, { damage: 30000, kills: 20 });
  assert.equal(pickMvp([a, b, c], 0), a); assert.equal(pickMvp([a, b, c], 1), c); assert.equal(pickMvp([a, b, c], -1), c); assert.equal(pickMvp([who(0, {}), who(1, {})], 0), null);
});
test('escolha: quem cura e quem fica no objetivo também ganha de quem só abate', () => {
  const k = who(0, { damage: 9000, kills: 7, deaths: 6 }); assert.equal(pickMvp([k, who(0, { damage: 6000, healing: 2600, assists: 9 }, 'strategist')], 0).stats.healing, 2600); assert.equal(pickMvp([k, who(0, { damage: 8000, kills: 4, objective: 90 }, 'vanguard')], 0).stats.objective, 90);
  assert.ok(mvpScore({ ...Z, damage: 100 }) > mvpScore({ ...Z, damage: 100, deaths: 1 })); assert.deepEqual(highlights({ ...Z, damage: 9000, kills: 1, healing: 1000 }), [[9000, 'de dano'], [1000, 'de cura'], [1, 'abate']]); assert.deepEqual(highlights(Z), []);
});
test('partida: marca uma pessoa no fim, avisa todo mundo e limpa na seguinte', () => {
  const m = new Match({ seed: 5, config: { fillWithBots: false, phase: { select: 0.01, ended: 0.5 } } }), a = m.addPlayer({ name: 'A', team: 0 }), b = m.addPlayer({ name: 'B', team: 1 }); m.step(); m.step(); assert.ok(m.roster().every(r => !r.m)); a.stats.damage = 500; b.stats.damage = 900; m.rosterDirty = false; m.finish(0);
  assert.ok(m.rosterDirty); const got = unpack(new Uint8Array(pack(packShared({ t: 's', ...m.sharedSnapshot(), r: m.roster(), ev: [] }), packMe(m.privateSnapshot(a.id)))).buffer); assert.deepEqual(got.r.filter(r => r.m).map(r => r.name), ['A']); for (let i = 0; i < 60; i++) m.step(); assert.notEqual(m.phase, 'ended'); assert.ok(m.roster().every(r => !r.m));
  const t = new Match({ mode: 'training', seed: 5 }), p = t.addPlayer({ name: 'A', team: 0 }); p.stats.damage = 500; t.finish(0); assert.ok(t.roster().every(r => !r.m), 'treino não tem MVP');
});

const files = readdirSync(new URL('../client/src/mvp/scenes/', import.meta.url)).sort(), S = Object.fromEntries(await Promise.all(CHARACTER_IDS.map(async id => [id, (await import(`../client/src/mvp/scenes/${id}.js`)).default])));
test('cenas: uma por personagem, com título próprio, que cabe no fim da partida', () => {
  assert.deepEqual(files, CHARACTER_IDS.map(i => i + '.js').sort()); assert.equal(new Set(Object.values(S).map(s => s.title)).size, CHARACTER_IDS.length);
  for (const [id, s] of Object.entries(S)) { assert.ok(s.time >= 5 && s.time <= 8, id); assert.ok(lengthOf(s) + 1.9 + 7 < CONFIG.phase.ended, `${id}: sobra pouco tempo para o placar`); }
});
const KEYS = new Set([...Object.keys(BONES), 'pos', 'ease']), EASES = ['out', 'in', 'io', 'lin', 'back'], num = v => v.flat().every(n => typeof n === 'string' || Number.isFinite(n)), up = (L, id) => L.forEach((t, i) => assert.ok(Number.isFinite(t) && (!i || t >= L[i - 1]), `${id}: tempos fora de ordem em ${t}`));
/** Corpo de mentira, com os ossos no lugar. */
function actor(id) {
  const root = new THREE.Group(), bones = {}, tree = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', upperArmL: 'chest', upperArmR: 'chest', lowerArmL: 'upperArmL', lowerArmR: 'upperArmR', handL: 'lowerArmL', handR: 'lowerArmR', upperLegL: 'hips', upperLegR: 'hips', lowerLegL: 'upperLegL', lowerLegR: 'upperLegR', footL: 'lowerLegL', footR: 'lowerLegR' }; for (const n of ['hips', ...Object.keys(tree)]) { const b = bones[n] = new THREE.Bone(); b.name = n; b.position.y = n === 'hips' ? 0.9 : 0.12; (bones[tree[n]] || root).add(b); }
  const body = new THREE.Mesh(new THREE.BoxGeometry()); body.skeleton = { update() {} }; body.isSkinnedMesh = true; root.add(body);
  return { id, root, bones, body, setAlpha() {}, entry: null, u: new Proxy({}, { get: (o, k) => o[k] ||= { value: new THREE.Color() } }), anim: { play() {}, first: false, jolt: 0 }, update() {}, dispose() { root.removeFromParent(); }, boneWorld(n, v = new THREE.Vector3()) { bones[n].updateWorldMatrix(true, false); return v.setFromMatrixPosition(bones[n].matrixWorld); } };
}
for (const [id, s] of Object.entries(S)) test(`cena: ${id}`, () => {
  const B = s.body.keys instanceof Function ? s.body : s.body.keys; up(B.map(k => k[0]), id); for (const [t, p] of B) for (const [k, v] of Object.entries(p)) { assert.ok(KEYS.has(k), `${id}: osso ${k} em ${t}`); if (k === 'ease') assert.ok(EASES.includes(v), `${id}: ${v}`); else assert.ok(v.length === 3 && num(v), `${id}: ${k} em ${t}`); }
  up(s.shots.map(k => k.t), id); assert.equal(s.shots[0].t, 0); for (const c of s.shots) { assert.ok(num([c.p, c.l, c.q || [0], c.m || [0]]) && c.f > 20 && c.f < 80, `${id}: plano em ${c.t}`); if (c.on && c.on !== 'root') assert.ok(Object.values(BONES).includes(c.on), `${id}: ${c.on}`); } assert.ok(s.time - s.shots.at(-1).t >= 1, `${id}: o último plano dura pouco`);
  if (s.path) up(s.path.map(k => k[0]), id); assert.ok(s.beats.every(b => b[0] >= 0 && b[0] < s.time), `${id}: algo marcado depois do fim`);
  for (const quiet of [false, true]) {
    const screen = { r: { getPixelRatio: () => 1 }, g: { shadows: 0 } }, st = new Stage(screen, id, s, actor(id), { quiet }); let still = 0, real = 0, finite = true; st.onStill = () => still++;
    while (!st.done && real < 30) { st.update(1 / 30, 1280, 720); real += 1 / 30; const c = st.camera; finite &&= [...c.position.toArray(), ...c.quaternion.toArray(), ...st.p.toArray()].every(Number.isFinite); } assert.ok(finite, `${id}: câmera ou corpo sem posição`);
    assert.equal(still, 1); assert.ok(st.done && real < 14, `${id}: durou ${real.toFixed(1)} s`); assert.ok(real + 1.9 + 5 < CONFIG.phase.ended); st.scene.traverse(o => assert.ok([...o.position.toArray(), ...o.scale.toArray()].every(Number.isFinite), `${id}: ${o.type} ${o.geometry?.type} sem posição`)); st.dispose();
  }
});
