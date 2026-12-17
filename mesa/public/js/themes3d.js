// Os cenários extras da mesa 3D: navio pirata no meio do mar, taverna e floresta de dia.
// (A casa fica em room3d.js.) Tudo é desenhado no navegador. Chão em y = -12, tampo da mesa em y = 0.
import * as THREE from './vendor/three.module.min.js';
import { FLOOR, CEIL, HX, HZ, canvasTex, rng, std, box, floorTex, stoneTex } from './room3d.js';

const SKY_R = 300;      // céu: esfera em volta de tudo (a câmera enxerga até 420)

// ---------- ajudas ----------
function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
}

// junta várias peças coloridas numa malha só (bem mais leve para desenhar)
class Merge {
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  add(geo, color, m) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    g.applyMatrix4(m);
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = new THREE.Color(color);
    for (let i = 0; i < p.length; i++) { this.pos.push(p[i]); this.nor.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) this.col.push(c.r, c.g, c.b);
    g.dispose();
    return this;
  }
  mesh(extra = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, ...extra }));
  }
}

function rope(parent, a, b, r = 0.12, material) {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 5), material);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(m);
  return m;
}

// céu de dia: degradê, sol e nuvens; embaixo do horizonte fica da cor do horizonte (some na névoa)
function skyDome(room, top, horizon, { sun = [0.32, 0.26], clouds = 14 } = {}) {
  const tex = canvasTex(1024, 512, (g, w, hh) => {
    const grd = g.createLinearGradient(0, 0, 0, hh);
    grd.addColorStop(0, top); grd.addColorStop(0.47, horizon); grd.addColorStop(1, horizon);
    g.fillStyle = grd; g.fillRect(0, 0, w, hh);
    const sx = sun[0] * w, sy = sun[1] * hh;
    const sg = g.createRadialGradient(sx, sy, 4, sx, sy, 90);
    sg.addColorStop(0, 'rgba(255,255,235,1)'); sg.addColorStop(0.15, 'rgba(255,250,215,0.9)'); sg.addColorStop(1, 'rgba(255,250,215,0)');
    g.fillStyle = sg; g.fillRect(sx - 90, sy - 90, 180, 180);
    const r = rng(77);
    for (let i = 0; i < clouds; i++) {
      const cx = r() * w, cy = hh * (0.18 + r() * 0.24), cw = 50 + r() * 90;
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * cw * 1.6, cy + (r() - 0.5) * 12, cw * (0.35 + r() * 0.3), 10 + r() * 10, 0, 0, 7); g.fill(); }
    }
  }, { aniso: 1 });
  const m = new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1;
  room.group.add(m);
}

function barrelGeo() {
  const prof = [[0, -2.6], [1.7, -2.6], [2.05, -1.3], [2.2, 0], [2.05, 1.3], [1.7, 2.6], [0, 2.6]].map(([a, b]) => new THREE.Vector2(a, b));
  return new THREE.LatheGeometry(prof, 14);
}
function barrel(parent, x, y, z, { lying = false, ry = 0, s = 1 } = {}) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.scale.setScalar(s); parent.add(grp);
  const b = new THREE.Mesh(barrelGeo(), std(0x7a4a26, { roughness: 0.8 })); grp.add(b);
  for (const yy of [-1.8, 1.8]) { const t = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.12, 5, 18), std(0x2a2a2e, { metalness: 0.5, roughness: 0.5 })); t.rotation.x = Math.PI / 2; t.position.y = yy; grp.add(t); }
  if (lying === 'z') grp.rotation.x = Math.PI / 2;      // deitado com a tampa virada para a frente
  else if (lying) grp.rotation.z = Math.PI / 2;
  return grp;
}
function crate(parent, x, y, z, s = 1, ry = 0) {
  const tex = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#9a6a3a'; g.fillRect(0, 0, w, w);
    g.strokeStyle = '#5a3a1a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, w - 6);
    g.beginPath(); g.moveTo(6, 6); g.lineTo(w - 6, w - 6); g.stroke();
    g.lineWidth = 2; for (let yy = 32; yy < w; yy += 32) { g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); }
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(5 * s, 5 * s, 5 * s), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  m.position.set(x, y + 2.5 * s, z); m.rotation.y = ry; parent.add(m);
  return m;
}
function anchorAt(room, x, z, ry = 0) { const a = new THREE.Group(); a.position.set(x, 0, z); a.rotation.y = ry; room.group.add(a); return a; }

// =====================================================================
// NAVIO PIRATA: convés de madeira no meio do mar, mastros, velas, canhões
// =====================================================================
export function buildPirate(room, look) {
  Object.assign(look, { bg: 0xcfe9f7, fog: [0xcfe9f7, 150, 300], hemi: [0xd8ecff, 0x2a5070, 1.45], sun: [0xfff1d6, 2.7, [-20, 40, 12]], fill: 0.45, exposure: 1.02 });
  const g = room.group;
  skyDome(room, '#2f7fcf', '#cfe9f7', { sun: [0.62, 0.3] });

  // mar
  const water = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#1d5f8e'; c.fillRect(0, 0, w, w);
    const r = rng(31); c.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * w, l = 10 + r() * 22;
      c.strokeStyle = r() < 0.5 ? 'rgba(160,215,240,0.45)' : 'rgba(10,50,90,0.5)';
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 4, x + l, y); c.stroke();
    }
  }, { repeat: [90, 90], aniso: room.aniso });
  room.water = water;
  const WATER = FLOOR - 15;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: water, roughness: 0.3, metalness: 0.15 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = WATER; g.add(sea);

  // casco e convés
  const outline = [[-30, 58], [30, 58], [32, 20], [31, -25], [24, -55], [12, -72], [0, -80], [-12, -72], [-24, -55], [-31, -25], [-32, 20]];
  // meia largura do convés numa certa altura z (para os cabos irem até a amurada)
  const halfW = (z) => {
    const side = outline.slice(1, 7);
    for (let i = 1; i < side.length; i++) {
      const [x1, z1] = side[i - 1], [x2, z2] = side[i];
      if ((z <= z1 && z >= z2) || (z >= z1 && z <= z2)) return x1 + (x2 - x1) * ((z - z1) / ((z2 - z1) || 1));
    }
    return 20;
  };
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  const deckTex = canvasTex(512, 512, (c, w, hh) => {
    const r = rng(17), n = 8, pw = w / n;
    for (let i = 0; i < n; i++) {
      let y = -r() * 300;
      while (y < hh) {
        const len = 240 + r() * 300;
        c.fillStyle = `hsl(${28 + r() * 8}, ${30 + r() * 10}%, ${40 + r() * 10}%)`; c.fillRect(i * pw, y, pw, len);
        c.fillStyle = 'rgba(40,20,8,0.8)'; c.fillRect(i * pw, y + len - 2, pw, 2);
        c.fillStyle = '#2a170a'; c.beginPath(); c.arc(i * pw + 8, y + 10, 2, 0, 7); c.arc(i * pw + pw - 8, y + 10, 2, 0, 7); c.fill();
        y += len;
      }
      c.fillStyle = '#24140a'; c.fillRect(i * pw, 0, 2, hh);
    }
  }, { aniso: room.aniso });
  deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping; deckTex.repeat.set(1 / 26, 1 / 26);
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.85 }));
  deck.rotation.x = -Math.PI / 2; deck.position.y = FLOOR; g.add(deck);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 24, bevelEnabled: false }), std(0x3b2414, { roughness: 0.7, side: THREE.DoubleSide }));
  hull.rotation.x = -Math.PI / 2; hull.position.y = FLOOR - 24.05; g.add(hull);
  const stripe = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false }), std(0xb8862e, { roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }));
  stripe.rotation.x = -Math.PI / 2; stripe.position.y = FLOOR - 6; stripe.scale.set(1.012, 1.012, 1); g.add(stripe);
  // amurada (a "parede" baixa em volta do convés) com corrimão
  const bul = std(0x5a341c, { roughness: 0.75 }), rail = std(0x7a4a26, { roughness: 0.6 });
  for (let i = 0; i < outline.length; i++) {
    const [x1, z1] = outline[i], [x2, z2] = outline[(i + 1) % outline.length];
    const len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(z2 - z1, x2 - x1);
    const w = box(len, 5.5, 1, bul, (x1 + x2) / 2, FLOOR + 2.75, (z1 + z2) / 2, g); w.rotation.y = -a;
    const r2 = box(len + 0.8, 0.6, 1.8, rail, (x1 + x2) / 2, FLOOR + 5.8, (z1 + z2) / 2, g); r2.rotation.y = -a;
  }

  // canhões nos dois lados
  const iron = std(0x1d1d22, { roughness: 0.45, metalness: 0.7 }), carW = std(0x4a2c18);
  for (const side of [-1, 1]) for (const z of [-38, -22, 28, 42]) {
    const x = side * (outline[3][0] - (z < -30 ? 3 : 2) - 4.5);
    const c = new THREE.Group(); c.position.set(x, FLOOR, z); c.rotation.y = side * Math.PI / 2; g.add(c);
    box(3.6, 1.6, 5, carW, 0, 1.6, 0, c);
    for (const [wx, wz] of [[-1.9, -1.6], [1.9, -1.6], [-1.9, 1.8], [1.9, 1.8]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.5, 12), carW); wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.9, wz); c.add(wh); }
    const barrelC = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 7, 14), iron); barrelC.rotation.x = Math.PI / 2; barrelC.position.set(0, 3.2, 1.6); c.add(barrelC);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), iron); knob.position.set(0, 3.2, -2.2); c.add(knob);
  }
  // balas de canhão empilhadas
  for (const [x, z] of [[-18, -48], [18, 46]]) for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), iron); const lv = i < 3 ? 0 : i < 5 ? 1 : 2; b.position.set(x + (i % 3 - 1) * 1.6 * (lv ? 0.5 : 1) + (lv === 2 ? 0 : 0), FLOOR + 0.8 + lv * 1.3, z + (lv === 1 ? 0.8 * ((i % 2) * 2 - 1) : 0)); g.add(b); }

  // mastros, vergas e velas (somem olhando de cima)
  const rig = room.rig = new THREE.Group(); g.add(rig);
  const mastM = std(0x6b4325, { roughness: 0.7 });
  const sailTex = (emblem) => canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#efe4c8'; c.fillRect(0, 0, w, w);
    c.strokeStyle = 'rgba(120,100,70,0.35)'; c.lineWidth = 2;
    for (let x = 32; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, w); c.stroke(); }
    const r = rng(5); c.globalAlpha = 0.08; for (let i = 0; i < 800; i++) { c.fillStyle = '#6b5a3a'; c.fillRect(r() * w, r() * w, 2, 2); } c.globalAlpha = 1;
    if (emblem) {
      c.save(); c.translate(w / 2, w / 2); c.strokeStyle = '#8a1e1e'; c.fillStyle = '#8a1e1e'; c.lineWidth = 8;
      c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 70, Math.sin(a) * 70); } c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(0, -70); c.lineTo(-60, 35); c.lineTo(60, 35); c.closePath(); c.stroke();
      c.font = 'bold 44px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('20', 0, 8); c.restore();
    }
  });
  let mastG = rig;
  const sail = (z, yTop, w, hh, emblem) => {
    const geo = new THREE.PlaneGeometry(w, hh, 10, 6), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getY(i) / hh + 0.5; p.setZ(i, -Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.15 + v * 0.85)) * w * 0.12); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: sailTex(emblem), roughness: 0.95, side: THREE.DoubleSide }));
    m.position.set(0, yTop - hh / 2, z - 1.6); mastG.add(m);
  };
  const ropeM = std(0x8a7350, { roughness: 1 });
  for (const [z, hgt, yards] of [[-58, 92, [[34, 32, 20], [60, 26, 17], [82, 18, 12]]], [-34, 112, [[38, 40, 24], [68, 32, 22], [94, 24, 16]]], [42, 86, [[36, 30, 18], [62, 22, 15]]]]) {
    mastG = new THREE.Group(); rig.add(mastG);
    room.hideables.push({ obj: mastG, x: 0, z, r: 3 });     // o mastro some quando fica entre a câmera e a mesa
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.5, hgt - FLOOR, 12), mastM);
    mast.position.set(0, FLOOR + (hgt - FLOOR) / 2, z); mastG.add(mast);
    yards.forEach(([y, w, hh], i) => {
      const yd = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, w + 4, 8), mastM); yd.rotation.z = Math.PI / 2; yd.position.set(0, y + hh, z - 1); mastG.add(yd);
      sail(z, y + hh, w, hh, z === -34 && i === 0);
    });
    // cabos até a amurada
    for (const sx of [-1, 1]) for (const dz of [-4, 0, 4]) rope(mastG, new THREE.Vector3(0, hgt * 0.62, z), new THREE.Vector3(sx * (halfW(z + dz) - 1), FLOOR + 6, z + dz), 0.07, ropeM);
  }
  // cesto da gávea e bandeira pirata
  const nest = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 2.4, 14, 1, true), std(0x5a341c, { side: THREE.DoubleSide })); nest.position.set(0, 100, -34); rig.add(nest);
  const flagTex = canvasTex(256, 160, (c, w, hh) => {
    c.fillStyle = '#111'; c.fillRect(0, 0, w, hh);
    c.fillStyle = '#f2efe6'; c.beginPath(); c.arc(w / 2, 62, 30, 0, 7); c.fill(); c.fillRect(w / 2 - 18, 78, 36, 22);
    c.fillStyle = '#111'; c.beginPath(); c.arc(w / 2 - 11, 60, 8, 0, 7); c.arc(w / 2 + 11, 60, 8, 0, 7); c.fill();
    c.fillRect(w / 2 - 10, 92, 4, 8); c.fillRect(w / 2 - 2, 92, 4, 8); c.fillRect(w / 2 + 6, 92, 4, 8);
    c.strokeStyle = '#f2efe6'; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(w / 2 - 60, 110); c.lineTo(w / 2 + 60, 145); c.moveTo(w / 2 + 60, 110); c.lineTo(w / 2 - 60, 145); c.stroke();
  });
  const flagGeo = new THREE.PlaneGeometry(14, 9, 8, 2), fp = flagGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin((fp.getX(i) / 14 + 0.5) * Math.PI * 2) * 0.8);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 1 }));
  flag.position.set(7.4, 117, -34); flag.rotation.y = Math.PI / 2 * 0.2; rig.add(flag);
  box(0.3, 12, 0.3, mastM, 0, 116, -34, rig);

  // leme na popa, barris, caixotes, cordas, baú, sino e lampiões
  const wheel = new THREE.Group(); wheel.position.set(0, FLOOR + 8, 52); g.add(wheel);
  box(1.6, 8, 1.6, mastM, 0, -4, 0.8, wheel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.3, 6, 24), mastM); wheel.add(ring);
  for (let i = 0; i < 8; i++) { const sp = box(0.3, 8.4, 0.3, mastM, 0, 0, 0, wheel); sp.rotation.z = i * Math.PI / 8; }
  box(1.2, 1.2, 1.2, room.mats.brass, 0, 0, 0, wheel);
  for (const [x, z, o] of [[-24, -42, {}], [-20, -45, { s: 0.9 }], [-23, 38, {}], [22, -44, { lying: true, ry: 0.5 }], [24, 34, {}]]) barrel(g, x, FLOOR + 2.6 * (o.s || 1), z, o);
  crate(g, 20, FLOOR, -50, 1, 0.3); crate(g, 20.5, FLOOR + 5, -50, 0.8, 0.1); crate(g, -22, FLOOR, 46, 1.1, -0.2);
  for (const [x, z] of [[12, -56], [-10, 50]]) for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(2.4 - k * 0.6, 0.35, 6, 18), ropeM); t.rotation.x = Math.PI / 2; t.position.set(x, FLOOR + 0.35 + k * 0.6, z); g.add(t); }
  room.chest(anchorAt(room, 14, 44, Math.PI), 0);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.6, 2.2, 14, 1, true), std(0xc9a14a, { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }));
  bell.position.set(0, FLOOR + 10, -66); g.add(bell); box(4, 0.5, 0.5, mastM, 0, FLOOR + 11.3, -66, g); box(0.5, 11, 0.5, mastM, -2, FLOOR + 5.5, -66, g); box(0.5, 11, 0.5, mastM, 2, FLOOR + 5.5, -66, g);
  for (const x of [-22, 22]) {
    box(0.6, 10, 0.6, mastM, x, FLOOR + 5, 56, g);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 2, 10), new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa040, emissiveIntensity: 1.1 }));
    gl.position.set(x, FLOOR + 11, 56); g.add(gl);
  }

  // ilha ao longe com coqueiros
  const isl = new Merge();
  isl.add(new THREE.CylinderGeometry(26, 32, 3, 20), 0xe3cf94, mat4(0, 0, 0));
  isl.add(new THREE.SphereGeometry(16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x4f8a3a, mat4(-4, 1, 2, 0, 0, 0, 1, 0.7, 1));
  for (const [px, pz, h] of [[10, -6, 22], [16, 4, 18], [-14, 10, 20]]) {
    for (let k = 0; k < 6; k++) isl.add(new THREE.CylinderGeometry(0.55, 0.75, h / 6 + 0.3, 6), 0x8a6a3a, mat4(px + k * 0.35, 1 + h / 12 + k * h / 6, pz, 0, 0, -0.06));
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; isl.add(new THREE.SphereGeometry(1, 8, 6), 0x2f7a32, mat4(px + 2 + Math.cos(a) * 4, 1 + h, pz + Math.sin(a) * 4, Math.sin(a) * 0.4, -a, Math.cos(a) * 0.4 - 0.3, 5, 0.25, 1.2)); }
  }
  const island = isl.mesh(); island.position.set(-150, WATER, -190); island.scale.setScalar(1.6); g.add(island);
  const isl2 = island.clone(); isl2.position.set(180, WATER, 130); isl2.scale.setScalar(1); isl2.rotation.y = 2; g.add(isl2);

  // luz quente dos lampiões
  const pl = new THREE.PointLight(0xffc070, 8, 40, 1); pl.position.set(0, FLOOR + 12, 56); g.add(pl); room.flicker.push(pl);
}

// =====================================================================
// TAVERNA: paredes de pedra e enxaimel, balcão com bebidas, outras mesas
// =====================================================================
export function buildTavern(room, look) {
  Object.assign(look, { bg: 0x140c07, fog: [0x140c07, 160, 420], hemi: [0xffe2c0, 0x2a1a10, 1.0], sun: [0xffc890, 2.1, [-9, 34, 14]], fill: 0.22, exposure: 1.18 });
  const g = room.group, aniso = room.aniso;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: floorTex(aniso), roughness: 0.8, color: 0xc8b8a8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; g.add(floor);

  // teto com vigas grossas e lustre de roda de carroça
  room.ceiling = new THREE.Group(); g.add(room.ceiling);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), std(0x3a2618, { roughness: 1 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = CEIL; room.ceiling.add(ceil);
  for (let z = -HZ + 10; z < HZ; z += 16) box(HX * 2, 3, 3.2, room.mats.darkWood, 0, CEIL - 1.5, z, room.ceiling);
  const ch = room.lamp = new THREE.Group(); room.lampY = 24; room.ceiling.add(ch);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(6, 0.5, 6, 28), room.mats.darkWood); wheel.rotation.x = Math.PI / 2; wheel.position.y = 25; ch.add(wheel);
  for (let i = 0; i < 4; i++) { const sp = box(12, 0.5, 0.5, room.mats.darkWood, 0, 25, 0, ch); sp.rotation.y = i * Math.PI / 4; }
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; rope(ch, new THREE.Vector3(Math.cos(a) * 5.6, 25, Math.sin(a) * 5.6), new THREE.Vector3(0, CEIL - 3, 0), 0.12, room.mats.iron); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; room.candle(ch, Math.cos(a) * 6, 25.4, Math.sin(a) * 6, 1.6); }
  room.lampLight = new THREE.PointLight(0xffc27a, 55, 0, 1); room.lampLight.position.set(0, 23, 0); g.add(room.lampLight);

  // paredes: pedra embaixo, reboco com vigas de madeira em cima
  const timber = canvasTex(512, 512, (c, w) => {
    c.fillStyle = '#d6c29a'; c.fillRect(0, 0, w, w);
    const r = rng(41); c.globalAlpha = 0.12; for (let i = 0; i < 3000; i++) { c.fillStyle = r() < 0.5 ? '#8a7350' : '#fff'; c.fillRect(r() * w, r() * w, 3, 3); } c.globalAlpha = 1;
    c.fillStyle = '#3a2414';
    c.fillRect(0, 0, 30, w); c.fillRect(w / 2, 0, 30, w); c.fillRect(0, w * 0.48, w, 26);
    c.save(); c.lineWidth = 22; c.strokeStyle = '#3a2414';
    c.beginPath(); c.moveTo(30, w * 0.48); c.lineTo(w / 2, 0); c.moveTo(w / 2 + 30, w * 0.48 + 26); c.lineTo(w, w); c.stroke(); c.restore();
  });
  const opts = { upper: timber, upperSize: 30, lower: room.textures.stone, lowerSize: 14, wainH: 9 };
  const back = room.wall(0, -HZ, 0, HX * 2, opts);
  const front = room.wall(0, HZ, Math.PI, HX * 2, opts);
  const right = room.wall(HX, 0, -Math.PI / 2, HZ * 2, opts);
  const left = room.wall(-HX, 0, Math.PI / 2, HZ * 2, opts);

  // ---- o bar (na parede em frente ao mestre) ----
  const wood = room.mats.wood, dark = room.mats.darkWood;
  const panelM = new THREE.MeshStandardMaterial({ map: room.textures.panel, roughness: 0.7 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(56, 10.5, 6), [dark, dark, dark, dark, panelM, dark]);
  counter.position.set(-2, FLOOR + 5.25, 15); back.add(counter);
  box(58, 0.9, 7.6, std(0x5c3920, { roughness: 0.4 }), -2, FLOOR + 10.95, 15, back);
  // banquetas
  for (let i = 0; i < 6; i++) {
    const x = -24 + i * 9;
    const st = new THREE.Group(); st.position.set(x, FLOOR, 21.5); back.add(st);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.8, 16), wood); seat.position.y = 8.2; st.add(seat);
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const l = box(0.45, 8.4, 0.45, dark, Math.cos(a) * 1.2, 4, Math.sin(a) * 1.2, st); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); }
    const fr = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.15, 5, 16), dark); fr.rotation.x = Math.PI / 2; fr.position.y = 3; st.add(fr);
  }
  // prateleiras de bebidas
  for (const y of [14, 20.5, 27]) box(48, 0.7, 3.2, dark, -2, FLOOR + y, 1.8, back);
  box(0.8, 22, 3.4, dark, -26.4, FLOOR + 17, 1.8, back); box(0.8, 22, 3.4, dark, 22.4, FLOOR + 17, 1.8, back);
  const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg);
  const bottleGeos = [
    lathe([[0, 0], [0.75, 0], [0.8, 2.6], [0.35, 3.3], [0.28, 4.4], [0, 4.4]]),            // garrafa de vinho
    lathe([[0, 0], [0.6, 0.1], [1.25, 1.2], [1.15, 2.2], [0.3, 2.8], [0.28, 3.6], [0, 3.6]]), // frasco redondo
    lathe([[0, 0], [0.95, 0], [1.05, 2.2], [0.5, 2.7], [0.45, 3.0], [0, 3.0]], 4),           // garrafa quadrada
    lathe([[0, 0], [1.1, 0], [1.4, 1.4], [1.1, 2.6], [0.5, 3.0], [0.55, 3.4], [0, 3.4]]),   // jarra
    lathe([[0, 0], [0.45, 0], [0.5, 3.6], [0.22, 4.2], [0.2, 5.2], [0, 5.2]]),               // garrafa fina
  ];
  const colors = [0x2f6b34, 0x8a4a12, 0x6a2a6a, 0x9a1f2a, 0x2a4f9a, 0xc9b26a, 0x1a3a2a, 0xd07a2a, 0x7ac0c0].map(c => new THREE.Color(c));
  const r = rng(8), place = bottleGeos.map(() => []);
  for (const y of [14.35, 20.85, 27.35]) {
    let x = -24.5;
    while (x < 20.5) { const k = Math.floor(r() * bottleGeos.length); place[k].push([x, FLOOR + y, 1.6 + r() * 0.6, colors[Math.floor(r() * colors.length)], 0.85 + r() * 0.3]); x += 2.2 + r() * 1.4; }
  }
  const glass = new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.88 });
  const mtx = new THREE.Matrix4();
  bottleGeos.forEach((geo, k) => {
    if (!place[k].length) return;
    const im = new THREE.InstancedMesh(geo, glass, place[k].length);
    place[k].forEach(([x, y, z, c, s], i) => { im.setMatrixAt(i, mtx.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s))); im.setColorAt(i, c); });
    back.add(im);
  });
  // barris com torneira nas pontas do balcão
  for (const [x, y] of [[-33, 3.2], [-33, 8.2], [-38, 3.2], [29, 3.2], [34, 3.2], [31.5, 8.2]]) {
    const b = barrel(back, x, FLOOR + y - 0.6, 3.4, { lying: 'z', s: 1.05 });
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.4, 6), room.mats.brass); tap.position.set(0, 3.2, -0.8); b.add(tap);
  }
  // canecas no balcão
  const mug = (parent, x, y, z) => {
    const m = new THREE.Group(); m.position.set(x, y, z); parent.add(m);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.7, 1.8, 12), std(0x8a5a2a)); body.position.y = 0.9; m.add(body);
    const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.35, 12), std(0xf4efe0, { roughness: 1 })); foam.position.y = 1.85; m.add(foam);
    const h2 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.12, 5, 10, Math.PI), std(0x8a5a2a)); h2.rotation.z = -Math.PI / 2; h2.position.set(0.75, 0.9, 0); m.add(h2);
    return m;
  };
  for (const x of [-20, -17.5, -6, 4, 6.5, 16]) mug(back, x, FLOOR + 11.4, 15 + (x % 2));
  // placa da taverna e quadro de preços
  const sign = canvasTex(512, 128, (c, w, hh) => {
    c.fillStyle = '#3a2210'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#d9b45a'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, hh - 12);
    c.fillStyle = '#e8c46a'; c.font = 'bold 44px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Taverna do Caneco Dourado', w / 2, hh / 2 + 2);
  });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(30, 7.5), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6 })); sg.position.set(-2, FLOOR + 36, 0.8); back.add(sg);
  const menu = canvasTex(256, 320, (c, w, hh) => {
    c.fillStyle = '#1f2420'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#6a4a2a'; c.lineWidth = 14; c.strokeRect(0, 0, w, hh);
    c.fillStyle = '#f2f0e6'; c.textAlign = 'center'; c.font = 'bold 28px Georgia, serif'; c.fillText('Hoje', w / 2, 50);
    c.font = '20px Georgia, serif'; c.textAlign = 'left';
    ['Ensopado de javali  3 PO', 'Cerveja  1 PO', 'Hidromel  2 PO', 'Vinho élfico  5 PO', 'Pão e queijo  1 PO', 'Quarto  4 PO'].forEach((t, i) => c.fillText(t, 22, 100 + i * 34));
  });
  const mn = new THREE.Mesh(new THREE.PlaneGeometry(10, 12.5), new THREE.MeshStandardMaterial({ map: menu, roughness: 0.9 })); mn.position.set(38, FLOOR + 22, 0.6); back.add(mn);
  const pl = new THREE.PointLight(0xffb060, 14, 45, 1); pl.position.set(-2, FLOOR + 24, 10); back.add(pl); room.flicker.push(pl);

  // ---- lareira atrás do mestre, com escudo e estandartes ----
  room.fireplace(front, 0);
  room.shieldAt(front, 0, 25);
  const banner = (wall, x, col, emblem) => {
    const t = canvasTex(128, 320, (c, w, hh) => {
      c.fillStyle = col; c.fillRect(0, 0, w, hh);
      c.fillStyle = '#d9b45a'; c.fillRect(0, 0, w, 10);
      c.beginPath(); c.moveTo(0, hh - 40); c.lineTo(w / 2, hh); c.lineTo(w, hh - 40); c.lineTo(w, hh); c.lineTo(0, hh); c.fillStyle = '#140c07'; c.fill();
      c.fillStyle = '#d9b45a'; c.font = 'bold 64px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(emblem, w / 2, hh * 0.42);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 17.5), new THREE.MeshStandardMaterial({ map: t, roughness: 1, transparent: true, alphaTest: 0.5 }));
    m.position.set(x, 18, 0.7); wall.add(m);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 9, 6), room.mats.brass); rod.rotation.z = Math.PI / 2; rod.position.set(x, 27, 0.9); wall.add(rod);
  };
  banner(front, -22, '#7d1f1f', '♛'); banner(front, 22, '#1f4a2a', '⚔');
  room.door(front, 42);
  barrel(front, -42, FLOOR + 2.6, 5); barrel(front, -37, FLOOR + 2.6, 4.5, { s: 0.9 }); barrel(front, -39.5, FLOOR + 7.4, 4.8, { s: 0.85 });

  // ---- lados: janelas, porta, alvo de dardos ----
  room.windowAt(right, -22, 14, 18); room.windowAt(right, 22, 14, 18);
  room.door(left, 30);
  const dart = canvasTex(256, 256, (c, w) => {
    const cols = ['#1a1a1a', '#e8dcc0'];
    for (let i = 0; i < 20; i++) { c.fillStyle = cols[i % 2]; c.beginPath(); c.moveTo(w / 2, w / 2); c.arc(w / 2, w / 2, w / 2 - 4, i / 20 * Math.PI * 2, (i + 1) / 20 * Math.PI * 2); c.fill(); }
    for (const [rr, col] of [[96, '#9a1f2a'], [86, null], [56, '#2f6b34'], [48, null], [14, '#2f6b34'], [7, '#9a1f2a']]) if (col) { c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); c.arc(w / 2, w / 2, rr, 0, 7); c.stroke(); } else { c.fillStyle = 'rgba(0,0,0,0)'; }
    c.fillStyle = '#9a1f2a'; c.beginPath(); c.arc(w / 2, w / 2, 6, 0, 7); c.fill();
  });
  const db = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.8, 28), [std(0x2a1a10), new THREE.MeshStandardMaterial({ map: dart, roughness: 0.9 }), std(0x2a1a10)]);
  db.rotation.x = Math.PI / 2; db.position.set(-6, 12, 0.6); left.add(db);
  for (const [dx, dy] of [[0.8, 0.6], [-1.5, -0.4], [0.2, -2]]) { const d = box(0.15, 0.15, 2.4, room.mats.steel, -6 + dx, 12 + dy, 1.8, left); d.rotation.x = 0.1; }
  room.plant(left, -44, 1);

  // ---- outras mesas da taverna, com banquinhos e canecas ----
  const roundTable = (x, z, seed) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.9, 24), wood); top.position.y = -0.45; t.add(top);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 10.5, 10), dark); ped.position.y = FLOOR + 5.25 - 0; t.add(ped); ped.position.y = -0.9 - 5.25 + 0.2;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 0.8, 16), dark); foot.position.y = FLOOR + 0.4; t.add(foot);
    const rr = rng(seed);
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * Math.PI * 2 + rr();
      const st = new THREE.Group(); st.position.set(Math.cos(a) * 8, FLOOR, Math.sin(a) * 8); t.add(st);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.8, 14), wood); seat.position.y = 6.8; st.add(seat);
      for (let q = 0; q < 3; q++) { const b = q / 3 * Math.PI * 2; box(0.45, 6.8, 0.45, dark, Math.cos(b) * 1.1, 3.4, Math.sin(b) * 1.1, st); }
    }
    for (let k = 0; k < 2 + Math.floor(rr() * 2); k++) mug(t, (rr() - 0.5) * 6, 0, (rr() - 0.5) * 6);
    room.candle(t, 0.5, 0, -0.5, 1.4);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 0.2, 16), std(0xd9d0bc)); plate.position.set(-1.8, 0.1, 1.6); t.add(plate);
    const bread = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), std(0xb07a3a)); bread.scale.set(1.3, 0.6, 1); bread.position.set(-1.8, 0.6, 1.6); t.add(bread);
  };
  roundTable(-42, 26, 1); roundTable(42, 28, 2); roundTable(-44, -8, 3); roundTable(44, -12, 4);
}

// =====================================================================
// FLORESTA: clareira de dia cheia de árvores e plantas de vários tipos
// =====================================================================
export function buildForest(room, look) {
  Object.assign(look, { bg: 0xcfe7f2, fog: [0xcfe7f2, 150, 300], hemi: [0xe4f4ff, 0x45652a, 1.35], sun: [0xfff2d2, 2.9, [-25, 45, 15]], fill: 0.5, exposure: 1.0 });
  const g = room.group, aniso = room.aniso;
  skyDome(room, '#3f95dd', '#cfe7f2', { sun: [0.38, 0.22], clouds: 18 });

  // chão de grama e a clareira de terra embaixo da mesa
  const grass = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#5f8f36'; c.fillRect(0, 0, w, w);
    const r = rng(12);
    for (let i = 0; i < 1600; i++) { c.strokeStyle = `hsl(${85 + r() * 25}, ${40 + r() * 20}%, ${25 + r() * 22}%)`; c.lineWidth = 1 + r(); const x = r() * w, y = r() * w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 4, y - 4 - r() * 6); c.stroke(); }
  }, { repeat: [70, 70], aniso });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(SKY_R, 48), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = FLOOR; g.add(ground);
  const dirt = canvasTex(512, 512, (c, w) => {
    const gr = c.createRadialGradient(w / 2, w / 2, w * 0.25, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(122,92,58,1)'); gr.addColorStop(0.75, 'rgba(110,86,52,0.85)'); gr.addColorStop(1, 'rgba(110,86,52,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, w);
    const r = rng(14); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${60 + r() * 60},${50 + r() * 40},${30 + r() * 30},0.5)`; c.beginPath(); c.arc(w / 2 + (r() - 0.5) * w * 0.7, w / 2 + (r() - 0.5) * w * 0.7, 1 + r() * 3, 0, 7); c.fill(); }
  }, { aniso });
  const clear = new THREE.Mesh(new THREE.CircleGeometry(36, 40), new THREE.MeshStandardMaterial({ map: dirt, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  clear.rotation.x = -Math.PI / 2; clear.position.y = FLOOR + 0.02; g.add(clear);

  const r = rng(2024);
  const spots = [];
  const free = (x, z, d) => spots.every(([a, b, rr]) => Math.hypot(a - x, b - z) > d + rr);
  const ring = (rmin, rmax) => { const a = r() * Math.PI * 2, d = rmin + Math.sqrt(r()) * (rmax - rmin); return [Math.cos(a) * d, Math.sin(a) * d]; };

  // ---- árvores de vários formatos (cada uma vira uma malha só) ----
  const C = (h, s, l) => new THREE.Color().setHSL(h / 360, s / 100, l / 100);
  const trunk = (m, h, rad, col = 0x6b4a2a) => m.add(new THREE.CylinderGeometry(rad * 0.7, rad, h, 7), col, mat4(0, h / 2, 0));
  const kinds = {
    pinheiro(m, s) {
      const h = 34 * s; trunk(m, h * 0.35, 1.3 * s);
      for (let i = 0; i < 4; i++) m.add(new THREE.ConeGeometry((11 - i * 2.2) * s, 12 * s, 9), C(140, 40, 20 + i * 3), mat4(0, h * 0.25 + i * 7.5 * s + 6 * s, 0, 0, r()));
      return 9 * s;
    },
    carvalho(m, s) {
      const h = 16 * s; trunk(m, h, 1.8 * s, 0x5c3d22);
      m.add(new THREE.CylinderGeometry(0.5 * s, 0.9 * s, 9 * s, 6), 0x5c3d22, mat4(2.5 * s, h - 1, 0, 0, 0, -0.7));
      for (let i = 0; i < 7; i++) { const a = r() * 7, d = r() * 6 * s; m.add(new THREE.IcosahedronGeometry((6 + r() * 3) * s, 1), C(95 + r() * 25, 45, 28 + r() * 10), mat4(Math.cos(a) * d, h + 4 * s + r() * 6 * s, Math.sin(a) * d)); }
      return 11 * s;
    },
    betula(m, s) {
      const h = 26 * s; m.add(new THREE.CylinderGeometry(0.7 * s, 1 * s, h, 7), 0xeee8dc, mat4(0, h / 2, 0));
      for (let i = 0; i < 6; i++) m.add(new THREE.BoxGeometry(1.2 * s, 0.35 * s, 1.2 * s), 0x2a2a2a, mat4(0, 3 * s + i * 3.4 * s, 0, 0, r() * 3));
      for (let i = 0; i < 5; i++) m.add(new THREE.IcosahedronGeometry((4 + r() * 2) * s, 1), C(75 + r() * 20, 55, 45 + r() * 10), mat4((r() - 0.5) * 6 * s, h * 0.7 + r() * 8 * s, (r() - 0.5) * 6 * s, 0, 0, 0, 1, 1.4, 1));
      return 7 * s;
    },
    cipreste(m, s) {
      const h = 10 * s; trunk(m, h, 1 * s);
      m.add(new THREE.SphereGeometry(5 * s, 10, 8), C(150, 35, 22), mat4(0, h + 14 * s, 0, 0, 0, 0, 1, 3.4, 1));
      return 5.5 * s;
    },
    frutifera(m, s) {
      const h = 12 * s; trunk(m, h, 1.4 * s, 0x6b4a2a);
      for (let i = 0; i < 5; i++) { const a = r() * 7, d = r() * 4 * s; m.add(new THREE.IcosahedronGeometry((5 + r() * 2) * s, 1), C(110 + r() * 15, 50, 32 + r() * 8), mat4(Math.cos(a) * d, h + 3 * s + r() * 4 * s, Math.sin(a) * d)); }
      for (let i = 0; i < 14; i++) { const a = r() * 7, d = 5 * s + r() * 3 * s; m.add(new THREE.SphereGeometry(0.7 * s, 6, 5), r() < 0.5 ? 0xd8322a : 0xf0a020, mat4(Math.cos(a) * d, h + 2 * s + r() * 8 * s, Math.sin(a) * d)); }
      return 9 * s;
    },
    salgueiro(m, s) {
      const h = 14 * s; trunk(m, h, 1.6 * s, 0x5a4a32);
      m.add(new THREE.SphereGeometry(9 * s, 12, 8), C(85, 40, 38), mat4(0, h + 4 * s, 0, 0, 0, 0, 1, 0.7, 1));
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; m.add(new THREE.CylinderGeometry(1.2 * s, 0.4 * s, 12 * s, 5), C(80 + r() * 15, 40, 36 + r() * 8), mat4(Math.cos(a) * 8 * s, h - 2 * s, Math.sin(a) * 8 * s, Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15)); }
      return 10 * s;
    },
    cogumelo(m, s) {     // cogumelo gigante, para dar um toque de fantasia
      const h = 12 * s; m.add(new THREE.CylinderGeometry(1.6 * s, 2.4 * s, h, 10), 0xf1ead8, mat4(0, h / 2, 0));
      m.add(new THREE.SphereGeometry(8 * s, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xc8302a, mat4(0, h - 1, 0, 0, 0, 0, 1, 0.65, 1));
      for (let i = 0; i < 9; i++) { const a = r() * 7, k = 0.3 + r() * 0.55; m.add(new THREE.SphereGeometry(0.9 * s, 6, 4), 0xffffff, mat4(Math.cos(a) * 8 * s * k, h - 1 + Math.sqrt(1 - k * k) * 5.2 * s, Math.sin(a) * 8 * s * k)); }
      return 8 * s;
    },
  };
  const order = ['pinheiro', 'carvalho', 'pinheiro', 'betula', 'carvalho', 'cipreste', 'frutifera', 'pinheiro', 'salgueiro', 'carvalho', 'betula', 'cogumelo'];
  let placed = 0;
  for (let tries = 0; placed < 78 && tries < 2000; tries++) {
    const [x, z] = ring(44, 175);
    const kind = order[placed % order.length], s = kind === 'cogumelo' ? 0.8 + r() * 0.4 : 0.85 + r() * 0.65;
    if (!free(x, z, 7 * s)) continue;
    const m = new Merge(); const rad = kinds[kind](m, s);
    const mesh = m.mesh(); mesh.position.set(x, FLOOR, z); mesh.rotation.y = r() * 7; g.add(mesh);
    spots.push([x, z, rad * 0.6]); room.hideables.push({ obj: mesh, x, z, r: rad });
    placed++;
  }

  // ---- arbustos, samambaias, pedras, troncos caídos, tocos e cogumelos pequenos ----
  const low = new Merge();
  for (let i = 0; i < 46; i++) {
    const [x, z] = ring(32, 160); if (!free(x, z, 3)) continue;
    const s = 0.7 + r() * 0.9;
    for (let k = 0; k < 4; k++) low.add(new THREE.IcosahedronGeometry((2.2 + r() * 1.5) * s, 0), C(95 + r() * 40, 45, 25 + r() * 12), mat4(x + (r() - 0.5) * 4 * s, FLOOR + 1.5 * s + r() * 1.5, z + (r() - 0.5) * 4 * s));
    if (r() < 0.35) for (let k = 0; k < 6; k++) low.add(new THREE.SphereGeometry(0.45, 5, 4), [0xff5a8a, 0xffffff, 0xffd23a, 0x9a5aff][i % 4], mat4(x + (r() - 0.5) * 6 * s, FLOOR + 3 * s + r(), z + (r() - 0.5) * 6 * s));
  }
  for (let i = 0; i < 26; i++) {      // samambaias
    const [x, z] = ring(30, 120);
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + r(); low.add(new THREE.SphereGeometry(1, 6, 4), C(115 + r() * 20, 50, 30 + r() * 10), mat4(x + Math.cos(a) * 2.2, FLOOR + 1.5, z + Math.sin(a) * 2.2, 0, -a, 0.9, 3.2, 0.25, 0.8)); }
  }
  for (let i = 0; i < 24; i++) {      // pedras
    const [x, z] = ring(30, 150); const s = 1 + r() * 3;
    low.add(new THREE.DodecahedronGeometry(s, 0), C(30, 5, 45 + r() * 15), mat4(x, FLOOR + s * 0.35, z, r(), r(), r(), 1.3, 0.7, 1));
  }
  for (const [x, z, a] of [[-36, 18, 0.4], [30, -32, -0.9], [8, 40, 1.5]]) {   // troncos caídos com musgo
    low.add(new THREE.CylinderGeometry(1.6, 1.8, 14, 8), 0x5c3d22, mat4(x, FLOOR + 1.6, z, 0, a, Math.PI / 2));
    low.add(new THREE.CylinderGeometry(1.62, 1.62, 6, 8, 1, true, 0, Math.PI), 0x4f7a2a, mat4(x, FLOOR + 1.75, z, 0, a, Math.PI / 2));
  }
  for (const [x, z] of [[-30, -26], [34, 22], [-6, -38]]) { low.add(new THREE.CylinderGeometry(2.2, 2.6, 3, 10), 0x6b4a2a, mat4(x, FLOOR + 1.5, z)); low.add(new THREE.CylinderGeometry(2.2, 2.2, 0.2, 10), 0xc9a26a, mat4(x, FLOOR + 3.05, z)); }
  for (let i = 0; i < 30; i++) {      // cogumelos pequenos
    const [x, z] = ring(28, 90); const s = 0.5 + r() * 0.6;
    low.add(new THREE.CylinderGeometry(0.3 * s, 0.4 * s, 1.6 * s, 6), 0xf1ead8, mat4(x, FLOOR + 0.8 * s, z));
    low.add(new THREE.SphereGeometry(1 * s, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), r() < 0.6 ? 0xc8302a : 0xb07a3a, mat4(x, FLOOR + 1.5 * s, z, 0, 0, 0, 1, 0.7, 1));
  }
  g.add(low.mesh());

  // ---- flores e tufos de capim (muitos, desenhados de uma vez) ----
  const flowerCols = [0xff4a5a, 0xffd23a, 0xffffff, 0xb06aff, 0xff8ad0, 0x4a8aff, 0xff9a2a].map(c => new THREE.Color(c));
  const nF = 420, nT = 650;
  const petals = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.55, 0), std(0xffffff, { roughness: 0.7, flatShading: true }), nF);
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 4), std(0x3f7a2a), nF);
  const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.45, 2.6, 4), std(0x6a9a3a, { flatShading: true }), nT);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < nF; i++) {
    const [x, z] = ring(27, 150), s = 0.7 + r() * 0.6;
    stems.setMatrixAt(i, M.compose(V.set(x, FLOOR + 0.8 * s, z), Q.identity(), S.set(1, s, 1)));
    petals.setMatrixAt(i, M.compose(V.set(x, FLOOR + 1.65 * s, z), Q.identity(), S.set(s, s * 0.6, s)));
    petals.setColorAt(i, flowerCols[Math.floor(r() * flowerCols.length)]);
  }
  const tc = new THREE.Color();
  for (let i = 0; i < nT; i++) {
    const [x, z] = ring(26, 170), s = 0.7 + r() * 0.9;
    tufts.setMatrixAt(i, M.compose(V.set(x, FLOOR + 1.3 * s, z), Q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4)), S.set(s, s, s)));
    tufts.setColorAt(i, tc.setHSL((80 + r() * 30) / 360, 0.5, 0.3 + r() * 0.15));
  }
  g.add(petals, stems, tufts);

  // borboletas voando devagar (só na qualidade alta)
  const bf = [];
  const wingM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: 0xffffff });
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group(); g.add(b);
    const col = [0xffa020, 0x5aa0ff, 0xffe04a, 0xff6ad0][i % 4];
    const wm = wingM.clone(); wm.color.set(col);
    const w1 = new THREE.Mesh(new THREE.CircleGeometry(0.45, 6), wm); w1.position.x = 0.4; const w2 = w1.clone(); w2.position.x = -0.4;
    const p1 = new THREE.Group(); p1.add(w1); const p2 = new THREE.Group(); p2.add(w2); b.add(p1, p2);
    bf.push({ b, p1, p2, cx: (r() - 0.5) * 70, cz: (r() - 0.5) * 70, rad: 20 + r() * 15, ph: r() * 7, hgt: 2 + r() * 6 });
  }
  const placeBf = (t) => {
    for (const f of bf) {
      const a = t * 0.25 + f.ph;
      f.b.position.set(f.cx + Math.cos(a) * f.rad, f.hgt + Math.sin(t * 1.3 + f.ph) * 1.5, f.cz + Math.sin(a) * f.rad);
      f.b.rotation.y = -a;
      const flap = Math.sin(t * 14 + f.ph) * 0.9;
      f.p1.rotation.z = flap; f.p2.rotation.z = -flap;
    }
  };
  placeBf(0);
  room.animate = placeBf;
}
