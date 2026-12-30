// Dentro da página do jogo: começa uma partida, avança e desenha. Só usa o próprio jogo.
import { LocalSession } from '../client/src/session.js'; import { Pilot } from './piloto.js'; import { SnapClock } from '../client/src/net/clock.js'; import { isReady } from '../client/src/character.js'; import { fromPreset } from '../client/src/graphics/levels.js'; import { unlockAudio } from '../client/src/audio.js';
const V = globalThis.VT, app = () => globalThis.arena, nap = ms => new Promise(r => V.real.to(r, ms)), FR = 1000 / 60 + 1e-6; let log = [], real = null;
/** o: { hero, mode, map, seed, look, gfx, sound (s), rivals: [ids], team } */
globalThis.partida = async o => {
  const A = app(); if (A.game) { V.jobs.clear(); A.leave(); await nap(60); } A.settings.name = o.name || 'Você'; A.settings.shake = true; A.settings.volume = 0.7; if (o.gfx) { Object.assign(A.settings.gfx, fromPreset('ultra', devicePixelRatio), { auto: false, preset: 'custom' }, o.gfx); A.screen.apply(); }
  A.loop = () => {}; A.weak = () => {}; A.input.lock = () => {}; await nap(50); V.on = true; V.t = 5e6; V.sound(o.sound || 1); unlockAudio(); real ||= A.pause; A.pause = () => {};
  const s = new LocalSession(A.settings.name, o.hero, o.mode, o.map, h => h === o.hero ? o.look || {} : {}, null, o.seed); const p = A.start(s); let ok = false; p.then(() => ok = true); while (!ok) { V.step(FR * 4); await nap(4); } const g = A.game, m = s.match;
  s.paused = true; if (o.rivals) { let i = 0; for (const q of [...m.players.values()]) if (q.bot && o.rivals[q.team === s.p.team ? 'a' : 'b']) { const L = o.rivals[q.team === s.p.team ? 'a' : 'b'], n = (q.team === s.p.team ? (g.ia = (g.ia ?? -1) + 1) : (g.ib = (g.ib ?? -1) + 1)); if (L[n]) m.setHero(q.id, L[n]); } m.rosterDirty = true; }
  A.screens.close(); A.setPlaying(true); A.input.enabled = A.input.locked = true; s.paused = false; s.setHero(o.hero); for (let i = 0; i < 8; i++) { m.phaseT = 60; quadro(FR, false); }
  for (let i = 0; i < 600; i++) { s.paused = true; if ([...g.views.values()].length >= m.players.size && [...g.views.values()].every(v => v.ch && isReady(v.hero, v.skin))) break; g.update(0); await nap(25); } await nap(200);
  // daqui em diante tudo se repete igual: relógio, fotos e contadores do zero
  V.t = 1e7; V.jobs.clear(); g.clock = new SnapClock(A.settings.net.smooth, true); g.snaps = []; g.pending = []; g.out = []; g.acc = 0; g.t = 0; g.sent = 0; s.acc = 0; m.tick = 0; m.time = 0; s.p.cmds.length = 0; m.rng = (await import('../shared/math.js')).makeRng(o.seed); for (const q of m.players.values()) if (q.brain) q.brain = new q.brain.constructor(m, q);
  m.takeEvents(); s.push(); m.phaseT = 0.05; const P = new Pilot(g, { seed: o.seed, ...o.pilot }); A.input.read = () => P.read(A.input); g.pilot = P; log = []; const ev = g.event.bind(g); g.event = e => { if (['kill', 'cast', 'dmg', 'spawn'].includes(e[0])) log.push([+((V.t - 1e7) / 1000).toFixed(3), ...e.slice(0, 5)]); return ev(e); }; s.paused = false; g.frames = 0; return { id: s.id, team: s.team, roster: m.roster().map(r => [r.id, r.name, r.team, r.hero]) };
};
/** Um quadro: dt em ms de jogo; draw: desenha também. */
globalThis.quadro = (ms = FR, draw = true) => { const A = app(), g = A.game; V.step(ms); if (!g) { if (A.mvp.stage) A.mvp.frame(ms / 1000, innerWidth, innerHeight); return; } if (A.mvp.stage) { g.update(ms / 1000); A.mvp.frame(ms / 1000, innerWidth, innerHeight); return; } if (['heroes', 'draft', 'loading'].includes(A.screens.name)) return; limpa(g); g.update(ms / 1000); if (draw) g.render(); };
// os bots só entram quando a partida começa; o vídeo avisa que são bots, então o nome fica limpo
const limpa = g => { const m = g.session.match; if (g.limpo || m.players.size < 8) return; g.limpo = 1; for (const q of m.players.values()) q.name = q.name.replace(' (bot)', ''); m.rosterDirty = true; };
/** Corre n quadros sem desenhar. */
globalThis.corre = n => { for (let i = 0; i < n; i++) quadro(FR, false); const g = app().game, m = g.session.match, p = g.session.p; return { log: log.splice(0), t: (V.t - 1e7) / 1000, hp: p.hp / p.def.health, ult: p.ult, phase: m.phase, stats: p.stats, o: m.sharedSnapshot().o }; };
/** Começa a gravar: o som do jogo passa a ser marcado a partir daqui. */
globalThis.grava = () => { V.live = true; V.audio = 0; };
/** Um quadro de vídeo: anda `k` vezes a velocidade normal. */
globalThis.filma = (k, draw) => { quadro(FR * k, draw); V.audio += 1 / 60; };
globalThis.som = async () => { const b = await V.ctx.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1), o = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
/** A cena de MVP do jogo. */
globalThis.cena = async (hero, look, stats, secs, gfx) => { const A = app(); Object.assign(A.settings.gfx, fromPreset('ultra', devicePixelRatio), { auto: false }, gfx || {}); A.screen.apply(); A.loop = () => {}; await nap(50); A.lobby.exit(); V.on = true; V.t = 1e7; V.sound(secs); unlockAudio(); A.mvp.play({ hero, skin: look?.skin, name: 'Você', mine: true, stats }); while (!A.mvp.stage) { V.step(1); await nap(20); } await nap(300); };
document.head.insertAdjacentHTML('beforeend', '<style>#toasts,.toast,#toast{display:none!important}</style>');
globalThis.pronto = 1;
