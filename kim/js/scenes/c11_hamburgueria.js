// CENA 11 — o jantar em família.
import { criarHamburgueria } from '../world/hamburgueria.js';
import { THREE, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { HAMBURGUERIA } from '../content/dialogos.js';
export async function rodar(d) {
  const w = d.mundo(criarHamburgueria()), { kim, irmao: ir, mae, pai } = w, cam = engine.cam; audio.musica(null, 4); audio.ambiente({ gente: .85, chapa: .8, pratos: 1, sala: .5 });
  // conversa sem legenda: murmúrios que passam de um para outro, com risadas de vez em quando
  const F = [[pai, .74], [ir, .92], [mae, 1.5], [kim, 1.12]]; let q = 0, tf = 0, ts = 0, vivo = true, risada = 4; d.processo((dt) => {
    if (!vivo) return true; tf -= dt; ts -= dt; risada -= dt; if (tf < 0) { F.forEach(([p]) => { p.falando = false; }); q = (q + 1 + (Math.random() * 3 | 0)) % 4; tf = 1.8 + Math.random() * 2.2; F[q][0].falando = true; const c = F[q][0]; F.forEach(([p]) => { if (p !== c) p.olhar(() => c.posCabeca(new THREE.Vector3())); }); const o = F[(q + 2) % 4][0]; c.olhar(() => o.posCabeca(new THREE.Vector3())); }
    if (ts < 0 && tf > .5) { ts = .15 + Math.random() * .07; audio.silaba(F[q][1], .1, F[q][0].posCabeca().toArray()); } if (risada < 0) { risada = 6 + Math.random() * 4; F.forEach(([p, t], i) => { if (Math.random() < .75) { p.riso = 1.4; const c = p.posCabeca().toArray(); d.depois((i * 160) / 1000, () => vivo && audio.sfx('riso', c, { v: .24, rate: t * .95 })); } }); } }).catch(() => { });
  jogador.cutscene(); d.clarear(2); await d.plano([[-3.6, 1.95, 3.0], [.2, 1.0, 0]], [[-2.4, 1.6, 2.45], [.1, .98, 0]], 6.5, { fov: [44, 42] }); await d.plano([[.02, 1.42, -.98], [0, 1.03, .8]], [[-.03, 1.36, -.86], [0, 1.03, .8]], 5, { fov: [48, 46] }); await d.plano([[-.03, 1.42, .98], [0, 1.03, -.8]], [[.03, 1.36, .86], [0, 1.03, -.8]], 4.5, { fov: [48, 46] }); await d.plano([[.0, 1.5, .62], [0, .74, 0]], [[-.3, 1.42, .55], [0, .74, 0]], 3.4, { fov: [52, 50] });
  // nos olhos do Kim: dá para observar em volta
  kim.root.visible = false; kim.falando = false; F.splice(3, 1); jogador.fixar(-.36, 1.2, .72, 0, -.12, 1.75, .6); engine.ajustaFov(64); await d.espera(11);
  // o celular da mãe vibra — rápido e discreto
  risada = 5; w.celTela.visible = true; audio.sfx('vibra', [-.08, .78, -.27], { v: .035 }); const y = w.celMae.rotation.y; d.anima(.7, (k, r) => { w.celMae.rotation.y = y + Math.sin(r * 90) * .012; }).catch(() => { }); await d.espera(.85); mae.semBurger = true; const S = mae.s / .00173; mae.por('comer', { h: .47, ab: .04, f: 0, livreL: { p: [.2, .82, .36], polo: [.9, -.8, -.2] }, livreR: { p: [-.24, .81, .48], polo: [-.9, -.8, -.2] }, k: 9 }); await d.espera(.4); mae.prender(w.celMae, 'hR', [.03, -.06, .045], [1.2, 0, 0]); mae.por('comer', { h: .47, ab: .04, f: 0, livreL: { p: [.2, .82, .36], polo: [.9, -.8, -.2] }, livreR: { p: [-.12, .9 * S, .36], polo: [-.9, -.8, -.2], m: [-.4, 0, 0] }, k: 8 }); const olhaCel = () => w.celMae.getWorldPosition(new THREE.Vector3()); tf = 3; mae.falando = false; mae.olhar(olhaCel); await d.espera(.55); pai.falando = false; pai.olhar(() => mae.posCabeca(new THREE.Vector3())); await d.espera(.75); pai.olhar(() => ir.posCabeca(new THREE.Vector3())); await d.espera(.5); w.celTela.visible = false; mae.por('comer', { h: .47, ab: .04, f: 0, livreL: { p: [.2, .82, .36], polo: [.9, -.8, -.2] }, livreR: { p: [-.18, .82, .34], polo: [-.9, -.8, -.2] } }); await d.espera(4.2); vivo = false; audio.musica('narracao'); await d.narrar(...HAMBURGUERIA.fim); void mix; void cam;
}
