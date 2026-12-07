// ecoClient.js — ponte entre o jogo e as operações econômicas/de progresso (eco.js).
// OFFLINE: a operação é aplicada aqui mesmo (o navegador é a autoridade do próprio save local).
// ONLINE: a operação é ENVIADA ao servidor com um id único; nada muda no jogo até a resposta
// confirmada chegar (o servidor aplica, devolve o resultado e uma cópia do estado). Se a conexão
// cair, as operações pendentes são reenviadas com o mesmo id — o servidor nunca as aplica duas vezes.
import * as THREE from './lib/three.module.min.js';
import { ITEMS, RARITY, LOCATIONS, LORE, ISLANDS, ACHIEVEMENTS, ENEMY_TYPES, MOUNTS, QUESTS, PROFESSIONS, COSMETICS, regionIsland, COLISEUM } from './data.js';
import { ecoApply, ensureX3, setHiddenOracle } from './eco.js';
import { MASTERY } from './content/elemental.js';

// Modo OFFLINE: a condição oculta das armas elementais é sorteada a partir de um segredo guardado só
// neste navegador (online quem decide é o servidor, com o segredo dele).
function offlineOracle() {
  let sec = null;
  try { sec = localStorage.getItem('aethra_hsecret'); if (!sec) { sec = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('aethra_hsecret', sec); } } catch (_) { sec = 'aethra-offline'; }
  return (uid) => { let h = 2166136261; for (const ch of 'oculta:' + sec + ':' + uid) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) / 4294967296) < MASTERY.hiddenChance; };
}
setHiddenOracle(offlineOracle());

let seq = 0;
const newOpId = () => Date.now().toString(36) + '-' + (++seq).toString(36) + '-' + Math.random().toString(36).slice(2, 7);

export class EcoClient {
  constructor(game) {
    this.game = game;
    this.pending = new Map(); // opId → {k, a, t, resolve}
    this.busy = new Set();    // chaves de ações em espera (evita cliques repetidos)
  }
  get online() { return !!this.game.net?.playing; }
  // Pede uma operação. Devolve uma Promise com {ok, msg, fx}.
  run(k, a = {}, opts = {}) {
    const g = this.game;
    const key = opts.key || null;
    if (key && this.busy.has(key)) return Promise.resolve({ ok: false, msg: 'aguarde' });
    if (this.online || (g.save.slot === 3)) {
      const opId = newOpId();
      return new Promise((resolve) => {
        if (key) this.busy.add(key);
        this.pending.set(opId, { k, a, t: performance.now(), resolve, key, sent: false });
        this.flushOne(opId);
        setTimeout(() => { if (this.pending.has(opId)) g.ui.netWaiting?.(true); }, 350);
      });
    }
    return Promise.resolve(this.local(k, a, opts));
  }
  flushOne(opId) {
    const P = this.pending.get(opId), net = this.game.net; if (!P || !net.playing) return;
    const g = this.game;
    P.sent = net.send({ t: 'eco', k: P.k, a: P.a, opId, rev: net.rev, cli: { inv: g.inventory.serialize(), prog: g.progression.serialize(), quests: g.quests.serialize() } });
  }
  // Após reconectar: reenviar o que não foi confirmado (o servidor ignora repetições pelo id)
  resendPending() { for (const id of this.pending.keys()) this.flushOne(id); }
  // Resposta do servidor
  onServer(m) {
    const g = this.game, net = g.net;
    if (m.rev != null && m.rev < net.rev && m.k !== 'sync') return; // pacote atrasado: já temos um estado mais novo
    const P = m.opId ? this.pending.get(m.opId) : null;
    if (P) { this.pending.delete(m.opId); if (P.key) this.busy.delete(P.key); }
    if (!this.pending.size) g.ui.netWaiting?.(false);
    if (m.rev != null) net.rev = m.rev;
    if (m.ok && m.data) this.applyData(m.data, m.dup ? [] : m.fx || []);
    else if (!m.ok && m.msg && m.msg !== 'aguarde') g.ui.toast(m.msg, 'red');
    P?.resolve({ ok: !!m.ok, msg: m.msg, fx: m.fx || [] });
    if (m.ok) net.requestSave?.();
  }
  // Aplicação local (modo offline ou recompensas decididas pelo próprio jogo offline)
  local(k, a, opts = {}) {
    const g = this.game, p = g.player;
    const S = this.buildState();
    const ctx = { rng: Math.random, now: Date.now(), pos: [p.pos.x, p.pos.y, p.pos.z], island: regionIsland(g.world.id), region: g.world.id, internal: true,
      runOpened: (g.world.runOpened ||= new Set()), bossDefeated: !!g.world.bossDefeated, dgFlags: g.world.dgFlags || {}, partySize: 1,
      trial: g.world.trial || null, chalBusy: g.enemies.list.some((e) => e.alive && ENEMY_TYPES[e.type]?.challenge) };
    const res = ecoApply(S, { k, a }, ctx);
    if (res.ok) { this.applyData(S, res.fx); if (k !== 'kill' && k !== 'stat' && k !== 'gather') g.save.save(true); }
    else if (res.msg && !opts.quiet) g.ui.toast(res.msg, 'red');
    return res;
  }
  buildState() {
    const g = this.game;
    return JSON.parse(JSON.stringify({ inv: g.inventory.serialize(), prog: g.progression.serialize(), prof: g.prof.serialize(), quests: g.quests.serialize(), state: g.state, x3: g.x3 }));
  }
  // Carrega no jogo o estado resultante (do servidor ou da aplicação local)
  applyData(d, fx = []) {
    const g = this.game, inv = g.inventory;
    const eqSig = (e) => Object.values(e || {}).map((x) => (x ? x.uid + ':' + (x.up || 0) + ':' + (x.ench?.id || '') + (x.ench?.t || '') : '-')).join('|');
    const before = eqSig(inv.equipment);
    inv.load(d.inv);
    const bar = g.progression.skillBar;
    g.progression.load({ ...d.prog, skillBar: this.online ? bar : d.prog.skillBar || bar });
    g.prof.load(d.prof || {});
    const tracked = g.quests.tracked;
    g.quests.load({ state: d.quests?.state || {}, tracked: d.quests?.tracked ?? tracked });
    if (!g.quests.state[g.quests.tracked]) g.quests.tracked = Object.keys(g.quests.state).find((q) => g.quests.state[q].st === 'active') || null;
    for (const k of ['opened', 'discovered', 'visited', 'mapRewards']) if (d.state?.[k]) g.state[k] = d.state[k];
    g.x3 = ensureX3({ x3: d.x3, state: g.state, prog: d.prog, inv: d.inv, prof: d.prof, quests: d.quests }).x3;
    if (eqSig(inv.equipment) !== before) { g.player.refreshEquipment(inv.equipment); g.events.emit('equipmentChanged'); }
    g.progression.recompute();
    g.events.emit('inventoryChanged'); g.events.emit('questsChanged'); g.events.emit('profChanged'); g.events.emit('x3Changed');
    this.renderFx(fx);
  }
  // Efeitos visuais/sonoros e avisos de cada resultado
  renderFx(fx) {
    const g = this.game, ui = g.ui, p = g.player;
    for (const f of fx) {
      switch (f.t) {
        case 'item': { const t = ITEMS[f.id]; ui.lootToast(t.name + (f.qty > 1 ? ` ×${f.qty}` : ''), RARITY[f.rarity || t.rarity].color); g.events.emit('itemCollected', { id: f.id, qty: f.qty }); break; }
        case 'gold': if (!f.quiet) ui.lootToast(`${f.n} ouro`, '#ffd36b'); g.audio.play('coin'); break;
        case 'xp': g.effects.text(p.pos, `+${f.n} XP`, 'xp'); g.events.emit('xpChanged'); break;
        case 'level': {
          const st = g.progression.stats; p.hp = st.maxHp; p.energy = st.maxEnergy;
          g.effects.beam(p.pos, 0xffd36b, 1.6, 1.3); g.effects.burst(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xffd36b, 40, 6, 0.45, -1);
          g.effects.text(p.pos, `Nível ${f.lvl}!`, 'level big'); g.audio.play('levelup');
          ui.notify?.('level', `Nível ${f.lvl}! +4 pontos de atributo, +1 de habilidade`);
          g.events.emit('levelUp', f.lvl); break;
        }
        case 'prof': ui.notify?.('prof', `${PROFESSIONS[f.p].name} subiu para o nível ${f.lvl}!`); g.audio.play('learn'); g.events.emit('profLevel', { prof: f.p, lvl: f.lvl }); break;
        case 'ach': { const A = ACHIEVEMENTS[f.id]; ui.notify?.('ach', `Conquista: ${A.icon} ${A.name}`, A.desc); g.audio.play('achievement'); break; }
        case 'beast': ui.notify?.('beast', `Bestiário: ${ENEMY_TYPES[f.type].name} registrado(a)`); break;
        case 'lore': { const L = LORE[f.id]; ui.notify?.('lore', `Diário: ${L.title}`); ui.showLore?.(f.id); g.audio.play('secret'); break; }
        case 'discover': { const L = LOCATIONS[f.loc]; ui.banner(f.secret ? 'Local secreto descoberto' : 'Local descoberto', L.name); g.audio.play(f.secret ? 'secret' : 'discover'); g.events.emit('locationDiscovered', f.loc); break; }
        case 'mapDone': ui.banner('Ilha totalmente explorada!', ISLANDS[f.island].name); g.audio.play('questdone'); break;
        case 'questDone': ui.notify?.('quest', `Missão concluída: ${QUESTS[f.id].name}`); g.events.emit('questCompleted', f.id); break;
        case 'msg': ui.toast(f.text, f.cls || ''); break;
        case 'sound': g.audio.play(f.s); break;
        case 'use': this.useEffect(f.id); break;
        case 'mount': g.events.emit('mountsChanged'); break;
        case 'boat': g.syncBoat?.(); g.world.showMyBoat?.(); g.events.emit('boatChanged'); if (ui.panelOpen && ui.tab === 'port') ui.renderPanel(); break;
        case 'gathered': g.events.emit('gathered', { node: f.node, item: f.item, qty: f.qty }); break;
        case 'crafted': g.events.emit('crafted', { recipe: f.recipe, item: f.item }); break;
        case 'chest': g.world.onChestOpened?.(f.id, f.rich); break;
        case 'challenge': { // 4.4: offline o próprio jogo cria o campeão; online ele chega do servidor (espawn)
          ui.banner('Coliseu dos Ecos', `${ENEMY_TYPES[f.id]?.name || f.id} entra na arena!`);
          if (!this.online && g.save.slot !== 3) { const e = g.enemies.spawnDynamic(f.id, 80, COLISEUM.x, COLISEUM.z - 6, null, { r: 12 }); if (e) e.chalUntil = performance.now() + 12 * 60e3; }
          break; }
        case 'found': g.events.emit('objectFound', f.item); g.audio.play('quest'); break;
        case 'kill': {
          const e = g.enemies.byId(f.id), name = e ? e.name : ENEMY_TYPES[f.type]?.name || f.type;
          ui.log(`${name}: +${f.xp} XP, +${f.gold} ouro${f.share && f.share < 1 ? ` (participação ${Math.round(f.share * 100)}%)` : ''}${f.party ? ' (grupo)' : ''}`);
          if (!f.party) g.events.emit('enemyKilled', f.type, e);
          const d = ENEMY_TYPES[f.type]; if (d?.boss || d?.worldBoss || d?.regionalBoss || d?.dungeonBoss) { ui.toast(`Você derrotou ${name}!`, 'gold'); ui.bossBar(null); }
          break;
        }
        case 'dungeonDone': ui.dungeonComplete?.(f.region); break;
        case 'visit': g.events.emit('islandVisited', f.island); break;
        case 'cosmetic': { const n = COSMETICS[f.cat]?.[f.idx]?.[0] || f.cat; ui.notify?.('unlock', 'Visual desbloqueado: ' + (String(n).startsWith('#') ? ({ hairColor: 'nova cor de cabelo', outfit: 'nova cor de roupa' }[f.cat] || 'nova cor') : n), 'Aba Visual'); break; }
        case 'title': ui.notify?.('unlock', `Título conquistado: ${f.title}`); break;
        case 'look': g.applyLook?.(); break;
        case 'equip': g.player.refreshEquipment(g.inventory.equipment); g.events.emit('equipmentChanged'); break;
      }
    }
  }
  // Efeito de um consumível confirmado (vida, energia, buff)
  useEffect(id) {
    const g = this.game, t = ITEMS[id], p = g.player, st = g.progression.stats;
    if (t.heal) { p.hp = Math.min(st.maxHp, p.hp + t.heal); g.effects.text(p.pos, '+' + t.heal, 'heal'); g.effects.burst(p.pos.clone().setY(p.pos.y + 1), 0xff6b7a, 14, 2.5, 0.35, -2); }
    if (t.energy) { p.energy = Math.min(st.maxEnergy, p.energy + t.energy); g.effects.burst(p.pos.clone().setY(p.pos.y + 1), 0x4dc3ff, 14, 2.5, 0.35, -2); }
    if (t.buff) { p.addBuff(t.buff.id, t.buff.dur, t.buff); g.ui.toast(`${t.buff.name}: ${t.desc}`, 'gold'); g.effects.burst(p.pos.clone().setY(p.pos.y + 1), t.color, 16, 2.5, 0.35, -2); }
    g.audio.play('potion');
  }
}
