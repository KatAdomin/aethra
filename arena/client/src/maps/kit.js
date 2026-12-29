// Ferramentas comuns para desenhar mapas. O Builder junta tudo em poucas malhas: uma por textura, uma de cores e uma de luzes.
import * as THREE from '../../lib/three.module.min.js'; import { mergeGeometries } from '../../lib/BufferGeometryUtils.js'; import { makeRng } from '../../../shared/math.js'; import { track } from '../graphics/textures.js';

export const C = h => new THREE.Color(h);
export const at = (g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
export const boxG = (w, h, d, x, y, z, ry) => at(new THREE.BoxGeometry(w, h, d), x, y, z, ry);
export const cylG = (r0, r1, h, n, x, y, z) => at(new THREE.CylinderGeometry(r0, r1, h, n), x, y, z);
/** Caixa pelos limites, como nos sólidos do mapa. */
export const span = (x0, x1, y0, y1, z0, z1) => boxG(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Barra reta entre dois pontos. */
export function bar(a, b, r, n = 5) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(0.5); return g.translate(m.x, m.y, m.z); }

export function canvasTexture(size, draw, { repeat = true, h = size } = {}) {
  const c = document.createElement('canvas'); c.width = size; c.height = h; draw(c.getContext('2d'), size, h); const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return track(t);
}
/** Granulado para tirar o aspecto liso de uma textura. */
export function grain(x, size, r, n, a = 0.06, big = 6) { x.save(); x.globalAlpha = a; for (let i = 0; i < n; i++) { x.fillStyle = r() < 0.5 ? '#000' : '#fff'; x.fillRect(r() * size, r() * size, 1 + r() * big, 1 + r() * 3); } x.restore(); }
/** Coordenadas de textura pela posição no mundo: a mesma escala em qualquer caixa, sem esticar. */
function worldUV(g, scale) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); if (y >= x && y >= z) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = -p.getZ(i); } else { uv[i * 2] = x > z ? p.getZ(i) : p.getX(i); uv[i * 2 + 1] = p.getY(i); } uv[i * 2] /= scale; uv[i * 2 + 1] /= scale; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export class Builder {
  /** textures: { nome: () => Texture | { map, emissive, basic, opacity } } */
  constructor(scene, textures = {}, size = { x: 118, z: 62 }) { this.size = size; this.scene = scene; this.textures = textures; this.rnd = makeRng(11); this.solid = []; this.glow = []; this.groups = new Map(); this.steps = []; this.mats = new Map(); this.drifts = []; }
  paint(g, color, jitter) {
    g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(color), h = {}, rnd = this.rnd; c.getHSL(h);
    for (let i = 0; i < n; i += 3) { const t = jitter ? C(0).setHSL(h.h, h.s, Math.min(1, h.l * (1 + (rnd() - 0.5) * 2 * jitter))) : c; for (let k = 0; k < 3; k++) t.toArray(a, (i + k) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }
  strip(g, keep) { for (const k of Object.keys(g.attributes)) if (!keep.includes(k)) g.deleteAttribute(k); return g; }
  /** Peça de cor lisa, com sombra. */
  add(g, color, jitter = 0.04) { this.solid.push(this.strip(this.paint(g, color, jitter), ['position', 'normal', 'color'])); }
  /** Peça que brilha: não recebe luz nem névoa. */
  lamp(g, color) { this.glow.push(this.strip(this.paint(g, color, 0), ['position', 'color'])); }
  /** Peça com textura em escala de mundo; color multiplica a textura. */
  tex(key, g, scale = 4, color = 0xffffff) { g = this.paint(g, color, 0); worldUV(g, scale); this.mesh(g, key); }
  /** Peça com as próprias coordenadas de textura. */
  mesh(g, key) { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.color) this.paint(g, 0xffffff, 0); if (!this.groups.has(key)) this.groups.set(key, []); this.groups.get(key).push(this.strip(g, ['position', 'normal', 'uv', 'color'])); }
  /** Função chamada a cada quadro: (t, dt, foco). */
  each(fn) { this.steps.push(fn); }
  step(t, dt, focus) { for (const f of this.steps) f(t, dt, focus); }
  finish() {
    // a arena é separada em quadrados de 60 m e o fundo em fatias: a câmera pula o que não vê, e a distância de renderização corta o mais afastado
    const X = this.size.x + 8, Z = this.size.z + 8;
    const put = (list, mat, cast = true, order = 0) => {
      const parts = new Map(); for (const g of list) { g.computeBoundingSphere(); const { center: c, radius } = g.boundingSphere, far = Math.abs(c.x) > X || Math.abs(c.z) > Z, k = radius > 60 ? 'big' : far ? `f${Math.floor((Math.atan2(c.z, c.x) / Math.PI + 1) * 6)}` : `${Math.round(c.x / 60)},${Math.round(c.z / 60)}`; if (!parts.has(k)) parts.set(k, []); parts.get(k).push(g); }
      for (const [k, part] of parts) { const m = new THREE.Mesh(mergeGeometries(part), mat); m.castShadow = cast && k[0] !== 'f'; m.receiveShadow = true; m.renderOrder = order; this.scene.add(m); } list.length = 0;
    };
    put(this.solid, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); put(this.glow, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false);
    for (const [k, list] of this.groups) {
      let t = this.textures[k](); if (t.isTexture) t = { map: t }; const { map, emissive, basic, alpha, flat } = t, m = basic ? new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: !!alpha, depthWrite: !alpha, blending: alpha === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ map, vertexColors: true, ...emissive ? { emissiveMap: emissive, emissive: 0xffffff } : {} });
      if (t.cut) { m.alphaTest = 0.5; m.side = THREE.DoubleSide; } this.mats.set(k, m); put(list, m, !basic && !flat, alpha ? 1 : 0);
    }
  }
}

// ---- peças comuns dos mapas grandes
const mid = k => [(k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2, (k.z0 + k.z1) / 2];
/** Escada ou rampa em qualquer eixo. each(u, w): desenha o degrau de número u; aqui eles são caixas de cores alternadas. */
export function steps(b, k, a, c, side, n = Math.round((k.y1 - k.y0) / 0.24)) {
  const X = k.axis === 'x', L = X ? k.x1 - k.x0 : k.z1 - k.z0, W = X ? k.z1 - k.z0 : k.x1 - k.x0, H = k.y1 - k.y0, [cx, , cz] = mid(k);
  for (let i = 0; i < n; i++) { const h = H * (i + 0.5) / n, u = ((i + 0.5) / n - 0.5) * L * (k.up > 0 ? 1 : -1); b.add(X ? boxG(L / n + 0.01, h, W, cx + u, k.y0 + h / 2, cz) : boxG(W, h, L / n + 0.01, cx, k.y0 + h / 2, cz + u), i % 2 ? a : c, 0.015); }
  if (side !== undefined) for (const s of [-1, 1]) b.add(tilt(k, new THREE.BoxGeometry(Math.hypot(L, H), 0.26, 0.2), 0.1, s * W / 2), side, 0);
}
/** Coloca uma peça comprida em x sobre a superfície da rampa. */
export function tilt(k, g, up = 0, side = 0) { const X = k.axis === 'x', L = X ? k.x1 - k.x0 : k.z1 - k.z0, H = k.y1 - k.y0, [cx, cy, cz] = mid(k); g.rotateZ(Math.atan2(H, L) * k.up); if (!X) g.rotateY(-Math.PI / 2); g.translate(X ? cx : cx + side, cy + up, X ? cz + side : cz); return g; }
/** Rampa lisa e maciça. */
export function wedge(k) { const X = k.axis === 'x', L = X ? k.x1 - k.x0 : k.z1 - k.z0, W = X ? k.z1 - k.z0 : k.x1 - k.x0, H = k.y1 - k.y0, [cx, , cz] = mid(k), s = new THREE.Shape([[-L / 2, 0], [L / 2, 0], k.up > 0 ? [L / 2, H] : [-L / 2, H]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }).translate(0, 0, -W / 2); if (!X) g.rotateY(-Math.PI / 2); return g.translate(cx, k.y0, cz); }
/** Guarda-corpo: montantes e duas barras. */
export function railing(b, k, c, top = c, gap = 1.6) { const w = k.x1 - k.x0, d = k.z1 - k.z0, [x, , z] = mid(k), X = w > d, L = Math.max(w, d), n = Math.max(1, Math.round(L / gap)), h = k.y1 - k.y0; for (let i = 0; i <= n; i++) { const o = (i / n - 0.5) * (L - 0.1); b.add(boxG(0.09, h, 0.09, X ? x + o : x, k.y0 + h / 2, X ? z : z + o), c, 0); } for (const [y, t] of [[k.y1 - 0.05, 0.12], [k.y0 + h * 0.5, 0.06]]) b.add(boxG(X ? L : t, t, X ? t : L, x, y, z), y > k.y0 + h * 0.6 ? top : c, 0); }
/** Luminárias embaixo de um piso ou telhado. */
export function ceiling(b, k, c, every = 6, size = 1.1) { const w = k.x1 - k.x0, d = k.z1 - k.z0, n = Math.max(+(w > 1.6), Math.floor(w / every)), m = Math.max(+(d > 1.6), Math.floor(d / every)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.lamp(boxG(size, 0.06, size * 0.36, k.x0 + w * (i + 0.5) / n, k.y0 - 0.035, k.z0 + d * (j + 0.5) / m), c); }
/** Molduras de portas e janelas, cantos e frisos de um prédio em que se entra (map.houses). */
export function trims(b, H, { frame, corner = frame, band = frame, lamp, glass, t = 0.5, eave }) {
  const { x0, x1, z0, z1, y, h, F } = H, top = y + h * F;
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) b.add(boxG(0.62, top - y, 0.62, x + (x === x0 ? 0.26 : -0.26), (top + y) / 2, z + (z === z0 ? 0.26 : -0.26)), corner, 0.01);
  for (let f = 1; f <= F; f++) { const Y = y + f * h - 0.16, o = f === F && eave ? eave : 0.08; for (const [w, d, X, Z] of [[x1 - x0 + 2 * o, 0.14 + o, (x0 + x1) / 2, z0 - o / 2 + 0.03], [x1 - x0 + 2 * o, 0.14 + o, (x0 + x1) / 2, z1 + o / 2 - 0.03], [0.14 + o, z1 - z0, x0 - o / 2 + 0.03, (z0 + z1) / 2], [0.14 + o, z1 - z0, x1 + o / 2 - 0.03, (z0 + z1) / 2]]) b.add(boxG(w, 0.3, d, X, Y, Z), band, 0.01); }
  for (const g of H.gaps) {
    const X = g.side === 'n' || g.side === 's', c = g.side === 'n' ? z0 + t / 2 : g.side === 's' ? z1 - t / 2 : g.side === 'w' ? x0 + t / 2 : x1 - t / 2, out = g.side === 'n' || g.side === 'w' ? -1 : 1, H0 = g.hi - g.lo, put = (l, hh, u, v, T = t + 0.16) => X ? boxG(l, hh, T, g.at + u, v, c) : boxG(T, hh, l, c, v, g.at + u);
    for (const s of [-1, 1]) b.add(put(0.14, H0, s * (g.w / 2 - 0.07), (g.lo + g.hi) / 2), frame, 0); b.add(put(g.w + 0.16, 0.16, 0, g.hi - 0.02), frame, 0); if (!g.door) { b.add(put(g.w + 0.2, 0.12, 0, g.lo - 0.02, t + 0.3), frame, 0); if (glass) b.lamp(put(g.w - 0.3, 0.07, 0, g.hi - 0.16, 0.1), glass); }
    else if (lamp && g.lo < y + 0.1) b.lamp(X ? boxG(0.5, 0.18, 0.22, g.at, g.hi + 0.3, c + out * (t / 2 + 0.12)) : boxG(0.22, 0.18, 0.5, c + out * (t / 2 + 0.12), g.hi + 0.3, g.at), lamp);
  }
}

/** Abóbada do céu. body: GLSL com `vec3 sky(vec3 v)`. */
export function skyDome(b, body, uniforms = {}, head = '') {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.9999;}', fragmentShader: `varying vec3 d;${head}${body}void main(){gl_FragColor=vec4(sky(normalize(d)),1.);\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), m); o.frustumCulled = false; b.each((t, dt, f) => { o.position.copy(f); if (uniforms.t) uniforms.t.value = t; }); return o;
}
export const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}';
/** Partículas soltas no ar (pétalas, faíscas, poeira), numa caixa que acompanha a câmera. fall negativo sobe. */
export function drift(b, { n, box: [w, h, d], fall, size, color, shape = 'dot(c,c)>.2', alpha = 0.9, add = false, y = 0 }) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n), u = { t: { value: 0 }, foc: { value: new THREE.Vector2() } }, r = b.rnd; for (let i = 0; i < n; i++) { p.set([(r() - 0.5) * w, r() * h, (r() - 0.5) * d], i * 3); q[i] = r(); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 1));
  const H = h.toFixed(1), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: u, vertexShader: `attribute float q;uniform float t;uniform vec2 foc;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*(${fall.toFixed(2)}+q*${fall.toFixed(2)}),${H});p.x+=sin(t*.6+q*20.)*1.6;p.z+=cos(t*.5+q*30.)*1.2;a=smoothstep(0.,1.,p.y)*smoothstep(${H},${(h - 1).toFixed(1)},p.y)*${alpha.toFixed(2)};p.xz=mod(p.xz-foc+vec2(${(w / 2).toFixed(1)},${(d / 2).toFixed(1)}),vec2(${w.toFixed(1)},${d.toFixed(1)}))-vec2(${(w / 2).toFixed(1)},${(d / 2).toFixed(1)})+foc;p.y+=${y.toFixed(1)};vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=min(9.,(${size.toFixed(1)}+q*${(size * 0.8).toFixed(1)})/-v.z);gl_Position=projectionMatrix*v;}`, fragmentShader: `varying float a;void main(){vec2 c=gl_PointCoord-.5;if(${shape})discard;gl_FragColor=vec4(${color},a);}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; b.scene.add(o); b.drifts.push({ g, n }); b.each((t, dt, f) => { u.t.value = t; if (f) u.foc.value.set(f.x, f.z); });
}
