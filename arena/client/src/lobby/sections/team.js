import { el, esc, portrait } from '../../dom.js';
import { displayName } from '../../../../shared/characters/index.js';
import { codeForm, bindCode } from './play.js';
export default {
  id: 'team', label: 'Equipe', icon: 'team', title: 'Equipe', rig: 'wide',
  render(app, lobby) {
    const n = el(`<div><div class="mates"></div><p class="note">Equipes que ficam juntas no lobby ainda não funcionam nesta versão.${app.offline ? '' : ' Por enquanto, para jogar junto, use uma sala com código: os jogadores são divididos entre os dois lados.'}</p>${app.offline ? '' : `<button class="btn wide" data-room>Criar sala</button>${codeForm(lobby.code)}`}</div>`);
    const draw = () => { n.querySelector('.mates').innerHTML = `<div class="mate"><img src="${portrait(app.settings.hero)}" alt=""><span><b>${esc(app.playerName())}</b><small>${esc(displayName(app.settings.hero))}</small></span><em>Você</em></div>`; };
    n.addEventListener('click', e => { if (e.target.closest('[data-room]')) app.online('create'); }); bindCode(n, app); this.refresh = what => { if (what !== 'link') draw(); }; draw(); return n;
  },
};
