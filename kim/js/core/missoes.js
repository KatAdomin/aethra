// MISSÕES — lista de tarefas de cada cena, com ordem obrigatória e progresso salvo.
import { ui } from './ui.js';
import { save } from './save.js';
import { audio } from './audio.js';
import { jogador } from './player.js';
// itens: [{id, txt, requer:[ids]}]
export class Missoes {
  constructor(titulo, itens) { this.t = titulo; this.itens = itens.map((i) => ({ requer: [], ...i, ok: save.tem(i.id) })); this.pinta(); }
  item(id) { return this.itens.find((i) => i.id === id); }
  feito(id) { return !!this.item(id)?.ok; }
  // pode fazer agora? (não feita e com os requisitos cumpridos)
  pode(id) { const i = this.item(id); return !!i && !i.ok && i.requer.every((r) => this.feito(r)); }
  concluir(id) { if (!this.pode(id)) return false; this.item(id).ok = true; const p = jogador.p; save.marcar(id, [p.x, p.y, p.z, jogador.yaw]); audio.sfx('feito'); this.pinta(); return true; }
  todas() { return this.itens.every((i) => i.ok); }
  pinta() { ui.tarefas(this.t, this.itens.filter((i) => !i.oculta || i.ok || i.requer.every((r) => this.feito(r))).map((i) => ({ txt: i.txt, ok: i.ok }))); }
}
