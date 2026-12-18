// Miniatura 3D feita por IA: a "receita" do boneco que a IA tira da foto do personagem.
// O servidor pede à IA um JSON neste formato (MINI_SCHEMA), confere tudo com cleanMini e guarda na ficha;
// o navegador monta o boneco 3D a partir dela (mini3d.js). Roda no servidor e no navegador.

export const MINI_ENUMS = {
  forma: ['humanoide', 'quadrupede', 'flutuante'],
  altura: ['baixa', 'media', 'alta'],
  porte: ['magro', 'medio', 'forte'],
  cabelo: ['careca', 'curto', 'longo', 'rabo', 'moicano', 'cacheado', 'coque'],
  barba: ['nenhuma', 'curta', 'longa', 'bigode'],
  orelhas: ['normais', 'pontudas', 'animal'],
  chifres: ['nenhum', 'pequenos', 'grandes'],
  asas: ['nenhuma', 'penas', 'morcego'],
  chapeu: ['nenhum', 'capuz', 'mago', 'elmo', 'coroa', 'bandana', 'pirata', 'aba'],
  roupa: ['tunica', 'armadura', 'manto', 'vestido', 'couro', 'trapos'],
  arma: ['nenhuma', 'espada', 'machado', 'cajado', 'arco', 'adaga', 'lanca', 'martelo', 'varinha', 'pistola'],
  maoEsquerda: ['nenhuma', 'escudo', 'livro', 'tocha', 'orbe', 'adaga'],
};
export const MINI_COLORS = {
  pele: '#e0b48c', corCabelo: '#4a3020', corOlhos: '#3a2a1a', corRoupa: '#2f6fb5', corRoupa2: '#4a3a2a', corCapa: '#7a2e2e', corDetalhe: '#d8b04a',
};
const BOOLS = ['capa', 'cauda'];
const HEX = /^#[0-9a-f]{6}$/i;

const DESC = {
  forma: 'humanoide (pessoa, elfo, anão, orc, robô de pé…), quadrupede (lobo, cavalo, dragão de 4 patas…) ou flutuante (fantasma, espírito, olho voador…)',
  altura: 'baixa para anões, halflings, gnomos e crianças',
  pele: 'cor da pele, do pelo ou das escamas',
  corOlhos: 'cor da íris',
  corRoupa: 'cor principal da roupa ou armadura',
  corRoupa2: 'cor da calça, das botas ou segunda cor da roupa',
  corCapa: 'cor da capa ou do capuz',
  corDetalhe: 'cor de detalhes: cinto, escudo, orbe, gema, enfeites',
  descricao: 'resumo curto em português, até 80 letras (ex.: "Elfa arqueira de capuz verde")',
};
// JSON Schema pedido à IA (saída estruturada)
export const MINI_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [...Object.keys(MINI_ENUMS), ...Object.keys(MINI_COLORS), ...BOOLS, 'descricao'],
  properties: {
    ...Object.fromEntries(Object.entries(MINI_ENUMS).map(([k, v]) => [k, { type: 'string', enum: v, ...(DESC[k] ? { description: DESC[k] } : {}) }])),
    ...Object.fromEntries(Object.keys(MINI_COLORS).map(k => [k, { type: 'string', description: `${DESC[k] || k}, no formato #rrggbb` }])),
    capa: { type: 'boolean' },
    cauda: { type: 'boolean' },
    descricao: { type: 'string', description: DESC.descricao },
  },
};

// Confere e completa a receita (nada de valores fora da lista)
export function cleanMini(m) {
  if (!m || typeof m !== 'object') return null;
  const out = {};
  for (const [k, list] of Object.entries(MINI_ENUMS)) out[k] = list.includes(m[k]) ? m[k] : list[k === 'altura' || k === 'porte' ? 1 : 0];
  for (const [k, def] of Object.entries(MINI_COLORS)) out[k] = typeof m[k] === 'string' && HEX.test(m[k].trim()) ? m[k].trim().toLowerCase() : def;
  for (const k of BOOLS) out[k] = !!m[k];
  out.descricao = typeof m.descricao === 'string' ? m.descricao.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 90) : '';
  return out;
}
