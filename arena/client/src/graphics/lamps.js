// Luzes dos golpes: poucas luzes de verdade, criadas uma vez e reaproveitadas, que clareiam o cenário e os personagens em volta.
import * as THREE from '../../lib/three.module.min.js'; import { paint } from '../effects/ink.js';
export class Lamps {
  constructor(scene, n = 4) { this.scene = scene; this.on = false; this.list = Array.from({ length: n }, () => { const l = new THREE.PointLight(0xffffff, 0, 1, 1.6); return { l, t: 1, life: 1, power: 0 }; }); }
  set(on) { if (on === this.on) return; this.on = on; for (const { l } of this.list) on ? this.scene.add(l) : l.removeFromParent(); }
  /** Clarão que apaga em `life` segundos. power: de 3 (faísca) a 18 (explosão). A primeira luz é reservada para projéteis. */
  flash(p, color, power, life = 0.4) {
    if (!this.on) return; let best = this.list[1]; for (const q of this.list.slice(1)) if (q.l.intensity < best.l.intensity) best = q; if (best.l.intensity > power) return;
    best.l.position.set(p.x, p.y + 0.5, p.z); best.l.color.set(paint(color)); best.l.distance = 4 + power * 0.4; best.power = power; best.life = life; best.t = 0; best.l.intensity = power;
  }
  /** shot: { p, color, power } do projétil mais próximo, ou null. */
  update(dt, shot) {
    if (!this.on) return; const [a, ...rest] = this.list; if (shot) { a.l.position.copy(shot.p); a.l.color.set(shot.color); a.l.distance = 9; a.l.intensity = shot.power; } else a.l.intensity = 0;
    for (const q of rest) { q.t += dt; q.l.intensity = q.power * Math.max(0, 1 - q.t / q.life) ** 2; }
  }
  clear() { for (const q of this.list) { q.power = q.l.intensity = 0; } }
}
