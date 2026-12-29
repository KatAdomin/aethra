// Desenho do quadro: direto na tela quando dá, ou por uma imagem intermediária quando há suavização ou pós-processamento.
import * as THREE from '../../lib/three.module.min.js'; import { AutoScale, SHADOWS } from './levels.js'; import { setTextures } from './textures.js';

const VERT = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 u;' + fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
const tex = () => ({ value: null }), vec = () => ({ value: new THREE.Vector2() });
// guarda o que é realmente claro; o joelho suave evita que a borda pisque
const BRIGHT = 'uniform sampler2D a;uniform vec2 p;void main(){vec3 c=(texture2D(a,u+p*vec2(-1.,-1.)).rgb+texture2D(a,u+p*vec2(1.,-1.)).rgb+texture2D(a,u+p*vec2(-1.,1.)).rgb+texture2D(a,u+p).rgb)*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.88,1.,l),1.);}';
const BLUR = 'uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+p*1.385).rgb+texture2D(a,u-p*1.385).rgb)*.316;c+=(texture2D(a,u+p*3.231).rgb+texture2D(a,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}';
const FINAL = `uniform sampler2D a,b,d;uniform vec2 p;uniform float bloom,grade;
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 smoothed(vec2 q){vec3 m=texture2D(a,q).rgb;float l=L(m),nw=L(texture2D(a,q+vec2(-1.,-1.)*p).rgb),ne=L(texture2D(a,q+vec2(1.,-1.)*p).rgb),sw=L(texture2D(a,q+vec2(-1.,1.)*p).rgb),se=L(texture2D(a,q+p).rgb),lo=min(l,min(min(nw,ne),min(sw,se))),hi=max(l,max(max(nw,ne),max(sw,se)));
if(hi-lo<max(.04,hi*.12))return m;vec2 g=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));float r=1./(min(abs(g.x),abs(g.y))+max((nw+ne+sw+se)*.03125,.0078));g=clamp(g*r,-8.,8.)*p;
vec3 A=.5*(texture2D(a,q-g*.1667).rgb+texture2D(a,q+g*.1667).rgb),B=A*.5+.25*(texture2D(a,q-g*.5).rgb+texture2D(a,q+g*.5).rgb);float k=L(B);return k<lo||k>hi?A:B;}
void main(){
#ifdef FXAA
vec3 c=smoothed(u);
#else
vec3 c=texture2D(a,u).rgb;
#endif
if(bloom>0.){vec3 g=texture2D(b,u).rgb*.6+texture2D(d,u).rgb*.7;c+=g*bloom*(1.-c*.6);}
if(grade>0.){float l=L(c);c=mix(vec3(l),c,1.09);c=mix(c,c*c*(3.-2.*c),.16);vec2 v=u-.5;c*=1.-dot(v,v)*.42;}
gl_FragColor=vec4(c,1.);}`;

export class Screen {
  /** g: opções gráficas já conferidas (ver levels.js). */
  constructor(canvas, g) {
    this.g = g; /* twice: a placa oferece MSAA 2×? Sem isso ela arredonda para 4× */ const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.toneMapping = THREE.NoToneMapping; this.auto = new AutoScale(); const gl = r.getContext(); this.twice = [...gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA8, gl.SAMPLES) || []].includes(2); this.scenes = new Set(); this.w = this.h = 1; this.shown = { t: 0, n: 0 };
    this.cam = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.quad.frustumCulled = false; this.stage = new THREE.Scene(); this.stage.add(this.quad);
    this.bright = pass(BRIGHT, { a: tex(), p: vec() }); this.blur = pass(BLUR, { a: tex(), p: vec() }); this.final = pass(FINAL, { a: tex(), b: tex(), d: tex(), p: vec(), bloom: { value: 0 }, grade: { value: 0 } });
    this.meter = document.createElement('div'); this.meter.id = 'fps'; this.meter.hidden = true; document.body.append(this.meter);
  }
  /** Uma cena que muda com as opções: precisa de `graphics(g)`. */
  join(s) { this.scenes.add(s); s.graphics(this.g); } drop(s) { this.scenes.delete(s); }
  /** Aplica as opções atuais, com o jogo rodando. */
  apply() {
    const g = this.g, r = this.r, soft = SHADOWS[g.shadows]?.soft === false ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; setTextures(g.textures); if (!g.auto) this.auto.k = 1; this.auto.reset();
    if (r.shadowMap.type !== soft) { r.shadowMap.type = soft; for (const s of this.scenes) s.scene?.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); }
    for (const s of this.scenes) s.graphics(g); this.meter.hidden = !g.fps; this.free(); this.size();
  }
  resize(w, h) { this.w = w; this.h = h; this.size(); }
  get ratio() { return Math.max(0.2, devicePixelRatio * this.g.scale * this.auto.k); }
  size() { const r = this.r, k = this.ratio; r.setPixelRatio(k); r.setSize(this.w, this.h, false); const c = r.domElement; if (this.main && (this.main.width !== c.width || this.main.height !== c.height)) this.free(); }
  free() { for (const t of [this.main, this.last, ...this.glow || []]) t?.dispose(); this.main = this.last = this.glow = null; }
  /** Imagem com as mesmas cores da tela: o three.js só converte para a tela ou para um alvo marcado assim, e a mistura das transparências depende disso.
   *  O formato fica explícito: sem ele a textura e as amostras do MSAA saem diferentes e a cópia falha. */
  target(w, h, opt = {}) { const t = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { depthBuffer: false, ...opt }); t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8'; return t; }
  draw(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.stage, this.cam); }
  /** bloom: quanto o cenário brilha com o pós-processamento. Mapas claros usam pouco, para não lavar a imagem.
   *  over: um passe a mais por cima do quadro pronto (cenas de MVP). */
  render(scene, camera, bloom = 0.2, over = null) {
    const g = this.g, r = this.r; if (!g.aa && !g.post && !over) { r.render(scene, camera); return; }
    const c = r.domElement, W = c.width, H = c.height; this.main ||= this.target(W, H, { depthBuffer: true, samples: [0, 0, 2, 4][g.aa] }); r.setRenderTarget(this.main); r.render(scene, camera); const F = this.final, u = F.uniforms, auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (g.post) {
      const G = this.glow ||= [4, 4, 12, 12].map(k => this.target(W / k | 0, H / k | 0)); this.bright.uniforms.a.value = this.main.texture; this.bright.uniforms.p.value.set(1 / W, 1 / H); this.draw(this.bright, G[0]); const B = this.blur.uniforms;
      for (const [from, to, x, y] of [[0, 1, 1, 0], [1, 0, 0, 1], [0, 2, 1, 0], [2, 3, 0, 1], [3, 2, 1, 0], [2, 3, 0, 1]]) { B.a.value = G[from].texture; B.p.value.set(x / G[to].width, y / G[to].height); this.draw(this.blur, G[to]); }
      u.b.value = G[0].texture; u.d.value = G[3].texture;
    }
    u.a.value = this.main.texture; u.p.value.set(1 / W, 1 / H); u.bloom.value = g.post ? bloom : 0; u.grade.value = g.post > 1 ? 1 : 0; const fx = g.aa === 1; if (!!F.defines.FXAA !== fx) { if (fx) F.defines.FXAA = 1; else delete F.defines.FXAA; F.needsUpdate = true; } if (over) { this.last ||= this.target(W, H); this.draw(F, this.last); over.uniforms.a.value = this.last.texture; over.uniforms.p.value.set(1 / W, 1 / H); this.draw(over, null); } else this.draw(F, null); r.shadowMap.autoUpdate = auto;
  }
  /** Chamado a cada quadro com o tempo real: conta os FPS e ajusta a resolução automática. */
  tick(dt) {
    const s = this.shown; s.t += dt; s.n++; if (s.t >= 0.5) { this.fps = s.n / s.t; s.t = s.n = 0; if (this.g.fps) { const c = this.r.domElement; this.meter.textContent = `${Math.round(this.fps)} FPS`; this.meter.title = `${c.width} × ${c.height}`; } }
    if (this.g.auto && !document.hidden && this.auto.tick(dt, this.g.cap)) this.size();
  }
}
