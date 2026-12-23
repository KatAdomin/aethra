// SEGUNDO DIA, CENA 4 — os três amigos na frente da escola. CENA 5 — Educação Física, 5 contra 5, um minuto.
import { criarCampus, criarQuadra, QUADRA } from '../world/escola.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { ui } from '../core/ui.js';
import { partida } from '../core/futebol.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS1, ESCOLA1 } from '../content/capitulo1.js';
import { conversa, caminhar, risada } from './comum.js';

export async function chegada(d) {
  const w = d.mundo(criarCampus({ amigos: true })), [mike, paul, caio] = w.amigos; Object.assign(d.quem, { mike, paul, caio }); audio.ambiente({ vento: .45, folhas: .5, passaros: .9, jovens: .9, rua: .25 }); d.depois(2.5, () => audio.musica(null, 5));
  jogador.colocar(0, 0, 32, 0, .03); jogador.parar(); d.clarear(1.6); await d.plano([[5.4, 2.3, 27], [0, 1.6, 8]], [[2.6, 1.9, 30.4], [0, 1.6, 10]], 4.2, { fov: [48, 58] }); await d.plano([[2.6, 1.9, 30.4], [0, 1.6, 10]], [[0, 1.52, 32], [0, 1.9, 21]], 1.8, { fov: [58, 68], ease: (t) => t * t * (3 - 2 * t) });
  jogador.colocar(0, 0, 32, 0, .03); const M = new Missoes(TAREFAS1.escola.titulo, TAREFAS1.escola.itens), roda = [mike, paul, caio]; d.controle(true);
  // enquanto Kim não chega, eles conversam em volta uns dos outros
  let papo = true; w.up.push(() => { if (!papo) return; const t = Math.floor(engine.t / 2.6) % 3; roda.forEach((p, i) => { p.falando = i === t; p.olhar(() => roda[i === t ? (i + 1) % 3 : t].posCabeca()); }); }); w.interagir({ id: 'turma', pos: [0, 1.9, 8], tam: .1, raio: 0, rotulo: '', obj: true, ativo: () => !M.feito('turma'), acao: async () => { } });
  await d.ate(() => Math.hypot(jogador.p.x, jogador.p.z - 8) < 6.2); d.controle(false); papo = false; roda.forEach((p) => { p.falando = false; }); await d.olharPara(mike.posCabeca(), .7);
  await conversa(d, ESCOLA1.roda, { entre: roda }); await caminhar(d, 0, 10.05, 1.75, [0, 1.45, 7.6]); roda.forEach((p) => { p.olhar(() => engine.cam.position); }); d.anima(1.1, () => roda.forEach((p) => p.vira(Math.atan2(jogador.p.x - p.root.position.x, jogador.p.z - p.root.position.z), .09))).catch(() => { });
  await conversa(d, ESCOLA1.conversa, { entre: roda, comKim: true }); risada(d, roda); await d.espera(1.5); M.concluir('turma');
  // vão juntos para a entrada; quem chega primeiro espera o Kim na porta
  const alt = (x, z) => z > 5.6 ? 0 : z < 3.75 ? .97 : .16 * (Math.floor((5.6 - z) / .36) + 1), X = [-.55, .1, .75]; roda.forEach((p, i) => { p.olhar(null); p.piso = alt; p.fantasma = true; d.depois([.0, .35, .15][i], () => p.seguir([[X[i], 6], [X[i], 3], [X[i], 1.9 + (i % 2) * .4]], 1.75 + i * .06, { fim: () => { p.chegou = true; } })); });
  let entrou = false; w.interagir({ id: 'entrada', pos: [0, 2.2, .3], tam: .9, raio: 3.2, rotulo: 'Entrar', obj: true, acao: async () => { audio.sfx('porta'); entrou = true; } }); d.controle(true); w.up.push(() => roda.forEach((p, i) => { if (p.chegou && !p.foi) { p.olhar(() => engine.cam.position); if (jogador.p.z < 5.2) { p.foi = true; p.olhar(null); d.depois(i * .3, () => p.seguir([[X[i] * .6, .55]], 1.5, { fim: () => { p.root.visible = false; } })); } } }));
  await d.ate(() => entrou || (jogador.p.y > .8 && Math.abs(jogador.p.x) < 4.4 && jogador.p.z < 1.9)); M.concluir('entrar1'); d.controle(false); audio.sfx('sino', [0, 5, -2], { v: .012 }); await d.escurecer(1.4); ui.tarefas('', null); await d.espera(.9);
}

export async function edfisica(d) {
  const w = d.mundo(criarQuadra()), [mike, paul, caio] = w.amigos, pf = w.professorEF; Object.assign(d.quem, { mike, paul, caio }); audio.ambiente({ vento: .4, folhas: .45, passaros: .6, jovens: .75 }); audio.musica(null, 2);
  const J = partida(d, w, { C: QUADRA, bola: w.bola, times: w.times, bases: w.bases, goleiros: [0, 0], tempo: 60 }); J.arruma(); const M = new Missoes(TAREFAS1.edfisica.titulo, TAREFAS1.edfisica.itens);
  w.up.push(() => { if (J.on) pf.olhar(() => w.bola.position); }); w.pers.forEach((p) => { if (p.fantasma) p.olhar(() => w.bola.position); });
  ui.preto(d.pretoV = 1); d.clarear(1.6); await d.plano([[-13, 5.2, 14.5], [0, .8, 0]], [[-9, 3.4, 11], [1, .9, -1]], 4.4, { fov: [52, 54], ease: (t) => t * t * (3 - 2 * t) }); await d.plano([[-3.4, 1.75, 2.6], [mike.root.position.x, 1.4, mike.root.position.z]], [[-3.1, 1.7, 2.1], [mike.root.position.x, 1.4, mike.root.position.z]], 1.9, { fov: [50, 48] });
  jogador.colocar(-1.3, 0, .1, -Math.PI / 2, -.12); d.controle(true); jogador.freio = 1.12; await J.vai(); M.concluir('jogar1');
  // apito final: todo mundo para, os amigos riem e a turma se junta
  J.parar(); ui.crono(0); const g = [mike, paul, caio]; g.forEach((p, i) => { const a = [-.6, 0, .6][i], y = Math.atan2(-Math.sin(jogador.yaw), -Math.cos(jogador.yaw)) + a; p.fantasma = true; p.olhar(() => engine.cam.position); p.seguir([[jogador.p.x + Math.sin(y) * 2.2, jogador.p.z + Math.cos(y) * 2.2]], 3); }); d.anima(1.4, (k) => { jogador.pitch += (-.02 - jogador.pitch) * .08; }).catch(() => { });
  await d.espera(2.6); ui.crono(null); risada(d, g); await d.espera(1.2); await conversa(d, ESCOLA1.fimJogo, { entre: g, comKim: true }); await d.espera(.4); audio.musica('narracao'); ui.tarefas('', null); await d.narrar(...ESCOLA1.fimAula);
}
