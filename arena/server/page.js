// Página inicial com a lista dos módulos já dentro. Sem ela o navegador só descobre cada arquivo depois de ler o anterior,
// e em conexão distante cada descoberta custa uma ida e volta ao servidor.
import fs from 'node:fs'; import path from 'node:path';
/** Todos os módulos que `start` carrega ao abrir (importações fixas; as feitas na hora, como os mapas, ficam de fora). */
export function modules(root, start) {
  const seen = new Set(), todo = [path.resolve(root, start)];
  while (todo.length) { const f = todo.pop(); if (seen.has(f)) continue; seen.add(f); let s; try { s = fs.readFileSync(f, 'utf8'); } catch { seen.delete(f); continue; } for (const m of s.matchAll(/(?:^|[;\s}])(?:import|export)\s*(?:[\w*{][^'";()]*?from\s*)?['"](\.[^'"]+)['"]/g)) todo.push(path.resolve(path.dirname(f), m[1])); }
  return [...seen].map(f => '/' + path.relative(root, f).split(path.sep).join('/'));
}
export const withPreloads = (html, list) => html.replace('</head>', list.map(u => `<link rel="modulepreload" href="${u}">`).join('') + '\n</head>');
