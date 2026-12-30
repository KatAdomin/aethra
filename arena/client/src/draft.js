// Tela da Ranqueada antes da luta: espera por pessoas, cara ou coroa, banimentos e escolhas. As regras ficam em shared/draft.js.
import { $, el, esc, markCard, portrait } from './dom.js';
import { band, mark, random, squad, tiles } from './select.js';
import { icon } from './icons.js';
import { ui as snd } from './audio.js';
import { options } from '../../shared/draft.js';
import { MODES } from '../../shared/modes/index.js';
import { mapName } from '../../shared/maps/index.js';
import { CONFIG } from '../../shared/config.js';
import { CHARACTERS, displayName, shortName } from '../../shared/characters/index.js';

const ORD = ['1ª', '2ª', '3ª', '4ª', '5ª'], SIDE = ['cara', 'coroa'];
/** Cara: um rosto de perfil. Coroa: a coroa. */
const FACES = ['<path d="M36 14q-14 0-14 15l-4 8h4v7q0 4 8 3v6h14V38q8-6 6-14-3-10-14-10z" fill="#8a4d12"/><circle cx="31" cy="28" r="2.4" fill="#ffe9a8"/>', '<path d="M13 24l9 8 10-15 10 15 9-8-4 22H17zM17 49h30v5H17z" fill="#8a4d12"/>'];
const coin = i => `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#d99a2b"/><circle cx="32" cy="32" r="27" fill="#ffcf5a"/><circle cx="32" cy="32" r="24" fill="none" stroke="#d99a2b" stroke-width="2"/>${FACES[i]}</svg>`;

export class DraftScreen {
  /** act(personagem ou null, confirmar), leave(). */
  constructor(app, game, { act, leave }) {
    Object.assign(this, { app, game, act }); this.sel = app.settings.hero; this.key = this.turnKey = ''; this.sent = null;
    const n = this.node = el(`<section class="screen draft pickscreen"><header data-pad="t"><div class="bans ally" aria-label="Banidos pela sua equipe"></div><div class="say"><h2 aria-live="polite"></h2><p class="sub"></p></div><div class="versus"><div class="bans enemy" aria-label="Banidos pelo inimigo"></div><ul class="foes" aria-label="Inimigos"></ul></div></header><ul class="squad" style="--slots:${CONFIG.teamSize}"></ul><div class="toss" hidden><i>${coin(0)}${coin(1)}</i></div>
      ${band(tiles(this.sel, h => app.closet.look(h)), '<button class="btn danger bye">Sair</button><button class="btn main go"></button><button class="btn none" hidden>Não banir</button>')}</section>`);
    this.go = $('.go', n); this.none = $('.none', n); this.bye = $('.bye', n);
    n.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const h = b.dataset.h || 'any' in b.dataset && random(n, this.sel); if (h) { snd('select'); this.see(h); act(this.sel, false); } else if (b === this.go) this.confirm(this.sel); else if (b === this.none) this.confirm(null);
      else if (b === this.bye) { const cost = this.cost?.(); if (cost && !b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = cost; } else leave(); }
    });
    this.see(this.sel);
  }
  see(id) { this.sel = id; markCard(this.node, id); this.node.style.setProperty('--c', CHARACTERS[id].colors.main); this.key = ''; if (this.s) this.update(this.s); }
  confirm(id) { if (!this.mine || this.sent === this.turnKey) return; this.sent = this.turnKey; snd('click'); this.act(id, true); this.key = ''; this.update(this.s); }
  /** Uma foto da partida. Só redesenha quando muda alguma coisa além do relógio. */
  update(s) {
    this.s = s; const g = this.game, d = s.d, me = g.id, T = g.team, n = this.node, turn = d?.v[d.i], time = d ? d.s === 'done' ? s.pt : d.t : 0; this.turnKey = d ? `${d.s}${d.i}` : ''; this.mine = !!d?.w.includes(me); const busy = this.mine && this.sent !== this.turnKey;
    const secs = Math.ceil(time), place = `${MODES[g.mode.id].name}, ${mapName(g.map.id)}`; let title, sub = place;
    if (!d) { title = 'Procurando jogadores'; sub = s.q ? s.q[0] >= CONFIG.teamSize * 2 ? 'Todos aqui. Falta só carregar.' : `${s.q[0]} de ${CONFIG.teamSize * 2}. ${s.q[1] > 0 ? `Bots completam em ${s.q[1]} s.` : 'Bots completando as equipes.'}` : ''; }
    else if (d.s === 'coin') { const land = d.t < 2.6, start = d.f === T; title = land ? `Deu ${SIDE[d.f]}: ${start ? 'sua equipe começa' : 'o inimigo começa'}` : 'Cara ou coroa'; if (!land) sub = `Sua equipe é ${SIDE[T]}. Quem ganhar bane e escolhe primeiro.`; }
    else if (d.s === 'done') { title = `A luta começa em ${secs}`; }
    else { const ours = turn[1] === T, ban = d.s === 'ban'; title = busy ? ban ? 'Escolha quem banir' : 'Sua vez de escolher' : ours ? ban ? 'Sua equipe está banindo' : 'Sua equipe está escolhendo' : ban ? 'O inimigo está banindo' : 'O inimigo está escolhendo'; sub = `${secs} s`; }
    const H = $('h2', n), S = $('.sub', n); if (H.textContent !== title) H.textContent = title; const text = d && ['ban', 'pick'].includes(d.s) ? `${place} · ${sub}` : sub; if (S.textContent !== text) S.textContent = text; n.classList.toggle('hurry', busy && d.t < 5.5); n.classList.toggle('mine', busy);
    if (busy && secs <= 5 && secs !== this.beep) { this.beep = secs; snd('hitmark'); }
    const toss = $('.toss', n); toss.hidden = d?.s !== 'coin'; if (!toss.hidden) { toss.dataset.side = d.f; }
    const key = JSON.stringify([d?.s, d?.i, d?.b, d?.p, d?.w, this.sent, this.sel, s.r ? s.k : this.rk]); if (s.r) this.rk = s.k; if (key === this.key) return; this.key = key;
    if (d && this.turnKey !== this.toldKey) { this.toldKey = this.turnKey; if (busy) snd('ult'); }
    this.sides(d); this.grid(d, busy); if (!this.bye.classList.contains('sure')) this.bye.textContent = 'Sair';
  }
  /** Sua equipe em cena, na ordem das escolhas; do inimigo, só os retratos. Banidos em cima, de cada lado. */
  sides(d) {
    const g = this.game, R = g.roster, turn = d?.v[d.i], C = this.app.closet, ids = t => d ? d.o[t] : [...R.values()].filter(r => r.team === t).map(r => r.id), picking = (t, i) => d && turn?.[0] === 'pick' && turn[1] === t && turn[2].includes(i);
    const bans = t => [0, 1].map(i => { const h = d?.b[t][i]; return h ? `<span title="${esc(displayName(h))} banido"><img src="${portrait(h)}" alt="${esc(displayName(h))}"></span>` : `<span class="void ${h === 0 ? 'none' : turn?.[0] === 'ban' && turn[1] === t && turn[2][0] === i ? 'now' : ''}">${icon('ban')}</span>`; }).join('');
    const state = (r, i, now) => r?.off ? 'Reconectando' : now ? d.w.includes(r?.id) ? 'Escolhendo' : 'Pronto' : d ? `${ORD[i]} escolha` : r ? 'Pronto' : 'Esperando';
    const L = ids(g.team).map((id, i) => { const r = R.get(id), h = d?.p[id], me = id === g.id, now = picking(g.team, i), look = me && !h; return { id, name: r?.name || 'Vazio', hero: h || (look ? this.sel : null), l: look ? C.look(this.sel) : r?.l, done: !!h, me, now, rank: r?.g, note: h ? '' : state(r, i, now) }; });
    $('.squad', this.node).innerHTML = squad(L); mark(this.node, L); this.app.showroom.setLine(L); $('.bans.ally', this.node).innerHTML = bans(g.team); $('.bans.enemy', this.node).innerHTML = bans(1 - g.team);
    const E = ids(1 - g.team); $('.foes', this.node).innerHTML = Array.from({ length: CONFIG.teamSize }, (_, i) => { const r = R.get(E[i]), h = d?.p[E[i]], now = picking(1 - g.team, i); return `<li class="${now ? 'now' : ''}" title="${r ? esc(r.name) : 'Vazio'}">${h ? `<img src="${portrait(h, r?.l?.skin)}" alt="${esc(displayName(h))}">` : `<i>${r ? ORD[i] : '?'}</i>`}<small>${h ? esc(shortName(h)) : r ? esc(r.name) : 'Vazio'}</small></li>`; }).join('');
  }
  grid(d, busy) {
    const own = d?.p[this.game.id]; if (own && own !== this.sel) { this.sel = own; markCard(this.node, own); this.node.style.setProperty('--c', CHARACTERS[own].colors.main); }   // acabou o tempo: ficou com o sorteado
    const gone = new Set(d ? [...d.b.flat(), ...Object.values(d.p)].filter(Boolean) : []), bans = new Set(d ? d.b.flat() : []), ban = d?.s === 'ban', C = this.app.closet, open = new Set(ban ? options(gone) : options(gone, h => C.can(h)));
    this.node.querySelectorAll('.card[data-h]').forEach(c => { const h = c.dataset.h; c.classList.toggle('banned', bans.has(h)); c.classList.toggle('taken', gone.has(h) && !bans.has(h) && (!c.dataset.by || h !== own && !c.matches('.mate'))); c.classList.toggle('shut', !gone.has(h) && !open.has(h)); });
    const has = d?.p[this.game.id], ok = open.has(this.sel), name = shortName(this.sel); this.go.disabled = !busy || !ok; this.none.hidden = !(busy && ban); this.go.textContent = has ? 'Escolhido' : !d ? 'Aguarde' : !busy ? this.mine ? 'Enviado' : ban ? 'Banimentos' : 'Aguarde a vez' : ok ? ban ? `Banir ${name}` : `Escolher ${name}` : gone.has(this.sel) ? 'Fora desta partida' : 'Bloqueado';
  }
}
