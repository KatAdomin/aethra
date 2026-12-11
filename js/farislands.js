// farislands.js — 4.14: o resto do arquipélago visto de longe.
// Sempre na cena (não pertence a nenhuma região): as outras ilhas (malhas low poly feitas a partir das fotos de
// cima de cada ilha — content/farIslands.js), os Picos de Aeris flutuando sobre o Redemoinho com o seu facho de
// luz, rochedos e navios de pescadores no mar aberto. Tudo fica em coordenadas do arquipélago; o grupo inteiro é
// deslocado para o sistema de coordenadas da região ativa. A ilha ativa (a de verdade) esconde a sua silhueta.
import * as THREE from './lib/three.module.min.js';
import { Batcher, vcMat, mergeColored } from './models.js';
import { makeRng } from './utils.js';
import { ISLANDS } from './data.js';
import { FAR_ISLANDS, FAR_CELL, FAR_H_MIN, FAR_H_STEP } from './content/farIslands.js';
import { ARCHI, ARCHI_IDS, AERIS_SKY, WHIRL, WATERS, HYST, originOf, edgeDist, toGlobal } from './content/archipelago.js';
import { BOATS } from './content/boats.js';
import { buildBoat, animateBoat } from './boat3d.js';

const SEA = 0;
const FAR_CAP = 0.5; // quanto da cor das ilhas distantes passa pela névoa (o resto do cenário usa FOG_CAP, em ocean.js)
// Rochedos do mar aberto (coordenadas do arquipélago): sempre longe das águas das ilhas e do Redemoinho
export const SEA_ROCKS = (() => {
  const rng = makeRng(41404), out = [];
  for (let k = 0; out.length < 26 && k < 4000; k++) {
    const a = rng() * Math.PI * 2, d = 200 + rng() * 360, x = Math.cos(a) * d, z = Math.sin(a) * d, r = 4 + rng() * 8;
    if (Math.hypot(x - WHIRL.x, z - WHIRL.z) < WHIRL.pull + 70) continue;
    if (ARCHI_IDS.some((id) => edgeDist(id, x, z) < WATERS + HYST + 70)) continue;
    if (out.some(([ox, oz, or]) => Math.hypot(x - ox, z - oz) < r + or + 40)) continue;
    out.push([Math.round(x), Math.round(z), +r.toFixed(1), +(2 + rng() * 6).toFixed(1)]);
  }
  return out;
})();

export class FarIslands {
  constructor(game) {
    this.game = game;
    this.group = new THREE.Group(); this.group.name = 'arquipelago';
    game.scene.add(this.group);
    this.isl = {}; this.time = 0; this.region = null;
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    // As ilhas distantes atravessam a névoa mais do que o resto do cenário: com tempo bom, o contorno delas fica
    // visível no horizonte (azulado pela distância). Com neblina, chuva forte ou à noite a névoa fecha e elas somem.
    this.capU = { value: FAR_CAP };
    this.mat.onBeforeCompile = (sh) => {
      sh.uniforms.uFarCap = this.capU;
      sh.fragmentShader = 'uniform float uFarCap;\n' + sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
  float fogCapA = uFarCap * smoothstep(0.15, 0.25, fogNear / max(fogFar, 1.0));
  float fogFactor = (1.0 - fogCapA) * smoothstep(fogNear, fogFar, vFogDepth) + fogCapA * smoothstep(fogFar * 4.0, fogFar * 12.0, vFogDepth);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`);
    };
    this.mat.customProgramCacheKey = () => 'ilhas-distantes';
    this.labels = [];
    this.buildAeris(); this.buildRocks(); this.buildShips();
    this.ready = this.load().catch((e) => console.warn('silhuetas das ilhas:', e));
  }
  // ---------------- ilhas ----------------
  async load() {
    for (const id of Object.keys(FAR_ISLANDS)) {
      if (!ARCHI[id]) continue;
      const img = new Image(); img.src = 'data:image/png;base64,' + FAR_ISLANDS[id].png;
      await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, img.width, img.height).data;
      this.buildIsland(id, FAR_ISLANDS[id], px);
      await new Promise((r) => setTimeout(r, 0)); // uma ilha por vez, sem travar o jogo
    }
    this.setRegion(this.region);
  }
  buildIsland(id, D, px) {
    const V = D.cells + 1, S = D.size, half = S / 2, A = ARCHI[id];
    const hAt = (i, j) => FAR_H_MIN + px[(V * V + j * V + i) * 4] * FAR_H_STEP;
    const H = new Float32Array(V * V), C = new Float32Array(V * V * 3);
    let top = 0;
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
      const k = j * V + i, h = hAt(i, j); H[k] = Math.max(-4, h); if (h > top) top = h;
      C[k * 3] = px[k * 4] / 255; C[k * 3 + 1] = px[k * 4 + 1] / 255; C[k * 3 + 2] = px[k * 4 + 2] / 255; // cores já lineares
    }
    const pos = [], col = [];
    const tri = (a, b, c) => {
      for (const k of [a, b, c]) pos.push(-half + (k % V) * FAR_CELL, H[k], -half + Math.floor(k / V) * FAR_CELL);
      for (let ch = 0; ch < 3; ch++) { const v = (C[a * 3 + ch] + C[b * 3 + ch] + C[c * 3 + ch]) / 3; col.push(v); }
      const n = col.length; for (let r = 0; r < 2; r++) col.push(col[n - 3], col[n - 2], col[n - 1]);
    };
    for (let j = 0; j < V - 1; j++) for (let i = 0; i < V - 1; i++) {
      const a = j * V + i, b = a + 1, c = a + V, d = c + 1;
      if (Math.max(H[a], H[b], H[c], H[d]) < -1.2) continue; // fundo do mar: não precisa
      tri(a, c, b); tri(c, d, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals(); g.computeBoundingSphere();
    // desenho da ilha para a carta náutica (terra colorida, mar transparente)
    const mc = document.createElement('canvas'); mc.width = mc.height = V; const mctx = mc.getContext('2d'), mimg = mctx.createImageData(V, V);
    const srgb = (c) => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
    for (let k = 0; k < V * V; k++) { if (H[k] < 0.2) continue; mimg.data[k * 4] = srgb(C[k * 3]); mimg.data[k * 4 + 1] = srgb(C[k * 3 + 1]); mimg.data[k * 4 + 2] = srgb(C[k * 3 + 2]); mimg.data[k * 4 + 3] = 255; }
    mctx.putImageData(mimg, 0, 0);
    const mesh = new THREE.Mesh(g, this.mat); mesh.name = 'longe:' + id;
    mesh.position.set(A.x, 0, A.z); mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    this.group.add(mesh);
    const label = this.makeLabel(ISLANDS[id]?.name || id);
    this.isl[id] = { mesh, top, label, map: { canvas: mc, size: S } };
  }
  // ---------------- Picos de Aeris (só a silhueta — a ilha de verdade é outra região) ----------------
  buildAeris() {
    const A = new Batcher(), W = AERIS_SKY;
    A.setBase(0, 0, 0, 0);
    A.cone(46, 60, 9, 0x8a8aa0, 0, -30, 0, Math.PI); A.cyl(46, 44, 6, 9, 0x6ac88a, 0, 2, 0);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; A.cone(14 - i, 22, 7, 0x9a98b0, Math.sin(a) * 30, -12, Math.cos(a) * 30, Math.PI); A.cyl(12 - i, 11 - i, 4, 7, 0x8ad87a, Math.sin(a) * 30, 3 + i, Math.cos(a) * 30); }
    A.cyl(5, 6, 30, 8, 0xf0f0f8, 0, 20, 0); A.cone(7, 14, 8, 0x6a8ad8, 0, 42, 0);
    for (const [dx, dz] of [[-16, 8], [14, -10], [10, 16]]) { A.cyl(2.6, 3, 16, 8, 0xe8e8f4, dx, 12, dz); A.cone(3.6, 8, 8, 0x6a8ad8, dx, 24, dz); }
    for (let i = 0; i < 10; i++) { const a = i * 0.63; A.ico(10 + (i % 3) * 4, 0xffffff, Math.sin(a) * 58, -16 + (i % 2) * 6, Math.cos(a) * 58, 1.6, 0.5, 1.2); }
    const sky = new THREE.Mesh(mergeColored(A.parts), vcMat); sky.scale.setScalar(1.35); sky.position.set(W.x, W.y, W.z); sky.name = 'longe:aeris';
    this.group.add(sky);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(4, 16, W.y - 30, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.position.set(W.x, (W.y - 30) / 2, W.z); beam.renderOrder = 3; this.group.add(beam);
    this.aeris = { sky, beam };
    this.aerisLabel = this.makeLabel('Picos de Aeris');
  }
  // ---------------- rochedos e navios do mar aberto ----------------
  buildRocks() {
    const B = new Batcher(), rng = makeRng(7);
    for (const [x, z, r, h] of SEA_ROCKS) {
      B.setBase(x, 0, z, rng() * 6);
      B.dodeca(r, 0x7a7670, 0, h * 0.35 - 2, 0, 1, (h + 4) / (r * 1.6), 1);
      B.dodeca(r * 0.55, 0x8e8a82, r * 0.5, h * 0.5 - 1, -r * 0.3, 1, 1.4, 1);
      B.cyl(r * 1.15, r * 1.25, 0.5, 9, 0xe8f4ff, 0, 0.1, 0); // espuma
    }
    const m = B.build(vcMat, { cast: false, receive: false }); if (m) { m.name = 'longe:rochedos'; this.group.add(m); }
  }
  buildShips() {
    this.ships = [];
    const ids = Object.keys(BOATS);
    for (let i = 0; i < 6; i++) {
      const b = buildBoat(BOATS[ids[(i * 3 + 1) % ids.length]].cfg); b.traverse((o) => { o.castShadow = false; });
      this.group.add(b);
      const r = [640, 720, 800, 880, 2350, 2480][i];
      this.ships.push({ b, r, a: i * 1.07, sp: (i % 2 ? -1 : 1) * (7 + i) / r });
    }
  }
  // ---------------- rótulos (nome, nível, distância) — só para quem está navegando ----------------
  makeLabel(name) {
    const el = document.createElement('div'); el.className = 'npc-label sea-label'; el.innerHTML = '<b></b><small></small>';
    el.querySelector('b').textContent = name; el.style.display = 'none';
    document.getElementById('label-layer')?.appendChild(el);
    return el;
  }
  // Troca o sistema de coordenadas (região ativa). Fora do arquipélago (masmorras, Aeris) some tudo.
  setRegion(region) {
    this.region = region;
    const o = originOf(region);
    this.group.visible = !!o;
    if (o) this.group.position.set(-o.x, 0, -o.z);
    for (const [id, I] of Object.entries(this.isl)) I.mesh.visible = id !== region;
    if (!o) this.hideLabels();
  }
  hideLabels() { for (const I of Object.values(this.isl)) I.label.style.display = 'none'; if (this.aerisLabel) this.aerisLabel.style.display = 'none'; }
  update(dt, cam) {
    if (!this.group.visible) return;
    this.time += dt;
    const t = this.time;
    if (this.aeris) { this.aeris.sky.position.y = AERIS_SKY.y + Math.sin(t * 0.4) * 3; this.aeris.beam.material.opacity = 0.08 + Math.sin(t * 1.5) * 0.04; }
    for (const s of this.ships) {
      s.a += dt * s.sp;
      s.b.position.set(Math.cos(s.a) * s.r, SEA + Math.sin(t * 1.4 + s.a) * 0.12, Math.sin(s.a) * s.r);
      s.b.rotation.y = Math.atan2(-Math.sin(s.a) * Math.sign(s.sp), Math.cos(s.a) * Math.sign(s.sp));
      animateBoat(s.b, 8, dt);
    }
    this.updateLabels(cam);
  }
  updateLabels(cam) {
    const g = this.game, p = g.player, sailing = !!(p?.boatMesh || p?.ride) && g.running && !g.busy;
    if (!sailing) { if (!this._hidden) { this.hideLabels(); this._hidden = true; } return; }
    this._hidden = false;
    const pg = toGlobal(this.region, p.pos.x, p.pos.z); if (!pg) return;
    const o = this.group.position, v = this._v || (this._v = new THREE.Vector3()), lvl = g.progression?.level || 1, visited = g.state?.visited || [];
    const place = (el, gx, gy, gz, sub) => {
      v.set(gx + o.x, gy, gz + o.z).project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { el.style.display = 'none'; return; }
      el.style.display = 'block';
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
      const sm = el.querySelector('small'); if (sm.textContent !== sub) sm.textContent = sub;
    };
    const km = (d) => (d >= 1000 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(10, Math.round(d / 10) * 10)} m`);
    for (const [id, I] of Object.entries(this.isl)) {
      const A = ARCHI[id], d = edgeDist(id, pg.x, pg.z);
      if (id === this.region || d < 60 || d > 4200) { I.label.style.display = 'none'; continue; }
      const info = ISLANDS[id], lock = lvl < info.minLevel || (info.requiresVisit && !visited.includes(info.requiresVisit));
      place(I.label, A.x, I.top + 26, A.z, `${lock ? '🔒 ' : ''}Nível ${info.minLevel}+ · ${km(d)}`);
    }
    if (this.aerisLabel) {
      const d = Math.hypot(pg.x - WHIRL.x, pg.z - WHIRL.z);
      place(this.aerisLabel, AERIS_SKY.x, AERIS_SKY.y + 70, AERIS_SKY.z, d < 260 ? 'Redemoinho logo abaixo' : `Redemoinho · ${km(d)}`);
    }
  }
}
