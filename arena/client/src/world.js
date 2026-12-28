// Desenho do mapa: a forma vem de shared/maps (a mesma da colisão); aqui entram materiais, enfeites, céu e luz.
import * as THREE from '../lib/three.module.min.js'; import { mergeGeometries } from '../lib/BufferGeometryUtils.js'; import { makeRng } from '../../shared/math.js';
import { CONFIG } from '../../shared/config.js';

const C = h => new THREE.Color(h);
const PAL = { ground: 0xcfc2b8, dais: 0xe6dccf, stairs: 0xbfb1a8, wall: 0xe9e2da, crate: 0xa9784f, house: 0xefe6da, gallery: 0xd4c6ba, gate: 0xc8423a, pillar: 0xddd2c6, roof: 0x4d5d78, trim: 0x5b4038, rock: 0x8c7f8c, rockD: 0x6a6076, leaf: 0xf3a9bd, leafD: 0xe28aa6, trunk: 0x5a4238, lamp: 0xffd58a, grass: 0x9fb07a };
export const TEAM = { ally: 0x3fa9ff, enemy: 0xff4757, neutral: 0xf3ead8 };

function painted(g, color, jitter = 0.05, rnd = Math.random) {
  g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.computeVertexNormals(); const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(color), h = {}; c.getHSL(h);
  for (let i = 0; i < n; i += 3) { const t = C(0).setHSL(h.h, h.s, Math.min(1, h.l * (1 + (rnd() - 0.5) * 2 * jitter))); for (let k = 0; k < 3; k++) t.toArray(a, (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const at = (g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
const boxG = (w, h, d, x, y, z, ry) => at(new THREE.BoxGeometry(w, h, d), x, y, z, ry);

function groundTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = makeRng(5); x.fillStyle = '#d6cac0'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const o = j % 2 * 64, l = 205 + r() * 26 | 0; x.fillStyle = `rgb(${l},${l - 11},${l - 20})`; for (const dx of [0, -512]) x.fillRect(i * 128 + o + 2 + dx, j * 128 + 2, 124, 124); }
  x.globalAlpha = 0.05; for (let i = 0; i < 500; i++) { x.fillStyle = r() < 0.5 ? '#000' : '#fff'; x.fillRect(r() * 512, r() * 512, 2 + r() * 14, 2 + r() * 4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class World {
  constructor(map, { shadows = true } = {}) {
    this.map = map; this.scene = new THREE.Scene(); const s = this.scene, rnd = makeRng(11), G = [], glow = [];
    const add = (g, c, j) => G.push(painted(g, c, j, rnd)), lamp = g => glow.push(painted(g, PAL.lamp, 0, rnd));
    s.fog = new THREE.Fog(0xe9b9b0, 70, 230); this.sky(s); this.lights(s, shadows);
    const floors = [];
    for (const k of map.solids) {
      const w = k.x1 - k.x0, h = k.y1 - k.y0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2, z = (k.z0 + k.z1) / 2;
      if (k.t === 'r') { this.stairs(add, k); continue; }
      if (k.t === 'c') {
        if (k.mat === 'dais') { add(at(new THREE.CylinderGeometry(k.r, k.r + 0.12, k.y1 - k.y0, 32), k.x, (k.y0 + k.y1) / 2, k.z), PAL.dais, 0.02); continue; }
        const gate = k.mat === 'gate'; add(at(new THREE.CylinderGeometry(k.r * (gate ? 0.86 : 0.9), k.r, k.y1 - k.y0, gate ? 8 : 6), k.x, (k.y0 + k.y1) / 2, k.z), PAL[k.mat], 0.05);
        if (!gate) { add(at(new THREE.CylinderGeometry(k.r * 1.35, k.r * 1.1, 0.4, 6), k.x, k.y1 + 0.1, k.z), PAL.trim); lamp(at(new THREE.OctahedronGeometry(0.36), k.x, k.y1 + 0.85, k.z)); }
        else add(at(new THREE.CylinderGeometry(k.r * 1.3, k.r * 1.45, 0.5, 8), k.x, k.y0 + 0.25, k.z), PAL.trim);
        continue;
      }
      if (k.mat === 'ground') { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + x) / 8, (p.getZ(i) + z) / 8); g.translate(x, k.y1, z); floors.push(g); add(boxG(w, 1.2, d, x, k.y1 - 0.62, z), PAL.stairs, 0.03); this.underside(add, k, rnd); continue; }
      add(boxG(w, h, d, x, y, z), PAL[k.mat] ?? PAL.wall, 0.03);
      if (k.mat === 'wall') { add(boxG(w + 0.24, 0.22, d + 0.24, x, k.y1 + 0.11, z), PAL.roof); add(boxG(w + 0.08, 0.3, d + 0.08, x, k.y0 + 0.15, z), PAL.trim); }
      if (k.mat === 'crate') { const e = 0.07; for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(boxG(0.16, h + 0.02, 0.16, x + sx * (w / 2 - e), y, z + sz * (d / 2 - e)), PAL.trim); add(boxG(w + 0.05, 0.12, d + 0.05, x, k.y1 - 0.03, z), PAL.trim); }
      if (k.mat === 'house') this.house(add, lamp, k);
      if (k.mat === 'gallery') this.gallery(add, lamp, k);
      if (k.mat === 'gate') { add(boxG(w + 0.3, 0.34, d + 1.4, x, k.y1 + 0.17, z), PAL.roof); add(boxG(0.5, 0.45, d - 1.6, x, k.y0 - 1.0, z), PAL.gate); add(boxG(0.62, 0.95, 0.7, x, k.y0 - 0.45, z), PAL.trim); }
    }
    this.decor(add, lamp, rnd);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), body = new THREE.Mesh(mergeGeometries(G), mat); body.castShadow = body.receiveShadow = true; s.add(body);
    const fl = new THREE.Mesh(mergeGeometries(floors), new THREE.MeshLambertMaterial({ map: groundTexture() })); fl.receiveShadow = true; s.add(fl);
    s.add(new THREE.Mesh(mergeGeometries(glow), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
    this.objective(s); this.pickups(s); this.barriers(s); this.petals(s, rnd);
  }
  sky(s) {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: new THREE.Vector3(-0.55, 0.32, -0.77).normalize() } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.9999;}',
      fragmentShader: `varying vec3 d;uniform vec3 sun;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(vec3(.98,.70,.58),vec3(.66,.52,.76),smoothstep(-.05,.34,y));c=mix(c,vec3(.30,.34,.62),smoothstep(.3,.95,y));c=mix(c,vec3(.80,.56,.62),smoothstep(0.,-.5,y));
      float s=max(dot(v,sun),0.);c+=vec3(1.,.72,.42)*(pow(s,10.)*.35+pow(s,500.)*1.4);if(y>.02){vec2 p=v.xz/(y+.18)*1.6;float k=n(p)*.55+n(p*2.3)*.3+n(p*5.1)*.15;k=floor(smoothstep(.5,.78,k)*4.)/4.;c=mix(c,vec3(1.,.86,.82),k*.6*smoothstep(.02,.2,y));}gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), m); this.dome.frustumCulled = false; s.add(this.dome);
  }
  lights(s, shadows) {
    s.add(new THREE.HemisphereLight(0xdcd6ff, 0xb08a86, 2.1)); const d = this.sun = new THREE.DirectionalLight(0xffe0bd, 2.5); d.position.set(-22, 38, -30); s.add(d, d.target);
    if (shadows) { d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 5; c.far = 110; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.035; }
  }
  stairs(add, k) {
    const along = k.axis === 'x', L = along ? k.x1 - k.x0 : k.z1 - k.z0, W = along ? k.z1 - k.z0 : k.x1 - k.x0, H = k.y1 - k.y0, n = Math.round(H / 0.2), cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2;
    for (let i = 0; i < n; i++) { const h = H * (i + 0.5) / n, u = (i + 0.5) / n - 0.5, p = (k.up > 0 ? u : -u) * L; add(along ? boxG(L / n + 0.01, h, W, cx + p, k.y0 + h / 2, cz) : boxG(W, h, L / n + 0.01, cx, k.y0 + h / 2, cz + p), i % 2 ? PAL.stairs : PAL.dais, 0.02); }
    const a = Math.atan2(H, L) * k.up; for (const sd of [-1, 1]) { const g = new THREE.BoxGeometry(Math.hypot(L, H), 0.34, 0.3); g.rotateZ(a); if (!along) g.rotateY(-Math.PI / 2); g.translate(along ? cx : cx + sd * W / 2, (k.y0 + k.y1) / 2 + 0.12, along ? cz + sd * W / 2 : cz); add(g, PAL.trim); }
  }
  underside(add, k, rnd) {
    const w = k.x1 - k.x0, d = k.z1 - k.z0; const g = new THREE.ConeGeometry(1, 1, 11, 5).toNonIndexed().rotateX(Math.PI), p = g.attributes.position, seen = new Map();
    for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); let j = seen.get(q); if (!j) seen.set(q, j = [1 + (rnd() - 0.5) * 0.35, (rnd() - 0.5) * 0.12]); p.setXYZ(i, p.getX(i) * j[0], p.getY(i) + (p.getY(i) < 0.49 ? j[1] : 0), p.getZ(i) * j[0]); }
    g.scale(w * 0.62, w > 30 ? 34 : 18, d * 0.66); g.translate((k.x0 + k.x1) / 2, k.y1 - 1 - (w > 30 ? 17 : 9), 0); add(g, PAL.rock, 0.14);
  }
  roof(add, w, d, h, x, y, z, over = 0.9) {
    const g = new THREE.CylinderGeometry(0.42, 1, 1, 4, 1).rotateY(Math.PI / 4); g.scale((w / 2 + over) * Math.SQRT2, h, (d / 2 + over) * Math.SQRT2); g.translate(x, y + h / 2, z); add(g, PAL.roof, 0.08); add(boxG(w * 0.5, 0.4, d * 0.32, x, y + h + 0.15, z), PAL.trim); add(boxG(w + over * 1.5, 0.18, d + over * 1.5, x, y + 0.05, z), PAL.gate);
  }
  house(add, lamp, k) {
    const w = k.x1 - k.x0, d = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2; this.roof(add, w, d, 2, x, k.y1, z);
    for (const sz of [-1, 1]) { for (let i = 0; i <= 3; i++) add(boxG(0.26, 4.4, 0.16, k.x0 + w * i / 3, 2.2, z + sz * (d / 2 + 0.04)), PAL.trim); add(boxG(w, 0.2, 0.18, x, 3.3, z + sz * (d / 2 + 0.05)), PAL.trim); add(boxG(1.6, 2.7, 0.1, x, 1.35, z + sz * (d / 2 + 0.06)), PAL.gate); for (const sx of [-1, 1]) lamp(boxG(1.2, 0.9, 0.08, x + sx * w * 0.33, 2.3, z + sz * (d / 2 + 0.05))); }
    for (const sx of [-1, 1]) for (let i = 0; i <= 2; i++) add(boxG(0.16, 4.4, 0.26, x + sx * (w / 2 + 0.04), 2.2, k.z0 + d * i / 2), PAL.trim);
  }
  gallery(add, lamp, k) {
    const w = k.x1 - k.x0, x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2, inner = k.z0 < 0 ? k.z1 : k.z0, s = Math.sign(inner) || 1, f = -Math.sign(z);
    add(boxG(w + 0.3, 0.24, k.z1 - k.z0 + 0.3, x, k.y1 - 0.11, z), PAL.trim); for (let i = 0; i < 6; i++) { const px = k.x0 + 1.6 + i * (w - 3.2) / 5; add(boxG(0.35, 3.4, 0.24, px, 1.7, inner + f * 0.08), PAL.gate); if (i < 5) { add(boxG(2.2, 2, 0.06, px + (w - 3.2) / 10, 1.35, inner + f * 0.02), PAL.roof); if (i % 2) lamp(at(new THREE.OctahedronGeometry(0.2), px + (w - 3.2) / 10, 2.75, inner + f * 0.2)); } }
    this.roof(add, 5.2, 1, 0.9, x - 6.3 * s * f, 7.2, inner - f * 0.8, 0.5); this.roof(add, 5.2, 1, 0.9, x + 6.3 * s * f, 7.2, inner - f * 0.8, 0.5);
  }
  tree(add, x, y, z, k, rnd) {
    add(at(new THREE.CylinderGeometry(0.14 * k, 0.3 * k, 2.6 * k, 6), x, y + 1.3 * k, z), PAL.trunk); const n = 6; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(), r = i ? 1.25 * k : 0, g = new THREE.IcosahedronGeometry((0.95 + rnd() * 0.5) * k, 0); g.rotateY(rnd() * 3); g.scale(1.15, 0.8, 1.15); add(at(g, x + Math.cos(a) * r, y + (3 + rnd() * 0.9) * k, z + Math.sin(a) * r), i % 2 ? PAL.leaf : PAL.leafD, 0.08); }
  }
  decor(add, lamp, rnd) {
    for (const s of [-1, 1]) {                                        // tudo com a mesma simetria do mapa
      for (const [x, z, k] of [[-28, -20.5, 1.25], [-27.5, 20.8, 1.1], [-13.5, 21.2, 0.95], [-52, -14.5, 1.1], [-52, 14.5, 1.1]]) this.tree(add, x * s, x < -40 ? 2 : 0, z * s, k, rnd);
      for (const [x, z] of [[-20, -7], [-20, 6.6], [-31.4, 0]]) { const X = x * s, Z = z * s; add(boxG(0.7, 0.3, 0.7, X, 0.15, Z), PAL.pillar); add(boxG(0.3, 1.1, 0.3, X, 0.8, Z), PAL.pillar); lamp(boxG(0.42, 0.42, 0.42, X, 1.5, Z)); this.roof(add, 0.42, 0.42, 0.34, X, 1.72, Z, 0.2); }
      this.gateArch(add, -37.1 * s, 2, 7.2 * s); this.gateArch(add, -37.1 * s, 2, -7.2 * s);
      this.roof(add, 7, 12, 3, -51 * s, 6.9, 0, 1.6); for (const z of [-3.6, 3.6]) add(at(new THREE.CylinderGeometry(0.3, 0.34, 5, 8), -48 * s, 4.5, z), PAL.gate);
      for (let i = 0; i < 24; i++) { const x = -31 + i * 2.6, z = 22.6 * s; if (x > 30.6 || Math.abs(x) < 10.5 && true) continue; add(boxG(0.22, 0.8, 0.22, x, 0.4, z), PAL.trim); add(boxG(2.6, 0.12, 0.14, x + 1.3, 0.74, z), PAL.gate); }
    }
    for (let i = 0; i < 16; i++) {                                    // ilhas distantes com templos
      const a = i / 16 * 6.28 + rnd() * 0.3, r = 95 + rnd() * 90, x = Math.cos(a) * r, z = Math.sin(a) * r, y = -22 + rnd() * 42, k = 5 + rnd() * 9, g = new THREE.ConeGeometry(k, k * 1.7, 7).rotateX(Math.PI); add(at(g, x, y - k * 0.85, z, rnd() * 3), i % 2 ? PAL.rock : PAL.rockD, 0.15); add(at(new THREE.CylinderGeometry(k * 1.02, k, 0.9, 7), x, y + 0.3, z), PAL.grass, 0.1);
      if (i % 3 === 0) { let h = y + 0.7; for (let f = 0; f < 3; f++) { const w = k * (0.8 - f * 0.17); add(boxG(w, 2.4, w, x, h + 1.2, z), PAL.house); this.roof(add, w, w, 1.1, x, h + 2.4, z, 1); h += 3.3; } } else this.tree(add, x, y + 0.7, z, 1.6 + rnd(), rnd);
    }
  }
  gateArch(add, x, y, z) { for (const s of [-1, 1]) add(boxG(1.3, 4.6, 0.4, x, y + 2.3, z + s * 2.8), PAL.gate); add(boxG(1.5, 0.7, 6.4, x, y + 4.7, z), PAL.gate); add(boxG(1.9, 0.3, 7.2, x, y + 5.2, z), PAL.roof); }
  objective(s) {
    const o = this.map.objective, r = CONFIG.objective.radius; this.objU = { c: { value: C(TEAM.neutral) }, t: { value: 0 }, k: { value: 0 }, kc: { value: C(TEAM.neutral) } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.objU, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform vec3 c,kc;uniform float t,k;void main(){float r=length(p)/${r.toFixed(2)},a=atan(p.y,p.x);float e=smoothstep(.93,.96,r)*step(r,1.);float g=smoothstep(.985,1.,abs(cos(a*8.+t*.4)))*smoothstep(.5,.6,r)*step(r,.86);float w=smoothstep(.02,.0,abs(fract(r*1.-t*.12)-.5))*.35*step(r,.93);float f=step(r,.9)*step(.84,r)*step((a+3.14159)/6.28318,k);vec3 col=mix(c,kc,f);gl_FragColor=vec4(col*1.25,max(max(e*.95,g*.6),max(w,max(f,.09*step(r,1.)))));}` });
    const d = new THREE.Mesh(new THREE.CircleGeometry(r, 64), m); d.rotation.x = -Math.PI / 2; d.position.set(o.x, o.y + 0.03, o.z); d.renderOrder = 1; s.add(d);
    this.core = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), new THREE.MeshBasicMaterial({ color: TEAM.neutral, transparent: true, opacity: 0.92 })); this.core.position.set(o.x, 7.2, o.z); this.core.scale.y = 1.5; s.add(this.core);
    this.ringM = new THREE.MeshBasicMaterial({ color: TEAM.neutral }); this.rings = [1.7, 2.3].map((q, i) => { const m2 = new THREE.Mesh(new THREE.TorusGeometry(q, 0.055, 6, 40), this.ringM); m2.position.copy(this.core.position); m2.rotation.x = 1.2 + i; s.add(m2); return m2; });
  }
  pickups(s) {
    this.packs = this.map.packs.map(k => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x7dffb0 }), z = k.big ? 1.35 : 1; g.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.2), m), new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), m)); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * z, 0.9 * z, 0.14, 8), new THREE.MeshLambertMaterial({ color: 0x5b6b78, flatShading: true })); b.position.set(k.x, k.y + 0.07, k.z); s.add(b); g.scale.setScalar(z); g.position.set(k.x, k.y + 1, k.z); s.add(g); return g; });
    this.padM = new THREE.MeshBasicMaterial({ color: 0x8fe8ff, transparent: true, opacity: 0.85 }); this.padR = []; for (const p of this.map.pads) for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(p.r * (1 - i * 0.22), 0.05, 5, 24), this.padM); r.rotation.x = Math.PI / 2; r.position.set(p.x, 0.08, p.z); r.userData.i = i; s.add(r); this.padR.push(r); }
  }
  barriers(s) { this.barrier = [-1, 1].map(k => { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }); for (const z of [-7.2, 7.2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.6), m); p.rotation.y = Math.PI / 2; p.position.set(37.1 * k, 4.3, z); s.add(p); } return m; }); }
  setTeam(team) { this.barrier[team].color.set(TEAM.ally); this.barrier[1 - team].color.set(TEAM.enemy); }
  petals(s, rnd) {
    const n = 260, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([(rnd() - 0.5) * 110, rnd() * 18, (rnd() - 0.5) * 56], i * 3); q[i] = rnd(); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 1)); this.petalU = { t: { value: 0 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.petalU, vertexShader: 'attribute float q;uniform float t;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*(.5+q*.5),18.);p.x+=sin(t*.6+q*20.)*1.6;p.z+=cos(t*.5+q*30.)*1.2;a=smoothstep(0.,1.,p.y)*.9;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=min(9.,(55.+q*45.)/-v.z);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){vec2 c=gl_PointCoord-.5;if(c.x*c.x*3.+c.y*c.y>.2)discard;gl_FragColor=vec4(.98,.72,.8,a);}' });
    const o = new THREE.Points(g, m); o.frustumCulled = false; s.add(o);
  }
  /** obj: {owner,cap,capTeam,contested,lock}; team: equipe do jogador local. */
  update(t, dt, focus, obj, team, packs) { const near = Math.hypot(focus.x - this.map.objective.x, focus.z - this.map.objective.z) < 13; this.core.visible = !near; for (const r of this.rings) r.visible = !near;
    this.dome.position.copy(focus); this.petalU.t.value = t; this.sun.target.position.copy(focus); this.sun.position.set(focus.x - 22, focus.y + 38, focus.z - 30);
    const col = k => k < 0 ? TEAM.neutral : k === team ? TEAM.ally : TEAM.enemy; this.objU.t.value = t;
    if (obj) { const c = C(col(obj.owner)); if (obj.lock > 0) c.multiplyScalar(0.55); if (obj.contested && Math.sin(t * 10) > 0) c.set(0xffd76a); this.objU.c.value.lerp(c, 0.12); this.core.material.color.copy(this.objU.c.value); this.ringM.color.copy(this.objU.c.value); this.objU.k.value = obj.cap; this.objU.kc.value.set(col(obj.capTeam)); }
    this.core.rotation.y = t * 0.8; this.core.position.y = 7.2 + Math.sin(t * 1.4) * 0.2; this.rings.forEach((r, i) => { r.rotation.z = t * (0.5 + i * 0.3); r.rotation.y = t * (i ? -0.4 : 0.6); r.position.y = this.core.position.y; });
    this.packs.forEach((g, i) => { g.visible = !packs || !!packs[i]; g.rotation.y = t * 1.8; g.position.y = this.map.packs[i].y + 1 + Math.sin(t * 2 + i) * 0.1; }); for (const r of this.padR) r.position.y = 0.08 + ((t * 0.9 + r.userData.i * 0.33) % 1) * 0.8;
  }
}
