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
  team: { fill: 0.6, look: 1.05, yaw: -0.2 },
  bust: { fill: 1.9, look: 1.42, yaw: -0.25 },
};

// lugares da equipe em volta do personagem principal: x, z e para onde olham
const SPOTS = [[-1.12, -0.95, 0.2], [1.12, -0.95, -0.5], [-2.05, -1.9, 0.3]];
const v = new THREE.Vector3();

export class Showroom {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400); this.fx = new Effects(this.scene, this.camera);
    this.id = null; this.ch = null; this.t = 0; this.rig = RIGS.home; this.pad = { l: 0, r: 0, t: 0, b: 0 }; this.cam = null; this.turn = 0; this.spin = 0; this.mouse = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.poseT = 9; this.enter = 1; this.mates = []; this.company = true;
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
  /** Mostra os outros integrantes da equipe em volta. list: [{ id, name, hero, at }] */
  setMates(list) {
    this.mates = this.mates.filter(m => { const w = list.find(x => x.id === m.id && x.hero === m.hero); if (w) { m.name = w.name; return true; } m.gone = true; m.ch?.dispose(); return false; });
    for (const p of list) if (!this.mates.some(m => m.id === p.id)) { const m = { id: p.id, name: p.name, hero: p.hero, ch: null, k: 0, t: 3 + Math.random() * 8 }; this.mates.push(m); makeCharacter(p.hero, { outline: 0x0c0a14, width: 0.005 }).then(c => { if (m.gone) return c.dispose(); m.ch = c; c.u.fadeColor.value.set(CHARACTERS[p.hero].colors.main); this.scene.add(c.root); }, () => { m.gone = true; this.mates = this.mates.filter(x => x !== m); }); }
    this.mates.sort((a, b) => list.findIndex(x => x.id === a.id) - list.findIndex(x => x.id === b.id));
  }
  /** Nomes acima da equipe, em HTML. */
  label(box, w, h) {
    const list = this.company ? this.mates.filter(m => m.ch) : []; while (box.children.length > list.length) box.lastChild.remove(); while (box.children.length < list.length) box.append(document.createElement('span'));
    list.forEach((m, i) => { const e = box.children[i]; if (e.textContent !== m.name) { e.textContent = m.name; e.w = e.offsetWidth; } m.tag = e; }); for (const m of this.mates) if (!list.includes(m)) m.tag = null;
  }
  pose() { if (!this.ch) return; this.ch.anim.play('show'); this.prop?.use('show'); this.poseT = 11 + Math.random() * 6; }
  /** Demonstra a animação e o preparo de uma habilidade (0 = ataque básico). */
  demo(slot) { if (!this.ch) return; const a = this.ch.anim, combo = slot ? 0 : this.combo = ((this.combo ?? -1) + 1) % 3, clip = slot ? `a${slot}` : a.set.clips[`primary${combo}`] ? `primary${combo}` : 'primary0'; a.play(clip); this.prop?.use(clip); this.poseT = 12; sfx(this.id, slot); this.fx.cast(this.id, slot, this.ch, [0, 0, 0], combo); }
  update(dt, w, h) {
    this.t += dt; const quiet = calm(), k = this.cam ? 1 - Math.exp(-(quiet ? 60 : 5.5) * dt) : 1, P = this.company && this.mates.length ? { ...this.pad, t: this.pad.t + (this.mates.length > 2 ? 44 : 22) } : this.pad, fw = Math.max(120, w - P.l - P.r), fh = Math.max(120, h - P.t - P.b), R = this.rig, group = this.company ? this.mates.length : 0;
    // distância em que 1,95 m de personagem ocupa a fração pedida da área livre, sem cortar na largura
    const want = { d: Math.max(1.95 * h / (TAN * fh * R.fill), (R.fill > 1 ? 0.8 : group ? group > 2 ? 4.7 : 2.7 : 1.35) * h / (TAN * fw)), look: R.look, x: -(P.l - P.r) / 2 / w + (group && R === RIGS.home && w > h ? 0.05 : 0), y: (P.b - P.t) / 2 / h, yaw: R.yaw };
    const c = this.cam ||= { ...want }; for (const q in want) c[q] += (want[q] - c[q]) * k;
    this.look.x += ((quiet ? 0 : this.mouse.x * 0.5 + Math.sin(this.t * 0.23) * 0.16) - this.look.x) * Math.min(1, dt * 3); this.look.y += ((quiet ? 0 : -this.mouse.y * 0.2 + Math.sin(this.t * 0.31) * 0.05) - this.look.y) * Math.min(1, dt * 3);
    this.camera.aspect = w / h; this.camera.position.set(this.look.x, c.look + 0.28 + this.look.y, c.d); this.camera.lookAt(0, c.look, 0); this.camera.setViewOffset(w, h, w * c.x, h * c.y, w, h); this.camera.updateProjectionMatrix();
    this.turn += this.spin * dt; this.spin *= Math.exp(-4 * dt); this.enter = Math.min(1, this.enter + dt / 0.4);
    if (this.ch) {
      const e = 1 - (1 - this.enter) ** 3; this.ch.u.fade.value = (1 - e) * 0.9; this.ch.root.scale.set(1, 0.9 + e * 0.1, 1); this.ch.root.rotation.y = c.yaw + this.turn + (quiet ? 0 : Math.sin(this.t * 0.35) * 0.1); if ((this.poseT -= dt) <= 0) this.pose();
      this.ch.update(dt, { ground: true }); this.prop?.update(dt);
    }
    this.mates.forEach((m, i) => {
      if (!m.ch) return; const [x, z, yaw] = SPOTS[i]; m.ch.root.visible = this.company; if (!this.company) return;
      m.k = Math.min(1, m.k + dt / 0.4); m.ch.u.fade.value = (1 - m.k) ** 3 * 0.9; m.ch.root.position.set(x, 0, z); m.ch.root.rotation.y = c.yaw + yaw; if ((m.t -= dt) <= 0) { m.t = 14 + Math.random() * 9; m.ch.anim.play('show'); } m.ch.update(dt, { ground: true });
      if (!m.tag) return; v.set(x, 2.02, z).project(this.camera); const half = m.tag.w / 2, px = Math.min(w - half - 6, Math.max(half + 6, (v.x + 1) / 2 * w)); let py = (1 - v.y) / 2 * h;
      for (const o of this.mates.slice(0, i)) if (o.tag && Math.abs(o.px - px) < half + o.tag.w / 2 + 4 && Math.abs(o.py - py) < 26) py = o.py - 27;                 // nomes lado a lado não se cobrem
      m.px = px; m.py = py; m.tag.style.transform = `translate(-50%,-100%) translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    });
    this.env.dpr.value = this.r.getPixelRatio(); this.env.update(this.t); this.fx.update(dt, h * this.r.getPixelRatio() * 1.6);
  }
  render() { this.r.render(this.scene, this.camera); }
}
