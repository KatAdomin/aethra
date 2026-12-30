// Pétalas e cacos e as formas das skins: muitos pedaços pequenos desenhados de uma vez só (uma malha por tipo).
import * as THREE from '../../lib/three.module.min.js';
import { rand, col } from '../effects/parts.js';

const shape = pts => new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))), ring = (n, r) => shape(Array.from({ length: n }, (_, i) => [Math.sin(i / n * 6.283) * r(i), Math.cos(i / n * 6.283) * r(i)])), ball = () => new THREE.IcosahedronGeometry(0.5, 1);
const bend = (g, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) ** 2 + p.getY(i) ** 2 * 0.6) * k); return g; };
const LIT = ['shard', 'coin', 'pearl', 'pom', 'bead', 'crane', 'stone', 'gift', 'lantern'];
const GEO = {
  petal() { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.bezierCurveTo(-0.35, 0.42, 0.2, 0.42, 0.5, 0.08); s.lineTo(0.4, 0); s.lineTo(0.5, -0.08); s.bezierCurveTo(0.2, -0.42, -0.35, -0.42, -0.5, 0); const g = new THREE.ShapeGeometry(s, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) ** 2 + p.getY(i) ** 2 * 1.6) * 0.6); g.computeVertexNormals(); return g; },
  // formas das skins (effects/skins.js)
  snow() { return ring(12, i => i % 2 ? 0.13 : 0.5); }, star() { return ring(10, i => i % 2 ? 0.21 : 0.5); }, spark() { return ring(4, i => i % 2 ? 0.09 : 0.6); }, ember() { return ring(4, i => i % 2 ? 0.26 : 0.5); }, coin() { return new THREE.CylinderGeometry(0.5, 0.5, 0.1, 14).rotateX(Math.PI / 2); },
  leaf() { return shape([[0, 0.6], [0.1, 0.2], [0.09, -0.3], [0, -0.6], [-0.09, -0.3], [-0.1, 0.2]]); }, maple() { return ring(14, i => i % 2 ? 0.24 : [0.55, 0.48, 0.42, 0.3, 0.42, 0.48, 0.5][i / 2 | 0]); }, bolt() { return shape([[-0.05, 0.5], [0.22, 0.5], [0.06, 0.12], [0.28, 0.12], [-0.16, -0.5], [-0.02, -0.06], [-0.24, -0.06]]); },
  note() { return shape([[-0.42, -0.5], [-0.2, -0.56], [0, -0.42], [0.04, 0.24], [0.42, 0.36], [0.42, 0.56], [-0.08, 0.46], [-0.1, -0.24], [-0.36, -0.24]]); }, paper() { return shape([[-0.4, -0.3], [0.5, -0.1], [-0.1, 0.45]]); }, confetti() { return new THREE.PlaneGeometry(0.5, 0.95); },
  crane() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.12, 0.62, 0.34, 0, 0, 0, -0.12, 0, 0, 0.12, -0.62, 0.34, 0, 0, -0.06, 0.1, 0, 0.12, 0.08, 0, 0.26, 0.5, 0, -0.06, -0.1, 0, 0.12, -0.08, 0, 0.2, -0.55], 3)); g.computeVertexNormals(); return g; },
  heart() { const s = new THREE.Shape(); s.moveTo(0, -0.45); s.bezierCurveTo(-0.72, 0.06, -0.4, 0.58, 0, 0.22); s.bezierCurveTo(0.4, 0.58, 0.72, 0.06, 0, -0.45); return new THREE.ShapeGeometry(s, 4); }, sakura() { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.5, -0.1, 0.42, 0.42, 0.14, 0.5); s.lineTo(0, 0.34); s.lineTo(-0.14, 0.5); s.bezierCurveTo(-0.42, 0.42, -0.5, -0.1, 0, -0.5); return bend(new THREE.ShapeGeometry(s, 4), 0.5); },
  rose() { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.62, -0.3, 0.6, 0.5, 0, 0.46); s.bezierCurveTo(-0.6, 0.5, -0.62, -0.3, 0, -0.5); return bend(new THREE.ShapeGeometry(s, 4), 0.9); }, pearl: ball, pom: ball, bead: ball, bubble() { return new THREE.TorusGeometry(0.45, 0.07, 5, 16); },
  shoe() { const o = Array.from({ length: 13 }, (_, i) => -2.5 + i / 12 * 5); return shape([...o.map(a => [Math.sin(a) * 0.5, Math.cos(a) * 0.55]), ...o.reverse().map(a => [Math.sin(a) * 0.29, Math.cos(a) * 0.34])]); }, cross() { return shape([[-0.09, 0.5], [0.09, 0.5], [0.09, 0.24], [0.32, 0.24], [0.32, 0.08], [0.09, 0.08], [0.09, -0.5], [-0.09, -0.5], [-0.09, 0.08], [-0.32, 0.08], [-0.32, 0.24], [-0.09, 0.24]]); },
  feather() { const s = new THREE.Shape(); s.moveTo(0, -0.6); s.bezierCurveTo(0.26, -0.2, 0.22, 0.3, 0.05, 0.6); s.bezierCurveTo(-0.2, 0.3, -0.2, -0.2, 0, -0.6); return bend(new THREE.ShapeGeometry(s, 4), 0.7); }, stone() { return new THREE.DodecahedronGeometry(0.5, 0).scale(1, 0.75, 0.85); }, lantern() { return new THREE.CylinderGeometry(0.3, 0.3, 0.7, 10, 3).toNonIndexed(); }, gift() { return new THREE.BoxGeometry(0.75, 0.75, 0.75); },
  shard() { return new THREE.TetrahedronGeometry(0.6, 0).scale(1, 0.32, 0.7); },
};
const WHITE = new THREE.Color('#fff'), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();

export const FLAKES = Object.keys(GEO);
export class Flakes {
  constructor(scene, kind, n = 160) {
    this.mat = LIT.includes(kind) ? new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true, emissive: 0xffffff, emissiveIntensity: kind === 'shard' ? 0.22 : 0.06 }) : new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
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
