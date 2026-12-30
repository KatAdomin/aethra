// Peças de cosméticos usadas na Loja e na Personalização.
import { esc, portrait } from '../dom.js';
import { crosshair } from '../cosmetics/index.js';
import { avatar, cardArt } from '../cosmetics/badges.js';
import { progress } from '../../../shared/record.js';
import { icon } from '../icons.js';
import { themeOf } from '../effects/skins.js';
import { ITEMS, RARITIES, SETS, SLOTS, inSet, priceOf } from '../../../shared/cosmetics.js';

/** Itens de perfil e a mira não têm demonstração no personagem. */
export const still = slot => !!SLOTS[slot].shared;
/** Imagem do item: retrato, a própria peça, ou uma captura do efeito dentro do jogo (tools/capturas.mjs). me: { hero, l }, para as peças que dependem do personagem. */
export const picture = (i, me = { hero: 'character01' }) => i.slot === 'icon' || i.slot === 'frame' ? `<span class="sample">${avatar({ ...me, b: { [i.slot]: i.id } }, '')}</span>` : i.slot === 'card' ? `<span class="sample">${cardArt(i.id, me.hero)}</span>` : i.slot === 'title' ? `<span class="sample word"><b>${esc(i.id ? i.name : '…')}</b></span>`
  : i.slot === 'skin' ? `<img src="${portrait(i.character, i.id)}" alt="">` : i.slot === 'aim' ? `<span class="sample">${crosshair(i.id)}</span>` : `<img src="${globalThis.ARENA_PICS?.[i.id] || new URL(`../../assets/cosmetics/${i.id}.webp`, import.meta.url).href}" alt="" loading="lazy">`;
/** Aviso de que a skin troca os efeitos dos golpes. */
export const powers = i => { const t = themeOf(i.id); return t ? `<p class="powers" style="--a:${t.main};--b:${t.alt}"><b>Efeitos próprios: ${esc(t.name)}</b>${esc(t.note)}</p>` : ''; };
/** Selo da raridade: sempre com o nome, para não depender só da cor. */
export const rarity = i => i.rarity ? `<span class="rare" data-r="${i.rarity}">${RARITIES[i.rarity].name}</span>` : '';
/** Preço em diamantes. */
export const cost = i => `<span class="cost">${icon('gem')}${priceOf(i)}</span>`;
/** O conjunto de um item e quantas peças dele estão no inventário: { set, all, mine }. */
export function setOf(id, closet) { const set = SETS.find(s => s.id === id), all = inSet(id); return { set, all, mine: all.filter(i => closet.has(i.id)).length }; }
/** Total de itens que se consegue jogando. */
export const TOTAL = ITEMS.filter(i => i.by !== 'starter' && i.by !== 'pass' && i.by !== 'form').length;
export const offlineNote = app => app.closet.open ? app.offline ? '<p class="note">Versão de teste: o inventário fica salvo só neste aparelho.</p>' : '' : '<p class="note warn">Sem conexão com o servidor. Dá para ver tudo, mas pegar e trocar itens só quando ela voltar.</p>';
export const wearer = (i, name) => SLOTS[i.slot].profile ? 'Usar no perfil' : SLOTS[i.slot].shared ? 'Usar esta mira' : `Usar em ${esc(name)}`;
/** O que falta para uma recompensa, em texto e barra. rec: registro da conta, ou null sem conexão. */
export function goalBar(i, rec) { if (!i.goal) return ''; const [n, need] = progress(i, rec), f = v => v.toLocaleString('pt-BR'), min = i.goal[0] === 'obj', q = v => min ? f(Math.floor(v / 60)) : f(v); return `<span class="goal"><span>${esc(i.how)}</span>${rec ? `<u style="--k:${n / need}"></u><small>${q(n)} de ${q(need)}${min ? ' min' : ''}</small>` : ''}</span>`; }
