// O próprio perfil: números, partidas, aparência do cartão e dados da conta.
import { $, el, esc, copy } from '../../dom.js';
import { icon } from '../../icons.js';
import { ui as snd } from '../../audio.js';
import { toast } from '../../toast.js';
import { swap } from '../people.js';
import { banner, numbers, games } from '../dossier.js';
import { picture, offlineNote, goalBar } from '../goods.js';
import { ITEMS, SLOTS, SLOT_IDS, badgeOf, getItem } from '../../../../shared/cosmetics.js';
import { PASS, passProblem } from '../../../../shared/login.js';
import { MIN_TIME } from '../../../../shared/record.js';

export const prettyId = id => `${id.slice(0, 4)}-${id.slice(4)}`;
/** Linha com o identificador e o botão de copiar (tratado no lobby, para valer em qualquer seção). */
export function showId(app) {
  const me = app.link.me; if (me) return `<div class="pid"><small>Seu identificador</small><b>${prettyId(me.id)}</b><button class="btn" data-copyid>Copiar</button></div>`;
  return `<div class="pid"><small>Seu identificador</small><p>${app.offline ? 'Aparece no jogo hospedado, onde existe servidor.' : 'Aparece assim que o servidor responder.'}</p></div>`;
}
export const copyId = async app => { const id = prettyId(app.link.me.id); await copy(id) ? toast('Identificador copiado.', { kind: 'good' }) : toast(`Não consegui copiar. O identificador é ${id}.`, { time: 8000 }); };

const TABS = [['sum', 'Resumo'], ['log', 'Partidas'], ['look', 'Cartão'], ['acc', 'Conta']], MINE = SLOT_IDS.filter(s => SLOTS[s].profile), VIEW = [['all', 'Todo mundo'], ['friends', 'Só amigos'], ['none', 'Ninguém']];
const state = { tab: 'sum', slot: null, acc: '' };

export default {
  id: 'profile', label: 'Perfil', title: 'Perfil', rig: 'bust', hidden: true,
  /** want: { tab } abre direto em uma aba. */
  render(app, lobby, want) {
    if (want) Object.assign(state, { slot: null }, want);
    const n = el('<div><div class="lists head"></div><div class="tabs" role="tablist"></div><div class="lists body2"></div></div>'), C = app.closet, k = app.link; let log = null, asked = 0;
    const me = () => ({ hero: app.hero, l: C.look(app.hero), b: badgeOf(C.bag), name: app.playerName() });
    const counts = app.offline ? 'Contam as partidas contra bots, guardadas só neste aparelho.' : 'Contam as partidas online. Treino e partidas contra bots neste aparelho ficam de fora.';
    const none = (t, more = '') => `<div class="empty"><b>${t}</b><p>${counts} É preciso jogar pelo menos ${MIN_TIME} segundos.</p>${more}</div>`, off = () => '<p class="note">Sem conexão com o servidor. Seus números aparecem quando ela voltar.</p>';
    const ask = () => { if (app.offline) log = C.record.log; else if (k.me && k.send({ t: 'profile', id: k.me.id })) asked = performance.now(); };
    const tabs = {
      sum: () => { const r = C.record; return !r ? off() : r.n || r.q ? `${numbers(r, C.honor, C.elo)}<p class="note">${counts}</p>` : none('Nenhuma partida registrada ainda', '<button class="link" data-go="play">Escolher um modo</button>'); },
      log: () => log ? log.length ? games(log) : none('Nenhuma partida registrada ainda', '<button class="link" data-go="play">Escolher um modo</button>') : k.up ? '<p class="note">Carregando suas partidas.</p>' : off(),
      look: () => state.slot ? one() : `${offlineNote(app)}<ul class="slots">${MINE.map(s => { const i = getItem(C.look(app.hero)[s]); return `<li><button data-slot="${s}" data-f="s${s}" class="${i ? 'on' : ''}"><small>${esc(SLOTS[s].name)}</small><b>${esc(i?.name || SLOTS[s].none)}</b>${icon('next')}</button></li>`; }).join('')}</ul><p class="note">Quem abrir seu perfil vê estas escolhas. Títulos e algumas peças são recompensas de partidas ou da Formação de cada personagem.</p>`,
      acc: () => { const a = k.me, where = app.offline ? 'Versão de teste: seu nome, seu personagem e seus números ficam só neste aparelho.' : !a ? 'Sem conexão com o servidor. O nome que você mudar aqui é enviado quando ela voltar.' : !a.saved ? 'Este servidor não está conseguindo gravar perfis. Seus dados podem sumir quando ele reiniciar.' : 'Sua conta está salva. Entre com o mesmo nome e senha em qualquer aparelho.';
        return `${showId(app)}${a ? `<label class="opt"><span>Quem vê seus números e partidas</span><select data-show data-f="show">${VIEW.map(([v, t]) => `<option value="${v}" ${v === a.show ? 'selected' : ''}>${t}</option>`).join('')}</select></label><p class="note">Nome, identificador, personagem, cartão e a honra no Ranking são sempre visíveis.</p><dl class="facts">${a.login ? `<div><dt>Nome para entrar</dt><dd>${esc(a.login)}</dd></div>` : ''}<div><dt>Conta criada em</dt><dd>${new Date(a.created).toLocaleDateString('pt-BR')}</dd></div></dl>` : ''}<p class="note">${where}</p>${a?.login ? state.acc === 'out' ? '<div class="empty"><b>Sair da conta?</b><p>Para voltar, você vai precisar do nome e da senha.</p></div><div class="duo"><button class="btn danger" data-out="yes" data-f="oy">Sair</button><button class="btn" data-out="no" data-f="on">Ficar</button></div>' : `<div class="duo"><button class="btn" data-key data-f="key" aria-expanded="${state.acc === 'key'}">Trocar senha</button><button class="btn" data-out="ask" data-f="oa">Sair da conta</button></div>` : ''}`; },
    };
    const one = () => {
      const s = state.slot, S = SLOTS[s], cur = C.look(app.hero)[s] || null, all = ITEMS.filter(i => i.slot === s), mine = all.filter(i => C.has(i.id)), locked = all.filter(i => i.goal && !C.has(i.id)), shop = all.some(i => i.by === 'free' && !C.has(i.id)), no = !C.open || C.waiting ? 'disabled' : '', m = me();
      const opt = (id, name, pic, desc) => `<li><button data-put="${id || ''}" data-f="p${id || ''}" aria-pressed="${id === cur}" ${no}>${pic}<span><b>${esc(name)}</b><small>${esc(desc)}</small></span><em>${id === cur ? 'Em uso' : ''}</em></button></li>`;
      return `<button class="back" data-back data-f="back">${icon('prev')} Cartão</button><h3 tabindex="-1">${esc(S.name)}</h3><p class="note">${esc(S.when)}</p>${offlineNote(app)}<ul class="items">${opt(null, S.none, picture({ slot: s }, m), 'O que aparece sem nenhum item.')}${mine.map(i => opt(i.id, i.name, picture(i, m), i.desc)).join('')}</ul>
        ${shop ? '<button class="btn wide" data-shop data-f="shop">Pegar mais na Loja</button>' : ''}${locked.length ? `<h4>Para conquistar</h4><ul class="items goals">${locked.map(i => `<li><div>${picture(i, m)}<span><b>${esc(i.name)}</b>${goalBar(i, C.record)}</span></div></li>`).join('')}</ul>` : ''}`;
    };
    const form = el(`<form class="name-form"><label>Nome de exibição<input name="nick" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Jogador" value="${esc(app.settings.name)}"></label><button class="btn main">Salvar</button></form>`), box = $('.body2', n); form.hidden = true; box.before(form);
    const lock = el(`<form class="pass-form" novalidate hidden><input name="user" autocomplete="username" hidden><label>Senha atual<input name="old" type="password" maxlength="${PASS.max}" autocomplete="current-password"></label><label>Senha nova<input name="pass" type="password" maxlength="${PASS.max}" autocomplete="new-password"></label><p class="err" role="alert"></p><button class="btn main wide">Trocar senha</button></form>`), wrong = t => { $('.err', lock).textContent = t; }; box.after(lock);
    lock.addEventListener('input', () => wrong('')); lock.addEventListener('submit', e => { e.preventDefault(); const no = lock.old.value ? passProblem(lock.pass.value, k.me?.login) : 'Escreva a senha atual.'; if (no) return wrong(no); if (!k.up || !k.send({ t: 'pass', old: lock.old.value, pass: lock.pass.value })) return wrong('Sem conexão com o servidor.'); $('.btn', lock).disabled = true; });
    form.addEventListener('submit', e => { e.preventDefault(); app.rename(form.nick.value); form.nick.blur(); });
    const draw = () => {
      swap($('.head', n), banner(me(), k.me ? prettyId(k.me.id) : '')); swap($('.tabs', n), TABS.map(([id, t]) => `<button role="tab" data-t="${id}" data-f="t${id}" aria-selected="${id === state.tab}">${t}</button>`).join('')); form.hidden = state.tab !== 'acc'; lock.hidden = state.tab !== 'acc' || state.acc !== 'key' || !k.me?.login;
      if (state.tab === 'log' && !log) ask(); swap(box, tabs[state.tab]());
    };
    n.addEventListener('change', e => { if ('show' in e.target.dataset && !k.update({ show: e.target.value })) { toast('Sem conexão com o servidor.', { kind: 'bad' }); box.drawn = null; draw(); } });
    n.addEventListener('click', e => {
      const b = e.target.closest('button'), d = b?.dataset, body = n.parentElement; if (!b) return;
      if ('key' in d) { state.acc = state.acc === 'key' ? '' : 'key'; draw(); if (!lock.hidden) { lock.user.value = k.me.login; lock.old.focus(); } }
      else if (d.out) { if (d.out === 'yes') return app.signOut(); state.acc = d.out === 'ask' ? 'out' : ''; draw(); }
      else if (d.t) { Object.assign(state, { tab: d.t, slot: null, acc: '' }); if (d.t === 'log' && !app.offline && performance.now() - asked > 3000) ask(); draw(); }
      else if (d.slot) { state.slot = d.slot; draw(); body.scrollTop = body.clientHeight < 520 ? $('.back', box).offsetTop - $('.head', n).offsetTop : 0; $('h3', box).focus({ preventScroll: true }); }
      else if ('back' in d) { const was = state.slot; state.slot = null; draw(); $(`[data-slot=${was}]`, box).focus({ preventScroll: true }); }
      else if ('put' in d) { const id = d.put || null; if (id !== (C.look(app.hero)[state.slot] || null)) { snd('select'); C.use(app.hero, state.slot, id); } }
      else if ('shop' in d) lobby.go('shop', { cat: 'other', slot: state.slot });
    });
    this.refresh = (what, data) => { if (what === 'passed') { $('.btn', lock).disabled = false; if (data.error) return wrong(data.error); lock.reset(); state.acc = ''; toast('Senha trocada. Os outros aparelhos vão pedir a senha nova.', { kind: 'good', time: 6000 }); } if (what === 'link') $('.btn', lock).disabled = false; if (what === 'profile') { if (data.id !== k.me?.id || !data.p) return; log = data.p.log; } if (what === 'name' && document.activeElement !== form.nick) form.nick.value = app.settings.name; if (what === 'link' && k.up && state.tab === 'log') log = null; draw(); };
    draw(); return n;
  },
  leave() { state.slot = null; state.acc = ''; },
};
