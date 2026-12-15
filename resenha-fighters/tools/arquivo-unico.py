"""Gera um único arquivo HTML com o jogo inteiro dentro (código, estilo e modelos 3D).

Uso (na pasta resenha-fighters):
    python3 tools/arquivo-unico.py saida.html [caminho/do/esbuild]

O código é juntado com o esbuild (instale com `npm i esbuild`; por padrão usa `npx esbuild`).
Os modelos .glb vão em base64 dentro da página e viram endereços blob: na hora de abrir,
então o arquivo funciona sozinho, inclusive aberto direto do computador ou do celular, sem servidor.
Só a fonte "Permanent Marker" continua vindo da internet (sem ela, usa a fonte reserva).
"""
import base64
import os
import subprocess
import sys
import tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELOS = {  # nome da <meta> que o jogo lê → arquivo
    'modelo': 'assets/midnight.glb',
    'marcos': 'assets/marcos.glb',
    'pietro': 'assets/pietro.glb',
    'david': 'assets/david.glb',
    'davidBowser': 'assets/david_bowser.glb',
    'gustavoMaid': 'assets/gustavo_maid.glb',
    'gustavoPikachu': 'assets/gustavo_pikachu.glb',
    'marcosPapaLeguas': 'assets/marcos_papaleguas.glb',
    'pietroZePorrinha': 'assets/pietro_zeporrinha.glb',
    'lata': 'assets/lata.glb',
    'patinete': 'assets/patinete.glb',
}


def main():
    saida = sys.argv[1]
    esbuild = sys.argv[2:] or ['npx', '--yes', 'esbuild']
    with tempfile.TemporaryDirectory() as tmp:
        js = os.path.join(tmp, 'jogo.js')
        subprocess.run([*esbuild, os.path.join(RAIZ, 'js/game.js'), '--bundle', '--format=esm', '--minify', f'--outfile={js}'], check=True)
        codigo = open(js, encoding='utf-8').read()
    codigo = codigo.replace('</script', '<\\/script')
    css = open(os.path.join(RAIZ, 'style.css'), encoding='utf-8').read()
    html = open(os.path.join(RAIZ, 'index.html'), encoding='utf-8').read()

    dados = []
    for meta, arq in MODELOS.items():
        b64 = base64.b64encode(open(os.path.join(RAIZ, arq), 'rb').read()).decode()
        dados.append(f'<script type="text/plain" id="glb-{meta}">{b64}</script>')
    carregar = """<script>
// Transforma os modelos embutidos em endereços blob: e avisa o jogo por <meta>.
for (const el of document.querySelectorAll('script[id^="glb-"]')) {
  const bin = atob(el.textContent), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
  const m = document.createElement('meta'); m.name = el.id.slice(4); m.content = url; document.head.appendChild(m);
  el.remove();
}
</script>"""

    def trocar(velho, novo):
        nonlocal html
        assert html.count(velho) == 1, velho
        html = html.replace(velho, novo)

    trocar('<link rel="stylesheet" href="style.css">', f'<style>\n{css}\n</style>')
    trocar('<script type="module" src="js/game.js"></script>',
           '\n'.join(dados) + '\n' + carregar + f'\n<script type="module">\n{codigo}\n</script>')
    open(saida, 'w', encoding='utf-8').write(html)
    print(saida, round(os.path.getsize(saida) / 1e6, 1), 'MB')


if __name__ == '__main__':
    main()
