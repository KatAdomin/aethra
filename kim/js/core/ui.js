// INTERFACE — tarefas, falas, narração, carta, celular, quiz, cronômetro e telas.
import { entrada } from './input.js';
import { audio } from './audio.js';
import { toque, engine } from './engine.js';
import { save } from './save.js';
import { THREE } from './kit.js';
const $ = (s) => document.querySelector(s), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const ui = {
  $, vozes: {},
  mostra(id, on = true) { $(id).classList.toggle('on', !!on); },
  // ----- tarefas -----
  tarefas(tit, lista) {
    const el = $('#tarefas'); if (!lista?.length) { el.classList.remove('on'); return; }
    const novo = el.dataset.t !== tit + lista.map((t) => t.txt).join(); el.dataset.t = tit + lista.map((t) => t.txt).join();
    el.innerHTML = `<h2>${esc(tit)}</h2><ul>${lista.map((t) => `<li class="${t.ok ? 'ok' : ''}"><i></i><span>${esc(t.txt)}</span></li>`).join('')}</ul>`; el.classList.add('on');
    if (novo) { el.classList.remove('nova'); void el.offsetWidth; el.classList.add('nova'); audio.sfx('nota'); }
  },
  // ----- dica de interação -----
  dica(rot) {
    if (this._d === rot) return; this._d = rot; const d = $('#dica'), b = $('#b-acao');
    if (toque) { b.classList.toggle('on', !!rot); if (rot) b.querySelector('span').textContent = rot; d.classList.remove('on'); } else { if (rot) d.querySelector('span').textContent = rot; d.classList.toggle('on', !!rot); }
    $('#mira').classList.toggle('foco', !!rot);
  },
  // ----- falas -----
  // devolve um objeto que o diretor atualiza a cada quadro
  fala(quem, txt, { pensa = false, tom = 1, pos = null, grita = false } = {}) {
    const el = $('#fala'); el.className = 'on' + (pensa ? ' pensa' : '') + (grita ? ' grita' : ''); el.querySelector('b').textContent = quem || ''; el.querySelector('b').style.display = quem ? '' : 'none'; const p = el.querySelector('p'); p.innerHTML = `<span></span><s>${esc(txt)}</s>`; const a = p.children[0], c = p.children[1];
    let n = 0, sil = 0, espera = 0; const L = txt.length, vel = (grita ? 52 : 34) * (save.opcoes.texto || 1); $('#fala u').classList.remove('on');
    return {
      fim: false,
      passo: (dt) => { if (n >= L) return; if (espera > 0) { espera -= dt; return; } const k = Math.floor(n); n = Math.min(L, n + dt * vel); const m = Math.floor(n); if (m > k) { a.textContent = txt.slice(0, m); c.textContent = txt.slice(m); const ch = txt[m - 1]; if (/[.!?…]/.test(ch) && m < L) espera = .28; else if (ch === ',') espera = .13; if (!pensa && tom && /[a-zà-ú]/i.test(ch) && m - sil >= 3) { sil = m; audio.silaba(tom, grita ? .42 : .13, pos); } } },
      completa() { n = L; a.textContent = txt; c.textContent = ''; }, get cheio() { return n >= L; }, pronto() { $('#fala u').classList.add('on'); }, get falando() { return !pensa && n < L && espera <= 0; }, dur: L / vel + 1.4 + L * .022,
    };
  },
  semFala() { $('#fala').classList.remove('on'); },
  // ----- narração em tela escura -----
  narra(txt) { const n = $('#narra'); n.innerHTML = txt.split(/\s+/).map((w, i) => `<span style="animation-delay:${(i * .075).toFixed(2)}s">${esc(w)}</span>`).join(' '); n.className = 'on'; return txt.split(/\s+/).length * .075 + .8; },
  semNarra() { $('#narra').className = ''; }, continuar(on) { $('#cont').classList.toggle('on', on); },
  preto(v) { $('#preto').style.opacity = v; },
  // ----- carta -----
  carta(txt) { $('#carta .txt').innerHTML = txt.map((p) => `<p>${esc(p)}</p>`).join(''); this.mostra('#carta'); }, semCarta() { this.mostra('#carta', false); },
  // ----- celular -----
  celular(nome, est) { $('#cel b').textContent = nome; $('#cel small').textContent = est; this.mostra('#cel'); }, semCelular() { this.mostra('#cel', false); },
  // ----- quiz -----
  quiz(q, n, tot, cb) {
    const el = $('#quiz'); el.innerHTML = `<header><b>Pergunta ${n} de ${tot}</b></header><h3>${esc(q.pergunta)}</h3><div>${q.opcoes.map((o, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>`; el.classList.add('on');
    const f = (i) => { if (this._qz !== f || !q.opcoes[i]) return; this._qz = null; entrada.aoNumero = null; [...el.querySelectorAll('button')].forEach((b, k) => { b.disabled = true; if (k === q.certa) b.classList.add('certa'); else if (k === i) b.classList.add('errada'); }); cb(i); }; this._qz = f; entrada.aoNumero = f; el.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => f(+b.dataset.i)));
  }, semQuiz() { $('#quiz').classList.remove('on'); entrada.aoNumero = null; this._qz = null; },
  // escolha simples, no mesmo quadro das perguntas. Sem certo nem errado
  escolha(titulo, opcoes, cb) {
    const el = $('#quiz'); el.innerHTML = `<h3>${esc(titulo)}</h3><div class="tres">${opcoes.map((o, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>`; el.classList.add('on');
    const f = (i) => { if (this._qz !== f || !opcoes[i]) return; this.semQuiz(); cb(i); }; this._qz = f; entrada.aoNumero = f; el.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => f(+b.dataset.i)));
  },
  // tira de fotos, por cima de tudo
  foto(img) { if (img) $('#foto img').src = img; this.mostra('#foto', !!img); },
  // lanterna: null = não tem
  luz(on) { document.body.classList.toggle('temluz', on !== null); $('#b-luz').classList.toggle('on', !!on); $('#dluz span').textContent = on ? 'Apagar a lanterna' : 'Acender a lanterna'; },
  // ----- mensagens ----- lista: [{txt, hora, est}] já enviadas; rascunho aparece no campo de baixo
  mensagens({ nome, lista = [], rascunho = '', botao = false }) { const e = $('#msg'); e.querySelector('header b').textContent = nome; e.querySelector('header i').textContent = nome[0]; e.querySelector('.conv').innerHTML = lista.map((m) => `<p>${esc(m.txt)}<small>${esc(m.hora || '')}</small></p>${m.est ? `<em>${esc(m.est)}</em>` : ''}`).join(''); e.querySelector('footer span').textContent = rascunho; e.querySelector('footer span').classList.toggle('vazio', !rascunho); $('#msg-ok').classList.toggle('on', botao); this.mostra('#msg'); }, semMensagens() { this.mostra('#msg', false); },
  // ----- inventário ----- aviso de item novo (não segura o jogo) e a lista
  item({ nome, txt, icone, tipo = 'Novo item' }) { const e = $('#item'); e.querySelector('small').textContent = tipo; e.querySelector('i').innerHTML = icone; e.querySelector('b').textContent = nome; e.querySelector('span').textContent = txt; e.querySelector('em').innerHTML = toque ? '' : '<kbd>I</kbd> inventário'; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }, semItem() { this.mostra('#item', false); },
  temItens(on) { document.body.classList.toggle('temitens', on); },
  // notas: papéis que o Kim guardou, na mesma tela; aoUsar(id) e aoLer(id) respondem aos botões
  inventario(lista, { notas = [], vida = 100, mae = [], pode = true, aoUsar, aoLer, aoAgir } = {}) {
    this.semItem(); $('#li').innerHTML = lista.length ? lista.map((i) => `<li><i>${i.icone}</i><div><b>${esc(i.nome)}</b><span>${esc(i.txt)}</span>${i.usar ? `<button data-u="${i.id}"${vida >= 100 ? ' disabled' : ''}>${esc(vida >= 100 ? 'Vida cheia' : i.usar)}</button>` : ''}${(i.acoes || []).map(([a, t]) => `<button data-a="${i.id}:${a}"${pode || ['ver', 'abrir'].includes(a) ? '' : ' disabled'}>${esc(t)}</button>`).join('')}</div></li>`).join('') : '<li class="vazio">Kim ainda não está levando nada.</li>';
    $('#ln').innerHTML = notas.length ? `<h3>Notas</h3>${notas.map((n) => `<button data-n="${n.id}">${esc(n.nome)}</button>`).join('')}` : ''; $('#inv-vida').classList.toggle('on', vida < 100); this.vida(vida);
    if (mae.length) $('#ln').innerHTML += `<h3>Na bolsa da mãe</h3><p>${mae.map((m) => esc(m.nome)).join(', ')}</p>`; $('#li').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => b.dataset.a ? aoAgir?.(...b.dataset.a.split(':')) : aoUsar?.(b.dataset.u))); $('#ln').querySelectorAll('button[data-n]').forEach((b) => b.addEventListener('click', () => aoLer?.(b.dataset.n)));
  },
  // ----- vida ----- a barra só aparece enquanto o Kim está machucado
  vida(v) { for (const e of document.querySelectorAll('.barra i')) e.style.width = v + '%'; if (v < 100) document.body.classList.add('ferido'); else if (document.body.classList.contains('ferido')) { clearTimeout(this._tv); this._tv = setTimeout(() => document.body.classList.remove('ferido'), 1600); } },
  // ----- skate ----- botão no celular e lembrete da tecla no computador. null = sem skate por perto
  skate(estado) { document.body.classList.toggle('temskate', estado !== null); if (estado === null) return; const t = estado ? 'Guardar o skate' : 'Usar o skate'; $('#b-skate').setAttribute('aria-label', t); $('#b-skate').classList.toggle('on', estado); $('#dskate span').textContent = t; },
  // ----- marcadores no mundo ----- [{p, txt, icone}]: nome flutuando sobre um lugar; fora da tela, encosta na borda
  marcos(lista) {
    const h = $('#marcos'); while (h.children.length < lista.length) { const e = document.createElement('div'); e.innerHTML = '<i></i><span></span>'; h.appendChild(e); } const v = this._v3 ||= new THREE.Vector3(), W = innerWidth, H = innerHeight;
    [...h.children].forEach((e, k) => { const o = lista[k]; e.classList.toggle('on', !!o); if (!o) return; const q = o.icone || ''; if (e._q !== q) { e._q = q; e.querySelector('i').innerHTML = q; } if (e._t !== o.txt) { e._t = o.txt; e.querySelector('span').textContent = o.txt || ''; } v.copy(o.p).project(engine.cam); const tras = v.z > 1; let x = v.x, y = v.y; if (tras) { x = -x; y = -.1; if (Math.abs(x) < 1) x = x < 0 ? -1 : 1; }
      const mx = 1 - 74 / W * 2 * .9, fora = tras || Math.abs(x) > mx; x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-.45, Math.min(.72, y)); e.classList.toggle('fora', fora); e.style.transform = `translate(${((x * .5 + .5) * W).toFixed(1)}px,${((-y * .5 + .5) * H).toFixed(1)}px)`; });
  },
  // título que passa sobre o preto e a história continua
  titulo(t) { const e = $('#titulo'); if (t) e.textContent = t; e.classList.toggle('on', !!t); },
  // instrução curta no pé da tela, enquanto o Kim segura alguma coisa
  legenda(t) { const e = $('#legenda'); if (t) e.textContent = t; e.classList.toggle('on', !!t); },
  hora(t) { const e = $('#hora'); if (t) e.textContent = t; e.classList.toggle('on', !!t); },
  // barulho que o Kim está fazendo: cinco risquinhos no pé da tela. null = some; alerta = alguém acordou
  ruido(v, alerta = false) { const e = $('#ruido'); if (!e) return; e.classList.toggle('on', v !== null); if (v === null) return; e.classList.toggle('alto', v > .7); e.classList.toggle('alerta', alerta); const n = Math.round(v * 5 + .2); if (e._n !== n) { e._n = n; [...e.children].forEach((b, i) => b.classList.toggle('on', i < n)); } },
  // os gatos avisando que o fazendeiro está perto: 0 = quieto, 1 a 3 = cada vez mais urgente
  alerta(n) { const e = $('#alerta'); if (!e || e._n === n) return; e._n = n; e.className = n ? 'on n' + n : ''; },
  gato(on) { document.body.classList.toggle('gato', on); entrada.gato = on; },
  placar(t) { $('#crono span').textContent = t || ''; },
  crono(s) { const c = $('#crono'); if (s === null) { c.classList.remove('on'); this.placar(''); return; } c.classList.add('on'); const t = Math.max(0, Math.ceil(s)); if (c._t !== t) { c._t = t; c.querySelector('b').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; c.classList.toggle('fim', t <= 8); } },
  // ----- pontos discretos sobre objetos e colega de time -----
  pontos(lista) {
    const h = $('#pontos'); while (h.children.length < lista.length) h.appendChild(document.createElement('i')); const v = this._v ||= new THREE.Vector3();
    [...h.children].forEach((e, k) => { const o = lista[k]; if (!o) { e.style.display = 'none'; return; } v.copy(o.p).project(engine.cam); const fora = v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1; if (fora) { e.style.display = 'none'; return; } e.style.display = ''; e.className = (o.alvo ? 'alvo ' : '') + (o.foco ? 'foco' : ''); e.style.opacity = o.a; e.style.transform = `translate(${((v.x * .5 + .5) * innerWidth).toFixed(1)}px,${((-v.y * .5 + .5) * innerHeight).toFixed(1)}px)`; });
  },
  colega(p, nome, so = false) { // so: mostra apenas quando está fora da tela
    const e = $('#colega'); if (!p) { e.classList.remove('on'); return; } const v = (this._v2 ||= new THREE.Vector3()).copy(p).project(engine.cam), tras = v.z > 1; let x = v.x, y = v.y; const fora = tras || Math.abs(x) > .92 || Math.abs(y) > .9;
    if (!fora) { e.className = so ? '' : 'on perto'; } else { if (tras) { x = -x; y = -.2; } const k = Math.max(Math.abs(x) / .9, .001); x = x / k; y = Math.max(-.35, Math.min(.35, y / k)); e.className = 'on ' + (x > 0 ? 'dir' : 'esq'); } e.querySelector('span').textContent = nome; e.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(-y * .5 + .5) * innerHeight}px)`;
  },
  hud(on) { document.body.classList.toggle('jogando', on); }, livre(on) { document.body.classList.toggle('anda', on); }, bola(on) { document.body.classList.toggle('bola', on); entrada.bola = on; },
  limpar() { this.semFala(); this.semNarra(); this.continuar(false); this.semCarta(); this.semCelular(); this.semQuiz(); this.crono(null); this.semMensagens(); this.semItem(); this.hora(null); this.legenda(null); this.mostra('#violao', false); this.colega(null); this.pontos([]); this.dica(null); this.tarefas('', null); this.bola(false); this.livre(false); this.mostra('#fim', false); this.skate(null); this.luz(null); this.mostra('#foto', false); this.marcos([]); this.titulo(null); this.ruido(null); this.alerta(0); this.gato(false); document.body.classList.remove('lama'); $('#tarefas').dataset.t = ''; },
};
