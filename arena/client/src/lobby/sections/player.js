// Perfil de outra pessoa. O servidor manda só o que ela deixa público.
import { el } from '../../dom.js';
import { icon } from '../../icons.js';
import { button, inviteButton, onAct, status, swap } from '../people.js';
import { banner, numbers, games } from '../dossier.js';
import { prettyId } from './profile.js';

const state = { id: null, back: 'friends', tab: 'sum' };
export default {
  id: 'player', label: 'Perfil', title: 'Perfil', rig: 'wide', hidden: true,
  /** want: { id, back }: de quem é o perfil e para que seção voltar. */
  render(app, lobby, want) {
    if (want) Object.assign(state, { tab: 'sum' }, want); const id = state.id, k = app.link, n = el('<div><button class="back"></button><div class="lists"></div></div>'), box = n.lastElementChild; let p;
    n.firstElementChild.innerHTML = `${icon('prev')} Voltar`; n.firstElementChild.onclick = () => lobby.go(state.back === 'player' ? 'friends' : state.back);
    const ask = () => { if (p === undefined) k.send({ t: 'profile', id }); };
    const acts = () => {
      const s = k.social, f = s?.friends.find(x => x.id === id), party = s?.party?.members.some(m => m.id === id); if (!s || id === k.me?.id) return '';
      if (f) return `<em>Amigos</em>${inviteButton(app, f)}`; const more = party ? '<em>Na equipe</em>' : '';
      return more + (s.in.some(x => x.id === id) ? button('Aceitar pedido', 'friend:accept', { id }, 'yes') : s.out.some(x => x.id === id) ? '<em>Pedido enviado</em>' : button('Adicionar aos amigos', 'friend:add', { id }));
    };
    const draw = () => {
      if (!p) return swap(box, p === null ? '<div class="empty"><b>Não achei essa pessoa</b><p>A conta pode não existir mais.</p></div>' : `<p class="note">${k.up ? 'Carregando o perfil.' : 'Sem conexão com o servidor. O perfil aparece quando ela voltar.'}</p>`);
      const f = k.social?.friends.find(x => x.id === id), r = p.rec, tab = (t, name) => `<button role="tab" data-t="${t}" data-f="t${t}" aria-selected="${t === state.tab}">${name}</button>`, empty = '<div class="empty"><b>Nenhuma partida registrada ainda</b></div>';
      swap(box, `${banner({ ...p, ...f && { name: f.name } }, prettyId(p.id))}<div class="acts wide">${f ? `<small class="st" data-at="${f.at}"><i></i>${status(f)}</small>` : ''}${acts()}</div>
        ${r ? `<div class="tabs" role="tablist">${tab('sum', 'Resumo')}${tab('log', 'Partidas')}</div>${state.tab === 'log' ? p.log.length ? games(p.log) : empty : r.n || r.q ? numbers(r, p.honor, p.elo) : empty}` : `<div class="empty"><b>Números reservados</b><p>${p.closed === 'friends' ? 'Só os amigos desta pessoa veem as estatísticas e as partidas.' : 'Esta pessoa preferiu não mostrar as estatísticas e as partidas.'}</p></div>`}
        <p class="note">Joga desde ${new Date(p.created).toLocaleDateString('pt-BR')}.</p>`);
    };
    box.addEventListener('click', e => { const t = e.target.closest('[data-t]')?.dataset.t; if (t) { state.tab = t; draw(); } }); onAct(app, n);
    this.refresh = (what, data) => { if (what === 'profile') { if (data.id !== id) return; p = data.p; app.showroom.visit(p && { hero: p.hero, l: p.l || {} }); } else if (what === 'link') ask(); draw(); };
    ask(); draw(); return n;
  },
  leave(app) { app.showroom.visit(null); },
};
