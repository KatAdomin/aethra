import test from 'node:test';
import assert from 'node:assert/strict';
import { TICK_DT, BTN, PHYSICS } from '../shared/config.js';
import { HEROES, getHero } from '../shared/heroes.js';
import { createMoveState, stepMovement } from '../shared/movement.js';
import { makeRng } from '../shared/math.js';
import { solidTop } from '../shared/collision.js';
import { distrito } from '../shared/arenas/distrito.js';

const world = distrito.createWorld();
const spawn = distrito.spawns.a[2];
const run = (s, hero, input, secs, ev) => { for (let i = 0; i < Math.round(secs / TICK_DT); i++) stepMovement(s, typeof input === 'function' ? input(i) : input, hero, world, TICK_DT, spawn, ev); return s; };
const fwd = (yaw, buttons = 0) => ({ mx: 0, mz: 1, yaw, buttons });
const EAST = -Math.PI / 2;

test('andar para frente segue a câmera e respeita a velocidade do herói', () => {
  for (const h of HEROES) {
    const s = run(createMoveState({ x: -44, y: 0, z: 0.8 }), h, fwd(EAST), 0.8);
    assert.ok(s.x > -41 && Math.abs(s.z - 0.8) < 0.01, h.id);
    assert.ok(Math.abs(Math.hypot(s.vx, s.vz) - h.stats.speed) < 0.05, `${h.id} ${Math.hypot(s.vx, s.vz)}`);
  }
});

test('entrada maior que 1 ou inválida não acelera ninguém', () => {
  const h = getHero('caju');
  const s = run(createMoveState({ x: -44, y: 0, z: 0 }), h, { mx: 50, mz: 90, yaw: EAST, buttons: 0 }, 0.5);
  assert.ok(Math.hypot(s.vx, s.vz) <= h.stats.speed + 0.01);
  run(s, h, { mx: NaN, mz: undefined, yaw: NaN, buttons: 'x' }, 0.2);
  assert.ok([s.x, s.y, s.z, s.vx, s.vy, s.vz, s.yaw].every(Number.isFinite));
});

test('pulo sobe, cai e avisa os eventos', () => {
  const ev = [], h = getHero('tome'), s = createMoveState({ x: -44, y: 0, z: 0 });
  let top = 0;
  run(s, h, i => { top = Math.max(top, s.y); return { mx: 0, mz: 0, yaw: 0, buttons: i < 3 ? BTN.JUMP : 0 }; }, 1.5, ev);
  assert.ok(top > 1 && top < 1.6, `altura ${top}`);
  assert.equal(s.y, 0); assert.ok(s.grounded);
  assert.deepEqual(ev.filter(e => e === 'jump').length, 1);
  assert.ok(ev.some(e => e.startsWith('land')));
});

test('só o Caju pula de novo no ar', () => {
  for (const h of HEROES) {
    const ev = [];
    run(createMoveState({ x: -44, y: 0, z: 0 }), h, i => ({ mx: 0, mz: 0, yaw: 0, buttons: i < 3 || (i > 20 && i < 24) || (i > 30 && i < 34) ? BTN.JUMP : 0 }), 0.7, ev);
    assert.equal(ev.filter(e => e === 'airJump').length, h.id === 'caju' ? 1 : 0, h.id);
  }
});

test('Íris plana devagar; Dandara tem duas cargas que recarregam; Tomé ganha embalo', () => {
  const iris = createMoveState({ x: -14, y: 4.2, z: -14 });
  iris.y = 10; iris.grounded = false;
  run(iris, getHero('iris'), { mx: 0, mz: 0, yaw: 0, buttons: BTN.JUMP }, 0.8);
  assert.ok(iris.gliding && iris.vy >= -2.3, `vy ${iris.vy}`);

  const ev = [], d = createMoveState({ x: -44, y: 0, z: 0 });
  run(d, getHero('dandara'), i => ({ mx: 0, mz: 0, yaw: EAST, buttons: i % 20 < 2 ? BTN.MOBILITY : 0 }), 1.4, ev);
  assert.equal(ev.filter(e => e === 'dash').length, 2);
  run(d, getHero('dandara'), { mx: 0, mz: 0, yaw: EAST, buttons: 0 }, 7);
  assert.equal(d.dashCharges, 2);

  const t = createMoveState({ x: -44, y: 0, z: -2.4 }), th = getHero('tome');
  run(t, th, fwd(EAST, BTN.MOBILITY), 0.3); const early = t.vx;
  run(t, th, fwd(EAST, BTN.MOBILITY), 1.4);
  assert.ok(t.vx > early + 1.5, `${early} → ${t.vx}`);
});

test('escada leva ao telhado e a passarela aguenta por cima e por baixo', () => {
  const h = getHero('caju');
  const s = run(createMoveState({ x: -27.4, y: 0, z: -17.7 }), h, fwd(EAST), 2);
  assert.ok(Math.abs(s.y - 4.2) < 0.01, `y ${s.y}`);
  s.z = -14.6;
  run(s, h, fwd(EAST), 3.5);
  assert.ok(s.x > -1 && Math.abs(s.y - 4.2) < 0.01, `passarela ${s.x} ${s.y}`);
  const under = run(createMoveState({ x: 2.5, y: 0, z: -9 }), h, fwd(0), 1.6);
  assert.ok(under.z < -17 && under.y === 0, `por baixo ${under.z} ${under.y}`);
});

test('simetria: as duas metades da arena são gêmeas', () => {
  const key = s => [s.x0, s.x1, s.z0, s.z1, s.y0, s.y1].map(v => (Math.round(v * 100) || 0)).join();
  const set = new Set(world.solids.map(key));
  for (const s of world.solids) assert.ok(set.has(key({ x0: -s.x1, x1: -s.x0, z0: -s.z1, z1: -s.z0, y0: s.y0, y1: s.y1 })), key(s));
});

test('pontos de início, percurso e vitrine estão livres', () => {
  for (const p of [...distrito.spawns.a, ...distrito.spawns.b, ...distrito.course, distrito.showcase]) {
    const pos = { x: p.x, y: p.y, z: p.z }, hit = { x: 0, z: 0 };
    world.pushOut(pos, PHYSICS.radius, PHYSICS.height, 0.05, hit);
    assert.ok(Math.hypot(hit.x, hit.z) < 1e-6, JSON.stringify(p));
    assert.ok(Math.abs(world.groundAt(p.x, p.z, 0.2, p.y + 0.1) - p.y) < 0.01, 'chão ' + JSON.stringify(p));
  }
});

test('300 s de entradas aleatórias: ninguém entra em parede nem sai do mapa, e o resultado se repete', () => {
  for (const h of HEROES) {
    const play = seed => {
      const r = makeRng(seed), s = createMoveState(spawn);
      let input = fwd(0);
      for (let i = 0; i < 75 / TICK_DT; i++) {
        if (i % 14 === 0) input = { mx: r() * 2 - 1, mz: r() * 1.6 - 0.4, yaw: r() * 6.28, buttons: (r() * 4) | 0 };
        stepMovement(s, input, h, world, TICK_DT, spawn);
        const b = distrito.bounds;
        assert.ok(s.x >= b.x0 && s.x <= b.x1 && s.z >= b.z0 && s.z <= b.z1 && s.y > -0.01, `${h.id} fora: ${s.x},${s.y},${s.z}`);
        for (const q of world.near(s.x, s.x, s.z, s.z))
          if (s.x > q.x0 && s.x < q.x1 && s.z > q.z0 && s.z < q.z1 && s.y + 1.75 > q.y0)
            assert.ok(solidTop(q, s.x, s.z) <= s.y + PHYSICS.stepHeight + 0.01, `${h.id} dentro de ${JSON.stringify(q)} em ${s.x},${s.y},${s.z}`);
      }
      return JSON.stringify(s);
    };
    assert.equal(play(7), play(7));
  }
});

test('raio para na parede e na rampa', () => {
  assert.ok(Math.abs(world.raycast(-24, 2, -14, 1, 0, 0, 20) - 4) < 0.01);
  assert.equal(world.raycast(-44, 1, 0, 0, 1, 0, 5), 5);
  const d = world.raycast(-23.25, 6, -17.7, 0, -1, 0, 10);
  assert.ok(Math.abs(d - (6 - 2.1)) < 0.05, `${d}`);
});
