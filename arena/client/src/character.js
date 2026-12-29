// Modelo 3D do personagem: carrega o .glb, aplica o material do jogo e o contorno de equipe.
import * as THREE from '../lib/three.module.min.js'; import { GLTFLoader } from '../lib/GLTFLoader.js'; import { clone } from '../lib/SkeletonUtils.js';
import { CHARACTERS } from '../../shared/characters/index.js'; import { modelOf } from '../../shared/cosmetics.js'; import { Animator } from './animator.js'; import { track } from './graphics/textures.js';

const loader = new GLTFLoader(), cache = new Map(), ready = new Set();
/** Baixa o modelo (o da skin, se houver) uma vez só. progress recebe de 0 a 1 quando o tamanho é conhecido. */
export function loadCharacter(id, skin, progress) {
  const at = modelOf(id, skin);
  if (!cache.has(at)) cache.set(at, loader.loadAsync(new URL(`../assets/${at}.glb`, import.meta.url).href, e => { if (e.lengthComputable) progress?.(Math.min(1, e.loaded / e.total)); }).then(g => { ready.add(at); return prepare(g, () => loader.loadAsync(new URL(`../assets/${at}.glb`, import.meta.url).href).then(q => { let img; q.scene.traverse(o => { if (o.isMesh) img = o.material.map.image; }); return img; })); }).catch(e => { cache.delete(at); if (at !== modelOf(id)) return loadCharacter(id); throw e; }));   // skin que não chegou: joga com o original
  return cache.get(at);
}
/** O modelo já foi baixado? */
export const isReady = (id, skin) => ready.has(modelOf(id, skin));
/** again: baixa a textura original outra vez, para quando a opção de texturas sobe (o arquivo está no cache do navegador). */
function prepare(gltf, again) {
  gltf.scene.traverse(o => { if (!o.isMesh) return;
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, map = new Map(), out = new Float32Array(p.count * 3);
    // normais médias por posição: o contorno fica contínuo mesmo com faces planas
    const key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    for (let i = 0; i < p.count; i++) { const k = key(i), v = map.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); map.set(k, v); }
    for (let i = 0; i < p.count; i++) { const v = map.get(key(i)), L = Math.hypot(...v) || 1; out[i * 3] = v[0] / L; out[i * 3 + 1] = v[1] / L; out[i * 3 + 2] = v[2] / L; }
    g.setAttribute('onormal', new THREE.BufferAttribute(out, 3)); track(o.material.map, again);
  });
  return gltf;
}
function bodyMaterial(map) {
  const u = { rim: { value: new THREE.Color(0x9fb4ff) }, rimK: { value: 0.32 }, flash: { value: new THREE.Color(0, 0, 0) }, fade: { value: 0 }, fadeColor: { value: new THREE.Color(0x120d2a) } };
  // as roupas são quase pretas: um pouco da própria textura como luz própria mantém os detalhes visíveis
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.34 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rim,flash,fadeColor;uniform float rimK,fade;')
      .replace('#include <opaque_fragment>', 'float rf=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.6);outgoingLight+=rim*rf*rimK+flash;outgoingLight=mix(outgoingLight,fadeColor,fade);\n#include <opaque_fragment>');
  };
  m.userData.u = u; return m;
}
function outlineMaterial(color, width) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); m.userData.w = { value: width };
  m.onBeforeCompile = s => { s.uniforms.ow = m.userData.w; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 onormal;uniform float ow;').replace('#include <begin_vertex>', 'vec3 transformed=position+onormal*ow;'); };
  return m;
}
export class Character {
  constructor(id, gltf, { outline = null, width = 0.011 } = {}) {
    this.id = id; this.def = CHARACTERS[id]; this.root = new THREE.Group(); this.model = clone(gltf.scene); this.root.add(this.model); this.bones = {};
    let body = null; this.model.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) body = o; });
    this.material = bodyMaterial(body.material.map); body.material = this.material; body.castShadow = true; body.frustumCulled = false; this.body = body;
    if (outline !== null) {
      this.outline = new THREE.SkinnedMesh(body.geometry, outlineMaterial(outline, width)); this.outline.bind(body.skeleton, body.bindMatrix); this.outline.frustumCulled = false; body.parent.add(this.outline);
    }
    this.u = this.material.userData.u; this.flashT = 0; this.anim = new Animator(this);
  }
  /** 1 = sólido. Abaixo disso fica translúcido, sem contorno nem sombra. */
  setAlpha(a) { if (a === this.alpha) return; this.alpha = a; const m = this.material, clear = a < 0.99; if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; } m.opacity = a; this.body.castShadow = !clear; if (this.outline) this.outline.visible = !clear; }
  setOutline(c) { this.outline?.material.color.set(c); }
  flash(color, k = 0.5) { this.u.flash.value.set(color).multiplyScalar(k); this.flashT = 0.12; }
  update(dt, s) { if (this.flashT > 0 && (this.flashT -= dt) <= 0) this.u.flash.value.setRGB(0, 0, 0); this.anim.update(dt, s); }
  boneWorld(name, v = new THREE.Vector3()) { return this.bones[name].getWorldPosition(v); }
  dispose() { this.material.dispose(); this.outline?.material.dispose(); this.root.removeFromParent(); this.body.skeleton.dispose(); }
}
export async function makeCharacter(id, opt) { return new Character(id, await loadCharacter(id, opt?.skin), opt); }
