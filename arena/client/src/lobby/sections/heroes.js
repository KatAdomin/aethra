import { $, el, cards, markCard, kit } from '../../dom.js';
export default {
  id: 'heroes', label: 'Personagens', icon: 'heroes', title: 'Personagens', rig: 'heroes', bare: true,
  foot: app => cards(app.settings.hero, h => app.closet.look(h)),
  render(app, lobby) {
    const n = el('<div class="kit"></div>'), draw = () => { n.innerHTML = kit(app.settings.hero, app.input.touch) + '<p class="note">Toque em uma habilidade para ver a animação.</p>'; markCard(lobby.node, app.settings.hero); n.parentElement?.scrollTo?.(0, 0); };
    n.addEventListener('click', e => { const d = e.target.closest('[data-d]'); if (d) app.showroom.demo(+d.dataset.d); });
    this.refresh = what => { if (what === 'hero') draw(); }; queueMicrotask(draw); return n;
  },
};
