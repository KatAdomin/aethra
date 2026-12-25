// ENTRADA — teclado + mouse no computador; joystick, arrasto e botões no celular.
import { toque } from './engine.js';
const $ = (s) => document.querySelector(s);
export const entrada = {
  mx: 0, my: 0, dx: 0, dy: 0, corre: false, tecla: {}, sens: 1, ativo: false, bola: false, travou: false, girando: false,
  _e: false, _chute: false, _passe: false, _pulo: false, _miado: false, gato: false, aoPausar: null, aoAvancar: null, aoInventario: null, aoSkate: null, aoLuz: null,
  pega(n) { const k = '_' + n, v = this[k]; this[k] = false; return v; },
  limpar() { this.dx = this.dy = 0; this._e = this._chute = this._passe = this._pulo = this._miado = false; },
  zerar() { this.tecla = {}; this.limpar(); soltar(); },
  olhar() { const r = [this.dx, this.dy]; this.dx = this.dy = 0; return r; },
  mover() {
    if (joy.id !== null) return [joy.x, joy.y];
    const t = this.tecla, x = (t.KeyD || t.ArrowRight ? 1 : 0) - (t.KeyA || t.ArrowLeft ? 1 : 0), y = (t.KeyW || t.ArrowUp ? 1 : 0) - (t.KeyS || t.ArrowDown ? 1 : 0), l = Math.hypot(x, y) || 1; return [x / l, y / l];
  },
  correndo() { return this.tecla.ShiftLeft || this.tecla.ShiftRight || this.corre || (joy.id !== null && joy.f > 1.35); },
  travar() { if (toque) return; try { const p = cv.requestPointerLock?.(); p?.catch?.(() => { }); } catch { } },
  destravar() { if (document.pointerLockElement) { this._nosso = true; document.exitPointerLock(); } },
};
const joy = { id: null, x: 0, y: 0, f: 0, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0 };
let cv;
function soltar() { joy.id = null; joy.x = joy.y = joy.f = 0; look.id = null; entrada.corre = false; $('#joy')?.classList.remove('on'); $('#b-corre')?.classList.remove('on'); }
export function iniciarEntrada(canvas) {
  cv = canvas; const e = entrada;
  addEventListener('keydown', (ev) => {
    if (ev.repeat) { if (ev.code === 'Space' || ev.code.startsWith('Arrow')) ev.preventDefault(); return; }
    if (ev.target.closest?.('input,select')) return;
    e.tecla[ev.code] = true; if (ev.code === 'Escape' || ev.code === 'KeyP') { e.aoPausar?.(); return; } if (ev.code === 'KeyI') { e.aoInventario?.(); return; } if (ev.code === 'KeyF') { e.aoSkate?.(); return; } if (ev.code === 'KeyL') { e.aoLuz?.(); return; }
    if (e.aoTecla?.(ev.code)) { ev.preventDefault(); return; }
    if (e.gato && !ev.target.closest?.('button') && (ev.code === 'Space' || ev.code === 'KeyQ')) { ev.preventDefault(); if (ev.code === 'KeyQ' || !e.aoAvancar?.()) e[ev.code === 'KeyQ' ? '_miado' : '_pulo'] = true; return; }
    if (['KeyE', 'Enter', 'Space'].includes(ev.code)) { if (ev.target.closest?.('button')) return; ev.preventDefault(); if (!e.aoAvancar?.() && ev.code === 'KeyE') e._e = true; }
    if (/^Digit[1-4]$/.test(ev.code)) e.aoNumero?.(+ev.code.slice(5) - 1);
  });
  addEventListener('keyup', (ev) => { e.tecla[ev.code] = false; });
  addEventListener('blur', () => e.zerar()); addEventListener('contextmenu', (ev) => ev.preventDefault());
  document.addEventListener('pointerlockchange', () => { const on = !!document.pointerLockElement; if (!on && !e._nosso && e.ativo) e.aoPausar?.(); e._nosso = false; });
  addEventListener('mousemove', (ev) => { if (document.pointerLockElement || (e.arrasta && !toque)) { e.dx += Math.max(-120, Math.min(120, ev.movementX)) * .0022 * e.sens; e.dy += Math.max(-120, Math.min(120, ev.movementY)) * .0022 * e.sens; } });
  canvas.addEventListener('mousedown', (ev) => {
    if (toque || !e.ativo) return; if (!document.pointerLockElement) { e.travar(); e.arrasta = true; }
    if (e.aoAvancar?.()) return; if (e.gato && document.pointerLockElement && ev.button === 0) e._miado = true; if (e.bola) { if (ev.button === 0) e._chute = true; if (ev.button === 2) e._passe = true; }
  });
  addEventListener('mouseup', () => { e.arrasta = false; });
  // toque
  const est = $('#joy'), pino = $('#joy i');
  canvas.addEventListener('touchstart', (ev) => {
    ev.preventDefault(); if (e.aoAvancar?.()) return; if (!e.ativo) return;
    for (const t of ev.changedTouches) {
      if (!e.girando && t.clientX < innerWidth * .45 && joy.id === null) { joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.x = joy.y = 0; est.style.left = t.clientX + 'px'; est.style.top = t.clientY + 'px'; pino.style.transform = ''; est.classList.add('on'); }
      else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; }
    }
  }, { passive: false });
  addEventListener('touchmove', (ev) => {
    for (const t of ev.changedTouches) {
      if (t.identifier === joy.id) { let x = t.clientX - joy.ox, y = t.clientY - joy.oy; const l = Math.hypot(x, y), R = 52; joy.f = l / R; if (l > R) { x *= R / l; y *= R / l; } pino.style.transform = `translate(${x}px,${y}px)`; const k = Math.min(1, l / R), d = k < .15 ? 0 : 1; joy.x = x / R * d; joy.y = -y / R * d; }
      else if (t.identifier === look.id) { e.dx += (t.clientX - look.x) * .0062 * e.sens; e.dy += (t.clientY - look.y) * .0056 * e.sens; look.x = t.clientX; look.y = t.clientY; }
    }
  }, { passive: true });
  const fim = (ev) => { for (const t of ev.changedTouches) { if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = joy.f = 0; est.classList.remove('on'); } if (t.identifier === look.id) look.id = null; } };
  addEventListener('touchend', fim); addEventListener('touchcancel', fim);
  const bt = (id, f, up) => { const b = $(id); b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); f(b); }); if (up) for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => up(b)); };
  bt('#b-acao', () => { if (!e.aoAvancar?.()) e._e = true; }); bt('#b-corre', (b) => { e.corre = !e.corre; b.classList.toggle('on', e.corre); }); bt('#b-skate', () => e.aoSkate?.()); bt('#b-luz', () => e.aoLuz?.()); bt('#b-chute', () => { e._chute = true; }); bt('#b-passe', () => { e._passe = true; }); bt('#b-pulo', () => { e._pulo = true; }); bt('#b-miau', () => { e._miado = true; });
  $('#b-inv').addEventListener('click', (ev) => { ev.stopPropagation(); e.aoInventario?.(); });
  $('#b-pausa').addEventListener('click', (ev) => { ev.stopPropagation(); e.aoPausar?.(); });
}
