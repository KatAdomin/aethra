# Copia animações de um GLB (mesmo esqueleto) para outro GLB.
import json, struct, sys
def ler(fn):
    f = open(fn, 'rb').read()
    assert f[:4] == b'glTF'
    l = struct.unpack('<I', f[12:16])[0]
    j = json.loads(f[20:20 + l])
    o = 20 + l
    bl = struct.unpack('<I', f[o:o + 4])[0]
    assert f[o + 4:o + 8] == b'BIN\x00'
    return j, bytearray(f[o + 8:o + 8 + bl])
base_fn, novo_fn, saida = sys.argv[1:4]
jb, bb = ler(base_fn)
jn, bn = ler(novo_fn)
nomes_base = {a['name'] for a in jb['animations']}
mapa_no = {}
idx_base = {n.get('name'): i for i, n in enumerate(jb['nodes'])}
for i, n in enumerate(jn['nodes']):
    mapa_no[i] = idx_base[n['name']]
cache = {}
def copiar_accessor(i):
    if i in cache: return cache[i]
    a = dict(jn['accessors'][i]); v = jn['bufferViews'][a['bufferView']]
    assert 'byteStride' not in v or v['byteStride'] in (0, None)
    comp = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    tam = {5126: 4, 5123: 2, 5125: 4, 5121: 1}[a['componentType']]
    ini = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    dados = bn[ini:ini + a['count'] * comp * tam]
    while len(bb) % 4: bb.append(0)
    jb['bufferViews'].append({'buffer': 0, 'byteOffset': len(bb), 'byteLength': len(dados)})
    bb.extend(dados)
    a['bufferView'] = len(jb['bufferViews']) - 1; a.pop('byteOffset', None)
    jb['accessors'].append(a)
    cache[i] = len(jb['accessors']) - 1
    return cache[i]
novas = []
for an in jn['animations']:
    if an['name'] in nomes_base: continue
    samplers = [{'input': copiar_accessor(s['input']), 'output': copiar_accessor(s['output']), 'interpolation': s.get('interpolation', 'LINEAR')} for s in an['samplers']]
    canais = [{'sampler': c['sampler'], 'target': {'node': mapa_no[c['target']['node']], 'path': c['target']['path']}} for c in an['channels']]
    jb['animations'].append({'name': an['name'], 'samplers': samplers, 'channels': canais})
    novas.append(an['name'])
while len(bb) % 4: bb.append(0)
jb['buffers'][0]['byteLength'] = len(bb)
js = json.dumps(jb, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
total = 12 + 8 + len(js) + 8 + len(bb)
out = struct.pack('<4sII', b'glTF', 2, total) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(bb), b'BIN\x00') + bytes(bb)
open(saida, 'wb').write(out)
print('adicionadas:', novas)
print('tamanho:', len(out))
