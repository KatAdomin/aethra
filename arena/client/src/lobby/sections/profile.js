import { $, el, esc, portrait, copy } from '../../dom.js';
import { toast } from '../../toast.js';
import { displayName } from '../../../../shared/characters/index.js';

export const prettyId = id => `${id.slice(0, 4)}-${id.slice(4)}`;
/** Linha com o identificador e o botão de copiar (tratado no lobby, para valer em qualquer seção). */
export function showId(app) {
  const me = app.link.me; if (me) return `<div class="pid"><small>Seu identificador</small><b>${prettyId(me.id)}</b><button class="btn" data-copyid>Copiar</button></div>`;
  return `<div class="pid"><small>Seu identificador</small><p>${app.offline ? 'Aparece no jogo hospedado, onde existe servidor.' : 'Aparece assim que o servidor responder.'}</p></div>`;
}
export const copyId = async app => { const id = prettyId(app.link.me.id); await copy(id) ? toast('Identificador copiado.', { kind: 'good' }) : toast(`Não consegui copiar. O identificador é ${id}.`, { time: 8000 }); };
export default {
  id: 'profile', label: 'Perfil', title: 'Perfil', rig: 'bust', hidden: true,
  render(app) {
    const n = el(`<div><form class="name-form"><label>Nome de exibição<input name="nick" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Jogador" value="${esc(app.settings.name)}"></label><button class="btn main">Salvar</button></form><div class="more"></div></div>`);
    const draw = () => {
      const me = app.link.me, where = app.offline ? 'Versão de teste: seu nome e seu personagem ficam só neste aparelho.' : !me ? 'Sem conexão com o servidor. O que você mudar aqui é enviado quando ela voltar.' : !me.saved ? 'Este servidor não está conseguindo gravar perfis. Seus dados podem sumir quando ele reiniciar.' : 'Sua conta fica ligada a este navegador. Se você limpar os dados do site, ela se perde.';
      $('.more', n).innerHTML = `${showId(app)}<dl class="facts"><div><dt>Personagem escolhido</dt><dd><img src="${portrait(app.settings.hero, app.closet.look(app.settings.hero).skin)}" alt="">${esc(displayName(app.settings.hero))}</dd></div>${me ? `<div><dt>Conta criada em</dt><dd>${new Date(me.created).toLocaleDateString('pt-BR')}</dd></div>` : ''}</dl><p class="note">${where}</p><div class="empty"><b>Estatísticas</b><p>Vitórias, eliminações e histórico ainda não são registrados.</p></div>`;
    };
    $('form', n).addEventListener('submit', e => { e.preventDefault(); const i = $('[name=nick]', n); app.rename(i.value); i.blur(); });
    this.refresh = what => { if (what === 'name' && document.activeElement !== $('[name=nick]', n)) $('[name=nick]', n).value = app.settings.name; draw(); }; draw(); return n;
  },
};
