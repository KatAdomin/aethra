// ============================================================================
// TEXTOS DO TERCEIRO DIA. Mesmo formato de dialogos.js.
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
  entrou: '…Nossa.',
  retrato: 'Está quebrado na cara da minha mãe…',
  saiuDoQuarto: 'Eu… tô com medo de me envolver nisso.',
  transicao: 'Eu não pensei nisso… Aonde eles estão?',
};

// ---------- cena 3: o zelador ----------
export const ESCOLA2 = {
  zelador: [
    ['zelador', 'Ei, ei, garotinho! Não pense que vai se atrasar desse jeito e entrar na escola normalmente!'],
    ['kim', 'Por favor, seu zelador! Eu me atrasei só dois minutinhos! Eu te imploro!'],
  ],
  nao: ['zelador', 'Não é não! Pode ir pra casa, jovem. E nem pense em me pedir de novo, senão te dou uma vassourada!'],
  mas: ['kim', 'Mas…'],
  volta: 'Tá bom… Não vale a pena discutir. Vou só voltar pra casa mesmo. Espero que eles já tenham se resolvido.',
};

// ---------- cenas 4 e 5: a ligação e as coisas da mãe ----------
export const LIGACAO2 = {
  antes: [['kim', 'Mãe? T-tudo bem?'], ['mae', 'Oi, meu filho. A mãe tá ótima… Aonde você está agora?']],
  corte: ['kim', 'Eu tô voltando pra casa. Me atrasei hoje e o zelador não me deixou en-', { corta: true }],
  parou: ['kim', '…Meu Deus.', { pausa: .4 }],
  depois: [
    ['mae', 'F-filho? Kim! O que aconteceu aí? Tudo bem?'],
    ['kim', 'Oi, mãe! Um caminhão me deu um susto aqui… Já estou em casa, não se preocupa.'],
    ['mae', 'Meu Deus… Você tá bem mesmo? Não se machucou?'],
    ['kim', 'Tô, mãe. Foi só um susto. Já estou em casa.'],
    ['mae', 'Tá… Ainda bem.', { depois: 1.5 }],
    ['mae', 'Então faz um favor pra mãe, por favor? Pega minhas coisas no meu quarto, coloca numa sacola e deixa na mesa da cozinha.'],
    ['kim', 'Suas coisas? Que coisas?'],
    ['mae', 'O que estiver espalhado por lá, filho. Só coloca tudo numa sacola.'],
    ['kim', 'Tá… Mas pra quê?'],
    ['mae', 'Kim, por favor. Eu tô ocupada agora. Só faz isso pra mim, tá?'],
    ['kim', 'Tá bom.'],
    ['mae', 'Mamãe te ama, viu?'],
    ['kim', 'Também te amo, mãe. Tchau.'],
  ],
  desligou: 'A voz dela tava trêmula…',
  entrou: 'Ela tá querendo arrumar tudo de uma vez?',
  mensagem: 'Mãe, já terminei tudo, ok?',
  semResposta: '…Ela deve estar ocupada mesmo.',
  portaRua: 'Primeiro as coisas da minha mãe.',
};

// ---------- cenas 6 e 7: os pais chegam ----------
export const PAIS2 = {
  carro: 'Eles chegaram?',
  briga: [
    ['mae', 'Tá, mas isso não significa nada! Você tá entendendo tudo errado!', { gesto: 'nega' }],
    ['pai', 'Entendendo errado? Você quer mesmo que eu acredite nisso?', { gesto: 'discute' }],
    ['mae', 'Eu já expliquei o que aconteceu!', { gesto: 'discute' }],
    ['pai', 'Não. Você mudou de assunto todas as vezes que eu perguntei.', { gesto: 'acusa' }],
    ['mae', 'Porque você não escuta! Você já decidiu o que quer acreditar!', { gesto: 'discute' }],
    ['pai', 'Eu vi aquelas conversas no seu celular. Você acha que eu sou idiota?', { gesto: 'acusa', grita: true }],
    ['mae', 'Que conversas?! Você não fala coisa com coisa! Isso virou uma obsessão!', { gesto: 'nega', grita: true }],
    ['pai', 'Não muda de assunto!', { gesto: 'acusa', grita: true }],
    ['mae', 'Eu não tô te traindo, porra! Para com essa sua ilusão idiota!', { gesto: 'discute', grita: true }],
  ],
  solta: ['mae', 'Me solta! Você tá me machucando!', { grita: true }],
  escada: 'Eu não consigo subir lá…',
  aoVer: ['kim', 'Mãe…'], // Kim, ao ver a mãe no chão
  ameaca: ['pai', 'Seu moleque. Se eu descobrir que você-', { corta: .2 }], // aqui começa a crise de ansiedade
};

// ---------- cena 8: na rua ----------
export const FUGA2 = {
  correndo: ['Eu não sabia o que fazer…', 'Ele me deu medo. Ela me deu medo… Eles me deixaram assustado demais.'],
  caio: [['caio', 'Kim?! Ei! Kim, sobe aqui!']],
};

// ---------- cenas 9 e 10: na casa do Caio ----------
export const CAIO2 = {
  comeco: [['caio', 'Então, cara…'], ['caio', 'A gente ficou preocupado. Eu sinto muito por você ter passado por aquilo.']],
  mike: [
    ['mike', 'É… Ainda bem que eu não tava lá pra ver. Quer dizer… não sei nem o que eu teria feito.'],
    ['kim', 'Mike…'],
    ['mike', 'O quê?'],
    ['kim', 'Por favor. Não agora.'],
  ],
  foiMal: ['mike', 'Foi mal.'],
  paul: ['paul', 'Você não precisa contar nada se não quiser, tá?'],
  desabafo: [
    ['kim', 'Eu só… não sei o que aconteceu.'],
    ['caio', 'A gente sabe.'],
    ['kim', 'Não, vocês não entendem. Eu saí de casa de manhã e tava tudo normal. Aí eu voltei e…'],
    ['kim', 'Eu não sei nem se minha mãe tá bem.'],
    ['caio', 'A gente vai descobrir. Mas agora você precisa respirar um pouco.'],
  ],
  ombro: ['caio', 'Você não precisa resolver tudo hoje.'],
  ficar: [['caio', 'Você pode ficar aqui, beleza? Não precisa voltar pra casa agora.'], ['kim', 'Obrigado…'], ['caio', 'Não precisa agradecer.']],
  dormir: [
    ['caio', 'Acho melhor a gente dormir um pouco. Amanhã pensamos no que fazer.'],
    ['paul', 'É. Você passou por muita coisa hoje. Descansa, cara.'],
    ['mike', 'E… se precisar de alguma coisa, pode chamar. Mesmo que seja de madrugada.'],
  ],
  taBom: ['kim', 'Tá bom.'],
  pai: [['pai', 'CADÊ VOCÊ?', { grita: true }], ['pai', 'EU PERGUNTEI ONDE VOCÊ TÁ!', { grita: true }]],
  resposta: ['kim', 'Vou dormir fora hoje.'],
  corte: ['pai', 'VOCÊ TÁ MORT-', { grita: true, corta: .3 }],
  portaAntes: 'Primeiro eu tenho que me sentir seguro.',
  protege: 'Isso vai me deixar seguro.',
  fim: 'Amanhã… Eu preciso acabar com isso tudo.',
};
// ---------- descrições dos objetos no terceiro dia ---------- [manhã, dia, —]; o que não está aqui não aparece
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
