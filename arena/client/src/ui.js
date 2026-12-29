// Interface: telas (menu, escolha, pausa, placar, fim) e o painel da partida.
import { fullButton, syncFull } from './fullscreen.js'; import { quality } from './net/options.js'; import * as THREE from '../lib/three.module.min.js'; import { CONFIG, FLAG, BTN } from '../../shared/config.js'; import { CHARACTERS, displayName } from '../../shared/characters/index.js'; import { MODES, MODE_IDS } from '../../shared/modes/index.js'; import { trainingForm } from './modes/training.js'; import { clockText } from './modes/parts.js'; import { icon } from './icons.js'; import { ui as snd } from './audio.js'; import { $, el, esc, portrait, KEYS, cards, markCard, kit, copy } from './dom.js'; import { crosshair } from './cosmetics/index.js'; import { settingsForm } from './settings-form.js'; import { toast } from './toast.js'; import { screen as artScreen, fill } from './loading.js'; import { HONOR, nextWin } from '../../shared/honor.js';
const v3 = new THREE.Vector3(), fmt = n => n >= 10 ? Math.ceil(n) : n.toFixed(1);
/** Endereço que abre o jogo já com a sala preenchida. */
export const inviteLink = code => { const u = new URL(location.href); u.searchParams.set('sala', code); u.hash = ''; return u.href; };
export const copyInvite = async code => await copy(inviteLink(code)) ? toast('Convite copiado. Mande para quem vai jogar com você.', { kind: 'good' }) : toast(`Não consegui copiar. O código da sala é ${code}.`, { time: 8000 });

/** Quem já está na partida rápida. q vem do servidor: [pessoas, segundos até os bots completarem]. */
export function gathered([people, wait], roster) {
  const bots = [...roster.values()].filter(p => p.bot).length, all = CONFIG.teamSize * 2, n = `${people} ${people === 1 ? 'jogador' : 'jogadores'}`; if (people >= all) return `${all} jogadores`;
  return bots ? `${n} e ${bots} ${bots === 1 ? 'bot' : 'bots'}` : `${people} de ${all} jogadores, bots completam em ${wait} s`;
}
// -------------------------------------------------------------------- telas
export class Screens {
  constructor(root, app) { this.root = root; this.app = app; this.cur = null; this.name = ''; }
  open(name, node) { this.cur?.remove(); this.cur = node; this.name = name; this.root.dataset.screen = name; if (node) { this.root.append(node); syncFull(node); node.querySelectorAll('button').forEach(b => b.addEventListener('click', () => snd('click'))); } }
  close() { this.open('', null); }
  /** Escolha de personagem dentro da partida. */
  heroes(sel, info) {
    const a = this.app, n = el(`<section class="screen heroes"><header data-pad="t"><h2>Escolha seu personagem</h2><p class="sub">${info.code ? `Sala <b>${esc(info.code)}</b> <button class="link" data-inv>Copiar convite</button> ` : ''}<span class="count"></span></p></header><aside class="kit" data-pad="r"></aside><footer data-pad="b">${cards(sel, h => a.closet.look(h), info.all ? undefined : h => a.closet.can(h), true)}<button class="btn main go">Confirmar</button></footer></section>`);
    const pick = (id, tell) => { this.sel = id; markCard(n, id); n.style.setProperty('--c', CHARACTERS[id].colors.main); $('.kit', n).innerHTML = kit(id, a.input.touch); a.showroom.show(id).catch(() => {}); if (tell) { snd('select'); info.onPick?.(id); } };
    n.addEventListener('click', e => { const h = e.target.closest('[data-h]'), d = e.target.closest('[data-d]'); if (h && !h.disabled) pick(h.dataset.h, true); if (d) a.showroom.demo(+d.dataset.d); if (e.target.closest('[data-inv]')) copyInvite(info.code); if (e.target.closest('.go')) info.onDone?.(this.sel); }); this.open('heroes', n); pick(sel, false);
  }
  countdown(t, who) { const c = this.name === 'heroes' && $('.count', this.cur); if (c) { const s = t > 0 ? `${who ? `${who}. A` : 'a'} partida começa em ${Math.ceil(t)} s` : ''; if (c.textContent !== s) c.textContent = s; } }
  settings(back) {
    const n = el('<section class="screen modal"><div class="box"><h2>Configurações</h2><button class="btn main">Pronto</button></div></section>'); $('h2', n).after(settingsForm(this.app, () => this.app.editControls(() => this.settings(back)))); $('.box>.btn', n).onclick = back; this.open('settings', n);
  }
  /** iPhone: o Safari não deixa páginas ligarem a tela cheia; pelo ícone o jogo já abre assim. */
  shortcut(back) {
    const n = el('<section class="screen modal"><div class="box"><h2>Tela cheia no iPhone</h2><p>No iPhone, o navegador não deixa um jogo ligar a tela cheia. Abrindo pelo ícone, ele ocupa a tela toda:</p><ol class="steps"><li>No Safari, toque em <b>Compartilhar</b>, o quadrado com a seta para cima.</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Abra o Arena pelo ícone novo.</li></ol><p>O ícone pode começar com uma conta nova. Se for o caso, a conta de agora continua aqui no navegador.</p><button class="btn main">Entendi</button></div></section>'); $('.btn', n).onclick = back; this.open('shortcut', n);
  }
  /** mode: explica só o modo da partida; sem ele, apresenta todos. */
  help(back, mode) {
    const t = this.app.input.touch, n = el(`<section class="screen modal"><div class="box wide"><h2>Como jogar</h2>${mode ? `<h3>${esc(mode.name)}</h3><p>${esc(mode.help)}</p>` : `<dl class="about">${MODE_IDS.map(id => `<div><dt>${esc(MODES[id].name)}</dt><dd>${esc(MODES[id].desc)}</dd></div>`).join('')}</dl>`}${t ? '<p>Arraste o lado esquerdo da tela para andar e o direito para mirar. Segurar o botão de ataque e arrastar também mira.</p><p>Quando a mira passa perto de um inimigo, ela trava nele e o ataque básico dispara sozinho. Para soltar, continue arrastando para o lado. A trava, a força dela e o disparo mudam nas configurações.</p>' : `<dl class="keys">${[['WASD', 'andar'], ['Mouse', 'mirar'], ['Clique', 'ataque básico'], ['Espaço', 'pular'], ['Shift', 'movimento especial'], ['E', 'habilidade'], ['F ou botão direito', 'habilidade'], ['Q', 'suprema, quando chegar a 100%'], ['H', 'trocar de personagem'], ['G', 'gesto'], ['Tab', 'placar'], ['Esc', 'pausa']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`}<p>As cruzes verdes recuperam vida. As plataformas azuis lançam você para a galeria alta.</p><button class="btn main">Entendi</button></div></section>`); $('.btn', n).onclick = back; this.open('help', n);
  }
  pause(info) { const n = el(`<section class="screen modal"><div class="box"><div class="bhead"><h2>${info.train ? 'Treinamento' : 'Pausa'}</h2>${fullButton()}</div>${info.code ? `<p class="room">Sala <b class="code">${esc(info.code)}</b> <button class="link" data-p="invite">Copiar convite</button></p>` : ''}<div class="stack two"><button class="btn main" data-p="resume">Continuar</button><button class="btn" data-p="hero">Trocar personagem</button><button class="btn" data-p="settings">Configurações</button><button class="btn" data-p="help">Como jogar</button><button class="btn danger" data-p="leave">${info.train ? 'Sair do treino' : 'Sair da partida'}</button></div></div></section>`); n.addEventListener('click', e => { const k = e.target.closest('[data-p]')?.dataset.p; if (!k) return; const b = e.target.closest('button'); if (k === 'leave' && info.cost && !b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = info.cost; return; } info[k](); }); if (info.train) $('.stack', n).before(trainingForm(info.train)); this.open('pause', n); }
  
/** Tela de espera. cancel: função chamada pelo botão de desistir. */
  loading(t, cancel) { const n = artScreen(t); if (cancel) { const b = el('<button class="btn">Cancelar</button>'); b.onclick = cancel; $('.lbox', n).append(b); } this.open('loading', n); this.step(0.1); }
  /** Avança a barra da tela de carregamento; title troca o texto. */
  step(k, title) { if (this.name !== 'loading') return; fill(this.cur, k); if (title) $('h2', this.cur).textContent = title; }
}

// -------------------------------------------------------------------- painel da partida
export class Hud {
  constructor(root, app) {
    this.app = app; this.input = app.input; this.root = el(`<div id="hud" hidden>
      <div id="top"><div class="sc ally"><b>0</b><i><u></u></i></div><div id="mid"><time></time><div class="pips"></div></div><div class="sc enemy"><i><u></u></i><b>0</b></div><div id="track" hidden><u></u><s></s></div><div id="objtxt"></div></div>
      ${crosshair().replace('<div', '<div id="cross"').replace('</div>', '<b></b></div>')}<div id="hitm"></div><div id="dirs"></div><div id="nums"></div><div id="plates"></div><div id="marks"></div>
      <div id="feed" aria-live="off"></div><div id="ban" role="status"></div><div id="ultc"></div>
      <div id="life"><img alt=""><div><b><span>0</span><small></small></b><div class="bar"><u class="g"></u><u class="h"></u><u class="s"></u></div></div></div>
      <div id="abil">${[0, 1, 2, 3].map(i => `<div class="ab${i === 3 ? ' ult' : ''}" data-i="${i}"><div class="ic"></div><svg class="sw" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" pathLength="100"/></svg><b></b><kbd>${KEYS[i]}</kbd></div>`).join('')}</div>
      <div id="stat"></div><div id="vig"></div><div id="resp" hidden><h2>Eliminado</h2><p>Você volta em <b></b></p><button class="btn">Trocar personagem</button></div><div id="score" hidden></div><div id="net"></div>
      <div id="drop" role="status" hidden><b>Reconectando</b><p>Seu lugar está guardado. Um bot joga por você enquanto isso.</p></div><div id="click" hidden>Clique para jogar</div>
      <div id="touch"><div id="move"></div><div id="look"></div><div id="stick"><i></i></div><button id="tmenu" aria-label="Pausa">☰</button><button id="ttab" aria-label="Placar">≣</button><button id="tgest" aria-label="Gesto">${icon('gesture')}</button>
        <button class="tb fire" data-btn="${BTN.PRIMARY}"></button><button class="tb jump" data-btn="${BTN.JUMP}">${icon('jump')}</button>${[BTN.A1, BTN.A2, BTN.A3, BTN.A4].map((b, i) => `<button class="tb t${i}${i === 3 ? ' ult' : ''}" data-btn="${b}"><div class="ic"></div><svg class="sw" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" pathLength="100"/></svg><b></b></button>`).join('')}</div></div>`);
    root.append(this.root); this.q = s => $(s, this.root); this.plates = new Map(); this.hero = null; this.numbers = []; this.marks = []; this.wasUlt = false; if (this.input.touch) { this.root.classList.add('touch'); this.input.bindTouch(this.root); }
    this.q('#tmenu').onclick = () => app.pause(); this.q('#ttab').onclick = () => { const s = this.q('#score'); s.hidden = !s.hidden; if (!s.hidden) this.drawScore(); }; this.q('#tgest').onclick = () => app.gesture(); this.q('#resp button').onclick = () => app.changeHero();
    this.slots = [...this.root.querySelectorAll('.ab')].map((n, i) => [n, this.q('.t' + i)]);
  }
  show(v) { this.root.hidden = !v; this.q('#drop').hidden = true; } welcome(m) { this.code = m.code; this.gain = null; this.ranked = this.app.offline ? !!MODES[m.mode]?.online : !!m.open; this.mode = MODES[m.mode] || MODES.altar; this.root.dataset.mode = this.mode.id; for (const p of this.plates.values()) p.n.remove(); this.plates.clear(); this.q('#feed').textContent = ''; this.q('#score').hidden = true; this.hero = null; }
  setHero(id) { this.hero = id; const d = CHARACTERS[id]; this.root.style.setProperty('--c', d.colors.main); this.root.style.setProperty('--c2', d.colors.alt); this.q('#life img').src = portrait(id, this.app.closet.look(id).skin); this.q('.fire').innerHTML = icon(d.primary.icon); this.slots.forEach((s, i) => s.forEach(n => { $('.ic', n).innerHTML = icon(d.abilities[i].icon); n.title = d.abilities[i].name; })); this.q('#cross').classList.toggle('melee', d.primary.behavior === 'melee'); this.q('#cross').dataset.aim = this.app.closet.look(id).aim || ''; this.wasUlt = false; }
  snapshot(s, g) {
    this.s = s; this.g = g; const who = this.who = s.q ? gathered(s.q, g.roster) : ''; this.top(s, g);
    if (s.ph === 'select') this.gain = null; this.app.screens.countdown(s.ph === 'select' && this.mode.online ? s.pt : 0, who); if (s.r && !this.q('#score').hidden) this.drawScore();
    const hero = g.heroOf(g.id); if (hero !== this.hero && g.roster.size) this.setHero(hero); const p = s.map.get(g.id), me = s.me; if (!p || !me) return; const d = CHARACTERS[hero], hp = p[9], sh = p[10];
    this.q('#life span').textContent = hp; this.q('#life small').textContent = `/${d.health}${sh ? ` +${sh}` : ''}`; const tot = Math.max(d.health, hp + sh); this.q('.bar .h').style.transform = this.q('.bar .g').style.transform = `scaleX(${hp / tot})`; const sb = this.q('.bar .s'); sb.style.left = hp / tot * 100 + '%'; sb.style.width = sh / tot * 100 + '%'; this.q('#life').classList.toggle('low', hp < d.health * 0.3); this.q('#vig').style.opacity = p[11] & FLAG.DEAD ? 0 : Math.max(0, 1 - hp / d.health / 0.4) * 0.8;
    this.slots.forEach((n, i) => { const ab = d.abilities[i], c = ab.ultimate ? 0 : me.cd[i], full = ab.ultimate ? p[12] >= 100 : c <= 0; for (const x of n) { x.classList.toggle('ready', full); $('circle', x).style.strokeDashoffset = ab.ultimate ? 100 - p[12] : c / ab.cooldown * 100; $('b', x).textContent = ab.ultimate ? (full ? '' : p[12] + '%') : c > 0 ? fmt(c) : ''; } });
    const u = p[12] >= 100; if (u && !this.wasUlt) snd('ult'); this.wasUlt = u; const st = []; if (me.stun > 0) st.push('Atordoado'); else if (p[11] & FLAG.ROOT) st.push('Preso'); if (p[11] & FLAG.SLOW) st.push('Lento'); if (p[11] & FLAG.EMPOWER) st.push(`${me.prize || d.abilities[3].name} ${Math.ceil(me.emp)}`); if (p[11] & FLAG.INVULN && !(p[11] & FLAG.HIDDEN)) st.push('Protegido na base'); if (p[11] & FLAG.MUTE) st.push('Silenciado'); if (p[11] & FLAG.CLOAK) st.push('Camuflado'); if (p[11] & FLAG.BRACE) st.push('Couraça'); if (p[11] & FLAG.BOOST) st.push('Acelerado'); for (const [f, n] of [['FRAIL', 'Frágil'], ['WEAK', 'Enfraquecido'], ['POISON', 'Envenenado'], ['SHELTER', 'Amparado'], ['MIRROR', 'Espelho'], ['SOAR', 'Flutuando']]) if (p[11] & FLAG[f]) st.push(n); if (me.st.rT > 0) st.push(`${/^(double|chain)$/.test(d.abilities[0].behavior) ? 'De novo!' : 'Retorno'} ${Math.ceil(me.st.rT)}`); this.root.classList.toggle('mute', !!(p[11] & FLAG.MUTE)); this.q('#stat').textContent = me.dead > 0 ? '' : st.join(' · ');
    const dead = me.dead > 0; this.q('#resp').hidden = !dead || s.ph === 'ended'; if (dead) { this.q('#resp b').textContent = Math.ceil(me.dead) + ' s'; this.q('#resp button').textContent = me.nh ? `Voltará como ${displayName(me.nh)}` : 'Trocar personagem'; }
  }
  /** Conexão, duas vezes por segundo: a cor diz se está boa; o resto só para quem ligou nas configurações. */
  link(g, dt) {
    if ((this.linkT = (this.linkT || 0) - dt) > 0) return; const s = g.session, n = this.q('#net'), now = performance.now(); if (s.local) { n.textContent = ''; return; }
    const spent = now - (this.linkAt || now), kb = spent ? (s.bytes - this.linkB) / spent * 1000 / 1024 : 0, C = g.clock, j = C.jitter * 1000, quiet = now / 1000 - g.heard, q = quality(s.rtt, j, quiet); this.linkT = 0.5; this.linkAt = now; this.linkB = s.bytes; n.dataset.q = q;
    n.textContent = `${Math.round(s.rtt)} ms${q > 1 ? this.app.screen.fps < 20 && quiet < 0.7 ? ' · aparelho lento' : ' · conexão instável' : ''}${this.app.settings.net.show ? `\noscilação ${Math.round(j)} ms\natraso ${Math.round(C.delay * 1000)} ms\n${kb.toFixed(0)} KB/s` : ''}`;
  }
  /** Placar, relógio, objetivos e percurso. O que mostrar vem da vista do modo (modes/). */
  top(s, g) {
    const T = g.team, o = s.o, V = g.view, pc = this.mode.id === 'escort' ? '%' : ''; [['ally', o.s[T]], ['enemy', o.s[1 - T]]].forEach(([k, v]) => { this.q(`.sc.${k} b`).textContent = Math.floor(v) + pc; this.q(`.sc.${k} u`).style.transform = `scaleX(${Math.min(1, v / o.g)})`; });
    const c = V.clock?.(o), t = this.q('#mid time'); t.hidden = c === null || c === undefined; if (!t.hidden) { t.textContent = clockText(c); t.classList.toggle('hot', c < 30); }
    const P = V.pips?.(o) || [], box = this.q('.pips'); if (box.children.length !== P.length) box.innerHTML = P.map(() => '<i><span></span><em></em></i>').join(''); P.forEach((p, i) => { const n = box.children[i]; n.className = p.cls + (p.hot ? ' hot' : ''); n.style.setProperty('--k', p.k); n.style.setProperty('--kc', p.kc); $('em', n).textContent = p.t; });
    const w = V.track?.(o), W = this.q('#track'); W.hidden = !w; if (w) { W.className = w.cls; $('u', W).style.transform = `scaleX(${w.k})`; if (W.children.length !== w.stops.length + 2) W.append(...w.stops.map(k => { const n = el('<i></i>'); n.style.left = k * 100 + '%'; return n; })); W.querySelectorAll('i').forEach((n, i) => n.classList.toggle('on', w.k >= w.stops[i] - 0.002)); const m = $('s', W); m.hidden = w.mark === null; m.style.left = (w.mark || 0) * 100 + '%'; }
    this.q('#objtxt').textContent = s.ph === 'select' ? this.mode.online ? this.who ? / e | jogadores$/.test(this.who) && s.pt > 0 ? `${this.who}, começa em ${Math.ceil(s.pt)} s` : this.who : 'Preparação' : '' : V.text(o);
  }
  /** Marcadores dos objetivos, presos à borda quando estão fora da tela. */
  mark(g) {
    const L = g.view.marks?.(this.s.o) || [], box = this.q('#marks'); while (this.marks.length < L.length) { const n = el('<div class="mark"><span></span><b></b><em></em></div>'); box.append(n); this.marks.push(n); } while (this.marks.length > L.length) this.marks.pop().remove();
    L.forEach((k, i) => {
      const M = this.marks[i], s = this.project(k.p, k.up, g), beh = s.z > 1; let { x, y } = s; if (beh) { x = innerWidth - x; y = innerHeight * 0.8; } x = Math.max(40, Math.min(innerWidth - 40, x)); y = Math.max(this.topH ||= 130, Math.min(innerHeight - 120, y)); const D = Math.hypot(k.p.x - g.st.x, k.p.z - g.st.z);
      M.style.transform = `translate(${x | 0}px,${y | 0}px)`; M.className = 'mark ' + k.cls; M.style.opacity = D < k.near && Math.abs(k.p.y - g.st.y) < 3 ? 0 : 0.95; $('b', M).textContent = k.t || ''; $('em', M).textContent = `${k.word ? k.word + ' ' : ''}${Math.round(D)} m`;
    });
  }
  project(p, y, g) { v3.set(p.x, p.y + y, p.z).project(g.camera); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight, z: v3.z }; }
  frame(g, dt) {
    if (this.root.hidden) return; const now = performance.now();
    for (const [id, v] of g.views) {
      if (id === g.id) continue; let p = this.plates.get(id); const r = g.roster.get(id); if (!r || !v.data) continue; if (!p) { const n = el('<div class="plate"><span></span><div class="bar"><u></u><s></s></div><i></i></div>'); this.q('#plates').append(n); p = { n, nm: $('span', n), b: $('u', n), sh: $('s', n), m: $('i', n), seen: 0 }; this.plates.set(id, p); }
      const ally = r.team === g.team, d = v.data, q = v.pos(), dead = d[11] & FLAG.DEAD, D = Math.hypot(q.x - g.st.x, q.z - g.st.z); if (!dead && !ally && (p.chk = (p.chk || 0) - dt) <= 0) { p.chk = 0.15; p.vis = g.canSee(q); } const s = this.project(q, 2.15, g), on = !dead && s.z < 1 && (ally || p.vis && D < 45) && !(d[11] & (FLAG.HIDDEN | FLAG.CLOAK) && !ally);
      p.n.style.display = on ? '' : 'none'; if (!on) continue; const k = Math.max(0.62, Math.min(1, 14 / (D + 4))); p.n.style.transform = `translate(${s.x | 0}px,${s.y | 0}px) translate(-50%,-100%) scale(${k})`; p.n.className = 'plate ' + (ally ? 'ally' : 'enemy'); if (p.t !== r.name) p.nm.textContent = p.t = r.name; const mx = CHARACTERS[r.hero].health, tot = Math.max(mx, d[9] + d[10]); p.b.style.transform = `scaleX(${d[9] / tot})`; p.sh.style.left = d[9] / tot * 100 + '%'; p.sh.style.width = d[10] / tot * 100 + '%';  p.nm.style.display = ally || D < 20 ? "" : "none"; const m = ally ? 0 : d[13]; if (p.mk !== m) { p.mk = m; p.m.textContent = '◆'.repeat(m); }
    }
    for (const [id, p] of this.plates) if (!g.views.has(id)) { p.n.remove(); this.plates.delete(id); }
    this.mark(g);
    for (const n of this.numbers) { n.t += dt; const q = this.project(n.p, 1.6 + n.t * 1.3, g); n.n.style.transform = `translate(${q.x + n.dx | 0}px,${q.y | 0}px) scale(${n.t < 0.1 ? 1.5 - n.t * 5 : 1})`; n.n.style.opacity = q.z > 1 ? 0 : Math.min(1, (0.8 - n.t) * 4); if (n.t > 0.8) n.n.remove(); } this.numbers = this.numbers.filter(n => n.t <= 0.8);
    this.q('#hitm').style.opacity = Math.max(0, 1 - (now - (this.hitT || 0)) / 170); if (this.dir) for (const d of this.dir) { d.t -= dt; const a = d.a - g.input.yaw; d.n.style.transform = `rotate(${-a}rad)`; d.n.style.opacity = Math.max(0, d.t); if (d.t <= 0) d.n.remove(); } this.dir = (this.dir || []).filter(d => d.t > 0);
    this.q('#click').hidden = this.input.touch || this.input.locked || !this.input.enabled || this.input.free;
  }
  target(on) { this.q('#cross').classList.toggle('hot', on); this.q('.fire').classList.toggle('auto', on); }
  locked(on) { this.q('#cross').classList.toggle('lock', on); }
  hitmark(c) { this.hitT = performance.now(); this.q('#hitm').className = c ? 'crit' : ''; }
  number(p, v, c) { if (!this.app.settings.numbers || this.numbers.length > 24) return; const n = el(`<b class="${['', 'crit', 'dot'][c]}">${v}</b>`); this.q('#nums').append(n); this.numbers.push({ n, p: { x: p.x, y: p.y, z: p.z }, t: 0, dx: (Math.random() - 0.5) * 46 }); }
  hurt(a) { if (a === null) return; const n = el('<i></i>'); this.q('#dirs').append(n); (this.dir ||= []).push({ n, a, t: 1 }); if (this.dir.length > 5) this.dir.shift().n.remove(); }
  cast(b) { if (b) for (const n of this.slots[b - 1]) { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); } }
  kill(s, t, team, me, how) { const N = r => r ? `<span class="${r.team === team ? 'ally' : 'enemy'}${r.id === me ? ' me' : ''}"><img src="${portrait(r.hero, r.l?.skin)}" alt="">${esc(this.input.touch || innerWidth < 1100 ? r.name.replace(' (bot)', '') : r.name)}</span>` : '', n = el(`<div>${N(s)}<i>${!s ? '' : how === 'fall' ? 'derrubou' : '✕'}</i>${N(t)}${s ? '' : '<i>caiu</i>'}</div>`), f = this.q('#feed'); f.append(n); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => n.remove(), 5500); if (s?.id === me && t) this.banner(`Eliminou ${t.name}`, 'ally small'); }
  banner(t, c = '') { const b = this.q('#ban'); b.textContent = t; b.className = ''; void b.offsetWidth; b.className = 'on ' + c; }
  ultCall(r, team) { if (!r) return; const d = CHARACTERS[r.hero], n = this.q('#ultc'); n.innerHTML = `<img src="${portrait(r.hero, r.l?.skin)}" alt=""><span>${esc(d.abilities[3].name)}</span>`; n.className = ''; void n.offsetWidth; n.className = 'on ' + (r.team === team ? 'ally' : 'enemy'); }
  phase(p, w, team, first) { if (p === 'play') { if (this.mode.online) this.banner('Lutem!', 'neutral'); snd('select'); } if (p === 'ended') { const v = w === team; snd(v ? 'win' : w < 0 ? 'capture' : 'lose'); this.drawScore(v ? 'Vitória' : w < 0 ? 'Empate' : 'Derrota'); this.q('#score').hidden = false; } else if (!first) this.q('#score').hidden = true; this.app.phase(p); }
  drawScore(title = this.endTitle && this.s?.ph === 'ended' ? this.endTitle : 'Placar') { this.endTitle = title; const g = this.g; if (!g) return; const obj = !this.mode.noObjective && this.mode.online, o = this.s.o, pc = this.mode.id === 'escort' ? '%' : '', T = t => [...g.roster.values()].filter(r => r.team === t).sort((a, b) => b.s.kills - a.s.kills || b.s.damage - a.s.damage).map(r => `<tr class="${r.id === g.id ? 'me' : ''}"><td><img src="${portrait(r.hero, r.l?.skin)}" alt="">${esc(r.name)}${r.off ? ' <small>reconectando</small>' : ''}</td><td>${r.s.kills}</td><td>${r.s.deaths}</td><td>${r.s.assists}</td><td>${r.s.damage}</td><td>${r.s.healing}</td>${obj ? `<td>${r.s.objective}s</td>` : ''}</tr>`).join(''), H = '<tr><th>Jogador</th><th>Abates</th><th>Mortes</th><th>Assist.</th><th>Dano</th><th>Cura</th>' + (obj ? '<th>Objetivo</th></tr>' : '</tr>'); this.q('#score').innerHTML = `<header><h2>${title}</h2><p>${esc(this.mode.name)}${this.mode.online ? ` <b class="ally">${Math.floor(o.s[g.team])}${pc}</b> a <b class="enemy">${Math.floor(o.s[1 - g.team])}${pc}</b>` : ''}</p></header>${this.s.ph === 'ended' && this.mode.online ? this.earned() : ''}<table class="ally">${H}${T(g.team)}</table><table class="enemy">${H}${T(1 - g.team)}</table>`; }
  /** Honra e moedas da partida, embaixo do resultado. */
  earned() {
    const g = this.gain, f = v => v.toLocaleString('pt-BR'); if (!this.ranked) return `<p class="earned"><span>${this.g.session.local ? 'Partida contra bots neste aparelho' : 'Partida amistosa, em sala com código'}: não vale honra nem moedas.</span></p>`; if (!g) return '';
    const run = g.idle ? 'Sem ação na partida, sem recompensa.' : g.run > 1 ? `${g.run} vitórias seguidas. A próxima vale +${nextWin(g)}.` : g.broke ? `Sua sequência de ${g.broke} vitórias acabou.` : '', gifts = this.app.closet.gifts;
    return `<p class="earned"><b class="h ${g.honor < 0 ? 'down' : ''}">${icon('honor')}${g.honor > 0 ? '+' : g.honor < 0 ? '−' : ''}${Math.abs(g.honor)}</b><b class="c">${icon('coin')}+${f(g.coins)}</b><span>${run} Honra: ${f(g.now)}.${gifts ? ' Há recompensa esperando no Caminho da honra.' : ''}</span></p>`;
  }
  gained(g) { this.gain = g; if (this.s?.ph === 'ended' && !this.q('#score').hidden) this.drawScore(); }
}
