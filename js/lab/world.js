// world.js — Plataforma de testes do laboratório: blocos, escada, rampa, plataforma móvel e trampolim.
// Colisão simples e previsível: cada peça tem um "topo" (altura do chão naquele ponto) e uma caixa no plano XZ.
import * as THREE from '../lib/three.module.min.js';

function gridTexture(a, b, lines) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = a; x.fillRect(0, 0, 256, 256);
  x.fillStyle = b; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128);
  x.strokeStyle = lines; x.lineWidth = 3; x.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.solids = [];   // { min:Vector3, max:Vector3, ramp?:{axis,dir}, mesh, move?, pad? }
    this.group = new THREE.Group(); scene.add(this.group);
    const tex = gridTexture('#9fb4c4', '#8aa2b4', '#6d8698');
    this.tex = tex;
    // chão principal: plataforma de 44 × 44 m flutuando (cair pela borda = renascer)
    this.box([-22, -2, -22], [22, 0, 22], 0x9fb4c4, true);
    // degraus
    for (let i = 0; i < 8; i++) this.box([6, 0, -4 + i * 0.5], [10, 0.22 * (i + 1), -3.5 + i * 0.5], 0xd9b38c);
    this.box([6, 0, 0], [10, 1.76, 5], 0xd9b38c);               // patamar no alto da escada
    // rampa até um deck alto
    this.ramp([-10, 0, -2], [-6, 2.2, 8], 'z', 1, 0xa7c48b);    // sobe no sentido +Z
    this.box([-10, 0, 8], [-4, 2.2, 13], 0x8fb07a);              // deck
    // blocos para subir pulando (alturas diferentes)
    this.box([-2, 0, -12], [0, 0.5, -10], 0xc98f8f);
    this.box([1, 0, -13], [3, 1.0, -11], 0xc98f8f);
    this.box([4, 0, -14], [6, 1.6, -12], 0xc98f8f);
    this.box([7, 0, -15], [9, 2.3, -13], 0xc98f8f);
    // viga estreita entre o deck e uma torre
    this.box([-4, 2.0, 10], [6, 2.2, 10.6], 0x7f8fa6);
    this.box([6, 0, 8.5], [10, 2.2, 12.5], 0x8fb07a);
    // pilares para correr em volta
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) this.box([12 + j * 3.5, 0, -10 + i * 3.4], [12.8 + j * 3.5, 3.2, -9.2 + i * 3.4], 0xb2a6c9);
    // parede baixa e parede alta
    this.box([-16, 0, -14], [-8, 0.45, -13.4], 0xbfbfbf);
    this.box([-16, 0, -18], [-8, 3.5, -17.4], 0xbfbfbf);
    // plataforma móvel (vai e volta) ao lado do deck
    this.mover = this.box([-13, 1.9, 9], [-10, 2.2, 12], 0xe6c35c);
    this.mover.move = { from: new THREE.Vector3(-13, 1.9, 9), axis: new THREE.Vector3(-1, 0, 0), dist: 5.5, speed: 0.22, t: 0 };
    this.box([-22, 0, 8.5], [-19, 2.2, 12.5], 0x8fb07a);       // torre do outro lado
    this.mover.delta = new THREE.Vector3();
    // trampolim
    const pad = this.box([2, 0, 14], [5, 0.25, 17], 0x5fd0e0); pad.pad = 15;
    // morrinho de rampas (lado e lado)
    this.ramp([14, 0, 8], [18, 1.2, 12], 'x', 1, 0xa7c48b);
    this.box([18, 0, 8], [20, 1.2, 12], 0x8fb07a);
    this.ramp([20, 0, 8], [24 - 2, 1.2, 12], 'x', -1, 0xa7c48b);
  }

  _mat(color, grid) {
    if (grid) return new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.95 });
    return new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  }
  box(min, max, color, grid) {
    const s = { min: new THREE.Vector3(...min), max: new THREE.Vector3(...max) };
    const size = new THREE.Vector3().subVectors(s.max, s.min);
    const g = new THREE.BoxGeometry(size.x, size.y, size.z);
    if (grid) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size.x / 2, uv.getY(i) * size.z / 2); }
    const m = new THREE.Mesh(g, this._mat(color, grid)); m.castShadow = !grid; m.receiveShadow = true;
    m.position.addVectors(s.min, s.max).multiplyScalar(0.5);
    this.group.add(m); s.mesh = m; this.solids.push(s); return s;
  }
  // rampa: caixa cujo topo sobe de min.y (início) até max.y (fim) ao longo do eixo; dir = 1 sobe no sentido +, -1 no sentido -
  ramp(min, max, axis, dir, color) {
    const s = { min: new THREE.Vector3(...min), max: new THREE.Vector3(...max), ramp: { axis, dir } };
    const lx = s.max.x - s.min.x, lz = s.max.z - s.min.z, h = s.max.y - s.min.y;
    // prisma triangular
    const shape = new THREE.Shape(); const L = axis === 'z' ? lz : lx;
    shape.moveTo(0, 0); shape.lineTo(L, 0); shape.lineTo(L, h); shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: axis === 'z' ? lx : lz, bevelEnabled: false });
    const m = new THREE.Mesh(g, this._mat(color)); m.castShadow = true; m.receiveShadow = true;
    if (axis === 'z') { if (dir > 0) { m.rotation.y = -Math.PI / 2; m.position.set(s.max.x, s.min.y, s.min.z); } else { m.rotation.y = Math.PI / 2; m.position.set(s.min.x, s.min.y, s.max.z); } }
    else { if (dir > 0) m.position.set(s.min.x, s.min.y, s.min.z); else { m.rotation.y = Math.PI; m.position.set(s.max.x, s.min.y, s.max.z); } }
    this.group.add(m); s.mesh = m; this.solids.push(s); return s;
  }

  // altura do topo da peça no ponto (x, z), ou null se o ponto não está sobre ela
  topAt(s, x, z, pad = 0) {
    if (x < s.min.x - pad || x > s.max.x + pad || z < s.min.z - pad || z > s.max.z + pad) return null;
    if (!s.ramp) return s.max.y;
    const { axis, dir } = s.ramp;
    let t = axis === 'z' ? (z - s.min.z) / (s.max.z - s.min.z) : (x - s.min.x) / (s.max.x - s.min.x);
    t = THREE.MathUtils.clamp(dir > 0 ? t : 1 - t, 0, 1);
    return s.min.y + (s.max.y - s.min.y) * t;
  }
  // chão mais alto debaixo do ponto que não esteja acima de maxY. Devolve { y, s } (y = -999 no vazio)
  ground(x, z, maxY) {
    let y = -999, best = null;
    for (const s of this.solids) {
      const t = this.topAt(s, x, z); if (t === null || t > maxY) continue;
      if (t > y) { y = t; best = s; }
    }
    return { y, s: best };
  }
  groundAt = (x, z, maxY = 1e9) => this.ground(x, z, maxY).y;

  update(dt, t) {
    const m = this.mover.move; const s = this.mover;
    const k = (1 - Math.cos(t * m.speed * Math.PI)) / 2;
    const nx = m.from.x + m.axis.x * m.dist * k, nz = m.from.z + m.axis.z * m.dist * k;
    const dx = nx - s.min.x, dz = nz - s.min.z;
    s.delta.set(dx, 0, dz);
    s.min.x += dx; s.max.x += dx; s.min.z += dz; s.max.z += dz;
    s.mesh.position.x += dx; s.mesh.position.z += dz;
  }
}
