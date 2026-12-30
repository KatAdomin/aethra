// Tela de escolha da batalha, igual na partida normal e na Ranqueada: a equipe em cena, da esquerda para a direita, e as fichas
// em duas fileiras inclinadas para o centro. Quem aparece em cena é decidido aqui; o desenho 3D fica em Showroom.setLine.
import { $, el, esc, card, kit, stats } from './dom.js';
import { icon } from './icons.js';
import { emblem } from './emblem.js';
import { ui as snd } from './audio.js';
import { CONFIG } from '../../shared/config.js';
import { CHARACTERS, CHARACTER_IDS, displayName, shortName } from '../../shared/characters/index.js';

/** Fichas dos personagens. Na fileira de baixo, bem no meio, fica o sorteio. A última fileira se centraliza se faltar gente. */
export function tiles(sel, look, can, block) {
  const N = CHARACTER_IDS.length + 1, cols = Math.ceil(N / 2) | 1, mid = cols >> 1, low = CHARACTER_IDS.slice(cols), a = Math.min(mid, Math.ceil(low.length / 2)), one = id => card(id, sel, look, can, block);
  const lean = i => i % cols < mid ? 'l' : i % cols > mid ? 'r' : 'm', cells = [...CHARACTER_IDS.slice(0, cols).map(one), ...Array(mid - a).fill('<i></i>'), ...low.slice(0, a).map(one), '<button class="card any" data-any aria-label="Sortear personagem"><b>?</b></button>', ...low.slice(a).map(one)];
  return `<div class="cards tiles" role="radiogroup" aria-label="Personagens" style="--cols:${cols}">${cells.map((c, i) => c.replace('class="card', `class="card ${lean(i)}`)).join('')}</div>`;
}
/** Base da tela: fichas, logo e botões. */
export const band = (cells, acts) => `<footer class="band" data-pad="b"><i class="crest"></i>${cells}<div class="acts">${acts}</div></footer>`;

const plate = id => `<dl class="sheetlet">${stats(id).map(([k, i, v]) => `<div data-i="${i}"><dt>${icon(i)}<span>${k}</span></dt><dd>${v}</dd></div>`).join('')}</dl>`;
/** Uma coluna por lugar da equipe. L: [{ id, name, hero, done, me, now, rank, note }], com hero só para quem aparece em cena. */
export const squad = (L, size = CONFIG.teamSize) => Array.from({ length: size }, (_, i) => {
  const p = L[i]; if (!p) return '<li class="open"><b>?</b><small>Esperando jogador</small></li>'; const cls = `${p.me ? 'me' : ''} ${p.done ? 'done' : ''} ${p.now ? 'now' : ''}`, who = `<small>${p.rank ? emblem(p.rank) : ''}<span>${esc(p.name)}</span>${p.note ? `<em>${p.note}</em>` : ''}</small>`;
  return p.hero ? `<li class="${cls}" style="--c:${CHARACTERS[p.hero].colors.main}">${plate(p.hero)}<b style="--n:${Math.max(6, shortName(p.hero).length)}">${esc(shortName(p.hero))}</b>${who}</li>` : `<li class="open ${cls}"><b>?</b>${who}</li>`;
}).join('');
/** Marca nas fichas quem da equipe está com cada personagem. */
export function mark(node, L) {
  const by = new Map(); for (const p of L) if (p.hero && (p.me || !by.has(p.hero))) by.set(p.hero, p);
  node.querySelectorAll('.card[data-h]').forEach(c => { const p = by.get(c.dataset.h), t = p ? p.me ? 'Você' : p.name.replace(/ \(bot\)$/, '') : ''; if ((c.dataset.by || '') === t) return; if (t) c.dataset.by = t; else delete c.dataset.by; c.classList.toggle('ours', !!p && !p.me); });
}
/** Personagem ao acaso entre os que podem ser escolhidos agora. */
export function random(node, not) { const L = [...node.querySelectorAll('.card[data-h]:not(:disabled):not(.shut):not(.banned):not(.taken):not(.ours)')].map(c => c.dataset.h).filter(h => h !== not); return L[Math.floor(Math.random() * L.length)]; }

/** Partida normal e treino. info: { all, solo, rival (quem está do outro lado, na Chamada), starting, code, invite, onPick, onDone, onLeave, onBack }. */
export class SelectScreen {
  constructor(app, sel, info) {
    this.app = app; this.info = info; this.done = false; this.key = ''; this.slots = info.solo ? 1 : info.rival ? 2 : CONFIG.teamSize; const C = app.closet;
    const n = this.node = el(`<section class="screen heroes pickscreen${info.solo ? ' solo' : info.rival ? ' duel' : ''}"><header data-pad="t"><h2>${info.rival ? `Você contra ${esc(displayName(info.rival))}` : 'Escolha seu personagem'}</h2><p class="sub">${info.rival ? '<span>Escolha com quem lutar.</span> ' : ''}${info.code ? `Sala <b>${esc(info.code)}</b> <button class="link" data-inv>Copiar convite</button> ` : ''}<span class="count"></span></p></header><ul class="squad" style="--slots:${this.slots}"></ul><aside class="kit" hidden></aside>
      ${band(tiles(sel, h => C.look(h), info.all ? undefined : h => C.can(h), true), `<button class="btn bye">${info.starting ? 'Sair' : 'Voltar'}</button><button class="btn main go">Confirmar</button><button class="btn more" aria-expanded="false">Habilidades</button>`)}</section>`);
    n.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.h) this.pick(d.h, true); else if ('any' in d) this.pick(random(n, this.sel), true); else if (d.d) app.showroom.demo(+d.d); else if ('inv' in d) info.invite(); else if (b.matches('.more')) this.sheet($('.kit', n).hidden); else if (b.matches('.bye')) (info.starting ? info.onLeave : info.onBack)(); else if (b.matches('.go')) this.confirm();
    });
    this.pick(sel, false);
  }
  sheet(open) { const k = $('.kit', this.node); k.hidden = !open; $('.more', this.node).setAttribute('aria-expanded', open); }
  pick(id, tell) { if (!id) return; this.sel = id; this.node.querySelectorAll('.card[data-h]').forEach(c => c.setAttribute('aria-checked', c.dataset.h === id)); this.node.style.setProperty('--c', CHARACTERS[id].colors.main); $('.kit', this.node).innerHTML = kit(id, this.app.input.touch); $('.kit', this.node).scrollTop = 0; if (tell) { snd('select'); this.info.onPick?.(id); } this.update(); }
  confirm() { if (this.done) return; this.done = true; const g = $('.go', this.node); g.disabled = true; g.textContent = 'Pronto'; if (!this.info.rival) $('h2', this.node).textContent = 'Sua equipe'; this.info.onDone(this.sel); this.update(); }
  /** Quem confirmou, na ordem; depois você, ainda olhando; por último quem falta. */
  list() {
    const { game: g, closet, settings } = this.app, own = { id: g?.id ?? 0, name: settings.name || 'Você', hero: this.sel, l: closet.look(this.sel), me: true, done: this.done || !this.info.starting };
    if (this.info.rival) return [own, { id: -1, name: 'Para libertar', hero: this.info.rival, done: true, foe: true }]; if (this.info.solo || !g?.roster.size) return [own]; const team = [...g.roster.values()].filter(p => p.team === g.team), me = g.roster.get(g.id), at = p => p === me ? this.done || !this.info.starting ? me.c || 90 : 91 : p.c || (this.info.starting ? 100 + p.id : 92);
    return team.sort((a, b) => at(a) - at(b)).map(p => p === me ? { ...own, name: p.name } : p.c || !this.info.starting ? { id: p.id, name: p.name, hero: p.hero, l: p.l, done: true, note: p.off ? 'Reconectando' : '' } : { id: p.id, name: p.name, note: 'Escolhendo' });
  }
  update() {
    const L = this.list(), key = JSON.stringify(L.map(p => [p.id, p.name, p.hero, p.done, p.note, p.l?.skin])); if (key === this.key) return; const first = !this.key; this.key = key;
    $('.squad', this.node).innerHTML = squad(L, this.slots); mark(this.node, L.filter(p => !p.foe)); $('.kit', this.node).classList.toggle('left', L.findIndex(p => p.me) >= 2); const n = L.filter(p => p.done).length; if (!first && n > this.n && !this.done) snd('select'); this.n = n; this.app.showroom.setLine(L, this.slots);
  }
  /** Uma foto da partida. t: segundos até começar. */
  tick(t, who) { this.update(); const c = $('.count', this.node), s = t > 0 ? `${who ? `${who}. A` : 'A'} partida começa em ${Math.ceil(t)} s` : ''; if (c.textContent !== s) c.textContent = s; }
}
