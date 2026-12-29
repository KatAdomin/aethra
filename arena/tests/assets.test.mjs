// Arquivos que faltam no servidor: buscados na hora do pedido, conferidos e guardados.
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { spawn } from 'node:child_process';
import { Assets } from '../server/assets.js';
const sha = b => createHash('sha256').update(b).digest('hex'), root = path.join(import.meta.dirname, '..');
const source = files => new Promise(ok => { const seen = [], s = http.createServer((q, r) => { seen.push(q.url); const b = files[q.url.slice(1)]; if (!b) { r.writeHead(500); return r.end(); } r.end(b); }).listen(0, () => ok({ s, seen, url: `http://localhost:${s.address().port}/` })); });
const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'arena-'));
test('busca o que falta, confere o conteúdo e não busca duas vezes', async t => {
  const good = Buffer.from('modelo'), src = await source({ 'client/assets/a.glb': good, 'client/assets/b.glb': Buffer.from('trocado') }), dir = folder(); t.after(() => src.s.close()); fs.mkdirSync(path.join(dir, 'server'));
  fs.writeFileSync(path.join(dir, 'server/files.json'), JSON.stringify({ from: [src.url], files: [{ p: 'client/assets/a.glb', n: 6, h: sha(good) }, { p: 'client/assets/b.glb', n: 6, h: sha(Buffer.from('outro!')) }] })); const A = new Assets(dir, { log() {}, pause: 1 });
  assert.deepEqual(await Promise.all([A.need('client/assets/a.glb'), A.need('client/assets/a.glb')]), [true, true]); assert.equal(src.seen.length, 1); assert.equal(fs.readFileSync(path.join(dir, 'client/assets/a.glb'), 'utf8'), 'modelo'); assert.equal(await A.need('client/assets/a.glb'), true); assert.equal(src.seen.length, 1);
  assert.equal(await A.need('client/assets/b.glb'), false); assert.ok(!fs.existsSync(path.join(dir, 'client/assets/b.glb'))); assert.equal(await A.need('../segredo'), false); assert.equal(await A.fill(0), 1);
  fs.writeFileSync(path.join(dir, 'client/assets/a.glb'), 'mod'); assert.equal(await A.need('client/assets/a.glb'), true); assert.equal(fs.readFileSync(path.join(dir, 'client/assets/a.glb'), 'utf8'), 'modelo');   // envio cortado no meio
});
test('sem lista não faz nada', async () => { const A = new Assets(folder(), { log() {} }); assert.equal(await A.need('client/assets/a.glb'), false); assert.equal(await A.fill(), 0); });
for (const main of ['index.js', 'start.js']) test(`servidor sem os modelos, ligado por ${main}: responde na hora e entrega o personagem`, async t => {
  const glb = fs.readFileSync(path.join(root, 'client/assets/characters/character30.glb')), p = 'client/assets/characters/character30.glb', src = await source({ [p]: glb }), dir = folder(), PORT = 23000 + Math.floor(Math.random() * 2000);
  for (const d of ['server', 'shared']) fs.cpSync(path.join(root, d), path.join(dir, d), { recursive: true }); fs.cpSync(path.join(root, 'client'), path.join(dir, 'client'), { recursive: true, filter: f => !f.endsWith('.glb') }); fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules')); fs.copyFileSync(path.join(root, 'package.json'), path.join(dir, 'package.json'));
  fs.writeFileSync(path.join(dir, 'server/files.json'), JSON.stringify({ from: [src.url], files: [{ p, n: glb.length, h: sha(glb) }, { p: 'client/assets/characters/character99.glb', n: 1, h: 'x' }] }));
  const srv = spawn(process.execPath, [path.join(dir, 'server', main)], { env: { ...process.env, PORT, DATA_DIR: path.join(dir, 'data') }, stdio: ['ignore', 'pipe', 'inherit'] }); t.after(() => { srv.kill('SIGKILL'); src.s.close(); fs.rmSync(dir, { recursive: true, force: true }); }); await new Promise(ok => srv.stdout.on('data', d => /no ar/.test(d) && ok()));
  const r = await fetch(`http://localhost:${PORT}/v-3a8857aaf31d/${p}`); assert.equal(r.status, 200); assert.equal(sha(Buffer.from(await r.arrayBuffer())), sha(glb));
  const no = await fetch(`http://localhost:${PORT}/client/assets/characters/character98.glb`); assert.equal(no.status, 404); assert.equal(no.headers.get('cache-control'), 'no-store');
});
