// Página inicial com a lista dos módulos já dentro. Sem ela o navegador só descobre cada arquivo depois de ler o anterior,
// e em conexão distante cada descoberta custa uma ida e volta ao servidor.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
/** Todos os módulos que `start` carrega ao abrir (importações fixas; as feitas na hora, como os mapas, ficam de fora). */
export function modules(root, start) {
  const seen = new Set(), todo = [path.resolve(root, start)];
  while (todo.length) { const f = todo.pop(); if (seen.has(f)) continue; seen.add(f); let s; try { s = fs.readFileSync(f, 'utf8'); } catch { seen.delete(f); continue; } for (const m of s.matchAll(/(?:^|[;\s}])(?:import|export)\s*(?:[\w*{][^'";()]*?from\s*)?['"](\.[^'"]+)['"]/g)) todo.push(path.resolve(path.dirname(f), m[1])); }
  return [...seen].map(f => '/' + path.relative(root, f).split(path.sep).join('/'));
}
const sha = (...d) => { const h = createHash('sha1'); for (const x of d) h.update(x); return h.digest('hex').slice(0, 12); };
/** Assinatura do código. Vai no endereço de cada arquivo (/v-assinatura/client/…): versão nova, endereço novo, e nenhum cache no caminho (navegador ou rede da hospedagem) consegue entregar arquivo antigo. */
export function builder(root) {
  let key = '', id = '', at = 0;
  const walk = (d, o) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (f !== path.join(root, 'client', 'assets')) walk(f, o); } else o.push(f); } return o; };
  return () => {
    if (Date.now() - at < 1000) return id; at = Date.now();
    const list = [...walk(path.join(root, 'client'), []), ...walk(path.join(root, 'shared'), [])].sort(), k = list.map(f => { const s = fs.statSync(f); return f + s.size + s.mtimeMs; }).join();
    if (k !== key) { key = k; id = sha(...list.flatMap(f => [path.relative(root, f), fs.readFileSync(f)])); } return id;
  };
}
/** Modelos e imagens têm endereço pelo próprio conteúdo: uma atualização só baixa de novo o que mudou. */
const marks = new Map();
export function mark(f, st) { const k = st.size + '-' + st.mtimeMs, c = marks.get(f); if (c?.k === k) return c.id; const id = sha(fs.readFileSync(f)); marks.set(f, { k, id }); return id; }
export const page = (html, list, id) => html.replace(/(<link rel="stylesheet" href="|<script type="module" src=")/g, `$1/v-${id}/client/`)
  .replace('</head>', `<script>globalThis.ARENA_BUILD="${id}"</script>` + list.map(u => `<link rel="modulepreload" href="/v-${id}${u}">`).join('') + '\n</head>');
