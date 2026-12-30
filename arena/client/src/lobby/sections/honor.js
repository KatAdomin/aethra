// Caminho da honra: honra, sequência, moedas e as recompensas que vêm com elas. As regras ficam em shared/honor.js.
import { $, el, esc, portrait } from '../../dom.js';
import { ui as snd } from '../../audio.js';
import { icon } from '../../icons.js';
import { swap } from '../people.js';
import { ALL_FREE, CALL, GEMS, HONOR, LOCKED, PASS_HERO, PRICE, ROAD, STAGES, callReady, hasHero, nextWin, ready, stageState } from '../../../../shared/honor.js';
import { SEASON } from '../../../../shared/season.js';
import { rankFor } from '../../../../shared/rank.js';
import { heroLevel, levelOf } from '../../../../shared/pass.js';
import { formOf } from '../../../../shared/formation.js';
import { displayName } from '../../../../shared/characters/index.js';

export const num = v => v.toLocaleString('pt-BR');
const off = app => !app.closet.open || app.closet.waiting ? 'disabled' : '';
/** Situação de um personagem que ainda não é da conta: preço, quanto falta e o que dá para fazer. */
export function lockBox(app) {
  const id = app.hero, C = app.closet, h = C.honor; if (C.can(id)) return '';
  if (id === PASS_HERO) { const L = levelOf(C.pass) >= heroLevel; return `<div class="lockbox"><p class="lockline">${icon('lock')}<b>Exclusivo do passe ${esc(SEASON.name)}</b></p><button class="btn main wide" data-pass data-f="pass">${icon('pass')} ${L ? 'Receber no passe' : 'Ver o passe'}</button><small>${L ? 'Ele já está esperando por você.' : `Ele chega no nível ${heroLevel}, na trilha livre.`}</small><button class="btn wide" data-try data-f="try">Testar no treino</button></div>`; }
  const R = rankFor(id); if (R) { const top = C.elo.top; return `<div class="lockbox"><p class="lockline">${icon('lock')}<b>Prêmio do ${R.name}</b></p><u class="meter" style="--k:${Math.min(1, top / R.at)}"></u><small>Chegue ao ${R.name} na Ranqueada para liberar. Faltam ${R.at - C.elo.now} de Elo.</small><button class="btn main wide" data-ranked data-f="ranked">${icon('ranked')} Ir para a Ranqueada</button><button class="btn wide" data-try data-f="try">Testar no treino</button></div>`; }
  const can = h.coins >= PRICE, pick = ready(h).find(s => s.kind === 'hero');
  return `<div class="lockbox"><p class="lockline">${icon('lock')}<b>Bloqueado</b></p>
    ${pick ? `<button class="btn main wide" data-gift="${pick.at}" data-f="gift" ${off(app)}>Liberar com a recompensa da honra</button>` : ''}
    <button class="btn wide ${can && !pick ? 'main' : ''}" data-buy data-f="buy" data-sure="Confirmar a compra" ${can ? off(app) : 'disabled'}>${icon('coin')} Comprar por ${num(PRICE)}</button>
    ${can ? '' : `<u class="meter" style="--k:${h.coins / PRICE}"></u><small>Você tem ${num(h.coins)} moedas. Faltam ${num(PRICE - h.coins)}.</small>`}
    <button class="btn wide" data-try data-f="try">Testar no treino</button><button class="link" data-road>A cada ${ROAD.big} de honra você escolhe um personagem</button><button class="link" data-call>${callReady(h) ? 'Sua Chamada está pronta: lute para libertar' : `Chamada: ${h.call} de ${CALL.wins} vitórias`}</button></div>`;
}
/** Compra em dois toques: o primeiro troca o texto do botão pelo de data-sure, o segundo devolve true. */
export function sure(b) {
  if (b.classList.contains('sure')) { b.classList.remove('sure'); return true; } const was = b.innerHTML; b.classList.add('sure'); b.textContent = b.dataset.sure;
  setTimeout(() => { if (b.isConnected && b.classList.contains('sure')) { b.classList.remove('sure'); b.innerHTML = was; } }, 4000); return false;
}
/** Botões do lockBox. Devolve se o clique era de um deles. */
export function lockClick(app, lobby, b) {
  const d = b.dataset; if ('buy' in d) { if (sure(b)) app.closet.buy(app.hero); }
  else if ('gift' in d) app.closet.collect(+d.gift, app.hero); else if ('try' in d) app.train(); else if ('road' in d) lobby.go('honor'); else if ('call' in d) lobby.go('call'); else if ('pass' in d) lobby.go('pass'); else if ('ranked' in d) { app.setMode('ranked'); lobby.go('play'); } else return false; return true;
}

let pick = null;                                                        // recompensa de personagem sendo escolhida
export default {
  id: 'honor', label: 'Caminho da honra', title: 'Caminho da honra', rig: 'wide', hidden: true,
  render(app, lobby) {
    pick = null; const n = el('<div></div>'), box = el('<div class="shelf"></div>'), C = app.closet; n.append(box);
    const state = () => C.open ? app.offline ? '<p class="note">Versão de teste: a honra e as moedas vêm das partidas contra bots e ficam só neste aparelho.</p>' : '' : '<p class="note warn">Sem conexão com o servidor. As recompensas voltam junto com ela.</p>';
    const heroes = () => { const L = Object.keys(C.honor.by).map(id => [id, formOf(C.honor, id).now]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), old = C.honor.old, rows = X => `<ul class="share">${X.map(([id, v]) => `<li><button data-hero="${id}" data-f="h${id}" style="--k:${v / L[0][1]}"><img src="${portrait(id)}" alt=""><b>${esc(displayName(id))}</b><i>${num(v)}</i>${C.formReady(id) ? '<em>Recompensa pronta</em>' : ''}</button></li>`).join('')}</ul>`; return `<h4>Honra por personagem</h4>${L.length ? `${rows(L.slice(0, 4))}${L.length > 4 ? `<details class="how more"><summary>Mais ${L.length - 4}</summary>${rows(L.slice(4))}</details>` : ''}` : ''}${old ? `<p class="note">${num(old)} de honra são de antes da Formação e continuam na soma.</p>` : ''}<p class="note">${L.length ? 'A soma de todos é a sua honra neste caminho.' : 'Cada personagem guarda a própria honra. A soma de todos é a sua honra neste caminho.'}</p>`; };
    const road = () => {
      const h = C.honor, end = STAGES.at(-1)?.at || 1, next = STAGES.find(s => stageState(h, s) === 'far');
      return `<ul class="figs"><li><b>${num(h.now)}</b><span>Honra</span></li><li><b>${num(h.run)}</b><span>${h.run === 1 ? 'Vitória seguida' : 'Vitórias seguidas'}</span></li><li><b>${num(h.coins)}</b><span>Moedas</span></li><li><b>${num(h.gems)}</b><span>${h.gems === 1 ? 'Diamante' : 'Diamantes'}</span></li></ul>
        <p class="note">A próxima vitória vale <b>+${nextWin(h)}</b>. Derrota tira ${HONOR.loss} e zera a sequência. Sua maior honra é ${num(h.top)}, e é ela que abre o caminho: o que já abriu não fecha.</p>${state()}
        ${heroes()}<h4>Recompensas do caminho</h4>
        <ol class="road" style="--done:${Math.min(1, h.top / end)}">${STAGES.map((s, i) => {
          const st = stageState(h, s), hero = s.kind === 'hero', gem = s.kind === 'gems', from = i ? STAGES[i - 1].at : 0, k = s.at === from ? +(h.top >= s.at) : Math.max(0, Math.min(1, (h.top - from) / (s.at - from))), full = hero && !LOCKED.some(id => !hasHero(h, id));
          return `<li data-st="${st}" class="${hero ? 'big' : gem ? 'gem' : ''} ${s === next ? 'next' : ''}" style="--k:${k}"><i></i><b>${num(s.at)}</b><span>${icon(hero ? 'heroes' : gem ? 'gem' : 'coin')}<em>${hero ? 'Personagem à sua escolha' : gem ? `${s.gems} diamantes` : `${num(s.coins)} moedas`}</em></span>${st === 'got' ? '<small>Recebida</small>' : st === 'ready' ? full ? '<small>Guardada para o próximo personagem</small>' : `<button class="btn yes sm" data-get="${s.id}" data-f="g${s.id}" ${off(app)}>${hero ? 'Escolher' : 'Receber'}</button>` : s === next ? `<small>Faltam ${num(s.at - h.top)}</small>` : ''}</li>`;
        }).join('')}</ol>
        <details class="how"><summary>Como funciona</summary><p>A honra vai para o personagem que você mais usou na partida, e a soma de todos abre este caminho. Trocar de personagem não zera a sequência.</p><p>Vitória vale ${HONOR.win} de honra, mais ${HONOR.streak} por vitória seguida. Empate não muda nada. Sair antes do fim conta como derrota.</p><p>${app.offline ? 'Aqui contam as partidas contra bots.' : 'Contam as partidas online abertas, do botão Jogar. Salas com código, treino e bots neste aparelho são amistosos.'} Vale a partida em que você jogou pelo menos 30 segundos.</p><p>${ALL_FREE ? `Todos os personagens já estão liberados. As moedas e as recompensas ficam guardadas na sua conta.` : `As moedas vêm das partidas e do caminho, e compram personagens por ${num(PRICE)} cada.`}</p><p>Diamantes são a moeda rara: ${GEMS.amount} a cada ${GEMS.every} de honra. Eles compram skins na Loja e nunca são vendidos.</p></details>`;
    };
    const choose = () => {
      const L = LOCKED.filter(id => !C.can(id)), id = app.hero;
      return `<button class="back" data-back data-f="back">${icon('prev')} Caminho da honra</button><h3 tabindex="-1">Escolha um personagem</h3><p class="note">Recompensa de ${num(pick)} de honra. Toque em um para ver de perto.</p>
        <ul class="goods">${L.map(x => `<li><button data-see="${x}" data-f="s${x}" aria-pressed="${x === id}"><img src="${portrait(x)}" alt=""><b>${esc(displayName(x))}</b></button></li>`).join('')}</ul>
        <button class="btn main wide" data-take data-f="take" ${C.can(id) ? 'disabled' : off(app)}>${C.can(id) ? 'Escolha um' : `Liberar ${esc(displayName(id))}`}</button>`;
    };
    const draw = () => { if (pick && (stageState(C.honor, { id: pick, at: pick }) !== 'ready' || !LOCKED.some(id => !C.can(id)))) pick = null; swap(box, pick ? choose() : road()); };
    n.addEventListener('click', e => {
      const b = e.target.closest('button'), d = b?.dataset, body = n.parentElement; if (!b) return;
      if (d.get) { const s = STAGES.find(x => String(x.id) === d.get); if (s.kind === 'hero') { pick = s.at; if (C.can(app.hero)) app.setHero(LOCKED.find(id => !C.can(id))); draw(); body.scrollTop = 0; $('h3', box).focus({ preventScroll: true }); } else { snd('heal'); C.collect(s.id); } }
      else if (d.hero) { app.setHero(d.hero); lobby.go('heroes'); } else if (d.see) app.setHero(d.see); else if ('take' in d) { snd('ult'); C.collect(pick, app.hero); } else if ('back' in d) { pick = null; app.home(); draw(); this.spot(body); }
    });
    this.spot = body => { const li = $('.road [data-st=ready]', box) || $('.road .next', box); if (li && !pick) body.scrollTop = li.offsetTop > body.clientHeight * 0.7 ? li.offsetTop - body.clientHeight * 0.4 : 0; };
    this.refresh = what => { if (['bag', 'link', 'hero'].includes(what)) draw(); }; draw(); return n;
  },
  leave() { pick = null; },
};
