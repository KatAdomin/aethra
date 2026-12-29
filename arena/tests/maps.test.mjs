// Todo mapa do catálogo: forma justa para as duas equipes, chão firme, caminhos completos, ninguém preso e arquivos no lugar.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { CATALOG, MAP_IDS, FOR, getMap, loadAll, validMap } from '../shared/maps/index.js'; import { MODES } from '../shared/modes/index.js'; import { track, along } from '../shared/modes/escort.js';
import { navOf } from '../shared/sim/nav.js'; import { around, groundAt, pushOut, stepMove, newMoveState, raycast } from '../shared/physics.js'; import { BTN } from '../shared/config.js'; import { CHARACTERS } from '../shared/characters/index.js';

test('cada mapa carrega sozinho', async () => { assert.throws(() => getMap('map03')); await loadAll(); for (const id of MAP_IDS) assert.equal(getMap(id).id, id); });
test('catálogo e modos combinam', () => {
  assert.deepEqual(Object.keys(FOR).sort(), Object.keys(MODES).sort()); for (const [mode, ids] of Object.entries(FOR)) for (const id of ids) assert.ok(getMap(id).layouts[mode], `${mode} em ${id}`);
  assert.deepEqual([FOR.zones[0], FOR.escort[0], FOR.elimination[0], FOR.training[0]], ['map02', 'map03', 'map04', 'map04']); for (const [mode, ids] of Object.entries(FOR)) if (MODES[mode].online) assert.deepEqual([...ids].sort(), MAP_IDS, `${mode}: os quatro mapas`); for (const x of ['__proto__', 'constructor', null, 1, {}, 'map99']) assert.equal(validMap('zones', x), null);
  const world = readFileSync(new URL('../client/src/world.js', import.meta.url), 'utf8'); for (const id of MAP_IDS) { assert.ok(CATALOG[id].name && CATALOG[id].desc); assert.match(world, new RegExp(`${id}: \\(\\) => import\\('./maps/${id}\\.js'\\)`)); for (const f of [`src/maps/${id}.js`, `assets/maps/${id}.webp`]) assert.ok(existsSync(new URL(`../client/${f}`, import.meta.url)), f); }
});
const near = (a, b) => Math.abs((a ?? 0) - (b ?? 0)) < 1e-6;
for (const id of MAP_IDS) {
  const firm = (m, p) => { assert.ok(Math.abs(groundAt(m, p.x, p.z, p.y + 0.3) - p.y) < 0.06, `sem chão em ${p.x},${p.z}`); assert.equal(pushOut(m, { x: p.x, y: p.y, z: p.z }), false, `parede em ${p.x},${p.z}`); };
  test(`${id}: igual para as duas equipes`, () => {
    const m = getMap(id); for (const s of m.solids) assert.ok(m.solids.some(q => q.t === s.t && q.mat === s.mat && near(q.y0, s.y0) && near(q.y1, s.y1) && (s.t === 'c' ? near(q.x, -s.x) && near(q.z, -s.z) && q.r === s.r : near(q.x0, -s.x1) && near(q.x1, -s.x0) && near(q.z0, -s.z1) && near(q.z1, -s.z0) && near(q.up, -s.up || 0))), JSON.stringify(s));
    for (const l of [m.packs, m.pads]) for (const p of l) assert.ok(l.some(q => near(q.x, -p.x) && near(q.z, -p.z) && near(q.y, p.y) && near(q.vx, -(p.vx || 0)) && near(q.vz, -(p.vz || 0))));
  });
  test(`${id}: renascimento, curas, plataformas e objetivos em chão firme`, () => {
    const m = getMap(id), L = m.layouts; m.spawns.forEach((l, t) => { assert.equal(l.length, 4); const r = m.spawnRoom[t]; for (const s of l) { firm(m, s); assert.ok(s.x > r.x0 + 1 && s.x < r.x1 - 1 && s.z > r.z0 && s.z < r.z1, 'dentro da base'); } }); for (const p of m.pads) firm(m, p); for (const p of m.packs) assert.ok(Math.abs(groundAt(m, p.x, p.z, p.y + 0.3) - p.y) < 0.06);
    for (const k of ['altar', 'zones']) for (const p of L[k]?.points || []) { firm(m, p); assert.ok(L[k].points.some(q => near(q.x, -p.x) && near(q.z, -p.z) && q.r === p.r && q.y === p.y), 'espelho'); } if (L.training) for (const p of [L.training.spawn, ...L.training.targets]) firm(m, p);
    // as portas são os únicos vãos da base, e o adversário é barrado nelas
    for (const d of m.doors) { firm(m, { x: m.spawnRoom[0].x1 - 0.3, y: d.y, z: d.z }); assert.ok(raycast(m, { x: m.spawnRoom[0].x1 - 2, y: d.y + 1, z: d.z }, { x: 1, y: 0, z: 0 }, 4) >= 4, 'porta livre'); }
  });
  if (FOR.escort.includes(id)) test(`${id}: percurso da escolta livre e espelhado`, () => {
    const m = getMap(id), T = track(m, 0); assert.equal(track(m, 1).length, T.length); for (let d = 0; d <= T.length; d += 0.5) { const a = along(m, 0, d), b = along(m, 1, d); assert.ok(near(a.x, -b.x) && near(a.z, -b.z) && Math.abs(a.y - b.y) < 0.02); assert.ok(groundAt(m, a.x, a.z, a.y + 0.1) > -1); for (const s of m.solids) if (s.t === 'c' && s.y1 > 2) assert.ok(Math.hypot(a.x - s.x, a.z - s.z) > s.r + 0.5, 'coluna no caminho'); assert.equal(pushOut(m, { x: a.x, y: a.y + 0.6, z: a.z }, 0.6, 2.4), false, `parede no percurso em ${a.x.toFixed(1)},${a.z.toFixed(1)}`); }
  });
  test(`${id}: de todo ponto se chega a todo lugar`, () => {
    const m = getMap(id), nav = navOf(m), on = nav.N.filter(n => n.on), mid = { x: 0, y: groundAt(m, 0, 0, 1), z: 0 }; assert.ok(on.length > 1300, `${on.length} pontos`); assert.deepEqual(on.filter(n => pushOut(m, { x: n.x, y: n.y, z: n.z })), []);
    const close = (p, what) => { const n = nav.N[nav.near(p)]; assert.ok(Math.hypot(n.x - p.x, n.z - p.z) < 3.6 && Math.abs(n.y - p.y) < 0.6, `${what} longe da malha: ${p.x},${p.y},${p.z}`); }, two = (p, what) => { close(p, what); assert.ok(nav.path(p, mid) && nav.path(mid, p), what); };
    m.spawns.flat().forEach(p => two(p, 'base')); m.packs.forEach(p => two(p, 'cura')); for (const L of Object.values(m.layouts)) for (const p of [...L.points || [], ...L.center ? [L.center] : [], ...L.home ? [L.home] : []]) two(p, 'objetivo');
    for (const s of m.solids) if (s.t === 'r') { const x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2; close({ x, z, y: (s.y0 + s.y1) / 2 }, 'rampa'); }
    for (const a of m.places) assert.ok(on.some(n => n.x > a.x0 && n.x < a.x1 && n.z > a.z0 && n.z < a.z1 && n.y > a.y0 && n.y < a.y1), a.name);
  });
  test(`${id}: grande, com andares, subterrâneo e caminhos diferentes até o centro`, () => {
    const m = getMap(id), on = navOf(m).N.filter(n => n.on), wide = on.map(n => n.x), deep = on.map(n => n.z), low = Math.min(...on.map(n => n.y)); assert.ok(Math.max(...wide) - Math.min(...wide) > 220 && Math.max(...deep) - Math.min(...deep) > 100); assert.ok(low < -3 && Math.max(...on.map(n => n.y)) - low > 7); assert.ok(m.packs.length >= 14); assert.ok(m.places.length >= 18);
    // fechando a rota do meio, ainda se chega ao centro pelos dois lados
    for (const s of [-1, 1]) { const seen = new Set(), N = navOf(m).N, q = N.map((n, i) => i).filter(i => N[i].on && N[i].x < -78 && N[i].x > -90 && N[i].z * s > 14); q.forEach(i => seen.add(i)); while (q.length) for (const [j] of N[q.pop()].e) if (!seen.has(j) && (N[j].z * s > 13 || Math.abs(N[j].x) < 24)) { seen.add(j); q.push(j); } assert.ok([...seen].some(i => Math.hypot(N[i].x, N[i].z) < 6 && N[i].y > -0.1), `lado ${s}`); }
  });
  test(`${id}: o índice da colisão responde igual a olhar todos os sólidos`, () => {
    const m = getMap(id), all = { ...m, solids: m.solids }, slow = (o, d, max) => { let b = max; for (const s of m.solids) { const one = { solids: [s], pads: [] }; b = Math.min(b, raycast(one, o, d, max)); } return b; }; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 160; i++) { const o = { x: (rnd() - 0.5) * 230, y: rnd() * 12 - 5, z: (rnd() - 0.5) * 120 }, a = rnd() * 6.283, p = (rnd() - 0.5) * 1.2, d = { x: Math.sin(a) * Math.cos(p), y: Math.sin(p), z: Math.cos(a) * Math.cos(p) }, max = 5 + rnd() * 90; assert.ok(Math.abs(raycast(all, o, d, max) - slow(o, d, max)) < 1e-6); let g = -Infinity; for (const s of m.solids) g = Math.max(g, groundAt({ solids: [s] }, o.x, o.z, o.y)); assert.equal(groundAt(all, o.x, o.z, o.y), g); }
  });
  test(`${id}: corpo não atravessa paredes nem sai da arena`, () => {
    const m = getMap(id), at = m.spawns[0][1], X = m.spawnRoom[1].x1 + 1, low = Math.min(...m.solids.map(s => s.y0)); let r = 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, ok = s => s.t === 'b';
    for (let n = 0; n < 60; n++) {
      const def = CHARACTERS[`character${String(n % 10 + 1).padStart(2, '0')}`], from = n % 2 ? at : m.nodes[n * 7 % m.nodes.length], st = Object.assign(newMoveState(), Array.isArray(from) ? { x: from[0], y: groundAt(m, from[0], from[1], from[2] ?? 5), z: from[1] } : { x: from.x, y: from.y, z: from.z }); let c = {};
      for (let i = 0; i < 900; i++) {
        if (i % 40 === 0) c = { b: rnd() < .4 ? BTN.JUMP : rnd() < .3 ? BTN.A1 : 0, mx: rnd() * 2 - 1, mz: 1, yaw: rnd() * 6.28, pitch: rnd() - 0.3 }; if (i % 90 === 0) st.mobCd = 0; stepMove(st, c, def, m, 1 / 60);
        assert.ok(Number.isFinite(st.x + st.y + st.z)); for (const s of around(m, st.x, st.z)) if (ok(s)) assert.ok(!(st.x > s.x0 + .05 && st.x < s.x1 - .05 && st.z > s.z0 + .05 && st.z < s.z1 - .05 && st.y + .6 < s.y1 && st.y + 1 > s.y0), `dentro de ${s.mat} ${st.x} ${st.y} ${st.z}`);
        if (id !== 'map01') assert.ok(st.y > low && Math.abs(st.x) < X && st.y < 30, `fora da arena ${st.x} ${st.y} ${st.z}`); if (st.y < -14) break;
      }
    }
  });
}
