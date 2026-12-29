// Distrito Urbano: noite de cidade grande. Asfalto, fachadas acesas, letreiros, fiação entre postes e arranha-céus ao fundo.
import * as THREE from '../../lib/three.module.min.js'; import { at, bar, boxG, cylG, span, canvasTexture, ceiling, grain, railing, skyDome, drift, steps, tilt, trims, wedge, NOISE } from './kit.js'; import { makeRng } from '../../../shared/math.js';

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
  b.add(cylG(0.12, 0.17, k.y1, 8, k.x, k.y1 / 2, k.z), PAL.pole); const s = k.z > 0 ? 1 : -1, f = Math.abs(k.z) > 30 ? s : -s; b.add(boxG(0.14, 0.12, 2, k.x, 7.3, k.z), PAL.metal); b.add(cylG(0.28, 0.28, 0.8, 8, k.x + 0.4, 6.4, k.z), PAL.metal); b.add(boxG(0.1, 0.1, 1.5, k.x, 5.2, k.z + f * 0.7), PAL.metal); b.lamp(boxG(0.34, 0.12, 0.7, k.x, 5.12, k.z + f * 1.4), 0xfff0cf); light(b, k.x, k.z + f * 1.5, 7, 7, 0xffdfa6);
}
const flat = (b, x0, x1, z0, z1, c, y = 0.02) => b.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), c, 0);
const walk = (b, x0, x1, z0, z1) => { b.tex('paving', span(x0, x1, -0.1, 0.03, z0, z1), 4); };

/** Faixas, passagens de pedestre e calçadas. */
function streets(b) {
  for (const s of [1, -1]) {
    const R = (x0, x1, z0, z1, f, ...a) => s > 0 ? f(b, x0, x1, z0, z1, ...a) : f(b, -x1, -x0, -z1, -z0, ...a);
    // calçadas em volta dos quarteirões, becos e praça
    R(-86, -38, -36, -7, walk); R(-86, -38, 7, 36, walk); R(-34.4, -10, -36, -8.4, walk); R(-34.4, -10, 8.4, 36, walk); R(-99, -28, -57, -45, walk); R(-28, 0, -51, -34, walk); R(-99, -28, 45, 57, walk); R(-28, 0, 34, 51, walk); R(-10, 10, -36, -8, walk); R(-99, -96, -45, 45, walk);
    for (let x = -83; x < -36; x += 4) R(x, x + 2, -0.1, 0.1, flat, PAL.line); for (const z of [-40.6, 40.6]) for (let x = -92; x < -30; x += 4) R(x, x + 2, z - 0.08, z + 0.08, flat, PAL.line); for (let z = -34; z < 34; z += 4) if (Math.abs(z) > 9) R(-36.4, -36.2, z, z + 2, flat, PAL.line);
    for (const [x, z] of [[-86.6, 0], [-37, 0], [-31, 0]]) for (let i = 0; i < 7; i++) R(x, x + 3, z - 5.8 + i * 1.8, z - 4.9 + i * 1.8, flat, PAL.line, 0.025); for (const z of [-40.6, 40.6]) for (const x of [-37.6, -86]) for (let i = 0; i < 5; i++) R(x, x + 3, z - 3.7 + i * 1.7, z - 2.8 + i * 1.7, flat, PAL.line, 0.025);
    // vagas da garagem
    for (let i = 0; i < 6; i++) for (const y of [0.035, 3.615, 7.215]) { R(-82 + i * 3.6, -81.86 + i * 3.6, -27, -22, flat, PAL.yellow, y); }
  }
}
/** Cidade ao fundo: torres com janelas em volta e uma antena alta. */
function skyline(b) {
  const r = b.rnd; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283 + r() * 0.1, R = 1 + r() * 0.75, w = 14 + r() * 18, d = 14 + r() * 18, h = 26 + r() * 52 + R * 14, x = Math.cos(a) * 152 * R, z = Math.sin(a) * 98 * R; b.tex(['glass', 'brick', 'tower'][i % 3], boxG(w, h, d, x, h / 2 - 3, z), 14, 0x9a9cc8); if (i % 3 === 0) b.lamp(boxG(0.7, 0.7, 0.7, x, h - 2.2, z), PAL.tail); if (i % 7 === 2) b.lamp(boxG(w * 0.7, 3, 0.4, x, h - 8, z - Math.sign(z) * (d / 2 + 0.3)), NEON[i % 5]); }
  const X = 60, Z = -190; for (let l = 0; l < 4; l++) { const y0 = l * 26, y1 = y0 + 26, q = 1 - l * 0.24, p = 1 - (l + 1) * 0.24; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.add(bar([X + sx * 15 * q, y0, Z + sz * 15 * q], [X + sx * 15 * p, y1, Z + sz * 15 * p], 0.8 - l * 0.1), l % 2 ? 0xf2ece4 : 0xe8573f, 0); b.add(bar([X + sx * 15 * q, y0, Z + sz * 15 * q], [X - sx * 15 * p, y1, Z + sz * 15 * p], 0.3), 0xd9b2ac, 0); } b.lamp(boxG(31 * p, 0.8, 31 * p, X, y1, Z), 0xffc48a); } b.add(cylG(0.4, 1, 30, 6, X, 119, Z), 0xf2ece4); b.lamp(boxG(1.4, 1.4, 1.4, X, 134, Z), PAL.tail);
}
/** Fachada de um prédio aberto: molduras, toldos listrados nas portas da rua e letreiros. */
function facades(b, H, i) {
  const tone = { block: [0x5b4a5e, 0xc9a58f, 0xffd9a0], glass: [0x33406e, 0x5b6aa8, 0xcfe6ff], shop: [0x5a3a36, 0xd7b48a, 0xffc98a], arcade: [0x2c2c4c, 0x7a5cc0, 0x7ff0ff] }[H.mat] || [0x4a4e70, 0xa9a2b8, 0xffe0b0]; trims(b, H, { frame: tone[0], corner: tone[1], band: tone[1], lamp: tone[2], glass: tone[2] });
  let n = i; for (const g of H.gaps) if (g.door && g.lo < H.y + 0.1 && g.w < 3.6) {
    const X = g.side === 'n' || g.side === 's', out = g.side === 'n' || g.side === 'w' ? -1 : 1, c = g.side === 'n' ? H.z0 : g.side === 's' ? H.z1 : g.side === 'w' ? H.x0 : H.x1, ry = X ? out > 0 ? 0 : Math.PI : out > 0 ? Math.PI / 2 : -Math.PI / 2, x = X ? g.at : c, z = X ? c : g.at, m = 8; n++;
    for (let j = 0; j < m; j++) { const s = new THREE.BoxGeometry((g.w + 1) / m, 0.06, 1.2); s.rotateX(0.4); s.translate((j + 0.5) * (g.w + 1) / m - (g.w + 1) / 2, 0, 0.55); b.add(at(s, x, g.hi + 0.72, z, ry), j % 2 ? PAL.white : [0xd8343f, 0x2b7f8c, 0xe0912f, 0x4c8a55][n % 4]); }
    light(b, x + (X ? 0 : out * 1.6), z + (X ? out * 1.6 : 0), X ? g.w * 1.7 : 4.6, X ? 4.6 : g.w * 1.7, tone[2]); if (H.h > 3.7 || H.F > 1) { const q = X ? [x + (g.w / 2 + 0.7), z + out * 0.7] : [x + out * 0.7, z + g.w / 2 + 0.7]; if (H.F > 1) blade(b, n % 8, q[0], H.y + 5.1, q[1], 3); }
  }
  if (H.F === 1) { const long = H.x1 - H.x0, z = H.gaps.some(g => g.side === 's' && g.door) ? [H.z1 + 0.2, 0] : [H.z0 - 0.2, Math.PI], y = H.y + H.h + 1.3, x = (H.x0 + H.x1) / 2; b.add(boxG(Math.min(9, long * 0.7), 1.9, 0.26, x, y, z[0]), PAL.dark); sign(b, i % 8, false, Math.min(8.6, long * 0.66), 1.6, x, y, z[0] + (z[1] ? -0.16 : 0.16), z[1]); for (const q of [-0.3, 0.3]) b.add(boxG(0.12, 1, 0.12, x + long * q, H.y + H.h + 0.5, z[0]), PAL.metal); }
}

export default {
  fog: [0x4a2f5c, 60, 300], hemi: [0xaab2ff, 0x7a5670, 2.6], sun: [0xc4ccff, 1.5, [18, 34, -26]], door: 0.2, shine: { asphalt: 0.3, paving: 0.18, glass: 0.34, tower: 0.12, shop: 0.1 }, floor: ['asphalt', 'paving'], glow: 0.6,
  textures: {
    asphalt, paving, pool, shop: shopfront, sign: () => ({ map: signSheet(), basic: true }), tiles: () => canvasTexture(256, x => { const r = makeRng(12); x.fillStyle = '#9aa3b8'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const l = 212 + r() * 28 | 0; x.fillStyle = `rgb(${l},${l + 4},${l + 8})`; x.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } }), wood: () => canvasTexture(256, x => { const r = makeRng(31); for (let i = 0; i < 8; i++) { const l = 150 + r() * 34 | 0; x.fillStyle = `rgb(${l},${l * 0.74 | 0},${l * 0.56 | 0})`; x.fillRect(0, i * 32, 256, 31); x.fillStyle = 'rgba(40,20,20,.35)'; x.fillRect(r() * 256, i * 32, 2, 32); } grain(x, 256, r, 500, 0.05, 10); }),
    tower: () => facade(4, { wall: '#7d809f', frame: '#4a4e70', lit: ['#ffe2a0', '#ffd08a', '#dff0ff'], band: '#676b8c' }), glass: () => facade(9, { wall: '#3a4678', frame: '#5b6aa8', lit: ['#bfe6ff', '#fff0c4', '#9fd0ff'], w: 0.9, h: 0.78, chance: 0.5 }), brick: () => facade(15, { wall: '#9a5f62', frame: '#5b3444', lit: ['#ffdc9a', '#ffc27a'], w: 0.46, h: 0.5, chance: 0.4, band: '#844c52' }), block: () => facade(27, { wall: '#c3b7b4', frame: '#5f5870', lit: ['#ffe6b4', '#ffd394', '#e8f4ff'], w: 0.56, h: 0.5, chance: 0.42, band: '#a1949a' }),
  },
  build(b, map) {
    const WALL = { block: 0xb89a98, glass: 0x7f92c4, shop: 0xc08a6c, arcade: 0x6b62a0 }; let n = 0;
    for (const k of map.solids) {
      if (k.mat === 'clip') continue;
      const x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2, y = (k.y0 + k.y1) / 2, w = k.x1 - k.x0, d = k.z1 - k.z0, h = k.y1 - k.y0, s = x > 0 ? -1 : 1; n++;
      if (k.mat === 'asphalt') { const X0 = k.x0 <= -124 ? k.x0 - 90 : k.x0, X1 = k.x1 >= 124 ? k.x1 + 90 : k.x1, Z0 = k.z0 <= -68 ? k.z0 - 90 : k.z0, Z1 = k.z1 >= 68 ? k.z1 + 90 : k.z1; b.tex('asphalt', new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, k.y1, (Z0 + Z1) / 2), 7); b.tex('tiles', span(X0, X1, -5.4, k.y1 - 0.02, Z0, Z1), 3, 0xb9c4d8); continue; }
      if (k.mat === 'metro') { b.tex('tiles', span(k.x0, k.x1, k.y1 - 0.3, k.y1, k.z0, k.z1), 3, 0xb9c4d8); continue; }
      if (k.mat === 'paving') { b.tex('paving', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 4); ceiling(b, k, 0xeaf6ff, 5, 2.2); continue; }
      if (k.mat === 'pole') { pole(b, k); continue; } if (k.mat === 'pole2') { b.add(cylG(0.16, 0.2, h, 8, k.x, y || k.y1 / 2, k.z), PAL.wood); continue; }
      if (k.mat === 'column') { if (k.t === 'c') { const Y = (k.y0 + k.y1) / 2, H = k.y1 - k.y0; b.add(cylG(k.r, k.r, H, 12, k.x, Y, k.z), 0xdfe6f2, 0.01); b.add(cylG(k.r + 0.04, k.r + 0.04, 0.5, 12, k.x, k.y0 + 1.7, k.z), 0x2f9d86); } else { b.add(boxG(w, h, d, x, y, z), 0x9b9fb8, 0.02); for (const Y of [0.6, 4.2]) b.add(boxG(w + 0.04, 0.7, d + 0.04, x, Y, z), PAL.yellow, 0); } continue; }
      if (k.mat === 'steps') { steps(b, k, 0x8f93ab, 0xa7abc2, k.y0 < 0 ? 0x2f9d86 : PAL.dark); continue; } if (k.mat === 'rampway') { b.add(wedge(k), 0x7f8399, 0.01); for (let i = 1; i < 7; i++) b.add(tilt(k, new THREE.BoxGeometry(0.5, 0.02, d - 1).translate((i / 7 - 0.5) * w * 1.05, 0, 0), 0.02), i % 2 ? PAL.yellow : 0xe9e4d6, 0); continue; }
      if (k.mat === 'plaza') { b.tex('paving', span(k.x0, k.x1, 0, k.y1, k.z0, k.z1), 5, 0xd8cfd6); for (const [r, c] of [[5.7, 0x8d86a6], [5.3, 0xb3a9bd], [3.4, 0x8d86a6], [3.1, 0xc2b6c4]]) b.add(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2).translate(0, k.y1 + 0.01 + (5.7 - r) * 0.012, 0), c, 0.02); for (const q of [-1, 1]) { b.lamp(boxG(w, 0.06, 0.08, 0, k.y1 - 0.08, q * (d / 2 + 0.01)), 0xffd08a); b.lamp(boxG(0.08, 0.06, d, q * (w / 2 + 0.01), k.y1 - 0.08, 0), 0xffd08a); } continue; }
      if (k.mat === 'tower') {
        const key = ['glass', 'brick', 'tower', 'block'][Math.round(Math.abs(x) + h) % 4]; b.tex(key, span(k.x0, k.x1, 3.3, k.y1, k.z0, k.z1), 12.8, 0xf2ecff); b.add(span(k.x0, k.x1, 0, 3.3, k.z0, k.z1), 0x5d5670, 0.03); b.add(boxG(w + 0.2, 0.26, d + 0.2, x, 3.32, z), PAL.dark); rooftop(b, k, 5);
        // vitrines só na face que dá para a rua
        const f = z < 0 ? 0 : 1; if (Math.abs(z) > 20 && Math.abs(k.z0 + (f ? 0 : d)) < 56.5) { const m = Math.floor((w - 1) / 7.4); for (let i = 0; i < m; i++) { const off = (i - (m - 1) / 2) * 7.4; front(b, k, f, n + i, { w: 6, off }); if (i % 2) blade(b, (n + i) % 8, x + off + 3.5, 6.4, (f ? k.z0 : k.z1) + (f ? -0.7 : 0.7), 3.6); } b.add(boxG(6.6, 2.4, 0.24, x, Math.min(k.y1 - 2, 9.4), (f ? k.z0 - 0.1 : k.z1 + 0.1)), PAL.dark); sign(b, n % 8, false, 6.2, 2, x, Math.min(k.y1 - 2, 9.4), f ? k.z0 - 0.26 : k.z1 + 0.26, f ? Math.PI : 0); }
        else if (Math.abs(x) > 99) { const q = x < 0 ? 2 : 3, m = Math.floor((d - 24) / 8); for (let i = 0; i < m; i++) front(b, k, q, n + i, { w: 6, off: (z < 0 ? 1 : -1) * (d / 2 - 28 - i * 8 + 4) }); }
        continue;
      }
      if (WALL[k.mat] !== undefined) { const c = WALL[k.mat]; b.add(boxG(w, h, d, x, y, z), c, 0.02); if (k.y0 < 0.1 && h > 2) b.add(boxG(w + 0.04, 0.35, d + 0.04, x, 0.175, z), PAL.dark); if (h > 2) b.add(boxG(w + 0.02, 0.1, d + 0.02, x, k.y0 + 2.86, z), k.mat === 'arcade' ? 0x7ff0ff : 0xe8d2bc, 0); continue; }
      if (k.mat === 'floor') { b.tex('wood', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 3.4); ceiling(b, k, 0xfff0d0, 5, 1.2); continue; }
      if (k.mat === 'top') { b.tex('paving', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 4, 0xb9b2c8); ceiling(b, k, 0xfff0d0, 5, 1.2); if (w > 9 && d > 9 && !k.used) { const X = x + w * 0.2, Z = z; if (n % 2) { b.add(cylG(0.9, 0.9, 1.5, 10, X, k.y1 + 6.6, Z), PAL.white); b.add(cylG(0.1, 0.95, 0.5, 10, X, k.y1 + 7.6, Z), PAL.metal); for (const [p, q] of [[-0.6, -0.6], [0.6, 0.6], [0.6, -0.6], [-0.6, 0.6]]) b.add(boxG(0.1, 6, 0.1, X + p, k.y1 + 3, Z + q), PAL.dark); } } continue; }
      if (k.mat === 'deck') { b.tex('asphalt', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 7, 0xc9cbe0); b.add(boxG(w + 0.1, 0.3, d + 0.1, x, k.y0 + 0.12, z), 0xb9bdd2, 0); ceiling(b, k, 0xe8f2ff, 7, 1.6); continue; }
      if (k.mat === 'awning') { b.add(boxG(w + 0.8, 0.4, d + 2, x, y, z), PAL.metal); b.add(boxG(0.5, 1, d + 2, s > 0 ? k.x1 + 0.5 : k.x0 - 0.5, y + 0.1, z), 0x2f9d86); b.lamp(boxG(0.06, 0.32, d, s > 0 ? k.x1 + 0.78 : k.x0 - 0.78, y + 0.1, z), 0xf4fff6); ceiling(b, k, 0xfff4d8, 6, 2.4); continue; }
      if (k.mat === 'canopy') { for (let i = 0; i < 12; i++) b.add(boxG(w / 12 + 0.01, h, d, k.x0 + w * (i + 0.5) / 12, y, z), i % 2 ? 0xf4efe2 : 0xc23b45, 0); ceiling(b, k, 0xffb27a, 4, 0.8); continue; }
      if (k.mat === 'station') { b.add(boxG(w, h, d, x, h / 2, z), 0xb9c0d6, 0.02); b.add(boxG(w + 0.05, 0.5, d + 0.05, x, 0.25, z), PAL.dark); b.add(boxG(w + 0.06, 0.24, d + 0.02, x, 1.5, z), 0x2f9d86); continue; }
      if (k.mat === 'kiosk') { b.add(boxG(w, h, d, x, h / 2, z), 0x8a6470, 0.03); b.tex('paving', span(k.x0, k.x1, k.y1 - 0.06, k.y1 + 0.005, k.z0, k.z1), 4, 0xc4bccc); b.add(boxG(w + 0.2, 0.3, d + 0.2, x, k.y1 - 0.22, z), PAL.dark); for (let i = 0; i < 2; i++) for (const f of [0, 1]) { const off = (i - 0.5) * 7.6; front(b, k, f, n + i + f, { w: 6.4, off, h: 2.4 }); sign(b, (n + i * 3 + f) % 8, false, 2.6, 0.78, x + off, 3.02, z + (f ? -1 : 1) * (d / 2 + 0.12), f ? Math.PI : 0); } continue; }
      if (k.mat === 'parapet') { b.add(boxG(w, h, d, x, y, z), 0xa9a2b8, 0.02); b.add(boxG(w + 0.08, 0.1, d + 0.08, x, k.y1 + 0.03, z), PAL.dark); continue; }
      if (k.mat === 'rail') { railing(b, k, PAL.metal, k.y0 < 1 && k.y0 > -1 ? 0x2f9d86 : PAL.yellow); continue; }
      if (k.mat === 'bridge' || k.mat === 'balcony') { b.add(boxG(w, h - 0.02, d, x, y, z), PAL.metal); b.tex('paving', span(k.x0, k.x1, k.y1 - 0.03, k.y1 + 0.004, k.z0, k.z1), 4); const X = w > d; for (const q of [-1, 1]) b.lamp(X ? boxG(w, 0.06, 0.06, x, k.y0 + 0.02, z + q * (d / 2 - 0.1)) : boxG(0.06, 0.06, d, x + q * (w / 2 - 0.1), k.y0 + 0.02, z), k.mat === 'bridge' ? NEON[1] : 0xffd08a); continue; }
      if (k.mat === 'counter') { b.add(boxG(w - 0.16, h - 0.1, d - 0.16, x, y - 0.05, z), 0x6d5561, 0.03); b.add(boxG(w, 0.12, d, x, k.y1 - 0.06, z), 0xe8d2bc); b.lamp(boxG(w - 0.3, 0.05, d - 0.1, x, k.y0 + 0.16, z), 0xffb27a); continue; }
      if (k.mat === 'train') { b.add(boxG(w, h - 0.5, d, x, y + 0.2, z), 0xe9eef6, 0.01); b.add(boxG(w + 0.03, 0.4, d + 0.03, x, k.y0 + 0.9, z), 0x2f9d86, 0); b.add(boxG(w - 0.2, 0.5, d - 0.2, x, k.y0 + 0.25, z), PAL.dark); for (let i = 0; i < 6; i++) { const Z = k.z0 + d * (i + 0.5) / 6; for (const q of [-1, 1]) b.lamp(boxG(0.05, 0.9, d / 8.4, x + q * w / 2, k.y0 + 1.85, Z), i % 3 === 1 ? 0xbfe6ff : 0xfff0cf); } continue; }
      if (k.mat === 'bench') { b.add(boxG(w, 0.14, d, x, k.y0 + 0.5, z), PAL.wood); b.add(boxG(0.1, h, d, x, y, z), PAL.wood); for (const q of [-0.38, 0.38]) b.add(boxG(w, 0.5, 0.12, x, k.y0 + 0.25, z + q * d), PAL.dark); continue; }
      if (k.mat === 'crate') { b.add(boxG(w, h, d, x, y, z), 0x8f6a4a, 0.05); for (const q of [-0.46, 0.46]) { b.add(boxG(w + 0.05, 0.1, d + 0.05, x, y + q * h, z), 0x5f4432); } continue; }
      if (k.mat === 'bus') { vehicle(b, k, n % 2 ? 0x2f9d86 : 0xe0912f, true); continue; } if (k.mat === 'car') { vehicle(b, k, [0xd8dbe8, 0xc7434e, 0x3f6fb5, 0xe0a83a, 0x4a5a6a][n % 5]); continue; }
      if (k.mat === 'truck') { b.add(boxG(w * 0.7, h - 0.7, d, x - s * w * 0.15, 0.7 + (h - 0.7) / 2, z), 0xe5e3ea, 0.02); b.add(boxG(w * 0.71, 0.4, d + 0.03, x - s * w * 0.15, 1.8, z), 0xe8743f); b.add(boxG(w * 0.27, h - 1, d - 0.1, x + s * w * 0.365, 0.45 + (h - 1) / 2, z), 0x3f6fb5); b.add(boxG(w * 0.28, 0.7, d - 0.2, x + s * w * 0.37, 1.8, z), 0x242946); b.add(boxG(w, 0.4, d - 0.4, x, 0.55, z), PAL.dark); for (const q of [-0.36, -0.1, 0.36]) for (const sz of [-1, 1]) { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 10).rotateX(Math.PI / 2); g.translate(x + s * w * q, 0.42, z + sz * (d / 2 - 0.12)); b.add(g, 0x16182a); } continue; }
      if (k.mat === 'vend') { const q = z > 0 ? 1 : -1; b.add(boxG(w, h, d, x, h / 2, z), 0xd8343f, 0.02); for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const zz = z + (i - 0.5) * d * 0.48; b.lamp(boxG(0.04, 0.95, d * 0.38, x + sx * (w / 2 + 0.01), 1.36, zz), i ? 0xdff4ff : 0xfff2cf); for (let j = 0; j < 8; j++) b.lamp(boxG(0.05, 0.24, 0.09, x + sx * (w / 2 + 0.03), 1.6 - (j / 4 | 0) * 0.42, zz + (j % 4 - 1.5) * 0.19), [0xc8433f, 0x2e7f90, 0xe6a634, 0x4f9a5b][(j + i) % 4]); b.add(boxG(0.04, 0.2, d * 0.3, x + sx * (w / 2 + 0.02), 0.5, zz), PAL.dark); } light(b, x, z + q * 0.1, 4.2, 4.2, 0xcfe8ff); continue; }
      if (k.mat === 'stall') { b.add(boxG(w, 1, d, x, 0.5, z), PAL.wood); b.add(boxG(w - 0.2, 0.9, d - 0.6, x, 1.4, z), 0x5a3a36); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(boxG(0.12, h, 0.12, x + sx * (w / 2 - 0.06), h / 2, z + sz * (d / 2 - 0.06)), PAL.wood); const g = new THREE.CylinderGeometry(0.5, 1, 1, 4, 1).rotateY(Math.PI / 4); g.scale((w / 2 + 0.5) * Math.SQRT2, 0.7, (d / 2 + 0.5) * Math.SQRT2); g.translate(x, h + 0.2, z); b.add(g, 0xc23b45); for (const sz of [-1, 1]) for (let i = 0; i < 4; i++) { b.add(boxG(w / 4 - 0.08, 0.6, 0.04, k.x0 + w * (i + 0.5) / 4, 2.2, z + sz * (d / 2 + 0.02)), i % 2 ? 0xf4efe2 : 0xc23b45, 0); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.lamp(at(new THREE.SphereGeometry(0.22, 8, 6), x + sx * (w / 2 + 0.35), 2.1, z + sz * (d / 2 + 0.25)), 0xff9a5a); light(b, x, z, 7, 6.4, 0xffb27a); continue; }
      if (k.mat === 'planter') planter(b, k);
    }
    streets(b); map.houses.forEach((H, i) => facades(b, H, i));
    for (const s of [1, -1]) {
      // fiação de poste em poste, ao longo das ruas
      const W = (p, q, sag = 1.4) => { for (const o of [-0.8, 0, 0.8]) wire(b, [p[0] * s, 7.4, (p[1] + o) * s], [q[0] * s, 7.4, (q[1] + o) * s], sag); }; W([-85.4, -36], [-56.8, -36.4]); W([-56.8, -36.4], [-34, -36.4]); W([-34, -36.4], [-17, -36]); W([-85.4, 36], [-56, 36.4]); W([-56, 36.4], [-34, 36.4]); W([-85.4, 8.6], [-41, 8.6], 1.8); W([-85.4, -8.6], [-39.2, -7.2], 1.8);
      // lanternas atravessando as ruas de comércio e o mercado
      for (const [x, z0, z1] of [[-92, -46, -34], [-78, -46, -34], [-66, -46, -34], [-54, -46, -34], [-43, -46, -34], [-31, -46, -34], [-90, 34, 46], [-74, 34, 46], [-60, 34, 46], [-48, 34, 46], [-31, 34, 46], [-53, 9, 24], [-46, 9, 24]]) { const y = 6.2, D = z1 - z0; wire(b, [x * s, y, z0 * s], [x * s, y, z1 * s], 0.9); for (let i = 1; i < 6; i++) { const t = i / 6; b.lamp(at(new THREE.SphereGeometry(0.26, 8, 6).scale(1, 1.2, 1), x * s, y - Math.sin(t * Math.PI) * 0.9 - 0.35, (z0 + D * t) * s), i % 2 ? 0xffc27a : 0xff6f5c); } light(b, x * s, (z0 + z1) / 2 * s, 7, D * 0.8, 0xffa070); }
      // entradas do metrô: pórtico com o símbolo e a luz da escada
      for (const [x, z, w] of [[-66.6, 17, 6], [-17.2, -17.5, 4.2]]) { for (const q of [-1, 1]) b.add(boxG(0.24, 3.6, 0.24, x * s, 1.8, (z + q * w / 2) * s), 0x2f9d86); b.add(boxG(0.4, 0.8, w + 0.4, x * s, 3.7, z * s), 0x2f9d86); for (const q of [-1, 1]) b.lamp(boxG(0.05, 0.34, w - 0.6, x * s + q * 0.21, 3.7, z * s), 0xf4fff6); light(b, (x + 5) * s, z * s, 9, w * 1.6, 0xcfe8ff); }
      // túnel: faixa luminosa, azulejo colorido e linha amarela
      for (const z of [14.03, 19.97]) { b.lamp(boxG(46.6, 0.08, 0.05, -30.4 * s, -1.4, z * s), 0xcfe8ff); b.add(boxG(46.6, 0.4, 0.05, -30.4 * s, -3.6, z * s), 0x2f9d86, 0); } b.add(boxG(0.3, 0.02, 14, -4.6 * s, -5.38, -3 * s), PAL.yellow, 0); for (const z of [-12, -4, 4, 12]) sign(b, (z + 12) / 8 + (s > 0 ? 0 : 4), false, 3, 0.9, 6.94 * s, -3, z * s, -Math.PI / 2 * s);
      // semáforos e relógio da estação
      for (const [x, z] of [[-39.4, 7.6], [-33.6, -8.2], [-87, -9], [-39.4, -33.6], [-33.6, 34.6]]) { b.add(cylG(0.07, 0.09, 4.4, 6, x * s, 2.2, z * s), PAL.metal); b.add(boxG(0.36, 1.1, 0.36, x * s, 4.3, z * s), PAL.dark); [0xff5a4f, 0x5a4a2f, 0x2f4a4a].forEach((c, i) => { for (const q of [-1, 1]) b.lamp(boxG(0.05, 0.22, 0.22, x * s + q * 0.19, 4.62 - i * 0.32, z * s), c); }); }
      b.add(cylG(0.9, 0.9, 0.3, 20, 0, 0, 0).rotateZ(Math.PI / 2).translate(-98.2 * s, 6.6, 0), PAL.white); b.add(boxG(0.36, 0.6, 0.08, -98.2 * s, 6.82, 0), PAL.dark); b.add(boxG(0.36, 0.08, 0.45, -98.2 * s, 6.6, 0.2), PAL.dark);
      // árvores da praça e do mercado
      for (const [x, z, y] of [[-13, 31, 0], [-13.4, -21.6, 0], [-41.6, 22, 0], [-70, 22.6, 0], [-43, 10.6, 0]]) { b.add(boxG(1.5, 0.3, 1.5, x * s, 0.15, z * s), PAL.curb); tree(b, x * s, y, z * s, 1.5); }
    }
    skyline(b); b.scene.add(skyDome(b, SKY)); drift(b, { n: 130, box: [90, 14, 90], fall: -0.12, size: 26, color: '1.,.78,.5', alpha: 0.5, add: true });
  },
};
