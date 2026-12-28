// Cena da partida: luz, céu e cenário do mapa carregado, curas, plataformas e portas das bases. O desenho de cada mapa fica em maps/.
import * as THREE from '../lib/three.module.min.js'; import { Builder } from './maps/kit.js'; import { loadMap } from '../../shared/maps/index.js';

export const TEAM = { ally: 0x3fa9ff, enemy: 0xff4757, neutral: 0xf3ead8 };
const LOOKS = { map01: () => import('./maps/map01.js'), map02: () => import('./maps/map02.js'), map03: () => import('./maps/map03.js'), map04: () => import('./maps/map04.js') };
/** Baixa só o mapa pedido: a forma (colisão) e a aparência. */
export async function loadWorld(id) { const [map, look] = await Promise.all([loadMap(id), LOOKS[id]()]); return { map, look: look.default }; }

export class World {
  constructor({ map, look }, { shadows = true } = {}) {
    this.map = map; const s = this.scene = new THREE.Scene(), b = this.b = new Builder(s, look.textures); s.fog = new THREE.Fog(...look.fog); this.lights(s, look, shadows); look.build(b, map); b.finish(); this.pickups(s); this.barriers(s, look.door);
  }
  lights(s, look, shadows) {
    const [c, i, p] = look.sun; this.off = p; s.add(new THREE.HemisphereLight(...look.hemi)); const d = this.sun = new THREE.DirectionalLight(c, i); d.position.set(...p); s.add(d, d.target);
    if (shadows) { d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 5; c.far = 110; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.035; }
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
  dispose() { this.scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); } }); this.sun.shadow?.map?.dispose(); this.scene.clear(); }
}
