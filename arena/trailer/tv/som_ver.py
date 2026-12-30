# confere o equilíbrio da trilha: espectrograma por compasso e voz contra música
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, json; from scipy.io import wavfile; from scipy import signal
D = os.path.dirname(os.path.abspath(__file__)); O = D + '/../../dist/tv/'; r, x = wavfile.read(O + 'trilha.wav'); m = (x / 32768).mean(1)
B = [(40, 120), (120, 400), (400, 1200), (1200, 4000), (4000, 12000)]; f, t, S = signal.stft(m, r, nperseg=4096); P = np.abs(S) ** 2
print('comp  ' + ' '.join(f'{a:>6d}' for a, _ in B))
for b in range(0, 74, 2): k = (t >= b * 2) & (t < b * 2 + 4); print(f'{b:4d}  ' + ' '.join(f'{10 * np.log10(P[(f >= a) & (f < z)][:, k].sum(0).mean() + 1e-12):6.1f}' for a, z in B))
