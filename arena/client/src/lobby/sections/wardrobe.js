import { $, el, esc, cards, markCard } from '../../dom.js';
import { CATEGORIES, ITEMS } from '../../../../shared/cosmetics.js';
import { displayName } from '../../../../shared/characters/index.js';

export default {
  id: 'wardrobe', label: 'Personalização', short: 'Visual', icon: 'wardrobe', title: 'Personalização', rig: 'close',
  foot: app => cards(app.settings.hero),
  render(app, lobby) {
    const n = el('<div></div>'), draw = () => {
      const id = app.settings.hero; markCard(lobby.node, id);
      n.innerHTML = `<h3>${esc(displayName(id))}</h3><dl class="slots">${CATEGORIES.filter(c => c.id !== 'other').map(c => { const has = ITEMS.find(i => i.category === c.id && i.character === id); return `<div class="${has ? 'on' : ''}"><dt>${esc(c.slot)}</dt><dd>${has ? `${esc(has.name)}<em>Em uso</em>` : 'Nenhum item disponível'}</dd></div>`; }).join('')}</dl>
        <button class="btn wide" data-pose>Ver apresentação</button><p class="note">Arraste o personagem para girar. Quando houver itens novos, você troca cada espaço por aqui. Nenhum deles muda vida, dano ou velocidade.</p>`;
    };
    n.addEventListener('click', e => { if (e.target.closest('[data-pose]')) app.showroom.pose(); }); this.refresh = what => { if (what === 'hero') draw(); }; queueMicrotask(draw); return n;
  },
};
