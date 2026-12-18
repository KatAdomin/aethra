import { h, $, $$, toast, pickImage, uploadImage, uploadModel, pickFile, timeLabel, ask, store } from './util.js';
import { Net } from './net.js';
import { HandPanel, Library, editNote } from './objects.js';
import { MapView } from './map.js';
import { Sheets } from './sheets.js';
import { SYSTEMS } from './systems.js';
import { rollFormula } from './dice.js';
import { LocalNet } from './local.js';
import { MAX_SEATS, seatName } from './seats.js';
import { sfx, sound, unlockSound } from './sounds.js';
import { openSettings } from './settings.js';
import { GmScreen } from './gmscreen.js';
import { THEMES } from './themes.js';
import { boardImage } from './gameart.js';

const LOCAL = !!globalThis.MESA_LOCAL;   // versão de teste do artefato: tudo roda neste navegador

// ---------- vista: mesa 3D ou mapa 2D ----------
const LS_VIEW = 'mesa.vista';
function webglOk() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch { return false; }
}
function want3d() { return store('local', LS_VIEW) !== '2d' && webglOk(); }
// começa a baixar a mesa 3D já na tela inicial, para ela estar pronta quando a pessoa entrar
const load3d = () => import('./table3d.js');
const loadExplore = () => import('./explore3d.js');
if (want3d()) load3d().catch(() => {});

const LS_NAME = 'mesa.name';
const LS_ROOMS = 'mesa.rooms';
const LS_PANEL = 'mesa.painel';
const SS_CURRENT = 'mesa.current';

const app = {
  state: null,
  log: [],
  net: null,
  map: null,
  sheets: null,
  masterView: null,       // mapa que o mestre está olhando (pode não ser o dos jogadores)
  get isMaster() { return !!this.state && this.state.you === this.state.masterId; },
  viewSceneId() {
    const st = this.state;
    if (!st) return null;
    if (this.isMaster && this.masterView && st.scenes.some(s => s.id === this.masterView)) return this.masterView;
    return st.activeSceneId;
  },
  get me() { return this.state?.players.find(p => p.id === this.state.you); },
  get diceLocked() { return !this.isMaster && !!this.me?.diceLocked; },
  checkDice() {
    if (this.diceLocked) { toast('🔒 O mestre bloqueou seus dados por enquanto', 'error'); return false; }
    return true;
  },
  // die = número de lados quando veio de um botão de dado (aí clicar em outro dado junta os dois na mão)
  roll(formula, label = '', die = 0) {
    if (!this.checkDice()) return;
    try { rollFormula(formula, () => 1); } catch (e) { toast(e.message, 'error'); return; }
    sendRoll({ formula, label, hidden: $('#hiddenRoll').checked }, { formula, label, die });
  },
  // Rolagem de um campo da ficha: o servidor monta a fórmula com os valores e os efeitos (buffs/debuffs).
  rollSheet(sheetId, fieldId) {
    if (!this.checkDice()) return;
    const sh = this.state?.sheets.find(s => s.id === sheetId);
    const f = sh?.sections.flatMap(s => s.fields).find(x => x.id === fieldId);
    sendRoll({ sheetId, fieldId, hidden: $('#hiddenRoll').checked }, { formula: f?.roll || '1d20', label: f?.label || '' });
  },
  rollRequest(id) {
    const r = this.state?.requests.find(q => q.id === id);
    sendRoll({ requestId: id, hidden: $('#hiddenRoll').checked }, { formula: r?.formula || '1d20', label: r?.label || '' });
  },
  addMap: () => addMap(),
};

// ---------- sessões guardadas ----------
const savedRooms = () => { try { return JSON.parse(store('local', LS_ROOMS)) || []; } catch { return []; } };
function rememberRoom(session, isMaster) {
  const list = savedRooms().filter(r => !(r.code === session.code && r.playerId === session.playerId));
  list.unshift({ ...session, isMaster, time: Date.now() });
  store('local', LS_ROOMS, JSON.stringify(list.slice(0, 12)));
}
function forgetRoom(code, playerId) {
  store('local', LS_ROOMS, JSON.stringify(savedRooms().filter(r => !(r.code === code && r.playerId === playerId))));
}

// ---------- tela inicial ----------
function showLanding(msg = '') {
  $('#table').classList.add('hidden');
  $('#landing').classList.remove('hidden');
  $('#landingMsg').textContent = msg;
  const list = LOCAL ? [] : savedRooms();
  $('#recentBox').classList.toggle('hidden', !list.length);
  $('#recentList').replaceChildren(...list.map(r => h('li', {},
    h('button', { class: 'btn recent-btn', onclick: () => enter({ t: 'resume', code: r.code, playerId: r.playerId, secret: r.secret }) },
      h('b', {}, r.code), ` · ${r.name}${r.isMaster ? ' (mestre)' : ''}`),
    h('button', { class: 'btn ghost small', title: 'Esquecer', onclick: () => { forgetRoom(r.code, r.playerId); showLanding(); } }, '✕'))));
}

function initLanding() {
  $('#systemSelect').replaceChildren(...Object.entries(SYSTEMS).filter(([k]) => k !== 'vazia')
    .map(([k, s]) => h('option', { value: k }, s.name)));
  $('#themeSelect').replaceChildren(...THEMES.map(([k, n]) => h('option', { value: k }, n)));
  $('#nameInput').value = store('local', LS_NAME) || '';
  const hashCode = location.hash.replace('#', '').toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(hashCode)) $('#codeInput').value = hashCode;

  const getName = () => {
    const n = $('#nameInput').value.trim();
    if (!n) { $('#landingMsg').textContent = 'Escreva seu nome primeiro.'; $('#nameInput').focus(); return null; }
    store('local', LS_NAME, n);
    return n;
  };
  $('#createBtn').onclick = () => { const name = getName(); if (name) enter({ t: 'create', name, system: $('#systemSelect').value, theme: $('#themeSelect').value }); };
  const join = async () => {
    const name = getName(); if (!name) return;
    const code = $('#codeInput').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) { $('#landingMsg').textContent = 'O código tem 6 letras/números.'; return; }
    // Se já entrou nessa sala neste aparelho, volta com o mesmo jogador.
    const prev = savedRooms().find(r => r.code === code && !r.isMaster && r.name === name) || savedRooms().find(r => r.code === code);
    if (prev && await ask(`Você já entrou na sala ${code} como "${prev.name}". Voltar com esse personagem?`, { ok: 'Voltar', cancel: 'Entrar como novo' })) {
      return enter({ t: 'resume', code, playerId: prev.playerId, secret: prev.secret });
    }
    enter({ t: 'join', code, name });
  };
  $('#joinBtn').onclick = join;
  $('#codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
  $('#codeInput').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
}

function enter(first) {
  $('#landingMsg').textContent = 'Conectando…';
  app.net.start(first);
}

// ---------- mensagens do servidor ----------
// mapas de jogos prontos não têm imagem enviada: o tabuleiro é desenhado aqui
function withBoards(st) {
  if (st?.scenes) st.scenes = st.scenes.map(s => (s.board && !s.image ? { ...s, image: boardImage(s.board) } : s));   // cópia: não mexe na sala
  return st;
}

function onMessage(m) {
  if (m.t === 'welcome' || m.t === 'state') withBoards(m.state);
  if (m.t === 'welcome') {
    app.state = m.state;
    app.log = m.log;
    if (SYSTEMS[m.state.system]) app.sheets.templateChoice = m.state.system;
    if (!LOCAL) {
      rememberRoom(m.session, m.state.you === m.state.masterId);
      store('session', SS_CURRENT, JSON.stringify(m.session));
      history.replaceState(null, '', '#' + m.session.code);
    }
    $('#landing').classList.add('hidden');
    $('#table').classList.remove('hidden');
    renderAll();
    renderLog(true);
    return;
  }
  if (m.t === 'state') {
    app.state = m.state;
    renderAll();
    return;
  }
  if (m.t === 'log') {
    app.log.push(m.entry);
    if (app.log.length > 300) app.log.shift();
    const e = m.entry;
    if (e.attack) app.explore?.onLog(e);
    if (e.sfx && sfx[e.sfx]) sfx[e.sfx]();
    else if (e.type === 'chat' && e.from !== app.state?.you) sfx.ping();
    const notify = () => {
      const chatOpen = $('[data-panel="chat"]').classList.contains('active') && !$('#side').classList.contains('collapsed');
      if (chatOpen || e.type === 'system') return;
      if (e.type === 'roll') toast(`🎲 ${e.name}${e.label ? ' · ' + e.label : ''}: ${e.total}${e.outcome ? ' — ' + e.outcome.text : ''}`);
      else toast(`${e.name}: ${e.text.slice(0, 80)}`);
      $('[data-tab="chat"]').classList.add('unread');
    };
    // Rolagem com dados 3D: o chat mostra "rolando…" e o número só aparece quando os dados param.
    if (e.type === 'roll' && dice3dOn() && e.dice?.length && document.visibilityState !== 'hidden') {
      pendingRolls.add(e);
      appendLog(e);
      let shown = false;
      const reveal = () => {
        if (shown) return;
        shown = true;
        pendingRolls.delete(e);
        const old = logEls.get(e);
        if (old?.isConnected) { const el = entryEl(e); logEls.set(e, el); old.replaceWith(el); }
        notify();
      };
      playDice(e).then(reveal, reveal);
      setTimeout(reveal, 15000);     // garantia: nunca fica escondido para sempre
      return;
    }
    appendLog(e);
    if (e.type === 'roll') playDice(e);
    notify();
    return;
  }
  if (m.t === 'tok') { app.map.moveTokenRemote(m.id, m.x, m.y); app.explore?.moveTokenRemote(m.id, m.x, m.y); return; }
  if (m.t === 'hand') { if (app.map === app.map3d) app.map3d.remoteHand(m); return; }
  if (m.t === 'kicked') {
    const s = app.net.session;
    if (s) forgetRoom(s.code, s.playerId);
    leave('O mestre removeu você da sala.');
    return;
  }
  if (m.t === 'error') {
    if (m.fatal) {
      if (m.forget && app.net.pending?.code) forgetRoom(app.net.pending.code, app.net.pending.playerId);
      store('session', SS_CURRENT, null);
      app.net.stop();
      app.state = null;
      showLanding(m.msg);
    } else toast(m.msg, 'error');
  }
}

function onStatus(s) {
  const dot = $('#connDot');
  dot.className = 'conn ' + s;
  dot.title = s === 'online' ? 'Conectado' : s === 'connecting' ? 'Conectando…' : 'Sem conexão — tentando de novo';
}

function leave(msg = '') {
  if (LOCAL) app.net.reset();
  store('session', SS_CURRENT, null);
  app.net.stop();
  app.state = null;
  app.masterView = null;
  app.sheets.close();
  if (!LOCAL) history.replaceState(null, '', location.pathname);
  showLanding(msg);
}

// ---------- desenho geral ----------
function renderAll() {
  const st = app.state;
  if (!st) return;
  document.body.classList.toggle('is-master', app.isMaster);
  $('#roomCode').textContent = st.code;
  $('#roleChip').textContent = app.isMaster ? 'Mestre' : 'Jogador';
  $('#hiddenRollLabel').textContent = app.isMaster ? 'Rolagem secreta (só você vê)' : 'Rolagem secreta (só você e o mestre veem)';
  $('#inviteLink').value = `${location.origin}${location.pathname}#${st.code}`;
  syncDiceColors();

  $('#playersBar').replaceChildren(...st.players.map(p => h('span', {
    class: 'pchip' + (p.online ? ' on' : ''), title: (p.id === st.masterId ? 'Mestre · ' : '') + (p.online ? 'online' : 'offline'),
    style: { '--c': p.color },
  }, p.id === st.masterId ? '👑 ' : '', p.name)));

  // destino do chat
  const to = $('#chatTo');
  const prev = to.value;
  const opts = [h('option', { value: '' }, 'Todos')];
  if (app.isMaster) for (const p of st.players) { if (p.id !== st.you) opts.push(h('option', { value: p.id }, `Só ${p.name}`)); }
  else opts.push(h('option', { value: st.masterId }, 'Só o mestre'));
  to.replaceChildren(...opts);
  if ([...to.options].some(o => o.value === prev)) to.value = prev;

  if (!app.isMaster && $('[data-tab="maps"]').classList.contains('active')) switchTab('chat');
  if (LOCAL) renderViewAs();

  renderRequests();
  renderDiceLock();
  app.map.render();
  syncExplore();
  app.hand.render();
  app.library.render();
  app.gm.render();
  app.sheets.renderList();
  app.sheets.onState();
  renderPeople();
  renderScenes();
}

function renderPeople() {
  const st = app.state;
  const isM = app.isMaster;
  const head = isM ? h('div', { class: 'round-box' },
    h('div', {}, h('b', {}, `Rodada ${st.round}`), h('div', { class: 'muted' }, 'Efeitos com duração perdem 1 rodada a cada avanço.')),
    h('button', { class: 'btn primary', onclick: () => app.net.send('round.next') }, 'Próxima rodada ▸')) : null;

  const cards = st.players.map(p => {
    const nSheets = st.sheets.filter(s => s.ownerId === p.id).length;
    const isPlayer = p.id !== st.masterId;
    const reqs = st.requests.filter(r => r.to === p.id);
    const controls = isM && isPlayer ? h('div', { class: 'p-controls' },
      h('button', {
        class: 'btn small' + (p.diceLocked ? ' danger' : ''),
        title: p.diceLocked ? 'Liberar os dados deste jogador' : 'Impedir este jogador de rolar dados',
        onclick: () => app.net.send('player.dice', { id: p.id, locked: !p.diceLocked }),
      }, p.diceLocked ? '🔒 Dados bloqueados' : '🎲 Dados liberados'),
      h('button', { class: 'btn small primary', onclick: () => askRoll(p) }, 'Pedir rolagem'),
      h('button', { class: 'btn small danger ghost', onclick: async () => { if (await ask(`Remover ${p.name} da sala?`, { ok: 'Remover', danger: true })) app.net.send('player.kick', { id: p.id }); } }, 'Remover'),
    ) : null;
    const reqList = isM && reqs.length ? h('div', { class: 'p-reqs' }, reqs.map(r => h('div', { class: 'p-req' },
      h('span', {}, '⏳ ', r.label, r.dc != null ? ` (dif. ${r.dc})` : '', r.hidden ? ' · secreta' : ''),
      h('button', { class: 'btn small ghost', title: 'Cancelar pedido', onclick: () => app.net.send('request.cancel', { id: r.id }) }, '✕')))) : null;
    // lugar na mesa: cada um troca o próprio; o mestre troca o de qualquer um
    const seatSel = (isM || p.id === st.you) && Number.isInteger(p.seat) ? h('label', { class: 'seat-pick' }, '🪑 ',
      h('select', {
        title: 'Lugar na mesa 3D',
        onchange: async (e) => { try { await app.net.request('seat.set', { id: p.id, seat: Number(e.target.value) }); } catch (err) { toast(err.message, 'error'); renderPeople(); } },
      }, Array.from({ length: MAX_SEATS }, (_, i) => {
        const who = st.players.find(o => o.seat === i && o.id !== p.id);
        return h('option', { value: String(i), selected: i === p.seat, disabled: !!who && !isM }, seatName(i) + (who ? ` (${who.name})` : ''));
      }))) : null;
    return h('div', { class: 'card person' },
      h('div', { class: 'person-row' },
        h('span', { class: 'big-dot' + (p.online ? ' on' : ''), style: { background: p.color } }),
        h('div', { class: 'card-body' },
          h('div', { class: 'card-title' }, p.name, p.id === st.you ? ' (você)' : ''),
          h('div', { class: 'card-sub' }, isPlayer ? 'Jogador' : 'Mestre', ' · ', p.online ? 'online' : 'offline',
            isM && isPlayer ? ` · ${nSheets} ficha${nSheets === 1 ? '' : 's'}` : '',
            p.diceLocked ? ' · 🔒 dados bloqueados' : '',
            st.handCount?.[p.id] ? ` · 🂠 ${st.handCount[p.id]} na mão` : ''))),
      seatSel, controls, reqList);
  });
  $('#peopleList').replaceChildren(...[head, ...cards].filter(Boolean));
}

// O mestre pede uma rolagem a um jogador: de um campo da ficha dele ou uma fórmula livre.
async function askRoll(p) {
  const st = app.state;
  const fields = [];
  for (const s of st.sheets.filter(s => s.ownerId === p.id)) {
    for (const sec of s.sections) for (const f of sec.fields) if (f.type === 'number' && f.roll) fields.push({ s, f });
  }
  const what = h('select', { id: 'rqWhat' },
    fields.map(({ s, f }, i) => h('option', { value: String(i) }, `${s.name} · ${f.label}`)),
    h('option', { value: 'free' }, 'Fórmula livre…'));
  const formula = h('input', { id: 'rqFormula', placeholder: 'Ex.: 1d20+2, 3d6, 1d100<=50', maxlength: 200 });
  const formulaRow = h('label', { class: 'lbl' }, 'Fórmula', formula);
  const label = h('input', { id: 'rqLabel', placeholder: 'Ex.: Teste de Percepção (opcional)', maxlength: 80 });
  const dc = h('input', { id: 'rqDc', type: 'number', inputmode: 'numeric', placeholder: 'Opcional' });
  const hidden = h('input', { id: 'rqHidden', type: 'checkbox' });
  const sync = () => { formulaRow.style.display = what.value === 'free' ? '' : 'none'; };
  what.onchange = sync;
  if (!fields.length) what.value = 'free';
  sync();
  const extra = h('div', { class: 'form' },
    h('label', { class: 'lbl' }, 'O que rolar', what),
    formulaRow,
    h('label', { class: 'lbl' }, 'Nome do teste', label),
    h('label', { class: 'lbl' }, 'Dificuldade (passa se tirar igual ou mais)', dc),
    h('label', { class: 'check' }, hidden, ' Resultado secreto (só você vê)'),
    fields.length ? null : h('p', { class: 'hint' }, `${p.name} ainda não tem ficha com campos de rolagem: use uma fórmula.`));
  const ok = await ask(`Pedir rolagem para ${p.name}`, { extra, ok: 'Pedir' });
  if (!ok) return;
  const base = { to: p.id, label: label.value.trim(), dc: dc.value === '' ? null : Number(dc.value), hidden: hidden.checked };
  try {
    if (what.value === 'free') {
      if (!formula.value.trim()) return toast('Escreva a fórmula', 'error');
      await app.net.request('request.create', { ...base, formula: formula.value.trim() });
    } else {
      const { s, f } = fields[Number(what.value)];
      await app.net.request('request.create', { ...base, sheetId: s.id, fieldId: f.id });
    }
    toast(`Pedido enviado para ${p.name}`);
  } catch (e) { toast(e.message, 'error'); }
}

// Pedidos do mestre aparecem em destaque para o jogador, em cima do mapa.
let seenReqs = new Set();
function renderRequests() {
  const st = app.state;
  const box = $('#requests');
  const mine = app.isMaster ? [] : st.requests.filter(r => r.to === st.you);
  const ids = mine.map(r => r.id);
  if (ids.some(id => !seenReqs.has(id)) && renderRequests.ran) sfx.bell();
  seenReqs = new Set(ids); renderRequests.ran = true;
  box.replaceChildren(...mine.map(r => h('div', { class: 'req-card' },
    h('div', { class: 'req-title' }, '🎲 O mestre pediu uma rolagem'),
    h('div', { class: 'req-label' }, r.label || r.fieldLabel || r.formula),
    h('div', { class: 'req-sub' },
      r.fieldLabel ? r.fieldLabel : r.formula,
      r.dc != null ? ` · dificuldade ${r.dc}` : '',
      r.hidden ? ' · só o mestre verá o resultado' : ''),
    h('button', { class: 'btn primary', onclick: (e) => { e.currentTarget.disabled = true; app.rollRequest(r.id); } }, 'Rolar agora'))));
  box.classList.toggle('hidden', !mine.length);
}

function renderDiceLock() {
  const locked = app.diceLocked;
  $('#table').classList.toggle('dice-locked', locked);
  for (const el of [...$$('#diceRow .die'), $('#rollBtn'), $('#formulaInput')]) el.disabled = locked;
  $('#lockNote').classList.toggle('hidden', !locked);
}

// ---------- dados 3D na mesa ----------
const LS_DICE3D = 'mesa.dice3d';
let dice3d = null;
function dice3dOn() { return store('local', LS_DICE3D) !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches; }
const pendingRolls = new Set();     // rolagens cujos dados ainda estão girando
const logEls = new WeakMap();       // entrada do chat -> elemento na tela

async function playDice(entry) {
  if (!dice3dOn() || !entry.dice?.length) return;
  if (!dice3d) {
    try {
      const mod = await import('./dice3d.js');
      dice3d = new mod.DiceTable($('#mapView'));
      app.dice3d = dice3d;
      dice3d.setHost(app.map === app.map3d ? app.map3d : null);
    } catch (e) {
      // sem WebGL neste aparelho: segue só com o resultado no chat
      console.warn('Dados 3D indisponíveis:', e);
      dice3d = null;
      toast('Este aparelho não consegue mostrar os dados 3D', 'error');
      store('local', LS_DICE3D, 'off'); syncDiceToggle();
      return;
    }
  }
  return dice3d.play(entry);
}
function syncDiceToggle() {
  $('#dice3dToggle').checked = dice3dOn();
  $('#throwToggle').checked = store('local', LS_THROW) !== 'off';
  $('#throwToggle').disabled = !dice3dOn();
}

// ---------- cor dos dados ----------
const DICE_COLORS = [
  ['#f3ead8', 'Marfim'], ['#1f1d24', 'Ônix'], ['#c0392b', 'Rubi'], ['#2e6fd8', 'Safira'],
  ['#2f9e5b', 'Esmeralda'], ['#7b3fb8', 'Ametista'], ['#e6b450', 'Ouro'], ['#e8789f', 'Quartzo rosa'],
];
function setDiceColor(color) {
  if (!app.net.send('player.diceColor', { color })) toast('Sem conexão', 'error');
}
function initDiceColors() {
  const box = $('#diceColors');
  box.append(h('button', { class: 'dc-sw mine', 'data-c': '', title: 'A minha cor de jogador', onclick: () => setDiceColor(null) }));
  for (const [c, name] of DICE_COLORS) {
    const b = h('button', { class: 'dc-sw', 'data-c': c, title: name, onclick: () => setDiceColor(c) });
    b.style.setProperty('--sw', c);
    box.append(b);
  }
  const pick = h('input', { type: 'color', class: 'dc-pick', title: 'Outra cor…', value: '#8a5cf6' });
  pick.addEventListener('change', () => setDiceColor(pick.value));
  box.append(pick);
}
function syncDiceColors() {
  const me = app.me;
  if (!me) return;
  const cur = me.diceColor || '';
  let found = false;
  for (const b of $$('#diceColors .dc-sw')) {
    if (b.classList.contains('mine')) b.style.setProperty('--sw', me.color);
    const on = b.dataset.c === cur;
    found = found || on;
    b.classList.toggle('on', on);
  }
  const pick = $('#diceColors .dc-pick');
  pick.classList.toggle('on', !found);
  if (!found && cur) pick.value = cur;
}

// ---------- lançar com a mão (mesa 3D) ----------
// Com a mesa 3D, o dado vai para a mão: a pessoa arrasta na mesa e solta para lançar. A posição e a força
// do gesto vão junto com o pedido de rolagem e todo mundo vê o mesmo arremesso. O número continua
// sendo sorteado pelo servidor.
const LS_THROW = 'mesa.lancar';
let held = null;        // rolagem na mão, esperando o lançamento
function throwOn() { return dice3dOn() && store('local', LS_THROW) !== 'off' && app.map3d && app.map === app.map3d; }
function previewSides(formula) {
  const out = [];
  for (const m of String(formula).matchAll(/(\d*)d(\d+|%)/gi)) {
    const n = Math.min(8, parseInt(m[1] || '1', 10) || 1), s = m[2] === '%' ? 100 : parseInt(m[2], 10);
    for (let i = 0; i < n && out.length < 8; i++) out.push(s === 100 ? 10 : s);
  }
  return out.length ? out : [20];
}
function sendRoll(payload, info) {
  const send = (extra) => { if (!app.net.send('roll', { ...payload, ...extra })) toast('Sem conexão', 'error'); };
  if (!throwOn()) { held = null; return send({}); }
  // botões de dado se juntam na mão: d20 + d20 + d6 = 2d20+1d6
  if (info.die && held?.counts && app.map3d.held) {
    const c = held.counts.find(x => x[0] === info.die);
    if (c) c[1]++; else held.counts.push([info.die, 1]);
    const formula = held.counts.map(([s, n]) => `${n}d${s}`).join('+');
    try { rollFormula(formula, () => 1); } catch (e) { toast(e.message, 'error'); return; }
    payload = { ...payload, formula };
    info = { ...info, formula };
  } else held = { counts: info.die ? [[info.die, 1]] : null };
  const mine = held;
  app.map3d.holdDice({
    sides: previewSides(info.formula), color: app.me?.diceColor || app.me?.color, label: info.label || info.formula,
    onThrow: (thr) => { if (held === mine) held = null; send({ throw: thr }); },
    onCancel: () => { if (held === mine) held = null; },
  });
}


// ---------- modo de teste: trocar quem está olhando ----------
function renderViewAs() {
  const st = app.state;
  const sel = h('select', {
    title: 'Ver a mesa como…',
    onchange: (e) => {
      if (e.target.value === '+') { e.target.value = st.you; return addTestPlayer(); }
      app.sheets.close();
      app.net.switchTo(e.target.value);
    },
  },
    app.net.players().map(p => h('option', { value: p.id, selected: p.id === st.you }, p.id === st.masterId ? `${p.name} (mestre)` : p.name)),
    h('option', { value: '+' }, '+ Novo jogador de teste'));
  $('#viewAs').replaceChildren(h('span', { class: 'va-label' }, 'Ver como'), sel);
}

async function addTestPlayer() {
  const name = await ask('Nome do novo jogador de teste:', { input: 'Caio', ok: 'Adicionar' });
  if (name) app.net.addTestPlayer(name);
}

// ---------- mapas (mestre) ----------
async function addMap() {
  const img = await pickImage(4000);
  if (!img) return;
  toast('Enviando o mapa…');
  try {
    const url = await uploadImage(app.net.session, img.blob);
    const n = app.state.scenes.length + 1;
    await app.net.request('scene.create', { name: `Mapa ${n}`, image: url, width: img.width, height: img.height });
    toast('Mapa enviado!');
  } catch (e) { toast(e.message, 'error'); }
}

// mapa a partir de um modelo 3D (.glb): vira o mundo do 3D explorável e a foto de cima vira o mapa 2D
async function addModelMap() {
  const file = await pickFile();
  if (!file) return;
  if (!/\.glb$/i.test(file.name || '')) toast('Dica: o arquivo precisa ser .glb (glTF binário)');
  toast('Abrindo o modelo 3D…');
  try {
    const { prepareModelMap } = await import('./modelmap.js');
    const prep = await prepareModelMap(file, async (meters, guess) => {
      const v = await ask(`O modelo tem uns ${meters >= 10 ? Math.round(meters) : meters.toFixed(1)} m de largura. Quantos quadrados de grade ele tem de largura? (1 quadrado ≈ 1,5 m; o boneco tem a altura de mais ou menos meio quadrado)`, { input: String(guess), ok: 'Criar mapa' });
      if (v === null) return null;
      const n = Math.round(Number(String(v).replace(',', '.')));
      return n >= 2 && n <= 400 ? n : guess;
    });
    if (!prep) return;
    toast('Enviando o modelo 3D…');
    const model = await uploadModel(app.net.session, prep.glb);
    const image = await uploadImage(app.net.session, prep.image);
    await app.net.request('scene.create', { name: prep.name, image, model, width: prep.width, height: prep.height, gridSize: prep.gridSize });
    toast(`Mapa 3D "${prep.name}" criado! Toque em 🏞 para andar nele.`);
  } catch (e) { toast(e.message || 'Não deu para usar esse modelo', 'error'); }
}

async function addFreeToken() {
  const sceneId = app.viewSceneId();
  if (!sceneId) return toast('Envie um mapa primeiro', 'error');
  const img = await pickImage(512);
  if (!img) return;
  const name = (await ask('Nome do token (ex.: Goblin 1):', { input: 'Token', ok: 'Colocar no mapa' })) ?? 'Token';
  try {
    const url = await uploadImage(app.net.session, img.blob);
    const c = app.map.freeSpot();
    app.net.send('token.add', { sceneId, image: url, name, x: Math.round(c.x), y: Math.round(c.y), size: 1 });
  } catch (e) { toast(e.message, 'error'); }
}

function renderScenes() {
  if (!app.isMaster) return;
  const st = app.state;
  const viewId = app.viewSceneId();
  const sc = st.scenes.find(s => s.id === viewId);
  const upd = (patch) => app.net.send('scene.update', { id: sc.id, patch });

  if (sc) {
    const box = $('#sceneSettings');
    // Não redesenha enquanto o mestre digita nas configurações.
    if (!box.contains(document.activeElement) || box.dataset.scene !== sc.id) {
      box.dataset.scene = sc.id;
      const sizeOut = h('span', { class: 'muted' }, `${sc.gridSize}px`);
      box.replaceChildren(h('div', { class: 'scene-settings' },
        h('label', { class: 'lbl' }, 'Nome do mapa',
          h('input', { value: sc.name, maxlength: 80, onchange: (e) => upd({ name: e.target.value }) })),
        h('label', { class: 'lbl' }, h('span', {}, 'Tamanho da grade ', sizeOut),
          h('input', { type: 'range', min: 15, max: 300, value: sc.gridSize,
            oninput: (e) => { sizeOut.textContent = e.target.value + 'px'; app.map.previewGrid(Number(e.target.value)); },
            onchange: (e) => upd({ gridSize: Number(e.target.value) }) })),
        sc.image ? h('label', { class: 'check explore-opt', title: 'O mapa vira um mundo 3D: cada jogador anda com o próprio boneco, olha em volta e ataca no combate' },
          h('input', { type: 'checkbox', checked: !!sc.explore3d, onchange: (e) => upd({ explore3d: e.target.checked }) }), ' 🏞 Mapa 3D explorável (andar com controles)') : null,
        sc.model ? h('div', { class: 'explore-build muted' }, '🧊 Mapa feito de um modelo 3D: o 3D explorável usa o próprio modelo.') : null,
        sc.image && !sc.model ? h('div', { class: 'explore-build' },
          h('button', { class: 'btn small', title: 'Diga o que é muro, estrada, casa, água, árvore, mesa… (com IA ou com pincel)', onclick: () => app.openMapEditor(sc.id) }, '🧱 Montar o 3D'),
          h('span', { class: 'muted' }, sc.layout ? ` ${sc.layout.objects.length} marcações${sc.layout.paint ? ' + pincel' : ''}` : ' automático pelas cores')) : null,
        h('div', { class: 'toggles' },
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: sc.showGrid, onchange: (e) => upd({ showGrid: e.target.checked }) }), ' Mostrar grade'),
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: sc.snap, onchange: (e) => upd({ snap: e.target.checked }) }), ' Encaixar tokens na grade'),
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: sc.gridColor === 'rgba(255,255,255,0.35)', onchange: (e) => upd({ gridColor: e.target.checked ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)' }) }), ' Grade clara')),
      ));
    }
  } else $('#sceneSettings').replaceChildren();

  const list = $('#sceneList');
  if (!st.scenes.length) { list.replaceChildren(h('p', { class: 'empty' }, 'Envie a imagem de um mapa (JPG, PNG, WEBP). Ela é reduzida automaticamente para carregar rápido.')); return; }
  list.replaceChildren(...st.scenes.map(s => h('div', { class: 'card' + (s.id === viewId ? ' current' : '') },
    h('div', { class: 'thumb wide', style: { backgroundImage: `url("${s.image}")` } }),
    h('div', { class: 'card-body' },
      h('div', { class: 'card-title' }, s.name),
      h('div', { class: 'card-sub' }, s.id === st.activeSceneId ? h('span', { class: 'badge on' }, 'os jogadores veem') : 'oculto dos jogadores',
        ` · ${st.tokens.filter(t => t.sceneId === s.id).length} tokens`)),
    h('div', { class: 'card-actions' },
      s.id !== viewId ? h('button', { class: 'btn small', onclick: () => { app.masterView = s.id; renderAll(); } }, 'Ver') : null,
      s.id !== st.activeSceneId ? h('button', { class: 'btn small primary', onclick: () => { app.masterView = s.id; app.net.send('scene.activate', { id: s.id }); } }, 'Mostrar') : null,
      h('button', { class: 'btn small danger', onclick: async () => { if (await ask(`Apagar o mapa "${s.name}" e os tokens dele?`, { ok: 'Apagar', danger: true })) app.net.send('scene.delete', { id: s.id }); } }, 'Apagar')),
  )));
}

// ---------- chat e dados ----------
function renderLog(scrollEnd) {
  const box = $('#log');
  box.replaceChildren(...app.log.map(e => { const el = entryEl(e); logEls.set(e, el); return el; }));
  if (scrollEnd) box.scrollTop = box.scrollHeight;
}

function appendLog(e) {
  const box = $('#log');
  const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  const el = entryEl(e);
  logEls.set(e, el);
  box.append(el);
  while (box.children.length > 300) box.firstChild.remove();
  if (atEnd || e.from === app.state?.you) box.scrollTop = box.scrollHeight;
}

function entryEl(e) {
  const st = app.state;
  const nameOf = (id) => st?.players.find(p => p.id === id)?.name || '?';
  if (e.type === 'system') return h('div', { class: 'entry system' }, e.text);
  let priv = null;
  if (e.private) {
    if (e.to) priv = e.from === st.you ? `privado para ${nameOf(e.to)}` : 'privado para você';
    else priv = e.from === st.you ? (app.isMaster ? 'secreta' : 'secreta · você e o mestre') : 'secreta';
  }
  const head = h('div', { class: 'e-head' },
    h('b', { style: { color: e.color } }, e.name),
    priv ? h('span', { class: 'badge priv' }, priv) : null,
    h('span', { class: 'time' }, timeLabel(e.time)));

  if (e.type === 'chat') return h('div', { class: 'entry chat' + (e.private ? ' private' : '') }, head, h('div', { class: 'e-text' }, e.text));
  if (pendingRolls.has(e)) {
    return h('div', { class: 'entry roll pending' + (e.private ? ' private' : '') }, head,
      h('div', { class: 'e-rolling' }, h('span', { class: 'spin' }, '🎲'), ` ${e.label ? e.label + ' — ' : ''}rolando…`));
  }

  // rolagem
  const d20 = e.dice && e.dice.length === 1 && e.dice[0].sides === 20
    ? e.dice[0].results.filter((v, i) => e.dice[0].kept[i]) : [];
  const crit = d20.length === 1 ? (d20[0] === 20 ? 'crit' : d20[0] === 1 ? 'fumble' : '') : '';
  const detail = h('div', { class: 'e-detail' });
  // "~n~" marca dados descartados (kh/kl)
  String(e.detail).split(/(~\d+~)/).forEach(part => {
    const m = part.match(/^~(\d+)~$/);
    detail.append(m ? h('s', {}, m[1]) : document.createTextNode(part));
  });
  return h('div', { class: 'entry roll' + (e.private ? ' private' : '') + (crit ? ' ' + crit : '') },
    head,
    e.request ? h('div', { class: 'e-req' }, '📜 Pedido do mestre', e.request.dc != null ? ` · dificuldade ${e.request.dc}` : '') : null,
    e.label ? h('div', { class: 'e-label' }, e.label) : null,
    h('div', { class: 'e-roll' },
      h('span', { class: 'total' }, e.total),
      e.outcome ? h('span', { class: 'outcome ' + (e.outcome.success ? 'ok' : 'fail') }, e.outcome.text) : null,
      crit === 'crit' ? h('span', { class: 'outcome ok' }, '20 natural!') : crit === 'fumble' ? h('span', { class: 'outcome fail' }, '1 natural') : null),
    detail,
    e.effects ? h('div', { class: 'e-effects' }, e.effects.map(x =>
      h('span', { class: `fx ${x.kind}${x.secret ? ' secret' : ''}` }, `${x.name} ${x.mod > 0 ? '+' : ''}${x.mod}`))) : null,
    h('div', { class: 'e-formula' }, e.formula));
}

function sendChat() {
  const input = $('#chatInput');
  const text = input.value.trim();
  if (!text) return;
  const cmd = text.match(/^\/(r|roll|rolar)\s+(\S+)(?:\s+(.*))?$/i);
  if (cmd) app.roll(cmd[2], cmd[3] || '');
  else if (!app.net.send('chat', { text, to: $('#chatTo').value || null })) return toast('Sem conexão', 'error');
  input.value = '';
}

function initTable() {
  $('#diceRow').replaceChildren(...[4, 6, 8, 10, 12, 20, 100].map(n =>
    h('button', { class: 'die', title: `Rolar 1d${n}`, onclick: () => app.roll(`1d${n}`, '', n) }, `d${n}`)));
  const doRoll = () => { const f = $('#formulaInput').value.trim(); if (f) app.roll(f); };
  $('#rollBtn').onclick = doRoll;
  $('#formulaInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') doRoll(); });
  $('#chatBtn').onclick = sendChat;
  $('#chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });

  for (const b of $$('.tab[data-tab]')) b.onclick = () => switchTab(b.dataset.tab);
  $('#sideToggle').onclick = () => {
    const c = $('#side').classList.toggle('collapsed');
    $('#sideToggle').textContent = c ? '▴' : '▾';
  };
  // celular deitado: painel cheio, menor ou escondido (fica salvo no aparelho)
  setSidePanel(store('local', LS_PANEL) || 'cheio');
  $('#sideSize').onclick = () => setSidePanel($('.main').classList.contains('side-slim') ? 'cheio' : 'menor');
  $('#sideHide').onclick = () => setSidePanel($('.main').classList.contains('side-tucked') ? (store('local', LS_PANEL + '.antes') || 'cheio') : 'escondido');

  $('#codeBtn').onclick = () => copy(app.state.code, 'Código copiado');
  $('#copyInvite').onclick = () => copy($('#inviteLink').value, 'Link copiado');
  $('#leaveBtn').onclick = async () => {
    if (LOCAL) { if (await ask('Apagar esta mesa de teste e começar de novo?', { ok: 'Recomeçar', danger: true })) leave(); return; }
    if (await ask('Sair da sala? Você pode voltar depois pela tela inicial.', { ok: 'Sair' })) leave();
  };
  $('#dice3dToggle').onchange = (e) => { store('local', LS_DICE3D, e.target.checked ? 'on' : 'off'); if (!e.target.checked) { dice3d?.clear(); app.map3d?.cancelHold(); } syncDiceToggle(); };
  initDiceColors();
  $('#throwToggle').onchange = (e) => { store('local', LS_THROW, e.target.checked ? 'on' : 'off'); if (!e.target.checked) app.map3d?.cancelHold(); };
  syncDiceToggle();
  $('#addMapBtn').onclick = addMap;
  $('#addModelBtn').onclick = addModelMap;
  $('#addFreeTokenBtn').onclick = addFreeToken;
  $('#zoomIn').onclick = () => app.map.zoomCenter(1.25);
  $('#zoomOut').onclick = () => app.map.zoomCenter(0.8);
  $('#screenBtn').onclick = () => app.gm.toggle();
  $('#noteBtn').onclick = () => (app.map.scene ? editNote(app, null) : toast('Ainda não tem mapa na mesa', 'error'));
  $('#zoomFit').onclick = () => app.map.fit();
  $('#camRotate').onclick = () => app.map.rotateStep?.(1);
  $('#camTop').onclick = () => app.map.toggleTop?.();
  $('#viewToggle').onclick = () => setView(app.map === app.map3d ? '2d' : '3d');
  $('#exploreBtn').onclick = () => app.openExplore(app.state?.scenes.find(s => s.id === app.viewSceneId()));
}

// ---------- mapa 3D explorável ----------
function syncExplore() {
  const st = app.state;
  const sc = st.scenes.find(s => s.id === app.viewSceneId());
  const can = !!(sc && sc.image && sc.explore3d && (app.isMaster || sc.id === st.activeSceneId));
  $('#exploreBtn').classList.toggle('hidden', !can || !!app.explore?.open);
  app.explore?.render();
}
app.openExplore = async (sc) => {
  if (!sc) return;
  try {
    if (!app.explore) { const mod = await loadExplore(); app.explore = new mod.Explore3D(app); }
    await app.explore.start(sc);
  } catch (e) {
    console.warn('mapa 3D indisponível:', e);
    toast('Este aparelho não conseguiu abrir o mapa 3D.', 'error');
  }
  syncExplore();
};
app.onExploreClosed = () => syncExplore();
app.openMapEditor = async (sceneId) => {
  try { const mod = await import('./mapeditor.js'); await mod.openMapEditor(app, sceneId); }
  catch (e) { console.warn(e); toast(e.message || 'Não deu para abrir o editor do mapa 3D', 'error'); }
};

async function setView(mode, save = true) {
  if (save) store('local', LS_VIEW, mode);
  if (mode === '3d' && !app.map3d) {
    try {
      const mod = await load3d();
      app.map3d = new mod.Table3D(app);
    } catch (e) {
      console.warn('mesa 3D indisponível:', e);
      if (save) toast('Este aparelho não conseguiu abrir a mesa 3D. Continuando no mapa 2D.', 'error');
      mode = '2d';
    }
  }
  const next = mode === '3d' ? app.map3d : app.map2d;
  if (app.map !== next) {
    const sel = app.map.selected;
    app.map.setActive(false);
    app.map = next;
    next.setActive(true);
    if (sel && app.state) next.select(sel);
  }
  $('#mapView').classList.toggle('mode3d', mode === '3d');
  document.body.classList.toggle('view3d', mode === '3d');
  app.dice3d?.setHost(mode === '3d' ? app.map3d : null);
  $('#viewToggle').textContent = mode === '3d' ? '2D' : '3D';
  $('#viewToggle').title = mode === '3d' ? 'Trocar para o mapa 2D (mais leve)' : 'Trocar para a mesa 3D';
}

function setSidePanel(mode) {
  if (!['cheio', 'menor', 'escondido'].includes(mode)) mode = 'cheio';
  const main = $('.main'), was = store('local', LS_PANEL) || 'cheio';
  if (mode === 'escondido' && was !== 'escondido') store('local', LS_PANEL + '.antes', was);
  main.classList.toggle('side-slim', mode === 'menor');
  main.classList.toggle('side-tucked', mode === 'escondido');
  store('local', LS_PANEL, mode);
  const b = $('#sideSize');
  b.textContent = mode === 'menor' ? '⇤' : '⇥';
  b.title = mode === 'menor' ? 'Aumentar o painel' : 'Diminuir o painel';
  b.disabled = mode === 'escondido';
  const hb = $('#sideHide');
  hb.textContent = mode === 'escondido' ? '« Painel' : 'Painel »';
  hb.title = mode === 'escondido' ? 'Mostrar o painel' : 'Esconder o painel';
}

function switchTab(tab) {
  for (const b of $$('.tab[data-tab]')) b.classList.toggle('active', b.dataset.tab === tab);
  for (const p of $$('.panel')) p.classList.toggle('active', p.dataset.panel === tab);
  if ($('#side').classList.contains('collapsed')) { $('#side').classList.remove('collapsed'); $('#sideToggle').textContent = '▾'; }
  if (tab === 'chat') { $('[data-tab="chat"]').classList.remove('unread'); const l = $('#log'); l.scrollTop = l.scrollHeight; }
}

async function copy(text, msg) {
  try {
    if (navigator.clipboard) await navigator.clipboard.writeText(text);
    else {
      const t = h('textarea', { style: { position: 'fixed', opacity: '0' } }, text);
      document.body.append(t); t.select();
      const ok = document.execCommand('copy'); t.remove();
      if (!ok) throw new Error('sem cópia');
    }
    toast(msg);
  }
  catch { ask('Copie:', { input: text, ok: 'Fechar', cancel: false }); }
}

// ---------- início ----------
app.net = LOCAL ? new LocalNet({ onMessage, onStatus }) : new Net({ onMessage, onStatus });
if (LOCAL) {
  document.body.classList.add('local');
  $('#joinBox').classList.add('hidden');
  $('#createBtn').textContent = 'Criar mesa de teste';
  $('#landingSub').textContent = 'Versão de teste: a mesa roda inteira neste navegador. Você é o mestre e pode ver a mesa como os jogadores de teste (Ana, Bruno…) pelo seletor "Ver como", lá em cima.';
  $('#leaveBtn').textContent = 'Recomeçar';
  $('#inviteHint').textContent = 'Na versão de teste não dá para convidar ninguém: use "Ver como" lá em cima para jogar no lugar de cada jogador. Para jogar com os amigos de verdade, rode o servidor (pasta mesa/ do projeto).';
  $('#inviteRow').classList.add('hidden');
}
app.map2d = app.map = new MapView(app);
app.sheets = new Sheets(app);
app.hand = new HandPanel(app);
app.library = new Library(app);
app.gm = new GmScreen(app);
app.sound = sound;
initLanding();
unlockSound();
$('#settingsBtn').onclick = () => openSettings(app);
initTable();
setView(want3d() ? '3d' : '2d', false);

// Recarregou a página no meio do jogo? Volta direto para a mesa.
const current = LOCAL
  ? (() => { const r = LocalNet.saved(); return r && r.masterId ? { code: r.code, playerId: r.masterId, secret: '' } : null; })()
  : (() => { try { return JSON.parse(store('session', SS_CURRENT)); } catch { return null; } })();
if (current) enter({ t: 'resume', code: current.code, playerId: current.playerId, secret: current.secret });
else showLanding();

window.mesa = app; // ajuda a depurar pelo console
