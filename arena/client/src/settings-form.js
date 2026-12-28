// Formulário de configurações, o mesmo no lobby e no menu de pausa. Cada mudança vale e fica salva na hora.
import { $, el } from './dom.js';
export function settingsForm(app) {
  const s = app.settings, touch = app.input.touch, pct = v => `${Math.round(v * 100)}%`;
  const show = { sens: v => v.toFixed(2).replace('.', ','), volume: pct, fov: v => `${v}°`, grip: pct };
  const range = (k, label, min, max, step) => `<label class="opt"><span>${label} <output data-o="${k}">${show[k](s[k])}</output></span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"></label>`;
  const check = (k, label) => `<label class="opt chk"><span>${label}</span><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}></label>`;
  const n = el(`<div class="form">
    <fieldset><legend>Controles</legend>${range('sens', 'Sensibilidade', 0.2, 3, 0.05)}${touch ? check('aimlock', 'Travar a mira no inimigo') + range('grip', 'Força da trava', 0.5, 2, 0.1) + check('autofire', 'Atirar sozinho com o inimigo na mira') : ''}${check('invert', 'Inverter mira vertical')}</fieldset>
    <fieldset><legend>Imagem</legend><label class="opt"><span>Qualidade</span><select data-k="quality"><option value="0">Leve</option><option value="1">Média</option><option value="2">Alta</option></select></label>${range('fov', 'Campo de visão', 30, 95, 1)}${check('shake', 'Tremor da câmera')}${check('numbers', 'Números de dano')}</fieldset>
    <fieldset><legend>Som</legend>${range('volume', 'Volume', 0, 1, 0.05)}</fieldset></div>`);
  $('select', n).value = s.quality;
  n.addEventListener('input', e => { const i = e.target, k = i.dataset.k; if (!k) return; s[k] = i.type === 'checkbox' ? i.checked : +i.value; const o = $(`[data-o=${k}]`, n); if (o) o.textContent = show[k](s[k]); app.applySettings(); app.save(); });
  return n;
}
