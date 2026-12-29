// Peças do perfil: ícones e molduras em SVG, cartões em CSS (.pcard em lobby.css). Títulos são só texto.
// Aqui se desenha; o catálogo e as regras ficam em shared/cosmetics.js.
import { esc, portrait } from '../dom.js';
import { getItem } from '../../../shared/cosmetics.js';
import { CHARACTERS, displayName } from '../../../shared/characters/index.js';

const at = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 360, i)).join('');
const petal = (r, w, l) => `M32 ${32 - r}q${w} ${-l * 0.55} 0 ${-l}q${-w} ${l * 0.45} 0 ${l}`;
const box = c => `<path d="M0 0h64v64H0z" fill="${c}"/>`;
const ICONS = {
  'icon.gate': `${box('#f0a37c')}<circle cx="32" cy="34" r="17" fill="#ffd9a8"/><path d="M0 52h64v12H0z" fill="#5c3047"/><path d="M8 14q24 7 48 0l-2 8q-22 5-44 0z" fill="#b8322d"/><path d="M14 28h36v5H14zM18 20h6v34h-6zM40 20h6v34h-6z" fill="#d8473d"/><path d="M29 21h6v9h-6z" fill="#8c211f"/>`,
  'icon.moon': `${box('#27235c')}<path d="M41 10a22 22 0 1 0 11 33A19 19 0 1 1 41 10z" fill="#f8ecc4"/><path d="M4 47q8-8 16-2 8-7 15 1 7-3 10 3H4z" fill="#6a62b4"/><path d="M28 56q7-7 14-2 7-6 14 2z" fill="#8f87d4"/><circle cx="48" cy="18" r="1.8" fill="#f8ecc4"/><circle cx="55" cy="29" r="1.3" fill="#f8ecc4"/>`,
  'icon.wave': `${box('#cfe6ee')}<path d="M0 64V40Q8 12 32 12q20 0 24 15-8-7-15-3-9 6-3 15 8 10 26 8v17z" fill="#22588f"/><path d="M0 64V50Q10 26 30 24q-9 9-3 20 9 14 37 12v8z" fill="#3b86c4"/><path d="M56 27q-8-7-15-3-3 2-4 5-5-8 1-12 9-5 18 10z" fill="#fff"/><path d="M0 58q16-9 32 0t32 0v6H0z" fill="#e9f5fa"/>`,
  'icon.fan': `${box('#3d2450')}${at(9, (_, i) => `<path d="M32 54 ${32 + 34 * Math.sin((i - 4.5) * 0.3)} ${54 - 42 * Math.cos((i - 4.5) * 0.3)}A42 42 0 0 1 ${32 + 34 * Math.sin((i - 3.5) * 0.3)} ${54 - 42 * Math.cos((i - 3.5) * 0.3)}z" fill="${i % 2 ? '#e8576a' : '#ff8f8a'}"/>`)}<path d="M32 54 20.5 34A23 23 0 0 1 43.5 34z" fill="#ffe3c2"/><circle cx="32" cy="54" r="3.6" fill="#f3c55f"/>`,
  'icon.lantern': `${box('#1e2147')}<circle cx="32" cy="35" r="27" fill="#4a3358"/><path d="M31 0h2v12h-2z" fill="#c9b48c"/><path d="M22 11h20v5H22zM22 50h20v5H22z" fill="#5a2430"/><path d="M22 16h20q12 17 0 34H22Q10 33 22 16z" fill="#ff9d45"/><path d="M28 16h8q5 17 0 34h-8q-5-17 0-34z" fill="#ffd889"/><path d="M16 27h32M14.5 34h35M16 41h32" stroke="#d9702d" stroke-width="1.6"/><path d="M31 55h2v8h-2z" fill="#d8473d"/>`,
  'icon.blossom': `${box('#5d7f6b')}${at(5, a => `<path d="${petal(3, 21, 25)}" transform="rotate(${a} 32 32)" fill="#ffc4d4"/><path d="M32 27v-9" transform="rotate(${a} 32 32)" stroke="#e76f92" stroke-width="2.2"/>`)}<circle cx="32" cy="32" r="5" fill="#f3c55f"/>`,
  'icon.sun': `${box('#2f6f7a')}${at(10, a => `<path d="M32 1 37 15H27z" transform="rotate(${a} 32 32)" fill="#ffb54a"/>`)}<circle cx="32" cy="32" r="14.5" fill="#ffcf5a"/><path d="M32 17.5a14.5 14.5 0 0 1 0 29 18 18 0 0 0 0-29z" fill="#ff9d45"/>`,
  'icon.blades': `${box('#2a2f45')}${[45, -45].map(a => `<g transform="rotate(${a} 32 32)"><path d="M29.5 2 32-3l2.5 5v38h-5z" fill="#e6ecf5"/><path d="M32-3l2.5 5v38H32z" fill="#a9b7cd"/><path d="M24 40h16v4H24z" fill="#f3c55f"/><path d="M29.5 44h5v15h-5z" fill="#c23b46"/></g>`).join('')}`,
  'icon.comet': `${box('#161a45')}<path d="M4 50Q26 40 42 21l5 5Q30 46 4 50z" fill="#7b8dff"/><path d="M14 45q18-9 29-23l3 3Q32 40 14 45z" fill="#d5dcff"/><circle cx="46" cy="21" r="8" fill="#fff3c4"/><circle cx="46" cy="21" r="4.500" fill="#fff"/><circle cx="14" cy="15" r="1.800" fill="#fff"/><circle cx="27" cy="9" r="1.200" fill="#fff"/><circle cx="52" cy="46" r="1.600" fill="#fff"/>`,
  'icon.knot': `${box('#7c2430')}<g fill="none" stroke-linejoin="round"><path d="M32 30C12 10 6 28 18 32s28-2 28-4S58 10 32 30zM30 34 20 56M34 34l10 22" stroke="#ffcf5a" stroke-width="5.5"/></g><circle cx="32" cy="31" r="5" fill="#fff1c9"/>`,
};
const rope = at(20, a => `<ellipse cx="50" cy="4.5" rx="8.5" ry="3.6" transform="rotate(${a} 50 50) rotate(24 50 4.5)" fill="#e8c88f" stroke="#7a4d2c" stroke-width="1.3"/>`);
/** Molduras num quadro de 100; passam um pouco da borda do ícone. */
const FRAMES = {
  'frame.line': '<path d="M1.5 1.500h97v97h-97z" fill="none" stroke="#f6eee0" stroke-width="3"/>',
  'frame.corner': `<g fill="none" stroke="#f6eee0" stroke-width="6">${at(4, a => `<path d="M-1 26V-1h27" transform="rotate(${a} 50 50)"/>`)}</g>`,
  'frame.brush': '<path d="M-4 -2 38-5 103-3 104 40 101 104 52 102-5 105-3 60zM5 5 3 58 6 95l45-2 43 2 1-52L93 4 40 6z" fill="#120d26" fill-rule="evenodd"/><path d="M-4-2 38-5 24 3 5 5 4 30zM103 62l-2 42-34-1 27-8z" fill="#d8473d"/>',
  'frame.rope': `<path d="M2 2h96v96H2z" fill="none" stroke="#7a4d2c" stroke-width="9"/><path d="M2 2h96v96H2z" fill="none" stroke="#e8c88f" stroke-width="6.5"/><path d="M2 2h96v96H2z" fill="none" stroke="#8d5c36" stroke-width="6.5" stroke-dasharray="2 6"/>${[[2, 2], [98, 2], [2, 98], [98, 98]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#e8c88f" stroke="#7a4d2c" stroke-width="1.6"/>`).join('')}`,
  'frame.petals': `<path d="M2 2h96v96H2z" fill="none" stroke="#ff9fbd" stroke-width="3"/>${[[4, 96], [96, 4]].map(([x, y]) => `<g transform="translate(${x} ${y})">${at(5, a => `<path d="M0-2q9-8 0-15-9 7 0 15" transform="rotate(${a})" fill="#ffc4d4" stroke="#e76f92" stroke-width="1"/>`)}<circle r="3" fill="#f3c55f"/></g>`).join('')}<path d="M88 92q9-8 13 2-9 6-13-2zM74 97q7-6 10 1-7 5-10-1zM12 8q-9 8-13-2 9-6 13 2zM26 3q-7 6-10-1 7-5 10 1z" fill="#ffc4d4"/>`,
  'frame.comet': `<path d="M96 14V98H2V2H78" fill="none" stroke="#4a59d9" stroke-width="6" stroke-linecap="round"/><path d="M97 40V98H2V2H78" fill="none" stroke="#c6d0ff" stroke-width="2.400" stroke-linecap="round"/><path d="m90-6 3.500 9.500L103 7l-9.500 3.500L90 20l-3.500-9.500L77 7l9.500-3.500z" fill="#fff3c4"/>`,
  'frame.gold': '<path d="M0 0h100v100H0z" fill="none" stroke="#8a5a14" stroke-width="8"/><path d="M0 0h100v100H0z" fill="none" stroke="#f3c55f" stroke-width="5"/><path d="M6.5 6.500h87v87h-87z" fill="none" stroke="#ffe9a8" stroke-width="1.6"/><path d="M50-9 59 0l-9 9-9-9zM50 91l9 9-9 9-9-9zM-9 50 0 41l9 9-9 9zM91 50l9-9 9 9-9 9z" fill="#ffe9a8" stroke="#8a5a14" stroke-width="1.5"/>',
};
export const CARDS = ['card.map01', 'card.map02', 'card.map03', 'card.map04', 'card.waves', 'card.rays', 'card.slashes', 'card.aurora'];
export const BADGES = [...Object.keys(ICONS), ...Object.keys(FRAMES), ...CARDS];

const svg = (inner, v) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${inner}</svg>`;
/** Ícone com moldura. p: { hero, l: aparência, b: { icon, frame } }. Sem ícone escolhido, é o retrato do personagem com a skin dele. */
export const avatar = (p, alt = displayName(p.hero)) => `<span class="ava" style="--c:${CHARACTERS[p.hero]?.colors.main || '#6fd3ff'}" role="img" aria-label="${esc(alt)}">${ICONS[p.b?.icon] ? svg(ICONS[p.b.icon], 64) : `<img src="${portrait(p.hero, p.l?.skin)}" alt="">`}${FRAMES[p.b?.frame] ? `<i>${svg(FRAMES[p.b.frame], 100)}</i>` : ''}</span>`;
/** Fundo do perfil. */
export const cardArt = (id, hero) => `<span class="pcard-art" data-card="${CARDS.includes(id) ? id : ''}" style="--c:${CHARACTERS[hero]?.colors.main || '#6fd3ff'}${/^card\.map/.test(id) && CARDS.includes(id) ? `;background-image:url(${new URL(`../../assets/maps/${id.slice(5)}.webp`, import.meta.url).href})` : ''}"></span>`;
export const titleText = id => getItem(id)?.name || '';
