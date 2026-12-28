// Catálogo de cosméticos. Só entram aqui itens cujo recurso (modelo, textura, efeito) já existe no projeto.
// Nenhum item altera atributos: cosmético é só aparência.
import { CHARACTER_IDS } from './characters/index.js';
export const CATEGORIES = [
  { id: 'skin', name: 'Skins', slot: 'Aparência', soon: 'Novas aparências entram aqui quando os modelos forem criados.' },
  { id: 'accessory', name: 'Acessórios', slot: 'Acessório', soon: 'Nenhum acessório foi criado ainda.' },
  { id: 'effect', name: 'Efeitos visuais', slot: 'Efeito visual', soon: 'Nenhum efeito alternativo foi criado ainda.' },
  { id: 'animation', name: 'Animações', slot: 'Animação', soon: 'Nenhuma animação extra foi criada ainda.' },
  { id: 'other', name: 'Outros', slot: 'Outros', soon: 'Ícones, molduras e cartões entram aqui.' },
];
/** `starter`: todo jogador já tem. */
export const ITEMS = CHARACTER_IDS.map(id => ({ id: `skin.${id}.original`, category: 'skin', character: id, name: 'Aparência original', starter: true }));
