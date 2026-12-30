// Personagens: a lista à esquerda, quem foi tocado na base e, embaixo dele, a ficha. Arrastar a cena gira o personagem.
import { $, el, cards, markCard, kit, facts } from '../../dom.js';
import { swap } from '../people.js';
import { lockBox, lockClick } from './honor.js';
import { formBox, formClick, pips } from '../formation.js';
export default {
  id: 'heroes', label: 'Personagens', icon: 'heroes', title: 'Personagens', rig: 'heroes', bare: true, split: true, gifts: app => app.closet.formGifts,
  foot: app => cards(app.hero, h => app.closet.look(h), h => app.closet.can(h)),
  render(app, lobby) {
    const n = el('<div class="dossier"><div class="top"></div><div class="kit"></div><div class="side"><div class="lists"></div><div class="lists"></div></div></div>'), head = $('.top', n), box = $('.kit', n), [lockNode, form] = n.querySelectorAll('.side>div');
    const raise = () => { swap(form, formBox(app)); pips(lobby.node, app.closet); }, lock = () => { raise(); swap(lockNode, lockBox(app)); lobby.node.querySelectorAll('.foot .card').forEach(c => { if (app.closet.can(c.dataset.h)) { c.classList.remove('shut'); c.querySelector('svg')?.remove(); } }); };
    const draw = () => { lock(); head.innerHTML = `${facts(app.hero)}<button class="btn watch" data-mvp>Ver cena de MVP</button>`; box.innerHTML = kit(app.hero, app.input.touch, false) + '<p class="note">Toque em uma habilidade para ver a animação. Arraste a cena para girar.</p>'; markCard(lobby.node, app.hero); lobby.node.querySelector('.foot [aria-checked=true]')?.scrollIntoView({ block: 'nearest' }); n.parentElement?.scrollTo?.(0, 0); };
    n.addEventListener('click', e => { const b = e.target.closest('button'); if (b && (formClick(app, b, raise) || lockClick(app, lobby, b))) return; if (b?.matches('[data-mvp]')) return app.watch(app.hero); const d = e.target.closest('[data-d]'); if (d) app.showroom.demo(+d.dataset.d); });
    this.refresh = what => { if (what === 'hero') { app.showroom.stopTrial(); draw(); } else if (what === 'bag' || what === 'link') lock(); }; queueMicrotask(draw); return n;
  },
  leave(app) { app.showroom.stopTrial(); },
};
