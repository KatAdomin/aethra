// CENA 10 — viagem de moto, em terceira pessoa.
import { criarRua, TRECHO } from '../world/rua.js';
import { THREE, mix, smooth } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { audio } from '../core/audio.js';
import { MOTO } from '../content/dialogos.js';
export async function rodar(d) {
  const w = d.mundo(criarRua()), m = w.moto, cam = engine.cam; d.quem.irmao = w.irmao; d.quem.kim = w.kim; d.w.pers; audio.ambiente({ vento: 1, rua: .8 }); const mt = audio.motor(); audio.musica('moto'); let z = 20, vel = 9.5, dist = 0, T = 0, mistura = 1, de = new THREE.Vector3(), da = new THREE.Vector3(); const P = new THREE.Vector3(), A = new THREE.Vector3(), Pa = new THREE.Vector3(), Aa = new THREE.Vector3();
  // planos: função(t) -> [posição, alvo] relativos à moto (x lateral, z para a frente), fov
  const planos = [
    { dur: 8, f: (t) => [[2.7 - t * .1, 1.25 + t * .05, 4.2 - t * .28], [0, 1.15, -.2]], fov: 42 },
    { dur: 9, f: (t) => [[-3.0, 1.35, 1.1 - t * .08], [.1, 1.25, -.3]], fov: 40 },
    { dur: 8, f: (t) => [[1.1 + t * .05, 2.1 + t * .06, -5.2], [0, 1.25, 4]], fov: 50 },
    { dur: 9, f: (t) => [[1.35, 1.62, 1.95], [-.05, 1.42, -.35]], fov: 38 },
    { dur: 9, f: (t) => [[-2.2 + t * .5, .5 + t * .02, 5.2], [0, 1.1, 0]], fov: 44 },
    { dur: 60, f: (t) => [[-1.3 - t * .06, 2.4 + t * .24, -6 - t * .5], [0, 1.2, 9]], fov: 50 },
  ]; let i = 0, tp = 0; w.up.push((dt) => {
    T += dt; vel = 9.8 + Math.sin(T * .35) * 1.4; z += vel * dt; dist += vel * dt; if (z > TRECHO) { z -= TRECHO; } const lat = 1.15 + Math.sin(T * .45) * .28; m.g.position.set(lat, Math.sin(T * 13) * .004, z); m.g.rotation.set(0, Math.cos(T * .45) * .014, -Math.cos(T * .45) * .045); m.girar(vel * dt); mt.giro(.42 + Math.sin(T * .35) * .16); tp += dt; if (tp > planos[i].dur && i < planos.length - 1) { i++; tp = 0; }
    const pl = planos[i], [p, a] = pl.f(tp); cam.position.set(lat * .75 + p[0] + Math.sin(T * 1.9) * .012, p[1] + Math.sin(T * 2.7) * .012, z + p[2]); A.set(lat * .75 + a[0], a[1], z + a[2]); cam.up.set(0, 1, 0); cam.lookAt(A); if (engine.fov !== pl.fov) engine.ajustaFov(pl.fov);
    // vento nos cabelos: pequena inclinação da cabeça
    w.kim.o.head.rotation.z += Math.sin(T * 2.2) * .003; });
  const { jogador } = await import('../core/player.js'); jogador.cutscene(); w.kim.olhar(null); await d.clarear(1.8); await d.espera(5.2); await d.falar([MOTO.conversa[0]], { auto: true }); await d.espera(.7); await d.falar([MOTO.conversa[1]], { auto: true }); await d.espera(.7); await d.falar([MOTO.conversa[2]], { auto: true }); w.irmao.riso = 2.6; w.kim.riso = 2.8; const h = () => w.irmao.posCabeca().toArray(); audio.sfx('riso', h(), { v: .5, rate: .84 }); await d.espera(.35); audio.sfx('riso', h(), { v: .45, rate: 1.05 }); await d.espera(1.2); audio.sfx('riso', h(), { v: .35, rate: .88 }); await d.espera(9); mt.parar(3); await d.narrar(...MOTO.fim); void mix; void smooth; void P; void Pa; void Aa; void de; void da; void mistura;
}
