// Peças de cosméticos usadas na Loja e na Personalização.
import { esc, portrait } from '../dom.js';
import { crosshair } from '../cosmetics/index.js';
import { avatar, cardArt } from '../cosmetics/badges.js';
import { progress } from '../../../shared/record.js';
import { ITEMS, SLOTS } from '../../../shared/cosmetics.js';

/** Itens de perfil e a mira não têm demonstração no personagem. */
export const still = slot => !!SLOTS[slot].shared;
/** Imagem do item: retrato, a própria peça, ou uma captura do efeito dentro do jogo (tools/capturas.mjs). me: { hero, l }, para as peças que dependem do personagem. */
export const picture = (i, me = { hero: 'character01' }) => i.slot === 'icon' || i.slot === 'frame' ? `<span class="sample">${avatar({ ...me, b: { [i.slot]: i.id } }, '')}</span>` : i.slot === 'card' ? `<span class="sample">${cardArt(i.id, me.hero)}</span>` : i.slot === 'title' ? `<span class="sample word"><b>${esc(i.id ? i.name : '…')}</b></span>`
  : i.slot === 'skin' ? `<img src="${portrait(i.character, i.id)}" alt="">` : i.slot === 'aim' ? `<span class="sample">${crosshair(i.id)}</span>` : `<img src="${new URL(`../../assets/cosmetics/${i.id}.webp`, import.meta.url).href}" alt="" loading="lazy">`;
/** Total de itens que se pegam na Loja. */
export const TOTAL = ITEMS.filter(i => i.by !== 'starter' && i.by !== 'pass').length;
export const offlineNote = app => app.closet.open ? app.offline ? '<p class="note">Versão de teste: o inventário fica salvo só neste aparelho.</p>' : '' : '<p class="note warn">Sem conexão com o servidor. Dá para ver tudo, mas pegar e trocar itens só quando ela voltar.</p>';
export const wearer = (i, name) => SLOTS[i.slot].profile ? 'Usar no perfil' : SLOTS[i.slot].shared ? 'Usar esta mira' : `Usar em ${esc(name)}`;
/** O que falta para uma recompensa, em texto e barra. rec: registro da conta, ou null sem conexão. */
export function goalBar(i, rec) { if (!i.goal) return ''; const [n, need] = progress(i, rec), f = v => v.toLocaleString('pt-BR'), min = i.goal[0] === 'obj', q = v => min ? f(Math.floor(v / 60)) : f(v); return `<span class="goal"><span>${esc(i.how)}</span>${rec ? `<u style="--k:${n / need}"></u><small>${q(n)} de ${q(need)}${min ? ' min' : ''}</small>` : ''}</span>`; }
