// Peças para montar animações: espelhar uma pose, voltar sozinho ao repouso e os gestos que se repetem entre personagens.
// Cada personagem escolhe os gestos e os ajusta ao próprio jeito. Convenção dos eixos em index.js.
const SWAP = { uL: 'uR', lL: 'lR', hL: 'hR', tL: 'tR', kL: 'kR', fL: 'fR' }, OTHER = { ...SWAP, ...Object.fromEntries(Object.entries(SWAP).map(([a, b]) => [b, a])) };
const flip = p => Object.fromEntries(Object.entries(p).map(([k, v]) => k === 'ease' ? [k, v] : k === 'pos' ? [k, [-v[0], v[1], v[2]]] : [OTHER[k] || k, [v[0], -v[1], -v[2]]]));
/** A mesma animação com o outro lado do corpo. */
export const mirror = c => ({ ...c, keys: c.keys.map(([t, p]) => [t, flip(p)]), ...(c.turn ? { turn: [c.turn[0], c.turn[1], -c.turn[2]] } : {}) });
/** Fecha o conjunto: todo golpe com `end` volta ao repouso naquele tempo, sem precisar repetir a pose. */
export function finish(set) {
  for (const k in set.clips) { const c = set.clips[k]; if (!c.end) continue; const last = { }; for (const [, p] of c.keys) for (const b in p) if (b !== 'ease') last[b] = set.idle[b] || [0, 0, 0]; c.keys.push([c.end, last]); c.closed = true; }
  return set;
}
const clip = (end, keys, more) => ({ end, keys, ...more });
// ---- golpes com o braço direito (use mirror para o esquerdo)
/** Soco reto. twist: giro do tronco; low: quanto abaixa. */
export const jab = ({ twist = 0.6, low = 0, step = 0.6, guard = -1.7, t = 0.12, end = 0.42, reach = -1.55, open = 0 } = {}) => clip(end, [
  [0, { ch: [0.02, -twist * 0.9, 0], sp: [0, -twist * 0.35, 0], uR: [0.3, 0, -0.35], lR: [-2, 0, 0], uL: [-0.8, 0, 0.1], lL: [guard, 0, 0], tL: [-step * 0.6, 0, 0], kL: [0.45, 0, 0], tR: [step * 0.5, 0, 0], kR: [0.3, 0, 0], pos: [0, -low * 0.5, -0.03] }],
  [t, { ch: [0.14, twist, 0], sp: [0.06, twist * 0.5, 0], uR: [reach, 0, 0.3], lR: [0, 0, 0], hR: [open, 0, 0], uL: [-0.4, 0, 0.35], tL: [-step, 0, 0], kL: [step * 0.9, 0, 0], tR: [step * 0.8, 0, 0], kR: [0.15, 0, 0], pos: [0, -low, 0.08], ease: 'out' }], [t + 0.08, {}]]);
/** Gancho largo, de lado. */
export const hook = ({ twist = 0.75, high = 0, t = 0.13, end = 0.44, low = 0.04 } = {}) => clip(end, [
  [0, { ch: [0.05, -twist, 0], sp: [0, -twist * 0.4, 0], uR: [0.2, 0, -1.05], lR: [-1.2, 0, 0], uL: [-0.8, 0, 0], lL: [-1.7, 0, 0], tR: [0.3, 0, 0], kR: [0.35, 0, 0], tL: [-0.4, 0, 0], kL: [0.45, 0, 0], pos: [0, -low, 0] }],
  [t, { ch: [0.14, twist, 0.05], sp: [0.06, twist * 0.5, 0], uR: [-1.5 - high, 0, 0.65], lR: [-0.6, 0, 0], uL: [0.1, 0, 0.5], ease: 'out' }], [t + 0.08, {}]]);
/** De baixo para cima. */
export const upper = ({ t = 0.15, end = 0.5, dip = 0.16 } = {}) => clip(end, [
  [0, { pos: [0, -dip, 0], ch: [0.3, -0.5, 0], sp: [0.15, -0.2, 0], uR: [0.35, 0, -0.3], lR: [-1.3, 0, 0], uL: [-0.8, 0, 0.1], lL: [-1.6, 0, 0], tL: [-0.7, 0, 0.05], kL: [1, 0, 0], tR: [-0.1, 0, -0.05], kR: [0.8, 0, 0] }],
  [t, { pos: [0, 0.05, 0.05], ch: [-0.2, 0.5, 0], sp: [-0.1, 0.25, 0], uR: [-2.4, 0, 0.25], lR: [-0.8, 0, 0], uL: [0.2, 0, 0.4], tL: [-0.25, 0, 0], kL: [0.2, 0, 0], tR: [0.35, 0, 0], kR: [0.15, 0, 0], ease: 'out' }], [t + 0.1, {}]], { full: true });
/** Chute alto com a perna direita. */
export const kick = ({ t = 0.16, end = 0.56, high = 1.5, spin = 0 } = {}) => clip(end, [
  [0, { hp: [0, -0.5, 0], ch: [0.1, -0.2, 0], uL: [-0.8, 0, 0.4], lL: [-1.5, 0, 0], uR: [-0.4, 0, -0.6], lR: [-1.2, 0, 0], tR: [-0.5, 0, -0.1], kR: [1.6, 0, 0], tL: [-0.1, 0, 0], kL: [0.25, 0, 0] }],
  [t, { hp: [-0.3, 0.5, 0.15], ch: [0.1, -0.35, 0], uL: [0.2, 0, 0.8], uR: [0.6, 0, -0.6], tR: [-high, 0, -0.15], kR: [0.05, 0, 0], fR: [0.3, 0, 0], tL: [0.15, 0, 0], kL: [0.1, 0, 0], pos: [0, 0.02, 0], ease: 'out' }], [t + 0.12, {}]], { full: true, ...(spin ? { turn: [0, t + 0.06, spin] } : {}) });
/** Corte ou pancada de lado com o que estiver na mão direita, de fora para dentro. */
export const swing = ({ t = 0.14, end = 0.46, twist = 0.8, a = -1.35, prop, two = false, low = 0.03 } = {}) => clip(end, [
  [0, { ch: [0.03, -twist, 0], sp: [0, -twist * 0.35, 0], uR: [a + 0.1, 0, -1.15], lR: [-0.6, 0, 0], ...(two ? { uL: [a + 0.1, 0, -0.55], lL: [-0.7, 0, 0] } : { uL: [-0.9, 0, 0.1], lL: [-1.2, 0, 0] }), tL: [-0.45, 0, 0], kL: [0.45, 0, 0], tR: [0.3, 0, 0], kR: [0.25, 0, 0], pos: [0, -low, 0] }],
  [t, { ch: [0.1, twist * 0.9, 0], sp: [0.05, twist * 0.4, 0], uR: [a, 0, 0.6], lR: [-0.1, 0, 0], ...(two ? { uL: [a, 0, 0.35], lL: [-0.5, 0, 0] } : { uL: [0.25, 0, 0.55] }), ease: 'out' }], [t + 0.08, {}]], prop ? { prop } : {});
/** A volta do corte: de dentro para fora. */
export const back = ({ t = 0.13, end = 0.46, twist = 0.75, a = -1.35, prop, two = false } = {}) => clip(end, [
  [0, { ch: [0.05, twist, 0], sp: [0.03, twist * 0.35, 0], uR: [a, 0, 0.8], lR: [-0.9, 0, 0], ...(two ? { uL: [a, 0, 0.5], lL: [-0.6, 0, 0] } : { uL: [-0.5, 0, 0.5], lL: [-1, 0, 0] }), tL: [-0.35, 0, 0], kL: [0.4, 0, 0], tR: [0.3, 0, 0], kR: [0.25, 0, 0] }],
  [t, { ch: [0.06, -twist * 0.9, 0], sp: [0.03, -twist * 0.35, 0], uR: [a, 0, -0.9], lR: [-0.08, 0, 0], ...(two ? { uL: [a, 0, -0.4] } : { uL: [-0.9, 0, 0.1] }), ease: 'out' }], [t + 0.08, {}]], prop ? { prop } : {});
/** De cima para baixo, com uma ou duas mãos. */
export const chop = ({ t = 0.2, hit = 0.1, end = 0.62, two = true, prop, sink = 0.2 } = {}) => clip(end, [
  [0, { pos: [0, 0.02, 0], ch: [-0.25, two ? 0 : -0.35, 0], sp: [-0.1, 0, 0], uR: [-2.8, 0, two ? 0.12 : -0.15], lR: [-0.9, 0, 0], ...(two ? { uL: [-2.8, 0, -0.12], lL: [-0.9, 0, 0] } : { uL: [-1, 0, 0.3], lL: [-0.8, 0, 0] }), tL: [-0.3, 0, 0.05], kL: [0.3, 0, 0], tR: [0.2, 0, -0.05], kR: [0.2, 0, 0] }], [t, {}],
  [t + hit, { pos: [0, -sink, 0.08], ch: [0.45, two ? 0 : 0.3, 0], sp: [0.25, 0, 0], hd: [-0.35, 0, 0], uR: [-0.95, 0, two ? 0.15 : 0.1], lR: [-0.1, 0, 0], ...(two ? { uL: [-0.95, 0, -0.15], lL: [-0.1, 0, 0] } : { uL: [0.3, 0, 0.5] }), tL: [-0.95, 0, 0.08], kL: [1.05, 0, 0], tR: [0.35, 0, -0.08], kR: [0.75, 0, 0], ease: 'in' }], [t + hit + 0.16, {}]], { full: true, ...(prop ? { prop } : {}) });
// ---- gestos de lançar
/** Aponta ou empurra com a mão direita. */
export const point = ({ t = 0.07, end = 0.36, twist = 0.35, hand = -0.7, up = 0 } = {}) => clip(end, [
  [0, { ch: [0, -twist, 0], uR: [-0.9 - up, 0, 0.2], lR: [-1.7, 0, 0], uL: [-0.3, 0, 0.2], lL: [-0.7, 0, 0] }], [t, { ch: [0.05, twist, 0], uR: [-1.55 - up, 0, 0.14], lR: [-0.05, 0, 0], hR: [hand, 0, 0], ease: 'out' }], [t + 0.1, {}]]);
/** Arremesso por cima do ombro. */
export const lob = ({ t = 0.18, end = 0.62, twist = 0.6 } = {}) => clip(end, [
  [0, { ch: [-0.15, -twist, 0], sp: [-0.05, -twist * 0.4, 0], uR: [-2.3, 0, -0.7], lR: [-1.5, 0, 0], uL: [-1.3, 0, 0], lL: [-0.3, 0, 0], tL: [-0.5, 0, 0], kL: [0.4, 0, 0], tR: [0.35, 0, 0], kR: [0.35, 0, 0] }], [t, {}],
  [t + 0.09, { ch: [0.25, twist, 0], sp: [0.12, twist * 0.4, 0], uR: [-1.2, 0, 0.25], lR: [-0.1, 0, 0], hR: [0.4, 0, 0], uL: [0.4, 0, 0.5], lL: [-0.8, 0, 0], ease: 'out' }], [t + 0.2, {}]]);
/** Empurra o ar com as duas mãos depois de juntá-las. gather: quanto tempo segura. */
export const push = ({ gather = 0.3, hold = 0.3, end = 1.1, low = 0.12, wide = 0.1 } = {}) => clip(end, [
  [0, { pos: [0, -low * 0.5, -0.03], ch: [-0.08, -0.3, 0], uL: [-0.7, 0, -0.35], lL: [-1.8, 0, 0], uR: [-0.5, 0, 0.3], lR: [-1.9, 0, 0], tL: [-0.4, 0, 0.08], kL: [0.45, 0, 0], tR: [0.3, 0, -0.08], kR: [0.35, 0, 0] }], [gather, { pos: [0, -low, -0.06], ch: [-0.14, -0.4, 0] }],
  [gather + 0.1, { pos: [0, -low, 0.1], ch: [0.15, 0, 0], hd: [-0.08, 0, 0], uL: [-1.5, 0, wide - 0.2], lL: [-0.1, 0, 0], hL: [-0.9, 0, 0], uR: [-1.5, 0, 0.2 - wide], lR: [-0.1, 0, 0], hR: [-0.9, 0, 0], tL: [-0.85, 0, 0.1], kL: [0.8, 0, 0], tR: [0.55, 0, -0.1], kR: [0.15, 0, 0], fR: [-0.35, 0, 0], ease: 'out' }], [gather + 0.1 + hold, {}]], { full: true });
/** Levanta as mãos do chão ao céu. */
export const lift = ({ t = 0.3, hold = 0.25, end = 1, top = -2.5, two = true } = {}) => clip(end, [
  [0, { pos: [0, -0.16, 0], ch: [0.35, 0, 0], hd: [0.05, 0, 0], ...(two ? { uL: [-0.5, 0, 0.3], lL: [-0.5, 0, 0] } : {}), uR: [-0.5, 0, -0.3], lR: [-0.5, 0, 0], tL: [-0.6, 0, 0.1], kL: [0.85, 0, 0], tR: [-0.3, 0, -0.1], kR: [0.8, 0, 0] }],
  [t, { pos: [0, 0.03, 0], ch: [-0.2, 0, 0], hd: [-0.2, 0, 0], ...(two ? { uL: [top, 0, 0.45], lL: [-0.25, 0, 0], hL: [-0.4, 0, 0] } : {}), uR: [top, 0, -0.45], lR: [-0.25, 0, 0], hR: [-0.4, 0, 0], tL: [-0.1, 0, 0.1], kL: [0.12, 0, 0], tR: [0, 0, -0.1], kR: [0.12, 0, 0], ease: 'out' }], [t + hold, {}]], { full: true });
/** Junta as mãos no peito. */
export const clasp = ({ t = 0.14, hold = 0.35, end = 0.9, bow = 0.1 } = {}) => clip(end, [[0, { uL: [-0.6, 0, 0.3], lL: [-1.4, 0, 0], uR: [-0.6, 0, -0.3], lR: [-1.4, 0, 0] }], [t, { ch: [bow, 0, 0], hd: [bow * 1.3, 0, 0], uL: [-0.85, 0, -0.43], lL: [-1.8, 0, 0], uR: [-0.85, 0, 0.43], lR: [-1.8, 0, 0], ease: 'out' }], [t + hold, {}]]);
// ---- deslocamentos
/** Arrancada inclinada. arms: 'back' braços para trás, 'shoulder' ombro na frente, 'guard' antebraços cruzados. */
export const rush = ({ time = 0.32, end = 0.6, lean = 0.5, arms = 'back' } = {}) => clip(end, [
  [0, { pos: [0, -0.2, 0], hp: [lean, arms === 'shoulder' ? 0.7 : 0.15, 0], ch: [0.2, arms === 'shoulder' ? 0.3 : -0.1, 0], hd: [-lean, arms === 'shoulder' ? -0.8 : 0, 0], tL: [-1.3, 0, 0], kL: [1.2, 0, 0], tR: [0.6, 0, 0], kR: [0.5, 0, 0],
    ...(arms === 'back' ? { uL: [0.9, 0, 0.45], lL: [-0.2, 0, 0], uR: [0.9, 0, -0.45], lR: [-0.2, 0, 0] } : arms === 'shoulder' ? { uR: [-0.6, 0, -0.2], lR: [-2, 0, 0], uL: [0.5, 0, 0.3], lL: [-1, 0, 0] } : { uL: [-1.3, 0, -0.5], lL: [-1.6, 0, 0], uR: [-1.3, 0, 0.5], lR: [-1.6, 0, 0] }) }], [time, {}]], { full: true, fade: 0.03 });
/** Patinação: uma perna estendida atrás, braços abertos. */
export const skate = ({ time = 0.36, end = 0.7, wide = 1, lean = 0.3 } = {}) => clip(end, [[0, { pos: [0, -0.18, 0], hp: [lean, 0.2, 0.08], ch: [0.1, -0.15, 0], hd: [-lean * 0.9, 0, 0], uL: [-0.3, 0, wide], lL: [-0.2, 0, 0], uR: [0.4, 0, -wide], lR: [-0.2, 0, 0], tL: [-0.75, 0, 0.05], kL: [0.9, 0, 0], tR: [0.95, 0, -0.12], kR: [0.15, 0, 0], fR: [0.5, 0, 0] }], [time, { hp: [lean * 0.8, -0.1, -0.05], uL: [0.1, 0, wide * 1.1] }]], { full: true, fade: 0.04 });
/** Salto: encolhe, abre no alto e cai agachado. */
export const jump = ({ up = 0.2, land = 0.5, end = 0.95, arms = -2.6, turn = 0, roll = 0, prop } = {}) => clip(end, [
  [0, { pos: [0, -0.14, 0], hp: [0.2, 0, 0], ch: [0.25, 0, 0], uL: [0.6, 0, 0.3], lL: [-0.3, 0, 0], uR: [0.6, 0, -0.3], lR: [-0.3, 0, 0], tL: [-1, 0, 0], kL: [1.5, 0, 0], tR: [-0.5, 0, 0], kR: [1.2, 0, 0] }],
  [up, { pos: [0, 0.02, 0], hp: [-0.15, 0, 0], ch: [-0.15, 0, 0], uL: [arms, 0, 0.3], lL: [-0.5, 0, 0], uR: [arms, 0, -0.3], lR: [-0.5, 0, 0], tL: [-1.2, 0, 0.05], kL: [1.6, 0, 0], tR: [-0.2, 0, -0.05], kR: [1.2, 0, 0], ease: 'out' }],
  [land, { pos: [0, -0.3, 0], hp: [0.25, 0, 0], ch: [0.35, 0, 0], hd: [-0.35, 0, 0], uL: [-0.7, 0, 0.35], lL: [-0.3, 0, 0], uR: [-0.9, 0, -0.1], lR: [-0.15, 0, 0], tL: [-1.35, 0, 0.12], kL: [1.7, 0, 0], tR: [-0.4, 0, -0.12], kR: [1.5, 0, 0], ease: 'in' }], [land + 0.14, {}]], { full: true, fade: 0.03, air: [0.05, land], ...(turn ? { turn: [0.04, land, turn] } : {}), ...(roll ? { roll: [0.04, land, roll] } : {}), ...(prop ? { prop } : {}) });
/** Explosão de força: encolhe e abre o corpo todo. */
export const unleash = ({ hold = 0.5, end = 1.4, wide = 1.1, fists = -0.4, prop } = {}) => clip(end, [
  [0, { pos: [0, -0.2, 0], ch: [0.45, 0, 0], sp: [0.1, 0, 0], hd: [0.3, 0, 0], uL: [-0.7, 0, -0.35], lL: [-2, 0, 0], uR: [-0.7, 0, 0.35], lR: [-2, 0, 0], tL: [-0.7, 0, 0.14], kL: [0.95, 0, 0], tR: [-0.5, 0, -0.14], kR: [0.9, 0, 0] }], [hold, { pos: [0, -0.24, 0] }],
  [hold + 0.14, { pos: [0, 0.03, 0], ch: [-0.34, 0, 0], sp: [-0.08, 0, 0], hd: [-0.28, 0, 0], uL: [0.1, 0, wide], lL: [fists, 0, 0], uR: [0.1, 0, -wide], lR: [fists, 0, 0], tL: [-0.14, 0, 0.18], kL: [0.15, 0, 0], tR: [-0.05, 0, -0.18], kR: [0.15, 0, 0], ease: 'back' }], [hold + 0.5, {}]], { full: true, ...(prop ? { prop } : {}) });
/** Poses soltas com tempo: seq(fim, [t, pose], ...). */
export const seq = (end, ...keys) => clip(end, keys);
export const whole = c => ({ ...c, full: true });
