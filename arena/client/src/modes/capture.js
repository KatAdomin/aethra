// Captura: os dois estandartes, o lugar de cada um e quem está carregando.
import * as THREE from '../../lib/three.module.min.js'; import { ui as snd } from '../audio.js'; import { Area, side, tint } from './parts.js'; import capture from '../../../shared/modes/capture.js';

const POLE = new THREE.CylinderGeometry(0.045, 0.06, 2.7, 6).translate(0, 1.35, 0), TIP = new THREE.OctahedronGeometry(0.17).translate(0, 2.85, 0), BAR = new THREE.CylinderGeometry(0.035, 0.035, 1.15, 6).rotateZ(Math.PI / 2).translate(0.42, 2.55, 0);
function banner() {
  const g = new THREE.Group(), u = { t: { value: 0 }, c: { value: new THREE.Color('#ffffff') } }, wood = new THREE.MeshLambertMaterial({ color: 0x3a2a35 }), gold = new THREE.MeshLambertMaterial({ color: 0xf3c55f, flatShading: true });
  for (const [geo, m] of [[POLE, wood], [BAR, wood], [TIP, gold]]) { const x = new THREE.Mesh(geo, m); x.castShadow = true; g.add(x); }
  // pano vertical preso à travessa, com a ponta em V e um losango no meio
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.7, 4, 10).translate(0.45, 1.68, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 q;uniform float t;void main(){q=uv;vec3 p=position;float k=1.-uv.y;p.z+=sin(t*3.+uv.y*5.+uv.x*2.)*.16*k;p.x+=sin(t*2.1+uv.y*3.)*.05*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'varying vec2 q;uniform vec3 c;void main(){if(q.y<.2-abs(q.x-.5)*.4)discard;float d=abs(q.x-.5)*1.5+abs(q.y-.58);float e=step(.08,q.x)*step(q.x,.92);vec3 k=mix(c*.55,c,e);k=mix(k,vec3(1.,.96,.88),step(d,.24)*step(.13,d));gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}' }));
  g.add(cloth); return { g, u };
}
export class Capture {
  constructor(g) {
    this.g = g; const h = g.map.layouts.capture.home; this.homes = [h, { x: -h.x, y: h.y, z: -h.z }]; this.rings = this.homes.map(p => new Area(g.scene, { ...p, r: capture.reach }, 0)); this.flags = this.homes.map(p => { const b = banner(); b.g.position.set(p.x, p.y, p.z); g.scene.add(b.g); return b; });
  }
  /** Onde o estandarte i está agora: com quem carrega, no chão ou em casa. */
  at(o, i) { const [x, y, z, by] = o.f[i], v = by && (by === this.g.id && !(this.g.me?.dead > 0) ? this.g.pos(this.g.acc * 60) : this.g.views.get(by)?.pos()); return v || { x, y, z }; }
  away(o, i) { return o.f[i][3] > 0 || o.f[i][4] > 0; }
  update(t, dt, o, focus) {
    const g = this.g; this.flags.forEach((b, i) => {
      const p = this.at(o, i), by = o.f[i][3], v = by && g.views.get(by)?.ch?.root, a = b.g; b.u.t.value = t + i; b.u.c.value.set(tint(i, g.team));
      if (v) { const s = Math.sin(v.rotation.y), c = Math.cos(v.rotation.y); a.position.set(p.x - s * 0.34, p.y + 0.35, p.z - c * 0.34); a.rotation.set(0, v.rotation.y, 0); a.visible = v.visible; } else { a.visible = true; a.position.lerp(new THREE.Vector3(p.x, p.y, p.z), Math.min(1, dt * 14)); a.rotation.set(o.f[i][4] > 0 ? 0.35 : 0, i ? Math.PI / 2 : -Math.PI / 2, 0); }
      this.rings[i].update(t, { owner: i, contested: this.away(o, i), dim: this.away(o, i) }, g.team, focus);
    });
  }
  clock(o) { return o.t; }
  pips(o) { return [this.g.team, 1 - this.g.team].map(i => ({ cls: side(i, this.g.team), k: o.f[i][4] > 0 ? o.f[i][4] / 14 : 0, kc: 'var(--cream)', hot: o.f[i][3] > 0, t: '' })); }
  text(o) {
    const g = this.g, his = o.f[1 - g.team], mine = o.f[g.team]; if (his[3] === g.id) return 'Leve o estandarte até o lugar do seu'; if (mine[3]) return 'Levaram seu estandarte: elimine quem carrega'; if (mine[4] > 0) return 'Seu estandarte caiu: encoste nele para devolver';
    if (his[3]) return 'Proteja quem está carregando'; if (his[4] > 0) return 'O estandarte inimigo está no chão'; return o.ov ? 'Prorrogação: a próxima captura decide' : 'Pegue o estandarte inimigo';
  }
  marks(o) {
    const g = this.g, T = g.team, his = o.f[1 - T], mine = o.f[T], L = [], up = f => f[3] ? 3 : 3.3; if (his[3] === g.id) L.push({ p: this.homes[T], up: 3.3, cls: 'ally', near: 2, word: 'Entregue' }); else L.push({ p: this.at(o, 1 - T), up: up(his), cls: 'enemy', near: 2, word: his[3] ? 'Proteja' : 'Pegue' });
    if (this.away(o, T)) L.push({ p: this.at(o, T), up: up(mine), cls: 'ally', near: 2, word: mine[3] ? 'Recupere' : 'Devolva' }); return L;
  }
  event([k, what, i, id]) {
    if (k !== 'flag') return false; const g = this.g, mine = i === g.team, name = id === g.id ? 'Você' : g.roster.get(id)?.name, good = mine ? what === 'save' || what === 'home' : what === 'take' || what === 'score', cls = good ? 'ally' : 'enemy', p = this.homes[mine ? 1 - g.team : g.team];
    if (what === 'score') { g.hud.banner(mine ? 'O inimigo capturou' : 'Captura!', cls); snd(mine ? 'lost' : 'capture'); g.fx.ring(p, tint(1 - i, g.team), 1, 5, 0.8); }
    else if (what === 'take') { g.hud.banner(mine ? `${name} levou seu estandarte` : id === g.id ? 'Você pegou o estandarte' : `${name} pegou o estandarte`, cls + ' small'); snd(mine ? 'lost' : 'capture', 0.7); }
    else if (what === 'save' || what === 'home') { g.hud.banner(mine ? 'Seu estandarte voltou' : 'O estandarte inimigo voltou', cls + ' small'); snd(mine ? 'capture' : 'lost', 0.5); }
    else g.hud.banner(mine ? 'Seu estandarte caiu' : 'O estandarte inimigo caiu', 'neutral small'); return true;
  }
}
