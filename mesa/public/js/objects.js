// Objetos da mesa no navegador: cartas (desenho em HTML e em canvas para a mesa 3D), a mão privada,
// a barra de ações do objeto selecionado, a janela da carta e a biblioteca do mestre.
// As regras ficam em objects-rules.js; aqui só se mostra e se pede ao servidor.
import { h, $, toast, ask, pickImage, uploadImage } from './util.js';
import { faceCanvas, faceUrl, pieceUrl } from './gameart.js';
import { GAMES, CROC_TEETH, CROC_SIZE } from './games.js';

// Tamanho na mesa, em casas da grade do mapa.
const SIZE = { card: [1.5, 2.1], deck: [1.5, 2.1], counter: [1.3, 1.3], note: [2.3, 2.3] };
const PIECE = { checker: [0.82, 0.82], pawn: [0.42, 0.42], house: [0.34, 0.34], hotel: [0.5, 0.36], tile: [0.86, 1.2], car: [0.56, 0.34], croc: CROC_SIZE };
export function objSize(kind, g, o) {
  const [w, d] = kind === 'piece' ? PIECE[o?.shape] || [0.78, 0.78] : SIZE[kind] || [1, 1];
  return { w: w * g, h: d * g };
}

const send = (app, t, data) => { if (!app.net.send(t, data)) toast('Sem conexão', 'error'); };
const req = (app, t, data) => app.net.request(t, data).catch((e) => { toast(e.message, 'error'); return null; });
const sceneArg = (app) => (app.isMaster ? { sceneId: app.viewSceneId() } : {});
const showsFace = (c) => !!(c.faceUp || c.peek || c.title);

// Lugar livre perto do centro da visão, longe de outros objetos e tokens.
export function freeObjSpot(app) {
  const view = app.map, sc = view.scene;
  const c = view.viewCenter();
  if (!sc) return c;
  const g = sc.gridSize || 70, step = g * 2.4;
  const things = [...(app.state.objects || []), ...(app.state.tokens || [])].filter(o => o.sceneId === sc.id);
  const busy = (x, y) => things.some(o => Math.abs(o.x - x) < g * 2 && Math.abs(o.y - y) < g * 2.3);
  for (let r = 0; r < 7; r++) {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = c.x + dx * step, y = c.y + dy * step;
      if (x < g || y < g || x > sc.width - g || y > sc.height - g) continue;
      if (!busy(x, y)) return { x: Math.round(x), y: Math.round(y) };
    }
  }
  return c;
}

// ---------- carta em HTML ----------
export function cardNode(c, { back = false } = {}) {
  if (back || !showsFace(c)) {
    const el = h('div', { class: 'pcard back' }, h('span', {}, c.deckName || ''));
    el.style.setProperty('--back', c.back || '#7a2e2e');
    return el;
  }
  if (c.face) {
    const el = h('div', { class: 'pcard face-art' + (c.peek ? ' peek' : '') }, h('img', { src: faceUrl(c.face), alt: c.title || '', draggable: 'false' }),
      c.peek ? h('span', { class: 'pc-peek', title: 'Virada para baixo: só você (mestre) vê' }, '👁') : null);
    return el;
  }
  const short = !c.text && !c.image && (c.title || '').length <= 4;
  const el = h('div', { class: 'pcard' + (short ? ' big' : '') + (c.peek ? ' peek' : '') },
    h('div', { class: 'pc-title' }, c.title || ''),
    c.image ? h('div', { class: 'pc-img', style: { backgroundImage: `url("${c.image}")` } }) : null,
    c.text ? h('div', { class: 'pc-text' }, c.text) : null,
    c.peek ? h('span', { class: 'pc-peek', title: 'Virada para baixo: só você (mestre) vê' }, '👁') : null);
  el.style.setProperty('--cc', c.color || c.back || '#7a2e2e');
  return el;
}

// ---------- desenho em canvas (texturas da mesa 3D) ----------
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
function wrap(g, text, x, y, maxW, lineH, maxLines) {
  const words = String(text || '').split(/\s+/);
  let line = '', n = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i];
    if (g.measureText(test).width > maxW && line) {
      if (++n >= maxLines) { g.fillText(line + '…', x, y); return; }
      g.fillText(line, x, y); y += lineH; line = words[i];
    } else line = test;
  }
  if (line) g.fillText(line, x, y);
}
function canvas(w, hgt) { const c = document.createElement('canvas'); c.width = w; c.height = hgt; return [c, c.getContext('2d')]; }
function round(g, x, y, w, hgt, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, hgt, r) : g.rect(x, y, w, hgt); }

export function paintBack(color, name) {
  const [c, g] = canvas(256, 358);
  g.fillStyle = '#f3ead8'; g.fillRect(0, 0, 256, 358);
  g.fillStyle = color || '#7a2e2e'; round(g, 12, 12, 232, 334, 14); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; round(g, 24, 24, 208, 310, 10); g.stroke();
  g.save(); g.globalAlpha = 0.16; g.strokeStyle = '#fff'; g.lineWidth = 2;
  for (let i = -358; i < 358; i += 18) { g.beginPath(); g.moveTo(24 + i, 24); g.lineTo(24 + i + 310, 334); g.stroke(); g.beginPath(); g.moveTo(232 - i, 24); g.lineTo(232 - i - 310, 334); g.stroke(); }
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = `800 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('✦', 128, 165);
  if (name) { g.font = `700 22px ${FONT}`; wrap(g, name, 128, 250, 190, 26, 2); }
  return c;
}

export function paintCard(card, img) {
  if (card.face) return faceCanvas(card.face);
  const [c, g] = canvas(256, 358);
  const col = card.color || card.back || '#7a2e2e';
  g.fillStyle = '#f6efe0'; g.fillRect(0, 0, 256, 358);
  g.strokeStyle = col; g.lineWidth = 8; round(g, 8, 8, 240, 342, 14); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1d12';
  const t = card.title || '';
  if (!card.text && !img && t.length <= 4) {
    g.fillStyle = col; g.font = `800 110px ${FONT}`; g.fillText(t, 128, 180);
    g.font = `800 34px ${FONT}`; g.fillText(t, 44, 44); return c;
  }
  g.font = `800 26px ${FONT}`; wrap(g, t, 128, 40, 216, 28, 2);
  let y = 78;
  if (img) {
    const w = 216, hh = card.text ? 150 : 240, k = Math.max(w / img.width, hh / img.height);
    g.save(); round(g, 20, y, w, hh, 8); g.clip();
    g.drawImage(img, 20 + (w - img.width * k) / 2, y + (hh - img.height * k) / 2, img.width * k, img.height * k);
    g.restore(); y += hh + 16;
  }
  if (card.text) { g.fillStyle = '#3a2c1e'; g.font = `500 19px ${FONT}`; wrap(g, card.text, 128, y + 10, 216, 23, img ? 4 : 11); }
  return c;
}

export function paintCounter(o) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = o.color || '#c0392b'; round(g, 6, 6, 244, 244, 40); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.18)'; round(g, 18, 18, 220, 220, 32); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const v = String(o.value);
  g.font = `800 ${v.length > 4 ? 70 : v.length > 2 ? 96 : 124}px ${FONT}`; g.fillText(v, 128, 140);
  g.font = `700 30px ${FONT}`; g.fillText((o.name || '').slice(0, 14), 128, 46);
  return c;
}

export function paintNote(o) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = o.color || '#f4e3a1'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, 0, 256, 34);
  g.fillStyle = '#2a2015'; g.textAlign = 'left'; g.textBaseline = 'top';
  let y = 14;
  if (o.title) { g.font = `800 26px ${FONT}`; wrap(g, o.title, 16, y, 224, 28, 1); y += 42; }
  g.font = `500 22px ${FONT}`;
  wrap(g, o.text || '', 16, y, 224, 26, o.title ? 7 : 9);
  if (o.vis === 'me') { g.textAlign = 'right'; g.font = `700 18px ${FONT}`; g.fillText('🔒 só você', 244, 228); }
  return c;
}

// ---------- janelinha genérica ----------
function popup(...content) {
  const close = () => { wrapEl.remove(); document.removeEventListener('keydown', key, true); };
  const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const wrapEl = h('div', { class: 'ask-wrap', onpointerdown: (e) => { if (e.target === wrapEl) close(); } }, h('div', { class: 'ask obj-pop' }, ...content));
  document.body.append(wrapEl);
  document.addEventListener('keydown', key, true);
  return close;
}

function pickPlayer(app, text, includeAll) {
  const others = app.state.players.filter(p => p.id !== app.state.you && (includeAll ? p.id !== app.state.masterId : true));
  if (!others.length) { toast('Não há mais ninguém na mesa'); return Promise.resolve(null); }
  const sel = h('select', {}, ...(includeAll ? [h('option', { value: 'all' }, 'Todos os jogadores')] : []),
    ...others.map(p => h('option', { value: p.id }, p.name)));
  const n = includeAll ? h('input', { type: 'number', min: 1, max: 20, value: 1, class: 'small-num' }) : null;
  const extra = h('div', { class: 'form' }, sel, n ? h('label', {}, 'Quantas cartas ', n) : null);
  return ask(text, { extra, ok: 'Dar' }).then(okd => (okd ? { to: sel.value, n: n ? Number(n.value) || 1 : 1 } : null));
}

// ---------- janela da carta ----------
export function openCard(app, c, where) {
  const actions = [];
  let close = null;
  const act = (label, fn, cls = '') => actions.push(h('button', { class: 'btn ' + cls, onclick: () => { close(); fn(); } }, label));
  if (where === 'hand') {
    const at = () => { const p = app.map.viewCenter(); return { x: p.x + (Math.random() - 0.5) * 60, y: p.y + (Math.random() - 0.5) * 60 }; };
    act('Jogar na mesa', () => send(app, 'card.play', { id: c.id, ...at(), faceUp: true, ...sceneArg(app) }), 'primary');
    act('Jogar virada para baixo', () => send(app, 'card.play', { id: c.id, ...at(), faceUp: false, ...sceneArg(app) }));
    act('Dar para…', async () => { const r = await pickPlayer(app, 'Dar esta carta para quem?'); if (r) send(app, 'card.give', { id: c.id, to: r.to }); });
    act('Devolver ao baralho', () => send(app, 'card.return', { id: c.id }));
  } else {
    act(c.faceUp ? 'Virar para baixo' : 'Virar para cima', () => send(app, 'card.flip', { id: c.id }), 'primary');
    act('Pegar para a mão', () => send(app, 'card.take', { id: c.id }));
    act('Devolver ao baralho', () => send(app, 'card.return', { id: c.id }));
  }
  act('Fechar', () => {}, 'ghost');
  const node = cardNode(c);
  node.classList.add('large');
  close = popup(node, c.deckName ? h('p', { class: 'muted small' }, `Baralho: ${c.deckName}${c.peek ? ' · virada para baixo (só você vê)' : ''}`) : null,
    h('div', { class: 'ask-btns wrap' }, ...actions));
}

// ---------- anotação ----------
const NOTE_COLORS = ['#f4e3a1', '#f7c6c7', '#c6e6c3', '#c4dcf5', '#e2cff2', '#f3ead8'];
export function editNote(app, o, at) {
  const title = h('input', { value: o?.title || '', maxlength: 60, placeholder: 'Título (opcional)' });
  const text = h('textarea', { maxlength: 1000, rows: 6, placeholder: 'Escreva aqui…' });
  text.value = o?.text || '';
  let color = o?.color || NOTE_COLORS[0];
  const sws = NOTE_COLORS.map(c => {
    const b = h('button', { class: 'dc-sw' + (c === color ? ' on' : ''), title: c, onclick: () => { color = c; for (const x of sws) x.classList.toggle('on', x === b); } });
    b.style.setProperty('--sw', c);
    return b;
  });
  const mine = !o || o.author === app.state.you;
  const priv = mine ? h('input', { type: 'checkbox', checked: o?.vis === 'me' }) : null;
  const extra = h('div', { class: 'form' }, title, text, h('div', { class: 'dice-colors' }, h('span', {}, 'Cor'), ...sws),
    priv ? h('label', { class: 'check' }, priv, ' Só eu vejo (ninguém mais, nem o mestre)') : null);
  return ask(o ? 'Editar anotação' : 'Nova anotação na mesa', { extra, ok: o ? 'Salvar' : 'Colocar na mesa' }).then((ok) => {
    if (!ok) return;
    const data = { title: title.value, text: text.value, color, ...(priv ? { vis: priv.checked ? 'me' : 'all' } : {}) };
    if (o) send(app, 'obj.update', { id: o.id, patch: data });
    else send(app, 'obj.create', { kind: 'note', ...data, ...(at || freeObjSpot(app)), ...sceneArg(app) });
  });
}

function readNote(app, o) {
  popup(h('div', { class: 'note-read', style: { background: o.color } }, o.title ? h('h3', {}, o.title) : null, h('p', {}, o.text || '')),
    h('div', { class: 'ask-btns' }, o.editable ? h('button', { class: 'btn', onclick: (e) => { e.target.closest('.ask-wrap').remove(); editNote(app, o); } }, 'Editar') : null,
      h('button', { class: 'btn primary', onclick: (e) => e.target.closest('.ask-wrap').remove() }, 'Fechar')));
}

export async function newCounter(app, at) {
  const name = h('input', { value: 'Vida', maxlength: 40 });
  const val = h('input', { type: 'number', value: 10, class: 'small-num' });
  const shared = h('input', { type: 'checkbox' });
  const ok = await ask('Novo marcador', { extra: h('div', { class: 'form' }, h('label', {}, 'Nome ', name), h('label', {}, 'Valor ', val),
    h('label', { class: 'check' }, shared, ' Jogadores podem mudar e mover')), ok: 'Colocar na mesa' });
  if (ok) send(app, 'obj.create', { kind: 'counter', name: name.value, value: Number(val.value) || 0, shared: shared.checked, ...(at || freeObjSpot(app)), ...sceneArg(app) });
}

// ---------- barra do objeto selecionado ----------
export function objectBar(app, o, view) {
  const isM = app.isMaster;
  const b = (label, fn, cls = '', title = '') => h('button', { class: 'btn small ' + cls, title, onclick: fn }, label);
  const items = [];
  if (o.kind === 'counter') {
    items.push(h('b', {}, o.name || 'Marcador'));
    if (o.editable) items.push(b('−', () => send(app, 'obj.update', { id: o.id, patch: { add: -1 } }), '', 'Tirar 1'));
    items.push(h('span', { class: 'counter-val' }, String(o.value)));
    if (o.editable) {
      items.push(b('+', () => send(app, 'obj.update', { id: o.id, patch: { add: 1 } }), '', 'Somar 1'));
      items.push(b('Valor…', async () => { const v = await ask('Novo valor', { input: String(o.value) }); if (v !== null && v !== '' && Number.isFinite(Number(v))) send(app, 'obj.update', { id: o.id, patch: { value: Number(v) } }); }));
    }
    if (isM) {
      items.push(b(o.shared ? '🔓 Jogadores mexem' : '🔒 Só o mestre', () => send(app, 'obj.update', { id: o.id, patch: { shared: !o.shared } })));
      items.push(b('Guardar modelo', () => send(app, 'lib.save', { item: { kind: 'counter', name: o.name, value: o.value, color: o.color } }), '', 'Guardar na biblioteca'));
    }
  } else if (o.kind === 'note') {
    items.push(h('b', {}, o.title || 'Anotação'), b('Ler', () => readNote(app, o)));
    if (o.editable) items.push(b('Editar', () => editNote(app, o)));
    if (isM) items.push(b('Guardar modelo', () => send(app, 'lib.save', { item: { kind: 'note', name: o.title, text: o.text, color: o.color } }), '', 'Guardar na biblioteca'));
  } else if (o.kind === 'deck') {
    items.push(h('b', {}, `${o.name} · ${o.count} ${o.count === 1 ? 'carta' : 'cartas'}`));
    if (o.canDraw) {
      items.push(b('Comprar', () => send(app, 'deck.draw', { id: o.id, n: 1 }), 'primary', 'A carta vai para a sua mão'));
      items.push(b('Virar a de cima', () => send(app, 'deck.flip', { id: o.id })));
      items.push(b('Embaralhar', () => send(app, 'deck.shuffle', { id: o.id })));
    } else items.push(h('span', { class: 'muted' }, 'Só o mestre mexe'));
    if (isM) {
      items.push(b('Dar cartas…', async () => { const r = await pickPlayer(app, 'Dar cartas para quem?', true); if (r) send(app, 'deck.deal', { id: o.id, to: r.to, n: r.n }); }));
      items.push(b('Recolher tudo', async () => { if (await ask(`Recolher todas as cartas de "${o.name}" (inclusive das mãos) e embaralhar?`, { ok: 'Recolher' })) send(app, 'deck.gather', { id: o.id }); }));
      items.push(b(o.shared ? '🔓 Jogadores compram' : '🔒 Só o mestre', () => send(app, 'obj.update', { id: o.id, patch: { shared: !o.shared } })));
    }
  } else if (o.kind === 'piece') {
    items.push(h('b', {}, pieceName(o)));
    if (o.shape === 'checker' && o.editable) items.push(b(o.crown ? 'Voltar a ser peça' : '👑 Virar dama', () => send(app, 'obj.update', { id: o.id, patch: { crown: !o.crown } })));
    if (o.shape === 'tile' && o.editable) {
      items.push(b(o.down ? '⬆ Levantar' : '⬇ Abaixar', () => send(app, 'obj.update', { id: o.id, patch: { down: !o.down } }), 'primary', 'Tocar de novo no rosto também abaixa ou levanta'));
      items.push(b('Levantar todos', () => send(app, 'tiles.raise', { id: o.id }), '', 'Levanta todos os rostos deste lado'));
    }
    if (o.shape === 'car') {
      items.push(h('span', { class: 'counter-val', title: 'Pinos (pessoas) no carro' }, `👤 ${o.pegs || 1}`));
      if (o.editable) {
        items.push(b('− pino', () => send(app, 'obj.update', { id: o.id, patch: { pegs: (o.pegs || 1) - 1 } }), '', 'Tirar uma pessoa do carro'));
        items.push(b('+ pino', () => send(app, 'obj.update', { id: o.id, patch: { pegs: (o.pegs || 1) + 1 } }), '', 'Casou ou teve bebê: mais uma pessoa no carro'));
      }
    }
    if (o.shape === 'croc') {
      if (o.bit) items.push(h('span', { class: 'croc-bit' }, `🐊 Mordeu ${o.biter || 'alguém'}!`));
      else if (o.editable) {
        items.push(h('span', { class: 'croc-teeth' }, ...Array.from({ length: CROC_TEETH }, (_, i) => h('button', {
          class: 'btn small tooth' + (o.teeth?.[i] ? ' pressed' : ''), disabled: !!o.teeth?.[i], title: `Apertar o dente ${i + 1}`,
          onclick: () => send(app, 'croc.press', { id: o.id, tooth: i }) }, String(i + 1)))));
      }
      if (o.editable) items.push(b('🔄 Abrir a boca', () => send(app, 'croc.reset', { id: o.id }), o.bit ? 'primary' : '', 'Levanta os dentes e sorteia um novo dente secreto'));
    }
    if (isM) items.push(b(o.shared ? '🔓 Todos mexem' : '🔒 Só o mestre', () => send(app, 'obj.update', { id: o.id, patch: { shared: !o.shared } })));
  } else if (o.kind === 'card') {
    items.push(h('b', {}, showsFace(o) ? o.title : 'Carta virada'));
    if (showsFace(o)) items.push(b('Ver', () => openCard(app, o, 'table')));
    items.push(b('Virar', () => send(app, 'card.flip', { id: o.id })));
    items.push(b('Pegar', () => send(app, 'card.take', { id: o.id }), '', 'Pegar para a sua mão'));
    items.push(b('Devolver', () => send(app, 'card.return', { id: o.id }), '', 'Devolver ao baralho'));
  }
  const canRemove = o.kind !== 'card' && (isM || (o.kind === 'note' && o.editable));
  if (canRemove) {
    items.push(b('Tirar', async () => {
      if (o.kind === 'deck' && !(await ask(`Tirar o baralho "${o.name}" da mesa? As cartas dele (inclusive nas mãos) somem junto.`, { ok: 'Tirar', danger: true }))) return;
      send(app, 'obj.remove', { id: o.id }); view.select(null);
    }, 'danger'));
  }
  items.push(b('✕', () => view.select(null), 'ghost'));
  return items;
}

// O mestre tira todas as cartas da mão de todo mundo (volta tudo para os baralhos, embaralhado)
export async function recallCards(app) {
  const counts = app.state?.handCount || {};
  const total = Object.values(counts).reduce((a, n) => a + n, 0);
  if (!total) return toast('Ninguém está com cartas na mão');
  if (!(await ask(`Recolher as ${total} ${total === 1 ? 'carta' : 'cartas'} da mão de todos os jogadores? Elas voltam para os baralhos e são embaralhadas.`, { ok: 'Recolher' }))) return;
  const r = await req(app, 'cards.recall', {});
  if (r) toast(`${r.n} ${r.n === 1 ? 'carta recolhida' : 'cartas recolhidas'}`);
}

// ---------- jogos prontos ----------
export function openGames(app) {
  const pick = async (gm) => {
    close();
    app.masterView = null;            // o mestre vai junto para o jogo novo
    const r = await req(app, 'game.setup', { game: gm.id });
    if (r) toast(`${gm.name} está na mesa`);
  };
  const close = popup(h('h3', {}, '🎲 Jogos prontos'),
    h('p', { class: 'muted small' }, 'O jogo é montado num mapa novo e aparece para todos. Os mapas que já existem continuam guardados na aba Mapas.'),
    h('div', { class: 'game-list' }, ...GAMES.map(gm => h('button', { class: 'game-item', 'data-game': gm.id, onclick: () => pick(gm) },
      h('span', { class: 'gi-icon' }, gm.icon),
      h('span', { class: 'gi-txt' }, h('b', {}, gm.name, h('em', {}, gm.kind)), h('small', {}, gm.blurb))))),
    h('div', { class: 'ask-btns' }, h('button', { class: 'btn', onclick: () => close() }, 'Fechar')));
}

// ---------- peças dos jogos prontos ----------
const PIECE_NAME = { checker: 'Peça de damas', k: 'Rei', q: 'Dama', r: 'Torre', b: 'Bispo', n: 'Cavalo', p: 'Peão', pawn: 'Peão', house: 'Casa', hotel: 'Hotel', tile: 'Rosto', car: 'Carro', croc: 'Jacaré' };
export function pieceName(o) {
  if (o.shape === 'tile') return o.down ? `${o.label} (abaixado)` : o.label || 'Rosto';
  if (o.shape === 'car') return o.label ? `Carro de ${o.label}` : 'Carro';
  if (o.shape === 'croc') return 'Jacaré Mordedor';
  const n = o.shape === 'checker' && o.crown ? 'Dama (damas)' : PIECE_NAME[o.shape] || 'Peça';
  const side = o.color === 'white' ? ' branca' : o.color === 'black' ? ' preta' : '';
  return o.label ? `${n} de ${o.label}` : ['k', 'b', 'n', 'p'].includes(o.shape) && side ? n + (side === ' branca' ? ' branco' : ' preto') : n + side;
}
export function pieceNode(o) { return h('img', { class: 'piece-img', src: pieceUrl(o), alt: pieceName(o), draggable: 'false' }); }

// ---------- mão privada ----------
export class HandPanel {
  constructor(app) {
    this.app = app;
    this.open = true;
    this.el = h('div', { class: 'hand-panel hidden' });
    $('#mapView').append(this.el);
  }

  render() {
    const hand = this.app.state?.hand || [];
    this.el.classList.toggle('hidden', !hand.length);
    this.el.parentElement.classList.toggle('has-hand', !!hand.length);
    this.el.parentElement.classList.toggle('hand-closed', !this.open);
    if (!hand.length) { this.el.replaceChildren(); return; }
    const key = JSON.stringify([this.open, hand.map(c => [c.id, c.title, c.image, c.text, c.color])]);
    if (key === this.key) return;
    this.key = key;
    const head = h('button', { class: 'hand-head', title: this.open ? 'Esconder a mão' : 'Mostrar a mão', onclick: () => { this.open = !this.open; this.key = null; this.render(); } },
      `🂠 Sua mão · ${hand.length}`, h('span', {}, this.open ? '▾' : '▴'));
    const row = h('div', { class: 'hand-row' });
    if (this.open) {
      hand.forEach((c, i) => {
        const n = cardNode(c);
        n.classList.add('in-hand');
        n.style.setProperty('--i', i - (hand.length - 1) / 2);
        n.dataset.id = c.id;
        this.bindCard(n, c);
        row.append(n);
      });
    }
    this.el.replaceChildren(head, row);
    this.el.classList.toggle('closed', !this.open);
  }

  // tocar abre a carta; arrastar para a mesa joga ali (virada para cima)
  bindCard(n, c) {
    let start = null, ghost = null;
    n.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY };
      try { n.setPointerCapture(e.pointerId); } catch { /* ok */ }
    });
    n.addEventListener('pointermove', (e) => {
      if (!start) return;
      if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
        ghost = cardNode(c); ghost.classList.add('drag-ghost'); document.body.append(ghost);
        n.classList.add('lifted');
      }
      if (ghost) ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -60%) rotate(-4deg)`;
    });
    const end = (e) => {
      if (!start) return;
      const was = ghost;
      start = null;
      if (ghost) { ghost.remove(); ghost = null; n.classList.remove('lifted'); }
      if (e.type === 'pointercancel') return;
      if (!was) { openCard(this.app, c, 'hand'); return; }
      const map = $('#mapView').getBoundingClientRect();
      const over = document.elementFromPoint(e.clientX, e.clientY);
      const inside = e.clientX > map.left && e.clientX < map.right && e.clientY > map.top && e.clientY < map.bottom;
      if (!inside || over?.closest('.hand-panel, .map-tools, .token-bar, .requests, .scene-banner')) return;
      if (!this.app.map.scene) { toast('Coloque um mapa na mesa primeiro', 'error'); return; }
      const p = this.app.map.toWorld(e.clientX, e.clientY);
      send(this.app, 'card.play', { id: c.id, x: Math.round(p.x), y: Math.round(p.y), faceUp: true, ...sceneArg(this.app) });
    };
    n.addEventListener('pointerup', end);
    n.addEventListener('pointercancel', end);
  }
}

// ---------- biblioteca do mestre (aba Objetos) ----------
const SUITS = [['♠', '#1f1d24'], ['♥', '#c0392b'], ['♦', '#c0392b'], ['♣', '#1f1d24']];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const TAROT = ['O Louco', 'O Mago', 'A Sacerdotisa', 'A Imperatriz', 'O Imperador', 'O Hierofante', 'Os Enamorados', 'O Carro',
  'A Justiça', 'O Eremita', 'A Roda da Fortuna', 'A Força', 'O Enforcado', 'A Morte', 'A Temperança', 'O Diabo', 'A Torre',
  'A Estrela', 'A Lua', 'O Sol', 'O Julgamento', 'O Mundo'];
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
const EVENTS = [
  ['Emboscada!', 'Inimigos saem das sombras. Todos rolam iniciativa.'],
  ['Tempestade', 'A visibilidade cai. Ataques à distância com desvantagem até o fim da cena.'],
  ['Mercador viajante', 'Um vendedor oferece um item raro… por um preço curioso.'],
  ['Ponte quebrada', 'O caminho está bloqueado. Achem outra rota ou consertem a ponte.'],
  ['Fogueira tranquila', 'Uma noite calma. Recuperem fôlego e contem histórias.'],
  ['Rastros estranhos', 'Pegadas que não são de nenhum animal conhecido.'],
  ['Pedido de ajuda', 'Um aldeão desesperado implora por socorro.'],
  ['Tesouro esquecido', 'Um baú meio enterrado aparece no caminho.'],
];
export const PRESETS = {
  comum: () => ({ name: 'Baralho comum', back: '#7a2e2e', cards: [
    ...SUITS.flatMap(([s, color]) => RANKS.map(r => ({ title: r + s, text: '', color }))),
    { title: '🃏', text: 'Coringa', color: '#7b3fb8' }, { title: '🃏', text: 'Coringa', color: '#2f9e5b' }] }),
  taro: () => ({ name: 'Tarô · Arcanos Maiores', back: '#2b2a5e', cards: TAROT.map((t, i) => ({ title: `${ROMAN[i]} · ${t}`, text: '', color: '#b8892d' })) }),
  eventos: () => ({ name: 'Eventos da estrada', back: '#2f5e3a', cards: EVENTS.map(([title, text]) => ({ title, text, color: '#2f5e3a' })) }),
};

export class Library {
  constructor(app) { this.app = app; this.box = $('#objPanel'); }

  render() {
    const app = this.app, st = app.state;
    if (!st || !app.isMaster) return;
    const lib = st.library || [];
    const key = JSON.stringify(lib.map(i => [i.id, i.name, i.kind, i.cards?.length, i.value]));
    if (key === this.key) return;
    this.key = key;
    const place = (item) => {
      if (!app.map.scene) return toast('Coloque um mapa na mesa primeiro', 'error');
      send(app, 'obj.place', { libId: item.id, ...freeObjSpot(app), ...sceneArg(app) });
      toast(`"${item.name || 'Objeto'}" está na mesa`);
    };
    const icon = { deck: '🂠', counter: '🔢', note: '🗒' };
    const sub = (i) => (i.kind === 'deck' ? `${i.cards.length} cartas` : i.kind === 'counter' ? `marcador · começa em ${i.value}` : 'anotação');
    this.box.replaceChildren(
      h('div', { class: 'panel-tools' },
        h('button', { class: 'btn primary', onclick: () => openGames(app) }, '🎲 Jogos prontos'),
        h('button', { class: 'btn', onclick: () => recallCards(app) , title: 'Tira as cartas da mão de todos e devolve aos baralhos' }, '🃏 Recolher cartas'),
        h('button', { class: 'btn', onclick: () => deckEditor(app, null) }, '+ Baralho'),
        h('button', { class: 'btn', onclick: () => (app.map.scene ? newCounter(app) : toast('Coloque um mapa na mesa primeiro', 'error')) }, '+ Marcador'),
        h('button', { class: 'btn', onclick: () => (app.map.scene ? editNote(app, null) : toast('Coloque um mapa na mesa primeiro', 'error')) }, '+ Anotação')),
      h('p', { class: 'hint' }, 'Biblioteca: o que você guardar aqui pode ser colocado na mesa a qualquer hora, em qualquer mapa. Baralhos colocados chegam embaralhados. Marcadores e anotações da mesa viram modelo com "Guardar modelo".'),
      h('div', { class: 'card-list' }, lib.length ? lib.map(i => h('div', { class: 'card lib-item' },
        h('div', { class: 'card-title' }, `${icon[i.kind]} ${i.name || 'Sem nome'}`),
        h('div', { class: 'muted small' }, sub(i)),
        h('div', { class: 'card-actions' },
          h('button', { class: 'btn small primary', onclick: () => place(i) }, 'Colocar na mesa'),
          i.kind === 'deck' ? h('button', { class: 'btn small', onclick: () => deckEditor(app, i) }, 'Editar') : null,
          h('button', { class: 'btn small danger', onclick: async () => { if (await ask(`Apagar "${i.name || 'objeto'}" da biblioteca? (O que já está na mesa continua.)`, { ok: 'Apagar', danger: true })) send(app, 'lib.delete', { id: i.id }); } }, 'Apagar'))))
        : h('p', { class: 'muted' }, 'Nada guardado ainda. Crie um baralho ou use um pronto em "+ Baralho".')));
  }
}

export function deckEditor(app, item) {
  let deck = item ? JSON.parse(JSON.stringify(item)) : { kind: 'deck', name: '', back: '#7a2e2e', cards: [] };
  const name = h('input', { value: deck.name, maxlength: 60, placeholder: 'Nome do baralho' });
  const back = h('input', { type: 'color', value: deck.back, title: 'Cor do verso' });
  const list = h('div', { class: 'deck-cards' });
  const count = h('span', { class: 'muted small' });
  const draw = () => {
    count.textContent = `${deck.cards.length} cartas (máximo 120)`;
    list.replaceChildren(...deck.cards.map((c, i) => {
      const t = h('input', { value: c.title, maxlength: 60, placeholder: 'Título', oninput: (e) => { c.title = e.target.value; } });
      const tx = h('textarea', { maxlength: 400, rows: 2, placeholder: 'Texto (opcional)', oninput: (e) => { c.text = e.target.value; } });
      tx.value = c.text || '';
      const img = h('button', { class: 'btn small', title: 'Imagem da carta', onclick: async () => {
        const pic = await pickImage(900);
        if (!pic) return;
        try { c.image = await uploadImage(app.net.session, pic.blob); draw(); } catch (e) { toast(e.message || 'Não consegui enviar a imagem', 'error'); }
      } }, c.image ? '🖼 Trocar' : '🖼 Imagem');
      return h('div', { class: 'deck-card' },
        h('span', { class: 'muted small' }, String(i + 1)), t, tx, img,
        c.image ? h('button', { class: 'btn small ghost', title: 'Tirar a imagem', onclick: () => { c.image = null; draw(); } }, '✕🖼') : null,
        h('button', { class: 'btn small danger', title: 'Apagar carta', onclick: () => { deck.cards.splice(i, 1); draw(); } }, '🗑'));
    }));
  };
  const usePreset = (k) => { const p = PRESETS[k](); deck = { ...deck, ...p, cards: p.cards }; name.value = p.name; back.value = p.back; draw(); };
  draw();
  const close = popup(
    h('h3', {}, item ? 'Editar baralho' : 'Novo baralho'),
    h('div', { class: 'form deck-head' }, name, h('label', {}, 'Verso ', back)),
    item ? null : h('div', { class: 'presets' }, h('span', { class: 'muted small' }, 'Começar de um pronto:'),
      h('button', { class: 'btn small', onclick: () => usePreset('comum') }, 'Baralho comum (54)'),
      h('button', { class: 'btn small', onclick: () => usePreset('taro') }, 'Tarô (22)'),
      h('button', { class: 'btn small', onclick: () => usePreset('eventos') }, 'Eventos da estrada (8)')),
    list,
    h('div', { class: 'deck-foot' },
      h('button', { class: 'btn small', onclick: () => { if (deck.cards.length < 120) { deck.cards.push({ title: '', text: '' }); draw(); list.lastChild?.querySelector('input')?.focus(); } } }, '+ Carta'),
      count),
    h('div', { class: 'ask-btns' },
      h('button', { class: 'btn', onclick: () => close() }, 'Cancelar'),
      h('button', { class: 'btn primary', onclick: async () => {
        deck.name = name.value.trim(); deck.back = back.value;
        deck.cards = deck.cards.filter(c => (c.title || '').trim() || (c.text || '').trim() || c.image);
        if (!deck.cards.length) return toast('Coloque pelo menos uma carta', 'error');
        const r = await req(app, 'lib.save', { item: deck });
        if (r) { close(); toast('Baralho guardado na biblioteca'); }
      } }, 'Guardar')));
  return close;
}
