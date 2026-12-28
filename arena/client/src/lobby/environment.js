// Cenário do lobby: um terraço de madeira sobre as nuvens, ao entardecer.
// Tudo é gerado aqui e unido em poucas malhas, para o lobby custar menos que uma partida.
import * as THREE from '../../lib/three.module.min.js';
import { mergeGeometries } from '../../lib/BufferGeometryUtils.js';
import { makeRng } from '../../../shared/math.js';
import { DENSITY } from '../graphics/levels.js';

const COLORS = { plank: 0x8a5a48, beam: 0xc8423a, dark: 0x4a3038, roof: 0x3d4a68, stone: 0xd9cdc2, stone2: 0xb3a49d, screen: 0xf5e3cd, rock: 0x77698a, grass: 0x8f9f7c, leaf: 0xf3a9bd, leaf2: 0xe28aa6, trunk: 0x5a4238, wall: 0xe9d8d0, lamp: 0xffd08a };
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}';

/** Pinta uma geometria com cor por face, com pequena variação de brilho. */
function paint(geo, color, jitter, rnd) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.computeVertexNormals();
  const n = g.attributes.position.count, out = new Float32Array(n * 3), base = new THREE.Color(color), c = new THREE.Color();
  for (let i = 0; i < n; i += 3) { c.copy(base).multiplyScalar(1 + (rnd() - 0.5) * 2 * jitter); for (let k = 0; k < 3; k++) c.toArray(out, (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

export class LobbyEnvironment {
  constructor(scene) {
    const rnd = makeRng(23), solid = [], far = [], glow = [];
    this.scene = scene; this.time = { value: 0 }; this.tint = { value: new THREE.Color('#6fd3ff') };
    const box = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z);
    const add = (g, c, j = 0.05) => solid.push(paint(g, COLORS[c], j, rnd)), away = (g, c, j = 0.06) => far.push(paint(g, COLORS[c], j, rnd)), lamp = g => glow.push(paint(g, COLORS.lamp, 0, rnd));

    // piso de tábuas e base do personagem
    for (let i = 0; i < 22; i++) add(box(0.82, 0.16, 12.5, -9 + i * 0.86, -0.5, 0.4), 'plank', 0.1);
    add(box(19.4, 0.5, 0.35, 0, -0.62, -5.9), 'dark'); add(box(18.9, 0.1, 12.3, 0, -0.62, 0.4), 'dark'); add(new THREE.CylinderGeometry(1.95, 2.15, 0.2, 40).translate(0, -0.34, 0), 'stone2', 0.03); add(new THREE.CylinderGeometry(1.3, 1.45, 0.24, 36).translate(0, -0.12, 0), 'stone', 0.03);

    // colunas, vigas e beiral
    for (const x of [-7.4, -3.7, 3.7, 7.4]) { add(new THREE.CylinderGeometry(0.17, 0.2, 5.4, 10).translate(x, 2.2, -5.3), 'beam'); add(new THREE.CylinderGeometry(0.28, 0.32, 0.4, 10).translate(x, -0.24, -5.3), 'dark'); }
    add(box(17.4, 0.3, 0.3, 0, 4.35, -5.3), 'beam'); add(box(18.4, 0.34, 0.4, 0, 4.95, -5.3), 'beam'); add(box(20, 0.22, 2.4, 0, 5.25, -5.0), 'roof'); add(box(20.6, 0.14, 0.3, 0, 5.16, -6.1), 'dark');
    for (const x of [-5.5, 0, 5.5]) add(box(0.3, 0.32, 0.3, x, 4.65, -5.3), 'dark');
    // guarda-corpo entre as colunas, aberto no meio
    for (const [a, b] of [[-7.4, -3.7], [3.7, 7.4]]) { const m = (a + b) / 2, w = b - a; add(box(w, 0.12, 0.12, m, 0.62, -5.3), 'beam'); add(box(w, 0.09, 0.09, m, 0.2, -5.3), 'beam'); for (let i = 1; i < 5; i++) add(box(0.09, 1, 0.09, a + w * i / 5, 0.12, -5.3), 'beam'); }
    // biombos nas laterais
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const x = s * (7.9 + i * 0.28), z = -3.6 + i * 2.3, r = s * -1.42; add(box(2.2, 3.6, 0.1, x, 1.4, z, r), 'dark'); lamp(box(1.96, 3.3, 0.13, x, 1.42, z, r)); // papel iluminado por trás
      for (let k = 1; k < 4; k++) add(box(2.0, 0.05, 0.17, x, -0.25 + k * 0.84, z, r), 'dark'); add(box(0.05, 3.3, 0.17, x, 1.42, z, r), 'dark');
    }
    // cerejeira ao lado do terraço
    const tree = (px, py, pz, k, put) => { put(new THREE.CylinderGeometry(0.13 * k, 0.3 * k, 3 * k, 6).rotateZ(0.12).translate(px, py + 1.4 * k, pz), 'trunk'); for (let i = 0; i < 8; i++) { const a = i * 0.785 + rnd(), r = i ? 1.35 * k : 0; put(new THREE.IcosahedronGeometry((0.85 + rnd() * 0.55) * k, 0).scale(1.2, 0.75, 1.2).translate(px + Math.cos(a) * r, py + (3 + rnd()) * k, pz + Math.sin(a) * r), i % 2 ? 'leaf' : 'leaf2', 0.07); } };
    tree(-8.2, -0.6, -8.4, 1.35, add);

    // ilhas distantes com pagodes
    const island = (x, y, z, k, floors) => {
      away(new THREE.ConeGeometry(4.4 * k, 7 * k, 9).rotateX(Math.PI).translate(x, y - 3.6 * k, z), 'rock', 0.12); away(new THREE.CylinderGeometry(4.5 * k, 4.3 * k, 0.5 * k, 9).translate(x, y, z), 'grass');
      for (let i = 0; i < floors; i++) { const w = (2.5 - i * 0.42) * k, h = y + (0.2 + i * 1.65) * k; away(box(w, 1.2 * k, w, x, h + 0.6 * k, z), 'wall'); away(new THREE.CylinderGeometry(0.35, 1, 1, 4).rotateY(Math.PI / 4).scale(w, 0.55 * k, w).translate(x, h + 1.45 * k, z), 'roof'); lamp(box(w * 0.3, 0.5 * k, w + 0.05, x, h + 0.6 * k, z)); }
      if (!floors) tree(x, y, z, k, away);
    };
    island(15, 0, -44, 1.5, 3); island(-19, 3, -62, 1.9, 4); island(-8, -3, -34, 0.7, 0); island(31, 6, -80, 2, 2); island(6, 5, -95, 1.6, 1);

    const lit = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.solid = new THREE.Mesh(mergeGeometries(solid), lit); this.solid.receiveShadow = true;
    this.far = new THREE.Mesh(mergeGeometries(far), lit);
    this.glow = new THREE.Mesh(mergeGeometries(glow), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    scene.add(this.solid, this.far, this.glow); scene.fog = new THREE.Fog(0xd99a9c, 26, 130);
    this.sky(); this.clouds(); this.lanterns(); this.petals(rnd);
  }
  sky() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { tint: this.tint }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 tint;${NOISE}
      void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(vec3(.97,.60,.47),vec3(.55,.34,.55),smoothstep(-.02,.26,y));c=mix(c,vec3(.13,.12,.34),smoothstep(.2,.75,y));
      vec3 s=normalize(vec3(.17,.075,-1.));float a=acos(clamp(dot(v,s),-1.,1.));c+=vec3(.55,.26,.12)*exp(-a*4.);c=mix(c,vec3(1.,.90,.74),smoothstep(.108,.102,a));
      if(y>0.){vec2 p=v.xz/(y+.16)*1.3;float k=n(p)*.6+n(p*2.4)*.4;k=floor(smoothstep(.52,.8,k)*3.)/3.;c=mix(c,vec3(1.,.72,.66),k*.42*smoothstep(.03,.2,y));}
      c=mix(c,tint,.10*exp(-pow((y-.05)*6.,2.)));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), m); this.dome.renderOrder = -2; this.scene.add(this.dome);
  }
  clouds() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.time }, vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `varying vec3 w;uniform float t;${NOISE}
      void main(){vec2 p=w.xz*.045+vec2(t*.012,0.);float k=n(p)*.5+n(p*2.1+3.)*.3+n(p*4.3)*.2;k=floor(smoothstep(.22,.72,k)*5.)/5.;float r=length(w.xz);
      vec3 c=mix(vec3(.50,.30,.50),vec3(1.,.72,.62),k);c=mix(c,vec3(.97,.62,.50),smoothstep(40.,170.,r));gl_FragColor=vec4(c,smoothstep(6.,20.,r)*smoothstep(196.,150.,r));
      #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(new THREE.CircleGeometry(198, 48).rotateX(-Math.PI / 2), m); o.position.y = -7; o.renderOrder = -1; this.scene.add(o);
  }
  lanterns() {
    const paper = new THREE.MeshBasicMaterial({ color: 0xffb066, fog: false }), cap = new THREE.MeshLambertMaterial({ color: COLORS.dark }), body = new THREE.SphereGeometry(0.27, 12, 8).scale(1, 1.18, 1), ring = new THREE.CylinderGeometry(0.13, 0.13, 0.07, 10), cord = new THREE.CylinderGeometry(0.01, 0.01, 1, 4).translate(0, 0.5, 0);
    this.lamps = [-5.6, -4.6, -2.5, 2.5, 4.6, 5.6].map((x, i) => {
      const g = new THREE.Group(), L = [0.5, 0.95, 0.45, 0.5, 0.95, 0.45][i], b = new THREE.Mesh(body, paper), up = new THREE.Mesh(ring, cap), dn = new THREE.Mesh(ring, cap), c = new THREE.Mesh(cord, cap);
      b.position.y = -L - 0.32; up.position.y = -L; dn.position.y = -L - 0.64; c.scale.y = L; c.position.y = -L; g.add(b, up, dn, c); g.position.set(x, 4.2, -5.1); this.scene.add(g); return g;
    });
  }
  petals(rnd) {
    const n = 90, p = new Float32Array(n * 3), q = new Float32Array(n), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { p.set([(rnd() - 0.5) * 18, rnd() * 7, -7 + rnd() * 9], i * 3); q[i] = rnd(); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 1)); this.dpr = { value: 1 };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.time, r: this.dpr }, vertexShader: 'attribute float q;uniform float t,r;varying float a,s;void main(){vec3 p=position;p.y=mod(p.y-t*(.22+q*.25),7.)-.4;p.x=mod(p.x+t*(.18+q*.2)+9.,18.)-9.+sin(t*.8+q*20.)*.35;p.z+=cos(t*.6+q*30.)*.3;s=t*(.8+q)+q*6.;a=smoothstep(-.4,.2,p.y)*smoothstep(6.6,5.,p.y);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=min(16.,(38.+q*30.)/-v.z)*r;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a,s;void main(){vec2 c=gl_PointCoord-.5;float k=cos(s),j=sin(s);c=mat2(k,-j,j,k)*c;if(c.x*c.x*4.+c.y*c.y>.2)discard;gl_FragColor=vec4(.98,.72,.8,a*.95);}' });
    const o = this.fall = new THREE.Points(g, m); o.frustumCulled = false; this.scene.add(o);
  }
  graphics(g) { this.far.visible = g.distance > 0; this.fall.geometry.setDrawRange(0, Math.round(90 * DENSITY[g.particles])); }
  update(t) { this.time.value = t; this.lamps.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.05; g.rotation.x = Math.sin(t * 0.7 + i) * 0.035; }); }
}
