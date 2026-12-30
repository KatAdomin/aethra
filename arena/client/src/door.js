// Tela de entrada: criar conta ou entrar com nome e senha, antes do lobby. Aparece quando este aparelho não tem uma conta aberta,
// ou tem uma conta antiga, de antes das senhas. Nos outros casos a pessoa passa direto.
import { $, el, esc } from './dom.js';
import { art } from './loading.js';
import { toast } from './toast.js';
import { num } from './lobby/sections/honor.js';
import { NAME, PASS, nameProblem, passProblem, tidy } from '../../shared/login.js';

const SEEN = 'arena.user';                                             // o nome usado da última vez, para já vir escrito
const last = () => { try { return localStorage.getItem(SEEN) || ''; } catch { return ''; } }, keep = n => { try { localStorage.setItem(SEEN, n); } catch { /* navegação privada */ } };
export class Door {
  constructor(app) {
    this.app = app; this.node = null; this.busy = false; this.waiting = []; const k = app.link;
    k.addEventListener('state', () => this.check()); k.addEventListener('me', () => this.check());
    k.addEventListener('hello', e => { this.busy = false; if (k.me.login) keep(k.me.login); if (e.detail.how) toast(e.detail.how === 'signup' ? 'Conta criada. Seu progresso fica salvo nela.' : `Que bom ter você de volta, ${k.me.name}!`, { kind: 'good', time: 6000 }); this.check(); });
    k.addEventListener('denied', e => { this.busy = false; if (!this.node) return; this.say(e.detail.msg); this.draw(); (e.detail.at === 'name' ? this.form.user : this.form.pass).focus(); });
  }
  get on() { return !!this.node; }
  /** Falta entrar? Com uma conta já aberta aqui e o servidor fora do ar, o lobby continua abrindo, como antes. */
  get needed() { const k = this.app.link; return k.state !== 'disabled' && (k.state === 'online' ? !k.me?.login : k.denied || !k.token); }
  /** Mostra ou tira a tela. Nunca por cima de uma partida. */
  check() { if (this.needed && !this.app.game) this.node ? this.draw() : this.open(); else if (!this.needed && this.node) this.close(); if (!this.needed) for (const f of this.waiting.splice(0)) f(); }
  /** Resolve quando a pessoa já está em uma conta. */
  pass() { return new Promise(r => { this.waiting.push(r); this.check(); }); }
  open() {
    const old = this.old; this.tab = old || !last() ? 'signup' : 'login'; this.busy = false;
    const n = this.node = el(`<section class="loadart door" role="dialog" aria-modal="true" aria-label="Sua conta">${art()}<div class="dcard"><img class="seal" src="${new URL('../assets/logo/logo.webp', import.meta.url).href}" width="1590" height="470" alt="Kaisen X">
      <div class="tabs" role="tablist"><button type="button" role="tab" data-tab="login">Entrar</button><button type="button" role="tab" data-tab="signup">Criar conta</button></div><div class="dkeep" hidden></div>
      <form novalidate><label>Nome<input name="user" maxlength="${NAME.max}" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
      <label>Senha<span class="eye"><input name="pass" type="password" maxlength="${PASS.max}" autocapitalize="off" autocorrect="off" spellcheck="false"><button type="button" data-eye aria-pressed="false">Mostrar</button></span></label>
      <p class="err" role="alert"></p><button class="btn main"></button></form><p class="note"></p></div></section>`);
    this.form = $('form', n); this.form.user.value = last() || (this.app.settings.name !== 'Jogador' ? this.app.settings.name : '');
    n.addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.tab && !this.busy) { this.tab = b.dataset.tab; this.say(''); this.draw(); } if (b && 'eye' in b.dataset) { const p = this.form.pass, open = p.type === 'password'; p.type = open ? 'text' : 'password'; b.textContent = open ? 'Esconder' : 'Mostrar'; b.setAttribute('aria-pressed', open); p.focus(); } });
    this.form.addEventListener('input', () => this.say('')); this.form.addEventListener('submit', e => { e.preventDefault(); this.send(); });
    this.app.lobby.node.inert = true; document.body.append(n); this.draw();
  }
  close() { const n = this.node; this.node = null; this.app.lobby.node.inert = false; if (n.contains(document.activeElement)) document.activeElement.blur(); n.classList.add('bye'); n.inert = true; setTimeout(() => n.remove(), 320); }
  /** Conta antiga deste aparelho, ainda sem senha. */
  get old() { const k = this.app.link; return k.state === 'online' && k.me && !k.me.login ? k.me : null; }
  say(t) { $('.err', this.node).textContent = t; }
  send() {
    if (this.busy) return; const f = this.form, k = this.app.link, name = tidy(f.user.value), pass = f.pass.value, make = this.tab === 'signup', a = make ? nameProblem(name) : name ? '' : 'Escreva seu nome.', b = a ? '' : make ? passProblem(pass, name) : pass ? '' : 'Escreva sua senha.';
    if (a || b) { this.say(a || b); return void (a ? f.user : f.pass).focus(); } if (!k.enter(this.tab, { name, pass, hero: this.app.settings.hero })) return this.say('Sem conexão com o servidor. Tente de novo em instantes.');
    this.app.calm(); this.busy = true; this.say(''); this.draw();
  }
  draw() {
    const n = this.node, k = this.app.link, f = this.form, make = this.tab === 'signup', old = this.old, ready = k.state === 'online' || k.state === 'door'; if (!ready) this.busy = false;
    for (const b of n.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === this.tab); f.pass.autocomplete = make ? 'new-password' : 'current-password';
    const box = $('.dkeep', n), got = old && (old.honor.top || old.rec?.n || Object.keys(old.items || {}).length); box.hidden = !got; if (got) box.innerHTML = make ? `<b>Seu progresso vai junto</b><p>${esc(old.name)}, com ${num(old.honor.now)} de honra: crie nome e senha e tudo continua nesta conta.</p>` : `<b>Atenção</b><p>Entrar em outra conta deixa para trás a que está neste aparelho (${esc(old.name)}, ${num(old.honor.now)} de honra). Para guardar, toque em Criar conta.</p>`;
    const go = $('.main', f); go.disabled = this.busy || !ready; go.textContent = !ready ? 'Conectando ao servidor' : this.busy ? 'Um instante' : make ? 'Criar conta' : 'Entrar'; f.user.readOnly = f.pass.readOnly = this.busy;
    $('.note', n).textContent = !ready && k.state === 'down' ? 'Sem conexão com o servidor. Tentando de novo.' : make ? `Nome de ${NAME.min} a ${NAME.max} letras e senha com ${PASS.min} ou mais. Anote a senha: não tem como recuperar.` : 'Use o nome e a senha que você criou, em qualquer aparelho.';
  }
}
