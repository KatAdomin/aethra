// CENAS 1 a 3 — acordar, se arrumar, tomar café e sair.
import { criarCasa } from '../world/casa.js';
import { THREE, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { entrada } from '../core/input.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS, MANHA, IDA_ESCOLA } from '../content/dialogos.js';
import * as F from '../world/moveis.js';
import { braco, olhos, objetosCasa, portaLivre, somCasa } from './comum.js';

export async function rodar(d) {
  const w = d.mundo(criarCasa('manha')), Q = 3; w.portas.pais.ja(false); objetosCasa(d, w, false);
  const vestido = save.tem('vestir'); const roupa = w.movel([1.95, Q, 6.15], (b) => F.roupaDobrada(b), { ry: -.5 }); roupa.visible = !vestido; w.ocultos = new Set(vestido ? [] : ['camaKim']);
  const escova = w.movel(w.escovaPos, (b) => { b.cyl(0, -.1, 0, .032, .036, .09, 8, 0xc9c5bb); b.box(.008, -.05, 0, .012, .17, .012, 0x4f7f9a, { rz: -.16 }); b.box(.022, .1, 0, .02, .035, .016, 0xe6e2da, { rz: -.16 }); b.box(-.01, -.05, .012, .012, .16, .012, 0xa04a3a, { rz: .2 }); });
  const comida = [], prato = w.movel([8.5, .765, 6.36], (b) => { b.cyl(0, 0, 0, .12, .15, .016, 12, 0xe0dcd2); b.cyl(.27, 0, -.06, .034, .04, .13, 9, 0xcfd6d4, { topCol: 0xd9902f }); b.box(-.22, .001, 0, .012, .006, .19, 0xa5a6a8, { occ: false }); b.cyl(-.3, 0, -.16, .07, .08, .012, 10, 0xe0dcd2); b.blob(-.3, .06, -.16, .05, .05, .05, 0xa8433a, { irr: .05 }); });
  for (const [x, z, k] of [[-.045, .02, 0], [.05, -.02, 1], [0, .075, 2]]) comida.push(w.movel([8.5 + x, .782, 6.36 + z], (b) => { if (k < 2) { b.box(0, 0, 0, .09, .022, .1, 0xc49a62, { ry: k * .5 }); b.box(0, .022, 0, .08, .008, .09, 0xe3c46a, { ry: k * .5 }); b.box(0, .03, 0, .09, .022, .1, 0xc99f68, { ry: k * .5 }); } else b.blob(0, .012, 0, .05, .016, .032, 0xe6cf6a, { irr: .1 }); }));
  const carta = w.movel([8.78, .766, 6.44], (b) => { b.box(0, 0, 0, .16, .004, .11, 0xf0e9d6, { occ: false }); b.box(0, .004, .02, .156, .022, .07, 0xe9e1cc, { occ: false, rx: -.12, top: [1, .1] }); }, { ry: .25 });
  const bn = braco(w, { nua: true }), bm = braco(w, {});
  somCasa(w); let M; const pronto = () => { M = new Missoes(TAREFAS.manha.titulo, TAREFAS.manha.itens); };

  if (Object.keys(save.dados.marcas).length) { // retomando
    pronto(); const p = save.dados.pos || [1.8, Q, 5.6, 0]; if (save.tem('vestir')) w.portas.kim.ja(true); if (save.tem('cafe')) { comida.forEach((c) => { c.visible = false; }); carta.visible = false; } jogador.colocar(p[0], p[1] + .02, p[2], p[3]); d.clarear(1.2).catch(() => { });
  } else { // ---- acordando ----
    engine.lid = 1; engine.blur = 2.4; const px = .62, py = Q + .74, pz = 7.86; jogador.fixar(px, py, pz, 0, 1.22, .001, .001); jogador.cutscene(); engine.cam.rotation.set(1.22, 0, .05); engine.cam.position.set(px, py, pz); let toca = true, t = 0; d.processo((dt) => { if (!toca) return true; t -= dt; if (t <= 0) { t = 1.15; audio.sfx('alarme', w.despPos); } }).catch(() => { });
    ui.preto(d.pretoV = 0); await d.espera(3.2); await olhos(d, 1, .72, 1.1); await olhos(d, .72, 1, .5); await d.espera(.5); d.anima(3, (k) => { engine.blur = mix(2.4, .5, k); }).catch(() => { }); await olhos(d, 1, .42, 1.3); await d.espera(.7); await olhos(d, .42, .95, .16); await olhos(d, .95, .12, .7); d.anima(1.6, (k) => { engine.blur = mix(.5, 0, k); }).catch(() => { }); await d.espera(2.2); await olhos(d, .12, .9, .12); await olhos(d, .9, 0, .3); await d.espera(1);
    // vira para o despertador e desliga com um tapinha
    const a = [1.22, 0, .05], alvo = [-.2, -1.93, -.35]; await d.anima(1.5, (k) => { engine.cam.rotation.set(mix(a[0], alvo[0], k), mix(a[1], alvo[1], k), mix(a[2], alvo[2], k)); });
    await d.espera(.35); bn.por([.42, -.5, -.3], [.5, .7, 0]); await bn.ir(d, .55, [.09, .07, -.62], [.62, .62, 0]); await bn.ir(d, .1, [.06, .0, -.68], [.3, .6, 0]); toca = false; audio.sfx('tapa', w.despPos); const y0 = w.relogio.position.y; await d.anima(.16, (k) => { w.relogio.position.y = y0 - Math.sin(k * 3.14) * .006; w.relogio.rotation.z = Math.sin(k * 3.14) * .05; }); await d.espera(.7); await bn.ir(d, .7, [.45, -.6, -.3], [.5, .7, 0]); bn.some(); await d.espera(.6);
    // senta e levanta
    audio.sfx('lencol'); const c = engine.cam.position.clone(), r = engine.cam.rotation.clone(); await d.anima(1.7, (k) => { engine.cam.position.set(mix(c.x, .8, k), mix(c.y, Q + 1.02, k), mix(c.z, 7.3, k)); engine.cam.rotation.set(mix(r.x, -.18, k), mix(r.y, -1.0, k), mix(r.z, 0, k)); }); await d.espera(.5); await olhos(d, 0, .7, .2); await olhos(d, .7, 0, .35); await d.anima(1.3, (k) => { engine.cam.position.set(mix(.8, 1.62, k), mix(Q + 1.02, Q + 1.52, k) - Math.sin(k * 3.14) * .1, mix(7.3, 6.85, k)); engine.cam.rotation.set(mix(-.18, -.05, k), mix(-1.0, -.35, k), 0); }); audio.passo('madeira', 1);
    jogador.colocar(1.62, Q, 6.85, -.35, -.05); await d.olharPara([1.98, Q + .1, 6.0], .9); pronto();
  }

  // ---- vestir ----
  w.interagir({ id: 'roupa', pos: [1.98, Q + .16, 6.12], tam: .4, raio: 2, rotulo: 'Vestir', obj: true, ativo: () => M.pode('vestir'), acao: async () => { d.controle(false); await d.escurecer(.6); audio.sfx('pano'); await d.espera(1.2); audio.sfx('pano'); roupa.visible = false; w.ocultos.delete('camaKim'); await d.espera(.7); M.concluir('vestir'); await d.clarear(.8); d.controle(true); await d.comentar(MANHA.vestiu); } });
  portaLivre(d, w, 'kim', async () => { if (!M.feito('vestir')) { await d.comentar(MANHA.semRoupa); return false; } }); portaLivre(d, w, 'banho');
  portaLivre(d, w, 'pais', async (o) => { audio.sfx('trancada', o.meio, { v: .1 }); await d.comentar(MANHA.quartoPais); return false; });
  // ---- dentes ---- escova, depois a pia
  let escovou = save.tem('escovou'); const p1 = [5.98, Q, 3.8], perto = async () => { d.controle(false); const a = jogador.p.clone(); jogador.modo = 'parado'; await d.anima(.6, (k) => { jogador.p.set(mix(a.x, p1[0], k), Q, mix(a.z, p1[2], k)); }); await d.olharPara([6.8, Q + 1.5, 3.76], .5); };
  w.interagir({ id: 'escova', pos: [w.escovaPos[0], w.escovaPos[1] + .02, w.escovaPos[2]], tam: .22, raio: 1.7, rotulo: 'Escovar os dentes', obj: true, ativo: () => M.pode('dentes') && !escovou, acao: async () => { await perto(); escova.visible = false; audio.sfx('pega'); await d.espera(.35); const e = w.movel([0, -30, 0], (b) => { b.box(0, 0, 0, .012, .012, .17, 0x4f7f9a, { occ: false }); b.box(0, .01, -.075, .014, .016, .026, 0xe6e2da, { occ: false }); }); bm.add(e); e.position.set(-.05, .0, -.12); e.rotation.set(0, 1.35, 0); bm.por([.3, -.5, -.2], [.3, .5, 0]); await bm.ir(d, .5, [.17, -.2, -.24], [.35, .75, .2]); audio.sfx('escova'); await d.anima(2.5, (k, r) => { bm.position.x = .17 + Math.sin(r * 47) * .022; }, (t) => t); audio.sfx('agua', w.piaPos, { v: .1 }); await d.espera(.5); await bm.ir(d, .5, [.35, -.55, -.2], [.3, .5, 0]); bm.some(); bm.remove(e); escova.visible = true; escovou = true; save.marcar('escovou'); d.controle(true); await d.comentar(MANHA.dentes); } });
  w.interagir({ id: 'pia', pos: [w.piaPos[0], w.piaPos[1] - .02, w.piaPos[2] - .06], tam: .28, raio: 1.7, rotulo: () => escovou ? 'Molhar o rosto' : 'Usar', get obj() { return escovou; }, ativo: () => M.pode('dentes'), acao: async () => { if (!escovou) return d.comentar(MANHA.piaAntes); await perto(); const jato = w.movel([6.52, Q + .87, 3.75], (b) => b.cyl(0, 0, 0, .008, .008, .11, 5, 0xb9cdd2), { sombra: false }); audio.sfx('agua', w.piaPos); await d.espera(.7); const a = jogador.pitch; await d.anima(.6, (k) => { jogador.pitch = mix(a, -1.05, k); jogador.alt = mix(1.52, 1.22, k); }); for (let i = 0; i < 2; i++) { await d.anima(.32, (k) => { engine.lid = k; engine.blur = k * 2; }); audio.sfx('agua', null, { v: .25 }); await d.espera(.25); await d.anima(.4, (k) => { engine.lid = 1 - k; engine.blur = 2 - k; }); } jato.visible = false; await d.anima(.9, (k) => { jogador.pitch = mix(-1.05, .02, k); jogador.alt = mix(1.22, 1.52, k); engine.blur = 1 - k; }); await d.espera(.6); M.concluir('dentes'); d.controle(true); await d.comentar(MANHA.molhado); } });
  // ---- café ----
  w.interagir({ id: 'comida', pos: [8.55, .84, 6.38], tam: .4, raio: 2, rotulo: 'Tomar café', get obj() { return M.pode('cafe'); }, ativo: () => !M.feito('cafe'), acao: async () => {
    if (!M.pode('cafe')) return d.comentar(MANHA.cafeAntes); d.controle(false); await d.escurecer(.4); jogador.fixar(8.5, 1.13, 6.92, 0, -.52, .55, .35); audio.sfx('pega'); await d.clarear(.5); await d.espera(.6); await d.olharPara([8.78, .77, 6.44], .7); audio.sfx('papel'); carta.visible = false; ui.carta(MANHA.carta); entrada.destravar(); await cartaFechar(d); ui.semCarta(); audio.sfx('papel'); entrada.travar(); await d.espera(.7); await d.olharPara([8.5, .78, 6.36], .6);
    for (const c of comida) { bm.por([.3, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .45, [.12, -.24, -.42], [-.5, .1, 0]); c.visible = false; audio.sfx('pega'); await bm.ir(d, .5, [.08, -.2, -.24], [.5, .5, 0]); audio.sfx('comer'); await d.espera(1.7); await bm.ir(d, .3, [.32, -.55, -.2], [.2, .1, 0]); } bm.some(); audio.sfx('prato', [8.5, .8, 6.4]); M.concluir('cafe'); await d.pensar(MANHA.comeu); await d.escurecer(.4); jogador.colocar(8.0, 0, 7.45, .6); await d.clarear(.5); d.controle(true);
  } });
  // ---- sair ----
  let foi = false; portaLivre(d, w, 'entrada', async () => { if (!M.feito('dentes')) { await d.comentar(M.feito('vestir') ? MANHA.saiuSemDentes : MANHA.semRoupa); return false; } if (!M.feito('cafe')) { await d.comentar(MANHA.saiuSemCafe); return false; } M.concluir('sair'); foi = true; }).obj = false;
  w.up.push((dt) => { w.refVel = Math.hypot(jogador.vel.x, jogador.vel.z) > .3 ? 1.3 : 0; });
  d.controle(true); await d.ate(() => foi); d.controle(false); await d.espera(.9); audio.musica('narracao'); ui.tarefas('', null); await d.narrar(...IDA_ESCOLA);
}
async function cartaFechar(d) { const b = ui.$('#carta-ok'); let ok = false; const f = () => { ok = true; }; await d.espera(.5); b.addEventListener('click', f); b.focus({ preventScroll: true }); entrada.aoAvancar2 = f; try { d._av = f; await d.ate(() => { if (!d._av) d._av = f; return ok; }); } finally { b.removeEventListener('click', f); d._av = null; } }
