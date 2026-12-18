// O "entendimento" do mapa para o 3D: o que é muro, estrada, água, casa, árvore, mesa…
// Junta três fontes, nesta ordem de força:
//   1. as cores da imagem (só o básico: grama, água, areia, lava; muro só onde é quase preto);
//   2. os objetos que a IA de visão achou no mapa (caixas com o tipo de cada coisa);
//   3. o pincel do mestre (sempre vence).
// Roda no servidor (conferir o que chega) e no navegador (montar o mundo e o editor).

export const T = { FLOOR: 0, GRASS: 1, FOREST: 2, WATER: 3, WALL: 4, SAND: 5, LAVA: 6, SNOW: 7, BUILDING: 8, ROAD: 9 };
export const SUB = 4;          // amostras da imagem por quadrado da grade
export const MAXRES = 320;     // no máximo 320 amostras no lado maior

// Tipos que a IA (ou o mestre) pode marcar. Áreas mudam o chão; objetos viram modelos 3D.
export const AREAS = ['parede', 'vazio', 'porta', 'estrada', 'piso', 'ponte', 'agua', 'lava', 'floresta', 'grama', 'areia', 'construcao'];
export const PROPS = ['arvore', 'arbusto', 'pedra', 'mesa', 'cadeira', 'cama', 'barril', 'caixa', 'bau', 'estante', 'lareira', 'fogueira',
  'poco', 'estatua', 'pilar', 'escada', 'carroca', 'barco', 'tenda', 'cerca', 'tocha', 'altar', 'tumulo', 'cristal'];
// 'descobrir': o mestre marca uma área e a IA diz o que tem ali dentro
export const ASK = 'descobrir';
export const KINDS = [ASK, ...AREAS, ...PROPS];
export const KIND_NAMES = {
  descobrir: '❓ IA, o que é isto?', parede: 'Muro / parede', vazio: 'Rocha (fora do mapa)', porta: 'Porta / passagem', estrada: 'Estrada / trilha', piso: 'Piso / chão',
  ponte: 'Ponte', agua: 'Água', lava: 'Lava', floresta: 'Floresta', grama: 'Grama', areia: 'Areia', construcao: 'Casa / construção',
  arvore: 'Árvore', arbusto: 'Arbusto', pedra: 'Pedra', mesa: 'Mesa', cadeira: 'Cadeira', cama: 'Cama', barril: 'Barril', caixa: 'Caixa',
  bau: 'Baú', estante: 'Estante', lareira: 'Lareira', fogueira: 'Fogueira', poco: 'Poço', estatua: 'Estátua', pilar: 'Pilar / coluna',
  escada: 'Escada', carroca: 'Carroça', barco: 'Barco', tenda: 'Tenda', cerca: 'Cerca', tocha: 'Tocha', altar: 'Altar', tumulo: 'Túmulo',
  cristal: 'Cristal',
};
export const MAX_OBJECTS = 400;

// Pincel do mestre: uma letra por amostra ('.' = deixa o automático decidir)
export const PAINT = { '.': null, W: T.WALL, F: T.ROAD, A: T.WATER, M: T.FOREST, B: T.BUILDING, L: T.LAVA };
export const PAINT_NAMES = { W: 'Muro', F: 'Chão livre', A: 'Água', M: 'Floresta', B: 'Casa', L: 'Lava', '.': 'Borracha (automático)' };

export function gridSize(sc) {
  const cellsX = sc.width / sc.gridSize, cellsY = sc.height / sc.gridSize;
  let cols = Math.round(cellsX * SUB), rows = Math.round(cellsY * SUB);
  const k = Math.min(1, MAXRES / Math.max(cols, rows));
  cols = Math.max(8, Math.round(cols * k)); rows = Math.max(8, Math.round(cols * cellsY / cellsX));
  return { cols, rows };
}

// pincel guardado compacto: "W12.300F5" = 12 muros, 300 automáticos, 5 chão livre
export function encodePaint(arr) {
  let out = '', i = 0;
  while (i < arr.length) {
    const c = arr[i]; let n = 1;
    while (i + n < arr.length && arr[i + n] === c) n++;
    out += c + (n > 1 ? n : '');
    i += n;
  }
  return out;
}
export function decodePaint(str, n) {
  const out = new Array(n).fill('.');
  if (typeof str !== 'string') return out;
  let i = 0;
  const re = /([.WFAMBL])(\d*)/g; let m;
  while ((m = re.exec(str)) && i < n) {
    const k = Math.min(n - i, m[2] ? Number(m[2]) : 1);
    out.fill(m[1], i, i + k); i += k;
  }
  return out;
}

const n1000 = (v) => Math.max(0, Math.min(1000, Math.round(Number(v) || 0)));
// Confere o que a IA ou o mestre mandou (no servidor)
export function cleanLayout(l, sc) {
  if (!l || typeof l !== 'object') return null;
  const objects = [];
  for (const o of Array.isArray(l.objects) ? l.objects.slice(0, MAX_OBJECTS) : []) {
    if (!o || !KINDS.includes(o.k) || !Array.isArray(o.b) || o.b.length !== 4) continue;
    let [y0, x0, y1, x1] = o.b.map(n1000);
    if (y1 < y0) [y0, y1] = [y1, y0];
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (y1 - y0 < 1 && x1 - x0 < 1) continue;
    objects.push({ k: o.k, b: [y0, x0, y1, x1], ...(typeof o.l === 'string' && o.l.trim() ? { l: o.l.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 40) } : {}), ...(o.m ? { m: 1 } : {}) });
  }
  let paint = '';
  if (typeof l.paint === 'string' && l.paint.length <= 250000 && /^([.WFAMBL]\d*)*$/.test(l.paint) && sc) {
    const { cols, rows } = gridSize(sc);
    paint = encodePaint(decodePaint(l.paint, cols * rows));
    if (/^\.\d*$/.test(paint)) paint = '';
  }
  return { objects, paint, ai: !!l.ai, at: Number.isFinite(l.at) ? l.at : 0 };
}

// Lê a resposta de texto da IA: {"objetos":[{"tipo":"mesa","box_2d":[y0,x0,y1,x1],"rotulo":"..."}]}
export function parseAiObjects(text) {
  if (typeof text !== 'string') return [];
  let s = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = s.indexOf('{'), b = s.indexOf('['), start = a < 0 ? b : b < 0 ? a : Math.min(a, b);
  if (start > 0) s = s.slice(start);
  let data;
  try { data = JSON.parse(s); } catch {
    // resposta cortada no meio: aproveita os objetos completos
    const cut = s.lastIndexOf('}');
    try { data = JSON.parse(s.slice(0, cut + 1) + (s.trimStart().startsWith('[') ? ']' : ']}')); } catch { return []; }
  }
  const list = Array.isArray(data) ? data : Array.isArray(data?.objetos) ? data.objetos : Array.isArray(data?.objects) ? data.objects : [];
  const alias = { muro: 'parede', wall: 'parede', door: 'porta', road: 'estrada', path: 'estrada', trilha: 'estrada', floor: 'piso', water: 'agua',
    'água': 'agua', rio: 'agua', lago: 'agua', river: 'agua', tree: 'arvore', 'árvore': 'arvore', house: 'construcao', casa: 'construcao',
    building: 'construcao', 'construção': 'construcao', table: 'mesa', chair: 'cadeira', bed: 'cama', barrel: 'barril', crate: 'caixa',
    chest: 'bau', 'baú': 'bau', rock: 'pedra', bush: 'arbusto', well: 'poco', 'poço': 'poco', statue: 'estatua', 'estátua': 'estatua',
    pillar: 'pilar', column: 'pilar', coluna: 'pilar', stairs: 'escada', cart: 'carroca', 'carroça': 'carroca', boat: 'barco', tent: 'tenda',
    fence: 'cerca', torch: 'tocha', fireplace: 'lareira', campfire: 'fogueira', fire: 'fogueira', bookshelf: 'estante', tomb: 'tumulo',
    'túmulo': 'tumulo', crystal: 'cristal', bridge: 'ponte', forest: 'floresta', grass: 'grama', sand: 'areia', void: 'vazio' };
  const out = [];
  for (const o of list) {
    if (!o || typeof o !== 'object') continue;
    let k = String(o.tipo ?? o.type ?? o.k ?? o.label ?? '').toLowerCase().trim();
    k = alias[k] || k;
    const box = o.box_2d ?? o.box ?? o.b;
    if (!KINDS.includes(k) || k === ASK || !Array.isArray(box) || box.length !== 4) continue;
    out.push({ k, b: box, l: typeof (o.rotulo ?? o.label) === 'string' ? (o.rotulo ?? o.label) : undefined });
  }
  return out;
}

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const satOf = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx ? (mx - mn) / mx : 0; };

// Cor sozinha -> terreno. Bem cuidadoso: muro só no quase preto (estrada escura não vira muro).
export function classify(r, g, b, v = 0) {
  const l = lum(r, g, b), s = satOf(r, g, b);
  if (l < 24 && s < 0.35) return T.WALL;
  if (r > 170 && g > 50 && g < 175 && b < 90 && s > 0.55 && r > g * 1.35) return T.LAVA;
  if (b > r + 18 && b > g - 12 && s > 0.2) return T.WATER;
  if (g > r + 6 && g > b + 4) return l < 100 || (v > 600 && l < 140) ? T.FOREST : T.GRASS;
  if (l > 225 && s < 0.12) return T.SNOW;
  if (r > b + 35 && g > b + 18 && l > 140 && s > 0.22) return T.SAND;
  return T.FLOOR;
}

// Lê a imagem numa grade de cores (navegador)
export function sampleImage(img, sc) {
  const { cols, rows } = gridSize(sc);
  let src = img, w = img.naturalWidth || img.width, hh = img.naturalHeight || img.height;
  while (w / 2 >= cols * 2 && hh / 2 >= rows * 2) {
    const c = document.createElement('canvas'); c.width = Math.round(w / 2); c.height = Math.round(hh / 2);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); src = c; w = c.width; hh = c.height;
  }
  const fine = document.createElement('canvas'); fine.width = cols * 2; fine.height = rows * 2;
  const fg = fine.getContext('2d', { willReadFrequently: true });
  fg.imageSmoothingQuality = 'high';
  fg.drawImage(src, 0, 0, fine.width, fine.height);
  const fd = fg.getImageData(0, 0, fine.width, fine.height).data;
  const n = cols * rows, color = new Float32Array(n * 3), vari = new Float32Array(n);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let r = 0, g = 0, b = 0; const ls = [];
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const i = ((y * 2 + dy) * fine.width + x * 2 + dx) * 4;
      r += fd[i]; g += fd[i + 1]; b += fd[i + 2]; ls.push(lum(fd[i], fd[i + 1], fd[i + 2]));
    }
    const j = y * cols + x, m = ls.reduce((a, c) => a + c, 0) / 4;
    color[j * 3] = r / 4; color[j * 3 + 1] = g / 4; color[j * 3 + 2] = b / 4;
    vari[j] = ls.reduce((a, c) => a + (c - m) ** 2, 0) / 4;
  }
  return { cols, rows, color, vari };
}

// k-médias em 1 a 3 grupos (cores de uma caixa)
function groups(px, k) {
  if (px.length <= k) return px.map(p => ({ c: p.c, members: [p] }));
  const sorted = [...px].sort((a, b) => lum(...a.c) - lum(...b.c));
  let cs = Array.from({ length: k }, (_, i) => sorted[Math.floor((i + 0.5) * sorted.length / k)].c.slice());
  let gs = [];
  for (let it = 0; it < 6; it++) {
    gs = cs.map(() => []);
    for (const p of px) {
      let bi = 0, bd = Infinity;
      cs.forEach((c, i) => { const d = (p.c[0] - c[0]) ** 2 + (p.c[1] - c[1]) ** 2 + (p.c[2] - c[2]) ** 2; if (d < bd) { bd = d; bi = i; } });
      gs[bi].push(p);
    }
    cs = gs.map((g, i) => g.length ? [0, 1, 2].map(ch => g.reduce((s, p) => s + p.c[ch], 0) / g.length) : cs[i]);
  }
  return gs.map((g, i) => ({ c: cs[i], members: g })).filter(g => g.members.length);
}
// qual grupo de cor da caixa é "a coisa" marcada (a água é o azul, a estrada é o tom mais sem cor…)
const PICK = {
  agua: ([r, g, b]) => b - (r + g) / 2,
  lava: ([r, g, b]) => r - b + satOf(r, g, b) * 80,
  floresta: ([r, g, b]) => g - (r + b) / 2 - lum(r, g, b) * 0.3,
  grama: ([r, g, b]) => g - (r + b) / 2,
  areia: ([r, g, b]) => (r + g) / 2 - b + lum(r, g, b) * 0.2,
  estrada: ([r, g, b]) => -satOf(r, g, b) * 100 - Math.abs(g - (r + b) / 2),
  piso: ([r, g, b]) => -satOf(r, g, b) * 100,
  ponte: ([r, g, b]) => (r - b) - Math.abs(g - r) * 0.5,
};
const AREA_CLASS = { agua: T.WATER, lava: T.LAVA, floresta: T.FOREST, grama: T.GRASS, areia: T.SAND, estrada: T.ROAD, piso: T.ROAD, ponte: T.ROAD };

// O terreno final de cada amostra: cores + IA + pincel
export function buildTerrain(sample, layout) {
  const { cols, rows, color, vari } = sample;
  const n = cols * rows, cls = new Uint8Array(n);
  for (let j = 0; j < n; j++) cls[j] = classify(color[j * 3], color[j * 3 + 1], color[j * 3 + 2], vari[j]);
  // limpa pontinhos soltos de muro/água/lava
  const tmp = cls.slice();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const j = y * cols + x, c = tmp[j];
    if (c !== T.WALL && c !== T.WATER && c !== T.LAVA) continue;
    let same = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if ((dx || dy) && xx >= 0 && yy >= 0 && xx < cols && yy < rows && tmp[yy * cols + xx] === c) same++;
    }
    if (same < 2) cls[j] = T.FLOOR;
  }
  const objs = layout?.objects || [];
  const cellsOf = (o) => {
    const [y0, x0, y1, x1] = o.b;
    const cx0 = Math.max(0, Math.floor(x0 / 1000 * cols)), cx1 = Math.min(cols - 1, Math.max(cx0, Math.ceil(x1 / 1000 * cols) - 1));
    const cy0 = Math.max(0, Math.floor(y0 / 1000 * rows)), cy1 = Math.min(rows - 1, Math.max(cy0, Math.ceil(y1 / 1000 * rows) - 1));
    const out = [];
    for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) out.push(y * cols + x);
    return out;
  };
  const px = (cells) => cells.map(j => ({ j, c: [color[j * 3], color[j * 3 + 1], color[j * 3 + 2]] }));
  // com IA, ela manda nos muros: os muros só de cor somem (a IA diz onde são)
  if (objs.some(o => o.k === 'parede' || o.k === 'vazio')) for (let j = 0; j < n; j++) if (cls[j] === T.WALL) cls[j] = T.FLOOR;
  const area = (o) => (o.b[2] - o.b[0]) * (o.b[3] - o.b[1]);
  const order = objs.filter(o => AREAS.includes(o.k)).sort((a, b) => area(b) - area(a));    // grandes primeiro, pequenos por cima
  for (const o of order) {
    const cells = cellsOf(o);
    if (!cells.length) continue;
    if (o.k === 'construcao') { for (const j of cells) cls[j] = T.BUILDING; continue; }
    if (o.k === 'porta') { for (const j of cells) if (cls[j] === T.WALL || cls[j] === T.BUILDING) cls[j] = T.ROAD; continue; }
    if (o.k === 'parede' || o.k === 'vazio') {
      // muro: a parte mais escura da caixa (uma caixa fina inteira; numa grande, só o escuro)
      const p = px(cells);
      const ls = p.map(q => lum(...q.c)).sort((a, b) => a - b);
      const spread = ls[Math.floor(ls.length * 0.9)] - ls[Math.floor(ls.length * 0.1)];
      const thin = Math.min(o.b[2] - o.b[0], o.b[3] - o.b[1]) < 25;
      if (thin || spread < 30) { for (const j of cells) if (cls[j] !== T.BUILDING) cls[j] = T.WALL; continue; }
      const cut = ls[Math.floor(ls.length * 0.1)] + spread * 0.45;
      for (const q of p) if (lum(...q.c) <= cut && cls[q.j] !== T.BUILDING) cls[q.j] = T.WALL;
      continue;
    }
    const pick = PICK[o.k], to = AREA_CLASS[o.k];
    if (!pick || to === undefined) continue;
    const p = px(cells);
    const gs = groups(p, p.length > 40 ? 3 : 2);
    const best = gs.reduce((a, g) => (pick(g.c) > pick(a.c) ? g : a), gs[0]);
    const target = gs.length > 1 && best.members.length < p.length * 0.15 ? p : best.members;   // grupo minúsculo: pega a caixa toda
    for (const q of target) if (cls[q.j] !== T.BUILDING || to === T.ROAD) cls[q.j] = to;
  }
  // pincel do mestre
  if (layout?.paint) {
    const pt = decodePaint(layout.paint, n);
    for (let j = 0; j < n; j++) { const v = PAINT[pt[j]]; if (v != null) cls[j] = v; }
  }
  return cls;
}
