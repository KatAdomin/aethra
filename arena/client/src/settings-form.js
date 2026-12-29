// Formulário de configurações, o mesmo no lobby e no menu de pausa. Cada mudança vale e fica salva na hora.
import { $, el } from './dom.js'; import { fullMode, syncFull } from './fullscreen.js'; import { DATA, SMOOTH_NAMES } from './net/options.js'; import { CAPS, OPTIONS, OPTION_IDS, PRESETS, PRESET_IDS, MIN_SCALE, fromPreset, matchPreset } from './graphics/levels.js';
const WHY = {
  data: ['Metade dos dados. Para internet móvel ou lenta; as ações demoram um pouco mais para sair.', 'Vinte atualizações por segundo.', 'Cada comando sai na hora. Usa mais internet no envio.'],
  smooth: ['O jogo mede a conexão e escolhe o menor atraso que não trava.', 'Você vê os outros mais perto de onde estão, mas eles podem dar pulinhos.', 'Movimento sempre suave, um pouco mais atrasado. Para conexão que oscila.'],
};
let last = 'ctl';                                                     // aba aberta por último
/** edit: abre o editor de controles (só no toque). */
export function settingsForm(app, edit) {
  const s = app.settings, g = s.gfx, touch = app.input.touch, pct = v => `${Math.round(v * 100)}%`;
  const show = { sens: v => v.toFixed(2).replace('.', ','), volume: pct, fov: v => `${v}°`, grip: pct };
  const range = (k, label, min, max, step) => `<label class="opt"><span>${label} <output data-o="${k}">${show[k](s[k])}</output></span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"></label>`;
  const check = (k, label) => `<label class="opt chk"><span>${label}</span><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}></label>`, tick = (k, label) => `<label class="opt chk"><span>${label}</span><input type="checkbox" data-g="${k}"></label>`;
  const pick = (k, label, list) => `<label class="opt"><span>${label}</span><select data-g="${k}">${list.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
  const link = (k, label, list) => `<label class="opt"><span>${label}</span><select data-n="${k}">${list.map((t, v) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
  const FULL = { yes: '<label class="opt chk"><span>Tela cheia</span><input type="checkbox" data-full></label>', phone: '<button type="button" class="btn wide" data-full>Tela cheia</button>', no: '<p class="why">A tela cheia não está disponível aqui: quem decide é o navegador ou a página que mostra o jogo.</p>' };
  const TABS = [['ctl', 'Controles'], ['gfx', 'Gráficos'], ['net', 'Conexão'], ['gen', 'Geral']];
  const n = el(`<div class="form"><div class="tabs" role="tablist">${TABS.map(([k, t]) => `<button type="button" role="tab" data-tab="${k}">${t}</button>`).join('')}</div>
    <fieldset data-page="ctl">${touch ? '<button type="button" class="btn wide" data-edit>Editar botões na tela</button>' : ''}${range('sens', 'Sensibilidade', 0.2, 3, 0.05)}${touch ? check('aimlock', 'Travar a mira no inimigo') + range('grip', 'Força da trava', 0.5, 2, 0.1) + check('autofire', 'Atirar sozinho com o inimigo na mira') : ''}${check('invert', 'Inverter mira vertical')}</fieldset>
    <fieldset data-page="gfx">${FULL[fullMode] || ''}${pick('preset', '<b>Qualidade</b>', [...PRESET_IDS.map(k => [k, PRESETS[k].label]), ['custom', 'Personalizada']])}
      <label class="opt"><span>Resolução <output data-res></output></span><input type="range" data-g="scale" min="${MIN_SCALE}" max="1" step="0.05"></label>${tick('auto', 'Baixar a resolução sozinho se travar')}
      ${OPTION_IDS.map(k => pick(k, OPTIONS[k].label, OPTIONS[k].values.map((t, i) => [i, t]))).join('')}${pick('cap', 'Limite de quadros', CAPS.map(v => [v, v ? `${v} por segundo` : 'Sem limite']))}${tick('fps', 'Mostrar FPS')}</fieldset>
    <fieldset data-page="net">${link('data', 'Envio de dados', DATA.map(d => d.label))}<p class="why" data-why="data"></p>${link('smooth', 'Movimento dos outros', SMOOTH_NAMES)}<p class="why" data-why="smooth"></p>
      <label class="opt chk"><span>Mostrar dados da conexão</span><input type="checkbox" data-n="show"></label><button type="button" class="btn wide" data-light>Usar modo leve</button><p class="why">Para internet ou aparelho fraco: gráficos no mínimo, economia de dados e movimento mais estável.</p></fieldset>
    <fieldset data-page="gen">${range('fov', 'Campo de visão', 30, 95, 1)}${check('shake', 'Tremor da câmera')}${check('numbers', 'Números de dano')}${range('volume', 'Volume', 0, 1, 0.05)}</fieldset></div>`);
  const tab = k => { last = k; n.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === k)); n.querySelectorAll('[data-page]').forEach(f => { f.hidden = f.dataset.page !== k; }); };
  const fill = () => { for (const i of n.querySelectorAll('[data-n]')) { const v = s.net[i.dataset.n]; if (i.type === 'checkbox') i.checked = v; else i.value = v; } for (const p of n.querySelectorAll('[data-why]')) p.textContent = WHY[p.dataset.why][s.net[p.dataset.why]];
    for (const i of n.querySelectorAll('[data-g]')) { const v = g[i.dataset.g]; if (i.type === 'checkbox') i.checked = v; else i.value = v; } $('option[value=custom]', n).hidden = g.preset !== 'custom'; $('[data-g=aa] option[value="2"]', n).hidden = !app.screen.twice && g.aa !== 2; const k = devicePixelRatio * g.scale; $('[data-res]', n).textContent = `${Math.floor(innerWidth * k)} × ${Math.floor(innerHeight * k)}`; };
  n.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tab) tab(b.dataset.tab); if ('edit' in b.dataset) edit?.(); if ('light' in b.dataset) { app.light(); fill(); } });
  $('[data-full]', n)?.addEventListener('full', fill);
  n.addEventListener('input', e => {
    const i = e.target, k = i.dataset.k, q = i.dataset.g, c = i.dataset.n; if (c) { s.net[c] = i.type === 'checkbox' ? i.checked : +i.value; fill(); app.game?.tune(s.net); } if (k) { s[k] = i.type === 'checkbox' ? i.checked : +i.value; const o = $(`[data-o=${k}]`, n); if (o) o.textContent = show[k](s[k]); }
    if (q === 'preset') { if (i.value !== 'custom') Object.assign(g, fromPreset(i.value, devicePixelRatio)); } else if (q) { g[q] = i.type === 'checkbox' ? i.checked : +i.value; g.preset = matchPreset(g, devicePixelRatio); }
    if (q) { fill(); app.screen.apply(); } app.applySettings(); app.save();
  });
  tab(last); fill(); syncFull(n); return n;
}
