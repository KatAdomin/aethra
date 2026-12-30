// Escolha da batalha: quem confirma aparece na ordem em que confirmou, os bots escolhem livres e a luta começa quando todos estão prontos.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Match } from '../shared/sim/match.js'; import { CHARACTER_IDS } from '../shared/characters/index.js'; import { loadMap } from '../shared/maps/index.js'; import { CONFIG } from '../shared/config.js';
import { tiles } from '../client/src/select.js'; import { stats } from '../client/src/dom.js';
await loadMap('map01'); const make = (o = {}) => new Match({ seed: 9, config: { phase: { select: 60, ended: 3 }, ...o } }), run = (m, s) => { for (let i = 0; i < s * CONFIG.tick; i++) m.step(); }, turn = (m, p) => m.roster().find(r => r.id === p.id).c;

test('quem confirma ganha a posição, uma vez só', () => {
  const m = make({ fillWithBots: false }), a = m.addPlayer({ name: 'A', team: 0, hero: 'character01' }), b = m.addPlayer({ name: 'B', team: 0, hero: 'character02' }); assert.equal(turn(m, a), undefined);
  assert.ok(m.choose(b.id)); assert.ok(m.choose(a.id)); assert.ok(!m.choose(b.id), 'já tinha confirmado'); assert.ok(!m.choose(99)); assert.deepEqual([turn(m, b), turn(m, a)], [1, 2]);
  assert.ok(m.setHero(b.id, 'character05')); assert.equal(turn(m, b), 1, 'trocar depois não perde o lugar');
});
test('bots confirmam sozinhos, cada um no seu tempo', () => {
  const m = make(); m.addPlayer({ name: 'A', team: 0 }); m.fillBots(); const bots = () => m.roster().filter(r => r.bot && r.c).length; assert.equal(bots(), 0); run(m, 2); assert.ok(bots() > 0 && bots() < 7, `${bots()} de 7`); run(m, 3); assert.equal(bots(), 7); assert.equal(m.phase, 'select');
});
test('o bot da equipe cede o personagem para a pessoa; o do inimigo não', () => {
  const m = make({ allowDuplicateHeroes: true }), a = m.addPlayer({ name: 'A', team: 0, hero: 'character01' }), ally = m.addPlayer({ name: 'x', bot: true, team: 0, hero: 'character02' }), foe = m.addPlayer({ name: 'y', bot: true, team: 1, hero: 'character02' });
  m.setHero(a.id, 'character02'); assert.equal(ally.hero, 'character02', 'só olhando não tira de ninguém'); m.choose(a.id); assert.notEqual(ally.hero, 'character02'); assert.equal(foe.hero, 'character02'); const next = ally.hero; m.setHero(a.id, next); assert.notEqual(ally.hero, next, 'vale também para a troca depois de confirmar');
});
test('todos prontos: a luta começa logo, com todo mundo em cena', () => {
  const m = make(), a = m.addPlayer({ name: 'A', team: 0 }); m.choose(a.id); m.hurry(); assert.equal(m.players.size, 8); run(m, 1.4); assert.equal(m.phase, 'select'); assert.ok(m.roster().every(r => r.c)); run(m, 1.3); assert.equal(m.phase, 'play');
});
test('tempo esgotado: começa sem confirmação, sem repetir personagem de pessoa com bot', () => {
  const m = make({ phase: { select: 5, ended: 3 } }), a = m.addPlayer({ name: 'A', team: 0, hero: 'character07' }); run(m, 5.1); assert.equal(m.phase, 'play'); assert.equal(m.team(0).filter(p => p.hero === a.hero).length, 1); assert.ok(!a.turn); assert.ok(!m.choose(a.id), 'depois de começar não vale');
});
test('a rodada seguinte zera a ordem', () => {
  const m = make({ phase: { select: 0.3, ended: 0.2 } }); m.addPlayer({ name: 'A', team: 0 }); run(m, 0.5); m.finish(0); m.cfg = { ...m.cfg, phase: { select: 60, ended: 0.2 } }; run(m, 0.4); assert.equal(m.phase, 'select'); assert.ok(m.roster().every(r => !r.c)); run(m, 5); assert.equal(m.roster().filter(r => r.c).length, 7);
});
test('na Ranqueada quem manda é o Draft', () => { const m = make(), a = m.addPlayer({ name: 'A', team: 0 }); m.beginDraft(); assert.ok(!m.choose(a.id)); m.hurry(); run(m, 3); assert.equal(m.phase, 'select'); assert.ok(m.roster().every(r => !r.c)); });
test('fichas: todos os personagens, com o sorteio bem no meio da fileira de baixo', () => {
  const h = tiles('character01', () => ({})), cols = +/--cols:(\d+)/.exec(h)[1], cells = [...h.matchAll(/<i><\/i>|class="card [lrm][^>]*?(data-h="(\w+)"|data-any)/g)].map(x => x[2] || (x[1] ? '?' : '')); assert.equal(cols % 2, 1); assert.equal(cells.filter(c => c && c !== '?').length, CHARACTER_IDS.length); assert.equal(new Set(cells.filter(Boolean)).size, CHARACTER_IDS.length + 1); assert.equal(cells.indexOf('?'), cols + (cols >> 1));
});
test('plaqueta tem quatro números para todos', () => { for (const id of CHARACTER_IDS) { const s = stats(id); assert.equal(s.length, 4); assert.ok(s.every(([, , v]) => /^\d+([,.]\d+)?( m)?$/.test(String(v))), id + JSON.stringify(s)); } });
test('a marca da equipe nas fichas não pega o estilo de outra peça da interface', async () => {
  const { readFileSync } = await import('node:fs'), read = f => readFileSync(new URL(`../client/${f}`, import.meta.url), 'utf8'), cls = /toggle\('(\w+)', !!p && !p\.me\)/.exec(read('src/select.js'))[1];
  const uses = [...(read('style.css') + read('lobby.css')).matchAll(new RegExp(`[^{},\\s]*(?: [^{},]*)?\\.${cls}\\b`, 'g'))].map(m => m[0]); assert.ok(uses.length); for (const u of uses) assert.match(u, /\.tiles \.card/, u);
});
test('telas de carregamento: o sorteio da abertura, os arquivos e o enquadramento batem com o total', async () => {
  const { readFileSync, readdirSync } = await import('node:fs'), at = f => new URL(`../client/${f}`, import.meta.url), n = +/ARTS = (\d+)/.exec(readFileSync(at('src/loading.js'), 'utf8'))[1], html = readFileSync(at('index.html'), 'utf8'), css = readFileSync(at('style.css'), 'utf8');
  assert.equal(readdirSync(at('assets/loading/')).filter(f => /^screen\d\d\.webp$/.test(f)).length, n); assert.equal(+/Math\.random\(\)\*(\d+)/.exec(html)[1], n); assert.equal(+/n=n%(\d+)\+1/.exec(html)[1], n); for (let i = 1; i <= n; i++) assert.ok(css.includes(`.a${i}{object-position`), `a${i}`);
});
test('cada número da plaqueta tem um símbolo próprio, que não some em tela pequena', async () => {
  const { readFileSync } = await import('node:fs'), { icon } = await import('../client/src/icons.js'), L = stats('character01').map(s => s[1]); assert.equal(new Set(L).size, 4); for (const i of L) assert.match(icon(i), /<path/, i);
  const css = readFileSync(new URL('../client/lobby.css', import.meta.url), 'utf8'), last = [...css.matchAll(/\.sheetlet dt(?: svg)?\{display:(\w+)/g)].map(m => m[1]); assert.deepEqual(last.slice(-2), ['block', 'block']);
});
