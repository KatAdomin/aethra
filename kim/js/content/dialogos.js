// ============================================================================
// TODOS OS TEXTOS DO JOGO FICAM AQUI. Pode editar à vontade.
// Fala: ['quem', 'texto', { opções }]
//   quem  -> uma chave de PERSONAGENS
//   pensa -> true mostra como pensamento do Kim (itálico, sem voz)
//   gesto -> 'aceno' | 'riso' | 'sim' | 'encolhe' (animação de quem fala)
//   pausa -> segundos a mais nas falas automáticas (cutscenes)
//   depois -> pausa em silêncio depois da fala
// ============================================================================

// nome exibido e altura da voz (1 = normal, maior = mais aguda)
export const PERSONAGENS = {
  kim: { nome: 'Kim', tom: 1.12 },
  mae: { nome: 'Mãe', tom: 1.5 },
  pai: { nome: 'Pai', tom: .74 },
  irmao: { nome: 'Irmão', tom: .92 },
  professora: { nome: 'Professora', tom: 1.42 },
  mike: { nome: 'Mike', tom: 1.2 },
  paul: { nome: 'Paul', tom: 1.06 },
  caio: { nome: 'Caio', tom: 1.32 },
  zelador: { nome: 'Zelador', tom: .82 },
  fazendeiro: { nome: 'Fazendeiro', tom: .66 },
  voz: { nome: 'Rádio', tom: 0 }, // o ruído do rádio é um som próprio
  livro: { nome: 'Mãe, lendo', tom: 1.42 },
  gato: { nome: 'Gato', tom: 0 }, // tom 0 = sem voz murmurada; o miado é um som próprio
};

export const TAREFAS = {
  manha: { titulo: 'Tarefas', itens: [
    { id: 'vestir', txt: 'Vestir-se.' },
    { id: 'dentes', txt: 'Escovar os dentes.', requer: ['vestir'] },
    { id: 'cafe', txt: 'Tomar café da manhã.', requer: ['vestir', 'dentes'] },
    { id: 'sair', txt: 'Sair de casa.', requer: ['vestir', 'dentes', 'cafe'] },
  ] },
  escola: { titulo: 'Tarefas', itens: [{ id: 'entrar', txt: 'Vá até a entrada da escola.' }] },
  volta: { titulo: 'Tarefas', itens: [
    { id: 'mae', txt: 'Vá até o quarto dos seus pais e avise sua mãe que você vai sair.' },
    { id: 'skate', txt: 'Vá até seu quarto e pegue seu skate.', requer: ['mae'], oculta: true },
    { id: 'sair2', txt: 'Saia de casa.', requer: ['mae', 'skate'], oculta: true },
  ] },
  parque: { titulo: 'Tarefas', itens: [{ id: 'amigos', txt: 'Encontre seus amigos.' }] },
  jogo: { titulo: 'Tarefas', itens: [{ id: 'aproveitar', txt: 'Aproveite o máximo que puder.' }] },
};

// ---------- cenas 1 a 3: manhã ----------
export const MANHA = {
  abre: ['Ah… já é de manhã?', 'Só mais cinco minutos…'],
  desliga: 'Tá, tá… já entendi.',
  semRoupa: 'Não vou sair do quarto de pijama. Minha roupa tá dobrada ali no chão.',
  quartoPais: 'Meu pai provavelmente ainda tá dormindo. Melhor não incomodar.',
  dentes: 'Melhor molhar o rosto também.',
  molhado: 'Pronto. Pelo menos isso já foi.',
  piaAntes: 'Primeiro os dentes, depois eu molho o rosto.',
  cafeAntes: 'Ainda tenho que escovar os dentes.',
  saiuSemDentes: 'Ainda não terminei de me arrumar.',
  saiuSemCafe: 'Não vou sair de barriga vazia. O café tá na cozinha.',
  viuCarta: 'Uma carta?',
  carta: ['É, filho!', 'Saí hoje bem cedinho pra ir trabalhar, então deixei seu café da manhã prontinho.', 'Não esquece de comer tudo, viu?', 'Beijos, mamãe! ;)'],
  leuCarta: 'Ela sempre consegue deixar alguma coisa pronta… mesmo quando sai antes de todo mundo.',
};
export const IDA_ESCOLA = ['Hoje promete. Combinei com os meninos de jogar bola depois da escola. Faz um tempo que a gente não consegue se reunir direito.'];

// ---------- cena 5: aula ----------
export const AULA = {
  chama: [['professora', 'Kim? Você está acompanhando a explicação?'], ['kim', 'Tô, professora.'], ['professora', 'Então vamos ver. Pode responder essa questão no quadro?']],
  // [primeira vez, vezes seguintes]
  acerto: ['Muito bem. Vamos para a próxima.', 'Muito bem.'],
  erro: ['Não exatamente. Tente prestar atenção no que estamos fazendo.', 'Não exatamente.'],
  volta: ['professora', 'Certo. Pode voltar para o seu lugar.', { gesto: 'sim' }],
  fim: ['Nossa… achei que essa aula nunca fosse acabar. Pelo menos agora posso encontrar os meninos.'],
};
// ---------- cenas 6 e 7: volta ----------
export const VOLTA = {
  mae: [['kim', 'Mãe, meus amigos me chamaram pra ir ao parque hoje. Já tô saindo, ok?'], ['mae', 'Tá bom, filho! Só se cuida, viu?', { gesto: 'sim' }]],
  semAvisar: 'Tenho que avisar minha mãe antes de sair.',
  semSkate: 'Quase esqueci meu skate. Tá lá no meu quarto.',
  skateAntes: 'Meu skate. Vou avisar minha mãe primeiro, depois eu pego.',
};

// ---------- cenas 8 e 9: parque ----------
export const PARQUE = {
  chegou: [
    ['mike', 'Olha quem resolveu aparecer!', { gesto: 'aceno' }],
    ['paul', 'A gente já tava começando a achar que você tinha esquecido da gente.'],
    ['kim', 'Calma, eu só tive aula. Não precisava fazer um velório.'],
    ['caio', 'A gente tava discutindo os times. E, sinceramente, acho que o Mike já escolheu todo mundo sozinho.'],
    ['mike', 'Porque alguém precisa tomar as decisões por aqui.', { gesto: 'encolhe' }],
    ['paul', 'Você escolheu primeiro e ainda ficou com o time mais forte.'],
    ['mike', 'Isso se chama estratégia.'],
    ['kim', 'Vocês começaram a jogar sem mim e já estão brigando?'],
    ['caio', 'A gente tava esperando você chegar pra começar de verdade.'],
  ],
  ligacao: [
    ['kim', 'Oi, mãe?'],
    ['mae', 'Oi, filho! Tá tudo bem por aí?'],
    ['kim', 'Tá sim. Tô no parque com os meninos.'],
    ['mae', 'Que bom. Só queria avisar que seu irmão está indo te buscar. Não esqueceu do combinado, né?'],
    ['kim', 'Ah… verdade. A despedida dele.'],
    ['mae', 'Isso. Ele vai viajar logo, então aproveita um pouquinho com ele também.'],
    ['kim', 'Tá bom. Vou esperar.'],
    ['mae', 'E se cuida, viu? Não fica inventando moda.'],
    ['kim', 'Pode deixar. Tchau, mãe.'],
  ],
  depois: [
    ['kim', 'Parece que vou ter que sair mais cedo.'],
    ['mike', 'De novo? Você acabou de chegar!'],
    ['kim', 'Meu irmão tá vindo me buscar. Ele vai viajar, lembram?'],
    ['paul', 'Ah, é verdade. Então vai lá. Depois a gente continua.'],
    ['caio', 'Aproveita com ele, cara.', { gesto: 'sim' }],
    ['kim', 'Vou tentar. Mas ainda quero uma revanche.'],
  ],
  // no meio do jogo: aparecem e somem sozinhas
  jogando: [['mike', 'Toca aqui, Kim!'], ['caio', 'Boa! Continua!']],
  // depois do tropeço (passam sozinhas enquanto o cronômetro corre)
  tombo: [
    ['mike', 'Kim?! Ei, cara!'],
    ['caio', 'Você tá bem?'],
    ['paul', 'Calma, deixa ele levantar. Tá tudo certo?'],
    ['kim', 'Ai… acho que sim. Minha mão que não gostou muito.'],
    ['mike', 'Cara, você conseguiu tropeçar sem ninguém encostar em você.'],
    ['caio', 'Mike, não ajuda.'],
    ['kim', 'Tudo bem… Só preciso de um segundo.'],
  ],
  irmaoChegou: ['kim', 'Ah, não… Justo agora?'],
  calcada: [
    ['irmao', 'Que foi? Cheguei numa hora ruim?'],
    ['kim', 'Eu nem consegui jogar direito!'],
    ['irmao', 'Então quer dizer que você tava perdendo?'],
    ['kim', 'Não foi isso que eu disse!'],
    ['mike', 'Ele tava indo muito bem… até o chão chamar.', { gesto: 'encolhe' }],
    ['kim', 'Vocês são péssimos amigos.'],
    ['caio', 'Vai lá, Kim. A gente se vê depois.'],
    ['paul', 'Melhoras pra mão!'],
    ['kim', 'Valeu, pessoal. Até amanhã.'],
  ],
  colega: 'Seu time',
};

// ---------- cena 10: moto ----------
export const MOTO = {
  conversa: [
    ['irmao', 'Então, como foi o jogo?', { pausa: .5 }],
    ['kim', 'Foi legal. Quer dizer… eu quase não joguei.', { pausa: .4 }],
    ['irmao', 'Como assim?', { pausa: .3 }],
    ['kim', 'Caí logo no começo. Acho que meu talento é mais pra ficar no chão.', { pausa: .5 }],
    ['irmao', 'Bom, pelo menos você já descobriu no que não é bom.', { pausa: .5 }],
    ['kim', 'Nossa, obrigado pelo apoio.', { pausa: .5 }],
    ['irmao', 'Tô brincando. Na próxima você faz um gol por mim.', { pausa: .7 }],
    ['kim', 'Você vai estar longe pra ver.', { pausa: 1 }],
    ['irmao', 'Então vai ter que me contar.', { pausa: 1 }],
  ],
  fim: ['Vocês foram conversando bastante até chegarem ao destino.'],
};

// ---------- cenas 11 e 12: hamburgueria e despedida ----------
export const HAMBURGUERIA = {
  mesa: [
    ['mae', 'Kim, você tá comendo muito rápido. Vai acabar engasgando.', { pausa: .4 }],
    ['kim', 'Tô com fome, mãe.', { pausa: .3 }],
    ['irmao', 'Ele sempre come assim. Parece que alguém vai roubar o prato dele.', { pausa: .4 }],
    ['kim', 'Pelo menos eu não fico meia hora escolhendo o que pedir.', { pausa: .5 }],
    ['pai', 'Deixa o menino comer.', { pausa: .4 }],
    ['mae', 'Eu só estou falando pra ele ter calma.', { pausa: .4 }],
    ['irmao', 'Deixa, mãe. Hoje é o último jantar em que você vai poder reclamar disso pessoalmente.', { pausa: .8 }],
    ['kim', 'Você fala como se fosse mudar de planeta.', { pausa: .4 }],
    ['irmao', 'Dependendo de como você se comportar, talvez eu mude.', { pausa: .6 }],
  ],
  fim: ['Nós rimos muito, comemos muito e relembramos um pouco até demais…', 'Mas agora é hora de dar tchau.'],
};
export const DESPEDIDA = {
  conversa: [
    ['kim', 'Então… é amanhã mesmo?'],
    ['irmao', 'É. Já tá tudo organizado.', { gesto: 'sim' }],
    ['kim', 'Vai ser estranho sem você aqui.'],
    ['irmao', 'Estranho? Você vai finalmente ter o quarto só pra você.', { gesto: 'encolhe' }],
    ['kim', 'Eu não queria dizer isso.'],
    ['irmao', 'Eu sei, idiota.', { depois: 1.6 }],
    ['irmao', 'Mas a gente vai se falar. Não é como se eu estivesse desaparecendo.'],
    ['kim', 'Promete?'],
    ['irmao', 'Prometo. E tenta não destruir a casa enquanto eu estiver fora.'],
    ['kim', 'Não posso garantir.'],
  ],
  // depois do abraço
  tchau: [['irmao', 'Se cuida, Kim.'], ['kim', 'Você também.']],
};

// ---------- cena 13: volta de carro ----------
export const CARRO = { quieto: 'Acho que todo mundo ficou meio cansado depois de hoje.', sono: 'Amanhã vai ser estranho acordar sem ele aqui.' };
// ---------- descrições dos objetos ----------
// chave do objeto -> [rótulo do botão, descrição de manhã, descrição na volta (opcional)]
export const OBJETOS = {
  camaIrmao: ['Olhar', 'A cama do meu irmão já tá arrumada. Ele sempre acorda antes de mim.', 'A cama do meu irmão. Ele nem deixa eu sentar nela.'],
  camaKim: ['Olhar', 'Minha cama. Dava pra dormir mais umas três horas fácil.', 'Se eu deitar agora, não levanto mais.'],
  guitarra: ['Tocar', 'Minha guitarra. Ainda não sei tocar uma música inteira, mas tô chegando lá.', 'Preciso trocar essa corda. Depois eu vejo isso.'],
  pc: ['Olhar', 'O computador é meu e do meu irmão. Na teoria a gente reveza.', 'Hoje era meu dia no computador… mas o parque é melhor.'],
  posters: ['Olhar', 'Meu irmão que me mostrou essas bandas. Hoje eu gosto mais delas do que ele.'],
  quadros: ['Olhar', 'Foi meu irmão que fez esses desenhos. Ele diz que são só rabiscos.'],
  armario: ['Olhar', 'Metade minha, metade dele. Fica tudo preto do mesmo jeito.'],
  estanteQ: ['Olhar', 'CDs, revistas, uns bonecos velhos. A gente nunca joga nada fora.'],
  mochilaIrmao: ['Olhar', 'As caixas do meu irmão. Ele já começou a separar as coisas dele.'],
  janelaQ: ['Olhar', 'Dia bonito lá fora.', 'Ainda tem bastante sol. Dá tempo de jogar.'],
  espelho: ['Olhar', 'Cara de sono. Normal.', 'Meu cabelo nunca fica do jeito que eu quero.'],
  chuveiro: ['Olhar', 'Tomei banho ontem de noite. Tá valendo.', 'Banho só depois do parque.'],
  vaso: ['Olhar', 'Não preciso agora.'],
  fotos: ['Olhar', 'Fotos da família. Nessa aqui eu devia ter uns seis anos, no colo do meu irmão.'],
  plantaC: ['Olhar', 'Minha mãe rega essa planta todo domingo. Todo domingo mesmo.'],
  sofa: ['Olhar', 'O lugar do meu pai é o canto direito. Ninguém nunca combinou isso, só é.'],
  tv: ['Olhar', 'De noite todo mundo assiste junto. Quer dizer, mais ou menos junto.'],
  estante: ['Olhar', 'Os livros são quase todos da minha mãe. Meu pai diz que vai ler um dia.'],
  relogio: ['Olhar', 'Esse relógio adianta uns cinco minutos. Minha mãe deixa assim de propósito.'],
  sapatos: ['Olhar', 'Os sapatos de todo mundo. Os do meu irmão ocupam metade do espaço.'],
  casacos: ['Olhar', 'Os casacos ficam aqui. O preto grandão é do meu irmão.'],
  frutas: ['Olhar', 'Minha mãe sempre gosta de comprar bastante fruta quando vai ao mercado. Ela adora essas coisas.'],
  geladeira: ['Olhar', 'Tem uns ímãs de pizzaria e um desenho meu do primário. Minha mãe se recusa a tirar.'],
  fogao: ['Olhar', 'Ainda tá morno. Ela deve ter saído faz pouco tempo.', 'Meu pai só sabe fazer ovo. Mas o ovo dele é bom.'],
  piaCoz: ['Olhar', 'A louça tá limpa. Se eu sujar, eu que lavo.', 'Tem louça de hoje cedo aqui. Eu lavo depois. Juro.'],
  cafeteira: ['Olhar', 'Café. Meu pai toma umas cinco xícaras por dia.'],
  mesa: ['Olhar', null, 'O café que minha mãe deixou hoje cedo tava muito bom.'],
  calendario: ['Olhar', 'O dia de hoje tá circulado no calendário. Letra da minha mãe.'],
  portaServico: ['Abrir', 'É a lavanderia. Não tenho nada pra fazer aí.'],
  janelaS: ['Olhar', 'A rua tá tranquila hoje.'],
  camaPais: ['Olhar', null, 'O quarto deles é sempre arrumado. Não sei como.'],
  comodaPais: ['Olhar', null, 'Uma foto do casamento deles. Meu pai já tinha esse bigode.'],
  janelaP: ['Olhar', null, 'Dá pra ver a rua inteira daqui.'],
};
