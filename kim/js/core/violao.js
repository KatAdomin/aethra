// GUITARRA — minigame de notas. A música é original, escrita aqui embaixo, e sai nota por nota do que a pessoa acerta.
import { audio } from './audio.js';
import { entrada } from './input.js';
import { toque } from './engine.js';
import { ui } from './ui.js';
import { clamp } from './kit.js';

// ---------- "Do meu lado do quarto" ---------- ré maior, 76 bpm, 16 compassos: começo, desenvolvimento e final
const BPM = 76, FIM = 64;
// acompanhamento: um acorde por compasso, dedilhado de baixo para cima
const AC = [[50, 57, 62, 64, 66], [49, 57, 61, 64, 69], [47, 54, 57, 62, 66], [43, 50, 55, 59, 66], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [50, 57, 62, 66, 69], [45, 52, 57, 61, 64], [40, 47, 55, 59, 62], [43, 50, 55, 59, 62], [42, 50, 57, 62, 66], [45, 52, 57, 62, 64], [43, 50, 55, 59, 62], [43, 50, 55, 58, 64], [50, 57, 62, 64, 66], [38 + 12, 57, 62, 66, 69]];
const PAD = [[0, 2, 3, 1], [0, 1, 2, 3, 4, 3, 2, 1]]; // começo e final mais vazios, meio mais cheio
// melodia [tempo, nota]: é a parte que a pessoa toca
const MEL = [[0, 66], [1.5, 69], [2, 74], [3, 73], [4, 69], [6, 64], [7, 66], [8, 66], [9.5, 69], [10, 71], [11, 69], [12, 66], [14, 64], [15, 62],
  [16, 66], [17, 71], [17.5, 73], [18, 74], [19.5, 73], [20, 71], [21, 69], [22, 67], [23, 69], [23.5, 71], [24, 69], [25.5, 66], [26, 69], [27, 74], [28, 73], [29, 71], [29.5, 69], [30, 64], [31, 69],
  [32, 71], [33, 74], [33.5, 76], [34, 78], [35.5, 76], [36, 74], [37, 71], [37.5, 74], [38, 76], [39, 74], [40, 78], [41.5, 76], [42, 74], [43, 69], [44, 71], [45, 74], [46, 73], [47, 69],
  [48, 71], [49.5, 69], [50, 66], [51, 67], [52, 70], [53.5, 69], [54, 67], [55, 64], [56, 66], [57.5, 69], [58, 74], [60, 78]];
// os últimos compassos vão ficando mais lentos
const lento = (bpm, k = .017) => (b) => b * 60 / bpm + (b > 52 ? (b - 52) ** 2 * k : 0), seg = lento(BPM);
// trilha de cada nota: acompanha o desenho da melodia (sobe → direita, desce → esquerda) sem repetir demais
const trilhas = (MEL, seg) => { let l = 1, ant = null, rep = 0; return MEL.map(([b, m]) => { if (ant !== null) { const s = m - ant, p = Math.abs(s) > 4 ? 2 : 1; if (s) { l += Math.sign(s) * p; rep = 0; } else if (++rep > 1) { l += l < 2 ? 1 : -1; rep = 0; } if (l > 3) l = m >= 76 ? 3 : 2 - (p > 1 ? 1 : 0); if (l < 0) l = p > 1 ? 1 : 0; } ant = m; return { t: seg(b), m, l, b, feito: 0 }; }); };
export const MUSICA = { MEL, AC, PAD, seg, trilhas: () => trilhas(MEL, seg), t: 0 };
// ---------- "Dois gatos no mato" ---------- sol maior, 70 bpm, 16 compassos: calma, para tocar sentado na grama
const G = [43, 50, 55, 59, 62], DF = [42, 50, 57, 62, 66], EM = [40, 47, 55, 59, 64], C = [48, 55, 60, 64, 67];
export const MUSICA_GATOS = { t: 0, seg: lento(70, .02), PAD: [[0, 2, 3, 2], [0, 2, 3, 4, 3, 2, 1, 2]], AC: [G, DF, EM, C, G, DF, C, [50, 57, 62, 66, 69], EM, [47, 54, 59, 62, 66], C, G, [45, 52, 57, 60, 64], [50, 57, 60, 66, 69], G, [43, 55, 59, 62, 67]],
  MEL: [[0, 71], [1.5, 74], [2, 71], [4, 69], [5, 66], [6, 69], [8, 67], [9, 71], [10, 76], [12, 74], [13, 72], [14, 67],
    [16, 71], [17.5, 74], [18, 79], [20, 78], [21, 74], [22, 69], [24, 76], [25, 74], [26, 72], [27, 71], [28, 69], [30, 74],
    [32, 71], [33, 76], [33.5, 78], [34, 79], [36, 78], [37, 74], [38, 71], [40, 72], [41, 76], [42, 79], [43, 76], [44, 74], [46, 71],
    [48, 72], [49, 76], [50, 74], [51, 72], [52, 69], [53, 72], [54, 66], [56, 67], [57.5, 71], [58, 74], [60, 79]] };

const COR = ['#d8b06a', '#c4775a', '#8fa77f', '#7d9bb5'], TEC = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }, SETA = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
const JANELA = .19, QUEDA = 2.1; // tolerância e quanto tempo antes a nota aparece (segundos)

// aoTocar(trilha, acertou) move os braços; devolve {acertos, total}
export async function tocarMusica(d, aoTocar = () => { }, musica = MUSICA) {
  const { AC, PAD, MEL, seg } = musica;
  const el = ui.$('#violao'), cv = el.querySelector('canvas'), g = cv.getContext('2d'), dica = el.querySelector('p'), notas = trilhas(MEL, seg), brilho = [0, 0, 0, 0], apert = [0, 0, 0, 0], poeira = []; let t = -3.2, W = 0, H = 0, acertos = 0, ia = 0, ultimo = 0;
  const acomp = []; AC.forEach((a, c) => { const cheio = c >= 4 && c < 14, p = PAD[cheio ? 1 : 0], q = 4 / p.length; if (c === 15) { a.forEach((m, i) => acomp.push([seg(60) + i * .07, m, .34])); return; } p.forEach((s, i) => acomp.push([seg(c * 4 + i * q), a[s], (i === 0 ? .36 : .2) + (cheio ? .02 : 0)])); });
  const medida = () => { const L = Math.min(82, innerWidth * .2, innerHeight * .17), y = innerHeight * (toque && innerHeight > innerWidth ? .74 : .8); return { L, y, x0: innerWidth / 2 - L * 2, r: L * .36 }; };
  const toca = (l) => { if (l < 0 || l > 3 || t < -2.5) return; apert[l] = 1; let m = null; for (const n of notas) if (!n.feito && n.l === l && Math.abs(n.t - t) <= JANELA && (!m || Math.abs(n.t - t) < Math.abs(m.t - t))) m = n; if (m) { m.feito = 1; acertos++; brilho[l] = 1; ultimo = m.t; audio.corda(m.m, .62); for (let i = 0; i < 7; i++) poeira.push({ l, a: Math.random() * 6.28, v: 30 + Math.random() * 60, k: 1 }); aoTocar(l, true); } else { const p = notas.find((n) => !n.feito && n.t > t - .1); audio.corda(p ? p.m : 62, .3, 0, true); aoTocar(l, false); } };
  const lane = (x) => { const m = medida(), l = Math.floor((x - m.x0) / m.L); return l < -1 || l > 4 ? -1 : clamp(l, 0, 3); }, aponta = (e) => { e.preventDefault(); toca(lane(e.clientX)); };
  cv.addEventListener('pointerdown', aponta); entrada.aoTecla = (c) => { if (!(c in TEC)) return false; toca(TEC[c]); return true; }; dica.textContent = toque ? 'Toque na trilha quando a nota chegar ao círculo.' : 'Aperte a seta da trilha quando a nota chegar ao círculo.'; dica.style.opacity = 1; ui.mostra('#violao'); entrada.destravar();
  const pinta = (dt) => {
    const pr = Math.min(devicePixelRatio || 1, 2); if (W !== innerWidth || H !== innerHeight || cv.width !== Math.round(innerWidth * pr)) { W = innerWidth; H = innerHeight; cv.width = Math.round(W * pr); cv.height = Math.round(H * pr); } g.setTransform(pr, 0, 0, pr, 0, 0); g.clearRect(0, 0, W, H); const { L, y, x0, r } = medida(), topo = H * .04;
    const f = g.createLinearGradient(0, topo, 0, H); f.addColorStop(0, 'rgba(10,8,12,0)'); f.addColorStop(.3, 'rgba(10,8,12,.5)'); f.addColorStop(.85, 'rgba(10,8,12,.62)'); f.addColorStop(1, 'rgba(10,8,12,0)'); g.fillStyle = f; g.fillRect(x0 - 8, topo, L * 4 + 16, H - topo);
    for (let l = 0; l < 4; l++) { const x = x0 + (l + .5) * L; brilho[l] = Math.max(0, brilho[l] - dt * 2.6); apert[l] = Math.max(0, apert[l] - dt * 6); const q = g.createLinearGradient(0, topo, 0, y); q.addColorStop(0, 'rgba(235,228,214,0)'); q.addColorStop(1, `rgba(235,228,214,${.22 + brilho[l] * .5})`); g.fillStyle = q; g.fillRect(x - .75, topo, 1.5, y - r - topo);
      g.lineWidth = 2.5; g.strokeStyle = COR[l]; g.globalAlpha = .75 + brilho[l] * .25; g.beginPath(); g.arc(x, y, r * (1 - apert[l] * .1), 0, 6.29); g.stroke(); g.globalAlpha = .1 + brilho[l] * .55 + apert[l] * .12; g.fillStyle = COR[l]; g.fill(); if (brilho[l] > 0) { g.globalAlpha = brilho[l] * .6; g.beginPath(); g.arc(x, y, r * (1.05 + (1 - brilho[l]) * .75), 0, 6.29); g.stroke(); } g.globalAlpha = 1;
      if (!toque) { g.save(); g.translate(x, y); g.rotate(SETA[l]); g.strokeStyle = '#ebe4d6'; g.globalAlpha = .8; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; const a = r * .32; g.beginPath(); g.moveTo(-a, 0); g.lineTo(a, 0); g.moveTo(a * .25, -a * .75); g.lineTo(a, 0); g.lineTo(a * .25, a * .75); g.stroke(); g.restore(); } }
    for (const n of notas) { const k = 1 - (n.t - t) / QUEDA; if (n.feito === 1 || k < 0 || k > 1.35) continue; const x = x0 + (n.l + .5) * L, Y = topo + (y - topo) * k, a = Math.min(1, k * 5) * (k > 1.06 ? Math.max(0, 1 - (k - 1.06) * 5) : 1); g.globalAlpha = a * (n.feito === 2 ? .3 : 1); g.fillStyle = COR[n.l]; g.beginPath(); g.arc(x, Y, r * .72, 0, 6.29); g.fill(); g.globalAlpha *= .5; g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * .2, Y - r * .22, r * .17, 0, 6.29); g.fill(); } g.globalAlpha = 1;
    for (let i = poeira.length; i--;) { const p = poeira[i]; p.k -= dt * 1.5; if (p.k <= 0) { poeira.splice(i, 1); continue; } const e = r + (1 - p.k) * p.v; g.globalAlpha = p.k * .8; g.fillStyle = COR[p.l]; g.beginPath(); g.arc(x0 + (p.l + .5) * L + Math.cos(p.a) * e, y + Math.sin(p.a) * e, 2.2, 0, 6.29); g.fill(); } g.globalAlpha = 1;
  };
  try {
    await d.ate((dt) => { t += dt; MUSICA.t = musica.t = t; while (ia < acomp.length && acomp[ia][0] - t < .08) { const [q, m, v] = acomp[ia++]; audio.corda(m, v * .8, Math.max(0, q - t)); } for (const n of notas) if (!n.feito && t - n.t > JANELA) n.feito = 2; if (t > 5) dica.style.opacity = 0; pinta(dt); return t > seg(FIM) + 1.6; });
  } finally { cv.removeEventListener('pointerdown', aponta); entrada.aoTecla = null; ui.mostra('#violao', false); }
  void ultimo; return { acertos, total: notas.length };
}
