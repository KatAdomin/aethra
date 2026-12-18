// Servidor do Resenha Fighters: entrega o jogo (HTML, JS, modelos) e faz o online.
// - Partida rápida: fila de matchmaking, junta os dois primeiros que estiverem esperando.
// - Sala privada: um cria e recebe um código de 4 letras, o amigo entra com o código.
// - Durante a luta os dois navegadores tentam se conectar direto (WebRTC); o servidor só repassa
//   essa apresentação. Se o direto não abrir, os comandos passam pelo servidor.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORTA = Number(process.env.PORT) || 80;
const PROTOCOLO = 2; // muda quando o formato das mensagens mudar (cliente e servidor precisam bater)
// pasta do jogo: "public" ao lado deste arquivo (no ZIP); no repositório, a pasta de cima
const PUBLICO = fs.existsSync(path.join(__dirname, 'public', 'index.html')) ? path.join(__dirname, 'public') : path.join(__dirname, '..');

// ---------------------------------------------------------------- arquivos do jogo
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
};
const inicio = Date.now();
const servidor = http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400).end(); return; }
  if (url.pathname === '/status') {
    res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
    res.end(JSON.stringify({ ok: true, online: conectados.size, naFila: fila.length, partidas: partidas.size, salas: salas.size, minutos: Math.round((Date.now() - inicio) / 60000) }));
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const arq = path.normalize(path.join(PUBLICO, rel));
  const tipo = TIPOS[path.extname(arq).toLowerCase()];
  if (!arq.startsWith(PUBLICO + path.sep) || !tipo || rel.includes('/servidor/') || rel.includes('/.')) { res.writeHead(404).end('não encontrado'); return; }
  fs.stat(arq, (erro, st) => {
    if (erro || !st.isFile()) { res.writeHead(404).end('não encontrado'); return; }
    const etag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`;
    if (req.headers['if-none-match'] === etag) { res.writeHead(304).end(); return; }
    res.writeHead(200, {
      'content-type': tipo, 'content-length': st.size, etag,
      // os modelos 3D são grandes: o navegador guarda e só confere se mudou
      'cache-control': /\.(glb|png|jpg|webp|woff2)$/i.test(arq) ? 'public, max-age=86400' : 'no-cache',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(arq).pipe(res);
  });
});

// ---------------------------------------------------------------- online
const wss = new WebSocketServer({ server: servidor, path: '/ws', maxPayload: 32 * 1024 });
const conectados = new Set();
let fila = [];                 // jogadores esperando partida rápida
const salas = new Map();       // código → jogador que criou a sala
const partidas = new Map();    // id → { j: [a, b], revanche: [false, false] }

const enviar = (j, msg) => { if (j && j.ws.readyState === 1) j.ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); };
const limparNome = (n) => String(n || '').replace(/[^\p{L}\p{N} _.\-!?]/gu, '').trim().slice(0, 16) || 'Jogador';
const inteiro = (v, min, max, padrao) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= min && n <= max ? n : padrao; };
const novoCodigo = () => {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += letras[crypto.randomInt(letras.length)]; if (!salas.has(c)) return c; }
};

function tirarDeEspera(j) {
  fila = fila.filter((x) => x !== j);
  if (j.sala && salas.get(j.sala) === j) salas.delete(j.sala);
  j.sala = null;
}

// Começa (ou recomeça, na revanche) a partida entre a e b. a fica à esquerda (lado 0).
function comecar(a, b, id = crypto.randomUUID()) {
  tirarDeEspera(a); tirarDeEspera(b);
  const p = { id, j: [a, b], revanche: [false, false] };
  partidas.set(id, p);
  a.partida = b.partida = p; a.lado = 0; b.lado = 1;
  // atraso dos comandos (em quadros de 1/60 s): cobre a ida e volta entre os dois pelo servidor
  const umaIda = (a.rtt + b.rtt) / 2;
  const atraso = Math.max(3, Math.min(12, Math.ceil(umaIda / (1000 / 60)) + 2));
  const mapas = Math.min(a.mapas, b.mapas);
  const base = {
    t: 'partida', id, protocolo: PROTOCOLO,
    seed: crypto.randomInt(1, 2 ** 31 - 1),
    mapa: 1 + crypto.randomInt(Math.max(1, mapas - 1)), // o mapa 0 é a arena de teste
    atraso, escolhas: [a.escolha, b.escolha], nomes: [a.nome, b.nome],
  };
  enviar(a, { ...base, lado: 0 });
  enviar(b, { ...base, lado: 1 });
  console.log(`[partida] ${a.nome} x ${b.nome} · atraso ${atraso} quadros · ${partidas.size} em andamento`);
}

function sairDaPartida(j, avisar = true) {
  const p = j.partida; if (!p) return;
  j.partida = null;
  const outro = p.j[1 - j.lado];
  if (outro && outro.partida === p) { outro.partida = null; if (avisar) enviar(outro, { t: 'saiu' }); }
  partidas.delete(p.id);
}

function tentarFila() {
  // junta em pares quem está esperando há mais tempo
  fila = fila.filter((j) => j.ws.readyState === 1 && !j.partida);
  while (fila.length >= 2) comecar(fila.shift(), fila.shift());
  for (const j of fila) enviar(j, { t: 'esperando', naFila: fila.length, online: conectados.size });
}

wss.on('connection', (ws, req) => {
  try { req.socket.setNoDelay(true); } catch { /* ok */ }
  const j = { ws, nome: 'Jogador', escolha: 0, rtt: 80, mapas: 9, partida: null, lado: 0, sala: null, vivo: true, ok: false };
  conectados.add(j);
  ws.on('pong', () => { j.vivo = true; });
  ws.on('message', (dados, binario) => {
    if (binario) return;
    const txt = dados.toString();
    let m; try { m = JSON.parse(txt); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    // durante a luta: repassa para o oponente (comandos, conferência de sincronia, ping entre os dois
    // e a "apresentação" do WebRTC, para eles se conectarem direto um no outro)
    if (m.t === 'in' || m.t === 'chk' || m.t === 'pp' || m.t === 'po' || m.t === 'rtc') { const p = j.partida; if (p) enviar(p.j[1 - j.lado], txt); return; }
    switch (m.t) {
      case 'oi':
        if (m.protocolo !== PROTOCOLO) { enviar(j, { t: 'erro', msg: 'Versão do jogo diferente da do servidor. Atualize a página.' }); return; }
        j.ok = true; j.nome = limparNome(m.nome);
        enviar(j, { t: 'bemvindo', online: conectados.size });
        break;
      case 'ping': enviar(j, { t: 'pong', c: m.c }); break;
      case 'fila': case 'criarSala': case 'entrarSala': {
        if (!j.ok) return;
        sairDaPartida(j); tirarDeEspera(j);
        j.escolha = inteiro(m.escolha, 0, 99, 0);
        j.rtt = inteiro(m.rtt, 1, 2000, 80);
        j.mapas = inteiro(m.mapas, 2, 99, 9);
        if (m.nome) j.nome = limparNome(m.nome);
        if (m.t === 'fila') { fila.push(j); tentarFila(); }
        else if (m.t === 'criarSala') { j.sala = novoCodigo(); salas.set(j.sala, j); enviar(j, { t: 'sala', codigo: j.sala }); }
        else {
          const codigo = String(m.codigo || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
          const dono = salas.get(codigo);
          if (!dono || dono.ws.readyState !== 1) { enviar(j, { t: 'erro', msg: 'Sala não encontrada. Confira o código.' }); return; }
          if (dono === j) return;
          comecar(dono, j);
        }
        break;
      }
      case 'cancelar': tirarDeEspera(j); break;
      case 'revanche': {
        const p = j.partida; if (!p) return;
        p.revanche[j.lado] = true;
        const outro = p.j[1 - j.lado];
        if (p.revanche[0] && p.revanche[1]) { partidas.delete(p.id); comecar(p.j[0], p.j[1]); }
        else enviar(outro, { t: 'querRevanche' });
        break;
      }
      case 'sair': sairDaPartida(j); break;
    }
  });
  ws.on('close', () => { conectados.delete(j); tirarDeEspera(j); sairDaPartida(j); tentarFila(); });
  ws.on('error', () => {});
});

// derruba conexões mortas (celular que perdeu o sinal) para o oponente não ficar esperando
setInterval(() => {
  for (const j of conectados) {
    if (!j.vivo) { j.ws.terminate(); continue; }
    j.vivo = false; try { j.ws.ping(); } catch { /* fechando */ }
  }
}, 15000);

servidor.listen(PORTA, () => console.log(`Resenha Fighters no ar na porta ${PORTA} (jogo em ${PUBLICO})`));
