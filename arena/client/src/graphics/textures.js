// Tamanho das texturas conforme a opção gráfica. As cópias menores ocupam menos memória de vídeo, o que mais pesa no celular.
import { TEXTURES } from './levels.js';
const all = new Map(); let level = TEXTURES[2], queue = Promise.resolve();
const shrink = (img, max) => { const k = max / Math.max(img.width, img.height), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c; };
function put(t, img) { t.image = img; t.dispose(); t.needsUpdate = true; }           // o tamanho na placa é fixo: descarta e envia de novo
function fit(t, e) {
  const want = Math.min(level.max, e.size); if (t.anisotropy !== Math.min(level.aniso, 16)) { t.anisotropy = level.aniso; t.needsUpdate = true; } if (e.at === want) return; e.at = want;
  const use = img => { if (!all.has(t) || e.at !== want) return; put(t, want < e.size ? shrink(img, want) : img); if (e.reload && want < e.size) { e.full = null; img.close?.(); } else e.full = img; };
  if (e.full) use(e.full); else queue = queue.then(() => all.has(t) && e.at === want && e.reload().then(use)).catch(() => { e.at = 0; });
}
/** Passa a controlar o tamanho desta textura. reload devolve a imagem original de novo; com ele, a original sai da memória quando não é usada. */
export function track(t, reload) { const img = t.image, size = Math.max(img.width, img.height); all.set(t, { full: img, size, at: size, reload }); fit(t, all.get(t)); return t; }
export function untrack(t) { all.delete(t); t.dispose(); }
export function setTextures(n) { level = TEXTURES[n]; for (const [t, e] of all) fit(t, e); }
