// SEGUNDO DIA, CENAS 8 e 9 — de novo no parque: Kim e Caio contra Mike e Paul.
import { criarParque, CAMPO } from '../world/parque.js';
import { criarKim } from '../world/pessoas.js';
import { THREE, clamp } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { ui } from '../core/ui.js';
import { partida } from '../core/futebol.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS1, PARQUE1 } from '../content/capitulo1.js';
import { braco, conversa, risada, caminhar } from './comum.js';

export async function rodar(d) {
  const w = d.mundo(criarParque()), [mike, paul, caio] = w.amigos, roda = [mike, paul, caio], cam = engine.cam, bola = w.bola, lz = (CAMPO.z0 + CAMPO.z1) / 2; Object.assign(d.quem, { mike, paul, caio }); const br = braco(w, { punho: true }); w.guardaSkate?.();
  audio.ambiente({ vento: .55, folhas: .7, passaros: .8, jovens: .28, rua: .35 }); audio.musica(null, 4); w.up.push(() => { const p = cam.position; audio.nivel('rua', Math.round(clamp(.15 + (p.z + 12) / 70) * 8) / 8); });
  let papo = true; w.up.push(() => { if (!papo) return; const t = Math.floor(engine.t / 2.7) % 3; roda.forEach((p, i) => { p.falando = i === t; p.olhar(() => roda[i === t ? (i + 1) % 3 : t].posCabeca()); }); }); paul.po = { bolso: true };
  let M = new Missoes(TAREFAS1.parque.titulo, TAREFAS1.parque.itens); jogador.colocar(1.2, 0, 14.6, 0, 0); ui.preto(d.pretoV = 1); d.controle(true); d.clarear(1.8); const [cx, cz] = w.roda; w.interagir({ id: 'amigos1', pos: [cx, 1.9, cz], tam: .1, raio: 0, rotulo: '', obj: true, ativo: () => !M.feito('amigos1'), acao: async () => { } });
  await d.ate(() => Math.hypot(jogador.p.x - cx, jogador.p.z - cz) < 4.4); M.concluir('amigos1'); d.controle(false); papo = false; roda.forEach((p) => { p.falando = false; p.po = {}; p.olhar(() => cam.position); }); d.anima(1.2, () => roda.forEach((p) => p.vira(Math.atan2(cam.position.x - p.root.position.x, cam.position.z - p.root.position.z), .09))).catch(() => { });
  await conversa(d, PARQUE1.chegou, { entre: roda, comKim: true });
  // soquinho com o Caio
  const y = Math.atan2(jogador.p.x - cx, jogador.p.z - cz), ax = jogador.p.x - Math.sin(y) * 1.14, az = jogador.p.z - Math.cos(y) * 1.14; caio.fantasma = true; mike.olhar(() => caio.posCabeca()); paul.olhar(() => caio.posCabeca()); await caio.andarPara(ax, az, 1.7); await d.anima(.45, () => caio.vira(Math.atan2(jogador.p.x - caio.root.position.x, jogador.p.z - caio.root.position.z), .2)); await d.olharPara(caio.posCabeca().add(new THREE.Vector3(0, -.17, 0)), .5);
  br.por([.34, -.5, -.2], [.2, 0, 0]); cam.updateMatrixWorld(); const frente = new THREE.Vector3(.07, -.17, -.62).applyMatrix4(cam.matrixWorld); caio.alvoMao = frente.toArray(); caio.gesto('soco'); await d.espera(.12); await br.ir(d, .42, [.07, -.17, -.5], [.04, .06, 0]); audio.sfx('soquinho', caio.alvoMao); await d.espera(.28); await br.ir(d, .45, [.36, -.55, -.2], [.2, 0, 0]); br.some(); caio.riso = 1; await d.espera(.3); await d.falar(PARQUE1.soquinho); await d.espera(.2);
  // ---- entram no campo ----
  const bases = [[[-4.5, lz - 3.2]], [[4.6, lz + 1.6], [9.6, lz - 1.4]]]; roda.forEach((p) => p.olhar(null)); risada(d, [mike, paul]); mike.andarPara(...bases[1][0], 3.1).catch(() => { }); paul.andarPara(...bases[1][1], 3.3).catch(() => { }); caio.andarPara(...bases[0][0], 2.9).catch(() => { });
  bola.position.set(0, .115, lz); await d.espera(.8); await caminhar(d, -1.2, lz + .1, 3.4, [6, 1.2, lz]); await d.espera(.6);
  w.limite = [CAMPO.x0 - 3, CAMPO.z0 - 1, CAMPO.x1 + 3, -9.8]; jogador.colocar(-1.2, 0, lz + .1, jogador.yaw, -.08); M = new Missoes(TAREFAS1.jogo.titulo, TAREFAS1.jogo.itens);
  const J = partida(d, w, { C: CAMPO, bola, times: [[caio], [mike, paul]], bases, tempo: 60, seguidos: 2, colega: { p: caio, nome: 'Caio' }, apito: false }); d.controle(true); jogador.freio = 1.12; await J.vai(); w.partida = J; M.concluir('jogar2');
  await d.espera(1.5); J.parar(); ui.crono(null); risada(d, roda); await d.espera(1.5); await d.escurecer(1.1); ui.tarefas('', null);
  // ---- horas depois, os quatro sentados na grama ----
  const kim = criarKim(); w.personagem(kim, 0, 0, 0, 0); const C = [-2, -16.2]; [kim, caio, mike, paul].forEach((p, i) => { const a = [.75, -.15, -1.15, -2.0][i], x = C[0] + Math.sin(a + 1.4) * 1.25, z = C[1] + Math.cos(a + 1.4) * 1.25; p.cam = null; p.jv = 0; p.fantasma = true; p.root.position.set(x, 0, z); p.root.rotation.y = Math.atan2(C[0] - x, C[1] - z); p.por('sentadoChao', { maos: i % 2 ? 'atras' : 'joelhos' }); p.primeira = true; }); bola.position.set(C[0] + .1, .115, C[1] + .15); const G = [kim, caio, mike, paul]; let cv = true; w.up.push(() => { if (!cv) return; const t = Math.floor(engine.t / 2.2) % 4; G.forEach((p, i) => { p.falando = i === t; p.olhar(() => G[i === t ? (i + 1) % 4 : t].posCabeca()); }); });
  w.dl.color.setHex(0xffb070); w.dl.intensity = 3; w.grade = { ...w.grade, expo: .92, tinta: [1.06, .97, .88] }; d.depois(1.2, () => risada(d, G)); d.depois(4.4, () => risada(d, [caio, kim])); d.clarear(1.6).catch(() => { }); await d.plano([[C[0] + 1.6, 1.5, C[1] + 5.4], [C[0], .65, C[1]]], [[C[0] + .5, 1.75, C[1] + 6.4], [C[0], .8, C[1]]], 7.4, { fov: [44, 46] }); cv = false; audio.musica('narracao'); await d.narrar(...PARQUE1.fim);
}
