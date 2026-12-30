// Ligação permanente com o servidor enquanto o jogo está aberto: identidade, presença e tempo de resposta.
// A partida usa outra conexão (session.js); esta continua aberta por trás.
import { PROTOCOL } from '../../../shared/config.js';

const KEY = 'arena.account';
const local = h => ['localhost', '127.0.0.1', '[::1]', ''].includes(h);
/** Endereço do servidor. ?server= só vale no computador de quem desenvolve ou para o próprio site: um link não pode mandar a senha de alguém para outro lugar. */
export function serverUrl() { const q = new URLSearchParams(location.search).get('server'); if (q) try { if (local(location.hostname) || new URL(q).host === location.host) return q; } catch { /* endereço inválido */ } return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`; }
// um token por servidor: abrir o jogo apontando para outro endereço não entrega a conta a ele
const tokens = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export class Link extends EventTarget {
  /** profile(): { name, hero } usado para criar a conta. */
  constructor(profile, disabled) { super(); this.profile = profile; this.state = disabled ? 'disabled' : 'connecting'; this.me = null; this.social = null; this.rtt = 0; this.online = 0; this.playing = 0; this.tries = 0; this.retryAt = 0; this.denied = false; this.token = disabled ? null : tokens()[serverUrl()] || null; }
  get up() { return this.state === 'online'; }
  /** Guarda (ou, sem valor, esquece) o segredo da conta aberta neste aparelho. */
  keep(token) { this.token = token || null; const all = tokens(); if (token) all[serverUrl()] = token; else delete all[serverUrl()]; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* navegação privada: a conta dura até fechar a página */ } }
  /** how: 'signup' ou 'login'. A resposta vem em 'hello' ou em 'denied'. */
  enter(how, { name, pass, hero }) { return ['online', 'door'].includes(this.state) && this.send({ t: how, v: PROTOCOL, name, pass, hero, token: this.token || undefined }); }
  /** Sai da conta neste aparelho. */
  leave() { this.send({ t: 'logout', token: this.token }); this.keep(null); }
  start() {
    if (this.state === 'disabled') return; this.connect(); this.beat = setInterval(() => this.ping(), 4000);
    addEventListener('online', () => this.retry()); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.retry(); });
  }
  set(state) { if (state === this.state) return; const was = this.state; this.state = state; this.dispatchEvent(new CustomEvent('state', { detail: { state, was } })); }
  tell(k, detail) { this.dispatchEvent(new CustomEvent(k, { detail })); }
  retry() { if (this.state === 'down') { this.tries = 0; this.connect(); } }
  connect() {
    clearTimeout(this.timer); this.token = tokens()[serverUrl()] || this.token; this.set('connecting'); let ws; try { ws = this.ws = new WebSocket(serverUrl()); } catch { return this.fall(ws); }
    const late = setTimeout(() => ws.close(), 9000); this.heard = performance.now();
    ws.onopen = () => this.send({ t: 'hello', v: PROTOCOL, token: this.token || undefined, ...this.profile() });
    ws.onclose = () => { clearTimeout(late); this.fall(ws); };
    ws.onmessage = e => {
      const m = JSON.parse(e.data); this.heard = performance.now();
      if (m.t === 'hello') { clearTimeout(late); this.tries = 0; this.denied = false; if (m.token) this.keep(m.token); this.social = null; this.me = m.me; this.online = m.online; this.playing = m.playing; this.set('online'); this.tell('hello', { newer: m.v > PROTOCOL || !!(m.b && globalThis.ARENA_BUILD && m.b !== globalThis.ARENA_BUILD), back: !!m.back, how: m.how }); this.ping(); }
      else if (m.t === 'door') { clearTimeout(late); this.tries = 0; this.denied = true; this.me = null; this.set('door'); }   // o token guardado não é apagado: se o servidor recuperar os dados, ele volta a valer
      else if (m.t === 'passed') { if (m.token) this.keep(m.token); this.tell('passed', m); }
      else if (m.t === 'me') { this.me = m.me; this.tell('me'); }
      else if (m.t === 'social') { this.social = m; this.tell('social'); }
      else if (m.t === 'found' || m.t === 'profile' || m.t === 'ranking' || m.t === 'earned' || m.t === 'gain' || m.t === 'note' || m.t === 'go' || m.t === 'denied') this.tell(m.t, m);
      else if (m.t === 'lobby') { this.online = m.online; this.playing = m.playing; this.tell('stats'); }
      else if (m.t === 'pong') { const d = performance.now() - m.ts; this.rtt = this.rtt ? this.rtt * 0.6 + d * 0.4 : d; this.tell('stats'); }
      else if (m.t === 'error') this.tell('problem', m.msg);
    };
  }
  fall(ws) { if (ws !== this.ws) return; this.ws = null; this.rtt = 0; this.social = null; const wait = Math.min(this.token && !this.denied ? 20000 : 5000, 1500 * 2 ** this.tries++) * (0.8 + Math.random() * 0.4); this.retryAt = performance.now() + wait; this.set('down'); this.timer = setTimeout(() => this.connect(), wait); }
  ping() { if (!this.up) return; if (performance.now() - this.heard > 13000 && !document.hidden) return this.ws.close(); this.send({ t: 'ping', ts: performance.now() }); }
  send(m) { if (this.ws?.readyState !== 1) return false; this.ws.send(JSON.stringify(m)); return true; }
  update(change) { return this.up && this.send({ t: 'me', ...change }); }
}
