// Dono do WebGL: cena, luzes, céu, sombras, pós-processamento e resolução.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { setTextureQuality } from './materials.js';
import { AutoResolution } from './quality.js';
import { makeSky, SKY } from './sky.js';

const GRADE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
void main(){
  vec4 c = texture2D(tDiffuse, vUv);
  float l = dot(c.rgb, vec3(.299,.587,.114));
  c.rgb = mix(vec3(l), c.rgb, 1.1);
  c.rgb += mix(vec3(-.012,.004,.028), vec3(.016,.004,-.014), smoothstep(.1,.8,l));
  vec2 d = vUv - .5;
  c.rgb *= 1. - dot(d,d) * .5;
  gl_FragColor = c;
}`,
};

export class Renderer {
  constructor(canvas) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.05;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(SKY.horizon, 40, 200);
    this.camera = new THREE.PerspectiveCamera(65, 1, 0.12, 700);
    this.scene.add(new THREE.HemisphereLight('#9fb4ee', '#8a6552', 1.75));
    this.sun = new THREE.DirectionalLight('#ffc792', 3.3);
    this.sunDir = new THREE.Vector3(...SKY.sun).normalize();
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun, this.sun.target);
    this.sky = makeSky(); this.scene.add(this.sky);
    this.auto = new AutoResolution();
    this.shift = { x: 0, y: 0 };          // desloca o enquadramento (menu)
    this.lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.needsRebuild = true; });
  }

  apply(g) {
    this.q = g;
    setTextureQuality(g.textures, this.gl.capabilities.getMaxAnisotropy());
    const size = [0, 1024, 2048, 2048, 4096][g.shadows], reach = [0, 16, 24, 38, 46][g.shadows];
    this.gl.shadowMap.enabled = this.sun.castShadow = !!size;
    if (size) {
      const s = this.sun.shadow, c = s.camera;
      s.mapSize.set(Math.min(size, this.gl.capabilities.maxTextureSize), Math.min(size, this.gl.capabilities.maxTextureSize));
      s.map?.dispose(); s.map = null;
      c.left = c.bottom = -reach; c.right = c.top = reach; c.near = 1; c.far = 130; c.updateProjectionMatrix();
      this.texel = reach * 2 / size;
    }
    this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
    this.scene.fog.near = g.drawDistance * 0.3; this.scene.fog.far = g.drawDistance * 1.35;
    this.auto.reset();
    this.buildPost();
    this.resize();
  }

  buildPost() {
    if (this.composer) { this.composer.passes.forEach(p => p.dispose?.()); this.composer.dispose(); this.composer = null; }
    if (!this.q.post) return;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.q.post > 1 ? 4 : 0 });
    this.composer = new EffectComposer(this.gl, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.55, 0.95));
    this.composer.addPass(new OutputPass());
    this.composer.addPass(new ShaderPass(GRADE));
  }

  get pixelRatio() {
    return Math.max(0.4, Math.min(window.devicePixelRatio || 1, 2) * this.q.renderScale * this.auto.factor);
  }

  resize() {
    if (!this.q) return;
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const pr = Math.min(this.pixelRatio, 4096 / Math.max(w, h));   // teto de segurança para telas grandes
    this.gl.setPixelRatio(pr); this.gl.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(pr); this.composer.setSize(w, h); }
    this.camera.aspect = w / h;
    this.applyShift();
  }

  setShift(x, y) { if (x !== this.shift.x || y !== this.shift.y) { this.shift = { x, y }; this.applyShift(); } }
  applyShift() {
    const w = innerWidth, h = innerHeight, { x, y } = this.shift;
    if (x || y) this.camera.setViewOffset(w, h, -x * w, -y * h, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  /** A sombra acompanha o foco, presa à grade de texels para não tremer. */
  focusShadow(p) {
    const t = (this.texel || 0.05) * 4, x = Math.round(p.x / t) * t, z = Math.round(p.z / t) * t;
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x, 0, z).addScaledVector(this.sunDir, 60);
  }

  sample(dt, target) { if (this.auto.sample(dt, target)) this.resize(); }

  render() {
    if (this.lost) return;
    this.sky.position.copy(this.camera.position);
    if (this.composer) this.composer.render(); else this.gl.render(this.scene, this.camera);
  }
}
