// events.js — eventos dinâmicos do mundo (invasões, criaturas raras, tesouros, escoltas,
// floradas de recursos e chefes despertos).
// 4.15: os eventos não começam sozinhos. Primeiro surge um PRESSÁGIO (content/omens.js) no lugar do evento —
// tambores de guerra, rastros, um mapa rasgado, sementes adormecidas, uma carroça atolada ou um altar profanado —
// e é preciso cumpri-lo para o evento começar. As invasões agora vêm em 3 ondas (a última com um capitão).
// Offline: um agendador local sorteia os presságios na ilha atual.
// Online: o SERVIDOR agenda presságios e eventos, confere tudo, cria os inimigos compartilhados e entrega as
// recompensas (o cliente apenas exibe e informa interações, sempre validadas lá).
import * as THREE from './lib/three.module.min.js';
import { WORLD_EVENTS, NODES, regionIsland } from './data.js';
import { buildChest, mat } from './models.js';
import { disposeGeometries } from './utils.js';
import { OMEN_TYPES, OMEN_LIFE, OMEN_GAP, OMEN_FIRST, OMEN_CLUE_R, OMEN_SEAL_R, EVENT_REWARD_MULT, omenLevel, omenPoints, omenGuardian, eventLevel, eventWaves, wavesTotal, omenProgress } from './content/omens.js';

const FLORA_NODE = { alvorecer: 'herb', brumas: 'musgo', vulcao: 'flor_brasa' };
const CLUE_VERB = { raro: 'Seguir pegada', tesouro: 'Pegar pedaço do mapa', florada: 'Despertar semente' };

export class WorldEvents {
  constructor(game) {
    this.game = game; this.active = null; this.omen = null; this.timer = OMEN_FIRST; this.objs = []; this.omenObjs = [];
    game.events.on('enemyKilled', (type, e) => this.onKill(e));
    game.events.on('gathered', (g) => this.onGather(g));
  }
  get online() { return !!this.game.net?.isShared?.(); }
  list() { return WORLD_EVENTS[regionIsland(this.game.world.id)] || []; }
  clear() {
    for (const o of this.objs) { o.parent?.remove(o); disposeGeometries(o); }
    const w = this.game.world;
    if (w && this.active) w.interactables = w.interactables.filter((it) => !it.eventObj);
    this.objs = []; this.active = null;
    this.clearOmen();
    this.game.ui?.eventHud(null);
  }
  clearOmen() {
    for (const o of this.omenObjs) { o.parent?.remove(o); disposeGeometries(o); }
    const w = this.game.world;
    if (w) w.interactables = w.interactables.filter((it) => !it.omenObj);
    this.omenObjs = []; this.omen = null;
  }
  // ================= presságios =================
  startOmen(idx, opts = {}) {
    const g = this.game, w = g.world; if (!w || w.isDungeon) return;
    const def = this.list()[idx], T = def && OMEN_TYPES[def.type]; if (!T) return;
    this.clearOmen();
    const island = regionIsland(w.id), pts = opts.pts || omenPoints(island, def, opts.seed ?? Math.floor(Math.random() * 1e9));
    const o = this.omen = {
      id: opts.id || `om${Date.now()}`, idx, def, type: def.type, kind: T.kind, T, pts, got: opts.got || 0,
      need: opts.need ?? (T.kind === 'clues' ? pts.length : T.need), done: new Set(opts.done || []),
      sealed: opts.sealed ?? (T.kind === 'guard' ? true : undefined), left: opts.left ?? OMEN_LIFE,
      req: opts.req ?? omenLevel(island, def), remote: !!opts.remote,
    };
    if (!opts.quiet) { g.ui.banner('Presságio', T.name); g.ui.toast(T.desc, 'gold'); g.audio.play('magic'); }
    this.buildOmen(o);
    g.ui.eventHud(this.active);
  }
  omenMesh(m) { this.game.world.scene.add(m); this.omenObjs.push(m); return m; }
  beam(x, y, z, color, h = 26) {
    const b = this.omenMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, h, 6, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.24, depthWrite: false })));
    b.position.set(x, y + h / 2, z); return b;
  }
  buildOmen(o) {
    const g = this.game, w = g.world, d = o.def, T = o.T, gy = (x, z) => w.groundHeight(x, z);
    if (o.kind === 'kills' || o.kind === 'guard') {
      const y = gy(d.x, d.z), grp = new THREE.Group();
      if (o.type === 'invasao') {
        // tambores de guerra e um estandarte vermelho
        for (const [sx, s] of [[-0.9, 1], [0.9, 0.8]]) {
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * s, 0.6 * s, 0.9 * s, 10), mat(0x7a4a2a)); drum.position.set(sx, 0.45 * s, 0); grp.add(drum);
          const skin = new THREE.Mesh(new THREE.CylinderGeometry(0.56 * s, 0.56 * s, 0.05, 10), mat(0xe8d8b0)); skin.position.set(sx, 0.9 * s + 0.02, 0); grp.add(skin);
        }
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 5), mat(0x3a2a1a)); pole.position.set(0, 2, -0.8); grp.add(pole);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshLambertMaterial({ color: 0xc8322a, side: THREE.DoubleSide })); flag.position.set(0.72, 3.4, -0.8); grp.add(flag);
        o.flag = flag;
      } else if (o.type === 'caravana') {
        const cart = this.cartMesh(d); cart.rotation.z = 0.18; cart.position.y = -0.35; grp.add(cart);
        const mud = new THREE.Mesh(new THREE.CircleGeometry(2.4, 12), new THREE.MeshLambertMaterial({ color: 0x4a3420 })); mud.rotation.x = -Math.PI / 2; mud.position.y = 0.04; grp.add(mud);
      } else {
        // altar profanado: base de pedra, laje e um cristal que pulsa (fica vermelho quando o selo se rompe)
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 2.6), mat(0x3a3440)); base.position.y = 0.4; grp.add(base);
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 1.8), mat(0x4a4452)); top.position.y = 1.05; grp.add(top);
        const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: T.color })); cr.position.y = 2.2; grp.add(cr);
        o.crystal = cr;
      }
      grp.position.set(d.x, y, d.z); this.omenMesh(grp); o.center = grp;
      o.beamC = this.beam(d.x, y, d.z, T.color);
      // área do presságio (círculo no chão) para as criaturas que contam
      if (o.kind === 'kills') {
        const ring = this.omenMesh(new THREE.Mesh(new THREE.RingGeometry(T.r - 0.6, T.r, 64), new THREE.MeshBasicMaterial({ color: T.color, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })));
        ring.rotation.x = -Math.PI / 2; ring.position.set(d.x, y + 0.3, d.z);
      }
      if (o.kind === 'guard') {
        w.addInteractable({ kind: 'event', omenObj: true, pos: new THREE.Vector3(d.x, y + 0.8, d.z), radius: OMEN_SEAL_R - 2, marker: true,
          label: () => this.levelOk(o) ? 'Romper o selo do altar' : `Altar profanado (nível ${o.req}+)`, enabled: () => this.omen === o && o.sealed === true,
          interact: () => this.sealAct(o) });
      }
    }
    if (o.kind === 'clues') {
      o.clueObjs = o.pts.map(([x, z], i) => {
        const y = gy(x, z), grp = new THREE.Group();
        if (o.type === 'raro') {
          for (let k = 0; k < 3; k++) { const pr = new THREE.Mesh(new THREE.CircleGeometry(0.28, 7), new THREE.MeshBasicMaterial({ color: 0x2a2018 })); pr.rotation.x = -Math.PI / 2; pr.position.set((k % 2 ? 0.3 : -0.3), 0.05, k * 0.8 - 0.8); grp.add(pr); }
        } else if (o.type === 'tesouro') {
          const pc = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshLambertMaterial({ color: 0xe8d09a, side: THREE.DoubleSide })); pc.rotation.set(-1.2, 0, 0.4); pc.position.y = 0.35; grp.add(pc);
          const x2 = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.05), new THREE.MeshBasicMaterial({ color: 0xa02a1a, side: THREE.DoubleSide })); x2.rotation.set(-1.2, 0, 1.2); x2.position.set(0.05, 0.37, 0.02); grp.add(x2);
        } else {
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 5), mat(0x3a8a3a)); stem.position.y = 0.3; grp.add(stem);
          const bud = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 6), new THREE.MeshLambertMaterial({ color: 0x8aff7a, emissive: 0x2a6a2a })); bud.position.y = 0.8; grp.add(bud);
          grp.userData.bud = bud;
        }
        grp.position.set(x, y, z); this.omenMesh(grp);
        const beam = this.beam(x, y, z, o.T.color, 18);
        w.addInteractable({ kind: 'event', omenObj: true, pos: new THREE.Vector3(x, y + 0.5, z), radius: OMEN_CLUE_R - 1, marker: true,
          label: () => this.levelOk(o) ? `${CLUE_VERB[o.type]} (${i + 1}/${o.pts.length})` : `${o.T.name} (nível ${o.req}+)`,
          enabled: () => this.omen === o && !o.done.has(i) && (!o.T.order || i === o.got),
          interact: () => this.clueAct(o, i) });
        return { grp, beam };
      });
      this.refreshClues(o);
    }
  }
  refreshClues(o) {
    (o.clueObjs || []).forEach(({ grp, beam }, i) => {
      const done = o.done.has(i), next = !o.T.order || i === o.got;
      beam.visible = !done && next; grp.visible = !done || o.type === 'florada';
      if (done && grp.userData.bud) { grp.userData.bud.material.color.setHex(0xff8ad8); grp.userData.bud.scale.set(2.2, 0.6, 2.2); }
    });
  }
  levelOk(o) { return (this.game.progression?.level || 1) >= o.req; }
  clueAct(o, i) {
    const g = this.game;
    if (!this.levelOk(o)) { g.ui.toast(`Você precisa do nível ${o.req} para cumprir este presságio.`, 'red'); return; }
    if (o.T.order && i !== o.got) { g.ui.toast('Esta não é a próxima pista.', 'red'); return; }
    g.audio.play('chest');
    if (o.remote) { g.net.send({ t: 'evact', id: o.id, op: 'clue', i }); return; }
    o.done.add(i); this.omenStep(o);
  }
  sealAct(o) {
    const g = this.game;
    if (!this.levelOk(o)) { g.ui.toast(`Você precisa do nível ${o.req} para romper este selo.`, 'red'); return; }
    if (o.remote) { g.net.send({ t: 'evact', id: o.id, op: 'seal' }); return; }
    o.sealed = false; o.left = Math.max(o.left, 180);
    const island = regionIsland(g.world.id), type = omenGuardian(island), lvl = eventLevel(island, o.def), d = o.def;
    for (let i = 0; i < o.need; i++) {
      const a = (i / o.need) * Math.PI * 2;
      const e = g.enemies.spawnDynamic(type, lvl, d.x + Math.sin(a) * 6, d.z + Math.cos(a) * 6, null, { elite: true });
      if (e) { e.omenId = o.id; e.state = 'chase'; }
    }
    this.sealBroken(o);
  }
  sealBroken(o) {
    const g = this.game;
    if (o.crystal) o.crystal.material.color.setHex(0xff3a3a);
    g.ui.toast('O selo se rompeu! Derrote os guardiões do altar.', 'red'); g.audio.play('growl'); g.camera.shake(0.3);
    g.effects?.ring(new THREE.Vector3(o.def.x, g.world.groundHeight(o.def.x, o.def.z), o.def.z), o.T.color, 7, 0.7);
    g.ui.eventHud(this.active);
  }
  omenStep(o) {
    o.got++;
    if (o.got >= o.need) { this.awaken(o); return; }
    if (o.kind === 'clues') this.refreshClues(o);
    this.game.ui.eventHud(this.active);
  }
  awaken(o) {
    const g = this.game;
    g.ui.toast(`Presságio cumprido: ${o.T.name}!`, 'gold');
    this.clearOmen();
    if (!o.remote) this.start(o.idx, { helper: true });
  }
  // mensagens do servidor (online)
  onOmenMsg(m) {
    const o = this.omen;
    if (m.op === 'start') { if (!o || o.id !== m.id) this.startOmen(m.idx, { id: m.id, remote: true, pts: m.pts, got: m.got, need: m.need, done: m.done, sealed: m.sealed, left: m.left, req: m.req }); return; }
    if (!o || o.id !== m.id) return;
    o.left = m.left;
    if (m.op === 'progress') {
      const wasSealed = o.sealed; o.got = m.got; o.need = m.need; o.done = new Set(m.done || []); o.sealed = m.sealed;
      if (wasSealed === true && m.sealed === false) this.sealBroken(o);
      if (o.kind === 'clues') this.refreshClues(o);
      this.game.ui.eventHud(this.active);
    } else if (m.op === 'end') {
      if (m.ok) this.game.ui.toast(`Presságio cumprido: ${o.T.name}!`, 'gold');
      else this.game.ui.toast(`O presságio "${o.T.name}" se desfez.`, 'red');
      this.clearOmen(); this.game.ui.eventHud(this.active);
    }
  }
  // ================= eventos =================
  start(idx, opts = {}) {
    const g = this.game, w = g.world; if (!w || w.isDungeon) return;
    const def = this.list()[idx]; if (!def) return;
    for (const o of this.objs) { o.parent?.remove(o); disposeGeometries(o); }
    w.interactables = w.interactables.filter((it) => !it.eventObj); this.objs = [];
    const waves = eventWaves(def, null);
    const ev = this.active = { idx, def, id: opts.id || `ev${Date.now()}`, island: w.id, left: opts.left ?? def.dur, kills: opts.kills || 0, goal: def.goal || 1, gathered: 0, done: false, remote: !!opts.remote, wave: opts.wave || 1, waves, helper: !!opts.helper };
    if (def.type === 'invasao' || def.type === 'raro') ev.goal = opts.goal ?? wavesTotal(waves);
    g.ui.banner('Evento', def.name);
    g.ui.toast(def.desc, 'gold');
    g.audio.play('quest');
    if (def.type === 'tesouro') this.spawnChest(ev);
    if (def.type === 'florada') this.spawnFlora(ev);
    if (def.type === 'caravana') this.spawnCart(ev);
    if (!ev.remote) {
      // offline: inimigos criados localmente (online o servidor envia os inimigos do evento)
      if (def.type === 'invasao' || def.type === 'raro') this.spawnWave(ev, 0);
      if (def.type === 'chefe') { this.spawnGroup(ev, def.boss, 1, null, def.x, def.z, 2, true); ev.goal = 1; }
    }
    g.ui.eventHud(ev);
  }
  spawnWave(ev, k) {
    ev.wave = k + 1;
    for (const [type, n, lvl, elite] of ev.waves[k]) this.spawnGroup(ev, type, n, lvl, ev.def.x, ev.def.z, ev.def.r, elite);
  }
  spawnGroup(ev, type, n, lvl, cx, cz, r, elite) {
    const g = this.game;
    const level = lvl ?? Math.max(1, g.progression.level + 1);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random(), d = r * (0.4 + Math.random() * 0.5);
      const e = g.enemies.spawnDynamic(type, level, cx + Math.sin(a) * d, cz + Math.cos(a) * d, null, { event: ev.id, elite: !!elite });
      if (e) { e.state = 'idle'; e.eventId = ev.id; }
    }
  }
  objMesh(m) { this.game.world.scene.add(m); this.objs.push(m); return m; }
  spawnChest(ev) {
    const g = this.game, w = g.world, d = ev.def;
    const c = this.objMesh(buildChest(true)), y = w.groundHeight(d.x, d.z);
    c.position.set(d.x, y, d.z);
    const beam = this.objMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 30, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.25, depthWrite: false })));
    beam.position.set(d.x, y + 15, d.z);
    w.addInteractable({ kind: 'event', eventObj: true, pos: new THREE.Vector3(d.x, y + 0.5, d.z), radius: 2.6, marker: true, label: () => `Abrir: ${d.name}`, enabled: () => this.active === ev && !ev.done,
      interact: () => { c.userData.lid.rotation.x = -1.9; beam.visible = false; g.audio.play('chest'); this.complete(ev, 'chest'); } });
  }
  // planta da florada: a erva da ilha (antes, nas ilhas depois do Vulcão, nasciam Ervas Lunares de nível 1)
  floraNode(w) {
    const fixed = FLORA_NODE[regionIsland(w.id)]; if (fixed) return fixed;
    let best = null;
    for (const [t] of w.nodeList?.() || []) if (NODES[t]?.prof === 'herbalismo' && (!best || NODES[t].lvl > NODES[best].lvl)) best = t;
    return best || 'herb';
  }
  spawnFlora(ev) {
    const g = this.game, w = g.world, d = ev.def, type = this.floraNode(w);
    ev.goal = Math.min(3, d.nodes);
    for (let i = 0; i < d.nodes; i++) {
      const a = (i / d.nodes) * Math.PI * 2, r = d.r * (0.3 + (i % 2) * 0.4);
      const x = d.x + Math.sin(a) * r, z = d.z + Math.cos(a) * r;
      const n = w.addNode(type, x, z); n.eventObj = true; n.eventId = ev.id; this.objs.push(n.mesh);
      n.timer = 9999;
    }
  }
  cartMesh(d) {
    const cart = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 2.4), mat(0x8b5a2b)); body.position.y = 0.9; cart.add(body);
    const load = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 2), mat(d.x > 50 ? 0x5a4a5a : 0xd9b07a)); load.position.y = 1.5; cart.add(load);
    for (const sx of [-0.9, 0.9]) for (const sz of [-0.8, 0.8]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 8), mat(0x5b3a22)); wh.rotation.z = Math.PI / 2; wh.position.set(sx, 0.4, sz); cart.add(wh); }
    for (const o of cart.children) o.castShadow = true;
    return cart;
  }
  spawnCart(ev) {
    const d = ev.def, cart = this.cartMesh(d);
    this.objMesh(cart);
    ev.cart = { mesh: cart, seg: 0, k: 0, hp: 100, ambush: 0 };
    ev.goal = 1;
    this.placeCart(ev);
  }
  placeCart(ev) {
    const c = ev.cart, P = ev.def.path, a = P[c.seg], b = P[Math.min(c.seg + 1, P.length - 1)], w = this.game.world;
    const x = a[0] + (b[0] - a[0]) * c.k, z = a[1] + (b[1] - a[1]) * c.k;
    c.mesh.position.set(x, w.groundHeight(x, z), z); c.mesh.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
  }
  // ---------------- progresso ----------------
  onKill(e) {
    // presságio (offline): guardiões do altar e criaturas comuns perto dos tambores / da carroça
    const o = this.omen;
    if (o && !o.remote && e) {
      if (e.omenId) { if (e.omenId === o.id && o.sealed === false) this.omenStep(o); }
      else if (o.kind === 'kills' && !e.eventId && !e.spawn?.dynamic && !e.def?.boss && this.levelOk(o) && Math.hypot(e.pos.x - o.def.x, e.pos.z - o.def.z) <= o.T.r) this.omenStep(o);
    }
    const ev = this.active; if (!ev || !e || e.eventId !== ev.id || ev.remote) return;
    ev.kills++;
    const t = ev.def.type;
    if ((t === 'invasao' || t === 'raro') && ev.kills < ev.goal && ev.wave < ev.waves.length && !this.game.enemies.list.some((x) => x.alive && x.eventId === ev.id && x !== e)) {
      this.spawnWave(ev, ev.wave);
      this.game.ui.toast(ev.wave === ev.waves.length ? `${ev.def.name}: o capitão chegou!` : `${ev.def.name}: onda ${ev.wave} de ${ev.waves.length}!`, 'red');
    }
    if ((t === 'invasao' || t === 'raro' || t === 'chefe') && ev.kills >= ev.goal) this.complete(ev);
    this.game.ui.eventHud(ev);
  }
  onGather(gth) {
    const ev = this.active; if (!ev || ev.def.type !== 'florada') return;
    ev.gathered++;
    if (ev.gathered >= ev.goal && !ev.done) this.complete(ev);
    this.game.ui.eventHud(ev);
  }
  complete(ev, how) {
    if (ev.done) return;
    ev.done = true;
    const g = this.game;
    if (ev.remote) { g.net.send({ t: 'evact', id: ev.id, op: how || 'done' }); g.ui.eventHud(ev); return; } // o servidor valida e recompensa
    const r = ev.def.reward, k = EVENT_REWARD_MULT * (ev.helper ? 1.2 : 1);
    g.eco.local('event', { reward: { ...r, xp: Math.round((r.xp || 0) * k), gold: Math.round((r.gold || 0) * k) }, name: ev.def.name });
    g.ui.toast(`Evento concluído: ${ev.def.name}!`, 'gold');
    g.events.emit('eventDone', ev.def.type);
    g.ui.eventHud(ev);
    setTimeout(() => { if (this.active === ev) { this.active = null; for (const o of this.objs) { o.parent?.remove(o); disposeGeometries(o); } this.objs = []; if (g.world) g.world.interactables = g.world.interactables.filter((it) => !it.eventObj); g.ui.eventHud(null); } }, 6000);
  }
  fail(ev, msg) {
    if (ev.done) return; ev.done = true; ev.failed = true;
    this.game.ui.toast(msg || `Evento encerrado: ${ev.def.name}`, 'red');
    for (const e of [...this.game.enemies.list]) if (e.eventId === ev.id && e.alive && !ev.remote) e.root.visible = false, this.game.enemies.removeDynamic(e);
    this.game.ui.eventHud(ev);
    setTimeout(() => { if (this.active === ev) this.clear(); }, 3000);
  }
  update(dt) {
    const g = this.game, w = g.world; if (!w) return;
    const o = this.omen;
    if (o) {
      o.left -= dt;
      if (o.crystal) { o.crystal.rotation.y += dt * 1.5; o.crystal.position.y = 2.2 + Math.sin(g.time * 2) * 0.15; }
      if (o.flag) o.flag.rotation.y = Math.sin(g.time * 3) * 0.25;
      if (!o.remote && o.left <= 0) {
        g.ui.toast(`O presságio "${o.T.name}" se desfez.`, 'red');
        for (const e of [...g.enemies.list]) if (e.omenId === o.id) g.enemies.removeDynamic(e);
        this.clearOmen(); this.timer = OMEN_GAP[0] + Math.random() * (OMEN_GAP[1] - OMEN_GAP[0]) - OMEN_LIFE;
      }
      this._hudT = (this._hudT || 0) - dt; if (this._hudT <= 0) { this._hudT = 0.5; g.ui.eventHud(this.active); }
    }
    const ev = this.active;
    if (!ev) {
      if (this.online || w.isDungeon || this.omen) return;
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = OMEN_GAP[0] + Math.random() * (OMEN_GAP[1] - OMEN_GAP[0]);
        const L = this.list().map((d, i) => i).filter((i) => OMEN_TYPES[this.list()[i].type]);
        if (L.length) this.startOmen(L[Math.floor(Math.random() * L.length)]);
      }
      return;
    }
    if (ev.done) return;
    ev.left -= dt;
    if (ev.left <= 0) { this.fail(ev, ev.remote ? null : `O evento "${ev.def.name}" terminou.`); return; }
    if (ev.cart) this.updateCart(ev, dt);
    this._hudT = (this._hudT || 0) - dt; if (this._hudT <= 0) { this._hudT = 0.5; g.ui.eventHud(ev); }
  }
  updateCart(ev, dt) {
    const g = this.game, c = ev.cart, P = ev.def.path, p = g.player;
    const near = Math.hypot(p.pos.x - c.mesh.position.x, p.pos.z - c.mesh.position.z) < 14;
    let threat = 0;
    for (const e of g.enemies.list) if (e.alive && e.eventId === ev.id && Math.hypot(e.pos.x - c.mesh.position.x, e.pos.z - c.mesh.position.z) < 7) threat++;
    if (threat) { c.hp -= threat * 3 * dt; if (c.hp <= 0) { this.fail(ev, 'A carga foi destruída!'); return; } }
    if (near && !threat) {
      const a = P[c.seg], b = P[c.seg + 1]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      c.k += (2.2 * dt) / L;
      if (c.k >= 1) {
        c.k = 0; c.seg++;
        if (c.seg >= P.length - 1) { c.seg = P.length - 2; c.k = 1; this.placeCart(ev); this.complete(ev); return; }
        // emboscada a cada trecho
        if (!ev.remote) { const [type, n, lvl] = ev.def.enemies[0]; this.spawnGroup(ev, type, Math.ceil(n / 2), lvl, c.mesh.position.x, c.mesh.position.z, 10); }
      }
      this.placeCart(ev);
    }
    if (!ev.firstAmbush && !ev.remote) { ev.firstAmbush = true; const [type, n, lvl] = ev.def.enemies[0]; this.spawnGroup(ev, type, Math.ceil(n / 2), lvl, c.mesh.position.x + 8, c.mesh.position.z + 8, 8); }
  }
  // Objetivo para o rastreador e o minimapa: o evento ou, antes dele, o presságio (a próxima pista)
  target() {
    const ev = this.active;
    if (ev && !ev.done) { const pos = ev.cart ? ev.cart.mesh.position : ev.def; return { x: pos.x, z: pos.z, label: ev.def.name }; }
    const o = this.omen; if (!o) return null;
    if (o.kind === 'clues') {
      const p = this.game.player.pos;
      const left = o.pts.map((q, i) => [q, i]).filter(([, i]) => !o.done.has(i) && (!o.T.order || i === o.got));
      left.sort((a, b) => Math.hypot(a[0][0] - p.x, a[0][1] - p.z) - Math.hypot(b[0][0] - p.x, b[0][1] - p.z));
      if (left[0]) return { x: left[0][0][0], z: left[0][0][1], label: o.T.name };
    }
    return { x: o.def.x, z: o.def.z, label: o.T.name };
  }
  omenText() {
    const o = this.omen; if (!o) return '';
    return omenProgress(o) + (this.levelOk(o) ? '' : ` · precisa do nível ${o.req}`);
  }
  progressText(ev) {
    const d = ev.def, t = `${Math.max(0, Math.ceil(ev.left / 60))} min`;
    if (ev.failed) return 'Falhou';
    if (ev.done) return 'Concluído!';
    if (d.type === 'invasao') return `Onda ${ev.wave}/${ev.waves.length} · Derrotados: ${ev.kills}/${ev.goal} · ${t}`;
    if (d.type === 'raro' || d.type === 'chefe') return `Derrotados: ${ev.kills}/${ev.goal} · ${t}`;
    if (d.type === 'florada') return `Coletados: ${ev.gathered}/${ev.goal} · ${t}`;
    if (d.type === 'caravana') return `Carga: ${Math.max(0, Math.round(ev.cart?.hp ?? 100))}% · fique perto da carroça · ${t}`;
    return `Encontre o baú · ${t}`;
  }
}
