// O pátio alagado: cenário principal do trailer. Água que reflete, portal gigante, colunas quebradas, e a cortina de tinta que desce do céu.
import { THREE } from './film.js';
import { V, rand, built, many, torii, BOX, CYL, CONE, flat, glow, clampK, clay, CLOUDS, RAW } from '../client/src/mvp/kit.js';

export const BONE = '#ece2cf', INK = '#07060b', VERM = '#d8321f';
/** Céu de antes (manhã pálida, disco branco) e de depois (tinta, eclipse e brasa no horizonte). k = quanto a cortina já desceu. */
export const SKY = {
  sky: ['#8fa39f', '#c3cdc2', '#ece4cf'],
  paint: [CLOUDS('#f4efe0', 0.02, 0.75, { scale: 2, cover: 0.52, speed: 0.012, o: 0.6 }), CLOUDS('#7f9694', 0.1, 0.9, { scale: 3, cover: 0.6, speed: 0.02, o: 0.35 }),
    RAW(c => `{vec3 w=normalize(vec3(0.,.2,-1.));float d=acos(clamp(dot(n,w),-1.,1.));q=mix(q,${c('#fffdf2')}*1.05,smoothstep(.142,.139,d));q+=${c('#fff2cf')}*.35*exp(-max(0.,d-.14)*6.);}`),
    // a cortina: tinta que escorre do alto, com a borda molhada
    RAW(c => `{float a=abs(g);float dr=fb(vec2(a*9.,1.))*.5+fb(vec2(a*26.,4.))*.28+pow(ns(vec2(a*60.,2.)),3.)*.35;float e=1.25-k*1.75-dr*.42*smoothstep(0.,.15,k)*(1.-smoothstep(.75,1.,k));float m=smoothstep(e-.012,e+.012,h);float z=smoothstep(e-.12,e,h)*(1.-m);q=mix(q,q*.62,z);
      vec3 b=mix(${c('#150a12')},${c('#07070f')},smoothstep(0.,.5,h));b+=${c('#ff4a1c')}*.9*exp(-max(h,0.)*15.)*smoothstep(.55,1.,k)*(.55+.45*fb(vec2(g*4.,t*.05)));b+=${c('#8c1420')}*.2*exp(-max(h,0.)*4.2)*smoothstep(.55,1.,k);float s=wf(3.,vec2(t*.02,h*7.),0.);b=mix(b,${c('#030205')},smoothstep(.5,.62,s)*.85*smoothstep(0.02,.1,h));
      vec3 w=normalize(vec3(0.,.2,-1.));float d=acos(clamp(dot(n,w),-1.,1.));float r=smoothstep(.86,1.,k);b+=(${c('#fff0dc')}*2.*smoothstep(.012,.0,abs(d-.142))+${c('#ff6a2c')}*.8*exp(-abs(d-.142)*16.))*r;b=mix(b,${c('#020103')},smoothstep(.140,.134,d));q=mix(q,b,m);}`)],
};
const WATER_V = 'varying vec3 w;varying vec4 q;uniform mat4 tm;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=tm*p;gl_Position=projectionMatrix*viewMatrix*p;}';
const WATER_F = `varying vec3 w;varying vec4 q;uniform sampler2D m;uniform float t,calm;uniform vec3 deep,far;uniform vec4 rip[10];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float wv(vec2 p){return ns(p*vec2(.7,1.6)+t*vec2(.12,.2))*.6+ns(p*vec2(2.,4.2)-t*vec2(.2,.13))*.28+ns(p*vec2(6.,11.)+t*.4)*.12;}
float rp(vec2 p){float s=0.;for(int i=0;i<10;i++){float a=t-rip[i].z;if(a<0.||rip[i].w<=0.)continue;float d=length(p-rip[i].xy),r=a*2.4;s+=rip[i].w*sin((d-r)*13.)*exp(-abs(d-r)*2.6)*exp(-a*1.1);}return s;}
void main(){vec2 p=w.xz;float e=.03,D=length(cameraPosition-w),fall=1./(1.+D*.07);vec2 g=vec2(wv(p+vec2(e,0.))-wv(p-vec2(e,0.)),wv(p+vec2(0.,e))-wv(p-vec2(0.,e)))/(2.*e)*calm*fall;g+=vec2(rp(p+vec2(e,0.))-rp(p-vec2(e,0.)),rp(p+vec2(0.,e))-rp(p-vec2(0.,e)))/(2.*e)*.035;
vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(cameraPosition-w);float f=.05+.95*pow(1.-max(dot(n,v),0.),4.);vec2 s=q.xy/q.w+n.xz*vec2(.16,.34);vec3 r=texture2D(m,clamp(s,.001,.999)).rgb;vec3 c=mix(deep,r,clamp(f*1.05+.22,0.,1.));c+=r*pow(max(0.,length(g))*.5,2.)*.4;c=mix(c,far,smoothstep(40.,120.,D)*.75);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
/** Água: reflete a cena de verdade, com ondas e anéis. S.ripple(x, z, força). */
export function water(S, { calm = 0.05, deep = 0x0b1416, far = 0xb9c2b8, y = 0 } = {}) {
  const T = new THREE.WebGLRenderTarget(1152, 482, { type: THREE.HalfFloatType, samples: 0 }), u = { m: { value: T.texture }, tm: { value: new THREE.Matrix4() }, t: { value: 0 }, calm: { value: calm }, deep: { value: new THREE.Color(deep) }, far: { value: new THREE.Color(far) }, rip: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)) } };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: WATER_V, fragmentShader: WATER_F })); o.position.y = y; o.frustumCulled = false; S.add(o); if (S.floor) S.floor.visible = false; S.sea = u; let i = 0; S.ripple = (x, z, k = 1) => { u.rip.value[i++ % 10].set(x, z, u.t.value, k); }; S.tick((t, dt) => { u.t.value += dt; });
  const c2 = new THREE.PerspectiveCamera(), P = [new THREE.Plane(V(0, 1, 0), -y + 0.004)], a = V(0, 0, 0), b = V(0, 0, 0), up = V(0, 0, 0);
  S.before = (r, c) => {
    c.updateMatrixWorld(); a.setFromMatrixPosition(c.matrixWorld); b.set(0, 0, -1).transformDirection(c.matrixWorld).add(a); up.set(0, 1, 0).transformDirection(c.matrixWorld); a.y = 2 * y - a.y; b.y = 2 * y - b.y; up.y *= -1; c2.up.copy(up); c2.position.copy(a); c2.lookAt(b); c2.projectionMatrix.copy(c.projectionMatrix); c2.updateMatrixWorld(); c2.matrixWorldInverse.copy(c2.matrixWorld).invert();
    u.tm.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c2.projectionMatrix).multiply(c2.matrixWorldInverse); o.visible = false; const s = r.shadowMap.autoUpdate; r.clippingPlanes = P; S.sky.position.copy(a); r.setRenderTarget(T); r.clear(); r.render(S.scene, c2); r.clippingPlanes = []; S.sky.position.copy(c.position); o.visible = true; r.shadowMap.autoUpdate = s;
  };
  return o;
}
/** Tudo que está em volta. veil(t): 0 a 1. */
export function patio(S, { veil = () => 1, calm, dressing = true } = {}) {
  const W = water(S, { calm }), dk = 0x2b2a30, st = 0x6d7270, red = 0xa5281c;
  if (dressing) {
    torii(S, 0, -34, 5.2, red);
    const col = (x, z, h, r = 0.7, lean = 0) => { const o = built(S, [[CYL, red, 0, h / 2, 0, [r, h, r]], [CYL, dk, 0, 0.3, 0, [r * 1.35, 0.7, r * 1.35]], [CYL, dk, 0, h * 0.72, 0, [r * 1.08, 0.24, r * 1.08]], [CONE, red, 0, h + 0.35, 0, [r * 0.85, 0.9, r * 0.85]]], x, 0, z); o.rotation.z = lean; return o; };
    for (const [x, z, h, l] of [[-9, -12, 5.2, 0.05], [9.4, -13, 3.2, -0.12], [-13.5, -20, 7.5, 0], [14, -21, 8.2, 0.02], [-11, 5, 2.2, 0.24], [12, 4.5, 4.4, -0.03], [-19, -30, 9.5, 0], [20, -31, 6, 0.1]]) col(x, z, h, 0.62, l);
    // lanternas de pedra meio submersas
    for (const [x, z, s] of [[-5.6, -7.5, 1], [5.8, -8, 1], [-7.4, -16, 1.2], [7.6, -16.5, 1.2]]) { built(S, [[CYL, st, 0, 0.55, 0, [0.2, 1.3, 0.2]], [BOX, st, 0, 1.25, 0, [0.72, 0.16, 0.72]], [BOX, 0x3a3230, 0, 1.55, 0, [0.46, 0.44, 0.46]], [CONE, st, 0, 2.0, 0, [0.7, 0.5, 0.7], [0, 0.78, 0]]], x, 0, z, s); const g = glow(S, BOX, '#ff9a4a', x, 1.55 * s, z, [0.36 * s, 0.32 * s, 0.5 * s]); S.tick(t => { g.visible = veil(t) > 0.9; }); }
    // corda grossa entre as colunas, com tiras de papel
    const cv = new THREE.QuadraticBezierCurve3(V(-13.5, 6.6, -20), V(0, 2.6, -20.5), V(14, 7.1, -21)), rope = new THREE.Mesh(new THREE.TubeGeometry(cv, 60, 0.16, 7), clay()); rope.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rope.geometry.attributes.position.count * 3).fill(0.42), 3)); S.add(rope);
    const zig = flat([[0, 0], [0.34, 0], [0.34, -0.5], [0.66, -0.5], [0.66, -1.05], [0.98, -1.05], [0.98, -1.7], [0.62, -1.7], [0.62, -1.2], [0.3, -1.2], [0.3, -0.7], [0, -0.7]]).translate(-0.4, 0, 0), pap = many(S, zig, 15, () => [0, -9, 0], { color: 0xe9e4d6 }); S.tick(t => { for (let i = 0; i < 15; i++) { const p = cv.getPoint((i + 0.7) / 16); pap.userData.set(i, p.x, p.y - 0.1, p.z + 0.1, 0.72, 0, 0.18 * Math.sin(t * 1.7 + i), 0.1 * Math.sin(t * 1.3 + i * 2)); } pap.userData.flush(); });
    // montanhas em camadas
    for (const [r, h, c, n] of [[150, 34, 0x9fb0aa, 9], [118, 20, 0x71867f, 11]]) { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: c, fog: false, side: THREE.DoubleSide })), P = [], N = 160, H = a => h * (0.35 + 0.65 * Math.abs(Math.sin(a * n * 0.5 + r)) * (0.6 + 0.4 * Math.sin(a * 3 + r)) + 0.08 * Math.sin(a * 41)); for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, q = (k, y) => [Math.sin(k) * r, y, Math.cos(k) * r]; P.push(...q(a, -1), ...q(b, -1), ...q(b, H(b)), ...q(a, -1), ...q(b, H(b)), ...q(a, H(a))); } m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); S.add(m); const c0 = new THREE.Color(c), c1 = new THREE.Color(r > 130 ? 0x1c0a10 : 0x0c060b); S.tick(t => m.material.color.lerpColors(c0, c1, clampK(veil(t), 0.55, 0.95))); }
  }
  // a luz acompanha a cortina
  const C = h => new THREE.Color(h), K = S.key, M = S.hemi, B = S.back, a = { k: C(0xfff4dc), h: C(0xdfe8e2), g: C(0x7d8a84), b: C(0xf4f0e0), d: C(0x1b2a2a), f: C(0xb9c2b8), fog: C(0xd2d3c4) }, z = { k: C(0xffb489), h: C(0x58587c), g: C(0x3a1218), b: C(0xff5426), d: C(0x050407), f: C(0x2a0c10), fog: C(0x1c0b10) }, L = S.script.light || {}, D = L.dim ?? 1;
  S.veil = 0; S.tick(t => { const v = veil(t), k = clampK(v, 0.35, 0.95); S.veil = v; S.sky.u.k.value = v; K.color.lerpColors(a.k, z.k, k); K.intensity = (2.3 + ((L.night ?? 1.6) - 2.3) * k) * D; M.color.lerpColors(a.h, z.h, k); M.groundColor.lerpColors(a.g, z.g, k); M.intensity = (1.5 + ((L.nightSoft ?? 1.15) - 1.5) * k) * D; B.color.lerpColors(a.b, z.b, k); B.intensity = 2.2 + ((L.nightRim ?? 5.5) - 2.2) * k; S.sea.deep.value.lerpColors(a.d, z.d, k); S.sea.far.value.lerpColors(a.f, z.f, k); S.scene.fog?.color.lerpColors(a.fog, z.fog, k); });
  return W;
}
/** A pétala que atravessa o filme. */
export function petal(S, s = 0.085) {
  const g = new THREE.PlaneGeometry(1, 1.5, 5, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 1.5 + 0.5, x = p.getX(i) * Math.sin(Math.PI * Math.min(1, y ** 0.75 * 0.98 + 0.02)) ** 0.7; p.setXYZ(i, x, (y - 0.5) * 1.5 - (y > 0.9 && Math.abs(p.getX(i)) < 0.15 ? 0.16 : 0), x * x * 0.9 + (y - 0.5) ** 2 * 0.55); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xffd3d6, emissive: 0xff9aa6, emissiveIntensity: 0.6, side: THREE.DoubleSide })); m.scale.setScalar(s); m.castShadow = true; S.add(m); return m;
}
