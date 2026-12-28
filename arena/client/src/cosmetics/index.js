// Desenho dos cosméticos na cena, na partida e na vitrine. Sem item no espaço, vale o padrão do jogo.
import { CHARACTERS } from '../../../shared/characters/index.js';
import { TRAILS } from './footprints.js';
import { ARRIVALS } from './arrivals.js';
import { FINISHES } from './finishes.js';
import { BADGES } from './badges.js';

const colors = hero => CHARACTERS[hero].colors;
export const makeTrail = (fx, id, hero) => TRAILS[id]?.(fx, colors(hero)) || null;
export function arrive(fx, id, p, hero) { if (ARRIVALS[id]) ARRIVALS[id](fx, p, colors(hero)); else fx.ring(p, '#bfe6ff', 0.3, 1.8, 0.5); }
/** hero: quem eliminou; victim: quem caiu. */
export function finish(fx, id, p, hero, victim, yaw) { if (FINISHES[id]) FINISHES[id](fx, p, colors(hero), yaw); else fx.death(p, colors(victim).main); }
/** Miras são só estilo (.cross em style.css). */
export const AIMS = ['aim.dot', 'aim.ring', 'aim.diagonal'];
export const crosshair = id => `<div class="cross" data-aim="${id || ''}"><i></i><i></i><i></i><i></i><u></u></div>`;
export const DRAWN = [...Object.keys(TRAILS), ...Object.keys(ARRIVALS), ...Object.keys(FINISHES), ...AIMS, ...BADGES];
