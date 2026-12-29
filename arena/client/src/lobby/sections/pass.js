// Passe de batalha: o tema da temporada no topo, o nível e as duas trilhas. Só aparece no lobby quando shared/season.js estiver com open: true.
// Com personagem no tema, a vitrine mostra ele enquanto a tela estiver aberta, e cada recompensa pode ser vista nele com um toque.
import { $, el, esc, portrait } from '../../dom.js';
import { icon } from '../../icons.js';
import { ui as snd } from '../../audio.js';
import { swap } from '../people.js';
import { cardArt } from '../../cosmetics/badges.js';
import { offlineNote, picture, still } from '../goods.js';
import { num, sure } from './honor.js';
import { SEASON } from '../../../../shared/season.js';
import { LEVELS, TRACKS, heroLevel, levelOf, passState, towards } from '../../../../shared/pass.js';
import { badgeOf, getItem, titleOf, SLOTS } from '../../../../shared/cosmetics.js';
import { displayName } from '../../../../shared/characters/index.js';

const NAME = { free: 'Livre', plus: 'Extra' }, H = SEASON.hero, SKIN = getItem(SEASON.look), ALL = LEVELS.flatMap(l => TRACKS.map(t => ({ ...l[t], n: l.n, t })));
const levelFor = id => ALL.find(r => r.id === id), CARD = ALL.map(r => getItem(r.id)).find(i => i?.slot === 'card')?.id || 'card.aurora';
let skin = null;                                                        // roupa que a vitrine mostra: a do prêmio final ou null, a original
export default {
  id: 'pass', label: 'Passe', icon: 'pass', title: 'Passe de batalha', rig: 'wide', hidden: !SEASON.open, gifts: app => app.closet.passGifts,
  render(app) {
    const n = el('<div></div>'), C = app.closet, room = app.showroom, off = () => C.open && !C.waiting ? '' : 'disabled', me = () => ({ hero: H || app.hero, l: H ? { skin } : C.look(app.hero), b: badgeOf(C.bag) });
    const dress = first => { if (H) room.visit({ hero: H, l: { skin, ...first && { arrival: ALL.map(r => getItem(r.id)).find(i => i?.slot === 'arrival')?.id } } }); }; skin = SKIN?.id || null; dress(true);
    const act = (r, st) => st === 'ready' ? `<button class="btn yes sm" data-n="${r.n}" data-t="${r.t}" data-f="${r.t}${r.n}" ${off()}>Receber</button>` : st === 'got' ? '<small>Recebida</small>' : st === 'shut' ? icon('lock') : '';
    const prize = r => {
      if (!r.kind) return '<td></td>'; const st = passState(C.pass, LEVELS[r.n - 1], r.t), i = r.kind === 'item' && getItem(r.id), hero = r.kind === 'hero', see = i || hero;
      const what = hero ? `<img src="${portrait(r.id)}" alt=""><span><b>${esc(displayName(r.id))}</b><small>Personagem novo</small></span>` : i ? `${picture(i, me())}<span><b>${esc(titleOf(i))}</b><small>${esc(SLOTS[i.slot].name)}${i.slot === 'skin' ? ', prêmio final' : ''}</small></span>` : `<i class="${r.kind}">${icon(r.kind === 'gems' ? 'gem' : 'coin')}</i><b>${num(r.n0)}</b>`;
      return `<td data-st="${st}" class="${hero || i?.slot === 'skin' ? 'star' : ''}"><div>${see && (hero || !still(i.slot)) ? `<button class="see" data-see="${r.id}" data-f="v${r.id}" aria-label="Ver ${esc(hero ? displayName(r.id) : titleOf(i))}">${what}</button>` : see ? `<span class="see">${what}</span>` : what}${act(r, st)}</div></td>`;
    };
    /** Personagem e prêmio final, lado a lado: tocar troca a roupa na vitrine. */
    const stars = L => !H ? '' : `<div class="stars">${[[null, displayName(H), heroLevel], ...SKIN ? [[SKIN.id, titleOf(SKIN), levelFor(SKIN.id)?.n]] : []].map(([id, name, at]) => `<button data-wear="${id || ''}" data-f="w${id || ''}" aria-pressed="${id === skin}"><img src="${portrait(H, id)}" alt=""><span><b>${esc(name)}</b><small>${(id ? C.has(id) : C.can(H)) ? id || heroLevel ? 'Já é seu' : 'Liberado' : at <= L ? 'Pronto para receber' : `Nível ${at}`}</small></span></button>`).join('')}</div>`;
    const draw = () => {
      const p = C.pass, L = levelOf(p), g = C.honor.gems, short = SEASON.price - g, put = skin && C.has(skin) ? skin : null, used = app.settings.hero === H && (C.look(H).skin || null) === put;
      swap(n, `<div class="season">${cardArt(CARD, H || app.hero)}<h3>${esc(SEASON.name)}</h3><p>${esc(SEASON.desc)}</p>${stars(L)}</div>
        ${H && C.can(H) && !used ? `<button class="btn main wide" data-play data-f="play" ${off()}>Jogar com ${esc(put ? titleOf(SKIN) : displayName(H))}</button>` : ''}
        <div class="lockbox"><p class="lockline"><b>Nível ${L} de ${SEASON.levels}</b></p><u class="meter" style="--k:${towards(p)}"></u><small>${L < SEASON.levels ? `Faltam ${num(SEASON.xp.level - p.xp % SEASON.xp.level)} de experiência para o próximo nível. Ela vem das partidas ${app.offline ? 'contra bots' : 'online abertas'}.` : 'Você chegou ao último nível.'}</small>
        ${p.plus ? '' : `<button class="btn wide" data-plus data-f="plus" data-sure="Confirmar" ${short > 0 ? 'disabled' : off()}>${icon('gem')} Abrir a trilha extra por ${SEASON.price}</button><small>${short > 0 ? `Você tem ${g} diamantes. Faltam ${short}.` : `Você tem ${g} diamantes.`} Diamantes vêm do Caminho da honra e do passe.</small>`}</div>${offlineNote(app)}
        <table class="pass"><thead><tr><th>Nível</th>${TRACKS.map(t => `<th>${NAME[t]}</th>`).join('')}</tr></thead><tbody>${LEVELS.map(l => `<tr class="${l.n <= L ? 'on' : ''}"><th>${l.n}</th>${TRACKS.map(t => prize({ ...l[t], n: l.n, n0: l[t]?.n, t })).join('')}</tr>`).join('')}</tbody></table>`);
    };
    n.addEventListener('click', e => {
      const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
      if (d.n) { snd('heal'); C.passTake(+d.n, d.t); } else if ('plus' in d) { if (sure(b)) { snd('ult'); C.passPlus(); } }
      else if ('wear' in d) { room.stopTrial(); skin = d.wear || null; dress(); draw(); }
      else if (d.see) { const i = getItem(d.see); if (!i || i.slot === 'skin') { room.stopTrial(); skin = i ? i.id : null; dress(); draw(); } else room.preview(i.slot, i.id); }
      else if ('play' in d) { snd('select'); const put = skin && C.has(skin) ? skin : null; app.setHero(H); if ((C.look(H).skin || null) !== put) C.use(H, 'skin', put); draw(); }
    });
    this.refresh = what => { if (['bag', 'link', 'hero', 'name'].includes(what)) draw(); }; this.spot = body => { const r = $('[data-st=ready]', n); if (r && r.offsetTop > body.clientHeight * 0.8) body.scrollTop = Math.max(0, r.offsetTop - body.clientHeight * 0.4); }; draw(); return n;
  },
  leave(app) { app.showroom.stopTrial(); app.showroom.visit(null); },
};
