// Peças compartilhadas pelos efeitos: cores, materiais e formas.
import * as THREE from '../../lib/three.module.min.js';
import { mergeGeometries } from '../../lib/BufferGeometryUtils.js';
import { paint } from './ink.js';

export const rand = (a = 1, b) => b === undefined ? (Math.random() - 0.5) * 2 * a : a + Math.random() * (b - a);
export const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FRONT = V(0, 0, 1);
const COL = new Map();
export const col = h => { h = paint(h); if (!COL.has(h)) COL.set(h, new THREE.Color(h)); return COL.get(h); };
export const SPH = new THREE.IcosahedronGeometry(1, 4);
/** Esfera de energia. core = 1: corpo cheio e brilhante; core = 0: só uma casca leve (ondas grandes). */
export function energy(c1, c2, k = 1, core = 1) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { a: { value: new THREE.Color(paint(c1)) }, b: { value: new THREE.Color(paint(c2)) }, t: { value: Math.random() * 9 }, k: { value: k }, core: { value: core } },
    vertexShader: 'varying vec3 n,v,p;varying float z;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);z=-q.z;gl_Position=projectionMatrix*q;}',
    fragmentShader: `varying vec3 n,v,p;varying float z;uniform vec3 a,b;uniform float t,k,core;void main(){float d=abs(dot(normalize(n),normalize(v))),f=1.-d;
      float w=sin(p.y*7.+t*7.+sin(p.x*6.-t*5.)*1.7+p.z*5.)*.5+.5,s=smoothstep(.45,.95,w);
      vec3 full=mix(b,a,s*.75);full=mix(full,vec3(1.),pow(d,5.)*.75);float fa=smoothstep(0.,.42,d)*(.72+s*.28);
      vec3 shell=mix(b,a,s);float sa=pow(f,1.8)*smoothstep(0.,.16,d)*.75+s*.10;
      float al=clamp(mix(sa,fa,core)*k,0.,1.)*smoothstep(.8,3.2,z);gl_FragColor=vec4(mix(shell,full,core),al);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*al,al*mix(.8,.86,core));}` });
}
export const basic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: paint(c), transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending });

/** Direção para onde o personagem olha, a partir do giro e da inclinação. */
export const heading = (yaw, pitch = 0) => V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

// ---- rastro de golpe: um arco que varre da borda até a outra
const ARC = new THREE.RingGeometry(0.3, 1, 72, 1).rotateX(-Math.PI / 2);
function arcMaterial(c1, c2) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { a: { value: new THREE.Color(paint(c1)) }, b: { value: new THREE.Color(paint(c2)) }, k: { value: 0 }, h: { value: 1 }, s: { value: 1 }, w: { value: 0.3 } },
    vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform vec3 a,b;uniform float k,h,s,w;void main(){float r=length(p),g=atan(p.x,p.y)*s,e=mix(-h,h,min(1.,k*2.6)),d=e-g;
      float v=w*sqrt(max(0.,1.-g*g/(h*h)))+.001,t=smoothstep(0.,.12,d)*(1.-smoothstep(h*.7,h*2.,d)),q=smoothstep(1.-v,1.-v*.35,r)*(1.-smoothstep(.97,1.,r));
      float m=t*q*step(abs(g),h)*(1.-smoothstep(.55,1.,k));gl_FragColor=vec4(mix(b,mix(a,vec3(1.),smoothstep(.93,.98,r)),smoothstep(1.-v*.55,.97,r)),m);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*m,m*.95);}` });
}
/** side: 1 varre para a esquerda, -1 para a direita. tilt inclina o corte. width: espessura da lâmina de luz (0 a 0,7). */
export function slash(fx, p, { yaw, pitch = -0.36, tilt = 0, radius = 4, half = 1, side = 1, width = 0.3, life = 0.26, c1 = '#ffffff', c2 = '#ffffff' }) {
  const m = arcMaterial(c1, c2), e = fx.put(ARC, m, p, life, k => { m.uniforms.k.value = k; }); Object.assign(m.uniforms.h, { value: half }); m.uniforms.s.value = side; m.uniforms.w.value = width;
  e.o.rotation.set(-pitch, yaw, tilt, 'YXZ'); e.o.position.y -= Math.sin(pitch) * radius * 0.42;   // a frente desce: visto de trás, o arco abre em vez de virar um risco
  e.o.scale.setScalar(radius); return e;
}

// ---- onda de som: anel ondulado
class Wavy extends THREE.Curve { constructor(n, a, z) { super(); Object.assign(this, { n, a, z }); } getPoint(t, v = new THREE.Vector3()) { const g = t * Math.PI * 2, r = 1 + Math.sin(g * this.n) * this.a; return v.set(Math.cos(g) * r, Math.sin(g) * r, Math.sin(g * this.n) * this.z); } }
export const WAVE = new THREE.TubeGeometry(new Wavy(9, 0.055, 0.1), 144, 0.026, 4, true), WAVE_BIG = new THREE.TubeGeometry(new Wavy(28, 0.02, 0.03), 280, 0.009, 4, true);
/** Anel de som que se abre, de frente para dir. */
export function wave(fx, p, dir, color, r0, r1, life, { o = 0.95, big = false, move = 0, ease = 3, spin = 0 } = {}) {
  const m = basic(color, o), d = dir.clone().normalize(), e = fx.put(big ? WAVE_BIG : WAVE, m, p.clone(), life, (k, q) => { q.scale.setScalar(Math.max(0.01, r0 + (r1 - r0) * (1 - (1 - k) ** ease))); q.position.copy(p).addScaledVector(d, move * k); m.opacity = o * Math.min(1, (1 - k) * 2.2); });
  e.o.quaternion.setFromUnitVectors(FRONT, d); e.o.rotateZ(spin); return e;
}

/** Tecido fantasma: cheio em cima, some embaixo. */
export function ghost(c1, c2, { fade = [0, 1], k = 1 } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide, uniforms: { a: { value: new THREE.Color(paint(c1)) }, b: { value: new THREE.Color(paint(c2)) }, k: { value: k }, f: { value: new THREE.Vector2(...fade) } },
    vertexShader: 'varying vec3 v;varying float y;void main(){y=position.y;vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: `varying vec3 v;varying float y;uniform vec3 a,b;uniform float k;uniform vec2 f;void main(){vec3 n=normalize(cross(dFdx(v),dFdy(v)));float d=abs(dot(n,normalize(v)));
      float l=.55+.45*max(0.,n.y*.6+n.z*.5+.2);float m=smoothstep(f.x,f.y,y)*k;if(m<.02)discard;gl_FragColor=vec4(mix(b,a,pow(1.-d,1.6)*.9)*l+a*pow(1.-d,3.)*.35,m);
      #include <colorspace_fragment>
      }` });
}
/** Pedaços de chão que saltam e caem. */
export function rubble(fx, p, r, n, h = 0.7, color = 0xb3a79f) {
  for (let i = 0; i < n; i++) { const g = i / n * 6.283 + rand(0.25), q = rand(0.35, 1) * r, s = rand(0.07, 0.19), m = new THREE.MeshLambertMaterial({ color, flatShading: true, transparent: true }), x = Math.cos(g), z = Math.sin(g), v = rand(0.7, 1.2), e = fx.put(new THREE.DodecahedronGeometry(s, 0), m, V(p.x + x * q, p.y, p.z + z * q), 0.85, (k, o) => { o.position.set(p.x + x * (q + k * 0.9), p.y + Math.sin(Math.min(1, k * 1.25) * Math.PI) * h * 1.7 * v, p.z + z * (q + k * 0.9)); o.rotation.x += 0.09 * v; o.rotation.z += 0.07; m.opacity = Math.min(1, (1 - k) * 4); }); e.own = true; }
}
export { mergeGeometries };
