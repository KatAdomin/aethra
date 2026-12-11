// ocean.js — 4.14: o mar que vai até o horizonte.
// - Névoa "com teto": perto ela funciona como antes; depois da distância normal de névoa ainda deixa passar um
//   pouco de luz, até bem longe — assim as outras ilhas do arquipélago aparecem no horizonte, apagadas pela
//   distância. Com neblina, chuva forte ou dentro de masmorras (névoa mais próxima) o teto some.
// - Água que acompanha a câmera: grade fina perto do jogador e cada vez mais larga longe, até 6 km. A
//   profundidade (cor, espuma, tamanho das ondas) vem de uma textura feita com o terreno da ilha ativa.
//   As ondas usam a posição GLOBAL no arquipélago, então não "pulam" quando a região ativa troca.
import * as THREE from './lib/three.module.min.js';

export const FOG_CAP = 0.24; // quanto do "longe" ainda aparece através da névoa (0 = nada, como antes da 4.14)
export const VIEW_FAR = 12; // a névoa termina de vez em (distância normal × 12)

// Fórmula da névoa (a mesma no terreno e na água). A razão perto/longe da névoa diz se o teto vale:
// tempo bom ~0,27; neblina e masmorras deixam a névoa começar bem mais perto (razão menor) e o teto some.
const FOG_GLSL = (d, near, far) => `
  float fogCapA = ${FOG_CAP.toFixed(3)} * smoothstep(0.15, 0.25, ${near} / max(${far}, 1.0));
  float fogFactor = (1.0 - fogCapA) * smoothstep(${near}, ${far}, ${d}) + fogCapA * smoothstep(${far} * 4.0, ${far} * ${VIEW_FAR.toFixed(1)}, ${d});`;

let patched = false;
export function patchFog() {
  if (patched) return; patched = true;
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		${FOG_GLSL('vFogDepth', 'fogNear', 'fogFar')}
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
}

// ---------------------------------------------------------------- grade da água
export const OCEAN_CELL = 8; // tamanho da célula fina (m)
const FINE = 48, RINGS = 22, REACH = 6000;
let sharedGeo = null;
function axisCoords() {
  const xs = [];
  for (let i = -FINE; i <= FINE; i++) xs.push(i * OCEAN_CELL);
  // anéis que crescem em progressão geométrica até REACH: 8·(q + q² + … + q^RINGS) = REACH - parte fina
  const inner = FINE * OCEAN_CELL, need = REACH - inner;
  let lo = 1.0001, hi = 3;
  for (let k = 0; k < 60; k++) { const q = (lo + hi) / 2, s = OCEAN_CELL * q * (Math.pow(q, RINGS) - 1) / (q - 1); if (s < need) lo = q; else hi = q; }
  let x = inner, step = OCEAN_CELL; const outer = [];
  for (let k = 0; k < RINGS; k++) { step *= hi; x += step; outer.push(x); }
  outer[RINGS - 1] = REACH;
  return [...outer.slice().reverse().map((v) => -v), ...xs, ...outer];
}
export function oceanGeometry() {
  if (sharedGeo) return sharedGeo;
  const xs = axisCoords(), n = xs.length;
  const pos = new Float32Array(n * n * 3), idx = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 3; pos[o] = xs[i]; pos[o + 1] = 0; pos[o + 2] = xs[j]; }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), REACH * 1.5);
  g.userData.shared = true; // usada por todas as regiões: não descartar junto com a região
  sharedGeo = g;
  return g;
}

// ---------------------------------------------------------------- profundidade
// Textura com a profundidade da água (0..12 m) na grade do terreno da região. Sem terreno: mar fundo.
export const MAX_DEPTH = 12;
export function depthTexture(world) {
  const N = world.N, W = N + 1, H = world.H, data = new Uint8Array(W * W * 4);
  for (let i = 0; i < W * W; i++) { const d = Math.min(MAX_DEPTH, Math.max(0, -H[i])); const v = Math.round((d / MAX_DEPTH) * 255); data[i * 4] = v; data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, W, W, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  // (x, z) local -> uv: os texels estão nos vértices do terreno
  const x0 = -world.SIZE / 2 - world.CELL / 2, sc = 1 / (world.CELL * W);
  return { tex: t, rect: new THREE.Vector4(x0, x0, sc, 1) };
}
let blankTex = null;
function blankDepth() {
  if (!blankTex) { blankTex = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType); blankTex.needsUpdate = true; }
  return { tex: blankTex, rect: new THREE.Vector4(0, 0, 0, 0) };
}

const DEPTH_FN = `
  uniform sampler2D uDepth; uniform vec4 uDepthRect;
  float depthAt(vec2 p) {
    if (uDepthRect.w < 0.5) return ${MAX_DEPTH.toFixed(1)};
    vec2 uv = (p - uDepthRect.xy) * uDepthRect.z;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return ${MAX_DEPTH.toFixed(1)};
    return texture2D(uDepth, uv).r * ${MAX_DEPTH.toFixed(1)};
  }`;

// Material da água de uma região. `origin` = centro da região no arquipélago (ondas em coordenadas globais).
export function waterMaterial({ theme, wind, sunDir, depth, origin }) {
  const D = depth || blankDepth();
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uTime: wind, uSun: { value: sunDir },
      uShallow: { value: new THREE.Color(theme.shallow) }, uDeep: { value: new THREE.Color(theme.deep) }, uFoam: { value: new THREE.Color(0xf2fbff) },
      uFogColor: { value: new THREE.Color(theme.fog) }, uFogNear: { value: 100 }, uFogFar: { value: 380 },
      uDepth: { value: D.tex }, uDepthRect: { value: D.rect }, uOrigin: { value: new THREE.Vector2(origin?.x || 0, origin?.z || 0) },
    },
    vertexShader: `uniform float uTime; uniform vec2 uOrigin; varying vec3 vWorld; varying float vFog; varying vec2 vG;
      ${DEPTH_FN}
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec2 g = wp.xz + uOrigin;
        float camD = length(wp.xz - cameraPosition.xz);
        float amp = clamp(depthAt(wp.xz) * 0.35, 0.15, 1.0) * (1.0 - smoothstep(220.0, 370.0, camD));
        wp.y += (sin(g.x * 0.16 + uTime * 1.1) * 0.2 + cos(g.y * 0.13 + uTime * 0.85) * 0.2 + sin((g.x + g.y) * 0.31 + uTime * 2.0) * 0.07) * amp;
        vWorld = wp.xyz; vG = g;
        vec4 mv = viewMatrix * wp; vFog = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uShallow,uDeep,uFoam,uSun,uFogColor; uniform float uFogNear,uFogFar,uTime;
      varying vec3 vWorld; varying float vFog; varying vec2 vG;
      ${DEPTH_FN}
      void main(){ vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld))); if (n.y < 0.0) n = -n;
        float vDepth = depthAt(vWorld.xz);
        float dt = clamp(vDepth / 7.0, 0.0, 1.0);
        vec3 col = mix(uShallow, uDeep, dt);
        float diff = max(dot(n, normalize(uSun)), 0.0);
        col *= 0.62 + 0.5 * diff;
        vec3 v = normalize(cameraPosition - vWorld);
        vec3 h = normalize(normalize(uSun) + v);
        col += pow(max(dot(n, h), 0.0), 70.0) * 0.7;
        float fr = pow(1.0 - max(dot(v, n), 0.0), 3.0);
        col = mix(col, vec3(0.8, 0.93, 1.0), fr * 0.3);
        float foam = 1.0 - smoothstep(0.0, 0.75, vDepth + sin(uTime * 2.2 + vG.x * 0.45 + vG.y * 0.3) * 0.14);
        col = mix(col, uFoam, foam * 0.9);
        float a = max(mix(0.62, 0.94, dt), foam);
        ${FOG_GLSL('vFog', 'uFogNear', 'uFogFar')}
        col = mix(col, uFogColor, fogFactor);
        gl_FragColor = vec4(col, a); }`,
  });
}

// A malha da água segue a câmera (em passos da célula fina, para as ondas não "escorregarem")
export function followCamera(mesh, camPos) {
  mesh.position.x = Math.round(camPos.x / OCEAN_CELL) * OCEAN_CELL;
  mesh.position.z = Math.round(camPos.z / OCEAN_CELL) * OCEAN_CELL;
}
