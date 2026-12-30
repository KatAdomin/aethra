import { show, mouth, groove, V, R, pose, L, A, out, fast, clampK } from './tvkit.js'; import { jornal } from './sets.js'; import { P } from '../../client/src/animations/gestures.js';
const read = { uL: [-0.75, 0, 0.32], lL: [-0.95, 0, -0.62], uR: [-0.75, 0, -0.32], lR: [-0.95, 0, 0.62], hL: [-0.3, 0, 0], hR: [-0.3, 0, 0] }, base = pose(L.stand, read), punch = i => i === 3 ? { uR: [-1.15, 0, -0.35], lR: [-1.3, 0, 0.1] } : i === 7 ? { uL: [-1.15, 0, 0.35], lL: [-1.3, 0, -0.1] } : {};
export default {
  // o âncora de frente
  'jornal.a': show(2, 96, { lead: 'character35', body: groove(base, 8, { bob: 0.05, twist: 0.07, tilt: 0.05, arms: punch }), build(S) { jornal(S); mouth(S, S.ch, ['jornal1'], { bar: 2 }); }, cam: [{ t: 0, p: [0.3, 1.6, 3.0], q: [0.08, 1.58, 2.35], l: [0.14, 1.5, 0], m: [0.02, 1.47, 0], f: 32, e: 'lin' }] }),
  // seis horas
  'jornal.c': show(5, 48, { lead: 'character35', body: [[0, { ...base, hd: [0, 0, 0] }], [0.12, out({ ...base, hd: [0, 0.55, 0.05] })], [0.45, { ...base, hd: [0, 0.55, 0.05] }], [0.62, out({ ...base, hd: [0.02, 0, 0] })], [1.5, { ...base, hd: [0.02, 0, 0] }], [1.62, fast(pose(L.stand, { hd: [0.05, 0.5, 0], ch: [0, 0.3, 0] }))], [2, pose(L.stand, { hd: [0.05, 0.9, 0], ch: [0, 0.5, 0] })]], path: [[0, 0, 0, 0, 0], [1.55, 0, 0, 0, 0], [1.72, -0.25, 0, 0, -1.2], [2.2, -2.0, 0, 0, -1.57, 'lin']], build(S) { jornal(S, { time: () => '18:00' }); mouth(S, S.ch, ['jornal2'], { bar: 5 }); }, cam: [{ t: 0, p: [-0.62, 1.75, 3.3], l: [-0.72, 1.74, 0], f: 34 }] }),
};
