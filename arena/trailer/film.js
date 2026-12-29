// Motor do trailer: roda uma cena quadro a quadro, sem pressa. Cada quadro é a média de vários instantes (borrão de movimento de verdade e contorno liso),
// e depois passa por uma "sala de cor": foco, tinta, brilho, halo de película, luz em faixa, lente e correção de cor.
import * as THREE from '../client/lib/three.module.min.js';
import { Stage } from '../client/src/mvp/stage.js';
import { makeCharacter } from '../client/src/character.js';
import { holdProp } from '../client/src/props.js';
import { fromPreset } from '../client/src/graphics/levels.js';
export { THREE };
export const FPS = 24;
const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const EASE = { io: k => k * k * (3 - 2 * k), out: k => 1 - (1 - k) ** 3, in: k => k ** 3, lin: k => k, snap: k => 1 - (1 - k) ** 6, back: k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, slow: k => k < 0.5 ? 16 * k ** 5 : 1 - (-2 * k + 2) ** 5 / 2 };
/** Sorteio com semente: a mesma cena sai igual em todas as vezes. */
export function seed(s) { let a = s >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const nz = (x, k) => { const h = i => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (h(i) + (h(i + 1) - h(i)) * u) * 2 - 1; };
/** Curva suave que passa por todos os pontos [[t, a, b…]] (sem quinas entre um ponto e outro). */
export function rail(K, t) {
  const n = K.length; if (t <= K[0][0] || n === 1) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (K[i + 1][0] <= t) i++;
  const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n - 1, i + 2)], h = c[0] - b[0], k = (t - b[0]) / h, k2 = k * k, k3 = k2 * k, out = [];
  for (let j = 1; j < b.length; j++) { const m0 = i ? (c[j] - a[j]) / (c[0] - a[0]) * h : 0, m1 = i < n - 2 ? (d[j] - b[j]) / (d[0] - b[0]) * h : 0; out.push((2 * k3 - 3 * k2 + 1) * b[j] + (k3 - 2 * k2 + k) * m0 + (-2 * k3 + 3 * k2) * c[j] + (k3 - k2) * m1); } return out;
}

const VERT = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (f, un, x = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 u;' + f, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, ...x });
const LIN = 'vec3 li(vec3 c){return pow(max(c,0.),vec3(2.2));}vec3 ga(vec3 c){return pow(max(c,0.),vec3(1./2.2));}float L(vec3 c){return dot(c,vec3(.2627,.678,.0593));}';
const ADD = LIN + 'uniform sampler2D a;uniform float k;void main(){vec3 c=li(texture2D(a,u).rgb);c*=1.+1.6*smoothstep(.8,1.,L(c));gl_FragColor=vec4(c*k,1.);}';
// foco: disco de 43 amostras em espiral; quem está nítido não mancha quem está fora de foco
const LENS = LIN + `uniform sampler2D a,z;uniform vec2 p;uniform float near,far,fd,ap,mx;
float dist(vec2 q){float d=texture2D(z,q).r;return near*far/(far-d*(far-near));}float coc(float d){return clamp(abs(d-fd)/d*ap,0.,mx);}
void main(){vec3 c=texture2D(a,u).rgb;if(ap<=0.){gl_FragColor=vec4(sqrt(c),1.);return;}float d0=dist(u),c0=coc(d0);vec3 s=c;float w=1.;float R=mx;for(int i=1;i<34;i++){float f=float(i),r=sqrt(f/33.)*R,g=f*2.39996;vec2 q=u+vec2(cos(g)*1.,sin(g)*1.35)*r*p;float dq=dist(q),cq=coc(dq);if(dq>d0+.15)cq=min(cq,c0*1.6);float k=smoothstep(r-1.,r+1.,cq);vec3 t=texture2D(a,q).rgb;k*=1.+2.2*smoothstep(.7,1.4,L(t));s+=t*k;w+=k;}gl_FragColor=vec4(sqrt(s/w),1.);}`;
// tinta: em cada ponto fica a cor média do lado mais uniforme, como uma pincelada
const PAINT = LIN + `uniform sampler2D a;uniform vec2 p;uniform float k;
void main(){vec3 o=texture2D(a,u).rgb;if(k<=0.){gl_FragColor=vec4(o*o,1.);return;}vec3 best=o;float bv=1e9;for(int q=0;q<8;q++){float g=float(q)*.7854;vec2 d=vec2(cos(g),sin(g)),e=vec2(-d.y,d.x);vec3 m=vec3(0.),s=vec3(0.);float n=0.;for(int i=0;i<4;i++)for(int j=-1;j<2;j++){if(i==0&&j!=0)continue;vec3 c=texture2D(a,u+(d*float(i)*1.5+e*float(j)*(.4+float(i)*.42))*p).rgb;m+=c;s+=c*c;n+=1.;}m/=n;s=abs(s/n-m*m);float v=s.r+s.g+s.b;if(v<bv){bv=v;best=m;}}vec3 z=mix(o,best,k);gl_FragColor=vec4(z*z,1.);}`;
const BRIGHT = LIN + 'uniform sampler2D a;uniform vec2 p;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)c+=min(texture2D(a,u+p*(vec2(float(i),float(j))-1.5)).rgb,vec3(3.));c/=16.;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.35,l),1.);}';
const BLUR = 'uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture2D(a,u).rgb*.1964;c+=(texture2D(a,u+p*1.411).rgb+texture2D(a,u-p*1.411).rgb)*.2969;c+=(texture2D(a,u+p*3.294).rgb+texture2D(a,u-p*3.294).rgb)*.0944;c+=(texture2D(a,u+p*5.176).rgb+texture2D(a,u-p*5.176).rgb)*.0104;gl_FragColor=vec4(c,1.);}';
const RAYS = 'uniform sampler2D a;uniform vec2 o;uniform float k;void main(){vec3 c=vec3(0.);vec2 d=(o-u)/44.;float w=1.;for(int i=0;i<44;i++){c+=texture2D(a,u+d*float(i)).rgb*w;w*=.955;}gl_FragColor=vec4(c/20.*k,1.);}';
const GRADE = LIN + `uniform sampler2D a,b1,b2,b3,st,gr;uniform vec2 p;uniform float bloom,streak,hal,god,ca,bar,vig,exp0,con,sat,asp,mono,lines,flash,dark,t,fogk;uniform vec3 lift,gain,gam,sc,fc,mc,shc,hic;uniform vec2 ctr;
float H(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float N(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
float el(vec2 q){return L(ga(texture2D(a,q).rgb));}
void main(){vec2 r=u-.5;float r2=dot(r*vec2(1.,1./asp*1.6),r);vec2 q=.5+r*(1.+bar*r2);vec2 e=r*r2*ca;vec3 c=vec3(texture2D(a,q+e).r,texture2D(a,q).g,texture2D(a,q-e).b);
vec3 g=texture2D(b1,q).rgb*.45+texture2D(b2,q).rgb*.8+texture2D(b3,q).rgb*1.1;c+=g*bloom;c+=texture2D(b2,q).rgb*vec3(1.,.28,.12)*hal;c+=texture2D(st,q).rgb*sc*streak;if(god>0.)c+=texture2D(gr,q).rgb*god;
c*=exp0;c=c*gain+lift*(1.-min(c,1.));c=pow(max(c,0.),gam);
float l=L(c);c=mix(vec3(l),c,sat);c=max(c,0.);
// curva de película: ombro macio, pé fundo
c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)*1.02;c=mix(c,c*c*(3.-2.*c),con);l=L(c);c=mix(c,c*(.6+.8*shc),(1.-smoothstep(0.,.4,l))*.5);c=mix(c,c*(.6+.8*hic),smoothstep(.35,1.,l)*.45);
c*=1.-vig*smoothstep(.05,.42,r2);c=ga(c);
if(lines>0.){vec2 v=(u-ctr)*vec2(asp,1.);float G=atan(v.y,v.x),R=length(v),f=floor(t*12.)*3.7,s=N(vec2(G*30.,f))*.6+N(vec2(G*84.,f+9.))*.4,m=smoothstep(.56,.76,s+R*.1-.05)*smoothstep(.32,.95,R);c=mix(c,fc,m*min(1.,lines));}
if(mono>0.){vec2 w=p*1.3;float e0=length(vec2(el(u+vec2(w.x,0.))-el(u-vec2(w.x,0.)),el(u+vec2(0.,w.y))-el(u-vec2(0.,w.y)))),l0=el(u),b=smoothstep(.40,.46,l0+.1*N(u*vec2(asp,1.)*40.));if(mono>1.5)b=1.-b;b=mono>1.5?max(b,smoothstep(.12,.3,e0)):b*(1.-smoothstep(.12,.3,e0));vec2 v=(u-ctr)*vec2(asp,1.);float G=atan(v.y,v.x),s=smoothstep(.6,.66,N(vec2(G*24.,floor(t*12.)))+length(v)*.12);b=mix(b,mono>1.5?0.:1.,s*smoothstep(.35,.8,length(v)));c=mix(vec3(.03,.02,.04),mc,b);}
c=mix(c,fc,flash)*(1.-dark);gl_FragColor=vec4(c,1.);}`;

/** Cor de cada momento do filme. */
export const LOOK = { exp: 0.62, con: 0.35, sat: 1.0, lift: [0, 0, 0], gain: [1, 1, 1], gam: [1, 1, 1], bloom: 0.34, th: 0.7, streak: 0.14, sc: '#7fb2ff', hal: 0.07, god: 0, ca: 0.012, bar: -0.03, vig: 0.5, paint: 0.75, sh: '#4a6a8a', hi: '#ffe2c0', fd: 5, ap: 0, mx: 16 };
const hex3 = h => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };

export class Film {
  constructor(canvas, W, H) {
    this.W = W; this.H = H; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping; r.getContext().getExtension('EXT_color_buffer_float'); r.info.autoReset = true;
    this.g = { ...fromPreset('ultra', 1), shadows: 3, particles: 3, reflections: 0 }; this.screen = { r, g: this.g };
    this.cam = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.quad.frustumCulled = false; this.st = new THREE.Scene(); this.st.add(this.quad);
    const T = (w, h, o = {}) => new THREE.WebGLRenderTarget(w | 0, h | 0, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), t = this.main = new THREE.WebGLRenderTarget(W, H); t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8'; t.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.acc = T(W, H); this.t1 = T(W, H); this.t2 = T(W, H); this.b = [T(W / 4, H / 4), T(W / 4, H / 4), T(W / 12, H / 12), T(W / 12, H / 12), T(W / 40, H / 40), T(W / 40, H / 40)]; this.s = [T(W / 8, H / 4), T(W / 8, H / 4)]; this.gr = T(W / 3, H / 3);
    const n = null, v2 = () => new THREE.Vector2(), v3 = () => new THREE.Vector3(1, 1, 1);
    this.add = pass(ADD, { a: n, k: 1 }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }); this.lens = pass(LENS, { a: n, z: n, p: v2(), near: 0.1, far: 400, fd: 5, ap: 0, mx: 16 }); this.paint = pass(PAINT, { a: n, p: v2(), k: 0.8 }); this.bright = pass(BRIGHT, { a: n, p: v2(), th: 0.6 }); this.blur = pass(BLUR, { a: n, p: v2() }); this.rays = pass(RAYS, { a: n, o: v2(), k: 1 });
    this.grade = pass(GRADE, { a: n, b1: n, b2: n, b3: n, st: n, gr: n, p: v2(), bloom: 0, streak: 0, hal: 0, god: 0, ca: 0, bar: 0, vig: 0, exp0: 1, con: 0, sat: 1, asp: W / H, mono: 0, lines: 0, flash: 0, dark: 0, t: 0, fogk: 0, lift: v3(), gain: v3(), gam: v3(), sc: v3(), fc: v3(), mc: v3(), shc: v3(), hic: v3(), ctr: new THREE.Vector2(0.5, 0.5) });
  }
  draw(m, to, set) { for (const k in set) m.uniforms[k].value = set[k]; this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.st, this.cam); }
  /** Um quadro: n instantes dentro do tempo em que o obturador fica aberto. */
  frame(S, { n = 6, shutter = 0.55 } = {}) {
    const r = this.r, { W, H } = this, dt = 1 / FPS, au = r.autoClear; r.setRenderTarget(this.acc); r.setClearColor(0, 0); r.clear(); const hal = (i, b) => { let f = 1, q = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; q += f * (i % b); } return q; };
    for (let i = 0; i < n; i++) { S.advance(dt * shutter / n); const c = S.camera; c.setViewOffset(W, H, hal(i + 1, 2) - 0.5, hal(i + 1, 3) - 0.5, W, H); c.updateProjectionMatrix(); S.before?.(r, c); r.setRenderTarget(this.main); r.setClearColor(0, 1); r.render(S.scene, c); r.autoClear = false; this.draw(this.add, this.acc, { a: this.main.texture, k: 1 / n }); r.autoClear = au; }
    S.advance(dt * (1 - shutter), true); this.develop(S);
  }
  develop(S) {
    const { W, H } = this, K = { ...LOOK, ...S.look0 }, px = new THREE.Vector2(1 / W, 1 / H), c = S.camera, d = K.focus ? S.focus(K.focus) : K.fd; this.draw(this.lens, this.t1, { a: this.acc.texture, z: this.main.depthTexture, p: px, near: c.near, far: c.far, fd: d, ap: K.ap, mx: K.mx }); this.draw(this.paint, this.t2, { a: this.t1.texture, p: px, k: K.paint });
    const B = this.b, bl = (a, b, x, y) => this.draw(this.blur, b, { a: a.texture, p: new THREE.Vector2(x / b.width, y / b.height) }); this.draw(this.bright, B[0], { a: this.t2.texture, p: px, th: K.th });
    if (K.streak) { bl(B[0], this.s[0], 1, 0); for (const k of [2.2, 4.8, 9]) { bl(this.s[0], this.s[1], k, 0); [this.s[0], this.s[1]] = [this.s[1], this.s[0]]; } }
    let ray = 0; if (K.god) { const v = S.lightAt(); if (v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.7 && Math.abs(v.y) < 1.9) { ray = K.god; this.draw(this.rays, this.gr, { a: B[0].texture, o: new THREE.Vector2(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5), k: 1 }); } }
    bl(B[0], B[1], 1, 0); bl(B[1], B[0], 0, 1); bl(B[0], B[2], 1, 0); bl(B[2], B[3], 0, 1); bl(B[3], B[2], 1.6, 0); bl(B[2], B[3], 0, 1.6); bl(B[3], B[4], 1, 0); bl(B[4], B[5], 0, 1); bl(B[5], B[4], 1.8, 0); bl(B[4], B[5], 0, 1.8); const u = S.u, v3 = a => new THREE.Vector3(...a);
    this.draw(this.grade, null, { a: this.t2.texture, b1: B[0].texture, b2: B[3].texture, b3: B[5].texture, st: this.s[0].texture, gr: this.gr.texture, p: px, bloom: K.bloom, streak: K.streak, hal: K.hal, god: ray, ca: K.ca + u.split.value * 1.5, bar: K.bar, vig: K.vig, exp0: K.exp * (S.expo?.(S.t) ?? 1), con: K.con, sat: K.sat, mono: u.mono.value, lines: u.lines.value, flash: u.flash.value, dark: S.dark?.(S.t) || 0, t: S.real, lift: v3(K.lift), gain: v3(K.gain), gam: v3(K.gam), sc: hex3(K.sc), shc: hex3(K.sh), hic: hex3(K.hi), fc: u.fc.value, mc: u.mc.value });
  }
}

/** Faces menos duras: a luz do filme é forte e mostraria cada triângulo. */
function soften(g, k) { if (g.userData.soft) return; g.userData.soft = 1; const n = g.attributes.normal, o = g.attributes.onormal; if (!o) return; const v = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const x = n.getX(i) * (1 - k) + o.getX(i) * k, y = n.getY(i) * (1 - k) + o.getY(i) * k, z = n.getZ(i) * (1 - k) + o.getZ(i) * k, L = Math.hypot(x, y, z) || 1; v[i * 3] = x / L; v[i * 3 + 1] = y / L; v[i * 3 + 2] = z / L; } g.setAttribute('normal', new THREE.BufferAttribute(v, 3)); }
/** Quem está em cena além do primeiro. */
class Actor {
  constructor(S, ch, a, i) { this.S = S; this.ch = ch; this.a = a; this.id = ch.id; this.n = i; S.scene.add(ch.root); this.dress(a); if (a.body) ch.anim.play({ full: true, fade: 1e-4, keys: a.body.map(k => [...k]), roll: a.roll, turn: a.turn }, { hold: true }); this.prop = holdProp(ch); this.prop?.keep(a.arm ?? false); this.at(0); ch.update(0.2, { ground: true }); for (let i = 0; i < 8; i++) this.prop?.update(0.05); }
  dress(a) { const u = this.ch.u; u.rim.value.set(a.rim || this.S.script.light?.back || this.ch.def.colors.main); u.rimK.value = a.edge ?? this.S.script.light?.edge ?? 0.75; this.ch.setAlpha(1); if (a.dark) { u.fade.value = a.dark; u.fadeColor.value.set(a.darkc || '#07060b'); } }
  get p() { return this.ch.root.position; } bone(b, v) { return this.ch.boneWorld(b, v); }
  at(t) { const k = this.a.path; if (!k) return; const r = this.ch.root; let q; if (this.a.smooth) q = rail(k, t); else { let i = 0; while (i < k.length - 1 && k[i + 1][0] <= t) i++; const a = k[i], b = k[Math.min(i + 1, k.length - 1)], e = typeof b[b.length - 1] === 'string' ? b[b.length - 1] : 'io', w = a === b ? 0 : EASE[e](clamp((t - a[0]) / (b[0] - a[0]))); q = []; for (let j = 1; j < 7; j++) { const x = +a[j] || 0, y = +b[j] || 0; q.push(x + (y - x) * w); } } r.position.set(q[0], q[1] || 0, q[2] || 0); r.rotation.set(q[4] || 0, q[3] || 0, q[5] || 0, 'YXZ'); }
  step(t, dt) { this.at(t); this.prop?.update(dt); const f = this.a.on2s; if (f) { this.w = (this.w || 0) + dt; if (this.w >= f - 1e-6) { this.ch.anim.first = true; this.ch.update(this.w, { ground: true }); this.w = 0; } } else this.ch.update(dt, { ground: !this.a.air, vx: 0, vz: this.a.run || 0 }); }
}

export class Shot extends Stage {
  static async open(film, s) {
    const at = s.scene ? (await import(`../client/src/mvp/scenes/${s.scene}.js`)).default : {}, script = { ...at, ...s, time: s.scene ? at.time : 999, build(S) { S.src0 = s; S.begin(more); (s.scene && !s.build ? at : s).build?.call(script, S); s.extra?.call(script, S); }, light: { ...at.light, ...s.light }, beats: s.scene ? [...at.beats, ...s.beats || []].filter(b => !s.mute?.(b[0])) : s.beats || [], shots: [{ t: 0, p: [0, 1, 5] }], body: s.body || at.body || [[0, {}]], path: s.path || at.path, sky: s.sky || at.sky || ['#000000', '#000000', '#000000'] };
    if (!s.cam && s.scene) s = { ...s, cam: at.shots, abs: at.time };
    s.prep && (s.kept = await s.prep()); const id = s.scene || s.lead || 'character02', mk = (i, k) => makeCharacter(i, { skin: k, outline: s.line || 0x0b090f, width: s.wide ?? 0.0055 }), [ch, ...more] = await Promise.all([mk(id, s.skin), ...(s.cast || []).map(a => mk(a.id, a.skin))]);
    const S = new Shot(film.screen, id, script, ch, { quiet: false }); S.src = s; S.film = film; S.look0 = s.look || {}; S.t0 = s.from || 0; S.asp = film.W / film.H; S.camera.aspect = S.asp; S.expo = s.expo; S.dark = s.dark; if (s.far) { S.camera.far = s.far; } if (s.near) S.camera.near = s.near; if (s.hideLead) ch.root.visible = false;
    const k = S.key.shadow; if (S.key.castShadow) { const m = s.shadow || 7; Object.assign(k.camera, { left: -m, right: m, top: m, bottom: -m, near: 0.5, far: s.shadowFar || 60 }); k.camera.updateProjectionMatrix(); k.mapSize.setScalar(2048); }
    while (S.t < S.t0 - 1e-6) S.advance(Math.min(1 / 30, S.t0 - S.t)); S.at0 = S.real; return S;
  }
  begin(more) { if (this.src0?.arm) { this.prop?.keep(true); for (let i = 0; i < 8; i++) this.prop?.update(0.05); } const lit = this.script.lit ?? 0.14; for (const c of [this.ch, ...more]) { c.material.emissiveIntensity = lit; soften(c.body.geometry, this.script.soft ?? 0.8); } this.actors = []; (this.script.cast || []).forEach((a, i) => this.actors.push(new Actor(this, more[i], a, i + 1))); const all = [this.ch, ...more]; this.fx.find = n => all[n] || this.ch; this.wobble = 0; }
  actor(i) { return this.actors[i]; }
  /** Avança e deixa a câmera pronta. */
  advance(dt) { const s = this.src || {}, w = s.warp ? s.warp(this.t) : 1; this.clockN = (this.clockN || 0) + dt; this.rawT = (this.rawT || 0) + dt; this.update(dt * w || 1e-7, this.film?.W || 1920, this.film?.H || 804); }
  step(dt, h) { for (const a of this.actors || []) a.step(this.t + dt, dt); super.step(dt, h); if (this.src?.keepHead) this.src.keepHead(this); }
  look(t, dt) {
    const s = this.src, c = this.camera; if (!s) { c.position.set(0, 1, 5); return {}; } const C = s.cam, x = s.abs ? t : (s.camReal ? this.real - (this.at0 || 0) : t - this.t0); let p, l, f, r = 0;
    if (typeof C === 'function') ({ p, l, f = 30, r = 0 } = C(x, this)); else if (Array.isArray(C)) { let i = 0; while (i < C.length - 1 && C[i + 1].t <= x) i++; const q = C[i], end = q.d ? q.t + q.d : i < C.length - 1 ? C[i + 1].t : s.abs || s.dur / FPS, k = EASE[q.e || (s.abs ? 'io' : 'lin')](clamp((x - q.t) / (end - q.t))), m = (a, b) => b ? a.map((v, j) => v + (b[j] - v) * k) : a; p = m(q.p, q.q); l = m(q.l, q.m); f = q.f + ((q.g ?? q.f) - q.f) * k; r = (q.r || 0) + ((q.s ?? q.r ?? 0) - (q.r || 0)) * k; if (q.on !== undefined) { const o = q.on === 0 || q.on === 'root' ? this.ch.root.position : typeof q.on === 'string' ? this.ch.boneWorld(q.on) : this.actors[q.on - 1].p; p = p.map((v, j) => v + o.getComponent(j)); l = l.map((v, j) => v + o.getComponent(j)); } }
    else { p = rail(C.p, x); l = rail(C.l, x); f = rail(C.f, x)[0]; r = C.r ? rail(C.r, x)[0] : 0; }
    const T = this.real, h = s.hand ?? 0.5, sh = this.fx.shake ** 2, A = 0.012 * h, B = 0.13 * sh; c.position.set(p[0] + nz(T * 0.9, 1) * A + nz(T * 15, 4) * B, p[1] + nz(T * 1.1, 2) * A + nz(T * 17, 5) * B, p[2] + nz(T * 0.8, 3) * A); c.up.set(0, 1, 0); c.lookAt(l[0], l[1], l[2]); c.rotateZ((r + nz(T * 0.7, 6) * 0.35 * h + nz(T * 13, 7) * 2.6 * sh) * D); c.rotateX((nz(T * 0.9, 8) * 0.16 * h + nz(T * 14, 9) * 1.1 * sh) * D); c.rotateY((nz(T * 0.8, 10) * 0.16 * h + nz(T * 16, 11) * 1.1 * sh) * D);
    c.fov = f; c.updateProjectionMatrix(); c.updateMatrixWorld(); return {};
  }
  focus(q) { const v = typeof q === 'function' ? q(this) : q.bone ? (q.a ? this.actors[q.a - 1].ch : this.ch).boneWorld(q.bone) : V(...q); return Math.max(0.1, -v.clone().applyMatrix4(this.camera.matrixWorldInverse).z); }
  lightAt() { const s = this.src, v = s.sun ? V(...s.sun).normalize().multiplyScalar(120).add(this.camera.position) : this.key.position.clone(); return v.project(this.camera); }
}
