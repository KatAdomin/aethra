// MENU — o quarto do Kim ao amanhecer, com a câmera respirando devagar.
import { criarCasa } from '../world/casa.js';
import { engine } from '../core/engine.js';
export function menuMundo() {
  const w = criarCasa('manha'); w.espelhoLigado = false;
  return { mundo: w, camera: (t) => { const c = engine.cam, p = innerWidth < innerHeight; c.position.set(3.45 + Math.sin(t * .09) * .16, 4.42 + Math.sin(t * .13) * .03, (p ? 3.2 : 3.35) + Math.sin(t * .07) * .1); c.lookAt((p ? 1.2 : 2.35) + Math.sin(t * .06) * .1, 3.85, 6.9); if (engine.fov !== 58) engine.ajustaFov(58); } };
}
