"""Faz a TV cantar: cada sílaba do letra.json tem fonemas, nota e duração. Sai um wav por verso e o movimento da boca (boca.json).
A voz é o MBROLA brasileiro; o corpo por baixo é um vocoder afinado na mesma nota (é ele que dá o som de "televisão que canta")."""
import json, os, re, subprocess, sys, numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt, sosfiltfilt
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(H, '../../dist/tv/voz'); os.makedirs(OUT, exist_ok=True)
J = json.load(open(H + '/letra.json')); SR = 48000; Q = 60 / J['bpm'] / 4; BAR = 16 * Q
VOW = {'a': (1, .62), '@': (.7, .55), 'am': (.8, .55), 'an': (.8, .5), 'e': (.6, .85), 'ee': (.8, .85), 'em': (.5, .85), 'i': (.38, 1), 'im': (.32, .95), 'o': (.72, .34), 'oo': (.95, .42), 'om': (.6, .32), 'u': (.36, .24), 'um': (.32, .24)}
CON = {'p': 70, 'b': 55, 't': 62, 'd': 48, 'k': 70, 'g': 50, 'f': 85, 'v': 55, 's': 95, 'z': 65, 'x': 90, 'j': 60, 'm': 60, 'n': 52, 'nh': 60, 'l': 52, 'lh': 58, 'r': 34, 'rr': 70, 'r2': 45, 's2': 80, 'w': 48, 'y': 48}
SHUT = {'m': 0, 'p': 0, 'b': 0, 'f': .12, 'v': .12}
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def notes(s):
    out, t = [], 0
    for w in re.findall(r'[^:|]+:[^\s|]+', s.replace('|', ' ')):
        ph, *r = w.strip().split(':')
        if ph.strip() == '-': t += float(r[0]); continue
        p, d = r; out.append((ph.split(), float(p), t * Q, float(d) * Q)); t += float(d)
    return out
def mb(db, pho, ratio):
    p = subprocess.run(['mbrola', '-e', f'/usr/share/mbrola/{db}/{db}', '-', '-.wav'], input=pho.encode(), capture_output=True); raw = p.stdout; i = raw.find(b'data'); x = np.frombuffer(raw[i + 8:len(raw) - (len(raw) - i - 8) % 2], np.int16).astype(float) / 32768
    if p.stderr and b'Fatal' in p.stderr: print('mbrola:', p.stderr[:160])
    sr = int.from_bytes(raw[24:28], 'little'); from math import gcd; a, b = SR, int(round(sr * ratio)); g = gcd(a, b); return resample_poly(x, a // g, b // g)   # ratio > 1: garganta menor, voz mais fina, mesma nota
def sing(N, voice, tr=0, det=0, late=0):
    """Vogal cai no tempo; a consoante vem antes, roubando da vogal anterior."""
    V = J['vozes'][voice]; r = V['r']; L, mouth = [], []; cur = 0
    def put(ph, d, pts=''): nonlocal cur; L.append(f'{ph} {d * r * 1000:.1f} {pts}'); mouth.append((cur, ph)); cur += d
    lead = .2; put('_', lead + N[0][2] - sum(CON[c] for c in N[0][0][:nuc(N[0][0])]) / 1000 if N[0][2] or 1 else lead)
    for i, (ph, m, t, d) in enumerate(N):
        k = nuc(ph); 
        for c in ph[:k]: put(c, CON[c] / 1000, f'50 {hz(m + tr + det) / r:.1f}' if c in 'bdgvzjmnlr' else '')
        coda = [CON[c] / 1000 for c in ph[k + 1:]]; end = t + d + lead; nxt = N[i + 1] if i + 1 < len(N) else None
        if nxt and abs(nxt[2] - t - d) < 1e-6: end -= sum(CON[c] for c in nxt[0][:nuc(nxt[0])]) / 1000
        else: end -= .04
        dv = max(.045, end - cur - sum(coda)); f = hz(m + tr + det) / r; P = [(0, f * 2 ** (-.45 / 12)), (min(40, 5 / dv), f)]
        if dv > .33:
            a = .22
            while a < dv: P.append((a / dv * 100, f * 2 ** (.28 * np.sin((a - .22) * 2 * np.pi * 5.4) * min(1, (a - .2) * 3) / 12))); a += .046
        else: P.append((100, f))
        if ph[k] in ('i','u') and False: pass
        put(ph[k], dv, ' '.join(f'{a:.0f} {b:.1f}' for a, b in P))
        for c, dc in zip(ph[k + 1:], coda): put(c, dc, f'50 {f:.1f}')
        if not nxt or nxt[2] - t - d > 1e-6: put('_', (nxt[2] - sum(CON[c] for c in nxt[0][:nuc(nxt[0])]) / 1000 + lead - cur) if nxt else .3)
    x = mb(V['db'], '\n'.join(L) + '\n', r); return x[int(lead * SR):], [(round(a - lead, 3), p) for a, p in mouth]
def nuc(ph):
    v = [i for i, p in enumerate(ph) if p in VOW]
    if len(v) == 1: return v[0]
    return max(v, key=lambda i: VOW[ph[i]][0]) if v else (_ for _ in ()).throw(ValueError(ph))
for v in ('i', 'u'): CON[v] = 45
CON.update({'e': 50, 'a': 50, 'o': 50, 'ee': 50})
def bands(n=22, lo=110, hi=9500): e = np.geomspace(lo, hi, n + 1); return [butter(3, [a / (SR / 2), b / (SR / 2)], 'band', output='sos') for a, b in zip(e, e[1:])]
B = bands(); LP = butter(2, 38 / (SR / 2), output='sos')
def vocode(x, car):
    n = min(len(x), len(car)); x, car = x[:n], car[:n]; y = np.zeros(n)
    for s in B: e = np.maximum(0, sosfiltfilt(LP, np.abs(sosfilt(s, x)))); c = sosfilt(s, car); y += c / (np.sqrt(np.mean(c ** 2)) + 1e-6) * e
    return y
def carrier(N, n, ivs, tr=0):
    y = np.zeros(n); rng = np.random.default_rng(3)
    for ph, m, t, d in N:
        a, b = int(max(0, t - .1) * SR), min(n, int((t + d + .05) * SR)); k = b - a
        if k <= 0: continue
        T = np.arange(k) / SR; w = np.zeros(k)
        for iv in ivs:
            for c in (-.09, 0, .1): f = hz(m + tr + iv + c); w += 2 * ((T * f + rng.random()) % 1) - 1
        g = np.minimum(1, np.minimum(T / .012, (k / SR - T) / .02)); y[a:b] += w * g
    return y + rng.standard_normal(n) * .22
norm = lambda x, p=.8: x / (np.max(np.abs(x)) + 1e-9) * p
def polish(x):
    x = sosfilt(butter(2, 95 / (SR / 2), 'high', output='sos'), x); hi = sosfilt(butter(2, [2600 / (SR / 2), 7000 / (SR / 2)], 'band', output='sos'), x); x = x + .55 * np.tanh(hi * 3) * .6   # presença
    e = np.sqrt(np.maximum(1e-8, sosfiltfilt(LP, x ** 2))); return norm(x * (e + .02) ** -.38)   # segura os picos e levanta o resto
ALVO = sys.argv[1:]; boca = json.load(open(H + '/boca.json')) if ALVO else {}   # cantor.py id1 id2: refaz só esses
for v in J['versos']:
    if ALVO and v['id'] not in ALVO: continue
    if 'fala' in v:
        V = J['vozes'][v['de']]; txt = subprocess.run(['espeak-ng', '-v', f"mb-{V['db']}", '-q', '--pho', v['fala']], capture_output=True, text=True).stdout; rows = [l.split() for l in txt.splitlines() if l.strip() and l[0] != ';']; rows = [r for r in rows if len(r) > 1]
        while rows and rows[-1][0] == '_': rows.pop()
        rows = [r if r[0] != '_' else ['_', str(min(60, float(r[1])))] for r in rows]; tot = sum(float(r[1]) for r in rows); k = v['seg'] * 1000 / tot; f0 = np.mean([float(r[i]) for r in rows for i in range(3, len(r), 2)] or [v['pit']]); L, m, c = [], [], 0
        for r in rows: L.append(' '.join([r[0], f"{float(r[1]) * k * V['r']:.1f}"] + [x if i % 2 == 0 else f"{(float(x) / f0) ** .7 * v['pit'] / V['r']:.1f}" for i, x in enumerate(r[2:])])); m.append((round(c, 3), r[0])); c += float(r[1]) * k / 1000
        x = polish(mb(V['db'], '\n'.join(L) + '\n_ 60\n', V['r'])); out = np.stack([x, x], 1)
    else:
        N = notes(v['s'])
        if v.get('coro'):
            P = []; n = 0
            for who, tr, det, pan, g in [('coroF', 0, .04, -.25, 1), ('coroF2', 0, -.06, .3, .8), ('coroF', 0, -.12, .7, .4), ('coroM', -12, .05, -.55, .85), ('coroM2', -12, -.05, .5, .8), ('coroM', -12, .13, 0, .4)]: x, m = sing(N, who, tr, det); P.append((norm(x), pan, g)); n = max(n, len(x))
            _, m = sing(N, 'coroF'); lead = np.pad(P[0][0], (0, n - len(P[0][0]))); vo = norm(vocode(lead, carrier(N, n, (0, -12, 7), 0))); out = np.zeros((n, 2))
            for x, pan, g in P: x = polish(x); out[:len(x), 0] += x * g * np.cos((pan + 1) * np.pi / 4); out[:len(x), 1] += x * g * np.sin((pan + 1) * np.pi / 4)
            w = np.roll(vo, int(.011 * SR)); out = out * .42 + np.stack([vo, w], 1) * .5
        else:
            x, m = sing(N, v['de']); x = polish(x); vo = norm(vocode(x, carrier(N, len(x), (0, -12)))); x = x * .8 + np.pad(vo, (0, len(x) - len(vo))) * .34; out = np.stack([x, x], 1)
    out = out / np.max(np.abs(out)) * .85; wavfile.write(f"{OUT}/{v['id']}.wav", SR, (out * 32767).astype(np.int16)); M = []
    for a, p in m: o, w = VOW.get(p, (SHUT.get(p, .2), .55)) if p != '_' else (0, .5); M.append([round(a + v['bar'] * BAR, 3), o, w])
    boca[v['id']] = {'de': v['de'], 'm': M}; print(f"{v['id']:10s} {len(out) / SR:5.2f}s compasso {v['bar']}")
json.dump(boca, open(H + '/boca.tmp', 'w'), separators=(',', ':')); os.replace(H + '/boca.tmp', H + '/boca.json')
