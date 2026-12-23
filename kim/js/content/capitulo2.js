// ============================================================================
// TEXTOS DO CAPÍTULO 2. Mesmo formato de dialogos.js.
// { grita: true } = texto grande e voz alta; { corta: true } = a fala é interrompida assim que termina de aparecer (ou depois de tantos segundos).
// ============================================================================
import { OBJETOS } from './dialogos.js';
export const TAREFAS2 = {
  manha: { titulo: 'Você está atrasado', itens: [
    { id: 'vestir', txt: 'Vestir a roupa.' },
    { id: 'dentes', txt: 'Escovar os dentes.', requer: ['vestir'] },
    { id: 'cafe', txt: 'Comer alguma coisa (se quiser).', requer: ['vestir'] },
    { id: 'sair', txt: 'Ir para a escola.', requer: ['vestir', 'dentes'] },
  ] },
  escola: { titulo: 'Tarefas', itens: [{ id: 'correr', txt: 'Corra até a entrada da escola.' }] },
  volta: { titulo: 'Tarefas', itens: [{ id: 'atravessar', txt: 'Volte para casa.' }] },
  coisas: { titulo: 'Organize as coisas da sua mãe', itens: [
    { id: 'juntar', txt: 'Junte as coisas dela no quarto' }, // o jogo completa com (0 de 6)
    { id: 'mesa', txt: 'Deixe a sacola na mesa da cozinha.', requer: ['juntar'], oculta: true },
    { id: 'avisar', txt: 'Avise sua mãe.', requer: ['mesa'], oculta: true },
    { id: 'tv', txt: 'Ligue a TV da sala.', requer: ['avisar'], oculta: true },
  ] },
  sair: { titulo: 'Tarefas', itens: [{ id: 'sairCasa', txt: 'Saia de casa. (opcional)' }] },
  madrugada: { titulo: 'Tarefas', itens: [
    { id: 'cozinha', txt: 'Vá até a cozinha sem acordar ninguém.' },
    { id: 'porta', txt: 'Volte para o quarto e feche a porta.', requer: ['cozinha'], oculta: true },
    { id: 'janela', txt: 'Confira a janela.', requer: ['porta'], oculta: true },
    { id: 'deitar', txt: 'Deite de novo.', requer: ['janela'], oculta: true },
  ] },
};

// ---------- cenas 1 e 2: atrasado, e o quarto dos pais ----------
export const MANHA2 = {
  hora: '06:50',
  acordou: 'Ah não, eu vou me atrasar!',
  semRoupa: 'Ainda tô de pijama!',
  semDentes: 'Ainda não escovei os dentes!',
  frutasAntes: 'Primeiro a roupa!',
  tempo: 'Acabou o tempo… Tenho que ir assim mesmo.',
  retrato: 'Está quebrado na cara da minha mãe…',
  saiuDoQuarto: 'Eu… Tô com medo de me envolver nisso.',
  transicao: 'Eu não pensei nisso… Aonde eles estão?',
};

// ---------- cena 3: o zelador ----------
export const ESCOLA2 = {
  zelador: [
    ['zelador', 'Ei, ei, garotinho! Não pense que vai se atrasar desse jeito e entrar na escola normalmente!'],
    ['kim', 'Por favor, zelador! Eu me atrasei só 2 minutinhos! Eu te imploro!'],
  ],
  nao: ['zelador', 'Não é não! Pode ir pra casa, jovem, e nem pense em me pedir de novo, senão te dou uma vassourada!'],
  volta: 'Vou só voltar pra casa mesmo, espero que eles já tenham se resolvido.',
};

// ---------- cenas 4 e 5: a ligação e as coisas da mãe ----------
export const LIGACAO2 = {
  antes: [['kim', 'Mãe? T-tudo bem?'], ['mae', 'Oi, meu filho, a mãe tá ótima… Aonde você está agora?']],
  corte: ['kim', 'Eu tô voltando pra casa… Me atrasei hoje e o zelador não me de-!!!', { corta: true }],
  depois: [
    ['mae', 'F-Filho? Kim! O que aconteceu aí? Tudo bem?'],
    ['kim', 'Oi, mãe! Eu quase fui atropelado agora, desculpa por ter perdido a atenção agora…'],
    ['mae', 'Tá… Você tá bem mesmo, né? Não se machucou não?'],
    ['kim', 'Eu tô, mãe, foi só um sustinho, já estou em casa!'],
    ['mae', 'Então faz um favor pra mãe, por favor… Pega as minhas coisas no meu quarto, coloca dentro de uma sacola e deixa na mesa da cozinha, por favor.'],
    ['kim', 'Ok… Mas pra quê isso, mãe?'],
    ['mae', 'Só vai logo, filho, tô ocupada agora… Mamãe te ama, ok?'],
    ['kim', 'Também, mãe, tchau!'],
  ],
  mensagem: 'Mãe, já terminei tudo, ok?',
  portaRua: 'Primeiro as coisas da minha mãe.',
};

// ---------- cenas 6 e 7: os pais chegam ----------
export const PAIS2 = {
  briga: [
    ['mae', 'Tá, mas isso não significa nada, seu maluco!', { gesto: 'nega' }],
    ['pai', 'Você tá me chamando de maluco? Eu não fui o retardado que achou uma boa ideia trair o marido dois dias antes do filho mais velho sair de casa!', { gesto: 'discute' }],
    ['mae', 'Eu não tô traindo ninguém, porra! Para com essa sua ilusão idiota!', { gesto: 'discute', grita: true }],
    ['pai', 'Então você vai me explicar de novo que conversas eram aquelas que eu achei no seu celular!', { gesto: 'acusa', grita: true }],
    ['mae', 'Que conversas?! Você não fala nada com nada, seu maníaco!', { gesto: 'nega', grita: true }],
  ],
  escada: 'Eu não consigo subir lá…',
  ameaca: ['pai', 'Seu moleque. Se não tiver uma mulher que preste, pode ter certeza que eu te mato e a mato com minhas próprias mãos!'],
};

// ---------- cena 8: na rua ----------
export const FUGA2 = {
  correndo: 'Ele me deu medo. Ela me deu medo, eles me deixaram assustado demais.',
  caio: [['caio', 'Kim! Ei! Sobe aí!']],
};

// ---------- cenas 9 e 10: na casa do Caio ----------
export const CAIO2 = {
  chegou: [
    ['caio', 'Então, cara… Sentimos muito pelo que aconteceu na sua casa…'],
    ['mike', 'Pois é… Que sorte que o Caio estava passando por lá na hora, senão… não sei do que seria da sua mãe agora.'],
    ['kim', 'Mike, cala a boca, por favor… Tô tentando processar o que acabou de acontecer.'],
  ],
  consolo: ['caio', 'Ei, cara… Vai ficar tudo bem, beleza? A sua mãe vai ficar bem, não se preocupe…'],
  dormir: [
    ['caio', 'Não fica pensando nisso… Depois podemos ver o que fazemos pra te animar, certo? Agora a gente pode só dormir… pra descansar e decidir melhor, não?'],
    ['paul', 'Sim… Durma pra descansar, passou por muita coisa. Você é um bravo amigo…'],
  ],
  pai: ['pai', 'CADÊ VOCÊ?', { grita: true }],
  resposta: ['kim', 'Vou dormir fora hoje.'],
  corte: ['pai', 'VOCÊ TÁ MORT-', { grita: true, corta: .3 }],
  portaAntes: 'Primeiro eu tenho que me sentir seguro.',
  protege: 'Isso vai me deixar seguro.',
};

// ---------- descrições dos objetos no Capítulo 2 ---------- [manhã, dia, —]; o que não está aqui não aparece
const nada = Object.fromEntries(Object.keys(OBJETOS).map((k) => [k, [null, null, null]]));
export const OBJETOS2 = { ...nada,
  espelho: ['Nem dá tempo de arrumar o cabelo.', null, null],
  janelaQ: ['O sol já tá alto demais.', null, null],
  relogio: ['Tô muito atrasado!', 'Ainda é cedo. Era pra eu estar na aula.', null],
  geladeira: ['Não dá tempo de fazer nada.', 'Não tô com fome.', null],
  camaPais: ['Eles nem dormiram aqui?', 'A cama tá toda revirada.', null],
  roupasPais: ['Tá muito pior do que ontem…', 'Tá tudo jogado.', null],
  janelaP: ['O carro não tá lá fora.', 'A rua tá vazia de novo.', null],
  sofa: [null, 'Depois eu sento um pouco.', null],
};
