// INVENTÁRIO — o que o Kim está levando. Fica salvo junto com o progresso; os itens são descritos em content/final.js.
import { ITENS as I0 } from '../content/final.js';
import { ITENS1, NOTAS } from '../content/viagem.js';
import { ITENS2 } from '../content/fuga.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { ui } from './ui.js';
const ITENS = { ...I0, ...ITENS1, ...ITENS2 };
const reais = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const ficha = (id) => { const n = save.dados.itens[id], i = ITENS[id]; return { ...i, id, nome: id === 'dinheiro' ? `${i.nome}: ${reais(n)}` : n > 1 ? `${i.nome} (${n})` : i.nome }; };
export const inventario = () => Object.keys(save.dados.itens).filter((id) => ITENS[id] && save.dados.itens[id] > 0).map(ficha);
let vez = 0;
// registra o item e mostra o aviso por alguns segundos, sem prender o jogador
export function ganhar(d, id, n = 1) { save.guardar(id, n); audio.sfx('item'); ui.item({ ...ficha(id), nome: id === 'dinheiro' ? `${ITENS[id].nome}: ${reais(n)}` : ITENS[id].nome }); ui.temItens(true); const v = ++vez; d.depois(5.5, () => { if (v === vez) ui.semItem(); }); }
// papel guardado: entra na seção Notas do inventário e pode ser relido
export function anotar(d, id) { save.nota(id); audio.sfx('item'); ui.item({ ...NOTAS[id], txt: 'Guardada no inventário.', tipo: 'Novo item de notas' }); ui.temItens(true); const v = ++vez; d.depois(5.5, () => { if (v === vez) ui.semItem(); }); }
export const notas = () => save.dados.notas.filter((id) => NOTAS[id]).map((id) => ({ id, ...NOTAS[id] }));
// itens que fazem alguma coisa ao serem usados. Devolve false se não deu para usar
export function usar(id) { const i = ITENS[id]; if (!i?.cura || !save.leva(id) || save.vida >= 100) return false; save.tirar(id, 1); save.vida = save.vida + i.cura; audio.sfx('injecao'); return true; }
// quem começa por uma cena do menu já entra com o que o Kim teria naquele ponto
export function garantir(...ids) { for (const id of ids) if (!save.leva(id)) save.guardar(id); ui.temItens(inventario().length > 0); } // perder: o que ele já gastou antes daquele ponto
export function perder(...ids) { for (const id of ids) save.tirar(id); }
