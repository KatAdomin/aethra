// Animação por poses. Cada personagem define estilo de movimento e golpes em src/animations/character0X.js.
import { ANIMATIONS } from './animations/index.js'; import { EXTRAS } from './animations/extras.js';

// abreviações usadas nas poses -> ossos do modelo
export const BONES = { hp: 'hips', sp: 'spine', ch: 'chest', nk: 'neck', hd: 'head', uL: 'upperArmL', lL: 'lowerArmL', hL: 'handL', uR: 'upperArmR', lR: 'lowerArmR', hR: 'handR', tL: 'upperLegL', kL: 'lowerLegL', fL: 'footL', tR: 'upperLegR', kR: 'lowerLegR', fR: 'footR' };
const K = Object.keys(BONES), IX = Object.fromEntries(K.map((k, i) => [k, i * 3])), N = K.length * 3 + 3, POS = K.length * 3;   // últimos 3: deslocamento do quadril
const LEGS = new Set(['tL', 'kL', 'fL', 'tR', 'kR', 'fR', 'hp', 'pos']);
const ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: t => t * t * (3 - 2 * t), lin: t => t, back: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2 };

/** Pose {osso:[x,y,z], pos:[x,y,z]} -> vetor; máscara diz quais ossos a pose controla. */
export function compile(pose, base = null) {
  const v = base ? base.slice() : new Float32Array(N);
  for (const k in pose) { if (k === 'ease') continue; const o = k === 'pos' ? POS : IX[k]; if (o === undefined) throw new Error('osso ' + k); v[o] = pose[k][0]; v[o + 1] = pose[k][1]; v[o + 2] = pose[k][2]; }
  return v;
}
/** Golpe: quadros [tempo, pose]. O que um quadro não cita mantém o valor do quadro anterior. */
function compileClip(c) {
  if (c.compiled) return c; const mask = new Uint8Array(N); let prev = null; c.frames = [];
  for (const [t, p] of c.keys) { for (const k in p) if (k !== 'ease') { const o = k === 'pos' ? POS : IX[k]; mask[o] = mask[o + 1] = mask[o + 2] = LEGS.has(k) ? 2 : 1; } prev = compile(p, prev); c.frames.push([t, prev, ease[p.ease || 'io']]); }
  c.mask = mask; c.len = c.keys[c.keys.length - 1][0]; c.compiled = true; return c;
}
function sample(c, t, out) {
  const f = c.frames; let i = 0; while (i < f.length - 1 && f[i + 1][0] <= t) i++;
  const a = f[i], b = f[Math.min(i + 1, f.length - 1)], k = b === a ? 0 : b[2](Math.min(1, (t - a[0]) / (b[0] - a[0]))); for (let j = 0; j < N; j++) out[j] = a[1][j] + (b[1][j] - a[1][j]) * k; return out;
}

export class Animator {
  constructor(ch) {
    this.set = ch.set || ANIMATIONS[ch.id]; this.bones = ch.bones; this.b = K.map(k => ch.bones[BONES[k]]); this.hips = ch.bones.hips; this.hipY = this.hips.position.clone(); this.cur = new Float32Array(N); this.tmp = new Float32Array(N); this.out = new Float32Array(N);
    this.phase = Math.random() * 6; this.t = Math.random() * 10; this.act = null; this.move = 0; this.air = 0; this.dir = 0; this.lean = [0, 0]; this.jolt = 0; this.dead = 0; this.load = 0; this.land = 0; this.wasGround = true; this.idle = compile(this.set.idle); this.airPose = compile(this.set.air); this.deadPose = compile(this.set.dead); this.first = true;
  }
  /** Toca um golpe, pelo nome ou pelo próprio desenho ({ keys }). speed estica/encolhe; hold mantém o último quadro. */
  play(name, { speed = 1, hold = false } = {}) { const c = name.keys ? name : this.set.clips[name] || EXTRAS[name]; if (!c) return; compileClip(c); this.act = { c, t: 0, speed, hold, w: 0, out: 0 }; }
  /** Voltas completas durante um golpe: turn = [início, fim, voltas] gira em pé; roll = [início, fim, voltas] rola para a frente. */
  whirl({ c, t }) {
    const turns = q => { const k = Math.max(0, Math.min(1, (t - q[0]) / (q[1] - q[0]))); return k * k * (3 - 2 * k) * 0.35 + k * 0.65; }, h = this.hips;
    if (c.turn) h.rotation.y += turns(c.turn) * c.turn[2] * Math.PI * 2;
    if (c.roll) { const g = turns(c.roll) * c.roll[2] * Math.PI * 2, y = 0.3, z = 0.12, cs = Math.cos(g), sn = Math.sin(g); h.rotation.x += g; h.position.y += y - (y * cs - z * sn); h.position.z += z - (y * sn + z * cs); }
  }
  stop() { if (this.act) this.act.hold = false; }
  hit(k = 1) { this.jolt = Math.min(1, this.jolt + 0.5 * k); }
  update(dt, s) {
    const S = this.set.style, o = this.out; this.t += dt; const damp = (v, t, r) => v + (t - v) * (1 - Math.exp(-r * dt));
    const sp = Math.hypot(s.vx || 0, s.vz || 0), lx = s.vx || 0, lz = s.vz || 0;      // velocidade local: +x esquerda, +z frente
    this.move = damp(this.move, s.ground ? Math.min(1, sp / 5.5) : 0, 12); this.air = damp(this.air, s.ground ? 0 : 1, 12);
    if (s.ground && !this.wasGround) this.land = 1; this.wasGround = s.ground; this.land = damp(this.land, 0, 9); this.jolt = damp(this.jolt, 0, 9); this.dead = damp(this.dead, s.dead ? 1 : 0, s.dead ? 7 : 20);
    const back = lz < -0.5 ? -1 : 1, ang = sp > 0.5 ? Math.atan2(lx * back, Math.max(0.001, Math.abs(lz))) : 0; this.dir = damp(this.dir, Math.max(-1.1, Math.min(1.1, ang)), 9);
    this.phase += dt * (S.cadence * Math.min(1.45, sp / 6.4)) * back; const m = this.move, P = this.phase, sn = Math.sin(P), cs = Math.cos(P), T = this.t, g = (k, i, v) => { o[IX[k] + i] += v; };
    // base: parado, respirando
    const br = Math.sin(T * S.breath); for (let i = 0; i < N; i++) o[i] = this.idle[i] * (1 - m * (i >= IX.tL && i < POS ? 1 : S.keep)) ;
    g('ch', 0, br * 0.025); g('uL', 2, br * 0.02); g('uR', 2, -br * 0.02); g('hd', 0, -br * 0.015); o[POS + 1] += br * 0.004; this.set.idleExtra?.(g, T, 1 - m);
    // corrida: pernas em contrafase, quadril virado para a direção do passo, tronco mirando à frente
    const A = S.stride * m; g('tL', 0, -sn * A - 0.12 * m); g('tR', 0, sn * A - 0.12 * m); g('kL', 0, (Math.max(0, cs) * S.knee + 0.18) * m); g('kR', 0, (Math.max(0, -cs) * S.knee + 0.18) * m); g('fL', 0, (sn * 0.35 - Math.max(0, cs) * 0.2) * m); g('fR', 0, (-sn * 0.35 - Math.max(0, -cs) * 0.2) * m);
    g('uL', 0, sn * S.arms * m + S.armBias * m); g('uR', 0, -sn * S.arms * m + S.armBias * m); g('lL', 0, -S.elbow * m); g('lR', 0, -S.elbow * m); g('tL', 2, -0.11 * m); g('tR', 2, 0.11 * m);
    g('hp', 1, this.dir + sn * 0.12 * m); g('sp', 1, -this.dir * 0.5 - sn * 0.1 * m); g('ch', 1, -this.dir * 0.5 - sn * 0.12 * m); g('hp', 2, cs * 0.04 * m); g('hp', 0, S.lean * m * back); g('hd', 0, -S.lean * m * 0.6 * back); o[POS + 1] += (Math.abs(cs) * 0.07 - 0.05) * m * S.bounce;
    if (this.air > 0.01) for (let i = 0; i < N; i++) o[i] += (this.airPose[i] - o[i]) * this.air; g('uL', 2, this.air * Math.max(0, -(s.vy || 0)) * 0.04); g('uR', 2, -this.air * Math.max(0, -(s.vy || 0)) * 0.04);
    if (this.land > 0.02) { const k = this.land; o[POS + 1] -= k * 0.12; g('tL', 0, -k * 0.5); g('tR', 0, -k * 0.5); g('kL', 0, k * 0.9); g('kR', 0, k * 0.9); g('sp', 0, k * 0.2); }
    // recarga: as mãos se juntam na frente do peito; um golpe por cima desfaz
    this.load = damp(this.load, s.reload && !this.act ? 1 : 0, 11); if (this.load > 0.01) { const k = this.load, w = Math.sin(T * 13) * 0.12; for (const [q, sd] of [['L', -1], ['R', 1]]) { g('u' + q, 0, -0.62 * k); g('u' + q, 2, sd * -0.16 * k); g('l' + q, 0, (-1.15 + w * sd) * k); } g('hd', 0, 0.2 * k); g('ch', 0, 0.08 * k); }
    // golpe por cima: parado usa o corpo todo; andando, só da cintura para cima
    const a = this.act; if (a) {
      a.t += dt * a.speed; const end = a.t >= a.c.len && !a.hold; a.w = end ? Math.max(0, a.w - dt / 0.16) : Math.min(1, a.w + dt / (a.c.fade ?? 0.06)); sample(a.c, Math.min(a.t, a.c.len), this.tmp);
      const legs = a.c.full ? 1 : (1 - m) * (1 - this.air); for (let i = 0; i < N; i++) { const q = a.c.mask[i]; if (q) o[i] += (this.tmp[i] - o[i]) * a.w * (q === 2 ? legs : 1); } if (end && a.w <= 0) this.act = null;
    }
    const pt = s.pitch || 0; g('sp', 0, -pt * 0.25); g('ch', 0, -pt * 0.35); g('hd', 0, -pt * 0.3); if (this.jolt > 0.01) { g('ch', 0, -this.jolt * 0.35); g('hd', 0, -this.jolt * 0.3); g('uL', 2, this.jolt * 0.25); g('uR', 2, -this.jolt * 0.25); }
    if (this.dead > 0.01) for (let i = 0; i < N; i++) o[i] += (this.deadPose[i] - o[i]) * this.dead;
    const r = this.first ? 1 : 1 - Math.exp(-32 * dt); this.first = false; for (let i = 0; i < N; i++) this.cur[i] += (o[i] - this.cur[i]) * r;
    for (let i = 0; i < this.b.length; i++) this.b[i].rotation.set(this.cur[i * 3], this.cur[i * 3 + 1], this.cur[i * 3 + 2]); this.hips.position.set(this.hipY.x + this.cur[POS], this.hipY.y + this.cur[POS + 1], this.hipY.z + this.cur[POS + 2]);
    if (a) this.whirl(a); if (this.set.bones && (this.bones.halo || this.bones.wheel)) this.set.bones(this.bones, dt, s, this);   // ossos que só este personagem tem
  }
}
