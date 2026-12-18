// "🧱 Montar o 3D": o mestre vê o que vai virar muro, estrada, água, casa… em cima do próprio mapa,
// pede para a IA reconhecer as coisas e corrige com pincel e caixas. Salvar manda para todo mundo.
import { h, toast, ask } from './util.js';
import {
  T, KINDS, KIND_NAMES, AREAS, PAINT_NAMES, sampleImage, buildTerrain, encodePaint, decodePaint,
} from './mapmodel.js';

const SHOW = {
  [T.WALL]: [230, 50, 50], [T.ROAD]: [255, 214, 70], [T.WATER]: [40, 150, 255], [T.FOREST]: [20, 150, 50],
  [T.BUILDING]: [190, 100, 255], [T.LAVA]: [255, 130, 0],
};
const BRUSH_COLOR = { W: '#e63232', F: '#ffd646', A: '#2896ff', M: '#149632', B: '#be64ff', L: '#ff8200', '.': '#ffffff' };
const kindColor = (k) => (AREAS.includes(k) ? '#ffd646' : '#7cf0ff');

function loadImage(src) {
  return new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => fail(new Error('Não consegui abrir a imagem do mapa')); im.src = src; });
}

let current = null;

export async function openMapEditor(app, sceneId) {
  if (current) current.close();
  const sc0 = app.state.scenes.find(s => s.id === sceneId);
  if (!sc0?.image) return;
  const img = await loadImage(sc0.image);
  const sample = sampleImage(img, sc0);
  const { cols, rows } = sample;
  const n = cols * rows;
  let objects = [], paint = [];
  const fromState = () => {
    const sc = app.state.scenes.find(s => s.id === sceneId);
    objects = (sc?.layout?.objects || []).map(o => ({ ...o, b: [...o.b] }));
    paint = decodePaint(sc?.layout?.paint || '', n);
  };
  fromState();
  const undo = [];
  const snap = () => { undo.push(JSON.stringify({ objects, paint: encodePaint(paint) })); if (undo.length > 40) undo.shift(); };
  let dirty = false, tool = 'W', size = 3, kind = 'mesa', showMarks = true, busy = false;

  // ---------- tela ----------
  const cv = h('canvas', { class: 'mapedit-canvas' });
  const g = cv.getContext('2d');
  const over = document.createElement('canvas'); over.width = cols; over.height = rows;
  const og = over.getContext('2d');
  const status = h('div', { class: 'mapedit-status' });
  const aiOn = !!app.state.mapAi;
  const aiBtn = h('button', {
    class: 'btn primary', disabled: !aiOn,
    title: aiOn ? 'A IA olha o mapa e diz onde tem muro, estrada, casa, árvore, mesa…' : 'A IA do mapa não está ligada neste servidor (quem hospeda precisa pôr a GEMINI_API_KEY no painel). O pincel funciona normalmente.',
    onclick: () => runAi(),
  }, '🤖 Reconhecer com IA');
  const toolBtns = {};
  const mkTool = (id, label, color) => {
    const b = h('button', { class: 'btn small mapedit-tool', 'data-tool': id, onclick: () => { tool = id; paintTools(); } },
      color ? h('span', { class: 'swatch', style: { background: color } }) : null, label);
    toolBtns[id] = b; return b;
  };
  const kindSel = h('select', { class: 'mapedit-kind', onchange: (e) => { kind = e.target.value; tool = 'box'; paintTools(); } },
    ...KINDS.map(k => h('option', { value: k, selected: k === kind }, KIND_NAMES[k])));
  const sizeIn = h('input', { type: 'range', min: 1, max: 14, value: size, oninput: (e) => { size = Number(e.target.value); } });
  const marksChk = h('input', { type: 'checkbox', checked: true, onchange: (e) => { showMarks = e.target.checked; draw(); } });
  const saveBtn = h('button', { class: 'btn primary', onclick: () => save() }, '💾 Salvar');
  const root = h('div', { class: 'mapedit' },
    h('div', { class: 'mapedit-card' },
      h('div', { class: 'mapedit-head' },
        h('b', {}, '🧱 Montar o mapa 3D'),
        h('span', { class: 'muted' }, ' — pinte por cima do mapa o que é cada coisa'),
        h('button', { class: 'btn small mapedit-close', onclick: () => close() }, '✕')),
      h('div', { class: 'mapedit-bar' },
        aiBtn,
        h('span', { class: 'mapedit-sep' }),
        ...Object.keys(PAINT_NAMES).map(k => mkTool(k, PAINT_NAMES[k], BRUSH_COLOR[k])),
        h('label', { class: 'mapedit-size', title: 'Tamanho do pincel' }, '🖌', sizeIn)),
      h('div', { class: 'mapedit-bar' },
        mkTool('box', '➕ Marcar'), kindSel,
        mkTool('del', '🗑 Apagar marcação'),
        h('button', { class: 'btn small', onclick: () => doUndo() }, '↶ Desfazer'),
        h('button', { class: 'btn small', onclick: () => clearAll() }, '🧹 Limpar tudo'),
        h('label', { class: 'check' }, marksChk, ' Mostrar cores'),
        h('span', { class: 'grow' }), saveBtn),
      h('div', { class: 'mapedit-stage' }, cv),
      status));
  document.body.append(root);

  function paintTools() {
    for (const [id, b] of Object.entries(toolBtns)) b.classList.toggle('on', id === tool);
    cv.style.cursor = tool === 'del' ? 'pointer' : 'crosshair';
  }
  paintTools();

  // ---------- desenho ----------
  let view = { s: 1, w: 1, hh: 1 };
  function fit() {
    const stage = cv.parentElement, W = stage.clientWidth || 300, H = stage.clientHeight || 300;
    const s = Math.min(W / img.width, H / img.height);
    const w = Math.max(1, Math.floor(img.width * s)), hh = Math.max(1, Math.floor(img.height * s));
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = hh * dpr; cv.style.width = w + 'px'; cv.style.height = hh + 'px';
    view = { s, w, hh, dpr };
    draw();
  }
  let cls = null;
  function recompute() {
    cls = buildTerrain(sample, { objects, paint: encodePaint(paint) });
    const id = og.createImageData(cols, rows);
    const counts = {};
    for (let j = 0; j < n; j++) {
      const c = SHOW[cls[j]];
      counts[cls[j]] = (counts[cls[j]] || 0) + 1;
      if (!c) continue;
      id.data[j * 4] = c[0]; id.data[j * 4 + 1] = c[1]; id.data[j * 4 + 2] = c[2]; id.data[j * 4 + 3] = 120;
    }
    og.putImageData(id, 0, 0);
    const pct = (t) => Math.round(((counts[t] || 0) / n) * 100);
    status.textContent = `${objects.length} marcações · muro ${pct(T.WALL)}% · chão livre ${pct(T.ROAD)}% · casas ${pct(T.BUILDING)}% · água ${pct(T.WATER)}%` + (dirty ? ' · ⚠ não salvo' : '');
  }
  function draw() {
    if (!cls) recompute();
    const { w, hh, dpr } = view;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, hh);
    g.drawImage(img, 0, 0, w, hh);
    if (showMarks) {
      g.imageSmoothingEnabled = false;
      g.drawImage(over, 0, 0, w, hh);
      g.imageSmoothingEnabled = true;
      g.font = 'bold 11px system-ui, sans-serif'; g.textBaseline = 'top';
      for (const o of objects) {
        const [y0, x0, y1, x1] = o.b;
        const X = x0 / 1000 * w, Y = y0 / 1000 * hh, BW = (x1 - x0) / 1000 * w, BH = (y1 - y0) / 1000 * hh;
        g.strokeStyle = kindColor(o.k); g.lineWidth = 1.5; g.strokeRect(X, Y, BW, BH);
        const label = KIND_NAMES[o.k] || o.k, tw = g.measureText(label).width + 6;
        if (BW > 18 || BH > 18) { g.fillStyle = '#000b'; g.fillRect(X, Y, tw, 14); g.fillStyle = kindColor(o.k); g.fillText(label, X + 3, Y + 1); }
      }
    }
    if (drag?.box) {
      const [a, b] = [drag.start, drag.now];
      g.setLineDash([5, 4]); g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y)); g.setLineDash([]);
    }
  }
  let rafId = 0;
  const redraw = (full) => { if (full) cls = null; if (!rafId) rafId = requestAnimationFrame(() => { rafId = 0; draw(); }); };

  // ---------- pincel e caixas ----------
  let drag = null;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: Math.min(view.w, Math.max(0, e.clientX - r.left)), y: Math.min(view.hh, Math.max(0, e.clientY - r.top)) }; };
  const stamp = (p) => {
    const cx = p.x / view.w * cols, cy = p.y / view.hh * rows, r = size / 2;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > r * r + 0.25) continue;
      paint[y * cols + x] = tool;
    }
  };
  const line = (a, b) => { const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2)); for (let i = 0; i <= steps; i++) stamp({ x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps }); };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cv.setPointerCapture?.(e.pointerId);
    const p = pos(e);
    if (tool === 'del') {
      const X = p.x / view.w * 1000, Y = p.y / view.hh * 1000;
      // apaga a menor caixa embaixo do dedo
      let best = -1, area = Infinity;
      objects.forEach((o, i) => { const [y0, x0, y1, x1] = o.b; const a = (y1 - y0) * (x1 - x0); if (X >= x0 - 4 && X <= x1 + 4 && Y >= y0 - 4 && Y <= y1 + 4 && a < area) { area = a; best = i; } });
      if (best >= 0) { snap(); objects.splice(best, 1); dirty = true; redraw(true); } else toast('Toque dentro de uma marcação para apagar');
      return;
    }
    snap();
    if (tool === 'box') { drag = { box: true, start: p, now: p }; return; }
    drag = { last: p }; stamp(p); dirty = true; redraw(true);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = pos(e);
    if (drag.box) { drag.now = p; redraw(false); return; }
    line(drag.last, p); drag.last = p; redraw(true);
  });
  const up = () => {
    if (drag?.box) {
      const a = drag.start, b = drag.now;
      const box = [Math.min(a.y, b.y) / view.hh, Math.min(a.x, b.x) / view.w, Math.max(a.y, b.y) / view.hh, Math.max(a.x, b.x) / view.w].map(v => Math.round(v * 1000));
      if (box[2] - box[0] < 4 && box[3] - box[1] < 4) {
        // toque sem arrastar: uma caixa do tamanho de um quadrado da grade
        const sc = app.state.scenes.find(s => s.id === sceneId);
        const cw = (sc.gridSize / sc.width) * 1000 / 2, ch = (sc.gridSize / sc.height) * 1000 / 2;
        box[0] = Math.max(0, box[0] - ch); box[2] = Math.min(1000, box[2] + ch); box[1] = Math.max(0, box[1] - cw); box[3] = Math.min(1000, box[3] + cw);
      }
      objects.push({ k: kind, b: box.map(Math.round) }); dirty = true;
      drag = null; redraw(true); return;
    }
    drag = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  function doUndo() {
    const last = undo.pop();
    if (!last) { toast('Nada para desfazer'); return; }
    const d = JSON.parse(last); objects = d.objects; paint = decodePaint(d.paint, n); dirty = true; redraw(true);
  }
  async function clearAll() {
    if (!(await ask('Apagar todas as marcações e o pincel deste mapa? (Depois é só salvar.)', { ok: 'Apagar' }))) return;
    snap(); objects = []; paint = new Array(n).fill('.'); dirty = true; redraw(true);
  }

  async function save(quiet = false) {
    if (busy) return false;
    busy = true; saveBtn.disabled = true;
    try {
      await app.net.request('scene.layout', { id: sceneId, layout: { objects, paint: encodePaint(paint) } });
      dirty = false; recompute(); draw();
      if (!quiet) toast('Mapa 3D salvo! Quem estiver no 3D vê a mudança na hora.');
      return true;
    } catch (e) { toast(e.message || 'Não deu para salvar', 'error'); return false; }
    finally { busy = false; saveBtn.disabled = false; }
  }

  async function runAi() {
    if (busy) return;
    if (objects.length && !(await ask('A IA vai trocar as marcações atuais pelas que ela achar (o pincel continua). Continuar?', { ok: 'Reconhecer' }))) return;
    if (dirty && !(await save(true))) return;
    busy = true; aiBtn.disabled = true;
    const was = aiBtn.textContent; aiBtn.textContent = '🤖 Olhando o mapa… (pode levar 1 minuto)';
    try {
      const r = await app.net.request('map.ai', { id: sceneId });
      await new Promise(ok => setTimeout(ok, 50));
      snap(); fromState(); dirty = false; redraw(true);
      toast(`A IA achou ${r.n} coisas. Confira e corrija com o pincel se precisar.`);
    } catch (e) { toast(e.message || 'A IA do mapa falhou', 'error'); }
    finally { busy = false; aiBtn.disabled = !aiOn; aiBtn.textContent = was; }
  }

  const ro = new ResizeObserver(() => fit());
  ro.observe(cv.parentElement);
  const key = (e) => { if (e.key === 'Escape') close(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); } };
  addEventListener('keydown', key);

  async function close(force = false) {
    if (!force && dirty && !(await ask('Sair sem salvar as mudanças do mapa 3D?', { ok: 'Sair sem salvar' }))) return;
    ro.disconnect(); removeEventListener('keydown', key);
    root.remove(); if (current === api) current = null;
  }
  const api = { close: () => close(true), root, get objects() { return objects; }, save, runAi, sceneId };
  current = api;
  fit();
  return api;
}

export const mapEditorOpen = () => current;
