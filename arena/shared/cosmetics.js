// Cosméticos: categorias, espaços, itens e as regras de inventário, iguais no servidor e no navegador.
// Só entram aqui itens cujo recurso já existe no projeto. Nenhum altera atributos: cosmético é só aparência.
// Itens de perfil (ícone, moldura, cartão e título) são desenhados em client/src/cosmetics/badges.js; título é só texto.
//
// Para criar um item: uma linha em ITEMS e o desenho dele em client/src/cosmetics/ (efeitos e miras), em
// client/src/animations/extras.js (animações) ou em client/assets/skins/ (skins, geradas por tools/build_skins.py). Nada muda nos arquivos dos personagens.
import { CHARACTERS, CHARACTER_IDS, displayName } from './characters/index.js';
import { SEASON } from './season.js';
import { FORMATION } from './formation-items.js';

export const CATEGORIES = [
  { id: 'skin', name: 'Skins' },
  { id: 'accessory', name: 'Acessórios', soon: 'Nenhum acessório foi criado ainda. Eles entram aqui quando os modelos chegarem.' },
  { id: 'effect', name: 'Efeitos visuais' },
  { id: 'animation', name: 'Animações' },
  { id: 'other', name: 'Outros' },
];

/** Lugares onde um item é usado. `none`: o que aparece com o espaço vazio. `shared`: vale para todos os personagens.
 *  `profile`: aparece no perfil do jogador, e não no personagem. */
export const SLOTS = {
  skin: { category: 'skin', name: 'Aparência', none: 'Aparência original', when: 'O modelo do personagem.' },
  accessory: { category: 'accessory', name: 'Acessório', none: 'Nenhum', when: 'Preso ao modelo do personagem.' },
  trail: { category: 'effect', name: 'Pegadas', none: 'Nenhuma', when: 'Ficam no chão por um instante enquanto o personagem corre.' },
  arrival: { category: 'effect', name: 'Chegada', none: 'Chegada padrão', when: 'Aparece no começo da partida e sempre que você volta.' },
  finish: { category: 'effect', name: 'Eliminação', none: 'Eliminação padrão', when: 'Aparece no oponente que você elimina.' },
  intro: { category: 'animation', name: 'Apresentação', none: 'Apresentação do personagem', when: 'Toca no lobby e na vitória.' },
  gesture: { category: 'animation', name: 'Gesto', none: 'Pose do personagem', when: 'Toca durante a partida, com a tecla G ou o botão de gesto.' },
  aim: { category: 'other', name: 'Mira', none: 'Mira padrão', shared: true, when: 'Só você vê. Vale para todos os personagens.' },
  icon: { category: 'other', name: 'Ícone', none: 'Retrato do personagem', shared: true, profile: true, when: 'Aparece no seu perfil e nas listas de amigos e equipe.' },
  frame: { category: 'other', name: 'Moldura', none: 'Sem moldura', shared: true, profile: true, when: 'Contorna o ícone onde ele aparecer.' },
  card: { category: 'other', name: 'Cartão', none: 'Cor do personagem', shared: true, profile: true, when: 'O fundo do seu perfil.' },
  title: { category: 'other', name: 'Título', none: 'Sem título', shared: true, profile: true, when: 'Aparece embaixo do seu nome no perfil.' },
};
export const SLOT_IDS = Object.keys(SLOTS);

/** Raridade das skins, da mais simples à mais rara, com o preço em diamantes. Só muda o preço e o destaque: nenhuma dá vantagem.
 *  Diamante só se ganha jogando (shared/honor.js e shared/pass.js); não existe compra com dinheiro. O Caminho da honra inteiro
 *  paga todas as skins juntas, e tests/cosmetics.test.mjs confere isso quando entra skin nova. */
export const RARITIES = {
  common: { name: 'Comum', price: 10 },
  rare: { name: 'Rara', price: 20 },
  epic: { name: 'Épica', price: 30 },
  legendary: { name: 'Lendária', price: 50 },
};
export const RARITY_IDS = Object.keys(RARITIES);
/** Conjuntos: skins com o mesmo tema, uma linha por conjunto, na ordem em que a Loja mostra. */
export const SETS = [
  { id: 'stage', name: 'Palco', desc: 'Para quem gosta de plateia.' },
  { id: 'gala', name: 'Noite de Gala', desc: 'Roupa de festa, luta de verdade.' },
  { id: 'tradition', name: 'Tradição', desc: 'Quimonos e túnicas de tecido pesado.' },
  { id: 'winter', name: 'Inverno', desc: 'Lã, pelo e cachecol.' },
  { id: 'wild', name: 'Outra Forma', desc: 'O corpo inteiro muda, não só a roupa.' },
  { id: 'army', name: 'Tropa', desc: 'Farda, coturno e continência.' },
  { id: 'office', name: 'Ofícios', desc: 'Cada um com o seu trabalho fora da arena.' },
  { id: 'fighter', name: 'Combate', desc: 'Roupa leve, de treino.' },
  { id: 'casual', name: 'Dia de Folga', desc: 'O que cada um veste longe da arena.' },
];
/** Tipo da skin (o fim do id): o nome dela e o conjunto. */
const KINDS = { casual: ['Casual', 'casual'], fighter: ['Combatente', 'fighter'], winter: ['Inverno', 'winter'], gala: ['Gala', 'gala'], kimono: ['Quimono', 'tradition'], punk: ['Punk', 'stage'], stage: ['Estrela Virtual', 'stage'], monk: ['Monge'],
  street: ['Rua', 'casual'], tang: ['Traje Tang', 'tradition'], xmas: ['Natal', 'winter'], cowboy: ['Velho Oeste', 'stage'], rock: ['Roqueiro', 'stage'], crimson: ['Carmesim', 'wild'], stone: ['Pedra', 'wild'],
  water: ['Corpo de Água', 'wild'], thunder: ['Corpo de Raio', 'wild'], patch: ['Retalhos', 'wild'], judge: ['Juiz', 'office'], butler: ['Mordomo', 'office'], farm: ['Roça', 'office'], suit: ['Terno', 'gala'], army: ['Exército', 'army'], knight: ['Cavaleiro', 'tradition'], kilt: ['Escocês', 'tradition'] };

/** Como se consegue: `gems` custa diamantes na Loja (skins, pelo preço da raridade); `starter` todo jogador já tem; `free` se pega na Loja; `reward` só o servidor entrega,
 *  quando a meta é cumprida: `how` é o texto e `goal` é [o que conta em shared/record.js, quanto].
 *  `form` vem da Formação, a honra de cada personagem (shared/formation.js); `of` diz de quem é, nas peças de perfil, que servem com qualquer um.
 *  `pass` só existe no passe de batalha (shared/pass.js): aparece na temporada dele (`season`) enquanto ela estiver aberta e, depois, só para quem o tem. */
const item = (id, name, desc, more) => { const slot = id.split('.')[0]; return { id, slot, category: SLOTS[slot].category, name, desc, by: 'free', ...more }; };
const prize = (id, name, desc, how, ...goal) => item(id, name, desc, { by: 'reward', how, goal });
const season = (at, id, name, desc, more) => item(id, name, desc, { by: 'pass', season: at, how: 'Recompensa exclusiva do passe de batalha.', ...more });
const form = ([id, [frame, card, title, arrival, how, finish, blow]]) => { const n = displayName(id), k = `m${id.slice(-2)}`, by = { by: 'form' }, mine = { ...by, of: id }, only = { ...by, character: id }; return [
  item(`frame.${k}`, frame, `Moldura da Formação de ${n}.`, mine), item(`card.${k}`, card, `Perfil da Formação de ${n}.`, mine), item(`title.${k}`, title, `Título da Formação de ${n}.`, mine), item(`arrival.${k}`, arrival, how, only), item(`finish.${k}`, finish, blow, only)]; };
const skin = (hero, kind, rarity, desc) => item(`skin.${hero}.${kind}`, KINDS[kind][0], desc, { character: hero, by: 'gems', rarity, set: KINDS[kind][1] });
export const ITEMS = [
  skin('character01', 'casual', 'common', 'Blusão claro e largo, calça escura justa e tênis cinza. A venda continua no lugar.'),
  skin('character02', 'casual', 'common', 'Moletom amarelo de zíper, jeans com a barra dobrada e botas vermelhas.'),
  skin('character03', 'casual', 'common', 'Suéter preto, calça cargo verde-oliva e coturnos.'),
  skin('character04', 'casual', 'common', 'Moletom amarelo com capuz, meia-calça escura e tênis azul-marinho.'),
  skin('character06', 'casual', 'common', 'Blusa preta de gola alta, jeans com cinto e sapatilhas verdes. Os óculos ficam.'),
  skin('character10', 'casual', 'common', 'Blusa listrada de um ombro só, dois cintos com estrela, calça larga e tênis de plataforma.'),
  skin('character15', 'casual', 'common', 'Camiseta branca larga, calça cinza franzida na barra e chinelos roxos.'),
  skin('character35', 'casual', 'common', 'Malha cinza de manga arregaçada, calça preta, relógio e óculos escuros.'),
  skin('character09', 'casual', 'rare', 'Sobretudo escuro com gola de pelo, camiseta branca e calça verde-oliva.'),
  skin('character01', 'fighter', 'rare', 'Camiseta preta justa, calça larga presa no tornozelo, faixa na cintura e o rosto à mostra.'),
  skin('character09', 'fighter', 'rare', 'Sem camisa, calça marrom com cinto de fivela dourada e botas de treino.'),
  skin('character21', 'fighter', 'rare', 'Camiseta preta justa, calça branca bem larga com laço na cintura e sapatilhas.'),
  skin('character04', 'winter', 'epic', 'Vestido de tricô com cordão e pompons, meia com babado e sapato de plataforma.'),
  skin('character19', 'winter', 'epic', 'Capa vinho com barra e gola de pelo, tricô claro, meias de lã e botas.'),
  skin('character27', 'winter', 'epic', 'Suéter trançado, cachecol e saia xadrez, fones no pescoço, polainas e botas.'),
  skin('character34', 'winter', 'rare', 'Casaco claro com punhos de pelo, vestido e cachecol vinho e meia-calça branca.'),
  skin('character13', 'gala', 'legendary', 'Vestido longo azul-noite, estola de pelo, colar de pérolas e fitas cruzadas na perna.'),
  skin('character26', 'gala', 'legendary', 'Vermelho de ponta a ponta: rosa no ombro, saia com cauda e flores na sandália.'),
  skin('character33', 'gala', 'epic', 'Vestido longo rosado de manga bufante, com flores e ondas na barra, e salto.'),
  skin('character20', 'kimono', 'legendary', 'Quimono claro de manga larga, faixa estampada, cachecol azul-marinho e sandálias.'),
  skin('character28', 'kimono', 'epic', 'Quimono branco de manga larga, preso por uma faixa azul estampada, e sandálias.'),
  skin('character10', 'punk', 'epic', 'Jaqueta curta de oncinha com pelo, saia jeans, meia-calça rasgada, laço e botas.'),
  skin('character10', 'stage', 'legendary', 'Pronta para o show: gravata, mangas soltas, saia pregueada, meias altas e fones.'),
  skin('character12', 'casual', 'common', 'Colete jeans aberto sobre camiseta magenta, calça jeans e tênis claro com roxo.'),
  skin('character05', 'casual', 'rare', 'Jaqueta escura de gola alta, camiseta branca, calça cargo e tênis claros.'),
  skin('character07', 'street', 'rare', 'Bomber preta fechada, calça reta na canela e tênis preto com detalhe verde. O rosto fica à mostra.'),
  skin('character11', 'casual', 'rare', 'Blusão cru de manga puxada, calça preta e botas marrons.'),
  skin('character41', 'casual', 'rare', 'Cardigã rosa de botões, gargantilha de renda, saia branca de babados e sapato de plataforma.'),
  skin('character16', 'street', 'rare', 'Jaqueta acolchoada enorme, corrente dourada, fones, jeans rasgado e tênis branco.'),
  skin('character12', 'fighter', 'rare', 'Sem camisa, cordão com pingente, faixa branca na cintura e calça larga presa no tornozelo.'),
  skin('character14', 'rock', 'rare', 'Camiseta preta de banda, brincos de argola, pano claro amarrado na cintura e chinelos.'),
  skin('character17', 'crimson', 'rare', 'Marcas de sangue pelo corpo, o braço da rosa em brasa e calça com chamas na barra.'),
  skin('character18', 'stone', 'rare', 'Corpo de rocha rachada, tentáculos de pedra e asas presas na cintura.'),
  skin('character05', 'winter', 'epic', 'Blusão branco, cachecol e luvas azul-royal, com o botão dourado no peito.'),
  skin('character11', 'xmas', 'epic', 'Suéter vinho de rena, cachecol combinando, protetor de orelha felpudo e botas de laço.'),
  skin('character07', 'tang', 'epic', 'Casaco amarelo de gola alta com alamares pretos, punho branco e sapatilhas.'),
  skin('character12', 'kimono', 'epic', 'Quimono lilás xadrez, casaco roxo por cima, leque na faixa e sandálias.'),
  skin('character41', 'punk', 'epic', 'Touca com estrela, suéter listrado, colar de cruz, saia longa de pregas e botas de fivela.'),
  skin('character11', 'cowboy', 'legendary', 'Chapéu de aba larga, bandana vermelha, jaqueta escura, jeans surrado de boca larga e coldre.'),
  skin('character22', 'punk', 'rare', 'Jaqueta de couro larga, top de renda, saia ameixa com corrente, meia escura e botas de plataforma.'),
  skin('character24', 'kimono', 'rare', 'Quimono azul-marinho com ondas de um lado, faixa larga, sandálias de madeira e o topete desfeito.'),
  skin('character25', 'judge', 'rare', 'Juiz à moda antiga: juba e barba brancas, toga preta de manga enorme e peitilho de babados.'),
  skin('character29', 'rock', 'rare', 'Jaqueta de couro com tachas, camiseta de caveira, corrente no cinto, jeans rasgado e botas pesadas.'),
  skin('character30', 'butler', 'rare', 'Fraque de cauda, colete estampado com corrente, plastrão com pedra verde e luvas brancas.'),
  skin('character31', 'farm', 'rare', 'Chapéu de palha com os coques para fora, jardineira azul, corda na cintura e botas.'),
  skin('character32', 'patch', 'rare', 'Boneco de feltro com costura aparente, olhos de botão, jaqueta e calça de retalhos.'),
  skin('character36', 'suit', 'rare', 'Terno escuro aberto sobre gola rolê, corrente e argolas douradas, boina branca e óculos azuis.'),
  skin('character38', 'kilt', 'rare', 'Kilt xadrez, manto preso por broche no ombro, camisa bufante, meia alta e sapato de fivela.'),
  skin('character39', 'army', 'rare', 'Túnica verde-oliva de gola alta, suspensórios e cinto de couro, calça bufante e botas marrons.'),
  skin('character36', 'army', 'epic', 'Farda de gala verde-oliva, quepe, medalhas no peito e a bandeira no braço.'),
  skin('character29', 'water', 'epic', 'O corpo inteiro é água: ondas correndo pela pele, respingos no ar e poças nos pés.'),
  skin('character31', 'thunder', 'legendary', 'Vira o próprio raio: corpo aceso em amarelo, cachecol e descargas saltando para todo lado.'),
  skin('character30', 'knight', 'legendary', 'Armadura preta com friso de bronze, capa forrada de vinho, jabô e uma pedra verde.'),
  ...CHARACTER_IDS.map(id => item(`skin.${id}`, 'Aparência original', 'O visual com que o personagem foi criado.', { character: id, by: 'starter' })),
  ...Object.entries(FORMATION).flatMap(form),
  item('trail.sole', 'Solado', 'A marca escura do calçado, bem de leve.'),
  item('trail.light', 'Passo claro', 'A marca do calçado num tom claro da cor do personagem.'),
  item('trail.paw', 'Patinha', 'Uma patinha pequena no lugar do pé.'),
  item('trail.flower', 'Florzinha', 'Uma flor de cinco pétalas marcada no chão.'),
  item('arrival.pillar', 'Coluna de luz', 'Um feixe desce do céu e abre no chão.'),
  item('arrival.seal', 'Selo no chão', 'Um selo gira sob os pés e se apaga.'),
  item('arrival.whirl', 'Redemoinho', 'Pétalas sobem em espiral em volta do personagem.'),
  item('finish.shards', 'Estilhaços', 'O oponente se parte como vidro.'),
  item('finish.cross', 'Corte cruzado', 'Dois cortes largos e um respingo de tinta.'),
  item('finish.implode', 'Implosão', 'A luz é puxada para dentro e estoura.'),
  item('intro.stretch', 'Aquecimento', 'Alonga os braços e solta os ombros.'),
  item('intro.combo', 'Sequência', 'Três golpes no ar e a guarda montada.'),
  item('intro.leap', 'Salto com giro', 'Uma volta completa no ar, com pouso baixo.'),
  item('gesture.wave', 'Aceno', 'Braço para o alto, cumprimentando.'),
  item('gesture.bow', 'Reverência', 'Uma curvatura lenta e formal.'),
  item('gesture.dance', 'Dança', 'Passo de um lado para o outro, com os braços no ritmo.'),
  item('gesture.call', 'Pode vir', 'Mão estendida, chamando para a luta.'),
  item('aim.dot', 'Ponto', 'Só um ponto no centro.'),
  item('aim.ring', 'Anel', 'Um círculo fino com um ponto no meio.'),
  item('aim.diagonal', 'Diagonal', 'Quatro traços em xis.'),
  item('icon.gate', 'Portal', 'Um portal vermelho contra o céu.'),
  item('icon.moon', 'Lua', 'Lua crescente entre nuvens.'),
  item('icon.wave', 'Onda', 'Uma onda quebrando.'),
  item('icon.fan', 'Leque', 'Um leque aberto.'),
  item('icon.lantern', 'Lanterna', 'Uma lanterna de papel acesa.'),
  item('icon.blossom', 'Flor', 'Cinco pétalas.'),
  prize('icon.sun', 'Sol', 'Sol nascente com raios largos.', 'Vença 10 partidas.', 'w', 10),
  prize('icon.blades', 'Lâminas', 'Duas lâminas cruzadas.', 'Faça 100 eliminações.', 'k', 100),
  prize('icon.knot', 'Laço', 'Um laço firme de duas voltas.', 'Dê 50 assistências.', 'a', 50),
  item('frame.line', 'Filete', 'Uma linha fina e clara.'),
  item('frame.corner', 'Cantoneiras', 'Quatro cantos marcados.'),
  item('frame.brush', 'Pincelada', 'Contorno de tinta, mais grosso de um lado.'),
  prize('frame.rope', 'Corda', 'Uma corda trançada em volta.', 'Termine 10 partidas.', 'n', 10),
  prize('frame.petals', 'Pétalas', 'Pétalas nos cantos de uma linha rosa.', 'Cure 10.000 pontos de vida dos aliados.', 'heal', 10000),
  prize('frame.gold', 'Ouro', 'Borda dupla dourada.', 'Vença 25 partidas.', 'w', 25),
  item('card.map01', 'Santuário', 'O Santuário Suspenso ao fundo.'),
  item('card.map02', 'Distrito', 'O Distrito Urbano à noite.'),
  item('card.map03', 'Complexo', 'Os galpões do Complexo Industrial.'),
  item('card.map04', 'Centro', 'As plataformas do Centro de Treinamento.'),
  prize('card.waves', 'Ondas', 'Ondas em arco, repetidas.', 'Termine 5 partidas.', 'n', 5),
  prize('card.rays', 'Raios', 'Raios que se abrem a partir do canto.', 'Vença 15 partidas.', 'w', 15),
  prize('card.slashes', 'Cortes', 'Faixas inclinadas na cor do personagem.', 'Faça 250 eliminações.', 'k', 250),
  prize('title.debut', 'Estreante', 'Para quem chegou até o fim da primeira.', 'Termine 1 partida.', 'n', 1),
  prize('title.regular', 'Presença Certa', 'Sempre aparece.', 'Termine 25 partidas.', 'n', 25),
  prize('title.veteran', 'Veterano da Arena', 'Conhece cada canto dos mapas.', 'Termine 100 partidas.', 'n', 100),
  prize('title.winner', 'Mão Quente', 'As vitórias estão vindo.', 'Vença 5 partidas.', 'w', 5),
  prize('title.owner', 'Dono da Arena', 'Difícil é perder.', 'Vença 50 partidas.', 'w', 50),
  prize('title.hunter', 'Caçada Aberta', 'Ninguém fica de pé por muito tempo.', 'Faça 50 eliminações.', 'k', 50),
  prize('title.storm', 'Tempestade', 'Chega e varre.', 'Faça 500 eliminações.', 'k', 500),
  prize('title.partner', 'Braço Direito', 'Está sempre junto na hora certa.', 'Dê 100 assistências.', 'a', 100),
  prize('title.healer', 'Mão Amiga', 'Ninguém cai perto de você.', 'Cure 5.000 pontos de vida dos aliados.', 'heal', 5000),
  prize('title.guard', 'Guarda do Altar', 'Fica onde a disputa está.', 'Passe 10 minutos no objetivo.', 'obj', 600),
  prize('title.many', 'Mil Faces', 'Joga com qualquer um.', `Termine uma partida com cada um dos ${CHARACTER_IDS.length} personagens.`, 'heroes', CHARACTER_IDS.length),
  prize('title.traveler', 'Sem Fronteiras', 'Já pisou em todas as arenas.', 'Termine uma partida em cada um dos 4 mapas.', 'maps', 4),
  prize('title.complete', 'Jogo Completo', 'Ganha do jeito que vier.', 'Vença nos 6 modos de jogo.', 'modes', 6),
  season('curses', 'skin.character40.monk', KINDS.monk[0], 'Manto escuro de manga enorme, kesa verde com bordado dourado, corda no braço e sandálias de palha. A última recompensa do passe.', { character: 'character40', rarity: 'legendary' }),
  season('curses', 'icon.orb', 'Maldição Engolida', 'Uma maldição apertada até virar bola.'),
  season('curses', 'icon.spiral', 'Uzumaki', 'A espiral que junta todas elas.'),
  season('curses', 'frame.beads', 'Rosário', 'Contas de madeira em volta e uma dourada em cada canto.'),
  season('curses', 'card.parade', 'Desfile', 'Olhos abertos no escuro, um atrás do outro.'),
  season('curses', 'trail.eye', 'Olho no Chão', 'Um olho se abre onde você pisa.'),
  season('curses', 'arrival.shadow', 'Saída da Sombra', 'O chão escurece e maldições sobem em volta de você.'),
  season('curses', 'finish.devour', 'Engolido', 'Uma boca enorme sai do chão e fecha em cima do oponente.'),
  season('curses', 'gesture.swallow', 'Engolir', 'Aperta a maldição na mão, olha para ela e engole.'),
  season('curses', 'title.eater', 'Engolidor de Maldições', 'O gosto é horrível.'),
  season('curses', 'title.master', 'Mestre das Maldições', 'Foi até o fim da trilha extra.'),
  season('t1', 'icon.comet', 'Cometa', 'Um cometa cruzando a noite.'),
  season('t1', 'frame.comet', 'Rastro', 'Um traço de luz que dá a volta e termina em estrela.'),
  season('t1', 'card.aurora', 'Aurora', 'Faixas de luz sobre um céu escuro.'),
  season('t1', 'title.season1', 'Temporada 1', 'Esteve na primeira temporada.'),
  season('t1', 'title.season1plus', 'Primeira Hora', 'Foi até o fim da trilha extra na primeira temporada.'),
];
const BY_ID = new Map(ITEMS.map(i => [i.id, i]));
export const getItem = id => BY_ID.get(id);
/** Preço em diamantes; 0 para o que não se compra. */
export const priceOf = i => i?.by === 'gems' ? RARITIES[i.rarity].price : 0;
/** As skins de um conjunto. */
export const inSet = id => ITEMS.filter(i => i.set === id);
/** Aparece nas listas? Os da Formação e os do passe fechado, só para quem já os tem. */
export const listed = (i, bag) => i.by === 'form' ? owns(bag, i) : i.by !== 'pass' || SEASON.open && i.season === SEASON.id || owns(bag, i);
/** Nome completo: as skins levam o nome do personagem junto. */
export const titleOf = i => i.slot === 'skin' && i.by !== 'starter' ? `${displayName(i.character)} ${i.name}` : i.name;
/** Arquivo do modelo e do retrato, dentro de client/assets e sem extensão. Skin de outro personagem ou que não existe cai no original. */
export function modelOf(hero, id) { const i = getItem(id); return i?.slot === 'skin' && i.by !== 'starter' && i.character === hero ? `skins/${id.slice(5)}` : `characters/${CHARACTERS[hero].model}`; }

// ---- inventário. `bag` é { items: { id: quando }, looks: { personagem ou 'all': { espaço: id } } }
export const emptyBag = () => ({ items: {}, looks: {} });
export const owns = (bag, i) => !!i && (i.by === 'starter' || Object.hasOwn(bag?.items || {}, i.id));
const place = (slot, hero) => SLOTS[slot].shared ? 'all' : hero;

/** Entrega um item. Vale para a Loja e para as recompensas que o servidor vier a dar. */
export function grant(bag, id, now = Date.now()) { const i = getItem(id); if (!i || owns(bag, i)) return false; (bag.items ??= {})[id] = now; return true; }
/** Pegar um item gratuito na Loja. Devolve o motivo quando não dá. */
export function claim(bag, id, now) {
  const i = getItem(id); if (!i) return 'Esse item não existe mais.'; if (owns(bag, i)) return null;
  if (i.by === 'gems') return `${titleOf(i)} custa ${priceOf(i)} diamantes.`; if (i.by !== 'free') return 'Esse item não fica na Loja: ele é uma recompensa.'; grant(bag, id, now); return null;
}
/** Comprar um item com diamantes. a: a conta, { items, honor }. Quem já tem não paga de novo. Devolve o motivo quando não dá. */
export function purchase(a, id, now) {
  const i = getItem(id); if (!i) return 'Esse item não existe mais.'; if (owns(a, i)) return 'Você já tem esse item.'; if (i.by !== 'gems') return 'Esse item não é vendido por diamantes.';
  const short = priceOf(i) - a.honor.gems; if (short > 0) return `Faltam ${short} ${short === 1 ? 'diamante' : 'diamantes'}.`; a.honor.gems -= priceOf(i); grant(a, id, now); return null;
}
/** Usar um item (ou, com id nulo, voltar ao padrão). Devolve o motivo quando não dá. */
export function wear(bag, hero, slot, id) {
  if (typeof slot !== 'string' || !Object.hasOwn(SLOTS, slot) || typeof hero !== 'string' || !Object.hasOwn(CHARACTERS, hero)) return 'Não deu para trocar esse item.';
  const at = place(slot, hero), looks = bag.looks ??= {};
  if (id === null) { if (looks[at]) { delete looks[at][slot]; if (!Object.keys(looks[at]).length) delete looks[at]; } return null; }
  const i = getItem(id); if (!i || i.slot !== slot || i.character && i.character !== hero) return 'Esse item não serve nesse espaço.'; if (!owns(bag, i)) return 'Esse item ainda não está no seu inventário.';
  (looks[at] ??= {})[slot] = id; return null;
}
/** O que o personagem está usando: { espaço: id }. Só o que existe e está no inventário; espaço vazio fica de fora. */
export function lookOf(bag, hero) {
  const out = {}; for (const slot of SLOT_IDS) { const i = getItem(bag?.looks?.[place(slot, hero)]?.[slot]); if (i && i.slot === slot && owns(bag, i) && (!i.character || i.character === hero)) out[slot] = i.id; } return out;
}
/** A parte da aparência que os outros jogadores veem. */
export function publicLook(bag, hero) { const l = lookOf(bag, hero); for (const s in l) if (SLOTS[s].shared) delete l[s]; return l; }
/** Ícone, moldura, cartão e título em uso; undefined quando não há nenhum. */
export function badgeOf(bag) { const l = lookOf(bag, CHARACTER_IDS[0]), out = {}; for (const s in l) if (SLOTS[s].profile) out[s] = l[s]; return Object.keys(out).length ? out : undefined; }
