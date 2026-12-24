// ============================================================================
// TEXTOS DA FAZENDA (continuação do capítulo 1). Mesmo formato de dialogos.js.
// ============================================================================
export const TAREFASF = {
  fuga: { titulo: 'Tarefas', itens: [{ id: 'fugir', txt: 'Fuja dos campos para a entrada.' }] },
  esconde: { titulo: 'Tarefas', itens: [{ id: 'esconder', txt: 'Esconda-se na construção.' }] },
  silencio: { titulo: 'Tarefas', itens: [{ id: 'subir', txt: 'Suba para o segundo andar sem acordar ninguém.' }] },
};

// ---------- 1. os campos ----------
export const CAMPOS = {
  animais: 'Caramba, nunca tinha visto tantos animais assim na minha vida, e muito menos soltos dessa forma!',
  miau: 'Miau!',
  placa: 'FAZENDA',
};

// ---------- 2. a chegada ----------
export const PORTEIRA = {
  entro: 'Será que eu entro aqu-',
  que: 'O QUE?!',
  nao: 'Não, não, não, não, não!!!',
  peneira: 'Se fosse eu ali já teria virado uma peneira!',
};

// ---------- 3. explorando ----------
export const FAZENDA = {
  galinhas: 'Será que eu posso pegar umas galinhas pra mim?',
  caminhar: 'Querem caminhar um pouco então? Só não quero vocês aprontando com os animais daqui, não sei de quem são e não tô afim de pagar nada pra ninguém!',
  trancado: 'Tá trancado… Vou precisar de uma chave.',
  semSkate: 'Nessa terra o skate não anda.',
  fechado: 'Não vou abrir isso de novo nem que me paguem.',
};
// comentários: [rótulo, texto, posição, tamanho]
export const COISAS_FAZENDA = {
  espantalho: ['Olhar', 'Um espantalho de terno e gravata. Tá mais arrumado que eu.', [-11.6, 1.4, -2.9], .5],
  botas: ['Olhar', 'Sete botas. Nenhuma faz par com a outra.', [14.2, 1.85, .02], .6],
  onibus: ['Olhar', 'Fizeram um galinheiro num ônibus escolar. As galinhas têm até janela.', [-13.4, 1.3, -33.2], 1.8, 10.5],
  banheira: ['Olhar', 'Os gansos têm banheira. Eu tô há dias sem ver uma.', [8.9, .6, -26.4], .7, 5.2],
  trator: ['Olhar', 'Esse trator não sai daqui faz tempo. Já tá criando raiz.', [9, 1, -45.4], .8],
  tambores: ['Olhar', 'Tá escrito alguma coisa no tambor, mas rasparam.', [-4.4, .7, -2.1], .4],
};

// ---------- 4. o fazendeiro ----------
export const FAZENDEIRO = {
  ola: 'Ehhh rapá! O que é qui te trouxe aqui na minha fazendinha dos bicho?',
  desculpa: 'Ah, me desculpa, senhor! Eu estou em uma viagem e um bando de bois me atacou! Daí a única forma de fugir deles era me escondendo aqui…',
  ganso: 'Ih, minininho, se preucupe não, sô! Eu te acolho como se fosse um ganso recém-nascido aqui!',
  sim: '…Ah sim, isso aí, senhor!',
  bom: 'B-bom, eu adorei seu entusiasmo e animação, mas eu tenho que continu-',
  pressa: 'Ei, ei! Pra que a pressa? Fique mais um porquin que meu ensopado já tá quase feito!',
  agradeco: 'Eu agradeço, mas ainda prefiro continuar minha via-',
  esquece: 'Num si esquece que ocê invadiu minha propriedadi. Se eu fosse u sinhô, aceitaria cume o ensopado desse velho aqui.',
  ta: 'T-ta! Eu como seu ensopado, já que insiste tanto, né?',
  // no caminho até a casinha: uma curiosidade em cada cercado
  vaca: 'Aquela ali é a Mimosa. Dorme nesse mesmo lugarzim faz nove ano. Já tentei tirar, ela vorta.',
  porco: 'O Barão gosta mais de cumida do que dos outro bicho. Eu intendo ele.',
  galinha: 'Tem uma galinha escondida ali dentro. Num aparece nem pra mim. Esperta, ela.',
  cavalo: 'E esse cavalo é teimoso que só. Mandei ele andá em março. Tá pensando até hoje.',
  vem: 'Ô minininho! É por aqui, sô!',
  espera: 'Beleza, ocê pode esperar aí fora enquanto eu pego dois pote pra cume o ensopado!',
};

// ---------- 6. a fuga ----------
export const FUGA = {
  caio: 'Qual meu problema com correr! Eu só caio!',
  esconder: 'Não vai dar tempo de fugir, vamos nos esconder ali!',
  tarde: 'Ô minininho, cadê ocê? Tá prontim!',
};

// ---------- 7 e 8. por dentro ----------
export const CELEIRO = {
  valeu: 'Valeu, vocês dois!',
  hm: 'Hm? O que é isso…',
  tempo: 'Você tava na minha bolsa esse tempo todo?',
  valeu1: 'Tá… Valeu então.',
  volta: 'Lá fora não.',
  acordado: 'Agora não. Tem alguém de olho aberto.',
  aprender: 'Ande devagar e pare quando o barulho subir.',
};
export const SOTAO = {
  abandonado: 'Da forma que esse lugar tá abandonado, duvido que aquele fazendeiro olha aqui.',
  descansada: 'Vou dar uma descansada então…',
};
export const COISAS_SOTAO = {
  velas: ['Olhar', 'Vela acesa em cima de caixa de madeira. Isso não pode dar certo.', [-12.8, 5.5, -5.2], .35],
  relogioS: ['Olhar', 'Dez pras quatro. Pelo menos esse tenta.', [-13.4, 5.8, -8.6], .5],
  radioS: ['Olhar', 'Um rádio sem pilha.', [1.05, 5.25, -9.3], .35],
  livroS: ['Olhar', 'Um caderno com nome de bicho. Mimosa aparece nove vezes.', [-11.4, 5.15, -4.1], .35],
  espelhoS: ['Olhar', 'Alguém cobriu com um lençol. Vou deixar coberto.', [1.1, 5.4, -7.3], .5],
};
