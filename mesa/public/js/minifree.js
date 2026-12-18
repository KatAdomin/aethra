// Miniatura 3D grátis: o próprio navegador lê a foto do personagem (sem IA paga, sem chave) e monta a
// receita do boneco (minispec.js): cor da pele, do cabelo, dos olhos e da roupa, cabelo curto ou longo,
// barba e tipo de roupa. O resto (chapéu, arma, asas…) o dono ajusta no editor da ficha.
import { cleanMini, MINI_COLORS } from './minispec.js';

const N = 64;   // a foto é lida em 64×64

function loadImg(src) {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('Não consegui abrir a imagem da ficha'));
    img.src = src;
  });
}

const hex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
const sat = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx ? (mx - mn) / mx : 0; };
const avg = (list) => {
  if (!list.length) return null;
  const s = [0, 0, 0];
  for (const p of list) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }
  return s.map(v => v / list.length);
};
// pele: faixa de tons de pele (YCbCr), de bem clara a bem escura
const isSkin = ([r, g, b]) => {
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return cb >= 77 && cb <= 127 && cr >= 135 && cr <= 175 && r > 45 && r >= b;
};

// k-médias simples: devolve os grupos de cor, do maior para o menor
function clusters(px, k = 3) {
  if (px.length < k) return px.length ? [{ c: avg(px), n: px.length }] : [];
  const sorted = [...px].sort((a, b) => lum(a) - lum(b));
  let cs = Array.from({ length: k }, (_, i) => sorted[Math.floor((i + 0.5) * sorted.length / k)].slice());
  let groups = [];
  for (let it = 0; it < 8; it++) {
    groups = cs.map(() => []);
    for (const p of px) {
      let bi = 0, bd = Infinity;
      cs.forEach((c, i) => { const d = dist(p, c); if (d < bd) { bd = d; bi = i; } });
      groups[bi].push(p);
    }
    cs = groups.map((g, i) => avg(g) || cs[i]);
  }
  return groups.map((g, i) => ({ c: cs[i], n: g.length })).filter(g => g.n).sort((a, b) => b.n - a.n);
}

const FEM = { preto: 'preta', branco: 'branca', vermelho: 'vermelha', amarelo: 'amarela', roxo: 'roxa' };
const colorNameF = (c) => { const n = colorName(c); return FEM[n] || n; };
function colorName(c) {
  const [r, g, b] = c, l = lum(c), s = sat(c);
  if (l < 45) return 'preto';
  if (s < 0.18) return l > 200 ? 'branco' : 'cinza';
  const mx = Math.max(r, g, b);
  let h = mx === r ? ((g - b) / (mx - Math.min(r, g, b))) % 6 : mx === g ? (b - r) / (mx - Math.min(r, g, b)) + 2 : (r - g) / (mx - Math.min(r, g, b)) + 4;
  h = (h * 60 + 360) % 360;
  if (h < 15 || h >= 340) return l < 70 ? 'vinho' : 'vermelho';
  if (h < 40) return l < 130 ? 'marrom' : 'laranja';
  if (h < 70) return l < 120 ? 'marrom' : 'amarelo';
  if (h < 165) return 'verde';
  if (h < 200) return 'ciano';
  if (h < 255) return 'azul';
  if (h < 290) return 'roxo';
  return 'rosa';
}

// Lê a foto e devolve a receita do boneco (já conferida por cleanMini)
// hint (opcional, da IA): { rostoBox: [x0,y0,x1,y1] na imagem inteira, de 0 a 1 }
export async function miniFromPhoto(src, hint = null) {
  const img = await loadImg(src);
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d', { willReadFrequently: true });
  // recorta o meio da imagem num quadrado (como a plaquinha)
  const side = Math.min(img.naturalWidth, img.naturalHeight) || 1;
  const W0 = img.naturalWidth || 1, H0 = img.naturalHeight || 1, ox = (W0 - side) / 2, oy = (H0 - side) / 2;
  const toFull = (x0, y0, x1, y1) => [(ox + x0 * side) / W0, (oy + y0 * side) / H0, (ox + x1 * side) / W0, (oy + y1 * side) / H0];
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, N, N);
  const data = g.getImageData(0, 0, N, N).data;
  const at = (x, y) => { const i = (y * N + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  const region = (x0, x1, y0, y1, keep = () => true) => {
    const out = [];
    for (let y = Math.max(0, Math.floor(y0 * N)); y < Math.min(N, Math.ceil(y1 * N)); y++)
      for (let x = Math.max(0, Math.floor(x0 * N)); x < Math.min(N, Math.ceil(x1 * N)); x++) { const p = at(x, y); if (keep(p, x / N, y / N)) out.push(p); }
    return out;
  };

  // fundo: os quatro cantos
  const bg = avg([...region(0, 0.1, 0, 0.1), ...region(0.9, 1, 0, 0.1), ...region(0, 0.1, 0.9, 1), ...region(0.9, 1, 0.9, 1)]);
  const notBg = (p) => dist(p, bg) > 40;

  // rosto: o tom de pele do meio da imagem (onde fica o nariz) é a referência; cabelo castanho também
  // parece "pele" para a conta, então só vale o que for perto da cor do centro
  const center = region(0.38, 0.62, 0.25, 0.6, (p) => isSkin(p) && notBg(p));
  const seed = center.length > 8 ? clusters(center, 2)[0].c : null;
  const faceLike = (p) => isSkin(p) && notBg(p) && (!seed || dist(p, seed) < 48);
  const skinPx = [];
  let fx0 = 1, fx1 = 0, fy0 = 1, fy1 = 0;
  const rows = new Array(N).fill(0);
  for (let y = Math.floor(0.08 * N); y < Math.floor(0.8 * N); y++)
    for (let x = Math.floor(0.15 * N); x < Math.floor(0.85 * N); x++) {
      const p = at(x, y);
      if (faceLike(p)) { skinPx.push(p); rows[y]++; }
    }
  let human = skinPx.length > N * N * 0.03;
  if (human) {
    // a parte com mais pele por linha é o rosto; o pescoço e as mãos ficam de fora
    const best = rows.indexOf(Math.max(...rows));
    let a = best, b = best;
    while (a > 0 && rows[a - 1] > rows[best] * 0.25) a--;
    while (b < N - 1 && rows[b + 1] > rows[best] * 0.25) b++;
    fy0 = a / N; fy1 = (b + 1) / N;
    const cols = new Array(N).fill(0);
    for (let y = a; y <= b; y++) for (let x = 0; x < N; x++) if (faceLike(at(x, y))) cols[x]++;
    const cBest = cols.indexOf(Math.max(...cols));
    let l = cBest, r = cBest;
    while (l > 0 && cols[l - 1] > cols[cBest] * 0.3) l--;
    while (r < N - 1 && cols[r + 1] > cols[cBest] * 0.3) r++;
    fx0 = l / N; fx1 = (r + 1) / N;
    // rosto muito alto = pescoço junto; limita a ~1,3× a largura
    if (fy1 - fy0 > (fx1 - fx0) * 1.4) fy1 = fy0 + (fx1 - fx0) * 1.3;
  } else { fx0 = 0.3; fx1 = 0.7; fy0 = 0.15; fy1 = 0.5; }
  // a IA disse onde está o rosto: vale mais que a conta das cores
  if (hint?.rostoBox && !human) {
    const [a, b, c, d] = hint.rostoBox;
    fx0 = (a * W0 - ox) / side; fy0 = (b * H0 - oy) / side; fx1 = (c * W0 - ox) / side; fy1 = (d * H0 - oy) / side;
    human = true;
  }
  const fw = fx1 - fx0, fh = fy1 - fy0;
  const skinFace = region(fx0, fx1, fy0, fy1, faceLike);
  const pele = human ? avg(skinFace.length ? skinFace : skinPx) : (clusters(region(fx0, fx1, fy0, fy1, notBg), 2)[0]?.c || null);

  const near = (c) => (p) => c && dist(p, c) < 55;
  const notSkin = (p) => !pele || dist(p, pele) > 48;

  // cabelo: a faixa logo acima do rosto
  const top = region(fx0 + fw * 0.1, fx1 - fw * 0.1, Math.max(0, fy0 - fh * 0.35), fy0 + fh * 0.08);
  const topHair = top.filter(p => notBg(p) && notSkin(p));
  const topSkin = top.filter(p => !notSkin(p));
  let cabelo = 'curto', corCabelo = null;
  if (top.length && topHair.length < top.length * 0.25) cabelo = topSkin.length > top.length * 0.4 ? 'careca' : 'curto';
  if (topHair.length) corCabelo = clusters(topHair, 2)[0].c;
  // cabelo longo: a cor do cabelo desce pelos lados do rosto
  if (corCabelo && cabelo !== 'careca') {
    const sides = [...region(fx0 - fw * 0.25, fx0 + fw * 0.05, fy0 + fh * 0.5, fy1 + fh * 0.4), ...region(fx1 - fw * 0.05, fx1 + fw * 0.25, fy0 + fh * 0.5, fy1 + fh * 0.4)];
    if (sides.length && sides.filter(near(corCabelo)).length > sides.length * 0.35) cabelo = 'longo';
  }
  // barba: a cor do cabelo (ou escura) no queixo
  let barba = 'nenhuma';
  if (human) {
    const chin = region(fx0 + fw * 0.25, fx1 - fw * 0.25, fy0 + fh * 0.72, fy1 + fh * 0.05);
    const hairy = chin.filter(p => notSkin(p) && notBg(p) && (corCabelo ? dist(p, corCabelo) < 70 : lum(p) < 90));
    if (chin.length && hairy.length > chin.length * 0.45) barba = 'curta';
    else if (chin.length && hairy.length > chin.length * 0.25) barba = 'bigode';
  }
  // olhos: os pontos mais escuros da metade de cima do rosto
  const eyeArea = region(fx0 + fw * 0.12, fx1 - fw * 0.12, fy0 + fh * 0.3, fy0 + fh * 0.58).sort((a, b) => lum(a) - lum(b));
  const corOlhos = eyeArea.length ? avg(eyeArea.slice(0, Math.max(1, Math.floor(eyeArea.length * 0.06)))) : null;

  // roupa: abaixo do rosto, no meio
  const bodyTop = Math.min(0.92, fy1 + fh * 0.25);
  const body = region(0.2, 0.8, bodyTop, 1, (p) => notBg(p) && notSkin(p));
  const cl = clusters(body, 3);
  const corRoupa = cl[0]?.c || null, corRoupa2 = cl[1]?.c || null;
  // capa: cor que aparece nos lados do corpo e é diferente da roupa
  const sideBody = [...region(0.05, 0.22, bodyTop, 1, notBg), ...region(0.78, 0.95, bodyTop, 1, notBg)];
  let capa = false, corCapa = null;
  if (sideBody.length > 30 && corRoupa) {
    const sc = clusters(sideBody, 2)[0];
    if (sc && dist(sc.c, corRoupa) > 60 && notSkin(sc.c)) { capa = true; corCapa = sc.c; }
  }
  // detalhe: a cor mais viva da imagem (fora pele e fundo)
  const vivid = region(0, 1, 0, 1, (p) => notBg(p) && notSkin(p) && sat(p) > 0.45 && lum(p) > 60);
  const corDetalhe = vivid.length > 12 ? clusters(vivid, 2)[0].c : null;

  // tipo de roupa pela cor: cinza metálico = armadura; escura e lisa = manto
  let roupa = 'tunica';
  if (corRoupa) {
    if (sat(corRoupa) < 0.15 && lum(corRoupa) > 90 && lum(corRoupa) < 210) roupa = 'armadura';
    else if (lum(corRoupa) < 55) roupa = 'manto';
    else if (sat(corRoupa) > 0.25 && lum(corRoupa) < 110 && colorName(corRoupa) === 'marrom') roupa = 'couro';
  }

  // cores que repetem outras viram tons que combinam
  const eyes = corOlhos && pele && dist(corOlhos, pele) > 50 ? corOlhos : null;
  const shade = (c, f) => c.map(v => v * f);
  const roupa2 = corRoupa2 && corRoupa && dist(corRoupa2, corRoupa) > 40 ? corRoupa2 : corRoupa ? shade(corRoupa, 0.5) : null;
  const detalhe = corDetalhe && (!corRoupa || dist(corDetalhe, corRoupa) > 60) ? corDetalhe : null;
  // onde ficam o rosto e a roupa na foto (para pintar no boneco)
  const rostoBox = hint?.rostoBox ? hint.rostoBox.slice() : toFull(clamp01(fx0 - fw * 0.12), clamp01(fy0 - fh * 0.18), clamp01(fx1 + fw * 0.12), clamp01(fy1 + fh * 0.06));
  const corpoBox = toFull(clamp01((fx0 + fx1) / 2 - fw * 1.1), clamp01(fy1 + fh * 0.15), clamp01((fx0 + fx1) / 2 + fw * 1.1), clamp01(fy1 + fh * 2.3));
  const spec = cleanMini({
    rosto: human ? 'foto' : 'desenho', estampa: corpoBox[3] - corpoBox[1] > 0.08, rostoBox, corpoBox,
    forma: 'humanoide', altura: 'media', porte: 'medio', acessorio: 'nenhum',
    cabelo, barba, orelhas: 'normais', chifres: 'nenhum', asas: 'nenhuma', chapeu: 'nenhum',
    roupa, arma: 'nenhuma', maoEsquerda: 'nenhuma', capa, cauda: false,
    pele: pele ? hex(pele) : MINI_COLORS.pele,
    corCabelo: corCabelo ? hex(corCabelo) : MINI_COLORS.corCabelo,
    corOlhos: eyes ? hex(eyes) : MINI_COLORS.corOlhos,
    corRoupa: corRoupa ? hex(corRoupa) : MINI_COLORS.corRoupa,
    corRoupa2: roupa2 ? hex(roupa2) : MINI_COLORS.corRoupa2,
    corCapa: corCapa ? hex(corCapa) : MINI_COLORS.corCapa,
    corDetalhe: detalhe ? hex(detalhe) : MINI_COLORS.corDetalhe,
  });
  const parts = [];
  if (cabelo === 'careca') parts.push('careca');
  else if (corCabelo) parts.push(`cabelo ${cabelo} ${colorName(corCabelo)}`);
  if (barba !== 'nenhuma') parts.push(barba === 'bigode' ? 'bigode' : 'barba');
  if (corRoupa) parts.push(roupa === 'manto' ? `manto ${colorName(corRoupa)}` : `${roupa === 'armadura' ? 'armadura' : 'roupa'} ${colorNameF(corRoupa)}`);
  if (capa) parts.push(`capa ${colorNameF(corCapa)}`);
  spec.descricao = parts.length ? ('Boneco com ' + parts.join(', ')).slice(0, 90) : 'Boneco com as cores da foto';
  return spec;
}
