// Cosméticos: catálogo com desenho de verdade, regras do inventário, gravação na conta e o que os outros jogadores recebem.
import { read, write } from './wire.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import path from 'node:path'; import { mkdtempSync, existsSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import WebSocket from 'ws';
import { CATEGORIES, ITEMS, SLOTS, SLOT_IDS, claim, wear, grant, owns, getItem, lookOf, publicLook, emptyBag, modelOf, titleOf, purchase, priceOf, inSet, RARITIES, RARITY_IDS, SETS } from '../shared/cosmetics.js'; import { CHARACTERS, CHARACTER_IDS, displayName } from '../shared/characters/index.js';
import { STAGES, emptyHonor } from '../shared/honor.js'; import { giftsOf } from '../shared/formation.js'; import { PROTOCOL } from '../shared/config.js'; import { Match } from '../shared/sim/match.js'; import { loadAll } from '../shared/maps/index.js'; import { DRAWN } from '../client/src/cosmetics/index.js'; import { EXTRAS } from '../client/src/animations/extras.js'; import { BONES } from '../client/src/animator.js';
await loadAll();

test('catálogo: cada item tem espaço, texto, desenho e imagem; nenhum mexe em atributos', () => {
  const cats = CATEGORIES.map(c => c.id); assert.equal(new Set(ITEMS.map(i => i.id)).size, ITEMS.length); for (const s of SLOT_IDS) assert.ok(cats.includes(SLOTS[s].category));
  for (const i of ITEMS) {
    assert.equal(SLOTS[i.slot].category, i.category); assert.ok(i.name && i.desc); assert.ok(['starter', 'free', 'gems', 'reward', 'pass', 'form'].includes(i.by)); assert.deepEqual(Object.keys(i).filter(k => !['id', 'slot', 'category', 'name', 'desc', 'by', 'how', 'goal', 'character', 'rarity', 'set', 'season', 'of'].includes(k)), []);
    if (i.slot === 'skin') assert.ok(CHARACTERS[i.character]); else if (i.slot !== 'title') assert.ok(DRAWN.includes(i.id) || EXTRAS[i.id], `sem desenho: ${i.id}`);
    assert.equal(i.by === 'reward', !!(i.how && i.goal), i.id); if (i.slot !== 'skin' && !SLOTS[i.slot].shared) assert.ok(existsSync(new URL(`../client/assets/cosmetics/${i.id}.webp`, import.meta.url)), `sem imagem: ${i.id}`);
  }
  for (const id of [...DRAWN, ...Object.keys(EXTRAS)]) assert.ok(getItem(id), `fora do catálogo: ${id}`); for (const id of CHARACTER_IDS) assert.equal(ITEMS.filter(i => i.character === id && i.slot === 'skin' && i.by === 'starter').length, 1);
  for (const [id, c] of Object.entries(EXTRAS)) { let t = -1; for (const [k, p] of c.keys) { assert.ok(k > t, id); t = k; for (const b in p) assert.ok(b === 'ease' || b === 'pos' || BONES[b], `${id} ${b}`); } }
});
test('skins: cada uma tem modelo e retrato, com os mesmos ossos do original, e só serve no próprio personagem', () => {
  const file = (at, ext) => new URL(`../client/assets/${at}.${ext}`, import.meta.url), bones = at => { const b = readFileSync(file(at, 'glb')); assert.equal(b.toString('latin1', 0, 4), 'glTF'); const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))); return j.skins[0].joints.map(n => j.nodes[n].name); };
  const L = ITEMS.filter(i => i.slot === 'skin' && i.by !== 'starter'); assert.equal(L.length, 54);
  for (const i of L) {
    const at = modelOf(i.character, i.id), other = CHARACTER_IDS.find(c => c !== i.character); assert.equal(at, `skins/${i.id.slice(5)}`); assert.ok(existsSync(file(at, 'webp')), `sem retrato: ${i.id}`); assert.deepEqual(bones(at), bones(modelOf(i.character)));
    assert.equal(titleOf(i), `${displayName(i.character)} ${i.name}`); assert.equal(modelOf(other, i.id), modelOf(other)); const b = emptyBag(); assert.match(wear(b, i.character, 'skin', i.id), /inventário/); assert.match(claim(b, i.id), i.by === 'pass' ? /recompensa/ : /diamantes/); assert.ok(grant(b, i.id)); assert.equal(typeof wear(b, other, 'skin', i.id), 'string'); assert.equal(wear(b, i.character, 'skin', i.id), null); assert.deepEqual(publicLook(b, i.character), { skin: i.id }); assert.deepEqual(publicLook(b, other), {});
  }
  for (const id of CHARACTER_IDS) for (const x of [undefined, null, `skin.${id}`, 'skin.que.saiu', '__proto__']) assert.equal(modelOf(id, x), `characters/${CHARACTERS[id].model}`);
});
test('raridades e conjuntos: toda skin da Loja tem os dois, e só elas custam diamantes', () => {
  const L = ITEMS.filter(i => i.by === 'gems'); assert.deepEqual(L.map(i => i.id), ITEMS.filter(i => i.slot === 'skin' && !['starter', 'pass'].includes(i.by)).map(i => i.id)); assert.ok(ITEMS.every(i => i.by === 'gems' ? RARITIES[i.rarity] && SETS.some(s => s.id === i.set) : !i.set && priceOf(i) === 0 && !!i.rarity === (i.by === 'pass' && i.slot === 'skin')));
  assert.deepEqual(RARITY_IDS.map(r => RARITIES[r].price).sort((a, b) => a - b), RARITY_IDS.map(r => RARITIES[r].price), 'quanto mais rara, mais cara'); for (const r of RARITY_IDS) assert.ok(L.some(i => i.rarity === r)); for (const s of SETS) assert.ok(inSet(s.id).length > 1, s.id); assert.equal(SETS.flatMap(s => inSet(s.id)).length, L.length);
  const road = STAGES.reduce((n, s) => n + (s.gems || 0), 0), free = new Set(CHARACTER_IDS.map(id => giftsOf(id, 1000)[0]).filter(Boolean)), all = L.reduce((n, i) => n + (free.has(i) ? 0 : priceOf(i)), 0);   // a primeira rara de cada um sai de graça na Formação
  assert.ok(all <= road, `fora as raras da Formação, as skins custam ${all} e o Caminho da honra inteiro dá ${road}`);
});
test('comprar com diamantes: cobra uma vez, recusa sem saldo e não mexe no resto', () => {
  const a = { ...emptyBag(), honor: { ...emptyHonor(), gems: 9, coins: 5000 } }, id = 'skin.character06.casual'; assert.match(purchase(a, id), /Falta/); assert.deepEqual([a.items, a.honor.gems], [{}, 9]);
  a.honor.gems = 25; assert.equal(purchase(a, id, 7), null); assert.deepEqual([a.items, a.honor.gems, a.honor.coins], [{ [id]: 7 }, 15, 5000]); assert.match(purchase(a, id), /já tem/); assert.equal(a.honor.gems, 15); assert.equal(wear(a, 'character06', 'skin', id), null);
  for (const x of ['trail.sole', 'icon.sun', 'icon.comet', 'skin.character01', 'nada', '__proto__', { x: 1 }, null, undefined]) assert.equal(typeof purchase(a, x), 'string', String(x)); assert.equal(a.honor.gems, 15);
});
test('regras: pegar, usar, tirar e recusar', () => {
  const b = emptyBag(); assert.match(wear(b, 'character01', 'trail', 'trail.sole'), /inventário/); assert.equal(claim(b, 'trail.sole', 5), null); assert.equal(claim(b, 'trail.sole', 9), null); assert.equal(b.items['trail.sole'], 5);
  assert.equal(wear(b, 'character01', 'trail', 'trail.sole'), null); assert.deepEqual(lookOf(b, 'character01'), { trail: 'trail.sole' }); assert.deepEqual(lookOf(b, 'character02'), {});
  claim(b, 'aim.dot'); assert.equal(wear(b, 'character01', 'aim', 'aim.dot'), null); assert.equal(lookOf(b, 'character07').aim, 'aim.dot'); assert.equal(publicLook(b, 'character01').aim, undefined, 'a mira é só de quem usa');
  for (const a of [['character01', 'arrival', 'trail.sole'], ['character99', 'trail', 'trail.sole'], ['__proto__', 'trail', 'trail.sole'], ['character01', '__proto__', 'trail.sole'], ['character01', 'trail', '__proto__'], ['character01', 'trail', undefined], ['character01', 'trail', {}], ['character02', 'skin', 'skin.character01'], [null, null, null]]) assert.equal(typeof wear(b, ...a), 'string', String(a));
  assert.equal(wear(b, 'character01', 'trail', null), null); assert.deepEqual(b.looks, { all: { aim: 'aim.dot' } }); assert.equal(typeof claim(b, 'nada'), 'string'); assert.equal(typeof claim(b, { x: 1 }), 'string');
  b.looks.character03 = { trail: 'item.que.saiu', finish: 'finish.shards' }; assert.deepEqual(publicLook(b, 'character03'), {}, 'item retirado do jogo ou fora do inventário não aparece');
});
test('recompensa: a Loja recusa, o servidor entrega', () => {
  const i = getItem('gesture.bow'), was = i.by; i.by = 'reward'; try { const b = emptyBag(); assert.match(claim(b, i.id), /recompensa/); assert.ok(!owns(b, i)); assert.ok(grant(b, i.id)); assert.ok(!grant(b, i.id)); assert.ok(owns(b, i)); assert.equal(wear(b, 'character05', 'gesture', i.id), null); } finally { i.by = was; }
});
test('na partida: aparência na lista de jogadores, por personagem, e nenhum efeito na simulação', () => {
  const b = emptyBag(); claim(b, 'trail.paw'); wear(b, 'character02', 'trail', 'trail.paw');
  const run = look => { const m = new Match({ mode: 'altar', seed: 7 }), p = m.addPlayer({ name: 'A', hero: 'character02', team: 0, look }); m.phaseT = 0; for (let i = 0; i < 1500; i++) m.step(); return { m, p }; }, A = run(h => publicLook(b, h)), B = run(null);
  assert.deepEqual(A.m.roster()[0].l, { trail: 'trail.paw' }); assert.equal(B.m.roster()[0].l, undefined); assert.ok(A.m.roster().slice(1).every(p => p.l === undefined), 'bots não usam cosméticos'); assert.deepEqual(A.m.sharedSnapshot(), B.m.sharedSnapshot());
  A.m.setHero(A.p.id, 'character03'); if (A.p.hero === 'character03') assert.deepEqual(A.m.roster()[0].l, {});
});
test('gesto: tem intervalo e não sai morto, atordoado nem no meio de uma habilidade', () => {
  const m = new Match({ mode: 'training', seed: 1 }), p = m.addPlayer({ name: 'A', hero: 'character01', team: 0 }); for (let i = 0; i < 90; i++) m.step(); if (m.phase === 'select') { m.phaseT = 0; m.step(); } m.takeEvents();
  assert.ok(m.gesture(p.id)); assert.deepEqual(m.takeEvents().at(-1), ['gesture', p.id]); assert.ok(!m.gesture(p.id)); for (let i = 0; i < 100; i++) m.step(); p.stun = 1; assert.ok(!m.gesture(p.id)); p.stun = 0; p.dead = 2; assert.ok(!m.gesture(p.id)); p.dead = 0; p.cast = { ab: p.def.abilities[1], i: 2, t: 1 }; assert.ok(!m.gesture(p.id)); p.cast = null; assert.ok(m.gesture(p.id)); assert.ok(!m.gesture(999));
});

const PORT = 25000 + Math.floor(Math.random() * 2000), DIR = mkdtempSync(path.join(tmpdir(), 'arena-')), until = async (f, ms = 5000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('esperou demais: ' + f); await new Promise(r => setTimeout(r, 15)); } };
async function server() { const p = spawn(process.execPath, [path.join(import.meta.dirname, '../server/index.js')], { env: { ...process.env, PORT, DATA_DIR: DIR }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => p.stdout.once('data', r)); return { p, stop: () => new Promise(r => { p.once('exit', r); p.kill('SIGTERM'); }) }; }
async function open(first) { const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { ws, got: {}, ev: [], send: m => ws.send(write(m)) }; ws.on('message', d => { const m = read(d); c.got[m.t] = m; if (m.r) c.r = m.r; if (m.ev) c.ev.push(...m.ev); }); await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); c.send(first); return c; }
const hello = async m => { const c = await open({ t: 'hello', v: PROTOCOL, ...m }); await until(() => c.got.hello); return c; }, ask = async (c, m) => { c.got.me = c.got.error = null; c.send({ t: 'bag', ...m }); await until(() => c.got.me || c.got.error); return c.got.me?.me || c.got.error.msg; };

test('servidor: confere, grava, mostra para os outros e sobrevive ao reinício', async t => {
  let s = await server(); t.after(() => s.p.kill()); const a = await hello({ name: 'Ana', hero: 'character02' }), token = a.got.hello.token; assert.deepEqual([a.got.hello.me.items, a.got.hello.me.looks], [{}, {}]);
  assert.match(await ask(a, { do: 'wear', hero: 'character02', slot: 'trail', id: 'trail.flower' }), /inventário/); assert.match(await ask(a, { do: 'claim', id: 'skin.inventada' }), /não existe/); assert.equal(typeof await ask(a, { do: 'grant', id: 'trail.flower' }), 'string', 'o navegador não entrega itens a si mesmo');
  assert.ok((await ask(a, { do: 'claim', id: 'trail.flower' })).items['trail.flower'] > 0); assert.deepEqual((await ask(a, { do: 'wear', hero: 'character02', slot: 'trail', id: 'trail.flower' })).looks, { character02: { trail: 'trail.flower' } });
  assert.match(await ask(a, { do: 'gems', id: 'skin.character02.casual' }), /Faltam 10/); assert.match(await ask(a, { do: 'claim', id: 'skin.character02.casual' }), /custa 10/);
  a.send({ t: 'me', items: { 'trail.sole': 1 }, looks: { character02: {} } }); a.got.me = null; await until(() => a.got.me); assert.deepEqual(Object.keys(a.got.me.me.items), ['trail.flower'], 'a mensagem de perfil não mexe no inventário');
  const g = await open({ t: 'join', mode: 'create', token, name: 'x' }); await until(() => g.got.welcome); g.send({ t: 'hero', id: 'character02' }); const o = await open({ t: 'join', mode: 'code', code: g.got.welcome.code, name: 'Visita' });
  await until(() => o.r?.find(p => p.name === 'Ana' && p.hero === 'character02')); assert.deepEqual(o.r.find(p => p.name === 'Ana').l, { trail: 'trail.flower' }); assert.equal(o.r.find(p => p.name === 'Visita').l, undefined);
  g.send({ t: 'ready' }); o.send({ t: 'gesture' }); await new Promise(r => setTimeout(r, 200)); assert.ok(!g.ev.some(e => e[0] === 'gesture'), 'sem gesto durante a escolha'); g.ws.close(); o.ws.close(); a.ws.close();
  await s.stop(); assert.ok(readFileSync(path.join(DIR, 'accounts.json'), 'utf8').includes('trail.flower')); const db = path.join(DIR, 'accounts.json'); writeFileSync(db, readFileSync(db, 'utf8').replace('"gems":0', '"gems":14')); s = await server(); const b = await hello({ token }); assert.deepEqual(b.got.hello.me.looks, { character02: { trail: 'trail.flower' } });
  const paid = await ask(b, { do: 'gems', id: 'skin.character02.casual' }); assert.equal(paid.honor.gems, 4); assert.ok(paid.items['skin.character02.casual'] > 0); assert.match(await ask(b, { do: 'gems', id: 'skin.character02.casual' }), /já tem/); assert.deepEqual((await ask(b, { do: 'wear', hero: 'character02', slot: 'skin', id: 'skin.character02.casual' })).looks.character02, { trail: 'trail.flower', skin: 'skin.character02.casual' }); b.ws.close();
});
test('modelos: tudo o que encosta no chão está preso à perna do mesmo lado', () => {
  for (const at of [...CHARACTER_IDS.map(id => modelOf(id)), ...ITEMS.filter(i => i.slot === 'skin' && i.by !== 'starter').map(i => modelOf(i.character, i.id))]) {
    const b = readFileSync(new URL(`../client/assets/${at}.glb`, import.meta.url)), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), names = j.skins[0].joints.map(k => j.nodes[k].name);
    const read = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = a.type === 'VEC3' ? 3 : 4, [z, f] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5126: [4, 'readFloatLE'] }[a.componentType], s = v.byteStride || z * k, o = 28 + n + (v.byteOffset || 0) + (a.byteOffset || 0); return q => Array.from({ length: k }, (_, c) => b[f](o + q * s + c * z)); };
    let bad = 0, all = 0; for (const { attributes: A } of j.meshes.flatMap(m => m.primitives)) {
      const P = read(A.POSITION), J = read(A.JOINTS_0), W = read(A.WEIGHTS_0), N = j.accessors[A.POSITION].count; for (let q = 0; q < N; q++) { const p = P(q); if (p[1] > 0.05 || Math.abs(p[0]) < 0.06) continue; const w = W(q), bone = names[J(q)[w.indexOf(Math.max(...w))]]; all++; if (/^(foot|lowerLeg)[LR]$/.test(bone) && (bone.at(-1) === 'L') !== p[0] > 0) bad++; }
    } assert.ok(all > 20 && bad / all < 0.02, `${at}: ${bad} de ${all} pontos presos ao pé errado`);
  }
});
