"""Instrumentos e efeitos feitos em casa para a trilha da TV."""
import os, struct, subprocess
import numpy as np
from scipy import signal
from scipy.io import wavfile
SR, BPM, BEAT, BAR, BARS = 48000, 120, .5, 2., 74
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../dist/tv'); TMP = OUT + '/som'; os.makedirs(TMP, exist_ok=True)
DUR = BARS * BAR; N = int(DUR * SR); rng = np.random.default_rng(41)
SF3, SF2 = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3', '/usr/share/sounds/sf2/FluidR3_GM.sf2'

# ---------- partitura ----------
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def p(n):
    if isinstance(n, (int, np.integer)): return int(n)
    i = 1; v = NOTE[n[0]]
    while n[i] in 'b#': v += 1 if n[i] == '#' else -1; i += 1
    return v + 12 * (int(n[i:]) + 1)
class Part:
    def __init__(s, prog, vol=100, pan=64): s.prog, s.vol, s.pan, s.ev = prog, vol, pan, []
    def n(s, b, d, k, v=90, hum=0.006):
        j = rng.normal(0, hum) if hum else 0
        for q in (k if isinstance(k, (list, tuple)) else [k]): s.ev += [(max(0, b + j), 1, p(q), int(np.clip(v + rng.normal(0, 3), 1, 127))), (max(0, b + j) + d, 0, p(q), 0)]
    def cc(s, b, c, v): s.ev.append((b, 2, c, int(np.clip(v, 0, 127))))
    def swell(s, b0, b1, v0, v1, c=11):
        for i in range(17): s.cc(b0 + (b1 - b0) * i / 16, c, v0 + (v1 - v0) * i / 16)
    def bend(s, b, x): s.ev.append((b, 3, int(np.clip(8192 + x * 4096, 0, 16383)), 0))
def var(n):
    o = [n & 127]; n >>= 7
    while n: o.insert(0, (n & 127) | 128); n >>= 7
    return bytes(o)
def render(name, parts, font=SF3, gain=0.7):
    trk = []; T = b'\x00\xff\x51\x03' + struct.pack('>I', int(6e7 / BPM))[1:] + b'\x00\xff\x2f\x00'; trk.append(T); k9 = -1
    for i, q in enumerate(parts):
        ch = 9 if q.prog < 0 else (k9 := k9 + 1) if k9 != 8 else (k9 := 10); q.prog = max(0, q.prog); b = b'\x00' + bytes([0xC0 | ch, q.prog]) + b'\x00' + bytes([0xB0 | ch, 7, q.vol]) + b'\x00' + bytes([0xB0 | ch, 10, q.pan]) + b'\x00' + bytes([0xB0 | ch, 11, 127]); last = 0
        for e in sorted(q.ev, key=lambda e: (round(e[0] * 480), e[1])):
            k = round(e[0] * 480); b += var(k - last); last = k
            b += bytes([0x90 | ch, e[2], e[3]]) if e[1] == 1 else bytes([0x80 | ch, e[2], 0]) if e[1] == 0 else bytes([0xB0 | ch, e[2], e[3]]) if e[1] == 2 else bytes([0xE0 | ch, e[2] & 127, e[2] >> 7])
        trk.append(b + b'\x00\xff\x2f\x00')
    f = os.path.join(TMP, name + '.mid'); w = os.path.join(TMP, name + '.wav')
    mid = (b'MThd' + struct.pack('>IHHH', 6, 1, len(trk), 480) + b''.join(b'MTrk' + struct.pack('>I', len(x)) + x for x in trk))
    if not (os.path.exists(f) and os.path.exists(w) and open(f, 'rb').read() == mid):
        open(f, 'wb').write(mid)
        subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', str(gain), '-r', str(SR), '-F', w, font, f], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    a = wavfile.read(w)[1].astype(np.float32) / 32768; o = np.zeros((N, 2), np.float32); k = min(N, len(a)); o[:k] = a[:k]; return o

# ---------- síntese ----------
def T(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, min(hi, 23000)], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def env(d, a, pw=1.0): t = T(d); return np.minimum(1, t / max(a, 1e-4)) * np.maximum(0, 1 - t / d) ** pw
def sweep(x, f0, f1, q=1.2, curve=1.0):
    """Filtro que caminha de f0 a f1."""
    n = len(x); o = np.zeros(n); W = 1024; w = np.hanning(2 * W); z = np.pad(x, (W, 2 * W))
    F = np.fft.rfftfreq(2 * W, 1 / SR) + 1
    for i in range(0, n + W, W):
        k = min(1, i / n) ** curve; f = f0 * (f1 / f0) ** k; s = np.fft.rfft(z[i:i + 2 * W] * w) * np.exp(-(np.log2(F / f) * q) ** 2); y = np.fft.irfft(s); a, b = i - W, i + W; u, v = max(0, a), min(n, b)
        if v > u: o[u:v] += y[u - a:v - a]
    return o
def whoosh(d, f0=300, f1=4000, pk=0.6, q=1.0): t = T(d); k = t / d; e = np.where(k < pk, (k / pk) ** 2.2, np.maximum(0, (1 - k) / (1 - pk)) ** 1.6); return sweep(noise(d), f0, f1, q) * e * 1.6
def boom(d=2.8, f0=120, f1=30, dr=2.0): t = T(d); f = f1 + (f0 - f1) * np.exp(-t * 14); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2 / d * 1.4); x[:int(.03 * SR)] += lp(noise(.03), 2500) * np.linspace(1.6, 0, int(.03 * SR)); return np.tanh(x * dr) * np.minimum(1, (d - t) * 20)
def taiko(f=62, d=1.3, hard=1.0): t = T(d); g = f * (1 + 0.9 * np.exp(-t * 38)); x = np.sin(2 * np.pi * np.cumsum(g) / SR) * np.exp(-t * 5.2) + 0.45 * np.sin(2 * np.pi * np.cumsum(g * 1.59) / SR) * np.exp(-t * 9) + 0.22 * np.sin(2 * np.pi * np.cumsum(g * 2.3) / SR) * np.exp(-t * 14); x += bp(noise(d), 180, 2600 * hard) * np.exp(-t * 55) * 1.3 * hard; return np.tanh(x * 1.7)
def rim(d=.18): t = T(d); return (np.sin(2 * np.pi * 910 * t) * .6 + np.sin(2 * np.pi * 1730 * t) * .4) * np.exp(-t * 60) + bp(noise(d), 1500, 7000) * np.exp(-t * 90) * .8
def clack(d=.35, f=1180): t = T(d); return (np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * f * 2.41 * t) + .3 * np.sin(2 * np.pi * f * 4.2 * t)) * np.exp(-t * 34) * .7 + bp(noise(d), 2500, 9000) * np.exp(-t * 160) * .7
def handclap():
    d = .5; t = T(d); x = np.zeros(len(t)); 
    for o, g in ((0, .8), (.007, .7), (.013, 1)): k = int(o * SR); m = len(t) - k; x[k:] += bp(noise(d), 700, 6500)[:m] * np.exp(-t[:m] * 70) * g
    return x * 2.2 + np.sin(2 * np.pi * 240 * t) * np.exp(-t * 45) * .7
def drop(f=900, d=.5): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * np.minimum(1, t / .05) ** 2)) / SR) * np.exp(-t * 26)
def slash(d=.9, f=2600):
    t = T(d); r = sum(np.sin(2 * np.pi * f * m * t + rng.uniform(0, 6)) * np.exp(-t * (7 + 3 * i)) / (i + 1) for i, m in enumerate((1, 1.52, 2.13, 2.87, 3.71))); w = whoosh(.22, 9000, 2200, .25, .8); r[:len(w)] += w * 2.4; return r * .5
def braam(f=36.7, d=3.2, br=1.0):
    t = T(d); x = sum(signal.sawtooth(2 * np.pi * f * m * (1 + dt) * t + rng.uniform(0, 6)) * g for m, g in ((1, 1), (2, .8), (3, .35), (4, .25)) for dt in (-.006, 0, .007)); y = np.zeros(len(t)); c = 1 - np.exp(-t * 9)
    a, b = lp(x, 420), lp(x, 2400 * br); e = np.exp(-t * 2.3); y = a * (1 - e) + b * e; return np.tanh(y * .42) * c * np.maximum(0, 1 - t / d) ** 1.3
def riser(d, f0=180, f1=5200): t = T(d); k = t / d; x = sweep(noise(d), f0, f1, .9) * k ** 2.4 * 1.2; s = sum(np.sin(2 * np.pi * np.cumsum(110 * m * 2 ** (k * 1.6)) / SR + m) for m in (1, 1.5, 2, 3.01)) * .1 * k ** 3 * (0.7 + .3 * np.sin(2 * np.pi * np.cumsum(4 + 16 * k ** 2) / SR)); return x + s
def fire(d, a=.05): t = T(d); x = lp(noise(d), 700) * 1.6 * (0.7 + .3 * lp(noise(d), 9) * 30); c = (rng.random(len(t)) < 14 / SR) * rng.uniform(.3, 1, len(t)); return (x + bp(np.convolve(c, np.exp(-np.arange(500) / 60), 'same'), 900, 7000) * .7) * env(d, a, .8)
def water(d=.8, big=1.0):
    t = T(d); x = bp(noise(d), 350, 6500) * np.exp(-t * (11 / big)) * np.minimum(1, t / .008) * .9
    for _ in range(int(7 * big)): k = int(rng.uniform(.02, d * .6) * SR); b = drop(rng.uniform(500, 1700), .12); x[k:k + len(b)] += b[:len(x) - k] * rng.uniform(.05, .22)
    return x
def zap(d=.7): t = T(d); g = (np.sin(2 * np.pi * 57 * t + 3 * np.sin(2 * np.pi * 13 * t)) > .1) * 1.0; return hp(noise(d) * g + signal.square(2 * np.pi * 93 * t) * g * .5, 700) * env(d, .002, 1.6) * .8
def clank(f=1900, d=1.1): t = T(d); return sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * (5 + 4 * i)) / (1 + i * .6) for i, m in enumerate((1, 2.76, 5.4, 1.49, 3.93))) * .42 + bp(noise(d), 2000, 12000) * np.exp(-t * 90)
def hit(d=.5): t = T(d); return np.tanh((np.sin(2 * np.pi * np.cumsum(55 + 150 * np.exp(-t * 45)) / SR) * np.exp(-t * 11) * 1.4 + lp(noise(d), 3400) * np.exp(-t * 42) * 1.5) * 1.6)
def heart(): x = np.zeros(int(.55 * SR)); a = lp(taiko(46, .3, .1), 160); x[:len(a)] += a; k = int(.21 * SR); x[k:k + len(a)] += a * .65; return x
def growl(d): t = T(d); x = signal.sawtooth(2 * np.pi * np.cumsum(41 + 5 * np.sin(2 * np.pi * 2.3 * t)) / SR) * (0.6 + .4 * np.sin(2 * np.pi * 27 * t)); return bp(np.tanh(x * 2), 60, 900) * env(d, d * .3, 1)
def glass(f, d): t = T(d); return sum(np.sin(2 * np.pi * f * m * t + 1.5 * np.sin(2 * np.pi * .23 * t * (i + 1))) / (i + 1.5) for i, m in enumerate((1, 2.01, 3.02, 5.03))) * env(d, d * .35, 1) * .4
def wind(d): return sweep(noise(d), 380, 520, 1.4) * (0.6 + .4 * np.sin(2 * np.pi * .17 * T(d))) * env(d, 1.2, .6)

class Bus:
    def __init__(s): s.a = np.zeros((N, 2), np.float32)
    def add(s, t, x, g=1.0, pan=0.0, pan1=None):
        x = np.asarray(x, np.float32); k = int(t * SR); i0 = max(0, -k); k = max(0, k); x = x[i0:][:N - k]
        if x.ndim == 1: q = np.linspace(pan, pan if pan1 is None else pan1, len(x)); x = np.stack([x * np.cos((q + 1) * np.pi / 4), x * np.sin((q + 1) * np.pi / 4)], 1) * 1.2
        s.a[k:k + len(x)] += x * g
def ir(d, bright, pre=.02): n = int(d * SR); t = T(d)[:n]; h = np.stack([rng.standard_normal(n), rng.standard_normal(n)], 1) * np.exp(-6.9 * t / d)[:, None]; h = lp(h, bright, 1) * .75 + lp(h * np.exp(-t * 6)[:, None], 9000, 1) * .35; h = hp(h, 130); h = np.vstack([np.zeros((int(pre * SR), 2)), h]); return h / np.sqrt((h ** 2).sum(0).mean())
def rev(x, h): return np.stack([signal.fftconvolve(x[:, i], h[:, i])[:N] for i in range(2)], 1).astype(np.float32)
