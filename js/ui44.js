// ui44.js — janelas da Atualização 4.4 (Nexus dos Heróis), instaladas sobre a interface existente.
// Provação dos Ecos personalizada, Coliseu dos Ecos, troca de Emblemas, mural de grupos e gestos.
// Toda ação que muda o personagem passa por g.eco.run (servidor online / regras locais offline);
// o servidor valida de novo tudo o que chega daqui (configuração da Provação, trocas, desafios).
import { UI } from './interface.js';
import { ITEMS, ENEMY_TYPES, DUNGEONS, TRIAL_THEMES, TRIAL_MODS, TRIAL_TIERS, trialLevel, sanitizeTrial, trialReward, trialEmblems, EXCHANGE, EMOTES, LFG_ACTS, LFG } from './data.js';
import { escapeHtml as esc } from './utils.js';

const P = UI.prototype;
const $ = (s) => document.querySelector(s);
const EMOJI = (e) => (EMOTES[e] || '').split(' ')[0];

// ------------------------------------------------------------------ janela genérica
P.win44 = function (title, html, onBind) {
  let w = $('#w44');
  if (!w) {
    w = document.createElement('div'); w.id = 'w44'; w.className = 'hidden';
    w.innerHTML = '<div class="w44box"><div class="w44head"><h3></h3><button class="btn small w44x" aria-label="Fechar">✕</button></div><div class="w44body"></div></div>';
    document.body.appendChild(w);
    w.querySelector('.w44x').onclick = () => this.close44();
    w.addEventListener('pointerdown', (e) => { if (e.target === w) this.close44(); });
    w.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.close44(); });
  }
  this.closeDialog?.();
  w.classList.remove('hidden');
  w.querySelector('h3').textContent = title;
  const body = w.querySelector('.w44body'); body.innerHTML = html;
  for (const i of body.querySelectorAll('input')) i.onkeydown = (e) => e.stopPropagation();
  for (const b of body.querySelectorAll('button')) b.addEventListener('click', () => this.game.audio?.play('click'));
  onBind?.(body);
  this.open44 = title;
  this.game.input?.reset?.();
};
P.close44 = function () { $('#w44')?.classList.add('hidden'); this.open44 = null; this.game.input?.reset?.(); };
const isOpen = (ui, title) => ui.open44 === title && !$('#w44')?.classList.contains('hidden');

// ------------------------------------------------------------------ Provação dos Ecos (masmorra personalizada)
P.openTrial = function () {
  const g = this.game, dg = DUNGEONS.dg_provacao;
  const cfg = (this.trialDraft ||= sanitizeTrial(g.trialCfg || {}));
  const lvl = g.progression.level, mul = trialReward(cfg);
  const chip = (on, attr, val, label, extra = '') => `<button class="chip ${on ? 'on' : ''}" data-${attr}="${val}" ${extra}>${label}</button>`;
  const html = `
    <p class="w44p">Escolha o tema, a dificuldade e as regras extras. Quanto mais difícil, melhor a recompensa do baú final.</p>
    <h4>Tema</h4><div class="w44row">${Object.entries(TRIAL_THEMES).map(([id, t]) => chip(cfg.theme === id, 'th', id, esc(t.name))).join('')}</div>
    <h4>Dificuldade</h4><div class="w44row">${TRIAL_TIERS.map((t) => chip(cfg.tier === t, 'ti', t, `${'★'.repeat(t)} <small>nv ${trialLevel(t)}</small>`)).join('')}</div>
    <h4>Regras extras</h4><div class="w44list">${Object.entries(TRIAL_MODS).map(([id, m]) => `<label class="w44mod ${cfg.mods.includes(id) ? 'on' : ''}"><input type="checkbox" data-mod="${id}" ${cfg.mods.includes(id) ? 'checked' : ''}><b>${esc(m.name)}</b><span>${esc(m.desc)}</span><i>+${Math.round(m.reward * 100)}%</i></label>`).join('')}</div>
    <div class="w44sum">Recompensa: <b>×${mul.toFixed(2)}</b> ouro e materiais · <b>${trialEmblems(cfg)}</b> Emblemas do Herói no baú do Guardião</div>
    ${lvl < dg.minLevel ? `<p class="w44warn">Requer nível ${dg.minLevel} (você está no ${lvl}).</p>` : ''}
    ${g.net?.party ? '<p class="w44p">Em grupo, todos entram na mesma Provação: vale a configuração de quem abrir a instância primeiro.</p>' : ''}
    <div class="w44row end"><button class="btn primary" id="t44go" ${lvl < dg.minLevel ? 'disabled' : ''}>Entrar na Provação</button></div>`;
  this.win44('Provação dos Ecos', html, (b) => {
    for (const x of b.querySelectorAll('[data-th]')) x.onclick = () => { cfg.theme = x.dataset.th; this.openTrial(); };
    for (const x of b.querySelectorAll('[data-ti]')) x.onclick = () => { cfg.tier = +x.dataset.ti; this.openTrial(); };
    for (const x of b.querySelectorAll('[data-mod]')) x.onchange = () => { const s = new Set(cfg.mods); x.checked ? s.add(x.dataset.mod) : s.delete(x.dataset.mod); this.trialDraft = sanitizeTrial({ ...cfg, mods: [...s] }); this.openTrial(); };
    b.querySelector('#t44go').onclick = () => { g.trialCfg = sanitizeTrial(cfg); this.close44(); g.enterDungeon('dg_provacao'); };
  });
};

// ------------------------------------------------------------------ Coliseu dos Ecos
P.openColiseum = function () {
  const g = this.game, selos = g.inventory.count('selo_desafio');
  const champs = Object.entries(ENEMY_TYPES).filter(([, d]) => d.challenge);
  const busy = g.enemies.list.some((e) => e.alive && ENEMY_TYPES[e.type]?.challenge);
  const html = `
    <p class="w44p">Gaste um <b>Selo de Desafio</b> para invocar um campeão nível 80 no centro da arena. Ele fica 12 minutos: chame seu grupo!</p>
    <div class="w44sum">Seus Selos: <b>${selos}</b> · troque Emblemas do Herói por Selos com Brom, o Intendente.</div>
    ${busy ? '<p class="w44warn">Já existe um campeão na arena. Espere a luta terminar.</p>' : ''}
    <div class="w44list">${champs.map(([id, d]) => `<div class="w44item"><b>${esc(d.name)}</b><span>${d.move === 'kite' ? 'Ataca de longe' : 'Corpo a corpo'} · ${Math.round(d.hp / 1000)} mil de vida</span><button class="btn small" data-ch="${id}" ${!selos || busy ? 'disabled' : ''}>Desafiar</button></div>`).join('')}</div>`;
  this.win44('Coliseu dos Ecos', html, (b) => {
    for (const x of b.querySelectorAll('[data-ch]')) x.onclick = async () => {
      x.disabled = true;
      const r = await g.eco.run('challenge', { id: x.dataset.ch }, { key: 'challenge' });
      if (r?.ok) this.close44(); else if (isOpen(this, 'Coliseu dos Ecos')) this.openColiseum();
    };
  });
};

// ------------------------------------------------------------------ troca de Emblemas do Herói
P.openExchange = function () {
  const g = this.game, have = g.inventory.count('emblema_heroi');
  const html = `
    <p class="w44p">Emblemas do Herói vêm do Coliseu, das Provações e dos chefes de evento da Fenda.</p>
    <div class="w44sum">Seus Emblemas: <b>${have}</b></div>
    <div class="w44list">${Object.entries(EXCHANGE).map(([id, x]) => { const it = ITEMS[x.item]; if (!it) return ''; return `<div class="w44item"><b>${esc(it.name)}${x.n > 1 ? ' ×' + x.n : ''}</b><span>${esc(it.desc || '')}</span><button class="btn small" data-x="${id}" ${have < x.cost ? 'disabled' : ''}>${x.cost} 🏅</button></div>`; }).join('')}</div>`;
  this.win44('Troca de Emblemas', html, (b) => {
    for (const x of b.querySelectorAll('[data-x]')) x.onclick = async () => {
      x.disabled = true;
      await g.eco.run('exchange', { id: x.dataset.x }, { key: 'exchange' });
      if (isOpen(this, 'Troca de Emblemas')) this.openExchange();
    };
  });
};

// ------------------------------------------------------------------ mural de grupos (online)
P.openLfg = function () {
  const g = this.game, net = g.net;
  if (!net?.playing) { this.toast('O mural de grupos funciona no modo online.', 'red'); return; }
  if (!isOpen(this, 'Mural de Grupos')) net.lfgCmd('list');
  this.lfgAct ||= 'coliseu';
  const list = net.lfg || [];
  const html = `
    <p class="w44p">Procure companheiros para o Coliseu, as Provações ou os chefes da Fenda. Os anúncios somem depois de 15 minutos.</p>
    <div class="w44row">${Object.entries(LFG_ACTS).map(([id, n]) => `<button class="chip ${this.lfgAct === id ? 'on' : ''}" data-act="${id}">${esc(n)}</button>`).join('')}</div>
    <div class="w44row"><input id="lfg44" maxlength="${LFG.maxText}" placeholder="Ex.: preciso de curandeiro, nível 75+" value="${esc(this.lfgText || '')}"><button class="btn small primary" id="lfg44p">Publicar</button></div>
    <div class="w44list">${list.length ? list.map((x) => `<div class="w44item ${x.mine ? 'mine' : ''}"><b>${esc(x.name)} <small>nv ${x.lvl}</small></b><span>${esc(LFG_ACTS[x.act] || '')}${x.text ? ' — ' + esc(x.text) : ''}</span>${x.mine ? '<button class="btn small" id="lfg44d">Remover</button>' : `<small>${Math.max(1, Math.round(x.age / 60))} min</small>`}</div>`).join('') : '<p class="w44p">Nenhum anúncio agora. Seja o primeiro!</p>'}</div>
    <div class="w44row end"><button class="btn small" id="lfg44r">Atualizar</button></div>`;
  this.win44('Mural de Grupos', html, (b) => {
    const inp = b.querySelector('#lfg44'); inp.oninput = () => { this.lfgText = inp.value; };
    for (const x of b.querySelectorAll('[data-act]')) x.onclick = () => { this.lfgAct = x.dataset.act; this.openLfg(); };
    b.querySelector('#lfg44p').onclick = () => net.lfgCmd('post', { act: this.lfgAct, text: inp.value });
    b.querySelector('#lfg44r').onclick = () => net.lfgCmd('list');
    const d = b.querySelector('#lfg44d'); if (d) d.onclick = () => net.lfgCmd('del');
  });
};
P.lfgChanged = function () { if (isOpen(this, 'Mural de Grupos')) this.openLfg(); };

// ------------------------------------------------------------------ gestos
P.openEmotes = function () {
  const g = this.game;
  const html = `<p class="w44p">Os jogadores perto de você veem o gesto.</p>
    <div class="w44grid">${Object.entries(EMOTES).map(([id, n]) => `<button class="btn" data-em="${id}">${esc(n)}</button>`).join('')}</div>`;
  this.win44('Gestos', html, (b) => {
    for (const x of b.querySelectorAll('[data-em]')) x.onclick = () => {
      const now = performance.now(); if (now - (this.emoteAt || 0) < 2000) return; this.emoteAt = now;
      this.close44(); this.showEmote(g.player, x.dataset.em); g.net?.sendEmote(x.dataset.em);
    };
  });
};
P.showEmote = function (who, e) {
  const s = EMOTES[e]; if (!s || !who?.pos) return;
  this.game.effects.text(who.pos.clone().setY(who.pos.y + 0.8), EMOJI(e), 'emote big');
  if (who.playAnim) try { who.playAnim(e === 'danca' || e === 'comemorar' ? 'jump' : 'wave'); } catch {}
};
