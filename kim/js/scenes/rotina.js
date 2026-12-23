// ROTINA DA MANHÃ — acordar, vestir a roupa, escovar os dentes. Usada em todos os capítulos.
import { mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import * as F from '../world/moveis.js';
import { olhos, portaLivre } from './comum.js';
const Q = 3;

// despertador, olhos abrindo, tapinha no relógio e levantar da cama
// T: abre [ao abrir os olhos, ao fechar de novo], desliga, levantou, vazio (olhando a cama do irmão)
export async function acordar(d, w, bn, T = {}) {
    engine.lid = 1; engine.blur = 2.4; const px = .62, py = Q + .74, pz = 7.86; jogador.fixar(px, py, pz, 0, 1.22, .001, .001); jogador.cutscene(); engine.cam.rotation.set(1.22, 0, .05); engine.cam.position.set(px, py, pz); let toca = true, t = 0; d.processo((dt) => { if (!toca) return true; t -= dt; if (t <= 0) { t = 1.15; audio.sfx('alarme', w.despPos); } }).catch(() => { });
    ui.preto(d.pretoV = 0); await d.espera(3.2); await olhos(d, 1, .72, 1.1); await olhos(d, .72, 1, .5); await d.espera(.5); d.anima(3, (k) => { engine.blur = mix(2.4, .5, k); }).catch(() => { }); await olhos(d, 1, .42, 1.3); await d.espera(.7); await olhos(d, .42, .95, .16); await olhos(d, .95, .12, .7); d.anima(1.6, (k) => { engine.blur = mix(.5, 0, k); }).catch(() => { }); await d.espera(T.abre ? .6 : 2.2); await olhos(d, .12, .9, .12); await olhos(d, .9, 0, .3); if (T.abre) { await d.falar([['kim', T.abre[0]]], { auto: true }); await olhos(d, 0, .9, .9); await d.falar([['kim', T.abre[1]]], { auto: true }); await olhos(d, .9, 0, .4); } else await d.espera(1);
    // vira para o despertador e desliga com um tapinha
    const a = [1.22, 0, .05], alvo = [-.2, -1.93, -.35]; await d.anima(1.5, (k) => { engine.cam.rotation.set(mix(a[0], alvo[0], k), mix(a[1], alvo[1], k), mix(a[2], alvo[2], k)); });
    await d.espera(.35); bn.por([.42, -.5, -.3], [.5, .7, 0]); await bn.ir(d, .55, [.09, .07, -.62], [.62, .62, 0]); await bn.ir(d, .1, [.06, .0, -.68], [.3, .6, 0]); toca = false; audio.sfx('tapa', w.despPos); const y0 = w.relogio.position.y; await d.anima(.16, (k) => { w.relogio.position.y = y0 - Math.sin(k * 3.14) * .006; w.relogio.rotation.z = Math.sin(k * 3.14) * .05; }); await d.espera(.4); bn.ir(d, .7, [.45, -.6, -.3], [.5, .7, 0]).then(() => bn.some(), () => { }); if (T.desliga) await d.falar([['kim', T.desliga]], { auto: true }); await d.espera(.7);
    // senta e levanta
    audio.sfx('lencol'); const c = engine.cam.position.clone(), r = engine.cam.rotation.clone(); await d.anima(1.7, (k) => { engine.cam.position.set(mix(c.x, .8, k), mix(c.y, Q + 1.02, k), mix(c.z, 7.3, k)); engine.cam.rotation.set(mix(r.x, -.18, k), mix(r.y, -1.0, k), mix(r.z, 0, k)); }); await d.espera(.5); await olhos(d, 0, .7, .2); await olhos(d, .7, 0, .35); await d.anima(1.3, (k) => { engine.cam.position.set(mix(.8, 1.62, k), mix(Q + 1.02, Q + 1.52, k) - Math.sin(k * 3.14) * .1, mix(7.3, 6.85, k)); engine.cam.rotation.set(mix(-.18, -.05, k), mix(-1.0, -.35, k), 0); }); audio.passo('madeira', 1);
    jogador.colocar(1.62, Q, 6.85, -.35, -.05); jogador.parar(); if (T.levantou) { await d.falar([['kim', T.levantou]]); await d.olharPara([4.0, Q + .5, 7.0], 1.3); await d.espera(1.2); await d.falar([['kim', T.vazio]]); await d.espera(.4); } await d.olharPara([1.98, Q + .1, 6.0], .9);
}

// Capítulo 2: o despertador já tocou faz tempo. Kim abre os olhos, vê a hora e pula da cama
export async function acordarAtrasado(d, w, bn, { hora, fala }) {
  engine.lid = 1; engine.blur = 2; const px = .62, py = Q + .74, pz = 7.86, cam = engine.cam; jogador.fixar(px, py, pz, 0, 1.22, .001, .001); jogador.cutscene(); cam.rotation.set(1.22, 0, .05); cam.position.set(px, py, pz); let toca = true, t = .6; d.processo((dt) => { if (!toca) return true; t -= dt; if (t <= 0) { t = 1.15; audio.sfx('alarme', w.despPos); } }).catch(() => { });
  ui.preto(d.pretoV = 0); await d.espera(3.4); await olhos(d, 1, .7, 1.3); await olhos(d, .7, 1, .6); await d.espera(1.1); d.anima(2.2, (k) => { engine.blur = mix(2, 0, k); }).catch(() => { }); await olhos(d, 1, .4, 1.2); await d.espera(.5);
  const alvo = [-.2, -1.93, -.35]; await d.anima(1.3, (k) => cam.rotation.set(mix(1.22, alvo[0], k), mix(0, alvo[1], k), mix(.05, alvo[2], k))); await olhos(d, .4, .9, .15); await olhos(d, .9, 0, .14); ui.hora(hora); const f0 = engine.fov; await d.anima(.4, (k) => engine.ajustaFov(mix(f0, 50, k))); await d.espera(.7);
  await d.falar([['kim', fala]]); ui.hora(null); d.anima(.35, (k) => engine.ajustaFov(mix(50, 68, k))).catch(() => { });
  bn.por([.42, -.5, -.3], [.5, .7, 0]); await bn.ir(d, .25, [.09, .07, -.62], [.62, .62, 0]); await bn.ir(d, .08, [.06, .0, -.68], [.3, .6, 0]); toca = false; audio.sfx('tapa', w.despPos); await d.espera(.12); bn.ir(d, .3, [.45, -.6, -.3], [.5, .7, 0]).then(() => bn.some(), () => { });
  audio.sfx('lencol'); const c = cam.position.clone(), r = cam.rotation.clone(); await d.anima(.75, (k) => { cam.position.set(mix(c.x, .8, k), mix(c.y, Q + 1.02, k), mix(c.z, 7.3, k)); cam.rotation.set(mix(r.x, -.18, k), mix(r.y, -1.0, k), mix(r.z, 0, k)); }); await d.anima(.6, (k) => { cam.position.set(mix(.8, 1.62, k), mix(Q + 1.02, Q + 1.52, k) - Math.sin(k * 3.14) * .1, mix(7.3, 6.85, k)); cam.rotation.set(mix(-.18, -.25, k), mix(-1.0, -.3, k), 0); }); audio.passo('madeira', 1); jogador.colocar(1.62, Q, 6.85, -.3, -.25);
}

// objetos da rotina que ficam na casa
export function preparar(w, { so = false } = {}) {
  const vestido = save.tem('vestir'); const roupa = w.movel([1.95, Q, 6.15], (b) => F.roupaDobrada(b), { ry: -.5 }); roupa.visible = !vestido; w.ocultos = new Set(vestido ? [] : ['camaKim']);
  const escova = w.movel(w.escovaPos, (b) => { b.cyl(0, -.1, 0, .032, .036, .09, 8, 0xc9c5bb); b.box(.008, -.05, 0, .012, .17, .012, 0x4f7f9a, { rz: -.16 }); b.box(.022, .1, 0, .02, .035, .016, 0xe6e2da, { rz: -.16 }); if (!so) b.box(-.01, -.05, .012, .012, .16, .012, 0xa04a3a, { rz: .2 }); });
  return { roupa, escova };
}

// T = textos; paisAntes = o que acontece ao mexer na porta dos pais
export function arrumar(d, w, M, T, { roupa, escova }, bm, paisAntes, { pressa = false } = {}) {
  const V = pressa ? .5 : 1; // no Capítulo 2 ele faz tudo correndo
  // ---- vestir ----
  w.interagir({ id: 'roupa', pos: [1.98, Q + .16, 6.12], tam: .4, raio: 2, rotulo: 'Vestir', obj: true, ativo: () => M.pode('vestir'), acao: async () => { d.controle(false); await d.escurecer(.6 * V); audio.sfx('pano'); await d.espera(1.2 * V * V); audio.sfx('pano'); roupa.visible = false; w.ocultos.delete('camaKim'); await d.espera(.7 * V * V); M.concluir('vestir'); await d.clarear(.8 * V); d.controle(true); if (T.vestiu) await d.comentar(T.vestiu); } });
  portaLivre(d, w, 'kim', async () => { if (!M.feito('vestir')) { await d.comentar(T.semRoupa); return false; } }); portaLivre(d, w, 'banho');
  paisAntes ? paisAntes() : portaLivre(d, w, 'pais', async (o) => { audio.sfx('trancada', o.meio, { v: .1 }); await d.comentar(T.quartoPais, true); return false; });
  // ---- dentes ---- escova, depois a pia
  let escovou = save.tem('escovou'); const p1 = [5.98, Q, 3.8], perto = async () => { d.controle(false); const a = jogador.p.clone(); jogador.modo = 'parado'; await d.anima(.6 * V, (k) => { jogador.p.set(mix(a.x, p1[0], k), Q, mix(a.z, p1[2], k)); }); await d.olharPara([6.8, Q + 1.5, 3.76], .5 * V); };
  w.interagir({ id: 'escova', pos: [w.escovaPos[0], w.escovaPos[1] + .02, w.escovaPos[2]], tam: .22, raio: 1.7, rotulo: 'Escovar os dentes', obj: true, ativo: () => M.pode('dentes') && !escovou, acao: async () => { await perto(); escova.visible = false; audio.sfx('pega'); await d.espera(.35 * V * V); const e = w.movel([0, -30, 0], (b) => { b.box(0, 0, 0, .012, .012, .17, 0x4f7f9a, { occ: false }); b.box(0, .01, -.075, .014, .016, .026, 0xe6e2da, { occ: false }); }); bm.add(e); e.position.set(-.05, .0, -.12); e.rotation.set(0, 1.35, 0); noEspelho(w, bm, true); bm.por([.3, -.5, -.2], [.3, .5, 0]); await bm.ir(d, .5 * V, [.17, -.2, -.24], [.35, .75, .2]); audio.sfx('escova'); await d.anima(pressa ? 1.2 : 2.5, (k, r) => { bm.position.x = .17 + Math.sin(r * (pressa ? 36 : 47)) * .022; }, (t) => t); audio.sfx('agua', w.piaPos, { v: .1 }); await d.espera(.5 * V * V); await bm.ir(d, .5 * V, [.35, -.55, -.2], [.3, .5, 0]); noEspelho(w, bm, false); bm.some(); bm.remove(e); escova.visible = true; escovou = true; if (pressa) M.concluir('dentes'); else save.marcar('escovou'); d.controle(true); if (T.dentes) await d.comentar(T.dentes); } });
  if (pressa) return;
  w.interagir({ id: 'pia', pos: [w.piaPos[0], w.piaPos[1] - .02, w.piaPos[2] - .06], tam: .28, raio: 1.7, rotulo: () => escovou ? 'Molhar o rosto' : 'Usar', get obj() { return escovou; }, ativo: () => M.pode('dentes'), acao: async () => { if (!escovou) return d.comentar(T.piaAntes); await perto(); const jato = w.movel([6.52, Q + .87, 3.75], (b) => b.cyl(0, 0, 0, .008, .008, .11, 5, 0xb9cdd2), { sombra: false }); audio.sfx('agua', w.piaPos); await d.espera(.7); const a = jogador.pitch; await d.anima(.6, (k) => { jogador.pitch = mix(a, -1.05, k); jogador.alt = mix(1.52, 1.22, k); }); for (let i = 0; i < 2; i++) { await d.anima(.32, (k) => { engine.lid = k; engine.blur = k * 2; }); audio.sfx('agua', null, { v: .25 }); await d.espera(.25); await d.anima(.4, (k) => { engine.lid = 1 - k; engine.blur = 2 - k; }); } jato.visible = false; await d.anima(.9, (k) => { jogador.pitch = mix(-1.05, .02, k); jogador.alt = mix(1.22, 1.52, k); engine.blur = 1 - k; }); await d.espera(.6); M.concluir('dentes'); d.controle(true); if (T.molhado) await d.comentar(T.molhado, true); } });
}

// o reflexo é um só corpo: enquanto o braço em primeira pessoa escova, o braço direito do próprio reflexo faz o mesmo gesto
function noEspelho(w, bm, on) {
  if (!on) { w.noReflexo = (r) => { r.por('parado'); if (r.escova) r.escova.visible = false; }; return; }
  w.noReflexo = (r) => { if (!r.escova) { r.escova = w.movel([0, -30, 0], (b) => { b.box(0, 0, 0, .012, .012, .17, 0x4f7f9a, { occ: false }); b.box(0, .01, .075, .014, .016, .026, 0xe6e2da, { occ: false }); }); r.prender(r.escova, 'hR', [.03, -.055, .035], [0, 1.45, 0]); } const m = bm.position.y > -.42; r.escova.visible = m; r.por(m ? 'escovando' : 'parado', { vai: (bm.position.x - .17) * .7, k: 14 }); };
}
