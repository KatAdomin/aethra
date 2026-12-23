// SALVAMENTO — progresso e opções no próprio aparelho (se o navegador permitir).
const CH = 'kim.prologo.v1', OP = 'kim.opcoes.v1';
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const save = {
  dados: ler(CH) || { cena: null, marcas: {}, max: 0, fim: false },
  opcoes: { sens: 1, geral: .9, musica: .8, efeitos: .9, qualidade: null, texto: 1, ...(ler(OP) || {}) },
  cena(id, i) { const d = this.dados; if (d.cena !== id) { d.cena = id; d.marcas = {}; d.pos = null; } d.max = Math.max(d.max || 0, i); return gravar(CH, d); },
  marcar(m, pos) { this.dados.marcas[m] = 1; if (pos) this.dados.pos = pos; return gravar(CH, this.dados); },
  tem(m) { return !!this.dados.marcas[m]; },
  finalizar() { this.dados.fim = true; this.dados.cena = null; this.dados.marcas = {}; gravar(CH, this.dados); },
  novo() { this.dados = { cena: null, marcas: {}, max: this.dados.max || 0, fim: this.dados.fim }; gravar(CH, this.dados); },
  opcao(k, v) { this.opcoes[k] = v; gravar(OP, this.opcoes); },
};
