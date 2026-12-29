// Tela cheia. Botões e caixas com data-full ligam, desligam e acompanham o estado, em qualquer tela.
import { icon } from './icons.js';
const D = document, root = D.documentElement, inFull = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
const ask = root.requestFullscreen || root.webkitRequestFullscreen, quit = D.exitFullscreen || D.webkitExitFullscreen;
/** 'app': aberto pelo ícone, já ocupa a tela toda. 'yes': dá para ligar. 'phone': iPhone, só abrindo pelo ícone. 'no': o navegador ou a página em volta não deixa. */
export const fullMode = (() => {
  if (navigator.standalone || !inFull() && matchMedia('(display-mode: fullscreen)').matches && !!matchMedia('(pointer: coarse)').matches) return 'app';
  if (ask && (D.fullscreenEnabled ?? D.webkitFullscreenEnabled)) return 'yes';
  return /iPhone|iPod/.test(navigator.userAgent) && !globalThis.ARENA_OFFLINE && self === top ? 'phone' : 'no';
})();
/** Botão pequeno com o ícone. Vazio quando não há o que fazer. */
export const fullButton = () => fullMode === 'yes' || fullMode === 'phone' ? `<button type="button" class="fsb" data-full>${icon('full')}${icon('unfull')}</button>` : '';
/** Deixa botões e caixas de acordo com a tela. */
export function syncFull(at = D) {
  const on = inFull(); root.classList.toggle('isfull', on);
  for (const n of at.querySelectorAll('[data-full]')) { if (n.type === 'checkbox') n.checked = on; else { const t = on ? 'Sair da tela cheia' : 'Tela cheia'; n.title = t; n.setAttribute('aria-label', t); } n.dispatchEvent(new Event('full')); }
}
async function toggle() {
  if (inFull()) { await quit.call(D); return; }
  await ask.call(root, { navigationUI: 'hide' });
  // Esc continua abrindo a pausa; segurar Esc sai da tela cheia. Só em navegadores que permitem.
  await navigator.keyboard?.lock?.(['Escape']).catch(() => {});
}
/** guide: mostra como abrir em tela cheia no iPhone. fail: avisa que não deu. */
export function initFull({ guide, fail }) {
  D.addEventListener('click', e => { if (!e.target.closest?.('[data-full]')) return; if (fullMode === 'phone') return guide(); toggle().catch(fail).finally(() => syncFull()); });
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, () => requestAnimationFrame(() => syncFull()));
}
