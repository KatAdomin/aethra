// CAPÍTULO 2, CENAS 1 e 2 — Kim acorda atrasado, com um minuto no relógio, e a porta dos pais está entreaberta.
import { criarCasa } from '../world/casa.js';
import { criarRetrato } from '../world/retrato.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { mix } from '../core/kit.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS2, MANHA2 as T, OBJETOS2 } from '../content/capitulo2.js';
import { braco, examinar, objetosCasa, percurso, portaLivre, somCasa } from './comum.js';
import { acordarAtrasado, arrumar, preparar } from './rotina.js';
export const TEMPO = 60;

export async function rodar(d) {
  const w = d.mundo(criarCasa('manha', { semIrmao: true, paisBagunca: 2, hora: T.hora })), Q = 3, pais = w.portas.pais; objetosCasa(d, w, false, { textos: OBJETOS2, vez: 0, sem: ['mochilaIrmao', 'frutas'], mudo: true });
  const cenario = preparar(w, { so: true }), bn = braco(w, { nua: true }), bm = braco(w, {}), be = braco(w, { lado: -1 }); somCasa(w); audio.musica(null, 3); let M; const pronto = () => { M = new Missoes(TAREFAS2.manha.titulo, TAREFAS2.manha.itens); };
  // o porta-retrato, caído de frente para cima
  const ret = criarRetrato(w); ret.position.set(8.42, Q + .016, 4.36); ret.rotation.set(-Math.PI / 2, 0, .55); w.clarear(ret, 8.42, Q + 1.3, 4.2, .3);

  // relógio da pressa: conta enquanto Kim está na casa; no quarto dos pais ele some e para, e depois continua de onde estava
  let tempo = save.dados.marcas.tempo ?? TEMPO, conta = false, noQuarto = false, avisou = tempo <= 0, seg = 99; w.relogioT = () => ({ tempo, noQuarto });
  w.up.push((dt) => { if (!conta) return; if (noQuarto) { ui.crono(null); return; } if (!document.querySelector('#fala').classList.contains('on')) tempo = Math.max(0, tempo - dt); ui.crono(tempo); const s = Math.ceil(tempo); if (s !== seg) { seg = s; if (s <= 10 && s > 0) audio.sfx('tecla', null, { v: .05 }); } });

  if (Object.keys(save.dados.marcas).length) { pronto(); const p = save.dados.pos || [1.8, Q, 5.6, 0]; if (save.tem('vestir')) w.portas.kim.ja(true); if (save.tem('cafe')) w.maca.visible = false; if (save.tem('viuPais')) pais.ja(true); else pais.ajar(.32); jogador.colocar(p[0], p[1] + .02, p[2], p[3]); d.clarear(1.2).catch(() => { }); }
  else { pais.ajar(.32); await d.cartela('Capítulo 2', 'O dia do atraso'); await acordarAtrasado(d, w, bn, { hora: T.hora, fala: T.acordou }); pronto(); }
  const concluir = M.concluir.bind(M); M.concluir = (id) => { save.dados.marcas.tempo = tempo; return concluir(id); };

  // ---- a porta entreaberta ----
  const abrePais = () => w.interagir({ id: 'porta-pais', pos: pais.meio, tam: .5, raio: 2, rotulo: 'Abrir', ativo: () => !save.tem('viuPais'), acao: async () => {
    noQuarto = true; d.controle(false); await percurso(d, [[7.98, 1.72]], 1.5, { vira: false }); await d.olharPara([8.1, Q + 1.35, 2.57], .7); await d.espera(.4); be.por([-.4, -.5, -.3], [.4, -.3, 0]); await be.ir(d, .9, [.07, -.1, -.6], [.75, .05, 0]); audio.sfx('pega', pais.meio, { v: .06 }); await d.espera(.7);
    // empurra devagar enquanto se aproxima
    audio.sfx('rangido', pais.meio); pais.vel = .27; pais.aberta = true; pais.alvo = 1; const z0 = jogador.p.z, x0 = jogador.p.x; d.olharPara([8.6, Q + 1.0, 5.4], 2.8).catch(() => { }); d.depois(1.3, () => be.ir(d, .9, [-.45, -.5, -.35], [.4, -.3, 0]).then(() => be.some(), () => { })); await d.anima(3.0, (k) => { jogador.p.z = mix(z0, 2.62, k); jogador.p.x = mix(x0, 8.05, k); jogador.bob = .25; }); pais.vel = 1.7; await d.espera(.4); await d.falar([['kim', T.entrou]]); await d.espera(.3);
    save.dados.marcas.tempo = tempo; save.marcar('viuPais', [8.05, Q, 2.0, Math.PI]); d.controle(true);
  } }); arrumar(d, w, M, T, cenario, bm, abrePais, { pressa: true });
  let dentro = false, saiu = save.tem('viuPais'); w.up.push(() => { if (!save.tem('viuPais') || !d.livre) return; const p = jogador.p, no = p.y > 2.5 && p.x > 6.9 && p.z > 2.44; if (no) { dentro = noQuarto = true; } else if (noQuarto) { noQuarto = false; if (dentro && !saiu) { saiu = true; d.comentar(T.saiuDoQuarto, true).catch(() => { }); } } });
  // ---- o porta-retrato ----
  let viu = false; w.interagir({ id: 'retrato', pos: [8.42, Q + .06, 4.36], tam: .4, raio: 2.1, rotulo: 'Pegar o porta-retrato', get obj() { return !viu; }, acao: async () => { viu = true; let falou = false; await examinar(d, w, ret, { aoVer: async (l) => { if (l === 'frente' && !falou) { falou = true; await d.falar([['kim', T.retrato]]); } if (l === 'verso') { w.viuVerso = true; audio.sfx('coracao', null, { v: .12 }); await d.espera(1.3); audio.sfx('coracao', null, { v: .16 }); await d.espera(1.7); } } }); } });

  // ---- comer, se quiser ----
  w.interagir({ id: 'frutas', pos: [10.68, 1.02, 1.62], tam: .32, raio: 2.1, rotulo: 'Pegar uma maçã', obj: true, ativo: () => M.pode('cafe'), acao: async () => {
    d.controle(false); await d.olharPara([10.64, .98, 1.64], .25); bm.por([.3, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .28, [.05, -.2, -.5], [.12, .22, 0]); audio.sfx('fruta', [10.68, 1, 1.6]); const m = w.maca, F = [.3, .35, 2.75], B = [.62, .3, 2.6]; bm.add(m); m.position.set(0, -.062, -.075); m.rotation.set(0, 0, Math.PI); bm.some();
    await bm.ir(d, .3, [.13, -.24, -.4], F, [.3, -.52, -.3]); for (let i = 0; i < 2; i++) { await bm.ir(d, .2, [.06, -.15, -.25], B); audio.sfx('mordida'); await d.espera(.12); audio.sfx('comer', null, { v: .08 }); await bm.ir(d, .24, [.15, -.25, -.4], F); await d.espera(.25); } await bm.ir(d, .25, [.34, -.58, -.22], [.2, .1, 0]); bm.some(); bm.remove(m); M.concluir('cafe'); d.controle(true);
  } });

  // ---- sair ----
  let foi = false; portaLivre(d, w, 'entrada', async () => { if (!M.feito('vestir')) { await d.comentar(T.semRoupa); return false; } if (!M.feito('dentes')) { await d.comentar(T.semDentes); return false; } M.concluir('sair'); foi = true; }).obj = false;
  w.up.push(() => { if (!avisou && tempo <= 0 && d.livre) { avisou = true; d.comentar(T.tempo).catch(() => { }); } });
  conta = true; d.controle(true); await d.ate(() => foi); conta = false; d.controle(false); await d.espera(.7); ui.crono(null); audio.musica('narracao'); ui.tarefas('', null); await d.narrar(T.transicao); void engine;
}
