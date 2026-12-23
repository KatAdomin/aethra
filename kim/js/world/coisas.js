// COISAS DO TERCEIRO DIA — o que a mãe pediu, a sacola, a televisão ligada, o carro dos pais e o que aparece na discussão.
import { THREE, textura, placa, rng } from '../core/kit.js';
import { carro, caminhao } from './externo.js';
const Q = 3;
// o que falta juntar no quarto: id, nome na tela, posição e o objeto
export const ITENS = [
  { id: 'blusa', rotulo: 'Pegar a blusa', p: [8.45, Q, 4.95], ry: .5, f: (b) => { b.box(0, .01, 0, .36, .05, .3, 0xb98a8a, { top: [.92, .9], occ: false }); b.box(0, .06, -.02, .3, .04, .22, 0xc59a98, { top: [.9, .86], occ: false }); b.box(0, .1, .06, .1, .012, .05, 0xe0d2cc, { occ: false }); } },
  { id: 'calca', rotulo: 'Pegar a calça', p: [9.62, Q + .56, 6.72], ry: -.4, f: (b) => { b.box(0, 0, 0, .3, .055, .38, 0x4a5a72, { top: [.95, .95], occ: false }); b.box(.01, .055, .01, .28, .045, .34, 0x53647d, { top: [.94, .93], occ: false }); } },
  { id: 'sapatos', rotulo: 'Pegar os sapatos', p: [10.3, Q, 4.1], ry: 2.2, f: (b) => { for (const s of [-1, 1]) b.at(s * .06, 0, s * .03, s * .12, () => { b.box(0, .0, .05, .075, .03, .17, 0x6e2f2f, { top: [.8, .9], occ: false }); b.box(0, .02, -.05, .07, .06, .09, 0x6e2f2f, { top: [.9, .7], occ: false }); b.box(0, 0, -.085, .025, .055, .025, 0x3a1e1e, { occ: false }); }); } },
  { id: 'bolsa', rotulo: 'Pegar a bolsa', p: [8.95, Q, 5.7], ry: .9, f: (b) => { b.box(0, 0, 0, .32, .22, .13, 0x8a5b43, { top: [.8, .7], occ: false }); b.box(0, .13, .055, .3, .1, .03, 0x7a4e38, { occ: false }); b.box(0, .16, .075, .04, .03, .01, 0xc9a94c, { occ: false }); b.tubo([[-.12, .2, 0], [-.08, .34, 0], [.08, .34, 0], [.12, .2, 0]], .01, 0x6e4632, 5); } },
  { id: 'escovaCabelo', rotulo: 'Pegar a escova de cabelo', p: [10.62, Q + .86, 5.25], ry: 1.3, f: (b) => { b.box(0, .005, .06, .06, .025, .1, 0x9a4f5a, { top: [.8, .8], occ: false }); b.box(0, -.012, .06, .045, .02, .08, 0x2a2528, { occ: false }); b.box(0, .008, -.06, .022, .018, .14, 0x9a4f5a, { occ: false }); } },
  { id: 'caixinha', rotulo: 'Pegar a caixinha', p: [7.76, Q + .56, 8.16], ry: .2, f: (b) => { b.box(0, 0, 0, .17, .075, .12, 0x4a6a6a, { occ: false }); b.box(0, .075, 0, .176, .025, .126, 0x557878, { top: [.94, .9], occ: false }); b.box(0, .055, .063, .03, .03, .008, 0xc9a94c, { occ: false }); } },
];
export const criarItens = (w) => ITENS.map((i) => ({ ...i, g: w.movel(i.p, i.f, { ry: i.ry, seed: i.id.length }) }));

// sacola de pano. cheia(0..1) abre e estufa conforme as coisas entram
export function criarSacola(w) {
  const g = new THREE.Group(), c = 0xb7a27c, corpo = w.movel([0, 0, 0], (b) => { b.box(0, 0, 0, .3, .3, .14, c, { top: [1.06, 1.2], occ: false, sub: .1, j: .07, skip: 't' }); b.box(0, .29, .078, .31, .02, .012, 0x9a8662, { occ: false }); b.box(0, .29, -.078, .31, .02, .012, 0x9a8662, { occ: false }); b.box(0, .02, 0, .28, .01, .12, 0x6e6046, { occ: false }); b.box(0, .12, .078, .12, .07, .004, 0x7d5148, { occ: false }); }), alca = w.movel([0, 0, 0], (b) => { for (const s of [-1, 1]) b.tubo([[-.08, .29, s * .076], [-.06, .42, s * .03], [0, .455, 0], [.06, .42, s * .03], [.08, .29, s * .076]], .008, 0x9a8662, 5); }), dentro = w.movel([0, 0, 0], (b) => { b.box(-.06, 0, 0, .15, .1, .1, 0xb98a8a, { rz: .2, top: [.7, .7], occ: false }); b.box(.07, .0, .01, .14, .09, .09, 0x53647d, { rz: -.25, top: [.8, .7], occ: false }); });
  g.add(corpo, alca, dentro); dentro.position.y = .05; dentro.visible = false; w.scene.add(g); g.cheia = (k) => { corpo.scale.set(1 + k * .06, 1, .62 + k * .62); alca.scale.z = .7 + k * .4; dentro.visible = k > .1; dentro.position.y = .06 + k * .2; }; g.cheia(0); return g;
}
// luz e imagem da televisão: liga(1/0). A luz existe desde o começo da cena para não travar na hora de ligar
export function criarTv(w) {
  const cv = textura(160, 90, (g) => { g.fillStyle = '#0c0d11'; g.fillRect(0, 0, 160, 90); }), p = placa(1.05, .59, cv, { luz: true }), l = new THREE.PointLight(0x9fc0e6, 0, 5.5, 1.5); p.position.set(2.3, .82, 3.25 + .031); l.position.set(2.3, 1.0, 4.1); p.visible = false; w.scene.add(p, l); const g = cv.image.getContext('2d'), r = rng(9); let on = false, t = 0, q = 0, cena = 0;
  const C = [['#6fa0c4', '#5f7f4a', '#d9b98a'], ['#8a5a4a', '#3a3440', '#e0c9a0'], ['#c9d2d6', '#53647d', '#a04a3a'], ['#2f4a5a', '#7d8b66', '#d8c49a']];
  w.up.push((dt) => { if (!on) return; t -= dt; q -= dt; if (t < 0) { t = 2.2 + r() * 3.4; cena = (cena + 1 + (r() * 3 | 0)) % 4; } if (q < 0) { q = .09; const [a, b, c] = C[cena], T = performance.now() / 1000; g.fillStyle = a; g.fillRect(0, 0, 160, 90); g.fillStyle = b; g.beginPath(); g.moveTo(0, 62); for (let i = 0; i <= 8; i++) g.lineTo(i * 20, 60 - Math.sin(i * 1.7 + cena) * 9); g.lineTo(160, 90); g.lineTo(0, 90); g.fill(); g.fillStyle = c; const x = 62 + cena * 9 + Math.sin(T * 1.3) * 5; g.beginPath(); g.arc(x, 38, 11, 0, 7); g.fill(); g.fillRect(x - 15, 50, 30, 40); g.fillStyle = 'rgba(12,13,17,.75)'; g.fillRect(0, 76, 160, 14); g.fillStyle = '#e6dfcf'; g.fillRect(8, 80, 60 + cena * 14, 3); cv.needsUpdate = true; l.intensity = (3 + [1.1, -.6, 1.6, -.9][cena]) * (.93 + r() * .14); l.color.set(a); } });
  return { liga: (s) => { on = s; p.visible = s; if (!s) l.intensity = 0; }, get on() { return on; }, luz: l };
}
// carro dos pais e caminhão, prontos para se mexer
export const criarCarroPais = (w) => { const g = w.movel([0, -.05, 0], (b) => carro(b, b, 0x2f4356)); w.scene.add(g); return g; };
export const criarCaminhao = (w) => { const g = new THREE.Group(), a = w.movel([0, 0, 0], (b) => { const L = { m: null, box() { } }; caminhao(b, L); }), f = w.movel([0, 0, 0], (b) => { const N = { cyl() { return N; }, box() { return N; }, tubo() { return N; }, aabb() { }, m: b.m }; caminhao(N, b); }, { luz: true }); g.add(a, f); g.position.y = -.05; w.scene.add(g); return g; };
// taco de madeira: aparece só como ameaça, na mão do pai
export const criarTaco = (w) => w.movel([0, -30, 0], (b) => { b.cyl(0, 0, 0, .016, .02, .3, 7, 0x4a3426); b.cyl(0, .3, 0, .02, .036, .42, 8, 0x9c7a50); b.cyl(0, .72, 0, .036, .028, .03, 8, 0x9c7a50); b.cyl(0, -.02, 0, .026, .024, .025, 7, 0x4a3426); });
export const criarVassoura = (w) => { const g = w.movel([0, -30, 0], (b) => { b.cyl(0, .1, 0, .013, .013, 1.32, 6, 0xb08a55, { occ: false }); b.box(0, .06, 0, .3, .07, .06, 0x7d3a34, { top: [.7, .8], occ: false }); for (let i = 0; i < 9; i++) b.box(-.13 + i * .0325, -.02, 0, .028, .1, .05, 0xc2a566, { rz: (i - 4) * -.03, top: [.8, .8], occ: false, j: .16 }); }); return g; };
