// Céu de fim de tarde: degradê, sol e faixas de nuvem, em um shader só.
import * as THREE from 'three';
export const SKY = { top: '#4a63a8', mid: '#e79b86', horizon: '#f3bd92', sun: [0.42, 0.62, 0.66] };

export function makeSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(SKY.top) }, mid: { value: new THREE.Color(SKY.mid) }, hor: { value: new THREE.Color(SKY.horizon) },
      sun: { value: new THREE.Vector3(...SKY.sun).normalize() },
    },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, hor, sun;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec3 v = normalize(d); float y = max(v.y, 0.);
  vec3 c = mix(hor, mid, smoothstep(0., .2, y)); c = mix(c, top, smoothstep(.12, .62, y));
  vec2 p = v.xz / (v.y + .16) * vec2(1.1, 2.6);
  float cl = n(p) * .55 + n(p * 2.3) * .3 + n(p * 5.1) * .15;
  cl = smoothstep(.5, .68, cl) * smoothstep(.02, .2, y);
  c = mix(c, mix(vec3(1.,.74,.6), vec3(.98,.86,.82), y), cl * .75);
  float s = max(dot(v, sun), 0.);
  c += vec3(1.,.72,.42) * (pow(s, 700.) * 5. + pow(s, 14.) * .22);
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  }));
  m.renderOrder = -10; m.frustumCulled = false; m.name = 'ceu';
  return m;
}
