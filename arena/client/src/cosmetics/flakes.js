// Pétalas e cacos: muitos pedaços pequenos desenhados de uma vez só (uma malha por tipo).
import * as THREE from '../../lib/three.module.min.js';
import { rand, col } from '../effects/parts.js';

const GEO = {
  petal() { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.bezierCurveTo(-0.35, 0.42, 0.2, 0.42, 0.5, 0.08); s.lineTo(0.4, 0); s.lineTo(0.5, -0.08); s.bezierCurveTo(0.2, -0.42, -0.35, -0.42, -0.5, 0); const g = new THREE.ShapeGeometry(s, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) ** 2 + p.getY(i) ** 2 * 1.6) * 0.6); g.computeVertexNormals(); return g; },
  shard() { return new THREE.TetrahedronGeometry(0.6, 0).scale(1, 0.32, 0.7); },
};
const WHITE = new THREE.Color('#fff'), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();

export class Flakes {
  constructor(scene, kind, n = 160) {
    this.mat = kind === 'shard' ? new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.22 }) : new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    this.o = new THREE.InstancedMesh(GEO[kind](), this.mat, n); this.o.frustumCulled = false; this.o.count = 0; this.o.setColorAt(0, col('#ffffff')); scene.add(this.o); this.n = n; this.list = [];
  }
  /** grav puxa para baixo, drag freia, sway balança para os lados. */
  add(x, y, z, vx, vy, vz, color, size, life, { grav = 0.9, drag = 1.6, sway = 0, spin = 5 } = {}) { if (this.density < 1 && Math.random() > this.density) return; if (this.list.length >= this.n) this.list.shift(); this.list.push({ x, y, z, vx, vy, vz, c: col(color).clone().lerp(WHITE, rand(0, 0.3)), size, life, t: 0, grav, drag, sway, a: rand(3.1), b: rand(3.1), sa: rand(spin), sb: rand(spin), w: rand(3) }); }
  update(dt) {
    if (!this.list.length) { this.o.count = 0; return; } this.list = this.list.filter(f => (f.t += dt) < f.life);
    this.list.forEach((f, i) => { const d = Math.exp(-f.drag * dt), k = f.t / f.life; f.vx *= d; f.vy = f.vy * d - f.grav * dt; f.vz *= d; const s = f.sway * Math.sin(f.t * 5 + f.w); f.x += (f.vx + s) * dt; f.y += f.vy * dt; f.z += (f.vz + s * 0.6) * dt; f.a += f.sa * dt; f.b += f.sb * dt; Q.setFromEuler(E.set(f.a, f.b, f.w)); M.compose(P.set(f.x, f.y, f.z), Q, S.setScalar(f.size * Math.min(1, k * 12) * Math.min(1, (1 - k) * 3))); this.o.setMatrixAt(i, M); this.o.setColorAt(i, f.c); });
    this.o.count = this.list.length; this.o.instanceMatrix.needsUpdate = this.o.instanceColor.needsUpdate = true;
  }
  clear() { this.list = []; this.o.count = 0; }
}
