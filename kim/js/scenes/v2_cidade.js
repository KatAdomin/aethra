// CAPÍTULO 1, CENAS 2 a 5 — a cidadezinha: chegada de skate, o posto 24 horas, o hospital, as casas e a saída quando a pessoa quiser.
import { CHEGADA, SAIDA, criarCidade } from '../world/cidade.js';
import { mix } from '../core/kit.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { anotar, ganhar, perder } from '../core/inventario.js';
import { ACHADOS, CIDADE as T, COISAS_CIDADE, TAREFASV } from '../content/viagem.js';
import { braco, comentarios, pegaItem, portaLivre } from './comum.js';
import { andarDeSkate, bagagem } from './v0_comum.js';

export async function cidade(d) {
  const w = d.mundo(criarCidade()), p = jogador.p, bm = braco(w, {}), be = braco(w, { lado: -1 }), M = new Missoes(TAREFASV.cidade.titulo, TAREFASV.cidade.itens), volta = save.dados.pos; ui.preto(d.pretoV = 1); bagagem(); perder('frutas'); w.M = M;
  audio.ambiente({ vento: .35, folhas: .45, passaros: .9 }); audio.musica('passeio', 3); const marca = (m) => save.marcar(m, [p.x, p.y, p.z, jogador.yaw]);

  // ---------- portas, comentários ----------
  for (const id in w.portas) portaLivre(d, w, id); { const t = {}; for (const k in COISAS_CIDADE) if (w.coisas[k]) t[k] = [...COISAS_CIDADE[k], ...w.coisas[k]]; const som = { g_piano: () => { [60, 64, 67, 72].forEach((n, i) => audio.corda(n, .3, i * .16)); }, c_radio: () => audio.sfx('varre'), balcao: () => audio.sfx('sineta'), cadeiraRodas: () => audio.sfx('rangido', null, { v: .03 }), d_brinquedo: () => audio.sfx('pega') }; comentarios(d, w, t); for (const i of w.inter) if (i.id === 'fonte') i.raio = 3.4; else if (som[i.id]) { const f = i.acao; i.acao = async (q) => { som[i.id](); await d.espera(.5); await f(q); }; } }
  w.fechadas.forEach((pos, i) => { let foi = false; w.interagir({ id: 'fechada-' + i, pos, tam: .5, raio: 2.3, rotulo: T.fechada[0], ativo: () => !foi, acao: async () => { foi = true; audio.sfx('trancada', pos); await d.espera(.8); await d.comentar(T.fechada[1]); } }); });

  // ---------- gavetas com dinheiro ----------
  for (const g of w.gavetas) {
    const abre = (k) => { g.g.position.x = g.pos[0] + g.fora[0] * .24 * k; g.g.position.z = g.pos[2] + g.fora[1] * .24 * k; }, fr = [g.pos[0] + g.fora[0] * .06, g.pos[1], g.pos[2] + g.fora[1] * .06], den = [g.pos[0] + g.fora[0] * .16, g.pos[1] + .02, g.pos[2] + g.fora[1] * .16]; if (save.tem(g.id)) { abre(1); g.din.visible = false; }
    w.interagir({ id: g.id, pos: fr, tam: .36, raio: 1.9, rotulo: T.pegar.gaveta, ativo: () => !save.tem(g.id), acao: async () => {
      d.controle(false); await d.olharPara(fr, .5); await d.anima(.3, (k) => { jogador.alt = mix(1.52, 1.25, k); }); be.por([-.32, -.5, -.25], [.2, -.1, 0]); await be.ir(d, .4, [-.04, -.18, -.5], [-.05, -.1, 0]); audio.sfx('gaveta', fr, { v: .09 }); be.ir(d, .6, [-.2, -.4, -.35], [.1, -.1, 0]).then(() => be.some(), () => { }); await d.anima(.7, abre); await d.olharPara(den, .4); await d.falar([['kim', ACHADOS[w.gavetas.filter((q) => save.tem(q.id)).length % ACHADOS.length], { pensa: true }]]); await pegaItem(d, w, bm, g.din, den); d.anima(.3, (k) => { jogador.alt = mix(1.25, 1.52, k); }).catch(() => { }); marca(g.id); ganhar(d, 'dinheiro', g.valor); d.controle(true);
    } });
  }
  // ---------- coisas soltas ---------- comida do posto, trocados e as seringas do hospital
  const nota = { macas: T.macas, seringa: T.seringa }; let viuSer = w.itens.some((i) => i.tipo === 'seringa' && save.tem(i.id));
  for (const i of w.itens) {
    const n = +(i.tipo.match(/\d+/) || [1])[0], tipo = i.tipo.replace(/\d/g, ''), pos = [i.pos[0], i.pos[1] + .05, i.pos[2]]; if (save.tem(i.id)) i.g.visible = false;
    w.interagir({ id: i.id, pos, tam: .24, raio: 1.9, rotulo: T.pegar[tipo], get obj() { return tipo === 'macas'; }, ativo: () => !save.tem(i.id), acao: async () => { d.controle(false); await pegaItem(d, w, bm, i.g, pos); marca(i.id); ganhar(d, tipo, n); if (tipo === 'macas') M.concluir('posto'); d.controle(true); if (nota[tipo] && !(tipo === 'seringa' && viuSer)) { if (tipo === 'seringa') viuSer = true; await d.comentar(nota[tipo]); } } });
  }
  // ---------- a carta ----------
  if (save.tem('hospital')) w.carta.visible = false;
  w.interagir({ id: 'carta', pos: [w.cartaPos[0], w.cartaPos[1] + .03, w.cartaPos[2]], tam: .3, raio: 2, rotulo: T.pegar.carta, obj: true, ativo: () => !save.tem('hospital'), acao: async () => {
    d.controle(false); await d.olharPara(w.cartaPos, .7); await d.espera(.4); audio.sfx('papel'); bm.por([.3, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .45, [.05, -.2, -.5], [-.05, .15, 0]); w.carta.visible = false; bm.ir(d, .4, [.3, -.5, -.25], [.2, .1, 0]).then(() => bm.some(), () => { }); ui.carta(T.carta); entrada.destravar(); await leu(d); ui.semCarta(); audio.sfx('papel'); entrada.travar(); await d.espera(.7);
    await d.falar([['kim', T.leuCarta[0]]], { fecha: false }); await d.falar([['kim', T.leuCarta[1]]]); await d.espera(.4); anotar(d, 'residencia'); M.concluir('hospital'); d.controle(true);
  } });

  // ---------- chegada ----------
  const novo = !volta || !Object.keys(save.dados.marcas).length, sk = andarDeSkate(d, w, { pode: () => !w.dentro(p.x, p.z, -.7), motivo: T.skateDentro, comeca: novo }); w.sk = sk;
  if (novo) {
    ui.tarefas('', null); jogador.colocar(1.3, 0, CHEGADA + 11, 0, -.02); sk.ja(true); jogador.modo = 'parado'; jogador.vs = 5; let vai = true; d.processo((dt) => { if (!vai) return true; jogador.vs = 5; p.z -= 5 * dt; }).catch(() => { }); d.clarear(2.4).catch(() => { }); await d.espera(2.2); await d.olharPara([7, 2.6, 51], 1.5); jogador.modo = 'parado'; await d.espera(.9); await d.olharPara([1.3, 1.5, 40], .9); vai = false; d.controle(true); jogador.vs = 5; M.pinta();
  } else { jogador.colocar(volta[0], volta[1] + .02, volta[2], volta[3]); d.clarear(1.4).catch(() => { }); d.controle(true); }
  // dentro das construções o som de fora fica mais baixo
  let lugar = null; w.up.push(() => { const q = w.dentro(p.x, p.z)?.id || null; if (q === lugar) return; lugar = q; audio.nivel('vento', q ? .1 : .35); audio.nivel('folhas', q ? .08 : .45); audio.nivel('passaros', q ? .4 : .9); audio.nivel('sala', q ? .45 : 0); audio.nivel('geladeira', q === 'posto' ? .8 : 0); audio.nivel('luz', q === 'posto' ? .25 : 0); if (q === 'posto') audio.sfx('sineta', null, { v: .02 }); });

  // ---------- sair ---------- pela estrada do norte, na hora que quiser
  for (; ;) {
    await d.ate(() => d.livre && (p.z < SAIDA || p.z > CHEGADA + 9)); const norte = p.z < SAIDA; if (norte && M.pode('viajar')) break; d.controle(false);
    await d.falar([['kim', norte ? (M.feito('posto') ? T.semHospital : T.semComida) : T.volta]]); const z0 = p.z, z1 = norte ? SAIDA + 2.5 : CHEGADA + 5; d.olharPara([0, 1.4, norte ? 0 : 40], 1.1).catch(() => { }); await d.anima(1.2, (k) => { p.z = mix(z0, z1, k); }); jogador.rumo = jogador.yaw; jogador.vs = 0; d.controle(true);
  }
  M.concluir('viajar'); const v = jogador.skate ? Math.max(3, jogador.vs) : 1.8; d.controle(false); ui.skate(null); d.olharPara([0, 1.5, SAIDA - 60], 1.2).catch(() => { }); let vai = true; d.processo((dt) => { if (!vai) return true; if (jogador.skate) jogador.vs = v; p.z -= v * dt; p.x = mix(p.x, .8, dt); if (!jogador.skate) { jogador.passo += v * dt; jogador.bob = .5; } }).catch(() => { }); await d.escurecer(2.4); vai = false; ui.tarefas('', null); audio.musica(null, 3); await d.espera(.9);
}
async function leu(d) { const b = ui.$('#carta-ok'); let ok = false; const f = () => { ok = true; }; await d.espera(.5); b.addEventListener('click', f); b.focus({ preventScroll: true }); try { await d.ate(() => { if (!d._av) d._av = f; return ok; }); } finally { b.removeEventListener('click', f); d._av = null; } }
