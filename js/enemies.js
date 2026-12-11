// enemies.js — inimigos com IA própria: Geleia (saltos), Lobo Sombrio (cerco e investida),
// Guerreiro/Arqueiro Esqueleto (golpes telegrafados / flechas) e o chefe Guardião de Pedra.
// 2.0: IA genérica descrita por dados para as 13 criaturas novas (ataques telegrafados, fases,
// invocações, teleporte), inimigos noturnos, criaturas de eventos e sincronização online:
//   mode 'local'  — jogo offline: este cliente simula e decide tudo;
//   mode 'ctrl'   — online, este cliente é o controlador da região: roda a IA e transmite;
//   mode 'puppet' — online, posição/estado vêm da rede; os ataques recebidos são reproduzidos.
// Em qualquer modo, o dano de um ataque inimigo é aplicado apenas ao jogador LOCAL de cada cliente.
// Vida, morte, renascimento e recompensas dos inimigos compartilhados são decididos pelo servidor.
import * as THREE from './lib/three.module.min.js';
import { ENEMY_TYPES, SPAWNS, DUNGEONS, enemyScale, enemyXp, isNight, trialSpawns, WORLD_BOSSES } from './data.js';
import { buildSlime, buildWolf, buildSkeleton, buildGolem, optimizeRig, vcMat } from './models.js';
import { CREATURE_BUILDERS } from './models2.js';
import './models3.js';
import './models4.js';
import './models7.js';
import { angleDiff, clamp, damp, dampAngle, rand, randInt, makeRng, disposeGeometries } from './utils.js';
import { SEA } from './world.js';

const barGeo = new THREE.PlaneGeometry(1.3, 0.14);
const barBgMat = new THREE.MeshBasicMaterial({ color: 0x1a1410, transparent: true, opacity: 0.75, depthWrite: false });

class Enemy {
  constructor(mgr, type, spawn, lvl, id, opts = {}) {
    this.mgr = mgr; this.game = mgr.game; this.type = type; this.def = ENEMY_TYPES[type];
    this.spawn = spawn; this.id = id; this.mode = 'local';
    this.legacy = !this.def.model;
    this.elite = !!opts.elite;
    this.name = opts.name || this.def.name; this.radius = this.def.radius * (this.elite ? 1.4 : 1);
    this.height = (this.def.height || 2) * (this.elite ? 1.4 : 1);
    this.setLevel(lvl);
    const color = type === 'slime' ? (lvl >= 2 ? 0x4fb4ff : 0x6fdc5a) : type === 'wolf' ? (lvl >= 5 ? 0x2f2b3a : 0x4b4f5c) : 0;
    if (this.legacy) this.root = type === 'slime' ? buildSlime(color) : type === 'wolf' ? buildWolf(color) : type === 'golem' ? buildGolem() : buildSkeleton(type === 'archer');
    else this.root = CREATURE_BUILDERS[this.def.model]();
    this.rig = this.root.userData.rig || 'legacy';
    this.baseScale = (type === 'wolf' ? 1.1 : this.def.scale || 1) * (this.elite ? 1.4 : 1);
    this.root.scale.setScalar(this.baseScale);
    optimizeRig(this.root, vcMat.clone());
    this.P = this.root.userData.parts;
    // Materiais próprios para piscar ao receber dano
    this.mats = [];
    this.root.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); this.mats.push([c.material, c.material.emissive.clone(), c.material.emissiveIntensity]); c.castShadow = true; } });
    // Barra de vida
    this.bar = new THREE.Group();
    const bg = new THREE.Mesh(barGeo, barBgMat);
    this.fillMat = new THREE.MeshBasicMaterial({ color: this.def.boss ? 0xff7a2a : 0xe8453c, depthWrite: false });
    this.fill = new THREE.Mesh(barGeo, this.fillMat); this.fill.position.z = 0.01; this.fill.scale.set(0.96, 0.7, 1);
    this.bar.add(bg, this.fill); this.bar.position.y = this.height + 0.6; this.bar.visible = false;
    if (this.def.boss || this.elite) this.bar.scale.setScalar(2.2 / this.baseScale);
    this.root.add(this.bar);
    this.pos = this.root.position;
    this.vel = new THREE.Vector3();
    (this.game.world?.scene || this.game.scene).add(this.root);
    this.cds = []; this.extra = []; this.phaseDone = []; this.fury = false; this.waves = null; this.speedMult = 1; this.cdMult = 1;
    this.reset(true);
  }
  setLevel(lvl) {
    this.level = lvl;
    const sc = enemyScale(this.type, lvl);
    this.maxHp = Math.round(sc.hp * (this.elite ? 4 : 1)); this.dmg = sc.dmg * (this.elite ? 1.3 : 1);
    if (this.hp > this.maxHp || this.hp === undefined) this.hp = this.maxHp;
  }
  get boss() { return !!this.def.boss || this.elite; }
  reset(first) {
    const s = this.spawn, w = this.game.world;
    let x = s.x, z = s.z;
    const ok = w.isDungeon ? (x2, z2) => w.walkable(x2, z2) && w.walkable(x2 + 1.5, z2) && w.walkable(x2 - 1.5, z2) && w.walkable(x2, z2 + 1.5) && w.walkable(x2, z2 - 1.5) : (x2, z2) => w.getHeight(x2, z2) > 0.8;
    // posição inicial determinística (igual em todos os clientes online)
    const rng = makeRng(hashStr(this.id || 'x') + (this.spawnCount || 0));
    for (let k = 0; k < 20; k++) { x = s.x + (rng() * 2 - 1) * s.r; z = s.z + (rng() * 2 - 1) * s.r; if (ok(x, z)) break; }
    if (!ok(x, z)) { x = s.x; z = s.z; }
    this.spawnCount = (this.spawnCount || 0) + 1;
    this.home = new THREE.Vector3(x, 0, z);
    this.pos.set(x, w.groundHeight(x, z), z);
    this.hp = this.maxHp; this.alive = true; this.state = 'idle'; this.stateT = rand(0, 2);
    this.facing = rand(0, Math.PI * 2); this.slowT = 0; this.stunT = 0; this.flashT = 0; this.hurtT = 0;
    this.lastHit = -99; this.atkCd = rand(0.5, 1.5); this.anim = 0; this.deathT = 0; this.vy = 0;
    this.cds = []; this.extra = []; this.phaseDone = []; this.fury = false; this.waves = null; this.speedMult = 1; this.cdMult = 1; this.enraged = false; this.target = null;
    this.burnT = 0; this.vulnT = 0; this.netPos = null; this.atk = null;
    this.root.visible = true; this.root.scale.setScalar(this.baseScale); this.root.rotation.z = 0;
    this.root.rotation.set(0, this.facing, 0);
    if (!first) { this.root.scale.multiplyScalar(0.01); this.spawnIn = 0.6; this.game.effects.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xbfa8ff, 12, 3); }
  }
  get speed() { return this.def.speed * (this.slowT > 0 ? 0.5 : 1) * (this.enraged ? 1.35 : 1) * this.speedMult; }
  get shared() { return this.mode !== 'local'; }

  stagger(d) { if (!this.alive) return; this.state = 'stagger'; this.stateT = d; this.telegraph = null; }
  takeHit(dmg, o = {}) {
    if (!this.alive) return;
    this.hp -= dmg; this.lastHit = this.game.time; this.flashT = 0.12;
    // Online: o servidor decide a morte. Até a confirmação, a vida prevista não passa de 1.
    if (this.shared && this.hp <= 0) this.hp = 1;
    if (this.state === 'idle' || this.state === 'wander' || this.state === 'return') this.state = 'chase';
    const poise = this.def.poise;
    if (o.dir) { const k = (o.knock || 1) / (1 + poise * 1.5); this.vel.x += o.dir[0] * k * 3; this.vel.z += o.dir[1] * k * 3; }
    if (o.slow) this.slowT = o.slow;
    if (o.stun && !this.def.boss) { this.state = 'stagger'; this.stateT = o.stun; }
    else if ((poise === 0 || (o.heavy && poise <= 1)) && (this.state === 'windup' || this.state === 'chase' || this.state === 'circle')) { this.state = 'stagger'; this.stateT = o.heavy ? 0.6 : 0.28; }
    if (this.type === 'golem' && this.hp < this.maxHp * 0.4 && !this.enraged) { this.enraged = true; this.game.ui.toast('O Guardião de Pedra se enfurece!', 'red'); this.game.effects.ring(this.pos, 0xff4d3d, 8, 0.6); }
    if (this.boss && this.state !== 'dead') this.game.ui.bossBar(this);
    if (this.hp <= 0) this.die();
  }
  // Golpe pesado/atordoante durante a preparação de um ataque: cancela o ataque
  interrupt() {
    if (!this.alive || this.state !== 'windup') return false;
    this.atk = null; this.telegraph = null; this.state = 'stagger'; this.stateT = 0.8;
    this.game.effects.text(this.pos, 'Interrompido!', 'perfect');
    if (!this.shared) this.game.eco.local('stat', { key: 'interrupts' }, { quiet: true });
    return true;
  }
  // fromNet: morte confirmada pelo servidor (recompensas chegam em mensagem própria)
  die(fromNet = false) {
    if (!this.alive) return;
    this.alive = false; this.hp = 0; this.state = 'dead'; this.deathT = 0; this.bar.visible = false; this.telegraph = null;
    const w = this.game.world;
    this.respawnT = this.shared || this.spawn.dynamic || w.isDungeon ? Infinity : (this.def.respawn ?? 35);
    this.game.effects.burst(this.pos.clone().add(new THREE.Vector3(0, this.height * 0.5, 0)), this.type === 'slime' ? 0x7dff7a : this.type === 'golem' ? 0x5fe1ff : this.def.model === 'dragon' || this.def.model === 'salamander' ? 0xff7a2a : 0xdddddd, this.boss ? 60 : 22, this.boss ? 9 : 5, 0.4);
    this.game.audio.play(this.boss ? 'bossdie' : 'die');
    if (this.boss) { this.game.ui.bossBar(null); }
    if (this.def.dungeonBoss && w.isDungeon) { w.bossDefeated = true; this.game.ui.toast('O chefe caiu! O baú do chefe foi liberado.', 'gold'); }
    if (!this.shared) this.mgr.onKilled(this);
    else if (fromNet) this.mgr.game.events.emit('enemyDiedShared', this);
  }

  update(dt, player, targets) {
    const w = this.game.world, now = this.game.time;
    // Inimigos noturnos ficam adormecidos (invisíveis e inatingíveis) durante o dia
    if (this.def.night && this.alive) {
      const dorm = !isNight();
      if (dorm !== !!this.dormant) { this.dormant = dorm; this.root.visible = !dorm; if (!dorm) this.game.effects.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0x9bffd8, 14, 2); }
      if (dorm) return;
    }
    // Dano contínuo (queimadura/veneno/sangramento). Online quem calcula é o servidor (chega em 'ehp' com dot).
    if (this.dots && this.alive) {
      this.dotAcc = (this.dotAcc || 0) + dt;
      const tick = this.dotAcc >= 1; if (tick) this.dotAcc = 0;
      for (const [k, d] of Object.entries(this.dots)) {
        d.t -= dt; if (d.t <= 0) { delete this.dots[k]; continue; }
        if (tick && !this.shared) { const n = Math.max(1, Math.round(d.dps)); this.takeHit(n, {}); this.game.effects.text(this.pos, String(n), 'dmg dot-' + k); if (!this.alive) break; }
      }
    }
    if (this.statusShow) for (const k of Object.keys(this.statusShow)) { this.statusShow[k] -= dt; if (this.statusShow[k] <= 0) delete this.statusShow[k]; else if (Math.random() < dt * 3) this.game.effects.burst(this.pos.clone().setY(this.pos.y + this.height * 0.7), { burn: 0xff7a2a, poison: 0x7dff6a, bleed: 0xc0392b, freeze: 0x9fe8ff, slow: 0x8fb8ff, stun: 0xffd36b, vuln: 0xc06bff }[k] || 0xffffff, 2, 1, 0.2, -1); }
    if (this.freezeT > 0) { this.freezeT -= dt; if (this.state !== 'dead') { this.vel.x = 0; this.vel.z = 0; } }
    this.vulnT = Math.max(0, (this.vulnT || 0) - dt);
    if (this.flashT > 0) { this.flashT -= dt; const f = this.flashT > 0; for (const [m, e, i] of this.mats) { if (f) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 0.7; } else { m.emissive.copy(e); m.emissiveIntensity = i; } } }
    if (this.spawnIn > 0) { this.spawnIn -= dt; this.root.scale.setScalar(this.baseScale * clamp(1 - this.spawnIn / 0.6, 0.01, 1)); }
    if (!this.alive) {
      this.deathT += dt;
      if (this.deathT < 1.2) { this.root.rotation.z = Math.min(1, this.deathT * 3) * (this.type === 'slime' ? 0 : 1.4); const s = 1 - Math.max(0, this.deathT - 0.6) / 0.6; this.root.scale.setScalar(Math.max(0.01, s) * this.baseScale); }
      else this.root.visible = false;
      this.respawnT -= dt;
      if (this.respawnT <= 0) { this.root.rotation.z = 0; this.reset(false); }
      return;
    }
    if (this.waves) this.waveUpdate(player);
    if (this.fury && Math.random() < dt * 9) { const a = Math.random() * 6.28, r = this.radius * 0.9; this.game.effects.burst(new THREE.Vector3(this.pos.x + Math.sin(a) * r, this.pos.y + Math.random() * this.height, this.pos.z + Math.cos(a) * r), 0xff3b1a, 2, 1.5, 0.35, -3); }
    if (this.mode === 'puppet') { this.puppetUpdate(dt, player); return; }
    this.checkPhases();
    // Alvo: o jogador local ou outro jogador (online) mais próximo dentro do alcance de agressão
    const T = this.pickTarget(targets || [player]);
    const dx = T.pos.x - this.pos.x, dz = T.pos.z - this.pos.z, d = Math.hypot(dx, dz);
    const ld = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    const toP = Math.atan2(dx, dz);
    const homeD = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
    this.slowT = Math.max(0, this.slowT - dt);
    this.stateT -= dt; this.atkCd -= dt;
    let moveX = 0, moveZ = 0, faceTo = null;
    const canSee = !T.dead && !T.swimming && Math.abs(T.pos.y - this.pos.y) < 6;
    // Transições comuns
    const leash = this.def.worldBoss ? 30 : this.boss ? 18 : this.spawn.dynamic ? 60 : 38;
    if (this.state !== 'dead' && this.state !== 'return' && homeD > leash) { this.state = 'return'; this.telegraph = null; }
    if ((this.state === 'idle' || this.state === 'wander') && canSee && d < this.def.aggro) { this.state = 'chase'; if (this.boss && ld < 40) this.game.ui.bossBar(this); }
    if ((this.state === 'chase' || this.state === 'circle') && (!canSee || d > this.def.aggro * 2.2)) this.state = 'return';

    switch (this.state) {
      case 'idle': if (this.stateT <= 0) { this.state = 'wander'; this.stateT = rand(2, 4); this.wanderA = rand(0, Math.PI * 2); } break;
      case 'wander': {
        const sp = this.speed * 0.35;
        let a = this.wanderA; if (homeD > 8) a = Math.atan2(this.home.x - this.pos.x, this.home.z - this.pos.z);
        moveX = Math.sin(a) * sp; moveZ = Math.cos(a) * sp; faceTo = a;
        if (this.stateT <= 0) { this.state = 'idle'; this.stateT = rand(1.5, 4); }
        break;
      }
      case 'return': {
        const a = Math.atan2(this.home.x - this.pos.x, this.home.z - this.pos.z);
        moveX = Math.sin(a) * this.speed; moveZ = Math.cos(a) * this.speed; faceTo = a;
        if (!this.shared) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.25 * dt);
        if (homeD < 3) { this.state = 'idle'; this.stateT = 1; if (this.shared && this.hp < this.maxHp) this.game.net?.sendEnemyReset(this); }
        break;
      }
      case 'stagger': if (this.stateT <= 0) this.state = 'chase'; break;
      case 'chase': (this.legacy ? this.chase : this.genericChase).call(this, dt, d, toP, (x, z, f) => { moveX = x; moveZ = z; faceTo = f; }, T); break;
      case 'circle': {
        const a = toP + Math.PI / 2 * this.circleDir;
        const sp = this.speed * 0.55;
        moveX = Math.sin(a) * sp + Math.sin(toP) * (d - 5) * 0.6; moveZ = Math.cos(a) * sp + Math.cos(toP) * (d - 5) * 0.6; faceTo = toP;
        if (this.stateT <= 0) { this.state = 'windup'; this.stateT = 0.45; this.attack = 'lunge'; this.netAttack(T); }
        break;
      }
      case 'windup':
        if (this.legacy) { faceTo = this.type === 'golem' && this.attack === 'slam' ? null : toP; if (this.stateT <= 0) this.startAttack(T, d, toP); }
        else { faceTo = this.atk && (this.atk.type === 'aoe' || this.atk.type === 'cone' || this.atk.type === 'melee') && this.stateT < this.atk.windup * 0.5 ? null : toP; if (this.stateT <= 0) this.executeAttack(); }
        break;
      case 'attack':
        if (this.legacy) this.attackUpdate(dt, player, ld, toP, (x, z) => { moveX = x; moveZ = z; });
        else this.genericAttackUpdate(dt, player, (x, z) => { moveX = x; moveZ = z; });
        break;
      case 'recover': if (this.stateT <= 0) { this.state = 'chase'; } break;
    }
    // Física
    this.vel.x = damp(this.vel.x, moveX, this.state === 'attack' ? 2 : 10, dt);
    this.vel.z = damp(this.vel.z, moveZ, this.state === 'attack' ? 2 : 10, dt);
    if (this.state === 'attack' && this.attack === 'lunge') { this.vel.x = moveX; this.vel.z = moveZ; }
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    const g2 = w.getHeight(nx, nz);
    if ((g2 > SEA - 0.5 || this.type === 'golem' || this.def.hover) && (!w.isDungeon || w.walkable(nx, nz))) { this.pos.x = nx; this.pos.z = nz; } else { this.vel.x *= -0.5; this.vel.z *= -0.5; }
    w.col.resolve(this.pos, this.radius, this.pos.y);
    // pulo da geleia
    this.vy -= 30 * dt; this.pos.y += this.vy * dt;
    const gh = w.groundHeight(this.pos.x, this.pos.z, this.pos.y + 0.5);
    if (this.pos.y <= gh) { if (this.vy < -6 && this.type === 'slime') this.onLand(player); if (this.vy < -4 && this.atk && this.atk.type === 'leap' && this.state === 'attack') this.genericLand(player); this.pos.y = gh; this.vy = 0; this.grounded = true; } else this.grounded = false;
    if (faceTo !== null) this.facing = dampAngle(this.facing, faceTo, 8, dt);
    this.root.rotation.y = this.facing;
    // Barra de vida
    this.bar.visible = this.hp < this.maxHp && ld < 35;
    if (this.bar.visible) { const f = this.hp / this.maxHp; this.fill.scale.x = Math.max(0.001, f * 0.96); this.fill.position.x = -(1 - f) * 0.62; this.bar.quaternion.copy(this.game.camera.cam.quaternion).premultiply(this.root.quaternion.clone().invert()); }
    this.animate(dt);
  }
  chase(dt, d, toP, set) {
    const t = this.type, sp = this.speed;
    if (t === 'slime') {
      if (d < this.def.attackRange + 0.5 && this.atkCd <= 0) { this.state = 'windup'; this.stateT = 0.5; this.attack = 'leap'; this.netAttack(this.target); return; }
      if (this.grounded && this.stateT <= 0) { this.vy = 6.5; this.stateT = 0.75; this.hopDir = toP; }
      if (!this.grounded) set(Math.sin(this.hopDir ?? toP) * sp * 1.2, Math.cos(this.hopDir ?? toP) * sp * 1.2, toP); else set(0, 0, toP);
    } else if (t === 'wolf') {
      if (d < 7 && this.atkCd <= 0) { this.state = 'circle'; this.stateT = rand(0.8, 1.8); this.circleDir = Math.random() < 0.5 ? 1 : -1; return; }
      if (d > 3.5) set(Math.sin(toP) * sp, Math.cos(toP) * sp, toP); else set(0, 0, toP);
    } else if (t === 'archer') {
      if (d < 7) set(-Math.sin(toP) * sp * 0.9, -Math.cos(toP) * sp * 0.9, toP);
      else if (d > 16) set(Math.sin(toP) * sp, Math.cos(toP) * sp, toP);
      else set(0, 0, toP);
      if (d < 20 && this.atkCd <= 0) { this.state = 'windup'; this.stateT = 0.85; this.attack = 'shoot'; this.netAttack(this.target); }
    } else if (t === 'golem') {
      if (d < 4.6 && this.atkCd <= 0) { this.state = 'windup'; this.stateT = this.enraged ? 0.8 : 1.1; this.attack = 'slam'; this.slamPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * 2.6, 0, Math.cos(this.facing) * 2.6)); this.telegraph = this.game.effects.telegraph(this.slamPos, 4.2, this.stateT); this.netAttack(this.target); return; }
      if (d > 8 && d < 22 && this.atkCd <= 0 && Math.random() < dt * 0.8) { this.state = 'windup'; this.stateT = 0.9; this.attack = 'throw'; this.netAttack(this.target); return; }
      if (d > 3.5) set(Math.sin(toP) * sp, Math.cos(toP) * sp, toP); else set(0, 0, toP);
    } else { // esqueleto
      if (d < this.def.attackRange && this.atkCd <= 0) { this.state = 'windup'; this.stateT = 0.6; this.attack = 'swing'; this.netAttack(this.target); return; }
      if (d > 1.8) set(Math.sin(toP) * sp, Math.cos(toP) * sp, toP); else set(0, 0, toP);
    }
  }
  startAttack(player, d, toP) {
    this.state = 'attack'; this.hitDone = false;
    const combat = this.game.combat;
    switch (this.attack) {
      case 'leap': this.vy = 7.5; this.stateT = 0.6; this.leapDir = toP; this.leapDist = Math.min(d, 4); this.game.audio.play('slime'); break;
      case 'lunge': this.stateT = 0.35; this.lungeDir = toP; this.game.audio.play('growl'); break;
      case 'swing': this.stateT = 0.3; this.game.audio.play('swing'); break;
      case 'shoot': {
        this.stateT = 0.3;
        const o = this.pos.clone(); o.y += 1.5;
        const t = player.pos.clone(); t.y += 1.0;
        const dir = t.sub(o).normalize();
        combat.spawnProjectile({ pos: o, vel: dir.multiplyScalar(24), owner: 'enemy', kind: 'arrow', dmg: this.dmg, attacker: this, life: 1.6 });
        this.game.audio.play('bow');
        break;
      }
      case 'slam': this.stateT = 0.4; break;
      case 'throw': {
        this.stateT = 0.5;
        const o = this.pos.clone(); o.y += 4.2;
        const target = player.pos.clone().add(new THREE.Vector3(player.vel.x * 0.6, 0, player.vel.z * 0.6));
        const T = 1.1, g = 20;
        const v = new THREE.Vector3((target.x - o.x) / T, (target.y - o.y + 0.5 * g * T * T) / T, (target.z - o.z) / T);
        this.game.effects.telegraph(new THREE.Vector3(target.x, this.game.world.getHeight(target.x, target.z), target.z), 2.6, T);
        combat.spawnProjectile({ pos: o, vel: v, owner: 'enemy', kind: 'rock', dmg: this.dmg * 0.8, attacker: this, life: 3, gravity: g, aoe: 2.6, color: 0xc9a26b });
        this.game.audio.play('throw');
        break;
      }
    }
  }
  attackUpdate(dt, player, d, toP, set) {
    const combat = this.game.combat;
    switch (this.attack) {
      case 'leap': {
        const sp = this.leapDist / 0.5;
        set(Math.sin(this.leapDir) * sp, Math.cos(this.leapDir) * sp);
        if (this.grounded && this.stateT < 0.45) { this.state = 'recover'; this.stateT = 0.6; this.atkCd = rand(1.2, 2); }
        break;
      }
      case 'lunge': {
        set(Math.sin(this.lungeDir) * 15, Math.cos(this.lungeDir) * 15);
        if (!this.hitDone && d < 1.6 + this.radius) { this.hitDone = true; combat.damagePlayer(this.dmg, this.pos, { attacker: this }); }
        if (this.stateT <= 0) { this.state = 'recover'; this.stateT = 0.7; this.atkCd = rand(1.5, 2.5); }
        break;
      }
      case 'swing':
        if (!this.hitDone && this.stateT < 0.2) {
          this.hitDone = true;
          const toL = Math.atan2(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
          if (d < this.def.attackRange + 0.6 && Math.abs(angleDiff(this.facing, toL)) < 1.0 && !player.dead) combat.damagePlayer(this.dmg, this.pos, { attacker: this });
        }
        if (this.stateT <= 0) { this.state = 'recover'; this.stateT = 0.8; this.atkCd = rand(1.0, 1.8); }
        break;
      case 'shoot': if (this.stateT <= 0) { this.state = 'recover'; this.stateT = 0.6; this.atkCd = rand(1.4, 2.2); } break;
      case 'slam':
        if (!this.hitDone) {
          this.hitDone = true;
          const sp = this.slamPos;
          this.game.effects.ring(sp, 0xffb347, 4.6, 0.5); this.game.effects.burst(sp, 0xc9a26b, 30, 7, 0.5, 14);
          this.game.camera.shake(0.45); this.game.audio.play('slam');
          if (Math.hypot(player.pos.x - sp.x, player.pos.z - sp.z) < 4.4 && player.pos.y - sp.y < 2) combat.damagePlayer(this.dmg * 1.3, sp, { attacker: this, aoe: true });
        }
        if (this.stateT <= 0) { this.state = 'recover'; this.stateT = this.enraged ? 0.6 : 1.1; this.atkCd = rand(0.8, 1.6); }
        break;
      case 'throw': if (this.stateT <= 0) { this.state = 'recover'; this.stateT = 0.8; this.atkCd = rand(1.5, 2.5); } break;
    }
  }
  onLand(player) {
    if (this.state === 'attack' && this.attack === 'leap') {
      const d = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
      this.game.effects.ring(this.pos, 0x9dff8a, 2, 0.3);
      if (d < 1.9 && Math.abs(player.pos.y - this.pos.y) < 1.5) this.game.combat.damagePlayer(this.dmg, this.pos, { attacker: this });
    }
  }
  animate(dt) {
    if (!this.legacy) return this.animate2(dt);
    const P = this.P, t = this.type; this.anim += dt;
    const sp = Math.hypot(this.vel.x, this.vel.z);
    if (t === 'slime') {
      let sy = 1 + Math.sin(this.anim * 5) * 0.06, sx = 1 / Math.sqrt(sy);
      if (this.state === 'windup') { sy = 0.62; sx = 1.3; }
      else if (!this.grounded) { sy = 1.25; sx = 0.88; }
      P.body.scale.x = damp(P.body.scale.x, sx, 18, dt); P.body.scale.z = P.body.scale.x; P.body.scale.y = damp(P.body.scale.y, sy, 18, dt);
    } else if (t === 'wolf') {
      this.phase = (this.phase || 0) + dt * (2 + sp * 1.4);
      const a = Math.min(0.8, sp * 0.1);
      P.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * a; });
      P.tail.rotation.y = Math.sin(this.anim * 8) * 0.4;
      let bodyX = 0, headX = 0;
      if (this.state === 'windup' || this.state === 'circle') { headX = 0.3; bodyX = 0.12; }
      if (this.state === 'attack') { bodyX = -0.2; headX = -0.3; P.legs.forEach((l, i) => { l.rotation.x = i < 2 ? -0.9 : 0.9; }); }
      if (this.state === 'stagger') bodyX = -0.3;
      P.body.rotation.x = damp(P.body.rotation.x, bodyX, 12, dt); P.head.rotation.x = damp(P.head.rotation.x, headX, 12, dt);
    } else if (t === 'golem') {
      this.phase = (this.phase || 0) + dt * sp * 0.9;
      P.legs[0].rotation.x = Math.sin(this.phase) * 0.4; P.legs[1].rotation.x = -Math.sin(this.phase) * 0.4;
      let aR = Math.sin(this.phase) * 0.3, aL = -Math.sin(this.phase) * 0.3, bodyX = 0;
      if (this.state === 'windup' && this.attack === 'slam') { aR = aL = -2.8; bodyX = -0.2; }
      if (this.state === 'attack' && this.attack === 'slam') { aR = aL = -0.4; bodyX = 0.35; }
      if (this.state === 'windup' && this.attack === 'throw') { aR = -2.6; }
      if (this.state === 'attack' && this.attack === 'throw') { aR = -1.0; }
      if (this.state === 'stagger') bodyX = -0.25;
      P.arms[0].rotation.x = damp(P.arms[0].rotation.x, aL, 10, dt); P.arms[1].rotation.x = damp(P.arms[1].rotation.x, aR, 10, dt);
      P.body.rotation.x = damp(P.body.rotation.x, bodyX, 8, dt);
      P.core.rotation.y += dt * 2; P.core.scale.setScalar(1 + Math.sin(this.anim * 4) * 0.12);
    } else { // esqueletos (rig humanoide)
      this.phase = (this.phase || 0) + dt * sp * 1.9;
      const s = Math.sin(this.phase), a = Math.min(0.7, sp * 0.18);
      const tgt = { legR: s * a, legL: -s * a, armR: -s * a * 0.6, armL: s * a * 0.6, armRZ: -0.15, torsoX: 0.05, headX: 0 };
      if (t === 'archer') { tgt.armL = -1.5; tgt.armLZ = 0.1; if (this.state === 'windup') { tgt.armR = -1.5; tgt.armRZ = 0.3; } }
      else if (this.state === 'windup') { tgt.armR = -2.7; tgt.torsoX = -0.15; }
      else if (this.state === 'attack') { tgt.armR = -0.5; tgt.torsoX = 0.3; }
      if (this.state === 'stagger') { tgt.torsoX = -0.4; tgt.headX = -0.4; }
      const k = 1 - Math.exp(-16 * dt);
      P.legR.rotation.x += (tgt.legR - P.legR.rotation.x) * k; P.legL.rotation.x += (tgt.legL - P.legL.rotation.x) * k;
      P.armR.rotation.x += (tgt.armR - P.armR.rotation.x) * k; P.armL.rotation.x += (tgt.armL - P.armL.rotation.x) * k;
      P.armR.rotation.z = -0.15; P.armL.rotation.z = tgt.armLZ ?? 0.15;
      P.torso.rotation.x += (tgt.torsoX - P.torso.rotation.x) * k; P.head.rotation.x += (tgt.headX - P.head.rotation.x) * k;
      P.weaponSocket.rotation.x = 1.3;
    }
  }


  // Animação das criaturas novas, por tipo de esqueleto (rig)
  animate2(dt) {
    const P = this.P, rig = this.rig; this.anim += dt;
    const sp = Math.hypot(this.vel.x, this.vel.z), st = this.state, k = 1 - Math.exp(-12 * dt);
    const wind = st === 'windup', atk = st === 'attack';
    this.phase = (this.phase || 0) + dt * (1.5 + sp * (this.root.userData.legSpeed || 1.4));
    if (rig === 'quad') {
      const a = Math.min(0.7, sp * 0.12);
      P.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.phase + (i % 2 ? Math.PI : 0) + i * 0.6) * a; });
      let bx = 0; if (wind) bx = 0.18; if (atk) bx = -0.25; if (st === 'stagger') bx = -0.3;
      if (this.root.userData.hop) P.body.position.y = 0.65 + Math.abs(Math.sin(this.phase * 1.2)) * Math.min(0.4, sp * 0.06) + (wind ? -0.15 : 0);
      P.body.rotation.x += (bx - P.body.rotation.x) * k;
      if (P.head) P.head.rotation.x += ((wind ? 0.3 : atk ? -0.4 : 0) - P.head.rotation.x) * k;
      if (P.tail) P.tail.rotation.y = Math.sin(this.anim * 5) * 0.4;
    } else if (rig === 'humanoid') {
      const s2 = Math.sin(this.phase * 1.2), a = Math.min(0.7, sp * 0.18);
      const tgt = { legR: s2 * a, legL: -s2 * a, armR: -s2 * a * 0.6, armL: s2 * a * 0.6, torsoX: 0.05, headX: 0 };
      if (wind) { tgt.armR = -2.7; tgt.torsoX = -0.15; tgt.armL = -1.2; } else if (atk) { tgt.armR = -0.4; tgt.torsoX = 0.35; }
      if (st === 'stagger') { tgt.torsoX = -0.4; tgt.headX = -0.4; }
      P.legR.rotation.x += (tgt.legR - P.legR.rotation.x) * k; P.legL.rotation.x += (tgt.legL - P.legL.rotation.x) * k;
      P.armR.rotation.x += (tgt.armR - P.armR.rotation.x) * k; P.armL.rotation.x += (tgt.armL - P.armL.rotation.x) * k;
      P.armR.rotation.z = -0.15; P.armL.rotation.z = 0.15;
      P.torso.rotation.x += (tgt.torsoX - P.torso.rotation.x) * k; P.head.rotation.x += (tgt.headX - P.head.rotation.x) * k;
      P.weaponSocket.rotation.x = 1.3;
      if (P.cape) P.cape.rotation.x = 0.15 + sp * 0.06;
    } else if (rig === 'hover') {
      const h = this.def.hover || 0.6;
      P.body.position.y = 0.9 + h + Math.sin(this.anim * 2.2) * 0.15;
      P.body.rotation.x += ((wind ? -0.25 : atk ? 0.3 : 0.08 + sp * 0.03) - P.body.rotation.x) * k;
      if (P.arms) P.arms.forEach((a, i) => { a.rotation.x += ((wind ? -2.4 : atk ? -1.2 : Math.sin(this.anim * 2 + i) * 0.2) - a.rotation.x) * k; });
      if (P.wings) P.wings.forEach((w, i) => { w.rotation.y = Math.sin(this.anim * 16) * 0.6 * (i ? -1 : 1); });
    } else if (rig === 'golem') {
      P.legs[0].rotation.x = Math.sin(this.phase * 0.6) * 0.4 * Math.min(1, sp); P.legs[1].rotation.x = -P.legs[0].rotation.x;
      let aR = Math.sin(this.phase * 0.6) * 0.3, aL = -aR, bx = 0;
      if (wind) { aR = aL = -2.8; bx = -0.2; } if (atk) { aR = aL = -0.4; bx = 0.35; } if (st === 'stagger') bx = -0.25;
      P.arms[0].rotation.x += (aL - P.arms[0].rotation.x) * k; P.arms[1].rotation.x += (aR - P.arms[1].rotation.x) * k;
      P.body.rotation.x += (bx - P.body.rotation.x) * k;
      P.core.rotation.y += dt * 2; P.core.scale.setScalar(1 + Math.sin(this.anim * 4) * 0.12);
    } else if (rig === 'hydra') {
      P.necks.forEach((n, i) => {
        const base = (i - 1) * -0.25;
        const tx = wind ? -0.5 : atk ? 0.6 : Math.sin(this.anim * 1.3 + i * 1.7) * 0.15;
        n.rotation.x += (tx - n.rotation.x) * k; n.rotation.z = base + Math.sin(this.anim * 0.9 + i) * 0.12;
      });
      P.body.position.y = 1.2 + Math.sin(this.anim * 1.1) * 0.1;
    } else if (rig === 'dragon') {
      const fly = this.extra.some((a) => a.type === 'meteors') && (wind || atk) && this.atk?.type === 'meteors';
      const a = Math.min(0.6, sp * 0.1);
      P.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.phase * 0.7 + (i % 2 ? Math.PI : 0)) * a; });
      P.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (fly ? Math.sin(this.anim * 8) * 0.7 : -0.2 + Math.sin(this.anim * 1.5) * 0.1); });
      P.body.position.y += ((fly ? 5 : 2.3) - P.body.position.y) * (1 - Math.exp(-3 * dt));
      P.neck.rotation.x += ((wind ? -1.1 : atk ? -0.3 : -0.7) - P.neck.rotation.x) * k;
      P.tail.rotation.y = Math.sin(this.anim * 1.4) * 0.35;
    }
  }
  // ======================= 2.0: ALVOS, REDE, IA GENÉRICA =======================
  pickTarget(targets) {
    const cur = this.target;
    const alive = (t) => t && !t.dead && !t.swimming && t.inRegion !== false;
    if (alive(cur) && targets.includes(cur) && Math.hypot(cur.pos.x - this.pos.x, cur.pos.z - this.pos.z) < this.def.aggro * 2.2) return cur;
    let best = null, bd = Infinity;
    for (const t of targets) { if (!alive(t)) continue; const d = Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z); if (d < bd) { bd = d; best = t; } }
    this.target = best && bd < this.def.aggro * 1.2 ? best : (alive(cur) && targets.includes(cur) ? cur : (best || targets[0]));
    return this.target;
  }
  // Controlador online: transmite o início de cada ataque para os outros clientes
  netAttack(T, idx = -1, seed = 0) {
    if (this.mode !== 'ctrl' || !this.game.net) return;
    const t = T || this.target || this.game.player;
    this.game.net.sendEnemyAttack(this, this.legacy ? this.attack : idx, t.pos.x, t.pos.z, seed);
  }
  attackList() { return this.extra.length ? this.def.attacks.concat(this.extra) : this.def.attacks || []; }
  checkPhases() {
    const ph = this.def.phases; if (!ph) return;
    const r = this.hp / this.maxHp;
    ph.forEach((p, i) => {
      if (this.phaseDone[i] || r > p.at) return;
      this.phaseDone[i] = true;
      if (p.speed) this.speedMult *= p.speed; if (p.cdMult) this.cdMult *= p.cdMult;
      if (p.add) this.extra.push(...p.add);
      const near = Math.hypot(this.game.player.pos.x - this.pos.x, this.game.player.pos.z - this.pos.z) < 70;
      if (near && p.msg) { this.game.ui.toast(p.msg, 'red'); this.game.ui.banner(this.name, `Fase ${i + 2}`); }
      this.game.effects.ring(this.pos, 0xff4d3d, this.radius * 4, 0.7); this.game.camera.shake(0.3);
      if (this.boss && this.phaseDone.filter(Boolean).length === ph.length) this.fury = true; // 4.15: última fase — aura de fúria
    });
  }
  inRange(a, d) {
    const r = a.range;
    switch (a.type) {
      case 'aoe': return a.at === 'self' ? d < a.radius + 0.5 : a.at === 'front' ? d < (a.dist || 2) + a.radius : d < 26;
      case 'cone': return d < (a.range || 7) - 0.5;
      case 'meteors': return d < 30;
      case 'wave': return d < (a.radius || 16) - 2;
      case 'summon': return this.mgr.list.filter((e) => e.summoner === this && e.alive).length < 4 && d < 26;
      default: return Array.isArray(r) ? d >= r[0] && d <= r[1] : d <= (r || this.def.attackRange) + this.radius * 0.5;
    }
  }
  genericChase(dt, d, toT, set, T) {
    const def = this.def, sp = this.speed;
    const toward = (k = 1) => set(Math.sin(toT) * sp * k, Math.cos(toT) * sp * k, toT);
    if (def.move === 'static') set(0, 0, toT);
    else if (def.move === 'kite') {
      const keep = def.keepDist || 9;
      if (d < keep - 2.5) set(-Math.sin(toT) * sp * 0.9, -Math.cos(toT) * sp * 0.9, toT);
      else if (d > keep + 3) toward();
      else { const a = toT + Math.PI / 2 * (this.strafe || 1); if (Math.random() < dt * 0.5) this.strafe = -(this.strafe || 1); set(Math.sin(a) * sp * 0.45, Math.cos(a) * sp * 0.45, toT); }
    } else if (d > Math.max(1.6, def.attackRange * 0.75)) toward(); else set(0, 0, toT);
    if (this.atkCd > 0) return;
    const list = this.attackList();
    const ok = []; list.forEach((a, i) => { if ((this.cds[i] || 0) <= this.game.time && this.inRange(a, d)) ok.push(i); });
    if (!ok.length) return;
    const i = ok[Math.floor(Math.random() * ok.length)];
    const seed = Math.floor(Math.random() * 1e6);
    this.beginAttack(i, T.pos.x, T.pos.z, seed);
    this.netAttack(T, i, seed);
  }
  // Início (comum a controlador e marionete): telegrafa a área antes do golpe
  beginAttack(i, tx, tz, seed) {
    const a = this.attackList()[i]; if (!a) return;
    const fx = this.game.effects, w = this.game.world;
    this.atk = a; this.atkIdx = i; this.atkT = { x: tx, z: tz }; this.seed = seed;
    this.state = 'windup'; this.stateT = (a.windup || 0.6) * (this.cdMult < 1 ? 0.9 : 1); this.hitDone = false;
    this.facing = Math.atan2(tx - this.pos.x, tz - this.pos.z);
    this.cds[i] = this.game.time + (a.cd || 2) * this.cdMult;
    const gp = (x, z) => new THREE.Vector3(x, w.getHeight(x, z), z);
    const col = a.color || 0xff4d3d;
    switch (a.type) {
      case 'aoe': {
        const c = a.at === 'self' ? this.pos.clone() : a.at === 'front' ? this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * (a.dist || 2), 0, Math.cos(this.facing) * (a.dist || 2))) : gp(tx, tz);
        c.y = w.groundHeight(c.x, c.z, this.pos.y + 1); this.aoeC = c; fx.telegraph(c, a.radius, this.stateT, col); break;
      }
      case 'cone': for (let k = 1; k <= 3; k++) { const r = (a.range || 7) * k / 3.4; fx.telegraph(gp(this.pos.x + Math.sin(this.facing) * r, this.pos.z + Math.cos(this.facing) * r), 1 + k * 0.7, this.stateT, col); } break;
      case 'meteors': {
        const rng = makeRng(seed + 7); this.meteors = [];
        for (let k = 0; k < a.count; k++) { const x = tx + (rng() * 2 - 1) * a.spread, z = tz + (rng() * 2 - 1) * a.spread; this.meteors.push([x, z]); fx.telegraph(gp(x, z), a.radius, this.stateT + 0.6, col); }
        break;
      }
      case 'leap': fx.telegraph(gp(tx, tz), a.radius || 2.4, this.stateT + 0.5, col); break;
      case 'proj': if (a.gravity && a.aoe) fx.telegraph(gp(tx, tz), a.aoe, this.stateT + 1.0, col); break;
      case 'blink': fx.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), col, 10, 2); break;
      case 'wave': fx.telegraph(this.pos.clone().setY(w.groundHeight(this.pos.x, this.pos.z, this.pos.y + 1)), Math.max(3, this.radius * 2.5), this.stateT, col); fx.ring(this.pos, col, a.radius || 16, this.stateT); break;
    }
    if (a.type !== 'blink' && a.type !== 'summon') this.game.audio.play(this.boss ? 'growl' : 'swing');
  }
  executeAttack() {
    const a = this.atk; if (!a) { this.state = 'chase'; return; }
    const g = this.game, fx = g.effects, P = g.player, combat = g.combat, dmg = this.dmg * (a.mult || 1);
    // 4.15: altura comparada pelo chão sob o jogador — em encostas (Ignarok, arenas inclinadas) a diferença de altura
    // impedia golpes grandes de acertar; quem pula alto continua desviando
    const lv = (cy, r, tol) => { const gy = g.world.groundHeight(P.pos.x, P.pos.z, P.pos.y + 0.5); return P.pos.y - gy < 1.6 ? Math.abs(gy - cy) < Math.max(tol, 2 + r * 0.45) : Math.abs(P.pos.y - cy) < tol; };
    const lp = (c, r) => !P.dead && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < r + 0.4 && lv(c.y, r, 2.6);
    this.state = 'attack'; this.stateT = 0.35;
    switch (a.type) {
      case 'melee': {
        fx.slash(this.pos, this.facing, 0xffd0c0, a.range, a.arc || 2, 0); g.audio.play('swingHeavy');
        const d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z), ang = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
        if (!P.dead && d < a.range + 0.6 && Math.abs(angleDiff(this.facing, ang)) < (a.arc || 2) / 2 + 0.2) combat.damagePlayer(dmg, this.pos, { attacker: this });
        break;
      }
      case 'lunge': this.lungeDir = this.facing; g.audio.play('growl'); break;
      case 'leap': { this.vy = 8; this.stateT = 0.7; this.leapFrom = this.pos.clone(); g.audio.play('slime'); break; }
      case 'proj': {
        const n = a.count || 1, o = this.pos.clone(); o.y += this.height * 0.65;
        for (let k = 0; k < n; k++) {
          const off = (k - (n - 1) / 2) * (a.spread || 0.2);
          const tx = this.atkT.x, tz = this.atkT.z, ty = g.world.getHeight(tx, tz) + 1;
          let vel;
          if (a.gravity) { const T = 1.0, gr = a.gravity; vel = new THREE.Vector3((tx - o.x) / T, (ty - o.y + 0.5 * gr * T * T) / T, (tz - o.z) / T); }
          else { vel = new THREE.Vector3(tx - o.x, ty - o.y, tz - o.z).normalize().multiplyScalar(a.speed || 16); vel.applyAxisAngle(new THREE.Vector3(0, 1, 0), off); }
          combat.spawnProjectile({ pos: o.clone(), vel, owner: 'enemy', kind: 'orb', dmg, attacker: this, life: 2.2, gravity: a.gravity || 0, aoe: a.aoe, color: a.color || 0xff8a3d, size: a.aoe ? 1.3 : 0.9, slow: a.slow });
        }
        g.audio.play(a.color === 0xff7a2a || a.color === 0xff6a2a ? 'fire' : 'magic');
        break;
      }
      case 'aoe': {
        const c = this.aoeC; fx.ring(c, a.color || 0xff4d3d, a.radius, 0.45); fx.burst(c.clone().add(new THREE.Vector3(0, 0.5, 0)), a.color || 0xffb347, 26, 7, 0.45, 10);
        if (Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 30) g.camera.shake(0.3);
        g.audio.play(a.at === 'self' ? 'explosion' : 'slam');
        if (lp(c, a.radius)) combat.damagePlayer(dmg, c, { attacker: this, aoe: true });
        break;
      }
      case 'cone': {
        const r = a.range || 7;
        for (let k = 0; k < 14; k++) { const ang = this.facing + (Math.random() - 0.5) * 1.1, dd = Math.random() * r; fx.burst(new THREE.Vector3(this.pos.x + Math.sin(ang) * dd, this.pos.y + 1, this.pos.z + Math.cos(ang) * dd), a.color || 0xff6a2a, 3, 3, 0.4); }
        g.audio.play('fire');
        const d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z), ang = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
        if (!P.dead && d < r + 0.5 && Math.abs(angleDiff(this.facing, ang)) < 0.6 && lv(this.pos.y, r, 3)) combat.damagePlayer(dmg, this.pos, { attacker: this, aoe: true });
        break;
      }
      case 'meteors': {
        (this.meteors || []).forEach(([x, z], k) => {
          const y = g.world.getHeight(x, z);
          combat.later(k * 0.08, () => combat.spawnProjectile({ pos: new THREE.Vector3(x, y + 16, z), vel: new THREE.Vector3(0, -28, 0), owner: 'enemy', dmg, attacker: this, color: a.color || 0xff6a2a, size: 1.6, aoe: a.radius, life: 1.5 }));
        });
        g.audio.play('fire');
        break;
      }
      case 'wave': {
        // 4.15: onda de choque — cresce do chefe; só acerta quem estiver no chão quando ela passar (pule ou role por cima)
        const c = this.pos.clone(), n = a.count || 1, sp = a.speed || 11, R = a.radius || 16;
        for (let k = 0; k < n; k++) combat.later(k * (a.gap || 0.75), () => {
          if (!this.alive) return;
          fx.shockwave(c, a.color || 0xff6a2a, R, sp); g.audio.play('slam'); g.camera.shake(0.25);
          (this.waves ||= []).push({ x: c.x, y: c.y, z: c.z, t0: g.time, sp, R, dmg, hit: false });
        });
        break;
      }
      case 'summon': {
        fx.ring(this.pos, 0xb07bff, 5, 0.6); g.audio.play('magic');
        if (this.mode !== 'puppet') this.mgr.summon(this, a.enemy, a.count, this.level - 2);
        break;
      }
      case 'blink': {
        if (this.mode !== 'puppet') {
          const rng = makeRng(this.seed + 3), ang = rng() * Math.PI * 2;
          const nx = this.atkT.x + Math.sin(ang) * a.dist, nz = this.atkT.z + Math.cos(ang) * a.dist;
          const w = g.world;
          if (w.getHeight(nx, nz) > SEA + 0.2 && (!w.isDungeon || w.walkable(nx, nz))) { this.pos.x = nx; this.pos.z = nz; this.pos.y = w.groundHeight(nx, nz); }
        }
        fx.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), a.color || 0x9bffd8, 18, 3);
        g.audio.play('dodge');
        break;
      }
    }
  }
  waveUpdate(P) {
    const t = this.game.time;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const v = this.waves[i], r = (t - v.t0) * v.sp;
      if (r > v.R + 1) { this.waves.splice(i, 1); continue; }
      if (v.hit || P.dead) continue;
      const d = Math.hypot(P.pos.x - v.x, P.pos.z - v.z);
      if (Math.abs(d - r) > 0.9) continue;
      const gy = this.game.world.groundHeight(P.pos.x, P.pos.z, P.pos.y + 0.5);
      if (P.pos.y - gy > 0.55 || Math.abs(gy - v.y) > 4) continue; // no ar (pulando) ou em outro andar: passa por baixo
      v.hit = true; this.game.combat.damagePlayer(v.dmg, new THREE.Vector3(v.x, v.y, v.z), { attacker: this, aoe: true });
    }
    if (!this.waves.length) this.waves = null;
  }
  genericAttackUpdate(dt, P, set) {
    const a = this.atk, combat = this.game.combat;
    if (a && a.type === 'lunge') {
      set(Math.sin(this.lungeDir) * 15, Math.cos(this.lungeDir) * 15);
      if (!this.hitDone && !P.dead && Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) < 1.4 + this.radius) { this.hitDone = true; combat.damagePlayer(this.dmg * (a.mult || 1), this.pos, { attacker: this }); }
    } else if (a && a.type === 'leap' && this.leapFrom) {
      const T = 0.6, k = Math.min(1, (0.7 - this.stateT) / T);
      const sp = Math.hypot(this.atkT.x - this.leapFrom.x, this.atkT.z - this.leapFrom.z) / T;
      if (k < 1) set(Math.sin(this.facing) * sp, Math.cos(this.facing) * sp); else set(0, 0);
    }
    if (this.stateT <= 0) { this.state = 'recover'; this.stateT = this.boss ? 0.5 : 0.6; this.atkCd = (this.boss ? 0.6 : 0.9) * this.cdMult; this.leapFrom = null; }
  }
  genericLand(P) {
    const a = this.atk; if (!a || this.hitDone) return;
    this.hitDone = true;
    this.game.effects.ring(this.pos, a.color || 0x9dff8a, a.radius || 2.4, 0.35); this.game.camera.shake(0.15); this.game.audio.play('slam');
    if (!P.dead && Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) < (a.radius || 2.4) + 0.4 && Math.abs(P.pos.y - this.pos.y) < 2) this.game.combat.damagePlayer(this.dmg * (a.mult || 1), this.pos, { attacker: this, aoe: true });
  }
  // Marionete (online): segue a posição recebida e reproduz os ataques anunciados
  puppetUpdate(dt, player) {
    const w = this.game.world;
    if (this.flashT > 0) { /* já tratado acima */ }
    this.checkPhases();
    if (this.netPos) {
      const k = 1 - Math.exp(-10 * dt);
      const ox = this.pos.x, oz = this.pos.z;
      if (Math.hypot(this.netPos.x - this.pos.x, this.netPos.z - this.pos.z) > 12) { this.pos.x = this.netPos.x; this.pos.z = this.netPos.z; }
      else { this.pos.x += (this.netPos.x - this.pos.x) * k; this.pos.z += (this.netPos.z - this.pos.z) * k; }
      this.vel.set((this.pos.x - ox) / Math.max(dt, 1e-3), 0, (this.pos.z - oz) / Math.max(dt, 1e-3));
      if (this.state !== 'windup' || this.legacy) this.facing = dampAngle(this.facing, this.netFacing ?? this.facing, 10, dt);
    } else this.vel.set(0, 0, 0);
    this.stateT -= dt;
    const d = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    const toP = Math.atan2(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    const dummy = () => {};
    if (this.state === 'windup' && this.stateT <= 0) {
      if (this.legacy) this.startAttack(this.netTarget || player, d, toP); else this.executeAttack();
    } else if (this.state === 'attack') {
      if (this.legacy) this.attackUpdate(dt, player, d, toP, dummy); else this.genericAttackUpdate(dt, player, dummy);
    } else if (this.state === 'recover' && this.stateT <= 0) this.state = this.netState || 'chase';
    else if (this.state !== 'windup' && this.state !== 'attack' && this.state !== 'recover') this.state = this.netState || 'idle';
    // altura
    this.vy -= 30 * dt; this.pos.y += this.vy * dt;
    const gh = w.groundHeight(this.pos.x, this.pos.z, this.pos.y + 0.5);
    if (this.pos.y <= gh) { if (this.vy < -6 && this.type === 'slime') this.onLand(player); if (this.vy < -4 && this.atk && this.atk.type === 'leap' && this.state === 'attack') this.genericLand(player); this.pos.y = gh; this.vy = 0; this.grounded = true; } else this.grounded = false;
    this.root.rotation.y = this.facing;
    this.bar.visible = this.hp < this.maxHp && d < 35;
    if (this.bar.visible) { const f = this.hp / this.maxHp; this.fill.scale.x = Math.max(0.001, f * 0.96); this.fill.position.x = -(1 - f) * 0.62; this.bar.quaternion.copy(this.game.camera.cam.quaternion).premultiply(this.root.quaternion.clone().invert()); }
    this.animate(dt);
  }
  // Mensagem de ataque vinda do controlador
  netBeginAttack(a, tx, tz, seed) {
    if (!this.alive) return;
    const T = { pos: new THREE.Vector3(tx, this.game.world.getHeight(tx, tz), tz), vel: new THREE.Vector3() };
    this.netTarget = T;
    if (!this.legacy) { this.beginAttack(a, tx, tz, seed); return; }
    this.attack = a; this.state = 'windup'; this.hitDone = false;
    this.facing = Math.atan2(tx - this.pos.x, tz - this.pos.z);
    const W = { leap: 0.5, lunge: 0.45, swing: 0.6, shoot: 0.85, slam: this.enraged ? 0.8 : 1.1, throw: 0.9 };
    this.stateT = W[a] ?? 0.6;
    if (a === 'slam') { this.slamPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * 2.6, 0, Math.cos(this.facing) * 2.6)); this.game.effects.telegraph(this.slamPos, 4.2, this.stateT); }
  }
}

export class EnemyManager {
  constructor(game) { this.game = game; this.list = []; this.dynN = 0; }
  // Cria as criaturas da região atual (ilha ou masmorra). Ids determinísticos: região#grupo.i
  loadRegion(region) {
    this.clear();
    this.region = region;
    // 4.4: a Provação gera as criaturas a partir da configuração escolhida (mesmos ids que o servidor)
    const list = DUNGEONS[region]?.trial ? (this.game.world?.trial ? trialSpawns(this.game.world.trial) : []) : (SPAWNS[region] || []);
    // offline, os dois chefes de evento da Fenda não aparecem juntos: um por hora, alternando
    const offlineSkip = region === 'nexus' && !this.game.net?.playing ? (Math.floor(Date.now() / 3600e3) % 2 ? 'devorador_mundos' : 'rainha_vazio') : null;
    list.forEach((s, gi) => {
      if (s.type === offlineSkip && WORLD_BOSSES[s.type]) return;
      for (let i = 0; i < s.n; i++) {
        const lvl = randInt(s.lvl[0], s.lvl[1]);
        this.list.push(new Enemy(this, s.type, s, lvl, `${region}#${gi}.${i}`, { elite: !!s.elite }));
      }
    });
  }
  clear() {
    for (const e of this.list) { e.root.parent?.remove(e.root); disposeGeometries(e.root); }
    this.list = []; this.game.ui?.bossBar(null);
  }
  byId(id) { return this.list.find((e) => e.id === id); }
  // 4.14: navegando, a região seguinte é montada escondida. As criaturas dela entram junto (uma de cada tipo, fora da
  // lista) só para os sombreadores ficarem prontos — senão o primeiro quadro na região nova para para prepará-los.
  // Depois de compilar, saem da cena; os materiais ficam (são eles que seguram os sombreadores prontos).
  warmModels(region, parent) {
    const out = [], seen = new Set();
    for (const s of SPAWNS[region] || []) {
      if (seen.has(s.type) || !ENEMY_TYPES[s.type]) continue;
      seen.add(s.type);
      try { const e = new Enemy(this, s.type, s, s.lvl?.[0] || 1, 'aquecer#' + s.type, { elite: !!s.elite }); parent.add(e.root); out.push(e.root); } catch (err) { console.warn('aquecer', s.type, err); }
    }
    return out;
  }
  unwarm(list) { for (const r of list || []) { r.parent?.remove(r); disposeGeometries(r); } }
  // Criatura dinâmica (eventos, invocações). Online, o servidor escolhe o id.
  spawnDynamic(type, lvl, x, z, id, opts = {}) {
    if (!ENEMY_TYPES[type]) return null;
    const e = new Enemy(this, type, { x, z, r: opts.r ?? 2, dynamic: true, event: opts.event, room: opts.room }, lvl, id || `dyn#${++this.dynN}`, opts);
    if (opts.summoner) e.summoner = opts.summoner;
    e.state = 'chase';
    this.list.push(e);
    if (this.game.net?.isShared?.()) e.mode = this.game.net.isController ? 'ctrl' : 'puppet';
    return e;
  }
  summon(src, type, count, lvl) {
    if (this.game.net?.isShared?.()) { this.game.net.requestSummon(src, type, count, lvl); return; }
    for (let k = 0; k < count; k++) {
      const a = Math.random() * Math.PI * 2;
      const e = this.spawnDynamic(type, Math.max(1, lvl), src.pos.x + Math.sin(a) * 4, src.pos.z + Math.cos(a) * 4, null, { summoner: src });
      if (e) e.target = src.target;
    }
  }
  removeDynamic(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); e.root.parent?.remove(e.root); disposeGeometries(e.root); }
  // Abate local (modo offline). Online, a recompensa vem do servidor (mensagem 'eco' com efeito 'kill').
  onKilled(e) {
    const g = this.game;
    if (g.net?.playing || g.save.slot === 3) return;
    g.eco.local('kill', { type: e.type, lvl: e.level, elite: !!e.elite, id: e.id });
  }
  targets(player) {
    const out = [player];
    const net = this.game.net;
    if (net && net.remotes) for (const r of net.remotes.values()) if (r.inRegion && !r.dead) out.push(r);
    return out;
  }
  update(dt, player) {
    const targets = this.targets(player);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      let d = Infinity; for (const t of targets) d = Math.min(d, Math.hypot(e.pos.x - t.pos.x, e.pos.z - t.pos.z));
      const dl = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
      const active = d < 85 || e.state === 'return' || !e.alive || e.def.worldBoss;
      if (e.alive && !e.dormant) e.root.visible = dl < 170;
      if (active) e.update(dt, player, targets);
      if (!e.alive && e.spawn.dynamic && e.deathT > 1.3) this.removeDynamic(e);
    }
    // Separação entre inimigos próximos
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (!a.alive || a.dormant || a.mode === 'puppet') continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j]; if (!b.alive || b.dormant) continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = a.radius + b.radius;
        if (d < min && d > 0.001) { const push = (min - d) / 2; a.pos.x -= (dx / d) * push; a.pos.z -= (dz / d) * push; if (b.mode !== 'puppet') { b.pos.x += (dx / d) * push; b.pos.z += (dz / d) * push; } }
      }
      // separação do jogador
      const p = this.game.player;
      const dx = p.pos.x - a.pos.x, dz = p.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = a.radius + 0.45;
      if (d < min && d > 0.001 && Math.abs(p.pos.y - a.pos.y) < 1.5) { a.pos.x -= (dx / d) * (min - d); a.pos.z -= (dz / d) * (min - d); }
    }
  }
  resetAll() { for (const e of this.list) { if (!e.alive || e.hp < e.maxHp) e.reset(true); } }
}

function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
