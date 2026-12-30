// Quem joga no vídeo. Decide como os bots do jogo, mas mira, gira a câmera e anda como uma pessoa no teclado e mouse.
import { BotBrain } from '../shared/sim/bots.js'; import { BTN, ABILITY_BTN, DT } from '../shared/config.js'; import { wrapAngle, clamp, dist2, makeRng } from '../shared/math.js'; import { cameraRay } from '../shared/physics.js';
const DIRS = Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]);
export class Pilot {
  constructor(game, opt = {}) {
    this.g = game; const m = game.session.match, p = game.session.p; this.m = m; this.p = p; this.body = Object.create(p, { cmd: { value: null, writable: true } }); this.rng = makeRng(opt.seed || 7); const mm = Object.create(m, { rng: { value: this.rng } }); this.b = new BotBrain(mm, this.body); this.b.skill = opt.skill ?? 1; this.opt = opt;
    this.vy = this.vp = 0; this.dir = null; this.hold = 0; this.t = 0; this.seen = 0; this.lead = null; this.fire = 0;
  }
  /** Um passo de 1/60 s: devolve o que a pessoa está apertando, já com a câmera virada. */
  read(input) {
    const { m, p, b } = this, st = p.st, me = this.g.st; this.t += DT; if (m.phase !== 'play' || p.dead > 0) { this.vy = this.vp = 0; return { b: 0, mx: 0, mz: 0, yaw: input.yaw, pitch: input.pitch }; }
    b.think(DT); const c = this.body.cmd, t = b.target && m.alive(b.target) ? b.target : null, seen = !!t && b.canSee; this.seen = seen ? this.seen + DT : 0;
    // para onde quer andar, no mundo
    const s0 = Math.sin(c.yaw), k0 = Math.cos(c.yaw), wx = c.mz * s0 - c.mx * k0, wz = c.mz * k0 + c.mx * s0, L = Math.hypot(wx, wz);
    // para onde quer olhar
    let ty = input.yaw, tp = -0.04, w = 4.2; const pr = p.def.primary, melee = p.def.ai.range[1] < 5;
    if (seen) { const d = dist2(st, t.st), lead = pr.speed ? d / pr.speed : 0, { pivot } = cameraRay(me, input.yaw, input.pitch), x = t.st.x + t.st.vx * lead - pivot.x, y = t.st.y + (melee ? 1.0 : 1.12) - pivot.y, z = t.st.z + t.st.vz * lead - pivot.z; ty = Math.atan2(x, z); tp = clamp(Math.atan2(y, Math.hypot(x, z)), -0.9, 0.8); w = 9 + Math.min(6, this.seen * 7); }
    else if (b.path?.length) { let q = b.path[0]; for (const n of b.path) { q = n; if (dist2(st, n) > 5) break; } if (dist2(st, q) > 1.4) { ty = Math.atan2(q.x - st.x, q.z - st.z); tp = clamp(Math.atan2((q.y ?? st.y) - st.y, Math.max(5, dist2(st, q))) * 0.7, -0.35, 0.35) - 0.03; } }
    else if (L > 0.2) { ty = Math.atan2(wx, wz); w = 3; }
    // o pulso: mola com freio, um pouco de tremor de mão
    ty += Math.sin(this.t * 1.7) * 0.006 + Math.sin(this.t * 4.3 + 1) * 0.003; const ey = wrapAngle(ty - input.yaw), ep = tp - input.pitch; this.vy += (w * w * clamp(ey, -0.9, 0.9) - 2 * w * this.vy) * DT; this.vp += (w * w * ep - 2 * w * this.vp) * DT; this.vy = clamp(this.vy, -7, 7); input.yaw = wrapAngle(input.yaw + this.vy * DT); input.pitch = clamp(input.pitch + this.vp * DT, -1.2, 1.2);
    // teclado: oito direções, sem ficar trocando de tecla a cada instante
    let mx = 0, mz = 0; this.hold -= DT; if (L > 0.15) { const s = Math.sin(input.yaw), k = Math.cos(input.yaw), fz = (wx * s + wz * k) / L, fx = (-wx * k + wz * s) / L; let best = 0, bv = -9; DIRS.forEach(([x, z], i) => { const v = x * fx + z * fz + (i === this.dir ? 0.12 : 0); if (v > bv) { bv = v; best = i; } }); if (best !== this.dir && (this.hold <= 0 || this.dir === null)) { this.dir = best; this.hold = 0.16; } [mx, mz] = DIRS[this.dir]; } else if (this.hold <= 0) this.dir = null; else if (this.dir !== null) [mx, mz] = DIRS[this.dir];
    // dedo no botão: só bate com a mira em cima
    let q = c.b & ~BTN.PRIMARY; if (seen) { const d = dist2(st, t.st), off = Math.hypot(wrapAngle(ty - input.yaw), tp - input.pitch), tight = Math.max(0.045, 0.75 / Math.max(2, d)), reach = pr.range || pr.speed * pr.life * 0.85; if (off < tight * 1.5 && d < reach + 0.6) this.fire = 0.14; if (off > tight * 2.2) q &= ~(ABILITY_BTN[1] | ABILITY_BTN[2] | ABILITY_BTN[3]); }
    if ((this.fire -= DT) > 0) q |= BTN.PRIMARY; if (this.opt.ban) q &= ~this.opt.ban; return { b: q, mx, mz, yaw: input.yaw, pitch: input.pitch };
  }
}
