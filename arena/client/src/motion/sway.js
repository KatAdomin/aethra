// Cabelo comprido, saia, manga larga e capa: o que sobra em volta do corpo fica para trás e balança.
// Ao carregar o modelo, cada ponto ganha um peso (quão solto ele é); na placa de vídeo, os pontos soltos seguem uma mola.
import * as THREE from '../../lib/three.module.min.js'; import { ANIMATIONS } from '../animations/index.js'; import { smooth, clamp } from './clip.js';

export const LOOSE = 'attribute vec2 loose;uniform vec3 swA,swB;uniform float swT;\n';
export const SWAY = '{vec3 q=swA*loose.x+swB*loose.y;float a=length(q);transformed+=q+(q.zxy*.22+vec3(.05,.02,.05)*a)*sin(swT*9.+position.y*11.+position.x*7.);}\n';
const TOP = new Set(['head', 'neck', 'chest', 'spine', 'upperArmL', 'upperArmR', 'lowerArmL', 'lowerArmR', 'handL', 'handR']), ARM = /Arm|hand/, LEG = /Leg|foot|hips/, V = new THREE.Vector3();
/** Peso de cada ponto: [preso à cabeça e ao tronco, preso ao quadril e às pernas], de 0 a 1. Mede quanto o ponto se afasta do osso, comparado com o corpo do próprio personagem. */
export function loosen(mesh) {
  const g = mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, S = mesh.skeleton.bones, n = p.count, out = new Float32Array(n * 2), own = new Uint8Array(n), dist = new Float32Array(n); mesh.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert(), P = S.map(b => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv)), name = S.map(b => b.name), kid = S.map(b => S.findIndex(c => c.parent === b && !/upper/.test(c.name) && c.name !== 'spine')), by = S.map(() => []);
  for (let i = 0; i < n; i++) {
    let k = 0, w = -1; for (let j = 0; j < 4; j++) if (sw.getComponent(i, j) > w) { w = sw.getComponent(i, j); k = si.getComponent(i, j); } own[i] = k; V.fromBufferAttribute(p, i); const a = P[k], b = kid[k] >= 0 ? P[kid[k]] : null; let d;
    if (b) { const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, t = clamp(((V.x - a.x) * ex + (V.y - a.y) * ey + (V.z - a.z) * ez) / (ex * ex + ey * ey + ez * ez || 1), 0, 1); d = Math.hypot(V.x - a.x - ex * t, V.y - a.y - ey * t, V.z - a.z - ez * t); } else d = Math.hypot(V.x - a.x, V.y - a.y, V.z - a.z);
    dist[i] = d; by[k].push(d);
  }
  const mid = by.map(l => { if (!l.length) return 1; l.sort((a, b) => a - b); return l[l.length >> 1]; }), hd = P[name.indexOf('head')], hip = P[name.indexOf('hips')], sole = 0.02;
  for (let i = 0; i < n; i++) {
    const k = own[i], b = name[k]; V.fromBufferAttribute(p, i); let w = 0; if (b === 'head' || b === 'neck') { const drop = hd.y - V.y, far = Math.hypot(V.x - hd.x, V.z - hd.z); w = smooth(clamp((drop + 0.01) / 0.42, 0, 1)) + smooth(clamp((V.y - hd.y - 0.3) / 0.3, 0, 1)) * 0.35 + smooth(clamp((far - 0.2) / 0.25, 0, 1)) * 0.4 * (V.z < hd.z ? 1 : 0.5); }
    else if (ARM.test(b)) { if (!/hand/.test(b)) w = smooth(clamp((dist[i] / Math.max(0.05, mid[k]) - 1.8) / 2.2, 0, 1)) * 0.55; }
    else if (LEG.test(b)) { if (V.y > 0.16 + sole && !/foot/.test(b)) { const out = dist[i] / Math.max(0.07, mid[k]); w = smooth(clamp((out - 1.5) / 1.6, 0, 1)) * smooth(clamp((hip.y + 0.02 - V.y) / 0.5, 0, 1)) * 0.9; } }
    else w = V.z < -0.02 ? smooth(clamp((dist[i] / Math.max(0.09, mid[k]) - 1.9) / 1.8, 0, 1)) * 0.8 : 0;
    out[i * 2 + (TOP.has(b) ? 0 : 1)] = clamp(w, 0, 1);
  }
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
