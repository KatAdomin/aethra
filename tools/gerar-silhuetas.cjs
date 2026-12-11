// tools/gerar-silhuetas.cjs — 4.14: gera js/content/farIslands.js, as silhuetas das ilhas vistas de longe.
// Abre o jogo num navegador sem janela (Playwright + Chromium), monta cada ilha por completo (terreno, vila,
// árvores, castelos…) e fotografa de cima: uma foto com as cores e outra com a altura de cada ponto. Depois
// reduz para uma grade de 8 m e grava tudo como imagens PNG (em base64) dentro de um arquivo .js.
// Só precisa rodar de novo quando o visual de uma ilha mudar. Uso: node tools/gerar-silhuetas.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const IDS = ['alvorecer', 'brumas', 'vulcao', 'almas', 'eldoria', 'mares', 'sahrim', 'nexus'];
const CELL = 8, SUB = 4; // grade final de 8 m; 4 amostras por célula em cada direção (2 m)
const H_MIN = -20, H_STEP = 0.75; // altura gravada em 1 byte: -20 m .. 171 m
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };

// ---------- PNG mínimo (RGB 8 bits, sem perfil de cor: os navegadores leem os bytes exatos)
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function png(w, h, rgb) {
  const stride = w * 3, raw = [];
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const row = rgb.subarray(y * stride, (y + 1) * stride);
    let best = null, bestSum = Infinity;
    for (let f = 0; f < 5; f++) {
      const out = Buffer.alloc(stride + 1); out[0] = f; let sum = 0;
      for (let i = 0; i < stride; i++) {
        const a = i >= 3 ? row[i - 3] : 0, b = prev[i], c = i >= 3 ? prev[i - 3] : 0, x = row[i];
        let p;
        if (f === 0) p = 0; else if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1;
        else { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
        const v = (x - p) & 255; out[i + 1] = v; sum += v < 128 ? v : 256 - v;
      }
      if (sum < bestSum) { bestSum = sum; best = out; }
    }
    raw.push(best); prev = Buffer.from(row);
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(raw), { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.route('http://localhost:8799/**', (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)/, (r) => r.fulfill({ status: 200, body: '' }));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('erro na página:', e.message));
  await page.goto('http://localhost:8799/index.html');
  await page.waitForFunction(() => window.__game && window.__game.ui && !document.getElementById('title').classList.contains('hidden'), null, { timeout: 120000 });
  await page.evaluate(() => { const g = window.__game; g.save.settings.quality = 'alto'; g.save.settings.density = 1; g.save.createSlot(0, 'Cartografo', { skin: 1, hairColor: 1, hairStyle: 0, outfit: 0 }, 'espada_treino'); return g.startSlot(0); });
  await page.waitForFunction(() => window.__game.running, null, { timeout: 60000 });
  const out = {};
  for (const id of IDS) {
    const r = await page.evaluate(async ([id, CELL, SUB]) => {
      const g = window.__game, THREE = await import('/js/lib/three.module.min.js');
      g.progression.level = 99; (g.state.visited ||= []).push('brumas', 'vulcao', 'almas', 'eldoria', 'mares', 'sahrim');
      if (g.world.id !== id) await g.loadRegion(id, null, true);
      g.world.setDensity(1);
      const w = g.world, S = w.SIZE, cells = Math.round(S / CELL), px = cells * SUB, R = g.renderer;
      // só o que é "chão de verdade": sem água, céu, nuvens, pássaros, brilhos e transparências
      const hidden = [];
      const hide = (o) => { if (o && o.visible) { o.visible = false; hidden.push(o); } };
      [w.water, w.sky, w.myBoat, w.fireflies].forEach(hide); (w.clouds || []).forEach(hide); (w.birds || []).forEach(hide);
      w.root.traverse((o) => {
        if (o.isPoints || o.isLine || o.isSprite || o.isLight) return hide(o);
        const m = o.material; if (!m) return;
        const ms = Array.isArray(m) ? m : [m];
        if (ms.some((x) => x.transparent && (x.opacity ?? 1) < 0.85) || ms.some((x) => x.blending === THREE.AdditiveBlending) || ms.some((x) => x.side === THREE.BackSide)) hide(o);
      });
      const cs = new THREE.Scene(); cs.background = new THREE.Color(0, 0, 0);
      const parent = w.root.parent; cs.add(w.root);
      const cam = new THREE.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 1, 2000);
      cam.position.set(0, 800, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      const rt = new THREE.WebGLRenderTarget(px, px, { depthBuffer: true });
      const read = () => { const b = new Uint8Array(px * px * 4); R.readRenderTargetPixels(rt, 0, 0, px, px, b); return b; };
      // 1) cores puras (sem luz)
      const swapped = [];
      w.root.traverse((o) => {
        if (!o.material || Array.isArray(o.material) || o.material.isShaderMaterial) return;
        const m = o.material, b = new THREE.MeshBasicMaterial({ color: m.color ? m.color.clone() : 0xffffff, vertexColors: !!m.vertexColors, map: m.map || null, side: m.side, alphaTest: m.alphaTest || 0 });
        swapped.push([o, m]); o.material = b;
      });
      const oldRT = R.getRenderTarget(), oldClear = R.getClearColor(new THREE.Color()), oldAlpha = R.getClearAlpha();
      R.setClearColor(0x000000, 1);
      R.setRenderTarget(rt); R.clear(); R.render(cs, cam); const col = read();
      for (const [o, m] of swapped) { o.material.dispose(); o.material = m; }
      // 2) altura de cada ponto (o mais alto visto de cima)
      const hm = new THREE.ShaderMaterial({
        vertexShader: 'varying float vY; void main(){ vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n vec4 w = modelMatrix * p; vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'varying float vY; void main(){ float v = clamp((vY + 20.0) / 200.0, 0.0, 1.0) * 65535.0; float hi = floor(v / 256.0); float lo = v - hi * 256.0; gl_FragColor = vec4(hi / 255.0, lo / 255.0, 0.0, 1.0); }',
        side: THREE.DoubleSide,
      });
      // (efeitos com shader próprio — lava, brilhos — ficam de fora: a altura ali é a do terreno embaixo)
      const swapped2 = [], hidden2 = [];
      w.root.traverse((o) => {
        if (!o.material) return;
        if (Array.isArray(o.material) || o.material.isShaderMaterial) { if (o.visible) { o.visible = false; hidden2.push(o); } return; }
        swapped2.push([o, o.material]); o.material = hm;
      });
      R.setRenderTarget(rt); R.clear(); R.render(cs, cam); const hb = read();
      for (const [o, m] of swapped2) o.material = m; for (const o of hidden2) o.visible = true; hm.dispose();
      R.setRenderTarget(oldRT); R.setClearColor(oldClear, oldAlpha); rt.dispose();
      parent.add(w.root); for (const o of hidden) o.visible = true;
      // 3) reduz para a grade de 8 m (vértices nos cantos das células)
      const V = cells + 1, heights = new Float32Array(V * V), colors = new Uint8Array(V * V * 3);
      const pix = (i, j) => (Math.min(px - 1, Math.max(0, j)) * px + Math.min(px - 1, Math.max(0, i))) * 4;
      for (let vj = 0; vj < V; vj++) for (let vi = 0; vi < V; vi++) {
        // vértice (vi, vj): x = -S/2 + vi*CELL; z = -S/2 + vj*CELL. Na foto, a linha 0 é o lado +z.
        const cx = vi * SUB, cy = (cells - vj) * SUB, hs = []; let r = 0, gg = 0, bb = 0, n = 0;
        for (let dy = -SUB / 2; dy < SUB / 2; dy++) for (let dx = -SUB / 2; dx < SUB / 2; dx++) {
          const o = pix(cx + dx, cy + dy), v = (hb[o] * 256 + hb[o + 1]) / 65535 * 200 - 20;
          hs.push(v); r += col[o]; gg += col[o + 1]; bb += col[o + 2]; n++;
        }
        hs.sort((a, b) => a - b);
        heights[vj * V + vi] = hs[Math.floor(hs.length * 0.75)];
        colors[(vj * V + vi) * 3] = Math.round(r / n); colors[(vj * V + vi) * 3 + 1] = Math.round(gg / n); colors[(vj * V + vi) * 3 + 2] = Math.round(bb / n);
      }
      let land = 0, maxH = -99; for (const h of heights) { if (h > 0) land++; if (h > maxH) maxH = h; }
      return { size: S, cells, heights: Array.from(heights), colors: Array.from(colors), land, maxH };
    }, [id, CELL, SUB]);
    const V = r.cells + 1, rgb = Buffer.alloc(V * V * 2 * 3);
    for (let i = 0; i < V * V; i++) {
      rgb[i * 3] = r.colors[i * 3]; rgb[i * 3 + 1] = r.colors[i * 3 + 1]; rgb[i * 3 + 2] = r.colors[i * 3 + 2];
      const q = Math.max(0, Math.min(255, Math.round((r.heights[i] - H_MIN) / H_STEP)));
      rgb[(V * V + i) * 3] = q; rgb[(V * V + i) * 3 + 1] = q; rgb[(V * V + i) * 3 + 2] = q;
    }
    const buf = png(V, V * 2, rgb);
    out[id] = { size: r.size, cells: r.cells, png: buf.toString('base64') };
    console.log(`${id}: ${r.cells}x${r.cells} células, ${r.land} pontos de terra, ponto mais alto ${r.maxH.toFixed(1)} m, PNG ${(buf.length / 1024).toFixed(1)} KB`);
  }
  await browser.close();
  const lines = Object.entries(out).map(([id, o]) => `  ${id}: { size: ${o.size}, cells: ${o.cells}, png: '${o.png}' },`);
  const js = `// content/farIslands.js — 4.14: silhuetas das ilhas vistas de longe (GERADO por tools/gerar-silhuetas.cjs — não editar).
// Cada ilha: uma imagem PNG com a grade de ${CELL} m — metade de cima = cores, metade de baixo = altura
// (cada tom de cinza = ${H_STEP} m, a partir de ${H_MIN} m). O jogo monta uma malha low poly com isso.
export const FAR_CELL = ${CELL}, FAR_H_MIN = ${H_MIN}, FAR_H_STEP = ${H_STEP};
export const FAR_ISLANDS = {
${lines.join('\n')}
};
`;
  fs.writeFileSync(path.join(ROOT, 'js/content/farIslands.js'), js);
  console.log(`js/content/farIslands.js: ${(js.length / 1024).toFixed(1)} KB`);
})().catch((e) => { console.error(e); process.exit(1); });
