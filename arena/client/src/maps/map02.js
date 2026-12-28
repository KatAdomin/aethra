// Distrito Urbano: noite de cidade grande. Asfalto, fachadas acesas, letreiros, fiação entre postes e arranha-céus ao fundo.
import * as THREE from '../../lib/three.module.min.js'; import { at, bar, boxG, cylG, span, canvasTexture, grain, skyDome, drift, NOISE } from './kit.js'; import { makeRng } from '../../../shared/math.js';

const PAL = { curb: 0x8d92a8, metal: 0x596079, dark: 0x262a40, line: 0xe8e4d8, yellow: 0xf2c14a, trunk: 0x4a3a44, leaf: 0x3f8f7c, leafD: 0x2f7468, pole: 0x757c94, wood: 0x8a5a45, white: 0xe9ebf5, tail: 0xff4b4b, head: 0xfff1c9 };
const NEON = [0xff4f7b, 0x36d6ff, 0xffc247, 0x7cf07a, 0xb184ff];

// ---- letreiros: cada sinal é uma lista de traços numa grade de 10 x 10, para não depender das fontes do aparelho
const GLYPH = {
  ra: ['2,1 8,1', '1,4 9,4 8,7 4,9.5'], long: ['1,5 9,5'], me: ['8,1 5,6 1,9', '3,3.5 8,8'], n: ['1.5,2 4,3.8', '1.5,9 6,7.5 9,3'], ka: ['1,3.2 8.6,3.2 8,9 6.2,8.4', '4.6,.8 4.2,5 1.4,9.4'], fu: ['1.4,1.8 8.6,1.8 7.4,6 2.6,9.4'], e: ['2.4,4.6 7.6,4.6', '5,4.6 5,9', '1.6,9 8.4,9'],
  su: ['2,1.6 8,1.6 5.6,5.6 1.2,9.2', '5.6,5.6 9,9.2'], shi: ['2,1.2 4,2.4', '1.2,4 3.2,5.2', '1.6,9.2 6,7.6 9,3'], hon: ['1,3 9,3', '5,.6 5,9.6', '5,3 1,7.6', '5,3 9,7.6', '3,7.4 7,7.4'], naka: ['1.6,2.8 8.4,2.8 8.4,6.8 1.6,6.8 1.6,2.8', '5,.6 5,9.6'], yama: ['5,1 5,9', '1.4,4 1.4,9 8.6,9 8.6,4'], hi: ['2.2,1 7.8,1 7.8,9.4 2.2,9.4 2.2,1', '2.2,5 7.8,5'], ku: ['4,1 1.4,5', '3.6,2 8.4,2 7.4,6 3,9.6'], sa: ['1,3.4 9,3.4', '3.2,1 3.2,6.2', '7,1 7,6 4,9.6'],
};
const SIGNS = [[['ra', 'long', 'me', 'n'], '#d8343f', '#fff4dc'], [['ka', 'fu', 'e'], '#1f6f78', '#eafcff'], [['su', 'shi'], '#f4efe2', '#b3202f'], [['hon'], '#e7a52b', '#2a1c3c'], [['naka', 'yama'], '#2b2f6b', '#ffd76a'], [['hi', 'hon'], '#a02a6c', '#ffe3f1'], [['sa', 'ku', 'ra'], '#ff7fa6', '#3c1233'], [['ka', 'sa'], '#2f8f5b', '#f3ffe9']];
const glyph = (x, k, cx, cy, s) => { for (const p of GLYPH[k]) { x.beginPath(); p.split(' ').forEach((q, i) => { const [a, b] = q.split(',').map(Number); x[i ? 'lineTo' : 'moveTo'](cx + (a - 5) * s / 10, cy + (b - 5) * s / 10); }); x.stroke(); } };
/** Folha com todos os letreiros: metade de cima deitados, metade de baixo em pé. */
const signSheet = () => canvasTexture(1024, x => {
  x.lineJoin = x.lineCap = 'round'; SIGNS.forEach(([t, bg, fg], i) => {
    const X = i % 4 * 256, Y = (i / 4 | 0) * 128; x.fillStyle = bg; x.fillRect(X, Y, 256, 128); x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(X + 9, Y + 9, 238, 110); x.lineWidth = 9; const s = Math.min(76, 206 / t.length - 8); t.forEach((k, j) => glyph(x, k, X + 128 + (j - (t.length - 1) / 2) * (s + 10), Y + 64, s));
    const V = i * 128; x.fillStyle = bg; x.fillRect(V, 512, 128, 512); x.lineWidth = 5; x.strokeRect(V + 8, 520, 112, 496); x.lineWidth = 11; const h = Math.min(92, 440 / t.length - 14); t.forEach((k, j) => { if (k === 'long') { x.beginPath(); x.moveTo(V + 64, 768 + (j - (t.length - 1) / 2) * (h + 16) - h * 0.4); x.lineTo(V + 64, 768 + (j - (t.length - 1) / 2) * (h + 16) + h * 0.4); x.stroke(); } else glyph(x, k, V + 64, 768 + (j - (t.length - 1) / 2) * (h + 16), h); });
  });
}, { repeat: false });
/** Painel com um letreiro. ry: para onde ele olha (0 = +z). */
function sign(b, i, tall, w, h, x, y, z, ry) {
  const f = new THREE.PlaneGeometry(w, h), uv = f.attributes.uv, [u, v, du, dv] = tall ? [i / 8, 0, 1 / 8, 0.5] : [i % 4 / 4, 1 - ((i / 4 | 0) + 1) / 8, 1 / 4, 1 / 8]; for (let k = 0; k < 4; k++) uv.setXY(k, u + uv.getX(k) * du, v + uv.getY(k) * dv); b.mesh(at(f, x, y, z, ry), 'sign');
}
/** Letreiro em pé, preso à parede, visto dos dois lados da rua. */
function blade(b, i, x, y, z, h = 4) { b.add(boxG(1.12, h + 0.12, 0.2, x, y, z), PAL.dark); for (const s of [0, Math.PI]) sign(b, i, true, 1, h, x, y, z + (s ? -0.11 : 0.11), s); }

// ---- texturas
const asphalt = () => canvasTexture(512, x => { const r = makeRng(3); x.fillStyle = '#4a4f6b'; x.fillRect(0, 0, 512, 512); grain(x, 512, r, 5000, 0.07, 3); x.strokeStyle = 'rgba(30,32,52,.55)'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { let a = r() * 512, c = r() * 512; x.beginPath(); x.moveTo(a, c); for (let k = 0; k < 7; k++) x.lineTo(a += (r() - 0.5) * 90, c += (r() - 0.3) * 60); x.stroke(); } });
const paving = () => canvasTexture(512, x => { const r = makeRng(8); x.fillStyle = '#4d5270'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const l = 118 + r() * 24 | 0; x.fillStyle = `rgb(${l},${l + 3},${l + 24})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } grain(x, 512, r, 900, 0.05); });
/** Fachada: 4 x 4 janelas. Devolve cor e luz: só as janelas acesas brilham. */
function facade(seed, { wall, frame, lit, w = 0.62, h = 0.56, chance = 0.45, band }) {
  const cells = [], r = makeRng(seed), N = 512, q = N / 4; for (let i = 0; i < 16; i++) cells.push([r() < chance ? lit[r() * lit.length | 0] : null, r()]);
  const draw = glow => canvasTexture(N, x => {
    x.fillStyle = glow ? '#000' : wall; x.fillRect(0, 0, N, N); if (!glow) { if (band) { x.fillStyle = band; for (let j = 0; j < 4; j++) x.fillRect(0, j * q + q * 0.88, N, q * 0.12); } grain(x, N, makeRng(seed + 1), 700, 0.05); }
    cells.forEach(([c, k], i) => { const X = i % 4 * q + q * (1 - w) / 2, Y = (i / 4 | 0) * q + q * 0.14, W = q * w, H = q * h; if (!glow) { x.fillStyle = frame; x.fillRect(X - 6, Y - 6, W + 12, H + 12); x.fillStyle = c || (k < 0.5 ? '#2b3358' : '#364070'); x.fillRect(X, Y, W, H); } else if (c) { x.fillStyle = c; x.globalAlpha = 0.72; x.fillRect(X, Y, W, H); x.globalAlpha = 1; } if (c) { x.fillStyle = 'rgba(40,30,60,.4)'; if (k < 0.4) x.fillRect(X, Y, W * 0.34, H); else if (k < 0.7) x.fillRect(X, Y, W, H * 0.3); } x.fillStyle = glow ? '#000' : frame; x.fillRect(X + W / 2 - 2, Y, 4, H); });
  }); return { map: draw(false), emissive: draw(true) };
}
/** Vitrine de loja: prateleiras ou balcão atrás do vidro. */
const shopfront = () => { const draw = glow => canvasTexture(2048, x => { const r = makeRng(21); x.scale(2, 2); x.fillStyle = glow ? '#000' : '#30344e'; x.fillRect(0, 0, 1024, 256);
  ['#ffd894', '#bfeaff', '#ffc7a0', '#d9ffd8'].forEach((c, i) => { const X = i * 256 + 14; x.fillStyle = c; x.globalAlpha = glow ? 0.62 : 1; x.fillRect(X, 26, 228, 206); x.globalAlpha = 1; for (let k = 0; k < 3; k++) { x.fillStyle = glow ? 'rgba(0,0,0,.45)' : '#6b4a3c'; x.fillRect(X, 84 + k * 50, 150, 6); for (let j = 0; j < 9; j++) { x.fillStyle = ['#c8433f', '#2e7f90', '#e6a634', '#5b4a8a', '#4f9a5b'][r() * 5 | 0]; if (glow) x.globalAlpha = 0.5; const h = 14 + r() * 20; x.fillRect(X + 6 + j * 16, 84 + k * 50 - h, 12, h); x.globalAlpha = 1; } } x.fillStyle = glow ? 'rgba(0,0,0,.35)' : '#3b3050'; x.fillRect(X + 164, 60, 56, 172); x.fillStyle = glow ? '#000' : '#30344e'; x.fillRect(X + 154, 26, 6, 206); }); }, { h: 512 }); return { map: draw(false), emissive: draw(true) }; };
const pool = () => ({ basic: true, alpha: 'add', map: canvasTexture(128, x => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }, { repeat: false }) });
/** Mancha de luz no chão, embaixo de postes e vitrines. */
const light = (b, x, z, w, d, c, y = 0.035) => { let g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z); g = b.paint(g, c, 0); b.mesh(g, 'pool'); };

const SKY = `${NOISE}vec3 sky(vec3 v){float y=v.y;vec3 c=mix(vec3(.50,.26,.46),vec3(.16,.17,.38),smoothstep(-.02,.3,y));c=mix(c,vec3(.06,.07,.20),smoothstep(.22,.9,y));
if(y>.0){vec2 p=v.xz/(y+.16)*1.3;float k=n(p)*.55+n(p*2.4)*.3+n(p*5.)*.15;c=mix(c,vec3(.34,.24,.46),smoothstep(.5,.78,k)*.55*smoothstep(0.,.18,y));vec2 q=floor(v.xz/(y+.3)*190.);float s=step(.9985,h(q));c+=s*.6*smoothstep(.25,.6,y);}
vec3 m=normalize(vec3(.45,.5,-.74));float d=dot(v,m);c=mix(c,vec3(1.,.95,.82),smoothstep(.9988,.9992,d));c+=vec3(.5,.45,.6)*pow(max(d,0.),60.)*.45;return c;}`;

// ---- peças
const faces = k => [[(k.x0 + k.x1) / 2, k.z1, 0, k.x1 - k.x0, 0, 1], [(k.x0 + k.x1) / 2, k.z0, Math.PI, k.x1 - k.x0, 0, -1], [k.x1, (k.z0 + k.z1) / 2, Math.PI / 2, k.z1 - k.z0, 1, 0], [k.x0, (k.z0 + k.z1) / 2, -Math.PI / 2, k.z1 - k.z0, -1, 0]];
/** Vitrine na face f de uma caixa, com toldo e letreiro. */
function front(b, k, f, i, { w = 6, off = 0, h = 2.7, awn = true } = {}) {
  const [x, z, ry, L, nx, nz] = faces(k)[f]; w = Math.min(w, L - 0.8); const X = x + (nx ? 0 : off), Z = z + (nx ? off : 0), g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let j = 0; j < 4; j++) uv.setX(j, i % 4 / 4 + uv.getX(j) * Math.min(1, w / 5) / 4); b.mesh(at(g, X + nx * 0.03, h / 2 + 0.12, Z + nz * 0.03, ry), 'shop');
  const c = [0xffd894, 0xbfeaff, 0xffc7a0, 0xd9ffd8][i % 4]; if (awn) light(b, X + nx * 1.5, Z + nz * 1.5, nx ? 4.4 : w * 1.35, nx ? w * 1.35 : 4.4, c); b.add(at(new THREE.BoxGeometry(w + 0.3, 0.16, 0.2), X + nx * 0.08, h + 0.2, Z + nz * 0.08, ry), PAL.dark);
  if (awn) { const n = Math.round(w / 0.5); for (let j = 0; j < n; j++) { const s = new THREE.BoxGeometry(w / n, 0.06, 1.1); s.rotateX(0.42); s.translate((j + 0.5) * w / n - w / 2, 0, 0.5); b.add(at(s, X, h + 0.02, Z, ry), j % 2 ? PAL.white : [0xd8343f, 0x2b7f8c, 0xe0912f, 0x4c8a55][i % 4]); } }
}
function rooftop(b, k, n = 3) {
  const w = k.x1 - k.x0, d = k.z1 - k.z0, r = b.rnd; b.add(boxG(w + 0.3, 0.5, d + 0.3, (k.x0 + k.x1) / 2, k.y1 + 0.2, (k.z0 + k.z1) / 2), PAL.metal);
  for (let i = 0; i < n; i++) { const x = k.x0 + 1.4 + r() * (w - 2.8), z = k.z0 + 1.2 + r() * (d - 2.4), y = k.y1 + 0.45; if (i % 3 === 0) { b.add(cylG(1, 1, 1.7, 10, x, y + 1.5, z), PAL.white); b.add(cylG(0.1, 1.05, 0.5, 10, x, y + 2.6, z), PAL.metal); for (const s of [-0.7, 0.7]) b.add(boxG(0.12, 0.8, 1.4, x + s, y + 0.35, z), PAL.dark); } else if (i % 3 === 1) { b.add(boxG(1.5, 1, 1, x, y + 0.5, z), PAL.curb); b.add(cylG(0.35, 0.35, 0.1, 10, x, y + 1.05, z), PAL.dark); } else { b.add(bar([x, y, z], [x, y + 4, z], 0.05), PAL.metal); for (const s of [2.6, 3.2, 3.8]) b.add(boxG(1 - (s - 2.6) * 0.4, 0.05, 0.05, x, y + s, z), PAL.metal); b.lamp(boxG(0.14, 0.14, 0.14, x, y + 4.05, z), PAL.tail); } }
}
function vehicle(b, k, color, bus) {
  const w = k.x1 - k.x0, d = k.z1 - k.z0, h = k.y1, x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2;
  if (bus) { b.add(boxG(w, h - 0.5, d, x, 0.4 + (h - 0.5) / 2, z), 0xe9e4d6, 0.02); b.add(boxG(w + 0.02, 0.5, d + 0.02, x, 1, z), color); b.add(boxG(w - 0.4, 0.8, d + 0.04, x, 1.95, z), 0x2c3252); b.add(boxG(w + 0.04, 0.95, d - 0.4, x, 1.9, z), 0x2c3252); for (let i = 0; i < 5; i++) b.lamp(boxG(w / 6.4, 0.5, d + 0.06, k.x0 + w * (i + 1) / 6, 1.95, z), i === 2 ? 0x5b6590 : 0xffe6ae); for (const s of [-1, 1]) b.add(boxG(0.1, 2.4, d + 0.05, x + s * w * 0.17, 1.55, z), 0xe9e4d6); }
  else { b.add(boxG(w, h * 0.42, d, x, 0.28 + h * 0.21, z), color, 0.02); const c = new THREE.CylinderGeometry(0.76, 1, 1, 4, 1).rotateY(Math.PI / 4); c.scale(w * 0.42, h * 0.38, d * 0.67); c.translate(x - w * 0.04, h * 0.8, z); b.add(c, 0x242946); b.add(boxG(w * 0.4, 0.06, d * 0.72, x - w * 0.04, h - 0.03, z), color); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10).rotateX(Math.PI / 2); g.translate(x + sx * w * 0.32, 0.34, z + sz * (d / 2 - 0.08)); b.add(g, 0x16182a); }
  for (const sz of [-1, 1]) { b.lamp(boxG(0.05, 0.18, 0.34, k.x1 + 0.01, 0.62, z + sz * d * 0.32), PAL.head); b.lamp(boxG(0.05, 0.16, 0.34, k.x0 - 0.01, 0.62, z + sz * d * 0.32), PAL.tail); } light(b, k.x1 + 2, z, 4.6, d * 1.5, 0xffe9b8);
}
function tree(b, x, y, z, k = 1) { b.add(cylG(0.1 * k, 0.17 * k, 2.2 * k, 6, x, y + 1.1 * k, z), PAL.trunk); for (let i = 0; i < 4; i++) { const a = i * 1.7 + b.rnd(), r = i ? 0.6 * k : 0; b.add(at(new THREE.IcosahedronGeometry((0.85 + b.rnd() * 0.3) * k, 0), x + Math.cos(a) * r, y + (2.6 + b.rnd() * 0.7) * k, z + Math.sin(a) * r), i % 2 ? PAL.leaf : PAL.leafD, 0.1); } }
function planter(b, k) {
  const x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2, w = k.x1 - k.x0, d = k.z1 - k.z0, h = k.y1 - k.y0; b.add(boxG(w, h * 0.62, d, x, k.y0 + h * 0.31, z), PAL.curb); b.add(boxG(w + 0.12, 0.12, d + 0.12, x, k.y0 + h * 0.62, z), PAL.wood); b.add(boxG(w - 0.16, h * 0.4, d - 0.16, x, k.y0 + h * 0.8, z), PAL.leafD, 0.12);
  tree(b, x, k.y0 + h * 0.6, z, 0.9);
}
function wire(b, a, c, sag = 0.9) { let p = a; for (let i = 1; i <= 6; i++) { const t = i / 6, q = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (c[2] - a[2]) * t]; b.add(bar(p, q, 0.025, 3), 0x14162a, 0); p = q; } }
function pole(b, k) {
  b.add(cylG(0.12, 0.17, k.y1, 8, k.x, k.y1 / 2, k.z), PAL.pole); const s = k.z > 0 ? 1 : -1, f = Math.abs(k.z) > 10 ? s : -s; b.add(boxG(0.14, 0.12, 2, k.x, 7.3, k.z), PAL.metal); b.add(cylG(0.28, 0.28, 0.8, 8, k.x + 0.4, 6.4, k.z), PAL.metal); b.add(boxG(0.1, 0.1, 1.5, k.x, 5.2, k.z + f * 0.7), PAL.metal); b.lamp(boxG(0.34, 0.12, 0.7, k.x, 5.12, k.z + f * 1.4), 0xfff0cf); light(b, k.x, k.z + f * 1.5, 7, 7, 0xffdfa6);
}
const flat = (b, x0, x1, z0, z1, c, y = 0.02) => b.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), c, 0);
const walk = (b, x0, x1, z0, z1) => { b.tex('paving', span(x0, x1, -0.1, 0.03, z0, z1), 4); };

function streets(b) {
  for (const s of [1, -1]) {
    const R = (x0, x1, z0, z1, f, ...a) => s > 0 ? f(b, x0, x1, z0, z1, ...a) : f(b, -x1, -x0, -z1, -z0, ...a);
    // calçadas e becos
    R(-41, -36, -28, 28, walk); R(-36, -8.6, -7, -5.9, walk); R(-36, -8.6, 5.9, 7, walk); R(-36, 0, -18.4, -17, walk); R(-36, 0, 17, 18.4, walk); R(-36, 0, -28, -26.6, walk); R(-36, 0, 26.6, 28, walk); R(-34, -8.6, -17, -7, walk); R(-34, -8.6, 7, 17, walk); R(-8.6, 0, -11, -8, walk); R(-8.6, 0, 8, 11, walk); R(-8.6, 8.6, 15, 17, walk);
    // faixas
    for (let x = -33; x < -14; x += 4) R(x, x + 2, -0.1, 0.1, flat, PAL.line); for (const z of [-22.6, 22.6]) for (let x = -34; x < -6; x += 4) if (Math.abs(x) > 6) R(x, x + 2, z - 0.08, z + 0.08, flat, PAL.line);
    for (let i = 0; i < 6; i++) R(-12.4, -9.4, -5.2 + i * 1.8, -4.3 + i * 1.8, flat, PAL.line, 0.025); for (const z of [-22.6, 22.6]) for (let i = 0; i < 5; i++) R(-26.2, -23.2, z - 3.6 + i * 1.7, z - 2.8 + i * 1.7, flat, PAL.line, 0.025);
  }
}
/** Cidade ao fundo: torres com janelas em volta e uma antena alta. */
function skyline(b) {
  const r = b.rnd; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + r() * 0.1, R = 78 + r() * 95, w = 9 + r() * 13, d = 9 + r() * 13, h = 16 + r() * 44 + R * 0.12, x = Math.cos(a) * R * 1.15, z = Math.sin(a) * R; b.tex(['glass', 'brick', 'tower'][i % 3], boxG(w, h, d, x, h / 2 - 3, z), 14, 0x9a9cc8); if (i % 3 === 0) b.lamp(boxG(0.5, 0.5, 0.5, x, h - 2.4, z), PAL.tail); if (i % 7 === 2) b.lamp(boxG(w * 0.7, 2.4, 0.4, x, h - 6, z - Math.sign(z) * (d / 2 + 0.3)), NEON[i % 5]); }
  const X = 40, Z = -120; for (let l = 0; l < 4; l++) { const y0 = l * 18, y1 = y0 + 18, q = 1 - l * 0.24, p = 1 - (l + 1) * 0.24; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.add(bar([X + sx * 11 * q, y0, Z + sz * 11 * q], [X + sx * 11 * p, y1, Z + sz * 11 * p], 0.6 - l * 0.1), l % 2 ? 0xf2ece4 : 0xe8573f, 0); b.add(bar([X + sx * 11 * q, y0, Z + sz * 11 * q], [X - sx * 11 * p, y1, Z + sz * 11 * p], 0.25), 0xd9b2ac, 0); } b.lamp(boxG(23 * p, 0.6, 23 * p, X, y1, Z), 0xffc48a); } b.add(cylG(0.3, 0.8, 22, 6, X, 83, Z), 0xf2ece4); b.lamp(boxG(1, 1, 1, X, 94, Z), PAL.tail);
}

export default {
  fog: [0x4a2f5c, 45, 230], hemi: [0xaab2ff, 0x7a5670, 2.5], sun: [0xc4ccff, 1.5, [18, 34, -26]], door: 0.2, shine: { asphalt: 0.3, paving: 0.18, glass: 0.34, tower: 0.12, shop: 0.1 }, floor: ['asphalt', 'paving'], glow: 0.6,
  textures: {
    asphalt, paving, pool, shop: shopfront, sign: () => ({ map: signSheet(), basic: true }),
    tower: () => facade(4, { wall: '#7d809f', frame: '#4a4e70', lit: ['#ffe2a0', '#ffd08a', '#dff0ff'], band: '#676b8c' }), glass: () => facade(9, { wall: '#3a4678', frame: '#5b6aa8', lit: ['#bfe6ff', '#fff0c4', '#9fd0ff'], w: 0.9, h: 0.78, chance: 0.5 }), brick: () => facade(15, { wall: '#9a5f62', frame: '#5b3444', lit: ['#ffdc9a', '#ffc27a'], w: 0.46, h: 0.5, chance: 0.4, band: '#844c52' }), block: () => facade(27, { wall: '#c3b7b4', frame: '#5f5870', lit: ['#ffe6b4', '#ffd394', '#e8f4ff'], w: 0.56, h: 0.5, chance: 0.42, band: '#a1949a' }),
  },
  build(b, map) {
    let n = 0; for (const k of map.solids) {
      if (k.mat === 'clip') continue;
      const x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2, w = k.x1 - k.x0, d = k.z1 - k.z0, h = k.y1 - k.y0, s = x > 0 ? -1 : 1; n++;
      if (k.mat === 'asphalt') { b.tex('asphalt', span(k.x0 - 60, k.x1 + 60, -0.4, k.y1, k.z0 - 90, k.z1 + 90), 7); continue; }
      if (k.mat === 'pole') { pole(b, k); continue; }
      if (k.t === 'r') { const N = 18, W = d; for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, H = k.y1 * u; b.add(boxG(w / N + 0.01, H, W, k.up > 0 ? k.x0 + u * w : k.x1 - u * w, H / 2, z), i % 2 ? 0x8f93ab : 0x9da1b8, 0.02); } for (const q of [-1, 1]) b.add(bar([k.up > 0 ? k.x0 : k.x1, 0.12, z + q * W / 2], [k.up > 0 ? k.x1 : k.x0, k.y1 + 0.12, z + q * W / 2], 0.12), PAL.yellow, 0); continue; }
      if (k.mat === 'plaza') { b.tex('paving', span(k.x0, k.x1, 0, k.y1, k.z0, k.z1), 5, 0xd8cfd6); for (const [r, c] of [[5.7, 0x8d86a6], [5.3, 0xb3a9bd], [3.4, 0x8d86a6], [3.1, 0xc2b6c4]]) b.add(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2).translate(0, k.y1 + 0.01 + (5.7 - r) * 0.012, 0), c, 0.02); for (const q of [-1, 1]) { b.lamp(boxG(w, 0.06, 0.08, 0, k.y1 - 0.08, q * (d / 2 + 0.01)), 0xffd08a); b.lamp(boxG(0.08, 0.06, d, q * (w / 2 + 0.01), k.y1 - 0.08, 0), 0xffd08a); } continue; }
      if (k.mat === 'tower') { const key = ['glass', 'brick', 'tower'][Math.round(Math.abs(x) + h) % 3]; b.tex(key, span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 12.8); rooftop(b, k, 4); continue; }
      if (k.mat === 'station') { b.add(boxG(w, h, d, x, h / 2, z), 0xb9c0d6, 0.02); b.add(boxG(w + 0.05, 0.5, d + 0.05, x, 0.25, z), PAL.dark); b.add(boxG(w + 0.06, 0.24, d + 0.02, x, 1.5, z), 0x2f9d86); continue; }
      if (k.mat === 'arcade') { b.add(boxG(w, h, d, x, h / 2, z), 0x6d5561, 0.03); const inner = Math.abs(z) > 12 === z > 0 ? 1 : 0; front(b, k, inner, n, { w: 8.4, h: 2.4, awn: false }); front(b, k, inner ? 0 : 1, n + 1, { w: 5.4, off: -2 * s }); front(b, k, inner ? 0 : 1, n + 2, { w: 3, off: 3 * s, awn: false }); continue; }
      if (k.mat === 'block') {
        const base = k.y0 < 0.1 ? 3.3 : k.y0; if (k.y0 < 0.1) b.add(span(k.x0, k.x1, 0, 3.3, k.z0, k.z1), 0x5d5670, 0.03); b.tex('block', span(k.x0, k.x1, base, k.y1, k.z0, k.z1), 12.8, n % 2 ? 0xffffff : 0xe0d0d8); b.add(boxG(w + 0.24, 0.26, d + 0.24, x, base + 0.05, z), k.y0 < 0.1 ? PAL.dark : 0xc9a58f); rooftop(b, k, 3);
        if (k.y0 < 0.1) { front(b, k, 0, n, { w: w - 1.6 }); front(b, k, 1, n + 1, { w: w - 1.6 }); front(b, k, 2, n + 2, { w: 5 }); front(b, k, 3, n + 3, { w: 4.4 }); } for (const q of [-1, 1]) blade(b, (n + (q > 0 ? 3 : 0)) % 8, k.x0 + (q > 0 ? 1.1 : w - 1.1), base + 2.7, z + q * (d / 2 + 0.72), 3.8); continue;
      }
      if (k.mat === 'shop' || k.mat === 'low') { b.add(boxG(w, h, d, x, h / 2, z), k.mat === 'low' ? 0x7a6a86 : 0x8a6470, 0.03); b.tex('paving', span(k.x0, k.x1, k.y1 - 0.06, k.y1 + 0.005, k.z0, k.z1), 4, 0xc4bccc); b.add(boxG(w + 0.2, 0.3, d + 0.2, x, k.y1 - 0.22, z), PAL.dark); const o = k.mat === 'shop' ? 2 : 1; for (let i = 0; i < o; i++) for (const f of [0, 1]) { const off = o > 1 ? (i - 0.5) * 7.6 : 0; front(b, k, f, n + i + f, { w: o > 1 ? 6.4 : 5.4, off, h: 2.4 }); sign(b, (n + i * 3 + f) % 8, false, 2.6, 0.78, x + off, 3.02, z + (f ? -1 : 1) * (d / 2 + 0.12), f ? Math.PI : 0); } continue; }
      if (k.mat === 'parapet') { b.add(boxG(w, h, d, x, k.y0 + h / 2, z), 0xa9a2b8, 0.02); b.add(boxG(w + 0.08, 0.1, d + 0.08, x, k.y1 + 0.03, z), PAL.dark); continue; }
      if (k.mat === 'bridge') { b.add(boxG(w, 0.22, d, x, k.y1 - 0.11, z), PAL.metal); for (const q of [-1, 1]) { b.add(boxG(w, 0.16, 0.12, x, k.y1 - 0.02, z + q * d / 2), PAL.yellow, 0); b.lamp(boxG(w, 0.05, 0.06, x, k.y0 + 0.02, z + q * (d / 2 - 0.1)), NEON[1]); } continue; }
      if (k.mat === 'bus') { vehicle(b, k, 0x2f9d86, true); continue; } if (k.mat === 'car') { vehicle(b, k, [0xd8dbe8, 0xc7434e, 0x3f6fb5, 0xe0a83a][n % 4]); continue; }
      if (k.mat === 'truck') { b.add(boxG(w * 0.7, h - 0.7, d, x - s * w * 0.15, 0.7 + (h - 0.7) / 2, z), 0xe5e3ea, 0.02); b.add(boxG(w * 0.71, 0.4, d + 0.03, x - s * w * 0.15, 1.8, z), 0xe8743f); b.add(boxG(w * 0.27, h - 1, d - 0.1, x + s * w * 0.365, 0.45 + (h - 1) / 2, z), 0x3f6fb5); b.add(boxG(w * 0.28, 0.7, d - 0.2, x + s * w * 0.37, 1.8, z), 0x242946); b.add(boxG(w, 0.4, d - 0.4, x, 0.55, z), PAL.dark); for (const q of [-0.36, -0.1, 0.36]) for (const sz of [-1, 1]) { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 10).rotateX(Math.PI / 2); g.translate(x + s * w * q, 0.42, z + sz * (d / 2 - 0.12)); b.add(g, 0x16182a); } continue; }
      if (k.mat === 'vend') { const q = z > 0 ? 1 : -1; b.add(boxG(w, h, d, x, h / 2, z), 0xd8343f, 0.02); for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const zz = z + (i - 0.5) * d * 0.48; b.lamp(boxG(0.04, 0.95, d * 0.38, x + sx * (w / 2 + 0.01), 1.36, zz), i ? 0xdff4ff : 0xfff2cf); for (let j = 0; j < 8; j++) b.lamp(boxG(0.05, 0.24, 0.09, x + sx * (w / 2 + 0.03), 1.6 - (j / 4 | 0) * 0.42, zz + (j % 4 - 1.5) * 0.19), [0xc8433f, 0x2e7f90, 0xe6a634, 0x4f9a5b][(j + i) % 4]); b.add(boxG(0.04, 0.2, d * 0.3, x + sx * (w / 2 + 0.02), 0.5, zz), PAL.dark); } light(b, x, z + q * 0.1, 4.2, 4.2, 0xcfe8ff); continue; }
      if (k.mat === 'stall') { b.add(boxG(w, 1, d, x, 0.5, z), PAL.wood); b.add(boxG(w - 0.2, 0.9, d - 0.6, x, 1.4, z), 0x5a3a36); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(boxG(0.12, h, 0.12, x + sx * (w / 2 - 0.06), h / 2, z + sz * (d / 2 - 0.06)), PAL.wood); const g = new THREE.CylinderGeometry(0.5, 1, 1, 4, 1).rotateY(Math.PI / 4); g.scale((w / 2 + 0.5) * Math.SQRT2, 0.7, (d / 2 + 0.5) * Math.SQRT2); g.translate(x, h + 0.2, z); b.add(g, 0xc23b45); for (const sz of [-1, 1]) for (let i = 0; i < 4; i++) { b.add(boxG(w / 4 - 0.08, 0.6, 0.04, k.x0 + w * (i + 0.5) / 4, 2.2, z + sz * (d / 2 + 0.02)), i % 2 ? 0xf4efe2 : 0xc23b45, 0); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.lamp(at(new THREE.SphereGeometry(0.22, 8, 6), x + sx * (w / 2 + 0.35), 2.1, z + sz * (d / 2 + 0.25)), 0xff9a5a); light(b, x, z, 7, 6.4, 0xffb27a); continue; }
      if (k.mat === 'planter') planter(b, k);
    }
    streets(b);
    for (const s of [1, -1]) {
      // fiação de poste em poste
      const P = [[-35.2, -18.2], [-22, -18.2], [-35.2, 6.2], [-22.4, 6.2], [-11, 18.2]], W = (i, j) => { for (const o of [-0.8, 0, 0.8]) wire(b, [P[i][0] * s, 7.4, (P[i][1] + o) * s], [P[j][0] * s, 7.4, (P[j][1] + o) * s]); }; W(0, 1); W(2, 3); for (const o of [-0.8, 0.8]) wire(b, [-22 * s, 7.4, (-18.2 + o) * s], [11 * s, 7.4, (-18.2 + o) * s], 1.6);
      // lanternas entre as fachadas do beco e sobre a rua lateral
      for (let i = 0; i < 7; i++) { const x = -33 + i * 1.4; b.lamp(at(new THREE.SphereGeometry(0.2, 8, 6).scale(1, 1.25, 1), x * s, 2.72, -12 * s), i % 2 ? 0xff7a5c : 0xffc27a); } for (const x of [-32.4, -29, -25.6]) b.lamp(boxG(0.14, 0.05, 3, x * s, 3.16, -12 * s), 0xffd9a4);
      for (const x of [-31, -16, -4]) { wire(b, [x * s, 6.4, 17 * s], [x * s, 6.4, 28 * s], 0.8); for (let i = 1; i < 6; i++) { const t = i / 6, y = 6.4 - Math.sin(t * Math.PI) * 0.8 - 0.35; b.lamp(at(new THREE.SphereGeometry(0.26, 8, 6).scale(1, 1.2, 1), x * s, y, (17 + 11 * t) * s), i % 2 ? 0xffc27a : 0xff6f5c); } light(b, x * s, 22.5 * s, 6, 9, 0xffa070); }
      // estação: cobertura, faixa luminosa e relógio
      b.add(boxG(16, 0.35, 27, -49.4 * s, 5.2, 0), PAL.metal); b.add(boxG(1.4, 1, 26.4, -41.5 * s, 5.4, 0), 0x2f9d86); b.lamp(boxG(0.06, 0.32, 24, -40.78 * s, 5.4, 0), 0xf4fff6); b.lamp(boxG(0.4, 0.08, 20, -54.6 * s, 4.98, 0), 0xfff4d8); b.add(cylG(0.9, 0.9, 0.3, 20, 0, 0, 0).rotateZ(Math.PI / 2).translate(-40.9 * s, 3.5, 0), PAL.white); b.add(boxG(0.36, 0.6, 0.08, -40.9 * s, 3.72, 0), PAL.dark); b.add(boxG(0.36, 0.08, 0.45, -40.9 * s, 3.5, 0.2), PAL.dark); walk(b, s > 0 ? -57 : 41, s > 0 ? -41 : 57, -13, 13);
      // letreiros grandes no alto dos prédios do fundo
      const g = [[-30, -27.9, 0, 3, 8.4], [-10, -27.9, 0, 6, 11.4], [-33, 27.9, Math.PI, 0, 10.4], [-12, 27.9, Math.PI, 5, 7]]; for (const [x, z, ry, i, y] of g) { b.add(boxG(6.4, 2.2, 0.24, x * s, y, z * s), PAL.dark); sign(b, i, false, 6, 1.9, x * s, y, (z + (ry ? -0.16 : 0.16)) * s, s > 0 ? ry : ry ? 0 : Math.PI); }
      // semáforos
      for (const [x, z] of [[-27.6, 5.4], [-9.4, -5.6]]) { b.add(cylG(0.07, 0.09, 4.4, 6, x * s, 2.2, z * s * 1.03), PAL.metal); b.add(boxG(0.36, 1.1, 0.36, x * s, 4.3, z * s * 1.03), PAL.dark); [0xff5a4f, 0x5a4a2f, 0x2f4a4a].forEach((c, i) => { for (const q of [-1, 1]) b.lamp(boxG(0.05, 0.22, 0.22, x * s + q * 0.19, 4.62 - i * 0.32, z * s * 1.03), c); }); }
    }
    skyline(b); b.scene.add(skyDome(b, SKY)); drift(b, { n: 110, box: [90, 12, 54], fall: -0.12, size: 26, color: '1.,.78,.5', alpha: 0.5, add: true });
  },
};
