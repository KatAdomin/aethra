// Início do pacote leve: baixa os arquivos grandes que não foram no zip, confere cada um e liga o jogo.
// A lista (files.json) é criada por tools/pacote.sh e aponta para uma versão fixa do repositório. O que já foi baixado não é baixado de novo.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { from, files } = JSON.parse(fs.readFileSync(path.join(ROOT, 'server/files.json'), 'utf8'));
const hash = b => createHash('sha256').update(b).digest('hex'), wait = ms => new Promise(r => setTimeout(r, ms));
const has = f => { try { return hash(fs.readFileSync(path.join(ROOT, f.p))) === f.h; } catch { return false; } };
async function get(f) {
  let why; for (let i = 0; i < 6; i++) try {
    if (i) await wait(1000 * i); const r = await fetch(from[i % from.length] + f.p, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`resposta ${r.status}`);
    const b = Buffer.from(await r.arrayBuffer()); if (hash(b) !== f.h) throw new Error('arquivo diferente do esperado');
    const to = path.join(ROOT, f.p); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to + '.tmp', b); fs.renameSync(to + '.tmp', to); return;
  } catch (e) { why = e.cause?.code || e.message; }
  throw new Error(`${f.p}: ${why}`);
}
const todo = files.filter(f => !has(f)), all = todo.length;
if (all) {
  console.log(`Primeira vez: baixando ${all} arquivos do jogo.`); let n = 0;
  const line = async () => { for (let f; (f = todo.shift());) { await get(f); if (++n % 10 === 0 || n === all) console.log(`${n} de ${all}`); } };
  try { await Promise.all([line(), line(), line(), line()]); } catch (e) { console.error(`Não consegui baixar um arquivo do jogo (${e.message}). Reinicie a aplicação para tentar de novo; o que já baixou fica guardado.`); process.exit(1); }
}
await import('./index.js');
