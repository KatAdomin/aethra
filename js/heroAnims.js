// heroAnims.js — motor das animações feitas à mão para o modelo de teste (4.8).
//
// Cada animação é uma lista de POSES-CHAVE (content/heroClips.js). Uma pose diz, para cada osso, quanto ele gira em
// graus nos eixos do PERSONAGEM na pose de descanso (X = inclinar para frente/trás, Y = virar, Z = abrir para o lado):
//   X positivo leva o "para cima" do osso para a frente (tronco curva para frente; braço/perna pendurado vai para TRÁS);
//   Y positivo vira para a esquerda da personagem; Z positivo leva o osso para a esquerda dela.
// Os giros dos filhos seguem os dos pais (como num boneco articulado).
// Entre as poses o movimento passa por uma curva suave (Catmull-Rom) e cada trecho pode acelerar ('in'), frear ('out'),
// os dois ('io', padrão) ou ser linear ('lin'). Pontas do corpo (cabeça, antebraços, mãos) chegam um pouco depois do
// tronco — o "atraso" que dá peso ao golpe. O resultado vira um AnimationClip comum do three.js (30 quadros/s).
import * as THREE from './lib/three.module.min.js';

export const BONES = {
  hips: 'Hips', spine: 'Spine', chest: 'Spine1', upper: 'Spine2', neck: 'Neck', head: 'Head',
  lsh: 'LeftShoulder', larm: 'LeftArm', lfore: 'LeftForeArm', lhand: 'LeftHand',
  rsh: 'RightShoulder', rarm: 'RightArm', rfore: 'RightForeArm', rhand: 'RightHand',
  lthigh: 'LeftUpLeg', lshin: 'LeftLeg', lfoot: 'LeftFoot', ltoe: 'LeftToeBase',
  rthigh: 'RightUpLeg', rshin: 'RightLeg', rfoot: 'RightFoot', rtoe: 'RightToeBase',
};
// atraso (s) de cada ponta em relação ao tronco
const LAG = { neck: 0.012, head: 0.028, lsh: 0.008, rsh: 0.008, larm: 0.012, rarm: 0.012, lfore: 0.026, rfore: 0.026, lhand: 0.042, rhand: 0.042, ltoe: 0.02, rtoe: 0.02 };
const FPS = 30, D2R = Math.PI / 180;

const EASE = {
  lin: (u) => u,
  io: (u) => u * u * (3 - 2 * u),
  in: (u) => u * u * u,
  out: (u) => 1 - (1 - u) ** 3,
  snap: (u) => 1 - (1 - u) ** 5, // chega muito rápido e assenta (impacto)
};

// ---- utilidades para escrever poses
export const pose = (...parts) => { const o = {}; for (const p of parts) for (const k in p) o[k] = p[k]; return o; };
// espelha esquerda/direita (golpe do outro lado)
export function mirror(p) {
  const o = {};
  for (const k in p) {
    const v = p[k], m = k[0] === 'l' && BONES['r' + k.slice(1)] ? 'r' + k.slice(1) : k[0] === 'r' && k !== 'root' && BONES['l' + k.slice(1)] ? 'l' + k.slice(1) : k;
    o[m] = k === 'root' ? [-v[0], v[1], v[2]] : [v[0], -v[1], -v[2]];
  }
  return o;
}

// valor de um componente ao longo das poses-chave (Catmull-Rom com tempo não uniforme e suavização por trecho)
function sampleTrack(keys, loop, dur, t, get) {
  const n = keys.length;
  if (loop) { t = ((t % dur) + dur) % dur; }
  else t = Math.max(0, Math.min(dur, t));
  let i = 0; while (i < n - 1 && keys[i + 1].t <= t) i++;
  let k1 = keys[i], k2, span;
  if (i === n - 1) { if (!loop) return get(k1); k2 = keys[0]; span = dur - k1.t + k2.t; }
  else { k2 = keys[i + 1]; span = k2.t - k1.t; }
  if (span <= 1e-6) return get(k2);
  const e = EASE[k2.e || 'io'] || EASE.io, u = e((t - k1.t) / span);
  const k0 = i > 0 ? keys[i - 1] : loop ? keys[n - 1] : k1, k3 = (i + 2 < n) ? keys[i + 2] : loop ? keys[(i + 2) % n] : k2;
  const p0 = get(k0), p1 = get(k1), p2 = get(k2), p3 = get(k3);
  // tangentes suaves (limitadas para não "passar do ponto" demais)
  const t1 = (p2 - p0) * 0.5 * (k2.tight ?? 1), t2 = (p3 - p1) * 0.5 * (k2.tight ?? 1);
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * t1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * t2;
}

// Dados da pose de descanso do esqueleto (uma vez por modelo)
export function restInfo(scene) {
  scene.updateMatrixWorld(true);
  const bones = {}; scene.traverse((o) => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
  const hips = bones.Hips, arm = hips.parent; // a armação
  const armQ = arm.getWorldQuaternion(new THREE.Quaternion()).invert();
  const info = {};
  for (const [key, name] of Object.entries(BONES)) {
    const b = bones[name]; if (!b) continue;
    const w = armQ.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())); // em relação à armação
    info[key] = { name: b.name, local: b.quaternion.clone(), world: w, worldInv: w.clone().invert() };
  }
  info.root = { name: hips.name, pos: hips.position.clone() };
  return info;
}

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _d = new THREE.Quaternion();

// Hierarquia (para os ossos "absolutos": coxas sempre, e as mãos quando a animação pede — aí o giro vale no espaço do
// personagem, sem herdar o dos pais; assim os pés ficam firmes quando o quadril gira e a lâmina aponta exatamente
// para onde a pose manda).
const PARENT = { spine: 'hips', chest: 'spine', upper: 'chest', neck: 'upper', head: 'neck',
  lsh: 'upper', larm: 'lsh', lfore: 'larm', lhand: 'lfore', rsh: 'upper', rarm: 'rsh', rfore: 'rarm', rhand: 'rfore',
  lthigh: 'hips', lshin: 'lthigh', lfoot: 'lshin', ltoe: 'lfoot', rthigh: 'hips', rshin: 'rthigh', rfoot: 'rshin', rtoe: 'rfoot' };
const ORDER = Object.keys(BONES); // pais vêm antes dos filhos

// Constrói o AnimationClip a partir da definição. scale = unidades do arquivo por metro do jogo.
// upper = só da cintura para cima (para golpear andando: as pernas vêm da caminhada/corrida); o giro do quadril do
// golpe passa para a coluna, assim o tronco gira igual.
const LOWER = new Set(['hips', 'lthigh', 'lshin', 'lfoot', 'ltoe', 'rthigh', 'rshin', 'rfoot', 'rtoe']);
export function bakeClip(name, def, rest, scale, upper = false) {
  const dur = def.dur, loop = !!def.loop;
  const keys = def.keys.map(([t, p, e, extra]) => ({ t: t * dur, p, e, ...(extra || {}) }));
  const frames = Math.max(2, Math.round(dur * FPS) + (loop ? 0 : 1));
  const times = new Float32Array(frames); for (let f = 0; f < frames; f++) times[f] = Math.min(dur, f / FPS);
  const abs = new Set(def.abs ?? ['lthigh', 'rthigh']);
  const used = new Set(ORDER.filter((k) => rest[k] && keys.some((kk) => kk.p[k])));
  if (upper) { if (used.has('hips') && rest.spine) used.add('spine'); for (const k of LOWER) used.delete(k); }
  for (const k of ORDER) if (abs.has(k) && rest[k] && !(upper && LOWER.has(k))) { let p = PARENT[k]; while (p) { if (used.has(p)) { used.add(k); break; } p = PARENT[p]; } }
  const vals = {}; for (const k of used) vals[k] = new Float32Array(frames * 4);
  const world = {}, dq = new THREE.Quaternion(), lq = new THREE.Quaternion(), hipD = new THREE.Quaternion();
  for (const k of ORDER) world[k] = new THREE.Quaternion();
  for (let f = 0; f < frames; f++) {
    for (const k of ORDER) {
      if (!rest[k]) continue;
      const pw = PARENT[k] ? world[PARENT[k]] : null;
      const inKeys = (used.has(k) || (upper && k === 'hips')) && keys.some((kk) => kk.p[k]);
      if (inKeys) {
        const lag = def.noLag ? 0 : (LAG[k] || 0) * (def.lagMul ?? 1), t = times[f] - lag;
        const c = [0, 1, 2].map((i) => sampleTrack(keys, loop, dur, t, (kk) => (kk.p[k] ? kk.p[k][i] : 0)));
        _e.set(c[0] * D2R, c[1] * D2R, c[2] * D2R, 'YXZ'); dq.setFromEuler(_e);
      } else dq.identity();
      // giro local (o que o osso faz em relação ao pai)
      if (abs.has(k) && pw) lq.copy(pw).invert().multiply(dq); else lq.copy(dq);
      if (upper && k === 'hips') { hipD.copy(lq); world.hips.identity(); continue; }
      if (upper && k === 'spine') lq.premultiply(hipD); // o giro do quadril do golpe vai para a coluna
      world[k].copy(pw || _q.identity()).multiply(lq);
      if (used.has(k)) {
        const rb = rest[k];
        _d.copy(rb.local).multiply(_q.copy(rb.worldInv).multiply(lq).multiply(rb.world)).toArray(vals[k], f * 4);
      }
    }
  }
  const tracks = [];
  for (const k of used) {
    const v = vals[k];
    for (let f = 1; f < frames; f++) { let dot = 0; for (let i = 0; i < 4; i++) dot += v[f * 4 + i] * v[(f - 1) * 4 + i]; if (dot < 0) for (let i = 0; i < 4; i++) v[f * 4 + i] *= -1; }
    tracks.push(new THREE.QuaternionKeyframeTrack(rest[k].name + '.quaternion', times, v));
  }
  if (!upper && keys.some((k) => k.p.root)) {
    const v = new Float32Array(frames * 3), r0 = rest.root.pos;
    for (let f = 0; f < frames; f++) {
      const c = [0, 1, 2].map((i) => sampleTrack(keys, loop, dur, times[f], (k) => (k.p.root ? k.p.root[i] : 0)));
      // root: metros do jogo (x = esquerda da personagem, y = cima, z = frente)
      v[f * 3] = r0.x + c[0] * scale; v[f * 3 + 1] = r0.y + c[1] * scale; v[f * 3 + 2] = r0.z + c[2] * scale;
    }
    tracks.push(new THREE.VectorKeyframeTrack(rest.root.name + '.position', times, v));
  }
  const clip = new THREE.AnimationClip(name, dur, tracks);
  clip.userData = { def };
  return clip;
}

// Converte o progresso do golpe do jogo (0..1, com preparo até "w" e impacto até "s") no tempo da animação, para a
// lâmina chegar no alvo exatamente quando o jogo aplica o dano.
export function warpTime(prog, act, def) {
  const W = def.w ?? 0.3, S = def.s ?? 0.55, w = act?.windup ?? 0.3, s = act?.strike ?? 0.55;
  let u;
  if (prog <= w) u = (prog / Math.max(1e-3, w)) * W;
  else if (prog <= s) u = W + ((prog - w) / Math.max(1e-3, s - w)) * (S - W);
  else u = S + ((prog - s) / Math.max(1e-3, 1 - s)) * (1 - S);
  return Math.max(0, Math.min(1, u)) * def.dur;
}

// ---- IK de dois ossos: leva a mão esquerda até um ponto (cabo da arma de duas mãos)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qp = new THREE.Quaternion();
function rotateBoneWorld(bone, q) { // aplica giro de mundo q ao osso (mantendo os filhos presos)
  const parentQ = bone.parent.getWorldQuaternion(_qp);
  const worldQ = _qa.copy(parentQ).multiply(bone.quaternion);
  worldQ.premultiply(q);
  bone.quaternion.copy(parentQ.invert().multiply(worldQ));
  bone.updateMatrixWorld(true);
}
export function twoBoneIK(upper, lower, end, target, pole, weight = 1) {
  if (weight <= 0) return;
  upper.updateMatrixWorld(true);
  upper.getWorldPosition(_a); lower.getWorldPosition(_b); end.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c);
  _t.copy(target).sub(_a); let d = _t.length();
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), (l1 + l2) * 0.999);
  // 1) dobra o cotovelo para a distância certa
  const cur = _a.distanceTo(_c);
  const angNow = Math.acos(THREE.MathUtils.clamp(((l1 * l1 + l2 * l2 - cur * cur) / (2 * l1 * l2)), -1, 1));
  const angWant = Math.acos(THREE.MathUtils.clamp(((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)), -1, 1));
  _v1.copy(_a).sub(_b); _v2.copy(_c).sub(_b);
  const axis = new THREE.Vector3().crossVectors(_v1, _v2);
  if (axis.lengthSq() < 1e-8) { axis.copy(pole).sub(_b).cross(_v1); }
  axis.normalize();
  rotateBoneWorld(lower, _qb.setFromAxisAngle(axis, (angWant - angNow) * weight * -1));
  // 2) aponta o braço para o alvo
  end.getWorldPosition(_c);
  _v1.copy(_c).sub(_a).normalize(); _v2.copy(target).sub(_a).normalize();
  rotateBoneWorld(upper, _qb.setFromUnitVectors(_v1, _v1.clone().lerp(_v2, weight).normalize()));
}
// 4.10: peso do apoio da mão esquerda (lhIK) ao longo do golpe; lhIKWin = [começa, termina] (sobe/desce em 0.08)
export function ikWin(def, phase) {
  const w = def?.lhIKWin; if (!w) return 1; if (phase == null || phase < 0) return 0;
  const f = 0.08; return Math.max(0, Math.min(1, (phase - w[0]) / f + 1, (w[1] - phase) / f + 1));
}

// ---------------------------------------------------------------- 4.10: a arma não atravessa o corpo
// Corpo em cápsulas (tronco, cabeça, coxas, canelas) a partir dos ossos. Depois da animação, se o eixo da arma
// (do cabo à ponta) entra numa cápsula, o pulso gira o mínimo para tirar a arma de dentro (3 passadas).
const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _H = new THREE.Vector3(), _P = new THREE.Vector3(), _Q = new THREE.Vector3(),
  _n = new THREE.Vector3(), _ax = new THREE.Vector3(), _qr = new THREE.Quaternion(), _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3();
const CAPS = Array.from({ length: 12 }, () => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0 }));
// menor distância entre os segmentos p1-q1 e p2-q2; devolve [d, ponto no 1º, ponto no 2º]
function segSeg(p1, q1, p2, q2, o1, o2) {
  const d1 = _t1.copy(q1).sub(p1), d2 = _t2.copy(q2).sub(p2), r = _P.copy(p1).sub(p2);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r); let s, t;
  if (a < 1e-9 && e < 1e-9) { s = t = 0; } else if (a < 1e-9) { s = 0; t = Math.min(1, Math.max(0, f / e)); } else {
    const c = d1.dot(r); if (e < 1e-9) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else {
      const b = d1.dot(d2), den = a * e - b * b; s = den > 1e-9 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
      t = (b * s + f) / e; if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
    }
  }
  o1.copy(p1).addScaledVector(d1, s); o2.copy(p2).addScaledVector(d2, t); return o1.distanceTo(o2);
}
// 4.11: largura do corpo medida na malha de cada modelo (o masculino é mais largo): multiplica os raios das cápsulas.
// Valores de referência = heroína (as cápsulas foram ajustadas nela).
export const BODY_REF = { t: 0.132, h: 0.1636, l: 0.0828, s: 0.0737 };
export function bodyMeasure(mesh) {
  const sk = mesh?.skeleton; if (!sk) return null;
  const name = (b) => b.name.replace(/^mixamorig:?/, ''), byN = {}; for (const b of sk.bones) byN[name(b)] = b;
  if (!byN.Hips || !byN.Neck || !byN.Head) return null;
  mesh.updateMatrixWorld(true);
  const P = (n) => byN[n].getWorldPosition(new THREE.Vector3());
  const hips = P('Hips'), neck = P('Neck'), k = hips.distanceTo(neck) / 0.33;
  const head = P('Head'); head.add(head.clone().sub(neck).normalize().multiplyScalar(0.12 * k));
  const seg = (a, b) => (v) => { const ab = b.clone().sub(a), t = Math.min(1, Math.max(0, v.clone().sub(a).dot(ab) / ab.lengthSq())); return v.distanceTo(a.clone().addScaledVector(ab, t)); };
  const G = { t: [/^(Hips|Spine|Spine1|Spine2)$/, seg(hips, neck)], h: [/^Head/, (v) => v.distanceTo(head)],
    lL: [/^LeftUpLeg$/, seg(P('LeftUpLeg'), P('LeftLeg'))], lR: [/^RightUpLeg$/, seg(P('RightUpLeg'), P('RightLeg'))],
    sL: [/^LeftLeg$/, seg(P('LeftLeg'), P('LeftFoot'))], sR: [/^RightLeg$/, seg(P('RightLeg'), P('RightFoot'))] };
  const D = {}; for (const g in G) D[g] = [];
  const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, v = new THREE.Vector3();
  const step = Math.max(1, Math.floor(si.count / 6000));
  for (let i = 0; i < si.count; i += step) {
    let bi = si.getX(i), bw = sw.getX(i); for (const c of ['getY', 'getZ', 'getW']) if (sw[c](i) > bw) { bw = sw[c](i); bi = si[c](i); }
    const n = name(sk.bones[bi]);
    for (const gk in G) if (G[gk][0].test(n)) { mesh.getVertexPosition(i, v); mesh.localToWorld(v); D[gk].push(G[gk][1](v) / k); break; }
  }
  const pc = (a) => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[Math.floor(a.length * 0.85)]; };
  return { t: pc(D.t), h: pc(D.h), l: (pc(D.lL) + pc(D.lR)) / 2, s: (pc(D.sL) + pc(D.sR)) / 2 };
}
export const bodyMul = (m) => {
  if (!m || !BODY_REF.t) return null;
  const r = (x, y) => (x && y ? Math.min(1.6, Math.max(0.9, x / y)) : 1);
  return { t: r(m.t, BODY_REF.t), h: r(m.h, BODY_REF.h), l: r(m.l, BODY_REF.l), s: r(m.s, BODY_REF.s) };
};
export function bodyCaps(B, mul) {
  if (!B?.Hips || !B.Neck || !B.Head) return 0;
  const M = mul || { t: 1, h: 1, l: 1, s: 1 };
  const w = (bn, v) => bn.getWorldPosition(v);
  const hips = w(B.Hips, CAPS[0].a), neck = w(B.Neck, CAPS[0].b), k = hips.distanceTo(neck) / 0.33; CAPS[0].r = 0.105 * k * M.t;
  const head = w(B.Head, CAPS[1].a); _n.copy(head).sub(neck).normalize(); head.addScaledVector(_n, 0.12 * k); CAPS[1].b.copy(head); CAPS[1].r = 0.165 * k * M.h;
  let i = 2;
  // lados do peito/quadril (o tronco é mais largo do que fundo)
  if (B.Spine2 && B.LeftArm && B.RightArm && B.LeftUpLeg && B.RightUpLeg) {
    for (const [ul, ar] of [[B.LeftUpLeg, B.LeftArm], [B.RightUpLeg, B.RightArm]]) {
      w(ul, _P); CAPS[i].a.copy(hips).lerp(_P, 0.55); w(ar, _Q); w(B.Spine2, CAPS[i].b).lerp(_Q, 0.4); CAPS[i].r = 0.085 * k * M.t; i++;
    }
  }
  for (const [u, l, r] of [['LeftUpLeg', 'LeftLeg', 0.09], ['RightUpLeg', 'RightLeg', 0.09], ['LeftLeg', 'LeftFoot', 0.065], ['RightLeg', 'RightFoot', 0.065]]) {
    if (!B[u] || !B[l]) continue; w(B[u], CAPS[i].a); w(B[l], CAPS[i].b); CAPS[i].r = r * k * (r > 0.08 ? M.l : M.s); i++;
  }
  // pés (golpes pesados que terminam no chão passavam pelo pé)
  for (const [f, t] of [['LeftFoot', 'LeftToeBase'], ['RightFoot', 'RightToeBase']]) {
    if (!B[f] || !B[t]) continue; w(B[f], CAPS[i].a); w(B[t], CAPS[i].b); CAPS[i].b.sub(CAPS[i].a).multiplyScalar(1.6).add(CAPS[i].a); CAPS[i].r = 0.055 * k * M.s; i++;
  }
  return i;
}
// holder = suporte da arma na mão (eixo Y da arma); y0/y1 = de onde até onde a arma vai nesse eixo; hand = osso da mão
export function keepOutOfBody(B, nCaps, holder, hand, y0, y1, thick = 0.03, weight = 1) {
  if (!nCaps || !holder || !hand || weight <= 0) return 0;
  let moved = 0;
  for (let it = 0; it < 4; it++) {
    hand.updateMatrixWorld(true);
    holder.localToWorld(_A.set(0, y0, 0)); holder.localToWorld(_B.set(0, y1, 0)); hand.getWorldPosition(_H);
    let worst = 0, wc = null;
    for (let c = 0; c < nCaps; c++) {
      const C = CAPS[c];
      // a mão já está dentro da cápsula (mão na cintura, no peito): não força
      if (segSeg(_H, _H, C.a, C.b, _P, _Q) < C.r) continue;
      const d = segSeg(_A, _B, C.a, C.b, _P, _Q), pen = C.r + thick - d;
      if (pen > worst) { worst = pen; wc = c; _n.copy(_P).sub(_Q); if (_n.lengthSq() < 1e-10) _n.set(0, 1, 0); _n.normalize(); _ax.copy(_P); }
    }
    if (!wc && wc !== 0) break;
    // gira em volta da mão: o ponto que entrou sai pela normal
    const arm = _P.copy(_ax).sub(_H), L = arm.length(); if (L < 0.05) break;
    const axis = _Q.copy(arm).cross(_n); if (axis.lengthSq() < 1e-10) break; axis.normalize();
    const ang = Math.min(0.9, (worst / L) * 1.15) * weight;
    _qr.setFromAxisAngle(axis, ang);
    const parentQ = hand.parent.getWorldQuaternion(new THREE.Quaternion());
    const worldQ = parentQ.clone().multiply(hand.quaternion).premultiply(_qr);
    hand.quaternion.copy(parentQ.invert().multiply(worldQ));
    moved += ang;
  }
  if (moved) hand.updateMatrixWorld(true);
  return moved;
}
// extensão da arma no eixo Y do suporte da mão: [de, até, espessura] (calculada uma vez por arma)
export function weaponSpan(holder, mesh) {
  if (!mesh) return null;
  if (mesh.userData.span) return mesh.userData.span;
  holder.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(holder.matrixWorld).invert(), box = new THREE.Box3(), v = new THREE.Vector3();
  mesh.updateMatrixWorld(true);
  mesh.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    const p = o.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m));
  });
  if (box.isEmpty()) return null;
  const sx = box.max.x - box.min.x, sz = box.max.z - box.min.z;
  // escala do suporte (a mão desfaz a escala do arquivo): converte para metros do mundo
  const k = new THREE.Vector3().setFromMatrixScale(holder.matrixWorld).y;
  const span = [box.min.y, box.max.y, Math.min(0.08, Math.max(0.02, Math.min(sx, sz) * 0.5 * k)), (box.max.y - box.min.y) * k];
  mesh.userData.span = span; return span;
}
