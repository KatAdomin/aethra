// CAPÍTULO 2 (segunda metade), CENA 4 — ele acorda num lugar protegido, com a mãe do lado. Conversam baixinho e ele volta a dormir.
import { mix, smooth } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { ui } from '../core/ui.js';
import { CAMA, criarAbrigo } from '../world/abrigo.js';
import { Gato } from '../world/gatos.js';
import { ABRIGO as A } from '../content/vilarejo.js';
import { olhos } from './comum.js';
import { filma, nGatos } from './v0_comum.js';
import { V3, salta, um } from './x0_fuga.js';
import { mochilaCheia } from './y1_estradaseca.js';

const OLHO = [.03, .63, -.74]; // de onde o Kim enxerga, com a cabeça no travesseiro
// a mãe e o Kim no lugar, com as mãos presas a pontos que andam devagar
export function posar(w) {
  const { kim: k, mae: m } = w, M = { R: V3(-.44, .56, .02), L: V3(-.42, .55, -.34), k: V3(-.12, .56, -.2) }, alvo = { R: M.R.clone(), L: M.L.clone(), k: M.k.clone() }, vel = { v: 3 }; w.mao = alvo; w.maoV = vel; w.inc = .24; w.incA = .24; w.carinho = 0; let t = 0;
  k.por('deitado', { h: CAMA.h, lado: 0, dobra: .12, hz: .02, vira: .3, maoR: () => ({ p: M.k.toArray(), polo: [-1, -.2, .4], mundo: true }), maoL: () => ({ p: [.13, .575, -.24], polo: [1, -.2, .4], mundo: true }) }); m.por('sentado', { h: .33, inc: .24, maos: null, k: 6, maoR: () => ({ p: M.R.toArray(), polo: [-.6, -.7, -.4], mundo: true }), maoL: () => ({ p: M.L.toArray(), polo: [.6, -.7, -.4], mundo: true }) });
  w.up.push((dt) => { t += dt; const q = 1 - Math.exp(-dt * vel.v); for (const n of ['R', 'L', 'k']) M[n].lerp(alvo[n], q); if (w.carinho) { M.L.x += Math.sin(t * 2.1) * .0016 * w.carinho; M.L.z += Math.cos(t * 2.1) * .0024 * w.carinho; } w.incA = mix(w.incA, w.inc, 1 - Math.exp(-dt * 2.4)); m.po.inc = w.incA; }); w.iluminar(k); w.iluminar(m); return M;
}
export async function reencontro(d) {
  ui.preto(d.pretoV = 1); ui.tarefas('', null); entrada.aoSkate = null; mochilaCheia(); const n = nGatos(), w = d.mundo(criarAbrigo()), { kim: k, mae: m } = w; w.gatos = n; posar(w); d.quem.kim = k; d.quem.mae = m; const plano = filma(d), cabM = () => m.posCabeca(), cabK = () => k.posCabeca();
  // os gatos: um em cima da cama, ao lado das pernas dele, o outro no chão, encostado
  w.soltos = Array.from({ length: n }, (_, i) => new Gato(w, { filhote: i === 1 })); const [g0, g1] = w.soltos; g0.realce(1.5).em(.33, CAMA.h + .01, .28, -2.7).mostra(true).luz().por('senta').olhar(() => V3(...OLHO)); if (g1) g1.realce(1.5).em(.3, CAMA.h + .01, -.12, -2.6).mostra(true).luz().por('senta').olhar(() => V3(...OLHO)); const mia = (g, o = {}) => { audio.sfx('miado', g.p.toArray(), { k: g.filhote ? 1.55 : 1, g: .55, ...o }); g.abre = .55; };
  const olha = (alvo, s = 1) => { const [a, b] = jogador.mirar(...alvo), y0 = jogador.yaw, p0 = jogador.pitch, g = Math.atan2(Math.sin(a - y0), Math.cos(a - y0)); return d.anima(s, (q) => { jogador.yaw = y0 + g * q; jogador.pitch = mix(p0, b, q); if (jogador.lim) { jogador.lim.y = jogador.yaw; jogador.lim.p = jogador.pitch; } }, smooth); };
  const dele = (fov = 58) => { plano(null); k.root.visible = false; const c = cabM(), dx = c.x - OLHO[0], dz = c.z - OLHO[2], yaw = Math.atan2(-dx, -dz), pit = Math.atan2(c.y - .04 - OLHO[1], Math.hypot(dx, dz)); jogador.fixar(...OLHO, yaw, pit, .7, .4); engine.ajustaFov(fov); }, fora = (fn, fov) => { k.root.visible = true; engine.blur = 0; plano(fn, fov); };
  const cabelo = () => { const h = cabK(); w.mao.L.set(h.x - .05, h.y + .1, h.z + .0); }, solta = () => w.mao.L.set(-.42, .55, -.34), F = (id) => d.falar(A[id]); k.humor(-.2); m.humor(-.35); m.olhar(() => (k.root.visible ? cabK() : V3(...OLHO))); k.olhar(cabM); w.sobe(.28); audio.ambiente({ vento: .1, sala: .28 }); await d.espera(1.6);

  // ---------- acordando ---------- tudo embaçado; primeiro a voz, depois o rosto
  engine.lid = 1; dele(); engine.blur = 6; const G = { ...w.grade }; w.grade = { ...G, sat: .6, expo: 1.3 }; ui.preto(d.pretoV = 0); await d.espera(.8); await olhos(d, 1, .72, 1.6); await olhos(d, .72, .95, .9); audio.musica('abrigo', 4); await d.espera(.4); await F('acorda'); await olhos(d, .95, .45, 1.3); await olhos(d, .45, .7, .3); await olhos(d, .7, .12, .9);
  await d.anima(3.2, (q) => { engine.blur = mix(6, 0, q); engine.lid = mix(.12, 0, q); w.grade = { ...G, sat: mix(.6, G.sat, q), expo: mix(1.3, G.expo, q) }; }); m.humor(.35); await d.espera(1.5); await F('mae'); w.inc = .34; m.humor(.55); await d.falar(A.oi.slice(0, 1)); w.mao.R.set(-.2, .66, -.3); await d.falar(A.oi.slice(1)); w.mao.R.set(-.44, .56, .02); await d.espera(1); await F('morri');
  m.humor(-.3); w.inc = .2; await d.espera(.8); m.humor(.4); await F('desmaiou');
  // a mão dela na cabeça dele
  fora((t) => [[1.02 - t * .012, 1.05, .12], [-.22, .8, -.56]], 44); w.maoV.v = 2.2; w.inc = .62; cabelo(); await d.espera(1); w.carinho = 1; await d.falar(um([A.acheiUm, A.achei], n)); w.carinho = 0;
  // ele olha para os gatos, que respondem baixinho
  dele(56); solta(); w.inc = .26; await olha([g1 ? .31 : .33, CAMA.h + .22, g1 ? .05 : .28], 1.3); await d.espera(.3); await d.falar(um([A.ficou, A.ficaram], n)); mia(g0); await d.espera(.65); if (g1) { mia(g1); await d.espera(.55); } else { mia(g0, { g: .4 }); await d.espera(.5); } await d.espera(.7); await olha(cabM().toArray(), 1.1); await d.falar(A.fazendo.slice(0, 1)); await d.espera(.5); await d.falar(A.fazendo.slice(1));

  // ---------- a conversa ---------- ela se ajeita mais perto
  fora((t) => [[1.55 - t * .01, 1.3, 1.25 - t * .008], [-.32, .72, -.34]], 42); { const x0 = m.root.position.x, z0 = m.root.position.z; w.inc = .1; d.anima(1.2, (q) => { m.root.position.x = mix(x0, x0 + .05, q); m.root.position.z = mix(z0, z0 - .06, q); }).catch(() => { }); } await d.espera(1); w.inc = .24; m.humor(-.1); await d.falar(A.depois.slice(0, 1)); m.olhar(() => V3(.7, .75, .9)); await d.falar(A.depois.slice(1, 2));
  fora((t) => [[.52, 1.0 + t * .003, -.98], [-.68, .87, -.26]], 40); await d.falar(A.depois.slice(2)); m.olhar(cabK); await F('tambem'); m.humor(-.15); await d.falar(A.explicar.slice(0, 1)); m.olhar(() => V3(.6, .7, .7)); await d.falar(A.explicar.slice(1)); m.olhar(cabK);
  // ele olha para baixo
  fora((t) => [[-.22, 1.12, .36 - t * .004], [.03, .6, -.58]], 42); k.olhar(() => V3(-.05, .4, .4)); k.humor(-.45); await d.espera(.8); await d.falar(A.to.slice(0, 1)); k.olhar(cabM); await d.falar(A.to.slice(1)); await d.espera(1.6);
  await d.falar(A.tanta.slice(0, 1)); await d.falar(A.tanta.slice(1)); fora((t) => [[1.02, 1.1 - t * .004, .08], [-.26, .8, -.5]], 42); w.inc = .62; m.humor(.3); cabelo(); await d.espera(1.1); w.carinho = 1; await F('medo'); await d.espera(.5);
  k.humor(-.6); k.olhar(() => V3(.1, .5, .5)); await d.falar(A.desculpa.slice(0, 1)); await d.falar(A.desculpa.slice(1, 2)); w.carinho = 0; solta(); w.inc = .26; fora((t) => [[-.24, 1.08, .3 - t * .003], [.03, .6, -.58]], 40); await d.falar(A.desculpa.slice(2)); k.olhar(cabM);
  fora((t) => [[.5, .98, -.94 + t * .003], [-.68, .88, -.26]], 39); m.humor(.3); await F('ei');
  // ela segura a mão dele
  w.maoV.v = 2.4; w.mao.k.set(-.3, .52, -.2); w.mao.L.set(-.33, .575, -.23); w.mao.R.set(-.32, .555, -.13); w.inc = .34; fora((t) => [[.3 - t * .008, .98, .42], [-.32, .54, -.18]], 36); await d.espera(1.5); m.humor(.5); await F('juntos'); await d.espera(1); fora((t) => [[1.5 - t * .012, 1.25, 1.1 - t * .01], [-.3, .74, -.36]], 38); k.humor(-.1); await d.espera(2.6); await d.falar(A.falta.slice(0, 1)); await d.falar(A.falta.slice(1)); await d.espera(1.2);

  // ---------- dormir de novo ----------
  w.mao.k.set(-.12, .56, -.2); solta(); w.mao.R.set(-.44, .56, .02); w.inc = .24; dele(58); d.anima(3, (q) => { engine.lid = .22 * q; engine.blur = .8 * q; }).catch(() => { }); await d.falar(A.descansar.slice(0, 1)); await d.falar(A.descansar.slice(1, 2)); m.humor(.65); await d.falar(A.descansar.slice(2, 3)); await d.falar(A.descansar.slice(3)); engine.lid = 0; audio.musica('acalanto', 4);
  // a coberta sobe até o peito
  fora((t) => [[1.35 - t * .02, 1.35, .75], [-.2, .58, -.2]], 44); w.maoV.v = 5; for (const [i, g] of w.soltos.entries()) d.depois(.15 + i * .3, () => salta(d, g.olhar(null), [.86 + i * .1, 0, .35 + i * .42], { alto: .16, s: .45 }).then(() => g.vira(0, -.2).por('senta').olhar(cabK), () => { })); await d.espera(.9); w.mao.L.set(-.3, .55, .22); w.mao.R.set(-.16, .56, .42); w.inc = .5; await d.espera(.6); audio.sfx('pano', null, { v: .1 }); await d.anima(2, (q) => { w.sobe(mix(.28, 1, q)); const z = mix(.42, -.22, q); w.mao.R.set(-.12, .58, z); w.mao.L.set(-.28, .56, z - .06); w.inc = mix(.5, .38, q); }, smooth); audio.sfx('pano', null, { v: .06 }); w.maoV.v = 2.2; solta(); await d.espera(.4); cabelo(); w.inc = .62; await d.espera(1); w.carinho = 1; await F('dormir'); await d.espera(.5);
  // ele fica olhando para ela um pouco
  w.carinho = 0; solta(); w.mao.R.set(-.4, .57, -.02); w.inc = .28; dele(54); engine.lid = .12; await d.espera(3.4); await F('vai'); m.humor(-.15); w.inc = .2; await d.espera(1.1); m.humor(.65); w.inc = .34; await F('nao'); await d.espera(.7); d.anima(3.4, (q) => { engine.blur = 3 * q; }).catch(() => { }); await olhos(d, .12, .6, 1.2); await olhos(d, .6, .35, .8); await olhos(d, .35, 1, 1.9); await d.espera(.7);
  // de fora: dormindo, os gatos se aninham, e a câmera vai se afastando
  w.soltos.forEach((g, i) => g.em(i ? .29 : .31, CAMA.h + .2, i ? -.2 : .16, i ? 2.5 : -2.4).por('senta').luz()); k.po.dormindo = true; k.olhar(null); k.humor(.15); k.po.vira = .22; m.humor(.3); cabelo(); w.maoV.v = 2; w.inc = .36; engine.lid = 0; w.carinho = .6; const S = [1.05, 1.15, .7], E = [1.62, 1.62, 2.75], Y = [-.2, .6, -.35], Z = [-.42, .74, -.3];
  fora((t) => { const q = smooth(Math.min(1, t / 17)); return [S.map((v, i) => mix(v, E[i], q)), Y.map((v, i) => mix(v, Z[i], q))]; }, 44); await d.espera(1.6);
  for (const [i, g] of w.soltos.entries()) d.depois(.4 + i * 1.5, () => { g.olhar(null).por('abaixa'); d.depois(.9, () => { g.por('deita'); d.depois(.8, () => { g.dorme = true; }); }); }); d.depois(2.6, () => { w.ron = audio.laco('ronrom', { pos: g0.p.toArray(), v: .12, ref: 1.5, entra: 2 }); }); d.depois(8, () => { w.carinho = 0; w.mao.L.set(-.26, .6, -.3); w.mao.R.set(-.36, .575, -.1); w.inc = .26; });
  await d.espera(16.5); await d.espera(4.5); await d.escurecer(5); w.ron?.parar(1.5); audio.ambiente({}); await d.espera(3.2); audio.musica(null, 5); await d.espera(5.4); plano(null); engine.blur = 0;
}
