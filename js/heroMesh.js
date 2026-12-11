// heroMesh.js — 4.12: malha editável usada para recortar a roupa do corpo e montar armaduras moldadas.
// Tudo acontece no espaço da malha do personagem em pose de descanso (o mesmo espaço dos ossos), então
// qualquer peça montada aqui pode ser presa ao esqueleto do personagem e se mexe junto em todas as animações.
//
// Ideia principal: "cortar" triângulos exatamente ao longo de uma linha (onde um campo vale zero).
// Assim a borda de uma manga, a barra de uma calça ou a gola ficam retas e limpas, e não serrilhadas.
import * as THREE from './lib/three.module.min.js';

// pesos de pele: [i0, i1, i2, i3, w0, w1, w2, w3]
export function mixSkin(A, B, t) {
  const m = new Map();
  for (let k = 0; k < 4; k++) {
    if (A[4 + k] > 0) m.set(A[k], (m.get(A[k]) || 0) + A[4 + k] * (1 - t));
    if (B[4 + k] > 0) m.set(B[k], (m.get(B[k]) || 0) + B[4 + k] * t);
  }
  return topSkin(m);
}
export function topSkin(m) {
  const e = [...m.entries()].filter((x) => x[1] > 1e-5).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const s = e.reduce((a, x) => a + x[1], 0) || 1, out = [0, 0, 0, 0, 0, 0, 0, 0];
  e.forEach(([i, w], k) => { out[k] = i; out[4 + k] = w / s; });
  if (!e.length) out[4] = 1;
  return out;
}
export const rigidSkin = (bone) => [bone, 0, 0, 0, 1, 0, 0, 0];

// Malha editável. Por vértice: posição p, direção de "inflar" od (normal suave do corpo ou raio da peça),
// pesos sk, origem src (vértice do corpo mais próximo) e atributos extras numéricos (uv, tangente...).
// Por triângulo: um rótulo (tag) qualquer — cor/material da peça.
export class EMesh {
  constructor(extra) {
    this.p = []; this.od = []; this.sk = []; this.src = []; this.t = []; this.tag = [];
    this.ex = {}; for (const k in extra || {}) this.ex[k] = { size: extra[k], a: [] };
  }
  get nv() { return this.p.length / 3; }
  get nt() { return this.t.length / 3; }
  addV(x, y, z, ox, oy, oz, sk, src = -1, exv) {
    const i = this.nv; this.p.push(x, y, z); this.od.push(ox, oy, oz); this.sk.push(sk); this.src.push(src);
    for (const k in this.ex) { const e = this.ex[k], v = exv?.[k]; for (let c = 0; c < e.size; c++) e.a.push(v ? v[c] : 0); }
    return i;
  }
  addT(a, b, c, tag) { this.t.push(a, b, c); this.tag.push(tag); }
  P(i, v = new THREE.Vector3()) { return v.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); }
  // novo vértice no meio de uma aresta (a→b, fração t)
  lerpV(a, b, t) {
    const p = this.p, o = this.od, L = (arr, k) => arr[a * 3 + k] + (arr[b * 3 + k] - arr[a * 3 + k]) * t;
    let ox = L(o, 0), oy = L(o, 1), oz = L(o, 2); const l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l;
    const exv = {};
    for (const k in this.ex) { const e = this.ex[k]; exv[k] = []; for (let c = 0; c < e.size; c++) exv[k].push(e.a[a * e.size + c] + (e.a[b * e.size + c] - e.a[a * e.size + c]) * t); }
    return this.addV(L(p, 0), L(p, 1), L(p, 2), ox, oy, oz, mixSkin(this.sk[a], this.sk[b], t), t < 0.5 ? this.src[a] : this.src[b], exv);
  }
  // corta todos os triângulos ao longo de "campo = nível". keep: 1 guarda o lado ≥ nível, -1 o lado <, 0 os dois.
  // vals: valores do campo por vértice (calculados aqui se for uma função de (x, y, z, src) — src = ponto do corpo de origem).
  cut(field, level = 0, keep = 1) {
    const n0 = this.nv, vals = [];
    for (let i = 0; i < n0; i++) vals.push(typeof field === 'function' ? field(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2], this.src[i]) : field[i]);
    const T = this.t, G = this.tag, nt = this.nt, edge = new Map(), nT = [], nG = [];
    const ev = (a, b) => {
      const k = a < b ? a * 1e7 + b : b * 1e7 + a; let v = edge.get(k);
      if (v === undefined) { const t = (level - vals[a]) / (vals[b] - vals[a]); v = this.lerpV(a, b, t); vals.push(level); edge.set(k, v); }
      return v;
    };
    const push = (a, b, c, g, side) => { if (keep === 0 || side === keep) { nT.push(a, b, c); nG.push(g); } };
    for (let f = 0; f < nt; f++) {
      const v = [T[f * 3], T[f * 3 + 1], T[f * 3 + 2]], s = v.map((i) => (vals[i] >= level ? 1 : -1)), g = G[f];
      if (s[0] === s[1] && s[1] === s[2]) { push(v[0], v[1], v[2], g, s[0]); continue; }
      // o vértice sozinho de um lado vira o primeiro (a ordem dos vértices — e o lado de fora do triângulo — se mantém)
      const k = s[0] !== s[1] && s[0] !== s[2] ? 0 : s[1] !== s[0] && s[1] !== s[2] ? 1 : 2;
      const a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], sa = s[k];
      const ab = ev(a, b), ac = ev(a, c);
      push(a, ab, ac, g, sa);
      push(ab, b, c, g, -sa); push(ab, c, ac, g, -sa);
    }
    this.t = nT; this.tag = nG;
    return this;
  }
  // corta em várias linhas de um mesmo campo, sem jogar nada fora (faixas de cor nítidas)
  bands(field, levels) { for (const l of levels) this.cut(field, l, 0); return this; }
  // centro de cada triângulo
  centroid(f, v = new THREE.Vector3()) {
    const T = this.t, p = this.p, a = T[f * 3] * 3, b = T[f * 3 + 1] * 3, c = T[f * 3 + 2] * 3;
    return v.set((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3);
  }
  // rótulo de cada triângulo a partir do centro (ex.: cor por faixa). fn(c, f, tagAtual) → novo tag (null = apaga)
  paint(fn) {
    const v = new THREE.Vector3(), nT = [], nG = [];
    for (let f = 0; f < this.nt; f++) { const g = fn(this.centroid(f, v), f, this.tag[f]); if (g == null) continue; nT.push(this.t[f * 3], this.t[f * 3 + 1], this.t[f * 3 + 2]); nG.push(g); }
    this.t = nT; this.tag = nG; return this;
  }
  // arestas de borda (usadas por um triângulo só), já soldando pontos na mesma posição (costuras da malha)
  boundary() {
    const key = (i) => `${Math.round(this.p[i * 3] * 2e4)},${Math.round(this.p[i * 3 + 1] * 2e4)},${Math.round(this.p[i * 3 + 2] * 2e4)}`;
    const canon = new Map(), cid = new Int32Array(this.nv);
    for (let i = 0; i < this.nv; i++) { const k = key(i); let c = canon.get(k); if (c === undefined) canon.set(k, (c = i)); cid[i] = c; }
    const dir = new Map(), T = this.t;
    for (let f = 0; f < this.nt; f++) for (let e = 0; e < 3; e++) {
      const a = T[f * 3 + e], b = T[f * 3 + ((e + 1) % 3)], k = cid[a] + ',' + cid[b];
      dir.set(k, (dir.get(k) || 0) + 1);
    }
    const out = [];
    for (let f = 0; f < this.nt; f++) for (let e = 0; e < 3; e++) {
      const a = T[f * 3 + e], b = T[f * 3 + ((e + 1) % 3)];
      if (cid[a] === cid[b]) continue;
      if (!dir.has(cid[b] + ',' + cid[a])) out.push([a, b, f]);
    }
    return out;
  }
  // junta outra malha (mesmos atributos extras)
  append(o) {
    const base = this.nv;
    for (let i = 0; i < o.nv; i++) {
      const exv = {}; for (const k in this.ex) { const e = o.ex[k]; exv[k] = e ? e.a.slice(i * e.size, i * e.size + e.size) : null; }
      this.addV(o.p[i * 3], o.p[i * 3 + 1], o.p[i * 3 + 2], o.od[i * 3], o.od[i * 3 + 1], o.od[i * 3 + 2], o.sk[i], o.src[i], exv);
    }
    for (let f = 0; f < o.nt; f++) this.addT(o.t[f * 3] + base, o.t[f * 3 + 1] + base, o.t[f * 3 + 2] + base, o.tag[f]);
    return this;
  }
}

// ---------------------------------------------------------------- saída para a GPU
// Junta pedaços (cada um com cor, material e tipo de sombreamento) numa BufferGeometry com pesos de pele.
// Sombreamento: 'smooth' (tecido, couro: normais suaves por grupo) ou 'flat' (metal, osso, cristal: facetado).
// aMat = (metalicidade, aspereza, brilho próprio)
export class ArmorGeo {
  constructor() { this.pos = []; this.nrm = []; this.col = []; this.mat = []; this.si = []; this.sw = []; this.idx = []; this.lk = []; this.anyLook = false; }
  // tri: posições a,b,c (Vector3), normais na,nb,nc, pesos ska/b/c, cor (THREE.Color), m = [metal, rough, emi]
  // lk (4.13, cabelos e raças): [peso da cor da pele, peso da cor do cabelo, some debaixo de capacete fechado]
  vert(p, n, sk, col, m, lk) {
    const i = this.pos.length / 3;
    this.pos.push(p.x, p.y, p.z); this.nrm.push(n.x, n.y, n.z); this.col.push(col.r, col.g, col.b); this.mat.push(m[0], m[1], m[2]);
    if (lk) { this.lk.push(lk[0], lk[1], lk[2]); this.anyLook = true; } else this.lk.push(0, 0, 0);
    this.si.push(sk[0], sk[1], sk[2], sk[3]); this.sw.push(sk[4], sk[5], sk[6], sk[7]);
    return i;
  }
  // Emite uma EMesh. look(tag) → { col: THREE.Color, m: [metal, rough, emi], flat: bool, sg: grupo de suavização }
  emit(M, look) {
    const P = (i, v) => v.set(M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
    // normais suaves: soma das normais das faces por (posição, grupo de suavização)
    const acc = new Map(), keyOf = (i, sg) => `${sg}|${Math.round(M.p[i * 3] * 2e4)},${Math.round(M.p[i * 3 + 1] * 2e4)},${Math.round(M.p[i * 3 + 2] * 2e4)}`;
    const L = M.tag.map((t) => look(t));
    for (let f = 0; f < M.nt; f++) {
      const lk = L[f]; if (!lk || lk.flat) continue;
      const ia = M.t[f * 3], ib = M.t[f * 3 + 1], ic = M.t[f * 3 + 2];
      P(ia, a); P(ib, b); P(ic, c); fn.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); // área × normal
      for (const i of [ia, ib, ic]) { const k = keyOf(i, lk.sg || 0); const s = acc.get(k); if (s) s.add(fn); else acc.set(k, fn.clone()); }
    }
    const vmap = new Map(), n = new THREE.Vector3();
    for (let f = 0; f < M.nt; f++) {
      const lk = L[f]; if (!lk) continue;
      const ids = [M.t[f * 3], M.t[f * 3 + 1], M.t[f * 3 + 2]];
      P(ids[0], a); P(ids[1], b); P(ids[2], c); fn.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
      if (fn.lengthSq() < 1e-14) continue; fn.normalize();
      const out = ids.map((i, k) => {
        const p = k === 0 ? a : k === 1 ? b : c;
        if (lk.flat) { this.nFlat = (this.nFlat || 0) + 1; return this.vert(p, fn, M.sk[i], lk.col, lk.m, lk.tint); }
        const key = keyOf(i, lk.sg || 0) + '|' + lk.id;
        let v = vmap.get(key);
        if (v === undefined) { n.copy(acc.get(keyOf(i, lk.sg || 0)) || fn).normalize(); v = this.vert(p, n, M.sk[i], lk.col, lk.m, lk.tint); vmap.set(key, v); }
        return v;
      });
      this.idx.push(out[0], out[1], out[2]);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.mat, 3));
    if (this.anyLook) g.setAttribute('aLook', new THREE.Float32BufferAttribute(this.lk, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    g.userData.stats = { verts: this.pos.length / 3, flat: this.nFlat || 0, tris: this.idx.length / 3 };
    return g;
  }
}

// ---------------------------------------------------------------- simplificação (4.12)
// Junta pontos onde a pele é quase plana (erro quádrico de Garland-Heckbert), mantendo SEMPRE pontos originais do corpo
// (a peça continua presa aos mesmos pesos de pele). Não junta pontos com pesos muito diferentes (as juntas continuam
// dobrando bem) nem de partes diferentes do corpo. Devolve os triângulos novos (índices dos pontos originais).
// px: posições (Float32Array), tris: índices, cid: id do ponto soldado (pontos na mesma posição), sk(i) → pesos [ossos..., pesos...],
// grp: parte do corpo de cada ponto. opts: { maxErr (metros), keep (fração mínima de triângulos) }
export function decimate(px, tris, cid, sk, grp, opts = {}) {
  const maxCost = (opts.maxErr ?? 0.003) ** 2, skinW = opts.skinW ?? 2.5e-5;
  const F0 = []; for (let f = 0; f < tris.length; f += 3) { const a = cid[tris[f]], b = cid[tris[f + 1]], c = cid[tris[f + 2]]; if (a !== b && b !== c && a !== c) F0.push(a, b, c); }
  const F = Int32Array.from(F0), nf = F.length / 3, alive = new Uint8Array(nf).fill(1), keepN = Math.floor(nf * (opts.keep ?? 0.25));
  let nAlive = nf, nv = 0; for (let i = 0; i < F.length; i++) nv = Math.max(nv, F[i] + 1);
  const vf = new Array(nv); for (let f = 0; f < nf; f++) for (let e = 0; e < 3; e++) { const v = F[f * 3 + e]; (vf[v] || (vf[v] = [])).push(f); }
  const dead = new Uint8Array(nv), ver = new Int32Array(nv), Q = new Float64Array(nv * 10);
  const nrm = (a, b, c, o) => { const ax = px[a * 3], ay = px[a * 3 + 1], az = px[a * 3 + 2], ux = px[b * 3] - ax, uy = px[b * 3 + 1] - ay, uz = px[b * 3 + 2] - az, vx = px[c * 3] - ax, vy = px[c * 3 + 1] - ay, vz = px[c * 3 + 2] - az; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; return Math.hypot(o[0], o[1], o[2]); };
  const n0 = [0, 0, 0], n1 = [0, 0, 0];
  for (let f = 0; f < nf; f++) {
    const a = F[f * 3], b = F[f * 3 + 1], c = F[f * 3 + 2], l = nrm(a, b, c, n0); if (l < 1e-12) continue;
    const x = n0[0] / l, y = n0[1] / l, z = n0[2] / l, d = -(x * px[a * 3] + y * px[a * 3 + 1] + z * px[a * 3 + 2]);
    for (const v of [a, b, c]) { const o = v * 10; Q[o] += x * x; Q[o + 1] += x * y; Q[o + 2] += x * z; Q[o + 3] += x * d; Q[o + 4] += y * y; Q[o + 5] += y * z; Q[o + 6] += y * d; Q[o + 7] += z * z; Q[o + 8] += z * d; Q[o + 9] += d * d; }
  }
  // pontos de borda (malha aberta) ficam parados
  const ek = (a, b) => (a < b ? a * nv + b : b * nv + a), ec = new Map();
  for (let f = 0; f < nf; f++) for (let e = 0; e < 3; e++) { const k = ek(F[f * 3 + e], F[f * 3 + ((e + 1) % 3)]); ec.set(k, (ec.get(k) || 0) + 1); }
  const locked = new Uint8Array(nv); for (const [k, c] of ec) if (c !== 2) { locked[Math.floor(k / nv)] = 1; locked[k % nv] = 1; }
  const skinDiff = (u, v) => {
    const a = sk(u), b = sk(v); let s = 0;
    for (let k = 0; k < 4; k++) { const wa = a[4 + k]; if (!(wa > 0)) continue; let wb = 0; for (let j = 0; j < 4; j++) if (b[j] === a[k] && b[4 + j] > 0) wb += b[4 + j]; s += Math.abs(wa - wb); }
    for (let j = 0; j < 4; j++) { const wb = b[4 + j]; if (!(wb > 0)) continue; let f = false; for (let k = 0; k < 4; k++) if (a[k] === b[j] && a[4 + k] > 0) f = true; if (!f) s += wb; }
    return s;
  };
  const cost = (u, v) => { const o = u * 10, x = px[v * 3], y = px[v * 3 + 1], z = px[v * 3 + 2]; return Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9] + skinDiff(u, v) * skinW + (grp[u] !== grp[v] ? 1 : 0); };
  // fila de prioridade (heap binário em arrays) com versões para descartar entradas velhas
  let cap = 1 << 16, hc = new Float64Array(cap), hu = new Int32Array(cap), hv = new Int32Array(cap), hvu = new Int32Array(cap), hvv = new Int32Array(cap), hn = 0;
  const sw = (i, j) => { let t = hc[i]; hc[i] = hc[j]; hc[j] = t; t = hu[i]; hu[i] = hu[j]; hu[j] = t; t = hv[i]; hv[i] = hv[j]; hv[j] = t; t = hvu[i]; hvu[i] = hvu[j]; hvu[j] = t; t = hvv[i]; hvv[i] = hvv[j]; hvv[j] = t; };
  const grow = () => { const g = (A, T) => { const B = new T(cap * 2); B.set(A); return B; }; hc = g(hc, Float64Array); hu = g(hu, Int32Array); hv = g(hv, Int32Array); hvu = g(hvu, Int32Array); hvv = g(hvv, Int32Array); cap *= 2; };
  const push = (c, u, v) => { if (hn === cap) grow(); let i = hn++; hc[i] = c; hu[i] = u; hv[i] = v; hvu[i] = ver[u]; hvv[i] = ver[v]; while (i > 0) { const p = (i - 1) >> 1; if (hc[p] <= hc[i]) break; sw(p, i); i = p; } };
  const popTo = (o) => { o[0] = hc[0]; o[1] = hu[0]; o[2] = hv[0]; o[3] = hvu[0]; o[4] = hvv[0]; hn--; if (hn) { hc[0] = hc[hn]; hu[0] = hu[hn]; hv[0] = hv[hn]; hvu[0] = hvu[hn]; hvv[0] = hvv[hn]; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < hn && hc[l] < hc[m]) m = l; if (r < hn && hc[r] < hc[m]) m = r; if (m === i) break; sw(m, i); i = m; } } };
  const consider = (u, v) => { if (!locked[u]) { const c = cost(u, v); if (c <= maxCost) push(c, u, v); } };
  for (const k of ec.keys()) { const a = Math.floor(k / nv), b = k % nv; consider(a, b); consider(b, a); }
  // vizinhos de v (marcados com um carimbo para não repetir)
  const stamp = new Int32Array(nv); let st = 0; const ring = [];
  const ringOf = (v) => { st++; ring.length = 0; for (const f of vf[v]) if (alive[f]) for (let e = 0; e < 3; e++) { const w = F[f * 3 + e]; if (w !== v && stamp[w] !== st) { stamp[w] = st; ring.push(w); } } return ring; };
  const top = [0, 0, 0, 0, 0], shared = [], cu = [];
  while (hn && nAlive > keepN) {
    popTo(top); const u = top[1], v = top[2];
    if (dead[u] || dead[v] || ver[u] !== top[3] || ver[v] !== top[4]) continue;
    // a aresta ainda existe? (exatamente 2 triângulos vivos com u e v)
    shared.length = 0; cu.length = 0;
    for (const f of vf[u]) { if (!alive[f]) continue; cu.push(f); if (F[f * 3] === v || F[f * 3 + 1] === v || F[f * 3 + 2] === v) shared.push(f); }
    if (shared.length !== 2) continue;
    // condição de ligação: vizinhos em comum = só os 2 pontos opostos (a malha não dobra sobre si)
    ringOf(u); const mark = st; let common = 0;
    st++; for (const f of vf[v]) if (alive[f]) for (let e = 0; e < 3; e++) { const w = F[f * 3 + e]; if (w !== v && w !== u && stamp[w] === mark) { stamp[w] = st; common++; } }
    if (common !== 2) continue;
    // nenhum triângulo pode virar nem ficar fininho demais
    let ok = true;
    for (const f of cu) {
      if (f === shared[0] || f === shared[1]) continue;
      const a = F[f * 3], b = F[f * 3 + 1], c = F[f * 3 + 2], l0 = nrm(a, b, c, n0);
      const a2 = a === u ? v : a, b2 = b === u ? v : b, c2 = c === u ? v : c, l1 = nrm(a2, b2, c2, n1);
      if (l1 < 1e-10 || (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]) / (l0 * l1) < 0.5) { ok = false; break; }
      const e2 = (i, j) => (px[i * 3] - px[j * 3]) ** 2 + (px[i * 3 + 1] - px[j * 3 + 1]) ** 2 + (px[i * 3 + 2] - px[j * 3 + 2]) ** 2;
      if ((1.7320508 * l1) / (e2(a2, b2) + e2(b2, c2) + e2(c2, a2)) < 0.06) { ok = false; break; }
    }
    if (!ok) continue;
    // junta u em v
    alive[shared[0]] = 0; alive[shared[1]] = 0; nAlive -= 2;
    const lv = vf[v];
    for (const f of cu) { if (!alive[f]) continue; for (let e = 0; e < 3; e++) if (F[f * 3 + e] === u) F[f * 3 + e] = v; lv.push(f); }
    vf[v] = lv.filter((f) => alive[f]); dead[u] = 1; vf[u] = null;
    for (let k = 0; k < 10; k++) Q[v * 10 + k] += Q[u * 10 + k];
    ver[v]++;
    for (const w of ringOf(v).slice()) { consider(v, w); consider(w, v); }
  }
  const out = []; for (let f = 0; f < nf; f++) if (alive[f]) out.push(F[f * 3], F[f * 3 + 1], F[f * 3 + 2]);
  return Uint32Array.from(out);
}
