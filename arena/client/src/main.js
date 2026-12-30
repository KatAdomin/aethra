// Fluxo do aplicativo: carregar, menu, escolha de personagem, partida.
import { initFull } from './fullscreen.js'; import { Input, isTouch } from './input.js'; import { Screens, Hud, copyInvite } from './ui.js'; import { Game } from './game.js'; import { Showroom, RIGS } from './showroom.js'; import { Lobby } from './lobby/lobby.js'; import { Link, serverUrl } from './net/link.js'; import { toast } from './toast.js'; import { measure } from './dom.js'; import { Closet } from './closet.js'; import { MODE_IDS, validMode } from '../../shared/modes/index.js'; import { FOR, MAP_IDS, mapName, validMap } from '../../shared/maps/index.js'; import { LocalSession, NetSession } from './session.js'; import { loadCharacter, fetchAhead } from './character.js'; import { CHARACTER_IDS, displayName } from '../../shared/characters/index.js'; import { unlockAudio, setVolume, ui as playUi } from './audio.js'; import { raycast } from '../../shared/physics.js'; import { publicLook } from '../../shared/cosmetics.js'; import { Screen } from './graphics/screen.js'; import { fixGraphics, fromPreset } from './graphics/levels.js'; import { fixTouch, place } from './touch/layout.js'; import { openEditor } from './touch/editor.js'; import { fill, hold, warm, HOLD } from './loading.js'; import { fixNet } from './net/options.js'; import { HONOR, STARTERS, whyCall } from '../../shared/honor.js'; import { RANKED, drawMatch, lossOf, rankFor } from '../../shared/rank.js'; import { DraftScreen } from './draft.js'; import { MvpShow } from './mvp/show.js'; import { Door } from './door.js';
const KEY = 'arena.settings', defaults = { name: '', sens: 1, volume: 0.7, fov: 70, invert: false, shake: true, autofire: true, aimlock: true, grip: 1, numbers: true, hero: 'character01', mode: 'any', map: 'auto' };
const load = () => { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* guardado com defeito: começa do padrão */ } const { quality, ...rest } = s; return { ...defaults, ...rest, gfx: fixGraphics(s.gfx, { dpr: devicePixelRatio, touch: isTouch(), quality }), net: fixNet(s.net), touch: fixTouch(s.touch) }; };

class App {
  constructor() {
    this.settings = load(); this.offline = !!globalThis.ARENA_OFFLINE; this.canvas = document.getElementById('view'); this.screen = new Screen(this.canvas, this.settings.gfx); this.renderer = this.screen.r; this.screen.apply();
    this.input = new Input(this.canvas, this.settings); const root = document.getElementById('ui'); this.hud = new Hud(root, this); this.screens = new Screens(root, this); this.closet = new Closet(this); this.mvp = new MvpShow(root, this); this.showroom = new Showroom(this.screen, hero => this.closet.look(hero)); this.trying = null; this.game = null; this.showroom.bind(this.canvas, () => !this.game && !this.screens.name || ['heroes', 'draft'].includes(this.screens.name)); this.link = new Link(() => ({ name: this.settings.name, hero: this.settings.hero }), this.offline || location.protocol === 'file:'); this.lobby = new Lobby(root, this); this.account(); this.door = new Door(this); this.last = 0; this.applySettings(); addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    initFull({ guide: () => { const back = this.game ? () => this.pause() : () => this.toLobby(); if (!this.game) this.lobby.exit(); this.screens.shortcut(back); }, fail: () => toast('O navegador não deixou usar a tela cheia.', { kind: 'bad' }) });
    for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, unlockAudio, { passive: true });
    this.input.onKey = (k, d) => this.key(k, d); this.input.onLock = l => { if (!l && this.mvp.on) this.mvp.skip(); else if (!l && this.game && this.input.enabled && !this.screens.name && !this.noPause) { this.pause(); this.cutAt = performance.now(); } this.noPause = false; }; document.addEventListener('visibilitychange', () => { if (document.hidden && this.game?.session.local && this.input.enabled) this.pause(); });
  }
  async boot() {
    const boot = document.getElementById('boot'); if (!this.closet.can(this.settings.hero)) this.settings.hero = STARTERS[0]; fill(boot, 0.15);
    // só o personagem escolhido segura a abertura; os arquivos dos outros chegam em seguida, um por vez, e esperam se uma partida começar
    await loadCharacter(this.settings.hero, this.closet.look(this.settings.hero).skin, k => fill(boot, 0.15 + k * 0.45)); await this.showroom.show(this.settings.hero); fill(boot, 0.62); warm(); fetchAhead([...CHARACTER_IDS].sort((a, b) => this.closet.can(b) - this.closet.can(a)), () => !!this.game); this.link.start(); this.toLobby(); requestAnimationFrame(t => { this.last = this.due = t; this.loop(t); });
    // o lobby já roda por trás: quando a tela sai, a conexão já está pronta
    await hold(boot, say => say('Preparando o lobby')); const entered = this.door.pass(); boot.classList.add('bye'); setTimeout(() => boot.remove(), 420); await entered; this.invited();
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.settings)); } catch { /* navegação privada */ } }
  applySettings() { setVolume(this.settings.volume); this.resize(); }
  /** Põe os botões de toque onde a configuração em uso manda. */
  placeTouch() { const t = this.settings.touch; if (this.input.touch && this.screens.name !== 'editor') place(this.hud.q('#touch'), t.sets[t.use]); }
  /** Editor de controles, do lobby ou da pausa. back: o que abrir ao sair. */
  editControls(back) { const inside = !!this.game; if (!inside) this.lobby.exit(); openEditor(this, () => { this.screens.close(); if (!inside) this.toLobby(); back?.(); }); }
  resize() { const w = innerWidth, h = innerHeight; this.screen.resize(w, h); this.game?.resize(w, h); this.placeTouch(); }
  loop(t) {
    requestAnimationFrame(q => this.loop(q)); const cap = this.settings.gfx.cap; if (cap) { if (t < this.due - 2) return; this.due = Math.max(this.due + 1000 / cap, t); } const real = Math.max(0, (t - this.last) / 1000), dt = Math.min(0.1, real); this.last = t; if (this.screens.name === 'loading') return void this.game?.update(dt); this.screen.tick(real); if (!this.mvp.stage) this.weak(real); const show = !this.game || ['heroes', 'draft'].includes(this.screens.name);
    if (this.game) this.game.update(dt); if (this.mvp.frame(dt, innerWidth, innerHeight)) return;
    if (show) { const w = innerWidth, h = innerHeight; if ((this.framed = (this.framed || 0) - dt) <= 0) { this.framed = 0.12; if (this.game) { this.showroom.company = false; this.showroom.pad = measure(this.screens.cur, w, h); } else this.lobby.frame(this.showroom, w, h); } this.showroom.update(dt, w, h); this.showroom.render(); } else this.game.render();
  }

  /** Aparelho sofrendo mesmo com a resolução no mínimo: avisa uma vez, com a saída. */
  weak(dt) {
    const g = this.settings.gfx, s = this.screen; if (!this.game || this.warned || document.hidden || dt > 1) return; const slow = s.fps < 26 && g.cap !== 30 && g.preset !== 'verylow' && (!g.auto || s.auto.k <= 0.5); this.weakT = slow ? (this.weakT || 0) + dt : 0;
    if (this.weakT > 8) { this.warned = true; toast(this.input.touch ? 'O jogo está lento neste aparelho.' : 'O jogo está lento neste aparelho. Em Configurações, Conexão, ligue o modo leve.', { time: 12000, action: this.input.touch ? { label: 'Usar modo leve', run: () => this.light() } : null }); }
  }
  /** Tudo no mínimo: gráficos, dados e movimento mais estável. */
  light() { const s = this.settings; Object.assign(s.gfx, fromPreset('verylow', devicePixelRatio), { auto: true }); Object.assign(s.net, { data: 0, smooth: 2 }); this.game?.tune(s.net); this.screen.apply(); this.applySettings(); this.save(); toast('Modo leve ligado.', { kind: 'good' }); }

  // ---- identidade: o servidor guarda nome e personagem; sem ele, valem os deste aparelho
  account() {
    const k = this.link; k.addEventListener('hello', e => {
      if (e.detail.newer) toast('Saiu uma versão nova do jogo.', { time: 15000, action: { label: 'Recarregar', run: () => location.reload() } });
      if (this.game?.session.local) k.send({ t: 'at', v: 'train' }); else if (e.detail.back && !this.game) toast('Sua partida ainda está acontecendo.', { time: 30000, action: { label: 'Voltar', run: () => this.online('back') } });
      this.closet.adopt(k.me); if (this.settings.unsent) this.push(); else this.adopt(k.me);
    });
    k.addEventListener('me', () => { this.closet.adopt(k.me); this.adopt(k.me); this.closet.settle(true); }); k.addEventListener('gain', e => this.gained(e.detail)); k.addEventListener('earned', e => this.closet.earned(e.detail.ids)); k.addEventListener('go', e => this.follow(e.detail)); k.addEventListener('problem', e => { toast(e.detail, { kind: 'bad' }); this.closet.settle(false); }); k.addEventListener('state', e => { if (e.detail.state === 'down') this.closet.settle(false); });
  }
  adopt(me) { if (this.sending) return; const s = this.settings; s.name = me.name; if (me.hero !== s.hero && !this.game) { s.hero = me.hero; if (!this.trying) this.showroom.show(me.hero).catch(() => {}); } this.save(); this.lobby.changed('name'); this.lobby.changed('hero'); }
  push() { clearTimeout(this.sending); this.settings.unsent = !this.offline; this.save(); this.sending = setTimeout(() => { this.sending = 0; if (this.link.update({ name: this.settings.name, hero: this.settings.hero })) { this.settings.unsent = false; this.save(); } }, 350); }
  /** Sai da conta e volta para a tela de entrada, com a página limpa. */
  signOut() { this.calm(); this.settings.name = ''; this.settings.hero = defaults.hero; this.save(); this.link.leave(); setTimeout(() => location.reload(), 150); }
  /** Vai entrar em uma conta: o nome e o personagem guardados aqui não podem ir por cima dos dela. */
  calm() { clearTimeout(this.sending); this.sending = 0; this.settings.unsent = false; this.save(); }
  /** Personagem na vitrine: o escolhido para jogar, ou um bloqueado que a pessoa está olhando. */
  get hero() { return this.trying || this.settings.hero; }
  setHero(id, fresh) { if (id === this.hero && !fresh) return; const mine = this.closet.can(id); this.trying = mine ? null : id; if (mine) this.settings.hero = id; this.showroom.show(id).catch(() => {}); this.lobby.changed('hero'); playUi('select'); if (mine) this.push(); }
  /** Para de olhar o bloqueado e volta para o escolhido. */
  home() { if (!this.trying) return; this.trying = null; this.showroom.show(this.settings.hero).catch(() => {}); this.lobby.changed('hero'); }
  /** Honra e moedas de uma partida que acabou: no placar do fim ou, para quem já saiu, em um aviso. */
  gained(g) { for (const id of g.elo?.heroes || []) { if (!this.game) toast(`Você chegou ao ${rankFor(id).name} e liberou ${displayName(id)}.`, { kind: 'good', time: 9000 }); this.lobby.changed('bag'); } if (g.call) this.lobby.changed('bag'); if (g.r !== 'q') return this.hud.gained(g); if (g.call) return void toast(`Você saiu da Chamada. ${displayName(g.call.hero)} continua com o cadeado.`); const L = [g.honor < 0 && `−${-g.honor} de honra`, g.elo?.d < 0 && `−${-g.elo.d} de Elo`].filter(Boolean); if (L.length) toast(`Você saiu antes do fim: ${L.join(' e ')}.`); }
  rename(name) { this.settings.name = name.replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim(); this.lobby.changed('name'); this.push(); toast(this.link.up ? 'Nome salvo.' : this.offline ? 'Nome salvo neste aparelho.' : 'Nome guardado. Vai para o servidor quando a conexão voltar.', { kind: 'good' }); }
  /** Endereço de convite (?sala=123456): abre Jogar com o código preenchido. */
  invited() { const u = new URL(location.href), c = u.searchParams.get('sala'); if (c === null) return; u.searchParams.delete('sala'); try { history.replaceState(null, '', u); } catch { /* página incorporada */ } if (this.offline || !/^\d{6}$/.test(c)) return; this.lobby.code = c; this.lobby.cur = { id: 'play' }; toast(`Você recebeu um convite para a sala ${c}.`, { time: 9000, action: { label: 'Entrar', run: () => this.online('code', c) } }); }
  toLobby(msg = '') { this.screens.close(); this.framed = 0; this.lobby.enter(); this.showroom.show(this.hero).catch(() => {}); if (msg) toast(msg, { kind: 'bad', time: 7000 }); this.door.check(); }

  // ---- começar
  playerName() { return this.settings.name || 'Jogador'; }
  /** Quem lidera a equipe começou: vai junto, mesmo que esteja no treino. */
  follow({ code, by }) { if (this.game && !this.game.session.local) return; if (this.game) this.leave(); this.online('code', code); toast(`${by} começou a partida.`, { kind: 'good' }); }
  setMode(id) { this.settings.mode = id; this.save(); this.lobby.changed('mode'); }
  setMap(id) { this.settings.map = id; this.save(); this.lobby.changed('mode'); }
  /** Mapa escolhido, se servir para o modo; null deixa por conta do jogo. */
  mapFor(mode) { return validMap(mode, this.settings.map); }
  train() { this.local('training'); }
  /** Partida neste aparelho, sem servidor, no modo escolhido. */
  bots() { if (this.settings.mode === RANKED) return this.localRanked(); this.local(validMode(this.settings.mode) || MODE_IDS[Math.floor(Math.random() * MODE_IDS.length)]); }
  local(mode) { if (!this.game) this.start(new LocalSession(this.playerName(), mode === 'training' ? this.hero : this.settings.hero, mode, this.mapFor(mode) || FOR[mode][0], hero => publicLook(this.closet.bag, hero), mode === 'training' ? null : hero => this.closet.can(hero))); }
  /** Ranqueada contra bots: o mesmo sorteio e o mesmo draft. Só vale Elo na versão sem servidor. */
  localRanked() { if (this.game) return; const d = drawMatch(Math.random, this.drawn); this.drawn = d.mode; this.start(new LocalSession(this.playerName(), this.settings.hero, d.mode, d.map, hero => publicLook(this.closet.bag, hero), hero => this.closet.can(hero), undefined, this.closet.elo.now)); }
  /** Chamada: um contra um para libertar este personagem. No jogo hospedado quem simula e decide é o servidor. */
  call(hero) { if (this.game || whyCall(this.closet.honor, hero)) return; this.calling = hero; if (!this.offline) return this.online('call', hero); this.start(new LocalSession(this.playerName(), this.settings.hero, 'call', MAP_IDS[Math.floor(Math.random() * MAP_IDS.length)], h => publicLook(this.closet.bag, h), h => this.closet.can(h), undefined, null, hero)); }
  /** Quem está do outro lado na Chamada, ou null nos outros modos. */
  get rival() { const g = this.game; return g?.mode?.duel ? [...g.roster.values()].find(p => p.team !== g.team)?.hero || this.calling : null; }
  /** Voltando da Chamada: o personagem libertado aparece na base, já escolhido; sem ele, o lobby abre na tela inicial. */
  called() { const id = this.rival; if (!id) return; this.trying = null; if (this.closet.can(id)) { this.settings.hero = id; this.push(); this.lobby.cur = { id: 'heroes' }; } else if (this.game.lastPhase !== 'select') this.lobby.cur = null; }
  /** A ranqueada ou a Chamada acabou: a próxima é outra partida. */
  over() { if (!this.game) return; const duel = this.rival; this.mvp.stop(); this.setPlaying(false); if (this.game.session.local) this.link.send({ t: 'at', v: 'lobby' }); if (duel) this.called(); this.game.dispose(); this.game = null; this.hud.show(false); if (!duel) this.lobby.cur = { id: 'play' }; this.toLobby(); }
  online(mode, code) {
    if (this.offline || this.game) return; if (location.protocol === 'file:') return toast('Para jogar online, abra o jogo pelo endereço do servidor.', { kind: 'bad' });
    this.start(new NetSession(serverUrl(), { name: this.playerName(), token: this.link.token || undefined, mode, ...mode === 'call' ? { hero: code } : { code }, game: this.settings.mode, map: this.mapFor(this.settings.mode) }, this.settings.net), mode);
  }
  async start(session, mode) {
    if (this.game) return; const g = new Game(this.screen, session, this.input, this.hud, this.settings); let gone = false; this.lobby.exit(); this.screens.loading(session.local ? mapName(session.map) : 'Conectando', () => { gone = true; session.close(); g.dispose(); this.game = null; this.toLobby(); });
    g.canSee = p => { const c = g.camera.position, dx = p.x - c.x, dy = p.y + 1.4 - c.y, dz = p.z - c.z, L = Math.hypot(dx, dy, dz); return raycast(g.map, c, { x: dx / L, y: dy / L, z: dz / L }, L) >= L - 0.3; };
    session.on.over = () => this.over(); session.on.lost = msg => this.leave(msg || 'A conexão com o servidor caiu.'); session.on.link = up => { this.hud.q('#drop').hidden = up; if (up) toast('De volta à partida.', { kind: 'good' }); }; g.step = (k, m) => this.screens.step(k, mapName(m.map || 'map01')); this.game = g; this.resize(); if (session.local) this.link.send({ t: 'at', v: 'train' });
    try { await session.open(); } catch (e) { if (gone) return; g.dispose(); this.game = null; return this.toLobby(e.message); } if (gone) return;
    // quem volta para uma partida em andamento espera menos
    await hold(this.screens.cur, async say => { await g.warm(say); say(session.local ? 'Tudo pronto' : 'Acertando a conexão'); }, { ms: mode === 'back' ? 1200 : HOLD, gone: () => gone || this.game !== g }); if (gone || this.game !== g) return; this.lobby.code = '';
    this.hud.show(true); if (g.lastPhase !== 'select' && mode === 'back') { this.resume(); return toast('De volta à partida.', { kind: 'good' }); } if (!session.local && !g.ranked) session.setHero(this.settings.hero); if (g.ranked) return this.draftScreen(); this.pickHero(session.local ? session.hero : this.settings.hero, true);
  }
  /** Versão sem servidor: guarda o resultado aqui mesmo. No jogo hospedado quem registra é o servidor, e só as partidas online. */
  log(left) { const s = this.game?.session; if (this.offline && s?.local && this.game.mode?.online && s.match) if (this.game.mode.duel) this.closet.called(s.foe, s.match.report(s.p, left)); else this.closet.finished(s.match.report(s.p, left), this.game.ranked); }
  leave(msg = '') { this.mvp.stop(); if (this.game?.lastPhase === 'play' || this.game?.lastPhase === 'select' && this.game.cur?.d) this.log(true); if (this.game?.session.local) this.link.send({ t: 'at', v: 'lobby' }); this.setPlaying(false); this.called(); this.game?.dispose(); this.game = null; this.hud.show(false); this.toLobby(msg); }

  // ---- telas durante a partida
  setPlaying(v) { this.input.enabled = v; if (!v) { this.input.release(); if (this.input.locked) { this.noPause = true; this.input.unlock(); } } if (this.game?.session.local) this.game.session.paused = !v && this.screens.name !== 'heroes' && this.screens.name !== ''; }
  pickHero(cur, starting) {
    const s = this.game.session, all = this.game.mode.id === 'training', choose = id => { if (this.closet.can(id)) { this.settings.hero = id; this.push(); } if (all) this.trying = this.closet.can(id) ? null : id; s.setHero(id); }; this.screens.heroes(cur, { all, solo: all, rival: this.rival, starting, code: this.hud.code, onPick: starting ? choose : null, onDone: id => { choose(id); if (starting) s.ready(); if (!starting || all) this.resume(); }, onLeave: () => this.leave(), onBack: () => this.resume() }); this.setPlaying(false); if (s.local) s.paused = false;
  }
  /** Ranqueada: espera, cara ou coroa, banimentos e escolhas. */
  draftScreen() {
    const g = this.game, s = g.session, D = this.draft = new DraftScreen(this, g, { act: (id, ok) => s.draft(id, ok), leave: () => this.leave() }); D.cost = () => g.cur?.d && this.hud.ranked ? `Sair e perder ${lossOf(this.closet.elo.now)} de Elo` : ''; this.screens.open('draft', D.node); this.setPlaying(false); if (s.local) s.paused = false; if (g.cur) D.update(g.cur); s.ready();
  }
  /** O que sair agora custa, para o botão da pausa. */
  cost() { if (this.game.mode.duel) return this.game.lastPhase === 'play' ? 'Sair e perder a Chamada' : ''; const h = Math.min(HONOR.loss, this.closet.honor.now), e = this.game.ranked ? lossOf(this.closet.elo.now) : 0, L = [e && `${e} de Elo`, h && `${h} de honra`].filter(Boolean); return this.hud.ranked && this.game.lastPhase === 'play' && L.length ? `Sair e perder ${L.join(' e ')}` : ''; }
  changeHero() { if (this.game?.ranked) return; if (this.game) this.pickHero(this.game.me?.nh || this.game.heroOf(this.game.id), this.game.lastPhase === 'select'); }
  phase(p) { if (this.screens.name === 'loading') return; if (p === 'play' && ['heroes', 'draft'].includes(this.screens.name)) this.resume(); if (p !== 'ended') this.mvp.stop(); if (p === 'ended') { this.input.release(); this.log(); } if (p === 'select' && this.game?.me && this.screens.name !== 'heroes') this.changeHero(); }
  resume() { this.screens.close(); this.setPlaying(true); this.input.lock(); }
  pause() { if (!this.game) return; const back = () => this.pause(); this.screens.pause({ code: this.hud.code, train: this.game.mode.id === 'training' && this.game.session, cost: this.cost(), fixed: this.game.ranked, resume: () => this.resume(), hero: () => this.changeHero(), settings: () => this.screens.settings(back), help: () => this.screens.help(back, this.game.mode), invite: () => copyInvite(this.hud.code), leave: () => this.leave() }); this.setPlaying(false); }
  key(k, down) {
    if (!this.game?.world) return; const s = this.hud.q('#score'); if (k === 'Tab' && this.game.lastPhase !== 'ended') { if (down) this.hud.drawScore('Placar'); s.hidden = !down; } if (!down) return; if (k === 'Escape' && !(performance.now() - this.cutAt < 250)) { if (this.screens.name === 'pause') this.resume(); else if (!this.screens.name) this.pause(); } if (k === 'KeyH' && !this.screens.name) this.changeHero(); if (k === 'KeyG' && !this.screens.name) this.gesture();
  }
  /** Fim da partida: a cena de quem foi o melhor, e só depois o placar. Devolve false quando não há cena para mostrar. */
  finale(done) {
    const g = this.game, r = g && [...g.roster.values()].find(p => p.m); if (!r || document.hidden || this.screens.name) return false;
    this.mvp.play({ hero: r.hero, skin: r.l?.skin, name: r.name, mine: r.id === g.id, stats: r.s }, 1.9).then(() => { if (this.game === g && g.lastPhase === 'ended') done(); }); return true;
  }
  gesture() { if (this.game?.me && !(this.game.me.dead > 0)) this.game.session.gesture(); }
  openHelp() { this.lobby.exit(); this.screens.help(() => this.toLobby()); }
}
const app = new App(); window.arena = app; app.boot().catch(e => { document.getElementById('bootmsg').textContent = 'Não consegui carregar os personagens. Recarregue a página. (' + e.message + ')'; });
