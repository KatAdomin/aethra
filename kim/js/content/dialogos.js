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
  amigo1: { nome: 'Amigo', tom: 1.2 },
  amigo2: { nome: 'Amigo', tom: 1.06 },
  amigo3: { nome: 'Amigo', tom: 1.32 },
  // os mesmos três amigos, já com nome, a partir do Capítulo 1
  mike: { nome: 'Mike', tom: 1.2 },
  paul: { nome: 'Paul', tom: 1.06 },
  caio: { nome: 'Caio', tom: 1.32 },
  zelador: { nome: 'Zelador', tom: .82 },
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
  semRoupa: 'Não vou sair do quarto de pijama. Minha roupa tá dobrada ali no chão.',
  vestiu: 'Pronto. Tudo preto, como sempre.',
  quartoPais: 'Meu pai deve estar dormindo agora… Tenho que ir pra escola, então não quero incomodar.',
  dentes: 'Melhor molhar o rosto e o cabelo também.',
  molhado: 'Bem melhor. Agora sim eu acordei.',
  piaAntes: 'Primeiro os dentes, depois eu molho o rosto.',
  cafeAntes: 'Ainda tenho que escovar os dentes.',
  saiuSemDentes: 'Ainda não terminei de me arrumar.',
  saiuSemCafe: 'Não vou sair de barriga vazia. O café tá na cozinha.',
  carta: ['É, filho!', 'Saí hoje bem cedinho pra ir trabalhar, então deixei seu café da manhã prontinho.', 'Não esquece de comer tudo, viu?', 'Beijos, mamãe! ;)'],
  comeu: 'Comi tudo, mãe. Agora é só sair.',
};
export const IDA_ESCOLA = ['Saí de casa bem disposto. Hoje sinto que vai ser um dia divertido. Marquei com meus amigos depois da escola de ir ao parque jogar um pouquinho de bola.'];

// ---------- cena 5: aula ----------
export const AULA = {
  chama: [['professora', 'Kim! Você parece um pouquinho distraído hoje.', { depois: 1.3 }], ['professora', 'Vou te fazer algumas perguntas pra gente descobrir se você está prestando atenção na aula, tudo bem?']],
  acertos: ['Olha só! Parece que alguém estava prestando atenção!', 'Isso mesmo, Kim! Muito bem.', 'Certinho! Tá vendo como você consegue?', 'Exatamente! Gostei de ver.'],
  // [resposta] é trocado pela alternativa certa
  erros: ['Ah, não! A resposta era [resposta]. Vamos prestar um pouquinho mais de atenção, Kim.', 'Quase! O certo era [resposta]. Dá uma revisada nisso depois, tá?', 'Hum, não foi dessa vez. Era [resposta]. Olha pro quadro comigo, Kim.', 'Não, não… A resposta certa é [resposta]. Tá com a cabeça onde, menino?'],
  fim: ['Hoje foi um dia meio chato. A professora ficou chamando minha atenção praticamente a aula inteira.', 'Mas agora vou encontrar meus amigos no parque!'],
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
  chegou: [['amigo1', 'Ah, finalmente chegou! Já estávamos tirando os times sem você!', { gesto: 'aceno' }]],
  ligacao: [['mae', 'Kim, está no parque ainda, querido?'], ['kim', 'Sim, mãe. Por quê?'], ['mae', 'Seu irmão está indo aí te buscar. Vamos dar uma despedida especial pra ele hoje.'], ['kim', 'Ah, tinha esquecido…', { pensa: true }], ['kim', 'Ah, tá bom! Vou esperar ele.']],
  depois: 'Ele sempre anda com a moto dele, então vai chegar super rápido! Tenho que aproveitar o máximo que posso.',
  naoDeu: [['kim', 'Nem deu pra aproveitar direito…', { depois: .8 }], ['kim', 'Valeu, pessoal! Tenho que ir!']],
  // depois do tropeço (falas curtas, passam sozinhas enquanto o cronômetro corre)
  tombo: [['amigo1', 'Kim! Você tá bem, cara?!'], ['amigo3', 'Nossa, que tombo! Machucou?'], ['kim', 'Tô… tô bem. Só ralei a mão.'], ['amigo2', 'Vai com calma, respira um pouco.']],
  perdeu: 'Perdi quase todo o tempo aqui no chão…',
  colega: 'Seu time',
};

// ---------- cena 10: moto ----------
export const MOTO = {
  conversa: [['irmao', 'E aí, conseguiu fazer gol?', { pausa: .8 }], ['kim', 'Ah, nem consegui jogar! Eu tropecei e quando fui voltar você apareceu!', { pausa: .8 }], ['irmao', 'Ah, da próxima vez eu demoro mais então!', { pausa: .6 }]],
  fim: ['Vocês foram conversando bastante até chegarem ao destino.'],
};

// ---------- cenas 11 e 12: hamburgueria e despedida ----------
export const HAMBURGUERIA = { fim: ['Nós rimos muito, comemos muito e relembramos um pouco até demais…', 'Mas agora é hora de dar tchau.'] };
export const DESPEDIDA = {
  conversa: [['kim', 'Então você vai pra outra cidade, né? Se cuida lá, cara!'], ['irmao', 'Vou me cuidar sim, mas só se você me garantir que não vai causar nenhuma bagunça sem eu por perto!', { gesto: 'encolhe' }]],
  tchau: [['irmao', 'Tchau, pai, mãe e Kim! Fiquem bem!', { gesto: 'aceno', pausa: 1 }]],
};

// ---------- cena 13: volta de carro ----------
export const CARRO = {
  sono: ['Depois da despedida, vocês entraram no carro, com um silêncio um pouco desconfortável, o que te fez cair no sono.'],
  casa: ['Quando chegaram em casa, você foi direto para sua cama dormir. Estava cheio e com muito sono.'],
};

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
