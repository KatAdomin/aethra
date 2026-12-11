// effects.js — efeitos visuais: partículas (1 draw call por pool), arcos de golpe,
// ondas de choque, marcações de área, números de dano flutuantes e feixes.
import * as THREE from './lib/three.module.min.js';
import { rand } from './utils.js';

class ParticlePool {
  constructor(scene, max, additive) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max); this.size0 = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.uniforms = { uScale: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec3 aColor; attribute float aSize; attribute float aAlpha; uniform float uScale; varying vec3 vC; varying float vA;
        void main(){ vC = aColor; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * uScale * (300.0 / max(-mv.z, 0.1)); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard; float a = vA * (1.0 - smoothstep(0.25, 0.5, r)); gl_FragColor = vec4(vC, a); }`,
    });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = 5;
    scene.add(this.points);
  }
  spawn(x, y, z, vx, vy, vz, color, size, life, grav = 0) {
    let i = this.n < this.max ? this.n++ : Math.floor(Math.random() * this.max);
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.col[i * 3] = color.r; this.col[i * 3 + 1] = color.g; this.col[i * 3 + 2] = color.b;
    this.size[i] = this.size0[i] = size; this.life[i] = this.maxLife[i] = life; this.grav[i] = grav; this.alpha[i] = 1;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { // remove trocando com o último
        const j = --this.n;
        if (i !== j) {
          for (let k = 0; k < 3; k++) { this.pos[i * 3 + k] = this.pos[j * 3 + k]; this.vel[i * 3 + k] = this.vel[j * 3 + k]; this.col[i * 3 + k] = this.col[j * 3 + k]; }
          this.life[i] = this.life[j]; this.maxLife[i] = this.maxLife[j]; this.size0[i] = this.size0[j]; this.grav[i] = this.grav[j];
          i--;
        }
        continue;
      }
      this.vel[i * 3 + 1] -= this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const f = this.life[i] / this.maxLife[i];
      this.alpha[i] = Math.min(1, f * 1.6); this.size[i] = this.size0[i] * (0.4 + f * 0.6);
    }
    const g = this.points.geometry;
    g.setDrawRange(0, this.n);
    for (const a of ['position', 'aColor', 'aSize', 'aAlpha']) g.attributes[a].needsUpdate = true;
  }
}

export class Effects {
  constructor(game) {
    this.game = game; const scene = game.scene;
    this.glow = new ParticlePool(scene, 700, true);
    this.soft = new ParticlePool(scene, 300, false);
    this.items = [];
    this.layer = document.getElementById('fx-layer');
    this.texts = [];
    this.tmpV = new THREE.Vector3();
    this._c = new THREE.Color();
    this.quality = 1;
  }
  setPixelScale(s) { this.glow.uniforms.uScale.value = s; this.soft.uniforms.uScale.value = s; }
  burst(pos, color, n = 16, speed = 4, size = 0.35, grav = 6) {
    const c = this._c.set(color);
    n = Math.ceil(n * this.quality);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u);
      const s = speed * (0.4 + Math.random() * 0.8);
      this.glow.spawn(pos.x, pos.y, pos.z, Math.cos(a) * r * s, Math.abs(u) * s + 1, Math.sin(a) * r * s, c, size * (0.6 + Math.random() * 0.8), 0.35 + Math.random() * 0.45, grav);
    }
  }
  trail(pos, color, size = 0.3) { this.glow.spawn(pos.x + rand(-0.1, 0.1), pos.y + rand(-0.1, 0.1), pos.z + rand(-0.1, 0.1), 0, 0.3, 0, this._c.set(color), size, 0.35, 0); }
  dust(pos) { const c = this._c.set(0xd9c7a0); for (let i = 0; i < 3 * this.quality; i++) this.soft.spawn(pos.x + rand(-0.3, 0.3), pos.y + 0.1, pos.z + rand(-0.3, 0.3), rand(-0.6, 0.6), rand(0.4, 1.2), rand(-0.6, 0.6), c, rand(0.4, 0.7), 0.6, 0.5); }
  splash(pos) { const c = this._c.set(0xeaf8ff); for (let i = 0; i < 4; i++) this.soft.spawn(pos.x + rand(-0.4, 0.4), 0.1, pos.z + rand(-0.4, 0.4), rand(-1, 1), rand(1.5, 3), rand(-1, 1), c, rand(0.25, 0.45), 0.5, 9); }

  _add(mesh, life, update) { this.game.scene.add(mesh); this.items.push({ mesh, life, max: life, update }); }

  slash(pos, facing, color = 0xffffff, radius = 2.6, arc = 2.2, tilt = 0, reverse = false) {
    const g = new THREE.RingGeometry(radius * 0.55, radius, 18, 1, -arc / 2, arc);
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(pos.x, pos.y + 1.1, pos.z);
    mesh.rotation.order = 'YXZ'; mesh.rotation.set(-Math.PI / 2 + tilt, facing - Math.PI / 2, 0);
    if (reverse) mesh.scale.x = -1;
    this._add(mesh, 0.22, (it, f) => { m.opacity = f * 0.85; mesh.scale.setScalar(1 + (1 - f) * 0.25); if (reverse) mesh.scale.x *= -1; });
  }
  ring(pos, color, radius = 4, life = 0.45, y = 0.15) {
    const g = new THREE.RingGeometry(0.85, 1, 40);
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(pos.x, pos.y + y, pos.z);
    this._add(mesh, life, (it, f) => { const s = radius * (1 - f * f * 0.85 + 0.15); mesh.scale.set(s, s, s); m.opacity = f; });
  }
  // 4.15: onda de choque — anel alto que cresce do chefe até maxR (pular por cima para desviar)
  shockwave(pos, color, maxR = 16, speed = 11) {
    const life = maxR / speed, grp = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.9, 48, 1, true), m); wall.position.y = 0.45; grp.add(wall);
    const m2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), m2); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.1; grp.add(rim);
    grp.position.set(pos.x, pos.y, pos.z);
    this._add(grp, life, (it, f) => { const s = Math.max(0.3, maxR * (1 - f)); wall.scale.set(s, 1, s); rim.scale.set(s, s, s); m.opacity = 0.35 + f * 0.5; m2.opacity = f * 0.6; });
    return grp;
  }
  beam(pos, color, life = 1.2, r = 1.2) {
    const g = new THREE.CylinderGeometry(r, r, 14, 12, 1, true);
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(g, m); mesh.position.set(pos.x, pos.y + 7, pos.z);
    this._add(mesh, life, (it, f) => { m.opacity = f * 0.5; mesh.scale.set(f, 1, f); });
  }
  // Marcação de ataque inimigo em área (preenche até o impacto)
  telegraph(pos, radius, dur, color = 0xff3b30) {
    const grp = new THREE.Group();
    const m1 = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, depthWrite: false });
    const m2 = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false });
    const outer = new THREE.Mesh(new THREE.RingGeometry(radius * 0.94, radius, 40), m2);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), m1);
    for (const o of [outer, fill]) { o.rotation.x = -Math.PI / 2; grp.add(o); }
    grp.position.set(pos.x, pos.y + 0.12, pos.z);
    this._add(grp, dur, (it, f) => { const s = 1 - f; fill.scale.set(s, s, s); m1.opacity = 0.2 + s * 0.25; });
    return grp;
  }
  // Texto flutuante (dano, cura, XP)
  text(pos, str, cls = '') {
    if (!this.game.settings.damageNumbers && (cls === 'dmg' || cls === 'crit')) return;
    let el = this.texts.find((t) => !t.active);
    if (!el) { const d = document.createElement('div'); d.className = 'ftext'; this.layer.appendChild(d); el = { el: d, active: false }; this.texts.push(el); }
    el.active = true; el.el.textContent = str; el.el.className = 'ftext ' + cls; el.el.style.display = 'block';
    el.pos = pos.clone(); el.pos.y += 2.2; el.pos.x += rand(-0.4, 0.4); el.t = 0; el.life = cls.includes('big') ? 1.3 : 0.95;
  }
  clearAll() {
    for (const it of this.items) { this.game.scene.remove(it.mesh); it.mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    this.items = [];
  }
  update(dt, camera) {
    this.glow.update(dt); this.soft.update(dt);
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]; it.life -= dt;
      const f = Math.max(0, it.life / it.max);
      it.update(it, f);
      if (it.life <= 0) {
        this.game.scene.remove(it.mesh);
        it.mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.items.splice(i, 1);
      }
    }
    const w = window.innerWidth, h = window.innerHeight;
    for (const t of this.texts) {
      if (!t.active) continue;
      t.t += dt;
      if (t.t > t.life) { t.active = false; t.el.style.display = 'none'; continue; }
      const v = this.tmpV.copy(t.pos); v.y += t.t * 1.4; v.project(camera);
      if (v.z > 1) { t.el.style.display = 'none'; continue; }
      t.el.style.display = 'block';
      const sc = t.t < 0.12 ? 0.6 + t.t * 4 : 1;
      t.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px) translate(-50%,-50%) scale(${sc})`;
      t.el.style.opacity = String(Math.min(1, (t.life - t.t) * 3));
    }
  }
}
