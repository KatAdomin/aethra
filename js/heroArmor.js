// heroArmor.js — 4.12: armaduras moldadas no corpo do personagem (feminino e masculino).
// Cada peça é montada a partir da própria malha do corpo: um "recorte" da pele (capacete na cabeça, peitoral no
// tronco, luvas nas mãos...) inflado um pouco para fora, alisado e com borda grossa, preso aos MESMOS ossos com os
// MESMOS pesos do corpo. Por isso encaixa nos dois corpos e acompanha todas as animações sem atravessar a pele.
// Enfeites (cristas, chifres, fivelas, flores...) são peças pequenas presas a um osso.
// As formas de cada estilo ficam em js/content/heroArmorStyles.js.
import * as THREE from './lib/three.module.min.js';
import { readBody, G } from './heroBody.js';
import { EMesh, ArmorGeo, topSkin, rigidSkin, decimate } from './heroMesh.js';
import { armorStyle, buildArmorStyle } from './content/heroArmorStyles.js';
import { buildLook, hairPad, raceNoHair, PAD_STYLES } from './content/heroLookStyles.js';

export const ARMOR_SLOTS = ['helmet', 'armor', 'gloves', 'legs', 'boots'];
export const LOOK_SLOTS = ['hair', 'race']; // 4.13: cabelo e partes da raça (ver o fim do arquivo)

// ---------------------------------------------------------------- material único (cor, metal e brilho vêm de cada ponto)
let MAT = null;
export function armorMaterial() {
  if (MAT) return MAT;
  MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  MAT.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMat;\nvarying vec3 vMat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMat;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vMat.y;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMat.x;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vMat.z;');
  };
  MAT.customProgramCacheKey = () => 'heroArmor412';
  return MAT;
}
// tipos de material: [metalicidade, aspereza, brilho próprio]
export const MATS = {
  cloth: [0, 0.92, 0], leather: [0.05, 0.72, 0], fur: [0, 1, 0], wood: [0, 0.85, 0], bone: [0.05, 0.6, 0],
  metal: [0.55, 0.38, 0], dark: [0.4, 0.5, 0], gold: [0.65, 0.3, 0.05], crystal: [0.2, 0.2, 0.35], glow: [0, 0.5, 1.1], shell: [0.15, 0.45, 0],
  // 4.13: cabelo (um pouco de brilho), pele das partes de raça (igual à do corpo), chifre/bico
  hair: [0.02, 0.62, 0], skin: [0, 0.85, 0], horn: [0.05, 0.5, 0],
};

// ---------------------------------------------------------------- leitura do corpo para montar peças
const CTX = new WeakMap();
function bodyCtx(mesh) {
  const g = mesh.geometry; if (CTX.has(g)) return CTX.get(g);
  const B = readBody(mesh), n = B.n, P = B.P;
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const sk = new Array(n);
  for (let i = 0; i < n; i++) {
    const m = new Map(); for (const c of ['getX', 'getY', 'getZ', 'getW']) { const w = sw[c](i); if (w > 0) m.set(si[c](i), (m.get(si[c](i)) || 0) + w); }
    sk[i] = topSkin(m);
  }
  const names = mesh.skeleton.bones.map((b) => b.name.replace(/^mixamorig:?/, ''));
  const tris = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i);
  const px = new Float32Array(n * 3); for (let i = 0; i < n; i++) { px[i * 3] = P.getX(i); px[i * 3 + 1] = P.getY(i); px[i * 3 + 2] = P.getZ(i); }
  const V = (x, y, z) => new THREE.Vector3(x, y, z), bp = B.bp, L = B.L;
  // pontas das mãos e dos pés (o esqueleto feminino não tem ossos de dedo)
  const tip = (grp, side, from, dir) => { let best = 0, pt = from.clone(); for (let i = 0; i < n; i++) { if (B.grp[i] !== grp || (px[i * 3] >= 0 ? 1 : -1) !== side) continue; const d = (px[i * 3] - from.x) * dir.x + (px[i * 3 + 1] - from.y) * dir.y + (px[i * 3 + 2] - from.z) * dir.z; if (d > best) { best = d; pt = V(px[i * 3], px[i * 3 + 1], px[i * 3 + 2]); } } return { d: best, p: pt }; };
  const ax = {};
  for (const [S, s] of [['Left', 1], ['Right', -1]]) {
    const arm = bp[S + 'Arm'], fore = bp[S + 'ForeArm'], hand = bp[S + 'Hand'], up = bp[S + 'UpLeg'], knee = bp[S + 'Leg'], foot = bp[S + 'Foot'], toe = bp[S + 'ToeBase'];
    const fdir = hand.clone().sub(fore).normalize(), ht = tip(G.hand, s, hand, fdir);
    const tdir = toe.clone().sub(foot); tdir.y = 0; tdir.normalize(); const ft = tip(G.foot, s, foot, tdir);
    ax[s] = { arm, fore, hand, handEnd: hand.clone().addScaledVector(fdir, ht.d), up, knee, foot, toe, toeEnd: ft.p, shoulder: bp[S + 'Shoulder'] };
  }
  // normais bem suaves para inflar as peças: o corpo é low-poly e a normal muda muito de um canto para o outro;
  // inflar 3-4 cm por essas normais deixaria as bordas em zigue-zague. Média com os vizinhos (mesmo lado da pele) algumas vezes.
  const cid = new Int32Array(n), wmap = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(px[i * 3] * 2e4) + ',' + Math.round(px[i * 3 + 1] * 2e4) + ',' + Math.round(px[i * 3 + 2] * 2e4); let c = wmap.get(k); if (c === undefined) wmap.set(k, (c = i)); cid[i] = c; }
  const nb = new Map(); for (let f = 0; f < tris.length; f += 3) for (let e = 0; e < 3; e++) { const a = cid[tris[f + e]], b = cid[tris[f + ((e + 1) % 3)]]; if (a === b) continue; (nb.get(a) || nb.set(a, new Set()).get(a)).add(b); (nb.get(b) || nb.set(b, new Set()).get(b)).add(a); }
  let ns = Float32Array.from(B.nrm);
  for (let it = 0; it < 6; it++) {
    const nx = Float32Array.from(ns);
    for (const [c, set] of nb) {
      let x = ns[c * 3] * 2, y = ns[c * 3 + 1] * 2, z = ns[c * 3 + 2] * 2;
      for (const o of set) { const d = ns[c * 3] * ns[o * 3] + ns[c * 3 + 1] * ns[o * 3 + 1] + ns[c * 3 + 2] * ns[o * 3 + 2]; if (d > 0.2) { x += ns[o * 3]; y += ns[o * 3 + 1]; z += ns[o * 3 + 2]; } }
      const l = Math.hypot(x, y, z) || 1; nx[c * 3] = x / l; nx[c * 3 + 1] = y / l; nx[c * 3 + 2] = z / l;
    }
    ns = nx;
  }
  for (let i = 0; i < n; i++) { const c = cid[i]; ns[i * 3] = ns[c * 3]; ns[i * 3 + 1] = ns[c * 3 + 1]; ns[i * 3 + 2] = ns[c * 3 + 2]; }
  const C = { mesh, B, L, bp, n, px, nrm: ns, nrm0: B.nrm, grp: B.grp, sk, names, tris, ax, bone: (nm) => names.indexOf(nm) };
  // versão simplificada da pele só para moldar as cascas (erro máx. ~3 mm): as peças ficam 2-3x mais leves
  const t0 = performance.now();
  C.trisLow = decimate(px, tris, cid, (i) => sk[i], B.grp, { maxErr: 0.0035, keep: 0.2 });
  C.lowMs = Math.round(performance.now() - t0);
  CTX.set(g, C); return C;
}

// ---------------------------------------------------------------- ferramentas para desenhar uma peça
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function makeKit(C, it) {
  const parts = [], looks = new Map();
  const color = (c) => (c instanceof THREE.Color ? c.clone() : new THREE.Color(c ?? 0xcccccc));
  const K = {
    C, L: C.L, bp: C.bp, ax: C.ax, it, parts, V3, THREE, MATS, G, meta: {},
    c1: color(it.color ?? 0x9a8a7a), c2: color(it.color2 ?? 0xe2b33b), glow: it.glowColor != null ? color(it.glowColor) : null,
    color,
    // tom mais escuro (k < 1) ou mais claro (k > 1)
    tone(c, k) { const o = color(c); if (k <= 1) return o.multiplyScalar(k); return o.lerp(new THREE.Color(1, 1, 1), Math.min(1, k - 1)); },
    // rótulo de aparência (cor + material + facetado). sg separa grupos de normais suaves
    // tint (4.13, cabelos e raças): [peso da cor da pele, peso da cor do cabelo, some debaixo de capacete fechado];
    // a cor final da parte tingida = cor do ponto (um cinza: 1 = a cor escolhida, menos = mais escura) × cor escolhida
    look(c, m = MATS.cloth, flat = false, sg = 1, tint = null) {
      const col = color(c), key = col.getHexString() + m.join(',') + flat + sg + (tint ? '|' + tint.join(',') : '');
      let L = looks.get(key); if (!L) { L = { id: looks.size, col, m, flat, sg, tint }; looks.set(key, L); }
      return L;
    },
    // peças grandes (casca, saia, cúpula) sempre com sombreado liso: facetado custaria 3 pontos por triângulo
    // (4.13: cabelo "facetado" de propósito — t.facet — continua facetado)
    smooth(t) { return t && t.flat && !t.facet ? t.sm || (t.sm = K.look(t.col, t.m, false, t.sg || 1, t.tint)) : t; },
    rimOf(tag) { if (!tag.rim) { tag.rim = K.look(tag.col.clone().multiplyScalar(0.72), tag.m, tag.flat, tag.flat ? 0 : 7, tag.tint); if (tag.facet) tag.rim.facet = true; } return tag.rim; },
    bone: (nm) => Math.max(0, C.bone(nm)),
    sideOf: (i) => (C.px[i * 3] >= 0 ? 1 : -1),
    // máscaras de vértices do corpo
    mask(groups, side = 0) { const gs = new Set(groups), f = (i) => gs.has(C.grp[i]) && (!side || K.sideOf(i) === side); f.key = [...gs].sort().join(',') + '|' + side; return f; },
    // raio contra a pele: ponto mais de fora onde o raio (origem o, direção d) cruza os triângulos da máscara.
    // devolve { p, n (normal da pele), sk (pesos), d (distância) } ou null
    hit(o, d, mask) { return rayHit(C, o, d, mask); },
    // ---- campos (função de x, y, z) — o corte acontece onde o campo vale zero; guarda-se o lado positivo
    F: {
      above: (h) => (x, y) => y - h,
      below: (h) => (x, y) => h - y,
      plane: (p, n) => { const u = n.clone().normalize(); return (x, y, z) => (x - p.x) * u.x + (y - p.y) * u.y + (z - p.z) * u.z; },
      // distância ao longo do segmento A→B (0 em A), em unidades do corpo
      along: (A, B) => { const d = B.clone().sub(A).normalize(); return (x, y, z) => (x - A.x) * d.x + (y - A.y) * d.y + (z - A.z) * d.z; },
      // dentro de uma esfera (positivo dentro)
      ball: (c, r) => (x, y, z) => r - Math.hypot(x - c.x, y - c.y, z - c.z),
      // dentro de um elipsoide (raios rx, ry, rz) — positivo dentro, ~distância
      ell: (c, rx, ry, rz) => (x, y, z) => (1 - Math.hypot((x - c.x) / rx, (y - c.y) / ry, (z - c.z) / rz)) * Math.min(rx, ry, rz),
      // distância à linha A→B (positivo dentro do raio r)
      tube: (A, B, r) => { const d = B.clone().sub(A).normalize(); return (x, y, z) => { const px = x - A.x, py = y - A.y, pz = z - A.z, t = px * d.x + py * d.y + pz * d.z; return r - Math.hypot(px - d.x * t, py - d.y * t, pz - d.z * t); }; },
      side: (s) => (x) => x * s,
      neg: (f) => (x, y, z, i) => -f(x, y, z, i),
      min: (...fs) => (x, y, z, i) => Math.min(...fs.map((f) => f(x, y, z, i))),
      max: (...fs) => (x, y, z, i) => Math.max(...fs.map((f) => f(x, y, z, i))),
    },
    // ---- casca: recorte da pele, inflada e com borda
    // spec: { mask, cuts: [campo | [campo, nível, lado]], off (número ou fn(x,y,z)), relax: [iterações, força],
    //         tag ou paint(centro) → tag|null, rim: true/false, sink }
    shell(spec) {
      const M = baseMesh(C, spec.mask);
      for (const c of spec.cuts || []) { if (typeof c === 'function') M.cut(c, 0, 1); else M.cut(c[0], c[1] ?? 0, c[2] ?? 1); }
      for (const b of spec.bands || []) M.bands(b[0], b[1]);
      const tag = K.smooth(spec.tag || K.look(K.c1));
      for (let f = 0; f < M.nt; f++) M.tag[f] = tag;
      if (spec.paint) M.paint((c, f, t) => K.smooth(spec.paint(c, t)));
      if (!M.nt) return M;
      compact(M);
      inflate(M, spec.off ?? 0.01, spec.relax, spec.offMax);
      if (spec.rim !== false) rims(M, K, spec.sink ?? 0.004, spec.rimTag);
      parts.push(M); return M;
    },
    // ---- peça "rodada" em volta de um eixo (saias, abas, canos de bota, cintos...). Ver loft() abaixo.
    loft(spec) { const M = loft(C, K, spec); if (M && M.nt) parts.push(M); return M; },
    // ---- cúpula em volta de um centro (ombreira, joelheira): em cada direção, o quanto o corpo vai até ali + folga. Ver cap() abaixo.
    cap(spec) { const M = cap(C, K, spec); if (M && M.nt) parts.push(M); return M; },
    // ---- enfeite: geometria pronta, colocada com uma matriz, presa a um osso (ou aos ossos mais próximos)
    deco(geo, m4, skin, tag) {
      const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal;
      const M = new EMesh(), v = V3(), nn = V3(), nm = new THREE.Matrix3().getNormalMatrix(m4);
      const sk = typeof skin === 'number' ? rigidSkin(skin) : null;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m4); nn.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        M.addV(v.x, v.y, v.z, nn.x, nn.y, nn.z, sk || (typeof skin === 'function' ? skin(v) : nearSkin(C, v)));
      }
      for (let i = 0; i < P.count; i += 3) M.addT(i, i + 1, i + 2, tag);
      if (tag?.glass) M.glass = true; // 4.13: peça translúcida (asas de fada) vai para a malha transparente
      parts.push(M); return M;
    },
    // matriz: posição, rotação (euler) e escala
    m4(p, rx = 0, ry = 0, rz = 0, s = 1) { const m = new THREE.Matrix4(); m.compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V3(s, s, s) : s); return m; },
    // matriz que aponta o eixo Y da peça na direção dir (ex.: um espinho para fora), com "giro" em volta dele
    aim(p, dir, s = 1, spin = 0) {
      const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize());
      if (spin) q.multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), spin));
      return new THREE.Matrix4().compose(p, q, typeof s === 'number' ? V3(s, s, s) : s);
    },
    near: (p, mask) => nearSkin(C, p, mask),
    // ponto da superfície do corpo mais longe na direção dir, entre os vértices da máscara (para encostar enfeites)
    extreme(mask, dir) { let best = -1e9, bi = 0; for (let i = 0; i < C.n; i++) { if (!mask(i)) continue; const d = C.px[i * 3] * dir.x + C.px[i * 3 + 1] * dir.y + C.px[i * 3 + 2] * dir.z; if (d > best) { best = d; bi = i; } } return V3(C.px[bi * 3], C.px[bi * 3 + 1], C.px[bi * 3 + 2]); },
    // raio do corpo (convexo) numa altura, numa direção horizontal, medindo os vértices da máscara
    radiusAt(mask, c, y, dir, dy = 0.02) {
      let r = 0; for (let i = 0; i < C.n; i++) { if (!mask(i) || Math.abs(C.px[i * 3 + 1] - y) > dy) continue; const d = (C.px[i * 3] - c.x) * dir.x + (C.px[i * 3 + 2] - c.z) * dir.z; if (d > r) r = d; }
      const h = rayHit(C, V3(c.x, y, c.z), V3(dir.x, 0, dir.z), mask); if (h && h.d > r) r = h.d;
      return r;
    },
  };
  return K;
}

// malha do corpo só com os triângulos cujos 3 pontos passam na máscara
function baseMesh(C, mask) {
  const M = new EMesh(), map = new Int32Array(C.n).fill(-1), T = C.trisLow || C.tris, keep = new Uint8Array(C.n);
  for (let i = 0; i < C.n; i++) keep[i] = mask(i) ? 1 : 0;
  const vid = (i) => { if (map[i] < 0) map[i] = M.addV(C.px[i * 3], C.px[i * 3 + 1], C.px[i * 3 + 2], C.nrm[i * 3], C.nrm[i * 3 + 1], C.nrm[i * 3 + 2], C.sk[i], i); return map[i]; };
  for (let f = 0; f < T.length; f += 3) { const a = T[f], b = T[f + 1], c = T[f + 2]; if (keep[a] && keep[b] && keep[c]) M.addT(vid(a), vid(b), vid(c), null); }
  return M;
}
// tira vértices que nenhum triângulo usa
function compact(M) {
  const used = new Int32Array(M.nv).fill(-1), N = new EMesh(); let k = 0;
  for (const i of M.t) if (used[i] < 0) used[i] = k++;
  const order = new Array(k); used.forEach((nw, old) => { if (nw >= 0) order[nw] = old; });
  for (const o of order) N.addV(M.p[o * 3], M.p[o * 3 + 1], M.p[o * 3 + 2], M.od[o * 3], M.od[o * 3 + 1], M.od[o * 3 + 2], M.sk[o], M.src[o]);
  M.p = N.p; M.od = N.od; M.sk = N.sk; M.src = N.src; M.t = M.t.map((i) => used[i]);
}
// pontos na mesma posição (costuras da malha) andam juntos
function canon(M, arr = M.p) {
  const key = (i) => `${Math.round(arr[i * 3] * 2e4)},${Math.round(arr[i * 3 + 1] * 2e4)},${Math.round(arr[i * 3 + 2] * 2e4)}`;
  const map = new Map(), cid = new Int32Array(M.nv);
  for (let i = 0; i < M.nv; i++) { const k = key(i); let c = map.get(k); if (c === undefined) map.set(k, (c = i)); cid[i] = c; }
  return cid;
}
// infla a casca (off pode variar por ponto) e alisa (enche as dobras côncavas, nunca chega mais perto da pele que "off")
function inflate(M, off, relax, offMax) {
  const n = M.nv, p0 = M.p.slice(), offs = new Float32Array(n);
  for (let i = 0; i < n; i++) offs[i] = typeof off === 'function' ? off(p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2], i) : off;
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) M.p[i * 3 + c] = p0[i * 3 + c] + M.od[i * 3 + c] * offs[i];
  M.p0 = p0; M.offs = offs;
  const [iters = 0, lam = 0.5] = relax || [];
  if (!iters) return;
  const cid = canon(M, p0), nb = new Map(), border = new Set();
  for (const [a, b] of M.boundary()) { border.add(cid[a]); border.add(cid[b]); }
  for (let f = 0; f < M.nt; f++) for (let e = 0; e < 3; e++) {
    const a = cid[M.t[f * 3 + e]], b = cid[M.t[f * 3 + ((e + 1) % 3)]]; if (a === b) continue;
    if (!nb.has(a)) nb.set(a, new Set()); if (!nb.has(b)) nb.set(b, new Set()); nb.get(a).add(b); nb.get(b).add(a);
  }
  const ids = [...nb.keys()].filter((c) => !border.has(c)), P = M.p, tmp = new Float32Array(n * 3);
  const omax = offMax ?? 1e9;
  for (let it = 0; it < iters; it++) {
    for (const c of ids) {
      let sx = 0, sy = 0, sz = 0, k = 0; for (const o of nb.get(c)) { sx += P[o * 3]; sy += P[o * 3 + 1]; sz += P[o * 3 + 2]; k++; }
      // alisa só na direção de "para fora" (o desenho da peça — faixas, listras, bordas — não escorrega pela pele)
      const ox = M.od[c * 3], oy = M.od[c * 3 + 1], oz = M.od[c * 3 + 2], bx = p0[c * 3], by = p0[c * 3 + 1], bz = p0[c * 3 + 2];
      const dCur = (P[c * 3] - bx) * ox + (P[c * 3 + 1] - by) * oy + (P[c * 3 + 2] - bz) * oz;
      const dAvg = (sx / k - bx) * ox + (sy / k - by) * oy + (sz / k - bz) * oz;
      // nunca mais perto da pele que o mínimo (nem longe demais)
      const lo = offs[c], hi = Math.max(lo, typeof omax === 'function' ? omax(bx, by, bz) : omax);
      const d = Math.min(hi, Math.max(lo, dCur + (dAvg - dCur) * lam));
      tmp[c * 3] = bx + ox * d; tmp[c * 3 + 1] = by + oy * d; tmp[c * 3 + 2] = bz + oz * d;
    }
    for (const c of ids) { P[c * 3] = tmp[c * 3]; P[c * 3 + 1] = tmp[c * 3 + 1]; P[c * 3 + 2] = tmp[c * 3 + 2]; }
  }
  for (let i = 0; i < n; i++) { const c = cid[i]; if (c !== i) { P[i * 3] = P[c * 3]; P[i * 3 + 1] = P[c * 3 + 1]; P[i * 3 + 2] = P[c * 3 + 2]; } }
}
// borda grossa: das arestas soltas da casca até um pouco para dentro da pele (a peça parece maciça)
function rims(M, K, sink, rimTag) {
  const B = M.boundary(), p0 = M.p0 || M.p, a = V3(), b = V3(), c = V3(), o = V3(), e = V3(), q = V3(), nrm = V3();
  const inner = new Map();
  const innerV = (i) => { let v = inner.get(i); if (v === undefined) { const d = sink; v = M.addV(p0[i * 3] - M.od[i * 3] * d, p0[i * 3 + 1] - M.od[i * 3 + 1] * d, p0[i * 3 + 2] - M.od[i * 3 + 2] * d, M.od[i * 3], M.od[i * 3 + 1], M.od[i * 3 + 2], M.sk[i], M.src[i]); inner.set(i, v); } return v; };
  for (const [ia, ib, f] of B) {
    const t = M.t, ic = t[f * 3] !== ia && t[f * 3] !== ib ? t[f * 3] : t[f * 3 + 1] !== ia && t[f * 3 + 1] !== ib ? t[f * 3 + 1] : t[f * 3 + 2];
    M.P(ia, a); M.P(ib, b); M.P(ic, c);
    e.subVectors(b, a).normalize(); o.addVectors(a, b).multiplyScalar(0.5).sub(c); o.addScaledVector(e, -o.dot(e)); // para fora da casca
    const tag = rimTag || K.rimOf(M.tag[f]);
    const ai = innerV(ia), bi = innerV(ib);
    M.P(ai, q); nrm.subVectors(b, a).cross(q.clone().sub(a));
    if (nrm.dot(o) >= 0) { M.addT(ia, ib, bi, tag); M.addT(ia, bi, ai, tag); } else { M.addT(ia, bi, ib, tag); M.addT(ia, ai, bi, tag); }
  }
}
// triângulos do corpo cujos 3 pontos passam na máscara (guardado por máscara)
const TRIS = new WeakMap();
// any = basta 1 ponto (para raios: não deixa buraco na divisa entre partes do corpo)
function maskTris(C, mask, any = false) {
  let byKey = TRIS.get(C); if (!byKey) TRIS.set(C, (byKey = new Map()));
  const key = mask.key && mask.key + (any ? '|any' : ''); if (key && byKey.has(key)) return byKey.get(key);
  const out = [], T = C.tris;
  for (let f = 0; f < T.length / 3; f++) { const n = (mask(T[f * 3]) ? 1 : 0) + (mask(T[f * 3 + 1]) ? 1 : 0) + (mask(T[f * 3 + 2]) ? 1 : 0); if (any ? n > 0 : n === 3) out.push(f); }
  const arr = Int32Array.from(out); if (key) byKey.set(key, arr); return arr;
}
function rayHit(C, o, d, mask) {
  const T = C.tris, P = C.px, list = mask ? maskTris(C, mask, true) : null, nT = list ? list.length : T.length / 3;
  const dl = Math.hypot(d.x, d.y, d.z), dx = d.x / dl, dy = d.y / dl, dz = d.z / dl;
  let best = -1, bf = -1, bu = 0, bv = 0;
  for (let q = 0; q < nT; q++) {
    const f = list ? list[q] : q, a = T[f * 3] * 3, b = T[f * 3 + 1] * 3, c = T[f * 3 + 2] * 3;
    const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
    const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz;
    if (Math.abs(det) < 1e-12) continue;
    const inv = 1 / det, sx = o.x - P[a], sy = o.y - P[a + 1], sz = o.z - P[a + 2], u = (sx * hx + sy * hy + sz * hz) * inv; if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > best) { best = t; bf = f; bu = u; bv = v; }
  }
  if (bf < 0 || best < 0) return null;
  const ia = T[bf * 3], ib = T[bf * 3 + 1], ic = T[bf * 3 + 2], wa = 1 - bu - bv, N = C.nrm;
  const n = V3(N[ia * 3] * wa + N[ib * 3] * bu + N[ic * 3] * bv, N[ia * 3 + 1] * wa + N[ib * 3 + 1] * bu + N[ic * 3 + 1] * bv, N[ia * 3 + 2] * wa + N[ib * 3 + 2] * bu + N[ic * 3 + 2] * bv).normalize();
  const m = new Map(); for (const [i, w] of [[ia, wa], [ib, bu], [ic, bv]]) { const s = C.sk[i]; for (let k = 0; k < 4; k++) if (s[4 + k] > 0) m.set(s[k], (m.get(s[k]) || 0) + s[4 + k] * w); }
  return { p: V3(o.x + dx * best, o.y + dy * best, o.z + dz * best), n, sk: topSkin(m), d: best, i: ia };
}
// grade de busca por máscara (montada uma vez por corpo): achar os pontos mais perto olhando só as caixinhas em volta,
// em vez de passar por todos os pontos do corpo a cada pergunta (era ~80% do tempo de montar uma peça)
const NG = 0.04;
function nearGrid(C, mask) {
  const key = mask ? mask.key : '*';
  if (key == null) return null; // máscara feita na hora, sem nome: busca completa
  if (!C.ngrid) C.ngrid = new Map();
  let G = C.ngrid.get(key); if (G) return G;
  const ids = []; for (let i = 0; i < C.n; i++) if (!mask || mask(i)) ids.push(i);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const i of ids) for (let c = 0; c < 3; c++) { const v = C.px[i * 3 + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
  const dim = ids.length ? [0, 1, 2].map((c) => Math.floor((hi[c] - lo[c]) / NG) + 1) : [1, 1, 1];
  const cell = (i) => { const q = [0, 1, 2].map((c) => Math.min(dim[c] - 1, Math.floor((C.px[i * 3 + c] - lo[c]) / NG))); return (q[0] * dim[1] + q[1]) * dim[2] + q[2]; };
  const nc = dim[0] * dim[1] * dim[2], start = new Int32Array(nc + 1), cid = ids.map(cell);
  for (const c of cid) start[c + 1]++;
  for (let c = 0; c < nc; c++) start[c + 1] += start[c];
  const fill = start.slice(0, nc), items = new Int32Array(ids.length);
  ids.forEach((i, k) => { items[fill[cid[k]]++] = i; });
  G = { lo, dim, start, items, n: ids.length };
  C.ngrid.set(key, G); return G;
}
// pesos de pele copiados dos pontos do corpo mais próximos (média dos 3 mais perto)
function nearSkin(C, p, mask) {
  const best = [[1e9, -1], [1e9, -1], [1e9, -1]], px = C.px;
  const test = (i) => {
    const dx = px[i * 3] - p.x, dy = px[i * 3 + 1] - p.y, dz = px[i * 3 + 2] - p.z, d = dx * dx + dy * dy + dz * dz;
    if (d < best[2][0] || (d === best[2][0] && i < best[2][1])) { best[2] = [d, i]; best.sort((a, b) => a[0] - b[0] || a[1] - b[1]); }
  };
  const G = nearGrid(C, mask);
  if (!G) { for (let i = 0; i < C.n; i++) if (!mask || mask(i)) test(i); }
  else if (G.n) {
    // caixinha do ponto (preso à grade se estiver fora); anéis cada vez maiores até nenhum ponto de fora poder ser mais perto
    const D = G.dim, c0 = [p.x, p.y, p.z].map((v, c) => Math.max(0, Math.min(D[c] - 1, Math.floor((v - G.lo[c]) / NG))));
    const rmax = Math.max(D[0], D[1], D[2]);
    const visit = (ix, iy, iz) => { const c = (ix * D[1] + iy) * D[2] + iz; for (let q = G.start[c]; q < G.start[c + 1]; q++) test(G.items[q]); };
    for (let r = 0; r <= rmax; r++) {
      for (let ix = Math.max(0, c0[0] - r); ix <= Math.min(D[0] - 1, c0[0] + r); ix++) {
        const ex = Math.abs(ix - c0[0]) === r;
        for (let iy = Math.max(0, c0[1] - r); iy <= Math.min(D[1] - 1, c0[1] + r); iy++) {
          if (ex || Math.abs(iy - c0[1]) === r) { for (let iz = Math.max(0, c0[2] - r); iz <= Math.min(D[2] - 1, c0[2] + r); iz++) visit(ix, iy, iz); continue; }
          if (c0[2] - r >= 0) visit(ix, iy, c0[2] - r);
          if (r > 0 && c0[2] + r < D[2]) visit(ix, iy, c0[2] + r);
        }
      }
      // tudo o que falta está a pelo menos r caixinhas de distância
      if (best[2][1] >= 0 && best[2][0] < (r * NG) * (r * NG)) break;
    }
  }
  const m = new Map();
  for (const [d, i] of best) { if (i < 0) continue; const w = 1 / (Math.sqrt(d) + 0.01), s = C.sk[i]; for (let k = 0; k < 4; k++) if (s[4 + k] > 0) m.set(s[k], (m.get(s[k]) || 0) + s[4 + k] * w); }
  return topSkin(m);
}

// ---- loft: anéis em volta de um eixo A→B.
// spec: { a, b (Vector3), ref (frente, padrão +Z), rows: [t...] (0 = A, 1 = B), N, arc: [θ0, θ1] (0 = frente, + = esquerda do personagem),
//         measure: máscara de vértices do corpo para medir o raio (convexo), pad (janela de medida), r(t, θ, rMedido) → raio final,
//         tag(row, seg) ou tag, skin: 'near' | índice de osso | fn(p, t, θ), thick (espessura; 0 = folha fina), cap0/cap1 (fecha pontas) }
function loft(C, K, s) {
  const A = s.a, Bv = s.b, len = A.distanceTo(Bv), dir = Bv.clone().sub(A).normalize();
  const ref = (s.ref || V3(0, 0, 1)).clone(); const w = ref.addScaledVector(dir, -ref.dot(dir)).normalize();
  let u = V3(1, 0, 0).addScaledVector(dir, -dir.x).addScaledVector(w, -w.x); if (u.lengthSq() < 1e-6) u = V3().crossVectors(w, dir); u.normalize();
  const rows = s.rows, N = s.N || 10, arc = s.arc || null, ang = (k) => (arc ? arc[0] + ((arc[1] - arc[0]) * k) / N : (k / N) * Math.PI * 2);
  const nk = arc ? N + 1 : N;
  // medida convexa: para cada anel e direção, o ponto do corpo mais longe naquela direção
  const meas = rows.map(() => new Float32Array(nk).fill(-1));
  if (s.measure) {
    const pad = s.pad ?? 0.025 / Math.max(0.05, len);
    for (let i = 0; i < C.n; i++) {
      if (!s.measure(i)) continue;
      const px = C.px[i * 3] - A.x, py = C.px[i * 3 + 1] - A.y, pz = C.px[i * 3 + 2] - A.z, t = (px * dir.x + py * dir.y + pz * dir.z) / len;
      const rx = px - dir.x * t * len, ry = py - dir.y * t * len, rz = pz - dir.z * t * len;
      const cu = rx * u.x + ry * u.y + rz * u.z, cw = rx * w.x + ry * w.y + rz * w.z;
      rows.forEach((tr, j) => { if (Math.abs(t - tr) > pad) return; const m = meas[j]; for (let k = 0; k < nk; k++) { const th = ang(k), d = cw * Math.cos(th) + cu * Math.sin(th); if (d > m[k]) m[k] = d; } });
    }
    // corte exato dos triângulos na altura de cada anel (triângulos grandes não deixam o anel entrar na pele)
    const T = maskTris(C, s.measure), px = C.px, tv = [0, 0, 0];
    for (let q = 0; q < T.length; q++) {
      const f = T[q] * 3, ia = C.tris[f], ib = C.tris[f + 1], ic = C.tris[f + 2], vs = [ia, ib, ic];
      for (let e = 0; e < 3; e++) { const i = vs[e]; tv[e] = ((px[i * 3] - A.x) * dir.x + (px[i * 3 + 1] - A.y) * dir.y + (px[i * 3 + 2] - A.z) * dir.z) / len; }
      const t0 = Math.min(tv[0], tv[1], tv[2]), t1 = Math.max(tv[0], tv[1], tv[2]);
      rows.forEach((tr, j) => {
        if (tr < t0 || tr > t1 || t1 - t0 < 1e-9) return;
        for (let e = 0; e < 3; e++) {
          const e2 = (e + 1) % 3, ta = tv[e], tb = tv[e2]; if ((ta - tr) * (tb - tr) > 0 || ta === tb) continue;
          const k = (tr - ta) / (tb - ta), i = vs[e], i2 = vs[e2];
          const x = px[i * 3] + (px[i2 * 3] - px[i * 3]) * k - A.x, y = px[i * 3 + 1] + (px[i2 * 3 + 1] - px[i * 3 + 1]) * k - A.y, z = px[i * 3 + 2] + (px[i2 * 3 + 2] - px[i * 3 + 2]) * k - A.z;
          const rx = x - dir.x * tr * len, ry = y - dir.y * tr * len, rz = z - dir.z * tr * len;
          const cu = rx * u.x + ry * u.y + rz * u.z, cw = rx * w.x + ry * w.y + rz * w.z, m = meas[j];
          for (let kk = 0; kk < nk; kk++) { const th = ang(kk), d = cw * Math.cos(th) + cu * Math.sin(th); if (d > m[kk]) m[kk] = d; }
        }
      });
    }
    // anéis sem medida copiam o vizinho
    for (let j = 0; j < rows.length; j++) if (meas[j][0] < 0) { const o = meas[j - 1]?.[0] >= 0 ? meas[j - 1] : meas[j + 1]; if (o) meas[j].set(o); }
  }
  const M = new EMesh(), grid = [], tmp = V3();
  // raio final de cada ponto (r) e, se preciso, um ajuste olhando a peça inteira (post)
  const R = rows.map((t, j) => Array.from({ length: nk }, (_, k) => (s.r ? s.r(t, ang(k), Math.max(0, meas[j][k]), j, k) : Math.max(0, meas[j][k]) + (s.off ?? 0.02))));
  if (s.post) s.post(R, rows, ang);
  rows.forEach((t, j) => {
    const c = A.clone().addScaledVector(dir, t * len), row = [];
    for (let k = 0; k < nk; k++) {
      const th = ang(k), d = w.clone().multiplyScalar(Math.cos(th)).addScaledVector(u, Math.sin(th));
      const r = R[j][k];
      const p = c.clone().addScaledVector(d, r);
      const sk = typeof s.skin === 'number' ? rigidSkin(s.skin) : typeof s.skin === 'function' ? s.skin(p, t, th) : nearSkin(C, p, s.skinMask || s.measure);
      row.push(M.addV(p.x, p.y, p.z, d.x, d.y, d.z, sk));
    }
    grid.push(row);
  });
  const tagOf = (j, k) => K.smooth(typeof s.tag === 'function' ? s.tag(j, k) : s.tag || K.look(K.c1));
  const quad = (a, b, c, d, tg) => { M.addT(a, b, c, tg); M.addT(a, c, d, tg); };
  for (let j = 0; j + 1 < rows.length; j++) for (let k = 0; k < (arc ? N : N); k++) {
    const k2 = arc ? k + 1 : (k + 1) % N;
    quad(grid[j][k], grid[j + 1][k], grid[j + 1][k2], grid[j][k2], tagOf(j, k));
  }
  // pontas fechadas (polo)
  const capAt = (j, t, tg, inward) => {
    const c = A.clone().addScaledVector(dir, t * len); const pole = M.addV(c.x, c.y, c.z, -dir.x * inward, -dir.y * inward, -dir.z * inward, typeof s.skin === 'number' ? rigidSkin(s.skin) : nearSkin(C, c, s.skinMask || s.measure));
    for (let k = 0; k < (arc ? N : N); k++) { const k2 = arc ? k + 1 : (k + 1) % N; M.addT(pole, grid[j][k2], grid[j][k], tg); }
  };
  if (s.cap0) { const p = s.cap0; capAt(0, typeof p === 'number' ? p : rows[0], tagOf(0, 0), 1); }
  if (s.cap1) { const p = s.cap1; capAt(rows.length - 1, typeof p === 'number' ? p : rows[rows.length - 1], tagOf(rows.length - 2, 0), -1); }
  // vira os triângulos para fora (confere com a direção do raio)
  orientOut(M, (i) => tmp.set(M.od[i * 3], M.od[i * 3 + 1], M.od[i * 3 + 2]));
  // recortes (ex.: abertura do rosto), feitos antes de dar espessura
  if (s.cuts?.length) { for (const c of s.cuts) { if (typeof c === 'function') M.cut(c, 0, 1); else M.cut(c[0], c[1] ?? 0, c[2] ?? 1); } compact(M); }
  for (const bd of s.bands || []) M.bands(bd[0], bd[1]);
  if (s.paint) M.paint((c, f, t) => K.smooth(s.paint(c, t)));
  if (s.thick) solidify(M, K, s.thick, s.rimTag);
  return M;
}
// ---- cap: cúpula lisa (casca convexa) em volta do centro c, com polo na direção up.
// spec: { c, up, ref (frente), rows: [φ...] (ângulo a partir do polo, em radianos; 0 = polo), N, measure (máscara), off,
//         r(φ, θ, rMedido, j, k) → raio final, post(R, rows, ang), skin ('near' | osso | fn(p)), skinMask, tag, thick, cuts, paint }
function cap(C, K, s) {
  const c = s.c, up = s.up.clone().normalize(), ref = (s.ref || V3(0, 0, 1)).clone();
  let w = ref.addScaledVector(up, -ref.dot(up)); if (w.lengthSq() < 1e-6) w = V3(1, 0, 0).addScaledVector(up, -up.x); w.normalize();
  const u = V3().crossVectors(up, w).normalize(), rows = s.rows, N = s.N || 14, ang = (k) => (k / N) * Math.PI * 2;
  const dirOf = (phi, th) => up.clone().multiplyScalar(Math.cos(phi)).addScaledVector(w, Math.sin(phi) * Math.cos(th)).addScaledVector(u, Math.sin(phi) * Math.sin(th));
  // medida: função de apoio dos pontos do corpo (máximo de (v - c)·d) — a casca convexa da região
  const idx = []; if (s.measure) for (let i = 0; i < C.n; i++) if (s.measure(i)) idx.push(i);
  const px = C.px, R = rows.map((phi, j) => Array.from({ length: rows[j] === 0 ? 1 : N }, (_, k) => {
    const d = dirOf(phi, ang(k)); let m = 0;
    for (const i of idx) { const v = (px[i * 3] - c.x) * d.x + (px[i * 3 + 1] - c.y) * d.y + (px[i * 3 + 2] - c.z) * d.z; if (v > m) m = v; }
    return s.r ? s.r(phi, ang(k), m, j, k) : m + (s.off ?? 0.02);
  }));
  if (s.post) s.post(R, rows, ang);
  const M = new EMesh(), grid = [], skinMask = s.skinMask || s.measure;
  const skinOf = (p) => (typeof s.skin === 'number' ? rigidSkin(s.skin) : typeof s.skin === 'function' ? s.skin(p) : nearSkin(C, p, skinMask));
  rows.forEach((phi, j) => {
    const row = [];
    for (let k = 0; k < R[j].length; k++) { const d = dirOf(phi, ang(k)), p = c.clone().addScaledVector(d, R[j][k]); row.push(M.addV(p.x, p.y, p.z, d.x, d.y, d.z, skinOf(p))); }
    grid.push(row);
  });
  const tagOf = (j, k) => K.smooth(typeof s.tag === 'function' ? s.tag(j, k) : s.tag || K.look(K.c1));
  for (let j = 0; j + 1 < rows.length; j++) for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N, A = grid[j], B = grid[j + 1];
    if (A.length === 1) M.addT(A[0], B[k], B[k2], tagOf(j, k));
    else { M.addT(A[k], B[k], B[k2], tagOf(j, k)); M.addT(A[k], B[k2], A[k2], tagOf(j, k)); }
  }
  orientOut(M, (i) => V3(M.od[i * 3], M.od[i * 3 + 1], M.od[i * 3 + 2]));
  if (s.cuts?.length) { for (const f of s.cuts) { if (typeof f === 'function') M.cut(f, 0, 1); else M.cut(f[0], f[1] ?? 0, f[2] ?? 1); } compact(M); }
  for (const bd of s.bands || []) M.bands(bd[0], bd[1]);
  if (s.paint) M.paint((cc, f, t) => K.smooth(s.paint(cc, t)));
  if (s.thick) solidify(M, K, s.thick, s.rimTag);
  return M;
}
// confere a orientação: a maioria dos triângulos deve apontar para "fora" (dir de cada vértice)
function orientOut(M, outDir) {
  const a = V3(), b = V3(), c = V3(), n = V3(); let score = 0;
  for (let f = 0; f < M.nt; f++) { M.P(M.t[f * 3], a); M.P(M.t[f * 3 + 1], b); M.P(M.t[f * 3 + 2], c); n.subVectors(b, a).cross(c.clone().sub(a)); score += Math.sign(n.dot(outDir(M.t[f * 3]))); }
  if (score < 0) for (let f = 0; f < M.nt; f++) { const t = M.t[f * 3 + 1]; M.t[f * 3 + 1] = M.t[f * 3 + 2]; M.t[f * 3 + 2] = t; }
}
// folha com espessura: cópia de dentro (virada) + borda ligando as duas
function solidify(M, K, thick, rimTag) {
  const B = M.boundary(), n = M.nv, nt = M.nt, off = new Int32Array(n);
  for (let i = 0; i < n; i++) off[i] = M.addV(M.p[i * 3] - M.od[i * 3] * thick, M.p[i * 3 + 1] - M.od[i * 3 + 1] * thick, M.p[i * 3 + 2] - M.od[i * 3 + 2] * thick, -M.od[i * 3], -M.od[i * 3 + 1], -M.od[i * 3 + 2], M.sk[i], M.src[i]);
  for (let f = 0; f < nt; f++) { const tg = M.tag[f]; M.addT(off[M.t[f * 3]], off[M.t[f * 3 + 2]], off[M.t[f * 3 + 1]], tg.inner || (tg.inner = K.look(tg.col.clone().multiplyScalar(0.6), tg.m, tg.flat, (tg.sg || 1) + 50, tg.tint))); }
  for (const [a, b, f] of B) { const tg = rimTag || K.rimOf(M.tag[f]); M.addT(a, off[a], off[b], tg); M.addT(a, off[b], b, tg); }
}

// ---------------------------------------------------------------- montagem e cache
const GEO = new Map();
// peças guardadas: no máximo GEO_MAX; quando passa disso, descarta as mais antigas que ninguém está vestindo
const GEO_MAX = 160;
function trimGeo() {
  if (GEO.size <= GEO_MAX) return;
  for (const [k, g] of GEO) { if (GEO.size <= GEO_MAX) break; if (g && (g.userData.refs || 0) > 0) continue; GEO.delete(k); g?.userData.glass?.dispose(); g?.dispose(); }
}
const dropMesh = (m) => { if (!m) return; m.parent?.remove(m); const u = m.geometry?.userData; if (u) u.refs = Math.max(0, (u.refs || 0) - 1); };
// opts.below: corta a peça acima desta altura (calça debaixo de manto longo: a parte escondida não atravessa a saia)
export function armorGeometry(bodyMesh, kind, slot, id, item, opts = {}) {
  const key = geoKey(kind, slot, id, opts);
  if (GEO.has(key)) return GEO.get(key);
  let geo = null;
  try {
    const st = armorStyle(id, item, slot);
    if (st) {
      const C = bodyCtx(bodyMesh), K = makeKit(C, item); K.id = id; K.slot = slot; K.under = opts.under || null; K.pad = opts.pad || 0;
      buildArmorStyle(K, slot, st.style, st.opt || {});
      if (opts.below != null) for (const M of K.parts) M.cut((x, y) => opts.below - y, 0, 1);
      const out = new ArmorGeo(); for (const M of K.parts) if (M.nt) out.emit(M, (t) => t);
      if (out.idx.length) {
        geo = out.build(); const U = geo.userData; U.cover = K.meta.cover ?? null; U.waist = K.meta.waist ?? null; U.openSkirt = K.meta.openSkirt ?? null;
        if (slot === 'helmet') { U.hairCut = K.meta.noCut ? null : helmetCut(C, out.pos); U.faceCover = helmetFace(C, out.pos); } // 4.13: até onde o cabelo fica escondido debaixo dele; rosto coberto (viseira)?
      }
    }
  } catch (e) { console.error('Armadura não montada', id, e); }
  GEO.set(key, geo); trimGeo();
  return geo;
}
export const armorCacheSize = () => GEO.size;
// para testes: as medidas que as peças usam
export const armorBodyInfo = (mesh) => { const C = bodyCtx(mesh); return { L: C.L, ax: C.ax, bp: C.bp, tris: C.tris.length / 3, low: C.trisLow?.length / 3, lowMs: C.lowMs }; };
// a malha principal do corpo (a maior), sem contar as peças de armadura
function bodyOf(hero) { let best = null; hero.obj.traverse((o) => { if (o.isSkinnedMesh && !o.userData.armor && (!best || o.geometry.attributes.position.count > best.geometry.attributes.position.count)) best = o; }); return best; }

// Veste o personagem novo com as peças equipadas. eq: { helmet: {id}|null, armor, gloves, legs, boots }; ITEMS: tabela de itens.
// Peças já montadas (mesmo item no mesmo corpo) entram na hora. As que ainda precisam ser montadas vão para uma fila,
// e armorPump() (chamado uma vez por quadro) monta algumas por quadro: assim, quando muitos jogadores aparecem de uma vez,
// o jogo não trava. A primeira peça de cada corpo também prepara as medidas desse corpo (uma vez só).
const QUEUE = new Set();
export function heroArmor(hero, eq, ITEMS) {
  if (!hero) return null;
  hero.armorEq = eq || {}; hero.armorItems = ITEMS;
  applyArmor(hero, null);
  return hero.armor;
}
// pode montar mais uma peça neste quadro? (sempre a primeira; depois só enquanto sobra tempo)
const canBuild = (B) => !!B && (B.n === 0 || performance.now() - B.t0 < B.max);
// monta peças da fila até gastar ~maxMs (pelo menos uma por quadro, se houver)
export function armorPump(maxMs = 8) {
  if (!QUEUE.size) return 0;
  const B = { t0: performance.now(), max: maxMs, n: 0 };
  for (const hero of [...QUEUE]) {
    if (hero.armorDead || !hero.holder?.parent) { QUEUE.delete(hero); continue; }
    applyArmor(hero, B);
    if (!hero.armorWait) QUEUE.delete(hero);
    if (!canBuild(B)) break;
  }
  return B.n;
}
export const armorQueued = () => QUEUE.size;
// tira todas as peças (ex.: modelo de teste desligado) e esquece o personagem na fila
export function clearHeroArmor(hero) {
  if (!hero) return;
  for (const slot of LOOK_SLOTS) dropLook(hero, slot);
  for (const m of hero.lookMats || []) m.dispose(); hero.lookMats = null;
  if (!hero.armor) return;
  for (const slot of ARMOR_SLOTS) dropMesh(hero.armor[slot]?.mesh);
  hero.armor = {}; hero.armorWait = 0; hero.armorDead = true; QUEUE.delete(hero);
  for (const U of hero.colU || []) U.uHide?.value.set(0, 0);
}
const optKey = (opts) => (opts.below != null ? '|b' + opts.below.toFixed(3) : '') + (opts.under ? '|u' + opts.under.flare.toFixed(3) : '') + (opts.pad ? '|p' + opts.pad.toFixed(3) : '');
function geoKey(kind, slot, id, opts) { return kind + '|' + slot + '|' + id + optKey(opts); }
// B: null = só usa peças já montadas; { t0, max, n } = pode montar enquanto sobrar tempo neste quadro. Devolve quantas montou.
function applyArmor(hero, B) {
  const body = bodyOf(hero); if (!body) return 0;
  const eq = hero.armorEq || {}, ITEMS = hero.armorItems || {};
  hero.armor = hero.armor || {}; hero.armorDead = false;
  let wait = 0, built = 0;
  for (const slot of ARMOR_SLOTS) {
    const id = eq[slot]?.id || null, it = id && ITEMS[id], cur = hero.armor[slot];
    // camadas: a peça do corpo fica sempre por fora. Calça e cano da bota debaixo de uma saia fechada: só a parte abaixo
    // da barra aparece; calça debaixo de um tronco fechado: cortada um pouco abaixo da barra do tronco (a cintura da calça
    // ficaria escondida e, nos movimentos, furaria o tecido); saiote/calça bufante debaixo de casaco aberto: mais justos.
    // Espera a peça do corpo ficar pronta para saber essas medidas.
    let opts = {};
    // 4.13: tiara/coroa de flores/chifres em faixa ficam POR CIMA do cabelo (a faixa cresce a grossura do penteado)
    if (slot === 'helmet' && it) { const pad = helmetPad(hero, id, it); if (pad) opts.pad = pad; }
    if ((slot === 'legs' || slot === 'boots') && it) {
      const aid = eq.armor?.id || null, A = hero.armor.armor;
      if (aid && ITEMS[aid] && (!A || A.id !== aid)) { wait++; continue; }
      const U = A?.mesh?.geometry.userData || {}, cut = [];
      if (U.cover != null) cut.push(U.cover + (slot === 'legs' ? 0.05 : 0.04));
      if (slot === 'legs' && U.waist != null) cut.push(U.waist + 0.035);
      if (cut.length) opts.below = Math.round(Math.min(...cut) * 1000) / 1000;
      if (slot === 'legs' && U.openSkirt) opts.under = U.openSkirt;
    }
    const vkey = it ? id + optKey(opts) : null;
    if ((cur?.key || null) === vkey) continue;
    let geo;
    if (it) {
      const key = geoKey(hero.kind, slot, id, opts);
      if (GEO.has(key)) { geo = GEO.get(key); GEO.delete(key); GEO.set(key, geo); } // usada agora: vai para o fim da fila de descarte
      else if (canBuild(B)) { geo = armorGeometry(body, hero.kind, slot, id, it, opts); B.n++; built++; }
      else { wait++; if (cur?.mesh && cur.id !== id) { dropMesh(cur.mesh); hero.armor[slot] = { id: null, key: null, mesh: null }; } continue; }
    }
    if (cur?.mesh) dropMesh(cur.mesh);
    delete hero.armor[slot];
    if (!it) continue;
    if (!geo) { hero.armor[slot] = { id, key: vkey, mesh: null }; continue; }
    const m = new THREE.SkinnedMesh(geo, armorMaterial());
    m.name = 'armor_' + slot; m.userData.armor = slot; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false;
    body.parent.add(m); m.position.copy(body.position); m.quaternion.copy(body.quaternion); m.scale.copy(body.scale);
    m.bind(body.skeleton, body.bindMatrix);
    geo.userData.refs = (geo.userData.refs || 0) + 1;
    hero.armor[slot] = { id, key: vkey, mesh: m };
  }
  // 4.13: cabelo e partes da raça (mesma fila: entram quando prontos; o visual anterior fica até lá)
  hero.look = hero.look || {};
  for (const slot of LOOK_SLOTS) {
    const want = hero.lookWant?.[slot] ?? null, vkey = want == null ? null : String(want), cur = hero.look[slot];
    if ((cur?.key ?? null) === vkey) continue;
    let geo = null;
    if (vkey != null) {
      const key = geoKey(hero.kind, slot, vkey, {});
      if (GEO.has(key)) { geo = GEO.get(key); GEO.delete(key); GEO.set(key, geo); }
      else if (canBuild(B)) { geo = lookGeometry(body, hero.kind, slot, want); B.n++; built++; }
      else { wait++; continue; }
    }
    dropLook(hero, slot);
    if (vkey == null) continue;
    hero.look[slot] = geo ? attachLook(hero, body, geo) : { meshes: [], bones: [] };
    hero.look[slot].key = vkey;
  }
  // debaixo de capacete fechado: cabelo (e orelhas, cristas...) acima da borda do capacete não aparece
  const HU = hero.armor.helmet?.mesh?.geometry.userData || {}, hc = HU.hairCut;
  for (const mm of hero.lookMats || []) { mm.userData.U.uCut.value = hc != null ? hc + 0.012 : 1e9; mm.userData.U.uFace.value = HU.faceCover ? 1 : 0; }
  hero.armorWait = wait;
  if (wait) QUEUE.add(hero);
  // pernas debaixo de saia/manto fechado: escondidas entre a barra (+10 cm) e o quadril (nunca atravessam o tecido)
  const cov = hero.armor.armor?.mesh?.geometry.userData.cover ?? null, Lb = cov != null ? bodyCtx(body).L : null;
  const hide = cov != null && cov + 0.1 < Lb.hips - 0.06 ? [cov + 0.1, Lb.hips - 0.06] : [0, 0];
  for (const U of hero.colU || []) U.uHide?.value.set(hide[0], hide[1]);
  return built;
}

// ================================================================ 4.13: cabelos e partes de raça no personagem novo
// Feitos com o mesmo kit das armaduras (moldados na cabeça e no corpo, presos aos mesmos ossos). A malha é a mesma
// para todos com o mesmo penteado/raça; a COR vem do material de cada personagem (pele e cabelo escolhidos).
// Caudas, asas e órbitas usam ossos extras (filhos do quadril/costas) que balançam por código: animateHeroLook().
function lookMaterial(glass) {
  const U = { uSkin: { value: new THREE.Color(0xe0b48c) }, uHair: { value: new THREE.Color(0x5a3825) }, uCut: { value: 1e9 }, uFace: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, flatShading: true });
  if (glass) { m.transparent = true; m.opacity = 0.6; m.side = THREE.DoubleSide; m.depthWrite = false; }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMat;\nattribute vec3 aLook;\nvarying vec3 vMat;\nvarying vec3 vLook;\nvarying float vRY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat;\nvLook = aLook;\nvRY = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSkin;\nuniform vec3 uHair;\nuniform float uCut;\nuniform float uFace;\nvarying vec3 vMat;\nvarying vec3 vLook;\nvarying float vRY;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if ((vLook.z > 0.5 && vLook.z < 1.5 && vRY > uCut) || (vLook.z > 1.5 && uFace > 0.5)) discard;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(vec3(1.0), uSkin, vLook.x) * mix(vec3(1.0), uHair, vLook.y);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vMat.y;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMat.x;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vMat.z;');
  };
  m.customProgramCacheKey = () => 'heroLook413c' + (glass ? 'g' : '');
  m.userData.U = U;
  return m;
}
const lookMats = (hero) => hero.lookMats || (hero.lookMats = [lookMaterial(false), lookMaterial(true)]);
// Cabelo e raça do personagem novo. look: { hair: índice do penteado | null, race: id, skin: cor, hairColor: cor }
export function heroLook(hero, look = {}) {
  if (!hero) return;
  const race = look.race || null, hair = look.hair == null || raceNoHair(race) ? null : Math.floor(look.hair);
  hero.lookWant = { hair, race };
  for (const m of lookMats(hero)) { const U = m.userData.U; U.uSkin.value.set(look.skin ?? 0xe0b48c).convertSRGBToLinear(); U.uHair.value.set(look.hairColor ?? 0x5a3825).convertSRGBToLinear(); }
  hero.armorDead = false;
  applyArmor(hero, null);
}
// grossura do penteado para tiaras e coroas em faixa (só alguns estilos de capacete)
function helmetPad(hero, id, it) {
  const hs = hero.lookWant?.hair; if (hs == null) return 0;
  const st = armorStyle(id, it, 'helmet'); if (!st || !PAD_STYLES.has(st.style)) return 0;
  return hairPad(hs);
}
// viseira: o capacete passa na frente do rosto (na altura dos olhos)? Então bicos, focinhos e olhos da raça somem
function helmetFace(C, pos) {
  const { hc, hs } = C.L; let front = -1e9; for (let i = 0; i < C.n; i++) if (C.grp[i] === G.head && C.px[i * 3 + 2] > front) front = C.px[i * 3 + 2];
  const eye = hc.y - hs.y * 0.02;
  for (let i = 0; i < pos.length; i += 3) if (Math.abs(pos[i] - hc.x) < 0.05 && pos[i + 1] > eye - 0.06 && pos[i + 1] < eye + 0.02 && pos[i + 2] > front - 0.012) return true;
  return false;
}
// capacete fechado (cobre o alto da cabeça)? Então devolve a altura da borda (o cabelo acima dela fica escondido)
function helmetCut(C, pos) {
  const { hc, hs } = C.L; let top = -1e9; for (let i = 0; i < C.n; i++) if (C.grp[i] === G.head && C.px[i * 3 + 1] > top) top = C.px[i * 3 + 1];
  const R = Math.max(hs.x, hs.z) * 0.5 + 0.07; let closed = false, rim = 1e9;
  for (let i = 0; i < pos.length; i += 3) {
    const d = Math.hypot(pos[i] - hc.x, pos[i + 2] - hc.z), y = pos[i + 1];
    if (y > top - 0.025 && d < 0.07) closed = true;
    if (d < R && y < rim) rim = y;
  }
  return closed && rim < 1e8 ? Math.round(rim * 1000) / 1000 : null;
}
export function lookGeometry(bodyMesh, kind, slot, id) {
  const key = geoKey(kind, slot, String(id), {});
  if (GEO.has(key)) return GEO.get(key);
  let geo = null;
  try {
    const C = bodyCtx(bodyMesh), K = makeKit(C, { color: 0xffffff }); K.id = id; K.slot = slot; K.kind = kind;
    // ossos extras (cauda, asas...): devolve o índice do osso para usar nos pesos da peça
    K.rig = (name, parent, p, info = {}) => { const R = K.meta.rig || (K.meta.rig = []); R.push({ name, parent, p: [p.x, p.y, p.z], ...info }); return C.names.length + R.length - 1; };
    buildLook(K, slot, id);
    const out = new ArmorGeo(), glass = new ArmorGeo();
    // facetado pelo material (flatShading): os pontos são divididos entre os triângulos vizinhos (≈4× menos pontos)
    const shared = (t) => (t.flat ? t.shared || (t.shared = { ...t, flat: false }) : t);
    for (const M of K.parts) if (M.nt) (M.glass ? glass : out).emit(M, shared);
    const g1 = out.idx.length ? out.build() : null, g2 = glass.idx.length ? glass.build() : null;
    geo = g1 || g2;
    if (geo) { geo.userData.glass = g1 && g2 ? g2 : null; geo.userData.isGlass = !g1; geo.userData.rig = K.meta.rig || null; }
  } catch (e) { console.error('Visual não montado', slot, id, e); }
  GEO.set(key, geo); trimGeo();
  return geo;
}
// ossos extras presos a um osso do corpo (ou a outro osso extra); na pose de descanso ficam alinhados com o corpo
function makeRig(body, rig) {
  const sk = body.skeleton, bones = sk.bones, names = bones.map((b) => b.name.replace(/^mixamorig:?/, ''));
  const extra = [], inv = [], world0 = [];
  for (const r of rig) {
    const T = new THREE.Matrix4().makeTranslation(r.p[0], r.p[1], r.p[2]);
    let parent, P0;
    if (typeof r.parent === 'number') { parent = extra[r.parent]; P0 = world0[r.parent]; }
    else { const i = Math.max(0, names.indexOf(r.parent)); parent = bones[i]; P0 = sk.boneInverses[i].clone().invert(); }
    const b = new THREE.Bone(); b.name = 'look_' + r.name;
    P0.clone().invert().multiply(T).decompose(b.position, b.quaternion, b.scale);
    b.userData.q0 = b.quaternion.clone(); b.userData.r = r;
    parent.add(b); extra.push(b); world0.push(T); inv.push(T.clone().invert());
  }
  return { skel: new THREE.Skeleton(bones.concat(extra), sk.boneInverses.concat(inv)), bones: extra };
}
function attachLook(hero, body, geo) {
  const [mat, glassMat] = lookMats(hero), out = { meshes: [], bones: [], skel: null, geo };
  let skel = body.skeleton;
  if (geo.userData.rig?.length) { const r = makeRig(body, geo.userData.rig); skel = r.skel; out.bones = r.bones; out.skel = skel; }
  const pairs = geo.userData.isGlass ? [[geo, glassMat]] : [[geo, mat], [geo.userData.glass, glassMat]];
  for (const [g, m] of pairs) {
    if (!g) continue;
    const sm = new THREE.SkinnedMesh(g, m);
    sm.name = 'look'; sm.userData.armor = 'look'; sm.frustumCulled = false; sm.castShadow = m === mat; sm.receiveShadow = false;
    body.parent.add(sm); sm.position.copy(body.position); sm.quaternion.copy(body.quaternion); sm.scale.copy(body.scale);
    sm.bind(skel, body.bindMatrix);
    out.meshes.push(sm);
  }
  geo.userData.refs = (geo.userData.refs || 0) + 1;
  return out;
}
function dropLook(hero, slot) {
  const L = hero.look?.[slot]; if (!L) return;
  for (const m of L.meshes || []) m.parent?.remove(m);
  for (const b of L.bones || []) b.parent?.remove(b);
  L.skel?.dispose();
  if (L.geo) L.geo.userData.refs = Math.max(0, (L.geo.userData.refs || 0) - 1);
  delete hero.look[slot];
}
// balanço da cauda, bater das asas e giro das órbitas (a cada quadro). speed: velocidade no chão (m/s)
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion();
// 4.16: física dos rabos de cabelo (ossos 'hairp'): cada osso aponta para uma partícula (Verlet) que tem inércia,
// gravidade e uma mola fraca de volta à pose; a partícula fica na distância do osso e fora da cabeça e do tronco.
const _hI = new THREE.Quaternion(), _hw = new THREE.Vector3(), _hp = new THREE.Vector3(), _ht = new THREE.Vector3(), _hv = new THREE.Vector3(), _hd = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hc = new THREE.Vector3(), _hn = new THREE.Vector3();
function hairBodyBones(hero, b0) {
  if (hero.hairCol && hero.hairCol.root === b0) return hero.hairCol.list;
  let top = b0; while (top.parent && top.parent.isBone) top = top.parent;
  const find = (nm) => { let f = null; top.traverse((o) => { if (!f && o.isBone && o.name.replace(/^mixamorig:?/, '') === nm) f = o; }); return f; };
  // [osso, raio em metros do corpo, deslocamento para cima]
  const list = [[find('Head'), 0.11, 0.08], [find('Spine2'), 0.17, 0], [find('Spine1'), 0.16, 0], [find('Spine'), 0.16, -0.02], [find('Hips'), 0.17, 0]].filter((x) => x[0]);
  hero.hairCol = { root: b0, list };
  return list;
}
function hairPhysics(hero, bones, dt) {
  if (!bones.length) return;
  const st = hero.hairPhys || (hero.hairPhys = { acc: 0 });
  bones[0].parent.updateWorldMatrix(true, false);
  const sc = _hv.setFromMatrixScale(bones[0].parent.matrixWorld).x || 1, col = hairBodyBones(hero, bones[0]);
  st.acc = Math.min(0.1, st.acc + dt);
  const steps = Math.max(1, Math.min(4, Math.round(st.acc / (1 / 60)))), h = st.acc / steps; st.acc = 0;
  // correntes: ossos seguidos de um mesmo rabo (i = 0, 1, 2...)
  for (let c0 = 0; c0 < bones.length;) {
    let c1 = c0 + 1; while (c1 < bones.length && bones[c1].userData.r.i > 0) c1++;
    const chain = bones.slice(c0, c1); c0 = c1;
    // 1) pose de descanso (presa à cabeça): ponta de cada osso = alvo da partícula
    for (const b of chain) {
      b.quaternion.copy(b.userData.q0); b.updateWorldMatrix(false, false);
      const nx = b.userData.nx || (b.userData.nx = new THREE.Vector3(...(b.userData.r.nx || [0, -0.05, 0])));
      (b.userData.T0 || (b.userData.T0 = new THREE.Vector3())).copy(nx).applyMatrix4(b.matrixWorld);
    }
    const root = _hp.setFromMatrixPosition(chain[0].matrixWorld);
    const A = chain[0].userData.anchor, reset = !A || A.distanceTo(root) > 2;
    _hw.copy(root).sub(A || root).divideScalar(steps); // movimento da raiz (andar, correr): sem arrasto
    chain[0].userData.anchor = (A || new THREE.Vector3()).copy(root);
    for (const b of chain) { const T0 = b.userData.T0; if (reset || !b.userData.phys) b.userData.phys = { p: T0.clone(), q: T0.clone(), L: 0 }; }
    // 2) partículas: inércia, peso leve, mola até a pose de descanso, colisão, comprimento
    for (let k = 0; k < steps; k++) {
      let prev = root;
      for (const b of chain) {
        const r = b.userData.r, S = b.userData.phys, T0 = b.userData.T0;
        const stiff = r.i === 0 ? 80 : r.i === 1 ? 30 : (r.stiff ?? 4.5);
        _hv.copy(S.p).sub(S.q).sub(_hw).multiplyScalar(0.9); const vm = 3 * sc * h; if (_hv.length() > vm) _hv.setLength(vm);
        _hv.add(_hw); S.q.copy(S.p); S.p.add(_hv); S.p.y -= 0.9 * h * h * sc;
        _hd.copy(T0).sub(S.p).multiplyScalar(1 - Math.exp(-stiff * h)); S.p.add(_hd); S.q.add(_hd);
        // 4.16.1: folga máxima em volta da pose de descanso (no pulo o rabo não sobe por cima da cabeça nem enrola);
        // para cima a folga é menor que para os lados e para trás
        const md = (0.05 + 0.045 * r.i) * sc; _hd.copy(S.p).sub(T0);
        if (_hd.y > md * 0.45) _hd.y = md * 0.45;
        const dl0 = _hd.length(); if (dl0 > md) _hd.multiplyScalar(md / dl0);
        S.p.copy(T0).add(_hd);
        if (r.i >= 2) for (const [cb, cr, up] of col) { // fora da cabeça e do tronco (sem empurrar a pose de descanso)
          _hc.setFromMatrixPosition(cb.matrixWorld); _hc.y += up * sc;
          const R = Math.min((cr + 0.03) * sc, T0.distanceTo(_hc) - 0.004 * sc), d = S.p.distanceTo(_hc);
          if (d < R) { _hn.copy(S.p).sub(_hc); if (d < 1e-5) _hn.set(r.side || 1, 0, 0); S.p.copy(_hc).addScaledVector(_hn.normalize(), R); }
        }
        // comprimento: a partícula fica a L da anterior (L = comprimento do osso nesta escala)
        const L = b.userData.nx.length() * sc;
        _hd.copy(S.p).sub(prev); const dl = _hd.length() || 1; S.p.copy(prev).addScaledVector(_hd, L / dl);
        prev = S.p;
      }
    }
    // 3) cada osso aponta para a sua partícula (dobra máxima por junta)
    for (const b of chain) {
      const r = b.userData.r, S = b.userData.phys;
      b.updateWorldMatrix(false, false);
      const P = _hp.setFromMatrixPosition(b.matrixWorld);
      _hd.copy(S.p).sub(P).normalize();
      b.matrixWorld.decompose(_hc, _hq, _hn); _hd.applyQuaternion(_hq.invert());
      _hq.setFromUnitVectors(_hv.copy(b.userData.nx).normalize(), _hd);
      const ang = 2 * Math.acos(Math.min(1, Math.abs(_hq.w))), maxA = r.i === 0 ? 0.3 : r.i === 1 ? 0.45 : 0.7;
      if (ang > maxA) _hq.slerp(_hI, 1 - maxA / ang);
      b.quaternion.copy(b.userData.q0).multiply(_hq); b.updateWorldMatrix(false, false);
    }
  }
}
export function animateHeroLook(hero, dt, speed = 0) {
  const hb = hero?.look?.hair?.bones; if (hb?.length) hairPhysics(hero, hb, Math.min(dt || 0, 0.1));
  const bones = hero?.look?.race?.bones; if (!bones?.length) return;
  const A = hero.lookAnim || (hero.lookAnim = { t: Math.random() * 10, v: speed, tph: 0, wph: 0 });
  dt = Math.min(dt || 0, 0.1); A.t += dt; A.v += (speed - A.v) * (1 - Math.exp(-5 * dt));
  const m = Math.min(1, A.v / 5);
  for (const b of bones) {
    const r = b.userData.r; let x = 0, y = 0, z = 0;
    if (r.kind === 'tail') {
      const amp = (r.amp ?? 0.2) * (1 + m * 0.6), sp = (r.speed ?? 2) * (1 + m);
      if (r.i === 0) A.tph = (A.tph + sp * dt) % (Math.PI * 200);
      y = Math.sin(A.tph - r.i * 0.6) * amp * (r.i ? 0.8 : 1); x = (r.curl ?? 0) * (r.i / Math.max(1, r.n) + 0.3) - (r.droop ?? 0) * m;
    } else if (r.kind === 'wing') {
      if (r.s > 0) A.wph = (A.wph + (r.rate ?? 4.5) * (1 + m) * dt) % (Math.PI * 200);
      y = r.s * Math.sin(A.wph) * (r.amp ?? 0.3) * (1 + 0.6 * m);
    } else if (r.kind === 'spin') y = (A.t * (r.rate ?? 1.2)) % (Math.PI * 2);
    _e.set(x, y, z); b.quaternion.copy(b.userData.q0).multiply(_q.setFromEuler(_e));
  }
}
