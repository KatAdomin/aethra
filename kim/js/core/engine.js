// ENGINE — renderizador, passe final (cor, vinheta, granulado, pálpebras) e laço principal.
import { THREE, compartilhados } from './kit.js';

export const toque = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('toque') || location.hash.includes('toque');

const POST = {
  v: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  f: `varying vec2 vUv; float gr(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);} uniform sampler2D t; uniform float expo,sat,vin,grao,tempo,lid,blur,contraste,asp; uniform vec3 tinta,sombra; uniform vec2 px;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  float h(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
  void main(){
    vec3 c=texture2D(t,vUv).rgb;
    if(blur>.01){ float w=1., g=gr(gl_FragCoord.xy)*6.283*smoothstep(1.4,2.6,blur); for(int i=0;i<12;i++){ float a=float(i)*2.4+g, r=sqrt(float(i)+.5)*blur*2.2; c+=texture2D(t,vUv+vec2(cos(a),sin(a))*r*px).rgb; w+=1.; } c/=w; }
    c=aces(c*expo*.72);
    float l=dot(c,vec3(.3,.59,.11));
    c=mix(vec3(l),c,sat); c*=tinta; c+=sombra*(1.-l)*(1.-l);
    c=mix(c,c*c*(3.-2.*c),contraste);
    vec2 d=(vUv-.5)*vec2(min(asp,1.25),1.); c*=1.-vin*smoothstep(.28,.98,length(d)*1.18);
    c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
    c+=(gr(gl_FragCoord.xy+floor(fract(tempo)*24.)*vec2(37.,91.))-.5)*grao;
    if(lid>.001){ float x=(vUv.x-.5)*2., k=1.-lid; float e=k*(.62-.16*x*x)+(k-1.)*.02; float y=abs(vUv.y-.5); c*=1.-smoothstep(e-.09,e+.01,y); }
    gl_FragColor=vec4(c,1.); }`,
};
export const GRADE_PADRAO = { expo: 1, sat: .86, vin: .5, grao: .035, contraste: .22, tinta: [1, .985, .96], sombra: [.012, .012, .02] };

class Engine {
  iniciar(canvas, qual) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.cam = new THREE.PerspectiveCamera(68, 1, .05, 400); this.cam.rotation.order = 'YXZ';
    this.fov = 68; this.mundo = null; this.lid = 0; this.blur = 0; this.t = 0; this.ganchos = [];
    const meia = this.r.extensions.has('EXT_color_buffer_float') || this.r.extensions.has('EXT_color_buffer_half_float');
    this.tipo = meia ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const u = {}; for (const k of ['expo', 'sat', 'vin', 'grao', 'tempo', 'lid', 'blur', 'contraste', 'asp']) u[k] = { value: 0 };
    u.t = { value: null }; u.tinta = { value: new THREE.Vector3(1, 1, 1) }; u.sombra = { value: new THREE.Vector3() }; u.px = { value: new THREE.Vector2() };
    this.u = u; this.pm = new THREE.ShaderMaterial({ uniforms: u, vertexShader: POST.v, fragmentShader: POST.f, depthTest: false, depthWrite: false });
    this.pq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pm); this.pq.frustumCulled = false; this.ps = new THREE.Scene(); this.ps.add(this.pq); this.pc = new THREE.Camera();
    this.qualidade(qual); addEventListener('resize', () => this.tamanho()); addEventListener('orientationchange', () => setTimeout(() => this.tamanho(), 200));
  }
  // baixa | media | alta
  qualidade(q) {
    this.q = q; const c = { baixa: [.75, 0, 1024], media: [1, 2, 1024], alta: [toque ? 1.5 : 1.75, 4, 2048] }[q] || [1, 2, 1024];
    this.esc = c[0]; this.msaa = c[1]; this.sombraRes = c[2]; this.escAuto = 1; this.rt?.dispose(); this.rt = null; this.tamanho(); this.mundo?.sombraRes(this.sombraRes);
  }
  tamanho() {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, 2) * this.esc / Math.max(1, Math.min(devicePixelRatio || 1, 2) / (toque ? 1.35 : 1)) * this.escAuto;
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * pr)), H = Math.max(2, Math.floor(h * pr));
    if (!this.rt) this.rt = new THREE.WebGLRenderTarget(W, H, { type: this.tipo, samples: this.msaa }); else this.rt.setSize(W, H);
    this.u.px.value.set(1 / W * pr, 1 / H * pr); this.u.asp.value = w / h; this.cam.aspect = w / h; this.ajustaFov(this.fov);
  }
  // fov horizontal mínimo para não "zoomar" demais em tela em pé
  ajustaFov(f) { this.fov = f; const a = this.cam.aspect; let v = f; if (a < 1.25) { const h = 2 * Math.atan(Math.tan(f * Math.PI / 360) * 1.25); v = Math.min(92, 2 * Math.atan(Math.tan(h / 2) / a) * 180 / Math.PI); } this.cam.fov = v; this.cam.updateProjectionMatrix(); }
  usar(mundo) {
    if (this.mundo && this.mundo !== mundo) this.mundo.descartar();
    this.mundo = mundo; if (mundo) mundo.sombraRes(this.sombraRes);
  }
  render(dt) {
    this.t += dt; const w = this.mundo; if (!w) { this.r.setRenderTarget(null); this.r.setClearColor(0); this.r.clear(); return; }
    const g = { ...GRADE_PADRAO, ...w.grade }, u = this.u;
    for (const k of ['expo', 'sat', 'vin', 'grao', 'contraste']) u[k].value = g[k];
    u.tinta.value.set(...g.tinta); u.sombra.value.set(...g.sombra); u.tempo.value = this.t % 10; u.lid.value = this.lid; u.blur.value = this.blur;
    for (const f of w.antesRender) f(this.r, this.cam);
    this.r.setRenderTarget(this.rt); this.r.render(w.scene, this.cam);
    u.t.value = this.rt.texture; this.r.setRenderTarget(null); this.r.render(this.ps, this.pc);
  }
  // se o aparelho não acompanha, reduz um pouco a resolução sozinho
  medir(dt) {
    this._a = (this._a || 0) + dt; this._n = (this._n || 0) + 1; if (this._a < 3) return;
    const fps = this._n / this._a; this._a = this._n = 0;
    if (fps < 27 && this.escAuto > .6 && document.visibilityState === 'visible') { this.escAuto -= .12; this.tamanho(); }
  }
}
export const engine = new Engine();

export function descartarObj(o) { o.traverse((m) => { if (m.geometry) m.geometry.dispose(); const ms = m.material ? [].concat(m.material) : []; for (const k of ms) if (!compartilhados.has(k)) { k.map?.dispose(); k.dispose(); } if (m.isSkinnedMesh) m.skeleton.dispose(); }); }
