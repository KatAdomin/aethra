// Cosméticos: categorias, espaços, itens e as regras de inventário, iguais no servidor e no navegador.
// Só entram aqui itens cujo recurso já existe no projeto. Nenhum altera atributos: cosmético é só aparência.
// Itens de perfil (ícone, moldura, cartão e título) são desenhados em client/src/cosmetics/badges.js; título é só texto.
//
// Para criar um item: uma linha em ITEMS e o desenho dele em client/src/cosmetics/ (efeitos e miras), em
// client/src/animations/extras.js (animações) ou em client/assets/skins/ (skins, geradas por tools/build_skins.py). Nada muda nos arquivos dos personagens.
import { CHARACTERS, CHARACTER_IDS, displayName } from './characters/index.js';
import { SEASON } from './season.js';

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

/** Como se consegue: `starter` todo jogador já tem; `free` se pega na Loja; `reward` só o servidor entrega,
 *  quando a meta é cumprida: `how` é o texto e `goal` é [o que conta em shared/record.js, quanto].
 *  `pass` só existe no passe de batalha (shared/pass.js) e fica escondido enquanto ele estiver fechado. */
const item = (id, name, desc, more) => { const slot = id.split('.')[0]; return { id, slot, category: SLOTS[slot].category, name, desc, by: 'free', ...more }; };
const prize = (id, name, desc, how, ...goal) => item(id, name, desc, { by: 'reward', how, goal });
const season = (id, name, desc) => item(id, name, desc, { by: 'pass', how: 'Recompensa exclusiva do passe de batalha.' });
const skin = (hero, kind, name, desc) => item(`skin.${hero}.${kind}`, name, desc, { character: hero });
export const ITEMS = [
  skin('character01', 'casual', 'Casual', 'Blusão claro e largo, calça escura justa e tênis cinza. A venda continua no lugar.'),
  skin('character01', 'fighter', 'Combatente', 'Camiseta preta justa, calça larga presa no tornozelo, faixa na cintura e o rosto à mostra.'),
  skin('character02', 'casual', 'Casual', 'Moletom amarelo de zíper, jeans com a barra dobrada e botas vermelhas.'),
  skin('character03', 'casual', 'Casual', 'Suéter preto, calça cargo verde-oliva e coturnos.'),
  skin('character04', 'casual', 'Casual', 'Moletom amarelo com capuz, meia-calça escura e tênis azul-marinho.'),
  skin('character09', 'casual', 'Casual', 'Sobretudo escuro com gola de pelo, camiseta branca e calça verde-oliva.'),
  skin('character09', 'fighter', 'Combatente', 'Sem camisa, calça marrom com cinto de fivela dourada e botas de treino.'),
  skin('character10', 'casual', 'Casual', 'Blusa listrada de um ombro só, dois cintos com estrela, calça larga e tênis de plataforma.'),
  ...CHARACTER_IDS.map(id => item(`skin.${id}`, 'Aparência original', 'O visual com que o personagem foi criado.', { character: id, by: 'starter' })),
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
  season('icon.comet', 'Cometa', 'Um cometa cruzando a noite.'),
  season('frame.comet', 'Rastro', 'Um traço de luz que dá a volta e termina em estrela.'),
  season('card.aurora', 'Aurora', 'Faixas de luz sobre um céu escuro.'),
  season('title.season1', 'Temporada 1', 'Esteve na primeira temporada.'),
  season('title.season1plus', 'Primeira Hora', 'Foi até o fim da trilha extra na primeira temporada.'),
];
const BY_ID = new Map(ITEMS.map(i => [i.id, i]));
export const getItem = id => BY_ID.get(id);
/** Aparece nas listas? Item do passe fechado só para quem já o tem. */
export const listed = (i, bag) => i.by !== 'pass' || SEASON.open || owns(bag, i);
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
  if (i.by !== 'free') return 'Esse item não fica na Loja: ele é uma recompensa.'; grant(bag, id, now); return null;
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
