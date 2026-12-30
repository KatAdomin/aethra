// Movimentos usados pelos surgimentos e eliminações da Formação: brotar, cair, orbitar, espalhar, raio torto. Os objetos vêm de shapes.js.
import { THREE, V, rand, col, SPH, energy, area, wall, beam } from '../effects/kit.js';
import { actor, solid } from '../effects/curses.js';
import { shape } from './shapes.js';

/** Formas claras ganham luz própria, para não ficarem cinza no lado da sombra. */
const LIGHT = { feather: 0x8f8a78, crystal: 0x2f5a70, ice: 0x2f5a70, receipt: 0x5a564c, star: 0x4a3a08, rung: 0x5a4a20, halo: 0x4a3a08, heart: 0x4a0f28, petal: 0x40202c, sky: 0x203a58, jelly: 0x182850, tentacle: 0x303a58, coin: 0x3a2804, link: 0x20242e };
const body = (g, geo) => { const m = solid(g, typeof geo === 'string' ? shape(geo) : geo); if (LIGHT[geo]) m.material.emissive.set(LIGHT[geo]); return m; };
export const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), out = k => 1 - (1 - k) ** 3, back = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
/** Ponto acima do chão. */
export const up = (p, y = 1.05, x = 0, z = 0) => V(p.x + x, p.y + y, p.z + z);
/** Giro que vira uma peça para quem olha. */
export const seen = (fx, p, other = 0) => { const e = fx.camera?.position; return e ? Math.atan2(e.x - p.x, e.z - p.z) : other; };
export const wait = (fx, t, fn) => fx.later(t, fn);
/** Objeto livre: fn(segundos, objeto, dt). Some sozinho no fim. */
export function prop(fx, geo, p, life, fn, delay = 0) { fx.later(delay, () => { const g = new THREE.Group(); body(g, geo); g.position.set(p.x, p.y, p.z); g.scale.setScalar(0.001); actor(fx, g, life, (k, o, dt) => fn(k * life, o, dt)); }); }
/** Brota do chão, balança ao chegar e volta para dentro. slide: sobe inteiro em vez de crescer. */
export function rise(fx, geo, p, { x = 0, z = 0, s = 1, yaw = 0, tilt = 0, lean = 0, life = 1.5, delay = 0, t0 = 0.24, slide = 0, end = 0.28, turn = 0 } = {}) {
  prop(fx, geo, p, life, (t, o) => { const h = back(seg(t, 0, t0)), d = seg(t, life - end, life), k = Math.max(0.001, h * (1 - d * d)); o.position.set(p.x + x, p.y - (slide ? slide * (1 - k) : 0), p.z + z); o.rotation.set(lean, yaw + turn * t, tilt, 'YXZ'); slide ? o.scale.setScalar(s) : o.scale.set(s * Math.min(1, k * 1.5), s * k, s * Math.min(1, k * 1.5)); }, delay);
}
/** Cai do céu, para no lugar e depois encolhe. hit roda na batida. */
export function drop(fx, geo, p, { x = 0, y = 0, z = 0, from = 7, side = 0, t = 0.24, life = 1.3, s = 1, rot = [0, 0, 0], spin = 0, delay = 0, end = 0.25, hit } = {}) {
  prop(fx, geo, p, life, (q, o) => { const k = seg(q, 0, t), h = 1 - k * k, d = seg(q, life - end, life), w = q > t ? Math.sin((q - t) * 60) * Math.exp(-(q - t) * 14) * 0.05 : 0; o.position.set(p.x + x + side * h, p.y + y + from * h, p.z + z); o.rotation.set(rot[0] + w + spin * h, rot[1], rot[2] + w); o.scale.setScalar(Math.max(0.001, s * (1 - d * d))); }, delay); if (hit) fx.later(delay + t, hit);
}
/** Espalha em dois arcos, um de cada lado: nada fica entre o personagem e quem olha, pela frente ou pelas costas. */
export const flanks = (n, fn, open = 0.62) => { for (let i = 0; i < n; i++) { const s = i % 2 ? Math.PI : 0, m = Math.ceil(n / 2); fn(i, s + ((i >> 1) / Math.max(1, m - 1) - 0.5) * (Math.PI - open * 2)); } };
/** Um anel de coisas: fn(i, ângulo). */
export const around = (n, fn, a0 = 0, a1 = 6.2832) => { for (let i = 0; i < n; i++) fn(i, a0 + (a1 - a0) * i / n); };
/** Várias peças girando em volta de um ponto, do raio r0 ao r1 e da altura y0 à y1. pose: como cada uma fica virada, a cada quadro. */
export function orbit(fx, geo, p, n, { r0 = 1.6, r1 = 0.6, y0 = 1, y1 = 1, s = 1, life = 1, spin = 7, delay = 0, wave = 0, stack = 0, turns = 1, pose = null, grow = 6, end = 5, make = null } = {}) {
  fx.later(delay, () => { const g = new THREE.Group(), L = Array.from({ length: n }, (_, i) => make ? make(g, i) : body(g, geo)); g.position.set(p.x, p.y, p.z); actor(fx, g, life, (k, o, dt) => { L.forEach((m, i) => { const q = i / n, a = q * 6.2832 * turns + spin * k * life, e = out(k), r = r0 + (r1 - r0) * e; m.position.set(Math.cos(a) * r, y0 + (y1 - y0) * e + stack * q + Math.sin(a * 2 + k * 6) * wave, Math.sin(a) * r); m.rotation.y = Math.PI / 2 - a - (spin < 0 ? 0 : Math.PI) + Math.PI / 2; m.scale.setScalar(Math.max(0.001, s * Math.min(1, k * grow, (1 - k) * end))); pose?.(m, a, k, i, dt); }); }); });
}
/** Peças lançadas, que giram e caem. */
export function fling(fx, geo, p, n, { speed = 5, lift = 4, fall = 12, s = 0.3, life = 0.9, spin = 8, y = 1, delay = 0, r = 0, dir = null, wide = 1 } = {}) {
  fx.later(delay, () => { const g = new THREE.Group(), L = Array.from({ length: n }, (_, i) => { const m = body(g, geo), a = i / n * 6.283 + rand(0.4), v = speed * rand(0.55, 1); m.userData.v = [Math.cos(a) * v * wide + (dir ? dir.x * speed : 0), lift * rand(0.5, 1.1), Math.sin(a) * v * wide + (dir ? dir.z * speed : 0), rand(spin), rand(spin), a]; m.userData.s = s * rand(0.7, 1.2); return m; }); g.position.set(p.x, p.y + y, p.z);
    actor(fx, g, life, k => { const t = k * life; for (const m of L) { const [x, h, z, a, b, w] = m.userData.v; m.position.set(Math.cos(w) * r + x * t, Math.max(0.05 - y, h * t - fall * t * t / 2), Math.sin(w) * r + z * t); m.rotation.set(a * t, b * t, a); m.scale.setScalar(m.userData.s * Math.min(1, (1 - k) * 4)); } }); });
}
/** Peças que descem balançando, como pena. */
export function drift(fx, geo, p, n, { r = 1.2, y = 3.2, life = 1.8, s = 0.4, delay = 0 } = {}) {
  fx.later(delay, () => { const g = new THREE.Group(), L = Array.from({ length: n }, (_, i) => { const m = body(g, geo); m.userData.q = [i / n * 6.283 + rand(0.5), r * rand(0.3, 1), y * rand(0.55, 1.05), rand(3)]; return m; }); g.position.set(p.x, p.y, p.z); actor(fx, g, life, k => { for (const m of L) { const [a, d, h, f] = m.userData.q, t = k * life, w = Math.sin(t * 4 + f); m.position.set(Math.cos(a) * d + w * 0.25, h * (1 - k * 0.92) + 0.06, Math.sin(a) * d); m.rotation.set(1.2 + w * 0.5, a + t, w * 0.8); m.scale.setScalar(s * Math.min(1, k * 8, (1 - k) * 5)); } }); });
}
/** Esfera de energia com o caminho na mão: fn(segundos, objeto). */
export function orb(fx, c1, c2, life, fn, k0 = 1.1) { const m = energy(c1, c2, k0); fx.put(SPH, m, V(0, -9, 0), life, (k, o, dt) => { m.uniforms.t.value += dt; fn(k * life, o, k); }); }
/** Raio torto de a até b. */
export function bolt(fx, a, b, c, w = 0.05, life = 0.28, n = 6, jag = 0.35) { let q = a.clone(); for (let i = 1; i <= n; i++) { const e = a.clone().lerp(b, i / n); if (i < n) e.add(V(rand(jag), rand(jag * 0.5), rand(jag))); fx.line(q, e, c, w * (1 - i / n * 0.45), life * rand(0.8, 1.15)); q = e; } }
/** Raios que saem para todos os lados. */
export function storm(fx, p, n, R, cs, { w = 0.05, life = 0.3, flat = 0.6 } = {}) { around(n, (i, a) => { const h = rand(-0.4, 1) * flat, L = R * rand(0.65, 1); bolt(fx, p, V(p.x + Math.cos(a) * L, p.y + h * L, p.z + Math.sin(a) * L), cs[i % cs.length], w, life, 5, 0.45); }); }
/** Batida no chão: dois anéis, poeira e luz. */
export function thud(fx, p, c1, c2, R = 2.4, dust = '#cbbfae') { fx.ring(p, c1, 0.3, R, 0.42); fx.ring(p, c2, 0.2, R * 0.66, 0.34); fx.burst(up(p, 0.15), dust, 18, 5, 0.42, 0.55, { dark: true, up: 1.2, grav: 3, alpha: 0.75 }); fx.burst(up(p, 0.3), c2, 14, 7, 0.13, 0.4); }
/** Rachaduras acesas no chão. */
export const crack = (fx, p, R, c1, c2, life = 1.2) => area(fx, p, R, c1, c2, 'float w=ns(p*4.)*.55,c=abs(fract((a+3.1416)*1.114+w)-.5),l=1.-smoothstep(.0,.05+.06*(1.-r),c*r*1.5),z=1.-smoothstep(.0,.03,abs(r-.45-ns(p*5.)*.25));m=max(l*(1.-r*r),z*.5*(1.-r));q=mix(c2,c1,l*(1.-r));', life, { rise: 16 });
/** Coluna de desenho em pé. */
export function column(fx, p, R, h, c1, c2, glsl, life, { grow = 5, spin = 0, body = 0.85, wide = 0 } = {}) { const f = wall(R, h, c1, c2, glsl, body), u = f.material.uniforms, S = f.scale.clone(), e = fx.put(f.geometry, f.material, p, life, (k, o, dt) => { u.t.value += dt; u.k.value = Math.min(1, k * 8, (1 - k) * 4); const q = out(Math.min(1, k * grow)); o.scale.set(S.x * (1 + wide * k), S.y * q, S.z * (1 + wide * k)); o.rotation.y += spin * dt; }); e.own = true; e.o.renderOrder = 3; }
// o ruído é lido em volta de um círculo, para o desenho fechar sem emenda
const LAP = 'vec2 o=vec2(cos(u.x*6.28318),sin(u.x*6.28318));';
export const WATER = LAP + 'float s=ns(o*3.4+vec2(0.,u.y*4.-t*6.)),e=ns(o*6.+vec2(t*2.,0.));m=(.3+.6*smoothstep(.35,.8,s))*(1.-smoothstep(.7+e*.2,.95,u.y));q=mix(c1,c2,smoothstep(.5,.85,s));';
export const FIRE = LAP + 'float s=ns(o*2.6+vec2(0.,u.y*3.-t*5.))*.65+ns(o*6.+vec2(3.,u.y*6.-t*8.))*.35,f=s*1.25+.12-u.y*1.05;m=smoothstep(.12,.5,f)*.85;q=mix(c1,c2,smoothstep(.4,.95,f));';
export const WIND = LAP + 'float s=fract(u.x*5.+u.y*2.4-t*1.6),g=smoothstep(.0,.35,s)*(1.-smoothstep(.55,.95,s));m=.55*g*(.35+.65*ns(o*3.+vec2(-t*4.,u.y*6.)))*(1.-smoothstep(.75,1.,u.y))*smoothstep(0.,.08,u.y);q=mix(c1,c2,g*u.y);';
/** Feixe que desce do céu. */
export const shaft = (fx, p, c1, c2, w = 0.8, life = 0.6, h = 9) => beam(fx, V(p.x, p.y + h, p.z), V(p.x, p.y, p.z), { c1, c2, c3: c2, w, life, rings: 0, sparks: 16 });
/** Muitos pedacinhos (flakes.js) saindo de um ponto. */
export function puff(fx, kind, q, n, cs, { speed = 4, lift = 2.5, size = 0.2, life = 1, r = 0.3, grav = 4, drag = 1.2, sway = 0 } = {}) { const F = fx.flakes(kind); for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = speed * rand(0.4, 1); F.add(q.x + Math.cos(a) * r, q.y + rand(-0.4, 0.4), q.z + Math.sin(a) * r, Math.cos(a) * v, rand(0.2, 1) * lift, Math.sin(a) * v, cs[i % cs.length], size * rand(0.7, 1.25), life * rand(0.7, 1.15), { grav, drag, sway }); } }
/** Fila de pedacinhos em espiral, subindo. */
export function swirl(fx, kind, p, cs, { life = 0.9, rate = 70, r0 = 1.4, r1 = 0.5, h = 2.4, size = 0.2, v = 3 } = {}) { const F = fx.flakes(kind); let n = 0; fx.list.push({ o: null, t: 0, life, fn: (k, _, dt = 0) => { for (n += dt * rate; n > 1; n--) { const a = k * 12 + (Math.random() < 0.5 ? Math.PI : 0) + rand(0.4), r = r0 + (r1 - r0) * k; F.add(p.x + Math.cos(a) * r, p.y + 0.1 + k * h, p.z + Math.sin(a) * r, -Math.sin(a) * v, rand(0.4, 1.4), Math.cos(a) * v, cs[Math.random() * cs.length | 0], size * rand(0.7, 1.2), rand(0.6, 1.1), { grav: 1.4, drag: 1.8, sway: 0.5 }); } } }); }
/** Fumaça escura rente ao chão. */
export const smoke = (fx, p, cs, n = 20, v = 3) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.283), s = v * rand(0.4, 1); fx.dark.add(p.x + Math.cos(a) * 0.3, p.y + rand(0, 0.5), p.z + Math.sin(a) * 0.3, Math.cos(a) * s, rand(0.3, 1.6), Math.sin(a) * s, col(cs[i % cs.length]), rand(0.35, 0.7), rand(0.6, 1), -0.6, 2, 0.8); } };
