// Modelo 3D do personagem: carrega o .glb, aplica o material do jogo e o contorno de equipe.
import * as THREE from '../lib/three.module.min.js'; import { GLTFLoader } from '../lib/GLTFLoader.js'; import { clone } from '../lib/SkeletonUtils.js';
import { CHARACTERS } from '../../shared/characters/index.js'; import { modelOf } from '../../shared/cosmetics.js'; import { Animator } from './animator.js'; import { track, untrack } from './graphics/textures.js'; import { LOOSE, SWAY, Sway, drape, loosen } from './motion/sway.js';

const loader = new GLTFLoader(), cache = new Map(), ready = new Set(), url = at => new URL(`../assets/${at}.glb`, import.meta.url).href;
const ROOM = 12;   // modelos prontos ao mesmo tempo. Uma partida cabe inteira; os que ninguém está usando saem, do mais antigo para o mais novo
const STANDIN = ['character01', 'character02', 'character04'];   // quem aparece no lugar de um modelo que não chegou
let turn = 0;
const again = at => () => loader.loadAsync(at).then(q => { let img; q.scene.traverse(o => { if (o.isMesh) img = o.material.map.image; }); return img; });
/** Baixa o modelo (o da skin, se houver) uma vez só. progress recebe de 0 a 1 quando o tamanho é conhecido. */
export function loadCharacter(id, skin, progress, tries = 0) {
  const at = modelOf(id, skin), old = cache.get(at); if (old) { old.last = ++turn; return old.p; }
  const e = { at, last: ++turn, used: 0, gltf: null, p: null }; cache.set(at, e);
  e.p = loader.loadAsync(url(at), x => { if (x.lengthComputable) progress?.(Math.min(1, x.loaded / x.total)); }).then(g => { ready.add(at); g.entry = e; e.gltf = prepare(g, again(url(at))); tidy(); return g; }).catch(async err => {   // skin que não chegou: joga com o original; original que não chegou: tenta de novo e, por fim, entra com o modelo de outro
    cache.delete(at); if (at !== modelOf(id)) return loadCharacter(id); if (tries < 2) { await new Promise(r => setTimeout(r, 900 * (tries + 1))); return loadCharacter(id, skin, progress, tries + 1); }
    const other = STANDIN.find(x => x !== id && ready.has(x)) || STANDIN[STANDIN.indexOf(id) + 1]; if (!other) throw err; return loadCharacter(other, null, progress, 1);
  });
  return e.p;
}
/** O modelo já está pronto para aparecer? */
export const isReady = (id, skin) => ready.has(modelOf(id, skin));
/** Solta da memória os modelos parados há mais tempo. O arquivo continua no navegador: se voltar a aparecer, não baixa de novo. */
function tidy() {
  let extra = cache.size - ROOM; if (extra <= 0) return;
  for (const e of [...cache.values()].sort((a, b) => a.last - b.last)) { if (extra <= 0) break; if (e.used || !e.gltf || e.last > turn - 3) continue; cache.delete(e.at); ready.delete(e.at); extra--; e.gltf.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); untrack(o.material.map); o.material.dispose(); } }); }
}
/** Traz só os arquivos, um de cada vez, para a hora em que forem usados. busy(): enquanto for verdade, espera. */
export async function fetchAhead(ids, busy) {
  for (const id of ids) { while (busy()) await new Promise(r => setTimeout(r, 1500)); if (cache.has(modelOf(id))) continue; try { await (await fetch(url(modelOf(id)))).arrayBuffer(); } catch { /* sem conexão agora: baixa quando precisar */ } }
}
/** retry: baixa a textura original outra vez, para quando a opção de texturas sobe (o arquivo está no cache do navegador). */
function prepare(gltf, retry) {
  gltf.scene.traverse(o => { if (!o.isMesh) return;
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, map = new Map(), out = new Float32Array(p.count * 3);
    // normais médias por posição: o contorno fica contínuo mesmo com faces planas
    const key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    for (let i = 0; i < p.count; i++) { const k = key(i), v = map.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); map.set(k, v); }
    for (let i = 0; i < p.count; i++) { const v = map.get(key(i)), L = Math.hypot(...v) || 1; out[i * 3] = v[0] / L; out[i * 3 + 1] = v[1] / L; out[i * 3 + 2] = v[2] / L; }
    g.setAttribute('onormal', new THREE.BufferAttribute(out, 3)); if (o.isSkinnedMesh) { drape(o); g.setAttribute('loose', new THREE.BufferAttribute(loosen(o), 2)); } track(o.material.map, retry);
  });
  return gltf;
}
function bodyMaterial(map, sway) {
  const u = { rim: { value: new THREE.Color(0x9fb4ff) }, rimK: { value: 0.32 }, flash: { value: new THREE.Color(0, 0, 0) }, fade: { value: 0 }, fadeColor: { value: new THREE.Color(0x120d2a) } };
  // as roupas são quase pretas: um pouco da própria textura como luz própria mantém os detalhes visíveis
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.34 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, sway.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LOOSE).replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + SWAY);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rim,flash,fadeColor;uniform float rimK,fade;')
      .replace('#include <opaque_fragment>', 'float rf=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.6);outgoingLight+=rim*rf*rimK+flash;outgoingLight=mix(outgoingLight,fadeColor,fade);\n#include <opaque_fragment>');
  };
  m.userData.u = u; return m;
}
function outlineMaterial(color, width, sway) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); m.userData.w = { value: width };
  m.onBeforeCompile = s => { s.uniforms.ow = m.userData.w; Object.assign(s.uniforms, sway.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 onormal;uniform float ow;' + LOOSE).replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + SWAY).replace('#include <begin_vertex>', 'vec3 transformed=position+onormal*ow;'); };
  return m;
}
export class Character {
  constructor(id, gltf, { outline = null, width = 0.011, skin = null, set = null } = {}) {
    this.id = id; this.set = set; this.skin = skin; this.def = CHARACTERS[id]; this.entry = gltf.entry; if (this.entry) { this.entry.used++; this.entry.last = ++turn; } this.root = new THREE.Group(); this.model = clone(gltf.scene); this.root.add(this.model); this.bones = {};
    let body = null; this.model.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) body = o; });
    this.sway = new Sway(this); this.material = bodyMaterial(body.material.map, this.sway); body.material = this.material; body.castShadow = true; body.frustumCulled = false; this.body = body;
    if (outline !== null) {
      this.outline = new THREE.SkinnedMesh(body.geometry, outlineMaterial(outline, width, this.sway)); this.outline.bind(body.skeleton, body.bindMatrix); this.outline.frustumCulled = false; body.parent.add(this.outline);
    }
    this.u = this.material.userData.u; this.flashT = 0; this.anim = new Animator(this);
  }
  /** 1 = sólido. Abaixo disso fica translúcido, sem contorno nem sombra. */
  setAlpha(a) { if (a === this.alpha) return; this.alpha = a; const m = this.material, clear = a < 0.99; if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; } m.opacity = a; this.body.castShadow = !clear; if (this.outline) this.outline.visible = !clear; }
  setOutline(c) { this.outline?.material.color.set(c); }
  flash(color, k = 0.5) { this.u.flash.value.set(color).multiplyScalar(k); this.flashT = 0.12; }
  update(dt, s) { if (this.flashT > 0 && (this.flashT -= dt) <= 0) this.u.flash.value.setRGB(0, 0, 0); this.anim.update(dt, s); this.sway.update(dt, this.anim); }
  boneWorld(name, v = new THREE.Vector3()) { return this.bones[name].getWorldPosition(v); }
  dispose() { if (this.entry) { this.entry.used--; this.entry = null; tidy(); } this.material.dispose(); this.outline?.material.dispose(); this.root.removeFromParent(); this.body.skeleton.dispose(); }
}
/** Invocação com esqueleto (client/assets/creatures): mesma casca dos personagens, com o próprio conjunto de animações. Baixa uma vez e fica. */
const beasts = new Map();
export function loadCreature(name) { const at = new URL(`../assets/creatures/${name}.glb`, import.meta.url).href; if (!beasts.has(name)) beasts.set(name, loader.loadAsync(at).then(g => prepare(g, again(at))).catch(e => { beasts.delete(name); throw e; })); return beasts.get(name); }
export async function makeCreature(name, set, opt) { return new Character(name, await loadCreature(name), { ...opt, set }); }
export async function makeCharacter(id, opt) { return new Character(id, await loadCharacter(id, opt?.skin), opt); }
