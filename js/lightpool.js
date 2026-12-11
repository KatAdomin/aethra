// lightpool.js — 4.14: a cena tem sempre o MESMO número de luzes pontuais.
// Cada região cria as suas lâmpadas, tochas, cristais e lava. Se a quantidade de luzes da cena mudasse ao trocar
// de região no meio do mar (sem tela de carregamento), o navegador teria de recompilar todos os materiais de uma
// vez e o jogo travaria por um instante. Então as luzes da região ficam "desligadas" na cena e servem só de
// referência: a cada quadro, as mais próximas da câmera emprestam cor, força, alcance e posição a este conjunto
// fixo de luzes. O código das regiões continua animando as suas luzes normalmente.
import * as THREE from './lib/three.module.min.js';

export class LightPool {
  constructor(scene, n = 8) {
    this.lights = []; this.sources = []; this._tmp = [];
    for (let i = 0; i < n; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 1, 1.5); l.name = 'luz-' + i; l.castShadow = false;
      scene.add(l); this.lights.push(l);
    }
  }
  // Depois de montar uma região: as luzes pontuais dela saem da conta da cena (viram referência)
  adopt(root) {
    const list = [];
    root.traverse((o) => { if (o.isPointLight && !o.userData.pooled) { o.userData.pooled = true; o.visible = false; list.push(o); } });
    return list;
  }
  setSources(list) { this.sources = list || []; }
  update(camPos) {
    const L = this.lights, S = this.sources, sel = this._tmp; sel.length = 0;
    for (const s of S) {
      if (!(s.intensity > 0.01) || !s.parent) continue;
      const e = s.matrixWorld.elements, d = Math.hypot(e[12] - camPos.x, e[13] - camPos.y, e[14] - camPos.z);
      sel.push([d - (s.distance || 60), s]);
    }
    if (sel.length > L.length) sel.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < L.length; i++) {
      const l = L[i], s = sel[i]?.[1];
      if (!s) { l.intensity = 0; continue; }
      const e = s.matrixWorld.elements;
      l.position.set(e[12], e[13], e[14]);
      l.color.copy(s.color); l.intensity = s.intensity; l.distance = s.distance; l.decay = s.decay;
    }
  }
}
