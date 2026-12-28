// Santuário Suspenso: pôr do sol, templos, pedra clara e cerejeiras sobre ilhas no céu.
import * as THREE from '../../lib/three.module.min.js'; import { C, at, boxG, canvasTexture, skyDome, drift } from './kit.js'; import { makeRng } from '../../../shared/math.js';

const PAL = { ground: 0xcfc2b8, dais: 0xe6dccf, stairs: 0xbfb1a8, wall: 0xe9e2da, crate: 0xa9784f, house: 0xefe6da, gallery: 0xd4c6ba, gate: 0xc8423a, pillar: 0xddd2c6, roof: 0x4d5d78, trim: 0x5b4038, rock: 0x8c7f8c, rockD: 0x6a6076, leaf: 0xf3a9bd, leafD: 0xe28aa6, trunk: 0x5a4238, lamp: 0xffd58a, grass: 0x9fb07a };

const groundTexture = () => canvasTexture(512, x => {
  const r = makeRng(5); x.fillStyle = '#d6cac0'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const o = j % 2 * 64, l = 205 + r() * 26 | 0; x.fillStyle = `rgb(${l},${l - 11},${l - 20})`; for (const dx of [0, -512]) x.fillRect(i * 128 + o + 2 + dx, j * 128 + 2, 124, 124); }
  x.globalAlpha = 0.05; for (let i = 0; i < 500; i++) { x.fillStyle = r() < 0.5 ? '#000' : '#fff'; x.fillRect(r() * 512, r() * 512, 2 + r() * 14, 2 + r() * 4); }
});

const SKY = `float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      vec3 sky(vec3 v){float y=v.y;vec3 c=mix(vec3(.98,.70,.58),vec3(.66,.52,.76),smoothstep(-.05,.34,y));c=mix(c,vec3(.30,.34,.62),smoothstep(.3,.95,y));c=mix(c,vec3(.80,.56,.62),smoothstep(0.,-.5,y));
      float s=max(dot(v,sun),0.);c+=vec3(1.,.72,.42)*(pow(s,10.)*.35+pow(s,500.)*1.4);if(y>.02){vec2 p=v.xz/(y+.18)*1.6;float k=n(p)*.55+n(p*2.3)*.3+n(p*5.1)*.15;k=floor(smoothstep(.5,.78,k)*4.)/4.;c=mix(c,vec3(1.,.86,.82),k*.6*smoothstep(.02,.2,y));}return c;}`;

function stairs(add, k) {
  const along = k.axis === 'x', L = along ? k.x1 - k.x0 : k.z1 - k.z0, W = along ? k.z1 - k.z0 : k.x1 - k.x0, H = k.y1 - k.y0, n = Math.round(H / 0.2), cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2;
  for (let i = 0; i < n; i++) { const h = H * (i + 0.5) / n, u = (i + 0.5) / n - 0.5, p = (k.up > 0 ? u : -u) * L; add(along ? boxG(L / n + 0.01, h, W, cx + p, k.y0 + h / 2, cz) : boxG(W, h, L / n + 0.01, cx, k.y0 + h / 2, cz + p), i % 2 ? PAL.stairs : PAL.dais, 0.02); }
  const a = Math.atan2(H, L) * k.up; for (const sd of [-1, 1]) { const g = new THREE.BoxGeometry(Math.hypot(L, H), 0.34, 0.3); g.rotateZ(a); if (!along) g.rotateY(-Math.PI / 2); g.translate(along ? cx : cx + sd * W / 2, (k.y0 + k.y1) / 2 + 0.12, along ? cz + sd * W / 2 : cz); add(g, PAL.trim); }
}
function underside(add, k, rnd) {
  const w = k.x1 - k.x0, d = k.z1 - k.z0; const g = new THREE.ConeGeometry(1, 1, 11, 5).toNonIndexed().rotateX(Math.PI), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); let j = seen.get(q); if (!j) seen.set(q, j = [1 + (rnd() - 0.5) * 0.35, (rnd() - 0.5) * 0.12]); p.setXYZ(i, p.getX(i) * j[0], p.getY(i) + (p.getY(i) < 0.49 ? j[1] : 0), p.getZ(i) * j[0]); }
  g.scale(w * 0.62, w > 30 ? 34 : 18, d * 0.66); g.translate((k.x0 + k.x1) / 2, k.y1 - 1 - (w > 30 ? 17 : 9), 0); add(g, PAL.rock, 0.14);
}
function roof(add, w, d, h, x, y, z, over = 0.9) {
  const g = new THREE.CylinderGeometry(0.42, 1, 1, 4, 1).rotateY(Math.PI / 4); g.scale((w / 2 + over) * Math.SQRT2, h, (d / 2 + over) * Math.SQRT2); g.translate(x, y + h / 2, z); add(g, PAL.roof, 0.08); add(boxG(w * 0.5, 0.4, d * 0.32, x, y + h + 0.15, z), PAL.trim); add(boxG(w + over * 1.5, 0.18, d + over * 1.5, x, y + 0.05, z), PAL.gate);
}
function house(add, lamp, k) {
  const w = k.x1 - k.x0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2; roof(add, w, d, 2, x, k.y1, z);
  for (const sz of [-1, 1]) { for (let i = 0; i <= 3; i++) add(boxG(0.26, 4.4, 0.16, k.x0 + w * i / 3, 2.2, z + sz * (d / 2 + 0.04)), PAL.trim); add(boxG(w, 0.2, 0.18, x, 3.3, z + sz * (d / 2 + 0.05)), PAL.trim); add(boxG(1.6, 2.7, 0.1, x, 1.35, z + sz * (d / 2 + 0.06)), PAL.gate); for (const sx of [-1, 1]) lamp(boxG(1.2, 0.9, 0.08, x + sx * w * 0.33, 2.3, z + sz * (d / 2 + 0.05))); }
  for (const sx of [-1, 1]) for (let i = 0; i <= 2; i++) add(boxG(0.16, 4.4, 0.26, x + sx * (w / 2 + 0.04), 2.2, k.z0 + d * i / 2), PAL.trim);
}
function gallery(add, lamp, k) {
  const w = k.x1 - k.x0, x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2, inner = k.z0 < 0 ? k.z1 : k.z0, s = Math.sign(inner) || 1, f = -Math.sign(z);
  add(boxG(w + 0.3, 0.24, k.z1 - k.z0 + 0.3, x, k.y1 - 0.11, z), PAL.trim); for (let i = 0; i < 6; i++) { const px = k.x0 + 1.6 + i * (w - 3.2) / 5; add(boxG(0.35, 3.4, 0.24, px, 1.7, inner + f * 0.08), PAL.gate); if (i < 5) { add(boxG(2.2, 2, 0.06, px + (w - 3.2) / 10, 1.35, inner + f * 0.02), PAL.roof); if (i % 2) lamp(at(new THREE.OctahedronGeometry(0.2), px + (w - 3.2) / 10, 2.75, inner + f * 0.2)); } }
  roof(add, 5.2, 1, 0.9, x - 6.3 * s * f, 7.2, inner - f * 0.8, 0.5); roof(add, 5.2, 1, 0.9, x + 6.3 * s * f, 7.2, inner - f * 0.8, 0.5);
}
function tree(add, x, y, z, k, rnd) {
  add(at(new THREE.CylinderGeometry(0.14 * k, 0.3 * k, 2.6 * k, 6), x, y + 1.3 * k, z), PAL.trunk); const n = 6; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(), r = i ? 1.25 * k : 0, g = new THREE.IcosahedronGeometry((0.95 + rnd() * 0.5) * k, 0); g.rotateY(rnd() * 3); g.scale(1.15, 0.8, 1.15); add(at(g, x + Math.cos(a) * r, y + (3 + rnd() * 0.9) * k, z + Math.sin(a) * r), i % 2 ? PAL.leaf : PAL.leafD, 0.08); }
}
function decor(add, lamp, rnd) {
  for (const s of [-1, 1]) {                                        // tudo com a mesma simetria do mapa
    for (const [x, z, k] of [[-28, -20.5, 1.25], [-27.5, 20.8, 1.1], [-13.5, 21.2, 0.95], [-52, -14.5, 1.1], [-52, 14.5, 1.1]]) tree(add, x * s, x < -40 ? 2 : 0, z * s, k, rnd);
    for (const [x, z] of [[-20, -7], [-20, 6.6], [-31.4, 0]]) { const X = x * s, Z = z * s; add(boxG(0.7, 0.3, 0.7, X, 0.15, Z), PAL.pillar); add(boxG(0.3, 1.1, 0.3, X, 0.8, Z), PAL.pillar); lamp(boxG(0.42, 0.42, 0.42, X, 1.5, Z)); roof(add, 0.42, 0.42, 0.34, X, 1.72, Z, 0.2); }
    gateArch(add, -37.1 * s, 2, 7.2 * s); gateArch(add, -37.1 * s, 2, -7.2 * s);
    roof(add, 7, 12, 3, -51 * s, 6.9, 0, 1.6); for (const z of [-3.6, 3.6]) add(at(new THREE.CylinderGeometry(0.3, 0.34, 5, 8), -48 * s, 4.5, z), PAL.gate);
    for (let i = 0; i < 24; i++) { const x = -31 + i * 2.6, z = 22.6 * s; if (x > 30.6 || Math.abs(x) < 10.5 && true) continue; add(boxG(0.22, 0.8, 0.22, x, 0.4, z), PAL.trim); add(boxG(2.6, 0.12, 0.14, x + 1.3, 0.74, z), PAL.gate); }
  }
  for (let i = 0; i < 16; i++) {                                    // ilhas distantes com templos
    const a = i / 16 * 6.28 + rnd() * 0.3, r = 95 + rnd() * 90, x = Math.cos(a) * r, z = Math.sin(a) * r, y = -22 + rnd() * 42, k = 5 + rnd() * 9, g = new THREE.ConeGeometry(k, k * 1.7, 7).rotateX(Math.PI); add(at(g, x, y - k * 0.85, z, rnd() * 3), i % 2 ? PAL.rock : PAL.rockD, 0.15); add(at(new THREE.CylinderGeometry(k * 1.02, k, 0.9, 7), x, y + 0.3, z), PAL.grass, 0.1);
    if (i % 3 === 0) { let h = y + 0.7; for (let f = 0; f < 3; f++) { const w = k * (0.8 - f * 0.17); add(boxG(w, 2.4, w, x, h + 1.2, z), PAL.house); roof(add, w, w, 1.1, x, h + 2.4, z, 1); h += 3.3; } } else tree(add, x, y + 0.7, z, 1.6 + rnd(), rnd);
  }
}
function gateArch(add, x, y, z) { for (const s of [-1, 1]) add(boxG(1.3, 4.6, 0.4, x, y + 2.3, z + s * 2.8), PAL.gate); add(boxG(1.5, 0.7, 6.4, x, y + 4.7, z), PAL.gate); add(boxG(1.9, 0.3, 7.2, x, y + 5.2, z), PAL.roof); }

export default {
  fog: [0xe9b9b0, 70, 230], hemi: [0xdcd6ff, 0xb08a86, 2.1], sun: [0xffe0bd, 2.5, [-22, 38, -30]], textures: { ground: groundTexture }, shine: { ground: 0.1 }, floor: ['ground'], glow: 0.12,
  build(b, map) {
    const { rnd } = b, add = (g, c, j) => b.add(g, c, j), lamp = g => b.lamp(g, PAL.lamp);
    for (const k of map.solids) {
      const w = k.x1 - k.x0, h = k.y1 - k.y0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2, z = (k.z0 + k.z1) / 2;
      if (k.t === 'r') { stairs(add, k); continue; }
      if (k.t === 'c') {
        if (k.mat === 'dais') { add(at(new THREE.CylinderGeometry(k.r, k.r + 0.12, k.y1 - k.y0, 32), k.x, (k.y0 + k.y1) / 2, k.z), PAL.dais, 0.02); continue; }
        const gate = k.mat === 'gate'; add(at(new THREE.CylinderGeometry(k.r * (gate ? 0.86 : 0.9), k.r, k.y1 - k.y0, gate ? 8 : 6), k.x, (k.y0 + k.y1) / 2, k.z), PAL[k.mat], 0.05);
        if (!gate) { add(at(new THREE.CylinderGeometry(k.r * 1.35, k.r * 1.1, 0.4, 6), k.x, k.y1 + 0.1, k.z), PAL.trim); lamp(at(new THREE.OctahedronGeometry(0.36), k.x, k.y1 + 0.85, k.z)); }
        else add(at(new THREE.CylinderGeometry(k.r * 1.3, k.r * 1.45, 0.5, 8), k.x, k.y0 + 0.25, k.z), PAL.trim);
        continue;
      }
      if (k.mat === 'ground') { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + x) / 8, (p.getZ(i) + z) / 8); g.translate(x, k.y1, z); b.mesh(g, 'ground'); add(boxG(w, 1.2, d, x, k.y1 - 0.62, z), PAL.stairs, 0.03); underside(add, k, rnd); continue; }
      add(boxG(w, h, d, x, y, z), PAL[k.mat] ?? PAL.wall, 0.03);
      if (k.mat === 'wall') { add(boxG(w + 0.24, 0.22, d + 0.24, x, k.y1 + 0.11, z), PAL.roof); add(boxG(w + 0.08, 0.3, d + 0.08, x, k.y0 + 0.15, z), PAL.trim); }
      if (k.mat === 'crate') { const e = 0.07; for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(boxG(0.16, h + 0.02, 0.16, x + sx * (w / 2 - e), y, z + sz * (d / 2 - e)), PAL.trim); add(boxG(w + 0.05, 0.12, d + 0.05, x, k.y1 - 0.03, z), PAL.trim); }
      if (k.mat === 'house') house(add, lamp, k);
      if (k.mat === 'gallery') gallery(add, lamp, k);
      if (k.mat === 'gate') { add(boxG(w + 0.3, 0.34, d + 1.4, x, k.y1 + 0.17, z), PAL.roof); add(boxG(0.5, 0.45, d - 1.6, x, k.y0 - 1.0, z), PAL.gate); add(boxG(0.62, 0.95, 0.7, x, k.y0 - 0.45, z), PAL.trim); }
    }
    decor(add, lamp, rnd);
    b.scene.add(skyDome(b, SKY, { sun: { value: new THREE.Vector3(-0.55, 0.32, -0.77).normalize() } }, 'uniform vec3 sun;'));
    drift(b, { n: 260, box: [110, 18, 56], fall: 0.5, size: 55, color: '.98,.72,.8', shape: 'c.x*c.x*3.+c.y*c.y>.2' });
  },
};
