import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { OPTIONS, OPTION_IDS, PRESETS, PRESET_IDS, SHADOWS, DISTANCE, TEXTURES, DENSITY, fromPreset, fixGraphics, matchPreset, scaleFor, AutoScale } from '../client/src/graphics/levels.js';
import { CONTROLS, CONTROL_IDS, DEFAULTS, fixTouch, spot, center, anchor } from '../client/src/touch/layout.js';

test('cada predefinição define todas as opções, e nenhuma pede menos que a anterior', () => {
  let was = null; for (const id of PRESET_IDS) { const p = PRESETS[id]; for (const k of OPTION_IDS) { assert.ok(OPTIONS[k].values[p[k]], `${id}.${k}`); if (was) assert.ok(p[k] >= was[k], `${id}.${k}`); } if (was) assert.ok(p.px > was.px); was = p; }
  assert.equal(SHADOWS.length, OPTIONS.shadows.values.length); assert.equal(DISTANCE.length, OPTIONS.distance.values.length); assert.equal(TEXTURES.length, OPTIONS.textures.values.length); assert.equal(DENSITY.length, OPTIONS.particles.values.length);
});
test('a resolução da predefinição respeita a tela do aparelho', () => { assert.equal(scaleFor(1.5, 1), 1); assert.equal(scaleFor(1.5, 3), 0.5); assert.equal(scaleFor(0.8, 4), 0.25); assert.equal(fromPreset('medium', 2).scale, 0.75); });
test('opção antiga de qualidade, padrão por aparelho e dados com defeito', () => {
  assert.equal(fixGraphics(undefined, { quality: 0 }).preset, 'verylow'); assert.equal(fixGraphics(undefined, { quality: 2 }).preset, 'high'); assert.equal(fixGraphics(undefined, { touch: true }).preset, 'medium'); assert.equal(fixGraphics(undefined, {}).preset, 'high');
  const g = fixGraphics({ preset: 'custom', shadows: 99, aa: 1, scale: 7, reflections: 'x', fps: 1, auto: false }, { dpr: 2 }); assert.equal(g.aa, 1); assert.equal(g.shadows, PRESETS.high.shadows); assert.equal(g.scale, 1); assert.equal(g.fps, true); assert.equal(g.auto, false);
  for (const bad of [null, 5, 'x', [], {}]) assert.ok(PRESETS[fixGraphics(bad).preset]);
});
test('mudar uma opção vira Personalizada, e voltar reconhece a predefinição', () => { const g = fromPreset('high', 2); assert.equal(matchPreset(g, 2), 'high'); g.shadows = 0; assert.equal(matchPreset(g, 2), 'custom'); g.shadows = PRESETS.high.shadows; assert.equal(matchPreset(g, 2), 'high'); });

/** Aparelho de mentira: fps conforme a resolução. */
const run = (a, seconds, fps) => { for (let t = 0; t < seconds;) { const dt = 1 / fps(a.k); a.tick(dt); t += dt; } return a.k; };
test('resolução automática: baixa quando pesa, para onde fica fluido e volta quando sobra', () => {
  const a = new AutoScale(); assert.equal(run(a, 20, () => 60), 1); const k = run(a, 40, k => Math.min(60, 36 / k)); assert.ok(k < 1 && k >= 0.5 && 36 / k >= 45, String(k)); assert.equal(run(a, 400, () => 60), 1);
  let moves = 0, was = a.k; for (let t = 0; t < 300;) { const dt = 1 / Math.min(60, 50 / a.k ** 2 * 0.8); a.tick(dt); t += dt; if (a.k !== was) { moves++; was = a.k; } } assert.ok(moves < 16, `trocou ${moves} vezes`);
});
test('resolução automática: também age quando está quase parado, e ignora a volta de uma aba escondida', () => { const a = new AutoScale(); run(a, 12, k => 3 / k ** 2); assert.ok(a.k <= 0.6, String(a.k)); const b = new AutoScale(); for (let i = 0; i < 20; i++) { b.tick(5); run(b, 3, () => 60); } assert.equal(b.k, 1); });
test('resolução automática: aparelho travado em 30 quadros fica com a imagem inteira', () => { const a = new AutoScale(); let low = 0, n = 0; for (let t = 0; t < 120; t += 1 / 30) { a.tick(1 / 30); n++; if (a.k < 1) low++; } assert.equal(a.k, 1); assert.ok(low / n < 0.15, String(low / n)); });

const phones = [['iPhone deitado', { w: 844, h: 390, l: 47, r: 47, t: 0, b: 21 }], ['pequeno deitado', { w: 568, h: 320 }], ['iPhone em pé', { w: 390, h: 844, t: 47, b: 34 }], ['pequeno em pé', { w: 320, h: 568 }]];
test('controles padrão: cabem, não se cobrem e têm tamanho de dedo', () => {
  for (const [name, box] of phones) { const o = box.h > box.w ? 'port' : 'land', c = CONTROL_IDS.map(id => ({ id, ...center(DEFAULTS[o][id], id, box), r: CONTROLS[id].size / 2 }));
    for (const a of c) { assert.ok(CONTROLS[a.id].size >= 44); assert.ok(a.x - a.r >= (box.l || 0) && a.x + a.r <= box.w - (box.r || 0) && a.y + a.r <= box.h - (box.b || 0), `${name}: ${a.id}`); for (const b of c) if (a.id < b.id) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `${name}: ${a.id} sobre ${b.id}`); } }
});
test('mover um controle guarda a distância até a borda certa', () => {
  const box = phones[0][1], big = { w: 1180, h: 820 }; for (const id of CONTROL_IDS) { const p = DEFAULTS.land[id], c = center(p, id, box), q = center({ ...p, ...anchor(c.x, c.y, box) }, id, box); assert.deepEqual(q, c, id); }
  const q = { ...anchor(700, 300, box), s: 1, o: 1 }, c = center(q, 'fire', big); assert.equal(big.w - c.x, box.w - box.r - 700); const far = center({ h: 'l', x: 3000, v: 't', y: 3000, s: 1.8, o: 1 }, 'fire', box); assert.ok(far.x + 79 <= box.w - box.r && far.y + 79 <= box.h - box.b);
});
test('configurações de controle guardadas com defeito não quebram a tela', () => {
  for (const bad of [undefined, null, 3, 'x', { use: 9, sets: 'a' }, { sets: [null, { land: { fire: null } }] }]) { const t = fixTouch(bad); assert.equal(t.use, 0); assert.equal(t.sets.length, 3); assert.deepEqual(spot(t.sets[1], 'land', 'fire'), DEFAULTS.land.fire); }
  const t = fixTouch({ use: 2, sets: [{}, {}, { port: { jump: { h: 'z', x: NaN, v: 't', y: 90, s: 50, o: 0, extra: 1 }, inventado: {} } }] }); assert.deepEqual(t.sets[2].port, { jump: { h: 'r', x: DEFAULTS.port.jump.x, v: 't', y: 90, s: 1.8, o: 0.15 } });
});
test('ícones do atalho: existem, têm o tamanho declarado e a página aponta para eles', () => {
  const at = new URL('../client/', import.meta.url), m = JSON.parse(fs.readFileSync(new URL('app.webmanifest', at))), html = fs.readFileSync(new URL('index.html', at), 'utf8'), size = f => { const b = fs.readFileSync(new URL(f, at)); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
  for (const i of m.icons) assert.equal(size(i.src), i.sizes); const apple = /apple-touch-icon" sizes="(\d+x\d+)" href="([^"]+)"/.exec(html); assert.equal(size(apple[2]), apple[1]); assert.equal(fs.readFileSync(new URL(apple[2], at))[25], 2, 'sem transparência: o iPhone pinta o fundo de preto');
});
