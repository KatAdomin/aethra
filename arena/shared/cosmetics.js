// Cosméticos: categorias, espaços, itens e as regras de inventário, iguais no servidor e no navegador.
// Só entram aqui itens cujo recurso já existe no projeto. Nenhum altera atributos: cosmético é só aparência.
//
// Para criar um item: uma linha em ITEMS e o desenho dele em client/src/cosmetics/ (efeitos e miras) ou em
// client/src/animations/extras.js (animações). Nada muda nos arquivos dos personagens.
import { CHARACTERS, CHARACTER_IDS } from './characters/index.js';

export const CATEGORIES = [
  { id: 'skin', name: 'Skins', soon: 'Novas aparências entram aqui quando os modelos forem criados.' },
  { id: 'accessory', name: 'Acessórios', soon: 'Nenhum acessório foi criado ainda. Eles entram aqui quando os modelos chegarem.' },
  { id: 'effect', name: 'Efeitos visuais' },
  { id: 'animation', name: 'Animações' },
  { id: 'other', name: 'Outros', soon: 'Ícones, molduras e cartões de perfil entram aqui junto com o Perfil.' },
];

/** Lugares onde um item é usado. `none`: o que aparece com o espaço vazio. `shared`: vale para todos os personagens. */
export const SLOTS = {
  skin: { category: 'skin', name: 'Aparência', none: 'Aparência original', when: 'O modelo do personagem.' },
  accessory: { category: 'accessory', name: 'Acessório', none: 'Nenhum', when: 'Preso ao modelo do personagem.' },
  trail: { category: 'effect', name: 'Rastro', none: 'Nenhum', when: 'Aparece enquanto o personagem corre.' },
  arrival: { category: 'effect', name: 'Chegada', none: 'Chegada padrão', when: 'Aparece no começo da partida e sempre que você volta.' },
  finish: { category: 'effect', name: 'Eliminação', none: 'Eliminação padrão', when: 'Aparece no oponente que você elimina.' },
  intro: { category: 'animation', name: 'Apresentação', none: 'Apresentação do personagem', when: 'Toca no lobby e na vitória.' },
  gesture: { category: 'animation', name: 'Gesto', none: 'Pose do personagem', when: 'Toca durante a partida, com a tecla G ou o botão de gesto.' },
  aim: { category: 'other', name: 'Mira', none: 'Mira padrão', shared: true, when: 'Só você vê. Vale para todos os personagens.' },
};
export const SLOT_IDS = Object.keys(SLOTS);

/** Como se consegue: `starter` todo jogador já tem; `free` se pega na Loja; `reward` só o servidor entrega (`how` diz por quê). */
const item = (id, name, desc, more) => { const slot = id.split('.')[0]; return { id, slot, category: SLOTS[slot].category, name, desc, by: 'free', ...more }; };
export const ITEMS = [
  ...CHARACTER_IDS.map(id => item(`skin.${id}`, 'Aparência original', 'O visual com que o personagem foi criado.', { character: id, by: 'starter' })),
  item('trail.embers', 'Brasas', 'Fagulhas sobem dos pés a cada passada.'),
  item('trail.petals', 'Pétalas', 'Pétalas se soltam e giram atrás do personagem.'),
  item('trail.ribbon', 'Fita de luz', 'Uma faixa de luz acompanha a corrida.'),
  item('trail.ink', 'Pegadas de tinta', 'Cada passo deixa uma mancha de tinta que logo seca.'),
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
];
const BY_ID = new Map(ITEMS.map(i => [i.id, i]));
export const getItem = id => BY_ID.get(id);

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
