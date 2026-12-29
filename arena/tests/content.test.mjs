// Todo personagem precisa estar completo: modelo, retrato, animações, sons, ícones e comportamentos.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
import { CHARACTERS, CHARACTER_IDS, ROLES } from '../shared/characters/index.js'; import { BEHAVIORS } from '../shared/sim/behaviors.js'; import { PASSIVE_KINDS } from '../shared/sim/passives.js'; import { MOBILITY } from '../shared/physics.js';
import { ANIMATIONS } from '../client/src/animations/index.js'; import { ICONS } from '../client/src/icons.js'; import { SOUND_KEYS } from '../client/src/audio.js';
const file = p => new URL(`../client/assets/characters/${p}`, import.meta.url);

for (const id of CHARACTER_IDS) test(`${id} está completo`, () => {
  const d = CHARACTERS[id]; assert.ok(ROLES[d.role]); assert.equal(d.abilities.length, 4); assert.equal(d.abilities.filter(a => a.ultimate).length, 1); assert.ok(d.abilities[3].ultimate, 'a suprema fica na quarta posição');
  for (const a of [d.primary, ...d.abilities]) { assert.ok(ICONS.includes(a.icon), `ícone ${a.icon}`); assert.ok(BEHAVIORS[a.behavior] || MOBILITY[a.behavior], `comportamento ${a.behavior}`); assert.ok(a.name && a.desc); if (!a.ultimate && a !== d.primary) assert.ok(a.cooldown > 0); }
  assert.ok(d.passive.name && d.passive.desc.length < 130 && PASSIVE_KINDS[d.passive.kind], 'passiva'); assert.ok(ICONS.includes(d.passive.icon), 'ícone da passiva');
  for (const c of ['primary0', 'a1', 'a2', 'a3', 'a4', 'show']) assert.ok(ANIMATIONS[id].clips[c], `animação ${c}`);
  for (const s of ['0', '1', '2', '3', '4', 'hit']) assert.ok(SOUND_KEYS[id].includes(s), `som ${s}`);
  assert.ok(existsSync(file(`${d.model}.webp`))); const b = readFileSync(file(`${d.model}.glb`)); assert.equal(b.toString('latin1', 0, 4), 'glTF');
  const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))); assert.ok(j.skins[0].joints.length >= 17); assert.equal(new Set(j.skins[0].joints).size, j.skins[0].joints.length);
});
test('os kits não repetem ícones nem nomes', () => { const all = CHARACTER_IDS.flatMap(id => [CHARACTERS[id].primary, CHARACTERS[id].passive, ...CHARACTERS[id].abilities]); assert.equal(new Set(all.map(a => a.icon)).size, all.length); assert.equal(new Set(all.map(a => a.name)).size, all.length); });
