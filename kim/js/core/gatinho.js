// O GATO NAS MÃOS DO JOGADOR — câmera baixa por trás, corrida, pulo, miado. Passa por entre as tábuas das cercas e sobe onde ninguém alcança.
import { THREE, clamp, mix } from './kit.js';
import { engine } from './engine.js';
import { entrada } from './input.js';
import { jogador } from './player.js';
import { audio } from './audio.js';
import { ui } from './ui.js';
const PI = Math.PI, E = Math.exp, RAIO = .17, DEGRAU = .22, SALTO = 3.15, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class GatoJogavel {
  constructor(d, w, g, { yaw = 0, limite = null, aoMiar = null, corre = 6 } = {}) {
    Object.assign(this, { d, w, g, yaw, limite, aoMiar, vmax: corre }); this.pitch = .2; this.vel = 0; this.vy = 0; this.chao = true; this.voo = null; this.parado = 0; this.on = true; this.acoes = []; this.dist = 2.7; this.passo = 0; g.guiado = true; g.cam = null; g.g.rotation.order = 'YXZ'; g.olhar(null).por('pe'); this.espera = 0; this.tm = 0; this.C = new THREE.Vector3(); this.novo = true;
    this.prende(true); d.processo((dt) => { if (this.on === null) return true; if (this.on) this.quadro(dt); }).catch(() => { });
  }
  get p() { return this.g.p; }
  prende(on) { this.on = on; if (on) { this.d.controle(true); jogador.cutscene(); engine.ajustaFov(62); ui.gato(true); this.w.acoes = () => this.interage(); this.novo = true; entrada.limpar(); } else { ui.gato(false); this.w.acoes = null; this.d.controle(false); jogador.cutscene(); this.vel = 0; } }
  fim() { this.prende(false); this.on = null; this.g.guiado = false; this.g.g.rotation.x = 0; }
  // altura do que está embaixo de (x, z), até ymax
  apoio(x, z, ymax) { const w = this.w; let g = typeof w.piso === 'function' ? w.piso(x, z) : w.piso; for (const s of w.solidos) if (!s.off && !s.vaza && s.mx[1] <= ymax && s.mx[1] > g && x > s.mn[0] - .04 && x < s.mx[0] + .04 && z > s.mn[2] - .04 && z < s.mx[2] + .04) g = s.mx[1]; for (const t of w.telhados || []) if (Math.abs(x - t.x) < t.w && Math.abs(z - t.z) < t.d) { const y = t.y + t.inc * (z - t.z); if (y <= ymax && y > g) g = y; } return g; }
  colide(x, y, z) {
    for (let k = 0; k < 3; k++) { let m = false; for (const s of this.w.solidos) { if (s.off || s.vaza || s.mx[1] <= y + DEGRAU || s.mn[1] >= y + .36) continue; const cx = clamp(x, s.mn[0], s.mx[0]), cz = clamp(z, s.mn[2], s.mx[2]), dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz); if (l >= RAIO) continue; m = true; if (l > 1e-5) { x = cx + dx / l * RAIO; z = cz + dz / l * RAIO; } else { const a = [x - s.mn[0], s.mx[0] - x, z - s.mn[2], s.mx[2] - z], i = a.indexOf(Math.min(...a)); if (i === 0) x = s.mn[0] - RAIO; else if (i === 1) x = s.mx[0] + RAIO; else if (i === 2) z = s.mn[2] - RAIO; else z = s.mx[2] + RAIO; } } for (const c of this.w.circulos) { if (c.off || c.y1 <= y + DEGRAU || c.y0 > y + .4) continue; const dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz), R = c.r + RAIO; if (l < R && l > 1e-5) { x = c.x + dx / l * R; z = c.z + dz / l * R; m = true; } } if (!m) break; }
    const L = this.limite || this.w.limite; return L ? [clamp(x, L[0], L[2]), clamp(z, L[1], L[3])] : [x, z];
  }
  // procura um lugar alto logo à frente. Devolve onde as patas vão parar
  alvoAlto(dir) {
    const p = this.p; for (const a of [0, .3, -.3, .6, -.6]) { const s = Math.sin(dir + a), c = Math.cos(dir + a); for (let l = .3; l < 2.5; l += .14) { const x = p.x + s * l, z = p.z + c * l, y = this.apoio(x, z, p.y + SALTO); if (y < p.y + .32) continue; let X = x, Z = z, Y = y; for (const q of [.34, .2]) { const y2 = this.apoio(x + s * q, z + c * q, p.y + SALTO); if (Math.abs(y2 - y) < .16) { X = x + s * q; Z = z + c * q; Y = y2; break; } } return [X, Y, Z]; } } return null;
  }
  pula() {
    const p = this.p, dir = this.g.g.rotation.y, a = this.alvoAlto(dir); audio.sfx('pano', null, { v: .05 }); if (a) { const h = a[1] - p.y; this.voo = { t: 0, d: .3 + h * .085, a: [p.x, p.y, p.z], b: a, h: .3 + h * .06 }; this.g.g.rotation.y = Math.atan2(a[0] - p.x, a[2] - p.z); } else { this.vy = 4.7; this.chao = false; }
  }
  quadro(dt) {
    const g = this.g, p = this.p, G = g.g.rotation, livre = this.d.livre; const [dx, dy] = entrada.olhar(); if (livre) { this.yaw -= dx; this.pitch = clamp(this.pitch + dy, -.12, 1.1); } this.espera -= dt; this.tm -= dt;
    if (livre && entrada.pega('miado') && this.tm <= 0) { this.tm = .7; g.miau(); this.aoMiar?.(p); }
    if (this.voo) { const v = this.voo; v.t += dt; const k = clamp(v.t / v.d), y = mix(v.a[1], v.b[1], Math.sin(k * 1.5708)) + Math.sin(k * PI) * v.h; p.set(mix(v.a[0], v.b[0], k), y, mix(v.a[2], v.b[2], k)); G.x = mix(-.95, .3, k); g.v = 3; if (k >= 1) { p.y = v.b[1]; this.voo = null; this.chao = true; this.vy = 0; audio.sfx('tapa', p.toArray(), { v: .07 }); } entrada.pega('pulo'); }
    else {
      const [ix, iy] = livre ? entrada.mover() : [0, 0], F = Math.hypot(ix, iy) > .1, cor = entrada.correndo(), alvoV = F ? (cor ? this.vmax : 2.5) : 0; this.vel = mix(this.vel, alvoV, 1 - E(-dt * (alvoV > this.vel ? 7 : 10)));
      if (F) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), vx = ix * c - iy * s, vz = -ix * s - iy * c, q = Math.atan2(vx, vz); G.y += ang(q - G.y) * (1 - E(-dt * 12)); this.dir = q; this.parado = 0; g.por('pe'); } else { this.parado += dt; if (this.parado > 2.5 && this.chao) g.por('senta'); }
      if (entrada.pega('pulo') && livre && this.chao) { g.por('pe'); this.pula(); if (this.voo) { this.camera(dt); return; } }
      const d = this.vel * dt, n = Math.max(1, Math.ceil(d / .1)), ax = p.x, az = p.z, dir = this.dir ?? G.y; let x = p.x, z = p.z, y = p.y; for (let i = 0; i < n; i++) { [x, z] = this.colide(x + Math.sin(dir) * d / n, y, z + Math.cos(dir) * d / n); const h = this.apoio(x, z, y + DEGRAU); if (this.vy <= 0 && h >= y - .06 - (this.chao ? .12 : 0)) { if (!this.chao && this.vy < -2) audio.sfx('tapa', [x, h, z], { v: .06 }); y = h; this.vy = 0; this.chao = true; } else { this.chao = false; this.vy -= 13 * dt / n; const ny = y + this.vy * dt / n; if (ny < h) { audio.sfx('tapa', [x, h, z], { v: .06 }); y = h; this.vy = 0; this.chao = true; } else y = ny; } }
      p.set(x, y, z); const real = Math.hypot(x - ax, z - az) / Math.max(dt, .001); g.v = this.chao ? Math.min(real, 4.6) : 2; G.x = mix(G.x, this.chao ? 0 : clamp(-this.vy * .13, -.6, .6), 1 - E(-dt * 12)); this.passo += real * dt; if (this.chao && this.passo > (cor ? .9 : .5)) { this.passo = 0; audio.passo(this.w.superficie(x, y, z), cor ? .28 : .13); }
    }
    this.camera(dt);
  }
  dentro(x, y, z) { for (const s of this.w.solidos) if (!s.off && !s.vaza && y > s.mn[1] - .1 && y < s.mx[1] + .1 && x > s.mn[0] - .12 && x < s.mx[0] + .12 && z > s.mn[2] - .12 && z < s.mx[2] + .12) return true; for (const t of this.w.telhados || []) if (Math.abs(x - t.x) < t.w + .1 && Math.abs(z - t.z) < t.d + .1 && Math.abs(y - t.y - t.inc * (z - t.z)) < .16) return true; return false; }
  camera(dt) {
    const p = this.p, cam = engine.cam, k = this.novo ? 1 : 1 - E(-dt * 13); this.C.set(mix(this.C.x, p.x, k), mix(this.C.y, p.y, this.novo ? 1 : 1 - E(-dt * 8)), mix(this.C.z, p.z, k)); const cp = Math.cos(this.pitch), s = Math.sin(this.yaw), c = Math.cos(this.yaw), Y = this.C.y + .42; let l = .5; for (; l < 2.75; l += .18) { const y = Y + Math.sin(this.pitch) * l + .12; if (this.dentro(this.C.x + s * cp * l, y, this.C.z + c * cp * l)) break; } l = clamp(l - .2, .55, 2.7); this.dist = this.novo ? l : l < this.dist ? mix(this.dist, l, 1 - E(-dt * 22)) : mix(this.dist, l, 1 - E(-dt * 4)); this.novo = false;
    const y = Y + Math.sin(this.pitch) * this.dist + .12, x = this.C.x + s * cp * this.dist, z = this.C.z + c * cp * this.dist, h = (typeof this.w.piso === 'function' ? this.w.piso(x, z) : 0) + .22; cam.position.set(x, Math.max(h, y), z); cam.up.set(0, 1, 0); cam.lookAt(this.C.x - s * .3, Y, this.C.z - c * .3); jogador.p.copy(p); jogador.camY = p.y; jogador.yaw = this.yaw;
  }
  interage() { ui.pontos([]); const p = this.p; let m = null, b = 1e9; for (const a of this.acoes) { if (a.ativo && !a.ativo()) continue; const l = Math.hypot(a.p.x - p.x, a.p.z - p.z); if (l < a.raio && Math.abs(a.p.y - p.y) < 2 && l < b) { b = l; m = a; } } ui.dica(m ? m.rotulo : null); if (entrada.pega('e') && m) this.d.usar(m); }
}
