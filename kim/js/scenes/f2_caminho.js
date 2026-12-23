// SÁBADO — a volta a pé da casa do Caio e, no fim, a última caminhada. As duas são filmadas de fora, sem comandos.
import { criarRua } from '../world/rua.js';
import { criarKim } from '../world/pessoas.js';
import { mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { ui } from '../core/ui.js';
import { garantir } from '../core/inventario.js';
import { RETORNO, CAMINHADA } from '../content/final.js';
import { casaDepois, passosDe, CALC, LEVA, PX } from './f3_casa.js';
// câmera que acompanha: f(t) devolve [posição, alvo] a cada quadro. Troca de plano chamando de novo
function filma(d) { const cam = engine.cam; let f = null, t = 0; d.w.up.push((dt) => { if (!f) return; t += dt; const [p, a] = f(t); cam.position.set(p[0], p[1] + Math.sin(engine.t * .8) * .008, p[2]); cam.up.set(0, 1, 0); cam.lookAt(...a); }); return (g, fov) => { jogador.cutscene(); f = g; t = 0; engine.ajustaFov(fov); }; }

export async function retorno(d) {
  const w = d.mundo(criarRua({ manha: true })), kim = w.personagem(criarKim(), 5.75, .12, 52, 0), r = kim.root.position, plano = filma(d); w.kim = kim; w.superficie = () => 'concreto'; garantir('faca'); ui.preto(d.pretoV = 1); ui.tarefas('', null); kim.humor(-.4); passosDe(w, kim); audio.musica(null, 2); audio.ambiente({ passaros: .9, vento: .4, folhas: .4 });
  kim.seguir([[5.75, 200]], 1.25); plano((t) => [[r.x - 2.3 + t * .08, 1.75, r.z - 3.6], [r.x + .1, 1.2, r.z + 2.5]], 46); await d.clarear(1.8); await d.espera(3.4);
  plano((t) => [[r.x - .75, 1.5, r.z + 2.3 + t * .03], [r.x, 1.42, r.z]], 34); await d.espera(1.2); kim.olhar(() => ({ x: r.x - .4, y: .9, z: r.z + 2.4 })); await d.narrarSobre(RETORNO.rua, { meio: .4, volta: true });
  plano((t) => [[r.x - 4.6, 1.5, r.z + .6 + t * .12], [r.x, 1.1, r.z + 1.2]], 40); await d.espera(3.8); { const z = r.z; plano((t) => [[6.2, 2.0 + t * .06, z - 2.4], [5.5, 1.3, z + 7]], 44); } await d.espera(3.4); await d.escurecer(2.2); await d.espera(.4);
}

export async function caminhada(d) {
  const w = d.mundo(casaDepois()), kim = w.personagem(criarKim(), PX, 0, 7.2, 0), r = kim.root.position, plano = filma(d), porta = w.portas.entrada; w.kim = kim; garantir('faca', ...LEVA); ui.preto(d.pretoV = 1); ui.tarefas('', null); kim.fantasma = true; kim.humor(-.7); passosDe(w, kim); audio.ambiente({ vento: .5, folhas: .4, passaros: .25 }); audio.musica('partida', 3); porta.ja(false); porta.vel = .8; w.roupas.visible = w.frutas.visible = false;
  // guitarra nas costas, presa por uma alça, e skate debaixo do braço esquerdo
  kim.prender(w.guitarra, 'chest', [.13, -.36, -.17], [0, Math.PI, .42]); const alca = w.movel([0, 0, 0], (b) => b.tubo([[-.1, .15, -.13], [-.1, .19, -.03], [-.05, .11, .1], [.06, -.03, .125], [.16, -.16, .06], [.16, -.2, -.1]], .013, 0x2b2422, 4)); kim.prender(alca, 'chest'); kim.prender(w.skate, 'hips', [.27, .13, .06], [.1, .05, -Math.PI / 2 + .1]); for (const g of [w.guitarra, w.skate, alca]) w.clarear(g, 3, 1.4, 17, .06);
  kim.por('parado', { maoL: () => ({ p: [.33, .84, .1], polo: [.7, -.2, -1], m: [0, 0, .2] }) }); kim.piso = (x, z) => z > 8.7 ? -.03 : 0;
  // a casa parada; a porta abre e ele sai
  plano((t) => [[7.4 - t * .05, 1.5, 21 - t * .1], [5.0, 2.7, 9]], 48); await d.clarear(2.4); await d.espera(1.4); porta.abrir(); await d.espera(1.2); kim.seguir([[PX, 9.6]], .9); await d.espera(3.4); porta.abrir(false); await d.espera(1.6);
  // de costas para a casa
  kim.seguir([[PX, 16.4], [PX - .9, CALC], [-90, CALC]], .92); plano((t) => [[PX - .55 - t * .06, 1.45, r.z + 3.1], [PX + .1, 1.55, r.z - 1]], 42); await d.espera(5.6);
  // a rua à frente
  await d.ate(() => r.x < 3.6); plano((t) => [[r.x + 2.8, 1.7 + t * .015, r.z - .42], [r.x - 6, 1.25, r.z + .5]], 46); await d.ate(() => r.x < -3.6);
  // para e olha uma última vez para a casa
  kim.cam = null; await d.espera(.6); { const x = r.x; plano((t) => [[x - 2.1 - t * .05, 1.6, r.z + 1.35], [x + 2.6, 1.95, r.z - 3.4]], 46); } const casa = { x: 5, y: 2.6, z: 8.6 }; let gira = true; w.up.push((dt) => { if (gira) kim.vira(2.15, 1 - Math.exp(-dt * 2.2)); }); kim.olhar(casa); await d.espera(4.6); { const x = r.x; plano((t) => [[x + 1.9 - t * .03, 1.5, r.z - 1.1], [x, 1.38, r.z]], 32); } await d.espera(3.2);
  // e segue
  gira = false; kim.olhar(null); kim.seguir([[-90, CALC]], .92); await d.espera(1.1); { const x = r.x; plano((t) => [[x - 7.5, 1.35, CALC + 1.5], [mix(x, r.x, .6), 1.6, CALC - 1.2]], 40); } await d.espera(5.2);
  { const x = r.x; plano((t) => [[x + 1.6, 1.9 + t * .035, CALC + .9], [x - 12, 1.2, CALC - .1]], 42); } await d.espera(2.2);
  await d.narrarSobre(CAMINHADA.fim[0], { meio: .42, entra: 3, segura: true }); await d.espera(1.5); await d.narrarSobre(CAMINHADA.fim[1], { meio: .74, entra: 3, fecha: 3.4 }); await d.espera(1.6);
}
