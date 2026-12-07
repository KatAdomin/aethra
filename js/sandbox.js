// sandbox.js — Modo Sandbox: um personagem separado, só OFFLINE, com tudo liberado
// (nível máximo, todas as habilidades, especializações, ilhas, montarias, cosméticos, profissões)
// e um painel de ferramentas (arsenal, teleporte, criaturas, clima/hora, imortal etc.).
// Nunca vai para o servidor: o online só usa o personagem do espaço ONLINE (3).
import {
  ITEMS, RARITY, SKILLS, ISLANDS, DUNGEONS, ENEMY_TYPES, LOCATIONS, MOUNTS, COSMETICS, ACHIEVEMENTS, PROFESSIONS, PROF_MAX,
  MAX_LEVEL, EQUIP_TYPES, regionIsland,
} from './data.js';
import { newCharacter, ensureX3 } from './eco.js';
import { UI, itemIcon, weaponLabel } from './interface.js';
import { kitOf } from './content/kits.js';
import { WEATHER_NAMES } from './environment.js';
import { escapeHtml as esc } from './utils.js';

export const SANDBOX_SLOT = 4;

// Todos os títulos que alguma conquista concede (procurados em qualquer campo "title" da recompensa)
function allTitles() {
  const out = new Set();
  const walk = (o) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (k === 'title' && typeof v === 'string') out.add(v); else if (typeof v === 'object') walk(v); } };
  for (const A of Object.values(ACHIEVEMENTS)) walk(A);
  return [...out];
}

// Dados iniciais do personagem Sandbox: tudo liberado
export function buildSandboxSlot(name = 'Sandbox', appearance = { skin: 1, hairColor: 1, hairStyle: 0, outfit: 0 }) {
  const S = newCharacter('espada_treino');
  const P = S.prog;
  P.level = MAX_LEVEL; P.xp = 0;
  P.attrPoints = 300; P.skillPoints = 0;
  P.specBonus = 200; // pontos de especialização de sobra para montar qualquer combinação
  for (const [id, sk] of Object.entries(SKILLS)) P.skills[id] = sk.max || 1;
  P.skillBar = Object.entries(SKILLS).filter(([, s]) => s.kind === 'active').slice(0, 4).map(([id]) => id);
  while (P.skillBar.length < 4) P.skillBar.push(null);
  S.inv.gold = 1_000_000;
  S.state.visited = Object.keys(ISLANDS).filter((k) => !ISLANDS[k].sea);
  S.state.discovered = Object.keys(LOCATIONS);
  for (const k of Object.keys(PROFESSIONS)) S.prof[k] = { lvl: PROF_MAX, xp: 0 };
  ensureX3(S);
  const x = S.x3;
  x.mounts = Object.keys(MOUNTS);
  for (const [cat, list] of Object.entries(COSMETICS)) x.cos[cat] = list.map((_, i) => i);
  x.titles = allTitles();
  for (const [id, t] of Object.entries(ITEMS)) if (EQUIP_TYPES.includes(t.type) && !x.wardrobe.includes(id)) x.wardrobe.push(id);
  // poções para começar
  const free = S.inv.items.indexOf(null);
  if (free >= 0) S.inv.items[free] = { uid: 'sbx' + Date.now().toString(36), id: 'pocao_vida', qty: ITEMS.pocao_vida?.stack || 20, up: 0, rarity: ITEMS.pocao_vida?.rarity || 'comum', bonus: {} };
  return { name, appearance, startWeapon: 'espada_treino', created: Date.now(), playtime: 0, sandbox: true,
    prog: S.prog, inv: S.inv, quests: S.quests, prof: S.prof, state: S.state, x3: S.x3, region: 'alvorecer', pos: null };
}

export class Sandbox {
  constructor(game) {
    this.game = game;
    this.flags = { god: true, energy: true, nocd: true, onehit: false };
    this.tab = 'arsenal'; this.cat = 'weapon'; this.search = '';
  }
  get active() { return this.game.save.slot === SANDBOX_SLOT && this.game.running; }

  // ---- início / reinício
  async start(reset = false) {
    const g = this.game, s = g.save;
    if (reset || !s.data.slots[SANDBOX_SLOT]) s.data.slots[SANDBOX_SLOT] = buildSandboxSlot();
    s.persist();
    await g.startSlot(SANDBOX_SLOT);
    g.ui.toast('Modo Sandbox: tudo liberado. Ferramentas no menu ☰ → Sandbox.', 'gold');
  }

  // ---- a cada quadro
  update() {
    if (!this.active) return;
    const g = this.game, p = g.player, st = g.progression.stats;
    if (this.flags.energy) p.energy = st.maxEnergy;
    if (this.flags.nocd) for (const k in g.combat.cooldowns) g.combat.cooldowns[k] = 0;
    if (this.flags.god && !p.dead) p.hp = Math.max(p.hp, st.maxHp * 0.999);
  }

  // ---- arsenal
  give(id, qty) {
    const t = ITEMS[id]; if (!t) return;
    this.game.inventory.add(id, qty || (t.stack ? Math.min(t.stack, 10) : 1));
  }
  equipNow(id) {
    const inv = this.game.inventory, t = ITEMS[id]; if (!t || !EQUIP_TYPES.includes(t.type)) return;
    inv.equipment[t.type] = inv.make(id, 1);
    inv.afterEquip();
    this.game.audio.play('equip');
    this.game.ui.toast(`Equipado: ${t.name}`);
  }
  clearBag() { const inv = this.game.inventory; inv.items = inv.items.map(() => null); inv.changed(); this.game.ui.toast('Mochila esvaziada'); }

  // ---- personagem
  setLevel(n) {
    const pr = this.game.progression;
    pr.level = Math.max(1, Math.min(MAX_LEVEL, n | 0)); pr.xp = 0;
    pr.recompute(); this.game.events.emit('xpChanged'); this.game.events.emit('statsChanged');
    this.game.ui.toast(`Nível ${pr.level}`);
  }
  heal() { const p = this.game.player, st = this.game.progression.stats; p.hp = st.maxHp; p.energy = st.maxEnergy; p.buffs = {}; p.buffInfo = {}; this.game.progression.recompute(); }
  addGold(n) { this.game.inventory.addGold(n); }

  // ---- mundo
  async goIsland(id) {
    const g = this.game, I = ISLANDS[id]; if (!I) return;
    if (regionIsland(g.world.id) === id && !g.world.isDungeon) { const r = I.start || I.respawn; this.teleport(r.x, r.z); return; }
    g.ui.closePanel();
    await g.loadRegion(id, I.start || I.respawn, false, 'boat');
  }
  async goDungeon(id) { const g = this.game; if (!DUNGEONS[id]) return; g.ui.closePanel(); await g.enterDungeon(id); }
  teleport(x, z) {
    const g = this.game, p = g.player;
    p.pos.set(x, g.world.groundHeight(x, z, 60), z); p.vel.set(0, 0, 0);
    g.camera.snap(p); g.ui.closePanel(); g.effects.ring?.(p.pos, 0x9fe8ff, 3, 0.5);
  }
  setTime(phase) { const e = this.game.env; e.override = { ...(e.override || {}), phase: phase == null ? undefined : phase }; if (phase == null) delete e.override.phase; }
  setWeather(w) { const e = this.game.env; e.override = { ...(e.override || {}), weather: w || undefined }; if (!w) delete e.override.weather; }

  // ---- criaturas
  spawn(type, lvl, n = 1) {
    const g = this.game, p = g.player, T = ENEMY_TYPES[type]; if (!T) return;
    for (let i = 0; i < n; i++) {
      const a = p.facing + (i - (n - 1) / 2) * 0.5, d = T.boss ? 12 : 7;
      g.enemies.spawnDynamic(type, lvl, p.pos.x + Math.sin(a) * d, p.pos.z + Math.cos(a) * d, null, { r: 4 });
    }
    g.ui.closePanel();
    g.ui.toast(`${n > 1 ? n + '× ' : ''}${T.name} (nível ${lvl})`);
  }
  killAll() { let n = 0; for (const e of [...this.game.enemies.list]) if (e.alive && !e.dormant) { e.hp = 0; e.die(); n++; } this.game.ui.toast(`${n} criaturas derrotadas`); }
  clearSpawned() { const em = this.game.enemies; let n = 0; for (const e of [...em.list]) if (e.spawn?.dynamic) { em.removeDynamic?.(e); n++; } this.game.ui.toast(`${n} criaturas removidas`); }
}

// ---------------------------------------------------------------- painel "Sandbox"
const P = UI.prototype;
const CATS = [['weapon', 'Armas'], ['helmet', 'Elmos'], ['armor', 'Armaduras'], ['ring', 'Anéis'], ['amulet', 'Amuletos'], ['relic', 'Relíquias'], ['gloves', 'Luvas'], ['legs', 'Perneiras'], ['boots', 'Botas'], ['consumable', 'Consumíveis'], ['material', 'Materiais'], ['other', 'Outros']];
const TIMES = [[null, 'Automática'], [0.08, 'Amanhecer'], [0.35, 'Meio-dia'], [0.66, 'Entardecer'], [0.86, 'Noite']];

P.p3_sandbox = function (body) {
  const g = this.game, sb = g.sandbox;
  if (!sb.active) { body.innerHTML = '<p class="muted">As ferramentas do Sandbox só funcionam no personagem do Modo Sandbox.</p>'; return; }
  const tabs = [['arsenal', 'Arsenal'], ['char', 'Personagem'], ['world', 'Mundo'], ['enemies', 'Criaturas']];
  let html = `<div class="subtabs">${tabs.map(([k, n]) => `<button class="btn small ${sb.tab === k ? 'primary' : ''}" data-sbt="${k}">${n}</button>`).join('')}</div>`;
  if (sb.tab === 'arsenal') {
    const cat = sb.cat, q = sb.search.trim().toLowerCase();
    const list = Object.entries(ITEMS).filter(([, t]) => (cat === 'other' ? !EQUIP_TYPES.includes(t.type) && t.type !== 'consumable' && t.type !== 'material' : t.type === cat) && (!q || t.name.toLowerCase().includes(q)))
      .sort((a, b) => (a[1].lvl || 0) - (b[1].lvl || 0) || a[1].name.localeCompare(b[1].name));
    const eq = EQUIP_TYPES.includes(cat);
    html += `<div class="row sbcats">${CATS.map(([k, n]) => `<button class="btn small ${cat === k ? 'primary' : ''}" data-sbc="${k}">${n}</button>`).join('')}</div>
      <div class="row"><input id="sbq" placeholder="Buscar item pelo nome" value="${esc(sb.search)}"><button class="btn small ghost" id="sbclear">Esvaziar mochila</button></div>
      <p class="muted">${list.length} itens · mochila: ${g.inventory.freeSlots()} espaços livres</p>
      <div class="sblist">${list.map(([id, t]) => `<div class="sbitem"><span class="ic">${itemIcon(id)}</span><div><b style="color:${RARITY[t.rarity]?.color || '#fff'}">${esc(t.name)}</b><small>${esc(RARITY[t.rarity]?.name || '')}${t.lvl ? ' · nível ' + t.lvl : ''}${t.wtype ? ' · ' + esc(weaponLabel(t).toLowerCase()) + ' · <i>' + esc(kitOf(t).name) + '</i>' : ''}</small></div>
        ${eq ? `<button class="btn small primary" data-sbeq="${id}">Equipar</button>` : ''}<button class="btn small" data-sbgive="${id}">${t.stack ? 'Pegar 10' : 'Pegar'}</button></div>`).join('') || '<p class="muted">Nada encontrado.</p>'}</div>`;
  } else if (sb.tab === 'char') {
    const pr = g.progression;
    html += `<div class="cols"><div class="box"><h3>Nível</h3><div class="row"><input type="range" id="sblvl" min="1" max="${MAX_LEVEL}" value="${pr.level}"><b id="sblvlv">${pr.level}</b></div>
        <div class="row"><button class="btn small" data-sbl="1">1</button><button class="btn small" data-sbl="10">10</button><button class="btn small" data-sbl="20">20</button><button class="btn small" data-sbl="30">30</button><button class="btn small" data-sbl="${MAX_LEVEL}">Máx.</button></div>
        <h3>Ouro</h3><p>${g.inventory.gold.toLocaleString('pt-BR')} ouro</p><div class="row"><button class="btn small" data-sbg="1000">+1.000</button><button class="btn small" data-sbg="100000">+100.000</button></div>
        <div class="row"><button class="btn small" id="sbheal">Curar e limpar efeitos</button><button class="btn small" id="sbpts">+50 pontos de atributo</button></div></div>
      <div class="box"><h3>Trapaças de teste</h3>
        ${[['god', 'Imortal (não perde vida)'], ['energy', 'Energia infinita'], ['nocd', 'Sem tempo de recarga'], ['onehit', 'Derrota com um golpe']].map(([k, n]) => `<label class="sbflag"><input type="checkbox" data-sbf="${k}" ${sb.flags[k] ? 'checked' : ''}> ${n}</label>`).join('')}
        <p class="muted">Valem só no Sandbox. O personagem do Sandbox não vai para o modo online.</p>
        <h3>Recomeçar</h3><button class="btn small ghost" id="sbreset">Recriar o Sandbox do zero</button></div></div>`;
  } else if (sb.tab === 'world') {
    const here = regionIsland(g.world.id), env = g.env, ov = env.override || {};
    const locs = Object.entries(LOCATIONS).filter(([, L]) => L.island === here && L.x != null);
    html += `<div class="cols"><div class="box"><h3>Ilhas</h3>${Object.entries(ISLANDS).filter(([, I]) => !I.sea).map(([id, I]) => `<button class="btn small ${id === here ? 'primary' : ''}" data-sbi="${id}">${esc(I.name)}</button>`).join(' ')}
        <h3>Masmorras</h3>${Object.entries(DUNGEONS).map(([id, D]) => `<button class="btn small" data-sbd="${id}">${esc(D.name)} <small>(${esc(ISLANDS[D.island]?.name || '')})</small></button>`).join(' ')}</div>
      <div class="box"><h3>Lugares desta ilha</h3>${locs.map(([id, L]) => `<button class="btn small" data-sbtp="${L.x},${L.z}">${esc(L.name || id)}</button>`).join(' ') || '<p class="muted">Nenhum lugar marcado.</p>'}
        <h3>Hora do dia</h3>${TIMES.map(([v, n]) => `<button class="btn small ${(ov.phase ?? null) === v ? 'primary' : ''}" data-sbtime="${v ?? ''}">${n}</button>`).join(' ')}
        <h3>Clima</h3><button class="btn small ${!ov.weather ? 'primary' : ''}" data-sbw="">Automático</button> ${Object.entries(WEATHER_NAMES).map(([k, n]) => `<button class="btn small ${ov.weather === k ? 'primary' : ''}" data-sbw="${k}">${esc(n)}</button>`).join(' ')}</div></div>`;
  } else {
    const lvl = sb.spawnLvl || g.progression.level;
    const types = Object.entries(ENEMY_TYPES).sort((a, b) => (!!a[1].boss - !!b[1].boss) || a[1].name.localeCompare(b[1].name));
    html += `<div class="row"><label>Nível das criaturas</label><input type="number" id="sbslvl" min="1" max="${MAX_LEVEL + 10}" value="${lvl}" style="width:80px"><button class="btn small" id="sbkill">Derrotar todas por perto</button><button class="btn small ghost" id="sbclr">Remover as criadas</button></div>
      <div class="sblist">${types.map(([id, T]) => `<div class="sbitem"><div><b>${esc(T.name)}</b><small>${T.boss ? 'Chefe' : 'Criatura'}</small></div><button class="btn small" data-sbsp="${id}" data-n="1">Criar</button>${T.boss ? '' : `<button class="btn small" data-sbsp="${id}" data-n="5">Criar 5</button>`}</div>`).join('')}</div>`;
  }
  body.innerHTML = html;
  const on = (sel, fn) => { const el = body.querySelector(sel); if (el) el.onclick = fn; };
  const re = () => this.renderPanel();
  this.bindAll(body, '[data-sbt]', (el) => { sb.tab = el.dataset.sbt; re(); });
  this.bindAll(body, '[data-sbc]', (el) => { sb.cat = el.dataset.sbc; re(); });
  this.bindAll(body, '[data-sbgive]', (el) => { sb.give(el.dataset.sbgive); re(); });
  this.bindAll(body, '[data-sbeq]', (el) => { sb.equipNow(el.dataset.sbeq); re(); });
  const q = body.querySelector('#sbq'); if (q) { q.onkeydown = (e) => e.stopPropagation(); q.onchange = () => { sb.search = q.value; re(); }; q.oninput = () => { clearTimeout(sb._qt); sb._qt = setTimeout(() => { sb.search = q.value; re(); const n = body.querySelector('#sbq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 350); }; }
  on('#sbclear', () => { sb.clearBag(); re(); });
  const r = body.querySelector('#sblvl'); if (r) { r.oninput = () => { body.querySelector('#sblvlv').textContent = r.value; }; r.onchange = () => { sb.setLevel(+r.value); re(); }; }
  this.bindAll(body, '[data-sbl]', (el) => { sb.setLevel(+el.dataset.sbl); re(); });
  this.bindAll(body, '[data-sbg]', (el) => { sb.addGold(+el.dataset.sbg); re(); });
  on('#sbheal', () => { sb.heal(); this.toast('Vida e energia cheias'); });
  on('#sbpts', () => { g.progression.attrPoints += 50; g.events.emit('statsChanged'); this.toast('+50 pontos de atributo (aba Personagem)'); });
  for (const c of body.querySelectorAll('[data-sbf]')) c.onchange = () => { sb.flags[c.dataset.sbf] = c.checked; };
  on('#sbreset', () => this.modal('Recriar o Sandbox do zero? O personagem Sandbox atual será substituído.', [['Recriar', () => { this.closePanel(); sb.start(true); }], ['Cancelar', () => {}]]));
  this.bindAll(body, '[data-sbi]', (el) => sb.goIsland(el.dataset.sbi));
  this.bindAll(body, '[data-sbd]', (el) => sb.goDungeon(el.dataset.sbd));
  this.bindAll(body, '[data-sbtp]', (el) => { const [x, z] = el.dataset.sbtp.split(',').map(Number); sb.teleport(x, z); });
  this.bindAll(body, '[data-sbtime]', (el) => { sb.setTime(el.dataset.sbtime === '' ? null : +el.dataset.sbtime); re(); });
  this.bindAll(body, '[data-sbw]', (el) => { sb.setWeather(el.dataset.sbw); re(); });
  const sl = body.querySelector('#sbslvl'); if (sl) { sl.onkeydown = (e) => e.stopPropagation(); sl.onchange = () => { sb.spawnLvl = Math.max(1, +sl.value | 0); }; }
  this.bindAll(body, '[data-sbsp]', (el) => sb.spawn(el.dataset.sbsp, sb.spawnLvl || g.progression.level, +el.dataset.n));
  on('#sbkill', () => { sb.killAll(); });
  on('#sbclr', () => { sb.clearSpawned(); });
};
