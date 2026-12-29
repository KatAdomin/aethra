// Última Equipe: barreira que se fecha, quantos restam de cada lado e o resultado de cada rodada.
import * as THREE from '../../lib/three.module.min.js'; import { ui as snd } from '../audio.js'; import { side } from './parts.js'; import { barrier } from '../../../shared/modes/rounds.js';

export class Rounds {
  constructor(g) {
    this.g = g; const c = this.c = g.map.layouts.rounds.center, u = this.u = { t: { value: 0 }, r: { value: 130 }, k: { value: 0 } };
    this.wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 40, 128, 1, true).translate(0, 12, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying float h,a;uniform float r;void main(){h=position.y;a=atan(position.z,position.x)*r;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float h,a;uniform float t,k;void main(){float s=smoothstep(.72,1.,sin(a*1.1+h*1.4-t*1.6))+smoothstep(.93,1.,sin(a*.6-h*2.+t*2.4));float f=smoothstep(24.,0.,abs(h-2.));float e=smoothstep(.55,0.,abs(h-.25));gl_FragColor=vec4(mix(vec3(.95,.2,.32),vec3(1.,.62,.35),e),(.1+s*.22)*f*k+e*k*.8);}' }));
    this.wall.position.set(c.x, 0, c.z); this.wall.renderOrder = 3; this.wall.frustumCulled = false; g.scene.add(this.wall); this.R = this.wide = barrier(0);
  }
  update(t, dt, o) { this.R += (o.r - this.R) * (1 - Math.exp(-8 * dt)); this.wall.scale.set(this.R, 1, this.R); this.u.t.value = t; this.u.r.value = this.R; const on = this.R < this.wide - 0.5 && this.R > 0.3; this.u.k.value += ((on ? 1 : 0) - this.u.k.value) * (1 - Math.exp(-3 * dt)); this.wall.visible = this.u.k.value > 0.02; }
  out(o) { const s = this.g.st; return Math.hypot(s.x - this.c.x, s.z - this.c.z) > o.r; }
  clock(o) { return o.lk > 0 || o.pz > 0 ? null : o.t; }
  pips(o) { const T = this.g.team; return [T, 1 - T].map(i => ({ cls: side(i, T), k: 0, kc: 'transparent', t: o.n[i] })); }
  text(o) {
    const T = this.g.team; if (o.pz > 0) return `${o.lw === T ? 'Rodada sua' : o.lw < 0 ? 'Ninguém ficou de pé' : 'Rodada do inimigo'}. A próxima começa em ${Math.ceil(o.pz)}`; if (o.lk > 0) return `Rodada ${o.rd} em ${Math.ceil(o.lk)}`; const dead = this.g.me?.dead > 0;
    if (!dead && this.out(o)) return 'Volte para dentro da barreira!'; return `Rodada ${o.rd} · ${o.cl > 0 ? `a barreira se fecha em ${Math.ceil(o.cl)}` : 'a barreira está se fechando'}`;
  }
  marks(o) { return this.g.me && !(this.g.me.dead > 0) && !(o.pz > 0) && this.out(o) ? [{ p: this.c, up: 3, cls: '', near: 0, word: 'Barreira' }] : []; }
  event([k, a, b]) {
    const g = this.g; if (k === 'unlock') { g.hud.banner('Lutem!', 'neutral'); snd('capture', 0.7); return true; } if (k === 'fresh') { g.hud.banner(`Rodada ${a}`, 'neutral'); g.face(); return true; } if (k !== 'round') return false;
    g.hud.banner(a < 0 ? 'Rodada empatada' : a === g.team ? `Rodada ${b} é sua` : `Rodada ${b} é do inimigo`, a < 0 ? 'neutral' : side(a, g.team)); snd(a === g.team ? 'capture' : 'lost'); return true;
  }
}
