// Bancada de testes: duas pessoas frente a frente (e um aliado, se pedir), num espaço sem bots.
import { Match } from '../shared/sim/match.js'; import { CHARACTERS } from '../shared/characters/index.js'; import { loadAll } from '../shared/maps/index.js';
await loadAll();
export const duel = (a, b, d = 6, mate) => {
  const m = new Match({ seed: 7, config: { fillWithBots: false, phase: { select: 0.01, ended: 50 } } });
  const p = m.addPlayer({ name: 'A', hero: a, team: 0 }), q = m.addPlayer({ name: 'B', hero: b, team: 1 }), f = mate && m.addPlayer({ name: 'C', hero: mate, team: 0 }); m.step(); m.step();
  Object.assign(p.st, { x: -d / 2, y: 0.7, z: 0, yaw: Math.PI / 2 }); Object.assign(q.st, { x: d / 2, y: 0.7, z: 0, yaw: -Math.PI / 2 }); if (f) Object.assign(f.st, { x: -d / 2, y: 0.7, z: 3 }); let s = 0; const events = [];
  const k = { m, p, q, f, events, at: q, move: [0, 0], run(t, b = 0) { for (let i = 0; i < Math.round(t * 60); i++) { const c = p.st, o = k.at.st, rx = -Math.cos(c.yaw) * .85, rz = Math.sin(c.yaw) * .85; m.queue(p.id, [[++s, b, ...k.move, Math.atan2(o.x - c.x - rx, o.z - c.z - rz), Math.atan2(o.y + 1 - c.y - 1.72, Math.hypot(o.x - c.x, o.z - c.z))]]); m.step(); events.push(...m.takeEvents()); } return k; } }; return k;
};
export const full = id => CHARACTERS[id].health;
