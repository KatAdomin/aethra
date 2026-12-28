// Peças de cena usadas pelos modos: área de conquista no chão e farol.
import * as THREE from '../../lib/three.module.min.js'; import { TEAM } from '../world.js';

export const side = (k, team) => k < 0 || k === undefined ? '' : k === team ? 'ally' : 'enemy';
export const tint = (k, team) => TEAM[side(k, team) || 'neutral'];
const C = new THREE.Color();

export class Area {
  /** a: { x, y, z, r }; beacon: tamanho do farol acima da área (0 = sem farol). */
  constructor(scene, a, beacon = 1) {
    this.a = a; const U = this.u = { c: { value: new THREE.Color(TEAM.neutral) }, t: { value: 0 }, k: { value: 0 }, kc: { value: new THREE.Color(TEAM.neutral) } }, g = this.g = new THREE.Group(); g.position.set(a.x, a.y, a.z); scene.add(g);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform vec3 c,kc;uniform float t,k;void main(){float r=length(p)/${a.r.toFixed(2)},a=atan(p.y,p.x);float e=smoothstep(.93,.96,r)*step(r,1.);float g=smoothstep(.985,1.,abs(cos(a*8.+t*.4)))*smoothstep(.5,.6,r)*step(r,.86);float w=smoothstep(.02,.0,abs(fract(r*1.-t*.12)-.5))*.35*step(r,.93);float f=step(r,.9)*step(.84,r)*step((a+3.14159)/6.28318,k);vec3 col=mix(c,kc,f);gl_FragColor=vec4(col*1.25,max(max(e*.95,g*.6),max(w,max(f,.09*step(r,1.)))));}` });
    const d = new THREE.Mesh(new THREE.CircleGeometry(a.r, 64), m); d.rotation.x = -Math.PI / 2; d.position.y = 0.03; d.renderOrder = 1; g.add(d); this.rings = []; if (!beacon) return;
    this.h = 2.7 + 3.8 * beacon; this.core = new THREE.Mesh(new THREE.OctahedronGeometry(0.9 * beacon), new THREE.MeshBasicMaterial({ color: TEAM.neutral, transparent: true, opacity: 0.92 })); this.core.scale.y = 1.5; g.add(this.core);
    this.ringM = new THREE.MeshBasicMaterial({ color: TEAM.neutral }); this.rings = [1.7, 2.3].map((q, i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(q * beacon, 0.055 * beacon, 6, 40), this.ringM); r.rotation.x = 1.2 + i; g.add(r); return r; });
  }
  /** s: { owner, cap, capTeam, contested, dim } */
  update(t, s, team, focus) {
    const c = C.set(tint(s.owner, team)); if (s.dim) c.multiplyScalar(0.55); if (s.contested && Math.sin(t * 10) > 0) c.set(0xffd76a); const u = this.u; u.t.value = t; u.c.value.lerp(c, 0.12); u.k.value = s.cap || 0; u.kc.value.set(tint(s.capTeam, team)); if (!this.core) return;
    const near = Math.hypot(focus.x - this.a.x, focus.z - this.a.z) < this.a.r + 5.5 && Math.abs(focus.y - this.a.y) < 5; this.core.visible = !near; this.core.material.color.copy(u.c.value); this.ringM.color.copy(u.c.value); this.core.rotation.y = t * 0.8; this.core.position.y = this.h + Math.sin(t * 1.4) * 0.2;
    this.rings.forEach((r, i) => { r.visible = !near; r.rotation.z = t * (0.5 + i * 0.3); r.rotation.y = t * (i ? -0.4 : 0.6); r.position.y = this.core.position.y; });
  }
}
/** [dono, avanço, equipe que avança, disputa] -> objeto */
export const point = (p, lock) => ({ owner: p[0], cap: p[1], capTeam: p[2], contested: p[3], dim: lock > 0 });
export const clockText = t => `${Math.floor(Math.ceil(t) / 60)}:${String(Math.ceil(t) % 60).padStart(2, '0')}`;
