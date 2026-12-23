// CAPÍTULO 1, CENA 1 — alguns dias depois: Kim atravessa o campo de skate, tocando guitarra. Continua direto do fim do prólogo.
import { mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { criarEstrada, dirDe, eixo } from '../world/estrada.js';
import { criarViajante } from '../world/viajante.js';
import { skate } from '../world/moveis.js';
import { capim, flor } from '../world/natureza.js';
import { maca, miolo } from '../world/gatos.js';
import { ESTRADA as T } from '../content/viagem.js';
import { braco } from './comum.js';
import { andaNaEstrada, bagagem, correESobe, filma, prancha, pt, rodando, violaoNasMaos } from './v0_comum.js';

export async function viagem(d) {
  ui.preto(d.pretoV = 1); ui.tarefas('', null);
  // o prólogo termina aqui, sem parar: só o nome passando no escuro
  if (d.antes === 'caminhada') { await d.espera(.8); ui.titulo('PRÓLOGO FINALIZADO'); await d.espera(3.6); ui.titulo(null); await d.espera(1.6); audio.musica(null, 3); }
  const w = d.mundo(criarEstrada()), V = criarViajante(w), S = andaNaEstrada(d, w, V, { z: 20 }), plano = filma(d), no = (x, z, h) => [x, w.relevo(x, z) + h, z], alvo = (h = 1.15, dz = 0) => pt(S.z + dz, S.lado, h); w.V = V; bagagem('frutas'); V.kim.humor(.5); audio.ambiente({ vento: .5, folhas: .3, passaros: .9 });
  await d.espera(1.2); audio.musica('viagem', 1);
  // a estrada inteira, com ele chegando de longe
  { const z = S.z + 58; plano((t) => [no(eixo(z) + 8.5 - t * .25, z, 5.2 - t * .22), pt(S.z + 6 - t * .1, 0, 2.4)], 46); } await d.clarear(2.6); await d.espera(5);
  plano((t) => [pt(S.z + 1.6 - t * .22, S.lado - 4.4, 1.15 + t * .03), alvo(1.12, .35)], 40); await d.espera(5.4);
  plano((t) => [pt(S.z + 1.75 - t * .06, S.lado + .85, .34), alvo(.26, -.15)], 36); await d.espera(3.4);
  // flores na beira, e ele passando ao fundo
  { const z = S.z + 15, x0 = eixo(z) - 6.6; w.movel([0, 0, 0], (b) => { for (let i = 0; i < 34; i++) { const x = x0 + .75 + (i * .37 % 1.7), q = z - 1.7 + (i * .61 % 3.6), y = w.relevo(x, q); i % 5 === 4 ? capim(b, x, y, q, .8 + (i % 3) * .2, 0x7a8a40) : flor(b, x, y - .02, q, [0xe2c24a, 0xd9d4e2, 0xc0708c, 0xe8e4d2][i & 3], .8 + (i % 4) * .22); } }, { sombra: false }); plano((t) => [no(eixo(z) - 6.6, z, .42 + t * .02), pt(z - 3 + t * 1.3, 0, .95)], 44); } await d.espera(4.6);
  { const z = S.z; w.bando.vai(eixo(z) + 24, 15, z + 34, -1.1, 6.5); } plano((t) => [pt(S.z - 7 - t * .3, S.lado + 2.6, 3.2 + t * .55), alvo(1.6 + t * .1, 15)], 52); await d.espera(6.2);
  plano((t) => [pt(S.z + 2.7, S.lado - 1.35 + t * .12, 1.42), alvo(1.2)], 36); await d.espera(4.4);
  { const z = S.z + 16; plano(() => [no(eixo(z) + 23, z, 3), alvo(1, 1.5)], 30); } await d.espera(5);
  plano((t) => [pt(S.z - 3.6 + t * .16, S.lado + 1.5, 1.95), alvo(1.35, 4)], 46); await d.espera(3.2);
  // a música acaba e a câmera entra nos olhos dele
  const bm = braco(w, {}), be = braco(w, { lado: -1 }), G = violaoNasMaos(d, w, { bm, be }), P = prancha(w); P.mostra(false); { let k = 0; const c = engine.cam; plano(() => { const a = pt(S.z - 3.1, S.lado + 1.5, 1.95), m = pt(S.z - .5, S.lado + .75, 1.8), o = pt(S.z, S.lado, 1.6), q = 1 - k; const p = [0, 1, 2].map((i) => a[i] * q * q + 2 * m[i] * q * k + o[i] * k * k); V.g.visible = k < .8; void c; return [p, pt(S.z + mix(4, 12, k), S.lado, 1.35)]; }, 46); d.anima(2.8, (x) => { k = x; engine.ajustaFov(mix(46, 68, x)); }).catch(() => { }); await d.espera(2.82); }
  plano(null); S.fim(); V.g.visible = false; P.mostra(true); const R = rodando(d, w, P, { z: S.z, v: S.v }); jogador.pitch = -.03; w.R = R; let toca = true; (async () => { while (toca) { await d.espera(.55); G.bate(); audio.corda([62, 66, 69, 74][Math.random() * 4 | 0], .14); } })().catch(() => { }); await G.entra(.7); await d.espera(2.2);
  toca = false; await d.espera(.5); audio.sfx('pano', null, { v: .06 }); await G.sai(.9); await d.espera(.4); await d.falar([['kim', T.longe]]); // só fica na mão enquanto ele toca await d.espera(.5);
  // encosta e desce
  R.quer = 2; R.ql = -4.25; await d.espera(2.2); R.quer = 0; await d.ate(() => R.v < .05); await d.espera(.4); await d.anima(.4, (k) => { R.alt = mix(1.6, 1.52, k); }); R.on = false; jogador.modo = 'parado'; jogador.roll = 0; P.pernas.visible = false; const p = jogador.p, y0 = jogador.yaw; { const x = p.x, z = p.z; await d.anima(.7, (k) => { p.x = x - .5 * k; p.z = z + .1 * k; jogador.pitch = mix(-.05, -.2, k); jogador.yaw = y0 - .45 * k; }); } audio.passo('terra', .6);
  // a última maçã, em pé, olhando o campo
  const M = [(b) => maca(b), (b) => { maca(b); b.blob(-.028, .042, .018, .026, .024, .026, 0xe8dcae, { det: 1, irr: .04, j: .04 }); }, (b) => { b.blob(0, .034, 0, .027, .034, .027, 0xe6d9a8, { det: 1, irr: .06, j: .05 }); b.blob(.014, .042, -.008, .026, .028, .028, 0xa8433a, { det: 1, irr: .05 }); b.cyl(0, .066, 0, .003, .002, .02, 4, 0x4a3426); }, miolo].map((f) => { const g = w.movel([0, 0, 0], f, { sombra: false }); g.visible = false; return g; }); for (const g of M) { bm.add(g); g.position.set(-.012, .014, -.125); g.rotation.set(.3, 0, .2); }
  jogador.alt = 1.52; await d.espera(.5); audio.sfx('pano'); d.anima(.6, (k) => { jogador.pitch = mix(-.2, -.42, k); jogador.yaw = y0 - .45 - .3 * k; }).catch(() => { }); await d.espera(.9); audio.sfx('pega'); M[0].visible = true; bm.por([.34, -.6, -.22], [.2, .2, .3]); d.anima(1, (k) => { jogador.pitch = mix(-.42, -.12, k); jogador.yaw = y0 - .75 + .25 * k; }).catch(() => { }); await bm.ir(d, .9, [.15, -.2, -.42], [.15, .3, .35]); await d.espera(1.3);
  const morde = async (i) => { await bm.ir(d, .5, [.045, -.115, -.235], [.55, .25, .3]); audio.sfx('mordida'); M.forEach((g, j) => { g.visible = j === i; }); await d.espera(.16); d.depois(.35, () => audio.sfx('comer', null, { v: .09 })); await bm.ir(d, .55, [.15, -.2, -.42], [.15, .3, .35]); await d.espera(1.5); };
  await morde(1); await morde(2); await d.falar([['kim', T.ultima]]); await morde(3); save.tirar('frutas');
  // joga o resto no capim
  { const g = M[3], cam = engine.cam; await bm.ir(d, .3, [.28, -.24, -.3], [.5, .1, .2]); bm.ir(d, .2, [.12, -.16, -.6], [-.4, .2, .1]).catch(() => { }); await d.espera(.12); cam.updateMatrixWorld(); w.scene.attach(g); const a = g.position.clone(), f = new a.constructor(0, 0, -1).applyQuaternion(cam.quaternion), b = [a.x + f.x * 3.4, 0, a.z + f.z * 3.4]; b[1] = w.relevo(b[0], b[2]) + .02; audio.sfx('varre', null, { v: .05 }); d.anima(.62, (k, r) => { g.position.set(mix(a.x, b[0], r), mix(a.y, b[1], r) + Math.sin(r * 3.14) * .5, mix(a.z, b[2], r)); g.rotation.x += .3; }).then(() => audio.sfx('fruta', b), () => { }); await d.espera(.4); await bm.ir(d, .45, [.36, -.6, -.25], [.2, .1, 0]); bm.some(); await d.espera(.7); }
  // skate na mão, corridinha, e de novo na estrada
  P.g.visible = false; const sk = w.movel([0, 0, 0], skate); sk.position.copy(P.g.position); sk.rotation.copy(P.g.rotation); const h = dirDe(p.z), dx = Math.sin(h) + .42 * Math.cos(h), dz = Math.cos(h) - .42 * Math.sin(h); await correESobe(d, w, bm, sk, P, [dx, dz]);
  const R2 = rodando(d, w, P, { z: p.z, lado: p.x - eixo(p.z), v: 3.6 }); w.R = R2; R2.quer = 5.6; R2.ql = -1.2; await d.espera(2.4); await d.falar([['kim', T.mae, { pensa: true }]]); await d.escurecer(2.4); R2.on = false; audio.ambiente({ vento: .3, passaros: .4 }); await d.espera(1.2);
}
