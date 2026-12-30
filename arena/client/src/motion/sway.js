// Cabelo comprido, saia, manga larga e capa: o que sobra em volta do corpo fica para trás e balança.
// Ao carregar o modelo, cada ponto ganha um peso (quão solto ele é); na placa de vídeo, os pontos soltos seguem uma mola.
import * as THREE from '../../lib/three.module.min.js'; import { ANIMATIONS } from '../animations/index.js'; import { smooth, clamp } from './clip.js';

export const LOOSE = 'attribute vec2 loose;uniform vec3 swA,swB;uniform float swT;\n';
export const SWAY = '{vec3 q=swA*loose.x+swB*loose.y;float a=length(q);transformed+=q+(q.zxy*.22+vec3(.05,.02,.05)*a)*sin(swT*9.+position.y*11.+position.x*7.);}\n';
const TOP = new Set(['head', 'neck', 'chest', 'spine', 'upperArmL', 'upperArmR', 'lowerArmL', 'lowerArmR', 'handL', 'handR']), ARM = /Arm|hand/, LEG = /Leg|foot|hips/, V = new THREE.Vector3();
/**
 * Saia comprida: nos modelos cada metade da barra segue uma perna, e no passo largo o pano rasgaria no meio. Aqui a passagem de uma perna para a outra fica gradual
 * e a barra pende do joelho em vez de dobrar com a canela. É pano o que está bem abaixo do quadril e ainda assim guarda um resto de peso dele.
 */
export function drape(mesh) {
  const g = mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, S = mesh.skeleton.bones, at = k => S.findIndex(b => b.name === k), H = at('hips'), U = [at('upperLegL'), at('upperLegR')], D = [at('lowerLegL'), at('lowerLegR')], n = p.count; let top = mesh; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
  const hip = new THREE.Vector3().setFromMatrixPosition(S[H].matrixWorld).applyMatrix4(new THREE.Matrix4().copy(mesh.matrixWorld).invert()).y, wide = new Map(), L = [], row = y => Math.round(y * 14);
  for (let i = 0; i < n; i++) { if (p.getY(i) > hip - 0.3) continue; let h = 0, leg = 0; for (let j = 0; j < 4; j++) { const k = si.getComponent(i, j), w = sw.getComponent(i, j); if (k === H) h += w; else if (U.includes(k) || D.includes(k)) leg += w; } if (h > 0.015 && h + leg > 0.98) { L.push([i, h]); const r = row(p.getY(i)); wide.set(r, Math.max(wide.get(r) || 0, Math.abs(p.getX(i)))); } }
  if (L.length < 1000) return 0;   // tão pouco assim é calça larga, não saia
  for (const [i, h] of L) { const w = Math.max(0.12, wide.get(row(p.getY(i)))) * 0.4, l = smooth(clamp((p.getX(i) + w) / (2 * w), 0, 1)), y = clamp((hip - 0.3 - p.getY(i)) / 0.3, 0, 1), leg = 1 - Math.max(h, 0.1), q = 0.22 * smooth(y) * Math.abs(2 * l - 1) * leg, s = l > 0.5 ? 0 : 1; const W = [[U[0], leg * l - (s ? 0 : q)], [U[1], leg * (1 - l) - (s ? q : 0)], [H, 1 - leg], [D[s], q]]; let T = 0; for (const e of W) T += e[1]; W.forEach(([k, v], j) => { si.setComponent(i, j, k); sw.setComponent(i, j, v / T); }); }
  if (L.length > 3000) {   // saia fechada até embaixo: a perna escondida fica mais fina e mais para trás, senão o joelho fura o pano
    const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert(), J = [...U, ...D].map(k => new THREE.Vector3().setFromMatrixPosition(S[k].matrixWorld).applyMatrix4(inv)), cloth = new Set(L.map(e => e[0])), hem = L.reduce((m, [i]) => Math.min(m, p.getY(i)), 9);
    for (let i = 0; i < n; i++) { const y = p.getY(i); if (y > hip - 0.3 || y < hem || cloth.has(i)) continue; const k = 0.5 * smooth(clamp((y - hem) / 0.14, 0, 1)), a = J[(p.getX(i) > 0 ? 0 : 1) + (y < J[2].y ? 2 : 0)]; p.setX(i, p.getX(i) + (a.x * 0.8 - p.getX(i)) * k); p.setZ(i, p.getZ(i) + (a.z - 0.03 - p.getZ(i)) * k); }
    p.needsUpdate = true;
  }
  si.needsUpdate = sw.needsUpdate = true; return L.length;
}
/** Peso de cada ponto: [preso à cabeça e ao tronco, preso ao quadril e às pernas], de 0 a 1. Mede quanto o ponto se afasta do osso, comparado com o corpo do próprio personagem. */
export function loosen(mesh) {
  const g = mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, S = mesh.skeleton.bones, n = p.count, out = new Float32Array(n * 2); let top = mesh; while (top.parent) top = top.parent; top.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert(), P = S.map(b => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv)), name = S.map(b => b.name), kid = S.map(b => S.findIndex(c => c.parent === b && !/upper/.test(c.name) && c.name !== 'spine')), by = S.map(() => []);
  const from = k => { const a = P[k], b = kid[k] >= 0 ? P[kid[k]] : null; if (!b) return Math.hypot(V.x - a.x, V.y - a.y, V.z - a.z); const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, t = clamp(((V.x - a.x) * ex + (V.y - a.y) * ey + (V.z - a.z) * ez) / (ex * ex + ey * ey + ez * ez || 1), 0, 1); return Math.hypot(V.x - a.x - ex * t, V.y - a.y - ey * t, V.z - a.z - ez * t); };
  for (let i = 0; i < n; i++) { let k = 0, w = -1; for (let j = 0; j < 4; j++) if (sw.getComponent(i, j) > w) { w = sw.getComponent(i, j); k = si.getComponent(i, j); } V.fromBufferAttribute(p, i); by[k].push(from(k)); }
  const mid = by.map(l => { if (!l.length) return 1; l.sort((a, b) => a - b); return l[l.length >> 1]; }), hd = P[name.indexOf('head')], hip = P[name.indexOf('hips')], ramp = (v, a, b) => smooth(clamp((v - a) / (b - a), 0, 1));
  // quão solto o ponto em V é para o osso k
  const free = k => {
    const b = name[k], far = Math.hypot(V.x - hd.x, V.z - hd.z), hair = ramp(hd.y - V.y, 0.03, 0.43) * ramp(far, 0.05, 0.12);
    if (b === 'head') return hair + ramp(V.y - hd.y, 0.3, 0.6) * 0.35 + ramp(far, 0.2, 0.45) * 0.4 * (V.z < hd.z ? 1 : 0.5);
    if (ARM.test(b)) return /hand/.test(b) ? 0 : ramp(from(k) / Math.max(0.05, mid[k]), 1.8, 4) * 0.55;
    if (LEG.test(b)) return V.y > 0.18 && !/foot/.test(b) ? ramp(from(k) / Math.max(0.07, mid[k]), 1.5, 3.1) * ramp(hip.y + 0.02 - V.y, 0, 0.5) * 0.9 : 0;
    return b !== 'neck' && V.z < -0.02 ? ramp(from(k) / Math.max(0.09, mid[k]), 1.6, 2.4) * Math.max(0.3, hair) : 0;
  };
  for (let i = 0; i < n; i++) { V.fromBufferAttribute(p, i); for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > 0.01) { const k = si.getComponent(i, j); out[i * 2 + (TOP.has(name[k]) ? 0 : 1)] += w * clamp(free(k), 0, 1); } } }
  return out;
}
/** Duas molas: uma puxada pela cabeça, outra pelo quadril. */
export class Sway {
  constructor(ch) { this.ch = ch; const k = (ch.set || ANIMATIONS[ch.id])?.sway ?? 1; this.k = k; this.u = { swA: { value: new THREE.Vector3() }, swB: { value: new THREE.Vector3() }, swT: { value: 0 } }; this.s = [['head', 11, 0.3, 0.17, 'swA'], ['hips', 9.5, 0.34, 0.15, 'swB']].map(([b, w, z, lim, u]) => ({ b, w, z, lim, u, p: null, o: new THREE.Vector3(), v: new THREE.Vector3() })); }
  update(dt, A) {
    if (!this.k || dt <= 0) return; const r = this.ch.root, y = r.rotation.y, cs = Math.cos(y), sn = Math.sin(y), T = A.t; this.u.swT.value = T;
    for (const q of this.s) {
      const e = this.ch.bones[q.b]?.matrixWorld.elements; if (!e) continue; if (!q.p) q.p = new THREE.Vector3(e[12], e[13], e[14]); const dx = e[12] - q.p.x, dy = e[13] - q.p.y, dz = e[14] - q.p.z; q.p.set(e[12], e[13], e[14]); if (dx * dx + dy * dy + dz * dz > 9) { q.o.set(0, 0, 0); q.v.set(0, 0, 0); continue; }
      q.o.x -= dx; q.o.y -= dy; q.o.z -= dz; const wd = q.w * Math.sqrt(1 - q.z * q.z), E = Math.exp(-q.z * q.w * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt); for (const a of ['x', 'y', 'z']) { const o = q.o[a], v = q.v[a]; q.o[a] = E * (o * c + (v + q.z * q.w * o) / wd * s); q.v[a] = E * (v * c - (v * q.z * q.w + q.w * q.w * o) / wd * s); }
      const wind = 0.012, wx = q.o.x + Math.sin(T * 1.3) * wind, wz = q.o.z + Math.sin(T * 0.9 + 1) * wind, L = Math.hypot(wx, q.o.y, wz) || 1, lim = q.lim * this.k, f = Math.tanh(L * 0.6 / lim) * lim / L; const X = wx * f, Z = wz * f; this.u[q.u].value.set(X * cs - Z * sn, Math.max(-0.03, q.o.y * f), X * sn + Z * cs);
    }
  }
}
