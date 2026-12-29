// Loja: catálogo, filtros e página de cada item, com demonstração no personagem da vitrine. Skins custam diamantes, que só se ganham jogando; o resto é gratuito.
import { $, el, esc } from '../../dom.js';
import { ui as snd } from '../../audio.js';
import { icon } from '../../icons.js';
import { swap } from '../people.js';
import { sure } from './honor.js';
import { picture, offlineNote, wearer, still, goalBar, rarity, powers, cost, setOf, TOTAL } from '../goods.js';
import { badgeOf, CATEGORIES, ITEMS, RARITIES, RARITY_IDS, SETS, SLOTS, getItem, listed, priceOf, titleOf } from '../../../../shared/cosmetics.js';
import { SEASON } from '../../../../shared/season.js';
import { displayName } from '../../../../shared/characters/index.js';

const HAVE = [['no', 'Fora do inventário'], ['yes', 'No inventário']];
const state = { cat: 'skin', slot: '', have: '', set: '', rar: '', item: null, top: 0 };
const gems = n => `${n} ${n === 1 ? 'diamante' : 'diamantes'}`;

export default {
  id: 'shop', label: 'Loja', icon: 'shop', title: 'Loja', rig: 'wide',
  /** want: { cat, slot } abre o catálogo já filtrado. */
  render(app, lobby, want) {
    if (want) Object.assign(state, { have: '', slot: '', set: '', rar: '', item: null }, want);
    const n = el('<div></div>'), box = el('<div class="shelf"></div>'), C = app.closet, me = () => ({ hero: app.hero, l: C.look(app.hero), b: badgeOf(C.bag) }); n.append(box);
    const base = i => i.by === 'starter', worn = i => C.look(i.character || app.hero)[i.slot], inUse = i => base(i) ? !worn(i) || worn(i) === i.id : worn(i) === i.id, trial = i => ({ slot: i.slot, item: base(i) ? null : i.id, hero: app.hero });
    const list = () => {
      const c = CATEGORIES.find(x => x.id === state.cat), all = ITEMS.filter(i => i.category === c.id && listed(i, C.bag)), slots = [...new Set(all.map(i => i.slot))], L = all.filter(i => (!state.slot || i.slot === state.slot) && (!state.have || C.has(i.id) === (state.have === 'yes')) && (!state.set || i.set === state.set) && (!state.rar || i.rarity === state.rar)), skins = c.id === 'skin';
      const pick = (key, name, first, L) => `<select data-pick="${key}" data-f="${key}" aria-label="${name}">${[['', first], ...L].map(([v, t]) => `<option value="${v}" ${v === state[key] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
      const tile = i => { const has = C.has(i.id); return `<li><button data-i="${i.id}" data-f="i${i.id}" class="${has ? 'has' : ''}" ${i.rarity ? `data-r="${i.rarity}"` : ''}>${picture(i, me())}<b>${esc(base(i) ? displayName(i.character) : titleOf(i))}</b><small>${i.rarity ? rarity(i) : esc(base(i) ? i.name : SLOTS[i.slot].name)}</small><em>${has ? inUse(i) && (i.slot === 'skin' || SLOTS[i.slot].profile) ? 'Em uso' : base(i) ? 'Já é seu' : 'No inventário' : i.by === 'gems' ? cost(i) : i.by !== 'free' ? 'Recompensa' : 'Grátis'}</em></button></li>`; }, grid = L => `<ul class="goods">${L.map(tile).join('')}</ul>`;
      const bySet = () => SETS.map(s => { const l = L.filter(i => i.set === s.id), { all, mine } = setOf(s.id, C); return l.length ? `<section class="set"><h4>${esc(s.name)}<small>${mine === all.length ? 'Conjunto completo' : `${mine} de ${all.length}`}</small></h4><p>${esc(s.desc)}</p>${grid(l)}</section>` : ''; }).join('') + (L.some(i => i.by === 'pass') ? `<section class="set"><h4>Passe de batalha</h4><p>Só saem do passe, sem custar diamantes.</p>${grid(L.filter(i => i.by === 'pass'))}</section>` : '') + (L.some(base) ? `<section class="set"><h4>Aparências originais</h4>${grid(L.filter(base))}</section>` : '');
      return `${skins ? `<button class="wallet" data-road data-f="road">${icon('gem')}<b>${C.honor.gems}</b><span>${C.honor.gems === 1 ? 'diamante' : 'diamantes'}. Ganhe mais no Caminho da honra.</span></button>` : ''}<p class="note">Você tem ${C.count} de ${TOTAL} itens.${skins ? ' Tocar em uma skin mostra como ela fica, sem pagar.' : c.id === 'other' ? ' Aqui tudo é gratuito. Os marcados como recompensa vêm das partidas.' : ' Aqui tudo é gratuito.'}</p>${offlineNote(app)}
        <div class="tabs" role="tablist">${CATEGORIES.map(x => `<button role="tab" data-c="${x.id}" data-f="c${x.id}" aria-selected="${x === c}">${esc(x.name)}</button>`).join('')}</div>
        ${all.length ? `<div class="sieve">${slots.length > 1 ? `<select data-type data-f="type" aria-label="Tipo">${['', ...slots].map(s => `<option value="${s}" ${s === state.slot ? 'selected' : ''}>${s ? esc(SLOTS[s].name) : 'Todos os tipos'}</option>`).join('')}</select>` : ''}${skins ? pick('set', 'Conjunto', 'Todos os conjuntos', SETS.map(x => [x.id, x.name])) + pick('rar', 'Raridade', 'Todas as raridades', RARITY_IDS.map(r => [r, `${RARITIES[r].name}, ${RARITIES[r].price} diamantes`])) : ''}${pick('have', 'Situação', 'Todos os itens', HAVE)}</div>` : ''}
        ${L.length ? skins ? bySet() : grid(L) : all.length ? '<div class="empty"><b>Nada com esse filtro</b><button class="link" data-clear>Mostrar todos</button></div>' : ''}
        ${c.soon ? `<div class="empty"><b>Conteúdo futuro</b><p>${esc(c.soon)}</p></div>` : ''}`;
    };
    const page = i => {
      const S = SLOTS[i.slot], has = C.has(i.id), use = inUse(i), who = displayName(app.hero), off = !C.open || C.waiting ? 'disabled' : '';
      const price = priceOf(i), short = price - C.honor.gems, S2 = i.set && setOf(i.set, C);
      const pay = () => `<button class="btn main" data-pay data-f="main" data-sure="Confirmar: ${gems(price)}" ${short > 0 ? 'disabled' : off}>${icon('gem')} Comprar por ${price}</button>${short > 0 ? `<u class="meter" style="--k:${C.honor.gems / price}"></u><small class="note">Você tem ${gems(C.honor.gems)}. ${short === 1 ? 'Falta 1.' : `Faltam ${short}.`}</small><button class="btn" data-road data-f="road">Ganhar diamantes</button>` : ''}`;
      const act = !has ? i.by === 'gems' ? pay() : i.by === 'free' ? `<button class="btn main" data-take data-f="main" ${off}>Pegar grátis</button>` : goalBar(i, C.record) || `<p class="note">${esc(i.how || 'Este item é uma recompensa.')}</p>${i.by === 'pass' && SEASON.open ? `<button class="btn main" data-pass data-f="main">${icon('pass')} Ver o passe</button>` : ''}`
        : use ? base(i) ? '' : `<button class="btn" data-use="" data-f="main" ${off}>Tirar</button>` : `<button class="btn main" data-use="${base(i) ? '' : i.id}" data-f="main" ${off}>${wearer(i, who)}</button>`;
      return `<button class="back" data-back data-f="back">${icon('prev')} ${esc(CATEGORIES.find(c => c.id === i.category).name)}</button>
        <div class="good"><div class="shot">${picture(i, me())}</div><div><h3 tabindex="-1">${esc(titleOf(i))}</h3>${rarity(i)}<p>${esc(i.desc)}</p></div></div>${powers(i)}
        <div class="stack">${act}${still(i.slot) ? '' : `<button class="btn" data-again data-f="again">${icon('play')} Ver de novo</button>`}</div>${i.by === 'gems' && !C.can(i.character) ? `<p class="note warn">Você ainda não tem ${esc(displayName(i.character))}. A skin fica guardada até você liberar.</p>` : ''}${offlineNote(app)}
        ${S2 ? `<section class="set"><h4>Conjunto ${esc(S2.set.name)}<small>${S2.mine === S2.all.length ? 'Completo' : `${S2.mine} de ${S2.all.length}`}</small></h4><ul class="kin">${S2.all.map(x => `<li><button data-i="${x.id}" data-f="k${x.id}" class="${C.has(x.id) ? 'has' : ''}" data-r="${x.rarity}" ${x === i ? 'aria-current="true"' : ''} aria-label="${esc(titleOf(x))}, ${RARITIES[x.rarity].name}${C.has(x.id) ? ', no inventário' : ''}">${picture(x)}</button></li>`).join('')}</ul></section>` : ''}
        <dl class="facts"><div><dt>Tipo</dt><dd>${esc(S.name)}</dd></div><div><dt>Serve em</dt><dd>${S.profile ? 'Seu perfil' : i.character ? esc(displayName(i.character)) : 'Todos os personagens'}</dd></div><div><dt>Situação</dt><dd>${!has ? i.by === 'gems' ? gems(price) : i.by !== 'free' ? 'Recompensa' : 'Grátis, fora do inventário' : use ? S.shared || i.slot === 'skin' ? 'Em uso' : `Em uso: ${esc(who)}` : 'No inventário'}</dd></div></dl>
        <p class="note">${esc(S.when)} Não muda vida, dano nem velocidade.</p>
        ${still(i.slot) || i.slot === 'skin' ? '' : `<div class="on-who"><span>Mostrando em <b>${esc(who)}</b></span><button data-turn="-1" data-f="t-" aria-label="Personagem anterior">${icon('prev')}</button><button data-turn="1" data-f="t+" aria-label="Próximo personagem">${icon('next')}</button></div>`}`;
    };
    const draw = () => { const i = getItem(state.item); swap(box, i ? page(i) : list()); };
    const show = i => { if (!still(i.slot)) app.showroom.preview(i.slot, trial(i).item); };
    n.addEventListener('change', e => { const d = e.target.dataset; if (d.pick) state[d.pick] = e.target.value; else if ('type' in d) state.slot = e.target.value; else return; draw(); });
    n.addEventListener('click', e => {
      const b = e.target.closest('button'), d = b?.dataset, body = n.parentElement; if (!b) return;
      if ('c' in d) { Object.assign(state, { cat: d.c, slot: '', have: '', set: '', rar: '' }); draw(); } else if ('clear' in d) { state.slot = state.have = state.set = state.rar = ''; draw(); }
      else if (d.i) { const i = getItem(d.i); if (!state.item) state.top = body.scrollTop; if (state.item === i.id) return; state.item = i.id; draw(); body.scrollTop = 0; $('h3', box).focus({ preventScroll: true }); if (i.character && i.character !== app.hero) app.setHero(i.character); else show(i); }
      else if ('back' in d) { const was = state.item; state.item = null; app.showroom.stopTrial(); draw(); body.scrollTop = state.top; $(`[data-i="${was}"]`, box)?.focus({ preventScroll: true }); }
      else if ('again' in d) show(getItem(state.item)); else if ('road' in d) lobby.go('honor'); else if ('pass' in d) lobby.go('pass'); else if ('pay' in d) { if (sure(b)) { snd('ult'); C.spend(state.item); } } else if ('take' in d) { snd('select'); C.take(state.item); } else if ('use' in d) { const i = getItem(state.item); snd('select'); C.use(app.hero, i.slot, d.use || null); }
    });
    this.refresh = what => {
      const i = getItem(state.item); if (what === 'hero' && i) { if (i.character && i.character !== app.hero) { state.item = null; app.showroom.stopTrial(); } else if (!still(i.slot)) { app.showroom.trial ||= trial(i); app.showroom.dress(); } }   // a vitrine repete no personagem novo
      if (['hero', 'bag', 'link', 'name'].includes(what)) draw();
    };
    draw(); return n;
  },
  leave(app) { state.item = null; app.showroom.stopTrial(); },
};
