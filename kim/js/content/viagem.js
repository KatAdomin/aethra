// ============================================================================
// TEXTOS DO CAPÍTULO 1 — a viagem e os gatos. Mesmo formato de dialogos.js.
// Ficam aqui também os itens novos do inventário e as notas.
// ============================================================================
export const TAREFASV = {
  cidade: { titulo: 'Tarefas', itens: [
    { id: 'posto', txt: 'Procure comida no posto 24 horas.' },
    { id: 'hospital', txt: 'Dê uma olhada no hospital.' },
    { id: 'viajar', txt: 'Explore a cidade ou continue sua viagem.', requer: ['posto', 'hospital'], oculta: true },
  ] },
  escolha: { titulo: 'Tarefas', itens: [{ id: 'escolha', txt: 'Escolha.' }] },
  comida: { titulo: 'Tarefas', itens: [{ id: 'comida', txt: 'Busque comida pros gatos.' }] },
};

// ---------- 1. a estrada ----------
export const ESTRADA = {
  longe: 'Ele teve que ir tão longe assim…',
  ultima: 'Eu preciso chegar lá rápido, essa é a última.',
  mae: 'Mãe… Por favor, fique bem.',
};

// ---------- 2 a 5. a cidadezinha ----------
export const CIDADE = {
  semComida: 'Não posso ir sem comida. Aquela maçã era a última.',
  semHospital: 'Ainda não. Quero dar uma olhada naquele hospital antes.',
  volta: 'Eu vim dali. É pro outro lado.',
  skateDentro: 'Aqui dentro não dá.',
  carta: ['Porque não tem ninguém em uma cidadezinha tão bonita como essas? Conheço tanta gente que daria a vida pra viver aqui.'],
  leuCarta: ['Realmente, eu mesmo achei bem calmo aqui, não dá nem vontade de sair.', 'Quando eu achar meu irmão e resolver tudo volto pra cá.'],
  seringa: 'Tá escrito que ajuda a recuperar.',
  fechada: ['Bater', 'Ninguém atende.'], macas: 'Três maçãs. Isso dá pra mais uns dias.',
  pegar: { macas: 'Pegar as maçãs', salgadinho: 'Pegar o salgadinho', agua: 'Pegar a água', suco: 'Pegar o suco', chocolate: 'Pegar o chocolate', dinheiro: 'Pegar o dinheiro', seringa: 'Pegar a seringa', carta: 'Ler a carta', gaveta: 'Abrir a gaveta' },
};
// comentários da cidade: [rótulo, texto]. As posições ficam no cenário (world/cidade.js)
export const COISAS_CIDADE = {
  // posto
  balcao: ['Tocar a campainha', 'Oi? Tem alguém aí?'],
  geladeiraP: ['Olhar', 'Tudo gelado. Alguém repõe isso aqui.'],
  prateleiraP: ['Olhar', 'Salgadinho de cebola. O Caio come isso até no café da manhã.'],
  remedios: ['Olhar', 'Curativo, soro, algodão. Tudo separado por cor.'],
  cadeirasP: ['Olhar', 'A fila de espera mais vazia que eu já vi.'],
  cafeP: ['Olhar', 'Café da máquina. Tá quente ainda.'],
  placaP: ['Olhar', 'Aberto 24 horas. Pelo menos a luz tá acesa.'],
  // hospital
  recepcao: ['Olhar', 'O livro de visitas para no meio de uma linha.'],
  cadeiraRodas: ['Olhar', 'Uma roda ainda gira.'],
  papeis: ['Olhar', 'Um monte de ficha espalhada. A letra é de médico, não dá pra ler nada.'],
  leitos: ['Olhar', 'Quatro camas. Só uma tá arrumada.'],
  aparelho: ['Olhar', 'Isso deve ser mais velho que meu pai.'],
  raiox: ['Olhar', 'Um raio-x de uma mão. Será que esqueceram de buscar?'],
  armarioH: ['Olhar', 'Vazio. Só ficou a marca dos vidros na poeira.'],
  plantaH: ['Olhar', 'Essa aqui ninguém regou.'],
  salaVazia: ['Olhar', 'Não tem nada nessa sala. Nem poeira.'],
  escrivaninhaH: ['Olhar', 'A cadeira tá virada pra janela. Dá pra ver a cidade inteira daqui.'],
  // casa amarela
  a_foto: ['Olhar', 'Um casal e um cachorro. O cachorro é o único que tá olhando pra câmera.'],
  a_livros: ['Olhar', 'Só livro de receita.'],
  a_mesa: ['Olhar', 'Uma xícara só.'],
  // casa azul
  b_cadeira: ['Olhar', 'Uma cadeira de cabeça pra baixo. O resto da casa tá todo arrumado.'],
  b_cama: ['Olhar', 'A cama tá feita. Parece hotel.'],
  b_quadro: ['Olhar', 'Um barco. A gente tá bem longe do mar.'],
  // casa verde
  c_relogio: ['Olhar', 'O relógio caiu e parou às quatro e dez.'],
  c_radio: ['Ligar', 'Só chiado.'],
  c_sofa: ['Olhar', 'Esse sofá é igual ao da minha avó.'],
  // casa rosa
  d_brinquedo: ['Olhar', 'Um trenzinho de madeira. Tava no meio de uma volta.'],
  d_desenho: ['Olhar', 'Um desenho da rua. Tem gente em todas as janelas.'],
  d_cama: ['Olhar', 'Cama de criança. Meu irmão tinha uma colcha parecida.'],
  // casa de tijolo
  e_cadeira: ['Olhar', 'Quebrou bem no encosto. Quem fez isso não limpou.'],
  e_livros: ['Olhar', 'Um livro aberto na última página.'],
  e_planta: ['Olhar', 'A terra tá molhada.'],
  // casarão branco
  f_retrato: ['Olhar', 'Uma família grande. Todo mundo de roupa de domingo.'],
  f_mesa: ['Olhar', 'Mesa posta pra seis. Os pratos tão limpos.'],
  f_relogio: ['Olhar', 'Quatro e dez também.'],
  f_quadro: ['Olhar', 'Esse quadro tá de ponta-cabeça.'],
  f_banheiro: ['Olhar', 'Três escovas de dente num copo.'],
  // casarão marrom
  g_piano: ['Tocar', 'Tá afinado.'],
  g_estante: ['Olhar', 'Tá tudo em ordem alfabética, menos um livro.'],
  g_janela: ['Olhar', 'Uma cadeira virada pra parede. Que lugar estranho pra sentar.'],
  g_cozinha: ['Olhar', 'A louça tá lavada. O pano ainda tá úmido.'],
  // na rua
  fonte: ['Olhar', 'Tem um monte de moeda no fundo. Pedido dos outros eu não pego.'],
  banco: ['Olhar', 'Dá pra ouvir as árvores daqui.'],
  varal: ['Olhar', 'Roupa no varal. Já secou faz tempo.'],
  bicicleta: ['Olhar', 'Uma bicicleta encostada, sem cadeado nem nada.'],
  correio: ['Olhar', 'A caixa de correio tá lotada.'],
  caixotes: ['Olhar', 'Caixote de fruta vazio. Que azar.'],
  carroC: ['Olhar', 'A chave tá no contato. Ninguém tem medo de ladrão aqui.'],
};
// o que Kim diz ao achar dinheiro numa gaveta (uma frase por gaveta, na ordem em que ele acha)
export const ACHADOS = ['Uns trocados. Eu devolvo na volta.', 'Mais um pouco.', 'Isso aqui já paga um lanche.', 'Ninguém vai sentir falta… eu acho.', 'Tava no fundo, embaixo do papel.', 'Moeda perdida é a melhor que tem.', 'Desculpa, seja lá de quem for.', 'Isso ajuda.'];

// ---------- 6. o gato preto ----------
export const GATO = {
  gato: 'Aquilo foi um gato?', meio: 'Por que teria um gato no meio da estrada?', espera: 'Espera aí!', azar: 'Ouvi dizer que eles dão azar…',
};
// ---------- 7 a 11. a floresta ----------
export const FLORESTA = {
  fazendo: 'O que eu tô fazendo…', escondeu: 'Esse bicho com certeza se escondeu num canto que eu nunca vou achar.',
  miau: 'Miau.', miauFome: 'Miau!', voce: 'Você… Pode me aju-', agora: 'E agora…', seguir: 'Seguir', voltar: 'Voltar',
  semSkate: 'No meio do mato não dá pra andar de skate.',
  // voltar
  pesada: 'Minha bolsa tá um pouco mais pesada…',
  // seguir
  ele: 'Ele…', vivo: 'Tá vivo! Que bom… me assustou, pequeno.', hm: 'Hm?', fome: 'Será que tá com fome?', beleza: 'Beleza! Já volto aqui, gatinhos!',
  postinho: 'Eu tenho algumas coisinhas na minha bolsa que peguei do postinho, espero que isso sirva pros dois.',
  foram: 'Ué, foram embora?', psi: 'Psipsips-', esquece: 'Esquece, tô parecendo um idiota fazendo isso pro mato.', magrelo: 'Caramba, tu gosta de me assustar, seu magrelo!', comida: 'Ah é, a comida.',
  voces: 'Vocês…', ficar: 'Podem ficar, mas só me garantam que não vão comer tudo aí dentro, viu?',
  amigos: 'Ter uns amigos vai ser legal, meu irmão queria ter um gatinho preto.',
};

// ---------- notas ---------- papéis guardados no inventário; 'papel' é o texto escrito à mão
export const NOTAS = { residencia: { nome: 'Carta de residência', papel: CIDADE.carta } };

// ---------- itens do inventário ----------
const svg = (t) => `<svg viewBox="0 0 48 48" aria-hidden="true">${t}</svg>`, p = (c, d) => `<path fill="${c}" d="${d}"/>`;
NOTAS.residencia.icone = svg(p('#e8dfc8', 'M9 6l27-2 4 37-27 3z') + p('#c9bfa6', 'M36 4l4 37-3-3-3-33z') + p('#6f7f97', 'M14 13l17-1 0 2-17 1zM15 20l18-1 0 2-18 1zM15 27l16-1 0 2-16 1zM16 34l10-1 0 2-10 1z'));
export const ITENS1 = {
  seringa: { nome: 'Seringa verde', txt: 'Um líquido verde. Recupera a vida.', cura: 50, usar: 'Usar', icone: svg(p('#c9d2d6', 'M12 30L29 13l6 6-17 17z') + p('#5fae5a', 'M14 30l11-11 5 5-11 11z') + p('#8bcf7d', 'M14 30l11-11 2 2-11 11z') + p('#8d9599', 'M27 11l2-2 10 10-2 2zM34 12l5-5 2 2-5 5zM37 4l7 7-2 2-7-7z') + p('#a9b2b7', 'M13 33l2 2-10 9-1-1z')) },
  macas: { nome: 'Maçãs', txt: 'Três maçãs do posto 24 horas.', icone: svg(p('#9c3b33', 'M22 14l5-6 8 1 7 4 0 9-6 6-8-1-5-6z') + p('#a8433a', 'M4 27l5-8 8 1 6 4-1 11-6 6-8-1-4-6z') + p('#c4594a', 'M4 27l5-8 4 2-4 11z') + p('#a8433a', 'M24 30l6-6 8 1 6 5-2 9-6 5-8-1-4-6z') + p('#c4594a', 'M24 30l6-6 4 3-5 9z') + p('#4a3426', 'M31 3l2 0 0 6-2 0zM13 14l2 0 0 6-2 0zM35 20l2 0 0 6-2 0z')) },
  salgadinho: { nome: 'Salgadinho', txt: 'De cebola. O pacote tá mais cheio de ar que de comida.', icone: svg(p('#c98a34', 'M11 7l26-2 2 36-27 2z') + p('#e0aa52', 'M11 7l14-1 1 36-14 1z') + p('#8f3d34', 'M13 18l24-2 1 11-24 2z') + p('#efe2bd', 'M17 21l16-1 0 4-16 1z') + p('#a06d28', 'M11 7l26-2 0 3-26 2zM12 40l27-2 0 3-27 2z')) },
  agua: { nome: 'Garrafa de água', txt: 'Gelada.', icone: svg(p('#7fa8bd', 'M17 16l3-5 8 0 3 5 0 26-2 2-10 0-2-2z') + p('#a9cbd9', 'M17 16l3-5 4 0 0 33-5 0-2-2z') + p('#3f5f8a', 'M20 5l8 0 0 6-8 0z') + p('#e6eef0', 'M17 23l14 0 0 9-14 0z') + p('#5f86a8', 'M19 26l10 0 0 3-10 0z')) },
  suco: { nome: 'Suco de caixinha', txt: 'De uva.', icone: svg(p('#6b4a78', 'M13 14l20-2 3 28-20 3z') + p('#86609a', 'M13 14l10-1 2 29-9 1z') + p('#d9d0de', 'M13 14l4-5 17-1-1 4z') + p('#e8e2d4', 'M29 9l5-7 2 1-5 7z') + p('#4f7a4a', 'M20 22l7-1 1 3-7 1z') + p('#d9c3e0', 'M19 28l3-3 4 0 3 3-1 5-4 2-4-2z')) },
  chocolate: { nome: 'Barra de chocolate', txt: 'Meio amargo. O preferido do irmão do Kim é o outro.', icone: svg(p('#8f3d34', 'M8 27L32 6l9 10-24 21z') + p('#b0503f', 'M8 27L32 6l3 3-24 22z') + p('#e8d6b0', 'M17 26l12-11 3 3-12 11z') + p('#4a2f22', 'M5 31l5-5 9 10-5 5z') + p('#c9c5bb', 'M8 27l3-3 9 10-3 3z')) },
};
