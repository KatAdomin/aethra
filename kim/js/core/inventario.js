// INVENTÁRIO — o que o Kim está levando. Fica salvo junto com o progresso; os itens são descritos em content/final.js.
import { ITENS as I0 } from '../content/final.js';
import { ITENS1, NOTAS } from '../content/viagem.js';
import { ITENS2 } from '../content/fuga.js';
import { COMBINADO, DESEJOS, ITENS3, NOTAS3 } from '../content/cap3.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { ui } from './ui.js';
const ITENS = { ...I0, ...ITENS1, ...ITENS2, ...ITENS3 };
// itens que se combinam: o que dá para fazer com cada um agora. [ação, rótulo]. Quem faz acontecer é a cena (w.usaItem)
const ACOES = {
  lanterna: () => [['luz', save.sabe('luz') ? 'Apagar' : 'Acender'], save.leva('pilhas') && !save.sabe('forte') && ['pilhas', 'Trocar as pilhas']],
  radio: () => [!save.sabe('radio') && save.leva('fita') && save.leva('pilhas') && ['consertar', 'Consertar com fita e pilhas'], save.sabe('radio') && ['ligar', 'Ligar']],
  roupas: () => [save.sabe('tempo') && !save.sabe('coberta') && ['cobrir', 'Cobrir a mochila']],
  tecidos: () => [save.sabe('cao') && !save.sabe('agasalho') && ['agasalhar', 'Agasalhar os animais']],
  foto: () => [['ver', 'Ver']], caderno: () => [['abrir', 'Abrir']],
};
const MUDA = { lanterna: () => save.sabe('forte') && 'Com pilhas novas. Clareia bem longe.', radio: () => save.sabe('mudo') ? 'Consertado com fita. Não liga mais.' : save.sabe('radio') && 'Consertado com fita. Vamos ver se funciona.', roupas: () => save.sabe('coberta') && 'Uma delas está cobrindo a mochila.', tecidos: () => save.sabe('agasalho') && 'Um virou manta para o cachorro.' };
const reais = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const ficha = (id) => { const n = save.dados.itens[id], i = ITENS[id]; const m = MUDA[id]?.(); return { ...i, ...(m ? { txt: m } : {}), acoes: (ACOES[id]?.() || []).filter(Boolean), id, nome: id === 'dinheiro' ? `${i.nome}: ${reais(n)}` : n > 1 ? `${i.nome} (${n})` : i.nome }; };
export const inventario = () => Object.keys(save.dados.itens).filter((id) => ITENS[id] && save.dados.itens[id] > 0).map(ficha);
// o que está na bolsa da mãe
export const daMae = () => Object.entries(save.dados.mae || {}).filter(([id]) => ITENS[id]).map(([id, n]) => ({ ...ITENS[id], nome: n > 1 ? `${ITENS[id].nome} (${n})` : ITENS[id].nome }));
export function comMae(d, id) { save.comMae(id); audio.sfx('item'); ui.item({ ...ITENS[id], tipo: 'Guardado com a mãe' }); ui.temItens(true); const v = ++vez; d.depois(5.5, () => { if (v === vez) ui.semItem(); }); }
// aviso no mesmo lugar dos itens, para o que não vai para a mochila
export function avisar(d, o) { audio.sfx('item'); ui.item(o); const v = ++vez; d.depois(5.5, () => { if (v === vez) ui.semItem(); }); }
let vez = 0;
// registra o item e mostra o aviso por alguns segundos, sem prender o jogador
export function ganhar(d, id, n = 1) { save.guardar(id, n); audio.sfx('item'); ui.item({ ...ficha(id), nome: id === 'dinheiro' ? `${ITENS[id].nome}: ${reais(n)}` : ITENS[id].nome }); ui.temItens(true); const v = ++vez; d.depois(5.5, () => { if (v === vez) ui.semItem(); }); }
// papel guardado: entra na seção Notas do inventário e pode ser relido
export function anotar(d, id) { save.nota(id); audio.sfx('item'); ui.item({ ...PAPEIS[id], txt: 'Guardada no inventário.', tipo: 'Novo item de notas' }); ui.temItens(true); const v = ++vez; d.depois(5.5, () => { if (v === vez) ui.semItem(); }); }
// a lista ganha uma marca depois que ele segue sozinho: papel pode ser uma função, montada na hora de ler
const PAPEIS = { ...NOTAS, lista: { ...NOTAS3.lista, papel: () => [...DESEJOS.map((t, i) => `${i === 3 && save.sabe('so') ? '★' : '–'} ${t}`), 'Kim e mãe'] } };
export const CADERNO = [COMBINADO, 'Kim e mãe'];
export const notas = () => save.dados.notas.filter((id) => PAPEIS[id]).map((id) => ({ id, ...PAPEIS[id], papel: typeof PAPEIS[id].papel === 'function' ? PAPEIS[id].papel() : PAPEIS[id].papel }));
// itens que fazem alguma coisa ao serem usados. Devolve false se não deu para usar
export function usar(id) { const i = ITENS[id]; if (!i?.cura || !save.leva(id) || save.vida >= 100) return false; save.tirar(id, 1); save.vida = save.vida + i.cura; audio.sfx('injecao'); return true; }
// quem começa por uma cena do menu já entra com o que o Kim teria naquele ponto
export function garantir(...ids) { for (const id of ids) if (!save.leva(id)) save.guardar(id); ui.temItens(inventario().length > 0); } // perder: o que ele já gastou antes daquele ponto
export function perder(...ids) { for (const id of ids) save.tirar(id); }
