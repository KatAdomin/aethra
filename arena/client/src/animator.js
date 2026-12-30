// Dá vida ao corpo. Cada quadro: monta a pose desejada (parado, correndo, no ar, golpe por cima), deixa cada parte do corpo
// ir atrás dela com a própria mola e, por fim, dobra as pernas para os pés pisarem de verdade.
// O jeito de cada personagem está em src/animations/character0X.js; as curvas, em src/motion/.
import { ANIMATIONS } from './animations/index.js'; import { EXTRAS } from './animations/extras.js';
import { BONES, K, IX, POS, N, clamp, smooth, compile, compileClip, sample } from './motion/clip.js'; import { GAIT, ankle, measure, reach, rise, step } from './motion/legs.js'; import { fallOf } from './motion/fall.js';
export { BONES, compile };

const { PI, sin, cos, abs, min, max, hypot, exp, sqrt } = Math, TAU = PI * 2, wrap = a => a - TAU * Math.round(a / TAU), toward = (v, t, r, dt) => v + (t - v) * (1 - exp(-r * dt));
// Molas: [vezes por segundo, amortecimento]. Quadril firme, mãos e cabeça soltas: chegam depois e passam um pouco do ponto.
const SPRING = { hp: [7, 0.85], sp: [7, 0.8], ch: [6.6, 0.72], nk: [5.4, 0.7], hd: [5, 0.62], uL: [6.6, 0.62], lL: [6.4, 0.56], hL: [4.8, 0.44], uR: [6.6, 0.62], lR: [6.4, 0.56], hR: [4.8, 0.44], tL: [8, 0.8], kL: [8, 0.8], fL: [7, 0.7], tR: [8, 0.8], kR: [8, 0.8], fR: [7, 0.7], pos: [6, 0.66] };
const NAMES = [...K, 'pos'], TEMPER = { quick: 1, loose: 1, drag: 1, look: 1, shift: 1, hips: 0.32, sink: 1, brace: 1, dive: 1 };
// Atordoado: joelhos moles, braços pendurados, cabeça rodando.
const DAZE = compile({ pos: [0, -0.09, 0], sp: [0.12, 0, 0], ch: [0.24, 0, 0], hd: [0.3, 0, 0], uL: [-0.05, 0, 0.14], lL: [-0.2, 0, 0], uR: [-0.05, 0, -0.14], lR: [-0.2, 0, 0], tL: [-0.2, 0, 0.1], tR: [-0.05, 0, -0.12] });
const A = [0, 0, 0], S3 = [0, 0, 0], T3 = [0, 0, 0], W3 = [0, 0, 0];

/** O que não muda de um boneco para outro do mesmo personagem: prepara uma vez. */
const READY = new WeakMap();
function prepare(set) {
  let r = READY.get(set); if (r) return r; const S = set.style, t = { ...TEMPER, ...set.temper }, idle = compile(set.idle);
  const run = set.run ? compile({ uL: [0, 0, 0.1], lL: [-0.3, 0, 0], uR: [0, 0, -0.1], lR: [-0.3, 0, 0], ...set.run }) : idle.slice(); if (!set.run) { for (let i = 0; i < N; i++) if (i < IX.tL || i >= POS) run[i] *= 1 - S.keep; for (const q of ['L', 'R']) { run[IX['u' + q]] += S.armBias; run[IX['l' + q]] -= S.elbow; } }
  for (let i = IX.tL; i < POS; i++) run[i] = 0; for (let i = POS; i < N; i++) run[i] = 0;
  r = { t, idle, run, air: compile(set.air), fly: compile(set.fly || {}, compile(set.air)), G: { ...GAIT, kick: GAIT.kick * S.knee, lift: GAIT.lift * S.knee, ...set.gait }, fall: compileClip(fallOf(set), set.idle), load: set.reload && compileClip(set.reload, set.idle), fidgets: (set.fidgets || []).map(c => compileClip(c, set.idle)),
    springs: NAMES.map(k => [SPRING[k][0] * t.quick * TAU, clamp(SPRING[k][1] / (k === 'pos' ? 1 : t.loose), 0.24, 0.96)]) };
  READY.set(set, r); return r;
}

export class Animator {
  constructor(ch) {
    this.set = ch.set || ANIMATIONS[ch.id]; this.bones = ch.bones; this.b = K.map(k => ch.bones[BONES[k]]); this.hips = ch.bones.hips; this.hipY = this.hips.position.clone(); this.R = prepare(this.set); this.cur = new Float32Array(N); this.vel = new Float32Array(N); this.tmp = new Float32Array(N); this.out = new Float32Array(N);
    this.phase = Math.random() * 6; this.t = Math.random() * 40; this.act = null; this.move = 0; this.air = 0; this.dir = 0; this.jolt = 0; this.dead = 0; this.deadT = 0; this.load = 0; this.loadT = 0; this.land = 0; this.wasGround = true; this.first = true;
    this.seed = Math.random() * 100; this.breath = Math.random() * 6; this.tired = 0; this.stun = 0; this.fly = 0; this.hurt = 0; this.stuck = 0; this.look = [0, 0, 0, 0]; this.lookT = 0; this.rest = 0; this.nextFidget = 5 + Math.random() * 6; this.fidget = -1;
    this.wv = [0, 0]; this.acc = [0, 0]; this.lean = [0, 0]; this.yaw = null; this.spin = 0; this.stand = null; this.foot = [{ p: [0, 0, 0], a: [0, 0], on: false }, { p: [0, 0, 0], a: [0, 0], on: false }]; this.flip = 1; this.legs = ['L', 'R'].map(s => measure(ch.bones, s, this.hipY.y)); this.spin = 0;
  }
  /** Toca um golpe, pelo nome ou pelo próprio desenho ({ keys }). speed estica/encolhe; hold mantém o último quadro. */
  play(name, { speed = 1, hold = false } = {}) { const c = name.keys ? name : this.set.clips[name] || EXTRAS[name]; if (!c) return; compileClip(c, this.set.idle); this.act = { c, t: 0, speed, hold, w: 0, out: 0 }; this.rest = 0; }
  /** Voltas completas durante um golpe: turn = [início, fim, voltas] gira em pé; roll = [início, fim, voltas] rola para a frente. */
  whirl({ c, t }) {
    const turns = q => { const k = clamp((t - q[0]) / (q[1] - q[0]), 0, 1); return k * k * (3 - 2 * k) * 0.35 + k * 0.65; }, h = this.hips;
    if (c.turn) h.rotation.y += turns(c.turn) * c.turn[2] * PI * 2;
    if (c.roll) { const g = turns(c.roll) * c.roll[2] * PI * 2, y = 0.3, z = 0.12, cs = cos(g), sn = sin(g); h.rotation.x += g; h.position.y += y - (y * cs - z * sn); h.position.z += z - (y * sn + z * cs); }
  }
  stop() { if (this.act) this.act.hold = false; }
  /** Levou um golpe. k: força (1 = 50 de dano); x, z: para onde ele empurra, visto do personagem. */
  hit(k = 1, x = 0, z = -1) {
    this.jolt = min(1, this.jolt + 0.3 * k); const f = min(3.2, 1 + k * 1.1) / sqrt(this.R.t.sink), v = this.vel, g = (b, i, q) => { v[IX[b] + i] += q * f; }; this.rest = 0; if (this.fidget >= 0 && this.act?.soft) this.act.hold = false, this.act.cut = true;
    this.blow = min(1, (this.blow || 0) * 0.5 + 0.2 + k * 0.4); this.push = [x, z]; this.wring = x || (Math.random() < 0.5 ? -1 : 1);
    g('ch', 0, z * 9); g('ch', 2, -x * 9); g('ch', 1, (x || (Math.random() - 0.5)) * 7); g('sp', 0, z * 5); g('sp', 2, -x * 5); g('hd', 0, z * 11); g('hd', 2, -x * 12); g('uL', 2, 7); g('uR', 2, -7); g('uL', 0, -z * 6); g('uR', 0, -z * 6); g('lL', 0, -6); g('lR', 0, -6); v[POS] += x * 0.9 * f; v[POS + 1] -= 0.9 * f; v[POS + 2] += z * 0.9 * f;
  }
  /** O golpe pegou em cheio: os dois param por um instante. */
  stick(t) { this.stuck = max(this.stuck, t); }
  /** Cena com poses exatas (MVP): sem molas nem pés presos, o que foi desenhado é o que aparece. */
  exact(dt) {
    const a = this.act, o = this.out, E = this.R.idle; a.t += dt * a.speed; const end = a.t >= a.c.len && !a.hold; a.w = end ? max(0, a.w - dt / 0.16) : min(1, a.w + dt / (a.c.fade ?? 0.06)); sample(a.c, min(a.t, a.c.len), this.tmp, 0);
    for (let i = 0; i < N; i++) o[i] = E[i] + (a.c.mask[i] ? (this.tmp[i] - E[i]) * a.w : 0); if (this.jolt > 0.01) { o[IX.ch] -= this.jolt * 0.35; o[IX.hd] -= this.jolt * 0.3; } const r = this.first ? 1 : 1 - exp(-32 * dt); this.first = false; for (let i = 0; i < N; i++) { this.cur[i] += (o[i] - this.cur[i]) * r; this.vel[i] = 0; } this.apply(); if (end && a.w <= 0) this.act = null; this.whirl(a);
  }
  apply() { const c = this.cur; for (let i = 0; i < this.b.length; i++) this.b[i].rotation.set(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]); this.hips.position.set(this.hipY.x + c[POS], this.hipY.y + c[POS + 1], this.hipY.z + c[POS + 2]); }

  update(dt, s) {
    this.t += dt; this.jolt = toward(this.jolt, 0, 9, dt); if (this.act?.c.raw) { this.exact(dt); this.set.bones?.(this.bones, dt, s, this); return; }
    if (this.stuck > 0) { this.stuck -= dt; dt *= 0.06; }
    const { t: Q, G, idle, run, air, fly, springs } = this.R, S = this.set.style, o = this.out, T = this.t, g = (k, i, v) => { o[IX[k] + i] += v; };
    // ---- o que o corpo está fazendo
    const vx = s.vx || 0, vz = s.vz || 0, vy = s.vy || 0, sp = hypot(vx, vz), big = this.set.size || 1, yaw = s.yaw || 0, cy = cos(yaw), sy = sin(yaw), ground = !!s.ground, dead = !!s.dead;      // velocidade local: +x esquerda, +z frente
    this.move = toward(this.move, ground && !dead ? min(1, sp * big / 5) : 0, ground && sp > 2 ? 13 : 10, dt); this.air = toward(this.air, ground ? 0 : 1, ground ? 16 : 13, dt); this.fly = toward(this.fly, s.fly && !ground ? 1 : 0, 6, dt); this.stun = toward(this.stun, s.stun && !dead ? 1 : 0, 9, dt); this.hurt = toward(this.hurt, s.hurt || 0, 2, dt); this.tired = toward(this.tired, this.move, this.move > this.tired ? 0.25 : 0.4, dt);
    if (ground && !this.wasGround) { const k = clamp(-(this.fallV || 0) / 13, 0.25, 1); this.land = max(this.land, k); this.vel[IX.uL + 2] += 5 * k; this.vel[IX.uR + 2] -= 5 * k; this.vel[IX.hd] += 5 * k; } else if (!ground && this.wasGround && vy > 2) { this.flip = -this.flip; this.vel[IX.ch] -= 4; this.vel[IX.hd] -= 3; this.vel[POS + 1] += 0.6; }
    this.wasGround = ground; if (!ground) this.fallV = min(0, vy); this.land = toward(this.land, 0, 6.5, dt);
    // aceleração no mundo: o corpo se joga para onde vai e segura quando freia
    const wx = vx * cy + vz * sy, wz = vz * cy - vx * sy, q = dt > 1e-5 ? 1 / dt : 0, ax = clamp((wx - this.wv[0]) * q, -60, 60), az = clamp((wz - this.wv[1]) * q, -60, 60); if (this.first) this.acc = [0, 0]; else { this.acc[0] = toward(this.acc[0], ax, 9, dt); this.acc[1] = toward(this.acc[1], az, 9, dt); } this.wv = [wx, wz];
    this.lean[0] = clamp((this.acc[0] * cy - this.acc[1] * sy) * 0.011, -0.24, 0.24); this.lean[1] = clamp((this.acc[1] * cy + this.acc[0] * sy) * 0.011, -0.24, 0.26); const dy = this.yaw === null ? 0 : wrap(yaw - this.yaw); this.yaw = yaw; this.turn2 = toward(this.turn2 || 0, clamp(dy * q, -9, 9), 10, dt);
    // parou de repente: um pé trava na frente, o corpo joga o peso para trás e assenta
    if (ground && sp > 4) { this.ran = [vx / sp, vz / sp]; this.ranT = 0.12; } else if ((this.ranT = (this.ranT || 0) - dt) > 0 && sp < 1.5 && ground) { this.brake = 1; this.bd = this.ran; this.lead = sin(this.phase) > 0 ? 0 : 1; this.ranT = 0; } this.brake = sp > 2.5 || !ground ? 0 : toward(this.brake || 0, 0, 5.5, dt); if (this.brake > 0.01) this.stopLean = this.brake * smooth(min(1, (1 - this.brake) * 6 + 0.3)); else this.stopLean = 0;
    const m = this.move, still = 1 - m, a = this.act, calm = still * (1 - this.air) * (a ? 1 - a.w * 0.8 : 1);
    // ---- parado: respira, troca o peso de perna, olha em volta
    this.breath += dt * S.breath * (1 + this.tired * 1.1 + this.hurt * 0.6); const br = sin(this.breath), ba = 1 + this.tired * 1.4 + this.hurt, n1 = (sin(T * 0.31 + this.seed) + sin(T * 0.53 + this.seed * 2)) * 0.5, n2 = sin(T * 0.41 + this.seed * 3);
    for (let i = 0; i < N; i++) o[i] = idle[i] + (run[i] - idle[i]) * m;
    g('ch', 0, br * 0.026 * ba); g('sp', 0, -sin(this.breath - 0.4) * 0.014 * ba); g('uL', 2, br * 0.022 * ba); g('uR', 2, -br * 0.022 * ba); g('hd', 0, -sin(this.breath - 0.7) * 0.018 * ba); o[POS + 1] += sin(this.breath - 0.3) * 0.004 * ba * still;
    const sh = Q.shift * calm; o[POS] += n1 * 0.02 * sh; g('hp', 2, n1 * 0.035 * sh); g('sp', 2, -n1 * 0.03 * sh); g('ch', 2, -n1 * 0.02 * sh); g('hp', 1, n2 * 0.04 * sh); g('ch', 1, -n2 * 0.05 * sh);
    if ((this.lookT -= dt) <= 0) { const far = Math.random() < 0.45 ? 1 : 0.25; this.lookT = 0.7 + Math.random() * 2.6; this.look[2] = (Math.random() * 2 - 1) * 0.55 * far; this.look[3] = (Math.random() * 1.6 - 1) * 0.12 * far; } for (let i = 0; i < 2; i++) this.look[i] = toward(this.look[i], this.look[i + 2], 9, dt);
    const lk = Q.look * calm * (1 - this.stun); g('hd', 1, this.look[0] * 0.65 * lk); g('nk', 1, this.look[0] * 0.25 * lk); g('ch', 1, this.look[0] * 0.14 * lk); g('hd', 0, this.look[1] * lk); this.set.idleExtra?.(g, T, still);
    if (this.hurt > 0.02) { const h = this.hurt, w = h * calm; g('ch', 0, 0.16 * h); g('sp', 0, 0.1 * h); g('hd', 0, 0.08 * h); o[POS + 1] -= 0.03 * w; g('uL', 0, -0.35 * w); g('lL', 0, -0.9 * w); g('uL', 2, -0.12 * w); }
    // ---- correndo: o quadril gira e balança com a passada, o peito responde ao contrário, os braços chegam atrasados
    // a perna tem tamanho: se o passo ficaria maior do que ela, primeiro o apoio encurta e depois o ritmo sobe. Assim o pé nunca escorrega.
    const wide = G.span * this.legs[0].len; let rate = S.cadence * clamp(sp * big / 6.4, sp > 0.3 ? 0.55 : 0, 1.45), duty = G.duty; if (sp > 0.3) { duty = clamp(wide * rate / (sp * TAU), min(G.duty, max(0.22, G.duty * 0.68)), G.duty); rate = min(23, max(rate, sp * duty * TAU / wide)); } this.rate = rate; this.duty = duty = toward(this.duty ?? duty, duty, 12, dt);
    this.phase += dt * rate; const P = this.phase, back = vz < -0.5 ? -1 : 1, ang = sp > 0.5 ? Math.atan2(vx * back, max(0.001, abs(vz))) : 0; this.dir = toward(this.dir, clamp(ang, -1.1, 1.1), 9, dt); const dx = sp > 0.3 ? vx / sp : 0, dz = sp > 0.3 ? vz / sp : 1, D = this.dir, dt2 = duty * PI;
    if (m > 0.004) {
      const c1 = cos(P), c2 = cos(P - 0.35), side = cos(P - dt2), up = cos(2 * (P - dt2)), up2 = cos(2 * (P - dt2) - 0.8), B = S.bounce, am = S.arms * m;
      o[POS] -= side * G.sway * m; o[POS + 1] -= (G.crouch + up * 0.03 * B) * m; g('hp', 2, -side * G.roll * m); g('sp', 2, side * G.roll * 0.8 * m); g('ch', 2, side * G.roll * 0.4 * m);
      g('hp', 1, (D * 0.8 + c1 * G.twist * back) * m); g('sp', 1, (-D * 0.36 - c2 * G.coil * 0.6 * back) * m); g('ch', 1, (-D * 0.44 - c2 * G.coil * back - c1 * G.twist * 0.5 * back) * m); g('hd', 1, (c2 * G.coil * 1.4 * back) * G.head * m);
      g('hp', 0, S.lean * m * (dz > 0 ? dz : dz * 0.5)); g('hp', 2, -S.lean * 0.45 * dx * m); g('sp', 0, up2 * 0.035 * B * m); g('ch', 0, up2 * 0.03 * B * m); g('hd', 0, (-S.lean * 0.75 * dz - up2 * 0.06 * B * G.head) * m); g('hd', 2, (S.lean * 0.3 * dx - side * G.roll * 0.2) * m);
      const L = (G.armL ?? 1) * am, R = (G.armR ?? 1) * am; g('uL', 0, c2 * L * 0.95 * back); g('uR', 0, -c2 * R * 0.95 * back); g('lL', 0, (c2 * 0.5 - 0.1) * L * back); g('lR', 0, (-c2 * 0.5 - 0.1) * R * back); g('uL', 2, -max(0, -c2) * 0.16 * L); g('uR', 2, max(0, c2) * 0.16 * R); g('uL', 2, up2 * 0.03 * B * m); g('uR', 2, -up2 * 0.03 * B * m);
    }
    g('hp', 0, this.lean[1] * 0.7); g('sp', 0, this.lean[1] * 0.3); g('hp', 2, -this.lean[0] * 0.8); g('hd', 0, -this.lean[1] * 0.7); g('hd', 2, this.lean[0] * 0.6); o[POS + 1] -= abs(this.lean[1]) * 0.12 * (1 - this.air); if (this.stopLean) { const k = this.stopLean, [bx, bz] = this.bd; g('hp', 0, -0.2 * bz * k); g('hp', 2, 0.2 * bx * k); g('ch', 0, 0.16 * bz * k); g('hd', 0, 0.1 * k); g('uL', 0, -0.3 * bz * k); g('uR', 0, -0.3 * bz * k); g('uL', 2, 0.35 * k); g('uR', 2, -0.35 * k); o[POS + 1] -= 0.1 * k; }
    // ---- no ar: sobe esticado, encolhe no alto e procura o chão na descida
    if (this.air > 0.004) {
      const w = this.air, up = clamp(vy / 9, 0, 1), dn = clamp(-vy / 13, 0, 1), F = this.fly, fl = sin(T * 12) * dn; for (let i = 0; i < N; i++) { let j = i, sg = 1; if (this.flip < 0 && F < 0.5 && i >= IX.tL && i < POS) { j = i < IX.tR ? i + 9 : i - 9; if (i % 3) sg = -1; } let v = air[j] * sg; if (i >= IX.tL && i < POS) v *= 1 - up * 0.35 - dn * 0.45; o[i] += (v + (fly[i] - v) * F - o[i]) * w; }
      const f = w * (1 - F); g('ch', 0, (-up * 0.12 + dn * 0.14) * f); g('hp', 0, clamp(vz * 0.02, -0.16, 0.2) * f); g('hp', 2, -clamp(vx * 0.02, -0.16, 0.16) * f); g('uL', 2, dn * 0.6 * f); g('uR', 2, -dn * 0.6 * f); g('uL', 0, (-dn * 0.3 + fl * 0.08) * f); g('uR', 0, (-dn * 0.3 - fl * 0.08) * f); g('tL', 0, fl * 0.07 * f); g('tR', 0, -fl * 0.07 * f); g('fL', 0, up * 0.5 * f); g('fR', 0, up * 0.5 * f); g('hd', 0, dn * 0.2 * f);
      if (F > 0.01) { const k = F * w, pt = clamp(vz / 11, -0.45, 1) * Q.dive, bk = clamp(vx / 11, -1, 1), h = 1 - min(1, sp / 6), U = T * 2.3; g('hp', 0, (pt * 0.75 + h * 0.03 * sin(U)) * k); g('hp', 2, (-bk * 0.45 + clamp(this.turn2 * 0.09, -0.4, 0.4)) * k); g('ch', 0, -pt * 0.22 * k); g('hd', 0, -pt * 0.42 * k); g('hd', 2, bk * 0.25 * k); g('tL', 0, (pt * 0.3 + sin(U) * 0.1) * k); g('tR', 0, (pt * 0.25 + sin(U - 1.2) * 0.1) * k); g('kL', 0, sin(U - 0.8) * 0.13 * k); g('kR', 0, sin(U - 2) * 0.13 * k); g('uL', 2, (0.06 + sin(U * 0.8) * 0.09) * k); g('uR', 2, -(0.06 + sin(U * 0.8 - 0.4) * 0.09) * k); o[POS + 1] += (sin(U) * 0.05 * h + clamp(vy * 0.004, -0.04, 0.04)) * k; }
    }
    // ---- levou um golpe: o corpo dobra para onde foi empurrado e volta aos poucos
    if (this.blow > 0.01) { const k = this.blow / Q.sink ** 0.5, [x, z] = this.push; g('ch', 0, z * 0.3 * k); g('sp', 0, z * 0.2 * k); g('hd', 0, z * 0.32 * k); g('ch', 2, -x * 0.3 * k); g('sp', 2, -x * 0.18 * k); g('hd', 2, -x * 0.35 * k); g('ch', 1, this.wring * 0.34 * k); g('hd', 1, -this.wring * 0.2 * k); g('uL', 2, 0.42 * k); g('uR', 2, -0.42 * k); g('uL', 0, -z * 0.3 * k); g('uR', 0, -z * 0.3 * k); o[POS] += x * 0.09 * k * still; o[POS + 2] += z * 0.1 * k * still; o[POS + 1] -= 0.05 * k * still; this.blow = toward(this.blow, 0, 6.5, dt); }
    if (this.land > 0.01) { const k = this.land * this.land * Q.sink; o[POS + 1] -= k * 0.24; g('hp', 0, k * 0.16); g('sp', 0, k * 0.24); g('ch', 0, k * 0.16); g('hd', 0, -k * 0.3); g('uL', 2, k * 0.4); g('uR', 2, -k * 0.4); g('uL', 0, k * 0.2); g('uR', 0, k * 0.2); if (this.air > 0.5) { g('tL', 0, -k * 0.5); g('tR', 0, -k * 0.5); g('kL', 0, k * 0.9); g('kR', 0, k * 0.9); } }
    // ---- recarga: cada um do seu jeito; um golpe por cima desfaz
    this.load = toward(this.load, s.reload && !a && !dead ? 1 : 0, 11, dt); this.loadT = s.reload && !a ? this.loadT + dt : this.load > 0.05 ? this.loadT + dt : 0; if (this.load > 0.01) {
      const k = this.load, c = this.R.load; if (c) { sample(c, min(c.len, this.loadT / (s.reloadFor || 1.4) * c.len), this.tmp, Q.drag); const legs = still * (1 - this.air); for (let i = 0; i < N; i++) if (c.mask[i]) o[i] += (this.tmp[i] - o[i]) * k * (c.mask[i] === 2 ? legs : 1); }
      else { const w = sin(T * 13) * 0.12; for (const [u, sd] of [['L', -1], ['R', 1]]) { g('u' + u, 0, -0.62 * k); g('u' + u, 2, sd * -0.16 * k); g('l' + u, 0, (-1.15 + w * sd) * k); } g('hd', 0, 0.2 * k); g('ch', 0, 0.08 * k); }
    }
    // ---- gesto de quem está à toa: só quando nada acontece, e qualquer coisa interrompe
    if (m > 0.1 || this.air > 0.1 || s.reload || dead || this.stun > 0.1 || a && !a.soft) this.rest = 0; else this.rest += dt; if (a?.soft && this.rest === 0) a.cut = true;
    if (!a && this.rest > this.nextFidget && this.R.fidgets.length) { this.rest = 0; this.nextFidget = 6 + Math.random() * 7; this.fidget = (this.fidget + 1) % this.R.fidgets.length; this.act = { c: this.R.fidgets[this.fidget], t: 0, speed: 1, hold: false, w: 0, soft: true }; }
    // ---- golpe por cima: parado usa o corpo todo; andando, só da cintura para cima
    let hop = 0, sole = 1; if (a) {
      const c = a.c, tm = this.tmp; a.t += dt * a.speed; const end = a.cut || a.t >= c.len + 0.03 && !a.hold; a.w = end ? max(0, a.w - dt / (a.cut ? 0.14 : 0.24)) : min(1, a.w + dt / (a.soft ? 0.22 : c.fade ?? 0.05)); sample(c, a.t, tm, Q.drag);
      const w = smooth(a.w), legs = c.full ? 1 : still * (1 - this.air), M = c.mask; for (let i = 0; i < N; i++) { const u = M[i]; if (u) o[i] += (tm[i] - o[i]) * w * (u === 2 ? legs : 1); }
      // golpe desenhado só da cintura para cima: as pernas armam a base sozinhas, e o peso vai com o braço
      if (!M[IX.tL] && !M[POS] && !a.soft && c.len < 2.1) { const q = w * still * (1 - this.air) * Q.brace, fw = clamp(-(min(tm[IX.uL], tm[IX.uR]) + 0.9), -0.4, 1) * 0.5 + 0.5, L = (tm[IX.ch + 1] || 0) >= 0 ? 1 : -1; this.side = toward(this.side ?? L, L, 14, dt); const d = this.side * 0.5; g('tL', 0, (0.05 - d * 0.62) * q); g('tR', 0, (0.05 + d * 0.62) * q); g('kL', 0, 0.3 * q); g('kR', 0, 0.3 * q); g('tL', 2, 0.13 * q); g('tR', 2, -0.13 * q); o[POS + 1] -= 0.075 * q; o[POS + 2] += (fw - 0.35) * 0.09 * q; g('hp', 0, (fw - 0.4) * 0.16 * q); }
      // o que o desenho não disse: a cabeça continua no alvo e o quadril empurra o golpe
      const tw = (tm[IX.ch + 1] * (M[IX.ch] ? 1 : 0) + tm[IX.sp + 1] * (M[IX.sp] ? 1 : 0)) * w; if (!M[IX.hd]) { g('hd', 1, -tw * 0.55); g('nk', 1, -tw * 0.2); } if (!M[IX.hp]) { g('hp', 1, tw * Q.hips * still * (1 - this.air)); g('hp', 0, abs(tw) * 0.05); } if (!M[POS]) { o[POS + 1] -= abs(tw) * 0.045 * still; o[POS] += tw * 0.03 * still; }
      if (c.air && ground) { const u = clamp((a.t - c.air[0]) / (c.air[1] - c.air[0]), 0, 1); hop = 4 * u * (1 - u) * (c.air[2] ?? 0.45) * w; o[POS + 1] += hop; } if (c.roll) { const u = clamp((a.t - c.roll[0]) / (c.roll[1] - c.roll[0]), 0, 1); if (u > 0 && u < 1) sole = 0; } if (c.loft) sole = 0; if (end && a.w <= 0) this.act = null;
    }
    if (this.stun > 0.01) { const k = this.stun, c = T * 5.2; for (let i = 0; i < N; i++) if (i < IX.tL || i >= POS) o[i] += (DAZE[i] - o[i]) * k * 0.85; g('hd', 0, sin(c) * 0.24 * k); g('hd', 2, cos(c) * 0.28 * k); g('ch', 2, cos(c - 0.6) * 0.1 * k); g('hp', 2, -cos(c - 0.9) * 0.05 * k); o[POS] += cos(c - 0.9) * 0.03 * k; }
    const pt = (s.pitch || 0) * (1 - this.stun); g('sp', 0, -pt * 0.22); g('ch', 0, -pt * 0.34); g('nk', 0, -pt * 0.1); g('hd', 0, -pt * 0.24);
    // ---- caído
    if (dead) this.deadT += dt; else if (this.dead > 0) { this.deadT = 0; this.dead = 0; this.first = true; } if (dead) { this.dead = min(1, this.dead + dt / 0.07); sample(this.R.fall, min(this.deadT, this.R.fall.len), this.tmp, Q.drag); for (let i = 0; i < N; i++) o[i] += (this.tmp[i] - o[i]) * this.dead; this.act = null; }
    this.settle(dt, s, m, hop, sole * (1 - this.air) * (1 - this.dead), P, dx, dz, sp, dy);
    if (this.act) this.whirl(this.act); this.set.bones?.(this.bones, dt, s, this);   // ossos que só este personagem tem
  }
  /** Molas em cada osso e, com o personagem no chão, os pés no lugar. */
  settle(dt, s, m, hop, plant, P, dx, dz, sp, dy) {
    const { G, springs } = this.R, S = this.set.style, o = this.out, c = this.cur, v = this.vel, hy = this.hipY, F = this.foot, step1 = this.stand; let lowY = 0; const still = 1 - m, TL = IX.tL;
    // girar parado: os pés ficam, o quadril torce e, quando não dá mais, um passo de cada vez
    if (m > 0.35 || this.air > 0.3 || s.yaw === undefined) this.stand = { off: 0, k: 1, from: 0 }; else if (step1) { step1.off = clamp(step1.off - dy, -1.5, 1.5); if (step1.k >= 1 && abs(step1.off) > 0.62) { step1.k = 0; step1.from = step1.off; step1.lead = step1.off > 0 ? 1 : 0; } if (step1.k < 1) { const was = smooth(step1.k); step1.k = min(1, step1.k + dt / 0.3); const now = smooth(step1.k); step1.off *= was >= 1 ? 0 : (1 - now) / (1 - was); } } else this.stand = { off: 0, k: 1, from: 0 };
    const Y = this.stand, off = Y.off * still * plant; if (off) { o[IX.hp + 1] += off * 0.62; o[IX.sp + 1] -= off * 0.28; o[IX.ch + 1] -= off * 0.34; }
    // onde a pose põe os pés (antes das molas), com o mais baixo encostado no chão
    const legs = this.legs, hip = [o[0], o[1], o[2]], T = this.goal ||= [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]; if (plant > 0.004) {
      let low = 9; for (let i = 0; i < 2; i++) { const L = legs[i], j = TL + i * 9, t = T[i]; ankle(L, hip, hy.x + o[POS], hy.y + o[POS + 1], hy.z + o[POS + 2], [o[j], o[j + 1], o[j + 2]], max(0.01, o[j + 3]), t); t[3] = hip[0] + o[j] + o[j + 3] + o[j + 6]; if (abs(t[3]) < 0.3) t[3] *= 0.25; t[4] = o[j + 1] + o[j + 7] + hip[1]; t[5] = t[1] - L.home[1]; low = min(low, t[1] - L.home[1] - rise(clamp(t[3], -1, 1.3))); }
      lowY = hop > 0.02 ? max(0, -low) : -low; lowY = clamp(lowY, -0.5, 0.6) * still; const cs = cos(off), sn = sin(off); for (let i = 0; i < 2; i++) { const t = T[i], x = t[0], z = t[2], L = legs[i];
        // pé quase no chão vai para o chão. O de trás tem mais folga: joelho dobrado para trás é base, não chute
        const behind = z < o[POS + 2] - 0.02, high = t[5] + lowY, w = hop > 0.02 ? 0 : 1 - smooth(clamp((high - (behind ? 0.24 : 0.09)) / (behind ? 0.2 : 0.09), 0, 1)); if (w) { const p2 = behind ? clamp(t[3] * 0.7, 0, 0.75) : clamp(t[3], -0.3, 0.4); t[3] += (p2 - t[3]) * w; t[1] += (L.home[1] - lowY + rise(t[3]) - t[1]) * w; } if (this.brake > 0.01) { const f = (i === this.lead ? 0.26 : -0.16) * this.brake; t[0] += this.bd[0] * f; t[2] += this.bd[1] * f; if (i === this.lead) t[3] -= 0.22 * this.brake; else t[3] += 0.3 * this.brake; }
         t[0] = x * cs + z * sn; t[2] = z * cs - x * sn; t[4] += off; t[1] += lowY; if (Y.k < 1) { const u = clamp(Y.k * 2 - (i === Y.lead ? 0 : 1), 0, 1); t[1] += sin(PI * u) * 0.09; } }
      o[POS + 1] += lowY;
    }
    if (this.first) { c.set(o); v.fill(0); } else for (let b = 0; b < springs.length; b++) {   // mola exata: o resultado não depende da taxa de quadros
      const [w, z] = springs[b], wd = w * sqrt(1 - z * z), e = exp(-z * w * dt), cs = cos(wd * dt), sn = sin(wd * dt); for (let i = b * 3; i < b * 3 + 3; i++) { const d = c[i] - o[i], u = v[i]; c[i] = o[i] + e * (d * cs + (u + z * w * d) / wd * sn); v[i] = e * (u * cs - (u * z * w + w * w * d) / wd * sn); }
    }
    if (plant > 0.004) {
      const V = sp, rate = this.rate || 1, d = this.duty, big = G.span * legs[0].len, span = min(V * d * TAU / rate, big), g = m * m * (3 - 2 * m), hx = hy.x + c[POS], hh = hy.y + c[POS + 1], hz = hy.z + c[POS + 2], H = [c[0], c[1], c[2]], twist = this.dir * 0.75; for (let i = 0; i < 2; i++) {
        const L = legs[i], f = F[i], t = T[i], j = TL + i * 9; // parado: o pé vai para o lugar novo levantando do chão, sem arrastar
        const far = hypot(t[0] - f.p[0], t[2] - f.p[2]), snap = this.first || !f.on || g > 0.9, r = 1 - exp(-17 * dt); for (let q = 0; q < 3; q++) f.p[q] = snap ? t[q] : f.p[q] + (t[q] - f.p[q]) * r; for (let q = 0; q < 2; q++) f.a[q] = snap ? t[3 + q] : f.a[q] + (t[3 + q] - f.a[q]) * r; f.on = true; let x = f.p[0], y = f.p[1] + (snap ? 0 : min(0.07, far * 0.35)), z = f.p[2], pitch = f.a[0], turnY = f.a[1];
        if (g > 0.002) { const u = (((P - (i ? 0 : PI)) / TAU) % 1 + 1) % 1; step(u, span, G, min(1, V / 5), S3, d); const fx = L.home[0] * G.width + dx * S3[0], fz = L.home[2] + 0.02 + dz * S3[0] + (abs(dx) > 0.4 ? L.s * 0.05 * dx : 0), pp = S3[2] * (dz >= 0 ? max(0.35, dz) : 0.35), fy = L.home[1] + S3[1] + rise(pp); x += (fx - x) * g; y += (fy - y) * g; z += (fz - z) * g; pitch += (pp - pitch) * g; turnY += (twist + L.s * G.toe - turnY) * g; }
        const ty = clamp(turnY - H[1], -0.7, 0.7) * 0.6; reach(L, H, hx, hh, hz, x, y, z, ty, W3); const now = [W3[0], ty, W3[1], W3[2], 0, 0, clamp(pitch - H[0] - W3[0] - W3[2], -1.1, 1.3), clamp(turnY - H[1] - ty, -0.7, 0.7), clamp(-H[2] - W3[1], -0.5, 0.5)];
        for (let q = 0; q < 9; q++) { c[j + q] += (now[q] - c[j + q]) * plant; if (plant > 0.9) v[j + q] = 0; }
      }
    } else F[0].on = F[1].on = false;
    this.first = false; this.apply();
  }
}
