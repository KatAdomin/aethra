import { clone } from './util.js';

// Modelos de ficha prontos. O mestre pode criar fichas a partir deles e mudar tudo depois
// (campos, seções, fórmulas). Em "roll", @ vira o valor do campo e @[Nome] o valor de outro campo.

const T = (label, extra = {}) => ({ label, type: 'text', value: '', ...extra });
const N = (label, value = 0, roll = '') => ({ label, type: 'number', value, roll });
const R = (label, value = 10) => ({ label, type: 'resource', value, max: value });
const A = (label) => ({ label, type: 'textarea', value: '' });
const C = (label) => ({ label, type: 'check', value: false });
const S = (title, fields) => ({ title, fields });

export const SYSTEMS = {
  generico: {
    name: 'Genérico',
    sections: [
      S('Identidade', [T('Conceito / Classe'), N('Nível', 1), T('Jogador')]),
      S('Recursos', [R('Vida', 20), R('Energia', 10)]),
      S('Atributos', ['Força', 'Agilidade', 'Vigor', 'Intelecto', 'Presença'].map(a => N(a, 0, '1d20+@'))),
      S('Habilidades', [A('Habilidades e talentos')]),
      S('Inventário', [A('Itens'), T('Dinheiro')]),
      S('Anotações', [A('História'), A('Anotações')]),
    ],
  },

  dnd5e: {
    name: 'D&D 5ª edição',
    sections: [
      S('Identidade', [T('Classe e nível'), T('Raça / Espécie'), T('Antecedente'), T('Alinhamento'), N('Experiência', 0)]),
      S('Combate', [
        R('Pontos de vida', 10), N('PV temporários', 0), N('Classe de armadura', 10),
        N('Iniciativa', 0, '1d20+@'), T('Deslocamento', { value: '9 m' }), N('Bônus de proficiência', 2),
        T('Dados de vida', { value: '1d8' }), C('Inspiração'),
      ]),
      S('Atributos', ['Força', 'Destreza', 'Constituição', 'Inteligência', 'Sabedoria', 'Carisma']
        .map(a => N(a, 10, '1d20+(@-10)/2'))),
      S('Salvaguardas e perícias', [A('Salvaguardas'), A('Perícias'), N('Sabedoria passiva (Percepção)', 10)]),
      S('Ataques', [A('Ataques e conjuração')]),
      S('Magias', [T('Atributo de conjuração'), N('CD de magia', 10), N('Bônus de ataque mágico', 0, '1d20+@'), A('Espaços e magias conhecidas')]),
      S('Equipamento', [A('Equipamento'), T('Moedas (PC / PP / PO / PL)')]),
      S('Personalidade', [A('Traços'), A('Ideais'), A('Vínculos'), A('Defeitos'), A('Características e talentos')]),
    ],
  },

  tormenta20: {
    name: 'Tormenta20',
    sections: [
      S('Identidade', [T('Raça'), T('Origem'), T('Classe'), N('Nível', 1), T('Divindade')]),
      S('Recursos', [R('Pontos de vida', 18), R('Pontos de mana', 4), N('Defesa', 10), T('Deslocamento', { value: '9 m' })]),
      S('Atributos', ['Força', 'Destreza', 'Constituição', 'Inteligência', 'Sabedoria', 'Carisma']
        .map(a => N(a, 0, '1d20+@'))),
      S('Perícias', [
        N('Iniciativa', 0, '1d20+@'), N('Luta', 0, '1d20+@'), N('Pontaria', 0, '1d20+@'),
        N('Fortitude', 0, '1d20+@'), N('Reflexos', 0, '1d20+@'), N('Vontade', 0, '1d20+@'),
        N('Percepção', 0, '1d20+@'), A('Outras perícias'),
      ]),
      S('Poderes', [A('Habilidades de raça e origem'), A('Poderes de classe'), A('Magias')]),
      S('Inventário', [A('Equipamento'), T('Tibares')]),
      S('Anotações', [A('História'), A('Anotações')]),
    ],
  },

  ordem: {
    name: 'Ordem Paranormal',
    sections: [
      S('Agente', [T('Origem'), T('Classe'), T('NEX', { value: '5%' }), T('Trilha'), T('Patente')]),
      S('Recursos', [R('Pontos de vida', 20), R('Sanidade', 12), R('Pontos de esforço', 3), N('Defesa', 10), T('Deslocamento', { value: '9 m' })]),
      S('Atributos', ['Agilidade', 'Força', 'Intelecto', 'Presença', 'Vigor'].map(a => N(a, 1, '@d20kh1'))),
      S('Perícias', [A('Perícias treinadas (e bônus)')]),
      S('Habilidades', [A('Habilidades e poderes'), A('Rituais')]),
      S('Inventário', [A('Itens'), T('Limite de crédito')]),
      S('Anotações', [A('Anotações')]),
    ],
  },

  cthulhu: {
    name: 'Chamado de Cthulhu 7ª ed.',
    sections: [
      S('Investigador', [T('Ocupação'), N('Idade', 25), T('Residência'), T('Local de nascimento')]),
      S('Características', ['FOR', 'CON', 'TAM', 'DES', 'APA', 'INT', 'POD', 'EDU']
        .map(a => N(a, 50, '1d100<=@'))),
      S('Recursos', [R('Pontos de vida', 10), R('Sanidade', 50), R('Pontos de magia', 10), N('Sorte', 50, '1d100<=@')]),
      S('Perícias', [
        N('Encontrar', 25, '1d100<=@'), N('Escutar', 20, '1d100<=@'), N('Furtividade', 20, '1d100<=@'),
        N('Psicologia', 10, '1d100<=@'), N('Usar bibliotecas', 20, '1d100<=@'), N('Esquivar', 25, '1d100<=@'),
        A('Outras perícias'),
      ]),
      S('Combate', [A('Armas'), T('Bônus de dano'), T('Corpo')]),
      S('Pertences', [A('Equipamento'), A('História pessoal')]),
    ],
  },

  vazia: {
    name: 'Ficha em branco',
    sections: [S('Informações', [T('Descrição')])],
  },
};

let n = 0;
const uid = () => Date.now().toString(36).slice(-4) + (n++).toString(36) + Math.random().toString(36).slice(2, 6);

// Copia um modelo (de SYSTEMS ou salvo pelo mestre) dando ids novos a seções e campos.
export function sheetFromTemplate(tpl, name = 'Novo personagem') {
  return {
    name,
    system: tpl.name,
    portrait: null,
    ownerId: null,
    playerCanEdit: true,
    tokenMovable: true,
    public: false,
    sections: tpl.sections.map(sec => ({
      id: uid(),
      title: sec.title,
      fields: sec.fields.map(f => ({ ...clone(f), id: uid() })),
    })),
  };
}

export function newField(type = 'text') {
  const base = { id: uid(), label: 'Novo campo', type, value: '' };
  if (type === 'number') return { ...base, value: 0, roll: '' };
  if (type === 'resource') return { ...base, value: 10, max: 10 };
  if (type === 'check') return { ...base, value: false };
  return base;
}

export function newSection() {
  return { id: uid(), title: 'Nova seção', fields: [newField()] };
}
