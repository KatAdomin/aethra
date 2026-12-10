// weaponfx.js — motor dos golpes de cada arma (kits de content/kits.js).
// Instalado em CombatSystem: executa os eventos de cada golpe (cortes, ondas, campos, raios,
// espinhos, meteoros, relâmpagos, armas arremessadas, avanços) e os efeitos visuais.
//
// O dano NÃO é decidido aqui: cada acerto informa { k, i, e, s } (golpe, evento e número do golpe)
// e o valor sai de rules.computeHit — no servidor quando online. O cliente respeita o mesmo limite
// de acertos por evento que o servidor confere (evento.eh).
//
// ctx.visual = true: só os efeitos (golpes de outros jogadores vistos na tela, sem dano).
import * as THREE from './lib/three.module.min.js';
import { angleDiff, rand, disposeGeometries } from './utils.js';
import { ITEMS } from './data.js';
import { KITS, kitIdOf } from './content/kits.js';
import { glowMat, mat } from './models.js';
import { imgSprite } from './brushfx.js';
import { projMesh8 } from './models8.js';

const UP = new THREE.Vector3(0, 1, 0);
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const addMat = (color, opacity = 0.85) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
let UID = 0;
// 4.5: objetos que caem do céu (meteor fx) e objetos que giram nos campos (field fx)
const FALL8 = { bomb: 'bomb', anvil: 'anvil', anchor: 'anchor', lightspear: 'lightspear', arrows: 'arrow' };
const FIELD_ORBIT = { notes: ['note', 5, 1.1], blades: ['chakram', 3, 1.0], swarm: ['scarab', 8, 1.0] };

// 4.9: quais peças saem da mão num arremesso (somem da mão enquanto voam e voltam para ela)
function boomHands(a, ev) {
  const R = a.weaponMesh, L = a.offMesh;
  if (ev.shape === 'weight') return L ? [L] : [];
  if (ev.shape === 'boomerang' || ev.shape === 'anchor' || (ev.shape === 'axe' && ev.hide)) return R ? [R] : [];
  if (ev.shape === 'chakram' || ev.shape === 'fan') {
    if (ev.hand === 'L') return L ? [L] : [];
    if (ev.hand === 'R') return R ? [R] : [];
    return [R, L].filter(Boolean);
  }
  return [];
}
export const WeaponMoves = {
  // ------------------------------------------------------------ kit atual
  kitId() { const w = this.game.inventory.equipment.weapon; return kitIdOf(w ? ITEMS[w.id] : null); },
  kit() { return KITS[this.kitId()]; },
  weaponColor() {
    const w = this.game.inventory.equipment.weapon, t = w && ITEMS[w.id];
    return t ? (t.glowColor ?? t.color ?? 0xffffff) : 0xffffff;
  },

  // ------------------------------------------------------------ início de um golpe
  runKitMove(mv, kind, idx) {
    const p = this.player, st = this.stats;
    const speed = st.attackSpeed * (p.buffs.furia ? 1.15 : 1);
    const reachTo = Math.max(7, ...mv.fx.map((e) => (e.t === 'proj' || e.t === 'chain' ? (e.first || 22) : e.t === 'beam' || e.t === 'wave' ? (e.len || 12) : e.range && e.t !== 'melee' && e.t !== 'flurry' ? e.range : e.t === 'melee' || e.t === 'flurry' ? (e.range || 3) + 3 : 7)));
    const target = this.autoTarget(reachTo, reachTo > 10 ? 0.9 : 1.9);
    const a = { kind, anim: mv.anim, t: 0, dur: mv.dur, speed, windup: mv.windup, strike: mv.strike, lunge: mv.lunge, lungeFrom: mv.lf ?? 0.2, lungeTo: mv.lt ?? 0.55, force: mv.force, moveMul: mv.move, lift: mv.lift, turns: mv.turns, events: [], tickers: [] };
    // salto até o alvo (Salto Titânico): ajusta o avanço para cair em cima dele
    if (mv.toTarget && target && mv.lunge) {
      const d = Math.max(0, Math.hypot(target.pos.x - p.pos.x, target.pos.z - p.pos.z) - (target.radius || 0.6) - 0.8);
      a.lunge = Math.min(mv.lunge * 1.4, d / Math.max(0.05, ((a.lungeTo - a.lungeFrom) * mv.dur) / speed));
    }
    if (mv.iframe) p.iframe = Math.max(p.iframe || 0, mv.iframe);
    this.lastAttackTime = this.game.time;
    const s = ++this.swingSeq;
    const base = kind === 'combo' ? { k: 'combo', i: idx, s } : { k: 'heavy', s };
    const ctx = { actor: p, visual: false, target, kind, color: this.weaponColor(), a, swing: s, reach: st.reach || 1, startPos: p.pos.clone() };
    a.kv = [this.kitId(), kind === 'combo' ? idx : -1, target ? +target.pos.x.toFixed(1) : null, target ? +target.pos.z.toFixed(1) : null];
    this.scheduleEvents(mv, ctx, a, base);
    a.onUpdate = (act, dt) => { const pr = act.t / act.dur; for (const tk of act.tickers) if (pr >= tk.from && pr <= tk.to) tk.fn(dt, pr); };
    p.action = a;
    this.game.audio.play(mv.anim === 'cast' || mv.anim === 'bigcast' || mv.anim === 'channel' || mv.anim === 'raise' || mv.anim === 'book' ? 'magic' : (kind === 'heavy' ? 'swingHeavy' : 'swing'));
    return a;
  },
  scheduleEvents(mv, ctx, a, base) {
    mv.fx.forEach((ev, e) => {
      const src = { ...base, e };
      if (ev.t === 'flurry') {
        for (let k = 0; k < ev.n; k++) { const at = ev.at + (ev.to - ev.at) * (ev.n === 1 ? 0 : k / (ev.n - 1)); a.events.push({ at, fn: () => this.evMelee(ev, src, ctx, k) }); }
      } else if (ev.t === 'dash') {
        a.tickers.push(this.dashTicker(ev, src, ctx));
      } else if (ev.t === 'glow') {
        a.tickers.push({ from: ev.at, to: ev.to, fn: (dt) => { if (Math.random() < dt * 40) { const wp = v3(); (ctx.actor.weaponMesh || ctx.actor.model).getWorldPosition(wp); wp.y += 0.4; this.game.effects.trail(wp, ev.color, 0.45); } } });
      } else a.events.push({ at: ev.at, fn: () => this.runEvent(ev, src, ctx) });
    });
  },
  runEvent(ev, src, ctx) {
    switch (ev.t) {
      case 'melee': return this.evMelee(ev, src, ctx, 0);
      case 'proj': return this.evProj(ev, src, ctx);
      case 'wave': return this.evWave(ev, src, ctx);
      case 'nova': return this.evNova(ev, src, ctx);
      case 'field': return this.evField(ev, src, ctx);
      case 'beam': return this.evBeam(ev, src, ctx);
      case 'spikes': return this.evSpikes(ev, src, ctx);
      case 'meteor': return this.evMeteor(ev, src, ctx);
      case 'chain': return this.evChain(ev, src, ctx);
      case 'boom': return this.evBoom(ev, src, ctx);
      case 'orbit': return this.evOrbit(ev, src, ctx);
    }
  },

  // ------------------------------------------------------------ acerto (com limite por evento)
  // Devolve true se o acerto foi contado.
  wHit(ctx, e, src, ev, opts = {}) {
    if (ctx.visual || !e.alive || e.dormant) return false;
    e._uid ||= ++UID;
    this.swHits ||= new Map();
    let sw = this.swHits.get(src.s);
    if (!sw) { sw = new Map(); this.swHits.set(src.s, sw); if (this.swHits.size > 10) this.swHits.delete(this.swHits.keys().next().value); }
    const key = src.e + ':' + e._uid, n = (sw.get(key) || 0) + 1;
    if (n > (ev.eh || 1) + (opts.aoe3 ? 1 : 0)) return false;
    sw.set(key, n);
    const a = ctx.actor;
    const dx = e.pos.x - (opts.from?.x ?? a.pos.x), dz = e.pos.z - (opts.from?.z ?? a.pos.z), d = Math.hypot(dx, dz) || 1;
    let dir = [dx / d, dz / d];
    if (opts.pull) dir = [-dir[0], -dir[1]];
    this.hitEnemy(e, 0, { knock: opts.knock ?? ev.knock ?? 1.5, dir, heavy: ctx.kind === 'heavy', weaponHit: true, color: opts.color, src, evHit: n, aoe3: opts.aoe3 });
    return true;
  },
  enemiesNear(pos, r, extraY = 3) {
    const out = [];
    for (const e of this.game.enemies.list) {
      if (!e.alive || e.dormant) continue;
      if (Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) <= r + (e.radius || 0.6) && Math.abs(e.pos.y - pos.y) < extraY) out.push(e);
    }
    return out;
  },
  // ponto de referência: alvo, ou à frente do personagem
  aimSpot(ctx, ev, dist = 7) {
    const a = ctx.actor, range = ev.range || 18;
    if (ctx.tpos) return ctx.tpos.clone();
    const t = ctx.target;
    if (t && t.alive && Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z) <= range + 2) return t.pos.clone();
    if (!ctx.visual && this.game.camlock?.mode === 'aim') {
      const ap = this.game.camlock.aimPoint(Math.min(range, 24)); ap.y = this.game.world.getHeight(ap.x, ap.z); return ap;
    }
    const f = a.facing, p = v3(a.pos.x + Math.sin(f) * dist, 0, a.pos.z + Math.cos(f) * dist);
    p.y = this.game.world.getHeight(p.x, p.z); return p;
  },
  frontSpot(ctx, dist) {
    const a = ctx.actor, f = a.facing, p = v3(a.pos.x + Math.sin(f) * dist, 0, a.pos.z + Math.cos(f) * dist);
    p.y = this.game.world.getHeight(p.x, p.z); return p;
  },
  groundY(x, z) { return this.game.world.getHeight(x, z); },
  // desenho do Pincel aparecendo num ponto (cresce e some)
  imgPop(ctx, pos, size = 2, life = 0.7, rise = 0) {
    const sp = imgSprite(ctx?.tex, size); const y0 = pos.y + size * 0.55;
    sp.position.set(pos.x, y0, pos.z);
    this.game.effects._add(sp, life, (it, f) => { const g = 1 - f; sp.scale.setScalar(size * (0.6 + Math.min(1, g * 4) * 0.4)); sp.material.opacity = Math.min(1, f * 2.5); sp.position.y = y0 + rise * g; });
  },

  // ------------------------------------------------------------ CORTE
  evMelee(ev, src, ctx, k = 0) {
    const a = ctx.actor, fx = this.game.effects, col = ev.color ?? ctx.color;
    const range = (ev.range || 3) * (ctx.reach || 1), arc = ev.arc || 2;
    const isFl = ev.t === 'flurry';
    if (ev.slash || ev.big || (isFl && !ev.flame && !ev.ring)) fx.slash(a.pos, a.facing, ctx.kind === 'heavy' && !ev.color ? 0xffd36b : col, ev.big ? range : range * (ev.short ? 0.9 : isFl ? 0.8 : 1), Math.min(arc, 6.2), ev.tilt || (isFl ? rand(-0.9, 0.9) : 0), !!ev.rev || (isFl && k % 2 === 1));
    if (ev.ring) fx.ring(a.pos, col, range, 0.3, ev.low ? 0.4 : 1.0);
    if (ev.fire) for (let i = 0; i < 6; i++) fx.burst(this.frontSpot(ctx, rand(0.8, range)).setY(a.pos.y + 1.1), i % 2 ? 0xff7a2a : 0xffd36b, 3, 3, 0.3, -1);
    if (ev.frost || ev.flame || ev.wind) this.coneFx(ctx, range, arc, ev.frost ? 0xeaf8ff : ev.flame ? (k % 2 ? 0xffb347 : 0xff6a2a) : 0xdffaff, ev.flame ? 26 : 18);
    if (ev.pierce && !ev.wind) fx.trail(this.frontSpot(ctx, range * 0.8).setY(a.pos.y + 1.2), col, 0.35);
    if (ev.impact) { const sp = this.frontSpot(ctx, range * 0.85); fx.ring(sp, col, 1.6, 0.3); fx.dust(sp); }
    if (ev.shake && !ctx.visual) this.game.camera.shake(0.3);
    if (ev.fxOnly || ctx.visual) return;
    const doHit = () => {
      let any = false;
      for (const e of this.game.enemies.list) {
        if (!e.alive || e.dormant) continue;
        const dx = e.pos.x - a.pos.x, dz = e.pos.z - a.pos.z, d = Math.hypot(dx, dz);
        if (d > range + e.radius || Math.abs(e.pos.y - a.pos.y) > 3) continue;
        if (arc < 6.2 && d > e.radius * 0.8 && Math.abs(angleDiff(a.facing, Math.atan2(dx, dz))) > arc / 2) continue;
        if (this.wHit(ctx, e, src, ev, { knock: ev.knock, pull: ev.pull, color: ev.color })) {
          any = true;
          if (ev.delayHit) fx.slash(e.pos, a.facing + rand(-1, 1), col, 1.6, 2.4, rand(-1, 1));
        }
      }
      if (any) { this.game.hitStop = ctx.kind === 'heavy' ? 0.09 : 0.05; this.game.camera.shake(ctx.kind === 'heavy' ? 0.18 : 0.08); }
    };
    if (ev.delayHit) this.later(ev.delayHit, doHit); else doHit();
  },
  coneFx(ctx, range, arc, color, n) {
    const a = ctx.actor, glow = this.game.effects.glow, c = new THREE.Color(color);
    const o = v3(a.pos.x + Math.sin(a.facing) * 0.7, a.pos.y + 1.3, a.pos.z + Math.cos(a.facing) * 0.7);
    for (let i = 0; i < n * this.game.effects.quality; i++) {
      const ang = a.facing + rand(-arc / 2, arc / 2), sp = range * rand(1.4, 2.4);
      glow.spawn(o.x, o.y, o.z, Math.sin(ang) * sp, rand(-0.6, 0.8), Math.cos(ang) * sp, c, rand(0.35, 0.7), rand(0.35, 0.5), 0);
    }
  },

  // ------------------------------------------------------------ AVANÇO QUE ATRAVESSA
  dashTicker(ev, src, ctx) {
    const seen = new Map(), fx = this.game.effects;
    return { from: ev.at, to: ev.to, fn: () => {
      const a = ctx.actor;
      if (Math.random() < 0.9) fx.trail(a.pos.clone().add(v3(rand(-0.3, 0.3), rand(0.5, 1.6), rand(-0.3, 0.3))), ev.color ?? ctx.color, 0.5);
      if (ev.img && Math.random() < 0.25) this.imgPop(ctx, a.pos.clone(), 1.3, 0.4);
      if (ctx.visual) return;
      for (const e of this.enemiesNear(a.pos, ev.r || 1.6)) {
        const last = seen.get(e);
        if (last != null && this.game.time - last < (ev.every || 99)) continue;
        seen.set(e, this.game.time);
        if (ev.delayed) {
          fx.text(e.pos, '✦', 'status');
          this.later(ev.delayed, () => { if (!e.alive) return; fx.slash(e.pos, rand(0, 6.28), ev.color ?? ctx.color, 1.8, 2.6, rand(-1.2, 1.2)); fx.slash(e.pos, rand(0, 6.28), 0xffffff, 1.5, 2.2, rand(-1.2, 1.2)); this.wHit(ctx, e, src, ev, { knock: 2 }); this.game.hitStop = 0.06; });
        } else { this.wHit(ctx, e, src, ev, { knock: 3 }); this.game.hitStop = 0.03; }
      }
    } };
  },

  // ------------------------------------------------------------ PROJÉTEIS
  evProj(ev, src, ctx) {
    const a = ctx.actor, n = ev.n || 1, col = ev.color ?? ctx.color;
    const target = ev.noHome ? null : ctx.target;
    const origin = a.pos.clone().add(v3(Math.sin(a.facing) * 0.8, 1.5, Math.cos(a.facing) * 0.8));
    // direção base: alvo, mira ou frente
    const baseDir = v3(Math.sin(a.facing), 0, Math.cos(a.facing));
    if (ctx.target?.alive && Math.hypot(ctx.target.pos.x - a.pos.x, ctx.target.pos.z - a.pos.z) < 30) { const tp = ctx.target.pos.clone(); tp.y += ctx.target.height * 0.5; baseDir.copy(tp.sub(origin)).normalize(); }
    else if (!ctx.visual && this.game.camlock?.mode === 'aim') baseDir.copy(this.game.camlock.aimPoint(40).sub(origin).normalize());
    const legacyStaff = !ev.shape && !ev.aoe && this.kitId() === 'staff' && this.stats.element === 'fogo' && !ctx.visual;
    for (let k = 0; k < n; k++) {
      const off = ev.radial ? (k / n) * Math.PI * 2 : n === 1 ? (ev.off || 0) : (k - (n - 1) / 2) * (ev.spread || 0.18);
      const dir = baseDir.clone().applyAxisAngle(UP, off);
      if (ev.radial) dir.y = 0.05;
      const pos = origin.clone();
      if (ev.rise) pos.add(v3(Math.cos(a.facing) * (ev.off || 0) * 1.6, 0.9, -Math.sin(a.facing) * (ev.off || 0) * 1.6));
      const speed = ev.speed || 26;
      // 4.5: arremesso em arco (bombas, pedras) e criaturas que correm pelo chão (escaravelhos)
      let gravity = 0;
      if (ev.lob) {
        dir.y = 0; dir.normalize();
        const tg = ctx.target?.alive ? Math.hypot(ctx.target.pos.x - a.pos.x, ctx.target.pos.z - a.pos.z) : 10;
        const d = Math.max(4, Math.min(speed * (ev.life || 1.4) * 0.9, tg));
        gravity = (2 * ev.lob * speed) / d;
      }
      if (ev.low) { pos.y = a.pos.y + 0.55; dir.y = 0; dir.normalize(); }
      // 4.9: flechas e virotes caem um pouco com a distância (a ponta acompanha a curva)
      if (!ev.lob && (ev.shape === 'arrow' || ev.shape === 'bolt')) gravity = ev.shape === 'bolt' ? 2 : 3;
      const vel = dir.multiplyScalar(speed); if (ev.lob) vel.y = ev.lob;
      this.spawnProjectile({
        pos, vel, gravity, owner: ctx.visual ? 'visual' : 'player', src, ev, ctx, color: col, size: ev.size || 1,
        homing: !ev.lob && (ev.homing || (n === 1 && !ev.radial) || (n === 3 && k === 1 && !ev.shape)) ? target : null, turn: ev.curve ? 3 : 5,
        weaponHit: true, shape: ev.shape, pierce: !!ev.pierce, life: ev.life ?? (ev.radial ? 0.8 : 1.3), knock: ev.knock,
        aoe: ev.aoe || (legacyStaff ? 1.6 : 0), bounce: ev.bounce || 0, endAoe: ev.endAoe, dmg: 0, delayStart: ev.rise ? 0.25 : 0,
      });
    }
    if (!ctx.visual) this.game.audio.play(ev.shape === 'knife' ? 'swing' : 'magic');
  },
  evWave(ev, src, ctx) {
    const a = ctx.actor, col = ev.color ?? ctx.color, speed = ev.speed || 22;
    const dir = v3(Math.sin(a.facing), 0, Math.cos(a.facing));
    if (ctx.target?.alive) { const tp = ctx.target.pos.clone().sub(a.pos); tp.y = 0; if (tp.lengthSq() > 0.1) dir.copy(tp.normalize()); }
    this.spawnProjectile({ pos: a.pos.clone().add(v3(dir.x * 1.2, 1.1, dir.z * 1.2)), vel: dir.multiplyScalar(speed), owner: ctx.visual ? 'visual' : 'player', src, ev, ctx, color: col, size: ev.size || 1.1, shape: ev.img ? 'img' : 'wave', tilt: ev.tilt || 0, rev: ev.rev, pierce: true, life: (ev.len || 10) / speed, weaponHit: true, dmg: 0, noSpin: true });
  },

  // ------------------------------------------------------------ EXPLOSÃO EM VOLTA
  evNova(ev, src, ctx) {
    const a = ctx.actor, col = ev.color ?? ctx.color, fx = this.game.effects;
    const c = ev.center === 'front' ? this.frontSpot(ctx, ev.dist || 2) : ev.center === 'target' ? this.aimSpot(ctx, ev) : a.pos.clone();
    const r = ev.r || 3;
    this.areaFx(ev.fx, c, r, col);
    if (ev.fx === 'img') this.imgPop(ctx, c, r * 1.3, 0.8, 0.6);
    if (!ctx.visual) this.game.camera.shake(ctx.kind === 'heavy' ? 0.3 : 0.15);
    if (ev.fxOnly || ctx.visual) return;
    let any = false;
    for (const e of this.enemiesNear(c, r)) any = this.wHit(ctx, e, src, ev, { knock: ev.knock ?? 3, from: c, color: col }) || any;
    if (any) this.game.hitStop = 0.07;
  },
  areaFx(kind, c, r, col) {
    const fx = this.game.effects;
    fx.ring(c, col, r, 0.45);
    if (kind === 'quake') { fx.ring(c, 0xd9c7a0, r * 0.7, 0.5, 0.1); for (let i = 0; i < 8; i++) fx.dust(c.clone().add(v3(rand(-r, r) * 0.6, 0, rand(-r, r) * 0.6))); for (let i = 0; i < 6; i++) { const an = (i / 6) * 6.28; this.spike(c.clone().add(v3(Math.sin(an) * r * 0.6, 0, Math.cos(an) * r * 0.6)), 0x8a7a6a, 0.7, 0.5); } this.game.audio.play('explosion'); }
    else if (kind === 'ice') { fx.burst(c.clone().setY(c.y + 0.6), 0xffffff, 40, r * 1.6, 0.4, 2); for (let i = 0; i < 10; i++) { const an = (i / 10) * 6.28; this.spike(c.clone().add(v3(Math.sin(an) * r * 0.75, 0, Math.cos(an) * r * 0.75)), 0xbff2ff, 1.1, 0.7); } this.game.audio.play('magic'); }
    else if (kind === 'fire') { fx.burst(c.clone().setY(c.y + 0.5), 0xff6a2a, 40, r * 1.5, 0.5, -1); fx.burst(c.clone().setY(c.y + 0.5), 0xffd36b, 20, r, 0.4, -2); this.game.audio.play('fire'); }
    else if (kind === 'light') { fx.beam(c, col, 0.6, r * 0.45); fx.burst(c.clone().setY(c.y + 1), 0xffffff, 30, r * 1.4, 0.4, 0); this.game.audio.play('magic'); }
    else if (kind === 'arcane') { fx.burst(c.clone().setY(c.y + 1), col, 36, r * 1.4, 0.45, 0); fx.ring(c, 0xffffff, r * 0.6, 0.35, 0.5); this.game.audio.play('magic'); }
    else if (kind === 'water') { fx.burst(c.clone().setY(c.y + 0.3), 0xbfefff, 36, r * 1.5, 0.4, 9); for (let i = 0; i < 6; i++) fx.splash(c.clone().add(v3(rand(-r, r) * 0.5, 0, rand(-r, r) * 0.5))); this.game.audio.play('explosion'); }
    else fx.burst(c.clone().setY(c.y + 0.8), col, 24, r * 1.3, 0.4);
  },

  // ------------------------------------------------------------ RAIO EM LINHA
  evBeam(ev, src, ctx) {
    const a = ctx.actor, col = ev.color ?? ctx.color, len = ev.len || 16, w = ev.w || 1;
    const o = a.pos.clone().add(v3(Math.sin(a.facing) * 0.9, 1.35, Math.cos(a.facing) * 0.9));
    const dir = v3(Math.sin(a.facing), 0, Math.cos(a.facing));
    if (ctx.target?.alive && !ctx.visual) { const tp = ctx.target.pos.clone(); tp.y += ctx.target.height * 0.5; dir.copy(tp.sub(o).normalize()); }
    else if (!ctx.visual && this.game.camlock?.mode === 'aim') dir.copy(this.game.camlock.aimPoint(40).sub(o).normalize());
    const segs = [[o, o.clone().addScaledVector(dir, len)]];
    if (ev.prism) { const mid = o.clone().addScaledVector(dir, len * 0.6); for (const s of [0.35, -0.35]) segs.push([mid, mid.clone().addScaledVector(dir.clone().applyAxisAngle(UP, s), len * 0.45)]); }
    for (const [p0, p1] of segs) this.lineFx(p0, p1, col, w * 0.35, 0.35);
    if (ev.img) for (let k = 1; k <= 5; k++) this.later(k * 0.03, () => this.imgPop(ctx, o.clone().addScaledVector(dir, (len * k) / 5.5).setY(o.y - 0.8), 1.2 * w + 0.6, 0.45));
    this.game.effects.burst(segs[0][1], col, 14, 4, 0.35);
    if (ctx.visual) return;
    for (const e of this.game.enemies.list) {
      if (!e.alive || e.dormant) continue;
      const ep = e.pos.clone(); ep.y += e.height * 0.5;
      for (const [p0, p1] of segs) {
        const seg = p1.clone().sub(p0), L = seg.length(); seg.normalize();
        const tt = Math.max(0, Math.min(L, ep.clone().sub(p0).dot(seg)));
        const close = p0.clone().addScaledVector(seg, tt).distanceTo(ep);
        if (close < w + (e.radius || 0.6)) { this.wHit(ctx, e, src, ev, { knock: 2, color: col }); break; }
      }
    }
  },
  lineFx(p0, p1, color, r, life) {
    const L = p0.distanceTo(p1);
    const g = new THREE.CylinderGeometry(r, r, L, 8, 1, true); g.rotateX(Math.PI / 2);
    const m = addMat(color, 0.9), mesh = new THREE.Mesh(g, m);
    mesh.position.copy(p0).lerp(p1, 0.5); mesh.lookAt(p1);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.35, L, 6, 1, true).rotateX(Math.PI / 2), addMat(0xffffff, 0.9));
    mesh.add(core);
    this.game.effects._add(mesh, life, (it, f) => { m.opacity = f * 0.9; core.material.opacity = f; mesh.scale.set(f, f, 1); });
  },

  // ------------------------------------------------------------ ESPINHOS / ERUPÇÕES
  evSpikes(ev, src, ctx) {
    const a = ctx.actor, colors = { ice: 0xbff2ff, lava: 0xff6a2a, thorn: 0x5fbf4a, rock: 0x8a7a6a };
    const col = ev.color ?? colors[ev.fx] ?? 0xffffff, r = ev.r || 1.3;
    const erupt = (pos, h = 1.4) => {
      if (ev.fx === 'img') this.imgPop(ctx, pos, r * 1.5, 0.6, 0.8); else this.spike(pos, col, h, 0.6);
      if (ev.fx === 'lava') { this.game.effects.burst(pos.clone().setY(pos.y + 0.4), 0xff7a2a, 10, 4, 0.4, 4); this.spike(pos, 0xffd36b, h * 0.6, 0.5); }
      else if (ev.fx === 'thorn') { for (let i = 0; i < 3; i++) this.spike(pos.clone().add(v3(rand(-0.5, 0.5), 0, rand(-0.5, 0.5))), 0x3f7f2a, h * rand(0.6, 1), 0.65); }
      else if (ev.fx === 'ice') this.game.effects.burst(pos.clone().setY(pos.y + 0.5), 0xffffff, 8, 3, 0.3, 4);
      this.game.effects.dust(pos);
      if (ctx.visual) return;
      for (const e of this.enemiesNear(pos, r)) this.wHit(ctx, e, src, ev, { knock: 1.5, from: pos });
    };
    if (ev.ring) {
      const c = ev.center === 'front' ? this.frontSpot(ctx, ev.dist || 2) : a.pos.clone();
      for (let i = 0; i < ev.ring; i++) { const an = (i / ev.ring) * 6.28, p = c.clone().add(v3(Math.sin(an) * ev.ringR, 0, Math.cos(an) * ev.ringR)); p.y = this.groundY(p.x, p.z); this.spike(p, col, 1.5, 0.7); }
      this.game.effects.ring(c, col, ev.ringR + r, 0.4);
      if (!ctx.visual) for (const e of this.enemiesNear(c, ev.ringR + r)) this.wHit(ctx, e, src, ev, { knock: 2, from: c });
      return;
    }
    if (ev.center === 'target') {
      const p = this.aimSpot(ctx, ev, 6);
      if (ev.delay) { const ring = this.game.effects.telegraph(p, r, ev.delay, col); void ring; this.later(ev.delay, () => erupt(p, 1.8)); } else erupt(p, 1.8);
      return;
    }
    const f = a.facing + (ev.ang || 0), x0 = a.pos.x, z0 = a.pos.z;
    for (let k = 0; k < (ev.n || 1); k++) {
      const d = (ev.start || 2) + k * (ev.step || 1.8);
      this.later((ev.delay || 0) + k * (ev.every || 0.06), () => { const p = v3(x0 + Math.sin(f) * d, 0, z0 + Math.cos(f) * d); p.y = this.groundY(p.x, p.z); erupt(p, 1.2 + k * 0.08); });
    }
  },
  spike(pos, color, h = 1.4, life = 0.6) {
    const m = mat(color, { emissive: color, emissiveIntensity: 0.35, transparent: true });
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.28 * h, h * 1.5, 5), m);
    mesh.position.set(pos.x, pos.y, pos.z); mesh.rotation.set(rand(-0.25, 0.25), rand(0, 6), rand(-0.25, 0.25));
    this.game.effects._add(mesh, life, (it, f) => { const g = 1 - f; const up = g < 0.15 ? g / 0.15 : f < 0.3 ? f / 0.3 : 1; mesh.position.y = pos.y - h * 0.75 + up * h * 0.75 + 0.05; m.opacity = Math.min(1, f * 3); });
  },

  // ------------------------------------------------------------ IMPACTOS (meteoros, gêiser, raios, estrelas)
  evMeteor(ev, src, ctx) {
    const col = ev.color ?? ctx.color, a = ctx.actor;
    let spots = [];
    if (ev.pick === 'enemies') {
      const list = ctx.visual ? [] : this.enemiesNear(a.pos, ev.range || 9).sort(() => Math.random() - 0.5);
      for (let k = 0; k < (ev.n || 1); k++) spots.push(list.length ? list[k % list.length].pos.clone() : this.frontSpot(ctx, rand(2, 7)).add(v3(rand(-3, 3), 0, rand(-3, 3))));
    } else {
      const c = this.aimSpot(ctx, ev, 8);
      for (let k = 0; k < (ev.n || 1); k++) spots.push(k === 0 && !ev.spread ? c.clone() : c.clone().add(v3(rand(-1, 1) * (ev.spread || 1.5), 0, rand(-1, 1) * (ev.spread || 1.5))));
    }
    spots = spots.map((p) => { p.y = this.groundY(p.x, p.z); return p; });
    spots.forEach((p, k) => {
      const t0 = k * (ev.every || 0.2), delay = ev.delay ?? 0.4, r = ev.r || 2.4;
      this.later(t0, () => {
        if (ev.fx !== 'bolt') this.game.effects.telegraph(p, r, delay, col);
        this.fallFx(ev, p, delay, col, ctx);
        this.later(delay, () => {
          if (ev.fx === 'img') { this.imgPop(ctx, p, r * 1.2, 0.6); this.game.effects.ring(p, col, r, 0.35); } else this.impactFx(ev.fx, p, r, col);
          if (ctx.visual) return;
          for (const e of this.enemiesNear(p, r, 5)) this.wHit(ctx, e, src, ev, { knock: ev.knock ?? 3, from: p, color: col });
          this.game.camera.shake(0.15);
        });
      });
    });
  },
  fallFx(ev, p, delay, col, ctx) {
    const fx = this.game.effects;
    if (ev.fx === 'bolt' || ev.fx === 'geyser') return;
    let mesh, from;
    if (ev.fx === 'img') {
      mesh = imgSprite(ctx?.tex, 1.4); from = p.clone().add(v3(rand(-3, 3), 16, rand(-3, 3)));
    } else if (FALL8[ev.fx]) { // 4.5: bombas, bigorna, âncora, lança de luz, chuva de flechas
      mesh = projMesh8(FALL8[ev.fx], col, ev.fx === 'anchor' ? 2.6 : 1.4);
      from = p.clone().add(ev.fx === 'arrows' ? v3(rand(-1.5, 1.5), 14, rand(-1.5, 1.5)) : v3(0, 14, 0));
      if (ev.fx === 'arrows') { mesh.position.copy(from); mesh.lookAt(p); }
      if (ev.fx === 'bomb') from = p.clone().add(v3(rand(-2, 2), 10, rand(-2, 2)));
      mesh.userData.noTumble = ev.fx !== 'bomb';
    } else if (ev.fx === 'iron') {
      mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mat(0x6a6a72, { emissive: col, emissiveIntensity: 0.3 }));
      const hand = v3(); (ctx.actor.weaponMesh || ctx.actor.model).getWorldPosition(hand); from = hand;
    } else {
      const big = ev.fx === 'fire';
      mesh = new THREE.Mesh(big ? new THREE.DodecahedronGeometry(0.75, 0) : new THREE.OctahedronGeometry(0.4), big ? mat(0x4a2a1a, { emissive: 0xff5a1f, emissiveIntensity: 0.8 }) : glowMat(col, 1.6));
      from = p.clone().add(v3(rand(-3, 3), 16, rand(-3, 3)));
    }
    mesh.position.copy(from);
    fx._add(mesh, delay, (it, f) => {
      const g = 1 - f; mesh.position.lerpVectors(from, p, g);
      if (ev.fx === 'iron') mesh.position.y += Math.sin(g * Math.PI) * 3;
      if (!mesh.isSprite && !mesh.userData.noTumble) { mesh.rotation.x += 0.2; mesh.rotation.z += 0.15; }
      if (ev.fx === 'arrows') mesh.lookAt(p);
      if (Math.random() < 0.8) fx.trail(mesh.position, ev.fx === 'fire' ? 0xff7a2a : col, ev.fx === 'fire' ? 0.7 : 0.4);
    });
  },
  impactFx(kind, p, r, col) {
    const fx = this.game.effects;
    if (kind === 'bolt') { this.bolt(p.clone().setY(p.y + 14), p.clone().setY(p.y + 0.2), col); this.bolt(p.clone().add(v3(0.3, 14, 0)), p.clone().setY(p.y + 0.2), 0xffffff); fx.ring(p, col, r, 0.3); fx.burst(p.clone().setY(p.y + 0.5), 0xffffff, 16, 6, 0.3); this.game.audio.play('explosion'); return; }
    if (kind === 'geyser') { this.column(p, col, r * 0.6, 7, 0.9); fx.burst(p.clone().setY(p.y + 1), 0xffb347, 40, 9, 0.5, 6); fx.ring(p, col, r, 0.5); this.game.audio.play('explosion'); return; }
    if (kind === 'star') { fx.burst(p.clone().setY(p.y + 0.4), 0xffffff, 14, 5, 0.35); fx.ring(p, col, r, 0.35); this.game.audio.play('magic'); return; }
    if (kind === 'anvil' || kind === 'anchor') { fx.ring(p, col, r, 0.5); for (let i = 0; i < 10; i++) fx.dust(p.clone().add(v3(rand(-r, r) * 0.6, 0, rand(-r, r) * 0.6))); if (kind === 'anchor') for (let i = 0; i < 5; i++) fx.splash(p.clone().add(v3(rand(-1, 1), 0, rand(-1, 1)))); else fx.burst(p.clone().setY(p.y + 0.6), 0xffb347, 30, 7, 0.4, -2); this.game.camera.shake(0.35); this.game.audio.play('explosion'); return; }
    if (kind === 'lightspear') { fx.beam(p, col, 0.6, r * 0.5); fx.burst(p.clone().setY(p.y + 1), 0xffffff, 40, r * 2, 0.45); fx.ring(p, col, r, 0.5); this.game.audio.play('magic'); return; }
    if (kind === 'arrows') { fx.dust(p); fx.burst(p.clone().setY(p.y + 0.3), col, 6, 3, 0.25); return; }
    if (kind === 'iron') { fx.ring(p, col, r, 0.4); for (let i = 0; i < 6; i++) fx.dust(p.clone().add(v3(rand(-1, 1), 0, rand(-1, 1)))); fx.burst(p.clone().setY(p.y + 0.5), col, 20, 6, 0.35); this.game.audio.play('explosion'); return; }
    fx.burst(p.clone().setY(p.y + 0.5), col, 36, 8, 0.5); fx.burst(p.clone().setY(p.y + 0.5), 0xffd36b, 16, 5, 0.4); fx.ring(p, col, r, 0.5); this.game.audio.play('explosion');
  },
  column(p, color, r, h, life) {
    const m = addMat(color, 0.8), mesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, h, 10, 1, true), m);
    mesh.position.set(p.x, p.y + h / 2, p.z);
    this.game.effects._add(mesh, life, (it, f) => { const g = 1 - f; mesh.scale.set(0.4 + f * 0.6, Math.min(1, g * 5), 0.4 + f * 0.6); mesh.position.y = p.y + (h * Math.min(1, g * 5)) / 2; m.opacity = f * 0.8; });
  },

  // ------------------------------------------------------------ RELÂMPAGO EM CADEIA
  evChain(ev, src, ctx) {
    const a = ctx.actor, col = ev.color ?? ctx.color;
    const from = a.pos.clone().add(v3(Math.sin(a.facing) * 0.8, 1.5, Math.cos(a.facing) * 0.8));
    if (ctx.visual) { const p = ctx.tpos ? ctx.tpos.clone().setY(ctx.tpos.y + 1) : this.frontSpot(ctx, 6).setY(a.pos.y + 1); this.bolt(from, p, col); return; }
    const first = ev.first || 4;
    let cur = ctx.target?.alive && Math.hypot(ctx.target.pos.x - a.pos.x, ctx.target.pos.z - a.pos.z) <= first + 1 ? ctx.target : null;
    if (!cur) { let bd = Infinity; for (const e of this.enemiesNear(a.pos, first)) { const d = Math.hypot(e.pos.x - a.pos.x, e.pos.z - a.pos.z) + Math.abs(angleDiff(a.facing, Math.atan2(e.pos.x - a.pos.x, e.pos.z - a.pos.z))) * 3; if (d < bd) { bd = d; cur = e; } } }
    if (!cur) { this.bolt(from, this.frontSpot(ctx, 5).setY(a.pos.y + 1), col); return; }
    const hit = new Set(); let prev = from;
    for (let k = 0; k < (ev.n || 3) && cur; k++) {
      const to = cur.pos.clone(); to.y += cur.height * 0.55;
      const pv = prev.clone(), e = cur;
      this.later(k * 0.07, () => { this.bolt(pv, to, col); this.bolt(pv.clone().add(v3(0, 0.15, 0)), to, 0xffffff); if (ev.img) this.imgPop(ctx, to.clone().setY(to.y - 1), 1.4, 0.5); this.wHit(ctx, e, src, ev, { knock: 1.5, color: col }); });
      hit.add(cur); prev = to;
      let nx = null, nd = Infinity;
      for (const e2 of this.enemiesNear(cur.pos, ev.range || 8)) { if (hit.has(e2)) continue; const d = Math.hypot(e2.pos.x - cur.pos.x, e2.pos.z - cur.pos.z); if (d < nd) { nd = d; nx = e2; } }
      cur = nx;
    }
    this.game.audio.play('magic');
  },

  // ------------------------------------------------------------ ARMA ARREMESSADA QUE VOLTA
  evBoom(ev, src, ctx) {
    const a = ctx.actor, col = ev.color ?? ctx.color;
    let mesh;
    if (ev.shape === 'img') mesh = imgSprite(ctx.tex, 1.6);
    else if (ev.shape === 'axe' && a.weaponMesh) { mesh = a.weaponMesh.clone(); mesh.scale.setScalar(1.1); }
    else mesh = projMesh8(ev.shape, col, ev.size || 1.3) || new THREE.Mesh(new THREE.CircleGeometry(0.45, 7, 0, Math.PI), addMat(col, 0.9));
    const holder = new THREE.Group(); holder.add(mesh);
    if (ev.shape === 'axe') mesh.rotation.z = Math.PI / 2; else if (ev.shape !== 'img' && !mesh.isGroup) mesh.rotation.x = -Math.PI / 2;
    const dir = v3(Math.sin(a.facing), 0, Math.cos(a.facing));
    if (ctx.target?.alive) { const tp = ctx.target.pos.clone().sub(a.pos); tp.y = 0; if (tp.lengthSq() > 0.2) dir.copy(tp.normalize()); }
    dir.applyAxisAngle(UP, ev.ang || 0);
    // 4.9: a arma arremessada sai da mão (some de lá) e volta para a mesma mão; enquanto estiver fora,
    // não dá para golpear de novo (ver weaponAway). Peso da kusarigama: sai da mão esquerda, preso na corrente.
    const own = boomHands(a, ev);
    const start = own.length && own[0].parent ? own[0].parent.getWorldPosition(v3()) : a.pos.clone().add(v3(0, 1.2, 0));
    holder.position.copy(start);
    this.game.scene.add(holder);
    for (const m of own) { m.userData.away = (m.userData.away || 0) + 1; m.visible = false; }
    const lock = ev.lock ?? (own.length > 0 && !ev.hand);
    this.booms ||= [];
    this.booms.push({ holder, mesh, ev, src, ctx, dir, start, t: 0, out: true, d: 0, hitOut: new Set(), hitBack: new Set(), col, hand: ev.hand, own, lock, chain: ev.shape === 'weight' });
  },
  // 4.9: a arma do personagem ainda está voando (precisa esperar voltar para a mão)
  weaponAway(actor = this.player) { return !!this.booms?.some((b) => b.lock && b.ctx.actor === actor); },
  boomOf(actor, shape) { return this.booms?.find((b) => b.ctx.actor === actor && (!shape || b.ev.shape === shape)) || null; },
  boomDone(b) {
    this.game.scene.remove(b.holder);
    for (const m of b.own || []) { m.userData.away = Math.max(0, (m.userData.away || 1) - 1); if (!m.userData.away) m.visible = true; }
  },
  updateBooms(dt) {
    if (!this.booms) return;
    for (let i = this.booms.length - 1; i >= 0; i--) {
      const b = this.booms[i], a = b.ctx.actor, sp = b.ev.speed || 20, dist = b.ev.dist || 10;
      b.t += dt;
      if (b.out) {
        // o peso da corrente desacelera no fim (a corrente estica) e dá um tranco antes de voltar
        const k = b.chain ? Math.max(0.25, 1 - (b.d / dist) ** 3) : 1;
        b.d += sp * k * dt; if (b.d >= dist - 0.02) { b.out = false; b.pause = b.chain ? 0.09 : 0; }
        b.holder.position.copy(b.start).addScaledVector(b.dir, b.d).add(v3(-b.dir.z, 0, b.dir.x).multiplyScalar(Math.sin((b.d / dist) * Math.PI) * (b.ev.ang ? Math.sign(b.ev.ang) * 1.5 : 0)));
        if (b.chain) b.holder.position.y = b.start.y + Math.sin((b.d / dist) * Math.PI) * 0.35;
      } else if (b.pause > 0) b.pause -= dt;
      else {
        // volta para a mão que arremessou (não para o meio do corpo)
        const hand = b.own?.[0]?.parent, home = hand ? hand.getWorldPosition(v3()) : a.pos.clone().add(v3(0, 1.2, 0));
        const to = home.clone().sub(b.holder.position), L = to.length();
        if (L < 0.45 || b.t > 4) { this.boomDone(b); this.booms.splice(i, 1); if (!b.ctx.visual) this.game.audio.play('click'); continue; }
        b.holder.position.addScaledVector(to.normalize(), Math.min(L, sp * (b.chain ? 1.5 : 1.15) * dt));
      }
      b.holder.rotation.y += dt * (b.chain ? 9 : 22);
      if (Math.random() < 0.6) this.game.effects.trail(b.holder.position, b.col, 0.35);
      if (b.ctx.visual) continue;
      const set = b.out ? b.hitOut : b.hitBack;
      for (const e of this.enemiesNear(b.holder.position, 1.1, 4)) if (!set.has(e)) { set.add(e); if (this.wHit(b.ctx, e, b.src, b.ev, { knock: 2, from: b.holder.position, color: b.col })) this.game.hitStop = 0.03; }
    }
  },

  // ------------------------------------------------------------ FRAGMENTOS EM ÓRBITA (Lâmina Prismática)
  evOrbit(ev, src, ctx) {
    const a = ctx.actor;
    this.orbs ||= [];
    if (ev.add) {
      const own = this.orbs.filter((o) => o.actor === a);
      if (own.length >= 3) return;
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), glowMat(ctx.color, 1.6)); mesh.scale.set(0.7, 1.6, 0.7);
      this.game.scene.add(mesh);
      this.orbs.push({ mesh, actor: a, t: 0, ph: own.length * 2.1, life: 5 });
      return;
    }
    if (ev.fire) {
      for (const o of this.orbs.filter((x) => x.actor === a)) { this.game.scene.remove(o.mesh); o.life = 0; }
      this.orbs = this.orbs.filter((x) => x.life > 0);
      this.evProj({ ...ev, t: 'proj', n: ev.n || 3, spread: ev.spread || 0.25, speed: ev.speed || 30, shape: ev.shape || 'shard', homing: 1 }, src, ctx);
    }
  },
  updateOrbs(dt) {
    if (!this.orbs) return;
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i]; o.t += dt; o.life -= dt;
      if (o.life <= 0) { this.game.scene.remove(o.mesh); this.orbs.splice(i, 1); continue; }
      const an = o.t * 4 + o.ph;
      o.mesh.position.set(o.actor.pos.x + Math.sin(an) * 1.1, o.actor.pos.y + 1.3 + Math.sin(o.t * 3) * 0.15, o.actor.pos.z + Math.cos(an) * 1.1);
      o.mesh.rotation.y += dt * 5;
    }
  },

  // ------------------------------------------------------------ CAMPOS (áreas que pulsam)
  evField(ev, src, ctx) {
    const a = ctx.actor;
    let centers;
    if (ev.center === 'target') centers = [this.aimSpot(ctx, ev, 7)];
    else if (ev.center === 'front') centers = [this.frontSpot(ctx, ev.dist || 4)];
    else if (ev.center === 'trail') { const s = ctx.startPos || a.pos, e = a.pos; centers = [0.2, 0.55, 0.9].map((k) => { const p = v3(s.x + (e.x - s.x) * k, 0, s.z + (e.z - s.z) * k); p.y = this.groundY(p.x, p.z); return p; }); }
    else centers = [a.pos.clone()];
    this.fields ||= [];
    const shared = { tick: 0 };
    for (const c of centers) {
      const f = { ev, src, ctx, pos: c, t: 0, dur: ev.dur || 2, every: (ev.dur || 2) / (ev.ticks || 1), next: ev.fx === 'tree' || ev.fx === 'scythe' ? 0.45 : 0.15, tick: 0, shared, facing: a.facing, dir: v3(Math.sin(a.facing), 0, Math.cos(a.facing)), parts: this.fieldMesh(ev, c, a, ctx.tex) };
      this.fields.push(f);
    }
    if (ev.hide && a.weaponMesh) a.weaponMesh.visible = false;
  },
  fieldMesh(ev, c, a, tex = null) {
    const grp = new THREE.Group(), col = ev.color ?? 0xffffff, r = ev.r || 3;
    const disc = new THREE.Mesh(ev.shape === 'wall' ? new THREE.PlaneGeometry(ev.len || 8, r * 2) : new THREE.CircleGeometry(r, 36), addMat(col, 0.18));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.12; grp.add(disc);
    if (ev.shape !== 'wall') { const edge = new THREE.Mesh(new THREE.RingGeometry(r * 0.94, r, 40), addMat(col, 0.5)); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.13; grp.add(edge); }
    else disc.rotation.z = a.facing;
    const parts = { grp, disc };
    if (ev.fx === 'sun') { const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), glowMat(col, 2.2)); sun.position.y = 4.5; grp.add(sun); parts.sun = sun; }
    if (ev.fx === 'void') { const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), new THREE.MeshBasicMaterial({ color: 0x0a0414 })); core.position.y = 1.4; grp.add(core); const halo = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.4, 32), addMat(col, 0.8)); halo.position.y = 1.4; grp.add(halo); parts.core = core; parts.halo = halo; }
    if (ev.fx === 'tornado') { const tor = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, 0.25, 5, 12, 4, true), addMat(col, 0.35)); tor.position.y = 2.5; grp.add(tor); parts.tor = tor; }
    if (ev.fx === 'tree') {
      const tree = new THREE.Group(); tree.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6), mat(0x5b3a22))); tree.children[0].position.y = 1.1;
      const top = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), mat(0x4fae3a, { emissive: col, emissiveIntensity: 0.25 })); top.position.y = 2.6; tree.add(top);
      tree.scale.setScalar(0.01); grp.add(tree); parts.tree = tree;
    }
    if (ev.fx === 'scythe' && a.weaponMesh) { const sc = a.weaponMesh.clone(); sc.rotation.z = Math.PI / 2; const h = new THREE.Group(); h.add(sc); h.position.y = 1.1; grp.add(h); parts.scythe = h; }
    if (ev.fx === 'pages') { parts.pages = []; for (let i = 0; i < 6; i++) { const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.55), new THREE.MeshBasicMaterial({ color: 0xfff6e0, side: THREE.DoubleSide })); grp.add(pg); parts.pages.push(pg); } }
    if (ev.fx === 'roots' || ev.fx === 'thorn') { for (let i = 0; i < (ev.fx === 'thorn' ? 14 : 9); i++) { const an = (i / (ev.fx === 'thorn' ? 14 : 9)) * 6.28, rr = ev.fx === 'thorn' ? r * 0.92 : rand(0.3, r * 0.8); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.3, 5), mat(ev.fx === 'thorn' ? 0x3f7f2a : 0x6b4a2a)); sp.position.set(Math.sin(an) * rr, -0.7, Math.cos(an) * rr); sp.rotation.z = rand(-0.3, 0.3); grp.add(sp); (parts.spikes ||= []).push(sp); } }
    // 4.5: notas musicais, lâminas giratórias, enxame, cogumelos de fada, redemoinho d'água
    if (FIELD_ORBIT[ev.fx]) { const [shape, n, sz] = FIELD_ORBIT[ev.fx]; parts.orbit = []; for (let i = 0; i < n; i++) { const o = projMesh8(shape, col, sz); grp.add(o); parts.orbit.push(o); } }
    if (ev.fx === 'fairy') for (let i = 0; i < 10; i++) { const an = (i / 10) * 6.28, mu = new THREE.Group(); mu.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 5), mat(0xf0e8d8))); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 7, 4, 0, 6.28, 0, Math.PI / 2), mat(i % 2 ? 0xff7ad9 : 0xd04a6a, { emissive: col, emissiveIntensity: 0.35 })); cap.position.y = 0.15; mu.add(cap); mu.position.set(Math.sin(an) * r * 0.92, -0.7, Math.cos(an) * r * 0.92); grp.add(mu); (parts.spikes ||= []).push(mu); }
    if (ev.fx === 'whirlpool') { parts.whirl = []; for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.RingGeometry(r * (0.3 + i * 0.25), r * (0.38 + i * 0.25), 24, 1, 0, 4.4), addMat(i % 2 ? 0xffffff : col, 0.55)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2 + i * 0.05; grp.add(ring); parts.whirl.push(ring); } }
    if (ev.img === 'orbit') { parts.imgs = []; for (let i = 0; i < 3; i++) { const sp = imgSprite(tex, 1.1); grp.add(sp); parts.imgs.push(sp); } }
    else if (ev.img === 'walker') { const sp = imgSprite(tex, Math.max(1.6, r * 1.1)); sp.position.y = r * 0.6; grp.add(sp); parts.walker = sp; }
    else if (ev.img || ev.fx === 'img') { const sp = imgSprite(tex, Math.min(3, r * 0.9)); sp.position.y = 1.6; grp.add(sp); parts.float = sp; }
    grp.position.copy(c);
    this.game.scene.add(grp);
    return parts;
  },
  updateFields(dt) {
    if (!this.fields) return;
    const fx = this.game.effects, glow = fx.glow, C = new THREE.Color();
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const f = this.fields[i], ev = f.ev, a = f.ctx.actor, r = ev.r || 3, P = f.parts;
      f.t += dt;
      if (ev.follow) f.pos.copy(a.pos);
      if (ev.drift) { f.pos.addScaledVector(f.dir, ev.drift * dt); f.pos.y = this.groundY(f.pos.x, f.pos.z); }
      P.grp.position.copy(f.pos);
      const life = f.t / f.dur, fade = Math.min(1, (f.dur - f.t) * 3, f.t * 6);
      P.disc.material.opacity = 0.18 * fade;
      // partículas de cada tipo
      const q = fx.quality, col = ev.color ?? 0xffffff;
      if (ev.fx === 'snow') for (let k = 0; k < 10 * q; k++) { const an = rand(0, 6.28), rr = Math.sqrt(Math.random()) * r; fx.soft.spawn(f.pos.x + Math.sin(an) * rr, f.pos.y + rand(2.5, 4.5), f.pos.z + Math.cos(an) * rr, rand(-1.5, 1.5) + Math.cos(an) * 2, -3, rand(-1.5, 1.5) - Math.sin(an) * 2, C.set(0xffffff), rand(0.15, 0.35), 1.2, 0); }
      if (ev.fx === 'fire') { const n = (ev.shape === 'wall' ? 8 : 5) * q; for (let k = 0; k < n; k++) { let x, z; if (ev.shape === 'wall') { const u = rand(-0.5, 0.5) * (ev.len || 8); x = f.pos.x + Math.cos(f.facing) * u; z = f.pos.z - Math.sin(f.facing) * u; } else { const an = rand(0, 6.28), rr = Math.sqrt(Math.random()) * r; x = f.pos.x + Math.sin(an) * rr; z = f.pos.z + Math.cos(an) * rr; } glow.spawn(x, f.pos.y + 0.2, z, rand(-0.3, 0.3), rand(2, 4.5), rand(-0.3, 0.3), C.set(Math.random() < 0.5 ? 0xff6a2a : 0xffb347), rand(0.4, 0.8), rand(0.4, 0.7), -2); } }
      if (ev.fx === 'wind' || ev.fx === 'tornado') for (let k = 0; k < 6 * q; k++) { const an = rand(0, 6.28) + f.t * 6, rr = r * rand(0.5, 1); glow.spawn(f.pos.x + Math.sin(an) * rr, f.pos.y + rand(0.3, 3), f.pos.z + Math.cos(an) * rr, Math.cos(an) * 5, rand(0.5, 2), -Math.sin(an) * 5, C.set(col), rand(0.25, 0.45), 0.35, 0); }
      if (ev.fx === 'void') for (let k = 0; k < 6 * q; k++) { const an = rand(0, 6.28), rr = r * 1.3; const x = f.pos.x + Math.sin(an) * rr, z = f.pos.z + Math.cos(an) * rr; glow.spawn(x, f.pos.y + rand(0.3, 2.5), z, (f.pos.x - x) * 2, rand(-0.2, 0.5), (f.pos.z - z) * 2, C.set(col), rand(0.25, 0.5), 0.45, 0); }
      if (ev.fx === 'sun' || ev.fx === 'light') if (Math.random() < dt * 20) { const an = rand(0, 6.28), rr = Math.sqrt(Math.random()) * r; glow.spawn(f.pos.x + Math.sin(an) * rr, f.pos.y + 0.2, f.pos.z + Math.cos(an) * rr, 0, rand(2, 4), 0, C.set(col), rand(0.3, 0.6), 0.6, 0); }
      if (ev.fx === 'smoke') for (let k = 0; k < 4 * q; k++) { const an = rand(0, 6.28), rr = Math.sqrt(Math.random()) * r; fx.soft.spawn(f.pos.x + Math.sin(an) * rr, f.pos.y + 0.3, f.pos.z + Math.cos(an) * rr, rand(-0.4, 0.4), rand(0.6, 1.6), rand(-0.4, 0.4), C.set(Math.random() < 0.3 ? col : 0x8a8a90), rand(0.5, 1.0), 1.0, 0); }
      if (ev.fx === 'sand' || ev.fx === 'whirlpool') for (let k = 0; k < 5 * q; k++) { const an = rand(0, 6.28) + f.t * 4, rr = r * rand(0.4, 1); glow.spawn(f.pos.x + Math.sin(an) * rr, f.pos.y + rand(0.2, ev.fx === 'sand' ? 2 : 0.6), f.pos.z + Math.cos(an) * rr, Math.cos(an) * 3 - Math.sin(an) * 1.5, rand(0, 0.8), -Math.sin(an) * 3 - Math.cos(an) * 1.5, C.set(ev.fx === 'sand' ? (Math.random() < 0.5 ? 0xffe08a : col) : (Math.random() < 0.5 ? 0xffffff : col)), rand(0.15, 0.3), 0.5, 0); }
      if (ev.fx === 'fairy' && Math.random() < dt * 30) { const an = rand(0, 6.28), rr = Math.sqrt(Math.random()) * r; glow.spawn(f.pos.x + Math.sin(an) * rr, f.pos.y + rand(0.2, 1.8), f.pos.z + Math.cos(an) * rr, 0, rand(0.5, 1.5), 0, C.set(Math.random() < 0.5 ? 0xffe68a : col), rand(0.15, 0.3), 0.8, 0); }
      if (P.orbit) P.orbit.forEach((o, k) => { const n = P.orbit.length, sp = ev.fx === 'blades' ? 7 : ev.fx === 'swarm' ? 2.5 : 2.2, an = f.t * sp + (k / n) * 6.28; const rr = ev.fx === 'swarm' ? r * (0.3 + 0.6 * Math.abs(Math.sin(f.t * 1.7 + k))) : r * 0.8; o.position.set(Math.sin(an) * rr, (ev.fx === 'blades' ? 1.0 : ev.fx === 'swarm' ? 0.35 : 1.4) + Math.sin(f.t * 4 + k) * 0.25, Math.cos(an) * rr); o.rotation.y = an + Math.PI / 2; o.scale.setScalar(Math.max(0.01, fade)); });
      if (P.whirl) P.whirl.forEach((w, k) => { w.rotation.z += dt * (5 - k); w.material.opacity = 0.55 * fade; });
      if (P.sun) { P.sun.position.y = 4.5 + Math.sin(f.t * 3) * 0.2; P.sun.rotation.y += dt * 2; P.sun.scale.setScalar(Math.max(0.01, fade)); }
      if (P.core) { P.core.scale.setScalar(Math.max(0.01, fade) * (1 + Math.sin(f.t * 8) * 0.06)); P.halo.lookAt(this.game.cam.position); P.halo.rotation.z += dt * 3; }
      if (P.tor) { P.tor.rotation.y += dt * 9; P.tor.material.opacity = 0.35 * fade; }
      if (P.tree) P.tree.scale.setScalar(Math.max(0.01, Math.min(1, f.t * 2.5) * fade));
      if (P.scythe) { P.scythe.rotation.y += dt * 16; }
      if (P.pages) P.pages.forEach((pg, k) => { const an = f.t * 3.4 + (k / P.pages.length) * 6.28; pg.position.set(Math.sin(an) * r * 0.85, 1.1 + Math.sin(f.t * 4 + k) * 0.35, Math.cos(an) * r * 0.85); pg.rotation.set(0.3, an, Math.sin(f.t * 6 + k) * 0.4); });
      if (P.imgs) P.imgs.forEach((sp, k) => { const an = f.t * 3 + (k / P.imgs.length) * 6.28; sp.position.set(Math.sin(an) * r * 0.75, 1.2 + Math.sin(f.t * 4 + k) * 0.2, Math.cos(an) * r * 0.75); sp.material.opacity = fade; });
      if (P.walker) { P.walker.position.y = (ev.r || 2) * 0.6 + Math.abs(Math.sin(f.t * 7)) * 0.35; P.walker.material.opacity = fade; }
      if (P.float) { P.float.position.y = 1.6 + Math.sin(f.t * 3) * 0.2; P.float.material.opacity = fade; }
      if (P.spikes) P.spikes.forEach((sp) => { sp.position.y = -0.7 + Math.min(1, f.t * 5) * fade * 0.85; });
      // puxar / empurrar inimigos (posição prevista; o controlador da região confirma)
      if ((ev.pull || ev.push) && !f.ctx.visual) for (const e of this.enemiesNear(f.pos, r * 1.6)) {
        if (e.boss || e.def?.boss) continue;
        const dx = f.pos.x - e.pos.x, dz = f.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, k = (ev.push ? -7 : 4) * dt;
        if (ev.push || d > 0.8) { e.pos.x += (dx / d) * k; e.pos.z += (dz / d) * k; }
      }
      // pulsos de dano
      f.next -= dt;
      if (f.next <= 0 && f.tick < (ev.ticks || 1)) {
        f.next = f.every; f.tick++;
        if (ev.fx === 'sun') { fx.beam(f.pos, col, 0.3, r * 0.22); fx.ring(f.pos, col, r, 0.3); }
        else if (ev.fx === 'thorn' || ev.fx === 'roots') { fx.ring(f.pos, col, r, 0.3); for (let k = 0; k < 5; k++) this.spike(f.pos.clone().add(v3(rand(-r, r) * 0.6, 0, rand(-r, r) * 0.6)), ev.fx === 'thorn' ? 0x3f7f2a : 0x6b4a2a, 1, 0.45); }
        else if (ev.fx === 'snow') { fx.ring(f.pos, 0xffffff, r, 0.35); if (f.tick === ev.ticks && ev.last) this.areaFx('ice', f.pos, r, 0xcff4ff); }
        else if (ev.fx === 'void' && f.tick === ev.ticks) this.areaFx('arcane', f.pos, r, col);
        else if (ev.fx === 'bolt') { const near = f.ctx.visual ? [] : this.enemiesNear(f.pos, r, 4); const sp = near.length ? near[(Math.random() * near.length) | 0].pos.clone() : f.pos.clone().add(v3(rand(-r, r) * 0.6, 0, rand(-r, r) * 0.6)); sp.y = this.groundY(sp.x, sp.z); this.impactFx('bolt', sp, 1.2, col); fx.ring(f.pos, col, r, 0.25); }
        else if (ev.fx === 'notes' || ev.fx === 'fairy') { fx.ring(f.pos, col, r, 0.3, 0.5); fx.burst(f.pos.clone().setY(f.pos.y + 1), col, 10, r, 0.35, 0); }
        else if (ev.fx === 'sand' && ev.last && f.tick === ev.ticks) this.areaFx('arcane', f.pos, r, 0xffe08a);
        else if (ev.shape !== 'wall') fx.ring(f.pos, col, r, 0.25);
        if (!f.ctx.visual) {
          const hitList = ev.shape === 'wall' ? this.game.enemies.list.filter((e) => { if (!e.alive || e.dormant) return false; const dx = e.pos.x - f.pos.x, dz = e.pos.z - f.pos.z; const u = dx * Math.cos(f.facing) - dz * Math.sin(f.facing), w = dx * Math.sin(f.facing) + dz * Math.cos(f.facing); return Math.abs(u) < (ev.len || 8) / 2 + e.radius && Math.abs(w) < r + e.radius; }) : this.enemiesNear(f.pos, r, 4);
          for (const e of hitList) this.wHit(f.ctx, e, f.src, ev, { knock: ev.knock ?? (ev.push ? 4 : 0.6), from: f.pos, pull: !!ev.pull, color: col });
        }
      }
      if (f.t >= f.dur) {
        this.game.scene.remove(P.grp); P.grp.traverse((o) => { if (o.geometry && !o.userData.shared) o.geometry.dispose?.(); });
        if (ev.hide && a.weaponMesh && !this.fields.some((x) => x !== f && x.ev.hide && x.ctx.actor === a)) a.weaponMesh.visible = true;
        this.fields.splice(i, 1);
      }
    }
  },

  // ------------------------------------------------------------ golpes de outros jogadores (só visual)
  replayKit(actor, kv) {
    if (!Array.isArray(kv)) return;
    const K = KITS[String(kv[0])]; if (!K) return;
    const mi = kv[1] | 0, mv = mi < 0 ? K.heavy : K.combo[mi]; if (!mv) return;
    const tpos = Number.isFinite(kv[2]) && Number.isFinite(kv[3]) ? v3(kv[2], this.groundY(kv[2], kv[3]), kv[3]) : null;
    if (tpos && Math.hypot(tpos.x - actor.pos.x, tpos.z - actor.pos.z) > 40) return;
    const ctx = { actor, visual: true, target: null, tpos, kind: mi < 0 ? 'heavy' : 'combo', color: (actor.weaponMesh && actor.weaponColor) || 0xffffff, reach: 1, startPos: actor.pos.clone() };
    const it = actor.equipment?.weapon && ITEMS[actor.equipment.weapon.id]; if (it) ctx.color = it.glowColor ?? it.color ?? 0xffffff;
    for (const ev of mv.fx) {
      if (ev.t === 'dash' || ev.t === 'glow') continue;
      const times = ev.t === 'flurry' ? Array.from({ length: ev.n }, (_, k) => ev.at + (ev.to - ev.at) * (ev.n === 1 ? 0 : k / (ev.n - 1))) : [ev.at];
      times.forEach((at, k) => this.later(at * mv.dur / 1.05, () => (ev.t === 'flurry' ? this.evMelee(ev, null, ctx, k) : this.runEvent(ev, null, ctx))));
    }
  },
  updateWeaponFx(dt) { this.updateFields(dt); this.updateBooms(dt); this.updateOrbs(dt); },
  clearWeaponFx() {
    for (const f of this.fields || []) { this.game.scene.remove(f.parts.grp); disposeGeometries(f.parts.grp); }
    for (const b of this.booms || []) this.boomDone(b);
    for (const o of this.orbs || []) this.game.scene.remove(o.mesh);
    this.fields = []; this.booms = []; this.orbs = []; this.swHits = new Map();
    if (this.player?.weaponMesh) this.player.weaponMesh.visible = true;
  },
};
