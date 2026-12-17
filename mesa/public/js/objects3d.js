// Objetos da mesa na cena 3D: cartas (viram com animação), baralhos (altura conforme as cartas),
// marcadores (placa em pé, sempre de frente para quem olha) e anotações (papel em cima da mesa).
import * as THREE from './vendor/three.module.min.js';
import { h } from './util.js';
import { objSize, paintCard, paintBack, paintCounter, paintNote } from './objects.js';

const TOP = 0.1;                 // altura do tabuleiro (igual a BOARD_TOP da mesa)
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
    const { w, h: d } = objSize(o.kind, gw);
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
      const thick = Math.max(0.012 * gw, (o.count || 0) * 0.008 * gw);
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

  remove(id) {
    const it = this.items.get(id);
    if (!it) return;
    this.t.s3.remove(it.group);
    for (const m of it.mats) { m.map?.dispose(); m.dispose(); }
    if (it.empty) it.empty.geometry.dispose();
    if (it.disc) it.disc.geometry.dispose();
    it.sel.geometry.dispose();
    it.label?.remove();
    this.items.delete(id);
    this.t.dirty = true;
  }

  pickables() {
    const out = [];
    for (const it of this.items.values()) {
      if (it.kind === 'counter') out.push(it.disc, it.panel);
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
