// TERCEIRO DIA, CENAS 4 e 5 — a ligação da mãe no meio da rua, o caminhão, e as coisas que ela pediu.
import { criarCasa } from '../world/casa.js';
import { ITENS, criarCaminhao, criarItens, criarSacola, criarTv } from '../world/coisas.js';
import { mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { TARDE1 } from '../content/capitulo1.js';
import { TAREFAS2, LIGACAO2 as T, OBJETOS2 } from '../content/capitulo2.js';
import { atender, braco, enviarMensagem, objetosCasa, olhos, ouvido, percurso, portaLivre, somCasa, telefone } from './comum.js';
const PX = 5.15; // caminho que leva até a porta de casa

export async function rodar(d) {
  const w = d.mundo(criarCasa('manha', { semIrmao: true, paisBagunca: 2, rua: true, hora: '07:44' })), Q = 3, bm = braco(w, {}), be = braco(w, { lado: -1 }), cel = telefone(d, w, bm); audio.musica(null, 4); w.maca.visible = false; w.portas.kim.ja(true); w.portas.pais.ja(true); w.portas.banho.ja(true);
  if (!save.tem('ligou')) await rua(d, w, bm, be, cel); else { const p = save.dados.pos; jogador.colocar(p[0], p[1] + .02, p[2], p[3]); d.clarear(1.2).catch(() => { }); }

  // ---------- as coisas da mãe ----------
  objetosCasa(d, w, true, { textos: OBJETOS2, vez: 1, sem: ['mochilaIrmao', 'frutas', 'tv'], mudo: true }); somCasa(w); const itens = criarItens(w), sac = criarSacola(w), tv = criarTv(w), total = ITENS.length, tem = () => itens.filter((i) => save.tem('i-' + i.id)).length; w.clarear(sac, 8.6, Q + 1.2, 5, .12); w.tvLiga = tv;
  const M = new Missoes(TAREFAS2.coisas.titulo, TAREFAS2.coisas.itens), it = M.item('juntar'), base = it.txt, conta = () => { it.txt = `${base} (${tem()} de ${total}).`; M.pinta(); }; conta(); itens.forEach((i) => { i.g.visible = !save.tem('i-' + i.id); });
  for (const k of ['kim', 'banho', 'pais']) portaLivre(d, w, k); portaLivre(d, w, 'entrada', async () => { if (!M.feito('mesa')) await d.comentar(T.portaRua); return false; });
  // a sacola fica na mão esquerda, no canto da tela, enquanto ele anda
  const MAO = [-.27, -.27, -.5], RM = [.32, -.12, .06]; be.add(sac); sac.position.set(0, -.475, -.07); sac.rotation.set(-.3, .35, 0); sac.visible = false; be.some(); let naMao = false; const segura = async (rapido) => { sac.visible = true; naMao = true; if (rapido) return be.por(MAO, RM); audio.sfx('pano'); be.por([-.4, -.75, -.4], RM); await be.ir(d, .6, MAO, RM); }; w.up.push(() => { if (!naMao || be.solta) return; const f = jogador.passo * 4.25; be.position.set(MAO[0], MAO[1] + Math.sin(f * 2) * jogador.bob * .014 + Math.sin(engine.t * 1.4) * .002, MAO[2]); sac.rotation.z = Math.sin(f) * jogador.bob * .13; });
  if (tem()) sac.cheia(tem() / total); if (tem() && !M.feito('mesa')) segura(true);
  const naMesa = () => { w.scene.attach(sac); sac.position.set(w.mesaPos[0] - .1, w.mesaPos[1], w.mesaPos[2] - .05); sac.rotation.set(0, .35, 0); sac.visible = true; sac.cheia(1); naMao = false; be.some(); }; if (M.feito('mesa')) naMesa();
  if (tem() === total && !M.feito('juntar')) M.concluir('juntar'); // saiu do jogo logo depois de pegar o último item
  for (const i of itens) w.interagir({ id: 'i-' + i.id, pos: [i.p[0], i.p[1] + .1, i.p[2]], tam: .34, raio: 1.95, rotulo: i.rotulo, obj: true, ativo: () => i.g.visible && !M.feito('juntar'), acao: async () => {
    d.controle(false); if (!naMao) await segura(); const baixo = i.p[1] < Q + .3; await d.olharPara([i.p[0], i.p[1] + .06, i.p[2]], .35); const a0 = jogador.alt; if (baixo) await d.anima(.35, (k) => { jogador.alt = mix(a0, 1.12, k); }); bm.por([.32, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .3, [.05, -.2, -.5], [-.05, .15, 0]); audio.sfx('pega', i.p);
    w.scene.updateMatrixWorld(true); bm.attach(i.g); const p0 = i.g.position.clone(); if (baixo) d.anima(.4, (k) => { jogador.alt = mix(1.12, a0, k); }).catch(() => { }); d.anima(.45, (k) => { i.g.position.set(mix(p0.x, 0, k), mix(p0.y, -.13, k), mix(p0.z, -.12, k)); }).catch(() => { }); await bm.ir(d, .5, [-.12, -.13, -.5], [-.15, .55, 0]); audio.sfx('pano', null, { v: .08 }); await bm.ir(d, .25, [-.17, -.3, -.46], [-.6, .6, 0]); i.g.visible = false; bm.remove(i.g);
    save.marcar('i-' + i.id, [jogador.p.x, jogador.p.y, jogador.p.z, jogador.yaw]); sac.cheia(tem() / total); conta(); await bm.ir(d, .3, [.34, -.55, -.25], [.2, .1, 0]); bm.some(); if (tem() === total) M.concluir('juntar'); d.controle(true);
  } });
  w.up.push(() => { const p = jogador.p; if (d.livre && !tem() && !save.tem('entrouPais') && p.y > 2.5 && p.x > 6.95 && p.z > 2.7) { save.marcar('entrouPais'); d.comentar(T.entrou, true).catch(() => { }); } });
  w.interagir({ id: 'mesaSacola', pos: [w.mesaPos[0], w.mesaPos[1] + .05, w.mesaPos[2]], tam: .6, raio: 2.1, rotulo: 'Deixar a sacola', obj: true, ativo: () => M.pode('mesa'), acao: async () => { d.controle(false); await d.olharPara([w.mesaPos[0] - .1, w.mesaPos[1] + .1, w.mesaPos[2] - .05], .5); be.solta = true; await be.ir(d, .55, [-.08, -.12, -.62], [.5, 0, 0]); audio.sfx('pano'); audio.sfx('prato', w.mesaPos, { v: .03 }); naMesa(); be.por([-.08, -.12, -.62], [.5, 0, 0]); await be.ir(d, .4, [-.4, -.55, -.3], [.3, 0, 0]); be.some(); M.concluir('mesa'); await d.espera(.7); await avisa(); } });
  const avisa = async () => { d.controle(false); await enviarMensagem(d, cel, 'Mãe', T.mensagem, '08:21', [{ txt: TARDE1.mensagem, hora: 'Ontem, 15:20' }]); await d.espera(3.4); ui.semMensagens(); await cel.guarda(); await d.narrarSobre(T.semResposta, { meio: .5, volta: true }); M.concluir('avisar'); d.controle(true); };
  let viu = false; w.interagir({ id: 'ligarTv', pos: [2.3, .95, 3.3], tam: .7, raio: 2.4, rotulo: 'Ligar a TV', obj: true, ativo: () => M.pode('tv'), acao: async () => { d.controle(false); await d.olharPara([2.3, .95, 3.3], .4); bm.por([.32, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .4, [.06, -.14, -.5], [.2, .15, 0]); audio.sfx('clicaTv', [2.3, .9, 3.3]); tv.liga(true); audio.laco('tv', { pos: [2.3, .9, 3.3], v: .32, lp: 3200, ref: 2, entra: 1.5 }); await bm.ir(d, .4, [.34, -.55, -.25], [.2, .1, 0]); bm.some(); M.concluir('tv'); viu = true; } });
  if (M.pode('avisar')) avisa().catch(() => { }); else d.controle(true); await d.ate(() => viu);
  // senta no sofá e o dia vai passando
  await d.espera(.5); await d.escurecer(.7); audio.sfx('lencol', null, { v: .06 }); jogador.fixar(2.2, 1.13, 7.25, 0, -.06, 1.1, .5); ui.tarefas('', null); await d.clarear(1); jogador.modo = 'olhar'; await d.espera(8.5); await d.escurecer(3.2); await d.espera(1.2);
}

async function rua(d, w, bm, be, cel) {
  const cam = engine.cam, cm = criarCaminhao(w); w.caminhao = cm; cm.rotation.y = Math.PI / 2; cm.position.set(-70, -.05, 23.95); w.clarear(cm, 0, 1.5, 23, .05); cm.visible = false; audio.ambiente({ vento: .5, folhas: .45, passaros: .7, rua: .3 }); w.portas.entrada.ja(false); w.limite = [-13, 25.75, 8.5, 27.1];
  jogador.colocar(-8.5, -.05, 26.5, -Math.PI / 2, 0); d.clarear(1.8).catch(() => { }); const M = new Missoes(TAREFAS2.volta.titulo, TAREFAS2.volta.itens); w.interagir({ id: 'casa', pos: [PX, 1.2, 24.2], tam: .1, raio: 0, rotulo: '', obj: true, acao: async () => { } }); d.controle(true);
  await d.ate(() => jogador.p.x > 3.9); d.controle(false); w.limite = null; percurso(d, [[PX, 26.1]], 1.3, { vira: false }).catch(() => { }); await d.olharPara([PX, 1.3, 9], 1); await atender(d, bm, cel, 'Mãe'); await d.falar(T.antes); M.concluir('atravessar');
  // atravessa distraído, olhando para casa
  percurso(d, [[PX, 23.95]], .62, { vira: false }).catch(() => { }); d.olharPara([PX, 1.0, 12], .8).catch(() => { }); await d.falar([T.corte], { fecha: false }); await susto(d, w, bm, be, cm); ui.semFala();
  // corre para dentro
  ui.celular('Mãe', 'Em ligação'); const porta = w.portas.entrada, fo = audio.laco('folego', { v: .5, lp: 3200, entra: .3 }); percurso(d, [[PX, 21.5], [PX, 17], [PX, 8.0], [4.85, 6.7]], 4.7, { corre: true, pitch: -.05, aoAndar: (p) => { if (p.z < 11.5 && !porta.aberta) { porta.vel = 3.4; porta.abrir(); } } }).then(() => { dentro = true; }, () => { }); let dentro = false; d.depois(1.5, () => { arranca(d, w, cm); }); await d.ate(() => dentro);
  await d.olharPara([5.15, 1.2, 8.5], .45); porta.abrir(false); audio.ambiente({ sala: .6, vento: .15, passaros: .3, relogio: .4 }); await d.espera(.9); porta.vel = 1.7; d.olharPara([4.0, 1.25, 4.4], 1.6).catch(() => { }); bm.por([.34, -.55, -.25], [.4, .1, 0]); await cel.pega(); await ouvido(d, bm); fo.vol(.2, 5);
  await d.falar(T.depois); fo.parar(2); audio.sfx('desliga'); ui.semCelular(); await cel.guarda(); await d.espera(.5); await d.pensar(T.desligou); cm.visible = false; save.marcar('ligou', [jogador.p.x, 0, jogador.p.z, jogador.yaw]);
}

// buzina, olha para a esquerda, mãos na frente do rosto, olhos fechados — e o caminhão para a um passo dele
async function susto(d, w, bm, be, cm) {
  const cam = engine.cam, x1 = PX - 1.2 - 3.64, x0 = x1 - 25, v0 = 15.5; cm.visible = true; cm.position.x = x0; audio.sfx('buzinao'); d.depois(.12, () => audio.sfx('freada', [x1, 1, 24])); const a = v0 * v0 / (2 * 25), T1 = v0 / a; let t = 0; d.processo((dt) => { t += dt; const u = Math.min(t, T1); cm.position.x = x0 + v0 * u - a * u * u / 2; cm.rotation.z = u < T1 ? -.014 : -.014 * Math.exp(-(t - T1) * 3) * Math.cos((t - T1) * 9); return t > T1 + 2.5; }).catch(() => { });
  jogador.modo = 'parado'; await d.espera(.1); const p0 = jogador.p.clone(); bm.ir(d, .3, [.4, -.6, -.2], [.6, .4, 0]).catch(() => { }); await d.olharPara([x1 - 4, 1.75, 23.95], .3); d.anima(.18, (k) => engine.ajustaFov(mix(68, 60, k))).catch(() => { }); jogador.tremor = .012; await d.espera(.22);
  // as mãos sobem abertas, com as palmas para fora
  audio.sfx('grito'); be.por([-.35, -.55, -.3], [1.1, .3, 0]); bm.por([.35, -.55, -.3], [1.1, -.3, 0]); bm.ir(d, .24, [.13, -.13, -.36], [1.35, -.25, .2]).catch(() => { }); be.ir(d, .24, [-.12, -.09, -.38], [1.35, .25, -.2]).catch(() => { }); d.anima(.5, (k) => { jogador.p.z = p0.z + k * .3; jogador.p.x = p0.x + k * .12; jogador.alt = mix(1.52, 1.4, k); jogador.pitch = mix(jogador.pitch, -.1, .1); }).catch(() => { }); await d.espera(.28); await olhos(d, 0, 1, .22); ui.semFala(); jogador.tremor = .004;
  await d.ate(() => t > T1 + .35); for (let i = 0; i < 2; i++) { audio.sfx('coracao', null, { v: .4 }); await d.espera(.68); }
  // abre os olhos aos poucos: o farol está na altura do peito
  engine.blur = 1.6; d.anima(1.6, (k) => { engine.blur = mix(1.6, 0, k); }).catch(() => { }); await olhos(d, 1, .72, .5); await olhos(d, .72, .86, .2); await olhos(d, .86, 0, .7); d.anima(.9, (k) => { bm.position.y = mix(-.13, -.5, k); be.position.y = mix(-.09, -.5, k); bm.position.x = mix(.13, .3, k); be.position.x = mix(-.12, -.3, k); }).catch(() => { }); await d.olharPara([x1 + 3.0, 1.95, 23.9], .9); await d.espera(1.2); jogador.tremor = .0025; await d.falar([T.parou], { auto: true }); jogador.tremor = 0; await d.espera(.2); audio.sfx('buzinao', null, { curta: true, v: .16 }); jogador.tremor = .02; await d.espera(.3); jogador.tremor = 0; bm.some(); be.some(); d.anima(.4, (k) => { jogador.alt = mix(1.4, 1.52, k); engine.ajustaFov(mix(60, 68, k)); }).catch(() => { }); void cam;
}
function arranca(d, w, cm) { const m = audio.motor([cm.position.x, 1, 24]); m.giro(.12); let v = 0; d.processo((dt) => { v = Math.min(9, v + dt * 2); cm.position.x += v * dt; m.giro(.1 + v * .025); m.pos(cm.position.x, 1, 24); if (cm.position.x > 90) { m.parar(1); cm.visible = false; return true; } }).catch(() => { }); }
