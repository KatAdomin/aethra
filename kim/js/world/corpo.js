// CORPO — malha low poly com esqueleto (pele deformável), construída em "pixels da referência":
// x = direita de quem olha, y = altura a partir da sola, z = para a frente do personagem.
import { THREE, rng, cor, clamp, mix, smooth, novoMatPersonagem } from '../core/kit.js';

export const OSSOS = ['hips', 'spine', 'chest', 'neck', 'head', 'uL', 'fL', 'hL', 'uR', 'fR', 'hR', 'tL', 'sL', 'pL', 'tR', 'sR', 'pR'];
const PAI = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', uL: 'chest', fL: 'uL', hL: 'fL', uR: 'chest', fR: 'uR', hR: 'fR', tL: 'hips', sL: 'tL', pL: 'sL', tR: 'hips', sR: 'tR', pR: 'sR' };
const IDX = Object.fromEntries(OSSOS.map((o, i) => [o, i]));

export class Malha {
  constructor(seed) { this.r = rng(seed); this.p = []; this.c = []; this.si = []; this.sw = []; this.w = 'hips'; this.jit = .07; }
  v(P) { return P; }
  tri(a, b, c, col, j = this.jit) {
    const k = typeof col === 'number' ? cor(col) : col, f = 1 + (this.r() - .5) * 2 * j;
    for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.c.push(k[0] * f, k[1] * f, k[2] * f); const w = q[3] || this.w; const W = typeof w === 'string' ? [[w, 1]] : w; for (let i = 0; i < 4; i++) { this.si.push(W[i] ? IDX[W[i][0]] : 0); this.sw.push(W[i] ? W[i][1] : 0); } }
  }
  quad(a, b, c, d, col, j = this.jit) { const k = cor(col), f = 1 + (this.r() - .5) * 2 * j, q = k.map((v) => v * f); this.tri(a, b, c, q, j * .5); this.tri(a, c, d, q, j * .5); }
  // anéis: cada um = lista de pontos [x,y,z,peso]; fechado liga o último ao primeiro
  loft(an, col, { fechado = true, j } = {}) { const f = typeof col === 'function' ? col : () => col; for (let i = 0; i < an.length - 1; i++) { const A = an[i], B = an[i + 1], n = A.length, m = fechado ? n : n - 1; for (let k = 0; k < m; k++) { const l = (k + 1) % n; this.quad(A[k], A[l], B[l], B[k], f(i, k), j); } } }
  tampa(A, col, inv = false) { const c = A.reduce((s, p) => [s[0] + p[0] / A.length, s[1] + p[1] / A.length, s[2] + p[2] / A.length], [0, 0, 0]); c[3] = A[0][3]; for (let i = 0; i < A.length; i++) { const a = A[i], b = A[(i + 1) % A.length]; inv ? this.tri(b, a, c, col) : this.tri(a, b, c, col); } }
  // tubo ao longo de pontos: [{p:[x,y,z], a: meia largura, b: meia profundidade, w}]
  tubo(P, col, { n = 8, irr = .03, tampas = [1, 1], j } = {}) {
    const an = P.map((q, i) => { const A = P[Math.max(0, i - 1)].p, B = P[Math.min(P.length - 1, i + 1)].p; const t = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(); const s = new THREE.Vector3(0, 0, 1); let u = new THREE.Vector3().crossVectors(t, s); if (u.lengthSq() < .05) { u.set(1, 0, 0); } u.normalize(); const v = new THREE.Vector3().crossVectors(u, t).normalize(); return Array.from({ length: n }, (_, k) => { const an = (k + .5) / n * Math.PI * 2, e = 1 + (this.r() - .5) * 2 * irr, ca = Math.cos(an), sa = Math.sin(an), x = Math.sign(ca) * Math.abs(ca) ** .8 * q.a * e, y = Math.sign(sa) * Math.abs(sa) ** .8 * q.b * e; return [q.p[0] + u.x * x + v.x * y, q.p[1] + u.y * x + v.y * y, q.p[2] + u.z * x + v.z * y, q.w || this.w]; }); });
    this.loft(an, col, { j }); if (tampas[0]) this.tampa(an[0], typeof col === 'function' ? col(0, 0) : col, true); if (tampas[1]) this.tampa(an[an.length - 1], typeof col === 'function' ? col(an.length - 2, 0) : col); return an;
  }
  caixa(c, s, col, { r = [0, 0, 0], top = [1, 1], w, j } = {}) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...c), P = (x, y, z) => { const v = new THREE.Vector3(x * s[0] / 2 * (y > 0 ? top[0] : 1), y * s[1] / 2, z * s[2] / 2 * (y > 0 ? top[1] : 1)).applyMatrix4(m); return [v.x, v.y, v.z, w || this.w]; };
    const p = [P(-1, -1, 1), P(1, -1, 1), P(1, -1, -1), P(-1, -1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)]; for (const f of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]]) this.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], col, j);
  }
  // mecha de cabelo: lasca que nasce em a, passa por m e termina em ponta b
  mecha(a, b, larg, esp, col, { curva = .12, fora, meio = .5, lm = .92 } = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), n = fora ? new THREE.Vector3(...fora) : new THREE.Vector3(A.x, 0, A.z); n.addScaledVector(d, -n.dot(d) / (L * L)).normalize(); const s = new THREE.Vector3().crossVectors(d, n).normalize(), M = A.clone().addScaledVector(d, meio).addScaledVector(n, L * curva);
    const anel = (C, w, t) => [C.clone().addScaledVector(s, -w / 2), C.clone().addScaledVector(n, t), C.clone().addScaledVector(s, w / 2), C.clone().addScaledVector(n, -t * .7)].map((v) => [v.x, v.y, v.z, this.w]); const X = anel(A, larg, esp), Y = anel(M, larg * lm, esp * .9), T = [B.x, B.y, B.z, this.w]; this.loft([X, Y], col, { j: .1 }); for (let i = 0; i < 4; i++) this.tri(Y[i], Y[(i + 1) % 4], T, col, .1);
  }
  geo(s) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p.map((v) => v * s), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.computeVertexNormals(); return g; }
}

const E3 = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
let sem = 1;

// ---------- personagem animado ----------
export class Personagem {
  constructor(malha, juntas, s, info = {}) {
    this.s = s; this.info = info; this.root = new THREE.Group(); this.mat = novoMatPersonagem(); this.o = {}; this.fase = (sem++ * 1.37) % 6; this.r = rng(sem * 991);
    const lista = OSSOS.map((n) => { const b = new THREE.Bone(); b.name = n; this.o[n] = b; return b; });
    for (const n of OSSOS) { const j = juntas[n], p = PAI[n] && juntas[PAI[n]]; this.o[n].position.set(...(p ? j.map((v, i) => (v - p[i]) * s) : j.map((v) => v * s))); if (PAI[n]) this.o[PAI[n]].add(this.o[n]); }
    this.y0 = juntas.hips[1] * s; this.root.add(this.o.hips); this.root.updateMatrixWorld(true);
    const m = this.malha = new THREE.SkinnedMesh(malha.geo(s), this.mat); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .85, 0), 1.7); this.root.add(m); m.bind(new THREE.Skeleton(lista));
    this.pose = 'parado'; this.po = {}; this.falando = false; this.alvoCab = null; this.cab = [0, 0]; this.dy = 0; this.vel = 0; this.ges = null; this.gt = 0; this.pisca = 1 + this.r() * 3; this.ativo = true; this.riso = 0; this.primeira = true; this.ik = {};
  }
  por(nome, op = {}) { this.pose = nome; this.po = op; return this; }
  gesto(n) { this.ges = n; this.gt = 0; return this; }
  // expressão das sobrancelhas: 1 = raiva, -1 = medo ou tristeza, 0 = normal
  humor(v) { this.hm = v; return this; }
  expressao(dt) { const alvo = this.hm || 0; if (!this.fixos || Math.abs((this._hm || 0) - alvo) < .01) return; this._hm = mix(this._hm || 0, alvo, 1 - Math.exp(-dt * 6)); const p = this.fixos.geometry.attributes.position, B = this._sb ||= p.array.slice(), s = this.s, h = this._hm; for (const i0 of [6, 18]) { let m = 0; for (let i = i0; i < i0 + 6; i++) m += Math.abs(B[i * 3]) / 6; for (let i = i0; i < i0 + 6; i++) { const dentro = Math.abs(B[i * 3]) < m; p.array[i * 3 + 1] = B[i * 3 + 1] + (dentro ? -7 * h : h > 0 ? 2.5 * h : 1.5 * h) * s; } } p.needsUpdate = true; }
  olhar(alvo) { this.alvoCab = alvo; return this; }          // Vector3, função que devolve Vector3 ou null
  posCabeca(v = new THREE.Vector3()) { this.o.head.getWorldPosition(v); v.y += .1; return v; }
  prender(obj, osso, p = [0, 0, 0], r = [0, 0, 0]) { obj.position.set(...p); obj.rotation.set(...r); this.o[osso].add(obj); return obj; }
  // anda por uma lista de pontos [x,z] (y opcional por função)
  seguir(pts, vel = 1.2, { volta = false, fim = null, espera = 0 } = {}) { this.cam = { pts, vel, volta, fim, i: 0, d: 1, espera, t: espera }; return this; }
  andarPara(x, z, vel = 1.2) { return new Promise((ok) => this.seguir([[x, z]], vel, { fim: ok })); }
  anda(dt) {
    const c = this.cam; if (!c) { this.vel = mix(this.vel, 0, 1 - Math.exp(-dt * 8)); return; } if (c.t > 0) { c.t -= dt; this.vel = mix(this.vel, 0, 1 - Math.exp(-dt * 8)); return; }
    // primeiro o corpo aponta para onde vai; só então ganha velocidade (ninguém desliza de costas)
    const [tx, tz] = c.pts[c.i], p = this.root.position, r = this.root.rotation, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), ult = !c.volta && c.i + c.d >= c.pts.length; let g = Math.atan2(dx, dz) - r.y; g = Math.atan2(Math.sin(g), Math.cos(g)); if (d > .03) r.y += clamp(g * (1 - Math.exp(-dt * 7)), -5.5 * dt, 5.5 * dt);
    let v = c.vel * clamp((Math.cos(g) - .3) / .5); if (ult) v = Math.min(v, Math.sqrt(6 * d) + .2); this.vel = mix(this.vel, v, 1 - Math.exp(-dt * (v > this.vel ? 5 : 9))); const st = this.vel * dt, longe = d > 1;
    if (d <= Math.max(st, ult ? .03 : .22)) { if (ult) { p.x = tx; p.z = tz; } if (c.i + c.d >= c.pts.length || c.i + c.d < 0) { if (c.volta === 'circulo') c.i = 0; else if (c.volta) { c.d *= -1; c.i += c.d; c.t = c.espera; } else { this.cam = null; c.fim?.(1); return; } } else c.i += c.d; } else { p.x += (longe ? Math.sin(r.y) : dx / d) * st; p.z += (longe ? Math.cos(r.y) : dz / d) * st; }
    if (this.piso) p.y = mix(p.y, this.piso(p.x, p.z), 1 - Math.exp(-dt * 12));
  }
  // quanto o corpo andou de verdade neste quadro, no sentido em que está virado: é isso que move as pernas
  mede(dt) { const p = this.root.position, y = this.root.rotation.y, a = this._ant ||= { x: p.x, z: p.z }, dx = p.x - a.x, dz = p.z - a.z; a.x = p.x; a.z = p.z; this.av = Math.hypot(dx, dz) > .7 ? 0 : dx * Math.sin(y) + dz * Math.cos(y); if (dt > 0) this.vr = mix(this.vr || 0, Math.abs(this.av) / dt, 1 - Math.exp(-dt * 10)); }
  vira(a, k) { const r = this.root.rotation; let d = a - r.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.y += d * clamp(k); return Math.abs(d); }
  atualizar(dt) {
    if (!this.root.visible || !this.ativo) return; this.expressao(dt); this.anda(dt); this.mede(dt); this.mastiga = false; const T = this.fase += dt; const A = {}, P = this.po; let hy = 0, hz = 0, hx = 0; this.ik = {}; const falar = this.falando ? 1 : 0;
    let nome = this.pose; if (this.vr > .14 && nome === 'parado') nome = 'andar'; const resp = Math.sin(T * 1.7) * .012;
    const f = POSES[nome] || POSES.parado; const h = f(A, T, this, P) || [0, 0, 0]; hx = h[0]; hy = h[1]; hz = h[2];
    A.chest = A.chest || [0, 0, 0]; A.chest[0] += resp; A.head = A.head || [0, 0, 0]; if (falar) { A.head[0] += Math.sin(T * 5.3) * .035; A.head[1] += Math.sin(T * 2.1) * .05; A.chest[1] += Math.sin(T * 1.9) * .03; }
    if (this.riso > 0) { this.riso -= dt; const k = Math.min(1, this.riso * 2); A.chest[0] += (.1 + Math.sin(T * 21) * .035) * k; A.head[0] += (-.16 + Math.sin(T * 21 + 1) * .05) * k; }
    if (this.ges) { this.gt += dt; const g = GESTOS[this.ges]; if (!g || g(A, this.gt, this) === false) this.ges = null; }
    // mãos presas a alguma coisa (o braço de alguém, um objeto): funções que devolvem um alvo de IK
    if (P.maoL) this.ik.L = P.maoL(this, T); if (P.maoR) this.ik.R = P.maoR(this, T);
    // olhar da cabeça
    let ly = 0, lp = 0; if (this.alvoCab) { const a = typeof this.alvoCab === 'function' ? this.alvoCab() : this.alvoCab; if (a) { this.posCabeca(v1); v2.copy(a).sub(v1); let y = Math.atan2(v2.x, v2.z) - this.root.rotation.y - (A.spine?.[1] || 0) - (A.chest?.[1] || 0) - (A.hips?.[1] || 0); y = Math.atan2(Math.sin(y), Math.cos(y)); if (Math.abs(y) < 2) { ly = clamp(y, -1.05, 1.05); lp = clamp(-Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), -.5, .6); } } }
    const kc = 1 - Math.exp(-dt * 4.5); this.cab[0] = mix(this.cab[0], ly, kc); this.cab[1] = mix(this.cab[1], lp, kc); A.head[1] += this.cab[0] * .65; A.neck = A.neck || [0, 0, 0]; A.neck[1] += this.cab[0] * .35; A.head[0] += this.cab[1] * .8 + Math.sin(T * .6) * .015;
    const k = this.primeira ? 1 : 1 - Math.exp(-dt * (nome === 'andar' ? 22 : P.k || 7)); this.primeira = false;
    for (const n of OSSOS) { const e = A[n] || [0, 0, 0]; e.isQuaternion ? q1.copy(e) : q1.copy(E3(...e)); if (this.ik[n[1]] && (n[0] === 'u' || n[0] === 'f')) continue; this.o[n].quaternion.slerp(q1, k); }
    const H = this.o.hips.position; H.x = mix(H.x, hx, k); H.y = mix(H.y, this.y0 + hy, k); H.z = mix(H.z, hz, k);
    for (const l in this.ik) this.resolver(l, this.ik[l], P.kik ? 1 - Math.exp(-dt * P.kik) : k);
    // piscar e boca
    this.pisca -= dt; if (this.pisca < -.13) this.pisca = 2 + this.r() * 4; if (this.olhos) this.olhos.scale.y = P.dormindo ? .12 : this.pisca < 0 ? .12 : 1 - Math.min(0, this._hm || 0) * .22; if (this.boca) { const t = falar ? .5 + .5 * Math.sin(T * 17) * Math.sin(T * 7.3) : this.riso > .2 ? 1 : this.mastiga ? .16 + .16 * Math.sin(T * 8.6) : 0; this.boca.scale.y = mix(this.boca.scale.y, 1 + t * 3.4, 1 - Math.exp(-dt * 25)); }
  }
  // IK de dois ossos: alvo em coordenadas do personagem (ou do mundo se mundo=true)
  resolver(l, { p, polo = [0, -.6, -1], mundo = false, m = null }, k) {
    const u = this.o['u' + l], f = this.o['f' + l], h = this.o['h' + l]; this.root.updateWorldMatrix(false, false); u.parent.updateWorldMatrix(true, false); u.updateWorldMatrix(false, false);
    const S = v1.setFromMatrixPosition(u.matrixWorld), T = v2.set(...p); if (!mundo) this.root.localToWorld(T); const L1 = f.position.length(), L2 = h.position.length(), D = v3.copy(T).sub(S); let d = clamp(D.length(), Math.abs(L1 - L2) + .01, (L1 + L2) * .995); D.normalize();
    const pol = v4.set(...polo).applyQuaternion(this.root.quaternion); pol.addScaledVector(D, -pol.dot(D)).normalize(); const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), b = Math.sqrt(Math.max(0, L1 * L1 - a * a)); const El = new THREE.Vector3().copy(S).addScaledVector(D, a).addScaledVector(pol, b), Tw = new THREE.Vector3().copy(S).addScaledVector(D, d);
    u.parent.getWorldQuaternion(q2).invert(); q1.setFromUnitVectors(f.position.clone().normalize(), El.clone().sub(S).normalize().applyQuaternion(q2)); const alvoU = q1.clone(); u.quaternion.slerp(q1, k);
    const wu = u.parent.getWorldQuaternion(new THREE.Quaternion()).multiply(alvoU).invert(); q1.setFromUnitVectors(h.position.clone().normalize(), Tw.sub(El).normalize().applyQuaternion(wu)); f.quaternion.slerp(q1, k); if (m) h.quaternion.slerp(E3(...m), k);
  }
}

// ---------- poses ---------- A = ângulos por osso; devolvem deslocamento do quadril
const bra = (A, s = .1) => { A.uL = [.04, 0, -s]; A.uR = [.04, 0, s]; A.fL = [-.14, 0, 0]; A.fR = [-.14, 0, 0]; };
const senta = (A, P) => { const a = P.ab ?? .1; A.tL = [-1.5, a, 0]; A.tR = [-1.5, -a, 0]; A.sL = [1.5 + (P.pe || 0), 0, 0]; A.sR = [1.5 + (P.pe || 0), 0, 0]; };
const POSES = {
  parado: (A, T, c, P) => { bra(A); const w = Math.sin(T * .5) * .02; A.hips = [0, 0, w]; A.spine = [0, 0, -w]; A.tL = [0, .05, -w]; A.tR = [0, -.05, -w]; if (P.bolso) { A.fL = [-.5, 0, .25]; A.fR = [-.5, 0, -.25]; A.uL = [.3, 0, 0]; A.uR = [.3, 0, 0]; } if (P.cruza) { c.ik.L = { p: [-.1, 1.13 * c.s / .00173, .22] }; c.ik.R = { p: [.12, 1.17 * c.s / .00173, .2] }; } return [w * .4, 0, 0]; },
  // passada: pé no chão recua na mesma velocidade em que o corpo avança; joelho só dobra na volta da perna
  andar: (A, T, c, P) => {
    const v = c.vr || 0, corre = smooth(clamp((v - 1.9) / 1.3)), L = 455 * c.s, a = mix(mix(.2, .43, clamp(v / 1.3)), .62, corre), fs = mix(.6, .4, corre); c._pf = (((c._pf ?? c.fase * .16) + (c.av || 0) * fs / (2 * L * Math.sin(a))) % 1 + 1) % 1; let hy = -1;
    for (const [l, o] of [['L', 0], ['R', .5]]) { const f = (c._pf + o) % 1; let q, j, pe; if (f < fs) { const u = f / fs; q = -Math.asin(Math.sin(a) * (1 - 2 * u)); j = .07 + Math.max(0, u - .72) * 1.3 + corre * Math.sin(u * 3.14) * .45; q -= j * .5; const sai = smooth(clamp((u - .65) / .35)); pe = -(q + j) + sai * .5 - (1 - smooth(clamp(u / .18))) * .16; hy = Math.max(hy, -L * (1 - Math.cos(q + j * .5)) * .85 - L * (1 - Math.cos(j * .5))); } else { const u = (f - fs) / (1 - fs); q = mix(a, -a, smooth(clamp(u * 1.08))); j = .3 * (1 - u) + Math.sin(Math.min(1, u * 1.12) * 3.14) * mix(.85, 1.65, corre); q -= Math.sin(u * 3.14) * mix(.2, .35, corre); pe = mix(.35, -.18, u); } A['t' + l] = [q, 0, 0]; A['s' + l] = [Math.max(0, j), 0, 0]; A['p' + l] = [clamp(pe, -.5, .7), 0, 0]; }
    const S = Math.cos(c._pf * 6.283), e = -.2 - corre * 1.15; A.uL = [S * a * .72, 0, -.08]; A.uR = [-S * a * .72, 0, .08]; A.fL = [e - Math.max(0, -S) * .2, 0, 0]; A.fR = [e - Math.max(0, S) * .2, 0, 0]; A.spine = [corre * .1, 0, 0]; A.chest = [.03 + corre * .08, S * .09, 0]; A.hips = [0, -S * .07, 0];
    if (P.medo) { const m = Math.sin(T * 1.7) * .5 + Math.sin(T * 2.9 + 1) * .5; A.spine[0] += .14 + m * .04; A.chest[2] = m * .06; A.uL[2] -= .16 + m * .05; A.uR[2] += .16 - m * .05; A.fL[0] -= .35 + m * .12; A.fR[0] -= .35 - m * .12; A.neck = [-.14, 0, 0]; A.head = [-.05, 0, m * .06]; }
    if (P.leva) { const y = .98 * c.s / .00173; c.ik.L = { p: [.1, y, .3], polo: [1, -.8, -.2] }; c.ik.R = { p: [-.1, y, .3], polo: [-1, -.8, -.2] }; }
    return [0, (hy < -.5 ? -.04 : hy) + corre * Math.sin(c._pf * 12.566) * .025, 0];
  },
  sentado: (A, T, c, P) => { senta(A, P); A.spine = [P.inc ?? .04, 0, 0]; const y = (P.h ?? .46); const m = P.maos ?? 'colo'; const S = c.s / .00173; if (m === 'colo') { c.ik.L = { p: [.13, y + .14, .3 * S], polo: [.5, -.4, -1] }; c.ik.R = { p: [-.13, y + .14, .3 * S], polo: [-.5, -.4, -1] }; } if (m === 'mesa') { c.ik.L = { p: [.17, P.my ?? .8, P.mz ?? .42], polo: [.8, -.7, -.5] }; c.ik.R = { p: [-.15, P.my ?? .8, (P.mz ?? .42) + (P.escreve ? Math.sin(T * 5) * .012 : 0)], polo: [-.8, -.7, -.5] }; if (P.escreve) A.head = [.28, 0, 0]; } if (m === 'volante') { c.ik.L = { p: [.17, P.my, P.mz], polo: [.8, -.7, 0] }; c.ik.R = { p: [-.17, P.my, P.mz], polo: [-.8, -.7, 0] }; } return [0, y + .085 * S - c.y0, 0]; },
  celular: (A, T, c, P) => { const sen = P.h != null; let y; if (sen) { senta(A, P); y = P.h + .085 - c.y0; } else bra(A); const b = c.y0 + (sen ? y : 0), S = c.s / .00173; A.spine = [.1, 0, 0]; A.head = [.4, 0, 0]; c.ik.R = { p: [-.045, b + .3 * S, .3 * S], polo: [-.6, -.9, -.4], m: [-.5, 0, 0] }; if (sen) c.ik.L = { p: [.06 + Math.sin(T * 2.3) * .006, b + .29 * S + Math.max(0, Math.sin(T * 3.1)) * .012, .31 * S], polo: [.6, -.9, -.4], m: [-.5, 0, 0] }; return [0, sen ? y : 0, 0]; },
  ligando: (A, T, c) => { bra(A); const y = c.y0; c.ik.R = { p: [-.12, y + .63, .1], polo: [-.8, -.8, .2] }; },
  // come só quando olha para a comida: se olha para alguém, fala ou ri, abaixa o lanche e para de mastigar
  comer: (A, T, c, P) => {
    senta(A, P); const y = (P.h ?? .46) + .085 - c.y0, S = c.s / .00173, b = c.y0 + y, dt = Math.min(.1, T - (c._tc ?? T)); c._tc = T; const come = !c.alvoCab && !c.falando && !(c.riso > 0) && !P.livreR; let f = c._bt ?? (P.f || 0) % 7.5;
    if (come) f = (f + dt) % 7.5; else if (f > 1 && f < 3.4) { if (f < 1.8) f = 2.6 + .8 * (1 - (f - 1) / .8); else if (f < 2.6) f = 2.6; f += dt; } else f = Math.min(f, .3); c._bt = f; c.mordendo = f > 1 && f < 3.4; c.mastiga = come && f > 2.5 && f < 5.4;
    const k = smooth(clamp((f - 1) / .8)) * (1 - smooth(clamp((f - 2.6) / .8))), a = (mix(.27, .5, k) + (c.falando ? Math.sin(T * 2.7) * .014 : 0)) * S; A.spine = [.06 + k * .06, 0, 0]; A.head = [(come ? .24 - k * .12 : 0) + (c.mastiga ? Math.sin(T * 8.6) * .012 : 0), 0, 0]; A.chest = [0, c.cab[0] * .22, 0]; const z = mix(.4, .235, k) * S;
    if (!P.livreL) c.ik.L = { p: [.075, b + a, z], polo: [.9, -.8, -.2], m: [-.3, 0, .2] }; else c.ik.L = P.livreL; if (!P.livreR) c.ik.R = { p: [-.075, b + a, z], polo: [-.9, -.8, -.2], m: [-.3, 0, -.2] }; else c.ik.R = P.livreR; return [0, y, 0];
  },
  // no chão depois do tombo: de bruços, e depois sentado olhando a mão ralada
  caido: (A, T, c) => { const S = c.s / .00173; A.hips = [1.42, .1, 0]; A.spine = [-.16, 0, 0]; A.chest = [-.12, 0, .04]; A.neck = [-.25, .15, 0]; A.head = [-.25, .25, 0]; A.tL = [-.1, 0, -.12]; A.sL = [.25, 0, 0]; A.tR = [-.55, -.3, .22]; A.sR = [1.0, 0, 0]; A.pL = [.9, 0, 0]; A.pR = [.7, 0, 0]; c.ik.L = { p: [.3, .05, .62 * S], polo: [1, .6, -.3] }; c.ik.R = { p: [-.3, .05, .5 * S], polo: [-1, .6, -.3] }; return [0, .15 - c.y0, 0]; },
  sentadoChao: (A, T, c, P) => { const S = c.s / .00173; A.hips = [-.2, 0, 0]; A.spine = [.24, 0, 0]; A.chest = [.12, 0, 0]; A.head = [P.maos === 'joelhos' ? 0 : .3, 0, 0]; A.tL = [-2.05, .3, 0]; A.sL = [1.36, 0, 0]; A.pL = [.62, 0, 0]; A.tR = [-2.15, -.3, 0]; A.sR = [1.56, 0, 0]; A.pR = [.6, 0, 0]; if (P.maos === 'joelhos') { c.ik.L = { p: [.17, .42 * S, .36 * S], polo: [1, -.4, -.4] }; c.ik.R = { p: [-.17, .45 * S, .33 * S], polo: [-1, -.4, -.4] }; } else if (P.maos === 'atras') { c.ik.L = { p: [.26, .04, -.26], polo: [.6, .2, -1] }; c.ik.R = { p: [-.26, .04, -.26], polo: [-.6, .2, -1] }; } else { c.ik.L = { p: [.07, .5 * S, .3 * S], polo: [1, -.8, 0], m: [-.6, 0, 0] }; c.ik.R = { p: [-.05, .47 * S, .27 * S], polo: [-1, -.8, 0] }; } return [0, .13 - c.y0, 0]; },
  agachado: (A, T, c, P) => { const S = c.s / .00173; A.tL = [-1.6, .22, 0]; A.sL = [2.3, 0, 0]; A.pL = [-.7, 0, 0]; A.tR = [-1.5, -.22, 0]; A.sR = [2.25, 0, 0]; A.pR = [-.7, 0, 0]; A.spine = [.3, 0, 0]; A.chest = [.12, 0, 0]; A.head = [-.15, 0, 0]; c.ik.L = { p: [.2, .52 * S, .3 * S], polo: [1, -.6, -.4] }; c.ik.R = P.mao ? { p: [-.1, .6 * S, .52 * S], polo: [-.8, -1, 0], m: [-.3, 0, 0] } : { p: [-.2, .52 * S, .3 * S], polo: [-1, -.6, -.4] }; return [0, .4 * S - c.y0, -.08]; },
  // de joelhos, sentado sobre os calcanhares, com as mãos juntas na frente do rosto e a cabeça baixa. Quase não se mexe
  // subindo uma escada de mão: braços e pernas alternados. P.sobe() devolve quantos metros já subiu
  escalando: (A, T, c, P) => { const S = c.s / .00173, f = (P.sobe?.() || 0) * 4.36, a = Math.sin(f), b = -a; A.spine = [.12, 0, a * .05]; A.chest = [.05, a * .06, 0]; A.head = [-.3, 0, 0]; A.tL = [-.75 - a * .55, .12, 0]; A.sL = [1.1 + a * .6, 0, 0]; A.pL = [-.2, 0, 0]; A.tR = [-.75 - b * .55, -.12, 0]; A.sR = [1.1 + b * .6, 0, 0]; A.pR = [-.2, 0, 0]; c.ik.L = { p: [.24, (1.32 + b * .17) * S, .36], polo: [1, -.8, -.3] }; c.ik.R = { p: [-.24, (1.32 + a * .17) * S, .36], polo: [-1, -.8, -.3] }; return [0, -.12 * S, 0]; },
  ajoelhado: (A, T, c, P) => { const S = c.s / .00173; A.tL = [-1.62, .16, 0]; A.sL = [2.72, 0, 0]; A.pL = [.75, 0, 0]; A.tR = [-1.62, -.16, 0]; A.sR = [2.72, 0, 0]; A.pR = [.75, 0, 0]; A.hips = [.1, 0, 0]; A.spine = [.3, 0, 0]; A.chest = [.22, 0, 0]; A.neck = [.2, 0, 0]; A.head = [.3, 0, 0]; const y = .82 * S + Math.sin(T * .9) * .003; c.ik.L = { p: [.035, y, .43 * S], polo: [1, -1, .1], m: [-.9, 0, .15] }; c.ik.R = { p: [-.035, y, .43 * S], polo: [-1, -1, .1], m: [-.9, 0, -.15] }; return [0, .24 * S - c.y0, -.06]; },
  inclinado: (A, T, c, P) => { bra(A); const S = c.s / .00173; A.hips = [.2, 0, 0]; A.tL = [-.42, .08, 0]; A.sL = [.42, 0, 0]; A.pL = [-.2, 0, 0]; A.tR = [-.42, -.08, 0]; A.sR = [.42, 0, 0]; A.pR = [-.2, 0, 0]; A.spine = [.26, 0, 0]; A.chest = [.1, 0, 0]; A.head = [-.2, 0, 0]; c.ik.L = { p: [.17, .55 * S, .25 * S], polo: [1, 0, -1] }; c.ik.R = P.mao ? { p: [-.1, .72 * S, .6 * S], polo: [-.8, -1, 0], m: [-.4, 0, 0] } : { p: [-.17, .55 * S, .25 * S], polo: [-1, 0, -1] }; return [0, -.045, -.06]; },
  pega: (A, T, c) => { const S = c.s / .00173; A.tL = [-1.15, .15, 0]; A.sL = [1.5, 0, 0]; A.pL = [-.35, 0, 0]; A.tR = [-1.15, -.15, 0]; A.sR = [1.5, 0, 0]; A.pR = [-.35, 0, 0]; A.spine = [.6, 0, 0]; A.chest = [.3, 0, 0]; c.ik.L = { p: [.11, .16, .42 * S], polo: [1, 0, -.4] }; c.ik.R = { p: [-.11, .16, .42 * S], polo: [-1, 0, -.4] }; return [0, .6 * S - c.y0, -.1]; },
  // reflexo do Kim escovando os dentes: a mão direita dele é a mesma do braço em primeira pessoa
  escovando: (A, T, c, P) => { const S = c.s / .00173; bra(A); A.head = [.04, 0, 0]; c.ik.R = { p: [(-.115 + (P.vai || 0)) * S, 1.36 * S, .2 * S], polo: [-1, -.55, .1], m: [-.35, 0, 0] }; },
  moto: (A, T, c, P) => { A.tL = [-1.12, .32, 0]; A.tR = [-1.12, -.32, 0]; A.sL = [1.35, 0, 0]; A.sR = [1.35, 0, 0]; A.spine = [P.inc ?? .16, 0, 0]; A.chest = [.1, 0, 0]; A.neck = [-.1, 0, 0]; if (P.guidao) { c.ik.L = { p: [P.guidao[0], P.guidao[1], P.guidao[2]], polo: [1, -.4, -.3] }; c.ik.R = { p: [-P.guidao[0], P.guidao[1], P.guidao[2]], polo: [-1, -.4, -.3] }; } if (P.abraca) { c.ik.L = { p: [P.abraca[0], P.abraca[1], P.abraca[2]], polo: [1, -.5, 0] }; c.ik.R = { p: [-P.abraca[0], P.abraca[1], P.abraca[2]], polo: [-1, -.5, 0] }; } return [0, (P.h ?? .8) - c.y0, 0]; },
  // varrendo: as duas mãos no cabo; a vassoura (c.vassoura) acompanha. P.para = parado com ela em pé; P.ameaca = ergue
  varrendo: (A, T, c, P) => {
    bra(A); const S = c.s / .00173, k = c._vk = mix(c._vk ?? 0, P.para || P.ameaca ? 0 : 1, .08), am = c._va = mix(c._va ?? 0, P.ameaca ? 1 : 0, .1), w = Math.sin(T * 2.9), x = w * .3 * k; A.spine = [.2 * k, w * .1 * k, 0]; A.chest = [.08 * k, w * .1 * k, 0]; A.head = [.22 * k, 0, 0]; A.tL = [-.1 * k, .08, 0]; A.tR = [.08 * k, -.08, 0]; A.sL = [.16 * k, 0, 0];
    const Vm = (a, b, q) => a.map((v, i) => mix(v, b[i], q)), cima = Vm(Vm([-.2, 1.42 * S, .3], [.12, 1.3 * S, .26], k), [-.3, 1.3 * S, .22], am), ponta = Vm(Vm([-.2, .03, .42], [-.18 + x, .03, .85], k), [-.05, 2.25 * S, .75], am), pt = (t) => Vm(cima, ponta, t);
    c.ik.R = { p: k > .5 ? pt(.38) : pt(mix(.18, .3, am)), polo: [-1, -.7, -.2] }; if (k > .15 || am > .3) c.ik.L = { p: k > .5 ? pt(.06) : pt(mix(.42, -.06, am)), polo: [1, -.7, -.2] };
    if (c.vassoura) { const v = c.vassoura, a = new THREE.Vector3(...cima), b = new THREE.Vector3(...ponta); v.position.copy(b); v.quaternion.setFromUnitVectors(v2.set(0, 1, 0), v1.copy(a).sub(b).normalize()); }
  },
  // deitado: cabeça para -z do corpo. h = altura do colchão; lado = quanto rola (0 = de costas); dobra = pernas encolhidas
  deitado: (A, T, c, P) => {
    const l = P.lado || 0, q = P.dobra ?? .35, S = c.s / .00173, h = P.h ?? .46, r = Math.sin(T * 1.15 + c.fase) * .02; A.hips = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -l).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.5708)); A.spine = [.05 + q * .1 + r, 0, 0]; A.chest = [r, 0, 0]; A.neck = [.1, 0, 0]; A.head = [.16, P.vira || 0, 0]; A.tL = [-q * 1.1, .06, 0]; A.sL = [q * 1.7, 0, 0]; A.tR = [-q * .8, -.06, 0]; A.sR = [q * 1.3, 0, 0]; A.pL = A.pR = [.5, 0, 0];
    if (Math.abs(l) > .6) { const g = Math.sign(l), z = P.hz ?? -.12; c.ik.L = { p: [g * .26 * S, h + (g > 0 ? .12 : .06), z - .34 * S], polo: [g, -.3, .8] }; c.ik.R = { p: [g * .23 * S, h + (g > 0 ? .06 : .12), z - .27 * S], polo: [g, -.3, .8] }; } else { A.uL = [-.1, 0, -.22]; A.fL = [-.2, 0, 0]; c.ik.R = { p: [-.02, h + .27 * S + r * .5, -.22 + (P.hz ?? -.12)], polo: [-1, -.2, .4] }; }
    return [0, h + (Math.abs(l) > .6 ? .15 : .1) * S - c.y0, P.hz ?? -.12];
  },
  // pedalando: pernas calculadas até cada pedal. P.pedal(lado) devolve [y, z] do tornozelo; P.guidao; P.h = altura do quadril
  pedalando: (A, T, c, P) => {
    const h = P.h ?? .86, z0 = P.z ?? -.2, S = c.s / .00173, L1 = c.o.sL.position.length(), L2 = c.o.pL.position.length(), hy = h + c.o.tL.position.y; A.spine = [P.inc ?? .22, 0, 0]; A.chest = [.12, 0, 0]; A.neck = [-.12, 0, 0]; A.head = [-.1, 0, 0];
    for (const l of ['L', 'R']) { const [y, z, x = 0] = P.pedal(l), dy = hy - y, dz = z - z0, D = clamp(Math.hypot(dy, dz), .2, (L1 + L2) * .995), j = Math.acos(clamp((D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1)), q = -(Math.atan2(dz, dy) + Math.atan2(L2 * Math.sin(j), L1 + L2 * Math.cos(j))); A['t' + l] = [q, 0, x * (l === 'L' ? 1 : -1)]; A['s' + l] = [j, 0, 0]; A['p' + l] = [clamp(-(q + j) + .12, -.7, .7), 0, 0]; }
    const g = P.guidao; c.ik.L = { p: [g[0], g[1], g[2]], polo: [1, -.6, -.2] }; if (!P.solta) c.ik.R = { p: [-g[0], g[1], g[2]], polo: [-1, -.6, -.2] }; void S; return [Math.sin((P.fase?.() || 0)) * .012, h - c.y0, z0];
  },
  // em pé no skate, de lado, pé esquerdo na frente. P.rema = empurrando com o pé de trás; P.guitarra = objeto tocado (preso no peito)
  // P.cai (0 a 1) = perdendo o equilíbrio
  skate: (A, T, c, P) => {
    const S = c.s / .00173, r = c._rm = mix(c._rm ?? 0, P.rema ? 1 : 0, .06), f = c._rf = (c._rf ?? 0) + (P.rema ? .075 : 0), b = Math.sin(T * 1.05) * .035 + Math.sin(T * .43) * .03, yaw = mix(-1.18, -.35, r), Q = P.cai || 0; A.hips = [.05 * r, yaw, b * .4 - Q * .3]; A.spine = [.1 + r * .16, .12, -b * .5 + Q * .35]; A.chest = [.05, .16, -b * .3 + Q * .3]; A.neck = [0, .3 * (1 - r), 0]; A.head = [.02, -(yaw + .5) + .1, 0];
    const j = .24 + Math.sin(T * 1.7) * .03 + r * .12 + Q * .3; A.tL = [-j, .45, .17]; A.sL = [j * 2, 0, 0]; A.pL = [-j, 0, -.15]; const g = Math.sin(f), e = Math.max(0, Math.cos(f)); A.tR = [mix(-j, -.1 - g * .5, r), mix(-.1, .1, r), mix(-.17, -.04, r)]; A.sR = [mix(j * 2, .2 + e * .75, r), 0, 0]; A.pR = [mix(-j, -.05 + g * .3, r), 0, mix(.15, 0, r)]; let h = .098 - (1 - Math.cos(j)) * .78 * S - .012;
    if (P.guitarra) { const G = P.guitarra, L = (x, y, z) => { const v = c.root.worldToLocal(G.localToWorld(new THREE.Vector3(x, y, z))); return [v.x, v.y, v.z]; }; G.updateWorldMatrix(true, false); const bt = Math.sin(T * (P.toque ?? 13)); c.ik.R = { p: L(.09 + bt * .012, .2 + bt * .055, .1), polo: [-.6, -1, -.6], m: [-.3, .3, 0] }; c.ik.L = { p: L(-.045, .72 + Math.sin(T * 1.6) * .05 + Math.sin(T * 3.7) * .02, .045), polo: [.6, -1, 0], m: [-.6, 0, .3] }; A.head[0] += Math.sin(T * 6.6) * .035; }
    else if (Q) { c.ik.L = { p: [.45, 1.25 * S + Math.sin(T * 14) * .1, .25], polo: [1, -.3, -.2] }; c.ik.R = { p: [-.45, 1.1 * S - Math.sin(T * 14) * .1, -.1], polo: [-1, -.3, -.2] }; } else { A.uL = [.1 - r * .3, 0, -.4 - b * 2]; A.uR = [.1 + r * .3, 0, .4 - b * 2]; A.fL = [-.35, 0, 0]; A.fR = [-.35, 0, 0]; }
    return [mix(-.03, 0, r), h, mix(-.02, 0, r)];
  },
  abraco: (A, T, c, P) => { bra(A); A.spine = [.1, 0, 0]; A.chest = [.08, 0, 0]; A.head = [.05, P.lado || 0, (P.lado || 0) * .4]; const h = P.alt ?? 1.2; if (P.alto) { c.ik.L = { p: [.1, h, .4], polo: [1, .1, .3] }; c.ik.R = { p: [-.1, h - .12 + Math.max(0, Math.sin(T * 7)) * .02 * (P.tapinha ? 1 : 0), .42], polo: [-1, -.1, .3] }; } else { c.ik.L = { p: [.13, h, .37], polo: [1, -.5, .2] }; c.ik.R = { p: [-.13, h + .05, .37], polo: [-1, -.5, .2] }; } },
  escrevendo: (A, T, c) => { bra(A); const w = T * 2.2; c.ik.R = { p: [-.24 + Math.sin(w) * .12, 1.5 + Math.sin(w * 3.3) * .04, .42], polo: [-1, -.7, 0] }; A.head = [-.12, 0, 0]; },
  explicando: (A, T, c) => { bra(A); const k = Math.sin(T * .9) * .5 + .5; c.ik.R = { p: [-.26 - k * .1, 1.08 + k * .14 + Math.sin(T * 3) * .02, .28], polo: [-1, -.8, -.2] }; A.hips = [0, Math.sin(T * .4) * .15, 0]; },
};
const env = (t, a, b, s = .35) => smooth(clamp(t / s)) * (1 - smooth(clamp((t - b) / s)));
const GESTOS = {
  comemora: (A, t, c) => { if (t > 2.2) return false; const k = env(t, 0, 1.7, .25), S = c.s / .00173, b = Math.abs(Math.sin(t * 7)) * .05; c.ik.L = { p: [.3, mix(1, 1.72 + b, k) * S, .12], polo: [1, -.3, -.2] }; c.ik.R = { p: [-.3, mix(1, 1.72 + b, k) * S, .12], polo: [-1, -.3, -.2] }; },
  soco: (A, t, c) => { if (t > 1.9) return false; const k = env(t, 0, 1.35, .4), m = c.alvoMao; if (!m || k < .04) return; const v = c.root.worldToLocal(new THREE.Vector3(...m)), S = c.s / .00173; c.ik.R = { p: [mix(-.24, v.x, k), mix(.85 * S, v.y, k), mix(.1, v.z, k)], polo: [-1, -.9, -.2], m: [0, 0, 0] }; },
  aceno: (A, t, c) => { if (t > 2.4) return false; const k = env(t, 0, 1.9); if (k > .02 && !c.po.guidao) c.ik.R = { p: [-.36 + Math.sin(t * 9) * .07 * k, mix(1, 1.62, k) * c.s / .00173, .22], polo: [-1, -.6, 0] }; else if (k > .02) c.ik.R = { p: [-.42 + Math.sin(t * 9) * .07 * k, c.o.hips.position.y + .72, .2], polo: [-1, -.6, 0] }; },
  // goleiro se esticando para um lado (c.lado: 1 = esquerda dele)
  defesa: (A, t, c) => { if (t > .95) return false; const k = env(t, 0, .6, .14), S = c.s / .00173, l = c.lado || 1; if (k > .03) { c.ik.L = { p: [(.3 + (l > 0 ? .4 : 0) * k) * S, mix(.9, l > 0 ? 1.05 : 1.2, k) * S, .28], polo: [1, -.3, -.2] }; c.ik.R = { p: [-(.3 + (l < 0 ? .4 : 0) * k) * S, mix(.9, l < 0 ? 1.05 : 1.2, k) * S, .28], polo: [-1, -.3, -.2] }; A.spine = [.12 * k, 0, -l * .28 * k]; A['t' + (l > 0 ? 'L' : 'R')] = [-.2 * k, 0, l * .5 * k]; } },
  // discussão: braços abertos cobrando explicação, dedo em riste e um "para com isso" com a mão
  discute: (A, t, c) => { if (t > 2.6) return false; const k = env(t, 0, 2.0, .28), S = c.s / .00173, b = Math.sin(t * 6.5) * .035 * k; if (k > .03) { c.ik.L = { p: [mix(.24, .42, k) * S, (mix(.92, 1.12, k) + b) * S, .3], polo: [1, -.8, -.3], m: [-.3, 0, .4] }; c.ik.R = { p: [-mix(.24, .42, k) * S, (mix(.92, 1.12, k) + b) * S, .3], polo: [-1, -.8, -.3], m: [-.3, 0, -.4] }; A.chest = [.1 * k, 0, 0]; } },
  acusa: (A, t, c) => { if (t > 2.8) return false; const k = env(t, 0, 2.2, .24), S = c.s / .00173; if (k > .03) c.ik.R = { p: [mix(-.24, -.14, k) * S, (mix(.92, 1.24, k) + Math.sin(t * 8) * .03 * k) * S, mix(.12, .5, k) * S], polo: [-1, -.8, -.1] }; A.spine = [.1 * k, 0, 0]; A.chest = [.08 * k, .12 * k, 0]; },
  nega: (A, t, c) => { if (t > 2.2) return false; const k = env(t, 0, 1.6, .26), S = c.s / .00173; if (k > .03) c.ik.L = { p: [(mix(.24, .16, k) + Math.sin(t * 7) * .1 * k) * S, mix(.92, 1.16, k) * S, mix(.12, .36, k)], polo: [1, -.8, -.1] }; A.head = A.head || [0, 0, 0]; A.head[1] += Math.sin(t * 8) * .16 * k; A.spine = [-.06 * k, 0, 0]; },
  // mão no ombro de alguém: c.alvoMao = ponto no mundo; fica até soltar (c.solta)
  ombro: (A, t, c) => { const k = c._ok = mix(c._ok ?? 0, c.solta ? 0 : 1, .07), m = c.alvoMao; if (c.solta && k < .03) { c._ok = 0; return false; } if (!m) return; const v = c.root.worldToLocal(new THREE.Vector3(...m)), S = c.s / .00173; c.ik.R = { p: [mix(-.24 * S, v.x, k), mix(.86 * S, v.y, k) + Math.sin(k * 3.14) * .1, mix(.08, v.z, k)], polo: [-.2, -1, -.2], m: [.5 * k, 0, 0] }; A.spine = [.2 * k, 0, 0]; A.chest = [.08 * k, 0, 0]; },
  cabisbaixo: (A, t, c) => { if (c.solta) return false; A.head = A.head || [0, 0, 0]; A.head[0] += .32 * smooth(clamp(t / 1.2)); },
  sim: (A, t) => { if (t > 1.3) return false; A.head = A.head || [0, 0, 0]; A.head[0] += Math.sin(t * 9) * .13 * env(t, 0, .9); },
  encolhe: (A, t, c) => { if (t > 2.2) return false; const k = env(t, 0, 1.6); const y = 1.12 * c.s / .00173; if (k > .05) { c.ik.L = { p: [mix(.2, .33, k), y, .2], polo: [.6, -1, -.4] }; c.ik.R = { p: [-mix(.2, .33, k), y, .2], polo: [-.6, -1, -.4] }; } A.head = A.head || [0, 0, 0]; A.head[2] += .12 * k; },
  aponta: (A, t, c) => { if (t > 2.2) return false; const k = env(t, 0, 1.6); if (k > .05) c.ik.R = { p: [-.18, 1.25, .5 * k + .1], polo: [-1, -.7, 0] }; },
};
export { POSES, GESTOS };
