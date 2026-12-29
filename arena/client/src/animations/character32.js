// Braços pesados, base larga: anda sem pressa, bate com o corpo inteiro e fala com os bonecos por gestos.
import { finish, hook, jab, lift, mirror, rush, seq, upper, whole } from './build.js';
export default finish({
  style: { cadence: 9.6, stride: 0.84, knee: 1.05, arms: 0.6, armBias: 0, elbow: 0.7, lean: 0.24, bounce: 0.7, breath: 1.1, keep: 0.5 },
  idle: { pos: [0, -0.03, 0], ch: [0.03, 0, 0], hd: [0.02, 0, 0], uL: [-0.52, 0, -0.32], lL: [-1.75, 0, 0], uR: [-0.52, 0, 0.32], lR: [-1.6, 0, 0], tL: [-0.1, 0, 0.12], kL: [0.14, 0, 0], tR: [-0.02, 0, -0.12], kR: [0.1, 0, 0] },
  idleExtra(g, t, k) { g('hd', 0, Math.max(0, Math.sin(t * 0.7)) * 0.07 * k); g('hd', 1, Math.sin(t * 0.35) * 0.14 * k); },
  air: { tL: [-0.7, 0, 0.1], kL: [1.1, 0, 0], tR: [-0.2, 0, -0.1], kR: [0.8, 0, 0], uL: [-0.5, 0, 0.6], uR: [-0.5, 0, -0.6], lL: [-0.9, 0, 0], lR: [-0.9, 0, 0] },
  dead: { pos: [0, -0.76, 0], hp: [-1.5, 0, 0], uL: [-0.3, 0, 0.8], uR: [-0.3, 0, -0.8], lL: [-0.4, 0, 0], tL: [-0.05, 0, 0.18], tR: [-0.05, 0, -0.18], hd: [0.05, 0.2, 0] },
  clips: {
    primary0: jab({ twist: 0.75, low: 0.08, t: 0.13, end: 0.48, step: 0.7 }), primary1: mirror(hook({ twist: 0.8, t: 0.13, end: 0.48, low: 0.08 })), primary2: upper({ t: 0.15, end: 0.6, dip: 0.2 }),
    a1: rush({ time: 0.34, end: 0.66, lean: 0.45, arms: 'shoulder' }),
    a2: seq(0.85, [0, { uR: [-0.4, 0, -0.1], lR: [-2, 0, 0], ch: [0, -0.3, 0] }], [0.22, { uR: [-1.5, 0, 0], lR: [-0.1, 0, 0], hR: [0.5, 0, 0], ch: [0.08, 0.3, 0], ease: 'out' }], [0.5, {}]),
    a3: whole(seq(0.95, [0, { uL: [-2.1, 0, 0.3], lL: [-0.9, 0, 0], uR: [-2.1, 0, -0.3], lR: [-0.9, 0, 0], ch: [-0.12, 0, 0] }], [0.22, {}], [0.32, { uL: [-0.8, 0, 0.1], lL: [-0.3, 0, 0], uR: [-0.8, 0, -0.1], lR: [-0.3, 0, 0], ch: [0.35, 0, 0], hd: [-0.25, 0, 0], pos: [0, -0.2, 0.03], tL: [-0.85, 0, 0.14], kL: [1.1, 0, 0], tR: [-0.3, 0, -0.14], kR: [1, 0, 0], ease: 'in' }], [0.55, {}])),
    a4: lift({ t: 0.6, hold: 0.5, end: 1.6, top: -2.2 }),
    show: seq(2.6, [0, {}], [0.4, { uL: [-1.2, 0, -0.3], lL: [-1.1, 0, 0], uR: [-1.2, 0, 0.35], lR: [-1.3, 0, 0], hd: [0.25, 0, 0] }], [0.8, { hR: [0.6, 0, 0.3] }], [1.05, { hR: [-0.2, 0, -0.2] }], [1.3, { hR: [0.6, 0, 0.3] }], [1.6, { uR: [-0.4, 0, -0.35], lR: [-2.1, 0, 0], hR: [0, 0, 0], hd: [0, 0, 0], ch: [-0.05, 0, 0], ease: 'out' }], [2.1, {}]),
  },
});
