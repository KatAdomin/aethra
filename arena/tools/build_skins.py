#!/usr/bin/env python3
"""Gera client/assets/skins/characterNN.<skin>.glb a partir das folhas em tools/reference/skins/.

Usa as mesmas peças de build_characters.py. O esqueleto tem os mesmos ossos do personagem original,
então animações, armas na mão e efeitos funcionam sem nenhuma mudança.

As oito primeiras estão neste arquivo; as seguintes têm o próprio arquivo em tools/outfits/.

Uso:  python3 tools/build_skins.py [character01.casual …]
"""
import importlib, math, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
import build_characters as B
from build_characters import (Mesh, Sheet, both, button, cap, ears, golden, hand, head, head01, head02, head03, head04, head09, head10, mirror, oval,
                              project as P, rigid, smooth, solid, spike, squeeze_to, strand, torus, w_arm, w_leg, w_torso)

OUT = B.ROOT / 'client' / 'assets' / 'skins'
FOOT = np.array(B.FOOT, float)

# ------------------------------------------------------------------ peças
def tones(sh, box, n=3, pick=None):
    """n tons, do escuro ao claro, tirados de um trecho da folha (sem os traços do contorno)."""
    a = np.asarray(sh.img.crop(box)).reshape(-1, 3).astype(float); a = a[a.max(1) > 14]
    if pick: a = a[pick(a[:, 0], a[:, 1], a[:, 2])]
    a = a[np.argsort(a.sum(1))]; a = a[int(len(a) * .08):int(len(a) * .97)]
    return tuple(tuple(int(v) for v in np.median(q, 0)) for q in np.array_split(a, n))

def rings_loft(m, rows, weight, paint, n=16, e=2.7, **kw):
    """rows: (linha, meia largura, z de trás, z da frente[, inclinação])."""
    R = [oval(r[0], -r[1], r[1], r[2], r[3], n, e, r[4] if len(r) > 4 else 0) for r in rows]; m.loft(R, weight, paint, **kw); return R

def lining(m, ring, weight, col, depth=18, k=.94, down=True):
    """Avesso de uma barra ou gola: espessura e o interior escuro."""
    r = np.array(ring, float); c = r.mean(0); f = np.array([k, 1, k]); i = c + (r - c) * f; d = np.array([0, -depth if down else depth, 0])
    m.loft([r, i, c + (i - c) * np.array([.95, 1, .95]) + d], weight, solid(*col), cap0=False, cap1=False, inward=True)

def hem(ring, fn): return [(x, fn(x, z, y), z) for x, y, z in ring]

def limb(m, rows, w, paint, side, n=8, e=3.2, keep=None, kz=.85, tilt=0, cap0=True, cap1=False, **kw):
    """Manga, braço ou perna de um lado só. rows: (linha, x0, x1, z0 da folha, z1 da folha) medidos no lado esquerdo da folha."""
    mir = (lambda r: r) if side == 'R' else mirror
    R = [mir(oval(y, x0 - B.CX, x1 - B.CX, B.ZL - b, B.ZL - a, n, e, tilt if i == len(rows) - 1 else 0)) for i, (y, x0, x1, a, b) in enumerate(rows)]
    m.loft(R, w(side), paint or P(front_bias=.9, squeeze=keep and squeeze_to(R, keep, kz), **kw), cap0=cap0, cap1=cap1); return R
def limbs(m, rows, w, paint=None, inside=None, **kw):
    for s in 'RL':
        R = limb(m, rows, w, paint, s, **kw)
        if inside: lining(m, R[-1], w(s), inside, k=.86, depth=16)

def cut(sh, rows, inner, sides, x=100):
    """Linhas de manga: borda externa medida na folha, interna e profundidade por tabela."""
    f = lambda t, y, i=None: np.interp(y, sorted(t), [t[k] if i is None else t[k][i] for k in sorted(t)])
    out = []
    for i, y in enumerate(rows):
        x0, x1 = sh.seg(y, x); x1 = min(x1, f(inner, y)); a, b = f(sides, y, 0), f(sides, y, 1)
        if i == 0: x0 += 3; x1 -= 4; a += 14; b -= 14
        out.append((y, x0, x1, a, b))
    return out
def pants(sh, over, rows):
    """Linhas de perna medidas na folha; over cobre as que têm outra peça na frente."""
    out = []
    for y in sorted(set(rows) | set(over)):
        if y in over: out.append((y, *over[y])); continue
        x0, x1 = sh.seg(y, 160 if y < 850 else 140); z0, z1 = sh.body_z(y); out.append((y, x0, x1, B.ZL - z1, B.ZL - z0))
    return out

def foot(x0, x1, a, b):
    """Contorno da sola: o molde dos personagens esticado até as medidas da folha."""
    lo, hi = FOOT.min(0), FOOT.max(0); t = (FOOT - lo) / (hi - lo); X0, X1 = B.CX - x1, B.CX - x0; Z0, Z1 = B.ZL - b, B.ZL - a
    return [(X0 + u * (X1 - X0), Z0 + v * (Z1 - Z0)) for u, v in t]
def shoe(m, sole, upper, sole_y, F, levels, top, bottom):
    """levels: (linha, ponta do bico na vista de lado, encolhimento); top: (linha, x0, x1, z0, z1 da folha, inclinação)."""
    y, x0, x1, a, b, t = top
    B.shoe(m, sole, upper, sole_y, F, [(q, B.ZL - z, k) for q, z, k in levels], (y, B.CX - x1, B.CX - x0, B.ZL - b, B.ZL - a, t), bottom=bottom)

def hands(m, y, hz, dx=0, **kw):
    both(lambda s, mir: hand(m, s, mir, dict(cuff_end=y, hand_z=hz, hand_dx=dx, **kw)))

def plate(m, pts, thick, weight, paint, edge=None, back=False):
    """Chapa: contorno (x, y, z) preenchido em leque, com espessura para a frente."""
    A = np.array(pts, float); F = A + np.array([0, 0, -thick if back else thick]); c, k = F.mean(0), (0, 0, -1 if back else 1)
    for i in range(len(A)):
        j = (i + 1) % len(A); m.tri(c, F[i], F[j], weight, paint, k); m.quad(A[i], A[j], F[j], F[i], weight, edge or paint, (A[i] + A[j]) / 2 - A.mean(0))
def star(m, x, y, z, w, h, weight, paint, d=5):
    """Broche de quatro pontas, em relevo."""
    V = [(x, y - h, z), (x + w * .22, y - h * .22, z), (x + w, y, z), (x + w * .22, y + h * .22, z), (x, y + h, z), (x - w * .22, y + h * .22, z), (x - w, y, z), (x - w * .22, y - h * .22, z)]
    c = np.array([x, y, z + d])
    for i in range(8): m.tri(c, V[i], V[(i + 1) % 8], weight, paint, (np.array(V[i]) + V[(i + 1) % 8]) / 2 - (x, y, z - 8))

W_NECK = lambda p: (lambda s: {'neck': 1 - s, 'chest': s})(smooth(188, 214, p[1])) if p[1] > 172 else {'neck': .6, 'head': .4}
W_COLLAR = lambda p: {'chest': .75, 'neck': .25}
def neck(m, rows, chin, ymax=None, back=False, flat=999):
    """Pescoço à mostra, pintado pela folha. chin: até onde vai o queixo em cada vista; back: nuca de cor lisa,
    quando a folha mostra outra peça ali; flat: linha a partir da qual os lados também são lisos."""
    f, g = P('all', front_bias=1.3, ymin=chin, ymax=ymax, squeeze=lambda p: p[0] * .9), solid(*m.skin[:2])
    rings_loft(m, rows, W_NECK, lambda q, t, n: (g if back and n[2] < .15 or abs(n[0]) > .55 and max(p[1] for p in t) > flat else f)(q, t, n), n=12, e=2.2, cap0=False, cap1=False)

def moved(m, dy, fn, dz=0): m.move = (0, dy, dz); fn(); m.move = (0, 0, 0)

def hood(m, rings, v, lining_cols, n=20):
    """Capuz caído: rings de baixo para cima, como a gola; v = (linha do fundo do decote, meia largura, inclinação)."""
    y0, hw, k = v; R = [np.array(oval(r[0], -r[1], r[1], r[2], r[3], n, 2.5, r[4], phase=0)) for r in rings]
    dip = np.array([max(-1e9, y0 - abs(x) * k) if z > 0 and abs(x) < hw else -1e9 for x, _, z in R[-1]])
    for i, r in enumerate(reversed(R)): r[:, 1] = np.maximum(r[:, 1], dip + i * 3.5)
    m.loft(R, W_COLLAR, P('all', front_bias=1.5), cap0=False, cap1=False); top = R[-1]; c = top.mean(0); f = np.array([.86, 1, .84]); i0 = c + (top - c) * f
    m.loft([top, i0], W_COLLAR, solid(*lining_cols[1:]), cap0=False, cap1=False); low = c + (i0 - c) * np.array([.9, 1, .9]); low[:, 1] = np.maximum(i0[:, 1], top[:, 1].mean()) + 26
    m.loft([i0, low], W_COLLAR, solid(*lining_cols[:2]), cap0=False, cap1=False, inward=True)
def cord(m, path, r, paint, tip=None):
    strand(m, path, [r] * len(path), [r] * len(path), paint, rigid('chest'))
    if tip: strand(m, [path[-1], np.array(path[-1]) + (0, tip, 1)], [r * 1.6] * 2, [r * 1.6] * 2, paint, rigid('chest'))

def hips(m, rows, ymin, paint=None): rings_loft(m, rows, lambda p: {'hips': 1}, paint or P('fb', ymin=ymin), n=14, e=2.6)
def side_in(a, k): return lambda p: math.copysign(min(abs(p[0]), a) + max(0, abs(p[0]) - a) * k, p[0])   # puxa a tinta das laterais para dentro

# ------------------------------------------------------------------ skins
def character01_casual(m, sh):
    """Blusão claro e largo, calça justa e tênis."""
    m.dark = (150, 146, 154); m.skin = tones(sh, (68, 512, 108, 575)); ink = ((14, 12, 18), (18, 16, 22))
    m.joints = {'upperArmR': (-88, 238, -10), 'lowerArmR': (-116, 372, -14), 'handR': (-136, 497, 8), 'upperLegR': (-44, 515, 10), 'lowerLegR': (-62, 702, 0), 'footR': (-76, 925, -6)}
    T = [(202, 51, -40, 15, 4), (211, 76, -45, 24, 2), (221, 93, -47, 29), (240, 87, -53, 41), (262, 83, -53, 51), (300, 80, -52, 55), (350, 77, -51, 62), (400, 76, -53, 69), (430, 82, -56, 72), (452, 89, -58, 80), (476, 90, -58, 74), (497, 90, -52, 80), (516, 91, -46, 72)]
    R = [oval(r[0], -r[1], r[1], r[2], r[3], 18, 2.8, r[4] if len(r) > 4 else 0) for r in T]
    R[-1] = hem(R[-1], lambda x, z, y: np.interp(x, [-92, -10, 40, 92], [494, 519, 530, 531]) if z > 40 else np.interp(x, [-92, -60, -20, 38, 92], [514, 526, 531, 530, 513]) if z < -20 else np.interp(x, [-92, 92], [503, 520]))
    m.loft(R, w_torso, P('fb', ymin={0: 211, 2: 206}, squeeze=side_in(60, .8)), cap0=False, cap1=False); lining(m, R[-1], w_torso, ((92, 88, 98), (116, 112, 122))); lining(m, R[0], W_COLLAR, ((120, 114, 124), (150, 144, 152)), depth=14, k=.95, down=False)
    neck(m, [(158, 23, -27, 14), (178, 24, -30, 14), (190, 25.5, -32, 15), (197, 36, -36, 13), (203, 50, -38, 13), (214, 56, -40, 14)], {0: 176, 1: (4, 166, 18, 182), 3: (4, 166, 18, 182), 2: 172}, {0: 202, 1: 194, 2: 194, 3: 194})
    S = cut(sh, [219, 229, 250, 280, 312, 350, 380, 400, 425, 448, 466, 484], {219: 138, 240: 138, 300: 141, 350: 143, 400: 147, 422: 138, 440: 136, 460: 129, 478: 123, 484: 121}, {219: (612, 656), 250: (596, 660), 290: (591, 661), 400: (592, 659), 440: (577, 654), 460: (571, 650), 484: (574, 640)})
    limbs(m, S, w_arm, keep=.9, inside=((88, 84, 94), (110, 106, 116)), ymin={0: 215, 2: 216})
    limbs(m, [(481, 65, 115, 577, 633), (504, 64, 114, 578, 631)], w_arm, cap0=False, inside=((88, 84, 94), (110, 106, 116))); hands(m, 504, (577, 627))
    hips(m, [(490, 78, -40, 56), (524, 80, -38, 55), (538, 54, -26, 38)], {0: 534, 2: 536})
    legs = pants(sh, {486: (142, 222, 558, 640), 515: (140, 222, 556, 642), 924: (122, 175, 586, 646), 935: (123, 173, 590, 645)}, [545, 590, 640, 675, 692, 712, 740, 765, 800, 845, 872, 892, 910])
    limbs(m, legs, w_leg, n=10, e=2.7, side_from=575, keep=.95, ymin={0: 534, 1: 531, 2: 536, 3: 531}, inside=ink, tilt=-5)
    shoe(m, P(), P(), 969, foot(89, 174, 506, 649), [(969, 508, .98), (958, 524, .95), (944, 556, .92), (931, 580, .9)], (922, 124, 171, 592, 646, -5), 990.5)
    H = [(70, 40, 40, -40, 2), (104, 43, 47, -44, 3), (128, 42, 47, -44, 3), (137, 40, 47, -42, 3.5), (146, 38, 52, -40, 7), (152, 34.5, 49, -37, 4), (159, 27, 46, -34, 3), (166, 17, 43, -31, 4), (171, 9, 41, -28, 4), (174.5, 4, 38, -24, 4)]
    moved(m, 0, lambda: head01(m, H=H, ymax={0: 172, 1: (0, 157, 40, 176), 3: (0, 157, 40, 176)}, neck=None, hair=tones(sh, (170, 30, 270, 96), 5), band=tones(sh, (180, 104, 262, 126))))

def character01_fighter(m, sh):
    """Camiseta preta justa, calça larga presa no tornozelo e faixa na cintura; rosto à mostra."""
    m.dark = (14, 13, 19); m.skin = tones(sh, (64, 512, 104, 575)); cloth = tones(sh, (120, 600, 200, 850))
    m.joints = {'upperArmR': (-94, 232, -28), 'lowerArmR': (-116, 368, -28), 'handR': (-148, 495, -4), 'upperLegR': (-52, 500, 2), 'lowerLegR': (-80, 702, -6), 'footR': (-104, 940, -28)}
    neck(m, [(150, 23, -30, 10), (168, 25, -34, 8), (178, 26, -38, 8), (186, 33, -42, 10), (196, 40, -43, 11), (206, 43, -42, 12)], {0: 173, 1: (0, 160, 20, 176), 3: (0, 160, 20, 176), 2: 160}, {0: 199, 2: 184, 1: (-45, 176, 12, 196), 3: (-45, 176, 12, 196)}, flat=180)
    T = [(192, 41, -45, 13, 9), (199, 68, -56, 20, 5), (207, 92, -62, 26), (225, 90, -69, 40), (250, 86, -71, 52), (275, 82, -69, 57), (296, 75, -61, 55), (320, 69, -54, 54), (350, 64, -46, 54), (380, 62, -42, 56), (412, 63, -42, 57)]
    R = rings_loft(m, T, w_torso, P('fb', ymin={0: 206, 2: 194}, squeeze=side_in(50, .85)), n=18, cap0=False, cap1=False); lining(m, R[0], W_COLLAR, ((18, 17, 24), (26, 25, 33)), depth=10, k=.96, down=False)
    # manga curta e braço
    limbs(m, [(204, 125, 152, 618, 668), (213, 112, 152, 606, 677), (236, 106, 148, 603, 684), (258, 107, 144, 604, 686), (276, 104, 143, 607, 684), (296, 99, 146, 609, 679), (312, 96, 147, 609, 674)], w_arm, keep=.86, inside=((14, 13, 19), (20, 19, 26)), ymin={0: 212, 2: 218}, ymax={0: 306, 1: 303, 2: 312, 3: 303})
    limbs(m, [(300, 101, 143, 613, 670), (325, 97, 143, 612, 671), (345, 94, 138, 614, 668), (362, 90, 131, 618, 667), (380, 83, 128, 616, 666), (402, 76, 126, 609, 664), (425, 73, 118, 606, 659), (450, 69, 107, 604, 650), (475, 66, 97, 602, 640), (490, 64, 92, 598, 632), (504, 65, 99, 586, 630)], w_arm, keep=.7, kz=.62, cap0=False, ymin={0: 324, 1: 312, 2: 328, 3: 312})
    hands(m, 506, (579, 630), -5)
    # calça
    rings_loft(m, [(403, 69, -44, 61), (411, 70.5, -46, 64), (436, 75, -49, 66), (470, 89, -56, 67), (490, 95, -58, 67), (506, 98.5, -59, 67), (520, 96, -56, 65), (552, 60, -36, 44)], w_torso, P('fb', ymin={0: 418, 2: 413}), n=18)
    L = {486: (142, 226, 551, 664), 504: (130.5, 226, 546, 670), 522: (124.5, 226, 545, 671), 545: (119, 226, 544, 670), 580: (111, 224.5, 543, 672)}
    legs = pants(sh, L, [615, 650, 685, 702, 720, 735, 758, 775, 800, 822, 838, 852, 866, 876]) + [(885, 114, 170, 600, 675)]
    limbs(m, legs, w_leg, n=12, e=2.6, side_from=585, keep=.96, inside=(cloth[0], tuple(int(v * .7) for v in cloth[0])), ymin={0: 470, 2: 470})
    # faixa: laço e duas pontas
    sash = P('fb', ymin={0: 420}); w = lambda p: (lambda s: {'hips': 1 - s, 'upperLegL': s * .5, 'upperLegR': s * .5})(.35 * smooth(450, 550, p[1])); dk = solid(*tones(sh, (200, 470, 220, 530)))
    X = lambda q: [(x - B.CX, y, z) for x, y, z in q]
    for q in ([(185, 423, 62), (222, 426, 70), (222, 440, 70), (185, 438, 62)], [(270, 422, 62), (232, 426, 70), (232, 440, 70), (270, 438, 62)], [(214, 444, 71), (225, 444, 72), (227, 548, 82), (206, 538, 82), (205, 530, 82), (190, 521, 80)], [(228, 444, 72), (240, 444, 71), (268, 520, 80), (251, 527, 82), (250, 538, 82), (228, 549, 82)]):
        plate(m, X(q), 6, w, sash, dk)
    plate(m, X([(216, 422, 68), (238, 422, 68), (240, 434, 68), (234, 446, 68), (220, 446, 68), (214, 434, 68)]), 12, w, sash, dk)
    # tornozelo e sapatilha
    limbs(m, [(868, 110, 146, 612, 660), (888, 107, 146, 611, 659), (908, 106, 141, 615, 657), (928, 102, 141, 616, 657), (946, 97, 142, 612, 661), (962, 92, 142, 606, 662)], w_leg, n=10, e=2.6, side_from=0, keep=.86, ymin={0: 890, 1: 890, 2: 893, 3: 890}, ymax={0: 950, 1: 950, 2: 950, 3: 950}, cap0=False)
    shoe(m, P(ymin={k: 984 for k in range(4)}), P(ymin={0: 966, 1: 970, 2: 967, 3: 970}), 983, foot(54, 147, 528, 669), [(983, 531, .98), (972, 542, .95), (962, 572, .93)], (953, 86, 146, 596, 666, 2), 999.5)
    # cabeça
    head(m, [(60, 36, 38, -42, 2), (90, 41, 43, -46, 3), (110, 41, 45, -46, 3), (122, 40, 46, -44, 3), (131, 37.5, 50, -42, 6), (138, 34.5, 54, -39, 9), (144, 31.5, 49, -36, 4), (151, 27.5, 46, -32, 3.5), (158, 21, 43, -29, 4), (164, 13, 41, -27, 4), (169.5, 4, 38, -24, 4)], m.skin[2], m.skin[0], ymax={0: 166, 1: (-10, 138, 38, 158), 3: (-10, 138, 38, 158)}, zmax=28, bias=7, neck=None,
         xmax=lambda y: np.interp(y, [60, 105, 122, 132, 141, 150, 160, 168], [36, 34, 34, 32, 28, 22, 11, 3]))
    ears(m, 40, 108, 141, -17, 0, 12)
    hair = solid(*tones(sh, (170, 40, 275, 95), 5)); C, K = np.array([0, 88, -3.]), np.array([52, 54, 55.]); cap(m, C, K * .97, hair, low=.05); rnd = np.random.RandomState(4)
    def at(el, a, k): e = math.radians(el); return C + np.array([math.cos(e) * math.sin(a), -math.sin(e), math.cos(e) * math.cos(a)]) * K * k
    for el, az in golden(74, -26, 88):
        a = math.radians(az); c = math.cos(a)
        if el < 12 and c > .5 or el < -8 and c > -.1: continue
        k = rnd.uniform(1.38, 1.56) if el > -12 else 1.3; ln = 34
        b, md, tip = at(el + ln, a, .95), at(el + ln * .42, a, 1.18), at(el - 1, a + rnd.uniform(-.16, .16), k)
        spike(m, b, tip, 19 * rnd.uniform(.9, 1.15), 10, md - C, hair, bend=md - (b + (tip - b) * .5), mid=.5, mid_w=.95)
    for x, y, w_, z in ((-46, 121, 10, 22), (-39, 108, 11, 38), (-30, 105, 11, 46), (-20, 110, 11, 51), (-10, 113, 11, 54), (-2, 119, 10, 56), (8, 107, 11, 55), (17, 111, 11, 53), (27, 105, 11, 48), (37, 110, 11, 40), (46, 121, 10, 22), (-52, 112, 10, 6), (52, 112, 10, 6)):
        b = np.array([x * .45, 48, 22.]); t = np.array([x, y, z]); md = (b + t) / 2; spike(m, b, t, w_ * .85, 6, (x * .012, -.25, 1), hair, bend=(x * .2, -4, 13 if z > 30 else 4), mid=.62, mid_w=1.0)
    for x in (-34, -22, -9, 4, 17, 30): spike(m, (x * .85, 112, -40 + abs(x) * .3), (x, 146 + (x % 3) * 3, -44 + abs(x) * .4), 11, 6, (0, 0, -1), hair, bend=(0, 0, -5))

def character02_casual(m, sh):
    """Moletom de zíper com capuz, jeans dobrado e botas de cano curto."""
    m.dark = (96, 88, 44); m.skin = tones(sh, (68, 505, 106, 570)); ol = tones(sh, (100, 300, 200, 480), 3); deep = (tuple(int(v * .5) for v in ol[0]), tuple(int(v * .68) for v in ol[0]))
    m.joints = {'upperArmR': (-88, 238, -10), 'lowerArmR': (-114, 366, -16), 'handR': (-137, 490, 4), 'upperLegR': (-48, 508, 2), 'lowerLegR': (-74, 700, -12), 'footR': (-96, 925, -32)}
    T = [(208, 60, -46, 34), (216, 86, -48, 38), (223, 99, -48, 30), (238, 91, -50, 46), (262, 83, -53, 58), (300, 75.5, -51, 69), (330, 74.5, -52, 72), (365, 75, -54, 71), (384, 77, -52, 73), (400, 82, -52, 77), (430, 89, -58, 84), (452, 93, -62, 88), (469, 88, -54, 78), (485, 91, -52, 77), (499.5, 91, -51, 75)]
    R = rings_loft(m, T, w_torso, P('fb', ymin={0: 222, 2: 254}, squeeze=side_in(52, .55)), n=18, e=2.8, cap0=False, cap1=False); lining(m, R[-1], w_torso, deep)
    neck(m, [(158, 23, -27, 14), (176, 24, -30, 14), (190, 26, -32, 15), (204, 30, -34, 20), (222, 30, -34, 33)], {0: 178, 1: (0, 164, 20, 184), 3: (0, 164, 20, 184), 2: 164}, {0: 214, 1: 176, 2: 164, 3: 176}, back=True, flat=160)
    hood(m, [(240, 54, -70, 30, -16), (226, 72, -75, 42, -10), (209, 79, -74, 48, -2), (196, 77, -66, 46, 4), (185, 71, -66, 44, 8), (176, 68, -65, 38, 10)], (219, 32, 1.15), deep + (ol[1],))
    cd = solid(*tones(sh, (199, 215, 206, 270))); [cord(m, [(k * 24, 209, 45), (k * 24.5, 232, 52), (k * 24.5, 256, 62), (k * 25, 276, 70)], 3, cd, 16) for k in (1, -1)]
    S = cut(sh, [221, 231, 250, 280, 312, 340, 363, 382, 405, 430, 449, 467], {221: 146, 300: 150, 365: 149, 385: 148, 400: 142, 430: 133, 450: 128, 467: 122}, {221: (594, 645), 240: (583, 652), 262: (580, 657), 300: (585, 657), 340: (592, 660), 365: (590, 664), 385: (593, 660), 410: (585, 657), 430: (579, 653), 449: (576, 650), 467: (587, 641)})
    limbs(m, S, w_arm, keep=.9, inside=deep, ymin={0: 218, 2: 222}); limbs(m, [(464, 67, 114, 586, 637), (496, 65, 112, 585, 634)], w_arm, cap0=False, inside=deep, ymin={k: 472 for k in range(4)}); hands(m, 497, (578, 629), -1)
    hips(m, [(480, 74, -42, 58), (512, 84, -45, 61), (534, 52, -28, 38)], {0: 503, 2: 506})
    legs = pants(sh, {478: (148, 226, 554, 646), 499: (141, 226, 549, 652), 512: (135, 226, 546, 655)}, [545, 580, 620, 655, 676, 690, 712, 740, 775, 799]); ins = ((24, 30, 46), (32, 40, 60))
    limbs(m, legs, w_leg, n=10, side_from=575, keep=.95, ymin={0: 503, 1: 503, 2: 506, 3: 503})
    limbs(m, [(797, 98, 176, 596, 678), (804, 96, 180, 594, 682), (818, 97, 177, 597, 681), (834, 99, 172, 599, 678)], w_leg, n=10, side_from=0, keep=.95, ymin={0: 806, 1: 806, 2: 809, 3: 806}, inside=ins)
    limbs(m, [(815, 113, 160, 615, 663), (845, 113, 158, 616, 662), (872, 114, 152, 619, 661), (905, 114, 149, 620, 660)], w_leg, n=10, side_from=0, cap0=False, keep=.86, ymin={0: 840, 1: 840, 2: 843, 3: 840}, ymax={0: 892, 1: 892, 2: 892, 3: 892})
    shoe(m, P(), P(), 976, foot(53, 162, 522, 682), [(977, 525, .98), (962, 534, .96), (950, 566, .93), (931, 588, .9), (916, 598, .88)], (897, 99, 160, 602, 674, 0), 1000.5)
    head02(m, ymax={0: 174}, neck=None, hair=tones(sh, (170, 40, 280, 78), 5))

def character03_casual(m, sh):
    """Suéter preto, calça cargo e coturnos."""
    m.dark = (14, 13, 18); m.skin = tones(sh, (70, 520, 108, 583)); dp = ((13, 12, 17), (19, 18, 24))
    m.joints = {'upperArmR': (-90, 240, -32), 'lowerArmR': (-116, 372, -34), 'handR': (-137, 503, 0), 'upperLegR': (-48, 510, 0), 'lowerLegR': (-74, 705, -10), 'footR': (-94, 930, -34)}
    T = [(207, 46, -52, 9, 9), (215, 62, -56, 18, 7), (224, 84, -60, 26, 2), (232, 99, -58, 28), (247, 91, -70, 32), (268, 83, -72, 40), (290, 77.5, -70, 48), (320, 75.5, -66, 54), (350, 76.5, -65, 54), (380, 78, -66, 56), (404, 80, -63, 62), (425, 85, -64, 66), (445, 80.5, -68, 70), (463, 91, -66, 67), (478, 90, -62, 67), (499, 91, -61, 67)]
    R = rings_loft(m, T, w_torso, P('fb', ymin={0: 222, 2: 206}, squeeze=side_in(56, .85)), n=18, e=2.8, cap0=False, cap1=False); lining(m, R[-1], w_torso, dp); lining(m, R[0], W_COLLAR, ((22, 21, 28), (32, 31, 39)), depth=12, k=.95, down=False)
    neck(m, [(168, 24, -34, 14), (184, 25, -37, 12), (197, 26, -40, 9), (204, 33, -43, 8), (213, 40, -45, 8), (222, 43, -45, 9)], {0: 192, 1: (-2, 176, 22, 193), 3: (-2, 176, 22, 193), 2: 180}, {0: 215, 1: (-45, 197, 12, 214), 3: (-45, 197, 12, 214), 2: 199}, flat=190)
    S = cut(sh, [229, 239, 258, 288, 320, 346, 362, 380, 405, 430, 450, 466, 484], {229: 146, 260: 147, 300: 148, 330: 149, 350: 146, 390: 141, 415: 136, 440: 129, 465: 126, 484: 119}, {229: (626, 662), 240: (619, 668), 262: (614, 678), 300: (612, 681), 340: (615, 681), 365: (618, 683), 395: (619, 678), 430: (603, 678), 460: (590, 680), 484: (597, 668)})
    limbs(m, S, w_arm, keep=.88, inside=dp, ymin={0: 228, 2: 232}); limbs(m, [(481, 67, 116, 594, 648), (511, 65, 113, 592, 645)], w_arm, cap0=False, inside=dp, ymin={k: 487 for k in range(4)}); hands(m, 511, (586, 636))
    hips(m, [(482, 78, -52, 52), (516, 82, -52, 52), (538, 52, -32, 34)], {0: 505, 2: 508})
    legs = pants(sh, {480: (146, 226, 560, 666), 510: (141, 226, 559, 667), 545: (133, 224, 558, 668), 572: (131, 219, 560, 668), 600: (128, 212, 563, 667), 630: (123, 205, 566, 667)}, [660, 690, 710, 735, 765, 795, 820, 838, 856, 872, 884])
    limbs(m, legs, w_leg, n=10, side_from=588, keep=.95, ymin={0: 506, 1: 508, 2: 507, 3: 508}, inside=((30, 31, 28), (42, 43, 39)))
    # bolso lateral, em relevo
    for s, k in (('L', 1), ('R', -1)):
        Q = lambda y0, y1, a, b, o: [np.array([k * (B.CX - np.interp(y, [545, 572, 600, 630, 660], [133, 131, 128, 123, 120]) + o), y, B.ZL - z]) for y, z in ((y0, a), (y0, b), (y1, b), (y1, a))]
        for box in ((552, 584, 581, 654, 5.5), (584, 646, 585, 653, 3.5)):
            I, O = Q(*box[:4], -4), Q(*box); c = np.mean(O, 0); m.quad(*O, w_leg(s), P(ymin={1: 572, 3: 572} if box[0] < 560 else None), (k, 0, 0))
            for i in range(4): j = (i + 1) % 4; m.quad(I[i], I[j], O[j], O[i], w_leg(s), solid(*tones(sh, (150, 620, 190, 690))), (O[i] + O[j]) / 2 - c)
    limbs(m, [(868, 118, 158, 618, 666), (912, 118, 158, 618, 664)], w_leg, cap0=False, paint=solid(*tones(sh, (122, 889, 150, 895))))
    shoe(m, P(), P(), 977, foot(59, 168, 522, 682), [(978, 526, .98), (964, 536, .96), (951, 566, .93), (934, 588, .91), (917, 598, .9)], (905, 104, 165, 604, 676, 0), 1000)
    H = [(70, 42, 40, -44, 2), (104, 44, 45, -48, 3), (122, 42, 46, -48, 3), (138, 39.5, 45, -46, 3), (150, 37.5, 45, -44, 4), (156, 36.5, 47, -43, 6), (162, 34.5, 50, -41, 8), (168, 31, 46, -38, 4), (175, 25, 44, -35, 3.5), (181, 18, 42, -32, 3.5), (187, 9.5, 40, -29, 4), (192, 3.5, 37, -25, 3)]
    moved(m, -4, lambda: head03(m, H=H, ymax={0: 190, 1: (-14, 158, 38, 190), 3: (-14, 158, 38, 190)}, neck=None, hair=tones(sh, (170, 60, 275, 110), 5)))

def character04_casual(m, sh):
    """Moletom fechado com capuz e bolso, meia-calça e tênis."""
    m.dark = (104, 96, 62); m.skin = tones(sh, (66, 515, 102, 572)); ol = tones(sh, (100, 300, 200, 480), 3); deep = (tuple(int(v * .5) for v in ol[0]), tuple(int(v * .68) for v in ol[0]))
    m.joints = {'upperArmR': (-82, 238, -4), 'lowerArmR': (-106, 366, -8), 'handR': (-134, 497, 6), 'upperLegR': (-44, 515, 4), 'lowerLegR': (-65, 698, -4), 'footR': (-86, 930, -22)}
    T = [(207, 58, -42, 32), (215, 80, -44, 36), (222, 92, -44, 30), (240, 85, -44, 50), (265, 78, -44, 64), (300, 70.5, -43, 71), (340, 69, -46, 71), (370, 71, -51, 75), (392, 78, -48, 83), (412, 85, -50, 86), (438, 93, -56, 90), (458, 90.5, -60, 93), (476, 93, -62, 92), (490, 94, -55, 84), (520, 95, -54, 82)]
    R = rings_loft(m, T, w_torso, P('fb', ymin={0: 222, 2: 254}, squeeze=side_in(50, .74)), n=18, e=2.8, cap0=False, cap1=False); lining(m, R[-1], w_torso, deep)
    neck(m, [(158, 20, -24, 14), (176, 20.5, -26, 18), (190, 22, -28, 18), (204, 27, -30, 22), (220, 28, -30, 32)], {0: 184, 1: (2, 172, 22, 186), 3: (2, 172, 22, 186), 2: 190}, {0: 210, 1: 182, 2: 190, 3: 182}, back=True, flat=160)
    hood(m, [(244, 50, -68, 30, -18), (229, 68, -73, 40, -10), (211, 77, -66, 48, -1), (199, 76, -60, 47, 4), (190, 72, -58, 40, 6), (184, 70, -56, 32, 6)], (216, 27, 1.2), deep + (ol[1],))
    cd = solid(*tones(sh, (199, 225, 205, 285))); [cord(m, [(k * 21, 212, 46), (k * 23, 235, 56), (k * 25, 262, 68), (k * 26, 292, 75)], 2.8, cd, 14) for k in (1, -1)]
    S = cut(sh, [220, 230, 250, 280, 312, 342, 362, 382, 405, 430, 452, 468, 482], {220: 140, 270: 144, 300: 148, 340: 151, 360: 150, 380: 148, 400: 140, 430: 126, 460: 128, 482: 118}, {220: (592, 632), 240: (580, 640), 270: (577, 646), 340: (581, 649), 365: (582, 652), 385: (581, 651), 410: (577, 650), 440: (570, 651), 466: (565, 650), 482: (575, 639)})
    limbs(m, S, w_arm, keep=.9, inside=deep, ymin={0: 220, 2: 224}); limbs(m, [(479, 64, 113, 578, 638), (507, 63, 112, 577, 634)], w_arm, cap0=False, inside=deep, ymin={k: 486 for k in range(4)}); hands(m, 506, (574, 625), -4)
    hips(m, [(500, 78, -36, 50), (522, 78, -36, 50), (536, 50, -24, 34)], None, solid(*tones(sh, (140, 560, 190, 640))))
    legs = pants(sh, {500: (136, 219, 554, 642), 524: (134, 214, 553, 642)}, [545, 590, 640, 672, 690, 706, 728, 752, 785, 820, 855, 888, 904, 916])
    limbs(m, legs, w_leg, n=10, side_from=580, keep=.93, ymin={0: 530, 1: 528, 2: 532, 3: 528}, inside=((14, 13, 19), (20, 18, 26)))
    limbs(m, [(905, 113, 149, 602, 650), (936, 112, 150, 600, 652)], w_leg, cap0=False, paint=solid(*tones(sh, (120, 914, 146, 924)), ))
    shoe(m, P(), P(), 979, foot(67, 158, 515, 665), [(979, 517, .98), (966, 526, .96), (952, 556, .93), (938, 580, .92)], (931, 103, 155, 592, 660, -8), 996)
    moved(m, -7, lambda: head04(m, neck=None))

HEAD_9 = [(54, 37, 48, -44, 2), (88, 40, 53, -46, 3), (110, 40, 54, -46, 3), (122, 39, 54, -44, 4), (131, 37, 58, -42, 7), (138, 35.5, 61, -40, 9.5), (145, 32.5, 54, -37, 4), (152, 28, 53, -34, 4), (159, 21, 50, -31, 4), (165, 13, 47, -28, 4), (170, 5, 43, -25, 4)]
def character09_casual(m, sh):
    """Sobretudo aberto com gola de pelo, camiseta clara, calça e tênis."""
    m.dark = (16, 16, 21); m.skin = tones(sh, (80, 500, 114, 570)); ink = tones(sh, (150, 300, 195, 560), 4); dp = ((12, 12, 16), (18, 18, 23)); wh = ((60, 58, 64), (90, 88, 94))
    m.joints = {'upperArmR': (-96, 238, -26), 'lowerArmR': (-122, 370, -30), 'handR': (-142, 490, 4), 'upperLegR': (-50, 510, 0), 'lowerLegR': (-70, 704, -18), 'footR': (-88, 938, -36)}
    neck(m, [(148, 25, -26, 8), (166, 27, -34, 10), (182, 31, -38, 12), (196, 44, -44, 14), (212, 58, -48, 20), (232, 60, -48, 32)], {0: 172, 1: (0, 160, 24, 170), 3: (0, 160, 24, 170), 2: 145}, {0: 218, 1: 152, 2: 145, 3: 152}, back=True)
    R = rings_loft(m, [(216, 46, -46, 20, 8), (230, 66, -52, 34, 5), (250, 78, -54, 46), (280, 76, -52, 52), (320, 71, -48, 54), (360, 68, -46, 55), (400, 67, -46, 57), (430, 67, -46, 59), (450, 68, -46, 60)], w_torso, P('fb', ymin={0: 226}, squeeze=lambda p: np.clip(p[0], -28, 34)), n=16, cap0=False, cap1=False)
    lining(m, R[-1], w_torso, wh); lining(m, R[0], W_COLLAR, ((70, 22, 30), (94, 32, 42)), depth=10, k=.95, down=False)
    rings_loft(m, [(440, 65, -43, 53), (462, 70, -45, 54), (500, 77, -47, 53), (526, 80, -48, 52), (550, 48, -30, 34)], w_torso, P('fb', ymin={0: 456, 2: 640}, squeeze=lambda p: np.clip(p[0], -40, 40)), n=16)
    L = {470: (164, 235, 572, 668), 510: (156, 235, 574, 670), 550: (149, 231, 577, 674), 590: (142, 220, 579, 676), 625: (138, 214, 580, 676), 926: (112, 181, 611, 706), 946: (116, 182, 612, 704)}
    limbs(m, pants(sh, L, [660, 698, 716, 738, 775, 815, 842, 864, 884, 905]), w_leg, n=10, side_from=640, keep=.95, ymin={0: 460, 1: 640, 2: 634, 3: 640}, inside=((26, 26, 20), (36, 36, 28)), tilt=-5)
    shoe(m, P(), P(), 984, foot(81, 181, 543, 704), [(985, 546, .98), (970, 556, .96), (957, 586, .93), (944, 606, .92)], (930, 118, 180, 616, 702, -4), 1006)
    # sobretudo aberto na frente
    def w_coat(p):
        y = p[1]; a, b = smooth(300, 380, y), smooth(400, 470, y); leg = .7 * smooth(450, 620, y); l = smooth(-60, 60, p[0])
        return {'chest': 1 - a, 'spine': a * (1 - b), 'hips': a * b * (1 - leg), 'upperLegL': a * b * leg * l, 'upperLegR': a * b * leg * (1 - l)}
    def ring(y, h, a, b, op, n=34):
        f = lambda t: (lambda s, c: (lambda q: (h * s * q, y, (a + b) / 2 + (b - a) / 2 * c * q))((abs(s) ** 2.7 + abs(c) ** 2.7) ** (-1 / 2.7)))(math.sin(t), math.cos(t))
        def at(x):
            lo, hi = 0, math.pi / 2
            for _ in range(30): mid = (lo + hi) / 2; lo, hi = (mid, hi) if f(mid)[0] < x else (lo, mid)
            return lo
        r, l = map(at, op); return [f(l + (2 * math.pi - r - l) * i / n) for i in range(n + 1)]
    C = [(212, 70, -58, 26, (40, 42)), (219, 98, -62, 32, (36, 39)), (236, 96, -65, 52, (31, 36)), (262, 93, -66, 66, (29, 36)), (300, 91.5, -65, 69, (30, 36.5)), (350, 88, -62, 71, (31.5, 38.5)), (390, 88.5, -58, 73, (33.5, 41)), (420, 92, -64, 74, (35, 43)), (450, 95, -71, 75, (37, 46)), (500, 104, -84, 76, (45, 52)), (550, 116, -97, 80, (52, 61)), (585, 124, -108, 85, (57, 69)), (604, 124, -110, 85, (59, 71))]
    K = [ring(*c) for c in C]; K[-1] = [(x, y + (9 if i % 2 else -7), z) for i, (x, y, z) in enumerate(K[-1])]
    m.loft(K, w_coat, P('all', side_from=566, front_bias=1.4, ymin={0: 246, 2: 246}, ymax={0: 598, 1: 596, 2: 598, 3: 596}, squeeze=side_in(74, .55)), cap0=False, cap1=False, closed=False)
    I = [[(x * .965, y, z - (3 if z > 0 else -3)) for x, y, z in r] for r in K]; m.loft(I, w_coat, solid(*dp), cap0=False, cap1=False, closed=False, inward=True)
    for a, b in zip(range(len(K) - 1), range(1, len(K))):
        for i, k in ((0, -1), (-1, 1)): m.quad(K[a][i], K[b][i], I[b][i], I[a][i], w_coat, solid(*ink[:2]), (k, 0, .2))
    for i in range(34): m.quad(K[-1][i], K[-1][i + 1], I[-1][i + 1], I[-1][i], w_coat, solid(*ink[:2]), (0, 1, 0))
    # mangas
    S = cut(sh, [218, 228, 250, 285, 318, 342, 358, 372, 390, 415, 445, 468], {218: 150, 300: 146, 340: 148, 360: 147, 380: 146, 400: 142, 440: 139, 468: 133}, {218: (628, 676), 240: (618, 684), 262: (615, 689), 350: (619, 688), 372: (616, 686), 400: (612, 682), 440: (602, 675), 468: (591, 668)})
    limbs(m, S, w_arm, keep=.88, inside=dp, ymin={0: 240, 2: 246}); limbs(m, [(464, 68, 128, 594, 662), (490, 66, 127, 592, 656)], w_arm, cap0=False, inside=dp, ymin={k: 472 for k in range(4)}); hands(m, 493, (588, 638), 8)
    # gola de pelo: rolo grosso em volta do pescoço, coberto de tufos
    half = [(-48, 238, 60, 12, 19), (-60, 216, 50, 24, 32), (-74, 196, 28, 32, 38), (-80, 188, -4, 34, 39), (-70, 187, -38, 34, 41), (-41, 189, -60, 33, 45), (0, 190, -68, 32, 48)]
    path = half + [(-x, *r) for x, *r in reversed(half[:-1])]; fur = solid(*tones(sh, (130, 150, 195, 225), 5)); Q = []; n = 10
    for i, (x, y, z, r, h) in enumerate(path):
        a, b = (np.array(path[k][:3], float) for k in (max(i - 1, 0), min(i + 1, len(path) - 1))); d = b - a; d[1] = 0; d /= np.linalg.norm(d); o = np.array([d[2], 0, -d[0]])
        o = o if np.dot(o, (x, 0, z)) > 0 else -o; Q.append([np.array([x, y, z]) + o * r * math.cos(t) + np.array([0, -h * math.sin(t) + r * .45 * math.cos(t), 0]) for t in (2 * math.pi * k / n for k in range(n))])
    w = lambda p: {'chest': .85, 'neck': .15}; rnd = np.random.RandomState(9)
    for i in range(len(Q) - 1):
        c = np.mean(Q[i] + Q[i + 1], 0)
        for k in range(n): j = (k + 1) % n; m.quad(Q[i][k], Q[i][j], Q[i + 1][j], Q[i + 1][k], w, fur, (Q[i][k] + Q[i + 1][j]) / 2 - c)
        for k in range(n):
            for u in (.2, .7):
                j = (k + 1) % n; v = rnd.uniform(.1, .9); b = (Q[i][k] * (1 - v) + Q[i][j] * v) * (1 - u) + (Q[i + 1][k] * (1 - v) + Q[i + 1][j] * v) * u; d = b - c; d = d - (Q[i + 1][k] - Q[i][k]) * np.dot(d, Q[i + 1][k] - Q[i][k]) / np.dot(Q[i + 1][k] - Q[i][k], Q[i + 1][k] - Q[i][k]); d /= np.linalg.norm(d)
                spike(m, b - d * 6 - (0, 6, 0), b + d * rnd.uniform(8, 13) + np.array([rnd.uniform(-6, 6), 9 + rnd.uniform(-5, 7), rnd.uniform(-6, 6)]), rnd.uniform(9, 13), 5, d + np.array([0, -.5, 0]), fur, mid=.45, mid_w=1.0, w=w)
    for e in (Q[0], Q[-1]):
        c = np.mean(e, 0)
        for k in range(n): m.tri(c, e[k], e[(k + 1) % n], w, fur, (0, .4, 1))
    moved(m, -2, lambda: head09(m, H=HEAD_9, ymax={0: 169, 2: 114}, neck=None, hair=tones(sh, (190, 30, 280, 66), 5)))

def character09_fighter(m, sh):
    """Sem camisa, calça larga com cinto e botas de treino."""
    m.dark = (34, 26, 18); m.skin = tones(sh, (66, 505, 108, 575)); dp = ((38, 29, 20), (54, 42, 30))
    m.joints = {'upperArmR': (-104, 230, -28), 'lowerArmR': (-132, 366, -40), 'handR': (-150, 488, -4), 'upperLegR': (-54, 510, 4), 'lowerLegR': (-80, 704, -20), 'footR': (-100, 936, -38)}
    def wt(p): s = smooth(172, 200, p[1]); q = w_torso(p); return {k: v * s for k, v in q.items()} | {'neck': 1 - s} if s < 1 else q
    T = [(146, 26, -28, 2), (156, 31, -36, 7), (166, 33, -41, 9), (175, 41, -48, 14), (184, 62, -56, 18), (193, 88, -63, 22), (203, 101, -68, 28), (222, 99, -72, 44), (245, 95, -72, 59), (268, 92, -70, 65), (284, 90, -66, 64), (300, 90, -61, 60), (320, 85, -55, 62), (340, 76, -50, 60), (360, 70, -46, 60), (385, 68.5, -43, 60), (405, 70, -43, 62), (424, 75, -45, 63)]
    rings_loft(m, T, wt, P('fb', ymin={0: 172, 2: 152}, ymax={0: 414, 2: 416}, squeeze=side_in(54, .86)), n=20, e=2.6, cap0=False, cap1=False)
    A = [(200, 122, 158, 622, 678), (208, 111, 158, 612, 690), (224, 100, 156, 606, 699), (244, 94, 152, 606, 704), (262, 96, 148, 612, 700), (277, 95, 146, 618, 698), (296, 85, 147, 621, 697), (320, 84, 143, 623, 695), (340, 81, 136, 629, 692), (358, 77, 130, 637, 691), (374, 71, 130, 632, 696), (395, 69, 126, 626, 694), (420, 69, 118, 622, 684), (445, 69, 110, 620, 673), (468, 69, 102, 616, 659), (484, 69, 100, 610, 652), (500, 67, 105, 600, 650)]
    limbs(m, A, w_arm, n=10, e=2.7, keep=.9, kz=.9, ymin={0: 208, 2: 212}); hands(m, 502, (594, 649), -2)
    # cinto e quadril
    hw = lambda p: {'hips': .75, 'spine': .25}
    rings_loft(m, [(414, 78, -52, 67, 3), (418, 80, -55, 69, 3), (446, 83, -58, 72, 3), (472, 93.5, -58, 74), (490, 99, -59, 74), (505, 101.5, -58, 74), (520, 98, -54, 71), (548, 60, -36, 40)], w_torso, P('fb', ymin={0: 418, 2: 424}), n=18)
    rings_loft(m, [(421, 80, -55, 69, 3), (422, 82, -57.5, 72, 3), (441, 83.5, -59, 74, 3), (442, 81, -57, 72, 3)], hw, P('fb', ymin={0: 426, 2: 428}, ymax={0: 440, 2: 442}), n=18, cap0=False, cap1=False)
    gold = solid((132, 100, 28), (168, 132, 42), (202, 164, 60)); Z = 74
    for x0, x1, y0, y1 in ((-18, -13, 421, 451), (18, 23, 421, 451), (-14, 19, 421, 427), (-14, 19, 445, 451), (-15, -4, 434, 437)): plate(m, [(x0, y0, Z), (x1, y0, Z), (x1, y1, Z), (x0, y1, Z)], 4, hw, gold)
    L = {476: (152, 236, 558, 676), 492: (140, 236, 553, 681), 508: (133.5, 236, 552, 683), 526: (130, 235, 553, 683), 545: (127, 231, 556, 681), 926: (93, 178, 612, 717), 940: (99, 175, 616, 715)}
    limbs(m, pants(sh, L, [585, 625, 662, 685, 705, 722, 745, 785, 820, 845, 868, 888, 908]), w_leg, n=10, side_from=582, keep=.96, ymin={0: 450, 1: 580, 2: 452, 3: 580}, inside=dp, tilt=-6)
    shoe(m, P(), P(), 982, foot(52, 172, 544, 714), [(983, 547, .98), (966, 552, .96), (953, 582, .93), (942, 604, .92)], (930, 98, 172, 612, 712, -5), 1005.5)
    moved(m, -3, lambda: head09(m, H=HEAD_9, ymax={0: 171, 2: 140}, neck=None, hair=tones(sh, (190, 26, 280, 62), 5)))

def character10_casual(m, sh):
    """Blusa listrada de um ombro só, dois cintos, calça larga e tênis de plataforma."""
    m.dark = (22, 44, 48); m.skin = tones(sh, (84, 495, 122, 555)); lin = ((96, 94, 92), (120, 118, 115)); teal = tones(sh, (125, 300, 160, 330), 3)
    m.joints = {'hips': (0, 470, 2), 'spine': (0, 420, 4), 'neck': (0, 200, -14), 'head': (0, 172, -10), 'upperArmR': (-84, 246, -18), 'lowerArmR': (-104, 370, -16), 'handR': (-131, 482, 2), 'upperLegR': (-46, 505, 0), 'lowerLegR': (-74, 700, -16), 'footR': (-98, 940, -34)}
    T = [(190, 23, -29, 10), (199, 38, -34, 12), (206, 63, -42, 14), (213, 84, -46, 20), (222, 92, -49, 28), (236, 88, -52, 38), (250, 78, -52, 48), (266, 70, -52, 60), (284, 67, -51, 67), (300, 67, -49, 66), (320, 62, -46, 60), (340, 57.5, -42, 55), (360, 54, -39, 51), (374, 54, -38, 50), (382, 56, -39, 51)]
    front = P('fb', ymin={0: 194, 2: 239}, ymax={0: 379, 2: 378}, squeeze=lambda p: p[0] * np.interp(p[1], [206, 224], [.72, .97]) if p[0] < 0 else p[0] * .97)
    # nas costas o cabelo cobre a blusa na folha: acima da linha 239 a tinta segue a inclinação das listras
    def blouse(q, t, n): return front(q, [(max(p[0] - 2 * max(0, 239 - p[1]), -52) if p[1] < 239 else p[0], p[1], p[2]) for p in t] if n[2] < 0 else t, n)
    R = rings_loft(m, T, w_torso, blouse, n=20, e=2.5, cap0=False, cap1=False); lining(m, R[-1], w_torso, ((14, 28, 31), (20, 38, 42)))
    # corrente do ombro
    st = solid((92, 90, 92), (126, 124, 126), (164, 162, 164)); zf = lambda x, y: np.interp(y, [r[0] for r in T], [r[3] for r in T]) * max(0, 1 - (abs(x) / np.interp(y, [r[0] for r in T], [r[1] for r in T])) ** 2.5) ** .4 + 1.5
    for x, y, a, b in ((-56, 219, 7.5, 9.5), (-51, 241, 7.5, 9.5)):
        for i in range(8):
            p, q = (np.array([x + a * math.sin(t), y - b * math.cos(t), 0]) for t in (2 * math.pi * i / 8, 2 * math.pi * (i + 1) / 8)); p[2], q[2] = zf(p[0], p[1]), zf(q[0], q[1]); strand(m, [p, q + (q - p) * .15], [2, 2], [2.4, 2.4], st, rigid('chest'))
    strand(m, [(-60, 210, zf(-60, 210)), (-58, 203, -4), (-58, 204, -20), (-58, 214, -40), (-60, 240, -44)], [2.4] * 5, [2] * 5, st, rigid('chest'))
    star(m, 0, 260, 58, 13, 16, rigid('chest'), solid((150, 112, 42), (188, 146, 62), (214, 176, 92)))
    # manga curta (só de um lado) e braços
    limb(m, [(212, 150, 172, 624, 660), (222, 143, 170, 616, 667), (246, 136, 167, 613, 671), (275, 126, 168, 612, 672), (300, 121, 171, 612, 673), (322, 114, 172, 609, 674), (334, 112, 172, 608, 674), (343, 116, 171, 611, 672)], w_arm, P('fb', ymin={0: 218, 2: 226}, ymax={0: 338, 2: 344}, squeeze=lambda p: 91.5 + (p[0] - 91.5) * .8), 'L')
    r = mirror(oval(343, 116 - B.CX, 171 - B.CX, B.ZL - 672, B.ZL - 611, 8, 3.2)); lining(m, r, w_arm('L'), ((16, 32, 36), (22, 42, 46)), k=.8, depth=10)
    F = [(345, 124, 158, 621, 657), (368, 117, 154, 619, 655), (388, 109, 150, 616, 654), (408, 103, 144, 613, 650), (430, 98, 135, 610, 645), (455, 92, 126, 608, 637), (482, 91, 120, 604, 634), (495, 85, 121, 590, 633)]
    limb(m, [(332, 127, 162, 620, 658)] + F, w_arm, None, 'L', keep=.8, kz=.8, e=2.7, cap0=False, ymin={0: 354, 1: 342, 2: 360}, ymax={k: 468 for k in range(4)})
    limb(m, [(212, 150, 172, 624, 658), (224, 143, 170, 617, 663), (245, 137, 167, 615, 666), (270, 133, 168, 616, 664), (300, 130, 167, 617, 662), (325, 127, 164, 619, 660)] + F, w_arm, None, 'R', keep=.75, kz=.8, e=2.7, ymin={0: 226, 2: 236, 3: 228, 1: 228}, ymax={k: 468 for k in range(4)})
    # faixa caída da blusa em volta do braço
    G = [[(-(B.CX - 143) + 27 * s * q, 309 + 21 * -s * q + d, B.ZL - 640 + 28 * c * q) for s, c, q in ((lambda s, c: (s, c, (abs(s) ** 2.8 + abs(c) ** 2.8) ** (-1 / 2.8)))(math.sin(t), math.cos(t)) for t in (2 * math.pi * (i + .5) / 12 for i in range(12)))] for d in (-11, 11)]
    m.loft(G, w_arm('R'), solid(*teal), cap0=False, cap1=False); lining(m, G[1], w_arm('R'), ((14, 28, 31), (20, 38, 42)), k=.86, depth=12)
    hands(m, 497, (584, 634), 14, nail=(34, 31, 38))
    for s, k in (('L', 1), ('R', -1)):
        for y, r_ in ((472, 16.5), (482, 17)): torus(m, ((B.CX - 105.5) * k, y, B.ZL - 620.5), r_, 1.9, rigid(f'lowerArm{s}'), solid((66, 58, 64), (96, 86, 92), (126, 116, 122)), n=14, ez=1.0, tilt=(-1.5 * k, 0))
    # cintura à mostra, calça e cintos
    rings_loft(m, [(370, 50, -34, 44), (384, 53, -34, 47), (398, 61, -37, 48), (414, 72, -42, 49)], w_torso, P('fb', ymin={0: 387, 2: 387}, ymax={0: 404, 2: 412}, squeeze=lambda p: p[0] * .92), cap0=False, cap1=False)
    rings_loft(m, [(410, 76, -44, 50), (424, 78, -47, 52), (440, 82, -50, 54), (462, 85, -53, 55), (490, 90, -54, 55), (510, 92, -52, 54), (526, 52, -32, 34)], w_torso, P('fb', ymin={0: 462, 2: 466}), n=18)
    hw = lambda p: {'hips': .8, 'spine': .2}; red = solid(*tones(sh, (165, 444, 215, 456)))
    rings_loft(m, [(411, 76, -45, 51), (412, 79, -48, 55), (432, 81, -50, 56), (433, 78, -48, 53)], hw, P('fb', ymin={0: 414, 2: 420}, ymax={0: 430, 2: 434}, squeeze=lambda p: p[0] * .88), n=18, cap0=False, cap1=False)
    rings_loft(m, [(441, 82, -51, 54), (442, 85.5, -54, 58), (457, 87, -56, 59), (458, 84, -53, 55)], hw, P('fb', ymin={0: 444, 2: 444}, ymax={0: 455, 2: 455}, squeeze=lambda p: p[0] * .88), n=18, cap0=False, cap1=False)
    gold = solid((140, 108, 50), (176, 142, 74), (206, 174, 102)); O = [[(1 + 23 * k * a, 421 + 12.5 * k * b, z) for a, b in ((-1, -.6), (-.8, -1), (.8, -1), (1, -.6), (1, .6), (.8, 1), (-.8, 1), (-1, .6))] for k, z in ((1, 55), (1, 60), (.74, 60), (.74, 55))]
    for r0, r1 in zip(O, O[1:]):
        for i in range(8): j = (i + 1) % 8; q = (np.array(r0[i]) + r1[j]) / 2; m.quad(r0[i], r0[j], r1[j], r1[i], hw, gold, (0, 0, 1) if r0[0][2] == r1[0][2] else (q - (1, 421, q[2])) * (1 if r0 is O[0] else -1))
    plate(m, [(2, 419, 57), (25, 419, 57), (25, 423, 57), (2, 423, 57)], 4, hw, gold); star(m, 0, 453, 59, 15, 20, hw, gold)
    L = {476: (158, 236, 572, 668), 500: (149, 236, 567, 671), 524: (143.5, 233, 566, 672), 940: (100, 204, 592, 717), 958: (112, 188, 604, 711)}
    limbs(m, pants(sh, L, [545, 580, 620, 650, 676, 700, 730, 765, 800, 836, 856, 876, 894, 912, 926]), w_leg, n=10, side_from=576, keep=.95, ymin={0: 470, 1: 566, 2: 470, 3: 566}, inside=lin, tilt=-14)
    shoe(m, P(), P(), 982, foot(86, 182, 542, 697), [(982, 545, .98), (967, 552, .96), (955, 580, .93)], (943, 116, 178, 606, 692, -4), 1003.5)
    head10(m, neck=((22, -30, 7), (23.5, -32, 9)), hair=tones(sh, (240, 40, 295, 95), 5))

AXES = {
    'character01.casual': dict(CX=222.5, CB=979.5, ZL=611.0, ZR=1344.5, GROUND=991, HEAD_AT=([222, 611, 979, 1344.5], 15)),
    'character01.fighter': dict(CX=226.0, CB=986.0, ZL=612.0, ZR=1356.0, GROUND=1000),
    'character02.casual': dict(CX=226.0, CB=980.0, ZL=609.0, ZR=1349.0, GROUND=1001, HEAD_AT=([223, 609, 980, 1345], 15)),
    'character03.casual': dict(CX=225.5, CB=983.0, ZL=612.0, ZR=1354.0, GROUND=1001, HEAD_AT=([222.5, 611, 984.5, 1346], 11)),
    'character04.casual': dict(CX=220.0, CB=981.0, ZL=606.0, ZR=1358.0, GROUND=997, HEAD_AT=([216.5, 606, 983, 1349], 8)),
    'character09.casual': dict(CX=236.0, CB=987.0, ZL=624.0, ZR=1358.0, GROUND=1007, HEAD_AT=([231.5, 623, 982, 1357], 13)),
    'character09.fighter': dict(CX=236.0, CB=985.5, ZL=626.0, ZR=1356.0, GROUND=1006, HEAD_AT=([232, 623, 982, 1357], 12)),
    'character10.casual': dict(CX=236.5, CB=982.5, ZL=620.0, ZR=1358.0, GROUND=1004, HEAD_AT=([233.5, 620, 979.5, 1357], 15)),
}

def portrait(sh, name, face=None):
    """face: (x, y, lado) do recorte; um quarto número tira também o fundo escuro mais claro que preto, como o brilho em volta da auréola."""
    x, y, w, *dark = face or (int(B.HEAD_AT[0][0] if B.HEAD_AT else B.CX) - 98, 8, 200); a = np.asarray(sh.img.crop((x, y, x + w, y + w))); on = a.max(2) > 13
    if dark: l, _ = ndimage.label(a.max(2) < dark[0]); on &= ~np.isin(l, [k for k in np.unique(l)[1:] if (~on & (l == k)).sum() > 30])
    m = np.asarray(Image.fromarray((on * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)))
    Image.fromarray(np.dstack([255 * (a / 255) ** .82, m]).astype('uint8'), 'RGBA').resize((320, 320), Image.LANCZOS).save(OUT / f'{name}.webp', quality=90)

def outfits():
    """Skins com arquivo próprio: {nome: módulo}. Fora do topo porque elas usam as peças daqui."""
    return {p.stem.replace('_', '.'): importlib.import_module(f'outfits.{p.stem}') for p in sorted((B.ROOT / 'tools' / 'outfits').glob('character*.py'))}
def all_axes(): return AXES | {k: v.AXES for k, v in outfits().items()}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); own = outfits(); axes = AXES | {k: v.AXES for k, v in own.items()}
    for name in sys.argv[1:] or axes:
        if name in own and hasattr(own[name], 'FIT'): import refit; refit.make(name, OUT); portrait(refit.skin_sheet(name, {}), name, own[name].AXES.get('FACE')); continue   # com encaixe fino (refit.py)
        B.__dict__.update(B.DEFAULT_AXES | axes[name]); sh = Sheet(f'skins/{name}.png'); m = Mesh(); (own[name].build if name in own else globals()[name.replace('.', '_')])(m, sh)
        B.write_glb(OUT / f'{name}.glb', name.capitalize(), m, B.atlas(sh, m), **({'compact': True} if name in own else {})); portrait(sh, name)
