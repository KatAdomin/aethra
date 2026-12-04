// store.js — onde o banco do jogo fica guardado.
//  • Com DATABASE_URL (ex.: Neon/PostgreSQL na nuvem): tudo numa tabela `aethra_store`, uma linha por chave.
//    Cada gravação é um único UPSERT (atômico): ou entra a versão nova inteira, ou fica a anterior.
//  • Sem DATABASE_URL: arquivo db.json local com troca atômica (como antes).
// A URL do banco é um segredo: nunca é registrada em logs.
import fs from 'node:fs';
import path from 'node:path';

const KEEP_BACKUPS = 6; // cópias horárias guardadas no banco (o plano grátis tem pouco espaço)

export async function openStore({ dataDir }) {
  const url = process.env.DATABASE_URL;
  if (url) return openPg(url);
  return openFile(dataDir);
}

async function openPg(url) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({
    connectionString: url,
    max: 2,
    // Neon e a maioria dos bancos na nuvem exigem conexão cifrada
    ssl: /sslmode=disable/.test(url) ? false : { rejectUnauthorized: true },
    connectionTimeoutMillis: 20000,
    idleTimeoutMillis: 60000,
  });
  pool.on('error', (e) => console.error('Banco de dados: conexão perdida —', e.code || e.message));
  // o banco grátis pode estar "dormindo": tenta algumas vezes antes de desistir
  for (let i = 1; ; i++) {
    try { await pool.query('CREATE TABLE IF NOT EXISTS aethra_store (k text PRIMARY KEY, v text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())'); break; }
    catch (e) { if (i >= 6) throw new Error('não foi possível conectar ao banco (' + (e.code || e.message) + ')'); await new Promise((r) => setTimeout(r, 3000 * i)); }
  }
  const put = (k, v) => pool.query('INSERT INTO aethra_store (k, v, updated_at) VALUES ($1, $2, now()) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v, updated_at = now()', [k, v]);
  return {
    kind: 'PostgreSQL (DATABASE_URL)',
    async load() { const r = await pool.query('SELECT v FROM aethra_store WHERE k = $1', ['db']); return r.rows[0]?.v ?? null; },
    async save(json) { await put('db', json); },
    async keepCopy(tag, raw) { await put('copy-' + tag, raw); },
    async backup(json) {
      const stamp = new Date().toISOString().slice(0, 13).replace(/[-T:]/g, '');
      await put('backup-' + stamp, json);
      await pool.query(`DELETE FROM aethra_store WHERE k LIKE 'backup-%' AND k NOT IN (SELECT k FROM aethra_store WHERE k LIKE 'backup-%' ORDER BY k DESC LIMIT ${KEEP_BACKUPS})`);
    },
    async close() { await pool.end().catch(() => {}); },
  };
}

function openFile(dataDir) {
  const DB_FILE = path.join(dataDir, 'db.json'), BACKUP_DIR = path.join(dataDir, 'backups');
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  return {
    kind: 'arquivo ' + DB_FILE,
    async load() { return fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE, 'utf8') : null; },
    async save(json) { const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, json); fs.renameSync(tmp, DB_FILE); },
    saveSync(json) { const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, json); fs.renameSync(tmp, DB_FILE); },
    async keepCopy(tag, raw) { fs.writeFileSync(path.join(BACKUP_DIR, `db-${tag}.json`), raw); },
    async backup() {
      if (!fs.existsSync(DB_FILE)) return;
      const stamp = new Date().toISOString().slice(0, 13).replace(/[-T:]/g, '');
      fs.copyFileSync(DB_FILE, path.join(BACKUP_DIR, `db-${stamp}.json`));
      const list = fs.readdirSync(BACKUP_DIR).filter((f) => /^db-\d{10}\.json$/.test(f)).sort();
      while (list.length > 24) fs.unlinkSync(path.join(BACKUP_DIR, list.shift()));
    },
    async close() {},
  };
}
