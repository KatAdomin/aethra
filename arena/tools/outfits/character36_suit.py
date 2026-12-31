"""Terno escuro aberto sobre gola rolê clara, corrente e argolas douradas, boina branca e óculos azuis."""
from .heads import *
AXES = dict(CX=243.5, CB=1010., ZL=638.5, ZR=1357., GROUND=1008, SCALE=.00197, FACE=(138, 2, 212))
SK = FIT36['skin']; LIGHT = lambda a: a.min(2) > 112
FIT = FIT36 | dict(eyes=(62, 94, 41, 24), targets=('glass', 'gearberet'), flat=('ring', 'gearchain', 'gearbuckle', 'gearframe', 'gearband'), still=('ring', 'gearchain', 'gearbuckle', 'gearframe', 'gearband'), layers=((('face', 'nape'), ('gearberet', 'gearband')), (('bodyhip', 'legL', 'legR', 'gearbelt', 'bodytee'), ('bodycoat',)),), glove=lambda s, a, v: ~SK(a), ears=lambda s, a, v: ~SK(a),
           rej=dict(face=lambda a, y, v: ndimage.binary_dilation(GOLDEN(a), iterations=3) | (a.min(2) > 130) | (y > 66) & (y < 90) & ~SK(a) | (a[..., 2] > a[..., 0] + 10), glass=lambda a, y, v: SK(a), gearberet=lambda a, y, v: SK(a) | (a.max(2) < 110), bodytee=lambda a, y, v: ~LIGHT(a), collar=lambda a, y, v: ~LIGHT(a), bodycoat=lambda a, y, v: LIGHT(a) | ndimage.binary_dilation(SK(a), iterations=3), armLcuff=lambda a, y, v: a.min(2) < 100, armRcuff=lambda a, y, v: a.min(2) < 100, arm=lambda a, y, v: LIGHT(a) & (y > 505) | SK(a), leg=lambda a, y, v: SK(a) | LIGHT(a), bodyhip=lambda a, y, v: SK(a) | LIGHT(a), gearbelt=lambda a, y, v: LIGHT(a) | SK(a)),
           far=FAR(1995.5, [(700, 560), (740, 578), (800, 596), (860, 606), (900, 622)] + TOE['36_suit'] + [(1022, 617)]))

def build(m, sh):
    m.skin = ((92, 68, 54), (124, 94, 74), (140, 108, 86)); suit = ((24, 22, 28), (36, 33, 41)); white = ((190, 184, 176), (222, 218, 210)); m.dark = suit[0]; gold = solid((128, 92, 32), (196, 154, 66), (226, 190, 98))
    m.joints = {'hips': (0, 490, -8), 'spine': (0, 420, -8), 'chest': (0, 330, -10), 'neck': (0, 160, -10), 'head': (0, 130, -4), 'upperArmR': (-120, 210, -50), 'lowerArmR': (-146, 362, -52), 'handR': (-154, 526, -14), 'upperLegR': (-52, 510, 0), 'lowerLegR': (-68, 715, -16), 'footR': (-78, 935, -46)}
    neck_(m, [(108, 29, 598, 668), (132, 31, 602, 674)], 'nape')
    with tag(m, 'collar'): body(m, [(124, 33, 606, 678), (134, 35.5, 604, 682), (150, 37, 604, 684), (166, 42, 602, 688)], W_NECK, P('fb'), k=5, n=18, tilt=9, cap0=False, cap1=False)
    trunk(m, [(156, 44, 604, 688), (175, 60, 602, 696), (200, 74, 597, 702), (240, 80, 578, 706), (290, 78, 568, 706), (340, 74, 565, 704), (392, 74, 564, 702)], 'tee', k=10)
    with tag(m, 'gearchain'): chain(m, [(-36, 160, 18), (-34, 178, 30), (-24, 193, 40), (0, 203, 46), (24, 193, 40), (34, 178, 30), (36, 160, 18)], 3, gold, W_CHEST, 9)
    with tag(m, 'gearbelt'): body(m, [(383, 71, 564, 700), (387, 74, 561, 704), (410, 75, 561, 706), (414, 72, 564, 703)], W_HIPS, P('all'), k=4, n=24, cap0=False, cap1=False)
    with tag(m, 'gearbuckle'): buckle(m, (0, 399, 79), 14, 11, 2.2, solid((120, 120, 128), (190, 190, 198), (214, 214, 220)), W_HIPS)
    trunk(m, [(396, 74, 564, 700), (430, 88, 558, 704), (480, 104, 554, 706), (520, 112, 554, 700), (565, 60, 575, 685)], 'hip', k=6)
    T = [(136, 38, 622, 690), (150, 50, 614, 694), (166, 74, 607, 702), (183, 95, 599, 712), (200, 102, 588, 719), (240, 99, 566, 722), (290, 92, 555, 720), (340, 86, 555, 716), (380, 92, 554, 712), (420, 104, 549, 708), (470, 117, 541, 708), (514, 127, 537, 710)]
    coat(m, T, lambda a: float(lerp(abs(a), [0, 60, 180], [512, 516, 514])), [(136, 30), (165, 35), (200, 37), (240, 38), (300, 36), (350, 39), (388, 42), (430, 58), (470, 74), (514, 92)], 'coat', suit, lambda p: w_torso(p) if p[1] < 430 else W_HIPS(p), n=52, k=20)
    z = [(180, 654, 710), (200, 647, 724), (250, 646, 731), (300, 652, 731), (360, 645, 728), (430, 637, 722), (480, 627, 715), (520, 616, 705)]
    sleeves(m, arm_rows(sh, [184, 198, 220, 248, 280, 312, 345, 376, 406, 436, 466, 494, 518], [(184, 90), (250, 98), (300, 98), (376, 107), (428, 115), (480, 122), (520, 125)], z), 'coat', suit, k=17, n=14, drop=0)
    sleeves(m, [(510, 61, 118, 616, 690), (522, 61, 118, 612, 690), (540, 63, 115, 612, 680)], 'cuff', white, k=3, cap0=False)
    pair(m, 538, 88, 610, 664, k=1.14)
    trousers(m, leg_rows(sh, [430, 470, 505, 535, 565, 600, 640, 680, 715, 750, 785, 820, 850, 875, 900, 925, 944], z=[(430, 556, 704), (500, 552, 704), (560, 550, 686), (620, 555, 692), (690, 563, 703), (740, 578, 717), (800, 596, 732), (860, 604, 740), (900, 620, 748), (944, 626, 752)], over=[(430, 92, 0), (470, 104, 0), (505, 111, 0), (530, 110, 0)], crotch=530), inside=suit, k=20, n=14)
    footwear(m, sh, 940, 986, 1008, z=(617, 751), ankle=(120, 208, 628, 750), toe=TOE['36_suit'], k=(.98, .95, .89, .82))
    head36(m, sh, 81, 140, -32, (72, 106, -26, -8), (107, -16), (68, 84))
    with tag(m, 'gearberet'): m.loft(rings_([(16, 34, -6, 12, 14, 18), (36, 48, -26, 18, 21, 26), (52, 60, -42, 30, 33, 40), (62, 69, -52, 45, 47, 52), (63, 69, -54, 53, 54, 58), (54, 64, -48, 58, 63, 71), (43, 58, -40, 56, 64, 76)], 22), W_HEAD, P('all', head=True), cap0=True, cap1=False)
    with tag(m, 'gearband'): m.loft(rings_([(43.5, 58.5, -40, 54, 62, 74), (42.5, 58, -39.5, 60, 68, 79)], 22), W_HEAD, solid((58, 34, 88), (84, 52, 124)), cap0=False, cap1=True)
