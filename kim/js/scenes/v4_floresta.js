// CAPÍTULO 1, CENAS 7 a 12 — atrás do gato: a floresta, a escolha feita andando e os dois caminhos até o fim do capítulo.
import { THREE, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { MUSICA_GATOS, tocarMusica } from '../core/violao.js';
import { CLAREIRA, criarFloresta, NINHO } from '../world/floresta.js';
import { criarEstrada } from '../world/estrada.js';
import { criarBolsa, Gato, maca, miolo } from '../world/gatos.js';
import * as F from '../world/moveis.js';
import { FLORESTA as T, GATO, TAREFASV } from '../content/viagem.js';
import { braco, olhos, percurso } from './comum.js';
import { correESobe, depoisDaCidade, encerramento, prancha, rodando, violaoNasMaos } from './v0_comum.js';

const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z), kim = (t, ex) => [['kim', t, ex]], gatoFala = (t) => [['gato', t]];
const LUGAR = { bolsa: [3.3, 33.2], skate: [5.6, 33.0], guitarra: [2.1, 35.0], caiu: [1.2, 35.4] }, svg = (t) => `<svg viewBox="0 0 48 48" aria-hidden="true">${t}</svg>`;
const ICONE = { bolsa: svg('<path fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" d="M12 18h24l2 24H10zM17 18c0-14 14-14 14 0M12 27h24M24 26v5"/>'), gato: svg('<path fill="currentColor" d="M10 8l9 7h10l9-7 2 19-8 12H16L8 27z"/>'), volta: svg('<path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" d="M18 12L8 22l10 10M8 22h22a9 9 0 0 1 0 18h-8"/>') };

// a mesma floresta serve às três cenas seguintes; quem chega andando continua exatamente onde estava
const continua = (d) => d.antes === 'perseguicao' && d.w?.floresta && engine.mundo === d.w;
function floresta(d) {
  if (continua(d)) return d.w;
  const w = d.mundo(criarFloresta()), y = w.piso, bm = braco(w, {}), be = braco(w, { lado: -1 }); w.floresta = true; Object.assign(w, { bm, be, gato: new Gato(w), filhote: new Gato(w, { filhote: true }), bolsa: criarBolsa(w, { gatos: 2 }), sk: w.movel([0, 0, 0], F.skate), guita: w.movel([0, 0, 0], F.guitarra), P: prancha(w) }); w.P.mostra(false); w.mao = violaoNasMaos(d, w, { bm, be }); w.gato.mostra(false); w.filhote.mostra(false);
  const B = w.bolsa.g, [bx, bz] = LUGAR.bolsa, [sx, sz] = LUGAR.skate; B.position.set(bx, y(bx, bz) + .1, bz); B.rotation.set(-1.45, .5, 0, 'YXZ'); w.sk.position.set(sx, y(sx, sz) + .125, sz); w.sk.rotation.set(0, 1.1, PI); w.guita.position.set(LUGAR.guitarra[0], .14, LUGAR.guitarra[1]); w.guita.rotation.set(-1.45, 1.9, 0, 'YXZ'); w.guita.visible = false;
  audio.ambiente({ vento: .25, folhas: .5, passaros: .9 }); entrada.aoSkate = () => { if (d.livre) d.comentar(T.semSkate).catch(() => { }); }; return w;
}
const onde = () => [jogador.p.x, jogador.p.y, jogador.p.z, jogador.yaw], marca = (m) => save.marcar(m, onde());
// ponto do mundo visto da câmera, para levar a mão até lá
const naCamera = (x, y, z) => { engine.cam.updateMatrixWorld(); return engine.cam.worldToLocal(V3(x, y, z)).toArray(); };
const altura = (d, h, s) => { const a = jogador.alt; return d.anima(s, (k) => { jogador.alt = mix(a, h, k); }); };
const vaiPara = (d, x, z, s) => { const p = jogador.p, a = p.x, c = p.z; return d.anima(s, (k) => { p.x = mix(a, x, k); p.z = mix(c, z, k); p.y = d.w.piso(p.x, p.z); }); };
// a bolsa sai do chão e vai para as costas
async function vestirBolsa(d, w, { pesada = false } = {}) {
  const B = w.bolsa.g, { bm, be } = w, cam = engine.cam; await d.olharPara([B.position.x, B.position.y + .12, B.position.z], .6); await altura(d, .95, .45); const q = naCamera(B.position.x, B.position.y + .3, B.position.z); bm.por([.3, -.5, -.3], [.2, .1, 0]); be.por([-.3, -.5, -.3], [.2, -.1, 0]); be.ir(d, .45, [q[0] - .16, q[1], q[2] + .16], [.45, -.12, .2]).catch(() => { }); await bm.ir(d, .45, [q[0] + .16, q[1], q[2] + .16], [.45, .12, -.2]); audio.sfx('pano'); cam.updateMatrixWorld(); cam.attach(B);
  const a = B.position.clone(), qa = B.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(.15, 0, 0)), m = V3(0, -.42, -.62); d.anima(.9, (k) => { B.position.lerpVectors(a, m, k); B.quaternion.slerpQuaternions(qa, q1, k); bm.position.set(.17, mix(q[1], -.2, k), mix(q[2] + .1, -.52, k)); be.position.set(-.17, mix(q[1], -.2, k), mix(q[2] + .1, -.52, k)); }).catch(() => { }); await altura(d, 1.52, .95); await d.espera(pesada ? .5 : .25); audio.sfx('pano');
  const b = B.position.clone(); d.anima(.6, (k) => { B.position.set(mix(b.x, .75, k), b.y + Math.sin(k * PI) * .06, mix(b.z, .1, k)); B.rotation.y = -k * 1.2; jogador.roll = Math.sin(k * PI) * -.05; }).catch(() => { }); be.ir(d, .4, [-.32, -.6, -.25], [.2, -.1, 0]).then(() => be.some(), () => { }); await bm.ir(d, .6, [.6, -.3, -.05], [.2, -.6, -.4]); bm.some(); cam.remove(B); B.visible = false; await d.espera(.3);
}
// da beira da mata para cima do skate
async function voltaPraEstrada(d, w) { const { sk, bm, P } = w; await correESobe(d, w, bm, sk, P, [1, .42], { corrida: 5 }); jogador.modo = 'parado'; const som = audio.laco('rolamento', { v: .3, lp: 2600, entra: .2 }), p = jogador.p; let on = true, v = 3.4; d.processo((dt) => { if (!on) { som.parar(.3); return true; } v += dt * .8; p.x += v * dt; p.z = mix(p.z, 38.2, 1 - Math.exp(-dt * .9)); p.y = .02; jogador.yaw += (-PI / 2 - jogador.yaw) * Math.min(1, dt * 1.6); jogador.alt = mix(jogador.alt, 1.6, dt * 6); P.em(p.x, .02, p.z, jogador.yaw + PI, v * dt); P.passo(dt, true); }).catch(() => { }); await d.espera(1.2); await d.escurecer(1.5); on = false; await d.espera(.4); }

// ---------- CENA 7: acorda na beira da estrada, corre atrás do gato e para na clareira ----------
export async function perseguicao(d) {
  ui.preto(d.pretoV = 1); ui.tarefas('', null); ui.skate(null); save.rumo(null); depoisDaCidade(); const w = floresta(d), { gato, bm } = w, p = jogador.p, y = w.piso, cam = engine.cam; ui.vida(save.vida);
  if (!save.tem('levantou')) {
    const [cx, cz] = LUGAR.caiu; w.guita.visible = true; gato.em(-3.2, y(-3.2, 33.6), 33.6, PI).por('pe').mostra(true); jogador.colocar(cx, 0, cz, -PI / 2, 0); jogador.cutscene(); cam.position.set(cx, .2, cz); const R = (x, yy, z) => cam.rotation.set(x, yy, z); R(.05, -1.3, 1.2); engine.ajustaFov(68); engine.lid = 1; engine.blur = 2.6; audio.musica(null, 1);
    ui.preto(d.pretoV = 0); await d.espera(.8); await olhos(d, 1, .55, 1.4); await olhos(d, .55, .9, .5); await d.espera(.5); d.anima(3, (k) => { engine.blur = 2.6 * (1 - k); }).catch(() => { }); await olhos(d, .9, .1, 1.3); await olhos(d, .1, .6, .18); await olhos(d, .6, 0, .4); await d.espera(1);
    // levanta: primeiro senta, depois fica em pé
    audio.sfx('pano'); await d.anima(1.3, (k) => { cam.position.set(cx - .1 * k, mix(.2, .78, k), cz); R(mix(.05, -.3, k), mix(-1.3, -1.5, k), mix(1.2, .06, k)); }); await d.espera(.7); audio.sfx('pano'); audio.passo('concreto', .8); await d.anima(1.2, (k) => { cam.position.set(cx - .1, mix(.78, 1.54, k), cz); R(mix(-.3, -.12, k) - Math.sin(k * PI) * .22, -1.5, mix(.06, 0, k) + Math.sin(k * PI) * .05); }); jogador.colocar(cx - .1, .02, cz, -1.5, -.12); jogador.parar(); await d.espera(.4);
    // guitarra do chão para as costas
    const g = w.guita; await d.olharPara([g.position.x, .1, g.position.z], .8); await altura(d, 1, .5); { const q = naCamera(g.position.x, .16, g.position.z); bm.por([.3, -.5, -.3], [.2, .1, 0]); await bm.ir(d, .45, [q[0], q[1] + .04, q[2] + .1], [-.5, .1, 0]); } audio.sfx('pega'); d.depois(.1, () => audio.corda(50, .12)); cam.updateMatrixWorld(); cam.attach(g); { const a = g.position.clone(), qa = g.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.3, .3, -.9)); bm.ir(d, .8, [.16, -.22, -.5], [-.1, .2, -.3]).catch(() => { }); d.anima(.8, (k) => { g.position.lerpVectors(a, V3(-.1, -.5, -.75), k); g.quaternion.slerpQuaternions(qa, q1, k); }).catch(() => { }); await altura(d, 1.52, .9); await d.espera(.4); audio.sfx('pano'); const b = g.position.clone(); d.anima(.6, (k) => { g.position.set(mix(b.x, .9, k), b.y + k * .1, mix(b.z, .2, k)); g.rotation.z = -.9 - k * .6; }).catch(() => { }); await bm.ir(d, .6, [.6, -.25, 0], [.2, -.6, -.4]); bm.some(); cam.remove(g); g.visible = false; }
    await d.espera(.5); await d.falar(kim(GATO.gato)); await d.espera(.5); await d.falar(kim(GATO.meio)); await d.espera(.4);
    // olha para trás: o gato já está indo para a mata
    gato.seguir([[-1.2, 31.5], [.4, 28.5], [-.4, 23], [-2.6, 15]], .95, { piso: y }); let olha = true; await d.olharPara([-2, .3, 32.4], 1.2); d.processo((dt) => { if (!olha) return true; const [a, b] = jogador.mirar(gato.p.x, gato.p.y + .15, gato.p.z), k = 1 - Math.exp(-dt * 5); jogador.yaw += Math.atan2(Math.sin(a - jogador.yaw), Math.cos(a - jogador.yaw)) * k; jogador.pitch += (b - jogador.pitch) * k; }).catch(() => { }); await d.espera(4.6); olha = false; await d.falar(kim(GATO.espera)); gato.cam && (gato.cam.vel = 4);
    let chega = false; percurso(d, [[.9, 32.2], [.3, 28], [-.3, 23], [-2.6, 15]], 4.1, { corre: true, pitch: -.04, pare: () => chega }).catch(() => { }); await d.espera(2.2); await d.narrar(GATO.azar); chega = true; await d.espera(.1); jogador.parar(); gato.mostra(false); jogador.colocar(-1.9, y(-1.9, 18), 18, 0, -.03); marca('levantou');
  } else { const q = save.dados.pos; jogador.colocar(q[0], q[1], q[2], q[3]); }
  audio.musica('contemplativa', 3); w.guita.visible = false; jogador.freio = 1; d.controle(true); d.clarear(2).catch(() => { });
  if (!save.tem('escolher')) {
    { const x = p.x, z = p.z; let t = 0; await d.ate((dt) => (t += dt) > 1.4 && Math.hypot(p.x - x, p.z - z) > 3); } await d.falar(kim(T.fazendo), { auto: true }); await d.espera(1.4); await d.falar(kim(T.escondeu), { auto: true });
    await d.ate(() => p.z < CLAREIRA[1] + 6.2); d.controle(false);
    // o gato, parado, olhando
    const gx = 1.7, gz = -22.6; gato.em(gx, y(gx, gz), gz, 0).por('senta').mostra(true); gato.vira(p.x, p.z).olhar(() => cam.position); await d.espera(3); await d.olharPara([gx, gato.p.y + .3, gz], 1.6); d.anima(1.6, (k) => engine.ajustaFov(mix(68, 32, k))).catch(() => { }); await d.espera(2.6); gato.miau(); await d.falar(gatoFala(T.miau)); await d.espera(.4); await d.falar(kim(T.voce, { corta: .1 })); audio.sfx('folhagem', gato.p.toArray(), { v: .06 }); gato.olhar(null); foge(w); d.anima(1.2, (k) => engine.ajustaFov(mix(32, 68, k))).catch(() => { }); await d.espera(2.8); await d.falar(kim(T.agora)); marca('escolher');
  } else foge(w, true);
  // a escolha: dois nomes no próprio mundo. Quem decide é para onde a pessoa anda
  new Missoes(TAREFASV.escolha.titulo, TAREFASV.escolha.itens); d.controle(true); const vm = V3(-1.6, 1.9, 6), r = await new Promise((ok, no) => { let res = null; d.processo(() => { ui.marcos([{ p: V3(gato.p.x, gato.p.y + .75, gato.p.z), txt: T.seguir, icone: ICONE.gato }, { p: vm, txt: T.voltar, icone: ICONE.volta }]); if (p.z < CLAREIRA[1] - 8.5) res = 'seguir'; else if (p.z > CLAREIRA[1] + 14) res = 'voltar'; return !!res; }).then(() => ok(res), no); });
  save.rumo(r); audio.sfx('feito'); ui.marcos([]); ui.tarefas('', null);
}
// o gato dispara pela trilha e para lá na frente, à vista
function foge(w, ja) { const { gato } = w, y = w.piso; if (ja) gato.em(1.3, y(1.3, -37.5), -37.5, 0).por('senta').mostra(true); else gato.seguir([[3.9, -28.8], [3.4, -32], [1.3, -37.5]], 5.4, { piso: y, fim: () => gato.por('senta').vira(0, -20) }); gato.olhar(() => engine.cam.position); }

// ---------- CENA 8: CAMINHO A — voltar ----------
export async function voltar(d) {
  if (save.dados.rumo === 'seguir') return; const segue = continua(d); ui.tarefas('', null); const w = floresta(d), p = jogador.p; w.guita.visible = false; w.gato.mostra(false); if (!save.dados.rumo) { save.rumo('voltar'); } depoisDaCidade(); if (!segue) { ui.preto(d.pretoV = 1); jogador.colocar(-.5, w.piso(-.5, 8), 8, PI, -.03); audio.musica('contemplativa', 3); d.clarear(1.6).catch(() => { }); } d.controle(true);
  const B = w.bolsa.g.position; let pegou = false; w.interagir({ id: 'bolsa', pos: [B.x, B.y + .15, B.z], tam: .45, raio: 2.4, rotulo: 'Pegar a bolsa', obj: true, ativo: () => !pegou, acao: async () => { pegou = true; } });
  d.processo(() => { ui.marcos(pegou || !d.livre || p.z > 27 ? [] : [{ p: V3(B.x, B.y + 1, B.z), txt: T.voltar, icone: ICONE.volta }]); return pegou; }).catch(() => { });
  await d.ate(() => pegou); d.controle(false); ui.marcos([]); await vestirBolsa(d, w, { pesada: true }); await d.espera(.3); await voltaPraEstrada(d, w);
  { const e = d.mundo(criarEstrada({ mata: true })), P = prancha(e), R = rodando(d, e, P, { z: 6, v: 5 }); entrada.aoSkate = null; audio.ambiente({ vento: .4, folhas: .5, passaros: .8 }); e.R = R; await d.clarear(1.6); await d.espera(2); await d.falar(kim(T.pesada)); await d.espera(1); await d.escurecer(1); R.on = false; }
  await encerramento(d, 1); await d.espera(3.4); await d.escurecer(3.4); await d.espera(2.6);
}

// ---------- CENAS 9 a 12: CAMINHO B — seguir ----------
export async function seguir(d) {
  if (save.dados.rumo === 'voltar') return; const veio = continua(d); ui.tarefas('', null); const w = floresta(d), { gato, filhote, bolsa, bm } = w, p = jogador.p, y = w.piso, [nx, nz] = NINHO, P0 = save.dados.pos, cam = engine.cam; w.guita.visible = false; save.rumo('seguir'); depoisDaCidade(); const olhaKim = () => cam.position, K0 = [nx, nz + 2.1], F0 = [nx + .35, nz - .55], G0 = [nx - .5, nz - .3];
  if (!veio) { ui.preto(d.pretoV = 1); audio.musica('contemplativa', 3); if (save.tem('achou')) jogador.colocar(P0[0], y(P0[0], P0[2]), P0[2], P0[3]); else { jogador.colocar(3.4, y(3.4, -30), -30, 0, -.03); foge(w, true); } if (!save.tem('comeu')) d.clarear(1.6).catch(() => { }); }

  if (!save.tem('achou')) {
    // corre na frente, sempre um pouco adiante, até sumir nos arbustos
    d.controle(true); const pts = [[1.3, -37.5], [2.4, -45], [4.6, -52], [6, -58.4]]; gato.olhar(null); for (let i = 1; i < pts.length; i++) { await d.ate(() => Math.hypot(p.x - gato.p.x, p.z - gato.p.z) < 8.5); await gato.ir([pts[i]], 5.2, { piso: y }); if (i < pts.length - 1) { gato.por('pe').vira(p.x, p.z).olhar(olhaKim); } }
    audio.sfx('folhagem', [nx, 1, nz + 3.7]); w.sacode(gato.p.x, gato.p.z - .3); gato.mostra(false); await d.ate(() => p.z < nz + 7.2 && Math.abs(p.x - nx) < 2.2); d.controle(false); await d.olharPara([nx, .9, nz + 3.6], .9); await percurso(d, [[nx, nz + 5.4]], 1.6, { vira: false }); await d.espera(1.5); await percurso(d, [[nx, nz + 5.9]], .7, { vira: false }); await d.espera(1);
    // entra de uma vez
    gato.em(G0[0], y(...G0), G0[1], 0).por('senta').mostra(true).olhar(() => filhote.p); filhote.em(F0[0], y(...F0), F0[1], -.9).por('deita').mostra(true); filhote.k = 60; filhote.dorme = true; await atravessa(d, w, K0, true); await d.espera(1); await d.olharPara([F0[0], filhote.p.y + .1, F0[1]], 1.4); await d.espera(1.3); await d.falar(kim(T.ele)); await d.espera(.5);
    // agacha e encosta a mão, duas vezes
    vaiPara(d, F0[0] - .1, F0[1] + .85, 1.2).catch(() => { }); await altura(d, .82, 1.2); await d.olharPara([F0[0], filhote.p.y + .06, F0[1]], .5); { const q = naCamera(filhote.p.x, filhote.p.y + .1, filhote.p.z), a = [q[0] + .06, q[1] - .01, q[2] + .25], b = [q[0] + .05, q[1] - .055, q[2] + .21]; bm.por([.3, -.45, -.25], [.2, .1, 0]); await bm.ir(d, 1, a, [.5, .18, 0]); for (let i = 0; i < 2; i++) { await bm.ir(d, .32, b, [.4, .18, 0]); audio.sfx('pano', null, { v: .03 }); await d.espera(.16); await bm.ir(d, .4, a, [.5, .18, 0]); await d.espera(.55); } }
    filhote.k = 16; filhote.dorme = false; filhote.por('pe').pula(); filhote.miau(); filhote.olhar(olhaKim); audio.sfx('tapa', null, { v: .12 }); bm.ir(d, .2, [.32, -.5, -.22], [.2, .1, 0]).then(() => bm.some(), () => { }); { const a = jogador.alt, z = p.z, q = jogador.pitch; await d.anima(.34, (k) => { jogador.alt = a + .2 * k; p.z = z + .34 * k; jogador.pitch = q + Math.sin(k * PI) * .16; }); } await d.espera(.9); filhote.k = 8; filhote.por('senta'); await d.falar(kim(T.vivo));
    // o adulto cutuca a perna dele
    altura(d, 1.52, .9).catch(() => { }); w.P.mostra(true); w.P.sk.visible = w.P.pernas.visible = false; w.P.parado.visible = true; w.P.em(p.x, p.y, p.z + .02, PI); await gato.ir([[p.x - .5, p.z - .8], [p.x - .16, p.z - .6]], .8, { piso: y }); gato.vira(p.x, p.z).por('senta').olhar(null); await d.espera(.5); gato.tapinhas(3); audio.sfx('pano', null, { v: .03 }); await d.falar(kim(T.hm)); d.olharPara([gato.p.x, gato.p.y + .16, gato.p.z], .8).catch(() => { }); await d.espera(.5); gato.tapinhas(4); await d.espera(1.7); gato.olhar(olhaKim); await d.falar(kim(T.fome)); gato.miau(); await d.falar(gatoFala(T.miauFome)); await d.falar(kim(T.beleza)); w.P.mostra(false); marca('achou');
  } else if (!save.tem('comeu')) { gato.em(...G(w, G0), 0).por('senta').olhar(olhaKim); filhote.em(...G(w, F0), 0).por('senta').olhar(olhaKim); gato.mostra(!save.tem('pegou')); filhote.mostra(!save.tem('pegou')); }

  if (!save.tem('comeu')) {
    const M = new Missoes(TAREFASV.comida.titulo, TAREFASV.comida.itens), B = bolsa.g; let foi = save.tem('pegou'); if (foi) B.visible = false; d.controle(true); jogador.lim = null;
    if (!foi) {
      w.interagir({ id: 'bolsa', pos: [B.position.x, B.position.y + .15, B.position.z], tam: .45, raio: 2.4, rotulo: 'Pegar a bolsa', obj: true, ativo: () => !foi, acao: async () => { foi = true; } }); d.processo(() => { ui.marcos(foi || !d.livre ? [] : [{ p: V3(B.position.x, B.position.y + 1, B.position.z), txt: '', icone: ICONE.bolsa }]); return foi; }).catch(() => { });
      // sai dos arbustos
      if (p.z < nz + 4.5) { await d.ate(() => foi || p.z > nz + 2.75 || p.z > nz + 4.5); if (p.z < nz + 4.5) { d.controle(false); await atravessa(d, w, [nx, nz + 5.6], false); d.controle(true); } await d.espera(.6); await d.falar(kim(T.postinho, { pensa: true }), { auto: true }); } gato.mostra(false); filhote.mostra(false);
      await d.ate(() => foi); d.controle(false); ui.marcos([]); await vestirBolsa(d, w); marca('pegou'); d.controle(true);
    }
    d.processo(() => { const on = d.livre && p.z > nz + 7; ui.marcos(on ? [{ p: V3(nx, 1.7, nz + 3), txt: '', icone: ICONE.gato }] : []); return p.z < nz + 7; }).catch(() => { });
    await d.ate(() => p.z < nz + 6.4 && Math.abs(p.x - nx) < 2.4); d.controle(false); ui.marcos([]); gato.mostra(false); filhote.mostra(false); await atravessa(d, w, K0, false); M.concluir('comida'); ui.tarefas('', null);
    await alimenta(d, w, { K0, nx, nz, olhaKim }); marca('comeu');
  } else { jogador.colocar(K0[0], y(...K0), K0[1], 0, -.3); jogador.parar(); d.clarear(1.4).catch(() => { }); bolsa.g.visible = false; }

  // sai em direção à estrada
  ui.tarefas('', null); await atravessa(d, w, [nx, nz + 5.6], false); let fora = false; percurso(d, [[4.6, -51], [2, -43], [2.4, -36]], 1.5, { pitch: 0, pare: () => fora }).catch(() => { }); await d.espera(.8); await d.falar(kim(T.amigos)); await d.escurecer(1.8); fora = true; jogador.parar(); await d.espera(.5); jogador.colocar(2.9, y(2.9, 31.2), 31.2, PI, -.06); jogador.parar(); await d.clarear(1.4); await percurso(d, [[4.7, 32.5]], 1.5, { vira: false }); await voltaPraEstrada(d, w); entrada.aoSkate = null;
  const f = await encerramento(d, 2); await d.espera(2.4); f.afasta(8).catch(() => { }); await d.espera(5.2); await d.escurecer(3.4); await d.espera(2.6);
}
const G = (w, [x, z]) => [x, w.piso(x, z), z];
// passa pelo meio dos arbustos: as folhas mexem e a tela escurece um instante
async function atravessa(d, w, [x, z], rapido) { const p = jogador.p, m = NINHO[1] + 3.8; let fez = false; await d.olharPara([x, p.y + 1.3, z + (z < p.z ? -4 : 4)], .7); await percurso(d, [[NINHO[0], (p.z + m) / 2], [x, z]], rapido ? 2.6 : 1.7, { vira: false, aoAndar: (q) => { const l = Math.abs(q.z - m); if (l < 1.4) { w.sacode(q.x, m, 1); if (!fez) { fez = true; audio.sfx('folhagem'); } } ui.preto(d.pretoV = Math.max(0, 1 - l / .75) * .92); } }); ui.preto(d.pretoV = 0); }

// ---------- CENAS 10 e 11: a comida, a guitarra e a bolsa ----------
async function alimenta(d, w, { K0, nx, nz, olhaKim }) {
  const { gato, filhote, bolsa, bm, mao } = w, p = jogador.p, y = w.piso, B = bolsa.g, cam = engine.cam, mo = [nx - 2.3, .7, nz - 2.6];
  await d.olharPara([nx, .3, nz - .5], .7); await d.espera(.9); await d.falar(kim(T.foram)); await d.olharPara([nx + 3, .8, nz - 1.4], 1.4); await d.espera(.6); await d.olharPara([nx - 3.2, .8, nz + .2], 1.9); await d.espera(.7); await d.falar(kim(T.psi, { corta: .6 })); await d.espera(.9); await d.falar(kim(T.esquece));
  // os dois pulam da moita
  audio.sfx('folhagem', mo); gato.k = filhote.k = 14; gato.em(mo[0] + .2, y(nx - 2.1, nz - 2.4) + .3, nz - 2.4, .6).por('pe').mostra(true).pula(); filhote.em(mo[0] + .6, y(nx - 1.7, nz - 2.6) + .3, nz - 2.6, .5).por('pe').mostra(true).pula(); gato.seguir([[nx - .55, nz + .35]], 3.4, { piso: y, fim: () => gato.por('senta').vira(p.x, p.z).olhar(olhaKim) }); d.depois(.25, () => filhote.seguir([[nx + .05, nz + .25]], 2.9, { piso: y, fim: () => filhote.por('senta').vira(p.x, p.z).olhar(olhaKim) })); audio.sfx('tapa', null, { v: .1 }); { const z = p.z; d.anima(.35, (k) => { p.z = z + .3 * k; jogador.roll = Math.sin(k * PI) * .04; }).catch(() => { }); } await d.olharPara([nx - .5, .25, nz], .35); await d.espera(1); gato.k = filhote.k = 8; await d.falar(kim(T.magrelo)); gato.miau(); d.depois(.7, () => filhote.miau()); await d.falar(gatoFala(T.miau)); await d.espera(.5); await d.falar(kim(T.comida));
  // agacha e põe a bolsa no chão
  const bx = nx + .52, bz = nz + 1.05, by = y(bx, bz); vaiPara(d, nx, nz + 1.75, .9).catch(() => { }); await altura(d, .9, .9); await d.olharPara([bx - .25, by + .15, bz - .1], .5); cam.add(B); B.visible = true; B.position.set(.75, -.5, .1); B.rotation.set(0, -1.2, 0); cam.updateMatrixWorld(); w.scene.attach(B); { const a = B.position.clone(), qa = B.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -.25, 0)); audio.sfx('pano'); await d.anima(1, (k) => { B.position.lerpVectors(a, V3(bx, by, bz), k); B.position.y += Math.sin(k * PI) * .12; B.quaternion.slerpQuaternions(qa, q1, k); }); } audio.sfx('pega', [bx, by, bz], { v: .1 }); B.rotation.set(0, -.25, 0); bolsa.bichos.forEach((b) => b.sai(0));
  { const q = naCamera(bx, by + .4, bz + .08); bm.por([.32, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .5, [q[0], q[1] + .02, q[2] + .1], [-.4, .1, 0]); audio.sfx('pano', null, { v: .05 }); await d.anima(.5, (k) => bolsa.abre(k)); }
  // três maçãs, uma de cada vez
  const onde = [[nx - .5, nz + .78], [nx - .22, nz + .74], [nx + .06, nz + .72]], ms = []; for (const [x, z] of onde) { const m = w.movel([0, 0, 0], maca), c = w.movel([0, 0, 0], miolo); c.visible = false; m.visible = false; ms.push([m, c]); const q = naCamera(bx, by + .34, bz), f = naCamera(x, y(x, z), z); await bm.ir(d, .34, [q[0], q[1] + .06, q[2] + .08], [.35, .15, 0]); audio.sfx('fruta', [bx, by, bz], { v: .08 }); m.visible = true; bm.add(m); m.position.set(0, -.045, -.11); await d.espera(.1); await bm.ir(d, .3, [mix(q[0], f[0], .5), Math.max(q[1], f[1]) + .14, mix(q[2], f[2], .5) + .08], [.42, .15, 0]); await bm.ir(d, .34, [f[0], f[1] + .1, f[2] + .11], [.42, .15, 0]); w.scene.add(m); m.position.set(x, y(x, z), z); m.rotation.set(0, x * 9, 0); c.position.copy(m.position); c.position.y += .012; c.rotation.set(1.4, 0, x * 5); audio.sfx('fruta', [x, 0, z]); await d.espera(.12); }
  save.tirar('macas'); bm.ir(d, .4, [.32, -.5, -.25], [.2, .1, 0]).then(() => bm.some(), () => { }); w.macas = ms; gato.olhar(null).ir([[onde[0][0] - .02, onde[0][1] - .36]], 1.1, { piso: y }).then(() => { gato.vira(onde[0][0], onde[0][1]).por('abaixa'); gato.come = true; }); filhote.olhar(null).ir([[onde[2][0] + .02, onde[2][1] - .24]], .9, { piso: y }).then(() => { filhote.vira(onde[2][0], onde[2][1]).por('abaixa'); filhote.come = true; }); let mast = true; d.processo((() => { let t = .8; return (dt) => { t -= dt; if (t < 0) { t = 1.1 + Math.random(); audio.sfx('mordida', [nx - .2, .1, nz + .6], { v: .07 }); } return !mast; }; })()).catch(() => { });
  await d.espera(.8); d.olharPara([nx - .2, .1, nz + .5], .6).catch(() => { }); await altura(d, 1.52, 1.1); await d.espera(2.6); audio.sfx('pano'); vaiPara(d, nx - .1, nz + 2.05, 1.2).catch(() => { }); await altura(d, .74, 1.3); await d.olharPara([nx - .15, .3, nz + .3], .7); await d.espera(1.1);
  // toca para eles
  audio.musica(null, 2); jogador.modo = 'parado'; await mao.entra(1); await d.espera(.6); const rs = await tocarMusica(d, (l) => mao.bate(l), MUSICA_GATOS); w.resultado = rs; entrada.travar(); await d.espera(.5); mast = false; for (const [m, c] of ms) { m.visible = false; c.visible = true; } gato.come = filhote.come = false; gato.por('senta').olhar(olhaKim); filhote.por('senta').olhar(olhaKim); await mao.sai(.9); await d.espera(1.2);
  // vão até a bolsa e entram
  const sobe = async (g, dx) => { g.olhar(null); await g.ir([[bx + dx - .06, bz + .34]], 1, { piso: y }); g.vira(bx, bz); await d.espera(.45); g.por('mergulha'); audio.sfx('pano', [bx, by, bz], { v: .07 }); const a = g.p.clone(); await d.anima(.55, (k) => { g.p.set(mix(a.x, bx + dx * .3, k), a.y + Math.sin(k * 1.9) * .4, mix(a.z, bz, k)); }); g.mostra(false); B.rotation.z = .05; await d.anima(.3, (k) => { B.rotation.z = .05 * (1 - k); }); };
  await d.olharPara([bx - .1, by + .25, bz], .9); await sobe(gato, -.08); await d.espera(.4); await sobe(filhote, .07); await d.espera(.7); await d.falar(kim(T.voces)); for (const b of bolsa.bichos) b.fixo = [-.3, -.35]; bolsa.bichos[0].sai(1); await d.espera(.4); bolsa.bichos[1].sai(1); await d.espera(.8); bolsa.bichos[0].miau(); d.depois(.6, () => bolsa.bichos[1].miau()); await d.falar(gatoFala(T.miau)); await d.falar(kim(T.ficar)); bolsa.bichos[1].miau(); d.depois(.5, () => bolsa.bichos[0].miau()); await d.falar(gatoFala(T.miau)); await d.espera(.3);
  // carinho nos dois
  vaiPara(d, bx - .12, bz + .82, .9).catch(() => { }); await altura(d, .86, .9); await d.olharPara([bx, by + .42, bz], .5); const ron = audio.laco('ronrom', { v: .35, lp: 900, entra: .6 }); bm.por([.32, -.45, -.25], [.2, .1, 0]);
  for (const b of bolsa.bichos) { const h = b.cab.getWorldPosition(V3()), q = naCamera(h.x, h.y + .06, h.z); b.fixo = [0, -.12]; await bm.ir(d, .6, [q[0] + .04, q[1] - .02, q[2] + .22], [.5, .15, 0]); for (let i = 0; i < 3; i++) { b.fixo = [0, .12]; await bm.ir(d, .3, [q[0] + .04, q[1] - .055, q[2] + .17], [.38, .15, 0]); b.fixo = [0, -.18]; await bm.ir(d, .36, [q[0] + .04, q[1] - .03, q[2] + .23], [.52, .15, 0]); } }
  await bm.ir(d, .5, [.32, -.5, -.25], [.2, .1, 0]); bm.some(); ron.parar(1.2); await d.espera(.4);
  // bolsa nas costas, com os dois dentro
  bolsa.bichos.forEach((b) => b.sai(0)); await d.espera(.6); await d.anima(.4, (k) => bolsa.abre(1 - k)); await vestirBolsa(d, w, { pesada: true }); audio.musica('contemplativa', 3);
}
