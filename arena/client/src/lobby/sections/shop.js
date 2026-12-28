// Loja: catálogo, filtros e página de cada item, com demonstração no personagem da vitrine. Tudo é gratuito.
import { $, el, esc } from '../../dom.js';
import { ui as snd } from '../../audio.js';
import { icon } from '../../icons.js';
import { swap } from '../people.js';
import { picture, offlineNote, wearer, still, goalBar, TOTAL } from '../goods.js';
import { badgeOf, CATEGORIES, ITEMS, SLOTS, getItem, titleOf } from '../../../../shared/cosmetics.js';
import { displayName } from '../../../../shared/characters/index.js';

const HAVE = [['', 'Todos'], ['no', 'Fora do inventário'], ['yes', 'No inventário']];
const state = { cat: 'skin', slot: '', have: '', item: null, top: 0 };

export default {
  id: 'shop', label: 'Loja', icon: 'shop', title: 'Loja', rig: 'wide',
  /** want: { cat, slot } abre o catálogo já filtrado. */
  render(app, lobby, want) {
    if (want) Object.assign(state, { have: '', slot: '', item: null }, want);
    const n = el('<div></div>'), box = el('<div class="shelf"></div>'), C = app.closet, me = () => ({ hero: app.settings.hero, l: C.look(app.settings.hero), b: badgeOf(C.bag) }); n.append(box);
    const base = i => i.by === 'starter', worn = i => C.look(i.character || app.settings.hero)[i.slot], inUse = i => base(i) ? !worn(i) || worn(i) === i.id : worn(i) === i.id, trial = i => ({ slot: i.slot, item: base(i) ? null : i.id, hero: app.settings.hero });
    const list = () => {
      const c = CATEGORIES.find(x => x.id === state.cat), all = ITEMS.filter(i => i.category === c.id), slots = [...new Set(all.map(i => i.slot))], L = all.filter(i => (!state.slot || i.slot === state.slot) && (!state.have || C.has(i.id) === (state.have === 'yes')));
      return `<p class="note">Tudo é gratuito. Você tem ${C.count} de ${TOTAL} itens.${c.id === 'other' ? ' Os marcados como recompensa vêm das partidas.' : ''}</p>${offlineNote(app)}
        <div class="tabs" role="tablist">${CATEGORIES.map(x => `<button role="tab" data-c="${x.id}" data-f="c${x.id}" aria-selected="${x === c}">${esc(x.name)}</button>`).join('')}</div>
        ${all.length ? `<div class="sieve">${slots.length > 1 ? `<select data-type data-f="type" aria-label="Tipo">${['', ...slots].map(s => `<option value="${s}" ${s === state.slot ? 'selected' : ''}>${s ? esc(SLOTS[s].name) : 'Todos os tipos'}</option>`).join('')}</select>` : ''}<select data-have data-f="have" aria-label="Situação">${HAVE.map(([v, t]) => `<option value="${v}" ${v === state.have ? 'selected' : ''}>${t === 'Todos' ? 'Todos os itens' : t}</option>`).join('')}</select></div>` : ''}
        ${L.length ? `<ul class="goods">${L.map(i => { const has = C.has(i.id); return `<li><button data-i="${i.id}" data-f="i${i.id}" class="${has ? 'has' : ''}">${picture(i, me())}<b>${esc(base(i) ? displayName(i.character) : titleOf(i))}</b><small>${esc(base(i) ? i.name : SLOTS[i.slot].name)}</small><em>${has ? inUse(i) && (i.slot === 'skin' || SLOTS[i.slot].profile) ? 'Em uso' : base(i) ? 'Já é seu' : 'No inventário' : i.by === 'reward' ? 'Recompensa' : 'Grátis'}</em></button></li>`; }).join('')}</ul>` : all.length ? '<div class="empty"><b>Nada com esse filtro</b><button class="link" data-clear>Mostrar todos</button></div>' : ''}
        ${c.soon ? `<div class="empty"><b>Conteúdo futuro</b><p>${esc(c.soon)}</p></div>` : ''}`;
    };
    const page = i => {
      const S = SLOTS[i.slot], has = C.has(i.id), use = inUse(i), who = displayName(app.settings.hero), off = !C.open || C.waiting ? 'disabled' : '';
      const act = !has ? i.by === 'free' ? `<button class="btn main" data-take data-f="main" ${off}>Pegar grátis</button>` : goalBar(i, C.record) || '<p class="note">Este item é uma recompensa.</p>'
        : use ? base(i) ? '' : `<button class="btn" data-use="" data-f="main" ${off}>Tirar</button>` : `<button class="btn main" data-use="${base(i) ? '' : i.id}" data-f="main" ${off}>${wearer(i, who)}</button>`;
      return `<button class="back" data-back data-f="back">${icon('prev')} ${esc(CATEGORIES.find(c => c.id === i.category).name)}</button>
        <div class="good"><div class="shot">${picture(i, me())}</div><div><h3 tabindex="-1">${esc(titleOf(i))}</h3><p>${esc(i.desc)}</p></div></div>
        <div class="stack">${act}${still(i.slot) ? '' : `<button class="btn" data-again data-f="again">${icon('play')} Ver de novo</button>`}</div>${offlineNote(app)}
        <dl class="facts"><div><dt>Tipo</dt><dd>${esc(S.name)}</dd></div><div><dt>Serve em</dt><dd>${S.profile ? 'Seu perfil' : i.character ? esc(displayName(i.character)) : 'Todos os personagens'}</dd></div><div><dt>Situação</dt><dd>${!has ? i.by === 'reward' ? 'Recompensa' : 'Grátis, fora do inventário' : use ? S.shared || i.slot === 'skin' ? 'Em uso' : `Em uso: ${esc(who)}` : 'No inventário'}</dd></div></dl>
        <p class="note">${esc(S.when)} Não muda vida, dano nem velocidade.</p>
        ${still(i.slot) || i.slot === 'skin' ? '' : `<div class="on-who"><span>Mostrando em <b>${esc(who)}</b></span><button data-turn="-1" data-f="t-" aria-label="Personagem anterior">${icon('prev')}</button><button data-turn="1" data-f="t+" aria-label="Próximo personagem">${icon('next')}</button></div>`}`;
    };
    const draw = () => { const i = getItem(state.item); swap(box, i ? page(i) : list()); };
    const show = i => { if (!still(i.slot)) app.showroom.preview(i.slot, trial(i).item); };
    n.addEventListener('change', e => { const d = e.target.dataset; if ('have' in d) state.have = e.target.value; else if ('type' in d) state.slot = e.target.value; else return; draw(); });
    n.addEventListener('click', e => {
      const b = e.target.closest('button'), d = b?.dataset, body = n.parentElement; if (!b) return;
      if ('c' in d) { Object.assign(state, { cat: d.c, slot: '', have: '' }); draw(); } else if ('clear' in d) { state.slot = state.have = ''; draw(); }
      else if (d.i) { const i = getItem(d.i); state.top = body.scrollTop; state.item = i.id; draw(); body.scrollTop = 0; $('h3', box).focus({ preventScroll: true }); if (i.character && i.character !== app.settings.hero) app.setHero(i.character); else show(i); }
      else if ('back' in d) { const was = state.item; state.item = null; app.showroom.stopTrial(); draw(); body.scrollTop = state.top; $(`[data-i="${was}"]`, box)?.focus({ preventScroll: true }); }
      else if ('again' in d) show(getItem(state.item)); else if ('take' in d) { snd('select'); C.take(state.item); } else if ('use' in d) { const i = getItem(state.item); snd('select'); C.use(app.settings.hero, i.slot, d.use || null); }
    });
    this.refresh = what => {
      const i = getItem(state.item); if (what === 'hero' && i) { if (i.character && i.character !== app.settings.hero) { state.item = null; app.showroom.stopTrial(); } else if (!still(i.slot)) { app.showroom.trial ||= trial(i); app.showroom.dress(); } }   // a vitrine repete no personagem novo
      if (['hero', 'bag', 'link', 'name'].includes(what)) draw();
    };
    draw(); return n;
  },
  leave(app) { state.item = null; app.showroom.stopTrial(); },
};
