// Escolta: relicário flutuante, caminho no chão, paradas e chegada.
import * as THREE from '../../lib/three.module.min.js'; import { TEAM } from '../world.js'; import { ui as snd } from '../audio.js'; import { track, along } from '../../../shared/modes/escort.js'; import escort from '../../../shared/modes/escort.js';
import { Area, side, tint } from './parts.js';

const lam = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
function relic() {
  const g = new THREE.Group(), add = (geo, mat, y, x = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }, stone = lam(0xe6dccf), wood = lam(0x5b4038), red = lam(0xc8423a), roof = lam(0x4d5d78);
  add(new THREE.CylinderGeometry(1.15, 0.75, 0.34, 8), stone, 0); add(new THREE.CylinderGeometry(1.24, 1.24, 0.1, 8), red, 0.2); for (const x of [-0.62, 0.62]) for (const z of [-0.62, 0.62]) add(new THREE.CylinderGeometry(0.07, 0.07, 1.25, 6), wood, 0.85, x, z);
  add(new THREE.CylinderGeometry(0.3, 1.32, 0.6, 4).rotateY(Math.PI / 4), roof, 1.75); add(new THREE.BoxGeometry(0.42, 0.24, 0.42), wood, 2.12); add(new THREE.BoxGeometry(1.75, 0.1, 1.75), red, 1.46);
  const glow = new THREE.MeshBasicMaterial({ color: TEAM.neutral }), gem = add(new THREE.OctahedronGeometry(0.36), glow, 0.86); gem.scale.y = 1.4; gem.castShadow = false;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.3, 1, 24, 1, true).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: TEAM.neutral, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); g.add(beam); return { g, gem, glow, beam };
}
export class Escort {
  constructor(g) {
    this.g = g; this.ring = new Area(g.scene, { x: 0, y: 0, z: 0, r: escort.radius }, 0); this.relic = relic(); g.scene.add(this.relic.g); this.d = 0; this.a = -1;
    // setas no chão, uma fileira por sentido
    const s = new THREE.Shape(); s.moveTo(-0.5, -0.3); s.lineTo(0, 0.15); s.lineTo(0.5, -0.3); s.lineTo(0.5, 0.05); s.lineTo(0, 0.5); s.lineTo(-0.5, 0.05); const geo = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI);
    this.way = [0, 1].map(k => {
      const T = track(g.map, k), n = Math.floor(T.length / 1.9), m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }), n), q = new THREE.Object3D(); m.frustumCulled = false; m.renderOrder = 1; m.visible = false;
      for (let i = 0; i < n; i++) { const p = along(g.map, k, (i + 0.5) * 1.9); q.position.set(p.x, p.y + 0.05, p.z); q.rotation.y = p.yaw; q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.setColorAt(i, new THREE.Color(TEAM.neutral)); } g.scene.add(m); return m;
    });
    const T = track(g.map, 0); this.stops = [...T.stops, T.length].map((d, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(i < T.stops.length ? 1.7 : 2.4, 0.09, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: TEAM.neutral })); g.scene.add(m); return { m, d }; });
  }
  update(t, dt, o) {
    const g = this.g, R = this.relic; if (o.a !== this.a) { this.a = o.a; this.d = o.d; this.way.forEach((m, k) => { m.visible = k === o.a; }); for (const s of this.stops) { const p = along(g.map, o.a, s.d); s.m.position.set(p.x, p.y + 0.12, p.z); } this.done = -1; }
    this.d += (o.d - this.d) * (1 - Math.exp(-9 * dt)); const p = this.p = along(g.map, o.a, this.d), war = o.n[0] && o.n[1], own = o.dir > 0 ? o.a : o.dir < 0 ? 1 - o.a : -1; this.y = this.y === undefined ? p.y : this.y + (p.y - this.y) * (1 - Math.exp(-6 * dt));
    this.ring.g.position.set(p.x, this.y, p.z); this.ring.update(t, { owner: own, contested: war, dim: o.lk > 0 }, g.team, p);
    const h = 2.35 + Math.sin(t * 1.6) * 0.09; R.g.position.set(p.x, this.y + h, p.z); let d = p.yaw - R.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); R.g.rotation.y += d * (1 - Math.exp(-4 * dt)); R.g.rotation.x = o.dir * 0.06; R.gem.rotation.y = t * 1.5; R.glow.color.copy(this.ring.u.c.value); R.beam.material.color.copy(R.glow.color); R.beam.scale.y = h;
    const n = Math.floor(this.d / 1.9), W = this.way[o.a], key = n + g.team * 1000; if (key !== this.done) { this.done = key; const ahead = new THREE.Color(tint(o.a, g.team)), done = new THREE.Color(0xa89c98); for (let i = 0; i < W.count; i++) W.setColorAt(i, i < n ? done : ahead); W.instanceColor.needsUpdate = true; }
    this.stops.forEach((s, i) => { s.m.material.color.set(i < o.st ? tint(o.a, g.team) : TEAM.neutral); s.m.position.y += (along(g.map, o.a, s.d).y + 0.15 + Math.sin(t * 2 + i) * 0.05 - s.m.position.y) * 0.2; });
  }
  clock(o) { return o.lk > 0 || o.pz > 0 ? null : o.t; }
  text(o) {
    const mine = o.a === this.g.team, A = o.n[o.a], D = o.n[1 - o.a]; if (o.pz > 0) return `Os papéis se invertem em ${Math.ceil(o.pz)}`; if (o.lk > 0) return `${mine ? 'Sua equipe escolta' : 'Sua equipe defende'} em ${Math.ceil(o.lk)}`;
    if (A && D) return o.ov ? 'Prorrogação: em disputa' : 'Relicário em disputa'; if (o.dir > 0) return `Relicário avançando${A > 1 ? ` com ${A}` : ''}`; if (o.dir < 0) return 'O relicário está voltando'; return mine ? 'Fique no anel para mover o relicário' : 'Não deixe o relicário avançar';
  }
  track(o) { const T = track(this.g.map, o.a), rival = o.b[1 - o.a]; return { k: o.d / T.length, stops: T.stops.map(d => d / T.length), mark: rival === null ? null : rival / T.length, cls: side(o.a, this.g.team) }; }
  marks(o) { if (!this.p) return []; const mine = o.a === this.g.team; return [{ p: { x: this.p.x, y: this.y, z: this.p.z }, up: 5.6, cls: side(o.dir > 0 ? o.a : -1, this.g.team), t: '', near: 4, word: mine ? 'Escolte' : 'Defenda' }]; }
  event([k, a, b, c]) {
    const g = this.g, own = a === g.team;
    if (k === 'unlock') { g.hud.banner(this.a === g.team ? 'Leve o relicário' : 'Segure o relicário', 'neutral'); snd('capture', 0.7); }
    else if (k === 'stop') { g.hud.banner(own ? `Parada ${b} alcançada` : `O inimigo alcançou a parada ${b}`, (own ? 'ally' : 'enemy') + ' small'); snd(own ? 'capture' : 'lost'); if (this.p) g.fx.ring(this.p, own ? '#3fa9ff' : '#ff4757', 1, 9, 0.8); }
    else if (k === 'halt') { g.hud.banner(c ? own ? 'Relicário entregue' : 'O inimigo entregou o relicário' : `${own ? 'Sua equipe' : 'O inimigo'} chegou a ${b}%`, own ? 'ally' : 'enemy'); snd(own ? 'capture' : 'lost'); }
    else if (k === 'round') { this.g.face(); g.hud.banner(own ? 'Agora sua equipe escolta' : 'Agora sua equipe defende', 'neutral'); snd('select'); }
    else return false; return true;
  }
}
