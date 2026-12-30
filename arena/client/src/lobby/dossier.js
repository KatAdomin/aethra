// Peças de um perfil, iguais no seu e no dos outros: cartão, números e partidas. Só mostra o que veio do registro.
import { esc, portrait } from '../dom.js';
import { avatar, cardArt, titleText } from '../cosmetics/badges.js';
import { ago } from './people.js';
import { MODES } from '../../../shared/modes/index.js';
import { CATALOG } from '../../../shared/maps/index.js';
import { rankOf } from '../../../shared/rank.js';
import { CHARACTERS, displayName } from '../../../shared/characters/index.js';

const num = v => Math.round(v).toLocaleString('pt-BR'), some = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
export const lasted = s => s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${num(Math.floor(s / 3600))} h ${Math.floor(s % 3600 / 60)} min`;
/** p: { id, name, hero, l, b }. extra: linha embaixo do nome. */
export const banner = (p, extra = '') => `<div class="pcard">${cardArt(p.b?.card, p.hero)}${avatar(p)}<div><b>${esc(p.name)}</b>${titleText(p.b?.title) ? `<em>${esc(titleText(p.b.title))}</em>` : ''}${extra ? `<small>${extra}</small>` : ''}</div></div>`;

/** r: registro. h: honra e e: Elo, quando a pessoa deixa ver. */
export function numbers(r, h, e) {
  const own = id => { const f = h?.by?.[id]; return f && typeof f === 'object' ? f.now : f || 0; };
  const big = [[num(r.n), r.n === 1 ? 'Partida' : 'Partidas'], [num(r.w), r.w === 1 ? 'Vitória' : 'Vitórias'], [num(r.l), r.l === 1 ? 'Derrota' : 'Derrotas'], [num(r.k), 'Eliminações'], [num(r.a), 'Assistências'], [num(r.x), 'Mortes']];
  const rows = [e && ['Ranqueada', `${rankOf(e.now).name}, ${num(e.now)} de Elo${e.top > e.now ? ` (maior: ${num(e.top)})` : ''}`], h && ['Honra', h.top > h.now ? `${num(h.now)} (maior: ${num(h.top)})` : num(h.now)], h?.best && ['Maior sequência de vitórias', num(h.best)], ['Tempo de jogo', lasted(r.t)], ['Partidas vencidas', r.n ? `${Math.round(r.w / r.n * 100)}%` : '0%'], r.d && ['Empates', num(r.d)], r.q && ['Saídas antes do fim', num(r.q)], ['Dano causado', num(r.dmg)], ['Cura em aliados', num(r.heal)], ['Tempo no objetivo', lasted(r.obj)]].filter(Boolean);
  const heroes = Object.entries(r.heroes).filter(([id]) => CHARACTERS[id]).sort((a, b) => b[1].t - a[1].t).slice(0, 3), top = heroes[0]?.[1].t || 1;
  return `<ul class="figs">${big.map(([v, t]) => `<li><b>${v}</b><span>${t}</span></li>`).join('')}</ul><dl class="facts">${rows.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${heroes.length ? `<h4>Mais usados</h4><ul class="most">${heroes.map(([id, h]) => `<li style="--c:${CHARACTERS[id].colors.main};--k:${h.t / top}"><img src="${portrait(id)}" alt=""><span><b>${esc(displayName(id))}</b><u></u><small>${lasted(h.t)}, ${some(h.w, 'vitória', 'vitórias')} em ${some(h.n, 'partida', 'partidas')}</small>${own(id) ? `<small>${num(own(id))} de honra</small>` : ''}</span></li>`).join('')}</ul>` : ''}`;
}
const RESULT = { w: 'Vitória', l: 'Derrota', d: 'Empate', q: 'Saiu antes do fim' };
export const games = log => `<p class="note">Os três números são eliminações, mortes e assistências.</p><ul class="games">${log.map(g => `<li data-r="${g.r}"><img src="${portrait(g.h)}" alt="${esc(displayName(g.h))}"><span><b>${RESULT[g.r]}${g.r === 'q' ? '' : ` <i>${g.s[0]} a ${g.s[1]}</i>`}</b><small>${esc(MODES[g.m]?.short || 'Modo retirado')}, ${esc(CATALOG[g.p]?.name || 'mapa retirado')}</small><small>${lasted(g.t)}, ${g.o ? `com mais ${some(g.o, 'pessoa', 'pessoas')}` : 'só com bots'}, ${ago(g.at)}</small></span><b class="kda">${g.k}<i>/</i>${g.x}<i>/</i>${g.a}</b></li>`).join('')}</ul>`;
