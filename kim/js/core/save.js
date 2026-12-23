// SALVAMENTO — progresso e opções no próprio aparelho (se o navegador permitir).
const CH = 'kim.prologo.v1', OP = 'kim.opcoes.v1';
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
// jogos salvos de quando a história era dividida em capítulos: quem terminou um deles continua na cena seguinte
const SEGUE = { prologo: 'c1manha', cap1: 'c2manha', cap2: 'sabado' };
function abrir() { const d = ler(CH) || { cena: null, marcas: {}, max: 0 }, caps = d.caps || (d.fim ? ['prologo'] : []); const u = Object.keys(SEGUE).filter((c) => caps.includes(c)).pop(); if (!d.cena && u) { d.cena = SEGUE[u]; d.marcas = {}; d.pos = null; } delete d.caps; delete d.fim; d.marcas ||= {}; d.itens ||= {}; return d; }
export const save = {
  dados: abrir(),
  opcoes: { sens: 1, geral: .9, musica: .8, efeitos: .9, qualidade: null, texto: 1, ...(ler(OP) || {}) },
  cena(id, i) { const d = this.dados; if (d.cena !== id) { d.cena = id; d.marcas = {}; d.pos = null; } d.max = Math.max(d.max || 0, i); return gravar(CH, d); },
  marcar(m, pos) { this.dados.marcas[m] = 1; if (pos) this.dados.pos = pos; return gravar(CH, this.dados); },
  tem(m) { return !!this.dados.marcas[m]; },
  // inventário: vale para o jogo todo, não só para a cena. Quantidade por item
  guardar(id, n = 1) { const t = this.dados.itens; t[id] = Math.round(((t[id] || 0) + n) * 100) / 100; return gravar(CH, this.dados); },
  leva(id) { return !!this.dados.itens[id]; },
  // fim do prólogo: não sobra cena para continuar
  finalizar() { this.dados = { cena: null, marcas: {}, max: this.dados.max || 0, itens: {}, completo: true }; gravar(CH, this.dados); },
  novo() { this.dados = { cena: null, marcas: {}, max: this.dados.max || 0, itens: {}, completo: this.dados.completo }; gravar(CH, this.dados); },
  opcao(k, v) { this.opcoes[k] = v; gravar(OP, this.opcoes); },
};
