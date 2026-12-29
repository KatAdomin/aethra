// Santuário Suspenso: pôr do sol, templos, pedra clara e cerejeiras sobre ilhas no céu.
import * as THREE from '../../lib/three.module.min.js'; import { at, boxG, canvasTexture, ceiling, railing, skyDome, drift, steps, trims } from './kit.js'; import { makeRng } from '../../../shared/math.js';

const PAL = { ground: 0xcfc2b8, dais: 0xe6dccf, stairs: 0xbfb1a8, wall: 0xe9e2da, crate: 0xa9784f, house: 0xefe6da, gallery: 0xd4c6ba, gate: 0xc8423a, pillar: 0xddd2c6, roof: 0x4d5d78, trim: 0x5b4038, rock: 0x8c7f8c, rockD: 0x6a6076, leaf: 0xf3a9bd, leafD: 0xe28aa6, trunk: 0x5a4238, lamp: 0xffd58a, grass: 0x9fb07a, wood: 0xb08a63, cave: 0x7d7390, crystal: 0x9fe8ff, water: 0x7fc4d8 };

const groundTexture = () => canvasTexture(512, x => {
  const r = makeRng(5); x.fillStyle = '#d6cac0'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const o = j % 2 * 64, l = 205 + r() * 26 | 0; x.fillStyle = `rgb(${l},${l - 11},${l - 20})`; for (const dx of [0, -512]) x.fillRect(i * 128 + o + 2 + dx, j * 128 + 2, 124, 124); }
  x.globalAlpha = 0.05; for (let i = 0; i < 500; i++) { x.fillStyle = r() < 0.5 ? '#000' : '#fff'; x.fillRect(r() * 512, r() * 512, 2 + r() * 14, 2 + r() * 4); }
});

const SKY = `float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      vec3 sky(vec3 v){float y=v.y;vec3 c=mix(vec3(.98,.70,.58),vec3(.66,.52,.76),smoothstep(-.05,.34,y));c=mix(c,vec3(.30,.34,.62),smoothstep(.3,.95,y));c=mix(c,vec3(.80,.56,.62),smoothstep(0.,-.5,y));
      float s=max(dot(v,sun),0.);c+=vec3(1.,.72,.42)*(pow(s,10.)*.35+pow(s,500.)*1.4);if(y>.02){vec2 p=v.xz/(y+.18)*1.6;float k=n(p)*.55+n(p*2.3)*.3+n(p*5.1)*.15;k=floor(smoothstep(.5,.78,k)*4.)/4.;c=mix(c,vec3(1.,.86,.82),k*.6*smoothstep(.02,.2,y));}return c;}`;

/** Base de pedra de uma ilha: cone irregular pendurado embaixo. [x, z, largura, comprimento] */
function underside(add, [cx, cz, w, d], rnd) {
  const g = new THREE.ConeGeometry(1, 1, 13, 5).toNonIndexed().rotateX(Math.PI), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); let j = seen.get(q); if (!j) seen.set(q, j = [1 + (rnd() - 0.5) * 0.35, (rnd() - 0.5) * 0.12]); p.setXYZ(i, p.getX(i) * j[0], p.getY(i) + (p.getY(i) < 0.49 ? j[1] : 0), p.getZ(i) * j[0]); }
  g.scale(w * 0.6, 30, d * 0.62); g.translate(cx, -22.6, cz); add(g, PAL.rock, 0.14);
}
function roof(add, w, d, h, x, y, z, over = 0.9) {
  const g = new THREE.CylinderGeometry(0.42, 1, 1, 4, 1).rotateY(Math.PI / 4); g.scale((w / 2 + over) * Math.SQRT2, h, (d / 2 + over) * Math.SQRT2); g.translate(x, y + h / 2, z); add(g, PAL.roof, 0.08); add(boxG(w * 0.5, 0.4, d * 0.32, x, y + h + 0.15, z), PAL.trim); add(boxG(w + over * 1.5, 0.18, d + over * 1.5, x, y + 0.05, z), PAL.gate);
}
function tree(add, x, y, z, k, rnd) {
  add(at(new THREE.CylinderGeometry(0.14 * k, 0.3 * k, 2.6 * k, 6), x, y + 1.3 * k, z), PAL.trunk); const n = 6; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(), r = i ? 1.25 * k : 0, g = new THREE.IcosahedronGeometry((0.95 + rnd() * 0.5) * k, 0); g.rotateY(rnd() * 3); g.scale(1.15, 0.8, 1.15); add(at(g, x + Math.cos(a) * r, y + (3 + rnd() * 0.9) * k, z + Math.sin(a) * r), i % 2 ? PAL.leaf : PAL.leafD, 0.08); }
}
/** Cachoeira que cai da borda de uma ilha. */
const falls = (b, x, y, z, w, ry) => { for (let i = 0; i < 5; i++) b.add(at(new THREE.BoxGeometry(w / 5 - 0.06, 30 + (i % 3) * 4, 0.16), x + (ry ? 0 : (i - 2) * w / 5), y - 15 - (i % 3) * 2, z + (ry ? (i - 2) * w / 5 : 0), ry), i % 2 ? 0xdff4f8 : 0xb8e2ee, 0.05); };
const stoneLamp = (add, lamp, x, y, z) => { add(boxG(0.7, 0.3, 0.7, x, y + 0.15, z), PAL.pillar); add(boxG(0.3, 0.9, 0.3, x, y + 0.7, z), PAL.pillar); lamp(boxG(0.42, 0.42, 0.42, x, y + 1.32, z)); roof(add, 0.42, 0.42, 0.34, x, y + 1.54, z, 0.2); };
function decor(b, add, lamp, map) {
  const { rnd } = b; for (const i of map.extra.isles) underside(add, i, rnd);
  for (const s of [-1, 1]) {                                        // tudo com a mesma simetria do mapa
    for (const [x, z, y, k] of [[-28, -23, 0, 1.2], [-27, 23.4, 0, 1.1], [-12, 23.6, 0, 1], [-71, -7, 0, 1.3], [-71, 7, 0, 1.2], [-52, 21, 0, 1.5], [-41, -14, 0, 1.2], [-66, -23, 0, 1.2], [-113, -20, 4, 1.4], [-113, 20, 4, 1.4], [-88, -21, 4, 1.1], [-98, -59, 5, 1.5], [-88, -59, 5, 1.2], [-56, -60, 5, 1.3], [-38, -40, 5, 1.2], [-98, 41, -2, 1.3], [-69, 60, -2, 1.3], [-52, 60, -2, 1.1], [-37, 41, -2, 1.1], [-20.6, -60, 2, 1.2], [20.6, -60, 2, 1.1], [-21, -51, 2, 0.9], [10, -41, 2, 0.9]]) tree(add, x * s, y, z * s, k, rnd);
    for (const z of [-8, 0, 8]) gateArch(add, -98.5 * s, 4, z * s); roof(add, 17, 25, 3.6, -107 * s, 9.2, 0, 1.6);
    for (const [x, z, y] of [[-37.4, 0, 0], [-31, -47.6, 2.4], [-23.6, 0, 0]]) if (y === 0 && x > -30) continue; else torii(add, x * s, y, (z || 0) * s, y ? 5.2 : 8.4);
    for (const [x, y, z, w, ry] of [[-52, 0, 26.2, 5, 0], [-100.2, 5, -50, 6, Math.PI / 2], [-14, 0, -26.2, 4, 0], [-100.2, -2, 56, 5, Math.PI / 2]]) falls(b, x * s, y, z * s, w, ry);
    // tábuas das pontes, bandeirolas do mosteiro e varais da vila
    for (const [x, z] of [[-82, -45], [-64, -45]]) { add(boxG(0.14, 5, 0.14, x * s, 7.5, (z + 0.6) * s), PAL.trim); add(boxG(0.06, 3.2, 1, x * s, 8, (z + 1.2) * s), PAL.gate, 0); }
    for (let i = 0; i < 14; i++) add(boxG(0.5, 0.04, 0.34, (-77 + i * 1.5) * s, 6.6 + Math.sin(i / 13 * Math.PI) * -0.9 + 2.2, -39.4 * s), [0xd9583f, 0xf0c860, 0x6fa58c, 0xf4efe6][i % 4], 0);
    for (const [x, z] of [[-9.4, 9.6], [-37.6, 9.6], [-2, -9.4], [-28, 8.2]]) for (let i = 0; i < 3; i++) { const g = new THREE.OctahedronGeometry(0.3 + i * 0.12); g.scale(1, 2.2, 1); b.lamp(at(g, (x + i * 0.55 - 0.5) * s, -4.9, (z + (i % 2) * 0.4) * s), PAL.crystal); }
  }
  for (let i = 0; i < 22; i++) {                                    // ilhas distantes com templos
    const a = i / 22 * 6.28 + rnd() * 0.3, r = 1 + rnd() * 0.8, x = Math.cos(a) * 165 * r, z = Math.sin(a) * 118 * r, y = -26 + rnd() * 52, k = 7 + rnd() * 13, g = new THREE.ConeGeometry(k, k * 1.7, 7).rotateX(Math.PI); add(at(g, x, y - k * 0.85, z, rnd() * 3), i % 2 ? PAL.rock : PAL.rockD, 0.15); add(at(new THREE.CylinderGeometry(k * 1.02, k, 0.9, 7), x, y + 0.3, z), PAL.grass, 0.1);
    if (i % 3 === 0) { let h = y + 0.7; for (let f = 0; f < 4; f++) { const w = k * (0.8 - f * 0.15); add(boxG(w, 2.8, w, x, h + 1.4, z), PAL.house); roof(add, w, w, 1.3, x, h + 2.8, z, 1.2); h += 3.9; } } else tree(add, x, y + 0.7, z, 2 + rnd() * 1.6, rnd);
  }
}
function torii(add, x, y, z, w) { for (const s of [-1, 1]) add(boxG(0.5, 4.8, 0.5, x, y + 2.4, z + s * w / 2), PAL.gate); add(boxG(0.4, 0.4, w + 1, x, y + 4, z), PAL.gate); add(boxG(0.8, 0.45, w + 2.2, x, y + 4.95, z), PAL.trim); add(boxG(1, 0.2, w + 2.8, x, y + 5.25, z), PAL.roof); }
function gateArch(add, x, y, z) { for (const s of [-1, 1]) add(boxG(1.3, 4.6, 0.4, x, y + 2.3, z + s * 2.8), PAL.gate); add(boxG(1.5, 0.7, 6.4, x, y + 4.7, z), PAL.gate); add(boxG(1.9, 0.3, 7.2, x, y + 5.2, z), PAL.roof); }

export default {
  fog: [0xe9b9b0, 90, 330], hemi: [0xdcd6ff, 0xb08a86, 2.1], sun: [0xffe0bd, 2.5, [-22, 38, -30]], textures: { ground: groundTexture }, shine: { ground: 0.1 }, floor: ['ground'], glow: 0.12,
  build(b, map) {
    const { rnd } = b, add = (g, c, j) => b.add(g, c, j), lamp = g => b.lamp(g, PAL.lamp);
    for (const k of map.solids) {
      if (k.mat === 'clip') continue; const w = k.x1 - k.x0, h = k.y1 - k.y0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2, z = (k.z0 + k.z1) / 2;
      if (k.t === 'r') { if (k.mat === 'steps' && k.y0 < -5) steps(b, k, PAL.cave, PAL.rock); else steps(b, k, PAL.stairs, PAL.dais, PAL.trim); continue; }
      if (k.t === 'c') {
        if (k.mat === 'dais') { add(at(new THREE.CylinderGeometry(k.r, k.r + 0.12, h || k.y1 - k.y0, 32), k.x, (k.y0 + k.y1) / 2, k.z), PAL.dais, 0.02); continue; } const Y = (k.y0 + k.y1) / 2, H = k.y1 - k.y0;
        if (k.mat === 'lantern') { stoneLamp(add, lamp, k.x, k.y0, k.z); continue; }
        if (k.mat === 'pond') { add(at(new THREE.CylinderGeometry(k.r, k.r + 0.1, H, 20), k.x, Y, k.z), PAL.pillar); b.add(at(new THREE.CylinderGeometry(k.r - 0.35, k.r - 0.35, 0.05, 20), k.x, k.y1, k.z), PAL.water, 0.04); continue; }
        if (k.mat === 'rock') { add(at(new THREE.CylinderGeometry(k.r * 0.7, k.r * 1.05, H, 7), k.x, Y, k.z), k.y0 < 0 ? PAL.rockD : PAL.rock, 0.12); continue; }
        if (k.mat === 'crystal') { for (let i = 0; i < 6; i++) { const a = i * 1.05, g = new THREE.ConeGeometry(0.24, H * (0.6 + (i % 3) * 0.2), 5); g.rotateZ(Math.cos(a) * 0.35); g.rotateX(Math.sin(a) * 0.35); b.lamp(at(g, k.x + Math.cos(a) * k.r * 0.5, k.y0 + H * 0.36, k.z + Math.sin(a) * k.r * 0.5), i % 2 ? PAL.crystal : 0xd8c8ff); } continue; }
        const gate = k.mat === 'gate'; add(at(new THREE.CylinderGeometry(k.r * (gate ? 0.86 : 0.9), k.r, H, gate ? 8 : 6), k.x, Y, k.z), PAL[k.mat], 0.05);
        if (!gate) { add(at(new THREE.CylinderGeometry(k.r * 1.35, k.r * 1.1, 0.4, 6), k.x, k.y1 + 0.1, k.z), PAL.trim); lamp(at(new THREE.OctahedronGeometry(0.36), k.x, k.y1 + 0.85, k.z)); }
        else add(at(new THREE.CylinderGeometry(k.r * 1.3, k.r * 1.45, 0.5, 8), k.x, k.y0 + 0.25, k.z), PAL.trim);
        continue;
      }
      if (k.mat === 'ground') { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + x) / 8, (p.getZ(i) + z) / 8); g.translate(x, k.y1, z); b.mesh(g, 'ground'); add(boxG(w, h - 0.03, d, x, y - 0.02, z), k.y0 > -2 ? PAL.cave : PAL.rock, 0.05); if (h > 2) add(boxG(w + 0.05, 0.7, d + 0.05, x, k.y1 - 0.38, z), PAL.stairs, 0.02); continue; }
      if (k.mat === 'cave') { add(boxG(w, h, d, x, y, z), h < 1 ? PAL.rockD : PAL.cave, 0.06); if (k.y1 < -5) for (let i = 0; i < w * d / 26; i++) add(at(new THREE.BoxGeometry(0.8 + rnd(), 0.05, 0.8 + rnd()), k.x0 + 1 + rnd() * (w - 2), k.y1 + 0.01, k.z0 + 0.6 + rnd() * (d - 1.2), rnd()), PAL.rock, 0.1); continue; }
      if (k.mat === 'fence') { railing(b, k, PAL.trim, PAL.gate, 1.8); continue; }
      if (k.mat === 'wood' || k.mat === 'floor') { const X = w > d, n = Math.max(2, Math.round((X ? w : d) / 0.8)); for (let i = 0; i < n; i++) { const o = (i + 0.5) / n; add(X ? boxG(w / n - 0.04, h, d, k.x0 + w * o, y, z) : boxG(w, h, d / n - 0.04, x, y, k.z0 + d * o), i % 2 ? PAL.wood : 0xa27d58, 0.05); } if (w > 6 && d > 6) ceiling(b, k, PAL.lamp, 5, 0.6); continue; }
      if (k.mat === 'eaves') { add(boxG(w, h, d, x, y, z), PAL.gallery, 0.02); add(boxG(w + 1.4, 0.16, d + 1.4, x, k.y0 + 0.02, z), PAL.roof); if (w > 6) ceiling(b, k, PAL.lamp, 5, 0.6); continue; }
      if (k.mat === 'shrine') { add(boxG(w, h * 0.7, d, x, k.y0 + h * 0.35, z), PAL.house); roof(add, w, d, 0.8, x, k.y0 + h * 0.7, z, 0.4); lamp(boxG(w * 0.5, 0.8, d + 0.05, x, k.y0 + 0.9, z)); continue; }
      if (k.mat === 'bell') { add(boxG(w, 0.5, d, x, k.y0 + 0.25, z), PAL.pillar); add(at(new THREE.CylinderGeometry(0.75, 1, 1.9, 12), x, k.y0 + 3.4, z), 0xb08a4a); add(boxG(0.12, 2, 0.12, x, k.y0 + 4.9, z), PAL.trim); add(boxG(w * 0.8, h - 0.5, d * 0.8, x, k.y0 + 0.5 + (h - 0.5) / 2, z), PAL.gallery); continue; }
      const c = k.mat === 'parapet' ? PAL.wall : PAL[k.mat] ?? PAL.wall; add(boxG(w, h, d, x, y, z), c, 0.03);
      if (k.mat === 'parapet') add(boxG(w + 0.16, 0.12, d + 0.16, x, k.y1 + 0.04, z), PAL.roof);
      if (k.mat === 'wall') { add(boxG(w + 0.24, 0.22, d + 0.24, x, k.y1 + 0.11, z), PAL.roof); add(boxG(w + 0.08, 0.3, d + 0.08, x, k.y0 + 0.15, z), PAL.trim); }
      if (k.mat === 'crate') { const e = 0.07; for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(boxG(0.16, h + 0.02, 0.16, x + sx * (w / 2 - e), y, z + sz * (d / 2 - e)), PAL.trim); add(boxG(w + 0.05, 0.12, d + 0.05, x, k.y1 - 0.03, z), PAL.trim); }
      if (k.mat === 'gallery') { add(boxG(w + 0.3, 0.24, d + 0.3, x, k.y1 - 0.11, z), PAL.trim); if (h > 2) for (const q of [-1, 1]) for (let i = 0; i < Math.round(w / 3); i++) { const X = k.x0 + w * (i + 0.5) / Math.round(w / 3); add(boxG(0.3, h, 0.16, X, y, z + q * d / 2), PAL.gate); if (i % 2) lamp(boxG(0.9, 0.7, 0.06, X + 1.4, k.y0 + 1.9, z + q * (d / 2 + 0.01))); } }
      if (k.mat === 'gate' && w < 2 && d > 4) { add(boxG(w + 0.3, 0.34, d + 1.4, x, k.y1 + 0.17, z), PAL.roof); add(boxG(0.5, 0.45, d - 1.6, x, k.y0 - 1.0, z), PAL.gate); add(boxG(0.62, 0.95, 0.7, x, k.y0 - 0.45, z), PAL.trim); }
    }
    for (const H of map.houses) { trims(b, H, { frame: PAL.trim, corner: PAL.trim, band: PAL.trim, lamp: PAL.lamp, glass: PAL.lamp }); const top = H.y + H.h * H.F; if (!H.flat) roof(add, H.x1 - H.x0, H.z1 - H.z0, 1.9, (H.x0 + H.x1) / 2, top, (H.z0 + H.z1) / 2, 1); else for (const X of [H.x0, H.x1]) for (const Z of [H.z0, H.z1]) roof(add, 1.6, 1.6, 0.7, X, top + 1.2, Z, 0.4); if (H.F > 1) for (const [w, d, X, Z] of [[H.x1 - H.x0 + 2.4, 1.3, (H.x0 + H.x1) / 2, H.z0 - 0.6], [H.x1 - H.x0 + 2.4, 1.3, (H.x0 + H.x1) / 2, H.z1 + 0.6]]) add(boxG(w, 0.18, d, X, H.y + H.h - 0.1, Z), PAL.roof); }
    decor(b, add, lamp, map);
    b.scene.add(skyDome(b, SKY, { sun: { value: new THREE.Vector3(-0.55, 0.32, -0.77).normalize() } }, 'uniform vec3 sun;'));
    drift(b, { n: 260, box: [100, 20, 100], y: -4, fall: 0.5, size: 55, color: '.98,.72,.8', shape: 'c.x*c.x*3.+c.y*c.y>.2' });
  },
};
