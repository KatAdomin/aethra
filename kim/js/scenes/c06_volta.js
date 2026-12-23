// CENAS 6 e 7 — de volta em casa: explorar, avisar a mãe, pegar o skate e sair.
import { criarCasa } from '../world/casa.js';
import { criarMae } from '../world/pessoas.js';
import { THREE } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS, VOLTA } from '../content/dialogos.js';
import * as F from '../world/moveis.js';
import { braco, objetosCasa, portaLivre, somCasa } from './comum.js';

export async function rodar(d) {
  const w = d.mundo(criarCasa('tarde', { voltou: true })), Q = 3; objetosCasa(d, w, true); somCasa(w); audio.musica(null, 4); const bm = braco(w, {});
  const mae = criarMae(); w.personagem(mae, 8.85, Q, 6.5, Math.PI); mae.por('celular', { h: .47, ab: .03 }); d.quem.mae = mae; { const c = w.movel([0, -30, 0], (b) => { b.box(0, 0, 0, .075, .009, .15, 0x1a171c); }), t = w.movel([0, -30, 0], (b) => b.box(0, .0095, 0, .066, .001, .136, 0x9fb6c6), { luz: true }); const g = new THREE.Group(); g.add(c, t); c.position.set(0, 0, 0); t.position.set(0, 0, 0); mae.prender(g, 'hR', [.035, -.06, .04], [1.15, 0, .1]); }
  const sk = w.movel([2.95, Q, 5.95], (b) => F.skate(b), { ry: .7 }); sk.visible = !save.tem('skate'); w.portas.kim.ja(true); w.portas.banho.ja(false);
  const M = new Missoes(TAREFAS.volta.titulo, TAREFAS.volta.itens), P = save.dados.pos; if (P && Object.keys(save.dados.marcas).length) jogador.colocar(P[0], P[1] + .02, P[2], P[3]); else { jogador.colocar(5.16, 0, 7.75, 0); w.portas.entrada.ja(true); d.depois((900) / 1000, () => { if (engine.mundo === w) w.portas.entrada.abrir(false); }); } d.clarear(1.6).catch(() => { });
  for (const k of ['kim', 'banho', 'pais']) portaLivre(d, w, k); w.interagir({ id: 'mae', pos: [8.85, Q + 1.15, 6.4], tam: .5, raio: 2.4, rotulo: 'Conversar', get obj() { return M.pode('mae'); }, ativo: () => M.pode('mae'), acao: async () => { d.controle(false); mae.olhar(() => engine.cam.position); await d.olharPara(mae.posCabeca(), .7); await d.espera(.3); await d.falar(VOLTA.mae); M.concluir('mae'); mae.olhar(null); d.controle(true); } });
  w.interagir({ id: 'skate', pos: [2.95, Q + .12, 5.95], tam: .4, raio: 2, rotulo: () => M.feito('mae') ? 'Pegar o skate' : 'Olhar', get obj() { return M.pode('skate'); }, ativo: () => !M.feito('skate'), acao: async () => { if (!M.pode('skate')) return d.comentar(VOLTA.skateAntes); d.controle(false); await d.olharPara([2.95, Q + .1, 5.95], .4); bm.por([.3, -.5, -.2], [.1, .1, 0]); await bm.ir(d, .4, [.1, -.26, -.5], [-.6, .1, 0]); audio.sfx('skate', [2.95, Q, 5.95]); const p0 = sk.position.clone(); d.anima(.5, (k) => { sk.position.lerpVectors(p0, engine.cam.position, k * .8); sk.position.y -= k * .3; sk.rotation.x = k * .9; }).then(() => { sk.visible = false; }).catch(() => { }); await bm.ir(d, .55, [.3, -.6, -.2], [.1, .1, 0]); bm.some(); M.concluir('skate'); d.controle(true); } });
  let foi = false; portaLivre(d, w, 'entrada', async () => { if (!M.feito('mae')) { await d.comentar(VOLTA.semAvisar); return false; } if (!M.feito('skate')) { await d.comentar(VOLTA.semSkate); return false; } M.concluir('sair2'); foi = true; });
  w.up.push(() => { w.refVel = Math.hypot(jogador.vel.x, jogador.vel.z) > .3 ? 1.3 : 0; }); d.controle(true); await d.ate(() => foi); d.controle(false); await d.espera(.8); await d.escurecer(1.3); ui.tarefas('', null); await d.espera(.7);
}
