// controls.js — entrada unificada: teclado + mouse (com pointer lock opcional) e toque
// (joystick virtual dinâmico, botões de ação, arrastar para câmera, pinça para zoom).

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyJ: 'attack', KeyQ: 'dodge', ControlLeft: 'dodge', KeyF: 'block', KeyE: 'interact', KeyV: 'mount',
  Digit1: 'skill0', Digit2: 'skill1', Digit3: 'skill2', Digit4: 'skill3', KeyR: 'potion', Digit5: 'potion', KeyT: 'potion2', Digit6: 'potion2',
  KeyZ: 'secret0', KeyX: 'secret1', KeyB: 'secret2',
};
const MENU_KEYS = { KeyI: 'inventory', KeyC: 'character', KeyK: 'skills', KeyL: 'quests', KeyM: 'map', KeyO: 'online', KeyP: 'profs', KeyG: 'social', KeyJ: 'journal', KeyY: 'collection', KeyU: 'spec', Escape: 'escape', KeyH: 'hideui', Enter: 'chat', Tab: 'camlock' };

export class Input {
  constructor(game, canvas) {
    this.game = game; this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.held = { attack: false, block: false };
    this.move = { x: 0, y: 0 }; this.run = false;
    this.camDX = 0; this.camDY = 0; this.zoom = 0;
    this.lastCamInput = 0;
    this.joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
    this.camPointers = new Map();
    this.pinchDist = 0;
    this.locked = false;
    this.enabled = true;
    this.touchMode = false;
    this._bind();
  }
  isTyping() { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); }
  _bind() {
    window.addEventListener('keydown', (e) => {
      if (this.isTyping()) { if (e.code === 'Escape') document.activeElement.blur(); return; }
      if (this.game.ui?.painterOpen) { if (e.code === 'Escape') this.game.ui.painter.close(); return; }
      if (MENU_KEYS[e.code]) { e.preventDefault(); if (!e.repeat) this.game.ui.hotkey(MENU_KEYS[e.code]); return; }
      const a = KEYMAP[e.code];
      if (!a) return;
      e.preventDefault();
      this.setTouchMode(false);
      if (!this.keys.has(e.code)) {
        this.pressed.add(a);
        if (a === 'attack') this.held.attack = true;
        if (a === 'block') this.held.block = true;
      }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      const a = KEYMAP[e.code];
      this.keys.delete(e.code);
      if (a === 'attack') { this.held.attack = false; this.pressed.add('attackUp'); }
      if (a === 'block') this.held.block = this._anyKey('block');
    });
    window.addEventListener('blur', () => { this.keys.clear(); this.held.attack = false; this.held.block = false; });

    const c = this.canvas;
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerdown', (e) => this._down(e));
    window.addEventListener('pointermove', (e) => this._moveEvt(e));
    window.addEventListener('pointerup', (e) => this._up(e));
    window.addEventListener('pointercancel', (e) => this._up(e));
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom += Math.sign(e.deltaY) * 0.9; }, { passive: false });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === c; });
    // Bloqueia gestos de zoom do Safari iOS
    for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => e.preventDefault());

    // Botões de toque com data-action
    for (const el of document.querySelectorAll('[data-action]')) {
      const action = el.dataset.action;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        el.classList.add('down');
        this.setTouchMode(e.pointerType !== 'mouse' || this.touchMode);
        this.game.audio.unlock();
        this.pressed.add(action);
        if (action === 'attack') this.held.attack = true;
        if (action === 'block') this.held.block = true;
      });
      const up = () => {
        el.classList.remove('down');
        if (action === 'attack' && this.held.attack) { this.held.attack = false; this.pressed.add('attackUp'); }
        if (action === 'block') this.held.block = false;
      };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    }
  }
  _anyKey(action) { for (const k of this.keys) if (KEYMAP[k] === action) return true; return false; }
  setTouchMode(v) {
    if (v === this.touchMode) return;
    this.touchMode = v;
    document.body.classList.toggle('touch', v);
    this.game.ui?.hideJoystick?.();
  }
  _down(e) {
    this.game.audio.unlock();
    if (!this.enabled) return;
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      this.setTouchMode(true);
      const w = window.innerWidth;
      const fixed = this.game.settings.joyFixed, base = fixed ? this.joyBase() : null;
      if (this.joy.id === null && (fixed ? Math.hypot(e.clientX - base.x, e.clientY - base.y) < 110 : e.clientX < w * 0.42)) {
        this.joy.id = e.pointerId; this.joy.x = 0; this.joy.y = 0;
        if (fixed) { this.joy.ox = base.x; this.joy.oy = base.y; this._moveEvt(e); }
        else { this.joy.ox = e.clientX; this.joy.oy = e.clientY; this.game.ui.showJoystick(e.clientX, e.clientY, 0, 0); }
      } else {
        this.camPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.camPointers.size === 2) { const [a, b] = [...this.camPointers.values()]; this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y); }
      }
      return;
    }
    // Mouse
    this.setTouchMode(false);
    if (e.button === 2) { this.held.block = true; return; }
    if (e.button !== 0) return;
    if (this.locked) { this.pressed.add('attack'); this.held.attack = true; return; }
    this.mouseDrag = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
  }
  _moveEvt(e) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      if (e.pointerId === this.joy.id) {
        let dx = e.clientX - this.joy.ox, dy = e.clientY - this.joy.oy;
        const R = 58, d = Math.hypot(dx, dy);
        if (d > R) {
          if (this.game.settings.joyFixed) { dx *= R / d; dy *= R / d; } // travado: a base não sai do lugar
          else { // joystick "arrasta" a base junto, mais natural no celular
            this.joy.ox += (dx / d) * (d - R); this.joy.oy += (dy / d) * (d - R);
            dx = e.clientX - this.joy.ox; dy = e.clientY - this.joy.oy;
          }
        }
        this.joy.x = dx / R; this.joy.y = dy / R;
        this.game.ui.showJoystick(this.joy.ox, this.joy.oy, dx, dy);
      } else if (this.camPointers.has(e.pointerId)) {
        const p = this.camPointers.get(e.pointerId);
        if (this.camPointers.size === 2) {
          p.x = e.clientX; p.y = e.clientY;
          const [a, b] = [...this.camPointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
          this.zoom -= (d - this.pinchDist) * 0.03; this.pinchDist = d;
        } else {
          this.camDX += (e.clientX - p.x) * 1.0; this.camDY += (e.clientY - p.y) * 1.0;
          p.x = e.clientX; p.y = e.clientY; this.lastCamInput = performance.now();
        }
      }
      return;
    }
    if (this.locked) { this.camDX += e.movementX * 0.8; this.camDY += e.movementY * 0.8; this.lastCamInput = performance.now(); return; }
    if (this.mouseDrag && (e.buttons & 1)) {
      const dx = e.clientX - this.mouseDrag.x, dy = e.clientY - this.mouseDrag.y;
      this.mouseDrag.moved += Math.abs(dx) + Math.abs(dy);
      this.camDX += dx; this.camDY += dy; this.lastCamInput = performance.now();
      this.mouseDrag.x = e.clientX; this.mouseDrag.y = e.clientY;
    }
  }
  _up(e) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      if (e.pointerId === this.joy.id) { this.joy.id = null; this.joy.x = 0; this.joy.y = 0; this.game.ui.hideJoystick(); }
      this.camPointers.delete(e.pointerId);
      return;
    }
    if (e.button === 2) { this.held.block = this._anyKey('block'); return; }
    if (e.button !== 0) return;
    if (this.locked) { if (this.held.attack) { this.held.attack = false; this.pressed.add('attackUp'); } return; }
    if (this.mouseDrag) {
      const md = this.mouseDrag; this.mouseDrag = null;
      if (md.moved < 6 && e.target === this.canvas) {
        this.pressed.add('attack'); this.pressed.add('attackUp');
        if ((this.game.settings.pointerLock || this.game.camera?.view === 'aim') && this.game.running) this.requestLock();
      }
    }
  }
  requestLock() {
    try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
  }
  // Chamado uma vez por quadro, antes da lógica.
  poll() {
    let x = 0, y = 0;
    if (this.keys.size) {
      if (this._anyKey('up')) y += 1; if (this._anyKey('down')) y -= 1;
      if (this._anyKey('left')) x -= 1; if (this._anyKey('right')) x += 1;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      this.run = this._anyKey('run') !== !!this.game.settings.autoRun;
    } else this.run = false;
    if (this.joy.id !== null) {
      x = this.joy.x; y = -this.joy.y;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      if (l < 0.12) { x = 0; y = 0; }
      this.run = l > 0.8;
    }
    this.move.x = x; this.move.y = y;
  }
  consume(a) { if (this.pressed.has(a)) { this.pressed.delete(a); return true; } return false; }
  peek(a) { return this.pressed.has(a); }
  endFrame() { this.pressed.clear(); this.camDX = 0; this.camDY = 0; this.zoom = 0; }
  // Posição do joystick travado (canto inferior esquerdo, respeitando a área segura do iPhone)
  joyBase() {
    const cs = getComputedStyle(document.documentElement);
    const sl = parseFloat(cs.getPropertyValue('--sl')) || 0, sb = parseFloat(cs.getPropertyValue('--sb')) || 0;
    const s = this.game.settings.joySize || 1;
    return { x: sl + 30 + 62 * s + 20, y: window.innerHeight - sb - 30 - 62 * s - 20 };
  }
  reset() { this.pressed.clear(); this.held.attack = false; this.held.block = false; this.keys.clear(); this.joy.id = null; this.camPointers.clear(); this.game.ui.hideJoystick(); }
}
