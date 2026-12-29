// Chegadas: tocam onde o personagem aparece. (fx, p, C) => nada; C são as cores do personagem.
import * as THREE from '../../lib/three.module.min.js';
import { rand, V, col } from '../effects/parts.js';
import { KIND, actor, solid, fly, flutter } from '../effects/curses.js';

const glow = (uniforms, vertexShader, body) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms, vertexShader, fragmentShader: `${body}
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*gl_FragColor.a,gl_FragColor.a*.8);}` });
const BEAM = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0), PLATE = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);

export const ARRIVALS = {
  'arrival.pillar'(fx, p, C) {
    const u = { a: { value: col(C.alt) }, b: { value: col(C.main) }, k: { value: 0 }, t: { value: 0 } }, m = glow(u, 'varying vec2 u;varying float f;void main(){u=uv;vec3 n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);f=abs(dot(n,normalize(-q.xyz)));gl_Position=projectionMatrix*q;}', 'varying vec2 u;varying float f;uniform vec3 a,b;uniform float k,t;void main(){float s=sin(u.x*44.+sin(u.y*5.+t*3.))*.5+.5,m=pow(1.-u.y,1.5)*(.25+.75*f)*(.5+.5*s)*k;gl_FragColor=vec4(mix(b,mix(a,vec3(1.),.6),f*f),m);');
    const e = fx.put(BEAM, m, V(p.x, p.y, p.z), 0.95, (k, o, dt) => { const w = k < 0.18 ? 0.12 + k / 0.18 * 0.8 : 0.92 * (1 - ((k - 0.18) / 0.82) ** 2); o.scale.set(w, 7, w); u.k.value = Math.min(1, (1 - k) * 2.2); u.t.value += dt * 3; }); e.o.renderOrder = 5;
    fx.later(0.12, () => { fx.ring(p, C.main, 0.3, 2.3, 0.55); fx.ring(p, C.alt, 0.2, 1.5, 0.4); for (let i = 0; i < 26; i++) { const g = rand(0, 6.283), r = rand(0.2, 0.9); fx.glow.add(p.x + Math.cos(g) * r, p.y + rand(0, 0.4), p.z + Math.sin(g) * r, 0, rand(1.5, 5), 0, col(i % 3 ? C.main : C.alt), rand(0.08, 0.2), rand(0.4, 0.8), 0, 1); } });
  },
  'arrival.seal'(fx, p, C) {
    const u = { a: { value: col(C.alt) }, b: { value: col(C.main) }, k: { value: 0 }, r: { value: 0 }, t: { value: 0 } };
    // anéis, marcas e dois triângulos girando em sentidos opostos; o traço se desenha em volta e depois some
    const m = glow(u, 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `varying vec2 p;uniform vec3 a,b;uniform float k,r,t;
      float ln(float d,float w){return 1.-smoothstep(w,w+.014,abs(d));}
      float tri(vec2 q,float g){float s=sin(g),c=cos(g);q=mat2(c,-s,s,c)*q;return max(max(dot(q,vec2(0.,1.)),dot(q,vec2(.866,-.5))),dot(q,vec2(-.866,-.5)));}
      void main(){float R=length(p),A=atan(p.y,p.x);if(R>1.)discard;float tk=step(.62,sin((A+t*.35)*24.))*step(.87,R)*step(R,.93),dots=ln(length(vec2(R-.62,(fract((A-t*.5)*.9549)-.5)*.64)),.03);
      float m=max(max(ln(R-.97,.012),ln(R-.83,.006)),max(tk,max(ln(tri(p,t*.6)-.4,.01),ln(tri(p,-t*.6+1.05)-.4,.01))));m=max(m,max(dots,ln(R-.3,.008)));
      float d=smoothstep(r-.12,r,(A+3.14159)/6.28318);m*=1.-d;float h=(1.-R)*.28*(1.-d);gl_FragColor=vec4(mix(b,mix(a,vec3(1.),.35),m),max(m,h)*k);`);
    const e = fx.put(PLATE, m, V(p.x, p.y + 0.06, p.z), 1.7, (k, o, dt) => { o.scale.setScalar(1.6 * (0.8 + 0.2 * Math.min(1, k * 5))); u.r.value = Math.min(1.13, k * 4.2); u.k.value = Math.min(1, (1 - k) * 3); u.t.value += dt * (1.5 + k * 3); }); e.o.renderOrder = 3;
    fx.later(0.4, () => { for (let i = 0; i < 20; i++) { const g = i / 20 * 6.283; fx.glow.add(p.x + Math.cos(g) * 1.45, p.y + 0.1, p.z + Math.sin(g) * 1.45, 0, rand(0.8, 2.6), 0, col(i % 2 ? C.main : C.alt), rand(0.08, 0.16), rand(0.5, 0.9), 0, 0.8); } });
  },
  'arrival.shadow'(fx, p, C) {
    const dark = (x, z, n) => { for (let i = 0; i < n; i++) fx.dark.add(p.x + x + rand(0.3), p.y + rand(0, 0.4), p.z + z + rand(0.3), rand(0.7), rand(0.6, 2), rand(0.7), col(i % 2 ? '#170d28' : '#2b1c46'), rand(0.3, 0.6), rand(0.5, 0.9), -1, 0.85); };
    const life = 1.7; fx.disc(p, '#120a1e', 1.75, life, { o: 0.88, dark: true, grow: 0.16 }); fx.ring(p, C.main, 0.4, 2.1, 0.6); fx.ring(p, C.main, 1.9, 1.6, life, { o: 0.5 }); dark(0, 0, 22);
    // três sobem atrás e dos lados, olham em volta e voltam para o escuro; as pequenas saem voando
    KIND.forEach((K, i) => { const a = Math.PI + (i - 1) * 1.25, x = Math.sin(a) * 1.08, z = Math.cos(a) * 1.08, g = new THREE.Group(); solid(g, K.body); const j = solid(g, K.jaw, ...K.at), at = i * 0.07; g.position.set(p.x + x, p.y, p.z + z); g.rotation.y = (i - 1) * -0.5; fx.later(at, () => dark(x, z, 8));
      actor(fx, g, life, k => { const t = k * life - at, up = Math.min(1, Math.max(0, t / 0.22)), down = Math.max(0, (t - 1.15) / 0.3); g.position.y = p.y - 1.5 + 1.5 * (1 - (1 - up) ** 3) - 1.6 * Math.min(1, down) ** 2; g.scale.setScalar(0.92); g.rotation.z = Math.sin(t * 9 + i) * 0.06; j.rotation.x = 0.28 + 0.24 * Math.sin(t * 16 + i * 2); }); });
    const F = new THREE.Group(), L = Array.from({ length: 6 }, (_, i) => { const f = fly(F, 1); f.userData.i = i; return f; }); F.position.set(p.x, p.y, p.z); actor(fx, F, 1.5, k => { for (const f of L) { const a = f.userData.i / 6 * 6.283 + k * 7, r = 0.9 + k * 1.1; f.position.set(Math.cos(a) * r, 0.2 + k * 2.7 + Math.sin(a * 2) * 0.12, Math.sin(a) * r); f.rotation.y = -a; f.scale.setScalar(0.72 * Math.min(1, k * 8, (1 - k) * 5)); flutter(f, k * 1.5 + f.userData.i); } });
  },
  'arrival.whirl'(fx, p, C) {
    let n = 0; const F = fx.flakes('petal'); fx.list.push({ o: null, t: 0, life: 0.8, fn: (k, o, dt) => { for (n += dt * 85; n > 1; n--) { const g = k * 13 + rand(0.5) + (Math.random() < 0.5 ? Math.PI : 0), r = 1.05 - k * 0.35, v = 3.4; F.add(p.x + Math.cos(g) * r, p.y + 0.1 + k * 1.7, p.z + Math.sin(g) * r, -Math.sin(g) * v, rand(0.6, 1.8), Math.cos(g) * v, Math.random() < 0.65 ? C.main : C.alt, rand(0.14, 0.24), rand(0.8, 1.4), { grav: 1.1, drag: 1.8, sway: 0.7 }); } } }); fx.ring(p, C.main, 0.3, 1.7, 0.6, { o: 0.6 });
  },
};
