// ============================================================================
// TEXTOS DO SEGUNDO DIA. Mesmo formato de dialogos.js.
// ============================================================================
export const TAREFAS1 = {
  manha: { titulo: 'Tarefas', itens: [
    { id: 'vestir', txt: 'Vestir-se.' },
    { id: 'dentes', txt: 'Escovar os dentes.', requer: ['vestir'] },
    { id: 'cafe', txt: 'Tomar café da manhã.', requer: ['vestir', 'dentes'] },
    { id: 'sair', txt: 'Sair de casa.', requer: ['vestir', 'dentes', 'cafe'] },
  ] },
  escola: { titulo: 'Tarefas', itens: [
    { id: 'turma', txt: 'Fale com seus amigos.' },
    { id: 'entrar1', txt: 'Vá com eles até a entrada da escola.', requer: ['turma'], oculta: true },
  ] },
  edfisica: { titulo: 'Educação Física', itens: [{ id: 'jogar1', txt: 'Jogue até o fim da aula.' }] },
  tarde: { titulo: 'Tarefas', itens: [
    { id: 'maeTarde', txt: 'Vá até o quarto dos seus pais e avise sua mãe que você vai sair.' },
    { id: 'sairTarde', txt: 'Saia de casa.', requer: ['maeTarde'], oculta: true },
  ] },
  parque: { titulo: 'Tarefas', itens: [{ id: 'amigos1', txt: 'Encontre seus amigos.' }] },
  jogo: { titulo: 'Tarefas', itens: [{ id: 'jogar2', txt: 'Você e Caio contra Mike e Paul.' }] },
  noite: { titulo: 'Tarefas', itens: [
    { id: 'subir', txt: 'Vá para o seu quarto.' },
    { id: 'tocar', txt: 'Toque um pouco de guitarra.', requer: ['subir'], oculta: true },
    { id: 'dormir', txt: 'Vá dormir.', requer: ['tocar'], oculta: true },
  ] },
};

// ---------- cenas 1 a 3: um novo dia ----------
export const MANHA1 = {
  levantou: 'Bom dia…',
  vazio: 'Ainda não me acostumei com isso.',
  semRoupa: 'Ainda tô de pijama. Minha roupa tá dobrada ali no chão.',
  portaPais: ['…Mãe?', 'Ela não deve estar bem… Mas também não quero incomodar.'],
  dentes: 'Agora o rosto.',
  piaAntes: 'Primeiro os dentes, depois eu molho o rosto.',
  frutasAntes: 'Depois eu como alguma coisa. Ainda tenho que escovar os dentes.',
  semCafe: 'Ué… Não tem nada pronto?',
  maca: 'Pelo visto vou ter que me virar com o que tem por aqui hoje.',
  saiuSemDentes: 'Ainda não terminei de me arrumar.',
  saiuSemCafe: 'Não vou sair de barriga vazia. Deve ter alguma coisa na cozinha.',
  transicao: ['Eu espero que ela esteja bem…'],
};

// ---------- cenas 4 e 5: escola ----------
export const ESCOLA1 = {
  roda: [
    ['mike', 'Cara, aquele golaço que eu fiz foi muito lindo!', { gesto: 'comemora' }],
    ['paul', 'Realmente. Só não entendi por que você tá contando como se tivesse sido uma final de campeonato.'],
    ['mike', 'Porque foi praticamente isso.'],
    ['caio', 'Você fez o gol porque eu tava no gol e resolvi facilitar.', { gesto: 'encolhe' }],
    ['mike', 'Ah, claro. Agora todo gol que eu faço é presente seu?'],
    ['caio', 'Quando você faz contra mim, sim.', { gesto: 'sim' }],
  ],
  conversa: [
    ['kim', 'E aí, pessoal. Como foi o jogo ontem?'],
    ['caio', 'Foi legal. Só não foi melhor porque você teve que ir embora.'],
    ['mike', 'Kim, bora pra lá de novo hoje então! Vamos ter Educação Física, já aquecemos na escola mesmo!'],
    ['kim', 'Beleza. Podem se preparar que hoje eu não vou facilitar pra ninguém.'],
    ['paul', 'Olha só. Já chegou confiante.'],
    ['caio', 'Quero ver manter essa confiança na quadra.'],
    ['kim', 'Vocês vão descobrir.'],
  ],
  fimJogo: [
    ['caio', 'Foi bom, hein?'],
    ['kim', 'Hoje eu cansei de verdade.'],
    ['mike', 'E ainda quer dizer que não estava preparado.'],
    ['kim', 'Eu nunca disse isso.'],
    ['paul', 'Acho que todo mundo precisa de água.'],
  ],
  fimAula: ['Hoje eu cansei, mas pelo menos foi divertido!'],
};

// ---------- cenas 6 e 7: uma tarde diferente ----------
export const TARDE1 = {
  semAvisar: 'Tenho que avisar minha mãe antes de sair.',
  quarto: 'Nossa… O que aconteceu aqui?', // depois disso ele só olha, em silêncio
  mensagem: 'Mãe, vou sair com meus amigos, ok? Te amo!',
  transicao: ['Acho que ela levantou mais tarde e saiu atrasada…'],
};

// ---------- cenas 8 e 9: parque ----------
export const PARQUE1 = {
  chegou: [
    ['mike', 'O Kim chegou! Nós já tiramos os times enquanto você não estava, pra começar mais rápido!', { gesto: 'aceno' }],
    ['caio', 'Pois é. Somos nós dois contra eles.'],
    ['kim', 'Vocês realmente não conseguem esperar?'],
    ['mike', 'A gente esperou. Só não esperou muito.', { gesto: 'encolhe' }],
    ['paul', 'Ele ficou perguntando se você já estava chegando.'],
    ['mike', 'Não precisava contar isso!'],
    ['caio', 'Vem, cara.'],
  ],
  soquinho: [['kim', 'Hoje a gente ganha.'], ['caio', 'É o que vamos ver.']],
  fim: ['Passamos horas jogando sem parar. Minhas pernas doem, mas de um jeito bom…'],
};

// ---------- cenas 10 a 13: noite ----------
export const NOITE1 = {
  semVer: ['Ela ainda nem viu…', 'Deve estar fazendo hora extra.'],
  portaPais: 'Eles trancaram… Não sei se tem gente ou se só queriam evitar que vissem a bagunça.',
  camaAntes: 'Ainda não tô com sono. Vou tocar um pouco antes.',
  portaRua: 'Já tá tarde pra sair de novo.',
  vaiTocar: 'Faz tempo que eu não treino direito.',
  tocou: ['Acho que tô melhorando.', 'Mas ainda tenho escola amanhã. Melhor dormir cedo… Vai que eu consigo prestar mais atenção na aula dessa vez.'],
  hora: '02:37 AM',
  briga: ['…Eles tão brigando?', 'Melhor não me meter.'],
};
// ---------- descrições dos objetos no segundo dia ----------
// chave -> [manhã, tarde, noite]. Uma chave que não está aqui usa a descrição do prólogo (menos à noite).
const DELE = 'Engraçado… ainda parece que ele vai aparecer por aquela porta a qualquer momento.';
export const OBJETOS1 = {
  camaIrmao: [DELE, 'O quarto ficou maior sem as coisas dele. Achei que eu ia gostar mais disso.', 'O lado dele continua vazio.'],
  camaKim: ['Hoje ninguém reclamou do barulho do despertador.', 'Se eu deitar agora, não levanto mais.', null],
  guitarra: ['Melhor não fazer barulho agora.', 'De noite eu toco um pouco.', null],
  pc: ['Agora o computador é só meu. Eu nem sei o que fazer com tanto tempo.', 'Hoje nem precisava revezar… mas o parque é melhor.', 'Hoje não.'],
  posters: ['Os do meu lado ficaram. O outro lado da parede só tem as marcas.', 'Os do meu lado ficaram. O outro lado da parede só tem as marcas.', null],
  quadros: ['Ele levou os desenhos. Dá pra ver certinho onde cada um ficava.', 'Ele levou os desenhos. Dá pra ver certinho onde cada um ficava.', null],
  armario: ['Metade do armário tá vazia. Sobrou um monte de cabide.', 'Metade do armário tá vazia. Sobrou um monte de cabide.', 'Metade do armário tá vazia.'],
  estanteQ: ['Ele levou os CDs dele. Os que ficaram são os que eu menos escuto.', 'Ele levou os CDs dele. Os que ficaram são os que eu menos escuto.', null],
  janelaQ: ['Dia bonito lá fora.', 'Ainda tem bastante sol. Dá tempo de jogar.', 'Já escureceu.'],
  espelho: ['Cara de sono. Normal.', 'Meu cabelo nunca fica do jeito que eu quero.', 'Tô com grama no cabelo.'],
  chuveiro: ['Tomei banho ontem de noite. Tá valendo.', 'Banho só depois do parque.', 'Banho. É. Já já.'],
  fotos: ['Fotos da família. Eu passo aqui todo dia e quase nunca olho.', 'Fotos da família. Eu passo aqui todo dia e quase nunca olho.', 'Nessa aqui eu devia ter uns seis anos, no colo do meu irmão.'],
  sofa: ['A almofada do meu irmão ainda tá amassada no canto dele.', 'A almofada do meu irmão ainda tá amassada no canto dele.', 'Ninguém no sofá hoje.'],
  tv: ['De noite todo mundo assiste junto. Vamos ver como fica agora.', 'De noite todo mundo assiste junto. Vamos ver como fica agora.', 'A essa hora a TV já devia estar ligada.'],
  sapatos: ['Sobrou espaço na sapateira.', 'Sobrou espaço na sapateira.', 'Sobrou espaço na sapateira.'],
  casacos: ['O casaco preto grandão não tá mais aqui.', 'O casaco preto grandão não tá mais aqui.', null],
  fogao: ['Tá frio. Ninguém cozinhou nada hoje.', 'Continua frio.', 'Nada no fogão. Acho que cada um se vira hoje.'],
  piaCoz: ['A louça tá limpa. Ninguém usou nada ainda.', 'A louça tá do mesmo jeito de hoje cedo.', null],
  cafeteira: ['Nem ligaram a cafeteira hoje. Meu pai não sai sem café.', 'Vazia.', null],
  mesa: ['Nada na mesa hoje. Nem bilhete.', 'Nada na mesa.', null],
  geladeira: ['Tem comida, mas nada pronto. Minha mãe sempre deixa alguma coisa pronta.', 'Tem comida, mas nada pronto.', 'Não tô com fome.'],
  calendario: ['O dia de ontem tá circulado. O de hoje não tem nada escrito.', 'O dia de ontem tá circulado. O de hoje não tem nada escrito.', null],
  frutas: [null, 'Tá faltando uma maçã. Fui eu.', null],
  // o quarto dos pais é visto em silêncio
  camaPais: [null, null, null], roupasPais: [null, null, null], comodaPais: [null, null, null], janelaP: [null, null, null],
  janelaS: ['A rua tá tranquila hoje.', 'A rua tá tranquila hoje.', 'As luzes dos vizinhos já tão acesas.'],
  relogio: ['Esse relógio adianta uns cinco minutos. Minha mãe deixa assim de propósito.', undefined, 'Já era pra ter alguém em casa.'],
};
