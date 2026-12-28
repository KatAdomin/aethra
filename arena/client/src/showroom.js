// Vitrine 3D usada no menu e na escolha de personagem.
import * as THREE from '../lib/three.module.min.js'; import { makeCharacter } from './character.js'; import { Effects, makeHammer } from './fx.js'; import { CHARACTERS } from '../../shared/characters/index.js'; import { sfx } from './audio.js';
export class Showroom {
  constructor(renderer) {
    this.r = renderer; const s = this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100); this.fx = new Effects(s); this.id = null; this.ch = null; this.yaw = -0.35; this.t = 0;
    s.add(new THREE.HemisphereLight(0xe6e0ff, 0x8a6a74, 2.2)); const k = new THREE.DirectionalLight(0xffe6cc, 2.6); k.position.set(3, 5, 5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, far: 20 }); k.shadow.normalBias = 0.02; s.add(k); this.back = new THREE.DirectionalLight(0xffffff, 2.2); this.back.position.set(-4, 3, -5); s.add(this.back);
    this.bg = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { c: { value: new THREE.Color('#6fd3ff') } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 c;void main(){float y=normalize(d).y;vec3 a=mix(vec3(.93,.66,.56),vec3(.42,.36,.60),smoothstep(-.12,.42,y));float g=exp(-pow((y-.02)*5.,2.));gl_FragColor=vec4(mix(a,c,.22*g)*(1.-smoothstep(0.,-.4,y)*.6),1.);\n#include <colorspace_fragment>\n}' })); s.add(this.bg);
    const m = new THREE.MeshLambertMaterial({ color: 0xd9cdc2, flatShading: true }), p = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.3, 24), m); p.position.y = -0.15; p.receiveShadow = true; const p2 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.1, 0.3, 24), new THREE.MeshLambertMaterial({ color: 0xb3a49d, flatShading: true })); p2.position.y = -0.42; p2.receiveShadow = true; this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.29, 0.025, 6, 60).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial()); s.add(p, p2, this.ring);
    for (let i = 0; i < 2; i++) { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 16, 8), new THREE.MeshLambertMaterial({ color: 0xc8423a })); g.position.set(i ? 3 : -3, -3.7, -4); s.add(g); } const top = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.4, 0.5), new THREE.MeshLambertMaterial({ color: 0xc8423a })); top.position.set(0, 4.3, -4); const roof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.25, 0.8), new THREE.MeshLambertMaterial({ color: 0x4d5d78 })); roof.position.set(0, 4.65, -4); s.add(top, roof);
  }
  async show(id) {
    if (this.id === id) return; this.id = id; const c = await makeCharacter(id, { outline: 0x0c0a14, width: 0.005 }); if (this.id !== id) return c.dispose(); this.ch?.dispose(); this.fx.clear(); this.ch = c; this.scene.add(c.root); this.hammer = null; if (id === 'character04') { this.hammer = makeHammer(); c.bones.handR.add(this.hammer); this.hammer.visible = false; }
    const col = CHARACTERS[id].colors; this.ring.material.color.set(col.main); this.back.color.set(col.main); this.bg.material.uniforms.c.value.set(col.main); c.anim.play('show'); this.hT = 2.2; this.fx.ring({ x: 0, y: 0, z: 0 }, col.main, 0.3, 1.6, 0.5);
  }
  /** Demonstra a animação e o preparo de uma habilidade (0 = ataque básico). */
  demo(slot) { if (!this.ch) return; const a = this.ch.anim; a.play(slot ? `a${slot}` : 'primary0'); this.hT = 1.2; sfx(this.id, slot); this.fx.cast(this.id, slot, this.ch, [0, 0, 0]); }
  update(dt, w, h, focus = 0, lift = 0) {
    this.t += dt; const wide = w / h > 1; this.camera.aspect = w / h; this.camera.fov = 30; const d = wide ? (lift ? 6.6 : 5.4) : Math.min(8.6, 4.4 / (w / h) * 1.35 + 1.6); this.camera.position.set(0, 1.25, d); this.camera.lookAt(0, 0.98, 0); if (wide) this.camera.setViewOffset(w, h, w * focus, h * lift, w, h); else this.camera.setViewOffset(w, h, 0, h * (lift ? 0.22 : 0.2), w, h); this.camera.updateProjectionMatrix();
    if (this.ch) { this.ch.root.rotation.y = this.yaw + Math.sin(this.t * 0.35) * 0.12; this.ch.update(dt, { ground: true }); if (this.hammer) { this.hT -= dt; this.hammer.visible = this.hT > 0; } } this.fx.update(dt, h * this.r.getPixelRatio() * 1.6);
  }
  render() { this.r.render(this.scene, this.camera); }
}
