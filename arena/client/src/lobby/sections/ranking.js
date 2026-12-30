// Ranking global: todas as contas em ordem de honra. A ordem e os números vêm sempre do servidor.
import { el, esc } from '../../dom.js';
import { icon } from '../../icons.js';
import { avatar } from '../../cosmetics/badges.js';
import { emblem } from '../../emblem.js';
import { swap } from '../people.js';
import { num } from './honor.js';
import { CHARACTERS } from '../../../../shared/characters/index.js';

const EVERY = 20000;                                                    // com a tela aberta, a lista se atualiza sozinha
let rows = [], data = null, timer = 0;
export const ordinal = n => `${num(n)}º`;
/** Uma folha chegou: a primeira recomeça a lista, as outras continuam de onde parou. Se alguém mudou de lugar no meio, não aparece duas vezes. */
export function merge(old, page) { if (!page.from) return page.list; const has = new Set(old.map(p => p.id)); return [...old, ...page.list.filter(p => !has.has(p.id))]; }
const row = (p, me) => `<li class="${p.place <= 3 && p.honor > 0 ? `top${p.place}` : ''} ${p.id === me ? 'mine' : ''}"><button data-who="${p.id}" data-f="r${p.id}" style="--c:${CHARACTERS[p.hero]?.colors.main || '#6fd3ff'}"><i class="nth">${ordinal(p.place)}</i>${avatar(p, '')}<b>${esc(p.name)}</b><span class="gr">${emblem(p.rank)}</span><strong>${icon('honor')}${num(p.honor)}</strong></button></li>`;
export default {
  id: 'ranking', label: 'Ranking', title: 'Ranking global', rig: 'wide', hidden: true,
  render(app) {
    const k = app.link, n = el('<div><div class="lists"></div></div>'), box = n.firstElementChild; let more = false;
    const ask = from => k.send({ t: 'ranking', from });
    const draw = () => {
      if (app.offline) return swap(box, `<div class="empty"><b>Aqui não há outras contas</b><p>O Ranking global junta todo mundo que joga pelo endereço do servidor. Esta é a versão de teste, só deste aparelho.</p></div><div class="hallme"><span>Sua honra</span><b>${icon('honor')}${num(app.closet.honor.now)}</b></div>`);
      const off = k.up ? '' : '<p class="note warn">Sem conexão com o servidor. A lista volta junto com ela.</p>'; if (!data) return swap(box, off || '<p class="note">Carregando o Ranking.</p>'); const m = data.me;
      swap(box, `${off}${m ? `<div class="hallme"><span>Sua posição</span><b>${ordinal(m.place)}</b><small>de ${num(data.total)} ${data.total === 1 ? 'conta' : 'contas'}, com ${num(m.honor)} de honra.${m.next ? ` ${m.next.d === 1 ? 'Falta' : 'Faltam'} ${num(m.next.d)} para passar ${esc(m.next.name)}.` : ' Ninguém tem mais que você!'}</small></div>` : ''}
        <ol class="hall">${rows.map(p => row(p, k.me?.id)).join('')}</ol>${rows.length < data.total ? `<button class="btn wide" data-more data-f="more" ${more || !k.up ? 'disabled' : ''}>${more ? 'Carregando' : 'Ver mais'}</button>` : ''}
        <p class="note">Conta a honra total de cada conta. Vitória soma, derrota tira. Honras iguais dividem a posição.</p>`);
    };
    n.addEventListener('click', e => { if (e.target.closest('[data-more]') && ask(rows.length)) { more = true; draw(); } });
    this.refresh = (what, page) => { if (what === 'ranking') { if (page.from && page.from !== rows.length) return; more = false; rows = merge(rows, page); data = page; } if (what === 'link' && k.up) ask(0); if (['ranking', 'link', 'bag'].includes(what)) draw(); };
    // quem já abriu mais folhas não perde o lugar em que está lendo
    clearInterval(timer); timer = setInterval(() => { if (!document.hidden && !more && rows.length <= (data?.size || 50) && k.up) ask(0); }, EVERY); ask(0); draw(); return n;
  },
  leave() { clearInterval(timer); },
};
