// Partida autoritativa. Não conhece rede nem gráficos: recebe comandos, devolve estado e eventos.
import { CONFIG, DT, PLAYER, BTN, ABILITY_BTN, FLAG, IDLE_RELOAD } from '../config.js';
import { clamp, r2, r3, dist2, makeRng } from '../math.js';
import { CHARACTERS, CHARACTER_IDS, shortName } from '../characters/index.js';
import { getMap, FOR } from '../maps/index.js';
import { MODES } from '../modes/index.js';
import { stepMove, newMoveState, flying, clampRooms, raycast, cameraRay, lineOfSight } from '../physics.js';
import { BEHAVIORS, stepProjectiles, stepEntities, landing, release, repel, carry, wake } from './behaviors.js';
import { BotBrain, botName } from './bots.js';
import { perk, fresh } from './passives.js';
import { Draft } from '../draft.js';
import { pickMvp } from '../mvp.js';

const GREET = 16, GREET_MAX = 20;                                     // segundos
/** Até quantos passos no passado um golpe pode valer (250 ms). */
const PAST = 15;
const IDLE = { b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0 };

export class Match {
  /** O mapa precisa ter sido carregado antes (loadMap). Sem `map`, vale o recomendado para o modo. */
  constructor({ mode = 'altar', map = FOR[mode][0], seed = Date.now(), config = {} } = {}) {
    this.mode = MODES[mode]; this.cfg = { ...CONFIG, ...this.mode.config, ...config }; this.map = getMap(map); this.layout = this.map.layouts[mode]; this.rng = makeRng(seed);
    this.players = new Map(); this.projectiles = []; this.entities = []; this.timers = []; this.events = [];
    this.tick = 0; this.time = 0; this.nextId = 1; this.rosterDirty = true;
    this.packs = this.map.packs.map(() => 0); this.waited = 0;
    this.resetRound();
  }
  resetRound() {
    this.phase = 'select'; this.phaseT = this.cfg.phase.select; this.waited = 0; this.draft = null; this.chosen = 0;
    this.obj = this.mode.init(this); this.winner = -1; this.mvp = 0; this.clearField();
    for (const p of this.players.values()) { Object.assign(p.stats, { kills: 0, deaths: 0, assists: 0, damage: 0, healing: 0, objective: 0 }); p.ult = 0; p.use = {}; p.turn = 0; p.think = Infinity; this.spawn(p); } for (const p of this.players.values()) this.ponder(p);
    this.rosterDirty = true;
  }

  /** Tira do mapa tudo que está no ar e devolve as curas. */
  clearField() { this.projectiles.length = this.entities.length = this.timers.length = 0; this.packs.fill(0); }

  // ---------------------------------------------------------------- jogadores
  /** can(personagem): o que esta pessoa pode usar. Sem ela, qualquer um. */
  addPlayer({ name, bot = false, hero = null, team = null, look = null, can = null, rank = 0 }) {
    if (team === null) team = this.smallestTeam(bot);
    if (!bot) this.dropBotFrom(team);
    const id = this.nextId++; hero = CHARACTERS[hero] && (!can || can(hero)) ? hero : this.freeHero(team, can);
    const p = {
      id, name, bot, team, look, can, rank, hero, def: CHARACTERS[hero], nextHero: null, st: newMoveState(), cmds: [], cmd: { ...IDLE }, seq: 0,
      hp: 1, shield: 0, dead: 0, ult: 0, cds: [0, 0, 0, 0], attackT: 0, combo: 0, comboT: 0, ammo: 0, reload: 0, cast: null, stun: 0, mute: 0, dragT: 0, empower: null, brace: null, boost: null, parry: null, charge: null, frail: null, weak: null, poison: null, shelter: null, perk: fresh(), vault: false, lastHurt: -99, marks: new Map(), hurtBy: new Map(),
      stats: { kills: 0, deaths: 0, assists: 0, damage: 0, healing: 0, objective: 0 }, soft: 1, lag: 0, hist: new Float32Array((PAST + 1) * 3), mobSeen: 0, dashHits: null, ping: 0, gestureAt: -9, use: {}, turn: 0, think: Infinity,
    };
    if (bot) p.brain = new BotBrain(this, p);
    this.players.set(id, p); this.ponder(p); this.spawn(p); this.rosterDirty = true; this.draft?.adopt(p); if (this.phase === 'play') this.mode.onJoin?.(this, p); return p;
  }
  /** Gesto: só animação, não muda nada na luta. Não sai durante uma habilidade, atordoado ou fora do jogo. */
  gesture(id) { const p = this.players.get(id); if (!p || this.phase === 'select' || p.dead > 0 || p.stun > 0 || p.cast || this.time - p.gestureAt < 1.5) return false; p.gestureAt = this.time; this.emit('gesture', id); return true; }
  /** Quem caiu: um bot segura o lugar até a pessoa voltar. */
  hold(id, off) { const p = this.players.get(id); if (!p) return; p.brain = off ? new BotBrain(this, p) : null; p.off = off; p.cmds = []; p.cmd = { ...IDLE, yaw: p.st.yaw }; p.seq = 0; this.rosterDirty = true; }
  removePlayer(id) { if (this.players.delete(id)) { this.entities = this.entities.filter(e => e.owner !== id); this.rosterDirty = true; } }
  team(t) { return [...this.players.values()].filter(p => p.team === t); }
  smallestTeam(bot) {
    const n = t => this.team(t).filter(p => bot || !p.bot).length;
    return n(0) <= n(1) ? 0 : 1;
  }
  dropBotFrom(team) {
    if (this.team(team).length < this.cfg.teamSize) return;
    const b = this.team(team).find(p => p.bot); if (b) this.removePlayer(b.id);
  }
  humans() { return [...this.players.values()].filter(p => !p.bot).length; }
  isFull() { return this.humans() >= this.cfg.teamSize * 2; }
  fillBots() {
    if (!this.cfg.fillWithBots) return;
    for (const t of [0, 1]) while (this.team(t).length < this.cfg.teamSize) this.addPlayer(this.cfg.foe ? { name: shortName(this.cfg.foe), bot: true, team: t, hero: this.cfg.foe } : { name: botName(this), bot: true, team: t });
  }
  /** Um bot só, no lado com menos gente. kept: lugares guardados de cada lado. Devolve se havia lugar. */
  addBot(kept = [0, 0]) {
    if (!this.cfg.fillWithBots) return false; const n = [0, 1].map(t => this.team(t).length + kept[t]), t = n[0] <= n[1] ? 0 : 1; if (n[t] >= this.cfg.teamSize) return false;
    this.addPlayer({ name: botName(this), bot: true, team: t }); return true;
  }
  // ---- escolha fora da Ranqueada: cada um confirma quando quiser. turn guarda quem confirmou primeiro, e a tela mostra a equipe assim. Vez de escolher só existe no Draft.
  /** Quanto um bot demora para confirmar, sem esperar por ninguém. */
  ponder(p) { if (p.bot && this.phase === 'select') p.think = 0.7 + p.id * 0.61 % 1 * 3.6; }
  /** Confirma o personagem. Se um bot da equipe estava com ele, o bot pega outro. Devolve se valeu. */
  choose(id) { const p = this.players.get(id); if (!p || p.turn || this.draft || this.phase !== 'select') return false; p.turn = ++this.chosen; this.yieldTo(p); this.rosterDirty = true; return true; }
  yieldTo(p) { if (!p.bot) for (const b of this.team(p.team)) if (b.bot && b.hero === p.hero) { this.applyHero(b, this.freeHero(p.team)); this.spawn(b); } }
  /** Todos prontos: entram os bots que faltam, confirmam logo e a luta começa. least: segundos que ainda faltam, pelo menos. Pode ser chamado à vontade. */
  hurry(least = 2.4) {
    if (this.phase !== 'select' || this.draft) return; this.fillBots(); this.phaseT = Math.min(this.phaseT, least);
    for (const p of this.players.values()) if (p.bot && !p.turn) p.think = Math.min(p.think, 0.15 + p.id * 0.61 % 1);
  }
  /** Completa as equipes e começa o draft. Daí em diante ninguém troca de personagem até a partida acabar. */
  beginDraft() { if (this.draft || this.phase !== 'select') return; this.fillBots(); this.draft = new Draft(this); }
  freeHero(team, can) {
    const all = can ? CHARACTER_IDS.filter(can) : CHARACTER_IDS, used = this.team(team).map(p => p.hero), free = all.filter(h => !used.includes(h));
    const list = free.length ? free : all; return list[Math.floor(this.rng() * list.length)];
  }
  setHero(id, hero) {
    const p = this.players.get(id); if (!p || this.draft || !CHARACTERS[hero] || p.can && !p.can(hero)) return false;
    if (!this.cfg.allowDuplicateHeroes && this.team(p.team).some(o => o !== p && !o.bot && o.hero === hero)) return false;
    if (hero === p.hero) { p.nextHero = null; return true; }
    if (this.phase === 'select' || p.dead > 0 || this.inSpawn(p)) { this.applyHero(p, hero); if (p.turn && this.phase === 'select') this.yieldTo(p); if (!(p.dead > 0)) this.spawn(p); }
    else if (this.mode.freeSwap) { this.applyHero(p, hero); p.hp = p.def.health; this.calm(p); this.fill(p); p.st.mobCd = p.st.rT = p.st.surgeT = 0; }
    else p.nextHero = hero;                                          // troca no próximo renascimento
    return true;
  }
  applyHero(p, hero) {
    p.hero = hero; p.def = CHARACTERS[hero]; p.perk = fresh(); p.nextHero = null; p.ult = 0; p.cds.fill(0);
    this.entities = this.entities.filter(e => e.owner !== p.id); this.rosterDirty = true;
  }
  /** Tira tudo o que está agindo sobre alguém: ação, reforços e males. */
  calm(p) { p.cast = p.empower = p.brace = p.boost = p.parry = p.charge = p.frail = p.weak = p.poison = p.shelter = null; }
  /** Tira só os males. */
  cleanse(p) { p.frail = p.weak = p.poison = null; p.mute = p.stun = 0; p.st.root = 0; p.marks.clear(); }
  /** Pente cheio na hora. Quem luta corpo a corpo não tem pente (clip): fica sempre em zero. */
  fill(p) { p.ammo = p.def.primary.clip || 0; p.reload = 0; }
  /** Começa a recarregar. O resto continua valendo: dá para andar, pular e usar habilidades enquanto isso. */
  startReload(p) {
    const pr = p.def.primary; if (!pr.clip || p.reload > 0 || p.ammo >= pr.clip) return false;
    p.reload = pr.reload; this.emit('reload', p.id); return true;
  }
  inSpawn(p) { const r = this.map.spawnRoom[p.team]; return p.st.x > r.x0 && p.st.x < r.x1 && p.st.z > r.z0 && p.st.z < r.z1; }
  spawn(p) {
    if (p.nextHero) this.applyHero(p, p.nextHero);
    const list = this.map.spawns[p.team], s = this.mode.spawnAt?.(this, p) || list[this.team(p.team).indexOf(p) % list.length] || list[0];
    const ms = p.st.mobSeq; Object.assign(p.st, newMoveState(), { x: s.x, y: s.y, z: s.z, yaw: s.yaw, mobSeq: ms, ground: 1 });
    p.cmd = { ...IDLE, yaw: s.yaw }; p.hp = p.def.health; p.shield = 0; p.dead = 0; p.stun = p.mute = p.dragT = p.tough = 0; this.calm(p); p.perk = fresh(); p.vault = false; p.marks.clear(); p.hurtBy.clear(); p.combo = p.fortune = 0; this.fill(p); p.dashHits = null; p.raised = false; p.mobSeen = ms;
    this.emit('spawn', p.id, r2(s.x), r2(s.y), r2(s.z), r2(s.yaw));
  }

  // ---------------------------------------------------------------- entrada
  /** cmds: lista de [seq, botões, mx, mz, yaw, pitch] já validada pela camada de rede. */
  /** view: passo da partida que a pessoa estava vendo ao dar estes comandos. */
  queue(id, cmds, view = 0) {
    const p = this.players.get(id); if (!p) return;
    for (const c of cmds) if (c[0] > (p.cmds.length ? p.cmds[p.cmds.length - 1].seq : p.seq)) p.cmds.push({ seq: c[0], b: c[1], mx: c[2], mz: c[3], yaw: c[4], pitch: c[5], view });
    if (p.cmds.length > 30) p.cmds.splice(0, p.cmds.length - 30);
  }
  /** Entrou alguém na escolha de personagem: garante um tempo mínimo para carregar e escolher, sem segurar os outros para sempre. */
  greet() { if (this.phase !== 'select') return; const more = Math.min(GREET - this.phaseT, GREET_MAX - this.waited); if (more > 0) { this.phaseT += more; this.waited += more; } }
  emit(...e) { this.events.push(e); }
  after(t, fn) { this.timers.push({ t: this.time + t, fn }); }

  // ---------------------------------------------------------------- passo
  step() {
    this.tick++; this.time += DT;
    this.phaseT -= DT; if (this.phase === 'select') { if (this.draft) this.draft.step(DT); else { for (const p of this.players.values()) if (p.bot && !p.turn && (p.think -= DT) <= 0) this.choose(p.id); if (this.phaseT <= 4 && this.phaseT > 0) this.hurry(4); } }
    if (this.phase === 'select' && this.phaseT <= 0) { this.phase = 'play'; this.phaseT = 0; this.fillBots(); if (!this.draft) for (const p of this.players.values()) this.yieldTo(p); this.mode.start?.(this); this.emit('phase', 'play'); this.rosterDirty = true; }
    if (this.phase === 'ended' && this.phaseT <= 0) { this.resetRound(); this.emit('phase', 'select'); }
    for (const p of this.players.values()) this.stepPlayer(p);
    if (this.phase !== 'ended') {
      stepProjectiles(this, DT); stepEntities(this, DT);
      if (this.timers.length) { const due = this.timers.filter(x => x.t <= this.time); this.timers = this.timers.filter(x => x.t > this.time); for (const x of due) x.fn(); }
    }
    if (this.phase === 'play') { this.mode.step(this, DT); this.stepPacks(DT); }
    for (const p of this.players.values()) { const h = p.hist, i = this.tick % (PAST + 1) * 3; h[i] = p.st.x; h[i + 1] = p.st.y; h[i + 2] = p.st.z; }
  }
  stepPlayer(p) {
    // saída da base: corre mais por alguns segundos, até atacar ou levar dano. Os mapas são grandes, e a volta à luta não pode demorar
    if (this.phase === 'play' && this.mode.online) p.sprint = this.inSpawn(p) ? this.cfg.sprint.time : Math.max(0, (p.sprint || 0) - DT);
    if (this.phase === 'play') p.use[p.hero] = (p.use[p.hero] || 0) + DT;   // tempo em jogo, por personagem
    if (p.dead > 0) {
      p.dead -= DT; if (p.cmds.length) { p.seq = p.cmds[p.cmds.length - 1].seq; p.cmds.length = 0; }
      if (p.dead <= 0) this.spawn(p); return;
    }
    if (p.brain) { p.brain.think(DT); this.runCommand(p, p.cmd); }
    else {
      // um comando por passo; atrasos da rede viram crédito, então mandar comandos demais não acelera ninguém
      p.credit = Math.min(12, (p.credit || 0) + 1.01); const n = p.cmds.length > 4 && p.credit >= 2 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const c = p.cmds.shift();
        if (c) { p.cmd = c; p.seq = c.seq; p.starve = 0; p.credit--; }
        else { p.starve = (p.starve || 0) + 1; if (p.starve > 12) p.cmd = { ...p.cmd, b: 0, mx: 0, mz: 0 }; else break; }
        p.lag = p.cmd.view ? clamp(this.tick - p.cmd.view, 0, PAST) : 0; this.runCommand(p, p.cmd);
      }
    }
    this.stepStatus(p, DT);
  }
  runCommand(p, cmd) {
    const st = p.st, frozen = this.phase === 'ended';
    if (p.stun > 0 || frozen) cmd = { ...cmd, b: 0, mx: 0, mz: 0 };
    if (this.phase === 'select') cmd = { ...cmd, b: cmd.b & BTN.JUMP };
    st.busy = p.cast || p.stun > 0 ? 1 : 0; st.spd = (p.empower ? p.empower.speed : 1) * (p.boost ? p.boost.speed : 1) * perk.speed(p) * (p.cast ? p.cast.ab.vow ? 0 : 0.6 : 1) * (p.sprint > 0 ? this.cfg.sprint.speed : 1);
    if (p.stun > 0) st.root = Math.max(st.root, DT * 1.5);
    stepMove(st, cmd, p.def, this.map, DT);
    this.keepInBounds(p);
    if (st.mobSeq !== p.mobSeen) { p.mobSeen = st.mobSeq; p.cds[0] = p.def.abilities[0].cooldown; p.dashHits = new Set(); p.vault = !!p.def.abilities[0].land; perk.fires(this, p, 'move'); p.raised = !!p.def.abilities[0].raise && !(st.rT > 0); this.emit('cast', p.id, 1, r2(st.x), r2(st.y), r2(st.z)); if (p.def.abilities[0].prime) { p.combo = p.def.primary.nth.n - 1; p.comboT = 4; p.ammo = Math.max(1, p.ammo); p.reload = 0; } if (p.def.abilities[0].burst) repel(this, p, p.def.abilities[0].burst); if (p.def.abilities[0].wake) wake(this, p, p.def.abilities[0]); if (p.def.abilities[0].mend && this.time >= p.perk.mendAt) { p.perk.mendAt = this.time + (p.def.abilities[0].mendEvery || 0); this.heal(p, p, p.def.abilities[0].mend); } }
    const mob = p.def.abilities[0];
    const charging = st.dashT > 0 && !(p.dragT > 0), rolling = mob.roll && st.surgeT > 0;
    if ((charging || rolling) && mob.damage) for (const e of this.enemiesOf(p)) if (!p.dashHits?.has(e.id) && Math.hypot(e.st.x - st.x, e.st.z - st.z) < mob.radius && Math.abs(e.st.y - st.y) < 2) {
      p.dashHits?.add(e.id); this.damage(p, e, mob.damage * (p.raised ? mob.raiseDamage : 1), { root: mob.root, mute: mob.mute, mark: mob.mark, knock: rolling ? [st.vx, st.vz, mob.knock, mob.lift] : [st.dvx, st.dvz, mob.knock, mob.lift] }); this.emit('hit', p.id, 1, r2(e.st.x), r2(e.st.y + 1), r2(e.st.z)); if (mob.carry && p.dashHits?.size === 1) carry(this, p, e, mob);
    }
    if (p.vault && st.ground && st.dashT <= 0.05) { p.vault = false; landing(this, p, mob.land); }
    if (cmd.b) this.useAbilities(p, cmd); else p.primaryHeld = 0;
  }
  keepInBounds(p) {
    const s = p.st; clampRooms(s, p.team, this.phase === 'play' && this.mode.held?.(this.obj) ? 'select' : this.phase, this.map);
    if (s.y < this.cfg.killY) { const by = this.lastAttacker(p); this.kill(p, by, 'fall'); }
  }
  useAbilities(p, cmd) {
    const A = p.def.abilities; if (cmd.b & ~(BTN.JUMP | BTN.A1 | BTN.RELOAD) && !this.inSpawn(p)) p.sprint = 0;
    if (p.st.surgeT > 0 && A[0].cloak && cmd.b & ~(BTN.JUMP | BTN.A1 | BTN.RELOAD)) p.st.surgeT = 0;          // atacar revela
    if (cmd.b & BTN.RELOAD) this.startReload(p);
    if (p.cast || p.st.surgeT > 0 && !A[0].soar || p.st.dashT > 0.05) return;
    if (!(p.mute > 0)) for (let i = 3; i >= 1; i--) if (cmd.b & ABILITY_BTN[i]) {
      const ab = A[i]; if (ab.ultimate ? p.ult < 100 : p.cds[i] > 0) continue;
      if (BEHAVIORS[ab.behavior].ready && !BEHAVIORS[ab.behavior].ready(this, p, ab)) continue;
      if (ab.ultimate) { p.ult = 0; this.fill(p); } else p.cds[i] = ab.cooldown; perk.fires(this, p, 'use', i);
      p.cast = { ab, i: i + 1, t: ab.cast }; this.emit('cast', p.id, i + 1, r2(p.st.x), r2(p.st.y), r2(p.st.z)); return;
    }
    if (cmd.b & BTN.PRIMARY && p.attackT <= 0 && (!p.def.primary.clip || p.reload <= 0 && p.ammo > 0)) {
      const pr = p.def.primary; p.attackT = pr.interval / ((p.empower ? p.empower.haste : 1) * (p.boost?.haste || 1) * perk.haste(p));
      if (p.comboT <= 0) p.combo = 0;
      this.emit('cast', p.id, 0, p.combo); BEHAVIORS[pr.behavior].fire(this, p, pr, 0);
      p.combo = (p.combo + 1) % (pr.nth?.n || pr.combo?.length || 2); p.comboT = pr.nth ? 4 : pr.interval + 0.7;
      if (pr.clip && --p.ammo <= 0) this.startReload(p);
    }
  }
  stepStatus(p, dt) {
    const st = p.st; p.attackT -= dt; p.comboT -= dt; if (p.def.primary.clip) this.stepReload(p, dt); p.stun = Math.max(0, p.stun - dt); p.mute = Math.max(0, p.mute - dt); p.dragT -= dt; if (p.parry && (p.parry.t -= dt) <= 0) p.parry = null; st.root = Math.max(0, st.root - dt);
    p.cds[0] = st.mobCd; for (let i = 1; i < 4; i++) p.cds[i] = Math.max(0, p.cds[i] - dt);
    perk.step(this, p, dt);
    st.slow = 0;                                                     // as zonas reaplicam a cada passo
    if (p.empower?.regen) this.heal(p, p, p.empower.regen * dt, true);
    if (p.empower?.toll) p.hp = Math.max(1, p.hp - p.empower.toll * dt);                     // a transformação cobra em vida
    if (p.poison) this.sicken(p, p.poison, dt);
    if (p.empower && (p.empower.t -= dt) <= 0) p.empower = null;
    if (p.shelter?.regen) this.heal(this.players.get(p.shelter.by), p, p.shelter.regen * dt, true);
    for (const k of ['boost', 'frail', 'weak', 'shelter']) if (p[k] && (p[k].t -= dt) <= 0) p[k] = null;
    if (p.charge && (p.charge.t -= dt) <= 0) p.charge = null;
    if (p.brace && (p.brace.t -= dt) <= 0) { const b = p.brace; p.brace = null; release(this, p, b); }
    if (p.shield > 0) p.shield = Math.max(0, p.shield - 9 * dt);
    for (const [k, m] of p.marks) if ((m.t -= dt) <= 0) p.marks.delete(k); else if (m.bleed && (m.next -= dt) <= 0) this.bleed(p, m, this.players.get(k));
    if (p.cast && (p.cast.t -= dt) <= 0) { const c = p.cast; p.cast = null; BEHAVIORS[c.ab.behavior].fire(this, p, c.ab, c.i); }
    if (this.phase !== 'play') return;
    p.ult = Math.min(100, p.ult + this.cfg.ultimate.passive * dt);
    if (!p.empower?.toll && this.time - p.lastHurt > this.cfg.regenDelay && p.hp < p.def.health) p.hp = Math.min(p.def.health, p.hp + this.cfg.regenRate * dt);
  }

  /** Quem ficou mais rápido também recarrega mais rápido. Parado um tempo com o pente incompleto, recarrega sozinho. */
  stepReload(p, dt) {
    if (p.reload > 0) { if ((p.reload -= dt * (p.empower?.haste || 1) * (p.boost?.haste || 1) * perk.haste(p)) <= 0) { this.fill(p); p.combo = 0; } }
    else if (p.ammo <= 0 || p.attackT < -IDLE_RELOAD) this.startReload(p);
  }

  // ---------------------------------------------------------------- combate
  alive(p) { return p && !(p.dead > 0) && this.players.has(p.id); }
  invulnerable(p) { return p.st.surgeT > 0 && p.def.abilities[0].invulnerable || (this.inSpawn(p) && this.phase === 'play'); }
  cloaked(p) { return p.st.surgeT > 0 && !!p.def.abilities[0].cloak; }
  enemiesOf(p) { const o = []; for (const e of this.players.values()) if (e.team !== p.team && !(e.dead > 0)) o.push(e); return o; }
  alliesOf(p) { const o = []; for (const e of this.players.values()) if (e.team === p.team && !(e.dead > 0)) o.push(e); return o; }
  damage(src, dst, amount, { knock, stun, root, mute, mark, frail, weak, poison, crit, dot, basic, perk: extra } = {}) {
    if (!this.alive(dst) || this.phase === 'ended' || dst.team === src.team || this.invulnerable(dst)) return 0;
    if (src.empower) amount *= src.empower.power; if (src.boost?.power) amount *= src.boost.power; if (src.weak) amount *= src.weak.mult; if (dst.frail) amount *= dst.frail.mult; if (dst.empower?.guard) amount *= 1 - dst.empower.guard; if (dst.shelter) amount *= 1 - dst.shelter.guard;
    const x = { amount, dot, basic, crit, perk: extra, real: 0 }; amount *= perk.mult(this, src, dst, x); crit = x.crit;
    if (dst.def.resist) amount *= 1 - dst.def.resist;
    amount *= dst.soft; if (flying(dst.st, dst.def)) amount *= this.cfg.flight.frail;
    if (dst.st.surgeT > 0 && dst.def.abilities[0].guard) amount *= 1 - dst.def.abilities[0].guard;
    if (dst.brace) { dst.brace.stored += amount * dst.brace.ab.store; amount *= 1 - dst.brace.ab.guard; }
    amount = Math.round(amount); const real = Math.min(amount, dst.hp + dst.shield);
    const s = Math.min(dst.shield, amount); dst.shield -= s; dst.hp -= amount - s; if (dst.shelter?.undying) dst.hp = Math.max(1, dst.hp); dst.lastHurt = this.time; dst.sprint = 0;
    src.stats.damage += real; src.ult = Math.min(100, src.ult + real * this.cfg.ultimate.perDamage);
    dst.hurtBy.set(src.id, this.time); this.mode.onDamage?.(this, src, dst, real);
    if (knock) { const [x, z, f, lift = 0] = knock, L = Math.hypot(x, z) || 1; dst.st.vx += x / L * f; dst.st.vz += z / L * f; if (lift) { dst.st.vy = Math.max(dst.st.vy, lift); dst.st.ground = 0; dst.st.y += 0.03; } }
    if (stun) this.daze(dst, stun);
    if (mute) { dst.mute = Math.max(dst.mute, mute * perk.grit(dst)); this.lapse(dst); }
    if (root) dst.st.root = Math.max(dst.st.root, root * perk.grit(dst));
    if (mark) { const m = dst.marks.get(src.id) || { n: 0 }; m.n = Math.min(src.def.maxMarks || 5, m.n + mark); m.t = src.def.markTime || 8; if (src.def.bleed && !m.bleed) { m.bleed = 1; m.next = src.def.bleed.every; } dst.marks.set(src.id, m); }
    if (frail) dst.frail = { ...frail, by: src.id }; if (weak) dst.weak = { ...weak }; if (poison) dst.poison = { ...poison, next: dst.poison ? Math.min(dst.poison.next, poison.every) : poison.every, by: src.id };
    const F = src.def.freeze; if (F && mark && dst.marks.get(src.id).n >= F.at) { dst.marks.delete(src.id); this.daze(dst, F.stun); this.emit('hit', src.id, 7, r2(dst.st.x), r2(dst.st.y + 1), r2(dst.st.z)); }   // 7: congelou
    const R = src.empower?.ramp; if (R && !dot && (src.empower.n || 0) < R.max) { src.empower.n = (src.empower.n || 0) + 1; src.empower.speed += R.speed; src.empower.haste += R.haste; }
    if (dst.empower?.thorns && !dot && real && Math.hypot(src.st.x - dst.st.x, src.st.z - dst.st.z) < 6) { const T = dst.empower.thorns; dst.empower.thorns = 0; this.damage(dst, src, real * T, { dot: true }); if (dst.empower) dst.empower.thorns = T; }
    if (src.empower?.lifesteal) this.heal(src, src, real * src.empower.lifesteal, true);
    this.emit('dmg', src.id, dst.id, amount, dot ? 2 : crit ? 1 : 0); x.real = real; perk.after(this, src, dst, x);
    if (dst.hp <= 0) this.kill(dst, src);
    return real;
  }
  /** Atordoa. Um atrás do outro dura bem menos, para ninguém ficar preso do começo ao fim. */
  daze(p, t) { const D = this.cfg.daze; t *= perk.grit(p); if (this.time < (p.tough || 0)) t *= D.mult; p.stun = Math.max(p.stun, t); p.tough = this.time + t + D.rest; this.lapse(p); }
  /** Desfaz a ação que estava sendo preparada. Um ritual (vow) só para com a morte. */
  lapse(p) { if (!p.cast?.ab.vow) p.cast = null; }
  /** Sangramento: um tanto por marca, de tempos em tempos. Na suprema de quem causou, fere mais e vira vida. */
  bleed(p, m, src) {
    if (!src?.def.bleed) { m.bleed = 0; return; } const { every, damage } = src.def.bleed, E = src.empower; m.next += every;
    const real = this.damage(src, p, m.n * damage * (E?.bleed || 1), { dot: true }); if (real && E?.drain) this.heal(src, src, real * E.drain, true);
  }
  /** Veneno: fere de tempos em tempos até passar. Um novo acerto só renova o tempo. */
  sicken(p, v, dt) { const src = this.players.get(v.by); v.t -= dt; if (!src || v.t <= -DT) { p.poison = null; return; } if ((v.next -= dt) <= 0) { v.next += v.every; this.damage(src, p, v.damage, { dot: true }); } }
  heal(src, dst, amount, quiet) {
    if (!this.alive(dst)) return 0; const ally = src && src !== dst; if (ally) amount *= perk.care(this, src, dst); const v = Math.min(amount, dst.def.health - dst.hp); if (v <= 0) return 0;
    dst.hp += v; if (ally) { src.stats.healing += v; src.ult = Math.min(100, src.ult + v * this.cfg.ultimate.perHeal); perk.gave(this, src, dst, v); }
    if (!quiet && v >= 1) this.emit('heal', dst.id, Math.round(v)); return v;
  }
  /** Golpe de sorte: a chance cresce a cada acerto comum e volta ao início quando sai. */
  lucky(p, { chance, step }) { if (this.rng() < chance + (p.fortune || 0) * step + (p.empower?.luck || 0)) { p.fortune = 0; return true; } p.fortune = (p.fortune || 0) + 1; return false; }
  lastAttacker(p) { let b = null, t = this.time - 8; for (const [id, w] of p.hurtBy) if (w > t && this.players.has(id)) { t = w; b = this.players.get(id); } return b; }
  kill(p, by, how = '') {
    if (p.dead > 0) return;
    if (this.phase === 'select') { this.spawn(p); return; }
    p.hp = 0; p.dead = this.cfg.respawnTime; p.stats.deaths++;
    if (by) by.stats.kills++;
    if (by?.def.abilities[0].reset) by.st.mobCd = 0; if (by?.empower?.extend) by.empower.t += by.empower.extend;
    if (p.frail?.bounty) { const o = this.players.get(p.frail.by); if (o) o.ult = Math.min(100, o.ult + p.frail.bounty); }
    const helpers = by && by !== p ? [by] : []; for (const [id, w] of p.hurtBy) if (w > this.time - 8 && id !== by?.id) { const a = this.players.get(id); if (a) { a.stats.assists++; helpers.push(a); } }
    if (p.cast?.ab.vow) this.emit('fx', p.cast.i, p.id, r2(p.st.x), r2(p.st.y), r2(p.st.z), 9, by ? by.id : 0);   // 9: ritual interrompido
    this.calm(p); this.emit('kill', by ? by.id : 0, p.id, how); this.rosterDirty = true; this.mode.onKill?.(this, p, by); perk.death(this, p, helpers);
  }

  // ---------------------------------------------------------------- mira
  /** Onde a pessoa p estava vendo e: quem mira acerta o que está na tela dela, apesar do atraso da rede. Devolve { st }. */
  seen(p, e) {
    if (!p.lag) return e; const i = (this.tick - p.lag + PAST + 1) % (PAST + 1) * 3, h = e.hist, x = h[i], y = h[i + 1], z = h[i + 2];
    return Math.abs(x - e.st.x) + Math.abs(z - e.st.z) > 4 || Math.abs(y - e.st.y) > 4 ? e : { id: e.id, st: { x, y, z } };   // renasceu ou trocou de lugar: vale onde está
  }
  /** Ponto do mundo que está sob a retícula do jogador. */
  aimPoint(p, max = 60) {
    const { origin, dir } = cameraRay(p.st), skip = this.cfg.camera.dist * 0.9;
    const o = { x: origin.x + dir.x * skip, y: origin.y + dir.y * skip, z: origin.z + dir.z * skip };
    let d = raycast(this.map, o, dir, max);
    for (const e of this.enemiesOf(p)) { const h = rayPlayer(o, dir, this.seen(p, e), 0.1); if (h !== null && h < d) d = h; }
    return { x: o.x + dir.x * d, y: o.y + dir.y * d, z: o.z + dir.z * d, d };
  }
  muzzle(p, hand = 1) {
    const s = p.st, side = hand === 2 ? (p.combo % 2 ? -0.38 : 0.38) : hand ? 0.38 : 0, cx = -Math.cos(s.yaw), cz = Math.sin(s.yaw);
    return { x: s.x + cx * side + Math.sin(s.yaw) * 0.45, y: s.y + 1.35, z: s.z + cz * side + Math.cos(s.yaw) * 0.45 };
  }
  aimFrom(p, o) { const a = this.aimPoint(p), dx = a.x - o.x, dy = a.y - o.y, dz = a.z - o.z, L = Math.hypot(dx, dy, dz) || 1; return { x: dx / L, y: dy / L, z: dz / L, L }; }
  sees(p, e, y = 1.1) { return lineOfSight(this.map, { x: p.st.x, y: p.st.y + PLAYER.eye, z: p.st.z }, { x: e.st.x, y: e.st.y + y, z: e.st.z }); }

  // ---------------------------------------------------------------- fim e curas
  /** team: 0, 1 ou -1 (empate). */
  finish(team) { this.winner = team; this.phase = 'ended'; this.phaseT = this.cfg.phase.ended; this.mvp = this.mode.online ? pickMvp(this.players.values(), team)?.id || 0 : 0; this.emit('phase', 'ended', team); this.rosterDirty = true; }
  /** Resumo da partida para o registro de um jogador (shared/record.js). left: saiu antes do fim. */
  report(p, left = false) {
    const use = Object.fromEntries(Object.entries(p.use).map(([h, s]) => [h, Math.round(s)])), s = p.stats, score = this.obj.score, w = this.winner;
    return { m: this.mode.id, p: this.map.id, h: Object.keys(p.use).sort((a, b) => p.use[b] - p.use[a])[0] || p.hero, r: left ? 'q' : w < 0 ? 'd' : w === p.team ? 'w' : 'l', s: [Math.floor(score[p.team]), Math.floor(score[1 - p.team])],
      k: s.kills, x: s.deaths, a: s.assists, dmg: Math.round(s.damage), heal: Math.round(s.healing), obj: Math.round(s.objective), t: Object.values(use).reduce((a, b) => a + b, 0), o: this.humans() - (p.bot ? 0 : 1), use };
  }
  stepPacks(dt) {
    this.map.packs.forEach((k, i) => {
      if (this.packs[i] > 0) { this.packs[i] -= dt; return; }
      for (const p of this.players.values()) if (!(p.dead > 0) && p.hp < p.def.health && dist2(p.st, k) < 1.3 && Math.abs(p.st.y - k.y) < 1.6) {
        const v = this.cfg.pack[k.big ? 'big' : 'small']; this.heal(null, p, v); perk.pack(this, p, v); this.packs[i] = k.big ? 18 : 12; this.emit('pack', i, p.id); break;
      }
    });
  }

  // ---------------------------------------------------------------- estado para os clientes
  flags(p) {
    const s = p.st; return (s.ground ? FLAG.GROUND : 0) | (s.dashT > 0 ? FLAG.DASH : 0) | (s.root > 0 ? FLAG.ROOT : 0) | (s.slow > 0 ? FLAG.SLOW : 0) | (this.invulnerable(p) ? FLAG.INVULN : 0)
      | (p.empower ? FLAG.EMPOWER : 0) | (p.dead > 0 ? FLAG.DEAD : 0) | (p.stun > 0 ? FLAG.STUN : 0) | (s.surgeT > 0 && p.def.abilities[0].invulnerable ? FLAG.HIDDEN : 0) | (this.cloaked(p) ? FLAG.CLOAK : 0) | (s.surgeT > 0 && p.def.abilities[0].roll ? FLAG.ROLL : 0)
      | (p.brace ? FLAG.BRACE : 0) | (p.boost ? FLAG.BOOST : 0) | (p.mute > 0 ? FLAG.MUTE : 0) | (p.bot ? FLAG.BOT : 0) | (p.charge ? FLAG.CHARGED : 0)
      | (p.frail ? FLAG.FRAIL : 0) | (p.weak ? FLAG.WEAK : 0) | (p.shelter ? FLAG.SHELTER : 0) | (p.parry?.back ? FLAG.MIRROR : 0) | (flying(s, p.def) ? FLAG.SOAR : 0) | (p.poison ? FLAG.POISON : 0) | (p.reload > 0 ? FLAG.RELOAD : 0);
  }
  roster() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, team: p.team, hero: p.hero, bot: p.bot, ping: p.ping, ...(p.off ? { off: 1 } : {}), ...(p.turn ? { c: p.turn } : {}), ...(p.id === this.mvp ? { m: 1 } : {}), ...(p.rank ? { g: p.rank } : {}), s: Object.fromEntries(Object.entries(p.stats).map(([k, v]) => [k, Math.round(v)])), ...(p.look ? { l: p.look(p.hero) } : {}) })); }
  /** Parte igual para todos (serializada uma vez só). */
  sharedSnapshot() {
    return {
      k: this.tick, ph: this.phase, pt: r2(Math.max(0, this.phaseT)), w: this.winner, o: this.mode.snapshot(this), ...this.draft && this.phase === 'select' ? { d: this.draft.snapshot() } : {},
      p: [...this.players.values()].map(p => { const s = p.st; let m = 0; for (const x of p.marks.values()) m = Math.max(m, x.n); return [p.id, r2(s.x), r2(s.y), r2(s.z), r2(s.vx), r2(s.vy), r2(s.vz), r3(s.yaw), r3(s.pitch), Math.ceil(p.hp), Math.ceil(p.shield), this.flags(p), Math.floor(p.ult), m]; }),
      e: this.entities.map(e => [e.id, e.kind, e.owner, r2(e.x), r2(e.y), r2(e.z), r2(e.yaw || 0), r2(e.life), e.hp ? Math.ceil(e.hp) : 0, ...(e.on ? [e.on] : [])]),
      h: this.packs.map(t => t > 0 ? 0 : 1),
    };
  }
  /** Parte exclusiva do dono: estado completo de movimento para a previsão, recargas e renascimento. */
  privateSnapshot(id) {
    const p = this.players.get(id); if (!p) return null; const s = {}; for (const k in p.st) s[k] = Math.round(p.st[k] * 1e4) / 1e4;
    return { q: p.seq, st: s, cd: p.cds.map(r2), dead: r2(Math.max(0, p.dead)), nh: p.nextHero, stun: r2(p.stun), emp: p.empower ? r2(p.empower.t) : 0, prize: p.empower?.name, am: p.ammo, rl: r2(p.reload), pk: [Math.round(Math.min(1, Math.max(0, p.perk.k)) * 100), p.perk.n, p.perk.on ? 1 : 0] };
  }
  takeEvents() { const e = this.events; this.events = []; return e; }
}

/** Interseção do raio com o corpo do jogador (cápsula aproximada). Devolve a distância ou null. */
export function rayPlayer(o, d, p, pad = 0) {
  const r = PLAYER.radius + pad, x = o.x - p.st.x, z = o.z - p.st.z, a = d.x * d.x + d.z * d.z;
  const b = x * d.x + z * d.z, c = x * x + z * z - r * r; let t;
  if (a < 1e-6) { if (c > 0) return null; t = 0; } else { const q = b * b - a * c; if (q < 0) return null; t = (-b - Math.sqrt(q)) / a; if (t < 0) { if (c > 0) return null; t = 0; } }
  const y = o.y + d.y * t; return y >= p.st.y - pad && y <= p.st.y + PLAYER.height + 0.1 + pad ? t : null;
}
