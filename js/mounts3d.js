// mounts3d.js — montarias remodeladas (4.3): corpo arredondado, pescoço, cabeça com focinho e orelhas,
// pernas com joelho e casco, crina, cauda, sela com manta e estribos. Galope com pernas, cabeça e cauda.
// Mantém a mesma interface de buildMount (userData: legs, body, seat, glow) usada pelo Player.
import * as THREE from './lib/three.module.min.js';
import { addMesh, mat, glowMat } from './models.js';
import { MOUNTS } from './data.js';

const PI = Math.PI;
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
const tint = (c, to, k) => new THREE.Color(c).lerp(new THREE.Color(to), k).getHex();

// Sela comum: manta colorida, assento de couro, arção dourado e estribos
function saddle(parent, y, z, w, blanket) {
  const g = new THREE.Group(); g.position.set(0, y, z); parent.add(g);
  const bm = mat(blanket), trim = mat(0xe2b33b), leather = mat(0x6b3a1e), dark = mat(0x4a2a14);
  addMesh(g, new THREE.BoxGeometry(w * 1.5, 0.05, 0.62), bm, 0, w * 0.97, 0); // manta por cima
  for (const s of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(0.035, 0.34, 0.6), bm, s * w * 0.86, w * 0.78, 0, 0, 0, s * 0.32); // manta caindo dos lados
    addMesh(g, new THREE.BoxGeometry(0.04, 0.045, 0.62), trim, s * w * 0.94, w * 0.6, 0, 0, 0, s * 0.32); // barra dourada
    addMesh(g, new THREE.BoxGeometry(0.02, w * 0.75, 0.035), dark, s * w * 0.98, w * 0.42, 0.02); // correia
    addMesh(g, new THREE.TorusGeometry(0.055, 0.014, 3, 6), mat(0xb8b8c0), s * w * 0.98, w * 0.05, 0.02, 0, PI / 2, 0); // estribo
  }
  addMesh(g, new THREE.BoxGeometry(w * 1.05, 0.08, 0.44), leather, 0, w * 1.02, 0); // assento
  addMesh(g, new THREE.BoxGeometry(w * 0.7, 0.14, 0.07), mat(0x7a4424), 0, w * 1.08, 0.2); // arção
  addMesh(g, new THREE.BoxGeometry(w * 0.8, 0.1, 0.06), mat(0x7a4424), 0, w * 1.07, -0.2); // patilha
  addMesh(g, new THREE.CylinderGeometry(0.025, 0.03, 0.08, 6), trim, 0, w * 1.18, 0.22);
  return g;
}

// Quadrúpede genérico. o: { len, r, legH, legR, neck, neckAng, headLen, headR, hoof, earLen, earW, tailLen, tailR, mane }
function quadruped(root, body, M, o) {
  const m = M.ghost ? new THREE.MeshLambertMaterial({ color: M.color, transparent: true, opacity: 0.78, emissive: M.color, emissiveIntensity: 0.35, flatShading: true }) : mat(M.color);
  const light = mat(tint(M.color, 0xffffff, 0.35)), dark = mat(shade(M.color, 0.6));
  const mane = M.glow ? glowMat(M.mane, 0.7) : mat(M.mane);
  const y0 = o.legH + o.r * 0.85; // centro do tronco
  // tronco: cilindro + peito e anca arredondados
  addMesh(body, new THREE.CylinderGeometry(o.r, o.r * 0.95, o.len * 0.72, 9), m, 0, y0, 0, PI / 2, 0, 0);
  const chest = addMesh(body, new THREE.SphereGeometry(o.r * 0.98, 9, 7), m, 0, y0 + o.r * 0.05, o.len * 0.36); chest.scale.set(1, 1.02, 0.95);
  const rump = addMesh(body, new THREE.SphereGeometry(o.r * 1.0, 9, 7), m, 0, y0 + o.r * 0.08, -o.len * 0.36); rump.scale.set(1.02, 1, 1);
  addMesh(body, new THREE.CylinderGeometry(o.r * 0.7, o.r * 0.75, o.len * 0.55, 8), light, 0, y0 - o.r * 0.42, 0, PI / 2, 0, 0).scale.set(1, 1, 0.6); // barriga clara
  // pescoço e cabeça (grupo para balançar)
  const neck = new THREE.Group(); neck.position.set(0, y0 + o.r * 0.35, o.len * 0.42); neck.rotation.x = o.neckAng ?? 0.6; body.add(neck);
  if (o.neck > 0) addMesh(neck, new THREE.CylinderGeometry(o.r * 0.42, o.r * 0.62, o.neck, 8), m, 0, o.neck / 2, 0);
  const head = new THREE.Group(); head.position.set(0, o.neck, 0); head.rotation.x = -(o.neckAng ?? 0.6) + 0.2; neck.add(head);
  const skull = addMesh(head, new THREE.SphereGeometry(o.headR, 8, 6), m, 0, 0, 0); skull.scale.set(0.9, 0.95, 1.05);
  const snout = addMesh(head, new THREE.CylinderGeometry(o.headR * 0.5, o.headR * 0.75, o.headLen, 8), m, 0, -o.headR * 0.15, o.headLen * 0.55, PI / 2 + 0.12, 0, 0); snout.scale.set(1, 1, 0.85);
  addMesh(head, new THREE.SphereGeometry(o.headR * 0.48, 7, 5), dark, 0, -o.headR * 0.25, o.headLen * 1.05); // focinho/nariz
  for (const s of [-1, 1]) {
    addMesh(head, new THREE.SphereGeometry(o.headR * 0.16, 6, 4), mat(0x15110e), s * o.headR * 0.62, o.headR * 0.22, o.headR * 0.45); // olhos
    addMesh(head, new THREE.SphereGeometry(o.headR * 0.06, 4, 3), mat(0xffffff), s * o.headR * 0.7, o.headR * 0.28, o.headR * 0.55);
    const ear = addMesh(head, new THREE.ConeGeometry(o.earW, o.earLen, 4), m, s * o.headR * 0.42, o.headR * 0.85, -o.headR * 0.1, -0.25, 0, -s * 0.3); ear.scale.set(1, 1, 0.55);
  }
  // pernas com joelho e casco
  const legs = [], knees = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const hip = new THREE.Group(); hip.position.set(x * o.r * 0.6, o.legH + o.r * 0.2, z * o.len * 0.36); body.add(hip);
    const up = o.legH * 0.55, lo = o.legH * 0.5;
    addMesh(hip, new THREE.CylinderGeometry(o.legR * 1.15, o.legR * 0.85, up + o.r * 0.25, 7), m, 0, -(up + o.r * 0.25) / 2 + o.r * 0.2, 0);
    const knee = new THREE.Group(); knee.position.y = -up; hip.add(knee);
    addMesh(knee, new THREE.CylinderGeometry(o.legR * 0.8, o.legR * 0.65, lo, 6), m, 0, -lo / 2, 0);
    addMesh(knee, new THREE.CylinderGeometry(o.legR * 0.85, o.legR * 0.95, o.hoof, 6), mat(o.hoofColor ?? 0x2a2018), 0, -lo - o.hoof / 2 + 0.02, 0.01);
    legs.push(hip); knees.push(knee);
  }
  // cauda
  const tail = new THREE.Group(); tail.position.set(0, y0 + o.r * 0.55, -o.len * 0.5); body.add(tail);
  const tm = o.tailMane === false ? m : mane;
  if (o.bushy) { const tl = addMesh(tail, new THREE.SphereGeometry(o.tailR, 8, 6), tm, 0, -o.tailLen / 2, 0); tl.scale.set(0.85, o.tailLen / (2 * o.tailR), 0.85); }
  else { const tl = addMesh(tail, new THREE.ConeGeometry(o.tailR, o.tailLen, 6), tm, 0, -o.tailLen / 2, 0, PI, 0, 0); tl.scale.set(1, 1, 0.75); }
  tail.rotation.x = o.tailUp ?? 0.5;
  return { m, mane, light, dark, head, neck, legs, knees, tail, y0 };
}

export function buildMount2(id) {
  const M = MOUNTS[id]; if (!M) return null;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  let Q, seat = 1.2, blanket = M.glow ? shade(M.glow, 0.55) : 0x8a2a2a;
  switch (M.model) {
    case 'horse': {
      Q = quadruped(root, body, M, { len: 1.55, r: 0.33, legH: 0.85, legR: 0.075, neck: 0.62, neckAng: 0.55, headLen: 0.42, headR: 0.17, hoof: 0.09, earLen: 0.14, earW: 0.045, tailLen: 0.75, tailR: 0.1, tailUp: 0.35 });
      for (let i = 0; i < 6; i++) addMesh(Q.neck, new THREE.BoxGeometry(0.05, 0.16, 0.12), Q.mane, 0, 0.08 + i * 0.1, -0.13 + i * 0.008, -0.15); // crina
      addMesh(Q.head, new THREE.BoxGeometry(0.06, 0.1, 0.14), Q.mane, 0, 0.19, 0.04); // topete
      addMesh(Q.head, new THREE.TorusGeometry(0.11, 0.012, 3, 10), mat(0x4a2a14), 0, -0.06, 0.32, 0, PI / 2 + 0.1, 0); // cabresto
      seat = 1.5; saddle(body, Q.y0, 0.02, 0.34, blanket);
      break;
    }
    case 'stag': {
      Q = quadruped(root, body, M, { len: 1.4, r: 0.3, legH: 0.95, legR: 0.06, neck: 0.55, neckAng: 0.45, headLen: 0.32, headR: 0.15, hoof: 0.07, earLen: 0.16, earW: 0.05, tailLen: 0.18, tailR: 0.07, tailUp: 1.2, tailMane: false });
      const an = M.glow ? glowMat(M.mane, 0.8) : mat(M.mane);
      for (const s of [-1, 1]) { // galhada
        const g = new THREE.Group(); g.position.set(s * 0.08, 0.15, -0.02); g.rotation.z = -s * 0.35; Q.head.add(g);
        addMesh(g, new THREE.CylinderGeometry(0.018, 0.026, 0.5, 5), an, 0, 0.25, 0);
        for (let i = 0; i < 3; i++) addMesh(g, new THREE.CylinderGeometry(0.012, 0.018, 0.22, 4), an, s * 0.07, 0.18 + i * 0.13, 0.04, 0.4, 0, -s * 0.9);
      }
      for (let i = 0; i < 5; i++) addMesh(body, new THREE.SphereGeometry(0.04, 5, 4), mat(0xf5f0e0), (i % 2 ? 1 : -1) * 0.15, Q.y0 + 0.25, -0.2 + i * 0.12); // pintas
      seat = 1.55; saddle(body, Q.y0, 0, 0.31, blanket);
      break;
    }
    case 'wolf': case 'fox': {
      const fox = M.model === 'fox';
      Q = quadruped(root, body, M, { len: fox ? 1.25 : 1.35, r: fox ? 0.26 : 0.3, legH: 0.62, legR: 0.06, neck: 0.22, neckAng: 0.9, headLen: fox ? 0.36 : 0.34, headR: fox ? 0.15 : 0.17, hoof: 0.06, hoofColor: shade(M.color, 0.4), earLen: fox ? 0.26 : 0.2, earW: fox ? 0.08 : 0.07, tailLen: fox ? 0.9 : 0.7, tailR: fox ? 0.17 : 0.12, tailUp: fox ? 1.0 : 0.75, bushy: true });
      for (let i = 0; i < 4; i++) addMesh(Q.neck, new THREE.ConeGeometry(0.09, 0.2, 4), Q.mane, 0, 0.05 + i * 0.07, -0.12, -1.9 + i * 0.1); // juba
      if (fox) addMesh(Q.tail, new THREE.SphereGeometry(0.12, 6, 5), mat(0xffffff), 0, -0.86, 0); // ponta branca
      seat = 1.2; saddle(body, Q.y0, 0, 0.28, blanket);
      break;
    }
    case 'boar': {
      Q = quadruped(root, body, M, { len: 1.25, r: 0.38, legH: 0.45, legR: 0.075, neck: 0.05, neckAng: 1.2, headLen: 0.32, headR: 0.22, hoof: 0.06, earLen: 0.14, earW: 0.07, tailLen: 0.25, tailR: 0.04, tailUp: 0.9, tailMane: false });
      for (const s of [-1, 1]) addMesh(Q.head, new THREE.ConeGeometry(0.035, 0.22, 4), mat(0xf0e8d0), s * 0.1, -0.08, 0.42, -0.9); // presas
      for (let i = 0; i < 7; i++) addMesh(body, new THREE.ConeGeometry(0.05, 0.18, 4), Q.mane, 0, Q.y0 + 0.4, 0.45 - i * 0.14, -0.3); // cerdas
      seat = 1.2; saddle(body, Q.y0, -0.05, 0.4, blanket);
      break;
    }
    case 'lizard': {
      Q = quadruped(root, body, M, { len: 1.7, r: 0.3, legH: 0.38, legR: 0.075, neck: 0.25, neckAng: 1.25, headLen: 0.42, headR: 0.18, hoof: 0.05, hoofColor: 0x2a1a10, earLen: 0.08, earW: 0.04, tailLen: 1.5, tailR: 0.2, tailUp: 1.45, tailMane: false });
      body.children[0].scale.set(1.15, 0.85, 1); // mais achatado
      for (const L of Q.legs) L.rotation.z = Math.sign(L.position.x) * 0.45; // pernas abertas para o lado
      for (let i = 0; i < 7; i++) addMesh(body, new THREE.ConeGeometry(0.06, 0.2, 4), Q.mane, 0, Q.y0 + 0.3, 0.6 - i * 0.22); // espinhos
      for (const s of [-1, 1]) addMesh(Q.head, new THREE.SphereGeometry(0.035, 5, 4), glowMat(0xffb020, 1.2), s * 0.12, 0.05, 0.12);
      seat = 1.05; saddle(body, Q.y0, 0.05, 0.32, blanket);
      break;
    }
    case 'camel': { // 4.4: Camelo de Sahrim — pernas longas, duas corcovas, pescoço em S
      Q = quadruped(root, body, M, { len: 1.6, r: 0.34, legH: 1.0, legR: 0.07, neck: 0.75, neckAng: 0.95, headLen: 0.4, headR: 0.15, hoof: 0.07, hoofColor: shade(M.color, 0.5), earLen: 0.1, earW: 0.04, tailLen: 0.4, tailR: 0.05, tailUp: 0.3, tailMane: false });
      for (const z of [0.3, -0.38]) addMesh(body, new THREE.SphereGeometry(0.26, 8, 6), Q.m, 0, Q.y0 + 0.36, z).scale.set(1, 1.05, 1);
      for (let i = 0; i < 5; i++) addMesh(Q.neck, new THREE.BoxGeometry(0.05, 0.12, 0.08), Q.mane, 0, 0.1 + i * 0.13, -0.1);
      addMesh(Q.head, new THREE.TorusGeometry(0.1, 0.014, 3, 10), mat(0xe2b33b), 0, -0.05, 0.3, 0, PI / 2 + 0.1, 0);
      const sd = saddle(body, Q.y0 + 0.12, -0.04, 0.32, blanket);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) addMesh(sd, new THREE.SphereGeometry(0.035, 5, 4), mat(0xe2b33b), s * 0.33, 0.12, -0.18 + i * 0.18); // pingentes
      seat = 1.78; break;
    }
    case 'turtle': { // 4.4: Tartaruga das Marés — carapaça alta de coral, patas curtas, sela no topo
      Q = quadruped(root, body, M, { len: 1.3, r: 0.36, legH: 0.32, legR: 0.11, neck: 0.32, neckAng: 1.15, headLen: 0.26, headR: 0.17, hoof: 0.05, hoofColor: shade(M.color, 0.6), earLen: 0.01, earW: 0.01, tailLen: 0.25, tailR: 0.07, tailUp: 1.4, tailMane: false });
      const shell = addMesh(body, new THREE.SphereGeometry(0.82, 10, 7, 0, PI * 2, 0, PI / 2), mat(M.mane), 0, Q.y0 - 0.12, 0); shell.scale.set(0.95, 0.75, 1.15);
      addMesh(body, new THREE.CylinderGeometry(0.84, 0.84, 0.08, 12), mat(shade(M.mane, 0.7)), 0, Q.y0 - 0.12, 0).scale.set(0.95, 1, 1.15);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; addMesh(body, new THREE.DodecahedronGeometry(0.11, 0), M.glow ? glowMat(M.glow, 0.5) : mat(0xff8a6a), Math.sin(a) * 0.5, Q.y0 + 0.28, Math.cos(a) * 0.62); }
      seat = 1.5; saddle(body, Q.y0 + 0.25, 0, 0.3, blanket); break;
    }
    case 'griffin': { // 4.4: Grifo de Aeris — corpo de leão, cabeça de águia com bico e asas de penas
      Q = quadruped(root, body, M, { len: 1.45, r: 0.33, legH: 0.8, legR: 0.07, neck: 0.4, neckAng: 0.55, headLen: 0.12, headR: 0.2, hoof: 0.08, hoofColor: 0xe2b33b, earLen: 0.2, earW: 0.05, tailLen: 0.8, tailR: 0.06, tailUp: 0.6, tailMane: false });
      addMesh(Q.head, new THREE.SphereGeometry(0.21, 8, 6), mat(0xf6f2ea), 0, 0.02, 0.02); // cabeça de penas brancas
      addMesh(Q.head, new THREE.ConeGeometry(0.08, 0.26, 5), mat(0xffc84a), 0, -0.04, 0.28, PI / 2 + 0.35, 0, 0); // bico
      for (let i = 0; i < 5; i++) addMesh(Q.neck, new THREE.ConeGeometry(0.07, 0.2, 4), mat(0xf6f2ea), 0, 0.05 + i * 0.08, 0.1, 1.9);
      addMesh(Q.tail, new THREE.SphereGeometry(0.09, 6, 4), Q.mane, 0, -0.78, 0);
      for (const s of [-1, 1]) {
        const w = new THREE.Group(); w.position.set(s * 0.3, Q.y0 + 0.2, 0.25); w.rotation.z = s * 0.35; body.add(w);
        for (let i = 0; i < 5; i++) addMesh(w, new THREE.BoxGeometry(0.9 - i * 0.12, 0.04, 0.22), i % 2 ? Q.mane : mat(0xf6f2ea), s * (0.42 - i * 0.04), 0.05 + i * 0.05, -0.12 - i * 0.12, 0, 0, s * 0.25);
        (Q.wings ||= []).push(w);
      }
      seat = 1.42; saddle(body, Q.y0, -0.05, 0.3, blanket); break;
    }
    case 'beetle': default: {
      const m = mat(M.color), shell = M.glow ? glowMat(M.mane, 0.3) : mat(shade(M.color, 0.8));
      const sh = addMesh(body, new THREE.SphereGeometry(0.75, 10, 7, 0, PI * 2, 0, PI / 2), shell, 0, 0.55, 0); sh.scale.set(1, 0.75, 1.3);
      addMesh(body, new THREE.SphereGeometry(0.55, 8, 6), m, 0, 0.55, 0).scale.set(1.05, 0.45, 1.25);
      const head = new THREE.Group(); head.position.set(0, 0.6, 0.95); body.add(head);
      addMesh(head, new THREE.SphereGeometry(0.28, 8, 6), mat(M.mane), 0, 0, 0).scale.set(1, 0.8, 1);
      for (const s of [-1, 1]) { addMesh(head, new THREE.ConeGeometry(0.04, 0.4, 4), mat(M.mane), s * 0.12, 0.1, 0.3, 1.0, 0, -s * 0.3); addMesh(head, new THREE.SphereGeometry(0.05, 5, 4), glowMat(0xfff07a, 0.8), s * 0.15, 0.06, 0.22); }
      const legs = [], knees = [];
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const hip = new THREE.Group(); hip.position.set(s * 0.6, 0.5, 0.55 - i * 0.55); hip.rotation.z = s * 0.9; body.add(hip);
        addMesh(hip, new THREE.CylinderGeometry(0.035, 0.03, 0.4, 5), mat(0x2a1a10), 0, -0.2, 0);
        const knee = new THREE.Group(); knee.position.y = -0.4; knee.rotation.z = -s * 1.4; hip.add(knee);
        addMesh(knee, new THREE.CylinderGeometry(0.03, 0.02, 0.45, 5), mat(0x2a1a10), 0, -0.22, 0);
        legs.push(hip); knees.push(knee);
      }
      Q = { head, legs, knees, neck: null, tail: null, bug: true };
      seat = 1.42; saddle(body, 1.08, 0, 0.3, blanket);
      break;
    }
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  root.userData = { legs: Q.legs, knees: Q.knees, head: Q.head, neck: Q.neck, tail: Q.tail, wings: Q.wings, bug: !!Q.bug, body, seat, glow: M.glow, t: 0 };
  return root;
}

// Galope: pernas em pares diagonais com joelho dobrando, corpo subindo e descendo, cabeça e cauda balançando
export function animateMount2(mt, speed, time, dt) {
  const U = mt?.userData; if (!U?.legs) return;
  // 4.3.1: a velocidade é suavizada e a fase do passo é ACUMULADA (fase += ritmo × dt).
  // Antes era tempo × ritmo: ao começar a andar ou virar o ritmo mudava e a pose pulava (tremedeira).
  dt = Math.min(dt || 0, 0.1);
  U.spd = (U.spd ?? speed) + (speed - (U.spd ?? speed)) * (1 - Math.exp(-6 * dt));
  const v = U.spd, k = Math.min(1, v / 6), f = 5 + v * 0.9;
  U.ph = ((U.ph || 0) + f * dt) % (PI * 200); U.idle = ((U.idle || 0) + dt) % 1000;
  const P = U.ph, idleT = U.idle;
  if (U.bug) {
    U.legs.forEach((g, i) => { const ph = P * 1.6 + (i % 2) * PI + Math.floor(i / 3) * PI; g.rotation.y = Math.sin(ph) * 0.45 * k; });
    U.body.position.y = Math.abs(Math.sin(P * 1.6)) * 0.03 * k; return;
  }
  U.legs.forEach((g, i) => {
    const front = i < 2, ph = P + (i === 0 || i === 3 ? 0 : PI) + (front ? 0 : 0.5);
    g.rotation.x = Math.sin(ph) * 0.75 * k;
    U.knees[i].rotation.x = (front ? 1 : -1) * Math.max(0, Math.sin(ph + (front ? -1.2 : 1.2))) * 1.1 * k;
  });
  U.body.position.y = Math.abs(Math.sin(P)) * 0.07 * k;
  U.body.rotation.x = Math.sin(P) * 0.04 * k;
  const idle = Math.sin(idleT * 1.3) * 0.05;
  if (U.neck) { U.neck.userData.base ??= U.neck.rotation.x; U.neck.rotation.x = U.neck.userData.base + Math.sin(P + 0.8) * 0.12 * k + idle * (1 - k); }
  if (U.wings) U.wings.forEach((w, i) => { w.userData.base ??= w.rotation.z; w.rotation.z = w.userData.base + (i ? -1 : 1) * (Math.sin(P * 0.5) * 0.35 * k + Math.sin(idleT * 1.1) * 0.05); });
  if (U.tail) { U.tail.userData.base ??= U.tail.rotation.x; U.tail.rotation.x = U.tail.userData.base + 0.35 * k + Math.sin(P) * 0.1 * k; U.tail.rotation.z = Math.sin(idleT * 1.7) * 0.15 * (1 - k) + Math.sin(P) * 0.1 * k; }
}
