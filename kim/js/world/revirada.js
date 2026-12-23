// CASA REVIRADA — o mesmo lugar, com os mesmos móveis, depois da noite de sexta. Chamada por casa.js antes de fechar as malhas.
import { THREE, rng } from '../core/kit.js';
import * as F from './moveis.js';
import { M } from './moveis.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = 3;

export function revirar(w) {
  const b = w.b, r = rng(77), m4 = (x, y, z, [rx, ry, rz]) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z), tomba = (x, y, z, rot, fn) => b.mat(m4(x, y, z, rot), fn);
  // manchas de terra e sujeira, cacos, livros, papéis e roupas pelo chão
  const suja = (x, z, R, c = 0x4a3b2e, y = 0, a = 1) => { const n = 9, P = []; for (let i = 0; i < n; i++) { const t = i / n * 6.283, k = R * (.55 + r() * .5); P.push(V(x + Math.sin(t) * k * a, y + .021 + r() * .002, z + Math.cos(t) * k)); } for (let i = 0; i < n; i++) b.tri(V(x, y + .024, z), P[i], P[(i + 1) % n], c, .08); };
  const farelo = (x, z, n, R, c, y = 0) => { for (let i = 0; i < n; i++) { const t = r() * 6.28, k = R * Math.sqrt(r()), s = .012 + r() * .022; b.box(x + Math.sin(t) * k, y + .01, z + Math.cos(t) * k, s, s * .6, s, c, { ry: r() * 3, occ: false, j: .12 }); } };
  const cacos = (x, z, n, R, c = 0xd8d4c8, y = 0) => { for (let i = 0; i < n; i++) { const t = r() * 6.28, k = R * Math.sqrt(r()), s = .02 + r() * .06; b.box(x + Math.sin(t) * k, y + .012, z + Math.cos(t) * k, s, .006 + r() * .012, s * (.5 + r() * .6), c, { ry: r() * 3, rz: (r() - .5) * .7, top: [.2 + r() * .6, .6], occ: false }); } };
  const CL = [0x6b3a34, 0x3b4a57, 0x6e6a4e, 0x39363e, 0x8d7f69, 0x51604f, 0x7c5a3a], livros = (x, z, n, R, y = 0) => { for (let i = 0; i < n; i++) { const t = r() * 6.28, k = R * Math.sqrt(r()), X = x + Math.sin(t) * k, Z = z + Math.cos(t) * k, c = CL[r() * 7 | 0], a = r() * 3; if (r() < .3) b.at(X, y + .012, Z, a, () => { for (const s of [-1, 1]) b.box(s * .07, .008, 0, .14, .014, .19, 0xe2ddd0, { rz: s * .17, occ: false }); b.box(0, 0, 0, .29, .008, .2, c, { occ: false }); }); else b.box(X, y + .012 + (i % 3 === 2 ? .035 : 0), Z, .15, .032, .21, c, { ry: a, occ: false }); } };
  const papel = (x, z, n, R, y = 0) => { for (let i = 0; i < n; i++) b.box(x + (r() - .5) * 2 * R, y + .02 + i * .0006, z + (r() - .5) * 2 * R, .15, .003, .21, 0xe2ddd0, { ry: r() * 3, occ: false }); };
  const pano = (x, z, ry, W, D, c, y = 0) => b.at(x, y + .012, z, ry, () => { b.box(0, .004, 0, W, .04, D, c, { top: [.84, .78], j: .09 }); b.box(W * .16, .034, -D * .12, W * .52, .05, D * .5, c, { ry: .6, top: [.66, .6], j: .09 }); b.box(-W * .4, .004, D * .22, W * .46, .034, D * .3, c, { ry: -.8, top: [.8, .7], j: .09 }); });
  const quadroChao = (x, z, ry, W, h, C, y = 0) => { b.at(x, y + .012, z, ry, () => { b.box(0, 0, 0, W, .02, h, M.madeiraE, { occ: false }); b.box(0, .021, 0, W - .06, .003, h - .06, 0xd8d2c4, { occ: false }); b.box(0, .025, 0, W - .12, .002, h - .12, C[0], { occ: false }); b.box(0, .027, h * .14, W - .12, .001, h * .3, C[1], { occ: false }); for (let i = 0; i < 4; i++) { const a = i * 1.7 + .4; b.box(Math.sin(a) * W * .12, .029, Math.cos(a) * h * .12, .004, .001, h * .42, 0xf2f0ea, { ry: a, occ: false }); } }); cacos(x, z, 9, W * .75, 0xb9c6c8, y); };
  const torto = (x, y, z, ry, rz, W, h, C, seed) => tomba(x, y, z, [0, ry, rz], () => F.quadro(b, 0, 0, 0, W, h, C, { seed }));

  // ---------- SALA ----------
  b.at(2.42, .001, 5.5, .22, () => F.tapete(b, 2.6, 2)); b.at(2.5, 0, 7.42, Math.PI + .14, () => F.sofa(b, 2.1)); b.box(1.15, .012, 6.35, .62, .13, .6, 0x6a6660, { ry: .7, top: [.95, .94] }); b.box(3.75, .012, 6.6, .42, .13, .36, 0x8a5b43, { ry: 1.1, top: [.9, .8] });
  // mesa de centro virada, com um pé solto
  tomba(2.95, .275, 5.3, [0, .5, Math.PI / 2 + .06], () => F.mesa(b, 1, .55, .4, M.madeiraE, { solid: false })); w.bloqueio(2.55, 0, 4.95, 3.1, .85, 5.72); b.box(3.55, .015, 5.0, .06, .05, .36, M.madeiraE, { ry: 1.1 }); b.box(1.85, .02, 5.3, .24, .02, .17, 0x7d5148, { ry: 1.3 }); cacos(2.1, 5.75, 8, .22, 0xb9b0a0); suja(2.15, 5.8, .3, 0x3a2a22); b.box(1.5, .02, 5.1, .05, .02, .15, M.preto, { ry: -.9 });
  // televisão caída de frente no tapete; o rack ficou
  b.at(2.3, 0, 3.25, 0, () => { b.box(0, 0, 0, 1.5, .46, .4, M.madeiraE, { solid: true, sub: .4 }); for (const x of [-.5, .5]) b.box(x, .06, .2, .44, .34, .02, 0x5a4433, { occ: false }); b.box(.02, .06, .2, .44, .34, .012, 0x231a15, { occ: false }); b.box(-.05, .02, .42, .44, .02, .34, 0x5a4433, { ry: .3, occ: false }); b.box(-.55, .46, .06, .22, .05, .16, 0x2a282d, { ry: .8 }); });
  tomba(2.45, .3, 3.86, [-1.1, .16, 0], () => { b.box(0, -.32, 0, 1.1, .64, .05, M.preto); b.box(0, -.295, .026, 1.05, .59, .006, 0x0e0f13, { occ: false }); for (const [x, y, a] of [[.2, 0, .3], [.2, 0, 1.4], [.2, 0, 2.4], [.2, 0, -.6]]) b.box(x + Math.cos(a) * .13, y + Math.sin(a) * .1 - .002, .033, .26, .004, .002, 0x8d959c, { rz: a, occ: false }); }); w.bloqueio(1.88, 0, 3.4, 3.02, .6, 4.1);
  torto(2.35, 1.42, 3.04, 0, -.34, .8, .5, [0x8b99a4, 0x6e5a4a, 0xd8b98a], 31); b.at(.2, 0, 2.7, Math.PI / 2, () => F.estante(b, 1.3, 1.95, .32, M.madeiraE, { seed: 4, cheia: .3 })); livros(.85, 2.7, 13, .5); livros(1.5, 3.9, 4, .4); papel(1.2, 4.6, 5, .5);
  // vaso tombado e a terra espalhada; a luminária de pé no chão; um retrato que caiu da parede
  tomba(.72, .16, 7.75, [.25, .6, 1.5], () => F.planta(b, w.fol, 0, 0, 0, 1.4)); suja(1.1, 7.7, .42, 0x3d2f24); suja(1.35, 7.25, .22, 0x4a3b2e); farelo(1.15, 7.6, 22, .5, 0x3d2f24); tomba(.35, .1, 3.9, [0, .22, -Math.PI / 2 + .03], () => F.luzPiso(b, w.luz, 0)); w.bloqueio(.2, 0, 3.55, 1.7, .3, 4.0);
  quadroChao(.62, 6.55, 1.2, .6, .45, [0x8a9a94, 0xd8b98a]); b.box(.012, 1.55, 6.9, .003, .42, .56, 0xe5e1d8, { occ: false });
  // retratos da escada: um caiu, os outros ficaram tortos
  for (const [x, y, k, a] of [[2.4, 2.1, 1, .16], [4.2, 3.4, 3, -.22], [5.1, 4.1, 4, .1]]) torto(x, y, .02, 0, a, .34, .42, [[0x9aa39b, 0x7a6a58, 0xc79d82], 0, [0x8b99a4, 0x6e5a4a, 0xcca791], [0xa99a88, 0x3f4a55, 0xc6a08a]][k - 1], k); b.box(3.3, 2.77, .004, .32, .4, .003, 0xe5e1d8, { occ: false }); quadroChao(3.36, .3, .3, .26, .34, [0xb1a78f, 0x96694f], 1.4);
  // entrada: sapatos e casacos no chão
  for (const [x, z, a, c] of [[5.95, 6.55, .4, 0x1d1a1e], [5.7, 6.85, 2.1, 0x1d1a1e], [6.1, 7.0, 1.2, 0xb8b1a8], [5.62, 7.75, -.6, 0x6e3834], [6.05, 6.25, 2.8, 0x6e3834]]) b.box(x, .012, z, .085, .08, .25, c, { ry: a, top: [.8, .7] }); pano(5.85, 6.2, .8, .6, .5, 0x2e3440); suja(4.8, 7.4, .34, 0x57473a); suja(5.3, 6.5, .22, 0x57473a); suja(4.6, 5.6, .18, 0x57473a);

  // ---------- COZINHA ----------
  const cad = (x, z, rot, y = .21) => tomba(x, y, z, rot, () => F.cadeira(b, M.madeiraC)); b.at(8.72, 0, 6.3, .3, () => F.mesa(b, 1.5, .95, .76, M.madeiraC, { tampo: 0xa88a68, solid: false })); w.bloqueio(8.0, 0, 5.75, 9.45, .8, 6.85); cad(9.75, 5.1, [0, .8, Math.PI / 2]); w.bloqueio(9.4, 0, 4.8, 10.3, .45, 5.4); cad(9.95, 6.9, [0, 2.6, 0], 0); w.bloqueio(9.72, 0, 6.68, 10.18, .9, 7.12); cad(8.2, 7.75, [0, 2.2, -Math.PI / 2]); w.bloqueio(7.75, 0, 7.5, 8.65, .45, 8.1);
  // a cadeira quebrada
  tomba(7.5, .24, 5.0, [.35, -.6, Math.PI / 2 + .2], () => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1]]) b.box(x * .18, 0, z * .18, .04, .45, .04, M.madeiraC, { occ: false }); b.box(0, .43, 0, .42, .045, .42, M.madeiraC); for (const x of [-.18, .18]) b.box(x, .45, -.19, .04, .45, .035, M.madeiraC, { occ: false }); b.box(0, .75, -.19, .38, .14, .025, M.madeiraC, { occ: false }); }); b.box(7.35, .012, 5.7, .04, .04, .42, M.madeiraC, { ry: .5 }); w.bloqueio(7.15, 0, 4.72, 8.0, .45, 5.3);
  cacos(8.6, 1.3, 26, .55); cacos(8.45, 6.2, 5, .3, 0xd6d0c4, .76); b.cyl(8.95, .895, .5, .1, .12, .015, 10, 0xd6d0c4); suja(9.1, 1.25, .3, 0x6b4a34); suja(8.2, 1.9, .24, 0x57473a); suja(8.4, 3.3, .3, 0x57473a);
  // portas de armário abertas e uma gaveta no chão, com os talheres
  for (const [x, z, a] of [[6.99, .38, -1.1], [7.93, .38, .9], [10.0, .38, -.8]]) b.at(x, 1.52, z, a, () => b.box(a < 0 ? .22 : -.22, 0, 0, .44, .62, .018, 0xd3ccbe, { occ: false })); b.at(8.15, .012, 2.55, .6, () => { b.box(0, 0, 0, .46, .02, .4, 0x9c8a70, { occ: false }); for (const s of [-1, 1]) { b.box(s * .23, 0, 0, .015, .12, .4, 0xb0a48e, { occ: false }); b.box(0, 0, s * .2, .46, .12, .015, s > 0 ? 0xcac3b5 : 0xb0a48e, { occ: false }); } }); for (let i = 0; i < 9; i++) b.box(8.5 + (r() - .5) * .9, .016, 2.75 + (r() - .5) * .9, .16, .008, .012, 0xaab0b6, { ry: r() * 3, occ: false });
  // lixeira virada
  tomba(6.95, .14, 7.6, [0, .4, Math.PI / 2], () => b.cyl(0, 0, 0, .13, .16, .42, 8, 0x6b6a66)); farelo(7.35, 7.2, 16, .4, 0x8a7a60); for (const [x, z, c] of [[7.4, 7.35, 0xcfc8ba], [7.65, 7.05, 0xb9b0a0], [7.2, 6.95, 0xd8d2c4], [7.55, 7.55, 0xa04a3a]]) b.blob(x, .05, z, .05, .045, .05, c, { det: 1, irr: .3 }); suja(7.45, 7.2, .32, 0x5a4a38); torto(6.6, 1.36, 6.9, Math.PI / 2, .3, .5, .4, [0xa9a088, 0x7d5148, 0xb39a52], 8);

  // ---------- CORREDOR ----------
  b.box(4.0, Q + .001, 1.88, 5.2, .012, .75, 0x64483f, { occ: false, sub: .5, ry: .05 }); tomba(10.15, Q + .17, 1.95, [Math.PI / 2 - .05, .35, 0], () => F.mesa(b, .8, .32, .75, M.madeiraE, { solid: false })); w.bloqueio(9.7, Q, 1.5, 10.75, Q + .5, 2.5); tomba(9.4, Q + .08, 2.05, [.1, .4, -1.45], () => F.planta(b, w.fol, 0, 0, 0, .7, 0xb0a48e)); suja(9.25, 1.85, .24, 0x3d2f24, Q); farelo(9.2, 1.85, 14, .3, 0x3d2f24, Q);
  torto(7.0, Q + 1.22, .02, 0, .2, .55, .4, [0x9aa39b, 0x6e5a4a, 0xcca791], 12); quadroChao(6.7, .55, .5, .36, .48, [0xb1a78f, 0x96694f], Q); b.box(7.8, Q + 1.23, .004, .34, .45, .003, 0xe5e1d8, { occ: false }); torto(1.0, Q + 1.2, 2.48, Math.PI, -.24, .4, .5, [0x8b99a4, 0x7a6a58, 0xc6a08a], 14);

  // ---------- QUARTO DO KIM ----------
  tomba(3.35, Q + .25, 5.05, [0, .7, Math.PI / 2 + .12], () => { for (let i = 0; i < 5; i++) b.at(0, 0, 0, i * 1.2566, () => b.box(0, .04, .13, .04, .03, .26, M.preto, { occ: false })); b.cyl(0, .06, 0, .025, .025, .36, 6, M.metalE); b.box(0, .42, 0, .46, .08, .44, 0x26232a, { top: [.94, .94] }); b.box(0, .54, -.23, .42, .5, .06, 0x26232a, { top: [.86, .9] }); }); w.bloqueio(2.85, Q, 4.75, 3.65, Q + .5, 5.35);
  livros(.85, 4.55, 9, .4, Q); papel(3.6, 5.9, 6, .45, Q); papel(1.9, 4.3, 4, .5, Q); pano(1.75, 6.6, .6, .7, .5, 0x35323d, Q); pano(2.6, 7.6, 1.9, .5, .4, 0x3a3f52, Q); pano(3.7, 6.7, .3, .5, .42, 0x2a272c, Q); cacos(3.7, 3.9, 6, .25, 0x6e3834, Q); b.box(1.42, Q + .3, 7.86, .38, .14, .3, 0x4d382a, { rx: .14, occ: false }); suja(2.6, 4.0, .22, 0x57473a, Q);
  // a gaveta de baixo do guarda-roupa aberta: é nela que estão as roupas dobradas (peça solta em casa.js)
  b.at(.72, Q + .1, 3.42, 0, () => { b.box(0, 0, 0, .5, .015, .38, 0x4a392c, { occ: false }); for (const s of [-1, 1]) b.box(s * .25, 0, 0, .015, .15, .38, 0x5a4433, { occ: false }); b.box(0, 0, .19, .5, .19, .018, 0x5a4433, { occ: false }); b.box(0, .09, .205, .12, .018, .018, M.metal, { occ: false }); }); w.bloqueio(.46, Q, 3.2, .98, Q + .28, 3.62);
  pano(5.7, 3.3, .8, .5, .4, 0x7d6a5f, Q); // toalha no banheiro

  // ---------- QUARTO DOS PAIS ---------- a cama foi empurrada para o lado: a janela ficou livre
  b.at(9.93, Q, 5.55, Math.PI + .1, () => F.cama(b, { w: 1.65, d: 2.05, colcha: 0x8a8378, lencol: 0xd2ccc0, madeira: M.madeira, travs: 1, feita: false })); b.at(9.0, Q, 3.9, .5, () => F.tapete(b, 1.7, 1, [0x8f8578, 0xa89d8c])); suja(8.3, 6.2, .2, 0x57473a, Q);
}
