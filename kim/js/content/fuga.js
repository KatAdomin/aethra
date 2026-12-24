// ============================================================================
//  CAPÍTULO 2 — A FUGA DA FAZENDA: falas, tarefas, itens e descrições
//  s(um, dois): texto para a rota de um gato e para a de dois.
// ============================================================================
const svg = (c) => `<svg viewBox="0 0 48 48" aria-hidden="true">${c}</svg>`, p = (c, d) => `<path fill="${c}" d="${d}"/>`;

export const TAREFAS2 = {
  sair: { titulo: 'Fazenda', itens: [{ id: 'sairCampos', txt: 'SAIA DOS CAMPOS DO FAZENDEIRO' }] },
  alto: { titulo: 'Fazenda', itens: [{ id: 'alto', txt: 'ENCONTRE UM JEITO DE SUBIR NO TOPO DO LOCAL MAIS ALTO DA FAZENDA!' }] },
  silencio: { titulo: 'Interior da construção', itens: [{ id: 'sairQuieto', txt: 'Saia pela portinha sem acordar os animais.' }] },
  volta: { titulo: 'Interior da construção', itens: [{ id: 'chegouCama', txt: 'Volte para a cama sem acordar os animais.' }] },
};
export const MISSAO = {
  sucata: 'Recolha a sucata dentro dos viveiros', escada: 'MONTE UMA ESCADA COM A SUCATA', chaves: 'Abra os viveiros com a chave dos animais',
  racao: 'Recolha a ração de todos os viveiros', entrar: 'Volte para dentro da construção',
  gato: 'DISTRAIA O FAZENDEIRO PARA KIM SUBIR NAS ESCADAS', derruba: 'Derrube a escada antes do fazendeiro', saida: 'Corra para a saída',
};

// ---------- 1 e 2. acordando e o andar de baixo ----------
export const ACORDA = {
  persegue: 'O despertador me persegue até aqui?', cinco: 'Só mais cinco minutinhos…', hm: '…Hm?', desculpa: 'Ah, me desculpa! Você tava miando igualzinho meu despertador!', bravo: 'Miau!!',
  foram: 'Os animais… foram embora?', chaves: 'Você encontrou as chaves pros cercadinhos! Que bom!',
};
// ---------- 3. a noite ----------
export const NOITE = {
  descansar: 'Certo, deu pra descansar um pouco… A gente precisa dar um jeito de sair daqui.', velho: 'Aquele velho tem uma cara muito simpática, mas tá me dando uma sensação péssima.', melhorNao: 'Melhor não, se eu fizer muito barulho corro o risco dele me ver.',
  droga: 'Droga! Ele nos prendeu aqui.', pensar: 'Vamos precisar pensar em uma forma de sair daqui…', grande: 'Só que esse campo é grande demais pra ver tudo do chão, preciso subir em algum lugar alto primeiro.', loucuras: 'Vamos ter que fazer loucuras…',
};
// as chaves que o gato traz para quem passou direto por elas
export const TROUXE = { valeu: 'Ah, valeu! Aonde conseguiu elas?', miau: 'Miau!', ta: 'Tá né… Não te entendi…' };
// ---------- 4. viveiros ----------
export const VIVEIROS = {
  baruiera: 'QUE BARUIERA É ESSA COM MEUS BICHO?', aprender: 'Eles estão dormindo. Ande um pouco e pare: parado, o barulho diminui.', esconda: 'Esconda-se atrás de alguma coisa até ele voltar para casa.',
  volta: ['Deve ter sido o vento…', 'Oxe… Tem nada aqui.'], trancado: 'Trancado. Cada viveiro deve ter uma chave.',
};
// ---------- 5. o topo ----------
export const TOPO = {
  bora: 'Então bora?', miau: 'Miau!', lindo: 'Caramba… Esse lugar é lindo!', plano: 'Agora o plano…', jasei: 'Já sei! Nós obviamente não conseguiríamos nem escalar e muito menos passar pelo portão com força bruta, mas, com certeza todos esses animais sim!',
  distraiam: ['Vou precisar que distraia o fazendeiro enquanto eu recolho a comida desses animais amanhã de manhã, hoje tem animais demais nos viveiros e é muito perigoso.', 'Vou precisar que distraiam o fazendeiro enquanto eu recolho a comida desses animais amanhã de manhã, hoje tem animais demais nos viveiros e é muito perigoso.'],
  temos: 'Então temos um plano.', texto: 'Tenho que sair daqui o mais rápido possível, preciso do meu irmão.',
};
// ---------- 6 a 8. a manhã, a patrulha e a ração ----------
export const MANHA = {
  obrigado: ['Obrigado. Bora botar esse plano em prática hoje!', 'Obrigado, gente. Bora botar esse plano em prática hoje!'], miau2: 'Miau!!', sozinho: 'Ele tá falando sozinho?', miauq: 'Miau…', estranho: 'Velho estranho.', miau: 'Miau!',
  comidas: 'Certo, precisamos pegar as comidas dos animais.', fiquem: ['Você fica aqui, e me grita caso ele se aproxime!', 'Vocês ficam aqui, e me gritem caso ele se aproxime!'],
  aprender: 'Quando ouvir um miado, saia da vista dele. Atrás de uma construção ele não te enxerga.', animais: 'De manhã eles estão todos aqui embaixo de novo…', falta: 'Ainda falta ração em algum viveiro.',
};
export const FAZENDEIRO2 = {
  resmunga: ['Esses bicho tão é inquieto…', 'Uai, cadê aquele menino?', 'Portão reforçado, sim sinhô…'], viu: ['Ocê aí! Volta aqui!', 'Tá fazendo o quê com meus bicho?', 'Para aí, menino!'], perdeu: ['Sumiu… Onde é que ocê se meteu?', 'Oxe, tava aqui agorinha…'], quem: ['Uai… Quem tá aí?', 'Tem alguém aí?'], pegou: 'Te peguei!',
  gatoOuve: ['Que miado é esse?', 'Gato? Na minha fazenda?'], gatoViu: ['Volta aqui, bicho danado!', 'Ah, se eu te pego!'], gatoAlto: ['Desce já daí!', 'Ocê tem que descer uma hora!'], gatoCansou: ['Arre… Deixa esse gato pra lá.', 'Tô véio demais pra isso…'],
  achou: 'Então ocê tá aí seu fi da peste!', catar: 'Eu vou te catar seu vagabundo!',
};
// ---------- 9. a bomba de ração ----------
export const BOMBA = {
  misturei: 'Certo, misturei todas as rações aqui, agora precisamos de algo pra jogar as rações pra fora…', ideia: 'Eu não tenho ideia… Eu acho que vamos precisar sair de novo em busca de algo para-', ei: 'Ei! Não é hora de brincar!', roupas: 'Espera… As roupas! Óbvio, como não pensei nisso!', pronta: 'Aí está! Nossa bomba de ração!', vamos: 'Ok, ok! Vamos logo! Não quero mais perder tempo aqui!',
  conto: ['Conto com a sua distração!', 'Conto com a distração de vocês!'], texto: 'Espero que dê certo…',
};
// ---------- 10 a 14. o gato, o plano e a estrada ----------
export const PLANO = {
  gatoPC: 'WASD anda · Shift corre · Espaço pula · Q mia', gatoCel: 'Use os botões para pular e miar.', dica: 'Mie para o fazendeiro ir atrás de você e suba em algum lugar alto.', pego: 'Ele quase te pegou!', valeu: 'Valeu, cara! Mandou bem.', jogar: 'Agora… É hora de jogar!',
  correria: 'Certo, vamos continuar essa correria!', miau: 'Miau!', texto: 'Irmão, sinto que estou cada vez mais perto! Me aguarde!', continua: 'CONTINUA',
};

export const ITENS2 = {
  chaves: { nome: 'Chave dos animais', txt: 'Um molho de chaves com etiquetas: cada uma tem o nome de um bicho. Abre os viveiros.', icone: svg('<circle cx="17" cy="16" r="9" fill="none" stroke="#a8a49c" stroke-width="3"/>' + p('#c9a94c', 'M12 23l4 1-3 17-5-1 1-4-2-1 1-3 2 0z') + p('#b8b4ac', 'M20 24l4-1 7 15-4 3-3-4-2 1-1-3 1-1z') + p('#9a5146', 'M27 15l12-3 2 7-12 3z') + p('#e6dfcc', 'M30 16.500l7-1.800 .7 2.300-7 1.800z')) },
  sucata: { nome: 'Sucata', txt: 'Pedaços de ferro velho que estavam nos viveiros. Empilhados, viram uma escada.', icone: svg(p('#8a5a3e', 'M5 30l30-8 6 9-30 9z') + p('#6f665e', 'M9 12l9-3 8 24-9 3z') + p('#a07a5a', 'M24 8l5-1 6 22-5 1z') + '<circle cx="35" cy="16" r="7" fill="none" stroke="#7a6a5e" stroke-width="3.500"/>' + p('#7a6a5e', 'M34 9h2v14h-2zM28 15h14v2H28z')) },
  racao: { nome: 'Ração', txt: 'Milho, farelo e grãos dos potes dos viveiros.', icone: svg(p('#7d7a76', 'M7 24h34l-5 16H12z') + p('#a5a29c', 'M7 24h34l-1.500 5h-31z') + p('#c9a94c', 'M10 24l5-8 9-4 9 3 5 9z') + p('#e0c670', 'M18 17l3-1 1 3-3 1zM27 15l3 1-1 3-3-1zM22 21l3 0 0 3-3 0z')) },
  bomba: { nome: 'Bomba de ração', txt: 'Um saco feito com as roupas e amarrado com as tiras da bolsa, cheio até a boca de comida de bicho. O nome é só brincadeira.', icone: svg(p('#4a5240', 'M10 22l8-8h13l8 9 1 13-9 7H16l-8-7z') + p('#7a5a5c', 'M10 22l12-3 4 24H16l-8-7z') + p('#5f5b66', 'M29 18l10 5 1 13-9 7z') + p('#c9b48c', 'M17 9l7 4 8-5-2 8H18z') + p('#2b2622', 'M17 14h15v3H17z') + p('#c9a94c', 'M30 5l3 1-1 3-3-1zM36 10l3 0 0 3-3 0z')) },
};
// o que dá para olhar em volta, à noite
export const COISAS_NOITE = {
  nEspantalho: ['Olhar', 'De noite ele parece uma pessoa. Não gosto disso.', [-11.6, 1.4, -2.9], .5],
  nTrator: ['Olhar', 'O mato já tomou conta dele. Pelo menos serve pra se esconder atrás.', [9, 1, -45.4], .8],
};
