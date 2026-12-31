// Modelo 3D do personagem: carrega o .glb, aplica o material do jogo e o contorno de equipe.
import * as THREE from '../lib/three.module.min.js'; import { GLTFLoader } from '../lib/GLTFLoader.js'; import { clone } from '../lib/SkeletonUtils.js';
import { CHARACTERS } from '../../shared/characters/index.js'; import { modelOf } from '../../shared/cosmetics.js'; import { Animator } from './animator.js'; import { track, untrack } from './graphics/textures.js'; import { LOOSE, SWAY, Sway, drape, loosen } from './motion/sway.js';

const loader = new GLTFLoader(), cache = new Map(), ready = new Set(), url = at => new URL(`../assets/${at}.glb`, import.meta.url).href;
const ROOM = 12;   // modelos prontos ao mesmo tempo. Uma partida cabe inteira; os que ninguém está usando saem, do mais antigo para o mais novo
/** Cor do nanquim. */
export const PEN = 0x07050e;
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
    const g = o.geometry; g.setAttribute('onormal', averaged(g)); if (o.isSkinnedMesh) { drape(o); g.setAttribute('loose', new THREE.BufferAttribute(loosen(o), 2)); } track(o.material.map, retry);
  });
  return gltf;
}
/** Sombra em três degraus, como pintura de quadrinho: escuro, meio-tom e luz, com a passagem curta. */
const TONES = '(.62+.36*smoothstep(.78-fw,.78+fw,lit)+.34*smoothstep(1.25-fw,1.25+fw,lit))';
function bodyMaterial(map, sway) {
  const u = { rim: { value: new THREE.Color(0x9fb4ff) }, rimK: { value: 0.32 }, flash: { value: new THREE.Color(0, 0, 0) }, fade: { value: 0 }, fadeColor: { value: new THREE.Color(0x120d2a) } };
  // as roupas são quase pretas: um pouco da própria textura como luz própria mantém os detalhes visíveis
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.34 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, sway.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LOOSE).replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + SWAY);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rim,flash,fadeColor;uniform float rimK,fade;')
      .replace('#include <opaque_fragment>', `float lit=dot(outgoingLight,vec3(.33))/max(.004,dot(diffuseColor.rgb,vec3(.33))),fw=max(.02,fwidth(lit)),tone=${TONES};outgoingLight*=mix(1.,tone/max(lit,.05),.7);float nv=1.-abs(dot(normalize(normal),normalize(vViewPosition))),rf=pow(nv,2.6)+smoothstep(.62,.7,nv)*.55*step(0.,normalize(normal).y+.25);outgoingLight+=rim*rf*rimK+flash;outgoingLight=mix(outgoingLight,fadeColor,fade);\n#include <opaque_fragment>`);
  };
  m.userData.u = u; return m;
}
/** Traço de nanquim: a casca do modelo, virada do avesso, empurrada para fora. A largura cresce com a distância, para o traço ter quase a mesma espessura na tela de perto e de longe,
 *  e varia um pouco ao longo do corpo, como linha desenhada à mão. A casca
 *  fica um pouco mais funda que o modelo, para não furar as emendas da roupa. extra: quanto mais fundo ainda (o aro da equipe, em volta do nanquim). */
/** Corpo de luz ou de água: o nanquim preto engoliria os raios e respingos finos, então o traço é da cor do corpo e mais leve. */
const SKIN_PEN = { 'skin.character31.thunder': [0x8a5a00, 0.55], 'skin.character29.water': [0x2b5f96, 0.6] };
function outlineMaterial(color, width, sway, extra = 0) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); m.userData.w = { value: width };
  m.onBeforeCompile = s => { s.uniforms.ow = m.userData.w; Object.assign(s.uniforms, sway?.u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 onormal;uniform float ow;${sway ? LOOSE : ''}`)
    .replace('#include <begin_vertex>', 'float far=-(modelViewMatrix*vec4(position,1.)).z,pen=.92+.2*sin(position.y*9.+1.)*sin(position.y*3.7+position.z*6.);vec3 transformed=position+onormal*ow*pen*clamp(far*projectionMatrix[1][1]*.13,.55,4.2);' ).replace('#include <project_vertex>', `#include <project_vertex>\nvec4 deep=projectionMatrix*(mvPosition-vec4(0.,0.,${(0.018 + extra).toFixed(3)},0.));gl_Position.z=deep.z/deep.w*gl_Position.w;`); if (sway) s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + SWAY); };
  m.customProgramCacheKey = () => `ink${sway ? 1 : 0}${extra}`; return m;
}
/** Contorno das peças soltas (armas na mão): uma casca só, com as normais médias de cada ponto. */
const INK = new WeakMap();
export function inkShell(mesh, width = 0.008) {
  let g = INK.get(mesh.geometry); if (!g) { g = mesh.geometry.clone(); g.setAttribute('onormal', averaged(g)); INK.set(mesh.geometry, g); }
  const o = new THREE.Mesh(g, outlineMaterial(PEN, width, null)); o.castShadow = false; mesh.add(o); return o;
}
/** Normais médias por posição: o contorno fica contínuo mesmo com faces planas. */
function averaged(g) {
  const p = g.attributes.position, n = g.attributes.normal, map = new Map(), out = new Float32Array(p.count * 3), key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = map.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); map.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = map.get(key(i)), L = Math.hypot(...v) || 1; out[i * 3] = v[0] / L; out[i * 3 + 1] = v[1] / L; out[i * 3 + 2] = v[2] / L; } return new THREE.BufferAttribute(out, 3);
}
export class Character {
  constructor(id, gltf, { outline = null, width = 0.011, team = null, skin = null, set = null } = {}) {
    if (outline !== null && SKIN_PEN[skin]) { outline = SKIN_PEN[skin][0]; width *= SKIN_PEN[skin][1]; }
    this.id = id; this.set = set; this.skin = skin; this.def = CHARACTERS[id]; this.entry = gltf.entry; if (this.entry) { this.entry.used++; this.entry.last = ++turn; } this.root = new THREE.Group(); this.model = clone(gltf.scene); this.root.add(this.model); this.bones = {};
    let body = null; this.model.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) body = o; });
    this.sway = new Sway(this); this.material = bodyMaterial(body.material.map, this.sway); body.material = this.material; body.castShadow = true; body.frustumCulled = false; this.body = body;
    if (outline !== null) {
const shell = m => { const o = new THREE.SkinnedMesh(body.geometry, m); o.bind(body.skeleton, body.bindMatrix); o.frustumCulled = false; body.parent.add(o); return o; };
      this.outline = shell(outlineMaterial(outline, width, this.sway)); if (team !== null) this.halo = shell(outlineMaterial(team, width * 2.1, this.sway, 0.04));   // aro da equipe por fora do nanquim
    }
    this.u = this.material.userData.u; this.flashT = 0; this.anim = new Animator(this);
  }
  /** 1 = sólido. Abaixo disso fica translúcido, sem contorno nem sombra. */
  setAlpha(a) { if (a === this.alpha) return; this.alpha = a; const m = this.material, clear = a < 0.99; if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; } m.opacity = a; this.body.castShadow = !clear; if (this.outline) this.outline.visible = !clear; if (this.halo) this.halo.visible = !clear; }
  setOutline(c) { this.outline?.material.color.set(c); }
  flash(color, k = 0.5) { this.u.flash.value.set(color).multiplyScalar(k); this.flashT = 0.12; }
  update(dt, s) { if (this.flashT > 0 && (this.flashT -= dt) <= 0) this.u.flash.value.setRGB(0, 0, 0); this.come(dt); this.anim.update(dt, s); this.sway.update(dt, this.anim); }
  /** Entrada em cena da Formação: só o desenho se mexe; o lugar do personagem na partida é o mesmo. */
  enter(kind) { this.coming = { kind, t: 0 }; this.come(0); }
  come(dt) {
    const c = this.coming, m = this.model; if (!c) return; const T = { fall: 0.24, rise: 0.5, pop: 0.4, float: 0.8, launch: 0.75, slide: 0.3, spin: 0.55 }[c.kind]; c.t += dt; const k = Math.min(1, c.t / T), e = 1 - (1 - k) ** 3, land = 1 - 0.16 * Math.sin(Math.min(1, Math.max(0, (c.t - T) / 0.22)) * Math.PI);
    let y = 0, z = 0, r = 0, w = 1, h = 1; if (c.kind === 'fall') { y = 8 * (1 - k * k); h = k < 1 ? 1.12 : land; w = 2 - h; } else if (c.kind === 'rise') y = -2 * (1 - e); else if (c.kind === 'float') y = 2.7 * (1 - e); else if (c.kind === 'launch') { y = k < 1 ? -1.6 * (1 - Math.min(1, k * 5)) + Math.sin(k * Math.PI) * 2.5 : 0; r = k * 6.2832; h = k < 1 ? 1 : land; w = 2 - h; } else if (c.kind === 'slide') { z = -3 * (1 - e); w = 1; } else { const q = k < 1 ? 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 : 1; w = h = Math.max(0.02, q); if (c.kind === 'spin') r = (1 - e) * -12.566; }
    this.lift = y; m.position.y = y; m.position.z = z; m.rotation.y = r; m.scale.set(w, h, w); if (c.t > T + 0.25) { this.coming = null; this.lift = 0; m.position.set(0, 0, 0); m.rotation.y = 0; m.scale.setScalar(1); }
  }
  boneWorld(name, v = new THREE.Vector3()) { return this.bones[name].getWorldPosition(v); }
  dispose() { if (this.entry) { this.entry.used--; this.entry = null; tidy(); } this.material.dispose(); this.outline?.material.dispose(); this.halo?.material.dispose(); this.root.removeFromParent(); this.body.skeleton.dispose(); }
}
/** Invocação com esqueleto (client/assets/creatures): mesma casca dos personagens, com o próprio conjunto de animações. Baixa uma vez e fica. */
const beasts = new Map();
export function loadCreature(name) { const at = new URL(`../assets/creatures/${name}.glb`, import.meta.url).href; if (!beasts.has(name)) beasts.set(name, loader.loadAsync(at).then(g => prepare(g, again(at))).catch(e => { beasts.delete(name); throw e; })); return beasts.get(name); }
export async function makeCreature(name, set, opt) { return new Character(name, await loadCreature(name), { ...opt, set }); }
export async function makeCharacter(id, opt) { return new Character(id, await loadCharacter(id, opt?.skin), opt); }
