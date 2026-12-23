// ORDEM DAS CENAS. O jogo salva no começo de cada uma (e a cada tarefa cumprida).
import * as manha from './c01_manha.js';
import { escola, aula } from './c04_escola.js';
import * as volta from './c06_volta.js';
import * as parque from './c08_parque.js';
import * as moto from './c10_moto.js';
import * as burger from './c11_hamburgueria.js';
import * as despedida from './c12_despedida.js';
import * as carro from './c13_carro.js';
import * as k1manha from './k1_manha.js';
import { chegada, edfisica } from './k1_escola.js';
import * as k1tarde from './k1_tarde.js';
import * as k1parque from './k1_parque.js';
import { noite, madrugada } from './k1_noite.js';
import * as k2manha from './k2_manha.js';
import * as k2escola from './k2_escola.js';
import * as k2ligacao from './k2_ligacao.js';
import * as k2pais from './k2_pais.js';
import * as k2fuga from './k2_fuga.js';
import { chegou, madrugada as madrugada2 } from './k2_caio.js';

// CAPÍTULOS. Para criar o próximo: um item aqui e as cenas dele, com o mesmo 'cap', no fim de CENAS.
export const CAPITULOS = {
  prologo: { nome: 'Prólogo', frase: 'Um dia como qualquer outro', fim: 'PRÓLOGO FINALIZADO' },
  cap1: { nome: 'Capítulo 1', frase: '', fim: 'FIM DO CAPÍTULO 1' },
  cap2: { nome: 'Capítulo 2', frase: '', fim: 'FIM DO CAPÍTULO 2' },
};
export const CENAS = [
  { cap: 'prologo', id: 'manha', nome: 'Acordando', rodar: manha.rodar },
  { cap: 'prologo', id: 'escola', nome: 'Indo para a escola', rodar: escola },
  { cap: 'prologo', id: 'aula', nome: 'Aula de matemática', rodar: aula },
  { cap: 'prologo', id: 'volta', nome: 'Voltando para casa', rodar: volta.rodar },
  { cap: 'prologo', id: 'parque', nome: 'O parque', rodar: parque.rodar },
  { cap: 'prologo', id: 'moto', nome: 'Viagem de moto', rodar: moto.rodar },
  { cap: 'prologo', id: 'hamburgueria', nome: 'Hamburgueria', rodar: burger.rodar },
  { cap: 'prologo', id: 'despedida', nome: 'Despedida', rodar: despedida.rodar },
  { cap: 'prologo', id: 'carro', nome: 'Volta para casa', rodar: carro.rodar },
  { cap: 'cap1', id: 'c1manha', nome: 'Um novo dia', rodar: k1manha.rodar },
  { cap: 'cap1', id: 'c1escola', nome: 'Os amigos na escola', rodar: chegada },
  { cap: 'cap1', id: 'c1edfisica', nome: 'Educação Física', rodar: edfisica },
  { cap: 'cap1', id: 'c1tarde', nome: 'Uma tarde diferente', rodar: k1tarde.rodar },
  { cap: 'cap1', id: 'c1parque', nome: 'Mais uma tarde no parque', rodar: k1parque.rodar },
  { cap: 'cap1', id: 'c1noite', nome: 'Final do dia', rodar: noite },
  { cap: 'cap1', id: 'c1madrugada', nome: '02:37', rodar: madrugada },
  { cap: 'cap2', id: 'c2manha', nome: 'Atrasado', rodar: k2manha.rodar },
  { cap: 'cap2', id: 'c2escola', nome: 'Portão fechado', rodar: k2escola.rodar },
  { cap: 'cap2', id: 'c2ligacao', nome: 'As coisas da mãe', rodar: k2ligacao.rodar },
  { cap: 'cap2', id: 'c2pais', nome: 'Eles chegaram', rodar: k2pais.rodar },
  { cap: 'cap2', id: 'c2fuga', nome: 'Correndo', rodar: k2fuga.rodar },
  { cap: 'cap2', id: 'c2caio', nome: 'A casa do Caio', rodar: chegou },
  { cap: 'cap2', id: 'c2madrugada', nome: 'Sem sono', rodar: madrugada2 },
];
