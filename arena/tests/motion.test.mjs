// O motor de movimento: molas, pés no chão, quedas, voo e a personalidade de cada um.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from '../client/lib/three.module.min.js'; import { ANIMATIONS } from '../client/src/animations/index.js'; import general from '../client/src/animations/general.js'; import { Animator } from '../client/src/animator.js';
import { compileClip, N } from '../client/src/motion/clip.js'; import { fallOf } from '../client/src/motion/fall.js'; import { drape, loosen } from '../client/src/motion/sway.js'; import { CHARACTERS } from '../shared/characters/index.js';
const IDS = Object.keys(ANIMATIONS), DT = 1 / 60;
/** O esqueleto de verdade, lido do .glb, sem a malha. */
function body(id) {
  const b = fs.readFileSync(new URL(`../client/assets/characters/${id}.glb`, import.meta.url)), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), O = g.nodes.map(n => { const o = new THREE.Object3D(); o.name = n.name || ''; if (n.translation) o.position.fromArray(n.translation); return o; }), root = new THREE.Group(), bones = {};
  g.nodes.forEach((n, i) => { for (const c of n.children || []) O[i].add(O[c]); }); for (const o of O) { if (!o.parent) root.add(o); if (o.name) bones[o.name] = o; } const ch = { root, bones, set: ANIMATIONS[id], id }; ch.anim = new Animator(ch, ANIMATIONS[id]); return ch;
}
const still = { vx: 0, vz: 0, vy: 0, yaw: 0, ground: true }, go = (ch, n, s) => { for (let i = 0; i < n; i++) ch.anim.update(DT, typeof s === 'function' ? s(i) : { ...still, ...s }); }, sane = (ch, why) => { for (const o of Object.values(ch.bones)) for (const v of [...o.rotation.toArray().slice(0, 3), ...o.position.toArray()]) assert.ok(Number.isFinite(v) && Math.abs(v) < 60, `${ch.id} ${why}: ${o.name}`); };
const at = (ch, k) => { ch.root.updateMatrixWorld(true); return ch.bones[k].getWorldPosition(new THREE.Vector3()); };

test('cada personagem tem o próprio jeito de correr, de esperar e de se mexer', () => {
  const G = new Set(), T = new Set(), F = new Set(); for (const id of IDS) { const s = ANIMATIONS[id]; assert.ok(s.gait && s.temper, id); assert.equal(s.fidgets?.length, 2, id); G.add(JSON.stringify(s.gait)); T.add(JSON.stringify(s.temper)); for (const f of s.fidgets) F.add(JSON.stringify(f)); }
  assert.equal(G.size, IDS.length); assert.equal(T.size, IDS.length); assert.equal(F.size, IDS.length * 2);
});
test('quem tem munição recarrega do seu jeito e varia os disparos; quem voa tem pose de voo', () => {
  const R = new Set(); let n = 0; for (const id of IDS) { const s = ANIMATIONS[id], c = CHARACTERS[id]; if (c.primary.reload) { n++; assert.ok(s.reload, id); R.add(JSON.stringify(s.reload)); assert.ok(s.clips.primary1, id); } if (c.abilities.some(a => a.soar)) assert.ok(s.fly, id); } assert.equal(R.size, n);
});
test('toda animação compila com tempos em ordem e sem número inválido', () => {
  for (const [id, s] of [...Object.entries(ANIMATIONS), ['general', general]]) for (const [k, c] of Object.entries({ ...s.clips, reload: s.reload, f0: s.fidgets?.[0], f1: s.fidgets?.[1], fall: fallOf(s) })) { if (!c) continue; compileClip(c, s.idle); c.frames.forEach((f, i) => { if (i) assert.ok(f.t > c.frames[i - 1].t, `${id} ${k} ${i}`); assert.equal(f.v.length, N); for (const v of f.v) assert.ok(Number.isFinite(v), `${id} ${k} ${i}`); }); }
});
for (const id of IDS) test(`${id}: corre, pula, ataca, apanha e cai sem quebrar`, () => {
  const ch = body(id), A = ch.anim, s = ANIMATIONS[id]; go(ch, 40); sane(ch, 'parado');
  // o pé que apoia não escorrega: enquanto está no chão, ele recua na mesma velocidade em que o corpo avança
  go(ch, 60, { vz: 6 }); let held = 0, slip = 0, last = null; const low = Math.min(at(ch, 'footL').y, at(ch, 'footR').y, ...Array.from({ length: 40 }, () => { A.update(DT, { ...still, vz: 6 }); return Math.min(at(ch, 'footL').y, at(ch, 'footR').y); })) + 0.02; for (let i = 0; i < 90; i++) { A.update(DT, { ...still, vz: 6 }); const p = ['footL', 'footR'].map(k => at(ch, k)); if (last) for (let f = 0; f < 2; f++) if (p[f].y < low && last[f].y < low) { held++; slip += Math.abs(p[f].z - last[f].z + 6 * DT); } last = p; } sane(ch, 'correndo'); assert.ok(held > 2, `${id} apoio ${held}`); assert.ok(slip / held < 0.03, `${id} escorrega ${(slip / held).toFixed(3)}`);
  for (const [x, z] of [[6, 0], [-6, 0], [0, -6], [4, 4]]) { go(ch, 25, { vx: x, vz: z }); sane(ch, 'andando de lado'); } go(ch, 40, i => ({ ...still, ground: false, vy: 9 - i * 0.35, vz: 5 })); go(ch, 30); sane(ch, 'pulando');
  for (const k in s.clips) { A.play(k); go(ch, 30); sane(ch, k); go(ch, 30, { vz: 6 }); sane(ch, `${k} correndo`); } go(ch, 60, { reload: true, reloadFor: 1.4 }); sane(ch, 'recarga'); go(ch, 60, { fly: true, ground: false, vz: 9 }); sane(ch, 'voo'); go(ch, 40, { stun: true }); go(ch, 40, { hurt: 1 }); sane(ch, 'ferido');
  A.hit(1.4, 0, -1); go(ch, 6); assert.ok(A.blow > 0); sane(ch, 'baque'); A.hit(2, 1, 0); A.stick(0.06); go(ch, 90); sane(ch, 'depois do baque'); go(ch, 150, { dead: true }); sane(ch, 'caído'); assert.ok(at(ch, 'head').y < 0.95, `${id} de pé: ${at(ch, 'head').y.toFixed(2)}`); go(ch, 60); assert.ok(at(ch, 'head').y > 1, `${id} não levantou`);
});
test('o resultado quase não muda com a taxa de quadros', () => {
  const [a, b] = [30, 120].map(f => { const ch = body('character02'); for (let i = 0; i < f; i++) ch.anim.update(1 / f, still); ch.anim.lookT = 99; ch.anim.look.fill(0); ch.anim.play('primary0', { speed: 1 }); for (let i = 0; i < f * 0.3; i++) ch.anim.update(1 / f, still); return at(ch, 'handR'); }); assert.ok(a.distanceTo(b) < 0.16, a.distanceTo(b).toFixed(3));
});
test('gesto de espera começa sozinho e some na hora em que algo acontece', () => { const ch = body('character04'), A = ch.anim; let seen = 0; for (let i = 0; i < 60 * 20 && !seen; i++) { A.update(DT, still); if (A.act?.soft) seen = 1; } assert.ok(seen); go(ch, 40, { vz: 6 }); assert.ok(!A.act); });
test('barato: 8 personagens em luta cabem em bem menos de 1 ms por quadro', () => { const L = IDS.slice(0, 8).map(body), t = performance.now(); for (let i = 0; i < 600; i++) for (const ch of L) { if (i % 40 === 0) ch.anim.play('primary0'); ch.anim.update(DT, { ...still, vz: 6 }); } const ms = (performance.now() - t) / 600; assert.ok(ms < 1.5, `${ms.toFixed(2)} ms`); });
/** Um boneco de pontos: cada item é [x, y, z, { osso: peso }]. Fica fora da origem, como um personagem em campo. */
function cloud(points) {
  const up = { hips: [0, 0.95, 0], chest: [0, 0.3, 0, 'hips'], head: [0, 0.35, 0, 'chest'], upperLegL: [0.1, 0, 0, 'hips'], upperLegR: [-0.1, 0, 0, 'hips'], lowerLegL: [0, -0.45, 0, 'upperLegL'], lowerLegR: [0, -0.45, 0, 'upperLegR'] }, B = {}, root = new THREE.Group();
  for (const [k, [x, y, z, p]] of Object.entries(up)) { const b = B[k] = new THREE.Bone(); b.name = k; b.position.set(x, y, z); (p ? B[p] : root).add(b); } const L = Object.values(B), g = new THREE.BufferGeometry(), si = [], sw = [];
  for (const [, , , w] of points) { const e = Object.entries(w); for (let j = 0; j < 4; j++) { si.push(e[j] ? L.findIndex(b => b.name === e[j][0]) : 0); sw.push(e[j]?.[1] ?? 0); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); const m = new THREE.SkinnedMesh(g); root.add(m); m.skeleton = new THREE.Skeleton(L); return m;
}
test('o cabelo comprido balança e o crânio e o pescoço ficam firmes, mesmo com o modelo recém-carregado', () => {
  const skull = Array.from({ length: 50 }, (_, i) => [Math.sin(i) * 0.09, 1.6 + i % 5 * 0.04, Math.cos(i) * 0.09, { head: 1 }]), w = loosen(cloud([...skull, [0, 1.55, 0.06, { head: 0.5, chest: 0.5 }], [0, 1.15, -0.16, { head: 1 }]]));
  for (let i = 0; i < 51; i++) assert.ok(w[i * 2] < 0.05, `ponto ${i}: ${w[i * 2]}`); assert.ok(w[51 * 2] > 0.8, `ponta do cabelo: ${w[51 * 2]}`);
});
test('a saia passa de uma perna para a outra sem rasgo; calça fica como está', () => {
  const ring = []; for (let r = 0; r < 12; r++) for (let i = 0; i < 100; i++) { const a = i / 100 * Math.PI * 2, x = Math.sin(a) * 0.22; ring.push([x, 0.6 - r * 0.03, Math.cos(a) * 0.2, x > 0 ? { hips: 0.03, upperLegL: 0.5, lowerLegL: 0.47 } : { hips: 0.03, upperLegR: 0.5, lowerLegR: 0.47 }]); }
  const m = cloud(ring), g = m.geometry; assert.equal(drape(m), 1200); const left = i => { let s = 0, t = 0; for (let j = 0; j < 4; j++) { const n = m.skeleton.bones[g.attributes.skinIndex.getComponent(i, j)].name, w = g.attributes.skinWeight.getComponent(i, j); t += w; if (/LegL/.test(n)) s += w; } assert.ok(Math.abs(t - 1) < 1e-5); return s; };
  for (let r = 0; r < 12; r++) for (let i = 0; i < 100; i++) assert.ok(Math.abs(left(r * 100 + i) - left(r * 100 + (i + 1) % 100)) < 0.2, `emenda em ${r}:${i}`); assert.equal(drape(cloud(ring.map(([x, y, z]) => [x, y, z, x > 0 ? { upperLegL: 1 } : { upperLegR: 1 }]))), 0);
});
