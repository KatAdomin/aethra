// Escudo do mestre: painel que só o mestre vê, em cima do mapa (2D ou 3D).
// Rolagens secretas rápidas, o grupo num relance (vida, mana…), anotações secretas e a rodada.
import { h, $, toast, debounce } from './util.js';
import { THEMES } from './themes.js';
import { recallCards } from './objects.js';

const DICE = [4, 6, 8, 10, 12, 20, 100];

export class GmScreen {
  constructor(app) {
    this.app = app;
    this.open = false;
    this.el = h('div', { class: 'gm-screen hidden' });
    $('#mapView').append(this.el);
    for (const t of ['pointerdown', 'wheel']) this.el.addEventListener(t, (e) => e.stopPropagation());
    this.saveNotes = debounce((text) => this.app.net.send('master.notes', { text }), 700);
  }

  toggle(on = !this.open) {
    this.open = on;
    this.notesEl = null;
    this.render();
  }

  roll(formula) {
    if (!formula) return;
    if (!this.app.net.send('roll', { formula, label: 'Atrás do escudo', hidden: true })) toast('Sem conexão', 'error');
  }

  render() {
    const app = this.app, st = app.state;
    const show = this.open && st && app.isMaster;
    this.el.classList.toggle('hidden', !show);
    $('#screenBtn')?.classList.toggle('active', !!show);
    if (!show) return;
    // não atrapalha quem está digitando nas anotações
    if (this.notesEl && document.activeElement === this.notesEl) { this.renderParty(); return; }

    const formula = h('input', { placeholder: '2d6+3', maxlength: 100, onkeydown: (e) => { if (e.key === 'Enter') this.roll(formula.value.trim()); } });
    const notes = this.notesEl = h('textarea', { rows: 5, maxlength: 8000, placeholder: 'Segredos, planos, nomes de NPCs… Só você vê.',
      oninput: (e) => this.saveNotes(e.target.value) });
    notes.value = st.masterNotes || '';
    this.party = h('div', { class: 'gm-party' });

    this.el.replaceChildren(
      h('div', { class: 'gm-head' },
        h('b', {}, '🛡 Escudo do mestre'),
        h('button', { class: 'btn ghost small', title: 'Fechar', onclick: () => this.toggle(false) }, '✕')),
      h('div', { class: 'gm-body' },
        h('div', { class: 'gm-sec' },
          h('div', { class: 'gm-title' }, 'Rolagem secreta (só você vê)'),
          h('div', { class: 'gm-dice' }, ...DICE.map(d => h('button', { class: 'btn small', onclick: () => this.roll('1d' + d) }, 'd' + d))),
          h('div', { class: 'gm-row' }, formula, h('button', { class: 'btn small primary', onclick: () => this.roll(formula.value.trim()) }, 'Rolar'))),
        h('div', { class: 'gm-sec' },
          h('div', { class: 'gm-title' }, 'Grupo', h('span', { class: 'gm-round' }, `Rodada ${st.round || 1}`,
            h('button', { class: 'btn small', title: 'Desconta uma rodada dos efeitos', onclick: () => app.net.send('round.next', {}) }, 'Próxima'))),
          this.party),
        h('div', { class: 'gm-sec' },
          h('div', { class: 'gm-title' }, 'Anotações secretas'),
          notes),
        h('button', { class: 'btn small gm-recall', title: 'Tira as cartas da mão de todos e devolve aos baralhos', onclick: () => recallCards(app) }, '🃏 Recolher as cartas de todos'),
        h('label', { class: 'check gm-check' },
          h('input', { type: 'checkbox', checked: st.screen !== false, onchange: (e) => app.net.send('master.screen', { on: e.target.checked }) }),
          ' Mostrar o escudo na mesa 3D'),
        h('label', { class: 'lbl gm-theme' }, 'Cenário da mesa 3D',
          h('select', { onchange: (e) => app.net.send('room.theme', { theme: e.target.value }) },
            ...THEMES.map(([k, n]) => h('option', { value: k, selected: (st.theme || 'casa') === k }, n))))));
    this.renderParty();
  }

  renderParty() {
    const st = this.app.state;
    const owned = st.sheets.filter(s => s.ownerId && s.ownerId !== st.masterId);
    const rows = owned.map(s => {
      const p = st.players.find(x => x.id === s.ownerId);
      const fields = (s.sections || []).flatMap(sec => sec.fields || []);
      const res = fields.filter(f => f.type === 'resource').slice(0, 3);
      const nums = fields.filter(f => f.type === 'number').slice(0, 3);
      return h('div', { class: 'gm-pc' },
        h('button', { class: 'gm-name', style: { '--c': p?.color || '#e6b450' }, title: 'Abrir a ficha', onclick: () => this.app.sheets.open(s.id) },
          s.name || 'Sem nome', p ? h('small', {}, ` · ${p.name}${p.online ? '' : ' (fora)'}`) : null),
        ...res.map(f => {
          const k = f.max > 0 ? Math.max(0, Math.min(1, f.value / f.max)) : 0;
          return h('div', { class: 'gm-bar', title: f.label },
            h('span', {}, f.label),
            h('div', { class: 'gm-track' }, h('i', { style: { width: (k * 100).toFixed(0) + '%', background: k > 0.5 ? '#3f8f4f' : k > 0.25 ? '#c79a2a' : '#b23b2e' } })),
            h('b', {}, `${f.value}/${f.max}`));
        }),
        nums.length ? h('div', { class: 'gm-nums' }, ...nums.map(f => h('span', {}, `${f.label} `, h('b', {}, String(f.value))))) : null,
        (s.effects || []).length ? h('div', { class: 'gm-fx' }, s.effects.map(e => `${e.kind === 'debuff' ? '▼' : '▲'} ${e.name}${e.secret ? ' (secreto)' : ''}`).join(' · ')) : null);
    });
    this.party.replaceChildren(...(rows.length ? rows : [h('p', { class: 'hint' }, 'Nenhuma ficha entregue a jogadores ainda.')]));
  }
}
