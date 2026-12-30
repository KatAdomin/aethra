// Gestos prontos para montar a personalidade de cada um: onde a mão encosta no corpo e jeitos diferentes de lançar.
// Convenção dos eixos em index.js.
const OTHER = { uL: 'uR', lL: 'lR', hL: 'hR', uR: 'uL', lR: 'lL', hR: 'hL', tL: 'tR', kL: 'kR', fL: 'fR', tR: 'tL', kR: 'kL', fR: 'fL' };
/** A mesma pose com o outro lado do corpo. */
export const flip = p => Object.fromEntries(Object.entries(p).map(([k, v]) => k === 'ease' ? [k, v] : k === 'pos' ? [k, [-v[0], v[1], v[2]]] : [OTHER[k] || k, [v[0], -v[1], -v[2]]]));
/** Gesto com volta sozinha ao repouso. */
export const act = (end, ...keys) => ({ end, keys: [[0, {}], ...keys] });
const both = p => ({ ...p, ...flip(p) });
/** Mãos em lugares conhecidos. Sem sufixo: a direita; L: a esquerda. */
export const P = {
  pockets: both({ uR: [0.28, 0, -0.26], lR: [-0.72, 0, 0.42] }), pocket: { uR: [0.28, 0, -0.26], lR: [-0.72, 0, 0.42] }, pocketL: { uL: [0.28, 0, 0.26], lL: [-0.72, 0, -0.42] },
  crossed: { uL: [-0.52, -1.12, 0.12], lL: [-1.62, 0, 0], uR: [-0.62, 1.12, -0.12], lR: [-1.72, 0, 0] },
  hip: { uR: [0.45, 0, -0.62], lR: [-1.55, 0, 0.9] }, hipL: { uL: [0.45, 0, 0.62], lL: [-1.55, 0, -0.9] }, hips: both({ uR: [0.45, 0, -0.62], lR: [-1.55, 0, 0.9] }),
  chin: { uR: [-0.7, 0.85, -0.1], lR: [-2.05, 0, 0], hR: [0.3, 0, 0] }, face: { uR: [-1.0, 0.85, -0.35], lR: [-2.0, 0, 0], hR: [0.1, 0, 0] }, brow: { uR: [-1.35, 0.7, -0.45], lR: [-2.1, 0, 0] },
  nape: { uR: [-2.45, 0, -0.75], lR: [-2.25, 0, 0] }, napes: both({ uR: [-2.35, 0, -0.95], lR: [-2.3, 0, 0] }), collar: { uR: [-0.6, 0.8, -0.08], lR: [-1.98, 0, 0] },
  knead: both({ uR: [-0.85, 0, 0.43], lR: [-1.8, 0, 0] }), pray: both({ uR: [-0.62, 0.82, -0.1], lR: [-1.78, 0, 0], hR: [0.1, 0, 0] }), watch: { uL: [-1.1, 0, -0.2], lL: [-1.5, 0, 0], hd: [0.24, 0.16, 0] },
  shoulder: { uR: [-0.55, 0, -0.35], lR: [-2.2, 0, 0] }, open: both({ uR: [-0.5, 0, -0.75], lR: [-0.6, 0, 0], hR: [0.3, 0, 0] }), wide: both({ uR: [0.05, 0, -1.25], lR: [-0.3, 0, 0], hR: [-0.3, 0, 0] }), sky: { uR: [-2.95, 0, -0.12], lR: [-0.05, 0, 0] },
  flex: { uL: [-0.2, 0, 1.5], lL: [-0.1, 0, 1.65], uR: [-0.2, 0, -1.5], lR: [-0.1, 0, -1.65] }, up: both({ uR: [-2.85, 0, -0.1], lR: [-0.3, 0, 0] }), limp: both({ uR: [0, 0, -0.08], lR: [-0.1, 0, 0] }), behind: both({ uR: [0.62, 0, -0.12], lR: [-0.55, 0, 0.75] }),
  offer: { uR: [-0.9, 0, -0.15], lR: [-0.75, 0, 0], hR: [0.5, 0, 0] }, lips: { uR: [-1.0, 0.8, -0.3], lR: [-2.1, 0, 0], hR: [0.4, 0, 0] },
};
// ---- jeitos de lançar com a mão direita (o braço do tiro chega na frente em 0,07 s, junto com o projétil)
const step = { tL: [-0.5, 0, 0.04], kL: [0.5, 0, 0], tR: [0.38, 0, -0.06], kR: [0.25, 0, 0] };
const KIND = {
  // de baixo para cima, solto no pulso
  under: [{ ch: [0.1, -0.5, -0.04], sp: [0.04, -0.2, 0], uR: [0.45, 0, -0.35], lR: [-0.5, 0, 0], hR: [0.6, 0, 0], uL: [-0.5, 0, 0.25], lL: [-1.1, 0, 0] }, { ch: [-0.02, 0.42, 0.05], sp: [-0.03, 0.2, 0], uR: [-1.62, 0, 0.1], lR: [-0.12, 0, 0], hR: [-0.7, 0, 0], uL: [0.25, 0, 0.4] }, { uR: [-1.95, 0, 0], lR: [-0.35, 0, 0], hR: [-1, 0, 0] }],
  // do ombro oposto para fora, com as costas da mão
  cross: [{ ch: [0.05, 0.6, 0], sp: [0.02, 0.22, 0], uR: [-1.15, 0, 0.75], lR: [-1.8, 0, 0], uL: [0.2, 0, 0.35], lL: [-0.9, 0, 0] }, { ch: [0.03, -0.4, 0], sp: [0, -0.15, 0], uR: [-1.52, 0, -0.18], lR: [-0.08, 0, 0], hR: [-0.35, 0, 0], uL: [-0.5, 0, 0.1], lL: [-1.3, 0, 0] }, { uR: [-1.4, 0, -0.7], ch: [0, -0.5, 0] }],
  // palma empurrada com o ombro e o quadril
  palm: [{ ch: [0.02, -0.6, 0], sp: [0, -0.25, 0], uR: [0.15, 0, -0.3], lR: [-2, 0, 0], hR: [-0.4, 0, 0], uL: [-1.25, 0, 0], lL: [-0.35, 0, 0], ...step, pos: [0, -0.05, -0.04] }, { ch: [0.12, 0.62, 0], sp: [0.06, 0.28, 0], uR: [-1.56, 0, 0.32], lR: [0, 0, 0], hR: [-1.15, 0, 0], uL: [0.35, 0, 0.3], lL: [-1.5, 0, 0], tL: [-0.72, 0, 0.04], kL: [0.75, 0, 0], tR: [0.55, 0, -0.06], kR: [0.15, 0, 0], pos: [0, -0.08, 0.07] }, { uR: [-1.5, 0, 0.26], lR: [-0.12, 0, 0] }],
  // por cima, como quem corta o ar
  over: [{ ch: [-0.16, -0.35, 0], sp: [-0.05, -0.15, 0], uR: [-2.75, 0, -0.35], lR: [-1.2, 0, 0], uL: [-0.9, 0, 0.1], lL: [-0.6, 0, 0] }, { ch: [0.2, 0.35, 0], sp: [0.1, 0.15, 0], uR: [-1.4, 0, 0.12], lR: [-0.05, 0, 0], hR: [0.35, 0, 0], uL: [0.3, 0, 0.4], lL: [-0.8, 0, 0] }, { uR: [-0.95, 0, 0.2], ch: [0.24, 0.4, 0] }],
  // só o pulso: o corpo nem se dá ao trabalho
  flick: [{ ch: [0, -0.12, 0.03], uR: [-1.15, 0.25, 0.1], lR: [-1.5, 0, 0], hR: [0.7, 0, 0] }, { ch: [0, 0.16, -0.02], uR: [-1.45, 0, 0.05], lR: [-0.32, 0, 0], hR: [-0.75, 0, 0] }, { hR: [0.2, 0, 0], lR: [-0.55, 0, 0] }],
};
/** kind: under, cross, palm, over ou flick. left: com a mão esquerda. more: o que muda na pose do tiro. */
export function fling(kind, { left = false, end = 0.44, t = 0.07, prop, more = {} } = {}) {
  const f = left ? flip : p => p, [a, b, c] = KIND[kind]; return { end, keys: [[0, f(a)], [t, { ...f({ ...b, ...more }), ease: 'out' }], [t + 0.13, f(c)]], ...(prop ? { prop } : {}) };
}
