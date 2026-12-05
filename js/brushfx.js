// brushfx.js — Atualização 4.1 no navegador: habilidades secretas das armas elementais e o
// Pincel dos Sonhos (Desenhar, Traço Vivo, Tinta Branca). Instalado em CombatSystem.
// O dano continua decidido por rules.computeHit (no servidor quando online): aqui só lançamos os
// golpes (src.k = 'mskill') e os efeitos visuais.
import * as THREE from './lib/three.module.min.js';
import { ITEMS } from './data.js';
import { SECRET_SKILLS, BRUSH, BRUSH_SKILLS, INK_MOVE, TRAIL_WALL, classifyTrail, secretsOf, masteryTier } from './content/elemental.js';
import { normMove } from './content/kits.js';
import { buildBrushMove, localInterpret, localBadWords } from './content/brushspec.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BRUSH_BAR = ['pincel_desenho', 'pincel_traco', 'pincel_tinta'];

// textura padrão (mancha de tinta) para quem não tem desenho compartilhado
let SPLAT = null;
function splatTex() {
  if (SPLAT) return SPLAT;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  x.fillStyle = '#ff7ad9'; x.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, r = 18 + (i % 2 ? 10 : 2); x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill();
  x.fillStyle = '#7ad7ff'; x.beginPath(); x.arc(28, 28, 8, 0, 7); x.fill();
  SPLAT = new THREE.CanvasTexture(cv); return SPLAT;
}
export function textureFromDataUrl(url) {
  if (!url) return null;
  const img = new Image(); const tex = new THREE.Texture(img);
  img.onload = () => { tex.needsUpdate = true; }; img.src = url;
  return tex;
}
export function imgSprite(tex, size = 1) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex || splatTex(), transparent: true, depthWrite: false }));
  sp.scale.set(size, size, 1); return sp;
}

export const SpecialMoves = {
  // ------------------------------------------------------------ o que está na barra
  weaponItem() { const w = this.game.inventory.equipment.weapon; return w ? { inst: w, def: ITEMS[w.id] } : null; },
  isBrush() { return !!this.weaponItem()?.def.brush; },
  effBar() { const bar = this.game.progression.skillBar; return this.isBrush() ? [...BRUSH_BAR, bar[3]] : bar; },
  secretList() {
    const W = this.weaponItem(); if (!W || !W.def.elem || !W.inst.aw) return [];
    const tier = masteryTier(W.inst.mx);
    return secretsOf(W.inst.id).map((id) => ({ id, ready: SECRET_SKILLS[id].tier <= tier }));
  },
  skillDef(id) {
    if (SECRET_SKILLS[id]) return { name: SECRET_SKILLS[id].name, cd: SECRET_SKILLS[id].cd, cost: SECRET_SKILLS[id].cost };
    if (id === 'pincel_desenho') return { name: this.brush ? this.brush.name : 'Desenhar', cd: this.brush?.cd || 1, cost: this.brush?.cost || 0 };
    if (id === 'pincel_traco') return { name: 'Traço Vivo', cd: BRUSH.trail.cd, cost: BRUSH.trail.cost };
    if (id === 'pincel_tinta') return { name: 'Tinta Branca', cd: BRUSH.ink.cd, cost: BRUSH.ink.cost };
    return null;
  },
  // ------------------------------------------------------------ início comum
  canCast(id, cost) {
    const p = this.player;
    if (p.dead || p.dodge || p.swimming || p.action || p.gatherT > 0) return false;
    if (this.cooldowns[id] > 0) { this.game.ui.toast(`${this.skillDef(id)?.name || 'Habilidade'}: recarregando`); return false; }
    const c = Math.round(cost * (this.stats.costMult || 1));
    if (p.energy < c) { this.game.ui.notEnough('energia'); return false; }
    return c;
  },
  castSecret(i) {
    const list = this.secretList(), s = list[i];
    if (!s) return;
    if (!s.ready) { const S = SECRET_SKILLS[s.id]; this.game.ui.toast(`${S.name}: requer Maestria ${['I', 'II', 'III'][S.tier - 1]}.`); return; }
    const S = SECRET_SKILLS[s.id], cost = this.canCast(s.id, S.cost); if (cost === false) return;
    this.startMoveSkill(s.id, S.mv, S.cd, cost);
  },
  // golpe com eventos (mesmo motor dos kits); online o servidor abre a janela de acertos ao receber 'cast'
  startMoveSkill(id, mv, cd, cost, extra = {}) {
    const p = this.player;
    p.energy -= cost; this.cooldowns[id] = cd;
    if (p.mountId) p.setMount(null);
    if (this.game.net?.isShared()) this.game.net.send({ t: 'cast', skill: id });
    const st = this.stats, s = ++this.swingSeq;
    const reachTo = Math.max(10, ...mv.fx.map((e) => e.range || e.len || e.first || 12));
    const target = extra.target || this.autoTarget(reachTo, 0.9);
    const a = { kind: 'skill', anim: mv.anim, t: 0, dur: mv.dur, speed: 1, windup: mv.windup, strike: mv.strike, lunge: mv.lunge, lungeFrom: mv.lf ?? 0.2, lungeTo: mv.lt ?? 0.55, force: mv.force, events: [], tickers: [], skill: id };
    const ctx = { actor: p, visual: false, target, kind: 'skill', color: this.weaponColor(), a, swing: s, reach: st.reach || 1, startPos: p.pos.clone(), tex: extra.tex || null, ms: mv };
    a.kv = ['#' + id, 0, target ? +target.pos.x.toFixed(1) : null, target ? +target.pos.z.toFixed(1) : null];
    this.msMoves ||= {}; this.msMoves[id] = mv;
    this.scheduleEvents(mv, ctx, a, { k: 'mskill', id, s });
    a.onUpdate = (act, dt) => { const pr = act.t / act.dur; for (const tk of act.tickers) if (pr >= tk.from && pr <= tk.to) tk.fn(dt, pr); };
    p.action = a; this.lastAttackTime = this.game.time;
    this.game.audio.play('magic');
    this.game.ui.log(`Habilidade: ${this.skillDef(id)?.name || id}`);
    return a;
  },
  // ------------------------------------------------------------ Pincel
  castBrush(id) {
    if (id === 'pincel_desenho') {
      if (!this.brush) { if (this.brushLockUntil > performance.now()) { this.game.ui.toast(`Pincel bloqueado por ${Math.ceil((this.brushLockUntil - performance.now()) / 1000)} s.`, 'red'); return; } this.game.ui.openPainter?.(); return; }
      const cost = this.canCast(id, this.brush.cost); if (cost === false) return;
      return this.startMoveSkill(id, this.brush.mv, this.brush.cd, cost, { tex: this.brush.tex });
    }
    if (id === 'pincel_tinta') { const cost = this.canCast(id, BRUSH.ink.cost); if (cost === false) return; this.inkHits = new Set(); return this.startMoveSkill(id, INK_MOVE, BRUSH.ink.cd, cost, { target: this.inkPlayerTarget() }); }
    if (id === 'pincel_traco') {
      if (this.myTrail) return;
      const cost = this.canCast(id, BRUSH.trail.cost); if (cost === false) return;
      this.player.energy -= cost; this.cooldowns[id] = BRUSH.trail.cd;
      if (this.game.net?.isShared()) this.game.net.send({ t: 'trail' });
      this.myTrail = this.startTrailLine(this.player, true);
      this.game.ui.toast('Traço Vivo: ande desenhando! Reta = parede de chamas · Círculo = cura.');
    }
  },
  // desenho recebido (servidor ou interpretação local) → habilidade 1 até trocar de arma
  setBrushSkill(d) {
    this.brushUid = this.game.inventory.equipment.weapon?.uid;
    this.brush = { name: d.name || 'Obra-Prima', frase: d.frase || '', mv: normMove(d.mv), cd: d.cd, cost: d.cost, tex: d.tex || textureFromDataUrl(d.img), img: d.img };
    this.msMoves ||= {}; this.msMoves.pincel_desenho = this.brush.mv;
    this.game.ui.updateSkillbar?.(true);
  },
  clearBrushSkill() { this.brush?.tex?.dispose?.(); this.brush = null; this.game.ui.updateSkillbar?.(true); },
  // modo offline: interpretação local (sem IA) — o desenho fica só no seu jogo
  localBrush(draft, text) {
    if (localBadWords(text)) return { ok: false, reason: 'A descrição tem palavras ofensivas.' };
    const spec = localInterpret(text);
    const B = buildBrushMove(spec, { dmg: draft.dmg, maxDmg: draft.maxDmg, status: draft.status });
    return { ok: true, name: spec.nome || 'Obra-Prima', frase: '', mv: B.mv, cd: B.cd, cost: B.cost, spec: B.spec };
  },
  punishLocal(reason) {
    const p = this.player, st = this.stats, dmg = Math.round(st.maxHp * BRUSH.punish.hpFrac);
    p.hp = Math.max(1, p.hp - dmg); this.game.effects.text(p.pos, '-' + dmg, 'pdmg'); this.game.ui.flashDamage?.();
    this.brushLockUntil = performance.now() + BRUSH.punish.lockMs;
    this.game.ui.toast(`Conteúdo inapropriado: ${reason || ''} −${dmg} de vida e Pincel bloqueado por 1 minuto.`, 'red');
  },
  // ------------------------------------------------------------ Traço Vivo: linha preta atrás de quem desenha (3 s)
  startTrailLine(actor, mine) {
    const T = { actor, mine, t: 0, pts: [], mesh: null, segs: [] };
    (this.trails ||= []).push(T);
    return T;
  },
  updateTrails(dt) {
    // o desenho vale até trocar de arma (online o servidor também avisa)
    if (this.brush && this.game.inventory.equipment.weapon?.uid !== this.brushUid) { this.clearBrushSkill(); this.game.ui.toast('Pincel guardado: o desenho foi apagado.'); }
    if (!this.trails) return;
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const T = this.trails[i], a = T.actor; T.t += dt;
      if (T.t <= BRUSH.trail.secs) {
        const last = T.pts[T.pts.length - 1], p = a.pos;
        if (!last || Math.hypot(p.x - last[0], p.z - last[1]) > 0.25) {
          T.pts.push([p.x, p.z]);
          if (last) {
            const y = this.groundY ? this.groundY(p.x, p.z) : p.y;
            const L = Math.hypot(p.x - last[0], p.z - last[1]);
            const seg = new THREE.Mesh(new THREE.PlaneGeometry(0.32, L + 0.12), new THREE.MeshBasicMaterial({ color: 0x0a0a0f, transparent: true, opacity: 0.92, depthWrite: false }));
            seg.rotation.x = -Math.PI / 2; seg.rotation.z = -Math.atan2(p.x - last[0], p.z - last[1]);
            seg.position.set((p.x + last[0]) / 2, y + 0.06, (p.z + last[1]) / 2);
            this.game.scene.add(seg); T.segs.push(seg);
          }
        }
      }
      if (T.t > BRUSH.trail.secs && !T.done) {
        T.done = true;
        // offline: o próprio jogo reconhece o desenho; online espera o servidor ('trailfx')
        if (T.mine && !this.game.net?.isShared()) this.onTrailFx({ local: true, ...classifyTrail(T.pts) });
      }
      if (T.t > BRUSH.trail.secs + 0.8) { for (const s of T.segs) { this.game.scene.remove(s); s.geometry.dispose(); } this.trails.splice(i, 1); if (T === this.myTrail) this.myTrail = null; }
      else if (T.t > BRUSH.trail.secs) for (const s of T.segs) s.material.opacity = Math.max(0, 0.92 * (1 - (T.t - BRUSH.trail.secs) / 0.8));
    }
  },
  // resultado do Traço Vivo (do servidor, ou local quando offline). m.id = autor (online)
  onTrailFx(m) {
    const net = this.game.net, mine = !!(m.local || m.mine);
    const actor = mine ? this.player : net?.remotes?.get(m.id);
    const fx = this.game.effects;
    if (m.kind === 'line') {
      const len = m.len, ang = m.ang;
      const mv = normMove(TRAIL_WALL(len, 0.55));
      const pos = v3(m.cx, 0, m.cz); pos.y = this.groundY(pos.x, pos.z);
      const ctx = { actor: actor || this.player, visual: !mine, target: null, kind: 'skill', color: 0xff6a2a, reach: 1 };
      this.msMoves ||= {}; if (mine) this.msMoves.pincel_traco = mv;
      this.spawnFieldAt(mv.fx[0], { k: 'mskill', id: 'pincel_traco', s: ++this.swingSeq, e: 0 }, ctx, pos, ang - Math.PI / 2);
      if (mine) this.game.ui.toast('Reta perfeita! Parede de chamas!');
      this.game.audio.play('fire');
    } else if (m.kind === 'circle') {
      const pos = v3(m.cx, 0, m.cz); pos.y = this.groundY(pos.x, pos.z);
      fx.beam(pos, 0xfff0a0, 1.4, Math.max(1.2, (m.r || 2) * 0.6)); fx.ring(pos, 0xfff0a0, m.r || 2, 0.8);
      fx.burst(pos.clone().setY(pos.y + 1), 0xfff0a0, 30, 4, 0.5, -2);
      this.game.audio.play('heal');
      if (mine && m.local) { const p = this.player, n = Math.round(this.stats.maxHp * BRUSH.trail.heal); p.hp = Math.min(this.stats.maxHp, p.hp + n); fx.text(p.pos, '+' + n, 'heal'); }
      if (mine) this.game.ui.toast('Círculo fechado! Um raio de luz cura você.');
    } else if (mine) this.game.ui.toast('O traço não virou nada: faça uma reta ou feche um círculo.');
  },
  spawnFieldAt(ev, src, ctx, pos, facing) {
    this.fields ||= [];
    const fake = { pos, facing, weaponMesh: null };
    const f = { ev, src, ctx, pos: pos.clone(), t: 0, dur: ev.dur || 2, every: (ev.dur || 2) / (ev.ticks || 1), next: 0.15, tick: 0, shared: { tick: 0 }, facing, dir: v3(Math.sin(facing), 0, Math.cos(facing)), parts: this.fieldMesh(ev, pos, fake) };
    this.fields.push(f);
  },
  // ------------------------------------------------------------ Tinta Branca em jogadores
  // mira: jogador à frente (cone de ~40°) tem preferência sobre criaturas
  inkPlayerTarget() {
    const net = this.game.net; if (!net?.isShared() || !net.remotes) return null;
    const p = this.player; let best = null, bd = BRUSH.ink.range;
    for (const r of net.remotes.values()) {
      if (r.dead) continue;
      const dx = r.pos.x - p.pos.x, dz = r.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      let da = Math.atan2(dx, dz) - p.facing; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      if (d < bd && Math.abs(da) < 0.7) { bd = d; best = r; }
    }
    return best ? { alive: true, pos: best.pos, height: 1.8, remote: best } : null;
  },
  inkCheckPlayers(pr) {
    const net = this.game.net; if (!net?.isShared() || !net.remotes) return false;
    for (const [id, r] of net.remotes) {
      if (this.inkHits?.has(id) || r.dead) continue;
      // teste varrido: o trecho percorrido neste quadro passa perto do jogador? (FPS baixo = passos grandes)
      const q = pr.mesh.position, a = pr._lp || q, sx = q.x - a.x, sz = q.z - a.z, L2 = sx * sx + sz * sz;
      const k = L2 > 1e-6 ? Math.max(0, Math.min(1, ((r.pos.x - a.x) * sx + (r.pos.z - a.z) * sz) / L2)) : 1;
      const cx = a.x + sx * k, cz = a.z + sz * k, cy = a.y + (q.y - a.y) * k;
      if (Math.hypot(r.pos.x - cx, r.pos.z - cz) < 1.0 && Math.abs(r.pos.y + 1 - cy) < 1.8) { (this.inkHits ||= new Set()).add(id); net.send({ t: 'phit', id }); this.game.effects.burst(q, 0xffffff, 24, 4, 0.4); return true; }
    }
    return false;
  },
  // golpes especiais de outros jogadores (só visual)
  replayMove(actor, kv) {
    const id = String(kv[0]).slice(1);
    const mv = SECRET_SKILLS[id]?.mv || (id === 'pincel_tinta' ? INK_MOVE : id === 'pincel_desenho' ? actor.brushMv : null);
    if (!mv) return;
    const tpos = Number.isFinite(kv[2]) && Number.isFinite(kv[3]) ? v3(kv[2], this.groundY(kv[2], kv[3]), kv[3]) : null;
    if (tpos && Math.hypot(tpos.x - actor.pos.x, tpos.z - actor.pos.z) > 40) return;
    const ctx = { actor, visual: true, target: null, tpos, kind: 'skill', color: 0xffffff, reach: 1, startPos: actor.pos.clone(), tex: id === 'pincel_desenho' ? actor.brushTex : null };
    const it = actor.equipment?.weapon && ITEMS[actor.equipment.weapon.id]; if (it) ctx.color = it.glowColor ?? it.color ?? 0xffffff;
    for (const ev of mv.fx) {
      if (ev.t === 'dash' || ev.t === 'glow') continue;
      const times = ev.t === 'flurry' ? Array.from({ length: ev.n }, (_, k) => ev.at + (ev.to - ev.at) * (ev.n === 1 ? 0 : k / (ev.n - 1))) : [ev.at];
      times.forEach((at, k) => this.later(at * mv.dur / 1.05, () => (ev.t === 'flurry' ? this.evMelee(ev, null, ctx, k) : this.runEvent(ev, null, ctx))));
    }
  },
  // ------------------------------------------------------------ cegueira (Tinta Branca de outro jogador)
  blind(secs, by) {
    let el = document.getElementById('blindfx');
    if (!el) { el = document.createElement('div'); el.id = 'blindfx'; document.body.appendChild(el); }
    el.classList.remove('off'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(this._blindT); this._blindT = setTimeout(() => { el.classList.remove('on'); el.classList.add('off'); }, secs * 1000);
    this.game.ui.toast(`${by || 'Alguém'} jogou tinta branca em você!`);
  },
};
