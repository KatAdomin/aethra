// Complexo Industrial: manhã encoberta, chapa ondulada, passarelas de grade, contêineres e uma refinaria no horizonte.
import * as THREE from '../../lib/three.module.min.js'; import { at, bar, boxG, ceiling, cylG, span, canvasTexture, grain, railing, skyDome, drift, steps, tilt, trims, NOISE } from './kit.js'; import { makeRng } from '../../../shared/math.js';

const PAL = { steel: 0x5d6b73, dark: 0x2c343a, beam: 0xc9772e, hazard: 0xf0b323, pipe: 0x9fb0b3, pipeR: 0xb4513a, tank: 0xd9d6c8, rust: 0x8d5238, white: 0xe8e6dc, rubber: 0x1f2428, glow: 0xffe3a8, wood: 0xa9825a };
const BOX = [0xb8482f, 0x2f6f86, 0xc98f2c, 0x567a4a, 0x8a4a5c];

// ---- texturas
const concrete = () => canvasTexture(512, x => { const r = makeRng(6); x.fillStyle = '#a7a69c'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 26; i++) { const X = r() * 512, Y = r() * 512, R = 20 + r() * 80, g = x.createRadialGradient(X, Y, 2, X, Y, R); g.addColorStop(0, 'rgba(70,62,54,.2)'); g.addColorStop(1, 'rgba(70,62,54,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R); } grain(x, 512, r, 3000, 0.06, 4); x.strokeStyle = 'rgba(70,68,62,.6)'; x.lineWidth = 3; x.strokeRect(0, 0, 512, 512); x.lineWidth = 1.5; for (let i = 0; i < 3; i++) { let a = r() * 512, c = r() * 300, t = r() * 6.28; x.beginPath(); x.moveTo(a, c); for (let k = 0; k < 9; k++) { t += (r() - 0.5) * 1.1; x.lineTo(a += Math.cos(t) * 24, c += Math.sin(t) * 24); } x.stroke(); } });
/** Chapa ondulada: nervuras em pé, com ferrugem escorrida. */
const sheet = (base, rust) => () => canvasTexture(512, x => { const r = makeRng(14); x.fillStyle = base; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 32; i++) { const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(0.45, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(i * 16, 0, 16, 512); } if (rust) for (let i = 0; i < 34; i++) { const X = r() * 512, Y = r() * 512, L = 40 + r() * 150, g = x.createLinearGradient(0, Y, 0, Y + L); g.addColorStop(0, 'rgba(128,62,30,0)'); g.addColorStop(0.18, 'rgba(128,62,30,.42)'); g.addColorStop(1, 'rgba(128,62,30,0)'); x.fillStyle = g; x.fillRect(X, Y, 5 + r() * 16, L); } x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 508, 512, 4); for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(30,34,38,.6)'; x.fillRect(i * 32 + 6, 498, 4, 4); } });
/** Piso de grade: dá para ver através. */
const grate = () => ({ cut: true, map: canvasTexture(256, x => { x.clearRect(0, 0, 256, 256); x.strokeStyle = '#8f9a9c'; x.lineWidth = 9; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 256); x.stroke(); } x.strokeStyle = '#a9b4b4'; x.lineWidth = 12; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke(); } }) });
const stripes = () => canvasTexture(128, x => { x.fillStyle = '#f0b323'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#262b30'; for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 64, 128); x.lineTo(i * 64 + 32, 128); x.lineTo(i * 64 + 160, 0); x.lineTo(i * 64 + 128, 0); x.fill(); } });
const SKY = `${NOISE}vec3 sky(vec3 v){float y=v.y;vec3 c=mix(vec3(.93,.80,.62),vec3(.63,.72,.74),smoothstep(-.02,.30,y));c=mix(c,vec3(.40,.53,.62),smoothstep(.25,.95,y));if(y>.0){vec2 p=v.xz/(y+.14);float k=n(p*.9)*.5+n(p*2.1)*.3+n(p*4.7)*.2;c=mix(c,vec3(.86,.84,.78),smoothstep(.42,.8,k)*.75*smoothstep(0.,.14,y));c=mix(c,vec3(.46,.54,.58),smoothstep(.62,.9,k)*.5*smoothstep(0.,.2,y));}
float s=max(dot(v,normalize(vec3(.8,.35,.5))),0.);c+=vec3(1.,.8,.5)*(pow(s,8.)*.3+pow(s,300.)*.8);return c;}`;

// ---- peças
const frame = (b, x0, x1, y, z0, z1, c = PAL.steel) => { b.add(span(x0, x1, y - 0.3, y - 0.02, z0, z0 + 0.14), c); b.add(span(x0, x1, y - 0.3, y - 0.02, z1 - 0.14, z1), c); b.add(span(x0, x0 + 0.14, y - 0.3, y - 0.02, z0, z1), c); b.add(span(x1 - 0.14, x1, y - 0.3, y - 0.02, z0, z1), c); };
/** Passarela: grade no piso, estrutura embaixo e faixa amarela nas beiradas compridas. */
function deck(b, k) {
  const w = k.x1 - k.x0, d = k.z1 - k.z0, X = w > d, L = X ? w : d, x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2; b.tex('grate', new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, k.y1 + 0.005, z), 2); frame(b, k.x0, k.x1, k.y1, k.z0, k.z1);
  const n = Math.max(1, Math.round(L / 2.6)); for (let i = 1; i < n; i++) { const o = (i / n - 0.5) * L; b.add(X ? boxG(0.12, 0.23, d, x + o, k.y1 - 0.15, z) : boxG(w, 0.23, 0.12, x, k.y1 - 0.15, z + o), PAL.steel); }
  for (const q of [-1, 1]) b.add(X ? boxG(w, 0.1, 0.09, x, k.y1 + 0.03, z + q * (d / 2 - 0.05)) : boxG(0.09, 0.1, d, x + q * (w / 2 - 0.05), k.y1 + 0.03, z), PAL.hazard, 0);
}
/** Rampa de grade com longarinas amarelas, travessas e pés. */
function slope(b, k) {
  const X = k.axis === 'x', L = X ? k.x1 - k.x0 : k.z1 - k.z0, W = X ? k.z1 - k.z0 : k.x1 - k.x0, H = k.y1 - k.y0, l = Math.hypot(L, H); b.tex('grate', tilt(k, new THREE.PlaneGeometry(l, W).rotateX(-Math.PI / 2), 0.01), 2);
  for (const q of [-1, 1]) b.add(tilt(k, new THREE.BoxGeometry(l, 0.32, 0.12), -0.12, q * (W / 2 - 0.06)), PAL.hazard, 0); const N = Math.round(l * 1.3); for (let i = 1; i < N; i++) b.add(tilt(k, new THREE.BoxGeometry(0.1, 0.05, W - 0.2).translate((i / N - 0.5) * l, 0, 0), 0.035), PAL.pipe, 0);
  for (const u of [0.45, 0.8]) for (const q of [-1, 1]) { const o = (u - 0.5) * L * k.up, h = H * u - 0.2, y = k.y0 + h / 2; b.add(X ? boxG(0.16, h, 0.16, (k.x0 + k.x1) / 2 + o, y, (k.z0 + k.z1) / 2 + q * (W / 2 - 0.1)) : boxG(0.16, h, 0.16, (k.x0 + k.x1) / 2 + q * (W / 2 - 0.1), y, (k.z0 + k.z1) / 2 + o), PAL.steel); }
}
function container(b, k, c) {
  const w = k.x1 - k.x0, h = k.y1 - k.y0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2, y = k.y0; b.tex('rib', span(k.x0 + 0.05, k.x1 - 0.05, y + 0.06, k.y1 - 0.05, k.z0 + 0.05, k.z1 - 0.05), 4.2, c);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(boxG(0.2, h, 0.2, x + sx * (w / 2 - 0.1), y + h / 2, z + sz * (d / 2 - 0.1)), c); for (const yy of [y + 0.1, k.y1 - 0.09]) { for (const sz of [-1, 1]) b.add(boxG(w, 0.18, 0.16, x, yy, z + sz * (d / 2 - 0.08)), c); for (const sx of [-1, 1]) b.add(boxG(0.16, 0.18, d, x + sx * (w / 2 - 0.08), yy, z), c); }
  const lx = w > d; for (const q of [-0.3, -0.1, 0.1, 0.3]) for (const s of [-1, 1]) b.add(lx ? boxG(0.07, h - 0.4, 0.07, x + s * (w / 2), y + h / 2, z + q * d) : boxG(0.07, h - 0.4, 0.07, x + q * w, y + h / 2, z + s * (d / 2)), PAL.white);
  for (const s of [-1, 1]) b.add(lx ? boxG(1.5, 0.7, 0.03, x + w * 0.28 * s, y + h * 0.66, z + s * (d / 2 - 0.02)) : boxG(0.03, 0.7, 1.3, x + s * (w / 2 - 0.02), y + h * 0.66, z + d * 0.2 * s), PAL.white, 0);
}
function crates(b, k) { const w = k.x1 - k.x0, h = k.y1 - k.y0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2, z = (k.z0 + k.z1) / 2; b.add(boxG(w - 0.08, h - 0.06, d - 0.08, x, y, z), PAL.wood, 0.06); for (const q of [-1, 0, 1]) { b.add(boxG(w, 0.13, d, x, y + q * (h / 2 - 0.07), z), 0x7d5c3c); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(boxG(0.14, h, 0.14, x + sx * (w / 2 - 0.07), y, z + sz * (d / 2 - 0.07)), 0x7d5c3c); }
const pipe = (b, pts, r, c) => { for (let i = 1; i < pts.length; i++) { b.add(bar(pts[i - 1], pts[i], r, 8), c, 0.02); if (i < pts.length - 1) b.add(at(new THREE.SphereGeometry(r * 1.25, 8, 6), ...pts[i]), c); } };
const mark = (b, x0, x1, z0, z1, c = 0xe9dfbf) => b.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.02, (z0 + z1) / 2), c, 0);

/** Usina: treliças, luzes, janelas altas, ponte rolante, tubos e o que sobe acima do telhado. */
function plant(b) {
  for (let x = -25; x <= 25; x += 10) { b.add(boxG(0.34, 0.36, 48.6, x, 12.75, 0), PAL.beam); b.add(boxG(0.26, 0.26, 48.6, x, 11.2, 0), PAL.beam); for (let i = 0; i < 12; i++) { const z = -24.3 + i * 4.05; b.add(bar([x, i % 2 ? 11.2 : 12.75, z], [x, i % 2 ? 12.75 : 11.2, z + 4.05], 0.09, 4), PAL.beam, 0); } for (const s of [-1, 1]) b.add(boxG(0.4, 13, 0.3, x, 6.5, 24.3 * s), PAL.beam); }
  for (const x of [-20, -10, 10, 20]) for (const z of [-14, 0, 14]) { b.add(bar([x, 11.2, z], [x, 10.6, z], 0.03, 4), PAL.dark); b.add(cylG(0.24, 0.8, 0.5, 10, x, 10.4, z), PAL.dark); b.lamp(cylG(0.66, 0.66, 0.05, 10, x, 10.14, z), PAL.glow); }
  for (const x of [-20, -7, 7, 20]) { b.lamp(boxG(3, 0.06, 40, x, 12.97, 0), 0xf6f1dc); b.lamp(boxG(3, 0.06, 40, x, 13.54, 0), 0xc7d6d8); }
  b.add(boxG(50, 0.7, 0.8, 0, 10.9, -9), PAL.hazard); b.add(boxG(1.6, 0.6, 1.3, 14, 10.4, -9), PAL.dark); b.add(bar([14, 10.2, -9], [14, 6.4, -9], 0.05, 4), PAL.dark); b.add(at(new THREE.TorusGeometry(0.34, 0.1, 6, 12, 4.6), 14, 6.1, -9), PAL.steel);
  for (const s of [-1, 1]) {
    // portões, portas laterais e janelas altas
    for (const z of [-6.3, 6.3]) { b.tex('stripes', boxG(0.74, 0.4, 8.8, -29.7 * s, 6.15, z * s), 1.2); for (const q of [-4.3, 4.3]) b.tex('stripes', boxG(0.78, 6, 0.3, -29.7 * s, 3, (z + q) * s), 1.2); b.add(boxG(1, 1, 8.8, -29.9 * s, 6.9, z * s), PAL.dark); b.lamp(boxG(0.3, 0.2, 1.4, -30.5 * s, 6.5, z * s), PAL.glow); }
    b.tex('stripes', boxG(6.6, 0.3, 0.74, -17 * s, 3.7, -24.7 * s), 1.2); b.tex('stripes', boxG(0.74, 0.24, 3.8, -29.7 * s, 7.06, 15.4 * s), 1.2); b.tex('stripes', boxG(6.2, 0.24, 0.74, 0, 7.06, -24.7 * s), 1.2);
    for (let i = 0; i < 8; i++) { const x = -25.5 + i * 7.3; if (Math.abs(x) < 4) continue; b.lamp(boxG(5, 1.6, 0.66, x, 9.6, -24.7 * s), 0xa9ccd2); for (const q of [-0.25, 0, 0.25]) b.add(boxG(0.1, 1.7, 0.72, x + q * 5, 9.6, -24.7 * s), PAL.dark, 0); b.add(boxG(5.2, 0.14, 0.76, x, 9.6, -24.7 * s), PAL.dark, 0); }
    for (let i = 0; i < 5; i++) { const z = -19 + i * 9.5; b.lamp(boxG(0.66, 1.6, 5.6, -29.7 * s, 9.6, z), 0xa9ccd2); for (const q of [-0.25, 0, 0.25]) b.add(boxG(0.72, 1.7, 0.1, -29.7 * s, 9.6, z + q * 5.6), PAL.dark, 0); b.add(boxG(0.76, 0.14, 5.8, -29.7 * s, 9.6, z), PAL.dark, 0); }
    pipe(b, [[-22 * s, 7, -14 * s], [-22 * s, 9, -14 * s], [-22 * s, 9, -23.6 * s], [6 * s, 9, -23.6 * s]], 0.26, PAL.pipe); pipe(b, [[-25.4 * s, 6, 11 * s], [-25.4 * s, 8.4, 11 * s], [-29 * s, 8.4, 11 * s], [-29 * s, 8.4, -20 * s]], 0.16, PAL.pipeR); pipe(b, [[-28 * s, 11.4, 23.9 * s], [28 * s, 11.4, 23.9 * s]], 0.24, PAL.pipe);
    for (const [x, z, h] of [[-22, -14, 15], [-14, 15, 11]]) { b.add(cylG(1.1, 1.4, h, 14, x * s, 13.5 + h / 2, z * s), 0xb7aa98); for (const q of [0.78, 0.92]) b.add(cylG(1.36 - q * 0.2, 1.4 - q * 0.2, 1.1, 14, x * s, 13.5 + h * q, z * s), 0xb4513a); for (let k = 0; k < 5; k++) b.add(at(new THREE.IcosahedronGeometry(1.1 + k * 0.6, 1), (x + k * 1.9) * s, 14.6 + h + k * 1.7, (z + k * 0.5) * s), 0xe4ded0, 0.02); }
    for (const x of [-6, 4]) { b.add(boxG(4, 1.8, 3, x * s, 14.4, 18 * s), PAL.steel); b.add(cylG(1.1, 1.1, 0.3, 12, x * s, 15.4, 18 * s), PAL.dark); }
  }
}
function tank(b, k) {
  const H = k.y1; b.add(cylG(k.r, k.r, H, 28, k.x, H / 2, k.z), PAL.tank, 0.015); for (const u of [0.03, 0.34, 0.65, 0.96]) b.add(cylG(k.r + 0.09, k.r + 0.09, 0.24, 28, k.x, H * u, k.z), PAL.steel); b.add(cylG(0.5, k.r + 0.1, 1.1, 28, k.x, H + 0.55, k.z), PAL.steel); b.add(cylG(k.r + 0.035, k.r + 0.035, 1.3, 28, k.x, H / 2, k.z), PAL.beam);
  const s = Math.sign(k.x); for (const z of [-0.3, 0.3]) b.add(boxG(0.08, H - 1.6, 0.08, k.x + s * (k.r + 0.12), H / 2 + 0.6, k.z + z), PAL.dark); for (let i = 0; i < (H - 1.6) * 2; i++) b.add(boxG(0.06, 0.06, 0.6, k.x + s * (k.r + 0.12), 1.6 + i * 0.5, k.z), PAL.dark);
}
/** Refinaria ao longe: torres, esferas, chaminés com fumaça e guindastes. */
function horizon(b) {
  const r = b.rnd, F = [0x8f9c9e, 0x7f8f95, 0xa39a88]; for (let i = 0; i < 46; i++) {
    const a = i / 46 * 6.283 + r() * 0.1, R = 1 + r() * 0.7, x = Math.cos(a) * 160 * R, z = Math.sin(a) * 108 * R, c = F[i % 3], h = 16 + r() * 28;
    if (i % 5 === 0) { b.add(cylG(1.4, 2.4, h + 26, 12, x, (h + 26) / 2, z), 0xb7aa98); for (const q of [0.82, 0.94]) b.add(cylG(1.72 - q * 0.2, 1.8 - q * 0.2, 2.4, 12, x, (h + 26) * q, z), 0xb4513a); for (let k = 0; k < 6; k++) b.add(at(new THREE.IcosahedronGeometry(2 + k * 0.9, 1), x + k * 3.4, h + 28 + k * 2.6, z + k * 0.8), 0xe4ded0, 0.02); }
    else if (i % 5 === 1) { for (let k = 0; k < 3; k++) { b.add(cylG(3.2 - k * 0.4, 3.2 - k * 0.4, h, 12, x + k * 7.4, h / 2, z), c); for (let q = 1; q < 5; q++) b.add(cylG(3.7 - k * 0.4, 3.7 - k * 0.4, 0.4, 12, x + k * 7.4, h * q / 5, z), PAL.steel); } }
    else if (i % 5 === 2) { b.add(at(new THREE.SphereGeometry(7, 14, 10), x, 11, z), PAL.tank); for (let k = 0; k < 6; k++) b.add(bar([x + Math.cos(k) * 6.4, 0, z + Math.sin(k) * 6.4], [x + Math.cos(k) * 6, 11, z + Math.sin(k) * 6], 0.35, 5), PAL.steel); }
    else if (i % 5 === 3) { b.tex('sheet', boxG(26, h * 0.6, 16, x, h * 0.3, z), 12, 0xb9c4c4); b.add(boxG(27, 0.8, 17, x, h * 0.6, z), PAL.rust); }
    else { const H = 40 + r() * 12; for (const [p, q] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) b.add(bar([x + p, 0, z + q], [x + p, H, z + q], 0.25, 4), PAL.hazard); for (let k = 0; k < 9; k++) b.add(bar([x - 1, k * H / 9, z], [x + 1, (k + 1) * H / 9, z], 0.18, 4), PAL.hazard); b.add(boxG(44, 1.2, 1.4, x + 12, H + 0.6, z), PAL.hazard); b.add(boxG(5, 3, 3, x - 9, H - 0.8, z), PAL.dark); b.add(bar([x + 24, H, z], [x + 24, H - 16, z], 0.12, 4), PAL.dark); }
  }
}

export default {
  fog: [0xd6c6a6, 90, 340], hemi: [0xdbe6ea, 0x8f7f6a, 2.1], sun: [0xffe2b0, 2.3, [30, 32, 20]], door: 0.2, shine: { concrete: 0.1, sheet: 0.12, rib: 0.16, grate: 0.2 }, floor: ['concrete'], from: [0, 24, 0], glow: 0.26, textures: { concrete, sheet: sheet('#8fa0a0', true), rib: sheet('#d9d9d4', true), grate, stripes },
  build(b, map) {
    let n = 0; for (const k of map.solids) {
      if (k.mat === 'clip') continue; const s = (k.t === 'c' ? k.x : k.x0 + k.x1) > 0 ? -1 : 1, h = k.y1 - k.y0, y = (k.y0 + k.y1) / 2; n++;
      if (k.mat === 'tank') { tank(b, k); continue; }
      if (k.mat === 'boiler') { b.add(cylG(k.r, k.r, h - 0.8, 20, k.x, h / 2 + 0.1, k.z), 0x4f7f78, 0.02); b.add(cylG(k.r * 0.4, k.r, 0.7, 20, k.x, k.y1 - 0.2, k.z), 0x3f7168); b.add(cylG(k.r + 0.1, k.r + 0.1, 0.5, 20, k.x, 0.25, k.z), PAL.dark); for (const u of [0.3, 0.7]) b.add(cylG(k.r + 0.05, k.r + 0.05, 0.16, 20, k.x, h * u, k.z), PAL.hazard, 0); b.lamp(cylG(k.r + 0.03, k.r + 0.03, 0.2, 20, k.x, h * 0.5, k.z), 0xff9a4a); continue; }
      const w = k.x1 - k.x0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2;
      if (k.mat === 'concrete') { b.tex('concrete', span(k.x0 <= -124 ? k.x0 - 110 : k.x0, k.x1 >= 124 ? k.x1 + 110 : k.x1, k.y0, k.y1, k.z0 <= -68 ? k.z0 - 110 : k.z0, k.z1 >= 68 ? k.z1 + 110 : k.z1), 8); if (k.y0 > -1) ceiling(b, k, PAL.glow, 6, 1.4); continue; }
      if (k.mat === 'canal') { b.tex('concrete', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 8, 0x9aa39c); const X = w > d; b.add(new THREE.PlaneGeometry(X ? w : Math.min(1.4, w * 0.3), X ? Math.min(1.8, d * 0.3) : d).rotateX(-Math.PI / 2).translate(x, k.y1 + 0.012, z), 0x5f8f8c, 0.03); continue; }
      if (k.mat === 'roof') { b.tex('sheet', span(k.x0 - 0.4, k.x1 + 0.4, k.y0, k.y1, k.z0 - 0.4, k.z1 + 0.4), 6, 0x8f7a6c); continue; } if (k.mat === 'grate') { deck(b, k); continue; }
      if (k.t === 'r') { if (k.mat === 'steps') steps(b, k, 0x9b978a, 0xb7b2a4, k.y0 < 0 ? PAL.hazard : PAL.dark); else slope(b, k); continue; }
      if (k.mat === 'sheet') { b.tex('sheet', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 5); if (k.y0 < 0.1) b.add(boxG(w + 0.06, 0.5, d + 0.06, x, 0.25, z), PAL.dark); continue; }
      if (k.mat === 'sheetHouse') { b.tex('sheet', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 5, 0xe0a27c); if (k.y0 < 0.1 && h > 1.5) b.add(boxG(w + 0.06, 0.4, d + 0.06, x, 0.2, z), PAL.dark); continue; }
      if (k.mat === 'office') { b.add(boxG(w, h, d, x, y, z), 0xd8d3c4, 0.02); if (k.y0 < 0.1 && h > 1.5) b.add(boxG(w + 0.05, 0.9, d + 0.05, x, 0.45, z), 0x2f6f86); continue; }
      if (k.mat === 'shed') { b.tex('sheet', span(k.x0, k.x1, 0, k.y1, k.z0, k.z1), 6, [0xd7a184, 0xa9c0c2, 0xd8cfae][n % 3]); b.add(boxG(w + 0.5, 0.35, d + 0.5, x, k.y1 + 0.15, z), PAL.dark); b.add(boxG(w * 0.5, 1.2, d * 0.4, x, k.y1 + 0.9, z), PAL.steel); const m = Math.floor(d / 6), X = s > 0 ? k.x1 : k.x0; for (let i = 0; i < m; i++) { const Z = k.z0 + d * (i + 0.5) / m; if (d < 30) continue; b.lamp(boxG(0.08, 1.1, 2.6, X, 6, Z), 0xbfd6d6); b.add(boxG(0.14, 0.1, 2.8, X, 6, Z), PAL.dark, 0); if (i % 3 === 1) { b.add(boxG(0.16, 3.4, 3.4, X, 1.7, Z), 0x6b7a80); for (let q = 0; q < 6; q++) b.add(boxG(0.2, 0.06, 3.4, X, 0.5 + q * 0.55, Z), PAL.dark, 0); b.tex('stripes', boxG(0.24, 0.3, 3.8, X, 3.5, Z), 1.2); } } continue; }
      if (k.mat === 'fence') { const q = z > 0 ? -1 : 1, face = z + q * d / 2; b.tex('sheet', span(k.x0, k.x1, 0, k.y1, k.z0, k.z1), 6, q * s > 0 ? 0xa9b7ae : 0xc2b39a); b.add(boxG(w, 0.7, 0.16, x, 0.35, face + q * 0.05), PAL.dark); for (let X = k.x0 + 1.5; X < k.x1; X += 5) b.add(boxG(0.34, k.y1 + 0.4, 0.26, X, k.y1 / 2 + 0.2, face + q * 0.1), PAL.steel); for (const [Y, R, c] of [[6.7, 0.24, PAL.pipe], [6.1, 0.13, PAL.pipeR], [7.2, 0.1, PAL.hazard]]) pipe(b, [[k.x0, Y, face + q * 0.45], [k.x1, Y, face + q * 0.45]], R, c); for (let X = k.x0 + 6; X < k.x1; X += 12) { b.add(boxG(0.8, 0.3, 0.5, X, 4.9, face + q * 0.3), PAL.dark); b.lamp(boxG(0.7, 0.05, 0.4, X, 4.73, face + q * 0.32), PAL.glow); } continue; }
      if (k.mat === 'container' || k.mat === 'container2') { container(b, k, BOX[(n * 2 + (k.mat === 'container2' ? 1 : 0) + (s > 0 ? 0 : 1)) % BOX.length]); continue; } if (k.mat === 'crate') { crates(b, k); continue; }
      if (k.mat === 'jersey') { const lx = w > d; b.tex('stripes', boxG(lx ? w : w * 0.62, 0.3, lx ? d * 0.62 : d, x, k.y1 - 0.16, z), 1.2); b.add(boxG(lx ? w : w * 0.55, h - 0.2, lx ? d * 0.55 : d, x, k.y0 + h / 2 - 0.05, z), 0xc9c4b6); b.add(boxG(w, 0.36, d, x, k.y0 + 0.18, z), 0xb7b2a4); continue; }
      if (k.mat === 'beam') { b.add(boxG(0.4, h, 0.14, x, y, z), PAL.beam); b.add(boxG(0.14, h, 0.4, x, y, z), PAL.beam); b.add(boxG(0.7, 0.12, 0.7, x, k.y0 + 0.06, z), PAL.dark); continue; }
      if (k.mat === 'machine') { const Y = k.y0; b.add(boxG(w, h * 0.72, d, x, Y + h * 0.36, z), 0x3f7168); b.add(boxG(w * 0.94, h * 0.28, d * 0.8, x, Y + h * 0.86, z), PAL.steel); for (const q of [-0.3, 0, 0.3]) b.add(at(new THREE.CylinderGeometry(0.3, 0.3, d + 0.1, 10).rotateX(Math.PI / 2), x + q * w, Y + h * 0.5, z), PAL.dark); b.lamp(boxG(0.4, 0.12, d + 0.03, x + w * 0.36, Y + h * 0.62, z), 0x8effa9); continue; }
      if (k.mat === 'press') { b.add(boxG(w, 0.8, d, x, 0.4, z), 0x3f7168); b.add(boxG(w * 0.86, 1.1, d * 0.8, x, 1.3, z), PAL.dark); b.add(boxG(w, 0.9, d, x, 2.25, z), 0x3f7168); b.tex('stripes', boxG(w + 0.04, 0.2, d + 0.04, x, 0.86, z), 1.2); for (const q of [-0.4, 0.4]) for (const e of [-0.42, 0.42]) b.add(cylG(0.13, 0.13, 1.2, 8, x + q * w, 1.3, z + e * d), PAL.pipe); b.lamp(boxG(w * 0.5, 0.1, d + 0.02, x, 1.24, z), 0xff8f3a); continue; }
      if (k.mat === 'wagon') { b.add(boxG(w, 0.3, d, x, 0.95, z), PAL.dark); b.tex('rib', span(k.x0 + 0.1, k.x1 - 0.1, 1.05, k.y1, k.z0 + 0.1, k.z1 - 0.1), 4, [0xa4573d, 0x4f7f78, 0x8a6a3c][n % 3]); for (const q of [-1, 1]) { for (let i = 0; i <= 6; i++) b.add(boxG(0.16, 2.1, 0.12, k.x0 + 0.1 + (w - 0.2) * i / 6, 2.1, z + q * (d / 2 - 0.05)), 0x6f3a2b); b.add(boxG(w, 0.85, 0.08, x, 0.45, z + q * (d / 2 - 0.4)), PAL.rubber); for (const e of [-0.38, -0.26, 0.26, 0.38]) { const g = new THREE.CylinderGeometry(0.46, 0.46, 0.16, 12).rotateX(Math.PI / 2); g.translate(x + e * w, 0.47, z + q * (d / 2 - 0.3)); b.add(g, PAL.steel); } } b.add(boxG(w, 0.14, d, x, k.y1 - 0.05, z), 0x6f3a2b); continue; }
      if (k.mat === 'dock') { b.add(boxG(w, h, d, x, y, z), 0xbab4a4, 0.02); b.tex('stripes', boxG(w + 0.04, 0.2, d + 0.04, x, k.y1 - 0.12, z), 1.2); continue; }
      if (k.mat === 'awning') { b.add(boxG(w + 0.6, h, d + 1.2, x, y, z), PAL.steel); b.tex('stripes', boxG(0.3, 0.7, d + 1.2, s > 0 ? k.x1 + 0.4 : k.x0 - 0.4, y, z), 1.2); ceiling(b, k, PAL.glow, 6, 2.4); continue; }
      if (k.mat === 'floor') { b.tex('concrete', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 6, 0xd8cdbb); ceiling(b, k, 0xf6f1dc, 5, 1.6); continue; }
      if (k.mat === 'top') { b.tex('concrete', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 6, 0xc7c2b8); ceiling(b, k, 0xf6f1dc, 5, 1.6); continue; }
      if (k.mat === 'parapet') { b.add(boxG(w, h, d, x, y, z), 0xb7b2a4, 0.02); b.add(boxG(w + 0.08, 0.1, d + 0.08, x, k.y1 + 0.03, z), PAL.hazard, 0); continue; }
      if (k.mat === 'rail') { railing(b, k, PAL.steel, PAL.hazard, 1.8); continue; }
      if (k.mat === 'counter') { b.add(boxG(w, h - 0.1, d, x, y - 0.05, z), 0x55707c); b.add(boxG(w + 0.1, 0.1, d + 0.1, x, k.y1 - 0.05, z), PAL.wood); for (let i = 0; i < 2; i++) { b.add(boxG(0.7, 0.5, 0.08, x + (i - 0.5) * w * 0.5, k.y1 + 0.32, z), PAL.dark); b.lamp(boxG(0.6, 0.4, 0.1, x + (i - 0.5) * w * 0.5, k.y1 + 0.32, z), 0x9fe0d0); } continue; }
      if (k.mat === 'pipe') { const X = w > d, r = Math.min(h, X ? d : w) / 2; b.add(at(X ? new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2) : new THREE.CylinderGeometry(r, r, d, 14).rotateX(Math.PI / 2), x, k.y0 + r, z), PAL.rust); continue; }
      b.add(boxG(w, h, d, x, y, z), PAL.steel);
    }
    plant(b); horizon(b); for (const H of map.houses) { const o = H.mat === 'office'; trims(b, H, { frame: PAL.dark, corner: o ? 0x2f6f86 : PAL.steel, band: o ? 0x2f6f86 : PAL.steel, lamp: PAL.glow, glass: 0xdff0ee }); }
    const signs = [[-66, 7.2, -11.7, 0xb8482f], [-66, 7.2, 11.7, 0x2f6f86]];
    for (const s of [1, -1]) {
      const M = (x0, x1, z0, z1, c) => mark(b, ...(s > 0 ? [x0, x1, z0, z1] : [-x1, -x0, -z1, -z0]), c);
      // trilhos e dormentes da linha de carga
      for (const z of [-38, -36.6]) b.add(boxG(76, 0.07, 0.12, -58 * s, 0.035, z * s), PAL.steel, 0); for (let x = -95.5; x < -20; x += 1.5) b.add(boxG(0.5, 0.03, 2.5, x * s, 0.015, -37.3 * s), 0x74685a, 0.05);
      // faixas do caminho principal, vagas de contêiner e zebrados nos portões
      M(-97, -31, -11.2, -11.05); M(-97, -31, 11.05, 11.2); for (let x = -94; x < -46; x += 5) M(x, x + 2.4, -0.09, 0.09); for (const z of [-6.3, 6.3]) for (let i = 0; i < 6; i++) M(-34.4 + i * 0.7, -34.05 + i * 0.7, z - 4, z + 4, PAL.hazard); for (const [x, z] of [[-89, -50.7], [-79, -45.7], [-69, -51.3], [-59, -46.2], [-49, -50.7], [-30, -49.1]]) { M(x - 3.6, x + 3.6, z - 1.8, z - 1.66, PAL.hazard); M(x - 3.6, x + 3.6, z + 1.66, z + 1.8, PAL.hazard); }
      M(-15, 0, -13, -12.88, PAL.hazard); M(-15, 0, 13, 13.12, PAL.hazard);
      for (let i = 0; i < 6; i++) for (const [X, Z] of [[-80.4, -30], [-51.4, 30.4], [-27.6, 3.4]]) { const x = (X + (i % 3) * 0.9) * s, z = (Z + (i / 3 | 0) * 0.9) * s; if (i === 5 || X > -30 && i > 2) continue; b.add(cylG(0.4, 0.4, 1.1, 12, x, 0.55, z), [0x2f6f86, 0xb8482f, 0xc98f2c][i % 3]); for (const y of [0.35, 0.75]) b.add(cylG(0.43, 0.43, 0.06, 12, x, y, z), PAL.dark); }
      // guindaste sobre a pilha: a torre fica atrás do muro e a lança passa por cima da passarela
      for (const [p, q] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) b.add(bar([(-47 + p * 1.2) * s, 8, (-64 + q * 1.2) * s], [(-47 + p * 1.2) * s, 21, (-64 + q * 1.2) * s], 0.2, 4), PAL.hazard); for (let k = 0; k < 6; k++) b.add(bar([(-48.2 + (k % 2) * 2.4) * s, 8 + k * 2.1, -62.8 * s], [(-45.8 - (k % 2) * 2.4) * s, 10.1 + k * 2.1, -62.8 * s], 0.12, 4), PAL.hazard);
      b.add(boxG(1.4, 1.3, 46, -47 * s, 21.6, -52 * s), PAL.hazard); b.add(boxG(3, 2.6, 4, -47 * s, 20.4, -72 * s), PAL.dark); b.add(boxG(2, 2, 2, -45 * s, 19.6, -62 * s), PAL.white); for (const q of [-0.8, 0.8]) b.add(bar([(-47 + q) * s, 21, -50 * s], [(-47 + q) * s, 12.6, -50 * s], 0.05, 4), PAL.dark); container(b, { x0: -47 * s - 3, x1: -47 * s + 3, y0: 10, y1: 12.6, z0: -50 * s - 1.2, z1: -50 * s + 1.2 }, BOX[s > 0 ? 0 : 1]);
      // placas da oficina e da administração, luz de portaria e canos do canal
      for (const [x, y, z, c] of signs) { b.add(boxG(9, 1.3, 0.24, x * s, y, z * s), c); for (let i = 0; i < 5; i++) b.add(boxG(1, 0.36, 0.3, (x - 3 + i * 1.5) * s, y, z * s), PAL.white, 0); }
      for (const z of [42.25, 48.75]) { pipe(b, [[-83 * s, -1.1, z * s], [-27 * s, -1.1, z * s]], 0.16, z < 45 ? PAL.pipe : PAL.pipeR); for (let x = -80; x < -28; x += 9) b.lamp(boxG(1.2, 0.14, 0.12, x * s, -0.7, (z + (z < 45 ? -0.18 : 0.18)) * s), PAL.glow); } for (const x of [-72, -52, -36]) { b.add(at(new THREE.CylinderGeometry(0.8, 0.8, 0.3, 14).rotateX(Math.PI / 2), x * s, -2.5, 48.95 * s), PAL.dark); }
      for (const [x, z] of [[-95, 14], [-95, -14], [-51.6, 9.8], [-34, -29], [-20, 40]]) { b.add(cylG(0.1, 0.14, 7.4, 8, x * s, 3.7, z * s), PAL.steel); b.add(boxG(1.6, 0.16, 0.5, x * s, 7.4, z * s), PAL.dark); b.lamp(boxG(1.4, 0.05, 0.4, x * s, 7.3, z * s), PAL.glow); }
    }
    b.scene.add(skyDome(b, SKY)); drift(b, { n: 130, box: [90, 12, 90], fall: 0.1, size: 22, color: '1.,.92,.72', alpha: 0.45 });
  },
};
