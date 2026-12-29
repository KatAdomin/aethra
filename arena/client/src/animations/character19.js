// Calma de quem já ganhou: quadril de lado, uma mão na cintura; o machado faz círculos largos e nunca para no meio.
import { back, chop, finish, jump, point, seq, swing, whole } from './build.js';
export default finish({
  style: { cadence: 11, stride: 0.86, knee: 1.15, arms: 0.7, armBias: 0, elbow: 0.7, lean: 0.14, bounce: 0.9, breath: 1.4, keep: 0.5 },
  idle: { hp: [0, 0.2, 0.05], sp: [0, 0, -0.04], ch: [-0.05, -0.12, -0.02], hd: [0, -0.1, 0.05], uL: [0.25, 0, 0.6], lL: [-1.45, 0, -1.05], uR: [0, 0, -0.08], lR: [-0.25, 0, 0], tL: [0, 0, 0], tR: [-0.18, 0, -0.02], kR: [0.26, 0, 0], fR: [-0.08, 0, 0] },
  idleExtra(g, t, k) { g('hd', 1, Math.sin(t * 0.5) * 0.12 * k); g('hp', 2, Math.sin(t * 0.9) * 0.015 * k); },
  air: { tL: [-0.8, 0, 0], kL: [1.2, 0, 0], tR: [0.25, 0, 0], kR: [0.5, 0, 0], uL: [-0.3, 0, 0.9], uR: [-0.6, 0, -0.7], lL: [-0.4, 0, 0], lR: [-0.6, 0, 0] },
  dead: { pos: [0, -0.77, 0], hp: [-1.48, 0.25, 0], uL: [-0.4, 0, 0.8], uR: [-2.3, 0, -0.6], tL: [0, 0, 0.05], tR: [-0.4, 0, 0], kR: [0.8, 0, 0], hd: [0.05, 0.45, 0] },
  clips: {
    primary0: swing({ t: 0.16, end: 0.56, two: true, twist: 0.95, prop: 'axe' }), primary1: back({ t: 0.16, end: 0.56, two: true, twist: 0.9, prop: 'axe' }), primary2: chop({ t: 0.07, hit: 0.11, end: 0.72, two: true, prop: 'axe', sink: 0.24 }),
    a1: jump({ up: 0.14, land: 0.5, end: 0.85, arms: -2.9 }),
    a2: { ...point({ t: 0.22, end: 0.85, twist: 0.3, hand: 0, up: 0.1 }), },
    a3: seq(0.85, [0, { uL: [-1.2, 0, -0.2], lL: [-1.8, 0, 0], ch: [0, 0.3, 0] }], [0.15, { uL: [-1.5, 0, -0.05], lL: [-0.15, 0, 0], ch: [0, -0.3, 0], hd: [0, 0.3, -0.08], ease: 'out' }], [0.5, {}]),
    a4: { ...whole(seq(2.2, [0, { ch: [0.1, -0.2, 0], uR: [-0.6, 0, -0.4], lR: [-1.2, 0, 0], uL: [-0.6, 0, 0.4], lL: [-1.2, 0, 0], pos: [0, -0.1, 0], tL: [-0.35, 0, 0.1], kL: [0.5, 0, 0], tR: [-0.1, 0, -0.1], kR: [0.45, 0, 0] }], [0.6, {}], [0.8, { pos: [0, 0.02, 0], ch: [-0.2, 0, 0], hd: [-0.25, 0, 0], uR: [-2.9, 0, -0.35], lR: [-0.05, 0, 0], uL: [-0.3, 0, 0.8], lL: [-0.6, 0, 0], tL: [-0.05, 0, 0.08], kL: [0.08, 0, 0], tR: [0, 0, -0.08], kR: [0.08, 0, 0], ease: 'out' }], [1.1, {}], [1.25, { uR: [-1.5, 0, 0.1], ch: [0.1, 0.2, 0], hd: [0, 0, 0], ease: 'in' }], [1.8, {}])), prop: 'axe' },
    show: { ...seq(2.6, [0, {}], [0.35, { uR: [-1.4, 0, 0.6], lR: [-0.5, 0, 0], ch: [0, 0.4, 0] }], [0.65, { uR: [-1.3, 0, -1], lR: [-0.1, 0, 0], ch: [0, -0.4, 0], ease: 'out' }], [1.05, { uR: [-0.5, 0, -0.35], lR: [-2.2, 0, 0], ch: [-0.05, -0.1, 0], hd: [-0.08, 0.15, 0.08], ease: 'out' }], [1.9, {}]), prop: 'axe' },
  },
});
