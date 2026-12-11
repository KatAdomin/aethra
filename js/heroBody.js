// heroBody.js — 4.12: leitura do corpo do modelo de teste (feminino ou masculino).
// A partir da malha com esqueleto, descobre para cada ponto: a parte do corpo (cabeça, tronco, braço, perna...),
// a altura de referência (tornozelo, joelho, cintura, peito, pescoço) e a normal suave. Isso serve para:
//  - pintar a roupa com divisões retas (cintura, gola, punhos, tornozelo), sem degradê;
//  - montar armaduras "moldadas" no próprio corpo (uma casca um pouco por fora da pele, presa aos mesmos ossos).
// Tudo no espaço da malha em pose de descanso (unidades do arquivo: o modelo tem 1,9 de altura, Y para cima, frente +Z).
import * as THREE from './lib/three.module.min.js';

export const G = { head: 0, neck: 1, torso: 2, hips: 3, uarm: 4, farm: 5, hand: 6, thigh: 7, shin: 8, foot: 9 };
const groupOf = (n) => /HeadTop|Head$/.test(n) ? G.head : /Neck/.test(n) ? G.neck : /Hand/.test(n) ? G.hand : /ForeArm/.test(n) ? G.farm
  : /Arm$/.test(n) ? G.uarm : /Shoulder|Spine/.test(n) ? G.torso : /Hips/.test(n) ? G.hips : /UpLeg/.test(n) ? G.thigh
  : /Leg$/.test(n) ? G.shin : /Foot|Toe/.test(n) ? G.foot : G.torso;

const cache = new WeakMap();
// mesh: a SkinnedMesh do arquivo (a original, compartilhada pelas cópias)
export function readBody(mesh) {
  if (cache.has(mesh.geometry)) return cache.get(mesh.geometry);
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const bones = mesh.skeleton.bones, names = bones.map((b) => b.name.replace(/^mixamorig:?/, ''));
  // posição de cada osso na pose de descanso, no espaço da malha
  const bp = {}; const m = new THREE.Matrix4();
  bones.forEach((b, i) => { m.copy(mesh.skeleton.boneInverses[i]).invert(); bp[names[i]] = new THREE.Vector3().setFromMatrixPosition(m); });
  const n = P.count, grp = new Uint8Array(n), side = new Int8Array(n);
  for (let i = 0; i < n; i++) {
    let bi = si.getX(i), bw = sw.getX(i); for (const c of ['getY', 'getZ', 'getW']) if (sw[c](i) > bw) { bw = sw[c](i); bi = si[c](i); }
    grp[i] = groupOf(names[bi]); side[i] = /^Left/.test(names[bi]) ? 1 : /^Right/.test(names[bi]) ? -1 : 0;
  }
  // normais suaves (pontos na mesma posição dividem a normal: a casca não racha nas emendas da malha)
  const nrm = new Float32Array(n * 3), key = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`, acc = new Map();
  for (let i = 0; i < n; i++) { const k = key(i); let a = acc.get(k); if (!a) acc.set(k, (a = [0, 0, 0, []])); a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); a[3].push(i); }
  for (const a of acc.values()) { const l = Math.hypot(a[0], a[1], a[2]) || 1; for (const i of a[3]) { nrm[i * 3] = a[0] / l; nrm[i * 3 + 1] = a[1] / l; nrm[i * 3 + 2] = a[2] / l; } }
  const y = (k, d) => bp[k]?.y ?? d;
  let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, P.getY(i));
  const L = {
    foot: y('LeftFoot', 0.14), ankle: y('LeftFoot', 0.14) + 0.03, knee: y('LeftLeg', 0.62), hips: y('Hips', 1.18),
    waist: y('Hips', 1.18) + 0.075, chest: y('Spine2', 1.42), shoulder: y('LeftArm', 1.47), neck: y('Neck', 1.53),
    head: y('Head', 1.6), top, shoulderX: Math.abs(bp.LeftArm?.x ?? 0.11),
    elbow: y('LeftForeArm', 1.25), wrist: y('LeftHand', 1.04),
  };
  // cabeça: centro e tamanho (para viseira, rosto aberto, aba de chapéu); tronco: frente e costas
  const hb = new THREE.Box3(), tb = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); if (grp[i] === G.head) hb.expandByPoint(v); else if (grp[i] === G.torso) tb.expandByPoint(v); }
  L.hc = hb.getCenter(new THREE.Vector3()); L.hs = hb.getSize(new THREE.Vector3());
  L.tc = tb.getCenter(new THREE.Vector3()); L.ts = tb.getSize(new THREE.Vector3());
  const B = { P, nrm, grp, side, L, bp, n, index: g.index };
  cache.set(mesh.geometry, B); return B;
}

// ---- roupa por baixo: 0 pele, 1 roupa de cima, 2 roupa de baixo, 3 calçado (divisões retas)
export function clothRegion(B, i) {
  const gp = B.grp[i], yy = B.P.getY(i), L = B.L;
  if (gp === G.head || gp === G.hand) return 0;
  if (gp === G.neck) return yy > L.neck - 0.015 ? 0 : 1;
  if (gp === G.foot || yy < L.ankle) return 3;
  if (gp === G.uarm || gp === G.farm) return 1;
  if (gp === G.thigh || gp === G.shin) return 2;
  return yy < L.waist ? 2 : 1; // tronco e quadril: a cintura divide
}
