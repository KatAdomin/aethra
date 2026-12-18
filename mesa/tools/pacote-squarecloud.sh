#!/usr/bin/env bash
# Gera mesa-squarecloud.zip para enviar pelo site da Square Cloud.
# O squarecloud.app fica na RAIZ do zip. Uso: bash tools/pacote-squarecloud.sh
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="$(pwd)/mesa-squarecloud.zip"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cp -r squarecloud.app start.js server.js mapai.js miniai.js public "$TMP/"
# package.json só com o que o servidor precisa (sem ferramentas de desenvolvimento)
node -e "
const p = require('./package.json');
const out = { name: p.name, private: true, version: p.version, description: p.description, type: 'module',
  main: 'start.js', scripts: { start: 'node start.js' }, dependencies: p.dependencies, engines: p.engines };
require('fs').writeFileSync('$TMP/package.json', JSON.stringify(out, null, 2) + '\n');"
rm -f "$OUT"
(cd "$TMP" && zip -qr "$OUT" . -x '*/.DS_Store')
echo "Pronto: $OUT ($(du -h "$OUT" | cut -f1))"
