// Palco das cenas de MVP: um filme curto, com o personagem, o cenário dele, a câmera por planos e o quadro final congelado como página de gibi.
// Cada cena é um arquivo em scenes/ (o roteiro está explicado em docs/MVP.md). Aqui fica só o que todas usam.
import * as THREE from '../../lib/three.module.min.js';
import { PEN, makeCharacter } from '../character.js';
import { holdProp } from '../props.js';
import { Effects } from '../fx.js';
import { sfx, ui } from '../audio.js';
import { CHARACTERS, displayName } from '../../../shared/characters/index.js';
import { SHADOWS } from '../graphics/levels.js';
import { KIND, solid } from '../effects/curses.js';
import { bits, DROP, UP } from '../effects/kit.js';
import { inkPass, flatColor } from './ink.js';
import { makeSky } from './sky.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const EASE = { io: k => k * k * (3 - 2 * k), out: k => 1 - (1 - k) ** 3, in: k => k * k * k, lin: k => k, snap: k => 1 - (1 - k) ** 6, back: k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2 };
const HOLD = 3.6, SLAM = 0.22;   // quanto o quadro final fica na tela (s) e quando o nome bate
export const loadScene = id => import(`./scenes/${id}.js`).then(m => m.default);
/** Duração de uma cena, do começo ao fim do quadro congelado, sem contar as pausas de impacto. */
export const lengthOf = s => s.time + HOLD;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Valor de uma trilha [[t, a, b, c…, 'ease'?]] no tempo t. */
export function track(keys, t, out = []) {
  let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], name = typeof b[b.length - 1] === 'string' ? b[b.length - 1] : 'io', k = a === b ? 0 : EASE[name](clamp((t - a[0]) / (b[0] - a[0]))), n = Math.max(a.length, b.length) - 1;
  for (let j = 0; j < n; j++) { const x = +a[j + 1] || 0, y = +b[j + 1] || 0; out[j] = x + (y - x) * k; } return out;
}

export class Stage {
  constructor(screen, id, script, ch, { quiet = calm() } = {}) {
    this.screen = screen; this.id = id; this.script = script; this.ch = ch; this.def = CHARACTERS[id]; this.quiet = quiet; this.t = 0; this.real = 0; this.still = 0; this.done = false; this.rate = 1; this.stop = 0; this.slowT = 0; this.ticks = []; this.timers = []; this.next = 0; this.keep = [];
    const s = this.scene = new THREE.Scene(), C = this.def.colors, S = script; this.camera = new THREE.PerspectiveCamera(35, 1.6, 0.08, 400); this.fx = new Effects(s, this.camera); this.fx.find = () => ch; this.fx.friend = () => true; this.fx.graphics(screen.g);
    this.set = new THREE.Group(); s.add(this.set); this.sky = makeSky(S.sky, S.paint || []); s.add(this.sky); const low = S.sky[2], L = S.light || {};
    if (S.fog !== null) s.fog = new THREE.Fog(S.fog?.[0] || low, S.fog?.[1] ?? 14, S.fog?.[2] ?? 70);
    s.add(this.hemi = new THREE.HemisphereLight(L.sky || 0xe6dcff, L.ground || 0x8a6a72, L.soft ?? 2.1)); const key = this.key = new THREE.DirectionalLight(L.key || 0xffe8d0, L.i ?? 2.6); this.sun = V(...L.from || [3, 5, 4]); s.add(key, key.target); this.back = new THREE.DirectionalLight(L.back || C.main, L.rim ?? 2.4); s.add(this.back, this.back.target); this.behind = V(...L.behind || [-3, 3, -5]);
    const q = SHADOWS[screen.g.shadows]; if (q) { key.castShadow = true; key.shadow.mapSize.setScalar(Math.min(2048, q.size * 1.5 | 0)); key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 34 }); }
    if (S.floor) { const f = this.floor = new THREE.Mesh(new THREE.CircleGeometry(120, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: S.floor })); f.receiveShadow = true; this.set.add(f); }
    s.add(ch.root); ch.u.rim.value.set(L.back || C.main); ch.u.rimK.value = L.edge ?? 0.75; this.prop = holdProp(ch); this.prop?.keep(S.arm ?? false);
    const B = Array.isArray(S.body) ? { keys: S.body } : S.body; this.clip = { full: true, raw: true, fade: 1e-4, ...B, keys: B.keys.map(k => [...k]) }; ch.anim.play(this.clip, { hold: true }); ch.setAlpha(1);
    this.ink = inkPass(); const u = this.u = this.ink.uniforms; flatColor(u.dc.value, S.shade || C.deep); this.beats = [...S.beats || []].sort((a, b) => a[0] - b[0]); this.bone = V(); this.at = null; this.eye = V(); this.aim = V();
    S.build?.(this); this.place(0); ch.update(0.2, { ground: true }); this.camera.updateMatrixWorld(); this.frame(0);
  }
  // ---- para o roteiro
  add(...o) { this.set.add(...o); return o[0]; }
  /** fn(t, dt) a cada quadro, depois da pose: pode mexer em ossos e peças. */
  tick(fn) { this.ticks.push(fn); return fn; }
  get p() { return this.ch.root.position; } get yaw() { return this.ch.root.rotation.y; }
  hand(b = 'handR') { return this.ch.boneWorld(b); }
  /** O que o personagem faz na partida: preparo de um golpe (0 a 4), com som. */
  cast(slot, combo = 0, mute) { this.fx.cast(this.id, slot, this.ch, this.p.toArray(), combo); if (!mute) sfx(this.id, slot); }
  /** O momento do efeito da habilidade, em um ponto. */
  act(slot, x, y, z, a = 0, b = 0) { this.fx.ability(this.id, slot, x, y, z, a, b, null, this.ch, () => this.ch); }
  hit(slot, x, y, z) { this.fx.hit(this.id, slot, x, y, z, this.ch); sfx(this.id, 'hit'); }
  shoot(slot, p, v, life) { const n = this.shots = (this.shots || 0) + 1; this.fx.shoot(n, this.id, slot, p, v, false, this.ch); const s = this.fx.shots.get(n); if (life && s) s.life = life; return s; }
  /** Peça viva da habilidade (fera, totem, área). Mude tx, ty, tz e tyaw para ela andar. */
  ent(kind, x, y, z, yaw = 0, life = 99) { const f = this.fx, e = f.makeEntity(kind, this.id, x, y, z, yaw); Object.assign(e, { kind, owner: 1, hp: 1, on: 1, life, tx: x, ty: y, tz: z, tyaw: yaw }); f.ents.set(`m${f.ents.size}${kind}${Math.random()}`, e); return e; }
  sound(k) { sfx(this.id, k); } note(k, g) { ui(k, g); }
  arm(v) { this.prop?.keep(v); }
  /** Quadro de impacto: a imagem vira tinta por um instante, e o tempo para junto. */
  impact(color = '#ffffff', n = 2, hold = 0.045) { if (this.quiet) return this.flash(color, 0.35, 0.3); flatColor(this.u.mc.value, color); this.hits = { n, hold, t: 0 }; this.stop = Math.max(this.stop, n * hold + 0.02); }
  flash(color = '#ffffff', k = 0.9, life = 0.22) { flatColor(this.u.fc.value, color); this.flare = { k: this.quiet ? k * 0.4 : k, life, t: 0 }; }
  shake(k = 0.5) { this.fx.shake = Math.min(1, this.fx.shake + k); }
  /** Linhas de velocidade em volta do centro da imagem. */
  lines(k = 0.8, life = 0.5, color = '#ffffff') { if (this.quiet) return; flatColor(this.u.fc.value, color); this.rush = { k, life, t: 0 }; }
  slow(rate, life) { this.rate = rate; this.slowT = life; }
  split(k = 0.02) { this.u.split.value = this.quiet ? 0 : k; }
  /** Rastro: uma cópia do corpo, parada na pose de agora, que some. */
  after(color = this.def.colors.main, life = 0.4, o = 0.7) {
    const c = this.ch, m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false }), b = c.body, g = b.geometry, p = g.attributes.position, a = new Float32Array(p.count * 3), v = V(); c.root.updateMatrixWorld(true); b.skeleton.update();
    for (let i = 0; i < p.count; i++) { b.getVertexPosition(i, v).applyMatrix4(b.matrixWorld); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.setIndex(g.index);
    const e = this.fx.put(q, m, V(), life, k => { m.opacity = o * (1 - k); }); e.own = true; e.o.frustumCulled = false; e.o.renderOrder = 3; return e.o;
  }
  /** Maldição de figuração. pop() estoura. */
  curse(kind, x, y, z, s = 1, yaw = 0) {
    const K = KIND[kind % KIND.length], g = new THREE.Group(), w = Math.random() * 6; solid(g, K.body); const j = solid(g, K.jaw, ...K.at); g.position.set(x, y + K.up * s, z); g.rotation.y = yaw; g.scale.setScalar(s); this.set.add(g); const o = { o: g, live: true, still: false, pop: (c = this.def.colors.main) => { if (!o.live) return; o.live = false; g.visible = false; const p = g.position; bits(this.fx, p, UP, 14, 7 * Math.sqrt(s), { geo: DROP, colors: ['#6b43b8', '#2b1c46', c], size: 0.13 * s, life: 0.7, fall: 12, spread: 1 }); this.fx.burst(p, '#170d28', 18, 4, 0.6 * s, 0.6, { dark: true, alpha: 0.85 }); this.fx.ring(p, c, 0.2, 1.8 * s, 0.25, { y: 0, normal: V(Math.random() - 0.5, 0.3, 1).normalize() }); } };
    this.tick(t => { if (o.still) return; j.rotation.x = 0.35 + Math.sin(t * 7 + w) * 0.25; g.scale.set(s, s * (1 + Math.sin(t * 9 + w) * 0.05), s); }); return o;
  }

  // ---- por quadro
  place(t) { const r = this.ch.root, k = this.script.path; if (!k) return; const [x, y = 0, z = 0, yaw = 0, tip = 0, roll = 0] = track(k, t, this.tr ||= []); r.position.set(x, y, z); r.rotation.set(tip, yaw, roll, 'YXZ'); }
  look(t, dt) {
    const L = this.script.shots; let i = 0; while (i < L.length - 1 && L[i + 1].t <= t) i++; const s = L[i], end = i < L.length - 1 ? L[i + 1].t : this.script.time, k = this.quiet ? 1 : EASE[s.e || 'io'](clamp((t - s.t) / (s.d || end - s.t))), c = this.camera, v = this.v ||= V(), mix = (a, b, o) => { o.set(a[0], a[1], a[2]); if (b) o.lerp(v.set(b[0], b[1], b[2]), k); };
    const fresh = this.shot !== i; this.shot = i; mix(s.p, s.q, this.eye); mix(s.l || [0, 1.1, 0], s.m, this.aim);
    if (s.on) { const b = s.on === 'root' ? v.copy(this.p) : this.ch.boneWorld(s.on, v); if (fresh || this.quiet) this.bone.copy(b); else this.bone.lerp(b, 1 - Math.exp(-(s.grip || 14) * dt)); this.eye.add(this.bone); this.aim.add(this.bone); }
    const q = this.quiet ? 0 : this.fx.shake ** 2 * 0.16, n = () => (Math.random() - 0.5) * q * Math.min(1, dt * 60); c.position.copy(this.eye); c.position.x += n(); c.position.y += n(); c.position.z += n(); const w = this.quiet ? 0 : 0.006; c.position.x += Math.sin(this.real * 1.3) * w; c.position.y += Math.sin(this.real * 1.7) * w;
    c.lookAt(this.aim); const r = ((s.r || 0) + ((s.s ?? s.r ?? 0) - (s.r || 0)) * k) * D; if (r) c.rotateZ(r); const f = (s.f || 35) + ((s.g ?? s.f ?? 35) - (s.f || 35)) * k, A = this.asp || 1.6; c.fov = f * (A < 1.2 ? 1 + (1.2 - A) * 0.55 : 1) * (1 - 0.035 * EASE.out(clamp(this.still / HOLD)));
    // o último plano deixa espaço para o nome: o personagem vai para um lado (em pé, para cima)
    const last = i === L.length - 1, side = this.script.side ?? 1, W = this.w || 1600, h = this.h || 1000; if (last) c.setViewOffset(W, h, A < 1 ? 0 : -W * 0.15 * side, A < 1 ? h * 0.08 : 0, W, h); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(); return s;
  }
  frame(dt) {
    const s = this.look(this.t, dt), k = this.key, p = this.p; this.sky.position.copy(this.camera.position); this.sky.u.t.value = this.t; k.position.copy(p).add(this.sun); k.target.position.copy(p); this.back.position.copy(p).add(this.behind); this.back.target.position.copy(p); this.lead = s;
  }
  /** dt: tempo real. */
  update(dt, w, h) {
    if (this.done) return; this.w = w; this.h = h; this.asp = w / h; this.camera.aspect = w / h; this.real += dt; const u = this.u, S = this.script; u.asp.value = w / h; u.t.value = this.real;
    let step = dt; if (this.stop > 0) { this.stop -= dt; step = 0; } else if (this.slowT > 0) { this.slowT -= dt; step = dt * this.rate; } if (this.still) step = dt * 0.03;
    if (!this.still && this.t + step >= S.time) step = S.time - this.t;
    const n = Math.max(1, Math.ceil(step / 0.034)), d = step / n; for (let i = 0; i < n; i++) this.step(d, h);
    if (!this.still && this.t >= S.time - 1e-6) this.freeze(); else if (this.still) this.hold(dt);
    this.frame(dt); this.post(dt);
  }
  step(dt, h) {
    if (!this.still) { this.t += dt; while (this.next < this.beats.length && this.beats[this.next][0] <= this.t) this.beats[this.next++][1](this); this.place(this.t); const B = this.script.wings; if (B) [this.clip.fold, this.clip.up] = track(B, this.t); }
    const f = this.script.on2s; if (f && !this.still) { this.hold2 = (this.hold2 || 0) + dt; if (this.hold2 >= f(this.t)) { this.ch.anim.first = true; this.ch.update(this.hold2, { ground: true }); this.hold2 = 0; } } else this.ch.update(dt, { ground: true }); this.prop?.update(dt); for (const q of this.ticks) q(this.t, dt); for (const e of this.fx.ents.values()) e.life -= dt; this.fx.update(dt, h * this.screen.r.getPixelRatio() * 1.6);
  }
  post(dt) {
    const u = this.u, g = this.still, F = this.flare, R = this.rush, H = this.hits, rise = EASE.out(clamp(g / 0.25)); u.dark.value = this.real < 0.35 ? 1 - this.real / 0.35 : 0; u.split.value *= Math.exp(-7 * dt);
    u.ink.value = 0.42 + 0.5 * rise; u.dots.value = (this.script.dots ?? 0.9) * rise; if (F) { F.t += dt; const k = 1 - F.t / F.life; u.flash.value = Math.max(0, k * k * F.k); if (k <= 0) this.flare = null; } if (R) { R.t += dt; u.lines.value = R.k * clamp(Math.min(R.t * 14, (R.life - R.t) * 6)); if (R.t > R.life) this.rush = null; } else u.lines.value = 0;
    if (H) { H.t += dt; const i = Math.floor(H.t / H.hold); u.mono.value = i >= H.n ? 0 : i % 2 ? 2 : 1; if (i >= H.n) this.hits = null; } else u.mono.value = 0;
  }
  // ---- quadro final
  freeze() { this.still = 1e-4; this.ch.anim.jolt = 0; this.stop = this.slowT = 0; this.hits = null; this.flash('#ffffff', 0.95, 0.28); this.rush = null; this.fx.shake = 0; ui('mvp', 1); this.script.last?.(this); this.onStill?.(); }
  hold(dt) {
    const a = this.still; this.still += dt; if (a < SLAM && this.still >= SLAM) { this.name(); this.fx.shake = this.quiet ? 0 : 0.7; ui('stamp', 1); } if (this.word) { const k = clamp((this.still - SLAM) / 0.16), e = EASE.out(k); this.word.scale.setScalar(this.quiet ? 1 : 1.7 - 0.7 * e); this.word.material.opacity = k; } if (this.still >= HOLD) this.done = true;
  }
  /** O nome do personagem em letras enormes, atrás dele. */
  name() {
    const T = displayName(this.id).toUpperCase(), c = document.createElement('canvas'), x = c.getContext('2d'), H = 300, F = 'italic 700 250px "Barlow C","Arial Narrow",sans-serif'; x.font = F; const W = Math.ceil(x.measureText(T).width) + 90; c.width = W; c.height = H; x.font = F; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; const C = this.def.colors, [a, b, o] = this.script.type || ['#fffaf0', C.main, '#120d22'];
    x.lineWidth = 34; x.strokeStyle = o; x.strokeText(T, 42, 232); const g = x.createLinearGradient(0, 40, 0, 240); g.addColorStop(0, a); g.addColorStop(0.5, a); g.addColorStop(0.5, b); g.addColorStop(1, b); x.fillStyle = g; x.fillText(T, 42, 232); x.lineWidth = 5; x.strokeStyle = '#ffffff'; x.globalAlpha = 0.55; x.strokeText(T, 42, 232);
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, fog: false }); m.map.colorSpace = THREE.SRGBColorSpace; const cam = this.camera, A = this.asp, up = A < 1, hip = this.ch.boneWorld('chest'), z = V().copy(hip).applyMatrix4(cam.matrixWorldInverse).z - (this.script.gap ?? 0.75), at = (nx, ny) => { const v = V(nx, ny, 0.5).unproject(cam).applyMatrix4(cam.matrixWorldInverse); return v.multiplyScalar(z / v.z); };
    const S = this.script.side ?? 1, q = up ? [0, 0.62] : [-0.25 * S, this.script.high ?? 0.36], l = at(q[0] - 0.5, q[1]), r = at(q[0] + 0.5, q[1]), t = at(q[0], q[1] + 0.5), b0 = at(q[0], q[1] - 0.5), fw = l.distanceTo(r) * 2, fh = t.distanceTo(b0) * 2, wide = Math.min(fw * (up ? 0.94 : 0.7), fh * (this.script.size ?? 0.62) * W / H);
    const o3 = this.word = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide * H / W), m); o3.position.copy(l).lerp(r, 0.5).applyMatrix4(cam.matrixWorld); o3.quaternion.copy(cam.quaternion); o3.rotateZ(4 * D); o3.renderOrder = 30; this.scene.add(o3);
  }
  render() { this.screen.render(this.scene, this.camera, this.script.bloom ?? 0.28, this.ink); }
  warm() { try { this.screen.r.compile(this.scene, this.camera); } catch { /* aparece na hora em que for usado */ } }
  dispose() { const K = this.ch.entry; this.ch.dispose(); this.fx.clear(); this.scene.traverse(o => { if (o.isSkinnedMesh) return; for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose(); } o.geometry?.dispose(); }); this.key.shadow?.map?.dispose(); this.ink.dispose(); this.done = true; return K; }
}
/** Monta a cena pronta para rodar. */
export async function openStage(screen, id, skin, opt) { const [script, ch] = await Promise.all([loadScene(id), makeCharacter(id, { skin, outline: PEN, width: 0.009 })]); return new Stage(screen, id, script, ch, opt); }
