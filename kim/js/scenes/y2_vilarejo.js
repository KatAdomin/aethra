// CAPÍTULO 2 (segunda metade), CENAS 2 e 3 — o vilarejo vazio: explorar à vontade, os reflexos que quebram, as vozes, a ansiedade e o desmaio na praça.
import { clamp, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { CHEGADA, criarVilarejo } from '../world/vilarejo.js';
import { reflexos } from '../world/velho.js';
import { Gato } from '../world/gatos.js';
import { criarAPe } from '../world/viajante.js';
import { ROTULOS as R, TAREFASVI as TF, VILA as T } from '../content/vilarejo.js';
import { braco, examinar, olhos, percurso, portaLivre } from './comum.js';
import { altura, andarDeSkate, filma, nGatos } from './v0_comum.js';
import { acompanha } from './v6_fazenda.js';
import { CAM, PI, V3, afaga, kim, marca, naCam, salta } from './x0_fuga.js';
import { mochilaCheia } from './y1_estradaseca.js';
import { ansia, atras, vozes } from './y0_vazio.js';

const SETA = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" d="M12 42V8h20v34M8 42h32M27 25v2"/></svg>';
const CASAS = 4; // quantas casas ele olha antes de começar a querer ir embora
const lado = (l, f) => { const s = Math.sin(jogador.yaw), c = Math.cos(jogador.yaw), p = jogador.p; return [p.x - s * f + c * l, p.z - c * f - s * l]; }; // l para a direita, f para a frente

// ---------- o mundo e tudo que vale nas duas cenas ----------
function vila(d) {
  ui.preto(d.pretoV = 1); mochilaCheia(); const n = nGatos(), w = d.mundo(criarVilarejo()), p = jogador.p; w.gatos = n; w.bm = braco(w, {}); w.be = braco(w, { lado: -1 }); w.soltos = Array.from({ length: n }, (_, i) => new Gato(w, { filhote: i === 1 })); for (const g of w.soltos) g.realce(1.25).mostra(false);
  audio.ambiente({ vento: .5, folhas: .12 }); audio.musica('vazio', 3); w.range = () => audio.sfx('balanco', w.balancoPos[0], { ref: 5 });
  for (const o of w.refl) if (save.tem('r-' + o.id)) o.ja(); reflexos(d, w, p, { aoQuebrar: (o) => { marca('r-' + o.id); w.quebrou?.(o); } });
  for (const id in w.portas) portaLivre(d, w, id); w.noChao = false; return w;
}
// os gatos saem da bolsa e vão para o chão; ou voltam para dentro dela
async function saem(d, w, { perto = false } = {}) {
  if (w.noChao) return; w.noChao = true; audio.sfx('pano', null, { v: .07 }); await Promise.all(w.soltos.map(async (g, i) => { if (i) await d.espera(.45); const [x0, z0] = lado(i ? -.28 : .3, -.12), [x, z] = lado(i ? -.62 : .55, perto ? .75 : 1.1 - i * .2), y = w.piso(x, z); g.em(x0, jogador.p.y + 1.02, z0, jogador.yaw + PI).mostra(true).luz(); await salta(d, g, [x, y, z], { alto: .16, s: .5 }); }));
}
async function entram(d, w) {
  if (!w.noChao) return; w.noChao = false; if (w.segue) { w.segue.on = false; w.segue = null; } for (const [i, g] of w.soltos.entries()) { const [x, z] = lado(i ? -.3 : .3, .35); if (Math.hypot(g.p.x - x, g.p.z - z) > 3) { g.mostra(false); continue; } g.olhar(null); await g.ir([[x, z]], 2.2, { piso: w.piso }); const [a, b] = lado(i ? -.3 : .3, -.1); await salta(d, g, [a, jogador.p.y + 1.05, b], { alto: .2, s: .42 }); g.mostra(false); audio.sfx('pano', null, { v: .05 }); }
}
// olha uma coisa de perto por um instante, sem dizer nada
const contempla = async (d, w, pos, { fov = 44, s = 2.2 } = {}) => { d.controle(false); d.olharPara(pos, .9).catch(() => { }); await d.anima(1.1, (k) => { engine.ajustaFov(mix(68, fov, k)); }); await d.espera(s); await d.anima(.8, (k) => { engine.ajustaFov(mix(fov, 68, k)); }); d.controle(true); };

export async function vilarejo(d) {
  const w = vila(d), n = w.gatos, p = jogador.p, novo = !Object.keys(save.dados.marcas).length || !save.dados.pos, tem = (m) => save.tem(m), fimDaCena = { v: false };
  const sk = andarDeSkate(d, w, { pode: () => !w.dentro(p.x, p.z, -.7) && !tem('gatos'), comeca: novo }); w.sk = sk;

  // ---------- os gatos ---------- andam ao lado dele; quando ele sobe no skate, voltam para a bolsa
  const andam = () => { if (!w.noChao || w.segue) return; w.segue = acompanha(d, w, w.soltos, { corre: .95 }); }; let mexe = false;
  d.processo(() => { if (fimDaCena.v || d.w !== w) return true; if (mexe || !d.livre || d._us) return false; if (!sk.on && !w.noChao && !tem('gatos') && p.z < CHEGADA + 4) { mexe = true; saem(d, w).then(() => { andam(); mexe = false; }, () => { }); } else if (sk.on && w.noChao) { mexe = true; w.segue && (w.segue.on = false); w.segue = null; w.noChao = false; audio.sfx('pano', null, { v: .07 }); for (const g of w.soltos) g.mostra(false); d.depois(.8, () => { mexe = false; }); } }).catch(() => { });
  const inquietos = (pos) => { if (!w.noChao) return; const P = V3(...pos); for (const [i, g] of w.soltos.entries()) d.depois(.3 + i * .3, () => { if (!w.noChao || g.cam) return; g.por(Math.random() < .4 ? 'abaixa' : 'pe').olhar(() => P); g.vira(P.x, P.z); if (Math.random() < .55) audio.sfx('miado', g.p.toArray(), { k: g.filhote ? 1.45 : .9, g: .45, urg: .2 }); d.depois(2.6, () => { if (!g.cam) g.por('senta').olhar(CAM); }); }); };

  // ---------- o que dá para olhar e mexer ---------- quase tudo em silêncio
  const fala = (id, txt, o = {}) => { const c = w.coisas[id]; w.interagir({ id, pos: c[0], tam: c[1], raio: 2.2, rotulo: R.olhar, ativo: () => !tem('v-' + id), acao: async () => { marca('v-' + id); await d.comentar(txt, true); }, ...o }); }, calado = (id, pos, tam = .4, o = {}) => { let foi = false; w.interagir({ id, pos, tam, raio: 2.3, rotulo: R.olhar, ativo: () => !foi, acao: async () => { foi = true; await contempla(d, w, pos, o); } }); };
  fala('mesa', T.embora); fala('posto', T.carro, { raio: 3 }); fala('irmaos', T.irmao); calado('relogio1', w.relogio1, .3); calado('familia', w.coisas.familia[0], .35, { fov: 34, s: 2.8 }); calado('prateleiras', w.coisas.prateleiras[0], .7, { fov: 54 }); calado('cama', w.coisas.cama[0], .6, { fov: 54 }); calado('cadeiraB', w.coisas.cadeiraB[0], .5, { fov: 54 });
  w.interagir({ id: 'brinquedo', pos: w.brinquedo.position.toArray(), tam: .25, raio: 2, rotulo: R.pegar, obj: true, acao: () => examinar(d, w, w.brinquedo) });
  w.balancos.forEach((b, i) => w.interagir({ id: 'balanco' + i, pos: [w.balancoPos[i][0], .6, w.balancoPos[i][2]], tam: .4, raio: 2, rotulo: R.empurrar, ativo: () => b.a < .3, acao: async () => { d.controle(false); w.bm.por([.32, -.45, -.25], [.1, .1, 0]); await w.bm.ir(d, .3, [.1, -.3, -.52], [-.1, .1, 0]); b.p = 0; b.a = .52; audio.sfx('balanco', w.balancoPos[i]); await w.bm.ir(d, .35, [.3, -.5, -.3], [.1, .1, 0]); w.bm.some(); d.controle(true); } }));
  w.interagir({ id: 'gira', pos: [w.giraPos[0], .75, w.giraPos[2]], tam: .8, raio: 2.5, rotulo: R.girar, ativo: () => w.gira.v < .8, acao: async () => { d.controle(false); w.bm.por([.32, -.45, -.25], [.1, .1, 0]); await w.bm.ir(d, .3, [.05, -.3, -.5], [-.1, .3, 0]); w.gira.v = 2.7; audio.sfx('rangido', w.giraPos, { v: .02 }); await w.bm.ir(d, .4, [-.2, -.45, -.4], [.1, .4, 0]); w.bm.some(); d.controle(true); } });

  // ---------- o espelho ---------- quebra sozinho, e ele dá um passo para trás
  const esp = w.refl.find((o) => o.id === 'espelho'); let susto = null; w.quebrou = (o) => { if (o === esp) susto = true; else if (d.livre && !jogador.skate && Math.hypot(o.p.x - p.x, o.p.z - p.z) < 3.4 && o.k > .4) { jogador.tremor = Math.max(jogador.tremor, .004); d.depois(.25, () => { if (!w.A) jogador.tremor = 0; }); if (tem('r-espelho')) inquietos(o.p.toArray()); } };
  w.interagir({ id: 'cacos', pos: esp.chao.toArray(), tam: .45, raio: 2.9, rotulo: R.cacos, obj: true, ativo: () => esp.est === 2 && !esp.cai && !susto && !tem('v-cacos'), acao: async () => { d.controle(false); const c = esp.chao; await d.olharPara([c.x, c.y, c.z], .6); await altura(d, .82, .6); w.bm.por([.32, -.45, -.25], [.2, .1, 0]); await w.bm.ir(d, .5, [.1, -.24, -.46], [-.1, .1, 0]); audio.sfx('trinca', [c.x, c.y, c.z], { k: .5 }); await d.espera(1.3); marca('v-cacos'); await d.falar(kim(T.cacos)); w.bm.ir(d, .4, [.32, -.5, -.25], [.2, .1, 0]).then(() => w.bm.some(), () => { }); await altura(d, 1.52, .55); d.controle(true); } });
  const sustoDoEspelho = async () => {
    d.controle(false); const [bx, bz] = lado(0, -.62), x0 = p.x, z0 = p.z; jogador.tremor = .006; d.anima(.35, (k) => { [p.x, p.z] = [mix(x0, bx, k), mix(z0, bz, k)]; jogador.pitch = mix(jogador.pitch, .04, k); }).catch(() => { }); audio.passo('madeira', .8); d.depois(.22, () => audio.passo('madeira', .5)); w.be.por([-.34, -.5, -.3], [.4, -.1, 0]); w.be.ir(d, .22, [-.13, -.12, -.4], [.9, -.2, .5]).then(() => d.depois(.8, () => w.be.ir(d, .5, [-.34, -.55, -.3], [.4, -.1, 0]).then(() => w.be.some(), () => { })), () => { });
    for (const g of w.soltos) if (w.noChao) { if (w.segue) { w.segue.on = false; w.segue = null; } const [x, z] = lado(g.filhote ? -.5 : .5, -1.9); g.pula().seguir([[x, z]], 3.4, { piso: w.piso, fim: () => g.por('abaixa').vira(esp.p.x, esp.p.z).olhar(() => esp.p) }); }
    await d.espera(.9); jogador.tremor = 0; await d.falar(kim(T.espelho[0])); await d.olharPara([esp.p.x, .4, esp.p.z], .9); await d.espera(.7); await d.falar(kim(T.espelho[1])); susto = null; d.controle(true); d.depois(1.5, andam);
  };

  // ---------- quantas casas ele já olhou ----------
  const vistas = new Set(Object.keys(save.dados.marcas).filter((m) => m.startsWith('casa-'))); let lugar, naCasa = 0, fora = 0, andou = 0, desde = 9, vim = p.clone(); const pinta = () => { if (tem('gatos')) { ui.tarefas(TF.titulo, [{ txt: TF.sair, ok: false }]); return; } const c = Math.min(vistas.size, CASAS), L = [{ txt: `${TF.casas} (${c}/${CASAS})`, ok: c >= CASAS }]; if (c >= CASAS && !tem('r-espelho')) L.push({ txt: TF.aberta, ok: false }); ui.tarefas(TF.titulo, L); };
  w.up.push((dt) => { const q = w.dentro(p.x, p.z)?.id || null; naCasa = q ? naCasa + dt : 0; fora = q ? 0 : fora + dt; if (d.livre) { andou += Math.hypot(p.x - vim.x, p.z - vim.z); desde += dt; } vim.copy(p); if (q !== lugar) { lugar = q; naCasa = 0; if (!w.A) { audio.nivel('vento', q ? .14 : .5); audio.nivel('folhas', q ? .03 : .12); audio.nivel('sala', q ? .4 : 0); } } if (q && naCasa > .8 && !vistas.has('casa-' + q) && d.livre) { vistas.add('casa-' + q); marca('casa-' + q); pinta(); if (vistas.size === CASAS) audio.sfx('feito'); } });

  // ---------- para onde ir ---------- só aparece quando falta uma coisa certa
  d.processo(() => { if (fimDaCena.v || d.w !== w) { ui.marcos([]); return true; } let a = null; if (d.livre) { if (tem('gatos')) a = V3(0, 1.6, w.norte ? -41 : 88); else if (vistas.size >= CASAS && !tem('r-espelho')) a = V3(6.6, 1.6, 47); } ui.marcos(a ? [{ p: a, txt: '', icone: SETA }] : []); return false; }).catch(() => { });

  // ---------- chegada ----------
  if (novo) {
    ui.tarefas('', null); jogador.colocar(.7, 0, CHEGADA + 9, 0, -.02); sk.ja(true); jogador.modo = 'parado'; jogador.vs = 4.6; let v = 4.6; const vai = d.processo((dt) => { if (p.z < CHEGADA - 1) v = Math.max(0, v - dt * 1.9); jogador.vs = v; p.z -= v * dt; return v <= 0; }); await d.clarear(2.6); await vai; jogador.vs = 0; await d.espera(.6); await d.falar(kim(T.chegada[0])); await d.olharPara([-7, 1.8, 62], 1.4); await d.espera(.4); await d.olharPara([7, 1.8, 58], 1.5); await d.falar(kim(T.chegada[1])); await d.olharPara([0, 1.5, 40], 1); save.marcar('chegou', [p.x, 0, p.z, 0]); d.controle(true); pinta();
  } else { const q = save.dados.pos; if (tem('ninguem')) w.A = ansia(d, w, { u: .2, quer: tem('gatos') ? .5 : .32 }); jogador.colocar(q[0], q[1] + .02, q[2], q[3]); d.clarear(1.4).catch(() => { }); d.controle(true); pinta(); }
  const V = { v: null }, ouve = () => { V.v ||= vozes(d, w, { nivel: tem('voz') ? .6 : .25, aoOuvir: inquietos }); return V.v; }; if (tem('r-espelho')) { ouve(); if (tem('voz')) V.v.n = 9; }

  // ---------- o que ele sente, na ordem ---------- uma coisa de cada vez, com silêncio no meio
  const ansioso = (q) => { w.A ||= ansia(d, w, { u: 0 }); w.A.quer = q; };
  let relogio = 0, ultima = -99; const agua = () => w.pocas.filter((_, i) => tem('agua-' + i)).length; w.up.push((dt) => { if (d.livre) relogio += dt; });
  const L = [
    { id: 'espelho', pausa: 0, se: () => susto, faz: async () => { await sustoDoEspelho(); ouve(); }, sempre: true },
    { id: 'poca', pausa: 2, se: () => Math.hypot(p.x - w.poca[0], p.z - w.poca[1]) < 4.8 && !lugar, faz: async () => { d.controle(false); if (sk.on) { sk.ligar(false); await d.espera(.8); } ultima = relogio; const [x, z] = w.poca; await d.olharPara([x, .02, z], .9); await d.espera(.6); const l = Math.hypot(p.x - x, p.z - z); if (l > 1.6) await percurso(d, [[mix(p.x, x, 1 - 1.45 / l), mix(p.z, z, 1 - 1.45 / l)]], 1.1, { vira: false }); jogador.modo = 'parado'; d.olharPara([x, .02, z], .6).catch(() => { }); await d.anima(.8, (k) => { jogador.alt = mix(1.52, 1.08, k); engine.ajustaFov(mix(68, 56, k)); }); await d.espera(1.8); await d.falar(kim(T.poca)); await d.espera(.9); await d.anima(.7, (k) => { jogador.alt = mix(1.08, 1.52, k); engine.ajustaFov(mix(56, 68, k)); }); d.controle(true); } },
    { id: 'silencio', pausa: 6, se: () => !sk.on && fora > 5 && andou > 26 && !tem('voz'), faz: () => d.comentar(T.silencio, true) },
    { id: 'mora', pausa: 3, se: () => lugar === 'arrumada' && naCasa > 2.4 && !tem('ninguem'), faz: () => d.comentar(T.mora, true) },
    { id: 'voz', pausa: 9, se: () => tem('r-espelho') && V.v?.n >= 3 && vistas.size >= 3 && !sk.on && !lugar && fora > 2.5, faz: async () => { d.controle(false); const A = atras(15, .2); audio.sfx('chamado', A, { g: .9 }); for (const [i, g] of w.soltos.entries()) if (w.noChao && !g.cam) d.depois(.4 + i * .2, () => g.por('pe').olhar(() => V3(...A))); await d.espera(1.1); await d.falar(kim(T.voz[0])); await d.olharPara(A, 1.5); await d.espera(1.5); await d.falar(kim(T.voz[1])); const a0 = jogador.yaw; await d.espera(1); await d.anima(1.6, (k) => { jogador.yaw = a0 + .6 * k; }); await d.anima(1.8, (k) => { jogador.yaw = a0 + .6 - 1.1 * k; }); await d.espera(.8); for (const g of w.soltos) if (w.noChao) { audio.sfx('miado', g.p.toArray(), { k: g.filhote ? 1.5 : .95, g: .5, urg: .3 }); await d.espera(.5); } V.v.nivel = .6; d.controle(true); } },
    { id: 'ninguem', pausa: 12, se: () => tem('voz') && vistas.size >= CASAS, faz: async () => { ansioso(.3); await d.comentar(T.ninguem[0], true); await d.espera(1.6); await d.ate(() => d.livre && !d._us); await d.comentar(T.ninguem[1], true); } },
    { id: 'rua', pausa: 9, se: () => tem('ninguem') && !lugar && !sk.on && fora > 1.5, faz: async () => { ansioso(.42); d.controle(false); const s = p.z > 24 ? -1 : p.z < -20 ? 1 : jogador.yaw && Math.cos(jogador.yaw) > 0 ? -1 : 1; await d.olharPara([0, 1.4, p.z + s * 40], 1.5); await d.espera(1.4); await d.falar(kim(T.rua[0])); await d.espera(1.2); d.anima(2.4, (k) => { jogador.pitch = mix(jogador.pitch, -.12, k * .2); }).catch(() => { }); await d.falar(kim(T.rua[1])); await d.espera(.8); await d.falar(kim(T.rua[2])); d.controle(true); } },
    { id: 'mae', pausa: 8, se: () => tem('rua') && !sk.on && !lugar && fora > 1, faz: async () => { ansioso(.5); await d.comentar(T.mae, true); } },
    { id: 'gatos', pausa: 3.2, se: () => tem('mae') && !sk.on && !lugar, faz: async () => {
      d.controle(false); if (!w.noChao) await saem(d, w); if (w.segue) { w.segue.on = false; w.segue = null; } await Promise.all(w.soltos.map(async (g, i) => { const [x, z] = lado(i ? -.3 : .16, i ? .82 : .74); g.olhar(null); if (Math.hypot(g.p.x - x, g.p.z - z) > 5) { const [a, b] = lado(i ? -1.6 : 1.6, 2.4); g.em(a, w.piso(a, b), b, 0).mostra(true).luz(); } d.depois(.2 + i * .5, () => g.miau()); await Promise.race([g.ir([[x, z]], 1.5, { piso: w.piso }), d.espera(4)]); g.cam = null; g.por('senta').vira(p.x, p.z).olhar(CAM); }));
      const [gx, gz] = lado(0, .75); await d.olharPara([gx, .3, gz], .9); await altura(d, .84, .9); await d.olharPara([gx, .28, gz], .3); await d.espera(.4); await afaga(d, w, w.soltos, { vezes: 2 }); await d.falar(kim(T.gatos)); await afaga(d, w, w.soltos.slice(0, 1), { vezes: 2 }); w.A.quer = .56; await entram(d, w); await altura(d, 1.52, .8); await d.espera(.5); d.controle(true); } },
    // as outras poças: um comentário solto em cada, com bastante tempo entre um e outro, e só enquanto ele ainda está bem
    ...w.pocas.map(([x, z], i) => ({ id: 'agua-' + i, pausa: 4, se: () => !sk.on && !lugar && !tem('ninguem') && agua() < T.pocas.length && relogio - ultima > 45 && Math.hypot(p.x - x, p.z - z) < 2.2, faz: async () => { ultima = relogio; await d.comentar(T.pocas[agua()], true); } })),
  ];
  for (;;) {
    let b = null; await d.ate(() => { if (!d.livre || d._us || mexe) return false; if (tem('gatos') && desde > 5 && Math.abs(p.x) < 6 && p.z > 1.5 && p.z < 17) { b = 'fim'; return true; } b = L.find((q) => (q.sempre || !tem(q.id)) && desde > q.pausa && q.se()) || null; return !!b; }); if (b === 'fim') break; await b.faz(); if (!b.sempre) marca(b.id); desde = 0; if (b.id === 'gatos') { w.norte = p.z > 9; sk.on && sk.ligar(false); } pinta();
  }
  fimDaCena.v = true; w.V = V.v; if (w.segue) { w.segue.on = false; w.segue = null; }
}

// ---------- o colapso ---------- perto da praça, na parte mais aberta da rua
export async function colapso(d) {
  let w = d.w; const p = jogador.p, veio = d.antes === 'vilarejo' && w?.vila && engine.mundo === w; if (!veio) { w = vila(d); w.A = ansia(d, w, { u: .5, quer: .56 }); w.V = vozes(d, w, { nivel: .6 }); jogador.colocar(.4, 0, 21, 0, 0); d.clarear(1.6).catch(() => { }); d.controle(true); ui.tarefas(TF.titulo, [{ txt: TF.sair, ok: false }]); await d.ate(() => p.z < 17 && Math.abs(p.x) < 6); }
  const A = w.A; entrada.aoSkate = null; ui.skate(null); ui.marcos([]); A.quer = .74; A.ritmo = .06; audio.musica(null, 9); if (w.V) w.V.on = false; const n = w.gatos;
  // as vozes se juntam: três conversas ao mesmo tempo, em volta dele
  const vz = [['murmurio', 0, 520], ['sussurro', 2.2, 4600], ['murmurio', 4.1, 700], ['briga', 3, 380]].map(([q, a, lp]) => ({ a, s: audio.laco(q, { pos: atras(6, a), v: 0, lp, ref: 3, entra: 3 }) })); let volume = .05, tv = 0; d.processo((dt) => { if (d.w !== w || volume < 0) { for (const o of vz) o.s.parar(.25); return true; } tv += dt; volume = Math.min(.42, volume + dt * .021); vz.forEach((o, i) => { const a = o.a + tv * (i % 2 ? -.22 : .17); o.s.pos(p.x + Math.sin(a) * 5, 1.6, p.z + Math.cos(a) * 5); o.s.vol(volume * [1, .8, .9, .55][i], .5); }); return false; }).catch(() => { for (const o of vz) o.s.parar(.1); });
  A.lento = .7; await d.espera(4.2); A.lento = .45; await d.espera(1.6); d.controle(false); ui.tarefas('', null); await d.falar(kim(T.colapso[0])); await d.espera(1.7); A.quer = .85; await d.falar(kim(T.colapso[1])); await d.espera(.4);
  // os gatos saem da bolsa e param na frente dele
  await saem(d, w, { perto: true }); for (const g of w.soltos) g.por('pe').olhar(CAM).vira(p.x, p.z); { const [x, z] = lado(0, .8), b0 = A.blur; d.anima(.9, (k) => { engine.ajustaFov(mix(64, 44, k)); A.blur = mix(b0, .3, k); jogador.alt = mix(1.52, 1.25, k); }).catch(() => { }); await d.olharPara([x, .16, z], .9); } for (const [i, g] of w.soltos.entries()) d.depois(i * .5, () => audio.sfx('miado', g.p.toArray(), { k: g.filhote ? 1.55 : 1, urg: .5 })); await d.espera(1.7); d.anima(1.2, (k) => { engine.ajustaFov(mix(44, 64, k)); A.blur = mix(.3, 1, k); jogador.alt = mix(1.25, 1.52, k); }).catch(() => { }); await d.olharPara([w.apoio[0], 1.4, w.apoio[1]], 1.3); await d.falar(kim(T.colapso[2])); A.quer = 1; A.ritmo = .12;
  // tenta continuar; procura o poste com a mão
  { const [ax, az] = w.apoio, dx = p.x - ax, dz = p.z - az, l = Math.hypot(dx, dz), alvo = [ax + dx / l * .78, az + dz / l * .78], L = Math.hypot(p.x - alvo[0], p.z - alvo[1]); for (const [i, g] of w.soltos.entries()) { const e = [alvo[0] - 1.1 - i * .3, alvo[1] + (i ? -.7 : .7)]; d.depois(.5 + i * .3, () => g.olhar(null).seguir([e], clamp(L / 5, .8, 2.4), { piso: w.piso, fim: () => g.vira(p.x, p.z).olhar(CAM) })); } let cz = 0; await percurso(d, [[mix(p.x, alvo[0], .5) + .15, mix(p.z, alvo[1], .5)], alvo], clamp(L / 5.5, .7, 1.9), { pitch: -.12, aoAndar: (_, dt) => { cz += dt; jogador.yaw += Math.sin(cz * 1.9) * .006; } }); }
  jogador.modo = 'parado'; const y0 = Math.atan2(-(w.apoio[0] - p.x), -(w.apoio[1] - p.z)), m = naCam(w.apoio[0] - Math.sin(-y0) * .02, 1.3, w.apoio[1]); w.bm.por([.34, -.5, -.25], [.1, .1, 0]); await w.bm.ir(d, .5, [m[0] + .04, m[1], m[2] + .1], [.9, .1, .1]); audio.sfx('tapa', [w.apoio[0], 1.3, w.apoio[1]], { v: .1 }); await d.espera(1.1); w.bm.ir(d, .7, [m[0] + .12, m[1] - .34, m[2] + .1], [.3, .1, -.2]).catch(() => { }); A.blur = 1.25;
  // a queda: a câmera vai com ele até o chão
  { const x0 = p.x, z0 = p.z, yaw0 = jogador.yaw, r0 = jogador.roll, p0 = jogador.pitch, sx = Math.cos(yaw0), sz = -Math.sin(yaw0); A.on = false; w.gradeA = w.grade; w.bm.some(); w.grade = { ...w.grade, sat: .34, vin: 1.1 }; engine.blur = 2.6; await d.anima(1.35, (k, t) => { const q = t * t; jogador.alt = mix(1.52, .15, q); jogador.roll = mix(r0, -1.32, q); jogador.pitch = mix(p0, -.05, q); jogador.yaw = yaw0 + .5 * k; p.x = x0 + sx * .75 * q + Math.sin(yaw0) * .35 * k; p.z = z0 + sz * .75 * q + Math.cos(yaw0) * .35 * k; }, (x) => x); }
  volume = -1; audio.sfx('baque', null, { v: .5 }); audio.sfx('pano', null, { v: .12 }); jogador.tremor = .02; d.anima(.35, (k) => { jogador.tremor = .02 * (1 - k); }).catch(() => { }); await olhos(d, 0, .5, .18); audio.ambiente({ vento: .35 }); await olhos(d, .5, .16, .6);
  // no chão. os gatos correm até ele: um chega no rosto, o outro fica do lado
  const f = (l, r) => lado(r, l), corre = w.soltos.map(async (g, i) => { const e = f(i ? .92 : .5, i ? .34 : -.06); g.k = 10; g.olhar(null); await d.espera(i * .25); await Promise.race([g.ir([e], 4.2, { piso: w.piso }), d.espera(2.5)]); g.cam = null; g.vira(p.x, p.z).olhar(CAM).por('pe'); }); let mia = true; const desespero = (async () => { await d.espera(.5); while (mia) { for (const g of w.soltos) { if (!mia) break; audio.sfx('miado', g.p.toArray(), { k: (g.filhote ? 1.55 : 1) * (.94 + Math.random() * .12), urg: .8 + Math.random() * .2, g: 1.1 }); g.abre = .5; if (Math.random() < .4 && !g.cam) g.tapinhas(2); await d.espera(n > 1 ? .42 + Math.random() * .3 : .7 + Math.random() * .35); } } })(); desespero.catch(() => { }); await Promise.all(corre); d.anima(5, (k) => { engine.blur = mix(2.6, 4.4, k); }).catch(() => { }); await d.espera(2); await olhos(d, .16, .62, .7); await olhos(d, .62, .3, .8); await d.espera(1); await olhos(d, .3, 1, 1.5);
  // de fora: ele caído, e os dois chamando
  const K = criarAPe(w, { gatos: 0 }), k = K.kim, cx = Math.min(p.x, 4.35), cz = p.z, a = jogador.yaw + PI; K.em(cx, 0, cz, a).luz(.1); k.por('deitado', { h: .03, lado: -.95, dobra: .45, dormindo: true, hz: 0 }); k.primeira = true; k.atualizar(.03); w.kimCaido = K; engine.blur = 0; engine.lid = 0; jogador.roll = 0; jogador.tremor = 0; w.grade = { ...w.grade, sat: .42, vin: .8 };
  k.atualizar(.03); const h = k.posCabeca(); w.soltos.forEach((g, i) => { const dx = h.x - cx, dz = h.z - cz, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, e = i ? [cx + uz * .5 + ux * .1, cz - ux * .5 + uz * .1] : [h.x + uz * .3 + ux * .16, h.z - ux * .3 + uz * .16]; g.em(e[0], 0, e[1], 0).por('pe'); const q = i ? V3(cx, .2, cz) : V3(h.x, .16, h.z); g.g.rotation.y = Math.atan2(q.x - e[0], q.z - e[1]); g.olhar(() => q); }); const plano = filma(d), hl = Math.hypot(h.x - cx, h.z - cz) || 1, ux = (h.x - cx) / hl, uz = (h.z - cz) / hl; plano((t) => [[cx + (uz * 1.7 + ux * .5) * (1 + t * .05), 1.15 + t * .2, cz + (-ux * 1.7 + uz * .5) * (1 + t * .05)], [mix(cx, h.x, .45), .12, mix(cz, h.z, .45)]], 46); await d.espera(3.4); d.escurecer(5.4).catch(() => { }); await d.espera(4.6); mia = false; await d.espera(1.6); audio.ambiente({}); plano(null); A.fim(); engine.lid = 0; await d.espera(1.2);
}
