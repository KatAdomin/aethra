// HORA DE DAR TCHAU — ponto de entrada: menu, pausa, opções e laço do jogo.
import { engine, toque } from './core/engine.js';
import { entrada, iniciarEntrada } from './core/input.js';
import { jogador } from './core/player.js';
import { audio } from './core/audio.js';
import { ui } from './core/ui.js';
import { save } from './core/save.js';
import { Diretor } from './core/director.js';
import { CENAS, CAPITULOS, PARTES } from './scenes/index.js';
import { menuMundo } from './scenes/menu.js';

const $ = ui.$, d = new Diretor(); let estado = 'menu', ant = 0, voltaOp = 'menu', voltaCenas = 'menu', camMenu = null;
document.body.classList.toggle('toque', toque);
const telas = ['#menu', '#pausa', '#opcoes', '#cenas'], tela = (id) => telas.forEach((t) => ui.mostra(t, t === id));

function menu() {
  d.abortar(); ui.limpar(); ui.hud(false); entrada.ativo = false; entrada.destravar(); entrada.zerar(); estado = 'menu'; tela('#menu');
  // capítulo novo desde a última vez: 'Continuar' abre a primeira cena dele
  const s = save.dados, CAPS = Object.keys(CAPITULOS), ult = CAPS.filter((c) => save.terminou(c)).pop(), novo = CAPS[CAPS.indexOf(ult) + 1]; if (!s.cena && ult && novo) save.finalizar(ult, primeira(novo).id);
  const i = CENAS.findIndex((c) => c.id === s.cena), tem = i >= 0, cap = CAPITULOS[tem ? CENAS[i].cap : ult || 'prologo']; $('#m-cont').style.display = tem ? '' : 'none'; $('#menu .tit p').innerHTML = `<b>${cap.nome}</b> ${cap.frase || ''}`;
  $('#m-nota').textContent = tem ? `Parou em: ${cap.nome}, ${CENAS[i].nome}` : toque ? 'Melhor com o celular deitado e com fones de ouvido.' : 'Melhor com fones de ouvido.';
  const m = menuMundo(); d.mundo(m.mundo); camMenu = m.camera; ui.preto(d.pretoV = 1); audio.musica('menu'); audio.ambiente({ sala: .5, passaros: .35, vento: .2 }); let t = 0; const tk = d.vivo; d.processo((dt) => { t += dt; ui.preto(d.pretoV = Math.max(0, 1 - t / 2)); return t > 2 || tk !== d.vivo; }).catch(() => { });
}
async function jogar(i, retomar) {
  await audio.iniciar(); audio.volumes(save.opcoes); if (toque) telaCheia(); tela(null); ui.limpar(); audio.musica(null); d.pretoV = 1; ui.preto(1); estado = 'jogo'; camMenu = null; ui.hud(true); entrada.zerar(); entrada.ativo = true; entrada.travar(); $('#cv').focus?.();
  d.rodar(CENAS, i, fim, retomar);
}
const primeira = (cap) => CENAS.find((c) => c.cap === cap);
let segue = -1; // cena que abre o próximo capítulo
function fim(cap, prox) { segue = prox; save.finalizar(cap, prox >= 0 ? CENAS[prox].id : null); estado = 'fim'; entrada.ativo = false; entrada.destravar(); ui.hud(false); $('#fim h2').textContent = CAPITULOS[cap].fim; const b = $('#f-prox'); b.style.display = prox >= 0 ? '' : 'none'; if (prox >= 0) { b.textContent = `Continuar: ${CAPITULOS[CENAS[prox].cap].nome}`; setTimeout(() => b.focus({ preventScroll: true }), 50); } $('#f-novo').textContent = cap === 'prologo' ? 'Jogar o prólogo de novo' : 'Jogar este capítulo de novo'; $('#f-novo').dataset.i = CENAS.indexOf(primeira(cap)); ui.mostra('#fim'); }
function telaCheia() { const e = document.documentElement; try { const p = (e.requestFullscreen || e.webkitRequestFullscreen)?.call(e, { navigationUI: 'hide' }); p?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => { })).catch(() => { }); } catch { } }
function pausar() { if (estado !== 'jogo') { if (estado === 'pausa') voltar(); return; } estado = 'pausa'; entrada.zerar(); entrada.ativo = false; entrada.destravar(); audio.suspender(true); ui.hud(false); tela('#pausa'); $('#p-volta').focus({ preventScroll: true }); }
function voltar() { if (estado !== 'pausa') return; tela(null); audio.suspender(false); estado = 'jogo'; ui.hud(true); entrada.ativo = true; if (!$('#quiz').classList.contains('on') && !$('#carta').classList.contains('on') && !$('#violao').classList.contains('on')) entrada.travar(); }
entrada.aoPausar = pausar;
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (estado === 'jogo') pausar(); else audio.suspender(true); } else if (estado !== 'pausa') audio.suspender(false); });

function opcoes(de) {
  voltaOp = de; tela('#opcoes'); const o = save.opcoes, f = (k, n, a, b, p) => `<label for="o-${k}">${n}<input id="o-${k}" type="range" min="${a}" max="${b}" step="${p}" value="${o[k]}"></label>`;
  $('#ops').innerHTML = f('sens', toque ? 'Velocidade da câmera' : 'Sensibilidade do mouse', .3, 2.2, .05) + f('geral', 'Volume geral', 0, 1, .05) + f('musica', 'Música', 0, 1, .05) + f('efeitos', 'Sons e ambiente', 0, 1, .05) + f('texto', 'Velocidade do texto', .6, 2, .1) + `<label for="o-q">Qualidade gráfica<select id="o-q">${[['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']].map(([v, n]) => `<option value="${v}" ${engine.q === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
  for (const k of ['sens', 'geral', 'musica', 'efeitos', 'texto']) $('#o-' + k).addEventListener('input', (e) => { save.opcao(k, +e.target.value); if (k === 'sens') entrada.sens = +e.target.value; else audio.volumes(save.opcoes); });
  $('#o-q').addEventListener('change', (e) => { save.opcao('qualidade', e.target.value); engine.qualidade(e.target.value); });
}
const clic = (id, f) => $(id).addEventListener('click', async () => { await audio.iniciar(); audio.sfx('clique'); f(); });
clic('#m-novo', () => { save.novo(); jogar(0, false); }); clic('#m-cont', () => jogar(Math.max(0, CENAS.findIndex((c) => c.id === save.dados.cena)), true)); clic('#m-op', () => opcoes('menu')); clic('#p-op', () => opcoes('pausa')); clic('#p-volta', voltar); clic('#p-menu', () => { audio.suspender(false); menu(); }); clic('#o-ok', () => tela('#' + voltaOp)); clic('#c-ok', () => tela('#' + voltaCenas));
// todas as cenas ficam abertas desde o começo; começar uma delas troca o ponto do 'Continuar'
function cenas(de) {
  voltaCenas = de; const atual = de === 'pausa' ? d.cena?.cap : (CENAS.find((c) => c.id === save.dados.cena) || {}).cap;
  $('#lcap').innerHTML = Object.entries(CAPITULOS).map(([k, c]) => `<button data-c="${k}">${c.nome}</button>`).join('');
  $('#lcap').querySelectorAll('button').forEach((e) => e.addEventListener('click', () => { audio.sfx('clique'); lista(e.dataset.c); }));
  lista(atual || 'prologo'); tela('#cenas');
}
function lista(cap) {
  $('#lcap').querySelectorAll('button').forEach((e) => e.setAttribute('aria-pressed', e.dataset.c === cap)); const b = (i, n, p = '') => `<button data-i="${i}" data-p="${p}">${n}</button>`;
  $('#lc').innerHTML = CENAS.map((x, i) => x.cap !== cap ? '' : b(i, x.nome) + (PARTES[x.id] || []).map(([n], p) => b(i, `${x.nome}: ${n}`, p)).join('')).join(''); $('#lc').scrollTop = 0;
  $('#lc').querySelectorAll('button').forEach((e) => e.addEventListener('click', () => {
    const i = +e.dataset.i, p = e.dataset.p === '' ? null : PARTES[CENAS[i].id][+e.dataset.p]; audio.suspender(false); save.novo();
    if (p) { save.cena(CENAS[i].id, i); for (const m of p[1]) save.marcar(m, p[2]); } jogar(i, !!p);
  }));
}
clic('#m-cenas', () => cenas('menu')); clic('#p-cenas', () => cenas('pausa'));
clic('#f-menu', menu); clic('#f-novo', () => { save.novo(); jogar(+$('#f-novo').dataset.i || 0, false); }); clic('#f-prox', () => { if (segue >= 0) { save.novo(); jogar(segue, false); } });
// o navegador só libera áudio depois do primeiro toque
addEventListener('pointerdown', () => { if (!audio.ok) audio.iniciar().then(() => audio.volumes(save.opcoes)); }, { once: true });

function quadro(dt) {
  if (estado !== 'pausa') {
    d.atualizar(dt); const w = engine.mundo;
    if (w) { if (camMenu && (estado === 'menu')) camMenu(engine.t); else jogador.atualizar(dt, w); w.atualizar(dt, engine.cam); d.interacoes(dt); if (camMenu && estado === 'menu') camMenu(engine.t); }
    audio.atualizar(dt);
  }
  engine.render(estado === 'pausa' ? 0 : dt);
}
function laco(t) { requestAnimationFrame(laco); if (window.__manual) return; const dt = Math.min(.05, (t - ant) / 1000 || 0); engine.medir((t - ant) / 1000 || 0); ant = t; quadro(dt); }

try {
  const o = save.opcoes; engine.iniciar($('#cv'), o.qualidade || (toque ? 'media' : 'alta')); entrada.sens = o.sens; iniciarEntrada($('#cv'));
  menu(); requestAnimationFrame(laco);
} catch (e) { console.error(e); $('#erro').textContent = 'Este navegador não conseguiu abrir o 3D (WebGL). Tente atualizar o navegador ou ligar a aceleração gráfica nas configurações.'; ui.mostra('#erro'); }
// ganchos usados pelos testes automáticos
window.__kim = { engine, d, jogador, entrada, audio, save, ui, CENAS, jogar, menu, quadro, get estado() { return estado; } };
