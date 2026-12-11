// ui46.js — Porto do barqueiro (Atualização 4.6): zarpar com o próprio barco, viagem rápida,
// comprar barcos prontos e reformar o barco personalizado no estaleiro. Tudo o que custa ouro passa
// por g.eco.run (o servidor confere preço, nível e se você está mesmo no porto).
import { UI } from './interface.js';
import { ISLANDS } from './data.js';
import { BOATS, BOAT_IDS, HULLS, BOAT_PARTS, CUSTOM_PRICE, CUSTOM_DEFAULT, PART_PRICE, parseBoatCfg, cfgString, customCost, boatCfgOf, boatName, hullOf, seatsOf, SKY_ISLAND } from './content/boats.js';
import { boatSVG } from './boat3d.js';
import { escapeHtml as esc } from './utils.js';

const P = UI.prototype;
const SUB = [['meu', 'Meu barco'], ['comprar', 'Comprar barcos'], ['estaleiro', 'Estaleiro']];

P.openPort = function () { this.portTab ||= 'meu'; this.portDraft = null; this.openPanel('port'); };

P.p3_port = function (body) {
  const g = this.game, x = g.x3 || {}, owned = x.boats || [], gold = g.inventory.gold, lvl = g.progression.level;
  const here = g.world.id, sky = here === SKY_ISLAND;
  const cur = boatCfgOf(x);
  const sub = `<div class="subtabs">${SUB.map(([id, n]) => `<button class="stab ${this.portTab === id ? 'on' : ''}" data-pt="${id}">${n}</button>`).join('')}</div>`;
  let html = '';
  if (this.portTab === 'meu') {
    const H = cur ? hullOf(cur) : null;
    html += `<div class="cols"><div class="box port-hero">${cur ? boatSVG(cur, 300) : '<p class="muted">Você ainda não tem barco.</p>'}
      <h3>${cur ? esc(boatName(x)) : 'Sem barco'}</h3>${H ? `<p class="muted">${esc(H.name)} · velocidade ${H.speed} · manobra ${H.turn.toFixed(1)} · <b>${seatsOf(cur)} lugares</b> (você + ${seatsOf(cur) - 1})</p>` : ''}
      <div class="acts"><button class="btn primary" id="pt-sail" ${cur ? '' : 'disabled'}>${sky ? '⛵ Descer até o mar com meu barco' : '⛵ Zarpar com meu barco'}</button>
      <button class="btn" id="pt-fast">🧭 Viagem rápida</button></div>
      <p class="muted small">${cur ? (sky ? 'Você desce pelas correntes de vento e cai no mar, ao lado do Redemoinho.' : 'O seu barco está amarrado ao lado do píer. Suba nele e saia navegando em direção à ilha que quiser: elas aparecem no horizonte, com o nome e a distância. Para desembarcar, pare no anel dourado do cais. Outros jogadores podem subir no seu barco (você escolhe quem: o grupo, todos ou ninguém). No meio do mar gira o Redemoinho — o único caminho para os Picos de Aeris.') : 'Compre um barco na aba "Comprar barcos". A viagem rápida continua disponível.'}</p></div>
      <div class="box"><h3>Seus barcos</h3>${owned.length ? owned.map((id) => {
        const cfg = boatCfgOf(x, id), on = id === x.boat, Hh = hullOf(cfg);
        return `<div class="boatrow ${on ? 'on' : ''}">${boatSVG(cfg, 120)}<div><b>${esc(boatName(x, id))}</b><small>${esc(Hh.name)} · vel. ${Hh.speed} · ${seatsOf(cfg)} lugares</small></div>${on ? '<span class="gold">Em uso</span>' : `<button class="btn small" data-use="${id}">Usar</button>`}</div>`;
      }).join('') : '<p class="muted">Nenhum ainda.</p>'}</div></div>`;
  } else if (this.portTab === 'comprar') {
    const cards = [...BOAT_IDS.map((id) => [id, BOATS[id].name, BOATS[id].cfg, BOATS[id].price, BOATS[id].lvl, BOATS[id].desc]),
      ['custom', 'Barco Personalizado', x.boatCfg || CUSTOM_DEFAULT, CUSTOM_PRICE, 5, 'Começa como um bote. No estaleiro você troca o casco, as cores, a vela, o emblema, a carranca e a bandeira.']];
    html += `<p class="muted">Ouro: <b class="gold">${gold}</b>. O barco fica guardado para sempre — você pode trocar entre os seus a qualquer momento.</p><div class="tcards boats">${cards.map(([id, name, cfg, price, need, desc]) => {
      const H = hullOf(cfg), has = owned.includes(id), lack = lvl < need, poor = gold < price;
      return `<div class="tcard ${has ? 'here' : lack ? 'locked' : ''}">${boatSVG(cfg, 220)}<h3>${esc(name)}</h3><p class="gold">${price} ouro · nível ${need}</p><p class="muted">${esc(desc)}</p><p class="small">${esc(H.name)} · velocidade ${H.speed} · <b>${seatsOf(cfg)} lugares</b></p>
        ${has ? '<p><b>Já é seu</b></p>' : `<button class="btn ${lack || poor ? '' : 'primary'}" data-buy="${id}" ${lack || poor ? 'disabled' : ''}>${lack ? `Requer nível ${need}` : poor ? 'Ouro insuficiente' : 'Comprar'}</button>`}</div>`;
    }).join('')}</div>`;
  } else {
    if (!owned.includes('custom')) html += `<div class="box"><h3>Estaleiro</h3><p>Aqui você monta o seu próprio barco. Compre antes o <b>Barco Personalizado</b> (${CUSTOM_PRICE} de ouro) na aba "Comprar barcos".</p></div>`;
    else {
      const base = x.boatCfg || CUSTOM_DEFAULT; this.portDraft ||= base;
      const d = parseBoatCfg(this.portDraft), cost = customCost(base, this.portDraft), H = HULLS[d.hull], lock = lvl < H.lvl;
      const rows = BOAT_PARTS.map((part, i) => {
        const v = d[part.key], [, nm] = part.list[v];
        const extra = part.key === 'hull' ? ` <small class="muted">vel. ${HULLS[v].speed} · ${HULLS[v].price ? HULLS[v].price + ' ouro' : 'grátis'}${lvl < HULLS[v].lvl ? ` · nível ${HULLS[v].lvl}` : ''}</small>` : '';
        const sw = typeof part.list[v][0] === 'number' ? `<i class="sw" style="background:#${part.list[v][0].toString(16).padStart(6, '0')}"></i>` : '';
        return `<div class="partrow"><span>${esc(part.name)}</span><button class="btn small" data-pp="${i}" data-d="-1">◀</button><b>${sw}${esc(nm)}</b><button class="btn small" data-pp="${i}" data-d="1">▶</button>${extra}</div>`;
      }).join('');
      html += `<div class="cols"><div class="box port-hero">${boatSVG(this.portDraft, 300)}<p class="muted small">Cada cor, emblema, carranca ou bandeira trocada custa ${PART_PRICE} de ouro. O casco custa o preço dele e define a velocidade.</p></div>
        <div class="box"><h3>Estaleiro</h3>${rows}<p>Custo da reforma: <b class="gold">${cost}</b> ouro (você tem ${gold})</p>
        <div class="acts"><button class="btn primary" id="pt-apply" ${cost > gold || lock || this.portDraft === base ? 'disabled' : ''}>${lock ? `${esc(H.name)}: nível ${H.lvl}` : 'Reformar o barco'}</button><button class="btn" id="pt-undo">Desfazer</button></div></div></div>`;
    }
  }
  body.innerHTML = `<p class="muted">Porto de ${esc(ISLANDS[g.world.id]?.name || '')}. Barcos, estaleiro e viagens.</p>${sub}${html}`;
  this.bindAll(body, '[data-pt]', (el) => { this.portTab = el.dataset.pt; this.portDraft = null; this.renderPanel(); g.audio.play('click'); });
  const sail = body.querySelector('#pt-sail'); if (sail) sail.onclick = () => g.setSail();
  const fast = body.querySelector('#pt-fast'); if (fast) fast.onclick = () => this.openTravel();
  this.bindAll(body, '[data-use]', async (el) => { if (g.aboard) { this.toast('Desembarque no cais antes de trocar de barco.', 'red'); return; } await g.eco.run('boatSet', { id: el.dataset.use }, { key: 'boat' }); g.world.showMyBoat?.(); this.renderPanel(); });
  this.bindAll(body, '[data-buy]', async (el) => { el.disabled = true; await g.eco.run('boatBuy', { id: el.dataset.buy }, { key: 'boat' }); this.renderPanel(); });
  this.bindAll(body, '[data-pp]', (el) => {
    const i = +el.dataset.pp, part = BOAT_PARTS[i], d = parseBoatCfg(this.portDraft);
    d[part.key] = (d[part.key] + +el.dataset.d + part.list.length) % part.list.length;
    this.portDraft = cfgString(d); this.renderPanel(); g.audio.play('click');
  });
  const ap = body.querySelector('#pt-apply'); if (ap) ap.onclick = async () => { ap.disabled = true; const r = await g.eco.run('boatCustom', { cfg: this.portDraft }, { key: 'boat' }); if (r.ok) this.portDraft = null; this.renderPanel(); };
  const un = body.querySelector('#pt-undo'); if (un) un.onclick = () => { this.portDraft = null; this.renderPanel(); };
};

// ---------------------------------------------------------------- 4.14: barco no alto da tela
// Capitão: o barco, os lugares e quem pode subir (o grupo, todos ou ninguém). Passageiro: de quem é o barco e "Descer".
const MODES = [['grupo', 'Grupo'], ['todos', 'Todos'], ['fechado', 'Ninguém']];
P.updateBoatHud = function () {
  const g = this.game, net = g.net;
  let el = document.getElementById('boat-hud');
  if (!el) { el = document.createElement('div'); el.id = 'boat-hud'; el.className = 'hidden'; document.getElementById('hud')?.appendChild(el); el.addEventListener('click', (e) => this.onBoatHud(e)); }
  let html = '';
  if (g.riding) html = `⛵ No barco de <b>${esc(g.riding.name)}</b> <button class="btn small" data-bh="leave">Descer do barco</button>`;
  else if (g.aboard && g.running) {
    const cfg = boatCfgOf(g.x3), seats = cfg ? seatsOf(cfg) : 1;
    const crew = net?.playing ? [...net.remotes.values()].filter((r) => r.ride?.cap === net.myId).map((r) => r.name) : [];
    const mode = MODES.find((m) => m[0] === (g.settings.boardMode || 'grupo')) || MODES[0];
    html = `⛵ <b>${esc(boatName(g.x3))}</b> · ${1 + crew.length}/${seats} a bordo${crew.length ? ` <small>(${crew.map(esc).join(', ')})</small>` : ''}` +
      (net?.playing && seats > 1 ? ` <button class="btn small" data-bh="mode" title="Quem pode subir no seu barco">Quem sobe: ${mode[1]}</button>` : '');
  }
  if (html !== this._boatHud) { this._boatHud = html; el.innerHTML = html; }
  el.classList.toggle('hidden', !html);
};
P.onBoatHud = function (e) {
  const b = e.target.closest('[data-bh]'); if (!b) return;
  const g = this.game;
  if (b.dataset.bh === 'leave') { if (!g.net.rideCmd('leave')) { g.riding = null; this.updateBoatHud(); } }
  if (b.dataset.bh === 'mode') {
    const i = MODES.findIndex((m) => m[0] === (g.settings.boardMode || 'grupo')), next = MODES[(i + 1) % MODES.length][0];
    g.settings.boardMode = next; g.save.saveSettings?.(); g.net.rideCmd('mode', { mode: next });
    this.toast(next === 'grupo' ? 'Só quem é do seu grupo pode subir no seu barco.' : next === 'todos' ? 'Qualquer jogador pode subir no seu barco (quando ele estiver parado).' : 'Ninguém pode subir no seu barco.');
    this.updateBoatHud();
  }
  g.audio.play('click');
};
