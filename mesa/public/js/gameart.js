// Desenhos dos jogos prontos, feitos no navegador: tabuleiros (viram a "imagem do mapa"), faces das
// cartas (Cores e truco) e as peças vistas de cima (mapa 2D). Tudo fica guardado depois da 1ª vez.
import { G, BOARDS, CORES, SUIT, MAG_SPACES, MAG_GROUPS, magCell } from './games.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const cache = new Map();
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
function wrapLines(g, text, maxW) {
  const words = String(text).split(/\s+/), lines = [];
  let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}
function noise(g, w, h, n, colors, seed = 1) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(r() * w, r() * h, 2, 2); }
}
function woodBg(g, w, h, base = '#6b4325') {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.globalAlpha = 0.12;
  for (let y = 0; y < h; y += 3) { g.fillStyle = r() < 0.5 ? '#2a1608' : '#c28a55'; g.fillRect(0, y, w, 1 + r() * 2); }
  g.globalAlpha = 1;
}

// ---------- tabuleiros ----------
const K = 1.5;          // resolução: pixels da imagem por pixel do mapa
export function boardImage(board) {
  const key = 'b:' + board;
  if (cache.has(key)) return cache.get(key);
  const b = BOARDS[board];
  if (!b) return null;
  const [c, g] = canvas(Math.round(b.cols * G * K), Math.round(b.rows * G * K));
  g.scale(K, K);
  const W = b.cols * G, H = b.rows * G;
  if (board === 'feltro') felt(g, W, H);
  else if (board === 'damas' || board === 'xadrez') checkerBoard(g, W, H, board);
  else if (board === 'magnata') magnata(g, W, H);
  const url = c.toDataURL('image/jpeg', 0.9);
  cache.set(key, url);
  return url;
}

function felt(g, W, H) {
  woodBg(g, W, H, '#4a2c16');
  const m = 22;
  const grd = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.62);
  grd.addColorStop(0, '#2e8a52'); grd.addColorStop(1, '#165a33');
  g.fillStyle = grd; rr(g, m, m, W - m * 2, H - m * 2, 60); g.fill();
  noise(g, W, H, 9000, ['rgba(0,0,0,0.08)', 'rgba(255,255,255,0.05)']);
  g.strokeStyle = 'rgba(255,240,200,0.35)'; g.lineWidth = 3;
  rr(g, m + 26, m + 26, W - (m + 26) * 2, H - (m + 26) * 2, 44); g.stroke();
  g.strokeStyle = 'rgba(255,240,200,0.18)'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.2, H * 0.22, 0, 0, 7); g.stroke();
}

function checkerBoard(g, W, H, kind) {
  woodBg(g, W, H, '#5a3519');
  const x0 = 3 * G, y0 = 1 * G, S = 8 * G;
  // bandejas para as peças capturadas
  for (const tx of [0.3 * G, 11.3 * G]) {
    g.fillStyle = 'rgba(0,0,0,0.28)'; rr(g, tx, 1.2 * G, 2.4 * G, 7.6 * G, 24); g.fill();
    g.strokeStyle = 'rgba(255,220,170,0.25)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = 'rgba(255,230,190,0.45)'; g.font = `700 22px ${FONT}`; g.textAlign = 'center';
    g.fillText('capturadas', tx + 1.2 * G, 1.2 * G + 34);
  }
  // moldura
  g.fillStyle = '#2e1a0b'; rr(g, x0 - 34, y0 - 34, S + 68, S + 68, 14); g.fill();
  g.fillStyle = '#8a5a2e'; rr(g, x0 - 26, y0 - 26, S + 52, S + 52, 10); g.fill();
  const [light, dark] = kind === 'xadrez' ? ['#f0d9b5', '#b07a4f'] : ['#ecd9b0', '#6e3f20'];
  for (let r = 0; r < 8; r++) for (let col = 0; col < 8; col++) {
    g.fillStyle = (r + col) % 2 ? dark : light;
    g.fillRect(x0 + col * G, y0 + r * G, G, G);
  }
  noise(g, S, S, 4000, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.04)']);
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(x0, y0, S, S);
  // letras e números na moldura
  g.fillStyle = '#f3e2c3'; g.font = `700 18px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) {
    const L = 'abcdefgh'[i], N = String(8 - i);
    g.fillText(L, x0 + (i + 0.5) * G, y0 + S + 14); g.fillText(L, x0 + (i + 0.5) * G, y0 - 14);
    g.fillText(N, x0 - 14, y0 + (i + 0.5) * G); g.fillText(N, x0 + S + 14, y0 + (i + 0.5) * G);
  }
}

function magnata(g, W, H) {
  // mesa à direita (escrituras) e o tabuleiro 11×11
  woodBg(g, W, H, '#5a3519');
  const B = 11 * G;
  g.fillStyle = '#cfe6cf'; g.fillRect(0, 0, B, B);
  noise(g, B, B, 6000, ['rgba(0,0,0,0.04)', 'rgba(255,255,255,0.05)']);
  // miolo
  g.save(); g.translate(B / 2, B / 2); g.rotate(-Math.PI / 4);
  g.fillStyle = '#b23a2e'; rr(g, -330, -62, 660, 124, 16); g.fill();
  g.fillStyle = '#fff6e0'; g.font = `900 92px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MAGNATA', 0, 6);
  g.restore();
  g.fillStyle = 'rgba(40,60,40,0.55)'; g.font = `600 20px ${FONT}`; g.textAlign = 'center';
  g.fillText('Banco: casas e hotéis', 8.1 * G, 6.15 * G);
  g.fillText('Dinheiro', 3.9 * G, 5.35 * G);
  for (let i = 0; i < 40; i++) cell(g, i);
  g.strokeStyle = '#1d2b1d'; g.lineWidth = 3; g.strokeRect(G, G, 9 * G, 9 * G); g.strokeRect(1.5, 1.5, B - 3, B - 3);
  // área das escrituras
  g.fillStyle = 'rgba(0,0,0,0.25)'; rr(g, B + 0.3 * G, 0.15 * G, W - B - 0.45 * G, H - 0.3 * G, 20); g.fill();
  g.fillStyle = 'rgba(255,230,190,0.55)'; g.font = `700 22px ${FONT}`; g.textAlign = 'center';
  g.fillText('Escrituras do banco', B + (W - B) / 2, H - 0.35 * G);
}

const ICON = { destino: '❓', surpresa: '❗', tax: '💰', transp: '🚂', util: '💡' };
const TRANSP_ICON = { Porto: '⚓', 'Rodoviária': '🚌', 'Estação de Trem': '🚂', Aeroporto: '✈' };
function cell(g, i) {
  const s = MAG_SPACES[i], [col, row] = magCell(i);
  const cx = (col + 0.5) * G, cy = (row + 0.5) * G;
  g.save(); g.translate(cx, cy);
  const ang = row === 10 && col > 0 && col < 10 ? 0 : col === 0 && row > 0 && row < 10 ? Math.PI / 2 : row === 0 && col > 0 && col < 10 ? Math.PI : col === 10 && row > 0 && row < 10 ? -Math.PI / 2 : 0;
  g.rotate(ang);
  const h = G / 2;
  g.fillStyle = s.type === 'corner' ? '#e9f3e0' : '#f7f3e8'; g.fillRect(-h, -h, G, G);
  g.strokeStyle = '#1d2b1d'; g.lineWidth = 1.5; g.strokeRect(-h, -h, G, G);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1d1a14';
  const text = (t, y, size, weight = 700, maxW = G - 10) => {
    g.font = `${weight} ${size}px ${FONT}`;
    const ls = wrapLines(g, t, maxW);
    ls.forEach((l, k) => g.fillText(l, 0, y + (k - (ls.length - 1) / 2) * (size + 1)));
  };
  if (s.type === 'corner') {
    const icon = { Partida: '🏁', Cadeia: '⛓', 'Praça Livre': '🌳', 'Vá para a Cadeia': '👮' }[s.name];
    g.font = `40px ${FONT}`; g.fillText(icon, 0, -8);
    text(s.name, -h + 14, 13, 800);
    text(s.text, h - 14, 11, 600);
    if (s.name === 'Partida') { g.fillStyle = '#b23a2e'; g.font = `900 20px ${FONT}`; g.fillText('←', 0, 22); }
  } else if (s.type === 'prop') {
    g.fillStyle = MAG_GROUPS[s.group]; g.fillRect(-h, -h, G, 24);
    g.strokeRect(-h, -h, G, 24);
    g.fillStyle = '#1d1a14';
    text(s.name, -4, 13, 700);
    g.font = `800 14px ${FONT}`; g.fillText('$ ' + s.price, 0, h - 12);
  } else {
    text(s.name, -h + 16, 12, 800);
    g.font = `34px ${FONT}`; g.fillText(s.type === 'transp' ? TRANSP_ICON[s.name] || '🚂' : ICON[s.type], 0, 6);
    if (s.price) { g.font = `800 13px ${FONT}`; g.fillText((s.type === 'tax' ? 'Pague ' : '$ ') + s.price, 0, h - 12); }
  }
  g.restore();
}

// ---------- faces das cartas ----------
const CW = 256, CH = 358;
export function faceCanvas(face) {
  const key = 'f:' + face;
  if (cache.has(key)) return cache.get(key);
  const [c, g] = canvas(CW, CH);
  const [kind, a, b] = face.split(':');
  if (kind === 'co') coresFace(g, a, b);
  else if (kind === 'fr') frenchFace(g, a, b);
  else { g.fillStyle = '#fff'; g.fillRect(0, 0, CW, CH); }
  cache.set(key, c);
  return c;
}
const urlCache = new Map();
export function faceUrl(face) {
  if (!urlCache.has(face)) urlCache.set(face, faceCanvas(face).toDataURL('image/png'));
  return urlCache.get(face);
}

const CORES_SYM = { skip: '⊘', rev: '⇄', d2: '+2', wild: '★', d4: '+4' };
function coresFace(g, k, v) {
  const wild = k === 'w';
  const col = wild ? '#1b1b1f' : CORES[k][1];
  g.fillStyle = '#fbf8f1'; rr(g, 0, 0, CW, CH, 22); g.fill();
  g.fillStyle = col; rr(g, 10, 10, CW - 20, CH - 20, 16); g.fill();
  // faixa diagonal suave
  g.save(); rr(g, 10, 10, CW - 20, CH - 20, 16); g.clip();
  g.fillStyle = 'rgba(255,255,255,0.10)';
  g.beginPath(); g.moveTo(10, CH * 0.62); g.lineTo(CW - 10, CH * 0.28); g.lineTo(CW - 10, CH * 0.46); g.lineTo(10, CH * 0.8); g.closePath(); g.fill();
  g.restore();
  const label = CORES_SYM[v] || v;
  // disco central (no coringa: 4 cores)
  const R = 82;
  if (wild) {
    const cs = ['#d8322f', '#1f6fd1', '#2f9e44', '#f2b705'];
    cs.forEach((cc, i) => { g.fillStyle = cc; g.beginPath(); g.moveTo(CW / 2, CH / 2); g.arc(CW / 2, CH / 2, R, i * Math.PI / 2 - Math.PI / 4, (i + 1) * Math.PI / 2 - Math.PI / 4); g.closePath(); g.fill(); });
    g.strokeStyle = '#fbf8f1'; g.lineWidth = 8; g.beginPath(); g.arc(CW / 2, CH / 2, R, 0, 7); g.stroke();
  } else {
    g.fillStyle = '#fbf8f1'; g.beginPath(); g.arc(CW / 2, CH / 2, R, 0, 7); g.fill();
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const big = label.length > 1 ? 76 : 112;
  g.font = `900 ${big}px ${FONT}`;
  g.lineWidth = 8; g.strokeStyle = wild ? '#1b1b1f' : 'rgba(0,0,0,0.25)';
  if (wild) g.strokeText(label, CW / 2, CH / 2 + 6);
  g.fillStyle = wild ? '#fbf8f1' : col; g.fillText(label, CW / 2, CH / 2 + 6);
  if (v === '6' || v === '9') { g.fillRect(CW / 2 - 26, CH / 2 + 62, 52, 7); }
  // cantos
  g.fillStyle = '#fbf8f1'; g.font = `900 40px ${FONT}`;
  g.fillText(label, 40, 44);
  g.save(); g.translate(CW - 40, CH - 44); g.rotate(Math.PI); g.fillText(label, 0, 0); g.restore();
}

const PIPS = {     // posição dos naipes no meio da carta (frações da área central)
  A: [[0.5, 0.5]], 2: [[0.5, 0.12], [0.5, 0.88]], 3: [[0.5, 0.12], [0.5, 0.5], [0.5, 0.88]],
  4: [[0.25, 0.12], [0.75, 0.12], [0.25, 0.88], [0.75, 0.88]],
  5: [[0.25, 0.12], [0.75, 0.12], [0.5, 0.5], [0.25, 0.88], [0.75, 0.88]],
  6: [[0.25, 0.12], [0.75, 0.12], [0.25, 0.5], [0.75, 0.5], [0.25, 0.88], [0.75, 0.88]],
  7: [[0.25, 0.12], [0.75, 0.12], [0.5, 0.31], [0.25, 0.5], [0.75, 0.5], [0.25, 0.88], [0.75, 0.88]],
};
function frenchFace(g, r, s) {
  const [sym, , col] = SUIT[s];
  g.fillStyle = '#fbf8f1'; rr(g, 0, 0, CW, CH, 18); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; rr(g, 4, 4, CW - 8, CH - 8, 14); g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  const corner = () => { g.font = `800 40px ${SERIF}`; g.fillText(r, 0, 0); g.font = `34px ${SERIF}`; g.fillText(sym, 0, 38); };
  g.save(); g.translate(32, 36); corner(); g.restore();
  g.save(); g.translate(CW - 32, CH - 36); g.rotate(Math.PI); corner(); g.restore();
  const x0 = 62, y0 = 58, w = CW - 124, h = CH - 116;
  if (PIPS[r]) {
    const size = r === 'A' ? (s === 'p' ? 150 : 120) : 50;
    g.font = `${size}px ${SERIF}`;
    for (const [px, py] of PIPS[r]) {
      g.save(); g.translate(x0 + px * w, y0 + py * h); if (py > 0.6) g.rotate(Math.PI); g.fillText(sym, 0, 0); g.restore();
    }
  } else {
    // figuras: moldura com a letra grande e o naipe
    g.fillStyle = s === 'o' || s === 'c' ? '#f6e1dc' : '#e3e6ee'; rr(g, x0 - 6, y0, w + 12, h, 10); g.fill();
    g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#c99a2e'; g.font = `60px ${SERIF}`; g.fillText(r === 'K' ? '♚' : r === 'Q' ? '♛' : '⚔', CW / 2, y0 + 62);
    g.fillStyle = col; g.font = `900 92px ${SERIF}`; g.fillText(r, CW / 2, CH / 2 + 22);
    g.font = `52px ${SERIF}`; g.fillText(sym, CW / 2, CH - y0 - 40);
  }
}

// ---------- peças vistas de cima (mapa 2D) ----------
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
export function pieceUrl(o) {
  const key = 'p:' + [o.shape, o.color, o.crown ? 1 : 0, o.label || ''].join(':');
  if (cache.has(key)) return cache.get(key);
  const S = 128;
  const [c, g] = canvas(S, S);
  const white = o.color === 'white', fill = white ? '#f2e9d6' : o.color === 'black' ? '#2a2420' : o.color;
  const edge = white ? '#8c7a5c' : '#0c0a09';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.shape === 'checker') {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(S / 2 + 3, S / 2 + 4, 58, 0, 7); g.fill();
    g.fillStyle = fill; g.beginPath(); g.arc(S / 2, S / 2, 58, 0, 7); g.fill();
    g.strokeStyle = edge; g.lineWidth = 3; g.stroke();
    g.strokeStyle = white ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.18)'; g.lineWidth = 4;
    for (const rad of [44, 30]) { g.beginPath(); g.arc(S / 2, S / 2, rad, 0, 7); g.stroke(); }
    if (o.crown) { g.fillStyle = '#e3b23c'; g.font = `64px ${SERIF}`; g.fillText('♛', S / 2, S / 2 + 4); }
  } else if (GLYPH[o.shape]) {
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(S / 2 + 2, S / 2 + 4, 50, 0, 7); g.fill();
    g.fillStyle = white ? '#e7dcc4' : '#3a322c'; g.beginPath(); g.arc(S / 2, S / 2, 50, 0, 7); g.fill();
    g.strokeStyle = edge; g.lineWidth = 3; g.stroke();
    g.font = `86px ${SERIF}`; g.lineWidth = 5; g.strokeStyle = white ? '#5a4a32' : '#000';
    g.strokeText(GLYPH[o.shape], S / 2, S / 2 + 6);
    g.fillStyle = white ? '#fffaf0' : '#141110'; g.fillText(GLYPH[o.shape], S / 2, S / 2 + 6);
  } else if (o.shape === 'pawn') {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(S / 2 + 3, S / 2 + 4, 52, 0, 7); g.fill();
    g.fillStyle = fill; g.beginPath(); g.arc(S / 2, S / 2, 52, 0, 7); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 4; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(S / 2, S / 2, 26, 0, 7); g.fill();
    g.fillStyle = '#111'; g.font = `900 46px ${FONT}`; g.fillText((o.label || '?').trim().slice(0, 1).toUpperCase(), S / 2, S / 2 + 3);
  } else {
    // casa ou hotel: telhado visto de cima
    const w = o.shape === 'hotel' ? 120 : 92, h = o.shape === 'hotel' ? 78 : 92;
    const x = (S - w) / 2, y = (S - h) / 2;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 4, y + 5, w, h);
    g.fillStyle = fill; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + h / 2, w, h / 2);
    g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(x, y, w, h);
    g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
  }
  const url = c.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
