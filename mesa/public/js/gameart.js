// Desenhos dos jogos prontos, feitos no navegador: tabuleiros (viram a "imagem do mapa"), faces das
// cartas (Cores e truco) e as peças vistas de cima (mapa 2D). Tudo fica guardado depois da 1ª vez.
import { G, BOARDS, CORES, SUIT, MAG_SPACES, MAG_GROUPS, magCell, QUEM, VIDA_SPACES, vidaCell, CROC_TEETH, CROC_SIZE, crocTooth } from './games.js';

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
  else if (board === 'quem') quemBoard(g, W, H);
  else if (board === 'vida') vidaBoard(g, W, H);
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

// Quem é?: duas bandejas (azul e vermelha) para os rostos
function quemBoard(g, W, H) {
  woodBg(g, W, H, '#6a4424');
  const trays = [[0.55 * G, '#1f5fb8', 'Lado azul'], [8.45 * G, '#b8322a', 'Lado vermelho']];
  for (const [x, col, name] of trays) {
    const w = 6.6 * G;
    g.fillStyle = 'rgba(0,0,0,0.35)'; rr(g, x + 6, 0.62 * G + 8, w, 6.15 * G, 26); g.fill();
    g.fillStyle = col; rr(g, x, 0.62 * G, w, 6.15 * G, 26); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.08)'; rr(g, x + 10, 0.62 * G + 10, w - 20, 6.15 * G - 20, 18); g.fill();
    // trilhos de cada fileira (onde os rostos ficam em pé)
    for (let r = 0; r < 4; r++) {
      const y = (1.55 + r * 1.45 + 0.58) * G;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 22, y, w - 44, 9);
      g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 22, y + 9, w - 44, 3);
    }
    g.fillStyle = '#fff'; g.font = `800 26px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(name.toUpperCase(), x + w / 2, 0.33 * G);
  }
  // logotipo no meio
  g.save(); g.translate(7.75 * G, 3.7 * G);
  g.fillStyle = '#f2cc1f'; g.beginPath(); g.arc(0, 0, 0.72 * G, 0, 7); g.fill();
  g.strokeStyle = '#7a4c12'; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#5b3a8a'; g.font = `900 92px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 6);
  g.rotate(-Math.PI / 2); g.fillStyle = 'rgba(255,240,210,0.8)'; g.font = `900 30px ${FONT}`; g.fillText('QUEM É?', -1.9 * G, 0);
  g.restore();
  g.fillStyle = 'rgba(255,230,190,0.6)'; g.font = `700 20px ${FONT}`; g.textAlign = 'center';
  g.fillText('Personagens secretos', 8 * G, 9.55 * G);
}

// Caminhos da Vida: trilha em zigue-zague sobre um campo, com a área das cartas à direita
const VIDA_STYLE = {
  inicio: ['#2f9e44', '🎓'], pag: ['#4caf50', '💰'], ganha: ['#7cc8f0', '😀'], paga: ['#f2a65a', '💸'], carta: ['#f2cc1f', '⭐'],
  casa: ['#a77bd8', '🏠'], bebe: ['#f28ab2', '👶'], pare: ['#d8322f', '✋'], fim: ['#8b5a2b', '🏖'],
};
function vidaBoard(g, W, H) {
  const B = 13.5 * G;
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#8fd16a'); grd.addColorStop(1, '#5aa646');
  g.fillStyle = grd; g.fillRect(0, 0, B, H);
  noise(g, B, H, 9000, ['rgba(0,60,0,0.08)', 'rgba(255,255,255,0.07)'], 3);
  // enfeites: árvores, casinhas e lagos nas faixas entre as linhas da trilha
  let sd = 11; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (const row of [0, 2, 4, 6, 8, 10]) for (let c = 0; c < 13; c++) {
    if (rnd() < 0.35) continue;
    const x = (c + 0.2 + rnd() * 0.6) * G, y = (row + 0.25 + rnd() * 0.5) * G, k = rnd();
    if (row !== 0 && row !== 10 && (c === 1 || c === 12)) continue;
    if (k < 0.55) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(x + 6, y + 14, 18, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#6b4325'; g.fillRect(x - 3, y, 6, 14); g.fillStyle = rnd() < 0.5 ? '#2e7d32' : '#3f9a4a'; g.beginPath(); g.arc(x, y - 6, 15, 0, 7); g.fill(); }
    else if (k < 0.85) { g.fillStyle = ['#f6e7c8', '#e7c6a1', '#d7e8f6'][Math.floor(rnd() * 3)]; g.fillRect(x - 14, y - 6, 28, 20);
      g.fillStyle = '#b23a2e'; g.beginPath(); g.moveTo(x - 18, y - 6); g.lineTo(x, y - 22); g.lineTo(x + 18, y - 6); g.fill(); g.fillStyle = '#5a3a1e'; g.fillRect(x - 4, y + 4, 8, 10); }
    else { g.fillStyle = '#4ba3d9'; g.beginPath(); g.ellipse(x, y, 26, 12, 0, 0, 7); g.fill(); }
  }
  // estrada ligando as casas
  const pts = VIDA_SPACES.map((_, i) => { const [c, r] = vidaCell(i); return [(c + 0.5) * G, (r + 0.5) * G]; });
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, col] of [[52, '#5d5d5d'], [44, '#7b7b7b']]) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  }
  g.setLineDash([12, 12]); g.strokeStyle = '#f2e6a0'; g.lineWidth = 3;
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.setLineDash([]);
  // casas da trilha
  VIDA_SPACES.forEach((sp, i) => {
    const [x, y] = pts[i], [col, icon] = VIDA_STYLE[sp.type], s = 0.86 * G;
    g.fillStyle = 'rgba(0,0,0,0.3)'; rr(g, x - s / 2 + 3, y - s / 2 + 4, s, s, 14); g.fill();
    g.fillStyle = col; rr(g, x - s / 2, y - s / 2, s, s, 14); g.fill();
    g.strokeStyle = sp.type === 'pare' || sp.type === 'fim' || sp.type === 'inicio' ? '#fff' : 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `22px ${FONT}`; g.fillText(icon, x, y - 22);
    const light = sp.type === 'pare' || sp.type === 'fim' || sp.type === 'inicio' || sp.type === 'pag';
    g.fillStyle = light ? '#fff' : '#1d1a14';
    let fs = sp.text.length > 26 ? 9.5 : 11;
    g.font = `800 ${fs}px ${FONT}`;
    while (fs > 7 && Math.max(...sp.text.split(' ').map(w => g.measureText(w).width)) > s - 8) { fs -= 0.5; g.font = `800 ${fs}px ${FONT}`; }
    const ls = wrapLines(g, sp.text, s - 8).slice(0, 4);
    ls.forEach((l, k) => g.fillText(l, x, y + 8 + (k - (ls.length - 1) / 2) * 11.5));
  });
  // setas de começo e fim
  g.fillStyle = '#fff'; g.font = `900 16px ${FONT}`; g.textAlign = 'center';
  g.fillText('COMEÇO', pts[0][0], pts[0][1] - 0.6 * G);
  g.fillText('FIM', pts[63][0], pts[63][1] + 0.62 * G);
  // área das cartas e do dinheiro
  g.save(); g.translate(B, 0); woodBg(g, W - B, H, '#5a3519'); g.restore();
  g.fillStyle = 'rgba(0,0,0,0.25)'; rr(g, B + 0.15 * G, 0.15 * G, W - B - 0.3 * G, 3.2 * G, 18); g.fill();
  rr(g, B + 0.15 * G, 3.55 * G, W - B - 0.3 * G, 3.6 * G, 18); g.fill();
  g.fillStyle = 'rgba(255,230,190,0.7)'; g.font = `700 19px ${FONT}`; g.textAlign = 'center';
  [['Profissões', 14.1], ['Casas', 16.25], ['Cartas da Vida', 18.4]].forEach(([t, c]) => g.fillText(t, (c + 0.5) * G, 3.1 * G));
  g.fillText('Dinheiro (em mil)', B + (W - B) / 2, 3.85 * G);
}

// ---------- Quem é?: os rostos ----------
const SKIN = ['#f3d2b3', '#d9a77c', '#a8714a', '#6b4429'];
const HAIR = { preto: '#1d1a18', castanho: '#5a3620', loiro: '#e3c065', ruivo: '#b8461f', grisalho: '#bdb9b2', '': '#3a2a20' };
const EYES = { azul: '#3d7fd1', verde: '#3f9a4a', castanho: '#5a3a1e' };
const BG = ['#cfe3f7', '#f7d9cf', '#d8f0cf', '#f3e8bf', '#e6d6f3', '#cdeee8'];
const SHIRT = ['#2f6fb5', '#c0392b', '#2f9e44', '#e08a1e', '#7b4bb3', '#1a8a8a', '#c2417a', '#55606e'];
function portrait(g, p, S) {
  const cx = S / 2;
  const skin = SKIN[p.skin], hair = HAIR[p.hairColor], hatCol = SHIRT[(p.i * 3 + 2) % SHIRT.length];
  const shade = (a) => `rgba(0,0,0,${a})`;
  g.fillStyle = BG[p.i % BG.length]; g.fillRect(0, 0, S, S);
  // ombros
  g.fillStyle = SHIRT[p.i % SHIRT.length]; g.beginPath(); g.ellipse(cx, S * 1.02, S * 0.4, S * 0.25, 0, 0, 7); g.fill();
  g.fillStyle = skin; g.fillRect(cx - S * 0.07, S * 0.62, S * 0.14, S * 0.14);
  g.fillStyle = shade(0.12); g.fillRect(cx - S * 0.07, S * 0.62, S * 0.14, S * 0.05);
  // cabelo de trás
  g.fillStyle = hair;
  if (p.hair === 'longo') { rr(g, cx - S * 0.27, S * 0.2, S * 0.54, S * 0.62, S * 0.2); g.fill(); }
  if (p.hair === 'cacheado') for (let k = 0; k < 14; k++) { const a = Math.PI * (0.85 + k / 13 * 1.3); g.beginPath(); g.arc(cx + Math.cos(a) * S * 0.26, S * 0.44 + Math.sin(a) * S * 0.27, S * 0.085, 0, 7); g.fill(); }
  if (p.hair === 'rabo') { g.beginPath(); g.ellipse(cx + S * 0.3, S * 0.36, S * 0.07, S * 0.13, -0.5, 0, 7); g.fill(); }
  // orelhas e brincos
  g.fillStyle = skin;
  for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(cx + sx * S * 0.215, S * 0.47, S * 0.04, S * 0.06, 0, 0, 7); g.fill(); }
  if (p.earring) { g.fillStyle = '#f2c230'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * S * 0.22, S * 0.55, S * 0.022, 0, 7); g.fill(); } }
  // rosto
  g.fillStyle = skin; g.beginPath(); g.ellipse(cx, S * 0.45, S * 0.2, S * 0.25, 0, 0, 7); g.fill();
  // barba
  const beardCol = p.hair === 'careca' ? '#3a2a20' : hair;
  if (p.beard === 'barba') { g.fillStyle = beardCol; g.beginPath(); g.ellipse(cx, S * 0.56, S * 0.19, S * 0.15, 0, 0.05, Math.PI - 0.05); g.fill();
    g.fillStyle = skin; g.beginPath(); g.ellipse(cx, S * 0.58, S * 0.07, S * 0.035, 0, 0, 7); g.fill(); }
  // cabelo da frente
  g.fillStyle = hair;
  if (p.hair === 'curto' || p.hair === 'longo' || p.hair === 'rabo') { g.beginPath(); g.ellipse(cx, S * 0.31, S * 0.215, S * 0.13, 0, Math.PI, 0); g.fill();
    g.beginPath(); g.ellipse(cx - S * 0.05, S * 0.3, S * 0.17, S * 0.08, 0.25, 0, Math.PI); g.fill(); }
  if (p.hair === 'longo') { g.fillRect(cx - S * 0.215, S * 0.3, S * 0.05, S * 0.3); g.fillRect(cx + S * 0.165, S * 0.3, S * 0.05, S * 0.3); }
  if (p.hair === 'cacheado') for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(cx - S * 0.17 + k * S * 0.057, S * 0.24 + (k % 2) * S * 0.02, S * 0.065, 0, 7); g.fill(); }
  if (p.hair === 'careca') { g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(cx - S * 0.06, S * 0.27, S * 0.06, S * 0.03, -0.4, 0, 7); g.fill(); }
  // olhos e sobrancelhas
  for (const sx of [-1, 1]) {
    const ex = cx + sx * S * 0.08, ey = S * 0.44;
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, S * 0.04, S * 0.028, 0, 0, 7); g.fill();
    g.fillStyle = EYES[p.eyes]; g.beginPath(); g.arc(ex, ey, S * 0.021, 0, 7); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(ex, ey, S * 0.01, 0, 7); g.fill();
    g.strokeStyle = p.hair === 'careca' || p.hairColor === 'loiro' ? '#6b4a2a' : hair; g.lineWidth = S * 0.018; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ex - S * 0.04, ey - S * 0.05); g.lineTo(ex + S * 0.04, ey - S * 0.055 + sx * S * 0.006); g.stroke();
  }
  // nariz e boca
  g.strokeStyle = shade(0.35); g.lineWidth = S * 0.012;
  g.beginPath(); g.moveTo(cx, S * 0.47); g.quadraticCurveTo(cx - S * 0.025, S * 0.52, cx + S * 0.01, S * 0.525); g.stroke();
  g.strokeStyle = '#8a3b33'; g.lineWidth = S * 0.016;
  g.beginPath(); g.arc(cx, S * 0.55, S * 0.055, 0.3, Math.PI - 0.3); g.stroke();
  if (p.beard === 'bigode') { g.fillStyle = beardCol; g.beginPath(); g.ellipse(cx - S * 0.04, S * 0.545, S * 0.05, S * 0.018, 0.2, 0, 7); g.ellipse(cx + S * 0.04, S * 0.545, S * 0.05, S * 0.018, -0.2, 0, 7); g.fill(); }
  // óculos
  if (p.glasses) {
    g.strokeStyle = '#222'; g.lineWidth = S * 0.014;
    for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * S * 0.08, S * 0.44, S * 0.055, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(cx - S * 0.025, S * 0.435); g.lineTo(cx + S * 0.025, S * 0.435); g.stroke();
  }
  // chapéu ou boné
  if (p.hat === 'chapeu') {
    g.fillStyle = hatCol; g.beginPath(); g.ellipse(cx, S * 0.25, S * 0.33, S * 0.06, 0, 0, 7); g.fill();
    rr(g, cx - S * 0.17, S * 0.06, S * 0.34, S * 0.2, S * 0.06); g.fill();
    g.fillStyle = shade(0.3); g.fillRect(cx - S * 0.17, S * 0.2, S * 0.34, S * 0.035);
  } else if (p.hat === 'bone') {
    g.fillStyle = hatCol; g.beginPath(); g.ellipse(cx, S * 0.28, S * 0.215, S * 0.15, 0, Math.PI, 0); g.fill();
    g.beginPath(); g.ellipse(cx + S * 0.12, S * 0.28, S * 0.17, S * 0.04, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, S * 0.15, S * 0.02, 0, 7); g.fill();
  }
}
function quemFace(g, n) {
  const p = QUEM[Number(n)] || QUEM[0];
  g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, CW, CH);
  g.fillStyle = '#5b3a8a'; rr(g, 6, 6, CW - 12, CH - 12, 16); g.fill();
  g.save(); rr(g, 18, 18, CW - 36, CW - 36, 12); g.clip(); g.translate(18, 18); portrait(g, p, CW - 36); g.restore();
  g.fillStyle = '#fff'; g.font = `900 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(p.name, CW / 2, CW + 22);
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `600 15px ${FONT}`;
  const t = [p.glasses ? 'óculos' : '', p.hat ? (p.hat === 'bone' ? 'boné' : 'chapéu') : '', p.beard || '', p.earring ? 'brincos' : ''].filter(Boolean).join(' · ');
  g.fillText(t || ' ', CW / 2, CW + 62);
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
  else if (kind === 'qe') quemFace(g, a);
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
  if (o.shape === 'tile' && !o.down && o.face) return faceUrl(o.face);
  if (o.shape === 'croc') return crocUrl(o);
  if (o.shape === 'car') return carUrl(o);
  if (o.shape === 'tile') return tileBackUrl(o.color);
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

// rosto abaixado (visto de cima: o verso na cor do lado)
function tileBackUrl(color) {
  const key = 'tb:' + color;
  if (cache.has(key)) return cache.get(key);
  const [c, g] = canvas(128, 179);
  g.fillStyle = color || '#1f6fd1'; rr(g, 4, 4, 120, 171, 12); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.25)'; rr(g, 14, 14, 100, 151, 8); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = `900 70px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 94);
  const url = c.toDataURL('image/png'); cache.set(key, url); return url;
}

// carro visto de cima, com os pinos (pessoas) nos bancos
const PEG_SPOTS = [[0.36, 0.32], [0.36, 0.68], [0.55, 0.32], [0.55, 0.68], [0.72, 0.32], [0.72, 0.68]];
function carUrl(o) {
  const key = 'car:' + [o.color, o.pegs || 1].join(':');
  if (cache.has(key)) return cache.get(key);
  const W = 140, H = 85;
  const [c, g] = canvas(W, H);
  g.fillStyle = 'rgba(0,0,0,0.3)'; rr(g, 8, 10, W - 12, H - 14, 26); g.fill();
  g.fillStyle = '#111'; for (const [x, y] of [[26, 6], [26, H - 14], [W - 40, 6], [W - 40, H - 14]]) { rr(g, x, y, 24, 9, 3); g.fill(); }
  g.fillStyle = o.color || '#c0392b'; rr(g, 4, 8, W - 12, H - 18, 24); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#bfe4f5'; rr(g, W - 32, 16, 14, H - 34, 5); g.fill();
  for (let k = 0; k < 6; k++) {
    const [u, v] = PEG_SPOTS[k], x = u * W, y = v * H - 4;
    if (k < (o.pegs || 1)) { g.fillStyle = k % 2 ? '#f28ab2' : '#5aa2e6'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 2; g.stroke(); }
    else { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  }
  const url = c.toDataURL('image/png'); cache.set(key, url); return url;
}

// jacaré visto de cima, com a boca aberta e os dentes numerados (apertados ficam escuros)
function crocUrl(o) {
  const teeth = o.teeth || [];
  const key = 'croc:' + teeth.map(x => (x ? 1 : 0)).join('') + (o.bit ? 'b' : '');
  if (cache.has(key)) return cache.get(key);
  const [L, Wd] = CROC_SIZE, P = 100;            // P pixels por casa
  const W = L * P, H = Wd * P;
  const [c, g] = canvas(W, H);
  const X = (x) => (x + L / 2) * P, Z = (z) => (z + Wd / 2) * P;
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(X(-0.4) + 6, Z(0) + 8, 2 * P, 0.8 * P, 0, 0, 7); g.fill();
  const green = o.color || '#3f8f3a';
  // patas e cauda
  g.fillStyle = '#2f6e2b';
  for (const [x, z] of [[-0.1, -0.78], [-0.1, 0.78], [-1.2, -0.72], [-1.2, 0.72]]) { g.beginPath(); g.ellipse(X(x), Z(z), 0.2 * P, 0.16 * P, 0, 0, 7); g.fill(); }
  g.fillStyle = green; g.beginPath(); g.moveTo(X(-1.3), Z(-0.35)); g.quadraticCurveTo(X(-1.9), Z(-0.1), X(-2.08), Z(0.15)); g.quadraticCurveTo(X(-1.8), Z(0.2), X(-1.3), Z(0.35)); g.fill();
  // corpo
  g.beginPath(); g.ellipse(X(-0.55), Z(0), 1.0 * P, 0.68 * P, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.12)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(X(-1.2 + k * 0.25), Z(-0.1 + (k % 2) * 0.2), 0.08 * P, 0, 7); g.fill(); }
  // mandíbula de baixo (boca aberta) ou focinho fechado
  g.fillStyle = green; rr(g, X(0.2), Z(-0.58), 1.88 * P, 1.16 * P, 0.5 * P); g.fill();
  if (!o.bit) {
    g.fillStyle = '#e8838f'; rr(g, X(0.38), Z(-0.4), 1.6 * P, 0.8 * P, 0.38 * P); g.fill();
    g.fillStyle = '#c45a68'; g.beginPath(); g.ellipse(X(0.95), Z(0), 0.45 * P, 0.16 * P, 0, 0, 7); g.fill();
    for (let i = 0; i < CROC_TEETH; i++) {
      const t = crocTooth(i), x = X(t.x), y = Z(t.z), on = !!teeth[i];
      g.fillStyle = on ? '#8f8778' : '#fffdf5'; g.beginPath(); g.arc(x, y, 0.1 * P, 0, 7); g.fill();
      g.strokeStyle = on ? '#5a544a' : '#b9ad92'; g.lineWidth = 2; g.stroke();
      g.fillStyle = on ? '#e9e3d6' : '#3a3428'; g.font = `800 ${0.11 * P}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), x, y + 1);
    }
  } else {
    g.fillStyle = '#356f31'; g.fillRect(X(0.25), Z(-0.02), 1.8 * P, 4);
    g.fillStyle = '#fff'; g.font = `900 ${0.32 * P}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NHAC!', X(1.15), Z(0.02));
  }
  // olhos no alto da cabeça
  for (const s of [-1, 1]) {
    g.fillStyle = green; g.beginPath(); g.arc(X(0.15), Z(s * 0.32), 0.17 * P, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X(0.18), Z(s * 0.32), 0.11 * P, 0, 7); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(X(0.21), Z(s * 0.32), 0.05 * P, 0, 7); g.fill();
  }
  const url = c.toDataURL('image/png'); cache.set(key, url); return url;
}
