// multiplayer.js — cliente de rede (WebSocket) das Atualizações 2.0/3.0.
//
// IMPORTANTE: o jogo roda 100% offline por padrão. NENHUM jogador é simulado.
// Jogadores remotos só aparecem quando você entra numa conta em um servidor real (pasta /server).
//
// Resumo do protocolo (JSON, campo "t"):
//  conta:    register/login/resume → auth · chars/charCreate/charDelete/charPlay → chars/charData
//  save:     save{data,rev} → saveAck{ok,rev} · invops{ops,rev} (economia feita no servidor)
//  presença: region{region,p} · state{p,f,a,hp,mhp,sw,dead} → snap{players} · look · act · correct
//  inimigos: estate · ctrl · eupd · eatk · hit → ehp/edie/espawn/esync · reward · ereset · summon
//  social:   chat{ch} · party · guild · invite · trade · market · support · wevent/evact
//  3.0:      eco{k,a,opId} (economia no servidor) · cast/hit/perfect (dano calculado no servidor) · estatus/eint
//            mail · rank · cal · wboss · special · notify · ping/pong · reconexão automática com reenvio
import { disposeHero } from './hero.js';
import { clearHeroArmor } from './heroArmor.js';
import * as THREE from './lib/three.module.min.js';
import { Player } from './player.js';
import { ITEMS, ENEMY_TYPES, DUNGEONS, ISLANDS } from './data.js';
import { EQUIP_KEYS } from './rules.js';
import { normMove } from './content/kits.js';
import { textureFromDataUrl } from './brushfx.js';
import { disposeGeometries } from './utils.js';
import { seatWorld, hullOf } from './content/boats.js';
import { BOARD_RANGE, BOARD_MAX_SPEED } from './content/archipelago.js';

export const NET_STATUS = { OFFLINE: 'offline', CONNECTING: 'conectando', ONLINE: 'online', ERROR: 'erro' };
export const ONLINE_SLOT = 3; // índice do personagem online (nunca é gravado no localStorage)
const SESSION_KEY = 'aethra_session_v2';

// Avatar de outro jogador: o mesmo modelo, equipamento e animações do personagem local.
class RemoteAvatar extends Player {
  constructor(game, info) {
    super(game);
    this.id = info.id; this.name = info.name || 'Aventureiro'; this.remote = true;
    this.inRegion = true; this.buffer = []; this.lvl = info.lvl || 1;
    this.setLook({ skin: 1, hairColor: 1, hairStyle: 0, outfit: 0 }, null);
    this.label = document.createElement('div'); this.label.className = 'npc-label remote';
    this.label.innerHTML = '<b></b><i class="rhp"><u></u></i>';
    document.getElementById('label-layer').appendChild(this.label);
    this.hp = 100; this.mhp = 100;
  }
  get stats() { return { moveSpeed: 5.2 }; }
  setLook(look, eq) {
    if (look) this.setAppearance(look);
    const e = {};
    const slots = EQUIP_KEYS;
    (eq || []).forEach((x, i) => { if (x && ITEMS[x[0]]) e[slots[i]] = { id: x[0], rarity: x[1], up: x[2] || 0 }; });
    this.refreshEquipment(e);
  }
  push(s) {
    this.buffer.push({ t: performance.now(), p: s.p, f: s.f });
    if (this.buffer.length > 30) this.buffer.shift();
    this.a = s.a; this.hp = s.hp; this.mhp = s.mhp; this.lvl = s.lvl; this.dead = !!s.dead; this.swimming = !!s.sw;
    this.party = s.party; this.guild = s.guild; this.title = s.ti || null;
    if ((s.mt || null) !== (this.mountId || null)) this.setMount(s.mt || null);
    if ((s.bt || null) !== (this.boatCfg || null)) this.setBoat(s.bt || null);
    if ((s.sp || null) !== (this.extra3?.spec || null)) this.setExtras({ spec: s.sp || null });
    // 4.14: passageiro no barco de alguém (vai sentado no convés) e, no capitão, quem pode subir e quantos lugares sobram
    this.ride = Array.isArray(s.rd) ? { cap: s.rd[0], seat: s.rd[1] } : null;
    this.capInfo = s.bt ? { mode: s.bm ?? 0, free: s.bf ?? 0 } : null;
  }
  playAct(m) {
    const g = this.game;
    if (m.k === 'a') { this.action = { anim: m.anim, t: 0, dur: m.dur, windup: m.w, strike: m.s, lift: Math.min(4, +m.lift || 0), turns: Math.min(8, +m.tu || 0) }; if (m.kv) { if (String(m.kv[0]).startsWith('#')) g.combat.replayMove(this, m.kv); else g.combat.replayKit(this, m.kv); } }
    if (m.k === 'd') this.dodge = { t: 0, dur: m.dur || 0.45 };
    if (m.k === 'g') this.gatherT = 0.7;
    if (m.skill) { g.effects.burst(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffd36b, 16, 3); }
    if (m.k === 'pr' && m.pr) {
      const pr = m.pr;
      g.combat.spawnProjectile({ pos: new THREE.Vector3(...pr.p), vel: new THREE.Vector3(...pr.v), owner: 'visual', color: pr.c, size: pr.s, kind: pr.k, life: Math.min(3, pr.l || 1.5), dmg: 0 });
    }
  }
  tick(dt, camera) {
    const renderT = performance.now() - 120, b = this.buffer;
    const net = this.game.net, R = this.ride, cap = R ? (R.cap === net.myId ? this.game.player : net.remotes.get(R.cap)) : null;
    if (cap?.boatCfg) { // passageiro: preso ao assento no barco do capitão (o barco já vem suavizado)
      seatWorld(cap.pos, cap.facing, cap.boatCfg, R.seat, this.pos); this.facing = cap.facing; this.root.rotation.y = cap.facing;
      this.speed2d = 0; this.onGround = true; this.vel.set(0, 0, 0);
      if (this.model) this.model.position.y = 0.47;
    } else if (b.length) {
      if (this._seated && this.model) { this.model.position.y = this.mountMesh ? this.mountMesh.userData.seat - 0.6 : this.boatMesh ? this.boatMesh.userData.helmY : 0; }
      const i = b.findIndex((s) => s.t > renderT);
      let p, f;
      if (i <= 0) { p = b[b.length - 1].p; f = b[b.length - 1].f; }
      else { const a = b[i - 1], c = b[i], k = (renderT - a.t) / Math.max(1, c.t - a.t); p = a.p.map((v, j) => v + (c.p[j] - v) * k); let df = c.f - a.f; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2; f = a.f + df * k; }
      const ox = this.pos.x, oz = this.pos.z, oy = this.pos.y;
      this.pos.set(p[0], p[1], p[2]); this.root.rotation.y = f; this.facing = f;
      const sp = Math.hypot(this.pos.x - ox, this.pos.z - oz) / Math.max(dt, 1e-3);
      this.speed2d += (Math.min(sp, 12) - this.speed2d) * Math.min(1, dt * 10);
      this.vel.y = (this.pos.y - oy) / Math.max(dt, 1e-3);
      this.onGround = Math.abs(this.vel.y) < 2.5 || this.swimming;
      this.blocking = this.a === 'block';
    }
    this._seated = !!cap?.boatCfg;
    if (this.action) { this.action.t += dt; if (this.action.t >= this.action.dur) this.action = null; }
    if (this.dodge) { this.dodge.t += dt; if (this.dodge.t >= this.dodge.dur) this.dodge = null; }
    if (this.gatherT > 0) this.gatherT -= dt;
    this.animate(dt);
    // rótulo: nome, nível, guilda e barra de vida
    const txt = `${this.title ? this.title + ' ' : ''}${this.name} · Nv ${this.lvl}${this.guild ? ` ‹${this.guild}›` : ''}`;
    if (this._txt !== txt) { this.label.querySelector('b').textContent = txt; this._txt = txt; }
    this.label.querySelector('u').style.width = Math.max(0, Math.min(100, (this.hp / Math.max(1, this.mhp)) * 100)) + '%';
    this.label.classList.toggle('mate', !!this.partyMate);
    const v = this.pos.clone(); v.y += 2.4; v.project(camera);
    if (v.z > 1 || !this.root.visible) this.label.style.display = 'none';
    else { this.label.style.display = 'block'; this.label.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; }
  }
  dispose() { if (this.hero) { clearHeroArmor(this.hero); disposeHero(this.hero); this.hero = null; } this.disposeChain(); this.game.scene.remove(this.root); disposeGeometries(this.root); this.label.remove(); }
}

export class NetworkClient {
  constructor(game) {
    this.game = game; this.ws = null; this.status = NET_STATUS.OFFLINE; this.id = null;
    this.remotes = new Map(); this.sendTimer = 0; this.eTimer = 0; this.lastError = '';
    this.url = ''; this.user = null; this.chars = []; this.maxChars = 3; this.charId = null; this.rev = 0;
    this.isController = false; this.regionKey = null; this.regionJoined = false;
    this.party = null; this.guild = null; this.trade = null; this.market = []; this.pendingInvites = [];
    this.lastAct = null; this.lastDodge = null; this.saveT = 0; this.savePending = false;
    try { this.session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { this.session = null; }
    const ev = game.events;
    ev.on('equipmentChanged', () => {
      this.sendLook();
      // 4.1: trocar de arma é salvo logo (o servidor apaga o desenho do Pincel e confere as habilidades secretas)
      const wu = this.game.inventory.equipment.weapon?.uid || null;
      if (this.playing && wu !== this._lastWeaponUid) { this._lastWeaponUid = wu; this.game.save.save(); this.requestSave(true); }
      // 4.12: as peças de armadura aparecem no corpo novo: salva logo (≈1 s, juntando trocas seguidas) para os outros
      // verem a troca. Antes só ia no salvamento automático (até 30 s). O servidor continua limitando a frequência.
      const eq = this.game.inventory.equipment, sig = ['helmet', 'armor', 'gloves', 'legs', 'boots'].map((k) => eq[k]?.uid || '').join(',');
      if (this.playing && sig !== this._lastArmorSig) { this._lastArmorSig = sig; this.savePending = true; this.saveT = Math.min(this.saveT, 0.8); }
    });
    this.hookProjectiles();
  }
  get online() { return this.status === NET_STATUS.ONLINE; }
  get playing() { return this.online && !!this.charId && this.game.save.slot === ONLINE_SLOT; }
  isShared() { return this.playing && this.regionJoined; }
  setStatus(s, err = '') { this.status = s; this.lastError = err; this.game.events.emit('netStatus', s); }

  // ---------------- conexão e conta ----------------
  connect(url, reconnecting = false) {
    if (!reconnecting) { this.reconn = null; }
    this.disconnect(reconnecting);
    if (!/^wss?:\/\//.test(url)) { this.setStatus(NET_STATUS.ERROR, 'Endereço inválido. Use ws:// ou wss://'); return; }
    this.url = url;
    this.setStatus(NET_STATUS.CONNECTING);
    try { this.ws = new WebSocket(url); }
    catch (e) { this.setStatus(NET_STATUS.ERROR, 'Conexão bloqueada pelo navegador ou pela página: ' + e.message); return; }
    const timeout = setTimeout(() => { if (this.status === NET_STATUS.CONNECTING) { this.ws?.close(); this.setStatus(NET_STATUS.ERROR, 'Tempo esgotado: servidor não respondeu.'); } }, 7000);
    this.ws.onopen = () => clearTimeout(timeout);
    this.ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch { return; } try { this.onMessage(m); } catch (e) { console.warn('Erro ao tratar', m.t, e); } };
    this.ws.onerror = () => { clearTimeout(timeout); this.setStatus(NET_STATUS.ERROR, 'Não foi possível conectar (verifique o endereço, se o servidor está ligado e se esta página permite conexões externas).'); };
    this.ws.onclose = () => { clearTimeout(timeout); const was = this.status === NET_STATUS.ONLINE; if (was) this.game.ui.chatSystem('Desconectado do servidor.'); if (this.status !== NET_STATUS.ERROR) this.setStatus(NET_STATUS.OFFLINE); this.afterClose(was); };
  }
  afterClose(was) {
    const g = this.game, inGame = g.save.slot === ONLINE_SLOT && g.running && this.charId;
    this.clearRemotes(); this.regionJoined = false; this.isController = false;
    this.trade = null; this.latency = null;
    for (const e of g.enemies?.list || []) { e.mode = 'local'; }
    // Personagem online em jogo: tenta reconectar sozinho (o grupo espera 90 s; operações pendentes são reenviadas)
    if ((was || this.reconn) && inGame && this.session) {
      const R = (this.reconn ||= { tries: 0, charId: this.charId });
      R.tries++;
      if (R.tries <= 12) {
        const wait = Math.min(15000, 1000 * 2 ** (R.tries - 1));
        g.ui.netState?.('reconnecting', `Reconectando… (tentativa ${R.tries}/12)`);
        g.running = true; // o mundo continua visível; ações econômicas aguardam a confirmação
        clearTimeout(this._rcT); this._rcT = setTimeout(() => this.connect(this.url, true), wait);
        return;
      }
      this.reconn = null;
    }
    this.user = null; this.party = null; this.guild = null;
    g.ui.partyHud?.(null); g.ui.netState?.('offline');
    if (inGame) g.ui.modal('A conexão com o servidor caiu e não foi possível reconectar. Tudo o que o servidor confirmou está salvo na sua conta.', [['Voltar ao menu', () => { this.charId = null; g.quitToMenu(); }]], { locked: true });
    else this.charId = null;
  }
  disconnect(keepChar = false) {
    clearTimeout(this._rcT);
    if (this.ws) { this.ws.onclose = null; try { this.ws.close(); } catch {} this.ws = null; }
    const was = this.online; this.setStatus(NET_STATUS.OFFLINE);
    if (!keepChar) { this.reconn = null; this.afterClose(false); this.charId = null; }
    return was;
  }
  // Atualização do jogo: a página guarda a versão com que abriu; se o servidor estiver com outra, avisa para recarregar.
  checkBuild(build) {
    const mine = document.querySelector('meta[name="aethra-build"]')?.content;
    if (!mine || !build || mine === build || document.getElementById('update-bar')) return;
    const bar = document.createElement('div'); bar.id = 'update-bar';
    bar.innerHTML = '<span>✨ Nova versão do jogo disponível.</span><button class="btn small">Recarregar agora</button>';
    bar.querySelector('button').onclick = () => {
      bar.querySelector('button').disabled = true;
      try { if (this.game.running) this.game.save.save(); this.flushSave?.(); } catch {}
      setTimeout(() => location.reload(), 600); // tempo para o último salvamento chegar ao servidor
    };
    document.body.appendChild(bar);
  }
  // Latência: ping a cada 3 s (o servidor responde com a hora dele)
  ping() { this._pingAt = performance.now(); this.send({ t: 'ping', c: Math.round(this._pingAt) }); }
  serverNow() { return Date.now() + (this.timeOffset || 0); }
  clearRemotes() { for (const r of this.remotes.values()) r.dispose(); this.remotes.clear(); }
  send(o) { if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(o)); return true; } return false; }
  login(user, pass, register = false) { this.send({ t: register ? 'register' : 'login', user, pass }); }
  logout() { if (this.session) this.send({ t: 'logout', token: this.session.token }); this.session = null; localStorage.removeItem(SESSION_KEY); this.disconnect(); }
  // ---------------- mensagens ----------------
  onMessage(m) {
    const g = this.game, ui = g.ui;
    if (g.voyage?.after?.length) g.voyage.flushAfter(); // 4.14: a região acabou de trocar: termina de montá-la antes
    switch (m.t) {
      case 'hello':
        this.setStatus(NET_STATUS.ONLINE);
        this.checkBuild(m.build);
        if (m.now) this.timeOffset = m.now - Date.now();
        this.brushAi = !!m.brushAi;
        if (this.reconn) { ui.netState?.('reconnecting', 'Restaurando sessão…'); if (this.session) this.send({ t: 'resume', token: this.session.token }); break; }
        ui.chatSystem(m.motd || 'Conectado.');
        if (this.session && this.session.url === this.url) this.send({ t: 'resume', token: this.session.token });
        else ui.accountChanged?.();
        break;
      case 'auth':
        if (!m.ok) { if (m.expired) { this.session = null; localStorage.removeItem(SESSION_KEY); } if (this.reconn) { this.reconn.tries = 99; this.ws?.close(); } ui.accountMsg?.(m.msg); break; }
        this.user = m.user;
        if (m.token) { this.session = { url: this.url, token: m.token, user: m.user }; localStorage.setItem(SESSION_KEY, JSON.stringify(this.session)); }
        if (this.reconn) { this.send({ t: 'charPlay', id: this.reconn.charId }); break; }
        this.send({ t: 'chars' });
        break;
      case 'chars': this.chars = m.list; this.maxChars = m.max; ui.accountChanged?.(); break;
      case 'charErr': ui.accountMsg?.(m.msg); break;
      case 'charData': this.startOnlineChar(m); break;
      case 'saveAck':
        if (m.ok) this.rev = m.rev;
        else if (m.msg === 'stale' || m.msg === 'busy') { this.savePending = true; this.saveT = m.msg === 'busy' ? 1.5 : 0.5; }
        else ui.toast('O servidor recusou o salvamento: ' + m.msg, 'red');
        break;
      case 'invops': this.applyOps(m); break;
      case 'eco': g.eco.onServer(m); break;
      case 'pong': if (this._pingAt) { this.latency = Math.round(performance.now() - this._pingAt); if (m.now) this.timeOffset = m.now + this.latency / 2 - Date.now(); ui.netState?.('online', null, this.latency); } break;
      case 'estatus': g.combat.onNetStatus?.(m); break;
      case 'eint': { const e = g.enemies.byId(m.id); if (e) { e.interrupt?.(); g.effects.text(e.pos, 'Interrompido!', 'crit'); } break; }
      case 'perfect': g.combat.onPerfect?.(m); break;
      case 'heal': { const p = g.player; p.hp = Math.min(g.progression.stats.maxHp, p.hp + (m.n || 0)); if (m.n >= 1) g.effects.text(p.pos, '+' + Math.round(m.n), 'heal'); break; }
      case 'gtrig': g.combat.onGearTrigger?.(m); break;
      case 'energy': { const p = g.player; p.energy = Math.min(g.progression.stats.maxEnergy, p.energy + (m.n || 0)); break; }
      // 4.1 — Pincel dos Sonhos e Traço Vivo
      case 'brush': ui.painter?.onServer(m); break;
      case 'brushSkill': { const r = this.remotes.get(m.id); if (r && m.mv?.fx) { r.brushMv = normMove(m.mv); r.brushTex?.dispose?.(); r.brushTex = m.img ? textureFromDataUrl(m.img) : null; } else if (!r) (this.pendingBrush ||= {})[m.id] = m; break; }
      case 'brushClear': { const r = this.remotes.get(m.id); if (r) { r.brushMv = null; r.brushTex?.dispose?.(); r.brushTex = null; } if (this.pendingBrush) delete this.pendingBrush[m.id]; break; }
      case 'trail': { const r = this.remotes.get(m.id); if (r) g.combat.startTrailLine(r, false); break; }
      case 'trailfx': g.combat.onTrailFx(m); break;
      case 'blind': g.combat.blind(m.secs || 3, m.by); break;
      case 'castDenied': g.combat.onCastDenied?.(m); break;
      case 'vfix': g.combat.onVitalsFix?.(m); break;
      case 'wboss': ui.onWorldBoss?.(m); break;
      case 'special': ui.onSpecialEvent?.(m); break;
      case 'notify': ui.notify?.(m.kind || 'info', m.msg); break;
      case 'mail': { const un = (m.inbox || []).filter((x) => !x.read).length, prev = this.mail?.unread ?? 0; m.unread = un; this.mail = m; ui.socialChanged?.(); if (un > prev) ui.mailBadge?.(un); else if (!un) ui.mailBadge?.(0); break; }
      case 'rank': this.ranks = m.data; ui.socialChanged?.(); break;
      case 'cal': this.cal = m.data; ui.socialChanged?.(); break;
      case 'dgev': g.world.onDungeonEvent?.(m); break;
      case 'snap': this.onSnap(m.players); break;
      case 'join': ui.log(`${m.name} chegou à região.`); break;
      case 'leave': { const r = this.remotes.get(m.id); if (r) { r.dispose(); this.remotes.delete(m.id); } break; }
      case 'look': { const r = this.remotes.get(m.id); if (r) r.setLook(m.look, m.eq); else (this.pendingLooks ||= {})[m.id] = m; break; }
      case 'act': { const r = this.remotes.get(m.id); if (r) r.playAct(m); break; }
      case 'seaDenied': { // o servidor recusou a viagem pelo mar
        if (m.via === 'sail' && g.voyage) { g.voyage.denied(m); break; } // 4.14: navegando: volta para o lado de onde veio
        const back = g.lastIsland && ISLANDS[g.lastIsland] && !ISLANDS[g.lastIsland].sea ? g.lastIsland : 'alvorecer', I = ISLANDS[back];
        if (g.world.id === m.region) setTimeout(() => g.loadRegion(back, I.start || I.respawn, false, 'boat'), 400);
        break; }
      // 4.14: passageiros
      case 'ride': if (m.mv != null) this.mv = m.mv; g.onRide?.(m); break;
      case 'rideRegion': if (m.mv != null) this.mv = m.mv; g.voyage?.serverSwap(m); break;
      case 'boardDenied': g.onBoardDenied?.(m); break;
      case 'correct': if (Array.isArray(m.p)) { g.player.pos.set(m.p[0], m.p[1], m.p[2]); g.player.vel.set(0, 0, 0); } break;
      case 'chat': ui.chatMessage(m.from, m.msg, m.ch, m.to); break;
      case 'system': ui.chatSystem(m.msg); break;
      // inimigos compartilhados
      case 'estate': this.onEnemyState(m); break;
      case 'ctrl': this.isController = !!m.on; this.applyModes(); break;
      case 'eupd': for (const u of m.l) { const e = g.enemies.byId(u[0]); if (e && e.mode === 'puppet') { e.netPos = { x: u[1], z: u[2] }; e.netFacing = u[3]; e.netState = u[4]; } } break;
      case 'eatk': { const e = g.enemies.byId(m.id); if (e && e.mode === 'puppet') e.netBeginAttack(m.a, m.tx, m.tz, m.seed); break; }
      case 'ehp': this.onEnemyHp(m); break;
      case 'edie': { const e = g.enemies.byId(m.id); if (e) { if (m.silent) g.enemies.removeDynamic(e); else e.die(true); } break; }
      case 'espawn': this.onEnemySpawn(m); break;
      case 'esync': for (const [id, alive, hp] of m.l) { const e = g.enemies.byId(id); if (!e) continue; if (alive && !e.alive) this.onEnemySpawn({ id, hp, type: e.type, lvl: e.level }); else if (!alive && e.alive) this.forceDead(e); else if (alive) e.hp = Math.min(e.hp, hp); } break;
      case 'support': this.onSupport(m); break;
      // social
      case 'party': this.party = m.info; for (const r of this.remotes.values()) r.partyMate = !!(this.party && this.party.members.some((x) => x.id === r.id)); ui.partyHud?.(this.party); ui.socialChanged?.(); break;
      case 'guild': this.guild = m.info; ui.socialChanged?.(); break;
      case 'invite': ui.showInvite?.(m); break;
      case 'roomcode': this.roomCode = m.code; ui.socialChanged?.(); ui.toast?.(`Sala criada! Código: ${m.code}`); break;
      case 'roomjoin': ui.onRoomJoin?.(m); break;
      case 'trade': this.onTrade(m); break;
      case 'market': if (m.op === 'list') { this.market = m.list; this.marketHist = m.hist || []; ui.socialChanged?.(); } else if (m.op === 'prices') { (this.prices ||= {})[m.id] = m.list; ui.socialChanged?.(); } break;
      case 'wevent': this.onWorldEvent(m); break;
      case 'omen': if (m.island === this.game.world.id) this.game.worldEvents.onOmenMsg(m); break; // 4.15: presságios
      case 'emote': { const r = this.remotes.get(m.id); if (r) ui.showEmote?.(r, m.e); break; }
      case 'lfg': this.lfg = m.list || []; ui.lfgChanged?.(); break;
    }
  }
  // Sai do personagem online mantendo a conta conectada (volta para a lista de personagens)
  leaveGame() {
    const url = this.url, sess = this.session;
    setTimeout(() => { this.disconnect(); if (sess) this.connect(url); }, 400);
  }
  // ---------------- personagem online ----------------
  playChar(id) { this.send({ t: 'charPlay', id }); }
  async startOnlineChar(m) {
    const g = this.game, s = g.save;
    if (m.now) this.timeOffset = m.now - Date.now();
    // Reconexão: o mesmo personagem continua de onde estava; o estado confirmado vem do servidor
    if (this.reconn && m.id === this.reconn.charId && g.save.slot === ONLINE_SLOT) {
      this.reconn = null; this.charId = m.id; this.rev = m.rev;
      g.eco.applyData(m.data, []);
      this.regionJoined = false; this.joinRegion(); this.sendLook();
      g.eco.resendPending();
      g.ui.netState?.('online', 'Reconectado!'); g.ui.toast('Conexão restabelecida.', 'gold');
      return;
    }
    this.charId = m.id; this.rev = m.rev;
    const d = m.data || {};
    s.data.slots[ONLINE_SLOT] = { ...d, name: m.name, appearance: m.appearance, startWeapon: m.startWeapon, online: true, created: d.created || Date.now() };
    if (!m.data) s.data.slots[ONLINE_SLOT].fresh = true;
    if (g.running) { g.running = false; }
    await g.startSlot(ONLINE_SLOT);
  }
  onCharacterStart() {
    if (!this.playing) return;
    this.regionJoined = false;
    this.joinRegion();
    this.sendLook();
    this.requestSave(true);
    this.mailCmd('list'); this.command('cal', {}); this.game.ui.netState?.('online', null, this.latency);
  }
  joinRegion() {
    const p = this.game.player.pos;
    this.clearRemotes();
    const w = this.game.world;
    this.send({ t: 'region', region: w.id, p: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], trial: w.trial || undefined });
  }
  sendEmote(e) { if (this.playing) this.send({ t: 'emote', e }); }
  lfgCmd(op, o = {}) { if (this.playing) this.send({ t: 'lfg', op, ...o }); }
  // 4.14: navegando, a troca de região é sem tela: os outros jogadores continuam na tela (só mudam de sistema de
  // coordenadas) e o servidor confere a passagem pela linha (via 'sail'). `server`: quem trocou a região foi o servidor
  // (passageiro acompanhando o capitão), então não há o que pedir.
  onRegionChange(region, opts = {}) {
    if (!this.playing) return;
    this.regionJoined = false;
    if (opts.seamless) this.shiftRemotes(opts.dx || 0, opts.dz || 0); else this.clearRemotes();
    if (!opts.server) {
      const p = this.game.player.pos, w = this.game.world;
      this.send({ t: 'region', region, p: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], via: opts.seamless || opts.via === 'sail' ? 'sail' : undefined, trial: w.trial || undefined });
    }
    this.sendLook();
  }
  shiftRemotes(dx, dz) {
    for (const r of this.remotes.values()) {
      r.pos.x += dx; r.pos.z += dz; r.root.position.x = r.pos.x; r.root.position.z = r.pos.z;
      for (const b of r.buffer) b.p = [b.p[0] + dx, b.p[1], b.p[2] + dz];
    }
  }
  sendBoard(on) { if (!this.playing) return; this.send({ t: 'board', on: !!on }); if (on) this.send({ t: 'ride', op: 'mode', mode: this.game.settings.boardMode || 'grupo' }); }
  rideCmd(op, o = {}) { if (!this.playing) return false; this.send({ t: 'ride', op, ...o }); return true; }
  // barco de outro jogador perto, parado, com lugar e aberto para mim (o grupo, ou todos)
  boardTarget() {
    const g = this.game, p = g.player;
    if (!this.playing || g.aboard || g.riding || p.dead || p.boatMesh || g.busy) return null;
    let best = null, bd = Infinity;
    for (const r of this.remotes.values()) {
      const ci = r.capInfo; if (!ci || !r.boatCfg || r.ride || ci.free <= 0 || ci.mode === 2 || (ci.mode === 0 && !r.partyMate)) continue;
      const L = hullOf(r.boatCfg).len, d = Math.hypot(r.pos.x - p.pos.x, r.pos.z - p.pos.z);
      if (d < BOARD_RANGE + L / 2 && d < bd && r.speed2d < BOARD_MAX_SPEED + 0.5) { bd = d; best = r; }
    }
    return best;
  }
  sendLook() {
    if (!this.playing) return;
    const s = this.game.save.data.slots[ONLINE_SLOT], eq = this.game.inventory.equipment;
    this.send({ t: 'look', look: s.appearance, eq: EQUIP_KEYS.map((k) => (eq[k] ? [eq[k].id, eq[k].rarity || ITEMS[eq[k].id].rarity, eq[k].up || 0] : null)) });
  }
  // Chamado pelo SaveSystem; o envio é espaçado para respeitar o limite do servidor.
  requestSave(now = false) { if (!this.playing) return; this.savePending = true; if (now) this.saveT = 0; }
  flushSave() {
    if (!this.playing) return;
    // monta o salvamento com o estado ATUAL (uma cópia antiga apagava itens recebidos depois dela)
    if (this.game.running) this.game.save.save(true);
    const s = this.game.save.data.slots[ONLINE_SLOT]; if (!s) return;
    this.savePending = false; this.saveT = 3;
    this.send({ t: 'save', data: this.saveBlob(), rev: this.rev });
  }
  saveBlob() { const s = this.game.save.data.slots[ONLINE_SLOT]; const { online, fresh, ...rest } = s; return rest; }
  // Operações econômicas executadas no servidor (troca, mercado, guilda)
  applyOps(m) {
    const inv = this.game.inventory;
    for (const op of m.ops) {
      if (op.gold) inv.gold = Math.max(0, inv.gold + op.gold);
      if (op.remove) { const i = inv.items.findIndex((x) => x && x.uid === op.remove); if (i >= 0) { const it = inv.items[i]; if (op.qty && op.qty < it.qty) it.qty -= op.qty; else inv.items[i] = null; } }
      if (op.add) inv.addInstance({ ...op.add });
    }
    this.rev = m.rev;
    inv.changed();
    this.game.save.save();
  }
  // ---------------- presença ----------------
  onSnap(players) {
    const g = this.game, seen = new Set();
    for (const s of players) {
      if (s.id === this.myId || s.name === g.save.data.slots[g.save.slot]?.name) { this.myId = s.id; continue; }
      seen.add(s.id);
      let r = this.remotes.get(s.id);
      if (!r) {
        r = new RemoteAvatar(g, s); this.remotes.set(s.id, r);
        const pl = this.pendingLooks?.[s.id]; if (pl) { r.setLook(pl.look, pl.eq); delete this.pendingLooks[s.id]; }
        const pb = this.pendingBrush?.[s.id]; if (pb) { delete this.pendingBrush[s.id]; this.onMessage(pb); }
        r.partyMate = !!(this.party && this.party.members.some((x) => x.id === s.id));
      }
      r.push(s);
    }
    for (const [id, r] of this.remotes) if (!seen.has(id)) { r.dispose(); this.remotes.delete(id); }
  }
  // ---------------- inimigos ----------------
  forceDead(e) { e.alive = false; e.hp = 0; e.state = 'dead'; e.deathT = 99; e.root.visible = false; e.respawnT = Infinity; if (e.bar) e.bar.visible = false; }
  applyModes() { for (const e of this.game.enemies.list) if (e.mode !== 'local') e.mode = this.isController ? 'ctrl' : 'puppet'; }
  onEnemyState(m) {
    const g = this.game;
    if (m.region !== g.world.id) return;
    this.regionKey = m.key;
    if (m.trial && g.world.trial) { g.trialCfg = m.trial; g.world.trial = m.trial; } // 4.4: a Provação do grupo vale para todos
    g.world.applyDungeonFlags?.(m.flags || {});
    const ids = new Set(m.list.map((x) => x.id));
    for (const e of [...g.enemies.list]) if (!ids.has(e.id)) g.enemies.removeDynamic(e); // descarta criaturas só locais
    for (const x of m.list) {
      let e = g.enemies.byId(x.id);
      if (!e) e = g.enemies.spawnDynamic(x.type, x.lvl, x.x, x.z, x.id, { elite: x.elite, event: x.event, room: x.room, r: x.chal ? 12 : undefined });
      if (!e) continue;
      e.mode = this.isController ? 'ctrl' : 'puppet'; e.eventId = x.event || null;
      e.setLevel(x.lvl); e.maxHp = x.maxHp; e.hp = x.hp;
      if (!x.alive) this.forceDead(e);
      else if (x.dyn) { e.pos.x = x.x; e.pos.z = x.z; }
    }
    this.regionJoined = true;
    if (this.game.settings?.noPranks) this.send({ t: 'prefs', noPranks: true });
    this.applyModes();
  }
  onEnemyHp(m) {
    const g = this.game, e = g.enemies.byId(m.id); if (!e || !e.alive) return;
    const near = Math.hypot(e.pos.x - g.player.pos.x, e.pos.z - g.player.pos.z) < 40;
    if (m.dmg) {
      if (m.by && m.by === this.myId) {
        // meu golpe confirmado pelo servidor (dano, crítico e elemento decididos lá)
        if (m.dot) { if (near) g.effects.text(e.pos, String(m.dmg), 'dmg dot-' + m.dot); }
        else g.combat.showHit(e, m.dmg, m.crit, m.el);
      } else if (m.by) { e.flashT = 0.12; if (near) g.effects.text(e.pos, String(m.dmg), m.crit ? 'crit ally' : 'dmg ally'); if (e.state === 'idle') e.state = 'chase'; }
    }
    e.hp = Math.max(m.hp > 0 ? 1 : 0, m.hp);
    if ((e.boss || e.def.worldBoss) && Math.hypot(e.pos.x - g.player.pos.x, e.pos.z - g.player.pos.z) < 60) g.ui.bossBar(e);
  }
  onEnemySpawn(m) {
    const g = this.game;
    let e = g.enemies.byId(m.id);
    if (!e) { e = g.enemies.spawnDynamic(m.type, m.lvl, m.x, m.z, m.id, { elite: m.elite, event: m.event, room: m.room, r: m.chal ? 12 : undefined }); if (!e) return; e.eventId = m.event || null; }
    else if (!e.alive) { e.reset(false); e.root.visible = true; }
    if (m.lvl) e.setLevel(m.lvl); if (m.maxHp) e.maxHp = m.maxHp; e.hp = m.hp ?? e.maxHp;
    e.mode = this.isController ? 'ctrl' : 'puppet';
  }
  sendEnemyAttack(e, a, tx, tz, seed) { if (this.isShared()) this.send({ t: 'eatk', id: e.id, a, tx: +tx.toFixed(2), tz: +tz.toFixed(2), seed }); }
  sendEnemyReset(e) { if (this.isShared() && this.isController) this.send({ t: 'ereset', id: e.id }); }
  requestSummon(src, type, n, lvl) { if (this.isController) this.send({ t: 'summon', src: src.id, type, n, lvl }); }
  sendSupport(kind, val) { if (this.isShared() && this.party) this.send({ t: 'support', kind, val }); }
  onSupport(m) {
    const g = this.game, p = g.player;
    if (m.kind === 'cura') { p.hp = Math.min(g.progression.stats.maxHp, p.hp + m.val); g.effects.text(p.pos, '+' + Math.round(m.val), 'heal'); }
    if (m.kind === 'protecao') p.addBuff('protecao', 12, { name: 'Proteção Espiritual', dr: 0.15 + 0.05 * m.val });
    if (m.kind === 'bencao') p.addBuff('bencao', 10, { name: 'Bênção de Velocidade', speed: 0.15 + 0.05 * m.val, atkSpeed: 0.15 + 0.05 * m.val });
    g.ui.log(`${m.from} ajudou você (${m.kind}).`);
  }
  // ---------------- eventos ----------------
  onWorldEvent(m) {
    const W = this.game.worldEvents;
    if (m.island !== this.game.world.id) return;
    if (m.op === 'start') { if (!W.active || W.active.id !== m.id) W.start(m.idx, { id: m.id, remote: true, left: m.left, kills: m.kills, goal: m.goal, wave: m.wave }); }
    else if (m.op === 'progress' && W.active?.id === m.id) { const nw = m.wave && m.wave > W.active.wave; W.active.kills = m.kills; W.active.goal = m.goal; if (m.wave) W.active.wave = m.wave; if (nw) this.game.ui.toast(m.wave === W.active.waves.length ? `${W.active.def.name}: o capitão chegou!` : `${W.active.def.name}: onda ${m.wave} de ${W.active.waves.length}!`, 'red'); this.game.ui.eventHud(W.active); }
    else if (m.op === 'end' && W.active?.id === m.id) { const ev = W.active; ev.done = true; ev.failed = !m.ok; this.game.ui.toast(m.ok ? `Evento concluído: ${ev.def.name}!` : `O evento "${ev.def.name}" terminou.`, m.ok ? 'gold' : ''); this.game.ui.eventHud(ev); setTimeout(() => { if (W.active === ev) W.clear(); }, 4000); }
  }
  // ---------------- troca e mercado ----------------
  onTrade(m) {
    if (m.op === 'state') { this.trade = { view: m.view, me: m.me }; this.game.ui.openTrade?.(); }
    if (m.op === 'closed') { this.trade = null; this.game.ui.toast(m.msg || 'Troca encerrada.'); this.game.ui.socialChanged?.(); if (this.game.ui.tab === 'trade') this.game.ui.closePanel(); }
  }
  // Organização atual do inventário (só a ordem/equipados: quantidades e ouro são do servidor)
  layout() { return { inv: this.game.inventory.serialize(), rev: this.rev }; }
  freshSave() { return this.layout(); }
  tradeOffer(items, gold) { this.send({ t: 'trade', op: 'offer', items, gold, ...this.layout() }); }
  tradeCmd(op) { this.send({ t: 'trade', op, ...(op === 'confirm' ? this.layout() : {}) }); }
  marketCmd(op, o = {}) { this.send({ t: 'market', op, ...o, ...(op === 'sell' || op === 'buy' ? this.layout() : {}) }); }
  mailCmd(op, o = {}) { if (!this.playing) return false; this.send({ t: 'mail', op, ...o, ...(op === 'send' || op === 'claim' ? { ...this.layout(), opId: op === 'send' ? Date.now().toString(36) + Math.random().toString(36).slice(2, 7) : undefined } : {}) }); return true; }
  sendChat(msg, ch = 'geral', to) {
    if (!this.playing) return false;
    this.send({ t: 'chat', ch, msg: msg.slice(0, 200), to });
    return true;
  }
  command(type, payload) { if (!this.playing) return false; this.send({ t: type, ...payload }); return true; }
  // ---------------- envio periódico ----------------
  hookProjectiles() {
    // Projéteis do jogador local também aparecem (sem dano) para os outros jogadores
    const g = this.game;
    queueMicrotask(() => {
      const c = g.combat; if (!c || c._netHook) return; c._netHook = true;
      const orig = c.spawnProjectile.bind(c);
      c.spawnProjectile = (o) => { const r = orig(o); if (o.owner === 'player' && !o.ev && this.isShared()) this.send({ t: 'act', k: 'pr', pr: { p: o.pos.toArray().map((v) => +v.toFixed(2)), v: o.vel.toArray().map((v) => +v.toFixed(2)), c: o.color, s: o.size, k: o.kind, l: o.life } }); return r; };
    });
  }
  update(dt, camera) {
    const g = this.game;
    { const t = performance.now(); if (t - (this._bhAt || 0) > 1000) { this._bhAt = t; if (g.aboard || g.riding) g.ui.updateBoatHud?.(); } } // a barra do barco (quem está a bordo), 1x por segundo
    const it = g.world?.rideIt;
    if (it) { const r = this.boardTarget(); it.target = r; if (r) { it.pos.set(r.pos.x, g.player.pos.y, r.pos.z); it.radius = BOARD_RANGE + hullOf(r.boatCfg).len / 2; } else it.radius = 0; }
    if (this.playing && g.running) {
      const p = g.player;
      this.sendTimer -= dt;
      if (this.sendTimer <= 0 && p.cinematic?.phase !== 'eject' && !g.busy) { // 4.6: o voo do Redemoinho é só visual
        this.sendTimer = 0.1; // 10 Hz
        this.send({ t: 'state', p: [+p.pos.x.toFixed(2), +p.pos.y.toFixed(2), +p.pos.z.toFixed(2)], f: +p.facing.toFixed(2), a: p.blocking ? 'block' : (p.speed2d > 0.5 ? 'move' : 'idle'), hp: Math.round(p.hp), mhp: g.progression.stats.maxHp, sw: p.swimming, dead: p.dead, mt: p.mountId || null, blk: p.blocking ? 1 : 0, bt: p.boatCfg || undefined, mv: this.mv });
      }
      if (p.action && p.action !== this.lastAct) { this.lastAct = p.action; this.send({ t: 'act', k: 'a', anim: p.action.anim, dur: +p.action.dur.toFixed(2), w: p.action.windup ?? 0.3, s: p.action.strike ?? 0.55, skill: p.action.skill || '', ...(p.action.kv ? { kv: p.action.kv } : {}), ...(p.action.lift ? { lift: p.action.lift } : {}), ...(p.action.turns ? { tu: p.action.turns } : {}) }); }
      if (!p.action) this.lastAct = null;
      if (p.dodge && p.dodge !== this.lastDodge) { this.lastDodge = p.dodge; this.send({ t: 'act', k: 'd', dur: p.dodge.dur }); }
      if (p.gatherT > 0.65 && !this._gSent) { this._gSent = true; this.send({ t: 'act', k: 'g' }); } else if (p.gatherT <= 0) this._gSent = false;
      // controlador: posições das criaturas a 10 Hz
      if (this.isController && this.regionJoined) {
        this.eTimer -= dt;
        if (this.eTimer <= 0) {
          this.eTimer = 0.1;
          const l = [];
          for (const e of g.enemies.list) if (e.shared && e.alive && (e.state !== 'idle' || e.vel.lengthSq() > 0.01 || (this._eSlow = (this._eSlow || 0) + 1) % 20 === 0)) l.push([e.id, +e.pos.x.toFixed(2), +e.pos.z.toFixed(2), +e.facing.toFixed(2), e.state]);
          if (l.length) this.send({ t: 'eupd', l });
        }
      }
      this.saveT -= dt;
      if (this.savePending && this.saveT <= 0) this.flushSave();
    }
    if (this.online) { this.pingT = (this.pingT || 0) - dt; if (this.pingT <= 0) { this.pingT = 3; this.ping(); } }
    for (const r of this.remotes.values()) r.tick(dt, camera);
  }
}
