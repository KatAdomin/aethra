// models.js — modelos low poly procedurais: personagens, criaturas, armas, vegetação e
// um "Batcher" que funde geometria estática em poucos draw calls (essencial no iPhone).
import * as THREE from './lib/three.module.min.js';

const _matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (_matCache.has(key)) return _matCache.get(key);
  const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts });
  _matCache.set(key, m);
  return m;
}
export function glowMat(color, intensity = 1) {
  return mat(color, { emissive: color, emissiveIntensity: intensity });
}

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function makeMatrix(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
}

// Funde [geometria, cor, matriz] em uma única BufferGeometry com cores por vértice.
export function mergeColored(parts) {
  let total = 0;
  const prepared = parts.map(([geo, color, matrix]) => {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    g.deleteAttribute('uv');
    total += g.attributes.position.count;
    return [g, new THREE.Color(color)];
  });
  const pos = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0;
  for (const [g, c] of prepared) {
    const p = g.attributes.position.array;
    pos.set(p, o * 3);
    for (let i = 0; i < g.attributes.position.count; i++) {
      col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b;
    }
    o += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeVertexNormals();
  out.computeBoundingSphere();
  return out;
}

export const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

// Construtor de props estáticos com base móvel (posição/rotação) e primitivas convenientes.
export class Batcher {
  constructor() { this.parts = []; this.base = new THREE.Matrix4(); }
  setBase(x, y, z, ry = 0, s = 1) { this.base = makeMatrix(x, y, z, 0, ry, 0, s, s, s); return this; }
  geo(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    this.parts.push([g, color, this.base.clone().multiply(makeMatrix(x, y, z, rx, ry, rz, sx, sy, sz))]);
    return this;
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) { return this.geo(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cyl(rt, rb, h, seg, color, x, y, z, rx, ry, rz) { return this.geo(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z, rx, ry, rz); }
  cone(r, h, seg, color, x, y, z, rx, ry, rz) { return this.geo(new THREE.ConeGeometry(r, h, seg), color, x, y, z, rx, ry, rz); }
  ico(r, color, x, y, z, sx = 1, sy = 1, sz = 1, detail = 0) { return this.geo(new THREE.IcosahedronGeometry(r, detail), color, x, y, z, 0, 0, 0, sx, sy, sz); }
  dodeca(r, color, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { return this.geo(new THREE.DodecahedronGeometry(r, 0), color, x, y, z, 0, ry, 0, sx, sy, sz); }
  prism(w, h, d, color, x, y, z, ry = 0) { return this.geo(prismGeo(w, h, d), color, x, y, z, 0, ry, 0); }
  build(material = vcMat, { cast = true, receive = true } = {}) {
    if (!this.parts.length) return null;
    const mesh = new THREE.Mesh(mergeColored(this.parts), material);
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    this.parts = [];
    return mesh;
  }
}

// Prisma triangular (telhados): largura em X, altura em Y, profundidade em Z (centralizado).
export function prismGeo(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

export function addMesh(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// HUMANOIDE (jogador, NPCs, esqueletos) — rig hierárquico para animação procedural.
// ---------------------------------------------------------------------------
export function buildHumanoid(o = {}) {
  const skin = o.skin ?? 0xf1c27d, hair = o.hair ?? 0x5a3825, outfit = o.outfit ?? 0x3f7fbf;
  const pants = o.pants ?? 0x4a3b2c, boots = o.boots ?? 0x3a2a1e, belt = o.belt ?? 0x6b4a2b;
  const bones = !!o.bones;
  const boneC = 0xe8e0c8;
  const root = new THREE.Group();
  const P = {};
  const hips = new THREE.Group(); hips.position.y = 0.92; root.add(hips); P.hips = hips;

  // Pernas
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0.13 * side, 0, 0); hips.add(leg);
    if (bones) addMesh(leg, new THREE.CylinderGeometry(0.045, 0.04, 0.45, 5), mat(boneC), 0, -0.225, 0);
    else addMesh(leg, new THREE.CylinderGeometry(0.1, 0.08, 0.46, 6), mat(pants), 0, -0.23, 0);
    const shin = new THREE.Group(); shin.position.y = -0.45; leg.add(shin);
    if (bones) addMesh(shin, new THREE.CylinderGeometry(0.04, 0.035, 0.42, 5), mat(boneC), 0, -0.2, 0);
    else addMesh(shin, new THREE.CylinderGeometry(0.08, 0.065, 0.36, 6), mat(pants), 0, -0.17, 0);
    addMesh(shin, new THREE.BoxGeometry(0.15, 0.12, 0.26), mat(bones ? boneC : boots), 0, -0.41, 0.04);
    P[side < 0 ? 'legR' : 'legL'] = leg; P[side < 0 ? 'shinR' : 'shinL'] = shin;
  }

  // Tronco
  const torso = new THREE.Group(); hips.add(torso); P.torso = torso;
  if (bones) {
    addMesh(torso, new THREE.CylinderGeometry(0.05, 0.05, 0.6, 5), mat(boneC), 0, 0.3, -0.04);
    for (let i = 0; i < 4; i++) {
      const r = 0.2 - Math.abs(i - 1.2) * 0.03;
      addMesh(torso, new THREE.TorusGeometry(r, 0.025, 3, 8, Math.PI * 1.4), mat(boneC), 0, 0.28 + i * 0.09, 0, Math.PI / 2, 0, Math.PI * 0.8);
    }
    addMesh(hips, new THREE.CylinderGeometry(0.17, 0.12, 0.12, 6), mat(boneC), 0, 0.02, 0);
  } else {
    addMesh(torso, new THREE.CylinderGeometry(0.27, 0.2, 0.55, 7), mat(outfit), 0, 0.32, 0);
    addMesh(torso, new THREE.CylinderGeometry(0.215, 0.215, 0.08, 7), mat(belt), 0, 0.07, 0);
    addMesh(torso, new THREE.BoxGeometry(0.08, 0.07, 0.04), mat(0xe2b33b), 0, 0.07, 0.21);
    if (o.robe) addMesh(hips, new THREE.CylinderGeometry(0.24, 0.4, 0.82, 7), mat(outfit), 0, -0.4, 0);
    else addMesh(hips, new THREE.CylinderGeometry(0.22, 0.29, 0.26, 7), mat(o.skirt ?? outfit), 0, -0.06, 0);
    if (o.apron) addMesh(torso, new THREE.BoxGeometry(0.3, 0.55, 0.03), mat(o.apron), 0, 0.05, 0.22);
  }
  P.chestArmor = new THREE.Group(); torso.add(P.chestArmor);

  // Cabeça
  const head = new THREE.Group(); head.position.y = 0.62; torso.add(head); P.head = head;
  if (!bones) addMesh(head, new THREE.CylinderGeometry(0.07, 0.08, 0.1, 6), mat(skin), 0, 0.0, 0);
  const skull = addMesh(head, new THREE.IcosahedronGeometry(0.2, 1), mat(bones ? boneC : skin), 0, 0.2, 0);
  skull.scale.set(1, 1.08, 1);
  const eyeM = bones ? glowMat(0xff4422, 2) : mat(0x1d1d2b);
  addMesh(head, new THREE.BoxGeometry(bones ? 0.06 : 0.04, bones ? 0.05 : 0.06, 0.03), eyeM, -0.075, 0.21, 0.175, 0, 0, 0, false);
  addMesh(head, new THREE.BoxGeometry(bones ? 0.06 : 0.04, bones ? 0.05 : 0.06, 0.03), eyeM, 0.075, 0.21, 0.175, 0, 0, 0, false);
  if (bones) addMesh(head, new THREE.BoxGeometry(0.16, 0.06, 0.12), mat(boneC), 0, 0.06, 0.08);
  if (!bones) { // rosto 4.3: branco dos olhos, sobrancelhas e boca
    const white = mat(0xf4f1ea), brow = mat(new THREE.Color(hair).multiplyScalar(0.8).getHex()), lip = mat(new THREE.Color(skin).multiplyScalar(0.62).getHex());
    for (const s of [-1, 1]) {
      addMesh(head, new THREE.BoxGeometry(0.065, 0.065, 0.02), white, s * 0.075, 0.21, 0.168, 0, 0, 0, false);
      addMesh(head, new THREE.BoxGeometry(0.014, 0.014, 0.01), white, s * 0.075 + 0.008, 0.225, 0.192, 0, 0, 0, false); // brilho
      addMesh(head, new THREE.BoxGeometry(0.075, 0.02, 0.03), brow, s * 0.078, 0.258, 0.176, 0, 0, s * -0.12, false);
    }
    addMesh(head, new THREE.BoxGeometry(0.075, 0.02, 0.02), lip, 0, 0.105, 0.181, 0, 0, 0, false);
  }
  if (!bones) addMesh(head, new THREE.ConeGeometry(0.03, 0.07, 4), mat(skin), 0, 0.15, 0.2, Math.PI / 2, 0, 0, false);

  P.hairGroup = new THREE.Group(); head.add(P.hairGroup);
  if (!bones) buildHair(P.hairGroup, o.hairStyle ?? 0, hair);
  if (o.beard) {
    const b = addMesh(head, new THREE.ConeGeometry(0.15, 0.32, 6), mat(o.beard), 0, 0.02, 0.12, Math.PI, 0, 0);
    b.scale.set(1, 1, 0.6);
  }
  if (o.hat === 'wizard') {
    addMesh(head, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 8), mat(o.hatColor ?? 0x553388), 0, 0.33, 0);
    addMesh(head, new THREE.ConeGeometry(0.2, 0.5, 7), mat(o.hatColor ?? 0x553388), 0, 0.58, -0.03, -0.15, 0, 0);
  } else if (o.hat === 'merchant') {
    addMesh(head, new THREE.CylinderGeometry(0.26, 0.28, 0.05, 8), mat(o.hatColor ?? 0x8a3a2a), 0, 0.33, 0);
    addMesh(head, new THREE.CylinderGeometry(0.17, 0.2, 0.18, 8), mat(o.hatColor ?? 0x8a3a2a), 0, 0.42, 0);
    addMesh(head, new THREE.BoxGeometry(0.04, 0.16, 0.02), mat(0xffd36b), 0.12, 0.47, 0.12, 0.3, 0, 0.4);
  }
  else if (o.hat === 'crown') { // 4.0: coroa (Rei Aldren)
    addMesh(head, new THREE.CylinderGeometry(0.22, 0.2, 0.12, 8, 1, true), mat(o.hatColor ?? 0xffd36b, { side: THREE.DoubleSide }), 0, 0.36, 0);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; addMesh(head, new THREE.ConeGeometry(0.035, 0.1, 4), mat(o.hatColor ?? 0xffd36b), Math.sin(a) * 0.21, 0.46, Math.cos(a) * 0.21); }
    addMesh(head, new THREE.OctahedronGeometry(0.035, 0), mat(0xff3a5a, { emissive: 0xff3a5a, emissiveIntensity: 0.5 }), 0, 0.37, 0.215);
  }
  P.helmet = new THREE.Group(); head.add(P.helmet);

  // Braços
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(0.34 * side, 0.52, 0); torso.add(arm);
    if (bones) addMesh(arm, new THREE.CylinderGeometry(0.035, 0.03, 0.32, 5), mat(boneC), 0, -0.16, 0);
    else {
      addMesh(arm, new THREE.IcosahedronGeometry(0.1, 0), mat(outfit), 0, 0, 0);
      addMesh(arm, new THREE.CylinderGeometry(0.075, 0.065, 0.32, 6), mat(o.sleeve ?? outfit), 0, -0.16, 0);
    }
    const fore = new THREE.Group(); fore.position.y = -0.32; arm.add(fore);
    addMesh(fore, new THREE.CylinderGeometry(bones ? 0.03 : 0.062, bones ? 0.025 : 0.05, 0.28, 6), mat(bones ? boneC : skin), 0, -0.14, 0);
    addMesh(fore, new THREE.BoxGeometry(0.1, 0.11, 0.1), mat(bones ? boneC : (o.gloves ?? skin)), 0, -0.31, 0);
    const hand = new THREE.Group(); hand.position.y = -0.31; fore.add(hand);
    P[side < 0 ? 'armR' : 'armL'] = arm; P[side < 0 ? 'foreR' : 'foreL'] = fore; P[side < 0 ? 'handR' : 'handL'] = hand;
    const pad = new THREE.Group(); arm.add(pad); P[side < 0 ? 'padR' : 'padL'] = pad;
  }
  P.weaponSocket = new THREE.Group(); P.weaponSocket.rotation.x = Math.PI / 2; P.handR.add(P.weaponSocket);
  P.offSocket = new THREE.Group(); P.offSocket.rotation.x = Math.PI / 2; P.handL.add(P.offSocket);

  // Capa
  if (o.cape) {
    const capePivot = new THREE.Group(); capePivot.position.set(0, 0.58, -0.2); torso.add(capePivot);
    const cg = new THREE.BoxGeometry(0.5, 0.95, 0.03); cg.translate(0, -0.475, 0);
    const cape = addMesh(capePivot, cg, mat(o.cape), 0, 0, 0);
    cape.scale.set(1, 1, 1);
    P.cape = capePivot;
  }
  root.userData.parts = P;
  root.traverse((c) => { if (c.isMesh) { c.castShadow = true; } });
  return root;
}

function buildHair(g, style, color) {
  const m = mat(color);
  if (style === 0) { // curto
    const c = addMesh(g, new THREE.IcosahedronGeometry(0.215, 1), m, 0, 0.26, -0.02); c.scale.set(1.02, 0.75, 1.05);
    addMesh(g, new THREE.BoxGeometry(0.34, 0.1, 0.1), m, 0, 0.33, 0.12, 0.3, 0, 0);
  } else if (style === 1) { // longo
    const c = addMesh(g, new THREE.IcosahedronGeometry(0.22, 1), m, 0, 0.27, -0.03); c.scale.set(1.05, 0.8, 1.08);
    addMesh(g, new THREE.BoxGeometry(0.4, 0.45, 0.14), m, 0, 0.08, -0.12);
    addMesh(g, new THREE.BoxGeometry(0.36, 0.08, 0.12), m, 0, 0.35, 0.11, 0.4, 0, 0);
  } else if (style === 2) { // espetado
    const c = addMesh(g, new THREE.IcosahedronGeometry(0.21, 1), m, 0, 0.25, -0.02); c.scale.set(1, 0.7, 1.02);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      addMesh(g, new THREE.ConeGeometry(0.07, 0.22, 4), m, Math.sin(a) * 0.12, 0.38, Math.cos(a) * 0.12 - 0.03, Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6);
    }
  } else { // rabo de cavalo
    const c = addMesh(g, new THREE.IcosahedronGeometry(0.215, 1), m, 0, 0.26, -0.02); c.scale.set(1.02, 0.78, 1.05);
    addMesh(g, new THREE.ConeGeometry(0.09, 0.5, 5), m, 0, 0.05, -0.26, -0.5, 0, Math.PI);
  }
}

// ---------------------------------------------------------------------------
// ARMAS E EQUIPAMENTOS VISÍVEIS
// ---------------------------------------------------------------------------
export function buildWeapon(wtype, color = 0xc0c8d0, glow = false) {
  const g = new THREE.Group();
  const bladeM = glow ? mat(color, { emissive: color, emissiveIntensity: 0.45 }) : mat(color);
  if (wtype === 'sword') {
    addMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), mat(0x5b3a22), 0, 0, 0);
    addMesh(g, new THREE.IcosahedronGeometry(0.045, 0), mat(0xe2b33b), 0, -0.13, 0);
    addMesh(g, new THREE.BoxGeometry(0.3, 0.05, 0.07), mat(0xe2b33b), 0, 0.12, 0);
    addMesh(g, new THREE.BoxGeometry(0.09, 0.82, 0.025), bladeM, 0, 0.55, 0);
    const tip = addMesh(g, new THREE.ConeGeometry(0.064, 0.16, 4), bladeM, 0, 1.04, 0, 0, Math.PI / 4, 0);
    tip.scale.set(1, 1, 0.3);
  } else if (wtype === 'axe') {
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.04, 1.05, 6), mat(0x6b4426), 0, 0.3, 0);
    const s = new THREE.Shape();
    s.moveTo(0, -0.14); s.quadraticCurveTo(0.34, -0.3, 0.38, -0.02); s.lineTo(0.4, 0.06); s.quadraticCurveTo(0.36, 0.32, 0, 0.14); s.lineTo(0, -0.14);
    const hg = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 3 }); hg.translate(0.03, 0, -0.025);
    addMesh(g, hg, bladeM, 0, 0.72, 0);
    addMesh(g, new THREE.ConeGeometry(0.06, 0.2, 4), bladeM, -0.1, 0.72, 0, 0, 0, Math.PI / 2);
    addMesh(g, new THREE.BoxGeometry(0.1, 0.2, 0.09), mat(0x555a60), 0, 0.72, 0);
  } else { // staff
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.045, 1.5, 6), mat(0x7a5230), 0, 0.42, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addMesh(g, new THREE.ConeGeometry(0.035, 0.24, 4), mat(0x7a5230), Math.sin(a) * 0.08, 1.22, Math.cos(a) * 0.08, Math.cos(a) * -0.4, 0, Math.sin(a) * 0.4);
    }
    const orb = addMesh(g, new THREE.IcosahedronGeometry(0.11, 0), mat(color, { emissive: color, emissiveIntensity: 1.1 }), 0, 1.27, 0);
    g.userData.orb = orb;
  }
  return g;
}

export function buildHelmet(id, color) {
  const g = new THREE.Group();
  if (id === 'capuz_couro') {
    const h = addMesh(g, new THREE.IcosahedronGeometry(0.245, 1), mat(color), 0, 0.24, -0.03); h.scale.set(1.02, 0.95, 1.08);
    addMesh(g, new THREE.ConeGeometry(0.12, 0.25, 5), mat(color), 0, 0.2, -0.26, -1.9, 0, 0);
  } else if (id === 'elmo_ferro') {
    addMesh(g, new THREE.CylinderGeometry(0.235, 0.25, 0.28, 8), mat(color), 0, 0.27, 0);
    addMesh(g, new THREE.ConeGeometry(0.25, 0.14, 8), mat(color), 0, 0.48, 0);
    addMesh(g, new THREE.BoxGeometry(0.04, 0.2, 0.04), mat(color), 0, 0.2, 0.24);
    addMesh(g, new THREE.ConeGeometry(0.05, 0.22, 4), mat(0xc0392b), 0, 0.62, -0.02);
  } else if (id === 'coroa_ossos') {
    addMesh(g, new THREE.CylinderGeometry(0.23, 0.23, 0.07, 8), mat(color), 0, 0.36, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addMesh(g, new THREE.ConeGeometry(0.035, 0.16, 4), mat(color), Math.sin(a) * 0.22, 0.46, Math.cos(a) * 0.22);
    }
    addMesh(g, new THREE.OctahedronGeometry(0.04), glowMat(0x9b59ff, 1.5), 0, 0.38, 0.23);
  }
  g.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  return g;
}

export function buildArmorParts(P, id, color) {
  P.chestArmor.clear(); P.padL.clear(); P.padR.clear();
  if (!id) return;
  if (id === 'cota_malha') {
    addMesh(P.chestArmor, new THREE.CylinderGeometry(0.285, 0.225, 0.45, 7), mat(color), 0, 0.36, 0);
    for (const [pad, s] of [[P.padR, -1], [P.padL, 1]]) addMesh(pad, new THREE.SphereGeometry(0.14, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(color), 0.02 * s, 0.02, 0);
  } else if (id === 'manto_arcano') {
    addMesh(P.chestArmor, new THREE.CylinderGeometry(0.28, 0.23, 0.5, 7), mat(color), 0, 0.34, 0);
    addMesh(P.chestArmor, new THREE.BoxGeometry(0.07, 0.4, 0.03), mat(0xffd36b), 0, 0.34, 0.255);
    for (const [pad, s] of [[P.padR, -1], [P.padL, 1]]) addMesh(pad, new THREE.ConeGeometry(0.15, 0.12, 6), mat(0xffd36b), 0.02 * s, 0.06, 0);
  } else if (id === 'tunica_viajante') {
    addMesh(P.chestArmor, new THREE.CylinderGeometry(0.28, 0.23, 0.22, 7), mat(color), 0, 0.5, 0);
  }
}

// ---------------------------------------------------------------------------
// CRIATURAS
// ---------------------------------------------------------------------------
export function buildSlime(color = 0x5fd35f) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const shell = addMesh(body, new THREE.IcosahedronGeometry(0.8, 1), mat(color, { transparent: true, opacity: 0.88, emissive: color, emissiveIntensity: 0.15 }), 0, 0.6, 0);
  shell.scale.set(1, 0.78, 1);
  addMesh(body, new THREE.IcosahedronGeometry(0.28, 0), mat(new THREE.Color(color).multiplyScalar(0.55).getHex()), 0.1, 0.55, -0.1);
  for (const s of [-1, 1]) {
    addMesh(body, new THREE.SphereGeometry(0.11, 6, 4), mat(0x1a1a24), 0.24 * s, 0.78, 0.6);
    addMesh(body, new THREE.SphereGeometry(0.04, 4, 3), mat(0xffffff), 0.27 * s, 0.82, 0.69, 0, 0, 0, false);
  }
  addMesh(body, new THREE.ConeGeometry(0.12, 0.25, 5), mat(color), 0, 1.25, 0);
  root.userData.parts = { body, shell };
  return root;
}

export function buildWolf(color = 0x4b4f5c) {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.75; root.add(body);
  const dark = new THREE.Color(color).multiplyScalar(0.7).getHex();
  const t = addMesh(body, new THREE.CylinderGeometry(0.3, 0.36, 1.25, 6), mat(color), 0, 0, 0, Math.PI / 2, 0, 0); t.scale.set(1, 1, 0.9);
  addMesh(body, new THREE.ConeGeometry(0.42, 0.55, 6), mat(0x8a8f9c), 0, 0.02, 0.45, -Math.PI / 2, 0, 0);
  const headG = new THREE.Group(); headG.position.set(0, 0.25, 0.75); body.add(headG);
  addMesh(headG, new THREE.BoxGeometry(0.38, 0.34, 0.38), mat(color), 0, 0, 0);
  addMesh(headG, new THREE.BoxGeometry(0.22, 0.18, 0.34), mat(0x8a8f9c), 0, -0.06, 0.3);
  addMesh(headG, new THREE.BoxGeometry(0.08, 0.07, 0.06), mat(0x111111), 0, -0.01, 0.48);
  for (const s of [-1, 1]) {
    addMesh(headG, new THREE.ConeGeometry(0.08, 0.2, 4), mat(dark), 0.12 * s, 0.25, -0.05);
    addMesh(headG, new THREE.BoxGeometry(0.06, 0.04, 0.03), glowMat(0xffcc33, 1.6), 0.11 * s, 0.06, 0.19, 0, 0, 0, false);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.1, -0.62); body.add(tail);
  addMesh(tail, new THREE.ConeGeometry(0.11, 0.6, 5), mat(dark), 0, 0, -0.25, -Math.PI / 2 - 0.4, 0, 0);
  const legs = [];
  for (const [x, z] of [[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]]) {
    const leg = new THREE.Group(); leg.position.set(x, -0.1, z); body.add(leg);
    addMesh(leg, new THREE.CylinderGeometry(0.08, 0.05, 0.68, 5), mat(dark), 0, -0.32, 0);
    addMesh(leg, new THREE.BoxGeometry(0.11, 0.06, 0.15), mat(dark), 0, -0.66, 0.03);
    legs.push(leg);
  }
  root.userData.parts = { body, head: headG, tail, legs };
  return root;
}

export function buildGolem() {
  const root = new THREE.Group();
  const rock = 0x7b7f86, rock2 = 0x62666e, cry = 0x5fe1ff;
  const body = new THREE.Group(); body.position.y = 2.2; root.add(body);
  const torso = addMesh(body, new THREE.DodecahedronGeometry(1.25, 0), mat(rock), 0, 0.3, 0); torso.scale.set(1.2, 1, 0.9);
  addMesh(body, new THREE.DodecahedronGeometry(0.8, 0), mat(rock2), 0, -0.6, 0);
  const core = addMesh(body, new THREE.OctahedronGeometry(0.32), glowMat(cry, 1.6), 0, 0.3, 1.05, 0, 0, 0, false);
  for (let i = 0; i < 4; i++) addMesh(body, new THREE.ConeGeometry(0.18, 0.8, 4), glowMat(0x9b7bff, 0.9), -0.6 + i * 0.4, 1.0 + (i % 2) * 0.2, -0.6, -0.5, 0, (i - 1.5) * 0.3);
  const head = new THREE.Group(); head.position.set(0, 1.45, 0.25); body.add(head);
  addMesh(head, new THREE.BoxGeometry(0.75, 0.55, 0.65), mat(rock2), 0, 0, 0);
  for (const s of [-1, 1]) addMesh(head, new THREE.BoxGeometry(0.16, 0.08, 0.05), glowMat(cry, 2), 0.18 * s, 0.05, 0.33, 0, 0, 0, false);
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(1.45 * s, 0.7, 0); body.add(arm);
    addMesh(arm, new THREE.DodecahedronGeometry(0.5, 0), mat(rock), 0, 0, 0);
    addMesh(arm, new THREE.CylinderGeometry(0.32, 0.38, 1.1, 6), mat(rock2), 0, -0.75, 0);
    addMesh(arm, new THREE.DodecahedronGeometry(0.6, 0), mat(rock), 0, -1.5, 0.05);
    arms.push(arm);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0.6 * s, -1.0, 0); body.add(leg);
    addMesh(leg, new THREE.CylinderGeometry(0.42, 0.48, 1.0, 6), mat(rock2), 0, -0.55, 0);
    addMesh(leg, new THREE.BoxGeometry(0.8, 0.3, 1.0), mat(rock), 0, -1.05, 0.1);
    legs.push(leg);
  }
  root.userData.parts = { body, head, core, arms, legs };
  return root;
}

export function buildSkeleton(archer = false) {
  const r = buildHumanoid({ bones: true });
  const P = r.userData.parts;
  if (archer) {
    const bow = new THREE.Group();
    const arc = addMesh(bow, new THREE.TorusGeometry(0.5, 0.03, 4, 10, Math.PI), mat(0x6b4426), 0, 0, 0, 0, 0, Math.PI / 2);
    arc.rotation.set(0, Math.PI / 2, Math.PI / 2);
    addMesh(bow, new THREE.CylinderGeometry(0.006, 0.006, 1.0, 3), mat(0xdddddd), 0, 0, 0, 0, 0, 0, false);
    bow.rotation.x = -Math.PI / 2;
    P.offSocket.add(bow);
  } else {
    P.weaponSocket.add(buildWeapon('sword', 0x8c7a6b));
    const shield = new THREE.Group();
    addMesh(shield, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 7), mat(0x6b4a2b), 0, 0, 0, Math.PI / 2, 0, 0);
    addMesh(shield, new THREE.CylinderGeometry(0.1, 0.1, 0.08, 6), mat(0x8c8c8c), 0, 0, 0.03, Math.PI / 2, 0, 0);
    shield.position.set(-0.08, 0, 0.05); shield.rotation.set(-Math.PI / 2, Math.PI / 2, 0);
    P.offSocket.add(shield);
  }
  return r;
}

// ---------------------------------------------------------------------------
// VEGETAÇÃO E PROPS (geometrias com cor por vértice para InstancedMesh)
// ---------------------------------------------------------------------------
export function pineGeo(leaf = 0x2f7d4a) {
  const dark = new THREE.Color(leaf).multiplyScalar(0.82).getHex();
  return mergeColored([
    [new THREE.CylinderGeometry(0.22, 0.32, 1.6, 5), 0x6b4426, makeMatrix(0, 0.8, 0)],
    [new THREE.ConeGeometry(1.6, 2.4, 7), dark, makeMatrix(0, 2.4, 0)],
    [new THREE.ConeGeometry(1.25, 2.1, 7), leaf, makeMatrix(0, 3.6, 0, 0, 0.4, 0)],
    [new THREE.ConeGeometry(0.85, 1.7, 7), leaf, makeMatrix(0, 4.7, 0, 0, 0.9, 0)],
  ]);
}
export function roundTreeGeo(leaf = 0x5cae3e) {
  const l2 = new THREE.Color(leaf).offsetHSL(0.02, 0, 0.06).getHex();
  return mergeColored([
    [new THREE.CylinderGeometry(0.2, 0.34, 2.2, 6), 0x7a5230, makeMatrix(0, 1.1, 0)],
    [new THREE.CylinderGeometry(0.08, 0.1, 1.0, 4), 0x7a5230, makeMatrix(0.35, 2.1, 0, 0, 0, -0.8)],
    [new THREE.IcosahedronGeometry(1.5, 0), leaf, makeMatrix(0, 3.2, 0)],
    [new THREE.IcosahedronGeometry(1.05, 0), l2, makeMatrix(0.9, 2.9, 0.3, 0.3, 0.2, 0)],
    [new THREE.IcosahedronGeometry(0.95, 0), l2, makeMatrix(-0.7, 3.0, -0.5, 0.1, 0.5, 0.2)],
    [new THREE.IcosahedronGeometry(0.9, 0), leaf, makeMatrix(0.1, 4.1, 0.1, 0.5, 0, 0.3)],
  ]);
}
export function palmGeo() {
  const parts = [];
  for (let i = 0; i < 5; i++) parts.push([new THREE.CylinderGeometry(0.17 - i * 0.015, 0.2 - i * 0.015, 1.0, 5), i % 2 ? 0x9b7448 : 0x8a6538, makeMatrix(i * 0.12, 0.5 + i * 0.95, 0, 0, 0, -0.12)]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.BoxGeometry(0.5, 0.05, 2.2); leaf.translate(0, 0, 1.1);
    parts.push([leaf, i % 2 ? 0x3e9a3a : 0x4fb244, makeMatrix(0.6, 5.0, 0, -0.35, a, 0)]);
  }
  parts.push([new THREE.IcosahedronGeometry(0.22, 0), 0x6b4a2b, makeMatrix(0.55, 4.8, 0.2)]);
  return mergeColored(parts);
}
export function bushGeo(c = 0x4c9a3a) {
  return mergeColored([
    [new THREE.IcosahedronGeometry(0.8, 0), c, makeMatrix(0, 0.5, 0, 0, 0, 0, 1, 0.75, 1)],
    [new THREE.IcosahedronGeometry(0.6, 0), new THREE.Color(c).offsetHSL(0, 0, 0.06).getHex(), makeMatrix(0.55, 0.4, 0.2, 0.4, 0, 0)],
    [new THREE.IcosahedronGeometry(0.5, 0), c, makeMatrix(-0.5, 0.35, -0.1, 0, 0.5, 0)],
  ]);
}
export function rockGeo(c = 0x8d9096) {
  const g = new THREE.DodecahedronGeometry(1, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.8 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 0.4;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.75, p.getZ(i) * k);
  }
  return mergeColored([[g, c, makeMatrix(0, 0.4, 0)]]);
}
export function grassGeo(c = 0x6cc24a) {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7;
    parts.push([new THREE.ConeGeometry(0.07, 0.55 + (i % 2) * 0.2, 3), i % 2 ? c : new THREE.Color(c).offsetHSL(0.03, 0, 0.08).getHex(), makeMatrix(Math.sin(a) * 0.15, 0.27, Math.cos(a) * 0.15, Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25)]);
  }
  return mergeColored(parts);
}
export function flowerGeo(c) {
  return mergeColored([
    [new THREE.CylinderGeometry(0.02, 0.02, 0.45, 3), 0x3f8f3a, makeMatrix(0, 0.22, 0)],
    [new THREE.IcosahedronGeometry(0.1, 0), c, makeMatrix(0, 0.48, 0)],
    [new THREE.IcosahedronGeometry(0.04, 0), 0xffe066, makeMatrix(0, 0.52, 0.06)],
  ]);
}
export function mushroomGeo(c = 0xd9443b) {
  return mergeColored([
    [new THREE.CylinderGeometry(0.09, 0.12, 0.45, 5), 0xf3ead2, makeMatrix(0, 0.22, 0)],
    [new THREE.ConeGeometry(0.32, 0.25, 7), c, makeMatrix(0, 0.52, 0)],
    [new THREE.IcosahedronGeometry(0.05, 0), 0xffffff, makeMatrix(0.13, 0.55, 0.1)],
  ]);
}

export function buildChest(rich = false) {
  const g = new THREE.Group();
  const wood = rich ? 0x5a2d7a : 0x8b5a2b, band = rich ? 0xffd36b : 0x5b5f66;
  addMesh(g, new THREE.BoxGeometry(1.0, 0.55, 0.65), mat(wood), 0, 0.28, 0);
  for (const x of [-0.35, 0.35]) addMesh(g, new THREE.BoxGeometry(0.08, 0.57, 0.67), mat(band), x, 0.28, 0);
  const lid = new THREE.Group(); lid.position.set(0, 0.55, -0.325); g.add(lid);
  const lg = new THREE.CylinderGeometry(0.325, 0.325, 1.0, 6, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2);
  addMesh(lid, lg, mat(wood), 0, 0, 0.325);
  addMesh(lid, new THREE.BoxGeometry(0.14, 0.18, 0.06), mat(0xffd36b), 0, -0.02, 0.66);
  g.userData.lid = lid;
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return g;
}

// Funde, em cada grupo do rig, as malhas opacas sem brilho em uma só (cores por vértice).
// Reduz bastante os draw calls de personagens e criaturas — importante em celulares.
export function optimizeRig(root, material = vcMat) {
  const groups = [];
  root.traverse((o) => { if (!o.isMesh) groups.push(o); });
  for (const g of groups) {
    const parts = [];
    for (const c of [...g.children]) {
      if (!c.isMesh || c.children.length || c.userData.keep) continue;
      const m = c.material;
      if (!m || !m.isMeshLambertMaterial || m.transparent || m.vertexColors || (m.emissive && m.emissive.getHex() !== 0)) continue;
      c.updateMatrix();
      parts.push([c.geometry, m.color.getHex(), c.matrix.clone()]);
      g.remove(c);
    }
    if (parts.length) {
      const mesh = new THREE.Mesh(mergeColored(parts), material);
      mesh.castShadow = true;
      g.add(mesh);
    }
  }
  return root;
}
