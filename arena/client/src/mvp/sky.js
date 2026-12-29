// Céus pintados: uma cúpula com três cores e desenhos por cima, em GLSL. Disponível nos desenhos: n (direção), h (altura −1 a 1), g (ângulo), t (tempo), k (0 a 1, para a cena mexer), q (cor).
import * as THREE from '../../lib/three.module.min.js';

const f = v => Number(v).toFixed(4), c3 = hex => { const c = new THREE.Color(hex); return `vec3(${f(c.r)},${f(c.g)},${f(c.b)})`; };
/** Direção a partir do ângulo em volta (graus; 0 = +z, 90 = +x) e da altura (graus). */
export const toward = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); };
const dir = (az, el) => { const d = toward(az, el); return `vec3(${f(d.x)},${f(d.y)},${f(d.z)})`; };
export const STARS = (many = 0.985, tint = '#ffffff', size = 60) => `{vec3 s=n*${f(size)};vec3 i=floor(s);float z=h3(i),d=length(fract(s)-.5);q+=${c3(tint)}*step(${f(many)},z)*smoothstep(.34,.0,d)*(.6+.4*sin(t*2.+z*400.));}`;
/** Nuvens em degraus, como pintura. */
export const CLOUDS = (color, low = 0, high = 0.5, { scale = 3, cover = 0.5, speed = 0.03, o = 0.9 } = {}) => `{float s=wf(${f(scale)},vec2(t*${f(speed)},h*${f(scale * 2.6)}),0.);float m=smoothstep(${f(low)},${f(low + 0.08)},h)*(1.-smoothstep(${f(high - 0.15)},${f(high)},h));float w=(smoothstep(${f(cover)},${f(cover + 0.02)},s)*.6+smoothstep(${f(cover + 0.09)},${f(cover + 0.11)},s)*.4)*m;q=mix(q,${c3(color)},w*${f(o)});}`;
/** Sol ou lua: disco com halo. bite: recorta para virar crescente. */
export const DISK = (az, el, size, color, glow = color, { halo = 0.5, bite = 0, rim = 0 } = {}) => `{float d=acos(clamp(dot(n,${dir(az, el)}),-1.,1.))/${f(size)};float m=1.-smoothstep(.97,1.,d);${bite ? `m*=smoothstep(.93,.97,acos(clamp(dot(n,${dir(az + bite, el + bite * 0.4)}),-1.,1.))/${f(size * 0.95)});` : ''}${rim ? `float o=smoothstep(.86,.97,d)*m;vec3 b=mix(${c3('#050308')},${c3(color)},o);` : `vec3 b=${c3(color)}*(.93+.07*step(.52,ns(n.xy*${f(6 / size)}+3.)));`}q+=${c3(glow)}*${f(halo)}*(exp(-max(0.,d-1.)*1.7)*(1.-m));q=mix(q,b,m);}`;
/** Raios que giram em volta de um ponto do céu. */
export const RAYS = (az, el, count, color, o = 0.3, spin = 0.1) => `{vec3 w=${dir(az, el)},x=normalize(cross(vec3(0.,1.,.001),w)),y=cross(w,x);float r=atan(dot(n,y),dot(n,x))+t*${f(spin)},d=acos(clamp(dot(n,w),-1.,1.));q=mix(q,${c3(color)},step(.5,fract(r*${f(count / 6.28318)}))*${f(o)}*smoothstep(2.2,.2,d));}`;
/** Pinceladas largas atravessando o céu. */
export const BRUSH = (color, scale = 2, cover = 0.55, o = 0.6, tilt = 0.25) => `{float s=wf(${f(scale)},vec2(h*${f(tilt * scale)},h*${f(scale * 9)}),${f(-tilt * 0.4 * scale * 9)});q=mix(q,${c3(color)},smoothstep(${f(cover)},${f(cover + 0.03)},s)*${f(o)});}`;
/** Nebulosa que gira. */
export const NEBULA = (a, b, scale = 2.4, o = 0.9) => `{float o=wf(${f(scale * 1.7)},vec2(t*.13,h*${f(scale * 3.4)}+t*.08),0.)*2.2,s=wf(${f(scale)},vec2(t*.05+o,h*${f(scale * 2)}+o),0.);q=mix(q,${c3(a)},smoothstep(.42,.7,s)*${f(o)});q=mix(q,${c3(b)},smoothstep(.62,.8,s)*${f(o)});}`;
/** Retícula de gibi que cresce para baixo. */
export const DOTS = (color, from = 0.6, to = -0.1, size = 26, o = 1) => `{vec2 w=vec2(g*${f(size)},h*${f(size)});w=mat2(.7071,.7071,-.7071,.7071)*w;float d=length(fract(w)-.5);q=mix(q,${c3(color)},smoothstep(.05,-.05,d-.62*clamp((h-${f(from)})/(${f(to - from)}),0.,1.))*${f(o)});}`;
/** Trecho livre, com c('#cor') para as cores. */
export const RAW = fn => fn(c3, f);

const NOISE = 'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3)*.08;}float wf(float s,vec2 o,float y){float b=g-6.28318;return mix(fb(vec2(g*s,g*y)+o),fb(vec2(b*s,b*y)+o),smoothstep(2.2,3.1415,g));}';
/** colors: [alto, meio, horizonte]; layers: desenhos na ordem em que aparecem. */
export function makeSky([top, mid, low], layers = []) {
  const u = { t: { value: 0 }, k: { value: 0 }, c1: { value: new THREE.Color(top) }, c2: { value: new THREE.Color(mid) }, c3: { value: new THREE.Color(low) } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform float t,k;uniform vec3 c1,c2,c3;float g;${NOISE}void main(){vec3 n=normalize(d);float h=n.y;g=atan(n.x,n.z);vec3 q=mix(c3,c2,smoothstep(-.02,.3,h));q=mix(q,c1,smoothstep(.22,.95,h));${layers.join('')}gl_FragColor=vec4(q,1.);\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(180, 40, 24), m); o.renderOrder = -20; o.frustumCulled = false; o.userData.own = true; o.u = u; return o;
}
