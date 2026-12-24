// PEÇAS DO VILAREJO — as vozes que somem quando ele olha e a ansiedade que vai tomando conta.
import { clamp, mix } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { V3 } from './x0_fuga.js';
const E = Math.exp;
// ponto a 'l' metros do Kim, 'a' radianos para o lado a partir das costas dele
export const atras = (l, a = 0, h = 1.5) => { const y = jogador.yaw + a, p = jogador.p; return [p.x + Math.sin(y) * l, p.y + h, p.z + Math.cos(y) * l]; };
const olhando = (pos, lim = .72) => { const c = engine.cam, f = c.getWorldDirection(V3()), x = pos[0] - c.position.x, z = pos[2] - c.position.z, l = Math.hypot(x, z) || 1, m = Math.hypot(f.x, f.z) || 1; return (f.x * x + f.z * z) / l / m > lim; };
// VOZES. nada aparece nunca: se ele vira para procurar, o som some. V.n = quantas já aconteceram; aoOuvir(pos) avisa os gatos
export function vozes(d, w, { nivel = .5, aoOuvir = null } = {}) {
  const V = { on: true, n: 0, nivel, prox: 6, quieto: false }, fundo = audio.laco('murmurio', { pos: atras(26), v: 0, lp: 420, ref: 9, entra: 4 }), O = ['chamado', 'passos', 'sussurro', 'chamado', 'parede', 'passos', 'sussurro']; let i = 0, t = 0;
  const temporario = (nome, pos, o, dur) => { const s = audio.laco(nome, { pos, ...o }); let c = 0, fim = false; d.processo((dt) => { c += dt; const some = !V.on || c > dur || (c > .5 && olhando(pos)); if (some && !fim) { fim = true; s.vol(0, .12); s.parar(.25); } return fim; }).catch(() => s.parar(.1)); };
  const toca = () => {
    const dentro = w.dentro(jogador.p.x, jogador.p.z); let q = O[i++ % O.length]; if (dentro && q !== 'sussurro') q = 'parede'; else if (!dentro && q === 'parede') q = 'chamado'; const lado = (i % 2 ? 1 : -1) * (.3 + Math.random() * .6); let pos;
    if (q === 'chamado') { pos = atras(20, lado); audio.sfx('chamado', pos, { g: .5 + V.nivel * .5 }); }
    else if (q === 'passos') { pos = atras(9, lado * .5, .1); const a = atras(14, lado * .5, .1); let c = 0, j = 0; d.processo((dt) => { c -= dt; if (!V.on || olhando(pos, .6)) return true; if (c <= 0) { c = .56 + Math.random() * .05; const k = j / 9; audio.sfx('passoLonge', [mix(pos[0], a[0], k), .1, mix(pos[2], a[2], k)]); j++; } return j > 9; }).catch(() => { }); }
    else if (q === 'sussurro') { pos = atras(3.4, lado); temporario('sussurro', pos, { v: .2 + V.nivel * .22, lp: 5200, ref: 1.6, entra: .5 }, 5.5); }
    else { const K = dentro?.ret, p = jogador.p; pos = K ? [[K[0] - 1.2, 1.4, p.z], [K[2] + 1.2, 1.4, p.z], [p.x, 1.4, K[1] - 1.2], [p.x, 1.4, K[3] + 1.2]].sort((a, b) => Math.hypot(a[0] - p.x, a[2] - p.z) - Math.hypot(b[0] - p.x, b[2] - p.z))[1] : atras(8, lado); temporario('murmurio', pos, { v: .5 + V.nivel * .3, lp: 340, ref: 3, entra: .8 }, 7); }
    V.n++; aoOuvir?.(pos);
  };
  d.processo((dt) => { if (!V.on || d.w !== w) { fundo.parar(1); return true; } t += dt; const a = t * .05, p = jogador.p; fundo.pos(p.x + Math.sin(a) * 24, 2, p.z + Math.cos(a) * 24); fundo.vol(V.quieto ? 0 : .1 + V.nivel * .32, 1.5); if (V.quieto || !d.livre) return false; V.prox -= dt; if (V.prox < 0) { V.prox = mix(15, 7.5, V.nivel) + Math.random() * 4; toca(); } }).catch(() => fundo.parar(.3)); V.toca = toca; return V;
}
// ANSIEDADE. A.quer = para onde vai (0 a 1); A.u chega lá devagar. Mexe em foco, balanço, som e passo, sem prender os comandos
export function ansia(d, w, { u = 0, quer = u, ritmo = .09 } = {}) {
  const g0 = { ...w.grade }, A = { u, quer, ritmo, on: true, lento: 1, blur: 1, livreFov: true }, ar = audio.laco('folego', { v: 0, lp: 1900, entra: 1 }), zum = audio.laco('chiado', { v: 0, lp: 7000, entra: 1 }); let t = 0, prox = 0, bat = 0, pausa = 0, pp = 6, vt = 0;
  A.fim = () => { A.on = false; ar.parar(.6); zum.parar(.6); w.grade = g0; engine.blur = 0; jogador.tremor = 0; jogador.roll = 0; jogador.freio = 1; };
  d.processo((dt) => {
    if (!A.on || d.w !== w) { ar.parar(.4); zum.parar(.4); return true; } t += dt; A.u += clamp(A.quer - A.u, -A.ritmo * 2 * dt, A.ritmo * dt); const k = A.u; prox -= dt; bat *= E(-dt * 6.5);
    if (prox <= 0) { prox = mix(1.12, .36, k); if (k > .05) { bat = 1; audio.sfx('coracao', null, { v: mix(.05, .75, k * k * .5 + k * .5) }); } } vt -= dt; if (vt < 0) { vt = .5; ar.vol(k < .08 ? 0 : .02 + .4 * k * k + .06 * k, 1); zum.vol(k < .45 ? 0 : (k - .45) ** 2 * .34, 1); const q = w.dentro(jogador.p.x, jogador.p.z); audio.nivel('vento', (q ? .12 : .5) * (1 - k * .8)); audio.nivel('sala', q ? .4 * (1 - k * .7) : 0); }
    // o foco vai e volta; perto do fim não volta mais
    const onda = Math.max(0, Math.sin(t * .62) * .6 + Math.sin(t * .27 + 1) * .6); engine.blur = A.blur * (k * 1.25 * onda + Math.max(0, k - .55) * 5.4 + bat * .7 * Math.max(0, k - .4)); w.grade = { ...g0, vin: mix(g0.vin, 1.25, k * k * .4 + k * .6) + bat * .1 * k, sat: mix(g0.sat, .3, k), expo: g0.expo * mix(1, .88, k) }; jogador.tremor = .0045 * k * k; if (!jogador.skate) jogador.roll = Math.sin(t * .8) * .035 * k + Math.sin(t * 1.9) * .008 * k; if (d.livre && !jogador.skate) engine.ajustaFov(68 - k * 4 * (1 + Math.sin(t * .5) * .5) - bat * k);
    // de vez em quando o pé não sai do lugar
    if (d.livre) { pp -= dt; if (pp < 0 && k > .22) { pausa = .35 + Math.random() * .5 * k; pp = mix(8, 2.6, k) + Math.random() * 3; } pausa = Math.max(0, pausa - dt); jogador.freio = mix(jogador.freio, pausa > 0 ? .06 : mix(1, .62, clamp((k - .2) * 1.4)) * A.lento, 1 - E(-dt * 9)); }
  }).catch(() => { ar.parar(.1); zum.parar(.1); engine.blur = 0; jogador.tremor = 0; jogador.roll = 0; jogador.freio = 1; }); return A;
}
