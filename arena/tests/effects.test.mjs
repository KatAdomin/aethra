// Dispara, sem navegador, todos os efeitos de todos os personagens: preparação, momento do golpe, tiros, acertos e objetos no mapa.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../client/lib/three.module.min.js';
globalThis.document ??= { createElement: () => ({ style: {}, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) };   // só para quem desenha texto em imagem
import { Effects } from '../client/src/fx.js'; import { SIGNATURES } from '../client/src/effects/index.js'; import { CHARACTERS } from '../shared/characters/index.js';
const BONES = 'hips spine chest neck head upperArmL lowerArmL handL upperLegL lowerLegL footL upperArmR lowerArmR handR upperLegR lowerLegR footR'.split(' ');
function body(scene, x = 0) { const root = new THREE.Group(), bones = {}; root.position.set(x, 0, 0); scene.add(root); for (const b of BONES) { bones[b] = new THREE.Bone(); bones[b].position.y = 1; root.add(bones[b]); } return { root, bones, boneWorld: (n, v = new THREE.Vector3()) => bones[n].getWorldPosition(v) }; }
const numbers = o => [...o.position.toArray(), ...o.scale.toArray(), ...o.quaternion.toArray()].every(Number.isFinite);
for (const [id, X] of Object.entries(SIGNATURES)) test(`efeitos: ${id}`, () => {
  const def = CHARACTERS[id], scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); cam.position.set(0, 3, -8); const fx = new Effects(scene, cam), start = scene.children.length, a = body(scene), b = body(scene, 3), P = [a, b], find = n => P[n];
  const run = t => { for (let i = 0; i < t * 30; i++) { fx.update(1 / 30, 600); for (const e of fx.list) if (e.o) assert.ok(numbers(e.o), 'posição inválida: ' + e.o.geometry.type + ' ' + e.life + ' ' + e.fn); } };
  for (let c = 0; c < (def.primary.nth?.n || def.primary.combo?.length || 2); c++) fx.cast(id, 0, a, [0, 0, 0], c); for (let s = 1; s < 5; s++) { fx.cast(id, s, a, [0, 0, -5]); run(0.3); }
  for (let s = 1; s < 5; s++) for (const [p, q] of [[0, 0], [1, 1], [0, 1], [2, 1], [5, 0.5], [9, 1], [11, 0], [15, 0], [0.7, 0.2]]) fx.ability(id, s, 1, 0.5, 2, p, q, cam.position, a, find); run(1.2);
  let n = 1; for (let s = 0; s < 5; s++) { const act = s ? def.abilities[s - 1] : def.primary, ab = act.wave || act; if (!ab.speed || !(ab.life || ab.range)) continue; for (const hit of [0, 1]) { fx.shoot(n, id, s, [0, 1, 0], [0, 0, ab.speed], true, a); run(0.1); fx.endShot(n++, [0, 1, 4], hit); } } for (let s = 0; s < 6; s++) fx.hit(id, s, 0, 1, 0);
  const kinds = Object.keys(X.entities || {}); for (let t = 0; t < 60; t++) { fx.syncEntities(kinds.map((k, i) => [100 + i, k, 1, t * 0.05, 0, 1, t * 0.1, Math.max(0.05, 2 - t / 30), 50, 0]), () => id, 1 / 30); fx.update(1 / 30, 600); } if (kinds.includes('hound')) for (const s of [2, 4]) fx.ability(id, s, 0, 0, 0, 1, 100 + kinds.indexOf('hound'), cam.position, a, find); fx.syncEntities([], () => id, 1 / 30);
  run(12); const rest = scene.children.slice(start).filter(o => o !== a.root && o !== b.root && ![...fx.pools.values()].some(p => Object.values(p).includes(o))); assert.deepEqual(rest.map(o => o.type + ' ' + o.geometry?.type), [], 'sobrou efeito na cena'); assert.equal(fx.list.length, 0);
});
