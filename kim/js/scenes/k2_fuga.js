// TERCEIRO DIA, CENA 8 — Kim corre pela rua até o Caio aparecer de bicicleta.
import { criarRua, TRECHO } from '../world/rua.js';
import { BICI, montarBici } from '../world/externo.js';
import { criarAmigo, criarKim } from '../world/pessoas.js';
import { mix, smooth } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { ui } from '../core/ui.js';
import { FUGA2 as T } from '../content/capitulo2.js';
const K = .12; // altura da calçada

export async function rodar(d) {
  const w = d.mundo(criarRua({ fuga: true })), cam = engine.cam, kim = w.personagem(criarKim(), 5.75, K, 98, 0), caio = criarAmigo(2), b = montarBici(w); w.kim = kim; w.caio = caio; w.bici = b; Object.assign(d.quem, { kim, caio }); kim.fantasma = caio.fantasma = true; w.clarear(b.g, 3, 1, 50, .1); w.pers.push(caio); b.g.add(caio.root); w.iluminar(caio); b.g.visible = false; b.g.position.set(3.4, 0, -40); audio.ambiente({ vento: .6, rua: .35, folhas: .3 }); audio.musica(null, 1); ui.tarefas('', null); jogador.cutscene();
  // ---------- correndo sozinho ---------- cada plano segue o Kim por um lado; a passada muda com o cansaço
  const fo = audio.laco('folego', { v: .55, lp: 3000, entra: .3 }); let z = 98, v = 4.4, T0 = 0, corre = true, lat = 5.75, passo = 0, para = false; kim.humor(-1.3); kim.por('parado', { medo: true }); const planos = [
    { dur: 3.6, f: (t) => [[.9, 1.25, 4.6 - t * .28], [0, 1.18, 0]], fov: 40 }, { dur: 3.2, f: (t) => [[-3.7, 1.0, .9 + t * .1], [0, 1.02, .5]], fov: 42 },
    { dur: 3.2, f: (t) => [[-.75 + t * .1, 1.75, -3.3], [.05, 1.15, 5]], fov: 54 }, { dur: 3.4, f: (t) => [[-.6, 1.5, 2.15 + t * .06], [0, 1.4, 0]], fov: 36 }, { dur: 99, f: (t) => [[-2.6 - t * .16, 1.9 + t * .22, -5.4 - t * .4], [0, 1.05, 4]], fov: 46 }]; let i = 0, tp = 0; w.plano = (n) => { i = n; tp = 0; };
  const filma = (dt) => { tp += dt; if (tp > planos[i].dur && i < planos.length - 1) { i++; tp = 0; } const pl = planos[i], [p, a] = pl.f(tp), q = kim.root.position, tr = Math.sin(T0 * 11) * .006; cam.position.set(q.x + p[0] + Math.sin(T0 * 2.3) * .02, q.y + p[1] + tr + Math.sin(T0 * 3.7) * .015, q.z + p[2]); cam.up.set(0, 1, 0); cam.lookAt(q.x + a[0], q.y + a[1] + tr, q.z + a[2]); if (engine.fov !== pl.fov) engine.ajustaFov(pl.fov); };
  let olhaTras = 0; w.up.push((dt) => { if (!corre) return; T0 += dt; const alvo = para ? 0 : 4.45 + Math.sin(T0 * .9) * .35 + Math.sin(T0 * 2.1 + 1) * .2 - (T0 % 7.3 < .5 && T0 > 3 ? 1.5 : 0); v = mix(v, alvo, 1 - Math.exp(-dt * (para ? 3.2 : 5))); z += v * dt; if (z > TRECHO && !w.fase2) z -= TRECHO; lat = 5.75 + Math.sin(T0 * .7) * .22; kim.root.position.set(lat, K, z); kim.root.rotation.y = Math.cos(T0 * .7) * .22 * .7 / Math.max(2, v); passo += v * dt; if (passo > 1.08) { passo = 0; audio.passo('concreto', 1); }
    // olha para trás de vez em quando, sem parar de correr
    olhaTras -= dt; if (olhaTras < -2.2) olhaTras = 1; kim.olhar(olhaTras > 0 && !w.fase2 ? { x: lat - 2.5, y: 1.4, z: z - 1.2 } : w.fase2 && b.g.position.z > z - 7 ? caio.posCabeca() : null); if (!w.solta) filma(dt); });
  d.clarear(.9).catch(() => { }); await d.espera(3.4); await d.narrarSobre(T.correndo[0], { meio: .38, volta: true }); await d.espera(2.2); w.plano(4); await d.narrarSobre(T.correndo[1], { meio: .42, fecha: 1.4 });

  // ---------- o Caio ----------
  w.fase2 = true; z = 41; T0 = 0; v = 3.7; kim._ant = null; fo.vol(.65, 1); b.g.visible = true; let vb = 0, zb = 41 - 17, xb = 2.2, andaB = true; caio.root.position.set(0, 0, 0); caio.por('pedalando', { pedal: b.pedal, guidao: BICI.guidao, h: .86, z: BICI.z, fase: () => b.fase, k: 26 }); caio.humor(-.5); caio.olhar(() => kim.posCabeca());
  const bici = (dt) => { const l = 1 - Math.exp(-dt * 6); b.g.position.set(xb, 0, zb); b.girar(vb * dt); void l; }; let modo = 'chega'; w.up.push((dt) => { if (!andaB) return; const alvoZ = z - .35, f = alvoZ - zb; if (modo === 'chega') { vb = mix(vb, Math.max(0, Math.min(7.4, v + f * .8)), 1 - Math.exp(-dt * 2.6)); xb = mix(xb, f < 8 ? 3.95 : 2.2, 1 - Math.exp(-dt * 1.6)); } if (modo === 'vai') { vb = mix(vb, 4.8, 1 - Math.exp(-dt * .9)); xb = mix(xb, 1.05, 1 - Math.exp(-dt * .8)); } zb += vb * dt; bici(dt); b.g.rotation.z = modo === 'parada' ? -.1 : Math.sin(b.fase) * .02 * Math.min(1, vb / 3); }); vb = 6.6;
  planos.splice(0, 9, { dur: 5.2, f: (t) => [[-1.5 - t * .06, 1.55, 6.2 - t * .22], [-1.0, 1.1, -3]], fov: 42 }, { dur: 99, f: (t) => [[-5.6 + t * .1, 1.5, 3.1 - t * .12], [-.9, 1.05, -.1]], fov: 40 }); w.plano(0); d.clarear(1.1).catch(() => { }); await d.ate(() => zb > z - 7.5); audio.sfx('sineta', [xb, 1, zb]); await d.ate(() => zb > z - 3.4); await d.falar([[...T.caio[0], { pausa: 1.3, grita: false }]], { auto: true });
  // param lado a lado
  para = true; await d.ate(() => v < .35 && zb > z - 1.1); modo = 'parada'; vb = 0; w.plano(1); corre = true; fo.vol(.4, 2); caio.po = { ...caio.po, solta: true, maoR: (c, t) => ({ p: [-.42, 1.05 + Math.sin(t * 5) * .05, .1], polo: [-1, -.8, -.2] }) }; await d.espera(1.5);
  // sobe na garupa: vai até a bicicleta e o corte já mostra os dois
  corre = false; kim.olhar(() => caio.posCabeca()); kim.por('parado', {}); w.solta = true; kim.seguir([[4.55, zb - .55]], 1.5); await d.espera(.75); await d.escurecer(.35); kim.cam = null; b.g.add(kim.root); kim.root.position.set(0, 0, BICI.garupa); kim.root.rotation.set(0, 0, 0); kim.primeira = true; kim.piso = null; kim.por('moto', { h: BICI.hg + .02, abraca: [.15, 1.02, .24], inc: .16, k: 20 }); kim.olhar(null); kim.humor(-.8); kim.gesto('cabisbaixo'); caio.olhar(null); caio.humor(0); caio.po = { ...caio.po, solta: false, maoR: null, inc: .3 }; caio.primeira = true;
  modo = 'vai'; let tc = 0, pl = 0; const Pl = [(t) => [[xb - 2.6 + t * .03, 1.35, zb + 3.6 - t * .1], [xb, 1.12, zb - .25], 42], (t) => [[xb + 1.5, 1.5, zb - 3.6 - t * .55], [xb, 1.1, zb + 3], 48]]; w.up.push((dt) => { tc += dt; const [p, a, f] = Pl[pl](tc); cam.position.set(p[0], p[1] + Math.sin(tc * 2.1) * .01, p[2]); cam.lookAt(...a); if (engine.fov !== f) engine.ajustaFov(f); }); let tg = 0; w.up.push((dt) => { tg -= dt; if (tg < 0 && vb > .5) { tg = .62; audio.sfx('corrente', [xb, .4, zb], { v: .025 }); } }); fo.parar(5); audio.musica('narracao');
  await d.clarear(.5); await d.espera(4.6); pl = 1; tc = 0; await d.espera(3.4); await d.escurecer(2.6); await d.espera(.6); void smooth;
}
