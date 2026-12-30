// Ligação permanente com o servidor enquanto o jogo está aberto: identidade, presença e tempo de resposta.
// A partida usa outra conexão (session.js); esta continua aberta por trás.
import { PROTOCOL } from '../../../shared/config.js';

const KEY = 'arena.account';
export function serverUrl() { return new URLSearchParams(location.search).get('server') || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`; }
// um token por servidor: abrir o jogo apontando para outro endereço não entrega a conta a ele
const tokens = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export class Link extends EventTarget {
  /** profile(): { name, hero } usado para criar a conta. */
  constructor(profile, disabled) { super(); this.profile = profile; this.state = disabled ? 'disabled' : 'connecting'; this.me = null; this.social = null; this.rtt = 0; this.online = 0; this.playing = 0; this.tries = 0; this.retryAt = 0; this.token = disabled ? null : tokens()[serverUrl()] || null; }
  get up() { return this.state === 'online'; }
  start() {
    if (this.state === 'disabled') return; this.connect(); this.beat = setInterval(() => this.ping(), 4000);
    addEventListener('online', () => this.retry()); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.retry(); });
  }
  set(state) { if (state === this.state) return; const was = this.state; this.state = state; this.dispatchEvent(new CustomEvent('state', { detail: { state, was } })); }
  tell(k, detail) { this.dispatchEvent(new CustomEvent(k, { detail })); }
  retry() { if (this.state === 'down') { this.tries = 0; this.connect(); } }
  connect() {
    clearTimeout(this.timer); this.set('connecting'); let ws; try { ws = this.ws = new WebSocket(serverUrl()); } catch { return this.fall(ws); }
    const late = setTimeout(() => ws.close(), 9000); this.heard = performance.now();
    ws.onopen = () => this.send({ t: 'hello', v: PROTOCOL, token: this.token || undefined, ...this.profile() });
    ws.onclose = () => { clearTimeout(late); this.fall(ws); };
    ws.onmessage = e => {
      const m = JSON.parse(e.data); this.heard = performance.now();
      if (m.t === 'hello') { clearTimeout(late); this.tries = 0; if (m.token) { this.token = m.token; try { localStorage.setItem(KEY, JSON.stringify({ ...tokens(), [serverUrl()]: m.token })); } catch { /* navegação privada: a conta dura até fechar a página */ } }
        this.me = m.me; this.online = m.online; this.playing = m.playing; this.set('online'); this.tell('hello', { newer: m.v > PROTOCOL || !!(m.b && globalThis.ARENA_BUILD && m.b !== globalThis.ARENA_BUILD), back: !!m.back }); this.ping(); }
      else if (m.t === 'me') { this.me = m.me; this.tell('me'); }
      else if (m.t === 'social') { this.social = m; this.tell('social'); }
      else if (m.t === 'found' || m.t === 'profile' || m.t === 'ranking' || m.t === 'earned' || m.t === 'gain' || m.t === 'note' || m.t === 'go') this.tell(m.t, m);
      else if (m.t === 'lobby') { this.online = m.online; this.playing = m.playing; this.tell('stats'); }
      else if (m.t === 'pong') { const d = performance.now() - m.ts; this.rtt = this.rtt ? this.rtt * 0.6 + d * 0.4 : d; this.tell('stats'); }
      else if (m.t === 'error') this.tell('problem', m.msg);
    };
  }
  fall(ws) { if (ws !== this.ws) return; this.ws = null; this.rtt = 0; this.social = null; const wait = Math.min(20000, 1500 * 2 ** this.tries++) * (0.8 + Math.random() * 0.4); this.retryAt = performance.now() + wait; this.set('down'); this.timer = setTimeout(() => this.connect(), wait); }
  ping() { if (!this.up) return; if (performance.now() - this.heard > 13000 && !document.hidden) return this.ws.close(); this.send({ t: 'ping', ts: performance.now() }); }
  send(m) { if (this.ws?.readyState !== 1) return false; this.ws.send(JSON.stringify(m)); return true; }
  update(change) { return this.up && this.send({ t: 'me', ...change }); }
}
