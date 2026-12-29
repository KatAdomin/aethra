// Passe de batalha: nível da temporada e as duas trilhas. Só aparece no lobby quando shared/season.js estiver com open: true.
import { $, el, esc } from '../../dom.js';
import { icon } from '../../icons.js';
import { ui as snd } from '../../audio.js';
import { swap } from '../people.js';
import { offlineNote, picture } from '../goods.js';
import { num } from './honor.js';
import { SEASON } from '../../../../shared/season.js';
import { LEVELS, TRACKS, levelOf, passState, towards } from '../../../../shared/pass.js';
import { badgeOf, getItem, SLOTS } from '../../../../shared/cosmetics.js';

const NAME = { free: 'Livre', plus: 'Extra' };
export default {
  id: 'pass', label: 'Passe', icon: 'pass', title: 'Passe de batalha', rig: 'wide', hidden: !SEASON.open,
  render(app) {
    const n = el('<div></div>'), C = app.closet, me = () => ({ hero: app.hero, l: C.look(app.hero), b: badgeOf(C.bag) });
    const prize = (r, st, l, t) => { if (!r) return '<td></td>'; const i = r.kind === 'item' && getItem(r.id), what = i ? `${picture(i, me())}<b>${esc(i.name)}</b><small>${esc(SLOTS[i.slot].name)}, exclusivo</small>` : `<i class="${r.kind}">${icon(r.kind === 'gems' ? 'gem' : 'coin')}</i><b>${num(r.n)}</b>`; return `<td data-st="${st}"><div>${what}${st === 'ready' ? `<button class="btn yes sm" data-n="${l.n}" data-t="${t}" data-f="${t}${l.n}" ${C.open && !C.waiting ? '' : 'disabled'}>Receber</button>` : st === 'got' ? '<small>Recebida</small>' : st === 'shut' ? icon('lock') : ''}</div></td>`; };
    const draw = () => {
      const p = C.pass, L = levelOf(p), g = C.honor.gems, short = SEASON.price - g; swap(n, `<div class="lockbox"><p class="lockline"><b>${esc(SEASON.name)}, nível ${L} de ${SEASON.levels}</b></p><u class="meter" style="--k:${towards(p)}"></u><small>${L < SEASON.levels ? `Faltam ${num(SEASON.xp.level - p.xp % SEASON.xp.level)} de experiência para o próximo nível.` : 'Você chegou ao último nível.'}</small>
        ${p.plus ? '' : `<button class="btn wide" data-plus data-f="plus" data-sure="Confirmar" ${short > 0 || !C.open || C.waiting ? 'disabled' : ''}>${icon('gem')} Abrir a trilha extra por ${SEASON.price}</button><small>${short > 0 ? `Você tem ${g} diamantes. Faltam ${short}.` : `Você tem ${g} diamantes.`} Diamantes vêm do Caminho da honra e do passe.</small>`}</div>${offlineNote(app)}
        <table class="pass"><thead><tr><th>Nível</th>${TRACKS.map(t => `<th>${NAME[t]}</th>`).join('')}</tr></thead><tbody>${LEVELS.map(l => `<tr class="${l.n <= L ? 'on' : ''}"><th>${l.n}</th>${TRACKS.map(t => prize(l[t], passState(p, l, t), l, t)).join('')}</tr>`).join('')}</tbody></table>`);
    };
    n.addEventListener('click', e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return; if (d.n) { snd('heal'); C.passTake(+d.n, d.t); } else if ('plus' in d) { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = d.sure; } else { snd('ult'); C.passPlus(); } } });
    this.refresh = what => { if (['bag', 'link', 'hero'].includes(what)) draw(); }; this.spot = body => { const r = $('[data-st=ready]', n); if (r) body.scrollTop = Math.max(0, r.offsetTop - body.clientHeight * 0.4); }; draw(); return n;
  },
};
