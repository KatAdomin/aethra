// GATOS E BOLSA — o gato preto, o filhote e a bolsa de viagem do Kim. Tudo com peças simples presas em juntas.
import { THREE, clamp, mix, smooth } from '../core/kit.js';
import { audio } from '../core/audio.js';
const P = 0x2a282f, P2 = 0x37343e, ROSA = 0x4a3438, OLHO = 0xc9c04e;
const E = Math.exp;

const cabecaDe = (b, fil) => { // origem na nuca, focinho para +z
  const k = fil ? 1.12 : 1; b.blob(0, .012, .045, .05 * k, .044 * k, .05 * k, P, { det: 1, irr: .05, j: .08, col2: P2 }); b.box(0, -.022, .083, .042, .03, .03, P2, { top: [.8, .8] }); b.box(0, -.002, .097, .012, .008, .01, ROSA);
  for (const s of [-1, 1]) { b.box(s * .03, .038, .03, .036, .052, .022, P, { top: [.12, .2], rz: -s * .22, rx: -.12 }); b.box(s * .03, .044, .0425, .018, .03, .003, ROSA, { top: [.1, 1], rz: -s * .22, rx: -.12 }); for (const y of [-.012, -.004]) b.box(s * .05, y, .088, .06, .0012, .0012, 0x8d888c, { rz: s * (y < -.01 ? -.12 : .1) }); }
};
const olhosDe = (b) => { for (const s of [-1, 1]) b.box(s * .022, .002, .0875, .022, .02, .006, OLHO, { ry: s * .28, rz: -s * .06, j: 0, top: [.8, 1] }); }, pupilasDe = (b) => { for (const s of [-1, 1]) b.box(s * .0225, .003, .0915, .007, .018, .004, 0x0c0b0d, { ry: s * .28, j: 0 }); };

// poses: h = altura do quadril; inc = inclinação do corpo (+ = frente baixa); rola = deitado de lado
// f/ff = pata da frente (cima, baixo); t/tt = pata de trás; cab = cabeça; r = rabo (curva por junta)
const POSE = {
  pe: { h: .205, inc: 0, f: .12, ff: -.2, t: -.35, tt: .72, cab: -.05, r: [-.9, .35, .3, .3] },
  senta: { h: .085, inc: -.66, f: .62, ff: .02, t: -.95, tt: 2.45, cab: .55, r: [1.25, .0, .05, .1] },
  abaixa: { h: .15, inc: .2, f: -.7, ff: 1.0, t: -.95, tt: 1.75, cab: .35, r: [-.25, .1, .1, .1] },
  deita: { h: .062, inc: .03, rola: .5, f: -1.35, ff: -.1, t: -1.5, tt: 2.7, cab: .75, r: [.12, .0, .0, .0] },
  mergulha: { h: .2, inc: 1.35, f: -1.3, ff: .1, t: .6, tt: .3, cab: -.4, r: [-.6, .3, .2, .2] },
};
export class Gato {
  constructor(w, { filhote = false } = {}) {
    const m = (p, fn, o) => { const g = w.movel([0, 0, 0], fn, { sombra: true, seed: filhote ? 7 : 3, ...o }); g.position.set(...p); return g; }, S = { sombra: false }; this.w = w; this.filhote = filhote; this.g = new THREE.Group(); w.scene.add(this.g); this.g.scale.setScalar(filhote ? .56 : 1); const L = filhote ? .88 : 1;
    this.corpo = new THREE.Group(); this.g.add(this.corpo); const t = m([0, 0, 0], (b) => { b.blob(0, .005, .0, .058, .062, .085, P, { det: 1, irr: .05, col2: P2 }); b.blob(0, .012, .13 * L, .05, .055, .125 * L, P, { det: 1, irr: .05, col2: P2 }); b.blob(0, .012, .24 * L, .052, .06, .07, P, { det: 1, irr: .05, col2: P2 }); b.tubo([[0, .03, .26 * L], [0, .062, .3 * L], [0, .085, .325 * L]], .034, P, 6); }); this.corpo.add(t);
    this.cab = new THREE.Group(); this.cab.position.set(0, .088, .315 * L); this.corpo.add(this.cab); this.cabM = m([0, 0, 0], (b) => cabecaDe(b, filhote)); this.olhos = m([0, 0, 0], olhosDe, { luz: true }); this.pup = m([0, 0, 0], pupilasDe, S); this.cab.add(this.cabM, this.olhos, this.pup); if (filhote) this.cab.scale.setScalar(1.32);
    this.pt = [[1, 1], [-1, 1], [1, 0], [-1, 0]].map(([s, f]) => { const c = m([s * .034, f ? -.012 : -.008, f ? .25 * L : .0], (b) => { b.box(0, -.1, 0, f ? .026 : .032, .11, f ? .03 : .042, P, { top: [1.15, f ? 1.2 : 1.5] }); }, S), x = m([0, -.095, 0], (b) => { b.box(0, -.095, 0, .02, .1, .021, P, { top: [1.2, 1.3] }); b.box(0, -.105, .009, .027, .016, .04, P2); }, S); c.add(x); this.corpo.add(c); return { c, x, s, f }; });
    this.rab = []; let pai = this.corpo, pos = [0, .03, -.075]; for (let i = 0; i < 4; i++) { const q = m(pos, (b) => b.cyl(0, 0, .0, .0125 - i * .0016, .0115 - i * .0018, .085, 5, P, { axis: 'z' }), S); q.rotation.y = 0; pai.add(q); this.rab.push(q); pai = q; pos = [0, 0, .08]; } this.dirRabo = Math.PI;
    this.e = { ...POSE.pe, r: [...POSE.pe.r], rola: 0 }; this.pose = 'pe'; this.fase = 0; this.v = 0; this.t = filhote ? 2 : 0; this.alvo = null; this.oy = 0; this.ox = 0; this.pisca = 2; this.k = 8; this.toca = 0; this.dorme = false; w.up.push((dt) => this.atualizar(dt)); this.luz();
  }
  get p() { return this.g.position; }
  // no escuro um gato preto some: isto puxa o pelo para um cinza azulado, sem mexer nos olhos
  realce(k) { for (const m of this.pelo ||= this.pecas()) { const c = m.geometry.attributes.color, b = m.userData.cor ||= c.array.slice(), T = c.array instanceof Uint8Array ? 255 : 1; for (let i = 0; i < b.length; i++) c.array[i] = Math.min(T, b[i] * k * [.8, .98, 1.3, 1][c.itemSize === 4 ? i % 4 : i % 3]) ; c.needsUpdate = true; } return this; }
  pecas() { const l = []; this.g.traverse((m) => { if (m.geometry?.attributes.color && !this.olhos.getObjectById(m.id) && !this.pup.getObjectById(m.id)) l.push(m); }); return l; }
  luz() { const p = this.p; this.w.clarear(this.g, p.x, p.y + .4, p.z, .05); return this; }
  // 'dorme' = deitado de olhos fechados; 'come' = abaixado, mastigando
  por(n) { if (this._al) this.dorme = this.come = this._al = false; const a = { dorme: 'deita', come: 'abaixa' }[n]; if (a) { this[n] = this._al = true; n = a; } this.pose = n; return this; } olhar(a) { this.alvo = a; return this; }
  em(x, y, z, ry = 0) { this.p.set(x, y, z); this.g.rotation.y = ry; this.cam = null; this.v = 0; return this; }
  // corre ou anda por pontos [x, z]; piso(x, z) dá a altura do chão
  seguir(pts, vel, { piso = null, fim = null } = {}) { this.cam = { pts, vel, i: 0, piso, fim }; this.por('pe'); return this; }
  ir(pts, vel, o = {}) { return new Promise((ok) => this.seguir(pts, vel, { ...o, fim: ok })); }
  vira(x, z) { this.quer = Math.atan2(x - this.p.x, z - this.p.z); return this; }
  tapinhas(n = 3) { this.toca = n * .42; return this; }
  pula() { this.salto = 0; return this; }
  miau(v = 1) { audio.sfx('miau', this.p.toArray(), { k: this.filhote ? 1.55 : 1, v: undefined }); this.abre = .55; void v; return this; }
  mostra(on) { this.g.visible = on; return this; }
  atualizar(dt) {
    if (!this.g.visible) return; this.t += dt; const e = this.e, T = this.t, c = this.cam; let alvoV = 0;
    if (c) { const [x, z] = c.pts[c.i], p = this.p, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), ult = c.i === c.pts.length - 1; alvoV = ult ? Math.min(c.vel, d * 5 + .25) : c.vel; let g = Math.atan2(dx, dz) - this.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); this.g.rotation.y += g * (1 - E(-dt * 9)); this.v = mix(this.v, alvoV, 1 - E(-dt * 7)); const st = Math.min(d, this.v * dt); if (d > 1e-4) { p.x += dx / d * st; p.z += dz / d * st; } if (c.piso) p.y = mix(p.y, c.piso(p.x, p.z), 1 - E(-dt * 14)); if (d - st < (ult ? .02 : .2)) { if (ult) { this.cam = null; c.fim?.(); } else c.i++; } }
    else if (!this.guiado) { this.v = mix(this.v, 0, 1 - E(-dt * 10)); if (this.quer != null) { let g = this.quer - this.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); this.g.rotation.y += g * (1 - E(-dt * 5)); if (Math.abs(g) < .02) this.quer = null; } }
    const esc = this.filhote ? .56 : 1, vr = this.v / esc, corre = smooth(clamp((vr - 1.6) / 1.4)), anda = clamp(vr / .35); this.fase += this.v * dt / esc * mix(15, 9.2, corre);
    const A = POSE[this.pose] || POSE.pe, k = 1 - E(-dt * this.k); for (const n of ['h', 'inc', 'f', 'ff', 't', 'tt', 'cab']) e[n] = mix(e[n], A[n], k); e.rola = mix(e.rola, A.rola || 0, k); A.r.forEach((v, i) => { e.r[i] = mix(e.r[i], v, k); });
    const F = this.fase, resp = this.dorme ? Math.sin(T * 1.3) * .0006 : Math.sin(T * 2.6) * .0016; let sy = 0, sp = 0; if (this.salto != null) { this.salto += dt * 2.4; const s = this.salto; if (s >= 1) this.salto = null; else { sy = Math.sin(s * 3.14) * .16; sp = Math.cos(s * 3.14) * -.35; } }
    const gal = Math.sin(F) * corre; this.corpo.position.set(this.ox, e.h + resp + Math.abs(Math.sin(F)) * .012 * anda * (1 - corre) + Math.max(0, gal) * .05 + sy + this.oy, -.13 + (this.pose === 'senta' ? .02 : 0)); this.corpo.rotation.set(e.inc + Math.cos(F) * .17 * corre + sp, 0, e.rola);
    for (const q of this.pt) { let u, l; if (q.f) { u = e.f; l = e.ff; } else { u = e.t; l = e.tt; } if (this.pose === 'senta' || this.pose === 'abaixa' || this.pose === 'mergulha') void 0;
      const f1 = F + (q.s > 0 ? 0 : 3.14) + (q.f ? 0 : 1.6), f2 = F + (q.f ? 0 : 2.5) + q.s * .35, wA = Math.sin(f1) * .42 * anda * (1 - corre), wG = Math.sin(f2) * .95 * corre; u += wA + wG; l += Math.max(0, Math.cos(f1)) * .6 * anda * (1 - corre) * (q.f ? 1 : .6) + Math.max(0, Math.cos(f2)) * 1.0 * corre;
      if (q.f && q.s > 0 && this.toca > 0) { const s = Math.abs(Math.sin(this.toca / .42 * 3.14)); u = mix(u, -1.15 - e.inc, s); l = mix(l, -.15, s); } q.c.rotation.x = u; q.x.rotation.x = l; }
    if (this.toca > 0) this.toca -= dt;
    this.rab.forEach((q, i) => { const s = Math.sin(T * (this.pose === 'senta' ? 1.1 : 1.9) - i * .7) * (this.dorme ? .02 : .16) * (.5 + i * .3) * (1 - corre * .5); q.rotation.set(i ? -e.r[i] * (1 - corre * .7) : -e.r[0] * mix(1, .25, corre) * -1, i ? s : Math.PI + s + (this.pose === 'senta' ? .7 : 0), 0, 'YXZ'); });
    // cabeça: segue um ponto do mundo ou a pose; comendo, mastiga baixo
    let hx = e.cab, hy = 0; if (this.alvo && !this.dorme) { const a = typeof this.alvo === 'function' ? this.alvo() : this.alvo, h = this.cab.getWorldPosition(new THREE.Vector3()), dx = a.x - h.x, dy = a.y - h.y, dz = a.z - h.z; let y = Math.atan2(dx, dz) - this.g.rotation.y; y = Math.atan2(Math.sin(y), Math.cos(y)); hy = clamp(y, -1.25, 1.25); hx = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -.85, .7) - e.inc; } if (this.pose === 'abaixa' && this.come) hx += .25 + Math.sin(T * 13) * .07;
    if (this.abre > 0) { this.abre -= dt; hx -= .18 * Math.sin(clamp(this.abre / .55) * 3.14); } const kc = 1 - E(-dt * 7); this.cab.rotation.x = mix(this.cab.rotation.x, hx, kc); this.cab.rotation.y = mix(this.cab.rotation.y, hy, kc); this.cab.rotation.z = mix(this.cab.rotation.z, -e.rola * .8, kc);
    this.pisca -= dt; if (this.pisca < -.12) this.pisca = 1.8 + Math.random() * 4; const fe = this.dorme || this.pisca < 0; this.olhos.visible = this.pup.visible = !fe;
  }
}

// ---------- a bolsa de viagem ---------- em pé no chão: base em y=0, costas para -z (lado que encosta no Kim)
export const BOLSA = { w: .34, h: .4, d: .2 };
export function criarBolsa(w, { gatos = 0, alcas = true } = {}) {
  const C = 0x4a5240, C2 = 0x3b4234, K = 0x2b2622, g = new THREE.Group(); w.scene.add(g); const peca = (fn) => { const q = w.movel([0, 0, 0], fn, { seed: 6 }); g.add(q); return q; }, { w: W, h: H, d: D } = BOLSA;
  peca((b) => { b.box(0, 0, 0, W, .03, D, C2, { top: [1.02, 1.02] }); for (const s of [-1, 1]) { b.box(s * (W / 2 - .008), .02, 0, .016, H - .02, D, C, { top: [1, .95] }); b.box(0, .02, s * (D / 2 - .008), W, H - .02, .016, C, { top: [.98, 1] }); } b.box(0, .24, 0, W - .03, .01, D - .03, 0x1d1b1c); b.box(0, .25, -D / 2 + .02, W - .04, H - .26, .008, 0xb9a67c, { occ: false }); b.box(0, .05, D / 2 + .03, .24, .17, .06, C2, { top: [.95, .8] }); b.box(0, .2, D / 2 + .032, .25, .03, .068, C, { top: [.96, .9] }); b.box(0, .185, D / 2 + .066, .03, .035, .008, 0x9a8a5a); for (const s of [-1, 1]) { b.box(s * .1, .02, D / 2 + .004, .022, H - .04, .01, K); b.box(s * (W / 2 + .022), .04, .01, .045, .15, .12, C2, { top: [.7, .9] }); } if (alcas) for (const s of [-1, 1]) b.tubo([[s * .09, H - .03, -D / 2], [s * .11, H - .02, -D / 2 - .035], [s * .12, H * .55, -D / 2 - .05], [s * .12, .06, -D / 2 - .01]], .013, K, 4); });
  const aba = w.movel([0, 0, 0], (b) => { b.box(0, 0, D / 2 + .005, W + .015, .022, D + .025, C, { top: [.97, .97] }); b.box(0, -.075, D + .016, W + .01, .09, .014, C, { top: [1, 1] }); for (const s of [-1, 1]) b.box(s * .1, -.09, D + .024, .024, .1, .008, K); b.box(0, -.006, D / 2 + .005, W - .02, .006, D, 0xb9a67c, { occ: false }); b.box(0, -.07, D + .007, W - .02, .075, .004, 0xb9a67c, { occ: false }); }, { seed: 8 }); aba.position.set(0, H, -D / 2); g.add(aba);
  const o = { g, aba, abre: (k) => { aba.rotation.x = -k * 2.15; }, bichos: [] };
  // cabeça e duas patinhas apoiadas na borda; sai(k): 0 = escondido, 1 = para fora
  for (let i = 0; i < gatos; i++) {
    const fil = i === 1, G = new THREE.Group(), e = fil ? .74 : 1, x = gatos === 1 ? 0 : fil ? .085 : -.07; g.add(G); const m = (fn, op) => { const q = w.movel([0, 0, 0], fn, { sombra: false, seed: 5, ...op }); return q; }, cab = new THREE.Group(); cab.add(m((b) => cabecaDe(b, fil)), m(olhosDe, { luz: true }), m(pupilasDe)); cab.position.set(0, .06, .02); G.add(cab); G.add(m((b) => b.blob(0, -.01, -.005, .046, .08, .044, P, { det: 1, irr: .05, col2: P2 })));
    const pat = [-1, 1].map((s) => { const q = m((b) => { b.box(0, -.012, -.02, .026, .024, .08, P, {}); b.box(0, -.016, .028, .03, .026, .03, P2); b.box(0, -.05, .032, .024, .045, .018, P, {}); }); q.position.set(s * .042, .0, .06); G.add(q); return q; }); G.scale.setScalar(e);
    const b = { G, cab, k: 0, alvo: 0, x, fil, t: i * 2, olha: [0, 0], quer: [0, 0], prox: 1, sai: (v) => { b.alvo = v; }, miau: () => { audio.sfx('miau', G.getWorldPosition(new THREE.Vector3()).toArray(), { k: fil ? 1.55 : 1 }); b.boca = .5; } }; G.visible = false; o.bichos.push(b);
    w.up.push((dt) => { b.t += dt; b.k = mix(b.k, b.alvo, 1 - E(-dt * 4.2)); G.visible = b.k > .03; if (!G.visible) return; const s = smooth(b.k); G.position.set(x, H - .15 + s * .15 + Math.sin(b.t * 2.4) * .0015, .035); pat.forEach((q, j) => { const v = smooth(clamp(b.k * 1.5 - .45)); q.position.y = mix(-.07, .008, v); q.rotation.x = mix(-1.1, 0, v) + Math.sin(b.t * 1.3 + j) * .03; }); b.prox -= dt; if (b.prox < 0) { b.prox = 1.2 + Math.random() * 2.4; b.quer = [(Math.random() - .5) * 1.5, (Math.random() - .6) * .4]; } if (b.boca > 0) { b.boca -= dt; } const q = 1 - E(-dt * 3.5); b.olha[0] = mix(b.olha[0], b.fixo ? b.fixo[0] : b.quer[0], q); b.olha[1] = mix(b.olha[1], b.fixo ? b.fixo[1] : b.quer[1], q); cab.rotation.set(b.olha[1] - (b.boca > 0 ? .2 : 0), b.olha[0], Math.sin(b.t * .9) * .05, 'YXZ'); });
  }
  o.luz = (x, y, z, min = .05) => { w.clarear(g, x, y, z, min); return o; };
  // presa nas costas de alguém (osso do peito): a frente da bolsa fica virada para trás
  o.vestir = (kim) => { kim.o.chest.add(g); g.position.set(0, -.3, -.225); g.rotation.set(.05, Math.PI, 0); return o; };
  return o;
}
export const maca = (b, y = 0) => { b.blob(0, y + .036, 0, .04, .037, .04, 0xa8433a, { det: 1, irr: .05, j: .07, col2: 0x8a332c }); b.cyl(0, y + .066, 0, .003, .002, .02, 4, 0x4a3426); };
export const miolo = (b) => { b.cyl(0, 0, 0, .024, .011, .028, 7, 0xe4d6a8); b.cyl(0, .028, 0, .011, .023, .026, 7, 0xe4d6a8); b.cyl(0, .052, 0, .026, .016, .008, 7, 0xa8433a); b.cyl(0, -.006, 0, .014, .026, .008, 7, 0xa8433a); b.cyl(0, .058, 0, .003, .002, .018, 4, 0x4a3426); };
