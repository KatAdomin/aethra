// CAPÍTULO 1, CENA 6 — de volta à estrada, com uma música mais calma, até o gato preto atravessar na frente do skate.
import { mix, smooth } from '../core/kit.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { criarEstrada, eixo } from '../world/estrada.js';
import { criarViajante } from '../world/viajante.js';
import { Gato } from '../world/gatos.js';
import { braco } from './comum.js';
import { andaNaEstrada, depoisDaCidade, filma, prancha, pt, rodando, violaoNasMaos } from './v0_comum.js';

export async function gatoPreto(d) {
  ui.preto(d.pretoV = 1); ui.tarefas('', null); const w = d.mundo(criarEstrada({ mata: true })), V = criarViajante(w), S = andaNaEstrada(d, w, V, { z: 14, v: 5 }), plano = filma(d), no = (x, z, h) => [x, w.relevo(x, z) + h, z], bm = braco(w, {}), be = braco(w, { lado: -1 }), G = violaoNasMaos(d, w, { bm, be }), P = prancha(w), gato = new Gato(w); gato.mostra(false); P.mostra(false); depoisDaCidade(); w.gato = gato; V.kim.humor(.4);
  audio.ambiente({ vento: .4, folhas: .5, passaros: .7 }); audio.musica('contemplativa', 2);
  { const z = S.z + 40; plano((t) => [no(eixo(z) - 5.5, z, 2.2 + t * .12), pt(S.z + 3, 0, 1.6)], 44); } await d.clarear(2.4); await d.espera(3.4); plano((t) => [pt(S.z + .6 - t * .15, S.lado + 4.6, 1.35), pt(S.z + .4, S.lado, 1.1)], 40); await d.espera(4.4);
  // nas mãos da pessoa: escolhe o lado da pista, o ritmo e para onde olhar
  let toca = false; const dedilha = async () => { toca = true; const L = [55, 62, 59, 67, 62, 59]; for (let i = 0; toca; i++) { await d.espera(.62); if (!toca) return; G.bate(1 + (i % 3)); audio.corda(L[i % 6], .1); } };
  const dentro = async (z) => { plano(null); V.g.visible = false; P.mostra(true); const R = rodando(d, w, P, { z, v: 5 }); w.R = R; G.entra(.5).catch(() => { }); dedilha().catch(() => { }); d.controle(true); jogador.modo = 'olhar'; R.guia = true; return R; };
  let R = await dentro(S.z); S.on = false; await d.espera(13);
  { d.controle(false); R.on = false; toca = false; G.some(); P.mostra(false); V.g.visible = true; S.on = true; S.z = R.z; S.lado = R.lado; w.bando.vai(eixo(S.z) - 26, 16, S.z + 30, 1.2, 6); plano((t) => [pt(S.z - 6.5 - t * .4, S.lado - 2.4, 2.6 + t * .5), pt(S.z + 12, 0, 2 + t * .1)], 50); await d.espera(5.4); }
  R = await dentro(S.z); S.on = false; await d.espera(9);
  // o gato sai do mato e cruza a pista
  const zg = R.z + 11.5, g0 = eixo(zg) + 6.2; R.guia = false; R.quer = R.v; d.controle(false); jogador.modo = 'olhar'; toca = false; gato.em(g0, w.relevo(g0, zg), zg, -Math.PI / 2).mostra(true); gato.seguir([[eixo(zg) - 7.5, zg + .6]], 6.2, { piso: (x, z) => Math.abs(x - eixo(z)) < 3.1 ? pt(z)[1] + .02 : w.relevo(x, z) }); jogador.modo = 'parado'; R.on = true;
  d.olharPara([eixo(zg) + 1.5, pt(zg)[1] + .5, zg], .5).catch(() => { }); await d.espera(.75); audio.sfx('miau', gato.p.toArray()); audio.musica(null, .5); await d.espera(.28);
  // o tombo: visto de fora por um instante, e a tela apaga antes do chão
  R.on = false; G.some(); P.mostra(false); V.g.visible = true; S.on = true; S.z = R.z; S.lado = R.lado; S.v = 4.4; V.kim.po = { guitarra: null, cai: 0, k: 12 }; const L0 = S.lado; plano((t) => [pt(S.z + 2.9 - t * .7, L0 - 3, 1.0), pt(S.z + .2, S.lado, .95)], 42); audio.sfx('skate', null, { v: .4 }); audio.sfx('varre', null, { v: .2 });
  await d.anima(.95, (k, r) => { V.kim.po.cai = smooth(r * 1.3); S.lado = L0 - r * r * 1.5; S.v = mix(4.4, 2.2, r); S.rz = Math.sin(r * 9) * .06 * (1 - r) + r * r * .5; w.V = V; });
  ui.preto(d.pretoV = 1); S.fim(); plano(null); audio.sfx('queda'); d.depois(.22, () => audio.sfx('skate', null, { v: .3 })); d.depois(.5, () => audio.corda(43, .25, 0, true)); audio.ambiente({ vento: .2, folhas: .2, passaros: .2 }); await d.espera(.4); save.vida = save.vida - 30; await d.espera(2.8);
}
