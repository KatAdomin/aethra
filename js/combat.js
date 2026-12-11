// combat.js — combate de ação: combos por tipo de arma, golpe pesado carregado, defesa
// (com bloqueio perfeito), habilidades, projéteis, detecção de acerto e dano.
import * as THREE from './lib/three.module.min.js';
import { angleDiff, rand, clamp } from './utils.js';
import { SKILLS, ITEMS, ENEMY_TYPES } from './data.js';
import { computeHit, dotDps, STATUS_INFO, takenMult, gearTrigger } from './rules.js';
import { glowMat, mat } from './models.js';
import { projMesh8 } from './models8.js';
import { WeaponMoves } from './weaponfx.js';
import { SpecialMoves, imgSprite } from './brushfx.js';
import { BRUSH_SKILLS } from './content/elemental.js';

export class CombatSystem {
  constructor(game) {
    this.game = game;
    this.projectiles = [];
    this.comboIndex = 0; this.lastComboEnd = -9; this.queued = false;
    this.holdTime = 0; this.charging = false; this.chargeT = 0;
    this.cooldowns = {};
    this.lastAttackTime = -99;
    this.swingSeq = 0; // identifica cada golpe (o servidor limita acertos por golpe)
    this.orbGeo = new THREE.IcosahedronGeometry(0.22, 0);
    this.arrowGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 4).rotateX(Math.PI / 2);
    this.rockGeo = new THREE.DodecahedronGeometry(0.8, 0);
  }
  get player() { return this.game.player; }
  get stats() { return this.game.progression.stats; }
  cancelCharge() { this.charging = false; this.chargeT = 0; this.holdTime = 0; }

  weaponDamage() {
    const w = this.game.inventory.equipment.weapon;
    return w ? this.game.inventory.itemStat(w, 'dmg') : 5;
  }
  wtype() { const w = this.game.inventory.equipment.weapon; return w ? ITEMS[w.id].wtype : 'none'; }

  // ---------------- ENTRADA ----------------
  update(dt, input) {
    const p = this.player, now = this.game.time;
    for (const k in this.cooldowns) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    this.updateDelayed(dt);
    this.updateTrails(dt);
    if (p.dead || p.boatMesh || this.game.riding) { this.updateProjectiles(dt); this.updateWeaponFx(dt); return; } // 4.6: sem combate ao leme do barco (4.14: nem de passageiro)
    const canAct = !p.dodge && !p.swimming && p.gatherT <= 0;
    // Ataque leve + combos
    // 4.9: arma arremessada (peso da kusarigama, bumerangue, machado...) ainda no ar: o golpe espera ela voltar
    const away = this.weaponAway();
    // a arma voltou para a mão: o golpe que ficou guardado sai agora, continuando o combo
    if (this.waitCatch && !away && !p.action) { this.waitCatch = false; if (this.queued && canAct) { this.queued = false; input.consume('attack'); this.startCombo(now, true); } }
    if (input.consume('attack') && canAct) {
      if (away) { this.queued = true; this.waitCatch = true; }
      else if (!p.action) this.startCombo(now);
      else if (p.action.kind === 'combo' && p.action.t / p.action.dur > 0.35) this.queued = true;
    }
    // Carregar golpe pesado segurando o ataque
    if (input.held.attack && canAct) {
      this.holdTime += dt;
      if (this.holdTime > 0.38 && !p.action && !away) {
        if (!this.charging) { this.charging = true; this.chargeT = 0; this.game.audio.play('charge'); }
        this.chargeT += dt;
        if (Math.random() < dt * 30) { const wp = new THREE.Vector3(); (p.weaponMesh || p.model).getWorldPosition(wp); wp.y += 0.6; this.game.effects.trail(wp, this.chargeT > 0.35 ? 0xffd36b : 0xffffff, 0.35); }
      }
    } else this.holdTime = 0;
    if (input.consume('attackUp')) {
      if (this.charging && this.chargeT > 0.3 && !p.action && canAct && !away) this.startHeavy(now);
      this.cancelCharge();
    }
    if (this.charging) { p.vel.x *= 0.85; p.vel.z *= 0.85; }
    // Habilidades
    for (let i = 0; i < 4; i++) if (input.consume('skill' + i)) this.castSkill(i);
    for (let i = 0; i < 3; i++) if (input.consume('secret' + i)) this.castSecret(i);
    if (input.consume('potion')) this.game.inventory.quickPotion('vida');
    if (input.consume('potion2')) this.game.inventory.quickPotion('energia');

    // Progresso da ação atual
    const a = p.action;
    if (a) {
      const prev = a.t; a.t += dt * (a.speed || 1);
      const pr0 = prev / a.dur, pr1 = a.t / a.dur;
      if (a.onUpdate) a.onUpdate(a, dt);
      for (const ev of a.events || []) if (!ev.done && pr1 >= ev.at) { ev.done = true; ev.fn(a); }
      if (a.kind === 'combo' && this.queued && pr1 > 0.72 && !this.weaponAway()) { this.queued = false; this.startCombo(now, true); }
      else if (a.t >= a.dur) { p.action = null; if (a.kind === 'combo') this.lastComboEnd = now; if (this.queued && this.weaponAway()) this.waitCatch = true; }
    }
    this.updateProjectiles(dt);
    this.updateWeaponFx(dt);
  }

  // ---------------- MIRA ASSISTIDA ----------------
  autoTarget(maxDist = 7, arc = 1.9) {
    const p = this.player, input = this.game.input;
    let base = p.facing;
    if (Math.hypot(input.move.x, input.move.y) > 0.2) {
      const f = this.game.camera.forward();
      const mx = f.x * input.move.y - f.z * input.move.x, mz = f.z * input.move.y + f.x * input.move.x;
      base = Math.atan2(mx, mz);
    }
    // trava de câmera: o alvo travado (ou o que está sob a mira) tem prioridade
    const pref = this.game.camlock?.preferred(maxDist);
    if (pref) { p.facing = Math.atan2(pref.pos.x - p.pos.x, pref.pos.z - p.pos.z); this.game.ui.setTarget(pref); return pref; }
    if (this.game.camlock?.mode === 'aim') { const f = this.game.camera.forward(); base = Math.atan2(f.x, f.z); arc = Math.min(arc, 0.5); }
    let best = null, bd = Infinity;
    for (const e of this.game.enemies.list) {
      if (!e.alive) continue;
      const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > maxDist || Math.abs(e.pos.y - p.pos.y) > 4) continue;
      const da = Math.abs(angleDiff(base, Math.atan2(dx, dz)));
      if (da > arc) continue;
      const score = d + da * 2.5;
      if (score < bd) { bd = score; best = e; }
    }
    p.facing = best ? Math.atan2(best.pos.x - p.pos.x, best.pos.z - p.pos.z) : base;
    if (best) this.game.ui.setTarget(best);
    return best;
  }

  // ---------------- ATAQUES BÁSICOS ----------------
  startCombo(now, chained = false) {
    const def = this.kit(), n = def.combo.length;
    let idx;
    if (chained) idx = this.comboIndex + 1;
    else idx = now - this.lastComboEnd < 0.45 && this.comboIndex < n - 1 ? this.comboIndex + 1 : 0;
    if (idx >= n) idx = 0;
    this.comboIndex = idx;
    this.runAttack(def.combo[idx], 'combo');
  }
  startHeavy() {
    const def = this.kit().heavy;
    if (this.player.energy < def.cost) { this.game.ui.notEnough('energia'); return; }
    this.player.energy -= def.cost;
    this.runAttack(def, 'heavy');
    this.game.ui.log(`Golpe pesado: ${this.kit().name}`);
  }
  // Cada arma tem o seu kit (content/kits.js); weaponfx.js executa os eventos do golpe.
  runAttack(mv, kind) {
    const n = this.kit().combo.length;
    // combo perfeito (offline): último golpe encadeado sem pausa
    this.perfectCombo = kind === 'combo' && this.comboIndex === n - 1 && n > 1 && this.lastSrc?.k === 'combo' && this.lastSrc.i === this.comboIndex - 1 && this.game.time - this.lastSrcT < 1.1;
    this.lastSrc = kind === 'combo' ? { k: 'combo', i: this.comboIndex } : { k: 'heavy' }; this.lastSrcT = this.game.time;
    this.runKitMove(mv, kind, this.comboIndex);
  }
  magicDamage(mult) { return this.weaponDamage() * this.stats.magicMult * mult * (this.player.buffs.furia ? 1.1 : 1) * (1 + (this.stats.dmgBonus || 0)); }
  rollCrit(extra = 0) { return Math.random() < this.stats.crit + extra; }

  meleeHit(range, arc, dmg, opts = {}) {
    const p = this.player; let hitAny = false;
    for (const e of this.game.enemies.list) {
      if (!e.alive) continue;
      const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > range + e.radius || Math.abs(e.pos.y - p.pos.y) > 3) continue;
      if (arc < 6.2 && d > e.radius * 0.8 && Math.abs(angleDiff(p.facing, Math.atan2(dx, dz))) > arc / 2) continue;
      this.hitEnemy(e, dmg, { ...opts, dir: [dx / (d || 1), dz / (d || 1)] });
      hitAny = true;
    }
    if (hitAny) { this.game.hitStop = opts.heavy ? 0.09 : 0.05; this.game.camera.shake(opts.heavy ? 0.18 : 0.08); }
    return hitAny;
  }
  // Acerto em um inimigo. O dano é decidido por rules.computeHit:
  //  ONLINE (inimigo compartilhado): o navegador só informa QUAL golpe acertou; o servidor calcula
  //  dano, crítico, resistências e estados e devolve 'ehp' (o número aparece quando chega).
  //  OFFLINE: a mesma fórmula roda aqui.
  hitEnemy(e, _dmg, opts = {}) {
    if (!e.alive || e.dormant || !opts.src) return;
    const st = this.stats, p = this.player, net = this.game.net;
    const src = opts.aoe3 ? { ...opts.src, aoe: true } : opts.src;
    const visual = { ...opts, slow: 0, stun: 0 };
    if (net?.isShared() && e.shared) {
      net.send({ t: 'hit', id: e.id, src });
      e.takeHit(0, visual); // só reação visual (empurrão, piscar); a vida vem do servidor
      const hp = e.pos.clone(); hp.y += e.height * 0.6;
      this.game.effects.burst(hp, opts.color ?? 0xffffff, 8, 4, 0.3);
      this.game.audio.play('hit');
      this.game.ui.setTarget(e);
      return;
    }
    const rank = src.k === 'skill' ? this.game.progression.skills[src.id] || 0 : 0;
    const now = this.game.time;
    if (this.streak && this.streak.e === e && now - this.streak.t < 2.5) { this.streak.n++; this.streak.t = now; } else this.streak = { e, n: 0, t: now };
    const r = computeHit({ ...st, furia: p.buffs.furia ? (p.furiaMult || 1.3) : 0 }, src, e.type, { dist: Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z), streak: this.streak.n, rank, vuln: e.vulnT > 0, hpFrac: e.hp / e.maxHp, sombra: p.sombraT > 0, perfectCombo: this.perfectCombo, selfHpFrac: p.hp / st.maxHp, evHit: opts.evHit, elite: !!e.elite, gb: this.gearBuff(), ms: src.k === 'mskill' ? this.msMoves?.[src.id] : undefined });
    if (!r) return;
    const final = this.game.sandbox?.active && this.game.sandbox.flags.onehit ? Math.max(r.dmg, Math.ceil(e.hp)) : r.dmg, crit = r.crit;
    this.applyStatuses(e, r.status, final, r.bleed);
    e.takeHit(final, { ...opts, crit, slow: r.status.slow || r.status.freeze, stun: r.status.stun || r.status.freeze, heavy: opts.heavy || r.heavy });
    if (r.interrupt) e.interrupt?.();
    if (r.heal) { p.hp = Math.min(st.maxHp, p.hp + r.heal); }
    if (r.energy > 0) p.energy = Math.min(st.maxEnergy, p.energy + r.energy);
    if (crit && st.critEnergy) p.energy = Math.min(st.maxEnergy, p.energy + st.critEnergy);
    if (crit) this.game.eco.local('stat', { key: 'crits' }, { quiet: true });
    if (crit) this.applyGearTrigger(gearTrigger(st, 'onCrit'));
    if (!e.alive) this.applyGearTrigger(gearTrigger(st, 'onKill'));
    this.showHit(e, final, crit, r.el, opts.color);
  }
  showHit(e, dmg, crit, el, color) {
    if (this.game.settings.damageNumbers !== false && !this.game.settings.hideDamage) this.game.effects.text(e.pos, String(dmg), crit ? 'crit' : 'dmg' + (el && el !== 'fisico' ? ' el-' + el : ''));
    const hp = e.pos.clone(); hp.y += e.height * 0.6;
    const elc = { fogo: 0xff7a2a, gelo: 0x9fe8ff, natureza: 0x7dff6a, arcano: 0xd0b0ff, terra: 0xd9b07a }[el];
    this.game.effects.burst(hp, color ?? elc ?? (crit ? 0xffd36b : 0xffffff), crit ? 18 : 10, crit ? 6 : 4, 0.3);
    this.game.audio.play(crit ? 'crit' : 'hit');
    this.game.ui.setTarget(e);
    if (crit) this.game.ui.log(`Crítico! ${dmg} em ${e.name}`);
  }
  // Estados aplicados (offline: aqui; online: anunciados pelo servidor em 'estatus')
  applyStatuses(e, status, hitDmg, bleed) {
    for (const [k, dur] of Object.entries(status || {})) {
      if (k === 'echo') { this.game.effects.text(e.pos, 'Eco!', 'perfect'); continue; }
      if (k === 'vuln') { e.vulnT = dur; continue; }
      if (k === 'burn' || k === 'poison') { e.dots ||= {}; e.dots[k] = { t: dur, dps: dotDps(k, hitDmg) }; }
      if (k === 'freeze') e.freezeT = dur * (e.boss ? 0.4 : 1);
    }
    if (bleed) { e.dots ||= {}; e.dots.bleed = { t: 4, dps: bleed }; }
    this.markStatus(e, status, bleed);
    if (Object.keys(status || {}).length) this.game.eco.local('stat', { key: 'statuses', n: Object.keys(status).length }, { quiet: true });
  }
  markStatus(e, status, bleed) {
    const keys = Object.keys(status || {}).filter((k) => STATUS_INFO[k]); if (bleed) keys.push('bleed');
    e.statusShow ||= {};
    for (const k of keys) e.statusShow[k] = (status[k] || 4);
    if (keys.length && this.game.time - (e._stTxt || 0) > 0.8) { e._stTxt = this.game.time; this.game.effects.text(e.pos, keys.map((k) => STATUS_INFO[k]?.icon || '🩸').join(''), 'status'); }
  }
  // Mensagem do servidor: estados aplicados num inimigo compartilhado
  onNetStatus(m) {
    const e = this.game.enemies.byId(m.id); if (!e || !e.alive) return;
    const st = m.st || {};
    if (st.slow) e.slowT = st.slow;
    if (st.vuln) e.vulnT = st.vuln;
    if (st.stun || st.freeze) { if (!e.boss) { e.state = 'stagger'; e.stateT = st.stun || st.freeze; } if (st.freeze) e.freezeT = st.freeze; }
    this.markStatus(e, st, st.bleed);
  }
  // 4.0: peças de assinatura — bônus temporário ativo (dano/crítico/redução) e efeitos de gatilho
  gearBuff() { const b = this.player.gbuff; return b && b.until > this.game.time ? b : null; }
  applyGearTrigger(r, quiet) {
    if (!r) return;
    const p = this.player, st = this.stats, fx = this.game.effects;
    if (r.heal > 0 && !p.dead) { p.hp = Math.min(st.maxHp, p.hp + r.heal); if (!quiet) fx.text(p.pos, '+' + r.heal, 'heal'); }
    if (r.energy > 0) p.energy = Math.min(st.maxEnergy, p.energy + r.energy);
    if (r.buff) { p.gbuff = { until: this.game.time + r.buff.dur, dmg: r.buff.dmg || 0, crit: r.buff.crit || 0, dr: r.buff.dr || 0 }; fx.text(p.pos, 'Assinatura!', 'perfect'); }
  }
  onGearTrigger(m) { this.applyGearTrigger({ heal: 0, energy: 0, buff: m.buff || null }, true); } // online: vida/energia chegam pelas mensagens do servidor
  onPerfect(m) {
    const p = this.player;
    if (m.gbuff) this.applyGearTrigger({ heal: 0, energy: 0, buff: m.gbuff }, true);
    if (m.gen) p.energy = Math.min(this.stats.maxEnergy, p.energy + m.gen);
    if (m.sombra) { p.sombraT = 4; this.game.effects.text(p.pos, 'Sombra!', 'perfect'); }
    if (m.heal) { p.hp = Math.min(this.stats.maxHp, p.hp + m.heal); this.game.effects.text(p.pos, '+' + m.heal, 'heal'); }
  }
  onCastDenied(m) {
    if (m.why === 'energia') { const p = this.player; p.energy = Math.min(p.energy, m.energy ?? 0); this.cooldowns[m.skill] = 0; this.game.ui.notEnough('energia'); return; }
    this.cooldowns[m.skill] = Math.max(this.cooldowns[m.skill] || 0, m.left || 0.5); this.game.ui.toast(`${SKILLS[m.skill]?.name || ''}: recarregando`);
  }
  // 4.0: correção de vida/energia vinda do servidor (livro-caixa autoritativo, server/vitals.js)
  onVitalsFix(m) {
    const p = this.player, fx = this.game.effects;
    if (m.en != null) p.energy = Math.min(p.energy, m.en);
    if (m.hp != null && !p.dead) {
      if (m.dmg) { fx.text(p.pos, '-' + m.dmg, 'pdmg'); this.game.ui.flashDamage(); }
      p.hp = Math.min(p.hp, m.hp);
      if (m.dead || p.hp <= 0) { p.hp = 0; p.dead = true; p.action = null; this.game.onPlayerDeath(); }
    }
  }
  // 4.0: online, cada golpe recebido é informado ao servidor (inclusive os anulados por esquiva/bloqueio/escudo)
  reportHurt(opts, d) { const net = this.game.net; if (net?.isShared() && opts?.attacker?.id) net.send({ t: 'hurt', e: opts.attacker.id, d: Math.round(d), b: this.player.blocking ? 1 : 0 }); }
  // Esquiva/bloqueio perfeitos: offline conta direto; online o servidor confirma pelo registro de ataques
  claimPerfect(kind) {
    const g = this.game, st = this.stats, p = this.player;
    if (g.net?.isShared()) { g.net.send({ t: 'perfect', k: kind }); return; }
    g.eco.local('stat', { key: kind === 'block' ? 'perfectBlock' : 'perfectDodge' }, { quiet: true });
    if (kind === 'dodge' && st.traits?.has('sombra')) this.onPerfect({ sombra: true });
    if (kind === 'block' && st.traits?.has('baluarte')) this.onPerfect({ heal: Math.round(st.maxHp * 0.06) });
    this.applyGearTrigger(gearTrigger(st, kind === 'block' ? 'onBlock' : 'onDodge'));
  }

  // ---------------- CAJADO / PROJÉTEIS ----------------
  spawnProjectile(o) {
    const size = o.size || 1, col = o.color ?? 0x7ad7ff;
    let mesh, orient = false;
    if (o.kind === 'arrow') { mesh = new THREE.Mesh(this.arrowGeo, mat(0xd9c7a0)); orient = true; }
    else if (o.kind === 'rock') { mesh = new THREE.Mesh(this.rockGeo, mat(0x6e6a66)); mesh.castShadow = true; }
    else if (o.shape) mesh = this.projMesh(o.shape, col, size, o), orient = !['void', 'seed', 'missile', 'img', 'wisp', 'bubble', 'bomb', 'rock', 'note', 'star', 'chakram', 'sand', 'ghost', 'mirror'].includes(o.shape);
    else { mesh = new THREE.Mesh(this.orbGeo, glowMat(col, 1.4)); mesh.scale.setScalar(size); }
    mesh.position.copy(o.pos);
    if (orient) mesh.lookAt(o.pos.clone().add(o.vel));
    this.game.scene.add(mesh);
    const pr = { life: o.life ?? 1.3, radius: 0.45 * size * (o.shape === 'wave' ? 2.2 : 1), gravity: 0, hitSet: new Set(), ...o, orient, mesh };
    if (o.ev && o.ctx?.actor && !o.delayStart && o.owner === 'player') pr._start = o.ctx.actor.pos.clone().setY(o.pos.y); // 4.5: à queima-roupa
    this.projectiles.push(pr);
    return pr;
  }
  // Formas dos projéteis das armas (lâminas, cristais, ondas cortantes...)
  projMesh(shape, col, size, o) {
    let m;
    if (shape === 'wave') {
      const g = new THREE.RingGeometry(1.0 * size, 1.35 * size, 18, 1, -1.1, 2.2);
      m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      const holder = new THREE.Group(); m.rotation.set(0, 0, Math.PI / 2 + (o.tilt || 0)); m.position.z = -0.6 * size; if (o.rev) m.scale.x = -1; holder.add(m); return holder;
    }
    if (shape === 'shard' || shape === 'comet') { m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2 * size), glowMat(col, 1.6)); m.scale.set(0.6, 0.6, 2.6); const h = new THREE.Group(); h.add(m); return h; }
    if (shape === 'blade') { const h = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 1.1), glowMat(col, 1.5)); h.add(b); const gd = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.06), glowMat(col, 1)); gd.position.z = -0.45; h.add(gd); return h; }
    if (shape === 'knife') { const h = new THREE.Group(); const b = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 4).rotateX(Math.PI / 2), mat(col, { emissive: col, emissiveIntensity: 0.4 })); h.add(b); return h; }
    if (shape === 'void') { const h = new THREE.Group(); h.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 * size, 1), new THREE.MeshBasicMaterial({ color: 0x0a0414 }))); const r = new THREE.Mesh(new THREE.TorusGeometry(0.42 * size, 0.05, 4, 16), glowMat(col, 1.8)); h.add(r); h.userData.ring = r; return h; }
    if (shape === 'img') { const h = new THREE.Group(); h.add(imgSprite(o.ctx?.tex, 1.3 * size)); return h; }
    if (shape === 'seed') { m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 * size, 0), glowMat(col, 1.3)); m.scale.set(0.8, 1.2, 0.8); return m; }
    const a8 = projMesh8(shape, col, size); if (a8) return a8; // 4.5: flechas, cartas, notas, bolhas, bombas...
    m = new THREE.Mesh(this.orbGeo, glowMat(col, 1.6)); m.scale.setScalar(size * 0.7); return m;
  }
  // 4.9: flechas e virotes ficam cravados no chão ou na criatura por alguns segundos
  stickArrow(pr, groundY) {
    const m = pr.mesh, e = pr.stuckIn;
    if (e && e.alive && e.root && e.root.parent) { m.translateZ(0.18); e.root.attach(m); }
    else if (groundY != null && m.position.y < groundY + 0.4) { m.position.y = groundY + 0.05; m.translateZ(0.12); }
    else return false;
    (this.stuck ||= []).push({ m, t: 4, k: m.scale.x }); this.stuckN = (this.stuckN || 0) + 1;
    if (this.stuck.length > 40) { const o = this.stuck.shift(); o.m.parent?.remove(o.m); }
    return true;
  }
  updateStuck(dt) {
    if (!this.stuck?.length) return;
    for (let i = this.stuck.length - 1; i >= 0; i--) {
      const s = this.stuck[i]; s.t -= dt;
      if (s.t <= 0 || !s.m.parent) { s.m.parent?.remove(s.m); this.stuck.splice(i, 1); }
      else if (s.t < 0.4) s.m.scale.setScalar(s.k * Math.max(0.01, s.t / 0.4));
    }
  }
  updateProjectiles(dt) {
    const world = this.game.world, p = this.player;
    this.updateStuck(dt);
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      if (pr.delayStart > 0) { pr.delayStart -= dt; pr.mesh.position.y += dt * 0.6; continue; } // espadas espectrais pairam antes de partir
      pr.life -= dt;
      if (pr.homing && pr.homing.alive) {
        const tp = pr.homing.pos.clone(); tp.y += pr.homing.height * 0.5;
        const want = tp.sub(pr.mesh.position).normalize().multiplyScalar(pr.vel.length());
        pr.vel.lerp(want, Math.min(1, dt * (pr.turn || 5)));
      }
      pr.vel.y -= pr.gravity * dt;
      pr._lp = pr._start || pr.mesh.position.clone(); pr._start = null;
      pr.mesh.position.addScaledVector(pr.vel, dt);
      const pos = pr.mesh.position;
      if (pr.orient) { pr.mesh.lookAt(pos.clone().add(pr.vel)); if (pr.shape === 'blade' || pr.shape === 'knife') pr.mesh.rotateZ(this.game.time * 20); }
      else if (!pr.noSpin && !pr.mesh.userData.bob && !pr.mesh.userData.spinY && !pr.mesh.userData.spinZ) pr.mesh.rotation.x += dt * 6;
      if (pr.mesh.userData.ring) pr.mesh.userData.ring.rotation.y += dt * 8;
      { const ud = pr.mesh.userData; const k = pr.orient ? this.game.time : dt; if (ud.spinY) pr.mesh.rotateY(k * ud.spinY); if (ud.spinZ) pr.mesh.rotateZ(k * ud.spinZ); if (ud.bob) pr.mesh.position.y += Math.sin(this.game.time * 9 + (pr.size || 1)) * dt * 0.8; if (ud.fuse && Math.random() < 0.5) this.game.effects.burst(pos, 0xffb347, 1, 1.5, 0.2, 1); } // 4.5
      if ((pr.owner === 'player' || pr.ev) && Math.random() < (pr.shape === 'comet' ? 1 : 0.7)) this.game.effects.trail(pos, pr.color ?? 0x7ad7ff, (pr.shape === 'comet' ? 0.6 : 0.28) * (pr.size || 1));
      let dead = pr.life <= 0;
      if (pr.owner === 'player' && pr.ev?.ink && this.inkCheckPlayers(pr)) dead = true;
      const ground = world.getHeight(pos.x, pos.z);
      // a Tinta Branca rola por cima do relevo (um morrinho entre você e o alvo não "come" o arremesso)
      if (pr.ev?.ink && pos.y < ground + 0.6) { pos.y = ground + 0.6; if (pr.vel.y < 0) pr.vel.y = 0; }
      else if (pos.y < ground + 0.1) dead = true;
      if (pr.owner === 'player') {
        for (const e of this.game.enemies.list) {
          if (!e.alive || pr.hitSet.has(e)) continue;
          const ey = e.pos.y + e.height * 0.5;
          // 4.5: teste pelo caminho percorrido no quadro (projéteis rápidos não atravessam o alvo; à queima-roupa também acerta)
          let hx = pos.x, hz = pos.z, hy = pos.y;
          if (pr.ev && pr._lp) { const sx = pos.x - pr._lp.x, sz = pos.z - pr._lp.z, L2 = sx * sx + sz * sz; if (L2 > 1e-6) { const k = Math.max(0, Math.min(1, ((e.pos.x - pr._lp.x) * sx + (e.pos.z - pr._lp.z) * sz) / L2)); hx = pr._lp.x + sx * k; hz = pr._lp.z + sz * k; hy = pr._lp.y + (pos.y - pr._lp.y) * k; } }
          if (Math.hypot(e.pos.x - hx, e.pos.z - hz) < e.radius + pr.radius && Math.abs(ey - hy) < e.height * 0.6 + pr.radius) {
            pr.hitSet.add(e); pr.stuckIn ||= e;
            if (!pr.aoe) {
              if (pr.ev) this.wHit(pr.ctx, e, pr.src, pr.ev, { knock: pr.knock || 1, from: pos, color: pr.color });
              else this.hitEnemy(e, pr.dmg, { knock: pr.knock || 1, dir: [pr.vel.x / 26, pr.vel.z / 26], color: pr.color, weaponHit: pr.weaponHit, src: pr.srcFor ? pr.srcFor(e) : pr.src });
            }
            // semente saltitante: procura o próximo inimigo
            if (pr.bounce > 0) {
              let nx = null, nd = 9;
              for (const e2 of this.game.enemies.list) { if (!e2.alive || pr.hitSet.has(e2)) continue; const d = Math.hypot(e2.pos.x - pos.x, e2.pos.z - pos.z); if (d < nd) { nd = d; nx = e2; } }
              if (nx) { pr.bounce--; pr.homing = nx; pr.turn = 12; pr.life = Math.max(pr.life, 0.9); this.game.effects.burst(pos, pr.color, 8, 3, 0.25); break; }
            }
            if (!pr.pierce) { dead = true; break; }
          }
        }
      } else if (pr.owner === 'enemy' && !p.dead) {
        const py = p.pos.y + 1.0;
        if (Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) < 0.6 + pr.radius && Math.abs(py - pos.y) < 1.2 + pr.radius) {
          if (!pr.aoe) { this.damagePlayer(pr.dmg, pos, { attacker: pr.attacker, projectile: true, slow: pr.slow }); dead = true; }
          else dead = true;
        }
      }
      if (pr.shape === 'wave' && pr.mesh.children[0]) pr.mesh.children[0].material.opacity = Math.min(0.9, pr.life * 4);
      if (dead) {
        if (pr.aoe) this.explode(pr);
        else if (pr.endAoe) this.explode({ ...pr, aoe: pr.endAoe, knock: 3 });
        else if (pr.owner === 'player' || pr.ev) this.game.effects.burst(pos, pr.color ?? 0x7ad7ff, 8, 3, 0.25);
        if ((pr.shape === 'arrow' || pr.shape === 'bolt') && !pr.aoe && !pr.endAoe && !pr.pierce && pr.life > 0 && this.stickArrow(pr, ground)) { this.projectiles.splice(i, 1); continue; }
        this.game.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }
  explode(pr) {
    const pos = pr.mesh.position;
    this.game.effects.burst(pos, pr.color ?? 0xff8a3d, 30, 7, 0.45);
    this.game.effects.ring({ x: pos.x, y: this.game.world.getHeight(pos.x, pos.z), z: pos.z }, pr.color ?? 0xff8a3d, pr.aoe, 0.4);
    this.game.audio.play('explosion');
    if (pr.owner === 'player') {
      for (const e of this.game.enemies.list) {
        if (!e.alive) continue;
        const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z);
        if (d >= pr.aoe + e.radius) continue;
        if (pr.ev) this.wHit(pr.ctx, e, pr.src, pr.ev, { knock: pr.knock || 3, from: pos, color: pr.color, aoe3: !pr.hitSet.has(e) });
        else this.hitEnemy(e, 0, { knock: pr.knock || 3, dir: [(e.pos.x - pos.x) / (d || 1), (e.pos.z - pos.z) / (d || 1)], color: pr.color, src: pr.src, aoe3: !pr.hitSet.has(e) });
      }
      this.game.camera.shake(0.12);
    } else if (pr.owner === 'enemy') {
      const p = this.player;
      if (Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) < pr.aoe + 0.5 && p.pos.y - pos.y < 2.5) this.damagePlayer(pr.dmg, pos, { attacker: pr.attacker, aoe: true, slow: pr.slow });
      if (Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) < 20) this.game.camera.shake(0.2);
    }
  }

  // ---------------- HABILIDADES ----------------
  castSkill(slot) {
    const prog = this.game.progression, p = this.player;
    const id = this.effBar()[slot];
    if (BRUSH_SKILLS[id]) return this.castBrush(id);
    if (!id) { this.game.ui.toast('Nenhuma habilidade neste espaço. Abra Habilidades (K).'); return; }
    const sk = SKILLS[id], rank = prog.skills[id] || 0;
    if (!rank) return;
    if (p.dead || p.dodge || p.swimming || p.action || p.gatherT > 0) return;
    if (this.cooldowns[id] > 0) { this.game.ui.toast(`${sk.name}: recarregando`); return; }
    if (sk.spec && !prog.spec[sk.spec]) { this.game.ui.toast('Requer a especialização correspondente.', 'red'); return; }
    const cost = Math.round(sk.cost * (this.stats.costMult || 1));
    if (p.energy < cost) { this.game.ui.notEnough('energia'); return; }
    p.energy -= cost;
    this.cooldowns[id] = sk.cd;
    if (p.mountId) p.setMount(null);
    if (this.game.net?.isShared()) this.game.net.send({ t: 'cast', skill: id }); // o servidor abre a janela de acertos desta habilidade
    const SRC = (n = 0) => ({ k: 'skill', id, n });
    this.lastAttackTime = this.game.time;
    const st = this.stats, rm = 1 + 0.3 * (rank - 1), fx = this.game.effects;
    const a = { kind: 'skill', t: 0, dur: 0.6, speed: 1, events: [] };
    this.game.ui.log(`Habilidade: ${sk.name}`);
    switch (id) {
      case 'investida': {
        this.autoTarget(10, 1.2);
        Object.assign(a, { anim: 'dash', dur: 0.42, lunge: 17, lungeFrom: 0.05, lungeTo: 0.85 });
        p.iframe = 0.35;
        const hitSet = new Set();
        a.onUpdate = () => {
          for (const e of this.game.enemies.list) if (e.alive && !hitSet.has(e) && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 1.6 + e.radius) {
            hitSet.add(e); this.hitEnemy(e, 0, { knock: 5, dir: [Math.sin(p.facing), Math.cos(p.facing)], src: SRC() }); this.game.hitStop = 0.05;
          }
          if (Math.random() < 0.8) fx.trail(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xbfe6ff, 0.5);
        };
        this.game.audio.play('dash');
        break;
      }
      case 'giro':
        Object.assign(a, { anim: 'spin', dur: 0.62, windup: 0.12 });
        for (const at of [0.3, 0.55]) a.events.push({ at, fn: () => { fx.ring(p.pos, 0xffffff, 4.2, 0.3, 1.0); this.game.audio.play('swingHeavy'); this.meleeHit(4.2, 7, 0, { knock: 3, src: SRC() }); } });
        break;
      case 'bola_fogo':
        Object.assign(a, { anim: 'cast', dur: 0.5 });
        a.events.push({ at: 0.42, fn: () => {
          const tgt = this.autoTarget(26, 0.8);
          const origin = p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing) * 0.9, 1.5, Math.cos(p.facing) * 0.9));
          const dir = new THREE.Vector3(Math.sin(p.facing), 0, Math.cos(p.facing));
          if (tgt) { const tp = tgt.pos.clone(); tp.y += tgt.height * 0.5; dir.copy(tp.sub(origin)).normalize(); }
          this.spawnProjectile({ pos: origin, vel: dir.multiplyScalar(22), owner: 'player', src: SRC(), color: 0xff7a2a, size: 1.8, aoe: 3.4, knock: 4, homing: tgt });
          this.game.audio.play('fire');
        } });
        break;
      case 'laminas':
        Object.assign(a, { anim: 'throw', dur: 0.45 });
        a.events.push({ at: 0.45, fn: () => {
          const tgt = this.autoTarget(22, 0.9);
          const origin = p.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
          for (const off of [-0.14, 0, 0.14]) {
            const ang = p.facing + off;
            const pr = this.spawnProjectile({ pos: origin.clone(), vel: new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(30), owner: 'player', src: SRC(), color: 0xb8f3ff, size: 0.7, pierce: true, life: 0.8, homing: off === 0 ? tgt : null });
            pr.mesh.scale.set(0.35, 0.35, 1.8);
          }
          this.game.audio.play('throw');
        } });
        break;
      case 'cura':
        Object.assign(a, { anim: 'heal', dur: 0.7 });
        a.events.push({ at: 0.5, fn: () => {
          const amt = Math.round((30 + st.attrs.esp * 5) * (1 + 0.35 * (rank - 1)) * st.healMult);
          p.hp = Math.min(st.maxHp, p.hp + amt);
          fx.beam(p.pos, 0x7dff9a, 1.0, 1.1); fx.burst(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0x7dff9a, 24, 3, 0.4, -2);
          fx.text(p.pos, '+' + amt, 'heal'); this.game.audio.play('heal');
        } });
        break;
      case 'furia':
        Object.assign(a, { anim: 'shout', dur: 0.6 });
        a.events.push({ at: 0.35, fn: () => {
          p.buffs.furia = 8 + rank; p.furiaMult = 1.25 + 0.05 * rank;
          fx.ring(p.pos, 0xff4d3d, 5, 0.5, 0.2); fx.burst(p.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xff4d3d, 26, 5, 0.4);
          this.game.audio.play('shout'); this.game.camera.shake(0.15);
        } });
        break;
      case 'terremoto':
        Object.assign(a, { anim: 'slam', dur: 0.85, windup: 0.45, strike: 0.62 });
        a.events.push({ at: 0.6, fn: () => {
          const c = p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing) * 1.6, 0, Math.cos(p.facing) * 1.6));
          fx.ring(c, 0xffb347, 6, 0.5); fx.ring(c, 0xffffff, 4, 0.35);
          for (let i = 0; i < 18; i++) fx.dust({ x: c.x + rand(-3, 3), y: c.y, z: c.z + rand(-3, 3) });
          fx.burst(c, 0xc9a26b, 26, 7, 0.45, 14);
          this.game.audio.play('slam'); this.game.camera.shake(0.4); this.game.hitStop = 0.08;
          for (const e of this.game.enemies.list) {
            if (!e.alive) continue;
            const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z);
            if (d < 5.5 + e.radius) this.hitEnemy(e, 0, { knock: 4, src: SRC(), heavy: true, dir: [(e.pos.x - c.x) / (d || 1), (e.pos.z - c.z) / (d || 1)] });
          }
        } });
        break;
      case 'nova_gelo':
        Object.assign(a, { anim: 'bigcast', dur: 0.6 });
        a.events.push({ at: 0.45, fn: () => {
          fx.ring(p.pos, 0x8fe8ff, 7, 0.6); fx.ring(p.pos, 0xffffff, 5, 0.4);
          fx.burst(p.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0x8fe8ff, 40, 9, 0.4, 2);
          this.game.audio.play('ice'); this.game.camera.shake(0.15);
          for (const e of this.game.enemies.list) {
            if (!e.alive) continue;
            const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
            if (d < 6.5 + e.radius) this.hitEnemy(e, 0, { knock: 2, color: 0x8fe8ff, src: SRC(), dir: [(e.pos.x - p.pos.x) / (d || 1), (e.pos.z - p.pos.z) / (d || 1)] });
          }
        } });
        break;
      // ---------------- HABILIDADES DA ATUALIZAÇÃO 2.0 ----------------
      case 'corte_cruzado':
        this.autoTarget(6, 1.6);
        Object.assign(a, { anim: 'slashR', dur: 0.62, windup: 0.15, strike: 0.4, lunge: 4 });
        a.events.push({ at: 0.3, fn: () => { fx.slash(p.pos, p.facing, 0xff8a8a, 3.3, 2.4, 0.8); this.game.audio.play('swing'); this.meleeHit(3.3 * (st.reach || 1), 2.4, 0, { knock: 1.5, src: SRC(0) }); } });
        a.events.push({ at: 0.55, fn: () => { a.anim = 'slashL'; fx.slash(p.pos, p.facing, 0xff4d4d, 3.3, 2.4, -0.8, true); this.game.audio.play('swingHeavy'); this.meleeHit(3.3 * (st.reach || 1), 2.4, 0, { knock: 2, src: SRC(1) }); } });
        break;
      case 'avanco_perfurante': {
        this.autoTarget(12, 1.0);
        Object.assign(a, { anim: 'thrust', dur: 0.5, lunge: 24, lungeFrom: 0.1, lungeTo: 0.75, windup: 0.1, strike: 0.3 });
        p.iframe = 0.3; const hit = new Set();
        a.onUpdate = () => {
          for (const e of this.game.enemies.list) if (e.alive && !hit.has(e) && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 1.8 + e.radius) { hit.add(e); this.hitEnemy(e, 0, { knock: 3, src: SRC(), dir: [Math.sin(p.facing), Math.cos(p.facing)] }); }
          if (Math.random() < 0.9) fx.trail(p.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xffd36b, 0.5);
        };
        this.game.audio.play('dash');
        break;
      }
      case 'quebra_defesa':
        this.autoTarget(6, 1.4);
        Object.assign(a, { anim: 'overhead', dur: 0.75, windup: 0.4, strike: 0.58, lunge: 3 });
        a.events.push({ at: 0.56, fn: () => {
          fx.slash(p.pos, p.facing, 0xc06bff, 3.4, 1.6, 1.3); fx.ring(p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing) * 2, 0, Math.cos(p.facing) * 2)), 0xc06bff, 2.8, 0.4);
          this.game.audio.play('slam'); this.game.camera.shake(0.2);
          if (this.meleeHit(3.4 * (st.reach || 1), 1.6, 0, { knock: 3, heavy: true, src: SRC() })) fx.text(p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing) * 2, 1, Math.cos(p.facing) * 2)), 'Guarda quebrada!', 'perfect');
        } });
        break;
      case 'danca_laminas':
        Object.assign(a, { anim: 'spin', dur: 1.35, windup: 0.05, lock: false });
        for (let i = 0; i < 6; i++) a.events.push({ at: 0.1 + i * 0.15, fn: () => { fx.ring(p.pos, i % 2 ? 0xffffff : 0xffb8d0, 3.8, 0.25, 1.0); this.game.audio.play('swing'); this.meleeHit(3.8 * (st.reach || 1), 7, 0, { knock: 1, src: SRC() }); } });
        break;
      case 'lanca_gelo':
        Object.assign(a, { anim: 'cast', dur: 0.48 });
        a.events.push({ at: 0.42, fn: () => {
          const tgt = this.autoTarget(28, 0.7);
          const origin = p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing) * 0.9, 1.5, Math.cos(p.facing) * 0.9));
          const dir = new THREE.Vector3(Math.sin(p.facing), 0, Math.cos(p.facing));
          if (tgt) { const tp = tgt.pos.clone(); tp.y += tgt.height * 0.5; dir.copy(tp.sub(origin)).normalize(); }
          const pr = this.spawnProjectile({ pos: origin, vel: dir.multiplyScalar(34), owner: 'player', src: SRC(), color: 0x9fe8ff, size: 0.9, pierce: true, life: 1.0 });
          pr.mesh.scale.set(0.5, 0.5, 3.2); pr.mesh.lookAt(pr.mesh.position.clone().add(pr.vel)); pr.noSpin = true;
          this.game.audio.play('ice');
        } });
        break;
      case 'raio_arcano':
        Object.assign(a, { anim: 'cast', dur: 0.45 });
        a.events.push({ at: 0.38, fn: () => {
          const first = this.autoTarget(24, 0.9); if (!first) { this.game.ui.toast('Nenhum alvo ao alcance'); return; }
          const hit = new Set([first]); let prev = p.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), cur = first;
          for (let k = 0; k < 3 && cur; k++) {
            const to = cur.pos.clone(); to.y += cur.height * 0.5;
            this.bolt(prev, to, 0xd0b0ff); this.bolt(prev.clone().add(new THREE.Vector3(0, 0.15, 0)), to, 0xffffff);
            this.hitEnemy(cur, 0, { color: 0xd0b0ff, knock: 0.5, src: SRC(k) });
            prev = to; const nx = this.nearestEnemies(cur.pos, 9, 1, hit)[0]; if (nx) hit.add(nx); cur = nx;
          }
          this.game.audio.play('magic');
        } });
        break;
      case 'chuva_meteoros':
        Object.assign(a, { anim: 'bigcast', dur: 0.85 });
        a.events.push({ at: 0.55, fn: () => {
          const tgt = this.autoTarget(26, 0.9);
          const c = tgt ? tgt.pos.clone() : p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing) * 9, 0, Math.cos(p.facing) * 9));
          const n = 5 + rank * 2;
          for (let i = 0; i < n; i++) {
            const x = c.x + rand(-4.5, 4.5), z = c.z + rand(-4.5, 4.5), y = this.game.world.getHeight(x, z), delay = 0.2 + i * 0.16;
            fx.telegraph(new THREE.Vector3(x, y, z), 2.6, delay + 0.7, 0xff7a2a);
            this.later(delay, () => this.spawnProjectile({ pos: new THREE.Vector3(x, y + 18, z), vel: new THREE.Vector3(0, -26, 0), owner: 'player', src: SRC(), color: 0xff7a2a, size: 1.6, aoe: 2.8, knock: 3, life: 1.5 }));
          }
          this.game.audio.play('fire');
        } });
        break;
      case 'escudo_magico':
        Object.assign(a, { anim: 'heal', dur: 0.55 });
        a.events.push({ at: 0.4, fn: () => { p.shield = Math.round((40 + st.attrs.int * 4 + st.attrs.esp * 3) * rm); p.buffs.escudo = 10; fx.ring(p.pos, 0x8fd8ff, 2.2, 0.5, 1); fx.burst(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0x8fd8ff, 24, 3); this.game.audio.play('magic'); this.game.ui.toast(`Escudo Mágico: absorve ${p.shield} de dano`); } });
        break;
      case 'cura_area':
        Object.assign(a, { anim: 'heal', dur: 0.7 });
        a.events.push({ at: 0.5, fn: () => {
          const amt = Math.round((24 + st.attrs.esp * 4.2) * (1 + 0.3 * (rank - 1)) * st.healMult);
          p.hp = Math.min(st.maxHp, p.hp + amt); fx.text(p.pos, '+' + amt, 'heal');
          fx.ring(p.pos, 0x7dff9a, 10, 0.7, 0.2); fx.burst(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0x7dff9a, 30, 5, 0.4, -2); this.game.audio.play('heal');
          this.game.net?.sendSupport('cura', amt);
        } });
        break;
      case 'protecao_espiritual':
        Object.assign(a, { anim: 'shout', dur: 0.6 });
        a.events.push({ at: 0.35, fn: () => { const b = { name: 'Proteção Espiritual', dr: 0.15 + 0.05 * rank }; p.addBuff('protecao', 12, b); fx.ring(p.pos, 0xfff0a0, 10, 0.6, 0.2); fx.beam(p.pos, 0xfff0a0, 0.8, 1.2); this.game.audio.play('learn'); this.game.net?.sendSupport('protecao', rank); } });
        break;
      case 'bencao_velocidade':
        Object.assign(a, { anim: 'shout', dur: 0.55 });
        a.events.push({ at: 0.35, fn: () => { p.addBuff('bencao', 10, { name: 'Bênção de Velocidade', speed: 0.15 + 0.05 * rank, atkSpeed: 0.15 + 0.05 * rank }); fx.ring(p.pos, 0x9bffd8, 10, 0.6, 0.2); fx.burst(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0x9bffd8, 26, 4); this.game.audio.play('dash'); this.game.net?.sendSupport('bencao', rank); } });
        break;
      case 'passo_fantasma': {
        Object.assign(a, { anim: 'dash', dur: 0.25 });
        const dist = 6 + rank * 1.5, from = p.pos.clone();
        let tx = p.pos.x, tz = p.pos.z;
        for (let k = 1; k <= 12; k++) { const x = from.x + Math.sin(p.facing) * dist * k / 12, z = from.z + Math.cos(p.facing) * dist * k / 12; const test = new THREE.Vector3(x, 0, z); if (this.game.world.col.resolve(test, 0.4, from.y + 0.5)) break; if (Math.abs(this.game.world.groundHeight(x, z) - from.y) > 3) break; tx = x; tz = z; }
        p.pos.x = tx; p.pos.z = tz; p.pos.y = this.game.world.groundHeight(tx, tz, from.y + 2); p.iframe = 0.45;
        fx.burst(from.clone().add(new THREE.Vector3(0, 1, 0)), 0xb8a8ff, 20, 3); fx.burst(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xb8a8ff, 20, 3);
        this.bolt(from.clone().add(new THREE.Vector3(0, 1, 0)), p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xb8a8ff);
        this.game.audio.play('dodge');
        break;
      }
      // ---------------- HABILIDADES DE ESPECIALIZAÇÃO (3.0) ----------------
      case 'golpe_tempestade':
        this.autoTarget(8, 1.4);
        Object.assign(a, { anim: 'slam', dur: 0.8, windup: 0.4, strike: 0.6, lunge: 9, lungeFrom: 0.15, lungeTo: 0.5 });
        a.events.push({ at: 0.58, fn: () => {
          const c = p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing) * 1.4, 0, Math.cos(p.facing) * 1.4));
          fx.ring(c, 0x9fd0ff, 5, 0.45); fx.ring(c, 0xffffff, 3.2, 0.3); fx.burst(c.clone().setY(c.y + 0.5), 0x9fd0ff, 30, 8, 0.4, 10);
          this.bolt(c.clone().setY(c.y + 9), c.clone().setY(c.y + 0.2), 0xbfe6ff);
          this.game.audio.play('slam'); this.game.camera.shake(0.35); this.game.hitStop = 0.08;
          for (const e of this.game.enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z); if (d < 4.5 + e.radius) this.hitEnemy(e, 0, { knock: 5, heavy: true, src: SRC(), dir: [(e.pos.x - c.x) / (d || 1), (e.pos.z - c.z) / (d || 1)] }); }
        } });
        break;
      case 'prisao_arcana':
        Object.assign(a, { anim: 'bigcast', dur: 0.65 });
        a.events.push({ at: 0.5, fn: () => {
          const tgt = this.autoTarget(22, 1.0);
          const c = tgt ? tgt.pos.clone() : p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing) * 7, 0, Math.cos(p.facing) * 7));
          fx.ring(c, 0xc8a8ff, 4.5, 0.8, 0.3); fx.ring(c, 0x9fe8ff, 3, 0.6, 0.3); fx.burst(c.clone().setY(c.y + 1), 0xc8a8ff, 30, 4, 0.4, -1);
          this.game.audio.play('ice');
          for (const e of this.game.enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z); if (d < 4.5 + e.radius) this.hitEnemy(e, 0, { knock: 0, color: 0xc8a8ff, src: SRC() }); }
        } });
        break;
      case 'santuario':
        Object.assign(a, { anim: 'heal', dur: 0.75 });
        a.events.push({ at: 0.5, fn: () => {
          const r = rank, ticks = 8, per = Math.round((8 + st.attrs.esp * 1.4) * (1 + 0.3 * (r - 1)) * st.healMult * (st.supportMult || 1));
          const c = p.pos.clone();
          p.addBuff('santuario', 8, { name: 'Santuário', dr: 0.2 });
          fx.ring(c, 0xfff0a0, 6, 1.2, 0.15); fx.beam(c, 0xfff0a0, 1.2, 1.6);
          for (let k = 1; k <= ticks; k++) this.later(k, () => { if (Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 6 && !p.dead) { p.hp = Math.min(st.maxHp, p.hp + per); fx.text(p.pos, '+' + per, 'heal'); } fx.ring(c, 0xfff0a0, 6, 0.4, 0.15); });
          this.game.audio.play('heal');
          this.game.net?.sendSupport('santuario', per * ticks);
        } });
        break;
    }
    a.skill = id;
    p.action = a;
  }

  // Dano de ambiente (lava, armadilhas): ignora bloqueio, respeita esquiva.
  envDamage(amount, msg) {
    const p = this.player; if (p.dead || p.iframe > 0) return;
    const dmg = Math.max(1, Math.round(amount));
    p.hp -= dmg; p.lastHitTime = this.game.time;
    this.game.effects.text(p.pos, '-' + dmg, 'pdmg'); this.game.ui.flashDamage(); this.game.audio.play('hurt');
    if (msg && this.game.time - (this._envMsg || -9) > 3) { this._envMsg = this.game.time; this.game.ui.toast(msg, 'red'); }
    if (p.hp <= 0) { p.hp = 0; p.dead = true; p.action = null; this.game.onPlayerDeath(); }
  }
  // Ações com atraso (meteoros etc.)
  later(t, fn) { (this.delayed ||= []).push({ t, fn }); }
  // Troca de região: descarta projéteis, raios e ações pendentes da região anterior.
  clearRegion() {
    for (const pr of this.projectiles) this.game.scene.remove(pr.mesh);
    this.projectiles = [];
    for (const s of this.stuck || []) s.m.parent?.remove(s.m);
    this.stuck = [];
    for (const b of this.bolts || []) { this.game.scene.remove(b.mesh); b.mesh.geometry.dispose(); }
    this.bolts = []; this.delayed = [];
    this.clearWeaponFx();
    this.cancelCharge();
  }
  updateDelayed(dt) {
    if (this.delayed) for (let i = this.delayed.length - 1; i >= 0; i--) { const d = this.delayed[i]; d.t -= dt; if (d.t <= 0) { this.delayed.splice(i, 1); d.fn(); } }
    // raios (linhas de luz)
    if (this.bolts) for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.life -= dt; b.mesh.material.opacity = Math.max(0, b.life / 0.3); if (b.life <= 0) { this.game.scene.remove(b.mesh); b.mesh.geometry.dispose(); this.bolts.splice(i, 1); } }
    // bolha do Escudo Mágico
    const p = this.player;
    if (p.shield > 0 && p.buffs.escudo) {
      if (!this.bubble) { this.bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.22, depthWrite: false })); this.game.scene.add(this.bubble); }
      this.bubble.visible = true; this.bubble.position.set(p.pos.x, p.pos.y + 1, p.pos.z); this.bubble.rotation.y += dt;
    } else if (this.bubble) this.bubble.visible = false;
  }
  bolt(a, b, color = 0xc8a8ff) {
    const len = a.distanceTo(b), g = new THREE.BoxGeometry(0.12, 0.12, len);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false }));
    m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b);
    this.game.scene.add(m); (this.bolts ||= []).push({ mesh: m, life: 0.3 });
  }
  nearestEnemies(pos, maxD, n, exclude = new Set()) {
    return this.game.enemies.list.filter((e) => e.alive && !e.dormant && !exclude.has(e) && Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) < maxD)
      .sort((a, b) => Math.hypot(a.pos.x - pos.x, a.pos.z - pos.z) - Math.hypot(b.pos.x - pos.x, b.pos.z - pos.z)).slice(0, n);
  }

  // ---------------- DANO NO JOGADOR ----------------
  damagePlayer(amount, srcPos, opts = {}) {
    const p = this.player, st = this.stats, now = this.game.time, fx = this.game.effects;
    if (p.dead) return;
    if (this.game.sandbox?.active && this.game.sandbox.flags.god) { fx.text(p.pos, 'Imortal', 'miss'); return; }
    this.reportHurt(opts, 0);
    if (p.iframe > 0) { fx.text(p.pos, 'Esquiva!', 'miss'); if (p.dodge && !p.dodge.claimed) { p.dodge.claimed = true; fx.text(p.pos, 'Esquiva perfeita!', 'perfect'); this.claimPerfect('dodge'); } return; }
    if (p.mountId) p.setMount(null);
    let dmg = amount;
    if (p.blocking && srcPos && !opts.aoe) {
      const ang = Math.atan2(srcPos.x - p.pos.x, srcPos.z - p.pos.z);
      if (Math.abs(angleDiff(p.facing, ang)) < 1.8) {
        if (now - p.blockStart < (st.perfectWindow || 0.28)) {
          fx.text(p.pos, 'Bloqueio perfeito!', 'perfect'); this.game.audio.play('parry'); this.claimPerfect('block');
          p.energy = Math.min(st.maxEnergy, p.energy + 10);
          if (opts.attacker && opts.attacker.stagger) opts.attacker.stagger(1.2);
          fx.burst(p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing), 1.2, Math.cos(p.facing))), 0xffe08a, 16, 5, 0.3);
          this.game.hitStop = 0.08;
          return;
        }
        if (p.energy >= 8) { p.energy -= 8; dmg *= 0.25; this.game.audio.play('block'); fx.burst(p.pos.clone().add(new THREE.Vector3(Math.sin(p.facing), 1.2, Math.cos(p.facing))), 0xffffff, 8, 3, 0.25); }
        else { dmg *= 0.7; fx.text(p.pos, 'Defesa quebrada', 'miss'); }
      }
    }
    dmg = Math.max(1, Math.round(dmg * takenMult(st, { selfHpFrac: p.hp / st.maxHp, attacker: opts.attacker?.type, elite: !!opts.attacker?.elite, gb: this.gearBuff() })));
    if (p.shield > 0) { const ab = Math.min(p.shield, dmg); p.shield -= ab; dmg -= ab; fx.text(p.pos, `(${ab})`, 'miss'); if (p.shield <= 0) { delete p.buffs.escudo; } if (dmg <= 0) return; }
    if (opts.slow) p.slowT = opts.slow;
    p.hp -= dmg; p.lastHitTime = now;
    fx.text(p.pos, '-' + dmg, 'pdmg');
    this.game.ui.flashDamage();
    this.game.camera.shake(0.14);
    if (dmg > st.maxHp * 0.08 && !p.blocking) { p.hurtT = 0.3; if (p.action && p.action.kind !== 'skill') p.action = null; this.cancelCharge(); }
    this.game.audio.play('hurt');
    if (p.hp <= 0) { p.hp = 0; p.dead = true; p.action = null; this.game.onPlayerDeath(); }
  }
}
Object.assign(CombatSystem.prototype, WeaponMoves);
Object.assign(CombatSystem.prototype, SpecialMoves);
