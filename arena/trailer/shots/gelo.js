import { SKY } from '../patio.js'; import { petal } from '../patio.js'; import { rail } from '../film.js'; import { battle, cast, POSE, PLACE, IDS, RIM } from '../batalha.js'; import { V, clampK } from '../../client/src/mvp/kit.js';
export const night = { exp: 1.0, con: 0.26, sat: 0.92, sh: '#4a5a8a', hi: '#ffd9b0', bloom: 0.42, th: 0.6, hal: 0.1, streak: 0.16, sc: '#ff8a5a', vig: 0.55 };
const base = { ...SKY, lead: IDS.yuuji, cast: cast(), fog: ['#2c0a0c', 24, 130], floor: 0x111111, shadow: 9, sun: [0, 0.2, -1], light: { from: [-4, 8, 7], behind: [2, 5, -9], back: RIM.yuuji, edge: 0.55, night: 2.5, nightSoft: 2.0, nightRim: 6 }, body: [[0, POSE.yuuji]], path: [[0, ...PLACE.yuuji]] };
const v = (p, l, f = 40, focus, x = {}) => ({ ...base, dur: 2, hand: 0, cam: [{ t: 0, p, l, f }], look: { ...night, ...x }, build(S) { battle(S); } });
// o plano-sequência: a câmera segue a pétala pelo meio da batalha parada
const EYE = [[0, -6.5, 4.4, 1.5], [1.9, -5.4, 3.6, 1.05], [3.3, -3.4, 1.9, -0.6], [4.7, -1.2, 1.65, -0.95], [6.0, 1.75, 1.85, -1.05], [7.2, 2.5, 1.95, -0.75], [8.2, 2.15, 1.85, 0.75], [9.1, 1.0, 1.85, 1.75], [10.1, 0.75, 1.95, 3.5], [11.0, 0.0, 1.45, 3.0], [12.6, -0.14, 1.38, 1.7]];
const AIM = [[0, -4.75, 4.0, -0.6], [1.7, -4.6, 3.6, -0.6], [3.0, -3.4, 1.15, -2.6], [4.5, -0.3, 1.45, -2.6], [5.9, 3.45, 1.6, -2.7], [7.1, 5.4, 1.85, 0.1], [8.1, 3.6, 1.75, 1.7], [8.9, 2.5, 1.65, 2.55], [9.9, -1.8, 2.05, 2.4], [10.9, -0.14, 1.72, 0], [12.6, -0.14, 1.74, 0]];
const LENS = [[0, 34], [3, 44], [6, 46], [9, 42], [10.7, 36], [12.6, 31]];
export default {
  'gelo.a': { ...base, dur: 300, hand: 0.35, n: 5, cam: { p: EYE, l: AIM, f: LENS, r: [[0, 3], [3, -4], [6, 3], [8.4, -5], [10.7, 1], [12.6, 0]] }, look: { ...night, focus: S => S.petalAt || V(0, 1.7, 0), ap: 9, mx: 10 }, build(S) {
    battle(S); const m = petal(S, 0.085), q = V(0, 0, 0); S.tick(t => { const e = rail(EYE, t), a = rail(AIM, t), k = clampK(t, 10.2, 12.0), d = 1.5; q.set(a[0] - e[0], a[1] - e[1], a[2] - e[2]).normalize(); const s = V(-q.z, 0, q.x); m.position.set(e[0], e[1], e[2]).addScaledVector(q, d).addScaledVector(s, Math.sin(t * 0.9) * 0.24).add(V(0, Math.sin(t * 1.3 + 1) * 0.1 - 0.05, 0)).lerp(S.core.clone().add(V(0, 0.03 - (t - 11) * 0.014, 0.05)), k); m.rotation.set(t * 1.15 + Math.sin(t) * 0.6, t * 0.8, Math.sin(t * 1.4) * 0.8); (S.petalAt ||= V(0, 0, 0)).copy(k > 0.6 ? m.position : V(e[0], e[1], e[2]).addScaledVector(q, 2.0)); });
  } },
  'gelo.v1': v([0, 2.2, 10.5], [0, 1.8, 0], 40), 'gelo.v2': v([-1.6, 1.9, 1.9], [0.4, 1.5, 0], 38), 'gelo.v3': v([-4.6, 2.6, 4.2], [0, 1.6, 1.2], 42), 'gelo.v4': v([2.6, 1.7, -0.6], [-2.5, 1.5, -2.9], 46), 'gelo.v5': v([-7.6, 4.4, 1.2], [0, 1.6, -0.2], 44), 'gelo.v6': v([1.3, 1.2, 4.6], [-2.6, 1.9, 2.4], 40),
};
