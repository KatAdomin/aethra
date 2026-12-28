import { $, el, esc, portrait } from '../../dom.js';
import { CATEGORIES, ITEMS } from '../../../../shared/cosmetics.js';
import { CHARACTERS, displayName } from '../../../../shared/characters/index.js';

export default {
  id: 'shop', label: 'Loja', icon: 'shop', title: 'Loja', rig: 'wide',
  render(app) {
    let cat = 'skin'; const n = el(`<div><p class="note">Tudo aqui é gratuito e só muda a aparência.</p><div class="tabs" role="tablist">${CATEGORIES.map(c => `<button role="tab" data-c="${c.id}">${esc(c.name)}</button>`).join('')}</div><div class="shelf" role="tabpanel"></div></div>`);
    const draw = () => {
      n.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-selected', b.dataset.c === cat)); const c = CATEGORIES.find(x => x.id === cat), list = ITEMS.filter(i => i.category === cat);
      $('.shelf', n).innerHTML = (list.length ? `<ul class="items">${list.map(i => `<li><button data-h="${i.character}" aria-pressed="${i.character === app.settings.hero}" style="--c:${CHARACTERS[i.character].colors.main}"><img src="${portrait(i.character)}" alt=""><span><b>${esc(i.name)}</b><small>${esc(displayName(i.character))}</small></span><em>Já é seu</em></button></li>`).join('')}</ul>` : '') + `<div class="empty"><b>Conteúdo futuro</b><p>${esc(c.soon)}</p></div>`;
    };
    n.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) { cat = c.dataset.c; draw(); } }); this.refresh = what => { if (what === 'hero') draw(); }; draw(); return n;
  },
};
