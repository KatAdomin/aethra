// Os 41, um por faixa: cor chapada, luz dura e um gesto.
import { pose, L, A } from '../../client/src/mvp/kit.js';
const C = ['#e9e0cd', '#d8321f', '#17161c', '#e7a62c', '#2b6f73', '#c9c3b4', '#7d1d18', '#39424e'], AR = [['guard', 0.1, 0], ['crossed', -0.06, 0], ['pockets', 0.05, 0.08], ['hip', -0.05, -0.08], ['back', 0.12, 0]], o = {};
for (let i = 1; i <= 41; i++) { const id = 'character' + String(i).padStart(2, '0'), n = i - 1, c = C[(n * 3 + Math.floor(n / 14)) % 8], [arm, x, r] = AR[(n * 2) % 5], s = n % 2 ? 1 : -1, dark = '#17161c#7d1d18#39424e#2b6f73'.includes(c);
  o['elenco.c' + String(i).padStart(2, '0')] = { lead: id, dur: 40, n: 3, hand: 0.2, sky: [c, c, c], noFloor: true, floor: null, body: [[0, pose(L.stand, A[arm], { hd: [0.18, 0.5 * s, r], ch: [0, 0.25 * s, 0] })], [0.5, pose(L.stand, A[arm], { hd: [x * 0.6, 0.12 * s, r], ch: [0, 0.12 * s, 0] })], [1.7, pose(L.stand, A[arm], { hd: [x * 0.5, 0.05 * s, r], ch: [0, 0.08 * s, 0] })]], path: [[0, 0, 0, 0, 0]], light: { sky: 0xffffff, ground: 0x886655, soft: 1.0, i: 3.4, rim: 5, from: [3.4 * s, 4, 3.2], behind: [-3 * s, 3, -4], edge: 0.35, back: dark ? '#ffe2c0' : '#ffffff' },
    cam: [{ t: 0, on: 'head', p: [0.1 * s, 0.02, 1.9], q: [0.04 * s, 0, 1.55], l: [0, -0.1, 0], f: 32, e: 'out' }], look: { exp: 0.72, con: 0.42, bloom: 0.08, vig: 0, streak: 0, hal: 0 } }; }
export default o;
