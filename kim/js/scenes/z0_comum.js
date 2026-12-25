// PEÇAS DO CAPÍTULO 3 — a mãe, o cachorro e os gatos acompanhando o Kim; conversas enquanto se anda; o que cada item faz; e a fotografia.
import { THREE, clamp, mix, smooth } from '../core/kit.js';
import { engine } from '../core/engine.js';
import { entrada } from '../core/input.js';
import { jogador } from '../core/player.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { ui } from '../core/ui.js';
import { avisar, comMae, ganhar, garantir, inventario, perder } from '../core/inventario.js';
import { Gato } from '../world/gatos.js';
import { Cachorro } from '../world/cachorro.js';
import { criarMae } from '../world/pessoas.js';
import { criarAPe } from '../world/viajante.js';
import { chuva, lanterna } from '../world/clima.js';
import * as TX from '../content/cap3.js';
import { braco, pegaItem } from './comum.js';
import { andarDeSkate, depoisDaCidade, filma, nGatos } from './v0_comum.js';
import { CAM, PI, V3, afaga, marca, naCam, salta, um } from './x0_fuga.js';
export { CAM, PI, V3, afaga, braco, comMae, filma, ganhar, marca, naCam, nGatos, salta, um, avisar };
export const E = Math.exp, cao = () => save.sabe('cao') || 'Caramelo';

// ---------- textos ---------- {cao} vira o nome; com um gato só, as falas no plural mudam para ele
const UM = [['um dos gatos', 'o gato'], ['…Eles roncam?', '…Ele ronca?'], ['skate… Os gatos…', 'skate… O gato…'], ['E os gatos.', 'E o gato.'], ['Vocês estão cansados?', 'Você tá cansado?'], ['Acho que vocês vão ter', 'Acho que vocês dois vão ter']];
export const nosso = (t) => { t = t.replaceAll('{cao}', cao()); if (nGatos() === 1) for (const [a, b] of UM) t = t.replace(a, b); return t.replace(/[Oo] cachorro\.$/, (m) => save.sabe('cao') ? `${m[0]} ${cao()}.` : m); };
export const N = (L) => L.map(([q, t, ex]) => [q, nosso(t), ex]);
export const fala = (d, L, o) => d.falar(N(L), o);

// ---------- quem começa pelo menu 'Cenas' entra com o que já teria ali ----------
// etapa: 0 = saiu do abrigo; 1 = depois do mercado; 2 = depois da estação; 3 = depois da foto; 4 = depois da loja; 5 = depois da despedida
export function bagagem3(etapa) {
  if (!save.dados.rumo) save.rumo('seguir'); depoisDaCidade(); garantir('roupas'); ui.marcos([]); ui.crono(null); ui.alerta(0); ui.ruido(null);
  if (save.sabe('etapa') >= etapa) return; const menu = !(save.sabe('etapa') >= 0) || save.sabe('etapa') < etapa - 1; if (menu) {
    if (etapa >= 1) garantir('lanterna', 'biscoito', 'garrafa', 'peras', 'dinheiro'); if (etapa >= 2) { if (!save.sabe('cao')) save.lembra('cao', TX.NOMES[1]); save.nota('lista'); } if (etapa >= 3 && !save.leva('foto')) garantir('foto');
    if (etapa >= 4) { garantir('fita', 'corda', 'tecidos', 'pilhas'); save.lembra('tempo'); } if (etapa >= 5) garantir('caderno'); }
  save.lembra('etapa', etapa); ui.temItens(inventario().length > 0);
}
export const ocupado = (w) => !!(w.conversa || w.ocupa); // alguém já está falando, ou uma zona ainda não terminou
export const calmo = (d, w) => d.livre && !d._us && !ocupado(w);
export const passou = (e) => save.lembra('etapa', Math.max(e, save.sabe('etapa') || 0));
export const COMIDA = ['biscoito', 'amassado', 'peras', 'garrafa', 'macas', 'maca', 'frutas', 'salgadinho', 'chocolate'], COMIDA_CAO = ['amassado', 'biscoito', 'peras', 'macas', 'maca', 'frutas', 'salgadinho'];
export const inventarioComida = () => COMIDA.filter((i) => save.leva(i)).length;
export const temComida = (L = COMIDA) => L.find((i) => save.leva(i)) || null;

// ---------- o mundo com todo mundo dentro ----------
export function gente(d, w, { mae = true, cachorro = !!save.sabe('cao'), luz = true, chove = false, realce = 1.25 } = {}) {
  const n = nGatos(); w.gatos = n; w.bm = braco(w, {}); w.be = braco(w, { lado: -1 }); if (mae) { const m = w.mae = w.personagem(criarMae(), 0, 0, 0); m.fantasma = true; d.quem.mae = m; m.humor(.25); }
  w.soltos = Array.from({ length: n }, (_, i) => new Gato(w, { filhote: i === 1 })); for (const g of w.soltos) g.realce(realce).mostra(false); w.cao = new Cachorro(w); w.cao.mostra(cachorro); if (save.sabe('agasalho')) w.cao.manta.visible = true;
  w.K = criarAPe(w, { gatos: n }); w.K.mostra(false); w.K.kim.primeira = true; if (chove) w.chuva = chuva(w); if (luz) { w.lampada = lanterna(w); w.lampada.forte = !!save.sabe('forte'); } comum(d, w); return w;
}
// ligações que se perdem quando uma cena acaba: teclas, itens, zonas. Chamar no começo de cada cena
export function comum(d, w) {
  d.quem.mae = w.mae; d.quem.kim = w.K?.kim; w.conversa = null; w.ocupa = 0; w.zonas = []; entrada.aoLuz = () => luz(d, w); w.usaItem = (id, a) => usa(d, w, id, a).catch(() => { }); pintaLuz(d, w); if (!w._zon) { w._zon = true; w.up.push((dt) => { w._dl = Math.max(0, (w._dl || 0) - dt); const es = !!(save.leva('lanterna') && w.lampada && !w.semLuz && (w._dl || (typeof w.escuro === 'function' ? w.escuro(jogador.p.x, jogador.p.z) : w.escuro))); if (es !== w._es) { w._es = es; document.body.classList.toggle('escuro3', es); } }, () => { if (!w.d?.livre || ocupado(w) || w.d._us) return; const p = jogador.p; for (const z of w.zonas) if (!z.foi && z.em(p.x, p.z, p)) { if (!z.sempre) z.foi = true; z.f(); break; } }); } w.d = d;
}
// entra num mundo do capítulo: se a cena anterior terminou nele, continua no mesmo; senão, monta tudo de novo
export function entra(d, nome, criar, o = {}) { let w = engine.mundo; const segue = d.antes && w?.nome3 === nome; if (segue) { w.inter.length = 0; comum(d, w); } else { ui.preto(d.pretoV = 1); w = d.mundo(criar()); w.nome3 = nome; gente(d, w, o); } w.novo = !segue; entrada.aoSkate = null; ui.skate(null); ui.tarefas('', null); return w; }
export const ondeOu = (p) => jogador.colocar(...(save.dados.pos || p));
// lugar que dispara alguma coisa quando o Kim passa. id salvo = só acontece uma vez
export function zona(d, w, id, em, f, { sempre = false } = {}) { const E2 = Array.isArray(em) ? (x, z) => x > em[0] && x < em[2] && z > em[1] && z < em[3] : em; if (id && save.tem(id)) return null; const z = { em: E2, sempre, f: () => { if (id) marca(id); w.ocupa = (w.ocupa || 0) + 1; Promise.resolve(f()).catch(() => { }).then(() => { w.ocupa--; }); } }; w.zonas.push(z); return z; }

// ---------- lanterna ----------
export function pintaLuz(d, w) { const tem = !!(save.leva('lanterna') && w.lampada); if (w.lampada) w.lampada.on = tem && !!save.sabe('luz') && !w.semLuz; ui.luz(tem ? !!save.sabe('luz') : null); }
export function luz(d, w, on = !save.sabe('luz')) { if (!save.leva('lanterna') || !w.lampada || on === !!save.sabe('luz')) return; save.lembra('luz', on ? 1 : 0); audio.sfx('clique', null, { v: .2 }); pintaLuz(d, w); }

// ---------- itens ---------- cada combinação acontece com as mãos do Kim, à vista
const T4 = TX.NUBLADO_X;
async function usa(d, w, id, a) {
  if (id === 'lanterna' && a === 'luz') return luz(d, w); if (!d.livre || ocupado(w)) return; const p = jogador.p, dir = V3(-Math.sin(jogador.yaw), 0, -Math.cos(jogador.yaw));
  if (id === 'foto') { await d.espera(.35); if (save.sabe('so')) { await d.comentar([TX.FOTO_X.ver[0]], true); await d.espera(1); await d.comentar([TX.FOTO_X.ver[1]], true); } else await d.comentar(TX.FOTO_X.verAntes, true); return; }
  const maos = async (fn, s = 1.6, som = 'pano') => { d.controle(false); w.bm.por([.32, -.5, -.25], [.2, .1, 0]); w.be.por([-.32, -.5, -.25], [.2, -.1, 0]); w.bm.ir(d, .45, [.1, -.2, -.42], [.3, .25, .1]).catch(() => { }); await w.be.ir(d, .45, [-.11, -.21, -.42], [.3, -.25, -.1]); const n = Math.round(s / .4); for (let i = 0; i < n; i++) { audio.sfx(som, null, { v: .08 }); w.bm.ir(d, .2, [.08 - (i & 1) * .04, -.2 + (i & 1) * .03, -.4], [.35, .3, .2]).catch(() => { }); await d.espera(.4); } fn?.(); w.be.ir(d, .4, [-.34, -.56, -.25], [.2, -.1, 0]).then(() => w.be.some(), () => { }); await w.bm.ir(d, .4, [.34, -.56, -.25], [.2, .1, 0]); w.bm.some(); d.controle(true); };
  if (id === 'lanterna' && a === 'pilhas' && save.leva('pilhas')) { await maos(() => { save.tirar('pilhas', 1); save.lembra('forte'); w.lampada && (w.lampada.forte = true); audio.sfx('clique', null, { v: .2 }); luz(d, w, true); }, .9, 'clique'); return d.comentar(T4.pilhasL, true); }
  if (id === 'radio' && a === 'consertar' && save.leva('fita') && save.leva('pilhas')) { await maos(() => { save.tirar('pilhas', 1); save.lembra('radio'); }, 2, 'papel'); await d.comentar(T4.fitaR, true); return liga(d, w); }
  if (id === 'radio' && a === 'ligar') return liga(d, w);
  if (id === 'roupas' && a === 'cobrir') { await maos(() => { save.lembra('coberta'); }, 1.8); w.aoCobrir?.(); return d.comentar(T4.mochila, true); }
  if (id === 'tecidos' && a === 'agasalhar') { const c = w.cao; if (c?.g.visible) { if (Math.hypot(c.p.x - p.x, c.p.z - p.z) > 1.6) { await c.ir([[p.x + dir.x * 1.1, p.z + dir.z * 1.1]], 3, { piso: w.piso2 }); } c.por('senta').vira(p.x, p.z); d.controle(false); await d.olharPara([c.p.x, c.p.y + .4, c.p.z], .5); d.controle(true); } await maos(() => { save.lembra('agasalho'); if (c) { c.manta.visible = true; c.luz(); c.feliz = 1; } }, 1.8); return fala(d, [['kim', T4.animais[0]]]); }
}
async function liga(d, w) { // o rádio só diz aquilo uma vez
  if (save.sabe('mudo')) { audio.sfx('clique'); return d.comentar(T4.mudo, true); }
  d.controle(false); w.g?.pausa?.(true); const r = w.movel([0, 0, 0], (b) => { b.box(0, 0, 0, .15, .09, .04, 0x83715f, { occ: false }); b.box(-.035, .012, .021, .055, .06, .004, 0x2a2629, { occ: false }); b.box(.035, .045, .021, .055, .022, .004, 0xc9b98a, { occ: false }); b.cyl(.04, .022, .02, .009, .009, .008, 8, 0xb0453a, { axis: 'z', occ: false }); b.tubo([[.06, .09, 0], [.09, .3, -.02]], .002, 0xb9b4a8, 4); b.box(0, .02, -.021, .1, .05, .002, 0xd3cdbf, { occ: false }); }, { sombra: false }); w.bm.add(r); r.position.set(-.02, -.01, -.08); r.rotation.set(-.35, -.1, 0); w.clarear(r, jogador.p.x, jogador.p.y + 1, jogador.p.z, .08); w.bm.por([.32, -.5, -.25], [.2, .1, 0]); await w.bm.ir(d, .7, [.05, -.19, -.4], [.3, .1, 0]); await d.espera(.4); audio.sfx('clique', null, { v: .2 }); await d.espera(.3); audio.sfx('estatica', null, { d: 4.6 }); await d.espera(1.7); audio.sfx('vozRadio'); await d.falar([['voz', TX.VOZ]], { auto: true }); audio.sfx('estatica', null, { d: 1.1 }); await d.espera(1.2); audio.sfx('clique', null, { v: .2 }); await d.espera(1); save.lembra('mudo'); w.bm.ir(d, .5, [.34, -.56, -.25], [.2, .1, 0]).then(() => { w.bm.some(); w.bm.remove(r); }, () => { });
  if (w.mae?.root.visible) { await fala(d, TX.RADIO.ue); } else await d.falar(TX.RADIO.ue.slice(0, 1)); w.g?.pausa?.(false); d.controle(true);
}

// ---------- caminho livre? ---------- usado por quem segue o Kim, para não atravessar parede
export function livre(w, ax, az, bx, bz, y, r = .3) {
  const dx = bx - ax, dz = bz - az;
  for (const s of w.solidos) { if (s.off || s.mx[1] <= y + .36 || s.mn[1] >= y + 1.5) continue; const x0 = s.mn[0] - r, x1 = s.mx[0] + r, z0 = s.mn[2] - r, z1 = s.mx[2] + r; let t0 = 0, t1 = 1, ok = true; for (const [o, v, m, M] of [[ax, dx, x0, x1], [az, dz, z0, z1]]) { if (Math.abs(v) < 1e-6) { if (o < m || o > M) { ok = false; break; } continue; } let p = (m - o) / v, q = (M - o) / v; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 >= t1) { ok = false; break; } } if (ok) return false; }
  const L2 = dx * dx + dz * dz || 1; for (const c of w.circulos) { if (c.off || c.y0 > y + 1.4 || c.y1 < y + .3) continue; const t = clamp(((c.x - ax) * dx + (c.z - az) * dz) / L2), ex = ax + dx * t - c.x, ez = az + dz * t - c.z; if (ex * ex + ez * ez < (c.r + r) ** 2) return false; }
  if (w.vazio) { const n = Math.ceil(Math.sqrt(L2) / .35); for (let i = 0; i <= n; i++) if (w.vazio(ax + dx * i / n, az + dz * i / n)) return false; } return true;
}

// ---------- quem viaja com ele ----------
// A mãe vai ao lado; se não cabe, atrás, pelo mesmo caminho. O cachorro vai e volta, cheira, senta. Os gatos se revezam entre a mochila e o chão.
export function grupo(d, w, { mae = true, cachorro = true, gatos = true, faro = true } = {}) {
  const p = jogador.p, piso = w.piso2 = (x, z, y = p.y) => jogador.chao(w, x, y + .15, z), R = [[p.x, p.z, p.y]], G = w.g = { on: true, mae, cachorro, gatos, faro, parado: 0, h: jogador.yaw + PI, v: 0, lado: 1, modo: 'junto', tm: 5, chao: false, tg: 14, pausado: 0, pausa: (on) => { G.pausado = on; } };
  const ant = { x: p.x, z: p.z }, alc = (A, x, z, r) => livre(w, A.x, A.z, x, z, A.y, r);
  // para onde alguém deve ir agora para chegar a (x, z): direto, ou pelo rastro do Kim
  const rumo = (A, x, z, r) => { if (alc(A, x, z, r)) return [x, z]; for (let i = R.length - 1; i >= 0; i -= i > R.length - 8 ? 1 : 3) if (alc(A, R[i][0], R[i][1], r * .75)) { return Math.hypot(R[i][0] - A.x, R[i][1] - A.z) < .25 && i < R.length - 1 ? [R[i + 1][0], R[i + 1][1]] : [R[i][0], R[i][1]]; } return null; };
  const visto = (x, y, z) => { const c = engine.cam, q = V3(x, y + .8, z).project(c); return q.z < 1 && Math.abs(q.x) < 1.1; }, atras = (n) => { let f = n; for (let i = R.length - 1; i > 0; i--) { f -= Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); if (f <= 0) return R[i]; } return R[0]; };
  // perdeu-se: reaparece alguns passos atrás dele, fora da vista
  const resgata = (o, A, põe) => { const q = Math.hypot(A.x - p.x, A.z - p.z); if (q < 11 && !(o.preso > 2.4 && q > 3)) return false; if (visto(A.x, A.y, A.z) && q < 40) return false; const t = atras(4.5); if (visto(t[0], t[2], t[1]) && q < 40) return false; põe(t[0], t[2], t[1]); o.preso = 0; return true; };
  const M = { cam: 0, preso: 0, ult: [0, 0], olho: 0 }, C = { preso: 0, ult: [0, 0], par: 0 }, D = w.soltos.map((g, i) => ({ g, atras: 1.5 + i * .8, lado: i ? -.5 : .5, anda: false, para: 0 }));
  if (w.mae) w.mae.piso = (x, z) => piso(x, z, w.mae.root.position.y);
  G.junta = () => { R.length = 0; R.push([p.x, p.z, p.y]); }; // depois de um corte de cena
  G.poe = (dx = 1.1, dz = .4) => { const s = Math.sin(jogador.yaw), c = Math.cos(jogador.yaw), em = (l, f) => [p.x - s * f + c * l, p.z - c * f - s * l]; G.junta(); if (w.mae && G.mae) { const [x, z] = em(-dx, dz), m = w.mae; m.root.visible = true; m.root.position.set(x, piso(x, z), z); m.root.rotation.y = jogador.yaw + PI; m._ant = null; m.cam = null; m.por('parado'); w.iluminar(m); } if (G.cachorro && w.cao && save.sabe('cao')) { const [x, z] = em(dx, dz + .6); w.cao.em(x, piso(x, z), z, jogador.yaw + PI).mostra(true).por('pe').luz(); } };
  d.processo((dt) => {
    if (!G.on) return true; const mx = p.x - ant.x, mz = p.z - ant.z, m = Math.hypot(mx, mz); ant.x = p.x; ant.z = p.z; G.v = mix(G.v, m > 2 ? 0 : m / Math.max(dt, .001), 1 - E(-dt * 5)); if (m > 2) G.junta(); if (G.v > .35) { G.parado = 0; const a = Math.atan2(mx, mz); G.h += Math.atan2(Math.sin(a - G.h), Math.cos(a - G.h)) * (1 - E(-dt * 3)); } else G.parado += dt;
    const u = R[R.length - 1]; if (Math.hypot(p.x - u[0], p.z - u[1]) > .4) { R.push([p.x, p.z, p.y]); if (R.length > 160) R.shift(); } if (G.pausado || jogador.modo === 'olhar' || jogador.modo === 'cut') return; const s = Math.sin(G.h), c = Math.cos(G.h);
    // --- a mãe ---
    if (G.mae && w.mae?.root.visible) {
      const a = w.mae, A = a.root.position, dist = Math.hypot(A.x - p.x, A.z - p.z); M.t = (M.t || 0) - dt; const mo = Math.hypot(A.x - M.ult[0], A.z - M.ult[1]); M.preso = a.cam && mo < .25 * dt ? M.preso + dt : Math.max(0, M.preso - dt * 2); M.ult = [A.x, A.z];
      if (!resgata(M, A, (x, y, z) => { a.root.position.set(x, y, z); a._ant = null; a.cam = null; }) && M.t < 0) { M.t = .16; let alvo = null, vel = 0;
        if (G.parado < .5) { for (const [l, f] of [[1.35 * G.lado, 2.1], [-1.35 * G.lado, 2.1], [1.1 * G.lado, .6], [0, -1.5]]) { const x = p.x + s * f + c * l, z = p.z + c * f - s * l; if (alc(p, x, z, .3)) { alvo = [x, z]; if (l) G.lado = Math.sign(l); break; } } alvo ||= atras(1.5); M.fica = false; }
        else if (dist > 2.9 || dist < .75) { if (!M.fica) { M.fica = true; M.pto = null; for (const [q, r] of [[.75, 1.6], [-.75, 1.6], [1.4, 1.5], [-1.4, 1.5], [2.6, 1.5]]) { const h = jogador.yaw + PI + q * G.lado, x = p.x + Math.sin(h) * r, z = p.z + Math.cos(h) * r; if (alc(p, x, z, .3)) { M.pto = [x, z]; break; } } M.pto ||= atras(1.3); } alvo = M.pto; if (alvo && Math.hypot(alvo[0] - p.x, alvo[1] - p.z) > 2.8) M.fica = false; }
        if (alvo) { const l = Math.hypot(alvo[0] - A.x, alvo[1] - A.z); if (l > (a.cam ? .3 : .8)) { const q = rumo(A, alvo[0], alvo[1], .3) || atras(1.2); vel = clamp(l * 1.15 + G.v * .35, .7, G.v > 3 ? 5.4 : 3.6); a.trava || a.seguir([q], vel); } else a.cam = null; } else a.cam = null; }
      // quando param, ela olha em volta e para ele
      if (!w.conversa) { M.olho -= dt; if (M.olho < 0) { M.olho = 2.2 + Math.random() * 3.4; const r = Math.random(); a.olhar(r < .4 ? CAM : r < .75 && w.cao?.g.visible ? () => w.cao.posCabeca() : null); } } else a.olhar(CAM); if (!a.cam && G.parado > .8 && !a.trava) { const g = Math.atan2(p.x - A.x, p.z - A.z); let e = g - a.root.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > .9 || w.conversa) a.vira(g, dt * 2.6); } w._il = (w._il || 0) - dt; if (w._il < 0) { w._il = .5; if (w.baker) w.iluminar(a); }
    }
    // --- o cachorro ---
    if (G.cachorro && w.cao?.g.visible) {
      const a = w.cao, A = a.p, dist = Math.hypot(A.x - p.x, A.z - p.z); C.t = (C.t || 0) - dt; const mo = Math.hypot(A.x - C.ult[0], A.z - C.ult[1]); C.preso = a.cam && mo < .25 * dt ? C.preso + dt : Math.max(0, C.preso - dt * 2); C.ult = [A.x, A.z]; const pi = { piso: (x, z) => piso(x, z, A.y) };
      if (!resgata(C, A, (x, y, z) => { a.em(x, y, z, G.h); G.modo = 'junto'; })) {
        G.tm -= dt;
        if (G.modo === 'junto') {
          if (C.t < 0) { C.t = .18; if (G.parado < .7) { C.par = 0; a.feliz = .35; a.lingua = G.v > 2.6 ? 1 : 0; const L = -G.lado; let q = null; for (const [l, f] of [[1.1 * L, 1.5], [.9 * L, -.3], [0, -2.1]]) { const x = p.x + s * f + c * l, z = p.z + c * f - s * l; if (alc(p, x, z, .22)) { q = [x, z]; break; } } q ||= atras(1.9); const l = Math.hypot(q[0] - A.x, q[1] - A.z); if (l > .45) { const t = rumo(A, q[0], q[1], .22) || atras(1.4); a.olhar(null).seguir([t], clamp(l * 1.5 + G.v * .55, .8, 6.8), pi); } }
            else if (dist > 3.4) { const t = rumo(A, p.x + s * 1.2 - c * .8 * G.lado, p.z + c * 1.2 + s * .8 * G.lado, .22) || atras(1.6); a.olhar(null).seguir([t], clamp(dist, 1, 4), pi); } }
          if (G.parado > .7 && !a.cam) { C.par += dt; a.lingua = C.par < 4 ? 1 : 0; if (C.par > .9 && a.pose === 'pe') { a.por('senta').olhar(CAM); a.vira(p.x, p.z); } if (C.par > 9 && a.pose === 'senta') { a.por('deita'); C.dt = 4; } if (a.pose === 'deita') { C.dt -= dt; if (C.dt < 0) { C.dt = 3 + Math.random() * 4; a.olhar(Math.random() < .5 ? CAM : null); } } }
          if (G.tm < 0 && !ocupado(w)) { G.tm = 9 + Math.random() * 9; const alvo = G.faro && faroAlvo(w, A, p); if (alvo) { G.modo = 'faro'; C.f = 0; C.a = alvo; } else if (G.parado < .5 && G.v > 1) { const f = 6 + Math.random() * 4, x = p.x + s * f + (Math.random() - .5) * 3, z = p.z + c * f + (Math.random() - .5) * 3; if (alc(A, x, z, .22) && Math.abs(piso(x, z) - p.y) < 1.4) { G.modo = Math.random() < .55 ? 'frente' : 'cheira'; C.f = 0; C.a = [x, z]; } } else if (G.parado > 3 && G.chao && Math.random() < .7) { G.modo = 'brinca'; C.f = 0; C.c = D[Math.random() * D.length | 0].g; } else if (G.parado > 4 && Math.random() < .3) { G.modo = 'ouve'; C.f = 0; } }
        } else modos[G.modo](dt, a, A, pi, dist);
      }
    }
    // --- os gatos ---
    if (!G.gatos) return; G.tg -= dt; if (G.tg < 0 && !ocupado(w) && d.livre) { G.tg = G.chao ? 26 + Math.random() * 16 : 34 + Math.random() * 20; if (!G.chao && w.gatosPodem !== false && G.v < 2.6 && !jogador.skate) G.desce(); else if (G.chao) G.sobe(); } if (G.chao && (jogador.skate || G.v > 4 || w.gatosPodem === false)) G.sobe();
    if (G.chao) for (const o of D) { if (!o.g.g.visible || o.ocupado) continue; const l = Math.hypot(o.g.p.x - p.x, o.g.p.z - p.z); let q = atras(o.atras), x = q[0] - c * -o.lado, z = q[1] + s * -o.lado; if (!alc({ x: q[0], z: q[1], y: q[2] }, x, z, .1)) { x = q[0]; z = q[1]; } const e = Math.hypot(x - o.g.p.x, z - o.g.p.z); if (!o.anda && e > .9) o.anda = true; if (o.anda && e < .2) { o.anda = false; o.para = 0; o.g.cam = null; } if (l > 14) { o.g.mostra(false); continue; } if (o.anda) { const t = rumo(o.g.p, x, z, .1) || q; o.g.olhar(null).seguir([t], clamp(e * 1.9, .5, 4.6), { piso: (X, Z) => piso(X, Z, o.g.p.y) }); } else { o.para += dt; if (o.para > 1.2 && o.g.pose === 'pe') { o.g.por('senta').olhar(Math.random() < .5 && w.cao?.g.visible ? () => w.cao.posCabeca() : CAM); } if (o.para > 7) { o.para = 3; if (Math.random() < .3) o.g.miau(); else o.g.olhar(Math.random() < .5 ? CAM : null); } } }
  }).catch(() => { });
  const modos = {
    frente: (dt, a, A, pi) => { if (!C.f) { C.f = 1; a.olhar(null).seguir([C.a], 5.6, { ...pi, fim: () => { C.f = 2; C.x = 0; } }); a.feliz = .8; } if (C.f === 2) { C.x += dt; a.vira(p.x, p.z).olhar(CAM); a.lingua = 1; if (C.x > .9 && !C.l) { C.l = 1; if (Math.random() < .5) a.late(1, .7); } if (C.x > 1.5) { C.l = 0; G.modo = 'junto'; } } if (C.f === 1 && !a.cam) C.f = 2, C.x = 0; },
    cheira: (dt, a, A, pi) => { if (!C.f) { C.f = 1; a.olhar(null).seguir([C.a], 2.4, { ...pi, fim: () => { C.f = 2; C.x = 0; a.por('cheira'); audio.sfx('fareja', A.toArray()); } }); } if (C.f === 2) { C.x += dt; if (C.x > 1.3 && !C.l) { C.l = 1; audio.sfx('fareja', A.toArray()); } if (C.x > 2.6) { C.l = 0; a.por('pe'); G.modo = 'junto'; } } else if (!a.cam) G.modo = 'junto'; },
    // achou alguma coisa que ainda dá para pegar: para do lado, late e espera o Kim
    faro: (dt, a, A, pi, dist) => { const i = C.a; if (!i.ativo() || w.conversa) { G.modo = 'junto'; a.por('pe'); return; } if (!C.f) { C.f = 1; const q = V3(p.x - i.p.x, 0, p.z - i.p.z).normalize(), x = i.p.x + q.x * .7, z = i.p.z + q.z * .7; if (!alc(A, x, z, .2)) { G.modo = 'junto'; return; } a.olhar(null).seguir([[x, z]], 3.2, { ...pi, fim: () => { C.f = 2; C.x = 0; a.vira(i.p.x, i.p.z); a.por('cheira'); audio.sfx('fareja', A.toArray()); } }); } if (C.f === 2) { C.x += dt; if (C.x > 1.5 && !C.l) { C.l = 1; a.por('senta').olhar(CAM); a.late(2, .8); a.feliz = 1; if (!w.dica1 || Math.random() < .5) { w.dica1 = true; papo(d, w, [['kim', TX.CAO_X.achou[Math.random() * 3 | 0]]]).catch(() => { }); } } if (C.x > 11 || dist > 11) { C.l = 0; i.farejado = true; G.modo = 'junto'; a.por('pe'); } } else if (!a.cam) { G.modo = 'junto'; } },
    brinca: (dt, a, A, pi) => { const g = C.c; if (!g?.g.visible || G.parado < .5) { G.modo = 'junto'; a.por('pe'); for (const o of D) o.ocupado = false; return; } if (!C.f) { C.f = 1; C.x = 0; D.find((o) => o.g === g).ocupado = true; const q = V3(A.x - g.p.x, 0, A.z - g.p.z).normalize(); a.seguir([[g.p.x + q.x * .62, g.p.z + q.z * .62]], 1.8, { ...pi, fim: () => { C.f = 2; a.vira(g.p.x, g.p.z).por('brinca').olhar(() => V3(g.p.x, g.p.y + .25, g.p.z)); g.vira(A.x, A.z).olhar(() => a.posCabeca()); a.feliz = 1; } }); } if (C.f === 2) { C.x += dt; if (C.x > .8 && !C.l) { C.l = 1; if (g.filhote || nGatos() === 1) g.por('senta').tapinhas(4); else g.por('abaixa'); a.late(1, .5); } if (C.x > 2.6 && C.l === 1) { C.l = 2; a.por('cheira'); audio.sfx('fareja', A.toArray()); } if (C.x > 4.6) { C.l = 0; a.por('senta'); g.por('senta').olhar(CAM); D.find((o) => o.g === g).ocupado = false; G.modo = 'junto'; } } },
    ouve: (dt, a, A) => { if (!C.f) { C.f = 1; C.x = 0; const an = Math.random() * 6.28, q = [A.x + Math.sin(an) * 14, A.z + Math.cos(an) * 14]; C.o = V3(q[0], A.y + .8, q[1]); a.por('pe').vira(...q).olhar(C.o); audio.sfx(w.somLonge || 'folhagem', C.o.toArray(), { v: .1, ref: 6 }); } C.x += dt; if (C.x > 1.4 && !C.l) { C.l = 1; a.late(1, .6); } if (C.x > 3) { C.l = 0; G.modo = 'junto'; } },
  };
  // os gatos pulam da mochila, ou voltam para ela
  G.desce = () => { if (G.chao || G.mex) return; G.chao = G.mex = true; audio.sfx('pano', null, { v: .06 }); D.forEach((o, i) => d.depois(i * .45, () => { const S = Math.sin(jogador.yaw), K = Math.cos(jogador.yaw), l = i ? -1 : 1, x0 = p.x + K * l * .4 + S * .2, z0 = p.z - S * l * .4 + K * .2; let x = p.x + K * l * .6 - S * .5, z = p.z - S * l * .6 - K * .5; if (!alc(p, x, z, .1)) { x = p.x + S * .4; z = p.z + K * .4; } o.g.em(x0, p.y + .95, z0, jogador.yaw + PI).mostra(true).luz(); o.ocupado = true; salta(d, o.g, [x, piso(x, z), z], { alto: .16, s: .45 }).then(() => { o.ocupado = false; o.anda = false; o.para = 0; if (i === D.length - 1) G.mex = false; }, () => { }); })); };
  G.sobe = (ja = false) => { if (!G.chao || (G.mex && !ja)) return; G.chao = false; G.mex = true; if (ja) { D.forEach((o) => { o.g.mostra(false); o.ocupado = false; }); G.mex = false; return; } D.forEach((o, i) => { const g = o.g; if (!g.g.visible || Math.hypot(g.p.x - p.x, g.p.z - p.z) > 3.5) { g.mostra(false); if (i === D.length - 1) G.mex = false; return; } o.ocupado = true; g.olhar(null); const S = Math.sin(jogador.yaw), K = Math.cos(jogador.yaw), l = i ? -1 : 1; g.ir([[p.x + K * l * .45 + S * .35, p.z - S * l * .45 + K * .35]], 3.4, { piso: (X, Z) => piso(X, Z, g.p.y) }).then(() => salta(d, g, [p.x + S * .28, p.y + .95, p.z + K * .28], { alto: .25, s: .36 })).then(() => { g.mostra(false); o.ocupado = false; audio.sfx('pano', null, { v: .05 }); if (i === D.length - 1) G.mex = false; }, () => { }); }); d.depois(4, () => { G.mex = false; for (const o of D) { o.ocupado = false; if (!G.chao) o.g.mostra(false); } }); };
  G.fim = () => { G.on = false; w.g = null; if (w.mae) w.mae.cam = null; if (w.cao) w.cao.cam = null; }; return G;
}
// a coisa mais perto que ainda dá para pegar e que ele ainda não mostrou
const faroAlvo = (w, A, p) => { let m = null, l = 13; for (const i of w.inter) { if (!i.faro || i.farejado || !i.ativo()) continue; const q = Math.hypot(i.p.x - p.x, i.p.z - p.z); if (q > 2.5 && q < l && Math.abs(i.p.y - p.y) < 2) { l = q; m = i; } } return m; };

// ---------- conversas ----------
// enquanto se anda: as falas passam sozinhas (E ou toque adianta) e nada mais começa até acabar
export async function papo(d, w, L, { pausa = 0 } = {}) {
  while (w.conversa) await w.conversa; let ok; w.conversa = new Promise((r) => { ok = r; }); try { if (pausa) await d.espera(pausa); if (w.mae?.root.visible && L.some(([q]) => q === 'mae')) { const m = w.mae, c = jogador.p; if (!m.cam && Math.hypot(m.root.position.x - c.x, m.root.position.z - c.z) < 5) m.gesto(null); } await d.falar(N(L), { auto: true }); } finally { w.conversa = null; ok(); }
}
// parado, de frente para ela
export async function converse(d, w, L, { olha = true, solta = true, perto = true } = {}) {
  while (w.conversa) await w.conversa; let ok; w.conversa = new Promise((r) => { ok = r; }); const era = d.livre; try { d.controle(false); const m = w.mae; if (m?.root.visible && olha) { if (perto) await chegaPerto(d, w); m.olhar(CAM); const g = Math.atan2(jogador.p.x - m.root.position.x, jogador.p.z - m.root.position.z), a0 = m.root.rotation.y, da = Math.atan2(Math.sin(g - a0), Math.cos(g - a0)); if (!m.trava) d.anima(.5, (k) => { m.root.rotation.y = a0 + da * k; }).catch(() => { }); await d.olharPara(m.posCabeca(), .55); } await d.falar(N(L)); } finally { w.conversa = null; ok(); } if (solta && era) d.controle(true);
}
// se ela ficou longe, vem até ele antes de falar
export async function chegaPerto(d, w, max = 2.6) { const m = w.mae, A = m.root.position, p = jogador.p; if (m.trava || Math.hypot(A.x - p.x, A.z - p.z) < max) return; const yaw = jogador.yaw + PI; for (const q of [.45, -.45, .9, -.9, 1.6, -1.6, PI]) { const x = p.x + Math.sin(yaw + q) * 1.5, z = p.z + Math.cos(yaw + q) * 1.5; if (!livre(w, p.x, p.z, x, z, p.y, .3)) continue; if (!livre(w, A.x, A.z, x, z, A.y, .28) || Math.hypot(A.x - x, A.z - z) > 9) { const v = V3(A.x, A.y + 1, A.z).project(engine.cam); if (v.z < 1 && Math.abs(v.x) < 1 && Math.hypot(A.x - p.x, A.z - p.z) < 9) continue; m.root.position.set(x, jogador.chao(w, x, p.y + .15, z), z); m._ant = null; m.cam = null; return; } let t = 0; m.seguir([[x, z]], 2.4); await d.ate((dt) => (t += dt) > 4.5 || !m.cam); return; } }
// objeto que se olha. o que: texto (Kim pensa), lista de falas, ou função
export function coisa(d, w, id, pos, tam, rotulo, oque, { raio = 2.2, ativo = () => true, obj = false, faro = false, vezes = 1, depois = null } = {}) {
  let v = 0; return w.interagir({ id, pos, tam, raio, rotulo, obj, faro, ativo: () => v < vezes && !ocupado(w) && ativo(), acao: async () => { const L = Array.isArray(oque) && Array.isArray(oque[0]) && Array.isArray(oque[0][0]) ? oque[Math.min(v, oque.length - 1)] : oque; v++; if (typeof L === 'function') await L(); else if (Array.isArray(L) && Array.isArray(L[0])) { if (w.mae?.root.visible) { d.olharPara(pos, .5).catch(() => { }); await papo(d, w, L); } else await d.comentar(L.filter(([q]) => q === 'kim').map(([, t]) => nosso(t)), true); } else await d.comentar([].concat(L).map(nosso)); await depois?.(); } });
}
// coisa que se pega: com a mão, para a mochila (ou para a bolsa da mãe)
export function colhe(d, w, { id, tipo, g, pos, n = 1, tam = .24, raio = 2, paraMae = false, faro = true, ativo = () => true, depois = null, rotulo = TX.ROT.pegar }) {
  if (save.tem(id)) { g.visible = false; return null; } return w.interagir({ id, pos, tam, raio, rotulo, obj: true, faro, ativo: () => !save.tem(id) && !ocupado(w) && ativo(), acao: async () => { d.controle(false); await pegaItem(d, w, w.bm, g, pos); marca(id); if (paraMae && w.mae?.root.visible) comMae(d, tipo); else ganhar(d, tipo, n); if (tipo === 'lanterna') w._dl = 14; pintaLuz(d, w); d.controle(true); await depois?.(); } });
}
// carinho no cachorro e nos gatos, a qualquer hora
export function carinhos(d, w) {
  w.interagir({ id: 'carinho-cao', pos: [0, 0, 0], tam: .3, raio: 1.7, rotulo: TX.ROT.carinho, ativo: () => w.cao?.g.visible && save.sabe('cao') && !ocupado(w) && !w.semCarinho && !w.cao.cam && w.cao.pose !== 'cheira', segue: (p) => { w.cao.posCabeca(p); }, acao: () => cafune(d, w) });
  w.soltos.forEach((g, i) => w.interagir({ id: 'carinho-g' + i, pos: [0, 0, 0], tam: .22, raio: 1.7, rotulo: TX.ROT.carinho, ativo: () => g.g.visible && !ocupado(w) && !w.semCarinho && !g.cam && g.pose !== 'mergulha', segue: (p) => { g.cab.getWorldPosition(p); }, acao: async () => { const G = w.g; G?.pausa(true); d.controle(false); await agacha(d, g.p.y, async () => { await afaga(d, w, [g]); }); G?.pausa(false); d.controle(true); } }));
}
export async function agacha(d, y, fn, h = .95) { const a = jogador.alt, b = Math.min(a, y - jogador.p.y + h); await d.anima(.35, (k) => { jogador.alt = mix(a, b, k); }); await fn(); await d.anima(.35, (k) => { jogador.alt = mix(b, 1.52, k); }); }
export async function cafune(d, w, { diz = true, vezes = 3 } = {}) {
  const c = w.cao, bm = w.bm, G = w.g; G?.pausa(true); c.cam = null; d.controle(false); c.feliz = 1; if (!['deita', 'dorme'].includes(c.pose)) c.por('senta'); c.vira(jogador.p.x, jogador.p.z).olhar(CAM); await agacha(d, c.p.y, async () => { const h = c.posCabeca(); await d.olharPara([h.x, h.y, h.z], .4); const q = naCam(h.x, h.y + .1, h.z); bm.por([.32, -.45, -.25], [.2, .1, 0]); await bm.ir(d, .4, [q[0] + .02, q[1] + .02, q[2] + .16], [.35, .12, 0]); for (let i = 0; i < vezes; i++) { c.tomba = i & 1 ? .16 : -.12; c.pisca = -.02; audio.sfx('pano', c.p.toArray(), { v: .04 }); await bm.ir(d, .3, [q[0] + .05, q[1] - .02, q[2] + .11], [.25, .12, .15]); await bm.ir(d, .3, [q[0] - .02, q[1] + .01, q[2] + .15], [.38, .12, -.1]); } bm.ir(d, .4, [.32, -.5, -.25], [.2, .1, 0]).then(() => bm.some(), () => { }); }); c.tomba = 0; G?.pausa(false); d.controle(true); if (diz && Math.random() < .7) d.solta(['kim', nosso(TX.CAO_X.carinho[Math.random() * 3 | 0])]);
}
// pula um vão pequeno. ate = [x, y, z]
export async function pulo(d, ate, { alto = .34, s = .62 } = {}) { const p = jogador.p, a = p.clone(); d.controle(false); await d.olharPara([ate[0], ate[1] + 1.2, ate[2]], .3); await d.anima(.18, (k) => { jogador.alt = 1.52 - .16 * k; }); audio.sfx('pano', null, { v: .08 }); await d.anima(s, (k, r) => { p.set(mix(a.x, ate[0], r), mix(a.y, ate[1], r) + Math.sin(r * PI) * alto, mix(a.z, ate[2], r)); jogador.camY = p.y; jogador.alt = 1.36 + .16 * Math.min(1, r * 3); }); p.set(...ate); audio.passo(d.w.superficie(p.x, p.y, p.z), 1); await d.anima(.12, (k) => { jogador.alt = 1.52 - .14 * k; }); await d.anima(.2, (k) => { jogador.alt = 1.38 + .14 * k; }); }
// alguém do grupo pula também
export const puloDe = async (d, w, o, ate, { alto = .3, s = .6, vel = 2 } = {}) => { const R = o.root || o.g, a = R.position, x = ate[0] - a.x, z = ate[2] - a.z; o.cam = null; R.rotation.y = Math.atan2(x, z); const b = a.clone(); if (o.salto !== undefined || o.pt) o.fase += .1; await d.anima(s, (k, r) => { a.set(mix(b.x, ate[0], r), mix(b.y, ate[1], r) + Math.sin(r * PI) * alto, mix(b.z, ate[2], r)); }, (t) => t); audio.sfx(o.pt ? 'tapa' : 'pano', a.toArray(), { v: .06 }); };
// abraço de fora, com a câmera se afastando. Devolve quando a câmera chegou
export function abracados(w, x, z, y, ang) { const k = w.K.kim, m = w.mae, s = .19; w.K.mostra(true).em(x - Math.sin(ang) * s, y, z - Math.cos(ang) * s, ang); m.root.visible = true; m.root.position.set(x + Math.sin(ang) * s, y, z + Math.cos(ang) * s); m.root.rotation.y = ang + PI; m._ant = null; m.cam = null; k.por('abraco', { alt: 1.12, lado: -.35, k: 5, kik: 6 }); m.por('abraco', { alto: true, alt: 1.28, lado: .35, k: 5, kik: 6 }); k.olhar(null); m.olhar(null); w.K.luz(.16); if (w.baker) w.iluminar(m); }
// de mãos dadas, lado a lado: as duas mãos se encontram no meio do caminho
export function maosDadas(w, on = true) { const k = w.K.kim, m = w.mae; for (const o of [k, m]) o.po.maoL = o.po.maoR = null; if (!on) return; const meio = () => { const a = k.root.position, b = m.root.position; return [(a.x + b.x) / 2, (a.y + b.y) / 2 + .74, (a.z + b.z) / 2]; }; for (const [o, q] of [[k, m], [m, k]]) { const l = o.root.worldToLocal(q.root.position.clone()).x > 0 ? 'maoL' : 'maoR', s = l === 'maoL' ? 1 : -1; o.po[l] = () => ({ p: o.root.worldToLocal(V3(...meio())).toArray(), polo: [s, -.4, -1] }); } }
export const soltaAbraco = (w) => { w.K.kim.por('parado'); w.mae.por('parado'); };
export { andarDeSkate, clamp, smooth };
export const perde = perder;

// ---------- a fotografia ---------- três fotos de verdade: monta a cabine num canto só dela, posa todo mundo e fotografa
export { revelar, garantirFoto } from '../world/fotografia.js';
