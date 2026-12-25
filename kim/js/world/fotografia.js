// A CABINE DE FOTOS POR DENTRO — monta um cantinho com os próprios personagens, posa todo mundo e tira três fotos de verdade.
// O resultado é uma tira (imagem) que fica guardada no salvamento, para poder ser vista sempre.
import { THREE, cor } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { Mundo } from '../core/world.js';
import { save } from '../core/save.js';
import { criarKim, criarMae } from './pessoas.js';
import { Gato } from './gatos.js';
import { Cachorro } from './cachorro.js';
const LUT = Uint8Array.from({ length: 256 }, (_, i) => 255 * Math.min(1, (i / 255 * 1.12) ** (1 / 2.25) * 1.02)), PI = Math.PI, L = 300, A = 264, v = (x, y, z) => new THREE.Vector3(x, y, z);
export function estudio(pose, gatos) {
  const w = new Mundo(31), b = w.b; w.ambiente({ ceu: 0xe6dccb, chao: 0xa38b74, forca: 1.9 }); w.sol({ dir: [-.25, .7, 1], cor: 0xffeed2, forca: 1.7, tam: 2.2, longe: 9, alvo: [0, 1, 0] }); w.bakeOpt = { raio: 1, piso: .35, alcance: 5 };
  for (let i = 0; i < 26; i++) b.box(-1.5 + i * .12, 0, -.52 - (i & 1) * .05, .1, 2.6, .05, i & 1 ? 0xa2513b : 0xb45c42, { sub: .6, j: .04 }); b.box(0, .36, .02, 2, .06, .5, 0x6a4a38); b.box(0, 0, -.1, 3, .02, 2, 0x5a4a42); w.fechar();
  const kim = criarKim(), mae = criarMae(); for (const p of [kim, mae]) p.fantasma = true; w.personagem(kim, -.27, 0, 0, .1); w.personagem(mae, .27, 0, -.05, -.12); const G = Array.from({ length: gatos }, (_, i) => new Gato(w, { filhote: i === 1 }).realce(1.7)), C = new Cachorro(w); if (save.sabe('agasalho')) C.manta.visible = true;
  const S = { sombra: false }, solto = (fn) => w.movel([0, 0, 0], fn, S);
  // sinal de paz: dois dedos abertos na mão que já está levantada; careta: língua de fora
  const v2 = solto((q) => { for (const s of [-1, 1]) q.box(s * .017, 0, 0, .017, .085, .018, 0xe0b490, { rz: s * -.24, occ: false }); }); kim.prender(v2, 'fR', [0, -.27, 0], [PI, 0, 0]); v2.visible = false;
  const lin = solto((q) => { q.box(0, -.03, 0, .032, .04, .014, 0xc4645f, { top: [1, 1], occ: false }); }); kim.o.head.add(lin); lin.visible = false; w.lin = lin;
  const cam = new THREE.PerspectiveCamera(31.5, L / A, .05, 20); cam.position.set(0, 1.12, 2.2); const mira = v(0, .99, 0), roda = (t) => { for (let i = 0; i < t * 30; i++) w.atualizar(1 / 30, cam); };
  const sentado = (h) => ({ h, inc: .02, k: 99 }), cena = (n) => {
    kim.por('sentado', sentado(.42)); mae.por('sentado', sentado(.42)); kim.olhar(v(0, 1.12, 2.4)); mae.olhar(v(0, 1.12, 2.4)); v2.visible = lin.visible = false; kim.gesto(null); kim.root.rotation.z = 0; const [g0, g1] = G;
    if (n === 0) { kim.humor(.35); mae.humor(.3); C.em(.62, .04, .72, -2.4).por('pe').olhar(null); g0.em(.02, .72, .24, .1).por('senta').olhar(v(1, .9, 1.4)); g1?.em(-.52, .72, .22, .5).por('pe').olhar(v(-.2, 1, 2)); }
    if (n === 1) { kim.humor(.6); mae.humor(.6); kim.riso = 1; mae.riso = .6; mae.olhar(v(-.1, .8, .8)); C.em(.1, .3, .42, .3).por('pe').olhar(v(.3, 1.2, 3)); C.lingua = 1; C.feliz = 1; g0.em(-.6, .74, .12, .7).por('senta').olhar(() => C.posCabeca()); g1?.em(.62, .8, .1, -.8).por('senta').olhar(() => C.posCabeca()); }
    if (n === 2) { kim.humor(.7); mae.humor(.7); kim.olhar(v(.05, 1.15, 2.4)); C.em(.02, .22, .2, .02).por('senta').olhar(v(0, 1.05, 3)); C.lingua = 1; g0.em(-.56, .74, .2, .35).por('senta').olhar(v(0, 1.1, 2.4)); g1?.em(.56, .74, .2, -.35).por('senta').olhar(v(0, 1.1, 2.4)); }
    for (const g of G) g.luz(); C.luz(); if (pose === 1) kim.por('sentado', { ...sentado(.42), maoR: () => ({ p: [-.17, 1.0, .33], polo: [-.7, -1, -.1] }) }); if (pose === 2) { const e = (s) => () => ({ p: [s * .15, 1.2 + (n === 1 ? .05 : 0), .1], polo: [s, -.5, .1] }); kim.por('sentado', { ...sentado(.42), maoL: e(1), maoR: e(-1) }); kim.root.rotation.z = [0, .08, -.06][n]; }
    roda(.8); if (pose === 1) v2.visible = true; if (pose === 2) { lin.visible = true; if (!lin.userData.ok) { lin.userData.ok = 1; w.scene.updateMatrixWorld(true); const c = new THREE.Box3().setFromObject(kim.boca).getCenter(v(0, 0, 0)); kim.o.head.worldToLocal(c); lin.position.copy(c); lin.position.z += .012; } } kim.pisca = mae.pisca = C.pisca = 2; roda(.04);
  };
  return { w, cam, mira, cena };
}
// pose: 0 normal, 1 paz, 2 careta. Devolve a imagem da tira
export function revelar(pose = save.sabe('pose') || 0, gatos = save.dados.rumo === 'voltar' ? 1 : 2) {
  const E = estudio(pose, gatos), { w, cam, mira } = E, R = engine.r, rt = new THREE.WebGLRenderTarget(L * 2, A * 2, { type: THREE.UnsignedByteType }), px = new Uint8Array(L * A * 16), M = 16, tela = document.createElement('canvas'), k = tela.getContext('2d'); tela.width = L + M * 2; tela.height = (A + M) * 3 + M + 26; k.fillStyle = '#f1ead9'; k.fillRect(0, 0, tela.width, tela.height);
  const q = document.createElement('canvas'); q.width = L * 2; q.height = A * 2; const kq = q.getContext('2d'); w.sombraRes(1024); cam.lookAt(mira); R.setClearColor(cor(0x6a3a2c) && 0x6a3a2c, 1);
  for (let n = 0; n < 3; n++) { E.cena(n); w.scene.updateMatrixWorld(true); R.setRenderTarget(rt); R.render(w.scene, cam); R.readRenderTargetPixels(rt, 0, 0, L * 2, A * 2, px); const I = kq.createImageData(L * 2, A * 2); for (let y = 0; y < A * 2; y++) for (let x = 0; x < L * 2; x++) { const a = ((A * 2 - 1 - y) * L * 2 + x) * 4, o = (y * L * 2 + x) * 4, d = Math.hypot(x / L - 1, y / A - 1), vi = 1 - .3 * d * d, r = LUT[px[a]], g = LUT[px[a + 1]], c = LUT[px[a + 2]], m = (r + g + c) / 3; I.data[o] = (r * .72 + m * .28) * 1.06 * vi + 12; I.data[o + 1] = (g * .72 + m * .28) * vi + 7; I.data[o + 2] = (c * .72 + m * .28) * .86 * vi + 4; I.data[o + 3] = 255; } kq.putImageData(I, 0, 0); k.drawImage(q, M, M + n * (A + M), L, A); }
  R.setRenderTarget(null); R.setClearColor(0, 1); rt.dispose(); w.descartar(); return tela.toDataURL('image/jpeg', .84);
}
// a foto faz parte do que se carrega: se ainda não existe imagem (entrou direto numa cena mais adiante), revela agora
export const garantirFoto = () => { if (!save.sabe('foto')) save.lembra('foto', revelar()); return save.sabe('foto'); };
