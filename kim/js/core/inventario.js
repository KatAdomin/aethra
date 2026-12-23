// INVENTÁRIO — o que o Kim está levando. Fica salvo junto com o progresso; os itens são descritos em content/final.js.
import { ITENS } from '../content/final.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { ui } from './ui.js';
const reais = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const ficha = (id) => { const n = save.dados.itens[id], i = ITENS[id]; return { ...i, id, nome: id === 'dinheiro' ? `${i.nome}: ${reais(n)}` : n > 1 ? `${i.nome} (${n})` : i.nome }; };
export const inventario = () => Object.keys(save.dados.itens).filter((id) => ITENS[id] && save.dados.itens[id] > 0).map(ficha);
let vez = 0;
// registra o item e mostra o aviso por alguns segundos, sem prender o jogador
export function ganhar(d, id, n = 1) { save.guardar(id, n); audio.sfx('item'); ui.item({ ...ficha(id), nome: id === 'dinheiro' ? `${ITENS[id].nome}: ${reais(n)}` : ITENS[id].nome }); ui.temItens(true); const v = ++vez; d.depois(5.5, () => { if (v === vez) ui.semItem(); }); }
// quem começa por uma cena do menu já entra com o que o Kim teria naquele ponto
export function garantir(...ids) { for (const id of ids) if (!save.leva(id)) save.guardar(id); ui.temItens(inventario().length > 0); }
