// TERCEIRO DIA, CENA 3 — a escola vazia e o zelador que não deixa entrar.
import { criarCampus } from '../world/escola.js';
import { criarVassoura } from '../world/coisas.js';
import { criarKim, criarZelador } from '../world/pessoas.js';
import { THREE, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { ui } from '../core/ui.js';
import { Missoes } from '../core/missoes.js';
import { TAREFAS2, ESCOLA2 as T } from '../content/capitulo2.js';
import { braco, percurso } from './comum.js';

export async function rodar(d) {
  const w = d.mundo(criarCampus({ vazio: true })), z = w.personagem(criarZelador(), -1.55, 0, 8.2, .1), v = z.vassoura = criarVassoura(w), cam = engine.cam; d.quem.zelador = z; w.zelador = z; z.root.add(v); w.clarear(v, -1.5, 1, 9.4, .1); z.por('varrendo', {}); z.humor(.3); audio.ambiente({ vento: .8, folhas: .75, passaros: .45, rua: .2 }); audio.musica(null, 4);
  // vassoura: na pose de varrer ela segue as mãos; andando, vai em pé ao lado do corpo
  let tv = 0; const cabo = () => ({ p: [-.3, 1.08, .2], polo: [-1, -.7, -.3] }); z.andando = () => z.por('parado', { maoR: cabo }); w.up.push((dt) => { if (z.pose === 'parado') { v.position.set(-.31, .13, .24); v.quaternion.setFromEuler(new THREE.Euler(-.05, 0, .02)); } if (z.pose === 'varrendo' && !z.po.para && !z.po.ameaca) { tv -= dt; if (tv < 0) { tv = 1.083; audio.sfx('varre', [z.root.position.x, .1, 9.1]); } } });
  jogador.colocar(0, 0, 47, 0, .03); jogador.parar(); const br = braco(w, {}), be = braco(w, { lado: -1 }); ui.preto(d.pretoV = 1);
  d.clarear(1.6); await d.plano([[-6.4, 3.4, 25], [-1, 1.4, 6]], [[-5.2, 2.6, 28.5], [-.6, 1.8, 6]], 4.6, { fov: [46, 50] }); await d.plano([[.4, 2.0, 50.5], [0, 1.7, 30]], [[0, 1.52, 47], [0, 1.9, 30]], 1.5, { fov: [56, 68], ease: (t) => t * t * (3 - 2 * t) });
  jogador.colocar(0, 0, 47, 0, .03); const M = new Missoes(TAREFAS2.escola.titulo, TAREFAS2.escola.itens); w.interagir({ id: 'entrada', pos: [0, 2.2, .3], tam: .1, raio: 0, rotulo: '', obj: true, acao: async () => { } }); d.controle(true);
  await d.ate(() => jogador.p.z < 16.5 || Math.hypot(jogador.p.x - z.root.position.x, jogador.p.z - z.root.position.z) < 7);
  // ele larga o monte de folhas e para na frente do Kim
  M.concluir('correr'); d.controle(false); const px = -2.35, pz = 12.7, H = () => cam.position; z.olhar(H); z.humor(1); z.andando(); const anda = z.andarPara(px + .1, pz - 1.8, 2.1); d.falar([T.zelador[0]], { fecha: false }).catch(() => { }).then(() => { falou = true; }); let falou = false;
  await percurso(d, [[px, pz]], 2.6, { vira: false }); d.anima(1.2, () => { const [a, b] = jogador.mirar(...z.posCabeca().toArray()); let q = a - jogador.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); jogador.yaw += q * .09; jogador.pitch = mix(jogador.pitch, b, .09); }).catch(() => { }); await anda; z.por('varrendo', { para: true }); await d.anima(.6, () => z.vira(Math.atan2(jogador.p.x - z.root.position.x, jogador.p.z - z.root.position.z), .16)); await d.olharPara(z.posCabeca(), .35); await d.ate(() => falou);
  // Kim estende as duas mãos abertas, pedindo
  br.por([.36, -.6, -.3], [.3, .3, 2.9]); be.por([-.36, -.6, -.3], [.3, -.3, -2.9]); br.ir(d, .55, [.15, -.25, -.48], [.28, .2, 2.85]).catch(() => { }); be.ir(d, .55, [-.15, -.25, -.48], [.28, -.2, -2.85]).catch(() => { }); let pede = true; w.up.push(() => { if (!pede) return; const s = Math.sin(engine.t * 9) * .006; br.position.y += (-.25 + s - br.position.y) * .3; be.position.y += (-.25 + s - be.position.y) * .3; }); await d.falar([T.zelador[1]]); pede = false;
  d.depois(1.9, () => { z.por('varrendo', { ameaca: true }); z.humor(1.2); br.ir(d, .4, [.36, -.62, -.3], [.3, .3, 2.9]).then(() => br.some(), () => { }); be.ir(d, .4, [-.36, -.62, -.3], [.3, -.3, -2.9]).then(() => be.some(), () => { }); d.anima(.5, (k) => { jogador.p.z = pz + k * .35; }).catch(() => { }); }); await d.falar([T.nao]); await d.espera(.35); br.some(); be.some(); z.por('varrendo', { para: true }); await d.falar([T.mas]);
  // ele nem responde: volta a varrer
  z.humor(.3); z.olhar({ x: z.root.position.x + .3, y: .1, z: z.root.position.z + .9 }); z.por('varrendo', {}); await d.espera(2.2);
  // vira as costas e vai embora
  const [x0, z0] = [jogador.p.x, jogador.p.z]; await d.anima(1.5, (k) => { jogador.yaw = mix(0, Math.PI, k) + 0; jogador.pitch = mix(jogador.pitch, -.22, .06); }); await percurso(d, [[x0 * .9, z0 + 2.6]], 1.25);
  const kim = w.personagem(criarKim(), x0 * .8, 0, z0 + 3.2, 0); w.kim = kim; kim.gesto('cabisbaixo'); kim.seguir([[.2, 30], [.1, 48]], 1.12); z.humor(.3); z.olhar(null); z.por('varrendo', {}); jogador.cutscene(); const a = kim.root.position; let t = 0;
  w.up.push((dt) => { t += dt; cam.position.set(2.5 - t * .05, 1.35 + t * .035, a.z + 4.3 - t * .1); cam.up.set(0, 1, 0); cam.lookAt(a.x - .35, 1.12, a.z - .3); engine.ajustaFov(44); }); audio.musica('narracao'); ui.tarefas('', null); await d.espera(3.2); await d.narrarSobre(T.volta, { meio: .45, fecha: 1.6 });
}
