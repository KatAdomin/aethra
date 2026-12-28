// Centro de Treinamento: dia claro, quadra pintada, arquibancadas, painéis coloridos e torres de luz.
import * as THREE from '../../lib/three.module.min.js'; import { at, bar, boxG, cylG, span, canvasTexture, grain, skyDome, drift, NOISE } from './kit.js'; import { makeRng } from '../../../shared/math.js';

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

function floor(b, k) {
  b.tex('court', span(k.x0 - 90, k.x1 + 90, -0.6, -0.12, k.z0 - 110, k.z1 + 110), 8, 0x9fca86); b.tex('court', span(-40, 40, -0.1, 0, -26.5, 26.5), 6, 0x35b5ab); for (const s of [-1, 1]) b.tex('court', span(s > 0 ? 40 : -58, s > 0 ? 58 : -40, -0.1, 0, -32, 32), 6, 0x7f98a3);
  for (const s of [1, -1]) { const L = (x0, x1, z0, z1, c = PAL.line, y) => flat(b, ...(s > 0 ? [x0, x1, z0, z1] : [-x1, -x0, -z1, -z0]), c, y); L(-39.2, 0, -25.3, -25.1); L(-39.2, 0, 25.1, 25.3); L(-39.2, -39, -25.3, 25.3); L(-39, -31, -13, 13, 0xff8a68, 0.01); L(-31.1, -30.9, -13, 13); L(-39, -31, -13.1, -12.9); L(-39, -31, 12.9, 13.1); L(-0.1, 0.1, 9.6, 25); ring(b, 5.6, 5.8, PAL.line, 0.016, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI, -31 * s, 0); for (const z of [-19, 19]) for (let i = 0; i < 3; i++) arrow(b, (-37 + i * 1.3) * s, z, s, i === 2 ? PAL.lime : PAL.line); }
  ring(b, 0, 9.4, PAL.deep, 0.012); ring(b, 9.4, 9.65, PAL.line, 0.016); ring(b, 6.6, 6.8, PAL.lime, 0.017);
}
/** Arquibancada atrás do muro de cada lado comprido, com cobertura em vela. */
function stand(b, q) {
  const r = b.rnd; for (let i = 0; i < 7; i++) { const z = q * (27.6 + i * 1.5), y = 3 + i * 0.85; b.add(boxG(80, y, 1.5, 0, y / 2, z), i % 2 ? 0xdfe5e6 : 0xcfd7da, 0); for (let j = 0; j < 7; j++) { const x = -34.4 + j * 11.5; b.add(boxG(9.6, 0.42, 0.62, x, y + 0.22, z + q * 0.18), PAL.seat[(j + (i > 3 ? 1 : 0)) % 3], 0.02); b.add(boxG(9.6, 0.5, 0.14, x, y + 0.55, z + q * 0.52), PAL.seat[(j + (i > 3 ? 1 : 0)) % 3], 0.02); } }
  for (let j = 0; j < 8; j++) { const x = -39 + j * 11.14; b.add(bar([x, 0, q * 39.4], [x, 17, q * 39.4], 0.3, 8), PAL.white); b.add(bar([x, 17, q * 39.4], [x, 13.6, q * 28.4], 0.16, 6), PAL.white); b.add(bar([x, 10.5, q * 39.4], [x, 15.1, q * 33], 0.12, 6), PAL.white); if (j < 7) { const g = new THREE.PlaneGeometry(11.14, 11.4, 6, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 11.14 + 0.5, v = p.getY(i) / 11.4 + 0.5; p.setXYZ(i, x + u * 11.14, 13.7 + v * 3.3 - Math.sin(u * Math.PI) * 1.1, q * (28.4 + v * 11)); } b.add(g.clone(), j % 2 ? PAL.white : 0xe3f0ee, 0.01); const back = g; back.index.array.reverse(); b.add(back, j % 2 ? PAL.white : 0xe3f0ee, 0.01); } }
  for (const x of [-22, 22]) { b.add(boxG(13.4, 6.8, 0.6, x, 13.6, q * 27.7), PAL.dark); const g = new THREE.PlaneGeometry(12.6, 6); b.mesh(at(g, x, 13.6, q * 27.36, q > 0 ? Math.PI : 0), 'board'); for (const e of [-5, 5]) b.add(bar([x + e, 3, q * 27.9], [x + e, 10.4, q * 27.9], 0.16, 6), PAL.grey); }
}
const tree = (b, x, z, k) => { b.add(cylG(0.2 * k, 0.32 * k, 3 * k, 6, x, 1.4 * k, z), PAL.trunk); for (let i = 0; i < 3; i++) b.add(at(new THREE.IcosahedronGeometry((1.8 - i * 0.35) * k, 0), x + (b.rnd() - 0.5) * k, (3.4 + i * 1.3) * k, z + (b.rnd() - 0.5) * k), i % 2 ? PAL.leaf : PAL.leafD, 0.08); };
/** Fora da arena: árvores, pavilhões e morros. */
function campus(b) {
  const r = b.rnd; for (let i = 0; i < 70; i++) { const a = r() * 6.283, R = 72 + r() * 50, x = Math.cos(a) * R * 1.15, z = Math.sin(a) * R; if (Math.abs(z) < 44 && Math.abs(x) < 66) continue; tree(b, x, z, 1.4 + r()); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3, x = Math.cos(a) * 122, z = Math.sin(a) * 112, w = 24 + r() * 14, h = 9 + r() * 12; b.add(boxG(w, h, 16, x, h / 2, z), PAL.white, 0.01); for (let k = 1; k < h / 3; k++) b.add(boxG(w + 0.2, 1.3, 16.2, x, k * 3, z), 0x6fb4c9, 0.02); b.add(boxG(w + 2, 0.6, 18, x, h + 0.3, z), i % 2 ? PAL.teal : PAL.coral); }
  for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283, R = 200 + r() * 30, k = 34 + r() * 34; b.add(at(new THREE.IcosahedronGeometry(k, 1).scale(1.7, 0.75, 1), Math.cos(a) * R, -6, Math.sin(a) * R, r() * 3), i % 2 ? 0x7fb58f : 0x6aa58c, 0.03); }
}

export default {
  fog: [0xc4e6f0, 90, 290], hemi: [0xf2fbff, 0x9fc4b4, 1.9], sun: [0xfff3d6, 2.6, [-20, 34, 18]], door: 0.24, shine: { court: 0.2 }, floor: ['court'], glow: 0.1, textures: { court, board: () => ({ map: board(), basic: true }) },
  build(b, map) {
    let n = 0; for (const k of map.solids) {
      const w = k.x1 - k.x0, h = k.y1 - k.y0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2, z = (k.z0 + k.z1) / 2, s = x > 0 ? -1 : 1; n++;
      if (k.mat === 'clip') continue; if (k.mat === 'court') { floor(b, k); continue; }
      if (k.mat === 'podium') { b.add(cylG(k.r, k.r + 0.1, k.y1, 36, 0, k.y1 / 2, 0), PAL.white, 0); b.lamp(cylG(k.r + 0.09, k.r + 0.11, 0.09, 36, 0, 0.12, 0), PAL.lime); ring(b, 2.5, 2.8, PAL.teal, k.y1 + 0.012); ring(b, 0, 1.1, PAL.coral, k.y1 + 0.012); continue; }
      if (k.mat === 'bollard') { b.add(cylG(k.r, k.r, k.y1 - 0.02, 16, k.x, k.y1 / 2 - 0.01, k.z), PAL.white, 0); for (const [Y, c] of [[0.5, PAL.coral], [1.6, PAL.teal], [2.7, PAL.coral]]) b.add(cylG(k.r + 0.03, k.r + 0.03, 0.5, 16, k.x, Y, k.z), c, 0); b.lamp(cylG(k.r * 0.8, k.r * 0.8, 0.12, 16, k.x, k.y1 + 0.06, k.z), PAL.lime); continue; }
      if (k.t === 'r') { const L = Math.hypot(w, k.y1), a = Math.atan2(k.y1, w) * k.up, sh = new THREE.Shape([[0, 0], [w, 0], [w, k.y1]].map(([p, q]) => new THREE.Vector2(k.up > 0 ? p : w - p, q))), e = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); e.translate(k.x0, 0, k.z0); b.add(e, 0xdfe6e8, 0); for (let i = 1; i < 9; i++) { const t = new THREE.BoxGeometry(0.16, 0.03, d - 0.5); t.rotateZ(a); const u = i / 9; t.translate(k.up > 0 ? k.x0 + u * w : k.x1 - u * w, k.y1 * u + 0.01, z); b.add(t, PAL.teal, 0); } for (const q of [-1, 1]) { const t = new THREE.BoxGeometry(L, 0.1, 0.16); t.rotateZ(a); t.translate(x, k.y1 / 2 + 0.02, z + q * (d / 2 - 0.08)); b.add(t, PAL.lime, 0); } continue; }
      if (k.mat === 'deck') { b.add(boxG(w, h, d, x, y, z), PAL.white, 0); b.add(boxG(w - 0.5, 0.02, d - 0.5, x, k.y1 + 0.005, z), 0xff8a68, 0); b.add(boxG(w + 0.06, 0.12, d + 0.06, x, k.y1 - 0.1, z), PAL.lime, 0); b.lamp(boxG(w - 2, 0.05, 0.3, x, k.y0 - 0.02, z), 0xffffff); for (const e of [-6, 0, 6]) flat(b, e - 1.3, e + 1.3, z - 1.3, z + 1.3, PAL.white, k.y1 + 0.02); continue; }
      if (k.mat === 'post') { b.add(cylG(0.25, 0.25, h, 10, x, y, z), PAL.dark); continue; }
      if (k.mat === 'lodge') { const thin = w < 1; b.add(boxG(w, h, d, x, y, z), thin ? PAL.white : 0xe8edee, 0.01); b.add(boxG(w + 0.08, 0.5, d + 0.08, x, 0.25, z), PAL.dark); if (!thin) { b.add(boxG(w + 0.6, 0.4, d + 0.6, x, k.y1 + 0.1, z), PAL.teal); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.add(boxG(0.1, 2.2, d / 5, x + e * w / 2, 2.7, k.z0 + d * (i + 0.5) / 4), 0x6fb4c9); } else b.add(boxG(w + 0.06, 0.34, d + 0.02, x, 1.5, z), PAL.coral, 0); continue; }
      if (k.mat === 'rim') { const q = z > 0 ? -1 : 1, f = z + q * d / 2; b.add(boxG(w, h, 0.5, x, y, f - q * 0.25), PAL.white, 0); b.add(boxG(w, 0.6, 0.06, x, 0.3, f + q * 0.03), PAL.dark, 0); b.add(boxG(w, 0.3, 0.08, x, 2.75, f + q * 0.03), PAL.lime, 0); for (let i = 0; i < 5; i++) { const c = [PAL.coral, PAL.teal][i % 2]; b.add(boxG(4.6, 1.3, 0.06, k.x0 + 4 + i * 8, 1.65, f + q * 0.03), c, 0); for (let j = 0; j < 3; j++) { const g = new THREE.BoxGeometry(0.22, 1, 0.08); g.rotateZ(-0.5); g.translate(k.x0 + 3 + i * 8 + j, 1.65, f + q * 0.05); b.add(g, PAL.white, 0); } } continue; }
      if (k.mat === 'tower') { b.add(boxG(w, h, d, x, y, z), PAL.white, 0); for (const e of [-1, 1]) { b.add(boxG(w - 1, 1.2, 0.06, x, 1.15, z + e * (d / 2 + 0.01)), PAL.teal, 0); b.add(boxG(0.06, 1.2, d - 1, x + e * (w / 2 + 0.01), 1.15, z), PAL.teal, 0); } b.add(boxG(w - 0.6, 0.02, d - 0.6, x, k.y1 + 0.006, z), 0xff8a68, 0); b.add(boxG(w + 0.05, 0.14, d + 0.05, x, k.y1 - 0.09, z), PAL.lime, 0); continue; }
      if (k.mat === 'guard') { b.add(boxG(w * 0.5, h, d, x, y, z), 0x9fd8dc, 0); b.add(boxG(w, 0.12, d, x, k.y1 - 0.06, z), PAL.white, 0); continue; }
      if (k.mat === 'panel') { b.add(boxG(w, h - 0.04, d, x, y - 0.02, z), PAL.coral, 0.01); b.add(boxG(w + 0.08, 0.3, d + 0.08, x, 0.15, z), PAL.dark, 0); b.add(boxG(w + 0.08, 0.14, d + 0.08, x, k.y1 - 0.07, z), PAL.white, 0); for (const e of [-1, 1]) { const g = new THREE.CircleGeometry(0.8, 28), i = new THREE.CircleGeometry(0.4, 24); for (const [o, c, u] of [[g, PAL.white, 0.012], [i, PAL.dark, 0.02]]) b.add(at(o, x + e * (w / 2 + u), 1.35, z, e * Math.PI / 2), c, 0); } continue; }
      if (k.mat === 'hurdle') { const lx = w > d; b.add(boxG(lx ? w : w * 0.5, 0.42, lx ? d * 0.5 : d, x, k.y1 - 0.21, z), PAL.lime, 0); b.add(boxG(lx ? w : w * 0.36, h - 0.4, lx ? d * 0.36 : d, x, (h - 0.4) / 2, z), 0xe8edee, 0); for (const e of [-1, 1]) b.add(boxG(lx ? 0.24 : w + 0.02, h + 0.02, lx ? d + 0.02 : 0.24, x + (lx ? e * (w / 2 - 0.12) : 0), h / 2, z + (lx ? 0 : e * (d / 2 - 0.12))), PAL.dark, 0); b.add(boxG(w, 0.12, d, x, 0.06, z), PAL.dark, 0); continue; }
      if (k.mat.startsWith('block')) pad(b, k, { blockA: PAL.coral, blockB: 0x2fa7c9, blockC: 0xf5c13a }[k.mat]);
    }
    stand(b, 1); stand(b, -1); campus(b);
    for (const s of [1, -1]) {
      // vestiário: cobertura leve, luzes e bandeiras
      b.add(boxG(17, 0.3, 21.4, -48.6 * s, 5.3, 0), PAL.white); b.add(boxG(1, 0.8, 20.6, -40.4 * s, 5, 0), PAL.teal); b.lamp(boxG(0.05, 0.16, 20, -39.88 * s, 5, 0), PAL.lime); b.lamp(boxG(0.4, 0.06, 16, -52.8 * s, 5.12, 0), 0xffffff);
      for (let i = 0; i < 6; i++) { const z = (i < 3 ? -28 + i * 6 : 16 + (i - 3) * 6) * s, x = -42 * s; b.add(cylG(0.08, 0.1, 8, 6, x, 9.9, z), PAL.grey); b.add(boxG(0.06, 3.6, 1.3, x, 11.6, z + 0.72), PAL.seat[i % 3], 0); }
      // torres de luz nos cantos
      for (const q of [-1, 1]) { const x = -44 * s, z = 38 * q; b.add(cylG(0.4, 0.7, 27, 8, x, 13.5, z), PAL.white); const g = boxG(5.4, 3.4, 0.6, 0, 0, 0); b.add(at(g, x, 27.6, z, Math.atan2(-x, -z)), PAL.dark); for (let i = 0; i < 6; i++) { const l = new THREE.BoxGeometry(1.4, 1.2, 0.1).translate((i % 3 - 1) * 1.7, (i / 3 | 0) * 1.5 - 0.75, 0.34); b.lamp(at(l, x, 27.6, z, Math.atan2(-x, -z)), 0xfffbe8); } }
    }
    b.scene.add(skyDome(b, SKY)); drift(b, { n: 60, box: [90, 10, 50], fall: 0.06, size: 18, color: '1.,1.,1.', alpha: 0.4 });
  },
};
