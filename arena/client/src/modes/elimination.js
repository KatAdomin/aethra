// Combate em equipe: não há nada no mapa, só placar e relógio.
export class Elimination {
  constructor(g) { this.g = g; } update() {}
  clock(o) { return o.t; }
  text(o) { return o.ov ? 'Empate: a próxima eliminação decide' : `Quem chegar a ${o.g} eliminações vence`; }
  event() { return false; }
}
