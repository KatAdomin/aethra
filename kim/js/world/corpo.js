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
  olhar(alvo) { this.alvoCab = alvo; return this; }          // Vector3, função que devolve Vector3 ou null
  posCabeca(v = new THREE.Vector3()) { this.o.head.getWorldPosition(v); v.y += .1; return v; }
  prender(obj, osso, p = [0, 0, 0], r = [0, 0, 0]) { obj.position.set(...p); obj.rotation.set(...r); this.o[osso].add(obj); return obj; }
  // anda por uma lista de pontos [x,z] (y opcional por função)
  seguir(pts, vel = 1.2, { volta = false, fim = null, espera = 0 } = {}) { this.cam = { pts, vel, volta, fim, i: 0, d: 1, espera, t: espera }; return this; }
  andarPara(x, z, vel = 1.2) { return new Promise((ok) => this.seguir([[x, z]], vel, { fim: ok })); }
  anda(dt) {
    const c = this.cam; if (!c) { this.vel = mix(this.vel, 0, 1 - Math.exp(-dt * 8)); return; } if (c.t > 0) { c.t -= dt; return; }
    const [tx, tz] = c.pts[c.i], p = this.root.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), st = c.vel * dt; this.vira(Math.atan2(dx, dz), dt * 7);
    if (d <= st + .02) { p.x = tx; p.z = tz; if (c.i + c.d >= c.pts.length || c.i + c.d < 0) { if (c.volta === 'circulo') c.i = 0; else if (c.volta) { c.d *= -1; c.i += c.d; c.t = c.espera; } else { this.cam = null; c.fim?.(1); return; } } else c.i += c.d; } else { p.x += dx / d * st; p.z += dz / d * st; }
    this.vel = mix(this.vel, c.vel, 1 - Math.exp(-dt * 8));
  }
  vira(a, k) { const r = this.root.rotation; let d = a - r.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.y += d * clamp(k); return Math.abs(d); }
  atualizar(dt) {
    if (!this.root.visible || !this.ativo) return; this.anda(dt); const T = this.fase += dt; const A = {}, P = this.po; let hy = 0, hz = 0, hx = 0; this.ik = {}; const falar = this.falando ? 1 : 0;
    let nome = this.pose; if (this.vel > .15 && (nome === 'parado')) nome = 'andar'; const resp = Math.sin(T * 1.7) * .012;
    const f = POSES[nome] || POSES.parado; const h = f(A, T, this, P) || [0, 0, 0]; hx = h[0]; hy = h[1]; hz = h[2];
    A.chest = A.chest || [0, 0, 0]; A.chest[0] += resp; A.head = A.head || [0, 0, 0]; if (falar) { A.head[0] += Math.sin(T * 5.3) * .035; A.head[1] += Math.sin(T * 2.1) * .05; A.chest[1] += Math.sin(T * 1.9) * .03; }
    if (this.riso > 0) { this.riso -= dt; const k = Math.min(1, this.riso * 2); A.chest[0] += (.1 + Math.sin(T * 21) * .035) * k; A.head[0] += (-.16 + Math.sin(T * 21 + 1) * .05) * k; }
    if (this.ges) { this.gt += dt; const g = GESTOS[this.ges]; if (!g || g(A, this.gt, this) === false) this.ges = null; }
    // olhar da cabeça
    let ly = 0, lp = 0; if (this.alvoCab) { const a = typeof this.alvoCab === 'function' ? this.alvoCab() : this.alvoCab; if (a) { this.posCabeca(v1); v2.copy(a).sub(v1); let y = Math.atan2(v2.x, v2.z) - this.root.rotation.y - (A.spine?.[1] || 0) - (A.chest?.[1] || 0) - (A.hips?.[1] || 0); y = Math.atan2(Math.sin(y), Math.cos(y)); if (Math.abs(y) < 2) { ly = clamp(y, -1.05, 1.05); lp = clamp(-Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), -.5, .6); } } }
    const kc = 1 - Math.exp(-dt * 4.5); this.cab[0] = mix(this.cab[0], ly, kc); this.cab[1] = mix(this.cab[1], lp, kc); A.head[1] += this.cab[0] * .65; A.neck = A.neck || [0, 0, 0]; A.neck[1] += this.cab[0] * .35; A.head[0] += this.cab[1] * .8 + Math.sin(T * .6) * .015;
    const k = this.primeira ? 1 : 1 - Math.exp(-dt * (nome === 'andar' ? 16 : P.k || 7)); this.primeira = false;
    for (const n of OSSOS) { const e = A[n] || [0, 0, 0]; q1.copy(E3(...e)); if (this.ik[n[1]] && (n[0] === 'u' || n[0] === 'f')) continue; this.o[n].quaternion.slerp(q1, k); }
    const H = this.o.hips.position; H.x = mix(H.x, hx, k); H.y = mix(H.y, this.y0 + hy, k); H.z = mix(H.z, hz, k);
    for (const l in this.ik) this.resolver(l, this.ik[l], P.kik ? 1 - Math.exp(-dt * P.kik) : k);
    // piscar e boca
    this.pisca -= dt; if (this.pisca < -.13) this.pisca = 2 + this.r() * 4; if (this.olhos) this.olhos.scale.y = P.dormindo ? .12 : this.pisca < 0 ? .12 : 1; if (this.boca) { const t = falar ? .5 + .5 * Math.sin(T * 17) * Math.sin(T * 7.3) : this.riso > .2 ? 1 : 0; this.boca.scale.y = mix(this.boca.scale.y, 1 + t * 3.4, 1 - Math.exp(-dt * 25)); }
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
  andar: (A, T, c) => { const v = c.vel, corre = clamp((v - 2) / 2), F = c.fw = (c.fw || c.fase) + (v > 0 ? .0 : 0); c._pw = (c._pw ?? c.fase) + (T - (c._tw ?? T)) * (2.6 + v * 2.55); c._tw = T; const s = Math.sin(c._pw), k = clamp(v / 1.3, .4, 1.25), a = .48 * k; A.tL = [-s * a - corre * .25, 0, 0]; A.tR = [s * a - corre * .25, 0, 0]; A.sL = [Math.max(0, Math.sin(c._pw - 1.9)) * (.75 + corre * .7) * k + corre * .3, 0, 0]; A.sR = [Math.max(0, -Math.sin(c._pw - 1.9)) * (.75 + corre * .7) * k + corre * .3, 0, 0]; A.uL = [s * a * .75, 0, -.08]; A.uR = [-s * a * .75, 0, .08]; const e = -.22 - corre * 1.1; A.fL = [e - Math.max(0, -s) * .2, 0, 0]; A.fR = [e - Math.max(0, s) * .2, 0, 0]; A.chest = [.03 + corre * .12, s * .09, 0]; A.hips = [0, -s * .07, 0]; return [0, -.018 + Math.abs(Math.cos(c._pw)) * .028 * k - corre * .02, 0]; },
  sentado: (A, T, c, P) => { senta(A, P); A.spine = [P.inc ?? .04, 0, 0]; const y = (P.h ?? .46); const m = P.maos ?? 'colo'; const S = c.s / .00173; if (m === 'colo') { c.ik.L = { p: [.13, y + .14, .3 * S], polo: [.5, -.4, -1] }; c.ik.R = { p: [-.13, y + .14, .3 * S], polo: [-.5, -.4, -1] }; } if (m === 'mesa') { c.ik.L = { p: [.17, P.my ?? .8, P.mz ?? .42], polo: [.8, -.7, -.5] }; c.ik.R = { p: [-.15, P.my ?? .8, (P.mz ?? .42) + (P.escreve ? Math.sin(T * 5) * .012 : 0)], polo: [-.8, -.7, -.5] }; if (P.escreve) A.head = [.28, 0, 0]; } if (m === 'volante') { c.ik.L = { p: [.17, P.my, P.mz], polo: [.8, -.7, 0] }; c.ik.R = { p: [-.17, P.my, P.mz], polo: [-.8, -.7, 0] }; } return [0, y + .085 * S - c.y0, 0]; },
  celular: (A, T, c, P) => { const sen = P.h != null; let y; if (sen) { senta(A, P); y = P.h + .085 - c.y0; } else bra(A); const b = c.y0 + (sen ? y : 0), S = c.s / .00173; A.spine = [.1, 0, 0]; A.head = [.4, 0, 0]; c.ik.R = { p: [-.045, b + .3 * S, .3 * S], polo: [-.6, -.9, -.4], m: [-.5, 0, 0] }; if (sen) c.ik.L = { p: [.06 + Math.sin(T * 2.3) * .006, b + .29 * S + Math.max(0, Math.sin(T * 3.1)) * .012, .31 * S], polo: [.6, -.9, -.4], m: [-.5, 0, 0] }; return [0, sen ? y : 0, 0]; },
  ligando: (A, T, c) => { bra(A); const y = c.y0; c.ik.R = { p: [-.12, y + .63, .1], polo: [-.8, -.8, .2] }; },
  comer: (A, T, c, P) => { senta(A, P); const y = (P.h ?? .46) + .085 - c.y0, S = c.s / .00173, b = c.y0 + y; const f = (T + (P.f || 0)) % 7.5, k = smooth(clamp((f - 1) / .8)) * (1 - smooth(clamp((f - 2.6) / .8))), a = mix(.27, .5, k) * S; A.spine = [.06 + k * .06, 0, 0]; A.head = [k * .1 + (f > 2.6 && f < 5 ? Math.sin(T * 9) * .015 : 0), 0, 0]; const z = mix(.4, .235, k) * S; if (!P.livreL) c.ik.L = { p: [.075, b + a, z], polo: [.9, -.8, -.2], m: [-.3, 0, .2] }; else c.ik.L = P.livreL; if (!P.livreR) c.ik.R = { p: [-.075, b + a, z], polo: [-.9, -.8, -.2], m: [-.3, 0, -.2] }; else c.ik.R = P.livreR; return [0, y, 0]; },
  moto: (A, T, c, P) => { A.tL = [-1.12, .32, 0]; A.tR = [-1.12, -.32, 0]; A.sL = [1.35, 0, 0]; A.sR = [1.35, 0, 0]; A.spine = [P.inc ?? .16, 0, 0]; A.chest = [.1, 0, 0]; A.neck = [-.1, 0, 0]; if (P.guidao) { c.ik.L = { p: [P.guidao[0], P.guidao[1], P.guidao[2]], polo: [1, -.4, -.3] }; c.ik.R = { p: [-P.guidao[0], P.guidao[1], P.guidao[2]], polo: [-1, -.4, -.3] }; } if (P.abraca) { c.ik.L = { p: [P.abraca[0], P.abraca[1], P.abraca[2]], polo: [1, -.5, 0] }; c.ik.R = { p: [-P.abraca[0], P.abraca[1], P.abraca[2]], polo: [-1, -.5, 0] }; } return [0, (P.h ?? .8) - c.y0, 0]; },
  abraco: (A, T, c, P) => { bra(A); A.spine = [.1, 0, 0]; A.chest = [.08, 0, 0]; A.head = [.05, P.lado || 0, (P.lado || 0) * .4]; const h = P.alt ?? 1.2; if (P.alto) { c.ik.L = { p: [.1, h, .4], polo: [1, .1, .3] }; c.ik.R = { p: [-.1, h - .12 + Math.max(0, Math.sin(T * 7)) * .02 * (P.tapinha ? 1 : 0), .42], polo: [-1, -.1, .3] }; } else { c.ik.L = { p: [.13, h, .37], polo: [1, -.5, .2] }; c.ik.R = { p: [-.13, h + .05, .37], polo: [-1, -.5, .2] }; } },
  escrevendo: (A, T, c) => { bra(A); const w = T * 2.2; c.ik.R = { p: [-.24 + Math.sin(w) * .12, 1.5 + Math.sin(w * 3.3) * .04, .42], polo: [-1, -.7, 0] }; A.head = [-.12, 0, 0]; },
  explicando: (A, T, c) => { bra(A); const k = Math.sin(T * .9) * .5 + .5; c.ik.R = { p: [-.26 - k * .1, 1.08 + k * .14 + Math.sin(T * 3) * .02, .28], polo: [-1, -.8, -.2] }; A.hips = [0, Math.sin(T * .4) * .15, 0]; },
};
const env = (t, a, b, s = .35) => smooth(clamp(t / s)) * (1 - smooth(clamp((t - b) / s)));
const GESTOS = {
  aceno: (A, t, c) => { if (t > 2.4) return false; const k = env(t, 0, 1.9); if (k > .02 && !c.po.guidao) c.ik.R = { p: [-.36 + Math.sin(t * 9) * .07 * k, mix(1, 1.62, k) * c.s / .00173, .22], polo: [-1, -.6, 0] }; else if (k > .02) c.ik.R = { p: [-.42 + Math.sin(t * 9) * .07 * k, c.o.hips.position.y + .72, .2], polo: [-1, -.6, 0] }; },
  sim: (A, t) => { if (t > 1.3) return false; A.head = A.head || [0, 0, 0]; A.head[0] += Math.sin(t * 9) * .13 * env(t, 0, .9); },
  encolhe: (A, t, c) => { if (t > 2.2) return false; const k = env(t, 0, 1.6); const y = 1.12 * c.s / .00173; if (k > .05) { c.ik.L = { p: [mix(.2, .33, k), y, .2], polo: [.6, -1, -.4] }; c.ik.R = { p: [-mix(.2, .33, k), y, .2], polo: [-.6, -1, -.4] }; } A.head = A.head || [0, 0, 0]; A.head[2] += .12 * k; },
  aponta: (A, t, c) => { if (t > 2.2) return false; const k = env(t, 0, 1.6); if (k > .05) c.ik.R = { p: [-.18, 1.25, .5 * k + .1], polo: [-1, -.7, 0] }; },
};
export { POSES, GESTOS };
