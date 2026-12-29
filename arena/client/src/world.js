// Cena da partida: luz, céu e cenário do mapa carregado, curas, plataformas e portas das bases. O desenho de cada mapa fica em maps/.
import * as THREE from '../lib/three.module.min.js'; import { Builder } from './maps/kit.js'; import { loadMap } from '../../shared/maps/index.js';

import { SHADOWS, DISTANCE, DENSITY } from './graphics/levels.js'; import { untrack } from './graphics/textures.js'; import { Reflections } from './graphics/reflections.js';

// Triângulo visto exatamente de lado pode dar uma cor que não é número; o brilho e os reflexos espalhariam isso em quadrados pretos.
THREE.ShaderChunk.opaque_fragment = 'if(!(dot(outgoingLight,vec3(1.))<1e4))outgoingLight=vec3(.2);\n' + THREE.ShaderChunk.opaque_fragment;

export const TEAM = { ally: 0x3fa9ff, enemy: 0xff4757, neutral: 0xf3ead8 };
const LOOKS = { map01: () => import('./maps/map01.js'), map02: () => import('./maps/map02.js'), map03: () => import('./maps/map03.js'), map04: () => import('./maps/map04.js') };
/** Baixa só o mapa pedido: a forma (colisão) e a aparência. */
export async function loadWorld(id) { const [map, look] = await Promise.all([loadMap(id), LOOKS[id]()]); return { map, look: look.default }; }

export class World {
  constructor({ map, look }) {
    this.map = map; this.look = look; const s = this.scene = new THREE.Scene(), b = this.b = new Builder(s, look.textures, map.size); s.fog = new THREE.Fog(...look.fog); this.lights(s, look); look.build(b, map); b.finish(); this.pickups(s); this.barriers(s, look.door); this.mirrors = new Reflections(s, look, b.mats);
  }
  /** Opções gráficas, na entrada e quando mudam no meio da partida. */
  graphics(g) {
    const d = this.sun, S = SHADOWS[g.shadows], D = DISTANCE[g.distance], [, near, far] = this.look.fog; d.castShadow = !!S;
    if (S) { d.shadow.map?.dispose(); d.shadow.map = null; d.shadow.mapSize.set(S.size, S.size); const c = d.shadow.camera; c.left = c.bottom = -S.reach; c.right = c.top = S.reach; c.updateProjectionMatrix(); d.shadow.radius = S.soft ? 1 : 0.7; }
    this.scene.fog.near = D ? Math.min(near, D.near) : near; this.scene.fog.far = D ? Math.min(far, D.far) : far; this.far = D ? D.far + 4 : 500; for (const { g: q, n } of this.b.drifts) q.setDrawRange(0, Math.round(n * DENSITY[g.particles])); this.level = g.reflections;
  }
  /** Reflexos: só depois que a cena está montada. */
  reflect(r, camera, screen) { if (this.mirrors.level !== this.level) this.mirrors.set(this.level, r); this.mirrors.mirror(r, camera, (...a) => screen.target(...a)); }
  lights(s, look) {
    const [c, i, p] = look.sun; this.off = p; s.add(new THREE.HemisphereLight(...look.hemi)); const d = this.sun = new THREE.DirectionalLight(c, i); d.position.set(...p); s.add(d, d.target);
    const q = d.shadow.camera; q.near = 5; q.far = 110; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.035;
  }
  pickups(s) {
    this.packs = this.map.packs.map(k => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x7dffb0 }), z = k.big ? 1.35 : 1; g.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.2), m), new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), m)); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * z, 0.9 * z, 0.14, 8), new THREE.MeshLambertMaterial({ color: 0x5b6b78, flatShading: true })); b.position.set(k.x, k.y + 0.07, k.z); s.add(b); g.scale.setScalar(z); g.position.set(k.x, k.y + 1, k.z); s.add(g); return g; });
    this.padM = new THREE.MeshBasicMaterial({ color: 0x8fe8ff, transparent: true, opacity: 0.85 }); this.padR = []; for (const p of this.map.pads) for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(p.r * (1 - i * 0.22), 0.05, 5, 24), this.padM); r.rotation.x = Math.PI / 2; r.position.set(p.x, p.y + 0.08, p.z); r.userData.i = i; r.userData.y = p.y; s.add(r); this.padR.push(r); }
  }
  barriers(s, alpha = 0.16) {
    this.barrier = [0, 1].map(t => { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: alpha, side: THREE.DoubleSide, depthWrite: false }); for (const d of this.map.doors) { const p = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), m), k = t ? -1 : 1; p.rotation.y = Math.PI / 2; p.position.set(this.map.spawnRoom[0].x1 * k, d.y + d.h / 2, d.z * k); s.add(p); } return m; });
  }
  setTeam(team) { this.barrier[team].color.set(TEAM.ally); this.barrier[1 - team].color.set(TEAM.enemy); }
  update(t, dt, focus, packs) {
    const [x, y, z] = this.off; this.b.step(t, dt, focus); this.sun.target.position.copy(focus); this.sun.position.set(focus.x + x, focus.y + y, focus.z + z);
    this.packs.forEach((g, i) => { g.visible = !packs || !!packs[i]; g.rotation.y = t * 1.8; g.position.y = this.map.packs[i].y + 1 + Math.sin(t * 2 + i) * 0.1; }); for (const r of this.padR) r.position.y = r.userData.y + 0.08 + ((t * 0.9 + r.userData.i * 0.33) % 1) * 0.8;
  }
  /** Libera a memória de vídeo: só um mapa fica montado por vez. */
  dispose() { this.scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { if (m.map) untrack(m.map); if (m.emissiveMap) untrack(m.emissiveMap); m.dispose(); } }); this.mirrors.dispose(); this.sun.shadow?.map?.dispose(); this.scene.clear(); }
}
