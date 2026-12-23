// CENA 11 — o jantar em família.
import { criarHamburgueria } from '../world/hamburgueria.js';
import { THREE, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { ui } from '../core/ui.js';
import { HAMBURGUERIA } from '../content/dialogos.js';
export async function rodar(d) {
  const w = d.mundo(criarHamburgueria()), { kim, irmao: ir, mae, pai } = w, cam = engine.cam; audio.musica(null, 4); audio.ambiente({ gente: .85, chapa: .8, pratos: 1, sala: .5 });
  d.quem = { irmao: ir, mae, pai };
  // conversa sem legenda, antes e depois das falas: murmúrios que passam de um para outro, com risadas de vez em quando.
  // cada um faz uma coisa por vez: fala, escuta olhando para quem fala, ou come olhando para o prato
  const F = [[pai, .74], [ir, .92], [mae, 1.5], [kim, 1.12]], cab = (p) => () => p.posCabeca(new THREE.Vector3()); let q = 0, tf = 0, ts = 0, vivo = true, roteiro = false, risada = 4; F.forEach(([p], i) => { p._m = { come: i % 2 === 0, t: 1.5 + i * .8 }; });
  d.processo((dt) => {
    if (!vivo) return true; if (roteiro) return; tf -= dt; ts -= dt; risada -= dt; const L = F.filter(([p]) => !p.trava); if (!L.length) return;
    if (tf < 0) { const antes = F[q % F.length][0]; if (!antes.trava) { antes.falando = false; antes.olhar(null); antes._m = { come: true, t: 5 + Math.random() * 3 }; } const op = L.filter(([p]) => p !== antes && !p.mordendo); if (op.length) { const n = op[Math.random() * op.length | 0]; q = F.indexOf(n); tf = 1.9 + Math.random() * 2.2; const c = n[0], o = L.filter(([p]) => p !== c); c.falando = true; if (o.length) c.olhar(cab(o[Math.random() * o.length | 0][0])); } else tf = .3; }
    const c = F[q % F.length][0]; for (const [p] of L) { if (p === c && p.falando) continue; const m = p._m; m.t -= dt; if (m.t > 0) continue; if (m.come && !p.mordendo) { p._m = { come: false, t: 1.8 + Math.random() * 1.8 }; p.olhar(() => F[q % F.length][0].posCabeca(new THREE.Vector3())); } else if (!m.come) { p._m = { come: true, t: 5.5 + Math.random() * 3.5 }; p.olhar(null); } }
    if (ts < 0 && tf > .5 && c.falando) { ts = .15 + Math.random() * .07; audio.silaba(F[q % F.length][1], .1, c.posCabeca().toArray()); } if (risada < 0) { risada = 7 + Math.random() * 4; L.forEach(([p, t], i) => { if (!p.mordendo && !p._m.come && Math.random() < .85) { p.riso = 1.4; const c2 = p.posCabeca().toArray(); d.depois((i * 160) / 1000, () => vivo && audio.sfx('riso', c2, { v: .24, rate: t * .95 })); } }); }
  });
  jogador.cutscene(); d.clarear(2); await d.plano([[-3.6, 1.95, 3.0], [.2, 1.0, 0]], [[-2.4, 1.6, 2.45], [.1, .98, 0]], 6.5, { fov: [44, 42] }); await d.plano([[.02, 1.42, -.98], [0, 1.03, .8]], [[-.03, 1.36, -.86], [0, 1.03, .8]], 5, { fov: [48, 46] });
  // nos olhos do Kim: dá para observar em volta
  kim.root.visible = false; kim.falando = false; if (q === 3) { q = 0; tf = -1; } F.splice(3, 1); jogador.fixar(-.36, 1.2, .72, 0, -.12, 1.75, .6); engine.ajustaFov(64); await d.espera(2.6);
  // a conversa da mesa: quem ouve olha para quem fala, às vezes volta para o prato
  roteiro = true; F.forEach(([p]) => { p.falando = false; p.riso = 0; }); for (const [k, l] of HAMBURGUERIA.mesa.entries()) {
    const c = d.quem[l[0]]; F.forEach(([p], i) => { if (p !== c) p.olhar((i + k) % 3 === 0 ? null : c ? cab(c) : () => cam.position); }); if (c) { c.olhar(l[0] === 'irmao' && k === 6 ? cab(mae) : () => cam.position); await d.ate(() => !c.mordendo); d.olharPara(c.posCabeca(), .7).catch(() => { }); } await d.falar([l], { auto: true, fecha: false });
    if (k === 3 || k === 8) { const o = k === 3 ? [mae, ir] : [ir, pai, mae]; ui.semFala(); o.forEach((p, i) => { p.olhar(() => cam.position); d.depois(i * .18, () => { p.riso = 1.4; audio.sfx('riso', p.posCabeca().toArray(), { v: .24, rate: p === mae ? 1.35 : p === pai ? .74 : .9 }); }); }); await d.espera(1.5); }
  } ui.semFala(); F.forEach(([p], i) => { p._m = { come: true, t: 2 + i }; p.olhar(null); }); roteiro = false; tf = .3; await d.espera(2.4);
  // o celular da mãe vibra — rápido e discreto
  risada = 5; w.celTela.visible = true; audio.sfx('vibra', [-.08, .78, -.27], { v: .035 }); const y = w.celMae.rotation.y; d.anima(.7, (k, r) => { w.celMae.rotation.y = y + Math.sin(r * 90) * .012; }).catch(() => { }); await d.espera(.85); mae.trava = true; mae.falando = false; mae.riso = 0; mae.semBurger = true; const S = mae.s / .00173; mae.por('comer', { h: .47, ab: .04, f: 0, livreL: { p: [.2, .82, .36], polo: [.9, -.8, -.2] }, livreR: { p: [-.24, .81, .48], polo: [-.9, -.8, -.2] }, k: 9 }); await d.espera(.4); mae.prender(w.celMae, 'hR', [.03, -.06, .045], [1.2, 0, 0]); mae.por('comer', { h: .47, ab: .04, f: 0, livreL: { p: [.2, .82, .36], polo: [.9, -.8, -.2] }, livreR: { p: [-.12, .9 * S, .36], polo: [-.9, -.8, -.2], m: [-.4, 0, 0] }, k: 8 }); const olhaCel = () => w.celMae.getWorldPosition(new THREE.Vector3()); mae.olhar(olhaCel); await d.espera(.55); pai.trava = true; pai.falando = false; pai.olhar(cab(mae)); await d.espera(.75); pai.olhar(cab(ir)); await d.espera(.5); pai.trava = false; w.celTela.visible = false; mae.por('comer', { h: .47, ab: .04, f: 0, livreL: { p: [.2, .82, .36], polo: [.9, -.8, -.2] }, livreR: { p: [-.18, .82, .34], polo: [-.9, -.8, -.2] } }); await d.espera(4.2); vivo = false; audio.musica('narracao'); await d.narrar(...HAMBURGUERIA.fim); void mix; void cam;
}
