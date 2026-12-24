// PEÇAS COMUNS ÀS CENAS — braço do Kim em primeira pessoa e objetos examináveis da casa.
import { THREE, mix, novoMatPersonagem } from '../core/kit.js';
import { engine, toque } from '../core/engine.js';
import { save } from '../core/save.js';
import { audio } from '../core/audio.js';
import { jogador } from '../core/player.js';
import { entrada } from '../core/input.js';
import { ui } from '../core/ui.js';
import { Malha } from '../world/corpo.js';
import { OBJETOS } from '../content/dialogos.js';

// braço visível na câmera. mostrar/esconder com d.anima; pos em coordenadas da câmera
export function braco(w, { lado = 1, manga = 0x211e24, pele = 0xc6a08a, nua = false, machucado = false, punho = false } = {}) {
  const m = new Malha(4), g = new THREE.Group(), mat = novoMatPersonagem(); m.w = 'hips';
  if (nua) m.tubo([{ p: [0, 0, 420], a: 30, b: 32 }, { p: [0, -4, 200], a: 26, b: 28 }, { p: [0, 0, 18], a: 16, b: 21 }], pele, { n: 8 }); else { m.tubo([{ p: [0, 0, 420], a: 40, b: 44 }, { p: [0, -6, 200], a: 38, b: 40 }, { p: [0, -2, 44], a: 34, b: 35 }, { p: [0, 0, 30], a: 27, b: 28 }], manga, { n: 8, j: .1 }); m.tubo([{ p: [0, 0, 36], a: 25, b: 26 }, { p: [0, 0, 8], a: 22, b: 23 }], manga, { n: 8 }); }
  m.caixa([0, 0, -22], [52, 27, 66], pele, { top: [.9, .92] }); if (punho) { for (let i = 0; i < 4; i++) { const x = -19 + i * 12.8; m.caixa([x, -4, -61], [12, 26, 22], pele, { r: [-.1, 0, 0] }); m.caixa([x, -21, -45], [11.5, 15, 30], pele, { r: [.12, 0, 0] }); } m.caixa([-lado * 24, -19, -44], [30, 15, 17], pele, { r: [0, lado * .5, 0] }); } else for (let i = 0; i < 4; i++) { const x = -19 + i * 12.8, l = [32, 38, 36, 27][lado > 0 ? 3 - i : i]; m.caixa([x, -2, -54 - l / 2 + 4], [11.5, 20, l], pele, { r: [-.2, 0, 0] }); m.caixa([x, -9 - 2, -54 - l - 8], [11, 17, 26], pele, { r: [-.75, 0, 0] }); } if (!punho) m.caixa([-lado * 32, -6, -32], [17, 19, 46], pele, { r: [-.1, lado * .55, 0] }); if (!punho) m.caixa([-lado * 40, -9, -60], [14, 16, 26], pele, { r: [-.3, lado * .1, 0] });
  if (machucado) for (let i = 0; i < 9; i++) m.caixa([-14 + (i * 37 % 30), -14.6, -8 - (i * 23 % 36)], [3 + i % 3 * 2, 1.4, 9 + i % 4 * 4], i % 3 ? 0x9c4a3c : 0x7d2f29, { r: [0, .4 + (i % 3) * .2, 0] });
  const geo = m.geo(.00173); geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight'); const q = new THREE.Mesh(geo, mat); q.frustumCulled = false; q.receiveShadow = true; g.add(q); g.visible = false; g.mat = mat; w.scene.add(engine.cam); engine.cam.add(g); w.descarte.push(() => { engine.cam.remove(g); geo.dispose(); mat.dispose(); });
  g.luz = () => { if (!w.baker) return; const p = engine.cam.position, [a, l] = w.baker.sonda(p.x, p.y - .2, p.z); mat.userData.u.uAo.value = Math.max(a, .7); mat.userData.u.uBk.value.setRGB(...l.map((v) => Math.max(v, .14))); };
  g.ir = (d, dur, p, r = [0, 0, 0], de) => { g.luz(); g.visible = true; const P = de ? de : [g.position.x, g.position.y, g.position.z], R = [g.rotation.x, g.rotation.y, g.rotation.z]; return d.anima(dur, (k) => { g.position.set(mix(P[0], p[0], k), mix(P[1], p[1], k), mix(P[2], p[2], k)); g.rotation.set(mix(R[0], r[0], k), mix(R[1], r[1], k), mix(R[2], r[2], k)); }); };
  g.por = (p, r = [0, 0, 0]) => { g.position.set(...p); g.rotation.set(...r); g.visible = true; g.luz(); }; g.some = () => { g.visible = false; }; return g;
}
export const olhos = (d, de, ate, s) => d.anima(s, (k) => { engine.lid = mix(de, ate, k); });

// de uma noite para a manhã seguinte: só o escuro, os grilos sumindo e os primeiros pássaros
export async function outroDia(d, s = 3) { ui.preto(d.pretoV = 1); ui.tarefas('', null); audio.musica(null, 5); audio.ambiente({ grilos: .2, sala: .3 }); await d.espera(s * .5); audio.ambiente({ sala: .5, passaros: .5, vento: .2 }); await d.espera(s * .5); }

// objetos examináveis da casa
// textos: outra tabela {chave: [manhã, tarde, noite]} que troca as descrições (dias seguintes); vez = coluna.
// Sem texto novo, vale a descrição original; de noite só aparece o que tem texto próprio.
export function objetosCasa(d, w, volta, { textos = null, vez = 0, sem = [], mudo = false } = {}) {
  const Q = 3, P = { camaIrmao: [4.0, Q + .5, 7.1, .7], camaKim: [.62, Q + .5, 7.0, .7], guitarra: [.6, Q + .55, 6.03, .35], pc: [4.25, Q + .98, 4.35, .35], posters: [.05, Q + 1.95, 7.2, .5], quadros: [4.45, Q + 1.8, 4.75, .4], armario: [1.0, Q + 1.1, 3.2, .7], estanteQ: [.25, Q + .8, 4.7, .5], mochilaIrmao: [4.2, Q + .4, 5.75, .35], janelaQ: [2.3, Q + 1.45, 8.45, .6], espelho: [6.8, Q + 1.55, 3.72, .3], chuveiro: [5.3, Q + 1.1, 4.7, .5], vaso: [6.4, Q + .5, 5.0, .35], fotos: [7.35, Q + 1.42, .05, .5], plantaC: [10.2, Q + 1, 2.2, .35], sofa: [2.3, .5, 7.4, .8], tv: [2.3, .85, 3.3, .6], estante: [.25, 1.1, 2.7, .6], relogio: [.05, 1.85, 3.2 + .0, .25], sapatos: [6.1, .35, 7.5, .5], casacos: [6.3, 1.25, 7.5, .5], frutas: [10.7, 1.02, 1.6, .3], geladeira: [7.2, 1.2, 1.0, .5], fogao: [9.52, .95, .4, .35], piaCoz: [8.75, .98, .3, .35], cafeteira: [7.5, 1.08, .3, .22], calendario: [6.6, 1.55, 2.35, .3], portaServico: [10.9, 1.05, 4.1, .5], janelaS: [2.2, 1.5, 8.45, .6], mesa: [8.9, .8, 6.1, .6], camaPais: [9.2, Q + .5, 7.6, .7], comodaPais: [10.65, Q + 1, 5.15, .5], janelaP: [9, Q + 1.5, 8.45, .6], roupasPais: [8.4, Q + .1, 5.0, .6] };
  for (const k in P) { if (sem.includes(k)) continue; const [rot, manha, tarde] = OBJETOS[k] || ['Olhar'], T = textos && k in textos ? textos[k][vez] : undefined, txt = T !== undefined ? T : vez === 2 ? null : volta ? tarde || manha : manha; if (!txt) continue; const [x, y, z, tam] = P[k]; w.interagir({ id: k, pos: [x, y, z], tam, raio: k === 'posters' || k === 'quadros' ? 2.3 : 2, rotulo: k === 'guitarra' && mudo ? 'Olhar' : rot, ativo: () => !w.ocultos?.has(k), acao: async () => { if (k === 'guitarra' && !mudo) { audio.sfx('guitarra'); await d.espera(.9); } if (k === 'geladeira') audio.sfx('geladeira', P[k]); if (k === 'pc') audio.sfx('tecla', P[k]); if (k === 'portaServico') audio.sfx('trancada', P[k]); if (k === 'frutas') audio.sfx('fruta', P[k]); if (k === 'estante' || k === 'estanteQ') audio.sfx('livro', P[k]); await d.comentar(txt); } }); }
}
export const portaLivre = (d, w, id, antes) => { const o = w.portas[id]; const i = w.interagir({ id: 'porta-' + id, pos: o.meio, tam: .45, raio: 1.9, rotulo: () => o.aberta ? 'Fechar' : 'Abrir', acao: async () => { if (antes && !o.aberta) { const r = await antes(o); if (r === false) return; } o.abrir(!o.aberta); } }); i.segue = (p) => { const L = .44, a = o.g.rotation.y; p.set(o.g.position.x + Math.cos(a) * L * 1.5, o.meio[1], o.g.position.z - Math.sin(a) * L * 1.5); }; return i; };
// som ambiente da casa muda conforme o cômodo
export function somCasa(w, { noite = false } = {}) { audio.ambiente({ sala: .7, vento: .2, passaros: noite ? 0 : .5, geladeira: 0, relogio: .4, grilos: noite ? .6 : 0 }); w.up.push(() => { const p = engine.cam.position, em = p.y < 2.6; audio.nivel('geladeira', em && p.x > 6.4 ? Math.max(0, Math.round((1 - Math.hypot(p.x - 6.9, p.z - 1) / 7) * 5) / 5) : 0); audio.nivel('relogio', em && p.x < 6.6 ? 1 : .15); }); }
// celular na mão do Kim: { pega(), guarda() }
export function telefone(d, w, br) {
  const cel = w.movel([0, -30, 0], (b) => b.box(0, 0, 0, .075, .15, .01, 0x1a171c, { occ: false })), tl = w.movel([0, -30, 0], (b) => b.box(0, .007, 0, .066, .136, .002, 0x8fb0bf, { occ: false }), { luz: true }), g = new THREE.Group(); g.add(cel, tl); cel.position.set(0, 0, 0); tl.position.set(0, 0, .0055); g.position.set(-.025, .02, -.12); g.rotation.set(-.45, .15, 0);
  return { async pega() { br.add(g); br.por([.34, -.55, -.25], [.4, .1, 0]); audio.sfx('pano', null, { v: .05 }); await br.ir(d, .7, [.1, -.2, -.36], [.45, .15, 0]); }, async guarda() { await br.ir(d, .6, [.35, -.6, -.2], [.4, .1, 0]); br.some(); br.remove(g); } };
}
// conversa em roda: quem escuta olha para quem fala; quem fala olha para o Kim ou para um dos outros
export async function conversa(d, linhas, { entre = [], comKim = false } = {}) {
  let ant = null; for (const l of linhas) { const p = d.quem[l[0]]; entre.forEach((q) => { if (q !== p) q.olhar(p ? () => p.posCabeca() : () => engine.cam.position); }); if (p) { const o = entre.find((q) => q !== p && q !== ant) || entre[0]; p.olhar(comKim ? () => engine.cam.position : () => o.posCabeca()); await d.olharPara(p.posCabeca(), .45); ant = p; } await d.falar([l], { fecha: false }); }
  ui.semFala();
}
export const risada = (d, quem) => quem.forEach((p, i) => { p.riso = 1.5; d.depois(i * .2, () => audio.sfx('riso', p.posCabeca().toArray(), { v: .28, rate: [1.05, .95, 1.16, 1.1][i % 4] })); });
// Kim anda sozinho até um ponto (com passos), olhando para onde precisa
export async function caminhar(d, x, z, vel = 1.8, olha = null) {
  const p = jogador.p, a = p.clone(), L = Math.hypot(x - a.x, z - a.z), T = Math.max(.3, L / vel); jogador.modo = 'parado'; if (olha) d.olharPara(olha, Math.min(T, 1.2)).catch(() => { }); let andou = 0; await d.anima(T, (k, r) => { p.set(mix(a.x, x, k), a.y, mix(a.z, z, k)); const v = Math.sin(r * 3.14) * vel; andou += v / 30; if (andou > .74) { andou = 0; audio.passo(d.w.superficie(p.x, p.y, p.z), .6); } engine.cam.position.y += Math.sin(r * T * 9) * .008; }); if (olha) await d.olharPara(olha, .35);
}
// espera a pessoa confirmar algo na tela (tecla, clique ou toque), com o nome da ação visível
export async function confirmar(d, rotulo, sel) {
  let ok = false; const f = () => { ok = true; }, b = sel && ui.$(sel); b?.addEventListener('click', f); ui.livre(true); d.dicaFixa = true; entrada.pega('e'); if (b) entrada.destravar(); try { await d.ate(() => { ui.dica(rotulo); d._av = f; return ok || entrada.pega('e'); }); } finally { b?.removeEventListener('click', f); d.dicaFixa = false; d._av = null; ui.dica(null); ui.livre(false); entrada.travar(); }
}
// Kim vai sozinho por uma lista de pontos [x, z], virando o rosto para onde anda. corre = passadas de corrida
export async function percurso(d, pts, vel = 1.7, { corre = false, vira = true, pitch = null, aoAndar = null, pare = null } = {}) { // pare(): interrompe o percurso no meio
  const p = jogador.p; jogador.modo = 'parado'; let i = 0, v = 0, pa = 0;
  await d.ate((dt) => { if (pare?.()) return true; const [x, z] = pts[i], dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), ult = i === pts.length - 1; v = mix(v, ult && !corre ? Math.min(vel, l * 3 + .35) : vel, 1 - Math.exp(-dt * 6)); const s = Math.min(l, v * dt); if (l > .001) { p.x += dx / l * s; p.z += dz / l * s; } p.y = jogador.chao(d.w, p.x, p.y + .1, p.z);
    if (vira && l > .15) { let g = Math.atan2(-dx, -dz) - jogador.yaw; g = Math.atan2(Math.sin(g), Math.cos(g)); jogador.yaw += g * (1 - Math.exp(-dt * (corre ? 7 : 3.4))); } if (pitch !== null) jogador.pitch = mix(jogador.pitch, pitch, 1 - Math.exp(-dt * 4)); jogador.passo += s; jogador.bob = corre ? 1.1 : .5; pa += s; if (pa > (corre ? 1.05 : .74)) { pa = 0; audio.passo(d.w.superficie(p.x, p.y, p.z), corre ? 1 : .6); } aoAndar?.(p, dt); if (l - s < .12) i++; return i >= pts.length; });
}
// o celular toca até a pessoa atender; depois vai para o ouvido
export async function atender(d, br, cel, nome) {
  audio.sfx('toque'); audio.sfx('vibra'); await d.espera(.9); d.controle(false); await cel.pega(); ui.celular(nome, 'Chamando…'); let foi = false, t = .4; ui.livre(true); d.dicaFixa = true; entrada.pega('e'); try { await d.ate((dt) => { ui.dica('Atender'); d._av = () => { foi = true; }; t -= dt; if (t <= 0) { t = 1.9; audio.sfx('toque'); audio.sfx('vibra'); } if (entrada.pega('e')) foi = true; return foi; }); } finally { d.dicaFixa = false; d._av = null; ui.dica(null); ui.livre(false); }
  audio.sfx('atende'); ui.celular(nome, 'Em ligação'); await ouvido(d, br);
}
export const ouvido = (d, br, s = .7) => br.ir(d, s, [.24, -.02, -.12], [.9, .35, .1]);
// pega um objeto do chão, traz para perto e deixa girar à vontade (mouse, dedo ou setas). aoVer(lado) avisa quando a frente ou o verso aparece
export async function examinar(d, w, g, { dist = .4, rotulo = 'Devolver', aoVer = null } = {}) {
  const cam = engine.cam, p0 = g.position.clone(), q0 = g.quaternion.clone(), fim = new THREE.Vector3(0, .015, -dist), Q1 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), n = new THREE.Vector3(); d.controle(false); await d.olharPara(p0, .7); audio.sfx('pega', p0.toArray()); await d.anima(.6, (k) => { jogador.alt = mix(1.52, 1.05, k); }); cam.updateMatrixWorld(); cam.attach(g);
  const a = g.position.clone(), qa = g.quaternion.clone(); await d.anima(1.3, (k) => { g.position.lerpVectors(a, fim, k); g.quaternion.slerpQuaternions(qa, Q1, k); jogador.alt = mix(1.05, 1.52, k); });
  let sai = false, fala = false, vx = 0, vy = 0; const visto = {}, conta = { frente: 0, verso: 0 }; entrada.limpar(); entrada.girando = true; document.body.classList.add('gira'); ui.livre(true); ui.legenda(toque ? 'Arraste para girar.' : 'Mova o mouse para girar.'); d.dicaFixa = true;
  const avisa = async (l) => { fala = true; try { await aoVer?.(l); } catch { } fala = false; entrada.pega('e'); };
  try { await d.ate((dt) => {
    const [dx, dy] = entrada.olhar(), [ix, iy] = entrada.mover(), k = 1 - Math.exp(-dt * 14); vx = mix(vx, dx * 2.1 / Math.max(dt, .008) + ix * 2.2, k); vy = mix(vy, dy * 2.1 / Math.max(dt, .008) - iy * 2.2, k); vx = Math.max(-14, Math.min(14, vx)); vy = Math.max(-14, Math.min(14, vy)); g.quaternion.premultiply(Q1.setFromAxisAngle(Y, vx * dt)).premultiply(Q1.setFromAxisAngle(X, vy * dt)).normalize(); g.position.set(Math.sin(engine.t * .8) * .002, .015 + Math.sin(engine.t * 1.3) * .002, -dist);
    n.set(0, 0, 1).applyQuaternion(g.quaternion); for (const [l, s] of [['frente', n.z], ['verso', -n.z]]) if (s > .72) { conta[l] += dt; if (conta[l] > .7 && !visto[l]) { visto[l] = true; avisa(l); } }
    ui.dica(fala ? null : rotulo); if (!fala && entrada.pega('e')) sai = true; return sai; }); }
  finally { entrada.girando = false; document.body.classList.remove('gira'); ui.legenda(null); d.dicaFixa = false; ui.dica(null); ui.livre(false); }
  const b = g.position.clone(), qb = g.quaternion.clone(); await d.anima(.45, (k) => { jogador.alt = mix(1.52, 1.1, k); }); cam.updateMatrixWorld(); w.scene.attach(g); const c = g.position.clone(), qc = g.quaternion.clone(); void b; void qb; await d.anima(.7, (k) => { g.position.lerpVectors(c, p0, k); g.quaternion.slerpQuaternions(qc, q0, k); }); audio.sfx('pega', p0.toArray(), { v: .1 }); await d.anima(.45, (k) => { jogador.alt = mix(1.1, 1.52, k); }); d.controle(true); return visto;
}
// CRISE DE ANSIEDADE, pelos olhos do Kim: o coração acelera, a vista embaça e fecha pelas bordas, as mãos tremem
// e um chiado vai cobrindo tudo até ele fechar os olhos. Devolve { passa(s) }, que alivia os sintomas em s segundos.
export async function crise(d, { pai, mae, br, be, dur = 11.5 }) {
  const w = d.w, g0 = w.grade, f0 = engine.fov, zum = audio.laco('chiado', { v: .012, lp: 9500, entra: .4 }), ar = audio.laco('folego', { v: .12, lp: 2600, entra: .5 }); let t = 0, prox = 0, bat = 0, u = 0, alivio = 0, on = true; w.sintomas = () => ({ u, bat, blur: engine.blur });
  for (const k of ['relogio', 'sala', 'geladeira', 'vento', 'grilos']) audio.nivel(k, 0); // o resto do mundo some
  d.processo((dt) => {
    t += dt; u = Math.min(1, t / dur) * (1 - alivio); prox -= dt; bat *= Math.exp(-dt * 6.5);
    if (prox <= 0) { prox = mix(.84, .33, Math.min(1, t / dur)) + alivio * .3; bat = 1; audio.sfx('coracao', null, { v: mix(.3, .8, u) }); if (on) { zum.vol(.012 + .15 * u * u, .5); ar.vol(.12 + .4 * u, .5); } }
    engine.blur = u * (2.3 + Math.sin(t * 1.6) * .8 + bat * 1.1); w.grade = { ...g0, vin: mix(g0.vin ?? .5, 1.3, u) + bat * .14 * u, sat: mix(g0.sat ?? .86, .3, u), expo: (g0.expo ?? 1) * mix(1, .84, u) }; jogador.tremor = .001 + .0055 * u; jogador.roll = Math.sin(t * 1.1) * .045 * u; if (on) engine.ajustaFov(f0 - u * 6 - bat * 1.4 * u); return alivio >= 1;
  }).catch(() => { });
  // não consegue desviar os olhos do pai, depois da mãe
  const vira = async (q, s) => { const c = typeof q === 'function' ? q() : q; await d.olharPara(c, s); jogador.modo = 'parado'; }; const segue = (s) => d.anima(s, () => { const c = pai(), [a, b] = jogador.mirar(c.x, c.y - .3, c.z); jogador.yaw += Math.atan2(Math.sin(a - jogador.yaw), Math.cos(a - jogador.yaw)) * .14; jogador.pitch += (b - jogador.pitch) * .14; }); await segue(2.4); await vira(mae, 1.5); await d.espera(1.5);
  // olha as próprias mãos tremendo
  const M = [[.13, -.17, -.4], [.32, .22, 2.85]], treme = { v: 0 }; br.por([.36, -.6, -.3], [.3, .3, 2.9]); be.por([-.36, -.6, -.3], [.3, -.3, -2.9]); br.ir(d, 1, ...M).catch(() => { }); be.ir(d, 1, [-M[0][0], M[0][1], M[0][2]], [.32, -.22, -2.85]).then(() => { treme.v = 1; }, () => { }); const p0 = jogador.pitch; await d.anima(1.1, (k) => { jogador.pitch = mix(p0, -.42, k); });
  d.processo(() => { if (treme.v === 2 || !on) return true; if (!treme.v) return; const q = () => (Math.random() - .5) * .011; br.position.set(M[0][0] + q(), M[0][1] + q(), M[0][2]); be.position.set(-M[0][0] + q(), M[0][1] + q(), M[0][2]); }).catch(() => { }); await d.espera(2.2); treme.v = 2; br.ir(d, .6, [.36, -.6, -.3], [.3, .3, 2.9]).then(() => br.some(), () => { }); be.ir(d, .6, [-.36, -.6, -.3], [.3, -.3, -2.9]).then(() => be.some(), () => { });
  // o pai já está mais perto; o chiado toma conta e ele fecha os olhos
  await segue(Math.max(1, dur - t)); await olhos(d, 0, .55, .3); await olhos(d, .55, .3, .25); zum.vol(.19, .4); await olhos(d, .3, 1, .35); await d.espera(1.1);
  // corta de repente: um instante de silêncio
  on = false; zum.vol(.02, .08); ar.vol(0, .1); await d.espera(.5); olhos(d, 1, 0, .18).catch(() => { }); ar.parar(.3);
  return { passa: (s) => { zum.vol(0, s); d.anima(s, (k) => { alivio = k; if (k >= 1) { engine.blur = 0; w.grade = g0; jogador.tremor = 0; jogador.roll = 0; } }, (x) => x).catch(() => { }); } };
}
// Kim estende a mão, pega um objeto e guarda consigo. O objeto (g) some do lugar; registrar o item fica com quem chamou
export async function pegaItem(d, w, bm, g, pos, { olha = true, perto = [.09, -.19, -.42] } = {}) {
  const baixo = pos[1] < jogador.p.y + .55, a0 = jogador.alt; if (olha) await d.olharPara(pos, .45); if (baixo) await d.anima(.35, (k) => { jogador.alt = mix(a0, 1.12, k); }); bm.por([.32, -.5, -.25], [.2, .1, 0]); await bm.ir(d, .35, [.05, -.2, -.5], [-.05, .15, 0]); audio.sfx('pega', pos);
  w.scene.updateMatrixWorld(true); bm.attach(g); const p0 = g.position.clone(); d.anima(.45, (k) => { g.position.set(mix(p0.x, 0, k), mix(p0.y, -.06, k), mix(p0.z, -.1, k)); }).catch(() => { }); if (baixo) d.anima(.4, (k) => { jogador.alt = mix(1.12, a0, k); }).catch(() => { });
  await bm.ir(d, .55, perto, [.25, .2, 0]); await d.espera(.45); audio.sfx('pano', null, { v: .06 }); await bm.ir(d, .4, [.34, -.58, -.22], [.2, .1, 0]); bm.some(); g.visible = false; bm.remove(g);
}
// comentários de uma tabela {id: [rótulo, texto, posição, tamanho]}: cada um é dito uma vez só, para não repetir
export function comentarios(d, w, T, quando = () => true) { for (const id in T) { const [rotulo, txt, pos, tam, raio = 2.1] = T[id]; let visto = false; w.interagir({ id, pos, tam, raio, rotulo, ativo: () => !visto && quando(), acao: async () => { visto = true; await d.comentar(txt); } }); } }
// digita e envia uma mensagem no celular
export async function enviarMensagem(d, cel, nome, txt, hora, antes = []) {
  await cel.pega(); ui.mensagens({ nome, lista: antes }); await d.espera(1); let n = 0, k0 = 0; await d.ate((dt) => { n = Math.min(txt.length, n + dt * 17); const k = Math.floor(n); if (k !== k0) { if (k % 2) audio.sfx('tecla', null, { v: .03 }); k0 = k; ui.mensagens({ nome, lista: antes, rascunho: txt.slice(0, k), botao: k >= txt.length }); } return n >= txt.length; });
  await confirmar(d, 'Enviar', '#msg-ok'); audio.sfx('envia'); ui.mensagens({ nome, lista: [...antes, { txt, hora, est: 'Enviada' }] });
}
export { save };
