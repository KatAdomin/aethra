// O KIM VIAJANTE — Kim em cima do skate, com a guitarra na frente (tocando) ou nas costas, e a bolsa nas costas.
import { THREE } from '../core/kit.js';
import * as F from './moveis.js';
import { criarKim } from './pessoas.js';
import { criarBolsa } from './gatos.js';
export function rodasSkate(w, g) { const R = []; for (const z of [-.21, .21]) for (const s of [-1, 1]) { const r = w.movel([0, 0, 0], (b) => { b.cyl(0, 0, 0, .033, .033, .044, 8, 0xd8d0be, { axis: 'x' }); b.box(.005, -.004, .02, .046, .008, .008, 0x6e675c); }, { sombra: false }); r.position.set(s * .1 - .022, .035, z); g.add(r); R.push(r); } return (d) => R.forEach((r) => { r.rotation.x += d / .033; }); }
// grupo na origem, frente +z: mover o.g move tudo. o.tocar(true) põe a guitarra na frente; false, nas costas não cabe com a bolsa, então some
export function criarViajante(w, { gatos = 0, tocando = true } = {}) {
  const g = new THREE.Group(); w.scene.add(g); const sk = w.movel([0, 0, 0], F.skate); g.add(sk); const gira = rodasSkate(w, sk), kim = criarKim(); w.pers.push(kim); kim.fantasma = true; g.add(kim.root); const guit = w.movel([0, 0, 0], F.guitarra), alca = w.movel([0, 0, 0], (b) => b.tubo([[-.13, -.17, .12], [-.17, -.05, .02], [-.08, .1, -.09], [.05, .165, -.03], [.12, .1, .1], [.2, -.03, .16]], .012, 0x2b2422, 4)); kim.prender(guit, 'chest', [-.27, -.3, .185], [.06, -.08, -1.2]); kim.prender(alca, 'chest'); const bolsa = criarBolsa(w, { gatos }).vestir(kim);
  kim.por('skate', { guitarra: tocando ? guit : null, k: 12 }); const o = { g, kim, sk, guit, alca, bolsa, gira, vel: 0, anda: true, luz: (min = .06) => { const p = g.position; for (const q of [sk, guit, alca]) w.clarear(q, p.x, p.y + 1, p.z, min); bolsa.luz(p.x, p.y + 1, p.z, min); w.iluminar(kim); return o; } }; o.luz(); return o;
}
