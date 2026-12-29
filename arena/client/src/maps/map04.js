// Centro de Treinamento: dia claro, quadra pintada, arquibancadas, painéis coloridos e torres de luz.
import * as THREE from '../../lib/three.module.min.js'; import { at, bar, boxG, ceiling, cylG, span, canvasTexture, grain, railing, skyDome, drift, steps, tilt, trims, wedge, NOISE } from './kit.js'; import { cut } from '../../../shared/maps/kit.js'; import { makeRng } from '../../../shared/math.js';

const PAL = { white: 0xf4f6f5, grey: 0xb9c3c8, dark: 0x27343f, lime: 0xb7e23c, coral: 0xff6a4d, teal: 0x19a39a, line: 0xffffff, deep: 0x147f80, seat: [0xff6a4d, 0xf4f6f5, 0x19a39a], leaf: 0x5fa84c, leafD: 0x4a8f45, trunk: 0x7a5a44 };
const court = () => canvasTexture(512, x => { const r = makeRng(2); x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, 512, 512); grain(x, 512, r, 6000, 0.045, 2); });
/** Telão com o emblema da arena. */
const board = () => canvasTexture(512, x => {
  x.fillStyle = '#13202a'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#19a39a'; x.fillRect(0, 0, 512, 20); x.fillStyle = '#b7e23c'; x.fillRect(0, 236, 512, 20); x.lineWidth = 16; for (const [r, c] of [[78, '#f4f6f5'], [46, '#ff6a4d']]) { x.strokeStyle = c; x.beginPath(); x.arc(256, 128, r, 0, 7); x.stroke(); } x.fillStyle = '#f4f6f5'; x.beginPath(); x.arc(256, 128, 16, 0, 7); x.fill();
  x.lineWidth = 18; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { x.strokeStyle = ['#19a39a', '#7fe9e0', '#b7e23c'][i]; const X = 256 + s * (118 + i * 38); x.beginPath(); x.moveTo(X, 78); x.lineTo(X + s * 34, 128); x.lineTo(X, 178); x.stroke(); }
}, { h: 256 });
const SKY = `${NOISE}vec3 sky(vec3 v){float y=v.y;vec3 c=mix(vec3(.80,.93,.97),vec3(.36,.70,.93),smoothstep(-.02,.42,y));c=mix(c,vec3(.12,.42,.78),smoothstep(.35,1.,y));if(y>.0){vec2 p=v.xz/(y+.2)*1.2;float k=n(p*1.1)*.6+n(p*2.6)*.3+n(p*6.)*.1;k=smoothstep(.56,.66,k);c=mix(c,vec3(1.),k*.85*smoothstep(.02,.16,y));}float s=max(dot(v,normalize(vec3(-.5,.75,.42))),0.);c+=vec3(1.,.95,.8)*(pow(s,24.)*.25+pow(s,900.));return c;}`;

const flat = (b, x0, x1, z0, z1, c, y = 0.015) => b.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), c, 0);
const ring = (b, r0, r1, c, y, a0 = 0, a = 6.2832, x = 0, z = 0) => b.add(new THREE.RingGeometry(r0, r1, 56, 1, a0, a).rotateX(-Math.PI / 2).translate(x, y, z), c, 0);
/** Bloco acolchoado: corpo colorido, cantos e costura claros. */
function pad(b, k, c, trim = PAL.white) { const w = k.x1 - k.x0, h = k.y1 - k.y0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2, z = (k.z0 + k.z1) / 2; b.add(boxG(w - 0.04, h - 0.04, d - 0.04, x, y - 0.02, z), c, 0.015); b.add(boxG(w, 0.1, d, x, k.y1 - 0.05, z), trim, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(boxG(0.14, h, 0.14, x + sx * (w / 2 - 0.07), y, z + sz * (d / 2 - 0.07)), trim, 0); }
/** Seta pintada no chão, apontando no eixo x. */
const arrow = (b, x, z, s, c) => { for (const q of [-1, 1]) { const g = new THREE.PlaneGeometry(1.5, 0.36).rotateX(-Math.PI / 2); g.rotateY(q * 0.75 * s); g.translate(x, 0.017 + (q > 0 ? 0.001 : 0), z + q * 0.46); b.add(g, c, 0); } };

/** Pisos de cada lugar, do mais específico para o mais geral; o resto é gramado. A metade da equipe 0; a outra é girada. */
const ZONES = [[-34, 34, -34, 34, 0x35b5ab], [-86, -48, -42, -12, 0xe2b880], [-86, -50, 12, 36.4, 0x6f8794], [-48, -26, 42, 54, 0xc9d3d5], [-99.4, 0, -61, -44, 0x7fcf9a], [-99.4, 0, 38, 61, 0xcfe4ea], [-124, -34, -12, 12, 0xe9d9c4], [-46, -34, -40, 38, 0xe9d9c4], [-94, -88, -44, 38, 0xe9d9c4]];
const REGIONS = ZONES.flatMap(([x0, x1, z0, z1, c]) => [{ x0, x1, z0, z1, c }, { x0: -x1, x1: -x0, z0: -z1, z1: -z0, c }]);
/** Chão com furos: o topo é repartido pelas cores, sem camadas sobrepostas. */
function ground(b, k) {
  const out = { ...k, x0: k.x0 <= -124 ? k.x0 - 120 : k.x0, x1: k.x1 >= 124 ? k.x1 + 120 : k.x1, z0: k.z0 <= -68 ? k.z0 - 130 : k.z0, z1: k.z1 >= 68 ? k.z1 + 130 : k.z1 }, top = (r, c) => b.tex('court', new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0).rotateX(-Math.PI / 2).translate((r.x0 + r.x1) / 2, k.y1, (r.z0 + r.z1) / 2), 6, c);
  REGIONS.forEach((R, i) => { const q = { x0: Math.max(R.x0, k.x0), x1: Math.min(R.x1, k.x1), z0: Math.max(R.z0, k.z0), z1: Math.min(R.z1, k.z1) }; if (q.x1 - q.x0 > 0.01 && q.z1 - q.z0 > 0.01) for (const r of cut(q, REGIONS.slice(0, i))) top(r, R.c); }); for (const r of cut(out, REGIONS)) top(r, 0x9fca86);
  b.tex('court', span(out.x0, out.x1, k.y0, k.y1 - 0.02, out.z0, out.z1), 6, 0xaebcc2);
}
function lines(b) {
  for (const s of [1, -1]) {
    const L = (x0, x1, z0, z1, c = PAL.line, y) => flat(b, ...(s > 0 ? [x0, x1, z0, z1] : [-x1, -x0, -z1, -z0]), c, y), T = 0.1;
    // arena: contorno, linha do meio e meia-lua dos portões
    L(-33, 0, -24.1, -24); L(-33, 0, 24, 24.1); L(-33, -32.9, -24, 24); L(-0.1, 0.1, 9.6, 24); ring(b, 7, 7.2, PAL.line, 0.016, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI, -33 * s, 0);
    // alameda: bordas, setas para o centro
    for (const z of [-11.6, 11.6]) L(-99, -34.6, z - T, z + T, PAL.coral); for (const x of [-96, -82, -66]) for (let i = 0; i < 3; i++) arrow(b, (x + i * 1.3) * s, 0, s, i === 2 ? PAL.coral : PAL.teal);
    // quadra do ginásio
    L(-84, -50, -34, -33.86); L(-84, -50, -14, -13.86); L(-84, -83.86, -34, -14); L(-50.14, -50, -34, -14); L(-67.07, -66.93, -34, -14); ring(b, 3, 3.15, PAL.line, 0.016, 0, 6.2832, -67 * s, -24 * s); ring(b, 0, 1.2, PAL.coral, 0.014, 0, 6.2832, -67 * s, -24 * s);
    // pista de obstáculos: raias e largada; praça: faixas
    for (const z of [-59.4, -55, -50.6, -45]) L(-97, -8, z - T / 2, z + T / 2); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) L(-97 + j, -96 + j, -59.4 + i * 2.4, -57 + i * 2.4, PAL.dark); for (const x of [-95, -47, -33]) for (const z of [-57, -52.8, -47.8]) arrow(b, x * s, z * s, s, PAL.line);
    for (const [x0, x1, z0, z1] of [[-79, -53, 45, 45.4], [-79, -53, 57.6, 58], [-79, -78.6, 45, 58], [-53.4, -53, 45, 58]]) L(x0, x1, z0, z1, PAL.teal); for (let i = 0; i < 5; i++) for (const z of [48, 50.2, 52.4, 54.6]) flat(b, Math.min((-73 + i * 3) * s, (-71.4 + i * 3) * s), Math.max((-73 + i * 3) * s, (-71.4 + i * 3) * s), z * s - 0.1, z * s + 0.1, PAL.teal, -1.585);
    ring(b, 4.8, 5.2, PAL.lime, 0.017, 0, 6.2832, 0, -48 * s); ring(b, 0, 4.8, s > 0 ? 0xff8a68 : PAL.deep, 0.012, 0, 6.2832, 0, -48 * s);
  }
  ring(b, 0, 9.4, PAL.deep, 0.012); ring(b, 9.4, 9.65, PAL.line, 0.016); ring(b, 6.6, 6.8, PAL.lime, 0.017);
}
/** Arquibancada grande por fora do muro, de cada lado comprido, com cobertura em vela e telões. */
function stand(b, q) {
  const N = 16, W = 11.6; for (let i = 0; i < 6; i++) { const z = q * (62.6 + i * 1.6), y = 4 + i * 0.95; b.add(boxG(N * W, y, 1.6, 0, y / 2, z), i % 2 ? 0xdfe5e6 : 0xcfd7da, 0); for (let j = 0; j < N; j++) { const x = (j - (N - 1) / 2) * W, c = PAL.seat[(j + (i > 2 ? 1 : 0)) % 3]; b.add(boxG(W - 1.9, 0.42, 0.62, x, y + 0.22, z + q * 0.18), c, 0.02); b.add(boxG(W - 1.9, 0.5, 0.14, x, y + 0.55, z + q * 0.52), c, 0.02); } }
  for (let j = 0; j <= N; j++) { const x = (j - N / 2) * W; b.add(bar([x, 0, q * 74], [x, 19, q * 74], 0.3, 8), PAL.white); b.add(bar([x, 19, q * 74], [x, 15.4, q * 63], 0.16, 6), PAL.white); b.add(bar([x, 12, q * 74], [x, 17, q * 67.6], 0.12, 6), PAL.white);
    if (j < N) for (const back of [0, 1]) { const g = new THREE.PlaneGeometry(W, 11.4, 5, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / W + 0.5, v = p.getY(i) / 11.4 + 0.5; p.setXYZ(i, x + u * W, 15.5 + v * 3.5 - Math.sin(u * Math.PI) * 1.1, q * (63 + v * 11)); } if (back) g.index.array.reverse(); b.add(g, j % 2 ? PAL.white : 0xe3f0ee, 0.01); } }
  for (const x of [-64, 0, 64]) { b.add(boxG(16.4, 8.4, 0.6, x, 15.4, q * 62.5), PAL.dark); b.mesh(at(new THREE.PlaneGeometry(15.4, 7.5), x, 15.4, q * 62.16, q > 0 ? Math.PI : 0), 'board'); for (const e of [-6, 6]) b.add(bar([x + e, 4, q * 62.8], [x + e, 11.6, q * 62.8], 0.18, 6), PAL.grey); }
}
const tree = (b, x, z, k) => { b.add(cylG(0.2 * k, 0.32 * k, 3 * k, 6, x, 1.4 * k, z), PAL.trunk); for (let i = 0; i < 3; i++) b.add(at(new THREE.IcosahedronGeometry((1.8 - i * 0.35) * k, 0), x + (b.rnd() - 0.5) * k, (3.4 + i * 1.3) * k, z + (b.rnd() - 0.5) * k), i % 2 ? PAL.leaf : PAL.leafD, 0.08); };
/** Fora da arena: árvores, pavilhões e morros. */
function campus(b) {
  const r = b.rnd; for (let i = 0; i < 90; i++) { const a = r() * 6.283, R = 1 + r() * 0.6, x = Math.cos(a) * R * 150, z = Math.sin(a) * R * 96; if (Math.abs(z) < 82 && Math.abs(x) < 130) continue; tree(b, x, z, 1.4 + r()); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3, x = Math.cos(a) * 205, z = Math.sin(a) * 150, w = 24 + r() * 14, h = 9 + r() * 12; b.add(boxG(w, h, 16, x, h / 2, z), PAL.white, 0.01); for (let k = 1; k < h / 3; k++) b.add(boxG(w + 0.2, 1.3, 16.2, x, k * 3, z), 0x6fb4c9, 0.02); b.add(boxG(w + 2, 0.6, 18, x, h + 0.3, z), i % 2 ? PAL.teal : PAL.coral); }
  for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283, R = 250 + r() * 30, k = 34 + r() * 34; b.add(at(new THREE.IcosahedronGeometry(k, 1).scale(1.7, 0.75, 1), Math.cos(a) * R, -6, Math.sin(a) * R, r() * 3), i % 2 ? 0x7fb58f : 0x6aa58c, 0.03); }
}

export default {
  fog: [0xc4e6f0, 110, 380], hemi: [0xf2fbff, 0x9fc4b4, 1.9], sun: [0xfff3d6, 2.6, [-20, 34, 18]], door: 0.24, shine: { court: 0.2 }, floor: ['court'], glow: 0.1, textures: { court, board: () => ({ map: board(), basic: true }), water: () => ({ basic: true, alpha: true, map: canvasTexture(256, x => { const r = makeRng(5); x.clearRect(0, 0, 256, 256); x.fillStyle = 'rgba(70,196,222,.5)'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(235,255,255,.55)'; x.lineWidth = 3; for (let i = 0; i < 26; i++) { const X = r() * 256, Y = r() * 256, R = 10 + r() * 22; for (const o of [0, 256]) { x.beginPath(); x.ellipse(X - o, Y, R, R * 0.5, r(), r() * 3, 3 + r() * 3); x.stroke(); } } }) }) },
  build(b, map) {
    let n = 0; for (const k of map.solids) {
      if (k.mat === 'clip') continue; const c = k.t === 'c', x = c ? k.x : (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2, z = c ? k.z : (k.z0 + k.z1) / 2, h = k.y1 - k.y0, w = c ? k.r * 2 : k.x1 - k.x0, d = c ? k.r * 2 : k.z1 - k.z0, s = x > 0 ? -1 : 1; n++;
      if (k.mat === 'court') { if (k.y0 > -1) { b.tex('court', span(k.x0, k.x1, k.y0, k.y1 - 0.02, k.z0, k.z1), 6, 0xdfe6e8); ceiling(b, k, 0xf4fffb, 5, 1.6); ground(b, { ...k, y0: k.y1 - 0.05 }); } else ground(b, k); continue; }
      if (k.mat === 'podium') { b.add(cylG(k.r, k.r + 0.1, k.y1, 36, 0, k.y1 / 2, 0), PAL.white, 0); b.lamp(cylG(k.r + 0.09, k.r + 0.11, 0.09, 36, 0, 0.12, 0), PAL.lime); ring(b, 2.5, 2.8, PAL.teal, k.y1 + 0.012); ring(b, 0, 1.1, PAL.coral, k.y1 + 0.012); continue; }
      if (k.mat === 'bollard') { b.add(cylG(k.r, k.r, h - 0.02, 16, x, y - 0.01, z), PAL.white, 0); for (const [Y, q] of [[0.5, PAL.coral], [1.6, PAL.teal], [2.7, PAL.coral]]) b.add(cylG(k.r + 0.03, k.r + 0.03, 0.5, 16, x, Y, z), q, 0); b.lamp(cylG(k.r * 0.8, k.r * 0.8, 0.12, 16, x, k.y1 + 0.06, z), PAL.lime); continue; }
      if (k.mat === 'post2') { b.add(cylG(k.r, k.r, h, 12, x, y, z), PAL.white, 0); b.add(cylG(k.r + 0.03, k.r + 0.03, 0.6, 12, x, k.y0 + 1.4, z), PAL.lime, 0); continue; }
      if (k.mat === 'under') { b.tex('court', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 6, 0x5f7480); const X = w > d; if (Math.min(w, d) < 6) for (const q of [-1, 1]) b.lamp(X ? boxG(w - 0.2, 0.03, 0.08, x, k.y1 + 0.015, z + q * (d / 2 - 0.12)) : boxG(0.08, 0.03, d - 0.2, x + q * (w / 2 - 0.12), k.y1 + 0.015, z), PAL.lime); continue; }
      if (k.mat === 'tile') { b.tex('court', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 6, 0x8fdbe8); b.tex('water', new THREE.PlaneGeometry(w - 0.02, d - 0.02).rotateX(-Math.PI / 2).translate(x, -0.45, z), 7); continue; }
      if (k.t === 'r') {
        if (k.mat === 'steps') { steps(b, k, 0xcfd7da, PAL.white, k.y0 < 0 ? PAL.lime : PAL.teal); continue; } if (k.mat === 'poolramp') { b.tex('court', wedge(k), 6, 0xa9e4ee); continue; }
        const X = k.axis === 'x', L = Math.hypot(X ? w : d, h), W = X ? d : w; b.add(wedge(k), 0xdfe6e8, 0); const N = Math.round(L); for (let i = 1; i < N; i++) b.add(tilt(k, new THREE.BoxGeometry(0.16, 0.03, W - 0.5).translate((i / N - 0.5) * L, 0, 0), 0.012), PAL.teal, 0); for (const q of [-1, 1]) b.add(tilt(k, new THREE.BoxGeometry(L, 0.1, 0.16), 0.02, q * (W / 2 - 0.08)), PAL.lime, 0); continue;
      }
      if (k.mat === 'deck') { b.add(boxG(w, h, d, x, y, z), PAL.white, 0); b.add(boxG(w - 0.4, 0.02, d - 0.4, x, k.y1 + 0.005, z), 0xff8a68, 0); b.add(boxG(w + 0.06, 0.12, d + 0.06, x, k.y1 - 0.1, z), PAL.lime, 0); const X = w > d, m = Math.max(1, Math.floor(Math.max(w, d) / 7)); for (let i = 0; i < m; i++) { const o = ((i + 0.5) / m - 0.5) * Math.max(w, d); b.lamp(X ? boxG(2.4, 0.05, 0.3, x + o, k.y0 - 0.02, z) : boxG(0.3, 0.05, 2.4, x, k.y0 - 0.02, z + o), 0xffffff); } if (w === 20) for (const e of [-6, 0, 6]) flat(b, e - 1.3, e + 1.3, z - 1.3, z + 1.3, PAL.white, k.y1 + 0.02); continue; }
      if (k.mat === 'post') { b.add(cylG(0.25, 0.25, h, 10, x, y, z), PAL.dark); continue; }
      if (k.mat === 'awning') { b.add(boxG(w + 0.8, h, d + 1.6, x, y, z), PAL.white); const X = s > 0 ? k.x1 + 0.5 : k.x0 - 0.5; b.add(boxG(0.8, 0.9, d + 1.6, X, y, z), PAL.teal); b.lamp(boxG(0.05, 0.16, d + 1, X + 0.42 * s, y, z), PAL.lime); ceiling(b, k, 0xffffff, 6, 2.4); continue; }
      if (k.mat === 'lodge') {
        const thin = w < 1; b.add(boxG(w, h, d, x, y, z), thin ? PAL.white : 0xe8edee, 0.01); b.add(boxG(w + 0.08, 0.5, d + 0.08, x, 0.25, z), PAL.dark);
        if (thin) { b.add(boxG(w + 0.06, 0.34, d + 0.02, x, 1.5, z), PAL.coral, 0); b.add(boxG(w + 0.12, 0.2, d + 0.06, x, k.y1 - 0.1, z), PAL.lime, 0); if (d > 10) for (const e of [-1, 1]) { b.add(boxG(0.05, 1.5, d - 3, x + e * (w / 2 + 0.02), 2.8, z), PAL.teal, 0); for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(0.06, 1.1, 0.24); g.rotateX(0.5); g.translate(x + e * (w / 2 + 0.04), 2.8, z - 2.4 + i * 1.6); b.add(g, PAL.white, 0); } } }
        else { b.add(boxG(w + 0.6, 0.4, d + 0.6, x, k.y1 + 0.1, z), PAL.teal); if (d > 30) { const m = Math.floor(d / 6), X = s > 0 ? k.x1 : k.x0; for (let i = 0; i < m; i++) { const Z = k.z0 + d * (i + 0.5) / m; b.add(boxG(0.1, 2.6, 4, X, 3.6, Z), 0x6fb4c9, 0.03); b.add(boxG(0.14, 0.12, 4.2, X, 2.2, Z), PAL.white, 0); b.add(boxG(0.16, 0.1, 4, X, 3.6, Z), PAL.white, 0); } } } continue;
      }
      if (k.mat === 'rim') { const q = z > 0 ? -1 : 1, f = z + q * d / 2, m = Math.floor(w / 8); b.add(boxG(w, h, 0.6, x, y, f - q * 0.3), PAL.white, 0); b.add(boxG(w, 0.6, 0.06, x, 0.3, f + q * 0.03), PAL.dark, 0); b.add(boxG(w, 0.3, 0.08, x, 3.7, f + q * 0.03), PAL.lime, 0); for (let i = 0; i < m; i++) { const X = k.x0 + w * (i + 0.5) / m; b.add(boxG(6, 1.7, 0.06, X, 2.1, f + q * 0.03), [PAL.coral, PAL.teal, 0x2fa7c9][i % 3], 0); for (let j = 0; j < 3; j++) { const g = new THREE.BoxGeometry(0.26, 1.3, 0.08); g.rotateZ(-0.5); g.translate(X - 1.2 + j * 1.2, 2.1, f + q * 0.05); b.add(g, PAL.white, 0); } } continue; }
      if (k.mat === 'stand') { b.add(boxG(w, h, d, x, y, z), 0xe8edee, 0); b.add(boxG(w + 0.04, 0.16, d + 0.04, x, k.y1 - 0.09, z), PAL.lime, 0); b.add(boxG(w - 0.3, 0.02, d - 0.3, x, k.y1 + 0.006, z), 0xff8a68, 0); if (h > 2) { b.add(boxG(w + 0.03, 0.4, d + 0.03, x, 0.2, z), PAL.dark); const m = Math.floor(w / 5.4); for (let i = 0; i < m; i++) for (const e of [-1, 1]) { const X = k.x0 + w * (i + 0.5) / m; b.add(boxG(3.6, 1.3, 0.06, X, 1.5, z + e * (d / 2 + 0.01)), i % 2 ? PAL.coral : PAL.teal, 0); b.add(boxG(2, 0.16, 0.09, X, 1.5, z + e * (d / 2 + 0.01)), PAL.white, 0); } } else b.lamp(boxG(w - 1, 0.05, 0.4, x, k.y0 - 0.02, z), 0xffffff); continue; }
      if (k.mat === 'tower') { b.add(boxG(w, h, d, x, y, z), PAL.white, 0); for (const e of [-1, 1]) { b.add(boxG(w - 0.8, 1.2, 0.06, x, 1.15, z + e * (d / 2 + 0.01)), PAL.teal, 0); b.add(boxG(0.06, 1.2, d - 0.8, x + e * (w / 2 + 0.01), 1.15, z), PAL.teal, 0); } b.add(boxG(w - 0.5, 0.02, d - 0.5, x, k.y1 + 0.006, z), 0xff8a68, 0); b.add(boxG(w + 0.05, 0.14, d + 0.05, x, k.y1 - 0.09, z), PAL.lime, 0); continue; }
      if (k.mat === 'guard') { const X = w > d; if (h < 0.96 && Math.min(w, d) < 0.16) { railing(b, k, PAL.white, PAL.lime, 1.8); continue; } b.add(boxG(X ? w : w * 0.5, h, X ? d * 0.5 : d, x, y, z), 0x9fd8dc, 0); b.add(boxG(w, 0.12, d, x, k.y1 - 0.06, z), PAL.white, 0); continue; }
      if (k.mat === 'panel') { b.add(boxG(w, h - 0.04, d, x, k.y0 + h / 2 - 0.02, z), PAL.coral, 0.01); b.add(boxG(w + 0.08, 0.3, d + 0.08, x, 0.15, z), PAL.dark, 0); b.add(boxG(w + 0.08, 0.14, d + 0.08, x, k.y1 - 0.07, z), PAL.white, 0); for (const e of [-1, 1]) for (const [r, q, u] of [[0.8, PAL.white, 0.012], [0.4, PAL.dark, 0.02]]) b.add(at(new THREE.CircleGeometry(r, 26), x + e * (w / 2 + u), 1.35, z, e * Math.PI / 2), q, 0); continue; }
      if (k.mat === 'hurdle') { const lx = w > d; b.add(boxG(lx ? w : w * 0.5, 0.42, lx ? d * 0.5 : d, x, k.y1 - 0.21, z), PAL.lime, 0); b.add(boxG(lx ? w : w * 0.36, h - 0.4, lx ? d * 0.36 : d, x, (h - 0.4) / 2, z), 0xe8edee, 0); for (const e of [-1, 1]) b.add(boxG(lx ? 0.24 : w + 0.02, h + 0.02, lx ? d + 0.02 : 0.24, x + (lx ? e * (w / 2 - 0.12) : 0), h / 2, z + (lx ? 0 : e * (d / 2 - 0.12))), PAL.dark, 0); b.add(boxG(w, 0.12, d, x, 0.06, z), PAL.dark, 0); continue; }
      if (k.mat === 'gym') { b.add(boxG(w, h, d, x, y, z), PAL.white, 0.01); if (h > 3) { b.add(boxG(w + 0.06, 1.1, d + 0.06, x, k.y0 + (k.y0 < 0.1 ? 0.55 : 1.4), z), PAL.teal, 0); b.lamp(boxG(w + 0.05, 1.2, d + 0.05, x, 6.4, z), 0xbfe6f0); const X = w > d, m = Math.max(1, Math.round(Math.max(w, d) / 2)); for (let i = 0; i <= m; i++) { const o = (i / m - 0.5) * Math.max(w, d); b.add(X ? boxG(0.14, 1.3, d + 0.1, x + o, 6.4, z) : boxG(w + 0.1, 1.3, 0.14, x, 6.4, z + o), PAL.dark, 0); } } continue; }
      if (k.mat === 'gymroof') { b.add(boxG(w + 1.4, h, d + 1.4, x, y, z), PAL.white, 0); b.add(boxG(w + 1.6, 0.5, d + 1.6, x, k.y1 - 0.1, z), PAL.teal, 0); b.add(boxG(w - 2, 0.6, d - 2, x, k.y1 + 0.3, z), PAL.white, 0); for (let i = 0; i < 6; i++) { const X = k.x0 + w * (i + 0.5) / 6; b.add(boxG(0.4, 0.5, d - 1, X, k.y0 - 0.25, z), PAL.coral, 0); b.lamp(boxG(2.4, 0.06, d * 0.6, X + w / 12, k.y0 - 0.03, z), 0xffffff); b.lamp(boxG(2.4, 0.06, d * 0.6, X + w / 12, k.y1 + 0.63, z), 0xbfe6f0); } continue; }
      if (k.mat === 'sim') { b.add(boxG(w, h, d, x, y, z), 0xeef2f2, 0.01); b.add(boxG(w + 0.04, 0.3, d + 0.04, x, 0.15, z), PAL.dark, 0); b.add(boxG(w + 0.04, 0.16, d + 0.04, x, k.y1 - 0.08, z), PAL.lime, 0); b.add(boxG(w + 0.03, 0.5, d + 0.03, x, 1.5, z), (Math.round(x + z) & 1) ? 0x2fa7c9 : PAL.coral, 0); continue; }
      if (k.mat === 'dummy') { const X = w > d; b.add(boxG(w, 0.2, d, x, 0.1, z), PAL.dark, 0); for (const e of [-0.28, 0.28]) { const px = x + (X ? e * w : 0), pz = z + (X ? 0 : e * d); b.add(cylG(0.24, 0.2, 1, 10, px, 0.95, pz), PAL.coral, 0); b.add(at(new THREE.SphereGeometry(0.22, 10, 8), px, 1.68, pz), PAL.white, 0); b.add(cylG(0.05, 0.05, 0.4, 6, px, 0.35, pz), PAL.dark, 0); } b.add(boxG(X ? w : 0.1, 1.9, X ? 0.1 : d, x, 1, z), 0x9fd8dc, 0); continue; }
      if (k.mat === 'crate') { pad(b, k, 0xb98a5a, 0x8f6a44); continue; } if (k.mat === 'shelf') { const Y = k.y0; b.add(boxG(w * 0.94, h - 0.06, d * 0.94, x, y - 0.02, z), 0x3d5260, 0); for (let i = 0; i < 4; i++) b.add(boxG(w, 0.08, d, x, Y + 0.1 + (h - 0.14) * i / 3, z), PAL.grey, 0); const X = w > d; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const o = (i - 1) * Math.max(w, d) * 0.3; b.add(X ? boxG(w * 0.2, h * 0.2, d, x + o, Y + h * (0.17 + j * 0.31), z) : boxG(w, h * 0.2, d * 0.2, x, Y + h * (0.17 + j * 0.31), z + o), PAL.seat[(i + j) % 3], 0); } continue; }
      if (k.mat === 'beam2') { b.add(boxG(w, h, d, x, y, z), 0xf5c13a, 0); continue; } if (k.mat === 'float') { pad(b, k, 0xf5c13a, PAL.coral); continue; }
      if (k.mat === 'lodgeHouse') { b.add(boxG(w, h, d, x, y, z), 0xf1f4f3, 0.01); if (k.y0 < 0.1 && h > 1) b.add(boxG(w + 0.05, 0.9, d + 0.05, x, 0.45, z), 0x2fa7c9, 0); continue; }
      if (k.mat === 'top' || k.mat === 'floor') { b.add(boxG(w, h, d, x, y, z), PAL.white, 0); b.add(boxG(w - 0.3, 0.02, d - 0.3, x, k.y1 + 0.005, z), 0xbfe0e4, 0); ceiling(b, k, 0xffffff, 5, 1.4); continue; }
      if (k.mat === 'parapet') { b.add(boxG(w, h, d, x, y, z), PAL.white, 0); b.add(boxG(w + 0.06, 0.12, d + 0.06, x, k.y1, z), PAL.lime, 0); continue; }
      if (k.mat.startsWith('block')) { pad(b, k, { blockA: PAL.coral, blockB: 0x2fa7c9, blockC: 0xf5c13a }[k.mat]); continue; }
      b.add(boxG(w, h, d, x, y, z), PAL.grey, 0);
    }
    lines(b); stand(b, 1); stand(b, -1); campus(b); for (const H of map.houses) if (H.mat === 'gym') { trims(b, H, { frame: PAL.dark, corner: PAL.coral, band: PAL.teal, lamp: PAL.lime }); } else trims(b, H, { frame: 0x3b5564, corner: PAL.white, band: 0x2fa7c9, lamp: PAL.lime, glass: 0xffffff });
    for (const s of [1, -1]) {
      // bandeiras na alameda e em cima do muro da arena
      for (const [x, z] of [[-90, -10.6], [-78, -10.6], [-60, -10.6], [-90, 10.6], [-74, 10.6], [-57, 10.6]]) { b.add(cylG(0.07, 0.09, 6.4, 6, x * s, 3.2, z * s), PAL.grey); b.add(boxG(1.2, 3, 0.06, (x + 0.7) * s, 4.7, z * s), PAL.seat[(Math.abs(x) / 2 | 0) % 3], 0); }
      for (let i = 0; i < 8; i++) { const z = i < 4 ? -32 + i * 3.3 : 21.6 + (i - 4) * 3.3; b.add(cylG(0.06, 0.06, 4, 6, -34.3 * s, 6, z * s), PAL.grey); b.add(boxG(0.06, 2, 1.1, -34.3 * s, 6.9, (z + 0.6) * s), PAL.seat[i % 3], 0); }
      // pórtico do portão grande da arena
      for (const z of [-6.4, 6.4]) b.add(boxG(1, 7, 0.8, -34.3 * s, 3.5, z * s), PAL.white, 0); b.add(boxG(1.2, 1.6, 13.6, -34.3 * s, 7, 0), PAL.dark, 0); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) b.lamp(boxG(0.06, 0.5, 1.5, (-34.3 + q * 0.62) * s, 7, (i - 2) * 2.3), [PAL.lime, 0x7fe9e0, 0xff8a68][i % 3]);
      // árvores do pátio, em canteiros
      for (const [x, z] of [[-96.6, -20], [-96.6, 26], [-90.6, -36], [-44.6, -26], [-44.4, 30], [-97, 37.6], [-23, 58.6], [-48.6, 58.8]]) { b.add(cylG(1.1, 1.2, 0.4, 10, x * s, 0.2, z * s), PAL.white, 0); tree(b, x * s, z * s, 1.35); }
      // torres de luz nos cantos
      for (const q of [-1, 1]) { const x = -104 * s, z = 64 * q; b.add(cylG(0.5, 0.9, 32, 8, x, 16, z), PAL.white); const a = Math.atan2(-x, -z); b.add(at(new THREE.BoxGeometry(6.4, 4, 0.7), x, 32.6, z, a), PAL.dark); for (let i = 0; i < 6; i++) b.lamp(at(new THREE.BoxGeometry(1.7, 1.4, 0.1).translate((i % 3 - 1) * 2, (i / 3 | 0) * 1.8 - 0.9, 0.4), x, 32.6, z, a), 0xfffbe8); }
    }
    b.scene.add(skyDome(b, SKY)); drift(b, { n: 60, box: [90, 10, 90], fall: 0.06, size: 18, color: '1.,1.,1.', alpha: 0.4 });
  },
};
