// Editor de controles: arrastar para mover, tamanho e transparência por botão, três configurações e volta ao padrão.
// Usa os próprios botões da partida: o que se vê aqui é o que aparece no jogo. Nada é guardado antes de Salvar.
import { $, el } from '../dom.js'; import { icon } from '../icons.js'; import { toast } from '../toast.js';
import { CONTROLS, CONTROL_IDS, SETS, SIZE, FADE, DEFAULTS, fixTouch, spot, center, anchor, area, orient, place } from './layout.js';

export function openEditor(app, done) {
  const pad = app.hud.q('#touch'), home = pad.parentNode, next = pad.nextSibling, data = fixTouch(structuredClone(app.settings.touch || {})), before = JSON.stringify(data); let sel = null, sure = 0, drag = null;
  if (!app.hud.hero) app.hud.setHero(app.settings.hero);
  const pct = v => `${Math.round(v * 100)}%`, slide = (k, label, [min, max]) => `<label class="opt"><span>${label} <output data-o="${k}"></output></span><input type="range" data-k="${k}" min="${min}" max="${max}" step="0.05"></label>`;
  const n = el(`<section class="screen editor touch" aria-label="Editar controles"><div class="ebox"><header><h2>Editar controles</h2><button class="fold" aria-expanded="true" aria-label="Recolher painel">${icon('next')}</button></header>
    <div class="ein"><div class="tabs" role="tablist">${Array.from({ length: SETS }, (_, i) => `<button role="tab" data-set="${i}">Config. ${i + 1}</button>`).join('')}</div><p class="who2"></p>${slide('s', 'Tamanho', SIZE)}${slide('o', 'Opacidade', FADE)}<button class="btn sm" data-reset></button></div>
    <footer><button class="btn sm" data-cancel>Cancelar</button><button class="btn sm yes" data-save>Salvar</button></footer></div></section>`);
  n.style.cssText = app.hud.root.style.cssText; n.prepend(pad); pad.classList.add('edit'); app.screens.open('editor', n);
  const O = () => orient(innerWidth, innerHeight), set = () => data.sets[data.use], node = id => pad.querySelector(CONTROLS[id].sel), change = (id, v) => { set()[O()][id] = { ...spot(set(), O(), id), ...v }; };
  const draw = () => {
    const o = place(pad, set()), p = sel && spot(set(), o, sel); for (const id of CONTROL_IDS) node(id).classList.toggle('sel', id === sel); n.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-selected', +b.dataset.set === data.use));
    $('.who2', n).textContent = sel ? CONTROLS[sel].label : 'Toque em um botão e arraste. Sem escolher, o ajuste vale para todos.'; const all = CONTROL_IDS.map(id => spot(set(), o, id)), mean = k => all.reduce((a, q) => a + q[k], 0) / all.length;
    for (const k of ['s', 'o']) { const v = p ? p[k] : mean(k), i = $(`[data-k=${k}]`, n); if (document.activeElement !== i || p) i.value = v; $(`[data-o=${k}]`, n).textContent = pct(v); }
    $('[data-reset]', n).textContent = sure ? 'Toque de novo para restaurar' : sel ? 'Restaurar este botão' : `Restaurar tudo (tela ${o === 'port' ? 'em pé' : 'deitada'})`;
  };
  const pick = id => { if (id !== sel) { sel = id; sure = 0; draw(); } }, who = t => CONTROL_IDS.find(id => node(id).contains(t));
  // os botões continuam ligados ao jogo: aqui o toque é interceptado antes de chegar neles
  for (const k of ['touchstart', 'click']) pad.addEventListener(k, stop, true); function stop(e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }
  const down = e => { const id = who(e.target); pick(id || null); if (!id) return; const c = center(spot(set(), O(), id), id, area(pad)); drag = { p: e.pointerId, dx: c.x - e.clientX, dy: c.y - e.clientY, id }; n.classList.add('moving'); };
  const move = e => { if (e.pointerId !== drag?.p) return; const b = area(pad), k = CONTROLS[drag.id].size * spot(set(), O(), drag.id).s / 2, fit = (v, lo, hi) => Math.max(lo, Math.min(hi, v)); change(drag.id, anchor(fit(e.clientX + drag.dx, b.l + k, b.w - b.r - k), fit(e.clientY + drag.dy, b.t + k, b.h - b.b - k), b)); draw(); };
  const up = e => { if (e.pointerId !== drag?.p) return; drag = null; n.classList.remove('moving'); }, turn = () => { drag = null; n.classList.remove('moving'); draw(); };
  pad.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('resize', turn);
  const close = () => { for (const k of ['touchstart', 'click']) pad.removeEventListener(k, stop, true); pad.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('resize', turn); pad.classList.remove('edit'); for (const id of CONTROL_IDS) node(id).classList.remove('sel'); home.insertBefore(pad, next); done(); app.placeTouch(); };
  n.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; for (const id of sel ? [sel] : CONTROL_IDS) change(id, { [k]: +e.target.value }); draw(); });
  n.addEventListener('click', e => {
    const b = e.target.closest('.ebox button'); if (!b) return; const d = b.dataset;
    if (d.set) { data.use = +d.set; sel = null; sure = 0; draw(); } else if (b.classList.contains('fold')) { const c = n.classList.toggle('folded'); b.setAttribute('aria-expanded', !c); b.setAttribute('aria-label', c ? 'Abrir painel' : 'Recolher painel'); }
    else if ('reset' in d) { if (sel) delete set()[O()][sel]; else if (!sure) { sure = 1; return draw(); } else set()[O()] = {}; sure = 0; draw(); }
    else if ('save' in d) { app.settings.touch = data; app.save(); close(); toast(`Config. ${data.use + 1} salva e em uso.`, { kind: 'good' }); }
    else if ('cancel' in d) { if (JSON.stringify(data) !== before && b.dataset.cancel !== 'sure') { b.dataset.cancel = 'sure'; b.textContent = 'Descartar?'; setTimeout(() => { b.dataset.cancel = ''; b.textContent = 'Cancelar'; }, 3000); return; } close(); }
  });
  draw(); return { close, data };
}
