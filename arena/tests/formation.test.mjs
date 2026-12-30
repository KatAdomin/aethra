// Formação: honra de cada personagem, soma na conta, as cinco recompensas e a passagem das contas antigas.
import { read, write } from './wire.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import path from 'node:path'; import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import WebSocket from 'ws';
import { STEPS, TOP, collectForm, formOf, giftsOf, gradeOf, raresOf, readyAll, readyOf, shareOut, stepState, total } from '../shared/formation.js'; import { emptyHonor, fixHonor, settle } from '../shared/honor.js'; import { ITEMS, RARITIES, getItem, listed, owns, wear } from '../shared/cosmetics.js';
import { CHARACTERS, CHARACTER_IDS } from '../shared/characters/index.js'; import { FORMATION } from '../shared/formation-items.js'; import { CARDS, FRAMES } from '../client/src/cosmetics/badges.js'; import { PROTOCOL } from '../shared/config.js';
const g = (r, h, o) => ({ h, m: 'control', p: 'map01', r, t: 300, k: 5, x: 2, a: 1, dmg: 900, heal: 0, obj: 10, s: [1, 0], at: 1, ...o }), K = 'character31', Y = 'character02', conta = by => ({ items: {}, looks: {}, honor: fixHonor({ shared: 1, by }) });

test('o exemplo do Kashimo e do Yuuji: cada um guarda a sua, a sequência é da conta e o Caminho é a soma', () => {
  const h = emptyHonor(); for (const n of [20, 22, 24]) assert.equal(settle(h, g('w', K)).form.d, n); const r = settle(h, g('w', Y)); assert.deepEqual([r.hero, r.form.d, r.form.now], [Y, 26, 26]); assert.deepEqual([formOf(h, K).now, formOf(h, Y).now, h.now, h.top], [66, 26, 92, 92]);
  assert.equal(settle(h, g('l', Y)).honor, -10); assert.deepEqual([formOf(h, K).now, formOf(h, Y).now, h.now, h.run], [66, 16, 82, 0]); assert.equal(settle(h, g('l', 'character09')).honor, 0, 'perder com quem está em zero não tira dos outros'); assert.equal(h.now, 82); assert.equal(total(h), h.now);
});
test('uma recompensa a cada 200, na ordem pedida, uma vez só, e o que abriu não fecha', () => {
  assert.deepEqual(STEPS.map(s => [s.at, s.kind]), [[200, 'frame'], [400, 'card'], [600, 'arrival'], [800, 'finish'], [1000, 'skin']]); const a = conta({ [K]: { now: 195 } }); assert.match(collectForm(a, K, 200), /200 de honra/); assert.deepEqual(settle(a.honor, g('w', K)).form.open, [200]);
  settle(a.honor, g('l', K)); settle(a.honor, g('l', K)); assert.ok(formOf(a.honor, K).now < 200); assert.equal(stepState(a.honor, K, 200), 'ready'); assert.equal(collectForm(a, K, 200), ''); assert.ok(owns(a, getItem('frame.m31'))); assert.match(collectForm(a, K, 200), /já recebeu/);
  for (const x of [[Y, 200], [K, 300], [K, '200'], ['__proto__', 200], [null, null]]) assert.ok(collectForm(a, ...x), String(x)); assert.deepEqual(Object.keys(a.items), ['frame.m31']);
});
test('tudo de um personagem: moldura, perfil com título, surgimento, eliminação e a skin rara, prontos para usar', () => {
  const H = 'character01', a = conta({ [H]: { now: 1000 } }); assert.equal(gradeOf(formOf(a.honor, H)), 5); assert.equal(readyOf(a.honor, H), 5); for (const s of STEPS) assert.equal(collectForm(a, H, s.at), ''); assert.equal(readyAll(a.honor), 0);
  assert.deepEqual(Object.keys(a.items).sort(), ['arrival.m01', 'card.m01', 'finish.m01', 'frame.m01', 'skin.character01.fighter', 'title.m01']); for (const s of ['arrival', 'finish']) { assert.equal(wear(a, H, s, `${s}.m01`), null); assert.equal(typeof wear(a, Y, s, `${s}.m01`), 'string', 'só serve no dono'); }
  for (const s of ['frame', 'card', 'title']) assert.equal(wear(a, Y, s, `${s}.m01`), null, 'as peças de perfil servem com qualquer um');
});
test('skin rara: quem não tem uma espera sem perder, e quem já comprou recebe o preço em diamantes', () => {
  const none = CHARACTER_IDS.find(id => !raresOf(id).length), a = conta({ [none]: { now: TOP }, character09: { now: TOP } }); assert.equal(stepState(a.honor, none, TOP), 'soon'); assert.match(collectForm(a, none, TOP), /guardada/); assert.deepEqual(formOf(a.honor, none).got, []);
  for (const i of raresOf('character09')) a.items[i.id] = 1; assert.deepEqual(giftsOf('character09', TOP, a), []); assert.equal(collectForm(a, 'character09', TOP), ''); assert.equal(a.honor.gems, RARITIES.rare.price);
  const i = { id: 'skin.teste', slot: 'skin', character: none, rarity: 'rare', by: 'gems' }; ITEMS.push(i); try { assert.equal(stepState(a.honor, none, TOP), 'ready', 'a skin chegou: abre sozinha'); } finally { ITEMS.pop(); }
});
test('os 41 têm as peças, todas com nome diferente, desenho e imagem, e fora da Loja', () => {
  assert.deepEqual(Object.keys(FORMATION).sort(), [...CHARACTER_IDS].sort()); const L = ITEMS.filter(i => i.by === 'form'); assert.equal(L.length, 41 * 5); for (const s of ['frame', 'card', 'title', 'arrival', 'finish']) assert.equal(new Set(L.filter(i => i.slot === s).map(i => i.name)).size, 41, s);
  assert.equal(new Set(CHARACTER_IDS.map(id => FRAMES[`frame.m${id.slice(-2)}`])).size, 41); for (const id of CHARACTER_IDS) { const n = id.slice(-2); assert.ok(CARDS.includes(`card.m${n}`)); assert.ok(existsSync(new URL(`../client/assets/perfis/m${n}.webp`, import.meta.url)), CHARACTERS[id].name); }
  for (const i of L) { assert.ok(!listed(i, { items: {} })); assert.ok(listed(i, { items: { [i.id]: 1 } })); }
});
test('conta antiga: a honra é dividida pelas vitórias, uma vez só, sem mudar o total', () => {
  const h = fixHonor({ now: 140, top: 200 }); assert.equal(h.now, 140); shareOut(h, { heroes: { [K]: { w: 2 }, [Y]: { w: 1 }, character05: { w: 0 } } }); assert.deepEqual([formOf(h, K).now, formOf(h, Y).now, h.now, h.top, total(h)], [94, 46, 140, 200, 140]); const c = JSON.stringify(h); shareOut(h, { heroes: { [Y]: { w: 9 } } }); assert.equal(JSON.stringify(h), c);
  const s = fixHonor({ now: 50 }); shareOut(s, null); assert.deepEqual([s.old, s.now, total(s)], [50, 50, 50]); assert.deepEqual(fixHonor(JSON.parse(c)), h, 'gravar e ler não muda nada'); assert.deepEqual(fixHonor({ shared: 1, by: { [K]: { now: -4, top: 'x', got: [7] }, nada: { now: 9 } } }), emptyHonor());
});
test('servidor: entrega, grava, mostra no perfil e não aceita pedido inventado', async t => {
  const PORT = 29000 + Math.floor(Math.random() * 900), DIR = mkdtempSync(path.join(tmpdir(), 'arena-')), until = async f => { const t0 = Date.now(); while (!f()) { if (Date.now() - t0 > 5000) throw new Error('esperou demais: ' + f); await new Promise(r => setTimeout(r, 15)); } };
  const start = async () => { const p = spawn(process.execPath, [path.join(import.meta.dirname, '../server/index.js')], { env: { ...process.env, PORT, DATA_DIR: DIR }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => p.stdout.once('data', r)); return { p, stop: () => new Promise(r => { p.once('exit', r); p.kill('SIGTERM'); }) }; };
  const hello = async m => { const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { got: {}, send: x => ws.send(write(x)), close: () => ws.close() }; ws.on('message', d => { const x = read(d); c.got[x.t] = x; }); await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); c.send({ t: 'hello', v: PROTOCOL, ...m }); await until(() => c.got.hello); return c; };
  const ask = async (c, m) => { c.got.me = c.got.error = null; c.send({ t: 'bag', ...m }); await until(() => c.got.me || c.got.error); return c.got.me?.me || c.got.error.msg; };
  let s = await start(); t.after(() => s.p.kill()); const a = await hello({ name: 'Ana', hero: K }), { token } = a.got.hello, id = a.got.hello.me.id; assert.match(await ask(a, { do: 'form', hero: K, at: 200 }), /200 de honra/); a.close(); await s.stop();
  const file = path.join(DIR, 'accounts.json'), all = JSON.parse(readFileSync(file)), put = o => { if (!o || typeof o !== 'object') return; if (o.id === id && o.honor) o.honor = { ...emptyHonor(), by: { [K]: { now: 420, top: 420, got: [] } } }; else Object.values(o).forEach(put); }; put(all); writeFileSync(file, JSON.stringify(all)); s = await start();
  const b = await hello({ token }); assert.equal(b.got.hello.me.honor.now, 420); const m = await ask(b, { do: 'form', hero: K, at: 400 }); assert.ok(m.items['card.m31'] && m.items['title.m31']); assert.deepEqual(m.honor.by[K].got, [400]); for (const x of [{ hero: K, at: 400 }, { hero: K, at: 600 }, { hero: {}, at: 200 }, {}]) assert.equal(typeof await ask(b, { do: 'form', ...x }), 'string');
  const o = await hello({ name: 'Visita' }); o.send({ t: 'profile', id }); await until(() => o.got.profile); assert.deepEqual(o.got.profile.p.honor.by, { [K]: 420 }); b.close(); o.close(); await s.stop(); s = await start(); const c = await hello({ token }); assert.deepEqual(c.got.hello.me.honor.by[K], { now: 420, top: 420, got: [400] }); assert.ok(c.got.hello.me.items['card.m31']); c.close();
});
