// SEGUNDO DIA, CENAS 10 a 12 — final do dia: a mensagem não vista, a porta trancada e a guitarra. CENA 13 — 02:37.
import { criarCasa } from '../world/casa.js';
import { mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { entrada } from '../core/input.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { tocarMusica } from '../core/violao.js';
import { TAREFAS1, TARDE1, NOITE1 as T, OBJETOS1 } from '../content/capitulo1.js';
import { braco, objetosCasa, olhos, portaLivre, somCasa, telefone } from './comum.js';

export async function noite(d) {
  const w = d.mundo(criarCasa('anoitecer', { voltou: true, semIrmao: true })), Q = 3; objetosCasa(d, w, true, { textos: OBJETOS1, vez: 2, sem: ['mochilaIrmao', 'camaKim', 'guitarra', 'camaPais', 'comodaPais', 'janelaP'], mudo: true }); somCasa(w, { noite: true }); audio.musica(null, 4); w.maca.visible = false;
  const bm = braco(w, {}), be = braco(w, { lado: -1 }), cel = telefone(d, w, bm), M = new Missoes(TAREFAS1.noite.titulo, TAREFAS1.noite.itens), P = save.dados.pos; w.portas.kim.ja(true); w.portas.banho.ja(false); w.portas.pais.ja(false);
  if (P && Object.keys(save.dados.marcas).length) jogador.colocar(P[0], P[1] + .02, P[2], P[3]); else { jogador.colocar(5.16, 0, 7.75, 0); w.portas.entrada.ja(true); d.depois(.9, () => { if (engine.mundo === w) w.portas.entrada.abrir(false); }); } d.clarear(1.8).catch(() => { });
  for (const k of ['kim', 'banho']) portaLivre(d, w, k); portaLivre(d, w, 'entrada', async () => { await d.comentar(T.portaRua); return false; });
  let bateu = false; w.interagir({ id: 'porta-pais', pos: w.portas.pais.meio, tam: .45, raio: 1.9, rotulo: 'Abrir', ativo: () => !bateu, acao: async () => { bateu = true; audio.sfx('trancada', w.portas.pais.meio); d.controle(false); await d.olharPara(w.portas.pais.meio, .4); await d.espera(.7); d.controle(true); await d.comentar(T.portaPais, true); } });
  const guita = w.interagir({ id: 'guitarra', pos: [.6, Q + .55, 6.03], tam: .4, raio: 2.1, rotulo: 'Tocar guitarra', get obj() { return M.pode('tocar'); }, ativo: () => M.pode('tocar'), acao: async () => { d.controle(false); await tocar(d, w, bm, be); M.concluir('tocar'); await d.clarear(.9); await d.falar([['kim', T.tocou[0]]]); await d.espera(1.1); await d.falar([['kim', T.tocou[1]]]); d.controle(true); } }); void guita;
  let dormiu = false; w.interagir({ id: 'cama', pos: [.62, Q + .5, 7.1], tam: .7, raio: 2.1, rotulo: () => M.pode('dormir') ? 'Dormir' : 'Olhar', get obj() { return M.pode('dormir'); }, ativo: () => !dormiu, acao: async () => { if (!M.pode('dormir')) return d.comentar(T.camaAntes); M.concluir('dormir'); dormiu = true; } });
  d.controle(true);
  // antes de subir a escada, olha o celular
  if (!save.tem('celular')) {
    await d.ate(() => d.livre && jogador.p.y < 1 && jogador.p.x < 2.0 && jogador.p.z < 1.35); d.controle(false); await d.espera(.2); await cel.pega(); ui.mensagens({ nome: 'Mãe', lista: [{ txt: TARDE1.mensagem, hora: '15:20', est: 'Enviada. Ainda não vista' }] }); await d.espera(1.7); await d.falar([['kim', T.semVer[0]]]); await d.espera(1.2); await d.falar([['kim', T.semVer[1]]]); ui.semMensagens(); await cel.guarda(); save.marcar('celular', [jogador.p.x, jogador.p.y, jogador.p.z, jogador.yaw]); d.controle(true);
  }
  if (!M.feito('subir')) { await d.ate(() => jogador.p.y > 2.5 && jogador.p.x < 4.5 && jogador.p.z > 2.75); M.concluir('subir'); }
  await d.ate(() => dormiu); d.controle(false); audio.sfx('lencol'); await d.olharPara([.62, Q + .55, 7.4], .8); await d.escurecer(1.8); ui.tarefas('', null); audio.ambiente({ grilos: .4 }); await d.espera(1.6);
}

// Kim senta na beira da própria cama com a guitarra no colo
async function tocar(d, w, bm, be) {
  const g = w.guitarra, Q = 3, volta = { p: g.position.clone(), r: g.rotation.clone(), o: g.rotation.order }; await d.olharPara([.6, Q + .5, 6.03], .4); bm.por([.3, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .45, [.05, -.2, -.5], [-.3, .1, 0]); audio.sfx('pega', [.6, 3.6, 6]); await d.escurecer(.7); bm.some(); audio.sfx('lencol', null, { v: .07 });
  jogador.fixar(.86, Q + 1.13, 7.05, -Math.PI / 2 - .12, -.2, .2, .12); const cam = engine.cam; cam.add(g); g.rotation.order = 'XYZ'; g.rotation.set(-.8, 0, 1.25); g.position.set(.5, -.36, -.52); const vr = { d: 0, e: 0, l: 0 }; let vivo = true;
  bm.por([.34, -.25, -.46], [-.35, .6, -.1]); be.por([-.3, -.27, -.58], [.5, -.25, -2.7]);
  // a mão direita bate nas cordas e a esquerda anda pelo braço da guitarra conforme a trilha
  d.processo((dt) => { if (!vivo) return true; vr.d = Math.max(0, vr.d - dt * 4.5); vr.e = mix(vr.e, vr.l, 1 - Math.exp(-dt * 9)); const s = Math.sin(vr.d * 3.14), r = Math.sin(engine.t * 1.3) * .004; bm.position.set(.34 - s * .006, -.25 - s * .03 + r, -.46 + s * .012); bm.rotation.x = -.35 - s * .14; be.position.set(-.3 + vr.e * .034, -.27 - vr.e * .012 + r, -.58 + vr.e * .008); g.position.y = -.36 + r; });
  await d.clarear(1); audio.nivel('grilos', .25); await d.espera(.3); await d.falar([['kim', T.vaiTocar]]); await d.espera(.4); const res = await tocarMusica(d, (l) => { vr.d = 1; vr.l = l - 1.5; }); w.resultado = res; await d.espera(.6); await d.escurecer(.8); vivo = false; bm.some(); be.some(); cam.remove(g); g.rotation.order = volta.o; g.position.copy(volta.p); g.rotation.copy(volta.r); w.scene.add(g); entrada.travar(); audio.sfx('pega', [.6, 3.6, 6]); jogador.colocar(1.75, Q, 6.55, .9, -.12); jogador.parar();
}

export async function madrugada(d) {
  const w = d.mundo(criarCasa('madrugada', { voltou: true, semIrmao: true, hora: '02:37' })), Q = 3, cam = engine.cam, x = .62, y = Q + .76, z = 7.82; w.espelhoLigado = false; w.portas.kim.ja(false); ui.preto(d.pretoV = 1); audio.musica(null, 2); audio.ambiente({ sala: .3, grilos: .4, vento: .25 }); jogador.fixar(x, y, z, -.5, .55, 1.25, .8); jogador.cutscene(); cam.position.set(x, y, z); cam.rotation.set(.75, -.35, -.06); engine.ajustaFov(66); engine.lid = 1;
  await d.espera(3.6); ui.preto(d.pretoV = 0); engine.blur = 2; await olhos(d, 1, .8, 1.2); await olhos(d, .8, 1, .5); await d.espera(.7); d.anima(2.6, (k) => { engine.blur = mix(2, 0, k); }).catch(() => { }); await olhos(d, 1, .35, 1.6); await olhos(d, .35, .75, .2); await olhos(d, .75, 0, .8);
  await d.anima(2.4, (k) => cam.rotation.set(mix(.75, .12, k), mix(-.35, -1.35, k), mix(-.06, -.1, k))); ui.hora(T.hora); d.depois(5, () => ui.hora(null)); await d.espera(1.2);
  // daqui dá para olhar em volta, deitado
  jogador.fixar(x, y, z, -1.35, .12, 1.2, .62); jogador.modo = 'olhar'; await d.espera(4.2);
  const b = audio.laco('briga', { pos: [8.6, Q + 1.2, 5.4], v: 0, lp: 430, ref: 4.2, entra: 3 }); b.vol(.9, 4); w.briga = b; await d.espera(5.2); await d.falar([['kim', T.briga[0]]]); await d.espera(6.5); await d.falar([['kim', T.briga[1]]]); await d.espera(.9);
  // vira para o outro lado; o som vai embora junto com o sono
  const p0 = jogador.pitch, y0 = jogador.yaw; jogador.cutscene(); audio.sfx('lencol', null, { v: .06 }); b.vol(.3, 5); await d.anima(3.2, (k) => { cam.rotation.set(mix(p0, .02, k) + Math.sin(k * 3.14) * .25, mix(y0, 1.42, k), mix(0, .5, k)); cam.position.set(x + Math.sin(k * 3.14) * .03, y + Math.sin(k * 3.14) * .05, z); }); b.vol(.12, 6); await d.espera(1.6); await olhos(d, 0, .45, 2.2); b.vol(0, 6); await olhos(d, .45, .25, 1.2); d.anima(5, (k) => { engine.blur = k * 2; }).catch(() => { }); d.escurecer(8).catch(() => { }); await olhos(d, .25, 1, 5); await d.espera(3.4); b.parar(1); ui.preto(d.pretoV = 1); audio.ambiente({ grilos: .2 }); await d.espera(1); audio.musica('final');
}
