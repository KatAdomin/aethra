// Objetos da mesa na cena 3D: cartas (viram com animação), baralhos (altura conforme as cartas),
// marcadores (placa em pé, sempre de frente para quem olha) e anotações (papel em cima da mesa).
import * as THREE from './vendor/three.module.min.js';
import { h } from './util.js';
import { objSize, paintCard, paintBack, paintCounter, paintNote } from './objects.js';
import { faceCanvas } from './gameart.js';
import { CROC_TEETH, crocTooth } from './games.js';

const TOP = 0.1;                 // altura do tabuleiro (igual a BOARD_TOP da mesa)

// ---------- peças dos jogos prontos (em "casas": 1 = largura de uma casa do tabuleiro) ----------
const V = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const PROFILES = {
  p: [[0.3, 0], [0.3, 0.05], [0.22, 0.09], [0.13, 0.13], [0.09, 0.3], [0.15, 0.33], [0.09, 0.36], [0.14, 0.42], [0.15, 0.5], [0.1, 0.57], [0, 0.6]],
  r: [[0.33, 0], [0.33, 0.06], [0.25, 0.1], [0.19, 0.16], [0.16, 0.5], [0.24, 0.55], [0.24, 0.72], [0.16, 0.72], [0.16, 0.66], [0, 0.66]],
  b: [[0.32, 0], [0.32, 0.06], [0.24, 0.1], [0.15, 0.16], [0.1, 0.5], [0.18, 0.53], [0.1, 0.57], [0.16, 0.68], [0.13, 0.8], [0.04, 0.86], [0.06, 0.9], [0, 0.93]],
  q: [[0.34, 0], [0.34, 0.06], [0.26, 0.1], [0.16, 0.17], [0.1, 0.58], [0.2, 0.62], [0.12, 0.66], [0.2, 0.86], [0.14, 0.9], [0.06, 0.93], [0.07, 0.98], [0, 1.0]],
  k: [[0.35, 0], [0.35, 0.06], [0.27, 0.1], [0.17, 0.17], [0.11, 0.62], [0.21, 0.66], [0.13, 0.7], [0.19, 0.9], [0.1, 0.94], [0, 0.95]],
  n: [[0.32, 0], [0.32, 0.06], [0.24, 0.1], [0.17, 0.16], [0.15, 0.3], [0, 0.3]],
  pawn: [[0.19, 0], [0.19, 0.04], [0.12, 0.07], [0.06, 0.28], [0.11, 0.3], [0.06, 0.33], [0, 0.33]],
};
const pieceGeos = {};
function pieceParts(shape) {
  if (pieceGeos[shape]) return pieceGeos[shape];
  const parts = [];       // [geometria, x, y, z, rx, ry, rz, material extra?]
  if (shape === 'checker') {
    parts.push([new THREE.CylinderGeometry(0.4, 0.4, 0.12, 32), 0, 0.06, 0]);
    parts.push([new THREE.TorusGeometry(0.3, 0.025, 6, 32), 0, 0.12, 0, Math.PI / 2, 0, 0]);
  } else if (PROFILES[shape]) {
    parts.push([new THREE.LatheGeometry(V(PROFILES[shape]), 28), 0, 0, 0]);
    if (shape === 'pawn') parts.push([new THREE.SphereGeometry(0.11, 16, 12), 0, 0.4, 0]);
    if (shape === 'k') { parts.push([new THREE.BoxGeometry(0.06, 0.24, 0.06), 0, 1.05, 0]); parts.push([new THREE.BoxGeometry(0.18, 0.06, 0.06), 0, 1.08, 0]); }
    if (shape === 'q') for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; parts.push([new THREE.SphereGeometry(0.035, 8, 6), Math.cos(a) * 0.17, 0.9, Math.sin(a) * 0.17]); }
    if (shape === 'r') for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; parts.push([new THREE.BoxGeometry(0.1, 0.08, 0.1), Math.cos(a) * 0.19, 0.76, Math.sin(a) * 0.19, 0, -a, 0]); }
    if (shape === 'b') parts.push([new THREE.SphereGeometry(0.035, 8, 6), 0, 0.95, 0]);
    if (shape === 'n') {
      // cabeça do cavalo: perfil recortado (visto de lado) com volume e quina arredondada
      const head = new THREE.Shape(V([[0.17, 0.28], [0.2, 0.45], [0.16, 0.62], [0.08, 0.78], [0.04, 0.9], [0.0, 0.84], [-0.06, 0.88],
        [-0.12, 0.8], [-0.24, 0.66], [-0.3, 0.58], [-0.29, 0.5], [-0.2, 0.48], [-0.1, 0.52], [-0.02, 0.48], [-0.1, 0.36], [-0.14, 0.28]]));
      const hg = new THREE.ExtrudeGeometry(head, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3, curveSegments: 6 });
      hg.translate(0, 0, -0.08);
      parts.push([hg, 0, 0, 0, 0, -Math.PI / 2, 0]);
      const eye = new THREE.SphereGeometry(0.022, 8, 6);
      parts.push([eye, -0.115, 0.7, -0.12, 0, 0, 0, 'mane']);
      parts.push([eye, 0.115, 0.7, -0.12, 0, 0, 0, 'mane']);
    }
  } else if (shape === 'house' || shape === 'hotel') {
    const w = shape === 'hotel' ? 0.46 : 0.28, d = shape === 'hotel' ? 0.3 : 0.28, hgt = shape === 'hotel' ? 0.24 : 0.2;
    parts.push([new THREE.BoxGeometry(w, hgt, d), 0, hgt / 2, 0]);
    const roof = new THREE.CylinderGeometry(d * 0.62, d * 0.62, w, 3, 1);
    parts.push([roof, 0, hgt + d * 0.3, 0, 0, 0, Math.PI / 2]);
  }
  pieceGeos[shape] = parts;
  return parts;
}
const PIECE_COLORS = { white: 0xefe5cf, black: 0x2b2420 };

// ---------- peças especiais: rosto (Quem é?), carro (Caminhos da Vida) e jacaré ----------
const SPECIAL = new Set(['tile', 'car', 'croc']);
let SG = null;          // geometrias compartilhadas (criadas uma vez)
function specialGeo() {
  if (SG) return SG;
  SG = {
    tile: new THREE.BoxGeometry(0.86, 1.2, 0.06),
    carBody: new THREE.BoxGeometry(0.56, 0.1, 0.32), glass: new THREE.BoxGeometry(0.035, 0.09, 0.28),
    wheel: new THREE.CylinderGeometry(0.055, 0.055, 0.045, 14), pegBody: new THREE.CylinderGeometry(0.026, 0.03, 0.07, 10), pegHead: new THREE.SphereGeometry(0.032, 10, 8),
    sphere: new THREE.SphereGeometry(1, 24, 16), tail: new THREE.ConeGeometry(0.36, 1.05, 14), bump: new THREE.ConeGeometry(0.07, 0.12, 6),
    jaw: new THREE.BoxGeometry(1.85, 0.2, 1.12), mouth: new THREE.BoxGeometry(1.6, 0.02, 0.8), skull: new THREE.BoxGeometry(1.85, 0.24, 1.12),
    tooth: new THREE.ConeGeometry(0.075, 0.17, 8), upTooth: new THREE.ConeGeometry(0.05, 0.11, 6),
  };
  return SG;
}
const PEGS = [[-0.08, -0.07], [-0.08, 0.07], [0.02, -0.07], [0.02, 0.07], [0.12, -0.07], [0.12, 0.07]].map(([x, z]) => [x - 0.04, z]);
const CROC_OPEN = 0.78;
const imgCache = new Map();
function loadImg(src) {
  if (!src) return Promise.resolve(null);
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
  return imgCache.get(src);
}

export class Objects3D {
  constructor(table) {
    this.t = table;
    this.items = new Map();
    this.box = new THREE.BoxGeometry(1, 1, 1);
    this.edgeMat = new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.8 });
    this.selMat = new THREE.MeshBasicMaterial({ color: 0xe8b04a, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  }

  tex(canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.t.aniso || 4;
    return t;
  }

  setMap(mat, canvas) { mat.map?.dispose(); mat.map = this.tex(canvas); mat.needsUpdate = true; this.t.dirty = true; }

  // ---------- sincroniza com o estado ----------
  sync(scene) {
    const t = this.t, st = t.app.state;
    const list = (st.objects || []).filter(o => o.sceneId === scene.id);
    const seen = new Set();
    t.objs.clear();
    const cards = list.filter(o => o.kind === 'card').sort((a, b) => (a.z || 0) - (b.z || 0));
    const rank = new Map(cards.map((c, i) => [c.id, i]));
    for (const o of list) {
      seen.add(o.id);
      t.objs.set(o.id, o);
      this.upsert(o, scene, rank.get(o.id) || 0);
    }
    for (const id of [...this.items.keys()]) if (!seen.has(id)) this.remove(id);
  }

  clear() { for (const id of [...this.items.keys()]) this.remove(id); this.t.objs.clear(); }

  upsert(o, scene, rank) {
    const t = this.t;
    const gw = scene.gridSize * t.board.s;           // uma casa da grade em unidades da cena
    const { w, h: d } = objSize(o.kind, gw, o);
    let it = this.items.get(o.id);
    if (!it || it.kind !== o.kind) {
      if (it) this.remove(o.id);
      it = this.create(o);
      const p = t.mapToWorld(o.x, o.y);
      it.pos = { ...p }; it.target = { ...p };
      this.items.set(o.id, it);
    }
    it.o = o;
    it.w = w; it.d = d;
    if (!(t.drag && t.drag.id === o.id)) it.target = t.mapToWorld(o.x, o.y);
    const sel = new THREE.Vector3(w * 1.12, 1, d * 1.1);
    if (o.kind === 'card') {
      it.thick = 0.02 * gw;
      it.baseY = TOP + it.thick / 2 + 0.004 + rank * 0.006;
      it.mesh.scale.set(w, it.thick, d);
      it.flipTo = o.faceUp || o.peek ? 0 : Math.PI;
      if (o.peek) it.flipTo = Math.PI;              // virada para baixo, mas o mestre espia pela barra
      const key = JSON.stringify([o.title, o.text, o.image, o.color, o.back, o.faceUp, o.peek]);
      if (it.key !== key) {
        it.key = key;
        this.setMap(it.back, paintBack(o.back, o.deckName));
        if (o.title) loadImg(o.image).then((img) => { if (it.key === key) this.setMap(it.front, paintCard(o, img)); });
        else this.setMap(it.front, paintBack(o.back, o.deckName));
      }
    } else if (o.kind === 'deck') {
      const thick = Math.max(0.012 * gw, Math.min(0.32 * gw, (o.count || 0) * 0.007 * gw));
      it.baseY = TOP + thick / 2;
      it.mesh.scale.set(w, thick, d);
      it.mesh.visible = o.count > 0;
      it.empty.visible = !o.count;
      it.empty.scale.set(w, d, 1);
      const key = JSON.stringify([o.back, o.name]);
      if (it.key !== key) { it.key = key; this.setMap(it.top, paintBack(o.back, o.name)); }
      it.label.firstChild.textContent = `${o.name} · ${o.count}`;
      it.label.classList.toggle('locked', !o.canDraw);
    } else if (o.kind === 'counter') {
      it.baseY = TOP;
      it.disc.scale.set(w * 0.55, 0.06 * gw, w * 0.55);
      it.disc.position.y = 0.03 * gw;
      it.panel.scale.set(w, w, 0.07 * gw);
      it.panel.position.y = 0.06 * gw + w / 2;
      it.discMat.color.set(o.color || '#c0392b');
      const key = JSON.stringify([o.value, o.name, o.color]);
      if (it.key !== key) { it.key = key; this.setMap(it.face, paintCounter(o)); }
      sel.set(w * 1.2, 1, w * 1.2);
    } else if (o.kind === 'piece' && SPECIAL.has(o.shape)) {
      it.baseY = TOP;
      it.model.scale.setScalar(gw);
      this.updateSpecial(it, o);
      sel.set(w * 1.08, 1, d * 1.08);
    } else if (o.kind === 'piece') {
      it.baseY = TOP;
      it.model.scale.setScalar(gw);
      it.mat.color.set(PIECE_COLORS[o.color] ?? o.color);
      it.mats[1].color.copy(it.mat.color).multiplyScalar(o.color === 'black' ? 0.6 : 0.8);
      it.crown.visible = !!o.crown;
      if (o.crown) { it.crown.scale.setScalar(gw); it.crown.material.color.copy(it.mat.color); }
      it.model.rotation.y = o.color === 'black' && o.shape === 'n' ? Math.PI : 0;
      sel.set(w * 1.15, 1, d * 1.15);
    } else {
      it.baseY = TOP + 0.006;
      it.mesh.scale.set(w, 0.008, d);
      const key = JSON.stringify([o.title, o.text, o.color, o.vis]);
      if (it.key !== key) { it.key = key; this.setMap(it.top, paintNote(o)); }
    }
    it.sel.scale.set(sel.x, sel.z, 1);
    it.sel.visible = t.selected === o.id;
    t.dirty = true;
  }

  create(o) {
    const t = this.t;
    const group = new THREE.Group();
    const it = { kind: o.kind, group, flip: o.kind === 'card' && !(o.faceUp || o.peek) ? Math.PI : 0, lift: 0 };
    const mark = (m) => { m.userData.id = o.id; return m; };
    if (o.kind === 'card') {
      it.front = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
      it.back = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
      it.mesh = mark(new THREE.Mesh(this.box, [this.edgeMat, this.edgeMat, it.front, it.back, this.edgeMat, this.edgeMat]));
      it.mesh.castShadow = true; it.mesh.receiveShadow = true;
      it.flipper = new THREE.Group();
      it.flipper.add(it.mesh);
      group.add(it.flipper);
      it.mats = [it.front, it.back];
    } else if (o.kind === 'deck') {
      it.top = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
      it.mesh = mark(new THREE.Mesh(this.box, [this.edgeMat, this.edgeMat, it.top, this.edgeMat, this.edgeMat, this.edgeMat]));
      it.mesh.castShadow = true; it.mesh.receiveShadow = true;
      it.empty = mark(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false })));
      it.empty.rotation.x = -Math.PI / 2; it.empty.position.y = 0.01;
      group.add(it.mesh, it.empty);
      it.mats = [it.top, it.empty.material];
      it.label = h('div', { class: 'mini-label deck-label' }, h('span', { class: 'n' }));
      t.labels.append(it.label);
    } else if (o.kind === 'counter') {
      it.discMat = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.5 });
      it.disc = mark(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28), it.discMat));
      it.disc.castShadow = true;
      it.face = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
      it.panel = mark(new THREE.Mesh(this.box, [this.edgeMat, this.edgeMat, this.edgeMat, this.edgeMat, it.face, it.face]));
      it.panel.castShadow = true;
      it.pivot = new THREE.Group();
      it.pivot.add(it.panel);
      group.add(it.disc, it.pivot);
      it.mats = [it.discMat, it.face];
    } else if (o.kind === 'piece' && SPECIAL.has(o.shape)) {
      this.createSpecial(o, it, mark);
      group.add(it.model);
    } else if (o.kind === 'piece') {
      const glossy = ['checker', 'k', 'q', 'r', 'b', 'n', 'p'].includes(o.shape);
      it.mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: glossy ? 0.32 : 0.55, metalness: 0.05 });
      const mane = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
      it.model = new THREE.Group();
      it.parts = [];
      for (const [geo, x, y, z, rx = 0, ry = 0, rz = 0, extra] of pieceParts(o.shape)) {
        const m = mark(new THREE.Mesh(geo, extra === 'mane' ? mane : it.mat));
        m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
        m.castShadow = true; m.receiveShadow = true;
        it.model.add(m); it.parts.push(m);
      }
      // damas: segunda peça empilhada quando vira "dama"
      it.crown = new THREE.Group();
      const top = mark(new THREE.Mesh(pieceParts('checker')[0][0], new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32 })));
      top.position.y = 0.18; top.castShadow = true;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 24), new THREE.MeshStandardMaterial({ color: 0xe3b23c, metalness: 0.7, roughness: 0.3 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.25;
      it.crown.add(top, ring); it.crown.visible = false;
      it.crown.material = top.material;
      it.parts.push(top);
      group.add(it.model, it.crown);
      it.mats = [it.mat, mane, top.material, ring.material];
      it.disposeGeo = [ring.geometry];
    } else {
      it.top = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
      it.mesh = mark(new THREE.Mesh(this.box, [this.edgeMat, this.edgeMat, it.top, this.edgeMat, this.edgeMat, this.edgeMat]));
      it.mesh.receiveShadow = true; it.mesh.castShadow = true;
      it.mesh.rotation.y = -0.05;
      group.add(it.mesh);
      it.mats = [it.top];
    }
    it.sel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.selMat);
    it.sel.rotation.x = -Math.PI / 2;
    it.sel.visible = false;
    group.add(it.sel);
    t.s3.add(group);
    return it;
  }

  createSpecial(o, it, mark) {
    const G = specialGeo();
    const M = (color, rough = 0.55, extra = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }); it.mats.push(m); return m; };
    const add = (parent, geo, mat, x = 0, y = 0, z = 0, pick = true) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
      if (pick) { mark(m); it.parts.push(m); }
      parent.add(m); return m;
    };
    it.model = new THREE.Group(); it.parts = []; it.mats = [];
    it.crown = new THREE.Group(); it.crown.visible = false;
    if (o.shape === 'tile') {
      // rosto em pé (sempre de frente para quem olha); abaixado, tomba de cara para baixo
      it.face = M(0xffffff, 0.6); it.backMat = M(0x1f6fd1, 0.45);
      const tile = mark(new THREE.Mesh(G.tile, [this.edgeMat, this.edgeMat, this.edgeMat, this.edgeMat, it.face, it.backMat]));
      tile.position.y = 0.6; tile.position.z = -0.03; tile.castShadow = true; tile.receiveShadow = true; it.parts.push(tile);
      it.hinge = new THREE.Group(); it.hinge.add(tile);
      it.pivot = new THREE.Group(); it.pivot.add(it.hinge);
      it.model.add(it.pivot);
      it.fall = o.down ? Math.PI / 2 : 0;
    } else if (o.shape === 'car') {
      it.body = M(0xc0392b, 0.35, { metalness: 0.15 });
      const dark = M(0x161616, 0.8), glass = M(0xbfe4f5, 0.1, { transparent: true, opacity: 0.6 });
      add(it.model, G.carBody, it.body, 0, 0.1, 0);
      add(it.model, G.glass, glass, 0.17, 0.19, 0);
      for (const [x, z] of [[0.17, 0.165], [0.17, -0.165], [-0.17, 0.165], [-0.17, -0.165]]) { const w = add(it.model, G.wheel, dark, x, 0.055, z); w.rotation.x = Math.PI / 2; }
      const blue = M(0x5aa2e6, 0.5), pink = M(0xf28ab2, 0.5);
      it.pegs = PEGS.map(([x, z], k) => {
        const p = new THREE.Group(); p.position.set(x, 0.15, z);
        add(p, G.pegBody, k % 2 ? pink : blue, 0, 0.035, 0); add(p, G.pegHead, k % 2 ? pink : blue, 0, 0.09, 0);
        it.model.add(p); return p;
      });
    } else {
      // jacaré: corpo, cauda e patas; mandíbula de baixo com 12 dentes; cabeça (mandíbula de cima) presa numa dobradiça
      it.skin = M(0x3f8f3a, 0.5); const darkSkin = M(0x2f6e2b, 0.6), pink = M(0xe8838f, 0.7), white = M(0xfffdf5, 0.3), black = M(0x111111, 0.4);
      it.toothOn = M(0x8f8778, 0.6);
      const body = add(it.model, G.sphere, it.skin, -0.55, 0.3, 0); body.scale.set(1.02, 0.36, 0.68);
      const tail = add(it.model, G.tail, it.skin, -1.62, 0.2, 0); tail.rotation.z = Math.PI / 2; tail.scale.set(0.55, 1, 0.75);
      for (const [x, z] of [[-0.1, -0.72], [-0.1, 0.72], [-1.15, -0.64], [-1.15, 0.64]]) { const l = add(it.model, G.sphere, darkSkin, x, 0.1, z); l.scale.set(0.2, 0.12, 0.17); }
      for (let k = 0; k < 6; k++) add(it.model, G.bump, darkSkin, -1.15 + k * 0.22, 0.65 - Math.abs(k - 2.5) * 0.025, (k % 2 ? 0.14 : -0.14));
      add(it.model, G.jaw, it.skin, 1.12, 0.12, 0);
      add(it.model, G.mouth, pink, 1.18, 0.225, 0);
      const tongue = add(it.model, G.sphere, M(0xc45a68, 0.7), 1.0, 0.235, 0); tongue.scale.set(0.42, 0.04, 0.16);
      it.teeth = [];
      for (let i = 0; i < CROC_TEETH; i++) {
        const t = crocTooth(i);
        const m = add(it.model, G.tooth, white, t.x, 0.31, t.z);
        m.userData.tooth = i;
        it.teeth.push(m);
      }
      it.white = white;
      it.jaw = new THREE.Group(); it.jaw.position.set(0.25, 0.4, 0);
      add(it.jaw, G.skull, it.skin, 0.87, 0.13, 0);
      add(it.jaw, G.mouth, pink, 0.93, 0.005, 0);
      for (let k = 0; k < 6; k++) for (const z of [-0.42, 0.42]) { const u = add(it.jaw, G.upTooth, white, 1.52 - k * 0.255, -0.05, z); u.rotation.x = Math.PI; }
      for (const z of [-0.32, 0.32]) {
        add(it.jaw, G.sphere, it.skin, 0.1, 0.27, z).scale.setScalar(0.17);
        add(it.jaw, G.sphere, white, 0.16, 0.31, z).scale.setScalar(0.11);
        add(it.jaw, G.sphere, black, 0.24, 0.32, z).scale.setScalar(0.05);
        add(it.jaw, G.sphere, black, 1.72, 0.25, z * 0.38).scale.setScalar(0.03);
      }
      it.model.add(it.jaw);
      it.jawA = o.bit ? 0.02 : CROC_OPEN;
      it.shake = 0;
    }
  }

  updateSpecial(it, o) {
    if (o.shape === 'tile') {
      it.backMat.color.set(o.color || '#1f6fd1');
      if (it.faceKey !== o.face) { it.faceKey = o.face; if (o.face) this.setMap(it.face, faceCanvas(o.face)); }
      it.fallTo = o.down ? Math.PI / 2 : 0;
    } else if (o.shape === 'car') {
      it.body.color.set(o.color || '#c0392b');
      it.pegs.forEach((p, k) => { p.visible = k < (o.pegs || 1); });
    } else if (o.shape === 'croc') {
      it.skin.color.set(o.color || '#3f8f3a');
      it.teeth.forEach((m, i) => { const on = !!o.teeth?.[i]; m.material = on ? it.toothOn : it.white; m.position.y = on ? 0.2 : 0.31; });
      if (o.bit && !it.bitWas) it.shake = 0.6;
      it.bitWas = !!o.bit;
      it.jawTo = o.bit ? 0.02 : CROC_OPEN;
    }
  }

  remove(id) {
    const it = this.items.get(id);
    if (!it) return;
    this.t.s3.remove(it.group);
    for (const m of it.mats) { m.map?.dispose(); m.dispose(); }
    if (it.empty) it.empty.geometry.dispose();
    if (it.disc) it.disc.geometry.dispose();
    for (const g of it.disposeGeo || []) g.dispose();
    it.sel.geometry.dispose();
    it.label?.remove();
    this.items.delete(id);
    this.t.dirty = true;
  }

  pickables() {
    const out = [];
    for (const it of this.items.values()) {
      if (it.kind === 'counter') out.push(it.disc, it.panel);
      else if (it.kind === 'piece') out.push(...it.parts);
      else { out.push(it.mesh); if (it.empty?.visible) out.push(it.empty); }
    }
    return out;
  }

  select(id) { for (const [oid, it] of this.items) it.sel.visible = oid === id; this.t.dirty = true; }
  setTarget(id, p) { const it = this.items.get(id); if (it) { it.target = { ...p }; this.t.dirty = true; } }
  dragTo(id, p) { const it = this.items.get(id); if (it) { it.target = { ...p }; it.pos = { ...p }; this.t.dirty = true; } }
  posOf(id) { const it = this.items.get(id); return it && it.pos; }

  // anima (deslizar, levantar ao arrastar, virar a carta); devolve true se mexeu algo
  loop(dt) {
    let moved = false;
    const drag = this.t.drag;
    for (const [id, it] of this.items) {
      const dx = it.target.x - it.pos.x, dz = it.target.z - it.pos.z;
      const liftTo = drag && drag.id === id && drag.moved ? 0.25 : 0;
      if (Math.abs(dx) + Math.abs(dz) > 1e-4 || Math.abs(liftTo - it.lift) > 1e-3) {
        const k = Math.min(1, dt * 16);
        it.pos.x += dx * k; it.pos.z += dz * k; it.lift += (liftTo - it.lift) * Math.min(1, dt * 14);
        moved = true;
      }
      if (it.hinge && Math.abs(it.fallTo - it.fall) > 1e-3) {
        it.fall += Math.sign(it.fallTo - it.fall) * Math.min(dt * 7, Math.abs(it.fallTo - it.fall));
        moved = true;
      }
      if (it.jaw && (Math.abs(it.jawTo - it.jawA) > 1e-3 || it.shake > 0)) {
        const closing = it.jawTo < it.jawA;
        it.jawA += (it.jawTo - it.jawA) * Math.min(1, dt * (closing ? 28 : 4));
        it.shake = Math.max(0, it.shake - dt);
        moved = true;
      }
      if (it.kind === 'card' && Math.abs(it.flipTo - it.flip) > 1e-3) {
        const step = dt * 9;
        it.flip += Math.sign(it.flipTo - it.flip) * Math.min(step, Math.abs(it.flipTo - it.flip));
        moved = true;
      }
    }
    return moved;
  }

  draw(camYaw, project) {
    for (const it of this.items.values()) {
      it.group.position.set(it.pos.x, 0, it.pos.z);
      if (it.kind === 'card') {
        const arc = Math.sin(it.flip) * it.d * 0.45;    // sobe no meio do giro
        it.flipper.position.y = it.baseY + it.lift + arc;
        it.flipper.rotation.z = it.flip;
      } else if (it.kind === 'counter') {
        it.group.position.y = it.baseY + it.lift;
        it.pivot.rotation.y = camYaw;
      } else if (it.kind === 'piece') {
        it.model.position.y = it.baseY + it.lift;
        it.crown.position.y = it.baseY + it.lift;
        if (it.pivot) { it.pivot.rotation.y = camYaw; it.hinge.rotation.x = it.fall; }
        if (it.jaw) { it.jaw.rotation.z = it.jawA; it.model.rotation.y = it.shake > 0 ? Math.sin(it.shake * 70) * 0.06 * it.shake : 0; }
      } else {
        if (it.mesh) it.mesh.position.y = it.baseY + it.lift;
      }
      it.sel.position.y = TOP + 0.003;
      if (it.label) {
        const top = (it.baseY || TOP) + 0.3;
        const v = project(it.pos.x, top, it.pos.z - it.d * 0.5);
        if (!v) { it.label.style.display = 'none'; continue; }
        it.label.style.display = '';
        it.label.style.transform = `translate(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px) translate(-50%, -100%)`;
      }
    }
  }
}
