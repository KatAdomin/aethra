// CENAS 1 a 3 — acordar, se arrumar, tomar café e sair.
import { criarCasa } from '../world/casa.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { entrada } from '../core/input.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS, MANHA, IDA_ESCOLA } from '../content/dialogos.js';
import { braco, objetosCasa, portaLivre, somCasa } from './comum.js';
import { acordar, arrumar, preparar } from './rotina.js';

export async function rodar(d) {
  const w = d.mundo(criarCasa('manha')), Q = 3; w.portas.pais.ja(false); objetosCasa(d, w, false);
  const cenario = preparar(w);
  const comida = [], prato = w.movel([8.5, .765, 6.36], (b) => { b.cyl(0, 0, 0, .12, .15, .016, 12, 0xe0dcd2); b.cyl(.27, 0, -.06, .034, .04, .13, 9, 0xcfd6d4, { topCol: 0xd9902f }); b.box(-.22, .001, 0, .012, .006, .19, 0xa5a6a8, { occ: false }); b.cyl(-.3, 0, -.16, .07, .08, .012, 10, 0xe0dcd2); b.blob(-.3, .06, -.16, .05, .05, .05, 0xa8433a, { irr: .05 }); });
  for (const [x, z, k] of [[-.045, .02, 0], [.05, -.02, 1], [0, .075, 2]]) comida.push(w.movel([8.5 + x, .782, 6.36 + z], (b) => { if (k < 2) { b.box(0, 0, 0, .09, .022, .1, 0xc49a62, { ry: k * .5 }); b.box(0, .022, 0, .08, .008, .09, 0xe3c46a, { ry: k * .5 }); b.box(0, .03, 0, .09, .022, .1, 0xc99f68, { ry: k * .5 }); } else b.blob(0, .012, 0, .05, .016, .032, 0xe6cf6a, { irr: .1 }); }));
  const carta = w.movel([8.78, .766, 6.44], (b) => { b.box(0, 0, 0, .16, .004, .11, 0xf0e9d6, { occ: false }); b.box(0, .004, .02, .156, .022, .07, 0xe9e1cc, { occ: false, rx: -.12, top: [1, .1] }); }, { ry: .25 });
  const bn = braco(w, { nua: true }), bm = braco(w, {});
  somCasa(w); let M; const pronto = () => { M = new Missoes(TAREFAS.manha.titulo, TAREFAS.manha.itens); };

  if (Object.keys(save.dados.marcas).length) { // retomando
    pronto(); const p = save.dados.pos || [1.8, Q, 5.6, 0]; if (save.tem('vestir')) w.portas.kim.ja(true); if (save.tem('cafe')) { comida.forEach((c) => { c.visible = false; }); carta.visible = false; } jogador.colocar(p[0], p[1] + .02, p[2], p[3]); d.clarear(1.2).catch(() => { });
  } else { // ---- acordando ----
    await acordar(d, w, bn, MANHA); pronto();
  }

  arrumar(d, w, M, MANHA, cenario, bm);
  // ---- café ----
  w.interagir({ id: 'comida', pos: [8.55, .84, 6.38], tam: .4, raio: 2, rotulo: 'Tomar café', get obj() { return M.pode('cafe'); }, ativo: () => !M.feito('cafe'), acao: async () => {
    if (!M.pode('cafe')) return d.comentar(MANHA.cafeAntes); d.controle(false); await d.escurecer(.4); jogador.fixar(8.5, 1.13, 6.92, 0, -.52, .55, .35); audio.sfx('pega'); await d.clarear(.5); await d.espera(.6); await d.olharPara([8.78, .77, 6.44], .7); await d.falar([['kim', MANHA.viuCarta]]); audio.sfx('papel'); carta.visible = false; ui.carta(MANHA.carta); entrada.destravar(); await cartaFechar(d); ui.semCarta(); audio.sfx('papel'); entrada.travar(); await d.espera(.7); await d.falar([['kim', MANHA.leuCarta]]); await d.olharPara([8.5, .78, 6.36], .6);
    for (const c of comida) { bm.por([.3, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .45, [.12, -.24, -.42], [-.5, .1, 0]); c.visible = false; audio.sfx('pega'); await bm.ir(d, .5, [.08, -.2, -.24], [.5, .5, 0]); audio.sfx('comer'); await d.espera(1.7); await bm.ir(d, .3, [.32, -.55, -.2], [.2, .1, 0]); } bm.some(); audio.sfx('prato', [8.5, .8, 6.4]); M.concluir('cafe'); await d.escurecer(.4); jogador.colocar(8.0, 0, 7.45, .6); await d.clarear(.5); d.controle(true);
  } });
  // ---- sair ----
  let foi = false; portaLivre(d, w, 'entrada', async () => { if (!M.feito('dentes')) { await d.comentar(M.feito('vestir') ? MANHA.saiuSemDentes : MANHA.semRoupa); return false; } if (!M.feito('cafe')) { await d.comentar(MANHA.saiuSemCafe); return false; } M.concluir('sair'); foi = true; }).obj = false;
  d.controle(true); await d.ate(() => foi); d.controle(false); await d.espera(.9); audio.musica('narracao'); ui.tarefas('', null); await d.narrar(...IDA_ESCOLA);
}
async function cartaFechar(d) { const b = ui.$('#carta-ok'); let ok = false; const f = () => { ok = true; }; await d.espera(.5); b.addEventListener('click', f); b.focus({ preventScroll: true }); entrada.aoAvancar2 = f; try { d._av = f; await d.ate(() => { if (!d._av) d._av = f; return ok; }); } finally { b.removeEventListener('click', f); d._av = null; } }
