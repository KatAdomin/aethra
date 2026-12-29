// Treinamento: medidor de dano, que só aparece ao acertar um alvo, e as opções da pausa.
import { el } from '../dom.js';

export class Training {
  constructor(g) { this.node = el('<div id="meter" hidden></div>'); g.hud.root.append(this.node); }
  update(t, dt, o) {
    const key = `${o.hit},${o.sum}`; if (key === this.key) return; this.key = key; this.node.hidden = !o.sum;
    if (o.sum) this.node.innerHTML = `<dl><div><dt>Último golpe</dt><dd>${o.hit}</dd></div><div><dt>Dano em 3 s</dt><dd>${o.sum}</dd></div></dl>`;
  }
  text() { return ''; }
  event() { return false; }
  dispose() { this.node.remove(); }
}
/** Opções do treino na tela de pausa. */
export function trainingForm(session) {
  const o = session.match.obj, chk = (k, t) => `<label class="opt chk"><span>${t}</span><input type="checkbox" data-o="${k}" ${o.opt[k] ? 'checked' : ''}></label>`, n = el(`<div class="train">${chk('cooldowns', 'Recarga das habilidades e do ataque')}${chk('ultimate', 'Suprema sempre pronta')}${chk('immortal', 'Não ser eliminado')}<label class="opt"><span>Alvos</span><select data-o="targets">${[['still', 'Parados'], ['walk', 'Andando'], ['attack', 'Atacando']].map(([v, t]) => `<option value="${v}" ${o.opt.targets === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>`);
  n.addEventListener('change', e => { const k = e.target.dataset.o; if (k) session.match.obj.opt[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; });
  return n;
}
