// JOGADOR — câmera em primeira pessoa, colisão, passos, e o braço visível do Kim.
import { THREE, clamp, mix } from './kit.js';
import { engine } from './engine.js';
import { entrada } from './input.js';
import { audio } from './audio.js';

const OLHO = 1.52, RAIO = .24, DEGRAU = .34;
class Jogador {
  constructor() { this.p = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.vy = 0; this.vel = new THREE.Vector3(); this.modo = 'livre'; this.passo = 0; this.bob = 0; this.camY = 0; this.alt = OLHO; this.roll = 0; this.freio = 1; this.lim = null; this.tremor = 0; this.skate = false; this.vs = 0; this.rumo = 0; this.giro = 0; }
  colocar(x, y, z, yaw = 0, pitch = 0) { this.p.set(x, y, z); this.yaw = yaw; this.pitch = pitch; this.vel.set(0, 0, 0); this.vy = 0; this.camY = y; this.alt = OLHO; this.roll = 0; this.lim = null; this.modo = 'livre'; this.freio = 1; engine.ajustaFov(68); this.vs = 0; this.rumo = yaw; this.aplicar(0); }
  // sentado/preso: só olha, dentro de um limite {yaw,pitch,dy,dp}
  fixar(x, y, z, yaw, pitch = 0, dy = 1.2, dp = .6) { this.modo = 'olhar'; this.fx = [x, y, z]; this.p.set(x, y - OLHO, z); this.camY = y - OLHO; this.alt = OLHO; this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = pitch; this.lim = { y: yaw, p: pitch, dy, dp }; this.roll = 0; this.aplicar(0); }
  cutscene() { this.modo = 'cut'; }
  parar() { this.modo = 'parado'; }
  livre() { this.modo = 'livre'; this.lim = null; }
  olhar(dt) {
    const [dx, dy] = entrada.olhar(); this.yaw -= dx; this.pitch = clamp(this.pitch - dy, -1.35, 1.35);
    if (this.lim) { const l = this.lim; let d = this.yaw - l.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw = l.y + clamp(d, -l.dy, l.dy); this.pitch = clamp(this.pitch, l.p - l.dp, l.p + l.dp); }
  }
  colide(w, x, y, z) {
    for (let k = 0; k < 3; k++) {
      let m = false;
      for (const s of w.solidos) {
        if (s.off || s.mx[1] <= y + DEGRAU || s.mn[1] >= y + 1.62) continue;
        const cx = clamp(x, s.mn[0], s.mx[0]), cz = clamp(z, s.mn[2], s.mx[2]); let dx = x - cx, dz = z - cz; const d = Math.hypot(dx, dz);
        if (d >= RAIO) continue; m = true;
        if (d > 1e-5) { x = cx + dx / d * RAIO; z = cz + dz / d * RAIO; }
        else { const a = [x - s.mn[0], s.mx[0] - x, z - s.mn[2], s.mx[2] - z], i = a.indexOf(Math.min(...a)); if (i === 0) x = s.mn[0] - RAIO; else if (i === 1) x = s.mx[0] + RAIO; else if (i === 2) z = s.mn[2] - RAIO; else z = s.mx[2] + RAIO; }
      }
      for (const c of w.circulos) { if (c.off || c.y0 > y + 1.6 || c.y1 < y + DEGRAU) continue; const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), R = c.r + RAIO; if (d < R && d > 1e-5) { x = c.x + dx / d * R; z = c.z + dz / d * R; m = true; } }
      for (const p of w.pers) { if (p.fantasma || !p.root.visible) continue; const c = p.root.position; if (Math.abs(c.y - y) > 1) continue; const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d < .5 && d > 1e-5) { x = c.x + dx / d * .5; z = c.z + dz / d * .5; m = true; } }
      if (!m) break;
    }
    return [x, z];
  }
  chao(w, x, y, z) { let g = typeof w.piso === 'function' ? w.piso(x, z) : w.piso ?? -50; for (const s of w.solidos) if (!s.off && s.mx[1] <= y + DEGRAU + .02 && s.mx[1] > g && x > s.mn[0] - .08 && x < s.mx[0] + .08 && z > s.mn[2] - .08 && z < s.mx[2] + .08) g = s.mx[1]; return g; }
  atualizar(dt, w) {
    if (this.modo === 'cut') return;
    if (this.modo === 'livre' && this.skate) this.deslizar(dt, w);
    else if (this.modo === 'livre') {
      this.olhar(dt); const [ix, iy] = entrada.mover(), cor = entrada.correndo(), v = (cor ? 4.3 : 2.15) * this.freio, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
      const tx = (ix * c - iy * s) * v, tz = (-ix * s - iy * c) * v, k = 1 - Math.exp(-dt * 11); this.vel.x = mix(this.vel.x, tx, k); this.vel.z = mix(this.vel.z, tz, k);
      const ax = this.p.x, az = this.p.z, n = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / .12)); let x = ax, z = az, y = this.p.y;
      for (let i = 0; i < n; i++) { [x, z] = this.colide(w, x + this.vel.x * dt / n, y, z + this.vel.z * dt / n); const g = this.chao(w, x, y, z); if (g >= y - .05) { y = g; this.vy = 0; } else { this.vy -= 14 * dt / n; y = Math.max(g, y + Math.min(this.vy * dt / n, y - g < .45 ? -5 * dt / n : 0)); } }
      if (w.cerca) [x, z] = w.cerca(x, z); if (w.limite) { x = clamp(x, w.limite[0], w.limite[2]); z = clamp(z, w.limite[1], w.limite[3]); }
      this.p.set(x, y, z); const d = Math.hypot(x - ax, z - az); this.passo += d; this.bob = mix(this.bob, clamp(d / Math.max(dt, .001) / 4.3), 1 - Math.exp(-dt * 8));
      const L = cor ? 1.05 : .74; if (this.passo > L) { this.passo %= L; audio.passo(w.superficie(x, y, z), cor ? 1 : .6); }
    } else { this.vel.set(0, 0, 0); this.bob = mix(this.bob, 0, 1 - Math.exp(-dt * 8)); if (this.modo === 'olhar') this.olhar(dt); else entrada.olhar(); }
    this.aplicar(dt);
  }
  // em cima do skate: ganha embalo aos poucos, faz a curva para onde a pessoa olha e perde velocidade na grama
  montar(on) { this.skate = on; this.vs = on ? Math.min(3, Math.hypot(this.vel.x, this.vel.z)) : 0; this.rumo = this.yaw; this.giro = 0; }
  deslizar(dt, w) {
    this.olhar(dt); const [ix, iy] = entrada.mover(), liso = !['grama', 'terra'].includes(w.superficie(this.p.x, this.p.y, this.p.z)), max = (entrada.correndo() ? 8.2 : 5.6) * (liso ? 1 : .42) * this.freio;
    this.yaw -= ix * dt * 1.5; if (iy > .1) this.vs += clamp(max * iy - this.vs, -6 * dt, 3.4 * dt); else this.vs = Math.max(0, this.vs - (iy < -.1 ? 7 : liso ? .7 : 3) * dt);
    let d = this.yaw - this.rumo; d = Math.atan2(Math.sin(d), Math.cos(d)); const g = d * (1 - Math.exp(-dt * 3.6)); this.rumo += g; this.giro = mix(this.giro, clamp(g / Math.max(dt, .001), -2, 2), 1 - Math.exp(-dt * 7));
    const ax = this.p.x, az = this.p.z, n = Math.max(1, Math.ceil(this.vs * dt / .12)), vx = -Math.sin(this.rumo) * this.vs, vz = -Math.cos(this.rumo) * this.vs; let x = ax, z = az, y = this.p.y;
    for (let i = 0; i < n; i++) { [x, z] = this.colide(w, x + vx * dt / n, y, z + vz * dt / n); const g2 = this.chao(w, x, y, z); if (g2 >= y - .05) { y = g2; this.vy = 0; } else { this.vy -= 14 * dt / n; y = Math.max(g2, y + Math.min(this.vy * dt / n, y - g2 < .45 ? -5 * dt / n : 0)); } }
    if (w.cerca) [x, z] = w.cerca(x, z); if (w.limite) { x = clamp(x, w.limite[0], w.limite[2]); z = clamp(z, w.limite[1], w.limite[3]); }
    const real = Math.hypot(x - ax, z - az) / Math.max(dt, .001); if (real < this.vs - .6) this.vs = Math.max(0, mix(this.vs, real, .5)); this.p.set(x, y, z); this.vel.set((x - ax) / Math.max(dt, .001), 0, (z - az) / Math.max(dt, .001)); this.bob = mix(this.bob, 0, 1 - Math.exp(-dt * 8)); this.roll = mix(this.roll, this.giro * -.045 * clamp(this.vs / 4), 1 - Math.exp(-dt * 6));
  }
  aplicar(dt) {
    const c = engine.cam; if (this.modo === 'olhar' && this.fx) { c.position.set(...this.fx); }
    else { this.camY = Math.abs(this.p.y - this.camY) > 1 ? this.p.y : mix(this.camY, this.p.y, dt ? 1 - Math.exp(-dt * 13) : 1); const f = this.passo * 4.25; c.position.set(this.p.x + Math.cos(f) * this.bob * .018 * Math.cos(this.yaw), this.camY + this.alt + Math.sin(f * 2) * this.bob * .03, this.p.z - Math.cos(f) * this.bob * .018 * Math.sin(this.yaw)); }
    const t = engine.t; c.rotation.set(this.pitch + Math.sin(t * .7) * .0025 + (Math.random() - .5) * this.tremor, this.yaw + Math.sin(t * .43) * .0025 + (Math.random() - .5) * this.tremor, this.roll);
  }
  // vira suavemente para um ponto (dentro de conversas)
  mirar(x, y, z) { const c = engine.cam.position; const a = Math.atan2(-(x - c.x), -(z - c.z)), b = Math.atan2(y - c.y, Math.hypot(x - c.x, z - c.z)); return [a, b]; }
}
export const jogador = new Jogador();
