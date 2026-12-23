// ============================================================================
// TEXTOS DO SÁBADO, o encerramento do prólogo. Mesmo formato de dialogos.js.
// Também ficam aqui os itens do inventário: nome, descrição e desenho.
// ============================================================================
export const TAREFASF = {
  sabado: { titulo: 'Tarefas', itens: [{ id: 'sairCaio', txt: 'Saia da casa de Caio e vá ver sua mãe.' }] },
  procura: { titulo: 'Tarefas', itens: [{ id: 'procurar', txt: 'Procure sua mãe.' }] },
  coisas: { titulo: 'Pegue suas coisas e vá embora', itens: [ // o jogo completa o título com (0 de 4)
    { id: 'guitarra', txt: 'Guitarra' }, { id: 'skate', txt: 'Skate' }, { id: 'roupas', txt: 'Roupas' }, { id: 'frutas', txt: 'Frutas' },
    { id: 'embora', txt: 'Saia de casa.', requer: ['guitarra', 'skate', 'roupas', 'frutas'], oculta: true },
  ] },
};

// ---------- despertar na casa do Caio ----------
export const SABADO = {
  sabado: 'Sábado…',
  sozinho: ['Devem ter ido para suas casas…', 'E o Caio talvez esteja com os pais dele.'],
  pescoco: ['Meu pescoço tá doendo…', 'Dormi de mau jeito.'],
  // o que dá para levar da casa do Caio
  frutas: 'Eles parecem gostar bastante de deixar comida por aqui.', frutasDepois: 'Uma já tá bom.',
  armario: 'Acho que ninguém vai sentir falta disso.',
  gaveta: 'Umas moedas perdidas no meio das tampinhas. Depois eu devolvo.',
  escrivaninha: 'Uma figurinha repetida. O Caio tem umas dez dessa.',
};
// comentários da casa do Caio: [rótulo, texto, posição, tamanho]
export const CASA_CAIO = {
  colchoes: ['Olhar', 'Eles saíram sem me acordar. Nem arrumaram os colchões.', [3.1, .3, 3.6], .8],
  janelaCaio: ['Olhar', 'Já tá claro faz tempo. Nem parece a mesma rua de ontem.', [2.9, 1.5, .02], .6],
  camisa: ['Olhar', 'A camisa nove dele. Ele não deixa ninguém encostar.', [1.75, 1.7, 4.95], .4],
  carrinhos: ['Olhar', 'Ele ainda guarda os carrinhos de quando a gente era pequeno.', [4.92, 1.8, 2.5], .35],
  cofrinho: ['Olhar', 'O cofrinho do Caio. Nesse eu não vou mexer.', [.3, .62, 2.35], .2],
  pcCaio: ['Olhar', 'Desligado. Da última vez a gente ficou jogando até de madrugada.', [.85, .95, .3], .35],
  bola: ['Olhar', 'Toda casa que eu conheço tem uma bola murcha no canto.', [4.75, .2, .28], .25],
  quadroCaio: ['Olhar', 'Uma foto da família dele. Tá todo mundo rindo.', [5.3, 1.6, 4.15], .35],
  plantaCaio: ['Olhar', 'Alguém regou hoje cedo. A terra ainda tá molhada.', [5.85, .7, 4.5], .4],
  geladeiraCaio: ['Abrir', 'Melhor não abrir a geladeira dos outros.', [9.45, 1.2, 3.55], .5],
  gavetaFaca: ['Olhar', 'A gaveta de ontem. Vou deixar ela quieta.', [9.47, .7, 1.7], .25],
  piaCaio: ['Olhar', 'Quatro copos na pia. Um deles é o meu.', [8.25, .98, .35], .35],
  fogaoCaio: ['Olhar', 'Uma cafeteira ainda morna. Os pais dele tomaram café e saíram sem fazer barulho.', [9.3, 1, .35], .35],
};
// ---------- a volta e a casa ----------
export const RETORNO = { rua: '…Ela está bem, né?' };
export const PROCURA = {
  mae: 'Mãe?',
  portaRua: 'Não vou sair sem ver minha mãe.',
  faltam: 'Ainda falta pegar minhas coisas.',
  portaPais: 'Não quero voltar ali.',
};
// comentários da casa revirada; cada um aparece quando o Kim chega perto do objeto
export const CASA_DEPOIS = {
  mesinha: ['Olhar', 'A mesa da sala tá quebrada. Isso não tava assim ontem.', [2.95, .35, 5.35], .5],
  sofaD: ['Olhar', 'Era aqui que todo mundo brigava pelo controle.', [2.5, .5, 7.3], .8],
  tvD: ['Olhar', 'Meu pai via jogo aqui todo domingo, sem piscar.', [2.3, .4, 3.7], .6],
  estanteD: ['Olhar', 'Os livros dela tão todos no chão.', [.7, .35, 2.75], .6],
  retratoD: ['Olhar', 'Nós quatro na praia. O vidro rachou bem no meio.', [.7, .08, 6.6], .35],
  plantaD: ['Olhar', 'Ela regava essa planta todo dia de manhã.', [1.0, .2, 7.95], .4],
  fotosD: ['Olhar', 'Falta uma foto aqui.', [3.3, 2.7, .06], .5],
  sapatosD: ['Olhar', 'Jogaram tudo. Até meu tênis velho.', [6.0, .1, 6.7], .4],
  fogaoD: ['Olhar', 'Ninguém fez café. O fogão tá frio.', [9.52, .95, .4], .35],
  mesaD: ['Olhar', 'Ela sempre deixava alguma coisa pronta nessa mesa.', [8.7, .8, 6.2], .6],
  pratosD: ['Olhar', 'Um monte de caco de prato. Melhor não pisar.', [8.6, .05, 1.35], .5],
  cadeiraD: ['Olhar', 'Uma das pernas soltou.', [7.45, .2, 5.0], .4],
  calendarioD: ['Olhar', 'Sábado. Hoje ela costuma estar em casa.', [6.62, 1.5, 2.35], .3],
  corredorD: ['Olhar', 'O corredor também.', [9.7, 3.3, 1.75], .45],
  camaD: ['Olhar', 'Alguém mexeu nas minhas coisas.', [.62, 3.5, 7.2], .6],
  pcD: ['Olhar', 'Não liga mais.', [4.2, 3.9, 4.35], .4],
  marcaD: ['Olhar', 'O lado do meu irmão. Pelo menos ele não tá vendo isso.', [4.0, 3.2, 7.3], .7],
  espelhoD: ['Olhar', 'Melhor eu não demorar.', [6.8, 4.5, 3.72], .3],
};
// ---------- a última caminhada ----------
export const CAMINHADA = { fim: ['Desde que ele saiu, tudo piorou.', 'Vou te encontrar de novo, pra tudo voltar como era antes.'] };

// ---------- itens do inventário ----------
const svg = (t) => `<svg viewBox="0 0 48 48" aria-hidden="true">${t}</svg>`, p = (c, d) => `<path fill="${c}" d="${d}"/>`;
export const ITENS = {
  faca: { nome: 'Faca', txt: 'Da cozinha da casa do Caio. Kim só quer se sentir seguro.', icone: svg(p('#c3c9d0', 'M21 27 38 6l3 1-2 10-13 14z') + p('#e2e6ea', 'M21 27 38 6l1 5-15 18z') + p('#5a4238', 'M20 26l7 6-3 3-7-6z') + p('#3f2d26', 'M17 29l7 6-9 9-7-6z')) },
  guitarra: { nome: 'Guitarra', txt: 'O instrumento que Kim costumava tocar no quarto.', icone: svg(p('#6a4a37', 'M23 24 40 5l3 3-17 19z') + p('#3a3338', 'M38 3l7 1-1 6-3 1-5-5z') + p('#4a4148', 'M8 30l7-7 5 1 5 5v5l-6 9-9 2-6-7z') + p('#8a2f2b', 'M14 31l5-4 4 4-6 7-4-1z') + p('#cfc8bc', 'M14 38l3-3 2 2-3 3z')) },
  skate: { nome: 'Skate', txt: 'O skate que Kim utilizava para sair de casa.', icone: svg(p('#3a353c', 'M3 17l5 1 5 5h22l5-5 5-1-6 10H9z') + p('#a04a3a', 'M9 27h30l-2 2H11z') + p('#9a9a9c', 'M13 29h6v3h-6zM29 29h6v3h-6z') + p('#d8d0be', 'M12 32l4-2 4 2v4l-4 2-4-2zM28 32l4-2 4 2v4l-4 2-4-2z')) },
  roupas: { nome: 'Roupas', txt: 'Algumas peças pessoais que estavam guardadas no quarto.', icone: svg(p('#4a4650', 'M6 32l18-5 18 5v7l-18 4-18-4z') + p('#5f5b66', 'M8 24l16-5 16 5v7l-16 4-16-4z') + p('#7a5a5c', 'M9 16l15-5 15 5v7l-15 4-15-4z') + p('#94706f', 'M9 16l15-5 15 5-15 5z')) },
  frutas: { nome: 'Frutas', txt: 'Algumas frutas que Kim pode levar consigo.', icone: svg(p('#c78a3a', 'M27 22l7-2 7 5-1 9-7 4-7-4z') + p('#b0452f', 'M8 25l7-4 9 3 2 9-6 7-9-1-5-7z') + p('#cf5d42', 'M8 25l7-4 4 6-6 5z') + p('#5a4630', 'M16 14l2 0 0 8-2 0z') + p('#c9a94c', 'M22 10c8 0 15 3 19 9l-3 2c-5-5-10-6-17-7z')) },
  maca: { nome: 'Maçã', txt: 'Da bandeja da cozinha do Caio.', icone: svg(p('#a8433a', 'M8 24l6-9 10 1 10-1 6 9-3 12-9 7h-8l-9-7z') + p('#c4594a', 'M8 24l6-9 6 2-5 12z') + p('#4a3426', 'M23 8l3-1-1 10h-2z') + p('#7d8f4a', 'M26 11l6-5 6 2-5 5z')) },
  dinheiro: { nome: 'Dinheiro', txt: 'Uns trocados que estavam na casa do Caio.', icone: svg(p('#6f8a6a', 'M4 15l34-4 3 17-34 4z') + p('#8aa583', 'M8 18l27-3 2 10-27 3z') + p('#6f8a6a', 'M18 20l6-2 5 3-1 4-6 1-4-3z') + p('#c9a94c', 'M26 35l6-4 7 1 3 5-5 5-8-1z') + p('#e0c670', 'M26 35l6-4 7 1-7 5z')) },
  figurinha: { nome: 'Figurinha', txt: 'Repetida, da escrivaninha do Caio. Atacante, camisa nove.', icone: svg(p('#e8e2d4', 'M12 5l25 3-4 35-25-3z') + p('#5f8a9a', 'M15 9l18 2-3 24-18-2z') + p('#c9a53c', 'M17 27l12-2 1 10-18-2z') + p('#c79d82', 'M20 15l6 0 1 7-4 4-4-3z') + p('#33241f', 'M19 13l8 0 0 4-8 0z')) },
};
