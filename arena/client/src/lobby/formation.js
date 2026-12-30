// Bloco da Formação de um personagem: a honra dele e as cinco recompensas, em Personagens. As regras ficam em shared/formation.js.
import { esc } from '../dom.js';
import { icon } from '../icons.js';
import { markOf } from '../cosmetics/frames-form.js';
import { picture, powers } from './goods.js';
import { CHARACTERS, displayName } from '../../../shared/characters/index.js';
import { getItem, titleOf } from '../../../shared/cosmetics.js';
import { STEPS, formOf, giftsOf, raresOf, readyOf, stepState } from '../../../shared/formation.js';

const num = v => v.toLocaleString('pt-BR'), first = (h, hero) => (STEPS.find(s => stepState(h, hero, s.at) === 'ready') || STEPS.find(s => stepState(h, hero, s.at) === 'far') || STEPS.at(-1)).at;
/** O que aparece em cada recompensa. A skin que já saiu do catálogo de prêmios (todas compradas) mostra a primeira mesmo assim. */
const itemOf = (hero, at, bag) => giftsOf(hero, at, bag)[0] || raresOf(hero)[0] || null;
const soon = '<span class="sample soon"><b>?</b></span>';
export const formState = { hero: null, at: 0 };
/** Marcas nos cartões dos personagens: quantas recompensas já abriram e se há alguma esperando. */
export function pips(node, C) { node.querySelectorAll('.foot .card').forEach(c => { const f = formOf(C.honor, c.dataset.h), n = STEPS.filter(s => f.top >= s.at).length, r = readyOf(C.honor, c.dataset.h); let e = c.querySelector('.lv'); if (!f.now && !n) return void e?.remove(); if (!e) c.append(e = Object.assign(document.createElement('i'), { className: 'lv' })); e.textContent = num(f.now); e.dataset.g = n; e.classList.toggle('hot', r > 0); }); }
export function formBox(app) {
  const id = app.hero, C = app.closet, h = C.honor, f = formOf(h, id), bag = C.bag, me = { hero: id, l: C.look(id) }, name = displayName(id); if (formState.hero !== id) Object.assign(formState, { hero: id, at: first(h, id) });
  const at = formState.at, s = STEPS.find(x => x.at === at), i = itemOf(id, at, bag), st = stepState(h, id, at), next = STEPS.find(x => f.top < x.at), off = !C.open || C.waiting ? 'disabled' : '', show = i && (s.kind === 'arrival' || s.kind === 'finish' || s.kind === 'skin'), on = i && C.has(i.id) && C.look(id)[i.slot] === i.id;
  const steps = STEPS.map((x, n) => { const from = n ? STEPS[n - 1].at : 0, k = Math.max(0, Math.min(1, (f.top - from) / (x.at - from))), z = stepState(h, id, x.at), g = itemOf(id, x.at, bag); return `<li data-st="${z}" style="--k:${k}"><button data-step="${x.at}" data-f="st${x.at}" aria-pressed="${x.at === at}" aria-label="${x.name}, ${num(x.at)} de honra${z === 'got' ? ', recebida' : z === 'ready' ? ', pronta' : ''}">${g ? picture(g, me) : soon}<small>${num(x.at)}</small>${z === 'got' ? icon('check') : ''}</button></li>`; }).join('');
  const extra = s.kind === 'card' ? `<em class="also">Vem junto o título “${esc(getItem(`title.m${id.slice(-2)}`).name)}”.</em>` : '';
  return `<section class="form" style="--c:${CHARACTERS[id].colors.main}"><div class="head">${markOf(id, CHARACTERS[id].colors)}<div><h4>Formação</h4><small>${next ? `Faltam ${num(next.at - f.now)} para a próxima` : 'Completa'}</small></div><b>${icon('honor')}${num(f.now)}</b></div><ol class="steps">${steps}</ol>
    <div class="gift" data-st="${st}">${i ? picture(i, me) : soon}<div><small>${s.name}, ${num(at)} de honra</small><b>${esc(i ? titleOf(i) : 'Em breve')}</b><p>${esc(i ? s.kind === 'card' ? 'O fundo do seu perfil.' : i.desc : `A skin rara de ${name} está a caminho.`)}</p>${extra}</div>
      <div class="acts">${st === 'ready' ? `<button class="btn yes" data-form="${at}" data-f="get" ${off}>Receber</button>` : st === 'got' && i ? on ? '<em>Em uso</em>' : `<button class="btn" data-dress data-f="get" ${off}>Usar</button>` : st === 'soon' ? '<em>Guardada para você</em>' : st === 'far' ? `<em>Faltam ${num(at - f.now)}</em>` : ''}${show ? `<button class="btn" data-demo data-f="demo">${icon('play')} Ver</button>` : ''}</div></div>${s.kind === 'skin' && i ? powers(i) : ''}
    <p class="note">Só partidas com ${esc(name)} contam aqui.</p></section>`;
}
/** Botões do bloco. Devolve se o clique era de um deles. */
export function formClick(app, b, draw) {
  const d = b.dataset, C = app.closet, hero = app.hero, item = () => itemOf(hero, formState.at, C.bag);
  if (d.step) { formState.at = +d.step; draw(); } else if (d.form) C.form(hero, +d.form); else if ('dress' in d) { const i = item(); C.use(hero, i.slot, i.id); } else if ('demo' in d) { const i = item(); app.showroom.preview(i.slot, i.id); } else return false; return true;
}
