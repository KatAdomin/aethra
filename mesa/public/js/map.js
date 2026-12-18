// Mapa: imagem enviada pelo mestre, grade opcional e tokens que dá para arrastar.
// Arrastar o fundo move a visão; roda do mouse ou pinça com dois dedos dá zoom.
import { h, $ } from './util.js';
import { woodTexture, WOOD_TILE } from './wood.js';
import { sfx } from './sounds.js';
import { objSize, cardNode, objectBar, openCard, pieceNode, openGames } from './objects.js';
import { CROC_TEETH, crocTooth } from './games.js';

// tamanho de desenho de cada objeto (depois é escalado para o tamanho na grade)
const OBJ_BASE = { card: 100, deck: 100, counter: 90, note: 160, piece: 100 };

export class MapView {
  constructor(app) {
    this.app = app;
    this.view = $('#mapView');
    this.world = $('#world');
    this.img = $('#mapImg');
    this.grid = $('#grid');
    this.layer = $('#tokens');
    this.empty = $('#mapEmpty');
    this.banner = $('#sceneBanner');
    this.bar = $('#tokenBar');
    this.cam = { x: 0, y: 0, z: 1 };
    this.scene = null;
    this.renderedSceneId = undefined;
    this.tokenEls = new Map();
    this.tokens = new Map();
    this.objEls = new Map();    // baralhos, cartas, marcadores e anotações
    this.objs = new Map();
    this.selected = null;
    this.drag = null;
    this.pointers = new Map();
    this.pinch = null;
    this.active = true;
    this.bind();
    // Mesa de madeira gerada na hora (sem baixar imagem). Ela anda e dá zoom junto com o mapa.
    woodTexture().then((url) => { if (url) { this.view.style.backgroundImage = `url("${url}")`; this.applyCam(); } });
  }

  // ---------- câmera ----------
  applyCam() {
    const { x, y, z } = this.cam;
    this.world.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
    this.world.style.setProperty('--gl', `${Math.max(1, 1.2 / z)}px`);
    const tile = Math.min(2600, Math.max(320, WOOD_TILE * z));
    this.view.style.backgroundSize = `${tile}px ${tile}px`;
    this.view.style.backgroundPosition = `${x}px ${y}px`;
  }

  toWorld(clientX, clientY) {
    const r = this.view.getBoundingClientRect();
    return { x: (clientX - r.left - this.cam.x) / this.cam.z, y: (clientY - r.top - this.cam.y) / this.cam.z };
  }

  zoomAt(clientX, clientY, factor) {
    const r = this.view.getBoundingClientRect();
    const z = Math.min(6, Math.max(0.05, this.cam.z * factor));
    const sx = clientX - r.left, sy = clientY - r.top;
    this.cam.x = sx - (sx - this.cam.x) * (z / this.cam.z);
    this.cam.y = sy - (sy - this.cam.y) * (z / this.cam.z);
    this.cam.z = z;
    this.applyCam();
  }

  zoomCenter(factor) {
    const r = this.view.getBoundingClientRect();
    this.zoomAt(r.left + r.width / 2, r.top + r.height / 2, factor);
  }

  fit() {
    if (!this.scene) return;
    const r = this.view.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const z = Math.min(r.width / this.scene.width, r.height / this.scene.height) * 0.95;
    this.cam = { z, x: (r.width - this.scene.width * z) / 2, y: (r.height - this.scene.height * z) / 2 };
    this.applyCam();
  }

  // Um lugar livre perto do centro da visão, para o token novo não cair em cima de outro.
  freeSpot() {
    const c = this.viewCenter();
    if (!this.scene) return c;
    const g = this.scene.gridSize;
    const taken = (x, y) => [...this.tokens.values()].some(t => t.sceneId === this.scene.id && Math.abs(t.x - x) < g * 0.6 && Math.abs(t.y - y) < g * 0.6);
    const sx = Math.floor(c.x / g) * g + g / 2, sy = Math.floor(c.y / g) * g + g / 2;
    for (let r = 0; r < 8; r++) {
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = sx + dx * g, y = sy + dy * g;
        if (x < 0 || y < 0 || x > this.scene.width || y > this.scene.height) continue;
        if (!taken(x, y)) return { x, y };
      }
    }
    return c;
  }

  viewCenter() {
    const r = this.view.getBoundingClientRect();
    const c = this.toWorld(r.left + r.width / 2, r.top + r.height / 2);
    if (!this.scene) return c;
    return {
      x: Math.min(this.scene.width, Math.max(0, c.x)),
      y: Math.min(this.scene.height, Math.max(0, c.y)),
    };
  }

  // ---------- desenho ----------
  // Liga ou desliga esta vista (a mesa 3D usa o mesmo espaço da tela).
  setActive(on) {
    this.active = on;
    if (on) { this.renderedSceneId = undefined; if (this.app.state) this.render(); }
    else { this.cancelDrag(); this.pointers.clear(); this.pinch = null; this.pan = null; this.world.style.display = 'none'; }
  }

  // Também usados pela mesa 3D.
  renderEmpty() {
    this.empty.style.display = 'flex';
    this.empty.replaceChildren(this.app.isMaster
      ? h('div', {}, h('p', {}, 'Nenhum mapa na mesa ainda.'), h('div', { class: 'empty-btns' },
        h('button', { class: 'btn primary', onclick: () => this.app.addMap() }, '+ Enviar um mapa'),
        h('button', { class: 'btn', onclick: () => openGames(this.app) }, '🎲 Jogos prontos')))
      : h('p', {}, 'O mestre ainda não colocou um mapa na mesa.'));
  }

  // Aviso para o mestre quando ele está olhando um mapa que os jogadores não veem.
  renderBanner(scene) {
    const st = this.app.state;
    if (scene && this.app.isMaster && st.activeSceneId !== scene.id) {
      const active = st.scenes.find(s => s.id === st.activeSceneId);
      this.banner.replaceChildren(
        h('span', {}, `Só você vê "${scene.name}". Os jogadores veem: ${active ? `"${active.name}"` : 'nenhum mapa'}.`),
        h('button', { class: 'btn small primary', onclick: () => this.app.net.send('scene.activate', { id: scene.id }) }, 'Mostrar aos jogadores'),
      );
      this.banner.classList.remove('hidden');
    } else this.banner.classList.add('hidden');
  }

  previewGrid(px) { this.grid.style.backgroundSize = `${px}px ${px}px`; }

  render() {
    if (!this.active) return;
    const st = this.app.state;
    const sceneId = this.app.viewSceneId();
    const scene = st.scenes.find(s => s.id === sceneId) || null;
    this.scene = scene;
    this.renderBanner(scene);

    if (!scene) {
      this.world.style.display = 'none';
      this.renderEmpty();
      this.renderedSceneId = null;
      this.select(null);
      return;
    }
    this.world.style.display = '';
    this.empty.style.display = 'none';

    if (this.renderedSceneId !== scene.id) {
      this.renderedSceneId = scene.id;
      this.img.src = scene.image;
      this.world.style.width = scene.width + 'px';
      this.world.style.height = scene.height + 'px';
      this.select(null);
      requestAnimationFrame(() => this.fit());
    }
    this.img.style.width = scene.width + 'px';
    this.img.style.height = scene.height + 'px';
    this.grid.style.display = scene.showGrid ? '' : 'none';
    this.grid.style.backgroundSize = `${scene.gridSize}px ${scene.gridSize}px`;
    this.grid.style.setProperty('--gc', scene.gridColor || 'rgba(0,0,0,0.35)');

    // tokens
    const list = st.tokens.filter(t => t.sceneId === scene.id);
    const seen = new Set();
    for (const t of list) {
      seen.add(t.id);
      this.tokens.set(t.id, t);
      let el = this.tokenEls.get(t.id);
      if (!el) {
        el = h('div', { class: 'token', 'data-id': t.id }, h('div', { class: 'token-img' }), h('div', { class: 'token-fx' }), h('div', { class: 'token-name' }));
        this.tokenEls.set(t.id, el);
        this.layer.append(el);
      }
      this.drawToken(el, t);
    }
    for (const [id, el] of this.tokenEls) {
      if (!seen.has(id)) { el.remove(); this.tokenEls.delete(id); this.tokens.delete(id); }
    }
    this.renderObjects(scene);
    if (this.selected && !this.tokens.has(this.selected) && !this.objs.has(this.selected)) this.select(null);
    else if (this.selected) this.renderBar();
  }

  // ---------- objetos (cartas, baralhos, marcadores, anotações) ----------
  renderObjects(scene) {
    const order = { note: 0, deck: 1, counter: 2, card: 3, piece: 4 };
    const list = (this.app.state.objects || []).filter(o => o.sceneId === scene.id)
      .sort((a, b) => order[a.kind] - order[b.kind] || (a.z || 0) - (b.z || 0));
    const seen = new Set();
    list.forEach((o, i) => {
      seen.add(o.id);
      this.objs.set(o.id, o);
      let el = this.objEls.get(o.id);
      if (!el) {
        el = h('div', { class: `obj obj-${o.kind}`, 'data-id': o.id }, h('div', { class: 'obj-in' }));
        this.objEls.set(o.id, el);
        this.layer.prepend(el);
      }
      el.style.zIndex = String(1 + i);
      this.drawObj(el, o);
    });
    for (const [id, el] of this.objEls) if (!seen.has(id)) { el.remove(); this.objEls.delete(id); this.objs.delete(id); }
  }

  drawObj(el, o) {
    const g = this.scene.gridSize;
    const { w, h: hh } = objSize(o.kind, g, o);
    const dragging = this.drag && this.drag.id === o.id;
    const x = dragging ? this.drag.x : o.x, y = dragging ? this.drag.y : o.y;
    el.style.width = w + 'px'; el.style.height = hh + 'px';
    el.style.transform = `translate(${x - w / 2}px, ${y - hh / 2}px)`;
    el.classList.toggle('movable', !!o.movable);
    el.classList.toggle('selected', this.selected === o.id);
    const inner = el.firstChild;
    const base = OBJ_BASE[o.kind];
    inner.style.transform = o.kind === 'piece' ? '' : `scale(${w / base})`;
    const key = JSON.stringify([o.kind, o.title, o.text, o.image, o.color, o.faceUp, o.peek, o.value, o.name, o.count, o.back, o.vis, o.face, o.shape, o.crown, o.label, o.down, o.pegs, o.teeth, o.bit]);
    if (inner.dataset.key === key) return;
    inner.dataset.key = key;
    if (o.kind === 'card') inner.replaceChildren(cardNode(o));
    else if (o.kind === 'piece') inner.replaceChildren(pieceNode(o));
    else if (o.kind === 'deck') {
      const top = cardNode({ back: o.back, deckName: o.name }, { back: true });
      inner.replaceChildren(h('div', { class: 'deck-stack', style: { '--depth': Math.min(8, Math.ceil(o.count / 6)) + 'px' } }, o.count ? top : h('div', { class: 'deck-empty' }, 'vazio')),
        h('span', { class: 'deck-count' }, String(o.count)));
    } else if (o.kind === 'counter') {
      inner.replaceChildren(h('div', { class: 'counter-chip', style: { '--cc': o.color } }, h('small', {}, o.name || ''), h('b', {}, String(o.value))));
    } else {
      inner.replaceChildren(h('div', { class: 'note-paper', style: { background: o.color } },
        o.title ? h('b', {}, o.title) : null, h('p', {}, o.text || ''), o.vis === 'me' ? h('small', {}, '🔒 só você') : null));
    }
  }

  drawToken(el, t) {
    const g = this.scene.gridSize;
    const px = t.size * g;
    const dragging = this.drag && this.drag.id === t.id;
    const x = dragging ? this.drag.x : t.x, y = dragging ? this.drag.y : t.y;
    el.style.width = el.style.height = px + 'px';
    el.style.transform = `translate(${x - px / 2}px, ${y - px / 2}px)`;
    el.classList.toggle('movable', !!t.movable);
    el.classList.toggle('ghost', !!t.hidden);
    el.classList.toggle('mine', t.ownerId === this.app.state.you);
    el.classList.toggle('selected', this.selected === t.id);
    const owner = this.app.state.players.find(p => p.id === t.ownerId);
    el.style.setProperty('--ring', owner ? owner.color : '#d8c7a0');
    const imgEl = el.firstChild;
    const bg = t.image ? `url("${t.image}")` : '';
    if (imgEl.dataset.bg !== bg) {
      imgEl.dataset.bg = bg;
      imgEl.style.backgroundImage = bg;
      imgEl.textContent = t.image ? '' : (t.name || '?').trim().slice(0, 2).toUpperCase();
    }
    el.lastChild.textContent = t.name || '';
    // buffs (▲) e debuffs (▼) visíveis no token
    const fx = el.children[1];
    const key = JSON.stringify(t.effects || []);
    if (fx.dataset.key !== key) {
      fx.dataset.key = key;
      const buffs = (t.effects || []).filter(e => e.kind === 'buff'), debuffs = (t.effects || []).filter(e => e.kind === 'debuff');
      fx.replaceChildren(
        buffs.length ? h('span', { class: 'b' }, '▲', buffs.length > 1 ? buffs.length : '') : '',
        debuffs.length ? h('span', { class: 'd' }, '▼', debuffs.length > 1 ? debuffs.length : '') : '');
      el.title = (t.effects || []).map(e => `${e.kind === 'buff' ? '▲' : '▼'} ${e.name}`).join('\n');
    }
    el.lastChild.style.fontSize = Math.max(11, Math.min(18, g * 0.22)) / Math.max(0.6, Math.min(1.5, this.cam.z)) + 'px';
  }

  moveTokenRemote(id, x, y) {
    const o = this.objs.get(id);
    if (o) {
      o.x = x; o.y = y;
      const live = (this.app.state.objects || []).find(k => k.id === id);
      if (live) { live.x = x; live.y = y; }
      if (this.drag && this.drag.id === id) return;
      const el = this.objEls.get(id);
      if (el) { el.classList.add('glide'); this.drawObj(el, o); clearTimeout(el._g); el._g = setTimeout(() => el.classList.remove('glide'), 160); }
      return;
    }
    const t = this.tokens.get(id);
    if (!t) return;
    t.x = x; t.y = y;
    const live = this.app.state.tokens.find(k => k.id === id);
    if (live) { live.x = x; live.y = y; }
    if (this.drag && this.drag.id === id) return;
    const el = this.tokenEls.get(id);
    if (el) { el.classList.add('glide'); this.drawToken(el, t); clearTimeout(el._g); el._g = setTimeout(() => el.classList.remove('glide'), 160); }
  }

  // ---------- seleção e barra do token ----------
  select(id) {
    this.selected = id;
    for (const [tid, el] of this.tokenEls) el.classList.toggle('selected', tid === id);
    for (const [oid, el] of this.objEls) el.classList.toggle('selected', oid === id);
    this.renderBar();
  }

  renderBar() {
    const o = this.selected && this.objs?.get(this.selected);
    if (o) { this.bar.replaceChildren(...objectBar(this.app, o, this)); this.bar.classList.remove('hidden'); return; }
    const t = this.selected && this.tokens.get(this.selected);
    if (!t) { this.bar.classList.add('hidden'); return; }
    const app = this.app;
    const isM = app.isMaster;
    const sheet = t.sheetId && app.state.sheets.find(s => s.id === t.sheetId);
    const items = [h('b', {}, t.name || 'Token')];
    for (const e of t.effects || []) items.push(h('span', { class: `fx ${e.kind}${e.secret ? ' secret' : ''}` }, `${e.kind === 'buff' ? '▲' : '▼'} ${e.name}`));
    if (sheet) items.push(h('button', { class: 'btn small', onclick: () => app.sheets.open(sheet.id) }, 'Ficha'));
    if (isM) {
      items.push(
        h('button', { class: 'btn small', title: 'Diminuir', onclick: () => app.net.send('token.update', { id: t.id, patch: { size: Math.max(0.25, t.size <= 1 ? t.size / 2 : t.size - 1) } }) }, '−'),
        h('span', { class: 'size' }, `${t.size}×`),
        h('button', { class: 'btn small', title: 'Aumentar', onclick: () => app.net.send('token.update', { id: t.id, patch: { size: Math.min(12, t.size < 1 ? t.size * 2 : t.size + 1) } }) }, '+'),
        h('button', { class: 'btn small', onclick: () => app.net.send('token.update', { id: t.id, patch: { hidden: !t.hidden } }) }, t.hidden ? 'Revelar' : 'Esconder'),
      );
    }
    if (isM || (t.movable && t.ownerId === app.state.you)) {
      items.push(h('button', { class: 'btn small danger', onclick: () => { app.net.send('token.remove', { id: t.id }); this.select(null); } }, 'Tirar do mapa'));
    }
    if (!isM && !t.movable) items.push(h('span', { class: 'muted' }, 'Só o mestre move'));
    items.push(h('button', { class: 'btn small ghost', onclick: () => this.select(null) }, '✕'));
    this.bar.replaceChildren(...items);
    this.bar.classList.remove('hidden');
  }

  // ---------- entrada ----------
  bind() {
    const v = this.view;
    v.addEventListener('wheel', (e) => {
      if (!this.active) return;
      e.preventDefault();
      this.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
    }, { passive: false });

    // Safari (iPhone/iPad): impede o zoom da página inteira quando a pinça é no mapa.
    for (const g of ['gesturestart', 'gesturechange']) v.addEventListener(g, (e) => e.preventDefault());

    v.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      if (e.target.closest('.token-bar, .map-tools, .scene-banner, .requests, .map-empty button, .hand-panel')) return;
      if (!this.scene) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      v.setPointerCapture(e.pointerId);

      if (this.pointers.size === 2) {           // começou uma pinça: cancela arrasto
        this.cancelDrag();
        const [a, b] = [...this.pointers.values()];
        this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
        this.pan = null;
        return;
      }
      // Com tokens empilhados, o toque fica com o primeiro que a pessoa pode mover.
      const stack = (document.elementsFromPoint ? document.elementsFromPoint(e.clientX, e.clientY) : [e.target])
        .map(el => el.closest && el.closest('.token, .obj')).filter(Boolean);
      const thing = (el) => this.tokens.get(el.dataset.id) || this.objs.get(el.dataset.id);
      const tokEl = stack.find(el => thing(el)?.movable) || stack[0] || null;
      if (tokEl && tokEl.classList.contains('obj')) {
        const o = this.objs.get(tokEl.dataset.id);
        if (o && o.movable) {
          const w = this.toWorld(e.clientX, e.clientY);
          this.drag = { id: o.id, obj: true, el: tokEl, ox: w.x - o.x, oy: w.y - o.y, x: o.x, y: o.y, moved: false, sx: e.clientX, sy: e.clientY, last: 0 };
          tokEl.classList.add('dragging');
          return;
        }
        this.clickToken = o ? o.id : null;
      } else if (tokEl) {
        const t = this.tokens.get(tokEl.dataset.id);
        if (t && t.movable) {
          const w = this.toWorld(e.clientX, e.clientY);
          this.drag = { id: t.id, el: tokEl, ox: w.x - t.x, oy: w.y - t.y, x: t.x, y: t.y, moved: false, sx: e.clientX, sy: e.clientY, last: 0 };
          tokEl.classList.add('dragging');
          return;
        }
        this.clickToken = t ? t.id : null;
      } else this.clickToken = null;
      this.pan = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, moved: false };
    });

    v.addEventListener('pointermove', (e) => {
      if (!this.active || !this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.pinch && this.pointers.size >= 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        this.cam.x += cx - this.pinch.cx;
        this.cam.y += cy - this.pinch.cy;
        this.zoomAt(cx, cy, d / (this.pinch.d || d));
        this.pinch = { d, cx, cy };
        return;
      }
      if (this.drag) {
        const d = this.drag;
        if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
        if (!d.moved) sfx.pick();
        d.moved = true;
        const w = this.toWorld(e.clientX, e.clientY);
        d.x = Math.min(this.scene.width, Math.max(0, w.x - d.ox));
        d.y = Math.min(this.scene.height, Math.max(0, w.y - d.oy));
        if (d.obj) this.drawObj(d.el, this.objs.get(d.id)); else this.drawToken(d.el, this.tokens.get(d.id));
        const now = performance.now();
        if (now - d.last > 60) { d.last = now; this.app.net.send('token.move', { id: d.id, x: Math.round(d.x), y: Math.round(d.y) }); }
        return;
      }
      if (this.pan) {
        const dx = e.clientX - this.pan.x, dy = e.clientY - this.pan.y;
        if (!this.pan.moved && Math.hypot(dx, dy) < 4) return;
        this.pan.moved = true;
        this.cam.x = this.pan.cx + dx;
        this.cam.y = this.pan.cy + dy;
        this.applyCam();
      }
    });

    const end = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      if (this.pinch) { if (this.pointers.size < 2) this.pinch = null; this.pan = null; return; }
      if (this.drag) {
        const d = this.drag;
        this.drag = null;
        d.el.classList.remove('dragging');
        if (d.obj) {
          const o = this.objs.get(d.id);
          if (!d.moved) {
            // tocar de novo numa carta já selecionada abre a carta
            if (this.selected === d.id && o?.kind === 'card' && (o.faceUp || o.peek)) openCard(this.app, o, 'table');
            tapPiece(this.app, o, this.selected === d.id, crocToothNear(o, d.ox, d.oy, this.scene.gridSize));
            this.select(d.id); return;
          }
          if (o?.kind === 'piece' && o.snap) Object.assign(d, snapPiece(this.scene, d.x, d.y));
          if (o) { o.x = Math.round(d.x); o.y = Math.round(d.y); this.drawObj(d.el, o); }
          const live = (this.app.state.objects || []).find(k => k.id === d.id);
          if (live) { live.x = Math.round(d.x); live.y = Math.round(d.y); }
          this.app.net.send('token.move', { id: d.id, x: Math.round(d.x), y: Math.round(d.y), final: true }); sfx.drop();
          this.select(d.id);
          return;
        }
        const t = this.tokens.get(d.id);
        if (!d.moved) { this.select(d.id); return; }
        let { x, y } = d;
        if (this.scene.snap && t) {
          const g = this.scene.gridSize, half = (t.size * g) / 2;
          const step = t.size < 1 ? g * t.size : g;
          x = Math.round((x - half) / step) * step + half;
          y = Math.round((y - half) / step) * step + half;
          x = Math.min(this.scene.width, Math.max(0, x));
          y = Math.min(this.scene.height, Math.max(0, y));
        }
        if (t) { t.x = x; t.y = y; this.drawToken(d.el, t); }
        const live = this.app.state.tokens.find(k => k.id === d.id);
        if (live) { live.x = x; live.y = y; }
        this.app.net.send('token.move', { id: d.id, x: Math.round(x), y: Math.round(y), final: true }); sfx.drop();
        this.select(d.id);
        return;
      }
      if (this.pan && !this.pan.moved) this.select(this.clickToken || null);
      this.pan = null;
    };
    v.addEventListener('pointerup', end);
    v.addEventListener('pointercancel', (e) => { this.cancelDrag(); end(e); });
  }

  cancelDrag() {
    if (!this.drag) return;
    const d = this.drag;
    this.drag = null;
    d.el.classList.remove('dragging');
    if (d.obj) { const o = this.objs.get(d.id); if (o) this.drawObj(d.el, o); return; }
    const t = this.tokens.get(d.id);
    if (t) this.drawToken(d.el, t);
  }
}

// peça de jogo pronto (damas, xadrez): encaixa no centro da casa
// Toque numa peça: no jacaré, aperta o dente tocado; num rosto já selecionado, abaixa ou levanta
export function tapPiece(app, o, wasSelected, tooth) {
  if (!o || o.kind !== 'piece' || !o.editable) return;
  if (o.shape === 'croc' && tooth != null && !o.bit && !o.teeth?.[tooth]) app.net.send('croc.press', { id: o.id, tooth });
  else if (o.shape === 'tile' && wasSelected) app.net.send('obj.update', { id: o.id, patch: { down: !o.down } });
}
function crocToothNear(o, dx, dy, g) {
  if (o?.shape !== 'croc') return null;
  let best = null, bd = 0.2 * g;
  for (let i = 0; i < CROC_TEETH; i++) {
    const t = crocTooth(i), dd = Math.hypot(t.x * g - dx, t.z * g - dy);
    if (dd < bd) { bd = dd; best = i; }
  }
  return best;
}

export function snapPiece(sc, x, y) {
  const g = sc.gridSize;
  return { x: Math.min(sc.width - g / 2, Math.max(g / 2, Math.floor(x / g) * g + g / 2)), y: Math.min(sc.height - g / 2, Math.max(g / 2, Math.floor(y / g) * g + g / 2)) };
}
