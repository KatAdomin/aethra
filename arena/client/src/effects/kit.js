// Ferramentas de efeito usadas pelos personagens 13 em diante. As formas e as cores de cada um ficam no arquivo do próprio personagem.
import * as THREE from '../../lib/three.module.min.js';
import { paint as ink } from './ink.js';
import { rand, V, UP, FRONT, col, SPH, energy, basic, heading, slash, wave, ghost, rubble, mergeGeometries } from './parts.js';
export { THREE, rand, V, UP, FRONT, col, SPH, energy, basic, heading, slash, wave, ghost, rubble, mergeGeometries };

export const NEEDLE = new THREE.OctahedronGeometry(1).scale(0.05, 0.05, 1), DROP = new THREE.IcosahedronGeometry(1, 1), ROCK = new THREE.DodecahedronGeometry(1, 0), BOX = new THREE.BoxGeometry(1, 1, 1), QUAD = new THREE.PlaneGeometry(1, 1), HOOP = new THREE.TorusGeometry(1, 0.03, 5, 56), TUBE = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
/** Material com luz da cena, facetado. */
export const lam = (c, e = 0, o) => new THREE.MeshLambertMaterial({ color: c, emissive: e, flatShading: true, transparent: o !== undefined, opacity: o ?? 1 });
/** Põe uma peça em um grupo. */
export const part = (g, geo, mat, x = 0, y = 0, z = 0, s = 1) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); g.add(o); return o; };
/** Forma plana a partir de pontos [x, y], opcionalmente com espessura. */
export const flat = (pts, depth = 0) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); return depth ? new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2) : new THREE.ShapeGeometry(s); };
export const curve = fn => (n, w, k = 5, closed = false) => { class C extends THREE.Curve { getPoint(t, v = new THREE.Vector3()) { const p = fn(t); return v.set(p[0], p[1], p[2]); } } return new THREE.TubeGeometry(new C(), n, w, k, closed); };
/** Fita que dá voltas em torno do eixo vertical. */
export const COIL = curve(t => { const a = t * 10, r = 0.55 + 0.45 * Math.sin(t * Math.PI); return [Math.cos(a) * r, (t - 0.5) * 0.95, Math.sin(a) * r]; })(60, 0.032), LOOP = curve(t => { const a = t * 5.4; return [Math.cos(a), Math.sin(t * 9) * 0.08, Math.sin(a)]; })(40, 0.03);
const face = (o, d) => { o.quaternion.setFromUnitVectors(FRONT, d); return o; };
/** Peça apontada para uma direção. */
export function aimed(fx, geo, mat, p, d, life, fn) { const e = fx.put(geo, mat, p, life, fn); face(e.o, d.clone().normalize()); return e; }
/** Agulhas que partem de um centro. */
export function rays(fx, p, n, r, life, { c = '#ffffff', c2 = c, w = 1, tall = 1, geo = NEEDLE, dir = null } = {}) {
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996 + rand(0.3), d = dir ? dir.clone().add(V(rand(0.7), rand(0.7), rand(0.7))).normalize() : V(Math.cos(a) * q, y * tall, Math.sin(a) * q).normalize(), m = basic(i % 3 ? c : c2, 1), L = r * rand(0.7, 1.05);
    aimed(fx, geo, m, p, d, life * rand(0.8, 1.1), (k, o) => { const g = 1 - (1 - k) ** 3, s = 0.3 + L * 0.13; o.position.copy(p).addScaledVector(d, L * g * 0.75); o.scale.set(s * w * 1.8 * (1 - k), s * w * 1.8 * (1 - k), s * 2 * (1 - k * 0.6)); }); }
}
/** Pedaços que voam, giram e caem. dir define para onde; spread o quanto abre. */
export function bits(fx, p, dir, n, speed, { geo = ROCK, colors = ['#ffffff'], size = 0.1, life = 0.6, fall = 9, spread = 0.7, lit = false, spin = 6, long = 1, o = 1 } = {}) {
  for (let i = 0; i < n; i++) { const v = dir.clone().add(V(rand(spread), rand(spread), rand(spread))).normalize().multiplyScalar(speed * rand(0.45, 1)), c = colors[i % colors.length], m = lit ? lam(c, 0, o) : basic(c, o), s = size * rand(0.6, 1.3), T = life * rand(0.7, 1.15), a = rand(spin), b = rand(spin), r0 = rand(3);
    fx.put(geo, m, p, T, (k, q) => { const t = k * T; q.position.set(p.x + v.x * t, p.y + v.y * t - fall * t * t * 0.5, p.z + v.z * t); q.rotation.set(r0 + a * t, r0 + b * t, 0); q.scale.set(s, s * long, s).multiplyScalar(Math.min(1, (1 - k) * 2.2)); }); }
}
/** Raio reto em camadas, da cor de fora até o branco. */
/** Tubo de luz macio: some nas bordas em vez de mostrar as faces. */
const SOFT = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
const tube = (fx, p, d, L, c, w, life) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(ink(c)) }, k: { value: 1 } }, vertexShader: 'varying vec3 n,v;varying float z;void main(){z=position.z;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,v;varying float z;uniform vec3 c;uniform float k;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c,pow(f,1.6)*.6*k*smoothstep(0.,.12,z)*smoothstep(1.,.92,z));\n#include <colorspace_fragment>\n}' }); aimed(fx, SOFT, m, p, d, life, (k, o) => { o.scale.set(w * (1 - k * 0.7), w * (1 - k * 0.7), L); m.uniforms.k.value = 1 - k; }); };
export function beam(fx, a, b, { c1 = '#ffffff', c2 = '#88aaff', c3 = c2, w = 0.2, life = 0.35, rings = 3, sparks = 24 } = {}) {
  const d = b.clone().sub(a), L = d.length() || 0.01; d.divideScalar(L); if (w > 0.5) tube(fx, a, d, L, c3, w * 1.9, life); else fx.line(a, b, c3, w * 1.8, life); fx.line(a, b, c2, w, life * 0.9); fx.line(a, b, c1, w * 0.45, life * 0.75);
  for (let i = 1; i <= rings; i++) fx.ring(a.clone().addScaledVector(d, i * 1.3), i % 2 ? c2 : c1, w, w * (7 - i), 0.26 + i * 0.05, { y: 0, normal: d });
  for (let i = 0; i < Math.min(sparks, L * 1.2); i++) { const q = a.clone().addScaledVector(d, rand(0.4, L)); fx.glow.add(q.x, q.y, q.z, rand(1.6), rand(1.6), rand(1.6), col(i % 3 ? c2 : c1), 0.16, 0.45, 0, 4); }
}
/** Jato em cone feito de partículas. */
export function jet(fx, p, d, range, angle, colors, n, { size = 0.4, life = 0.42, dark = false, up = 0, alpha = 1 } = {}) { const w = Math.tan(angle * Math.PI / 180); for (let i = 0; i < n; i++) { const q = d.clone().add(V(rand(w), rand(w * 0.7), rand(w))).normalize(), s = range / life * rand(0.7, 1.25); (dark ? fx.dark : fx.glow).add(p.x + q.x * 0.5, p.y + q.y * 0.5, p.z + q.z * 0.5, q.x * s, q.y * s, q.z * s, col(colors[i % colors.length]), size * rand(0.6, 1.3), life * rand(0.7, 1.1), -up, 1.6, alpha); } }
/** Algo que nasce do chão, fica e volta para dentro. */
export function sprout(fx, p, geo, mat, life, { s = 1, delay = 0, tilt = 0, yaw = rand(3.1), rise = 8, sway = 0, own = false, sink = 5 } = {}) {
  const S = Array.isArray(s) ? s : [s, s, s], go = () => { const e = fx.put(geo, mat, p, life, (k, o) => { const h = Math.max(0.01, Math.min(1, k * rise) * Math.min(1, (1 - k) * sink)); o.scale.set(S[0] * Math.min(1, h * 1.4), S[1] * h, S[2] * Math.min(1, h * 1.4)); if (sway) o.rotation.z = tilt + Math.sin(k * 20 + yaw) * sway; }); e.o.rotation.set(0, yaw, tilt, 'YXZ'); e.own = own; e.o.renderOrder = 0; e.o.castShadow = true; }; delay ? fx.later(delay, go) : go();
}
/** Fita girando em volta de alguém. */
export function coil(fx, ch, life, { r0 = 0.5, r1 = 1, y = 1, c = '#ffffff', spin = 9, geo = COIL, o = 0.95, h = 1 } = {}) { const m = basic(c, o); return fx.put(geo, m, ch.root.position.clone(), life, (k, q, dt) => { const p = ch.root.position, s = r0 + (r1 - r0) * k; q.position.set(p.x, p.y + y, p.z); q.rotation.y += spin * dt; q.scale.set(s, s * h, s); m.opacity = o * Math.min(1, k * 6, (1 - k) * 3); }); }
/** Repete enquanto a pessoa existir em cena. */
export const during = (fx, ch, time, every, fn) => { if (ch) for (let t = 0, i = 0; t < time; t += every, i++) { const n = i; fx.later(t, () => { if (ch.root.parent && ch.root.visible) fn(ch.root.position, n); }); } };
/** Fora da partida (vitrine) não há voo: o efeito aparece por este tempo. */
const SHOW = 2.2;
/** Como during e put, mas enquanto dura o voo: quem desce antes da hora leva o efeito junto (ch.aloft vem do estado, ver game.js). */
export function soaring(fx, ch, time, every, fn) { let was = false; for (let t = 0, i = 0; t < time; t += every, i++) { const n = i; fx.later(t, () => { const up = ch.aloft ?? n * every < SHOW; was ||= up; if ((up || !was && n * every < 0.6) && ch.root.parent && ch.root.visible) fn(ch.root.position, n); }); } }
export function landing(fx, ch, e, tail = 0.4) { let was = false; const fn = e.fn; e.fn = (k, o, dt) => { const up = ch.aloft ?? e.t < SHOW; was ||= up; if (!up && (was || e.t > 0.6) && e.t < e.life - tail) e.t = e.life - tail; fn(Math.min(1, e.t / e.life), o, dt); }; return e; }
/** Abre em a segundos e fecha nos últimos b. */
export const span = (k, T, a = 0.35, b = 0.4) => Math.max(0.001, Math.min(1, k * T / a) * Math.min(1, (1 - k) * T / b));
/** Figura plana virada para a câmera, que sobe e some (símbolos). */
export function sign(fx, geo, color, p, life, { s = 0.4, up = 1, grow = 6, o = 1, spin = 0 } = {}) { const m = basic(color, o); m.depthTest = true; return fx.put(geo, m, p.clone(), life, (k, q) => { q.position.set(p.x, p.y + up * k, p.z); if (fx.camera) q.quaternion.copy(fx.camera.quaternion); if (spin) q.rotateZ(spin * k); q.scale.setScalar(s * Math.min(1, k * grow)); m.opacity = o * Math.min(1, (1 - k) * 3); }); }

// ---- áreas no chão e paredes de luz: o desenho vem em GLSL. Disponível: p (−1 a 1), r (raio), a (ângulo), t (tempo), c1 e c2. Deve pôr a cor em q e a força em m.
const DISC = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), NOISE = 'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';
const END = 'gl_FragColor=vec4(q,1.);\n#include <colorspace_fragment>\n m*=k;gl_FragColor=vec4(gl_FragColor.rgb*m,m*body);}';
const paint = (c1, c2, uni, body) => ({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: rand(0, 9) }, k: { value: 0 }, c1: { value: new THREE.Color(ink(c1)) }, c2: { value: new THREE.Color(ink(c2)) }, body: { value: body }, ...uni } });
export function floor(R, c1, c2, glsl, body = 0.9) { const m = new THREE.ShaderMaterial({ ...paint(c1, c2, {}, body), vertexShader: 'varying vec2 p;void main(){p=vec2(position.x,-position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;uniform vec3 c1,c2;uniform float t,k,body;${NOISE}void main(){float r=length(p),a=atan(p.y,p.x),m=0.;vec3 q=c1;${glsl}m*=1.-smoothstep(.985,1.,r);${END}` }), o = new THREE.Mesh(DISC, m); o.scale.setScalar(R); o.position.y = 0.09; o.renderOrder = 2; return o; }
/** Parede circular: u.x dá a volta, u.y sobe de 0 a 1. */
export function wall(R, h, c1, c2, glsl, body = 0.85) { const m = new THREE.ShaderMaterial({ ...paint(c1, c2, {}, body), vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform vec3 c1,c2;uniform float t,k,body;${NOISE}void main(){float m=0.;vec3 q=c1;${glsl}${END}` }), o = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 56, 1, true).translate(0, 0.5, 0), m); o.userData.own = true; o.scale.set(R, h, R); o.renderOrder = 3; return o; }
/** Avança o tempo dos desenhos de uma entidade e acende/apaga nas pontas. */
export const glowUp = (e, list, dt, { rise = 4, fall = 3, k = 1 } = {}) => { const f = Math.min(1, e.t * rise, Math.max(0, e.life) * fall); for (const o of list) { const u = o.material.uniforms; u.t.value += dt; u.k.value = f * k; } return f; };
/** Entidade que anda: segue a última posição avisada pelo servidor. Devolve a velocidade. */
export function follow(e, k, dt, turn = true) { const p = e.o.position, x = p.x, z = p.z; p.x += (e.tx - p.x) * k; p.y += (e.ty - p.y) * k; p.z += (e.tz - p.z) * k; if (turn) { const d = e.tyaw - e.o.rotation.y; e.o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * k; } return Math.hypot(p.x - x, p.z - z) / Math.max(dt, 0.001); }
/** Ponto sorteado dentro de um círculo. */
export const within = (p, R, y = 0.1) => { const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * R; return V(p.x + Math.cos(a) * r, p.y + y, p.z + Math.sin(a) * r); };
export const chest = (p, y = 1.1) => V(p.x, p.y + y, p.z);
/** Golpe corpo a corpo: espera a mão chegar e desenha o arco na frente. */
export const swipe = (fx, ch, def, draw) => fx.later(def.primary.hitDelay * 0.55, () => { const p = ch.root.position, yaw = ch.root.rotation.y, d = heading(yaw), o = chest(p); draw(o, yaw, d, def.primary.range, o.clone().addScaledVector(d, def.primary.range * 0.55)); });

// ---- modelos de poucas faces: várias peças coloridas fundidas em uma malha só (um desenho por objeto).
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 10), CONE = new THREE.ConeGeometry(1, 1, 8), BALL = new THREE.IcosahedronGeometry(1, 2);
export const clay = (e = 0) => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, emissive: e });
/** Peça: [forma, cor, x, y, z, escala, [giroX, giroY, giroZ]]. */
export function sculpt(list) {
  return mergeGeometries(list.map(([geo, c, x = 0, y = 0, z = 0, s = 1, r = [0, 0, 0]]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), k = Array.isArray(s) ? s : [s, s, s], q = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...k))); for (let i = 0; i < n; i++) q.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }));
}
/** Desenho no chão que dura um tempo e, se `ch` vier, anda junto. */
export function area(fx, p, R, c1, c2, glsl, life, { body = 0.9, ch = null, rise = 6, fall = 4, y = 0.09, grow = 0 } = {}) {
  const f = floor(R, c1, c2, glsl, body), u = f.material.uniforms, e = fx.put(f.geometry, f.material, p, life, (k, o, dt) => { u.t.value += dt; u.k.value = Math.min(1, k * rise, (1 - k) * fall); const q = ch?.root.parent ? ch.root.position : p; o.position.set(q.x, q.y + y, q.z); if (grow) o.scale.setScalar(R * Math.min(1, k * grow)); }); e.o.scale.setScalar(R); e.o.renderOrder = 2; return e;
}
/** Peça que acompanha alguém: fn(k, peça, dt, posição, giro). */
export const ride = (fx, ch, geo, mat, life, fn) => fx.put(geo, mat, ch.root.position.clone(), life, (k, o, dt) => { const p = ch.root.position; o.visible = ch.root.visible; o.position.copy(p); o.rotation.set(0, ch.root.rotation.y, 0); fn(k, o, dt, p, ch.root.rotation.y); });
