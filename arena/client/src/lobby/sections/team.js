import { $, el, esc } from '../../dom.js';
import { CONFIG } from '../../../../shared/config.js';
import { badgeOf } from '../../../../shared/cosmetics.js';
import { displayName } from '../../../../shared/characters/index.js';
import { person, button, inviteButton, onAct, swap, crew, leads, isFull, status } from '../people.js';
export default {
  id: 'team', label: 'Equipe', icon: 'team', title: 'Equipe', rig: 'team',
  badge: s => s.invites.length,
  render(app) {
    const me = () => ({ id: app.link.me?.id, name: app.playerName(), hero: app.settings.hero, l: app.closet.look(app.settings.hero), b: badgeOf(app.closet.bag) });
    if (app.offline) return el(`<div><ul class="pals">${person(me(), { acts: '<em>Você</em>' })}</ul><div class="empty"><b>Equipes precisam do servidor</b><p>No jogo hospedado, até ${CONFIG.teamSize} amigos ficam juntos no lobby e entram na partida do mesmo lado.</p></div></div>`);
    const k = app.link, n = el('<div><div class="lists"></div></div>'); let more = null;
    const draw = () => {
      const s = k.social; if (!s) return swap($('.lists', n), `<ul class="pals">${person(me(), { acts: '<em>Você</em>' })}</ul><p class="note">${k.up ? 'Carregando a equipe.' : 'Sem conexão com o servidor. Se ela voltar logo, sua equipe continua montada.'}</p>`);
      const p = crew(app), lead = leads(app), mine = k.me.id, members = p?.members || [{ ...me(), at: 'lobby' }], free = CONFIG.teamSize - members.length, others = s.friends.filter(f => f.at !== 'off' && !members.some(m => m.id === f.id)), busy = p?.members.some(m => m.id !== mine && m.at === 'playing');
      const row = m => { const self = m.id === mine, open = more === m.id && lead && !self; return person(m, { sub: `${self ? '' : '<i></i>'}${esc(displayName(m.hero))}${self ? '' : ` · ${status(m)}`}`, acts: `<em>${[p?.lead === m.id && 'Líder', self && 'Você'].filter(Boolean).join(' · ')}</em>${p && lead && !self ? `<button class="dots" data-act="ui:more" data-id="${m.id}" data-f="more${m.id}" aria-expanded="${open}" aria-label="Mais opções de ${esc(m.name)}">⋯</button>` : ''}`, more: open ? `<div class="extra">${button('Passar liderança', 'party:lead', { id: m.id })}${button('Tirar da equipe', 'party:kick', { id: m.id }, 'danger')}</div>` : '' }); };
      swap($('.lists', n), `${s.invites.length ? `<ul class="pals asks">${s.invites.map(i => person(i.from, { sub: i.n > 1 ? `Equipe de ${i.n}` : 'Chamou você', acts: button('Recusar', 'party:refuse', { p: i.p }) + button('Entrar', 'party:accept', { p: i.p }, 'yes') })).join('')}</ul>${p ? '<p class="note">Ao entrar, você sai da equipe atual.</p>' : ''}` : ''}
        <ul class="pals">${members.map(row).join('')}</ul><p class="note">${free ? `${free} ${free === 1 ? 'vaga livre' : 'vagas livres'}.` : 'Equipe completa.'} ${!p ? 'Convide amigos para entrar na partida juntos, do mesmo lado.' : lead ? 'Quando você começa, quem está no lobby vai junto.' : busy ? 'Sua equipe está em partida.' : `Quem começa a partida é ${esc(members.find(m => m.id === p.lead).name)}.`}</p>
        ${p && (lead || busy) ? `<button class="btn main wide" data-act="ui:quick" data-f="quick">${busy ? 'Entrar na partida da equipe' : 'Jogar com a equipe'}</button>` : ''}${p && lead ? '<button class="btn wide" data-act="ui:create" data-f="create">Criar sala fechada</button>' : ''}
        ${free ? `<h4>Convidar amigos</h4>${others.length ? `<ul class="pals">${others.map(f => person(f, { acts: inviteButton(app, f) })).join('')}</ul>` : `<p class="note">${s.friends.length ? 'Nenhum outro amigo online agora.' : 'Sua lista de amigos está vazia.'}</p>`}<button class="link" data-go="friends">${s.friends.length ? 'Ver lista de amigos' : 'Adicionar amigos'}</button>` : ''}
        ${lead ? `<label class="opt chk"><span>Amigos podem entrar sem convite</span><input type="checkbox" data-open data-f="open" ${k.me.open ? 'checked' : ''}></label>` : ''}${p ? '<button class="btn wide danger" data-act="party:leave" data-f="leave">Sair da equipe</button>' : ''}`);
    };
    n.addEventListener('click', e => { const b = e.target.closest('[data-act^="ui:"]'); if (!b) return; const a = b.dataset.act; if (a === 'ui:more') { more = more === b.dataset.id ? null : b.dataset.id; draw(); } else app.online(a.slice(3)); });
    n.addEventListener('change', e => { if ('open' in e.target.dataset) k.update({ open: e.target.checked }); }); onAct(app, n); this.refresh = draw; draw(); return n;
  },
};
