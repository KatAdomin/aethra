// Fichas: lista no painel lateral e janela de edição.
// O mestre monta a estrutura (seções, campos, fórmulas) e entrega a ficha a um jogador.
// O jogador dono pode trocar a imagem e, se o mestre deixar, preencher os valores.
import { h, $, toast, pickImage, uploadImage, debounce, ask, clone } from './util.js';
import { SYSTEMS, sheetFromTemplate, newField, newSection } from './systems.js';
import { MINI_ENUMS, MINI_COLORS, MINI_LABELS, miniValueName } from './minispec.js';

const TYPE_NAMES = { text: 'Texto curto', textarea: 'Texto longo', number: 'Número', resource: 'Atual / máximo', check: 'Marcador' };

export class Sheets {
  constructor(app) {
    this.app = app;
    this.openId = null;
    this.local = null;          // cópia que está sendo editada
    this.structure = false;     // modo de edição da estrutura (só mestre)
    this.templateChoice = app.state?.system || 'generico';
    this.save = debounce(() => this.flush(), 600);
    $('#modal').addEventListener('pointerdown', (e) => { if (e.target.id === 'modal') this.close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.openId && !document.querySelector('.ask-wrap')) this.close(); });
    // Atualizações que chegaram enquanto alguém digitava entram quando o campo perde o foco.
    $('#modalCard').addEventListener('focusout', () => setTimeout(() => {
      if (this.stale && this.openId) { this.stale = false; this.onState(); }
    }, 0));
  }

  get isMaster() { return this.app.isMaster; }

  // ---------- painel lateral ----------
  renderList() {
    const st = this.app.state;
    const tools = $('#sheetTools');
    if (this.isMaster) {
      const sel = h('select', { onchange: (e) => { this.templateChoice = e.target.value; this.renderList(); } },
        h('optgroup', { label: 'Sistemas' }, Object.entries(SYSTEMS).map(([k, s]) =>
          h('option', { value: k, selected: this.templateChoice === k }, s.name))),
        st.templates.length ? h('optgroup', { label: 'Modelos da mesa' }, st.templates.map(t =>
          h('option', { value: 'tpl:' + t.id, selected: this.templateChoice === 'tpl:' + t.id }, t.name))) : null,
      );
      const chosenTpl = this.templateChoice.startsWith('tpl:') ? st.templates.find(t => 'tpl:' + t.id === this.templateChoice) : null;
      tools.replaceChildren(...[
        sel,
        h('button', { class: 'btn primary', onclick: () => this.create() }, '+ Nova ficha'),
        chosenTpl ? h('button', { class: 'btn small danger', title: 'Apagar este modelo', onclick: async () => {
          if (await ask(`Apagar o modelo "${chosenTpl.name}"?`, { ok: 'Apagar', danger: true })) { this.app.net.send('template.delete', { id: chosenTpl.id }); this.templateChoice = st.system; }
        } }, 'Apagar modelo') : null,
      ].filter(Boolean));
    } else {
      tools.replaceChildren(h('p', { class: 'hint' }, 'Aqui aparecem as fichas que o mestre te entregou.'));
    }

    const list = $('#sheetList');
    const sheets = [...st.sheets].sort((a, b) => (a.ownerId === st.you ? -1 : 0) - (b.ownerId === st.you ? -1 : 0) || a.name.localeCompare(b.name));
    if (!sheets.length) {
      list.replaceChildren(h('p', { class: 'empty' }, this.isMaster ? 'Nenhuma ficha ainda. Escolha um sistema e crie a primeira.' : 'Você ainda não recebeu nenhuma ficha.'));
      return;
    }
    const sceneId = this.app.viewSceneId();
    list.replaceChildren(...sheets.map(s => {
      const owner = st.players.find(p => p.id === s.ownerId);
      const onMap = sceneId && st.tokens.some(t => t.sheetId === s.id && t.sceneId === sceneId);
      const canPlace = sceneId && !onMap && (this.isMaster || (s.ownerId === st.you && s.tokenMovable && sceneId === st.activeSceneId));
      return h('div', { class: 'card sheet-card' },
        h('div', { class: 'thumb', style: s.portrait ? { backgroundImage: `url("${s.portrait}")` } : {} }, s.portrait ? '' : initials(s.name)),
        h('div', { class: 'card-body' },
          h('div', { class: 'card-title' }, s.name),
          h('div', { class: 'card-sub' },
            owner ? h('span', { class: 'dot', style: { background: owner.color } }) : null,
            owner ? (owner.id === st.you ? 'Sua ficha' : owner.name) : 'Sem dono (NPC)',
            s.public ? ' · visível a todos' : '',
            onMap ? ' · no mapa' : ''),
        ),
        h('div', { class: 'card-actions' },
          canPlace ? h('button', { class: 'btn small', title: 'Colocar no mapa', onclick: () => this.placeToken(s) }, 'No mapa') : null,
          h('button', { class: 'btn small primary', onclick: () => this.open(s.id) }, 'Abrir')),
      );
    }));
  }

  async create() {
    const st = this.app.state;
    let tpl;
    if (this.templateChoice.startsWith('tpl:')) tpl = st.templates.find(t => 'tpl:' + t.id === this.templateChoice);
    else tpl = SYSTEMS[this.templateChoice];
    if (!tpl) tpl = SYSTEMS.generico;
    try {
      const res = await this.app.net.request('sheet.create', { sheet: sheetFromTemplate(tpl) });
      this.openWhenReady(res.created);
    } catch (e) { toast(e.message, 'error'); }
  }

  // O estado com a ficha nova costuma chegar antes da confirmação; se não chegou, abre quando chegar.
  openWhenReady(id) {
    if (this.app.state.sheets.some(s => s.id === id)) this.open(id);
    else this.pendingOpen = id;
  }

  placeToken(s) {
    const sceneId = this.app.viewSceneId();
    if (!sceneId) return toast('Envie um mapa primeiro', 'error');
    const c = this.app.map.freeSpot();
    this.app.net.send('token.add', { sceneId, sheetId: s.id, x: Math.round(c.x), y: Math.round(c.y), size: 1 });
  }

  // ---------- janela da ficha ----------
  open(id) {
    const s = this.app.state.sheets.find(x => x.id === id);
    if (!s) return;
    if (this.openId && this.openId !== id) this.save.flush();
    this.openId = id;
    this.local = clone(s);
    this.structure = false;
    $('#modal').classList.remove('hidden');
    this.renderModal();
  }

  close() {
    this.save.flush();
    this.openId = null;
    this.local = null;
    $('#modal').classList.add('hidden');
    $('#modalCard').replaceChildren();
  }

  // Chamado quando chega estado novo do servidor.
  onState() {
    if (this.pendingOpen && this.app.state.sheets.some(s => s.id === this.pendingOpen)) {
      const id = this.pendingOpen; this.pendingOpen = null; this.open(id);
    }
    if (!this.openId) return;
    const s = this.app.state.sheets.find(x => x.id === this.openId);
    if (!s) { this.close(); toast('A ficha foi fechada (apagada ou não está mais com você)'); return; }
    const focused = $('#modalCard').contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (this.save.pending() || focused) { this.stale = true; return; }
    this.stale = false;
    if (JSON.stringify(s) === JSON.stringify(this.local)) return;
    this.local = clone(s);
    this.renderModal();
  }

  canEditValues() {
    const s = this.local, st = this.app.state;
    return this.isMaster || (s.ownerId === st.you && s.playerCanEdit);
  }
  canPortrait() { return this.isMaster || this.local.ownerId === this.app.state.you; }

  changed(rerender = false) {
    this.save();
    if (rerender) this.renderModal();
  }

  flush() {
    if (!this.local) return;
    this.app.net.send('sheet.update', { sheet: this.local });
  }

  renderModal() {
    const s = this.local;
    if (!s) return;
    const st = this.app.state;
    const isM = this.isMaster;
    const editV = this.canEditValues();
    const card = $('#modalCard');
    const scroll = card.querySelector('.sheet-body')?.scrollTop || 0;

    const portrait = h('div', {
      class: 'portrait' + (this.canPortrait() ? ' editable' : ''),
      style: s.portrait ? { backgroundImage: `url("${s.portrait}")` } : {},
      title: this.canPortrait() ? 'Trocar imagem' : '',
      onclick: () => this.canPortrait() && this.changePortrait(),
    }, s.portrait ? '' : (this.canPortrait() ? '+ imagem' : initials(s.name)));

    const nameInput = h('input', {
      class: 'sheet-name', value: s.name, maxlength: 80, disabled: !editV,
      oninput: (e) => { s.name = e.target.value; this.changed(); },
    });

    const header = h('div', { class: 'sheet-head' },
      portrait,
      h('div', { class: 'sheet-head-main' },
        nameInput,
        h('div', { class: 'sheet-meta' }, s.system || 'Ficha personalizada',
          !isM && !editV ? h('span', { class: 'badge' }, 'somente leitura') : null),
        this.miniControl(),
        isM ? this.masterControls() : null,
      ),
      h('button', { class: 'btn ghost close', title: 'Fechar', onclick: () => this.close() }, '✕'),
    );

    const body = h('div', { class: 'sheet-body' + (this.structure ? ' structure' : '') },
      this.structure ? null : this.renderMiniEditor(),
      this.structure ? null : this.renderEffects(),
      s.sections.map((sec, si) => this.renderSection(sec, si, editV)),
      this.structure ? h('button', { class: 'btn add-section', onclick: () => { s.sections.push(newSection()); this.changed(true); } }, '+ Nova seção') : null,
    );

    card.replaceChildren(header, body);
    body.scrollTop = scroll;
  }

  masterControls() {
    const s = this.local, st = this.app.state;
    const owner = h('select', {
      onchange: (e) => { s.ownerId = e.target.value || null; this.changed(true); },
    },
      h('option', { value: '' }, 'Ninguém (NPC do mestre)'),
      st.players.filter(p => p.id !== st.masterId).map(p => h('option', { value: p.id, selected: s.ownerId === p.id }, p.name)),
    );
    const toggle = (key, label, title) => h('label', { class: 'check', title },
      h('input', { type: 'checkbox', checked: !!s[key], onchange: (e) => { s[key] = e.target.checked; this.changed(); } }), ' ', label);

    return h('div', { class: 'master-controls' },
      h('label', { class: 'owner' }, 'Entregar para ', owner),
      h('div', { class: 'toggles' },
        toggle('playerCanEdit', 'Jogador preenche os valores', 'O dono pode mudar nome e valores (não a estrutura)'),
        toggle('tokenMovable', 'Jogador move o token', 'O dono pode arrastar o token desta ficha no mapa'),
        toggle('public', 'Todos veem a ficha', 'Outros jogadores podem ver (sem editar)'),
      ),
      h('div', { class: 'row-btns' },
        h('button', { class: 'btn small' + (this.structure ? ' primary' : ''), onclick: () => { this.structure = !this.structure; this.renderModal(); } },
          this.structure ? '✓ Terminar edição' : '✎ Editar campos'),
        h('button', { class: 'btn small', onclick: () => this.saveTemplate() }, 'Salvar como modelo'),
        h('button', { class: 'btn small', onclick: () => this.duplicate() }, 'Duplicar'),
        h('button', { class: 'btn small danger', onclick: () => this.remove() }, 'Apagar'),
      ),
    );
  }

  renderSection(sec, si, editV) {
    const s = this.local;
    const S = this.structure;
    const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; this.changed(true); };
    const title = S
      ? h('div', { class: 'sec-head' },
          h('input', { class: 'sec-title-input', value: sec.title, maxlength: 80, placeholder: 'Nome da seção', oninput: (e) => { sec.title = e.target.value; this.changed(); } }),
          h('button', { class: 'btn icon small', title: 'Subir seção', onclick: () => move(s.sections, si, -1) }, '↑'),
          h('button', { class: 'btn icon small', title: 'Descer seção', onclick: () => move(s.sections, si, 1) }, '↓'),
          h('button', { class: 'btn icon small danger', title: 'Apagar seção', onclick: async () => { if (await ask(`Apagar a seção "${sec.title}"?`, { ok: 'Apagar', danger: true })) { s.sections.splice(si, 1); this.changed(true); } } }, '✕'))
      : h('h3', {}, sec.title);

    const fields = sec.fields.map((f, fi) => S ? this.renderFieldEditor(sec, f, fi, move) : this.renderField(f, editV));
    const wide = sec.fields.some(f => f.type === 'textarea');
    return h('section', { class: 'sheet-sec' + (wide && !S ? ' wide' : '') },
      title,
      h('div', { class: S ? 'fields-edit' : 'fields' }, fields),
      S ? h('div', { class: 'add-field' },
        Object.entries(TYPE_NAMES).map(([type, name]) =>
          h('button', { class: 'btn small', onclick: () => { sec.fields.push(newField(type)); this.changed(true); } }, '+ ' + name))) : null,
    );
  }

  renderField(f, editV) {
    const ro = !editV;
    const set = (v) => { f.value = v; this.changed(); };
    let control;
    if (f.type === 'textarea') {
      control = h('textarea', { rows: Math.min(10, Math.max(3, String(f.value).split('\n').length + 1)), disabled: ro, oninput: (e) => set(e.target.value) });
      control.value = f.value ?? '';
    } else if (f.type === 'number') {
      control = h('input', { type: 'number', inputmode: 'numeric', value: f.value, disabled: ro, oninput: (e) => set(Number(e.target.value) || 0) });
    } else if (f.type === 'check') {
      control = h('input', { type: 'checkbox', checked: !!f.value, disabled: ro, onchange: (e) => set(e.target.checked) });
    } else if (f.type === 'resource') {
      const cur = h('input', { type: 'number', inputmode: 'numeric', value: f.value, disabled: ro, oninput: (e) => { f.value = Number(e.target.value) || 0; bar(); this.changed(); } });
      const max = h('input', { type: 'number', inputmode: 'numeric', value: f.max, disabled: ro, oninput: (e) => { f.max = Number(e.target.value) || 0; bar(); this.changed(); } });
      const fill = h('div', { class: 'res-fill' });
      const bar = () => { fill.style.width = `${Math.max(0, Math.min(100, (f.value / (f.max || 1)) * 100))}%`; };
      bar();
      const step = (d) => { f.value = (Number(f.value) || 0) + d; cur.value = f.value; bar(); this.changed(); };
      control = h('div', { class: 'resource' },
        ro ? null : h('button', { class: 'btn icon small', onclick: () => step(-1) }, '−'),
        cur, h('span', { class: 'slash' }, '/'), max,
        ro ? null : h('button', { class: 'btn icon small', onclick: () => step(1) }, '+'),
        h('div', { class: 'res-bar' }, fill));
    } else {
      control = h('input', { type: 'text', value: f.value ?? '', disabled: ro, maxlength: 300, oninput: (e) => set(e.target.value) });
    }
    const rollBtn = f.type === 'number' && f.roll
      ? h('button', { class: 'btn icon roll', title: `Rolar ${f.roll}`, disabled: this.app.diceLocked, onclick: (ev) => { ev.preventDefault(); this.rollField(f); } }, '🎲')
      : null;
    return h('label', { class: `field t-${f.type}` },
      h('span', { class: 'f-label' }, f.label, rollBtn),
      control);
  }

  renderFieldEditor(sec, f, fi, move) {
    const type = h('select', {
      onchange: (e) => {
        const nf = newField(e.target.value);
        nf.id = f.id; nf.label = f.label;
        sec.fields[fi] = nf;
        this.changed(true);
      },
    }, Object.entries(TYPE_NAMES).map(([k, n]) => h('option', { value: k, selected: f.type === k }, n)));
    return h('div', { class: 'field-edit' },
      h('input', { class: 'fe-label', value: f.label, maxlength: 80, placeholder: 'Nome do campo', oninput: (e) => { f.label = e.target.value; this.changed(); } }),
      type,
      f.type === 'number'
        ? h('input', { class: 'fe-roll', value: f.roll || '', maxlength: 120, placeholder: 'Rolagem (ex.: 1d20+@)', title: '@ = valor deste campo · @[Nome] = valor de outro campo', oninput: (e) => { f.roll = e.target.value; this.changed(); } })
        : h('span', { class: 'fe-roll' }),
      h('button', { class: 'btn icon small', title: 'Subir', onclick: () => move(sec.fields, fi, -1) }, '↑'),
      h('button', { class: 'btn icon small', title: 'Descer', onclick: () => move(sec.fields, fi, 1) }, '↓'),
      h('button', { class: 'btn icon small danger', title: 'Apagar campo', onclick: () => { sec.fields.splice(fi, 1); this.changed(true); } }, '✕'),
    );
  }

  // O servidor monta a fórmula com os valores salvos e os efeitos ativos; antes, manda o que foi digitado.
  rollField(f) {
    if (!this.app.checkDice()) return;
    this.save.flush();
    this.app.rollSheet(this.local.id, f.id);
  }

  // ---------- efeitos (buffs e debuffs) ----------
  renderEffects() {
    const s = this.local;
    const isM = this.isMaster;
    const list = s.effects || [];
    if (!isM && !list.length) return null;
    const targetName = (t) => (t === 'all' ? 'todas as rolagens da ficha' : `rolagens de ${t}`);
    return h('section', { class: 'sheet-sec wide effects' },
      h('div', { class: 'fx-head' },
        h('h3', {}, 'Efeitos ativos'),
        isM ? h('button', { class: 'btn small primary', onclick: () => this.editEffect(null) }, '+ Buff / debuff') : null),
      list.length ? h('div', { class: 'fx-list' }, list.map(e => h('div', { class: `fx-card ${e.kind}${e.secret ? ' secret' : ''}` },
        h('div', { class: 'fx-top' },
          h('b', {}, e.kind === 'debuff' ? '▼ ' : '▲ ', e.name),
          e.mod ? h('span', { class: 'fx-mod' }, `${e.mod > 0 ? '+' : ''}${e.mod}`) : null,
          e.secret ? h('span', { class: 'badge priv' }, 'secreto') : null,
          isM ? h('span', { class: 'fx-btns' },
            h('button', { class: 'btn icon small', title: 'Editar', onclick: () => this.editEffect(e) }, '✎'),
            h('button', { class: 'btn icon small danger', title: 'Remover', onclick: () => this.app.net.send('effect.remove', { sheetId: s.id, id: e.id }) }, '✕')) : null),
        h('div', { class: 'fx-meta' },
          e.mod ? `${e.mod > 0 ? 'Bônus' : 'Penalidade'} em ${targetName(e.target)}` : 'Sem bônus nos dados',
          ' · ', e.rounds == null ? 'sem duração' : `${e.rounds} rodada${e.rounds === 1 ? '' : 's'}`),
        e.desc ? h('p', { class: 'fx-desc' }, e.desc) : null)))
        : h('p', { class: 'muted' }, 'Nenhum efeito. Crie bênçãos, venenos, condições… e diga quanto somam nas rolagens.'));
  }

  async editEffect(old) {
    const s = this.local;
    const e = old || { name: '', kind: 'buff', mod: 0, target: 'all', rounds: null, desc: '', secret: false };
    const rollables = [];
    for (const sec of s.sections) for (const f of sec.fields) if (f.type === 'number' && f.roll) rollables.push(f.label);
    const name = h('input', { value: e.name, maxlength: 60, placeholder: 'Ex.: Bênção, Envenenado, Fúria' });
    const kind = h('select', {}, h('option', { value: 'buff', selected: e.kind === 'buff' }, '▲ Buff (ajuda)'), h('option', { value: 'debuff', selected: e.kind === 'debuff' }, '▼ Debuff (atrapalha)'));
    const mod = h('input', { type: 'number', inputmode: 'numeric', value: e.mod || '', placeholder: 'Ex.: 2 ou -2' });
    const target = h('select', {}, h('option', { value: 'all' }, 'Todas as rolagens da ficha'),
      rollables.map(l => h('option', { value: l, selected: e.target.toLowerCase() === l.toLowerCase() }, `Só ${l}`)));
    const rounds = h('input', { type: 'number', inputmode: 'numeric', min: 1, value: e.rounds ?? '', placeholder: 'Vazio = até o mestre tirar' });
    const desc = h('textarea', { rows: 3, maxlength: 1000, placeholder: 'O que o efeito faz, de onde veio, como termina…' });
    desc.value = e.desc || '';
    const secret = h('input', { type: 'checkbox', checked: e.secret });
    const extra = h('div', { class: 'form' },
      h('label', { class: 'lbl' }, 'Nome', name),
      h('div', { class: 'form-row' }, h('label', { class: 'lbl' }, 'Tipo', kind), h('label', { class: 'lbl' }, 'Soma nos dados', mod)),
      h('label', { class: 'lbl' }, 'Vale para', target),
      h('label', { class: 'lbl' }, 'Duração em rodadas', rounds),
      h('label', { class: 'lbl' }, 'Descrição', desc),
      h('label', { class: 'check' }, secret, ' Secreto (o jogador não vê, mas o bônus/penalidade vale)'));
    const ok = await ask(old ? `Editar efeito de ${s.name}` : `Novo efeito para ${s.name}`, { extra, ok: old ? 'Salvar' : 'Adicionar' });
    if (!ok) return;
    if (!name.value.trim()) return toast('Dê um nome ao efeito', 'error');
    this.app.net.send('effect.save', {
      sheetId: s.id,
      effect: { id: old?.id, name: name.value, kind: kind.value, mod: Number(mod.value) || 0, target: target.value,
        rounds: rounds.value === '' ? null : Number(rounds.value), desc: desc.value, secret: secret.checked },
    });
  }

  // Miniatura 3D (grátis): o navegador lê a foto da ficha e monta um bonequinho 3D no lugar da plaquinha;
  // o dono (ou o mestre) ajusta os detalhes no editor
  miniControl() {
    const s = this.local;
    const ready = !!(s.mini && s.portrait && s.mini.src === s.portrait);
    if (!this.canPortrait()) return s.mini3d && ready ? h('div', { class: 'mini-ai muted small' }, '🧙 Miniatura 3D: ', s.mini.descricao || 'pronta') : null;
    const busy = this.miniBusy?.has(s.id);
    const status = !s.portrait ? 'Coloque uma imagem na ficha primeiro.'
      : busy ? 'Lendo a foto e montando o boneco…'
      : !s.mini3d ? 'Desligada: o token aparece como plaquinha com a foto.'
      : ready ? `Pronta: ${s.mini.descricao || 'boneco 3D'}`
      : 'Ainda não foi criada.';
    return h('div', { class: 'mini-ai' + (busy ? ' busy' : '') },
      h('label', { class: 'check', title: 'Na mesa 3D, o token vira um bonequinho 3D com as cores da foto (grátis)' },
        h('input', { type: 'checkbox', checked: !!s.mini3d, onchange: (e) => this.setMini3d(e.target.checked) }), ' 🧙 Miniatura 3D'),
      h('span', { class: 'mini-status' }, status),
      s.mini3d && s.portrait && !busy && !ready ? h('button', { class: 'btn small', onclick: () => this.genMini() }, 'Criar agora') : null,
      s.mini3d && ready && !busy ? h('button', { class: 'btn small mini-edit-btn', onclick: () => { this.miniEdit = !this.miniEdit; this.renderModal(); } }, this.miniEdit ? 'Fechar editor' : '✏ Ajustar boneco') : null);
  }

  setMini3d(on) {
    const s = this.local;
    s.mini3d = on;
    if (!on) this.miniEdit = false;
    this.save.cancel();
    this.flush();
    if (on && s.portrait && !(s.mini && s.mini.src === s.portrait)) this.genMini();
    else this.renderModal();
  }

  // lê a foto (minifree.js) e manda a receita do boneco
  async genMini() {
    const s = this.local, id = s?.id;
    if (!id || !s.portrait) return;
    this.miniBusy = this.miniBusy || new Set();
    if (this.miniBusy.has(id)) return;
    this.miniBusy.add(id);
    this.renderModal();
    try {
      const { miniFromPhoto } = await import('./minifree.js');
      // com a IA ligada no servidor, ela diz o que a foto mostra (chapéu, arma, armadura, onde está o rosto…);
      // as cores exatas vêm da própria foto, lidas aqui no navegador
      let ai = null, aiErr = '';
      if (this.app.state.mapAi && !globalThis.MESA_LOCAL) {
        try { ai = (await this.app.net.request('mini.ai', { sheetId: id })).ai; } catch (e) { aiErr = e.message; }
      }
      const free = await miniFromPhoto(s.portrait, ai?.rostoBox ? { rostoBox: ai.rostoBox } : null);
      const spec = { ...free };
      if (ai) {
        for (const [k, v] of Object.entries(ai)) {
          if (k === 'rostoBox' || k === 'descricao') continue;
          // cores: a da foto vale mais, menos as que a leitura grátis não acha bem (capa e detalhe)
          if (/^cor|^pele$/.test(k) && !['corCapa', 'corDetalhe'].includes(k)) continue;
          spec[k] = v;
        }
        if (ai.descricao) spec.descricao = ai.descricao;
        if (ai.rostoBox) spec.rosto = 'foto';
      }
      await this.app.net.request('mini.set', { sheetId: id, spec });
      toast(ai ? '🧙 Boneco pronto, montado pela IA com o rosto e a roupa da foto! Ajuste o que quiser em "✏ Ajustar boneco".'
        : aiErr ? `🧙 Boneco pronto pelas cores da foto (a IA não conseguiu: ${aiErr})`
          : '🧙 Boneco pronto com o rosto e a roupa da foto! Use "✏ Ajustar boneco" para escolher chapéu, arma e outros detalhes.');
    } catch (e) { toast(e.message, 'error'); }
    this.miniBusy.delete(id);
    if (this.local?.id === id) this.renderModal();
  }

  // Editor do boneco: listas e cores, com prévia 3D girando
  renderMiniEditor() {
    const s = this.local;
    if (!this.miniEdit || !s.mini || !this.canPortrait()) return null;
    if (this.miniDraft?.id !== s.id || this.miniDraft.src !== s.mini.src) this.miniDraft = { id: s.id, src: s.mini.src, spec: { ...s.mini } };
    const spec = this.miniDraft.spec;
    const change = (k, v) => {
      spec[k] = v;
      this.miniPrev?.update(spec);
      clearTimeout(this.miniTimer);
      const id = s.id;
      this.miniTimer = setTimeout(() => this.app.net.request('mini.set', { sheetId: id, spec: { ...spec } }).catch(e => toast(e.message, 'error')), 350);
    };
    const field = (label, input) => h('label', { class: 'mini-field' }, h('span', {}, label), input);
    const selects = Object.entries(MINI_ENUMS).map(([k, list]) => field(MINI_LABELS[k],
      h('select', { onchange: (e) => change(k, e.target.value) },
        list.map(v => h('option', { value: v, selected: spec[k] === v }, miniValueName(v))))));
    const colors = Object.keys(MINI_COLORS).map(k => field(MINI_LABELS[k],
      h('input', { type: 'color', value: spec[k], oninput: (e) => { spec[k] = e.target.value; this.miniPrev?.update(spec); }, onchange: (e) => change(k, e.target.value) })));
    const checks = ['capa', 'cauda', 'estampa'].map(k => h('label', { class: 'check' },
      h('input', { type: 'checkbox', checked: !!spec[k], onchange: (e) => change(k, e.target.checked) }), ' ' + MINI_LABELS[k]));
    if (!this.miniPrev) this.miniPrev = miniPreview();
    this.miniPrev.update(spec);
    return h('div', { class: 'mini-editor' },
      this.miniPrev.el,
      h('div', { class: 'mini-fields' },
        h('div', { class: 'mini-grid' }, selects),
        h('div', { class: 'mini-grid colors' }, colors),
        h('div', { class: 'mini-checks' }, checks,
          h('button', { class: 'btn small', onclick: () => { this.miniDraft = null; this.genMini(); } }, this.app.state.mapAi && !globalThis.MESA_LOCAL ? '🤖 Refazer com a IA' : '🎨 Ler a foto de novo'))));
  }

  async changePortrait() {
    const img = await pickImage(512);
    if (!img) return;
    try {
      const url = await uploadImage(this.app.net.session, img.blob);
      if (!this.local) return;
      this.local.portrait = url;
      this.save.cancel();
      this.flush();
      this.renderModal();
      if (this.local.mini3d) this.genMini();      // foto nova: refaz o boneco com as cores dela
    } catch (e) { toast(e.message, 'error'); }
  }

  async saveTemplate() {
    const name = await ask('Nome do modelo (aparece na lista de novas fichas):', { input: this.local.system || this.local.name, ok: 'Salvar' });
    if (!name || !this.local) return;
    this.app.net.send('template.save', {
      template: { name, sections: this.local.sections.map(sec => ({ title: sec.title, fields: sec.fields.map(f => ({ ...f, value: f.type === 'check' ? false : f.type === 'number' || f.type === 'resource' ? f.value : '' })) })) },
    });
    toast(`Modelo "${name}" salvo na mesa`);
  }

  async duplicate() {
    this.save.flush();
    const copy = clone(this.local);
    copy.name = copy.name + ' (cópia)';
    copy.ownerId = null;
    try {
      const res = await this.app.net.request('sheet.create', { sheet: copy });
      this.openWhenReady(res.created);
    } catch (e) { toast(e.message, 'error'); }
  }

  async remove() {
    if (!(await ask(`Apagar a ficha "${this.local.name}"? Isso não tem volta.`, { ok: 'Apagar', danger: true })) || !this.local) return;
    const id = this.local.id;
    this.save.cancel();
    this.close();
    this.app.net.send('sheet.delete', { id });
  }
}

function initials(name) {
  return (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
}

// Prévia 3D do boneco no editor (three.js só carrega quando o editor abre). O mesmo elemento é reusado
// entre um desenho e outro da ficha; para de desenhar quando sai da tela.
function miniPreview() {
  const el = h('div', { class: 'mini-preview' }, h('span', { class: 'muted small' }, 'carregando…'));
  let spec = null, ready = null;
  const api = { el, update(sp) { spec = { ...sp }; ready?.(); } };
  import('./mini3d.js').then(({ createMiniPreview }) => {
    let pv;
    try { pv = createMiniPreview(150, 170); } catch { el.replaceChildren(h('span', { class: 'muted small' }, 'Prévia 3D indisponível')); return; }
    el.replaceChildren(pv.canvas);
    let shown = null, raf = 0, gone = 0;
    const draw = (t) => {
      if (!el.isConnected) { if (++gone > 120) { raf = 0; return; } } else gone = 0;
      const key = JSON.stringify(spec);
      if (spec && key !== shown) { pv.show(spec); shown = key; }
      if (el.isConnected) pv.render(t);
      raf = requestAnimationFrame(draw);
    };
    ready = () => { if (!raf) { gone = 0; raf = requestAnimationFrame(draw); } };
    ready();
  });
  return api;
}
