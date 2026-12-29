// Trava de mira do toque: gruda em quem está perto da mira, acompanha, resiste ao dedo, solta, e o golpe acerta quem corre.
import test from 'node:test'; import assert from 'node:assert/strict';
import { AimLock, aimTo, TUNE } from '../client/src/aimlock.js'; import { Match } from '../shared/sim/match.js'; import { loadAll } from '../shared/maps/index.js'; import { CHARACTERS, CHARACTER_IDS } from '../shared/characters/index.js'; import { DT, BTN } from '../shared/config.js'; import { cameraRay } from '../shared/physics.js'; import { wrapAngle } from '../shared/math.js';
await loadAll();
const finger = (yaw = 0, pitch = 0) => ({ yaw, pitch, grip: 1, drag: 0, dragging: false }), swipe = (i, a) => { i.yaw = wrapAngle(i.yaw + a * i.grip); i.drag += Math.abs(a); i.dragging = true; };
const Q = { range: 40 };
/** Dois jogadores no centro do mapa de treino, sem bots, um andando de lado sem parar. */
function duel(hero, dist, speed = 1) {
  const m = new Match({ mode: 'elimination', map: 'map04', seed: 3, config: { fillWithBots: false } }), a = m.addPlayer({ name: 'A', hero, team: 0 }), b = m.addPlayer({ name: 'B', hero: 'character08', team: 1 }); m.phaseT = 0; m.step();
  const put = () => { Object.assign(a.st, { x: 0, y: 0, z: -dist / 2 }); Object.assign(b.st, { x: -4, y: 0, z: dist / 2 }); }; put(); let n = 0, side = 1;
  const walk = () => { if (Math.abs(b.st.x) > 5) side = Math.sign(b.st.x); m.queue(b.id, [[++n, 0, side * speed, 0, 0, 0]]); }; return { m, a, b, walk };
}
const foe = b => ({ id: b.id, x: b.st.x, y: b.st.y, z: b.st.z, vx: b.st.vx, vz: b.st.vz });

test('os ângulos põem a retícula em cima do ponto, apesar da câmera no ombro', () => {
  const me = { x: 1, y: 0, z: 2 }; for (const [x, y, z] of [[6, 1, 9], [-8, 3, 4], [1, 1.1, -12], [2.5, 0.4, 5]]) { const a = aimTo(me, x, y, z), { origin: o, dir: d } = cameraRay(me, a.yaw, a.pitch), t = (x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z; assert.ok(Math.hypot(o.x + d.x * t - x, o.y + d.y * t - y, o.z + d.z * t - z) < 0.02, `${x} ${y} ${z}`); }
});
test('gruda só em quem passa perto, acompanha o alvo e solta quando o dedo insiste', () => {
  const { m, a, b, walk } = duel('character01', 12), L = new AimLock(m.map), i = finger(); const run = (s, f) => { for (let k = 0; k < s * 60; k++) { walk(); m.step(); f?.(k); L.update(DT, a.st, [foe(b)], i, Q); i.dragging = false; } };
  i.yaw = aimTo(a.st, b.st.x, 1, b.st.z).yaw + 0.5; run(0.1); assert.equal(L.id, null, 'longe não gruda');
  i.yaw = aimTo(a.st, b.st.x, 1, b.st.z).yaw + 0.1; run(0.4); assert.equal(L.id, b.id); assert.ok(L.off < 0.01); run(3); assert.equal(L.id, b.id, 'continua no alvo andando'); assert.ok(L.off < 0.01);
  // um empurrão pequeno não solta e a mira volta; insistir solta
  for (let k = 0; k < 6; k++) { swipe(i, 0.015); run(DT); } assert.equal(L.id, b.id); run(0.5); assert.ok(L.off < 0.01, 'voltou para o alvo');
  let sum = 0; while (L.id !== null && sum < 3) { swipe(i, 0.05); sum += 0.05; run(DT); } assert.equal(L.id, null); assert.ok(sum > TUNE.loose && sum < 1, `soltou depois de ${sum.toFixed(2)} rad`); assert.equal(i.grip, 1);
  // com a trava mais forte é preciso arrastar mais
  const free = force => { const j = finger(aimTo(a.st, b.st.x, 1, b.st.z).yaw), K = new AimLock(m.map); K.update(DT, a.st, [foe(b)], j, { ...Q, force }); let s = 0; while (K.id !== null && s < 5) { swipe(j, 0.05); s += 0.05; K.update(DT, a.st, [foe(b)], j, { ...Q, force }); } return s; }; assert.ok(free(0.5) < free(1) && free(1) < free(1.6)); assert.ok(free(2) < 3, 'mesmo no máximo dá para sair');
});
test('solta quem some, morre, se teleporta ou fica atrás de uma parede; girar rápido passa direto', () => {
  const { m, a, b } = duel('character01', 12), i = finger(), L = new AimLock(m.map), on = () => { L.left = null; i.yaw = aimTo(a.st, b.st.x, 1, b.st.z).yaw; L.update(DT, a.st, [foe(b)], i, Q); assert.equal(L.id, b.id); };
  on(); L.update(DT, a.st, [], i, Q); assert.equal(L.id, null); on(); L.update(DT, a.st, [{ ...foe(b), x: b.st.x + 9 }], i, Q); assert.equal(L.id, null, 'teleporte');
  on(); L.sees = () => false; for (let k = 0; k < 20; k++) L.update(DT, a.st, [foe(b)], i, Q); assert.equal(L.id, b.id, 'um instante escondido não solta'); for (let k = 0; k < 10; k++) L.update(DT, a.st, [foe(b)], i, Q); assert.equal(L.id, null); L.update(DT, a.st, [foe(b)], i, Q); assert.equal(L.id, null, 'não gruda através da parede'); delete L.sees;
  i.drag = 0.2; L.update(DT, a.st, [foe(b)], i, Q); assert.equal(L.id, null, 'giro rápido'); L.update(DT, a.st, [{ ...foe(b), z: 60 }], i, Q); assert.equal(L.id, null, 'fora de alcance');
});
test('o golpe comum acerta um alvo correndo de lado, com todos os personagens', () => {
  for (const hero of CHARACTER_IDS) {
    const pr = CHARACTERS[hero].primary, melee = pr.behavior === 'melee', { m, a, b, walk } = duel(hero, melee ? pr.range * 0.7 : 13), spot = () => Object.assign(a.st, melee ? { x: b.st.x - 1, z: b.st.z - pr.range * 0.6, vx: 0, vz: 0 } : { x: 0, vx: 0, vz: 0 }), L = new AimLock(m.map); spot(); const i = finger(aimTo(a.st, b.st.x, 1, b.st.z).yaw); let n = 0, shots = 0, hits = 0;
    for (let k = 0; k < 2400; k++) {
      walk(); b.hp = 600; b.st.z = 0; b.st.vz = 0; spot(); L.update(DT, a.st, [foe(b)], i, Q); const s = L.shot(a.st, i, pr, 0); m.queue(a.id, [[++n, BTN.PRIMARY, 0, 0, s?.yaw ?? i.yaw, s?.pitch ?? i.pitch]]); m.step();
      for (const e of m.takeEvents()) if (e[0] === 'cast' && e[1] === a.id && !e[2]) shots++; else if (e[0] === 'dmg' && e[1] === a.id) hits++;
    }
    if (process.env.SHOW) console.log(hero, shots, hits); else assert.ok(shots > 10 && hits / shots > 0.65, `${hero}: ${hits} de ${shots}`);
  }
});
