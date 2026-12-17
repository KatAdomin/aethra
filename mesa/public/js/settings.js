// Configurações do aparelho: qualidade gráfica da mesa 3D e sons. Ficam salvas só neste aparelho.
import { h, store } from './util.js';
import { sound, sfx } from './sounds.js';

const LS_Q = 'mesa.qualidade';
export const COARSE = matchMedia('(pointer: coarse)').matches;
export const QUALITIES = [
  ['auto', 'Automática', 'escolhe pelo aparelho'],
  ['baixa', 'Baixa', 'mais leve: sem sombras, imagem mais simples, gasta menos bateria'],
  ['media', 'Média', 'sombras simples'],
  ['alta', 'Alta', 'sombras suaves e imagem mais nítida'],
];

export function getQuality() {
  const q = store('local', LS_Q);
  return QUALITIES.some(x => x[0] === q) ? q : 'auto';
}
export function setQuality(q) { store('local', LS_Q, q === 'auto' ? null : q); }

// o que cada nível liga (auto = como a mesa sempre foi: média no celular, alta no computador)
export function qualityConfig(q = getQuality()) {
  if (q === 'auto') q = COARSE ? 'auto-touch' : 'alta';
  switch (q) {
    case 'baixa': return { level: 'baixa', pr: 1, shadows: false, soft: false, map: 512, fps: 30 };
    case 'media': return { level: 'media', pr: 1.5, shadows: true, soft: false, map: 1024, fps: 0 };
    case 'auto-touch': return { level: 'media', pr: 1.75, shadows: true, soft: false, map: 1024, fps: 0 };
    default: return { level: 'alta', pr: 2, shadows: true, soft: true, map: 2048, fps: 0 };
  }
}

export function openSettings(app) {
  const close = () => { wrap.remove(); document.removeEventListener('keydown', key, true); };
  const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const cur = getQuality();
  const auto = qualityConfig('auto').level;
  const qList = h('div', { class: 'set-options' }, ...QUALITIES.map(([id, name, desc]) => h('label', { class: 'set-opt' },
    h('input', { type: 'radio', name: 'quality', value: id, checked: id === cur, onchange: () => {
      setQuality(id);
      app.map3d?.applyQuality?.();
      app.dice3d?.applyQuality?.();
    } }),
    h('span', {}, h('b', {}, name), ' — ', id === 'auto' ? `${desc} (aqui: ${auto === 'media' ? 'Média' : 'Alta'})` : desc))));
  const vol = h('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(sound.volume * 100), class: 'set-vol',
    oninput: (e) => { sound.volume = e.target.value / 100; } , onchange: () => sfx.ping() });
  const on = h('input', { type: 'checkbox', checked: sound.on, onchange: (e) => { sound.on = e.target.checked; vol.disabled = !sound.on; if (sound.on) sfx.ping(); } });
  vol.disabled = !sound.on;
  const wrap = h('div', { class: 'ask-wrap', onpointerdown: (e) => { if (e.target === wrap) close(); } },
    h('div', { class: 'ask settings-pop' },
      h('h3', {}, '⚙ Configurações deste aparelho'),
      h('div', { class: 'set-group' }, h('div', { class: 'set-title' }, 'Qualidade gráfica da mesa 3D'), qList,
        h('p', { class: 'hint' }, 'Se o celular esquentar ou a mesa ficar travando, use Baixa.')),
      h('div', { class: 'set-group' }, h('div', { class: 'set-title' }, 'Sons'),
        h('label', { class: 'check' }, on, ' Sons ligados (dados, cartas, miniaturas, avisos)'),
        h('div', { class: 'set-row' }, h('span', {}, '🔈'), vol, h('span', {}, '🔊'),
          h('button', { class: 'btn small', onclick: () => { sfx.dice(0.8); setTimeout(() => sfx.dice(0.5), 140); setTimeout(() => sfx.holo(), 420); } }, 'Testar'))),
      h('div', { class: 'ask-btns' }, h('button', { class: 'btn primary', onclick: close }, 'Pronto'))));
  document.body.append(wrap);
  document.addEventListener('keydown', key, true);
  return close;
}
