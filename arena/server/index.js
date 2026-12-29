// Servidor do Kaisen X: entrega o jogo (HTTP) e roda as partidas (WebSocket) no mesmo endereço.
//   npm start            -> porta da variável PORT; sem ela, 80, ou 8090 se a 80 não puder ser usada
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url'; import { WebSocketServer } from 'ws';
import { Lobby } from './lobby.js'; import { builder, mark, modules, page } from './page.js'; import { Assets } from './assets.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = process.env.PORT || 80, HOST = '0.0.0.0';                 // a hospedagem define PORT e só alcança 0.0.0.0
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const PUBLIC = ['client', 'shared'];                                  // só estas pastas saem pela rede
const packed = new Map(), HOME = path.join(ROOT, 'client', 'index.html'), PRELOAD = modules(ROOT, 'client/src/main.js'), build = builder(ROOT), assets = new Assets(ROOT);
const none = res => { res.writeHead(404, { 'cache-control': 'no-store' }); res.end('não encontrado'); };   // no-store: ninguém no caminho guarda a falta de um arquivo
const brotli = (d, ok) => zlib.brotliCompress(d, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }, ok);
/** Modelos, imagens e a biblioteca 3D quase nunca mudam: valem uma hora sem perguntar e depois são conferidos por trás. O código é sempre conferido.
 * Isso vale para o endereço simples. O jogo usa os endereços com versão (ver page.js), que nunca mudam de conteúdo e podem ser guardados para sempre. */
const SLOW = /^client\/(assets|lib)\//, KEEP = 'public, max-age=3600, stale-while-revalidate=604800', FOREVER = 'public, max-age=31536000, immutable';

const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (p === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: true, ...lobby.stats() })); }
  const ver = /^\/([va])-([0-9a-f]{12})(?=\/)/.exec(p); if (ver) p = p.slice(ver[0].length);   // endereço com versão: /v- para o código, /a- para modelos e imagens
  if (p === '/') { res.writeHead(302, { location: '/client/' }); return res.end(); }
  if (/^\/(apple-touch-icon(-precomposed)?\.png|favicon\.ico)$/.test(p)) p = '/client/assets/logo/icon-' + (p[1] === 'a' ? '180' : '48') + '.png';   // pedidos que os navegadores fazem na raiz
  if (p.endsWith('/')) p += 'index.html';
  const f = path.resolve(ROOT, '.' + p), rel = path.relative(ROOT, f), top = rel.split(path.sep)[0];
  if (rel.startsWith('..') || !PUBLIC.includes(top) || rel.split(path.sep).some(s => s.startsWith('.')) || req.method !== 'GET' && req.method !== 'HEAD') return none(res);
  const give = again => fs.stat(f, (e, st) => {
    if (e && again) return assets.need(rel.split(path.sep).join('/')).then(ok => ok ? give(false) : none(res)); if (e || !st.isFile()) return none(res);
    const at = rel.split(path.sep).join('/'), asset = at.startsWith('client/assets/'), now = ver && (ver[1] === 'a' ? asset && ver[2] === mark(f, st) : ver[2] === build());
    if (asset && ver?.[1] === 'v') { res.writeHead(302, { location: `/a-${mark(f, st)}/${at.split('/').map(encodeURIComponent).join('/')}`, 'cache-control': now ? FOREVER : 'no-store' }); return res.end(); }
    const ext = path.extname(f), tag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}${f === HOME ? `-${build()}` : ""}"`, h = { 'content-type': TYPES[ext] || 'application/octet-stream', etag: tag, 'cache-control': f === HOME || ver && !now ? 'no-store' : now ? FOREVER : SLOW.test(at) ? KEEP : 'no-cache', 'x-content-type-options': 'nosniff' };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, h); return res.end(); }
    if (/\.(js|css|html|json|glb)$/.test(ext) && /gzip|br/.test(req.headers['accept-encoding'] || '')) {
      const how = ext !== '.glb' && /\bbr\b/.test(req.headers['accept-encoding']) ? 'br' : 'gzip', key = how + f;
      const send = b => { res.writeHead(200, { ...h, 'content-encoding': how, 'content-length': b.length, vary: 'accept-encoding' }); res.end(req.method === 'HEAD' ? undefined : b); }, c = packed.get(key);
      if (c?.tag === tag) return send(c.b);
      return fs.readFile(f, (er, d) => er ? (res.writeHead(500), res.end()) : (how === 'br' ? brotli : zlib.gzip)(f === HOME ? Buffer.from(page(d.toString(), PRELOAD, build())) : d, (e2, b) => { if (e2) { res.writeHead(500); return res.end(); } packed.set(key, { tag, b }); send(b); }));
    }
    if (f === HOME) { const b = Buffer.from(page(fs.readFileSync(f, 'utf8'), PRELOAD, build())); res.writeHead(200, { ...h, 'content-length': b.length }); return res.end(req.method === 'HEAD' ? undefined : b); }
    res.writeHead(200, { ...h, 'content-length': st.size }); req.method === 'HEAD' ? res.end() : fs.createReadStream(f).pipe(res);
  }); give(true);
});

const lobby = new Lobby(); Object.defineProperty(lobby, 'build', { get: build }); // sempre a mesma assinatura que a página recebe
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096, perMessageDeflate: false });
wss.on('connection', ws => lobby.connect(ws)); wss.on('error', () => {});   // erros da porta são tratados em server.on('error')
const beat = setInterval(() => { for (const ws of wss.clients) { if (ws.dead) { ws.terminate(); continue; } ws.dead = true; ws.ping(); } }, 15000);
server.on('error', e => { if (!process.env.PORT && server.listening === false && ['EACCES', 'EADDRINUSE'].includes(e.code) && !server.retried) { server.retried = true; return server.listen(8090, HOST); } console.error(`Não consegui abrir a porta: ${e.message}`); process.exit(1); });
server.listen(PORT, HOST);
server.on('listening', () => { console.log(`Kaisen X no ar: http://localhost:${server.address().port}`); assets.fill(); });
const stop = () => { clearInterval(beat); lobby.close(); for (const ws of wss.clients) ws.close(1001, 'reinício'); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 1500).unref(); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);
