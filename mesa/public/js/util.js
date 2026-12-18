// Pequenos ajudantes de interface. Todo texto vindo de jogadores entra como texto (nunca como HTML).

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function toast(msg, kind = 'info') {
  const el = h('div', { class: `toast ${kind}` }, msg);
  $('#toasts').append(el);
  setTimeout(() => el.classList.add('out'), 3200);
  setTimeout(() => el.remove(), 3700);
}

// Abre o seletor de arquivos e devolve a imagem já reduzida (mapas grandes ficam leves para todos).
export function pickImage(maxDim) {
  return new Promise((resolve) => {
    const input = $('#fileInput');
    input.value = '';
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return resolve(null);
      try { resolve(await shrinkImage(file, maxDim)); }
      catch (e) { toast('Não consegui abrir essa imagem', 'error'); resolve(null); }
    };
    input.click();
  });
}

function loadImage(file) {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('imagem ilegível')); };
    img.src = url;
  });
}

export async function shrinkImage(file, maxDim) {
  const img = await loadImage(file);
  const w = img.naturalWidth, hgt = img.naturalHeight;
  const scale = Math.min(1, maxDim / Math.max(w, hgt));
  // GIF pequeno fica como está (mantém a animação).
  if (file.type === 'image/gif' && file.size < 4 * 1024 * 1024 && scale === 1) {
    return { blob: file, width: w, height: hgt };
  }
  if (scale === 1 && file.size < 1.5 * 1024 * 1024 && /^image\/(png|jpeg|webp)$/.test(file.type)) {
    return { blob: file, width: w, height: hgt };
  }
  const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(hgt * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw; canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, cw, ch);
  let blob = await new Promise(r => canvas.toBlob(r, 'image/webp', 0.86));
  if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.88));
  return { blob, width: cw, height: ch };
}

export async function uploadImage(session, blob) {
  // Modo de teste (artefato): sem servidor, a imagem vira um data: URL guardado na própria mesa.
  if (globalThis.MESA_LOCAL) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).replace(/^data:image\/jpg;/, 'data:image/jpeg;'));
      r.onerror = () => reject(new Error('Não consegui ler a imagem'));
      r.readAsDataURL(blob);
    });
  }
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': blob.type || 'application/octet-stream',
      'X-Room': session.code,
      'X-Player': session.playerId,
      'X-Secret': session.secret,
    },
    body: blob,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Falha ao enviar a imagem');
  return data.url;
}

// Modelo 3D (.glb) do mapa. Na versão de teste fica só na memória (some ao recarregar a página).
export async function uploadModel(session, blob) {
  if (globalThis.MESA_LOCAL) return URL.createObjectURL(blob);
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'model/gltf-binary', 'X-Room': session.code, 'X-Player': session.playerId, 'X-Secret': session.secret },
    body: blob,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Falha ao enviar o modelo 3D');
  return data.url;
}

// Escolher um arquivo qualquer (o iPhone não deixa escolher .glb se o filtro for por tipo)
export function pickFile() {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', style: { display: 'none' } });
    input.onchange = () => { resolve(input.files[0] || null); input.remove(); };
    document.body.append(input);
    input.click();
  });
}

export function debounce(fn, ms) {
  let t, last = null;
  const d = (...a) => { last = a; clearTimeout(t); t = setTimeout(() => { const x = last; last = null; fn(...x); }, ms); };
  d.flush = () => { clearTimeout(t); if (last) { const x = last; last = null; fn(...x); } };
  d.cancel = () => { clearTimeout(t); last = null; };
  d.pending = () => last !== null;
  return d;
}

export function timeLabel(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

// Janela de confirmação/pergunta da própria página (confirm/prompt do navegador não funcionam em todo lugar).
// ask('Apagar?') -> true/false · ask('Nome:', { input: 'padrão' }) -> texto ou null
export function ask(text, opts = {}) {
  return new Promise((resolve) => {
    const isInput = opts.input !== undefined;
    const input = isInput ? h('input', { value: opts.input, maxlength: opts.maxlength || 120 }) : null;
    const done = (v) => { wrap.remove(); document.removeEventListener('keydown', key, true); resolve(v); };
    const ok = () => done(isInput ? input.value.trim() || null : true);
    const key = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); done(isInput ? null : false); }
      if (e.key === 'Enter' && (isInput || document.activeElement === okBtn)) { e.preventDefault(); ok(); }
    };
    const okBtn = h('button', { class: 'btn ' + (opts.danger ? 'danger-solid' : 'primary'), onclick: ok }, opts.ok || 'OK');
    const wrap = h('div', { class: 'ask-wrap', onpointerdown: (e) => { if (e.target === wrap) done(isInput ? null : false); } },
      h('div', { class: 'ask' },
        h('p', {}, text),
        input,
        opts.extra || null,
        h('div', { class: 'ask-btns' },
          opts.cancel === false ? null : h('button', { class: 'btn', onclick: () => done(isInput ? null : false) }, opts.cancel || 'Cancelar'),
          okBtn)));
    document.body.append(wrap);
    document.addEventListener('keydown', key, true);
    (input || okBtn).focus();
    if (input) input.select();
  });
}

// Cópia profunda que também funciona em iPhones com iOS antigo (sem structuredClone).
export const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

export function store(kind, key, value) {
  try {
    const st = kind === 'session' ? sessionStorage : localStorage;
    if (value === undefined) return st.getItem(key);
    if (value === null) st.removeItem(key); else st.setItem(key, value);
  } catch { /* navegação privada ou armazenamento cheio */ }
  return null;
}
