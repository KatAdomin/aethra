// Chamada: a cada tantas vitórias, um contra um para libertar um personagem. As regras ficam em shared/honor.js e shared/modes/call.js.
import { $, el, esc, portrait } from '../../dom.js';
import { icon } from '../../icons.js';
import { swap } from '../people.js';
import { CALL, PASS_HERO, callReady, callable } from '../../../../shared/honor.js';
import { RANKS } from '../../../../shared/rank.js';
import { DUEL } from '../../../../shared/modes/call.js';
import { displayName } from '../../../../shared/characters/index.js';

const wins = n => n === 1 ? '1 vitória' : `${n} vitórias`, times = n => String(n).replace('.', ',');
/** A barra: um pedaço por vitória. */
const bar = n => `<u class="wins" aria-hidden="true">${Array.from({ length: CALL.wins }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</u>`;
/** Painel da tela inicial. */
export function callBox(h) {
  const none = !callable(h).length, ok = !none && callReady(h), n = Math.min(CALL.wins, h.call), more = Math.floor(h.call / CALL.wins);
  return { ok, html: `<b>Chamada</b><em>${ok ? more > 1 ? `${more} prontas` : 'Pronta' : `${n}/${CALL.wins}`}</em>${bar(n)}<small>${none ? 'Você já libertou todos' : ok ? 'Toque para libertar um personagem' : `${n === CALL.wins - 1 ? 'Falta' : 'Faltam'} ${wins(CALL.wins - n)} para libertar alguém`}</small>` };
}
export default {
  id: 'call', label: 'Chamada', title: 'Chamada', rig: 'wide', hidden: true,
  render(app, lobby) {
    const n = el('<div></div>'), box = el('<div class="shelf"></div>'), C = app.closet; n.append(box);
    const draw = () => {
      const h = C.honor, L = callable(h), ok = callReady(h), id = L.includes(app.hero) ? app.hero : null, left = CALL.wins - h.call, off = [PASS_HERO, ...RANKS.map(r => r.hero)].filter(x => x && !C.can(x));
      swap(box, `<div class="callhead ${ok ? 'hot' : ''}">${bar(h.call)}<p><b>${ok ? h.call >= CALL.wins * 2 ? `${Math.floor(h.call / CALL.wins)} Chamadas prontas` : 'Chamada pronta' : `${h.call} de ${wins(CALL.wins)}`}</b> ${ok ? 'Escolha quem você quer libertar.' : `${left === 1 ? 'Falta' : 'Faltam'} ${wins(left)} para a próxima.`}</p></div>
        ${C.open ? '' : '<p class="note warn">Sem conexão com o servidor. A Chamada volta junto com ela.</p>'}
        ${L.length ? `<ul class="goods">${L.map(x => `<li><button data-see="${x}" data-f="s${x}" aria-pressed="${x === id}"><img src="${portrait(x)}" alt=""><b>${esc(displayName(x))}</b></button></li>`).join('')}</ul>
        <div class="callgo"><button class="btn main wide" data-fight data-f="fight" ${id && ok && C.open ? '' : 'disabled'}>${!ok ? `${left === 1 ? 'Falta' : 'Faltam'} ${wins(left)}` : id ? `Enfrentar ${esc(displayName(id))}` : 'Escolha um personagem'}</button></div>` : '<p class="note">Não falta ninguém para libertar aqui.</p>'}
        <ul class="rules"><li>Você luta contra ele, um contra um, em um mapa sorteado.</li><li>Cada eliminação vale um ponto. Os dois voltam para a base e a contagem recomeça.</li><li>Com ${DUEL.target} pontos você vence e ele é seu.</li><li>Para ajudar, ele leva ${times(DUEL.power)}× de dano.</li><li>Se você perder ou sair no meio, ele continua bloqueado e a Chamada é gasta.</li></ul>
        <p class="note">${app.offline ? 'Contam as vitórias contra bots neste aparelho.' : 'Contam as vitórias do botão Jogar, inclusive na Ranqueada. Sala com código e treino não contam.'}${off.length ? ` ${esc(off.map(displayName).join(' e '))} ${off.length > 1 ? 'têm caminho próprio' : 'tem caminho próprio'}: veja em Personagens.` : ''}</p>`);
    };
    n.addEventListener('click', e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return; if (d.see) app.setHero(d.see); else if ('fight' in d) app.call(app.hero); });
    this.refresh = what => { if (['bag', 'link', 'hero'].includes(what)) draw(); }; draw(); return n;
  },
};
