"""Monta o pacote leve a partir de uma pasta pronta: tira os arquivos grandes e deixa a lista do que o servidor deve baixar."""
import hashlib, json, os, shutil, subprocess, sys
src, out = sys.argv[1], os.path.abspath(sys.argv[2]); BIG = 60000
git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, check=True).stdout.strip()
sha = git('log', '-1', '--format=%H', '--', 'client/assets')   # última versão que mexeu nos arquivos grandes
if git('status', '--porcelain', '--', 'client/assets') or not git('branch', '-r', '--contains', sha):
    sys.exit('Pacote leve não criado: envie client/assets para o GitHub primeiro.')
files = []
for d, _, names in os.walk(f'{src}/client/assets'):
    for n in names:
        p = os.path.join(d, n)
        if os.path.getsize(p) >= BIG:
            files.append({'p': os.path.relpath(p, src), 'h': hashlib.sha256(open(p, 'rb').read()).hexdigest()}); os.remove(p)
base = [f'https://raw.githubusercontent.com/KatAdomin/aethra/{sha}/arena/', f'https://cdn.jsdelivr.net/gh/KatAdomin/aethra@{sha}/arena/']
json.dump({'from': base, 'files': sorted(files, key=lambda f: f['p'])}, open(f'{src}/server/files.json', 'w'), indent=0)
shutil.copy('tools/leve/start.js', f'{src}/server/start.js')
c = f'{src}/squarecloud.app'; s = open(c, encoding='utf-8').read(); assert 'MAIN=server/index.js' in s; open(c, 'w', encoding='utf-8').write(s.replace('MAIN=server/index.js', 'MAIN=server/start.js'))
c = f'{src}/package.json'; s = open(c).read(); assert 'node server/index.js' in s; open(c, 'w').write(s.replace('node server/index.js', 'node server/start.js'))
subprocess.run(['zip', '-9qr', out, '.'], cwd=src, check=True); print(len(files), 'arquivos ficam para baixar')
