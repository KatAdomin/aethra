// Vitrine 3D: mostra o personagem escolhido no lobby e na escolha de personagem.
// A câmera recebe só um enquadramento (`rig`) e as margens ocupadas pela interface (`pad`), e se ajusta sozinha.
import * as THREE from '../lib/three.module.min.js';
import { makeCharacter } from './character.js';
import { Effects } from './fx.js';
import { holdProp } from './props.js';
import { CHARACTERS } from '../../shared/characters/index.js';
import { sfx } from './audio.js';
import { LobbyEnvironment } from './lobby/environment.js';

const FOV = 30, TAN = 2 * Math.tan(FOV / 2 * Math.PI / 180);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const RIGS = {
  home: { fill: 0.8, look: 0.98, yaw: -0.3 },
  heroes: { fill: 0.84, look: 0.98, yaw: -0.35 },
  wide: { fill: 0.66, look: 1.05, yaw: -0.2 },
  close: { fill: 0.86, look: 1.0, yaw: -0.15 },
  bust: { fill: 1.9, look: 1.42, yaw: -0.25 },
};

export class Showroom {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400); this.fx = new Effects(this.scene);
    this.id = null; this.ch = null; this.t = 0; this.rig = RIGS.home; this.pad = { l: 0, r: 0, t: 0, b: 0 }; this.cam = null; this.turn = 0; this.spin = 0; this.mouse = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.poseT = 9; this.enter = 1;
    const s = this.scene; s.add(new THREE.HemisphereLight(0xe6dcff, 0x9a6a66, 2.1));
    const key = this.key = new THREE.DirectionalLight(0xffe2c4, 2.7); key.position.set(3, 5, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, far: 20 }); s.add(key);
    this.back = new THREE.DirectionalLight(0xffffff, 2.2); this.back.position.set(-4, 3, -5); s.add(this.back);
    this.env = new LobbyEnvironment(s);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.025, 6, 72).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ fog: false })); this.ring.position.y = 0.005; s.add(this.ring);
  }
  /** Arrastar na cena gira o personagem; o ponteiro solto move a câmera de leve. */
  bind(canvas, active) {
    let id = null, x = 0; canvas.addEventListener('pointerdown', e => { if (!active()) return; id = e.pointerId; x = e.clientX; });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { this.mouse.x = e.clientX / innerWidth - 0.5; this.mouse.y = e.clientY / innerHeight - 0.5; } if (e.pointerId !== id) return; const d = (e.clientX - x) * 0.011; x = e.clientX; this.turn += d; this.spin = d * 30; });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === id) id = null; });
  }
  async show(id) {
    if (this.id === id) return; this.id = id; const c = await makeCharacter(id, { outline: 0x0c0a14, width: 0.005 }); if (this.id !== id) return c.dispose();
    this.ch?.dispose(); this.fx.clear(); this.ch = c; this.scene.add(c.root); this.prop = holdProp(c);
    const col = CHARACTERS[id].colors; this.ring.material.color.set(col.main); this.back.color.set(col.main); this.env.tint.value.set(col.main); c.u.fadeColor.value.set(col.main); this.enter = 0; this.turn = 0; this.spin = 0; this.pose(); this.fx.ring({ x: 0, y: 0, z: 0 }, col.main, 0.3, 1.6, 0.5);
  }
  pose() { if (!this.ch) return; this.ch.anim.play('show'); this.prop?.use('show'); this.poseT = 11 + Math.random() * 6; }
  /** Demonstra a animação e o preparo de uma habilidade (0 = ataque básico). */
  demo(slot) { if (!this.ch) return; const a = this.ch.anim, combo = slot ? 0 : this.combo = ((this.combo ?? -1) + 1) % 3, clip = slot ? `a${slot}` : a.set.clips[`primary${combo}`] ? `primary${combo}` : 'primary0'; a.play(clip); this.prop?.use(clip); this.poseT = 12; sfx(this.id, slot); this.fx.cast(this.id, slot, this.ch, [0, 0, 0], combo); }
  update(dt, w, h) {
    this.t += dt; const quiet = calm(), k = this.cam ? 1 - Math.exp(-(quiet ? 60 : 5.5) * dt) : 1, P = this.pad, fw = Math.max(120, w - P.l - P.r), fh = Math.max(120, h - P.t - P.b), R = this.rig;
    // distância em que 1,95 m de personagem ocupa a fração pedida da área livre, sem cortar na largura
    const want = { d: Math.max(1.95 * h / (TAN * fh * R.fill), (R.fill > 1 ? 0.8 : 1.35) * h / (TAN * fw)), look: R.look, x: -(P.l - P.r) / 2 / w, y: (P.b - P.t) / 2 / h, yaw: R.yaw };
    const c = this.cam ||= { ...want }; for (const q in want) c[q] += (want[q] - c[q]) * k;
    this.look.x += ((quiet ? 0 : this.mouse.x * 0.5 + Math.sin(this.t * 0.23) * 0.16) - this.look.x) * Math.min(1, dt * 3); this.look.y += ((quiet ? 0 : -this.mouse.y * 0.2 + Math.sin(this.t * 0.31) * 0.05) - this.look.y) * Math.min(1, dt * 3);
    this.camera.aspect = w / h; this.camera.position.set(this.look.x, c.look + 0.28 + this.look.y, c.d); this.camera.lookAt(0, c.look, 0); this.camera.setViewOffset(w, h, w * c.x, h * c.y, w, h); this.camera.updateProjectionMatrix();
    this.turn += this.spin * dt; this.spin *= Math.exp(-4 * dt); this.enter = Math.min(1, this.enter + dt / 0.4);
    if (this.ch) {
      const e = 1 - (1 - this.enter) ** 3; this.ch.u.fade.value = (1 - e) * 0.9; this.ch.root.scale.set(1, 0.9 + e * 0.1, 1); this.ch.root.rotation.y = c.yaw + this.turn + (quiet ? 0 : Math.sin(this.t * 0.35) * 0.1); if ((this.poseT -= dt) <= 0) this.pose();
      this.ch.update(dt, { ground: true }); this.prop?.update(dt);
    }
    this.env.dpr.value = this.r.getPixelRatio(); this.env.update(this.t); this.fx.update(dt, h * this.r.getPixelRatio() * 1.6);
  }
  render() { this.r.render(this.scene, this.camera); }
}
