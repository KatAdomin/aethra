// Miniatura 3D: a "receita" do boneco. O navegador tira as cores da foto (minifree.js), o dono ajusta
// no editor da ficha, o servidor confere tudo com cleanMini e guarda; mini3d.js monta o boneco 3D.
// Roda no servidor e no navegador.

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
  acessorio: ['nenhum', 'aljava', 'mochila', 'bolsa', 'colar', 'cachecol', 'ombreiras'],
  rosto: ['foto', 'desenho'],
};
export const MINI_COLORS = {
  pele: '#e0b48c', corCabelo: '#4a3020', corOlhos: '#3a2a1a', corRoupa: '#2f6fb5', corRoupa2: '#4a3a2a', corCapa: '#7a2e2e', corDetalhe: '#d8b04a',
};
const BOOLS = ['capa', 'cauda', 'estampa'];
const BOXES = ['rostoBox', 'corpoBox'];     // onde ficam o rosto e a roupa na foto: [x0, y0, x1, y1] de 0 a 1
const HEX = /^#[0-9a-f]{6}$/i;

// Nomes que aparecem no editor da ficha
export const MINI_LABELS = {
  forma: 'Corpo', altura: 'Altura', porte: 'Porte', cabelo: 'Cabelo', barba: 'Barba', orelhas: 'Orelhas',
  chifres: 'Chifres', asas: 'Asas', chapeu: 'Chapéu', roupa: 'Roupa', arma: 'Mão direita', maoEsquerda: 'Mão esquerda',
  acessorio: 'Acessório', rosto: 'Rosto', estampa: 'Estampa da foto na roupa',
  pele: 'Pele', corCabelo: 'Cabelo', corOlhos: 'Olhos', corRoupa: 'Roupa', corRoupa2: 'Calça e botas', corCapa: 'Capa',
  corDetalhe: 'Detalhes', capa: 'Capa', cauda: 'Cauda',
};
const VALUE_NAMES = {
  humanoide: 'De pé (pessoa)', quadrupede: 'Quatro patas', flutuante: 'Flutuante', media: 'Média', medio: 'Médio',
  rabo: 'Rabo de cavalo', tunica: 'Túnica', lanca: 'Lança', couro: 'Couro', aba: 'Chapéu de aba',
  pirata: 'Chapéu pirata', mago: 'Chapéu de mago', normais: 'Normais', nenhum: 'Nenhum', nenhuma: 'Nenhuma',
  foto: 'O da foto', desenho: 'Desenhado (olhões)', aljava: 'Aljava (flechas)', colar: 'Colar', cachecol: 'Cachecol',
};
export const miniValueName = (v) => VALUE_NAMES[v] || v.charAt(0).toUpperCase() + v.slice(1);

// Confere e completa a receita (nada de valores fora da lista)
export function cleanMini(m) {
  if (!m || typeof m !== 'object') return null;
  const out = {};
  for (const [k, list] of Object.entries(MINI_ENUMS)) out[k] = list.includes(m[k]) ? m[k] : list[k === 'altura' || k === 'porte' ? 1 : 0];
  for (const [k, def] of Object.entries(MINI_COLORS)) out[k] = typeof m[k] === 'string' && HEX.test(m[k].trim()) ? m[k].trim().toLowerCase() : def;
  for (const k of BOOLS) out[k] = !!m[k];
  for (const k of BOXES) {
    const b = m[k];
    if (Array.isArray(b) && b.length === 4 && b.every(v => Number.isFinite(v))) {
      const c = b.map(v => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000);
      if (c[2] - c[0] > 0.02 && c[3] - c[1] > 0.02) out[k] = c;
    }
  }
  out.descricao = typeof m.descricao === 'string' ? m.descricao.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 90) : '';
  return out;
}
