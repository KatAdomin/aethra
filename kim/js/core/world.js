// MUNDO — uma cena 3D pronta: malhas, colisões, luz, interações e personagens.
import { THREE, Builder, Baker, matCena, matCena2, matLuz, matVidro, cor, mix } from './kit.js';
import { descartarObj } from './engine.js';

export class Mundo {
  constructor(seed = 7) {
    this.scene = new THREE.Scene(); this.b = new Builder(seed); this.luz = new Builder(seed + 1); this.vidro = new Builder(seed + 2); this.fol = new Builder(seed + 3);
    this.solidos = []; this.circulos = []; this.inter = []; this.up = []; this.pers = []; this.antesRender = []; this.grade = {}; this.superficie = () => 'madeira';
    this.bakeOpt = {}; this.descarte = []; this.partes = []; this.ladrilho = 0;
  }
  ceu({ topo = 0x6d8ba6, meio = 0xb9c4c4, baixo = 0xcfc9b8, sol = null, nuvens = 0, corNuvem = 0xe8e4da, raio = 300 } = {}) {
    const g = new THREE.SphereGeometry(raio, 20, 12).toNonIndexed(), p = g.attributes.position, c = [];
    const A = cor(topo), B = cor(meio), C = cor(baixo), S = sol && new THREE.Vector3(...sol.dir).normalize(), K = sol && cor(sol.cor);
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(), y = v.y; let k = y > .22 ? A.map((a, n) => mix(B[n], a, Math.min(1, (y - .22) / .5))) : y > 0 ? B.map((a, n) => mix(C[n], a, y / .22)) : C; if (S) { const d = Math.max(0, v.dot(S)) ** 5 * (sol.forca ?? .6); k = k.map((a, n) => mix(a, K[n], d)); } c.push(...k); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.frustumCulled = false; this.scene.add(m); this.up.push(() => m.position.copy(this.cam?.position || m.position)); this.domo = m;
    if (nuvens) { const b = new Builder(5); for (let i = 0; i < nuvens; i++) { const a = i / nuvens * 6.28 + b.r(), d = 170 + b.r() * 60, y = 45 + b.r() * 50; for (let k = 0; k < 4; k++) b.blob(Math.cos(a) * d + (k - 1.5) * 13, y + b.r() * 4, Math.sin(a) * d + b.r() * 10, 12 + b.r() * 8, 3 + b.r() * 3, 9, corNuvem, { j: .02, irr: .12 }); } const q = new THREE.Mesh(b.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: .55 })); this.scene.add(q); this.up.push((dt) => { q.rotation.y += dt * .002; }); }
  }
  ambiente({ ceu = 0xbfd0dc, chao = 0x6b6256, forca = 1.6, neblina = null }) { this.hemi = new THREE.HemisphereLight(ceu, chao, forca); this.scene.add(this.hemi); if (neblina) this.scene.fog = new THREE.Fog(neblina[0], neblina[1], neblina[2]); }
  sol({ dir = [1, 2, 1], cor: c = 0xfff0d8, forca = 2, alvo = [0, 0, 0], tam = 14, longe = 60, seguir = false }) {
    const l = new THREE.DirectionalLight(c, forca), d = new THREE.Vector3(...dir).normalize(); l.castShadow = true;
    l.target.position.set(...alvo); l.position.copy(l.target.position).addScaledVector(d, longe / 2); const k = l.shadow.camera; k.left = k.bottom = -tam; k.right = k.top = tam; k.near = .5; k.far = longe; l.shadow.bias = -.0006; l.shadow.normalBias = .025; l.shadow.radius = 2.5;
    this.scene.add(l, l.target); this.dl = l; l._tam = tam; l._longe = longe; if (this._sr) l.shadow.mapSize.set(this._sr, this._sr); this.viesSombra();
    if (seguir) this.up.push(() => { const p = this.cam.position, q = tam / 64; l.target.position.set(Math.round(p.x / q) * q, 0, Math.round(p.z / q) * q); l.position.copy(l.target.position).addScaledVector(d, longe / 2); });
  }
  // folga da sombra proporcional ao tamanho do texel (evita listras em mapas pequenos)
  viesSombra() { const l = this.dl, t = 2 * l._tam / l.shadow.mapSize.x; l.shadow.normalBias = Math.max(.025, t * 1.6); l.shadow.bias = -Math.max(.0006, t * .6 / l._longe); }
  sombraRes(n) { this._sr = n; if (this.dl) { this.dl.shadow.mapSize.set(n, n); this.dl.shadow.map?.dispose(); this.dl.shadow.map = null; this.viesSombra(); } }
  // construtor à parte para o que só importa de perto (móveis de uma casa): some quando a câmera passa de 'raio'
  parte(x, z, raio, seed = 5) { const b = new Builder(seed); this.partes.push({ b, x, z, raio }); return b; }
  // cenário grande: separa os triângulos em quadrados de n metros, para a placa de vídeo pular o que está fora da tela
  dividir(b, mat, cfg) {
    const n = this.ladrilho, G = new Map(); for (let i = 0; i < b.p.length; i += 9) { const k = Math.floor((b.p[i] + b.p[i + 3] + b.p[i + 6]) / 3 / n) + ',' + Math.floor((b.p[i + 2] + b.p[i + 5] + b.p[i + 8]) / 3 / n); let q = G.get(k); if (!q) G.set(k, q = new Builder(1)); for (let j = i; j < i + 9; j++) { q.p.push(b.p[j]); q.n.push(b.n[j]); q.c.push(b.c[j]); } }
    return [...G.values()].map((q) => q.mesh(cfg, mat));
  }
  // fecha a parte estática: gera malhas e grava a luz
  fechar({ bake = true } = {}) {
    for (const { b: q } of this.partes) { this.b.occ.push(...q.occ); this.b.solid.push(...q.solid); this.b.circ.push(...q.circ); this.b.win.push(...q.win); this.b.lamps.push(...q.lamps); }
    const b = this.b, occ = b.occ; this.solidos.push(...b.solid, ...this.fol.solid, ...this.vidro.solid); this.circulos.push(...b.circ, ...this.fol.circ);
    this.bakeCfg = bake ? { occ, win: b.win, lamps: b.lamps, ...this.bakeOpt } : null; this.baker = bake ? new Baker(this.bakeCfg) : null;
    if (b.p.length) { if (this.ladrilho) this.scene.add(...this.dividir(b, matCena, this.bakeCfg)); else { this.est = b.mesh(this.bakeCfg); this.scene.add(this.est); } }
    if (this.fol.p.length) { if (this.ladrilho) this.scene.add(...this.dividir(this.fol, matCena2, null)); else { const m = this.fol.mesh(null, matCena2); this.scene.add(m); } }
    for (const q of this.partes) if (q.b.p.length) { q.m = q.b.mesh(this.bakeCfg); this.scene.add(q.m); } if (this.partes.length) this.up.push(() => { const c = this.cam?.position; if (c) for (const q of this.partes) if (q.m) q.m.visible = Math.hypot(c.x - q.x, c.z - q.z) < q.raio; });
    if (this.luz.p.length) { const m = this.luz.mesh(null, matLuz); m.castShadow = m.receiveShadow = false; this.scene.add(m); }
    if (this.vidro.p.length) { const m = new THREE.Mesh(this.vidro.geo(), matVidro); m.renderOrder = 5; this.scene.add(m); }
    if (this.baker) this.scene.traverse((m) => { if (!m.userData.placa) return; m.updateMatrixWorld(); const n = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld), p = m.position, [a, l] = this.baker.ponto(p.x, p.y, p.z, n.x, n.y, n.z), u = m.material.userData.u; u.uAo.value = a; u.uBk.value.setRGB(...l); });
    return this;
  }
  // objeto móvel: geometria feita na posição final, girando em torno do pivô
  movel(pivo, fn, { sombra = true, seed = 11, ry = 0, luz = false } = {}) {
    const g = new THREE.Group(), b = new Builder(seed); fn(b); const c = Math.cos(ry), s = Math.sin(ry), N = b.p.length;
    const p2 = new Array(N), n2 = new Array(N); for (let i = 0; i < N; i += 3) { p2[i] = b.p[i] * c + b.p[i + 2] * s + pivo[0]; p2[i + 1] = b.p[i + 1] + pivo[1]; p2[i + 2] = -b.p[i] * s + b.p[i + 2] * c + pivo[2]; n2[i] = b.n[i] * c + b.n[i + 2] * s; n2[i + 1] = b.n[i + 1]; n2[i + 2] = -b.n[i] * s + b.n[i + 2] * c; }
    const geo = b.geo(); if (this.baker && !luz) { const o = this.baker.run(p2, n2); geo.attributes.ao.array.set(o.ao); geo.attributes.bk.array.set(o.bk); }
    const m = new THREE.Mesh(geo, luz ? matLuz : matCena2); m.castShadow = sombra && !luz; m.receiveShadow = !luz; g.add(m); g.position.set(...pivo); g.rotation.y = ry; this.scene.add(g); g.malha = m; return g;
  }
  add(o, x = 0, y = 0, z = 0, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; this.scene.add(o); return o; }
  personagem(p, x, y, z, ry = 0) { p.root.position.set(x, y, z); p.root.rotation.y = ry; this.scene.add(p.root); this.pers.push(p); this.iluminar(p); return p; }
  iluminar(p) { if (!this.baker) return; const q = p.root.position, [a, l] = this.baker.sonda(q.x, q.y + 1.1, q.z); const u = p.mat.userData.u; u.uAo.value = a; u.uBk.value.setRGB(...l.map((v) => v * 1.15)); }
  // peça criada em outro lugar e levada para (x,y,z): usa a luz de lá, igual em todas as faces
  clarear(g, x, y, z, min = 0) { const [a, l] = this.baker ? this.baker.sonda(x, y, z) : [1, [0, 0, 0]], A = Math.max(a, .55); g.traverse((m) => { const t = m.geometry?.attributes; if (t?.ao && m.material !== matLuz) { t.ao.array.fill(A); for (let i = 0; i < t.bk.array.length; i++) t.bk.array[i] = Math.max(min, l[i % 3]); t.ao.needsUpdate = t.bk.needsUpdate = true; } else if (m.userData?.placa) { m.material.userData.u.uAo.value = A; m.material.userData.u.uBk.value.setRGB(...l.map((v) => Math.max(min, v))); } }); return g; }
  // interação: {id,pos:[x,y,z],raio,rotulo,ativo:()=>bool,acao:async()=>{}}
  interagir(o) { const i = Object.defineProperties({ raio: 2.1, tam: .25, ativo: () => true, p: new THREE.Vector3(...o.pos) }, Object.getOwnPropertyDescriptors(o)); this.inter.push(i); return i; }
  bloqueio(x0, y0, z0, x1, y1, z1) { const s = { mn: [x0, y0, z0], mx: [x1, y1, z1] }; this.solidos.push(s); return s; }
  atualizar(dt, cam) { this.cam = cam; for (const f of this.up) f(dt); for (const p of this.pers) p.atualizar(dt); }
  descartar() { descartarObj(this.scene); this.dl?.shadow.map?.dispose(); for (const f of this.descarte) f(); }
}
