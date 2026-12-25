// DIRETOR — executa as cenas como roteiros assíncronos que param junto com a pausa.
// Tudo que "espera" passa por aqui, então pausar ou sair para o menu nunca deixa cena solta.
import { engine } from './engine.js';
import { jogador } from './player.js';
import { entrada } from './input.js';
import { audio } from './audio.js';
import { ui } from './ui.js';
import { save } from './save.js';
import { THREE, smooth, mix } from './kit.js';
import { PERSONAGENS } from '../content/dialogos.js';

class Abortado extends Error { }
export class Diretor {
  constructor() { this.proc = new Set(); this.vivo = 0; this.quem = {}; this.pretoV = 1; entrada.aoAvancar = () => this.avancar(); }
  // ---- execução ----
  async rodar(cenas, i, aoFim, retomar = false) {
    this.abortar(); const tk = ++this.vivo; this.tk = tk; this._ult = null;
    try {
      for (; i < cenas.length; i++) { const c = cenas[i]; this.antes = this._ult; this.cena = c; if (!retomar) { save.dados.cena = null; } save.cena(c.id, i); retomar = false; await c.rodar(this); if (this.vivo !== tk) return; this._ult = c.id; } // uma cena emenda na outra, sem telas no meio
      aoFim?.();
    } catch (e) { if (!(e instanceof Abortado)) { console.error(e); window.__erro = e; throw e; } }
  }
  abortar() { this.vivo++; const p = [...this.proc]; this.proc.clear(); for (const x of p) x.no(new Abortado()); this._av = null; this.dicaFixa = false; this.livre = false; jogador.parar(); jogador.freio = 1; jogador.montar(false); entrada.aoSkate = null; entrada.aoLuz = null; entrada.girando = false; this.quem = {}; audio.pararMotores(); }
  atualizar(dt) { for (const p of [...this.proc]) { if (!this.proc.has(p)) continue; let r; try { r = p.f(dt); } catch (e) { this.proc.delete(p); p.no(e); continue; } if (r) { this.proc.delete(p); p.ok(r); } } }
  processo(f) { const p = new Promise((ok, no) => this.proc.add({ f, ok, no })); p.catch(() => { }); return p; }
  espera(s) { let t = 0; return this.processo((dt) => (t += dt) >= s); }
  ate(f) { return this.processo(f); }
  // agenda algo sem segurar o roteiro (respeita a pausa e some se a cena for abandonada)
  depois(s, f) { this.espera(s).then(f, () => { }); }
  anima(dur, f, ease = smooth) { let t = 0; return this.processo((dt) => { t += dt; f(ease(Math.min(1, t / dur)), Math.min(1, t / dur)); return t >= dur; }); }
  avancar() { if (!this._av) return false; this._av(); return true; }
  toque() { return new Promise((ok, no) => { const p = { f: () => p.foi, ok, no }; this._av = () => { p.foi = true; this._av = null; }; this.proc.add(p); }); }

  // ---- mundo ----
  mundo(w) { engine.usar(w); this.w = w; w.fechado || (w.fechado = true); engine.lid = 0; engine.blur = 0; jogador.tremor = 0; jogador.montar(false); entrada.aoSkate = null; entrada.aoLuz = null; ui.livre(false); return w; }
  controle(on) { on ? jogador.livre() : jogador.parar(); ui.livre(on); if (on) entrada.limpar(); ui.dica(null); this.livre = on; }
  // ---- telas ----
  escurecer(s = 1.2) { const a = this.pretoV; if (a >= 1) return Promise.resolve(); return this.anima(s, (k) => ui.preto(this.pretoV = mix(a, 1, k))); }
  clarear(s = 1.4) { const a = this.pretoV; return this.anima(s, (k) => ui.preto(this.pretoV = mix(a, 0, k))); }
  async narrar(...txts) {
    await this.escurecer(1.2); await this.espera(.5);
    for (const t of txts) { const d = ui.narra(t); let n = 0, pulou = false; this._av = () => { if (n > .6) pulou = true; }; await this.processo((dt) => { n += dt; if (n > d + 1) ui.continuar(true); return pulou || n > d + 3.2 + t.length * .045; }); this._av = null; ui.continuar(false); audio.sfx('clique'); ui.semNarra(); await this.espera(.8); }
  }
  // narração por cima da imagem, que continua andando: escurece só um pouco e depois fecha
  async narrarSobre(txt, { meio = .5, entra = .8, fecha = 1.2, volta = false, segura = false } = {}) { // volta: a imagem clareia de novo e a cena segue; segura: fica como está
    const a = this.pretoV; let ent = true; this.anima(entra, (k) => { if (ent) ui.preto(this.pretoV = mix(a, meio, k)); }).catch(() => { }); await this.espera(.8); const s = ui.narra(txt); let n = 0, pulou = false; this._av = () => { if (n > .6) pulou = true; };
    await this.processo((dt) => { n += dt; if (n > s + 1) ui.continuar(true); return pulou || n > s + 3.2 + txt.length * .045; }); this._av = null; ui.continuar(false); if (segura) return ui.semNarra(); ent = false; if (volta) { const m = this.pretoV; ui.semNarra(); await this.anima(.9, (k) => ui.preto(this.pretoV = mix(m, a, k))); return; } await this.escurecer(fecha); ui.semNarra();
  }
  // ---- falas ---- linhas: [quem, texto, {pose}]; auto: segue sozinho (cutscene)
  async falar(linhas, { auto = false, fecha = true } = {}) {
    this._solta = null;
    for (const [q, txt, ex = {}] of linhas) {
      const info = PERSONAGENS[q] || { nome: q, tom: 1 }, pensa = !!ex.pensa, p = this.quem[q]; const pos = p && p.root.visible ? p.posCabeca().toArray() : null;
      const f = ui.fala(info.nome, txt, { pensa, tom: info.tom, pos: pos && !ex.semPos ? pos : null, grita: !!ex.grita }); if (p && ex.gesto) p.gesto(ex.gesto); let t = 0, tc = 0, prox = false, pr = false;
      this._av = () => { if (t < .15) return; if (!f.cheio) f.completa(); else prox = true; };
      await this.processo((dt) => { t += dt; f.passo(dt); if (p) p.falando = f.falando; if (f.cheio && !pr) { pr = true; if (!auto && !ex.corta) f.pronto(); } return prox || (ex.corta && f.cheio && (tc += dt) > (ex.corta === true ? 0 : ex.corta)) || (auto && t > f.dur + (ex.pausa || 0)); }); this._av = null; if (p) p.falando = false; if (!auto && !ex.corta) audio.sfx('clique');
      if (ex.depois) { ui.semFala(); await this.espera(ex.depois); }
    }
    if (fecha) ui.semFala();
  }
  // fala curta no meio do jogo: aparece e some sozinha, sem prender os comandos
  solta([q, txt]) {
    const info = PERSONAGENS[q], p = this.quem[q], f = this._solta = ui.fala(info.nome, txt, { tom: info.tom, pos: p?.root.visible ? p.posCabeca().toArray() : null }); let t = 0;
    this.processo((dt) => { if (this._solta !== f) { if (p) p.falando = false; return true; } t += dt; f.passo(dt); if (p) p.falando = f.falando; if (t > f.dur) { this._solta = null; ui.semFala(); return true; } });
  }
  pensar(txt, o) { return this.falar([['kim', txt, { pensa: true }]], o); }
  // comentário de objeto: trava o andar, mantém o olhar
  // alto: dito em voz alta, em vez de pensado
  async comentar(txt, alto = false) { const l = this.livre; if (l) { jogador.freio = 0; ui.livre(false); this.livre = false; } await this.falar([].concat(txt).map((t) => ['kim', t, { pensa: !alto }])); if (l) { jogador.freio = 1; ui.livre(true); this.livre = true; entrada.limpar(); } }
  // câmera do jogador vira para um ponto
  async olharPara(p, dur = .8) { const [a, b] = jogador.mirar(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]); const y0 = jogador.yaw, p0 = jogador.pitch; let d = a - y0; d = Math.atan2(Math.sin(d), Math.cos(d)); const m = jogador.modo; await this.anima(dur, (k) => { jogador.yaw = y0 + d * k; jogador.pitch = mix(p0, b, k); if (jogador.lim) { jogador.lim = { ...jogador.lim, y: jogador.lim.y, p: jogador.lim.p }; } }); jogador.modo = m; }
  // câmera de cinema: de A até B (pos e alvo)
  plano(a, b, dur, { fov = [45, 45], ease = (t) => t } = {}) { jogador.cutscene(); const P = new THREE.Vector3(), Q = new THREE.Vector3(), v = (x) => typeof x === 'function' ? x() : x; return this.anima(dur, (k) => { const [a0, a1] = v(a), [b0, b1] = v(b); P.set(...a0).lerp(Q.set(...b0), k); engine.cam.position.copy(P); P.set(...a1).lerp(Q.set(...b1), k); engine.cam.up.set(0, 1, 0); engine.cam.lookAt(P); engine.ajustaFov(mix(fov[0], fov[1], k)); }, ease); }

  // ---- interação ---- chamada a cada quadro
  interacoes(dt) {
    if (this.livre && this.w?.acoes) return this.w.acoes(dt); // quando quem age não é o Kim (o gato), a cena cuida disso
    const w = this.w; if (!w || !this.livre) { ui.pontos([]); if (!this.dicaFixa) { ui.dica(null); entrada.pega('e'); } return; }
    const c = engine.cam, d = this._dir ||= new THREE.Vector3(), v = this._vv ||= new THREE.Vector3(); c.getWorldDirection(d); let mel = null, ms = 0; const pts = [];
    for (const i of w.inter) {
      if (!i.ativo()) continue; if (i.segue) i.segue(i.p); v.copy(i.p).sub(c.position); const dist = v.length(); if (dist > 4.6 || dist > i.raio + 2.2) continue; const cs = v.dot(d) / dist, ang = Math.acos(Math.min(1, cs)), tol = Math.atan(i.tam / dist) + .2;
      if (cs < .2 || !this.visivel(w, c.position, i.p)) continue; const ok = dist < i.raio && ang < tol; if (ok) { const s = (1 - ang / tol) + (i.obj ? .25 : 0) + (1 - dist / i.raio) * .2; if (s > ms) { ms = s; mel = i; } } pts.push({ p: i.p, i, a: Math.min(1, Math.max(0, (Math.min(4.4, i.raio + 1.8) - dist) / .8)) * (i.obj ? .95 : .5), alvo: i.obj });
    }
    for (const q of pts) q.foco = q.i === mel; ui.pontos(pts); ui.dica(mel ? (typeof mel.rotulo === 'function' ? mel.rotulo() : mel.rotulo) : null);
    if (entrada.pega('e') && mel) { ui.pontos([]); this.usar(mel); }
  }
  async usar(i) { if (this._us) return; this._us = true; const tk = this.vivo; try { await i.acao(i); } catch (e) { if (!(e instanceof Abortado)) { window.__erro = e; throw e; } } finally { this._us = false; if (tk === this.vivo) entrada.limpar(); } }
  visivel(w, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const O = [a.x, a.y, a.z], D = [dx, dy, dz];
    for (const s of w.solidos) { if (s.off || !s.parede) continue; let t0 = 0, t1 = .93, k = true; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-6) { if (O[i] < s.mn[i] || O[i] > s.mx[i]) { k = false; break; } continue; } let p = (s.mn[i] - O[i]) / D[i], q = (s.mx[i] - O[i]) / D[i]; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 >= t1) { k = false; break; } } if (k) return false; } return true;
  }
}
