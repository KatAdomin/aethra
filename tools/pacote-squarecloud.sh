#!/usr/bin/env bash
# Gera aethra-squarecloud.zip para enviar pelo site da Square Cloud (o site não lê squarecloud.ignore).
# O squarecloud.app fica na RAIZ do ZIP, como a Square Cloud exige. Uso: bash tools/pacote-squarecloud.sh
set -euo pipefail
cd "$(dirname "$0")/.."
rm -f aethra-squarecloud.zip
zip -qr aethra-squarecloud.zip squarecloud.app package.json index.html style.css js assets server \
  -x 'server/node_modules/*' 'server/data/*' '*/.DS_Store'
echo "Pronto: $(pwd)/aethra-squarecloud.zip ($(du -h aethra-squarecloud.zip | cut -f1))"
