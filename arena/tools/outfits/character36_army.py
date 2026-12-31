"""Farda de gala verde-escura: quepe com brasão dourado, camisa e gravata, barretas, dragonas, bandeira do Brasil no braço esquerdo e cinto dourado."""
from .heads import *
AXES = dict(CX=242., CB=997., ZL=633.5, ZR=1349., GROUND=1009, SCALE=.00197, FACE=(138, 4, 212))
SK = FIT36['skin']; LIGHT = lambda a: (a.min(2) > 96)
FIT = FIT36 | dict(eyes=(78, 108, 41, 20), targets=('glass', 'gearcap'), flat=('ring', 'gearframe', 'gearstrap'), still=('ring', 'gearframe', 'gearstrap', 'gearcrest', 'gearvisor'), layers=((('face', 'nape'), ('gearcap',)), (('bodyhip', 'legL', 'legR'), ('bodycoat',)), (('bodycoat',), ('gearbelt',))), glove=lambda s, a, v: ~SK(a), ears=lambda s, a, v: ~SK(a),
           rej=dict(armLcuff=lambda a, y, v: ~LIGHT(a), armRcuff=lambda a, y, v: ~LIGHT(a), face=lambda a, y, v: ndimage.binary_dilation(GOLDEN(a), iterations=3) | (a.min(2) > 130) | (y > 70) & (y < 106) & ~SK(a) | (a[..., 2] > a[..., 0] + 10), glass=lambda a, y, v: SK(a), gearcap=lambda a, y, v: ndimage.binary_dilation(GOLDEN(a), iterations=2) | SK(a) | (y > 84) | (a[..., 2] > a[..., 0] + 30), collar=lambda a, y, v: ~LIGHT(a), bodycoat=lambda a, y, v: (y < 200) & SK(a) | (y > 520), arm=lambda a, y, v: (LIGHT(a) | SK(a)) & (y > 505), leg=lambda a, y, v: SK(a), bodyhip=lambda a, y, v: SK(a) | LIGHT(a), gearbuckle=lambda a, y, v: a[..., 0] < a[..., 2] + 20),
           far=FAR(1982.5, [(780, 590), (830, 598), (880, 606)] + TOE['36_army'] + [(1022, 594)]))

def build(m, sh):
    m.skin = ((96, 66, 54), (132, 94, 76), (148, 108, 88)); cloth_ = ((28, 32, 28), (42, 46, 42)); white = ((150, 146, 130), (188, 184, 168)); m.dark = cloth_[0]
    m.joints = {'hips': (0, 490, -8), 'spine': (0, 420, -8), 'chest': (0, 330, -10), 'neck': (0, 168, -8), 'head': (0, 138, -2), 'upperArmR': (-118, 212, -48), 'lowerArmR': (-148, 362, -50), 'handR': (-162, 526, -14), 'upperLegR': (-52, 515, 0), 'lowerLegR': (-68, 715, -14), 'footR': (-82, 940, -40)}
    neck_(m, [(118, 28, 598, 660), (150, 31, 598, 664)], 'nape')
    with tag(m, 'collar'): body(m, [(148, 33, 602, 664), (158, 36, 597, 668), (170, 40, 592, 672), (182, 46, 588, 676)], W_NECK, P('fb'), k=5, n=18, tilt=9, cap0=False, cap1=False)
    T = [(158, 44, 604, 676), (168, 62, 597, 684), (180, 84, 588, 692), (194, 98, 580, 700), (212, 101, 571, 708), (245, 97, 555, 712), (272, 92, 549, 710), (310, 88, 547, 706), (350, 83, 548, 702), (380, 82, 549, 700), (400, 84, 549, 700), (430, 98, 548, 702), (470, 106, 544, 704), (505, 110, 540, 704), (521, 111, 540, 704)]
    R = trunk(m, T, 'coat', k=22, n=26, cap1=False)
    with tag(m, 'bodyhem'): lining(m, R[-1], w_torso, cloth_, depth=60, k=.93)
    with tag(m, 'gearbelt'): body(m, [(385, 82, 549, 702), (388, 85, 546, 704), (412, 87, 545, 705), (415, 84, 549, 703)], W_HIPS, P('all'), k=4, n=26, cap0=False, cap1=False)
    with tag(m, 'gearbuckle'): plane(m, (2, 400, 90), [(-18, -13), (18, -13), (18, 13), (-18, 13)], 6, W_HIPS, P('fb'), (0, 0, 1))
    z = [(176, 652, 698), (200, 645, 708), (245, 641, 718), (300, 648, 722), (360, 640, 722), (430, 632, 716), (480, 622, 711), (520, 612, 700)]
    sleeves(m, arm_rows(sh, [180, 194, 216, 244, 276, 308, 340, 372, 404, 436, 466, 494, 518], [(180, 82), (210, 96), (272, 98), (324, 106), (350, 114), (376, 110), (428, 118), (480, 124), (520, 126)], z), 'coat', cloth_, k=17, n=14, drop=0)
    sleeves(m, [(510, 54, 110, 612, 686), (522, 54, 110, 608, 686), (540, 56, 107, 608, 676)], 'cuff', white, k=3, cap0=False)
    pair(m, 538, 80, 605, 660, k=1.14)
    trunk(m, [(490, 104, 546, 698), (530, 106, 552, 684), (570, 58, 575, 675)], 'hip', k=4)
    trousers(m, leg_rows(sh, [480, 510, 535, 565, 600, 640, 680, 715, 750, 785, 820, 850, 875, 900, 925, 946], z=[(480, 548, 698), (532, 552, 680), (610, 563, 685), (662, 571, 688), (714, 582, 698), (766, 589, 715), (818, 595, 721), (870, 604, 726), (900, 607, 729), (946, 604, 731)], over=[(480, 104, 0), (510, 107, 0), (535, 105, 0), (550, 104, 0)], crotch=545), inside=cloth_, k=19, n=14)
    footwear(m, sh, 942, 985, 1009, z=(596, 730), ankle=(112, 192, 606, 730), toe=TOE['36_army'], k=(.98, .95, .89, .82))
    head36(m, sh, 91, 149, -28, (82, 117, -17, 0), (117, -4), (83, 99), zg=61)
    hat = P('all', head=True)
    with tag(m, 'gearcap'):
        m.loft(rings_([(22, 44, -14, 15, 18, 30), (50, 61, -46, 16, 27, 38), (68, 66, -62, 20, 39, 47), (73, 67, -65, 26, 46, 52), (68, 65, -60, 37, 53, 59), (55, 59, -46, 53, 59, 66), (52.5, 57, -44, 60, 66, 74), (51.5, 56.5, -43, 71, 76, 84)], 26), W_HEAD, hat, cap0=True, cap1=True)
    with tag(m, 'gearstrap'): rope(m, [(54.5 * math.sin(t), lerp(abs(math.degrees(t)), [0, 50, 96], [66, 66, 69]), 6 + 53 * math.cos(t)) for t in np.radians(np.linspace(-96, 96, 17))], [2.7] * 17, solid(*GOLD36), W_HEAD, n=6); [cap(m, (k * 55, 69, 0), (3, 4, 4), solid(*GOLD36), rows=2, n=8, low=1.4) for k in (1, -1)]
    with tag(m, 'gearvisor'):
        G = []
        for u in np.linspace(-1, 1, 11): x = 47 * u; z0 = 55 * math.sqrt(max(0, 1 - (x / 53) ** 2)); k = (1 - u * u) ** .55; G.append([(x * lerp(t, [0, 1], [1, .92]), 71 + 13 * k * t ** .8 + 3 * (1 - k), z0 + 25 * k * t) for t in (0, .5, 1)])
        cloth(m, G, W_HEAD, P('all', head=True), solid((16, 18, 17), (28, 31, 29)), lambda p: (0, -1, .5), 3)
    with tag(m, 'gearcrest'): plane(m, (-4, 42, 67), [(0, -17), (6, -10), (13, -9), (17, 0), (15, 10), (8, 15), (-8, 15), (-15, 10), (-17, 0), (-13, -9), (-6, -10)], 5, W_HEAD, P('fb', head=True), (0, -.1, 1))
