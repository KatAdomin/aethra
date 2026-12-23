// CAPÍTULO 1, CENAS 1 a 3 — a mesma rotina de ontem, só que sem o irmão, sem café na mesa e com alguém chorando no quarto ao lado.
import { criarCasa } from '../world/casa.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { clamp, mix } from '../core/kit.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS1, MANHA1 as T, OBJETOS1 } from '../content/capitulo1.js';
import { braco, objetosCasa, portaLivre, somCasa } from './comum.js';
import { acordar, arrumar, preparar } from './rotina.js';

const CAPITULO = 'Capítulo 1';
export async function rodar(d) {
  const w = d.mundo(criarCasa('manha', { semIrmao: true })), Q = 3; w.portas.pais.ja(false); objetosCasa(d, w, false, { textos: OBJETOS1, vez: 0, sem: ['mochilaIrmao', 'frutas'], mudo: true });
  const cenario = preparar(w, { so: true }), bn = braco(w, { nua: true }), bm = braco(w, {}); somCasa(w); let M; const pronto = () => { M = new Missoes(TAREFAS1.manha.titulo, TAREFAS1.manha.itens); };
  // choro abafado: quase some no corredor e só fica claro perto da porta
  const porta = w.portas.pais.meio, choro = audio.laco('choro', { pos: [porta[0], porta[1], porta[2] + 1.2], v: 0, lp: 640, ref: 2.4 }); let vc = -1;
  w.up.push(() => { const p = engine.cam.position, no = p.y > 3.4 && !(p.x < 4.6 && p.z > 2.6), k = no ? clamp(1.15 - Math.hypot(p.x - porta[0], p.z - porta[2]) / 6.5) : 0, v = Math.round(k * .85 * 20) / 20; if (v !== vc) { vc = v; choro.vol(v, .8); } w.choro = v; });

  if (Object.keys(save.dados.marcas).length) { pronto(); const p = save.dados.pos || [1.8, Q, 5.6, 0]; if (save.tem('vestir')) w.portas.kim.ja(true); if (save.tem('cafe')) w.maca.visible = false; jogador.colocar(p[0], p[1] + .02, p[2], p[3]); d.clarear(1.2).catch(() => { }); }
  else { await d.cartela(CAPITULO, 'A ausência'); await acordar(d, w, bn, T); pronto(); }

  // porta dos pais: uma única reação, não abre e depois não responde mais
  let bateu = false; arrumar(d, w, M, T, cenario, bm, () => w.interagir({ id: 'porta-pais', pos: porta, tam: .45, raio: 1.9, rotulo: 'Abrir', ativo: () => !bateu, acao: async () => { bateu = true; d.controle(false); await d.olharPara(porta, .5); await d.espera(1.4); await d.falar([['kim', T.portaPais[0]]]); await d.espera(2); await d.falar([['kim', T.portaPais[1]]]); const z0 = jogador.p.z; await d.anima(1.1, (k) => { jogador.p.z = mix(z0, Math.max(1, z0 - .55), k); jogador.bob = .2; }); await d.espera(.3); d.controle(true); } }));

  // ---- sem café na mesa: ele percebe assim que chega na cozinha; sobra uma maçã da bandeja ----
  w.up.push(() => { const p = jogador.p; if (d.livre && !save.tem('semCafe') && !save.tem('cafe') && p.y < 1 && p.x > 7.1) { save.marcar('semCafe'); d.controle(false); (async () => { await d.olharPara([8.7, .78, 6.2], .9); await d.espera(.4); await d.falar([['kim', T.semCafe]]); d.controle(true); })().catch(() => { }); } });
  w.interagir({ id: 'frutas', pos: [10.68, 1.02, 1.62], tam: .32, raio: 2.1, rotulo: () => M.pode('cafe') ? 'Pegar uma maçã' : 'Olhar', get obj() { return M.pode('cafe'); }, ativo: () => !M.feito('cafe'), acao: async () => {
    if (!M.pode('cafe')) return d.comentar(T.frutasAntes); d.controle(false); await d.olharPara([10.64, .98, 1.64], .5); await d.falar([['kim', T.maca]]); bm.por([.3, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .5, [.05, -.2, -.5], [.12, .22, 0]); audio.sfx('fruta', [10.68, 1, 1.6]);
    // a maçã fica na palma, com a mão virada para cima
    const m = w.maca, F = [.3, .35, 2.75], B = [.62, .3, 2.6]; bm.add(m); m.position.set(0, -.062, -.075); m.rotation.set(0, 0, Math.PI); const polpa = w.movel([0, -30, 0], (b) => b.blob(0, 0, 0, .034, .034, .03, 0xe8dcb2, { det: 1, irr: .08, j: .05 })); m.add(polpa); polpa.position.set(.004, .012, .026); polpa.visible = false; bm.some();
    await bm.ir(d, .7, [.13, -.24, -.4], F, [.3, -.52, -.3]); await d.olharPara([9.4, 1.35, 2.6], 1.1);
    for (let i = 0; i < 4; i++) { await bm.ir(d, .4, [.06, -.15, -.25], B); audio.sfx('mordida'); polpa.visible = true; polpa.scale.setScalar(1 + i * .13); await d.espera(.2); audio.sfx('comer', null, { v: .08 }); await bm.ir(d, .45, [.15, -.25, -.4], F); await d.espera(1); }
    await bm.ir(d, .45, [.34, -.58, -.22], [.2, .1, 0]); bm.some(); bm.remove(m); M.concluir('cafe'); d.controle(true);
  } });

  // ---- sair ----
  let foi = false; portaLivre(d, w, 'entrada', async () => { if (!M.feito('dentes')) { await d.comentar(M.feito('vestir') ? T.saiuSemDentes : T.semRoupa); return false; } if (!M.feito('cafe')) { await d.comentar(T.saiuSemCafe); return false; } M.concluir('sair'); foi = true; }).obj = false;
  d.controle(true); await d.ate(() => foi); d.controle(false); choro.parar(1); await d.espera(.9); audio.musica('narracao'); ui.tarefas('', null); await d.narrar(...T.transicao);
}
