// Complexo Industrial: manhã encoberta, chapa ondulada, passarelas de grade, contêineres e uma refinaria no horizonte.
import * as THREE from '../../lib/three.module.min.js'; import { at, bar, boxG, cylG, span, canvasTexture, grain, skyDome, drift, NOISE } from './kit.js'; import { makeRng } from '../../../shared/math.js';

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
/** Passarela: grade no piso, estrutura embaixo e faixa amarela na beirada, sem parapeito, porque dá para saltar de lá. */
function deck(b, k) {
  const g = new THREE.PlaneGeometry(k.x1 - k.x0, k.z1 - k.z0).rotateX(-Math.PI / 2).translate((k.x0 + k.x1) / 2, k.y1 + 0.005, (k.z0 + k.z1) / 2); b.tex('grate', g, 2); frame(b, k.x0, k.x1, k.y1, k.z0, k.z1); const n = Math.max(1, Math.round((k.x1 - k.x0) / 2.6)); for (let i = 1; i < n; i++) { const x = k.x0 + (k.x1 - k.x0) * i / n; b.add(span(x - 0.06, x + 0.06, k.y1 - 0.26, k.y1 - 0.03, k.z0, k.z1), PAL.steel); }
  for (const z of [k.z0 + 0.05, k.z1 - 0.05]) b.add(boxG(k.x1 - k.x0, 0.1, 0.09, (k.x0 + k.x1) / 2, k.y1 + 0.03, z), PAL.hazard, 0);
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

/** Interior do galpão e o que sobe acima dele. */
function warehouse(b) {
  for (const x of [-10.4, -5.2, 0, 5.2, 10.4]) { b.add(boxG(0.3, 0.34, 25.4, x, 8.75, 0), PAL.beam); b.add(boxG(0.22, 0.24, 25.4, x, 7.3, 0), PAL.beam); for (let i = 0; i < 8; i++) { const z = -12.7 + i * 3.175; b.add(bar([x, i % 2 ? 7.3 : 8.75, z], [x, i % 2 ? 8.75 : 7.3, z + 3.175], 0.08, 4), PAL.beam, 0); } for (const s of [-1, 1]) b.add(boxG(0.34, 9, 0.3, x, 4.5, 12.6 * s), PAL.beam); }
  for (const x of [-7.8, 0, 7.8]) for (const z of [-6, 6]) { b.add(bar([x, 7.2, z], [x, 6.6, z], 0.03, 4), PAL.dark); b.add(cylG(0.2, 0.62, 0.4, 10, x, 6.45, z), PAL.dark); b.lamp(cylG(0.5, 0.5, 0.05, 10, x, 6.24, z), PAL.glow); }
  for (const x of [-11, -3.7, 3.7, 11]) { b.lamp(boxG(2.4, 0.06, 20, x, 8.985, 0), 0xf6f1dc); b.lamp(boxG(2.4, 0.06, 20, x, 9.44, 0), 0xc7d6d8); }
  // ponte rolante parada sobre o vão, com o gancho no alto
  b.add(boxG(0.7, 0.7, 25, 2.6, 6.9, 0), PAL.hazard); b.add(boxG(1.5, 0.5, 1.2, 2.6, 6.4, -3), PAL.dark); b.add(bar([2.6, 6.2, -3], [2.6, 5, -3], 0.04, 4), PAL.dark); b.add(at(new THREE.TorusGeometry(0.22, 0.07, 6, 12, 4.6), 2.6, 4.8, -3), PAL.steel);
  for (const s of [-1, 1]) {
    b.tex('stripes', boxG(0.7, 0.34, 8.4, -16 * s, 5.45, 3 * s), 1.2); for (const z of [-1, 7]) b.tex('stripes', boxG(0.74, 5.6, 0.26, -16 * s, 2.8, z * s), 1.2); b.add(boxG(0.9, 0.9, 8.6, -16.2 * s, 6.1, 3 * s), PAL.dark);
    pipe(b, [[-15.2 * s, 0, -7.6 * s], [-15.2 * s, 6.6, -7.6 * s], [-3 * s, 6.6, -12.4 * s]], 0.13, PAL.pipeR); pipe(b, [[-14.9 * s, 7, 12.4 * s], [14.9 * s, 7, 12.4 * s]], 0.2, PAL.pipe); pipe(b, [[-14.9 * s, 6.5, 12.45 * s], [14.9 * s, 6.5, 12.45 * s]], 0.12, PAL.pipeR);
    for (let i = 0; i < 3; i++) { const x = (-10 + i * 5) * s, z = -13.34 * s; b.lamp(boxG(2.6, 1.1, 0.06, x, 6, z), 0x9fc4cc); b.add(boxG(2.8, 0.1, 0.12, x, 6, z), PAL.dark); b.add(boxG(0.1, 1.2, 0.12, x, 6, z), PAL.dark); }
    for (const x of [-9.5, 9.5]) { b.add(cylG(0.8, 0.8, 0.9, 12, x, 9.8, 7 * s), PAL.steel); b.add(cylG(1, 1, 0.12, 12, x, 10.3, 7 * s), PAL.dark); }
  }
}
function tank(b, k) {
  b.add(cylG(k.r, k.r, k.y1, 28, k.x, k.y1 / 2, k.z), PAL.tank, 0.015); for (const y of [0.3, 3.4, 6.5, 9.3]) b.add(cylG(k.r + 0.09, k.r + 0.09, 0.24, 28, k.x, y, k.z), PAL.steel); b.add(cylG(0.5, k.r + 0.1, 1.1, 28, k.x, k.y1 + 0.55, k.z), PAL.steel); b.add(cylG(k.r + 0.035, k.r + 0.035, 1.3, 28, k.x, 5, k.z), PAL.beam);
  const s = Math.sign(k.x); for (const z of [-0.3, 0.3]) b.add(boxG(0.08, 8, 0.08, k.x + s * (k.r + 0.12), 5.4, k.z + z), PAL.dark); for (let i = 0; i < 16; i++) b.add(boxG(0.06, 0.06, 0.6, k.x + s * (k.r + 0.12), 1.6 + i * 0.5, k.z), PAL.dark); pipe(b, [[k.x - s * k.r, 7.6, k.z], [k.x - s * 13.4, 7.6, k.z]], 0.3, PAL.pipe);
}
/** Refinaria ao longe: torres, esferas, chaminés com fumaça e guindastes. */
function horizon(b) {
  const r = b.rnd, F = [0x8f9c9e, 0x7f8f95, 0xa39a88]; for (let i = 0; i < 40; i++) {
    const a = i / 40 * 6.283 + r() * 0.12, R = 82 + r() * 80, x = Math.cos(a) * R * 1.1, z = Math.sin(a) * R, c = F[i % 3], h = 12 + r() * 26;
    if (i % 5 === 0) { b.add(cylG(1.4, 2.4, h + 26, 12, x, (h + 26) / 2, z), 0xb7aa98); for (const q of [0.82, 0.94]) b.add(cylG(1.72 - q * 0.2, 1.8 - q * 0.2, 2.4, 12, x, (h + 26) * q, z), 0xb4513a); for (let k = 0; k < 6; k++) b.add(at(new THREE.IcosahedronGeometry(2 + k * 0.9, 1), x + k * 3.4, h + 28 + k * 2.6, z + k * 0.8), 0xe4ded0, 0.02); }
    else if (i % 5 === 1) { for (let k = 0; k < 3; k++) { b.add(cylG(3.2 - k * 0.4, 3.2 - k * 0.4, h, 12, x + k * 7.4, h / 2, z), c); for (let q = 1; q < 5; q++) b.add(cylG(3.7 - k * 0.4, 3.7 - k * 0.4, 0.4, 12, x + k * 7.4, h * q / 5, z), PAL.steel); } }
    else if (i % 5 === 2) { b.add(at(new THREE.SphereGeometry(7, 14, 10), x, 11, z), PAL.tank); for (let k = 0; k < 6; k++) b.add(bar([x + Math.cos(k) * 6.4, 0, z + Math.sin(k) * 6.4], [x + Math.cos(k) * 6, 11, z + Math.sin(k) * 6], 0.35, 5), PAL.steel); }
    else if (i % 5 === 3) { b.tex('sheet', boxG(26, h * 0.6, 16, x, h * 0.3, z), 12, 0xb9c4c4); b.add(boxG(27, 0.8, 17, x, h * 0.6, z), PAL.rust); }
    else { const H = 40 + r() * 12; for (const [p, q] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) b.add(bar([x + p, 0, z + q], [x + p, H, z + q], 0.25, 4), PAL.hazard); for (let k = 0; k < 9; k++) b.add(bar([x - 1, k * H / 9, z], [x + 1, (k + 1) * H / 9, z], 0.18, 4), PAL.hazard); b.add(boxG(44, 1.2, 1.4, x + 12, H + 0.6, z), PAL.hazard); b.add(boxG(5, 3, 3, x - 9, H - 0.8, z), PAL.dark); b.add(bar([x + 24, H, z], [x + 24, H - 16, z], 0.12, 4), PAL.dark); }
  }
}

export default {
  fog: [0xd6c6a6, 60, 250], hemi: [0xdbe6ea, 0x8f7f6a, 2.1], sun: [0xffe2b0, 2.3, [30, 32, 20]], door: 0.2, shine: { concrete: 0.1, sheet: 0.12, rib: 0.16, grate: 0.2 }, floor: ['concrete'], from: [0, 19, 0], glow: 0.26, textures: { concrete, sheet: sheet('#8fa0a0', true), rib: sheet('#d9d9d4', true), grate, stripes },
  build(b, map) {
    let n = 0; for (const k of map.solids) {
      if (k.mat === 'clip') continue;
      const w = k.x1 - k.x0, h = k.y1 - k.y0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2, z = (k.z0 + k.z1) / 2, s = x > 0 ? -1 : 1; n++;
      if (k.mat === 'concrete') { b.tex('concrete', span(k.x0 - 80, k.x1 + 80, -0.4, 0, k.z0 - 110, k.z1 + 110), 8); continue; } if (k.mat === 'tank') { tank(b, k); continue; }
      if (k.mat === 'roof') { b.tex('sheet', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 6, 0x8f7a6c); continue; } if (k.mat === 'grate') { deck(b, k); continue; }
      if (k.t === 'r') {
        const L = Math.hypot(w, k.y1), a = Math.atan2(k.y1, w) * k.up, g = new THREE.PlaneGeometry(L, d).rotateX(-Math.PI / 2); b.tex('grate', g, 2); const G = b.groups.get('grate'), m = G[G.length - 1]; m.rotateZ(a); m.translate(x, k.y1 / 2 + 0.01, z);
        for (const q of [-1, 1]) { const e = new THREE.BoxGeometry(L, 0.32, 0.12); e.rotateZ(a); e.translate(x, k.y1 / 2 - 0.12, z + q * (d / 2 - 0.06)); b.add(e, PAL.hazard, 0); } const N = 13; for (let i = 1; i < N; i++) { const u = i / N, X = k.up > 0 ? k.x0 + u * w : k.x1 - u * w; b.add(boxG(0.1, 0.05, d - 0.2, X, k.y1 * u + 0.035, z), PAL.pipe, 0); }
        for (const u of [0.45, 0.8]) for (const q of [-1, 1]) { const X = k.up > 0 ? k.x0 + u * w : k.x1 - u * w; b.add(boxG(0.16, k.y1 * u, 0.16, X, k.y1 * u / 2 - 0.1, z + q * (d / 2 - 0.1)), PAL.steel); } continue;
      }
      if (k.mat === 'sheet') { b.tex('sheet', span(k.x0, k.x1, k.y0, k.y1, k.z0, k.z1), 5); if (k.y0 < 0.1) b.add(boxG(w + 0.06, 0.5, d + 0.06, x, 0.25, z), PAL.dark); continue; }
      if (k.mat === 'shed') { b.tex('sheet', span(k.x0, k.x1, 0, k.y1, k.z0, k.z1), 6, [0xd7a184, 0xa9c0c2, 0xd8cfae][n % 3]); b.add(boxG(w + 0.5, 0.35, d + 0.5, x, k.y1 + 0.15, z), PAL.dark); b.add(boxG(w * 0.5, 1.2, d * 0.4, x, k.y1 + 0.9, z), PAL.steel); for (let i = 0; i < 4; i++) { const Z = k.z0 + d * (i + 0.5) / 4; b.lamp(boxG(0.06, 1, 2, k.x1 + 0.03 * s, 4.6, Z), 0xbfd6d6); b.lamp(boxG(0.06, 1, 2, k.x0 + 0.03 * s, 4.6, Z), 0xbfd6d6); } continue; }
      if (k.mat === 'fence') { const q = z > 0 ? -1 : 1, face = z + q * d / 2; b.tex('sheet', span(k.x0, k.x1, 0, k.y1, k.z0, k.z1), 6, q * s > 0 ? 0xa9b7ae : 0xc2b39a); b.add(boxG(w, 0.7, 0.16, x, 0.35, face + q * 0.05), PAL.dark); for (let X = k.x0 + 1.5; X < k.x1; X += 5) b.add(boxG(0.34, k.y1 + 0.4, 0.26, X, k.y1 / 2 + 0.2, face + q * 0.1), PAL.steel); for (const [Y, R, c] of [[5.9, 0.24, PAL.pipe], [5.3, 0.13, PAL.pipeR], [6.4, 0.1, PAL.hazard]]) pipe(b, [[k.x0, Y, face + q * 0.45], [k.x1, Y, face + q * 0.45]], R, c); for (let X = k.x0 + 6; X < k.x1; X += 12) { b.add(boxG(0.8, 0.3, 0.5, X, 4.5, face + q * 0.3), PAL.dark); b.lamp(boxG(0.7, 0.05, 0.4, X, 4.33, face + q * 0.32), PAL.glow); } continue; }
      if (k.mat === 'container' || k.mat === 'container2') { container(b, k, BOX[(n * 2 + (k.mat === 'container2' ? 1 : 0) + (s > 0 ? 0 : 1)) % BOX.length]); continue; } if (k.mat === 'crate') { crates(b, k); continue; }
      if (k.mat === 'jersey') { const lx = w > d; b.tex('stripes', boxG(lx ? w : w * 0.62, 0.3, lx ? d * 0.62 : d, x, k.y1 - 0.16, z), 1.2); b.add(boxG(lx ? w : w * 0.55, h - 0.2, lx ? d * 0.55 : d, x, h / 2 - 0.05, z), 0xc9c4b6); b.add(boxG(w, 0.36, d, x, 0.18, z), 0xb7b2a4); continue; }
      if (k.mat === 'beam') { b.add(boxG(0.36, k.y1, 0.12, x, y, z), PAL.beam); b.add(boxG(0.12, k.y1, 0.36, x, y, z), PAL.beam); b.add(boxG(0.7, 0.12, 0.7, x, 0.06, z), PAL.dark); continue; }
      if (k.mat === 'machine') { b.add(boxG(w, h * 0.72, d, x, h * 0.36, z), 0x3f7168); b.add(boxG(w * 0.94, h * 0.28, d * 0.8, x, h * 0.86, z), PAL.steel); for (const q of [-0.3, 0, 0.3]) b.add(at(new THREE.CylinderGeometry(0.3, 0.3, d + 0.1, 10).rotateX(Math.PI / 2), x + q * w, h * 0.5, z), PAL.dark); b.lamp(boxG(0.5, 0.12, d + 0.03, x + w * 0.4, h * 0.62, z), 0x8effa9); continue; }
      if (k.mat === 'press') { b.add(boxG(w, 0.8, d, x, 0.4, z), 0x3f7168); b.add(boxG(w * 0.86, 1.1, d * 0.8, x, 1.3, z), PAL.dark); b.add(boxG(w, 0.9, d, x, 2.25, z), 0x3f7168); b.tex('stripes', boxG(w + 0.04, 0.2, d + 0.04, x, 0.86, z), 1.2); for (const q of [-0.4, 0.4]) for (const e of [-0.42, 0.42]) b.add(cylG(0.13, 0.13, 1.2, 8, x + q * w, 1.3, z + e * d), PAL.pipe); b.lamp(boxG(w * 0.5, 0.1, d + 0.02, x, 1.24, z), 0xff8f3a); continue; }
      if (k.mat === 'wagon') { b.add(boxG(w, 0.3, d, x, 0.95, z), PAL.dark); b.tex('rib', span(k.x0 + 0.1, k.x1 - 0.1, 1.05, k.y1, k.z0 + 0.1, k.z1 - 0.1), 4, 0xa4573d); for (const q of [-1, 1]) { for (let i = 0; i <= 6; i++) b.add(boxG(0.16, 2.1, 0.12, k.x0 + 0.1 + (w - 0.2) * i / 6, 2.1, z + q * (d / 2 - 0.05)), 0x6f3a2b); b.add(boxG(w, 0.85, 0.08, x, 0.45, z + q * (d / 2 - 0.4)), PAL.rubber); for (const e of [-0.38, -0.26, 0.26, 0.38]) { const g = new THREE.CylinderGeometry(0.46, 0.46, 0.16, 12).rotateX(Math.PI / 2); g.translate(x + e * w, 0.47, z + q * (d / 2 - 0.3)); b.add(g, PAL.steel); } } b.add(boxG(w, 0.14, d, x, k.y1 - 0.05, z), 0x6f3a2b); continue; }
      if (k.mat === 'dock') { b.add(boxG(w, h, d, x, y, z), 0xbab4a4, 0.02); b.tex('stripes', boxG(w + 0.04, 0.2, d + 0.04, x, k.y1 - 0.12, z), 1.2); }
    }
    warehouse(b); horizon(b);
    for (const s of [1, -1]) {
      // trilhos, dormentes e marcação do piso
      for (const z of [19, 20.4]) b.add(boxG(46, 0.07, 0.12, -23 * s, 0.035, z * s), PAL.steel, 0); for (let x = -45; x < 0; x += 1.5) b.add(boxG(0.5, 0.03, 2.5, x * s, 0.015, 19.7 * s), 0x74685a, 0.05);
      const M = (x0, x1, z0, z1, c) => mark(b, ...(s > 0 ? [x0, x1, z0, z1] : [-x1, -x0, -z1, -z0]), c); M(-45, -18, 5.15, 5.3); M(-45, -34.4, -5.3, -5.15); for (let i = 0; i < 5; i++) M(-20.4 + i * 0.75, -20 + i * 0.75, 0, 6, PAL.hazard); M(-39, -13, -22.4, -22.28); M(-39, -13, -16.9, -16.78); M(-15, 0, -1.9, -1.78, PAL.hazard); M(-15, 0, 3.9, 4.02, PAL.hazard);
      for (let i = 0; i < 6; i++) { const x = (-41 + (i % 3) * 0.9) * s, z = (24.6 + (i / 3 | 0) * 0.9) * s; if (i < 5) { b.add(cylG(0.4, 0.4, 1.1, 12, x, 0.55, z), [0x2f6f86, 0xb8482f, 0xc98f2c][i % 3]); for (const y of [0.35, 0.75]) b.add(cylG(0.43, 0.43, 0.06, 12, x, y, z), PAL.dark); } }
      // pórtico sobre o pátio de contêineres
      for (const x of [-40, -10]) b.add(boxG(0.9, 1, 13, x * s, 7.6, -19.8 * s), PAL.hazard); for (const z of [-24.6, -15]) b.add(boxG(31, 1, 0.7, -25 * s, 8.4, z * s), PAL.hazard); b.add(boxG(2.6, 1.2, 10.4, -30 * s, 9.3, -19.8 * s), PAL.dark); for (const q of [-1, 1]) b.add(bar([(-30 + q) * s, 8.8, -19 * s], [(-30 + q) * s, 6.6, -19 * s], 0.05, 4), PAL.dark); b.add(boxG(3.2, 0.3, 2, -30 * s, 6.5, -19 * s), PAL.beam);
      // portaria
      b.add(boxG(1.2, 0.9, 22, -46.3 * s, 5.8, 0), PAL.dark); b.tex('stripes', boxG(1.26, 0.24, 22, -46.3 * s, 5.35, 0), 1.2); b.add(boxG(16.4, 0.3, 22.4, -54 * s, 6.3, 0), PAL.steel); b.lamp(boxG(0.4, 0.08, 17, -59.6 * s, 6.12, 0), PAL.glow); b.add(boxG(0.1, 1.7, 5, -45.94 * s, 3.4, 0), PAL.beam); for (let i = 0; i < 3; i++) b.add(boxG(0.12, 0.16, 3.6 - i * 0.9, -45.92 * s, 3.9 - i * 0.45, 0), PAL.white, 0);
    }
    b.scene.add(skyDome(b, SKY)); drift(b, { n: 130, box: [100, 12, 56], fall: 0.1, size: 22, color: '1.,.92,.72', alpha: 0.45 });
  },
};
