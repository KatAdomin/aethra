// Fluxo do aplicativo: carregar, menu, escolha de personagem, partida.
import * as THREE from '../lib/three.module.min.js'; import { Input } from './input.js'; import { Screens, Hud } from './ui.js'; import { Game } from './game.js'; import { Showroom } from './showroom.js'; import { LocalSession, NetSession } from './session.js'; import { loadCharacter } from './character.js'; import { CHARACTER_IDS } from '../../shared/characters/index.js'; import { unlockAudio, setVolume } from './audio.js'; import { raycast } from '../../shared/physics.js';
const KEY = 'arena.settings', defaults = { name: '', sens: 1, volume: 0.7, fov: 70, quality: matchMedia('(pointer: coarse)').matches ? 1 : 2, invert: false, shake: true, autofire: true, numbers: true, hero: 'character01' };
const load = () => { try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...defaults }; } };

class App {
  constructor() {
    this.settings = load(); this.offline = !!globalThis.ARENA_OFFLINE; this.canvas = document.getElementById('view'); this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: this.settings.quality > 0, powerPreference: 'high-performance' }); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.toneMapping = THREE.NoToneMapping;
    this.input = new Input(this.canvas, this.settings); const root = document.getElementById('ui'); this.hud = new Hud(root, this); this.screens = new Screens(root, this); this.showroom = new Showroom(this.renderer); this.game = null; this.last = 0; this.applySettings(); addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, unlockAudio, { passive: true });
    this.input.onKey = (k, d) => this.key(k, d); this.input.onLock = l => { if (!l && this.game && this.input.enabled && !this.screens.name && !this.noPause) this.pause(); this.noPause = false; }; document.addEventListener('visibilitychange', () => { if (document.hidden && this.game?.session.local && this.input.enabled) this.pause(); });
  }
  async boot() {
    const bar = document.querySelector('#boot u'); let n = 0; await Promise.all(CHARACTER_IDS.map(id => loadCharacter(id).then(() => { bar.style.width = ++n / CHARACTER_IDS.length * 100 + '%'; }))); await this.showroom.show(this.settings.hero in Object.fromEntries(CHARACTER_IDS.map(i => [i, 1])) ? this.settings.hero : CHARACTER_IDS[0]); document.getElementById('boot').remove(); this.screens.menu(); requestAnimationFrame(t => { this.last = t; this.loop(t); });
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.settings)); } catch { /* navegação privada */ } }
  applySettings() { setVolume(this.settings.volume); this.renderer.setPixelRatio(Math.min(devicePixelRatio, [1, 1.5, 2][this.settings.quality])); this.resize(); }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false); this.game?.resize(w, h); }
  loop(t) {
    requestAnimationFrame(q => this.loop(q)); const dt = Math.min(0.1, Math.max(0, (t - this.last) / 1000)); this.last = t; const show = !this.game || this.screens.name === 'heroes';
    if (this.game) this.game.update(dt); if (show) { this.showroom.update(dt, innerWidth, innerHeight, this.screens.name === 'menu' || this.screens.name === '' ? -0.16 : this.screens.name === 'heroes' ? 0.14 : 0, this.screens.name === 'heroes' ? 0.09 : 0); this.showroom.render(); } else this.game.render();
  }

  // ---- começar
  playerName() { return this.settings.name || 'Jogador'; }
  train() { this.start(new LocalSession(this.playerName(), this.settings.hero, (Math.random() * 1e9) | 0)); }
  online(mode, code) {
    if (this.offline) return; if (location.protocol === 'file:') return this.screens.menu('Para jogar online, abra o jogo pelo endereço do servidor.'); const url = new URLSearchParams(location.search).get('server') || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    this.screens.loading('Conectando'); this.start(new NetSession(url, { name: this.playerName(), mode, code }));
  }
  async start(session) {
    const g = new Game(this.renderer, session, this.input, this.hud, this.settings); g.canSee = p => { const c = g.camera.position, dx = p.x - c.x, dy = p.y + 1.4 - c.y, dz = p.z - c.z, L = Math.hypot(dx, dy, dz); return raycast(g.map, c, { x: dx / L, y: dy / L, z: dz / L }, L) >= L - 0.3; };
    session.on.lost = () => this.leave('A conexão com o servidor caiu.'); this.game = g; this.resize();
    try { await session.open(); } catch (e) { g.dispose(); this.game = null; return this.screens.menu(e.message); }
    if (!session.local) { const want = this.settings.hero; session.setHero(want); } this.hud.show(true); this.pickHero(this.settings.hero, true);
  }
  leave(msg = '') { this.setPlaying(false); this.game?.dispose(); this.game = null; this.hud.show(false); this.screens.menu(msg); }

  // ---- telas durante a partida
  setPlaying(v) { this.input.enabled = v; if (!v) { this.input.release(); if (this.input.locked) { this.noPause = true; this.input.unlock(); } } if (this.game?.session.local) this.game.session.paused = !v && this.screens.name !== 'heroes' && this.screens.name !== ''; }
  pickHero(cur, starting) {
    const s = this.game.session, choose = id => { this.settings.hero = id; this.save(); s.setHero(id); }; this.screens.heroes(cur, 'match', { code: this.hud.code, onPick: starting ? choose : null, onDone: id => { choose(id); if (starting && (s.local || this.game.roster.size === 1)) s.ready(); this.resume(); } }); this.setPlaying(false); if (s.local) s.paused = false;
  }
  changeHero() { if (this.game) this.pickHero(this.game.me?.nh || this.game.heroOf(this.game.id), this.game.lastPhase === 'select'); }
  phase(p) { if (p === 'play' && this.screens.name === 'heroes') this.resume(); if (p === 'ended') { this.input.release(); } if (p === 'select' && this.game?.me && this.screens.name !== 'heroes') this.changeHero(); }
  resume() { this.screens.close(); this.setPlaying(true); this.input.lock(); }
  pause() { if (!this.game) return; const back = () => this.pause(); this.screens.pause({ code: this.hud.code, resume: () => this.resume(), hero: () => this.changeHero(), settings: () => this.screens.settings(back), help: () => this.screens.help(back), leave: () => this.leave() }); this.setPlaying(false); }
  key(k, down) {
    if (!this.game) return; const s = this.hud.q('#score'); if (k === 'Tab' && this.game.lastPhase !== 'ended') { if (down) this.hud.drawScore('Placar'); s.hidden = !down; } if (!down) return; if (k === 'Escape') { if (this.screens.name === 'pause') this.resume(); else if (!this.screens.name) this.pause(); } if (k === 'KeyH' && !this.screens.name) this.changeHero();
  }
  heroes() { this.screens.heroes(this.settings.hero, 'gallery', { onPick: id => { this.settings.hero = id; this.save(); }, onDone: () => this.screens.menu() }); }
  openSettings() { this.screens.settings(() => this.screens.menu()); } openHelp() { this.screens.help(() => this.screens.menu()); }
}
const app = new App(); window.arena = app; app.boot().catch(e => { document.getElementById('bootmsg').textContent = 'Não consegui carregar os personagens. Recarregue a página. (' + e.message + ')'; });
