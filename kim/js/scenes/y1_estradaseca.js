// CAPÍTULO 2 (segunda metade), CENA 1 — ainda na estrada, logo depois do "CONTINUA". A paisagem seca aos poucos e a música vai junto.
import { mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { perder } from '../core/inventario.js';
import { FIM, criarSeca, seca } from '../world/estradaseca.js';
import { eixo } from '../world/estrada.js';
import { criarViajante } from '../world/viajante.js';
import { SECA as T } from '../content/vilarejo.js';
import { andaNaEstrada, depoisDaCidade, filma, nGatos, prancha, pt, rodando } from './v0_comum.js';
import { V3, kim } from './x0_fuga.js';

export const mochilaCheia = () => { if (!save.dados.rumo) save.rumo('seguir'); depoisDaCidade(); perder('roupas'); ui.skate(null); ui.marcos([]); ui.crono(null); ui.alerta(0); };
export async function estradaSeca(d) {
  ui.preto(d.pretoV = 1); ui.tarefas('', null); entrada.aoSkate = null; mochilaCheia(); const n = nGatos();
  if (d.antes === 'escapada') { await d.espera(.4); ui.titulo(T.continua); await d.espera(3.4); ui.titulo(null); await d.espera(1.5); }
  const w = d.mundo(criarSeca()), V = criarViajante(w, { gatos: n, tocando: false }), S = andaNaEstrada(d, w, V, { z: -34, v: 5.4 }), plano = filma(d), B = V.bolsa; w.V = V; w.gatos = n; V.luz(.16); V.kim.humor(.2); w.up.push(() => B.abre(.5)); for (const b of B.bichos) b.sai(1);
  // o som também seca: somem os pássaros, depois as folhas, e fica o vento
  let k0 = -1; w.up.push(() => { const k = seca(engine.cam.position.z), q = Math.round(k * 25) / 25; w.tom(k); if (q === k0) return; k0 = q; audio.nivel('passaros', .8 * Math.max(0, 1 - q * 1.7)); audio.nivel('folhas', .35 * (1 - q)); audio.nivel('vento', mix(.45, .62, q)); }); audio.ambiente({ vento: .45, folhas: .35, passaros: .8 }); audio.musica('rareia', 1.5);
  plano((t) => [pt(S.z - 5.4 + t * .1, S.lado + 1.9, 2.15), pt(S.z + 9, S.lado, 1.35)], 48); await d.clarear(2); await d.espera(3.6);
  { const bp = V3(), bf = V3(); plano((t) => { B.g.updateWorldMatrix(true, false); B.g.getWorldPosition(bp); B.g.getWorldDirection(bf); bf.y = 0; bf.normalize(); return [[bp.x + bf.x * 1.35 + bf.z * (.5 - t * .05), bp.y + .52, bp.z + bf.z * 1.35 - bf.x * (.5 - t * .05)], [bp.x, bp.y + .3, bp.z]]; }, 40); } await d.espera(3.4);
  // a câmera entra nos olhos dele
  const P = prancha(w); P.mostra(false); { let k = 0; plano(() => { const a = pt(S.z - 3.1, S.lado + 1.5, 1.95), m = pt(S.z - .5, S.lado + .75, 1.8), o = pt(S.z, S.lado, 1.6), q = 1 - k; V.g.visible = k < .8; return [[0, 1, 2].map((i) => a[i] * q * q + 2 * m[i] * q * k + o[i] * k * k), pt(S.z + mix(4, 12, k), S.lado, 1.35)]; }, 46); await d.anima(2.2, (x) => { k = x; engine.ajustaFov(mix(46, 68, x)); }); }
  plano(null); S.fim(); V.g.visible = false; P.mostra(true); const R = rodando(d, w, P, { z: S.z, v: S.v }); w.R = R; R.guia = true; jogador.modo = 'olhar'; ui.livre(true); const mia = (i) => audio.sfx('miau', [jogador.p.x, jogador.p.y + 1.1, jogador.p.z - .5], { k: i ? 1.55 : 1 });
  await d.ate(() => R.z > 14); await d.falar(kim(T.velho)); d.depois(1.2, () => mia(0)); if (n > 1) d.depois(3, () => mia(1));
  await d.ate(() => R.z > 236); await d.falar(kim(T.hm)); await d.ate(() => R.z > FIM - 22); R.guia = false; ui.livre(false); R.ql = -.8; R.quer = 3.4; const olha = (x, y, z, s) => { const [a, b] = jogador.mirar(x, y, z), y0 = jogador.yaw, p0 = jogador.pitch, g = Math.atan2(Math.sin(a - y0), Math.cos(a - y0)); return d.anima(s, (k) => { jogador.yaw = y0 + g * k; jogador.pitch = mix(p0, b, k); }); }; await olha(eixo(450), 2.4, 450, 1.6); await d.falar(kim(T.lugar)); await d.espera(1.2);
  await d.escurecer(2.2); R.on = false; ui.tarefas('', null); await d.espera(.5);
}
