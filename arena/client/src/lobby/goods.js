// Peças de cosméticos usadas na Loja e na Personalização.
import { esc, portrait } from '../dom.js';
import { crosshair } from '../cosmetics/index.js';
import { ITEMS, SLOTS } from '../../../shared/cosmetics.js';

/** Imagem do item: retrato, a própria mira, ou uma captura do efeito dentro do jogo (tools/capturas.mjs). */
export const picture = i => i.slot === 'skin' ? `<img src="${portrait(i.character, i.id)}" alt="">` : i.slot === 'aim' ? `<span class="sample">${crosshair(i.id)}</span>` : `<img src="${new URL(`../../assets/cosmetics/${i.id}.webp`, import.meta.url).href}" alt="" loading="lazy">`;
/** Total de itens que se pegam na Loja. */
export const TOTAL = ITEMS.filter(i => i.by !== 'starter').length;
export const offlineNote = app => app.closet.open ? app.offline ? '<p class="note">Versão de teste: o inventário fica salvo só neste aparelho.</p>' : '' : '<p class="note warn">Sem conexão com o servidor. Dá para ver tudo, mas pegar e trocar itens só quando ela voltar.</p>';
export const wearer = (i, name) => SLOTS[i.slot].shared ? 'Usar esta mira' : `Usar em ${esc(name)}`;
