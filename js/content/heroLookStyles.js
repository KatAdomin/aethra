// heroLookStyles.js — 4.13: cabelos e partes de raça do personagem novo (feminino e masculino).
// Usa o mesmo kit das armaduras (js/heroArmor.js): tudo é medido na própria cabeça/corpo, por isso serve nos dois
// corpos, e fica preso aos mesmos ossos (acompanha todas as animações).
// Cores: as partes de cabelo são pintadas com a cor de cabelo escolhida e as de pele com o tom da raça (o material
// de cada personagem faz a mistura); aqui só se escolhe o "tom" (1 = a cor escolhida, menos = mais escuro).
import * as THREE from '../lib/three.module.min.js';
import { rigidSkin } from '../heroMesh.js';
import { AH } from './heroArmorStyles.js';

const { head, headPoint, mixMaps, sstep, lin, clamp, GR, V3, PI, TAU, box, cone, cyl, ball, gem, rock, ring, horn, flower, bodyPoint, limbPoint } = AH;

// ---------------------------------------------------------------- cores (rótulos)
// cabelo: tingido com a cor de cabelo; some debaixo de capacete fechado
export function hairTag(K, k = 1, hide = 1) { const t = K.look(new THREE.Color(k, k, k), K.MATS.hair, true, 11, [0, 1, hide]); t.facet = true; return t; }
// pele da raça (orelhas, focinho, cauda...)
export function skinTag(K, k = 1, hide = 0) { const t = K.look(new THREE.Color(k, k, k), K.MATS.skin, true, 12, [1, 0, hide]); t.facet = true; return t; }
// cor fixa (chifres, olhos, joias)
// hide: 0 sempre aparece, 1 some acima da borda de capacete fechado, 2 some quando a viseira cobre o rosto
export function fixTag(K, c, m, hide = 0) { const t = K.look(c, m || K.MATS.horn, true, 13, hide ? [0, 0, hide] : null); t.facet = true; return t; }
// vidro (asas de fada, membranas): translúcido e dos dois lados
export function glassTag(K, c, skinTint = 0, hide = 0) { const t = K.look(c, K.MATS.crystal, true, 21, [skinTint, 0, hide]); t.glass = true; t.facet = true; return t; }

// ---------------------------------------------------------------- medidas da cabeça
export function hinfo(K) {
  if (K._hi) return K._hi;
  const H = head(K), C = K.C;
  let sx = 0; for (let i = 0; i < C.n; i++) if (C.grp[i] === GR.head) sx = Math.max(sx, Math.abs(C.px[i * 3] - H.hc.x));
  let y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < C.n; i++) {
    if (C.grp[i] !== GR.head || Math.abs(C.px[i * 3] - H.hc.x) < sx - 0.016) continue;
    const y = C.px[i * 3 + 1], z = C.px[i * 3 + 2]; y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  // largura do crânio (sem as orelhas): acima das orelhas
  const skull = headPoint(K, H.brow, PI / 2).x - H.hc.x;
  return (K._hi = { ...H, ear: { y0, y1, z: (z0 + z1) / 2, x: sx, mid: (y0 + y1) / 2 }, skull });
}
// altura da linha do cabelo em volta da cabeça. pts: alturas em θ = 0 (testa), π/4, π/2 (lado), 3π/4, π (nuca)
export function lineFn(pts) {
  return (th) => { const a = Math.abs(Math.atan2(Math.sin(th), Math.cos(th))) / (PI / 4), i = Math.min(3, Math.floor(a)), f = Math.min(1, a - i); return pts[i] + (pts[i + 1] - pts[i]) * f * f * (3 - 2 * f); };
}
// dente de serra: 1 nas pontas das mechas, 0 entre elas (n pontas em volta; shift gira as pontas)
export const hp = (K, y, th, off = 0) => headPoint(K, y, th, off);
const tooth = (th, n, shift = 0) => { const u = ((((th + shift) / TAU) * n) % 1 + 1) % 1; return 1 - Math.abs(u - 0.5) * 2; };
const ang = (x, z, H) => Math.atan2(x - H.hc.x, z - H.cz);

// ---------------------------------------------------------------- peças de cabelo
// casca do cabelo: cúpula em volta da cabeça cortada na linha do cabelo, com mechas pontudas na borda e sulcos
// (mechas penteadas para baixo). o: { line: [5 alturas], zig: [tamanho das pontas, quantas], off, ridge: [fundura, quantos],
// bump(φ, θ, y), hang (abaixo da parte mais larga da cabeça o cabelo cai reto, em vez de fechar embaixo), cuts }
export function scalp(K, o = {}) {
  const H = hinfo(K), line = lineFn(o.line), [za, zn] = o.zig || [0.02, 14], [rd, rn] = o.ridge || [0.006, 16];
  const c = V3(H.hc.x, H.hc.y - 0.02, H.cz), rows = o.rows || lin(0, 2.5, 12);
  const field = (x, y, z) => { const th = ang(x, z, H); return y - (line(th) - za * tooth(th, zn, o.shift || 0)); };
  return K.cap({ c, up: V3(0, 1, 0), rows, N: o.N || 48, measure: H.mask, skin: o.skin || H.bone,
    r: (phi, th, rm) => rm + (o.off ?? 0.018) + rd * sstep(0.15, 0.6, phi) * tooth(th, rn, o.rshift || 0) + (o.bump ? o.bump(phi, th, c.y + Math.cos(phi) * rm) : 0),
    post: (R) => {
      if (!o.hang) return;
      // a partir da linha mais larga, o raio horizontal não diminui (o cabelo cai reto)
      const nk = R[R.length - 1].length;
      for (let k = 0; k < nk; k++) { let wide = 0; for (let j = 0; j < rows.length; j++) { const hz = R[j][Math.min(k, R[j].length - 1)] * Math.sin(rows[j]); if (rows[j] > PI / 2 && wide > 0) R[j][k] = Math.max(R[j][k], wide / Math.max(0.2, Math.sin(rows[j]))); if (hz > wide) wide = hz; } }
    },
    tag: hairTag(K, o.shade ?? 1), thick: o.thick ?? 0.012, cuts: [field, ...(o.cuts || [])] });
}
// pesos: cabeça no alto; mais para baixo, mistura com pescoço/costas (o cabelo comprido acompanha o tronco)
export function drapeSkin(K, y0, y1, w0 = 0.15) {
  const H = hinfo(K), head0 = rigidSkin(H.bone), m = K.mask([GR.neck, GR.torso]);
  return (p) => { const w = sstep(w0, 1, (y0 - p.y) / Math.max(0.01, y0 - y1)); return w <= 0 ? head0 : mixMaps([[head0, 1 - w], [K.near(p, m), w]]); };
}
// cabelo comprido atrás: lençol que desce da cabeça pelas costas (a0: começa a este ângulo da frente), bordas em mechas
export function backSheet(K, o = {}) {
  const H = hinfo(K), y0 = o.y0 ?? H.brow, y1 = o.y1 ?? K.L.chest, len = y0 - y1, a0 = o.a0 ?? 1.15;
  const halfW = o.halfW ?? H.skull + 0.035, [za, zn] = o.zig || [0.05, 9], [rd, rn] = o.ridge || [0.008, 18];
  const cuts = [
    (x, y, z) => { const th = ang(x, z, H); return y - (y1 + za * tooth(th, zn, o.shift ?? PI / zn)); }, // pontas embaixo
    (x, y) => halfW + (o.flare ?? 0.02) * sstep(y0, y1, y) - Math.abs(x - H.hc.x), // não passa dos ombros
    ...(o.cuts || []),
  ];
  return K.loft({
    a: V3(H.hc.x, y0, H.cz), b: V3(H.hc.x, y1 - za - 0.02, H.cz), rows: o.rows || lin(0, 1, 12), N: o.N || 40, arc: [a0, TAU - a0],
    measure: K.mask([GR.head, GR.neck, GR.torso]), pad: 0.03 / len, skin: drapeSkin(K, H.chin + 0.02, y1, 0), tag: hairTag(K, o.shade ?? 0.94), thick: o.thick ?? 0.012,
    r: (t, th, rm) => rm + (o.off0 ?? 0.012) + ((o.off1 ?? 0.045) - (o.off0 ?? 0.012)) * sstep(0.15, 0.6, t) + rd * tooth(th, rn) * sstep(0.1, 0.4, t) + (o.wave ? o.wave(t, th) : 0),
    post: (R) => { for (let k = 0; k < R[0].length; k++) for (let j = 1; j < R.length; j++) R[j][k] = Math.max(R[j][k], R[j - 1][k] - 0.004); },
    cuts,
  });
}
// mecha solta: lâmina pontuda (p = raiz, dir = para onde aponta, w = largura, d = espessura relativa, spin gira a face larga)
export function lock(K, p, dir, len, w, tag, skin, d = 0.35, spin = 0, sides = 4) {
  const g = cone(w, len, sides); g.scale(1, 1, d);
  K.deco(g, K.aim(p.clone().addScaledVector(dir.clone().normalize(), len / 2), dir, 1, spin), skin, tag);
}
// mecha deitada na cabeça (franja): lâmina larga na raiz p e fina na ponta q, encostada na direção n (para fora),
// com um leve arco para fora no meio. w = largura na raiz, h = espessura
export function flatLock(K, p, q, n, w, h, tag, skin, arch = 0.012) {
  const d = q.clone().sub(p), nn = n.clone().sub(d.clone().multiplyScalar(n.dot(d) / d.lengthSq())).normalize(), sd = V3().crossVectors(d, nn).normalize();
  const mid = p.clone().addScaledVector(d, 0.5).addScaledVector(nn, arch), mw = w * 0.38;
  const T = (c, k) => c.clone().addScaledVector(nn, k * h * 0.5);
  const rows = [[p.clone().addScaledVector(sd, -w / 2), p.clone().addScaledVector(sd, w / 2)], [mid.clone().addScaledVector(sd, -mw), mid.clone().addScaledVector(sd, mw)]];
  const pos = [], spine = [p, mid, q];
  const tri = (a, b, c) => {
    // vira para fora (longe da linha do meio da mecha)
    const g = a.clone().add(b).add(c).multiplyScalar(1 / 3), nrm = V3().crossVectors(b.clone().sub(a), c.clone().sub(a));
    let best = spine[0], bd = 1e9; for (const sp of spine) { const dd = sp.distanceToSquared(g); if (dd < bd) { bd = dd; best = sp; } }
    if (nrm.dot(g.clone().sub(best)) < 0) pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z); else pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };
  for (const k of [1, -1]) {
    const [r0, r1] = rows, tip = T(q, k * 0.4);
    tri(T(r0[0], k), T(r0[1], k), T(r1[1], k)); tri(T(r0[0], k), T(r1[1], k), T(r1[0], k));
    tri(T(r1[0], k), T(r1[1], k), tip);
  }
  for (const i of [0, 1]) { const [r0, r1] = rows; tri(T(r0[i], 1), T(r0[i], -1), T(r1[i], -1)); tri(T(r0[i], 1), T(r1[i], -1), T(r1[i], 1)); tri(T(r1[i], 1), T(r1[i], -1), T(q, 0.4)); tri(T(r1[i], -1), T(q, -0.4), T(q, 0.4)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  K.deco(g, new THREE.Matrix4(), skin, tag);
}
// franja: mechas deitadas saindo do alto da testa e caindo para um lado (side: 1 = para a esquerda do personagem)
export function fringe(K, o = {}) {
  const H = hinfo(K), t = hairTag(K, o.shade ?? 1), n = o.n ?? 5, side = o.side ?? 1;
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0.5, th0 = (o.th0 ?? -0.55) + u * ((o.th1 ?? 0.55) - (o.th0 ?? -0.55));
    const root = surf(K, th0, o.phi0 ?? 0.42, (o.off ?? 0.02)).p, tipY = (o.tipY ?? H.brow + 0.012) + (o.tipVar ?? 0.012) * ((i * 7) % 3 - 1);
    const tipTh = th0 + side * (o.sweep ?? 0.3), tip = hp(K, tipY, tipTh, (o.off ?? 0.02) + 0.006);
    const nr = surf(K, (th0 + tipTh) / 2, 1.0, 0).d;
    flatLock(K, root, tip, nr, o.w ?? 0.075, o.h ?? 0.014, t, H.bone, o.arch ?? 0.014);
  }
}
// tubo por uma linha de pontos (rabo de cavalo, dreads, tranças): anéis de "sides" lados, raio r[i] em cada ponto, ponta fechada
export function tube(K, pts, r, tag, skin, sides = 6, twist = 0) {
  const pos = [], ring = [], n = pts.length;
  let nrm = null;
  for (let i = 0; i < n; i++) {
    const t = (i < n - 1 ? pts[i + 1].clone().sub(pts[i]) : pts[i].clone().sub(pts[i - 1])).normalize();
    if (i > 0 && i < n - 1) t.add(pts[i].clone().sub(pts[i - 1]).normalize()).normalize();
    if (!nrm) { nrm = Math.abs(t.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0); }
    nrm = nrm.clone().sub(t.clone().multiplyScalar(nrm.dot(t))).normalize(); const bin = V3().crossVectors(t, nrm);
    const row = [];
    for (let k = 0; k < sides; k++) { const a = (k / sides) * TAU + twist * i; row.push(pts[i].clone().addScaledVector(nrm, Math.cos(a) * r[i]).addScaledVector(bin, Math.sin(a) * r[i])); }
    ring.push(row);
  }
  const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) { const k2 = (k + 1) % sides; tri(ring[i][k], ring[i + 1][k], ring[i + 1][k2]); tri(ring[i][k], ring[i + 1][k2], ring[i][k2]); }
  const a0 = pts[0].clone().addScaledVector(pts[0].clone().sub(pts[1]).normalize(), r[0] * 0.3), a1 = pts[n - 1].clone().addScaledVector(pts[n - 1].clone().sub(pts[n - 2]).normalize(), Math.max(0.01, r[n - 1] * 1.6));
  for (let k = 0; k < sides; k++) { const k2 = (k + 1) % sides; tri(a0, ring[0][k], ring[0][k2]); tri(a1, ring[n - 1][k2], ring[n - 1][k]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  K.deco(g, new THREE.Matrix4(), skin, tag);
}
// trança: "gomos" alternados ao longo de uma linha de pontos
export function braid(K, pts, r, tag, skin) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], d = b.clone().sub(a), l = d.length(), rr = r[i] + (r[i + 1] - r[i]) * 0.5;
    const g = ball(1, 6, 4); g.scale(rr * 1.05, l * 0.62, rr * 0.8);
    K.deco(g, K.aim(a.clone().addScaledVector(d, 0.5), d, 1, (i % 2 ? 0.55 : -0.55)), skin, tag);
  }
}
// laço/elástico (anel) em volta de um ponto, de frente para dir
export function tie(K, p, dir, r, tag, skin) { const g = cyl(r, r, r * 0.9, 8); K.deco(g, K.aim(p, dir), skin, tag); }
// ponto na superfície da cabeça na direção (θ, φ) a partir do centro (φ: 0 = topo, π/2 = horizontal), com folga
export function surf(K, th, phi, off = 0) {
  const H = hinfo(K), c = V3(H.hc.x, H.hc.y - 0.02, H.cz), d = V3(Math.sin(phi) * Math.sin(th), Math.cos(phi), Math.sin(phi) * Math.cos(th));
  const h = K.hit(c, d, H.mask); // do centro para fora: o ponto mais longe é a superfície naquela direção
  const p = h ? h.p : c.clone().addScaledVector(d, 0.15);
  return { p: p.addScaledVector(d, off), d };
}
// atrás do corpo na altura y (para pendurar rabo/tranças sem entrar nas costas): z da superfície das costas − folga
function backZ(K, y, x, clear) {
  const H = hinfo(K), m = K.mask([GR.head, GR.neck, GR.torso]);
  const r = K.radiusAt(m, V3(x, 0, H.cz), y, V3(0, 0, -1), 0.025);
  return H.cz - r - clear;
}
// caminho que cai da raiz p0 para baixo, rente às costas (folga clear), até a altura y1
function fallPath(K, p0, y1, clear, n = 8, out = 0) {
  const pts = [p0.clone()]; let z = p0.z;
  for (let i = 1; i <= n; i++) {
    const t = i / n, y = p0.y + (y1 - p0.y) * t, x = p0.x * (1 + out * t);
    z = Math.min(z + 0.012, backZ(K, y, x, clear)); pts.push(V3(x, y, z));
  }
  return pts;
}
// número pseudoaleatório fixo (o mesmo penteado sai sempre igual)
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
// ponto/peça de enfeite (ouro, joia)
const GOLD = 0xe2b33b;

// ---------------------------------------------------------------- PENTEADOS
// índice = COSMETICS.hairStyle (os 10 primeiros já existiam; os novos entram SEMPRE no fim da lista).
// pad: grossura do cabelo em volta da testa (tiaras e coroas em faixa ficam por cima dela)
const HAIR = [];
const RACE = {}; // raças: preenchido mais abaixo (seção RAÇAS)
const def = (i, pad, build) => { HAIR[i] = { pad, build }; };
// linhas de cabelo prontas: [testa, têmpora, lado, atrás da orelha, nuca]
const L_SHORT = (H) => [H.brow + 0.055, H.brow + 0.03, H.ear.y1 + 0.008, H.ear.y0 - 0.004, H.chin + 0.045];
const L_SLICK = (H) => [H.brow + 0.065, H.brow + 0.045, H.ear.y1 + 0.012, H.ear.y0 + 0.01, H.chin + 0.05];
const L_LONG = (H) => [H.brow + 0.05, H.brow - 0.005, H.ear.y0 - 0.03, H.chin - 0.005, H.chin - 0.02];

// 0 Curto: mechas curtas, costeletas
def(0, 0.03, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.92);
  scalp(K, { line: L_SHORT(H).map((v, i) => (i === 0 ? v + 0.012 : v)), zig: [0.02, 18], shift: PI / 18 });
  fringe(K, { n: 5, th0: -0.6, th1: 0.5, sweep: 0.35, tipY: H.brow + 0.02 });
  for (const s of [1, -1]) { const q = hp(K, H.ear.y1 - 0.005, s * 1.3, 0.004); lock(K, q.add(V3(0, 0.02, 0)), V3(s * 0.05, -1, 0.15), 0.06, 0.022, t, H.bone, 0.4, s * 1.3); }
});
// 1 Longo: liso, repartido no meio, emoldurando o rosto e descendo pelas costas
def(1, 0.032, (K) => {
  const H = hinfo(K);
  scalp(K, { line: L_LONG(H), zig: [0.026, 16], hang: true });
  backSheet(K, { y0: H.brow, y1: K.L.chest - 0.04 });
});
// 2 Rabo de cavalo: penteado para trás, elástico e rabo descendo pelas costas
def(2, 0.025, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.95), tieC = fixTag(K, 0x3a2a3a, K.MATS.cloth, 1);
  scalp(K, { line: L_SLICK(H), zig: [0.012, 22], ridge: [0.005, 22], off: 0.014 });
  const root = surf(K, PI, 1.05, 0.02).p, sk = drapeSkin(K, H.chin + 0.03, K.L.chest - 0.08, 0);
  tie(K, root.clone().add(V3(0, 0, -0.012)), V3(0, 0.2, -1), 0.034, tieC, H.bone);
  const p1 = root.clone().add(V3(0, -0.01, -0.05)), path = [root.clone().add(V3(0, 0, -0.02)), p1, ...fallPath(K, p1, K.L.chest - 0.1, 0.06, 6).slice(1)];
  tube(K, path, path.map((_, i) => 0.04 * (1 - i / path.length * 0.55) + (i === 1 ? 0.008 : 0)), t, sk, 7, 0.3);
});
// 3 Ondulado: até os ombros, com ondas
def(3, 0.035, (K) => {
  const H = hinfo(K);
  scalp(K, { line: L_LONG(H), zig: [0.03, 14], hang: true, off: 0.022, bump: (phi, th) => 0.008 * Math.sin(th * 7) * sstep(0.6, 1.4, phi) });
  backSheet(K, { y0: H.brow, y1: K.L.shoulder - 0.06, zig: [0.045, 8], off1: 0.05, wave: (t, th) => 0.014 * Math.sin(t * 9 + th * 3) * sstep(0.1, 0.4, t) });
});
// 4 Raspado: cabelo bem curtinho colado na cabeça
def(4, 0.008, (K) => {
  const H = hinfo(K);
  scalp(K, { line: L_SLICK(H), zig: [0.006, 30], ridge: [0.0015, 30], off: 0.0045, thick: 0.004, shade: 0.8 });
});
// 5 Moicano: laterais raspadas e uma crista de mechas no meio
def(5, 0.012, (K) => {
  const H = hinfo(K), t = hairTag(K, 1);
  scalp(K, { line: L_SLICK(H), zig: [0.006, 30], ridge: [0.0015, 30], off: 0.0045, thick: 0.004, shade: 0.62 });
  for (let i = 0; i < 8; i++) {
    const phi = -0.75 + i * 0.3, th = phi < 0 ? 0 : PI, { p, d } = surf(K, th, Math.abs(phi), 0.0), len = 0.15 - Math.abs(i - 3) * 0.012;
    lock(K, p.clone().addScaledVector(d, -0.01), d.clone().add(V3(0, 0.35, -0.55)), len, 0.045, t, H.bone, 0.28, PI / 2);
  }
});
// 6 Coque: penteado para trás com coque no alto da nuca
def(6, 0.025, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.95);
  scalp(K, { line: L_SLICK(H), zig: [0.012, 22], ridge: [0.005, 22], off: 0.014 });
  const { p, d } = surf(K, PI, 0.75, 0.035);
  const g = ball(0.062, 8, 6); g.scale(1, 0.9, 0.85); K.deco(g, K.aim(p, d), H.bone, t);
  tie(K, p.clone().addScaledVector(d, -0.03), d, 0.036, fixTag(K, 0x8a3a5a, K.MATS.cloth, 1), H.bone);
});
// 7 Tranças: duas tranças saindo de trás das orelhas
def(7, 0.03, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.95), tieC = fixTag(K, 0xc0392b, K.MATS.cloth, 1);
  scalp(K, { line: L_LONG(H).map((v, i) => (i === 0 ? v + 0.01 : i >= 3 ? v + 0.03 : v)), zig: [0.016, 18], hang: true });
  const sk = drapeSkin(K, H.chin + 0.03, K.L.chest - 0.1, 0);
  for (const s of [1, -1]) {
    const r0 = hp(K, H.ear.y0 - 0.005, s * 2.15, 0.02);
    const path = [r0, ...fallPath(K, r0, K.L.chest - 0.12, 0.05, 7, 0.25).slice(1)];
    braid(K, path, path.map((_, i) => 0.03 - i * 0.0015), t, sk);
    const end = path[path.length - 1];
    tie(K, end.clone().add(V3(0, -0.005, 0)), V3(0, 1, 0), 0.02, tieC, sk);
    lock(K, end.clone().add(V3(0, -0.02, 0)), V3(0, -1, -0.1), 0.06, 0.024, t, sk, 0.5);
  }
});
// 8 Espetado: espetos grandes para cima e para trás
def(8, 0.035, (K) => {
  const H = hinfo(K), t = hairTag(K, 1), R = rnd(8);
  scalp(K, { line: L_SHORT(H), zig: [0.03, 12], off: 0.02 });
  const spots = [[0, 0.55, 0.12, V3(0, 0.2, 1)], [0.6, 0.6, 0.12, V3(0.4, 0.3, 0.8)], [-0.6, 0.6, 0.12, V3(-0.4, 0.3, 0.8)]];
  for (let i = 0; i < 7; i++) { const th = PI + (i - 3) * 0.55; spots.push([th, 0.65 + (i % 2) * 0.35, 0.15, null]); }
  for (let i = 0; i < 5; i++) { const th = PI + (i - 2) * 0.7; spots.push([th, 0.15 + (i % 2) * 0.2, 0.17, null]); }
  for (const s of [1, -1]) spots.push([s * 1.5, 1.05, 0.11, null], [s * 2.1, 1.2, 0.12, null]);
  for (const [th, phi, len, dir] of spots) {
    const { p, d } = surf(K, th, phi, -0.005), dd = dir || d.clone().add(V3(0, 0.55, 0)).add(V3(Math.sin(th), 0, Math.cos(th)).multiplyScalar(-0.1));
    lock(K, p, dd, len * (0.9 + R() * 0.25), 0.042, t, H.bone, 0.5, R() * PI);
  }
});
// 9 Real: comprido e ondulado com trança em coroa e presilhas de ouro
def(9, 0.04, (K) => {
  const H = hinfo(K), gold = fixTag(K, GOLD, K.MATS.gold, 1), gemT = fixTag(K, 0xff4a7a, K.MATS.glow, 1);
  scalp(K, { line: L_LONG(H), zig: [0.024, 16], hang: true, off: 0.02 });
  backSheet(K, { y0: H.brow, y1: K.L.chest - 0.1, zig: [0.05, 9], off1: 0.05, wave: (tt, th) => 0.012 * Math.sin(tt * 10 + th * 2) * sstep(0.2, 0.5, tt) });
  const yb = H.brow + 0.055, pts = [];
  for (let i = 0; i <= 18; i++) { const th = 0.75 + (i / 18) * (TAU - 1.5); pts.push(hp(K, yb - 0.02 * Math.cos(th), th, 0.026)); }
  braid(K, pts, pts.map(() => 0.026), hairTag(K, 0.78), H.bone);
  for (const th of [0.62, -0.62]) { const q = hp(K, yb, th, 0.03); const g = cone(0.022, 0.05, 4); K.deco(g, K.aim(q, V3(Math.sin(th), 0.6, Math.cos(th))), H.bone, gold); K.deco(ball(0.014, 5, 4), K.m4(q.clone().add(V3(0, 0.01, 0.012))), H.bone, gemT); }
});
// ---- 4.13: penteados novos
// 10 Careca
def(10, 0, () => {});
// 11 Chanel: reto na altura do queixo, com franja reta
def(11, 0.034, (K) => {
  const H = hinfo(K);
  scalp(K, { line: [H.brow - 0.0, H.brow - 0.005, H.chin + 0.01, H.chin + 0.005, H.chin + 0.0], zig: [0.008, 34], ridge: [0.005, 24], hang: true, off: 0.02,
    bump: (phi) => 0.012 * sstep(1.3, 2.3, phi) });
});
// 12 Longo com franja: comprido, franja reta e mechas ao lado do rosto
def(12, 0.034, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.95);
  scalp(K, { line: [H.brow - 0.008, H.brow - 0.01, H.ear.y0 - 0.03, H.chin, H.chin - 0.02], zig: [0.01, 30], hang: true, off: 0.02 });
  backSheet(K, { y0: H.brow, y1: K.L.chest - 0.08, zig: [0.03, 12] });
  for (const s of [1, -1]) lock(K, hp(K, H.eye, s * 0.95, 0.02), V3(s * 0.05, -1, 0.05), 0.16, 0.03, t, H.bone, 0.45, s * 0.95);
});
// 13 Maria-chiquinha: dois rabos altos dos lados
def(13, 0.03, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.95), tieC = fixTag(K, 0xff6a9a, K.MATS.cloth, 1);
  scalp(K, { line: L_SHORT(H).map((v, i) => (i === 0 ? v - 0.03 : v)), zig: [0.022, 18], off: 0.016 });
  const sk = drapeSkin(K, H.chin + 0.03, K.L.chest, 0);
  for (const s of [1, -1]) {
    const { p, d } = surf(K, s * 2.0, 0.8, 0.02), p1 = p.clone().addScaledVector(d, 0.05).add(V3(0, -0.01, 0));
    tie(K, p.clone().addScaledVector(d, 0.005), d, 0.03, tieC, H.bone);
    const path = [p.clone(), p1, ...fallPath(K, p1, K.L.shoulder - 0.08, 0.05, 6, 0.15).slice(1)];
    tube(K, path, path.map((_, i) => 0.034 * (1 - (i / path.length) * 0.6)), t, sk, 6, 0.4);
  }
});
// 14 Afro (black power): volume redondo em volta da cabeça
def(14, 0.075, (K) => {
  const H = hinfo(K), line = lineFn([H.brow + 0.04, H.brow + 0.02, H.ear.y1, H.ear.y0 - 0.01, H.chin + 0.03]);
  scalp(K, { line: [H.brow + 0.04, H.brow + 0.02, H.ear.y1, H.ear.y0 - 0.01, H.chin + 0.03], zig: [0.012, 22], ridge: [0.004, 26], off: 0.012, rows: lin(0, 2.5, 14), N: 40,
    bump: (phi, th, y) => 0.07 * sstep(line(th) - 0.01, line(th) + 0.08, y) + 0.008 * Math.sin(th * 9 + phi * 7) });
});
// 15 Dreads: muitos cachos compridos em tubo
def(15, 0.035, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.92), R = rnd(15), sk = drapeSkin(K, H.chin + 0.03, K.L.chest - 0.05, 0);
  scalp(K, { line: L_SHORT(H), zig: [0.016, 18], off: 0.016 });
  for (let i = 0; i < 15; i++) {
    const th = 1.35 + (i / 14) * (TAU - 2.7), phi = 1.1 + (i % 3) * 0.18 + R() * 0.08, { p, d } = surf(K, th, phi, 0.01);
    const p1 = p.clone().addScaledVector(d, 0.04), y1 = K.L.shoulder - 0.02 - R() * 0.12;
    const path = [p, p1, ...fallPath(K, p1, y1, 0.035 + R() * 0.01, 5, 0.1).slice(1)];
    tube(K, path, path.map(() => 0.013 + R() * 0.004), t, sk, 5);
  }
  for (let i = 0; i < 4; i++) { const th = (i - 1.5) * 0.35, { p, d } = surf(K, th, 0.75, 0.01); tube(K, [p, p.clone().addScaledVector(d, 0.04).add(V3(0, -0.02, 0)), p.clone().addScaledVector(d, 0.06).add(V3(0, -0.09, 0))], [0.012, 0.012, 0.011], t, H.bone, 5); }
});
// 16 Samurai: laterais raspadas e coque no alto
def(16, 0.012, (K) => {
  const H = hinfo(K), t = hairTag(K, 1);
  scalp(K, { line: L_SLICK(H), zig: [0.006, 30], ridge: [0.0015, 30], off: 0.0045, thick: 0.004, shade: 0.65 });
  scalp(K, { line: [H.brow + 0.07, H.brow + 0.07, H.brow + 0.06, H.brow + 0.055, H.brow + 0.05], zig: [0.004, 30], ridge: [0.004, 26], off: 0.014 });
  const { p, d } = surf(K, PI, 0.3, 0.018), up = d.clone().add(V3(0, 0.9, 0)).normalize();
  const k0 = p.clone().addScaledVector(up, 0.03), g = ball(0.036, 7, 5); g.scale(1, 1.15, 1); K.deco(g, K.aim(k0, up), H.bone, t);
  tie(K, p.clone().addScaledVector(up, 0.004), up, 0.03, fixTag(K, 0xf4f0e8, K.MATS.cloth, 1), H.bone);
  tube(K, [k0.clone().addScaledVector(up, 0.02), k0.clone().add(V3(0, 0.05, -0.03)), k0.clone().add(V3(0, 0.045, -0.085)), k0.clone().add(V3(0, 0.0, -0.12))], [0.03, 0.03, 0.024, 0.014], t, H.bone, 6);
});
// 17 Topete: laterais curtas e um topete alto na frente
def(17, 0.035, (K) => {
  const H = hinfo(K), t = hairTag(K, 1);
  scalp(K, { line: L_SHORT(H).map((v, i) => (i === 0 ? v + 0.01 : v)), zig: [0.012, 22], off: 0.014,
    bump: (phi, th) => 0.085 * sstep(0.95, 0.05, Math.abs(Math.atan2(Math.sin(th), Math.cos(th)))) * sstep(0.05, 0.45, phi) * sstep(1.3, 0.75, phi) });
  for (const s of [-1, 0, 1]) { const { p } = surf(K, s * 0.3, 0.72, 0.075); lock(K, p, V3(s * 0.15, 0.7, -1), 0.15, 0.05, t, H.bone, 0.4, PI / 2); }
  for (const s of [-1, 1]) { const { p } = surf(K, s * 0.15, 0.95, 0.06); lock(K, p, V3(s * 0.2, 1, 0.6), 0.08, 0.035, t, H.bone, 0.4, PI / 2); }
});
// 18 Desgrenhado: mechas bagunçadas para todo lado
def(18, 0.035, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.95), R = rnd(18);
  scalp(K, { line: L_SHORT(H).map((v, i) => v - [0.01, 0.0, 0.01, 0.02, 0.02][i]), zig: [0.034, 11], off: 0.02, bump: (phi, th) => 0.01 * Math.sin(th * 5 + phi * 4) });
  for (let i = 0; i < 16; i++) {
    const th = R() * TAU, phi = 0.2 + R() * 1.1, { p, d } = surf(K, th, phi, 0.0);
    const dir = d.clone().add(V3(R() - 0.5, R() * 0.3 - 0.1, R() - 0.5).multiplyScalar(1.2));
    lock(K, p, dir, 0.07 + R() * 0.05, 0.032, t, H.bone, 0.45, R() * PI);
  }
});
// 19 Cacheado: cachinhos redondos por toda a cabeça
def(19, 0.045, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.95), t2 = hairTag(K, 0.82), R = rnd(19), line = lineFn(L_SHORT(H).map((v, i) => v - [0.02, 0.02, 0.03, 0.04, 0.03][i]));
  scalp(K, { line: L_SHORT(H).map((v, i) => v - [0.02, 0.02, 0.03, 0.04, 0.03][i]), zig: [0.018, 18], off: 0.022, shade: 0.85 });
  const n = 64;
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 1.5, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963;
    const phi = Math.acos(Math.max(-1, Math.min(1, y))), th = Math.atan2(Math.sin(a) * rr, Math.cos(a) * rr);
    const { p } = surf(K, th, phi, 0.03);
    if (p.y < line(th) + 0.01) continue;
    const g = AH.rock(0.026 + R() * 0.008); K.deco(g, K.m4(p, R() * 3, R() * 3, R() * 3), H.bone, i % 3 ? t : t2);
  }
});
// 20 Lateral raspada (undercut): um lado raspado, o resto penteado para o outro lado
def(20, 0.03, (K) => {
  const H = hinfo(K), t = hairTag(K, 1);
  scalp(K, { line: L_SLICK(H), zig: [0.006, 30], ridge: [0.0015, 30], off: 0.0045, thick: 0.004, shade: 0.62 });
  scalp(K, { line: L_SHORT(H), zig: [0.024, 14], off: 0.018, cuts: [(x) => x - H.hc.x + 0.035], bump: (phi, th) => 0.025 * sstep(0.3, 1.2, Math.sin(th)) * sstep(0.2, 0.9, phi) });
  for (let i = 0; i < 4; i++) { const { p } = surf(K, 0.4 + i * 0.5, 0.5, 0.02); lock(K, p, V3(1, -0.45, -0.1 * i), 0.1, 0.035, t, H.bone, 0.4, 0); }
});
// 21 Trança única: penteado para trás e uma trança longa pelas costas
def(21, 0.025, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.95), sk = drapeSkin(K, H.chin + 0.03, K.L.waist, 0);
  scalp(K, { line: L_SLICK(H), zig: [0.012, 22], ridge: [0.005, 22], off: 0.014 });
  const r0 = surf(K, PI, 1.75, 0.02).p, path = [r0, ...fallPath(K, r0, K.L.waist + 0.02, 0.05, 9).slice(1)];
  braid(K, path, path.map((_, i) => 0.032 - i * 0.0012), t, sk);
  const end = path[path.length - 1];
  tie(K, end.clone(), V3(0, 1, 0), 0.02, fixTag(K, 0x2e6a9e, K.MATS.cloth, 1), sk);
  lock(K, end.clone().add(V3(0, -0.02, 0)), V3(0, -1, -0.05), 0.07, 0.026, t, sk, 0.5);
});

// 22 Rabos gigantes: dois rabos de cavalo enormes, um de cada lado, presos no alto da cabeça e caindo até o quadril.
// Cada rabo tem uma corrente de ossos próprios (filhos da cabeça) com física: balançam com o passo, ficam para trás na
// corrida, caem com a gravidade e não entram na cabeça nem no tronco (animateHeroLook, tipo 'hairp').
def(22, 0.03, (K) => {
  const H = hinfo(K), t = hairTag(K, 0.96), tieC = fixTag(K, 0xff4f8a, K.MATS.cloth, 1), gem0 = fixTag(K, 0xffe08a, K.MATS.glow, 1);
  scalp(K, { line: L_SHORT(H).map((v, i) => (i === 0 ? v - 0.028 : i === 4 ? v + 0.01 : v)), zig: [0.02, 20], ridge: [0.005, 20], off: 0.016 });
  fringe(K, { n: 6, th0: -0.7, th1: 0.7, sweep: 0.25, tipY: H.brow - 0.005 });
  const yEnd = K.L.hips - 0.3, sw = H.skull;
  for (const s of [1, -1]) {
    const { p, d } = surf(K, s * 1.95, 0.62, 0.012);
    // caminho: sai para o lado e um pouco para trás, faz a curva e desce longe do corpo até o quadril
    const pts = [p.clone(), p.clone().addScaledVector(d, 0.07).add(V3(s * 0.035, 0.02, -0.025))];
    const a = pts[1], n = 9;
    for (let i = 1; i <= n; i++) {
      const k = i / n, y = a.y + 0.02 * Math.sin(k * PI) - (a.y - yEnd) * Math.pow(k, 1.15);
      pts.push(V3(a.x + s * (sw * 0.55 + 0.05) * Math.sin(Math.min(1, k * 1.6) * PI / 2), y, a.z - 0.05 - 0.05 * k));
    }
    const ids = rigChain(K, 'twin' + (s > 0 ? 'R' : 'L'), 'Head', pts, { kind: 'hairp', side: s, len: pts.length - 1 });
    const sk = chainSkin(pts, ids, H.bone);
    const N = pts.length, R = pts.map((_, i) => { const k = i / (N - 1); return 0.05 + 0.075 * Math.sin(Math.min(1, k * 1.5) * PI * 0.85) * (1 - k * 0.5) - (k > 0.85 ? (k - 0.85) * 0.3 : 0); });
    R[N - 1] = 0.012;
    tube(K, pts, R, t, sk, 10, 0.35);
    // mechas soltas em volta do rabo (volume) e laço grande com uma joia
    for (let j = 0; j < 3; j++) { const q = pts[3 + j * 2] || pts[N - 2], q2 = pts[4 + j * 2] || pts[N - 1]; lock(K, q.clone().add(V3(s * 0.03 * (j % 2 ? -1 : 1), 0, -0.02)), q2.clone().sub(q), q2.distanceTo(q) * 1.3, 0.03, t, sk, 0.45, j); }
    tie(K, pts[1].clone().addScaledVector(d, -0.02), d, 0.05, tieC, H.bone);
    const bow = ball(1, 6, 4); bow.scale(0.05, 0.03, 0.02);
    for (const u of [-1, 1]) K.deco(bow.clone(), K.aim(pts[1].clone().add(V3(0, u * 0.045, 0)).addScaledVector(d, -0.015), d), H.bone, tieC);
    const gm = ball(1, 5, 4); gm.scale(0.014, 0.014, 0.014); K.deco(gm, K.aim(pts[1].clone().addScaledVector(d, 0.015), d), H.bone, gem0);
  }
});

export function buildLook(K, slot, id) {
  if (slot === 'hair') { const d = HAIR[id] || HAIR[0]; d.build(K); return; }
  if (slot === 'race') { const d = RACE[id]; if (d) d.build(K); }
}
export const hairPad = (i) => (HAIR[i] || HAIR[0]).pad || 0;
export const HAIR_COUNT = () => HAIR.length;

// ---------------------------------------------------------------- RAÇAS
// Cada raça monta as suas partes sobre o corpo (orelhas, chifres, focinho, cauda, asas...). Tudo medido na própria
// cabeça/corpo (serve no feminino e no masculino). Partes de pele usam o tom de pele da raça; penas e tufos, a cor do
// cabelo. Cauda, asas e órbitas ganham ossos extras (balançam/batem/giram a cada quadro: animateHeroLook).
const race = (id, build, o = {}) => { RACE[id] = { build, ...o }; };
// matriz com eixos: Y = dir (comprimento da peça), Z = "frente" da peça (perto de face), X = Y × Z; s = escala por eixo
function frame(p, dir, face, s = [1, 1, 1]) {
  const y = dir.clone().normalize(), z = face.clone().addScaledVector(y, -face.dot(y)).normalize(), x = V3().crossVectors(y, z);
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(s[0]), y.multiplyScalar(s[1]), z.multiplyScalar(s[2])).setPosition(p);
}
// lâmina pontuda (orelha, barbatana, espinho, pena): base em p, ponta em p + dir·len; achatada na direção "face"
function blade(K, p, dir, face, len, w, d, tag, skin, sides = 4) {
  const g = cone(w, len, sides); g.translate(0, len / 2, 0);
  K.deco(g, frame(p, dir, face, [1, 1, d]), skin, tag);
}
// peça plana (asa, membrana): contorno [u, v] (u ao longo de dir, v para o lado "up"), em leque a partir do 1º ponto.
// two: dois lados (peças opacas); o vidro já é desenhado dos dois lados
function sheet(K, p, dir, up, outline, tag, skin, two = false, thick = 0.004) {
  const U = dir.clone().normalize(), Vv = up.clone().addScaledVector(U, -up.dot(U)).normalize(), N = V3().crossVectors(U, Vv);
  const P = (q, k) => p.clone().addScaledVector(U, q[0]).addScaledVector(Vv, q[1]).addScaledVector(N, k * thick * 0.5);
  const pos = [], c = outline[0];
  for (const k of two ? [1, -1] : [0]) for (let i = 1; i + 1 < outline.length; i++) {
    const a = P(c, k), b = P(outline[i], k), e = P(outline[i + 1], k);
    if (k >= 0) pos.push(a.x, a.y, a.z, b.x, b.y, b.z, e.x, e.y, e.z); else pos.push(a.x, a.y, a.z, e.x, e.y, e.z, b.x, b.y, b.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  K.deco(g, new THREE.Matrix4(), skin, tag);
}
// contorno de gota (raiz em 0,0; ponta em len,0): w = meia largura; fat > 0 engorda perto da ponta (asa de borboleta)
function drop(len, w, n = 14, fat = 0.4, lower = 1) {
  const pts = [[0, 0]];
  for (let i = 1; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, u = (1 - Math.cos(a)) / 2, v = Math.sin(a) * w * Math.pow(u, fat) * (1.15 - 0.15 * u); pts.push([u * len, v > 0 ? v : v * lower]); }
  pts.push([0, 0]); return pts;
}
// pontos de pele: rígido num osso, ou misturado entre dois
const mixSkin = (a, b, w) => mixMaps([[rigidSkin(a), 1 - w], [rigidSkin(b), w]]);
// corrente de ossos extras (cauda): um osso em cada junta do caminho; devolve os índices de pele
function rigChain(K, name, parent, pts, info = {}) {
  const ids = []; let par = parent;
  for (let i = 0; i < pts.length - 1; i++) { const d = pts[i + 1].clone().sub(pts[i]); ids.push(K.rig(name + i, par, pts[i], { ...info, i, n: pts.length - 1, nx: [d.x, d.y, d.z] })); par = K.meta.rig.length - 1; }
  return ids;
}
// pesos ao longo da corrente: cada trecho no osso da sua junta, misturando com o anterior perto da junta
function chainSkin(pts, ids, base) {
  return (p) => {
    let best = 1e9, bk = 0, bf = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], ab = pts[k + 1].clone().sub(a), f = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1), d = a.clone().addScaledVector(ab, f).distanceToSquared(p);
      if (d < best) { best = d; bk = k; bf = f; }
    }
    const cur = ids[Math.min(bk, ids.length - 1)], prev = bk === 0 ? base : ids[bk - 1];
    return bf < 0.35 ? mixSkin(cur, prev, 0.5 * (1 - bf / 0.35)) : rigidSkin(cur);
  };
}
// raiz da cauda: nas costas, um pouco acima do quadril
function tailRoot(K) {
  const pt = bodyPoint(K, [GR.hips, GR.torso], K.L.hips - 0.015, PI);
  return pt ? pt.p.clone().add(V3(0, 0, 0.025)) : V3(0, K.L.hips - 0.015, K.bp.Hips.z - 0.1);
}
// cauda: caminho (deslocamentos a partir da raiz), raios; devolve { pts, sk } para enfeites (espinhos, tufo, ponta)
function tail(K, offs, radii, tag, info = {}) {
  const r0 = tailRoot(K), pts = offs.map((o) => r0.clone().add(V3(o[0], o[1], o[2])));
  const ids = rigChain(K, 'tail', 'Hips', pts, { kind: 'tail', ...info }), sk = chainSkin(pts, ids, K.bone('Hips'));
  tube(K, pts, radii, tag, sk, info.sides || 7);
  return { pts, sk, ids };
}
// olhos (o rosto do modelo é liso: só raças mágicas/animais ganham olhos) — w, h: tamanho; th: afastamento do meio
function eyes(K, o = {}) {
  const H = hinfo(K), tag = fixTag(K, o.c ?? 0xffd060, o.m || K.MATS.glow, 2), th = o.th ?? 0.3;
  for (const s of [1, -1]) {
    const p = hp(K, H.eye + (o.dy ?? 0), s * th, o.off ?? 0.001), ry = s * th;
    if (o.socket) K.deco(ball(1, 8, 5), K.m4(p.clone().add(V3(0, 0, -0.002)), 0, ry, 0, V3(o.w * 1.6, o.h * 1.5, 0.006)), H.bone, fixTag(K, o.socket, K.MATS.cloth, 2));
    K.deco(ball(1, 8, 5), K.m4(p, 0, ry, s * (o.tilt ?? 0), V3(o.w, o.h, o.d ?? 0.008)), H.bone, tag);
    if (o.slit) K.deco(ball(1, 6, 4), K.m4(p.clone().add(V3(Math.sin(ry) * 0.006, 0, Math.cos(ry) * 0.006)), 0, ry, 0, V3(o.w * 0.22, o.h * 0.92, 0.004)), H.bone, fixTag(K, 0x101010, K.MATS.cloth, 2));
  }
}
// orelhas pontudas (elfo, orc, fada...): saem do lugar da orelha. dir para fora/cima/trás; face = frente
function pointyEar(K, s, len, w, dir, o = {}) {
  const H = hinfo(K), E = V3(H.hc.x + s * (H.ear.x - (o.inset ?? 0.022)), H.ear.mid + (o.dy ?? 0.008), H.ear.z + (o.dz ?? 0));
  const d = V3(s * dir[0], dir[1], dir[2]).normalize(), f = V3(s * (o.fx ?? 0.15), 0.1, 1);
  blade(K, E, d, f, len, w, o.d ?? 0.32, skinTag(K, 1, o.hide ?? 1), H.bone);
  blade(K, E.clone().addScaledVector(f.clone().normalize(), 0.006).addScaledVector(d, len * 0.08), d, f, len * 0.72, w * 0.58, 0.3, skinTag(K, o.inner ?? 0.78, o.hide ?? 1), H.bone);
}
// ponto da frente do rosto numa altura (com folga para fora)
const face = (K, y, th = 0, off = 0) => hp(K, y, th, off);

// ---- Humano: o modelo como é
// ---- Elfo: orelhas longas e finas
race('elfo', (K) => { for (const s of [1, -1]) pointyEar(K, s, 0.17, 0.048, [1, 0.62, -0.5]); });
// ---- Anão: barba cheia na cor do cabelo (com tranças e argolas de ouro), nariz grande e sobrancelhas grossas
race('anao', (K) => {
  const H = hinfo(K), t = hairTag(K, 0.95, 2), t2 = hairTag(K, 0.82, 2), tl = hairTag(K, 0.95, 0), gold = fixTag(K, GOLD, K.MATS.gold, 0);
  const line = lineFn([H.chin + 0.072, H.chin + 0.112, H.ear.y1 - 0.004, H.chin - 0.04, H.chin - 0.1]);
  K.shell({ mask: H.mask, cuts: [(x, y, z) => line(ang(x, z, H)) - 0.012 * tooth(ang(x, z, H), 26) - y, (x, y, z) => Math.cos(ang(x, z, H)) + 0.05], off: 0.02, relax: [6, 0.5], tag: t, rimTag: t2 });
  // bigode
  for (const s of [1, -1]) flatLock(K, face(K, H.chin + 0.078, s * 0.06, 0.016), face(K, H.chin + 0.03, s * 0.55, 0.03), V3(s * 0.25, 0, 1), 0.055, 0.018, t2, H.bone, 0.008);
  // mechas descendo do queixo e da mandíbula
  for (let i = 0; i < 9; i++) {
    const th = -1.15 + i * (2.3 / 8), c = Math.cos(th), p = face(K, H.chin + 0.03 + 0.02 * (1 - c), th, 0.004);
    blade(K, p, V3(Math.sin(th) * 0.25, -1, 0.3 + 0.25 * c), V3(Math.sin(th), 0, Math.cos(th)), 0.09 + 0.07 * c * c, 0.05, 0.45, i % 2 ? tl : hairTag(K, 0.86, 0), H.bone, 4);
  }
  // trança do meio, por cima do peito, com duas argolas
  const tm = K.mask([GR.torso, GR.neck]), fz = (y) => K.radiusAt(tm, V3(0, 0, K.L.tc.z), y, V3(0, 0, 1), 0.02) + K.L.tc.z;
  const p0 = face(K, H.chin + 0.015, 0, -0.005), pts = [p0];
  for (let i = 1; i <= 4; i++) { const y = p0.y - i * 0.05; pts.push(V3(H.hc.x, y, Math.max(p0.z + 0.01 * i, fz(y) + 0.035))); }
  braid(K, pts, pts.map((_, i) => 0.034 - i * 0.003), tl, H.bone);
  for (const i of [2, 4]) tie(K, pts[i].clone().add(V3(0, i === 4 ? -0.012 : 0.01, 0)), pts[i].clone().sub(pts[i - 1]), i === 4 ? 0.022 : 0.026, gold, H.bone);
  // nariz e sobrancelhas
  K.deco(ball(1, 7, 5), K.m4(face(K, H.chin + 0.098, 0, 0.012), 0, 0, 0, V3(0.03, 0.028, 0.034)), H.bone, skinTag(K, 0.97, 2));
  for (const s of [1, -1]) K.deco(ball(1, 6, 4), K.m4(face(K, H.eye + 0.03, s * 0.28, 0.006), 0, s * 0.28, s * 0.22, V3(0.052, 0.016, 0.018)), H.bone, t2);
});
// ---- Orc: presas, orelhas curtas e pontudas, testa pesada e queixo largo
race('orc', (K) => {
  const H = hinfo(K), tusk = fixTag(K, 0xefe4c8, K.MATS.bone, 2);
  for (const s of [1, -1]) {
    pointyEar(K, s, 0.095, 0.05, [1, 0.28, -0.32], { d: 0.36 });
    horn(K, face(K, H.chin + 0.035, s * 0.3, -0.004), V3(s * 0.22, 1, 0.35), V3(s * 0.05, 0, -0.45), 0.075, 0.017, tusk, H.bone, 2);
    K.deco(ball(1, 7, 4), K.m4(face(K, H.eye + 0.032, s * 0.27, -0.004), 0, s * 0.27, s * 0.12, V3(0.075, 0.022, 0.03)), H.bone, skinTag(K, 0.9, 2));
  }
  K.deco(ball(1, 8, 5), K.m4(face(K, H.chin + 0.025, 0, -0.03), 0, 0, 0, V3(0.11, 0.04, 0.06)), H.bone, skinTag(K, 0.95, 2));
});
// ---- Dracônico: chifres para trás, focinho, crista de espinhos, olhos de brasa, escamas e cauda grossa (sem cabelo)
race('draconico', (K) => {
  const H = hinfo(K), hornT = fixTag(K, 0xd8c8a2, K.MATS.horn, 1), spikeT = fixTag(K, 0xcbb894, K.MATS.horn, 0), sk2 = skinTag(K, 0.8, 2);
  for (const s of [1, -1]) {
    horn(K, surf(K, s * 0.62, 0.52, -0.012).p, V3(s * 0.3, 0.62, -0.9), V3(s * 0.05, -0.95, -0.25), 0.25, 0.034, hornT, H.bone, 4);
    horn(K, surf(K, s * 1.2, 0.98, -0.01).p, V3(s * 0.4, 0.05, -1), V3(0, -0.3, 0), 0.12, 0.02, hornT, H.bone, 3);
    for (let i = 0; i < 3; i++) K.deco(cyl(0.017, 0.017, 0.007, 6), K.aim(face(K, H.eye - 0.045 - i * 0.022, s * (0.78 + i * 0.12), 0.001), V3(Math.sin(s * (0.78 + i * 0.12)), 0, Math.cos(s * (0.78 + i * 0.12)))), H.bone, sk2);
  }
  // focinho com narinas
  const sn = face(K, H.chin + 0.052, 0, -0.012).add(V3(0, 0, 0.03));
  K.deco(ball(1, 8, 5), K.m4(sn, 0.12, 0, 0, V3(0.07, 0.045, 0.085)), H.bone, skinTag(K, 1, 2));
  K.deco(ball(1, 7, 4), K.m4(sn.clone().add(V3(0, 0.032, -0.025)), -0.3, 0, 0, V3(0.055, 0.03, 0.08)), H.bone, skinTag(K, 0.9, 2));
  K.deco(ball(1, 7, 4), K.m4(sn.clone().add(V3(0, -0.03, -0.01)), 0.1, 0, 0, V3(0.06, 0.022, 0.07)), H.bone, skinTag(K, 0.82, 2));
  for (const s of [1, -1]) K.deco(ball(0.01, 5, 4), K.m4(sn.clone().add(V3(s * 0.024, 0.026, 0.072))), H.bone, fixTag(K, 0x1a0a08, K.MATS.cloth, 2));
  eyes(K, { c: 0xff9a20, w: 0.026, h: 0.012, th: 0.3, tilt: 0.25, slit: true });
  // crista do meio da testa até a nuca
  for (let i = 0; i < 8; i++) {
    const u = -0.35 + i * 0.27, th = u < 0 ? 0 : PI, phi = Math.abs(u), { p, d } = surf(K, th, phi, -0.006);
    blade(K, p, d.clone().add(V3(0, 0.1, -0.7)), V3(1, 0, 0), 0.05 + 0.025 * Math.sin((i / 7) * PI), 0.024, 0.35, fixTag(K, 0xd8c8a2, K.MATS.horn, 1), H.bone, 4);
  }
  // espinhos nas costas
  for (let i = 0; i < 4; i++) { const pt = bodyPoint(K, [GR.torso, GR.neck], K.L.chest + 0.06 - i * 0.075, PI); if (pt) blade(K, pt.p.clone().addScaledVector(pt.n, -0.005), pt.n.clone().add(V3(0, 0.55, 0)), V3(1, 0, 0), 0.07 - i * 0.008, 0.028, 0.35, spikeT, () => pt.sk, 4); }
  const T = tail(K, [[0, 0, -0.01], [0, -0.07, -0.12], [0, -0.22, -0.26], [0, -0.42, -0.4], [0, -0.6, -0.58], [0, -0.7, -0.8]], [0.07, 0.062, 0.05, 0.036, 0.024, 0.01], skinTag(K, 1, 0), { amp: 0.16, speed: 1.6, droop: 0.1 });
  for (let i = 1; i < 5; i++) { const a = T.pts[i], b = T.pts[i + 1], d = b.clone().sub(a).normalize(), r = [0.062, 0.05, 0.036, 0.024][i - 1]; const p = a.clone().add(V3(0, r * 0.8, 0)); blade(K, p, V3(0, 1, 0).addScaledVector(d, 0.9), V3(1, 0, 0), 0.05 - i * 0.006, 0.022, 0.35, spikeT, T.sk, 4); }
}, { noHair: true });
// ---- Felídeo: orelhas de gato no alto da cabeça, focinho com bigodes, olhos de fenda e cauda comprida
race('felideo', (K) => {
  const H = hinfo(K), pink = fixTag(K, 0xf2a3b3, K.MATS.skin, 1), wh = fixTag(K, 0xf3efe6, K.MATS.bone, 2);
  for (const s of [1, -1]) {
    const { p, d } = surf(K, s * 0.72, 0.6, -0.012), dir = d.clone().add(V3(0, 0.7, 0)).normalize();
    blade(K, p, dir, V3(s * 0.2, 0, 1), 0.12, 0.062, 0.42, skinTag(K, 1, 1), H.bone, 4);
    blade(K, p.clone().add(V3(0, 0.006, 0.012)), dir, V3(s * 0.2, 0, 1), 0.085, 0.038, 0.35, pink, H.bone, 4);
    blade(K, p.clone().addScaledVector(dir, 0.085), dir, V3(s * 0.2, 0, 1), 0.035, 0.022, 0.5, skinTag(K, 0.55, 1), H.bone, 4);
    // bochechas do focinho e bigodes
    const c = face(K, H.chin + 0.052, s * 0.13, -0.008);
    K.deco(ball(1, 7, 5), K.m4(c, 0, s * 0.13, 0, V3(0.036, 0.028, 0.026)), H.bone, skinTag(K, 1.12, 2));
    for (let k = 0; k < 3; k++) K.deco(cyl(0.0022, 0.0012, 0.12, 3), K.aim(c.clone().add(V3(s * 0.065, 0.006 - k * 0.008, 0.012)), V3(s, 0.12 - k * 0.12, 0.25)), H.bone, wh);
  }
  K.deco(cone(0.016, 0.016, 3), K.m4(face(K, H.chin + 0.078, 0, 0.012), 0, 0, PI), H.bone, fixTag(K, 0xd77a8a, K.MATS.skin, 2));
  eyes(K, { c: 0xc8f060, w: 0.024, h: 0.028, th: 0.3, slit: true });
  tail(K, [[0, 0, -0.01], [0, -0.06, -0.08], [0, -0.16, -0.18], [0, -0.22, -0.32], [0, -0.17, -0.46], [0, -0.05, -0.54], [0, 0.09, -0.56]], [0.03, 0.028, 0.026, 0.024, 0.022, 0.02, 0.016], skinTag(K, 1, 0), { amp: 0.25, speed: 2.2, curl: 0.12 });
});
// ---- Feérico: asas de vidro que batem, antenas com pontas que brilham, olhos de luz e sardas brilhantes
race('feerico', (K) => {
  const H = hinfo(K), glow = fixTag(K, 0xfff2a8, K.MATS.glow, 1), wing = glassTag(K, 0xa8f0ff), vein = fixTag(K, 0xd8fcff, K.MATS.glow, 0);
  for (const s of [1, -1]) {
    const { p, d } = surf(K, s * 0.3, 0.36, -0.006), pts = [p, p.clone().addScaledVector(d, 0.04).add(V3(s * 0.015, 0.03, 0.015)), p.clone().addScaledVector(d, 0.065).add(V3(s * 0.045, 0.07, 0.0)), p.clone().addScaledVector(d, 0.075).add(V3(s * 0.08, 0.095, -0.03))];
    tube(K, pts, [0.008, 0.007, 0.006, 0.005], fixTag(K, 0x6a5a86, K.MATS.cloth, 1), H.bone, 4);
    K.deco(ball(0.018, 6, 5), K.m4(pts[3]), H.bone, glow);
    // asas (um osso para cada lado, preso às costas)
    const pt = bodyPoint(K, [GR.torso], K.L.chest + 0.03, PI + s * 0.22), root = pt ? pt.p.clone().add(V3(0, 0, -0.012)) : V3(s * 0.04, K.L.chest, -0.15);
    const b = K.rig('wing' + (s > 0 ? 'L' : 'R'), 'Spine2', root, { kind: 'wing', s, amp: 0.32, rate: 4.2 });
    const up1 = V3(s * 1, 0.85, -0.42).normalize(), lo1 = V3(s * 0.95, -0.55, -0.4).normalize(), upv = V3(-s * 0.4, 1, 0), lov = V3(s * 0.4, 1, 0);
    sheet(K, root, up1, upv, drop(0.42, 0.13, 14, 0.55, 0.75), wing, b);
    sheet(K, root, lo1, lov, drop(0.27, 0.085, 12, 0.5, 0.9), wing, b);
    for (const [dir, up, len] of [[up1, upv, 0.38], [lo1, lov, 0.24]]) for (const k of [-0.25, 0.25]) {
      const U = dir, V = up.clone().addScaledVector(U, -up.dot(U)).normalize(), e = root.clone().addScaledVector(U, len).addScaledVector(V, k * len * 0.35);
      tube(K, [root, root.clone().lerp(e, 0.5).addScaledVector(V, k * 0.02), e], [0.004, 0.0035, 0.002], vein, b, 3);
    }
  }
  eyes(K, { c: 0xb8f4ff, w: 0.022, h: 0.026, th: 0.29 });
  const fr = fixTag(K, 0xffe9a8, K.MATS.glow, 2);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) K.deco(ball(0.0055, 4, 3), K.m4(face(K, H.eye - 0.04 - (i % 2) * 0.012, s * (0.38 + i * 0.07), 0.002)), H.bone, fr);
});
// ---- Errante: olhos que brilham em órbitas escuras, rachaduras de luz e três órbitas girando em volta
race('errante', (K) => {
  const H = hinfo(K), glow = fixTag(K, 0x9fe8ff, K.MATS.glow, 2), orbT = fixTag(K, 0xb8f0ff, K.MATS.glow, 0);
  eyes(K, { c: 0xbff4ff, w: 0.022, h: 0.02, th: 0.3, socket: 0x1a1a24 });
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) {
    const a = face(K, H.eye - 0.035 - i * 0.03, s * (0.42 + i * 0.1), 0.0015), b2 = face(K, H.eye - 0.075 - i * 0.03, s * (0.5 + i * 0.12), 0.0015);
    tube(K, [a, a.clone().lerp(b2, 0.5).add(V3(s * 0.006, 0, 0)), b2], [0.0035, 0.003, 0.0015], glow, H.bone, 3);
  }
  const c = V3(0, K.L.chest - 0.02, K.bp.Spine1.z), b = K.rig('orbits', 'Spine1', c, { kind: 'spin', rate: 1.3 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, p = c.clone().add(V3(Math.sin(a) * 0.36, 0.06 * Math.sin(a * 2 + 1), Math.cos(a) * 0.36)); K.deco(ball(0.03, 7, 5), K.m4(p), b, orbT); K.deco(ball(0.016, 5, 4), K.m4(p.clone().add(V3(0, 0, 0))), b, fixTag(K, 0xffffff, K.MATS.glow, 0)); }
});
// ---- Tritão: orelhas de barbatana, guelras no pescoço, barbatanas nos antebraços e escamas no rosto
race('tritao', (K) => {
  const H = hinfo(K), web = glassTag(K, 0xe8ffff, 1, 1), web0 = glassTag(K, 0xe8ffff, 1, 0), rib = skinTag(K, 0.7, 1), rib0 = skinTag(K, 0.7, 0), sc = skinTag(K, 1.2, 2);
  for (const s of [1, -1]) {
    const E = V3(H.hc.x + s * (H.ear.x - 0.025), H.ear.mid + 0.01, H.ear.z - 0.005), dir = V3(s * 0.75, 0.35, -0.6).normalize(), up = V3(0, 1, 0.2);
    const fin = [[0, 0], [0.025, -0.045], [0.13, -0.04], [0.17, 0.015], [0.155, 0.065], [0.09, 0.11], [0.025, 0.065]];
    sheet(K, E, dir, up, fin, web, H.bone);
    for (const [u, v] of fin.slice(2, 6)) {
      const U = dir, V = up.clone().addScaledVector(U, -up.dot(U)).normalize(), e = E.clone().addScaledVector(U, u).addScaledVector(V, v);
      tube(K, [E.clone().addScaledVector(U, 0.01), e], [0.006, 0.003], rib, H.bone, 4);
    }
    // guelras
    for (let i = 0; i < 3; i++) { const pt = bodyPoint(K, [GR.neck, GR.head], K.L.neck + 0.035 - i * 0.012, s * 1.35, 0.01); if (pt) K.deco(box(0.004, 0.006, 0.045), frame(pt.p.clone().addScaledVector(pt.n, 0.002), V3(0, 0, 1), pt.n), () => pt.sk, fixTag(K, 0x2a1a2a, K.MATS.cloth, 0)); }
    // barbatana no antebraço (de fora)
    const a = limbPoint(K, 'fore', s, 0.3, PI / 2 + 0.6, [GR.farm]), z = limbPoint(K, 'fore', s, 0.75, PI / 2 + 0.6, [GR.farm]);
    if (a && z) {
      const dir2 = z.p.clone().sub(a.p).normalize(), out = a.n.clone();
      sheet(K, a.p.clone().addScaledVector(out, -0.004), dir2, out, [[0, 0], [0.02, 0.05], [0.09, 0.075], [0.14, 0.035], [0.15, 0]], web0, (p) => (p.distanceTo(a.p) < p.distanceTo(z.p) ? a.sk : z.sk));
      for (const u of [0.04, 0.09, 0.13]) { const e = a.p.clone().addScaledVector(dir2, u).addScaledVector(out, u < 0.1 ? 0.06 : 0.03); tube(K, [a.p.clone().addScaledVector(dir2, u * 0.6), e], [0.004, 0.002], rib0, (p) => (p.distanceTo(a.p) < p.distanceTo(z.p) ? a.sk : z.sk), 3); }
    }
    for (let i = 0; i < 4; i++) K.deco(cyl(0.012, 0.012, 0.005, 6), K.aim(face(K, H.eye - 0.03 - (i % 2) * 0.02, s * (0.72 + i * 0.09), 0.001), V3(Math.sin(s * (0.72 + i * 0.09)), 0, Math.cos(s * (0.72 + i * 0.09)))), H.bone, sc);
  }
  eyes(K, { c: 0x7ff6e0, w: 0.02, h: 0.024, th: 0.3 });
});
// ---- Pétreo: pedras e cristais nos ombros e nas costas, placas nos antebraços e rachaduras que brilham
race('petreo', (K) => {
  const H = hinfo(K), st = skinTag(K, 0.82, 0), st2 = skinTag(K, 0.68, 0), cr = fixTag(K, 0x8fe3ff, K.MATS.crystal, 0), crack = fixTag(K, 0xffa040, K.MATS.glow, 2), R = rnd(77);
  for (const s of [1, -1]) {
    const S = K.ax[s].arm, sh = (o) => { const pt = bodyPoint(K, [GR.uarm, GR.torso, GR.neck], S.y + 0.05 + o[1], s * o[0], 0.02, V3(S.x * 0.5, 0, S.z)); return pt; };
    for (const o of [[1.35, 0.02], [1.0, 0.03], [1.75, 0.0], [1.3, -0.04]]) { const pt = sh(o); if (pt) K.deco(rock(0.05 + R() * 0.02), K.m4(pt.p.clone().addScaledVector(pt.n, 0.01), R() * 3, R() * 3, R() * 3, V3(1, 0.8, 1)), () => pt.sk, R() > 0.5 ? st : st2); }
    for (const o of [[1.2, 0.07], [1.55, 0.05]]) { const pt = sh(o); if (pt) { const g = gem(1); K.deco(g, frame(pt.p.clone().addScaledVector(pt.n, 0.03), pt.n.clone().add(V3(s * 0.2, 0.9, 0)), V3(0, 0, 1), [0.025, 0.07, 0.025]), () => pt.sk, cr); } }
    for (const t of [0.35, 0.7]) { const pt = limbPoint(K, 'fore', s, t, PI / 2 + 0.3, [GR.farm]); if (pt) K.deco(rock(0.032), K.m4(pt.p.clone().addScaledVector(pt.n, 0.008), R() * 3, R() * 3, R() * 3, V3(1, 0.6, 1)), () => pt.sk, st); }
    // rachaduras de luz no rosto
    const a = face(K, H.eye + 0.02, s * 0.5, 0.0015), b = face(K, H.eye - 0.03, s * 0.62, 0.0015), c = face(K, H.eye - 0.07, s * 0.55, 0.0015);
    tube(K, [a, b, c], [0.0035, 0.004, 0.0015], crack, H.bone, 3);
    // pedrinhas na testa
    for (let i = 0; i < 2; i++) K.deco(rock(0.018), K.m4(face(K, H.eye + 0.04, s * (0.22 + i * 0.18), -0.004), R() * 3, R() * 3, R() * 3, V3(1, 0.55, 0.7)), H.bone, skinTag(K, 0.75, 2));
  }
  for (let i = 0; i < 3; i++) { const pt = bodyPoint(K, [GR.torso], K.L.chest + 0.02 - i * 0.07, PI + (i - 1) * 0.35); if (pt) K.deco(gem(1), frame(pt.p.clone().addScaledVector(pt.n, 0.02), pt.n.clone().add(V3(0, 0.7, 0)), V3(1, 0, 0), [0.022, 0.06 - i * 0.008, 0.022]), () => pt.sk, cr); }
  eyes(K, { c: 0xffb050, w: 0.018, h: 0.014, th: 0.3 });
});
// ---- Silvano: galhos como chifres, com folhas e flores; casca de árvore nos antebraços e no rosto
race('silvano', (K) => {
  const H = hinfo(K), wood = fixTag(K, 0x6b4a2b, K.MATS.wood, 1), leaf = fixTag(K, 0x5fae4a, K.MATS.cloth, 1), leaf2 = fixTag(K, 0x87c45a, K.MATS.cloth, 1);
  const bark = skinTag(K, 0.7, 0), bark2 = skinTag(K, 0.7, 2), petal = fixTag(K, 0xffb3d1, K.MATS.cloth, 1), mid = fixTag(K, 0xffe066, K.MATS.cloth, 1);
  const leafAt = (p, dir, tg, l = 0.05) => { const g = ball(1, 5, 3); K.deco(g, frame(p.clone().addScaledVector(dir, l * 0.5), dir, V3(0, 1, 0.3), [l * 0.42, l * 0.55, l * 0.12]), H.bone, tg); };
  for (const s of [1, -1]) {
    const p0 = surf(K, s * 0.55, 0.45, -0.012).p, d0 = V3(s * 0.45, 1, -0.2).normalize(), l0 = 0.14, p1 = p0.clone().addScaledVector(d0, l0);
    horn(K, p0, d0, V3(s * 0.35, 0, -0.1), l0, 0.02, wood, H.bone, 2);
    const brs = [[V3(s * 0.9, 0.55, 0.1), 0.09], [V3(s * 0.1, 1, -0.35), 0.1], [V3(s * 0.75, 0.35, -0.5), 0.07]];
    for (const [d, l] of brs) {
      horn(K, p1, d, V3(0, 0.2, 0), l, 0.012, wood, H.bone, 2);
      const tip = p1.clone().addScaledVector(d.clone().normalize(), l);
      leafAt(tip, d.clone().add(V3(0, 0.3, 0)).normalize(), leaf, 0.06); leafAt(tip.clone().addScaledVector(d.clone().normalize(), -l * 0.4), V3(s, -0.2, 0.3).normalize(), leaf2, 0.045);
    }
    flower(K, p0.clone().addScaledVector(d0, l0 * 0.55).add(V3(0, 0, 0.012)), V3(s * 0.3, 0.2, 1), 0.014, petal, mid, H.bone);
    // casca: placas nos antebraços e nas maçãs do rosto
    for (const t of [0.3, 0.55, 0.8]) { const pt = limbPoint(K, 'fore', s, t, PI / 2 + 0.2 * t, [GR.farm]); if (pt) K.deco(box(1, 1, 1), frame(pt.p.clone().addScaledVector(pt.n, 0.004), pt.dir, pt.n, [0.035, 0.06, 0.012]), () => pt.sk, bark); }
    for (let i = 0; i < 2; i++) K.deco(box(1, 1, 1), frame(face(K, H.eye - 0.045 - i * 0.025, s * (0.62 + i * 0.12), 0.002), V3(0, 1, 0), V3(Math.sin(s * 0.7), 0, Math.cos(s * 0.7)), [0.03, 0.022, 0.006]), H.bone, bark2);
  }
  eyes(K, { c: 0xb8ff8a, w: 0.018, h: 0.022, th: 0.3 });
});
// ---- Celestino: auréola de luz, pequenas asas de penas brancas e olhos dourados
race('celestino', (K) => {
  const H = hinfo(K), halo = fixTag(K, 0xffe9a0, K.MATS.glow, 0), fe = fixTag(K, 0xf6f3ec, K.MATS.cloth, 0), fe2 = fixTag(K, 0xe2ddd0, K.MATS.cloth, 0);
  const g = ring(0.12, 0.011, 20); K.deco(g, K.m4(V3(H.hc.x, H.top + 0.095, H.cz - 0.02), PI / 2 - 0.25, 0, 0), H.bone, halo);
  for (const s of [1, -1]) {
    const pt = bodyPoint(K, [GR.torso], K.L.chest + 0.04, PI + s * 0.25), root = pt ? pt.p.clone().add(V3(0, 0, -0.008)) : V3(s * 0.05, K.L.chest, -0.15);
    const b = K.rig('wing' + (s > 0 ? 'L' : 'R'), 'Spine2', root, { kind: 'wing', s, amp: 0.16, rate: 2.2 });
    const base = V3(s * 0.75, 0.75, -0.55).normalize(), face0 = V3(0, 0, -1);
    // "braço" da asa e penas em leque
    const arm = [root, root.clone().addScaledVector(base, 0.12), root.clone().addScaledVector(base, 0.24).add(V3(s * 0.02, -0.02, 0))];
    tube(K, arm, [0.03, 0.026, 0.016], fe, b, 6);
    for (let i = 0; i < 7; i++) {
      const u = i / 6, p = arm[0].clone().lerp(arm[2], 0.25 + u * 0.75), d = V3(s * (0.25 + 0.6 * u), -1 + u * 0.75, -0.45).normalize();
      blade(K, p, d, face0, 0.13 + 0.12 * u, 0.034, 0.22, i % 2 ? fe : fe2, b, 4);
    }
    for (let i = 0; i < 4; i++) { const u = i / 3, p = arm[0].clone().lerp(arm[2], 0.15 + u * 0.75); blade(K, p, V3(s * (0.3 + 0.5 * u), -0.7, -0.4), face0, 0.08, 0.03, 0.25, fe2, b, 4); }
  }
  eyes(K, { c: 0xffe08a, w: 0.02, h: 0.022, th: 0.3 });
});
// ---- Infernal: chifres curvos, cauda fina com ponta de espada e olhos em brasa
race('infernal', (K) => {
  const H = hinfo(K), hornT = fixTag(K, 0x2a1a1e, K.MATS.horn, 1), tipT = fixTag(K, 0x2a1a1e, K.MATS.horn, 0);
  for (const s of [1, -1]) horn(K, surf(K, s * 0.45, 0.45, -0.012).p, V3(s * 0.3, 1, 0.45), V3(s * 0.1, -0.7, -2.1), 0.15, 0.034, hornT, H.bone, 4);
  eyes(K, { c: 0xff5a2a, w: 0.024, h: 0.012, th: 0.3, tilt: -0.3 });
  const T = tail(K, [[0, 0, -0.01], [0, -0.08, -0.1], [0, -0.24, -0.2], [0, -0.42, -0.26], [0, -0.52, -0.4], [0, -0.48, -0.56], [0, -0.38, -0.64]], [0.022, 0.02, 0.018, 0.016, 0.014, 0.012, 0.01], skinTag(K, 1, 0), { amp: 0.3, speed: 2.4, curl: 0.06 });
  const e = T.pts[T.pts.length - 1], d = e.clone().sub(T.pts[T.pts.length - 2]).normalize();
  K.deco(gem(1), frame(e.clone().addScaledVector(d, 0.03), d, V3(1, 0, 0), [0.035, 0.05, 0.008]), T.sk, tipT);
});
// ---- Taurino: chifres grandes para a frente, orelhas de lado, focinho largo com argola e cauda com tufo
race('taurino', (K) => {
  const H = hinfo(K), hornT = fixTag(K, 0xe8dcbc, K.MATS.horn, 1), gold = fixTag(K, GOLD, K.MATS.gold, 2);
  for (const s of [1, -1]) {
    horn(K, surf(K, s * 1.05, 0.55, -0.015).p, V3(s * 1, 0.12, 0.1), V3(-s * 0.6, 0.9, 0.95), 0.235, 0.04, hornT, H.bone, 5);
    const E = V3(H.hc.x + s * (H.ear.x - 0.02), H.ear.y1 + 0.01, H.ear.z);
    blade(K, E, V3(s * 1, -0.2, -0.15), V3(0, 0.3, 1), 0.09, 0.04, 0.3, skinTag(K, 1, 1), H.bone, 6);
  }
  const m = face(K, H.chin + 0.05, 0, -0.03).add(V3(0, 0, 0.03));
  K.deco(ball(1, 8, 5), K.m4(m, 0, 0, 0, V3(0.1, 0.06, 0.07)), H.bone, skinTag(K, 1.15, 2));
  for (const s of [1, -1]) K.deco(ball(0.012, 5, 4), K.m4(m.clone().add(V3(s * 0.035, 0.012, 0.065))), H.bone, fixTag(K, 0x2a1a14, K.MATS.cloth, 2));
  K.deco(ring(0.022, 0.0045, 10), K.m4(m.clone().add(V3(0, -0.026, 0.066))), H.bone, gold);
  const T = tail(K, [[0, 0, -0.01], [0, -0.03, -0.1], [0, -0.14, -0.19], [0, -0.3, -0.23], [0, -0.46, -0.24]], [0.024, 0.021, 0.019, 0.017, 0.015], skinTag(K, 1, 0), { amp: 0.18, speed: 1.4 });
  const e = T.pts[T.pts.length - 1], tuft = hairTag(K, 0.9, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; blade(K, e.clone().add(V3(0, 0.02, 0)), V3(Math.sin(a) * 0.35, -1, Math.cos(a) * 0.35), V3(Math.sin(a), 0, Math.cos(a)), 0.08, 0.022, 0.5, tuft, T.sk, 4); }
});
// ---- Corvino: cabeça de penas (cor do cabelo), crista, bico, olhinhos e cauda de penas (sem cabelo)
race('corvino', (K) => {
  const H = hinfo(K), beak = fixTag(K, 0x2c2a30, K.MATS.horn, 2), t = hairTag(K, 1, 1), t2 = hairTag(K, 0.8, 1), tl = hairTag(K, 0.9, 0);
  scalp(K, { line: [H.eye + 0.05, H.eye + 0.03, H.ear.y0 - 0.02, H.chin + 0.01, H.chin - 0.01], zig: [0.026, 20], ridge: [0.006, 20], off: 0.014, shade: 0.9, hang: true });
  for (let i = 0; i < 5; i++) { const u = 0.5 - i * 0.22, { p, d } = surf(K, u >= 0 ? 0 : PI, Math.abs(u), -0.005); blade(K, p, d.clone().add(V3(0, 0.25, -1.1)), V3(1, 0, 0), 0.1 + 0.012 * i, 0.028, 0.3, i % 2 ? t : t2, H.bone, 4); }
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const { p, d } = surf(K, s * (1.6 + i * 0.3), 1.35 + i * 0.1, -0.004); blade(K, p, d.clone().add(V3(0, -0.6, -0.6)), d, 0.08, 0.026, 0.3, t2, H.bone, 4); }
  const bp = face(K, H.eye - 0.035, 0, -0.014);
  blade(K, bp, V3(0, -0.14, 1), V3(0, 1, 0), 0.13, 0.042, 0.8, beak, H.bone, 4);
  blade(K, bp.clone().add(V3(0, -0.02, -0.004)), V3(0, -0.4, 1), V3(0, 1, 0), 0.08, 0.03, 0.7, fixTag(K, 0x3a3640, K.MATS.horn, 2), H.bone, 4);
  eyes(K, { c: 0xffc23a, w: 0.021, h: 0.021, th: 0.34, dy: 0.008 });
  for (const s of [1, -1]) K.deco(ball(1, 6, 4), K.m4(face(K, H.eye + 0.008, s * 0.34, 0.006), 0, s * 0.34, 0, V3(0.009, 0.011, 0.004)), H.bone, fixTag(K, 0x0c0c10, K.MATS.cloth, 2));
  const r0 = tailRoot(K), b = K.rig('tail0', 'Hips', r0, { kind: 'tail', i: 0, n: 1, amp: 0.1, speed: 1.6 });
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.2; blade(K, r0.clone().add(V3(Math.sin(a) * 0.03, 0.01, -0.02)), V3(Math.sin(a) * 0.6, -0.5, -0.8), V3(0, 0.35, -1), 0.25 - Math.abs(i - 3) * 0.02, 0.05, 0.2, i % 2 ? tl : hairTag(K, 0.78, 0), b, 4); }
}, { noHair: true });
export const raceNoHair = (id) => !!RACE[id]?.noHair;
// estilos de capacete em faixa que ficam por cima do cabelo (recebem a grossura do penteado)
export const PAD_STYLES = new Set(['circlet', 'flowers', 'bonecrown', 'flamecrown', 'antlers', 'spikes', 'phones']);
export { cyl, ball };
