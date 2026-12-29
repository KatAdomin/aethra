// Opções gráficas: o que existe, os nomes na tela e o que cada predefinição liga. Sem three.js, para dar para testar no Node.
// Cada opção é um número (posição em `values`); `scale` é a fração da resolução da tela.
export const OPTIONS = {
  shadows: { label: 'Sombras', values: ['Desligadas', 'Baixas', 'Médias', 'Altas'] },
  distance: { label: 'Distância de renderização', values: ['Curta', 'Média', 'Longa'] },
  textures: { label: 'Texturas', values: ['Baixas', 'Médias', 'Altas'] },
  particles: { label: 'Densidade de partículas', values: ['Baixa', 'Média', 'Alta'] },
  post: { label: 'Pós-processamento', values: ['Desligado', 'Brilho', 'Brilho e cor'] },
  lights: { label: 'Iluminação', values: ['Simples', 'Com contraluz', 'Golpes iluminam'] },
  reflections: { label: 'Reflexos', values: ['Desligados', 'Do cenário', 'Chão em tempo real'] },
  cast: { label: 'Personagens', values: ['Econômicos', 'Completos'] },
  aa: { label: 'Suavização de bordas', values: ['Desligada', 'Leve (FXAA)', 'MSAA 2×', 'MSAA 4×'] },
};
export const OPTION_IDS = Object.keys(OPTIONS);
/** px: pontos desenhados por ponto da interface. Vira `scale` conforme a tela do aparelho. */
export const PRESETS = {
  verylow: { label: 'Muito baixo', px: 0.8, shadows: 0, distance: 0, textures: 0, particles: 0, post: 0, lights: 0, reflections: 0, cast: 0, aa: 0 },
  low: { label: 'Baixo', px: 1, shadows: 1, distance: 1, textures: 0, particles: 1, post: 0, lights: 1, reflections: 0, cast: 0, aa: 0 },
  medium: { label: 'Médio', px: 1.5, shadows: 2, distance: 2, textures: 1, particles: 2, post: 0, lights: 1, reflections: 0, cast: 1, aa: 2 },
  high: { label: 'Alto', px: 2, shadows: 2, distance: 2, textures: 2, particles: 2, post: 1, lights: 2, reflections: 1, cast: 1, aa: 3 },
  ultra: { label: 'Muito alto', px: 3, shadows: 3, distance: 2, textures: 2, particles: 2, post: 2, lights: 2, reflections: 2, cast: 1, aa: 3 },
};
export const PRESET_IDS = Object.keys(PRESETS), MIN_SCALE = 0.25;

/** O que cada nível significa na prática. */
export const SHADOWS = [null, { size: 1024, reach: 20, soft: false }, { size: 2048, reach: 26, soft: true }, { size: 4096, reach: 38, soft: true }];
/** Fração da névoa do mapa e até onde a câmera enxerga, em metros. O menor alcance ainda cobre o centro inteiro visto de qualquer entrada. */
export const DISTANCE = [{ near: 55, far: 125 }, { near: 75, far: 190 }, null];
export const TEXTURES = [{ max: 512, aniso: 1 }, { max: 1024, aniso: 4 }, { max: 4096, aniso: 16 }];
export const DENSITY = [0.35, 0.65, 1];
/** Limite de quadros por segundo; 0 = o que a tela aguentar. Menos quadros gastam menos bateria e esquentam menos. */
export const CAPS = [0, 60, 45, 30];

const step = v => Math.round(v * 20) / 20;
export const scaleFor = (px, dpr) => Math.min(1, Math.max(MIN_SCALE, step(px / dpr)));
/** Valores completos de uma predefinição neste aparelho. */
export function fromPreset(id, dpr = 1) { const p = PRESETS[id], g = { preset: id, scale: scaleFor(p.px, dpr) }; for (const k of OPTION_IDS) g[k] = p[k]; return g; }
/** Conserta o que veio do armazenamento. quality: opção antiga (0 leve, 1 média, 2 alta), usada só na primeira vez. */
export function fixGraphics(g, { dpr = 1, touch = false, quality } = {}) {
  const first = PRESETS[g?.preset] ? g.preset : ['verylow', 'medium', 'high'][quality] || (touch ? 'medium' : 'high'), base = fromPreset(first, dpr), out = { ...base, auto: g?.auto ?? true, fps: !!g?.fps, cap: CAPS.includes(g?.cap) ? g.cap : 0 };
  if (g?.preset !== 'custom') return out;
  for (const k of OPTION_IDS) if (Number.isInteger(g[k]) && g[k] >= 0 && g[k] < OPTIONS[k].values.length) out[k] = g[k];
  if (g.scale >= MIN_SCALE && g.scale <= 1) out.scale = step(g.scale); out.preset = 'custom'; return out;
}
/** Predefinição que corresponde aos valores atuais, ou 'custom'. */
export const matchPreset = (g, dpr) => PRESET_IDS.find(id => { const p = fromPreset(id, dpr); return p.scale === g.scale && OPTION_IDS.every(k => p[k] === g[k]); }) || 'custom';

/** Resolução automática: baixa um degrau quando os quadros atrasam e tenta subir depois de um tempo folgado.
 *  Se baixar não ajuda, o limite não é a placa de vídeo (o modo de pouca energia trava em 30 quadros): devolve a resolução e espera. */
export class AutoScale {
  constructor() { this.k = 1; this.reset(); }
  reset() { this.sum = this.n = this.good = this.slow = this.rest = 0; this.wait = 8; this.from = null; this.tried = false; }
  set(k) { k = Math.round(Math.min(1, Math.max(0.5, k)) * 10) / 10; const was = this.k; this.k = k; return was !== k; }
  /** dt em segundos; cap: limite de quadros escolhido (0 = nenhum). true quando o fator mudou. */
  tick(dt, cap = 0) {
    if (dt > 1) { this.sum = this.n = 0; return false; }               // aba escondida ou carregamento: não conta
    this.sum += dt; this.n++; if (this.sum < 1) return false; const fps = this.n / this.sum; this.sum = this.n = 0;
    if (this.rest > 0) { this.rest--; return false; }
    const part = cap ? Math.min(1, cap / 60) : 1;                      // com limite, o alvo é o limite
    if (fps < 45 * part) {
      this.good = 0; if (++this.slow < 2) return false; const f = this.from ||= { k: this.k, fps, steps: 0 };
      if (f.steps >= 2 && fps < f.fps * 1.1) { this.from = null; this.slow = 0; this.rest = 60; return this.set(f.k); }
      if (this.k <= 0.5) return false; if (this.tried) { this.wait = Math.min(120, this.wait * 3); this.tried = false; } f.steps++; this.slow = 0; return this.set(this.k - (fps < 30 * part ? 0.2 : 0.1));
    }
    this.slow = 0; this.from = null; if (fps < 56 * part) { this.good = 0; return false; }
    if (this.k < 1 && ++this.good >= this.wait) { this.good = 0; this.tried = true; return this.set(this.k + 0.1); } return false;
  }
}
