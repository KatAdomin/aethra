// A FAZENDA NO CAPÍTULO 2 — o que muda no mesmo cenário: placas na porteira e nas cercas, lampiões, potes de ração,
// sucata nos viveiros, a escada improvisada, e onde cada bicho dorme (de noite) ou pasta (de manhã).
import { THREE, clamp, mix, rng } from '../core/kit.js';
import { Rebanho } from './bichos.js';
import { CASINHA, CELEIRO, CERCADOS, VIZINHOS } from './sitio.js';
const FER = [0x8a5a3e, 0x7a6a5e, 0x9a6a48, 0x6f665e, 0x84786c, 0xa07a5a], ACO = [0x7f8488, 0x6d7276, 0x8d8f8e, 0x5f6468];
export const VIVEIROS = [...CERCADOS, ...VIZINHOS], viveiro = (id) => VIVEIROS.find((c) => c.id === id);
export const dentroDe = (x, z, m = 0) => VIVEIROS.find(({ r }) => x > r[0] + m && x < r[2] - m && z > r[1] + m && z < r[3] - m) || null;
// um pote por viveiro, encostado no cocho ou na casinha que já estava lá
export const POTES = { porcos: [-12.2, -14.7], galinhas: [-18.4, -31.4], vacas: [-37.6, -24.4], ovelhas: [14, -10.3], gansos: [17.4, -29.2], cavalos: [38, -15], 'v-vaca': [33, -55.5], 'v-porco': [32.6, -64.4], 'v-galinha': [33, -72.2], 'v-cavalo': [33.4, -81.2] };
// cinco sucatas; 'rota' é o caminho com espaço entre os bichos que dormem, do portãozinho até ela
export const SUCATAS = [
  { id: 's-roda', c: 'porcos', pos: [-19.8, -12.6], tipo: 1, rota: [[-6, -13], [-9.4, -12.4], [-13, -11.7], [-15.6, -13.3], [-19.6, -12.8]] },
  { id: 's-grade', c: 'gansos', pos: [18.8, -36.8], tipo: 0, rota: [[6, -31], [9.4, -30.8], [10, -36.8], [14.4, -38], [18.6, -36.9]] },
  { id: 's-chapa', c: 'vacas', pos: [-47.6, -32.6], tipo: 2, rota: [[-26, -22], [-30.4, -22.4], [-35, -27], [-38.4, -30.4], [-43.4, -30.6], [-47.4, -32.4]] },
  { id: 's-porta', c: 'cavalos', pos: [51, -31.6], tipo: 3, rota: [[26, -22], [31, -21], [37, -23.4], [42, -30.2], [46.8, -31.4], [50.8, -31.8]] },
  { id: 's-tambor', c: 'v-cavalo', pos: [36.6, -78.8], tipo: 4, rota: [[28, -80], [31, -79.6], [34, -78], [36.4, -78.8]] },
];
const seg = (x, z, R) => { let m = 1e9; for (let i = 0; i < R.length - 1; i++) { const [a, b] = R[i], [c, d] = R[i + 1], dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)); m = Math.min(m, Math.hypot(x - a - dx * t, z - b - dz * t)); } return m; };

// ---------- parte fixa ---------- (antes de w.fechar)
export function extras(w, { noite }) {
  const b = w.b, f = w.fol, q = rng(903);
  // placas de metal por toda a volta: por elas ninguém passa nem escala
  const placas = (x0, z0, x1, z1, lado) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2.1), a = Math.atan2(-(z1 - z0), x1 - x0); f.at(x0, 0, z0, a, () => { for (let i = 0; i < n; i++) { const m = (i + .5) * L / n, h = 2.25 + q() * .5, c = q() < .6 ? ACO[q() * 4 | 0] : FER[q() * 6 | 0]; f.box(m, .02, lado * (.15 + (i & 1) * .03), L / n + .12, h, .035, c, { rz: (q() - .5) * .035, j: .1 }); if (i % 2) f.box(m, .7 + q() * .9, lado * .22, L / n * 1.3, .1, .04, 0x4f4a48, { rz: (q() - .5) * .5 }); } }); };
  placas(-58, 0, -3.15, 0, 1); placas(3.15, 0, 58, 0, 1); placas(-58, -43.5, -58, 0, 1); placas(58, -43.5, 58, 0, -1); placas(-58, -43, -27, -43, -1); placas(28, -43, 58, -43, -1);
  // telhados onde só um gato chega
  const [hx, hz] = CASINHA; w.telhados.push({ x: hx, z: hz + .1, w: 2.72, d: 2.8, y: 2.745, inc: .12, casa: true });
  // atrás do quê dá para se esconder, além de paredes: fardos redondos
  w.tapa = [[-44, -14], [46, -27], [42, -101], [46, -97]].map(([x, z]) => ({ x, z, r: .72, h: 1.3 }));
  if (!noite) return;
  // lampiões nas construções
  w.lampioes = []; const lampiao = (x, y, z, dx, dz, forca = 26, R = 5.2) => { b.cyl(x, y, z, .1, .08, .26, 7, 0x3a3634); b.cyl(x, y + .28, z, .13, .03, .1, 7, 0x3a3634); b.tubo([[x, y + .38, z], [x - dx * .1, y + .5, z - dz * .1], [x - dx * .32, y + .48, z - dz * .32]], .015, 0x3a3634, 4); w.luz.cyl(x, y + .04, z, .105, .085, .17, 7, 0xffc46a); b.lampada(x + dx * .1, y + .1, z + dz * .1, forca, 0xffb060, 15); w.lampioes.push([x + dx * R * .3, z + dz * R * .3, R]); };
  const z1 = CELEIRO.z1; lampiao(-3.7, 3.1, z1 + .5, 0, 1); lampiao(3.7, 3.1, z1 + .5, 0, 1); lampiao(14.5, 2.5, -58, 1, 0, 18, 4); lampiao(hx - .9, 2.2, hz + 2.65, 0, 1, 20, 4.4); lampiao(-3.35, 2.9, -.32, 0, -1, 20, 4.8); lampiao(3.35, 2.9, -.32, 0, -1, 20, 4.8); lampiao(27.7, 1.9, -86.1, -1, 0, 14, 3.6); lampiao(-14.5, 2.6, -60, -1, 0, 12, 3.6);
  for (const [x, z] of [[27.95, -86.1]]) f.cyl(x, 0, z, .07, .06, 2.5, 5, 0x5a4838);
}
// mancha de luz no chão, somada por cima do que já está desenhado
export function clarao(w, x, y, z, R, cor = 0xffb060, op = .5) { const n = 22, g = new THREE.BufferGeometry(), p = [], c = [], K = new THREE.Color(cor); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, e = (i + 1) / n * 6.2832; for (const [r0, r1, k0, k1] of [[0, .45, 1, .42], [.45, 1, .42, 0]]) { const v = (r, a1, k) => { p.push(Math.sin(a1) * R * r, 0, Math.cos(a1) * R * r); c.push(K.r * k, K.g * k, K.b * k); }; v(r0, a, k0); v(r1, a, k1); v(r1, e, k1); if (r0) { v(r0, a, k0); v(r1, e, k1); v(r0, e, k0); } } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.renderOrder = 3; w.scene.add(m); return m; }

// ---------- peças de sucata ---------- cada uma vira um lance da escada; no chão ela aparece caída
const PECA = [
  (o) => { for (const s of [-1, 1]) o.box(0, 0, s * .4, .05, 1.42, .05, 0x55504c); for (let i = 0; i < 5; i++) o.box(0, .1 + i * .3, 0, .035, .035, .8, 0x6a645e); o.box(0, 1.38, 0, .06, .05, .86, 0x55504c); }, // grade de cama
  (o) => { const n = 12; for (let i = 0; i < n; i++) { const a = i / n * 6.283, e = (i + 1) / n * 6.283; o.tubo([[0, .72 + Math.cos(a) * .62, Math.sin(a) * .62], [0, .72 + Math.cos(e) * .62, Math.sin(e) * .62]], .032, 0x7a5a48, 4); if (i % 2 === 0) o.tubo([[0, .72, 0], [0, .72 + Math.cos(a) * .62, Math.sin(a) * .62]], .018, 0x8a6a54, 4); } o.cyl(-.07, .72, 0, .09, .09, .14, 8, 0x4f4440, { axis: 'x' }); }, // roda de arado
  (o) => { for (let i = 0; i < 7; i++) o.box((i & 1) * .03, 0, -.42 + i * .14, .025, 1.44, .145, i & 1 ? 0x9a6a48 : 0x84786c, { j: .1 }); for (const y of [.3, 1.1]) o.box(-.04, y, 0, .05, .07, .98, 0x5f564e); }, // chapa ondulada
  (o) => { o.box(0, .04, 0, .07, .78, .92, 0x5f7f86, { j: .09 }); for (const s of [-1, 1]) o.box(0, .82, s * .42, .05, .5, .05, 0x567680, { rx: s * -.16 }); o.box(0, 1.3, 0, .05, .05, .74, 0x567680); o.box(-.05, .6, .3, .03, .04, .16, 0x2e2a28); o.box(-.045, .2, -.1, .012, .2, .3, 0x8a5a3e, { rx: .3 }); }, // porta de carro
  (o) => { o.cyl(0, .02, 0, .3, .3, .86, 10, 0x8a5a3e, { topCol: 0x3a3432, j: .1 }); for (const y of [.28, .58]) o.cyl(0, y, 0, .315, .315, .035, 10, 0x5a4a40); o.box(0, .9, 0, .5, .07, .8, 0x6a5240, { rx: .05 }); o.box(0, .97, .3, .06, .46, .06, 0x55504c); o.box(0, .97, -.3, .06, .46, .06, 0x55504c); }, // tambor
];
export const LANCE = 1.46, ESCADA2 = { x: -16.72, z: -57.2, inc: .256, alt: LANCE * 5 };
// altura do telhado da construção em x (para quem anda por cima dele)
export const telhadoC = (x) => { const a = Math.abs(x); return a > 7.7 ? mix(11.5, 7.1, clamp((a - 7.7) / 7)) + .08 : mix(13.12, 11.5, a / 7.7) + .08; };

// ---------- parte que se move ---------- (depois de w.fechar)
export function moveisCap2(w, { noite }) {
  const [hx, hz] = CASINHA; for (const s of w.solidos) if (s.mx[1] === 3 && Math.abs(s.mn[0] - (hx - 2.65)) < .05) s.mx[1] = 2.55;
  // a porteira: chapas parafusadas por cima dos furos, dos dois lados, e mais altas que antes
  w.porteira.fura(false); w.porteira.abre(0); w.travaP.visible = true; w.placasP = w.folhas.map((g, k) => { const s = -g.s, m = w.movel([0, 0, 0], (o) => { const t = rng(50 + k); for (const lado of [-1, 1]) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const c = t() < .7 ? ACO[t() * 4 | 0] : FER[t() * 6 | 0]; o.box(s * (.47 + i * .92), .08 + j * 1.04, lado * (.12 + ((i + j) & 1) * .03), 1.0, 1.1, .035, c, { rz: (t() - .5) * .05, j: .1 }); for (const [a, b2] of [[-.42, .08], [.42, .08], [-.42, 1], [.42, 1]]) o.cyl(s * (.47 + i * .92) + a, .08 + j * 1.04 + b2 * .92 + .04, lado * .165 - .01, .03, .03, .02, 5, 0x3f3b3a, { axis: 'z' }); } if (k) o.box(s * 2.82, .1, lado * .13, .26, 3.1, .04, 0x5f6468, { j: .1 }); o.box(s * 1.38, 1.5, lado * .2, 2.9, .16, .06, 0x4f4a48, { rz: s * lado * .62 }); o.box(s * 1.38, 2.6, lado * .2, 2.8, .13, .06, 0x5f5a56); } }, { seed: 88 + k }); g.add(m); return m; });
  w.correnteP = w.movel([0, 0, 0], (o) => { for (let i = 0; i < 11; i++) o.box(-.42 + i * .084, 1.32 + Math.sin(i * .9) * .05, -.27, .075, .04, .03, 0x8e8c88, { rz: i }); o.box(.02, 1.06, -.29, .17, .17, .07, 0xb0903f); o.tubo([[-.03, 1.22, -.29], [-.03, 1.33, -.29], [.07, 1.33, -.29], [.07, 1.22, -.29]], .014, 0xa8a49c, 4); }, { seed: 7 }); w.porteira.bloco.mx[1] = 3.2;
  // janela da casinha: apagada enquanto ele dorme
  w.janelaC = w.movel([hx + 1.5, 1.17, hz + 2.2 + .086], (o) => o.box(0, 0, 0, .64, .64, .012, 0xffc268, { j: 0 }), { luz: true }); if (noite) w.escuroC = w.movel([hx + 1.5, 1.17, hz + 2.2 + .082], (o) => o.box(0, 0, 0, .64, .64, .008, 0x1c2230, { j: 0 }), { luz: true }); w.janelaC.visible = !noite;
  if (noite) {
    for (const [x, z, R] of w.lampioes) clarao(w, x, .035, z, R, 0xffa858, .34);
    // lua e estrelas
    const lua = new THREE.Mesh(new THREE.IcosahedronGeometry(9, 2), new THREE.MeshBasicMaterial({ color: 0xe9eef6, fog: false })), n = 380, p = new Float32Array(n * 3), t = rng(17), L = new THREE.Vector3(.55, .5, -.62).normalize().multiplyScalar(262); for (let i = 0; i < n; i++) { const a = t() * 6.283, y = .1 + t() * .88, r = Math.sqrt(1 - y * y); p.set([Math.cos(a) * r * 270, y * 270, Math.sin(a) * r * 270], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const e = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcdd8ee, size: 1.5, fog: false, transparent: true, opacity: .8, depthWrite: false })); e.renderOrder = -9; lua.renderOrder = -8; w.scene.add(e, lua); w.up.push(() => { const c = w.cam?.position; if (c) { e.position.copy(c); lua.position.copy(c).add(L); } });
  }
  // potes de ração
  w.potes = Object.entries(POTES).map(([id, [x, z]], i) => { const g = w.movel([x, 0, z], (o) => { o.cyl(0, 0, 0, .26, .36, .27, 11, [0x8d8a86, 0x9a8a7a, 0x7d8286][i % 3], { cap: false, j: .06 }); o.cyl(0, .01, 0, .25, .25, .02, 11, 0x4a4442); o.cyl(0, .25, 0, .375, .375, .035, 11, 0x6f6c68, { cap: false }); for (const s of [-1, 1]) o.box(s * .39, .16, 0, .05, .05, .16, 0x5a5654); }, { ry: i, seed: 31 + i }), m = w.movel([0, 0, 0], (o) => { o.blob(0, .22, 0, .3, .1, .3, 0xc9a94c, { det: 1, irr: .14, j: .12, col2: 0x9a7f3e }); for (let k = 0; k < 9; k++) o.box(Math.sin(k * 2.4) * .17, .29, Math.cos(k * 2.4) * .17, .045, .03, .045, k & 1 ? 0xe0c670 : 0xb0803c, { ry: k }); }, { seed: 4 + i }); g.add(m); w.clarear(g, x, .6, z); const o = { id, g, m, x, z, cheio: true, esvazia() { this.cheio = false; m.visible = false; } }; return o; });
  // sucata caída e a escada montada (invisível até ele empilhar)
  w.sucatas = SUCATAS.map((s, i) => { const g = w.movel([s.pos[0], .1, s.pos[1]], PECA[s.tipo], { seed: 60 + i }); g.rotation.set(0, i * 1.3, s.tipo === 4 ? -1.42 : -1.45, 'YXZ'); if (s.tipo === 4) g.position.y = .3; g.visible = false; return { ...s, g }; });
  const E = ESCADA2, G = new THREE.Group(); G.position.set(E.x, 0, E.z); G.rotation.z = -E.inc; w.scene.add(G); const lances = [4, 2, 1, 3, 0].map((t, i) => { const g = w.movel([0, 0, 0], (o) => { for (const s of [-1, 1]) { o.box((i & 1) * .03, -.02, s * (.5 - i * .015), .055, LANCE + .16, .055, [0x6a5240, 0x55504c, 0x7a5a48, 0x5e4c3e, 0x6f665e][i], { rx: s * .012 }); } for (let k = 0; k < 4; k++) o.box(-.05, .12 + k * .36, 0, .07, .05, 1.06 - i * .03, [0x7a6450, 0x8a7258, 0x6f665e][(k + i) % 3], { rx: Math.sin(k * 3 + i) * .05 }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) o.box(0, LANCE - .05 + k * .03, s * (.5 - i * .015), .09, .02, .09, 0xb0a48e, { ry: k }); }, { seed: 80 + i }), d = w.movel([0, 0, 0], PECA[t], { seed: 70 + i }); d.position.set(.09, 0, 0); g.add(d); w.clarear(g, E.x - .6, 1 + i * LANCE, E.z); g.position.set(0, i * LANCE, 0); g.visible = false; G.add(g); return g; });
  w.escada = { g: G, lances, monta: (n) => lances.forEach((l, i) => { l.visible = i < n; }), topo: [E.x + Math.sin(E.inc) * E.alt, Math.cos(E.inc) * E.alt, E.z], em: (h) => [E.x + Math.sin(E.inc) * h - Math.cos(E.inc) * .3, Math.cos(E.inc) * h, E.z] };
}

// ---------- os bichos ----------
const TONS = { porco: [0xffffff, 0xe8cfc4, 0xffe6dc], galinha: [0xffffff, 0xfff2dc, 0xc9a898, 0xb9b2ae], vaca: [0xffffff, 0xe0b48c, 0xffffff, 0xcaa892], ovelha: [0xffffff, 0xf0e6d6, 0xb8a898], ganso: [0xffffff], cavalo: [0xffffff, 0xd8b498, 0x8e7a70, 0xf6e6d0], boi: [0xffffff, 0xd0b0a0, 0xa89890, 0xe8d0bc] };
// raio de quem está deitado, e quantos círculos o corpo ocupa
const CORPO = { porco: [.5, 3], vaca: [.72, 3], boi: [.74, 3], cavalo: [.72, 3], ovelha: [.42, 3], galinha: [.2, 1], ganso: [.3, 1] };
const OBST = { porcos: [[-18, -9.2, 2.5], [-18.6, -17.4, 2], [-10, -15.8, 1.2]], galinhas: [[-17.4, -36.4, 1.7], [-14.5, -36.4, 1.7], [-11.6, -36.4, 1.7]], vacas: [[-50, -37, 3.8], [-33, -9.5, 3], [-40, -24, 1.2], [-34, -33, 1.2], [-44, -14, 1], [-30, -36, 1]], ovelhas: [[18.6, -9, 2.4], [12, -9.2, 1.2]], gansos: [[18.4, -27, 1.8], [8.9, -26.4, 1.1], [14.5, -33.6, 3.9]], cavalos: [[50, -36.6, 3.6], [40, -14, 1.2], [33, -29, 1.2], [46, -27, 1], [50, -12, 1]], 'v-vaca': [[36, -57, 1.9], [31.6, -56, 1.1]], 'v-porco': [[35.6, -65.6, 1.9], [31, -65.4, 1.1]], 'v-galinha': [[34.6, -73.6, .8]], 'v-cavalo': [[35.4, -82.4, 2], [31.5, -82.6, 1.1]] };
// de noite: todos dormindo, os do celeiro também. w.dormindo tem o mesmo formato do interior da construção
export function dormem(w) {
  const r = rng(515); w.dormindo = []; w.reb = {}; const Q = [['porcos', 'porco', 8], ['porcos', 'vaca', 1], ['galinhas', 'galinha', 12], ['galinhas', 'porco', 2], ['vacas', 'vaca', 9], ['vacas', 'boi', 4], ['ovelhas', 'ovelha', 8], ['ovelhas', 'boi', 1], ['gansos', 'ganso', 8], ['gansos', 'porco', 2], ['cavalos', 'cavalo', 6], ['cavalos', 'boi', 5], ['v-vaca', 'vaca', 2], ['v-porco', 'porco', 4], ['v-galinha', 'galinha', 4], ['v-cavalo', 'cavalo', 1], ['v-cavalo', 'porco', 2]], lugar = {};
  for (const [c, e, n] of Q) {
    const { r: [x0, z0, x1, z1], porta } = viveiro(c), rota = SUCATAS.find((s) => s.c === c)?.rota, P = POTES[c], [R0, nc] = CORPO[e], L = lugar[c] ||= [], pos = [], g = nc > 1 ? R0 * 1.9 : R0; // cada um a uma distância justa do caminho: perto o bastante para dar medo, longe o bastante para passar
    for (let k = 0; k < 900 && pos.length < n; k++) { const x = mix(x0 + g + .3, x1 - g - .3, r()), z = mix(z0 + g + .3, z1 - g - .3, r()), a = r() * 6.283, d = rota ? seg(x, z, rota) : 9; if (d < g + .62 || (k < 500 && rota && d > 6.5 && r() < .75) || Math.hypot(x - porta[0], z - porta[1]) < g + 2.2 || Math.hypot(x - P[0], z - P[1]) < g + .7 || OBST[c].some(([a1, b1, q]) => Math.hypot(x - a1, z - b1) < q + g * .7) || L.some(([a1, b1, q]) => Math.hypot(x - a1, z - b1) < q + g * .92 + .1)) continue; L.push([x, z, g]); pos.push([x, z, a]); }
    const R = w.reb[c + '-' + e] = new Rebanho(w, e, pos.length || 1, { tons: TONS[e], seed: c.length + e.length * 3, mudo: true, escala: e === 'galinha' ? [1.1, 1.3] : [.92, 1.1], sombra: nc > 1 }); R.viveiro = c;
    R.bichos.forEach((o, i) => { o.auto = false; if (!pos[i]) { o.on = false; return; } const [x, z, ry] = pos[i], ave = e === 'galinha' || e === 'ganso', est = ave ? 'dorme' : r() < .35 ? 'lado' : 'dorme'; R.por(o, x, z, ry); R.muda(o, est); o.k.d = est === 'dorme' ? 1 : 0; o.k.l = est === 'lado' ? 1 : 0; o.jeito = est; o.viveiro = c; o.reb = R; const s = o.s, dx = Math.sin(ry), dz = Math.cos(ry); o.corpo = nc === 1 ? [[x, z, R0 * s]] : [[x, z, R0 * s], [x + dx * R0 * s, z + dz * R0 * s, R0 * .75 * s], [x - dx * R0 * s, z - dz * R0 * s, R0 * .75 * s]]; for (const [X, Z, q] of o.corpo) w.circulos.push({ x: X, z: Z, r: q * .86, y0: 0, y1: .9 }); w.dormindo.push(o); });
  }
}
// de manhã: menos bichos nos viveiros, todos acordados. A boiada da construção grande espera escondida
export function pastam(w) {
  const Z = (id) => { const r = viveiro(id).r; return { x0: r[0] + .7, z0: r[1] + .7, x1: r[2] - .7, z1: r[3] - .7, obst: OBST[id] }; }; w.reb = {};
  for (const [c, e, n] of [['porcos', 'porco', 4], ['galinhas', 'galinha', 9], ['vacas', 'vaca', 5], ['ovelhas', 'ovelha', 5], ['gansos', 'ganso', 5], ['cavalos', 'cavalo', 4], ['v-vaca', 'vaca', 1], ['v-porco', 'porco', 2], ['v-galinha', 'galinha', 2], ['v-cavalo', 'cavalo', 1]]) { const R = w.reb[c] = new Rebanho(w, e, n, { zona: Z(c), tons: TONS[e], seed: c.length * 3 + n, escala: e === 'galinha' ? [1.1, 1.35] : [.92, 1.12] }); R.viveiro = c; }
  for (const [n, e, k] of [['bois', 'boi', 8], ['vacas2', 'vaca', 4], ['porcos2', 'porco', 5]]) { const R = w.reb[n] = new Rebanho(w, e, k, { tons: TONS[e], seed: k * 7, mudo: true, escala: [.96, 1.14] }); R.bichos.forEach((o) => { o.on = false; o.auto = false; }); }
}
