// Gera "Hora de dar tchau.html": o jogo inteiro em um arquivo só, que abre com dois cliques e sem internet.
// Uso (na pasta kim): npm i --no-save esbuild && node dev/baixavel.mjs [arquivo de saída]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), ler = (f) => readFileSync(join(raiz, f), 'utf8'), saida = process.argv[2] || join(raiz, 'Hora de dar tchau.html');
const esbuild = createRequire(process.env.ESBUILD_EM || import.meta.url)('esbuild');
const r = await esbuild.build({ entryPoints: [join(raiz, 'js/main.js')], bundle: true, minify: true, format: 'iife', charset: 'utf8', target: 'es2021', legalComments: 'inline', write: false });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), css = ler('style.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(join(raiz, f)).toString('base64')})`);
let html = ler('index.html'); const troca = (re, novo) => { if (!re.test(html)) throw Error('não achei ' + re); html = html.replace(re, () => novo); };
troca(/<link rel="stylesheet"[^>]*>/, `<style>/* fontes sob a licença SIL OFL 1.1 */\n${css}</style>`);
troca(/<script[^>]*src="js\/main\.js"[^>]*><\/script>/, ''); troca(/<\/body>/, `<script>${js}</script>\n</body>`);
const sobra = html.replace(js, '').replace(css, '').match(/(?:src|href)="(?!data:|#)[^"]+"/g); if (sobra) throw Error('ainda depende de: ' + sobra);
writeFileSync(saida, html); console.log(saida, (html.length / 1e6).toFixed(2) + ' MB');
