// Desenho dos cosméticos na cena, na partida e na vitrine. Sem item no espaço, vale o padrão do jogo.
import { CHARACTERS } from '../../../shared/characters/index.js';
import { TRAILS } from './footprints.js';
import { ARRIVALS as BASE_ARRIVALS } from './arrivals.js';
import { FINISHES as BASE_FINISHES } from './finishes.js';
import { ENTRY, FORM_ARRIVALS } from './arrivals-form.js';
import { FORM_FINISHES } from './finishes-form.js';
import { BADGES } from './badges.js';

const ARRIVALS = { ...BASE_ARRIVALS, ...FORM_ARRIVALS }, FINISHES = { ...BASE_FINISHES, ...FORM_FINISHES };
const colors = hero => CHARACTERS[hero].colors;
export const makeTrail = (fx, id, hero) => TRAILS[id]?.(fx, colors(hero)) || null;
/** ch: o corpo que chega, para os surgimentos em que ele também se move. */
export function arrive(fx, id, p, hero, ch = null) { if (ENTRY[id]) ch?.enter(ENTRY[id]); if (ARRIVALS[id]) ARRIVALS[id](fx, p, colors(hero)); else fx.ring(p, '#bfe6ff', 0.3, 1.8, 0.5); }
/** hero: quem eliminou; victim: quem caiu. */
export function finish(fx, id, p, hero, victim, yaw) { if (FINISHES[id]) FINISHES[id](fx, p, colors(hero), yaw); else fx.death(p, colors(victim).main); }
/** Gestos que têm mais do que o movimento. */
const GESTURES = { 'gesture.swallow'(fx, ch) { fx.follow(ch, 'handR', 1.5, '#b58cff', '#2b1454', 0.03, 0.11, 0.09); fx.gather(ch.root.position.clone().setY(ch.root.position.y - 0.1), 0.9, ['#b58cff', '#4a2b8c'], 1.1); fx.later(1.52, () => { const p = ch.boneWorld('head'); fx.burst(p, '#2b1c46', 10, 1.6, 0.16, 0.5, { dark: true, alpha: 0.8 }); fx.ring(ch.root.position, '#b58cff', 0.3, 1.5, 0.5); }); } };
export const gesture = (fx, id, ch) => GESTURES[id]?.(fx, ch);
/** Miras são só estilo (.cross em style.css). */
export const AIMS = ['aim.dot', 'aim.ring', 'aim.diagonal'];
export const crosshair = id => `<div class="cross" data-aim="${id || ''}"><i></i><i></i><i></i><i></i><u></u></div>`;
export const DRAWN = [...Object.keys(TRAILS), ...Object.keys(ARRIVALS), ...Object.keys(FINISHES), ...AIMS, ...BADGES];
