// races3d.js — aparência de cada raça (4.2): proporções do corpo, cabeça e peças próprias
// (orelhas, presas, chifres, focinho, cauda, asas, barba, olhos brilhantes…).
// As peças são montadas ANTES de optimizeRig, que funde as estáticas em poucas malhas;
// cauda e asas ficam em grupos próprios para balançar (animateRace).
import * as THREE from './lib/three.module.min.js';
import { addMesh, mat, glowMat } from './models.js';
import { raceOf } from './content/races.js';

const PI = Math.PI;
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
const tint = (c, to, k) => new THREE.Color(c).lerp(new THREE.Color(to), k).getHex();
const keep = (m) => { m.userData.keep = true; return m; };

// Orelha pontuda: cone achatado deitado para o lado (len = comprimento)
function ear(head, side, color, len, up, back, w = 0.06) {
  const g = new THREE.Group(); g.position.set(0.19 * side, 0.21, -0.01); head.add(g);
  const e = addMesh(g, new THREE.ConeGeometry(w, len, 4), mat(color), side * len * 0.45, 0, 0, 0, 0, -side * (PI / 2 - up));
  e.scale.set(1, 1, 0.35); g.rotation.y = side * back;
  return g;
}
// Cauda segmentada (cada segmento num grupo filho: a animação curva a cauda inteira)
function tail(P, color, n, len, r0, r1, tipColor) {
  const root = new THREE.Group(); root.position.set(0, -0.12, -0.26); P.hips.add(root);
  let parent = root; const segs = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group(); if (i) s.position.y = -len; parent.add(s);
    const ra = r0 + (r1 - r0) * (i / n), rb = r0 + (r1 - r0) * ((i + 1) / n);
    addMesh(s, new THREE.CylinderGeometry(ra, rb, len * 1.05, 6), mat(i === n - 1 && tipColor != null ? tipColor : color), 0, -len / 2, 0);
    segs.push(s); parent = s;
  }
  root.rotation.x = 1.25; // aponta para trás e um pouco para baixo (sai por baixo da capa)
  return { root, segs };
}

// Monta as peças da raça no esqueleto. Devolve o estado de animação (cauda, asas) ou null.
export function buildRace(model, P, app = {}, skin, hair) {
  const id = app.race || 'humano', R = raceOf(id), [bx, by, bz, hs] = R.body;
  model.scale.set(bx, by, bz);
  P.head.scale.setScalar(hs);
  P.raceId = id; P.noHair = false;
  const H = P.head, T = P.torso, A = { id, t: Math.random() * 10 };
  const dark = shade(skin, 0.7);
  switch (id) {
    case 'elfo': {
      for (const s of [-1, 1]) ear(H, s, skin, 0.34, 0.55, 0.35, 0.055);
      H.scale.set(hs * 0.95, hs * 1.1, hs); // rosto fino e alongado
      addMesh(H, new THREE.TorusGeometry(0.205, 0.012, 3, 14), mat(0xd9e6ff, { emissive: 0x88aaff, emissiveIntensity: 0.35 }), 0, 0.3, 0, PI / 2 - 0.12); // diadema
      addMesh(H, new THREE.OctahedronGeometry(0.03, 0), glowMat(0x9fe8ff, 1.2), 0, 0.33, 0.2);
      for (const s of [-1, 1]) addMesh(H, new THREE.BoxGeometry(0.06, 0.015, 0.02), mat(0x2a3a5a), s * 0.075, 0.26, 0.18, 0, 0, -s * 0.35); // sobrancelhas arqueadas
      break;
    }
    case 'anao': {
      const bc = hair, bm = mat(bc);
      const b = addMesh(H, new THREE.ConeGeometry(0.2, 0.46, 7), bm, 0, -0.02, 0.13, PI, 0, 0); b.scale.set(1.05, 1, 0.65); // barbona
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) addMesh(H, new THREE.SphereGeometry(0.045 - i * 0.008, 5, 4), bm, s * 0.07, -0.25 - i * 0.07, 0.15 - i * 0.01); // tranças da barba
      for (const s of [-1, 1]) addMesh(H, new THREE.SphereGeometry(0.025, 4, 3), mat(0xe2b33b), s * 0.07, -0.47, 0.13); // argolas
      addMesh(H, new THREE.SphereGeometry(0.055, 6, 5), mat(tint(skin, 0xd06a5a, 0.25)), 0, 0.15, 0.21); // narigão
      for (const s of [-1, 1]) { const eb = addMesh(H, new THREE.BoxGeometry(0.09, 0.035, 0.05), bm, s * 0.08, 0.27, 0.18, 0, 0, s * 0.2); eb.scale.set(1, 1, 1); } // sobrancelhas grossas
      addMesh(T, new THREE.CylinderGeometry(0.235, 0.235, 0.1, 7), mat(0x5a3a22), 0, 0.07, 0); // cinturão largo
      addMesh(T, new THREE.BoxGeometry(0.14, 0.1, 0.05), mat(0xc0c8d0), 0, 0.07, 0.24);
      break;
    }
    case 'orc': {
      for (const s of [-1, 1]) {
        addMesh(H, new THREE.ConeGeometry(0.03, 0.13, 5), mat(0xf4ecd0), s * 0.08, 0.1, 0.17, -0.25, 0, -s * 0.15); // presas
        ear(H, s, skin, 0.14, 0.2, 0.5, 0.05);
      }
      addMesh(H, new THREE.BoxGeometry(0.3, 0.06, 0.08), mat(dark), 0, 0.27, 0.15, 0.15, 0, 0); // testa pesada
      const jaw = addMesh(H, new THREE.BoxGeometry(0.28, 0.12, 0.16), mat(skin), 0, 0.06, 0.1); jaw.scale.set(1, 1, 1); // mandíbula larga
      addMesh(H, new THREE.BoxGeometry(0.05, 0.04, 0.04), mat(dark), 0, 0.16, 0.21); // nariz achatado
      for (const s of [-1, 1]) addMesh(T, new THREE.ConeGeometry(0.06, 0.16, 5), mat(0xe8e0c8), s * 0.3, 0.62, -0.02, 0, 0, -s * 0.5); // ombreiras de osso
      addMesh(T, new THREE.TorusGeometry(0.2, 0.02, 4, 10, PI), mat(0xe8e0c8), 0, 0.5, 0.12, -0.4, 0, PI); // colar de presas
      break;
    }
    case 'draconico': {
      P.noHair = true;
      const sc = shade(skin, 0.6), hornC = 0xe6d6b0, belly = tint(skin, 0xf0d8a0, 0.55);
      for (const s of [-1, 1]) { // chifres curvos para trás
        let x = s * 0.12, y = 0.34, z = -0.02;
        for (let i = 0; i < 5; i++) { addMesh(H, new THREE.ConeGeometry(0.07 - i * 0.012, 0.17, 5), mat(i > 2 ? shade(hornC, 0.75) : hornC), x, y, z, -0.5 - i * 0.42, 0, -s * 0.3); y += 0.07 - i * 0.035; z -= 0.1; x += s * 0.025; }
      }
      const sn = addMesh(H, new THREE.BoxGeometry(0.2, 0.13, 0.2), mat(skin), 0, 0.12, 0.2); sn.scale.set(1, 1, 1); // focinho
      addMesh(H, new THREE.BoxGeometry(0.17, 0.04, 0.17), mat(belly), 0, 0.055, 0.21); // queixo claro
      for (const s of [-1, 1]) addMesh(H, new THREE.BoxGeometry(0.025, 0.02, 0.02), mat(0x1a1a1a), s * 0.05, 0.16, 0.31); // narinas
      for (let i = 0; i < 5; i++) addMesh(H, new THREE.ConeGeometry(0.035, 0.1, 4), mat(sc), 0, 0.38 - i * 0.07, -0.08 - i * 0.04, -0.7, 0, 0); // crista
      for (let i = 0; i < 4; i++) addMesh(T, new THREE.ConeGeometry(0.04, 0.12, 4), mat(sc), 0, 0.55 - i * 0.13, -0.24, -1.1, 0, 0); // espinhos nas costas
      for (const s of [-1, 1]) addMesh(H, new THREE.BoxGeometry(0.05, 0.03, 0.02), glowMat(0xffb020, 1.4), s * 0.075, 0.22, 0.19); // olhos de brasa
      A.tail = tail(P, skin, 6, 0.19, 0.12, 0.03, sc);
      addMesh(A.tail.segs[5], new THREE.ConeGeometry(0.08, 0.16, 4), mat(sc), 0, -0.22, 0, PI, 0, 0);
      A.tailAmp = 0.18; A.tailSpeed = 1.6; A.tailCurl = 0.1;
      break;
    }
    case 'felideo': {
      const fur = skin, inner = 0xf3b0b8, light = tint(skin, 0xffffff, 0.55);
      for (const s of [-1, 1]) { // orelhas de gato no alto da cabeça
        const g = new THREE.Group(); g.position.set(s * 0.12, 0.36, -0.02); g.rotation.set(-0.1, 0, -s * 0.28); H.add(g);
        const o = addMesh(g, new THREE.ConeGeometry(0.085, 0.2, 4), mat(fur), 0, 0.08, 0, 0, PI / 4, 0); o.scale.set(1, 1, 0.45);
        const i2 = addMesh(g, new THREE.ConeGeometry(0.05, 0.13, 4), mat(inner), 0, 0.07, 0.02, 0, PI / 4, 0); i2.scale.set(1, 1, 0.3);
      }
      addMesh(H, new THREE.SphereGeometry(0.1, 6, 5), mat(light), 0, 0.1, 0.15); // focinho claro
      addMesh(H, new THREE.ConeGeometry(0.03, 0.03, 3), mat(0xd86a7a), 0, 0.16, 0.25, -PI / 2, 0, 0); // narizinho
      for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) addMesh(H, new THREE.BoxGeometry(0.17, 0.006, 0.006), mat(0xf5f5f5), s * 0.15, 0.12 + i * 0.025, 0.2, 0, 0, s * i * 0.18); // bigodes
      for (const s of [-1, 1]) addMesh(H, new THREE.BoxGeometry(0.045, 0.06, 0.02), glowMat(0x9cff5a, 0.9), s * 0.075, 0.21, 0.19); // olhos felinos
      for (const s of [-1, 1]) addMesh(H, new THREE.BoxGeometry(0.012, 0.05, 0.022), mat(0x101010), s * 0.075, 0.21, 0.195); // pupila em fenda
      for (const s of [-1, 1]) addMesh(H, new THREE.ConeGeometry(0.05, 0.1, 4), mat(fur), s * 0.18, 0.1, 0.05, 0, 0, s * 1.9); // tufos nas bochechas
      A.tail = tail(P, fur, 7, 0.16, 0.055, 0.04, light);
      A.tailAmp = 0.32; A.tailSpeed = 2.4; A.tailCurl = 0.55;
      break;
    }
    case 'feerico': {
      const wingC = tint(skin, 0xffffff, 0.4);
      const wm = mat(wingC, { transparent: true, opacity: 0.55, side: THREE.DoubleSide, emissive: wingC, emissiveIntensity: 0.45, depthWrite: false });
      A.wings = [];
      for (const s of [-1, 1]) {
        const g = new THREE.Group(); g.position.set(s * 0.06, 0.48, -0.3); T.add(g);
        for (const [len, w, ry, y] of [[0.95, 0.46, 0.4, 0.18], [0.65, 0.32, 0.75, -0.2]]) {
          const geo = new THREE.CircleGeometry(1, 10); const m = keep(addMesh(g, geo, wm, s * len * 0.5, y, 0, 0, 0, s * ry)); m.scale.set(len * 0.5, w * 0.5, 1); m.castShadow = false;
        }
        g.rotation.y = s * 0.5; A.wings.push([g, s]);
      }
      for (const s of [-1, 1]) { // antenas com pontas de luz
        addMesh(H, new THREE.CylinderGeometry(0.008, 0.008, 0.22, 4), mat(0x3a3050), s * 0.08, 0.45, 0.04, 0.3, 0, s * 0.35);
        addMesh(H, new THREE.SphereGeometry(0.032, 6, 5), glowMat(0xfff07a, 1.5), s * 0.125, 0.55, 0.08);
      }
      for (const s of [-1, 1]) addMesh(H, new THREE.SphereGeometry(0.045, 6, 5), glowMat(0x9be7ff, 1.1), s * 0.075, 0.21, 0.165); // olhos grandes brilhantes
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) addMesh(H, new THREE.OctahedronGeometry(0.012, 0), glowMat(0xffc8f0, 1.2), s * (0.12 + i * 0.025), 0.15 - i * 0.012, 0.15); // sardas de luz
      break;
    }
    case 'errante': {
      const ghost = 0x8ff0ff;
      for (const s of [-1, 1]) addMesh(H, new THREE.BoxGeometry(0.05, 0.05, 0.02), glowMat(ghost, 1.8), s * 0.075, 0.21, 0.185); // olhos de alma
      addMesh(H, new THREE.BoxGeometry(0.012, 0.16, 0.01), glowMat(ghost, 1), 0.1, 0.12, 0.19, 0, 0, 0.25); // rachaduras de luz
      addMesh(H, new THREE.BoxGeometry(0.01, 0.1, 0.01), glowMat(ghost, 1), -0.06, 0.3, 0.17, 0, 0, -0.5);
      addMesh(H, new THREE.BoxGeometry(0.16, 0.08, 0.1), mat(0xe8e0c8), 0, 0.05, 0.12); // mandíbula de osso
      for (let i = 0; i < 4; i++) addMesh(H, new THREE.BoxGeometry(0.02, 0.025, 0.01), mat(0xf5f0e0), -0.045 + i * 0.03, 0.09, 0.175);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) addMesh(T, new THREE.ConeGeometry(0.05 - i * 0.012, 0.2 - i * 0.04, 5), glowMat(ghost, 0.9), s * (0.3 - i * 0.03), 0.66 + i * 0.05, -0.05 - i * 0.04, -0.3, 0, -s * 0.3); // chamas espectrais nos ombros
      for (let i = 0; i < 3; i++) addMesh(T, new THREE.TorusGeometry(0.06, 0.015, 3, 6), mat(0x6a6f78), 0.18 - i * 0.04, 0.35 - i * 0.12, 0.25, 0, 0.6, 0); // correntes
      A.orbs = [];
      const ring = new THREE.Group(); ring.position.set(0, 0.35, 0); T.add(ring);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; const o = addMesh(ring, new THREE.OctahedronGeometry(0.04, 0), glowMat(ghost, 1.6), Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45); o.castShadow = false; }
      A.ring = ring;
      break;
    }
    // ---- 4.13: raças novas
    case 'tritao': {
      const fin = mat(tint(skin, 0xffffff, 0.35), { transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
      for (const s of [-1, 1]) {
        const g = new THREE.Group(); g.position.set(0.19 * s, 0.21, -0.03); g.rotation.set(0, s * 0.9, s * 0.35); H.add(g);
        const f = keep(addMesh(g, new THREE.CircleGeometry(0.16, 7, -PI / 2.6, PI / 1.4), fin, 0, 0, 0, 0, s > 0 ? 0 : PI, 0)); f.castShadow = false;
        for (let i = 0; i < 3; i++) addMesh(H, new THREE.BoxGeometry(0.012, 0.045, 0.012), mat(0x2a1a2a), s * 0.17, 0.02 - i * 0.03, 0.02, 0, 0, s * 0.3); // guelras
        for (let i = 0; i < 3; i++) addMesh(H, new THREE.CylinderGeometry(0.022, 0.022, 0.008, 6), mat(tint(skin, 0xffffff, 0.3)), s * (0.15 + i * 0.012), 0.13 - i * 0.03, 0.15, PI / 2, 0, 0); // escamas
      }
      for (const s of [-1, 1]) addMesh(H, new THREE.SphereGeometry(0.04, 6, 5), glowMat(0x7ff6e0, 1.1), s * 0.075, 0.21, 0.17);
      break;
    }
    case 'petreo': {
      const st = shade(skin, 0.8);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) addMesh(T, new THREE.IcosahedronGeometry(0.09 - i * 0.015, 0), mat(i % 2 ? st : skin), s * (0.28 + i * 0.03), 0.62 + i * 0.03, -0.04 + i * 0.05, i, i * 2, 0); // pedras nos ombros
        addMesh(T, new THREE.OctahedronGeometry(0.05, 0), glowMat(0x8fe3ff, 0.8), s * 0.24, 0.74, -0.06, 0, 0, -s * 0.3); // cristal
        addMesh(H, new THREE.BoxGeometry(0.012, 0.12, 0.01), glowMat(0xffa040, 1.2), s * 0.12, 0.15, 0.18, 0, 0, s * 0.35); // rachadura de luz
      }
      for (let i = 0; i < 3; i++) addMesh(T, new THREE.OctahedronGeometry(0.045, 0), glowMat(0x8fe3ff, 0.8), (i - 1) * 0.1, 0.55 - i * 0.05, -0.24, 0.4, 0, 0); // cristais nas costas
      for (const s of [-1, 1]) addMesh(H, new THREE.SphereGeometry(0.035, 6, 5), glowMat(0xffb050, 1.2), s * 0.075, 0.21, 0.175);
      break;
    }
    case 'silvano': {
      const wood = mat(0x6b4a2b), leaf = mat(0x5fae4a), leaf2 = mat(0x87c45a);
      for (const s of [-1, 1]) {
        const g = new THREE.Group(); g.position.set(s * 0.11, 0.36, -0.02); g.rotation.z = -s * 0.4; H.add(g);
        addMesh(g, new THREE.CylinderGeometry(0.018, 0.028, 0.26, 5), wood, 0, 0.13, 0);
        for (const [y, r] of [[0.16, 0.9], [0.24, -0.6]]) { addMesh(g, new THREE.CylinderGeometry(0.012, 0.016, 0.14, 4), wood, r * 0.06, y + 0.04, 0, 0, 0, -r); const l = addMesh(g, new THREE.SphereGeometry(0.04, 5, 3), r > 0 ? leaf : leaf2, r * 0.12, y + 0.1, 0); l.scale.set(1, 0.6, 0.3); }
        addMesh(g, new THREE.SphereGeometry(0.03, 5, 3), mat(0xffb3d1), 0, 0.28, 0.02); // flor
        addMesh(H, new THREE.BoxGeometry(0.06, 0.04, 0.012), mat(shade(skin, 0.7)), s * 0.13, 0.12, 0.17, 0, s * 0.5, 0); // casca na bochecha
      }
      for (const s of [-1, 1]) addMesh(H, new THREE.SphereGeometry(0.035, 6, 5), glowMat(0xb8ff8a, 1), s * 0.075, 0.21, 0.175);
      break;
    }
    case 'celestino': {
      addMesh(H, new THREE.TorusGeometry(0.17, 0.016, 4, 18), glowMat(0xffe9a0, 1.6), 0, 0.55, -0.02, PI / 2 - 0.25, 0, 0); // auréola
      for (const s of [-1, 1]) addMesh(H, new THREE.SphereGeometry(0.035, 6, 5), glowMat(0xffe08a, 1.2), s * 0.075, 0.21, 0.175);
      A.wings = [];
      for (const s of [-1, 1]) {
        const g = new THREE.Group(); g.position.set(s * 0.08, 0.5, -0.24); T.add(g);
        for (let i = 0; i < 6; i++) { const f = addMesh(g, new THREE.ConeGeometry(0.045, 0.24 + i * 0.04, 4), mat(i % 2 ? 0xf6f3ec : 0xe2ddd0), s * (0.1 + i * 0.05), 0.05 - i * 0.04, 0, 0, 0, s * (2.2 - i * 0.25)); f.scale.set(1, 1, 0.25); }
        g.rotation.y = s * 0.5; A.wings.push([g, s]);
      }
      A.wingAmp = 0.12; A.wingRate = 2.2;
      break;
    }
    case 'infernal': {
      const hc = mat(0x2a1a1e);
      for (const s of [-1, 1]) { let x = s * 0.1, y = 0.36, z = 0.06; for (let i = 0; i < 4; i++) { addMesh(H, new THREE.ConeGeometry(0.045 - i * 0.009, 0.1, 5), hc, x, y, z, -0.2 - i * 0.45, 0, -s * 0.25); y += 0.07 - i * 0.02; z -= 0.04 + i * 0.02; x += s * 0.015; } }
      for (const s of [-1, 1]) addMesh(H, new THREE.BoxGeometry(0.05, 0.022, 0.02), glowMat(0xff5a2a, 1.5), s * 0.075, 0.21, 0.185, 0, 0, -s * 0.3);
      A.tail = tail(P, skin, 7, 0.15, 0.03, 0.02, skin);
      addMesh(A.tail.segs[6], new THREE.OctahedronGeometry(0.07, 0), hc, 0, -0.2, 0).scale.set(1, 1.3, 0.25);
      A.tailAmp = 0.3; A.tailSpeed = 2.4; A.tailCurl = 0.25;
      break;
    }
    case 'taurino': {
      const horn = mat(0xe8dcbc);
      for (const s of [-1, 1]) {
        let x = s * 0.18, y = 0.32, z = 0; for (let i = 0; i < 4; i++) { addMesh(H, new THREE.ConeGeometry(0.05 - i * 0.01, 0.13, 5), horn, x, y, z, 0.3 * i, 0, -s * (1.4 - i * 0.45)); x += s * (0.1 - i * 0.025); y += 0.01 + i * 0.03; z += i * 0.025; }
        const e = addMesh(H, new THREE.ConeGeometry(0.05, 0.13, 6), mat(skin), s * 0.24, 0.24, -0.02, 0, 0, -s * 1.8); e.scale.set(1, 1, 0.4); // orelhas de lado
      }
      addMesh(H, new THREE.SphereGeometry(0.12, 7, 5), mat(tint(skin, 0xffffff, 0.15)), 0, 0.1, 0.17).scale.set(1.1, 0.7, 0.8); // focinho
      for (const s of [-1, 1]) addMesh(H, new THREE.SphereGeometry(0.018, 4, 3), mat(0x2a1a14), s * 0.045, 0.12, 0.26);
      addMesh(H, new THREE.TorusGeometry(0.035, 0.008, 3, 10), mat(0xe2b33b), 0, 0.07, 0.27); // argola
      A.tail = tail(P, skin, 5, 0.15, 0.03, 0.025, hair);
      addMesh(A.tail.segs[4], new THREE.ConeGeometry(0.06, 0.14, 5), mat(hair), 0, -0.2, 0, PI, 0, 0); // tufo
      A.tailAmp = 0.18; A.tailSpeed = 1.4; A.tailCurl = 0.02;
      break;
    }
    case 'corvino': {
      P.noHair = true;
      const fm = mat(hair), fm2 = mat(shade(hair, 0.8));
      const cap = addMesh(H, new THREE.SphereGeometry(0.235, 8, 6, 0, PI * 2, 0, 1.9), fm, 0, 0.2, -0.02); cap.scale.set(1, 1, 1); // cabeça de penas
      for (let i = 0; i < 4; i++) addMesh(H, new THREE.ConeGeometry(0.03, 0.18 - i * 0.02, 4), i % 2 ? fm : fm2, 0, 0.42 - i * 0.02, -0.02 - i * 0.07, -1.2, 0, 0); // crista
      addMesh(H, new THREE.ConeGeometry(0.06, 0.2, 4), mat(0x2c2a30), 0, 0.16, 0.27, PI / 2 + 0.15, 0, 0); // bico
      for (const s of [-1, 1]) addMesh(H, new THREE.SphereGeometry(0.035, 6, 5), mat(0xffc23a, { emissive: 0x553300, emissiveIntensity: 0.4 }), s * 0.09, 0.23, 0.17);
      for (let i = 0; i < 5; i++) addMesh(P.hips, new THREE.ConeGeometry(0.05, 0.3, 4), i % 2 ? fm : fm2, (i - 2) * 0.05, -0.1, -0.3, -2.1, 0, (i - 2) * 0.25).scale.set(1, 1, 0.25); // penas da cauda
      break;
    }
    default: break; // humano: corpo padrão
  }
  return A.tail || A.wings || A.ring ? A : null;
}

// Balanço da cauda, bater de asas e órbitas (chamado a cada quadro pelo Player)
export function animateRace(A, dt, speed2d = 0) {
  if (!A) return;
  // 4.3.1: velocidade suavizada + fases acumuladas, para a cauda/asas não "tremerem" ao andar ou virar
  dt = Math.min(dt || 0, 0.1);
  A.t += dt;
  A.v = (A.v ?? speed2d) + (speed2d - (A.v ?? speed2d)) * (1 - Math.exp(-5 * dt));
  const m = Math.min(1, A.v / 5);
  if (A.tail) {
    const amp = (A.tailAmp || 0.2) * (1 + m * 0.6), sp = (A.tailSpeed || 2) * (1 + m);
    A.tph = ((A.tph || 0) + sp * dt) % (Math.PI * 200);
    A.tail.root.rotation.z = Math.sin(A.tph) * amp;
    A.tail.segs.forEach((s, i) => { if (i) { s.rotation.z = Math.sin(A.tph - i * 0.6) * amp * 0.8; s.rotation.x = (A.tailCurl ?? 0.12) * (i / A.tail.segs.length + 0.3); } });
  }
  if (A.wings) {
    const f = (A.wingRate || 4.5) * (1 + m), a = (A.wingAmp || 0.3) + 0.25 * m;
    A.wph = ((A.wph || 0) + f * dt) % (Math.PI * 200);
    for (const [g, s] of A.wings) g.rotation.y = s * (0.5 + Math.sin(A.wph) * a);
  }
  if (A.ring) { A.ring.rotation.y = A.t * 1.2; A.ring.position.y = 0.35 + Math.sin(A.t * 1.7) * 0.06; }
}
