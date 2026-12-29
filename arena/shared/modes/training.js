// Treinamento: sozinho, sem servidor. Alvos para praticar, lições na ordem e opções que mudam na hora.
import { r2, wrapAngle, clamp } from '../math.js';
import { BTN } from '../config.js';

/** Lições: quanto falta fazer em cada uma. Os textos ficam em client/src/modes/training.js. */
export const LESSONS = [{ id: 'move', need: 12 }, { id: 'jump', need: 2 }, { id: 'attack', need: 200 }, { id: 'a1', need: 1 }, { id: 'a2', need: 1 }, { id: 'a3', need: 1 }, { id: 'a4', need: 1 }];
export const OPTIONS = { cooldowns: true, ultimate: false, immortal: true, targets: 'still' };

/** Cérebro dos alvos: parado, andando de um lado para o outro ou atacando de volta. */
class Dummy {
  constructor(m, p, home) { this.m = m; this.p = p; this.home = home; this.t = home.phase || 0; }
  think(dt) {
    const { m, p, home } = this, st = p.st, how = m.obj.opt.targets, c = p.cmd = { b: 0, mx: 0, mz: 0, yaw: st.yaw, pitch: 0 }; if (m.phase !== 'play') return; this.t += dt;
    const you = m.student(); if (you && !(you.dead > 0)) c.yaw = wrapAngle(st.yaw + clamp(wrapAngle(Math.atan2(you.st.x - st.x, you.st.z - st.z) - st.yaw), -5 * dt, 5 * dt));
    const side = how === 'still' ? 0 : Math.sin(this.t * 0.9) * 2.6, x = home.x - st.x, z = home.z + side - st.z, L = Math.hypot(x, z); if (L > 0.35) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); c.mz = (x * s + z * k) / L; c.mx = (-x * k + z * s) / L; }
    if (how === 'attack' && you && !(you.dead > 0) && home.shoots) { const e = m.aimAt(p, you); c.yaw = e.yaw; c.pitch = e.pitch; if (this.t % 2.2 < 0.3) c.b = BTN.PRIMARY; }
  }
}
export default {
  id: 'training', name: 'Treinamento', short: 'Treinamento', online: false, target: 1, freeSwap: true, config: { fillWithBots: false, respawnTime: 2, phase: { select: 3600, ended: 5 } },
  desc: 'Sozinho, no seu ritmo: lições de movimento, ataque e habilidades, e alvos para testar cada personagem.',
  help: 'Siga as lições ou treine livre. No menu de pausa dá para desligar as recargas, encher a suprema, fazer os alvos andarem ou atacarem e trocar de personagem sem voltar à base.',
  init: m => ({ score: [0, 0], opt: { ...OPTIONS, ...m.obj?.opt }, lesson: m.obj?.lesson ?? 0, k: 0, last: null, hits: [] }),
  start(m) {
    m.student = () => [...m.players.values()].find(p => !p.brain);
    m.aimAt = (p, e) => { const s = p.st, yaw = Math.atan2(e.st.x - s.x, e.st.z - s.z), x = s.x - Math.cos(yaw) * 0.85, z = s.z + Math.sin(yaw) * 0.85; return { yaw: Math.atan2(e.st.x - x, e.st.z - z), pitch: Math.atan2(e.st.y + 1 - s.y - 1.72, Math.hypot(e.st.x - x, e.st.z - z)) }; };
    for (const h of m.layout.targets) { const p = m.addPlayer({ name: h.name, bot: true, team: 1, hero: h.hero }); p.brain = new Dummy(m, p, h); m.spawn(p); }
    m.spawn(m.student());
  },
  spawnAt(m, p) { if (m.phase !== 'play') return null; return p.brain?.home ? { ...p.brain.home, yaw: -Math.PI / 2 } : m.layout.spawn; },
  step(m, dt) {
    const o = m.obj, p = m.student(), L = LESSONS[o.lesson]; if (!p) return;
    if (!o.opt.cooldowns) { p.cds.fill(0); p.st.mobCd = 0; m.fill(p); } if (o.opt.ultimate || L?.id === 'a4') p.ult = 100;
    o.hits = o.hits.filter(h => m.time - h[0] < 3); if (!L || p.dead > 0) { o.air = !p.st.ground; return; }
    if (L.id === 'move') o.k += Math.hypot(p.st.vx, p.st.vz) * dt; if (L.id === 'jump') { if (!p.st.ground && !o.air && p.st.vy > 4) o.k++; } o.air = !p.st.ground; this.check(m);
  },
  check(m) { const o = m.obj, L = LESSONS[o.lesson]; if (L && o.k >= L.need) { o.lesson++; o.k = 0; m.emit('lesson', o.lesson); } },
  onDamage(m, src, dst, v) { const o = m.obj; if (o.opt.immortal && !dst.brain) dst.hp = Math.max(dst.hp, dst.def.health * 0.3); if (src.brain || !dst.brain) return; o.last = Math.round(v); o.hits.push([m.time, v]); if (LESSONS[o.lesson]?.id === 'attack') { o.k += v; this.check(m); } },
  onCast(m, p, i) { const o = m.obj; if (!p.brain && LESSONS[o.lesson]?.id === `a${i}`) { o.k++; this.check(m); } },
  goal: m => m.layout.spawn,
  snapshot: m => { const o = m.obj; return { s: [0, 0], g: 1, lk: 0, ls: o.lesson, k: r2(o.k), hit: o.last, sum: Math.round(o.hits.reduce((a, h) => a + h[1], 0)) }; },
};
