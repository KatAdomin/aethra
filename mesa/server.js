// Servidor da Mesa de RPG: entrega a página, guarda as salas e repassa tudo em tempo real.
//   node server.js        (PORT=3000 e DATA_DIR=./data por padrão)
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { mapAiEnabled, detectMapObjects } from './mapai.js';
import { describeCharacter } from './miniai.js';
import { createEngine, Refuse, str } from './public/js/engine.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const UPLOADS = path.join(DATA, 'uploads');
const DB_FILE = path.join(DATA, 'rooms.json');
const PORT = Number(process.env.PORT) || 3000;

const MAX_UPLOAD = 12 * 1024 * 1024;          // por imagem
const MAX_MODEL = 40 * 1024 * 1024;           // por modelo 3D (.glb)
const ROOM_QUOTA = 300 * 1024 * 1024;         // por sala
const ROOM_TTL = 60 * 24 * 3600 * 1000;       // sala parada por 60 dias é apagada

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
const IMG_RE = /^\/uploads\/[A-Z0-9]{6}\/[A-Za-z0-9_-]+\.(png|jpg|webp|gif)$/;
const MODEL_RE = /^\/uploads\/[A-Z0-9]{6}\/[A-Za-z0-9_-]+\.glb$/;
const modelUrl = (v, code) => (typeof v === 'string' && MODEL_RE.test(v) && v.startsWith(`/uploads/${code}/`) ? v : null);
const imgUrl = (v, code) => (typeof v === 'string' && IMG_RE.test(v) && v.startsWith(`/uploads/${code}/`) ? v : null);
const safeEqual = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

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
const peers = (code) => conns.get(code) || [];

const engine = createEngine({
  uid,
  secret: () => crypto.randomBytes(18).toString('base64url'),
  randomInt: (sides) => crypto.randomInt(1, sides + 1),
  imgUrl,
  modelUrl,
  save,
  mapAiEnabled,
  isOnline(code, pid) {
    for (const ws of peers(code)) if (ws.pid === pid) return true;
    return false;
  },
  broadcastState(room) {
    for (const ws of peers(room.code)) send(ws, { t: 'state', state: engine.viewFor(room, ws.pid) });
  },
  sendLog(room, entry) {
    for (const ws of peers(room.code)) if (engine.canSeeEntry(room, entry, ws.pid)) send(ws, { t: 'log', entry });
  },
  sendTok(room, t, fromPid) {
    for (const ws of peers(room.code)) {
      if (ws.pid === fromPid) continue;
      if (t.hidden && ws.pid !== room.masterId) continue;
      send(ws, { t: 'tok', id: t.id, x: t.x, y: t.y });
    }
  },
  kick(room, pid) {
    for (const ws of peers(room.code)) if (ws.pid === pid) { send(ws, { t: 'kicked' }); ws.close(); }
  },
});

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
    state: engine.viewFor(room, pid),
    log: room.log.filter(e => engine.canSeeEntry(room, e, pid)),
  });
  for (const other of peers(room.code)) if (other !== ws) send(other, { t: 'state', state: engine.viewFor(room, other.pid) });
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
      const room = engine.newRoom(newCode(), m.system, m.theme);
      rooms[room.code] = room;
      const p = engine.newPlayer(room, m.name);
      room.masterId = p.id;
      attach(ws, room, p.id);
      engine.addLog(room, { type: 'system', text: `${p.name} abriu a mesa como mestre.` });
      return;
    }
    if (m.t === 'join') {
      const room = rooms[str(m.code, 10).toUpperCase()];
      if (!room) return send(ws, { t: 'error', msg: 'Sala não encontrada. Confira o código.', fatal: true });
      if (Object.keys(room.players).length >= 30) return send(ws, { t: 'error', msg: 'A sala está cheia', fatal: true });
      const p = engine.newPlayer(room, m.name);
      attach(ws, room, p.id);
      engine.addLog(room, { type: 'system', text: `${p.name} entrou na mesa.` });
      return;
    }
    if (m.t === 'resume') {
      const room = rooms[str(m.code, 10).toUpperCase()];
      const p = room && room.players[m.playerId];
      if (!p || !safeEqual(m.secret, p.secret)) {
        return send(ws, { t: 'error', msg: 'Não foi possível voltar a essa sala', fatal: true, forget: true });
      }
      attach(ws, room, p.id);
    }
    return;
  }

  const room = rooms[ws.code];
  if (!room || !room.players[ws.pid]) { ws.close(); return; }
  room.lastActive = now;

  if (m.t === 'ping') return send(ws, { t: 'pong' });

  if (m.t === 'token.move') {
    const err = engine.moveToken(room, ws.pid, m);
    if (err?.held) {      // outra pessoa está segurando: avisa só ao soltar, para não encher de mensagens
      if (m.final) { send(ws, { t: 'error', msg: `${err.held} está segurando essa miniatura` }); send(ws, { t: 'state', state: engine.viewFor(room, ws.pid) }); }
      return;
    }
    if (err) { send(ws, { t: 'error', msg: err }); send(ws, { t: 'state', state: engine.viewFor(room, ws.pid) }); }
    return;
  }
  // Mão na mesa 3D: só repassa para os outros da sala (não é salva nem vai para o histórico).
  if (m.t === 'hand') {
    if (!m.off && now - (ws.lastHand || 0) < 45) return;
    ws.lastHand = now;
    const n = (v) => (Number.isFinite(v) ? Math.max(-300, Math.min(300, Math.round(v * 100) / 100)) : 0);
    const out = m.off ? { t: 'hand', id: ws.pid, off: true }
      : { t: 'hand', id: ws.pid, x: n(m.x), z: n(m.z), s: typeof m.s === 'string' ? m.s.slice(0, 40) : null,
          g: typeof m.g === 'string' && room.tokens[m.g] && !room.tokens[m.g].hidden ? m.g : null, k: m.k ? 1 : 0 };
    for (const other of peers(room.code)) if (other !== ws) send(other, out);
    return;
  }
  if (m.t === 'map.ai') { mapAi(ws, room, m); return; }
      if (m.t === 'mini.ai') { miniAi(ws, room, m); return; }
  try {
    const res = engine.act(room, ws.pid, m);
    if (res !== undefined && m.req) send(ws, { t: 'ok', req: m.req, ...res });
  } catch (e) {
    if (!(e instanceof Refuse)) console.error(e);
    send(ws, { t: 'error', msg: e instanceof Refuse ? e.message : 'Erro no servidor', req: m.req });
  }
}

// ---------- IA que lê o mapa para o 3D ----------
const MAP_AI_PER_DAY = 30;            // por sala, para não estourar a cota grátis
const mapBusy = new Set();
async function mapAi(ws, room, m) {
  const reply = (o) => send(ws, o.error ? { t: 'error', msg: o.error, req: m.req } : { t: 'ok', req: m.req, ...o });
  if (ws.pid !== room.masterId) return reply({ error: 'Só o mestre usa a IA do mapa' });
  if (!mapAiEnabled()) return reply({ error: 'A IA do mapa não está ligada neste servidor (falta GEMINI_API_KEY no painel).' });
  const id = str(m.id, 40);
  const sc = Object.prototype.hasOwnProperty.call(room.scenes, id) ? room.scenes[id] : null;
  if (!sc || !sc.image || !IMG_RE.test(sc.image)) return reply({ error: 'Mapa não encontrado' });
  const key = room.code + ':' + sc.id;
  if (mapBusy.has(key)) return reply({ error: 'A IA já está olhando esse mapa' });
  const day = new Date().toISOString().slice(0, 10);
  if (room.mapAiDay?.d !== day) room.mapAiDay = { d: day, n: 0 };
  if (room.mapAiDay.n >= MAP_AI_PER_DAY) return reply({ error: `Esta sala já usou a IA do mapa ${MAP_AI_PER_DAY} vezes hoje. Tente amanhã.` });
  room.mapAiDay.n++;
  mapBusy.add(key);
  const img = sc.image;
  try {
    // o que o mestre marcou fica; as caixas "❓ o que é isto?" dizem onde a IA deve olhar
    const before = sc.layout?.objects || [];
    const regions = before.filter(o => o.k === 'descobrir').map(o => o.b);
    const mine = before.filter(o => o.m && o.k !== 'descobrir');
    const found = await detectMapObjects(path.join(DATA, img), path.extname(img).slice(1).toLowerCase(), { regions, hints: mine });
    if (!rooms[room.code] || room.scenes[sc.id] !== sc || sc.image !== img) return reply({ error: 'O mapa mudou enquanto a IA olhava' });
    const now = sc.layout?.objects || [];
    // só com "o que é isto?": troca essas caixas pelo que a IA achou e mantém todo o resto
    // sem elas: refaz o que a IA tinha achado antes e mantém o que o mestre marcou
    const keep = regions.length ? now.filter(o => o.k !== 'descobrir') : now.filter(o => o.m && o.k !== 'descobrir');
    const objects = [...keep, ...found].slice(0, 400);
    engine.act(room, room.masterId, { t: 'scene.layout', id: sc.id, layout: { objects, ai: true, at: Date.now() } });
    engine.addLog(room, { type: 'system', text: regions.length
      ? `🤖 A IA olhou as ${regions.length} área(s) marcadas no mapa "${sc.name}" e achou ${found.length} coisa(s).`
      : `🤖 A IA reconheceu ${found.length} coisas no mapa "${sc.name}" para o 3D${keep.length ? ` (as ${keep.length} marcações do mestre ficaram)` : ''}.` });
    reply({ n: found.length, regions: regions.length });
  } catch (e) {
    room.mapAiDay.n--;
    if (!(e instanceof Error)) console.error(e);
    reply({ error: e.message || 'A IA do mapa falhou' });
  } finally { mapBusy.delete(key); }
}

// IA que lê a foto da ficha para o boneco 3D (mesma chave da IA do mapa). Só devolve a descrição:
// o navegador junta com as cores da foto e manda pela ação mini.set, que confere tudo.
const MINI_AI_PER_DAY = 60;
const miniBusy = new Set();
async function miniAi(ws, room, m) {
  const reply = (o) => send(ws, o.error ? { t: 'error', msg: o.error, req: m.req } : { t: 'ok', req: m.req, ...o });
  if (!mapAiEnabled()) return reply({ error: 'A IA não está ligada neste servidor (falta GEMINI_API_KEY no painel).' });
  const id = str(m.sheetId, 40);
  const s = Object.prototype.hasOwnProperty.call(room.sheets, id) ? room.sheets[id] : null;
  if (!s) return reply({ error: 'Ficha não encontrada' });
  if (ws.pid !== room.masterId && s.ownerId !== ws.pid) return reply({ error: 'Essa ficha não é sua' });
  if (!s.portrait || !IMG_RE.test(s.portrait)) return reply({ error: 'Coloque uma imagem na ficha primeiro' });
  const key = room.code + ':' + id;
  if (miniBusy.has(key)) return reply({ error: 'A IA já está olhando essa foto' });
  const day = new Date().toISOString().slice(0, 10);
  if (room.miniAiDay?.d !== day) room.miniAiDay = { d: day, n: 0 };
  if (room.miniAiDay.n >= MINI_AI_PER_DAY) return reply({ error: `Esta sala já usou a IA dos bonecos ${MINI_AI_PER_DAY} vezes hoje. Tente amanhã.` });
  room.miniAiDay.n++;
  miniBusy.add(key);
  try {
    const ai = await describeCharacter(path.join(DATA, s.portrait), path.extname(s.portrait).slice(1).toLowerCase());
    reply({ ai, src: s.portrait });
  } catch (e) {
    room.miniAiDay.n--;
    if (!(e instanceof Error)) console.error(e);
    reply({ error: e.message || 'A IA falhou' });
  } finally { miniBusy.delete(key); }
}

// ---------- HTTP ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.glb': 'model/gltf-binary', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
};

function sniffImage(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.toString('ascii', 0, 4) === 'GIF8') return 'gif';
  if (buf.toString('ascii', 0, 4) === 'glTF') return 'glb';
  return null;
}

// Confere um modelo .glb: versão 2, tamanho certo e sem compressão que o navegador não sabe abrir
function checkGlb(buf) {
  if (buf.length < 20 || buf.readUInt32LE(4) !== 2) return 'Esse arquivo .glb não é glTF 2.0';
  if (buf.readUInt32LE(8) > buf.length) return 'O arquivo .glb está cortado';
  const len = buf.readUInt32LE(12);
  if (buf.toString('ascii', 16, 20) !== 'JSON' || 20 + len > buf.length) return 'O arquivo .glb está estragado';
  let j;
  try { j = JSON.parse(buf.toString('utf8', 20, 20 + len)); } catch { return 'O arquivo .glb está estragado'; }
  const req = Array.isArray(j.extensionsRequired) ? j.extensionsRequired : [];
  if (req.some(e => /draco|meshopt|basisu|ktx/i.test(String(e)))) return 'Esse modelo está comprimido (Draco/Meshopt/KTX). Exporte de novo sem compressão.';
  return null;
}

async function handleUpload(req, res) {
  const code = str(req.headers['x-room'], 10).toUpperCase();
  const room = rooms[code];
  const p = room && room.players[str(req.headers['x-player'], 40)];
  const sec = str(req.headers['x-secret'], 100);
  if (!p || !safeEqual(sec, p.secret)) {
    return json(res, 403, { error: 'Sem permissão' });
  }
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_MODEL) { req.destroy(); return json(res, 413, { error: 'Arquivo grande demais (máx. 40 MB para modelo 3D, 12 MB para imagem)' }); }
    chunks.push(c);
  }
  const buf = Buffer.concat(chunks);
  const ext = sniffImage(buf);
  if (!ext) return json(res, 415, { error: 'Envie uma imagem PNG, JPG, WEBP ou GIF, ou um modelo 3D .glb' });
  if (ext !== 'glb' && buf.length > MAX_UPLOAD) return json(res, 413, { error: 'Imagem grande demais (máx. 12 MB)' });
  if (ext === 'glb') {
    if (p.id !== room.masterId) return json(res, 403, { error: 'Só o mestre envia mapas 3D' });
    const bad = checkGlb(buf);
    if (bad) return json(res, 415, { error: bad });
  }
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

// Versão do site: muda sempre que algum arquivo de public/ muda. Os arquivos são servidos em /v/<versão>/...,
// então o navegador e o Cloudflare nunca misturam a página nova com código antigo guardado em cache.
function hashDir(dir, h = crypto.createHash('sha1')) {
  for (const name of fs.readdirSync(dir).sort()) {
    const f = path.join(dir, name);
    if (fs.statSync(f).isDirectory()) hashDir(f, h);
    else h.update(name).update(fs.readFileSync(f));
  }
  return h;
}
const BUILD = hashDir(PUBLIC).digest('hex').slice(0, 10);
const INDEX_HTML = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8')
  .replace('href="style.css"', `href="/v/${BUILD}/style.css"`)
  .replace('src="js/app.js"', `src="/v/${BUILD}/js/app.js"`);
if (!INDEX_HTML.includes(`/v/${BUILD}/js/app.js`)) throw new Error('index.html sem js/app.js para versionar');

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);
    if (p === '/health') return json(res, 200, { ok: true, versao: BUILD });
    if (p === '/api/upload' && req.method === 'POST') return await handleUpload(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (p.startsWith('/uploads/')) {
      if (!IMG_RE.test(p) && !MODEL_RE.test(p)) { res.writeHead(404); return res.end(); }
      return serveFile(res, path.join(DATA, p), 'public, max-age=31536000, immutable');
    }
    if (p === '/' || p === '/index.html') {
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(req.method === 'HEAD' ? undefined : INDEX_HTML);
    }
    // /v/<versão>/js/app.js -> public/js/app.js. Da versão atual: guarda por 1 ano. De outra: sem cache.
    const vm = /^\/v\/([0-9a-f]{10})(\/.*)$/.exec(p);
    const rel = (vm ? vm[2] : p).slice(1);
    const file = path.resolve(PUBLIC, rel);
    if (!file.startsWith(PUBLIC + path.sep) || rel.split('/').some(seg => seg.startsWith('.'))) {
      res.writeHead(404); return res.end();
    }
    return serveFile(res, file, vm && vm[1] === BUILD ? 'public, max-age=31536000, immutable' : 'no-cache');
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
    if (room) for (const other of peers(room.code)) send(other, { t: 'state', state: engine.viewFor(room, other.pid) });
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
