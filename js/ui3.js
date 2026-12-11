// ui3.js — interface da Atualização 3.0, instalada sobre a interface existente (interface.js).
// Acrescenta: notificações discretas, indicador de conexão/latência, espera de confirmação do servidor,
// diário (missões por categoria, diárias/semanais, descobertas, calendário), coleção (conquistas,
// bestiário, itens, relíquias, montarias), especializações, visual (aparência, transmutação, títulos,
// montaria), social 3.0 (grupo, guilda, mercado, correio, rankings), encantamento e configurações 3.0.
// Toda ação que muda o personagem passa por g.eco.run (servidor online / regras locais offline).
import { HERO_BODIES, HERO_PALETTE, HERO_PARTS, HERO_LOOK_DEFAULT } from './content/heroLook.js';
import { UI, itemIcon } from './interface.js';
import {
  ITEMS, RARITY, QUESTS, ISLANDS, DUNGEONS, ENEMY_TYPES, LOCATIONS, LORE, ACHIEVEMENTS, ACH_CATEGORIES, BESTIARY_PAGES, RELIC_REWARDS,
  MOUNTS, COSMETICS, SPECS, SKILLS, SPECIAL_EVENTS, WORLD_BOSSES, ENCHANTS, ENCHANT_TIER_LEVEL, ENCHANT_COST, QUALITY, SETS,
  STORY_CHAPTERS, STORY_SCENES, GUILD_RANKS, GUILD_RANK_NAMES, GUILD_PERMS, GUILD_EMBLEMS, GUILD_ACHIEVEMENTS, MARKET_CATEGORIES, MAIL, EQUIP_TYPES, regionIsland,
} from './data.js';
import { refreshDailies, dailyDef, dailyReward, statValue, cosmeticUnlocked, bestiaryIsland, calendarWindow, scheduleNext } from './eco.js';
import { NPC_ISLAND } from './npcs.js';
import { escapeHtml as esc } from './utils.js';
import { RACES, RACE_IDS, raceOf, racePickable } from './content/races.js';

const $ = (s) => document.querySelector(s);
const P = UI.prototype;
const fmtTime = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${m} min` : m ? `${m} min` : `${s} s`; };
const fmtDate = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const TYPE_PT = { weapon: 'Arma', helmet: 'Capacete', armor: 'Armadura', ring: 'Anel', amulet: 'Amuleto', relic: 'Relíquia', gloves: 'Luvas', legs: 'Perneiras', boots: 'Botas' };
const CAT_PT = { story: 'Campanha', main: 'Principais', side: 'Secundárias', explore: 'Exploração', prof: 'Profissões', special: 'Especiais' };
const LORE_KIND = { diario: 'Diário', inscricao: 'Inscrição', mapa: 'Mapa', reliquia: 'Relíquia', estatua: 'Estátua', fragmento: 'Fragmento' };
const SUBTABS = (cur, list, attr) => `<div class="subtabs">${list.map(([id, n]) => `<button class="stab ${cur === id ? 'on' : ''}" data-${attr}="${id}">${n}</button>`).join('')}</div>`;

// ------------------------------------------------------------------ estado do personagem para leitura
P.s3 = function () { const g = this.game; return { x3: g.x3 || {}, state: g.state || {}, prog: g.progression.serialize(), prof: g.prof.serialize(), inv: g.inventory.serialize() }; };
P.itemName = function (id) { return ITEMS[id]?.name || id; };
P.serverNow = function () { return this.game.net?.serverNow?.() || Date.now(); };

// ------------------------------------------------------------------ HUD 3.0
P.init3 = function () {
  const g = this.game, hud = $('#hud');
  if (!$('#notify3')) { const n = document.createElement('div'); n.id = 'notify3'; hud.appendChild(n); }
  if (!$('#net3')) { const n = document.createElement('div'); n.id = 'net3'; n.className = 'hidden'; n.innerHTML = '<i></i><span></span>'; hud.appendChild(n); }
  if (!$('#wait3')) { const n = document.createElement('div'); n.id = 'wait3'; n.className = 'hidden'; n.textContent = 'Aguardando o servidor…'; hud.appendChild(n); }
  const mb = document.querySelector('.mbtn[data-menu="social"]'); if (mb && !mb.querySelector('.mdot')) { const d = document.createElement('b'); d.className = 'mdot hidden'; mb.appendChild(d); }
  g.applySettings3 = (s) => this.applySettings3(s);
  g.events.on('x3Changed', () => { this.updateMountBtn(); if (this.panelOpen && ['journal', 'collection', 'spec', 'look'].includes(this.tab)) this.renderPanel(); });
  g.events.on('regionChanged', () => { this.updateMountBtn(); this.dgStart = DUNGEONS[g.world.id] ? performance.now() : null; });
  g.events.on('lookChanged', () => this.updateMountBtn());
  // o botão Montar (data-action="mount") já passa pelos controles: ligá-lo aqui também montava e desmontava no mesmo toque
};
P.updateMountBtn = function () {
  const g = this.game, b = $('#t-mount'); if (!b) return;
  const has = !!(g.x3?.mounts?.length) && !g.world?.isDungeon;
  b.classList.toggle('hidden', !has);
  b.querySelector('span').textContent = g.player?.mountId ? 'Desmontar' : 'Montar';
};
// Notificações discretas empilhadas (não bloqueiam a tela). kind: level, ach, quest, mail, sale, guild, lore, info…
const NOTIFY_ICON = { level: '⬆️', ach: '🏆', quest: '📜', mail: '✉️', sale: '💰', guild: '🛡️', lore: '📖', beast: '🐾', prof: '🔨', unlock: '✨', boss: '🐉', event: '🎉', info: 'ℹ️', net: '📶' };
P.notify = function (kind, msg, sub) {
  const g = this.game, s = g.settings;
  if (!msg) return;
  if (s.hideNotify && !['level', 'mail', 'net', 'boss'].includes(kind)) { this.log(msg); return; }
  const box = $('#notify3'); if (!box) { this.toast(msg); return; }
  const el = document.createElement('div'); el.className = 'n3 n3-' + kind;
  el.innerHTML = `<b>${NOTIFY_ICON[kind] || '•'}</b><div><p>${esc(msg)}</p>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  box.prepend(el);
  while (box.children.length > 4) box.lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, kind === 'ach' ? 6000 : 4200);
  if (kind === 'mail' || kind === 'sale') g.audio.play('mail'); else if (kind !== 'ach' && kind !== 'level') g.audio.play('notify');
};
// Ações enviadas ao servidor e ainda não confirmadas (nada é dado como concluído antes da resposta)
P.netWaiting = function (on) { $('#wait3')?.classList.toggle('hidden', !on); };
// Estado da conexão: online (latência), reconnecting, offline
P.netState = function (st, msg, latency) {
  const el = $('#net3'); if (!el) return;
  const g = this.game;
  el.classList.toggle('hidden', !g.net.playing && st !== 'reconnecting');
  el.className = 'net3 ' + st + (!g.net.playing && st !== 'reconnecting' ? ' hidden' : '');
  if (st === 'online' && latency != null) { el.querySelector('span').textContent = `${latency} ms`; el.querySelector('i').style.background = latency < 120 ? '#7dff9a' : latency < 300 ? '#ffd36b' : '#ff8a80'; }
  else if (st === 'online') { el.querySelector('span').textContent = 'online'; el.querySelector('i').style.background = '#7dff9a'; }
  else if (st === 'reconnecting') { el.querySelector('span').textContent = 'Reconectando…'; el.querySelector('i').style.background = '#ffd36b'; }
  else if (st === 'offline') el.classList.add('hidden');
  if (msg) this.notify('net', msg);
};
P.mailBadge = function (n) { const d = document.querySelector('.mbtn[data-menu="social"] .mdot'); if (d) d.classList.toggle('hidden', !n); };
P.showLore = function (id) {
  const L = LORE[id]; if (!L) return;
  this.modal(`<div class="lore3"><small>${esc(LORE_KIND[L.kind] || '')} · ${esc(ISLANDS[L.island]?.name || '')}</small><h3>${esc(L.title)}</h3><p>“${esc(L.text)}”</p>${L.relic ? '<p class="gold">Relíquia adicionada à coleção.</p>' : ''}<p class="muted">Registrado no Diário › Descobertas.</p></div>`, [['Fechar', () => {}]]);
};
P.dungeonComplete = function (region) {
  const g = this.game, dg = DUNGEONS[region]; if (!dg) return;
  const t = this.dgStart ? performance.now() - this.dgStart : null;
  const party = g.net.party?.members?.length || 1;
  g.audio.play('questdone');
  this.modal(`<div class="dgdone"><small>Masmorra concluída</small><h3>${esc(dg.name)}</h3>
    ${t ? `<p>Tempo: <b class="gold">${fmtTime(t)}</b></p>` : ''}<p>Grupo: <b>${party}</b> aventureiro(s)</p>
    <p class="muted">As recompensas foram entregues${g.net.playing ? ' e confirmadas pelo servidor' : ''}. Saia pelo portal para voltar à ilha.</p></div>`, [['Continuar', () => {}]]);
};
P.onWorldBoss = function (m) {
  const g = this.game, name = ENEMY_TYPES[m.id]?.name || m.id;
  if (m.op === 'start') { this.banner('Chefe mundial', name); this.notify('boss', m.msg || `${name} apareceu!`, ISLANDS[m.island]?.name); g.audio.play('bossroar'); }
  else if (m.op === 'escape') this.notify('boss', m.msg);
  else if (m.op === 'defeated') this.notify('boss', m.msg);
};
P.onSpecialEvent = function (m) {
  const E = SPECIAL_EVENTS[m.id]; if (!E) return;
  if (m.op === 'start') { this.banner('Evento especial', E.name); this.notify('event', E.name + ' começou!', E.desc); }
  else this.notify('event', E.name + ' terminou.');
  this.game.npcs?.list?.forEach((n) => n.refreshMarker?.());
};

// ------------------------------------------------------------------ configurações 3.0 (aplicadas e salvas)
P.applySettings3 = function (s) {
  const g = this.game, b = document.body, root = document.documentElement;
  root.style.setProperty('--ui-scale', s.uiScale ?? 1);
  root.style.setProperty('--text-scale', s.textSize ?? 1);
  root.style.setProperty('--touch-scale', s.touchSize ?? 1);
  root.style.setProperty('--touch-alpha', s.touchOpacity ?? 0.85);
  b.classList.toggle('hide-minimap', !!s.hideMinimap);
  b.classList.toggle('hide-chat', !!s.hideChat);
  b.classList.toggle('hide-names', !!s.hideNames);
  b.classList.toggle('high-contrast', !!s.highContrast);
  b.classList.toggle('reduced-fx', !!s.reducedFx);
  if (g.camera) g.camera.noShake = !!s.reducedShake;
  if (g.effects) g.effects.fxScale = s.reducedFx ? 0.35 : (s.effects ?? 1);
};
const origSettings = P.pSettings;
P.pSettings = function (body) {
  origSettings.call(this, body);
  const g = this.game, s = g.save.settings;
  const tog = (k, label, sub = '') => `<div class="set"><label>${label}<small>${sub}</small></label><button class="toggle ${s[k] ? 'on' : ''}" data-tog3="${k}" aria-label="${label}"></button></div>`;
  const rng = (k, label, min, max, step, sub = '') => `<div class="set"><label>${label} <b class="gold" id="v3-${k}">${(+s[k]).toFixed(step < 1 ? 2 : 0)}</b><small>${sub}</small></label><input type="range" data-rng3="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"></div>`;
  const box = document.createElement('div'); box.className = 'cols'; box.style.marginTop = '10px';
  box.innerHTML = `<div class="box"><h3>Desempenho 3.0</h3>
    ${rng('renderDist', 'Distância de visão', 0.5, 1.3, 0.05, 'Menor = mais rápido no celular')}
    ${rng('effects', 'Quantidade de efeitos', 0.3, 1, 0.05, 'Partículas de golpes, magias e cosméticos')}
    <h3 style="margin-top:12px">Áudio 3.0</h3>${rng('ambient', 'Ambiente', 0, 1, 0.05, 'Vento, mar, fogo, sussurros')}${rng('ui', 'Interface', 0, 1, 0.05, 'Cliques e avisos')}
    <p class="muted">No iPhone/Safari o som só começa depois do primeiro toque na tela.</p></div>
    <div class="box"><h3>Acessibilidade e interface</h3>
    ${rng('uiScale', 'Escala da interface', 0.8, 1.4, 0.05)}${rng('textSize', 'Tamanho do texto', 0.9, 1.4, 0.05)}
    ${tog('reducedShake', 'Reduzir tremor da câmera')}${tog('reducedFx', 'Reduzir efeitos visuais', 'Menos partículas e brilhos')}${tog('highContrast', 'Alto contraste', 'Painéis e textos mais legíveis')}
    ${tog('hideMinimap', 'Ocultar minimapa')}${tog('hideChat', 'Ocultar registro de mensagens')}${tog('hideNames', 'Ocultar nomes acima das cabeças')}${tog('hideDamage', 'Ocultar números de dano')}${tog('hideNotify', 'Ocultar notificações', 'Avisos vão só para o registro')}${tog('skipScenes', 'Pular cenas da campanha', 'As cenas continuam no Diário › História')}
    <h3 style="margin-top:12px">Toque</h3>${rng('touchSize', 'Tamanho dos botões', 0.8, 1.3, 0.05)}${rng('touchOpacity', 'Opacidade dos botões', 0.3, 1, 0.05)}</div>`;
  body.appendChild(box);
  this.bindAll(box, '[data-tog3]', (el) => { s[el.dataset.tog3] = !s[el.dataset.tog3]; g.applySettings(); g.save.saveSettings(); this.renderPanel(); });
  for (const el of box.querySelectorAll('[data-rng3]')) {
    el.addEventListener('input', () => { const k = el.dataset.rng3; s[k] = +el.value; box.querySelector('#v3-' + k).textContent = (+el.value).toFixed(2); if (k !== 'uiScale' && k !== 'textSize') g.applySettings(); });
    el.addEventListener('change', () => { g.applySettings(); g.save.saveSettings(); });
  }
};

// ------------------------------------------------------------------ MISSÕES 3.0 (categorias)
P.pQuests = function (body) {
  const g = this.game, q = g.quests, cat = this.qCat || 'all';
  const act = [], avail = [], done = [];
  for (const [id, d] of Object.entries(QUESTS)) {
    if (cat !== 'all' && d.category !== cat) continue;
    const s = q.state[id], tag = `<span class="qtag">${esc(CAT_PT[d.category] || '')} · ${esc(ISLANDS[d.island || NPC_ISLAND[d.giver] || 'alvorecer']?.name || '')}</span>`;
    const rew = `${d.reward.xp} XP${d.reward.gold ? `, ${d.reward.gold} ouro` : ''}${d.reward.items ? ', ' + d.reward.items.map(([it, n]) => (ITEMS[it]?.name || it) + (n > 1 ? ' ×' + n : '')).join(', ') : ''}`;
    if (s?.st === 'active') act.push(`<div class="qi">${tag}<h4>${esc(d.name)}</h4><p>${esc(d.text)}</p>${d.objectives.map((o, i) => `<div class="${s.prog[i] >= q.need(o) ? 'gold' : ''}">• ${esc(q.objectiveText(id, i))}</div>`).join('')}<p class="muted">${q.ready(id) ? `Pronta para entregar a ${esc(g.npcs.nameOf(d.turnIn || d.giver))}` : `Recompensa: ${esc(rew)}`}</p>${q.tracked === id ? '<span class="gold">Acompanhando (marcador no mapa)</span>' : `<button class="btn small" data-track="${id}">Acompanhar</button>`}</div>`);
    else if (s?.st === 'complete') done.push(`<div class="qi done"><h4>${esc(d.name)} ✓</h4></div>`);
    else if (q.isAvailable(id)) avail.push(`<div class="qi">${tag}<h4>${esc(d.name)}</h4><p class="muted">Com ${esc(g.npcs.nameOf(d.giver))} (${esc(ISLANDS[NPC_ISLAND[d.giver] || 'alvorecer']?.name || '')})${d.minLevel ? ` · nível ${d.minLevel}` : ''}</p></div>`);
  }
  body.innerHTML = SUBTABS(cat, [['all', 'Todas'], ...Object.entries(CAT_PT)], 'qcat') + `<div class="cols"><div class="ql"><h3 class="gold">Em andamento (${act.length})</h3>${act.join('') || '<p class="muted">Nenhuma missão ativa nesta categoria. Procure NPCs com “!”.</p>'}</div><div class="ql"><h3 class="gold">Disponíveis (${avail.length})</h3>${avail.join('') || '<p class="muted">Nenhuma no momento.</p>'}<h3 class="gold">Concluídas (${done.length})</h3>${done.join('') || '<p class="muted">—</p>'}<p class="muted">Diárias e semanais ficam em Diário › Diárias.</p></div></div>`;
  this.bindAll(body, '[data-qcat]', (el) => { this.qCat = el.dataset.qcat; this.renderPanel(); });
  this.bindAll(body, '[data-track]', (el) => { q.tracked = el.dataset.track; this.updateTracker(); this.renderPanel(); });
};

// ------------------------------------------------------------------ DIÁRIO
P.p3_journal = function (body) {
  const sub = this.jTab || 'daily';
  const head = SUBTABS(sub, [['daily', 'Diárias e semanais'], ['story', 'História'], ['lore', 'Descobertas'], ['calendar', 'Calendário']], 'jtab');
  const div = document.createElement('div');
  body.innerHTML = head; body.appendChild(div);
  ({ daily: this.jDaily, story: this.jStory, lore: this.jLore, calendar: this.jCalendar })[sub].call(this, div);
  this.bindAll(body, '[data-jtab]', (el) => { this.jTab = el.dataset.jtab; this.renderPanel(); });
};
// 4.0: diário narrativo da campanha "O Despertar dos Antigos" (capítulos, o que já aconteceu e as escolhas feitas)
P.jStory = function (div) {
  const g = this.game, q = g.quests, story = Object.entries(QUESTS).filter(([, d]) => d.category === 'story');
  const done = story.filter(([id]) => q.isComplete(id)).length;
  const chapters = STORY_CHAPTERS.map((c) => {
    const qs = story.filter(([, d]) => d.chapter === c.n);
    const seen = qs.filter(([id]) => q.state[id]);
    if (!seen.length) return `<div class="qi locked"><h4>Capítulo ${c.n}: ???</h4><p class="muted">Ainda não começou.</p></div>`;
    const items = seen.map(([id, d]) => { const ch = q.choiceOf(id), opt = ch && d.choice.opts.find((o) => o.id === ch);
      return `<div class="${q.isComplete(id) ? '' : 'gold'}">${q.isComplete(id) ? '✓' : '•'} <b>${esc(d.name)}</b> — ${esc(d.text)}${opt ? `<br><small class="muted">Sua escolha: “${esc(opt.label)}”</small>` : ''}${d.scene && q.isComplete(id) ? ` <button class="btn small ghost" data-rescene="${id}">Rever cena</button>` : ''}</div>`; }).join('');
    return `<div class="qi"><h4>Capítulo ${c.n}: ${esc(c.name)} <small class="muted">${seen.filter(([id]) => q.isComplete(id)).length}/${qs.length}</small></h4><p class="muted">${esc(c.desc)}</p>${items}</div>`;
  }).join('');
  div.innerHTML = `<div class="box"><h3>O Despertar dos Antigos <small class="muted">${done}/${story.length} capítulos da campanha</small></h3><p class="muted">A campanha começa na Ilha das Almas (com Nym, depois de “${esc(QUESTS.q_a_abismo?.name || 'q_a_abismo')}”) e continua no Continente de Eldoria. As escolhas ficam gravadas e mudam algumas falas e recompensas.</p></div>${chapters}`;
  this.bindAll(div, '[data-rescene]', (el) => { const d = QUESTS[el.dataset.rescene]; this.closePanel(); this.playScene(d.scene, STORY_SCENES[d.scene]); });
};
P.jDaily = function (div) {
  const g = this.game, S = JSON.parse(JSON.stringify({ x3: g.x3 || {} })); refreshDailies(S, this.serverNow());
  const stale = !g.x3?.daily || g.x3.daily.day !== S.x3.daily.day;
  const row = (kind, d) => { const D = dailyDef(d.id), R = dailyReward(kind, g.progression.level); const pct = Math.min(1, d.p / D.n);
    return `<div class="qi"><h4>${esc(D.name)} ${d.claimed ? '✓' : ''}</h4><p>${esc(D.desc)}</p><div class="pbar"><i style="width:${pct * 100}%"></i><span>${d.p}/${D.n}</span></div>
      <p class="muted">Recompensa: ${R.gold} ouro, ${R.xp} XP, ${R.items.map(([i, n]) => (ITEMS[i]?.name || i) + ' ×' + n).join(', ')}</p>
      ${d.claimed ? '<span class="gold">Recebida</span>' : `<button class="btn small ${d.p >= D.n ? 'primary' : ''}" data-claim="${kind}:${d.id}" ${d.p >= D.n && !stale ? '' : 'disabled'}>Receber</button>`}</div>`; };
  const now = this.serverNow(), nd = new Date(now), nextDay = Date.UTC(nd.getUTCFullYear(), nd.getUTCMonth(), nd.getUTCDate() + 1);
  const wd = (nd.getUTCDay() + 6) % 7, nextWeek = Date.UTC(nd.getUTCFullYear(), nd.getUTCMonth(), nd.getUTCDate() - wd + 7);
  div.innerHTML = `<div class="cols"><div class="ql"><h3 class="gold">Diárias</h3><p class="muted">Renovam em ${fmtTime(nextDay - now)} (meia-noite UTC, ${g.net.playing ? 'relógio do servidor' : 'relógio deste aparelho no modo offline'}).</p>${S.x3.daily.list.map((d) => row('daily', d)).join('')}</div>
    <div class="ql"><h3 class="gold">Semanais</h3><p class="muted">Renovam em ${fmtTime(nextWeek - now)} (segunda-feira, UTC).</p>${S.x3.weekly.list.map((d) => row('weekly', d)).join('')}
    ${stale ? '<p class="muted">As tarefas novas começam a contar a partir da sua próxima atividade (caçar, coletar, produzir…).</p>' : ''}</div></div>`;
  this.bindAll(div, '[data-claim]', async (el) => { el.disabled = true; const [kind, id] = el.dataset.claim.split(':'); await g.eco.run('daily', { kind, id }, { key: 'daily:' + id }); this.renderPanel(); });
};
P.jLore = function (div) {
  const g = this.game, x = g.x3 || {}, known = new Set(x.lore || []);
  const byIsl = {}; for (const [id, L] of Object.entries(LORE)) (byIsl[L.island] ||= []).push([id, L]);
  const total = Object.keys(LORE).length, relicsTotal = Object.values(LORE).filter((l) => l.relic).length;
  const isl = Object.entries(byIsl).map(([is, list]) => `<div class="box"><h3>${esc(ISLANDS[is]?.name || is)} <small class="muted">${list.filter(([id]) => known.has(id)).length}/${list.length}</small></h3>${list.map(([id, L]) => known.has(id)
    ? `<div class="near lorerow"><b>${esc(L.title)}</b> <small>${esc(LORE_KIND[L.kind])}${L.relic ? ' · relíquia' : ''}</small><button class="btn small" data-lore="${id}">Ler</button></div>`
    : `<div class="near lorerow locked"><b>???</b> <small>${esc(LORE_KIND[L.kind])} não encontrado(a)</small></div>`).join('')}</div>`).join('');
  div.innerHTML = `<div class="box"><p>Descobertas: <b class="gold">${known.size}/${total}</b> · Relíquias: <b class="gold">${(x.relics || []).length}/${relicsTotal}</b></p>
    <p class="muted">Procure brilhos azuis pelas ilhas: diários, inscrições, mapas, estátuas e relíquias. Recompensas de relíquias: ${RELIC_REWARDS.map((r) => `${r.n} relíquias → ${r.gold} ouro${r.title ? `, título “${r.title}”` : ''} e visual exclusivo`).join(' · ')}.</p></div><div class="lorecols">${isl}</div>`;
  this.bindAll(div, '[data-lore]', (el) => this.showLore(el.dataset.lore));
};
P.jCalendar = function (div) {
  const g = this.game, net = g.net, now = this.serverNow(), C = net.playing ? net.cal : null;
  if (net.playing && !C && !this._calAsk) { this._calAsk = true; net.command('cal', {}); setTimeout(() => (this._calAsk = false), 4000); }
  const sp = Object.entries(SPECIAL_EVENTS).map(([id, E]) => { const w = C?.special?.[id] || calendarWindow(id, now); const on = w.active;
    return `<div class="qi"><h4 style="color:${E.color}">${esc(E.name)} ${on ? '<span class="live">AGORA</span>' : ''}</h4><p>${esc(E.desc)}</p><p class="muted">${on ? `Termina em ${fmtTime(w.end - now)}` : `Começa em ${fmtTime((w.next ?? w.start) - now)}`}</p></div>`; }).join('');
  const wb = Object.entries(WORLD_BOSSES).map(([id, d]) => { const w = C?.bosses?.[id] || scheduleNext(d, now);
    return `<div class="near"><b>${esc(ENEMY_TYPES[id]?.name || id)}</b> <small>${esc(ISLANDS[d.island].name)} · ${w.active ? `<span class="live">ATIVO</span> por mais ${fmtTime(w.end - now)}` : `em ${fmtTime(w.start - now)}`}</small></div>`; }).join('');
  const log = (C?.log || []).map((l) => `<div class="near"><small>${fmtDate(l.at)}</small> <b>${esc(ENEMY_TYPES[l.id]?.name || l.id)}</b> <small>${l.ok ? `derrotado(a) em ${fmtTime((l.dur || 0) * 1000)} por ${l.n || 0} jogador(es)${l.top?.length ? ' · destaque: ' + esc(l.top.slice(0, 3).map((t) => t.name || t).join(', ')) : ''}` : 'recuou (não foi derrotado a tempo)'}</small></div>`).join('') || '<p class="muted">Nenhuma derrota registrada ainda.</p>';
  div.innerHTML = `<div class="cols"><div class="ql"><h3 class="gold">Eventos especiais</h3><p class="muted">Horário ${net.playing ? 'do servidor' : 'deste aparelho (offline)'}.${net.playing ? '' : ' Invasão, Caçada e chefes mundiais acontecem no mundo compartilhado (online); o Festival das Lanternas também funciona offline.'}</p>${sp}</div>
    <div class="ql"><h3 class="gold">Chefes mundiais</h3>${wb}<p class="muted">Vida compartilhada entre todos os jogadores presentes. Recompensa por participação: pelo menos 1% do dano total ou 8 acertos confirmados pelo servidor.</p>
    <h3 class="gold">Últimas derrotas</h3>${net.playing ? log : '<p class="muted">Disponível online.</p>'}</div></div>`;
};

// ------------------------------------------------------------------ COLEÇÃO
P.p3_collection = function (body) {
  const sub = this.cTab || 'ach';
  body.innerHTML = SUBTABS(sub, [['ach', 'Conquistas'], ['beast', 'Bestiário'], ['items', 'Itens e conjuntos'], ['relics', 'Relíquias'], ['mounts', 'Montarias']], 'ctab');
  const div = document.createElement('div'); body.appendChild(div);
  ({ ach: this.cAch, beast: this.cBeast, items: this.cItems, relics: this.cRelics, mounts: this.cMounts })[sub].call(this, div);
  this.bindAll(body, '[data-ctab]', (el) => { this.cTab = el.dataset.ctab; this.renderPanel(); });
};
P.cAch = function (div) {
  const S = this.s3(), x = S.x3, cat = this.achCat || 'exploracao';
  const all = Object.entries(ACHIEVEMENTS), got = all.filter(([id]) => x.ach?.[id]).length;
  const list = all.filter(([, A]) => A.cat === cat).map(([id, A]) => { const v = Math.min(A.goal, statValue(S, A.stat)), ok = !!x.ach?.[id];
    const rw = [A.reward.gold && `${A.reward.gold} ouro`, A.reward.title && `título “${A.reward.title}”`, A.reward.items && A.reward.items.map(([i, n]) => (ITEMS[i]?.name || i) + ' ×' + n).join(', '), A.reward.cosmetic && 'visual'].filter(Boolean).join(' · ');
    return `<div class="ach ${ok ? 'ok' : ''}"><span class="ai">${A.icon}</span><div><h4>${esc(A.name)}</h4><p>${esc(A.desc)}</p><div class="pbar"><i style="width:${(v / A.goal) * 100}%"></i><span>${v}/${A.goal}</span></div>${rw ? `<small class="muted">Recompensa: ${esc(rw)}</small>` : ''}${ok ? `<small class="gold"> · obtida em ${fmtDate(x.ach[id])}</small>` : ''}</div></div>`; }).join('');
  div.innerHTML = `<p>Conquistas: <b class="gold">${got}/${all.length}</b></p>` + SUBTABS(cat, Object.entries(ACH_CATEGORIES).map(([k, n]) => [k, `${n} ${all.filter(([id, A]) => A.cat === k && x.ach?.[id]).length}/${all.filter(([, A]) => A.cat === k).length}`]), 'acat') + `<div class="achs">${list}</div>`;
  this.bindAll(div, '[data-acat]', (el) => { this.achCat = el.dataset.acat; this.renderPanel(); });
};
P.cBeast = function (div) {
  const x = this.game.x3 || {}, by = {};
  for (const [type, d] of Object.entries(ENEMY_TYPES)) { const isl = bestiaryIsland(type); if (isl) (by[isl] ||= []).push([type, d]); }
  div.innerHTML = Object.entries(by).map(([isl, list]) => { const n = list.filter(([t]) => x.beast?.[t]).length, page = (x.pages || []).includes(isl), R = BESTIARY_PAGES[isl];
    return `<div class="box"><h3>${esc(ISLANDS[isl]?.name || isl)} <small class="muted">${n}/${list.length}</small> ${page ? '<span class="gold">· página completa ✓</span>' : ''}</h3>
      ${R ? `<p class="muted">Recompensa da página: ${R.gold} ouro${R.items ? ', ' + R.items.map(([i, k]) => (ITEMS[i]?.name || i) + ' ×' + k).join(', ') : ''}</p>` : ''}
      <div class="beasts">${list.map(([t, d]) => { const b = x.beast?.[t]; return b ? `<div class="beast"><b>${esc(d.name)}</b><small>Nv ${d.level || '?'}${d.boss || d.worldBoss || d.regionalBoss || d.dungeonBoss ? ' · chefe' : ''} · ${b.k} derrotado(s)</small><small class="muted">${esc(d.desc || '')}${d.res ? ' · Resiste: ' + Object.entries(d.res).filter(([, v]) => v > 0).map(([k]) => k).join(', ') : ''}${d.weak ? ' · Fraco: ' + esc(d.weak) : ''}</small></div>` : '<div class="beast locked"><b>???</b><small>Ainda não encontrado</small></div>'; }).join('')}</div></div>`; }).join('');
};
P.cItems = function (div) {
  const x = this.game.x3 || {}, inv = this.game.inventory;
  const eqIds = Object.keys(ITEMS).filter((id) => EQUIP_TYPES.includes(ITEMS[id].type));
  const have = eqIds.filter((id) => x.coll?.[id]).length;
  const equipped = Object.values(inv.equipment).filter(Boolean).map((i) => i.id);
  const BN = { physDmg: 'dano físico', magicDmg: 'dano mágico', maxHp: 'vida máxima', energyRegen: 'regeneração de energia', dr: 'redução de dano', heal: 'cura', speed: 'velocidade', crit: 'crítico', profXp: 'XP de profissão', quality: 'chance de qualidade' };
  const btxt = (b) => Object.entries(b || {}).map(([k, v]) => `+${Math.round(v * 100)}% ${BN[k] || k}`).join(', ');
  const sets = Object.entries(SETS || {}).map(([id, S]) => { const pieces = Object.keys(ITEMS).filter((i) => ITEMS[i].set === id); const n = pieces.filter((p) => equipped.includes(p)).length;
    return `<div class="box"><h4>${esc(S.name)} <small class="muted">${n}/${pieces.length} equipadas</small></h4><p class="muted">${pieces.map((p) => `<span class="${x.coll?.[p] ? 'gold' : ''}">${esc(x.coll?.[p] ? ITEMS[p].name : '???')}</span>`).join(' · ')}</p>
      <div class="${n >= 2 ? 'gold' : 'muted'}">2 peças: ${btxt(S.b2)}</div><div class="${n >= 4 ? 'gold' : 'muted'}">4 peças: ${btxt(S.b4)}</div><div class="${n >= 5 ? 'gold' : 'muted'}">Conjunto completo: ${esc(S.desc5 || '')}</div></div>`; }).join('');
  const grid = eqIds.map((id) => `<div class="cell ${x.coll?.[id] ? '' : 'ghost'}" title="${esc(x.coll?.[id] ? ITEMS[id].name : '???')}">${x.coll?.[id] ? itemIcon(id) : '?'}</div>`).join('');
  div.innerHTML = `<div class="cols"><div class="box"><h3>Coleção de equipamentos <small class="muted">${have}/${eqIds.length}</small></h3><p class="muted">Todo equipamento que passa pelo seu inventário entra na coleção e no guarda-roupa da Transmutação Visual.</p><div class="grid collgrid">${grid}</div></div><div>${sets || '<p class="muted">—</p>'}</div></div>`;
};
P.cRelics = function (div) {
  const x = this.game.x3 || {};
  const rel = Object.entries(LORE).filter(([, L]) => L.relic);
  div.innerHTML = `<div class="box"><h3>Relíquias <small class="muted">${(x.relics || []).length}/${rel.length}</small></h3>${rel.map(([id, L]) => (x.relics || []).includes(L.relic) ? `<div class="near"><b class="gold">${esc(L.title)}</b><small>${esc(ISLANDS[L.island].name)}</small><button class="btn small" data-lore="${id}">Ler</button></div>` : `<div class="near locked"><b>???</b><small>${esc(ISLANDS[L.island].name)}</small></div>`).join('')}
    <p class="muted">${RELIC_REWARDS.map((r) => `${r.n}: ${r.gold} ouro + visual${r.title ? ` + título “${r.title}”` : ''} ${(x.relics || []).length >= r.n ? '✓' : ''}`).join(' · ')}</p></div>`;
  this.bindAll(div, '[data-lore]', (el) => this.showLore(el.dataset.lore));
};
P.cMounts = function (div) {
  const g = this.game, x = g.x3 || {};
  div.innerHTML = `<div class="box"><p class="muted">Montarias aumentam a velocidade fora de combate. Elas não entram em masmorras e você desmonta ao atacar, esquivar, defender, nadar ou receber dano. Tecla V ou botão “Montar”.</p>
    ${Object.entries(MOUNTS).map(([id, M]) => { const own = (x.mounts || []).includes(id), sel = x.mount === id;
      return `<div class="near ${own ? '' : 'locked'}"><b style="color:#${(M.glow || M.color).toString(16).padStart(6, '0')}">${esc(M.name)}</b><small>+${Math.round((M.speed - 1) * 100)}% velocidade · ${own ? 'conhecida' : esc(M.source)}</small>${own ? `<button class="btn small ${sel ? 'primary' : ''}" data-mount="${id}" ${sel ? 'disabled' : ''}>${sel ? 'Selecionada' : 'Selecionar'}</button>` : ''}</div>`; }).join('')}</div>`;
  this.bindAll(div, '[data-mount]', async (el) => { el.disabled = true; await g.eco.run('mountSet', { id: el.dataset.mount }, { key: 'mountSet' }); this.renderPanel(); });
};

// ------------------------------------------------------------------ ESPECIALIZAÇÕES
P.p3_spec = function (body) {
  const g = this.game, prog = g.progression, pts = prog.specPoints(), main = prog.mainSpec();
  const spentIn = (tree) => SPECS[tree].nodes.reduce((a, n) => a + (prog.spec?.[n.id] || 0), 0);
  const trees = Object.entries(SPECS).map(([tid, T]) => `<div class="spec ${main === tid ? 'main' : ''}" style="--sc:${T.color}"><h3>${esc(T.name)} <small>${spentIn(tid)} pts</small></h3><p class="muted">${esc(T.desc)}</p>
    ${T.nodes.map((n) => { const r = prog.spec?.[n.id] || 0, c = prog.canSpec(n.id); const sk = n.bonus?.skill;
      return `<div class="snode ${r ? 'on' : ''}"><div><b>${esc(n.name)}</b> <small>${r}/${n.max}${n.req ? ` · requer ${n.req} pts na árvore` : ''}</small><p>${esc(n.desc)}${sk && SKILLS[sk] ? ` <i class="gold">(${esc(SKILLS[sk].name)}: aprenda na aba Habilidades)</i>` : ''}</p></div>
        ${r < n.max ? `<button class="btn small ${c.ok ? 'primary' : ''}" data-spec="${n.id}" ${c.ok ? '' : `disabled title="${esc(c.why)}"`}>+1</button>` : '<span class="gold">máx.</span>'}</div>`; }).join('')}</div>`).join('');
  body.innerHTML = `<div class="box"><h3>Pontos de especialização: <span class="gold">${pts}</span></h3><p class="muted">Ganhe pontos nos níveis 10, 13, 16 … 40 e em segredos do mundo. Combine as três árvores como quiser; a árvore com mais pontos (6+) define sua aura, visível para os outros jogadores. Para redefinir, fale com Nym em Lúmen (ouro) ou use um Tomo do Recomeço.</p></div><div class="specs">${trees}</div>`;
  this.bindAll(body, '[data-spec]', async (el) => { el.disabled = true; await prog.spendSpec(el.dataset.spec); this.renderPanel(); });
};

// ------------------------------------------------------------------ VISUAL (aparência, transmutação, títulos)
const LOOK_CATS = [['skin', 'Pele'], ['hairStyle', 'Penteado'], ['hairColor', 'Cor do cabelo'], ['outfit', 'Roupa'], ['face', 'Rosto'], ['hat', 'Chapéu'], ['cape', 'Capa'], ['mask', 'Máscara'], ['accessory', 'Acessório'], ['fx', 'Efeito']];
const unlockText = (u) => { if (!u) return ''; const [k, v] = u.split(':'); return k === 'ach' ? `Conquista “${ACHIEVEMENTS[v]?.name || v}”` : k === 'relics' ? `${v} relíquias` : k === 'lore' ? `${v} descobertas` : k === 'level' ? `Nível ${v}` : k === 'festival' ? 'Festival das Lanternas' : u; };
P.p3_look = function (body) {
  const g = this.game, S = this.s3(), x = S.x3;
  const cur = { skin: 1, hairColor: 1, hairStyle: 0, outfit: 0, face: 0, hat: 0, cape: 0, mask: 0, accessory: 0, fx: 0, ...HERO_LOOK_DEFAULT, ...(x.look || {}) };
  this.lookDraft ||= { ...cur };
  const D = this.lookDraft;
  const opts = (cat) => cat === 'skin' ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i, `Tom ${i + 1}`, true, ''])
    : COSMETICS[cat].map(([n, u], i) => [i, n, cosmeticUnlocked(S, cat, i), unlockText(u)]);
  const sel = LOOK_CATS.map(([cat, name]) => `<div class="set"><label>${name}</label><select data-look="${cat}">${opts(cat).map(([i, n, ok, why]) => `<option value="${i}" ${D[cat] === i ? 'selected' : ''} ${ok ? '' : 'disabled'}>${esc(n.startsWith('#') ? `Cor ${i + 1}` : n)}${ok ? '' : ' 🔒 ' + esc(why)}</option>`).join('')}</select></div>`).join('');
  const changed = LOOK_CATS.some(([c]) => D[c] !== cur[c]) || ['body', ...HERO_PARTS.map(([k]) => k)].some((k) => D[k] !== cur[k]);
  // 4.11: corpo e cores do modelo novo
  const heroBox = `<div class="set"><label>Corpo</label><div class="chips">${HERO_BODIES.map(([, n], i) => `<button class="chip ${D.body === i ? 'on' : ''}" data-hl="body" data-v="${i}">${n}</button>`).join('')}</div></div>`
    + HERO_PARTS.map(([k, n]) => `<div class="set"><label>${n}</label><div class="swatches">${HERO_PALETTE.map((c, i) => `<button class="sw ${D[k] === i ? 'on' : ''}" style="background:${c}" data-hl="${k}" data-v="${i}" aria-label="${n}: cor ${i + 1}"></button>`).join('')}</div></div>`).join('');
  const tm = EQUIP_TYPES.filter((t) => t !== 'ring').map((slot) => { const list = (x.wardrobe || []).filter((id) => ITEMS[id]?.type === slot);
    return `<div class="set"><label>${TYPE_PT[slot]}<small>${list.length} visual(is) no guarda-roupa</small></label><select data-tmog="${slot}"><option value="">Item equipado</option>${list.map((id) => `<option value="${id}" ${x.tmog?.[slot] === id ? 'selected' : ''}>${esc(ITEMS[id].name)}</option>`).join('')}</select></div>`; }).join('');
  const titles = `<select id="ltitle"><option value="">Sem título</option>${(x.titles || []).map((t) => `<option ${x.title === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  // 4.2: raça (escolhida na criação; personagens antigos escolhem uma única vez aqui)
  // 4.13: humanos criados antes da 4.13 também escolhem uma única vez (com o modelo novo a criação não mostrava as raças)
  const rc = g.progression.race, RR = raceOf(rc), canPick = racePickable(g.progression);
  const raceList = (R) => `<ul>${R.buffs.map((t) => `<li class="up">${esc(t)}</li>`).join('')}${R.nerfs.map((t) => `<li class="down">${esc(t)}</li>`).join('')}</ul>`;
  const pickWhy = rc ? `Personagens humanos criados antes da versão 4.13 podem escolher a raça <b>uma única vez</b> (com o modelo novo a tela de criação não mostrava as raças). Vire outra raça ou continue ${esc(RR.name)}. Toque numa raça para ver como fica.`
    : 'Seu personagem foi criado antes das raças existirem. Escolha uma raça — <b>só dá para escolher uma vez</b>. Toque numa raça para ver como fica.';
  const pickName = (id) => `${id === rc ? 'Continuar' : 'Virar'} ${RACES[id].name}`;
  const raceBox = !canPick ? `<div class="box"><h3>Raça: ${RR.icon} ${esc(RR.name)}</h3><div class="race-info"><p>${esc(RR.lore)}</p>${raceList(RR)}</div></div>`
    : `<div class="box" id="race-pick"><h3>${rc ? `Raça: ${RR.icon} ${esc(RR.name)} · escolha única` : 'Escolha sua raça'}</h3><p class="muted">${pickWhy}</p>
      <div class="races">${RACE_IDS.map((id) => `<button class="race ${this.racePick === id ? 'on' : ''}" data-rpick="${id}"><b>${RACES[id].icon}</b>${esc(RACES[id].name)}</button>`).join('')}</div>
      ${this.racePick ? `<div class="race-info"><p>${esc(RACES[this.racePick].lore)}</p>${raceList(RACES[this.racePick])}</div><div class="row"><button class="btn primary" id="rpok">${esc(pickName(this.racePick))}</button></div>` : ''}</div>`;
  body.innerHTML = `${raceBox}<div class="cols"><div class="box"><h3>Aparência</h3><p class="muted">Cosméticos são apenas visuais (nenhuma vantagem em combate). Itens bloqueados mostram como liberar.</p>${heroBox}${sel}
      <div class="row"><button class="btn primary" id="lsave" ${changed ? '' : 'disabled'}>Aplicar aparência</button><button class="btn" id="lreset" ${changed ? '' : 'disabled'}>Desfazer</button></div></div>
    <div class="box"><h3>Transmutação Visual</h3><p class="muted">Use a aparência de qualquer equipamento que já esteve no seu inventário sem perder os atributos do item equipado. Outros jogadores veem a aparência escolhida.</p>${tm}
      <h3 style="margin-top:12px">Título</h3><p class="muted">Aparece acima do seu nome para outros jogadores.</p>${titles}</div></div>`;
  for (const el of body.querySelectorAll('[data-look]')) el.onchange = () => { D[el.dataset.look] = +el.value; g.player.setAppearance?.(D); g.player.setExtras?.({ ...D, spec: g.progression.mainSpec(), glow: g.progression.stats.glow }); this.renderPanel(); };
  for (const el of body.querySelectorAll('[data-hl]')) el.onclick = () => { D[el.dataset.hl] = +el.dataset.v; g.player.setAppearance?.(D); g.player.refreshEquipment?.(g.inventory.equipment); g.player.setExtras?.({ ...D, spec: g.progression.mainSpec(), glow: g.progression.stats.glow }); this.renderPanel(); };
  for (const el of body.querySelectorAll('[data-rpick]')) el.onclick = () => { this.racePick = el.dataset.rpick; g.player.setAppearance?.({ ...D, race: this.racePick }); g.player.refreshEquipment?.(g.inventory.equipment); this.renderPanel(); };
  const rpok = body.querySelector('#rpok');
  if (rpok) rpok.onclick = () => this.modal(`${pickName(this.racePick)}? Não dá para trocar depois.`, [['Confirmar', async () => { const r = await g.eco.run('race', { race: this.racePick }, { key: 'race' }); this.racePick = null; g.applyLook(); this.renderPanel(); if (!r.ok) this.toast(r.msg || 'Não foi possível', 'red'); }], ['Cancelar', () => {}]]);
  body.querySelector('#lreset').onclick = () => { this.lookDraft = null; g.applyLook(); this.renderPanel(); };
  body.querySelector('#lsave').onclick = async (e) => { e.target.disabled = true; const r = await g.eco.run('appearance', { app: D }, { key: 'appearance' }); if (r.ok) { this.lookDraft = null; this.toast('Aparência atualizada', 'gold'); } else { this.lookDraft = null; g.applyLook(); } this.renderPanel(); };
  for (const el of body.querySelectorAll('[data-tmog]')) el.onchange = async () => { el.disabled = true; await g.eco.run('transmog', { slot: el.dataset.tmog, id: el.value || null }, { key: 'tmog' }); this.renderPanel(); };
  body.querySelector('#ltitle').onchange = async (e) => { await g.eco.run('title', { title: e.target.value || null }, { key: 'title' }); this.renderPanel(); };
};
// Ao fechar o painel com uma prévia não aplicada, volta à aparência confirmada
const origClose = P.closePanel;
P.closePanel = function () { if (this.lookDraft || this.racePick) { this.lookDraft = null; this.racePick = null; this.game.applyLook?.(); } origClose.call(this); };

// ------------------------------------------------------------------ ENCANTAMENTO (Altar de Encantamento)
const origCraft = P.pCraft;
P.pCraft = function (body) {
  origCraft.call(this, body);
  if (this.station !== 'altar_encanto') return;
  const g = this.game, inv = g.inventory, lvl = g.prof.level('encantamento');
  const items = [...Object.entries(inv.equipment).filter(([, it]) => it).map(([s, it]) => [it, 'equipado']), ...inv.items.filter((it) => it && EQUIP_TYPES.includes(ITEMS[it.id].type)).map((it) => [it, 'inventário'])];
  const sel = items.find(([it]) => it.uid === this.enchSel)?.[0] || items[0]?.[0];
  const t = sel && ITEMS[sel.id];
  const ench = t ? Object.entries(ENCHANTS).filter(([, E]) => E.slots.includes(t.type)) : [];
  const eSel = ench.find(([id]) => id === this.enchId)?.[0] || ench[0]?.[0];
  const tier = this.enchTier || 1, C = ENCHANT_COST[tier - 1], need = ENCHANT_TIER_LEVEL[tier - 1];
  const matOk = C.mats.every(([id, n]) => inv.count(id) >= n), goldOk = inv.gold >= C.gold, lvlOk = lvl >= need;
  const box = document.createElement('div'); box.className = 'box'; box.style.marginTop = '10px';
  box.innerHTML = `<h3>Encantar equipamento <small class="muted">Encantamento nível ${lvl}</small></h3><p class="muted">Um encanto por item; encantar de novo substitui o anterior. O nível do encanto é limitado pelo nível da profissão.</p>
    ${items.length ? `<div class="set"><label>Item</label><select id="enitem">${items.map(([it, w]) => `<option value="${it.uid}" ${it === sel ? 'selected' : ''}>${esc(inv.displayName(it))} (${w})${it.ench ? ` · ${esc(ENCHANTS[it.ench.id]?.name || '')} ${it.ench.t}` : ''}</option>`).join('')}</select></div>
    <div class="set"><label>Encanto</label><select id="enid">${ench.map(([id, E]) => `<option value="${id}" ${id === eSel ? 'selected' : ''}>${esc(E.name)}</option>`).join('')}</select></div>
    <div class="set"><label>Nível do encanto</label><select id="entier">${[1, 2, 3].map((n) => `<option value="${n}" ${n === tier ? 'selected' : ''} ${lvl >= ENCHANT_TIER_LEVEL[n - 1] ? '' : 'disabled'}>${n}${lvl >= ENCHANT_TIER_LEVEL[n - 1] ? '' : ` (Encantamento ${ENCHANT_TIER_LEVEL[n - 1]})`}</option>`).join('')}</select></div>
    <p>Custo: <b class="${goldOk ? 'gold' : 'bad'}">${C.gold} ouro</b> · ${C.mats.map(([id, n]) => `<span class="${inv.count(id) >= n ? '' : 'bad'}">${esc(ITEMS[id]?.name || id)} ${inv.count(id)}/${n}</span>`).join(' · ')}</p>
    <button class="btn primary" id="endo" ${matOk && goldOk && lvlOk && eSel ? '' : 'disabled'}>Encantar</button>` : '<p class="muted">Nenhum equipamento para encantar.</p>'}`;
  body.appendChild(box);
  const on = (id, ev, fn) => { const el = box.querySelector(id); if (el) el[ev] = fn; };
  on('#enitem', 'onchange', (e) => { this.enchSel = e.target.value; this.renderPanel(); });
  on('#enid', 'onchange', (e) => { this.enchId = e.target.value; this.renderPanel(); });
  on('#entier', 'onchange', (e) => { this.enchTier = +e.target.value; this.renderPanel(); });
  on('#endo', 'onclick', async (e) => { e.target.disabled = true; const ok = await g.prof.enchant(sel.uid, eSel, tier, 'altar_encanto'); if (ok) g.audio.play('enchant'); this.renderPanel(); });
};

// ------------------------------------------------------------------ SOCIAL 3.0
P.pSocial = function (body) {
  const g = this.game, net = g.net, sub = this.socialTab || 'group';
  const tabs = [['group', 'Grupo'], ['guild', 'Guilda'], ['market', 'Mercado'], ['mail', `Correio${net.mail?.unread ? ` (${net.mail.unread})` : ''}`], ['rank', 'Rankings']];
  if (!net.playing) { body.innerHTML = SUBTABS(sub, tabs, 'soc') + '<div class="box"><h3>Social</h3><p class="muted">Grupos, guildas, mercado, correio e rankings funcionam apenas com um personagem online conectado a um servidor real (título → Jogar online). Nada aqui é simulado.</p></div>'; this.bindAll(body, '[data-soc]', (el) => { this.socialTab = el.dataset.soc; this.renderPanel(); }); return; }
  body.innerHTML = SUBTABS(sub, tabs, 'soc');
  const div = document.createElement('div'); body.appendChild(div);
  ({ group: this.sGroup, guild: this.sGuild, market: this.sMarket, mail: this.sMail, rank: this.sRank })[sub].call(this, div);
  for (const i of body.querySelectorAll('input,textarea')) i.onkeydown = (e) => e.stopPropagation();
  this.bindAll(body, '[data-soc]', (el) => { this.socialTab = el.dataset.soc; this.renderPanel(); });
};
P.sGroup = function (div) {
  const g = this.game, net = g.net, Pt = net.party, G = net.guild;
  const near = [...net.remotes.values()].map((r) => `<div class="near"><b>${esc(r.name)}</b> <small>Nv ${r.lvl}${r.title ? ' · ' + esc(r.title) : ''}</small><button class="btn small" data-pinv="${esc(r.name)}">Grupo</button><button class="btn small" data-trade="${esc(r.name)}">Trocar</button>${G ? `<button class="btn small" data-ginv="${esc(r.name)}">Guilda</button>` : ''}</div>`).join('') || '<p class="muted">Nenhum jogador nesta região.</p>';
  const code = Pt?.code;
  const room = `<div class="box roombox"><h3>Jogar com amigos (código)</h3>${code
    ? `<p class="muted">Passe este código para seus amigos (máx. 5 na sala):</p><div class="roomcode">${esc(code)}</div><button class="btn small" id="rcopy">Copiar código</button>`
    : `<p class="muted">Crie uma sala e mande o código para um amigo. Ele toca em “Entrar com código” e vocês ficam no mesmo grupo.</p><button class="btn primary" id="rcreate">Criar sala</button>`}
    <div class="row"><input id="rcode" placeholder="Código do amigo (ex.: LOBO-4821)" maxlength="20" autocapitalize="characters" autocomplete="off"><button class="btn" id="rjoin">Entrar com código</button></div></div>`;
  div.innerHTML = room + `<div class="cols"><div class="box"><h3>Grupo ${Pt ? `(${Pt.members.length}/5)` : ''}</h3>${Pt ? Pt.members.map((m) => `<div class="near"><b>${esc(m.name)}</b> <small>Nv ${m.lvl} ${m.charId === Pt.leader ? '· líder' : ''}${m.online ? '' : ' · offline'}</small></div>`).join('') + '<button class="btn small" id="pleave">Sair do grupo</button>' : '<p class="muted">Membros próximos dividem experiência, entram juntos nas masmorras e recebem a recompensa de participação dos chefes.</p>'}</div>
    <div class="box"><h3>Jogadores na região</h3>${near}<div class="row"><input id="sname" placeholder="Nome do jogador"><button class="btn small" id="sinv">Convidar</button></div></div></div>`;
  const on = (id, fn) => { const el = div.querySelector(id); if (el) el.onclick = fn; };
  this.bindAll(div, '[data-pinv]', (el) => net.command('party', { op: 'invite', target: el.dataset.pinv }));
  this.bindAll(div, '[data-ginv]', (el) => net.command('guild', { op: 'invite', target: el.dataset.ginv }));
  this.bindAll(div, '[data-trade]', (el) => net.command('trade', { op: 'request', target: el.dataset.trade }));
  on('#sinv', () => net.command('party', { op: 'invite', target: div.querySelector('#sname').value.trim() }));
  on('#pleave', () => net.command('party', { op: 'leave' }));
  on('#rcreate', () => net.command('party', { op: 'room' }));
  on('#rjoin', () => { const v = div.querySelector('#rcode').value.trim(); if (!v) return this.toast('Digite o código do seu amigo.'); net.command('party', { op: 'join', code: v }); });
  on('#rcopy', () => { const done = () => this.toast('Código copiado!'); try { navigator.clipboard.writeText(code).then(done, () => this.toast('Código: ' + code)); } catch { this.toast('Código: ' + code); } });
};
P.onRoomJoin = function (m) {
  const g = this.game;
  if (!m.ok) { g.audio.play?.('error'); return this.toast(m.msg); }
  g.audio.play?.('notify');
  let msg = m.msg;
  if (m.region && m.region !== g.world.id) msg += ` Seu amigo está em ${(ISLANDS[m.region] || DUNGEONS[m.region] || {}).name || 'outra região'} — viaje até lá para se encontrarem.`;
  this.modal(msg, [['OK', () => {}]]);
  this.socialChanged?.();
};
P.sGuild = function (div) {
  const g = this.game, net = g.net, G = net.guild, gt = this.gTab || 'info';
  if (!G) { div.innerHTML = '<div class="box"><h3>Guilda</h3><p class="muted">Crie uma guilda (500 ouro) ou aceite um convite. Guildas, cofre, missões e histórico ficam salvos no servidor.</p><div class="row"><input id="gname" placeholder="Nome da guilda" maxlength="20"><button class="btn small primary" id="gcreate">Fundar</button></div></div>'; div.querySelector('#gcreate').onclick = () => net.command('guild', { op: 'create', name: div.querySelector('#gname').value.trim() }); return; }
  const me = G.myRank, isLeader = me === 'lider', can = (p) => isLeader || !!G.perms?.[me]?.[p];
  const ri = (r) => GUILD_RANKS.indexOf(r);
  const head = `<div class="box ghead"><span class="emb">${GUILD_EMBLEMS[G.emblem] || '⚔️'}</span><div><h3>${esc(G.name)} <small>nível ${G.level}</small></h3><div class="pbar"><i style="width:${G.next ? Math.min(100, (G.xp / G.next) * 100) : 100}%"></i><span>${G.next ? `${G.xp}/${G.next} XP` : 'nível máximo'}</span></div><small class="muted">${G.members.length}/${G.maxMembers} membros · seu cargo: ${GUILD_RANK_NAMES[me] || me}</small></div></div>`;
  const tabs = SUBTABS(gt, [['info', 'Membros'], ['bank', 'Cofre'], ['missions', 'Missões'], ['board', 'Mural e histórico'], ...(isLeader ? [['perms', 'Permissões']] : [])], 'gt');
  let html = '';
  if (gt === 'info') html = `<div class="cols"><div class="box"><p><b>Mensagem do dia:</b> ${esc(G.motd)}</p><p class="muted">${esc(G.desc || '')}</p>
      ${can('motd') ? `<div class="row"><input id="gmotd" maxlength="120" placeholder="Nova mensagem do dia"><button class="btn small" id="gmotdb">Salvar</button></div>` : ''}
      ${can('desc') ? `<div class="row"><input id="gdesc" maxlength="300" placeholder="Descrição" value="${esc(G.desc || '')}"><select id="gemb">${GUILD_EMBLEMS.map((e, i) => `<option value="${i}" ${G.emblem === i ? 'selected' : ''}>${e}</option>`).join('')}</select><button class="btn small" id="gdescb">Salvar</button></div>` : ''}
      <button class="btn small" id="gleave">Sair da guilda</button></div>
    <div class="box"><h3>Membros</h3>${G.members.sort((a, b) => ri(a.rank) - ri(b.rank)).map((m) => { const mine = m.rank === me && m.name === g.save.data.slots[g.save.slot]?.name; const below = ri(m.rank) > ri(me);
      return `<div class="near"><b>${esc(m.name)}</b> <small>${GUILD_RANK_NAMES[m.rank]} · Nv ${m.lvl} · contribuição ${m.contrib}${m.online ? ' · <span class="gold">online</span>' : ''}</small>
        ${!mine && below && can('promote') && ri(m.rank) > 1 ? `<button class="btn small" data-gop="promote" data-gtg="${esc(m.name)}">Promover</button>` : ''}${!mine && below && can('promote') && ri(m.rank) < GUILD_RANKS.length - 1 ? `<button class="btn small" data-gop="demote" data-gtg="${esc(m.name)}">Rebaixar</button>` : ''}${!mine && below && can('kick') ? `<button class="btn small" data-gop="kick" data-gtg="${esc(m.name)}">Remover</button>` : ''}${isLeader && !mine ? `<button class="btn small" data-gop="transfer" data-gtg="${esc(m.name)}">Liderança</button>` : ''}</div>`; }).join('')}
      ${can('invite') ? '<div class="row"><input id="ginvn" placeholder="Convidar jogador online"><button class="btn small" id="ginvb">Convidar</button></div>' : ''}</div></div>`;
  else if (gt === 'bank') { const inv = g.inventory;
    html = `<div class="cols"><div class="box"><h3>Cofre <small class="muted">${G.bank.items.length}/${G.bankSlots} espaços · ${G.bank.gold} ouro</small></h3>
      <div class="grid tgrid">${G.bank.items.map((it) => `<button class="cell" data-gwd="${it.uid}" title="${esc(ITEMS[it.id]?.name || it.id)}" ${can('bank_wd') ? '' : 'disabled'}>${itemIcon(it.id)}${it.qty > 1 ? `<b>${it.qty}</b>` : ''}</button>`).join('') || '<span class="muted">vazio</span>'}</div>
      <p class="muted">${can('bank_wd') ? 'Toque num item para retirar.' : 'Seu cargo não pode retirar do cofre.'}</p>
      <div class="row"><input id="ggold" type="number" min="1" placeholder="Ouro" style="max-width:110px">${can('bank_dep') ? '<button class="btn small" id="gdepg">Depositar</button>' : ''}${can('bank_wd') ? '<button class="btn small" id="gwdg">Retirar</button>' : ''}</div>
      ${can('bank_dep') ? `<h4>Depositar item</h4><div class="grid tgrid">${inv.items.map((it) => (it && ITEMS[it.id].type !== 'quest' && !ITEMS[it.id].noTrade ? `<button class="cell" data-gdep="${it.uid}" title="${esc(ITEMS[it.id].name)}">${itemIcon(it.id)}${it.qty > 1 ? `<b>${it.qty}</b>` : ''}</button>` : '')).join('')}</div>` : ''}</div>
      <div class="box"><h3>Registro do cofre</h3>${G.bank.log.map((l) => `<div class="near"><small>${fmtDate(l.at)}</small> <b>${esc(l.who)}</b> <small>${l.op === 'dep' ? 'depositou' : 'retirou'} ${l.gold ? l.gold + ' ouro' : `${esc(ITEMS[l.item]?.name || l.item)} ×${l.qty}`}</small></div>`).join('') || '<p class="muted">—</p>'}</div></div>`; }
  else if (gt === 'missions') html = `<div class="box"><h3>Missões da semana</h3><p class="muted">Renovam toda segunda-feira (UTC). O progresso vem das atividades de todos os membros, confirmadas pelo servidor. Missões concluídas: ${G.missionsDone || 0}.</p>${G.missions.map((m) => `<div class="qi"><h4>${esc(m.def?.name || m.id)} ${m.done ? '✓' : ''}</h4><p>${esc(m.def?.desc || '')}</p><div class="pbar"><i style="width:${Math.min(100, (m.p / (m.def?.n || 1)) * 100)}%"></i><span>${m.p}/${m.def?.n}</span></div><small class="muted">Recompensa: ${m.def?.gxp} XP de guilda, ${m.def?.gold} ouro no cofre</small></div>`).join('')}
      <h3>Conquistas da guilda</h3>${GUILD_ACHIEVEMENTS.map((A) => `<div class="near ${G.ach?.[A.id] ? '' : 'locked'}"><b>${esc(A.name)}</b><small>${esc(A.desc)}${G.ach?.[A.id] ? ' ✓' : ''}</small></div>`).join('')}</div>`;
  else if (gt === 'board') html = `<div class="cols"><div class="box"><h3>Mural</h3><div class="row"><input id="gpost" maxlength="240" placeholder="Escreva para a guilda"><button class="btn small" id="gpostb">Publicar</button></div>${G.posts.map((p) => `<div class="qi"><small class="muted">${fmtDate(p.at)} · ${esc(p.from)}</small><p>${esc(p.text)}</p></div>`).join('') || '<p class="muted">Nenhuma mensagem.</p>'}</div>
    <div class="box"><h3>Histórico</h3>${G.history.map((h) => `<div class="near"><small>${fmtDate(h.at)}</small> <small>${esc(h.text)}</small></div>`).join('')}</div></div>`;
  else if (gt === 'perms') { const perms = Object.entries(GUILD_PERMS).filter(([p]) => p !== 'missions');
    html = `<div class="box"><h3>Permissões dos cargos</h3><p class="muted">O líder sempre tem todas as permissões. As permissões são verificadas pelo servidor.</p><table class="ptable"><tr><th></th>${['oficial', 'veterano', 'membro'].map((r) => `<th>${GUILD_RANK_NAMES[r]}</th>`).join('')}</tr>${perms.map(([p, n]) => `<tr><td>${esc(n)}</td>${['oficial', 'veterano', 'membro'].map((r) => `<td><input type="checkbox" data-perm="${r}:${p}" ${G.perms?.[r]?.[p] ? 'checked' : ''}></td>`).join('')}</tr>`).join('')}</table><button class="btn small primary" id="gpermb">Salvar permissões</button></div>`; }
  div.innerHTML = head + tabs + html;
  const on = (id, fn) => { const el = div.querySelector(id); if (el) el.onclick = fn; };
  const val = (id) => div.querySelector(id)?.value.trim();
  this.bindAll(div, '[data-gtg]', (el) => { const t = el.dataset.gtg; if (el.dataset.gop === 'transfer') this.modal(`Passar a liderança para ${esc(t)}?`, [['Confirmar', () => net.command('guild', { op: 'transfer', target: t })], ['Cancelar', () => {}]]); else if (el.dataset.gop === 'kick') this.modal(`Remover ${esc(t)} da guilda?`, [['Remover', () => net.command('guild', { op: 'kick', target: t })], ['Cancelar', () => {}]]); else net.command('guild', { op: el.dataset.gop, target: t }); });
  this.bindAll(div, '[data-gt]', (el) => { this.gTab = el.dataset.gt; this.renderPanel(); });
  on('#gleave', () => this.modal('Sair da guilda?', [['Sair', () => net.command('guild', { op: 'leave' })], ['Cancelar', () => {}]]));
  on('#gmotdb', () => net.command('guild', { op: 'motd', text: val('#gmotd') }));
  on('#gdescb', () => net.command('guild', { op: 'desc', text: val('#gdesc'), emblem: +val('#gemb') }));
  on('#ginvb', () => net.command('guild', { op: 'invite', target: val('#ginvn') }));
  on('#gdepg', () => { const n = Math.floor(+val('#ggold')); if (n > 0) net.command('guild', { op: 'bank_dep', gold: n }); });
  on('#gwdg', () => { const n = Math.floor(+val('#ggold')); if (n > 0) net.command('guild', { op: 'bank_wd', gold: n }); });
  this.bindAll(div, '[data-gdep]', (el) => { const it = g.inventory.items.find((x) => x && x.uid === el.dataset.gdep); if (it) net.command('guild', { op: 'bank_dep', uid: it.uid, qty: it.qty }); });
  this.bindAll(div, '[data-gwd]', (el) => net.command('guild', { op: 'bank_wd', uid: el.dataset.gwd }));
  on('#gpostb', () => { const t = val('#gpost'); if (t) net.command('guild', { op: 'post', text: t }); });
  on('#gpermb', () => { const perms = { oficial: {}, veterano: {}, membro: {} }; for (const c of div.querySelectorAll('[data-perm]')) { const [r, p] = c.dataset.perm.split(':'); perms[r][p] = c.checked; } net.command('guild', { op: 'perms', perms }); });
};
P.sMarket = function (div) {
  const g = this.game, net = g.net, inv = g.inventory;
  if (!net.market?.length && !this._mAsk) { this._mAsk = true; net.marketCmd('list'); setTimeout(() => (this._mAsk = false), 5000); }
  const F = (this.mf ||= { cat: 'all', q: '', sort: 'new', fav: false, view: 'buy' });
  let favs; try { favs = JSON.parse(localStorage.getItem('aethra_market_favs') || '[]'); } catch { favs = []; }
  const nowT = Date.now();
  let list = (net.market || []).filter((l) => (F.cat === 'all' || l.cat === F.cat) && (!F.q || ITEMS[l.item.id].name.toLowerCase().includes(F.q.toLowerCase())) && (!F.fav || favs.includes(l.item.id)));
  const unit = (l) => l.price / (l.item.qty || 1);
  list.sort(F.sort === 'cheap' ? (a, b) => unit(a) - unit(b) : F.sort === 'exp' ? (a, b) => b.price - a.price : F.sort === 'lvl' ? (a, b) => (ITEMS[b.item.id].lvl || 0) - (ITEMS[a.item.id].lvl || 0) : (a, b) => (b.at || 0) - (a.at || 0));
  const viewTabs = SUBTABS(F.view, [['buy', 'Comprar'], ['sell', 'Vender'], ['mine', 'Meus anúncios'], ['hist', 'Histórico']], 'mv');
  let html = '';
  const row = (l) => { const t = ITEMS[l.item.id], fav = favs.includes(l.item.id);
    return `<div class="shoprow"><div class="cell">${itemIcon(l.item.id)}${l.item.qty > 1 ? `<b>${l.item.qty}</b>` : ''}</div><div><b style="color:${RARITY[l.item.rarity || t.rarity].color}">${esc(t.name)}${l.item.up ? ' +' + l.item.up : ''}${l.item.q ? ` <small style="color:${QUALITY[l.item.q]?.color}">${QUALITY[l.item.q]?.name}</small>` : ''}</b><small>${esc(l.seller)}${t.lvl ? ' · nível ' + t.lvl : ''}${l.item.qty > 1 ? ` · ${Math.round(unit(l))}/un.` : ''} · vence em ${fmtTime(l.exp - nowT)}</small></div>
      <button class="btn small ghost" data-fav="${l.item.id}" title="Favorito">${fav ? '★' : '☆'}</button><button class="btn small" data-hist="${l.item.id}">Preços</button>${l.mine ? `<button class="btn small" data-mcancel="${l.id}">Retirar</button>` : `<button class="btn small primary" data-mbuy="${l.id}" ${inv.gold >= l.price ? '' : 'disabled'}>${l.price} ouro</button>`}</div>`; };
  if (F.view === 'buy') html = `<div class="row mfilters"><input id="mq" placeholder="Buscar item" value="${esc(F.q)}"><select id="mcat">${MARKET_CATEGORIES.map(([k, n]) => `<option value="${k}" ${F.cat === k ? 'selected' : ''}>${n}</option>`).join('')}</select><select id="msort">${[['new', 'Mais recentes'], ['cheap', 'Menor preço/un.'], ['exp', 'Maior preço'], ['lvl', 'Maior nível']].map(([k, n]) => `<option value="${k}" ${F.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="btn small ${F.fav ? 'primary' : ''}" id="mfav">★ Favoritos</button><button class="btn small" id="mref">Atualizar</button></div>${list.filter((l) => !l.mine).map(row).join('') || '<p class="muted">Nenhum anúncio encontrado.</p>'}`;
  else if (F.view === 'mine') html = (net.market || []).filter((l) => l.mine).map(row).join('') || '<p class="muted">Você não tem anúncios. Anúncios vencidos voltam pelo correio.</p>';
  else if (F.view === 'sell') { const sellable = inv.items.filter((it) => it && ITEMS[it.id].type !== 'quest' && !ITEMS[it.id].noTrade && !ITEMS[it.id].noSell);
    html = `<p class="muted">O item fica guardado no servidor até a venda (taxa de 5%). Sem compra com dinheiro real.</p><div class="row"><select id="msel">${sellable.map((it) => `<option value="${it.uid}">${esc(inv.displayName(it))}${it.qty > 1 ? ' ×' + it.qty : ''}</option>`).join('')}</select><input id="mqty" type="number" min="1" value="1" style="max-width:70px"><input id="mprice" type="number" min="1" placeholder="Preço total" style="max-width:120px"><button class="btn small primary" id="msell">Anunciar</button></div>
      <p class="muted">Vendedores NPC (Tessa, Maren, Brask, Maelis…) compram por preço fixo pela Loja; o mercado é entre jogadores.</p>`; }
  else html = (net.marketHist || []).map((h) => `<div class="near"><small>${fmtDate(h.at)}</small> <b>${h.op === 'buy' ? 'Comprou' : 'Vendeu'}</b> <small>${esc(ITEMS[h.id]?.name || h.id)} ×${h.qty} por ${h.price} ouro${h.net ? ` (recebeu ${h.net})` : ''} · ${esc(h.other || '')}</small></div>`).join('') || '<p class="muted">Sem transações.</p>';
  const ph = this.priceItem && net.prices?.[this.priceItem];
  const chart = ph ? (() => { const vals = ph.map((p) => p.unit), mx = Math.max(1, ...vals), mn = Math.min(...vals), avg = Math.round(vals.reduce((a, b) => a + b, 0) / (vals.length || 1));
    return `<div class="box"><h4>Preços de ${esc(ITEMS[this.priceItem].name)} (últimas ${vals.length} vendas)</h4>${vals.length ? `<div class="spark">${vals.map((v) => `<i style="height:${(v / mx) * 100}%" title="${v}"></i>`).join('')}</div><p class="muted">Mín. ${mn} · média ${avg} · máx. ${mx} ouro por unidade</p>` : '<p class="muted">Nenhuma venda registrada.</p>'}</div>`; })() : '';
  div.innerHTML = viewTabs + chart + `<div class="box">${html}</div>`;
  const on = (id, ev, fn) => { const el = div.querySelector(id); if (el) el[ev] = fn; };
  this.bindAll(div, '[data-mv]', (el) => { F.view = el.dataset.mv; this.renderPanel(); });
  on('#mq', 'onchange', (e) => { F.q = e.target.value; this.renderPanel(); });
  on('#mcat', 'onchange', (e) => { F.cat = e.target.value; this.renderPanel(); });
  on('#msort', 'onchange', (e) => { F.sort = e.target.value; this.renderPanel(); });
  on('#mfav', 'onclick', () => { F.fav = !F.fav; this.renderPanel(); });
  on('#mref', 'onclick', () => net.marketCmd('list'));
  this.bindAll(div, '[data-fav]', (el) => { const id = el.dataset.fav; favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]; try { localStorage.setItem('aethra_market_favs', JSON.stringify(favs)); } catch {} this.renderPanel(); });
  this.bindAll(div, '[data-hist]', (el) => { this.priceItem = el.dataset.hist; net.marketCmd('prices', { id: el.dataset.hist }); this.renderPanel(); });
  this.bindAll(div, '[data-mbuy]', (el) => { const l = net.market.find((x) => x.id === el.dataset.mbuy); this.modal(`Comprar ${esc(ITEMS[l.item.id].name)}${l.item.qty > 1 ? ' ×' + l.item.qty : ''} por ${l.price} ouro?`, [['Comprar', () => net.marketCmd('buy', { id: l.id })], ['Cancelar', () => {}]]); });
  this.bindAll(div, '[data-mcancel]', (el) => net.marketCmd('cancel', { id: el.dataset.mcancel }));
  on('#msell', 'onclick', () => { const uid = div.querySelector('#msel').value, price = Math.floor(+div.querySelector('#mprice').value), qty = Math.floor(+div.querySelector('#mqty').value) || 1; if (!uid || !(price > 0)) return this.toast('Escolha o item e o preço', 'red'); net.marketCmd('sell', { uid, qty, price }); });
};
P.sMail = function (div) {
  const g = this.game, net = g.net, M = net.mail, inv = g.inventory;
  if (!M && !this._mlAsk) { this._mlAsk = true; net.mailCmd('list'); setTimeout(() => (this._mlAsk = false), 5000); }
  const box = this.mailBox || 'inbox', open = this.mailOpen && [...(M?.inbox || []), ...(M?.outbox || [])].find((x) => x.id === this.mailOpen);
  const L = (box === 'inbox' ? M?.inbox : M?.outbox) || [];
  const D = (this.mailDraft ||= { to: '', subj: '', text: '', gold: 0, items: [] });
  const att = (x) => `${x.gold ? `<span class="gold">${x.gold} ouro</span> ` : ''}${x.items.map((it) => `<span class="cell sm" title="${esc(ITEMS[it.id]?.name || it.id)}">${itemIcon(it.id)}${it.qty > 1 ? `<b>${it.qty}</b>` : ''}</span>`).join('')}`;
  let right;
  if (box === 'compose') right = `<div class="box"><h3>Nova carta</h3><p class="muted">Custo do envio: ${MAIL.cost} ouro. Até ${MAIL.maxAttach} itens. Funciona mesmo se o destinatário estiver offline. Os anexos ficam guardados no servidor até serem recebidos.</p>
    <div class="row"><input id="mto" placeholder="Para (nome do personagem)" value="${esc(D.to)}"></div><div class="row"><input id="msubj" maxlength="40" placeholder="Assunto" value="${esc(D.subj)}"></div>
    <textarea id="mtext" maxlength="${MAIL.maxText}" placeholder="Mensagem">${esc(D.text)}</textarea>
    <div class="row"><input id="mgold" type="number" min="0" value="${D.gold || 0}" style="max-width:120px"> ouro</div>
    <h4>Anexos (toque para incluir)</h4><div class="grid tgrid">${inv.items.map((it) => (it && ITEMS[it.id].type !== 'quest' && !ITEMS[it.id].noTrade ? `<button class="cell ${D.items.includes(it.uid) ? 'sel' : ''}" data-matt="${it.uid}" title="${esc(ITEMS[it.id].name)}">${itemIcon(it.id)}${it.qty > 1 ? `<b>${it.qty}</b>` : ''}</button>` : '')).join('')}</div>
    <button class="btn primary" id="msend">Enviar</button></div>`;
  else if (open) right = `<div class="box"><small class="muted">${fmtDate(open.at)} · ${open.mine ? 'para ' + esc(open.to) : 'de ' + esc(open.from)}${open.sys ? ' (sistema)' : ''}</small><h3>${esc(open.subj)}</h3><p class="mailtext">${esc(open.text || '')}</p>
    ${open.gold || open.items.length ? `<div class="box">${att(open)} ${open.claimed ? '<span class="muted">recebido ✓</span>' : !open.mine ? '<button class="btn small primary" id="mclaim">Receber anexos</button>' : '<span class="muted">aguardando o destinatário</span>'}</div>` : ''}
    <p class="muted">Vence em ${fmtTime(open.exp - Date.now())}. Anexos não recebidos voltam ao remetente.</p>
    <div class="row">${!open.mine && !open.sys ? '<button class="btn small" id="mreply">Responder</button>' : ''}<button class="btn small" id="mdel">Apagar</button></div></div>`;
  else right = '<div class="box"><p class="muted">Selecione uma carta.</p></div>';
  div.innerHTML = SUBTABS(box, [['inbox', `Recebidas (${(M?.inbox || []).filter((x) => !x.read).length} novas)`], ['outbox', 'Enviadas'], ['compose', 'Escrever']], 'mb') + `<div class="cols"><div class="box">${box === 'compose' ? '<p class="muted">Escrevendo…</p>' : L.map((x) => `<div class="near mailrow ${x.read || x.mine ? '' : 'unread'} ${this.mailOpen === x.id ? 'sel' : ''}" data-mopen="${x.id}"><b>${esc(x.subj)}</b><small>${x.mine ? 'para ' + esc(x.to) : esc(x.from)} · ${fmtDate(x.at)}${(x.gold || x.items.length) && !x.claimed ? ' · 📎' : ''}</small></div>`).join('') || '<p class="muted">Nenhuma carta.</p>'}</div>${right}</div>`;
  const on = (id, fn) => { const el = div.querySelector(id); if (el) el.onclick = fn; };
  this.bindAll(div, '[data-mb]', (el) => { this.mailBox = el.dataset.mb; this.mailOpen = null; this.renderPanel(); });
  this.bindAll(div, '[data-mopen]', (el) => { this.mailOpen = el.dataset.mopen; const x = L.find((y) => y.id === this.mailOpen); if (x && !x.read && !x.mine) net.mailCmd('read', { id: x.id }); this.renderPanel(); });
  const keep = () => { D.to = div.querySelector('#mto')?.value.trim() ?? D.to; D.subj = div.querySelector('#msubj')?.value ?? D.subj; D.text = div.querySelector('#mtext')?.value ?? D.text; D.gold = Math.max(0, Math.floor(+div.querySelector('#mgold')?.value || 0)); };
  this.bindAll(div, '[data-matt]', (el) => { keep(); const u = el.dataset.matt; D.items = D.items.includes(u) ? D.items.filter((x) => x !== u) : [...D.items, u].slice(0, MAIL.maxAttach); this.renderPanel(); });
  on('#msend', () => { keep(); if (!D.to) return this.toast('Informe o destinatário', 'red');
    const items = D.items.map((u) => [u, inv.items.find((x) => x && x.uid === u)?.qty || 1]);
    this.modal(`Enviar carta para ${esc(D.to)}${D.gold ? ` com ${D.gold} ouro` : ''}${items.length ? ` e ${items.length} item(ns)` : ''}? (custo ${MAIL.cost} ouro)`, [['Enviar', () => { net.mailCmd('send', { to: D.to, subj: D.subj, text: D.text, gold: D.gold, items, replyTo: D.replyTo }); this.mailDraft = null; this.mailBox = 'outbox'; this.renderPanel(); }], ['Cancelar', () => {}]]); });
  on('#mclaim', (e) => { e.target.disabled = true; net.mailCmd('claim', { id: open.id }); });
  on('#mdel', () => { net.mailCmd('delete', { id: open.id }); this.mailOpen = null; });
  on('#mreply', () => { this.mailDraft = { to: open.from, subj: ('Re: ' + open.subj).slice(0, 40), text: '', gold: 0, items: [], replyTo: open.id }; this.mailBox = 'compose'; this.renderPanel(); });
};
P.sRank = function (div) {
  const net = this.game.net, R = net.ranks, rt = this.rTab || 'level';
  if ((!R || Date.now() - (this._rAt || 0) > 30000) && !this._rAsk) { this._rAsk = true; this._rAt = Date.now(); net.command('rank', {}); setTimeout(() => (this._rAsk = false), 4000); }
  const names = { level: 'Nível', achievements: 'Conquistas', profession: 'Profissões', bosses: 'Chefes', exploration: 'Exploração', dungeons: 'Masmorras', guilds: 'Guildas' };
  const unit = { level: 'nível', achievements: 'conquistas', profession: 'níveis somados', bosses: 'chefes únicos', exploration: 'locais + descobertas', dungeons: 'masmorras', guilds: 'nível' };
  const list = R?.[rt] || [];
  div.innerHTML = SUBTABS(rt, Object.entries(names), 'rt') + `<div class="box"><p class="muted">Mostra apenas nome do personagem e pontuação (nenhum dado de conta). Atualiza a cada 30 s.</p>${list.map((x, i) => `<div class="near rankrow"><b class="${i < 3 ? 'gold' : ''}">${i + 1}. ${esc(x.name)}</b><small>${x.v} ${unit[rt]}${rt === 'guilds' ? ` · ${x.members} membros` : ''}</small></div>`).join('') || '<p class="muted">Sem dados ainda.</p>'}</div>`;
  this.bindAll(div, '[data-rt]', (el) => { this.rTab = el.dataset.rt; this.renderPanel(); });
};
