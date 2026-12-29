// Reflexos do cenário. Nível 1: uma foto do mapa em volta, tirada uma vez, aparece nas superfícies lisas.
// Nível 2: além disso, o chão mostra a cena espelhada, com os personagens, desenhada de novo a cada quadro.
import * as THREE from '../../lib/three.module.min.js';
const P = new THREE.Plane(), Q = new THREE.Vector4(), V4 = new THREE.Vector4(), EYE = new THREE.Vector3(), SIZE = new THREE.Vector2();

export class Reflections {
  /** shine: { textura: força } vindo do mapa. meshes: { textura: [malhas] } do Builder. floor: texturas do chão, todas em y = 0. */
  constructor(scene, { shine = {}, floor = [], from = [0, 14, 0] }, mats) {
    this.scene = scene; this.level = 0; this.list = Object.entries(shine).filter(([k]) => mats.has(k)).map(([k, power]) => ({ m: mats.get(k), power, floor: floor.includes(k) })); this.from = from;
    this.u = { mirror: { value: null }, mirrorSize: { value: new THREE.Vector2(1, 1) }, mirrorOn: { value: 0 } }; this.cam = new THREE.PerspectiveCamera();
    for (const o of this.list) if (o.floor) this.patch(o);
  }
  /** Mistura o espelho no material do chão. Olhando de cima quase não aparece; de raspão, aparece mais, como em piso molhado. */
  patch({ m, power }) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 flat0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nflat0=vec2(normal.y,position.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mirror;uniform vec2 mirrorSize;uniform float mirrorOn;varying vec2 flat0;')
        .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength*=step(.5,flat0.x)*step(abs(flat0.y),1.);')     // só o piso no nível da rua reflete
        .replace('#include <opaque_fragment>', `if(mirrorOn>0.&&flat0.x>.9&&abs(flat0.y)<.1){vec2 q=gl_FragCoord.xy/mirrorSize;q.y=1.-q.y;q+=(diffuseColor.rg-.5)*.012;float e=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.);vec3 r=texture2D(mirror,q).rgb;r=mix(r/12.92,pow((r+.055)/1.055,vec3(2.4)),step(.04045,r));outgoingLight=mix(outgoingLight,r,${(power * 1.7).toFixed(2)}*(.25+.75*e));}\n#include <opaque_fragment>`);
    };
  }
  set(level, r) {
    if (level === this.level) return; this.level = level; if (level && !this.cube) this.photo(r); if (level < 2) { this.rt?.dispose(); this.rt = null; this.u.mirrorOn.value = 0; }
    for (const { m, power, floor } of this.list) { const env = level && !(floor && level > 1) ? this.cube.texture : null; if (m.envMap === env) continue; m.envMap = env; m.combine = THREE.MixOperation; m.reflectivity = power; m.needsUpdate = true; }
  }
  photo(r) {
    const seen = this.scene.children.filter(o => o.userData.mobile && o.visible); for (const o of seen) o.visible = false;
    this.cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); const c = new THREE.CubeCamera(0.5, 400, this.cube); c.position.set(...this.from); c.update(r, this.scene); for (const o of seen) o.visible = true;
  }
  /** Desenha a cena vista por baixo do chão. Chamado antes do quadro principal. target(w, h, opções) cria a imagem. */
  mirror(r, camera, target) {
    if (this.level < 2 || camera.position.y < 0.05) { this.u.mirrorOn.value = 0; return; } r.getDrawingBufferSize(SIZE); this.u.mirrorSize.value.copy(SIZE); const w = SIZE.x >> 1, h = SIZE.y >> 1; if (this.rt?.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt = target(w, h, { depthBuffer: true }); }
    // câmera espelhada em y = 0: a imagem sai de cabeça para baixo e o material do chão desvira ao ler
    const c = this.cam; camera.updateMatrixWorld(); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; c.matrixWorld.copy(camera.matrixWorld).premultiply(FLIP).multiply(FLIP); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(camera.projectionMatrix); c.far = camera.far;
    // corta tudo que está abaixo do chão, dobrando o plano próximo da câmera
    P.set(EYE.set(0, 1, 0), -0.05).applyMatrix4(c.matrixWorldInverse); V4.set(P.normal.x, P.normal.y, P.normal.z, P.constant); const e = c.projectionMatrix.elements; Q.set((Math.sign(V4.x) + e[8]) / e[0], (Math.sign(V4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); V4.multiplyScalar(2 / V4.dot(Q)); e[2] = V4.x; e[6] = V4.y; e[10] = V4.z + 1; e[14] = V4.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.u.mirrorOn.value = 0; this.u.mirror.value = null; const auto = r.shadowMap.autoUpdate, was = r.getRenderTarget(); r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.render(this.scene, c); r.setRenderTarget(was); r.shadowMap.autoUpdate = auto; this.u.mirror.value = this.rt.texture; this.u.mirrorOn.value = 1;
  }
  dispose() { this.cube?.dispose(); this.rt?.dispose(); }
}
const FLIP = new THREE.Matrix4().makeScale(1, -1, 1);
