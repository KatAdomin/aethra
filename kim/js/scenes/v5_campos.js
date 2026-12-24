// CAPÍTULO 1, CONTINUAÇÃO — os campos cheios de bichos e a chegada na fazenda, com a boiada atrás.
import { THREE, clamp, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { criarCampos, SAIDA } from '../world/campos.js';
import { criarFazenda } from '../world/fazenda.js';
import { alto, eixo } from '../world/estrada.js';
import { criarAPe, criarViajante } from '../world/viajante.js';
import { CAMPOS as TC, PORTEIRA as TP } from '../content/fazenda.js';
import { braco, percurso } from './comum.js';
import { altura, andaNaEstrada, depoisDaCidade, filma, nGatos, prancha, pt, rodando } from './v0_comum.js';
const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z), kim = (t, ex) => [['kim', t, ex]];
const miados = (d, n = 2) => { audio.sfx('miau', null, { k: 1, v: undefined }); if (n > 1) d.depois(.55, () => audio.sfx('miau', null, { k: 1.55 })); };

// ---------- 1. A PAISAGEM ----------
export async function campos(d) {
  ui.preto(d.pretoV = 1); ui.tarefas('', null); ui.skate(null); ui.marcos([]); depoisDaCidade(); if (!save.dados.rumo) save.rumo('seguir'); const n = nGatos(), w = d.mundo(criarCampos()), V = criarViajante(w, { gatos: n, tocando: false }), S = andaNaEstrada(d, w, V, { z: 16, v: 5.6 }), plano = filma(d), B = V.bolsa; w.V = V; V.luz(.16); w.gatos = n; entrada.aoSkate = null; audio.ambiente({ vento: .5, folhas: .4, passaros: .8 }); audio.musica('campos', 2);
  w.up.push(() => B.abre(n > 1 ? .5 : 0)); if (n > 1) for (const b of B.bichos) b.sai(1);
  const alvo = (h = 1.2, dz = 0, l = 0) => pt(S.z + dz, S.lado + l, h), no = (x, z, h) => [x, w.relevo(x, z) + h, z];
  // as últimas árvores, e o campo abrindo
  plano((t) => [pt(S.z - 5.4 - t * .25, S.lado + 1.9, 2.3 + t * .16), alvo(1.35, 9)], 48); await d.clarear(2.4); await d.espera(4.2);
  S.z = 74; plano((t) => [pt(S.z + 2.6 - t * .3, S.lado + 5.2, 1.5 + t * .05), alvo(1.2, .4, -.6)], 42); await d.espera(5);
  S.z = 112; { const z = 152; w.bando.vai(eixo(z) + 20, 16, z + 30, -1.2, 6.5); plano((t) => [no(eixo(z) - 21, z + 9 - t * .4, 2.1), pt(mix(S.z, z, .45), 0, 1.1)], 44); } await d.espera(6);
  // a bolsa: com dois, as duas cabeças acompanham os bichos; com um, só a bolsa quieta balançando
  { const bp = V3(), bf = V3(); for (const b of B.bichos) b.fixo = [.9, -.05]; plano((t) => { B.g.updateWorldMatrix(true, false); B.g.getWorldPosition(bp); B.g.getWorldDirection(bf); bf.y = 0; bf.normalize(); return [[bp.x + bf.x * 1.15 + bf.z * (.5 - t * .06), bp.y + .52, bp.z + bf.z * 1.15 - bf.x * (.5 - t * .06)], [bp.x, bp.y + .3, bp.z]]; }, 40); d.depois(1.6, () => { for (const b of B.bichos) b.fixo = [-.8, -.12]; }); } await d.espera(n > 1 ? 3.8 : 2.6);
  // e agora pelos olhos dele, escolhendo o ritmo e olhando em volta
  plano(null); S.fim(); V.g.visible = false; const P = prancha(w), R = rodando(d, w, P, { z: S.z, v: 5.6 }); w.R = R; R.guia = true; jogador.modo = 'olhar'; ui.livre(true);
  await d.ate(() => R.z > 158); await d.falar(kim(TC.animais), { auto: true }); if (n > 1) { await d.espera(.3); miados(d); await d.falar([['gato', TC.miau]], { auto: true }); }
  await d.ate(() => R.z > SAIDA - 34); R.guia = false; ui.livre(false); R.ql = -1.9; R.quer = 3.6; await d.espera(1.6); R.quer = 2.4; const olha = (x, y, z, s) => { const [a, b] = jogador.mirar(x, y, z), y0 = jogador.yaw, p0 = jogador.pitch, g = Math.atan2(Math.sin(a - y0), Math.cos(a - y0)); return d.anima(s, (k) => { jogador.yaw = y0 + g * k; jogador.pitch = mix(p0, b, k); }); };
  await d.ate(() => R.z > SAIDA - 15); R.quer = 1.1; const ex = eixo(SAIDA); await olha(ex - 6.6, alto(SAIDA) + 1.7, SAIDA - 5.6, 1.4); await d.espera(1.3); R.quer = 0; await olha(ex - 90, alto(SAIDA) + 5, SAIDA + 2, 1.8); await d.anima(1.6, (k) => engine.ajustaFov(mix(68, 44, k))); await d.espera(1.4); await d.escurecer(1.5); R.on = false; await d.espera(.5);
}

// ---------- 2. A CHEGADA ----------
export async function porteira(d) {
  ui.preto(d.pretoV = 1); ui.tarefas('', null); ui.skate(null); depoisDaCidade(); if (!save.dados.rumo) save.rumo('seguir'); const n = nGatos(), w = d.mundo(criarFazenda()), p = jogador.p, y = w.piso, P = prancha(w), K = criarAPe(w, { gatos: n }), bm = braco(w, {}), be = braco(w, { lado: -1 }), B = K.bolsa, plano = filma(d), bois = w.reb.bois; w.K = K; w.kim = K.kim; w.gatos = n; K.mostra(false); K.sk.visible = false; entrada.aoSkate = null; audio.ambiente({ vento: .55, folhas: .2, passaros: .5 }); audio.musica('fazenda', 3);
  // de skate na terra, perdendo velocidade até parar
  jogador.colocar(.3, y(.3, 33), 33, 0, -.03); jogador.modo = 'parado'; jogador.alt = 1.6; const som = audio.laco('rolamento', { v: .2, lp: 900, entra: .3 }); let v = 4.6, quer = 4.6, on = true;
  d.processo((dt) => { if (!on) { som.parar(.3); return true; } v += clamp(quer - v, -1.9 * dt, dt); p.z -= v * dt; p.y = y(p.x, p.z); jogador.passo = 0; const h = jogador.yaw + PI; P.em(p.x - Math.sin(jogador.yaw) * .16, p.y, p.z - Math.cos(jogador.yaw) * .16, h, v * dt); P.passo(dt, quer > v + .1); som.vol(clamp(v / 6) * .26, .2); jogador.pitch += Math.sin(engine.t * 19) * .0006 * v; }).catch(() => { });
  P.mostra(true); await d.clarear(1.5); await d.ate(() => p.z < 19.5); quer = 0; await d.ate(() => v < .06); v = 0; on = false; const PZ = p.z; await d.espera(.4);
  // desce do skate; a câmera mostra a entrada
  P.pernas.visible = false; { const x = p.x; await d.anima(.6, (k) => { p.x = x + .5 * k; jogador.alt = mix(1.6, 1.52, k); }); } audio.passo('terra', .7); jogador.modo = 'parado'; const aoLado = [p.x - .5, y(p.x - .5, PZ), PZ - .16];
  K.em(p.x, p.y, p.z, PI).mostra(true); K.luz(.18); K.aba = n > 1 ? .5 : .32; for (const b of B.bichos) b.sai(n > 1 ? 1 : .8);
  plano((t) => [[p.x + 3.6 - t * .28, 2.5 + t * .16, p.z + 5.6], [-.6, 2.7, -14]], 44); await d.espera(4.2); plano((t) => [[-9 + t * .5, 5.4, 7 - t * .3], [0, 2.8, -46]], 46); K.kim.olhar(V3(-6, 1.6, 6)); d.depois(1.8, () => K.kim.olhar(V3(8, 2, 6))); await d.espera(4.2); plano(null); K.mostra(false); engine.ajustaFov(68); jogador.colocar(p.x, p.y, p.z, 0, -.02); jogador.modo = 'parado';
  await d.espera(.4); await d.olharPara([-8, 1.6, 6], 1.1); await d.espera(.4); await d.olharPara([9, 1.5, 7], 1.5); await d.espera(.4); await d.olharPara([0, 1.8, -6], 1); audio.musica(null, .4);
  // o susto
  const est = audio.laco('estouro', { v: 0, lp: 500, ref: 9, pos: [0, 1, 70], entra: .1 }); d.depois(1.15, () => { est.vol(1, .5); est.filtro(1500, .8); }); await d.falar([['kim', TP.entro, { pensa: true, corta: .05 }]]);
  const FILA = [[0, 0], [-2.1, 1.4], [2, 2.2], [-.7, 4], [3.1, 5.2], [-3, 5.4], [1.1, 7.4], [-1.4, 8.6]]; bois.bichos.forEach((b, i) => { b.on = true; bois.por(b, FILA[i][0], 51 + FILA[i][1], PI); b.v = 7; b.fase = i * 1.7; bois.ir(b, FILA[i][0], 5 + FILA[i][1] * .3, 7.4 + (i % 3) * .3); }); let treme = true; d.processo(() => { const b = bois.bichos[0], l = Math.max(1, Math.hypot(b.p.x - p.x, b.p.z - p.z)); est.pos(b.p.x, 1, b.p.z); if (!treme) { jogador.tremor = 0; return true; } jogador.tremor = clamp(.09 / l, 0, .012); }).catch(() => { });
  await d.espera(.12); await d.olharPara([.4, 1.2, 60], .34); jogador.modo = 'parado'; await d.falar(kim(TP.que, { grita: true, corta: .35 }));
  // pega o skate e corre
  await d.olharPara([aoLado[0], .1, aoLado[2]], .3); jogador.modo = 'parado'; altura(d, 1.1, .22).catch(() => { }); bm.por([.3, -.5, -.3], [.2, .1, 0]); await bm.ir(d, .24, [.02, -.3, -.5], [-.3, .1, 0]); audio.sfx('pega'); P.mostra(false); K.sk.visible = true; altura(d, 1.52, .25).catch(() => { }); bm.ir(d, .25, [.34, -.55, -.3], [.2, .1, 0]).then(() => bm.some(), () => { });
  await d.olharPara([0, 1.4, -4], .36); jogador.modo = 'parado'; d.falar(kim(TP.nao, { grita: true, corta: 1 })).catch(() => { });
  let corta = false; percurso(d, [[.2, 10], [0, 0]], 5.4, { corre: true, pitch: -.03, pare: () => corta }).catch(() => { }); await d.espera(.85); corta = true; await d.espera(.04);
  // por trás dele: a boiada chegando e a bolsa sacudindo
  K.naMao(true); K.em(p.x, p.y, p.z, PI).mostra(true); K.medo = 1; if (n > 1) { K.aba = .3; for (const b of B.bichos) { b.sai(.55); b.fixo = [0, -.1]; } } else { K.aba = .06; B.bichos[0].sai(0); } K.kim.vr = 5; K.kim.humor(-1); K.kim.seguir([[0, -3]], 5.4); const C = K.kim.root.position; { const s = 1; plano((t) => [[C.x + s * (1.15 - t * .1), C.y + 1.72, C.z + 1.75], [C.x - .05, C.y + 1.12, C.z - .5]], 50); } await d.espera(1.05); plano((t) => [[1.9, 1.05, -3.6], [C.x * .6, 1.25, C.z + 1]], 52); await d.ate(() => C.z < .4);
  // dentro: vira e empurra as duas folhas
  plano(null); K.mostra(false); K.naMao(false); engine.ajustaFov(68); jogador.colocar(0, 0, -2.5, 0, -.02); jogador.modo = 'parado'; await d.olharPara([0, 1.3, 3], .26); jogador.modo = 'parado'; bm.por([.45, -.4, -.3], [.6, .1, 0]); be.por([-.45, -.4, -.3], [.6, -.1, 0]); bm.ir(d, .3, [.24, -.14, -.52], [1.1, .1, 0]).catch(() => { }); be.ir(d, .3, [-.24, -.14, -.52], [1.1, -.1, 0]).catch(() => { }); audio.sfx('rangido', [0, 1, 0]); const z0 = p.z; await d.anima(.75, (k) => { w.porteira.abre(1 - k); p.z = mix(z0, -.92, k); }, (x) => x * x); audio.sfx('lata', [0, 1, 0]); w.travaP.visible = true; audio.sfx('trancada', [0, 1, 0]); await d.espera(.12);
  bm.ir(d, .3, [.4, -.6, -.3], [.4, .1, 0]).then(() => bm.some(), () => { }); be.ir(d, .3, [-.4, -.6, -.3], [.4, -.1, 0]).then(() => be.some(), () => { }); bois.bichos.forEach((b, i) => { if (b.p.z > 12) { b.p.z = 12 + FILA[i][1]; } bois.ir(b, FILA[i][0] * .8, 1.7 + FILA[i][1] * .55, 7.4); });
  // encosta do lado da entrada, sem fôlego
  await percurso(d, [[2.2, -1.6], [4.6, -.75]], 4.4, { corre: true, pitch: -.1 }); jogador.modo = 'parado'; const ar = audio.laco('folego', { v: .5, lp: 2600, entra: .1 }); d.olharPara([4.6, .9, -8], .4).catch(() => { }); await altura(d, .95, .45); let f0 = true; d.processo(() => { if (!f0) return true; jogador.pitch = -.12 + Math.sin(engine.t * 7.2) * .02; jogador.alt = .95 + Math.sin(engine.t * 7.2) * .018; }).catch(() => { }); await d.espera(.55);
  // a pancada
  audio.sfx('impacto', [0, 1.2, 0], { ref: 6 }); w.porteira.fura(true); est.vol(1, .1); let bate = 1; d.processo((dt) => { bate = Math.max(0, bate - dt * .62); w.porteira.treme(-Math.abs(Math.sin(engine.t * 33)) * .16 * bate); jogador.tremor = Math.max(jogador.tremor, .02 * bate); return bate <= 0; }).catch(() => { }); poeira(w, d); d.anima(.16, (k) => { jogador.roll = Math.sin(k * PI) * .06; }).catch(() => { }); await d.espera(.5); audio.sfx('lata', [-1, 1, 0], { k: 1.3 }); await d.espera(.45); audio.sfx('lata', [1, 1, 0]); await d.espera(.9); est.vol(.35, 1.4); est.filtro(420, 2);
  bois.bichos.forEach((b, i) => { bois.por(b, -5 + i * 1.7, 7 + (i % 3) * 2.4, i % 2 ? .3 : -.4); bois.ir(b, -9 + i * 3.1, 60, 1.6 + (i % 3) * .35); }); await d.espera(.9); f0 = false; ar.vol(.25, 2); est.parar(3.4); treme = false; await altura(d, 1.52, 1); await percurso(d, [[3.3, -2.7]], 1.4, { vira: false }); jogador.modo = 'parado'; await d.olharPara([-.3, 1.15, 0], 1); await d.espera(1.2); await d.olharPara([2, 1.75, 14], .9); d.anima(1.2, (k) => engine.ajustaFov(mix(68, 46, k))).catch(() => { }); await d.espera(2.3); d.anima(.9, (k) => engine.ajustaFov(mix(46, 68, k))).catch(() => { }); await d.olharPara([-.4, 1.1, 0], .9); ar.parar(2); await d.falar(kim(TP.peneira));
  // os gatos dão sinal de vida
  K.em(p.x, 0, p.z, jogador.yaw + PI).mostra(true); K.medo = 0; K.sk.visible = true; K.kim.humor(0); { const a = jogador.yaw, bx = p.x + Math.sin(a) * .24, bz = p.z + Math.cos(a) * .24, sx = Math.cos(a), sz = -Math.sin(a); plano((t) => [[bx + Math.sin(a) * (1.2 - t * .05) + sx * .5, 1.62, bz + Math.cos(a) * (1.2 - t * .05) + sz * .5], [bx, 1.32, bz]], 40); }
  if (n > 1) { await d.espera(.5); d.anima(.6, (k) => { K.aba = mix(.3, .5, k); }).catch(() => { }); for (const b of B.bichos) { b.fixo = null; b.sai(1); } await d.espera(.8); B.bichos[0].miau(); d.depois(.5, () => B.bichos[1].miau()); await d.falar([['gato', TC.miau]]); } else { await d.espera(.9); d.anima(.7, (k) => { K.aba = mix(.06, .42, k); }).catch(() => { }); audio.sfx('pano', null, { v: .05 }); await d.espera(.4); B.bichos[0].fixo = null; B.bichos[0].sai(1); await d.espera(1.9); }
  plano(null); K.mostra(false); engine.ajustaFov(68); jogador.modo = 'parado'; bois.bichos.forEach((b) => { b.on = false; }); await d.espera(.3); await d.olharPara([0, 2.4, -40], 1.5); await d.espera(.4);
}
// poeira que sobe quando a boiada bate
export function poeira(w, d, { x = 0, z = 0, dir = -1, k: tam = 1 } = {}) { const L = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 0), new THREE.MeshBasicMaterial({ color: 0xd8b48c, transparent: true, opacity: 0, depthWrite: false })); m.position.set(x + (i * .85 - 3.4) * tam, .5 + (i % 3) * .7 * tam, z - .2); w.scene.add(m); return m; }); d.anima(3.2, (k, r) => { L.forEach((m, i) => { m.position.z = z - .2 + dir * r * (1.1 + i % 4 * .4); m.position.y += .004; m.scale.setScalar((.6 + r * 2.6) * tam); m.material.opacity = .34 * tam * Math.sin(Math.min(1, r * 1.2) * PI); m.rotation.y = r * 2 + i; }); if (r >= 1) for (const m of L) w.scene.remove(m); }).catch(() => { }); }
