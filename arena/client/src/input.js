// Teclado + mouse e toque. O resto do jogo só lê: botões, eixo de movimento e ângulos da mira.
import { BTN } from '../../shared/config.js'; import { clamp } from '../../shared/math.js';
const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
const BTNS = { Space: BTN.JUMP, ShiftLeft: BTN.A1, ShiftRight: BTN.A1, KeyE: BTN.A2, KeyF: BTN.A3, KeyQ: BTN.A4, KeyR: BTN.RELOAD };
export const isTouch = () => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches;
export class Input {
  constructor(canvas, settings) {
    this.canvas = canvas; this.set = settings; this.keys = {}; this.b = 0; this.tb = 0; this.mx = 0; this.mz = 0; this.yaw = 0; this.pitch = 0; this.enabled = false; this.touch = isTouch(); this.locked = false; this.onKey = null; this.onLock = null;
    this.grip = 1; this.drag = 0; this.dragAt = -1e3;               // trava de mira: quanto o arrasto vale, quanto ele andou e quando foi o último
    addEventListener('keydown', e => { if (e.target.matches?.('input')) return; if (this.enabled && (e.code in KEYS || e.code in BTNS || e.code === 'Tab')) e.preventDefault(); if (!e.repeat) this.onKey?.(e.code, true); if (e.code in KEYS) this.keys[KEYS[e.code]] = 1; if (e.code in BTNS) this.b |= BTNS[e.code]; });
    addEventListener('keyup', e => { this.onKey?.(e.code, false); if (e.code in KEYS) this.keys[KEYS[e.code]] = 0; if (e.code in BTNS) this.b &= ~BTNS[e.code]; });
    addEventListener('blur', () => this.release());
    canvas.addEventListener('mousedown', e => { if (!this.enabled || this.touch) return; if (!this.locked && !this.free) { this.lock(); return; } if (e.button === 0) this.b |= BTN.PRIMARY; if (e.button === 2) this.b |= BTN.A3; });
    addEventListener('mouseup', e => { if (e.button === 0) this.b &= ~BTN.PRIMARY; if (e.button === 2) this.b &= ~BTN.A3; });
    addEventListener('contextmenu', e => { if (!e.target.matches?.('input')) e.preventDefault(); });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (this.locked) { this.fails = -99; this.free = false; } if (!this.locked) this.release(); this.onLock?.(this.locked); });
    addEventListener('mousemove', e => { this.cx = e.clientX / innerWidth; if ((this.locked || this.free) && this.enabled) this.turn(e.movementX, e.movementY, this.free ? 0.0045 : 0.0022); });
    document.addEventListener('pointerlockerror', () => this.refused()); document.addEventListener('mouseleave', () => { this.cx = 0.5; });
  }
  turn(dx, dy, k) { k *= this.set.sens; this.yaw -= dx * k; if (this.yaw > Math.PI) this.yaw -= Math.PI * 2; if (this.yaw < -Math.PI) this.yaw += Math.PI * 2; this.pitch = clamp(this.pitch - dy * k * (this.set.invert ? -1 : 1), -1.3, 1.3); }
  swipe(dx, dy) { const k = 0.0062; this.drag += Math.hypot(dx, dy) * k * this.set.sens; this.dragAt = performance.now(); this.turn(dx, dy, k * this.grip); }
  get dragging() { return performance.now() - this.dragAt < 220; }
  /** Algumas páginas incorporadas proíbem capturar o mouse: depois de duas recusas, a mira segue o cursor solto e continua girando nas bordas. */
  refused() { const t = performance.now(); if (!this.asked || t - (this.failT || -1e3) < 200) return; this.failT = t; this.fails = (this.fails || 0) + 1; if (this.fails >= 2) this.free = true; }
  lock() { if (!this.touch) { this.asked = navigator.userActivation?.isActive ?? true; try { const p = this.canvas.requestPointerLock?.(); p?.catch?.(() => this.refused()); } catch { this.refused(); } } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  release() { this.b = 0; this.keys = {}; this.tb = 0; this.mx = this.mz = 0; }
  /** Liga os controles de toque aos elementos da interface. */
  bindTouch(root) {
    const stick = root.querySelector('#stick'), knob = stick.firstElementChild, area = root.querySelector('#look'), left = root.querySelector('#move'); let sid = null, sx = 0, sy = 0; const looks = new Map(), pad = stick.parentNode, zoom = () => pad.home?.s || 1, R = 52, rest = () => { if (pad.home) { stick.style.left = pad.home.x + 'px'; stick.style.top = pad.home.y + 'px'; } };
    left.addEventListener('touchstart', e => { e.preventDefault(); if (sid !== null) return; const t = e.changedTouches[0]; sid = t.identifier; sx = t.clientX; sy = t.clientY; stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; stick.classList.add('on'); }, { passive: false });
    const move = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { const dx = t.clientX - sx, dy = t.clientY - sy, L = Math.hypot(dx, dy) || 1, k = Math.min(1, L / (R * zoom())); this.mx = dx / L * k; this.mz = -dy / L * k; knob.style.transform = `translate(${dx / L * k * R}px,${dy / L * k * R}px)`; } const o = looks.get(t.identifier); if (o) { this.swipe(t.clientX - o.x, t.clientY - o.y); o.x = t.clientX; o.y = t.clientY; } } };
    const end = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; this.mx = this.mz = 0; knob.style.transform = ''; stick.classList.remove('on'); rest(); } const o = looks.get(t.identifier); if (o) { looks.delete(t.identifier); if (o.b) { this.tb &= ~o.b; o.el.classList.remove('press'); } } } };
    addEventListener('touchmove', e => { if (sid !== null || looks.size) { if (e.cancelable) e.preventDefault(); move(e); } }, { passive: false }); addEventListener('touchend', end); addEventListener('touchcancel', end);
    area.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) looks.set(t.identifier, { x: t.clientX, y: t.clientY }); }, { passive: false });
    // segurar um botão e arrastar também gira a câmera
    for (const el of root.querySelectorAll('[data-btn]')) el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); const b = +el.dataset.btn; this.tb |= b; el.classList.add('press'); for (const t of e.changedTouches) looks.set(t.identifier, { x: t.clientX, y: t.clientY, b, el }); }, { passive: false });
  }
  read() {
    if (!this.enabled || (!this.touch && !this.locked && !this.free)) return { b: 0, mx: 0, mz: 0, yaw: this.yaw, pitch: this.pitch };
    if (this.free && !this.touch && this.cx !== undefined) { const c = this.cx, e = c < 0.08 ? c - 0.08 : c > 0.92 ? c - 0.92 : 0; if (e) this.turn(e * 90, 0, 0.0045); }
    const k = this.keys; let mx = (k.r ? 1 : 0) - (k.l ? 1 : 0) + this.mx, mz = (k.f ? 1 : 0) - (k.b ? 1 : 0) + this.mz; const L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; }
    return { b: this.b | this.tb, mx, mz, yaw: this.yaw, pitch: this.pitch };
  }
}
