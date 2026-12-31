#!/usr/bin/env bash
# Gera dist/arena-squarecloud.zip (jogo completo), dist/arena-squarecloud-leve.zip (sem os arquivos grandes, que o servidor baixa do GitHub na primeira vez;
# exige client/assets já enviado ao GitHub) e dist/artefato/ (sem servidor).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist/artefato dist/copia dist/arena-squarecloud*.zip; mkdir -p dist/artefato
mkdir dist/copia; cp -r squarecloud.app package.json package-lock.json README.md server shared client dist/copia/
python3 tools/leve.py dist/copia; (cd dist/copia && zip -qr ../arena-squarecloud.zip .)
python3 tools/leve.py dist/copia dist/arena-squarecloud-leve.zip; rm -rf dist/copia
cp -r client shared dist/artefato/; rm dist/artefato/client/index.html dist/artefato/client/app.webmanifest
python3 - <<'P'
s = open('client/index.html', encoding='utf-8').read()
def r(a, b):
    global s
    assert a in s, a
    s = s.replace(a, b, 1)
r('href="style.css"', 'href="client/style.css"'); r('href="lobby.css"', 'href="client/lobby.css"'); # o ícone do atalho vem do site que hospeda a página, então o manifesto só vale no jogo hospedado
import re; s = re.sub(r'<link rel="manifest"[^>]*>', '', s).replace('assets/logo/', 'client/assets/logo/').replace('assets/loading/', 'client/assets/loading/')
r('src="src/main.js"', 'src="client/src/main.js"')
r('<title>Kaisen X</title>', '<title>Kaisen X</title>\n<meta name="claude:search" content="Hero shooter 3D em terceira pessoa, em português, para jogar no navegador. Quarenta e um personagens com habilidades próprias jogam seis modos de 4 contra 4 com bots: conquista do altar, dominação, escolta, combate em equipe, captura do estandarte e última equipe. A ranqueada sorteia modo e mapa, com cara ou coroa, banimentos, escolha em ordem e Elo. São quatro mapas grandes, com prédios em que se entra e passagens subterrâneas, em todos os modos: cidade japonesa à noite, complexo industrial, centro de treinamento e santuário no céu. Há também um treinamento com lições e alvos. Tem escolha de personagem, loja de cosméticos com 39 skins por diamantes ganhos jogando, passe de batalha temático, caminho da honra com moedas, todos os personagens liberados, perfil com estatísticas e títulos, placar e controles de teclado, mouse e toque, com trava de mira no celular. Também chamado de jogo de tiro com heróis ou arena shooter.">')
# sem servidor: esconde o online. As texturas passam por <img>, porque a página não pode ler endereços blob: com fetch.
r('<script>', '<script>globalThis.ARENA_OFFLINE = true; globalThis.createImageBitmap = undefined;</script>\n<script>')
# o artefato aceita no máximo 512 arquivos: as miniaturas do catálogo e os retratos dos personagens e das skins vão todos em um só, lido por client/src/lobby/goods.js e client/src/dom.js
import base64, glob, json, os
pics = {}
for f in sorted(glob.glob('dist/artefato/client/assets/cosmetics/*.webp')): pics[os.path.basename(f)[:-5]] = 'data:image/webp;base64,' + base64.b64encode(open(f, 'rb').read()).decode(); os.remove(f)
for d in ("skins", "characters"):
    for f in sorted(glob.glob(f"dist/artefato/client/assets/{d}/*.webp")): pics[d + "/" + os.path.basename(f)[:-5]] = "data:image/webp;base64," + base64.b64encode(open(f, "rb").read()).decode(); os.remove(f)
open('dist/artefato/client/assets/cosmetics/pics.js', 'w').write('globalThis.ARENA_PICS = ' + json.dumps(pics) + ';')
r('<script type="module"', '<script defer src="client/assets/cosmetics/pics.js"></script>\n<script type="module"')
n = sum(len(f) for _, _, f in os.walk('dist/artefato')); assert n <= 512, f'o artefato tem {n} arquivos'; print(n, 'arquivos no artefato')
open('dist/artefato/index.html', 'w', encoding='utf-8').write(s)
P
ls -lh dist
