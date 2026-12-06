// painter.js — tela de pintura do Pincel dos Sonhos (habilidade 1: Desenhar). Atualização 4.1.
// Passo 1: pintar (cores, tamanhos, borracha, balde, desfazer), escolher efeito, atributo principal e dano.
// Passo 2: descrever o ataque em texto. Online, o servidor modera o desenho e o texto e monta a habilidade;
// offline, o próprio jogo interpreta a descrição (sem IA) e o desenho fica só na sua tela.
import { ATTRS, ITEMS } from './data.js';
import { BRUSH } from './content/elemental.js';
import { escapeHtml as esc } from './utils.js';

const SIZE = BRUSH.img.size; // 160 px (o PNG enviado)
const COLORS = ['#111111', '#ffffff', '#e53935', '#ff7a2a', '#ffd23f', '#7dff6a', '#2e9e4a', '#3fb8d8', '#2a5bd7', '#8a4ad7', '#ff7ad9', '#7a4a2a', '#9e9e9e'];
const WIDTHS = [2, 4, 8, 14];
const STATUS_NAMES = { nenhum: 'Nenhum', queimadura: 'Queimadura', veneno: 'Veneno', congelamento: 'Congelamento', lentidao: 'Lentidão', choque: 'Choque (atordoa)', sangramento: 'Sangramento' };

export class Painter {
  constructor(game) { this.game = game; this.el = null; this.open = false; }
  get net() { return this.game.net; }
  online() { return !!this.net?.isShared?.(); }

  show() {
    const g = this.game;
    if (this.open) return;
    if (!g.combat.isBrush()) { g.ui.toast('Equipe o Pincel dos Sonhos.'); return; }
    this.open = true; g.ui.painterOpen = true;
    try { document.exitPointerLock?.(); } catch (_) {}
    const st = g.progression.stats, lvl = g.progression.level;
    const best = ATTRS.reduce((a, b) => ((st.attrs[b.id] || 0) > (st.attrs[a.id] || 0) ? b : a), ATTRS[0]).id;
    this.draft = { color: COLORS[0], w: 4, tool: 'pen', attr: best, status: 'nenhum', dmg: null };
    const el = this.el = document.createElement('div'); el.id = 'painter';
    el.innerHTML = `<div class="pbox">
      <div class="phead"><h3>Pincel dos Sonhos</h3><button class="btn small" data-x>Fechar</button></div>
      <div class="pstep" data-step="1">
        <div class="pcols">
          <div class="pcanvas"><canvas width="${SIZE}" height="${SIZE}"></canvas></div>
          <div class="ptools">
            <div class="pal">${COLORS.map((c) => `<button class="sw" data-c="${c}" style="background:${c}" aria-label="cor ${c}"></button>`).join('')}<input type="color" data-pick value="#ff7ad9" title="Outra cor"></div>
            <div class="row">${WIDTHS.map((w) => `<button class="btn small" data-w="${w}"><i class="dot" style="width:${w + 2}px;height:${w + 2}px"></i></button>`).join('')}</div>
            <div class="row"><button class="btn small" data-tool="pen">Pincel</button><button class="btn small" data-tool="eraser">Borracha</button><button class="btn small" data-tool="fill">Balde</button></div>
            <div class="row"><button class="btn small" data-undo>Desfazer</button><button class="btn small" data-clear>Limpar</button></div>
            <label>Efeito <select data-status>${Object.keys(BRUSH.statuses).map((k) => `<option value="${k}">${STATUS_NAMES[k] || k}</option>`).join('')}</select></label>
            <label>Atributo principal <select data-attr>${ATTRS.map((a) => `<option value="${a.id}" ${a.id === best ? 'selected' : ''}>${esc(a.name)} (${st.attrs[a.id] || 0})</option>`).join('')}</select></label>
            <label>Dano por acerto <b class="gold" data-dv></b><input type="range" data-dmg min="1" step="1"></label>
            <small class="muted">Dano máximo vem do atributo escolhido e do seu nível (${lvl}). Quanto maior o ataque que você descrever, maior a recarga.</small>
          </div>
        </div>
        <p class="muted pwarn">Desenhos e textos inapropriados são recusados: −25% de vida e o Pincel fica bloqueado por 1 minuto.${this.online() ? '' : ' (Offline: sem moderação por IA; o desenho fica só no seu jogo.)'}</p>
        <div class="row pact"><button class="btn primary" data-ok>Confirmar desenho</button></div>
      </div>
      <div class="pstep hidden" data-step="2">
        <div class="pcols"><img class="pprev" alt="seu desenho"><div class="ptools">
          <label>O que esse ataque faz?<textarea data-text maxlength="${BRUSH.textMax}" placeholder="Ex.: um dragão que voa até o inimigo e explode em chamas"></textarea></label>
          <small class="muted" data-hint>Ex.: "chuva de estrelas", "lobo que corre mordendo", "parede de espinhos", "bumerangue de peixe".</small>
        </div></div>
        <div class="row pact"><button class="btn small" data-back>Voltar</button><button class="btn primary" data-make>Criar habilidade</button></div>
      </div>
      <p class="pmsg" data-msg></p>
    </div>`;
    document.body.appendChild(el);
    this.cv = el.querySelector('canvas'); this.cx = this.cv.getContext('2d', { willReadFrequently: true });
    this.undo = [];
    this.bind();
    this.setAttr(best);
    this.mark();
  }
  close(cancel = true) {
    if (!this.open) return;
    if (cancel && this.online() && this.sentImg) this.net.send({ t: 'brush', op: 'cancel' });
    this.el?.remove(); this.el = null; this.open = false; this.game.ui.painterOpen = false; this.sentImg = false; this.busy = false;
  }
  $(s) { return this.el.querySelector(s); }
  msg(t, bad) { const m = this.$('[data-msg]'); if (!m) return; m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
  setAttr(a) {
    const g = this.game, v = g.progression.stats.attrs[a] || 0;
    this.draft.attr = a; this.draft.maxDmg = BRUSH.maxDmg(v, g.progression.level);
    const r = this.$('[data-dmg]'); r.max = this.draft.maxDmg; if (this.draft.dmg == null || this.draft.dmg > this.draft.maxDmg) this.draft.dmg = this.draft.maxDmg; r.value = this.draft.dmg;
    this.$('[data-dv]').textContent = `${this.draft.dmg} / ${this.draft.maxDmg}`;
  }
  mark() {
    for (const b of this.el.querySelectorAll('[data-c]')) b.classList.toggle('on', b.dataset.c === this.draft.color);
    for (const b of this.el.querySelectorAll('[data-w]')) b.classList.toggle('primary', +b.dataset.w === this.draft.w);
    for (const b of this.el.querySelectorAll('[data-tool]')) b.classList.toggle('primary', b.dataset.tool === this.draft.tool);
  }
  bind() {
    const el = this.el, cv = this.cv, cx = this.cx;
    el.addEventListener('keydown', (e) => e.stopPropagation());
    el.querySelector('[data-x]').onclick = () => this.close();
    for (const b of el.querySelectorAll('[data-c]')) b.onclick = () => { this.draft.color = b.dataset.c; if (this.draft.tool === 'eraser') this.draft.tool = 'pen'; this.mark(); };
    el.querySelector('[data-pick]').oninput = (e) => { this.draft.color = e.target.value; if (this.draft.tool === 'eraser') this.draft.tool = 'pen'; this.mark(); };
    for (const b of el.querySelectorAll('[data-w]')) b.onclick = () => { this.draft.w = +b.dataset.w; this.mark(); };
    for (const b of el.querySelectorAll('[data-tool]')) b.onclick = () => { this.draft.tool = b.dataset.tool; this.mark(); };
    el.querySelector('[data-undo]').onclick = () => { const s = this.undo.pop(); if (s) cx.putImageData(s, 0, 0); };
    el.querySelector('[data-clear]').onclick = () => { this.snap(); cx.clearRect(0, 0, SIZE, SIZE); };
    el.querySelector('[data-status]').onchange = (e) => { this.draft.status = e.target.value; };
    el.querySelector('[data-attr]').onchange = (e) => this.setAttr(e.target.value);
    el.querySelector('[data-dmg]').oninput = (e) => { this.draft.dmg = +e.target.value; this.$('[data-dv]').textContent = `${this.draft.dmg} / ${this.draft.maxDmg}`; };
    el.querySelector('[data-ok]').onclick = () => this.confirmImage();
    el.querySelector('[data-back]').onclick = () => this.step(1);
    el.querySelector('[data-make]').onclick = () => this.confirmText();
    // pintura (mouse, toque e caneta)
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE]; };
    let down = false, last = null;
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); cv.setPointerCapture?.(e.pointerId);
      this.snap(); const p = pos(e);
      if (this.draft.tool === 'fill') { this.fill(p[0] | 0, p[1] | 0); return; }
      down = true; last = p; this.line(p, p);
    });
    cv.addEventListener('pointermove', (e) => { if (!down) return; const p = pos(e); this.line(last, p); last = p; });
    const up = () => { down = false; last = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', up);
  }
  snap() { this.undo.push(this.cx.getImageData(0, 0, SIZE, SIZE)); if (this.undo.length > 25) this.undo.shift(); }
  line(a, b) {
    const cx = this.cx;
    cx.globalCompositeOperation = this.draft.tool === 'eraser' ? 'destination-out' : 'source-over';
    cx.strokeStyle = this.draft.color; cx.lineWidth = this.draft.w; cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0] + 0.01, b[1]); cx.stroke();
    cx.globalCompositeOperation = 'source-over';
  }
  // balde de tinta (preenche a área da mesma cor)
  fill(x, y) {
    const img = this.cx.getImageData(0, 0, SIZE, SIZE), d = img.data, i0 = (y * SIZE + x) * 4;
    const tgt = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
    const n = parseInt(this.draft.color.slice(1), 16), col = [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
    if (tgt.every((v, k) => Math.abs(v - col[k]) < 4)) return;
    const same = (i) => Math.abs(d[i] - tgt[0]) < 24 && Math.abs(d[i + 1] - tgt[1]) < 24 && Math.abs(d[i + 2] - tgt[2]) < 24 && Math.abs(d[i + 3] - tgt[3]) < 24;
    const st = [[x, y]], seen = new Uint8Array(SIZE * SIZE);
    while (st.length) {
      const [px, py] = st.pop(); if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) continue;
      const k = py * SIZE + px; if (seen[k]) continue; seen[k] = 1;
      const i = k * 4; if (!same(i)) continue;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
    }
    this.cx.putImageData(img, 0, 0);
  }
  painted() { const d = this.cx.getImageData(0, 0, SIZE, SIZE).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; }
  step(n) { for (const s of this.el.querySelectorAll('.pstep')) s.classList.toggle('hidden', +s.dataset.step !== n); this.msg(''); if (n === 2) setTimeout(() => this.$('[data-text]')?.focus(), 30); }

  confirmImage() {
    if (this.busy) return;
    if (this.painted() < 40) { this.msg('Pinte alguma coisa primeiro!', true); return; }
    this.dataUrl = this.cv.toDataURL('image/png');
    if (this.dataUrl.length > BRUSH.img.maxChars) { this.msg('Desenho detalhado demais. Simplifique um pouco.', true); return; }
    this.$('.pprev').src = this.dataUrl;
    if (!this.online()) { this.step(2); return; }
    this.busy = true; this.msg('Analisando o desenho…');
    this.sendBrush({ t: 'brush', op: 'img', img: this.dataUrl, status: this.draft.status, attr: this.draft.attr, dmg: this.draft.dmg });
    this.sentImg = true;
  }
  confirmText() {
    if (this.busy) return;
    const text = this.$('[data-text]').value.trim();
    if (text.length < 3) { this.msg('Descreva o ataque (pelo menos 3 letras).', true); return; }
    const C = this.game.combat;
    if (!this.online()) {
      const r = C.localBrush({ dmg: this.draft.dmg, maxDmg: this.draft.maxDmg, status: this.draft.status }, text);
      if (!r.ok) { C.punishLocal(r.reason); this.close(false); return; }
      C.setBrushSkill({ ...r, img: this.dataUrl });
      this.game.ui.toast(`Nova habilidade: ${r.name}!`);
      this.close(false); return;
    }
    this.busy = true; this.msg('Criando a habilidade…');
    this.sendBrush({ t: 'brush', op: 'text', text });
  }
  // Envia ao servidor depois do salvamento pendente (o servidor confere a arma equipada pelo salvamento)
  sendBrush(m) {
    this.lastSent = m; this.retried = false;
    if (this.net.savePending) this.net.flushSave();
    this.net.send(m);
  }
  pincelEquipped() { const w = this.game.inventory.equipment.weapon; return !!(w && ITEMS[w.id]?.brush); }
  // respostas do servidor (t: 'brush')
  onServer(m) {
    const g = this.game, C = g.combat;
    switch (m.op) {
      case 'imgOk':
        if (!this.open) return;
        this.busy = false;
        if (m.dmg) { this.draft.dmg = m.dmg; this.draft.maxDmg = m.maxDmg; }
        this.step(2);
        this.msg(m.moderated ? 'Desenho aprovado!' : 'Desenho aceito (sem moderação por IA no servidor: ele não será mostrado aos outros jogadores).');
        break;
      case 'skill':
        C.setBrushSkill({ name: m.name, frase: m.frase, mv: m.mv, cd: m.cd, cost: m.cost, img: this.dataUrl || null });
        g.ui.toast(`Nova habilidade: ${m.name}!${m.frase ? ' ' + m.frase : ''}`);
        if (!m.ai) g.ui.log('Pincel: descrição interpretada sem IA (servidor sem chave da API ou limite diário atingido).');
        this.close(false);
        break;
      case 'punished':
        C.brushLockUntil = performance.now() + (m.lockMs || BRUSH.punish.lockMs);
        g.ui.toast(`Recusado: ${m.reason} −25% de vida e Pincel bloqueado por 1 minuto.`, 'red'); g.ui.flashDamage?.();
        this.close(false);
        break;
      case 'locked': C.brushLockUntil = performance.now() + (m.left || 0) * 1000; this.busy = false; this.msg(`Pincel bloqueado por ${m.left} s.`, true); if (!this.open) g.ui.toast(`Pincel bloqueado por ${m.left} s.`, 'red'); break;
      case 'busy': this.msg('Ainda analisando o pedido anterior…'); break;
      case 'error':
        // o servidor ainda não tinha recebido a troca de arma: salva agora e tenta de novo uma vez
        if (/Equipe o Pincel/.test(m.msg || '') && this.pincelEquipped() && this.lastSent && !this.retried && this.open) {
          this.retried = true; this.net.flushSave(); const again = this.lastSent;
          setTimeout(() => { if (this.open) this.net.send(again); }, 2000); break;
        }
        this.busy = false; if (this.open) this.msg(m.msg || 'Erro.', true); else g.ui.toast(m.msg || 'Erro no Pincel.', 'red'); break;
      case 'cleared': C.clearBrushSkill(); break;
    }
  }
}
