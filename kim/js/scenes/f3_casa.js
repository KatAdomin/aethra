// SÁBADO, CENAS 5 a 8 — a casa revirada: procurar a mãe, encontrar o pai no quarto e juntar as coisas para ir embora.
import { criarCasa } from '../world/casa.js';
import { criarCarroPais } from '../world/coisas.js';
import { criarKim, criarPai } from '../world/pessoas.js';
import { mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { ganhar, garantir } from '../core/inventario.js';
import { TAREFASF, PROCURA as T, CASA_DEPOIS } from '../content/final.js';
import { braco, comentarios, confirmar, pegaItem, percurso, portaLivre, somCasa } from './comum.js';
export const PX = 5.15, CALC = 18.2, LEVA = ['guitarra', 'skate', 'roupas', 'frutas']; // caminho da porta, linha da calçada, o que o Kim precisa pegar
// a casa do sábado por dentro e por fora, com o carro dos pais parado na frente
export function casaDepois() { const w = criarCasa('manha', { voltou: true, semIrmao: true, rua: true, destruida: true, hora: '09:20' }), c = criarCarroPais(w); c.position.set(3.7, -.05, 20.75); c.rotation.y = -Math.PI / 2; w.clarear(c, 3, 1.5, 24, .05); return w; }
// passos de quem anda filmado de fora
export function passosDe(w, p) { let n = 0; w.up.push(() => { n += Math.abs(p.av || 0); if (n > .72) { n = 0; const q = p.root.position; audio.passo(w.superficie?.(q.x, q.y, q.z) || 'concreto', .5); } }); }

export async function procura(d) {
  const w = d.mundo(casaDepois()), Q = 3, bm = braco(w, {}), P = w.portas; garantir('faca'); ui.preto(d.pretoV = 1); ui.tarefas('', null); audio.musica(null, 3); P.entrada.ja(false); P.kim.ja(true); P.banho.ja(true); P.pais.ajar(.3);
  const pai = w.personagem(criarPai(), 8.9, Q, 7.35, .04).por('ajoelhado'); w.pai = pai; pai.fantasma = true; const paiCab = () => { const c = pai.posCabeca(); return [c.x, c.y - .1, c.z]; };
  if (!save.tem('entrou')) await chega(d, w, bm); else { const p = save.dados.pos; jogador.colocar(p[0], p[1] + .02, p[2], p[3]); d.clarear(1.4).catch(() => { }); }

  // ---------- por dentro ----------
  somCasa(w); audio.nivel('passaros', .2); const M1 = new Missoes(TAREFASF.procura.titulo, TAREFASF.procura.itens); let M = null; const { espelhoD, ...resto } = CASA_DEPOIS; comentarios(d, w, resto); comentarios(d, w, { espelhoD }, () => !!M); portaLivre(d, w, 'kim'); portaLivre(d, w, 'banho');
  let saiu = false; w.interagir({ id: 'porta-entrada', pos: P.entrada.meio, tam: .45, raio: 1.9, rotulo: 'Sair', get obj() { return !!M?.pode('embora'); }, acao: async () => { if (!M) return d.comentar(T.portaRua); if (!M.pode('embora')) return d.comentar(T.faltam); M.concluir('embora'); saiu = true; } });
  w.interagir({ id: 'porta-pais', pos: [8.35, Q + 1.05, 2.48], tam: .45, raio: 1.9, rotulo: 'Abrir', get obj() { return M1.pode('procurar'); }, ativo: () => M1.pode('procurar') || !M.todas(), acao: async () => { if (!M1.pode('procurar')) return d.comentar(T.portaPais); await quartoDosPais(d, w, bm, pai, paiCab); M1.concluir('procurar'); coisas(); d.controle(true); } });

  // ---------- as coisas do Kim ----------
  // guitarra pelo braço na mão direita e skate debaixo do braço esquerdo: os dois ficam baixos, nos cantos da tela
  const bf = braco(w, { punho: true }), be = braco(w, { lado: -1 }), G = [.33, -.35, -.5], RG = [.12, .12, -.1], S = [-.36, -.36, -.42], RS = [.25, -.2, .1]; let g = 0, s = 0, livre = 1;
  const prendeG = () => { bf.add(w.guitarra); w.guitarra.position.set(.03, -.79, .0); w.guitarra.rotation.set(-.2, .5, -.05); w.guitarra.visible = true; }, prendeS = () => { be.add(w.skate); w.skate.position.set(.0, -.02, .02); w.skate.rotation.set(0, .06, .25 - Math.PI / 2); w.skate.visible = true; };
  w.up.push(() => { const f = jogador.passo * 4.25, b = Math.sin(f * 2) * jogador.bob * .012 + Math.sin(engine.t * 1.4) * .002, l = Math.cos(f) * jogador.bob * .008; if (g === 1) { bf.position.set(G[0] + l, G[1] + b - .5 * (1 - livre), G[2]); bf.rotation.set(...RG); bf.visible = livre > .05; bf.luz(); } if (s === 1) { be.position.set(S[0] + l, S[1] + b - .5 * (1 - livre), S[2]); be.rotation.set(...RS); be.visible = livre > .05; be.luz(); } });
  const baixa = (v) => d.anima(.4, (k) => { livre = mix(1 - v, v, k); });
  const conta = () => { M.t = `${TAREFASF.coisas.titulo} (${LEVA.filter((i) => M.feito(i)).length} de ${LEVA.length})`; M.pinta(); };
  const feito = (id) => { M.concluir(id); conta(); ganhar(d, id); d.controle(true); };
  function coisas() {
    M = new Missoes(TAREFASF.coisas.titulo, TAREFASF.coisas.itens); conta(); garantir(...LEVA.filter((i) => M.feito(i))); if (M.feito('guitarra')) { prendeG(); g = 1; } if (M.feito('skate')) { prendeS(); s = 1; } for (const i of ['roupas', 'frutas']) if (M.feito(i)) w[i].visible = false;
    const alvo = (id, rotulo, pos, tam, pega) => w.interagir({ id: 'l-' + id, pos, tam, raio: 2.1, rotulo, obj: true, ativo: () => M.pode(id), acao: async () => { d.controle(false); await pega(pos); feito(id); } });
    alvo('guitarra', 'Pegar a guitarra', [.6, Q + .6, 6.03], .4, async (p) => {
      if (s) await baixa(0); await d.olharPara([.66, Q + .75, 6.0], .5); bf.por([.4, -.55, -.3], [.2, .1, 0]); engine.cam.updateMatrixWorld(true); const c = engine.cam.worldToLocal(w.guitarra.localToWorld(engine.cam.position.clone().set(0, .72, 0))); await bf.ir(d, .5, [c.x, c.y, Math.min(-.3, c.z + .05)], [.6, .35, 0]); audio.sfx('pega', p); audio.sfx('guitarra', p, { v: .12 }); w.scene.updateMatrixWorld(true); bf.attach(w.guitarra);
      const a = w.guitarra.position.clone(), q = w.guitarra.quaternion.clone(); prendeG(); const b = w.guitarra.position.clone(), r = w.guitarra.quaternion.clone(); d.anima(.7, (k) => { w.guitarra.position.lerpVectors(a, b, k); w.guitarra.quaternion.slerpQuaternions(q, r, k); }).catch(() => { }); await bf.ir(d, .8, G, RG); g = 1; livre = s ? 0 : 1; if (s) await baixa(1); });
    alvo('skate', 'Pegar o skate', [3.05, Q + .12, 6.25], .4, async (p) => {
      const a0 = jogador.alt; if (g) await baixa(0); await d.olharPara(p, .5); be.por([-.4, -.55, -.3], [.2, -.1, 0]); d.anima(.5, (k) => { jogador.alt = mix(a0, 1.05, k); }).catch(() => { }); await be.ir(d, .5, [-.08, -.26, -.55], [-.3, -.1, 0]); audio.sfx('skate', p, { v: .1 }); w.scene.updateMatrixWorld(true); be.attach(w.skate);
      const a = w.skate.position.clone(), q = w.skate.quaternion.clone(); prendeS(); const b = w.skate.position.clone(), r = w.skate.quaternion.clone(); d.anima(.6, (k) => { w.skate.position.lerpVectors(a, b, k); w.skate.quaternion.slerpQuaternions(q, r, k); jogador.alt = mix(1.05, a0, k); }).catch(() => { }); await be.ir(d, .8, S, RS); s = 1; livre = g ? 0 : 1; if (g) await baixa(1); });
    const guarda = (obj) => async (p) => { if (g || s) await baixa(0); await pegaItem(d, w, bm, w[obj], p); if (g || s) await baixa(1); };
    alvo('roupas', 'Pegar as roupas', [.72, Q + .2, 3.42], .4, guarda('roupas')); alvo('frutas', 'Pegar as frutas', [10.7, 1.0, 1.6], .3, guarda('frutas'));
  }
  if (M1.feito('procurar')) coisas(); d.controle(true); await d.ate(() => saiu);
  // ---------- sair ----------
  d.controle(false); await percurso(d, [[PX, 7.55]], 1.3); await d.olharPara([PX, 1.3, 9], .5); P.entrada.vel = 1; P.entrada.abrir(); await d.espera(.8); d.depois(.5, () => d.escurecer(1.5).catch(() => { })); await percurso(d, [[PX, 10.2]], 1.1, { pitch: -.05 }); if (d.pretoV < 1) await d.escurecer(.4); await d.espera(.5);
}

// Kim chega pela calçada, para na frente da casa e só depois abre a porta, com cuidado
async function chega(d, w, bm) {
  const cam = engine.cam, kim = w.personagem(criarKim(), 20.6, -.03, CALC, -Math.PI / 2), r = kim.root.position, porta = w.portas.entrada; w.kim = kim; kim.fantasma = true; kim.humor(-.5); passosDe(w, kim); audio.ambiente({ vento: .5, folhas: .4, passaros: .35 }); jogador.cutscene(); ui.tarefas('', null);
  let foi = false; kim.seguir([[PX + .9, CALC], [PX, CALC - .9], [PX, 10.1]], 1.45, { fim: () => { foi = true; } });
  // de trás dele, com a casa aparecendo ao fundo
  d.clarear(2).catch(() => { }); let k = 0; const seg = (dur, f, fov) => { jogador.cutscene(); engine.ajustaFov(fov); return d.anima(dur, (_, t) => { k = t; const [p, a] = f(t); cam.position.set(...p); cam.up.set(0, 1, 0); cam.lookAt(...a); }, (x) => x); };
  await seg(6.4, (t) => [[r.x + 3.4 - t * .5, 1.75, r.z + 1.5], [r.x - 3.4, 1.35 + t * .15, r.z - 1.9 - t * 1.2]], 46); kim.olhar({ x: PX, y: 2.4, z: 9 });
  await seg(4.6, (t) => [[1.6 + t * .5, 1.35, 13.4 - t * .4], [mix(8.6, r.x, .75), 1.35, mix(16, r.z, .8)]], 42);
  { let t = 0; jogador.cutscene(); await d.ate((dt) => { t += dt; const z = r.z + 3.1; cam.position.set(PX + 1.0 + Math.max(0, Math.min(1.5, (z - 17.5) * .6)), 1.05, z); cam.up.set(0, 1, 0); cam.lookAt(PX - .1, 2.05, r.z - 2.5); engine.ajustaFov(50); return foi && t > 2; }); await d.espera(2); }
  // já pelos olhos dele, com a mão na maçaneta
  kim.root.visible = false; jogador.colocar(PX, -.05, 9.85, 0, -.04); jogador.p.y = jogador.chao(w, PX, 0, 9.85); jogador.modo = 'parado'; await d.espera(1.1); audio.sfx('coracao', null, { v: .15 }); await confirmar(d, 'Abrir a porta'); await d.olharPara([5.45, 1.08, 8.6], .7); bm.por([.34, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .7, [.12, -.16, -.52], [-.05, .15, 0]); await d.espera(.5);
  porta.vel = .32; audio.sfx('rangido', porta.meio, { v: .14 }); porta.abrir(); bm.ir(d, 1.8, [.0, -.18, -.58], [-.05, .2, 0]).then(() => bm.ir(d, .5, [.34, -.55, -.25], [.2, .1, 0])).then(() => bm.some(), () => { }); await d.olharPara([4.9, 1.2, 5], 2.2); await d.espera(1); await percurso(d, [[PX, 8.4], [5.05, 7.15]], .95, { vira: false }); audio.ambiente({ sala: .6, vento: .15, relogio: .4 });
  await d.olharPara([2.4, .6, 5.2], 1.7); await d.espera(.9); await d.olharPara([4.2, 1.6, 1.4], 1.4); await d.falar([['kim', T.mae]]); await d.espera(1.6); await d.olharPara([7.2, 1, 4.2], 1.3); await d.espera(1.3); porta.vel = 1.2; porta.abrir(false); await d.olharPara([4.3, 1.5, 3], 1.1); w.pers.splice(w.pers.indexOf(kim), 1); w.scene.remove(kim.root); save.marcar('entrou', [5.05, 0, 7.15, jogador.yaw]);
}

// a porta estava só encostada. O pai está de joelhos na frente da janela e não se vira
async function quartoDosPais(d, w, bm, pai, cab) {
  const Q = 3, cam = engine.cam, o = w.portas.pais, abre = (a, b, s) => d.anima(s, (k) => o.ajar(mix(a, b, k))); d.controle(false); await percurso(d, [[8.12, 1.85]], 1, { vira: false }); await d.olharPara([8.3, Q + 1.3, 3.4], .8); bm.por([.34, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .6, [.04, -.14, -.5], [-.05, .1, 0]); audio.sfx('rangido', o.meio, { v: .12 }); audio.nivel('relogio', 0); await abre(.3, .7, 2.2); bm.ir(d, .7, [.34, -.55, -.25], [.2, .1, 0]).then(() => bm.some(), () => { });
  await d.olharPara(cab(), 1.2); const f0 = engine.fov; await d.anima(3.6, (k) => engine.ajustaFov(mix(f0, 40, k))); for (let i = 0; i < 2; i++) { audio.sfx('coracao', null, { v: .2 + i * .1 }); await d.espera(1.05); }
  // de dentro do quarto: o Kim na fresta da porta
  const kim = w.personagem(criarKim(), 8.12, Q, 2.12, .12); w.kim = kim; kim.fantasma = true; kim.humor(-1.2); kim.olhar(pai.posCabeca()); jogador.cutscene(); engine.ajustaFov(34); let t = 0, recua = false; const olho = (dt) => { t += dt; cam.position.set(8.62, Q + 1.12, 6.5 + t * .05); cam.up.set(0, 1, 0); cam.lookAt(8.22, Q + 1.12, 2.1); };
  d.depois(2.4, () => { recua = true; audio.passo('madeira', .35); }); await d.ate((dt) => { olho(dt); if (recua) { kim.root.position.z = Math.max(1.55, kim.root.position.z - dt * .3); kim.po = { medo: true }; } return t > 4.6; }); w.pers.splice(w.pers.indexOf(kim), 1); w.scene.remove(kim.root);
  // recua sem fazer barulho e desvia o olhar
  jogador.colocar(8.12, Q, 1.6, 0, 0); jogador.modo = 'parado'; engine.ajustaFov(52); jogador.aplicar(0); { const [a, b] = jogador.mirar(...cab()); jogador.yaw = a; jogador.pitch = b; } d.anima(2.6, (k) => engine.ajustaFov(mix(52, 68, k))).catch(() => { }); audio.sfx('coracao', null, { v: .3 }); await percurso(d, [[7.55, 1.5]], .5, { vira: false }); await d.olharPara([6.2, Q + .3, 1.7], 1.2); await d.espera(.5); audio.sfx('coracao', null, { v: .2 }); await percurso(d, [[6.7, 1.7]], .9, { vira: false }); await d.olharPara([2.6, Q + 1.2, 2.1], 1); audio.nivel('relogio', .15);
}
