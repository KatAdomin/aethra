#!/usr/bin/env python3
"""Trilha e som do trailer, presos na grade de corte.json. Uso: python3 trilha.py -> dist/trailer/trilha.wav"""
import json, os, struct, subprocess, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile
SR, HERE = 48000, os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../dist/trailer'); TMP = os.path.join(OUT, 'som'); os.makedirs(TMP, exist_ok=True)
C = json.load(open(os.path.join(HERE, 'corte.json'))); BEAT = 60 / C['bpm']; FPS = C['fps']; START, t = {}, 0
for e in C['corte']:
    START.setdefault(e[0], t / FPS); t += round(e[1] * 15)
DUR = t / FPS; N = int((DUR + 3) * SR); rng = np.random.default_rng(7); at = lambda n, d=0: START[n] + d; B = lambda b: b * BEAT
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
    trk = []; T = b'\x00\xff\x51\x03' + struct.pack('>I', int(6e7 / C['bpm']))[1:] + b'\x00\xff\x2f\x00'; trk.append(T)
    for i, q in enumerate(parts):
        ch = i if i < 9 else i + 1; b = b'\x00' + bytes([0xC0 | ch, q.prog]) + b'\x00' + bytes([0xB0 | ch, 7, q.vol]) + b'\x00' + bytes([0xB0 | ch, 10, q.pan]) + b'\x00' + bytes([0xB0 | ch, 11, 127]); last = 0
        for e in sorted(q.ev, key=lambda e: (round(e[0] * 480), e[1])):
            k = round(e[0] * 480); b += var(k - last); last = k
            b += bytes([0x90 | ch, e[2], e[3]]) if e[1] == 1 else bytes([0x80 | ch, e[2], 0]) if e[1] == 0 else bytes([0xB0 | ch, e[2], e[3]]) if e[1] == 2 else bytes([0xE0 | ch, e[2] & 127, e[2] >> 7])
        trk.append(b + b'\x00\xff\x2f\x00')
    f = os.path.join(TMP, name + '.mid'); w = os.path.join(TMP, name + '.wav')
    with open(f, 'wb') as h: h.write(b'MThd' + struct.pack('>IHHH', 6, 1, len(trk), 480) + b''.join(b'MTrk' + struct.pack('>I', len(x)) + x for x in trk))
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

# ---------- composição ----------
S = START; bt = lambda n: S[n] / BEAT; D0 = bt('duelo.h'); LOGO = bt('logo'); TODO = bt('todo')
trem, stac, low, vio = Part(44, 96, 54), Part(48, 108, 50), Part(43, 112, 78), Part(48, 104, 44); horn, bone, tuba, tpt = Part(60, 112, 50), Part(57, 112, 78), Part(58, 112, 66), Part(56, 88, 56); cho, choh = Part(52, 116, 58), Part(52, 104, 70); koto, sham, shaku, bell, harp, cello = Part(107, 118, 46), Part(106, 118, 76), Part(77, 118, 60), Part(14, 96, 64), Part(46, 100, 80), Part(42, 112, 70)
# 1. o tempo parado
trem.swell(0, 18, 20, 74); trem.n(0, 20, ['D5', 'Eb5'], 46); trem.n(8, 12, ['A5'], 40); low.swell(0, 20, 40, 105); low.n(0, 10, ['D2', 'A2'], 60); low.n(10, 10, ['D2', 'Bb2'], 74)
for b, d, k, v in ((1.5, 3.2, 'A5', 74), (4.7, .3, 'Bb5', 60), (5, 3, 'G5', 70), (9, .5, 'D6', 74), (9.5, .5, 'C6', 70), (10, 3.6, 'A5', 78), (14, 2.6, 'Eb5', 70)): shaku.n(b, d, k, v)
for b, k in ((3, 'D3'), (7.3, 'Eb4'), (11.5, 'A3'), (15.4, 'D3')): koto.n(b, 2, k, 58)
cho.swell(14, 20, 30, 120); cho.n(14, 6, ['D3', 'A3', 'Eb4'], 86); choh.swell(16, 20, 10, 118); choh.n(16, 4, ['D5', 'Eb5'], 84)
# 2. a manhã
o = bt('antes.a')
for b, k, v in ((0, 'D4', 84), (0, 'D3', 70), (1, 'A4', 74), (1.667, 'Bb4', 66), (2, 'G4', 78), (3, 'Eb4', 72), (3.667, 'D4', 64), (4, 'A3', 80), (4, 'D5', 84), (5.333, 'C5', 68), (5.667, 'A4', 66), (6, 'Bb4', 82), (7, 'A4', 74), (8, 'G3', 76), (8, 'D4', 78), (9, 'Eb4', 74), (10, 'D4', 66)): koto.n(o + b, 2.4, k, v)
shaku.n(o + 4, 2.7, 'D5', 60); shaku.n(o + 6.8, 2, 'Eb5', 60); low.n(o + 5, 8.2, ['D2'], 60); low.swell(o + 5, o + 13, 10, 118); trem.n(o + 7, 6.2, ['D4', 'Eb4'], 60); trem.swell(o + 7, o + 13, 10, 118); cho.n(o + 9, 4.1, ['D3', 'Eb3'], 80); cho.swell(o + 9, o + 13, 10, 120)
# 3. o trono, as chegadas
o = bt('antes.d'); P = [0, 1.333, 2, 3]
for bar in range(5):
    for q in P: low.n(o + bar * 4 + q, .4, 'D2' if bar < 4 else 'Bb1', 88 + bar * 5)
low.cc(o, 11, 112); cello.n(o + .5, 2.6, 'Eb3', 76); cello.n(o + 3.2, 2.6, 'D3', 78); bone.n(o + 2, 2, ['D2', 'A2'], 62); bone.n(o + 4.2, 1.7, ['Eb2', 'Bb2'], 76); tuba.n(o + 4.2, 1.7, 'Eb1', 80); cho.cc(o, 11, 100); cho.n(o + 4, 2, ['D3', 'Eb3', 'A3'], 66)
e = bt('antes.e'); bone.n(e + .8, 1.1, ['D2', 'A2', 'Eb3'], 104); f = bt('antes.f'); trem.cc(f, 11, 90); trem.n(f, 2, ['C#5', 'D5', 'G#5'], 70); harp.n(f + .3, 1, 'G#5', 70); harp.n(f + .6, 1, 'D6', 60)
g = bt('antes.g'); horn.n(g + 1.1, 1.3, ['D3', 'A3'], 96); horn.n(g + 2.4, .5, ['A3'], 92); h = bt('antes.h'); horn.n(h, 1.3, ['Bb3', 'D3'], 96); horn.n(h + 1.33, .6, 'A3', 92); j = bt('antes.i'); horn.n(j, 1, ['G3', 'Eb3'], 100); horn.n(j + 1, .95, ['A3', 'F3'], 102); k = bt('antes.j'); choh.cc(k, 11, 104); choh.n(k, 3, ['D4', 'A4', 'D5'], 92); horn.n(k, 2.9, ['D3', 'A3', 'D4'], 96); trem.n(k, 3, ['A5', 'D6'], 60); harp.n(k + .1, 2, 'D6', 60); harp.n(k + .43, 2, 'A5', 56); harp.n(k + .76, 2, 'F5', 54)
for i, b in enumerate(np.arange(g + 1, k, 1 / 3)): stac.n(b, .2, ['D3', 'D3', 'A3'][i % 3], 62 + i)
# 4. quatro x quatro
o = bt('duelo.a'); HIT = [o + .95, o + 3, o + 4.95, o + 5.55]
for i, b in enumerate(np.arange(o + 1, bt('duelo.g'), 1 / 3)):
    a = 70 + min(48, i * .8); stac.n(b, .2, (['D3', 'D3', 'A3', 'D3', 'Bb3', 'A3'] if i % 24 < 12 else ['D3', 'D3', 'G3', 'Eb3', 'Eb3', 'G3'])[i % 6], a)
    if b > bt('duelo.b'): vio.n(b, .2, ['D4', 'Eb4', 'D4', 'A4', 'D4', 'Bb4'][i % 6], a); 
    if b > bt('duelo.d'): vio.n(b + 1 / 6, .12, ['D5', 'A4', 'Bb4'][i % 3], a)
for x, ch, v in ((HIT[0], ['D2', 'A2', 'D3'], 112), (HIT[1], ['Bb1', 'F2', 'D3'], 114), (HIT[2], ['Eb2', 'Bb2', 'G3'], 112), (HIT[3], ['Eb2', 'A2', 'G3', 'C#4'], 118)): bone.n(x, .9, ch, v, 0); tuba.n(x, .9, ch[0], v, 0); horn.n(x, .9, [p(q) + 12 for q in ch[1:]], v - 10, 0)
o = bt('duelo.b')
for i, (r, c) in enumerate((('D2', ['D3', 'A3', 'D4']), ('F2', ['F3', 'A3', 'C4']), ('G2', ['G3', 'Bb3', 'D4']), ('A2', ['A3', 'C#4', 'E4']))): low.n(o + i * 2, 1.9, r, 108); bone.n(o + i * 2, 1.7, c, 92 + i * 6); horn.n(o + i * 2, 1.7, [p(q) + (0 if i < 2 else 12) for q in c[1:]], 90 + i * 7); cho.cc(o + i * 2, 11, 90 + i * 10); cho.n(o + i * 2, 1.9, c, 84 + i * 10)
cho.n(o + 7.2, .75, ['A3', 'C#4', 'E4', 'Bb4'], 120)
# 5. a queda e os mundos: a palma do Todo troca o tom
THEME = [(0, 1.5, 'D4'), (1.5, .5, 'A4'), (2, 2, 'A4'), (4, 1.33, 'Bb4'), (5.33, .67, 'A4'), (6, 1, 'G4'), (7, 1, 'A4'), (8, 1.5, 'D5'), (9.5, .5, 'C5'), (10, 2, 'Bb4'), (12, 1, 'G4'), (13, 1, 'F4'), (14, 1, 'Eb4'), (15, 1, 'C#4')]; CH = [('D2', ['D3', 'A3', 'F4']), ('Bb1', ['D3', 'Bb3', 'F4']), ('G1', ['D3', 'Bb3', 'G4']), ('Eb2', ['Eb3', 'Bb3', 'G4'])]; RIFF = ['D4', None, 'D4', 'A4', None, 'G4', 'D4', 'Eb4', 'D4', None, 'C4', 'D4']
def groove(b0, nb, tr=0, full=True, lead='horn', sh=True, start=0):
    for b in np.arange(0, nb, 1 / 3):
        i = round(b * 3) + start * 3; r, c = CH[(i // 12) % 4]; acc = 18 if i % 6 in (0, 5) else 0; stac.n(b0 + b, .2, p(c[[0, 0, 1, 0, 2, 1][i % 6]]) + tr, 92 + acc); vio.n(b0 + b, .18, p(c[[2, 1, 2, 0, 2, 1][i % 6]]) + 12 + tr, 84 + acc)
        q = RIFF[i % 12]
        if sh and q: sham.n(b0 + b, .3, p(q) + tr, 104 + acc); sham.n(b0 + b, .3, p(q) + 12 + tr, 88 + acc)
        if i % 12 == 0 or b == 0: L = min(4 - (i % 12) / 3, nb - b); low.n(b0 + b, L * .96, p(r) + tr, 112); tuba.n(b0 + b, L * .9, p(r) + tr, 100); cho.cc(b0 + b, 11, 118); cho.n(b0 + b, L * .97, [p(x) + tr for x in c], 104 if full else 84); choh.cc(b0 + b, 11, 112); choh.n(b0 + b, L * .97, [p(c[2]) + 12 + tr], 96 if full else 74); bone.n(b0 + b, min(L, 1.3), [p(c[0]) + tr, p(c[1]) + tr], 106)
    for b, d, k in THEME:
        b -= start
        if -d < b < nb and b >= 0: d = min(d, nb - b); horn.n(b0 + b, d * .95, [p(k) + tr, p(k) - 12 + tr], 114); (tpt.n(b0 + b, d * .95, p(k) + 12 + tr, 96) if full else None)
c1, c2, mz = bt('mundos.palma1') + 1, bt('mundos.palma2') + 1, bt('mosaico')
groove(D0, 12); 
for q in (c1, c2): stac.n(q - .33, .2, 'A3', 90)
groove(c1, 8, 3, True); groove(c2, mz - c2, 5, True)
# 6. os 41
for i, (r, c) in enumerate((('Bb1', ['D3', 'Bb3', 'F4']), ('C2', ['E3', 'G3', 'C4']), ('D2', ['F3', 'A3', 'D4']), ('E2', ['E3', 'A3', 'C#4']))): b = mz + i * 2; low.n(b, 1.95, r, 112); tuba.n(b, 1.9, r, 100); cho.cc(b, 11, 104 + i * 7); cho.n(b, 1.95, c, 100 + i * 6); choh.n(b, 1.95, [p(c[1]) + 12, p(c[2]) + 12], 92 + i * 9); horn.n(b, 1.9, c, 100 + i * 6); tpt.n(b, 1.9, p(c[2]) + 12, 80 + i * 10); bone.n(b, 1.9, [p(x) - 12 for x in c[:2]], 104)
for i, b in enumerate(np.arange(mz, mz + 8, 1 / 3)): stac.n(b, .2, ['D3', 'A3', 'D4', 'F4', 'D4', 'A3'][i % 6], 88 + i); vio.n(b, .2, ['A4', 'D5', 'F5', 'A5', 'F5', 'D5'][i % 6], 84 + i)
# 7. o branco, os dois
o = bt('fim.a'); shaku.n(o + 3.2, .4, 'A5', 74); shaku.n(o + 3.6, 3.4, 'D6', 80); koto.n(o + 3, 3, 'D3', 72); koto.n(o + 4.5, 2, 'Eb4', 58)
b = bt('fim.b'); choh.cc(b, 11, 92); choh.n(b, 3, ['D5', 'A5', 'E6'], 84); harp.n(b, 2, 'D6', 70); harp.n(b + .33, 2, 'E6', 64); harp.n(b + .66, 2, 'A6', 60); trem.cc(b, 11, 70); trem.n(b, 3, ['D6', 'E6'], 56)
c = bt('fim.c'); cho.cc(c, 11, 110); cho.n(c, 3, ['D2', 'Eb2', 'A2'], 104); bone.n(c, 2.8, ['D2', 'Eb2'], 92); low.n(c, 3, ['D1', 'D2'], 100)
d = bt('dominios')
for i, b in enumerate(np.arange(d, d + 4.9, 1 / 3)): v = 70 + i * 3.6; stac.n(b, .2, ['D3', 'Eb3', 'D3', 'A3', 'Bb3', 'A3'][i % 6], v); vio.n(b, .2, ['D5', 'Eb5', 'A5'][i % 3], v)
cho.swell(d, d + 5, 60, 127); choh.swell(d, d + 5, 60, 127); cho.n(d, 4.9, ['D3', 'Eb3', 'A3'], 108); choh.n(d, 4.9, ['D5', 'E5', 'A5'], 104); horn.n(d + 1, 3.9, ['A3', 'D4', 'Eb4'], 100); horn.swell(d + 1, d + 4.9, 40, 127); bone.n(d + 1, 3.9, ['D2', 'A2'], 100); low.n(d, 4.9, ['D2'], 110)
# 8. o nome
o = LOGO; q = [('D2', ['D3', 'A3', 'D4', 'F4'], 0, 3), ('Bb1', ['D3', 'Bb3', 'F4'], 3, 2), ('G1', ['D3', 'Bb3', 'G4'], 5, 2), ('D2', ['D3', 'A3', 'D4', 'F#4'], 7, 5.5)]
for x in (cho, choh, horn): x.cc(o, 11, 122)
for r, ch, b, l in q: low.n(o + b, l * .97, r, 116); tuba.n(o + b, l * .95, r, 108); cho.n(o + b, l * .97, ch, 116); choh.n(o + b, l * .97, [p(ch[-1]) + 12, p(ch[1]) + 12], 104); bone.n(o + b, l * .9, [p(ch[0]) - 12, p(ch[0]), p(ch[1])], 112)
for b, l, k in ((0, 1.5, 'D4'), (1.5, .5, 'A4'), (2, 1, 'A4'), (3, 1, 'Bb4'), (4, 1, 'D5'), (5, 1, 'C5'), (6, 1, 'Bb4'), (7, 5, 'A4')): horn.n(o + b, l * .96, [k, p(k) - 12], 118); tpt.n(o + b, l * .96, p(k) + 12, 104)
for x in (cho, choh, horn, low, trem): x.swell(o + 9, o + 12.5, 118, 20)
for b, k in ((8, 'D5'), (9, 'A5'), (9.667, 'Bb5'), (10, 'A5'), (11, 'D6')): koto.n(o + b, 3, k, 82)
# 9. o intruso
for b, k, v in ((2.4, 'D4', 96), (2.733, 'D4', 80), (3.067, 'G#4', 100), (4.0, 'D4', 92), (4.333, 'C4', 84), (4.667, 'D4', 96), (6.6, 'D4', 110), (6.6, 'D5', 100)): sham.n(TODO + b, .4, k, v)
print('partitura pronta')
orq = [render('cordas', [trem, stac, low, vio, cello], gain=.8), render('metais', [horn, bone, tuba, tpt], gain=.8), render('coro', [cho, choh], gain=.9), render('japao', [koto, sham, shaku, bell, harp], SF2, .9)]
print('instrumentos', [round(float(np.abs(x).max()), 2) for x in orq])

# ---------- percussão ----------
dr, sub, fx, dry = Bus(), Bus(), Bus(), Bus()
def ens(b, g=1.0, big=True, f=60):
    for i in range(4 if big else 2): dr.add(B(b) + rng.uniform(0, .014), taiko(f * rng.uniform(.93, 1.08), 1.4), g * .38, rng.uniform(-.7, .7))
for b, g in ((2, .3), (6, .34), (10, .4), (14, .5), (17, .55)): sub.add(B(b), heart(), g * 1.4)
o = bt('antes.d')
for bar in range(3): ens(o + bar * 4, .5 + .1 * bar, True, 50); ens(o + bar * 4 + 1.333, .28, False, 50)
o = bt('antes.g')
for i, b in enumerate(np.arange(o + 1, bt('duelo.a'), 1)): ens(b, .5 + i * .05, True, 56); ens(b + .667, .3, False, 74)
for i, b in enumerate(HIT): ens(b, 1.1, True, 48); sub.add(B(b), boom(2.4, 110, 32), .75); fx.add(B(b), braam(36.7 if i < 2 else 38.9, 2.6), .34)
for i, b in enumerate(np.arange(HIT[3] + .8, bt('duelo.b'), 1 / 3)): ens(b, .35 + i * .05, False, 80)
o = bt('duelo.b'); 
for i, b in enumerate(np.arange(o, bt('duelo.g'), 1 / 3)): k = i / 24; acc = i % 6 in (0, 2, 5); ens(b, (.75 if acc else .32) * (.7 + .5 * k), acc, 58 if acc else 88)
for i, b in enumerate(np.arange(o + 6, bt('duelo.g'), 1 / 6)): dr.add(B(b), rim(), .2 + .035 * i, rng.uniform(-.6, .6))
def beat(b0, nb, g=1.0):
    PT = [1.25, 0, .5, .9, 0, .75, 1.1, .4, 0, .9, .45, .7]
    for i in range(int(round(nb * 3))):
        v = PT[i % 12]; b = b0 + i / 3
        if v: ens(b, v * g, v > .6, 54 if v > .85 else 76)
        dr.add(B(b), rim(), (.32 if i % 3 == 0 else .17) * g, .5 if i % 2 else -.5)
        if i % 12 == 0: sub.add(B(b), boom(1.7, 105, 34), .62 * g)
beat(D0, 12, 1.05); beat(c1, 8, 1); beat(c2, mz - c2, 1.05)
for i in range(24): ens(mz + i / 3, .5 + i * .03, i % 3 == 0, 60 if i % 3 == 0 else 86)
# 41 estalos de madeira, cada vez mais perto
MOS = [mz + 6.4 * (i / 41) ** .8 for i in range(41)]
for i, b in enumerate(MOS): dry.add(B(b), clack(.3, 900 + i * 22), .3 + .005 * i, -.8 + 1.6 * (i % 14) / 13)
o = bt('dominios')
for i, b in enumerate(np.arange(o + 1, o + 4.9, 1 / 3)): ens(b, .4 + i * .06, i % 3 == 0, 58)
for b, g in ((0, 1.6), (3, .9), (5, .9), (7, 1.35), (7.667, .5), (8, .4)): ens(LOGO + b, g, True, 46); sub.add(B(LOGO + b), boom(3.4 if g > 1 else 2, 115, 29), g * .62)

# ---------- efeitos ----------
A = lambda n, d, x, g=1., pan=0., p1=None: fx.add(at(n, d), x, g, pan, p1)
g = 'gelo.a'; fx.add(0, wind(12.6), .2); A(g, 0, glass(587, 3.4), .3, -.5, .2); A(g, .3, lp(zap(3), 900), .14, -.3); A(g, 2.2, lp(growl(2.6), 420), .4, .4); A(g, 3.6, lp(fire(4.2, 1.4), 520), .9, -.4, .5); A(g, 6.6, lp(growl(2), 300), .3, .4); A(g, 8.6, glass(1244, 2.2), .22, .5, -.3); A(g, 9.6, clank(2300, 1.8) * .5, .3, -.3); A(g, 9.6, glass(1864, 2), .2, -.2); A(g, 10.4, riser(2.1), .75); sub.add(10.4, growl(2.1), .5); fx.add(12.5 - 1.2, whoosh(1.2, 200, 7000, .98), .6)
dry.add(at('preto', .02), drop(700, .5), .3); sub.add(at('preto', 0), boom(1.6, 90, 28), .55)
a = 'antes.a'; A(a, 0, wind(10), .34); 
for k in (.6, 1.9, 3.3, 4.4): A(a, k, drop(rng.uniform(700, 1100)), .16, rng.uniform(-.7, .7))
A(a, 1.2, lp(whoosh(7, 90, 420, .97, .8), 900), 1.1); A(a, 1.4, lp(growl(6.5), 200), .55); sub.add(at('antes.b'), heart(), .9); sub.add(at('antes.b', .95), heart(), 1.1)
cl = at('antes.c', .42); sub.add(cl, boom(4.5, 130, 27, 3), 1.25); fx.add(cl, hit(.8), .8); fx.add(cl, water(2.6, 3), .8); fx.add(cl, braam(36.7, 3.6), .4); fx.add(cl - .9, whoosh(.95, 200, 3000, .95), .7)
A('antes.d', 0, lp(fire(4), 700), .28); A('antes.d', 2.2, growl(1.3), .3, .1)
A('antes.e', .5, hit(.6), .7); A('antes.e', .5, fire(1.4, .01), 1.6, .1); A('antes.e', .35, whoosh(.35, 200, 2400), .5); A('antes.f', .3, sweep(noise(.8), 500, 2300, 3) * env(.8, .3), .7); A('antes.f', .35, growl(.8), .3)
for i in range(7): A('antes.f', .36 + i * .055, clack(.08, 420 + i * 60), .35, -.3)
A('antes.g', .55, whoosh(.3, 400, 5000, .9), .5); A('antes.g', .7, hit(), .8); A('antes.g', .7, zap(1), .35); A('antes.g', .7, water(.9, 1.4), .5); A('antes.h', .02, water(1, 1.4), .55); A('antes.h', .05, lp(growl(1.2), 500), .5); A('antes.h', .4, water(.9, 1.2), .45, -.5)
A('antes.i', 0, whoosh(.26, 6000, 400, .85), .7); A('antes.i', .25, hit(.7), 1); A('antes.i', .25, water(1.3, 2.4), .8); A('antes.i', .27, clank(1700), .32, -.2); A('antes.i', .85, clank(2600, .7), .2, .2); A('antes.j', 0, glass(880, 1.9), .3); A('antes.j', 1.2, drop(620), .4); A('antes.j', 1.25, water(.8, .5), .2)
for b in HIT[:2]: fx.add(B(b) - .02, water(1.8, 3), .7, -.4 if b == HIT[0] else .4)
for b in HIT[2:]: fx.add(B(b) - .06, slash(1.4, 2100), .6, -.5, .5)
for n, L in (('duelo.b', 9), ('duelo.c', 9), ('duelo.d', 4), ('duelo.e', 4)):
    for i in range(L): A(n, i * .16 if n < 'duelo.d' else i * .16, water(.4, .8), .3, rng.uniform(-.6, .6))
A('duelo.d', 0, whoosh(.6, 300, 3000, .4), .5, -.8, .8); A('duelo.e', .1, whoosh(.5, 500, 6000, .8), .6, -.6, .6); A('duelo.e', .1, zap(.6), .3); A('duelo.f', .15, whoosh(.4, 200, 1800, .9), .5); fx.add(at('duelo.b', 1.2), riser(at('duelo.g') - at('duelo.b', 1.2)), .8)
sub.add(at('duelo.g', .06), heart(), 1.5); sub.add(at('duelo.g', .64), heart(), 1.5); dry.add(at('duelo.g', .93), slash(1.2, 3400), .5, -.3, .3); fx.add(at('duelo.g', .05), glass(1760, 1.2), .16)
h = at('duelo.h', .08); sub.add(h, boom(5, 150, 26, 3.4), 1.5); fx.add(h, hit(.9), 1.5); fx.add(h, braam(36.7, 3.8, 1.5), .8); fx.add(h, water(3, 4), 1); fx.add(h, fire(2.2, .01), 1.4, .4); fx.add(h, hp(noise(2.4), 3000) * env(2.4, .001, 3), .22)
def punch(n, d, k=1, x=None, pan=0): A(n, d - .16, whoosh(.18, 500, 4000, .9), .5 * k); A(n, d, hit(), 1.0 * k, pan); (A(n, d, x, .5 * k, pan) if x is not None else None)
punch('duelo.i', .13, .9, water(.7)); punch('duelo.i', .45, .8, zap(.5), .2); A('duelo.i', .6, slash(.6, 2900), .5, .5, -.4); punch('duelo.i', .93, .9, water(.8, 1.4)); punch('duelo.i', 1.32, 1.5, water(1.6, 3)); sub.add(at('duelo.i', 1.32), boom(1.8), .8)
A('duelo.j', .42, clank(1500, 1), .9, -.3); punch('duelo.j', .42, .9); A('duelo.j', .44, whoosh(.2, 7000, 2000, .3), .7, -.5, .6); 
for i in range(4): A('duelo.j', .56 + i * .025, clank(2100 + i * 160, .5), .35, .4)
punch('duelo.j', .58, 1.1, zap(.6), .3); A('duelo.k', 0, fire(1.1, .05), 1.8, .5, -.3); A('duelo.k', .3, growl(.7), .8, -.6, .3); punch('duelo.k', .85, 1.2, water(1.2, 2), .3)
A('duelo.l', 0, sweep(noise(.4), 200, 1400, 1.5) * env(.4, .2), 1.4, .7, -.2); A('duelo.l', .36, glass(1320, .8), .5, -.2); A('duelo.l', .36, clack(.2, 500), .6); A('duelo.l', .55, whoosh(.4, 200, 6000, .95), .7); punch('duelo.l', .95, 1.3, zap(.7)); sub.add(at('duelo.l', .95), boom(1.8, 140, 34), .8)
W = lambda n, d, x, g=1., pan=0., p1=None: A('mundos.' + n, d, x, g, pan, p1)
for n in ('palma1', 'palma2'): k = at('mundos.' + n, .585); dry.add(k, handclap(), 1.5); fx.add(k, handclap(), .9); sub.add(k, boom(1, 160, 50), .4); fx.add(k + .01, whoosh(.3, 6000, 500, .1), .5)
W('maki', 0, slash(1, 2300), .7, -.7, .7); W('maki', .35, slash(.7, 3100), .4, .7, -.7); 
for i in range(9): W('maki', .5 + i * .055, clack(.1, 380 + rng.uniform(0, 300)), .3, rng.uniform(-.8, .8))
W('yuuta', 0, lp(growl(1.2), 700), .7); W('yuuta', .05, glass(740, 1.2), .3); W('kashimo', 0, zap(1), .9); W('kashimo', 0, hit(.7), .9); W('kashimo', .9, zap(.5), .7); W('kashimo', .9, hit(), .8)
W('inumaki', .05, braam(55, 1.2, 1.8), .55); W('inumaki', .75, hit(.8), 1.1); W('inumaki', .75, noise(.9) * env(.9, .001, 3) * .5, .5)
W('geto', 0, growl(1.1), .9, -.6, .7); W('geto', .75, whoosh(.5, 300, 4000), .6); W('nanami', .1, clank(1300, .6), .4); W('nanami', .72, slash(.8, 2000), .8, -.6, .6); W('nanami', .75, hit(.6), 1); W('higuruma', .1, whoosh(.33, 200, 2600, .95), .9); W('higuruma', .4, hit(1), 1.5); W('higuruma', .4, clack(.5, 210), 1.3); sub.add(at('mundos.higuruma', .4), boom(1.8, 120, 30), .8)
W('ishigori', 0, whoosh(1.2, 5000, 300, .1), 1); W('ishigori', 0, zap(1), .6); W('ishigori', .05, boom(1.2, 220, 60), .6); W('dagon', 0, water(1.3, 4), 1.2); W('dagon', 0, lp(noise(1.2), 500) * env(1.2, .5), 1.2); W('toji', .05, slash(.6, 2700), .8, -.5, .5); W('toji', .12, hit(), .7)
t = T(.62); W('gakuganji', 0, np.tanh(sum(signal.sawtooth(2 * np.pi * 73.4 * m * t) for m in (1, 1.5, 2, 3)) * 3) * env(.62, .003, .5), .42)
for i in range(10): W('hakari', i * .05, glass(1568 * 2 ** (rng.integers(0, 5) / 5), .3) * 1.5, .4, rng.uniform(-.7, .7))
W('junpei', 0, water(.7, 2), .7); W('momo', 0, whoosh(.4, 500, 5000), .9, -.8, .8); W('mai', .02, hit(.4), 1.2); W('mai', .02, hp(noise(.4), 1200) * env(.4, .001, 4), .6); W('yuki', 0, clank(1000, .6), .5); W('yuki', 0, hit(), .9); W('hazenoki', 0, hit(.6), 1.1); W('hazenoki', 0, fire(.6, .01), 1.2); W('panda', 0, hit(.4), 1); W('uraume', 0, glass(2093, .5), .7); W('uraume', 0, clank(3100, .5), .4); W('choso', 0, whoosh(.3, 6000, 900, .2), .9); W('hana', 0, glass(1175, .7), .7)
fx.add(at('mosaico') - .5, whoosh(.5, 300, 6000, .95), .6); fx.add(B(mz + 5), riser(B(3)), .9)
dry.add(at('fim.a', .0), clack(.4, 700), .5); fx.add(at('fim.a'), wind(3.4), .12); dry.add(at('fim.a', 1.87), drop(820, .6), .42); fx.add(at('fim.a', 1.87), drop(820, .6), .7)
A('fim.b', 0, glass(1174, 1.9), .4); A('fim.b', 1.0, whoosh(.9, 300, 8000, .5), .35); sub.add(at('fim.b'), boom(2.4, 80, 36), .7); A('fim.c', 0, growl(1.8), .8); sub.add(at('fim.c'), boom(2.4, 90, 28), .9); A('fim.c', .9, slash(.9, 1900), .4, .6, -.5)
dd = at('dominios'); fx.add(dd, slash(1.8, 1700), .9, -.8, .8); sub.add(dd, boom(3, 130, 28), 1.1); fx.add(dd, hit(.8), 1); fx.add(dd + .3, riser(at('logo') - dd - .42), 1.1); fx.add(dd + .3, zap(2.4) * .6, .3, -.7); fx.add(dd + .3, fire(2.6, 1.2), .9, .7)
L = at('logo'); dry.add(L - .1, slash(1.6, 2500), .8, .7, -.7); sub.add(L, boom(6, 160, 25, 3.6), 1.6); fx.add(L, hit(1), 1.6); fx.add(L, braam(36.7, 4.6, 1.5), .85); fx.add(L, hp(noise(3), 3500) * env(3, .001, 3), .25)
for i in range(6): dry.add(L + .5 + i * .104, clack(.25, 760), .32, -.6 + i * .2)
fx.add(B(LOGO + 7) - .5, whoosh(.5, 300, 5000, .95), .4)
z = at('todo'); k1, k2 = z + 20 / FPS, z + 75 / FPS
for k in (k1, k2): dry.add(k, handclap(), 1.7); fx.add(k, handclap(), .9); dry.add(k + .02, whoosh(.16, 3000, 700, .2), .5)
dry.add(k2 + .04, clack(.4, 700), .7); ens((z + 100 / FPS) / BEAT, .9, True, 50); ens((z + 105 / FPS) / BEAT, 1.2, True, 46); sub.add(z + 105 / FPS, boom(1.8, 100, 32), .7)

# ---------- mixagem ----------
hall, room = ir(3.6, 3800), ir(1.1, 5500, .008); st, br, co, jp = orq
br = br + np.tanh(br * 3) * .12
st, br, co = st * 2.4, br * .74, co * 1.75; gr = np.interp(np.arange(N) / SR, [0, 46.2, 46.3, 76, 76.3], [1.35, 1.35, 2.3, 2.3, 1.35])[:, None]; mus = hp(st, 38) + hp(br, 45) + co + jp * gr; mr = rev(st * .34 + br * .32 + co * .5 + jp * .42, hall) * .55
drm = dr.a * .9 + rev(dr.a, hall) * .2; sfx = fx.a * .6 + rev(fx.a, hall) * .17 + rev(fx.a, room) * .12 + dry.a * .62 + rev(dry.a, hall) * .13; low_ = lp(sub.a, 180) * .5 + sub.a * .15
# os graves abrem espaço na música
def ducker(x, amt):
    k = 480; e = np.maximum.reduceat(np.abs(x).max(1), np.arange(0, len(x), k)); o = np.zeros(len(e)); v = 0.; c = np.exp(-.01 / .2)
    for i, q in enumerate(e): v = max(q, v * c); o[i] = v
    return (1 - amt * np.clip(np.interp(np.arange(len(x)), np.arange(len(o)) * k, o), 0, 1))[:, None]
mix = (mus + mr) * ducker(low_ + sfx * .5, .42) + drm + sfx + low_
if '-v' in sys.argv:
    db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
    for i in range(0, int(DUR), 5): q = slice(i * SR, (i + 5) * SR); print(f'{i:3d}s ' + '  '.join(f'{n} {db(x[q]):6.1f}' for n, x in (('cordas', st), ('metais', br), ('coro', co), ('japao', jp), ('| musica', mus + mr), ('tambor', drm), ('efeitos', sfx), ('grave', low_))))
# volume da cena: baixo no quieto, cheio na queda
G = [(0, 1.05), (12.4, 1.3), (12.5, 1), (13, 1.25), (21, 1.35), (22, 1.1), (35, 1), (40, .95), (45, .92), (46.2, .95), (46.25, .86), (71, .84), (76, .84), (76.25, 1.3), (83, 1.2), (86.2, .9), (86.25, .95), (95, 1.1), (100, 1.1), (104, 1)]
mix *= np.interp(np.arange(N) / SR, *zip(*G))[:, None]
for a_, b_ in ((12.5, .05), (at('duelo.g'), .05), (at('fim.a'), .06)):  # silêncios de verdade: a cauda some
    i = int(a_ * SR); n = int(b_ * SR); L_ = int(.55 * SR); keep = (sub.a * .5 + dry.a * .62 + rev(dry.a, hall) * .13)[i:i + L_ * 2] + fx.a[i:i + L_ * 2] * .5; f = np.concatenate([np.linspace(1, .12, n), np.linspace(.12, 1, L_ * 2 - n)])[:, None]; mix[i:i + L_ * 2] = mix[i:i + L_ * 2] * f + keep * (1 - f)
mix = hp(mix, 24); mix /= np.percentile(np.abs(mix), 99.5) * 1.55
def limit(x, c=.86):
    k = 96; e = np.abs(x).max(1); e = np.maximum.reduceat(e, np.arange(0, len(e), k)); g = np.minimum(1, c / np.maximum(e, 1e-6)); from scipy.ndimage import minimum_filter1d, uniform_filter1d; g = uniform_filter1d(minimum_filter1d(g, 13), 9); return x * np.interp(np.arange(len(x)), np.arange(len(g)) * k + k / 2, g)[:, None]
mix = limit(np.where(np.abs(mix) > .7, np.sign(mix) * (.7 + np.tanh((np.abs(mix) - .7) / .6) * .6), mix)); mix = np.clip(mix, -.9, .9); e = int(DUR * SR); f = int(.35 * SR); mix = mix[:e]; mix[-f:] *= np.linspace(1, 0, f)[:, None]
wavfile.write(os.path.join(OUT, 'trilha.wav'), SR, (mix * 32767).astype(np.int16)); json.dump({'mosaico': [B(b) for b in MOS]}, open(os.path.join(OUT, 'mosaico.json'), 'w'))
for i in range(0, int(DUR), 5): x = mix[i * SR:(i + 5) * SR]; print(f'{i:3d}s rms {20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9):6.1f} dB  pico {np.abs(x).max():.2f}')
