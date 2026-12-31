"""Escocês: camisa branca de mangas bufantes, manto xadrez preso por broche no ombro, cinto largo, kilt de pregas, meias com laço e sapatos de fivela."""
from .heads import *
AXES = dict(CX=255.5, CB=1022., ZL=680.5, ZR=1371.5, GROUND=1006, SCALE=.00194, FACE=(154, 2, 206))
SK = lambda a: (a[..., 0] > 150) & (a[..., 0] - a[..., 2] > 22) & (a[..., 1] < .92 * a[..., 0]) & (a[..., 0] - a[..., 2] < 60)
WHITE = lambda a: (a.min(2) > 104) & (a.max(2) - a.min(2) < 26)
TART = lambda a: (a.max(2) < 128) & (a.max(2) - a.min(2) > 7) | (a.max(2) < 60)
BLOND = lambda a: (a[..., 0] - a[..., 2] > 34) & (a[..., 1] > .8 * a[..., 0])
FIT = dict(tips=0, clamp=False, notch=0, chin=False, marks='front', eyes=(66, 92, 37, 26), mouth=(14, -30), skin=SK, tone=HAIR38, splay=26, flat=('gearbrooch', 'gearbuckle', 'legLbow', 'legRbow'), still=('gearbrooch', 'gearbuckle', 'legLbow', 'legRbow', 'gearshawl'), targets=(), layers=((('bodyshirt', 'armL'), ('gearshawl',)), (('bodykilt',), ('gearbelt',)), (('bodyhip', 'legL', 'legR'), ('bodykilt',))), grow=1,
           rej=dict(legLsock=lambda a, y, v: ~WHITE(a) & (a.max(2) > 60), legRsock=lambda a, y, v: ~WHITE(a) & (a.max(2) > 60), hair=lambda a, y, v: ~BLOND(a) | SK(a) & (v == 0), arm=lambda a, y, v: ~WHITE(a), bodyshirt=lambda a, y, v: ~WHITE(a) & (v == 0) | SK(a) | BLOND(a), collar=lambda a, y, v: ~WHITE(a), gearshawl=lambda a, y, v: ~TART(a), bodykilt=lambda a, y, v: ~TART(a), hand=lambda a, y, v: ~SK(a), leg=lambda a, y, v: ~SK(a), gearbelt=lambda a, y, v: BLOND(a) | WHITE(a) | (a[..., 1] > a[..., 0]), shoe=lambda a, y, v: WHITE(a) | SK(a)),
           far=FAR(2052., [(698, 638), (720, 654), (745, 664), (770, 667), (800, 672), (844, 684), (880, 691), (915, 693)] + TOE['38_kilt'] + [(1016, 619)]))

def build(m, sh):
    m.skin = ((206, 168, 152), (238, 210, 196), (248, 226, 214)); white = ((168, 166, 166), (212, 210, 208), (230, 228, 226)); tart = ((34, 46, 44), (52, 68, 64)); m.dark = tart[0]; bronze = solid((104, 86, 56), (162, 138, 96), (196, 172, 128)); leather = solid((30, 26, 28), (52, 45, 46)); black = solid((26, 24, 28), (46, 43, 48))
    m.joints = {'hips': (0, 480, -4), 'spine': (0, 400, 0), 'chest': (0, 310, 0), 'neck': (0, 160, -10), 'head': (0, 128, 0), 'upperArmR': (-116, 210, -40), 'lowerArmR': (-132, 372, -34), 'handR': (-136, 506, 6), 'upperLegR': (-56, 520, 0), 'lowerLegR': (-78, 740, -14), 'footR': (-102, 930, -32)}
    neck_(m, [(120, 27, 640, 698), (144, 30, 640, 704), (166, 36, 636, 710)], 'nape')
    with tag(m, 'collar'): R = body(m, [(138, 36, 634, 704), (150, 41, 628, 710), (164, 50, 620, 718)], W_NECK, P('fb'), k=5, n=22, tilt=9, cap0=False, cap1=False); lining(m, R[0], W_NECK, white[:2], depth=16, k=.9, down=False)
    trunk(m, [(150, 44, 636, 716), (164, 68, 628, 726), (180, 90, 622, 736), (200, 100, 616, 744), (235, 100, 608, 750), (280, 96, 604, 750), (320, 90, 603, 744), (350, 86, 605, 738), (376, 84, 607, 732)], 'shirt', k=16, n=26)
    z = [(170, 696, 758), (200, 688, 766), (260, 684, 768), (300, 684, 768), (330, 688, 770), (376, 676, 758), (402, 672, 750), (424, 661, 743), (440, 670, 724), (462, 672, 715)]
    A = arm_rows(sh, [180, 194, 214, 240, 270, 300, 330, 360, 390, 412, 428, 442, 456], [(180, 88), (230, 96), (300, 90), (350, 90), (376, 91), (402, 93), (428, 96), (442, 108), (456, 110)], z); A = [(y, max(o, B.CX - lerp(y, [180, 230, 300, 376, 428, 456], [134, 156, 160, 172, 170, 156])), i, a, b) for y, o, i, a, b in A]
    sleeves(m, A, '', white[:2], k=17, n=15, drop=0)
    sleeves(m, [(452, 101, 147, 673, 714), (468, 97, 148, 668, 717), (488, 90, 150, 656, 720), (505, 85, 153, 648, 724)], 'cuff', white[:2], k=4, n=16, cap0=False, drop=0)
    pair(m, 502, 118, 650, 704, k=1.13)
    G = [[(-102, 283, 14), (-107, 300, 18), (-107, 322, 18), (-104, 345, 14)], [(-95, 266, 50), (-101, 300, 60), (-100, 336, 60), (-94, 374, 54)], [(-66, 247, 80), (-68, 288, 92), (-66, 332, 96), (-62, 375, 92)], [(-30, 230, 90), (-31, 274, 100), (-31, 318, 102), (-30, 364, 98)], [(5, 209, 86), (6, 252, 95), (5, 300, 98), (4, 346, 94)], [(34, 180, 72), (35, 222, 84), (34, 270, 90), (32, 318, 88)],
         [(48, 144, 38), (56, 184, 66), (58, 234, 82), (54, 290, 84)], [(56, 138, 14), (86, 162, 46), (112, 214, 64), (112, 276, 68)], [(58, 137, -8), (108, 164, 4), (152, 212, 14), (170, 266, 20)], [(54, 139, -30), (102, 164, -44), (150, 214, -52), (164, 278, -52)], [(48, 143, -44), (90, 170, -72), (128, 226, -86), (136, 304, -84)], [(32, 148, -54), (64, 192, -86), (88, 274, -100), (88, 374, -86)],
         [(0, 150, -58), (0, 200, -86), (0, 284, -100), (0, 380, -78)], [(-42, 157, -56), (-48, 202, -80), (-56, 284, -92), (-58, 380, -76)], [(-76, 175, -44), (-88, 216, -60), (-93, 290, -64), (-88, 372, -58)], [(-100, 266, -16), (-105, 296, -20), (-106, 322, -20), (-102, 350, -16)]]
    G = [[c[0], *[tuple(np.array(c[i]) * (1 - t) + np.array(c[i + 1]) * t) for i in range(3) for t in (.5, 1)]] for c in G]
    def w_shawl(p): t = .55 * smooth(88, 150, p[0]); return {'upperArmL': t, 'chest': (1 - t) * (q := w_torso(p)).get('chest', 0) + (1 - t) * (0 if 'chest' in q else 1)} if t > 0 else w_torso(p)
    with tag(m, 'gearshawl'): cloth(m, G + [G[0]], w_shawl, P('all'), solid(*tart), lambda p: (p[0], -30, p[2]), 6)
    with tag(m, 'gearbrooch'):
        disc = lambda r, n=16: [(r * math.sin(2 * math.pi * i / n), r * math.cos(2 * math.pi * i / n)) for i in range(n)]; c, o = np.array((43, 195, 78.)), np.array((.35, -.1, 1.)); o /= np.linalg.norm(o)
        plane(m, c, disc(17), 6, W_CHEST, bronze, o); plane(m, c + o * 3.5, disc(12.5), 5, W_CHEST, solid((128, 106, 70), (182, 156, 110)), o); plane(m, c + o * 6.5, disc(5), 5, W_CHEST, bronze, o)
    with tag(m, 'gearbelt'): body(m, [(369, 86, 594, 738), (374, 89, 591, 741), (406, 90, 590, 742), (411, 87, 593, 739)], W_HIPS, P('all'), k=4, n=28, cap0=False, cap1=False)
    with tag(m, 'gearbuckle'): buckle(m, (3, 391, 93), 21, 18, 3.6, bronze, W_HIPS)
    trunk(m, [(400, 80, 604, 732), (460, 88, 604, 732), (520, 96, 604, 730), (580, 100, 606, 726), (620, 50, 616, 716)], 'hip', k=5)
    T = [(398, 84, 596, 736), (428, 86, 587, 742), (454, 91, 581, 748), (506, 106, 570, 754), (558, 121, 559, 760), (610, 137, 548, 768), (662, 150, 538, 779), (698, 158, 533, 785)]
    coat(m, T, lambda a: float(lerp(abs(a), [0, 60, 110, 180], [698, 694, 690, 704])), None, 'kilt', tart, w_skirt, n=60, k=22, pleat=5)
    trousers(m, [(640, 156, 232, 628, 726), (690, 158, 216, 646, 716), (712, 159, 212, 654, 717), (735, 153, 209, 662, 726), (754, 150, 208, 667, 731)], 'knee', k=6)
    trousers(m, [(744, 148, 210, 664, 732), (749, 146, 211, 663, 734), (766, 144, 210, 666, 736), (792, 141, 207, 671, 739), (818, 142, 199, 678, 734), (844, 142, 190, 686, 729), (870, 141, 181, 691, 728), (896, 140, 175, 694, 728), (920, 134, 176, 694, 731), (936, 131, 178, 694, 733)], 'sock', white[:2], k=11, n=14, cap0=True)
    for s, k in (('R', -1), ('L', 1)):
        w = rigid('lowerLeg' + s)
        with tag(m, f'leg{s}bow'):
            c = (k * (255.5 - 178), 770, 680.5 - 701); rope(m, [(c[0] + 36 * math.sin(t), 767 + 2 * math.cos(t), c[2] + 37.5 * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 19)], [3.6] * 19, black, w, n=6)
            q = (k * 116, 770, -30); bow(m, q, [(2, 0, 0), (4, -8, 12), (4, -4, 20), (3, 6, 20), (2, 8, 11)], w, black, knot=4.5); bow(m, q, [(2, 0, 0), (4, -8, -12), (4, -4, -20), (3, 6, -20), (2, 8, -11)], w, black, knot=4.5)
            for dz_ in (-9, 9): panel(m, [(k * 117, 772, -30), (k * 119, 788, -30 + dz_), (k * 118, 805, -30 + dz_ * 1.3)], [3, 5, 6], 3, w, black, (k, 0, 0))
    footwear(m, sh, 924, 984, 1006, z=(620, 743), ankle=(132, 177, 694, 732), toe=TOE['38_kilt'], k=(.98, .95, .9, .84))
    head38(m, sh)
