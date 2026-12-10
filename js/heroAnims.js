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
