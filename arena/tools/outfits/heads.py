"""Cabeças dos personagens que têm mais de uma skin com encaixe fino. dy: quanto a cabeça da folha está abaixo da primeira que foi medida."""
from .figure import *
TONE5 = ((20, 26, 33), (26, 33, 42), (31, 39, 49), (36, 45, 56))
both_ = lambda L: [q for a0, y0, a1, y1, w in L for q in (((a0, y0, a1, y1, w), (-a0, y0, -a1, y1, w)) if 0 < a0 < 180 else ((a0, y0, a1, y1, w),))]

def head5(m, sh, locks, cols, dy=0, top=30, nose=0, z=0):
    """Yuuta: franja partida, têmporas em pontas e nuca curta."""
    face(m, sh, 120 + dy, 176 + dy, 44, -30 + z, m.skin, fringe=112 + dy); ears(m, 43, 110 + dy, 146 + dy, -30 + z, -10 + z, 10)
    w = lambda a, y: (a, y + dy); hairdo(m, sh, TONE5, [top + v for v in (0, 8, 18, 30, 44, 60, 72)], [w(*c) for c in cols], low=[(124 + dy, 51, 574 - z, 674 - z), (146 + dy, 44, 598 - z, 662 - z), (168 + dy, 34, 622 - z, 650 - z)], locks=[(a, y + dy, b, t + dy, q) for a, y, b, t, q in locks])

TONE7 = ((132, 124, 120), (158, 149, 143), (178, 168, 160), (192, 183, 174))
def head7(m, sh, locks, eye=130, chin=178, top=32, ear=(118, 152), low=()):
    """Toge: cabelo claro em tigela, pontas curtas na testa e nuca mais escura."""
    dy = eye - 130; face(m, sh, eye, chin, 45, -30, m.skin, fringe=eye - 4); ears(m, 43, *ear, -30, -8, 10)
    with tag(m, 'scalp'): m.loft([oval(y + dy, -h, h, a, b, 14, 2.4) for y, h, a, b in ((96, 58, -62, -6), (122, 50, -56, -8), (140, 44, -50, -10), (158, 38, -44, -12))], W_HEAD, solid(*TONE7[:2]), cap1=False)
    hairdo(m, sh, TONE7, [top + v for v in (0, 8, 18, 30, 44, 58, 70, 80)], [(a, y + dy) for a, y in [(0, 108), (20, 108), (36, 110), (50, 116), (66, 116), (82, 112), (96, 108), (112, 112), (130, 120), (150, 128), (180, 132)]], low=list(low) or [(124 + dy, 62, 562, 690), (140 + dy, 54, 590, 678)], locks=[(a, y + dy, b, t + dy, w) for a, y, b, t, w in locks])
LOCK7 = [(0, 74, 0, 138, 8), (-9, 74, -10, 122, 8), (10, 74, 11, 130, 8), (-19, 74, -21, 135, 8), (20, 74, 22, 127, 8), (31, 76, 33, 121, 8), (-30, 76, -32, 126, 8), *both_([(43, 78, 46, 133, 9), (55, 80, 59, 122, 9), (68, 80, 72, 144, 9), (82, 82, 86, 126, 9), (100, 80, 102, 121, 10), (116, 82, 118, 128, 10), (132, 84, 134, 138, 11), (148, 86, 150, 146, 11), (165, 86, 166, 150, 11)]), (180, 86, 180, 150, 12)]

def head11_(m, sh, dy=0, dz=0, **kw):
    """Choso: a cabeça do personagem original (build_cast.py), com risca no meio e dois coques de pontas."""
    import build_cast; m.move = (0, dy, dz); build_cast.head11(m, sh, neck=None, **kw); m.move = (0, 0, 0)

def head12_(m, sh, dx=0, dy=0, dz=0):
    """Todo: a cabeça do personagem original (build_cast.py), com coque alto de laços. ZL é escolhido para o nariz cair no mesmo lugar."""
    import build_cast; m.move = (dx, dy, dz); build_cast.head12(m, sh); m.move = (0, 0, 0)
JOINTS12 = {'hips': (0, 488, 0), 'spine': (0, 428, 2), 'chest': (0, 340, -6), 'neck': (0, 190, -26), 'head': (0, 158, -2), 'upperArmR': (-116, 232, -36), 'lowerArmR': (-136, 366, -32), 'handR': (-157, 500, 3), 'upperLegR': (-54, 512, 0), 'lowerLegR': (-82, 702, -6), 'footR': (-108, 944, -26)}
SKIN12 = ((168, 122, 98), (206, 160, 132), (222, 178, 150))

# ---- Hana: asas e auréola são as peças do personagem original, com ossos próprios
from cast import character41 as C41
YEL41 = lambda a: (a[..., 0] - a[..., 2] > 72) & (a[..., 0] > 150) & (a[..., 1] > .7 * a[..., 0])
def bones41(dy): return [(n, p, (x, y + dy, z)) for n, p, (x, y, z) in C41.BONES]
def nowings(sh, y1, front, back, cloth):
    """Tira asas e auréola da folha. Nas costas, o que a asa tapa recebe a cor da roupa, no contorno espelhado da frente."""
    a, m = sh.a.astype(int), sh.mask.copy(); H, W = m.shape; y, x = np.mgrid[0:H, 0:W]; g = (a.max(2) - a.min(2) < 34) & (a.max(2) > 84); m[:81] = False; out = np.zeros_like(m)
    for v, o in enumerate((B.CX, B.ZL, B.CB, B.ZR)):
        q = (y < y1) & (abs(x - o) < 235 if v % 2 == 0 else abs(x - o) < 175); q &= (abs(x - o) > front) if v == 0 else (abs(x - o) > back) & (y > 225) | (abs(x - o) > front) if v == 2 else ((x - o) * (1 if v == 1 else -1) > 34)
        w = ndimage.binary_dilation(ndimage.binary_opening(g & q, np.ones((3, 3))), iterations=2) & q & ~((a.max(2) - a.min(2) > 60)); l, n = ndimage.label(w); z = ndimage.sum(w, l, range(1, n + 1)); out |= np.isin(l, 1 + np.where(z > 220)[0])
    F = m & ~out; r = np.zeros_like(m); X = np.clip((2 * 0 + B.CX - (np.arange(W) + .5 - B.CB)), 0, W - 1).astype(int); r = F[:, X] & (abs(x - B.CB) < 180); keep = out & r; m = F | keep & (abs(x - B.CB) < 180)
    m2 = ndimage.binary_opening(m, np.ones((4, 4))); m[:y1] = m2[:y1]; l, n = ndimage.label(m); z = ndimage.sum(m, l, range(1, n + 1)); m = np.isin(l, 1 + np.where(z > 400)[0]); A = sh.a.copy(); A[keep] = cloth; sh.a = np.where(m[..., None], np.maximum(A, 1), 0).astype(np.uint8); sh.mask = m; sh.hole = keep & m
def angel(m, dy):
    m.move = (0, dy, 0)
    for k in (1, -1): C41.wing(m, k)
    ring = solid((255, 206, 84), (255, 222, 116), (255, 240, 178)); rope(m, [(51 * math.cos(t), -14, -6 + 51 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 29)], 4.6, ring, rigid('halo'), n=6, caps=False); m.move = (0, 0, 0)
JOINTS41 = {'hips': (0, 505, -10), 'spine': (0, 445, -10), 'chest': (0, 360, -12), 'neck': (0, 240, -4), 'head': (0, 214, 2), 'upperArmR': (-66, 268, -14), 'lowerArmR': (-106, 392, -20), 'handR': (-132, 526, -6), 'upperLegR': (-42, 545, -2), 'lowerLegR': (-49, 735, -12), 'footR': (-50, 930, -22)}
SKIN41 = ((190, 140, 132), (226, 178, 168), (240, 200, 188)); GOLD41 = ((128, 86, 30), (184, 132, 52), (214, 164, 80))
HAIR41 = ((156, 112, 62), (194, 148, 90), (214, 170, 106), (226, 186, 124))
SK41 = lambda a: (a[..., 0] > 128) & (a[..., 0] - a[..., 2] > 14) & (a[..., 1] > .70 * a[..., 0]) & (a[..., 1] < .93 * a[..., 0]) & (a[..., 2] > .70 * a[..., 0])
FIT41 = dict(ears=lambda s, a, v: (a[..., 0] < 150) | (a[..., 0] - a[..., 2] < 12) | (a[..., 2] < .66 * a[..., 0]), dim=120, tips=0, clamp=False, notch=0, eyes=(156, 192, 38, 26), skin=SK41, tone=HAIR41)

# ---- cabeças do 22 em diante, medidas em distância do eixo: servem para qualquer folha
def Vz(T, dy=0, dz=0): return [(y + dy, w, B.ZL - f - dz, B.ZL - b - dz) for y, w, f, b in T]
def shell_(m, sh, tones_, cols, V, tuck=None, inset=40, paint=None, dz=0): wig(m, sh, cols, V, solid(*tones_[:2]), paint or solid(*tones_), tuck=tuck or (lambda a: lerp(abs(a), [0, 50, 90, 180], [2, 5, 4, 0])), inset=inset, dz=dz)
def rings_(R, n=24, e=2.3):
    """Voltas de chapéu: (meia largura, z da frente, z de trás, linha na frente, linha dos lados, linha atrás)."""
    out = []
    for h, zf, zb, yf, ys, yb in R:
        r = []
        for i in range(n):
            t = 2 * math.pi * (i + .5) / n; s, c = math.sin(t), math.cos(t); q = (abs(s) ** e + abs(c) ** e) ** (-1 / e); k = c * q; r.append((h * s * q, lerp(k, [-1, 0, 1], [yb, ys, yf]), (zf + zb) / 2 + (zf - zb) / 2 * k))
        out.append(r)
    return out
def tufts(m, rows, paint, seed, z0=-5, rx=41, rz=36, thick=6, x=0):
    """Cabelo comprido em pontas na nuca. rows: (linha da raiz, linha da ponta, raio, quantas, largura, ângulo inicial)."""
    rnd = np.random.RandomState(seed)
    for y0, y1, r, n0, wd, a0 in rows:
        for i in range(n0):
            a = lerp(i, [0, n0 - 1], [a0, 360 - a0]) + rnd.uniform(-6, 6); t = math.radians(a); s, c = math.sin(t), math.cos(t); q = abs(180 - a) / 82; e = rnd.uniform(-9, 9) - 10 * q
            with tag(m, 'hair'): spike(m, (s * rx, y0 - 6 + rnd.uniform(-5, 5), c * rz + z0), (s * (r + rnd.uniform(-3, 6)), y1 + e, c * r + z0), wd, thick, (s, -.2, c), paint, bend=(s * 6, 0, c * 6), mid=.4, mid_w=1.05)

HAIR22 = ((156, 160, 178), (188, 192, 208), (208, 212, 226), (222, 226, 238))
def head22(m, sh):
    """Uraume: cabelo claro reto com presilhas; aqui com as pontas viradas para fora."""
    face(m, sh, 104, 157, 38, -34, m.skin, fringe=97, zf=52); ears(m, 45, 94, 119, -20, -6, 7); hr = solid(*HAIR22)
    V = Vz([(22, 14, 22, -18), (28, 32, 36, -34), (38, 43, 48, -46), (52, 52, 57, -57), (70, 58, 61, -63), (94, 62, 62, -68), (118, 65, 60, -72), (146, 62, 56, -68)])
    wig(m, sh, [(0, 90), (9, 92), (18, 90), (28, 92), (37, 94), (47, 96), (54, 112), (58, 140), (64, 150), (72, 148), (84, 148), (92, 146), (97, 98), (107, 96), (113, 130), (118, 148), (135, 149), (158, 148), (180, 149)], V, solid(*HAIR22[:2]), P(head=True, hair=True, front_bias=1.0), tuck=lambda a: lerp(abs(a), [0, 84, 94, 110, 120, 180], [2, 2, 10, 10, 2, 0]), inset=60)
    fringe(m, V, both_([(62, 100, 66, 153, 9), (76, 98, 82, 151, 10), (118, 96, 121, 152, 11), (134, 96, 137, 154, 11), (152, 96, 154, 153, 11), (180, 96, 180, 154, 11), (6, 60, 7, 93, 8), (20, 60, 22, 94, 8), (34, 62, 36, 97, 8)]), hr, out=1.07, th=5)
    with tag(m, 'pin'):
        for k in (1, -1): flat(m, [(k * 55, 60, 0), (k * 58, 64, 10), (k * 59, 75, 13), (k * 58, 83, 1), (k * 59, 76, -12), (k * 57, 64, -9)], 8, W_HEAD, solid((150, 40, 62), (204, 70, 92), (224, 104, 122)), (k, 0, .1))
    with tag(m, 'gearstud'):
        for k in (1, -1):
            for y, z in ((113, -9), (117, -7)): cap(m, (k * 52, y, z), (1.8, 1.8, 1.8), solid((150, 150, 162), (210, 212, 222)), rows=2, n=6, low=1.4)

HAIR24 = ((30, 29, 38), (42, 40, 52), (54, 51, 65), (66, 63, 78))
def head24(m, sh):
    """Ishigori de cabelo solto: topete caído em mechas, nuca comprida."""
    face(m, sh, 92, 148, 38, -16, m.skin, fringe=80); ears(m, 38, 76, 106, -10, 7, 8); h4 = solid(*HAIR24)
    V = Vz([(13, 15, 40, 0), (20, 27, 55, -12), (32, 39, 66, -21), (46, 45, 75, -25), (58, 47, 77, -27), (78, 45, 66, -26), (100, 43, 52, -26), (120, 38, 42, -24)])
    shell_(m, sh, HAIR24, [(-180, 118), (-150, 118), (-130, 112), (-112, 98), (-98, 74), (-82, 72), (-68, 84), (-58, 100), (-46, 90), (-32, 74), (-16, 66), (0, 62), (12, 62), (24, 66), (38, 76), (52, 98), (60, 100), (68, 84), (82, 72), (98, 74), (112, 98), (130, 112), (150, 118), (180, 118)], V)
    fringe(m, V, [(-4, 32, -11, 72, 9), (5, 32, 1, 67, 9), (-11, 34, -21, 88, 10), (-20, 36, -33, 104, 10), (-30, 38, -47, 108, 10), (13, 34, 21, 76, 9), (21, 36, 33, 94, 9), (32, 40, 46, 102, 10), *both_([(56, 46, 62, 100, 8), (106, 66, 108, 124, 11), (120, 68, 122, 128, 12), (138, 70, 140, 124, 12), (160, 70, 162, 126, 12), (180, 70, 180, 120, 12)])], h4, out=1.05)
    rnd = np.random.RandomState(4)
    for el, az in golden(26, 6, 88):
        if el < 26 and abs(az) > 100: continue
        e, a = math.radians(el), math.radians(az); d = np.array([math.cos(e) * math.sin(a), -math.sin(e), math.cos(e) * math.cos(a)]); p = np.array([0, 54, 24]) + d * np.array([42., 41, 50]); t = np.cross(d, (0, 1, .3)); t /= np.linalg.norm(t); t = t * rnd.choice([-1, 1])
        with tag(m, 'hair'): spike(m, p - t * 14 - d * 6, p + t * 15 - d * 3, 12, 6, d, h4, bend=d * 5, mid=.5, mid_w=1.1)
    tufts(m, [(94, 128, 38, 9, 12, 96)], solid(*HAIR24), 6, z0=-6, rx=38, rz=30, thick=4)

WHITE25 = ((168, 164, 172), (198, 195, 200), (220, 217, 221), (232, 230, 233))
def head25(m, sh):
    """Higuruma velho: juba branca em pontas e barba enorme."""
    zf = profile(sh, 96) - 1; face(m, sh, 92, 146, 37, -16, m.skin, zf=zf); ears(m, 36, 82, 112, -10, 6, 9); w4 = solid(*WHITE25)
    V = Vz([(20, 18, 40, -10), (30, 34, 54, -26), (44, 44, 63, -36), (60, 47, 67, -42), (80, 45, 58, -44), (100, 47, 44, -46), (124, 54, 30, -48), (150, 58, 20, -46), (166, 50, 12, -40)])
    shell_(m, sh, WHITE25, [(0, 60), (12, 62), (22, 66), (34, 74), (44, 84), (52, 102), (60, 108), (66, 90), (76, 82), (90, 82), (99, 100), (108, 128), (120, 150), (150, 162), (180, 164)], V)
    crown(m, 62, -4, 88, (0, 70, 12), (44, 48, 48), lambda el, az: 64 if el > 35 else 62, 14, 7, w4, 25, lift=2, var=.15, skip=lambda el, az: el < 32 and abs(az) < 50 or el < 14 and abs(az) < 96)
    fringe(m, V, both_([(4, 36, 9, 70, 9), (18, 38, 26, 80, 9), (32, 40, 40, 90, 9), (46, 44, 52, 104, 9), (60, 46, 64, 98, 8)]), w4, out=1.07)
    tufts(m, ((84, 128, 64, 11, 12, 92), (104, 146, 72, 13, 12, 88), (122, 164, 78, 13, 12, 84), (134, 178, 66, 11, 12, 96)), w4, 25, thick=7)
    with tag(m, 'gearbeard'):
        m.loft([oval(y, -h, h, b, a, 16, 2.2) for y, h, a, b in ((112, 28, 64, 26), (122, 41, 71, 6), (138, 50, 76, -4), (156, 49, 82, 4), (174, 44, 86, 20), (192, 36, 90, 42), (208, 24, 93, 62), (220, 8, 94, 78))], W_HEAD, w4)
        rnd = np.random.RandomState(7)
        for y, h, a, n, L, wd in ((114, 30, 66, 7, 34, 10), (128, 44, 72, 10, 36, 11), (146, 50, 78, 11, 36, 11), (164, 47, 84, 11, 34, 11), (182, 40, 88, 9, 30, 10), (198, 30, 91, 7, 26, 9)):
            for i in range(n):
                u = lerp(i, [0, n - 1], [-1, 1]); t = u * 1.75; s, c = math.sin(t), math.cos(t); zc = lerp(y, [112, 140, 220], [40, 34, 80]); p = np.array([h * s * .92, y - 6 + rnd.uniform(-3, 3), zc + (a - zc) * c * .94]); q = p + np.array([s * 12 + rnd.uniform(-3, 3) - p[0] * .1, L * rnd.uniform(.85, 1.15), c * 7 + 3]); spike(m, p, q, wd, 6, (s, -.1, c + .1), w4, bend=(s * 4, 0, c * 4), mid=.45, mid_w=1.05)
        for k in (1, -1):                                      # bigode
            for x, y, L in ((3, 112, 26), (12, 112, 34), (22, 114, 36)): spike(m, (k * x, y, 68 - x * .25), (k * (x + 14), y + L, 72 - x * .5), 9, 6, (k * .3, 0, 1), w4, bend=(k * 4, -4, 4), mid=.4, mid_w=1.1)

HAIR29 = ((26, 25, 30), (38, 36, 42), (50, 48, 55), (62, 60, 68))
def head29(m, sh, V, dy=-1, dz=-4, tones_=HAIR29, wide_=1.05):
    """Junpei: cabelo que cobre um olho. V: volume na folha."""
    face(m, sh, 88 + dy, 143 + dy, 35, -20, m.skin, fringe=60 + dy); ears(m, 34, 82 + dy, 110 + dy, -20 + dz, 2 + dz, 9); H = P(head=True, front_bias=1.0, hair=True)
    shell_(m, sh, tones_, [(a, y + dy) for a, y in [(-180, 142), (-150, 140), (-125, 130), (-110, 112), (-100, 86), (-88, 82), (-76, 104), (-66, 134), (-55, 140), (-42, 134), (-30, 126), (-18, 118), (-8, 100), (0, 72), (8, 58), (18, 54), (30, 56), (42, 60), (52, 68), (60, 92), (68, 88), (80, 80), (95, 84), (106, 104), (120, 128), (150, 140), (180, 142)]], V)
    fringe(m, V, [(a, y + dy, b, t + dy, w) for a, y, b, t, w in [(8, 34, -6, 118, 13), (4, 36, -20, 130, 14), (-10, 40, -34, 138, 14), (-26, 44, -48, 146, 14), (-46, 50, -62, 142, 13), (-64, 56, -76, 118, 12), (14, 36, 28, 62, 12), (24, 36, 42, 66, 12), (40, 40, 54, 78, 11), (58, 46, 64, 82, 10), (112, 70, 112, 132, 12), (-112, 70, -112, 132, 12), (130, 74, 132, 142, 13), (-130, 74, -132, 142, 13), (152, 78, 154, 146, 13), (-152, 78, -154, 146, 13), (180, 80, 178, 148, 13)]], H, out=wide_)
    tufts(m, [(94 + dy, 128 + dy, 57, 10, 13, 66), (108 + dy, 146 + dy, 48, 7, 13, 112)], solid(*tones_), 9, z0=-8 + dz, rx=44, rz=40)

def head30(m, sh, dy=0, dz=0, gz=0, wood=((112, 92, 78), (146, 122, 104), (164, 140, 120))):
    """Mechamaru: a cabeça de madeira do personagem original."""
    m.move = (0, dy, dz); Z0 = 640.; H = [(15, 12, 596, 640, 0), (20, 24, 583, 646, 0), (30, 33, 574, 653, 1), (44, 37.5, 570, 658, 2), (62, 38.5, 569, 659, 2), (76, 37.5, 570, 656, 2), (88, 34.5, 568, 653, 3), (98, 30, 571, 648, 4), (112, 26.5, 576, 640, 4), (124, 22, 577, 632, 4), (133, 16, 581, 626, 3), (139, 8, 586, 620, 2)]
    head(m, [(y, w, Z0 - a, Z0 - b, k) for y, w, a, b, k in H], wood[-1], wood[0], ymax={0: 137, 1: 128, 3: 128, 2: 100}, bias=3.0, neck=None, xmax=lambda y: lerp(y, [q[0] for q in H], [q[1] * .9 for q in H]))
    for k in (1, -1):
        with tag(m, 'glow'): cap(m, (k * 16, 79, 66 + gz), (4.8, 4.8, 3.4), solid((52, 132, 84), (110, 200, 146)), rows=3, n=8, low=1.2)
        with tag(m, 'bolt'): rope(m, [(k * 33, 72, 23), (k * 40, 72, 23)], [9, 7.5], solid(*wood), W_HEAD, n=8)
    m.move = (0, 0, 0)

BLUE31 = ((96, 134, 152), (128, 168, 184), (154, 192, 206), (178, 212, 224))
def head31(m, sh, hair_, eye=118, chin=176, fw=36, dz=0, ear=(100, 134), spiky=True, bun=(36, 32, 17), wmul=1., brow=100, zf=None):
    """Kashimo: franja em pontas, mechas ao lado do rosto e dois coques."""
    dy = eye - 118; face(m, sh, eye, chin, fw, -22 + dz, m.skin, fringe=brow, zf=zf); ears(m, fw, *ear, -5 + dz, 13 + dz, 8); d, h4 = solid(*hair_[:2]), solid(*hair_); H = P(head=True, front_bias=1.0, hair=True)
    V = Vz([(42, 14, 41, -3), (52, 36, 57, -27), (64, 47, 69, -35), (76, 50, 74, -39), (88, 51, 77, -41), (112, 51, 73, -39), (140, 47, 55, -35), (170, 41, 43, -27)], dy, dz); V = [(y, w * wmul, a, b) if spiky or y > 78 else (y, w * .84, B.ZL - (B.ZL - a) * .78, B.ZL - (B.ZL - b) * .86) for y, w, a, b in V]; up = lambda L: [(a, y + dy, b, t + dy, w) for a, y, b, t, w in L]
    shell_(m, sh, hair_, [(a, y + dy) for a, y in [(0, 122), (6, 112), (12, 122), (20, 104), (28, 106), (38, 110), (46, 124), (52, 150), (57, 176), (63, 180), (69, 168), (74, 110), (84, 92), (97, 94), (106, 124), (120, 150), (150, 158), (180, 160)]], V)
    fringe(m, V, up([(0, 60, -2, 142, 9), (-10, 60, -14, 122, 9), (12, 60, 14, 128, 9), (-22, 60, -26, 112, 9), (24, 60, 28, 114, 9), (-36, 62, -42, 122, 9), (36, 62, 42, 124, 9), (54, 70, 60, 182, 10), (-54, 70, -60, 182, 10)]), H, out=1.04)
    if spiky: crown(m, 64, -34, 74, (0, 92 + dy, -4 + dz), (44, 46, 46), lambda el, az: 66 + 18 * smooth(100, 165, abs(az)) - max(0, el - 30) * .1, 14, 7, h4, 31, lift=4, var=.13, skip=lambda el, az: abs(az) < 84 or el < -12 and abs(az) < 118 or el > 58 and abs(az) < 120)
    bx, by, bz = bun
    with tag(m, 'hairbun' if not spiky else 'hair'):
        for k in (1, -1):
            cap(m, (k * bx, by, bz), (17, 16, 17), h4, rows=6, n=10, low=1.3); torus(m, (k * (bx - 4), by + 12, bz - 1), 9, 3, W_HEAD, d, n=10, k=5, tilt=(k * 3, 0))
            for j in range(3): strand(m, [(k * bx + 16.5 * math.sin(t) * math.cos(j * 1.05), by - 15.5 * math.cos(t), bz + 16.5 * math.sin(t) * math.sin(j * 1.05)) for t in np.linspace(-1.4, 1.4, 6)], [1.2] * 6, [1.2] * 6, solid(hair_[0]), W_HEAD)
    return V

def head32(m, sh, dz=-8):
    """Yaga boneco: cabelo espetado, laterais de retalho e olhos de botão."""
    face(m, sh, 95, 153, 37, -32, m.skin, fringe=62, wide_jaw=.12); ears(m, 36, 82, 118, -8 + dz, 8 + dz, 12)
    hair_, under = ((50, 40, 38), (70, 57, 53), (86, 71, 66), (98, 82, 76)), ((38, 42, 48), (52, 57, 64)); h4 = solid(*hair_)
    V = Vz([(22, 14, 38, -2), (30, 30, 56, -22), (40, 38, 64, -32), (55, 41, 66, -38), (70, 42, 65, -38), (90, 42, 62, -36), (112, 39, 52, -33), (130, 35, 42, -28)], 0, dz)
    with tag(m, 'gearside'): wig(m, sh, [(0, 60), (12, 59), (24, 59), (36, 61), (45, 66), (51, 92), (57, 98), (64, 90), (74, 82), (88, 80), (98, 86), (106, 116), (116, 122), (150, 124), (180, 124)], V, solid(*under), solid(*under), tuck=lambda a: lerp(abs(a), [0, 50, 90, 180], [2, 4, 4, 0]), inset=36)
    with tag(m, 'hair'): crown(m, 62, 16, 90, (0, 66, 10 + dz), (36, 40, 46), lambda el, az: 55 + max(0, 60 - el) * .08, 15, 7, h4, 32, lift=2, var=.12, skip=lambda el, az: el < 26 and abs(az) < 40)
    with tag(m, 'gearbutton'):
        for k in (1, -1):
            c, o = np.array((k * 21, 94, B.ZL - side(sh, 88)[0] - 5)), np.array((k * .3, 0, 1.)); o /= np.linalg.norm(o); disc = lambda r, n=14: [(r * math.sin(2 * math.pi * i / n), r * math.cos(2 * math.pi * i / n)) for i in range(n)]
            plane(m, c, disc(13.5), 7, W_HEAD, solid((20, 19, 21), (33, 31, 34)), o); plane(m, c + o * 3, disc(9.5), 4, W_HEAD, solid((14, 13, 15), (24, 23, 26)), o)
            for a, b in (((-4.6, -4.6), (4.6, 4.6)), ((4.6, -4.6), (-4.6, 4.6))): u = np.cross((0, 1, 0), o); rope(m, [c + o * 6 + u * a[0] + np.array([0, a[1], 0]), c + o * 7.4, c + o * 6 + u * b[0] + np.array([0, b[1], 0])], 1.15, solid((120, 114, 104), (168, 160, 148)), W_HEAD, n=5)

GOLD36 = ((150, 112, 36), (226, 186, 88))
def head36(m, sh, eye, chin, back, ear, ring, glass, zg=None):
    """Miguel: rosto, óculos azuis e argolas; o chapéu é de cada roupa."""
    face(m, sh, eye, chin, 37, back, m.skin, fringe=eye + 12, ymax={0: chin - 3, 2: chin - 11}); ears(m, 37, *ear, 9)
    k0 = solid((24, 24, 32), (40, 40, 52)); z = zg or profile(sh, (glass[0] + glass[1]) / 2 + 3) + 3; g0, g1 = glass
    for k in (1, -1):
        with tag(m, 'glass'): flat(m, [(k * 2, g0, z), (k * 38, g0, z - 9), (k * 37, g1, z - 9), (k * 6, g1, z)], 4, W_HEAD, P(head=True, front_bias=1.), (k * .22, 0, 1))
        with tag(m, 'gearframe'): strand(m, [(k * 37, g0 + 3, z - 9), (k * 41, g0 + 4, z - 26), (k * 42, g0 + 6, 0)], [3.4, 3, 2.4], [2, 2, 2], k0, W_HEAD)
        with tag(m, 'ring'): loop(m, (k * 43, *ring), 8, 1.9, W_HEAD, solid(*GOLD36), (1, 0, k * .35))
GOLDEN = lambda a: (a[..., 0] > 110) & (a[..., 0] - a[..., 2].astype(int) > 80)
FIT36 = dict(tips=0, clamp=False, splay=26, notch=0, marks='front', skin=lambda a: (a[..., 0] > 70) & (a[..., 0] - a[..., 2] > 24) & (a[..., 1] < .84 * a[..., 0]) & (a[..., 1] > .52 * a[..., 0]))

HAIR38 = ((158, 134, 86), (196, 174, 118), (216, 196, 142), (228, 212, 160))
def head38(m, sh):
    """Reggie: cabelo loiro comprido partido de lado e cavanhaque."""
    f = lambda L: remap(L, (16, 84, 147, 188), (11, 77, 141, 160)); face(m, sh, 77, 141, 36, -17, m.skin, fringe=52); ears(m, 36, 66, 100, -9, 6, 8); h4 = solid(*HAIR38)
    V = Vz([(11, 12, 40, 0), (20, 30, 56, -12), (32, 38, 67, -22), (46, 43, 70, -27), (68, 45, 68, -32), (92, 48, 60, -40), (116, 55, 46, -54), (138, 62, 32, -68), (158, 57, 18, -66)])
    shell_(m, sh, HAIR38, f([(0, 44), (8, 46), (16, 50), (26, 58), (36, 74), (42, 104), (47, 142), (54, 160), (64, 158), (70, 100), (76, 74), (90, 74), (96, 110), (104, 162), (120, 178), (150, 186), (180, 188)]), V, tuck=lambda a: lerp(abs(a), [0, 45, 90, 180], [2, 6, 4, 0]), inset=60)
    for k in (1, -1): lock(m, [(k * 41, 56, 32), (k * 46, 92, 30), (k * 54, 122, 24), (k * 60, 146, 16)], 8, 6, h4, W_HEAD, (1, 1.1, 1.15, .7))
    fringe(m, V, [(a, y - 6, b, t - 6, w) for a, y, b, t, w in ((8, 24, -20, 60, 12), (10, 24, 26, 62, 12), (4, 26, -36, 80, 12), (18, 28, 40, 84, 11))], P(head=True, front_bias=1.0, hair=True), out=1.03)

HAIR39 = ((150, 148, 104), (186, 184, 136), (206, 204, 158), (220, 218, 174))
def head39(m, sh, dy=-4, dz=-3):
    """Hazenoki: cabelo claro espetado e comprido na nuca."""
    face(m, sh, 105 + dy, 158 + dy, 38, -34 + dz, m.skin, fringe=74 + dy); ears(m, 38, 84 + dy, 126 + dy, -17 + dz, 2 + dz, 10); h4 = solid(*HAIR39)
    V = Vz([(28, 20, 32, -24), (40, 37, 50, -34), (52, 44, 57, -39), (66, 47, 56, -41), (88, 48, 52, -41), (112, 45, 38, -40), (140, 40, 12, -44), (166, 32, -4, -42)], dy, dz)
    shell_(m, sh, HAIR39, [(a, y + dy) for a, y in [(0, 66), (10, 64), (20, 64), (32, 68), (42, 78), (49, 96), (55, 100), (62, 88), (74, 82), (90, 88), (99, 126), (112, 150), (130, 160), (180, 168)]], V)
    crown(m, 74, 6, 90, (0, 78 + dy, 4 + dz), (42, 46, 48), lambda el, az: 66 if el > 30 else 62, 15, 7, h4, 39, lift=3, var=.13, skip=lambda el, az: el < 24 and abs(az) < 52)
    tufts(m, [(a + dy, b + dy, r, n, w, 98) for a, b, r, n, w in ((92, 140, 60, 11, 10), (112, 160, 58, 12, 10), (130, 178, 54, 11, 10))], h4, 39, z0=-5 + dz)

# contorno da frente do sapato de cá na vista de lado, da canela ao bico (linha, x da folha)
TOE = {'36_suit': [(940, 668), (950, 664), (961, 657), (969, 648), (984, 627), (993, 623), (1002, 620)], '36_army': [(940, 652), (950, 650), (962, 641), (969, 623), (985, 603), (997, 599), (1009, 597)], '39_army': [(933, 668), (950, 664), (962, 654), (972, 642), (982, 619), (990, 610), (1000, 607)],
       '29_rock': [(939, 657), (953, 652), (962, 640), (964, 620), (973, 612), (986, 608), (994, 599)], '25_judge': [(948, 646), (969, 636), (981, 623), (990, 606), (996, 584), (1004, 580)], '32_patch': [(951, 659), (963, 652), (978, 639), (984, 620), (993, 599), (1001, 594)],
       '30_butler': [(935, 662), (949, 659), (964, 647), (979, 630), (987, 610), (990, 590), (1000, 582)], '30_knight': [(922, 646), (944, 638), (960, 628), (975, 609), (995, 583), (1004, 563)], '31_farm': [(905, 652), (932, 649), (952, 642), (965, 629), (974, 602), (982, 594), (992, 589), (1000, 586)],
       '31_thunder': [(918, 662), (945, 660), (966, 640), (981, 613), (993, 590), (1003, 583)], '22_punk': [(905, 636), (923, 623), (936, 599), (948, 595), (955, 591), (964, 588)], '38_kilt': [(928, 695), (936, 689), (951, 675), (966, 662), (978, 639), (986, 629), (1001, 621)]}
def FAR(s, L): return {1: list(L), 3: [(y, s - x) for y, x in L]}      # perna de trás nas duas vistas de lado; s: soma dos dois eixos
def chain(m, path, r, paint, w, step=9):
    """Corrente: elos que engrossam e afinam ao longo do caminho."""
    Q = np.array(path, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; n = max(int(L[-1] / step), 2); at = lambda s: np.array([lerp(s, L, Q[:, i]) for i in range(3)]); P_, R_ = [], []
    for i in range(n):
        for t, k in ((0, .55), (.3, 1.15), (.7, 1.15)): P_.append(at(L[-1] * (i + t) / n)); R_.append(r * k)
    P_.append(Q[-1]); R_.append(r * .55); rope(m, P_, R_, paint, w, n=6)
def buckle(m, c, w, h, r, paint, weight, normal=(0, 0, 1), pin=True):
    """Fivela vazada."""
    o = np.array(normal, float); o /= np.linalg.norm(o); u = np.cross((0, 1, 0), o); u /= np.linalg.norm(u); c = np.array(c, float); q = [c + u * a * w + np.array([0, b * h, 0]) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for a, b in [(q[i], q[(i + 1) % 4]) for i in range(4)] + ([(c - u * w * .2, c + u * w)] if pin else []): rope(m, [a, (a + b) / 2 + o * .8, b], r, paint, weight, n=6)

def curl(m, p, az, L, r, w, paint, up=1., side=0.):
    """Respingo: sai do corpo, sobe e se enrola na ponta. p: raiz; az: graus em volta do corpo (0 na frente, 90 à esquerda do personagem)."""
    t = math.radians(az); o = np.array([math.sin(t), 0, math.cos(t)]); v = np.array([math.cos(t) * side, -up, -math.sin(t) * side]); p = np.array(p, float); L = L * 1.3
    rope(m, [p - o * r + 0 * v, *[p + o * L * a + v * L * b for a, b in ((.3, .02), (.62, .14), (.86, .38), (.88, .68), (.68, .86), (.48, .74), (.5, .56))]], [r * k for k in (1.7, 1.15, .78, .62, .55, .5, .4, .12)], paint, w, n=6)
def bolt_(m, p, az, L, r, w, paint, up=.3, seed=0):
    """Raio: zigue-zague que afina, com um galho."""
    rnd = np.random.RandomState(seed); t = math.radians(az); o = np.array([math.sin(t), -up, math.cos(t)]); o /= np.linalg.norm(o); L = L * 1.3; s = np.cross(o, (0, 1, 0)); s /= np.linalg.norm(s); u = np.cross(s, o); p = np.array(p, float)
    Q = [p - o * r] + [p + o * L * k + (s * rnd.uniform(-1, 1) + u * (1 if i % 2 else -1) * rnd.uniform(.5, 1.5)) * L * .12 for i, k in enumerate((.26, .5, .76))] + [p + o * L]
    rope(m, Q, [r * k for k in (1.8, 1.15, .8, .5, .05)], paint, w, n=5); g = Q[2]; rope(m, [g, g + o * L * .2 + u * L * .12, g + o * L * .24 + u * L * .4], [r * .65, r * .42, r * .05], paint, w, n=5)
