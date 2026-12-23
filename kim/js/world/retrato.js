// PORTA-RETRATO — a foto de casamento dos pais. A foto é uma cena de verdade, fotografada uma vez com os próprios modelos.
import { THREE, textura, placa, rng } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { criarNoivos } from './pessoas.js';
const FW = .2, FH = .26; // tamanho da foto, em metros

// fotografa os dois lado a lado; devolve a textura e onde ficou o rosto da mãe (0..1)
function foto() {
  const W = 400, H = 520, rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .1, 20), [mae, pai] = criarNoivos(); s.background = new THREE.Color(0x9aa58c);
  s.add(new THREE.HemisphereLight(0xfff6e4, 0x8a7a66, 2.1)); const l = new THREE.DirectionalLight(0xffe6bf, 2.6); l.position.set(-1.5, 2.4, 3); s.add(l);
  // fundo: jardim desfocado, feito de manchas
  const f = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: textura(256, 256, (g) => { const r = rng(5); g.fillStyle = '#8f9c7a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { g.globalAlpha = .25; g.fillStyle = ['#6d7d58', '#b8c09a', '#dcd9b8', '#7d8b66'][r() * 4 | 0]; g.beginPath(); g.arc(r() * 256, r() * 256, 8 + r() * 26, 0, 7); g.fill(); } }) })); f.position.set(0, 1.4, -2.2); s.add(f);
  mae.root.position.set(.2, 0, .06); mae.root.rotation.y = -.3; pai.root.position.set(-.2, 0, -.06); pai.root.rotation.y = .26; for (const p of [mae, pai]) { p.por('parado'); p.riso = .01; s.add(p.root); for (let i = 0; i < 6; i++) p.atualizar(.05); p.boca.scale.set(1.5, 2.2, 1); p.pisca = 9; } s.updateMatrixWorld(true);
  cam.position.set(0, 1.42, 1.75); cam.lookAt(0, 1.34, 0); cam.updateMatrixWorld(); const R = engine.r, a = R.getRenderTarget(), sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(rt); R.render(s, cam); R.setRenderTarget(a); R.shadowMap.enabled = sh;
  const c = mae.posCabeca(new THREE.Vector3()); c.y -= .02; c.project(cam); for (const p of [mae, pai]) { p.malha.geometry.dispose(); p.mat.dispose(); } return { tex: rt.texture, rt, rosto: [c.x * .5 + .5, .5 - c.y * .5] };
}
// vidro trincado a partir de um ponto
const trinca = ([fx, fy]) => textura(400, 520, (g, W, H) => {
  const r = rng(29), X = fx * W, Y = fy * H; g.clearRect(0, 0, W, H); g.lineJoin = 'round'; const raios = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + (r() - .5) * .3; let x = X, y = Y; const P = [[x, y]]; const L = i % 3 ? 90 + r() * 140 : 460; for (let d = 0; d < L; d += 26) { const q = a + (r() - .5) * .5; x += Math.cos(q) * 26; y += Math.sin(q) * 26; P.push([x, y]); } raios.push(P); }
  const risca = (P, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  g.fillStyle = 'rgba(232,236,236,.34)'; g.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, d = 24 + r() * 17; g.lineTo(X + Math.cos(a) * d, Y + Math.sin(a) * d); } g.closePath(); g.fill();
  for (const P of raios) { risca(P.map(([x, y]) => [x + 1.5, y + 1.5]), 2.4, 'rgba(30,28,30,.55)'); risca(P, 1.7, 'rgba(246,248,246,.95)'); }
  for (const [n, k] of [[1, 24], [2, 50], [4, 104]]) for (let i = 0; i < 13; i++) { if (r() < .24) continue; const a = raios[i][n], b = raios[(i + 1) % 13][n]; if (a && b) { risca([[a[0] + 1, a[1] + 1], [b[0] + 1, b[1] + 1]], 2, 'rgba(30,28,30,.4)'); risca([a, b], 1.3, 'rgba(246,248,246,.85)'); } void k; }
  g.fillStyle = 'rgba(20,17,19,.8)'; for (let i = 0; i < 7; i++) { const a = r() * 6.283, d = r() * 17; g.beginPath(); g.moveTo(X + Math.cos(a) * d, Y + Math.sin(a) * d); g.lineTo(X + Math.cos(a + .6) * (d + 7), Y + Math.sin(a + .6) * (d + 7)); g.lineTo(X + Math.cos(a + 1.2) * d, Y + Math.sin(a + 1.2) * d); g.fill(); }
});
// verso: papelão velho com a palavra rabiscada com pressa
const verso = () => textura(480, 600, (g, W, H) => {
  const r = rng(12); g.fillStyle = '#8b6f50'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.globalAlpha = .05 + r() * .1; g.fillStyle = r() < .5 ? '#5f4a34' : '#b09471'; g.fillRect(r() * W, r() * H, 4 + r() * 40, 1 + r() * 2); } g.globalAlpha = .5; g.strokeStyle = '#6a5239'; g.lineWidth = 5; g.strokeRect(14, 14, W - 28, H - 28); g.globalAlpha = 1; g.fillStyle = '#5a5552'; for (const [x, y] of [[W / 2, 20], [W / 2, H - 20], [20, H / 2], [W - 20, H / 2]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  // cada letra é uma sequência de traços tortos, repassados por cima
  const L = { C: [[[.86, .16], [.5, .0], [.12, .3], [.1, .72], [.46, 1], [.92, .8]]], u: [[[.08, .36], [.1, .84], [.44, 1], [.8, .72], [.84, .32]], [[.84, .36], [.88, 1]]], z: [[[.08, .42], [.86, .34], [.1, 1], [.94, .92]]], o: [[[.5, .34], [.12, .6], [.4, 1], [.86, .72], [.62, .34], [.36, .4]]], n: [[[.1, .36], [.14, 1]], [[.14, .6], [.5, .32], [.8, .54], [.84, 1]]], a: [[[.82, .42], [.4, .34], [.1, .72], [.4, 1], [.82, .66]], [[.82, .36], [.9, 1.02]]] };
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1d1518'; let x = 40; g.save(); g.translate(30, 215); g.rotate(-.075); g.scale(.84, .9); [...'Cuzona'].forEach((c, i) => { const w = [98, 66, 74, 68, 72, 70][i], h = [168, 148, 152, 142, 158, 150][i], y = [6, 22, -4, 30, 8, 26][i]; for (let k = 0; k < 4; k++) for (const t of L[c]) { g.globalAlpha = .55 + r() * .4; g.lineWidth = 4 + r() * 6; g.beginPath(); t.forEach(([a, b], n) => { const X = x + a * w + (r() - .5) * 10, Y = y + b * h + (r() - .5) * 11; n ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); } x += w - 4 + (i % 2) * 5; }); g.restore();
  g.globalAlpha = .8; for (const [a, b, c2, e] of [[60, 432, 420, 398], [84, 446, 396, 420]]) { g.lineWidth = 6; g.beginPath(); g.moveTo(a, b); g.lineTo((a + c2) / 2, (b + e) / 2 + 9); g.lineTo(c2, e); g.stroke(); }
});
// grupo com a frente em +z
export function criarRetrato(w) {
  const g = new THREE.Group(), f = foto(); w.descarte.push(() => f.rt.dispose());
  const c = w.movel([0, 0, 0], (b) => { const M = 0x6b4a30, D = .018, t = .026; for (const s of [-1, 1]) { b.box(s * (FW / 2 + t / 2), -FH / 2 - t, 0, t, FH + t * 2, D, M, { occ: false, sub: 0 }); b.box(0, s * (FH / 2 + t / 2) - t / 2, 0, FW, t, D, M, { occ: false, sub: 0 }); b.box(s * (FW / 2 + .003), -FH / 2, .009, .005, FH, .004, 0xb59a58, { occ: false, sub: 0 }); b.box(0, s * (FH / 2 + .002) - .002, .009, FW, .005, .004, 0xb59a58, { occ: false, sub: 0 }); } b.box(0, -FH / 2, -.004, FW, FH, .004, 0x8b6f50, { occ: false, sub: 0 }); b.box(.108, .112, .006, .03, .02, .008, 0x4a3322, { rz: .5, occ: false }); });
  g.add(c); c.position.set(0, 0, 0); const ph = placa(FW, FH, f.tex); ph.position.z = .001; const vd = placa(FW, FH, trinca(f.rosto), { transp: true }); vd.position.z = .0085; const vs = placa(FW + .02, FH + .02, verso()); vs.position.z = -.0098; vs.rotation.y = Math.PI; const br = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), new THREE.MeshLambertMaterial({ color: 0xdfe6e6, transparent: true, opacity: .07, depthWrite: false })); br.position.z = .0082; g.add(ph, vd, vs, br); w.scene.add(g); g.frente = ph; return g;
}
