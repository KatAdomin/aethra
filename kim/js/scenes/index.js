// ORDEM DAS CENAS. O jogo salva no começo de cada uma (e a cada tarefa cumprida).
import { manha as manha3 } from './z1_manha.js';
import { estacao, mercado, postes } from './z2_estrada.js';
import { ponte } from './z3_ponte.js';
import { colorido, coreto, nublado } from './z4_vila.js';
import { passarela, travessia } from './z5_serra.js';
import { casa, decisao, jantar, madrugada3 } from './z6_casa.js';
import { bifurcacao, descanso, sozinho } from './z7_viagem.js';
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
import { sabado } from './f1_sabado.js';
import { retorno, caminhada } from './f2_caminho.js';
import { procura } from './f3_casa.js';
import { viagem } from './v1_estrada.js';
import { cidade } from './v2_cidade.js';
import { gatoPreto } from './v3_gato.js';
import { perseguicao, seguir, voltar } from './v4_floresta.js';
import { campos, porteira } from './v5_campos.js';
import { explora, fazendeiro, fuga } from './v6_fazenda.js';
import { celeiro, sotao } from './v7_celeiro.js';
import { acorda, noitefazenda, sucata, topo } from './x1_noite.js';
import { bomba, manhafazenda, racao, regresso } from './x2_manha.js';
import { distracao, escapada, plano } from './x3_plano.js';
import { estradaSeca } from './y1_estradaseca.js';
import { colapso, vilarejo } from './y2_vilarejo.js';
import { reencontro } from './y3_mae.js';

// O prólogo e os capítulos são uma história só: as cenas abaixo se emendam na ordem em que estão, sem telas no meio.
// DIAS serve apenas para achar uma cena no menu 'Cenas'.
export const DIAS = ['Primeiro dia', 'Segundo dia', 'Terceiro dia', 'Sábado', 'Capítulo 1', 'Capítulo 2', 'Capítulo 3'];
export const CENAS = [
  { dia: 0, id: 'manha', nome: 'Acordando', rodar: manha.rodar },
  { dia: 0, id: 'escola', nome: 'Indo para a escola', rodar: escola },
  { dia: 0, id: 'aula', nome: 'Aula de matemática', rodar: aula },
  { dia: 0, id: 'volta', nome: 'Voltando para casa', rodar: volta.rodar },
  { dia: 0, id: 'parque', nome: 'O parque', rodar: parque.rodar },
  { dia: 0, id: 'moto', nome: 'Viagem de moto', rodar: moto.rodar },
  { dia: 0, id: 'hamburgueria', nome: 'Hamburgueria', rodar: burger.rodar },
  { dia: 0, id: 'despedida', nome: 'Despedida', rodar: despedida.rodar },
  { dia: 0, id: 'carro', nome: 'Volta para casa', rodar: carro.rodar },
  { dia: 1, id: 'c1manha', nome: 'Um novo dia', rodar: k1manha.rodar },
  { dia: 1, id: 'c1escola', nome: 'Os amigos na escola', rodar: chegada },
  { dia: 1, id: 'c1edfisica', nome: 'Educação Física', rodar: edfisica },
  { dia: 1, id: 'c1tarde', nome: 'Uma tarde diferente', rodar: k1tarde.rodar },
  { dia: 1, id: 'c1parque', nome: 'Mais uma tarde no parque', rodar: k1parque.rodar },
  { dia: 1, id: 'c1noite', nome: 'Final do dia', rodar: noite },
  { dia: 1, id: 'c1madrugada', nome: '02:37', rodar: madrugada },
  { dia: 2, id: 'c2manha', nome: 'Atrasado', rodar: k2manha.rodar },
  { dia: 2, id: 'c2escola', nome: 'Portão fechado', rodar: k2escola.rodar },
  { dia: 2, id: 'c2ligacao', nome: 'As coisas da mãe', rodar: k2ligacao.rodar },
  { dia: 2, id: 'c2pais', nome: 'Eles chegaram', rodar: k2pais.rodar },
  { dia: 2, id: 'c2fuga', nome: 'Correndo', rodar: k2fuga.rodar },
  { dia: 2, id: 'c2caio', nome: 'A casa do Caio', rodar: chegou },
  { dia: 2, id: 'c2madrugada', nome: 'Sem sono', rodar: madrugada2 },
  { dia: 3, id: 'sabado', nome: 'Sábado de manhã', rodar: sabado },
  { dia: 3, id: 'retorno', nome: 'Voltando a pé', rodar: retorno },
  { dia: 3, id: 'procura', nome: 'Procure sua mãe', rodar: procura },
  { dia: 3, id: 'caminhada', nome: 'A última caminhada', rodar: caminhada },
  { dia: 4, id: 'viagem', nome: 'A viagem', rodar: viagem },
  { dia: 4, id: 'cidade', nome: 'A cidadezinha', rodar: cidade },
  { dia: 4, id: 'gatopreto', nome: 'O gato preto', rodar: gatoPreto },
  { dia: 4, id: 'perseguicao', nome: 'Atrás do gato', rodar: perseguicao },
  // depois da escolha só uma das duas acontece: a outra termina na mesma hora, sem mostrar nada
  { dia: 4, id: 'voltar', nome: 'Caminho: voltar', rodar: voltar },
  { dia: 4, id: 'seguir', nome: 'Caminho: seguir', rodar: seguir },
  // daqui em diante tudo muda conforme quantos gatos estão na bolsa (gatos: true = aparece duas vezes no menu 'Cenas')
  { dia: 4, id: 'campos', nome: 'Os campos', rodar: campos, gatos: true },
  { dia: 4, id: 'porteira', nome: 'A porteira', rodar: porteira, gatos: true },
  { dia: 4, id: 'fazenda', nome: 'A fazenda', rodar: explora, gatos: true },
  { dia: 4, id: 'fazendeiro', nome: 'O fazendeiro', rodar: fazendeiro, gatos: true },
  { dia: 4, id: 'fuga', nome: 'A fuga', rodar: fuga, gatos: true },
  { dia: 4, id: 'celeiro', nome: 'Sem acordar ninguém', rodar: celeiro, gatos: true },
  { dia: 4, id: 'sotao', nome: 'O segundo andar', rodar: sotao, gatos: true },
  { dia: 5, id: 'acorda', nome: 'Acordando com os gatos', rodar: acorda, gatos: true },
  { dia: 5, id: 'noitefazenda', nome: 'A fazenda à noite', rodar: noitefazenda, gatos: true },
  { dia: 5, id: 'sucata', nome: 'Um jeito de subir', rodar: sucata, gatos: true },
  { dia: 5, id: 'topo', nome: 'O topo', rodar: topo, gatos: true },
  { dia: 5, id: 'manhafazenda', nome: 'A manhã seguinte', rodar: manhafazenda, gatos: true },
  { dia: 5, id: 'racao', nome: 'A ração', rodar: racao, gatos: true },
  { dia: 5, id: 'regresso', nome: 'De volta para dentro', rodar: regresso, gatos: true },
  { dia: 5, id: 'bomba', nome: 'A bomba de ração', rodar: bomba, gatos: true },
  { dia: 5, id: 'distracao', nome: 'O gato e o fazendeiro', rodar: distracao, gatos: true },
  { dia: 5, id: 'plano', nome: 'O plano', rodar: plano, gatos: true },
  { dia: 5, id: 'escapada', nome: 'Para a estrada', rodar: escapada, gatos: true },
  { dia: 5, id: 'estradaseca', nome: 'A estrada vazia', rodar: estradaSeca, gatos: true },
  { dia: 5, id: 'vilarejo', nome: 'O vilarejo', rodar: vilarejo, gatos: true },
  { dia: 5, id: 'colapso', nome: 'Perto da praça', rodar: colapso, gatos: true },
  { dia: 5, id: 'reencontro', nome: 'A mãe', rodar: reencontro, gatos: true },
  { dia: 6, id: 'manha3', nome: 'Uma manhã diferente', rodar: manha3, gatos: true },
  { dia: 6, id: 'postes', nome: 'A estrada dos postes', rodar: postes, gatos: true },
  { dia: 6, id: 'mercado', nome: 'O mercado', rodar: mercado, gatos: true },
  { dia: 6, id: 'estacao', nome: 'A estação e o cachorro', rodar: estacao, gatos: true },
  { dia: 6, id: 'ponte', nome: 'A ponte sobre o vale', rodar: ponte, gatos: true },
  { dia: 6, id: 'colorido', nome: 'O vilarejo das casas coloridas', rodar: colorido, gatos: true },
  { dia: 6, id: 'coreto', nome: 'A noite do coreto', rodar: coreto, gatos: true },
  { dia: 6, id: 'nublado', nome: 'O dia da tempestade', rodar: nublado, gatos: true },
  { dia: 6, id: 'travessia', nome: 'A travessia da tempestade', rodar: travessia, gatos: true },
  { dia: 6, id: 'passarela', nome: 'A queda da passarela', rodar: passarela, gatos: true },
  { dia: 6, id: 'casa', nome: 'A casa no fim da estrada', rodar: casa, gatos: true },
  { dia: 6, id: 'jantar', nome: 'O jantar', rodar: jantar, gatos: true },
  { dia: 6, id: 'madrugada3', nome: 'A conversa que não pode esperar', rodar: madrugada3, gatos: true },
  { dia: 6, id: 'decisao', nome: 'A manhã da decisão', rodar: decisao, gatos: true },
  { dia: 6, id: 'bifurcacao', nome: 'Até logo', rodar: bifurcacao, gatos: true },
  { dia: 6, id: 'sozinho', nome: 'A viagem de Kim', rodar: sozinho, gatos: true },
  { dia: 6, id: 'descanso', nome: 'O último abrigo', rodar: descanso, gatos: true },
];

// partes do meio de uma cena que também aparecem no menu 'Cenas': tarefas dadas como feitas e onde o Kim começa [x, y, z, direção]
export const PARTES = {
  c1noite: [['a guitarra', ['celular', 'subir'], [2.3, 3, 4, 0]]],
  c2manha: [['o quarto dos pais', ['vestir', 'dentes'], [5.9, 3, 3.7, 0]]],
  c2ligacao: [['juntar as coisas', ['ligou'], [4.85, 0, 6.7, .3]]],
  c2pais: [['sair ou ficar', ['subiram'], [4.35, 0, 5, 0]]],
  c2madrugada: [['a cozinha', ['ligouPai'], [1.5, 0, 2.42, -1.2]], ['antes de dormir', ['ligouPai', 'cozinha', 'porta', 'janela'], [2.6, 0, 1.6, .7]]],
  sabado: [['a casa do Caio', ['acordou'], [1.55, 0, 2.5, -.9]]],
  procura: [['dentro de casa', ['entrou'], [5.1, 0, 7.2, 0]], ['as coisas do Kim', ['entrou', 'procurar'], [7.2, 3, 1.75, 1.57]]],
  cidade: [['o posto 24 horas', ['i-visto'], [7.5, 0, 42, -1.57]], ['o hospital', ['p-macas', 'posto'], [-23, 0, -36.5, 0]], ['explorar à vontade', ['p-macas', 'posto', 'hospital'], [3.6, 0, 6, -1]]],
  perseguicao: [['a escolha', ['levantou', 'escolher'], [0, 0, -14, 0]]],
  seguir: [['buscar a comida', ['achou'], [6, 0, -56, 3.14]], ['alimentar os gatos', ['achou', 'pegou'], [5.4, 0, -53, 0]]],
  acorda: [['o andar de baixo', ['levantou'], [-1.9, 0, -13, 3.14]]],
  sucata: [['os viveiros e a sucata', ['chavesOk'], [0, 0, -7, 0]]],
  racao: [['a patrulha', ['ouviu'], [15.8, 0, -57.2, 3.14]]],
  vilarejo: [['depois do espelho', ['chegou', 'casa-espelho', 'r-espelho'], [5, 0, 47, 1.57]], ['a ansiedade', ['chegou', 'casa-espelho', 'casa-jantar', 'casa-armazem', 'casa-arrumada', 'r-espelho', 'poca', 'silencio', 'mora', 'voz'], [-3.6, 0, 19, 0]]],
  distracao: [['a escada', ['kimTopo'], [2, 0, -46, 0]]],
  fazendeiro: [['até a casinha', ['conversou'], [0, 0, -43.6, 0]]],
};
