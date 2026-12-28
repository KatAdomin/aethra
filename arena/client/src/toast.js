// Avisos curtos no topo da tela.
import { el } from './dom.js';
let box = null;
/** kind: '' | 'good' | 'bad'. action: { label, run }. */
export function toast(text, { kind = '', time = 4200, action = null } = {}) {
  box ||= document.body.appendChild(el('<div id="toasts" role="status" aria-live="polite"></div>'));
  for (const t of box.children) if (t.dataset.text === text) t.remove();
  while (box.children.length > 2) box.firstElementChild.remove();
  const n = el(`<div class="toast ${kind}"><p></p></div>`); n.dataset.text = text; n.firstElementChild.textContent = text;
  const bye = () => { if (!n.isConnected) return; n.classList.add('bye'); setTimeout(() => n.remove(), 220); };
  if (action) { const b = el('<button class="link"></button>'); b.textContent = action.label; b.onclick = () => { bye(); action.run(); }; n.append(b); }
  box.append(n); setTimeout(bye, time);
}
export const clearToasts = () => box?.replaceChildren();
