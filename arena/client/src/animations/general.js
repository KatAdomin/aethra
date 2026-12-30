// O colosso do ritual: passadas longas, peito aberto e golpes que levam o corpo inteiro. A cauda e a roda têm ossos próprios.
const rest = { ch: [0.04, 0, 0], sp: [0, 0, 0], hp: [0, 0, 0], uL: [0.05, 0, 0.2], lL: [-0.35, 0, 0], uR: [0.05, 0, -0.2], lR: [-0.35, 0, 0], hL: [0, 0, 0], hR: [0, 0, 0], hd: [0.1, 0, 0], tL: [-0.12, 0, 0.1], kL: [0.2, 0, 0], tR: [0.08, 0, -0.1], kR: [0.16, 0, 0], fL: [-0.06, 0, 0], fR: [-0.12, 0, 0], pos: [0, -0.03, 0] };
const low = { tL: [-0.9, 0, 0.16], kL: [1.15, 0, 0], tR: [-0.2, 0, -0.16], kR: [1.2, 0, 0], fL: [-0.2, 0, 0], fR: [0.3, 0, 0] };
export default {
  style: { cadence: 5.6, stride: 0.72, knee: 0.95, arms: 0.55, armBias: 0.05, elbow: 0.35, lean: 0.3, bounce: 0.9, breath: 1.1, keep: 0.75 },
  gait: { duty: 0.38, kick: 0.2, lift: 0.14, width: 0.8, twist: 0.2, coil: 0.3, sway: 0.045, roll: 0.1, crouch: 0.06, heel: 0.25, head: 0.8 },
  temper: { quick: 0.72, loose: 1.1, drag: 1.3, look: 0.8, shift: 1.4, hips: 0.5, sink: 1.3, brace: 1.3 },
  size: 2.05,   // desenhado maior no jogo: a passada acompanha
  idle: rest,
  idleExtra(g, t, k) { g('hd', 1, Math.sin(t * 0.7) * 0.18 * k); g('hd', 2, Math.sin(t * 0.43) * 0.08 * k); g('ch', 0, Math.sin(t * 1.1) * 0.03 * k); },
  air: { tL: [-0.95, 0, 0.1], kL: [1.3, 0, 0], tR: [-0.35, 0, -0.1], kR: [1.1, 0, 0], uL: [-2.5, 0, 0.35], uR: [-2.5, 0, -0.35], lL: [-0.6, 0, 0], lR: [-0.6, 0, 0], ch: [-0.2, 0, 0] },
  dead: { pos: [0, -0.5, 0], hp: [0.4, 0, 0], ch: [0.5, 0, 0], hd: [0.5, 0, 0], ...low, uL: [-0.3, 0, 0.2], uR: [-0.3, 0, -0.2] },
  clips: {
    // sai do chão de braços cruzados, estufa o peito e ruge
    rise: { full: true, keys: [[0, { pos: [0, -0.35, 0], hp: [0.35, 0, 0], ch: [0.5, 0, 0], sp: [0.2, 0, 0], hd: [0.45, 0, 0], ...low, uL: [-0.9, 0, -0.5], lL: [-1.5, 0, 0], uR: [-0.9, 0, 0.5], lR: [-1.5, 0, 0] }], [0.55, {}], [0.95, { pos: [0, 0, 0.03], hp: [-0.05, 0, 0], ch: [-0.32, 0, 0], sp: [-0.12, 0, 0], hd: [-0.45, 0, 0], tL: [-0.2, 0, 0.2], kL: [0.3, 0, 0], tR: [0.05, 0, -0.2], kR: [0.25, 0, 0], fL: [-0.1, 0, 0], fR: [-0.2, 0, 0], uL: [-0.3, 0, 1.05], lL: [-0.9, 0, 0], uR: [-0.3, 0, -1.05], lR: [-0.9, 0, 0], ease: 'out' }], [1.25, { hd: [-0.35, 0.12, 0] }], [1.6, rest]] },
    // 1: a lâmina varre de fora para dentro; 2: volta com as costas do braço; 3: os dois punhos no chão
    k1: { keys: [[0, { ch: [0, -0.9, 0], sp: [0, -0.4, 0], hp: [0, -0.2, 0], hd: [0, 0.7, 0], uR: [-1.25, 0, -1.35], lR: [-0.7, 0, 0], uL: [-0.7, 0, 0.35], lL: [-1.1, 0, 0], tL: [-0.55, 0, 0.1], kL: [0.55, 0, 0], tR: [0.4, 0, -0.1], kR: [0.3, 0, 0] }], [0.32, { ch: [-0.05, -1, 0] }], [0.46, { ch: [0.2, 0.95, 0], sp: [0.1, 0.45, 0], hp: [0, 0.15, 0], hd: [0, -0.6, 0], uR: [-1.35, 0, 0.75], lR: [-0.1, 0, 0], uL: [0.4, 0, 0.7], ease: 'in' }], [0.66, {}], [1.05, rest]] },
    k2: { keys: [[0, { ch: [0.1, 0.95, 0], sp: [0.05, 0.4, 0], hd: [0, -0.6, 0], uR: [-1.3, 0, 0.95], lR: [-1, 0, 0], uL: [-0.4, 0, 0.5], lL: [-0.9, 0, 0], tL: [0.3, 0, 0.1], kL: [0.3, 0, 0], tR: [-0.55, 0, -0.1], kR: [0.55, 0, 0] }], [0.32, {}], [0.46, { ch: [0.05, -0.95, 0], sp: [0, -0.45, 0], hd: [0, 0.6, 0], uR: [-1.4, 0, -1.1], lR: [-0.05, 0, 0], uL: [-0.9, 0, 0.1], ease: 'in' }], [0.66, {}], [1.05, rest]] },
    k3: { full: true, keys: [[0, { pos: [0, 0.03, 0], ch: [-0.35, 0, 0], sp: [-0.15, 0, 0], hd: [0.1, 0, 0], uL: [-2.9, 0, -0.1], lL: [-0.7, 0, 0], uR: [-2.9, 0, 0.1], lR: [-0.7, 0, 0], tL: [-0.35, 0, 0.12], kL: [0.35, 0, 0], tR: [0.2, 0, -0.12], kR: [0.2, 0, 0], fL: [0, 0, 0], fR: [0, 0, 0] }], [0.46, { ch: [-0.42, 0, 0] }], [0.64, { pos: [0, -0.34, 0.12], ch: [0.65, 0, 0], sp: [0.35, 0, 0], hp: [0.25, 0, 0], hd: [-0.6, 0, 0], uL: [-1.15, 0, -0.1], lL: [-0.05, 0, 0], uR: [-1.15, 0, 0.1], lR: [-0.05, 0, 0], ...low, ease: 'in' }], [1, {}], [1.4, rest]] },
    leap: { full: true, keys: [[0, { pos: [0, -0.38, -0.02], ch: [0.45, 0, 0], sp: [0.2, 0, 0], hp: [0.2, 0, 0], hd: [-0.45, 0, 0], uL: [0.9, 0, 0.4], lL: [-0.4, 0, 0], uR: [0.9, 0, -0.4], lR: [-0.4, 0, 0], tL: [-1.2, 0, 0.18], kL: [1.6, 0, 0], tR: [-1, 0, -0.18], kR: [1.6, 0, 0], fL: [-0.35, 0, 0], fR: [-0.35, 0, 0] }], [0.3, {}]] },
    land: { full: true, fade: 0.03, keys: [[0, { pos: [0, -0.42, 0.08], ch: [0.6, 0, 0], sp: [0.3, 0, 0], hp: [0.3, 0, 0], hd: [-0.65, 0, 0], uL: [-1, 0, 0.25], lL: [-0.1, 0, 0], uR: [-1, 0, -0.25], lR: [-0.1, 0, 0], ...low }], [0.35, {}], [0.75, rest]] },
  },
  /** Roda e cauda. spin: quantos sextos de volta a roda ainda deve (cada golpe vale um). */
  bones(b, dt, s, A) {
    A.turn = (A.turn || 0) + ((A.spin || 0) * Math.PI / 3 - (A.turn || 0)) * (1 - Math.exp(-9 * dt)); b.wheel.rotation.set(0.16, A.turn, 0.05 * Math.sin(A.t * 1.3), 'XYZ');
    const sway = Math.sin(A.t * 1.6), m = A.move; b.tail1.rotation.set(-0.05 + m * 0.16 + Math.sin(A.t * 2.1) * 0.03, sway * 0.1 - (b.chest.rotation.y || 0) * 0.35, 0); b.tail2.rotation.set(m * 0.2 + Math.sin(A.t * 2.1 - 0.8) * 0.06, Math.sin(A.t * 1.6 - 0.7) * 0.16, 0); b.tail3.rotation.set(m * 0.45 + Math.sin(A.t * 2.1 - 1.6) * 0.14, Math.sin(A.t * 1.6 - 1.4) * 0.22, 0);
  },
};
