// heroLook.js — 4.11: corpo (feminino/masculino) e cores do modelo de teste.
// Usado no navegador (criação, aba Visual, desenho do personagem) e no servidor (validação da aparência).
// As cores são índices desta paleta: o servidor só aceita números dentro dela.
export const HERO_BODIES = [['f', 'Feminino'], ['m', 'Masculino']];
export const HERO_PALETTE = [
  '#f2efe9', '#bdbdc4', '#6b6e78', '#2b2d33', // branco, cinza, grafite, preto
  '#8c2f2f', '#c8553d', '#e0a43a', '#f2d16b', // vinho, telha, mostarda, amarelo
  '#5d7f3a', '#2f6b4f', '#3fa7a0', '#3a6ea5', // oliva, verde, turquesa, azul
  '#22385f', '#6a4c93', '#b05c9b', '#e89bb5', // marinho, roxo, magenta, rosa
  '#7a5233', '#a8794f', '#d8c3a0', '#4a3426', // marrom, couro, areia, café
];
// partes do corpo que recebem cor (a pele vem dos tons da raça)
export const HERO_PARTS = [['cTop', 'Roupa de cima'], ['cBottom', 'Roupa de baixo'], ['cShoes', 'Calçado']];
export const HERO_LOOK_DEFAULT = { body: 0, cTop: 11, cBottom: 16, cShoes: 19 };
const idx = (v, n, d) => { const x = Math.floor(Number(v)); return Number.isFinite(x) && x >= 0 && x < n ? x : d; };
// limpa o que veio do navegador: valores fora da lista voltam ao padrão
export function cleanHeroLook(ap = {}) {
  const D = HERO_LOOK_DEFAULT, n = HERO_PALETTE.length;
  return { body: idx(ap.body, HERO_BODIES.length, D.body), cTop: idx(ap.cTop, n, D.cTop), cBottom: idx(ap.cBottom, n, D.cBottom), cShoes: idx(ap.cShoes, n, D.cShoes) };
}
export const heroKind = (ap) => HERO_BODIES[cleanHeroLook(ap).body][0];
