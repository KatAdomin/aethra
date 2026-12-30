// Partida vista pelo jogador: previsão do próprio movimento, interpolação dos outros, câmera e reação aos eventos.
import * as THREE from '../lib/three.module.min.js'; import { CONFIG, DT, PLAYER, FLAG, BTN } from '../../shared/config.js'; import { CHARACTERS } from '../../shared/characters/index.js';
import { stepMove, newMoveState, cameraRay, raycast, clampRooms, lineOfSight } from '../../shared/physics.js'; import { lerp, wrapAngle, clamp, r3, aimDir } from '../../shared/math.js'; import { rayPlayer } from '../../shared/sim/match.js';
import { PACE } from '../../shared/characters/pace.js'; import { MODES } from '../../shared/modes/index.js'; import { VIEWS } from './modes/index.js'; import { World, loadWorld, TEAM } from './world.js'; import { Effects } from './fx.js'; import { holdProp } from './props.js'; import { energy, SPH } from './effects/parts.js'; import { themeOf, extra } from './effects/skins.js'; import { PEN, makeCharacter, isReady } from './character.js'; import { makeTrail, arrive, finish, gesture } from './cosmetics/index.js'; import { AimLock } from './aimlock.js'; import { sfx, ui as snd, setListener } from './audio.js'; import { SnapClock } from './net/clock.js'; import { DATA } from './net/options.js'; import { warmUp, warmHero } from './warm.js';

const SWING = 1 / PACE.melee.windup;                                   // o golpe de perto é mais lento: a animação acompanha
const AHEAD = 0.1;                                                    // foto atrasada: por quanto tempo os outros seguem no mesmo passo (s)
const REWIND = 0.25;                                                  // até onde o servidor volta no tempo para conferir um golpe (s)
/** Sons extras de um efeito já em andamento: [personagem][habilidade](valor do evento). */
const EXTRA = { character03: { 2: () => 'bite', 3: a => ['cry', 'thunder', 'thunder'][a], 4: a => ['arrive', 'swing', 'swing', 'swing', 'roar', 'sweep', 'stomp', 'stomp', , 'broken'][a] }, character05: { 4: a => a && 'strike' }, character06: { 1: () => 'land' }, character08: { 2: a => a && 'release', 4: a => a && 'quake' }, character09: { 4: () => 'prize' }, character10: { 3: a => a && 'pull' }, character11: { 3: a => a && (a > 1 ? 'nova' : 'burst') }, character12: { 1: () => 'wall', 2: a => a && 'swap', 3: a => a && 'crack' },
  character13: { 3: a => a && 'toll' }, character14: { 2: a => a && 'pulse' }, character15: { 2: a => a && 'pop', 3: a => a && 'touch' }, character16: { 1: () => 'land', 4: a => a && 'impact' }, character17: { 2: a => a && 'sprout' }, character19: { 3: a => a && 'mark' }, character20: { 4: a => a === 2 && 'sever' },
  character21: { 4: a => a && (a > 1 ? 'last' : 'strike') }, character22: { 2: a => a && 'bloom', 4: a => a && 'shatter' }, character23: { 2: a => a && 'charm', 3: a => a && 'gift', 4: a => a && 'gift' }, character24: { 1: () => 'blast' }, character25: { 1: () => 'land', 3: a => a && 'verdict', 4: a => a && 'verdict' }, character26: { 4: a => a && 'nova' }, character27: { 3: a => a && 'slam' },
  character29: { 2: a => a && 'pulse' }, character30: { 1: () => 'land' }, character31: { 2: a => a && 'strike', 3: a => a && 'pulse' }, character32: { 2: a => a && 'punch', 3: a => a && 'pulse', 4: a => a && 'punch' }, character33: { 4: a => a === 9 ? 'last' : 'shot' }, character34: { 2: a => a && 'cut', 4: a => a === 9 && 'final' }, character35: { 2: a => a && 'rise', 3: a => a && 'mark' },
  character37: { 3: a => a && 'mark' }, character38: { 2: a => a > 9 && 'crash', 4: a => a > 9 && (a === 15 ? 'house' : 'crash') }, character39: { 1: () => 'land', 2: a => a && 'boom', 4: a => a && 'boom' }, character40: { 3: a => a && 'bite' }, character41: { 2: a => a && 'strike', 4: a => a && 'last' } };
const F = { ID: 0, X: 1, Y: 2, Z: 3, VX: 4, VY: 5, VZ: 6, YAW: 7, PITCH: 8, HP: 9, SH: 10, FL: 11, ULT: 12, MK: 13 };

export class Game {
  constructor(screen, session, input, hud, settings) {
    const renderer = screen.r; Object.assign(this, { screen, renderer, session, input, hud, settings });
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.1, 500); this.views = new Map(); this.roster = new Map(); this.snaps = []; this.clock = new SnapClock(settings.net.smooth, session.local); this.seenAt = 0; this.heard = 0; this.sent = 0; this.seq = 0; this.pending = []; this.out = []; this.acc = 0; this.t = 0;
    this.st = newMoveState(); this.prev = { x: 0, y: 0, z: 0 }; this.err = new THREE.Vector3(); this.me = null; this.team = 0; this.lastPhase = null; this.camPos = new THREE.Vector3(); this.kick = 0; this.steps = 0; this.dmgDir = []; this.cam = null; this.disposed = false;
    session.on.welcome = m => this.enter(m); session.on.snap = s => this.onSnap(s);
  }
  /** Só aqui se sabe o modo e o mapa: baixa esse mapa e monta a cena. O que chega enquanto isso fica guardado. */
  async enter(m) {
    this.id = m.id; this.team = m.team; this.ranked = !!m.ranked; this.mode = MODES[m.mode] || MODES.altar; this.step?.(0.4, m); const w = await loadWorld(m.map || 'map01'); if (this.disposed) return; this.step?.(0.75, m);
    this.map = w.map; this.lock = new AimLock(w.map); this.world = new World(w); this.scene = this.world.scene; this.fx = new Effects(this.scene, this.camera); this.fx.find = id => this.views.get(id)?.ch; this.fx.friend = id => this.roster.get(id)?.team === this.team; this.view = new VIEWS[this.mode.id](this); this.world.setTeam(m.team); this.hud.welcome(m); this.screen.join(this); this.world.mirrors.set(this.world.level, this.renderer);
    this.renderer.compile(this.scene, this.camera); if (this.early) this.onSnap(this.early);
  }
  /** Trocou de lugar com um inimigo: já sai olhando para ele, que ficou onde a pessoa estava. */
  turnTo(id, x, z) { if (this.roster.get(id)?.team === this.team) return; const o = this.cur.map.get(id); if (o) { this.input.yaw = Math.atan2(o[1] - x, o[3] - z); this.input.pitch = clamp(this.input.pitch, -0.2, 0.15); } }
  /** Cosméticos que o jogador está usando: { espaço: item }. Vêm do servidor junto com a lista de jogadores. */
  look(id) { return this.roster.get(id)?.l || {}; }
  heroOf(id) { return this.roster.get(id)?.hero || 'character01'; }

  // ---------------------------------------------------------------- rede
  onSnap(s) {
    if (this.disposed) return; if (!this.world) { this.early = { ...s, r: s.r || this.early?.r, ev: [] }; return; } const now = performance.now() / 1000, st = s.k * DT;
    if (s.r) { this.roster = new Map(s.r.map(r => [r.id, r])); this.team = this.roster.get(this.id)?.team ?? this.team; this.world.setTeam(this.team); }
    this.clock.push(now, st); this.heard = now; s.time = st; s.map = new Map(s.p.map(p => [p[0], p])); this.snaps.push(s); if (this.snaps.length > 40) this.snaps.shift(); this.cur = s;
    if (s.me) this.reconcile(s.me);
    if (s.ph !== this.lastPhase) { const first = this.lastPhase === null; this.lastPhase = s.ph; if (s.ph === 'select') { this.fx.clear(); this.face(); } if (s.ph === 'play' && !first) for (const v of this.views.values()) if (v.ch && this.look(v.id).arrival) arrive(this.fx, this.look(v.id).arrival, v.ch.root.position.clone(), v.hero, v.ch); this.hud.phase(s.ph, s.w, this.team, first); if (s.ph === 'ended') this.podium(s.w); }
    for (const e of s.ev) this.event(e); this.hud.snapshot(s, this);
  }
  /** Olha para dentro do mapa, a partir da base. */
  face() { this.input.yaw = this.map.spawns[this.team][0].yaw; this.input.pitch = 0; }
  reconcile(me) {
    const was = this.me; this.me = me; const old = this.pos(1), def = CHARACTERS[this.heroOf(this.id)];
    if (me.dead > 0) { this.pending.length = 0; Object.assign(this.st, me.st); this.err.set(0, 0, 0); return; }
    if (!was || was.dead > 0) { this.pending.length = 0; Object.assign(this.st, me.st); this.input.yaw = me.st.yaw; this.input.pitch = 0; this.err.set(0, 0, 0); Object.assign(this.prev, { x: this.st.x, y: this.st.y, z: this.st.z }); return; }
    this.pending = this.pending.filter(c => c.seq > me.q); Object.assign(this.st, me.st); for (const c of this.pending) this.predict(c, def);
    const dx = old.x - this.st.x, dy = old.y - this.st.y, dz = old.z - this.st.z; if (Math.hypot(dx, dy, dz) < 4) this.err.set(dx, dy, dz); else { this.err.set(0, 0, 0); Object.assign(this.prev, { x: this.st.x, y: this.st.y, z: this.st.z }); }
  }
  predict(c, def) {
    let k = c; const ph = this.lastPhase; if (ph === 'ended' || this.me?.stun > 0) k = { ...c, b: 0, mx: 0, mz: 0 }; else if (ph === 'select') k = { ...c, b: c.b & BTN.JUMP };
    stepMove(this.st, k, def, this.map, DT); clampRooms(this.st, this.team, ph === 'play' && this.mode.held?.({ lock: this.cur?.o.lk }) ? 'select' : ph, this.map);
  }
  pos(a) { return { x: lerp(this.prev.x, this.st.x, a) + this.err.x, y: lerp(this.prev.y, this.st.y, a) + this.err.y, z: lerp(this.prev.z, this.st.z, a) + this.err.z }; }

  // ---------------------------------------------------------------- eventos da simulação
  event(e) {
    const [k, a, b, c, d, f, g, h, i] = e, me = this.id, view = this.views.get(a), P = (x, y, z) => ({ x, y, z });
    if (this.view.event(e)) return;
    switch (k) {
      case 'cast': {
        if (!view?.ch) break; const hero = view.hero, clips = view.ch.anim.set.clips, clip = b ? `a${b}` : clips.primary3 ? `primary${c % 4}` : clips[`primary${c % 3}`] ? `primary${c % 3}` : `primary${c % 2}`; view.ch.anim.play(clip, { speed: b || CHARACTERS[hero].primary.behavior !== 'melee' ? 1 : SWING });
        const from = b === 1 ? [view.last?.x ?? c, view.last?.y ?? d, view.last?.z ?? f] : null; this.fx.cast(hero, b, view.ch, from, b ? 0 : c); sfx(hero, b, a === me ? null : view.ch.root.position, a === me ? 0.8 : 1);
        if (a === me) { this.kick = Math.max(this.kick, b === 0 ? 0.25 : 0.6); this.hud.cast(b); } view.prop?.use(clip); if (b === 4) this.hud.ultCall(this.roster.get(a), this.team); break;
      }
      case 'reload': if (a === me) snd('reload'); else if (view?.ch) snd('reload', 0.5, view.ch.root.position); if (view?.ch && !(view.data?.[F.FL] & FLAG.CLOAK)) this.fx.reload(view.ch, CHARACTERS[view.hero]); break;
      case 'ps': this.fx.shoot(a, this.heroOf(b), c, [d, f, g], [h, i, e[9]], b === me, this.views.get(b)?.ch); break;
      case 'pe': { const s = this.fx.endShot(a, [b, c, d], f); if (s && f) sfx(s.hero, 'hit', P(b, c, d), 0.7); break; }
      case 'fx': { const hero = this.heroOf(b); if (a === 2 && b === me && !g && hero === 'character12') this.turnTo(h, c, f); this.fx.ability(hero, a, c, d, f, g, h, this.camera.position, this.views.get(b)?.ch, id => this.views.get(id)?.ch); const x = EXTRA[hero]?.[a]?.(g); if (x) sfx(hero, x, P(c, d, f)); break; }
      case 'hit': { const hero = this.heroOf(a); if (a === me && b === 1 && CHARACTERS[hero].abilities[0].carry && !this.held) { const v = [...this.views.values()].filter(v => v.ch && this.roster.get(v.id)?.team !== this.team).sort((v, w) => Math.hypot(v.ch.root.position.x - c, v.ch.root.position.z - f) - Math.hypot(w.ch.root.position.x - c, w.ch.root.position.z - f))[0]; this.held = v && { id: v.id, t: 0.14 }; } this.fx.hit(hero, b, c, d, f, view?.ch); sfx(hero, 'hit', P(c, d, f), 0.8); break; }
      case 'dmg': { const v = this.views.get(b); v?.ch?.flash('#ff8a7a', d > 1 ? 0.14 : 0.3); if (d < 2 && v?.ch) this.flinch(view, v, c / 50); if (a === me && b !== me) { if (d < 2) { this.hud.hitmark(d); snd(d ? 'crit' : 'hitmark'); } if (v) this.hud.number(v.pos(), c, d); } if (b === me) { snd('hurt', Math.min(1, 0.5 + c / 80)); const s = this.views.get(a)?.pos(); this.hud.hurt(s ? Math.atan2(s.x - this.st.x, s.z - this.st.z) : null, c); this.fx.shake = Math.min(1, this.fx.shake + c / 160); } break; }
      case 'sd': { const o = this.fx.ents.get(b)?.o.position; if (a !== me || !o) break; this.hud.hitmark(0); snd('hitmark'); this.hud.number({ x: o.x, y: o.y + 1.4, z: o.z }, c, 0); break; }      // dano em uma invocação grande
      case 'heal': { const v = this.views.get(a); if (v?.ch) this.fx.heal(v.ch.root.position); if (a === me) snd('heal', 0.7); break; }
      case 'kill': { const v = this.views.get(b), t = this.roster.get(b), s = this.roster.get(a); if (v?.ch) { const o = this.views.get(a)?.pos(), q = v.ch.root.position; finish(this.fx, a !== b && this.look(a).finish, q.clone(), this.heroOf(a), v.hero, o ? Math.atan2(q.x - o.x, q.z - o.z) : 0); } this.hud.kill(s, t, this.team, me, c); if (a === me) snd('kill'); if (b === me) snd('death', 0.7); break; }
      case 'spawn': { const v = this.views.get(a); if (v) { v.snap = true; if (v.ch && this.lastPhase !== 'select') arrive(this.fx, this.look(a).arrival, { x: b, y: c, z: d }, this.heroOf(a), v.ch); } break; }
      case 'gesture': if (view?.ch) { view.ch.anim.play(this.look(a).gesture || 'show'); gesture(this.fx, this.look(a).gesture, view.ch); } if (view?.prop && !this.look(a).gesture) view.prop.use('show'); break;
      case 'perk': if (view?.ch && !(view.data?.[F.FL] & FLAG.CLOAK)) this.fx.perk(view.ch, CHARACTERS[view.hero].colors, b); if (a === me) this.hud.perk(); break;
      case 'pack': snd('heal', 0.8, this.map.packs[a]); break;
      case 'overtime': this.hud.banner('Prorrogação', 'neutral'); snd('ult'); break;
    }
  }

  // ---------------------------------------------------------------- quadro
  update(dt) {
    if (!this.world) return; this.t += dt; this.session.update(dt); this.sample(dt); const s = this.cur; if (!s) return; this.sync(dt, s); this.aim(dt);
    this.fx.syncEntities(s.e, id => this.heroOf(id), dt); this.fx.update(dt, innerHeight * this.renderer.getPixelRatio() * 0.72); this.updateCamera(dt);
    this.world.update(this.t, dt, this.camPos, s.h); this.view.update(this.t, dt, s.o, this.camPos); this.hud.frame(this, dt); this.hud.link(this, dt);
  }
  /** Oponentes que a mira pode seguir: em pé, à vista e fora da base. */
  foes() { const out = []; for (const [id, v] of this.views) if (v.data && this.roster.get(id)?.team === 1 - this.team && !(v.data[F.FL] & (FLAG.DEAD | FLAG.HIDDEN | FLAG.INVULN | FLAG.CLOAK))) { const p = v.pos(); out.push({ id, x: p.x, y: p.y, z: p.z, vx: v.data[F.VX], vz: v.data[F.VZ] }); } for (const e of this.giants()) out.push({ id: `e${e[0]}`, x: e[3], y: e[4] + 0.9, z: e[5], vx: 0, vz: 0 }); return out; }
  /** Colossos do outro time em campo. */
  giants() { return this.cur ? this.cur.e.filter(e => e[1] === 'general' && this.roster.get(e[2])?.team === 1 - this.team) : []; }
  get reach() { const pr = CHARACTERS[this.heroOf(this.id)].primary; return pr.behavior === 'melee' ? pr.range : pr.speed * pr.life * 0.95; }
  get able() { return this.lastPhase === 'play' && !!this.cur && this.input.enabled && !!this.me && !(this.me.dead > 0) && !(this.me.stun > 0); }
  /** Trava de mira, só no toque. Corpo a corpo também gruda de longe, para acompanhar a aproximação. */
  aim(dt) {
    const L = this.lock, on = this.input.touch && this.settings.aimlock && this.able; if (on) L.update(dt, this.pos(this.acc / DT), this.foes(), this.input, { range: clamp(this.reach, 14, 40), force: this.settings.grip || 1 }); else L.drop(this.input);
    if ((L.id !== null) !== this.isLocked) { this.isLocked = L.id !== null; this.hud.locked(this.isLocked); }
  }
  /** Presa no alvo, com ele à vista e ao alcance? */
  lockHit() { const L = this.lock, p = L.foe; return !!p && this.able && !L.unseen && L.off < 0.03 && Math.hypot(p.x - this.st.x, p.y - this.st.y, p.z - this.st.z) < this.reach + PLAYER.radius; }
  /** Há um oponente sob a mira, visível e ao alcance do ataque básico? (tiro automático no toque) */
  onTarget() {
    if (!this.able) return false;
    const pr = CHARACTERS[this.heroOf(this.id)].primary, s = this.st, { origin: c, dir } = cameraRay(s, this.input.yaw, this.input.pitch), skip = CONFIG.camera.dist * 0.9, o = { x: c.x + dir.x * skip, y: c.y + dir.y * skip, z: c.z + dir.z * skip }, melee = pr.behavior === 'melee', reach = this.reach, wall = raycast(this.map, o, dir, reach + 2);
    const foes = this.cur.e.filter(e => e[1] === 'hound' && this.roster.get(e[2])?.team === 1 - this.team).map(e => ({ x: e[3], y: e[4] - 0.4, z: e[5] }));
    foes.push(...this.foes(), ...this.giants().map(e => ({ x: e[3], y: e[4], z: e[5] })));
    const f = aimDir(this.input.yaw, clamp(this.input.pitch, -0.7, 0.7)), eye = { x: s.x, y: s.y + PLAYER.eye, z: s.z };
    return foes.some(p => {
      const x = p.x - s.x, y = p.y - s.y, z = p.z - s.z, L = Math.hypot(x, y, z); if (L > reach + PLAYER.radius) return false;
      const h = rayPlayer(o, dir, { st: p }, 0.12); if (h !== null && h < wall) return true;
      // de perto a câmera fica ao lado do personagem: no corpo a corpo vale quem está bem à frente dele
      return melee && (x * f.x + y * f.y + z * f.z) / (L || 1) > 0.9 && lineOfSight(this.map, eye, { x: p.x, y: p.y + 1.1, z: p.z });
    });
  }
  sample(dt) {
    const hot = this.input.touch && this.settings.autofire && (this.lockHit() || this.onTarget()); this.autoT = hot ? 0.1 : Math.max(0, (this.autoT || 0) - dt); const auto = this.autoT > 0 && this.input.enabled; if (auto !== this.auto) { this.auto = auto; this.hud.target(auto); }
    if (!this.me || this.session.down) return; this.acc = Math.min(0.2, this.acc + dt); const def = CHARACTERS[this.heroOf(this.id)], shot = this.lock.foe && this.able ? this.lock.shot(this.st, this.input, def.primary, Math.max(0, this.clock.delay + (this.session.local ? 0 : this.session.rtt / 1000) - (def.primary.behavior === 'melee' ? REWIND : 0))) : null;   // o corpo a corpo já vale contra o que se vê na tela
    while (this.acc >= DT) {
      this.acc -= DT; if (this.me.dead > 0) continue; const i = this.input.read(), c = { seq: ++this.seq, b: i.b | (auto ? BTN.PRIMARY : 0), mx: r3(i.mx), mz: r3(i.mz), yaw: r3(i.yaw), pitch: r3(i.pitch) };
      // com a mira travada, o golpe comum sai para onde o alvo vai estar; a câmera e a direção do passo não mudam
      if (shot && c.b & BTN.PRIMARY && !(c.b & (BTN.A1 | BTN.A2 | BTN.A3 | BTN.A4))) { const q = wrapAngle(shot.yaw - i.yaw), sn = Math.sin(q), cs = Math.cos(q); c.yaw = r3(shot.yaw); c.pitch = r3(shot.pitch); c.mx = r3(i.mz * sn + i.mx * cs); c.mz = r3(i.mz * cs - i.mx * sn); }
      Object.assign(this.prev, { x: this.st.x, y: this.st.y, z: this.st.z }); const g = this.st.ground, vy = this.st.vy; this.predict(c, def); this.pending.push(c); if (this.pending.length > 120) this.pending.shift();
      if (g && !this.st.ground && this.st.vy > 5) snd(this.st.vy > 12 ? 'pad' : 'jump'); if (!g && this.st.ground && vy < -6) snd('land'); this.err.multiplyScalar(Math.exp(-14 * DT)); this.out.push([c.seq, c.b, c.mx, c.mz, c.yaw, c.pitch]); if (this.out.length >= DATA[this.settings.net.data].batch) this.flush();
    }
  }
  flush() { this.session.sendCmds(this.out, this.seenAt, this.cur.k); this.out = []; this.sent = this.t; }
  /** Opções de conexão mudadas no meio da partida. */
  tune(net) { this.clock.mode = net.smooth; this.session.tune(net); }
  sync(dt, s) {
    const rt = this.clock.at(performance.now() / 1000, dt); if (this.t - this.sent > 0.25) { this.sent = this.t; this.session.ack(s.k); } this.seenAt = Math.max(1, Math.round(Math.min(rt, s.time) / DT)); const over = clamp(rt - s.time, 0, AHEAD); let i = this.snaps.length - 1; while (i > 0 && this.snaps[i].time > rt) i--; const A = this.snaps[i], B = this.snaps[Math.min(i + 1, this.snaps.length - 1)], k = B === A ? 0 : clamp((rt - A.time) / (B.time - A.time), 0, 1);
    for (const p of s.p) if (!this.views.has(p[0])) this.views.set(p[0], this.newView(p[0]));
    for (const [id, v] of this.views) {
      const p = s.map.get(id); if (!p) { v.trail?.end?.(); v.ch?.dispose(); this.views.delete(id); continue; } const hero = this.heroOf(id); const skin = this.look(id).skin; if (v.hero !== hero || v.skin !== skin) this.loadView(v, hero, skin); const mine = id === this.id; v.data = p; if (!v.ch) continue;
      let x, y, z, yaw, pitch, vx, vy, vz, fl = p[F.FL];
      if (mine && !(this.me?.dead > 0)) { const q = this.pos(this.acc / DT); ({ x, y, z } = q); yaw = this.input.yaw; pitch = this.input.pitch; vx = this.st.vx; vy = this.st.vy; vz = this.st.vz; if (this.st.dashT > 0) { vx = this.st.dvx; vz = this.st.dvz; } fl = fl & ~FLAG.GROUND | (this.st.ground ? 1 : 0); }
      else { const a = A.map.get(id) || p, b = B.map.get(id) || p, far = Math.hypot(a[1] - b[1], a[3] - b[3]) > 5, q = far ? 1 : k; x = lerp(a[1], b[1], q); y = lerp(a[2], b[2], q); z = lerp(a[3], b[3], q); yaw = a[7] + wrapAngle(b[7] - a[7]) * q; pitch = lerp(a[8], b[8], q); vx = lerp(a[4], b[4], q); vy = lerp(a[5], b[5], q); vz = lerp(a[6], b[6], q); if (over && B === A && !(fl & FLAG.DEAD) && !far) { const S = Math.hypot(vx, vz); if (S > 0.5) { const d = { x: vx / S, y: 0, z: vz / S }, L = Math.min(S * over, 0.8, Math.max(0, raycast(this.map, { x, y: y + 1, z }, d, 1.2) - 0.4)); x += d.x * L; z += d.z * L; } } if (this.held?.id === id) this.hold(dt, o => { x = o.x; z = o.z; }); }
      const r = v.ch.root, dead = !!(fl & FLAG.DEAD), dist = Math.hypot(vx, vz); v.last = { x: r.position.x, y: r.position.y, z: r.position.z }; r.position.set(x, y, z); r.rotation.y = yaw; const sn = Math.sin(yaw), cs = Math.cos(yaw);
      // velocidade no referencial do personagem (x = esquerda, z = frente)
      if (v.ch.outline && v.ch.alpha === 1) { const foe = !mine && this.roster.get(id)?.team !== this.team; v.ch.outline.visible = this.full || mine || foe; if (v.ch.halo) v.ch.halo.visible = this.full || foe; } const slow = !this.full && !mine && Math.hypot(x - this.camPos.x, z - this.camPos.z) > 18; v.owed = (v.owed || 0) + dt; if (!slow || (v.turn = (v.turn || 0) + 1) % 3 === 0) { v.ch.update(v.owed, { vx: vx * cs - vz * sn, vz: vx * sn + vz * cs, vy, yaw, ground: !!(fl & FLAG.GROUND), pitch, dead, reload: !!(fl & FLAG.RELOAD), reloadFor: CHARACTERS[v.hero].primary.reload, fly: !!(fl & FLAG.SOAR), stun: !!(fl & FLAG.STUN), hurt: dead ? 0 : Math.max(0, 1 - p[F.HP] / (CHARACTERS[v.hero].health * 0.32)) }); v.owed = 0; } v.deadT = dead ? (v.deadT || 0) + dt : 0;
      const hid = fl & FLAG.HIDDEN ? 1 : 0; v.sink = lerp(v.sink || 0, hid, 1 - Math.exp(-16 * dt)); v.ch.model.position.y = -1.55 * v.sink + (v.ch.lift || 0); v.ch.u.fade.value = Math.max(v.sink * 0.95, dead ? clamp((v.deadT - 1.6) / 0.8, 0, 1) : 0); r.visible = !(dead && v.deadT > 2.6) && !(mine && this.camClose);
      if (hid && Math.random() < 0.8) this.fx.trail(v.ch, '#15122c', 2, true); if (fl & FLAG.EMPOWER) { v.ch.u.rim.value.set(themeOf(skin)?.main || CHARACTERS[hero].colors.main); v.ch.u.rimK.value = 1.5 + Math.sin(this.t * 9) * 0.4; if (Math.random() < 0.7) this.fx.trail(v.ch, Math.random() < 0.5 ? CHARACTERS[hero].colors.main : CHARACTERS[hero].colors.alt, 1); } else { v.ch.u.rim.value.set(0x9fb4ff); v.ch.u.rimK.value = 0.32 * this.rim; }
      if (fl & FLAG.ROOT && !(fl & FLAG.STUN) && Math.random() < 0.4) this.fx.dark.add(x + (Math.random() - 0.5) * 0.8, y + 0.2, z + (Math.random() - 0.5) * 0.8, 0, 1.4, 0, new THREE.Color('#15122c'), 0.35, 0.5, 0, 1, 0.8);
      const want = this.look(id).trail; if (v.trailId !== want) { v.trail?.end?.(); v.trail = want ? makeTrail(this.fx, want, hero) : null; v.trailId = want; }
      const theme = themeOf(skin); if (theme?.step && !v.trail && dist > 3 && !dead && !hid && !(fl & FLAG.CLOAK) && fl & FLAG.GROUND && (v.stepT = (v.stepT || 0) + dt) > 0.11) { v.stepT = 0; extra.step(this.fx, theme, r.position); }
      v.trail?.update(dt, { ch: v.ch, p: r.position, on: dist > 2 && !dead && !hid && r.visible && !(fl & FLAG.CLOAK), ground: !!(fl & FLAG.GROUND) });
      v.prop?.update(dt); this.dress(v, p, fl, dt, mine, dead);
      if (fl & FLAG.GROUND && dist > 2 && !dead && !hid) { const q = v.ch.anim.phase, w = Math.floor(q / Math.PI); if (w !== v.stepN) { v.stepN = w; snd('step', mine ? 0.7 : 1, mine ? null : r.position); } }
    }
  }
  /** Alvo carregado em uma investida: aparece à frente de quem carrega. Sem isto ele ficaria para trás, porque os outros são vistos com um pequeno atraso. */
  hold(dt, put) { const h = this.held, s = this.st, p = this.pos(this.acc / DT); if (s.dashT > 0) { const L = Math.hypot(s.dvx, s.dvz) || 1; h.dx = s.dvx / L * 1.15; h.dz = s.dvz / L * 1.15; } else if ((h.t -= dt) <= 0) this.held = null; if (h.dx !== undefined) put({ x: p.x + h.dx, z: p.z + h.dz }); }
  /** Estados que mudam a aparência: escudo, couraça, tamanho, camuflagem, impulso e silêncio. */
  dress(v, p, fl, dt, mine, dead) {
    const def = CHARACTERS[v.hero], C = def.colors, ch = v.ch, q = ch.root.position, near = k => 1 - Math.exp(-k * dt), ally = mine || this.roster.get(v.id)?.team === this.team;
    const big = fl & FLAG.EMPOWER && def.abilities[3].scale || 1; v.size = lerp(v.size || 1, big, near(7)); ch.root.scale.setScalar(Math.abs(v.size - 1) < 0.004 ? 1 : v.size);
    v.alpha = lerp(v.alpha ?? 1, fl & FLAG.CLOAK && !dead ? ally ? 0.42 : 0.07 : 1, near(12)); ch.setAlpha(v.alpha > 0.985 ? 1 : v.alpha);
    const brace = !!(fl & FLAG.BRACE), want = !dead && ch.root.visible && !(fl & (FLAG.HIDDEN | FLAG.CLOAK)) ? brace ? 1 : p[F.SH] > 0 ? 0.5 : 0 : 0;
    if (want && !v.shell) { v.shell = new THREE.Mesh(SPH, energy('#ffffff', '#ffffff', 0, 0)); v.shell.position.y = 0.98; v.shell.renderOrder = 4; ch.root.add(v.shell); }
    ch.aloft = !dead && !!(fl & FLAG.SOAR);
    if (v.shell) { const u = v.shell.material.uniforms, c = brace ? C : { alt: '#ffffff', main: ally ? '#7cc4ff' : '#ff8d96' }; u.a.value.set(c.alt); u.b.value.set(c.main); u.t.value += dt * (brace ? 1.6 : 0.6); u.k.value = lerp(u.k.value, want, near(10)); v.shell.visible = u.k.value > 0.02; const s = 1 + Math.sin(this.t * 6) * (brace ? 0.03 : 0); v.shell.scale.set(0.88 * s, 1.18 * s, 0.88 * s); }
    if (dead) return; if (fl & FLAG.CHARGED && Math.random() < dt * 40) { const h = ch.boneWorld(Math.random() < 0.5 ? 'handL' : 'handR'); this.fx.glow.add(h.x, h.y, h.z, (Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2, new THREE.Color(Math.random() < 0.5 ? C.main : C.alt), 0.16, 0.3); }
    if (fl & FLAG.BOOST && Math.random() < dt * 26) this.fx.trail(ch, Math.random() < 0.5 ? '#ffd34a' : '#ff8ad0', 1);
    if (fl & FLAG.MUTE && (v.muteT = (v.muteT || 0) - dt) <= 0) { v.muteT = 0.3; this.fx.ring({ x: q.x, y: q.y + 2.05, z: q.z }, '#ffd34a', 0.38, 0.2, 0.34, { y: 0 }); }
    const often = (k, every) => (v[k] = (v[k] || 0) - dt) <= 0 && (v[k] = every);
    if (fl & FLAG.FRAIL && often('frailT', 0.45)) { this.fx.ring({ x: q.x, y: q.y + 1.1, z: q.z }, '#ff4a5c', 0.95, 0.5, 0.42, { y: 0, o: 0.8 }); this.fx.burst({ x: q.x, y: q.y + 1.1, z: q.z }, '#ff4a5c', 3, 1.5, 0.12, 0.4, { spread: 0.4 }); }
    if (fl & FLAG.WEAK && Math.random() < dt * 14) this.fx.dark.add(q.x + (Math.random() - 0.5) * 0.7, q.y + 1.9, q.z + (Math.random() - 0.5) * 0.7, 0, -1.3, 0, new THREE.Color('#4a4f7a'), 0.3, 0.8, 0, 0.6, 0.7);
    if (fl & FLAG.POISON && Math.random() < dt * 16) this.fx.glow.add(q.x + (Math.random() - 0.5) * 0.8, q.y + 0.3 + Math.random() * 1.4, q.z + (Math.random() - 0.5) * 0.8, 0, 0.9, 0, new THREE.Color(Math.random() < 0.6 ? '#b06bff' : '#7dff9a'), 0.2, 0.7, 0, 1);
    if (fl & FLAG.SHELTER && often('shelterT', 0.5)) { this.fx.ring(q, '#fff0a8', 0.5, 1.1, 0.5, { o: 0.8 }); this.fx.ring({ x: q.x, y: q.y + 2.2, z: q.z }, '#fff0a8', 0.3, 0.42, 0.52, { y: 0, o: 0.95 }); }
    if (fl & FLAG.SOAR && Math.random() < dt * 40) this.fx.glow.add(q.x + (Math.random() - 0.5) * 0.5, q.y + 0.1, q.z + (Math.random() - 0.5) * 0.5, 0, -2.4, 0, new THREE.Color(Math.random() < 0.5 ? C.main : C.alt), 0.2, 0.5, 0, 1);
    // só quem usou vê o ponto para onde pode voltar
    if (mine && this.st.rT > 0 && /^(double|chain)$/.test(def.abilities[0].behavior)) { if (Math.random() < dt * 40) this.fx.trail(ch, C.alt, 1); }
    else if (mine && this.st.rT > 0 && (this.echoT = (this.echoT || 0) - dt) <= 0) { this.echoT = 0.16; const o = { x: this.st.rx, y: this.st.ry, z: this.st.rz }; this.fx.ring(o, C.main, 0.9, 0.5, 0.4); for (let i = 0; i < 3; i++) this.fx.glow.add(o.x + (Math.random() - 0.5) * 0.7, o.y + Math.random() * 1.6, o.z + (Math.random() - 0.5) * 0.7, 0, 0.9, 0, new THREE.Color(C.main), 0.2, 0.55, 0, 0.5); }
  }
  newView(id) { const v = { id, hero: null, ch: null, data: null, pos: () => v.ch ? v.ch.root.position : v.data ? { x: v.data[1], y: v.data[2], z: v.data[3] } : { x: 0, y: 0, z: 0 } }; return v; }
  async loadView(v, hero, skin) {
    v.hero = hero; v.skin = skin; v.trail?.end?.(); v.trail = null; v.trailId = undefined; v.ch?.dispose(); v.ch = null; v.prop = v.shell = null; const mine = v.id === this.id, ally = this.roster.get(v.id)?.team === this.team;
    const put = async s => {
      const ch = await makeCharacter(hero, { skin: s, outline: PEN, width: mine ? 0.011 : 0.0125, team: mine ? null : ally ? TEAM.ally : TEAM.enemy }), old = v.ch;
      if (this.disposed || this.views.get(v.id) !== v || v.hero !== hero || v.skin !== skin) return ch.dispose();
      if (old) { ch.root.position.copy(old.root.position); ch.root.rotation.copy(old.root.rotation); old.dispose(); } v.shell = null; v.ch = ch; ch.root.userData.mobile = true; this.scene.add(ch.root); v.prop = holdProp(ch); if (this.warmed) warmHero(this, hero, ch);
    };
    // enquanto a skin baixa, o original aparece no lugar: ninguém fica invisível
    try { if (skin && !isReady(hero, skin)) await put(); await put(skin); } catch { if (v.hero === hero && !v.ch) v.hero = null; }
  }
  /** Aliados em pé que dá para acompanhar: só nos modos em que a pessoa não volta logo (Última Equipe). */
  get mates() { return this.me?.dead > 60 ? [...this.views.values()].filter(v => v.id !== this.id && v.ch && v.data && this.roster.get(v.id)?.team === this.team && !(v.data[F.FL] & FLAG.DEAD)) : []; }
  watched() { const L = this.mates; if (!L.length) return null; const v = L.find(v => v.id === this.watchId) || L[0]; this.watchId = v.id; return v; }
  watchNext() { const L = this.mates; if (L.length) this.watchId = L[(L.findIndex(v => v.id === this.watchId) + 1) % L.length].id; }
  updateCamera(dt) {
    const v = this.views.get(this.id), c = CONFIG.camera; this.kick = lerp(this.kick, 0, 1 - Math.exp(-12 * dt)); let p = this.pos(this.acc / DT), yaw = this.input.yaw, pitch = this.input.pitch;
    if (this.lastPhase === 'ended') { const t = this.t * 0.25, { r, h } = this.map.view; this.camera.position.set(Math.cos(t) * r, h, Math.sin(t) * r); this.camera.lookAt(0, 2, 0); this.camPos.set(0, 0, 0); return; }
    if (this.me?.dead > 0) { const w = this.watched(); if (w) p = w.ch.root.position; else if (v?.ch) p = v.ch.root.position; } const { pivot, dir } = cameraRay({ x: p.x, y: p.y, z: p.z }, yaw, pitch);
    // a câmera se aproxima quando há parede atrás; o ombro também não atravessa paredes
    const head = { x: p.x, y: pivot.y, z: p.z }, sx = pivot.x - p.x, sz = pivot.z - p.z, sl = Math.hypot(sx, sz), so = Math.max(0.05, Math.min(sl, raycast(this.map, head, { x: sx / sl, y: 0, z: sz / sl }, sl + 0.25) - 0.25)); const q = { x: p.x + sx / sl * so, y: pivot.y, z: p.z + sz / sl * so };
    const back = { x: -dir.x, y: -dir.y, z: -dir.z }, want = Math.max(0.35, raycast(this.map, q, back, c.dist + 0.3) - 0.3); this.camD = this.camD === undefined || want < this.camD ? want : lerp(this.camD, want, 1 - Math.exp(-7 * dt)); this.camClose = this.camD < 0.9 && !(this.me?.dead > 0);
    const sh = this.fx.shake * this.fx.shake * (this.settings.shake ? 0.35 : 0), S = () => (Math.random() - 0.5) * sh, D = this.camD + this.kick * 0.06; this.camera.position.set(q.x - dir.x * D + S(), q.y - dir.y * D + S(), q.z - dir.z * D + S()); this.camera.lookAt(q.x + dir.x * 40, q.y + dir.y * 40, q.z + dir.z * 40);
    const fast = this.st.dashT > 0 || this.st.surgeT > 0 ? 1 : 0, base = this.settings.fov || 70, fov = base + fast * 9 * base / 70, wide = this.camera.aspect < 1.2 ? 12 * clamp((base - 50) / 20, 0, 1) : 0; this.camera.fov = lerp(this.camera.fov, fov + wide, 1 - Math.exp(-10 * dt)); this.camera.updateProjectionMatrix(); this.camPos.set(p.x, p.y, p.z); setListener({ x: p.x, y: p.y + 1.5, z: p.z }, yaw);
  }
  /** Quem apanha é empurrado para longe de quem bateu; no golpe de perto, os dois param um instante. */
  flinch(from, to, k) {
    const p = to.ch.root, o = from?.ch?.root.position; if (!o || from === to) return to.ch.anim.hit(k); const x = p.position.x - o.x, z = p.position.z - o.z, L = Math.hypot(x, z) || 1, sn = Math.sin(p.rotation.y), cs = Math.cos(p.rotation.y); to.ch.anim.hit(k, (x * cs - z * sn) / L, (x * sn + z * cs) / L);
    if (CHARACTERS[from.hero].primary.behavior === 'melee' && L < 5.5 && from.ch.anim.act) { const t = Math.min(0.1, 0.035 + k * 0.016); from.ch.anim.stick(t); to.ch.anim.stick(t * 0.8); }
  }
  podium(w) { for (const v of this.views.values()) if (v.ch && this.roster.get(v.id)?.team === w) v.ch.anim.play(this.look(v.id).intro || 'show'); }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  /** Opções gráficas, na entrada e no meio da partida. */
  graphics(g) { this.full = !!g.cast; this.world.graphics(g); this.fx.graphics(g); this.camera.far = this.world.far; this.camera.updateProjectionMatrix(); this.rim = g.lights ? 1 : 0; }
  /** Prepara tudo o que ainda não apareceu na tela, por trás da tela de carregamento. */
  warm(say) { return warmUp(this, say); }
  render() {
    if (!this.world) return; const h = [this.fx.glow.u.h, this.fx.dark.u.h]; for (const u of h) u.value /= 2; this.world.reflect(this.renderer, this.camera, this.screen); for (const u of h) u.value *= 2;   // o espelho tem metade do tamanho
    this.screen.render(this.scene, this.camera, this.world.look.glow);
  }
  dispose() { this.disposed = true; this.screen.drop(this); this.session.close(); this.view?.dispose?.(); for (const v of this.views.values()) v.ch?.dispose(); this.fx?.clear(); this.world?.dispose(); }
}
export { F, PLAYER };
