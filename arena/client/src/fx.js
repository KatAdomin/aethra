// Efeitos visuais: partículas, ondas, esferas de energia, projéteis e criaturas invocadas.
import * as THREE from '../lib/three.module.min.js'; import { mergeGeometries } from '../lib/BufferGeometryUtils.js'; import { CHARACTERS } from '../../shared/characters/index.js';
import { rand, V, UP, col, SPH, energy, basic } from './effects/parts.js'; import { SIGNATURES } from './effects/index.js'; import { wear, worn, paint } from './effects/ink.js'; import { themeOf, extra } from './effects/skins.js'; import { Flakes } from './cosmetics/flakes.js'; import { Lamps } from './graphics/lamps.js'; import { DENSITY } from './graphics/levels.js';
const tmp = new THREE.Vector3();

class Particles {
  constructor(scene, n, additive) {
    this.n = n; this.i = 0; this.density = 1; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n); this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.L = new Float32Array(n).fill(1); this.g = new Float32Array(n); this.sz = new Float32Array(n); this.dr = new Float32Array(n); this.al = new Float32Array(n);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('c', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('s', new THREE.BufferAttribute(this.s, 1));
    this.u = { h: { value: 800 } }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: 'attribute vec4 c;attribute float s;uniform float h;varying vec4 k;void main(){k=c;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(s*h/-v.z,0.,220.);gl_Position=s<=0.?vec4(2.,2.,2.,1.):projectionMatrix*v;}', fragmentShader: `varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.25,d)*k.a;gl_FragColor=vec4(${additive ? 'mix(k.rgb,vec3(1.),smoothstep(.55,.0,d)*.75)' : 'k.rgb'},a);\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*a,a*${additive ? '.72' : '1.'});}` });
    this.o = new THREE.Points(g, m); this.o.frustumCulled = false; this.o.renderOrder = additive ? 6 : 5; scene.add(this.o);
  }
  add(x, y, z, vx, vy, vz, color, size, life, grav = 0, drag = 1.5, alpha = 1) { if (this.density < 1 && Math.random() > this.density) return; const i = this.i = (this.i + 1) % this.n, j = i * 3; this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz; this.c[i * 4] = color.r; this.c[i * 4 + 1] = color.g; this.c[i * 4 + 2] = color.b; this.al[i] = alpha; this.sz[i] = size; this.l[i] = this.L[i] = life; this.g[i] = grav; this.dr[i] = drag; }
  update(dt) {
    for (let i = 0; i < this.n; i++) { if (this.l[i] <= 0) { this.s[i] = 0; continue; } this.l[i] -= dt; const j = i * 3, k = Math.max(0, this.l[i] / this.L[i]), d = Math.exp(-this.dr[i] * dt); this.v[j] *= d; this.v[j + 1] = this.v[j + 1] * d - this.g[i] * dt; this.v[j + 2] *= d; this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt; this.s[i] = this.sz[i] * (0.35 + 0.65 * k); this.c[i * 4 + 3] = this.al[i] * Math.min(1, k * 1.6); }
    for (const a of ['position', 'c', 's']) this.geo.attributes[a].needsUpdate = true;
  }
}
const RING = new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), DISC = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), NAIL = mergeGeometries([new THREE.CylinderGeometry(0.022, 0.008, 0.42, 6).rotateX(-Math.PI / 2), new THREE.CylinderGeometry(0.06, 0.06, 0.03, 8).rotateX(Math.PI / 2).translate(0, 0, -0.21)]), BLADE = new THREE.OctahedronGeometry(1).scale(0.045, 0.16, 0.55), CONE = new THREE.ConeGeometry(1, 1, 28, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2);
/** Fera de sombra: corpo facetado com pernas articuladas. */
function makeHound(color) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x1c1a33, flatShading: true, emissive: 0x14122a }), e = new THREE.MeshBasicMaterial({ color }), add = (geo, x, y, z, p = g, mt = m) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const body = add(new THREE.CylinderGeometry(0.2, 0.27, 1, 7).rotateX(Math.PI / 2), 0, 0.72, 0); add(new THREE.IcosahedronGeometry(0.3, 0), 0, 0.78, 0.42); const head = new THREE.Group(); head.position.set(0, 1.0, 0.68); g.add(head);
  add(new THREE.BoxGeometry(0.28, 0.26, 0.32), 0, 0, 0, head); add(new THREE.CylinderGeometry(0.07, 0.13, 0.34, 5).rotateX(Math.PI / 2), 0, -0.05, 0.3, head); for (const s of [-1, 1]) { add(new THREE.ConeGeometry(0.08, 0.26, 4), 0.1 * s, 0.22, -0.05, head).rotation.z = -0.2 * s; add(new THREE.SphereGeometry(0.035, 6, 5), 0.09 * s, 0.04, 0.17, head, e); }
  add(new THREE.OctahedronGeometry(0.055), 0, 0.14, 0.17, head, e); const tail = add(new THREE.ConeGeometry(0.09, 0.7, 5).rotateX(-Math.PI / 2 - 0.5), 0, 0.95, -0.72), legs = [];
  for (const [x, z] of [[-0.17, 0.4], [0.17, 0.4], [-0.17, -0.4], [0.17, -0.4]]) { const l = new THREE.Group(); l.position.set(x, 0.65, z); g.add(l); add(new THREE.CylinderGeometry(0.085, 0.045, 0.66, 5), 0, -0.32, 0, l); legs.push(l); }
  return { g, legs, head, tail, body };
}
/** Efeitos em andamento. Cada um guarda a tinta da skin que valia quando começou, para continuar com ela até acabar. */
class Queue extends Array { push(e) { e.ink = worn(); return super.push(e); } }
export class Effects {
  constructor(scene, camera = null) { this.scene = scene; this.camera = camera; this.find = () => null; this.glow = new Particles(scene, 2200, true); this.dark = new Particles(scene, 900, false); this.lamps = new Lamps(scene); this.list = new Queue(); this.shots = new Map(); this.ents = new Map(); this.pools = new Map(); this.shake = 0; this.time = 0; }
  /** Opções gráficas: menos partículas por efeito e se os golpes iluminam em volta. */
  graphics(g) { this.density = this.glow.density = this.dark.density = DENSITY[g.particles]; for (const p of this.pools.values()) p.density = this.density; this.lamps.set(g.lights > 1); }
  // ---- peças básicas
  /** Pétalas ou cacos: 'petal' | 'shard'. A malha só é criada quando alguém usa. */
  flakes(kind) { if (!this.pools.has(kind)) { const p = new Flakes(this.scene, kind); p.density = this.density ?? 1; this.pools.set(kind, p); } return this.pools.get(kind); }
  /** Faz algo daqui a t segundos. */
  later(t, fn) { if (t <= 0) return void fn(); this.list.push({ o: null, t: 0, life: t, fn: k => { if (k >= 1) fn(); } }); }
  put(geo, mat, pos, life, fn) { const o = new THREE.Mesh(geo, mat); o.position.copy(pos); o.renderOrder = 4; this.scene.add(o); const e = { o, t: 0, life, fn }; fn?.(0, o, 0); this.list.push(e); return e; }
  burst(p, color, n, speed, size, life, { grav = 0, up = 0, drag = 2, dark = false, alpha = 1, spread = 0 } = {}) { if (!dark && n > 11) this.lamps.flash(p, color, Math.min(11, 3 + n * 0.22), life * 0.7); const c = col(color), S = dark ? this.dark : this.glow; for (let i = 0; i < n; i++) { const a = rand(0, 6.283), z = rand(), r = Math.sqrt(1 - z * z), k = speed * rand(0.35, 1); S.add(p.x + rand(spread), p.y + rand(spread), p.z + rand(spread), Math.cos(a) * r * k, z * k + up, Math.sin(a) * r * k, c, size * rand(0.6, 1.2), life * rand(0.6, 1.1), grav, drag, alpha); } }
  ring(p, color, r0, r1, life, { y = 0.08, o = 0.9, dark = false, normal = null } = {}) { const m = basic(color, o); return this.put(RING, m, V(p.x, p.y + y, p.z), life, (k, q) => { q.scale.setScalar(r0 + (r1 - r0) * (1 - (1 - k) ** 3)); m.opacity = o * (1 - k); if (normal) q.quaternion.setFromUnitVectors(UP, normal); }); }
  ball(p, c1, c2, r0, r1, life, k0 = 1) { if (r1 > 0.9) this.lamps.flash(p, c2, Math.min(18, 5 * r1), life); const m = energy(c1, c2, k0, r1 > 0.9 ? 0 : 1); return this.put(SPH, m, p, life, (k, q, dt) => { q.scale.setScalar(r0 + (r1 - r0) * (1 - (1 - k) ** 3)); m.uniforms.t.value += dt; m.uniforms.k.value = k0 * (1 - k); }); }
  disc(p, color, r, life, { o = 0.35, dark = false, grow = 0.15 } = {}) { const m = basic(color, o); return this.put(DISC, m, V(p.x, p.y + 0.06, p.z), life, (k, q) => { q.scale.setScalar(r * Math.min(1, k / grow + 0.05)); m.opacity = o * Math.min(1, (1 - k) * 4); }); }
  line(a, b, color, w, life) { const m = basic(color, 0.9), L = a.distanceTo(b), g = this.put(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), m, a.clone().lerp(b, 0.5), life, (k, q) => { q.scale.set(w * (1 - k), L, w * (1 - k)); m.opacity = 1 - k; }); g.own = true; g.o.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); }
  cone(p, dir, color, range, angle, life) { const m = basic(color, 0.5), e = this.put(CONE, m, p, life, (k, q) => { const s = range * (1 - (1 - k) ** 3), w = Math.tan(angle * Math.PI / 180) * s; q.scale.set(w, w, s); m.opacity = 0.5 * (1 - k); }); e.o.quaternion.setFromUnitVectors(V(0, 0, -1), dir.clone().negate()); }
  jolt(v, p, cam) { const d = cam ? cam.distanceTo(p) : 0; this.shake = Math.min(1, this.shake + v * Math.max(0, 1 - d / 26)); }
  trail(ch, color, n = 1, dark = false) { const t = themeOf(ch.skin); if (t && worn() !== t.ink) return wear(t.ink, () => this.trail(ch, color, n, dark)); for (let i = 0; i < n; i++) { const p = ch.root.position; (dark ? this.dark : this.glow).add(p.x + rand(0.3), p.y + rand(0.1, 1.6), p.z + rand(0.3), 0, rand(0.2, 0.8), 0, col(color), rand(0.12, 0.3), rand(0.25, 0.5), 0, 1, dark ? 0.6 : 0.8); } }

  // ---- projéteis (o servidor avisa nascimento e fim; o caminho é reto)
  shoot(id, hero, slot, p, v, own, ch) { const t = themeOf(ch?.skin); wear(t?.ink, () => this.fire(id, hero, slot, p, v, own, ch)); const s = this.shots.get(id); if (s) s.theme = t; }
  fire(id, hero, slot, p, v, own, ch) {
    const old = this.shots.get(id); if (old) { this.scene.remove(old.o); this.free(old.o); }        // quicou: segue do novo ponto
    const def = CHARACTERS[hero], act = slot ? def.abilities[slot - 1] : def.primary, ab = act.wave || act, own3d = SIGNATURES[hero]?.shot, C = def.colors, s = { bounced: !!old, big: old?.big, hero, slot, ab, p: V(...p), v: V(...v), t: 0, life: (ab.life || (ab.range || 20) / ab.speed) + 0.25, own, ch }; let o;
    if (own3d) o = own3d(this, s);
    else if (ab.behavior === 'piercingSphere') { o = new THREE.Group(); const a = new THREE.Mesh(SPH, energy('#c48bff', '#5a1fff', 1)), b = new THREE.Mesh(SPH, energy('#ffffff', '#a06bff', 1)), c = new THREE.Mesh(SPH, basic(0x7a3bff, 0.16)); a.scale.setScalar(ab.radius * 0.85); b.scale.setScalar(ab.radius * 0.45); c.scale.setScalar(ab.radius * 1.25); o.add(a, b, c); s.e = [a, b]; }
    else if (ab.behavior === 'pullField') { o = new THREE.Mesh(SPH, energy('#bfeaff', '#1667ff', 1.3)); o.scale.setScalar(0.32); s.e = [o]; }
    else if (ab.fx === 'orb') { o = new THREE.Group(); const a = new THREE.Mesh(SPH, basic('#ffffff', 1)), b = new THREE.Mesh(SPH, energy('#8fe0ff', '#1b7dff', 0.9)); a.scale.set(0.09, 0.09, 0.2); b.scale.set(0.2, 0.2, 0.34); o.add(a, b); }
    else if (ab.fx === 'blade') { o = new THREE.Group(); const a = new THREE.Mesh(BLADE, new THREE.MeshBasicMaterial({ color: 0x15122c })), b = new THREE.Mesh(BLADE, basic(C.main, 0.7)); b.scale.set(2, 1.35, 1.12); o.add(b, a); o.userData.roll = rand(3); }
    else { o = new THREE.Group(); const a = new THREE.Mesh(NAIL, new THREE.MeshBasicMaterial({ color: 0xd9dee8 })), b = new THREE.Mesh(SPH, basic(C.main, 0.55)); a.scale.setScalar(1.5); b.scale.set(0.035, 0.035, 0.75); b.position.z = -0.6; o.add(a, b); }
    o.position.copy(s.p); o.lookAt(tmp.copy(s.p).add(s.v)); if (o.userData.roll) o.rotateZ(o.userData.roll); this.scene.add(o); s.o = o; this.shots.set(id, s);
  }
  endShot(id, p, hit) { const t = this.shots.get(id)?.theme, s = wear(t?.ink, () => this.land(id, p, hit)); if (t && s && hit) extra.hit(this, t, V(...p), s.slot > 0); return s; }
  land(id, p, hit) {
    const s = this.shots.get(id); if (!s) return null; this.shots.delete(id); this.scene.remove(s.o); this.free(s.o); const q = V(...p), C = CHARACTERS[s.hero].colors, X = SIGNATURES[s.hero]; if (X?.shotEnd) { X.shotEnd(this, s, q, hit); return s; }
    if (s.ab.behavior === 'pullField') return s; if (s.ab.behavior === 'piercingSphere') { this.ball(q, '#e5c8ff', '#6a2bff', 2, 5, 0.5); this.burst(q, '#b98aff', 40, 12, 0.35, 0.7); return s; }
    if (s.ab.fx === 'orb') { this.ball(q, '#bfeaff', '#2b8dff', 0.15, 0.6, 0.18); this.burst(q, C.main, 9, 5, 0.13, 0.3); } else if (s.ab.fx === 'blade') { this.burst(q, '#1d1a3a', 7, 3, 0.28, 0.4, { dark: true, alpha: 0.8 }); this.burst(q, C.main, 6, 6, 0.1, 0.25); } else { this.burst(q, '#ffd9a0', 8, 7, 0.07, 0.25, { grav: 9 }); if (hit) this.ring(q, C.main, 0.1, 0.5, 0.2, { y: 0, normal: s.v.clone().normalize() }); }
    return s;
  }
  free(o) { o.traverse(x => { if (x.material) x.material.dispose(); if (x.userData.own) x.geometry.dispose(); }); }

  // ---- entidades enviadas a cada foto do mundo
  syncEntities(list, heroOf, dt) {
    const seen = new Set(); this.time += dt;
    for (const [id, kind, owner, x, y, z, yaw, life, hp, on] of list) {
      seen.add(id); let e = this.ents.get(id); if (!e) { const ink = themeOf(this.find(owner)?.skin)?.ink || null; wear(ink, () => { e = this.makeEntity(kind, heroOf(owner), x, y, z, yaw); e.kind = kind; e.owner = owner; e.X?.ready?.(this, e); }); e.ink = ink; this.ents.set(id, e); }
      e.hp = hp; e.life = life; e.on = on; e.tx = x; e.ty = y; e.tz = z; e.tyaw = yaw;
    }
    for (const [id, e] of this.ents) if (!seen.has(id)) { this.ents.delete(id); wear(e.ink, () => this.endEntity(e)); }
  }
  makeEntity(kind, hero, x, y, z, yaw) {
    const def = CHARACTERS[hero] || CHARACTERS.character03, p = V(x, y, z), e = { o: new THREE.Group(), def, t: 0 }; e.o.position.copy(p); this.scene.add(e.o); const X = SIGNATURES[hero]?.entities?.[kind]; if (X) { e.X = X; X.make(this, e, yaw); return e; }
    if (kind === 'pull') { const a = new THREE.Mesh(SPH, energy('#c8f0ff', '#0a49ff', 1.2)), c = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0x06104a })); a.scale.setScalar(0.9); c.scale.setScalar(0.42); e.o.add(a, c); e.a = a; }
    if (kind === 'nail') { const n = new THREE.Mesh(NAIL, new THREE.MeshBasicMaterial({ color: 0xc9ced8 })); n.scale.setScalar(1.4); const g = new THREE.Mesh(SPH, basic(def.colors.main, 0.35)); g.scale.setScalar(0.12); e.o.add(n, g); e.o.rotation.y = yaw; e.g = g; }
    if (kind === 'hound') { const h = makeHound(def.colors.alt); e.h = h; e.o.add(h.g); e.o.rotation.y = yaw; this.burst(p, '#17142f', 30, 4, 0.5, 0.7, { dark: true, up: 2, alpha: 0.8 }); this.disc(p, '#100d26', 1.4, 0.9, { o: 0.8, dark: true }); }
    if (kind === 'zone') {
      const r = def.abilities[3].radius, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: col(def.colors.main) } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float t,k;uniform vec3 c;void main(){float r=length(p),a=atan(p.y,p.x);float w=sin(r*16.-t*3.+sin(a*5.+t)*2.)*.5+.5;float e=smoothstep(.9,.985,r);vec3 q=mix(vec3(.035,.03,.10),c*.55,w*.22)+c*e*.9;gl_FragColor=vec4(q,(.86-e*.1)*k*step(r,1.));}' });
      e.d = new THREE.Mesh(DISC, m); e.d.position.y = 0.1; e.d.scale.setScalar(r); e.d.renderOrder = 2; const w = e.w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3.4, 48, 1, true).translate(0, 1.7, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: m.uniforms, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t,k;uniform vec3 c;void main(){float f=sin(u.x*90.+sin(u.y*6.-t*3.)*2.)*.5+.5;gl_FragColor=vec4(mix(vec3(.05,.04,.14),c,f*.35),pow(1.-u.y,1.6)*(.35+f*.4)*k);}' })); w.renderOrder = 3; e.o.add(e.d, w); e.r = r;
    }
    return e;
  }
  endEntity(e) {
    const p = e.o.position.clone(); e.X?.end?.(this, e, p); if (e.kind === 'pull' && !e.X) { this.ball(p, '#c8f0ff', '#1a5bff', 0.9, 2.4, 0.3); this.burst(p, '#8fd8ff', 26, 9, 0.2, 0.45); } if (e.kind === 'hound') this.burst(p.setY(p.y + 0.6), '#17142f', 34, 4, 0.5, 0.7, { dark: true, up: 1.5, alpha: 0.85 }); if (e.kind === 'zone') this.ring(p, e.def.colors.main, e.r, e.r * 0.2, 0.5, { y: 0.2 });
    this.scene.remove(e.o); this.free(e.o); if (e.w) e.w.geometry.dispose();
  }

  // ---- assinatura visual de cada personagem
  /** Início da ação (preparação). ch: modelo 3D de quem age. */
  cast(hero, slot, ch, from, combo = 0) { const t = themeOf(ch.skin); wear(t?.ink, () => this.begin(hero, slot, ch, from, combo)); if (t) extra.cast(this, t, ch, slot); }
  begin(hero, slot, ch, from, combo) {
    const X = SIGNATURES[hero]; if (X) { X.cast[slot]?.(this, ch, { from, combo, p: ch.root.position.clone(), yaw: ch.root.rotation.y, def: CHARACTERS[hero] }); return; }
    const C = CHARACTERS[hero].colors, p = ch.root.position.clone(), hand = b => ch.boneWorld(b);
    const F = {
      character01: { 0: () => this.ball(hand('handR'), '#e4f8ff', '#3aa0ff', 0.05, 0.28, 0.14), 1: () => { const a = V(from[0], from[1] + 1, from[2]), b = p.clone().setY(p.y + 1); for (const q of [a, b]) { this.ball(q, '#cfe9ff', '#5a5bff', 0.3, 1.5, 0.28, 0.8); this.burst(q, C.main, 18, 5, 0.16, 0.4); } this.line(a, b, '#a9dcff', 0.12, 0.25); },
        2: () => this.follow(ch, 'handL', 0.24, '#bfeaff', '#1667ff', 0.1, 0.4), 3: () => this.follow(ch, 'handR', 0.2, '#ffd0d0', '#ff1f3a', 0.1, 0.45), 4: () => { this.follow(ch, 'handL', 1.05, '#bfeaff', '#1667ff', 0.15, 0.55); this.follow(ch, 'handR', 1.05, '#ffd0d0', '#ff1f3a', 0.15, 0.55); this.gather(p, 1, ['#6fd3ff', '#ff4d5e', '#b98aff']); this.ring(p, '#a77bff', 4, 0.6, 1); } },
      character02: { 1: () => { this.burst(p.setY(p.y + 0.3), '#d8cfc6', 14, 4, 0.35, 0.5, { dark: true, alpha: 0.5 }); this.aura(ch, 0.35, C.main); }, 2: () => this.gather(p, 0.35, [C.alt]), 3: () => this.follow(ch, 'handR', 0.62, '#bfe4ff', '#1f8dff', 0.16, 0.34), 4: () => { this.gather(p, 0.6, [C.main, C.alt]); } },
      character03: { 0: () => this.burst(hand('handR'), '#1d1a3a', 3, 1, 0.22, 0.25, { dark: true, alpha: 0.7 }), 1: () => { this.disc(p, '#0c0a1f', 1.5, 1.35, { o: 0.92, dark: true }); this.burst(p, '#15122c', 30, 3.5, 0.5, 0.7, { dark: true, up: 1.5, alpha: 0.85 }); this.ring(p, C.main, 0.3, 2.2, 0.4); }, 2: () => { this.disc(p, '#0c0a1f', 1.2, 0.7, { o: 0.8, dark: true }); this.follow(ch, 'handR', 0.35, '#7ff0e0', '#1a1838', 0.08, 0.22); }, 3: () => this.disc(p, '#0c0a1f', 1, 0.6, { o: 0.8, dark: true }), 4: () => { this.disc(p, '#0c0a1f', 4, 1, { o: 0.75, dark: true, grow: 0.9 }); this.gather(p, 0.8, [C.main, C.alt], 5); } },
      character04: { 0: () => this.burst(hand('handR'), '#ffe2b0', 5, 4, 0.07, 0.16), 1: () => { this.burst(p, '#d8cfc6', 12, 3, 0.35, 0.45, { dark: true, alpha: 0.45, up: 1 }); this.aura(ch, 0.35, C.alt); }, 2: () => this.ball(hand('handL'), '#fff0d0', C.main, 0.05, 0.4, 0.2), 3: () => this.follow(ch, 'handR', 0.34, '#d7f6ff', C.alt, 0.08, 0.3), 4: () => { this.follow(ch, 'handR', 0.95, '#d7f6ff', C.alt, 0.08, 0.42); this.gather(p, 0.9, [C.alt, C.main]); } },
    }; F[hero]?.[slot]?.();
  }
  /** Momento do efeito, avisado pela simulação. a e b dependem da habilidade. */
  ability(hero, slot, x, y, z, a, b, cam, ch = null, find = () => null) { wear(themeOf(ch?.skin)?.ink, () => this.moment(hero, slot, x, y, z, a, b, cam, ch, find)); }
  moment(hero, slot, x, y, z, a, b, cam, ch, find) {
    const p = V(x, y, z), C = CHARACTERS[hero].colors, ab = CHARACTERS[hero].abilities[slot - 1]; if (!ab) return;
    const X = SIGNATURES[hero]; if (X) { X.ability[slot]?.(this, p, { a, b, cam, ch, find, ab, C }); return; }
    const F = {
      coneBlast: () => { const d = V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); this.cone(p, d, '#ff5a6a', ab.range, ab.angle * 0.8, 0.3); this.ball(p.clone().addScaledVector(d, 1), '#ffe0e0', '#ff1f3a', 0.3, 2, 0.28); for (let i = 1; i < 4; i++) this.ring(p.clone().addScaledVector(d, i * 2.2), '#ff7a86', 0.3 * i, 1.7 * i, 0.3 + i * 0.05, { y: 0, normal: d }); for (let i = 0; i < 40; i++) { const s = rand(10, 24), q = d.clone().add(V(rand(0.5), rand(0.4), rand(0.5))); this.glow.add(p.x, p.y, p.z, q.x * s, q.y * s, q.z * s, col(i % 3 ? '#ff4d5e' : '#ffd0d0'), 0.18, 0.4, 0, 3); } this.jolt(0.5, p, cam); },
      slam: () => { this.ring(p, C.alt, 0.5, ab.radius, 0.45); this.ring(p, C.main, 0.3, ab.radius * 0.7, 0.35); this.burst(p, '#cdbfb4', 40, 9, 0.45, 0.7, { dark: true, alpha: 0.6, up: 3, grav: 9 }); this.burst(p, C.alt, 26, 11, 0.14, 0.45, { up: 4, grav: 14 }); for (let i = 0; i < 9; i++) { const g = i / 9 * 6.28 + rand(0.2), r = rand(1.5, ab.radius * 0.8), m = new THREE.MeshLambertMaterial({ color: 0xb8aaa0, flatShading: true, transparent: true }); const e = this.put(new THREE.ConeGeometry(0.28, 1.3, 4), m, V(p.x + Math.cos(g) * r, p.y - 0.2, p.z + Math.sin(g) * r), 1.1, (k, q) => { q.position.y = p.y - 0.9 + Math.min(1, k * 9) * 1.1 - Math.max(0, k - 0.6) * 2.4; }); e.own = true; e.o.rotation.set(rand(0.5), g, rand(0.5)); } this.jolt(0.9, p, cam); },
      echoStrike: () => { if (!a) { this.ring(p, '#ffffff', 0.2, 1.4, 0.18, { y: 0, normal: V(rand(), 0.2, rand()).normalize() }); this.burst(p, '#bfe4ff', 14, 8, 0.13, 0.25); } else { this.ball(p, '#e8f6ff', '#1f6dff', 0.3, 1.9, 0.32, 1.2); this.burst(p, '#5fc0ff', 34, 13, 0.18, 0.4); this.burst(p, '#0d1030', 12, 6, 0.4, 0.4, { dark: true, alpha: 0.8 }); this.jolt(0.55, p, cam); } },
      empower: () => { this.ring(p, C.main, 0.5, 5, 0.5); this.ball(p.clone().setY(p.y + 1), '#ffd0b0', C.main, 0.5, 2.6, 0.4); this.burst(p, C.main, 40, 8, 0.25, 0.8, { up: 5 }); this.jolt(0.5, p, cam); },
      summon: () => { this.burst(p.setY(p.y + 0.8), C.alt, 8, 6, 0.12, 0.25); },
      groundBurst: () => { if (!a) { this.disc(p, '#0c0a1f', ab.radius, ab.delay + 0.1, { o: 0.75, dark: true, grow: 0.8 }); this.ring(p, C.main, ab.radius, ab.radius * 0.4, ab.delay); } else { for (let i = 0; i < 10; i++) { const g = i / 10 * 6.28 + rand(0.2), r = i % 2 ? ab.radius * 0.85 : ab.radius * 0.4, m = new THREE.MeshLambertMaterial({ color: 0x16132e, emissive: 0x1b1a44, flatShading: true }), h = rand(1.8, 2.8), e = this.put(new THREE.ConeGeometry(0.2, h, 5, 3).translate(0, h / 2, 0), m, V(p.x + Math.cos(g) * r, p.y, p.z + Math.sin(g) * r), 1.25, (k, q) => { q.scale.set(1, Math.max(0.01, Math.min(1, k * 8) * Math.min(1, (1 - k) * 5)), 1); q.rotation.set(Math.sin(g) * -0.45 + Math.sin(k * 14 + i) * 0.12, 0, Math.cos(g) * 0.45 + Math.cos(k * 12 + i) * 0.12); }); e.own = true; } this.burst(p, C.main, 24, 7, 0.16, 0.5, { up: 4 }); this.burst(p, '#15122c', 22, 5, 0.5, 0.7, { dark: true, up: 3, alpha: 0.8 }); this.jolt(0.35, p, cam); } },
      detonate: () => { const k = 1 + a * 0.18; this.ball(p, '#fff0d0', C.main, 0.2, 1.5 * k, 0.28, 1.2); this.ring(p, C.alt, 0.3, 2.4 * k, 0.3, { y: 0 }); this.burst(p, '#ffb14d', 16 + a * 5, 11, 0.16, 0.4, { grav: 6 }); for (let i = 0; i < a; i++) { const d = V(rand(), rand(), rand()).normalize(); this.line(p, p.clone().addScaledVector(d, 1.6 * k), '#ffe2b0', 0.05, 0.22); } this.jolt(0.35, p, cam); },
      resonance: () => { if (!b) { this.ring(p, C.alt, 0.5, 26, 0.9, { y: -0.6 }); this.ring(p, C.main, 0.5, 18, 0.7, { y: -0.4 }); this.ball(p, '#e8fbff', C.alt, 0.4, 3, 0.4); this.jolt(0.7, p, cam); } else { for (let i = 0; i < 7; i++) { const g = i / 7 * 6.28; this.line(V(p.x + Math.cos(g) * 2.6, p.y + rand(0.5, 2.5), p.z + Math.sin(g) * 2.6), p, i % 2 ? C.main : '#d7f6ff', 0.06, 0.4); } this.ball(p, '#ffffff', C.alt, 0.3, 2.6, 0.45, 1.3); this.burst(p, C.alt, 40, 13, 0.2, 0.6); this.burst(p, C.main, 20, 9, 0.2, 0.6); } },
    }; F[ab.behavior]?.();
  }
  /** ch: quem acertou. */
  hit(hero, slot, x, y, z, ch = null) { const t = themeOf(ch?.skin); wear(t?.ink, () => this.strike(hero, slot, x, y, z)); if (t) extra.hit(this, t, V(x, y, z), slot > 0); }
  strike(hero, slot, x, y, z) { const p = V(x, y, z), C = CHARACTERS[hero].colors, X = SIGNATURES[hero]; if (X) X.hit(this, p, slot); else if (hero === 'character02') { this.ring(p, '#ffffff', 0.15, 0.9, 0.16, { y: 0, normal: V(rand(), rand(), rand()).normalize() }); this.burst(p, C.alt, 9, 8, 0.12, 0.2); } else this.burst(p, C.main, 6, 5, 0.12, 0.2); }
  death(p, color) { this.burst(p.clone().setY(p.y + 1), color, 40, 5, 0.22, 0.9, { up: 1.5, spread: 0.3 }); this.ring(p, color, 0.3, 2.2, 0.5); }
  heal(p) { for (let i = 0; i < 10; i++) this.glow.add(p.x + rand(0.4), p.y + rand(0.2, 1.4), p.z + rand(0.4), 0, rand(0.8, 1.8), 0, col('#7dffb0'), 0.16, 0.7, 0, 0.5); }
  gather(p, life, colors, r = 2.6) { let n = 0; const c = V(p.x, p.y + 1.2, p.z); this.list.push({ o: null, t: 0, life, fn: (k, o, dt) => { for (n += dt * 70; n > 1; n--) { const a = rand(0, 6.28), y = rand(-0.9, 1.6), q = V(c.x + Math.cos(a) * r, c.y + y, c.z + Math.sin(a) * r), d = c.clone().sub(q).multiplyScalar(2.6); this.glow.add(q.x, q.y, q.z, d.x, d.y, d.z, col(colors[Math.random() * colors.length | 0]), 0.15, 0.36, 0, 0); } } }); }
  /** Recarga: a energia volta para a mão. */
  reload(ch, def) { wear(themeOf(ch.skin)?.ink, () => this.refill(ch, def)); }
  refill(ch, def) { const t = def.primary.reload; this.follow(ch, 'handR', t * 0.9, def.colors.alt, def.colors.main, 0.03, 0.13); let n = 0; this.list.push({ o: null, t: 0, life: t * 0.85, fn: (k, o, dt) => { for (n += dt * 26; n > 1; n--) { const c = ch.boneWorld('handR'), d = V(rand(), rand(), rand()).normalize(); this.glow.add(c.x + d.x * 0.6, c.y + d.y * 0.6, c.z + d.z * 0.6, -d.x * 1.8, -d.y * 1.8, -d.z * 1.8, col(def.colors.main), 0.09, 0.32, 0, 0); } } }); }
  /** Esfera presa a um osso durante a preparação. */
  follow(ch, bone, life, c1, c2, r0, r1, dy = -0.08) { const m = energy(c1, c2, 1.2); this.put(SPH, m, ch.boneWorld(bone), life, (k, o, dt) => { ch.boneWorld(bone, o.position); o.position.y += dy; o.scale.setScalar((r0 + (r1 - r0) * k) * (k > 0.9 ? (1 - k) * 10 : 1)); m.uniforms.t.value += dt * 2; }); }
  /** A passiva agiu: um aro discreto na altura do peito. R: também um tremor no chão, desse tamanho. */
  perk(ch, C, R) { const p = ch.root.position; this.ring({ x: p.x, y: p.y + 1.15, z: p.z }, C.main, 0.85, 0.3, 0.34, { y: 0, o: 0.75 }); this.burst({ x: p.x, y: p.y + 1.2, z: p.z }, C.alt, 6, 2.2, 0.12, 0.45, { up: 1.2, spread: 0.3 }); if (R) { this.ring(p, C.main, 0.4, R, 0.5); this.burst(p, '#b8b0c8', 14, 5, 0.4, 0.5, { dark: true, alpha: 0.5, up: 1 }); } }
  aura(ch, life, color) { this.list.push({ o: null, t: 0, life, fn: () => this.trail(ch, color, 2) }); }

  update(dt, h) {
    this.shake = Math.max(0, this.shake - dt * 2.2); this.glow.u.h.value = this.dark.u.h.value = h; for (const p of this.pools.values()) p.update(dt);
    for (const s of this.shots.values()) {
      if (s.theme) { extra.trail(this, s.theme, s); wear(s.theme.ink, () => this.fly(s, dt)); } else this.fly(s, dt);
      if (s.t > s.life) this.endShotSoon = s;
    }
    if (this.endShotSoon) { for (const [id, s] of this.shots) if (s.t > s.life) this.endShot(id, s.p.toArray(), 0); this.endShotSoon = null; }
    for (const e of this.ents.values()) {
      if (e.ink) wear(e.ink, () => this.live(e, dt)); else this.live(e, dt);
    }
    for (const e of this.list) { e.t += dt; if (e.fn) { const k = Math.min(1, e.t / e.life); if (e.ink) wear(e.ink, () => e.fn(k, e.o, dt)); else e.fn(k, e.o, dt); } if (e.t >= e.life && e.o) { this.scene.remove(e.o); e.o.material.dispose(); if (e.own) e.o.geometry.dispose(); } }
    this.list = this.list.filter(e => e.t < e.life); this.glow.update(dt); this.dark.update(dt); this.lamps.update(dt, this.lamps.on && this.lit());
  }
  /** Um passo de um projétil. */
  fly(s, dt) {
    s.t += dt; s.p.addScaledVector(s.v, dt); s.o.position.copy(s.p); if (s.e) for (const x of s.e) { x.material.uniforms.t.value += dt * 1.5; x.rotation.y += dt * 3; }
    const X = SIGNATURES[s.hero]; if (X) X.shotStep?.(this, s, dt); else if (s.ab.behavior === 'piercingSphere') { for (let i = 0; i < 4; i++) this.glow.add(s.p.x + rand(2.2), s.p.y + rand(2.2), s.p.z + rand(2.2), 0, rand(1), 0, col(['#6fd3ff', '#ff4d5e', '#c48bff'][i % 3]), 0.3, 0.6); this.shake = Math.max(this.shake, 0.12); }
    else if (s.ab.fx === 'blade') this.dark.add(s.p.x, s.p.y, s.p.z, 0, 0, 0, col('#1d1a3a'), 0.16, 0.22, 0, 0, 0.6); else if (s.ab.fx === 'orb') this.glow.add(s.p.x, s.p.y, s.p.z, 0, 0, 0, col('#5fbaff'), 0.16, 0.16);
  }
  /** Um passo de uma entidade. */
  live(e, dt) {
    e.t += dt; const p = e.o.position, k = 1 - Math.exp(-14 * dt); if (e.X) { e.X.step(this, e, dt, k); return; }
    if (e.kind === 'pull') { e.a.material.uniforms.t.value += dt * 3; e.a.scale.setScalar(0.9 + Math.sin(e.t * 18) * 0.08); for (let i = 0; i < 3; i++) { const a = rand(0, 6.28), r = rand(2.5, 6), q = V(Math.cos(a) * r, rand(1.5), Math.sin(a) * r); this.glow.add(p.x + q.x, p.y + q.y, p.z + q.z, -q.x * 2.4 - q.z * 0.8, -q.y * 2.4, -q.z * 2.4 + q.x * 0.8, col(i ? '#6fc6ff' : '#dff5ff'), 0.16, 0.38, 0, 0); } }
    if (e.kind === 'nail') e.g.scale.setScalar(0.1 + Math.sin(e.t * 6) * 0.03);
    if (e.kind === 'zone') { const u = e.d.material.uniforms; u.t.value = e.t; u.k.value = Math.min(1, e.t * 2, e.life * 2); if (Math.random() < dt * 40) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * e.r; this.dark.add(p.x + Math.cos(a) * r, p.y + 0.1, p.z + Math.sin(a) * r, 0, rand(0.8, 2), 0, col('#17142f'), rand(0.3, 0.7), 1.1, 0, 0.4, 0.75); } if (Math.random() < dt * 14) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * e.r; this.glow.add(p.x + Math.cos(a) * r, p.y + 0.2, p.z + Math.sin(a) * r, 0, rand(1, 2), 0, col(e.def.colors.main), 0.12, 1); } }
    if (e.kind === 'hound') { const ox = p.x, oz = p.z; p.x += (e.tx - p.x) * k; p.y += (e.ty - p.y) * k; p.z += (e.tz - p.z) * k; let d = e.tyaw - e.o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); e.o.rotation.y += d * k; const v = Math.min(1.4, Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.001) / 7), f = e.t * 15; e.h.legs.forEach((l, i) => { l.rotation.x = Math.sin(f + (i < 2 ? 0 : 2.4) + (i % 2) * 0.5) * 0.85 * v; }); e.h.g.position.y = Math.abs(Math.sin(f * 0.5)) * 0.14 * v; e.h.g.rotation.x = Math.sin(f) * 0.07 * v; e.h.tail.rotation.x = Math.sin(e.t * 5) * 0.2; e.h.head.rotation.x = Math.sin(e.t * 2) * 0.08; if (Math.random() < dt * 22) this.dark.add(p.x + rand(0.3), p.y + rand(0.4, 1.1), p.z + rand(0.4), 0, 0.6, 0, col('#17142f'), 0.35, 0.6, 0, 1, 0.7); }
  }
  /** Projétil brilhante mais perto da câmera, para a luz que acompanha tiros. */
  lit() { let best = null, D = 30; for (const s of this.shots.values()) { if (s.ab.fx === 'blade') continue; const d = this.camera ? this.camera.position.distanceTo(s.p) : 0; if (d < D) { D = d; best = s; } } return best && { p: best.p, color: wear(best.theme?.ink, () => paint(CHARACTERS[best.hero].colors.main)), power: best.slot ? 7 : 3 }; }
  clear() { this.lamps.clear(); for (const p of this.pools.values()) p.clear(); for (const s of this.shots.values()) { this.scene.remove(s.o); this.free(s.o); } this.shots.clear(); for (const e of this.ents.values()) { this.scene.remove(e.o); this.free(e.o); } this.ents.clear(); }
}
