// O CACHORRO DA ESTAÇÃO — porte médio, caramelo, focinho escuro e uma orelha que cai. Mesma ideia dos gatos: peças simples presas em juntas.
import { THREE, clamp, mix, smooth } from '../core/kit.js';
import { audio } from '../core/audio.js';
const C = 0xb8804a, C2 = 0xa06c3c, CL = 0xd9b688, ESC = 0x3b2b26, E = Math.exp, PI = Math.PI;
// h = altura do quadril; inc = inclinação do tronco; f/ff = pata da frente (cima, baixo); t/tt = pata de trás; n = pescoço; cab = cabeça; r = rabo; rola = deitado de lado
const POSE = {
  pe: { h: .365, inc: 0, f: .08, ff: -.1, t: -.28, tt: .52, n: 0, cab: 0, r: .75, rola: 0 },
  senta: { h: .15, inc: -.78, f: .74, ff: .02, t: -1.02, tt: 2.42, n: .5, cab: .24, r: -.35, rola: 0 },
  deita: { h: .112, inc: 0, f: -1.42, ff: -.12, t: -1.5, tt: 2.75, n: .1, cab: -.02, r: -.1, rola: .16 },
  dorme: { h: .105, inc: .02, f: -1.45, ff: -.05, t: -1.45, tt: 2.7, n: 1.5, cab: -1.05, r: -.15, rola: .3 },
  cheira: { h: .35, inc: .1, f: .02, ff: -.16, t: -.34, tt: .6, n: 1.62, cab: -.55, r: .6, rola: 0 },
  come: { h: .35, inc: .12, f: -.05, ff: -.1, t: -.34, tt: .6, n: 1.75, cab: -.6, r: .5, rola: 0 },
  medo: { h: .29, inc: .04, f: -.38, ff: .55, t: -.62, tt: 1.15, n: .55, cab: -.3, r: -1.1, rola: 0 },
  brinca: { h: .375, inc: .42, f: -1.55, ff: .1, t: -.62, tt: .62, n: -.35, cab: -.25, r: 1.1, rola: 0 },
};
const cabeca = (b) => { // origem na nuca, focinho para +z
  b.blob(0, .03, .05, .078, .074, .088, C, { det: 1, irr: .04, j: .06, col2: C2 }); b.box(0, -.022, .15, .068, .058, .12, ESC, { top: [.82, .92], j: .05 }); b.box(0, .03, .125, .05, .03, .07, 0x5a4030, { top: [.8, .7] }); b.box(0, .02, .208, .034, .024, .022, 0x1b1517, { top: [.8, .8] });
  for (const s of [-1, 1]) { b.box(s * .042, .072, .098, .024, .012, .014, C2, { rz: s * -.3, occ: false }); b.box(s * .047, -.01, .1, .02, .04, .05, C, { occ: false }); }
};
const olhos = (b) => { for (const s of [-1, 1]) b.box(s * .042, .044, .121, .021, .021, .012, 0x1d1412, { occ: false }); };
const brilho = (b) => { for (const s of [-1, 1]) b.box(s * .042 + .004, .057, .1285, .005, .005, .002, 0xe8dccb, { occ: false }); };
export class Cachorro {
  constructor(w) {
    const S = { sombra: false, seed: 9 }, m = (p, fn, o) => { const g = w.movel([0, 0, 0], fn, { sombra: true, seed: 9, ...o }); g.position.set(...p); return g; }; this.w = w; this.g = new THREE.Group(); w.scene.add(this.g); this.corpo = new THREE.Group(); this.g.add(this.corpo);
    this.corpo.add(m([0, 0, 0], (b) => { const o = { det: 1, irr: .04, j: .07 }; b.blob(0, .012, .0, .102, .106, .13, C, { ...o, col2: C2 }); b.blob(0, .008, .15, .1, .102, .16, C, { ...o, col2: CL }); b.blob(0, .008, .31, .116, .13, .135, C, { ...o, col2: C2 }); b.blob(0, -.035, .385, .074, .085, .07, CL, o); b.box(0, .098, .16, .05, .02, .34, C2, { top: [.4, .9], occ: false }); }));
    // pescoço com uma articulação e a cabeça na ponta
    this.pes = new THREE.Group(); this.pes.position.set(0, .055, .36); this.corpo.add(this.pes); this.pes.add(m([0, 0, 0], (b) => { b.tubo([[0, -.05, -.04], [0, .04, .015], [0, .12, .065]], .08, C, 7); b.tubo([[0, -.06, .03], [0, .02, .08], [0, .08, .105]], .046, CL, 5); }));
    this.cab = new THREE.Group(); this.cab.position.set(0, .112, .058); this.cab.scale.setScalar(1.22); this.pes.add(this.cab); this.cab.add(m([0, 0, 0], cabeca), this.ol = m([0, 0, 0], olhos, { luz: false, sombra: false }), this.br = m([0, 0, 0], brilho, { luz: true }));
    this.boca = m([0, -.028, .1], (b) => { b.box(0, -.014, .052, .05, .014, .1, ESC, { occ: false }); b.box(0, -.001, .06, .03, .006, .1, 0xb0605f, { occ: false }); }, S); this.cab.add(this.boca);
    // a orelha direita fica dobrada para a frente; a esquerda cai um pouco
    this.or = [-1, 1].map((s) => { const q = m([s * .056, .088, .02], (b) => { if (s < 0) { b.box(0, 0, 0, .05, .062, .022, C2, { top: [.7, .7], occ: false }); b.box(0, .036, .022, .044, .04, .014, C2, { rx: 2.5, top: [.5, .8], occ: false }); } else b.box(.012, -.078, .004, .05, .095, .018, C2, { top: [1, .9], occ: false }); }, S); this.cab.add(q); return q; });
    this.pt = [[1, 1], [-1, 1], [1, 0], [-1, 0]].map(([s, f]) => { const c = m([s * .062, f ? -.02 : -.015, f ? .33 : -.01], (b) => { b.box(0, -.2, 0, f ? .044 : .054, .225, f ? .052 : .082, C, { top: [1.2, f ? 1.3 : 1.5] }); }, S), x = m([0, -.195, 0], (b) => { b.box(0, -.195, 0, .034, .205, .038, f ? CL : C, { top: [1.2, 1.25] }); b.box(0, -.212, .016, .046, .03, .068, CL, { top: [.9, .85] }); }, S); c.add(x); c.scale.set(1.22, .87, 1.15); this.corpo.add(c); return { c, x, s, f }; });
    this.rab = []; let pai = this.corpo, pos = [0, .06, -.1]; for (let i = 0; i < 4; i++) { const q = m(pos, (b) => b.cyl(0, 0, 0, .021 - i * .0025, .019 - i * .0032, .095, 6, i > 2 ? CL : C, { axis: 'z' }), S); pai.add(q); this.rab.push(q); pai = q; pos = [0, 0, .088]; }
    // manta feita com os tecidos: aparece quando o Kim agasalha os animais
    this.manta = m([0, 0, 0], (b) => { const v = (x, y, z) => new THREE.Vector3(x, y, z), P = (i, z) => { const a = (i / 6 - .5) * 3.5; return v(Math.sin(a) * .14, .008 + Math.cos(a) * .142, z); }; for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const z = .0 + k * .085; b.quad(P(i, z + .085), P(i + 1, z + .085), P(i + 1, z), P(i, z), (i + k) % 3 ? 0x5f7480 : 0xb09058, { sub: 0, j: .05 }); } }, S); this.corpo.add(this.manta); this.manta.visible = false;
    this.e = { ...POSE.pe }; this.pose = 'pe'; this.fase = 0; this.v = 0; this.t = 0; this.alvo = null; this.feliz = .25; this.fz = .25; this.k = 7; this.pisca = 2; this.lingua = 0; this.dorme = false; w.up.push((dt) => this.atualizar(dt)); this.luz();
  }
  get p() { return this.g.position; }
  luz() { const p = this.p; this.w.clarear(this.g, p.x, p.y + .5, p.z, .05); return this; }
  por(n) { this.pose = n; this.dorme = n === 'dorme'; return this; } olhar(a) { this.alvo = a; return this; }
  em(x, y, z, ry = 0) { this.p.set(x, y, z); this.g.rotation.y = ry; this.cam = null; this.v = 0; this.quer = null; return this; }
  mostra(on) { this.g.visible = on; return this; }
  seguir(pts, vel, { piso = null, fim = null } = {}) { this.cam = { pts, vel, i: 0, piso, fim }; if (this.pose !== 'cheira' || vel > .8) this.pose = 'pe'; this.dorme = false; return this; }
  ir(pts, vel, o = {}) { return new Promise((ok) => this.seguir(pts, vel, { ...o, fim: ok })); }
  vira(x, z) { this.quer = Math.atan2(x - this.p.x, z - this.p.z); return this; }
  late(n = 1, v = 1) { for (let i = 0; i < n; i++) (this.lats ||= []).push(i * .34 + .01); this.latV = v; return this; }
  gane() { audio.sfx('ganido', this.p.toArray()); return this; }
  posCabeca(o = new THREE.Vector3()) { return this.cab.getWorldPosition(o); }
  atualizar(dt) {
    if (!this.g.visible) return; this.t += dt; const e = this.e, T = this.t, c = this.cam;
    if (c) { const [x, z] = c.pts[c.i], p = this.p, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), ult = c.i === c.pts.length - 1, V = ult ? Math.min(c.vel, d * 4 + .3) : c.vel; let g = Math.atan2(dx, dz) - this.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); this.g.rotation.y += g * (1 - E(-dt * 8)); this.v = mix(this.v, V * clamp(Math.cos(g) + .5, .25, 1), 1 - E(-dt * 5)); const st = Math.min(d, this.v * dt); if (d > 1e-4) { p.x += dx / d * st; p.z += dz / d * st; } if (c.piso) p.y = mix(p.y, c.piso(p.x, p.z), 1 - E(-dt * 14)); if (d - st < (ult ? .04 : .3)) { if (ult) { this.cam = null; c.fim?.(); } else c.i++; } }
    else { this.v = mix(this.v, 0, 1 - E(-dt * 9)); if (this.quer != null) { let g = this.quer - this.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); this.g.rotation.y += g * (1 - E(-dt * 5)); if (Math.abs(g) < .03) this.quer = null; } }
    const corre = smooth(clamp((this.v - 2.5) / 1.1)), anda = clamp(this.v / .35); this.fase += this.v * dt * mix(8.6, 5.2, corre); const A = POSE[this.pose] || POSE.pe, k = 1 - E(-dt * this.k); for (const n in e) e[n] = mix(e[n], A[n], k);
    const F = this.fase, resp = Math.sin(T * (this.dorme ? 1.4 : 2.4)) * (this.dorme ? .004 : .002), gal = Math.sin(F) * corre; let sy = 0; if (this.salto != null) { this.salto += dt * 2.2; if (this.salto >= 1) this.salto = null; else sy = Math.sin(this.salto * PI) * .22; }
    this.corpo.position.set(0, e.h + resp + Math.abs(Math.sin(F)) * .016 * anda * (1 - corre) + Math.max(0, gal) * .09 + sy, -.17); this.corpo.rotation.set(e.inc + Math.cos(F) * .15 * corre, Math.sin(T * this.vb) * .06 * this.fz * (this.pose === 'pe' ? 1 : .3), e.rola);
    for (const q of this.pt) { let u = q.f ? e.f : e.t, l = q.f ? e.ff : e.tt; const f1 = F + (q.s > 0 ? 0 : PI) + (q.f ? 0 : PI), f2 = F + (q.f ? 0 : 2.6) + q.s * .3; u += Math.sin(f1) * .4 * anda * (1 - corre) + Math.sin(f2) * .92 * corre; l += Math.max(0, Math.cos(f1)) * .62 * anda * (1 - corre) * (q.f ? 1 : .7) + Math.max(0, Math.cos(f2)) * 1.05 * corre; if (!q.f && q.s > 0) { u += e.rola * .4; } q.c.rotation.set(u, 0, q.f && this.pose === 'brinca' ? q.s * .2 : 0); q.x.rotation.x = l; }
    // rabo: quanto mais contente, mais rápido e mais aberto
    this.fz = mix(this.fz, this.dorme ? 0 : this.feliz, 1 - E(-dt * 3)); this.vb = mix(5, 13, this.fz); this.fr = (this.fr || 0) + dt * this.vb; this.rab.forEach((q, i) => { const s = Math.sin(this.fr - i * .55) * (.08 + this.fz * .42) * (i ? .7 : 1); q.rotation.set(i ? -(e.r > 0 ? .28 : -.04) * (1 - corre * .6) : e.r * mix(1, .5, corre), i ? s : PI + s, 0, 'YXZ'); });
    // latidos: a boca abre junto com o som
    let ab = 0; if (this.lats?.length) { this.lats = this.lats.map((t) => t - dt); if (this.lats[0] <= 0) { this.lats.shift(); this.lt = .2; audio.sfx('latido', this.p.toArray(), { v: .42 * (this.latV ?? 1) }); } } if (this.lt > 0) { this.lt -= dt; ab = Math.sin(clamp(this.lt / .2) * PI); } const of = this.lingua && !this.dorme ? (.5 + .5 * Math.sin(T * 15)) * .12 + .14 : 0; this.boca.rotation.x = ab * .5 + of; this.boca.visible = this.boca.rotation.x > .04;
    // cabeça: olha para um ponto ou segue a pose
    let hx = e.cab, hy = 0, n = e.n; if (this.alvo && !['dorme', 'cheira', 'come'].includes(this.pose)) { const a = typeof this.alvo === 'function' ? this.alvo() : this.alvo; if (a) { const h = this.cab.getWorldPosition(this._h ||= new THREE.Vector3()), dx = a.x - h.x, dy = a.y - h.y, dz = a.z - h.z; let y = Math.atan2(dx, dz) - this.g.rotation.y; y = Math.atan2(Math.sin(y), Math.cos(y)); hy = clamp(y, -1.2, 1.2); hx = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -.95, .6) - e.inc - n; } } if (this.pose === 'cheira') { hy += Math.sin(T * 2.2) * .35; hx += Math.sin(T * 9) * .04; } if (this.pose === 'come') hx += Math.sin(T * 9) * .09; hx -= ab * .22;
    const q = 1 - E(-dt * 6); this.pes.rotation.x = mix(this.pes.rotation.x, n, q); this.cab.rotation.x = mix(this.cab.rotation.x, hx, q); this.cab.rotation.y = mix(this.cab.rotation.y, hy, q); this.cab.rotation.z = mix(this.cab.rotation.z, (this.tomba || 0) - e.rola * .6, 1 - E(-dt * 4));
    this.or.forEach((o, i) => { o.rotation.x = (this.pose === 'medo' ? -.7 : 0) - corre * .5 + Math.cos(F * (corre > .5 ? 1 : 2)) * .12 * anda; o.rotation.z = (i ? .32 + Math.sin(T * 1.3) * .03 : .1) * (i ? 1 : -1); });
    this.pisca -= dt; if (this.pisca < -.12) this.pisca = 1.6 + Math.random() * 4; this.ol.visible = this.br.visible = !(this.dorme || this.pisca < 0);
  }
}
