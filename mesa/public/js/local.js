// Modo de teste (artefato): a mesa inteira roda neste navegador, sem servidor.
// O mestre e os jogadores de teste existem só aqui, e o seletor "Ver como" troca quem está olhando.
// Tem a mesma interface da classe Net (start, send, request, stop, session, pending).
import { createEngine, Refuse } from './engine.js';

const KEY = 'mesa.local.room';
const DATA_IMG = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

const rand = (n) => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % n;
};
const uid = () => Array.from({ length: 10 }, () => 'abcdefghijkmnopqrstuvwxyz23456789'[rand(33)]).join('');

export class LocalNet {
  constructor(handlers) {
    this.handlers = handlers;
    this.session = null;
    this.pending = null;
    this.room = null;
    this.viewer = null;
    this.warnedStorage = false;
    this.saveTimer = null;
    const deliver = (msg) => setTimeout(() => this.handlers.onMessage(msg), 0);
    this.deliver = deliver;
    this.engine = createEngine({
      uid,
      secret: uid,
      randomInt: (sides) => 1 + rand(sides),
      imgUrl: (v) => (typeof v === 'string' && v.length < 16e6 && DATA_IMG.test(v) ? v : null),
      modelUrl: (v) => (typeof v === 'string' && /^blob:[a-z0-9:/._%-]+$/i.test(v) ? v : null),
      save: () => this.save(),
      isOnline: () => true,
      broadcastState: (room) => deliver({ t: 'state', state: this.engine.viewFor(room, this.viewer) }),
      sendLog: (room, entry) => { if (this.engine.canSeeEntry(room, entry, this.viewer)) deliver({ t: 'log', entry }); },
      sendTok: (room, t, fromPid) => {
        if (fromPid === this.viewer) return;
        if (t.hidden && this.viewer !== room.masterId) return;
        deliver({ t: 'tok', id: t.id, x: t.x, y: t.y });
      },
      kick: (room, pid) => { if (pid === this.viewer) this.switchTo(room.masterId); },
    });
  }

  static saved() {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
  }

  save() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.writeNow(), 800);
    // recarregar ou fechar a página antes dos 0,8 s não pode perder a mesa
    if (!this.unloadHooked) {
      this.unloadHooked = true;
      const flush = () => { if (this.saveTimer) { clearTimeout(this.saveTimer); this.writeNow(); } };
      window.addEventListener('pagehide', flush);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    }
  }

  writeNow() {
    this.saveTimer = null;
    if (!this.room) return;
    try { localStorage.setItem(KEY, JSON.stringify(this.room)); }
    catch {
      if (!this.warnedStorage) {
        this.warnedStorage = true;
        this.handlers.onMessage({ t: 'error', msg: 'As imagens são grandes demais para guardar neste navegador: se recarregar, a mesa de teste recomeça.' });
      }
    }
  }

  start(first) {
    this.handlers.onStatus('online');
    if (first.t === 'resume') {
      const room = LocalNet.saved();
      if (!room) return this.deliver({ t: 'error', msg: 'A mesa de teste não está mais salva.', fatal: true });
      this.room = room;
      return this.switchTo(room.players[first.playerId] ? first.playerId : room.masterId);
    }
    if (first.t !== 'create') return this.deliver({ t: 'error', msg: 'No modo de teste só dá para criar a sua mesa.', fatal: true });
    const e = this.engine;
    const room = e.newRoom('TESTE1', first.system, first.theme);
    this.room = room;
    const master = e.newPlayer(room, first.name);
    room.masterId = master.id;
    e.addLog(room, { type: 'system', text: `${master.name} abriu a mesa como mestre.` });
    for (const n of ['Ana', 'Bruno']) {
      e.newPlayer(room, n);
      e.addLog(room, { type: 'system', text: `${n} entrou na mesa (jogador de teste).` });
    }
    this.writeNow(); // guarda já: recarregar logo depois de criar não pode perder a mesa
    this.switchTo(master.id);
  }

  // Troca quem está olhando a mesa (mestre ou um dos jogadores de teste).
  switchTo(pid) {
    const room = this.room;
    this.viewer = pid;
    const p = room.players[pid];
    this.session = { code: room.code, playerId: pid, secret: p.secret, name: p.name };
    this.deliver({
      t: 'welcome',
      session: this.session,
      state: this.engine.viewFor(room, pid),
      log: room.log.filter(e => this.engine.canSeeEntry(room, e, pid)),
    });
  }

  addTestPlayer(name) {
    const p = this.engine.newPlayer(this.room, name);
    this.engine.addLog(this.room, { type: 'system', text: `${p.name} entrou na mesa (jogador de teste).` });
    this.deliver({ t: 'state', state: this.engine.viewFor(this.room, this.viewer) });
    this.save();
    return p.id;
  }

  players() {
    return this.room ? Object.values(this.room.players) : [];
  }

  run(msg) {
    if (!this.room) return { error: 'Sem mesa' };
    if (msg.t === 'hand') return {};      // na versão de teste só há uma pessoa: não há mãos de outros
    if (msg.t === 'token.move') {
      const err = this.engine.moveToken(this.room, this.viewer, msg);
      if (err) {
        this.deliver({ t: 'error', msg: err.held ? `${err.held} está segurando essa miniatura` : err });
        this.deliver({ t: 'state', state: this.engine.viewFor(this.room, this.viewer) });
      }
      return {};
    }
    try { return { res: this.engine.act(this.room, this.viewer, msg) || {} }; }
    catch (e) {
      if (!(e instanceof Refuse)) console.error(e);
      return { error: e instanceof Refuse ? e.message : 'Erro na mesa de teste' };
    }
  }

  send(t, data = {}) {
    const r = this.run({ t, ...data });
    if (r.error) this.deliver({ t: 'error', msg: r.error });
    return true;
  }

  request(t, data = {}) {
    const r = this.run({ t, ...data });
    // a resposta chega depois do estado, como no servidor de verdade
    return new Promise((resolve, reject) => setTimeout(() => (r.error ? reject(new Error(r.error)) : resolve({ t: 'ok', ...r.res })), 0));
  }

  stop() {
    this.session = null;
    this.room = null;
    this.viewer = null;
  }

  reset() {
    this.stop();
    try { localStorage.removeItem(KEY); } catch { /* sem armazenamento */ }
  }
}
