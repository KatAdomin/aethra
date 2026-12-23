// FUTEBOL — partida usada na escola (5 contra 5) e no parque (2 contra 2).
// Kim joga no time 0, que ataca o gol de x1. Mesmos botões do prólogo: chutar, passar e correr.
import { THREE, clamp, mix } from './kit.js';
import { engine } from './engine.js';
import { jogador } from './player.js';
import { entrada } from './input.js';
import { audio } from './audio.js';
import { ui } from './ui.js';
export const DIFICULDADE = {
  vel: 3.75,      // corrida de quem vai na bola (Kim correndo faz 4,3)
  marca: 3.3,     // corrida de quem fecha o caminho do gol
  desarme: .72,   // chance de tomar a bola do pé do Kim a cada bote
  bote: .62,      // segundos entre um bote e outro
  reflexo: .13, erro: .95, salto: 3.1, alcance: .9, // goleiro: atraso, erro de leitura, corrida e braço
  chute: 12, mira: 1.25, // de que distância eles chutam e o quanto a bola pode sair do meio do gol
};
const V = (x, y, z) => new THREE.Vector3(x, y, z), GOL = 1.9, ALTO = 2.1;

// C = campo {x0,x1,z0,z1}; bola = objeto; times = [[Personagem…],[Personagem…]]; bases = posições de cada um, no mesmo formato;
// DIFICULDADE dos adversários (time 1): corrida, desarme, reflexo do goleiro e pontaria. É aqui que se regula o jogo.
// goleiros = [índice ou -1, índice ou -1]; seguidos = gols seguidos do Kim que encerram o jogo; colega = {p, nome}
export function partida(d, w, { C, bola, times, bases, goleiros = [-1, -1], tempo = 60, seguidos = 0, colega = null, apito = true }) {
  const cz = (C.z0 + C.z1) / 2, cx = (C.x0 + C.x1) / 2, b = bola.position, u = V(0, 0, 0), J = { T: tempo, placar: [0, 0], kim: 0, on: false, fim: false, gols: [], estado: 'bola' };
  // no 2 contra 2 cada adversário vale mais; no 5 contra 5 eles são muitos, então cada um aperta um pouco menos
  const peq = times[0].length < 3, X = peq ? DIFICULDADE : { ...DIFICULDADE, vel: 3.55, desarme: .58, erro: 1.2 }, todos = []; times.forEach((t, s) => t.forEach((p, i) => { p.fantasma = false; p.cam = null; todos.push({ p, s, i, base: bases[s][i], gol: goleiros[s] === i, cd: 0, v: 0, fase: i * 1.9 + s, vel: (s ? X.vel : 3) + (i * 37 % 5) * .07 }); }));
  let ult = null, kimToque = -9, t = 0, graca = 0, pegador = null, folga = 0; const dist = (a, x, z) => Math.hypot(a.x - x, a.z - z), kp = jogador.p;

  // ---------- bola ----------
  const naBoca = () => Math.abs(b.z - cz) < GOL - .1 && b.y < ALTO;
  const fisica = (dt) => {
    if (J.estado === 'levando') return; u.y -= 9.8 * dt; b.addScaledVector(u, dt); if (b.y < .115) { b.y = .115; if (u.y < -1) { u.y *= -.5; audio.sfx('quica', b.toArray()); } else u.y = 0; const k = Math.exp(-dt * .8); u.x *= k; u.z *= k; }
    const s = Math.hypot(u.x, u.z); if (s > .01) bola.rotateOnWorldAxis(V(u.z / s, 0, -u.x / s), s * dt / .115);
    if (b.z < C.z0 + .2) { b.z = C.z0 + .2; u.z = Math.abs(u.z) * .4; } if (b.z > C.z1 - .2) { b.z = C.z1 - .2; u.z = -Math.abs(u.z) * .4; }
    for (const [lim, sg] of [[C.x0, -1], [C.x1, 1]]) {
      const fora = (b.x - lim) * sg; if (fora < -.12) continue;
      if (J.estado === 'gol' || (naBoca() && J.estado === 'bola')) { if (J.estado === 'bola' && fora > .1) gol(sg > 0 ? 0 : 1); if (fora > .72) { b.x = lim + sg * .72; if (Math.abs(u.x) > 2) audio.sfx('rede', b.toArray()); u.x *= -.08; u.z *= .25; } if (fora > 0) { const m = GOL - .15; if (Math.abs(b.z - cz) > m) { b.z = cz + Math.sign(b.z - cz) * m; u.z *= -.2; } if (b.y > ALTO - .2) { b.y = ALTO - .2; u.y = Math.min(0, u.y); } } }
      else { b.x = lim - sg * .12; if (Math.abs(u.x) > 5 && Math.abs(Math.abs(b.z - cz) - GOL) < .22) audio.sfx('trave', b.toArray()); u.x = -sg * Math.abs(u.x) * .42; }
    }
  };
  const toca = (x, z, v, alto, quem) => { if (quem?.s === J.saida) graca = 0; const dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz) || 1; u.set(dx / l * v, alto, dz / l * v); ult = quem; if (v > 3.6) audio.sfx(v > 9 ? 'chute' : 'passe', b.toArray()); };

  // ---------- gol: comemora, e o adversário mais próximo da bola leva ela de volta para o meio ----------
  const gol = (s) => {
    J.estado = 'gol'; J.placar[s]++; const foiKim = s === 0 && (ult === 'kim' || t - kimToque < .7); J.kim = foiKim ? J.kim + 1 : 0; J.gols.push(foiKim ? 'kim' : s); ui.placar(`${J.placar[0]} × ${J.placar[1]}`); audio.sfx('rede', b.toArray());
    todos.forEach((o, i) => { if (o.s === s) { o.p.gesto('comemora'); if (i % 2 === 0) d.depois(.2 + i * .1, () => audio.sfx('riso', o.p.posCabeca().toArray(), { v: .26, rate: 1 + (i % 4) * .07 })); } });
    if (seguidos && J.kim >= seguidos) { J.fim = true; return; }
    const adv = todos.filter((o) => o.s !== s).sort((a, c) => dist(a.p.root.position, b.x, b.z) - dist(c.p.root.position, b.x, b.z)); pegador = adv[0]; folga = 1.1; J.saida = 1 - s;
  };
  const largada = (s) => { J.estado = 'bola'; u.set(0, 0, 0); ult = null; pegador = null; graca = 1.6; J.saida = s; };
  const levar = (dt) => { // o pegador vai até a bola, levanta, caminha até o meio e larga
    const o = pegador, q = o.p.root.position; folga -= dt; if (folga > 0) return;
    if (J.estado === 'gol') { if (corre(o, b.x, b.z, 4.2, dt, .55)) { o.esp = (o.esp || 0) + dt; o.p.por('pega', { k: 9 }); if (o.esp > .45) { J.estado = 'levando'; o.esp = 0; o.p.por('parado', { leva: true, k: 9 }); audio.sfx('pega', b.toArray()); } } }
    else { const A = o.p.o.hL.getWorldPosition(V(0, 0, 0)), B = o.p.o.hR.getWorldPosition(V(0, 0, 0)), y = o.p.root.rotation.y; if (!o.solta) b.copy(A.add(B).multiplyScalar(.5)).add(V(Math.sin(y) * .06, .02, Math.cos(y) * .06)); const lado = o.s === 0 ? -.45 : .45; if (corre(o, cx + lado, cz, 3.7, dt, dist(kp, cx, cz) < 1.4 ? 1.3 : .12)) { o.esp += dt; o.p.vira(Math.atan2(cx - q.x, 0), .2); o.p.por('pega', { k: 9 }); if (o.esp > .42) { b.set(cx, .115, cz); o.esp = 0; o.p.por('parado', { k: 7 }); largada(o.s); } } }
  };

  // ---------- jogadores ----------
  // corre até (x,z) virando o corpo antes; devolve true quando chega
  const corre = (o, x, z, vel, dt, perto = .3) => { const p = o.p, q = p.root.position; let dx = x - q.x, dz = z - q.z; const l = Math.hypot(dx, dz); if (l < perto) { o.v = mix(o.v, 0, 1 - Math.exp(-dt * 10)); p.vel = o.v; return true; }
    for (const c of todos) if (c !== o) { const ex = q.x - c.p.root.position.x, ez = q.z - c.p.root.position.z, e = Math.hypot(ex, ez); if (e < .75 && e > .01) { q.x += ex / e * (.75 - e) * dt * 4; q.z += ez / e * (.75 - e) * dt * 4; } } const kx = q.x - kp.x, kz = q.z - kp.z, ke = Math.hypot(kx, kz); if (ke < .7 && ke > .01) { q.x += kx / ke * (.7 - ke) * dt * 6; q.z += kz / ke * (.7 - ke) * dt * 6; }
    const y = p.root.rotation.y; let g = Math.atan2(dx, dz) - y; g = Math.atan2(Math.sin(g), Math.cos(g)); p.root.rotation.y += clamp(g * (1 - Math.exp(-dt * 9)), -7 * dt, 7 * dt); const v = Math.min(vel, l * 3 + .3) * clamp((Math.cos(g) - .1) / .6); o.v = mix(o.v, v, 1 - Math.exp(-dt * 5)); q.x += Math.sin(p.root.rotation.y) * o.v * dt; q.z += Math.cos(p.root.rotation.y) * o.v * dt; p.vel = o.v; return false; };
  const olhaBola = () => b, encara = (o, dt) => { const q = o.p.root.position; o.p.vira(Math.atan2(b.x - q.x, b.z - q.z), dt * 5); };
  const livre = (s, x, z) => { let m = 9; for (const o of todos) if (o.s !== s) m = Math.min(m, dist(o.p.root.position, x, z)); if (s === 1) m = Math.min(m, dist(kp, x, z)); return m; };
  const decide = (o) => { // o que fazer com a bola no pé
    const sg = o.s === 0 ? 1 : -1, gx = o.s === 0 ? C.x1 : C.x0, q = o.p.root.position, dg = Math.abs(gx - b.x), ap = livre(o.s, q.x + sg * .8, q.z), sorte = Math.random(); o.cd = .42;
    if (dg < (o.s ? X.chute : 9) && Math.abs(b.z - cz) < 6.5 && sorte < (dg < 6 ? .85 : o.s ? .6 : .45)) { const e = (Math.random() < .5 ? -1 : 1) * (o.s ? .55 + Math.random() * X.mira : .7 + Math.random() * 1.35); J.chutes = (J.chutes || 0) + 1; toca(gx, cz + e, 10.5 + o.s * 1.2 + Math.random() * 2, .8 + Math.random() * 1.5, o); o.cd = 1; return; }
    if (ap < 1.7 || o.gol || sorte < .16) { const op = todos.filter((c) => c !== o && c.s === o.s && !c.gol).map((c) => ({ x: c.p.root.position.x, z: c.p.root.position.z, n: 0 })); if (o.s === 0) op.push({ x: kp.x + jogador.vel.x * .5, z: kp.z + jogador.vel.z * .5, n: 1.6 }); let m = null, ms = -1e9; for (const c of op) { const l = dist(b, c.x, c.z); if (l < 2.2 || l > 17) continue; const n = Math.min(3, livre(o.s, c.x, c.z)) + (c.x - q.x) * sg * .16 + c.n - Math.abs(l - 7) * .1 + Math.random(); if (n > ms) { ms = n; m = c; } } if (m) { toca(m.x + sg * .5, m.z, clamp(dist(b, m.x, m.z) * .95 + 2.2, 4, 11), dist(b, m.x, m.z) > 9 ? 1.8 : .5, o); o.cd = .9; return; } }
    const alvoZ = mix(b.z, cz, .35) + Math.sin(t * .9 + o.fase) * 2.4; // conduz; se o Kim fecha a frente, corta para o lado mais livre
    const fecha = o.s === 1 && (kp.x - b.x) * sg > 0 && dist(kp, b.x, b.z) < 2.6; toca(b.x + sg * (fecha ? 1.6 : 3), fecha ? b.z + (b.z > kp.z ? 2 : -2) : alvoZ, o.s ? 4 : 3.5, 0, o);
  };
  const joga = (dt) => {
    const kd = dist(kp, b.x, b.z), per = [null, null]; for (const s of [0, 1]) { let m = 1e9; for (const o of todos) if (o.s === s && !(o.gol && Math.abs(b.x - o.base[0]) > 5)) { const l = dist(o.p.root.position, b.x + u.x * .3, b.z + u.z * .3); if (l < m) { m = l; per[s] = o; } } if (s === 0 && kd < m + .8 && kd < 5) per[0] = null; } // o time deixa a bola para o Kim quando ele está nela
    { let m = 1e9; J.cobre = null; if (!peq) for (const o of todos) if (o.s === 1 && !o.gol && o !== per[1]) { const l = dist(o.p.root.position, mix(b.x, C.x1, .42), mix(b.z, cz, .42)); if (l < m) { m = l; J.cobre = o; } } }
    for (const o of todos) {
      if (o === pegador) continue; const q = o.p.root.position; o.cd -= dt; const sg = o.s === 0 ? 1 : -1, bolaViva = J.estado === 'bola'; o.p.olhar(olhaBola); let x, z, v = 2.3, perto = .5;
      if (!bolaViva) { x = o.base[0]; z = o.base[1]; v = 2.4; if (folga > .2) { o.v = mix(o.v, 0, .1); o.p.vel = o.v; encara(o, dt); continue; } }
      else if (o === per[o.s] && !(graca > 0 && o.s !== J.saida)) { const tr = o.s === 0 ? .32 : -.32; x = b.x + u.x * .22 - tr; z = b.z + u.z * .22; v = o.vel; perto = .08; }
      else if (o.gol || (peq && (b.x - cx) * -sg > 1)) { // goleiro (ou quem recua, no 2 contra 2): espera, percebe o chute com um pequeno atraso e corre para onde a bola vai
        const gx = (o.s === 0 ? C.x0 : C.x1) + sg * .7, tt = u.x * sg < -4 ? (gx - b.x) / u.x : 9; if (tt < 1.4) { if (!o.le) { o.erro = (Math.random() - .5) * (o.s ? X.erro : 1.5); } o.le = (o.le || 0) + dt; } else o.le = 0; const viu = o.le > (o.s ? X.reflexo : .2);
        x = gx; z = cz + clamp(viu ? b.z + u.z * tt - cz + o.erro : (b.z - cz) * (o.s ? .42 : .3), -1.6, 1.6); v = viu ? (o.s ? X.salto : 3.8) : (o.s ? 3.2 : 2.7); perto = .1; }
      else if (o.s === 1 && !(graca > 0) && ult !== null && ult?.s !== 1 && o === J.cobre) { const k = .42; x = mix(b.x, C.x1, k); z = mix(b.z, cz, k); v = X.marca + .2; } // cobertura: entre a bola e o próprio gol
      else { const f = clamp((b.x - cx) / (C.x1 - cx), -1, 1); x = o.base[0] + f * (C.x1 - cx) * .42 + Math.sin(t * .5 + o.fase) * 1.3; z = o.base[1] + (b.z - cz) * .22 + Math.cos(t * .43 + o.fase * 2) * 1.5; if (graca > 0) { x = o.base[0]; z = o.base[1]; } }
      // goleiro adversário que leu o chute sai de lado, sem virar o corpo
      const pula = o.s === 1 && bolaViva && perto === .1 && o.le > X.reflexo; o.vz = pula ? mix(o.vz || 0, clamp((z - q.z) * 9, -1, 1) * v, 1 - Math.exp(-dt * 16)) : 0; if (pula) { q.z += o.vz * dt; o.p.vel = o.v = 0; encara(o, dt); if (!o.pulou && Math.abs(z - q.z) > .25) { o.pulou = true; o.p.lado = Math.sign(z - q.z) * Math.sign(Math.sin(o.p.root.rotation.y)) * -1; o.p.gesto('defesa'); } } else o.pulou = false;
      x = clamp(x, C.x0 - .3, C.x1 + .3); z = clamp(z, C.z0 + .4, C.z1 - .4); if (!pula && corre(o, x, z, v, dt, perto)) encara(o, dt);
      const al = o.gol || (peq && o.le) ? (o.s ? X.alcance : .85) : .62 + o.s * .08; if (bolaViva && o.cd < 0 && b.y < (o.gol ? 1.9 : 1) && dist(q, b.x, b.z) < al && !(graca > 0 && o.s !== J.saida)) { if (o.s === 1 && kd < .9 && !o.gol) { o.cd = X.bote; if (Math.random() > X.desarme) continue; kimToque = t + .35; } decide(o); }
    }
    graca -= dt; if (pegador) levar(dt);
  };
  // ---------- Kim ----------
  const kim = (dt) => {
    const ch = entrada.pega('chute'), pa = entrada.pega('passe'), ac = entrada.pega('e'), dd = dist(kp, b.x, b.z); if (J.estado !== 'bola' || (graca > 0 && J.saida === 1)) return; const fx = -Math.sin(jogador.yaw), fz = -Math.cos(jogador.yaw);
    if ((ch || ac) && dd < 1.7 && b.y < 1.6) { let ax = fx, az = fz; const gx = C.x1 - b.x, gz = clamp(cz - b.z + Math.sign(fz) * .4, cz - 1.5 - b.z, cz + 1.5 - b.z), gl = Math.hypot(gx, gz), al = (gx * fx + gz * fz) / gl; if (al > .95 && gl < 18) { ax = mix(fx, gx / gl, .28); az = mix(fz, gz / gl, .28); } const L = Math.hypot(ax, az); u.set(ax / L * 13.5, clamp(1.5 + jogador.pitch * 4, .5, 4.2), az / L * 13.5); ult = 'kim'; kimToque = t; audio.sfx('chute', b.toArray()); J.pe = .3; return; }
    if (pa && dd < 1.7 && b.y < 1.6) { let m = null, ms = .1; for (const o of todos) { if (o.s !== 0 || o.gol) continue; const q = o.p.root.position, x = q.x - b.x, z = q.z - b.z, l = Math.hypot(x, z) || 1, a = (x * fx + z * fz) / l, n = a - Math.abs(l - 6) * .02; if (n > ms) { ms = n; m = { x: q.x + Math.sin(o.p.root.rotation.y) * o.v * .4, z: q.z + Math.cos(o.p.root.rotation.y) * o.v * .4, l }; } } if (m) toca(m.x, m.z, clamp(m.l * .95 + 2.4, 4, 11), .5, 'kim'); else toca(b.x + fx, b.z + fz, 6, .4, 'kim'); kimToque = t; return; }
    const vv = Math.hypot(jogador.vel.x, jogador.vel.z); if (dd < .72 && b.y < .5 && t - kimToque > .22) { const a = Math.max(vv * 1.22 + .5, 1); if (vv > .4) { const dx = b.x - kp.x, dz = b.z - kp.z; u.set(jogador.vel.x / vv * a + fx * .4 - dx * .3, 0, jogador.vel.z / vv * a + fz * .4 - dz * .3); if (t - (J.tq || 0) > .35) { audio.sfx('passe', b.toArray(), { v: .16 }); J.tq = t; } } else { u.x *= .3; u.z *= .3; } ult = 'kim'; kimToque = t; }
  };
  J.passo = (dt) => { if (!J.on) return; t += dt; if (!J.fim) kim(dt); fisica(dt); if (!J.fim) joga(dt); };
  w.up.push((dt) => J.passo(dt));
  // ---------- comandos da cena ----------
  J.arruma = () => todos.forEach((o) => { o.p.root.position.set(o.base[0], 0, o.base[1]); o.p.root.rotation.y = o.s === 0 ? Math.PI / 2 : -Math.PI / 2; o.p.por('parado'); });
  w.partida = J; J.vai = async () => { // devolve quando o tempo acaba ou quando Kim faz os gols seguidos
    b.set(cx, .115, cz); u.set(0, 0, 0); J.on = true; largada(0); entrada.limpar(); ui.placar('0 × 0'); ui.crono(J.T); ui.bola(true); if (apito) audio.sfx('apito', [cx, 1.6, C.z1 + 1]);
    await d.ate((dt) => { J.T -= dt; ui.crono(J.T); const f = b.clone().project(engine.cam), some = f.z > 1 || Math.abs(f.x) > .95 || Math.abs(f.y) > .95; if (some && dist(kp, b.x, b.z) > 1.4) ui.colega(V(b.x, .3, b.z), 'Bola'); else if (colega) ui.colega(colega.p.posCabeca(V(0, 0, 0)).setY(2.05), colega.nome); else ui.colega(null); if (J.T <= 0) J.fim = true; return J.fim; });
    J.fim = true; d.controle(false); ui.bola(false); ui.colega(null); if (J.T <= 0) ui.crono(0); if (apito) audio.sfx('apito', [cx, 1.6, C.z1 + 1]); if (pegador && J.estado === 'levando') { b.y = .115; pegador.p.por('parado'); J.estado = 'bola'; } else if (pegador) pegador.p.por('parado'); pegador = null; todos.forEach((o) => { o.p.vel = 0; }); return J;
  };
  J.parar = () => { J.on = false; todos.forEach((o) => { o.p.olhar(null); o.p.por('parado'); }); }; J.todos = todos; J.u = u; return J;
}
