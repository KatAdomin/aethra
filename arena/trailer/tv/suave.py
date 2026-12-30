# Segura as piscadas: nos trechos de troca rápida, aproxima o brilho de cada quadro da média dos vizinhos. Uso: suave.py [pasta]  (roda uma vez por montagem)
import os, sys, numpy as np; from PIL import Image; from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../dist/tv/quadros/')
TR = [(86, 106, 5), (2222, 2256, 6)]; P = lambda f: os.path.join(D, f'{f:05d}.jpg')
def luz(f): im = Image.open(P(f)); im.draft('RGB', (480, 270)); a = (np.asarray(im.resize((96, 54)), float) / 255) ** 2.2; return float((a @ [.2126, .7152, .0722]).mean())
def faz(q): f, g = q; Image.open(P(f)).convert('RGB').point([min(255, round(255 * g ** (1 / 2.2) * v / 255)) for v in range(256)] * 3).save(P(f), quality=94, subsampling=0)
if __name__ == '__main__':
    W = []
    for a, z, s in TR:
        with ThreadPoolExecutor(4) as p: y = np.log(np.array(list(p.map(luz, range(a, z)))) + 1e-3)
        n = np.arange(z - a); k = np.exp(-(n[:, None] - n) ** 2 / (2 * s * s)); m = (k * np.minimum(y, np.percentile(y, 60))).sum(1) / k.sum(1); borda = np.clip(np.minimum(n + 1, z - a - n) / 4, 0, 1); g = np.exp(np.clip(m - y, -1.6, .7) * .85 * borda); W += [(a + i, float(v)) for i, v in enumerate(g) if abs(v - 1) > .02]
    with ProcessPoolExecutor(4) as p: list(p.map(faz, W, chunksize=8))
    print('suave', len(W), 'quadros, ganho de', round(min(g for _, g in W), 2), 'a', round(max(g for _, g in W), 2))
