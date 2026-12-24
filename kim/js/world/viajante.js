// O KIM VIAJANTE — Kim em cima do skate, com a bolsa nas costas e a guitarra na frente (tocando) ou presa do lado da bolsa.
import { THREE } from '../core/kit.js';
import * as F from './moveis.js';
import { criarKim } from './pessoas.js';
import { BOLSA, criarBolsa } from './gatos.js';
const LADO = BOLSA.w / 2 + .08; // onde a guitarra fica, medido do meio da bolsa
export function rodasSkate(w, g) { const R = []; for (const z of [-.21, .21]) for (const s of [-1, 1]) { const r = w.movel([0, 0, 0], (b) => { b.cyl(0, 0, 0, .033, .033, .044, 8, 0xd8d0be, { axis: 'x' }); b.box(.005, -.004, .02, .046, .008, .008, 0x6e675c); }, { sombra: false }); r.position.set(s * .1 - .022, .035, z); g.add(r); R.push(r); } return (d) => R.forEach((r) => { r.rotation.x += d / .033; }); }
// grupo na origem, frente +z: mover o.g move tudo. o.tocar(true) põe a guitarra na frente; false, em pé do lado da bolsa
export function criarViajante(w, { gatos = 0, tocando = true } = {}) {
  const g = new THREE.Group(); w.scene.add(g); const sk = w.movel([0, 0, 0], F.skate); g.add(sk); const gira = rodasSkate(w, sk), kim = criarKim(); w.pers.push(kim); kim.fantasma = true; g.add(kim.root); const guit = w.movel([0, 0, 0], F.guitarra), alca = w.movel([0, 0, 0], (b) => b.tubo([[-.13, -.17, .12], [-.17, -.05, .02], [-.08, .1, -.09], [.05, .165, -.03], [.12, .1, .1], [.2, -.03, .16]], .012, 0x2b2422, 4)); kim.prender(alca, 'chest'); const bolsa = criarBolsa(w, { gatos }).vestir(kim), presa = w.movel([0, 0, 0], (b) => { for (const y of [.07, .3]) b.box(LADO, y, .045, .075, .022, y > .2 ? .06 : .31, 0x2b2622); }, { sombra: false }); bolsa.g.add(presa);
  const tocar = (q) => { alca.visible = q; presa.visible = !q; if (q) kim.prender(guit, 'chest', [-.27, -.3, .185], [.06, -.08, -1.2]); else { bolsa.g.add(guit); guit.position.set(LADO, -.13, .045); guit.rotation.set(0, Math.PI / 2 * Math.sign(LADO), 0); } kim.por('skate', { guitarra: q ? guit : null, k: 12 }); }; tocar(tocando);
  const o = { tocar, g, kim, sk, guit, alca, bolsa, gira, vel: 0, anda: true, luz: (min = .06) => { const p = g.position; for (const q of [sk, guit, alca, presa]) w.clarear(q, p.x, p.y + 1, p.z, min); bolsa.luz(p.x, p.y + 1, p.z, min); w.iluminar(kim); return o; } }; o.luz(); return o;
}

// Kim a pé, visto de fora: bolsa nas costas, guitarra de um lado dela e o skate do outro. Quem anda é o kim.root (use seguir ou andarPara).
// naMao(true) = skate na mão direita, para a corrida
export function criarAPe(w, { gatos = 0 } = {}) {
  const kim = criarKim(), guit = w.movel([0, 0, 0], F.guitarra), sk = w.movel([0, 0, 0], F.skate), S = { sombra: false }; rodasSkate(w, sk); w.personagem(kim, 0, 0, 0); kim.fantasma = true; const bolsa = criarBolsa(w, { gatos }).vestir(kim), tiras = w.movel([0, 0, 0], (b) => { for (const s of [-1, 1]) for (const y of [.07, .3]) b.box(s * LADO, y, .045, .075, .022, y > .2 ? .06 : .31, 0x2b2622); }, S); bolsa.g.add(tiras, guit); guit.position.set(LADO, -.13, .045); guit.rotation.set(0, Math.PI / 2, 0);
  const naMao = (q) => { if (q) kim.prender(sk, 'fR', [-.05, -.26, .02], [1.45, .15, 1.5]); else { bolsa.g.add(sk); sk.position.set(-LADO - .06, .17, .045); sk.rotation.set(Math.PI / 2, Math.PI / 2, 0, 'ZYX'); } }; naMao(false);
  // só os olhos de fora, com a bolsa tremendo: quando os gatos estão assustados
  const o = { kim, bolsa, guit, sk, naMao, medo: 0, aba: 0, mostra: (on) => { kim.root.visible = on; return o; }, em: (x, y, z, ry = 0) => { kim.root.position.set(x, y, z); kim.root.rotation.y = ry; kim._ant = null; kim.vr = 0; kim.vel = 0; kim.cam = null; return o; }, luz: (min = .06) => { const p = kim.root.position; for (const q of [guit, sk, tiras]) w.clarear(q, p.x, p.y + 1, p.z, min); bolsa.luz(p.x, p.y + 1, p.z, min); w.iluminar(kim); return o; } }; let t = 0;
  w.up.push((dt) => { if (!kim.root.visible) return; t += dt; const k = o.medo; bolsa.abre(o.aba); bolsa.g.rotation.z = Math.sin(t * 34) * .03 * k; bolsa.g.position.x = Math.sin(t * 41) * .006 * k; for (const [i, b] of bolsa.bichos.entries()) if (b.G.visible) { b.G.position.x += Math.sin(t * 47 + i * 2) * .006 * k; b.G.position.y += Math.sin(t * 39 + i) * .004 * k; } }); o.luz(); return o;
}
