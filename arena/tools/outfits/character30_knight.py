"""Cavaleiro: armadura preta de friso bronze, gola alta, jabô branco com pedra verde, tabardo, capa forrada de vinho e botas de bico."""
from .heads import *
AXES = dict(CX=243., CB=1026., ZL=658.5, ZR=1391.5, GROUND=1011, SCALE=.00189, FACE=(136, 2, 214))
WOOD = lambda a: (a[..., 0] > 84) & (a[..., 0] - a[..., 2] > 20)
LIGHT = lambda a: (a.min(2) > 118) & (a.max(2) - a.min(2) < 24)
WINE = lambda a: (a[..., 0] > a[..., 1] + 9) & (a.max(2) < 90)
FIT = dict(tips=0, chin=False, clamp=False, skin=None, noeye=False, splay=26, notch=0, fist=True, eyes=(58, 130, 28, 30), flat=('glow', 'bolt', 'geargem', 'gearjabot'), still=('bodyplate', 'geargem', 'gearjabot', 'geartabard', 'gearcape', 'gearpadL', 'gearpadR'), layers=((('bodytasset',), ('geartabard',)), (('bodyhip', 'legL', 'legR'), ('bodytasset',))),
           rej=dict(nape=lambda a, y, v: ~WOOD(a), face=lambda a, y, v: (y > 124) & LIGHT(a) | (a.max(2) < 40) & (y > 128), collar=lambda a, y, v: LIGHT(a) & (a[..., 0] - a[..., 2] < 12), bodyplate=lambda a, y, v: LIGHT(a), gearjabot=lambda a, y, v: a.min(2) < 84, gearcape=lambda a, y, v: WINE(a) | (v != 2) & (y < 300), hand=lambda a, y, v: WINE(a), leg=lambda a, y, v: WINE(a), shoe=lambda a, y, v: WINE(a), bodytasset=lambda a, y, v: WINE(a), arm=lambda a, y, v: WINE(a)),
           far=FAR(2050., [(660, 640), (690, 648), (730, 650), (760, 636), (800, 630), (870, 627), (890, 624), (905, 640)] + TOE['30_knight'] + [(1022, 556)]))

def build(m, sh):
    iron = ((36, 34, 40), (58, 55, 62)); wine = ((46, 26, 30), (72, 40, 45)); white = ((166, 164, 168), (212, 210, 214), (232, 230, 234)); m.skin = ((112, 92, 80), (146, 122, 108), (164, 140, 124)); m.dark = iron[0]; bronze = solid((104, 88, 70), (156, 136, 112), (188, 168, 142))
    m.joints = {'hips': (0, 480, -8), 'spine': (0, 410, -8), 'chest': (0, 310, -10), 'neck': (0, 154, -6), 'head': (0, 122, 2), 'upperArmR': (-114, 212, -36), 'lowerArmR': (-140, 352, -28), 'handR': (-152, 500, -4), 'upperLegR': (-60, 520, 4), 'lowerLegR': (-80, 720, -20), 'footR': (-104, 910, -24)}
    neck_(m, [(100, 25, 632, 676), (126, 27, 632, 684), (156, 32, 626, 692)], 'nape')
    trunk(m, [(150, 52, 618, 694), (166, 74, 604, 706), (190, 92, 590, 714), (225, 94, 572, 718), (262, 86, 562, 716), (300, 76, 562, 710), (335, 70, 566, 704), (370, 70, 566, 702), (404, 74, 564, 704)], 'plate', k=16, n=26)
    with tag(m, 'collar'):
        C = [((0, 150, -50), (0, 122, -54), (0, 95, -54)), ((30, 149, -44), (34, 122, -47), (37, 95, -46)), ((50, 150, -22), (56, 124, -22), (60, 98, -21)), ((52, 152, 4), (58, 128, 6), (62, 103, 7)), ((40, 156, 27), (40, 132, 27), (37, 108, 25))]
        for k in (1, -1): cloth(m, [[(k * x, y, z) for x, y, z in c] for c in C], W_CHEST, P('all'), solid(*wine), lambda p: (p[0], 0, p[2] + 10), 5); rope(m, [(k * x, y, z) for x, y, z in [c[-1] for c in C]], [2.6] * len(C), bronze, W_CHEST, n=5)
    with tag(m, 'gearjabot'):
        rp = lambda i: 4 * (-1) ** i
        cloth(m, [[(u * w, y + (3 * abs(u) if y > 230 else 0) + (rp(i) if y > 250 else 0), z - 10 * u * u + rp(i) * t) for y, w, z, t in ((150, 9, 60, 0), (172, 17, 74, .3), (200, 28, 92, .7), (230, 40, 108, 1), (253, 50, 115, 1.2))] for i, u in enumerate(np.linspace(-1, 1, 11))], W_CHEST, solid(*white), solid(*white[:2]), lambda p: (p[0] * .012, 0, 1), 4)
        for k in (1, -1): flat(m, [(k * 5, 150, 60), (k * 14, 141, 52), (k * 30, 133, 34), (k * 33, 146, 34), (k * 30, 158, 40), (k * 14, 159, 54)], 7, W_CHEST, solid(*white), (k * .5, 0, 1))
    with tag(m, 'geargem'): cap(m, (0, 156, 66), (12.5, 15, 7), bronze, rows=3, n=14, low=1.3); cap(m, (0, 156, 70), (8.5, 10.5, 7), solid((16, 66, 54), (38, 112, 92), (110, 180, 156)), rows=4, n=10, low=1.3)
    # faldas e tabardo
    F = [(374, 74, 562, 706), (396, 84, 558, 710), (420, 100, 552, 716), (446, 114, 547, 722)]
    coat(m, F, lambda a: float(lerp(abs(a), [0, 30, 70, 120, 180], [400, 414, 444, 440, 430])), None, 'fauld', iron, W_HIPS, n=34, k=8)
    T = [(392, 80, 566, 706), (430, 92, 560, 712), (480, 106, 554, 720), (540, 122, 549, 728), (600, 138, 545, 736), (660, 152, 543, 744), (716, 164, 541, 752)]
    coat(m, T, lambda a: float(lerp(abs(a), [0, 24, 34, 60, 80, 110, 180], [600, 612, 640, 676, 704, 712, 700])), [(392, 40), (450, 44), (520, 58), (600, 78), (716, 104)], 'tasset', iron, w_skirt, n=48, k=18)
    with tag(m, 'geartabard'): cloth(m, [[(u * 52, y + (62 * (1 - abs(u)) if y == 601 else 0), z - 5 * u * u) for y, z in ((398, 97), (430, 101), (480, 107), (540, 112), (601, 116))] for u in np.linspace(-1, 1, 9)], w_skirt, P('fb'), solid(*iron), lambda p: (p[0] * .01, 0, 1), 5)
    # braços, ombreiras e luvas
    A = [(178, 92, 150, 642, 698), (204, 86, 148, 640, 708), (240, 80, 143, 646, 715), (285, 76, 137, 652, 719), (318, 67, 134, 654, 720), (340, 62, 130, 657, 720), (362, 60, 126, 652, 719), (395, 58, 120, 651, 714), (430, 56, 118, 651, 706), (465, 54, 114, 648, 700), (488, 52, 111, 641, 696), (499, 54, 110, 641, 692)]
    sleeves(m, A, '', iron, k=18, n=14, drop=0)
    pair(m, 496, 92, 622, 678, k=1.18, skin=((74, 72, 80), (112, 110, 120), (140, 138, 148)))
    for s, k in (('R', -1), ('L', 1)):
        with tag(m, 'gearpad' + s):
            for L, d in (([(146, 96, 12, -30, 14), (156, 102, 30, -31, 36), (176, 110, 44, -32, 56), (204, 114, 47, -33, 64), (232, 117, 46, -34, 64)], iron), ([(226, 120, 42, -36, 56), (250, 128, 43, -38, 56), (270, 134, 42, -41, 52), (283, 137, 40, -44, 46)], iron)):
                ring = lambda y, x, rx, z, rz, t: [(k * x + rx * math.sin(q), y - t * k * math.sin(q) * -10, z + rz * math.cos(q)) for q in np.linspace(0, 2 * math.pi, 17)[:-1]]
                R = [ring(*r, i / (len(L) - 1)) for i, r in enumerate(L)]; m.loft(R, w_arm(s), P('all'), cap0=True, cap1=False); lining(m, R[-1], w_arm(s), d, depth=14, k=.9); rope(m, R[-1] + R[-1][:1], [2.8] * 17, bronze, w_arm(s), n=5)
    # capa
    pb = [(164, 716), (190, 730), (240, 738), (298, 743), (402, 753), (506, 767), (610, 780), (714, 794), (800, 800), (880, 804)]; hw = [(164, 88), (190, 122), (240, 146), (298, 160), (402, 172), (506, 184), (610, 199), (714, 215), (800, 229), (880, 238)]; zc = lambda y: lerp(y, [164, 240, 300, 880], [686, 692, 706.5, 706.5])
    K_ = [(y, at(hw, y)[0], 2 * zc(y) - b, b) for y, b in pb]
    wc = lambda p: {'chest': 1.} if p[1] < 330 else w_skirt((p[0], max(p[1], 430), p[2]))
    with tag(m, 'gearcape'): drape(m, [(y, B.CX - h, B.CX + h, a, b) for y, h, a, b in K_], lambda a: float(lerp(abs(a), [0, 88, 100, 125, 150, 180], [846, 846, 840, 812, 776, 788])), wc, P('all'), solid(*wine), n=44, k=22, open_=opening([(y, B.CX - h, B.CX + h, a, b) for y, h, a, b in K_], [(y, h * .97) for y, h in hw]), pleat=4)
    trunk(m, [(400, 78, 570, 704), (460, 90, 566, 708), (520, 98, 566, 708), (575, 50, 580, 700)], 'hip', k=5)
    trousers(m, [(470, 243 - 96, 243 - 2, 570, 708), (560, 243 - 102, 243 - 14, 576, 710), (630, 243 - 108, 243 - 26, 588, 712), (665, 243 - 112, 243 - 30, 612, 713), (695, 243 - 110, 243 - 34, 640, 714), (722, 243 - 108, 243 - 40, 648, 716), (750, 243 - 120, 243 - 36, 642, 718), (780, 243 - 121, 243 - 40, 633, 715), (815, 243 - 117, 243 - 50, 630, 711), (850, 243 - 117, 243 - 60, 629, 710), (880, 243 - 126, 243 - 66, 627, 712), (902, 243 - 130, 243 - 62, 628, 717), (918, 243 - 124, 243 - 70, 634, 714)], k=20, n=15)
    footwear(m, sh, 914, 992, 1011, z=(556, 727), ankle=(118, 174, 636, 714), toe=TOE['30_knight'], k=(.97, .93, .88, .84))
    head30(m, sh, -3, 0)
