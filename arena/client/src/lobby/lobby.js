// Lobby: barra de navegação, tela inicial e o painel de cada seção, sobre a cena 3D da vitrine.
// Para criar uma seção: um arquivo em sections/ com { id, label, icon, title, rig, render(app, lobby) } e uma linha em SECTIONS.
// Uma seção pode definir `refresh(motivo)`, chamado quando muda 'hero', 'name', 'mode', 'bag', 'link', 'social' ou 'profile' (com a resposta), `leave(app)`, chamado
// quando ela sai da tela, e o número que aparece no botão dela: `badge(social)`, de pessoas, ou `gifts(app)`, de recompensas.
import { $, el, esc, portrait, measure } from '../dom.js';
import { icon } from '../icons.js';
import { fullButton, syncFull } from '../fullscreen.js';
import { ui as snd } from '../audio.js';
import { toast, clearToasts } from '../toast.js';
import { RIGS } from '../showroom.js';
import { crew, leads, notify, isFull } from './people.js';
import { CHARACTERS, CHARACTER_IDS } from '../../../shared/characters/index.js';
import play, { modeName, placeName } from './sections/play.js';
import heroes from './sections/heroes.js';
import shop from './sections/shop.js';
import wardrobe from './sections/wardrobe.js';
import friends from './sections/friends.js';
import team from './sections/team.js';
import profile, { copyId } from './sections/profile.js';
import player from './sections/player.js';
import { avatar } from '../cosmetics/badges.js';
import { badgeOf } from '../../../shared/cosmetics.js';
import settings from './sections/settings.js';
import honor, { num } from './sections/honor.js';
import call, { callBox } from './sections/call.js';
import ranking, { ordinal } from './sections/ranking.js';
import pass from './sections/pass.js';
import { STAGES, stageState } from '../../../shared/honor.js';

export const SECTIONS = [play, heroes, shop, wardrobe, pass, friends, team, profile, player, settings, honor, call, ranking];
/** Seções em que dá para olhar um personagem bloqueado. */
const BROWSE = ['heroes', 'shop', 'wardrobe', 'honor', 'call'];
const STATE = { online: 'Online', connecting: 'Conectando', door: 'Sem conta', down: 'Sem conexão', disabled: 'Teste local' };

export class Lobby {
  constructor(root, app) {
    this.app = app; this.cur = null; this.code = ''; this.shown = false;
    const n = this.node = el(`<div id="lobby" hidden><header class="topbar" data-pad="t"><button class="brand" data-go="" aria-label="Início"><img src="${new URL('../../assets/logo/name.webp', import.meta.url)}" width="1490" height="460" alt="Kaisen X"></button>
      <nav aria-label="Lobby" data-pad="p">${SECTIONS.filter(s => !s.hidden).map(s => `<button data-go="${s.id}" aria-label="${esc(s.label)}">${icon(s.icon)}<span>${esc(s.label)}</span>${s.short ? `<span class="short">${esc(s.short)}</span>` : ''}${s.badge || s.gifts ? '<b class="badge" hidden></b>' : ''}</button>`).join('')}</nav>
      <div class="tools"><button class="conn" aria-expanded="false"><i></i><span></span></button><button class="chip" data-go="profile"><span class="face"></span><span class="nm"></span></button>${fullButton()}<button class="gear" data-go="settings" aria-label="Configurações">${icon('gear')}</button></div></header>
      <div class="cinfo" hidden></div><div class="tags" aria-hidden="true"></div>
      <main class="home"><div class="corner"><button class="purse" data-pad="q" data-go="honor"></button><button class="hallgo" data-go="ranking">${icon('ranking')}<b>Ranking</b><em hidden></em></button></div><button class="callbox" data-pad="p" data-go="call"></button>
        <div class="start" data-pad="p"><div class="crew" hidden></div><button class="what" data-go="play"><b></b><span></span><i>Trocar</i></button><button class="btn main" data-now="${app.offline ? 'bots' : 'quick'}">Jogar</button><button class="btn" data-now="train">Treinar</button></div></main>
      <section class="panel" data-pad="r" hidden><header><h2 tabindex="-1"></h2><button class="close" data-go="" aria-label="Fechar">×</button></header><div class="body"></div></section><aside class="foot" data-pad="s" hidden></aside></div>`);
    root.append(n); syncFull(n);
    n.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) { this.info(false); return; } const d = b.dataset; if (b.type !== 'submit' && !d.h) snd('click');
      if (!b.classList.contains('conn') && !b.closest('.cinfo')) this.info(false);
      if ('go' in d) this.go(d.go === this.cur?.id ? '' : d.go); else if (d.who) d.who === app.link.me?.id ? this.go('profile') : this.go('player', { id: d.who, back: this.cur?.id || '' }); else if (d.turn) this.turn(+d.turn); else if (d.h) app.setHero(d.h); else if (d.now) d.now === 'quick' ? app.online('quick') : app[d.now](); else if ('copyid' in d) copyId(app); else if ('retry' in d) app.link.retry(); else if (b.classList.contains('conn')) this.info($('.cinfo', n).hidden);
    });
    addEventListener('keydown', e => {
      if (!this.shown || app.screens.name || e.target.matches?.('input,select')) return; if (e.key === 'Escape') { if (!$('.cinfo', n).hidden) this.info(false); else if (this.cur) this.go(''); }
      if (BROWSE.includes(this.cur?.id) && !e.target.closest?.('[role=radiogroup],[role=tablist]') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) this.turn(e.key === 'ArrowLeft' ? -1 : 1);
    });
    const k = app.link; k.addEventListener('stats', () => this.status()); k.addEventListener('me', () => this.changed('name')); k.addEventListener('social', () => this.people('social')); k.addEventListener('found', e => this.cur?.refresh?.('found', e.detail)); k.addEventListener('profile', e => this.cur?.refresh?.('profile', e.detail)); k.addEventListener('hello', () => this.shown && this.askPlace()); k.addEventListener('ranking', e => { const p = e.detail.me?.place, b = $('.hallgo em', n); b.hidden = !p; b.textContent = p ? ordinal(p) : ''; this.cur?.refresh?.('ranking', e.detail); }); k.addEventListener('passed', e => this.cur?.refresh?.('passed', e.detail)); k.addEventListener('note', e => notify(app, e.detail));
    k.addEventListener('state', e => { const { state, was } = e.detail; this.status(); this.people('link'); if (this.shown && state === 'down' && was === 'online' && performance.now() - this.since > 1500) toast('A conexão com o servidor caiu. Tentando de novo.', { kind: 'bad' }); if (this.shown && state === 'online' && this.lost) toast('Conectado de novo.', { kind: 'good' }); this.lost = state === 'down' ? was === 'online' || this.lost : state === 'online' ? false : this.lost; });
  }
  /** Mostra o lobby; volta para a seção em que o jogador estava. */
  enter() { this.shown = true; this.since = performance.now(); this.node.hidden = false; this.node.classList.remove('in'); void this.node.offsetWidth; this.node.classList.add('in'); this.go(this.cur?.id || ''); this.changed('hero'); this.status(); this.people(); if (this.cur?.id !== 'ranking') this.askPlace(); }
  /** A posição no Ranking, para o botão da tela inicial. */
  askPlace() { if (this.app.link.up) this.app.link.send({ t: 'ranking' }); }
  exit() { this.shown = false; this.cur?.leave?.(this.app); clearToasts(); this.node.hidden = true; this.info(false); }
  /** arg vai para a seção: a Loja, por exemplo, abre já filtrada. */
  go(id, arg) {
    const s = SECTIONS.find(x => x.id === id) || null, n = this.node, p = $('.panel', n), f = $('.foot', n), same = this.cur === s && !!s; if (!BROWSE.includes(s?.id)) this.app.home(); if (this.cur && !same) { this.cur.refresh = null; this.cur.leave?.(this.app); } this.cur = s;
    n.dataset.section = s?.id || 'home'; $('.home', n).hidden = !!s; p.hidden = !s; n.querySelectorAll('[data-go]').forEach(b => b.dataset.go === (s?.id ?? '') && !b.classList.contains('close') ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    const foot = s?.foot?.(this.app); f.hidden = !foot; f.innerHTML = foot || ''; p.dataset.pad = s?.split ? 'd' : 'r'; $('[aria-checked=true]', f)?.scrollIntoView({ block: 'center' });
    if (!s) return; const h = $('h2', p); h.textContent = s.title; h.hidden = !!s.bare; $('.body', p).replaceChildren(s.render(this.app, this, arg)); $('.body', p).scrollTop = 0; s.spot?.($('.body', p)); if (!same) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); }
  }
  /** Personagem anterior ou seguinte, nas seções em que dá para olhar todos. */
  turn(d) { const a = this.app, L = CHARACTER_IDS; a.setHero(L[(L.indexOf(a.hero) + d + L.length) % L.length]); }
  /** Honra, moedas e quanto falta para a próxima recompensa. */
  purse() {
    const C = this.app.closet, h = C.honor, s = STAGES.find(x => stageState(h, x) === 'far'), n = C.gifts, from = STAGES[STAGES.indexOf(s) - 1]?.at || 0, k = s ? (h.top - from) / (s.at - from) : 1;
    $('.purse', this.node).innerHTML = `<span class="h">${icon('honor')}<b>${num(h.now)}</b></span><span class="c">${icon('coin')}<b>${num(h.coins)}</b></span><span class="g">${icon('gem')}<b>${num(h.gems)}</b></span><u style="--k:${k}"></u><small>${n ? n === 1 ? 'Recompensa pronta' : `${n} recompensas prontas` : s ? `Próxima recompensa: ${num(s.at)}` : 'Caminho completo'}</small>${h.run > 1 ? `<em>${h.run} vitórias seguidas</em>` : ''}`; $('.purse', this.node).classList.toggle('hot', n > 0); $('.purse', this.node).setAttribute('aria-label', `Caminho da honra. ${h.now} de honra, ${h.coins} moedas, ${h.gems} diamantes${n ? `, ${n} para receber` : ''}`);
  }
  changed(what) {
    const a = this.app, id = a.hero, n = this.node, d = CHARACTERS[id]; n.style.setProperty('--c', d.colors.main); $('.chip .face', n).innerHTML = avatar({ hero: a.settings.hero, l: a.closet.look(a.settings.hero), b: badgeOf(a.closet.bag) }, 'Perfil'); a.showroom.dress(); $('.chip .nm', n).textContent = a.playerName();
    $('.what b', n).textContent = modeName(a.settings.mode); $('.what span', n).textContent = placeName(a); { const c = callBox(a.closet.honor), b = $('.callbox', n); b.innerHTML = c.html; b.classList.toggle('hot', c.ok); } this.purse(); for (const x of SECTIONS) if (x.gifts && !x.hidden) { const b = $(`nav [data-go=${x.id}]`, n), c = x.gifts(a), i = $('.badge', b); i.hidden = !c; i.textContent = c; b.setAttribute('aria-label', c ? `${x.label}, ${c === 1 ? 'uma recompensa pronta' : `${c} recompensas prontas`}` : x.label); } if (this.shown) this.cur?.refresh?.(what);
  }
  /** Equipe na tela inicial, contadores da barra e texto do botão Jogar. */
  people(what) {
    const a = this.app, s = a.link.social, n = this.node, p = crew(a), me = a.link.me?.id, lead = leads(a), busy = p?.members.some(m => m.id !== me && m.at === 'playing');
    for (const x of SECTIONS) if (x.badge) { const b = $(`nav [data-go=${x.id}]`, n), c = s ? x.badge(s) : 0, i = $('.badge', b); i.hidden = !c; i.textContent = c; b.setAttribute('aria-label', c ? `${x.label}, ${c} esperando resposta` : x.label); }
    const c = $('.crew', n); c.hidden = !s; if (s) c.innerHTML = (p ? p.members.map(m => `<button data-go="team" data-at="${m.at}" title="${esc(m.name)}" aria-label="${esc(m.name)}${m.id === p.lead ? ', lidera a equipe' : ''}" style="--c:${CHARACTERS[m.hero].colors.main}"><img src="${portrait(m.hero, m.l?.skin)}" alt=""></button>`).join('') : '') + (isFull(p) ? '' : `<button class="plus" data-go="team"><i>+</i>${p ? '' : ' Chamar amigos'}</button>`); c.classList.toggle('on', !!p);
    const b = $('[data-now=quick]', n); if (b) { const wait = p && !lead && !busy; b.disabled = !!wait; b.classList.toggle('long', !!p && (busy || wait)); b.textContent = !p || lead && !busy ? 'Jogar' : busy ? 'Entrar na partida' : `Esperando ${p.members.find(m => m.id === p.lead).name}`; }
    a.showroom.setMates(p ? p.members.filter(m => m.id !== me && m.at !== 'off') : []); if (what && this.shown) this.cur?.refresh?.(what);
  }
  status() {
    const k = this.app.link, b = $('.conn', this.node); b.dataset.state = k.state; $('span', b).textContent = STATE[k.state]; b.setAttribute('aria-label', `Conexão: ${STATE[k.state]}`); if (!$('.cinfo', this.node).hidden) this.info(true);
  }
  info(open) {
    const c = $('.cinfo', this.node), k = this.app.link; c.hidden = !open; $('.conn', this.node).setAttribute('aria-expanded', open); if (!open) return;
    c.innerHTML = k.state === 'online' ? `<dl><div><dt>Tempo de resposta</dt><dd>${Math.max(1, Math.round(k.rtt))} ms</dd></div><div><dt>Pessoas conectadas</dt><dd>${k.online}</dd></div><div><dt>Em partida</dt><dd>${k.playing}</dd></div></dl>` : k.state === 'disabled' ? '<p>Esta versão roda sem servidor. Dá para treinar e jogar contra bots; o online funciona no jogo hospedado.</p>' : k.state === 'connecting' ? '<p>Falando com o servidor.</p>' : '<p>O servidor não respondeu. O jogo tenta de novo sozinho. O treino funciona sem conexão.</p><button class="btn" data-retry>Tentar agora</button>';
  }
  /** Durante a demonstração de uma chegada ou eliminação a fila de personagens sai da frente e a câmera usa o espaço dela. */
  frame(room, w, h) { const T = room.trial; $('.foot', this.node).toggleAttribute('data-off', !!T?.life && (T.slot === 'arrival' || T.slot === 'finish')); room.rig = RIGS[this.cur?.rig || 'home']; room.pad = measure(this.node, w, h); room.company = !this.cur || this.cur.id === 'team'; this.tags ||= $('.tags', this.node); room.label(this.tags, w, h); }
}
