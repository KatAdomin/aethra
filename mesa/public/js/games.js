// Jogos prontos: o mestre monta um jogo inteiro na mesa com um toque (tabuleiro, peças, baralhos,
// marcadores e um resumo das regras). Roda no servidor e no navegador. Os tabuleiros e as faces das
// cartas são desenhados no navegador (gameart.js), então não precisam de imagens enviadas.
//
// Posições em pixels do "mapa": cada casa tem G pixels.

export const G = 100;

export const GAMES = [
  { id: 'cores', name: 'Cores', icon: '🌈', kind: 'Cartas', blurb: 'Jogo de cartas de cores e números: combine a cor ou o número, use +2, Pular, Inverter e Coringa.' },
  { id: 'truco', name: 'Truco', icon: '🂡', kind: 'Cartas', blurb: 'Baralho de truco (40 cartas, sem 8, 9, 10 e coringas), 3 cartas para cada um e placar de tentos.' },
  { id: 'damas', name: 'Damas', icon: '⛀', kind: 'Tabuleiro', blurb: 'Tabuleiro 8×8 com 24 peças. As peças encaixam nas casas.' },
  { id: 'xadrez', name: 'Xadrez', icon: '♞', kind: 'Tabuleiro', blurb: 'Tabuleiro 8×8 com as 32 peças na posição inicial.' },
  { id: 'magnata', name: 'Magnata', icon: '🏙', kind: 'Tabuleiro', blurb: 'Compra e venda de imóveis: tabuleiro de 40 casas, escrituras, cartas Surpresa e Destino, casas, hotéis, peões e dinheiro.' },
];
export const gameName = (id) => GAMES.find(g => g.id === id)?.name || 'Jogo';

// Tamanho de cada tabuleiro (em casas)
export const BOARDS = {
  feltro: { cols: 14, rows: 9 },
  damas: { cols: 14, rows: 10 },
  xadrez: { cols: 14, rows: 10 },
  magnata: { cols: 19, rows: 11 },
};

const at = (c, r) => ({ x: Math.round((c + 0.5) * G), y: Math.round((r + 0.5) * G) });

// ---------- Cores (jogo de cartas de cores e números) ----------
export const CORES = { r: ['Vermelho', '#d8322f'], y: ['Amarelo', '#f2b705'], g: ['Verde', '#2f9e44'], b: ['Azul', '#1f6fd1'] };
const ACTION = { skip: 'Pular', rev: 'Inverter', d2: '+2' };
function coresDeck() {
  const cards = [];
  for (const [k, [cn, color]] of Object.entries(CORES)) {
    for (let n = 0; n <= 9; n++) for (let i = 0; i < (n ? 2 : 1); i++) cards.push({ title: `${n} ${cn}`, text: '', color, face: `co:${k}:${n}` });
    for (const [a, an] of Object.entries(ACTION)) for (let i = 0; i < 2; i++) cards.push({ title: `${an} ${cn}`, text: '', color, face: `co:${k}:${a}` });
  }
  for (let i = 0; i < 4; i++) cards.push({ title: 'Coringa', text: 'Escolha a cor.', color: '#222222', face: 'co:w:wild' });
  for (let i = 0; i < 4; i++) cards.push({ title: 'Coringa +4', text: 'Escolha a cor; o próximo compra 4.', color: '#222222', face: 'co:w:d4' });
  return { name: 'Cores', back: '#20232b', cards };       // 108 cartas
}

// ---------- Truco (baralho sem 8, 9, 10 e coringas) ----------
export const SUIT = { o: ['♦', 'Ouros', '#c0392b'], e: ['♠', 'Espadas', '#1f1d24'], c: ['♥', 'Copas', '#c0392b'], p: ['♣', 'Paus', '#1f1d24'] };
export const TRUCO_RANKS = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];      // da mais fraca para a mais forte
const RANK_NAME = { A: 'Ás', Q: 'Dama', J: 'Valete', K: 'Rei' };
function trucoDeck() {
  const cards = [];
  for (const [k, [, sn, color]] of Object.entries(SUIT)) {
    for (const r of TRUCO_RANKS) cards.push({ title: `${RANK_NAME[r] || r} de ${sn}`, text: '', color, face: `fr:${r}:${k}` });
  }
  return { name: 'Baralho de truco', back: '#1d4f8f', cards };   // 40 cartas
}

// ---------- Magnata (compra e venda de imóveis) ----------
// 40 casas em volta do tabuleiro, começando na Partida (canto de baixo à direita) e indo no sentido horário
export const MAG_GROUPS = {
  marrom: '#8b5a2b', celeste: '#7cc8f0', rosa: '#d6519c', laranja: '#f08c2a',
  vermelho: '#d8322f', amarelo: '#f2cc1f', verde: '#2f9e44', marinho: '#2a4fa8',
};
const P = (name, group, price) => ({ type: 'prop', name, group, price });
export const MAG_SPACES = [
  { type: 'corner', name: 'Partida', text: 'Passou? Receba 200' },
  P('Rua das Flores', 'marrom', 60), { type: 'destino', name: 'Destino' }, P('Beco do Sapo', 'marrom', 60),
  { type: 'tax', name: 'Imposto de Renda', price: 200 }, { type: 'transp', name: 'Porto', price: 200 },
  P('Rua da Feira', 'celeste', 100), { type: 'surpresa', name: 'Surpresa' }, P('Travessa do Farol', 'celeste', 100), P('Rua do Sol', 'celeste', 120),
  { type: 'corner', name: 'Cadeia', text: 'Só visitando' },
  P('Avenida do Rio', 'rosa', 140), { type: 'util', name: 'Companhia de Luz', price: 150 }, P('Rua das Palmeiras', 'rosa', 140), P('Largo do Mercado', 'rosa', 160),
  { type: 'transp', name: 'Rodoviária', price: 200 },
  P('Rua dos Artistas', 'laranja', 180), { type: 'destino', name: 'Destino' }, P('Praça da Matriz', 'laranja', 180), P('Rua do Comércio', 'laranja', 200),
  { type: 'corner', name: 'Praça Livre', text: 'Descanse' },
  P('Avenida Central', 'vermelho', 220), { type: 'surpresa', name: 'Surpresa' }, P('Rua da Estação', 'vermelho', 220), P('Alameda das Rosas', 'vermelho', 240),
  { type: 'transp', name: 'Estação de Trem', price: 200 },
  P('Rua do Ouro', 'amarelo', 260), P('Avenida Beira-Mar', 'amarelo', 260), { type: 'util', name: 'Companhia de Água', price: 150 }, P('Praça dos Sabiás', 'amarelo', 280),
  { type: 'corner', name: 'Vá para a Cadeia', text: 'Sem receber 200' },
  P('Avenida das Nações', 'verde', 300), P('Rua dos Ipês', 'verde', 300), { type: 'destino', name: 'Destino' }, P('Boulevard Jardim', 'verde', 320),
  { type: 'transp', name: 'Aeroporto', price: 200 }, { type: 'surpresa', name: 'Surpresa' },
  P('Mirante da Serra', 'marinho', 350), { type: 'tax', name: 'Taxa de Luxo', price: 100 }, P('Avenida Imperial', 'marinho', 400),
];
// coluna e linha de cada casa no tabuleiro 11×11
export function magCell(i) {
  if (i <= 10) return [10 - i, 10];
  if (i <= 20) return [0, 10 - (i - 10)];
  if (i <= 30) return [i - 20, 0];
  return [10, i - 30];
}
const houseCost = (price) => (price < 130 ? 50 : price < 210 ? 100 : price < 290 ? 150 : 200);
export function magRent(price) {
  const r = Math.max(2, Math.round(price / 14));
  return [r, r * 5, r * 15, r * 40, r * 52, r * 65].map(v => Math.round(v / 5) * 5 || v);
}
function deedCards() {
  const cards = [];
  for (const s of MAG_SPACES) {
    s.group = s.group || s.type;
    if (s.type === 'prop') {
      const [r, h1, h2, h3, h4, hot] = magRent(s.price);
      cards.push({ group: s.group, title: s.name, color: MAG_GROUPS[s.group],
        text: `Preço ${s.price} · Aluguel ${r} (dobra com o grupo todo) · 1 casa ${h1} · 2 casas ${h2} · 3 casas ${h3} · 4 casas ${h4} · Hotel ${hot} · Cada casa custa ${houseCost(s.price)} · Hipoteca ${s.price / 2}` });
    } else if (s.type === 'transp') {
      cards.push({ group: 'transp', title: s.name, color: '#3a3a3a', text: 'Preço 200 · Aluguel 25 com 1 transporte, 50 com 2, 100 com 3, 200 com os 4 · Hipoteca 100' });
    } else if (s.type === 'util') {
      cards.push({ group: 'util', title: s.name, color: '#6b6b6b', text: 'Preço 150 · Aluguel: 4× o valor dos dados (10× se tiver as duas companhias) · Hipoteca 75' });
    }
  }
  return cards;
}
const SURPRESA = [
  ['Avance até a Partida', 'Receba 200.'], ['Prêmio na loteria', 'Receba 150 do banco.'], ['Restituição do imposto', 'Receba 20.'],
  ['Aniversário!', 'Cada jogador te dá 10.'], ['Venda de ações', 'Receba 50.'], ['Herança de uma tia distante', 'Receba 100.'],
  ['Você ganhou um concurso de bolo', 'Receba 10.'], ['Saída livre da cadeia', 'Guarde esta carta até usar.'],
  ['Viagem de férias', 'Avance até o Aeroporto. Se passar pela Partida, receba 200.'], ['Erro do banco a seu favor', 'Receba 200.'],
  ['Achou dinheiro no casaco', 'Receba 25.'], ['Seguro de vida venceu', 'Receba 100.'], ['Volte 3 casas', ''],
  ['Avance até a Avenida Central', 'Se passar pela Partida, receba 200.'], ['Consultoria bem paga', 'Receba 75.'], ['Juros da poupança', 'Receba 30.'],
];
const DESTINO = [
  ['Vá para a Cadeia', 'Vá direto, sem passar pela Partida e sem receber 200.'], ['Conta do hospital', 'Pague 100.'], ['Multa de trânsito', 'Pague 15.'],
  ['Reforma das casas', 'Pague 25 por casa e 100 por hotel.'], ['Mensalidade da escola', 'Pague 50.'], ['Consulta médica', 'Pague 50.'],
  ['Presidente do clube', 'Pague 50 para cada jogador.'], ['Saída livre da cadeia', 'Guarde esta carta até usar.'],
  ['Chuva de granizo', 'Pague 40 por casa e 115 por hotel.'], ['Celular caiu na água', 'Pague 80.'], ['Avance até a Partida', 'Receba 200.'],
  ['Volte para a Rua das Flores', 'Se passar pela Partida, receba 200.'], ['Taxa de embriaguez', 'Pague 20.'], ['Carro quebrou', 'Pague 60.'],
  ['Doação para a caridade', 'Pague 30.'], ['Imposto atrasado', 'Pague 150.'],
];

// ---------- montagem de cada jogo ----------
// players: [{ id, name, color }]  → { board, sceneName, pieces, decks, tableCards, counters, notes }
export function buildGame(id, players) {
  const out = { pieces: [], decks: [], tableCards: [], counters: [], notes: [] };
  if (id === 'cores') {
    Object.assign(out, { board: 'feltro', sceneName: 'Cores' });
    out.decks.push({ ...coresDeck(), ...at(4.5, 4), dealAll: 7, flipFirst: { ...at(8, 4) } });
    out.notes.push({ ...at(12, 1.6), title: 'Cores · regras', color: '#f4e3a1',
      text: 'Cada um começa com 7. Jogue uma carta da mesma cor OU do mesmo número/símbolo. Pular: o próximo perde a vez. Inverter: muda o sentido. +2: o próximo compra 2. Coringa: escolha a cor. Coringa +4: escolha a cor e o próximo compra 4. Sem jogada? Compre 1. Com 1 carta, avise "Última!". Quem zerar a mão ganha.' });
    return out;
  }
  if (id === 'truco') {
    Object.assign(out, { board: 'feltro', sceneName: 'Truco' });
    out.decks.push({ ...trucoDeck(), ...at(4.5, 4), dealAll: 3, flipFirst: { ...at(6.5, 4) } });
    out.counters.push({ name: 'Nós', value: 0, color: '#1f6fd1', ...at(10, 2) }, { name: 'Eles', value: 0, color: '#d8322f', ...at(10, 6) });
    out.notes.push({ ...at(12.5, 4), title: 'Truco · ordem das cartas', color: '#f4e3a1',
      text: 'Da mais fraca para a mais forte: 4, 5, 6, 7, Q, J, K, A, 2, 3. A carta virada é a "vira": a seguinte a ela vira manilha (♣ > ♥ > ♠ > ♦). Truco vale 3, seis 6, nove 9, doze 12. Quem fizer 12 tentos ganha.' });
    return out;
  }
  if (id === 'damas' || id === 'xadrez') {
    Object.assign(out, { board: id, sceneName: id === 'damas' ? 'Damas' : 'Xadrez' });
    const C0 = 3, R0 = 1;           // o tabuleiro começa na coluna 3, linha 1 (bandejas dos lados)
    if (id === 'damas') {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 0) continue;                       // só nas casas escuras
        if (r < 3) out.pieces.push({ shape: 'checker', color: 'black', ...at(C0 + c, R0 + r), snap: true });
        if (r > 4) out.pieces.push({ shape: 'checker', color: 'white', ...at(C0 + c, R0 + r), snap: true });
      }
    } else {
      const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
      for (let c = 0; c < 8; c++) {
        out.pieces.push({ shape: back[c], color: 'black', ...at(C0 + c, R0), snap: true });
        out.pieces.push({ shape: 'p', color: 'black', ...at(C0 + c, R0 + 1), snap: true });
        out.pieces.push({ shape: 'p', color: 'white', ...at(C0 + c, R0 + 6), snap: true });
        out.pieces.push({ shape: back[c], color: 'white', ...at(C0 + c, R0 + 7), snap: true });
      }
    }
    return out;
  }
  if (id === 'magnata') {
    Object.assign(out, { board: 'magnata', sceneName: 'Magnata' });
    // peões na Partida, um para cada pessoa (com a cor dela)
    const start = magCell(0);
    players.slice(0, 8).forEach((p, i) => out.pieces.push({ shape: 'pawn', color: p.color, label: p.name,
      x: Math.round((start[0] + 0.22 + (i % 3) * 0.28) * G), y: Math.round((start[1] + 0.25 + Math.floor(i / 3) * 0.3) * G) }));
    // casas e hotéis do banco, no meio do tabuleiro
    for (let i = 0; i < 24; i++) out.pieces.push({ shape: 'house', color: '#2f9e44', x: Math.round((6.9 + (i % 6) * 0.42) * G), y: Math.round((6.5 + Math.floor(i / 6) * 0.42) * G) });
    for (let i = 0; i < 8; i++) out.pieces.push({ shape: 'hotel', color: '#d8322f', x: Math.round((7.1 + (i % 4) * 0.6) * G), y: Math.round((8.4 + Math.floor(i / 4) * 0.5) * G) });
    out.decks.push({ name: 'Surpresa', back: '#2f9e44', cards: SURPRESA.map(([title, text]) => ({ title, text, color: '#2f9e44' })), ...at(2.2, 3) });
    out.decks.push({ name: 'Destino', back: '#e07a1f', cards: DESTINO.map(([title, text]) => ({ title, text, color: '#e07a1f' })), ...at(4.8, 3) });
    // escrituras viradas para cima do lado direito, por grupo (é só pegar quando comprar)
    // cada grupo numa coluna, uma carta um pouco abaixo da outra (o nome de cada uma fica à mostra)
    const deeds = deedCards();
    const blocks = [['marrom', 'celeste', 'rosa', 'laranja'], ['vermelho', 'amarelo', 'verde', 'marinho'], ['transp', 'util']];
    blocks.forEach((groups, bi) => groups.forEach((gr, ci) => deeds.filter(d => d.group === gr).forEach((d, k) => {
      const { group, ...card } = d;
      out.tableCards.push({ ...card, faceUp: true, x: Math.round((12.75 + ci * 1.55) * G), y: Math.round((0.1 + bi * 3.3 + 1.05 + k * 0.5) * G) });
    })));
    out.tableDeck = { x: Math.round((12.75 + 2 * 1.55) * G), y: Math.round(8.6 * G) };
    out.tableDeckName = 'Escrituras devolvidas';
    // dinheiro de cada um
    players.slice(0, 8).forEach((p, i) => out.counters.push({ name: p.name.slice(0, 14), value: 1500, color: p.color, shared: true,
      x: Math.round((1.9 + (i % 4) * 1.3) * G), y: Math.round((6.0 + Math.floor(i / 4) * 1.6) * G) }));
    out.notes.push({ x: Math.round(7.4 * G), y: Math.round(3.0 * G), title: 'Magnata · como jogar', color: '#f4e3a1',
      text: 'Todos começam com 1500. Role 2d6 no chat e ande com seu peão. Caiu num lugar sem dono? Pode comprar: pegue a escritura e pague ao banco (mude seu marcador). Caiu no de alguém? Pague o aluguel da escritura. Com o grupo inteiro da mesma cor, construa casas (até 4) e depois hotel. Passou pela Partida, receba 200. Dados iguais 3 vezes: cadeia. Quem falir sai; o último com dinheiro ganha.' });
    return out;
  }
  return null;
}

// Formas de peça aceitas
export const PIECE_SHAPES = ['checker', 'k', 'q', 'r', 'b', 'n', 'p', 'pawn', 'house', 'hotel'];
