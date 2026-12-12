"""Reduz as texturas de um GLB estático (props como a lata e o patinete) para deixá-lo leve no celular.

Uso: python3 tools/encolher-glb.py entrada.glb saida.glb [tamanho_max=512]
Todas as imagens são reduzidas para no máximo `tamanho_max` px e salvas em JPEG
(a de cor base vira PNG se tiver transparência).
"""
import io
import json
import struct
import sys

from PIL import Image


def ler(caminho):
    d = open(caminho, 'rb').read()
    n = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + n])
    p = 20 + n
    m = struct.unpack('<I', d[p:p + 4])[0]
    return j, d[p + 8:p + 8 + m]


def main():
    entrada, saida = sys.argv[1], sys.argv[2]
    lado = int(sys.argv[3]) if len(sys.argv) > 3 else 512
    j, binario = ler(entrada)
    imagens_bv = {img['bufferView']: i for i, img in enumerate(j.get('images', []))}
    novo = bytearray()
    for i, bv in enumerate(j['bufferViews']):
        dado = binario[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        if i in imagens_bv:
            img = Image.open(io.BytesIO(dado))
            img.thumbnail((lado, lado), Image.LANCZOS)
            buf = io.BytesIO()
            if img.mode in ('RGBA', 'LA') and img.getchannel('A').getextrema()[0] < 250:
                img.save(buf, 'PNG', optimize=True); mime = 'image/png'
            else:
                img.convert('RGB').save(buf, 'JPEG', quality=82); mime = 'image/jpeg'
            dado = buf.getvalue()
            j['images'][imagens_bv[i]]['mimeType'] = mime
        while len(novo) % 4:
            novo.append(0)
        bv['byteOffset'] = len(novo)
        bv['byteLength'] = len(dado)
        novo += dado
    while len(novo) % 4:
        novo.append(0)
    j['buffers'] = [{'byteLength': len(novo)}]
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(novo)
    with open(saida, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(novo), 0x004E4942)); f.write(novo)
    print(saida, total, 'bytes')


if __name__ == '__main__':
    main()
