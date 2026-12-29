// Treinamento: lições na tela, números de dano e as opções que aparecem na pausa.
import { LESSONS } from '../../../shared/modes/training.js'; import { CHARACTERS } from '../../../shared/characters/index.js'; import { ui as snd } from '../audio.js'; import { KEYS, el, esc } from '../dom.js';

const nth = touch => i => touch ? 'no botão dela' : `com ${KEYS[i]}`;
function lesson(id, hero, touch) {
  const d = CHARACTERS[hero], how = nth(touch); if (id[0] === 'a' && id.length === 2) { const i = +id[1] - 1, a = d.abilities[i]; return [a.name, `Use ${how(i)}${i === 2 && !touch ? ' ou o botão direito' : ''}. ${a.desc}`]; }
  return { move: ['Andar', touch ? 'Arraste o lado esquerdo da tela para andar e o direito para olhar.' : 'Ande com WASD e olhe com o mouse.'], jump: ['Pular', touch ? 'Toque no botão de pulo duas vezes.' : 'Aperte Espaço duas vezes.'], attack: [d.primary.name, `${touch ? 'Mire em um alvo; o ataque básico dispara sozinho, ou segure o botão.' : 'Mire em um alvo e segure o clique.'} Cause 200 de dano.${d.primary.clip ? ` São ${d.primary.clip} tiros até recarregar${touch ? '' : ', e R recarrega antes'}.` : ' Cada golpe é lento, mas pesa.'}`] }[id];
}
export class Training {
  constructor(g) { this.g = g; this.node = el('<div id="lesson" role="status"></div>'); g.hud.root.append(this.node); }
  update(t, dt, o) {
    const g = this.g, L = LESSONS[o.ls], hero = g.heroOf(g.id), key = [o.ls, hero, L && Math.min(100, o.k / L.need * 100 | 0), o.hit, o.sum].join(); if (key === this.key) return; this.key = key; const [a, b] = L ? lesson(L.id, hero, g.input.touch) : ['Treino livre', `Lições concluídas. ${g.input.touch ? 'Toque em ☰' : 'Aperte Esc'} para trocar de personagem ou mudar as opções do treino.`];
    this.node.innerHTML = `<small>${L ? `Lição ${o.ls + 1} de ${LESSONS.length}` : 'Treinamento'}</small><b>${esc(a)}</b><p>${esc(b)}</p>${L ? `<div class="bar"><u style="transform:scaleX(${Math.min(1, o.k / L.need)})"></u></div>` : ''}<dl><div><dt>Último golpe</dt><dd>${o.hit ?? '–'}</dd></div><div><dt>Dano em 3 s</dt><dd>${o.sum}</dd></div></dl>`;
  }
  text() { return ''; }
  event([k, a]) { if (k !== 'lesson') return false; snd('capture', 0.7); this.g.hud.banner(a >= LESSONS.length ? 'Lições concluídas' : 'Muito bem', 'ally small'); return true; }
  dispose() { this.node.remove(); }
}
/** Opções do treino na tela de pausa. */
export function trainingForm(session) {
  const o = session.match.obj, chk = (k, t) => `<label class="opt chk"><span>${t}</span><input type="checkbox" data-o="${k}" ${o.opt[k] ? 'checked' : ''}></label>`, n = el(`<div class="train">${chk('cooldowns', 'Recarga das habilidades e do ataque')}${chk('ultimate', 'Suprema sempre pronta')}${chk('immortal', 'Não ser eliminado')}<label class="opt"><span>Alvos</span><select data-o="targets">${[['still', 'Parados'], ['walk', 'Andando'], ['attack', 'Atacando']].map(([v, t]) => `<option value="${v}" ${o.opt.targets === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><button class="btn" data-redo>${o.lesson ? 'Recomeçar lições' : 'Pular lições'}</button></div>`);
  n.addEventListener('change', e => { const k = e.target.dataset.o; if (k) session.match.obj.opt[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; });
  n.querySelector('[data-redo]').onclick = e => { const m = session.match.obj; m.lesson = m.lesson ? 0 : LESSONS.length; m.k = 0; e.target.textContent = m.lesson ? 'Recomeçar lições' : 'Pular lições'; }; return n;
}
