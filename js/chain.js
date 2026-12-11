// chain.js — corrente com física (4.9), usada pela kusarigama.
// Pontos ligados por elos de tamanho fixo (Verlet): a gravidade puxa, o movimento das mãos balança a corrente,
// e as duas pontas ficam presas (cabo da foice e peso). Desenho: elos finos + argolas (2 InstancedMesh).
import * as THREE from './lib/three.module.min.js';

const N = 28; // pontos
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const _ab = new THREE.Vector3(), _d2 = new THREE.Vector3(), _cl = new THREE.Vector3();
const _r90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);

export class Chain {
  constructor(scene, color = 0xb8bec8) {
    this.scene = scene;
    this.p = Array.from({ length: N }, () => new THREE.Vector3());
    this.o = Array.from({ length: N }, () => new THREE.Vector3());
    const mat = new THREE.MeshLambertMaterial({ color });
    this.links = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 4).translate(0, 0.5, 0), mat, N - 1);
    this.rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.034, 0.01, 3, 6), mat, N);
    for (const m of [this.links, this.rings]) { m.frustumCulled = false; m.castShadow = false; scene.add(m); }
    this.ready = false; this.slack = 1.1;
    // 4.10: corpo de quem segura (cápsulas a-b com raio r, mundo) — a corrente encosta e escorrega, não atravessa
    this.caps = []; this.nCaps = 0;
  }
  // define a cápsula i (reaproveita os vetores, sem criar lixo a cada quadro)
  setCap(i, a, b, r) {
    const c = this.caps[i] || (this.caps[i] = { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0 });
    c.a.copy(a); c.b.copy(b); c.r = r; if (i >= this.nCaps) this.nCaps = i + 1;
  }
  // o meio de cada elo também não entra (com a corrente longa os pontos ficam afastados e o elo "cortaria" o corpo)
  pushSeg(i) {
    const A = this.p[i], B = this.p[i + 1];
    for (let k = 0; k < this.nCaps; k++) {
      const c = this.caps[k]; _cl.lerpVectors(A, B, 0.5); _ab.copy(c.b).sub(c.a); const L2 = _ab.lengthSq();
      const t = L2 > 1e-9 ? Math.max(0, Math.min(1, _d2.copy(_cl).sub(c.a).dot(_ab) / L2)) : 0;
      _d2.copy(_cl).sub(_ab.multiplyScalar(t).add(c.a)); const d = _d2.length();
      if (d >= c.r) continue;
      if (d < 1e-5) _d2.set(0, 0, 1); else _d2.multiplyScalar(1 / d);
      const push = c.r - d;
      if (i > 0) A.addScaledVector(_d2, push);
      if (i + 1 < N - 1) B.addScaledVector(_d2, push);
    }
  }
  pushOut(i) {
    const P = this.p[i];
    for (let k = 0; k < this.nCaps; k++) {
      const c = this.caps[k]; _ab.copy(c.b).sub(c.a); const L2 = _ab.lengthSq();
      const t = L2 > 1e-9 ? Math.max(0, Math.min(1, _d2.copy(P).sub(c.a).dot(_ab) / L2)) : 0;
      _cl.copy(c.a).addScaledVector(_ab, t); _d2.copy(P).sub(_cl); const d = _d2.length();
      if (d >= c.r) continue;
      if (d < 1e-5) _d2.set(0, 0, 1); else _d2.multiplyScalar(1 / d);
      P.copy(_cl).addScaledVector(_d2, c.r);
      // atrito: perde parte da velocidade ao raspar no corpo
      this.o[i].lerp(P, 0.35);
    }
  }
  // a, b: pontas (mundo). len: comprimento da corrente solta; se as pontas se afastam mais, ela estica.
  update(dt, a, b, len = this.slack) {
    const p = this.p, o = this.o;
    if (!this.ready || p[0].distanceToSquared(a) > 25) { // começa (ou teletransporte): reta entre as pontas
      for (let i = 0; i < N; i++) { p[i].lerpVectors(a, b, i / (N - 1)); o[i].copy(p[i]); }
      this.ready = true;
    }
    const h = Math.min(dt, 1 / 30), dist = a.distanceTo(b), rest = Math.max(len, dist * 1.005) / (N - 1);
    const g = 9.8 * h * h;
    for (let i = 1; i < N - 1; i++) { // Verlet com um pouco de atrito do ar
      const v = _d.copy(p[i]).sub(o[i]).multiplyScalar(0.985);
      o[i].copy(p[i]); p[i].add(v); p[i].y -= g;
    }
    p[0].copy(a); p[N - 1].copy(b);
    for (let it = 0; it < 8; it++) {
      for (let i = 0; i < N - 1; i++) {
        const A = p[i], B = p[i + 1]; _d.copy(B).sub(A); const L = _d.length();
        if (L <= rest || L < 1e-6) continue; // corrente: não estica além do elo, mas pode ficar frouxa
        const k = (L - rest) / L;
        if (i === 0) B.addScaledVector(_d, -k);
        else if (i + 1 === N - 1) A.addScaledVector(_d, k);
        else { A.addScaledVector(_d, k * 0.5); B.addScaledVector(_d, -k * 0.5); }
      }
      p[0].copy(a); p[N - 1].copy(b);
      if (this.nCaps) { for (let i = 1; i < N - 1; i++) this.pushOut(i); for (let i = 0; i < N - 1; i++) this.pushSeg(i); }
    }
    // não atravessa o chão
    if (this.ground) for (let i = 1; i < N - 1; i++) { const gy = this.ground(p[i].x, p[i].z) + 0.03; if (p[i].y < gy) { p[i].y = gy; o[i].y = gy; } }
    // desenho
    for (let i = 0; i < N - 1; i++) {
      _d.copy(p[i + 1]).sub(p[i]); const L = _d.length() || 1e-4;
      _q.setFromUnitVectors(_up, _d.multiplyScalar(1 / L)); _s.set(1, L, 1);
      this.links.setMatrixAt(i, _m.compose(p[i], _q, _s));
      if (i % 2) _q.multiply(_r90);
      _s.set(1, 1, 1); this.rings.setMatrixAt(i, _m.compose(p[i], _q, _s));
    }
    this.rings.setMatrixAt(N - 1, _m.compose(p[N - 1], _q, _s));
    this.links.instanceMatrix.needsUpdate = true; this.rings.instanceMatrix.needsUpdate = true;
  }
  set visible(v) { this.links.visible = this.rings.visible = v; }
  dispose() {
    for (const m of [this.links, this.rings]) { this.scene.remove(m); m.geometry.dispose(); }
    this.links.material.dispose();
  }
}
