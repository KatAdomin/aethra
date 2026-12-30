// Calma e aberta: os braços ficam soltos e quem fala são as asas. Elas têm ossos próprios (BONES em tools/cast/character41.py).
import { P, act, fling } from './gestures.js';
import { finish, mirror, point, seq, whole } from './build.js';
const send = point({ t: 0.09, end: 0.42, twist: 0.35, hand: -0.4 }), D = (v, t, r, dt) => v + (t - v) * (1 - Math.exp(-r * dt));
export default finish({
  style: { cadence: 11.2, stride: 0.72, knee: 0.95, arms: 0.45, armBias: 0.08, elbow: 0.45, lean: 0.12, bounce: 0.9, breath: 1.3, keep: 0.6 },
  idle: { hp: [0, 0.06, 0], ch: [-0.04, -0.06, 0], hd: [0.03, 0.04, -0.03], uL: [0.06, 0, 0.14], lL: [-0.3, 0, -0.08], uR: [0.06, 0, -0.14], lR: [-0.3, 0, 0.08], tL: [-0.04, 0, 0.03], kL: [0.06, 0, 0], tR: [0.04, 0, -0.04], kR: [0.05, 0, 0] },
  idleExtra(g, t, k) { g('hd', 1, Math.sin(t * 0.5) * 0.12 * k); g('hd', 2, Math.sin(t * 0.8) * 0.04 * k); },
  air: { hp: [0.12, 0, 0], ch: [0.02, 0, 0], hd: [-0.06, 0, 0], tL: [-0.35, 0, 0.05], kL: [0.75, 0, 0], tR: [0.12, 0, -0.05], kR: [0.55, 0, 0], fL: [0.45, 0, 0], fR: [0.5, 0, 0], uL: [0.15, 0, 0.55], lL: [-0.3, 0, 0], uR: [0.15, 0, -0.55], lR: [-0.3, 0, 0] },
  dead: { pos: [0, -0.77, 0.04], hp: [1.46, 0.1, 0], uL: [-1.9, 0, 0.5], lL: [-0.6, 0, 0], uR: [-1.7, 0, -0.6], lR: [-0.7, 0, 0], tL: [0.02, 0, 0.05], tR: [0, 0, -0.05], kL: [0.35, 0, 0], hd: [-0.1, -0.5, 0] },
  /** Asas e auréola, a cada quadro. fold: recolhe para trás; up: ergue; beat: batida no ar. */
  bones(b, dt, s, A) {
    const w = this.state.get(A) || { fold: 0, up: 0, beat: 0, y: b.halo.position.y }; this.state.set(A, w); const c = A.act?.c, T = A.t, air = A.air;
    w.fold = D(w.fold, A.dead > 0.5 ? 0.9 : c?.fold ?? 0.12 + A.move * 0.42 - air * 0.4, 9, dt); w.up = D(w.up, A.dead > 0.5 ? -0.7 : c?.up ?? A.move * -0.12 + air * 0.1, 9, dt); w.beat = D(w.beat, air * ((s.vy || 0) > -3 ? 1 : 0.35) * (1 - A.dead), 7, dt);
    const flap = Math.sin(T * 10.5) * 0.5 * w.beat + Math.sin(T * 1.3) * 0.045, tip = Math.sin(T * 10.5 - 0.9) * 0.42 * w.beat + Math.sin(T * 1.3 - 0.8) * 0.05;
    for (const [q, k] of [['L', 1], ['R', -1]]) { b['wing' + q].rotation.set(0, k * w.fold, k * (w.up + flap)); b['tip' + q].rotation.set(0, k * w.fold * 0.55, k * (w.up * 0.4 + tip)); }
    b.halo.position.y = w.y + Math.sin(T * 1.7) * 0.012; b.halo.rotation.set(-b.head.rotation.x * 0.4 + Math.sin(T * 1.1) * 0.05, T * 0.6, -b.head.rotation.z * 0.4 + Math.cos(T * 0.9) * 0.05);
  },
  state: new WeakMap(),
  // corre como quem está para decolar: ponta do pé, braços abertos para trás
  gait: { duty: 0.27, kick: 0.23, lift: 0.13, width: 0.15, twist: 0.15, coil: 0.1, sway: 0.015, roll: 0.06, crouch: 0.005, heel: -0.1, head: 0.9 },
  temper: { brace: 0.5, quick: 0.92, loose: 1.12, drag: 1.4, look: 1, shift: 0.9, hips: 0.3, sink: 0.5 },
  run: { uL: [0.42, 0, 0.42], lL: [-0.25, 0, 0], hL: [-0.3, 0, 0], uR: [0.42, 0, -0.42], lR: [-0.25, 0, 0], hR: [-0.3, 0, 0], ch: [-0.06, 0, 0], hd: [-0.03, 0, 0] },
  fly: { hp: [0.1, 0, 0], ch: [-0.08, 0, 0], hd: [-0.04, 0, 0], uL: [0.2, 0, 0.62], lL: [-0.25, 0, 0], hL: [-0.4, 0, 0], uR: [0.2, 0, -0.62], lR: [-0.25, 0, 0], hR: [-0.4, 0, 0], tL: [0.05, 0, 0.02], kL: [0.22, 0, 0], tR: [-0.3, 0, -0.03], kR: [0.85, 0, 0], fL: [0.7, 0, 0], fR: [0.7, 0, 0] },
  reload: act(1.4, [0.3, { ...P.pray, hd: [0.22, 0, 0], ch: [0.08, 0, 0] }], [0.7, { hd: [0.24, 0, 0.04] }], [0.95, { uL: [-1.2, 0, 0.55], lL: [-0.7, 0, 0], hL: [0.4, 0, 0], uR: [-1.2, 0, -0.55], lR: [-0.7, 0, 0], hR: [0.4, 0, 0], hd: [-0.12, 0, 0], ch: [-0.08, 0, 0], ease: 'out' }], [1.18, {}]),
  fidgets: [
    act(3.6, [0.5, { uR: [-1.35, 0, -0.15], lR: [-1.0, 0, 0], hR: [0.6, 0, 0], hd: [-0.05, -0.2, 0.05] }], [1.1, { hR: [0.6, 0, 0.2], hd: [0.02, -0.18, 0.14] }], [1.8, { uR: [-0.75, 0.6, 0], lR: [-1.75, 0, 0], hR: [0, 0, 0], hd: [0.18, 0, 0.08] }], [2.5, { hd: [0.2, 0, 0.04] }], [3.1, {}]),
    act(3.2, [0.5, { ...P.behind, ch: [-0.08, 0, 0.03], hd: [-0.06, 0.1, 0.14], tR: [-0.15, 0, -0.04], kR: [0.3, 0, 0], fR: [0.3, 0, 0] }], [1.1, { hd: [-0.1, -0.2, 0.05], ch: [-0.1, 0, -0.03] }], [1.8, { hd: [-0.25, 0.1, 0] }], [2.6, {}])],
  clips: {
    primary2: fling('under', { end: 0.42 }), primary3: fling('cross', { left: true, end: 0.42 }),
    primary0: send, primary1: mirror(send),
    a1: { ...whole(seq(0.8, [0, { pos: [0, -0.2, 0], ch: [0.28, 0, 0], hd: [0.1, 0, 0], uL: [0.45, 0, 0.35], uR: [0.45, 0, -0.35], tL: [-0.8, 0, 0.05], kL: [1.3, 0, 0], tR: [-0.4, 0, -0.05], kR: [1.1, 0, 0] }], [0.2, { pos: [0, 0, 0], ch: [-0.12, 0, 0], hd: [-0.12, 0, 0], uL: [0.15, 0, 0.95], uR: [0.15, 0, -0.95], tL: [-0.35, 0, 0.05], kL: [0.75, 0, 0], tR: [0.12, 0, -0.05], kR: [0.55, 0, 0], ease: 'out' }], [0.5, {}])), fold: -0.3, up: 0.35 },
    // chama a luz do alto e a faz cair com a mão
    a2: { ...seq(0.95, [0, { uR: [-2.75, 0, -0.2], lR: [-0.15, 0, 0], hR: [-0.3, 0, 0], uL: [0.1, 0, 0.3], ch: [-0.14, -0.15, 0], hd: [-0.22, 0, 0] }], [0.2, {}], [0.32, { uR: [-1.25, 0, 0.1], lR: [-0.05, 0, 0], hR: [0.5, 0, 0], ch: [0.14, 0.2, 0], hd: [0.06, 0, 0], ease: 'in' }], [0.62, {}]), up: 0.3 },
    // recolhe as mãos no peito e abre os braços para quem recebe
    a3: { ...seq(0.85, [0, { uL: [-0.8, 0, -0.35], lL: [-1.8, 0, 0], uR: [-0.8, 0, 0.35], lR: [-1.8, 0, 0], hd: [0.14, 0, 0] }], [0.18, {}], [0.32, { uL: [-1.3, 0, 0.35], lL: [-0.3, 0, 0], hL: [0.4, 0, 0], uR: [-1.3, 0, -0.35], lR: [-0.3, 0, 0], hR: [0.4, 0, 0], hd: [-0.06, 0, 0], ch: [-0.06, 0, 0], ease: 'out' }], [0.58, {}]), fold: 0.6 },
    a4: { ...whole(seq(1.9, [0, { pos: [0, -0.14, 0], ch: [0.28, 0, 0], hd: [0.32, 0, 0], uL: [-0.85, 0, -0.43], lL: [-1.85, 0, 0], uR: [-0.85, 0, 0.43], lR: [-1.85, 0, 0], tL: [-0.4, 0, 0.05], kL: [0.7, 0, 0], tR: [-0.35, 0, -0.05], kR: [0.7, 0, 0] }], [0.45, {}], [0.8, { pos: [0, 0.1, 0], ch: [-0.22, 0, 0], hd: [-0.35, 0, 0], uL: [-0.5, 0, 1.25], lL: [-0.2, 0, 0], hL: [-0.5, 0, 0], uR: [-0.5, 0, -1.25], lR: [-0.2, 0, 0], hR: [-0.5, 0, 0], tL: [-0.1, 0, 0.04], kL: [0.2, 0, 0], tR: [0.05, 0, -0.04], kR: [0.15, 0, 0], fL: [0.5, 0, 0], fR: [0.5, 0, 0], ease: 'out' }], [1.5, {}])), fold: -0.35, up: 0.55 },
    show: { ...seq(2.8, [0, {}], [0.45, { uL: [-0.85, 0, -0.43], lL: [-1.85, 0, 0], uR: [-0.85, 0, 0.43], lR: [-1.85, 0, 0], hd: [0.24, 0, 0] }], [1, {}], [1.35, { uL: [-0.7, 0, 0.75], lL: [-0.4, 0, 0], hL: [-0.4, 0, 0], uR: [-0.7, 0, -0.75], lR: [-0.4, 0, 0], hR: [-0.4, 0, 0], hd: [-0.1, 0.08, 0.08], ch: [-0.1, 0, 0], ease: 'out' }], [2.2, {}]), fold: -0.25, up: 0.4 },
  },
});
