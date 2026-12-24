// PEÇAS DO CAPÍTULO 2 — os dois lugares (dentro da construção e a fazenda), a cama, as coisas do Kim, as chaves e o que acontece quando ele é pego.
import { THREE, clamp, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { ANDAR, CAMA, criarCeleiro, ESCADA as DEGRAUS } from '../world/celeiro.js';
import { criarFazenda } from '../world/fazenda.js';
import { criarAPe } from '../world/viajante.js';
import { criarBolsa, Gato } from '../world/gatos.js';
import { criarFazendeiro } from '../world/pessoas.js';
import * as M from '../world/moveis.js';
import { COISAS_SOTAO, FAZENDA as TZ } from '../content/fazenda.js';
import { FAZENDEIRO2 as TF, VIVEIROS as TV } from '../content/fuga.js';
import { braco, comentarios } from './comum.js';
import { altura, depoisDaCidade, nGatos } from './v0_comum.js';
import { cuidaPortoes } from './vigia.js';
export const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z), CAM = () => engine.cam.position, kim = (t, ex) => [['kim', t, ex]], gato = (t) => [['gato', t]], faz = (t, ex) => [['fazendeiro', t, ex]];
export const um = (L, n) => L[n > 1 ? 1 : 0]; // texto para um gato ou para dois
export const marca = (m) => save.marcar(m, [jogador.p.x, jogador.p.y, jogador.p.z, jogador.yaw]);
export const Y = ANDAR, [CX, CZ] = CAMA, COLCHAO = Y + .585, SAIDA = [15.3, -58]; // SAIDA = do lado de fora da portinha
const comum = () => { if (!save.dados.rumo) save.rumo('seguir'); depoisDaCidade(); ui.skate(null); ui.marcos([]); ui.crono(null); ui.alerta(0); };
const pessoal = (d, w, n) => { w.gatos = n; w.bm = braco(w, {}); w.be = braco(w, { lado: -1 }); w.soltos = Array.from({ length: n }, (_, i) => new Gato(w, { filhote: i === 1 })); for (const g of w.soltos) g.mostra(false); w.K = criarAPe(w, { gatos: n }); w.K.mostra(false); w.K.kim.primeira = true; };
const semSkate = (d) => { entrada.aoSkate = () => { if (d.livre) d.comentar(TZ.semSkate).catch(() => { }); }; };

export function dentro(d, hora) {
  comum(); const n = nGatos(); let w = d.w; const veio = !!(d.antes && w?.interior && w.hora === hora && engine.mundo === w);
  if (!veio) { ui.preto(d.pretoV = 1); w = d.mundo(criarCeleiro({ hora, vazio: hora === 'noite' })); pessoal(d, w, n); comentarios(d, w, COISAS_SOTAO); audio.ambiente(hora === 'noite' ? { sala: .5, vento: .18, grilos: .3 } : { sala: .5, vento: .12, passaros: .25 }); if (hora !== 'noite') w.sono = audio.laco('dormem', { v: .1, lp: 900, entra: 2 }); }
  w.veio = veio; w.ouve = false; ui.ruido(null); semSkate(d); return w;
}
export function fora(d, hora, { escada = false } = {}) {
  comum(); const n = nGatos(); let w = d.w; const veio = !!(d.antes && w?.cap2 && w.hora === hora && engine.mundo === w);
  if (!veio) {
    ui.preto(d.pretoV = 1); w = d.mundo(criarFazenda({ cap2: true, hora })); pessoal(d, w, n); cuidaPortoes(w); audio.ambiente(hora === 'noite' ? { vento: .35, folhas: .15, grilos: .6 } : { vento: .4, folhas: .2, passaros: .6 });
    const F = w.F = w.personagem(criarFazendeiro(), 0, 0, -6, 0); F.fantasma = true; F.root.visible = false; w.resmungo = audio.laco('resmungo', { v: 0, lp: 1500, ref: 4, pos: [0, 1.5, -6], entra: .1 }); w.resm = 0; const cp = V3(); w.up.push(() => { if (!F.root.visible) return w.resmungo.vol(0, .3); F.posCabeca(cp); w.resmungo.pos(cp.x, cp.y, cp.z); w.resmungo.vol(F.falando ? 0 : w.resm, .3); });
    for (const c of w.cadeados) w.interagir({ id: c.id, pos: c.pos, tam: .35, raio: 2, rotulo: 'Abrir', ativo: () => !!w.viveirosOk && !w.portoes[c.c.id].aberto, acao: () => destranca(d, w, c) });
  }
  d.quem.fazendeiro = w.F; w.veio = veio; w.ouve = false; ui.ruido(null); if (escada) w.escada.monta(5); w.limite = [-57.5, -119.5, 57.5, -.75]; semSkate(d); return w;
}

// ---------- o molho de chaves ---------- argola com chaves e etiquetas; c = tamanho
export const chaveiro = (w) => w.movel([0, 0, 0], (b) => { const n = 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283, e = (i + 1) / n * 6.283; b.tubo([[Math.sin(a) * .035, Math.cos(a) * .035, 0], [Math.sin(e) * .035, Math.cos(e) * .035, 0]], .004, 0xa8a49c, 4); } for (const [x, c, t] of [[-.02, 0xc9a94c, 0xd9cfb4], [.0, 0xb8b4ac, 0x9a5146], [.022, 0xb0885a, 0x6a8890]]) { b.box(x, -.115, x * .4, .009, .08, .004, c, { rz: x * 9 }); b.box(x + .008, -.115, x * .4, .014, .009, .004, c, { rz: x * 9 }); b.cyl(x, -.04, x * .4 - .003, .014, .014, .006, 7, c, { axis: 'z' }); b.box(x * 2.4, -.1, .012 + x * .3, .026, .045, .003, t, { rz: x * 14 }); } }, { sombra: false, seed: 5 });
async function destranca(d, w, c) {
  if (!save.leva('chaves')) { d.controle(false); await d.olharPara(c.pos, .35); w.bm.por([.32, -.5, -.25], [.2, .1, 0]); await w.bm.ir(d, .3, [.08, -.22, -.5], [-.1, .15, 0]); audio.sfx('trancada', c.pos, { v: .12 }); w.bm.ir(d, .3, [.32, -.5, -.25], [.2, .1, 0]).then(() => w.bm.some(), () => { }); d.controle(true); await d.comentar(TV.trancado); w.semChave = true; return; }
  const m = w.chaveM ||= chaveiro(w), bm = w.bm; d.controle(false); bm.add(m); m.position.set(0, -.045, -.1); m.rotation.set(.3, 0, 0); m.visible = true; bm.por([.32, -.5, -.25], [.2, .1, 0]); d.olharPara(c.pos, .4).catch(() => { }); audio.sfx('chaves', null, { v: .03 }); await bm.ir(d, .4, [.08, -.2, -.44], [-.05, .15, 0]); audio.sfx('cadeado', c.pos, { v: .16 }); await bm.ir(d, .22, [.07, -.2, -.5], [-.05, .15, .7]); await d.espera(.12); w.portoes[c.c.id].abre(); audio.sfx('rangido', c.pos, { v: .07 }); bm.ir(d, .35, [.32, -.55, -.25], [.2, .1, 0]).then(() => { bm.some(); m.visible = false; }, () => { }); d.controle(true); w.aoAbrir?.(c.c.id);
}

// ---------- a cama e as coisas no chão ----------
const PX = CX - .95, PZ = CZ + 1;
export function coisasNoChao(w) {
  if (!w.coisas) { const B = criarBolsa(w, { gatos: 0 }).luz(PX, Y + .6, PZ, .2), G = w.movel([0, 0, 0], M.guitarra), S = w.movel([0, 0, 0], M.skate); for (const o of [G, S]) w.clarear(o, PX, Y + .6, PZ, .2); w.coisas = { B: B.g, bolsa: B, G, S }; }
  const { B, G, S } = w.coisas, poe = (o, p, r) => { w.scene.attach(o); o.visible = true; o.rotation.order = 'YXZ'; o.position.set(...p); o.rotation.set(...r); }; poe(B, [PX - .08, Y + .005, PZ - .1], [0, .35, 0]); poe(G, [PX + .28, Y + .02, PZ + .32], [-.24, .5, 0]); poe(S, [PX - .5, Y + .005, PZ + .28], [0, .7, 0]); return w.coisas;
}
// Kim deitado, visto de fora, com a luz da vela
export function deitado(w, { dormindo = true } = {}) { const K = w.K, k = K.kim; K.bolsa.g.visible = false; K.guit.visible = K.sk.visible = false; K.em(CX, Y, CZ, 0).mostra(true); k.root.rotation.z = w.incCama; k.por('deitado', { h: .6, lado: .95, dobra: .5, dormindo, hz: .02 }); k.primeira = true; k.humor(-.1); k.olhar(null); w.iluminar(k); const u = k.mat.userData.u; u.uAo.value = Math.max(u.uAo.value, .8); u.uBk.value.addScalar(.15); return k; }
export function vestido(w, on = true) { const K = w.K; K.bolsa.g.visible = on; K.guit.visible = K.sk.visible = on; K.kim.root.rotation.z = 0; }
// sentado na beira da cama, de frente para a vela
export function sentaNaCama(w, { maos = 'colo', z = CZ - .1 } = {}) { const K = w.K, k = K.kim; vestido(w, false); K.em(CX - .32, Y, z, -PI / 2).mostra(true); k.por('sentado', { h: .6, maos }); k.humor(0); w.iluminar(k); const u = k.mat.userData.u; u.uAo.value = Math.max(u.uAo.value, .8); u.uBk.value.addScalar(.07); return k; }
// pega bolsa, guitarra e skate do chão, um de cada vez
export async function pegaCoisas(d, w) {
  const { B, G, S } = coisasNoChao(w), bm = w.bm, cam = engine.cam; await d.olharPara([PX, Y + .15, PZ], .6); await altura(d, 1.08, .55); for (const [o, som, para] of [[B, 'pano', [.75, -.35, .1]], [G, null, [-.75, -.55, .1]], [S, 'skate', [.75, -.45, .1]]]) { const q = naCam(o.position.x, o.position.y + .2, o.position.z); bm.por([.34, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .24, [q[0], q[1] + .05, q[2] + .14], [-.3, .1, 0]); if (som) audio.sfx(som, null, { v: .12 }); else audio.corda(50, .05); cam.updateMatrixWorld(); cam.attach(o); const a = o.position.clone(), z = V3(...para); bm.ir(d, .34, [.34, -.55, -.2], [.2, .1, 0]).catch(() => { }); await d.anima(.4, (k) => { o.position.lerpVectors(a, z, k); }); cam.remove(o); w.scene.add(o); o.visible = false; } bm.some(); await altura(d, 1.52, .45);
}
export const naCam = (x, y, z) => { const c = engine.cam; c.updateMatrixWorld(); return c.worldToLocal(V3(x, y, z)).toArray(); };
// carinho na cabeça de cada gato, com a mão do Kim
export async function afaga(d, w, L, { vezes = 2 } = {}) {
  const bm = w.bm, ron = audio.laco('ronrom', { v: .3, lp: 900, entra: .5 }); bm.por([.32, -.45, -.25], [.2, .1, 0]);
  for (const g of L) { const h = V3(); g.cab.getWorldPosition(h); await d.olharPara([h.x, h.y + .03, h.z], .5); const q = naCam(h.x, h.y + (g.filhote ? .05 : .07), h.z); g.olhar(null); g.dorme = false; g.feliz = true; await bm.ir(d, .4, [q[0] + .02, q[1], q[2] + .17], [.35, .12, 0]); for (let i = 0; i < vezes; i++) { g.oy = -.012; g.pisca = -.02; await bm.ir(d, .26, [q[0] + .02, q[1] - .025, q[2] + .11], [.25, .12, 0]); g.oy = 0; await bm.ir(d, .3, [q[0] + .02, q[1], q[2] + .18], [.38, .12, 0]); } g.olhar(CAM); }
  bm.ir(d, .4, [.32, -.5, -.25], [.2, .1, 0]).then(() => bm.some(), () => { }); ron.parar(1.2); await d.espera(.3);
}
// estrelinhas girando em volta da cabeça de alguém. onde() devolve o ponto
export function estrelas(d, w, onde, { R = .1, tam = .02, s = 3 } = {}) {
  const L = Array.from({ length: 4 }, () => { const m = w.movel([0, 0, 0], (b) => { for (let i = 0; i < 5; i++) b.box(0, 0, 0, tam * .72, tam * 1.5, tam * .5, 0xffd75e, { rz: i / 5 * 6.283, top: [.08, .6], j: .04 }); b.blob(0, 0, 0, tam * .5, tam * .5, tam * .32, 0xffe78a, { det: 0 }); }, { luz: true }); m.visible = false; return m; }), o = { on: true }; let t = 0; const p = V3();
  d.processo((dt) => { t += dt; const k = clamp(t * 4) * clamp((s - t) * 3), fim = t >= s || !o.on; p.copy(onde()); L.forEach((m, i) => { const a = t * 4.6 + i * PI / 2; m.visible = !fim; m.position.set(p.x + Math.sin(a) * R, p.y + Math.sin(t * 6 + i * 2) * R * .16, p.z + Math.cos(a) * R); m.rotation.set(0, a, t * 3 + i); m.scale.setScalar(Math.max(.01, k)); }); return fim; }).catch(() => { for (const m of L) m.visible = false; }); return o;
}
// um gato salta de um lugar para outro
export const salta = async (d, g, ate, { alto = .3, s = .42, vira = true } = {}) => { const a = g.p.clone(); g.cam = null; g.por('pe'); if (vira && Math.hypot(ate[0] - a.x, ate[2] - a.z) > .05) { g.quer = null; g.g.rotation.y = Math.atan2(ate[0] - a.x, ate[2] - a.z); } g.k = 14; audio.sfx('pano', a.toArray(), { v: .03 }); await d.anima(s, (k, r) => { g.p.set(mix(a.x, ate[0], r), mix(a.y, ate[1], r) + Math.sin(r * PI) * alto, mix(a.z, ate[2], r)); }); g.k = 8; audio.sfx('tapa', g.p.toArray(), { v: .04 }); };
// de cima para baixo, na frente do Kim. fim = onde cada um espera no andar de baixo
export const gatosDescem = (d, w, vivo = () => true) => Promise.all(w.soltos.map(async (c, i) => { c.olhar(null); if (c.p.y > Y + .2) await salta(d, c, [CX - 1.1, Y, CZ + .3 + i * .5]); if (c.p.y > 1) { await c.ir([[CX - 1.6, CZ + 1.6], [-10.9, -8.2], [-11.4, -14.4 + i * .3], [DEGRAUS.x1, DEGRAUS.z + i * .3]], 2.1, { piso: () => Y }); await c.ir([[DEGRAUS.x0 + .3, DEGRAUS.z + i * .3]], 1.7, { piso: (x) => clamp((DEGRAUS.x0 - x) / (DEGRAUS.x0 - DEGRAUS.x1)) * Y + .03 }); if (!vivo()) return; await c.ir([[-1.9 + i * .3, -13.4 + i * .5]], 1.6, { piso: () => 0 }); } c.por('senta').olhar(CAM); }));
// sentado na cama de uma vez, a partir de deitado
export async function sentaDepressa(d, w, s = .5) { const k = w.K.kim, r = k.root, u = k.mat.userData.u, a = [r.position.x, r.position.z, r.rotation.y, r.rotation.z], b = [CX - .32, CZ - .1, -PI / 2, 0]; k.por('sentado', { h: .6, maos: 'colo', k: 10 }); audio.sfx('lencol', null, { v: .12 }); audio.sfx('rangido', [CX, Y, CZ], { v: .02 }); await d.anima(s, (q) => { r.position.set(mix(a[0], b[0], q), Y, mix(a[1], b[1], q)); r.rotation.set(0, mix(a[2], b[2], q), mix(a[3], 0, q)); k._ant = null; }); void u; k.humor(.2); }
// o saco de roupas cheio de ração, com a boca amarrada
export const saco = (w) => w.movel([0, 0, 0], (b) => { b.blob(0, .2, 0, .25, .21, .23, 0x7a5a5c, { det: 1, irr: .07, j: .08, col2: 0x5f5b66 }); b.blob(-.07, .19, .06, .2, .17, .2, 0x4a5240, { det: 1, irr: .06, j: .08 }); b.blob(.07, .24, -.05, .19, .16, .2, 0x5f5b66, { det: 1, irr: .06, j: .08 }); b.cyl(0, .37, 0, .1, .055, .07, 8, 0x7a5a5c); b.cyl(0, .43, 0, .055, .13, .1, 8, 0x6e5254, { cap: false }); b.cyl(0, .425, 0, .062, .062, .028, 8, 0x2b2622); for (const s of [-1, 1]) b.tubo([[s * .05, .43, .03], [s * .17, .4, .05], [s * .2, .3, .1]], .012, 0x2b2622, 4); b.tubo([[-.24, .2, .06], [0, .22, .25], [.24, .2, .06]], .011, 0xb9a67c, 4); b.box(.11, .16, .2, .09, .09, .02, 0xc9b48c, { ry: .4, rz: .2 }); }, { seed: 14 });
export const miam = (d, L, passo = .5, ex = {}) => L.forEach((g, i) => { const f = () => { audio.sfx('miado', g.p.toArray(), { k: g.filhote ? 1.55 : 1, ...ex }); g.abre = .55; }; i ? d.depois(i * passo, f) : f(); });
// contagem de coisas a recolher, no mesmo quadro das tarefas
export const conta = (tit, txt, n, total) => ui.tarefas(tit, [{ txt: `${txt} (${n}/${total})`, ok: n >= total }]);
// tira um terço da vida (nunca chega a zero)
export const fere = () => { save.vida = save.vida - 100 / 3; ui.vida(save.vida); };

// ---------- quando o fazendeiro alcança o Kim ---------- escuro, a cama de novo, e de volta para perto da portinha
function quartinho(w) { // um pedaço do quarto, embaixo da terra, só para este enquadramento
  const g = w.movel([0, -40, 0], (b) => { for (let i = 0; i < 9; i++) b.box(-2 + i * .5, -.4, -1.35, .49, 3, .08, [0x5e4c3e, 0x6a5644, 0x54443a][i % 3], { j: .1 }); for (let i = 0; i < 9; i++) b.box(1.6, -.4, -1.3 + i * .5, .08, 3, .49, [0x54443a, 0x5e4c3e, 0x74604c][i % 3], { j: .1 }); b.box(0, 2.6, .6, 5, .1, 5, 0x3a302a); b.box(0, -.1, .6, 5, .1, 5, 0x54443a); b.box(0, .26, 0, 1.15, .14, 2.05, 0x54402f); b.box(0, .02, -1.05, 1.22, 1.02, .07, 0x54402f); b.box(0, .4, 0, 1.08, .17, 1.96, 0xa89c86, { top: [.97, .98] }); b.box(0, .5, .34, 1.13, .1, 1.2, 0x5f5a4c, { top: [.97, .97] }); b.box(.02, .56, -.74, .6, .12, .36, 0xc2b69e, { top: [.86, .74] }); b.box(-1.35, 0, -.7, .5, .5, .5, 0x6e5a42); b.cyl(-1.35, .5, -.7, .035, .03, .16, 7, 0xe4d8b8); }, { seed: 12 }), m = g.children[0].geometry.attributes; const P = m.position.array; for (let i = 0; i < P.length; i += 3) { const l = Math.hypot(P[i] + 1.35, P[i + 1] - .75, P[i + 2] + .7), k = 1.5 / (1 + l * l * 1.6); m.ao.array[i / 3] = .5; m.bk.array[i] = k; m.bk.array[i + 1] = k * .62; m.bk.array[i + 2] = k * .3; } const c = w.movel([-1.35, -39.35, -.7], (o) => { o.cyl(0, .012, 0, .013, .018, .03, 5, 0xffb347, { cap: false }); o.cyl(0, .042, 0, .018, .001, .055, 5, 0xffe2a0); }, { luz: true }); g.vela = c; return g;
}
export async function pego(d, w, V) {
  const F = w.F, p = jogador.p, plano = w.plano; d.controle(false); w.jogando = false; ui.marcos([]); ui.alerta(0); audio.musica(null, .4); const b = F.posCabeca(); jogador.modo = 'parado'; d.olharPara([b.x, b.y - .1, b.z], .25).catch(() => { }); F.gesto('ombro'); F.solta = false; F.alvoMao = [p.x, 1.3, p.z]; await d.espera(.35); await d.falar(faz(TF.pegou), { auto: true }); audio.sfx('tapa', null, { v: .3 }); fere(); ui.preto(d.pretoV = 1); F.solta = true; await d.espera(.9);
  // acorda na cama improvisada
  const Q = w.quartinho ||= quartinho(w), K = w.K, k = K.kim, nev = w.scene.fog, amb = w.hemi.intensity, u = k.mat.userData.u; w.scene.fog = null; Q.visible = Q.vela.visible = true; vestido(w, false); K.em(0, -40, 0, 0).mostra(true); k.por('deitado', { h: .6, lado: .95, dobra: .5, dormindo: true, hz: .02 }); k.primeira = true; k.humor(-.6); k.olhar(null); u.uAo.value = .7; u.uBk.value.setRGB(.8, .52, .3); const sol = w.dl.intensity; w.dl.intensity = 0; w.hemi.intensity = amb * .45;
  plano((t) => [[-1.15 + t * .02, -38.75, .75], [.05, -39.32, -.6]], 40); await d.clarear(.7); await d.espera(.7); k.po = { ...k.po, dormindo: false }; audio.sfx('lencol', null, { v: .1 }); await d.espera(1.1); await d.escurecer(.6); plano(null); K.mostra(false); vestido(w, true); w.scene.fog = nev; w.hemi.intensity = amb; w.dl.intensity = sol; Q.visible = Q.vela.visible = false; k.por('parado'); k.humor(0); engine.ajustaFov(68); if (V) { V.s = 0; V.risco = 0; V.visto = null; V.sem = 9; } await d.espera(.3);
}
export { altura };
