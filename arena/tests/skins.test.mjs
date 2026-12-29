// Efeitos próprios das skins, da raridade Rara para cima.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../client/lib/three.module.min.js'; import { ITEMS, getItem } from '../shared/cosmetics.js'; import { CHARACTERS } from '../shared/characters/index.js';
import { NEEDS, THEMES, extra, themeOf } from '../client/src/effects/skins.js'; import { Ink, hex, hsl, paint, wear, worn } from '../client/src/effects/ink.js'; import { Flakes, FLAKES } from '../client/src/cosmetics/flakes.js'; import { Effects } from '../client/src/fx.js';

test('toda skin Rara, Épica ou Lendária tem efeito próprio, e as comuns não têm', () => { assert.ok(NEEDS.length >= 16); assert.deepEqual(Object.keys(THEMES).sort(), [...NEEDS].sort()); for (const i of ITEMS) if (i.slot === 'skin' && !NEEDS.includes(i.id)) assert.equal(themeOf(i.id), null, i.id); assert.equal(themeOf(null), null); });
test('nenhum tema repete o de outra skin nem as cores do personagem', () => {
  const T = Object.values(THEMES); for (const k of ['name', 'note', 'main']) assert.equal(new Set(T.map(t => t[k])).size, T.length, k); assert.equal(new Set(T.map(t => String(t.ult))).size, T.length);
  for (const t of T) { const c = CHARACTERS[t.hero].colors; assert.notEqual(t.main, c.main, t.id); assert.notEqual(t.ink.of(c.main), c.main, t.id); assert.ok(t.name && t.note.length < 110, t.id); }
});
test('raridade maior, efeito maior: épicas mudam o rastro do tiro e lendárias deixam marca ao correr', () => { for (const t of Object.values(THEMES)) { const r = getItem(t.id).rarity; if (r === 'epic' || r === 'legendary') assert.ok(t.trail, t.id); assert.equal(!!t.step, r === 'legendary', t.id); } });
test('a tinta troca o tom, mas mantém claro o que é claro e escuro o que é escuro', () => {
  const ink = THEMES['skin.character40.monk'].ink, C = CHARACTERS.character40.colors; assert.equal(ink.of(C.main), '#ffd070'); assert.equal(ink.of(0xb58cff), '#ffd070'); assert.ok(hsl(ink.of('#ffffff'))[2] > 0.85); assert.ok(hsl(ink.of('#0a0410'))[2] < 0.2); for (const c of ['#ff0000', '#12ab9c', '#808080']) assert.equal(hex(hsl(c)), c);
  assert.equal(paint(C.main), C.main); wear(ink, () => { assert.equal(paint(C.main), '#ffd070'); wear(null, () => assert.equal(paint(C.main), C.main)); assert.equal(worn(), ink); }); assert.throws(() => wear(ink, () => { throw new Error('x'); })); assert.equal(worn(), null); assert.ok(ink instanceof Ink);
});
const body = (hero, skin) => ({ skin, id: hero, def: CHARACTERS[hero], root: new THREE.Group(), bones: {} });
for (const id of NEEDS) test(`${id}: ataque, acerto, habilidade e suprema rodam até o fim e não deixam nada na cena`, () => {
  const scene = new THREE.Scene(), fx = new Effects(scene), t = THEMES[id], ch = body(t.hero, id); scene.add(ch.root); fx.camera = new THREE.PerspectiveCamera(); for (let i = 0; i < 2; i++) fx.update(1 / 60, 600); const base = scene.children.length;
  extra.cast(fx, t, ch, 0); assert.equal(fx.list.length, 0, 'ataque básico não enche a tela'); extra.cast(fx, t, ch, 2); extra.hit(fx, t, new THREE.Vector3(0, 1, 0), false); extra.hit(fx, t, new THREE.Vector3(0, 1, 0), true); extra.trail(fx, t, { p: new THREE.Vector3(), v: new THREE.Vector3(1, 0, 0) }); extra.step(fx, t, new THREE.Vector3()); extra.cast(fx, t, ch, 4);
  assert.ok(fx.list.length > 0); for (let i = 0; i < 60 * 6; i++) fx.update(1 / 60, 600); assert.equal(fx.list.length, 0); const pools = scene.children.length - base; assert.ok(pools <= 6, `sobraram ${pools}`); assert.equal(worn(), null);
});
test('o efeito que começou com a skin continua com ela, e o do lado não muda', () => {
  const fx = new Effects(new THREE.Scene()), seen = [], ink = THEMES['skin.character26.gala'].ink, own = CHARACTERS.character26.colors.main, e = () => ({ t: 0, life: 1, fn: () => seen.push(paint(own)) }); wear(ink, () => fx.list.push(e())); fx.list.push(e()); fx.update(1 / 60, 600); fx.update(1 / 60, 600);
  assert.deepEqual(seen, ['#ff4a5e', own, '#ff4a5e', own]);
});
test('todas as formas de partícula existem', () => { for (const k of FLAKES) assert.doesNotThrow(() => new Flakes(new THREE.Scene(), k), k); });
