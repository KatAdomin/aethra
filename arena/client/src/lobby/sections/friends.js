import { el, esc } from '../../dom.js';
import { showId } from './profile.js';
export default {
  id: 'friends', label: 'Amigos', icon: 'friends', title: 'Amigos', rig: 'wide',
  render(app) {
    const n = el('<div></div>'), draw = () => {
      const k = app.link;
      n.innerHTML = `${showId(app)}<div class="empty"><b>Sua lista está vazia</b><p>Pedidos de amizade ainda não funcionam nesta versão. O seu identificador já é definitivo e é por ele que os amigos vão achar você.</p></div>
        ${app.offline ? '' : `<h4>Jogar com alguém agora</h4><p class="note">Crie uma sala e use “Copiar convite”. Quem abrir o endereço cai com o código já preenchido.</p><button class="btn wide" data-room ${k.up ? '' : 'disabled'}>Criar sala para convidar</button><p class="note">${k.up ? `${k.online} ${k.online === 1 ? 'pessoa conectada' : 'pessoas conectadas'} agora, contando você.` : 'Sem conexão com o servidor.'}</p>`}`;
    };
    n.addEventListener('click', e => { if (e.target.closest('[data-room]')) app.online('create'); }); this.refresh = what => { if (what === 'link') draw(); }; draw(); return n;
  },
};
