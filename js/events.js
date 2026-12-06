// events.js — eventos dinâmicos do mundo (invasões, criaturas raras, tesouros, escoltas,
// floradas de recursos e chefes despertos).
// Offline: um agendador local sorteia eventos na ilha atual.
// Online: o SERVIDOR agenda os eventos, cria os inimigos compartilhados e entrega as recompensas
// (o cliente apenas exibe e informa interações como abrir o baú, sempre validadas lá).
import * as THREE from './lib/three.module.min.js';
import { WORLD_EVENTS, ITEMS, regionIsland } from './data.js';
import { buildChest, mat } from './models.js';
import { disposeGeometries } from './utils.js';

const FLORA_NODE = { alvorecer: 'herb', brumas: 'musgo', vulcao: 'flor_brasa' };

export class WorldEvents {
  constructor(game) {
    this.game = game; this.active = null; this.timer = 75; this.objs = [];
    game.events.on('enemyKilled', (type, e) => this.onKill(e));
    game.events.on('gathered', (g) => this.onGather(g));
  }
  get online() { return !!this.game.net?.isShared?.(); }
  list() { return WORLD_EVENTS[regionIsland(this.game.world.id)] || []; }
  clear() {
    for (const o of this.objs) { o.parent?.remove(o); disposeGeometries(o); }
    const w = this.game.world;
    if (w && this.active) w.interactables = w.interactables.filter((it) => !it.eventObj);
    this.objs = []; this.active = null; this.game.ui?.eventHud(null);
  }
  // ---------------- início ----------------
  start(idx, opts = {}) {
    const g = this.game, w = g.world; if (!w || w.isDungeon) return;
    const def = this.list()[idx]; if (!def) return;
    this.clear();
    const ev = this.active = { idx, def, id: opts.id || `ev${Date.now()}`, island: w.id, left: opts.left ?? def.dur, kills: 0, goal: def.goal || 1, gathered: 0, done: false, remote: !!opts.remote };
    g.ui.banner('Evento', def.name);
    g.ui.toast(def.desc, 'gold');
    g.audio.play('quest');
    if (def.type === 'tesouro') this.spawnChest(ev);
    if (def.type === 'florada') this.spawnFlora(ev);
    if (def.type === 'caravana') this.spawnCart(ev);
    if (!ev.remote) {
      // offline: inimigos criados localmente (online o servidor envia os inimigos do evento)
      if (def.type === 'invasao' || def.type === 'raro') for (const [type, n, lvl, elite] of def.enemies) this.spawnGroup(ev, type, n, lvl, def.x, def.z, def.r, elite);
      if (def.type === 'chefe') { this.spawnGroup(ev, def.boss, 1, null, def.x, def.z, 2, true); ev.goal = 1; }
    }
    g.ui.eventHud(ev);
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
  spawnFlora(ev) {
    const g = this.game, w = g.world, d = ev.def, type = FLORA_NODE[regionIsland(w.id)];
    ev.goal = Math.min(3, d.nodes);
    for (let i = 0; i < d.nodes; i++) {
      const a = (i / d.nodes) * Math.PI * 2, r = d.r * (0.3 + (i % 2) * 0.4);
      const x = d.x + Math.sin(a) * r, z = d.z + Math.cos(a) * r;
      const n = w.addNode(type, x, z); n.eventObj = true; n.eventId = ev.id; this.objs.push(n.mesh);
      n.timer = 9999;
    }
  }
  spawnCart(ev) {
    const g = this.game, w = g.world, d = ev.def;
    const cart = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 2.4), mat(0x8b5a2b)); body.position.y = 0.9; cart.add(body);
    const load = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 2), mat(d.x > 50 ? 0x5a4a5a : 0xd9b07a)); load.position.y = 1.5; cart.add(load);
    for (const sx of [-0.9, 0.9]) for (const sz of [-0.8, 0.8]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 8), mat(0x5b3a22)); wh.rotation.z = Math.PI / 2; wh.position.set(sx, 0.4, sz); cart.add(wh); }
    for (const o of cart.children) o.castShadow = true;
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
    const ev = this.active; if (!ev || !e || e.eventId !== ev.id || ev.remote) return;
    ev.kills++;
    if ((ev.def.type === 'invasao' || ev.def.type === 'raro' || ev.def.type === 'chefe') && ev.kills >= ev.goal) this.complete(ev);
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
    g.eco.local('event', { reward: ev.def.reward, name: ev.def.name });
    g.ui.toast(`Evento concluído: ${ev.def.name}!`, 'gold');
    g.events.emit('eventDone', ev.def.type);
    g.ui.eventHud(ev);
    setTimeout(() => { if (this.active === ev) this.clear(); }, 6000);
  }
  fail(ev, msg) {
    if (ev.done) return; ev.done = true; ev.failed = true;
    this.game.ui.toast(msg || `Evento encerrado: ${ev.def.name}`, 'red');
    for (const e of this.game.enemies.list) if (e.eventId === ev.id && e.alive && !ev.remote) e.root.visible = false, this.game.enemies.removeDynamic(e);
    this.game.ui.eventHud(ev);
    setTimeout(() => { if (this.active === ev) this.clear(); }, 3000);
  }
  update(dt) {
    const g = this.game, w = g.world; if (!w) return;
    const ev = this.active;
    if (!ev) {
      if (this.online || w.isDungeon) return;
      this.timer -= dt;
      if (this.timer <= 0) { this.timer = 240 + Math.random() * 180; const L = this.list(); if (L.length) this.start(Math.floor(Math.random() * L.length)); }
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
  // Objetivo para o rastreador e o minimapa
  target() { const ev = this.active; if (!ev || ev.done) return null; const pos = ev.cart ? ev.cart.mesh.position : ev.def; return { x: pos.x, z: pos.z, label: ev.def.name }; }
  progressText(ev) {
    const d = ev.def, t = `${Math.max(0, Math.ceil(ev.left / 60))} min`;
    if (ev.failed) return 'Falhou';
    if (ev.done) return 'Concluído!';
    if (d.type === 'invasao' || d.type === 'raro' || d.type === 'chefe') return `Derrotados: ${ev.kills}/${ev.goal} · ${t}`;
    if (d.type === 'florada') return `Coletados: ${ev.gathered}/${ev.goal} · ${t}`;
    if (d.type === 'caravana') return `Carga: ${Math.max(0, Math.round(ev.cart?.hp ?? 100))}% · fique perto da carroça · ${t}`;
    return `Encontre o baú · ${t}`;
  }
}
