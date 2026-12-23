// PEÇAS COMUNS ÀS CENAS — braço do Kim em primeira pessoa e objetos examináveis da casa.
import { THREE, mix, novoMatPersonagem } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { save } from '../core/save.js';
import { audio } from '../core/audio.js';
import { Malha } from '../world/corpo.js';
import { OBJETOS } from '../content/dialogos.js';

// braço visível na câmera. mostrar/esconder com d.anima; pos em coordenadas da câmera
export function braco(w, { lado = 1, manga = 0x211e24, pele = 0xc6a08a, nua = false, machucado = false } = {}) {
  const m = new Malha(4), g = new THREE.Group(), mat = novoMatPersonagem(); m.w = 'hips';
  if (nua) m.tubo([{ p: [0, 0, 420], a: 30, b: 32 }, { p: [0, -4, 200], a: 26, b: 28 }, { p: [0, 0, 18], a: 16, b: 21 }], pele, { n: 8 }); else { m.tubo([{ p: [0, 0, 420], a: 40, b: 44 }, { p: [0, -6, 200], a: 38, b: 40 }, { p: [0, -2, 44], a: 34, b: 35 }, { p: [0, 0, 30], a: 27, b: 28 }], manga, { n: 8, j: .1 }); m.tubo([{ p: [0, 0, 36], a: 25, b: 26 }, { p: [0, 0, 8], a: 22, b: 23 }], manga, { n: 8 }); }
  m.caixa([0, 0, -22], [52, 27, 66], pele, { top: [.9, .92] }); for (let i = 0; i < 4; i++) { const x = -19 + i * 12.8, l = [32, 38, 36, 27][lado > 0 ? 3 - i : i]; m.caixa([x, -2, -54 - l / 2 + 4], [11.5, 20, l], pele, { r: [-.2, 0, 0] }); m.caixa([x, -9 - 2, -54 - l - 8], [11, 17, 26], pele, { r: [-.75, 0, 0] }); } m.caixa([-lado * 32, -6, -32], [17, 19, 46], pele, { r: [-.1, lado * .55, 0] }); m.caixa([-lado * 40, -9, -60], [14, 16, 26], pele, { r: [-.3, lado * .1, 0] });
  if (machucado) for (let i = 0; i < 9; i++) m.caixa([-14 + (i * 37 % 30), -14.6, -8 - (i * 23 % 36)], [3 + i % 3 * 2, 1.4, 9 + i % 4 * 4], i % 3 ? 0x9c4a3c : 0x7d2f29, { r: [0, .4 + (i % 3) * .2, 0] });
  const geo = m.geo(.00173); geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight'); const q = new THREE.Mesh(geo, mat); q.frustumCulled = false; q.receiveShadow = true; g.add(q); g.visible = false; g.mat = mat; w.scene.add(engine.cam); engine.cam.add(g); w.descarte.push(() => { engine.cam.remove(g); geo.dispose(); mat.dispose(); });
  g.luz = () => { if (!w.baker) return; const p = engine.cam.position, [a, l] = w.baker.sonda(p.x, p.y - .2, p.z); mat.userData.u.uAo.value = Math.max(a, .7); mat.userData.u.uBk.value.setRGB(...l.map((v) => Math.max(v, .14))); };
  g.ir = (d, dur, p, r = [0, 0, 0], de) => { g.luz(); g.visible = true; const P = de ? de : [g.position.x, g.position.y, g.position.z], R = [g.rotation.x, g.rotation.y, g.rotation.z]; return d.anima(dur, (k) => { g.position.set(mix(P[0], p[0], k), mix(P[1], p[1], k), mix(P[2], p[2], k)); g.rotation.set(mix(R[0], r[0], k), mix(R[1], r[1], k), mix(R[2], r[2], k)); }); };
  g.por = (p, r = [0, 0, 0]) => { g.position.set(...p); g.rotation.set(...r); g.visible = true; g.luz(); }; g.some = () => { g.visible = false; }; return g;
}
export const olhos = (d, de, ate, s) => d.anima(s, (k) => { engine.lid = mix(de, ate, k); });

// objetos examináveis da casa
export function objetosCasa(d, w, volta) {
  const Q = 3, P = { camaIrmao: [4.0, Q + .5, 7.1, .7], camaKim: [.62, Q + .5, 7.0, .7], guitarra: [.6, Q + .55, 6.03, .35], pc: [4.25, Q + .98, 4.35, .35], posters: [.05, Q + 1.95, 7.2, .5], quadros: [4.45, Q + 1.8, 4.75, .4], armario: [1.0, Q + 1.1, 3.2, .7], estanteQ: [.25, Q + .8, 4.7, .5], mochilaIrmao: [4.2, Q + .4, 5.75, .35], janelaQ: [2.3, Q + 1.45, 8.45, .6], espelho: [6.8, Q + 1.55, 3.72, .3], chuveiro: [5.3, Q + 1.1, 4.7, .5], vaso: [6.4, Q + .5, 5.0, .35], fotos: [7.35, Q + 1.42, .05, .5], plantaC: [10.2, Q + 1, 2.2, .35], sofa: [2.3, .5, 7.4, .8], tv: [2.3, .85, 3.3, .6], estante: [.25, 1.1, 2.7, .6], relogio: [.05, 1.85, 3.2 + .0, .25], sapatos: [6.1, .35, 7.5, .5], casacos: [6.3, 1.25, 7.5, .5], frutas: [10.7, 1.02, 1.6, .3], geladeira: [7.2, 1.2, 1.0, .5], fogao: [9.52, .95, .4, .35], piaCoz: [8.75, .98, .3, .35], cafeteira: [7.5, 1.08, .3, .22], calendario: [6.6, 1.55, 2.35, .3], portaServico: [10.9, 1.05, 4.1, .5], janelaS: [2.2, 1.5, 8.45, .6], mesa: [8.9, .8, 6.1, .6], camaPais: [9.2, Q + .5, 7.6, .7], comodaPais: [10.65, Q + 1, 5.15, .5], janelaP: [9, Q + 1.5, 8.45, .6] };
  for (const k in P) { const [rot, manha, tarde] = OBJETOS[k], txt = volta ? tarde || manha : manha; if (!txt) continue; const [x, y, z, tam] = P[k]; w.interagir({ id: k, pos: [x, y, z], tam, raio: k === 'posters' || k === 'quadros' ? 2.3 : 2, rotulo: rot, ativo: () => !w.ocultos?.has(k), acao: async () => { if (k === 'guitarra') { audio.sfx('guitarra'); await d.espera(.9); } if (k === 'geladeira') audio.sfx('geladeira', P[k]); if (k === 'pc') audio.sfx('tecla', P[k]); if (k === 'portaServico') audio.sfx('trancada', P[k]); if (k === 'frutas') audio.sfx('fruta', P[k]); if (k === 'estante' || k === 'estanteQ') audio.sfx('livro', P[k]); await d.comentar(txt); } }); }
}
export const portaLivre = (d, w, id, antes) => { const o = w.portas[id]; const i = w.interagir({ id: 'porta-' + id, pos: o.meio, tam: .45, raio: 1.9, rotulo: () => o.aberta ? 'Fechar' : 'Abrir', acao: async () => { if (antes && !o.aberta) { const r = await antes(o); if (r === false) return; } o.abrir(!o.aberta); } }); i.segue = (p) => { const L = .44, a = o.g.rotation.y; p.set(o.g.position.x + Math.cos(a) * L * 1.5, o.meio[1], o.g.position.z - Math.sin(a) * L * 1.5); }; return i; };
// som ambiente da casa muda conforme o cômodo
export function somCasa(w, { noite = false } = {}) { audio.ambiente({ sala: .7, vento: .2, passaros: noite ? 0 : .5, geladeira: 0, relogio: .4, grilos: noite ? .6 : 0 }); w.up.push(() => { const p = engine.cam.position, em = p.y < 2.6; audio.nivel('geladeira', em && p.x > 6.4 ? Math.max(0, Math.round((1 - Math.hypot(p.x - 6.9, p.z - 1) / 7) * 5) / 5) : 0); audio.nivel('relogio', em && p.x < 6.6 ? 1 : .15); }); }
export { save };
