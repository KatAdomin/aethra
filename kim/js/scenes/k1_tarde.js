// SEGUNDO DIA, CENAS 6 e 7 — a casa vazia, o quarto dos pais revirado e a mensagem para a mãe.
import { criarCasa } from '../world/casa.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS1, TARDE1 as T, OBJETOS1 } from '../content/capitulo1.js';
import { braco, objetosCasa, portaLivre, somCasa, telefone, confirmar } from './comum.js';

export async function rodar(d) {
  const w = d.mundo(criarCasa('tarde', { voltou: true, semIrmao: true, paisBagunca: true })), Q = 3; objetosCasa(d, w, true, { textos: OBJETOS1, vez: 1, sem: ['mochilaIrmao'], mudo: true }); somCasa(w); audio.musica(null, 4); const bm = braco(w, {}), cel = telefone(d, w, bm); w.maca.visible = false;
  w.portas.kim.ja(true); w.portas.banho.ja(false); const M = new Missoes(TAREFAS1.tarde.titulo, TAREFAS1.tarde.itens), P = save.dados.pos; if (P && Object.keys(save.dados.marcas).length) jogador.colocar(P[0], P[1] + .02, P[2], P[3]); else { jogador.colocar(5.16, 0, 7.75, 0); w.portas.entrada.ja(true); d.depois(.9, () => { if (engine.mundo === w) w.portas.entrada.abrir(false); }); } d.clarear(1.6).catch(() => { });
  for (const k of ['kim', 'banho', 'pais']) portaLivre(d, w, k);
  let foi = false; portaLivre(d, w, 'entrada', async () => { if (!M.feito('maeTarde')) { await d.comentar(T.semAvisar); return false; } M.concluir('sairTarde'); foi = true; });
  d.controle(true);
  if (!M.feito('maeTarde')) {
    // entra, vê que não tem ninguém; quando sai do quarto, manda a mensagem
    if (!save.tem('viuBagunca')) {
      await d.ate(() => { const p = jogador.p; return d.livre && p.y > 2.5 && p.x > 6.95 && p.z > 2.75; }); d.controle(false); await d.olharPara([8.6, Q + .5, 5.4], .9); await d.espera(.7); await d.falar([['kim', T.quarto]]);
      // só olha em volta, sem dizer mais nada
      await d.espera(.3); await d.olharPara([9.3, Q + .5, 7.4], 1.4); await d.espera(.8); await d.olharPara([10.5, Q + .9, 5.1], 1.3); await d.espera(.7); await d.olharPara([8.3, Q + .1, 4.6], 1.3); await d.espera(.9); save.marcar('viuBagunca', [jogador.p.x, Q, jogador.p.z, jogador.yaw]); d.controle(true);
    }
    await d.ate(() => { const p = jogador.p; return p.y > 2.5 && p.z < 2.42 && d.livre; });
    d.controle(false); await d.espera(.35); await cel.pega(); ui.mensagens({ nome: 'Mãe' }); await d.espera(1); let n = 0, k0 = 0; const txt = T.mensagem; await d.ate((dt) => { n = Math.min(txt.length, n + dt * 17); const k = Math.floor(n); if (k !== k0) { if (k % 2) audio.sfx('tecla', null, { v: .03 }); k0 = k; ui.mensagens({ nome: 'Mãe', rascunho: txt.slice(0, k), botao: k >= txt.length }); } return n >= txt.length; });
    await confirmar(d, 'Enviar', '#msg-ok'); audio.sfx('envia'); ui.mensagens({ nome: 'Mãe', lista: [{ txt, hora: '15:20', est: 'Enviada' }] }); await d.espera(2.3); ui.semMensagens(); await cel.guarda(); M.concluir('maeTarde'); d.controle(true);
  }
  await d.ate(() => foi); d.controle(false); await d.espera(.8); audio.musica('narracao'); ui.tarefas('', null); await d.narrar(...T.transicao);
}
