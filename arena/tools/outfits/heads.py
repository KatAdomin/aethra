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
