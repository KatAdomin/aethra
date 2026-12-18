#!/usr/bin/env python3
# Monta o ZIP para subir na SquareCloud: servidor (index.js, package.json, squarecloud.app)
# na raiz e o jogo inteiro dentro de public/.
# uso: python3 tools/pacote-squarecloud.py [saida.zip]
import os, sys, zipfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
saida = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'ResenhaFighters-SquareCloud.zip')
SERVIDOR = ['squarecloud.app', 'package.json', 'index.js', 'LEIA-ME.txt']
JOGO = ['index.html', 'style.css', 'js', 'assets']

with zipfile.ZipFile(saida, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for nome in SERVIDOR:
        z.write(os.path.join(RAIZ, 'servidor', nome), nome)
    for item in JOGO:
        caminho = os.path.join(RAIZ, item)
        if os.path.isfile(caminho):
            z.write(caminho, 'public/' + item); continue
        for pasta, _, arquivos in os.walk(caminho):
            for a in sorted(arquivos):
                if a.startswith('.'): continue
                completo = os.path.join(pasta, a)
                rel = os.path.relpath(completo, RAIZ).replace(os.sep, '/')
                # modelos .glb já são comprimidos: guarda sem recomprimir
                tipo = zipfile.ZIP_STORED if a.endswith('.glb') else zipfile.ZIP_DEFLATED
                z.write(completo, 'public/' + rel, compress_type=tipo)
print(f'{saida} {os.path.getsize(saida) / 1e6:.1f} MB')
