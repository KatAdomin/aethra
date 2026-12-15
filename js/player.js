// player.js — personagem controlável: física (gravidade, pulo, esquiva, nado, colisões),
// aparência customizável, equipamentos visíveis e animação procedural com transições.
import { buildSigHelmet, sigHelmetShowsHair, sigChestBase, buildSigChest, buildSigGloves, buildSigLegs, buildSigBoots } from './models5.js';
import * as THREE from './lib/three.module.min.js';
import { buildHumanoid, buildWeapon, buildHelmet, buildArmorParts, optimizeRig } from './models.js';
import { clamp, damp, dampAngle, lerp, angleDiff } from './utils.js';
import { buildBoat, animateBoat, disposeBoat } from './boat3d.js';
import { hullOf, WHIRLPOOL, seatWorld } from './content/boats.js';
import { isArchiRegion } from './content/archipelago.js';
import { ITEMS } from './data.js';
import { buildRace, animateRace } from './races3d.js';
import { SEA } from './world.js';
import { bowPull } from './models8.js';
import { Chain } from './chain.js';
import { buildWeapon2, buildHelmet2, buildArmor2, buildAccessories, HELMET_SHOWS_HAIR, gripOf } from './models2.js';
import { SKIN_COLORS, HAIR_COLORS, OUTFIT_COLORS, HAIR_STYLES, humanoidOpts, applyCosmetics, buildMount, animateMount } from './look3.js';
import { MOUNTS, MOUNT_BLOCKED_REGIONS } from './data.js';
import { onHeroReady, makeHero, disposeHero, play as heroPlay, heroHold, holdDef, setHeroColors, heroKind } from './hero.js';
import { heroArmor, clearHeroArmor, heroLook, animateHeroLook } from './heroArmor.js';
import { holdName } from './content/heroHolds.js';
import { warpTime, twoBoneIK, ikWin, bodyCaps, keepOutOfBody, weaponSpan } from './heroAnims.js';
import { pickHeroClip, heroFamily } from './content/heroClips.js';
const _ikT = new THREE.Vector3(), _ikP = new THREE.Vector3();
const _cc = Array.from({ length: 6 }, () => new THREE.Vector3());
// coxas, canelas e braços (raio em metros, já com a espessura da corrente)
const CHAIN_LIMBS = [['LeftUpLeg', 'LeftLeg', 0.11], ['RightUpLeg', 'RightLeg', 0.11], ['LeftLeg', 'LeftFoot', 0.09], ['RightLeg', 'RightFoot', 0.09], ['LeftArm', 'LeftForeArm', 0.07], ['RightArm', 'RightForeArm', 0.07]];
const _cA = new THREE.Vector3(), _cB = new THREE.Vector3();
const _carryQ = new THREE.Quaternion(), _zAxis = new THREE.Vector3(0, 0, 1);
// 4.8.2: inclinação da arma na mão ao andar/parar (graus; + ponta para baixo, - ponta para cima)
const CARRY_MODEL = { lantern: 88, bell: 88, censer: 88, whip: 80, sling: 85, flail: 70, harp: -80, umbrella: -85, flute: -10, crossbow: 0, cards: 0, bombs: 0, conch: 0, hourglass: 0, mirror: 0, voidorb: 0, bow: -80, longbow: -80, sunbow: -80, windbow: -80, drums: 0, firegloves: 0, gauntlets: 0, skygauntlets: 0, claws: 0, jackalclaws: 0 };
function carryDegOf(w, grip) {
  if (!w) return 0;
  if (w.model && CARRY_MODEL[w.model] !== undefined) return CARRY_MODEL[w.model];
  return grip === 'staff' || grip === 'pole' ? -84 : grip === 'two' ? -50 : grip === 'orb' ? 0 : 28;
}

const PI = Math.PI;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeIn = (t) => t * t;

export { SKIN_COLORS, HAIR_COLORS, OUTFIT_COLORS, HAIR_STYLES };

const SPIN_ANIMS = { spin: 1, sweep: 1, reap: 1, reapL: 1, whirl: 1 };

export class Player {
  constructor(game) {
    this.game = game;
    this.root = new THREE.Group();
    this.pos = this.root.position;
    this.vel = new THREE.Vector3();
    this.facing = PI;
    this.onGround = true; this.swimming = false;
    this.action = null; this.dodge = null; this.iframe = 0;
    this.hurtT = 0; this.dead = false; this.blocking = false; this.blockStart = 0;
    this.gatherT = 0; this.phase = 0; this.speed2d = 0;
    this.hp = 100; this.energy = 60; this.lastHitTime = -99;
    this.pose = {}; this.spin = 0;
    this.buffs = {}; this.buffInfo = {}; this.shield = 0;
    this.radius = 0.45;
    game.scene.add(this.root);
  }
  setAppearance(app) {
    // 4.2: a raça vem junto da aparência (ou fica a última conhecida, ex.: prévia da aba Visual)
    const race = app.race || this.raceId || 'humano'; this.raceId = race;
    app = { ...app, race }; this.appearance = app;
    if (this.model) this.root.remove(this.model);
    const o = humanoidOpts(app); this.heroSkin = o.skin;
    this.model = buildHumanoid(o);
    this.raceAnim = buildRace(this.model, this.model.userData.parts, app, o.skin, o.hair);
    optimizeRig(this.model);
    this.P = this.model.userData.parts;
    this.root.add(this.model);
    this.pose = {};
    if (this.hero) { clearHeroArmor(this.hero); disposeHero(this.hero); this.hero = null; }
    if (this.equipment) this.refreshEquipment(this.equipment);
    this.attachHero();
  }
  // ---- 4.7: modelo de teste (.glb). Fica por cima do boneco antigo, que continua lá, invisível.
  heroWanted() { return this.game.settings?.heroTest !== false; }
  attachHero() {
    if (!this.heroWanted() || !this.model) return;
    const m = this.model, kind = heroKind(this.appearance || {}); // 4.11: corpo feminino ou masculino
    onHeroReady(() => {
      if (this.model !== m || this.hero || !this.heroWanted()) return;
      this.hero = makeHero(kind); if (!this.hero) return;
      setHeroColors(this.hero, this.heroSkin, this.appearance); // 4.11: cores escolhidas
      m.add(this.hero.holder);
      this.heroSync();
    }, kind);
  }
  // esconde o boneco antigo e passa a arma para as mãos do modelo novo
  heroSync() {
    const h = this.hero; if (!h || !this.model) return;
    // 4.8.2: tira das mãos a arma anterior (antes a espada ficava na mão ao trocar de arma)
    for (const [hand, keep] of [[h.handR, this.weaponMesh], [h.handL, this.offMesh]]) for (const c of [...hand.children]) if (c !== keep) hand.remove(c);
    if (this.weaponMesh) h.handR.add(this.weaponMesh);
    if (this.offMesh) h.handL.add(this.offMesh);
    for (const c of this.model.children) if (c !== h.holder) c.traverse((o) => { if (o.isMesh || o.isSprite || o.isPoints || o.isLine) o.visible = false; });
    // 4.13: cabelo e traços da raça moldados na cabeça e no corpo novos (antes da armadura: o capacete corta o cabelo)
    const app = this.appearance || {};
    heroLook(h, { hair: app.hairStyle ?? 0, race: this.raceId || 'humano', skin: this.heroSkin, hairColor: HAIR_COLORS[app.hairColor ?? 1] ?? HAIR_COLORS[1] });
    // 4.12: armaduras moldadas no corpo novo (capacete, peitoral, luvas, perneiras e botas acompanham cada animação)
    heroArmor(h, this.equipment || {}, ITEMS);
  }
  // painel de teste: força uma animação (volta ao automático ao andar, atacar ou esquivar)
  heroForce(name) { if (!this.hero) return false; this.hero.forced = name || null; this.hero.forcedAt = this.game.time; return true; }
  heroAnimate(dt) {
    const h = this.hero, sp = this.speed2d || 0, act = this.action, made = h.made || {};
    if (h.forced && (sp > 0.6 || act || this.dodge) && this.game.time - (h.forcedAt || 0) > 0.3) h.forced = null;
    let clip = 'Idle_6', ts = 1, tilt = 0, lie = 0, restartKey = null, drive = null, gallop = 0, up = null, upT = null;
    if (h.forced) { clip = h.forced; }
    else if (this.dead) { lie = 1; }
    else if (this.dodge) {
      restartKey = this.dodge;
      // 4.8: rolamento feito à mão, no tempo exato da esquiva
      if (made.rolamento) { clip = 'rolamento'; drive = clamp(this.dodge.t / (this.dodge.dur || 0.5), 0, 1) * made.rolamento.duration; }
      else { clip = 'Standard_Forward_Charge_inplace'; ts = 0.63 / Math.max(0.15, this.dodge.dur || 0.45); }
    }
    else if (this.mountId && this.mountMesh && made.montaria) {
      // 4.8: sentada na sela; com o animal andando mistura o galope, no ritmo das patas
      clip = 'montaria';
      const U = this.mountMesh.userData; gallop = made.galope ? clamp((U.spd || 0) / 6, 0, 1) : 0;
      h.gallopT = ((((U.ph || 0) % (PI * 2)) + PI * 2) % (PI * 2)) / (PI * 2);
    }
    else if (this.blocking && made.defesa) { clip = 'defesa'; if (sp > 0.5 && h.actions.defesa_up) { up = 'defesa_up'; upT = null; } }
    else if (this.boatMesh || this.mountId || this.gatherT > 0 || this.blocking) clip = 'Idle_6';
    else if (this.swimming) { clip = 'Walking'; ts = 0.7; tilt = 1.15; }
    else if (!act && made.esperar_arma && this.game.combat?.weaponAway?.(this)) {
      // 4.9: a arma está voando — puxa a corrente (kusarigama) ou espera com a mão pronta para pegar
      clip = this.wmodel === 'kusarigama' && made.esperar_corrente ? 'esperar_corrente' : 'esperar_arma';
      if (sp > 0.5 && h.actions[clip + '_up']) { up = clip + '_up'; upT = null; }
    }
    else if (act) {
      restartKey = act;
      const name = pickHeroClip(act.anim, heroFamily(this.wtype, this.grip, this.wmodel), act.kind), c = name && made[name];
      if (c) {
        // o golpe do jogo dá o dano em "hitAt" (fração do golpe): a animação estica/encolhe para a lâmina chegar lá nessa hora
        let hitAt = act.strike ?? 0.5;
        if (act.events?.length) hitAt = Math.min(...act.events.map((e) => e.at));
        hitAt = clamp(hitAt, 0.12, 0.92);
        const w = clamp(act.windup ?? hitAt * 0.7, 0.05, hitAt * 0.92);
        clip = name; drive = warpTime(clamp(act.t / (act.dur || 0.6), 0, 1), { windup: w, strike: hitAt }, c.userData.def);
        // 4.8.1: golpeando enquanto anda/corre, as pernas andam de verdade e o golpe fica da cintura para cima
        const pr = act.t / (act.dur || 0.6), lunging = act.lunge && pr > (act.lungeFrom ?? 0.15) && pr < (act.lungeTo ?? 0.5);
        const walkSp = this.remote ? (lunging ? 0 : sp) : (this.moveIntent || 0);
        if (walkSp > 0.8 && h.actions[name + '_up'] && this.onGround) { up = name + '_up'; upT = drive; }
      } else { clip = 'Standard_Forward_Charge_inplace'; ts = 0.63 / Math.max(0.2, act.dur || 0.6); }
    }
    else if (!this.onGround) { clip = 'Jump_Over_Obstacle_2_inplace'; restartKey = this._airKey ||= {}; }
    else if (sp > 0.4) {
      const running = sp > this.stats.moveSpeed * 1.2;
      clip = running ? 'Running' : 'Walking'; ts = running ? clamp(sp / 7, 0.8, 1.5) : clamp(sp / 3.4, 0.6, 1.6);
    }
    if (this.onGround && !this.swimming) this._airKey = null;
    // 4.10: jeito próprio de segurar cada arma (parada, andando e correndo): a locomoção sem os braços da máscara
    // + a pose de segurar só nos braços
    let hold = null;
    if (!h.forced && !act && !this.dead && !this.dodge && (clip === 'Idle_6' || clip === 'Walking' || clip === 'Running')) {
      const hn = holdName(this.wmodel, this.wtype), hd = hn && holdDef(hn);
      if (hd && h.actions[clip + '_m' + hd.mask] && heroHold(h, hn)) { clip = clip + '_m' + hd.mask; hold = hn; }
    }
    if (h.holdName && h.holdName !== hold) { const o = h.actions[h.holdName]; h.holdW = damp(h.holdW || 0, 0, 14, dt); o.setEffectiveWeight(h.holdW); if (h.holdW < 0.02 || hold) { o.stop(); h.holdName = null; if (!hold) h.holdW = 0; } }
    if (hold) {
      const u = h.actions[hold];
      if (h.holdName !== hold) { u.reset(); u.play(); h.holdName = hold; }
      u.enabled = true; u.paused = false; h.holdW = damp(h.holdW || 0, 1, 14, dt); u.setEffectiveWeight(h.holdW);
    }
    const defName = clip; // animação que define a pose dos braços (para a mão esquerda no cabo)
    if (up) {
      const running = sp > this.stats.moveSpeed * 1.2;
      clip = running ? 'Running_legs' : 'Walking_legs'; ts = running ? clamp(sp / 7, 0.8, 1.5) : clamp(sp / 3.4, 0.6, 1.6);
      if (!h.actions[clip]) { clip = defName; up = null; }
      restartKey = null; drive = null;
    }
    const restart = restartKey && restartKey !== h.key; if (restartKey) h.key = restartKey; else h.key = null;
    const a = heroPlay(h, clip, restart ? 0.08 : 0.2, restart);
    if (a) {
      a.timeScale = ts;
      if (drive != null) { a.paused = true; a.time = drive; }
      else if (made[clip]) a.paused = false;
      else {
        // no painel de teste, pulo e investida repetem sem parar; no jogo tocam uma vez
        const once = !h.forced && (clip === 'Jump_Over_Obstacle_2_inplace' || clip === 'Standard_Forward_Charge_inplace');
        if (once !== (a.loop === THREE.LoopOnce)) { a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); if (!once) { a.paused = false; a.enabled = true; a.play(); } }
      }
    }
    // galope por cima da pose sentada
    const g = h.actions.galope;
    if (g) {
      if (clip === 'montaria' && !h.forced) {
        if (!g.isScheduled()) { g.reset(); g.play(); }
        g.enabled = true; g.paused = true; g.time = (h.gallopT || 0) * g.getClip().duration;
        h.gW = damp(h.gW || 0, gallop, 6, dt); g.setEffectiveWeight(h.gW); a?.setEffectiveWeight(1 - h.gW * 0.999);
      } else if (g.isScheduled() && h.cur !== 'galope') { h.gW = 0; g.stop(); }
    }
    // parte de cima (golpe ou defesa) por cima das pernas andando
    if (h.upName && h.upName !== up) { const o = h.actions[h.upName]; if (up) o.stop(); else { h.upW = damp(h.upW || 0, 0, 14, dt); o.setEffectiveWeight(h.upW); if (h.upW < 0.02) { o.stop(); h.upName = null; } } }
    if (up) {
      const u = h.actions[up];
      if (h.upName !== up) { u.reset(); u.play(); h.upName = up; h.upW = 0; }
      u.enabled = true;
      if (upT != null) { u.paused = true; u.time = upT; } else u.paused = false;
      h.upW = damp(h.upW || 0, 1, 14, dt); u.setEffectiveWeight(h.upW);
      // o golpe inteiro (se ainda estiver saindo) acompanha o mesmo tempo
      if (upT != null && h.actions[defName]) h.actions[defName].time = upT;
    }
    h.mixer.update(dt);
    animateHeroLook(h, dt, sp); // 4.13: cauda balança, asas batem, orbes giram
    // 4.10: a arma não atravessa o corpo dela — o pulso gira o mínimo para a lâmina/haste passar por fora
    this.keepWeaponOut(h);
    // armas de duas mãos, hastes e cajados: a mão esquerda vai ao cabo nas animações que pedem
    const def = made[defName]?.userData?.def, two = this.grip === 'two' || this.grip === 'pole' || this.grip === 'staff';
    // 4.9: lhIK = ponto da arma onde a mão esquerda apoia (besta)
    const lh = def?.lhIK && this.weaponMesh ? def.lhIK : null;
    const ph = def && made[defName] ? (up ? upT : drive) : null, phase = ph != null ? ph / made[defName].duration : -1;
    // 4.10: lhIKWin = só em parte do golpe (arco: a mão do arco acompanha a flecha enquanto puxa)
    const lhW = lh ? ikWin(def, phase) : 0;
    // durante um golpe de duas mãos a mão esquerda segue o golpe (não a pose de segurar que está saindo)
    const atk = (def?.twoHand && two) || lh;
    const hIK = !atk && h.holdName && this.weaponMesh ? holdDef(h.holdName)?.lhIK : null;
    h.ikW = def?.lhIKWin && lh ? lhW : hIK ? (h.holdW || 0) : damp(h.ikW || 0, atk ? 1 : 0, 12, dt);
    h.holder.updateMatrixWorld(true);
    if (h.ikW > 0.02 && h.bones.LeftArm && h.bones.LeftForeArm && h.bones.LeftHand) {
      const d = this.grip === 'pole' ? 0.42 : this.grip === 'staff' ? 0.32 : 0.17;
      const ik = lh || hIK; const tgt = ik ? this.weaponMesh.localToWorld(_ikT.set(ik[0], ik[1], ik[2])) : h.handR.localToWorld(_ikT.set(0, -d, 0));
      twoBoneIK(h.bones.LeftArm, h.bones.LeftForeArm, h.bones.LeftHand, tgt, h.holder.localToWorld(_ikP.set(0.7, 0.5, -0.4)), h.ikW);
    }
    // 4.9: arco — a mão direita puxa a corda; ao soltar, a flecha sai da mão e só volta quando ela pega outra
    const bow = this.offMesh?.userData?.bow ? this.offMesh : null;
    if (bow) {
      const pulling = def?.family === 'arco' && phase > 0.2 && phase < def.s && this.weaponMesh;
      if (pulling) { h.holder.updateMatrixWorld(true); bowPull(bow, this.weaponMesh.getWorldPosition(_ikP)); } else bowPull(bow, null);
    }
    const hideArrow = !!(def?.arrowOff && phase >= def.arrowOff[0] && phase <= def.arrowOff[1]);
    if (this.weaponMesh && hideArrow !== !!h.arrowHid) { this.weaponMesh.visible = !hideArrow; h.arrowHid = hideArrow; }
    // 4.8.2: jeito de carregar cada arma quando nenhum golpe feito à mão está tocando
    // (cajado e lança em pé, montante inclinado, lanterna pendurada...); some suavemente ao golpear
    const handMade = !!made[defName];
    h.carryW = damp(h.carryW ?? 1, handMade || h.holdName || h.forced && made[h.forced] ? 0 : 1, 10, dt);
    const ang = (this.carryDeg || 0) * h.carryW * PI / 180;
    for (const hand of [h.handR, h.handL]) {
      const b = hand.userData.base; if (!b) continue;
      if (hand.userData.ang !== ang) { hand.quaternion.copy(b).multiply(_carryQ.setFromAxisAngle(_zAxis, ang)); hand.userData.ang = ang; }
    }
    h.holder.rotation.x = damp(h.holder.rotation.x, lie ? -PI / 2 : tilt, 8, dt);
    h.holder.position.y = damp(h.holder.position.y, lie ? 0.25 : tilt ? 0.55 : 0, 8, dt);
    h.holder.position.z = damp(h.holder.position.z, tilt ? -0.5 : 0, 8, dt);
  }
  keepWeaponOut(h) {
    if (!h.bones || h.forced) return;
    const n = bodyCaps(h.bones, h.bodyMul); if (!n) return;
    h.holder.updateMatrixWorld(true);
    for (const [mesh, holder, hand] of [[this.weaponMesh, h.handR, h.bones.RightHand], [this.offMesh, h.handL, h.bones.LeftHand]]) {
      if (!mesh || !mesh.visible || mesh.parent !== holder || !hand) continue;
      const sp = weaponSpan(holder, mesh); if (!sp || sp[3] < 0.3) continue; // peças pequenas (orbe, luva) não precisam
      keepOutOfBody(h.bones, n, holder, hand, sp[0], sp[1], sp[2]);
    }
  }
  refreshEquipment(eq) {
    this.equipment = eq;
    if (!this.P) return;
    const P = this.P;
    P.weaponSocket.clear(); P.offSocket.clear(); P.helmet.clear();
    const w = eq.weapon ? ITEMS[eq.weapon.id] : null;
    this.wtype = w ? w.wtype : 'none';
    this.grip = gripOf(w);
    this.wmodel = w?.model || null;
    // 4.9: kusarigama tem corrente de verdade (física) entre a foice e o peso
    const chained = this.wmodel === 'kusarigama' || this.wmodel === 'anchor';
    if (this.chain && !chained) this.disposeChain();
    if (!this.chain && chained && this.game?.scene) { this.chain = new Chain(this.game.scene); this.chain.ground = (x, z) => this.game.world.getHeight(x, z); }
    this.carryDeg = carryDegOf(w, this.grip);
    this.offMesh = null;
    if (w) {
      const glow = w.rarity === 'raro' || w.rarity === 'epico' || w.rarity === 'lendario' || (eq.weapon.up || 0) >= 3;
      this.weaponMesh = w.model ? buildWeapon2(w, glow) : buildWeapon(w.wtype, w.color, glow);
      // cajados e hastes: a mão segura mais acima, a ponta de baixo fica perto do chão
      this.weaponMesh.position.y = this.grip === 'staff' ? -0.38 : this.grip === 'pole' ? -0.5 : 0;
      P.weaponSocket.add(this.weaponMesh);
      if (this.weaponMesh.userData.off) { this.offMesh = this.weaponMesh.userData.off; P.offSocket.add(this.offMesh); }
    } else this.weaponMesh = null;
    const h = eq.helmet ? ITEMS[eq.helmet.id] : null;
    if (h) P.helmet.add(h.sig ? buildSigHelmet(h) : h.model ? buildHelmet2(h) : buildHelmet(eq.helmet.id, h.color));
    P.hairGroup.visible = !P.noHair && (!h || eq.helmet.id === 'coroa_ossos' || !!HELMET_SHOWS_HAIR[eq.helmet.id] || (h.sig && sigHelmetShowsHair(h)));
    const a = eq.armor ? ITEMS[eq.armor.id] : null;
    buildArmorParts(P, a && !a.model ? eq.armor.id : null, a ? a.color : 0);
    if (P.skirtArmor) P.skirtArmor.clear();
    if (a && a.sig) { const base = sigChestBase(a); if (base) buildArmor2(P, { ...a, model: base }); else buildSigChest(P, a); }
    else if (a && a.model) buildArmor2(P, a);
    // 4.0: luvas, perneiras e botas (peças de assinatura)
    buildSigGloves(P, eq.gloves ? ITEMS[eq.gloves.id] : null);
    buildSigLegs(P, eq.legs ? ITEMS[eq.legs.id] : null);
    buildSigBoots(P, eq.boots ? ITEMS[eq.boots.id] : null);
    buildAccessories(P, eq, ITEMS);
    this.cosFx = applyCosmetics(P, this.appearance || {}, this.extra3 || {});
    this.model.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    if (this.hero) this.heroSync();
  }
  // Extras 3.0: especialização (aura), título
  setExtras(extra = {}) {
    this.extra3 = extra; if (!this.P) return;
    this.cosFx = applyCosmetics(this.P, this.appearance || {}, extra);
    // 4.16.1: com o modelo novo, os enfeites refeitos do boneco antigo (penteado extra, aura...) ficam escondidos
    // (antes apareciam bolas do penteado antigo por cima do cabelo novo)
    if (this.hero && this.P.cos3) this.P.cos3.traverse((o) => { if (o.isMesh || o.isSprite || o.isPoints || o.isLine) o.visible = false; });
  }
  // ---- Montarias: só visual + velocidade; bloqueadas em masmorras, na água e em combate
  canMount() {
    const g = this.game;
    if (MOUNT_BLOCKED_REGIONS.includes(g.world?.id) || g.world?.isDungeon) return 'Montarias não podem entrar em masmorras.';
    if (this.swimming) return 'Não é possível montar na água.';
    if (this.dead || this.action) return 'Agora não.';
    if (g.time - this.lastHitTime < 4 || g.time - (g.combat.lastAttackTime || -99) < 3) return 'Não é possível montar em combate.';
    return null;
  }
  setMount(id) {
    if (this.mountId === id) return;
    if (this.mountMesh) { this.root.remove(this.mountMesh); this.mountMesh.traverse((o) => o.geometry?.dispose?.()); this.mountMesh = null; }
    this.mountId = id && MOUNTS[id] ? id : null;
    if (this.mountId) { this.mountMesh = buildMount(this.mountId); this.root.add(this.mountMesh); this.game.effects?.burst?.(this.pos.clone().setY(this.pos.y + 1), MOUNTS[this.mountId].glow || 0xffffff, 16, 3); }
    if (this.model) this.model.position.y = this.mountMesh ? this.mountMesh.userData.seat - 0.6 : 0;
    if (!this.remote) this.game.ui?.updateMountBtn?.(); // botão Montar / Desmontar
  }
  // ---- 4.6: Barco. No Mar Aberto o personagem fica ao leme do seu barco (o mesmo para os outros jogadores).
  setBoat(cfg) {
    if ((this.boatCfg || null) === (cfg || null)) return;
    if (this.boatMesh) { this.root.remove(this.boatMesh); disposeBoat(this.boatMesh); this.boatMesh = null; }
    this.boatCfg = cfg || null; this.boatSpeed = 0; this.cinematic = null;
    if (cfg) {
      if (this.mountId) this.setMount(null);
      const b = buildBoat(cfg), u = b.userData; b.position.z = -u.helmZ + 0.2; this.root.add(b); this.boatMesh = b; this.boatHull = hullOf(cfg);
      if (this.model) this.model.position.y = u.helmY;
    } else if (this.model) this.model.position.y = this.mountMesh ? this.mountMesh.userData.seat - 0.6 : 0;
  }
  updateBoat(dt, input, cam) {
    const g = this.game, w = g.world, H = this.boatHull, now = g.time;
    this.boatT = (this.boatT || 0) + dt;
    input.consume('dodge'); input.consume('jump'); input.consume('mount');
    this.action = null; this.dodge = null; this.blocking = false; this.swimming = false; this.onGround = true;
    if (this.cinematic) return this.updateCinematic(dt);
    const f = cam.forward();
    let mx = f.x * input.move.y + -f.z * input.move.x, mz = f.z * input.move.y + f.x * input.move.x;
    const mag = Math.min(1, Math.hypot(mx, mz));
    let thrust = 0, turn = 0;
    if (mag > 0.08 && !this.dead) {
      const d = angleDiff(this.facing, Math.atan2(mx, mz)), step = H.turn * dt;
      turn = clamp(d, -step, step); this.facing += turn;
      thrust = mag * clamp(Math.cos(d), 0.2, 1);
    }
    const target = H.speed * (input.run ? 1.12 : 1) * thrust;
    this.boatSpeed = damp(this.boatSpeed || 0, target, target > this.boatSpeed ? 0.9 : 0.55, dt);
    let vx = Math.sin(this.facing) * this.boatSpeed, vz = Math.cos(this.facing) * this.boatSpeed;
    const cur = w.currentAt?.(this.pos.x, this.pos.z);
    if (cur) { vx += cur.x; vz += cur.z; if (cur.core) g.onWhirlpool?.(); }
    const px = this.pos.x, pz = this.pos.z;
    this.pos.x += vx * dt; this.pos.z += vz * dt;
    w.col.resolve(this.pos, 2.4, 0);
    if (w.getHeight(this.pos.x, this.pos.z) > -0.9) { // encalhou: volta e perde o embalo
      this.pos.x = px; this.pos.z = pz; this.boatSpeed *= 0.25;
      if (now - (this._beachMsg || -9) > 4) { this._beachMsg = now; g.ui.toast('Raso demais para o barco! Vire e procure o cais (anel dourado).'); }
    }
    // 4.14: no arquipélago a viagem decide (borda do mundo, mar revolto e a troca de região sem tela de carregamento)
    const V = g.voyage;
    if (V && isArchiRegion(w.id)) {
      const ok = V.allowMove(this.pos.x, this.pos.z); // 'swapped': this.pos já está nas coordenadas da região nova
      if (ok === false) { this.pos.x = px; this.pos.z = pz; this.boatSpeed *= 0.8; }
    } else {
      const bd = w.bounds, R = Math.hypot(this.pos.x - bd.cx, this.pos.z - bd.cz);
      if (R > bd.r) { const k = bd.r / R; this.pos.x = bd.cx + (this.pos.x - bd.cx) * k; this.pos.z = bd.cz + (this.pos.z - bd.cz) * k; this.boatSpeed *= 0.5; if (now - (this._edgeMsg || 0) > 4) { this._edgeMsg = now; g.ui.toast('Além daqui o mar é só névoa e tempestade.'); } }
    }
    this.pos.y = SEA - 0.1 + Math.sin(this.boatT * 1.3) * 0.12;
    this.vel.set(vx, 0, vz); this.speed2d = Math.hypot(vx, vz);
    const bm = this.boatMesh;
    bm.rotation.x = Math.sin(this.boatT * 1.1) * 0.025 - Math.min(0.06, this.boatSpeed * 0.0025);
    bm.rotation.z = damp(bm.rotation.z, Math.sin(this.boatT * 0.9) * 0.03 - (turn / Math.max(dt, 1e-3)) * 0.05, 4, dt);
    if (this.boatSpeed > 5 && Math.random() < dt * 6) { const L = bm.userData.len; g.effects.splash(new THREE.Vector3(this.pos.x - Math.sin(this.facing) * L * 0.35, SEA, this.pos.z - Math.cos(this.facing) * L * 0.35)); }
    this.root.rotation.y = this.facing;
    this.animate(dt);
  }
  // 4.14: passageiro no barco de outro jogador: vai sentado no convés, no assento que o servidor deu
  updateRide(dt, input) {
    const g = this.game, R = g.riding, cap = g.net?.remotes?.get(R.cap);
    input.consume('dodge'); input.consume('jump'); input.consume('mount');
    this.action = null; this.dodge = null; this.blocking = false; this.swimming = false; this.onGround = true;
    if (cap?.boatCfg) {
      const ox = this.pos.x, oz = this.pos.z;
      seatWorld(cap.pos, cap.facing, cap.boatCfg, R.seat, this.pos);
      const k = 1 / Math.max(dt, 1e-3); this.vel.set((this.pos.x - ox) * k, 0, (this.pos.z - oz) * k);
      if (this.vel.lengthSq() > 3600) this.vel.set(0, 0, 0); // salto (troca de região): não é velocidade
      this.facing = cap.facing;
    } else this.vel.set(0, 0, 0);
    this.speed2d = 0;
    this.root.rotation.y = this.facing;
    this.animate(dt);
    if (this.model) this.model.position.y = 0.47; // em pé no convés (depois da animação, que zera a altura do modelo)
  }
  // Redemoinho: o barco gira, afunda e é arremessado para o alto (main.js conduz a sequência)
  updateCinematic(dt) {
    const c = this.cinematic, W = WHIRLPOOL, bm = this.boatMesh, g = this.game; c.t += dt;
    if (c.phase === 'spin') {
      c.r = Math.max(1.2, c.r - dt * (c.r * 0.55 + 1.5)); c.a += dt * (1.4 + 9 / (c.r + 1.5));
      this.pos.x = W.x + Math.cos(c.a) * c.r; this.pos.z = W.z + Math.sin(c.a) * c.r;
      this.facing = -c.a; this.pos.y = SEA - 0.1 - smoothstepT(1.0, 3.2, c.t) * 7;
      bm.rotation.z = -0.3 - c.t * 0.05; bm.rotation.x = 0.1;
      if (Math.random() < dt * 14) g.effects.splash(this.pos.clone().setY(SEA));
      if (c.t > 3.4) { c.phase = 'eject'; c.t = 0; g.onWhirlEject?.(); }
    } else if (c.phase === 'eject') {
      this.pos.y += dt * (40 + c.t * 120); this.facing += dt * 9; bm.rotation.z = Math.sin(c.t * 9) * 0.3; bm.rotation.x = -0.5;
      if (c.t > 1.5) c.done = true;
    }
    this.speed2d = 0; this.vel.set(0, 0, 0);
    this.root.rotation.y = this.facing;
    this.animate(dt);
  }
  toggleMount() {
    const g = this.game, x = g.x3;
    if (this.mountId) { this.setMount(null); g.audio.play('click'); return; }
    if (!x?.mount || !x.mounts?.includes(x.mount)) { g.ui.toast(x?.mounts?.length ? 'Escolha uma montaria em Coleção → Montarias.' : 'Você ainda não tem montarias.', 'red'); return; }
    const why = this.canMount(); if (why) { g.ui.toast(why, 'red'); return; }
    this.setMount(x.mount); g.audio.play('jump');
  }
  get stats() { return this.game.progression.stats; }
  // Buff temporário com efeitos (comida, elixir, bênção). Mesmo id substitui o anterior.
  addBuff(id, dur, info) {
    this.buffs[id] = dur; this.buffInfo[id] = { name: info.name || id, dmg: info.dmg, hpRegen: info.hpRegen, energyRegen: info.energyRegen, maxHp: info.maxHp, speed: info.speed, atkSpeed: info.atkSpeed, dr: info.dr };
    this.game.progression.recompute();
  }
  playGather() { this.gatherT = 0.7; }

  respawn(x, z) {
    this.dead = false; this.action = null; this.dodge = null;
    this.hp = this.stats.maxHp; this.energy = this.stats.maxEnergy;
    this.pos.set(x, this.game.world.groundHeight(x, z) + 0.1, z); this.vel.set(0, 0, 0);
    this.pose = {};
  }

  update(dt, input, cam) {
    const world = this.game.world, st = this.stats;
    const now = this.game.time;
    // Regeneração
    if (!this.dead) {
      const regen = st.energyRegen * (this.blocking ? 0.3 : 1) * (this.dodge ? 0 : 1);
      this.energy = Math.min(st.maxEnergy, this.energy + regen * dt);
      const outCombat = now - this.lastHitTime > 6 && now - (this.game.combat.lastAttackTime || -99) > 6;
      this.hp = Math.min(st.maxHp, this.hp + st.hpRegen * (outCombat ? 4 : 1) * dt);
    }
    this.iframe = Math.max(0, this.iframe - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    for (const k of Object.keys(this.buffs)) { this.buffs[k] -= dt; if (this.buffs[k] <= 0) { delete this.buffs[k]; if (this.buffInfo[k]) { delete this.buffInfo[k]; this.game.progression.recompute(); } if (k === 'escudo') this.shield = 0; } }

    if (this.game.riding && !this.remote) return this.updateRide(dt, input);
    if (this.boatMesh && !this.remote) return this.updateBoat(dt, input, cam);
    // Direção desejada relativa à câmera
    const f = cam.forward();
    let mx = f.x * input.move.y + -f.z * input.move.x;
    let mz = f.z * input.move.y + f.x * input.move.x;
    const mag = Math.min(1, Math.hypot(mx, mz));
    const nl = Math.hypot(mx, mz) || 1; mx /= nl; mz /= nl;

    this.blocking = !this.dead && input.held.block && !this.dodge && !this.swimming && !this.action && this.gatherT <= 0;
    if (this.blocking && !this.wasBlocking) this.blockStart = now;
    this.wasBlocking = this.blocking;

    // Esquiva
    if (!this.dead && input.consume('dodge') && !this.dodge && !this.swimming && this.gatherT <= 0) {
      const cost = st.dodgeCost;
      if (this.energy >= cost) {
        this.energy -= cost;
        const dir = mag > 0.1 ? [mx, mz] : [Math.sin(this.facing), Math.cos(this.facing)];
        this.facing = Math.atan2(dir[0], dir[1]);
        this.dodge = { t: 0, dur: 0.5, dx: dir[0], dz: dir[1] };
        if (this.game.net?.isShared()) this.game.net.send({ t: 'dodge' }); // 4.0: o servidor confere a energia da esquiva
        this.iframe = 0.38;
        this.action = null; this.game.combat.cancelCharge();
        this.game.audio.play('dodge');
      } else this.game.ui.notEnough('energia');
    }

    let targetSpeed = 0;
    if (this.mountId && !this.remote) {
      if (this.swimming || this.action || this.dodge || this.blocking || this.dead || now - this.lastHitTime < 0.2 || this.game.world?.isDungeon) this.setMount(null);
    }
    if (!this.remote && input.consume('mount')) this.toggleMount();
    const mountMul = this.mountId ? MOUNTS[this.mountId].speed : 1;
    let speed = st.moveSpeed * mountMul * (input.run ? 1.65 : 1) * (this.buffs.furia ? 1.15 : 1) * (this.slowT > 0 ? 0.6 : 1);
    this.slowT = Math.max(0, (this.slowT || 0) - dt);
    if (this.blocking) speed = 2.0;
    if (this.swimming) speed = st.moveSpeed * 0.75;
    // Ataques básicos (combo e pesado) deixam andar ao mesmo tempo, mais devagar.
    const moveAtk = this.action && (this.action.kind === 'combo' || this.action.kind === 'heavy');
    if (moveAtk) speed *= this.action.moveMul ?? 0.62;
    let lockMove = this.dead || this.gatherT > 0 || (this.action && this.action.lock !== false && !moveAtk);
    // Trava de câmera: o personagem encara o alvo (ou a mira) e anda de lado.
    const faceTo = this.remote ? null : this.game.camlock?.desiredFacing();
    let desiredX = 0, desiredZ = 0;
    this.moveIntent = 0; // 4.8.1: quanto o jogador quer andar (sem contar o avanço automático do golpe)
    if (this.dodge) {
      const d = this.dodge; d.t += dt;
      const k = 1 - d.t / d.dur;
      const sp = 13 * Math.max(0.25, k);
      desiredX = d.dx * sp; desiredZ = d.dz * sp;
      if (d.t >= d.dur) this.dodge = null;
      this.vel.x = desiredX; this.vel.z = desiredZ;
    } else if (!lockMove && mag > 0.05) {
      targetSpeed = speed * Math.min(1, mag * 1.25); this.moveIntent = targetSpeed;
      desiredX = mx * targetSpeed; desiredZ = mz * targetSpeed;
      if (faceTo == null && !moveAtk) this.facing = dampAngle(this.facing, Math.atan2(mx, mz), 14, dt);
    }
    if (faceTo != null && !this.dodge && !this.dead && !this.swimming) this.facing = dampAngle(this.facing, faceTo, 16, dt);
    if (this.action && this.action.lunge && !this.dodge && (this.action.force || !(moveAtk && mag > 0.05))) {
      const a = this.action, p = a.t / a.dur;
      if (p > (a.lungeFrom ?? 0.15) && p < (a.lungeTo ?? 0.5)) { desiredX = Math.sin(this.facing) * a.lunge; desiredZ = Math.cos(this.facing) * a.lunge; }
    }
    if (!this.dodge) {
      const accel = this.onGround || this.swimming ? 14 : 4;
      this.vel.x = damp(this.vel.x, desiredX, accel, dt);
      this.vel.z = damp(this.vel.z, desiredZ, accel, dt);
    }
    this.gatherT = Math.max(0, this.gatherT - dt);

    // Pulo e gravidade
    if (!this.dead && input.consume('jump') && (this.onGround || this.swimming) && !this.action && !this.dodge && !this.blocking) {
      this.vel.y = this.swimming ? 6 : 8.8; this.onGround = false; this.swimming = false;
      this.game.audio.play('jump');
    }
    this.vel.y -= 24 * dt;
    if (this.vel.y < -40) this.vel.y = -40;

    // Integração + colisões
    const prevX = this.pos.x, prevZ = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y += this.vel.y * dt;
    world.col.resolve(this.pos, this.radius, this.pos.y);
    const bd = world.bounds || { cx: 0, cz: 10, r: 228 };
    const R = Math.hypot(this.pos.x - bd.cx, this.pos.z - bd.cz);
    if (R > bd.r) { const k = bd.r / R; this.pos.x = bd.cx + (this.pos.x - bd.cx) * k; this.pos.z = bd.cz + (this.pos.z - bd.cz) * k; if (now - (this._edgeMsg || 0) > 4) { this._edgeMsg = now; this.game.ui.toast('As correntes marítimas são fortes demais além daqui.'); } }
    // Encostas muito íngremes não podem ser escaladas
    const gNew = world.groundHeight(this.pos.x, this.pos.z, this.pos.y);
    const gOld = world.groundHeight(prevX, prevZ, this.pos.y);
    const run = Math.hypot(this.pos.x - prevX, this.pos.z - prevZ);
    if (this.onGround && run > 0.001 && (gNew - gOld) / run > 1.9 && gNew > this.pos.y + 0.3) { this.pos.x = prevX; this.pos.z = prevZ; }
    const ground = world.groundHeight(this.pos.x, this.pos.z, this.pos.y);
    this.swimming = false;
    if (ground < SEA - 1.15 && this.pos.y <= SEA - 0.95) {
      this.swimming = true; this.pos.y = damp(this.pos.y, SEA - 1.0, 8, dt); this.vel.y = Math.max(this.vel.y, 0); this.onGround = false;
      if (this.action) this.action = null;
    } else if (this.pos.y <= ground) {
      if (!this.onGround && this.vel.y < -34) { this.game.camera.shake(0.7); this.game.effects.burst(this.pos.clone().setY(this.pos.y + 0.3), 0xdff4ff, 36, 7); this.game.audio.play('slam'); } // 4.6: queda do Redemoinho
      else if (!this.onGround && this.vel.y < -14) this.game.camera.shake(0.12);
      this.pos.y = ground; this.vel.y = 0; this.onGround = true;
    } else if (this.onGround && this.pos.y - ground < 0.45 && this.vel.y <= 0) {
      this.pos.y = ground; this.vel.y = 0; // descer degraus/encostas sem "voar"
    } else this.onGround = false;

    this.speed2d = Math.hypot(this.vel.x, this.vel.z);
    if (this.swimming && Math.random() < dt * 4 && this.speed2d > 1) this.game.effects.splash(this.pos);
    this.root.rotation.y = this.facing;
    this.animate(dt);
  }

  // ---------------- ANIMAÇÃO PROCEDURAL ----------------
  animate(dt) {
    const P = this.P; if (!P) return;
    animateRace(this.raceAnim, dt, this.speed2d || 0);
    const t = {
      hipsY: 0.92, hipsRX: 0, torsoX: 0.03, torsoY: 0, torsoZ: 0, headX: 0,
      armRX: 0.05, armRY: 0, armRZ: -0.12, foreRX: -0.2, armLX: 0.05, armLY: 0, armLZ: 0.12, foreLX: -0.2,
      legRX: 0, shinRX: 0, legLX: 0, shinLX: 0, sockX: 1.25, sockLX: Math.PI / 2, capeX: 0.12,
    };
    // Empunhadura: o ângulo da arma é dado em relação ao mundo (t.blade: 0 = ponta para cima,
    // 1,57 = para a frente) e convertido no giro do punho, para a arma nunca atravessar o braço.
    const grip = this.grip || 'none';
    this.gripPose(t, grip, false);
    let lambda = 14;
    const sp = this.speed2d;
    const time = this.game.time;
    t.torsoX += Math.sin(time * 2) * 0.015;
    if (this.dead) {
      t.hipsRX = -1.45; t.hipsY = 0.3; t.armRZ = -0.9; t.armLZ = 0.9; lambda = 6;
    } else if (this.dodge) {
      const p = this.dodge.t / this.dodge.dur;
      t.hipsRX = p * PI * 2; t.hipsY = 0.92 - Math.sin(p * PI) * 0.5;
      t.legRX = t.legLX = -1.5; t.shinRX = t.shinLX = 2.1; t.armRX = t.armLX = -1.2; t.foreRX = t.foreLX = -1.4;
      lambda = 60;
    } else if (this.boatMesh) {
      // ao leme: firme, mãos à frente; o barco enfuna as velas com a velocidade
      t.armRX = -1.05; t.armLX = -1.05; t.foreRX = -0.55; t.foreLX = -0.55; t.armRZ = -0.25; t.armLZ = 0.25; t.legRX = 0.12; t.legLX = -0.12;
      t.capeX = 0.2 + Math.min(1, sp * 0.05); t.torsoX = 0.08 + Math.sin(time * 1.3) * 0.03;
      if (this.cinematic?.phase === 'eject') { t.armRX = -2.8; t.armLX = -2.8; t.armRZ = -0.6; t.armLZ = 0.6; t.legRX = -0.4; t.legLX = 0.4; t.capeX = 1.4; }
      animateBoat(this.boatMesh, sp, dt);
    } else if (this.mountId) {
      t.hipsY = 0.62; t.legRX = -1.2; t.legLX = -1.2; t.shinRX = 1.1; t.shinLX = 1.1; t.legRZ = 0; t.armRX = -0.5; t.armLX = -0.5; t.foreRX = -0.8; t.foreLX = -0.8; t.capeX = 0.3 + Math.min(1, sp * 0.08);
      animateMount(this.mountMesh, sp, time, dt);
    } else if (this.swimming) {
      this.phase += dt * (2 + sp * 0.8);
      t.hipsRX = 1.25; t.hipsY = 0.75; t.headX = -1.0;
      t.armRX = -PI + Math.sin(this.phase) * 1.2; t.armLX = -PI - Math.sin(this.phase) * 1.2; t.armRZ = -0.4; t.armLZ = 0.4;
      t.legRX = Math.sin(this.phase * 2) * 0.35; t.legLX = -Math.sin(this.phase * 2) * 0.35;
      t.capeX = 1.3;
    } else if (this.gatherT > 0) {
      t.hipsY = 0.62; t.legRX = -1.0; t.shinRX = 1.7; t.legLX = -0.2; t.shinLX = 1.0; t.torsoX = 0.5;
      t.armRX = -1.0 + Math.sin(time * 14) * 0.35; t.armLX = -0.9; t.capeX = 0.4;
    } else {
      if (!this.onGround) {
        t.legRX = -0.6; t.shinRX = 1.0; t.legLX = 0.25; t.shinLX = 0.35; t.armRZ = -0.6; t.armLZ = 0.6; t.armRX = -0.4; t.armLX = -0.4;
        t.capeX = this.vel.y > 0 ? 0.2 : 0.9;
      } else if (sp > 0.4) {
        const running = sp > this.stats.moveSpeed * 1.2;
        this.phase += dt * sp * (running ? 1.25 : 1.75);
        const a = running ? 0.95 : 0.55, s = Math.sin(this.phase);
        t.legRX = s * a; t.legLX = -s * a;
        t.shinRX = Math.max(0, -Math.sin(this.phase - 0.9)) * a * 1.5; t.shinLX = Math.max(0, Math.sin(this.phase - 0.9)) * a * 1.5;
        t.armRX = -s * a * 0.8; t.armLX = s * a * 0.8;
        t.foreRX = t.foreLX = running ? -1.1 : -0.35;
        t.hipsY = 0.92 + Math.abs(Math.cos(this.phase)) * (running ? 0.08 : 0.04) - (running ? 0.05 : 0);
        t.torsoX = running ? 0.22 : 0.06; t.torsoY = s * 0.12;
        t.capeX = 0.15 + sp * 0.09 + Math.sin(this.phase * 2) * 0.08;
        if (grip !== 'none') { this.gripPose(t, grip, true); t.armRX += -s * a * 0.25; if (grip === 'dual' || grip === 'orb') t.armLX += s * a * 0.25; }
        lambda = 18;
        if (Math.floor(this.phase / PI) !== this._step) { this._step = Math.floor(this.phase / PI); if (running && Math.random() < 0.5) this.game.effects.dust(this.pos); }
      }
      if (this.blocking) {
        t.armLX = -1.2; t.armLZ = 0.5; t.foreLX = -1.3; t.armRX = -1.0; t.armRZ = -0.35; t.foreRX = -0.7; t.sockX = 2.4;
        t.hipsY = Math.min(t.hipsY, 0.84); t.legRX = 0.25; t.legLX = -0.35; t.shinRX = 0.3; t.shinLX = 0.4; t.torsoX = 0.15;
        t.blade = undefined; t.bladeL = undefined;
        if (grip === 'staff' || grip === 'pole' || grip === 'orb') t.sockX = 1.6;
        if (grip === 'dual') { t.armLX = -1.2; t.armLZ = -0.2; t.foreLX = -1.2; t.sockLX = 2.3; }
        lambda = 22;
      }
      if (this.hurtT > 0) { t.torsoX -= this.hurtT * 1.4; t.headX -= this.hurtT * 1.2; }
      if (this.action) {
        const legs = sp > 0.4 && this.onGround ? [t.legRX, t.shinRX, t.legLX, t.shinLX, t.hipsY] : null;
        this.attackPose(t, this.action); lambda = 32;
        if (legs) [t.legRX, t.shinRX, t.legLX, t.shinLX, t.hipsY] = legs; // atacando enquanto anda: pernas continuam o passo
      }
    }
    if (t.blade !== undefined) t.sockX = t.blade - (t.armRX + t.foreRX);
    if (t.bladeL !== undefined) t.sockLX = t.bladeL - (t.armLX + t.foreLX);
    // Aplicação suave
    const k = 1 - Math.exp(-lambda * dt), p = this.pose;
    for (const key in t) { if (t[key] === undefined) continue; p[key] = p[key] === undefined ? t[key] : p[key] + (t[key] - p[key]) * k; }
    if (this.dodge) p.hipsRX = t.hipsRX;
    P.hips.position.y = p.hipsY; P.hips.rotation.x = p.hipsRX;
    P.torso.rotation.set(p.torsoX, p.torsoY, p.torsoZ);
    P.head.rotation.x = p.headX;
    P.armR.rotation.set(p.armRX, p.armRY, p.armRZ); P.foreR.rotation.x = p.foreRX;
    P.armL.rotation.set(p.armLX, p.armLY, p.armLZ); P.foreL.rotation.x = p.foreLX;
    P.legR.rotation.x = p.legRX; P.shinR.rotation.x = p.shinRX; P.legL.rotation.x = p.legLX; P.shinL.rotation.x = p.shinLX;
    P.weaponSocket.rotation.x = p.sockX;
    P.offSocket.rotation.x = p.sockLX;
    // giro da arma acima da cabeça (mangual) e esfera flutuante
    const act = this.action, prog = act ? act.t / act.dur : 0;
    P.weaponSocket.rotation.y = act && act.anim === 'twirl' && prog < (act.strike ?? 0.7) ? time * 22 : 0;
    if (this.weaponMesh?.userData.float) { this.weaponMesh.userData.float.position.y = 0.32 + Math.sin(time * 3) * 0.05; this.weaponMesh.userData.float.rotation.y += dt * 2; }
    // salto (golpes que pulam)
    if (!this.mountId && this.model) {
      let lift = 0;
      if (act && act.lift) { const w = act.windup ?? 0.25, s2 = act.strike ?? 0.7; if (prog > w && prog < s2) lift = Math.sin(((prog - w) / (s2 - w)) * Math.PI) * act.lift; }
      this.model.position.y = lift + (this.boatMesh ? this.boatMesh.userData.helmY : 0);
    }
    if (P.cape) P.cape.rotation.x = p.capeX;
    this.model.rotation.y = this.action && SPIN_ANIMS[this.action.anim] ? this.spin : 0;
    // 4.5: mortal para trás (gira o corpo no eixo X durante o salto)
    { const fw = act?.windup ?? 0.25, fs = act?.strike ?? 0.7; const th = act && act.anim === 'flip' && prog > fw && prog < fs ? ((prog - fw) / (fs - fw)) * PI * 2 : 0; this.model.rotation.x = -th; this.model.position.z = Math.sin(th) * 0.9; if (th) this.model.position.y += 0.9 - Math.cos(th) * 0.9; }
    if (this.weaponMesh && this.weaponMesh.userData.orb) this.weaponMesh.userData.orb.rotation.y += dt * 3;
    if (this.cosFx && !this.game.settings.reducedFx && this.root.visible && Math.random() < dt * 3) this.game.effects.burst(this.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.6 + Math.random(), (Math.random() - 0.5) * 0.8)), this.cosFx, 2, 0.6, 0.6, -0.6);
    if (P.aura3) P.aura3.material.opacity = 0.3 + Math.sin(time * 2) * 0.12;
    if (P.relic && P.relic.userData.orb && P.relic.children.length) { P.relic.position.y = 0.85 + Math.sin(time * 2.2) * 0.06; P.relic.rotation.y += dt * 1.5; }
    if (this.hero) this.heroAnimate(dt);
    if (this.chain) this.updateChain(dt);
  }
  // 4.9: corrente da kusarigama: do cabo da foice até o peso (na mão, voando ou girando em volta dela)
  updateChain(dt) {
    const C = this.chain, R = this.weaponMesh, L = this.offMesh, vis = !!R && this.root.visible && !this.dead;
    C.visible = vis; if (!vis) return;
    this.root.updateMatrixWorld(true);
    if (this.wmodel === 'anchor') {
      // âncora: a corrente só aparece quando ela é arremessada — vai da mão esquerda até a âncora
      const b = this.game.combat?.boomOf?.(this, 'anchor'), hand = this.hero?.handL || this.P?.offSocket;
      if (!b || !hand) { C.visible = false; C.ready = false; return; }
      C.update(dt, hand.getWorldPosition(_cA), b.holder.position, Math.max(1.2, (b.ev.dist || 8) + 0.8));
      return;
    }
    const a = R.localToWorld(_cA.set(0, -0.12, 0));
    const b = this.game.combat?.boomOf?.(this, 'weight');
    let len = 1.15, bp;
    const twirl = this.action && this.action.anim === 'twirl';
    if (b) { bp = b.holder.position; len = Math.max(1.15, (b.ev.dist || 8) + 0.6); }
    else if (twirl) {
      // golpe pesado: o peso gira em volta dela, preso na corrente esticada
      const ang = this.action.t * 13 + this.facing, r = Math.min(2.4, this.action.t * 8);
      bp = _cB.set(this.pos.x + Math.sin(ang) * r, this.pos.y + 1.25 + Math.sin(this.action.t * 6) * 0.15, this.pos.z + Math.cos(ang) * r);
      len = r + 0.6;
      if (!this.twirlW) { this.twirlW = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshLambertMaterial({ color: 0x5a5a62 })); this.game.scene.add(this.twirlW); }
      this.twirlW.position.copy(bp); this.twirlW.visible = true;
    }
    else bp = L ? L.localToWorld(_cB.set(0, 0.1, 0)) : a;
    if (L) { const hide = !!b || twirl || (L.userData.away || 0) > 0; if (L.visible === hide) L.visible = !hide; }
    if (!twirl && this.twirlW?.visible) this.twirlW.visible = false;
    this.chainBody(C);
    C.update(dt, a, bp, len);
  }
  // 4.10: cápsulas do corpo para a corrente não atravessar (ossos do modelo de teste; senão um tronco simples)
  chainBody(C) {
    const B = this.hero?.bones;
    C.nCaps = 0;
    if (B?.Hips && B.Neck && B.Head) {
      const w = (bn, v) => bn.getWorldPosition(v);
      const hips = w(B.Hips, _cc[0]), neck = w(B.Neck, _cc[1]), head = w(B.Head, _cc[2]);
      const k = hips.distanceTo(neck) / 0.33; // tamanho do modelo (0.33 = quadril até o pescoço no visualizador)
      const M = this.hero?.bodyMul || { t: 1, h: 1, l: 1, s: 1 };
      C.setCap(0, hips, neck, 0.17 * k * M.t);
      _cc[3].copy(head).sub(neck).normalize().multiplyScalar(0.12 * k).add(head);
      C.setCap(1, _cc[3], _cc[3], 0.2 * k * M.h);
      let i = 2;
      for (const [u, l, r] of CHAIN_LIMBS) if (B[u] && B[l]) C.setCap(i++, w(B[u], _cc[4]), w(B[l], _cc[5]), r * k);
    } else if (this.root) {
      const p = this.root.position; C.setCap(0, _cc[0].set(p.x, p.y + 0.45, p.z), _cc[1].set(p.x, p.y + 1.45, p.z), 0.24);
    }
  }
  disposeChain() { this.chain?.dispose(); this.chain = null; if (this.twirlW) { this.game.scene.remove(this.twirlW); this.twirlW.geometry.dispose(); this.twirlW = null; } }

  // Pose base de cada empunhadura (parado ou correndo). Ângulos da arma em t.blade (mundo).
  gripPose(t, grip, running) {
    switch (grip) {
      case 'one': t.armRX = -0.12; t.armRZ = -0.22; t.foreRX = -1.0; t.blade = running ? 1.1 : 0.85; break;
      case 'two': t.armRX = -0.38; t.armRZ = 0.32; t.foreRX = -1.0; t.armLX = -0.42; t.armLZ = -0.38; t.foreLX = -1.05; t.blade = running ? 0.9 : 0.6; break;
      case 'pole': t.armRX = -0.2; t.armRZ = -0.18; t.foreRX = -1.05; t.blade = running ? 0.55 : 0.18; break;
      case 'staff': t.armRX = -0.15; t.armRZ = -0.22; t.foreRX = -0.95; t.blade = running ? 0.4 : 0.06; break;
      case 'orb': t.armRX = -0.25; t.armRZ = -0.25; t.foreRX = -1.25; t.blade = 0; t.armLX = -0.2; t.foreLX = -0.9; t.armLZ = 0.2; break;
      case 'dual': t.armRX = -0.12; t.armRZ = -0.25; t.foreRX = -1.0; t.blade = running ? 1.1 : 0.75; t.armLX = -0.12; t.armLZ = 0.25; t.foreLX = -1.0; t.bladeL = running ? 1.1 : 0.75; break;
      default: t.sockX = 1.25;
    }
  }

  attackPose(t, a) {
    const p = clamp(a.t / a.dur, 0, 1);
    const w = a.windup ?? 0.3, s = a.strike ?? 0.55;
    const ph = p < w ? 0 : p < s ? 1 : 2;
    const u = ph === 0 ? easeIn(p / w) : ph === 1 ? easeOut((p - w) / (s - w)) : (p - s) / (1 - s);
    const L = (a0, a1, a2, a3) => ph === 0 ? lerp(a0, a1, u) : ph === 1 ? lerp(a1, a2, u) : lerp(a2, a3, u);
    const two = this.grip === 'two' || this.grip === 'pole';
    t.blade = undefined; t.bladeL = undefined;
    t.legRX = 0.35; t.legLX = -0.4; t.shinRX = 0.3; t.shinLX = 0.2; t.hipsY = 0.86;
    // mão esquerda nas armas de duas mãos: acompanha a direita
    const both = () => { if (two) { t.armLX = t.armRX * 0.9; t.armLY = -t.armRY * 0.6; t.armLZ = -t.armRZ * 0.35 - 0.15; t.foreLX = t.foreRX - 0.2; } };
    switch (a.anim) {
      case 'slashR':
        t.armRX = 0; t.armRY = L(0.3, -0.5, 2.5, 1.6); t.armRZ = -1.45; t.foreRX = -0.15; t.sockX = 2.3;
        t.torsoY = L(0, -0.55, 0.55, 0.2); t.armLX = -0.5; t.armLZ = 0.5; break;
      case 'slashL':
        t.armRX = 0; t.armRY = L(1.8, 2.7, -0.3, 0.5); t.armRZ = -1.45; t.foreRX = -0.15; t.sockX = 2.3;
        t.torsoY = L(0.2, 0.6, -0.55, -0.2); t.armLX = -0.5; t.armLZ = 0.5; break;
      case 'thrust':
        t.armRX = L(-0.4, -0.2, -1.6, -1.2); t.armRZ = -0.1; t.foreRX = L(-0.6, -1.4, 0, -0.3); t.sockX = 3.0;
        t.torsoY = L(0, -0.45, 0.25, 0); t.torsoX = L(0, -0.05, 0.25, 0.1); t.armLX = 0.3; break;
      case 'stab': case 'stab2': {
        const hi = a.anim === 'stab2' ? 0.25 : 0;
        t.armRX = L(-0.6, -0.5, -1.55 - hi, -1.35); t.armRY = hi; t.armRZ = -0.1; t.foreRX = L(-1.3, -1.6, -0.05, -0.35); t.sockX = 3.05;
        t.torsoY = L(0.1, -0.35, 0.35, 0.15); t.torsoX = L(0, -0.05, 0.2, 0.1); t.armLX = 0.4; t.armLZ = 0.6; t.foreLX = -0.6;
        t.legRX = -0.55; t.shinRX = 0.4; t.legLX = 0.45; t.shinLX = 0.3; t.hipsY = 0.82; break;
      }
      case 'overhead':
        t.armRX = L(-1, -2.9, -0.5, -0.7); t.armRZ = -0.15; t.foreRX = -0.3; t.sockX = 2.9;
        t.armLX = L(-1, -2.8, -0.6, -0.7); t.armLZ = 0.35; t.foreLX = -0.4;
        t.torsoX = L(0, -0.3, 0.4, 0.2); t.hipsY = L(0.9, 0.95, 0.78, 0.84); break;
      case 'execute':
        t.armRX = L(-1, -3.25, -0.45, -0.55); t.armRZ = -0.1; t.foreRX = -0.25; t.sockX = 2.95;
        t.armLX = L(-1, -3.15, -0.5, -0.6); t.armLZ = 0.3; t.foreLX = -0.35;
        t.torsoX = L(0, -0.5, 0.75, 0.55); t.hipsY = L(0.9, 0.98, 0.64, 0.68); t.legRX = -0.9; t.shinRX = 1.2; t.legLX = 0.5; t.shinLX = 0.5; break;
      case 'uppercut':
        t.armRX = L(0.35, 0.6, -2.7, -2.3); t.armRZ = -0.25; t.foreRX = -0.2; t.sockX = 2.5; both();
        t.torsoX = L(0.2, 0.4, -0.3, -0.1); t.hipsY = L(0.84, 0.74, 1.0, 0.9); t.armLX = two ? t.armLX : -0.6; t.armLZ = two ? t.armLZ : 0.5; break;
      case 'axeR':
        t.armRX = -0.2; t.armRY = L(0.3, -0.8, 2.2, 1.7); t.armRZ = L(-1.2, -1.9, -1.2, -1.2); t.sockX = 2.4; t.foreRX = -0.2;
        t.armLX = -0.9; t.armLZ = 0.4; t.torsoY = L(0, -0.75, 0.7, 0.3); break;
      case 'axeL':
        t.armRX = -0.2; t.armRY = L(1.9, 2.6, -0.5, -0.1); t.armRZ = L(-1.2, -1.6, -1.2, -1.2); t.sockX = 2.4; t.foreRX = -0.2;
        t.armLX = -0.9; t.armLZ = 0.4; t.torsoY = L(0.3, 0.75, -0.7, -0.3); break;
      case 'sweepR':
        t.armRX = -0.3; t.armRY = L(0.6, -0.9, 2.3, 1.8); t.armRZ = -1.35; t.foreRX = -0.35; t.sockX = 2.3;
        t.armLX = L(-0.6, -0.3, -1.3, -1.1); t.armLZ = 0.7; t.foreLX = -0.9; t.torsoY = L(0, -0.9, 0.85, 0.4); t.hipsY = 0.82;
        t.legRX = 0.5; t.legLX = -0.5; break;
      case 'sweepL':
        t.armRX = -0.3; t.armRY = L(1.9, 2.6, -0.6, -0.2); t.armRZ = -1.35; t.foreRX = -0.35; t.sockX = 2.3;
        t.armLX = L(-1.2, -1.3, -0.4, -0.6); t.armLZ = 0.7; t.foreLX = -0.9; t.torsoY = L(0.3, 0.9, -0.85, -0.4); t.hipsY = 0.82;
        t.legRX = -0.4; t.legLX = 0.45; break;
      case 'spin': case 'sweep': case 'reap': case 'reapL': case 'whirl': {
        const low = a.anim !== 'spin' && a.anim !== 'whirl';
        t.armRX = low ? -0.4 : 0; t.armRY = 1.2; t.armRZ = low ? -1.15 : -1.5; t.sockX = 2.5; t.armLZ = 1.2; t.foreRX = -0.15;
        if (two || a.anim === 'reap' || a.anim === 'reapL') { t.armLX = -0.9; t.armLZ = 0.2; t.foreLX = -0.6; }
        if (low) { t.hipsY = 0.72; t.torsoX = 0.35; t.legRX = -0.9; t.shinRX = 1.3; t.legLX = 0.5; t.shinLX = 0.5; }
        const turns = a.anim === 'whirl' ? (a.turns || 3) : 1, dirn = a.anim === 'reapL' ? 1 : -1;
        this.spin = p < w ? 0 : dirn * Math.min(1, ((p - w) / (1 - w)) * 1.3) * PI * 2 * turns; break;
      }
      case 'slam':
        t.armRX = L(-1, -3.0, -0.3, -0.5); t.armLX = L(-1, -3.0, -0.3, -0.5); t.armRZ = -0.1; t.armLZ = 0.3; t.sockX = 2.9;
        t.torsoX = L(0, -0.35, 0.6, 0.3); t.hipsY = L(0.95, 1.0, 0.6, 0.7); t.legRX = -0.7; t.shinRX = 1.1; t.legLX = 0.3; break;
      case 'plant':
        t.armRX = L(-1.2, -2.8, -0.9, -0.9); t.armLX = L(-1.2, -2.7, -0.95, -0.95); t.armRZ = 0.05; t.armLZ = -0.05; t.foreRX = L(-0.5, -0.3, -0.2, -0.2); t.foreLX = -0.3;
        t.sockX = L(2.9, 3.1, 4.25, 4.25); t.torsoX = L(0, -0.25, 0.55, 0.5); t.hipsY = L(0.9, 0.98, 0.7, 0.72);
        t.legRX = -0.8; t.shinRX = 1.2; t.legLX = 0.3; t.shinLX = 0.6; break;
      case 'cast':
        t.armRX = L(-0.6, -0.9, -1.6, -1.2); t.armRZ = -0.2; t.foreRX = -0.1; t.blade = L(0.1, 0, 1.0, 0.6);
        t.armLX = L(-0.4, -1.2, -1.4, -0.6); t.armLZ = 0.5; t.torsoY = L(0, -0.3, 0.2, 0); break;
      case 'bigcast':
        t.armRX = L(-1, -2.7, -1.6, -1.2); t.armLX = L(-1, -2.7, -1.6, -1); t.armRZ = -0.3; t.armLZ = 0.3; t.foreRX = -0.1; t.blade = L(0, -0.15, 1.0, 0.6);
        t.headX = L(0, -0.4, 0.1, 0); t.torsoX = L(0, -0.2, 0.2, 0); break;
      case 'channel':
        t.armRX = L(-0.4, -1.3, -1.45, -1.3); t.armRZ = -0.08; t.foreRX = L(-0.5, -0.2, -0.05, -0.2); t.sockX = L(1.8, 2.9, 3.05, 3.0);
        t.armLX = L(-0.4, -1.1, -1.3, -1.1); t.armLZ = -0.3; t.foreLX = -0.5; t.torsoY = L(0, 0.25, 0.2, 0.1);
        t.legRX = -0.45; t.legLX = 0.4; t.hipsY = 0.84; break;
      case 'raise':
        t.armRX = L(-0.6, -2.95, -2.95, -2.6); t.armLX = L(-0.6, -2.6, -2.6, -2.3); t.armRZ = -0.15; t.armLZ = 0.4; t.foreRX = -0.1; t.foreLX = -0.3;
        t.blade = 0; t.headX = L(0, -0.4, -0.35, -0.2); t.torsoX = L(0, -0.2, -0.15, -0.05); t.hipsY = L(0.86, 0.95, 0.92, 0.88); break;
      case 'summon':
        t.armRX = L(-0.8, -2.6, -1.7, -1.5); t.armRZ = -0.15; t.foreRX = -0.1; t.sockX = 2.4;
        t.armLX = L(-0.5, -2.8, -2.8, -2.0); t.armLZ = 0.6; t.headX = -0.3; break;
      case 'book':
        t.armRX = L(-0.4, -1.0, -1.5, -1.3); t.armRZ = -0.15; t.foreRX = -0.2; t.blade = L(0.2, 0.3, 1.2, 0.9);
        t.armLX = L(-0.4, -1.3, -1.5, -1.2); t.armLZ = -0.3; t.foreLX = -0.3; t.torsoY = L(0, 0.2, -0.15, 0); break;
      case 'twinR':
        t.armRX = -0.1; t.armRY = L(0.5, -0.2, 2.2, 1.6); t.armRZ = -1.2; t.foreRX = -0.3; t.sockX = 2.0;
        t.armLX = -1.0; t.armLZ = 0.3; t.foreLX = -1.2; t.bladeL = 1.4; t.torsoY = L(0, -0.4, 0.45, 0.2); break;
      case 'twinL':
        t.armLX = -0.1; t.armLY = L(-0.5, 0.2, -2.2, -1.6); t.armLZ = 1.2; t.foreLX = -0.3; t.sockLX = 2.0;
        t.armRX = -1.0; t.armRZ = -0.3; t.foreRX = -1.2; t.blade = 1.4; t.torsoY = L(0, 0.4, -0.45, -0.2); break;
      case 'twinX':
        t.armRX = -0.2; t.armRZ = -1.3; t.armLZ = 1.3; t.armLX = -0.2; t.armRY = L(-0.3, -0.8, 2.0, 1.6); t.armLY = L(0.3, 0.8, -2.0, -1.6);
        t.sockX = 2.1; t.sockLX = 2.1; t.foreRX = -0.3; t.foreLX = -0.3; t.torsoX = L(0, -0.2, 0.3, 0.1); t.hipsY = L(0.88, 0.92, 0.8, 0.84); break;
      case 'flurry': {
        const k = Math.sin(a.t * 48);
        t.armRX = -1.45 + k * 0.15; t.foreRX = -0.55 + Math.max(0, k) * 0.5; t.armRY = k * 0.3; t.armRZ = -0.1; t.sockX = 3.05;
        t.torsoY = 0.25 * k; t.armLX = 0.4; t.armLZ = 0.6; t.legRX = -0.55; t.shinRX = 0.4; t.legLX = 0.45; t.hipsY = 0.82; break;
      }
      case 'blink': case 'iai':
        t.armRX = L(-0.6, -0.5, -0.2, -0.3); t.armRY = L(0.9, 1.0, 2.5, 2.2); t.armRZ = L(0.35, 0.4, -1.45, -1.3); t.foreRX = -0.3; t.sockX = L(1.8, 1.8, 2.4, 2.3);
        t.armLX = -0.7; t.armLZ = -0.2; t.foreLX = -0.8; t.torsoY = L(0.5, 0.6, -0.6, -0.4); t.torsoX = 0.35;
        t.hipsY = 0.74; t.legRX = -0.9; t.shinRX = 0.9; t.legLX = 0.7; t.shinLX = 0.6; break;
      case 'iaiheavy':
        t.armRX = L(-0.6, -0.55, -0.1, -0.2); t.armRY = L(0.9, 1.0, 2.6, 2.4); t.armRZ = L(0.4, 0.45, -1.5, -1.4); t.foreRX = -0.3; t.sockX = L(1.8, 1.8, 2.4, 2.3);
        t.armLX = -0.8; t.armLZ = -0.25; t.foreLX = -0.9; t.torsoY = L(0.5, 0.7, -0.7, -0.5); t.torsoX = L(0.2, 0.45, 0.3, 0.2);
        t.hipsY = L(0.8, 0.66, 0.7, 0.74); t.legRX = -1.0; t.shinRX = 1.2; t.legLX = 0.8; t.shinLX = 0.7; break;
      case 'cross':
        t.armRX = L(-1, -2.9, -0.6, -0.8); t.armLX = L(-1, -2.9, -0.6, -0.8); t.armRZ = L(-0.2, -0.55, 0.25, 0.1); t.armLZ = L(0.2, 0.55, -0.25, -0.1);
        t.foreRX = -0.3; t.foreLX = -0.3; t.sockX = 2.8; t.sockLX = 2.8; t.torsoX = L(0, -0.3, 0.4, 0.2); t.hipsY = L(0.9, 0.95, 0.8, 0.84); break;
      case 'spear':
        t.armRX = L(-0.6, -0.5, -1.5, -1.3); t.armRZ = 0.1; t.foreRX = L(-1.3, -1.6, -0.1, -0.3); t.sockX = 3.05;
        t.armLX = L(-0.8, -0.7, -1.4, -1.3); t.armLZ = -0.3; t.foreLX = -0.4; t.torsoY = L(0.3, 0.55, -0.2, 0); t.hipsY = 0.82;
        t.legRX = -0.6; t.shinRX = 0.4; t.legLX = 0.5; t.shinLX = 0.3; break;
      case 'leap':
        t.armRX = L(-0.6, -3.0, -0.6, -0.7); t.armLX = L(-0.6, -2.9, -0.7, -0.7); t.armRZ = -0.1; t.armLZ = 0.3; t.foreRX = -0.3; t.foreLX = -0.4;
        t.sockX = this.grip === 'pole' ? L(2.9, 3.0, 4.2, 4.2) : 2.9; t.torsoX = L(0.3, -0.35, 0.55, 0.35);
        t.hipsY = L(0.7, 0.9, 0.66, 0.72); t.legRX = L(-0.8, -1.2, -0.8, -0.8); t.shinRX = L(1.4, 1.6, 1.1, 1.1); t.legLX = L(-0.4, -0.9, 0.3, 0.3); t.shinLX = L(1.0, 1.4, 0.6, 0.6); break;
      case 'execute2': break;
      case 'twirl':
        t.armRX = L(-2.9, -2.95, -1.2, -1.0); t.armRZ = -0.3; t.foreRX = -0.2; t.sockX = L(1.6, 1.6, 2.8, 2.6);
        t.armLX = -0.8; t.armLZ = 0.6; t.torsoY = L(0, -0.3, 0.5, 0.2); t.headX = -0.15; break;
      case 'fanR':
        t.armRX = -0.3; t.armRY = L(0, -0.8, 1.9, 1.3); t.armRZ = -1.3; t.sockX = 1.8; t.bladeL = 1.3; t.armLX = -0.8; t.foreLX = -1.0; t.armLZ = 0.3;
        t.torsoY = L(0, -0.6, 0.6, 0.2); break;
      case 'fanL':
        t.armLX = -0.3; t.armLY = L(0, 0.8, -1.9, -1.3); t.armLZ = 1.3; t.sockLX = 1.8; t.blade = 1.3; t.armRX = -0.8; t.foreRX = -1.0; t.armRZ = -0.3;
        t.torsoY = L(0, 0.6, -0.6, -0.2); break;
      case 'throw2':
        t.armRX = L(-0.3, 0.5, -1.6, -1.2); t.armLX = L(-0.3, 0.5, -1.6, -1.2); t.armRZ = -0.25; t.armLZ = 0.25; t.sockX = 2.2; t.sockLX = 2.2;
        t.torsoX = L(0, -0.45, 0.2, 0); t.hipsY = L(0.9, 1.0, 0.86, 0.88); t.legRX = L(0.35, 0.8, 0.4, 0.35); break;
      case 'throw':
        t.armRX = -0.3; t.armRY = L(0, -0.8, 1.9, 1.3); t.armRZ = -1.3; t.sockX = 1.5; t.torsoY = L(0, -0.6, 0.6, 0.2); break;
      case 'shout':
        t.armRZ = -1.4; t.armLZ = 1.4; t.armRX = -0.4; t.armLX = -0.4; t.headX = -0.45; t.torsoX = -0.25; t.hipsY = 0.8; break;
      case 'heal':
        t.armRX = -2.7; t.armLX = -2.7; t.armRZ = -0.35; t.armLZ = 0.35; t.headX = -0.35; t.blade = 0; t.foreRX = 0; break;
      case 'dash':
        t.armRX = -1.5; t.armRZ = -0.3; t.sockX = 3.0; t.torsoX = 0.45; t.legRX = -0.9; t.legLX = 0.8; t.shinLX = 0.6; break;
      // ---------------- 4.5: Arsenal Lendário
      case 'draw': // arco: braço esquerdo estica o arco, o direito puxa a corda até o rosto e solta
        t.armLX = L(-1.0, -1.5, -1.55, -1.3); t.armLY = L(0.2, 0.35, 0.35, 0.3); t.armLZ = 0.1; t.foreLX = L(-0.3, -0.05, -0.05, -0.2); t.bladeL = 0;
        t.armRX = L(-1.0, -1.5, -1.45, -1.1); t.armRY = L(0, 0.3, -0.6, -0.3); t.armRZ = L(-0.2, -0.1, -0.9, -0.6); t.foreRX = L(-0.6, -2.1, -0.4, -0.6); t.blade = 0.2;
        t.torsoY = L(0.4, 0.75, 0.7, 0.4); t.headX = -0.05; t.legRX = -0.5; t.legLX = 0.45; t.hipsY = 0.84; break;
      case 'volley': // tiro para o céu
        t.armLX = L(-1.6, -2.6, -2.7, -2.4); t.armLZ = 0.1; t.foreLX = -0.05; t.bladeL = -0.6;
        t.armRX = L(-1.6, -2.4, -2.1, -2.0); t.armRZ = L(-0.2, -0.2, -0.8, -0.6); t.foreRX = L(-0.8, -2.0, -0.3, -0.5); t.blade = -0.4;
        t.torsoX = L(0, -0.35, -0.4, -0.2); t.headX = -0.5; t.torsoY = 0.4; break;
      case 'aim': // besta no ombro
        t.armRX = -1.45; t.armRZ = -0.05; t.foreRX = L(-0.4, -0.5, -0.1, -0.3); t.blade = 1.57; t.armLX = -1.35; t.armLZ = -0.35; t.foreLX = -0.5;
        t.torsoY = 0.25; t.torsoX = L(0, 0, -0.12, 0); t.headX = 0.1; t.legRX = -0.45; t.legLX = 0.4; t.hipsY = 0.85; break;
      case 'whipR': case 'whipL': { // chicote: braço sobe atrás e estala à frente
        const d = a.anim === 'whipL' ? -1 : 1;
        t.armRX = L(-0.6, -2.8, -1.2, -0.7); t.armRY = d * L(0, -0.4, 0.5, 0.3); t.armRZ = -0.2; t.foreRX = L(-0.4, -1.2, 0.0, -0.3); t.sockX = L(2.0, 3.6, 1.6, 1.8);
        t.torsoY = d * L(0, -0.45, 0.4, 0.15); t.torsoX = L(0, -0.25, 0.25, 0.1); t.armLX = -0.4; t.armLZ = 0.5; t.legRX = -0.45; t.legLX = 0.4; break;
      }
      case 'jabR': case 'jabL': { // socos retos (manoplas)
        const R = a.anim === 'jabR';
        const out = L(-0.4, -0.5, -1.55, -1.1), back = -0.6;
        if (R) { t.armRX = out; t.foreRX = L(-1.8, -1.9, -0.05, -0.8); t.armLX = back; t.foreLX = -1.9; t.torsoY = L(0, -0.3, 0.4, 0.2); }
        else { t.armLX = out; t.foreLX = L(-1.8, -1.9, -0.05, -0.8); t.armRX = back; t.foreRX = -1.9; t.torsoY = L(0, 0.3, -0.4, -0.2); }
        t.armRZ = -0.15; t.armLZ = 0.15; t.sockX = 1.6; t.sockLX = 1.6; t.legRX = -0.4; t.legLX = 0.45; t.hipsY = 0.82; break;
      }
      case 'hook': // gancho: o braço vem pela lateral
        t.armRX = -1.25; t.armRY = L(0.5, 0.9, -0.6, -0.3); t.armRZ = L(-1.1, -1.3, -1.2, -1.0); t.foreRX = -1.4; t.sockX = 1.6;
        t.armLX = -0.7; t.foreLX = -1.9; t.torsoY = L(0.2, 0.6, -0.7, -0.4); t.hipsY = 0.8; t.legRX = -0.5; t.legLX = 0.5; break;
      case 'kick': // chute frontal
        t.legRX = L(0.2, 0.5, -1.65, -1.2); t.shinRX = L(0.4, 1.6, 0.05, 0.4); t.legLX = 0.25; t.shinLX = 0.15; t.hipsY = L(0.88, 0.86, 0.94, 0.9);
        t.torsoX = L(0, 0.1, -0.35, -0.15); t.armRX = -0.5; t.armRZ = -0.5; t.armLX = -0.5; t.armLZ = 0.6; t.foreRX = -1.0; t.foreLX = -1.0; break;
      case 'flip': // mortal para trás (Sombrinha de Duelo)
        t.armRX = L(-0.5, -2.8, -2.6, -1.0); t.armLX = L(-0.5, -2.6, -2.4, -0.8); t.armRZ = -0.4; t.armLZ = 0.4; t.blade = 0.8;
        t.legRX = -1.4; t.shinRX = 2.0; t.legLX = -1.3; t.shinLX = 2.0; t.hipsY = 0.85; break;
      case 'strum': // instrumentos (harpa, flauta): segura com a esquerda e dedilha com a direita
        t.armRX = -0.9; t.armRZ = -0.25; t.foreRX = -0.9; t.blade = 0.4; t.armLX = -1.1; t.armLZ = -0.35; t.foreLX = -1.0;
        t.armRY = Math.sin(a.t * 30) * 0.25; t.torsoY = L(0, 0.15, -0.1, 0); t.headX = 0.15 + Math.sin(a.t * 12) * 0.05; break;
      case 'ring': // sino: ergue e balança
        t.armRX = L(-0.8, -2.6, -1.4, -1.6); t.armRZ = L(-0.2, -0.5, 0.2, 0); t.foreRX = -0.2; t.blade = L(0, -0.6, 0.6, 0.2);
        t.armLX = -0.5; t.armLZ = 0.6; t.torsoY = L(0, -0.25, 0.25, 0); t.headX = -0.15; break;
      case 'toss': // arremesso por baixo/lado (cartas, bombas, funda)
        t.armRX = L(0.2, 0.7, -1.5, -1.1); t.armRY = L(0, 0.3, -0.2, 0); t.armRZ = -0.3; t.foreRX = L(-0.3, -0.8, -0.05, -0.3); t.sockX = 1.6;
        t.torsoY = L(0, -0.5, 0.45, 0.2); t.torsoX = L(0, -0.1, 0.25, 0.1); t.armLX = -0.6; t.armLZ = 0.5; t.legRX = 0.4; t.legLX = -0.4; break;
      case 'bash': // pancada com escudo / tonfas cruzadas à frente
        t.armLX = L(-0.8, -1.2, -1.5, -1.3); t.armLZ = L(0.4, 0.3, -0.25, -0.1); t.foreLX = L(-1.4, -1.6, -0.6, -0.9); t.sockLX = 2.3;
        t.armRX = L(-0.4, -0.3, -1.0, -0.8); t.armRZ = -0.3; t.foreRX = -1.0; t.sockX = 1.9;
        t.torsoX = L(0, -0.15, 0.4, 0.2); t.torsoY = L(0, 0.4, -0.25, 0); t.hipsY = L(0.86, 0.84, 0.78, 0.82); t.legRX = -0.7; t.legLX = 0.6; break;
      case 'vault': // salto apoiado no bastão
        t.armRX = L(-1.2, -2.0, -2.9, -1.4); t.armLX = L(-1.2, -1.9, -2.8, -1.4); t.armRZ = -0.2; t.armLZ = 0.2; t.foreRX = -0.2; t.foreLX = -0.2; t.sockX = L(2.6, 4.0, 4.4, 2.8);
        t.legRX = L(-0.5, -1.4, -1.6, -0.6); t.shinRX = L(0.6, 0.3, 0.1, 0.5); t.legLX = L(0.4, -1.2, -1.5, 0.2); t.shinLX = L(0.4, 0.4, 0.2, 0.3);
        t.torsoX = L(0.2, 0.4, -0.2, 0.2); t.hipsY = L(0.82, 0.86, 0.95, 0.8); break;
      case 'pray': // mãos juntas, depois abre
        t.armRX = L(-0.6, -1.1, -2.6, -2.2); t.armLX = L(-0.6, -1.1, -2.6, -2.2); t.armRZ = L(-0.1, 0.35, -0.5, -0.4); t.armLZ = L(0.1, -0.35, 0.5, 0.4); t.foreRX = L(-0.6, -1.4, -0.1, -0.2); t.foreLX = L(-0.6, -1.4, -0.1, -0.2);
        t.blade = 0; t.headX = L(0, 0.35, -0.4, -0.3); t.torsoX = L(0, 0.2, -0.2, -0.1); break;
      case 'stomp': // tambores: bate com as duas mãos e pisa
        t.armRX = L(-0.6, -2.0, -0.7, -0.9); t.armLX = L(-0.6, -2.0, -0.7, -0.9); t.armRZ = -0.4; t.armLZ = 0.4; t.foreRX = L(-0.6, -1.2, -0.4, -0.5); t.foreLX = L(-0.6, -1.2, -0.4, -0.5); t.blade = 1.2;
        t.legRX = L(0, -1.2, 0.1, 0); t.shinRX = L(0.2, 1.4, 0.1, 0.2); t.hipsY = L(0.88, 0.94, 0.78, 0.84); t.torsoX = L(0, -0.2, 0.3, 0.1); break;
      case 'pounce': // bote: agacha e salta com as garras à frente
        t.armRX = L(-0.2, 0.3, -2.0, -1.6); t.armLX = L(-0.2, 0.3, -2.0, -1.6); t.armRZ = -0.3; t.armLZ = 0.3; t.foreRX = -0.3; t.foreLX = -0.3; t.blade = 1.4; t.bladeL = 1.4;
        t.torsoX = L(0.2, 0.7, 0.5, 0.3); t.hipsY = L(0.84, 0.6, 0.85, 0.82); t.legRX = L(-0.5, -1.2, 0.4, 0.2); t.shinRX = L(0.6, 1.8, 0.2, 0.3); t.legLX = L(0.3, -0.8, 0.6, 0.3); t.shinLX = L(0.4, 1.6, 0.4, 0.3); break;
    }
    // armas duplas: a mão esquerda também segura a sua lâmina num ângulo natural se a pose não definiu
    if (this.grip === 'dual' && t.bladeL === undefined && t.sockLX === Math.PI / 2) t.bladeL = 1.2;
  }
}

const smoothstepT = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
