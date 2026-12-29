// Fundo do mar: medusas translúcidas que pulsam, tentáculos com luz por dentro e bolhas subindo devagar.
import { THREE, rand, V, UP, FRONT, col, SPH, energy, basic, heading, part, curve, floor, glowUp, within, chest, area, ride, rays, soaring, landing, span, mergeGeometries } from './kit.js';
const BLUE = '#8fb8ff', PINK = '#ffb3e6', DEEP = '#2c3a7a', PALE = '#eaf2ff', TOXIC = '#b98cff';
const BELL = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 1.95; return new THREE.Vector2(Math.max(0.001, Math.sin(a)), Math.cos(a) * 0.86); }), 26);
const STRANDS = mergeGeometries([...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283, r = 0.82; return curve(t => [Math.cos(a) * r * (1 - t * 0.25), -0.2 - t * 2.1, Math.sin(a) * r * (1 - t * 0.25)])(22, 0.022, 4); }), ...Array.from({ length: 4 }, (_, i) => { const a = i / 4 * 6.283 + 0.4, r = 0.28; return curve(t => { const w = Math.sin(t * 26) * 0.09 * (1 - t); return [Math.cos(a) * (r + w), -0.05 - t * 1.6, Math.sin(a) * (r + w)]; })(44, 0.06, 5); })]);
const LASH = curve(t => [Math.sin(t * 9) * 0.05 * t, Math.cos(t * 7) * 0.035 * t, t])(34, 0.012, 5), TAIL = curve(t => [Math.sin(t * 10) * 0.07 * t, Math.cos(t * 9) * 0.07 * t, -t])(18, 0.022, 4);
/** Corpo de medusa: transparente no meio, aceso nas bordas; os fios balançam sozinhos. */
const jelly = (c1, c2, k = 1) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: rand(0, 9) }, k: { value: k }, a: { value: new THREE.Color(c1) }, b: { value: new THREE.Color(c2) } },
  vertexShader: 'uniform float t;varying vec3 n,v,p;void main(){p=position;vec3 q=p;float d=max(0.,-p.y);q.xz*=1.+sin(t*4.-p.y*2.)*.08*(1.-min(1.,d));q.x+=sin(p.y*3.+t*3.+p.z*5.)*.17*d;q.z+=cos(p.y*2.6+t*2.6+p.x*5.)*.17*d;q.y+=sin(t*4.+1.)*.05*(1.-min(1.,d));vec4 w=modelViewMatrix*vec4(q,1.);n=normalMatrix*normal;v=-w.xyz;gl_Position=projectionMatrix*w;}',
  fragmentShader: 'varying vec3 n,v,p;uniform vec3 a,b;uniform float t,k;void main(){float f=1.-abs(dot(normalize(n),normalize(v))),g=atan(p.z,p.x),s=smoothstep(.62,.95,sin(g*8.)*.5+.5)*smoothstep(.0,.35,p.y)*smoothstep(.86,.6,p.y),l=smoothstep(.75,1.,sin(p.y*3.+t*5.)*.5+.5)*step(p.y,-.1);vec3 q=mix(b,a,clamp(f*.9+s*.6+l,0.,1.))+f*f*.35+l*.3;float m=(.26+f*.6+s*.35+l*.3)*k*smoothstep(-2.35,-1.5,p.y);gl_FragColor=vec4(q,min(1.,m));\n#include <colorspace_fragment>\n}' });
export const medusa = (o, c1, c2, k = 1) => { const m = [part(o, BELL, jelly(c1, c2, k)), part(o, STRANDS, jelly(c1, c2, k))]; m.push(part(o, SPH, energy(PALE, c1, 0.8), 0, 0.3, 0, [0.26, 0.2, 0.26])); m.forEach(x => { x.renderOrder = 4; }); return m; };
export const bubbles = (fx, p, n, r, up = 2) => { for (let i = 0; i < n; i++) { const s = rand(0.04, 0.13), q = V(p.x + rand(r), p.y + rand(0.4), p.z + rand(r)), w = rand(3); fx.put(SPH, energy(PALE, BLUE, 1, 0), q, rand(0.5, 1), (k, o) => { o.position.set(q.x + Math.sin(k * 9 + w) * 0.1, q.y + up * k, q.z + Math.cos(k * 8 + w) * 0.1); o.scale.setScalar(s * (1 + k) * Math.min(1, (1 - k) * 6)); }); } };
const WATER = 'float n=abs(sin(p.x*7.+sin(p.y*6.+t)*1.4+t*.8)+sin(p.y*8.+sin(p.x*5.-t*1.2)*1.3)),w=smoothstep(.42,.0,n),b=smoothstep(.95,.98,r),g=smoothstep(.03,.0,abs(r-fract(t*.35)))*(1.-fract(t*.35));m=.20+w*.42+b*.6+g*.7;q=mix(c2,c1,clamp(w+b+g,0.,1.));';
/** Tentáculo que dispara, segura e volta. */
const lash = (fx, p, d, L, w, c, life, roll = rand(3)) => { const m = basic(c, 0.95), e = fx.put(LASH, m, p, life, (k, o) => { const g = k < 0.3 ? 1 - (1 - k / 0.3) ** 3 : 1 - Math.max(0, (k - 0.6) / 0.4) ** 2; o.scale.set(w, w, Math.max(0.01, L * g)); m.opacity = 0.95 * Math.min(1, (1 - k) * 4); }); e.o.quaternion.setFromUnitVectors(FRONT, d.clone().normalize()); e.o.rotateZ(roll); return e; };

export default {
  cast: {
    0(fx, ch) { fx.ball(ch.boneWorld('handR'), PALE, PINK, 0.05, 0.26, 0.16); bubbles(fx, ch.boneWorld('handR'), 2, 0.15, 0.7); },
    1(fx, ch, { p, def }) { const T = def.abilities[0].duration; bubbles(fx, p, 14, 0.9); fx.ring(p, BLUE, 0.4, 2.4, 0.4); for (const [geo, s] of [[BELL, 1], [STRANDS, 0.72]]) { const m = jelly(PINK, BLUE, 0); landing(fx, ch, ride(fx, ch, geo, m, T, (k, o, dt) => { const f = span(k, T); o.position.y += 1.15; o.scale.set(1.25 * f, 1.3 * f * s, 1.25 * f); m.uniforms.t.value += dt * 1.6; m.uniforms.k.value = f * 0.9; })).o.renderOrder = 4; } soaring(fx, ch, T, 0.4, q => bubbles(fx, q, 2, 0.8)); },
    2(fx, ch) { fx.follow(ch, 'handR', 0.26, PALE, PINK, 0.08, 0.3); }, 3(fx, ch, { p }) { fx.gather(p, 0.26, [BLUE, PINK], 2.4); },
    4(fx, ch, { p }) { fx.gather(p, 0.7, [BLUE, PINK, TOXIC], 4.5); for (let i = 0; i < 4; i++) fx.later(i * 0.15, () => { fx.ring(p, i % 2 ? PINK : BLUE, 3.4, 0.6, 0.6); bubbles(fx, p, 5, 1.6, 3); }); },
  },
  ability: {
    2(fx, p, { a, ab }) { if (!a) { fx.ring(p, BLUE, 0.3, ab.radius, 0.5); bubbles(fx, p, 12, 1.2, 3); return; } fx.ring(p, PINK, 0.8, ab.radius, 0.6, { o: 0.7 }); fx.ring(V(p.x, p.y + 1.9, p.z), BLUE, 0.5, 1.7, 0.35, { y: 0 }); },
    3(fx, p, { a, b, ab, cam }) { const d = heading(a, b), o = p.clone().addScaledVector(d, 0.4); for (let i = 0; i < 13; i++) { const w = Math.tan(ab.angle * Math.PI / 180) * 0.85, q = d.clone().add(V(rand(w), rand(w * 0.45), rand(w))).normalize(); fx.later(rand(0, 0.07), () => lash(fx, o, q, ab.range * rand(0.75, 1), rand(3.5, 7), [BLUE, PINK, TOXIC, PALE][i % 4], rand(0.55, 0.75))); } fx.cone(o, d, PINK, ab.range, ab.angle * 0.75, 0.35); fx.ball(o, PALE, BLUE, 0.2, 1.1, 0.25); bubbles(fx, p.clone().addScaledVector(d, 3), 8, 2); fx.jolt(0.3, p, cam); },
    4(fx, p, { ab, cam }) { fx.ring(p, BLUE, 0.6, ab.radius * 1.15, 0.8); fx.ring(p, PINK, 0.4, ab.radius * 0.8, 0.6); bubbles(fx, p, 26, 5, 5); fx.ball(V(p.x, p.y + 5, p.z), PALE, BLUE, 0.6, 3.6, 0.5); fx.jolt(0.6, p, cam); },
  },
  shot(fx, s) { const o = new THREE.Group(); s.e = [part(o, SPH, energy(PALE, PINK, 1.1), 0, 0, 0.1, [0.13, 0.13, 0.3])]; s.w = part(o, TAIL, basic(BLUE, 0.9), 0, 0, 0, [1.4, 1.4, 1.1]); return o; },
  shotStep(fx, s, dt) { s.w.rotation.z += dt * 12; s.o.lookAt(s.p.x + s.v.x, s.p.y + s.v.y, s.p.z + s.v.z); if (Math.random() < 0.6) fx.glow.add(s.p.x, s.p.y, s.p.z, rand(0.3), 0.6, rand(0.3), col(Math.random() < 0.5 ? BLUE : TOXIC), 0.13, 0.35); },
  shotEnd(fx, s, q, hit) { fx.ring(q, PINK, 0.1, 0.7, 0.24, { y: 0, normal: s.v.clone().normalize() }); bubbles(fx, q, hit ? 4 : 2, 0.2, 0.9); if (hit) fx.ball(q, PALE, TOXIC, 0.1, 0.5, 0.2); },
  hit(fx, p, slot) { fx.burst(p, slot ? TOXIC : PINK, slot ? 9 : 5, 4, 0.13, 0.4, { up: 1 }); if (slot === 3) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; lash(fx, V(p.x + Math.cos(a) * 0.9, p.y - 1, p.z + Math.sin(a) * 0.9), V(-Math.cos(a) * 0.5, 1.4, -Math.sin(a) * 0.5), 1.7, 6, i % 2 ? PINK : BLUE, 1, i); } },
  entities: {
    totem: {
      make(fx, e) { const R = e.R = e.def.abilities[1].radius; e.g = new THREE.Group(); e.o.add(e.g); e.m = medusa(e.g, BLUE, DEEP); e.f = floor(R, BLUE, DEEP, WATER, 0.45); e.o.add(e.f); },
      step(fx, e, dt) { glowUp(e, [e.f], dt); const f = Math.min(1, e.t * 3, e.life * 4), q = Math.sin(e.t * 4) * 0.05; e.g.position.y = 2 + Math.sin(e.t * 1.5) * 0.14; e.g.scale.set(0.85 * f * (1 + q), 0.85 * f * (1 - q), 0.85 * f * (1 + q)); e.g.rotation.y += dt * 0.5; e.m.forEach(m => { m.material.uniforms.t.value += dt; }); if (Math.random() < dt * 9) bubbles(fx, within(e.o.position, e.R * 0.8), 1, 0.1, 1.6); },
      end(fx, e, p) { const q = V(p.x, p.y + 2, p.z); fx.ball(q, PALE, BLUE, 0.4, 1.7, 0.3); bubbles(fx, q, 10, 0.6); },
    },
    field: {
      make(fx, e) { const R = e.R = e.def.abilities[3].radius; e.g = new THREE.Group(); e.o.add(e.g); e.m = medusa(e.g, PINK, BLUE); e.i = part(e.g, BELL, jelly(PALE, PINK, 0.7), 0, 0.02, 0, [0.6, 0.7, 0.6]); e.f = floor(R, PINK, DEEP, WATER, 0.6); e.o.add(e.f); },
      step(fx, e, dt) { const f = glowUp(e, [e.f], dt), q = Math.sin(e.t * 2.6) * 0.06, s = e.R * 0.82 * (0.35 + 0.65 * (1 - (1 - Math.min(1, e.t * 1.6)) ** 3)); e.g.position.y = 5.6 + Math.sin(e.t * 1.2) * 0.25 + (1 - f) * 2.5; e.g.scale.set(s * (1 + q), s * 0.46 * (1 - q), s * (1 + q)); e.g.rotation.y += dt * 0.22; for (const m of [...e.m, e.i]) { m.material.uniforms.t.value += dt * 0.6; m.material.uniforms.k.value = f * (m === e.i ? 0.7 : 1); }
        if (Math.random() < dt * 22) bubbles(fx, within(e.o.position, e.R * 0.9), 1, 0.2, 4.5); if (Math.random() < dt * 16) { const p = within(e.o.position, e.R * 0.9, rand(0.4, 5)); fx.glow.add(p.x, p.y, p.z, 0, 0.8, 0, col(Math.random() < 0.5 ? PINK : TOXIC), 0.22, 1, 0, 0.5); } if (Math.random() < dt * 2.5) fx.ring(e.o.position, Math.random() < 0.5 ? PINK : BLUE, e.R * 0.2, e.R, 0.9, { o: 0.5 }); },
      end(fx, e, p) { fx.ring(p, PINK, e.R, 1, 0.6); const q = V(p.x, p.y + 5.4, p.z); fx.ball(q, PALE, PINK, 1, 5, 0.45, 0.8); bubbles(fx, p, 24, 5, 5); },
    },
  },
};
