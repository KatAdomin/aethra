// CAPÍTULO 1, FINAL — dentro da construção: atravessar em silêncio atrás dos gatos, subir a escada e descansar no segundo andar.
import { THREE, clamp, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { ANDAR, CAMA, criarCeleiro, ESCADA, PORTA, TRILHO, VELA } from '../world/celeiro.js';
import { criarBolsa, Gato } from '../world/gatos.js';
import { criarAPe } from '../world/viajante.js';
import * as M from '../world/moveis.js';
import { CELEIRO as T, COISAS_SOTAO, FAZENDA as TZ, SOTAO as TS, TAREFASF } from '../content/fazenda.js';
import { braco, comentarios, olhos, percurso } from './comum.js';
import { altura, depoisDaCidade, filma, nGatos } from './v0_comum.js';
const PATA = '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="currentColor"><ellipse cx="24" cy="31" rx="9" ry="7.5"/><ellipse cx="11.5" cy="22" rx="3.6" ry="5"/><ellipse cx="19.5" cy="14.5" rx="3.6" ry="5.2"/><ellipse cx="28.5" cy="14.5" rx="3.6" ry="5.2"/><ellipse cx="36.5" cy="22" rx="3.6" ry="5"/></g></svg>';
const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z), kim = (t, ex) => [['kim', t, ex]], CAM = () => engine.cam.position;

// o mesmo lugar serve às duas cenas: embaixo e em cima
function celeiroMundo(d) {
  const n = nGatos(); if (!save.dados.rumo) save.rumo('seguir'); depoisDaCidade(); ui.skate(null); ui.marcos([]); ui.crono(null); let w = d.w; const veio = !!(d.antes === 'celeiro' && w?.interior && engine.mundo === w);
  if (!veio) { ui.preto(d.pretoV = 1); w = d.mundo(criarCeleiro()); w.gatos = n; w.bm = braco(w, {}); w.soltos = Array.from({ length: n }, (_, i) => new Gato(w, { filhote: i === 1 })); for (const g of w.soltos) g.mostra(false); comentarios(d, w, COISAS_SOTAO); audio.ambiente({ sala: .6, vento: .12 }); w.sono = audio.laco('dormem', { v: .34, lp: 900, entra: 2 }); }
  entrada.aoSkate = () => { if (d.livre) d.comentar(TZ.semSkate).catch(() => { }); }; return w;
}
export const pula = async (d, g, de, ate, alto = .22) => { g.k = 14; await d.anima(.42, (k, r) => { g.p.set(mix(de[0], ate[0], r), mix(de[1], ate[1], r) + Math.sin(r * PI) * alto, mix(de[2], ate[2], r)); }); g.k = 8; };
// saem da bolsa e caem no chão à frente do Kim
export function descem(d, w) { const p = jogador.p, s = -Math.sin(jogador.yaw), c = -Math.cos(jogador.yaw); audio.sfx('pano', null, { v: .06 }); return Promise.all(w.soltos.map(async (g, i) => { await d.espera(i * .4 + .01); const l = i ? .42 : w.gatos > 1 ? -.42 : -.3, de = [p.x - c * l * 1.3, p.y + 1, p.z + s * l * 1.3], ate = [p.x - c * l + s * 1.35, p.y, p.z + s * l + c * 1.35]; g.em(de[0], de[1], de[2], jogador.yaw + PI).por('pe').mostra(true).luz().realce(p.y > 1 ? 1.35 : 2.1); await pula(d, g, de, ate); audio.sfx('tapa', g.p.toArray(), { v: .03 }); g.vira(p.x, p.z).por('senta').olhar(CAM); })); }
// voltam pelo lado dele, para dentro da bolsa nas costas
export async function sobem(d, w) { const p = jogador.p; for (const g of w.soltos) { const s = Math.sin(jogador.yaw), c = Math.cos(jogador.yaw), a = [p.x + c * .5 - s * .15, p.z - s * .5 - c * .15]; g.olhar(null); await g.ir([a], 1.6, { piso: () => p.y }); audio.sfx('pano', null, { v: .05 }); await pula(d, g, [a[0], p.y, a[1]], [p.x + s * .3, p.y + 1.15, p.z + c * .3], .1); g.mostra(false); jogador.roll = .02; d.anima(.35, (k) => { jogador.roll = .02 * (1 - k); }).catch(() => { }); } }

// ---------- 7. O INTERIOR ----------
export async function celeiro(d) {
  ui.tarefas('', null); const w = celeiroMundo(d), n = w.gatos, p = jogador.p, plano = filma(d), E = ESCADA; audio.musica(null, 1);
  jogador.colocar(PORTA[0] - 1.2, 0, PORTA[1], PI / 2, -.05); jogador.modo = 'parado'; const g0 = w.grade; w.grade = { ...g0, expo: g0.expo * .5 }; await d.espera(.7);
  // os olhos se acostumam com o escuro
  d.clarear(2.6).catch(() => { }); d.anima(5.5, (k) => { w.grade = { ...g0, expo: g0.expo * mix(.5, 1, k) }; }).catch(() => { }); await d.espera(1.6); await d.olharPara([6, 1, 4], 1.5); await d.espera(.6); await d.olharPara([4, .9, 13], 1.4); await d.espera(.4);
  plano((t) => [[9.5 - t * .95, 2.9, 11.5 - t * 1.5], [-2 - t * .6, .8, -6 - t * .7]], 52); await d.espera(4.6); plano((t) => [[-1.2, 1.5, -8.6 - t * .16], [-6, 2, -15]], 48); await d.espera(2.6); plano(null); engine.ajustaFov(68); jogador.colocar(PORTA[0] - 1.2, 0, PORTA[1], PI / 2, -.12); jogador.modo = 'parado'; const mis = new Missoes(TAREFASF.silencio.titulo, TAREFASF.silencio.itens); await d.espera(1);
  if (n > 1) { await descem(d, w); await d.olharPara([p.x - 1.5, .3, p.z], .7); await d.espera(.7); await d.falar(kim(T.valeu)); }
  else { // a bolsa se mexe sozinha
    for (let i = 0; i < 2; i++) { audio.sfx('pano', null, { v: .1 }); await d.anima(.6, (k) => { jogador.roll = Math.sin(k * 25) * .012 * (1 - k); jogador.tremor = .003 * (1 - k); }); jogador.tremor = 0; await d.espera(.35); } await d.falar(kim(T.hm)); await descem(d, w); await d.olharPara([w.soltos[0].p.x, .25, w.soltos[0].p.z], .6); await d.espera(.4); w.soltos[0].miau(); await d.falar([['gato', 'Miau!']]); w.soltos[0].olhar(null).seguir([TRILHO[1]], .8, { piso: () => 0 }); await d.falar(kim(T.tempo)); await d.espera(.5); await d.falar(kim(T.valeu1)); }
  jogador.colocar(p.x, 0, p.z, jogador.yaw, jogador.pitch); d.controle(true); ui.legenda(T.aprender); d.depois(6, () => ui.legenda(null));
  w.interagir({ id: 'saida', pos: [PORTA[0] - .1, 1.1, PORTA[1]], tam: .5, raio: 1.7, rotulo: 'Olhar', acao: async () => { await d.comentar(T.volta); } });
  barulho(d, w);
  // os gatos vão na frente pelo caminho livre e esperam
  const G = guiam(d, w, TRILHO);
  const F = TRILHO[TRILHO.length - 1], calmo = () => !w.acordados.length, trava = w.bloqueio(E.x0 - .4, 0, E.z - .9, E.x0 + .12, 1.6, E.z + .85); w.trava = trava; let avisou = 0;
  await d.ate((dt) => { avisou -= dt; const l = Math.hypot(p.x - F[0], p.z - F[1]) < 1.7 || Math.hypot(p.x - E.x0, p.z - E.z) < 1.4; if (l && !calmo() && avisou <= 0 && d.livre && !d._av) { avisou = 9; d.comentar(T.acordado).catch(() => { }); } return l && calmo() && d.livre && !d._us; });
  // perto da escada eles voltam para a bolsa
  G.on = false; d.controle(false); for (const g of w.soltos) { g.cam = null; if (Math.hypot(g.p.x - p.x, g.p.z - p.z) > 4) g.em(F[0] + .4, 0, F[1] + .6, PI); } await d.espera(.2); await d.olharPara([w.soltos[0].p.x, .3, w.soltos[0].p.z], .5); await sobem(d, w); trava.off = true; await d.olharPara([E.x1 + 2, 2.6, E.z], .8); d.controle(true);
  await d.ate(() => p.y > ANDAR - .12 && d.livre && !d._us); w.ouve = false; ui.ruido(null); mis.concluir('subir'); await d.espera(.7); ui.tarefas('', null); d.controle(false);
}

// os gatos vão na frente por uma lista de pontos e esperam em cada um. A patinha só aparece quando eles já estão longe
export function guiam(d, w, R, { perto = 2.7 } = {}) {
  const p = jogador.p, n = w.soltos.length, G = { on: true }, adiante = (k) => k < R.length && Math.hypot(p.x - R[k][0], p.z - R[k][1]) < Math.hypot(R[k][0] - R[k - 1][0], R[k][1] - R[k - 1][1]) * .75; // quem passou na frente deles não espera
  w.soltos.forEach((g, i) => { const lado = n > 1 ? (i ? .3 : -.3) : 0; (async () => { for (let k = 1; k < R.length; k++) { const [x, z] = R[k], [a, b] = R[k - 1], L = Math.hypot(x - a, z - b), q = [x + (z - b) / L * lado, z - (x - a) / L * lado]; if (k > 1) await d.ate(() => !G.on || Math.hypot(p.x - g.p.x, p.z - g.p.z) < perto + i * .5 || adiante(k)); if (!G.on) return; g.olhar(null); await g.ir([q], 1.5 + i * .12, { piso: () => 0 }); if (!G.on) return; g.por('senta').vira(p.x, p.z).olhar(CAM); } })().catch(() => { }); });
  const mp = V3(); d.processo(() => { const g = w.soltos[0], l = Math.hypot(g.p.x - p.x, g.p.z - p.z); mp.set(g.p.x, .62, g.p.z); ui.marcos(G.on && d.livre && l > 2 ? [{ p: mp, txt: '', icone: PATA }] : []); return !G.on; }).catch(() => { }); return G;
}

// barulho: andar aumenta aos poucos, correr muito mais, parar abaixa. No limite, ou encostando, alguém acorda e só dorme de novo no silêncio
// quem = lista dos que dormem por perto; palha = onde o chão é macio; aoAcordar(bicho) = a cena reage; vale = onde a regra se aplica
export function barulho(d, w, { quem = () => w.dormindo, palha = w.palha, aoAcordar = null, vale = () => true } = {}) {
  const p = jogador.p; let r = 0, yA = jogador.yaw, mexe = 0; w.ouve = true; w.acordados = []; Object.defineProperty(w, 'ruido', { get: () => r, set: (v) => { r = v; }, configurable: true });
  const acorda = (b) => { if (b.desperto > 0) return; b.desperto = 7; w.acordados.push(b); b.reb.muda(b, 'deita'); b.olha = () => CAM(); b.susto = .5; b.reb.fala(b); aoAcordar?.(b); audio.sfx('pano', [b.p.x, .5, b.p.z], { v: .12 }); if (w.acordados.length < 3) { let v = null, m = 4; for (const o of quem()) { const l = Math.hypot(o.p.x - b.p.x, o.p.z - b.p.z); if (o !== b && l < m) { m = l; v = o; } } if (v) d.depois(.8, () => { v.susto = .4; v.boca = .5; }); } };
  d.processo((dt) => {
    if (!w.ouve) return true; const v = Math.hypot(jogador.vel.x, jogador.vel.z), anda = d.livre && jogador.modo === 'livre' && v > .35; let dy = Math.abs(Math.atan2(Math.sin(jogador.yaw - yA), Math.cos(jogador.yaw - yA))) / Math.max(dt, .001); yA = jogador.yaw; let mel = null, m = 1e9, toca = null; const L = vale() ? quem() : []; for (const o of L) for (const [x, z, R] of o.corpo) { const l = Math.hypot(p.x - x, p.z - z) - R * .86 - .24; if (l < m) { m = l; mel = o; } if (l < .07 && p.y < 1) toca = o; }
    if (d.livre && L.length) { if (anda) r += (p.y < .2 && palha(p.x, p.z) ? .062 : .12) * (v > 2.7 ? 4.2 : v / 2.15) * (m < .9 ? 1.45 : 1) * dt; else r -= .34 * dt; if (dy > 3.4 && m < 4) r += Math.min(.5, (dy - 3.4) * .07) * dt; } else r -= .3 * dt; r = clamp(r, 0, 1);
    mexe -= dt; if (r > .72 && mexe < 0 && mel) { mexe = 1.3 + Math.random(); mel.susto = .35; mel.boca = .4; audio.sfx('pano', [mel.p.x, .4, mel.p.z], { v: .06 }); } if (toca && anda) { if (!(toca.desperto > 0)) { r = Math.max(r, .7); acorda(toca); } } else if (r >= 1 && mel) { const q = [...L].filter((o) => !(o.desperto > 0)).sort((a, b) => Math.hypot(a.p.x - p.x, a.p.z - p.z) - Math.hypot(b.p.x - p.x, b.p.z - p.z))[0]; if (q) acorda(q); r = .66; }
    for (const o of [...w.acordados]) { o.desperto -= dt * (r < .35 ? 1.25 : r > .6 ? -.4 : .35); o.desperto = Math.min(o.desperto, 8); if (o.desperto <= 0) { o.olha = null; o.reb.muda(o, o.jeito); w.acordados.splice(w.acordados.indexOf(o), 1); } } w.sono?.vol(w.acordados.length ? .16 : .34, 1.5); ui.ruido(d.livre && (r > .04 || w.acordados.length) ? r : null, w.acordados.length > 0);
  }).catch(() => { });
}

// ---------- 8. O SEGUNDO ANDAR ---------- e 9. o fim do capítulo
export async function sotao(d) {
  ui.tarefas('', null); const w = celeiroMundo(d), n = w.gatos, p = jogador.p, plano = filma(d), Y = ANDAR, y = () => Y, veio = d.antes === 'celeiro', [cx, cz] = CAMA, bm = w.bm; w.ouve = false; ui.ruido(null); w.sono?.vol(.07, 2); d.controle(false);
  if (!veio) { jogador.colocar(-11.4, Y, -13.4, PI, -.05); d.clarear(1.8).catch(() => { }); } audio.nivel('vento', .3); jogador.modo = 'parado'; await percurso(d, [[-11.4, -12.6]], 1.4, { vira: false }); jogador.modo = 'parado'; await d.olharPara([VELA[0], Y + .6, VELA[1]], 1); await d.espera(.6);
  // os gatos vão direto para a luz
  await descem(d, w); await d.espera(.4); const L = [[VELA[0] + .98, VELA[1] + .1, -1.5], [VELA[0] + .7, VELA[1] + .72, -2.2]]; w.soltos.forEach((g, i) => { g.olhar(null).seguir([[VELA[0] + 1.4, VELA[1] - .9 + i * .2], [L[i][0], L[i][1]]], .95 - i * .12, { piso: y, fim: () => { g.quer = L[i][2]; d.depois(.7, () => { g.k = 2.4; g.por('deita'); }); d.depois(4, () => { g.dorme = true; }); } }); }); await d.espera(1.4);
  const roda = async (s, ...pts) => { for (const q of pts) await d.olharPara(q, s); }; await roda(1.5, [-4, Y + 1.8, -5], [.6, Y + 1, -9]); await d.espera(.4); await d.olharPara([-10, Y + 1, -5], 1.6); await d.falar(kim(TS.abandonado)); await d.espera(.3); await d.olharPara([cx, Y + .5, cz], 1.4); await d.espera(.7); await d.falar(kim(TS.descansada)); audio.musica('dormir', 3);
  jogador.colocar(p.x, Y, p.z, jogador.yaw, jogador.pitch); d.controle(true); let foi = false; w.interagir({ id: 'cama', pos: [cx, Y + .6, cz + .1], tam: 1, raio: 2.3, rotulo: 'Deitar', obj: true, ativo: () => !foi, acao: async () => { foi = true; } }); w.interagir({ id: 'descer', pos: [ESCADA.x1 + .4, Y + .2, ESCADA.z], tam: .6, raio: 1.6, rotulo: 'Olhar', ativo: () => !foi, acao: async () => { await d.comentar(T.volta); } }); w.bloqueio(ESCADA.x1 - .3, Y - 1, -16, ESCADA.x1 - .12, Y + 1.5, -14.05);
  await d.ate(() => foi); d.controle(false);
  // tira a bolsa, depois a guitarra e o skate: tudo perto da perna quebrada
  const px = cx - .95, pz = cz + 1.0; await percurso(d, [...(p.x > cx + .3 ? [[cx + .9, cz + 1.9]] : []), [px - .25, pz + 1.05]], 1.5, { vira: true }); jogador.modo = 'parado'; await d.olharPara([px + .1, Y + .15, pz], .7); const B = criarBolsa(w, { gatos: 0 }).luz(px, Y + .6, pz, .2).g, G = w.movel([0, 0, 0], M.guitarra), S = w.movel([0, 0, 0], M.skate); for (const o of [G, S]) w.clarear(o, px, Y + .6, pz, .2); for (const o of [B, G, S]) o.visible = false; const cam = engine.cam;
  const poe = async (g, de, rd, ate, ra, som, h = 1.05) => { cam.add(g); g.visible = true; g.position.set(...de); g.rotation.set(...rd); cam.updateMatrixWorld(); w.scene.attach(g); const a = g.position.clone(), qa = g.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(...ra, 'YXZ')); audio.sfx('pano', null, { v: .08 }); bm.por([.34, -.5, -.25], [.2, .1, 0]); bm.ir(d, .8, [.16, -.32, -.5], [-.1, .1, -.2]).catch(() => { }); altura(d, h, .85).catch(() => { }); await d.anima(1.05, (k) => { g.position.lerpVectors(a, V3(...ate), k); g.position.y += Math.sin(k * PI) * .1; g.quaternion.slerpQuaternions(qa, q1, k); }); audio.sfx(som, ate, { v: .1 }); bm.ir(d, .35, [.34, -.55, -.25], [.2, .1, 0]).then(() => bm.some(), () => { }); await altura(d, 1.52, .55); };
  await poe(B, [.7, -.45, .1], [0, -1.2, 0], [px - .08, Y + .005, pz - .1], [0, .35, 0], 'pega'); audio.corda(50, .06); await poe(G, [-.65, -.7, .1], [0, 1.2, 0], [px + .28, Y + .02, pz + .32], [-.24, .5, 0], 'soquinho'); await poe(S, [.7, -.4, .1], [0, 0, 1.2], [px - .5, Y + .005, pz + .28], [0, .7, 0], 'pega', .95);
  // deita com cuidado: senta na beira, vira e encosta a cabeça
  await d.espera(.3); await percurso(d, [[px + .12, cz - .1 + 1.3], [cx - .95, cz + .1]], 1.1, { vira: true }); jogador.modo = 'parado'; await d.olharPara([cx, Y + .55, cz], .7); jogador.cutscene(); const quat = (a, b) => { const m = new THREE.Matrix4().lookAt(V3(...a), V3(...b), V3(0, 1, 0)); return new THREE.Quaternion().setFromRotationMatrix(m); }, vai = async (s, a, b) => { const x = cam.position.clone(), q = cam.quaternion.clone(), z = quat(a, b); await d.anima(s, (k) => { cam.position.lerpVectors(x, V3(...a), k); cam.quaternion.slerpQuaternions(q, z, k); }); };
  await vai(1.3, [cx - .35, Y + 1.28, cz], [cx - 3, Y + .9, cz + .3]); audio.sfx('rangido', [cx, Y + .3, cz], { v: .02 }); await d.espera(.5); await vai(1.9, [cx - .1, Y + .84, cz - .72], [cx - 3.2, Y + 1.7, cz + .8]); audio.sfx('lencol', null, { v: .05 }); await d.espera(.6); await vai(1.6, [cx - .1, Y + .8, cz - .72], [VELA[0], Y + .35, VELA[1]]); d.anima(1.6, (k) => engine.ajustaFov(mix(68, 50, k))).catch(() => { }); await d.espera(1.8); await olhos(d, 0, .55, 1.3); await olhos(d, .55, .3, .6); await olhos(d, .3, 1, 1.7); await d.espera(.7);
  // de fora: Kim dormindo, as coisas dele no chão, os gatos perto da vela
  const K = criarAPe(w, { gatos: 0 }), k = K.kim; K.bolsa.g.visible = false; K.em(cx, Y, cz, 0).mostra(true); k.root.rotation.z = w.incCama; k.por('deitado', { h: .6, lado: .95, dobra: .5, dormindo: true, hz: .02 }); k.primeira = true; k.humor(-.15); w.iluminar(k); w.kim = k; const u = k.mat.userData.u; u.uAo.value = Math.max(u.uAo.value, .8); u.uBk.value.addScalar(.09); engine.lid = 0; ui.preto(d.pretoV = 1); for (const g of w.soltos) { g.cam = null; } w.soltos.forEach((g, i) => { g.em(L[i][0], Y, L[i][1], L[i][2]).por('deita'); g.dorme = true; });
  plano((t) => { const e = clamp(t / 17), q = e * e * (3 - 2 * e); return [[mix(cx - 2.1, cx + 1.5, q), mix(Y + 1.35, Y + 2.2, q), mix(cz + 1.5, cz + 4.0, q)], [mix(cx - .2, cx - 3.0, q), mix(Y + .62, Y + .55, q), mix(cz - .4, cz - .1, q)]]; }, 44); await d.clarear(2.6); await d.espera(8.2); await d.escurecer(.8); /* e, por último, eles do lado da vela, com ele dormindo lá no fundo */ for (const g of w.soltos) g.luz().realce(1.15); plano((t) => [[VELA[0] - 1.25 - t * .035, Y + .98 + t * .03, VELA[1] + 2.25 + t * .06], [VELA[0] + 1.7, Y + .42, VELA[1] - .1]], 42); await d.clarear(1); await d.espera(3.4); await d.escurecer(7); w.sono?.parar(3); audio.ambiente({ sala: .2 }); await d.espera(4.5); plano(null);
}
