// Rastros: seguem o personagem enquanto ele corre. Cada um devolve { update(dt, s), end() }.
// s = { ch, p: posição, on: correndo e visível, ground: pisando, speed }
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, col, basic } from '../effects/parts.js';

const foot = V(0, 0, 0);
/** Chama `fn` numa taxa por segundo, sem depender dos quadros. */
const every = (rate, fn) => { let n = 0; return (dt, s) => { if (!s.on) { n = 0; return; } for (n += dt * rate; n >= 1; n--) fn(s); }; };
/** Chama `fn(s, pé)` a cada passada, no mesmo ritmo da animação. */
const steps = fn => { let was = null; return s => { const k = Math.floor(s.ch.anim.phase / Math.PI); if (was !== null && k !== was && s.on && s.ground) fn(s, s.ch.boneWorld(k % 2 ? 'footL' : 'footR', foot)); was = k; }; };

// mancha irregular, sempre a mesma, girada a cada passo
const SPLAT = (() => { const s = new THREE.Shape(), n = 56; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = 0.7 + 0.13 * Math.sin(a * 2 + 1) + 0.09 * Math.sin(a * 5) + 0.05 * Math.sin(a * 9 + 2); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * 1.35); } const drop = (x, y, r) => { const d = new THREE.Shape(); d.absellipse(x, y, r, r * 1.2, 0, Math.PI * 2); return d; }; return new THREE.ShapeGeometry([s, drop(0.95, 0.75, 0.13), drop(-0.8, -1.05, 0.17), drop(-1.02, 0.5, 0.09), drop(0.35, -1.32, 0.09)], 8).rotateX(-Math.PI / 2); })();

const POINTS = 26, LAST = 0.5;                                       // quantos pontos e por quantos segundos a fita dura
class Ribbon {
  constructor(fx, C) {
    this.fx = fx; this.h = []; this.t = 0; this.pos = new Float32Array(POINTS * 6); const k = new Float32Array(POINTS * 4), ix = [];
    for (let i = 0; i < POINTS; i++) { k[i * 4 + 1] = 1; if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); } this.k = k;
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 2)); g.setIndex(ix);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { a: { value: col(C.alt) }, b: { value: col(C.main) }, t: { value: 0 } },
      vertexShader: 'attribute vec2 k;varying vec2 u;void main(){u=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform vec3 a,b;uniform float t;void main(){float e=abs(u.y*2.-1.),s=sin(u.x*9.-t*9.+u.y*3.)*.5+.5,m=smoothstep(0.,.75,u.x)*(1.-smoothstep(.8,1.,e))*(.72+.28*s);gl_FragColor=vec4(mix(b,mix(a,vec3(1.),.5),smoothstep(.72,1.,1.-e)),m);
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*m,m);}` });
    this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 5; this.o.visible = false; fx.scene.add(this.o);
  }
  update(dt, s) {
    const h = this.h; this.t += dt; if (s.on) { const last = h[0]; if (last && Math.hypot(last.x - s.p.x, last.y - s.p.y, last.z - s.p.z) > 3) h.length = 0; h.unshift({ x: s.p.x, y: s.p.y + 0.92 + Math.sin(this.t * 7) * 0.1, z: s.p.z, t: this.t }); }
    while (h.length && this.t - h[h.length - 1].t > LAST) h.pop(); this.o.visible = h.length > 2; if (!this.o.visible) return;
    for (let i = 0; i < POINTS; i++) { const q = i / (POINTS - 1) * (h.length - 1), n = Math.floor(q), f = q - n, a = h[n], b = h[Math.min(n + 1, h.length - 1)], x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, z = a.z + (b.z - a.z) * f, k = 1 - (this.t - (a.t + (b.t - a.t) * f)) / LAST, w = 0.05 + 0.2 * Math.sin(Math.min(1, (1 - k) * 2.4 + 0.12) * Math.PI / 2) * (0.4 + k * 0.6), j = i * 6; this.pos[j] = this.pos[j + 3] = x; this.pos[j + 1] = y + w; this.pos[j + 4] = y - w; this.pos[j + 2] = this.pos[j + 5] = z; this.k[i * 4] = this.k[i * 4 + 2] = Math.max(0, k); }
    this.g.attributes.position.needsUpdate = this.g.attributes.k.needsUpdate = true; this.m.uniforms.t.value = this.t;
  }
  end() { this.fx.scene.remove(this.o); this.g.dispose(); this.m.dispose(); }
}

export const TRAILS = {
  'trail.embers': (fx, C) => ({ update: every(64, s => { s.ch.boneWorld(Math.random() < 0.5 ? 'footL' : 'footR', foot); fx.glow.add(foot.x + rand(0.12), Math.max(s.p.y + 0.05, foot.y) + rand(0, 0.1), foot.z + rand(0.12), rand(0.5), rand(0.4, 1.9), rand(0.5), col(Math.random() < 0.7 ? C.main : C.alt), rand(0.1, 0.3), rand(0.4, 0.9), -0.8, 1.2); }) }),
  'trail.petals': (fx, C) => ({ update: every(24, s => fx.flakes('petal').add(s.p.x + rand(0.35), s.p.y + rand(0.3, 1.45), s.p.z + rand(0.35), rand(0.5), rand(-0.1, 0.6), rand(0.5), Math.random() < 0.65 ? C.main : C.alt, rand(0.15, 0.24), rand(0.9, 1.5), { sway: 0.9 })) }),
  'trail.ribbon': (fx, C) => new Ribbon(fx, C),
  'trail.ink': (fx, C) => { const step = steps((s, f) => { for (const [c, k, o, y] of [[C.main, 1.38, 0.85, 0.03], ['#14102a', 1, 0.92, 0.045]]) { const m = basic(c, o), e = fx.put(SPLAT, m, V(f.x, s.p.y + y, f.z), 1.7, (q, x) => { x.scale.setScalar(0.3 * k * Math.min(1, 0.4 + q * 14)); m.opacity = o * Math.min(1, (1 - q) * 1.8); }); e.o.renderOrder = y > 0.04 ? 3 : 2; e.o.rotation.y = s.ch.root.rotation.y + (k > 1 ? 0 : 0.2); } fx.burst(V(f.x, s.p.y + 0.08, f.z), '#14102a', 4, 1.6, 0.09, 0.3, { dark: true, up: 1.2, grav: 7 }); }); return { update: (dt, s) => step(s) }; },
};
