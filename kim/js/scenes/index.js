// ORDEM DAS CENAS. O jogo salva no começo de cada uma (e a cada tarefa cumprida).
import * as manha from './c01_manha.js';
import { escola, aula } from './c04_escola.js';
import * as volta from './c06_volta.js';
import * as parque from './c08_parque.js';
import * as moto from './c10_moto.js';
import * as burger from './c11_hamburgueria.js';
import * as despedida from './c12_despedida.js';
import * as carro from './c13_carro.js';
export const CENAS = [
  { id: 'manha', nome: 'Acordando', rodar: manha.rodar },
  { id: 'escola', nome: 'Indo para a escola', rodar: escola },
  { id: 'aula', nome: 'Aula de matemática', rodar: aula },
  { id: 'volta', nome: 'Voltando para casa', rodar: volta.rodar },
  { id: 'parque', nome: 'O parque', rodar: parque.rodar },
  { id: 'moto', nome: 'Viagem de moto', rodar: moto.rodar },
  { id: 'hamburgueria', nome: 'Hamburgueria', rodar: burger.rodar },
  { id: 'despedida', nome: 'Despedida', rodar: despedida.rodar },
  { id: 'carro', nome: 'Volta para casa', rodar: carro.rodar },
];
