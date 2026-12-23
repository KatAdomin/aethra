// CENA 13 — volta de carro em silêncio, a cama, e o fim do prólogo.
import { criarCarro } from '../world/hamburgueria.js';
import { criarCasa } from '../world/casa.js';
import { mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { ui } from '../core/ui.js';
import { CARRO } from '../content/dialogos.js';
import { olhos } from './comum.js';
export async function rodar(d) {
  const w = d.mundo(criarCarro()); audio.musica(null, 6); audio.ambiente({ carro: 1 }); jogador.fixar(.12, 1.12, .92, .05, -.03, 1.5, .5); jogador.modo = 'olhar'; engine.ajustaFov(66); w.up.push((dt) => { engine.cam.position.y += Math.sin(engine.t * 7.3) * .0016 + Math.sin(engine.t * 2.1) * .003; }); await d.clarear(2.4); await d.espera(5); audio.nivel('carro', .75); await d.narrarSobre(CARRO.quieto, { meio: .4, volta: true }); await d.espera(5);
  // o sono vem aos poucos
  await olhos(d, 0, .5, 1.6); await olhos(d, .5, .12, 1.1); await d.espera(1); await d.narrarSobre(CARRO.sono, { meio: .4, volta: true }); d.anima(4, (k) => { engine.blur = k * 2.4; }).catch(() => { }); await olhos(d, .12, .72, 1.9); await olhos(d, .72, .4, 1); await d.espera(.6); await olhos(d, .4, 1, 2.2); ui.preto(d.pretoV = 1); audio.nivel('carro', .3); await d.espera(1.4); audio.ambiente({}); await d.espera(1);
  const c = d.mundo(criarCasa('noite', { voltou: true })); c.espelhoLigado = false; audio.ambiente({ sala: .55, grilos: .7, vento: .25, relogio: .1 }); const x = .62, y = 3.76, z = 7.8; jogador.cutscene(); const cam = engine.cam; cam.position.set(x, y, z); cam.rotation.set(.5, -.75, -.1); engine.ajustaFov(66); engine.lid = 0; await d.clarear(2.4); audio.sfx('lencol', null, { v: .05 }); audio.musica('final');
  // olha o teto, depois o lado do irmão, e os olhos fecham devagar
  await d.anima(4, (k) => cam.rotation.set(mix(.5, 1.05, k), mix(-.75, -.3, k), mix(-.1, 0, k))); await d.espera(2.6); await d.anima(4.5, (k) => { cam.rotation.set(mix(1.05, -.02, k), mix(-.3, -1.3, k), mix(0, -.42, k)); }); await d.espera(3.4); await olhos(d, 0, .42, 2.4); await olhos(d, .42, .2, 1.4); await d.espera(1.6); d.anima(6, (k) => { engine.blur = k * 2.2; }).catch(() => { }); d.escurecer(9).catch(() => { }); await olhos(d, .2, .66, 3); await d.espera(.8); await olhos(d, .66, 1, 4); await d.espera(2.6); ui.preto(d.pretoV = 1); audio.ambiente({ grilos: .25 });
}
