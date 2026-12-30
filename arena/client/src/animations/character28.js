// Predador em repouso: mãos soltas, passos sem barulho, e de repente o corpo inteiro atrás da lâmina.
import { P, act } from './gestures.js';
import { back, finish, jab, lob, seq, swing, unleash, whole } from './build.js';
export default finish({
  style: { cadence: 12.2, stride: 1.02, knee: 1.35, arms: 0.75, armBias: 0.2, elbow: 0.6, lean: 0.42, bounce: 0.6, breath: 1.2, keep: 0.45 },
  idle: { pos: [0, -0.02, 0], hp: [0.02, -0.16, 0], ch: [0.04, 0.1, 0], hd: [0.04, 0.05, -0.04], uL: [0.05, 0, 0.16], lL: [-0.28, 0, 0], uR: [0.05, 0, -0.16], lR: [-0.35, 0, 0], tL: [-0.16, 0, 0.07], kL: [0.2, 0, 0], tR: [0.06, 0, -0.08], kR: [0.16, 0, 0], fR: [-0.12, 0, 0] },
  idleExtra(g, t, k) { g('hd', 1, Math.sin(t * 0.45) * 0.18 * k); g('hd', 2, Math.sin(t * 0.3) * 0.05 * k); g('uR', 0, Math.sin(t * 1.1) * 0.03 * k); },
  air: { tL: [-1.2, 0, 0.05], kL: [1.7, 0, 0], tR: [-0.2, 0, 0], kR: [1.1, 0, 0], uL: [-0.3, 0, 0.8], uR: [0.6, 0, -0.5], lL: [-0.4, 0, 0], lR: [-0.6, 0, 0], ch: [0.2, 0, 0] },
  dead: { pos: [0, -0.76, 0], hp: [-1.5, 0, 0], uL: [-0.2, 0, 0.6], uR: [-0.2, 0, -0.6], tL: [0, 0, 0.12], tR: [-0.05, 0, -0.12], hd: [0, 0.15, 0] },
  // predador: cabeça parada, ombros baixos, os pés não fazem som
  gait: { duty: 0.27, kick: 0.26, lift: 0.1, width: 0.28, twist: 0.18, coil: 0.2, sway: 0.01, roll: 0.05, crouch: 0.12, heel: 0, head: 1 },
  temper: { quick: 1.3, loose: 0.92, drag: 0.9, look: 1.3, shift: 0.7, hips: 0.55, sink: 0.6 },
  fidgets: [
    act(3.4, [0.4, { hd: [0.08, 0.3, 0.3], ch: [0.04, 0.05, 0.04] }], [0.6, { hd: [0.05, 0.2, 0.48], ease: 'out' }], [1.0, { hd: [0.08, -0.3, -0.3], ch: [0.04, -0.05, -0.04] }], [1.2, { hd: [0.05, -0.2, -0.48], ease: 'out' }], [1.7, { uR: [0.35, 0, -0.5], ch: [-0.06, -0.15, 0], hd: [0.02, 0.05, 0] }], [2.1, { uR: [-0.3, 0, -0.5], lR: [-1.2, 0, 0], ch: [0, 0.1, 0] }], [2.8, {}]),
    act(3.2, [0.5, { ...P.pocketL, uR: [-1.0, 0.8, -0.35], lR: [-2.05, 0, 0], hd: [0.05, 0.1, 0.05] }], [0.9, { uR: [-1.0, 0.65, -0.25], hd: [0.02, 0.2, 0.1] }], [1.4, { ...P.pocket, hd: [0.05, -0.3, 0] }], [2.4, { hd: [0.04, 0.3, 0.04] }], [2.8, {}])],
  clips: {
    primary0: swing({ t: 0.1, end: 0.4, twist: 0.7, prop: 'blade' }), primary1: back({ t: 0.1, end: 0.4, twist: 0.7, prop: 'blade' }), primary2: { ...jab({ twist: 0.8, low: 0.12, t: 0.1, end: 0.46, step: 0.9 }), prop: 'blade' },
    a1: whole(seq(0.7, [0, { pos: [0, -0.3, 0], hp: [0.45, 0, 0], ch: [0.35, 0, 0], hd: [-0.6, 0, 0], uL: [0.5, 0, 0.3], lL: [-0.4, 0, 0], uR: [0.5, 0, -0.3], lR: [-0.4, 0, 0] }], [0.4, {}])),
    a2: lob({ t: 0.16, end: 0.72, twist: 0.7 }),
    a3: { ...whole(seq(0.72, [0, { ch: [0.05, -0.75, 0], sp: [0, -0.25, 0], uR: [0.5, 0, -0.4], lR: [-1.5, 0, 0], uL: [-1.3, 0, 0], lL: [-0.4, 0, 0], tL: [-0.8, 0, 0], kL: [0.9, 0, 0], tR: [0.3, 0, 0], kR: [0.6, 0, 0], pos: [0, -0.16, -0.05] }], [0.12, {}], [0.2, { ch: [0.15, 0.75, 0], sp: [0.08, 0.3, 0], uR: [-1.6, 0, 0.3], lR: [0, 0, 0], uL: [0.4, 0, 0.5], tL: [-1.15, 0, 0], kL: [1, 0, 0], tR: [0.7, 0, 0], kR: [0.1, 0, 0], pos: [0, -0.2, 0.2], ease: 'out' }], [0.42, {}])), prop: 'blade' },
    a4: unleash({ hold: 0.4, end: 1.4, wide: 0.8, fists: -0.7, prop: 'blade' }),
    show: { ...seq(2.6, [0, {}], [0.4, { uR: [-1.3, 0, 0.2], lR: [-1.3, 0, 0], hd: [0.12, -0.12, 0] }], [0.9, { hR: [0.8, 0, 0] }], [1.1, { hR: [-0.8, 0, 0] }], [1.3, { uR: [-1.4, 0, -0.9], lR: [-0.1, 0, 0], hR: [0, 0, 0], ch: [0, -0.35, 0], hd: [0, 0.25, 0], ease: 'out' }], [2, {}]), prop: 'blade' },
  },
});
