// main.js — inicialização, laço principal, estados do jogo (menu/jogo/morte),
// configurações gráficas adaptativas e integração de todos os sistemas.
import { loadHero } from './hero.js';
import { armorPump } from './heroArmor.js';
import * as THREE from './lib/three.module.min.js';
import { EventBus, isTouchDevice } from './utils.js';
import { createRegionWorld } from './islands.js';
import { Environment } from './environment.js';
import { Professions } from './professions.js';
import { WorldEvents } from './events.js';
import { ISLANDS, DUNGEONS, regionIsland } from './data.js';
import { Player } from './player.js';
import { CameraController } from './camera.js';
import { CamLock } from './camlock.js';
import { Sandbox, SANDBOX_SLOT } from './sandbox.js';
import { CombatSystem } from './combat.js';
import { Effects } from './effects.js';
import { EnemyManager } from './enemies.js';
import { NPCManager } from './npcs.js';
import { Inventory } from './inventory.js';
import { Progression } from './progression.js';
import { QuestSystem } from './quests.js';
import { UI } from './interface.js';
import './ui3.js';
import './ui44.js';
import './ui46.js';
import './ui47.js';
import { Input } from './controls.js';
import { SaveSystem } from './save.js';
import { AudioSystem } from './audio.js';
import { NetworkClient } from './multiplayer.js';
import { remapOldAppearance } from './eco.js';
import { EcoClient } from './ecoClient.js';
import { ensureX3, newCharacter } from './eco.js';
import { validRace } from './content/races.js';
import { SEA_REGION, SKY_ISLAND, WHIRLPOOL, WHIRL_EXIT, boatCfgOf, boatName } from './content/boats.js';
import { patchFog, VIEW_FAR } from './ocean.js';
import { FarIslands } from './farislands.js';
import { LightPool } from './lightpool.js';
import { Voyage } from './voyage.js';
import { isArchiRegion, toGlobal, nearestIsland, PORT_RANGE, isOldSeaPos, oldSeaIsland } from './content/archipelago.js';

const START = ISLANDS.alvorecer.start;

class Game {
  constructor() {
    this.events = new EventBus();
    this.time = 0; this.running = false; this.hitStop = 0;
    this.state = { opened: [], discovered: [], flags: {} };
    this.x3 = ensureX3({}).x3;
    this.eco = new EcoClient(this);
    this.touch = isTouchDevice();
    this.canvas = document.getElementById('game');
    this.renderer = makeRenderer(this.canvas, this.touch);
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbfe6ff);
    this.scene.fog = new THREE.Fog(0xbfe6ff, 100, 380);
    this.cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 1200);
    this.cam.position.set(60, 40, 80);
    this.save = new SaveSystem(this);
    this.audio = new AudioSystem(this);
    this.ui = new UI(this);
    this.ui.init3?.();
    this.input = new Input(this, this.canvas);
    this.input.setTouchMode(this.touch);
    this.dynRes = 1; this.frameTimes = []; this.resCheck = 0;
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.onResize(), 300));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.running) this.save.save(); });
    window.addEventListener('pagehide', () => { if (this.running) this.save.save(); });
  }
  get settings() { return this.save.settings; }

  async init() {
    this.ui.showScreen('loading');
    if (this.settings.heroTest !== false) loadHero().catch(() => {}); // 4.7: modelo de teste (carrega em paralelo)
    this.region = 'alvorecer';
    this.lightPool = new LightPool(this.scene, 8); // 4.14: número fixo de luzes (trocar de região sem travar)
    this.world = createRegionWorld(this, 'alvorecer');
    await this.world.build((l, p) => this.ui.setLoading(l, p));
    this.world.poolLights = this.lightPool.adopt(this.world.root); this.lightPool.setSources(this.world.poolLights);
    this.far = new FarIslands(this); this.far.setRegion('alvorecer'); // 4.14: o resto do arquipélago no horizonte
    this.voyage = new Voyage(this);
    this.env = new Environment(this);
    this.prof = new Professions(this);
    this.ui.setLoading('Despertando criaturas', 97);
    await new Promise((r) => setTimeout(r, 0));
    this.effects = new Effects(this);
    this.inventory = new Inventory(this);
    this.progression = new Progression(this);
    this.combat = new CombatSystem(this);
    this.player = new Player(this);
    this.camera = new CameraController(this.cam, this.world);
    this.enemies = new EnemyManager(this);
    this.quests = new QuestSystem(this);
    this.npcs = new NPCManager(this);
    this.camlock = new CamLock(this);
    this.sandbox = new Sandbox(this);
    this.net = new NetworkClient(this);
    this.worldEvents = new WorldEvents(this);
    this.enemies.loadRegion('alvorecer');
    this.npcs.loadRegion('alvorecer');
    this.progression.recompute();
    this.player.root.visible = false;
    this.applySettings(true);
    this.ui.setLoading('Pronto', 100);
    this.ui.showScreen('title');
    this.last = performance.now();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  // ---------------- CONFIGURAÇÕES ----------------
  quality() { const q = this.settings.quality; return q === 'auto' ? (this.touch ? 'medio' : 'alto') : q; }
  applySettings(full = false) {
    const s = this.settings, q = this.quality();
    const dpr = window.devicePixelRatio || 1;
    const base = q === 'baixo' ? Math.min(dpr, 1) : q === 'medio' ? Math.min(dpr, 1.5) : Math.min(dpr, 2);
    const pr = Math.max(0.5, base * s.resScale * (s.autoRes ? this.dynRes : 1));
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(innerWidth, innerHeight);
    if (this.effects) { this.effects.setPixelScale(pr); this.effects.quality = q === 'baixo' ? 0.5 : 1; }
    const shadows = s.shadows && q !== 'baixo';
    if (this.world) {
      const sun = this.world.sun;
      if (sun.castShadow !== shadows || full) {
        this.applyWorldSettings(this.world, q);
        this.scene.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => (m.needsUpdate = true)); } });
      }
      this.world.setDensity(s.density * (q === 'baixo' ? 0.45 : q === 'medio' ? 0.75 : 1));
      const [near, far] = q === 'baixo' ? [60, 220] : q === 'medio' ? [90, 320] : [110, 400];
      this.scene.fog.near = near; this.scene.fog.far = far;
      if (this.env) { this.env.fogNear = near; this.env.fogFar = far; }
      this.world.waterMat.uniforms.uFogNear.value = near; this.world.waterMat.uniforms.uFogFar.value = far;
      // 4.14: a névoa deixa ver as outras ilhas bem longe (até 12× a distância normal da névoa)
      this.cam.far = Math.min(5000, far * VIEW_FAR * (s.renderDist ?? 1) + 100); this.cam.updateProjectionMatrix();
    }
    this.audio.setVolumes(s.sfx, s.music, s.ambient ?? 0.6, s.ui ?? 0.8);
    this.applySettings3?.(s, q);
    this.ui?.hideJoystick();
    document.getElementById('fps').classList.toggle('hidden', !s.fps);
  }
  // 4.14: sombra, densidade e névoa de uma região (também a que está sendo montada em segundo plano, antes da troca)
  applyWorldSettings(w, q = this.quality()) {
    const s = this.settings, shadows = s.shadows && q !== 'baixo', size = q === 'alto' ? 2048 : 1024, sun = w.sun;
    if (sun) {
      sun.castShadow = shadows;
      if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    }
    if (w !== this.world) w.setDensity(s.density * (q === 'baixo' ? 0.45 : q === 'medio' ? 0.75 : 1));
    const u = w.waterMat?.uniforms; if (u && this.scene.fog) { u.uFogNear.value = this.scene.fog.near; u.uFogFar.value = this.scene.fog.far; u.uFogColor.value.copy(this.scene.fog.color); }
  }
  onResize() {
    this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
    this.ui.checkRotate();
    this.ui.hideJoystick();
  }

  // ---------------- FLUXO ----------------
  previewCharacter(app, weaponId) {
    const p = this.player;
    p.setAppearance(app);
    p.refreshEquipment({ weapon: this.inventory.make(weaponId), helmet: null, armor: this.inventory.make('tunica_viajante'), ring: null });
    const x = 0, z = 31.5, y = this.world.groundHeight(x, z);
    p.pos.set(x, y, z); p.facing = 0.35; p.root.rotation.y = p.facing; p.root.visible = true;
    p.action = null; p.dodge = null; p.dead = false; p.vel.set(0, 0, 0); p.speed2d = 0;
    this.camera.menuFocus = { x, y, z, ry: 0.35 };
  }
  async startSlot(i) {
    const s = this.save.data.slots[i]; if (!s) return;
    if (this.busy) return;
    this.save.slot = i; this.save._lastSaveTime = this.time;
    const inv = this.inventory, fresh = !s.prog;
    // personagem novo: dados iniciais pela mesma função usada no servidor
    const D = fresh ? newCharacter(s.startWeapon) : ensureX3({ inv: s.inv, prog: s.prog, quests: s.quests || {}, prof: s.prof || {}, state: { visited: ['alvorecer'], mapRewards: [], ...(s.state || {}) }, x3: s.x3 });
    if (fresh) { D.prog.race = validRace(s.appearance?.race); D.prog.racePicked = true; } // 4.2: raça escolhida na criação (4.13: marcada como escolhida)
    inv.load(D.inv); this.progression.load(D.prog); this.quests.load(D.quests);
    this.prof.load(D.prof);
    this.state = { opened: [], discovered: [], flags: {}, visited: ['alvorecer'], mapRewards: [], ...D.state };
    if (fresh) D.x3.look = { face: 0, hat: 0, cape: 0, mask: 0, accessory: 0, fx: 0, ...(s.appearance || {}) }; // índices 3.0 da tela de criação
    this.x3 = D.x3;
    this.eco.pending.clear(); this.eco.busy.clear();
    let region = ISLANDS[s.region] ? s.region : 'alvorecer';
    // 4.14: navegando quando saiu? volta a bordo (o mar agora é contínuo). Sem barco: volta ao porto.
    const canGo = (id) => (ISLANDS[id]?.minLevel || 1) <= (D.prog?.level || 1) && (id === 'alvorecer' || (this.state.visited || []).includes(id));
    if (region === SEA_REGION && isOldSeaPos(s.pos)) { region = oldSeaIsland(s.pos, canGo); s.pos = null; s.aboard = false; } // mapa antigo do mar
    this.aboard = !!(s.aboard && boatCfgOf(D.x3) && isArchiRegion(region));
    if (region === SEA_REGION && !this.aboard) { const n = s.pos ? nearestIsland(s.pos.x, s.pos.z).id : 'alvorecer'; region = n && canGo(n) ? n : 'alvorecer'; s.pos = null; }
    else if (s.aboard && !this.aboard) s.pos = null; // estava navegando, mas não tem mais barco: acorda no porto
    if (region !== this.world.id) await this.loadRegion(region, null, true);
    const p = this.player;
    p.setAppearance({ ...(s.appearance || { skin: 1, hairColor: 1, hairStyle: 0, outfit: 0 }), race: this.progression.race || 'humano' });
    p.refreshEquipment(inv.equipment);
    this.applyLook();
    this.progression.recompute();
    p.buffs = {}; p.buffInfo = {}; p.shield = 0; p.slowT = 0; p.action = null; p.dodge = null; p.dead = false; p.vel.set(0, 0, 0);
    this.combat.cooldowns = {}; this.combat.cancelCharge();
    const pos = s.pos || (region === 'alvorecer' ? START : ISLANDS[region].respawn);
    p.pos.set(pos.x, this.world.groundHeight(pos.x, pos.z, (pos.y ?? 0) + 1), pos.z);
    if (this.aboard) p.pos.y = 0;
    p.facing = pos.f ?? START.f;
    p.hp = fresh ? this.progression.stats.maxHp : Math.max(1, s.hp ?? this.progression.stats.maxHp);
    p.energy = fresh ? this.progression.stats.maxEnergy : (s.energy ?? this.progression.stats.maxEnergy);
    p.root.visible = true;
    this.syncBoat(); this.world.showMyBoat?.();
    this.syncWorldState();
    this.enemies.resetAll();
    this.riding = null;
    this.camera.mode = 'play'; this.camera.menuFocus = null; this.camera.snap(p);
    this.running = true; this.ui.hideJoystick();
    this.ui.showScreen(null);
    document.getElementById('hud').classList.remove('hidden');
    this.ui.updateTracker(); this.ui.updateSkillbar(true);
    this.ui.setPlayerInfo(s.name, s.appearance);
    delete s.fresh;
    this.save.save();
    this.net.onCharacterStart?.();
    if (this.aboard) this.net.sendBoard?.(true); // depois de entrar na região (o servidor confere)
    this.ui.updateBoatHud?.();
    if (fresh) {
      this.ui.banner('Bem-vindo(a) à', 'Ilha do Alvorecer');
      setTimeout(() => this.ui.toast('Siga a estrada para o norte e fale com o Ancião Bram (!) na vila.', 'gold'), 2500);
      if (!this.touch) setTimeout(() => this.ui.toast('WASD para mover · clique para atacar · arraste o mouse para girar a câmera'), 5500);
    } else if (i !== SANDBOX_SLOT) this.ui.toast(`Bem-vindo(a) de volta, ${s.name}!`, 'gold');
  }
  // Aparência completa (cosméticos 3.0, transmutação, título, montaria) aplicada ao modelo
  applyLook() {
    const p = this.player, x = this.x3 || {};
    const slot = this.save.data.slots[this.save.slot];
    const app = { ...(x.look || remapOldAppearance(slot?.appearance || {})), race: this.progression.race || 'humano' };
    p.setAppearance?.(app);
    p.setTransmog?.(x.tmog || {}, this.inventory.equipment);
    p.setExtras?.({ ...app, spec: this.progression.mainSpec?.(), glow: this.progression.stats.glow });
    if (x.mount && !this.inventory) p.dismount?.();
    this.events.emit('lookChanged');
  }
  syncWorldState() {
    for (const it of this.world.interactables) {
      if (it.chest && !it.perRun) it.chest.userData.lid.rotation.x = this.state.opened.includes(it.id) ? -1.9 : 0;
      if (it.kind === 'resource') { it.active = true; it.mesh.visible = true; }
    }
  }

  // ---------------- REGIÕES, VIAGEM E MASMORRAS ----------------
  canTravel(island) {
    const I = ISLANDS[island]; if (!I || I.sea) return { ok: false, why: 'Destino desconhecido.' };
    if (island === regionIsland(this.world.id)) return { ok: false, why: 'Você já está aqui.' };
    if (this.progression.level < I.minLevel) return { ok: false, why: `Requer nível ${I.minLevel}.` };
    if (I.requiresVisit && !(this.state.visited || []).includes(I.requiresVisit)) return { ok: false, why: `Visite antes a ${ISLANDS[I.requiresVisit].name}.` };
    if (island === SKY_ISLAND && !(this.state.visited || []).includes(SKY_ISLAND)) return { ok: false, why: 'Só pelo Redemoinho do Mar Aberto (com seu barco).' };
    return { ok: true };
  }
  // ---------------- 4.6 / 4.14: NAVEGAÇÃO ----------------
  // 4.14: "a bordo" vale em qualquer água do arquipélago (não existe mais um lugar separado para o mar)
  syncBoat() { this.player.setBoat(this.aboard && !this.world?.isDungeon ? boatCfgOf(this.x3) : null); this.ui?.updateBoatHud?.(); }
  // Zarpar: o seu barco já está amarrado ao lado do píer; você sobe nele e sai navegando (sem tela de carregamento).
  // De Aeris (a ilha do céu) o barco desce até o mar, ao lado do Redemoinho (aí sim com a transição).
  async setSail() {
    const x = this.x3 || {}, cfg = boatCfgOf(x);
    if (!cfg) { this.ui.toast('Você ainda não tem barco. Compre um com o barqueiro.', 'red'); return false; }
    if (this.aboard) { this.ui.toast('Você já está a bordo.'); return false; }
    if (this.riding) { this.ui.toast('Você está no barco de outro jogador. Desça antes (botão no alto da tela).', 'red'); return false; }
    const here = regionIsland(this.world.id);
    if (DUNGEONS[this.world.id] || this.world.isSea || this.busy) return false;
    this.ui.closeDialog(); this.ui.closePanel();
    if (here === SKY_ISLAND) {
      this.lastIsland = here;
      this.aboard = true;
      await this.loadRegion(SEA_REGION, WHIRL_EXIT, false, 'descend');
      if (this.world.id !== SEA_REGION) { this.aboard = false; this.syncBoat(); return false; }
      this.net.sendBoard?.(true);
      setTimeout(() => this.ui.toast(`${boatName(x)}: use o direcional para navegar. As ilhas aparecem no horizonte, com o nome e a distância.`, 'gold'), 600);
      return true;
    }
    return this.embark();
  }
  // Onde o barco fica amarrado: ao lado do píer (o mesmo lugar onde ele aparece quando você não está navegando)
  mooring(w = this.world, cfg = boatCfgOf(this.x3)) {
    if (!w?.dockPos || !cfg || !w.mooringFor) return null;
    return w.mooringFor(cfg);
  }
  embark() {
    const p = this.player, w = this.world, cfg = boatCfgOf(this.x3), m = this.mooring(w, cfg);
    if (!m) { this.ui.toast('Não há cais aqui.', 'red'); return false; }
    const port = ISLANDS[w.id]?.port;
    if (port && Math.hypot(p.pos.x - port.x, p.pos.z - port.z) > PORT_RANGE) { this.ui.toast('Vá até o porto para embarcar.', 'red'); return false; }
    if (p.dead || p.cinematic) return false;
    p.setMount?.(null);
    this.aboard = true;
    // o barco amarrado vira o seu barco: você fica ao leme (o leme fica a 30% do comprimento, atrás do meio)
    p.pos.set(m.x, 0, m.z - m.len * 0.3 - 0.2); p.facing = 0; p.vel.set(0, 0, 0); p.action = null; p.dodge = null;
    this.syncBoat(); w.showMyBoat?.(); this.camera.snap(p);
    this.audio.play('click');
    this.net.sendBoard?.(true);
    this.save.save();
    this.ui.updateBoatHud?.();
    this.ui.toast(`Você embarcou no ${boatName(this.x3)}! Navegue até outra ilha: os nomes aparecem no horizonte. Para desembarcar, pare no anel dourado de um cais.`, 'gold');
    return true;
  }
  // Desembarcar no cais (anel dourado): você sobe no píer e o barco fica amarrado ao lado
  disembark() {
    const p = this.player, w = this.world, m = this.mooring(w);
    if (!this.aboard || !m || p.cinematic) return false;
    if (Math.hypot(p.pos.x - m.x, p.pos.z - (m.z - m.len * 0.3)) > 26) { this.ui.toast('Chegue mais perto do cais (anel dourado).', 'red'); return false; }
    this.aboard = false; this.syncBoat();
    const [dx, dz] = w.dockPos;
    p.pos.set(dx, w.groundHeight(dx, dz + 2, 3), dz + 2); p.facing = Math.PI; p.vel.set(0, 0, 0); p.boatSpeed = 0;
    w.showMyBoat?.();
    this.camera.snap(p);
    this.net.sendBoard?.(false);
    this.save.save();
    this.ui.updateBoatHud?.();
    this.ui.toast(`Você desembarcou na ${ISLANDS[w.id]?.name || 'ilha'}. O barco fica amarrado ao lado do píer.`, 'gold');
    return true;
  }
  // 4.14: passageiro no barco de outro jogador (o servidor decide; aqui só a tela e a posição)
  onRide(m) {
    const p = this.player;
    if (m.op === 'on') {
      if (this.aboard) return;
      this.riding = { cap: m.cap, seat: m.seat, name: m.name || 'capitão' };
      p.setMount?.(null); p.action = null; p.dodge = null; p.vel.set(0, 0, 0);
      this.audio.play('click');
      this.ui.toast(`Você subiu no barco de ${this.riding.name}. Boa viagem! Para descer, use o botão no alto da tela.`, 'gold');
    } else if (m.op === 'off') {
      const was = this.riding; this.riding = null;
      if (p.model) p.model.position.y = 0;
      if (m.region && Array.isArray(m.p)) { // longe do cais: o servidor levou você ao porto mais perto
        if (m.region !== this.world.id) this.loadRegion(m.region, { x: m.p[0], z: m.p[2], f: Math.PI }, false, 'boat', { server: true });
        else { p.pos.set(m.p[0], this.world.groundHeight(m.p[0], m.p[2], 50), m.p[2]); p.vel.set(0, 0, 0); this.camera.snap(p); }
      } else if (was && this.world.dockPos) { // no cais: desce no píer
        const [dx, dz] = this.world.dockPos, k = (was.seat % 2 ? 0.7 : -0.7), z = dz - Math.min(6, was.seat);
        p.pos.set(dx + k, this.world.groundHeight(dx + k, z, 3), z); p.facing = Math.PI; p.vel.set(0, 0, 0); this.camera.snap(p);
      }
      if (m.msg) this.ui.toast(m.msg, 'gold');
    } else if (m.op === 'mode' && m.mode) this.settings.boardMode = m.mode;
    this.ui.updateBoatHud?.();
  }
  // o servidor não deixou embarcar (sem barco, longe do porto…)
  onBoardDenied(m) {
    this.ui.toast(m.why || 'Não foi possível embarcar.', 'red');
    if (!this.aboard) return;
    this.aboard = false; this.syncBoat(); this.world.showMyBoat?.(); this.ui.updateBoatHud?.();
    const w = this.world, p = this.player;
    if (w.isSea) { const g0 = toGlobal(w.id, p.pos.x, p.pos.z), n = nearestIsland(g0.x, g0.z).id, isl = ISLANDS[n] && (ISLANDS[n].minLevel || 1) <= this.progression.level ? n : 'alvorecer', R = ISLANDS[isl].respawn; this.loadRegion(isl, { x: R.x, z: R.z, f: Math.PI }, false, 'boat'); return; }
    const R = ISLANDS[w.id]?.respawn; // na água, longe da terra: volta ao ponto de partida da ilha
    if (R && w.getHeight(p.pos.x, p.pos.z) < -1.5) { p.pos.set(R.x, w.groundHeight(R.x, R.z, 50), R.z); p.vel.set(0, 0, 0); this.camera.snap(p); this.net.command?.('tp', { p: [R.x, +p.pos.y.toFixed(2), R.z] }); }
  }
  // O barco entrou no olho do Redemoinho
  onWhirlpool() {
    const p = this.player; if (p.cinematic || this.busy) return;
    const A = ISLANDS[SKY_ISLAND], lvl = this.progression.level;
    const rv = A.requiresVisit && !(this.state.visited || []).includes(A.requiresVisit);
    if (lvl < A.minLevel || rv) {
      // forte demais: o redemoinho cospe o barco para fora
      const dx = p.pos.x - WHIRLPOOL.x, dz = p.pos.z - WHIRLPOOL.z, d = Math.hypot(dx, dz) || 1;
      p.pos.x = WHIRLPOOL.x + (dx / d) * (WHIRLPOOL.pull + 6); p.pos.z = WHIRLPOOL.z + (dz / d) * (WHIRLPOOL.pull + 6); p.boatSpeed = 0;
      this.camera.shake(0.4); this.effects.splash(p.pos.clone());
      if (this.time - (this._whirlMsg || -9) > 3) { this._whirlMsg = this.time; this.ui.toast(lvl < A.minLevel ? `O Redemoinho cospe o seu barco para longe! Só aguenta o mergulho quem tem nível ${A.minLevel}.` : `O Redemoinho cospe o seu barco para longe! Visite antes ${ISLANDS[A.requiresVisit].name}.`, 'red'); }
      return;
    }
    const dx = p.pos.x - WHIRLPOOL.x, dz = p.pos.z - WHIRLPOOL.z;
    p.cinematic = { phase: 'spin', t: 0, a: Math.atan2(dz, dx), r: Math.max(4, Math.hypot(dx, dz)) };
    this.ui.closePanel(); this.ui.closeDialog();
    this.audio.play('bossroar'); this.camera.shake(0.5);
    this.ui.toast('O Redemoinho agarrou o seu barco!', 'gold');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      for (let i = 0; i < 200 && p.cinematic && !p.cinematic.done; i++) await wait(50);
      if (!p.cinematic) return;
      const A = ISLANDS[SKY_ISLAND], R = A.respawn;
      this.aboard = false;
      await this.loadRegion(SKY_ISLAND, { x: R.x, z: R.z, f: Math.PI, drop: 140 }, false, 'sky');
      if (this.world.id !== SKY_ISLAND) { p.cinematic = null; this.aboard = true; this.syncBoat(); return; }
      this.net.sendBoard?.(false);
      this.ui.toast('Você foi arremessado acima das nuvens!', 'gold');
      this._landWatch = true;
    })();
  }
  onWhirlEject() { this.camera.shake(0.8); this.audio.play('jump'); this.effects.burst(this.player.pos.clone(), 0xdff4ff, 40, 8); }
  async travel(island) {
    const c = this.canTravel(island);
    if (!c.ok) { this.ui.toast(c.why, 'red'); return false; }
    if (this.riding) { this.ui.toast('Você está no barco de outro jogador. Desça antes (botão no alto da tela).', 'red'); return false; }
    this.ui.closeDialog(); this.ui.closePanel();
    const was = this.aboard; this.aboard = false;
    await this.loadRegion(island, ISLANDS[island].start || ISLANDS[island].respawn, false, 'boat');
    if (this.world.id !== island) { this.aboard = was; this.syncBoat(); return false; }
    if (was) this.net.sendBoard?.(false);
    return true;
  }
  async enterDungeon(dgId) {
    const dg = DUNGEONS[dgId]; if (!dg) return;
    if (this.progression.level < dg.minLevel) { this.ui.toast(`${dg.name}: requer nível ${dg.minLevel}. Recomendado ${dg.level}, em grupo.`, 'red'); return; }
    this.ui.closeDialog();
    await this.loadRegion(dgId, { x: 0, z: -2, f: Math.PI }, false, 'dungeon');
    this.ui.banner('Masmorra', dg.name);
    setTimeout(() => this.ui.toast('Derrote os inimigos de cada sala para abrir a próxima porta. Cuidado com as armadilhas!'), 1800);
  }
  async leaveDungeon() {
    const dg = DUNGEONS[this.world.id]; if (!dg) return;
    await this.loadRegion(dg.island, dg.exitTo, false, 'dungeon');
  }
  // Troca a região ativa: descarta a geometria antiga e constrói a nova.
  async loadRegion(region, spawn, silent = false, kind = 'boat', opts = {}) {
    if (this.busy) return; this.busy = true;
    this.voyage?.cancel();
    const wasRunning = this.running; let failed = false;
    this.running = false;
    if (wasRunning) this.save.save();
    const isDg = !!DUNGEONS[region], name = isDg ? DUNGEONS[region].name : ISLANDS[region].name;
    this.ui.transition(true, kind, name, ISLANDS[regionIsland(region)]?.level);
    const t0 = performance.now();
    try {
    await new Promise((r) => setTimeout(r, 30));
    // limpeza de tudo que pertence à região antiga
    this.combat.clearRegion?.();
    this.effects.clearAll?.();
    this.prof.cancelFishing();
    this.ui.setTarget(null); this.ui.bossBar(null);
    this.enemies.clear(); this.npcs.clear();
    this.worldEvents.clear();
    this.world.dispose();
    this.world = createRegionWorld(this, region);
    this.region = region;
    await this.world.build((l, p) => this.ui.transitionProgress(l, p));
    this.world.poolLights = this.lightPool.adopt(this.world.root); this.lightPool.setSources(this.world.poolLights);
    this.far?.setRegion(region);
    if (this.env) this.env.blend = null;
    if (!isArchiRegion(region)) this.aboard = false;
    this.camera.world = this.world;
    this.enemies.loadRegion(region);
    this.audio.setRegion?.(region, this.env?.night || 0);
    this.npcs.loadRegion(region);
    const isl = regionIsland(region);
    if (!isDg && !ISLANDS[isl]?.sea && !(this.state.visited ||= []).includes(isl)) this.state.visited.push(isl);
    this.applySettings(true);
    const p = this.player;
    if (spawn) {
      p.pos.set(spawn.x, this.aboard ? 0 : this.world.groundHeight(spawn.x, spawn.z, 50), spawn.z);
      p.facing = spawn.f ?? Math.PI; p.vel.set(0, 0, 0); p.action = null; p.dodge = null;
      if (spawn.drop) { p.pos.y += spawn.drop; p.onGround = false; p.vel.y = -4; }
      this.camera.snap(p);
    }
    this.syncBoat(); this.world.showMyBoat?.();
    this.syncWorldState();
    // (ao abrir o personagem, quem entra na região no servidor é o início da sessão online, já na posição certa)
    if (wasRunning) this.net.onRegionChange?.(region, opts);
    // a transição tem duração mínima para a viagem de barco ser perceptível
    const minT = silent ? 0 : kind === 'boat' || kind === 'sail' ? 1600 : kind === 'sky' ? 1200 : 700;
    const left = minT - (performance.now() - t0); if (left > 0) await new Promise((r) => setTimeout(r, left));
    } catch (e) {
      // nunca deixa o jogo preso na tela de carregamento: avisa e devolve o controle ao jogador
      console.error('Falha ao carregar a região', region, e);
      this.ui.toast('Não foi possível carregar essa área. Tente de novo.', 'red');
      failed = true;
    }
    this.ui.transition(false);
    this.busy = false;
    if (wasRunning) {
      this.running = true; this.ui.hideJoystick();
      this.save.save();
      if (!isDg && !failed) this.ui.banner(kind === 'sail' || kind === 'descend' ? 'Você zarpou para o' : kind === 'sky' ? 'Arremessado até os' : kind === 'boat' ? 'Você chegou à' : 'De volta à', name);
      this.ui.updateTracker();
    }
    if (!failed) this.events.emit('regionChanged', region);
  }
  quitToMenu() {
    if (this.running) this.save.save();
    const wasOnline = this.save.slot === 3 && this.net.playing;
    if (wasOnline) this.net.flushSave();
    this.running = false;
    this.ui.closeDialog(); this.ui.closePanel(); this.ui.bossBar(null);
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('btn-show').classList.add('hidden');
    if (wasOnline) { this.net.leaveGame?.(); } else this.net.disconnect();
    this.prof.cancelFishing(); this.worldEvents.clear();
    this.player.root.visible = false;
    this.npcs.hideLabels();
    this.camera.mode = 'menu'; this.camera.menuFocus = null;
    this.save.slot = -1;
    if (wasOnline) this.ui.openAccount(); else this.ui.showScreen('title');
  }
  onPlayerDeath() {
    this.audio.play('die');
    this.ui.log('Você foi derrotado.');
    this.ui.showDeath();
  }
  respawn() {
    this.eco.run('death', {}, { key: 'death' });
    // 4.14: passageiro: renasce onde está e desce do barco (o servidor leva ao cais ou ao porto mais perto)
    if (this.riding) {
      const p = this.player; p.respawn(p.pos.x, p.pos.z); p.buffs = {}; p.buffInfo = {}; p.shield = 0;
      this.net.rideCmd?.('leave');
      return;
    }
    // 4.14: derrotado navegando: acorda em terra (o barco fica amarrado no porto da ilha mais próxima)
    if (this.aboard || this.world.isSea) {
      const was = this.aboard; this.aboard = false; this.syncBoat(); if (was) this.net.sendBoard?.(false);
      if (this.world.isSea) {
        const g0 = toGlobal(this.world.id, this.player.pos.x, this.player.pos.z), n = nearestIsland(g0.x, g0.z).id;
        const isl = ISLANDS[n] && (ISLANDS[n].minLevel || 1) <= this.progression.level ? n : 'alvorecer', R = ISLANDS[isl].respawn;
        this.player.respawn(R.x, R.z); this.player.pos.y = 0;
        this.loadRegion(isl, { x: R.x, z: R.z, f: Math.PI }, false, 'boat');
        return;
      }
      this.world.showMyBoat?.();
    }
    const isDg = !!DUNGEONS[this.world.id];
    const R = isDg ? { x: 0, z: -2 } : ISLANDS[this.world.id].respawn;
    this.player.respawn(R.x, R.z);
    this.player.buffs = {}; this.player.buffInfo = {}; this.player.shield = 0;
    this.player.facing = Math.PI; this.camera.snap(this.player);
    this.save.save();
  }

  // ---------------- LAÇO PRINCIPAL ----------------
  frame() {
    const now = performance.now();
    // Mede a taxa real da tela/sistema (média móvel do intervalo entre chamadas do navegador).
    const raw = now - (this.lastRaf || now);
    this.lastRaf = now;
    if (raw > 4 && raw < 100) this.rafDt = this.rafDt ? this.rafDt * 0.95 + raw * 0.05 : raw;
    // Limite de FPS escolhido pelo jogador (0 = taxa da tela).
    // Se o limite for >= taxa da tela, não pula nada: pular por variação de tempo derrubava 60 -> 30.
    const cap = +this.settings.fpsCap || 0;
    const screenHz = this.rafDt ? 1000 / this.rafDt : 60;
    if (cap > 0 && cap < screenHz * 0.92) {
      const interval = 1000 / cap;
      const elapsed = now - (this.lastDraw || 0);
      if (elapsed < interval - 2) return; // 2 ms de tolerância para variação do relógio
      // guarda o atraso (limitado) para manter a média exata, ex.: 45 FPS em tela de 60 Hz
      this.lastDraw = now - Math.min(Math.max(elapsed - interval, 0), interval * 0.5);
    } else this.lastDraw = now;
    let rdt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.trackPerf(rdt);
    let dt = rdt;
    if (this.hitStop > 0) { this.hitStop -= rdt; dt = rdt * 0.08; }
    const paused = this.running && (this.ui.panelOpen || !!this.ui.dialogNpc || !document.getElementById('death').classList.contains('hidden'));
    this.input.poll();
    if (this.running && !paused) {
      this.time += dt;
      const p = this.player;
      this.camlock.update();
      this.sandbox.update();
      this.combat.update(dt, this.input);
      p.update(dt, this.input, this.camera);
      this.enemies.update(dt, p);
      this.quests.update(p.pos);
      this.prof.update(dt);
      this.worldEvents.update(dt);
      // Interação contextual
      let best = null, bd = Infinity;
      if (!p.dead) for (const it of this.world.interactables) {
        const d = Math.hypot(it.pos.x - p.pos.x, it.pos.z - p.pos.z);
        if (d < it.radius && d < bd && Math.abs(it.pos.y - p.pos.y) < 3 && it.enabled()) { bd = d; best = it; }
      }
      this.ui.setPrompt(best);
      if (!this.prof.fishing && this.input.consume('interact') && best && !p.action) best.interact();
      this.autosave = (this.autosave || 0) + rdt;
      if (this.autosave > 30) { this.autosave = 0; this.save.save(); }
    }
    if (this.running) {
      if (!paused || this.ui.dialogNpc) this.camera.update(rdt, this.player, this.input, this.settings);
      this.npcs.update(paused ? 0 : dt, this.player, this.cam);
      this.net.update(rdt, this.cam);
      this.ui.update(rdt);
    } else {
      this.camera.updateMenu(rdt);
      if (this.player.root.visible) this.player.animate(rdt);
      if (this.npcs) this.npcs.update(rdt, { pos: new THREE.Vector3(999, 0, 999) }, this.cam);
      if (this.npcs) this.npcs.hideLabels();
    }
    const focus = this.running ? this.player.pos : (this.camera.menuFocus ? new THREE.Vector3(this.camera.menuFocus.x, 0, this.camera.menuFocus.z) : new THREE.Vector3(0, 5, 25));
    if (!this.busy) {
      this.env.update(rdt, this.cam);
      if (this.audio.ctx) this.audio.night = this.env.night || 0;
      this.world.update(paused ? 0 : rdt, focus, this.cam);
    }
    this.effects.update(paused ? 0 : dt, this.cam);
    if (this.running) this.voyage?.update(rdt); // 4.14: prepara a próxima região do arquipélago em segundo plano
    this.far?.update(paused ? 0 : rdt, this.cam);
    this.lightPool?.update(this.cam.position);
    armorPump(8); // 4.12: monta as peças de armadura que faltam, um pouco por quadro (sem travar o jogo)
    this.input.endFrame();
    this.renderer.render(this.scene, this.cam);
  }
  trackPerf(dt) {
    this.frameTimes.push(dt);
    if (this.frameTimes.length > 60) this.frameTimes.shift();
    this.resCheck += dt;
    if (this.resCheck > 2) {
      this.resCheck = 0;
      const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length, fps = 1 / avg;
      if (this.settings.fps) document.getElementById('fps').textContent = `${Math.round(fps)} FPS · ${this.renderer.info.render.calls} draws · ${(this.renderer.getPixelRatio()).toFixed(2)}x · navegador ${Math.round(1000 / (this.rafDt || 16.7))} Hz`;
      if (this.settings.autoRes && this.running) {
        const old = this.dynRes;
        // meta relativa ao limite escolhido (com 30 FPS travado, 30 é o normal, não lentidão)
        const hz = 1000 / (this.rafDt || 16.7); // se o sistema entrega só 30 Hz, 30 não é lentidão
        const target = Math.min(+this.settings.fpsCap || 60, 60, hz);
        if (fps < target * 0.67 && this.dynRes > 0.6) this.dynRes = Math.max(0.6, this.dynRes - 0.1);
        else if (fps > target * 0.95 && this.dynRes < 1) this.dynRes = Math.min(1, this.dynRes + 0.05);
        if (old !== this.dynRes) this.applySettings();
      }
    }
  }
}

// 4.11.1: em alguns PCs o 3D do navegador (WebGL) não liga do jeito "alto desempenho" (placa de vídeo bloqueada,
// notebook com duas placas, aceleração de hardware desligada). Tenta modos mais simples antes de desistir e,
// se nenhum funcionar, explica na tela como ligar o 3D (em vez de só mostrar um erro técnico).
function glWorks(opts) {
  try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2', opts) || c.getContext('webgl', opts) || c.getContext('experimental-webgl', opts); if (!gl) return false; gl.getExtension('WEBGL_lose_context')?.loseContext(); return true; } catch { return false; }
}
function makeRenderer(canvas, touch) {
  const tries = [
    { antialias: !touch, powerPreference: 'high-performance' },
    { antialias: false, powerPreference: 'default' },
    { antialias: false, powerPreference: 'low-power' },
    { antialias: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false, depth: true, stencil: false, precision: 'mediump' },
  ];
  for (const o of tries) {
    if (!glWorks(o)) continue;
    try { return new THREE.WebGLRenderer({ canvas, ...o }); } catch (e) { console.warn('3D: modo não funcionou', o, e?.message); }
  }
  const err = new Error('AETHRA_SEM_3D'); err.noWebGL = true; throw err;
}
export function showNoWebGL() {
  const t = document.getElementById('load-text'); if (!t) return;
  t.innerHTML = `<b>O 3D deste navegador está desligado</b>, por isso o jogo não abre aqui (no celular costuma funcionar).<br><br>
    Para ligar no computador:<br>
    • <b>Chrome ou Edge</b>: Configurações → Sistema → ligue <b>"Usar aceleração de gráficos quando disponível"</b> e clique em <b>Reiniciar</b>.<br>
    • <b>Firefox</b>: Configurações → Geral → Desempenho → desmarque "Usar configurações recomendadas" e marque <b>"Usar aceleração de hardware"</b>; feche e abra o Firefox.<br>
    • Se já estiver ligado: atualize o navegador e o driver da placa de vídeo, ou tente outro navegador (Chrome, Edge ou Firefox).<br>
    • Para conferir se o 3D funciona: abra <b>get.webgl.org</b> — deve aparecer um cubo girando.`;
  t.style.maxWidth = '640px'; t.style.textAlign = 'left'; t.style.lineHeight = '1.45';
  const r = document.createElement('button'); r.className = 'btn'; r.textContent = 'Tentar de novo'; r.style.marginTop = '14px'; r.onclick = () => location.reload();
  t.appendChild(document.createElement('br')); t.appendChild(r);
  window.__aethraNo3D = true;
}

patchFog(); // 4.14: antes de qualquer material ser compilado
let game;
try { game = new Game(); } catch (e) { if (e?.noWebGL || /WebGL/i.test(e?.message || '')) { showNoWebGL(); throw Object.assign(new Error('AETHRA_SEM_3D'), { noWebGL: true }); } throw e; }
window.__game = game; // útil para depuração no console
game.init().catch((e) => {
  console.error(e);
  if (/WebGL/i.test(e?.message || '')) { showNoWebGL(); return; }
  const t = document.getElementById('load-text');
  t.textContent = 'Erro ao iniciar: ' + e.message + '. Verifique se o navegador suporta WebGL.';
});
