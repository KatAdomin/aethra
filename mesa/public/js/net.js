// Conexão com o servidor. Reconecta sozinha e volta para a mesma sala com o segredo guardado.

export class Net {
  constructor(handlers) {
    this.handlers = handlers;     // { onMessage, onStatus }
    this.ws = null;
    this.pending = null;          // mensagem de entrada (create/join/resume)
    this.session = null;
    this.reqId = 0;
    this.waiting = new Map();
    this.retry = 0;
    this.closedByUser = false;
  }

  start(firstMessage) {
    this.pending = firstMessage;
    this.closedByUser = false;
    this.connect();
  }

  connect() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    this.ws = ws;
    this.handlers.onStatus('connecting');
    ws.onopen = () => {
      this.retry = 0;
      this.handlers.onStatus('online');
      if (this.session) this.raw({ t: 'resume', code: this.session.code, playerId: this.session.playerId, secret: this.session.secret });
      else if (this.pending) this.raw(this.pending);
    };
    ws.onmessage = (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === 'welcome') this.session = m.session;
      if ((m.t === 'ok' || m.t === 'error') && m.req && this.waiting.has(m.req)) {
        const { resolve, reject } = this.waiting.get(m.req);
        this.waiting.delete(m.req);
        if (m.t === 'ok') resolve(m); else reject(new Error(m.msg));
        if (m.t === 'ok') return;
      }
      this.handlers.onMessage(m);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.handlers.onStatus('offline');
      for (const { reject } of this.waiting.values()) reject(new Error('Conexão perdida'));
      this.waiting.clear();
      if (this.closedByUser || (!this.session && !this.pending)) return;
      const delay = Math.min(8000, 800 * 2 ** this.retry++);
      setTimeout(() => { if (!this.closedByUser) this.connect(); }, delay);
    };
  }

  raw(msg) {
    if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(msg)); return true; }
    return false;
  }

  send(t, data = {}) {
    return this.raw({ t, ...data });
  }

  // Envia e espera a resposta (ok ou erro) do servidor.
  request(t, data = {}) {
    const req = ++this.reqId;
    return new Promise((resolve, reject) => {
      if (!this.raw({ t, req, ...data })) return reject(new Error('Sem conexão com o servidor'));
      this.waiting.set(req, { resolve, reject });
    });
  }

  stop() {
    this.closedByUser = true;
    this.session = null;
    this.pending = null;
    if (this.ws) this.ws.close();
  }
}
