// Personalização: o que cada personagem usa, escolhido entre os itens do inventário.
import { $, el, esc, cards, markCard } from '../../dom.js';
import { ui as snd } from '../../audio.js';
import { icon } from '../../icons.js';
import { swap } from '../people.js';
import { picture, offlineNote, still, rarity, TOTAL } from '../goods.js';
import { CATEGORIES, ITEMS, SLOTS, SLOT_IDS, getItem, listed } from '../../../../shared/cosmetics.js';
import { displayName } from '../../../../shared/characters/index.js';

let slot = null;
const OWN = SLOT_IDS.filter(s => !SLOTS[s].profile);                  // ícone, moldura, cartão e título ficam no Perfil
const REAL = SLOT_IDS.filter(s => ITEMS.some(i => i.slot === s));      // espaços que já têm algum item criado

export default {
  id: 'wardrobe', label: 'Personalização', short: 'Visual', icon: 'wardrobe', title: 'Personalização', rig: 'close',
  foot: app => cards(app.hero, h => app.closet.look(h), h => app.closet.can(h)),
  render(app, lobby) {
    const n = el('<div></div>'), box = el('<div class="shelf"></div>'), C = app.closet; n.append(box);
    const all = () => {
      const id = app.hero, look = C.look(id);
      return `<h3>${esc(displayName(id))}</h3>${offlineNote(app)}<ul class="slots">${OWN.map(s => { const S = SLOTS[s], i = getItem(look[s]); return `<li><button data-slot="${s}" data-f="s${s}" class="${i ? 'on' : ''}"><small>${esc(S.name)}${S.shared ? ', em todos os personagens' : ''}</small><b>${esc(REAL.includes(s) ? i?.name || S.none : 'Conteúdo futuro')}</b>${icon('next')}</button></li>`; }).join('')}</ul>
        <p class="note">Você tem ${C.count} de ${TOTAL} itens. Nenhum muda vida, dano nem velocidade. Ícone, moldura, cartão e título ficam no <button class="link in" data-card>Perfil</button>. O surgimento e a eliminação só dele vêm da <button class="link in" data-form>Formação</button>.</p><button class="btn wide" data-shop data-f="shop">Abrir a Loja</button>`;
    };
    const one = () => {
      const id = app.hero, S = SLOTS[slot], cur = C.look(id)[slot] || null, fits = ITEMS.filter(i => i.slot === slot && listed(i, C.bag) && i.by !== 'starter' && (!i.character || i.character === id)), mine = fits.filter(i => C.has(i.id)), off = !C.open || C.waiting ? 'disabled' : '', cat = CATEGORIES.find(c => c.id === S.category), more = mine.length < fits.length;
      const back = `<button class="back" data-back data-f="back">${icon('prev')} ${esc(displayName(id))}</button><h3 tabindex="-1">${esc(S.name)}</h3>`;
      if (!REAL.includes(slot)) return `${back}<div class="empty"><b>Conteúdo futuro</b><p>${esc(cat.soon)}</p></div>`;
      const opt = (i, name, pic, desc, tag = '') => `<li><button data-put="${i || ''}" data-f="p${i || ''}" aria-pressed="${i === cur}" ${off}>${pic}<span><b>${esc(name)}${tag}</b><small>${esc(desc)}</small></span><em>${i === cur ? 'Em uso' : ''}</em></button></li>`;
      return `${back}<p class="note">${esc(S.when)}</p>${offlineNote(app)}<ul class="items">${opt(null, S.none, picture(slot === 'aim' ? { slot } : getItem(`skin.${id}`)), slot === 'skin' ? 'O visual com que o personagem foi criado.' : 'O que o jogo mostra sem nenhum item.')}${mine.map(i => opt(i.id, i.name, picture(i), i.desc, rarity(i))).join('')}</ul>
        ${fits.length ? '' : `<p class="note">${esc(displayName(id))} ainda não tem outra aparência.</p>`}${still(slot) ? '' : `<button class="btn wide" data-again data-f="again">${icon('play')} Ver de novo</button>`}${more ? `<button class="btn wide" data-shop data-f="shop">${mine.length ? 'Buscar mais na Loja' : 'Ver opções na Loja'}</button>` : ''}`;
    };
    const draw = () => { markCard(lobby.node, app.hero); swap(box, slot ? one() : all()); };
    const show = i => { if (!still(slot)) app.showroom.preview(slot, i); };
    n.addEventListener('click', e => {
      const b = e.target.closest('button'), d = b?.dataset, body = n.parentElement; if (!b) return;
      if (d.slot) { slot = d.slot; draw(); body.scrollTop = 0; $('h3', box).focus({ preventScroll: true }); if (REAL.includes(slot)) show(C.look(app.hero)[slot]); }
      else if ('back' in d) { const was = slot; slot = null; app.showroom.stopTrial(); draw(); $(`[data-slot=${was}]`, box).focus({ preventScroll: true }); }
      else if ('put' in d) { const id = d.put || null; show(id); if (id !== (C.look(app.hero)[slot] || null)) { snd('select'); C.use(app.hero, slot, id); } }
      else if ('again' in d) show(C.look(app.hero)[slot]);
      else if ('form' in d) lobby.go('heroes'); else if ('card' in d) lobby.go('profile', { tab: 'look' }); else if ('shop' in d) lobby.go('shop', slot ? { cat: SLOTS[slot].category, slot } : undefined);
    });
    this.refresh = what => { if (what === 'hero') app.showroom.stopTrial(); if (['hero', 'bag', 'link'].includes(what)) draw(); }; queueMicrotask(draw); return n;
  },
  leave(app) { slot = null; app.showroom.stopTrial(); },
};
