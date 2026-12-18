// cape.js — Física da capa (laboratório de movimentação).
//
// A malha da capa (~10 mil pontos) é deformada por uma "malha de controle" grossa (~300 partículas) simulada por
// Verlet + restrições de distância (PBD). Cada partícula funciona como um osso: a capa vira uma SkinnedMesh comum,
// e a placa de vídeo faz a deformação (leve no celular).
//
// Não é 100% realista, de propósito:
//  • a gola fica presa ao peito; logo abaixo, a capa é puxada de leve para a forma original (pende bonita, sem amassar);
//  • cada partícula tem uma distância máxima da posição de descanso (não estica nem voa longe demais);
//  • o ar empurra o tecido de frente para trás (a capa sobe quando o personagem corre).
// Para não atravessar o corpo: cápsulas presas aos ossos (tronco, quadril, coxas, canelas, braços, cabeça),
// medidas da própria malha do personagem, e um plano atrás do tronco que a parte de trás da capa não cruza.
import * as THREE from '../lib/three.module.min.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _rb = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);

// --- Malha do personagem: cápsulas de colisão medidas nos pontos do próprio corpo
const CAPS = [
  // [osso A, osso B, nome, encolhe] — encolhe < 1 deixa a cápsula um pouco mais fina que o corpo medido
  ['Hips', 'Spine1', 'barriga', 1.0],
  ['Spine1', 'Spine2', 'peito', 1.0],
  ['Neck', 'Head', 'pescoço', 0.9],
  ['LeftUpLeg', 'LeftLeg', 'coxa E', 1.0],
  ['RightUpLeg', 'RightLeg', 'coxa D', 1.0],
  ['LeftLeg', 'LeftFoot', 'canela E', 1.0],
  ['RightLeg', 'RightFoot', 'canela D', 1.0],
  ['LeftFoot', 'LeftToeBase', 'pé E', 0.9],
  ['RightFoot', 'RightToeBase', 'pé D', 0.9],
  ['LeftArm', 'LeftForeArm', 'braço E', 1.0],
  ['RightArm', 'RightForeArm', 'braço D', 1.0],
  ['LeftForeArm', 'LeftHand', 'antebraço E', 1.0],
  ['RightForeArm', 'RightHand', 'antebraço D', 1.0],
  ['LeftShoulder', 'LeftArm', 'ombro E', 1.0],
  ['RightShoulder', 'RightArm', 'ombro D', 1.0],
  ['LeftHand', 'LeftHandMiddle3', 'mão E', 1.0],
  ['RightHand', 'RightHandMiddle3', 'mão D', 1.0],
  ['LeftUpLeg', 'RightUpLeg', 'quadril', 1.0],
];
const comp = (at, i, k) => (k === 0 ? at.getX(i) : k === 1 ? at.getY(i) : k === 2 ? at.getZ(i) : at.getW(i));
const boneBy = (skel, n) => skel.bones.find((b) => b.name.replace(/^mixamorig:?/, '') === n);

function segDist(p, a, b) {
  _a.subVectors(b, a); const L2 = _a.lengthSq();
  const t = L2 > 1e-9 ? THREE.MathUtils.clamp(_b.subVectors(p, a).dot(_a) / L2, 0, 1) : 0;
  return { d: _w.copy(a).addScaledVector(_a, t).distanceTo(p), t };
}

// Mede as cápsulas na pose de descanso (bind) usando os pontos que cada osso mais move.
export function measureBody(skinned) {
  const skel = skinned.skeleton, g = skinned.geometry;
  const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const bindW = skel.boneInverses.map((m) => new THREE.Matrix4().copy(m).invert()); // osso → espaço da malha (bind)
  const bindPos = (b) => new THREE.Vector3().setFromMatrixPosition(bindW[skel.bones.indexOf(b)]);
  const out = [];
  for (const [na, nb, label, shrink] of CAPS) {
    const A = boneBy(skel, na), B = boneBy(skel, nb); if (!A || !B) continue;
    const ia = skel.bones.indexOf(A), pa = bindPos(A), pb = bindPos(B);
    // a mão: o último osso do dedo fica no meio do dedo; estica a cápsula até a ponta
    if (/mão/.test(label)) pb.sub(pa).multiplyScalar(1.5).add(pa);
    const ds = [];
    for (let i = 0; i < pos.count; i++) {
      let best = 0, bw = 0;
      for (let k = 0; k < 4; k++) { const w = comp(sw, i, k); if (w > bw) { bw = w; best = comp(si, i, k); } }
      if (best !== ia || bw < 0.5) continue;
      _v.fromBufferAttribute(pos, i); const r = segDist(_v, pa, pb);
      if (r.t > 0.02 && r.t < 0.98) ds.push(r.d);
    }
    if (ds.length < 8) continue;
    ds.sort((x, y) => x - y);
    // o tronco é mais largo que fundo: usa um percentil baixo (a profundidade), os membros usam um mais alto
    const isTrunk = /barriga|peito/.test(label);
    const r = ds[Math.floor(ds.length * (isTrunk ? 0.35 : 0.85))] * shrink;
    out.push({ A, B, r, label, ext: /mão/.test(label) ? 1.5 : 1, a: new THREE.Vector3(), b: new THREE.Vector3(), ra: pa, rb: pb });
  }
  return out;
}

// remove os triângulos com algum ponto à frente de zMax e acima de yMin; descarta pontos que sobrarem soltos
function cutFront(geo, zMax, yMin, cx, halfW) {
  const pos = geo.attributes.position, idx = geo.index.array, keep = [];
  const bad = (i) => pos.getZ(i) > zMax && pos.getY(i) > yMin && Math.abs(pos.getX(i) - cx) < halfW;
  for (let t = 0; t < idx.length; t += 3) if (!bad(idx[t]) && !bad(idx[t + 1]) && !bad(idx[t + 2])) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  const map = new Int32Array(pos.count).fill(-1); let n = 0;
  for (const i of keep) if (map[i] < 0) map[i] = n++;
  for (const name in geo.attributes) {
    // (o atributo pode ser intercalado: lê pelo get*, não pelo array cru)
    const a = geo.attributes[name], k = a.itemSize, out = new Float32Array(n * k);
    for (let i = 0; i < pos.count; i++) if (map[i] >= 0) for (let j = 0; j < k; j++) out[map[i] * k + j] = comp(a, i, j);
    geo.setAttribute(name, new THREE.BufferAttribute(out, k));
  }
  geo.setIndex(keep.map((i) => map[i]));
}

// --- Capa
export class Cape {
  // capeSrc: Object3D carregado do .glb da capa; char: { root, skinned, bones } do personagem
  constructor(capeSrc, char, opts = {}) {
    this.char = char;
    this.opts = Object.assign({ stiffness: 1, wind: 0.35, cell: 0.075 }, opts);
    this.body = measureBody(char.skinned);
    const skel = char.skinned.skeleton;
    this.chest = boneBy(skel, 'Spine2');
    this.hips = boneBy(skel, 'Hips');
    this.neck = boneBy(skel, 'Neck');
    const iChest = skel.bones.indexOf(this.chest);
    this.chestBindInv = skel.boneInverses[iChest].clone(); // espaço da malha → osso
    this._build(capeSrc);
  }

  // Coloca a capa nas costas, na pose de descanso do personagem (tudo no espaço da malha do personagem).
  _fit(geo) {
    const skel = this.char.skinned.skeleton;
    const bw = (n) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(skel.boneInverses[skel.bones.indexOf(boneBy(skel, n))]).invert());
    const neck = bw('Neck'), sl = bw('LeftArm'), sr = bw('RightArm'), hips = bw('Hips');
    const shoulderW = sl.distanceTo(sr);
    // A capa do arquivo veste alguém virado para -Z: gira 180° para o personagem (virado para +Z)
    geo.rotateY(Math.PI);
    geo.computeBoundingBox();
    const bb = geo.boundingBox, H = bb.max.y - bb.min.y;
    // centro da gola: pontos do topo
    const pos = geo.attributes.position; let cx = 0, cz = 0, n = 0, zmax = -1e9;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y > bb.max.y - H * 0.05) { cx += pos.getX(i); cz += pos.getZ(i); n++; zmax = Math.max(zmax, pos.getZ(i)); } }
    cx /= n; cz /= n;
    // altura: a gola na base do pescoço, a barra perto do tornozelo
    const top = neck.y + 0.03, bottom = 0.14;
    const s = (top - bottom) / H;
    // largura: a gola do arquivo é mais larga que os ombros deste corpo; aperta um pouco nos lados
    const sx = s * (this.opts.widthMul ?? THREE.MathUtils.clamp((shoulderW * 1.55) / ((bb.max.x - bb.min.x) * s * 0.62), 0.7, 1.15));
    geo.translate(-cx, -bb.max.y, -cz);
    geo.scale(sx, s, s * 0.95);
    geo.translate(neck.x, top, neck.z - 0.035);
    geo.computeBoundingBox();
    // tira a tira da gola que passa na frente do peito: a capa fica presa só no pescoço e nos ombros
    // (aquela tira cortava o peito em qualquer corpo diferente do original)
    cutFront(geo, neck.z + 0.025, top - (top - bottom) * 0.4, neck.x, this.opts.cutW ?? 0.14);
    this.restTop = top; this.restBottom = bottom; this.hipsRest = hips; this.neckRest = neck;
  }

  // Afasta a capa do corpo na pose de descanso: nada de ombro ou peito aparecendo através do tecido.
  // Mede pelos pontos da malha do corpo (com a normal) e pelas cápsulas de colisão; o empurrão é suavizado
  // por regiões (as duas faces do tecido andam juntas) e depois corrigido ponto a ponto.
  _fitBody(geo) {
    const body = this.char.skinned, bg = body.geometry, bp = bg.attributes.position, bn = bg.attributes.normal;
    const pos = geo.attributes.position, N = pos.count, M0 = 0.018, useMesh = false;
    const cell = 0.05, H = new Map(), key = (x, y, z) => Math.floor(x / cell) + ',' + Math.floor(y / cell) + ',' + Math.floor(z / cell);
    for (let i = 0; i < bp.count; i++) { const k = key(bp.getX(i), bp.getY(i), bp.getZ(i)); let L = H.get(k); if (!L) H.set(k, L = []); L.push(i); }
    const need = (x, y, z, out) => {
      out.set(0, 0, 0);
      // malha do corpo: ponto mais perto e a normal dele (só perto do tronco, onde a normal é confiável)
      let best = -1, bd = 1e9; const gx = Math.floor(x / cell), gy = Math.floor(y / cell), gz = Math.floor(z / cell);
      if (useMesh) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        const L = H.get((gx + a) + ',' + (gy + b) + ',' + (gz + c)); if (!L) continue;
        for (const j of L) { const dx = x - bp.getX(j), dy = y - bp.getY(j), dz = z - bp.getZ(j), d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = j; } }
      }
      if (best >= 0) {
        const nx = bn.getX(best), ny = bn.getY(best), nz = bn.getZ(best);
        const s = (x - bp.getX(best)) * nx + (y - bp.getY(best)) * ny + (z - bp.getZ(best)) * nz;
        if (s < M0) out.set(nx, ny, nz).multiplyScalar(M0 - s);
      }
      // cápsulas (as mesmas da colisão durante o jogo)
      // (braços ficam de fora: na pose de descanso eles estão abertos em "A"; parado/andando ficam mais baixos)
      for (const c of this.body) {
        if (/antebraço|mão/.test(c.label)) continue;
        _v.set(x + out.x, y + out.y, z + out.z);
        const rb = /braço/.test(c.label) ? _rb.lerpVectors(c.ra, c.rb, 0.35) : c.rb; // só o alto do braço (o ombro)
        const r = segDist(_v, c.ra, rb), R = c.r + 0.03;
        if (r.d < R && r.d > 1e-5) out.add(_v.sub(_w).multiplyScalar((R - r.d) / r.d));
      }
      return out;
    };
    // 1) por região (células): o maior empurrão de cada uma
    const cl = new Map(), cid = new Int32Array(N), disp = [];
    const tmp = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const k = key(pos.getX(i), pos.getY(i), pos.getZ(i)); let id = cl.get(k);
      if (id === undefined) { id = disp.length; cl.set(k, id); disp.push(new THREE.Vector3()); }
      cid[i] = id;
      need(pos.getX(i), pos.getY(i), pos.getZ(i), tmp);
      if (tmp.lengthSq() > disp[id].lengthSq()) disp[id].copy(tmp);
    }
    // 2) suaviza entre regiões vizinhas (sem diminuir o necessário)
    const keys = [...cl.keys()].map((k) => k.split(',').map(Number));
    for (let it = 0; it < 3; it++) {
      const nd = disp.map((d) => d.clone());
      keys.forEach(([a, b, c], id) => {
        const acc = new THREE.Vector3(); let n = 0;
        for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
          const j = cl.get((a + x) + ',' + (b + y) + ',' + (c + z)); if (j === undefined) continue; acc.add(disp[j]); n++;
        }
        acc.divideScalar(n);
        if (acc.lengthSq() > nd[id].lengthSq()) nd[id].copy(acc);
      });
      nd.forEach((d, i) => disp[i].copy(d));
    }
    // 3) move cada ponto com a sua região e corrige o que ainda sobrar
    for (let i = 0; i < N; i++) {
      const d = disp[cid[i]];
      let x = pos.getX(i) + d.x, y = pos.getY(i) + d.y, z = pos.getZ(i) + d.z;
      need(x, y, z, tmp); x += tmp.x; y += tmp.y; z += tmp.z;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeBoundingBox();
  }

  _build(capeSrc) {
    let src = null; capeSrc.traverse((o) => { if (o.isMesh && !src) src = o; });
    capeSrc.updateMatrixWorld(true);
    const geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld);
    this._fit(geo);
    this._fitBody(geo);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const pos = geo.attributes.position, nor = geo.attributes.normal, N = pos.count;
    const cell = this.opts.cell;

    // 1) agrupa os pontos em células → partículas
    const key = new Map(), cl = new Int32Array(N);
    const P = []; // {x,y,z,n,nx,ny,nz}
    for (let i = 0; i < N; i++) {
      const k = Math.floor(pos.getX(i) / cell) + ',' + Math.floor(pos.getY(i) / cell) + ',' + Math.floor(pos.getZ(i) / cell);
      let id = key.get(k);
      if (id === undefined) { id = P.length; key.set(k, id); P.push({ x: 0, y: 0, z: 0, n: 0, nx: 0, ny: 0, nz: 0 }); }
      const p = P[id]; p.x += pos.getX(i); p.y += pos.getY(i); p.z += pos.getZ(i); p.n++;
      p.nx += nor.getX(i); p.ny += nor.getY(i); p.nz += nor.getZ(i);
      cl[i] = id;
    }
    // 2) ligações: arestas dos triângulos que cruzam de uma célula para outra
    const idx = geo.index ? geo.index.array : null, T = idx ? idx.length : N;
    const edge = new Set(), nb = P.map(() => new Set());
    const addE = (a, b) => { if (a === b) return; const k = a < b ? a * 100000 + b : b * 100000 + a; if (!edge.has(k)) { edge.add(k); nb[a].add(b); nb[b].add(a); } };
    for (let t = 0; t < T; t += 3) {
      const a = cl[idx ? idx[t] : t], b = cl[idx ? idx[t + 1] : t + 1], c = cl[idx ? idx[t + 2] : t + 2];
      addE(a, b); addE(b, c); addE(c, a);
    }
    const M = P.length;
    this.n = M;
    const rest = this.rest = new Float32Array(M * 3);
    const restN = this.restN = new Float32Array(M * 3);
    P.forEach((p, i) => {
      rest[i * 3] = p.x / p.n; rest[i * 3 + 1] = p.y / p.n; rest[i * 3 + 2] = p.z / p.n;
      _v.set(p.nx, p.ny, p.nz); if (_v.lengthSq() < 1e-8) _v.set(0, 0, -1); _v.normalize();
      restN[i * 3] = _v.x; restN[i * 3 + 1] = _v.y; restN[i * 3 + 2] = _v.z;
    });
    const rp = (i) => _a.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
    // ligações de 2º anel (resistência a dobrar)
    const cons = [], bend = [];
    for (const k of edge) { const a = Math.floor(k / 100000), b = k % 100000; cons.push(a, b, rp(a).distanceTo(_b.set(rest[b * 3], rest[b * 3 + 1], rest[b * 3 + 2]))); }
    const seen = new Set();
    for (let i = 0; i < M; i++) for (const j of nb[i]) for (const k of nb[j]) {
      if (k <= i || nb[i].has(k)) continue; const kk = i * 100000 + k; if (seen.has(kk)) continue; seen.add(kk);
      bend.push(i, k, rp(i).distanceTo(_b.set(rest[k * 3], rest[k * 3 + 1], rest[k * 3 + 2])));
    }
    this.cons = new Float32Array(cons); this.bend = new Float32Array(bend);
    // vizinhança para achar a rotação de cada partícula (1º anel; se for pouco, inclui o 2º)
    this.nbr = P.map((_, i) => { const s = new Set(nb[i]); if (s.size < 3) for (const j of nb[i]) for (const k of nb[j]) if (k !== i) s.add(k); return Int32Array.from(s); });

    // 3) quanto cada partícula é presa / puxada: depende da distância até a gola
    const top = this.restTop, len = top - this.restBottom;
    this.inv = new Float32Array(M);    // 0 = presa
    this.pull = new Float32Array(M);   // puxão para a forma original (por passo)
    this.maxD = new Float32Array(M);   // distância máxima da forma original
    this.depth = new Float32Array(M);  // 0 na gola, 1 na barra
    this.back = new Uint8Array(M);     // fica atrás do tronco (não cruza o plano das costas)
    for (let i = 0; i < M; i++) {
      const d = THREE.MathUtils.clamp((top - rest[i * 3 + 1]) / len, 0, 1);
      this.depth[i] = d;
      const hx = rest[i * 3] - this.neckRest.x, hz = rest[i * 3 + 2] - this.neckRest.z;
      // presa: só a gola em volta do pescoço; o alto dos ombros fica livre (bem puxado) para desviar dos ombros
      this.inv[i] = d < 0.05 && Math.hypot(hx, hz) < 0.13 ? 0 : 1;
      // nos lados (por cima dos braços) puxa menos: o tecido cai pelo peso em vez de ficar armado como na pose em "A"
      const side = THREE.MathUtils.smoothstep(Math.abs(hx), 0.1, 0.24);
      this.pull[i] = (0.25 * Math.pow(1 - d, 3)) * (1 - 0.8 * side) + 0.004;
      this.maxD[i] = 0.02 + d * len * 0.95 + side * 0.12;
      this.back[i] = rest[i * 3 + 2] < this.hipsRest.z - 0.04 ? 1 : 0;
    }

    // 4) cada ponto da malha segue até 4 partículas próximas (pesos suaves) → SkinnedMesh
    const grid = new Map();
    for (let i = 0; i < M; i++) {
      const k = Math.floor(rest[i * 3] / cell) + ',' + Math.floor(rest[i * 3 + 1] / cell) + ',' + Math.floor(rest[i * 3 + 2] / cell);
      if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
    }
    const skI = new Uint16Array(N * 4), skW = new Float32Array(N * 4);
    const best = [], R = cell * 1.1;
    for (let v = 0; v < N; v++) {
      const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      const gx = Math.floor(x / cell), gy = Math.floor(y / cell), gz = Math.floor(z / cell);
      best.length = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        const L = grid.get((gx + a) + ',' + (gy + b) + ',' + (gz + c)); if (!L) continue;
        for (const i of L) { const dx = rest[i * 3] - x, dy = rest[i * 3 + 1] - y, dz = rest[i * 3 + 2] - z; best.push([dx * dx + dy * dy + dz * dz, i]); }
      }
      // a partícula da própria célula sempre entra (garante que ninguém fica sem osso)
      if (!best.some((e) => e[1] === cl[v])) best.push([0, cl[v]]);
      best.sort((p, q) => p[0] - q[0]);
      let tw = 0;
      for (let k = 0; k < 4 && k < best.length; k++) {
        const w = Math.exp(-best[k][0] / (R * R * 0.35)) + (k === 0 ? 1e-3 : 0);
        skI[v * 4 + k] = best[k][1]; skW[v * 4 + k] = w; tw += w;
      }
      for (let k = 0; k < 4; k++) skW[v * 4 + k] /= tw;
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skI, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skW, 4));

    // ossos: um por partícula (posição e rotação vêm da simulação)
    const bones = [], inverses = [];
    for (let i = 0; i < M; i++) {
      const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; bones.push(b);
      inverses.push(new THREE.Matrix4().makeTranslation(-rest[i * 3], -rest[i * 3 + 1], -rest[i * 3 + 2]));
    }
    this.skeleton = new THREE.Skeleton(bones, inverses);
    const mat = src.material.clone(); mat.side = THREE.DoubleSide;
    if (mat.metalnessMap) mat.metalness = 1;
    this.mesh = new THREE.SkinnedMesh(geo, mat);
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.mesh.bind(this.skeleton, new THREE.Matrix4());
    this.mesh.matrixAutoUpdate = false; this.mesh.matrix.identity();

    // estado da simulação
    this.x = new Float32Array(M * 3); this.px = new Float32Array(M * 3);
    this.tg = new Float32Array(M * 3);  // alvo (forma original presa ao peito)
    this.q = Array.from({ length: M }, () => new THREE.Quaternion());
    this.nrm = new Float32Array(M * 3);
    this.debug = null;
    this.reset();
  }

  // matriz: espaço da malha do personagem (pose de descanso) → mundo, seguindo o peito
  _chestXf(out) {
    return out.multiplyMatrices(this.chest.matrixWorld, this.chestBindInv);
  }
  _targets() {
    const m = this._chestXf(_m), e = m.elements, r = this.rest, t = this.tg;
    for (let i = 0; i < this.n; i++) {
      const x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2];
      t[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
      t[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      t[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    return m;
  }
  reset() {
    this.char.root.updateMatrixWorld(true);
    this._targets();
    this.x.set(this.tg); this.px.set(this.tg);
    const m = this._chestXf(_m); _q.setFromRotationMatrix(_m.extractRotation(m));
    for (const q of this.q) q.copy(_q);
    this._acc = 0;
  }

  _updateBody() {
    for (const c of this.body) {
      c.a.setFromMatrixPosition(c.A.matrixWorld); c.b.setFromMatrixPosition(c.B.matrixWorld);
      if (c.ext !== 1) c.b.sub(c.a).multiplyScalar(c.ext).add(c.a);
    }
  }

  // dt em segundos; groundAt(x, z, y) devolve a altura do chão sob o ponto; wind: vetor do vento do mundo
  update(dt, groundAt) {
    this._acc = Math.min(this._acc + dt, 1 / 20);
    const H = 1 / 120;
    let steps = 0;
    this._updateBody();
    // se o personagem "teleportou" (renasceu), recomeça
    this._targets();
    if (Math.abs(this.tg[1] - this.x[1]) > 3 || Math.abs(this.tg[0] - this.x[0]) > 3 || Math.abs(this.tg[2] - this.x[2]) > 3) this.reset();
    const prevT = this._prevT || (this._prevT = new Float32Array(this.tg));
    const t1 = new Float32Array(this.tg);
    while (this._acc >= H) {
      this._acc -= H; steps++;
      // os alvos andam aos poucos entre um quadro e outro (subpassos suaves)
      const f = Math.min(1, steps * H / Math.max(dt, H));
      for (let i = 0; i < this.tg.length; i++) this.tg[i] = prevT[i] + (t1[i] - prevT[i]) * f;
      this._step(H, groundAt);
    }
    this._prevT.set(t1); this.tg.set(t1);
    this._orient();
    this._writeBones();
  }

  _step(h, groundAt) {
    const x = this.x, px = this.px, tg = this.tg, inv = this.inv, n = this.n, o = this.opts;
    const g = -9.8 * h * h, damp = 0.988;
    const time = (this._t = (this._t || 0) + h);
    const wind = o.wind;
    // 1) movimento livre (Verlet) + ar
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      if (!inv[i]) { px[k] = x[k]; px[k + 1] = x[k + 1]; px[k + 2] = x[k + 2]; x[k] = tg[k]; x[k + 1] = tg[k + 1]; x[k + 2] = tg[k + 2]; continue; }
      let vx = (x[k] - px[k]) * damp, vy = (x[k + 1] - px[k + 1]) * damp, vz = (x[k + 2] - px[k + 2]) * damp;
      // ar: freia o movimento na direção da normal do tecido (o tecido "pega vento" quando anda de frente)
      const nx = this.nrm[k], ny = this.nrm[k + 1], nz = this.nrm[k + 2];
      // vento leve que oscila (deixa a capa viva mesmo parada)
      const d = this.depth[i];
      const wx = wind * 0.5 * Math.sin(time * 1.3 + d * 2) * h, wz = -wind * (0.6 + 0.4 * Math.sin(time * 2.1 + d * 3 + i * 0.05)) * h;
      const rvx = vx - wx, rvy = vy, rvz = vz - wz;
      const dn = (rvx * nx + rvy * ny + rvz * nz) * 0.09 * (0.3 + d);
      vx -= dn * nx; vy -= dn * ny; vz -= dn * nz;
      px[k] = x[k]; px[k + 1] = x[k + 1]; px[k + 2] = x[k + 2];
      x[k] += vx; x[k + 1] += vy + g; x[k + 2] += vz;
    }
    // 2) restrições
    const C = this.cons, B = this.bend, S = this.opts.stiffness;
    for (let it = 0; it < 4; it++) {
      this._dist(C, 1.0, 0.55);
      this._dist(B, 0.18 * S, 0.12 * S);
      // forma original (puxão leve) e distância máxima dela
      for (let i = 0; i < n; i++) {
        if (!inv[i]) continue;
        const k = i * 3;
        let dx = tg[k] - x[k], dy = tg[k + 1] - x[k + 1], dz = tg[k + 2] - x[k + 2];
        const p = this.pull[i] * S * 0.5;
        x[k] += dx * p; x[k + 1] += dy * p; x[k + 2] += dz * p;
        dx -= dx * p; dy -= dy * p; dz -= dz * p;
        const L = Math.sqrt(dx * dx + dy * dy + dz * dz), m = this.maxD[i];
        if (L > m) { const s = (L - m) / L; x[k] += dx * s; x[k + 1] += dy * s; x[k + 2] += dz * s; }
      }
      if (it % 2 === 1) this._collide(groundAt);
    }
    this._collide(groundAt);
  }

  _dist(C, kStretch, kCompress) {
    const x = this.x, inv = this.inv;
    for (let c = 0; c < C.length; c += 3) {
      const a = C[c] * 3, b = C[c + 1] * 3, r = C[c + 2];
      const wa = inv[C[c]], wb = inv[C[c + 1]], w = wa + wb; if (!w) continue;
      const dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2];
      const L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      const diff = (L - r) / L * (L > r ? kStretch : kCompress) / w;
      x[a] += dx * diff * wa; x[a + 1] += dy * diff * wa; x[a + 2] += dz * diff * wa;
      x[b] -= dx * diff * wb; x[b + 1] -= dy * diff * wb; x[b + 2] -= dz * diff * wb;
    }
  }

  _collide(groundAt) {
    const x = this.x, inv = this.inv, n = this.n, margin = 0.035;
    // plano das costas: frente do personagem a partir do quadril e do peito
    const root = this.char.root;
    const fw = _v.set(0, 0, 1).applyQuaternion(root.quaternion); fw.y = 0; fw.normalize();
    const hp = _b.setFromMatrixPosition(this.hips.matrixWorld);
    const planeD = fw.x * hp.x + fw.z * hp.z + 0.02;
    for (let i = 0; i < n; i++) {
      if (!inv[i]) continue;
      const k = i * 3;
      let px = x[k], py = x[k + 1], pz = x[k + 2];
      // não passa para a frente do corpo (só a parte de trás da capa, abaixo dos ombros)
      if (this.back[i] && this.depth[i] > 0.12) {
        const s = fw.x * px + fw.z * pz - planeD;
        if (s > 0) { px -= fw.x * s; pz -= fw.z * s; }
      }
      // cápsulas do corpo
      for (const c of this.body) {
        const ax = c.a.x, ay = c.a.y, az = c.a.z, bx = c.b.x - ax, by = c.b.y - ay, bz = c.b.z - az;
        const L2 = bx * bx + by * by + bz * bz;
        let t = L2 > 1e-9 ? ((px - ax) * bx + (py - ay) * by + (pz - az) * bz) / L2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = ax + bx * t, cy = ay + by * t, cz = az + bz * t;
        let dx = px - cx, dy = py - cy, dz = pz - cz;
        const R = c.r + margin, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= R * R) continue;
        let d = Math.sqrt(d2);
        if (d < 1e-5) { dx = -fw.x; dy = 0; dz = -fw.z; d = 1; } // bem no centro: empurra para trás
        const s = (R - d) / d;
        px += dx * s; py += dy * s; pz += dz * s;
      }
      // chão
      if (groundAt) { const gy = groundAt(px, pz, py + 0.3) + 0.02; if (py < gy) { py = gy; x[k] = px; x[k + 2] = pz; this.px[k] += (px - this.px[k]) * 0.3; this.px[k + 2] += (pz - this.px[k + 2]) * 0.3; } }
      x[k] = px; x[k + 1] = py; x[k + 2] = pz;
    }
  }

  // rotação de cada partícula: casa a vizinhança atual com a de descanso (método de Müller, poucas iterações)
  _orient() {
    const x = this.x, r = this.rest, A = new Float32Array(9);
    const col = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], rc = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const om = new THREE.Vector3(), tmp = new THREE.Vector3(), qq = new THREE.Quaternion(), R3 = new THREE.Matrix4();
    for (let i = 0; i < this.n; i++) {
      A.fill(0);
      const k = i * 3, nb = this.nbr[i];
      for (let j = 0; j < nb.length; j++) {
        const m = nb[j] * 3;
        const cx = x[m] - x[k], cy = x[m + 1] - x[k + 1], cz = x[m + 2] - x[k + 2];
        const rx = r[m] - r[k], ry = r[m + 1] - r[k + 1], rz = r[m + 2] - r[k + 2];
        // A = Σ c rᵀ  (colunas: A[:,0] = Σ c*rx ...)
        A[0] += cx * rx; A[1] += cy * rx; A[2] += cz * rx;
        A[3] += cx * ry; A[4] += cy * ry; A[5] += cz * ry;
        A[6] += cx * rz; A[7] += cy * rz; A[8] += cz * rz;
      }
      col[0].set(A[0], A[1], A[2]); col[1].set(A[3], A[4], A[5]); col[2].set(A[6], A[7], A[8]);
      const q = this.q[i];
      for (let it = 0; it < 3; it++) {
        R3.makeRotationFromQuaternion(q); const e = R3.elements;
        rc[0].set(e[0], e[1], e[2]); rc[1].set(e[4], e[5], e[6]); rc[2].set(e[8], e[9], e[10]);
        om.set(0, 0, 0); let den = 0;
        for (let c = 0; c < 3; c++) { om.add(tmp.crossVectors(rc[c], col[c])); den += rc[c].dot(col[c]); }
        om.multiplyScalar(1 / (Math.abs(den) + 1e-9));
        const w = om.length(); if (w < 1e-9) break;
        qq.setFromAxisAngle(om.divideScalar(w), w); q.premultiply(qq).normalize();
      }
      tmp.set(this.restN[k], this.restN[k + 1], this.restN[k + 2]).applyQuaternion(q);
      this.nrm[k] = tmp.x; this.nrm[k + 1] = tmp.y; this.nrm[k + 2] = tmp.z;
    }
  }

  _writeBones() {
    const b = this.skeleton.bones, x = this.x;
    for (let i = 0; i < this.n; i++) b[i].matrixWorld.compose(_v.set(x[i * 3], x[i * 3 + 1], x[i * 3 + 2]), this.q[i], ONE);
  }

  // cápsulas visíveis (para conferir as colisões)
  debugMeshes(on, scene) {
    if (!on) { if (this.debug) { scene.remove(this.debug); this.debug.traverse((o) => o.geometry?.dispose()); this.debug = null; } return; }
    if (this.debug) return;
    const grp = this.debug = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0x33ff99, wireframe: true, transparent: true, opacity: 0.45, depthTest: false });
    for (const c of this.body) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(c.r, 1, 3, 8), mat); m.userData.c = c; m.renderOrder = 10; grp.add(m); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(this.x, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffcc33, size: 0.025, depthTest: false })); pts.renderOrder = 11; pts.frustumCulled = false;
    grp.add(pts); grp.userData.pts = pts;
    scene.add(grp);
  }
  syncDebug() {
    if (!this.debug) return;
    for (const m of this.debug.children) {
      const c = m.userData.c; if (!c) continue;
      const L = c.a.distanceTo(c.b);
      m.position.addVectors(c.a, c.b).multiplyScalar(0.5);
      m.scale.set(1, Math.max(0.001, L), 1);
      // CapsuleGeometry(r, 1): a parte reta tem 1 de altura; escala em Y estica também as pontas, mas serve para conferir
      _v.subVectors(c.b, c.a).normalize(); m.quaternion.setFromUnitVectors(_w.set(0, 1, 0), _v);
    }
    this.debug.userData.pts.geometry.attributes.position.needsUpdate = true;
  }

  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.skeleton.dispose(); }
}
