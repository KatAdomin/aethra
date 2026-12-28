// Níveis gráficos. Cada campo é usado de verdade por Renderer, ArenaView ou Particles.
export const PRESETS = {
  verylow: { renderScale: 0.6, shadows: 0, drawDistance: 70, particles: 0.2, post: 0, textures: 0, density: 0 },
  low: { renderScale: 0.75, shadows: 1, drawDistance: 95, particles: 0.45, post: 0, textures: 1, density: 1 },
  medium: { renderScale: 1, shadows: 2, drawDistance: 130, particles: 0.7, post: 1, textures: 2, density: 2 },
  high: { renderScale: 1.25, shadows: 3, drawDistance: 180, particles: 1, post: 2, textures: 3, density: 3 },
  veryhigh: { renderScale: 1.5, shadows: 4, drawDistance: 240, particles: 1.4, post: 2, textures: 3, density: 3 },
};
export const PRESET_NAMES = { verylow: 'Muito baixo', low: 'Baixo', medium: 'Médio', high: 'Alto', veryhigh: 'Muito alto', custom: 'Personalizado' };

/** Palpite inicial conforme o aparelho. O jogador pode trocar quando quiser. */
export function guessPreset(isTouch) {
  const mem = navigator.deviceMemory || (isTouch ? 4 : 8), cores = navigator.hardwareConcurrency || 4;
  if (isTouch) return mem <= 3 || cores <= 4 ? 'low' : 'medium';
  return mem >= 8 && cores >= 8 ? 'high' : 'medium';
}

/** Resolução dinâmica: reduz quando o quadro demora, recupera devagar quando sobra tempo. */
export class AutoResolution {
  constructor() { this.reset(); }
  reset() { this.factor = 1; this.sum = 0; this.n = 0; this.good = 0; this.warm = 0; }
  /** Devolve true quando `factor` mudou. */
  sample(dt, targetFps) {
    if (dt > 0.25) return false;                    // aba voltando do fundo não conta
    this.warm += dt;
    if (this.warm < 2) return false;                // ignora o tranco do começo
    this.sum += dt; this.n++;
    if (this.sum < 1) return false;
    const fps = this.n / this.sum; this.sum = 0; this.n = 0;
    const old = this.factor;
    if (fps < targetFps * 0.85) { this.factor = Math.max(0.5, this.factor - 0.1); this.good = 0; }
    else if (fps > targetFps * 0.96 && ++this.good >= 5) { this.factor = Math.min(1, this.factor + 0.05); this.good = 0; }
    return old !== this.factor;
  }
}
