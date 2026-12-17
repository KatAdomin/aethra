// Servidor da Mesa de RPG: entrega a página, guarda as salas e repassa tudo em tempo real.
//   node server.js        (PORT=3000 e DATA_DIR=./data por padrão)
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { rollFormula } from './public/js/dice.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const UPLOADS = path.join(DATA, 'uploads');
const DB_FILE = path.join(DATA, 'rooms.json');
const PORT = Number(process.env.PORT) || 3000;

const MAX_UPLOAD = 12 * 1024 * 1024;          // por imagem
const ROOM_QUOTA = 300 * 1024 * 1024;         // por sala
const LOG_LIMIT = 300;                        // mensagens guardadas por sala
const ROOM_TTL = 60 * 24 * 3600 * 1000;       // sala parada por 60 dias é apagada
const COLORS = ['#e6b450', '#5ab0f0', '#e06c75', '#98c379', '#c678dd', '#56b6c2', '#f08d49', '#d19a66', '#61afef', '#ff79c6'];

fs.mkdirSync(UPLOADS, { recursive: true });

// ---------- dados ----------
/** @type {Record<string, any>} */
let rooms = {};
try {
  rooms = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  console.log(`Salas carregadas: ${Object.keys(rooms).length}`);
} catch (e) {
  if (e.code !== 'ENOENT') { console.error('rooms.json ilegível, não vou sobrescrever:', e.message); process.exit(1); }
}

let saveTimer = null;
function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    const tmp = DB_FILE + '.tmp';
    try {
      await fsp.writeFile(tmp, JSON.stringify(rooms));
      await fsp.rename(tmp, DB_FILE);
    } catch (e) { console.error('Falha ao salvar:', e.message); }
  }, 1500);
}

async function cleanupRooms() {
  const now = Date.now();
  for (const code of Object.keys(rooms)) {
    if (now - rooms[code].lastActive > ROOM_TTL && !(conns.get(code)?.size)) {
      delete rooms[code];
      await fsp.rm(path.join(UPLOADS, code), { recursive: true, force: true }).catch(() => {});
      console.log(`Sala ${code} apagada por inatividade`);
    }
  }
  save();
}

// ---------- utilidades ----------
const uid = () => crypto.randomBytes(6).toString('base64url');
const secret = () => crypto.randomBytes(18).toString('base64url');
const str = (v, max = 200) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, max).trim();
const num = (v, def = 0, min = -1e9, max = 1e9) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : def;
};
const arr = (v) => (Array.isArray(v) ? v : []);
const IMG_RE = /^\/uploads\/[A-Z0-9]{6}\/[A-Za-z0-9_-]+\.(png|jpg|webp|gif)$/;
const imgUrl = (v, code) => (typeof v === 'string' && IMG_RE.test(v) && v.startsWith(`/uploads/${code}/`) ? v : null);

function newCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do { c = Array.from(crypto.randomBytes(6), b => abc[b % abc.length]).join(''); } while (rooms[c]);
  return c;
}

// ---------- conexões ----------
/** @type {Map<string, Set<import('ws').WebSocket>>} */
const conns = new Map();

function send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
function isOnline(code, pid) {
  for (const ws of conns.get(code) || []) if (ws.pid === pid) return true;
  return false;
}

// O que cada pessoa enxerga: o mestre vê tudo; jogadores veem as próprias fichas,
// fichas públicas, tokens visíveis e só o mapa ativo.
function viewFor(room, pid) {
  const isM = pid === room.masterId;
  const sheets = Object.values(room.sheets).filter(s => isM || s.ownerId === pid || s.public);
  const tokens = Object.values(room.tokens)
    .filter(t => (isM || !t.hidden) && (isM || t.sceneId === room.activeSceneId))
    .map(t => {
      const s = t.sheetId ? room.sheets[t.sheetId] : null;
      return {
        ...t,
        name: s ? s.name : t.name,
        image: (s && s.portrait) || t.image,
        ownerId: s ? s.ownerId : null,
        movable: isM || !!(s && s.ownerId === pid && s.tokenMovable),
      };
    });
  const scenes = Object.values(room.scenes).filter(sc => isM || sc.id === room.activeSceneId);
  return {
    code: room.code,
    masterId: room.masterId,
    system: room.system,
    you: pid,
    players: Object.values(room.players).map(p => ({ id: p.id, name: p.name, color: p.color, online: isOnline(room.code, p.id) })),
    sheets,
    scenes,
    tokens,
    activeSceneId: room.activeSceneId,
    templates: isM ? room.templates : [],
  };
}

function canSeeEntry(room, e, pid) {
  return !e.private || pid === room.masterId || e.from === pid || e.to === pid;
}

function broadcastState(room) {
  for (const ws of conns.get(room.code) || []) send(ws, { t: 'state', state: viewFor(room, ws.pid) });
}

function addLog(room, entry) {
  entry.id = uid();
  entry.time = Date.now();
  room.log.push(entry);
  if (room.log.length > LOG_LIMIT) room.log.splice(0, room.log.length - LOG_LIMIT);
  for (const ws of conns.get(room.code) || []) if (canSeeEntry(room, entry, ws.pid)) send(ws, { t: 'log', entry });
  save();
}

function attach(ws, room, pid) {
  ws.code = room.code;
  ws.pid = pid;
  if (!conns.has(room.code)) conns.set(room.code, new Set());
  conns.get(room.code).add(ws);
  room.lastActive = Date.now();
  const p = room.players[pid];
  send(ws, {
    t: 'welcome',
    session: { code: room.code, playerId: pid, secret: p.secret, name: p.name },
    state: viewFor(room, pid),
    log: room.log.filter(e => canSeeEntry(room, e, pid)),
  });
  broadcastState(room);
}

function newPlayer(room, name) {
  const used = new Set(Object.values(room.players).map(p => p.color));
  const p = {
    id: uid(),
    name: str(name, 32) || 'Aventureiro',
    secret: secret(),
    color: COLORS.find(c => !used.has(c)) || COLORS[Object.keys(room.players).length % COLORS.length],
  };
  room.players[p.id] = p;
  return p;
}

// ---------- limpeza do que chega ----------
const FIELD_TYPES = new Set(['text', 'number', 'textarea', 'resource', 'check']);

function cleanField(f) {
  const type = FIELD_TYPES.has(f?.type) ? f.type : 'text';
  const out = { id: str(f?.id, 24) || uid(), label: str(f?.label, 80), type };
  if (type === 'number') { out.value = num(f.value); out.roll = str(f.roll, 120); }
  else if (type === 'resource') { out.value = num(f.value); out.max = num(f.max, 10); }
  else if (type === 'check') out.value = !!f.value;
  else out.value = str(f?.value, type === 'textarea' ? 8000 : 300);
  return out;
}

function cleanSheet(room, s, old) {
  return {
    id: old ? old.id : uid(),
    name: str(s.name, 80) || 'Ficha',
    system: str(s.system, 60),
    ownerId: room.players[s.ownerId] ? s.ownerId : null,
    portrait: imgUrl(s.portrait, room.code),
    playerCanEdit: !!s.playerCanEdit,
    tokenMovable: !!s.tokenMovable,
    public: !!s.public,
    sections: arr(s.sections).slice(0, 40).map(sec => ({
      id: str(sec?.id, 24) || uid(),
      title: str(sec?.title, 80),
      fields: arr(sec?.fields).slice(0, 100).map(cleanField),
    })),
    updated: Date.now(),
  };
}

// Jogador dono da ficha: pode trocar a imagem e, se o mestre deixar, o nome e os valores
// dos campos que já existem. A estrutura (campos, fórmulas, permissões) é só do mestre.
function mergeOwnerEdit(room, old, s) {
  const next = structuredClone(old);
  if (s.portrait !== undefined) next.portrait = imgUrl(s.portrait, room.code);
  if (old.playerCanEdit) {
    if (s.name !== undefined) next.name = str(s.name, 80) || old.name;
    const incoming = new Map();
    for (const sec of arr(s.sections)) for (const f of arr(sec?.fields)) if (f && f.id) incoming.set(f.id, f);
    for (const sec of next.sections) {
      sec.fields = sec.fields.map(f => {
        const inc = incoming.get(f.id);
        if (!inc) return f;
        const c = cleanField({ ...f, value: inc.value, max: inc.max });
        return { ...f, value: c.value, ...(f.type === 'resource' ? { max: c.max } : {}) };
      });
    }
  }
  next.updated = Date.now();
  return next;
}

function cleanTemplate(t) {
  return {
    id: str(t?.id, 24) || uid(),
    name: str(t?.name, 60) || 'Modelo',
    sections: arr(t?.sections).slice(0, 40).map(sec => ({
      title: str(sec?.title, 80),
      fields: arr(sec?.fields).slice(0, 100).map(f => { const c = cleanField(f); delete c.id; return c; }),
    })),
  };
}

// ---------- ações ----------
class Refuse extends Error {}
const need = (cond, msg) => { if (!cond) throw new Refuse(msg); };

const actions = {
  chat(room, pid, m) {
    const text = str(m.text, 2000);
    if (!text) return;
    const to = m.to && room.players[m.to] && m.to !== pid ? m.to : null;
    addLog(room, { type: 'chat', from: pid, name: room.players[pid].name, color: room.players[pid].color, text, private: !!to, to });
  },

  roll(room, pid, m) {
    let r;
    try { r = rollFormula(str(m.formula, 200), (sides) => crypto.randomInt(1, sides + 1)); }
    catch (e) { throw new Refuse(e.message); }
    addLog(room, {
      type: 'roll', from: pid, name: room.players[pid].name, color: room.players[pid].color,
      label: str(m.label, 100), formula: r.formula, total: r.total, detail: r.detail, dice: r.dice,
      outcome: r.outcome, private: !!m.hidden, to: null,
    });
  },

  'sheet.create'(room, pid, m, isM) {
    need(isM, 'Só o mestre cria fichas');
    need(Object.keys(room.sheets).length < 300, 'Limite de fichas atingido');
    const s = cleanSheet(room, m.sheet || {}, null);
    room.sheets[s.id] = s;
    return { created: s.id };
  },

  'sheet.update'(room, pid, m, isM) {
    const old = room.sheets[m.sheet?.id];
    need(old, 'Ficha não encontrada');
    if (isM) room.sheets[old.id] = cleanSheet(room, m.sheet, old);
    else {
      need(old.ownerId === pid, 'Essa ficha não é sua');
      room.sheets[old.id] = mergeOwnerEdit(room, old, m.sheet);
    }
  },

  'sheet.delete'(room, pid, m, isM) {
    need(isM, 'Só o mestre apaga fichas');
    delete room.sheets[m.id];
    for (const t of Object.values(room.tokens)) if (t.sheetId === m.id) delete room.tokens[t.id];
  },

  'template.save'(room, pid, m, isM) {
    need(isM, 'Só o mestre salva modelos');
    const t = cleanTemplate(m.template);
    room.templates = room.templates.filter(x => x.id !== t.id);
    room.templates.push(t);
    if (room.templates.length > 40) room.templates.shift();
  },

  'template.delete'(room, pid, m, isM) {
    need(isM, 'Só o mestre apaga modelos');
    room.templates = room.templates.filter(x => x.id !== m.id);
  },

  'scene.create'(room, pid, m, isM) {
    need(isM, 'Só o mestre envia mapas');
    need(Object.keys(room.scenes).length < 60, 'Limite de mapas atingido');
    const image = imgUrl(m.image, room.code);
    need(image, 'Imagem inválida');
    const sc = {
      id: uid(), name: str(m.name, 80) || 'Mapa', image,
      width: num(m.width, 1000, 1, 20000), height: num(m.height, 1000, 1, 20000),
      gridSize: 70, showGrid: true, snap: true, gridColor: 'rgba(0,0,0,0.35)',
    };
    room.scenes[sc.id] = sc;
    if (!room.activeSceneId) room.activeSceneId = sc.id;
  },

  'scene.update'(room, pid, m, isM) {
    need(isM, 'Só o mestre muda mapas');
    const sc = room.scenes[m.id];
    need(sc, 'Mapa não encontrado');
    const p = m.patch || {};
    if (p.name !== undefined) sc.name = str(p.name, 80) || sc.name;
    if (p.gridSize !== undefined) sc.gridSize = num(p.gridSize, 70, 8, 600);
    if (p.showGrid !== undefined) sc.showGrid = !!p.showGrid;
    if (p.snap !== undefined) sc.snap = !!p.snap;
    if (p.gridColor !== undefined && /^rgba?\([\d.,\s]+\)$|^#[0-9a-f]{3,8}$/i.test(p.gridColor)) sc.gridColor = p.gridColor;
  },

  'scene.activate'(room, pid, m, isM) {
    need(isM, 'Só o mestre troca o mapa');
    need(m.id === null || room.scenes[m.id], 'Mapa não encontrado');
    room.activeSceneId = m.id;
  },

  'scene.delete'(room, pid, m, isM) {
    need(isM, 'Só o mestre apaga mapas');
    delete room.scenes[m.id];
    for (const t of Object.values(room.tokens)) if (t.sceneId === m.id) delete room.tokens[t.id];
    if (room.activeSceneId === m.id) room.activeSceneId = null;
  },

  'token.add'(room, pid, m, isM) {
    const sc = room.scenes[m.sceneId];
    need(sc, 'Mapa não encontrado');
    const sheet = m.sheetId ? room.sheets[m.sheetId] : null;
    if (!isM) {
      // Jogador só coloca o próprio personagem, no mapa ativo, se o mestre deixou mover.
      need(sheet && sheet.ownerId === pid && sheet.tokenMovable && sc.id === room.activeSceneId, 'Peça ao mestre para colocar seu token');
      need(!Object.values(room.tokens).some(t => t.sheetId === sheet.id && t.sceneId === sc.id), 'Seu token já está no mapa');
    }
    need(sheet || imgUrl(m.image, room.code) || str(m.name), 'Token sem imagem');
    need(Object.keys(room.tokens).length < 1000, 'Limite de tokens atingido');
    const t = {
      id: uid(), sceneId: sc.id, sheetId: sheet ? sheet.id : null,
      name: str(m.name, 60), image: imgUrl(m.image, room.code),
      x: num(m.x, sc.width / 2, 0, sc.width), y: num(m.y, sc.height / 2, 0, sc.height),
      size: num(m.size, 1, 0.25, 12), hidden: isM ? !!m.hidden : false,
    };
    room.tokens[t.id] = t;
  },

  'token.update'(room, pid, m, isM) {
    need(isM, 'Só o mestre muda tokens');
    const t = room.tokens[m.id];
    need(t, 'Token não encontrado');
    const p = m.patch || {};
    if (p.size !== undefined) t.size = num(p.size, 1, 0.25, 12);
    if (p.hidden !== undefined) t.hidden = !!p.hidden;
    if (p.name !== undefined) t.name = str(p.name, 60);
    if (p.image !== undefined) t.image = imgUrl(p.image, room.code);
  },

  'token.remove'(room, pid, m, isM) {
    const t = room.tokens[m.id];
    if (!t) return;
    const s = t.sheetId ? room.sheets[t.sheetId] : null;
    need(isM || (s && s.ownerId === pid && s.tokenMovable), 'Só o mestre tira tokens do mapa');
    delete room.tokens[m.id];
  },

  'player.kick'(room, pid, m, isM) {
    need(isM, 'Só o mestre remove jogadores');
    need(m.id !== room.masterId && room.players[m.id], 'Jogador não encontrado');
    delete room.players[m.id];
    for (const s of Object.values(room.sheets)) if (s.ownerId === m.id) s.ownerId = null;
    for (const ws of conns.get(room.code) || []) {
      if (ws.pid === m.id) { send(ws, { t: 'kicked' }); ws.close(); }
    }
  },
};

// Movimento de token: rápido e frequente, então vai direto para os outros sem reenviar o estado inteiro.
function moveToken(room, pid, m, isM, ws) {
  const t = room.tokens[m.id];
  if (!t) return;
  const s = t.sheetId ? room.sheets[t.sheetId] : null;
  if (!(isM || (s && s.ownerId === pid && s.tokenMovable && t.sceneId === room.activeSceneId))) {
    send(ws, { t: 'error', msg: 'O mestre não liberou mover esse token' });
    broadcastState(room);
    return;
  }
  const sc = room.scenes[t.sceneId];
  t.x = num(m.x, t.x, 0, sc ? sc.width : 20000);
  t.y = num(m.y, t.y, 0, sc ? sc.height : 20000);
  for (const other of conns.get(room.code) || []) {
    if (other === ws) continue;
    if (t.hidden && other.pid !== room.masterId) continue;
    send(other, { t: 'tok', id: t.id, x: t.x, y: t.y });
  }
  if (m.final) save();
}

function handle(ws, raw) {
  let m;
  try { m = JSON.parse(raw); } catch { return; }
  if (!m || typeof m.t !== 'string') return;

  // limite simples de mensagens por conexão
  const now = Date.now();
  if (now - (ws.windowStart || 0) > 1000) { ws.windowStart = now; ws.count = 0; }
  if (++ws.count > 80) return;

  if (!ws.code) {
    if (m.t === 'create') {
      const code = newCode();
      const room = {
        code, created: now, lastActive: now, masterId: null,
        system: str(m.system, 30) || 'generico',
        players: {}, sheets: {}, scenes: {}, tokens: {}, activeSceneId: null, log: [], templates: [], uploadBytes: 0,
      };
      rooms[code] = room;
      const p = newPlayer(room, m.name);
      room.masterId = p.id;
      attach(ws, room, p.id);
      addLog(room, { type: 'system', text: `${p.name} abriu a mesa como mestre.` });
      return;
    }
    if (m.t === 'join') {
      const room = rooms[str(m.code, 10).toUpperCase()];
      if (!room) return send(ws, { t: 'error', msg: 'Sala não encontrada. Confira o código.', fatal: true });
      if (Object.keys(room.players).length >= 30) return send(ws, { t: 'error', msg: 'A sala está cheia', fatal: true });
      const p = newPlayer(room, m.name);
      attach(ws, room, p.id);
      addLog(room, { type: 'system', text: `${p.name} entrou na mesa.` });
      save();
      return;
    }
    if (m.t === 'resume') {
      const room = rooms[str(m.code, 10).toUpperCase()];
      const p = room && room.players[m.playerId];
      if (!p || typeof m.secret !== 'string' || m.secret.length !== p.secret.length ||
          !crypto.timingSafeEqual(Buffer.from(m.secret), Buffer.from(p.secret))) {
        return send(ws, { t: 'error', msg: 'Não foi possível voltar a essa sala', fatal: true, forget: true });
      }
      attach(ws, room, p.id);
      return;
    }
    return;
  }

  const room = rooms[ws.code];
  if (!room || !room.players[ws.pid]) { ws.close(); return; }
  const isM = ws.pid === room.masterId;
  room.lastActive = now;

  if (m.t === 'token.move') return moveToken(room, ws.pid, m, isM, ws);
  if (m.t === 'ping') return;

  const fn = actions[m.t];
  if (!fn) return;
  try {
    const res = fn(room, ws.pid, m, isM);
    if (m.t !== 'chat' && m.t !== 'roll') { broadcastState(room); save(); }
    if (m.req) send(ws, { t: 'ok', req: m.req, ...(res || {}) });
  } catch (e) {
    if (!(e instanceof Refuse)) console.error(e);
    send(ws, { t: 'error', msg: e instanceof Refuse ? e.message : 'Erro no servidor', req: m.req });
  }
}

// ---------- HTTP ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.json': 'application/json',
};

function sniffImage(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.toString('ascii', 0, 4) === 'GIF8') return 'gif';
  return null;
}

async function handleUpload(req, res) {
  const code = str(req.headers['x-room'], 10).toUpperCase();
  const room = rooms[code];
  const p = room && room.players[str(req.headers['x-player'], 40)];
  const sec = str(req.headers['x-secret'], 100);
  if (!p || sec.length !== p.secret.length || !crypto.timingSafeEqual(Buffer.from(sec), Buffer.from(p.secret))) {
    return json(res, 403, { error: 'Sem permissão' });
  }
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_UPLOAD) { req.destroy(); return json(res, 413, { error: 'Imagem grande demais (máx. 12 MB)' }); }
    chunks.push(c);
  }
  const buf = Buffer.concat(chunks);
  const ext = sniffImage(buf);
  if (!ext) return json(res, 415, { error: 'Envie uma imagem PNG, JPG, WEBP ou GIF' });
  if ((room.uploadBytes || 0) + buf.length > ROOM_QUOTA) return json(res, 507, { error: 'A sala atingiu o limite de imagens' });
  const dir = path.join(UPLOADS, code);
  await fsp.mkdir(dir, { recursive: true });
  const name = `${uid()}.${ext}`;
  await fsp.writeFile(path.join(dir, name), buf);
  room.uploadBytes = (room.uploadBytes || 0) + buf.length;
  room.lastActive = Date.now();
  save();
  json(res, 200, { url: `/uploads/${code}/${name}` });
}

function json(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

async function serveFile(res, file, cache) {
  try {
    const st = await fsp.stat(file);
    if (!st.isFile()) throw new Error('not file');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Não encontrado');
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);
    if (p === '/health') return json(res, 200, { ok: true });
    if (p === '/api/upload' && req.method === 'POST') return await handleUpload(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (p.startsWith('/uploads/')) {
      if (!IMG_RE.test(p)) { res.writeHead(404); return res.end(); }
      return serveFile(res, path.join(DATA, p), 'public, max-age=31536000, immutable');
    }
    const rel = p === '/' ? 'index.html' : p.slice(1);
    const file = path.resolve(PUBLIC, rel);
    if (!file.startsWith(PUBLIC + path.sep) || rel.split('/').some(seg => seg.startsWith('.'))) {
      res.writeHead(404); return res.end();
    }
    return serveFile(res, file, 'no-cache');
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 512 * 1024 });
wss.on('connection', (ws) => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (data) => handle(ws, data.toString()));
  ws.on('close', () => {
    if (!ws.code) return;
    const set = conns.get(ws.code);
    set?.delete(ws);
    if (set && !set.size) conns.delete(ws.code);
    const room = rooms[ws.code];
    if (room) broadcastState(room);
  });
});

// Mantém as conexões vivas atrás de proxies (Render, Square Cloud) e derruba as mortas.
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 30000);
setInterval(cleanupRooms, 6 * 3600 * 1000);
cleanupRooms();

server.listen(PORT, () => console.log(`Mesa de RPG em http://localhost:${PORT}`));

// Salva antes de desligar.
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    try { fs.writeFileSync(DB_FILE, JSON.stringify(rooms)); } catch (e) { console.error(e.message); }
    process.exit(0);
  });
}
