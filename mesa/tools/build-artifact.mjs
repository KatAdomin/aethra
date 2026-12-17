// Gera dist/artifact.html: a mesa inteira num arquivo só, em modo de teste (sem servidor).
//   node tools/build-artifact.mjs
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');

const js = (await build({
  entryPoints: [path.join(pub, 'js/app.js')],
  bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', charset: 'utf8',
})).outputFiles[0].text;
if (/<\/script/i.test(js)) throw new Error('O código tem "</script" e quebraria a página');

const css = fs.readFileSync(path.join(pub, 'style.css'), 'utf8');
let html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
const swap = (from, to) => {
  if (!html.includes(from)) throw new Error('Não achei no index.html: ' + from);
  html = html.replace(from, () => to);
};
swap('<title>Mesa de RPG</title>', '<title>Mesa de RPG (teste)</title>\n  <meta name="claude:search" content="Mesa virtual de RPG em versão de teste: o mestre cria fichas personalizáveis (D&D 5e, Tormenta20, Ordem Paranormal, Chamado de Cthulhu ou do zero), envia mapas, coloca tokens e rola dados de d4 a d100 com fórmulas. Um seletor troca a visão entre o mestre e jogadores de teste. Parecido com Roll20 ou Foundry, em tema escuro.">');
{
  // Na versão de teste não há pasta icons/: o ícone vai embutido na própria página.
  const a = html.indexOf('<!-- app:inicio -->'), b = html.indexOf('<!-- app:fim -->');
  if (a < 0 || b < 0) throw new Error('Não achei o bloco app:inicio/app:fim no index.html');
  const svg = fs.readFileSync(path.join(pub, 'icons/icon.svg'), 'utf8');
  html = html.slice(0, a) + `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(svg)}">` + html.slice(b + '<!-- app:fim -->'.length);
}
swap('<link rel="stylesheet" href="style.css">', `<style>\n${css}\n</style>`);
swap('<script type="module" src="js/app.js"></script>', `<script>globalThis.MESA_LOCAL = true;</script>\n  <script>${js}</script>`);

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist/artifact.html');
fs.writeFileSync(out, html);
console.log(`${out} (${(html.length / 1024).toFixed(0)} KB)`);
