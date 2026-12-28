// Partículas em um único conjunto de pontos, com vetor fixo (sem criar lixo de memória durante o jogo).
import * as THREE from 'three';
const MAX = 900;

export class Particles {
  constructor(scene) {
    this.p = new Float32Array(MAX * 3); this.v = new Float32Array(MAX * 3); this.c = new Float32Array(MAX * 4);
    this.s = new Float32Array(MAX); this.life = new Float32Array(MAX); this.full = new Float32Array(MAX);
    this.grav = new Float32Array(MAX); this.alpha = new Float32Array(MAX); this.next = 0; this.amount = 1; this.leafT = 0;
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.s, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { k: { value: 800 } },
      vertexShader: 'attribute vec4 color; attribute float size; varying vec4 vc; uniform float k; void main(){ vc = color; vec4 m = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * m; gl_PointSize = min(size * k / max(.1,-m.z), 90.); }',
      fragmentShader: 'varying vec4 vc; void main(){ vec2 d = abs(gl_PointCoord - .5); float a = 1. - smoothstep(.34, .5, d.x + d.y); if (a * vc.a < .01) discard; gl_FragColor = vec4(vc.rgb, vc.a * a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; scene.add(this.points);
    this.color = new THREE.Color();
  }
  spawn(x, y, z, vx, vy, vz, hex, size, life, grav = 0, alpha = 1) {
    const i = this.next; this.next = (i + 1) % MAX; this.color.set(hex);
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.c.set([this.color.r, this.color.g, this.color.b, alpha], i * 4);
    this.s[i] = size; this.life[i] = this.full[i] = life; this.grav[i] = grav; this.alpha[i] = alpha;
  }
  burst(x, y, z, n, { hex = '#e8d8c2', speed = 2, up = 1.2, size = 0.14, life = 0.5, grav = 2, alpha = 0.7, dx = 0, dz = 0 } = {}) {
    n = Math.round(n * this.amount);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.6);
      this.spawn(x + Math.cos(a) * 0.15, y + 0.06, z + Math.sin(a) * 0.15, Math.cos(a) * s + dx, up * Math.random(), Math.sin(a) * s + dz, hex, size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), -grav, alpha);
    }
  }
  update(dt, cam, viewH) {
    this.mat.uniforms.k.value = viewH;
    // folhas de ginkgo ao vento, em volta da câmera
    this.leafT += dt * 9 * this.amount;
    while (this.leafT > 1) {
      this.leafT--;
      this.spawn(cam.x + (Math.random() - 0.5) * 36, 5 + Math.random() * 7, cam.z + (Math.random() - 0.5) * 36, 0.7 + Math.random(), -0.7 - Math.random() * 0.5, 0.3, Math.random() > 0.35 ? '#f3c23c' : '#e88f3a', 0.075, 7, 0, 0.95);
    }
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt; const j = i * 3;
      this.v[j + 1] += this.grav[i] * dt;
      this.p[j] += this.v[j] * dt; this.p[j + 1] = Math.max(0.03, this.p[j + 1] + this.v[j + 1] * dt); this.p[j + 2] += this.v[j + 2] * dt;
      const f = Math.max(0, this.life[i] / this.full[i]);
      this.c[i * 4 + 3] = this.life[i] <= 0 ? 0 : this.alpha[i] * Math.min(1, f * 2.2);
    }
    for (const k of ['position', 'color', 'size']) this.g.attributes[k].needsUpdate = true;
  }
}
