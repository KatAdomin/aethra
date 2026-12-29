"""Monta o pacote leve a partir de uma pasta pronta: tira os arquivos grandes e deixa a lista do que o servidor deve baixar.
Sem o segundo argumento, só cria a lista, para o pacote completo repor o que se perder no envio."""
import hashlib, json, os, subprocess, sys
src, out = sys.argv[1], len(sys.argv) > 2 and os.path.abspath(sys.argv[2]); BIG = 60000
git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, check=True).stdout.strip()
sha = git('log', '-1', '--format=%H', '--', 'client/assets')   # última versão que mexeu nos arquivos grandes
if git('status', '--porcelain', '--', 'client/assets') or not git('branch', '-r', '--contains', sha):
    sys.exit('Pacote leve não criado: envie client/assets para o GitHub primeiro.')
files = []
for d, _, names in os.walk(f'{src}/client/assets'):
    for n in names:
        p = os.path.join(d, n)
        files.append({'p': os.path.relpath(p, src), 'n': os.path.getsize(p), 'h': hashlib.sha256(open(p, 'rb').read()).hexdigest()})
        if out and files[-1]['n'] >= BIG: os.remove(p)
base = [f'https://raw.githubusercontent.com/KatAdomin/aethra/{sha}/arena/', f'https://cdn.jsdelivr.net/gh/KatAdomin/aethra@{sha}/arena/']
json.dump({'from': base, 'files': sorted(files, key=lambda f: f['p'])}, open(f'{src}/server/files.json', 'w'), indent=0)
if out: subprocess.run(['zip', '-9qr', out, '.'], cwd=src, check=True); print(sum(f['n'] >= BIG for f in files), 'arquivos ficam para baixar')
