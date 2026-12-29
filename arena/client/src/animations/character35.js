// Coluna reta e passo medido. Ajeita a gravata, olha o relógio e só então bate, sem nada sobrando.
import { back, chop, finish, rush, seq, swing, whole } from './build.js';
export default finish({
  style: { cadence: 10, stride: 0.82, knee: 1, arms: 0.55, armBias: 0, elbow: 0.45, lean: 0.14, bounce: 0.5, breath: 0.9, keep: 0.5 },
  idle: { hp: [0, -0.08, 0], ch: [-0.03, 0.05, 0], hd: [0.03, 0.03, 0], uL: [0.02, 0, 0.1], lL: [-0.28, 0, 0], uR: [0.06, 0, -0.14], lR: [-0.35, 0, 0], tL: [-0.03, 0, 0.05], kL: [0.05, 0, 0], tR: [0.04, 0, -0.06], kR: [0.06, 0, 0] },
  idleExtra(g, t, k) { const w = Math.max(0, Math.sin(t * 0.45) - 0.72) * 3.4 * k; g('uL', 0, -1.1 * w); g('lL', 0, -1.4 * w); g('hd', 0, 0.22 * w); g('hd', 1, 0.2 * w); },
  air: { tL: [-0.5, 0, 0.04], kL: [0.8, 0, 0], tR: [0.05, 0, -0.04], kR: [0.6, 0, 0], uL: [-0.2, 0, 0.5], uR: [-0.4, 0, -0.5], lL: [-0.5, 0, 0], lR: [-0.6, 0, 0] },
  dead: { pos: [0, -0.77, 0], hp: [-1.5, 0, 0], uL: [-0.1, 0, 0.3], uR: [-0.6, 0, -0.2], lR: [-1.6, 0, 0.5], tL: [0, 0, 0.06], tR: [-0.05, 0, -0.06], hd: [0.02, 0, 0] },
  clips: {
    primary0: swing({ t: 0.12, end: 0.46, twist: 0.7, prop: 'wrapped' }), primary1: back({ t: 0.12, end: 0.46, twist: 0.65, prop: 'wrapped' }), primary2: chop({ t: 0.06, hit: 0.08, end: 0.6, two: false, prop: 'wrapped', sink: 0.12 }),
    a1: rush({ time: 0.26, end: 0.56, lean: 0.34, arms: 'back' }),
    a2: { ...chop({ t: 0.22, hit: 0.08, end: 0.95, two: true, prop: 'wrapped', sink: 0.32 }) },
    a3: { ...whole(seq(0.75, [0, { ch: [0.02, -0.5, 0], uR: [-1.1, 0, 0.1], lR: [-1.9, 0, 0], uL: [-1.4, 0, -0.1], lL: [-0.2, 0, 0], tL: [-0.7, 0, 0], kL: [0.7, 0, 0], tR: [0.35, 0, 0], kR: [0.3, 0, 0], pos: [0, -0.1, 0] }], [0.15, {}], [0.22, { ch: [0.12, 0.65, 0], uR: [-1.5, 0, 0.3], lR: [0, 0, 0], uL: [0.2, 0, 0.35], lL: [-0.8, 0, 0], pos: [0, -0.14, 0.12], ease: 'out' }], [0.42, {}])), prop: 'wrapped' },
    // afrouxa a gravata, depois solta o corpo
    a4: { ...whole(seq(1.7, [0, { uR: [-1.15, 0, 0.42], lR: [-1.95, 0, 0], hd: [0.1, 0, 0], ch: [-0.02, 0, 0], uL: [0.05, 0, 0.14] }], [0.3, { hd: [-0.06, 0.22, 0.14], lR: [-1.8, 0, 0.3] }], [0.5, { hd: [-0.06, -0.2, -0.12] }], [0.64, { uR: [0.15, 0, -0.75], lR: [-0.3, 0, 0], uL: [0.15, 0, 0.75], lL: [-0.3, 0, 0], ch: [-0.2, 0, 0], hd: [-0.14, 0, 0], tL: [-0.2, 0, 0.16], kL: [0.25, 0, 0], tR: [-0.05, 0, -0.16], kR: [0.25, 0, 0], pos: [0, -0.06, 0], ease: 'back' }], [1.15, {}])), prop: 'wrapped' },
    show: seq(2.7, [0, {}], [0.4, { uL: [-1.1, 0, -0.2], lL: [-1.5, 0, 0], hd: [0.24, 0.16, 0] }], [1.0, {}], [1.35, { uL: [0.02, 0, 0.1], lL: [-0.3, 0, 0], uR: [-1.4, 0, 0.55], lR: [-2.1, 0, 0], hd: [0.05, 0, 0] }], [1.6, { hd: [-0.05, 0, 0] }], [2.1, {}]),
  },
});
