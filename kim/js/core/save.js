// SALVAMENTO — progresso e opções no próprio aparelho (se o navegador permitir).
const CH = 'kim.prologo.v1', OP = 'kim.opcoes.v1';
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
// jogos salvos de quando a história era dividida em capítulos: quem terminou um deles continua na cena seguinte
const SEGUE = { prologo: 'c1manha', cap1: 'c2manha', cap2: 'sabado' };
function abrir() { const d = ler(CH) || { cena: null, marcas: {}, max: 0 }, caps = d.caps || (d.fim ? ['prologo'] : []); const u = Object.keys(SEGUE).filter((c) => caps.includes(c)).pop(); if (!d.cena && u) { d.cena = SEGUE[u]; d.marcas = {}; d.pos = null; } delete d.caps; delete d.fim; d.marcas ||= {}; d.itens ||= {}; d.notas ||= []; if (!d.cena && d.completo && !d.cap1) { d.cena = 'viagem'; d.marcas = {}; d.pos = null; } if (!d.cena && d.cap1 && !d.fazenda) { d.cena = 'campos'; d.marcas = {}; d.pos = null; } if (!d.cena && d.fazenda && !d.fuga2) { d.cena = 'acorda'; d.marcas = {}; d.pos = null; d.rumo = d.gatos === 1 ? 'voltar' : 'seguir'; } if (!d.cena && d.fuga2 && !d.vila) { d.cena = 'estradaseca'; d.marcas = {}; d.pos = null; d.rumo = d.gatos === 1 ? 'voltar' : 'seguir'; } if (!d.cena && d.vila && !d.cap3) { d.cena = 'manha3'; d.marcas = {}; d.pos = null; d.rumo = d.gatos === 1 ? 'voltar' : 'seguir'; } return d; } // quem já tinha terminado o prólogo segue direto para o capítulo 1; quem tinha terminado a estrada dos gatos segue para a fazenda; quem dormiu na fazenda acorda nela, com os mesmos gatos; e quem dormiu no abrigo acorda ao lado da mãe
export const save = {
  dados: abrir(),
  opcoes: { sens: 1, geral: .9, musica: .8, efeitos: .9, qualidade: null, texto: 1, ...(ler(OP) || {}) },
  cena(id, i) { const d = this.dados; if (d.cena !== id) { d.cena = id; d.marcas = {}; d.pos = null; } d.max = Math.max(d.max || 0, i); return gravar(CH, d); },
  marcar(m, pos) { this.dados.marcas[m] = 1; if (pos) this.dados.pos = pos; return gravar(CH, this.dados); },
  tem(m) { return !!this.dados.marcas[m]; },
  // inventário: vale para o jogo todo, não só para a cena. Quantidade por item
  guardar(id, n = 1) { const t = this.dados.itens; t[id] = Math.round(((t[id] || 0) + n) * 100) / 100; return gravar(CH, this.dados); },
  leva(id) { return !!this.dados.itens[id]; },
  tirar(id, n = Infinity) { const t = this.dados.itens; if (!t[id]) return; t[id] = Math.round((t[id] - n) * 100) / 100; if (!(t[id] > 0)) delete t[id]; return gravar(CH, this.dados); },
  // vida: de 0 a 100. Não existe fim de jogo; ela só baixa com um tombo e volta com a seringa
  get vida() { return this.dados.vida ?? 100; }, set vida(v) { this.dados.vida = Math.max(1, Math.min(100, Math.round(v))); gravar(CH, this.dados); },
  nota(id) { if (!this.dados.notas.includes(id)) this.dados.notas.push(id); return gravar(CH, this.dados); },
  // escolha da floresta: 'voltar' ou 'seguir'
  rumo(r) { this.dados.rumo = r; return gravar(CH, this.dados); },
  // fatos: o que aconteceu e continua valendo nas cenas seguintes do capítulo 3 (nome do cachorro, rádio consertado, mochila coberta…)
  sabe(k) { return this.dados.fatos?.[k]; }, lembra(k, v = 1) { (this.dados.fatos ||= {})[k] = v; return gravar(CH, this.dados); },
  // bolsa da mãe: ela guarda umas coisas pequenas, e fica com elas quando os dois se separam
  comMae(id, n = 1) { const t = this.dados.mae ||= {}; t[id] = (t[id] || 0) + n; return gravar(CH, this.dados); },
  // gatos = com quantos ele está (1 ou 2): é o que a continuação vai precisar saber. Fim do que já existe da história: não sobra cena para continuar
  finalizar() { this.dados = { cena: null, marcas: {}, max: this.dados.max || 0, itens: {}, notas: [], completo: true, cap1: true, fazenda: true, fuga2: true, vila: true, cap3: true, gatos: this.dados.rumo === 'voltar' ? 1 : 2, legado: { itens: this.dados.itens, notas: this.dados.notas, fatos: this.dados.fatos || {}, mae: this.dados.mae || {} } }; gravar(CH, this.dados); },
  novo() { this.dados = { cena: null, marcas: {}, max: this.dados.max || 0, itens: {}, notas: [], completo: this.dados.completo, cap1: this.dados.cap1, fazenda: this.dados.fazenda, fuga2: this.dados.fuga2, vila: this.dados.vila, cap3: this.dados.cap3, gatos: this.dados.gatos, legado: this.dados.legado }; gravar(CH, this.dados); },
  opcao(k, v) { this.opcoes[k] = v; gravar(OP, this.opcoes); },
};
