#!/usr/bin/env python3
"""A música da TV: um gênero por canal, todos em lá menor a 120, na mesma volta de oito acordes. No refrão, todos tocam juntos. Uso: python3 trilha.py -> dist/tv/trilha.wav"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from som import *
from scipy.ndimage import uniform_filter1d, maximum_filter1d
H = os.path.dirname(os.path.abspath(__file__)); L = {v['id']: v for v in json.load(open(H + '/letra.json'))['versos']}
b = lambda bar, beat=0: bar * 4 + beat                         # em tempos
CH = [([57, 60, 64], 45), ([57, 62, 65], 38), ([55, 59, 62], 43), ([55, 60, 64], 36), ([57, 60, 65], 41), ([57, 59, 62, 65], 47), ([56, 59, 62, 64], 40), ([57, 60, 64], 45)]
ac = lambda bar: CH[(bar - 2) % 8] if bar < 54 else CH[(bar - 54) % 8]
K, S, HH, OH, CR, RD, T1, T2, T3, CL, RIM, TAM, COW, SHK, CAB = 36, 38, 42, 46, 49, 51, 50, 47, 43, 39, 37, 54, 56, 70, 69
stems = {}
class St:
    """Um grupo de instrumentos com seu próprio espaço."""
    def __init__(s, name, font=SF3, gain=.7, rv=.12, rt=1.0, g=1.0, hp_=0): s.name, s.font, s.gain, s.rv, s.rt, s.g, s.hp, s.p = name, font, gain, rv, rt, g, hp_, {}; stems[name] = s
    def __call__(s, prog, vol=100, pan=64): return s.p.setdefault((prog, pan), Part(prog, vol, pan))
    def out(s): return render('tv_' + s.name, list(s.p.values()), s.font, s.gain)
def drums(p, bar, pat, sw=0, v=1.0):
    """pat: {nota: 'x..o'} em 16 avos; x forte, o fraco."""
    for n, q in pat.items():
        for i, c in enumerate(q):
            if c in 'xoX': p.n(b(bar) + i / 4 + (sw if i % 2 else 0), .2, n, {'X': 122, 'x': 104, 'o': 68}[c] * v, .003)

# ---- canal 35, jornal: metais e cordas de plantão
J = St('jornal', gain=.8, rv=.16, rt=1.5); st, br, hn, ti, bs, xy, D = J(48, 112, 50), J(61, 118, 70), J(60, 100, 50), J(47, 118), J(43, 112), J(13, 88, 80), J(-1, 112)
for bar in (2, 3, 4):
    c, r = ac(bar)
    for i in range(16): st.n(b(bar) + i / 4, .2, [r + 24, r + 24, c[1] + 12, r + 24, c[2] + 12, r + 24, c[1] + 12, c[0] + 12][i % 8], 92 if i % 4 == 0 else 72); xy.n(b(bar) + i / 4, .1, 81, 62 if i % 2 else 84)
    bs.n(b(bar), 1.8, r, 100); bs.n(b(bar, 2), 1.8, r, 96); ti.n(b(bar), .5, r, 104); ti.n(b(bar, 3.5), .4, r, 80)
    for q, d in ((0, .4), (.75, .2), (1.5, .9)): br.n(b(bar, q), d, [n + 12 for n in c], 100); hn.n(b(bar, q), d, c, 92)
    drums(D, bar, {K: 'x.....x.x.......', S: '....x.......x..o', HH: 'xoxoxoxoxoxoxoxo'})
D.n(b(2), 1, CR, 110); br.n(b(5), .3, [57, 64, 69, 72], 112); ti.n(b(5), .5, 45, 112); D.n(b(5), .5, K, 110)
for q in (2.5, 2.75, 3, 3.5): st.n(b(5, q), .2, [57, 60, 64], 96)
br.n(b(5, 3), .8, [57, 60, 64, 69], 108)

# ---- canal 34, tempo: bossa nova
W = St('tempo', rv=.2, rt=1.2, gain=.95); gt, vb, fl, ub, ep, D = W(24, 118, 52), W(11, 100, 82), W(73, 84, 40), W(32, 118), W(4, 70, 90), W(-1, 82)
for bar in (6, 7, 8, 9):
    c, r = ac(bar); fim = bar == 9
    for q in (0, 1, 1.75, 2.5, 3.25):
        if fim and q >= 2: continue
        gt.n(b(bar, q), .4, [n + (12 if n < 58 else 0) for n in c], 84)
    for q, n in ((0, r + 12), (1.5, r + 19 if (bar - 2) % 8 != 5 else r + 18), (2, r + 12), (3.5, r + 12)):
        if not (fim and q >= 2): ub.n(b(bar, q), 1.2, n - (12 if n > 52 else 0), 104)
    for i, q in enumerate((.5, 1, 1.5, 2.25, 3, 3.5)):
        if not (fim and q >= 2): vb.n(b(bar, q), .7, c[i % 3] + (24 if i % 2 else 12), 70)
    drums(D, bar, {RIM: 'x..x..x...x..x..' if not fim else 'x..x..x.', SHK: 'xoxoxoxoxoxoxoxo' if not fim else 'xoxoxoxo', K: 'x......xx......x' if not fim else 'x......x'})
fl.n(b(7, 3), .4, 77, 70); fl.n(b(7, 3.5), .4, 76, 70); fl.n(b(6, 3.5), .4, 81, 64)

# ---- canal 20, cozinha: tarantela
C = St('cozinha', gain=.85, rv=.12); ac1, pz, cl, mn, tb, D = C(21, 104, 74), C(45, 116, 50), C(71, 96, 40), C(105, 70, 88), C(58, 100, 60), C(-1, 88)
for bar in (11, 12, 13):
    c, r = ac(bar)
    for q in range(4): tb.n(b(bar, q), .35, r if q % 2 == 0 else (r + 7 if r + 7 < 50 else r - 5), 100); pz.n(b(bar, q), .3, r + 12, 90); ac1.n(b(bar, q + .667), .2, [n + 12 for n in c], 88); mn.n(b(bar, q + .333), .1, c[2] + 12, 60); mn.n(b(bar, q + .667), .1, c[1] + 12, 66)
    for i, n in enumerate((c[2], c[2] + 1, c[2], c[1], c[0], c[1])): cl.n(b(bar, 2 + i / 3), .28, n + 24, 78)
    for q in range(4): D.n(b(bar, q), .2, K if q % 2 == 0 else S, 86); D.n(b(bar, q + .667), .1, TAM, 74); D.n(b(bar, q), .1, TAM, 90)

# ---- canal 25, tribunal: órgão e coro
T_ = St('tribunal', gain=.8, rv=.42, rt=3.4); og, co, ti, bl = T_(19, 116), T_(52, 96, 74), T_(47, 122), T_(14, 90)
for bar, d in ((15, 3.9), (16, 3.9), (17, 1.4)):
    c, r = ac(bar); og.n(b(bar), d, [r - 12 if r > 40 else r, r] + c + [c[1] + 12], 98, 0); co.n(b(bar), d, [n + 12 for n in c], 80, 0); ti.n(b(bar), .6, r, 108); ti.n(b(bar, 2.5), .3, r, 84); ti.n(b(bar, 2.75), .3, r, 92)
for q in range(8): og.n(b(16, 2 + q / 4), .24, [76, 74, 71, 68, 71, 74, 76, 80][q], 96)
ti.n(b(18, .5), .8, 45, 122); og.n(b(18, .5), 1.2, [33, 45, 57, 60, 64, 69], 112, 0); ti.n(b(18, 2), 1, 45, 125); og.n(b(18, 2), 1.9, [33, 45, 57, 60, 64, 72, 76], 118, 0); co.n(b(18, 2), 1.9, [69, 72, 76, 81], 112, 0)

# ---- canal 19, vendas: tecnobrega
V = St('vendas', SF2, .75, .14, .9); ld, sb, hit_, pn, by, D = V(81, 92, 74), V(38, 118), V(55, 100), V(2, 92, 50), V(62, 84, 84), V(-1, 116)
for bar in (19, 20):
    c, r = ac(bar); hit_.n(b(bar), .5, c[0] + 12, 104)
    for i in range(8): sb.n(b(bar, i / 2), .22, r + (12 if i % 2 else 0), 104)
    for q in (0, .75, 1.5, 2, 2.75, 3.5): pn.n(b(bar, q), .2, [n + 12 for n in c], 88)
    for i, n in enumerate([c[0], c[1], c[2], c[1]] * 2): ld.n(b(bar, 2 + i / 4), .2, n + 24, 80)
    drums(D, bar, {K: 'x...x...x...x...', S: '....x..x....x.x.', OH: '..x...x...x...x.', HH: 'x.o.x.o.x.o.x.o.', CL: '....x.......x...', COW: 'x..x..x...x..x..'})
c, r = ac(21)
for q in (0, 1, 2, 3): pn.n(b(21, q), .5, c, 46); sb.n(b(21, q), .3, r + 12, 60)
drums(D, 21, {HH: 'o.o.o.o.o.o.o.o.'}, v=.7); hit_.n(b(21, 3.5), .4, 64, 100)

# ---- canal 15, massinha: caixa de brinquedo
M = St('massinha', gain=.9, rv=.2, rt=1.1); mb, gl, pk, tu, ka, D = M(10, 118, 50), M(9, 104, 84), M(45, 112), M(58, 90), M(12, 112, 70), M(-1, 74)
for bar in (23, 24):
    c, r = ac(bar)
    for i in range(8): mb.n(b(bar, i / 2), .5, [c[0], c[2], c[1], c[2], c[-1], c[1], c[2], c[0] + 12][i] + 24, 88); ka.n(b(bar, i / 2 + .25), .2, c[i % 3] + 12, 74)
    for q in range(4): (tu if q % 2 == 0 else pk).n(b(bar, q), .4, r + (0 if q % 2 == 0 else 12), 94); gl.n(b(bar, q), .4, c[q % 3] + 24, 74)
    drums(D, bar, {76: 'x...x...x...x...', 77: '..x...x...x...x.', K: 'x.......x.......'})

# ---- canal 8, natureza: flauta e calimba
Q = St('natureza', gain=.9, rv=.35, rt=2.4); fl, ka, pd, lo = Q(75, 100, 54), Q(108, 112, 78), Q(89, 74), Q(48, 80)
for i in range(12): ka.n(b(25, i / 2), .8, [57, 64, 69, 72, 64, 69, 76, 72, 57, 64, 69, 72][i] + 12, 80)
pd.n(b(25), 6, [45, 57, 64], 80); lo.n(b(25), 6, [33, 45], 60)
for q, d, n in ((0, 1.5, 76), (1.5, .5, 74), (2, 1.2, 72), (3.2, .3, 74), (3.5, 1.4, 69), (5, .9, 71)): fl.n(b(25, q), d, n, 74)

# ---- canal 1, novela: tango
N_ = St('novela', gain=.85, rv=.26, rt=1.9); sg, vl, bd, pi, cb, ti = N_(48, 112, 54), N_(40, 112, 44), N_(23, 96, 84), N_(0, 104, 60), N_(43, 112), N_(47, 118)
for bar in (27, 28, 29):
    c, r = ac(bar)
    for q in (0, 1.5, 2, 3): cb.n(b(bar, q), .4, r, 100); pi.n(b(bar, q), .3, [r, r + 12] + c, 92); bd.n(b(bar, q), .3, [n + 12 for n in c], 84)
    sg.n(b(bar), 3.9, [n + 12 for n in c], 70)
for bar, seq in ((27, ((0, 1.4, 74), (1.5, .4, 76), (2, 1.4, 77), (3.5, .5, 76))), (28, ((0, 1.9, 79), (2, .5, 77), (2.5, .5, 76), (3, .9, 74))), (29, ((0, 1.4, 72), (1.5, .4, 74), (2, 1.8, 76)))):
    for q, d, n in seq: vl.n(b(bar, q), d, n, 90)
for q, ch in ((0, [41, 53, 60, 65, 69]), (14 / 12, [41, 53, 62, 65, 71]), (27 / 12, [40, 52, 59, 62, 68, 74])): t_ = 1.0 if q < 2 else 1.7; pi.n(b(30, q), t_, [ch[0] - 12] + ch, 120, 0); sg.n(b(30, q), t_, [n + 12 for n in ch[1:]], 122, 0); ti.n(b(30, q), t_, ch[0], 122, 0); bd.n(b(30, q), t_, [n + 12 for n in ch[1:4]], 112, 0)

# ---- canal 7, karaokê: city pop
Y = St('karaoke', SF2, .8, .3, 1.8); ep, sl, sy, bp_, gl, D = Y(5, 112, 54), Y(36, 118), Y(50, 90, 74), Y(62, 92, 80), Y(98, 80, 40), Y(-1, 104)
for bar, fim in ((31, 4), (32, 2)):
    c, r = ac(bar)
    for q in (0, 1.5, 2.5): 
        if q < fim: ep.n(b(bar, q), .9, [n + 12 for n in c] + [c[0] + 14], 90)
    for i, n in enumerate((0, 0, 12, 0, 7, 0, 12, 10)):
        if i / 2 < fim: sl.n(b(bar, i / 2), .3, r + n - (12 if r > 45 else 0), 106)
    sy.n(b(bar), fim - .1, [n + 12 for n in c], 78)
    for i in range(8): 
        if i / 4 < fim - 2 or fim == 4: gl.n(b(bar, 2 + i / 4) if fim == 4 else b(bar, i / 4), .3, c[i % 3] + 24, 64)
    drums(D, bar, {K: 'x..x..x.x..x..x.'[:fim * 4], S: '....x.......x...'[:fim * 4], HH: 'xoxoxoxoxoxoxoxo'[:fim * 4]})

# ---- canal 12, ginástica: hi-NRG
G = St('ginastica', SF2, .72, .12); bs, sw, st2, bl, D = G(38, 118), G(81, 92, 50), G(62, 104, 78), G(14, 84), G(-1, 118)
for bar in (33, 34):
    c, r = ac(bar)
    for i in range(16): bs.n(b(bar, i / 4), .18, r + (12 if i % 2 else 0) - (12 if r > 45 else 0) + 0, 104)
    for q in (.5, 1.25, 2, 2.75, 3.5): st2.n(b(bar, q), .2, [n + 12 for n in c], 96)
    for i in range(8): sw.n(b(bar, i / 2), .2, c[i % 3] + 24, 70)
    drums(D, bar, {K: 'x...x...x...x...', OH: '..x...x...x...x.', HH: 'x.xxx.xxx.xxx.xx', S: '....x.......x...'})
drums(D, 34, {T1: '........x.x.....', T2: '..........x.x...', T3: '............xxxx'})

# ---- canal 9, auditório: samba de gafieira
A = St('auditorio', gain=.85, rv=.2, rt=1.4); tp, tb, sx, pi, ub, D = A(56, 116, 54), A(57, 112, 76), A(65, 100, 46), A(0, 100, 84), A(32, 116), A(-1, 108)
SAMBA = {SHK: 'xooxxooxxooxxoox', TAM: 'x.x.xx.x.x.xx.x.', K: 'o..xX..xo..xX..x', RIM: 'x..x..x.x..x.x..', HH: '..x...x...x...x.'}
for bar in (35, 37):
    c, r = ac(bar)
    for q, d in ((0, .2), (.75, .2), (1.5, .4), (2.5, .2), (3, .2), (3.5, .4)): tp.n(b(bar, q), d, [n + 12 for n in c], 100); tb.n(b(bar, q), d, c, 96); pi.n(b(bar, q), d, [n + 12 for n in c], 84)
    for q, n in ((0, r), (.75, r + 7 if r < 43 else r - 5), (1, r), (1.75, r), (2, r + 7 if r < 43 else r - 5), (3, r), (3.75, r)): ub.n(b(bar, q), .4, n, 104)
    drums(D, bar, SAMBA)
for i in range(24): D.n(b(36, i / 8), .1, S, 50 + i * 2.2)
for q, n in ((1, 67), (2, 71), (3, 74)): tp.n(b(36, q), .3 if q < 3 else 1, [n, n + 5, n + 12], 112); D.n(b(36, q), .5, CR if q == 3 else K, 116)
tb.n(b(36, 3), 1, [43, 55, 59, 62], 112)

# ---- canal 38, esporte: bateria de escola de samba e guitarra
E = St('esporte', gain=.8, rv=.2, rt=1.8); gt, tp, hn, bs, ch, D = E(30, 88, 40), E(61, 116, 80), E(60, 100, 60), E(34, 118), E(52, 76), E(-1, 116)
for bar in range(38, 44):
    c, r = ac(bar)
    if bar < 43:
        for i in range(8): bs.n(b(bar, i / 2), .3, r, 108)
        for q, d in ((0, 1.2), (1.5, .4), (2, 1.8)): gt.n(b(bar, q), d, [r, r + 7, r + 12], 98)
        for q, d, n in ((0, .4, 2), (.5, .2, 1), (.75, .2, 2), (1.5, .4, 0), (2.5, .2, 1), (2.75, .2, 1), (3, .8, 2)): tp.n(b(bar, q), d, [c[n] + 12, c[n] + 24 if n == 2 else c[n] + 12], 104)
        drums(D, bar, {41: 'X.......X.......', 45: '....X.......X.o.', S: 'xooxxooxxooxxoox', SHK: 'xoxoxoxoxoxoxoxo', TAM: 'x.xx.xx.x.xx.xx.', 67: 'x..x....x.x.....', 68: '.....x.x....x.x.', OH: '..x...x...x...x.'})
        ch.n(b(bar), 3.9, [n + 12 for n in c], 74)
    else:
        for q in (0, .75, 1.5): tp.n(b(43, q), .3 if q < 1.5 else 2.4, [62, 65, 69, 74], 116); hn.n(b(43, q), .3 if q < 1.5 else 2.4, [57, 62, 65], 110); gt.n(b(43, q), .3 if q < 1.5 else 2.4, [38, 45, 50], 108); D.n(b(43, q), .5, CR, 116); D.n(b(43, q), .5, K, 120)
        for i in range(16): D.n(b(43, 1.5 + i / 8), .1, 41 if i % 2 else 45, 74 + i * 3)

# ---- a briga: piano de cinema mudo
P_ = St('briga', gain=.8, rv=.14); hk, xy, tu, D = P_(3, 122), P_(13, 104, 80), P_(58, 104), P_(-1, 100)
for i in range(22): t_ = i / 4; hk.n(b(44, t_), .12, [57 + (i * 5) % 19, 69 + (i * 7) % 13], 104); xy.n(b(44, t_ + .125), .1, 76 + (i * 11) % 17, 90)
for q in np.arange(0, 5.5, .5): tu.n(b(44, q), .2, 33 if int(q * 2) % 2 == 0 else 40, 100); D.n(b(44, q), .1, S if int(q * 2) % 2 else K, 104)
hk.n(b(45, 1.75), .5, [33, 36, 39, 42, 45], 110)

# ---- o solo de controle remoto
Z = St('zap', SF2, .8, .1); D, bs, hz, br = Z(-1, 124), Z(38, 118), Z(55, 96), Z(62, 104, 74)
PAT = [{K: 'X...', S: ''}, None]
for i in range(41):
    q = b(47, i / 2); s = i % 8; kit = [K, HH, S, OH, K, K, S, T2][s]; D.n(q, .3, kit, 122, 0)
    if s in (2, 6): D.n(q, .3, CL, 118, 0)
    if s in (0, 4): D.n(q, .3, T3, 110, 0)
    if i >= 8: D.n(q + .25, .1, HH, 80, 0); D.n(q + .125, .1, HH, 50, 0); D.n(q + .375, .1, HH, 50, 0)
    if i >= 12: D.n(q + .25, .1, RIM, 84, 0)
    if i >= 16: r = CH[(i // 8 - 2) % 4][1]; bs.n(q, .2, r if s % 3 else r + 12, 110, 0); bs.n(q + .25, .15, r, 96, 0)
    if i >= 24 and s in (0, 3, 6): c = CH[(i // 8 - 2) % 4][0]; br.n(q, .3, [n + 12 for n in c], 104, 0)
for i in range(12): D.n(b(51, 1 + i / 4), .15, [T1, T1, T2, T2, T3, T3][i // 2], 90 + i * 2, 0)
D.n(b(52), 1, CR, 122, 0)
for i in range(14): q = b(52, .5 + i / 4); D.n(q, .1, S, 74 + i * 3.4, 0); D.n(q, .1, 41, 74 + i * 3, 0); bs.n(q, .2, 40 + i, 90 + i * 2, 0); br.n(q, .2, [n + i for n in (52, 56, 59, 64)], 66 + i * 4, 0)
for i in range(16): D.n(b(53, 2 + i / 8), .1, [T1, T2, T3, 41][i // 4], 58 + i * 4, 0)

# ---- refrão: todo mundo junto
R1 = St('coroA', gain=.62, rv=.2, rt=1.7); s1, s2, tp, tb, hn, xy, ch, pi, ti = R1(48, 116, 44), R1(49, 100, 84), R1(56, 114, 58), R1(57, 108, 76), R1(60, 96, 50), R1(9, 84, 90), R1(52, 90), R1(0, 108, 74), R1(47, 116)
R2 = St('coroB', SF2, .7, .1); bs, bo, wa, og, bd, D = R2(38, 122), R2(34, 110), R2(28, 96, 34), R2(18, 82, 88), R2(21, 74, 96), R2(-1, 122)
def refrao(bar, idx, full=1.0):
    c, r = CH[idx]; r0 = r - 12 if r > 45 else r
    for i in range(8): bs.n(b(bar, i / 2), .22, r0 + (12 if i % 2 else 0), 110 * full); bo.n(b(bar, i / 2), .2, r0 + (12 if i % 2 else 0), 96 * full)
    drums(D, bar, {K: 'X...X...X...X...', S: '....X.......X..o', OH: '..X...X...X...X.', SHK: 'xooxxooxxooxxoox', TAM: 'x.xx.xx.x.xx.xx.', 45: '....x.......x.x.', 67: 'x..x....x.x.....'}, v=full)
    for q in (.75, 1.5, 2.75, 3.5): wa.n(b(bar, q), .14, [n + 12 for n in c], 88 * full); og.n(b(bar, q), .2, [n + 12 for n in c], 80 * full)
    for i in range(16): pi.n(b(bar, i / 4), .2, [c[0], c[1], c[2], c[1]][i % 4] + 12 + (12 if (i // 4) % 2 else 0), 78 * full)
    s1.n(b(bar), 3.9, [n + 12 for n in c], 92 * full); s2.n(b(bar), 3.9, [n + 24 for n in c[:2]], 78 * full); ch.n(b(bar), 3.9, [n + 12 for n in c], 80 * full); hn.n(b(bar), 3.8, c, 84 * full)
    for i, n in enumerate((c[2] + 12, c[2] + 14, c[0] + 24, c[1] + 24)): s1.n(b(bar, 3 + i / 4), .24, n, 104 * full); s2.n(b(bar, 3 + i / 4), .24, n + 12, 90 * full)
    for q, d in ((0, .3), (.75, .2), (2.5, .2), (3, .3)): tp.n(b(bar, q), d, [n + 12 for n in c], 104 * full); tb.n(b(bar, q), d, [r0 + 12] + c, 100 * full)
    ti.n(b(bar), .5, r0 + 12, 110 * full)
    for i in range(8): xy.n(b(bar, i / 2 + .25), .2, c[i % 3] + 24, 70 * full)
for k in range(8): refrao(54 + k, k); D.n(b(54 + k), 1, CR, 112)
for bar in (54, 58): D.n(b(bar), 2, 57, 118)
drums(D, 57, {T1: '............xx..', T2: '..............xx'}); drums(D, 61, {T1: '........xx......', T2: '..........xx....', T3: '............xxxx'})
refrao(62, 4); refrao(63, 6, .92)

# ---- vinheta da emissora
I = St('vinheta', gain=.85, rv=.32, rt=2.6); hp_, ma, gl, br, tb, sg, ch, ti, bl, D = I(46, 118, 44), I(12, 116, 74), I(9, 112, 84), I(61, 116, 60), I(57, 108, 70), I(48, 112), I(52, 108), I(47, 118), I(14, 104), I(-1, 100)
for i, n in enumerate([45, 49, 52, 57, 61, 64, 69, 73, 76, 81, 85, 88, 93, 97]): hp_.n(b(64, .4 + i * .23), 1.4, n, 70 + i * 3)
for i in range(16): ma.n(b(64, i / 4), .2, [57, 64, 69, 73, 76, 73, 69, 64][i % 8] + (12 if i > 7 else 0), 60 + i * 3)
sg.swell(b(64), b(65), 30, 120); sg.n(b(64), 3.9, [52, 56, 59, 64, 68], 84); D.n(b(64, 3), .9, CR, 60)
for q, ch_, bs_ in ((0, [57, 61, 64, 69], 45), (1, [57, 62, 66, 73], 42), (2, [57, 61, 64, 69, 76], 45), (4, [59, 62, 66, 74], 47), (5, [56, 59, 64, 73], 40), (6, [57, 61, 64, 69, 76, 81], 45)):
    d = .9 if q not in (2, 6) else 1.9 if q == 2 else 5.4; br.n(b(65, q), d, ch_, 112, 0); tb.n(b(65, q), d, [bs_, bs_ + 7], 106, 0); sg.cc(b(65, q), 11, 120); sg.n(b(65, q), d, [n + 12 for n in ch_], 100, 0); ti.n(b(65, q), .8, bs_, 114, 0); gl.n(b(65, q), 1, ch_[-1] + 12, 106, 0); bl.n(b(65, q), 2, ch_[-1], 94, 0); ch.n(b(65, q), d, ch_, 96, 0); D.n(b(65, q), 1, CR if q in (0, 2, 6) else K, 104)
for i in range(12): gl.n(b(66, 2.5 + i / 4), .6, [81, 85, 88, 93, 97, 93][i % 6], 84 - i * 3); hp_.n(b(66, 2.5 + i / 4), .8, [57, 61, 64, 69, 73, 76][i % 6] + 12, 80 - i * 2)

# ---- créditos: bossinha de elevador
O = St('creditos', gain=.9, rv=.16, rt=1.0); gt, vb, ub, og, D = O(24, 116, 50), O(11, 104, 82), O(32, 114), O(16, 60, 70), O(-1, 78)
CR_ = [([57, 61, 64, 68], 45), ([57, 61, 64, 66], 42), ([57, 59, 62, 66], 47), ([56, 59, 62, 66], 40)]
for k in range(4):
    c, r = CR_[k]; bar = 68 + k
    for q in (0, 1, 1.75, 2.5, 3.25): gt.n(b(bar, q), .4, c, 82)
    for q in (0, 1.5, 2, 3.5): ub.n(b(bar, q), 1.1, r - (0 if q in (0, 3.5) else 5), 100)
    for i, q in enumerate((.5, 1, 1.5, 2.25, 2.75, 3.5)): vb.n(b(bar, q), .6, [c[2], c[3], c[1] + 12, c[3], c[2], c[0] + 12][i] + 12, 68)
    drums(D, bar, {RIM: 'x..x..x...x..x..', SHK: 'xoxoxoxoxoxoxoxo', K: 'x......xx......x'})

# ================ efeitos
F = Bus(); X = lambda bar, t=0: bar * 2 + t
def static(d=.16): t = T(d); return (hp(noise(d), 900) * .5 + signal.square(2 * np.pi * 120 * t) * .12) * np.minimum(1, (d - t) * 60)
def tick(f=2600, d=.05): t = T(d); return np.sin(2 * np.pi * f * t) * np.exp(-t * 170) * .8 + bp(noise(d), 3000, 9000) * np.exp(-t * 320) * .5
def clique(): x = np.zeros(int(.13 * SR)); a = tick(1500, .05); x[:len(a)] += a; k = int(.055 * SR); x[k:k + len(a)] += a * .6; return x
def bip(f=990, d=.09): t = T(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, (d - t) * 90) * np.minimum(1, t * 400)
def sineg(f0, f1, d, v=0): t = T(d); f = f0 * (f1 / f0) ** (t / d) * (1 + v * np.sin(2 * np.pi * 7 * t)); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def boing(f=130, d=.5): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * t / d) * (1 + .28 * np.sin(2 * np.pi * 17 * t) * np.exp(-t * 5))) / SR) * np.exp(-t * 6) + .3 * np.sin(2 * np.pi * np.cumsum(2 * f * (1 + 1.4 * t / d) * (1 + .28 * np.sin(2 * np.pi * 17 * t))) / SR) * np.exp(-t * 8)
def torcida(d, a=.4): x = noise(d); y = bp(x, 380, 900) + .6 * bp(noise(d), 1200, 2600); m = .75 + .25 * lp(noise(d), 3) * 30; return y * np.clip(m, .3, 1.4) * env(d, a, .6)
def tapa(): t = T(.16); return bp(noise(.16), 700, 5200) * np.exp(-t * 46) * 2 + np.sin(2 * np.pi * 170 * t) * np.exp(-t * 40) * .5
def vidro(d=1.2): return sum(np.pad(clank(rng.uniform(2300, 6200), .5) * rng.uniform(.2, .6), (int(rng.uniform(0, .35) * SR), 0))[:int(d * SR)] if False else np.concatenate([np.zeros(k := int(rng.uniform(0, .4) * SR)), clank(rng.uniform(2300, 6200), .5) * rng.uniform(.15, .5), np.zeros(int(d * SR))])[:int(d * SR)] for _ in range(16)) + np.concatenate([bp(noise(.25), 2500, 14000) * np.exp(-T(.25) * 18) * 1.6, np.zeros(int((d - .25) * SR))])[:int(d * SR)]
def apito(d=.5): t = T(d); return np.sin(2 * np.pi * np.cumsum(2700 + 160 * np.sign(np.sin(2 * np.pi * 26 * t))) / SR) * np.minimum(1, t * 90) * np.minimum(1, (d - t) * 50) * .6
def batida(): t = T(.4); return np.sin(2 * np.pi * np.cumsum(95 + 90 * np.exp(-t * 50)) / SR) * np.exp(-t * 15) * 1.2 + bp(noise(.4), 250, 1300) * np.exp(-t * 38) * 1.1 + np.sin(2 * np.pi * 610 * t) * np.exp(-t * 22) * .2
def sala(t0, t1, g=1.0):
    d = t1 - t0; t = T(d); F.add(t0, (np.sin(2 * np.pi * 60 * t) * .016 + np.sin(2 * np.pi * 120 * t) * .012 + lp(noise(d), 260) * .05) * np.minimum(1, t * 12) * np.minimum(1, (d - t) * 30), g)
    k = np.ceil(t0 * 2) / 2
    while k < t1 - .05: F.add(k, clack(.2, 1500 if int(k * 2) % 2 == 0 else 1180), .13 * g, -.5); k += .5
sala(0, X(2) - .13, 1.5); F.add(1.0, lp(noise(.5), 500) * env(.5, .2) * .4, .35, -.2); F.add(2.45, whoosh(.25, 500, 1800), .4, .1); F.add(2.62, drop(520, .2), .25, .1); F.add(.6, bp(noise(.07), 1800, 5000) * .4, .3, -.3); F.add(1.6, bp(noise(.07), 1800, 5000) * .4, .3, -.3); F.add(3.1, bp(noise(.07), 1800, 5000) * .4, .3, -.3); F.add(3.74, clique(), .95)
CANAL = [2, 6, 11, 15, 19, 23, 25, 27, 31, 33, 35, 38]
for c in CANAL: F.add(X(c) - .12, static(.2), .5); F.add(X(c) - .16, clique(), .5)
F.add(X(5) - .02, bip(1400, .3), .14)
for i, t in enumerate((.5, .8, 1.05, 1.3, 1.52)): F.add(X(4, t), boom(1.4, 100, 34, 1.6), .5); F.add(X(4, t), lp(noise(1.1), 900) * env(1.1, .02, 1.5), .5, (-.5, .5)[i % 2])
F.add(X(5, .25), clack(.2, 1500), .5); F.add(X(5, 1.6), whoosh(.3), .4, 0, -.8)
# meteoro
F.add(X(8, 1.9), sineg(2300, 420, 1.1, .01) * env(1.1, .3, .2) * .5, .55, .2); F.add(X(8, 3.0), boom(2.4, 140, 30, 2.2), .95); F.add(X(8, 3.0), fire(1.2, .01), .8); F.add(X(8, 3.02), vidro(.9), .3)
for i in range(5): F.add(X(8, 3.2 + i * .13), clack(.2, 700 + i * 90), .25, (-1) ** i * .5)
sala(X(10), X(11) - .13, 1.4); t = T(1.7); F.add(X(10), np.sin(2 * np.pi * 4100 * t) * np.exp(-t * 2.2) * .07, 1); F.add(X(10, .1), fire(1.5, .3), .16); F.add(X(10, .5), whoosh(.16, 700, 2400), .5); F.add(X(10, 1.1), drop(330, .3), .5, .5); F.add(X(10, 1.82), clique(), .9)
for i in range(8): F.add(X(11, i * .5), clack(.16, 900), .42, .1); F.add(X(11, i * .5 + .02), bp(noise(.05), 2500, 9000) * .5, .4)
F.add(X(14, .06), drop(1500, .2), .7); F.add(X(14, .13), slash(1.4, 2300), 1.0); F.add(X(14, .16), slash(1.4, 3100), .7, .4); F.add(X(14, .22), slash(1.2, 1700), .6, -.4); F.add(X(14, .5), lp(noise(1.4), 500) * env(1.4, .3, .7), .8)
for i in range(9): F.add(X(14, .8 + i * .1), [clank(700 + i * 130, .5), clack(.2, 500 + 60 * i)][i % 2], .28, (-1) ** i * .6)
F.add(X(17), torcida(1.2, .05) * .5, .35); F.add(X(17, 1.0), apito(.01) * 0, 0)
for q, g in ((.26, .9), (1.01, 1.1)): F.add(X(18, q), clack(.4, 420), 1.0 * g); F.add(X(18, q), taiko(80, .8), .7 * g); F.add(X(18, q + .02), torcida(.7, .05), .22)
for i in range(4): F.add(X(19, i), clank(2600, .7), .16, .5); F.add(X(19, i + .08), clank(3300, .8), .16, .5)
F.add(X(21, .55), boom(.9, 200, 60, 1.6), .5); F.add(X(21, .55), torcida(.4, .02), .3); F.add(X(21, .7), sineg(1500, 300, .75) * env(.75, .05, .3) * .35, .5, .3, .7); F.add(X(21, 1.5), hit(.5), .8, .7)
sala(X(22), X(23) - .13, 1.2)
for i in range(10): F.add(X(22, .1 + i * .15), bp(noise(.12), 300, 1200) * env(.12, .03), .6, (-1) ** i * .3)
F.add(X(22, 1.55), drop(420, .3), .7); F.add(X(22, 1.55), sineg(400, 1700, .4) * env(.4, .02, .6) * .5, .5); F.add(X(22, 1.55), whoosh(.4, 500, 3000), .4)
for q in (1, 2, 3): F.add(X(23, q - .3), sineg(500, 170, .26) * env(.26, .1, .4) * .5, .45, .3); F.add(X(23, q), boing(150 + q * 25, .55), .75, .3); F.add(X(23, q), drop(700, .15), .5, .3)
for i in range(12): f = rng.uniform(2300, 4200); F.add(X(25, rng.uniform(0, 2.5)), np.concatenate([sineg(f, f * 1.25, .07) * env(.07, .01), np.zeros(1200), sineg(f * 1.2, f, .08) * env(.08, .01)]) * .5, .16, rng.uniform(-.9, .9))
for i in range(5): F.add(X(25, .5 + i * .4), bp(noise(.09), 900, 3500) * np.exp(-T(.09) * 30), .5)
F.add(X(26, .62), sineg(900, 90, .2) * .5 + bp(noise(.2), 400, 4000) * .5, .6); F.add(X(26, .75), whoosh(.26, 300, 2600, .9), .8); F.add(X(26, 1.0), hit(.6), 1.2); F.add(X(26, 1.0), vidro(1.0), .8)
for i in range(3): F.add(X(30, i * 13.5 / 24), whoosh(.2, 400, 2600, .3), .35)
F.add(X(32, .8), sineg(700, 1300, .2) * .2, .4); F.add(X(32, 1.0), boom(2, 120, 36, 2.2), .8); t = T(1.0); F.add(X(32, 1.05), np.sin(2 * np.pi * 2900 * t) * env(1.0, .3, .6) * .12, .7); F.add(X(32, 1.0), whoosh(.7, 3000, 200, .1), .7); F.add(X(32, 1.5), taiko(50, .8), .7)
for q in (.5, 1.5, 2.5, 3.0, 3.25, 3.5): F.add(X(33, q), handclap(), 1.0); F.add(X(33, q), drop(880, .2), .35); F.add(X(33, q), sineg(300, 1200, .12) * env(.12, .02), .25)
for i in range(38): F.add(X(36, i * .04), tick(1900, .03), .25 if i * .04 < .5 else .2 if i * .04 < 1 else .15)
for i, q in enumerate((.5, 1.0, 1.5)): F.add(X(36, q), clack(.3, 640), .7); F.add(X(36, q), clank(1300 + i * 260, 1.0), .4)
for i in range(16): F.add(X(36, 1.5 + i * .03), clank(rng.uniform(2300, 4600), .5), .14, rng.uniform(-.8, .8))
F.add(X(35), torcida(2, .1), .16); F.add(X(37), torcida(2, .1), .2)
for k in range(2):
    t = T(.36); F.add(X(37, k * .45 - .02), (np.sin(2 * np.pi * 1100 * t) + np.sin(2 * np.pi * 1390 * t)) * (np.sin(2 * np.pi * 22 * t) > 0) * .14, .55)
F.add(X(38, .02), apito(.35), .5, .3); F.add(X(38), torcida(11.8, .5), .24)
for k, q in enumerate((38, 39, 40, 41, 42)): F.add(X(q), hit(.4), .55); F.add(X(q), whoosh(.3, 500, 4500, .2), .5, -.7, .7)
F.add(X(43), torcida(2.0, .03), .55); F.add(X(43), apito(.9), .35, -.3)
# a briga
for i in range(17): F.add(X(44, .02 + i * .17), [tapa(), hit(.3), boing(180, .3) * .6, clank(rng.uniform(500, 1500), .4)][i % 4], .6, (-1) ** i * .5)
F.add(X(44, 1.3), vidro(.9), .3, .6); F.add(X(44, 2.0), sineg(900, 420, .5, .05) * env(.5, .05, .4) * .35, .5, -.6)
F.add(X(45.5, 0), sineg(1400, 500, .2) * .3, .35); F.add(X(45.5, .2), clack(.2, 1500), .5); F.add(X(45.5, .33), clack(.16, 1700), .3); F.add(X(45.5, .5), hit(.6), 1.1); F.add(X(45.5, .5), clack(.3, 2300), .8); F.add(X(45.5, .52), zap(.5), .6)
F.add(X(46), np.sin(2 * np.pi * 15600 * T(1)) * .01, 1); F.add(X(46, .3), riser(1.75, 90, 4200), 1.0); F.add(X(46, .3), sineg(60, 240, 1.7) * env(1.7, 1.4, .3) * .6, .9); F.add(X(46, .5), torcida(1.4, .5), .35)
for i in range(7): F.add(X(46, .62 + i * .13), whoosh(.4, 300, 3000, .7), .5, (-1) ** i * .6, 0)
for i in range(41): F.add(X(47, i * .25 - .02), static(.045), .3); 
F.add(X(52, .25), static(1.7) * np.linspace(.1, 1, int(1.7 * SR)) ** 2, .4)
F.add(X(53), boom(2.0, 90, 26, 1.4), .8); F.add(X(53), sineg(1300, 160, 1.7, .012) * env(1.7, .1, .3) * .3, .55); F.add(X(53, .1), whoosh(1.8, 2600, 200, .5), .7, -.6, .6); F.add(X(53, 1.4), np.flip(clank(500, .6)) * .8, .4)
for k in range(10): 
    if k < 10: F.add(X(54 + k), boom(1.2, 130, 38, 2.0), .42 if k < 8 else .3); F.add(X(54 + k), lp(hp(noise(.8), 250), 2600) * env(.8, .005, 2.2), .55 if k < 8 else .35)
F.add(X(54, 13.0), handclap(), 1.2); F.add(X(54, 13.0), drop(880, .25), .5)
# sala outra vez
sala(X(62, 1.2), X(64), .8)
for i in range(9): F.add(X(62, 2.0 + i * .13), lp(taiko(70, .2), 300), .45, -.6 + i * .06)
F.add(X(62, 3.45), bp(noise(.35), 160, 700) * env(.35, .05), .9); F.add(X(62, 3.5), sineg(170, 120, .2) * env(.2, .03) * .4, .4); F.add(X(62, 3.78), bp(noise(.08), 1500, 6000) * .6, .4)
# vinheta
for i in range(6): F.add(X(64, .1 + i * .07), whoosh(1.6, 300 + 90 * i, 2600 + 500 * i, .55), .22, -.9, .9)
for q in (2, 2.5): F.add(X(64, q), hit(.5), .6)
F.add(X(64, 3.0), slash(1.0, 2300), .7, .3); F.add(X(64, 3.25), slash(1.2, 3000), .8, .5); F.add(X(64, 3.25), boom(1.6, 120, 36, 1.8), .6)
for q in (4, 4.5, 5): F.add(X(64, q), clack(.25, 900), .5); F.add(X(64, q), zap(.16), .3)
F.add(X(64, 5), torcida(2.6, .05), .22)
for i in range(18): F.add(X(68, .3 + i * .42), bp(noise(.06), 1700, 5500) * .5, .12, .3)
F.add(X(72, -.02), clique(), 1.0); F.add(X(72, .0), sineg(3000, 60, .22) * env(.22, .01, .5) * .4 + static(.22) * .3, .8); F.add(X(72, .05), clank(5200, .7) * .3, .3); sala(X(72, .15), X(74), 1.5)
for i, q in enumerate((1.5, 1.75, 2.0, 2.5, 2.75, 3.0, 3.25, 3.5)): F.add(X(72, q), batida(), .8, (-1) ** i * .25)

# ================ vozes
VOZ = np.zeros((N, 2), np.float32); GV = {'bula': .9, 'panda': .85, 'seguir': .85, 'abre': .9, 'coro1': 1.0, 'coro2': 1.0, 'logo': .9}
AMB = np.zeros((N, 2), np.float32); PED = {}
for k, v in L.items():
    x = wavfile.read(f'{OUT}/voz/{k}.wav')[1].astype(np.float32) / 32768; i = int(v['bar'] * 2 * SR)
    if k == 'abre': x = lp(x, 1500).astype(np.float32) * 1.5
    if k == 'panda': x[int(3.0 * SR) - 900:] *= 0
    x = x[:N - i] * GV.get(k, .95); VOZ[i:i + len(x)] += x; e = {'reu': .5, 'culpado': .5, 'karaoke': .38, 'novela1': .22, 'novela2': .22, 'salmao': .45, 'coro1': .16, 'coro2': .16, 'logo': .35}.get(k, .08); AMB[i:i + len(x)] += x * e; PED[k] = (i, x, e)
def corte(nome, a, d): x = wavfile.read(f'{OUT}/voz/{nome}.wav')[1].astype(np.float32) / 32768; q = x[int(a * SR):int((a + d) * SR)].copy(); f = np.minimum(1, np.minimum(np.arange(len(q)) / 200, (len(q) - np.arange(len(q))) / 900)); return q * f[:, None]
kai, sen, xis = corte('coro1', 4.0, .46), corte('coro1', 4.5, .46), corte('coro1', 5.0, .7)
CHOP = Bus()
for bar, s in ((49, 'k.kks...'), (50, 'k.ksk.s.'), (51, 'kks.kkss')):
    for i, c in enumerate(s):
        if c != '.': CHOP.add(X(bar, i * .25), (kai if c == 'k' else sen)[:int(.24 * SR)], .55)
for i in range(6): CHOP.add(X(52, .25 + i * .25), kai[:int(.24 * SR)] if i % 2 == 0 else sen[:int(.24 * SR)], .5)

# ================ mistura
with ThreadPoolExecutor(3) as ex: R = dict(zip(stems, ex.map(lambda s: s.out(), stems.values())))
NIV = {'jornal': 1.0, 'tempo': 1.15, 'cozinha': 1.0, 'tribunal': .95, 'vendas': .9, 'massinha': 1.05, 'natureza': 1.1, 'novela': 1.0, 'karaoke': 1.0, 'ginastica': .95, 'auditorio': 1.0, 'esporte': .95, 'briga': .9, 'zap': 1.1, 'coroA': .9, 'coroB': .95, 'vinheta': 1.0, 'creditos': .8}
JAN = {'jornal': (2, 6), 'tempo': (6, 9.5), 'cozinha': (11, 14.05), 'tribunal': (15, 19), 'vendas': (19, 22), 'massinha': (23, 25), 'natureza': (25, 26.32), 'novela': (27, 31), 'karaoke': (31, 32.5), 'ginastica': (33, 35), 'auditorio': (35, 38), 'esporte': (38, 44), 'briga': (44, 45.5), 'zap': (47, 54), 'coroA': (54, 64), 'coroB': (54, 64), 'vinheta': (64, 68.4), 'creditos': (68, 72)}
def rms(x): q = np.sqrt((x ** 2).mean(1) + 1e-12); m = uniform_filter1d(q, int(.4 * SR)); return np.percentile(m[m > 1e-4], 85)
mus = np.zeros((N, 2), np.float32)
for k, s in stems.items():
    x = R[k].copy(); x *= NIV[k] * .13 / rms(x)
    if s.rv: x = x + rev(x, ir(s.rt, 5200)) * s.rv
    a, z = [int(q * 2 * SR) for q in JAN[k]]; z = min(N, z); m = np.zeros(N, np.float32); m[a:z] = 1; f = int(.03 * SR); m[max(0, z - f):z] = np.linspace(1, 0, min(f, z)); mus += x * m[:, None]
    print(f"{k:10s} pico {np.abs(x).max():.2f}")
# a música abaixa um pouco quando alguém canta
ev = lp(np.abs(VOZ).max(1), 9, 1); ev = np.clip(ev / .16, 0, 1); mus *= (1 - .40 * ev)[:, None]
# cada voz fica a mesma distância acima da música do seu canal
ALVO = {'coro1': 3, 'coro2': 3, 'logo': 2.5, 'bula': 9, 'novela2': 7, 'novela1': 5.5, 'cozinha': 4, 'massinha': 4}; V2, A2 = np.zeros_like(VOZ), np.zeros_like(AMB)
for k, (i, x, e) in PED.items():
    a, m = x * .62, mus[i:i + len(x)]; on = np.abs(a).max(1) > .02; q = 1.0
    if k != 'abre': d = 20 * np.log10(np.sqrt((a[on] ** 2).mean()) / (np.sqrt((m[on] ** 2).mean()) + 1e-6)); q = float(np.clip(10 ** ((ALVO.get(k, 4.5) - d) / 20), .5, 2.6)); print(f"voz {k:9s} estava {d:+.1f} dB, ganho {q:.2f}")
    V2[i:i + len(x)] += x * q; A2[i:i + len(x)] += x * e * q
VOZ, AMB = V2, A2
voz = VOZ * .62 + rev(AMB, ir(1.9, 4800)) * .5; ch = CHOP.a * .9; mix = mus + voz + ch + rev(ch, ir(.7, 5000)) * .15; fx = F.a * .5 + rev(F.a, ir(1.1, 4200)) * .07; full = mix + fx
# alto-falante da TV: quando a câmera se afasta, e nos créditos
def tv(x): y = np.tanh(bp(x[:, 0] * .5 + x[:, 1] * .5, 320, 3600, 2) * 2.2) * .5; return np.stack([y, np.roll(y, 300) * .9], 1).astype(np.float32)
a0, a1, a2 = X(62, .5), X(62, 2.8), X(64); i0, i2 = int(a0 * SR), int(a2 * SR); k = np.clip((np.arange(i2 - i0) / SR) / (a1 - a0), 0, 1)[:, None]; seg = mix[i0:i2].copy(); mix[i0:i2] = seg * (1 - k) ** 1.4 + tv(seg) * k * .62
i0, i2 = int(X(68, .5) * SR), int(X(72) * SR); k = np.clip(np.arange(i2 - i0) / SR / 2, 0, 1)[:, None] * .35; seg = mix[i0:i2].copy(); mix[i0:i2] = seg * (1 - k) + tv(seg) * k
i = int(X(72, .02) * SR); mix[i:int(X(72.74) * SR)] *= np.exp(-np.arange(int(X(72.74) * SR) - i) / 900)[:, None]
full = hp((mix + fx).astype(np.float64), 28)
# mestre: cola, volume e teto
def comp(x, th=.2, ra=2.2, at_=.012, re=.16):
    e = np.abs(x).max(1); w = 48; q = e[:len(e) // w * w].reshape(-1, w).max(1); g = np.zeros(len(q)); s = 0; ka, kr = np.exp(-w / SR / at_), np.exp(-w / SR / re)
    for i, v in enumerate(q): s = v + (s - v) * (ka if v > s else kr); g[i] = s
    g = np.interp(np.arange(len(x)), np.arange(len(g)) * w + w / 2, g); return x * np.minimum(1, (np.maximum(g, 1e-6) / th) ** (1 / ra - 1))[:, None]
full = comp(full, .26, 1.8)
arco = np.interp(np.arange(N) / SR / 2, [0, 2, 22, 38, 44, 47, 52, 53.9, 54, 62, 63.5, 64, 67.5, 69, 72, 72.1, 74], [.95, .8, .8, .9, .85, .82, .95, .8, 1.06, 1.06, .9, .95, .95, .72, .72, 1.0, 1.0])
full = full * arco[:, None] * 1.55
def limita(x, teto=.80): w = int(.004 * SR); g = np.minimum(1, teto / np.maximum(maximum_filter1d(np.abs(x).max(1), 2 * w + 1), 1e-6)); return x * uniform_filter1d(g, w)[:, None]
full = limita(full)
f = int(.02 * SR); full[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(f'{OUT}/trilha.wav', SR, (np.clip(full, -1, 1) * 32767).astype(np.int16)); print('trilha', len(full) / SR, 's, pico', np.abs(full).max().round(3))
