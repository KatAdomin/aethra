// Textura de mesa de madeira feita na hora, num canvas: tábuas com veios, emendas e nós.
// Repete sem emenda visível nas duas direções. Devolve uma URL blob: (funciona também no artefato).
export const WOOD_TILE = 1100;   // tamanho de um bloco da textura, em pixels do mapa

let cached = null;

export function woodTexture() {
  if (!cached) cached = make().catch(() => null);
  return cached;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ruído suave que se repete a cada "period" na horizontal
function makeNoise(seed, period) {
  const r = rng(seed);
  const N = 256, table = new Float32Array(N * N);
  for (let i = 0; i < table.length; i++) table[i] = r();
  const at = (x, y) => table[((y % N + N) % N) * N + ((x % period + period) % period)];
  const fade = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = fade(x - xi), yf = fade(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

async function make() {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(S, S);
  const px = img.data;
  const r = rng(7);
  const planks = 5, ph = S / planks;
  const nGrainX = 16;                      // períodos do ruído ao longo da tábua
  const noise = makeNoise(11, nGrainX);
  const fine = makeNoise(23, 256);

  // cada tábua: tom próprio e emendas em posições diferentes
  const info = Array.from({ length: planks }, () => ({
    tone: 0.82 + r() * 0.3,
    hue: r() * 0.12 - 0.06,
    phase: r() * 100,
    joint: Math.floor(r() * S),
    knots: Array.from({ length: r() < 0.7 ? 1 : 0 }, () => ({ x: r() * S, y: 0.25 + r() * 0.5, rad: 14 + r() * 16 })),
  }));

  for (let y = 0; y < S; y++) {
    const pi = Math.floor(y / ph), p = info[pi];
    const yIn = (y - pi * ph) / ph;
    for (let x = 0; x < S; x++) {
      const u = x / S * nGrainX;
      // veios: faixas onduladas ao longo da tábua
      let w = noise(u, yIn * 6 + p.phase) * 2.2 + noise(u * 2, yIn * 14 + p.phase) * 0.7;
      let ring = yIn * 13 + w * 1.05;        // veio reto e comprido, sem redemoinhos
      for (const k of p.knots) {        // nós deformam os veios em volta
        const dx = (x - k.x + S * 1.5) % S - S / 2, dy = (yIn - k.y) * ph;
        const dist = Math.hypot(dx * 0.5, dy);
        if (dist < k.rad * 4) ring += (k.rad * 4 - dist) / (k.rad * 1.2) * Math.sin(Math.atan2(dy, dx) * 2);
        if (dist < k.rad) ring += (k.rad - dist) * 0.5;
      }
      const band = 0.5 + 0.5 * Math.sin(ring * Math.PI);
      const fiber = fine(x * 0.5, y * 0.06) * 0.5 + fine(x * 3, y * 0.4) * 0.25;
      let v = (0.66 + band * 0.17 + fiber * 0.2) * p.tone;
      // emenda (topo das tábuas) e frestas entre tábuas
      const jd = Math.abs(((x - p.joint) % S + S) % S);
      if (jd < 2 || jd > S - 1) v *= 0.35;
      const edge = Math.min(y - pi * ph, (pi + 1) * ph - 1 - y);
      if (edge < 2) v *= 0.3 + edge * 0.15;
      else if (edge < 6) v *= 0.82 + edge * 0.03;
      const i = (y * S + x) * 4;
      px[i] = Math.min(255, 150 * v * (1 + p.hue));
      px[i + 1] = Math.min(255, 98 * v);
      px[i + 2] = Math.min(255, 58 * v * (1 - p.hue));
      px[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.88));
  return blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/jpeg', 0.88);
}
