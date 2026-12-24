// PEÇAS DO CAPÍTULO 1 — o skate em primeira pessoa, a guitarra nas mãos, Kim filmado na estrada e o encerramento.
import { THREE, clamp, mix, smooth } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import * as F from '../world/moveis.js';
import { criarEstrada, alto, dirDe, eixo, subida } from '../world/estrada.js';
import { criarViajante, rodasSkate } from '../world/viajante.js';
import { garantir, perder } from '../core/inventario.js';
import { braco, percurso } from './comum.js';

const PI = Math.PI, E = Math.exp, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// o que o Kim leva na viagem; quem começa pelo menu 'Cenas' já entra com isso
export const bagagem = (...mais) => garantir('faca', 'guitarra', 'skate', 'roupas', ...mais);
export const depoisDaCidade = () => { bagagem('macas'); perder('frutas'); if (!save.dados.notas.includes('residencia')) save.nota('residencia'); };
// ponto da estrada: 'lado' metros para a esquerda do eixo de quem anda para +z, altura h
export const pt = (z, lado = 0, h = 0) => [eixo(z) + lado, alto(z) + h, z];

// ---------- o skate visto de cima ---------- prancha, rodas e as pernas do Kim. Fica no chão, embaixo da câmera
export function prancha(w) {
  const g = new THREE.Group(), sk = w.movel([0, 0, 0], F.skate), gira = rodasSkate(w, sk), pernas = new THREE.Group(); w.scene.add(g); g.add(sk, pernas); g.rotation.order = 'YXZ';
  const CALCA = 0x2e2b31, perna = (h) => w.movel([0, 0, 0], (b) => { b.tubo([[.03, .06, h], [-.07, -.36, h * .16], [-.03, -.56, .0], [0, -.73, 0]], .062, CALCA, 7); b.box(-.045, -.79, 0, .24, .035, .1, 0xcfc8ba, { top: [.98, .95] }); b.box(-.045, -.755, 0, .22, .07, .09, 0x4a4448, { top: [.62, .8] }); }), e = perna(-.62), t = perna(-.3); e.position.set(.02, .9, .17); t.position.set(.02, .9, -.17); pernas.add(e, t);
  // de pé, sem o skate: as duas pernas vistas de cima, viradas para +z
  const parado = w.movel([0, 0, 0], (b) => { for (const s of [-1, 1]) { b.tubo([[s * .1, 1, -.3], [s * .11, .5, -.06], [s * .12, .1, -.02]], .068, CALCA, 7); b.box(s * .12, .01, .04, .1, .035, .26, 0xcfc8ba); b.box(s * .12, .045, .03, .09, .07, .23, 0x4a4448, { top: [.8, .62] }); } }); g.add(parado); parado.visible = false;
  const o = { g, sk, gira, pernas, parado, fase: 0, rema: 0, em: (x, y, z, ry, roda = 0) => { g.position.set(x, y, z); g.rotation.set(0, ry, 0); if (roda) gira(roda); }, mostra: (on, comPernas = true) => { g.visible = on; pernas.visible = comPernas; parado.visible = false; sk.visible = true; },
    // pé de trás empurrando o chão
    passo: (dt, empurra) => { o.rema = mix(o.rema, empurra ? 1 : 0, 1 - E(-dt * 6)); o.fase += dt * 6.4; const s = Math.sin(o.fase), c = Math.max(0, Math.cos(o.fase)); t.position.set(mix(.02, -.15, o.rema), .9 - .07 * o.rema * (1 - c), -.17 + .1 * o.rema); t.rotation.set(s * .5 * o.rema, 0, 0); } };
  return o;
}

// ---------- usar e guardar o skate ---------- tecla F ou o botão do celular. pode() diz se dá para andar ali; motivo é o que o Kim comenta quando não dá
export function andarDeSkate(d, w, { pode = () => true, motivo = null, comeca = false } = {}) {
  const P = prancha(w); let on = false, k = 0, ocupado = false, som = null, ant = null, vAnt = 0; P.mostra(false); const p = jogador.p;
  const o = { P, get on() { return on; }, ligar, ja(q) { on = q; k = q ? 1 : 0; jogador.montar(q); jogador.alt = q ? 1.6 : 1.52; P.mostra(q); if (q) toca(); } };
  function toca() { som ||= audio.laco('rolamento', { v: 0, lp: 2600, entra: .2 }); }
  function ligar(q) { if (on === q || ocupado) return; on = q; ocupado = true; toca(); if (q) { P.mostra(true, false); audio.sfx('pano', null, { v: .05 }); d.depois(.3, () => { audio.sfx('skate'); }); d.anima(.42, (r) => { k = r; }, (x) => x).then(() => { ocupado = false; if (on) { jogador.montar(true); P.mostra(true); d.anima(.22, (r) => { jogador.alt = 1.52 + .08 * r + Math.sin(r * PI) * .05; }).catch(() => { }); } }, () => { }); } else { jogador.montar(false); P.mostra(true, false); audio.sfx('skate', null, { v: .2 }); d.anima(.2, (r) => { jogador.alt = 1.6 - .08 * r; }).catch(() => { }); d.anima(.42, (r) => { k = 1 - r; }, (x) => x).then(() => { ocupado = false; P.mostra(false); audio.sfx('pano', null, { v: .05 }); }, () => { }); } }
  w.up.push((dt) => {
    const est = d.livre && pode() ? on : null; if (est !== ant) { ant = est; ui.skate(est); } if (on && !ocupado && !pode()) ligar(false); if (!d.livre) jogador.vs *= E(-dt * 5);
    if (!P.g.visible) { som?.vol(0, .2); return; } const f = jogador.skate ? jogador.rumo : jogador.yaw, a = 1 - k, sx = -Math.sin(f), sz = -Math.cos(f); // enquanto pega ou guarda, a prancha vem do lado direito até o chão
    P.em(p.x + sx * (.16 + a * .3) - sz * a * .28, jogador.camY + Math.sin(a * 1.57) * .85, p.z + sz * (.16 + a * .3) + sx * a * .28, f + PI, jogador.vs * dt); P.g.rotation.z = a * 1.3 + jogador.giro * .09; P.g.rotation.x = -a * .9; P.passo(dt, jogador.skate && jogador.vs > .3 && jogador.vs > vAnt + .01); vAnt = jogador.vs; const rua = !['grama', 'terra'].includes(w.superficie(p.x, p.y, p.z)); som?.vol(jogador.skate ? clamp(jogador.vs / 7) * (rua ? .5 : .16) : 0, .15);
  });
  entrada.aoSkate = () => { if (!d.livre || ocupado) return; if (!on && !pode()) { const m = typeof motivo === 'function' ? motivo() : motivo; if (m) d.comentar(m).catch(() => { }); return; } ligar(!on); }; if (comeca) o.ja(true); return o;
}

// ---------- guitarra nas mãos do Kim ---------- mesma posição da noite em que ele tocou no quarto
export function violaoNasMaos(d, w, { bm, be, g = w.movel([0, 0, 0], F.guitarra) }) {
  const vr = { d: 0, e: 0, l: 0, o: 1 }; let vivo = false; g.visible = false;
  const o = { g, bate: (l = 1.5) => { vr.d = 1; vr.l = l - 1.5; }, get fora() { return vr.o; },
    entra: async (s = .8) => { engine.cam.add(g); g.rotation.order = 'XYZ'; g.rotation.set(-.8, 0, 1.25); g.visible = true; bm.por([.34, -.25, -.46], [-.35, .6, -.1]); be.por([-.3, -.27, -.58], [.5, -.25, -2.7]); if (!vivo) { vivo = true; d.processo((dt) => { if (!vivo) return true; vr.d = Math.max(0, vr.d - dt * 4.5); vr.e = mix(vr.e, vr.l, 1 - E(-dt * 9)); const q = Math.sin(vr.d * PI), r = Math.sin(engine.t * 1.3) * .004 - vr.o * .6; bm.position.set(.34 - q * .006, -.25 - q * .03 + r, -.46 + q * .012); bm.rotation.x = -.35 - q * .14; be.position.set(-.3 + vr.e * .034, -.27 - vr.e * .012 + r, -.58 + vr.e * .008); g.position.set(.5, -.36 + r, -.52); }).catch(() => { }); } const a = vr.o; await d.anima(s, (k) => { vr.o = mix(a, 0, k); }); },
    sai: async (s = .7) => { const a = vr.o; await d.anima(s, (k) => { vr.o = mix(a, 1, k); }); o.some(); }, some: () => { vr.o = 1; vivo = false; bm.some(); be.some(); g.visible = false; } };
  return o;
}

// ---------- andando pela estrada em primeira pessoa ---------- segue o asfalto; com guia = true a pessoa escolhe o lado e o ritmo, e olha em volta à vontade
export function rodando(d, w, P, { z = 0, lado = -1.2, v = 5, vira = 1.1 } = {}) {
  const R = { z, lado, ql: lado, v, quer: v, alt: 1.6, guia: false, on: true, tomba: 0 }, som = audio.laco('rolamento', { v: 0, lp: 2600, entra: .3 }); let h0 = null;
  const passo = (dt) => {
    if (!R.on) { som.parar(.3); return true; } if (R.guia) { const [ix, iy] = entrada.mover(); R.ql = clamp(R.ql - ix * dt * 2, -2.3, 2.3); R.quer = 5.2 + iy * 1.7 + (entrada.correndo() ? 1 : 0); }
    R.v += clamp(R.quer - R.v, -3 * dt, 2 * dt); const l0 = R.lado; R.lado = mix(R.lado, R.ql, 1 - E(-dt * 1.7)); R.z += R.v * dt; const dl = (R.lado - l0) / Math.max(dt, .001), h = dirDe(R.z) + Math.atan2(dl, Math.max(2, R.v)) * .8, y = alto(R.z) - (Math.abs(R.lado) > 3.4 ? .03 : 0), x = eixo(R.z) + R.lado, yaw = h + PI; if (h0 !== null) jogador.yaw += Math.atan2(Math.sin(yaw - h0), Math.cos(yaw - h0)); h0 = yaw;
    jogador.p.set(x, y, R.z); jogador.camY = y; jogador.alt = R.alt; jogador.fx = [x, y + R.alt + Math.sin(engine.t * 5.3) * .004 * clamp(R.v / 4), R.z]; if (jogador.modo === 'olhar') jogador.lim = { y: yaw, p: -.05, dy: vira, dp: .9 }; jogador.roll = mix(jogador.roll, clamp(dl * .035, -.09, .09) + R.tomba, 1 - E(-dt * 9)); P.em(x + Math.sin(h) * .16, y, R.z + Math.cos(h) * .16, h, R.v * dt); P.g.rotation.x = -subida(R.z); P.passo(dt, R.v < R.quer - .15); som.vol(clamp(R.v / 7) * .5, .2);
  };
  engine.ajustaFov(68); passo(.0001); jogador.modo = 'olhar'; jogador.lim = null; jogador.yaw = h0; jogador.pitch = -.05; passo(.0001); jogador.aplicar(0); d.processo(passo).catch(() => { }); return R;
}

// ---------- Kim filmado ---------- V anda sozinho pela estrada; filma(d) segue uma função [posição, alvo] do tempo.
// Só há uma por mundo: cenas seguidas no mesmo lugar desligam a câmera que a anterior deixou ligada
export function filma(d) { const cam = engine.cam, w = d.w; let f = null, t = 0; w.corta?.(); w.corta = () => { f = null; }; w.up.push((dt) => { if (!f) return; t += dt; const [p, a] = f(t); cam.position.set(p[0], p[1] + Math.sin(engine.t * .8) * .008, p[2]); cam.up.set(0, 1, 0); cam.lookAt(...a); }); return (g, fov) => { if (!g) { f = null; return; } jogador.cutscene(); f = g; t = 0; engine.ajustaFov(fov); }; }
export function andaNaEstrada(d, w, V, { z = 0, lado = -1.2, v = 5.2 } = {}) {
  const S = { z, lado, v, on: true }, som = audio.laco('rolamento', { v: 0, lp: 2400, entra: .5 }); let rem = 3; V.g.rotation.order = 'YXZ';
  const passo = (dt) => { if (!S.on) { som.parar(.3); return true; } S.z += S.v * dt; V.g.position.set(...pt(S.z, S.lado)); V.g.rotation.set(-subida(S.z), dirDe(S.z), S.rz || 0); V.gira(S.v * dt); rem -= dt; if (rem < 0) { V.kim.po.rema = !V.kim.po.rema; rem = V.kim.po.rema ? 1.9 : 3.5 + Math.random() * 3; } som.vol(.22, .3); }; w.up.push((dt) => { if (S.on) passo(dt); }); S.fim = () => { S.on = false; som.parar(.4); }; passo(.0001); return S;
}

// pega o skate do chão, dá uma corridinha com ele na mão, larga e sobe. dir = [dx, dz] da corrida
export async function correESobe(d, w, bm, sk, P, dir, { corrida = 4.2 } = {}) {
  const p = jogador.p, cam = engine.cam; jogador.modo = 'parado'; await d.olharPara([sk.position.x, sk.position.y + .05, sk.position.z], .7); bm.por([.3, -.5, -.3], [.2, .1, 0]); const a0 = jogador.alt; d.anima(.45, (k) => { jogador.alt = mix(a0, 1.05, k); }).catch(() => { }); await bm.ir(d, .45, [.1, -.26, -.55], [-.3, .1, 0]); audio.sfx('pega'); cam.updateMatrixWorld(); cam.attach(sk); const s0 = sk.position.clone(), q0 = sk.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(.5, .25, 1.35)); d.anima(.6, (k) => { sk.position.lerpVectors(s0, V3(.44, -.42, -.5), k); sk.quaternion.slerpQuaternions(q0, q1, k); }).catch(() => { }); bm.ir(d, .6, [.36, -.3, -.46], [-.1, .1, -.5]).catch(() => { }); await d.anima(.6, (k) => { jogador.alt = mix(1.05, 1.52, k); });
  const n = Math.hypot(...dir), dx = dir[0] / n, dz = dir[1] / n; await d.olharPara([p.x + dx * 8, p.y + 1.45, p.z + dz * 8], .7); jogador.modo = 'parado'; await percurso(d, [[p.x + dx * corrida * .5, p.z + dz * corrida * .5], [p.x + dx * corrida, p.z + dz * corrida]], 3.7, { corre: true, pitch: -.12 });
  // larga a prancha à frente e pula em cima, sem parar
  audio.sfx('pano', null, { v: .05 }); const s1 = sk.position.clone(); d.depois(.24, () => audio.sfx('skate')); bm.ir(d, .4, [.4, -.6, -.3], [.2, .1, 0]).then(() => bm.some(), () => { }); await d.anima(.3, (k) => { sk.position.lerpVectors(s1, V3(.12, -1.35, -.55), k); sk.quaternion.slerpQuaternions(q1, new THREE.Quaternion().setFromEuler(new THREE.Euler(-jogador.pitch, PI, 0)), k); p.x += dx * .1; p.z += dz * .1; jogador.alt = 1.52 + Math.sin(k * 1.57) * .1; }); cam.remove(sk); sk.visible = false; P.mostra(true); return [dx, dz];
}

// ---------- a câmera que encontra a bolsa ---------- composição dos dois encerramentos
export async function encerramento(d, gatos) {
  const w = d.mundo(criarEstrada({ mata: true, frente: true })), V = criarViajante(w, { gatos, tocando: false }), S = andaNaEstrada(d, w, V, { z: 24, v: 5 }), plano = filma(d), B = V.bolsa, bp = V3(), bf = V3(), dir = V3(0, 0, -1); w.V = V; V.luz(.16); ui.tarefas('', null); ui.skate(null); w.kim = V.kim; V.kim.humor(.5); audio.ambiente({ vento: .4, folhas: .5, passaros: .8 }); audio.musica('companhia', 2); let perto = 0, longe = 0, treme = 0, abre = 0; w.fim = { get perto() { return perto; }, get longe() { return longe; } };
  w.up.push((dt) => { treme = Math.max(0, treme - dt); B.g.rotation.z = Math.sin(engine.t * 21) * .035 * Math.min(1, treme * 2); B.g.rotation.x = .05 + Math.sin(engine.t * 13) * .02 * Math.min(1, treme * 2); B.abre(abre); });
  const q = (dt) => { B.g.updateWorldMatrix(true, false); B.g.getWorldPosition(bp); bp.y += .34; B.g.getWorldDirection(bf); bf.y = 0; bf.normalize(); dir.lerp(bf, 1 - E(-dt * 2)).normalize(); };
  let ult = 0; plano((t) => { q(Math.max(.001, t - ult)); ult = t; const a = pt(S.z - 6.4 - longe * 13, S.lado + 1.6 - longe * 2.4, 2.1 + longe * 3.6), k = smooth(perto), L = 1.12 + Math.sin(t * .4) * .03, b = [bp.x + dir.x * L + dir.z * .22, bp.y + .2, bp.z + dir.z * L - dir.x * .22], f = pt(S.z + 1.5 + longe * 5, S.lado, 1.25 + longe * .3); return [[0, 1, 2].map((i) => mix(a[i], b[i], k)), [0, 1, 2].map((i) => mix(f[i], [bp.x, bp.y - .04, bp.z][i], k))]; }, 42);
  await d.clarear(1.6); await d.espera(2.6); d.anima(5.4, (k) => { perto = k; }).catch(() => { }); await d.espera(4.4); treme = 1.3; audio.sfx('pano', null, { v: .05 }); await d.espera(1.9); treme = 1; audio.sfx('pano', null, { v: .06 }); await d.espera(.7);
  d.anima(.9, (k) => { abre = k * .48; }).catch(() => { }); await d.espera(.35); B.bichos[0].sai(1); await d.espera(1.3); if (gatos > 1) { treme = .7; B.bichos[1].sai(1); await d.espera(1.2); } B.bichos[0].miau(); await d.espera(1.6); if (gatos > 1) { B.bichos[1].miau(); await d.espera(1.2); } return { w, V, S, B, afasta: (s) => { d.anima(s * .55, (k) => { perto = 1 - k; }).catch(() => { }); return d.anima(s, (k) => { longe = k; }); } };
}
// quantos gatos estão com ele: quem voltou pegou só o primeiro sem perceber; quem seguiu ganhou os dois
export const nGatos = () => save.dados.rumo === 'voltar' ? 1 : 2;
export const altura = (d, h, s) => { const a = jogador.alt; return d.anima(s, (k) => { jogador.alt = mix(a, h, k); }); };
export { braco };
