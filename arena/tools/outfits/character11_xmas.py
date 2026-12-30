"""Natal: protetor de orelha peludo, suéter nórdico vinho, cachecol de renas com pontas soltas, luvas brancas, jeans e botas de pelo com laço."""
from .heads import *
AXES = dict(CX=238., CB=1000., ZL=631.5, ZR=1378.5, GROUND=1012, SCALE=.001888, FACE=(137, 0, 204))
BLUE = lambda a: a[..., 2] > a[..., 0] + 12
WINE = lambda a: (a[..., 0] > a[..., 2] + 34) & (a[..., 1] < .55 * a[..., 0])
FIT = dict(tips=0, drop=.8, bunches=((50, 50, -46), 92), eyes=(106, 138, 36, 26), marks='front', tone=((38, 32, 34), (52, 45, 47)), blob=lambda a: a.max(2) < 95, splay=0, notch=0, plug=False, glove=lambda s, a, v: (a.min(2) < 110), targets=('legLfur', 'legRfur'), flat=('gearband', 'gearmuff', 'gear113', 'gear166', 'legLbow', 'legRbow'), still=('gearband', 'gearmuff', 'gear113', 'gear166', 'legLbow', 'legRbow'),
           layers=((('bodyhip', 'legL', 'legR'), ('bodyknit', 'bodyrib')), (('bodyknit', 'bodyrib'), ('gearend',))),
           rej=dict(legLboot=lambda a, y, v: ~WINE(a), legRboot=lambda a, y, v: ~WINE(a), shoe=lambda a, y, v: ~WINE(a), bodyknit=lambda a, y, v: ndimage.binary_dilation((a.min(2) > 100) & (y > 300) & (v == 0), iterations=2), legLfur=lambda a, y, v: WINE(a) | BLUE(a) | (a.max(2) < 90), legRfur=lambda a, y, v: WINE(a) | BLUE(a) | (a.max(2) < 90), leg=lambda a, y, v: ~BLUE(a) & (y > 500), hair=lambda a, y, v: ndimage.binary_dilation(a.min(2) > 95, iterations=5) | WINE(a), nape=lambda a, y, v: ndimage.binary_dilation(WINE(a), iterations=4) | (a.min(2) > 200), gear1=lambda a, y, v: ndimage.binary_dilation((a.max(2) > 95) | (a[..., 0] > a[..., 1] + 26), iterations=3), face=lambda a, y, v: WINE(a) | (a.min(2) > 205) | ndimage.binary_dilation((a.min(2) > 125) & (a.max(2) - a.min(2) < 24) & ((v > 0) | (abs(np.arange(a.shape[1])[None] - 238) > 31)), iterations=6)),
           far={1: [(520, 578), (560, 584), (640, 602), (700, 614), (780, 620), (850, 622), (862, 628), (884, 632), (920, 620), (950, 604), (972, 588), (1016, 572)], 3: [(520, 1436), (560, 1432), (640, 1416), (700, 1402), (780, 1398), (850, 1402), (862, 1400), (884, 1404), (930, 1410), (950, 1436), (966, 1460), (1016, 1466)]})

def build(m, sh):
    m.skin = ((184, 146, 136), (214, 182, 172), (230, 202, 192)); wine = ((62, 14, 24), (92, 22, 34), (108, 28, 40)); white = ((178, 170, 168), (222, 216, 212), (238, 234, 230)); fur_ = ((168, 146, 140), (206, 182, 174), (222, 200, 192)); jean = ((36, 52, 78), (56, 82, 116)); m.dark = wine[0]
    m.joints = {'chest': (0, 330, -4), 'neck': (0, 198, -12), 'head': (0, 170, -6), 'upperArmR': (-88, 238, -30), 'lowerArmR': (-118, 366, -38), 'handR': (-134, 500, -14), 'upperLegR': (-46, 512, 4), 'lowerLegR': (-74, 702, -14), 'footR': (-92, 930, -34)}
    neck_(m, [(142, 27, 603, 656), (170, 28, 603, 660), (196, 34, 600, 668)], 'nape')
    # protetor de orelha
    with tag(m, 'gearband'): rope(m, [(x, y, z) for x, y, z in [(-58, 98, -6), (-55, 74, 0), (-44, 52, 10), (-24, 39, 18), (0, 35, 21), (24, 39, 18), (44, 52, 10), (55, 74, 0), (58, 98, -6)]], 4.2, solid(*white[1:]), W_HEAD, n=6)
    with tag(m, 'gearmuff'):
        for k in (1, -1): cap(m, (k * 52, 118, -8), (14, 25, 25), solid(*white[1:]), rows=8, n=12, low=math.pi / 2 + 1.5); fur(m, [(k * (52 + 9 * math.cos(a)), 118 + 23 * math.sin(t), -8 + 23 * math.cos(t)) for a in (0, 1.2) for t in np.linspace(0, 6.283, 13)[:-1]], 10, 9, solid(*white[1:]), W_HEAD, seed=5 + k, out=lambda p, i, k=k: (k * .5, (p[1] - 118) / 23, (p[2] + 8) / 23))
    # suéter
    trunk(m, [(206, 60, 590, 676), (222, 84, 584, 684), (250, 82, 578, 688), (300, 78, 572, 692), (350, 77, 566, 692), (400, 81, 560, 690), (435, 86, 557, 690), (458, 86, 560, 688)], 'knit', k=13, n=22)
    trunk(m, [(452, 88, 562, 688), (460, 89, 562, 688), (496, 88, 564, 687)], 'rib', k=4, n=22, inside=wine)
    sleeves(m, arm_rows(sh, [214, 228, 250, 280, 310, 340, 365, 390, 415, 440, 460, 474], [(214, 60), (250, 80), (320, 76), (376, 78), (428, 84), (474, 92)], [(214, 616, 676), (250, 628, 700), (300, 632, 706), (350, 634, 706), (400, 634, 708), (440, 632, 704), (474, 632, 690)]), 'knit', wine, k=15, drop=0)
    sleeves(m, [(466, 85, 134, 630, 684), (472, 86, 133, 630, 682), (494, 86, 130, 630, 676)], 'rib', wine, k=3, cap0=False)
    mitten(m, [(488, 82, 128, 622, 672), (494, 80, 128, 620, 674), (516, 81, 126, 620, 672), (524, 84, 122, 622, 666), (545, 80, 122, 614, 664), (565, 86, 122, 611, 663), (580, 96, 122, 616, 660), (588, 104, 120, 624, 652)], [(-128, 530, 12), (-120, 544, 20), (-116, 560, 24), (-118, 572, 24)], white)
    # cachecol
    with tag(m, 'gearscarf'): scarf(m, [(158, 46, 598, 676, -3), (168, 62, 586, 682, -5), (182, 63, 584, 684, -6), (192, 60, 588, 684, -6)], P('all'), ((150, 118, 110), (176, 142, 134))); scarf(m, [(188, 60, 588, 684, -5), (198, 69, 580, 686, -6), (214, 70, 578, 685, -8), (228, 62, 580, 680, -10), (238, 48, 586, 668, -10)], P('all'), wine[:2])
    front = lambda y: B.ZL - side(sh, y)[0]
    for n, x, y1, h, o, z in (('gearend1', -32, 425, 32, (-.12, 0, 1), 0), ('gearend2', 50, 462, 35, (.3, 0, 1), -4)):
        with tag(m, n): panel(m, [(x + (4 if x > 0 else -2) * (y - 230) / 200, y, front(y) - 5 + z - (4 if y < 260 else 0)) for y in np.linspace(228, y1, 8)], [h * .8, h * .95, *[h] * 6], 7, w_torso, P('all', front_bias=1.2), out=o, fringe=(7, 6), col=solid(*wine))
    with tag(m, 'gearend3'): panel(m, [(38, y, B.ZL - z) for y, z in ((222, 684), (250, 690), (290, 695), (340, 695), (390, 693), (430, 692), (474, 692))], [28, 32, 34, 34, 34, 34, 34], 7, w_torso, P('fb'), out=(.1, 0, -1), fringe=(7, 6), col=solid(*wine))
    trunk(m, [(478, 82, 566, 682), (510, 86, 566, 680), (540, 88, 570, 680), (572, 56, 590, 660)], 'hip', k=5)
    trousers(m, leg_rows(sh, [500, 530, 560, 590, 620, 655, 690, 712, 735, 760, 790, 815, 835, 852], over=[(500, 86, 0), (530, 88, 0), (560, 92, 0)]), inside=jean, k=16)
    trousers(m, [(862, 112, 190, 606, 710), (885, 110, 189, 606, 709), (915, 108, 187, 603, 706), (940, 105, 184, 598, 705), (960, 102, 183, 594, 705)], 'boot', wine, k=7, n=14)
    footwear(m, sh, 930, 996, 1012, ankle=(107, 184, 601, 705))
    for s in 'RL':
        k = -1 if s == 'R' else 1
        with tag(m, f'leg{s}fur'): furring(m, ring_path((k * 87, 868, -24), 40, 49, 0, 360, 15, tilt=-3), 13, fur_, w_leg(s), seed=3, n=8, tuft=13, wd=10)
        with tag(m, f'leg{s}bow'):
            c, o, w = (k * 106, 906, 25), (k * .62, 0, .8), rigid('foot' + s) if False else w_leg(s); b = solid(*wine)
            for q in (1, -1): plane(m, c, [(q * 3, -5), (q * 14, -15), (q * 29, -18), (q * 31, 0), (q * 27, 12), (q * 12, 6), (q * 3, 5)], 7, w, b, o); plane(m, c, [(q * 1, 3), (q * 8, 4), (q * 24, 32), (q * 14, 36), (q * 10, 34)], 4, w, b, o)
            cap(m, tuple(np.array(c) + np.array(o) * 4), (7, 7, 7), b, rows=4, n=8, low=1.4) if False else plane(m, np.array(c) + np.array(o) * 3, [(-6, -6), (6, -6), (7, 0), (6, 7), (-6, 7), (-7, 0)], 9, w, b, o)
    head11_(m, sh, -6, 0)
