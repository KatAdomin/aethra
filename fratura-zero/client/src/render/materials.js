// Material único do jogo: Lambert com cor por vértice, brilho próprio, textura de grão e luz de contorno.
import * as THREE from 'three';
import { makeRng } from 'shared/math.js';

const shared = {
  uDetail: { value: null },
  uDetailAmount: { value: 0 },
  uRim: { value: new THREE.Color('#ffb27a') },
};
const textures = new Map();

/** Textura de grão (reboco/tecido) gerada por código. O tamanho vem da qualidade de texturas. */
function detailTexture(size, anisotropy) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), r = makeRng(77);
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) { // manchas largas
    const x = r() * size, y = r() * size, rad = size * (0.04 + r() * 0.14), k = r() > 0.5 ? 255 : 0;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      if (x + ox + rad < 0 || x + ox - rad > size || y + oy + rad < 0 || y + oy - rad > size) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, `rgba(${k},${k},${k},.09)`); gr.addColorStop(1, `rgba(${k},${k},${k},0)`);
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  const img = g.getImageData(0, 0, size, size); // grão fino
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 26; for (let k = 0; k < 3; k++) img.data[i + k] += n; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy;
  return t;
}

/** level: 0 desligada, 1 = 256, 2 = 512, 3 = 1024. */
export function setTextureQuality(level, maxAnisotropy) {
  const size = [16, 256, 512, 1024][level];
  if (!textures.has(size)) textures.set(size, detailTexture(size, Math.min(maxAnisotropy, [1, 2, 4, 8][level])));
  const next = textures.get(size);
  for (const [k, t] of textures) if (t !== next) { t.dispose(); textures.delete(k); }
  shared.uDetail.value = next;
  shared.uDetailAmount.value = level ? 0.85 : 0;
}

export function surfaceMaterial({ rim = 0, detailScale = 0.22, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;\nvarying vec3 vBase;\nvarying vec3 vBaseN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vBase = position; vBaseN = abs(normal);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vGlow; varying vec3 vBase; varying vec3 vBaseN;
uniform sampler2D uDetail; uniform float uDetailAmount; uniform vec3 uRim;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if (uDetailAmount > 0.0) {
  vec3 q = vBase * ${detailScale.toFixed(3)};
  vec2 duv = vBaseN.y > 0.7 ? q.xz : vBaseN.x > 0.7 ? q.zy : q.xy;
  diffuseColor.rgb *= 1.0 + (texture2D(uDetail, duv).r - 0.5) * uDetailAmount;
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vColor.rgb * vGlow;
${rim ? `{ float f = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0); totalEmissiveRadiance += uRim * f * f * f * ${rim.toFixed(2)}; }` : ''}`);
  };
  m.customProgramCacheKey = () => `fz-${rim}-${detailScale}`;
  return m;
}
