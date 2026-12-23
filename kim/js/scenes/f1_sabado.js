// SÁBADO, CENAS 1 a 3 — Kim acorda sozinho na casa do Caio, guarda a faca na cintura, olha a casa e sai para ver a mãe.
import { criarCasaCaio } from '../world/caio.js';
import { THREE, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { ganhar, garantir } from '../core/inventario.js';
import { TAREFASF, SABADO as T, CASA_CAIO } from '../content/final.js';
import { braco, comentarios, olhos, outroDia, pegaItem, percurso, portaLivre } from './comum.js';

export async function sabado(d) {
  const w = d.mundo(criarCasaCaio({ manha: true })), bm = braco(w, {}), be = braco(w, { lado: -1 }); w.portas.quarto.ja(false); w.portas.rua.ja(false); ui.preto(d.pretoV = 1); ui.tarefas('', null);
  if (!save.tem('acordou')) await acorda(d, w, bm, be);
  else { garantir('faca'); w.faca.visible = false; const p = save.dados.pos; jogador.colocar(p[0], p[1] + .02, p[2], p[3]); audio.musica(null, 3); audio.ambiente({ sala: .4, passaros: .6, vento: .2 }); d.clarear(1.4).catch(() => { }); }

  // ---------- a casa, sem ninguém ----------
  const M = new Missoes(TAREFASF.sabado.titulo, TAREFASF.sabado.itens); portaLivre(d, w, 'quarto'); comentarios(d, w, CASA_CAIO); w.up.push(() => { const p = jogador.p; audio.nivel('geladeira', p.x > 6.4 ? .8 : .1); });
  const marca = (m) => save.marcar(m, [jogador.p.x, 0, jogador.p.z, jogador.yaw]);
  // fruta da mesa: uma só
  w.fruta.visible = !save.tem('g-fruta'); let disse = false; w.interagir({ id: 'frutasCaio', pos: [8.1, .88, 3.4], tam: .3, raio: 2.1, rotulo: () => save.tem('g-fruta') ? 'Olhar' : 'Pegar uma fruta', ativo: () => !disse, acao: async () => { if (save.tem('g-fruta')) { disse = true; return d.comentar(T.frutasDepois); } await d.olharPara([8.1, .85, 3.4], .5); await d.comentar(T.frutas); d.controle(false); await pegaItem(d, w, bm, w.fruta, [8.0, .85, 3.46]); marca('g-fruta'); ganhar(d, 'maca'); d.controle(true); } });
  // o que abre: a gaveta da escrivaninha, o armarinho do corredor e a segunda gaveta da cozinha
  const abre = { 'g-esc': (k) => { w.gavEsc.position.z = w.escPos[2] + .26 * k; }, 'g-arm': (k) => { w.portaArm.rotation.y = -Math.PI / 2 - 1.75 * k; }, 'g-coz': (k) => { w.gavCoz.position.x = 9.47 - .3 * k; } }, som = { 'g-esc': 'gaveta', 'g-arm': 'porta', 'g-coz': 'gaveta' };
  const guarda = (id, rotulo, pos, dentro, g, txt, item, n) => { if (save.tem(id)) { abre[id](1); g.visible = false; } w.interagir({ id, pos, tam: .34, raio: 2, rotulo, ativo: () => !save.tem(id), acao: async () => {
    d.controle(false); await d.olharPara(pos, .5); be.por([-.32, -.5, -.25], [.2, -.1, 0]); await be.ir(d, .4, [-.04, -.18, -.5], [-.05, -.1, 0]); audio.sfx(som[id], pos, { v: .09 }); be.ir(d, .6, [-.2, -.4, -.35], [.1, -.1, 0]).then(() => be.some(), () => { }); await d.anima(.75, abre[id]); await d.olharPara(dentro, .5); await d.falar([['kim', txt, { pensa: true }]]); await pegaItem(d, w, bm, g, dentro); marca(id); ganhar(d, item, n); d.controle(true);
  } }); };
  guarda('g-esc', 'Abrir a gaveta', w.escPos, [1.49, .6, .78], w.figurinha, T.escrivaninha, 'figurinha', 1); guarda('g-arm', 'Abrir o armarinho', w.armPos, [6.2, .52, 3.1], w.nota, T.armario, 'dinheiro', 5); guarda('g-coz', 'Abrir a gaveta', [9.47, .72, 2.35], [9.3, .74, 2.4], w.moedas, T.gaveta, 'dinheiro', 2.5);
  // ---------- sair ----------
  let foi = false; const rua = w.portas.rua; w.interagir({ id: 'porta-rua', pos: rua.meio, tam: .45, raio: 1.9, rotulo: 'Sair', obj: true, ativo: () => !foi, acao: async () => { foi = true; M.concluir('sairCaio'); } }); d.controle(true); await d.ate(() => foi); d.controle(false);
  await percurso(d, [[5.86, .8]], 1.2, { vira: false }); await d.olharPara([5.86, 1.35, -3], .6); bm.por([.32, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .45, [.1, -.17, -.5], [-.05, .15, 0]); rua.vel = .9; rua.abrir(); audio.ambiente({ passaros: 1, vento: .4, folhas: .35 }); await bm.ir(d, .6, [.34, -.55, -.25], [.2, .1, 0]); bm.some(); await d.espera(.5);
  // lá fora não tem ninguém: a rua que ontem dava medo está só quieta
  await percurso(d, [[5.86, -.5], [5.86, -2.2]], 1.15, { pitch: 0 }); ui.tarefas('', null); await d.olharPara([-6, .8, -14], 1.8); await d.espera(1); await d.olharPara([18, .8, -14], 2.3); await d.espera(.9); d.depois(1, () => d.escurecer(2.2).catch(() => { })); await percurso(d, [[5.86, -7.4]], 1.15, { pitch: -.03 }); if (d.pretoV < 1) await d.escurecer(.4); await d.espera(.4);
}

// olhos abrindo devagar, o quarto vazio, o pescoço doendo e a faca que ficou para fora do travesseiro
async function acorda(d, w, bm, be) {
  const cam = engine.cam, px = .6, py = .78, pz = 4.36, gira = (a, b, s) => d.anima(s, (k) => cam.rotation.set(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k))); await outroDia(d, 3.4);
  w.faca.position.set(.94, .474, 4.4); w.faca.rotation.set(0, Math.PI / 2 + .2, 0); w.clarear(w.faca, .9, .9, 4.2, .2); w.travesseiro.position.x = .58;
  engine.lid = 1; engine.blur = 2.4; jogador.fixar(px, py, pz, 0, 0, .01, .01); jogador.cutscene(); cam.position.set(px, py, pz); const teto = [.72, -.55, .1], lado = [.02, -1.3, -.24]; cam.rotation.set(...teto); engine.ajustaFov(64); ui.preto(d.pretoV = 0);
  await d.espera(1.2); await olhos(d, 1, .7, 1.8); await olhos(d, .7, .95, .9); await d.espera(.7); d.anima(4, (k) => { engine.blur = 2.4 * (1 - k); }).catch(() => { }); await olhos(d, .95, .4, 2); await d.espera(.6); await olhos(d, .4, .8, .3); await olhos(d, .8, 0, 1.1); await d.espera(.8); await d.falar([['kim', T.sabado]]);
  // olha em volta: ninguém nos colchões
  audio.sfx('lencol', null, { v: .05 }); await gira(teto, lado, 2.2); await d.espera(1.3); await d.falar([['kim', T.sozinho[0]]]); const porta = [.1, -1.02, -.12]; await gira(lado, porta, 1.6); await d.falar([['kim', T.sozinho[1]]]); await d.espera(.5);
  // tenta levantar e o pescoço reclama
  audio.sfx('lencol'); const sobe = [.2, -.85, .12]; await d.anima(1, (k) => { cam.position.set(px + .1 * k, py + .17 * k, pz - .16 * k); cam.rotation.set(mix(porta[0], sobe[0], k), mix(porta[1], sobe[1], k), mix(porta[2], sobe[2], k)); }); be.por([-.4, -.35, -.2], [1.2, -.4, 0]); be.ir(d, .5, [-.26, .02, -.16], [1.9, -.5, .5]).catch(() => { }); await d.anima(.55, (k, t) => { const s = Math.sin(t * 3.14); cam.position.y = py + .17 - .05 * s; cam.rotation.z = .12 + .16 * k; cam.rotation.x = .2 - .1 * k; }); await d.falar([['kim', T.pescoco[0]]]); await d.anima(1.7, (k, t) => { cam.rotation.z = mix(.28, -.04, k) + Math.sin(t * 6.28) * .06; cam.rotation.y = -.85 - Math.sin(t * 6.28) * .1; }); await d.falar([['kim', T.pescoco[1]]]); await be.ir(d, .5, [-.4, -.5, -.2], [1, -.3, 0]); be.some();
  // senta na beira da cama
  const a = cam.position.clone(), r = cam.rotation.clone(), S = [1.06, 1.13, 3.84]; audio.sfx('lencol', null, { v: .08 }); await d.anima(1.7, (k) => { cam.position.set(mix(a.x, S[0], k), mix(a.y, S[1], k), mix(a.z, S[2], k)); cam.rotation.set(mix(r.x, -.3, k), mix(r.y, -1.5, k), mix(r.z, 0, k)); }); jogador.fixar(...S, -1.5, -.3, 9, 1.4); jogador.modo = 'parado'; jogador.modo = 'olhar'; jogador.lim = { y: 0, p: 0, dy: 9, dp: 1.5 }; const trava = () => { jogador.modo = 'parado'; }; await d.espera(1); await d.olharPara([.9, .55, 4.4], 1.3); audio.sfx('coracao', null, { v: .14 }); await d.espera(1.2); void trava;
  // o cabo aparece na beirada: ergue o travesseiro e pega
  const bf = braco(w, { punho: true }), PEGA = new THREE.Vector3(0, -.026, -.08), GIRO = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), L = (x, y, z) => { cam.updateMatrixWorld(true); return cam.worldToLocal(new THREE.Vector3(x, y, z)).toArray(); }, alto = L(.8, .7, 4.3), cabo = L(.95, .53, 4.36);
  be.por([-.34, -.5, -.25], [.2, -.1, 0]); await be.ir(d, .6, [alto[0] - .02, alto[1] - .06, alto[2] + .08], [.35, -.25, 0]); audio.sfx('pano', null, { v: .07 }); be.ir(d, .7, [alto[0] - .02, alto[1] + .03, alto[2] + .08], [.4, -.25, 0]).catch(() => { }); await d.anima(.7, (k) => { w.travesseiro.rotation.x = .6 * k; }); await d.espera(.9);
  bf.por([.3, -.5, -.25], [.2, .3, 0]); await bf.ir(d, .7, [cabo[0] + .02, cabo[1] + .02, cabo[2] + .06], [.3, .25, 0]); w.scene.updateMatrixWorld(true); bf.attach(w.faca); const p0 = w.faca.position.clone(), q0 = w.faca.quaternion.clone(); audio.sfx('prato', null, { v: .01 }); d.anima(.35, (k) => { w.faca.position.lerpVectors(p0, PEGA, k); w.faca.quaternion.slerpQuaternions(q0, GIRO, k); }).catch(() => { }); await bf.ir(d, 1, [.11, -.13, -.44], [.2, .28, .1]);
  d.anima(.7, (k) => { w.travesseiro.rotation.x = .6 * (1 - k); }).catch(() => { }); be.ir(d, .7, [-.34, -.5, -.25], [.2, -.1, 0]).then(() => be.some(), () => { }); audio.sfx('coracao', null, { v: .18 }); await d.espera(1.8);
  // guarda na cintura
  await bf.ir(d, .8, [.2, -.5, -.18], [.1, .5, 0]); audio.sfx('pano', null, { v: .09 }); bf.some(); w.faca.visible = false; bf.remove(w.faca); await d.espera(.4); ganhar(d, 'faca'); await d.espera(1.4);
  // levanta
  audio.sfx('lencol', null, { v: .06 }); await d.olharPara([4.4, 1.0, 1.4], 1.1); const y = jogador.yaw; await d.anima(1.3, (k) => { jogador.fx = [mix(S[0], 1.55, k), mix(S[1], 1.52, k) - Math.sin(k * 3.14) * .05, mix(S[2], 2.5, k)]; }); audio.passo('madeira', .5); jogador.colocar(1.55, 0, 2.5, y, jogador.pitch); jogador.parar(); save.marcar('acordou', [1.55, 0, 2.5, y]);
}
