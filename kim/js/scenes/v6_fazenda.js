// CAPÍTULO 1, CONTINUAÇÃO — a fazenda: explorar os cercados, conhecer o fazendeiro, ir até a casinha dele e fugir.
import { THREE, clamp, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { CASINHA, CELEIRO as CEL, CERCADOS, criarFazenda, LAMA, VIZINHOS } from '../world/fazenda.js';
import { criarAPe } from '../world/viajante.js';
import { Gato } from '../world/gatos.js';
import { criarFazendeiro } from '../world/pessoas.js';
import { CAMPOS as TC, COISAS_FAZENDA, FAZENDA as T, FAZENDEIRO as TF, FUGA as TG, TAREFASF } from '../content/fazenda.js';
import { braco, comentarios, percurso } from './comum.js';
import { altura, depoisDaCidade, filma, nGatos } from './v0_comum.js';
const PI = Math.PI, E = Math.exp, V3 = (x, y, z) => new THREE.Vector3(x, y, z), kim = (t, ex) => [['kim', t, ex]], faz = (t, ex) => [['fazendeiro', t, ex]];
const onde = () => [jogador.p.x, jogador.p.y, jogador.p.z, jogador.yaw], marca = (m) => save.marcar(m, onde());

// a fazenda é a mesma nas três cenas; quem chega andando continua exatamente onde estava
function fazenda(d) {
  let w = d.w; const n = nGatos(); if (!save.dados.rumo) save.rumo('seguir'); depoisDaCidade(); ui.skate(null); ui.marcos([]);
  const veio = !!(d.antes && w?.fazenda && engine.mundo === w); if (!veio) { ui.preto(d.pretoV = 1); w = d.mundo(criarFazenda({ furada: true })); audio.ambiente({ vento: .5, folhas: .2, passaros: .5 }); } w.gatos = n; w.limite = [-57.5, -119.5, 57.5, -.7]; /* depois que ele fecha a porteira, ninguém sai por ali */
  if (!w.K) { w.K = criarAPe(w, { gatos: n }); w.kim = w.K.kim; w.K.mostra(false); } w.K.sk.visible = true; w.K.medo = 0;
  if (!w.pronta) { // coisas que só estas cenas usam
    w.pronta = true; w.bm = braco(w, {}); if (n > 1) { w.soltos = [new Gato(w), new Gato(w, { filhote: true })]; for (const g of w.soltos) g.mostra(false); }
    for (const c of w.cadeados) w.interagir({ id: c.id, pos: c.pos, tam: .3, raio: 2, rotulo: 'Abrir', acao: async () => { d.controle(false); await d.olharPara(c.pos, .35); const y = jogador.p.y; w.bm.por([.32, -.5, -.25], [.2, .1, 0]); await w.bm.ir(d, .3, [.08, -.22, -.5], [-.1, .15, 0]); audio.sfx('cadeado', c.pos); await w.bm.ir(d, .14, [.08, -.2, -.46], [-.1, .15, .12]); await w.bm.ir(d, .14, [.08, -.23, -.52], [-.1, .15, -.08]); audio.sfx('trancada', c.pos, { v: .14 }); w.bm.ir(d, .3, [.32, -.5, -.25], [.2, .1, 0]).then(() => w.bm.some(), () => { }); jogador.p.y = y; d.controle(true); await d.comentar(T.trancado, true); } });
    comentarios(d, w, COISAS_FAZENDA); w.interagir({ id: 'porteira', pos: [0, 1.15, -.2], tam: .8, raio: 2.2, rotulo: 'Olhar', ativo: () => !w.fugindo, acao: async () => { await d.comentar(T.fechado); } });
  }
  entrada.aoSkate = () => { if (d.livre) d.comentar(T.semSkate).catch(() => { }); }; return w;
}
// os dois gatos andam soltos atrás do Kim, pelo caminho por onde ele passou (assim nunca atravessam uma cerca)
export function acompanha(d, w, gatos, { corre = 1 } = {}) {
  const p = jogador.p, y = (x, z) => typeof w.piso === 'function' ? w.piso(x, z) : 0, R = [p.clone()], O = { on: true, corre }, D = gatos.map((g, i) => ({ g, atras: 1.15 + i * .85, lado: i ? -.42 : .42, anda: false, para: 0 })); { const f = gatos[0].p; if (Math.hypot(f.x - p.x, f.z - p.z) < 6) R.unshift(gatos[gatos.length - 1].p.clone()); }
  d.processo((dt) => {
    if (!O.on) return true; const u = R[R.length - 1]; if (Math.hypot(p.x - u.x, p.z - u.z) > .3) { R.push(p.clone()); if (R.length > 60) R.shift(); }
    for (const c of D) { // ponto do rastro a 'atras' metros do Kim
      let falta = c.atras, a = p, q = R[0], dx = 0, dz = 0; for (let i = R.length - 1; i >= 0; i--) { const b = R[i], l = Math.hypot(b.x - a.x, b.z - a.z); if (l >= falta) { q = V3(mix(a.x, b.x, falta / l), 0, mix(a.z, b.z, falta / l)); dx = (a.x - b.x) / l; dz = (a.z - b.z) / l; break; } falta -= l; if (l > .01) { dx = (a.x - b.x) / l; dz = (a.z - b.z) / l; } a = b; q = b; }
      const x = q.x - dz * c.lado, z = q.z + dx * c.lado, l = Math.hypot(x - c.g.p.x, z - c.g.p.z); if (!c.anda && l > .75) c.anda = true; if (c.anda && l < .16) { c.anda = false; c.para = 0; c.g.cam = null; }
      if (c.anda) { c.g.olhar(null).seguir([[x, z]], clamp(l * 1.9, .5, 5.2) * O.corre, { piso: y }); } else { c.para += dt; if (c.para > 1.1 && c.g.pose === 'pe') { c.g.por('senta'); const m = vizinho(w, c.g.p); c.alvo = m; c.g.olhar(m ? () => V3(m.p.x, m.p.y + m.reb.e.yc, m.p.z) : () => engine.cam.position); if (m) c.g.vira(m.p.x, m.p.z); } if (c.para > 6) { c.para = 2; const m = vizinho(w, c.g.p); c.g.olhar(m && Math.random() < .6 ? () => V3(m.p.x, m.p.y + m.reb.e.yc, m.p.z) : () => engine.cam.position); if (Math.random() < .35) c.g.miau(); } }
    }
  }).catch(() => { }); return O;
}
const vizinho = (w, p) => { let m = null, l = 13; for (const k in w.reb || {}) for (const b of w.reb[k].bichos) { const e = Math.hypot(b.p.x - p.x, b.p.z - p.z); if (b.on && e < l) { l = e; m = b; } } return m; };
const perto = (p, [x0, z0, x1, z1]) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));
// os gatos pulam da bolsa para o chão, um de cada lado
async function descem(d, w) {
  const p = jogador.p, s = Math.sin(jogador.yaw), c = Math.cos(jogador.yaw), y = w.piso; audio.sfx('pano', null, { v: .08 });
  w.soltos.forEach((g, i) => { const l = i ? -1 : 1, de = [p.x + c * l * .5 + s * .1, p.z - s * l * .5 + c * .1], ate = [p.x + c * l * .55 - s * (1.35 + i * .2), p.z - s * l * .55 - c * (1.35 + i * .2)]; d.depois(i * .45, () => { g.em(de[0], y(...de) + 1, de[1], jogador.yaw + PI).por('pe').mostra(true); g.k = 14; g.luz(); d.anima(.42, (k, r) => { g.p.set(mix(de[0], ate[0], r), y(...ate) + (1 - r) + Math.sin(r * PI) * .22, mix(de[1], ate[1], r)); }).then(() => { g.k = 8; audio.sfx('tapa', g.p.toArray(), { v: .06 }); g.por('senta').vira(p.x, p.z).olhar(() => engine.cam.position); }, () => { }); }); }); await d.espera(.3);
}
// e voltam para dentro dela
async function sobem(d, w) { const K = w.K, B = K.bolsa, bp = V3(); K.aba = Math.max(K.aba, .5); for (const [i, g] of w.soltos.entries()) { g.olhar(null); B.g.getWorldPosition(bp); const c = K.kim.root.rotation.y, a = [bp.x - Math.sin(c) * .75 + (i ? .15 : -.15), bp.z - Math.cos(c) * .75]; await g.ir([a], 4.4, { piso: w.piso }); g.vira(bp.x, bp.z); g.k = 14; g.por('mergulha'); audio.sfx('pano', g.p.toArray(), { v: .08 }); const s = g.p.clone(); await d.anima(.38, (k, r) => { g.p.set(mix(s.x, bp.x, r), mix(s.y, bp.y + .4, Math.sin(r * 1.57)) + Math.sin(r * PI) * .14, mix(s.z, bp.z, r)); }); g.mostra(false); g.k = 8; B.bichos[i].sai(1); } }

// ---------- 3. EXPLORAÇÃO ----------
export async function explora(d) {
  ui.tarefas('', null); const w = fazenda(d), n = w.gatos, p = jogador.p, plano = filma(d); audio.musica('fazenda', 3);
  if (!save.tem('entrou')) {
    if (d.antes !== 'porteira') { jogador.colocar(3.3, 0, -2.7, 0, -.02); } jogador.modo = 'parado'; w.K.em(p.x, 0, p.z, PI).mostra(true).luz(.18); w.K.aba = .45; for (const b of w.K.bolsa.bichos) b.sai(1); w.K.kim.olhar(V3(0, 3, -50));
    // a câmera sobe por trás dele e mostra o tamanho do lugar
    const A = [[p.x + .7, 1.9, p.z + 2.3], [0, 2.2, -30]], C = [[2, 15.5, 9], [0, 1.5, -46]]; let k = 0; plano((t) => { k = clamp(t / 7.4); const e = k * k * (3 - 2 * k); return [0, 1].map((j) => A[j].map((v, i) => mix(v, C[j][i], e))); }, 52); if (d.pretoV > .1) d.clarear(1.6).catch(() => { }); await d.espera(8.6); await d.escurecer(.4); plano(null); w.K.mostra(false); engine.ajustaFov(68); jogador.colocar(p.x, 0, p.z, .18, 0); await d.clarear(.5); await d.espera(.4); await d.falar(kim(T.galinhas)); marca('entrou');
  } else { const q = save.dados.pos; jogador.colocar(q[0], q[1], q[2], q[3]); d.clarear(1.6).catch(() => { }); }
  jogador.freio = 1; d.controle(true); let soltos = save.tem('soltou');
  if (n > 1 && soltos) { w.soltos.forEach((g, i) => g.em(p.x + (i ? -.6 : .6), 0, p.z - .9, 0).mostra(true).luz()); w.segue = acompanha(d, w, w.soltos); }
  // com os dois, eles descem no primeiro viveiro. Com um só, ele fica na bolsa
  if (n > 1 && !soltos) (async () => {
    await d.ate(() => d.livre && !d._us && CERCADOS.some((c) => perto(p, c.r) < 2.1)); d.controle(false); const c = CERCADOS.reduce((a, b) => perto(p, a.r) < perto(p, b.r) ? a : b), m = w.reb[c.id].bichos.reduce((a, b) => a.p.distanceTo(p) < b.p.distanceTo(p) ? a : b); await d.olharPara([m.p.x, .5, m.p.z], .8); await d.espera(.4); await descem(d, w); await d.espera(.2); { const s = Math.sin(jogador.yaw), q = Math.cos(jogador.yaw); await d.olharPara([p.x - s * 1.7, .2, p.z - q * 1.7], .7); } await d.espera(.7); await d.falar(kim(T.caminhar)); w.soltos[0].miau(); d.depois(.5, () => w.soltos[1].miau()); await d.falar([['gato', TC.miau]]); w.segue = acompanha(d, w, w.soltos); marca('soltou'); d.controle(true);
  })().catch(() => { });
  await d.ate(() => d.livre && !d._us && p.z < -41);
}

// ---------- 4. O FAZENDEIRO ---------- e 5. a caminhada até a casinha
export async function fazendeiro(d) {
  ui.tarefas('', null); const w = fazenda(d), n = w.gatos, p = jogador.p, K = w.K, B = K.bolsa, plano = filma(d), F = w.F ||= w.personagem(criarFazendeiro(), 0, 0, -53.2, 0), can = audio.laco('cantarola', { v: 0, lp: 1900, ref: 3.4, pos: [0, 1.5, -54], entra: .1 }); F.fantasma = true; F.root.visible = false; d.quem.fazendeiro = F; w.canta = can; const cp = V3(); let canta = 0; w.up.push(() => { F.posCabeca(cp); can.pos(cp.x, cp.y, cp.z); can.vol(F.falando || !F.root.visible ? 0 : canta, .3); }); const naCam = () => engine.cam.position;
  const veio = d.antes === 'fazenda'; if (!veio) { const q = save.tem('conversou') ? save.dados.pos : [0, 0, -40.6, 0]; jogador.colocar(q[0], q[1], q[2], q[3]); audio.musica('fazenda', 3); if (n > 1 && !save.tem('conversou')) { w.soltos.forEach((g, i) => g.em(p.x + (i ? -.7 : .7), 0, p.z + .3, PI).mostra(true).luz()); w.segue = acompanha(d, w, w.soltos); } }
  if (!save.tem('conversou')) {
    d.controle(false); if (!veio) d.clarear(1.4).catch(() => { }); await percurso(d, [[p.x * .5, p.z - 1.4], [0, -43.6]], 1.7); jogador.modo = 'parado'; await d.olharPara([0, 3, -52], .6); audio.musica(null, 1.5);
    // o portão batendo de dentro para fora
    const Y = [0, 2.2, -52]; let ba = 0; w.up.push((dt) => { if (ba > 0) { ba = Math.max(0, ba - dt * 4.2); w.celeiro.bate(Math.sin(ba * PI) * 1); } }); const bate = (k) => { ba = 1; audio.sfx('lata', Y, { k: k * 1.5, ref: 7 }); jogador.tremor = .004 * k; d.depois(.12, () => { jogador.tremor = 0; }); }; await d.espera(.5); bate(.7); await d.espera(.9); if (w.segue) { w.segue.on = false; await d.espera(.05); w.soltos.forEach((g, i) => { g.seguir([[p.x + (i ? -.85 : .8), p.z - .5]], 1.6, { piso: w.piso, fim: () => g.vira(0, -52).por('pe').olhar(() => V3(0, 2, -52)) }); }); } await d.espera(.5); bate(.9);
    K.em(p.x, 0, p.z, PI).mostra(true).luz(.18); K.kim.humor(-.6); K.kim.olhar(V3(0, 2.4, -52)); K.aba = .45; if (n < 2) { B.bichos[0].sai(1); B.bichos[0].fixo = [2.6, .1]; } else { K.aba = 0; for (const b of B.bichos) b.sai(0); } plano((t) => [[p.x + 2.3 - t * .12, 1.15, p.z + 3.1 - t * .1], [-.7, 2.1, -51]], 50); await d.espera(.7); bate(1); await d.espera(.55); bate(1); await d.espera(.42); bate(1.1); await d.espera(.34); bate(1.2); await d.espera(.3); bate(1.3); await d.espera(1.3);
    plano(null); K.mostra(false); engine.ajustaFov(68); jogador.modo = 'parado'; F.root.visible = true; F.em = 0; canta = .5; audio.sfx('rangido', Y); await d.anima(1.7, (k) => w.celeiro.abre(k)); audio.sfx('lata', Y, { k: .6 }); await d.espera(.7);
    // o vulto sai do escuro
    F.gesto(null); F.seguir([[.15, -49.4], [0, -45.7]], 1.05); await d.espera(1.2); d.anima(1.6, (k) => engine.ajustaFov(mix(68, 52, k))).catch(() => { }); let olha = true; d.processo((dt) => { if (!olha) return true; F.posCabeca(cp); const [a, b] = jogador.mirar(cp.x, cp.y - .12, cp.z), q = 1 - E(-dt * 4); jogador.yaw += Math.atan2(Math.sin(a - jogador.yaw), Math.cos(a - jogador.yaw)) * q; jogador.pitch += (b - jogador.pitch) * q; }).catch(() => { }); await d.espera(1.6); d.anima(2.2, (k) => w.celeiro.abre(1 - k)).then(() => { audio.sfx('lata', Y, { k: .8 }); w.celeiro.bate(0); }, () => { }); await d.ate(() => !F.cam); canta = 0; F.olhar(naCam); F.humor(.3); await d.espera(.6);
    F.gesto('aceno'); await d.falar(faz(TF.ola)); await d.falar(kim(TF.desculpa)); F.riso = 1.4; audio.sfx('riso', F.posCabeca().toArray(), { rate: .72, v: .34 }); await d.espera(1.1); F.gesto('encolhe'); await d.falar(faz(TF.ganso));
    // ninguém entendeu
    olha = false; K.mostra(true); K.kim.humor(0); K.kim.olhar(() => F.posCabeca()); for (const g of w.soltos || []) g.por('senta').olhar(() => K.kim.posCabeca()); if (n < 2) { B.bichos[0].fixo = null; } plano((t) => [[p.x - 1.5 + t * .05, 1.15, p.z - 3.5], [p.x + .1, .55, p.z]], 42); F.root.visible = false; await d.espera(1.3); K.kim.gesto('encolhe'); K.kim.olhar(n > 1 ? () => w.soltos[0].p : () => V3(p.x + 1, .8, p.z - 2)); await d.espera(1.5); K.kim.olhar(() => F.posCabeca()); d.quem.kim = K.kim; await d.falar(kim(TF.sim)); delete d.quem.kim; F.root.visible = true; plano(null); K.mostra(false); olha = true; d.processo((dt) => { if (!olha) return true; F.posCabeca(cp); const [a, b] = jogador.mirar(cp.x, cp.y - .12, cp.z), q = 1 - E(-dt * 4); jogador.yaw += Math.atan2(Math.sin(a - jogador.yaw), Math.cos(a - jogador.yaw)) * q; jogador.pitch += (b - jogador.pitch) * q; }).catch(() => { }); engine.ajustaFov(56); jogador.modo = 'parado';
    await d.falar(kim(TF.bom, { corta: .05 }));
    // a mão no ombro
    F.solta = false; F.seguir([[p.x - .12, p.z - .82]], 1.5); await d.espera(.55); K.mostra(true); K.kim.humor(-.8); const om = () => { K.kim.root.updateMatrixWorld(true); const o = K.kim.o.uL.getWorldPosition(V3()); return [o.x, o.y + .07, o.z - .05]; }; F.alvoMao = om(); F.gesto('ombro'); audio.sfx('tapa', [p.x, 1.4, p.z], { v: .1 }); olha = false; plano((t) => [[p.x + 2.3, 1.5, p.z - 1.5 - t * .05], [p.x, 1.26, p.z - .42]], 38); K.kim.olhar(() => F.posCabeca()); F.olhar(() => K.kim.posCabeca()); await d.falar(faz(TF.pressa)); d.quem.kim = K.kim; await d.falar(kim(TF.agradeco, { corta: .05 })); delete d.quem.kim;
    // de perto, sem o sorriso
    F.solta = true; plano(null); K.mostra(false); F.olhar(naCam); F.humor(.9); engine.ajustaFov(50); jogador.modo = 'parado'; F.posCabeca(cp); jogador.yaw = Math.atan2(-(cp.x - p.x), -(cp.z - p.z)); jogador.pitch = Math.atan2(cp.y - .05 - 1.52, Math.hypot(cp.x - p.x, cp.z - p.z)); audio.nivel('passaros', 0); audio.nivel('vento', .25); await d.espera(.7); await d.falar(faz(TF.esquece)); await d.espera(.8); F.humor(.2); await d.falar(kim(TF.ta)); F.riso = 1.2; audio.sfx('riso', F.posCabeca().toArray(), { rate: .72, v: .34 }); audio.nivel('passaros', .5); audio.nivel('vento', .5); await d.espera(1);
    // os gatos voltam para a bolsa e ele sai andando
    F.olhar(null); F.solta = true; F.seguir([[3.4, -46.4], [9, -48.6]], 1.4); canta = .5; K.mostra(true); K.kim.olhar(() => F.posCabeca()); K.kim.humor(-.4); for (const g of w.soltos || []) g.por('pe'); plano((t) => [[p.x - 1.7, 1.75, p.z + 2.5 - t * .06], [p.x + .5, 1.05, p.z - .6]], 46); if (n > 1) { await d.espera(.4); await sobem(d, w); await d.espera(.8); } else { await d.espera(2.2); } plano(null); K.mostra(false); engine.ajustaFov(68); jogador.colocar(p.x, 0, p.z, jogador.yaw, -.03); marca('conversou');
  } else { F.root.visible = true; F.root.position.set(9, 0, -48.6); F.root.rotation.y = 1; for (const g of w.soltos || []) g.mostra(false); w.segue && (w.segue.on = false); d.clarear(1.4).catch(() => { }); canta = .5; }
  // a caminhada: ele vai na frente e espera; em cada cercado, uma história
  audio.musica('fazenda', 3); d.controle(true); const dist = () => Math.hypot(F.root.position.x - p.x, F.root.position.z - p.z); let chama = 0, fala = false; d.processo((dt) => { if (w.chegou) return true; chama = dist() > 13 && d.livre && !fala ? chama + dt : 0; if (chama > 7) { chama = -12; d.solta(['fazendeiro', TF.vem]); } }).catch(() => { });
  const vai = async (pts) => { for (const q of pts) { F.olhar(null); await d.ate(() => dist() < 8 && !fala); F.seguir([q], 1.62); await d.ate(() => { if (F.cam && dist() > 10) F.cam.vel = .01; else if (F.cam) F.cam.vel = dist() < 1.5 ? 2.2 : 1.62; return !F.cam; }); } };
  const conta = async (i, txt) => { const [x, z] = [33, (VIZINHOS[i].r[1] + VIZINHOS[i].r[3]) / 2]; await d.ate(() => dist() < 6.5); fala = true; const v = V3(x, .8, z); F.vq = Math.atan2(x - F.root.position.x, z - F.root.position.z); let g = 0; d.processo((dt) => { F.vira(F.vq, dt * 4); return (g += dt) > 1.2; }).catch(() => { }); F.olhar(() => v); F.gesto('aponta'); d.solta(['fazendeiro', txt]); await d.espera(1.4); F.olhar(naCam); await d.ate(() => !d._solta); if (i % 2) { F.riso = 1; } await d.espera(.4); fala = false; };
  await vai([[14, -49], [21, -51], [23.6, -54.6]]); await conta(0, TF.vaca); await vai([[24.4, -63]]); await conta(1, TF.porco); await vai([[24.6, -71.6]]); await conta(2, TF.galinha); await vai([[24.6, -80]]); await conta(3, TF.cavalo); await vai([[24.4, -88], [27.6, -99], [CASINHA[0], CASINHA[1] + 3.5]]);
  canta = 0; F.olhar(naCam); { let g = 0; d.processo((dt) => { F.vira(Math.atan2(p.x - F.root.position.x, p.z - F.root.position.z), dt * 4); return (g += dt) > 1.5; }).catch(() => { }); } await d.ate(() => dist() < 4.6 && d.livre && !d._us); w.chegou = true; d.controle(false); await percurso(d, [[CASINHA[0] - .3, CASINHA[1] + 6.4]], 1.6, { vira: false }); jogador.modo = 'parado'; { let g = 0; d.processo((dt) => { F.vira(Math.atan2(p.x - F.root.position.x, p.z - F.root.position.z), dt * 5); return (g += dt) > 1; }).catch(() => { }); } await d.olharPara(F.posCabeca(), .8); await d.espera(.4); await d.falar(faz(TF.espera));
  // entra e fecha a porta
  F.olhar(null); const PC = [CASINHA[0], 1, CASINHA[1] + 2.2]; let gv = 0; await d.ate((dt) => { gv += dt; return F.vira(PI, dt * 6) < .1 || gv > 1.5; }); audio.sfx('porta', PC); await d.anima(.8, (k) => { w.casinha.rotation.y = k * 1.55; }); canta = .4; F.seguir([[CASINHA[0], CASINHA[1] + 1]], 1.1); await d.espera(2.3); await d.anima(.8, (k) => { w.casinha.rotation.y = 1.55 * (1 - k); }); audio.sfx('portaFecha', PC); F.root.visible = false; canta = 0; can.parar(1); await d.espera(.6);
}

// ---------- 6. A FUGA ----------
export async function fuga(d) {
  const w = fazenda(d), n = w.gatos, p = jogador.p, K = w.K, B = K.bolsa, plano = filma(d); w.fugindo = true; if (w.F) w.F.root.visible = false; for (const g of w.soltos || []) g.mostra(false); if (w.segue) w.segue.on = false; w.portinha.rotation.y = 1.35; d.controle(false); const PC = [CASINHA[0], 1, CASINHA[1] + 2.2], X0 = CASINHA[0] - .3, ZQ = CASINHA[1] + 6.4, px = CEL.porta[0], pz = CEL.porta[1];
  if (d.antes !== 'fazendeiro') { jogador.colocar(X0, 0, ZQ, 0, 0); }
  let vez = 0; for (; ;) {
    // Kim sozinho na frente da casinha, olhando em volta
    jogador.colocar(X0, 0, ZQ, 0, 0); jogador.modo = 'parado'; ui.crono(null); audio.musica(null, 1.5); K.em(X0, 0, ZQ, PI).mostra(true).luz(.18); K.kim.humor(-.5); K.kim.olhar(V3(CASINHA[0], 1.4, CASINHA[1])); K.aba = .4; for (const b of B.bichos) { b.fixo = null; b.sai(1); }
    plano((t) => [[X0 + 3.6 - t * .2, 1.7, ZQ + 3.4], [X0 - .3, 1.25, ZQ - .8]], 46); if (d.pretoV > .1) d.clarear(1.2).catch(() => { }); await d.espera(vez ? .8 : 1.5); K.kim.olhar(V3(X0 + 5, 1.5, ZQ + 2)); await d.espera(vez ? .7 : 1.2); K.kim.olhar(V3(X0 - 7, 1.5, ZQ + 4)); await d.espera(vez ? .8 : 1.4); plano(null); K.mostra(false); engine.ajustaFov(68); jogador.colocar(X0, 0, ZQ, -PI * .82, -.02);
    new Missoes(TAREFASF.fuga.titulo, TAREFASF.fuga.itens); audio.musica('viagem', .5); let t = 30, solto = true, res = null; w.crono = () => t; ui.crono(t); d.controle(true); let bip = 31, ritmo = 1; const tk = {}; w._tk = tk;
    const relogio = d.processo((dt) => { if (w._tk !== tk || res === 'dentro') return true; t -= solto ? dt : dt * ritmo; const s = Math.ceil(t); if (s < bip) { bip = s; if (s <= 10) audio.sfx('clique', null, { v: .2 }); } ui.crono(t); if (t <= 0) { res ||= 'tarde'; return true; } }); relogio.catch(() => { });
    // no meio do caminho, a lama
    await d.ate(() => res || (d.livre && p.z > LAMA[1] - 3.2 && p.z < LAMA[1] + 3.6 && p.x > 14 && p.x < 28));
    if (!res) { solto = false; ritmo = clamp((t - 9.5) / 11, .22, 1); await tombo(d, w); /* o relógio não para durante o tombo, mas sempre sobra tempo de chegar na portinha */  solto = true; new Missoes(TAREFASF.esconde.titulo, TAREFASF.esconde.itens); d.controle(true); if (n > 1) w.segue = acompanha(d, w, w.soltos, { corre: 1.15 }); const alvo = V3(px + .3, 1.5, pz); d.processo(() => { ui.marcos(res || !d.livre ? [] : [{ p: alvo, txt: '', icone: SETA }]); return !!res; }).catch(() => { }); await d.ate(() => { if (!res && p.x < px + 1.1 && Math.abs(p.z - pz) < 1.05) res = 'dentro'; return !!res; }); }
    ui.marcos([]); if (res === 'dentro') break;
    // o tempo acabou: a porta da casinha range e a parte recomeça
    d.controle(false); audio.sfx('porta', PC, { ref: 14 }); await d.espera(.5); await d.falar(faz(TG.tarde), { auto: true }); await d.escurecer(.9); if (w.segue) w.segue.on = false; for (const g of w.soltos || []) g.mostra(false); ui.tarefas('', null); vez++; await d.espera(.6);
  }
  // atravessa a portinha: o cronômetro some
  ui.crono(null); ui.tarefas('', null); d.controle(false); audio.musica(null, .8); audio.sfx('rangido', [px, 1, pz]); if (w.segue) w.segue.on = false; for (const [i, g] of (w.soltos || []).entries()) g.seguir([[px + .6, pz + (i ? .2 : -.2)], [px - .4, pz]], 3.4, { piso: w.piso }); d.olharPara([px - 4, 1.2, pz], .3).catch(() => { }); { const a = p.x, b = p.z; await d.anima(.55, (k) => { p.x = mix(a, px + .25, k); p.z = mix(b, pz, k); ui.preto(d.pretoV = k); }); } audio.sfx('portaFecha', [px, 1, pz]); await d.espera(.5);
}
const SETA = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" d="M12 42V8h20v34M8 42h32M27 25v2"/></svg>';
// escorrega, cai, os gatos aparecem na frente e ele se levanta com um plano novo
async function tombo(d, w) {
  const p = jogador.p, n = w.gatos, v = jogador.vel, L = Math.hypot(v.x, v.z) || 1; let fx = v.x / L, fz = v.z / L; if (L < .6) { fx = -Math.sin(jogador.yaw); fz = -Math.cos(jogador.yaw); } d.controle(false); jogador.modo = 'parado'; const q0 = jogador.pitch, x = p.x, z = p.z; audio.sfx('varre', null, { v: .3 });
  await d.anima(.3, (k) => { p.x = x + fx * .7 * k; p.z = z + fz * .7 * k; jogador.alt = 1.52 - .1 * k; jogador.roll = .22 * k; jogador.pitch = mix(q0, .3, k); }, (k) => k); const x1 = p.x, z1 = p.z; d.depois(.2, () => { audio.sfx('splash'); audio.sfx('queda'); }); await d.anima(.34, (k) => { p.x = x1 + fx * .8 * k; p.z = z1 + fz * .8 * k; jogador.alt = mix(1.42, .24, k); jogador.roll = mix(.22, -.3, k); jogador.pitch = mix(.3, -.5, k); }, (k) => k * k); d.anima(.35, (k) => { jogador.tremor = .03 * (1 - k); }).catch(() => { }); lama(true); await d.anima(.6, (k) => { jogador.pitch = mix(-.5, -.06, k); jogador.roll = mix(-.3, .12, k); jogador.alt = .24 + Math.sin(k * PI) * .05; }); jogador.tremor = 0;
  if (n > 1) { const s = -Math.sin(jogador.yaw), c = -Math.cos(jogador.yaw); w.soltos.forEach((g, i) => { const l = i ? .3 : -.22, de = [p.x - c * l * 2 + s * .3, p.z + s * l * 2 + c * .3], ate = [p.x - c * l + s * (1.15 + i * .12), p.z + s * l + c * (1.15 + i * .12)]; d.depois(i * .22, () => { g.em(de[0], .5, de[1], jogador.yaw + PI).por('pe').mostra(true).luz(); g.k = 14; d.anima(.34, (k, r) => { g.p.set(mix(de[0], ate[0], r), .5 * (1 - r) + Math.sin(r * PI) * .22, mix(de[1], ate[1], r)); }).then(() => { g.k = 8; g.vira(p.x, p.z).olhar(() => engine.cam.position); g.miau(); }, () => { }); }); }); await d.espera(1.5); }
  audio.sfx('pano'); d.anima(.75, (k) => { jogador.alt = mix(.24, 1.52, k); jogador.roll = mix(.12, 0, k) + Math.sin(k * PI) * .06; }).catch(() => { }); await d.espera(.45); jogador.modo = 'parado'; await d.falar(kim(TG.caio), { auto: true });
  // a portinha ao lado; a entrada lá longe
  await d.olharPara([CEL.porta[0], 1.3, CEL.porta[1]], .5); jogador.modo = 'parado'; await d.espera(.45); await d.olharPara([0, 2.2, -4], .5); jogador.modo = 'parado'; await d.espera(.4); d.olharPara([CEL.porta[0], 1.3, CEL.porta[1]], .7).then(() => { jogador.modo = 'parado'; }, () => { }); await d.falar(kim(TG.esconder), { auto: true }); lama(false); jogador.colocar(p.x, 0, p.z, jogador.yaw, jogador.pitch);
}
const lama = (on) => document.body.classList.toggle('lama', on);
export { sobem };
