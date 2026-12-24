// O FAZENDEIRO DE OLHO — patrulha, visão, suspeita, perseguição e procura. O mesmo sistema serve para o Kim e para o gato.
// Ele só enxerga na direção em que está virado e nada por trás de paredes; ver alguém leva um tempo, que cresce com a distância.
import { THREE, clamp, mix } from '../core/kit.js';
import { audio } from '../core/audio.js';
import { ui } from '../core/ui.js';
import { enxerga, Rota } from '../core/rota.js';
import { CASINHA } from '../world/sitio.js';
import { FAZENDEIRO2 as TF } from '../content/fuga.js';
const PI = Math.PI, E = Math.exp, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), um = (L) => L[Math.random() * L.length | 0];
export const PORTA_CASA = [CASINHA[0], CASINHA[1] + 3.1];
// lugares por onde ele passa, e para onde olha quando chega
export const RONDA = [[0, -6, 0, 0], [2, -22, -14, -14], [-3.4, -31, -14, -31], [24, -13, 40, -20], [24, -33, 14, -31], [-24, -14, -40, -20], [-24, -34, -44, -30], [0, -45, 0, -10], [20, -47, 30, -47], [23.6, -56, 34, -55], [24, -66, 34, -64], [23.6, -80, 34, -80], [24.5, -97, 40, -100], [-19, -45.6, -40, -30], [14, -3.5, 14, -13], [-14, -3.6, -14, -13], [40, -4, 40, -20], [-40, -4, -40, -20], [17, -50.4, 20, -70]];

export class Vigia {
  // alvo(): {p, alturas: [y…], alto, v, on}. alcance em metros
  constructor(d, w, F, { alvo, alcance = 19, corre = 4.05, ronda = RONDA, aoPegar = null, aoVer = null, falas = {} } = {}) {
    Object.assign(this, { d, w, F, alvo, alcance, corre, ronda, aoPegar, aoVer }); this.fl = { ouve: TF.quem, viu: TF.viu, perdeu: TF.perdeu, ...falas }; this.rota = w.rota ||= new Rota(w, [-58, -120, 58, 0]); this.estado = 'parado'; this.s = 0; this.tv = 0; this.sem = 0; this.visto = null; this.ult = []; this.tf = 0; this.ign = 0; this.giro = 0; this.vendo = 0; this.risco = 0; this.on = true; this.cp = new THREE.Vector3(); F.fantasma = true; F.vq = null;
    d.processo((dt) => { if (this.on === null) return true; if (this.on) this.passo(dt); }).catch(() => { });
  }
  get p() { return this.F.root.position; }
  fim() { this.on = null; this.F.olhar(null); }
  diz(L, forca = false) { if (this.tf > 0 && !forca) return; this.tf = 3.2; if (!this.d._av) this.d.solta(['fazendeiro', Array.isArray(L) ? um(L) : L]); }
  vai(x, z, vel) { const R = this.rota.acha(this.p.x, this.p.z, x, z); this.ir = [x, z]; this.tr = 0; if (R) this.F.seguir(R, vel); else this.F.cam = null; return !!R; }
  para() { this.F.cam = null; }
  muda(e) { this.estado = e; this.t = 0; this.k = 0; this.F.olhar(null); this.F.humor(e === 'persegue' || e === 'embaixo' ? 1 : e === 'suspeita' || e === 'procura' ? .5 : .1); return this; }
  // quanto dele dá para ver agora: 0 = nada, 1 = está na cara
  ve() {
    const a = this.alvo(); if (!a?.on) return 0; const h = this.F.posCabeca(this.cp), dx = a.p.x - h.x, dz = a.p.z - h.z, l = Math.hypot(dx, dz); if (l > this.alcance) return 0; const g = Math.abs(ang(Math.atan2(dx, dz) - this.F.root.rotation.y - this.giro)), campo = this.estado === 'persegue' ? 1.5 : l < 4 ? 1.35 : .92; if (g > campo && l > 1.3) return 0;
    let n = 0; for (const y of a.alturas) if (enxerga(this.w, h.x, h.y - .05, h.z, a.p.x, a.p.y + y, a.p.z)) n++; const q = n / a.alturas.length; if (q < .5) return 0; return q * (l < 4.5 ? 1 : mix(.85, .2, (l - 4.5) / (this.alcance - 4.5))) * (g > campo * .7 ? .6 : 1);
  }
  // um barulho que ele escuta de longe e vai conferir
  ouvir(x, z, { longe = 60, fala = true } = {}) { if (['parado', 'dorme', 'sai', 'persegue'].includes(this.estado) || Math.hypot(x - this.p.x, z - this.p.z) > longe) return false; this.ign = 0; if (this.estado === 'embaixo') { if (this.mi-- > 0) this.k = Math.max(0, this.k - 2.5); return true; } // miar segura ele mais um pouco, mas não para sempre
    this.muda('investiga'); this.foco = [x, z]; this.para(); if (fala) this.diz(this.fl.ouve); return true; }
  escolhe() { const { x, z } = this.p, a = this.alvo(), L = this.ronda.map((q, i) => [q, i]).filter(([q, i]) => !this.ult.includes(i) && Math.hypot(q[0] - x, q[1] - z) > 9).map(([q, i]) => { const da = a?.on ? Math.hypot(q[0] - a.p.x, q[1] - a.p.z) : 40, dl = Math.hypot(q[0] - x, q[1] - z); return [q, i, (.35 + Math.random()) * (da < 30 ? 1.5 : 1) * (da < 9 ? .4 : 1) / (1 + dl / 34)]; }).sort((m, n) => n[2] - m[2]); const [q, i] = L[0]; this.ult.push(i); if (this.ult.length > Math.min(5, this.ronda.length - 2)) this.ult.shift(); return q; }
  ronde() { this.muda('patrulha'); this.pq = this.escolhe(); this.vai(this.pq[0] + (Math.random() - .5) * 1.6, this.pq[1] + (Math.random() - .5) * 1.6, 1.55); return this; }
  // sai da casinha para ver o que foi aquele barulho; volta e dorme se não achar ninguém
  sai(x, z, aoDormir) { this.muda('investiga'); this.foco = [x, z]; this.casa = aoDormir; this.s = 0; this.p.set(PORTA_CASA[0], 0, PORTA_CASA[1]); this.F.root.visible = true; this.F.root.rotation.y = 0; }
  olheEmVolta(dt, amp = 1) { this.giro = mix(this.giro, Math.sin(this.t * 1.15) * amp, 1 - E(-dt * 4)); const a = this.F.root.rotation.y + this.giro, p = this.p; this._ov ||= new THREE.Vector3(); this._ov.set(p.x + Math.sin(a) * 5, 1.45, p.z + Math.cos(a) * 5); this.F.olhar(this._ov); }
  passo(dt) {
    const F = this.F, p = this.p, a = this.alvo(), l = a ? Math.hypot(a.p.x - p.x, a.p.z - p.z) : 99; this.t += dt; this.tf -= dt; this.ign -= dt; this.portas(dt); if (this.estado === 'parado' || this.estado === 'dorme') { this.s = 0; this.risco = 0; return; }
    const v = this.vendo = this.ign > 0 ? 0 : this.ve(), pega = this.estado === 'persegue'; if (v > 0) { this.s = Math.min(1, this.s + v * (l < 5 ? 2.4 : 1.25) * (this.estado === 'suspeita' || this.estado === 'procura' ? 1.25 : 1) * dt); this.visto = [a.p.x, a.p.z]; this.sem = 0; } else { this.s = Math.max(0, this.s - .22 * dt); this.sem += dt; if (a?.on && a.v > 3 && l < 7 && !pega && this.ign < 0) this.s = Math.min(.6, this.s + .55 * dt); }
    // o quanto ele está perto de achar alguém: é isso que os gatos sentem
    { const dir = a ? Math.abs(ang(Math.atan2(a.p.x - p.x, a.p.z - p.z) - F.root.rotation.y)) : 9, ap = clamp((25 - l) / 21) * (dir < 1.2 ? .8 : .42); this.risco = pega ? 1 : a?.on ? clamp(Math.max(ap, this.s * 1.1)) : 0; }
    if (!pega && this.estado !== 'embaixo' && this.s >= 1) { this.muda('persegue'); this.para(); this.rea = .55; F.gesto('acusa'); this.diz(this.fl.viu, true); audio.sfx('flagra'); this.aoVer?.(); }
    else if (['patrulha', 'olha', 'investiga'].includes(this.estado) && this.s > .34 && v > 0) { this.muda('suspeita'); this.para(); this.diz(this.fl.ouve); }
    const st = this.estado;
    if (st === 'patrulha') { this.giro = mix(this.giro, Math.sin(this.t * .7) * .42, 1 - E(-dt * 2)); if (!F.cam) this.muda('olha').dur = 2 + Math.random() * 3; }
    else if (st === 'olha') { if (this.pq) F.vira(Math.atan2(this.pq[2] - p.x, this.pq[3] - p.z), dt * 3); this.olheEmVolta(dt); if (this.t > this.dur) { this.giro = 0; this.ronde(); } }
    else if (st === 'suspeita') { this.giro = 0; const q = this.visto; if (this.t < 1.1) { F.vira(Math.atan2(q[0] - p.x, q[1] - p.z), dt * 5); this._ov ||= new THREE.Vector3(); F.olhar(this._ov.set(q[0], 1.2, q[1])); } else if (!this.k) { this.k = 1; this.vai(q[0], q[1], 1.9); } else if (!F.cam || this.t > 14) { this.muda('procura'); this.foco = q; this.n = 1; } else if (this.s < .08 && this.sem > 2.6) { this.diz(this.fl.perdeu); this.ronde(); } }
    else if (st === 'investiga') { this.giro = Math.sin(this.t * .9) * .3; if (!this.k && this.t > .7) { this.k = 1; if (!this.vai(this.foco[0], this.foco[1], this.casa ? 3 : 2.7)) this.k = 2; } else if (this.k && (!F.cam || this.k > 1)) { this.muda('procura'); this.n = this.casa ? 3 : 1; } else if (!this.k) F.vira(Math.atan2(this.foco[0] - p.x, this.foco[1] - p.z), dt * 5); }
    else if (st === 'procura') { if (F.cam) { this.giro = Math.sin(this.t * 1.1) * .45; } else { this.olheEmVolta(dt, 1.15); this.k += dt; if (this.k > 2.3) { this.k = 0; if (this.n-- > 0) { const c = this.foco || [p.x, p.z]; for (let i = 0; i < 12; i++) { const r = 3.5 + Math.random() * 5, b = Math.random() * 6.283, x = c[0] + Math.sin(b) * r, z = c[1] + Math.cos(b) * r; if (this.rota.livre(x, z) && this.vai(x, z, 2)) break; } } else { this.giro = 0; if (this.casa) { this.muda('volta'); this.diz(this.fl.volta || this.fl.perdeu, true); this.vai(...PORTA_CASA, 1.7); } else { this.diz(this.fl.perdeu); this.ronde(); } } } } }
    else if (st === 'volta') { this.giro = Math.sin(this.t * .8) * .3; if (!F.cam) { const f = this.casa; this.casa = null; this.muda('dorme'); this.giro = 0; f?.(); } }
    else if (st === 'persegue') {
      this.giro = 0; if ((this.rea -= dt) > 0) { F.vira(Math.atan2(a.p.x - p.x, a.p.z - p.z), dt * 7); return; } this.tr += dt; const ve = v > 0, al = ve || this.sem < .7 ? [a.p.x, a.p.z] : this.visto; if (a.alto && l < 5.5) { this.muda('embaixo'); return; }
      if (l < 6 && ve && this.rota.reto(p.x, p.z, a.p.x, a.p.z)) { F.seguir([al], this.corre); this.tr = 0; } else if (!F.cam || this.tr > .45) { if (!F.cam || Math.hypot(al[0] - (this.ir?.[0] ?? 1e3), al[1] - (this.ir?.[1] ?? 1e3)) > .8) this.vai(al[0], al[1], this.corre); this.tr = 0; }
      if (this.t > 3.6) { this.t = 0; this.diz(this.fl.viu); } if (l < .95 && Math.abs(a.p.y - p.y) < .9 && a.on) { this.para(); this.muda('parado'); this.aoPegar?.(); return; }
      if (this.sem > 2.4 && (!F.cam || this.sem > 6)) { this.muda('procura'); this.foco = this.visto; this.n = 2; this.s = .3; this.diz(this.fl.perdeu); }
    } else if (st === 'embaixo') { // o gato subiu: ele fica reclamando lá de baixo até cansar
      if (!a.alto) { this.s = 1; this.muda('persegue'); this.rea = .15; return; } if (!this.sub) { this.sub = 1; this.mi = 2; this.vai(a.p.x, a.p.z, 3); } this.k += dt; if (!F.cam || l < 1.9) { this.para(); F.vira(Math.atan2(a.p.x - p.x, a.p.z - p.z), dt * 6); this._ov ||= new THREE.Vector3(); F.olhar(this._ov.set(a.p.x, a.p.y + .2, a.p.z)); if (!F.ges) F.gesto(um(['discute', 'acusa', 'nega'])); if (this.t > 3.4) { this.t = 0; this.diz(this.fl.alto || this.fl.viu); } }
      if (this.k > 11) { this.sub = 0; this.s = 0; this.ign = 3.5; this.diz(this.fl.cansou || this.fl.perdeu, true); this.ronde(); }
    }
    if (st !== 'embaixo') this.sub = 0;
  }
  // abre os portõezinhos por onde passa e fecha depois
  portas(dt) { for (const k in this.w.portoes) { const o = this.w.portoes[k], perto = Math.hypot(this.p.x - o.x, this.p.z - o.z) < 1.9 && this.F.root.visible && this.estado !== 'parado'; o.vig = perto; } void dt; }
}
// os portõezinhos giram sozinhos até a posição certa. Chamar uma vez por mundo
export function cuidaPortoes(w) { w.up.push((dt) => { for (const k in w.portoes) { const o = w.portoes[k], alvo = o.aberto || o.vig ? 1 : 0; if (Math.abs(o.giro - alvo) > .002) { if (o.vig && !o.aberto && o.giro < .02) audio.sfx('rangido', [o.x, 1, o.z], { v: .05 }); o.pe(mix(o.giro, alvo, 1 - E(-dt * 5))); } if (o.bloco) o.bloco.off = o.aberto || o.giro > .5; } }); }
// '?' e '!' em cima dele: mostra se ele desconfiou ou se está atrás de alguém
const SINAL = (t) => `<svg viewBox="0 0 48 48" aria-hidden="true"><text x="24" y="37" text-anchor="middle" font-family="Alegreya,serif" font-weight="700" font-size="40" fill="currentColor">${t}</text></svg>`, DUV = SINAL('?'), EXC = SINAL('!');
export function sinais(d, V, extra = () => []) { const m = new THREE.Vector3(); d.processo(() => { if (V.on === null) { ui.marcos([]); return true; } const L = extra() || []; if (V.F.root.visible && d.livre) { const st = V.estado, on = st === 'persegue' || st === 'embaixo' ? EXC : ['suspeita', 'investiga', 'procura'].includes(st) || V.s > .12 ? DUV : null; if (on) { V.F.posCabeca(m); m.y += .42; L.unshift({ p: m, txt: '', icone: on }); } } ui.marcos(L); }).catch(() => { }); }
// os gatos sentem quando ele está chegando perto do Kim: miam mais vezes e mais alto conforme o perigo
export function alertaDosGatos(d, V, { quem = () => [] } = {}) { let t = 1.5, n0 = 0; d.processo((dt) => { if (V.on === null) { ui.alerta(0); return true; } const r = V.on ? V.risco : 0, n = !d.livre ? 0 : r > .72 ? 3 : r > .42 ? 2 : r > .2 ? 1 : 0; ui.alerta(n); if (n > n0) t = Math.min(t, .12); n0 = n; if (!n) return; t -= dt; if (t <= 0) { t = [0, 3.8, 1.8, .75][n] * (.85 + Math.random() * .3); const L = quem(); audio.sfx('miado', null, { k: L.length > 1 && Math.random() < .5 ? 1.55 : 1, g: [0, .6, 1, 1.5][n], urg: (n - 1) / 2 }); for (const g of L) { g.abre = .55; if (n > 1) g.por('pe'); } } }).catch(() => { }); }
