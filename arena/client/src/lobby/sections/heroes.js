import { $, el, cards, markCard, kit } from '../../dom.js';
import { swap } from '../people.js';
import { lockBox, lockClick } from './honor.js';
export default {
  id: 'heroes', label: 'Personagens', icon: 'heroes', title: 'Personagens', rig: 'heroes', bare: true,
  foot: app => cards(app.hero, h => app.closet.look(h), h => app.closet.can(h)),
  render(app, lobby) {
    const n = el('<div></div>'), top = el('<div class="lists"></div>'), box = el('<div class="kit"></div>'); n.append(top, box); const lock = () => { swap(top, lockBox(app)); lobby.node.querySelectorAll('.foot .card').forEach(c => { if (app.closet.can(c.dataset.h)) { c.classList.remove('shut'); c.querySelector('svg')?.remove(); } }); }, draw = () => { lock(); box.innerHTML = kit(app.hero, app.input.touch).replace('<ul>', '<button class="btn watch" data-mvp>Ver cena de MVP</button><ul>') + '<p class="note">Toque em uma habilidade para ver a animação.</p>'; markCard(lobby.node, app.hero); n.parentElement?.scrollTo?.(0, 0); };
    n.addEventListener('click', e => { const b = e.target.closest('button'); if (b && lockClick(app, lobby, b)) return; if (b?.matches('[data-mvp]')) return app.watch(app.hero); const d = e.target.closest('[data-d]'); if (d) app.showroom.demo(+d.dataset.d); });
    this.refresh = what => { if (what === 'hero') draw(); else if (what === 'bag' || what === 'link') lock(); }; queueMicrotask(draw); return n;
  },
};
