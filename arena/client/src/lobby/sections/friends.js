import { $, el, esc } from '../../dom.js';
import { showId, prettyId } from './profile.js';
import { person, button, inviteButton, onAct, swap } from '../people.js';
export default {
  id: 'friends', label: 'Amigos', icon: 'friends', title: 'Amigos', rig: 'wide',
  badge: s => s.in.length,
  render(app) {
    if (app.offline) return el(`<div>${showId(app)}<div class="empty"><b>Amizades precisam do servidor</b><p>Esta é a versão de teste. No jogo hospedado dá para procurar pessoas, mandar pedidos e ver quem está online.</p></div></div>`);
    const k = app.link, n = el(`<div><div class="asked lists"></div><div class="top"></div><form class="find name-form"><label>Adicionar por nome ou identificador<input name="q" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24" placeholder="Nome ou ABCD-1234"></label><button class="btn main">Procurar</button></form><div class="found" role="status"></div><div class="all lists"></div></div>`);
    let more = null, found = null;
    const drawFound = () => {
      const s = k.social, who = found?.list || []; if (!found || !s) return swap($('.found', n), '');
      const act = p => s.friends.some(f => f.id === p.id) ? '<em>Já é da lista</em>' : s.out.some(f => f.id === p.id) ? '<em>Pedido enviado</em>' : s.in.some(f => f.id === p.id) ? button('Aceitar', 'friend:accept', { id: p.id }) : button('Adicionar', 'friend:add', { id: p.id });
      swap($('.found', n), who.length ? `<ul class="pals">${who.map(p => person(p, { sub: prettyId(p.id), acts: act(p) })).join('')}</ul>${found.more ? `<p class="note">Mais ${found.more} com esse nome. Peça o identificador para achar a pessoa certa.</p>` : ''}` : `<p class="note">${found.self ? 'Esse identificador é o seu. Mande para quem quiser jogar com você.' : `Não achei “${esc(found.q)}”. O nome precisa estar completo.`}</p>`);
    };
    const draw = () => {
      const s = k.social; swap($('.top', n), showId(app)); drawFound(); swap($('.asked', n), s?.in.length ? `<ul class="pals asks">${s.in.map(p => person(p, { sub: 'Quer fazer amizade', acts: button('Recusar', 'friend:refuse', { id: p.id }) + button('Aceitar', 'friend:accept', { id: p.id }, 'yes') })).join('')}</ul>` : ''); if (!s) return swap($('.all', n), `<p class="note">${k.up ? 'Carregando sua lista.' : 'Sem conexão com o servidor. Sua lista aparece quando ela voltar.'}</p>`);
      const rank = { lobby: 0, train: 1, playing: 2, off: 3 }, list = [...s.friends].sort((a, b) => rank[a.at] - rank[b.at] || (b.seen || 0) - (a.seen || 0) || a.name.localeCompare(b.name)), on = list.filter(f => f.at !== 'off').length;
      const row = f => { const open = more === f.id; return person(f, { acts: `${f.join ? button('Entrar', 'party:join', { id: f.id }) : inviteButton(app, f)}<button class="dots" data-act="ui:more" data-id="${f.id}" data-f="more${f.id}" aria-expanded="${open}" aria-label="Mais opções de ${esc(f.name)}">⋯</button>`, more: open ? `<div class="extra"><span>${prettyId(f.id)}</span>${f.join ? inviteButton(app, f) : ''}<button class="btn sm danger" data-act="friend:remove" data-id="${f.id}" data-f="rm${f.id}" data-sure="Desfazer mesmo?">Desfazer amizade</button></div>` : '' }); };
      swap($('.all', n), `${list.length ? `<h4>${on} de ${list.length} online</h4><ul class="pals">${list.map(row).join('')}</ul>` : '<div class="empty"><b>Sua lista está vazia</b><p>Procure alguém acima ou mande seu identificador para quem joga com você.</p></div>'}
        ${s.out.length ? `<h4>Pedidos enviados</h4><ul class="pals">${s.out.map(p => person(p, { sub: 'Esperando resposta', acts: button('Cancelar', 'friend:cancel', { id: p.id }) })).join('')}</ul>` : ''}`);
    };
    $('form', n).addEventListener('submit', e => { e.preventDefault(); const q = $('[name=q]', n).value.trim(); if (!q) return $('[name=q]', n).focus(); if (!k.send({ t: 'find', q })) { found = null; swap($('.found', n), '<p class="note">Sem conexão com o servidor.</p>'); } });
    n.addEventListener('click', e => { const b = e.target.closest('[data-act="ui:more"]'); if (b) { more = more === b.dataset.id ? null : b.dataset.id; draw(); } }); onAct(app, n);
    this.refresh = (what, data) => { if (what === 'found') { found = data; drawFound(); } else draw(); }; draw(); return n;
  },
};
