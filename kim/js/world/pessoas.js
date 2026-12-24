// PESSOAS — Kim, mãe, pai e irmão modelados a partir das folhas de referência (vistas de frente e de perfil),
// e um gerador de figurantes com o mesmo estilo.
import { THREE, cor, mix, textura } from '../core/kit.js';
import { Malha, Personagem } from './corpo.js';

const TOP = [[.5, .98], [.9, .6], [1, .02], [.9, -.6], [.5, -.96]]; // meio contorno do tronco
const rad = (g) => g * Math.PI / 180;

// medidas padrão (pixels da folha do Kim, 960 de altura)
const BASE = {
  s: .00173, sh: 94, shY: 752, pesc: 770, hemY: 493, hemW: 99, cinY: 615, cinW: 88, peitoW: 92, prof: 47, hemP: 55, hipX: 44, perna: { coxa: [41, 47], joelho: [43, 45], canela: [48, 47], barra: [53, 51], fim: 60, fimW: [48, 49] },
  manga: { ombro: [31, 40], cot: [30, 35], pulso: [36, 37], punho: true }, ombX: 86, cotP: [120, 612], pulP: [139, 497], tor: 0, aberto: 0, pele: 0xc6a08a, peleSombra: 0xaf8973, calca: 0x2b282d, blusa: 0x1f1c22, camisa: 0x37343a, cabelo: 0x2f2222, tenis: 0x1d1a1e, sola: 0x84777b, tira: 0x7a6d72, olho: 0x231b1e, cilio: 0x161013, sobr: null, faceW: 44, queixo: 16,
};
const juntas = (o) => ({ hips: [0, 500, 0], spine: [0, 565, 0], chest: [0, 655, 0], neck: [0, 782, 0], head: [0, 812, 6], uL: [o.ombX, 736, -2], fL: [o.cotP[0], o.cotP[1], -2], hL: [o.pulP[0], o.pulP[1], 2], uR: [-o.ombX, 736, -2], fR: [-o.cotP[0], o.cotP[1], -2], hR: [-o.pulP[0], o.pulP[1], 2], tL: [o.hipX, 478, 0], sL: [o.hipX + 5, 266, 0], pL: [o.hipX + 9, 50, -4], tR: [-o.hipX, 478, 0], sR: [-o.hipX - 5, 266, 0], pR: [-o.hipX - 9, 50, -4] });

// anel do tronco: fechado ou com abertura na frente (ox)
function anel(m, y, w, d, ox, peso, z0 = 0, irr = .012) {
  const e = () => 1 + (m.r() - .5) * 2 * irr, P = [], lado = (s) => TOP.map(([a, b]) => { let x = a * w * e(); if (ox && b > .9) x = Math.max(x, ox + 14); return [s * x, y, z0 + b * d * e(), peso]; });
  const R = lado(1), L = lado(-1).reverse();
  if (ox) { P.push([ox - 3, y, z0 + d * .8, peso], [ox, y, z0 + d * 1.03, peso], ...R, [0, y, z0 - d, peso], ...L, [-ox, y, z0 + d * 1.03, peso], [-ox + 3, y, z0 + d * .8, peso]); } else P.push([0, y, z0 + d * 1.03, peso], ...R, [0, y, z0 - d, peso], ...L);
  return P;
}
const W = { hip: [['hips', 1]], cin: [['hips', .45], ['spine', .55]], bar: [['spine', .5], ['chest', .5]], pei: [['chest', 1]] };
function tronco(m, o) {
  const A = [anel(m, o.hemY, o.hemW, o.hemP, o.aberto, W.hip), anel(m, (o.hemY + o.cinY) / 2, mix(o.hemW, o.cinW, .55), mix(o.hemP, o.prof, .5), o.aberto, W.cin), anel(m, o.cinY, o.cinW, o.prof, o.aberto, W.bar), anel(m, 690, o.peitoW, o.prof + (o.busto || 1), o.aberto, W.pei, o.busto ? 4 : 0), anel(m, o.shY - 18, o.sh * .99, o.prof * .93, o.aberto, W.pei, -2), anel(m, o.shY, o.sh * .93, o.prof * .74, o.aberto && o.aberto, W.pei, -4), anel(m, 778, 40, 30, o.aberto && Math.min(o.aberto, 25), W.pei, -5)];
  m.loft(A, o.blusa, { fechado: !o.aberto }); if (!o.aberto) m.tampa(A[0], o.forro ?? 0x121013, true); else { const f = A[0].slice(1, -1); m.tampa(f, 0x121013, true); }
  if (o.aberto) { const x = o.aberto + 9, L = (y, z, w) => [[-x, y, z - 3, w], [-x * .45, y, z + 2, w], [x * .45, y, z + 2, w], [x, y, z - 3, w]], d = o.prof * .86; const b = o.camHem ?? o.hemY + 6; const R = [L(b, o.hemP * .84, W.hip), L(o.cinY, d, W.bar), L(690, d + (o.busto || 0) + 2, W.pei), L(744, d * .9, W.pei), L(767, d * .72, W.pei)]; m.loft(R, o.camisa, { fechado: false, j: .04 }); }
}
function braco(m, o, l) {
  const s = l === 'L' ? 1 : -1, u = 'u' + l, f = 'f' + l, h = 'h' + l, M = o.manga, X = (x) => x * s, [cx, cy] = o.cotP, [px, py] = o.pulP, sx = o.ombX;
  const pele = [{ p: [X(mix(sx + 6, cx, .45)), mix(720, cy, .45), -2], a: 22, b: 25, w: u }, { p: [X(cx), cy, -2], a: 21, b: 24, w: [[u, .5], [f, .5]] }, { p: [X(mix(cx, px, .45)), mix(cy, py, .4), 0], a: 22, b: 26, w: f }, { p: [X(px), py, 2], a: 14, b: 19, w: [[f, .5], [h, .5]] }];
  const omb = [{ p: [X(sx - 24), 728, -3], a: M.ombro[0] * .72, b: M.ombro[1] * .74, w: 'chest' }, { p: [X(sx + 1), 724, -3], a: M.ombro[0] * .96, b: M.ombro[1] * .95, w: [['chest', .45], [u, .55]] }, { p: [X(mix(sx + 6, cx, .3)), mix(735, cy, .28), -2], a: M.ombro[0], b: M.ombro[1], w: u }];
  const an = (P, c, op) => m.tubo(s > 0 ? P : P, c, op);
  if (o.curta) { // manga curta larga + braço (pele ou listrado)
    const y = o.curta; an([...omb, { p: [X(mix(sx + 8, cx, .82)), mix(730, cy, .8), -2], a: o.curtaR?.[0] ?? 38, b: o.curtaR?.[1] ?? 44, w: [[u, .8], [f, .2]] }], o.blusa, { tampas: [0, 1] });
    if (o.listras) { const P = [], n = 11; for (let i = 0; i <= n; i++) { const t = i / n, x = t < .35 ? mix(sx + 14, cx, t / .35) : mix(cx, px, (t - .35) / .65), yy = t < .35 ? mix(690, cy, t / .35) : mix(cy, py + 12, (t - .35) / .65); P.push({ p: [X(x), yy, -1], a: 27 + (i > 8 ? 5 : 0) - (i === n ? 8 : 0), b: 31 + (i > 8 ? 4 : 0) - (i === n ? 6 : 0), w: t < .28 ? u : t < .42 ? [[u, .5], [f, .5]] : f }); } an(P, (i) => (i % 2 ? o.listras[0] : o.listras[1]), { j: .04 }); an([{ p: [X(px - 1), py + 14, 1], a: 21, b: 25, w: f }, { p: [X(px + 1), py - 5, 2], a: 19, b: 22, w: f }], o.listras[0]); }
    else an(pele, o.pele, { j: .05, irr: .02 });
  } else {
    an([...omb, { p: [X(mix(sx + 6, cx, .7)), mix(735, cy, .7), -2], a: M.cot[0] * 1.02, b: M.cot[1] * 1.03, w: u }, { p: [X(cx), cy, -2], a: M.cot[0], b: M.cot[1], w: [[u, .5], [f, .5]] }, { p: [X(mix(cx, px, .5)), mix(cy, py, .45), 0], a: mix(M.cot[0], M.pulso[0], .6), b: mix(M.cot[1], M.pulso[1], .6), w: f }, { p: [X(px - 2), py + 22, 1], a: M.pulso[0], b: M.pulso[1], w: f }, { p: [X(px - 1), py + 10, 1], a: M.pulso[0] * .82, b: M.pulso[1] * .86, w: f }], o.blusa, { tampas: [0, 1] });
    if (M.punho) an([{ p: [X(px - 1), py + 14, 1], a: 25, b: 28, w: f }, { p: [X(px), py - 6, 2], a: 22, b: 25, w: f }], o.punho ?? o.blusa);
  }
  mao(m, o, s, px, py, h);
}
function mao(m, o, s, px, py, h) {
  const X = (x) => x * s, P = (x, y, z) => [X(px + x), py + y, z, h], c = o.pele, G = (a) => s > 0 ? a : a.map((r) => [...r].reverse());
  const R = (y, x0, x1, z0, z1) => [P(x1, y, z0 + 4), P(x1 + 1, y, z1 - 4), P(x0 + 2, y, z1), P(x0 - 1, y, z0)];
  const A = G([R(-26 - 58, -14, 0, -9, 17), R(-26 - 34, -8, 9, -17, 22), R(-26 - 10, -11, 12, -20, 23), R(-6, -13, 12, -17, 20), R(6, -12, 12, -14, 17)]); m.loft(A, c, { j: .06 }); m.tampa(A[0], c, true); // palma + dedos dobrados
  const B = G([[P(-24, -58, 18), P(-19, -58, 27), P(-15, -56, 20)], [P(-23, -36, 14), P(-15, -34, 29), P(-7, -34, 18)], [P(-13, -10, 10), P(-9, -6, 23), P(-4, -8, 14)]]); m.loft(B, c, { j: .06 }); m.tampa(B[0], c, true); // polegar
}
function perna(m, o, l) {
  const s = l === 'L' ? 1 : -1, t = 't' + l, c = 's' + l, X = (x) => x * s, p = o.perna, hx = o.hipX;
  m.tubo([{ p: [X(hx - 1), 494, 0], a: p.coxa[0] * .96, b: p.coxa[1] * .98, w: [['hips', .8], [t, .2]] }, { p: [X(hx), 452, 0], a: p.coxa[0], b: p.coxa[1], w: [['hips', .3], [t, .7]] }, { p: [X(hx + 1), 370, 0], a: mix(p.coxa[0], p.joelho[0], .5), b: mix(p.coxa[1], p.joelho[1], .5), w: t }, { p: [X(hx + 4), 290, 1], a: p.joelho[0], b: p.joelho[1], w: [[t, .75], [c, .25]] }, { p: [X(hx + 5), 240, 1], a: p.joelho[0], b: p.joelho[1], w: [[t, .25], [c, .75]] }, { p: [X(hx + 7), 160, -1], a: p.canela[0], b: p.canela[1], w: c }, { p: [X(hx + 9), 102, -4], a: p.barra[0], b: p.barra[1], w: c }, { p: [X(hx + 9), p.fim + 14, -5], a: mix(p.barra[0], p.fimW[0], .8), b: mix(p.barra[1], p.fimW[1], .8), w: c }, { p: [X(hx + 9), p.fim - 2, -6], a: p.fimW[0], b: p.fimW[1], w: c }], o.calca, { n: 8, irr: o.vinco ?? .055, j: .1 });
  if (o.bolsos) { m.w = t; m.caixa([X(hx + 40), 352, 2], [16, 104, 66], o.bolsoCor ?? o.calca, { r: [0, 0, X(.03)], j: .06 }); m.caixa([X(hx + 43), 392, 2], [18, 34, 72], o.bolsoCor ?? o.calca, { r: [0, 0, X(.03)], j: .06 }); }
  // sapato
  const f = 'p' + l, a = X(rad(o.salto ? 6 : 17)), ca = Math.cos(a), sa = Math.sin(a), cx = X(hx + 11), P = (x, y, z) => [cx + x * ca + z * sa, y, -6 + z * ca - x * sa, f], O = (r) => s > 0 ? r : r;
  if (o.salto) {
    m.tubo([{ p: [X(hx + 9), 74, -10], a: 21, b: 25, w: f }, { p: [X(hx + 10), 40, -6], a: 20, b: 25, w: f }], o.pele, { n: 6 }); m.quad(P(-19, 46, 20), P(19, 46, 20), P(15, 22, 62), P(-15, 22, 62), o.pele);
    const L1 = [[-24, 0, -8 + 20], [24, 0, 12], [27, 0, 62], [17, 0, 100], [-17, 0, 100], [-27, 0, 62]], S = (y0, y1, k) => L1.map(([x, , z]) => P(x * k, z < 20 ? y1 : y0, z)); const R = [S(0, 0, 1), S(16, 30, 1), S(30, 44, .9)]; m.loft(R, o.tenis); m.tampa(R[0], o.tenis, true); m.tampa(R[2], o.tenis);
    m.quad(P(-24, 30, 14), P(-24, 16, 60), P(-23, 46, 50), P(-22, 62, 2), o.tenis); m.quad(P(24, 16, 60), P(24, 30, 14), P(22, 62, 2), P(23, 46, 50), o.tenis); m.loft([[P(-22, 30, 16), P(22, 30, 16), P(20, 42, -38), P(-20, 42, -38)], [P(-22, 60, 10), P(22, 60, 10), P(20, 74, -36), P(-20, 74, -36)]], o.tenis); m.loft([[P(-13, 0, -14), P(13, 0, -14), P(13, 0, -36), P(-13, 0, -36)], [P(-18, 48, -4), P(18, 48, -4), P(18, 56, -40), P(-18, 56, -40)]], o.tenis); return;
  }
  const C = [[-24, -54], [24, -54], [33, -20], [38, 34], [30, 78], [10, 94], [-14, 92], [-30, 70], [-34, 20], [-30, -24]].map(([x, z]) => [x * (o.pe ?? 1), z * (o.pe ?? 1)]), R = (y, k, kz, dz) => C.map(([x, z]) => P(x * k, y, z * kz + dz)), S = [R(0, .97, .97, 0), R(26, 1, 1, 0)].map(O), U = [R(26, .95, .95, 0), C.map(([x, z]) => P(x * .84, z > 80 ? 40 : z > 60 ? 45 : 54, z > 0 ? z * .84 : z * .8 + 3)), C.map(([x, z]) => P(x * .66, z > 60 ? 72 : 78, z > 0 ? Math.min(z * .5, 34) : z * .62 + 4))];
  const inv = (a) => a.map((r) => [...r].reverse()); m.loft(inv(S), o.sola, { j: .05 }); m.tampa(S[0], o.sola); m.tampa(inv(S)[1], o.sola); m.loft(inv(U), o.tenis); m.tampa(inv(U)[2], o.tenis);
  for (const [z, y, w] of [[66, 56, 40], [52, 65, 42], [39, 74, 40]]) { const q = [P(-w / 2, y - 3, z + 5), P(w / 2, y - 3, z + 5), P(w / 2, y + 3.5, z - 4.5), P(-w / 2, y + 3.5, z - 4.5)]; m.quad(...q, o.tira, .05); }
}
// ---------- cabeça ----------
const Z = 62; // frente do rosto
function cabeca(m, o) {
  m.w = 'head'; const w = o.faceW, q = o.queixo, R = (y, ff, zf, W2, zs, zb, zc = 14) => [[0, y, zf + 1], [ff, y, zf], [W2 * .97, y, zf - zc], [W2, y, zs], [W2 * .78, y, mix(zs, zb, .7)], [0, y, zb], [-W2 * .78, y, mix(zs, zb, .7)], [-W2, y, zs], [-W2 * .97, y, zf - zc], [-ff, y, zf]].map((p) => [...p, 'head']);
  const A = [R(804, q * .7, Z - 6, q, Z - 22, 18, 8), R(817, q + 9, Z - 2, w * .72, 12, -8, 14), R(836, 29, Z - 1, w * .93, 2, -30, 16), R(858, 37, Z, w, 0, -46), R(882, 38, Z, w * 1.02, 0, -52), R(902, 34, Z - 4, w * .97, 0, -50), R(922, 18, Z - 28, w * .6, 0, -26)]; m.loft(A, (i, k) => o.barba && i < 2 ? o.barba : o.barba && i === 2 && (k === 1 || k === 2 || k === 7 || k === 8) ? o.barba : o.pele, { j: .035 }); m.tampa(A[0], o.barba || o.pele, true); m.tampa(A[6], o.pele);
  m.w = [['neck', .7], ['chest', .3]]; m.tubo([{ p: [0, 755, -4], a: o.pescW ?? 25, b: 24, w: 'chest' }, { p: [0, 782, 0], a: (o.pescW ?? 25) * .96, b: 23, w: 'neck' }, { p: [0, 826, 8], a: (o.pescW ?? 25) * .92, b: 23, w: 'head' }], o.peleSombra ?? o.pele, { n: 8, j: .03 }); m.w = 'head';
  const nz = o.nariz ?? 1; const N = [[0, 868, Z], [-5 * nz, 846, Z], [5 * nz, 846, Z], [0, 848, Z + 9 * nz]]; m.tri(N[0], N[1], N[3], o.pele, .02); m.tri(N[2], N[0], N[3], o.pele, .02); m.tri(N[1], N[2], N[3], o.peleSombra ?? o.pele, .02);
  for (const s of [1, -1]) { const e = [[s * (w - 1), 870, 12], [s * (w + 13), 869, -4], [s * (w + 11), 848, -6], [s * (w + 1), 835, 7], [s * (w - 1), 852, -14]]; const T = s > 0 ? (a, b, c) => m.tri(a, b, c, o.pele, .05) : (a, b, c) => m.tri(c, b, a, o.pele, .05); T(e[0], e[3], e[1]); T(e[3], e[2], e[1]); T(e[1], e[2], e[4]); }
  if (o.bigode) { const b = o.bigode; m.loft([[[-26, 823, Z + 1], [-14, 826, Z + 8], [0, 829, Z + 10], [14, 826, Z + 8], [26, 823, Z + 1]], [[-21, 837, Z], [-11, 843, Z + 7], [0, 844, Z + 9], [11, 843, Z + 7], [21, 837, Z]]].map((r) => r.map((p) => [...p, 'head'])), b, { fechado: false, j: .05 }); m.loft([[[-26, 823, Z + 1], [-14, 826, Z + 8], [0, 829, Z + 10], [14, 826, Z + 8], [26, 823, Z + 1]], [[-23, 823, Z - 2], [-13, 825, Z - 1], [0, 828, Z - 1], [13, 825, Z - 1], [23, 823, Z - 2]]].map((r) => r.map((p) => [...p, 'head'])), b, { fechado: false }); }
}
// traços do rosto: malha separada presa à cabeça (pisca e fala)
function rosto(p, o) {
  const s = p.s, cy = 859, head = [0, 812, 6], G = (lista, piv) => { const g = new THREE.BufferGeometry(), P = [], C = []; for (const [c, ...pts] of lista) { const k = cor(c), q = pts.map(([x, y, z]) => [(x - head[0]) * s, (y - piv) * s, (z - head[2]) * s]); for (const t of [[0, 1, 2], [0, 2, 3]]) for (const i of t) { P.push(...q[i]); C.push(...k); } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, p.mat); m.position.y = (piv - head[1]) * s; m.receiveShadow = true; p.o.head.add(m); return m; };
  const ret = (x0, x1, y0, y1, z, z2 = z) => [[x0, y0, z], [x1, y0, z2], [x1, y1, z2], [x0, y1, z]], E = [], F = [], ez = Z + 1.2, eh = o.olhoH ?? 17, ex = o.olhoX ?? 27, ew = o.olhoW ?? 19;
  for (const k of [1, -1]) {
    const X = (a, b) => k > 0 ? [a, b] : [-b, -a], a = X(ex - ew / 2, ex + ew / 2), b = X(ex - ew / 2 - 3, Math.min(40, ex + ew / 2 + 5)), zz = () => ez;
    if (o.branco) { const w = X(ex - ew / 2 - 1, ex + ew / 2 + 4); E.push([o.branco, ...ret(w[0], w[1], cy - eh / 2 + 3, cy + eh / 2, ez - .2, ez - .2)]); }
    E.push([o.olho, ...ret(a[0], a[1], cy - eh / 2, cy + eh / 2, ez + .2)]); E.push([o.pupila ?? 0x120d10, ...ret((a[0] + a[1]) / 2 - 5, (a[0] + a[1]) / 2 + 5, cy - eh / 2 + 3, cy + eh / 2, ez + .5)]);
    F.push([o.cilio, ...ret(b[0], b[1], cy + eh / 2 - 1, cy + eh / 2 + (o.cilioH ?? 5), zz(b[0]) + .8, zz(b[1]) + .8)]);
    const S = o.sobrF || [27, 13, 3.5, 1], sx = S[0], sw = S[1], q = X(sx - sw, Math.min(40.5, sx + sw)), y0 = cy + eh / 2 + (S[4] ?? 11), inc = S[3] * k; F.push([o.sobr ?? o.cabelo, [q[0], y0 - inc, zz(q[0]) + 1], [q[1], y0 + inc, zz(q[1]) + 1], [q[1], y0 + inc + S[2] * 2, zz(q[1]) + 1], [q[0], y0 - inc + S[2] * 2, zz(q[0]) + 1]]);
  }
  p.olhos = G(E, cy + eh / 2); p.fixos = G(F, cy); p.boca = G([[o.labio ?? 0x7d5648, ...ret(-9, 10, o.bocaY ?? 822, (o.bocaY ?? 822) + 2.4, Z + (o.barba ? 1.5 : .8))]], (o.bocaY ?? 822) + 2.4);
}
// ---------- cabelos ----------
// calota: elipsoide com linha de baixo variável; mechas por ângulo (0 = frente, 90 = lado esquerdo do personagem)
function calota(m, c, { cy = 872, cz = 2, rx = 62, ry = 70, rz = 66, frente = 30, lado = -4, costas = -52, n = 14, k = 5, irr = .035 }) {
  const an = [], J = Array.from({ length: n * (k + 1) }, () => 1 + (m.r() - .5) * 2 * irr); for (let i = 0; i <= k; i++) { const r = []; for (let a = 0; a < n; a++) { const t = a / n * Math.PI * 2, fz = Math.cos(t), low = fz > 0 ? mix(lado, frente, fz ** 1.6) : mix(lado, costas, (-fz) ** .8), f = rad(mix(low, 84, i / k)), h = f < 0 ? 1 - f * f * .16 : Math.cos(f), e = J[i * n + a]; r.push([Math.sin(t) * rx * h * e, cy + (f < 0 ? f * 62 : Math.sin(f) * ry * e), cz + Math.cos(t) * rz * h * e, 'head']); } an.push(r); } m.loft(an, c, { j: .1 }); m.tampa(an[k], c);
}
function mechas(m, c, L, { rx = 62, rz = 66, cy = 872, ry = 70, cz = 2, esp = 9 } = {}) { for (const [t0, y0, t1, y1, r1, w, cu = .1] of L) { const a = rad(t0), b = rad(t1), e = (y0 - cy) / ry, h = Math.sqrt(Math.max(.02, 1 - (e > 0 ? e * e : 0))) * .95; m.mecha([Math.sin(a) * rx * h, y0, cz + Math.cos(a) * rz * h], [Math.sin(b) * rx * r1, y1, cz + Math.cos(b) * rz * r1], w, esp, c, { curva: cu }); } }
const esp = (L) => L.flatMap((l) => [l, [-l[0], l[1], -l[2], ...l.slice(3)]]);
export const CABELOS = {
  kim: (m, c) => {
    calota(m, c, { rx: 66, ry: 76, rz: 69, frente: 34, lado: -4, costas: -52, irr: .045, n: 12, k: 4 }); m.jit = .1; const O = { rx: 66, rz: 69, ry: 76, esp: 15 };
    mechas(m, c, [[2, 928, -2, 846, 1.06, 50, .07], [-26, 926, -17, 868, 1.05, 40, .07], [27, 926, 22, 872, 1.05, 40, .07], [-47, 912, -40, 852, 1.06, 42, .06], [48, 912, 43, 856, 1.06, 42, .06],
      ...esp([[68, 900, 70, 846, 1.03, 42, .05], [84, 888, 82, 872, 1.24, 50, .04], [102, 880, 100, 854, 1.17, 46, .04], [118, 868, 116, 812, 1.02, 50, .05], [132, 872, 130, 836, 1.13, 54, .06], [145, 862, 146, 800, 1, 52, .05]]), [180, 880, 178, 796, 1, 64, .06], [164, 905, 170, 846, 1.1, 60, .08], [-160, 905, -168, 838, 1.1, 60, .08]], O);
    m.mecha([-3, 938, 0], [-13, 962, 8], 16, 6, c, { fora: [0, 0, 1] }); m.mecha([5, 938, -2], [13, 960, 2], 18, 6, c, { fora: [0, 0, 1] });
  },
  irmao: (m, c) => {
    calota(m, c, { rx: 65, ry: 76, rz: 69, frente: 30, lado: -14, costas: -62 }); m.jit = .12; const O = { rx: 65, rz: 69, ry: 76, esp: 10 };
    mechas(m, c, [[2, 932, -3, 846, 1.12, 40], [-20, 930, -20, 872, 1.13, 34], [22, 930, 18, 876, 1.12, 32], [-38, 920, -33, 848, 1.14, 36], [40, 920, 38, 846, 1.14, 36], [-52, 910, -50, 832, 1.15, 34], [54, 910, 52, 830, 1.15, 34],
      ...esp([[66, 905, 66, 818, 1.13, 34], [78, 915, 78, 866, 1.36, 36, .18], [88, 895, 86, 838, 1.34, 36, .17], [96, 870, 92, 812, 1.24, 36, .14], [104, 855, 100, 786, 1.12, 36], [120, 862, 118, 782, 1.18, 40], [116, 905, 116, 850, 1.36, 42, .18], [138, 880, 138, 812, 1.27, 44, .16], [140, 850, 142, 778, 1.08, 42], [158, 850, 158, 772, 1.02, 40], [150, 920, 150, 862, 1.28, 46, .18], [100, 934, 104, 896, 1.3, 40, .2]]), [180, 850, 180, 768, 1.02, 48], [180, 900, 180, 822, 1.2, 52, .14], [170, 938, 174, 868, 1.24, 50, .18], [-160, 936, -164, 876, 1.24, 46, .18]], O);
    m.mecha([-8, 940, 6], [-24, 965, 20], 26, 8, c, { fora: [0, 0, 1] }); m.mecha([10, 940, -4], [30, 963, -2], 28, 8, c, { fora: [0, 0, 1] }); m.mecha([0, 942, -14], [4, 966, -34], 28, 8, c, { fora: [1, 0, 0] });
  },
  pai: (m, c) => {
    calota(m, c, { rx: 58, ry: 74, rz: 65, frente: 36, lado: 6, costas: -48 }); m.jit = .14; const O = { rx: 58, rz: 65, ry: 74, esp: 12 };
    mechas(m, c, [[0, 936, 3, 892, 1.12, 26], [-14, 934, -17, 884, 1.13, 26], [15, 934, 18, 886, 1.13, 26], [-30, 930, -31, 888, 1.14, 26], [30, 930, 33, 884, 1.14, 26], ...esp([[44, 925, 47, 880, 1.15, 26], [58, 915, 62, 862, 1.12, 26], [72, 912, 74, 878, 1.24, 28, .2], [88, 905, 88, 858, 1.2, 28, .18], [104, 900, 104, 850, 1.18, 30, .18], [120, 890, 120, 836, 1.17, 32, .16], [136, 880, 136, 820, 1.14, 32], [152, 870, 152, 806, 1.08, 34], [168, 868, 168, 800, 1.05, 32], [80, 930, 82, 900, 1.26, 30, .2], [128, 925, 128, 880, 1.22, 34, .2], [156, 915, 156, 862, 1.2, 36, .2]]), [180, 925, 180, 880, 1.2, 36, .2]], O);
    for (const [x, z, a, b, y] of [[-14, 14, -26, 30, 956], [8, 18, 18, 36, 958], [0, 0, -6, -8, 964], [22, 0, 40, -2, 952], [-24, -6, -42, -12, 950], [4, -22, 8, -44, 952], [-10, -10, -20, -30, 958]]) m.mecha([x, 936, z], [a, y, b], 24, 9, c, { fora: [z * .1, 0, 1] });
  },
  mae: (m, c) => {
    calota(m, c, { rx: 60, ry: 74, rz: 70, cz: -3, frente: 44, lado: 4, costas: -46, irr: .025, n: 12, k: 4 }); m.jit = .07;
    for (const s of [1, -1]) { m.mecha([s * 3, 934, 44], [s * 50, 842, 46], 34, 11, c, { fora: [0, .3, 1], curva: .2, lm: 1.15 }); m.mecha([s * 14, 938, 34], [s * 58, 868, 34], 40, 11, c, { fora: [s * .6, .4, .7], curva: .2, lm: 1.1 }); m.mecha([s * 50, 880, 36], [s * 47, 808, 40], 19, 6, c, { fora: [s, 0, .6], curva: .06 }); m.mecha([s * 56, 890, 8], [s * 52, 838, -26], 34, 7, c, { fora: [s, 0, 0], curva: .08 }); }
    mechas(m, c, [[150, 835, 140, 806, 1, 18], [-150, 835, -140, 806, 1, 18]], { rx: 58, rz: 64 });
    const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position, J = new Map(); const P = (i) => { const k = [a.getX(i), a.getY(i), a.getZ(i)].map((t) => t.toFixed(2)).join(); if (!J.has(k)) J.set(k, 1 + (m.r() - .5) * .12); const e = J.get(k); return [a.getX(i) * 38 * e, 916 + a.getY(i) * 35 * e, -70 + a.getZ(i) * 31 * e, 'head']; }; for (let i = 0; i < a.count; i += 3) m.tri(P(i), P(i + 1), P(i + 2), c, .08);
  },
  curto: (m, c) => { calota(m, c, { rx: 54, ry: 66, rz: 60, frente: 40, lado: 8, costas: -40 }); mechas(m, c, [[-22, 930, -26, 896, 1.1, 34], [6, 934, 0, 898, 1.12, 36], [30, 930, 34, 894, 1.1, 32]], { rx: 54, rz: 60 }); },
  espetado: (m, c) => { calota(m, c, { rx: 55, ry: 68, rz: 62, frente: 40, lado: 8, costas: -42 }); for (let i = 0; i < 18; i++) { const a = i * 2.4, k = Math.sqrt((i + .5) / 18), f = k * 1.0, x = Math.sin(f) * Math.sin(a), z = Math.sin(f) * Math.cos(a), y = Math.cos(f); m.mecha([x * 50, 872 + y * 60, z * 56], [x * 66 + 6, 872 + y * 90, z * 70 + 12], 30, 11, c, { fora: [x + .01, .2, z], curva: .05 }); } },
  cacheado: (m, c) => { calota(m, c, { rx: 60, ry: 70, rz: 64, frente: 38, lado: -4, costas: -46 }); for (let i = 0; i < 46; i++) { const f = Math.acos(1 - (i + .5) / 46 * 1.35), a = i * 2.39996, x = Math.sin(f) * Math.sin(a), z = Math.sin(f) * Math.cos(a), y = Math.cos(f); if (z > .45 && y < .42) continue; m.caixa([x * 64, 876 + y * 74, z * 68], [25, 25, 25], c, { r: [i, i * 2, i * 3], j: .14 }); } },
  longo: (m, c) => { calota(m, c, { rx: 57, ry: 68, rz: 63, frente: 40, lado: -20, costas: -60 }); mechas(m, c, [...esp([[14, 934, 40, 868, 1.12, 40, .2], [60, 900, 60, 760, 1.05, 34], [84, 890, 80, 730, 1.1, 40], [108, 890, 106, 712, 1.1, 42], [132, 890, 132, 704, 1.06, 44], [156, 890, 156, 700, 1.05, 44]]), [180, 890, 180, 698, 1.05, 46]], { rx: 57, rz: 63 }); },
  rabo: (m, c) => { calota(m, c, { rx: 55, ry: 67, rz: 61, frente: 42, lado: 2, costas: -40, irr: .02 }); mechas(m, c, esp([[12, 934, 50, 876, 1.08, 36, .2], [56, 895, 56, 836, 1.03, 16]]), { rx: 55, rz: 61 }); m.mecha([0, 900, -56], [0, 720, -84], 46, 18, c, { fora: [0, 0, -1], curva: .16, meio: .35 }); },
  // chapéu de palha gasto, com a aba torta, e o cabelo ralo aparecendo por baixo
  palha: (m, c, o) => { calota(m, c, { rx: 54, ry: 60, rz: 59, frente: 36, lado: -8, costas: -48 }); mechas(m, c, [...esp([[78, 880, 82, 832, 1.16, 30, .1], [108, 876, 112, 818, 1.12, 34, .1], [138, 872, 140, 812, 1.08, 34, .1]]), [180, 872, 178, 806, 1.06, 38, .1]], { rx: 54, rz: 59 }); const P = o.chapeu ?? 0xbf9c55, n = 14; m.w = 'head'; const an = [[58, 66, 896, 0], [104, 116, 890, 9], [101, 113, 896, 9], [57, 65, 903, 0], [54, 62, 926, 0], [48, 56, 962, -6], [30, 38, 970, -9]].map(([rx, rz, y, t]) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.sin(a) * rx, y + (t ? Math.abs(Math.sin(a)) * t * 1.7 - Math.max(0, Math.cos(a)) * 8 + Math.sin(a * 3) * 2.4 : 0), 2 + Math.cos(a) * rz, 'head']; })); m.loft(an, (i, k) => i === 3 ? 0x7a3a30 : (i + k) % 2 ? P : 0xb08c48, { j: .1 }); m.tampa(an[6], P); for (const [a, l] of [[.5, 16], [1.9, 14], [3.6, 18], [5.2, 13]]) m.mecha([Math.sin(a) * 100, 894, 2 + Math.cos(a) * 110], [Math.sin(a) * (104 + l), 886, 2 + Math.cos(a) * (112 + l)], 5, 3, P, { fora: [0, 1, 0] }); },
  bone: (m, c, o) => { calota(m, c, { rx: 53, ry: 60, rz: 58, frente: 34, lado: 0, costas: -44 }); const b = o.bone ?? 0x3b4a57; calota(m, b, { rx: 58, ry: 66, rz: 63, frente: 24, lado: 20, costas: 12, irr: .01, cy: 880 }); m.w = 'head'; m.caixa([0, 902, 82], [74, 6, 54], b, { r: [.12, 0, 0] }); },
};

// ---------- montagem ----------
export function humano(op = {}, extra) {
  const o = { ...BASE, ...op, perna: { ...BASE.perna, ...op.perna }, manga: { ...BASE.manga, ...op.manga } }, m = new Malha(op.seed ?? 5);
  m.jit = .08; tronco(m, o); m.w = 'hips'; m.tubo([{ p: [0, 440, 0], a: 60, b: 40, w: 'hips' }, { p: [0, 470, 0], a: o.hipX + 38, b: o.perna.coxa[1], w: 'hips' }, { p: [0, 512, 0], a: o.hipX + 36, b: o.perna.coxa[1] * .96, w: 'hips' }], o.calca, { n: 8, irr: .02 });
  for (const l of ['L', 'R']) { braco(m, o, l); perna(m, o, l); } cabeca(m, o); m.w = 'head'; m.jit = .1; (CABELOS[o.penteado] || CABELOS.curto)(m, o.cabelo, o); m.jit = .07; extra?.(m, o);
  const p = new Personagem(m, juntas(o), o.s, { nome: op.nome }); rosto(p, o); p.op = o; return p;
}
// gola de camisa/paletó: abas simétricas (pontos do lado +x)
const abas = (m, col, pts, w = 'chest') => { m.w = w; for (const s of [1, -1]) { const P = pts.map(([x, y, z]) => [x * s, y, z, w]); if (P.length === 4) s > 0 ? m.quad(P[0], P[1], P[2], P[3], col, .05) : m.quad(P[3], P[2], P[1], P[0], col, .05); else s > 0 ? m.tri(P[0], P[1], P[2], col, .05) : m.tri(P[2], P[1], P[0], col, .05); } };

export function criarKim({ pijama = false } = {}) {
  if (pijama) return humano({ nome: 'kim', penteado: 'kim', blusa: 0x6a6a72, calca: 0x3c3f4c, curta: 1, sobrF: [27, 12, 2.4, 1] });
  return humano({ nome: 'kim', seed: 3, penteado: 'kim', cabelo: 0x33241f, aberto: 30, camisa: 0x3a373a, blusa: 0x211e24, calca: 0x2a272c, sobrF: [27, 13, 2, 1, 9], labio: 0xa37a66 }, (m) => {
    const c = 0x25222a; m.w = 'chest'; // capuz caído em volta do pescoço
    const A = (r, y, zb, zf, xf, w2) => [[xf, y - 26, zf], [r * .86, y - 6, 26], [r, y + 6, -4], [r * .78, y + 5, -34], [0, y, zb], [-r * .78, y + 5, -34], [-r, y + 6, -4], [-r * .86, y - 6, 26], [-xf, y - 26, zf]].map((p) => [...p, 'chest']); m.loft([A(66, 742, -62, 50, 34), A(74, 768, -64, 52, 36), A(50, 802, -46, 40, 28), A(38, 776, -30, 30, 26)], c, { fechado: false, j: .08 });
    m.loft([[[-78, 758, -34], [-42, 690, -58], [0, 672, -66], [42, 690, -58], [78, 758, -34]], [[-70, 776, -52], [-46, 716, -88], [0, 698, -98], [46, 716, -88], [70, 776, -52]], [[-52, 794, -40], [-32, 782, -62], [0, 778, -68], [32, 782, -62], [52, 794, -40]]].map((r) => r.map((p) => [...p, 'chest'])), c, { fechado: false, j: .1 });
    abas(m, 0x2b2830, [[30, 700, 52], [44, 712, 54], [66, 742, 52], [36, 748, 50]]); // aba da jaqueta
    
  });
}
const OP_MAE = { nome: 'mae', seed: 8, s: .00171, penteado: 'mae', cabelo: 0xb08d58, sobr: 0x8a6a40, sobrF: [27, 11, 1.8, .6, 13], pele: 0xcca791, peleSombra: 0xb48f7a, sh: 82, ombX: 76, peitoW: 72, cinY: 600, cinW: 62, hemW: 100, hemY: 512, prof: 41, busto: 10, hemP: 54, aberto: 28, camHem: 603, camisa: 0xcdc6c6, blusa: 0x26222a, calca: 0x262229, hipX: 42, vinco: .02, faceW: 42, queixo: 13, pescW: 20, salto: true, tenis: 0x1f1b22, olhoH: 20, cilioH: 4, labio: 0xb07c6c, manga: { ombro: [27, 37], cot: [27, 33], pulso: [35, 35], punho: true }, cotP: [112, 612], pulP: [136, 504], perna: { coxa: [42, 48], joelho: [37, 42], canela: [44, 48], barra: [51, 54], fim: 78, fimW: [55, 57] } };
export function criarMae() {
  return humano(OP_MAE, (m) => {
    abas(m, 0xd6d0cf, [[7, 764, 34], [40, 738, 51], [50, 774, 30], [24, 794, 12]]); abas(m, 0xd6d0cf, [[24, 794, 12], [50, 774, 30], [42, 782, -14], [27, 797, -14]]); m.w = 'chest'; m.tri([-9, 775, 22, 'chest'], [0, 742, 40, 'chest'], [9, 775, 22, 'chest'], 0xc99f85, .02);
    abas(m, 0x2c2830, [[29, 640, 49], [31, 700, 57], [58, 726, 50], [46, 690, 56]]); abas(m, 0x2c2830, [[31, 700, 57], [40, 752, 46], [66, 748, 40], [58, 726, 50]]); abas(m, 0x2c2830, [[40, 752, 46], [40, 788, 0], [54, 774, -8], [66, 748, 40]]);
    m.w = 'hips'; m.tubo([{ p: [0, 508, 0], a: 74, b: 44, w: 'hips' }, { p: [0, 560, 0], a: 60, b: 39, w: W.cin }, { p: [0, 598, 0], a: 54, b: 37, w: W.cin }], 0x262229, { n: 8, irr: .01 }); m.tubo([{ p: [0, 586, 0], a: 55, b: 39, w: W.cin }, { p: [0, 606, 0], a: 55, b: 39, w: W.cin }], 0x17141a, { n: 8, irr: 0 });
    const f = 41, q = (x0, x1, y0, y1) => m.quad([x0, y0, f, W.cin], [x1, y0, f, W.cin], [x1, y1, f, W.cin], [x0, y1, f, W.cin], 0x8d8583, .05); q(-13, 13, 584, 588); q(-13, 13, 604, 608); q(-13, -9, 584, 608); q(9, 13, 584, 608); q(-3, 9, 595, 597);
  });
}
const OP_PAI = { nome: 'pai', seed: 12, s: .0018, penteado: 'pai', cabelo: 0x35241d, pele: 0x96694f, peleSombra: 0x815842, barba: 0x71503f, bigode: 0x261915, sobr: 0x261915, sobrF: [27, 16, 4, 1.2, 6], olhoH: 13, olhoW: 15, nariz: 1.5, bocaY: 814, labio: 0x6e4536, sh: 116, ombX: 104, peitoW: 108, cinW: 104, hemW: 107, hemY: 498, prof: 52, hemP: 59, aberto: 30, camHem: 512, camisa: 0xb8aeac, blusa: 0x3a3a30, calca: 0x2d2f40, curta: 1, curtaR: [39, 46], manga: { ombro: [35, 44] }, cotP: [140, 618], pulP: [158, 505], hipX: 48, faceW: 45, queixo: 23, pescW: 32, pe: 1.06, perna: { coxa: [46, 53], joelho: [46, 49], canela: [48, 50], barra: [55, 55], fimW: [50, 52] } };
export function criarPai() {
  return humano(OP_PAI, (m) => {
    const c = 0x41413660 & 0xffffff ? 0x414136 : 0; abas(m, c, [[29, 716, 50], [54, 734, 50], [62, 782, 14], [32, 768, 36]]); abas(m, c, [[32, 768, 36], [62, 782, 14], [54, 798, -22], [34, 796, -10]]); m.w = 'chest'; m.loft([[[54, 780, -22], [0, 772, -44], [-54, 780, -22]], [[36, 802, -14], [0, 802, -30], [-36, 802, -14]]].map((r) => r.map((p) => [...p, 'chest'])), c, { fechado: false });
    m.w = 'hips'; m.caixa([0, 500, 50], [60, 14, 6], 0x26273a);
  });
}
// os dois no dia do casamento, para a foto do porta-retrato
export const criarNoivos = () => [
  humano({ ...OP_MAE, blusa: 0xf1ebe0, camisa: 0xf1ebe0, aberto: 0, calca: 0xf1ebe0, cabelo: 0xbb965f }, (m) => { m.w = 'head'; for (const [x, y, z] of [[-34, 928, -34], [-20, 938, -44], [22, 938, -44], [36, 926, -34], [0, 942, -46]]) m.caixa([x, y, z], [17, 13, 13], 0xf6f1e8, { r: [x, y, z] }); m.w = 'chest'; const v = [[-58, 905, -62], [0, 930, -96], [58, 905, -62]], b = [[-104, 640, -92], [0, 620, -130], [104, 640, -92]]; m.loft([b, v].map((r) => r.map((p) => [...p, 'chest'])), 0xf4efe6, { fechado: false, j: .03 }); }),
  humano({ ...OP_PAI, blusa: 0x25242b, camisa: 0xf0ebe0, calca: 0x25242b, curta: 0, aberto: 26, barba: undefined, manga: { ombro: [33, 42], cot: [31, 36], pulso: [33, 35], punho: false } }, (m) => { abas(m, 0x1b1a20, [[27, 640, 58], [28, 712, 60], [58, 742, 52], [52, 700, 60]]); m.w = 'chest'; for (const s of [-1, 1]) m.caixa([s * 11, 752, 50], [19, 15, 9], 0x18171c); m.caixa([-56, 706, 58], [15, 15, 9], 0xf2ede2); }),
];
export const criarZelador = () => humano({ nome: 'zelador', seed: 71, s: .00174, penteado: 'bone', bone: 0x3b4a5c, cabelo: 0x9a938c, sobr: 0x8d867f, sobrF: [27, 14, 4, -1, 7], bigode: 0x8d867f, pele: 0xb98663, peleSombra: 0xa27254, blusa: 0x566a7c, camisa: 0xc9c3b6, calca: 0x3f4b5a, tenis: 0x2a2322, sola: 0x1b1717, tira: 0x2a2322, sh: 104, ombX: 93, peitoW: 100, cinW: 108, hemW: 110, prof: 58, hemP: 64, faceW: 46, queixo: 22, pescW: 29, nariz: 1.35, aberto: 0, olhoH: 13, labio: 0x8a5d4a }, (m) => { abas(m, 0x4a5c6d, [[8, 762, 42], [40, 742, 50], [56, 776, 20], [26, 790, 20]]); m.w = 'chest'; m.caixa([46, 700, 56], [34, 34, 6], 0x4a5c6d); m.caixa([50, 716, 60], [7, 22, 5], 0xc9a94c); m.w = 'hips'; m.caixa([-74, 474, 44], [20, 40, 16], 0x8d8378); });
const estampa = () => textura(256, 320, (g) => { g.clearRect(0, 0, 256, 320); g.strokeStyle = g.fillStyle = '#8d8488'; g.lineCap = 'round'; const R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const tr = (p, w) => { for (let k = 0; k < 7; k++) { g.globalAlpha = .05 + R() * .13; g.lineWidth = w * (.3 + R() * 1.5); g.beginPath(); p.forEach(([x, y], i) => { const X = x + (R() - .5) * 17, Y = y + (R() - .5) * 15; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); } };
  tr([[62, 60], [58, 150], [64, 260]], 15); tr([[194, 60], [198, 150], [192, 262]], 15); tr([[20, 72], [70, 50], [128, 74], [186, 48], [238, 70]], 13); tr([[128, 18], [146, 66], [128, 112], [108, 66], [128, 18]], 11); tr([[62, 20], [78, 62], [36, 98]], 9); tr([[196, 20], [178, 62], [222, 100]], 9); tr([[34, 262], [100, 280], [164, 274], [226, 286]], 11); tr([[196, 230], [212, 268], [186, 300]], 9);
  for (let i = 0; i < 60; i++) { g.globalAlpha = .1 + R() * .25; g.fillRect(20 + R() * 216, 30 + R() * 270, 2 + R() * 7, 2 + R() * 16); } });
export function criarIrmao() {
  const p = humano({ nome: 'irmao', seed: 21, s: .00178, penteado: 'irmao', cabelo: 0x17131a, sobr: 0x17131a, sobrF: [27, 13, 2, -1.6, 7], olho: 0x3a302f, branco: 0x9a8b86, olhoH: 12, olhoW: 14, pele: 0x966b55, peleSombra: 0x7f5946, labio: 0x7a4f3f, sh: 100, ombX: 90, peitoW: 94, cinW: 93, hemW: 100, hemY: 490, prof: 49, hemP: 57, blusa: 0x221e24, calca: 0x221f24, curta: 1, curtaR: [42, 46], listras: [0x1c191e, 0x4a434a], cotP: [128, 600], pulP: [150, 474], pescW: 25, bolsos: true, bolsoCor: 0x262227, vinco: .07, perna: { coxa: [44, 49], joelho: [46, 50], canela: [53, 54], barra: [60, 58], fimW: [54, 55] } }, (m) => {
    const el = (P, r, c, w) => { for (let i = 0; i < P.length - 1; i++) m.tubo([{ p: P[i], a: r, b: r, w }, { p: P[i + 1], a: r, b: r, w }], i % 2 ? c : 0x5b5558, { n: 4, irr: .1, j: .15 }); };
    const cl = []; for (let i = 0; i <= 18; i++) { const t = i / 18 * 2 - 1; cl.push([t * 36, 700 + Math.abs(t) ** 1.5 * 82, 53 - Math.abs(t) ** 2 * 36]); } el(cl, 2.4, 0x9a9294, 'chest'); m.w = 'chest'; m.caixa([0, 684, 54], [13, 30, 6], 0x8d8588); m.caixa([0, 684, 58], [7, 20, 2], 0x4e484b);
    const co = []; for (let i = 0; i <= 14; i++) { const t = i / 14; co.push([50 + t * 40, 492 - Math.sin(t * Math.PI * .5) * 78 + t * 10, 54 - t * 34]); } el(co, 3.6, 0x8f878a, [['hips', .7], ['tL', .3]]);
    m.w = 'chest'; m.loft([[[-34, 772, 24], [0, 758, 34], [34, 772, 24], [40, 786, -8], [0, 788, -30], [-40, 786, -8]], [[-28, 780, 20], [0, 768, 29], [28, 780, 20], [32, 794, -8], [0, 796, -26], [-32, 794, -8]]].map((r) => r.map((q) => [...q, 'chest'])), 0x1b181d);
  });
  // estampa da camiseta: malha presa ao peito, seguindo a curva da frente
  const g = new THREE.PlaneGeometry(1, 1, 4, 3), a = g.attributes.position, s = p.s; for (let i = 0; i < a.count; i++) { const x = a.getX(i) * 134, y = 602 + a.getY(i) * 196, fx = Math.abs(x) / 94; a.setXYZ(i, x * s, (y - 655) * s, (Math.max(49 - fx * fx * 4, 40) + 3.4 + (y < 570 ? (570 - y) * .1 : 0)) * s); } g.computeVertexNormals();
  const e = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: estampa(), transparent: true, depthWrite: false })); e.receiveShadow = true; p.o.chest.add(e); return p;
}
// ---------- os três amigos, professora e figurantes ----------
export const criarAmigo = (n) => [
  () => humano({ nome: 'amigo1', seed: 31, s: .00172, penteado: 'cacheado', cabelo: 0x2a1c17, pele: 0x7d5038, peleSombra: 0x6c4431, sobr: 0x1c1210, blusa: 0x8a4037, curta: 1, calca: 0x3a4355, perna: { fimW: [44, 46], barra: [47, 48] }, tenis: 0xb8b1a8, tira: 0x6f6a66, labio: 0x5d382b }),
  () => humano({ nome: 'amigo2', seed: 37, s: .00179, penteado: 'espetado', cabelo: 0x8f6b3f, pele: 0xd3aa8e, sobr: 0x755430, blusa: 0x5f7568, camisa: 0xc9c3b6, aberto: 30, calca: 0x6b5f4b, sh: 92, cinW: 82, hemW: 90, perna: { coxa: [38, 45], fimW: [43, 45], barra: [45, 46] }, tenis: 0x33404d, labio: 0xa8786a }, (m) => abas(m, 0x687f71, [[30, 712, 50], [46, 730, 52], [60, 776, 18], [32, 768, 36]])),
  () => humano({ nome: 'amigo3', seed: 43, s: .00164, penteado: 'bone', cabelo: 0x1f1817, bone: 0x34465c, pele: 0xb98b69, sobr: 0x1f1817, blusa: 0xb59a58, curta: 1, curtaR: [42, 47], calca: 0x33353c, sh: 104, ombX: 93, cinW: 104, hemW: 110, prof: 54, hemP: 63, peitoW: 100, faceW: 48, queixo: 22, labio: 0x8a5d4a }),
][n]();
export const criarProfessora = () => humano({ nome: 'professora', seed: 51, s: .0017, penteado: 'rabo', cabelo: 0x5b3524, pele: 0xc4987c, sobr: 0x4a2b1d, blusa: 0x6f7f86, camisa: 0xd9d2c4, aberto: 27, sh: 84, ombX: 77, cinW: 72, hemW: 86, busto: 8, prof: 42, calca: 0x4a4038, vinco: .02, tenis: 0x2c2422, sola: 0x2c2422, tira: 0x2c2422, faceW: 42, queixo: 13, pescW: 20, olhoH: 19, labio: 0xa5665a, perna: { coxa: [41, 46], joelho: [36, 40], canela: [35, 38], barra: [36, 38], fimW: [36, 38] } }, (m) => { m.w = 'head'; for (const s of [1, -1]) { for (const [x, y, w, h] of [[27, 871, 28, 3], [27, 847, 28, 3], [14, 859, 3, 26], [41, 859, 3, 26]]) m.caixa([x * s, y, Z + 4], [w, h, 2], 0x2b2020); m.caixa([44 * s, 864, Z - 24], [2, 4, 54], 0x2b2020); } m.caixa([0, 864, Z + 4], [14, 3, 2], 0x2b2020); });
const PELES = [[0xd3aa8e, 0xb98b69], [0xc79d82, 0xad8068], [0x9a6547, 0x875740], [0x7d5038, 0x6c4431], [0x5d3b2a, 0x4e3123], [0xdcb79d, 0xc49b80]], CABS = [0x2a1c17, 0x17131a, 0x5b3524, 0x8f6b3f, 0x3b2a22, 0x6b3a22], ROUPA = [0x5d6f7c, 0x8a5146, 0x74805f, 0xa58c5a, 0x4d4a5c, 0x9c9488, 0x3c5560, 0x6b4d63, 0x2f3033, 0xb0a694], CALCAS = [0x333c52, 0x2c2b30, 0x5a5142, 0x454a52, 0x3a3230];
const PENT_M = ['curto', 'espetado', 'cacheado', 'bone', 'pai'], PENT_F = ['longo', 'rabo', 'cacheado', 'longo'];
export function figurante(i, { adulto = false } = {}) {
  const h = (n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); }, P = (l, n) => l[Math.floor(h(n) * l.length)], fem = h(1) < .5, pl = P(PELES, 2), ip = PELES.indexOf(pl), cb = ip > 1 && ip < 5 ? CABS[[0, 1, 4][Math.floor(h(3) * 3)]] : P(CABS, 3), ab = h(4) < .4;
  const o = { seed: 100 + i, s: (adulto ? .00174 : .00165) * (.96 + h(5) * .09) * (fem ? .96 : 1), penteado: fem ? P(PENT_F, 6) : P(PENT_M, 6), cabelo: cb, sobr: cb, pele: pl[0], peleSombra: pl[1], blusa: P(ROUPA, 7), camisa: P([0xcfc8ba, 0x3a373a, 0x8a8f94], 8), aberto: ab ? 30 : 0, curta: ab ? 0 : h(9) < .6 ? 1 : 0, calca: P(CALCAS, 10), tenis: P([0x2a272c, 0xb8b1a8, 0x6b2f2a, 0x33404d], 11), bone: P(ROUPA, 12), perna: { fimW: [42, 44], barra: [45, 46], coxa: [40, 46] }, labio: pl[1] };
  if (fem) Object.assign(o, { sh: 84, ombX: 77, peitoW: 80, cinW: 74, hemW: 88, busto: 5, faceW: 42, queixo: 13, pescW: 20, olhoH: 19, prof: 43 }); return humano(o);
}
// ---------- mochila para estudantes ----------
export function mochila(p, col) { const m = new Malha(3); m.caixa([0, 0, 0], [110, 130, 46], col, { top: [.85, .8] }); m.caixa([0, -26, -30], [80, 56, 20], col); for (const s of [1, -1]) m.caixa([s * 40, 22, 60], [15, 100, 5], col); const g = m.geo(p.s); const q = new THREE.Mesh(g, p.mat); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); q.castShadow = true; q.position.set(0, 10 * p.s, -70 * p.s); p.o.chest.add(q); return q; }

// ---------- colete de Educação Física, por cima da roupa ----------
export function colete(p, col) { const o = p.op, m = new Malha(9), A = Math.max(o.peitoW, o.cinW, o.sh * .9) + 6, B = o.prof + (o.busto || 0) + 8; m.w = 'chest'; m.tubo([{ p: [0, 560, 0], a: Math.max(o.cinW, o.peitoW * .9) + 11, b: B + 4 }, { p: [0, 632, 0], a: Math.max(o.cinW, o.peitoW) + 7, b: B + 1 }, { p: [0, 690, 0], a: A, b: B + 1 }, { p: [0, 726, -2], a: A * .97, b: B * .94 }], col, { n: 10, irr: .01, tampas: [0, 0], j: .04 }); for (const l of [1, -1]) m.tubo([{ p: [l * 52, 722, 34], a: 15, b: 7 }, { p: [l * 48, 770, 4], a: 15, b: 9 }, { p: [l * 52, 722, -40], a: 15, b: 7 }], col, { n: 6, irr: .01, j: .04 }); const g = m.geo(p.s); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); const q = new THREE.Mesh(g, p.mat.clone()); q.material.side = 2; q.castShadow = true; q.position.y = -655 * p.s; p.o.chest.add(q); p.colete = q; return q; }

// ---------- o fazendeiro ---------- alto, magro, barriga redonda, jardineira remendada, camisa xadrez, botas e um ramo de capim na boca
export function criarFazendeiro() {
  const XA = 0xa24a3c, XB = 0x6f2f2a, J = 0x4f6076, J2 = 0x445369, R = 0x9a8a5a;
  const p = humano({ nome: 'fazendeiro', seed: 97, s: .00184, penteado: 'palha', cabelo: 0xb9b2a6, sobr: 0xb0a898, sobrF: [27, 15, 5, 2.4, 9], bigode: 0xc2bbae, barba: 0xb4a898, pele: 0xc08a68, peleSombra: 0xa8745a, blusa: XA, camisa: XA, aberto: 0, calca: J, tenis: 0x4a3426, sola: 0x231a16, tira: 0x4a3426, sh: 102, ombX: 92, peitoW: 96, cinW: 104, hemW: 104, hemY: 505, prof: 60, hemP: 62, faceW: 43, queixo: 17, pescW: 24, nariz: 1.9, olhoH: 15, olhoW: 17, branco: 0xe9e2d2, bocaY: 813, labio: 0x8a4a40, manga: { ombro: [31, 39], cot: [29, 34], pulso: [33, 33], punho: true }, cotP: [126, 612], pulP: [148, 494], perna: { coxa: [44, 50], joelho: [42, 46], canela: [44, 47], barra: [47, 50], fimW: [46, 48] }, pe: 1.12 }, (m, o) => {
    // xadrez da camisa nos braços e nos ombros
    for (const s of [1, -1]) { m.w = s > 0 ? 'uL' : 'uR'; for (const [x, y] of [[103, 706], [110, 672], [118, 640]]) m.caixa([s * x, y, 0], [70, 8, 84], XB, { r: [0, 0, s * .22], j: .04 }); m.w = s > 0 ? 'fL' : 'fR'; for (const [x, y] of [[130, 590], [137, 556], [143, 524]]) m.caixa([s * x, y, 0], [66, 8, 74], XB, { r: [0, 0, s * .16], j: .04 }); }
    // peitilho e alças da jardineira, com um bolso cheio e um remendo
    m.w = 'chest'; m.caixa([0, 664, 60], [112, 104, 14], J, { top: [.86, .9], r: [-.05, 0, 0] }); m.caixa([0, 672, 69], [58, 44, 8], J2, { r: [-.05, 0, 0] }); m.caixa([-12, 700, 72], [16, 22, 6], 0xd8cdb4, { r: [0, 0, .2] }); m.tubo([{ p: [16, 700, 73], a: 2.4, b: 2.4 }, { p: [18, 726, 76], a: 1.6, b: 1.6 }], 0xb08a4a, { n: 4 }); for (const s of [1, -1]) { m.caixa([s * 44, 712, 64], [17, 14, 6], R); m.caixa([s * 50, 738, 44], [16, 60, 7], J, { r: [-.62, 0, s * -.06] }); m.caixa([s * 50, 766, 2], [16, 8, 62], J); m.caixa([s * 40, 700, -56], [16, 130, 8], J, { r: [.1, 0, s * .16] }); }
    m.w = 'spine'; m.caixa([0, 596, 63], [128, 60, 14], J, { top: [.92, 1], r: [.05, 0, 0] }); m.w = 'hips'; m.caixa([34, 528, 62], [40, 34, 6], 0x8a6a4a, { r: [0, 0, .1] }); m.caixa([-72, 476, 40], [26, 60, 12], 0xa84a3c, { r: [0, .5, .12] }); // lenço no bolso
    m.w = 'sL'; m.caixa([50, 262, 47], [44, 46, 7], 0x8a7a5a, { r: [0, 0, -.12] }); for (const [w, s] of [['sL', 1], ['sR', -1]]) { m.w = w; m.tubo([{ p: [s * 52, 40, -4], a: 53, b: 57 }, { p: [s * 51, 120, -2], a: 51, b: 55 }, { p: [s * 50, 168, -1], a: 55, b: 58 }], 0x4a3426, { n: 8 }); m.caixa([s * 50, 166, -1], [112, 9, 116], 0x3a2a20); }
    m.w = 'head'; m.tubo([{ p: [12, 813, Z + 2], a: 1.3, b: 1.3 }, { p: [34, 806, Z + 30], a: 1.1, b: 1.1 }, { p: [58, 812, Z + 52], a: .9, b: .9 }], 0xa89a4a, { n: 4 }); m.mecha([56, 811, Z + 50], [74, 822, Z + 66], 8, 4, 0xb8a852, { fora: [0, 1, 0] }); for (const s of [1, -1]) m.caixa([s * 27, 838, Z + .6], [17, 8, 1.4], 0xc47a62); m.caixa([0, 801, Z - 2], [40, 20, 12], 0xc2bbae, { top: [1.1, 1] }); m.mecha([-10, 800, Z - 2], [-3, 768, Z + 4], 26, 9, 0xb9b2a6, { fora: [0, 0, 1] }); m.mecha([10, 800, Z - 2], [4, 764, Z + 2], 26, 9, 0xc2bbae, { fora: [0, 0, 1] });
  }); return p;
}
