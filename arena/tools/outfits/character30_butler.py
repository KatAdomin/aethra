"""Mordomo: fraque preto de cauda, colete estampado com corrente, plastrão com pedra verde, colarinho de pontas, lenço e luvas brancas."""
from .heads import *
AXES = dict(CX=243., CB=1036., ZL=648.5, ZR=1407.5, GROUND=1010, SCALE=.00189, FACE=(141, 6, 204))
LIGHT = lambda a: a.min(2) > 112
WOOD = lambda a: (a[..., 0] > 70) & (a[..., 0] - a[..., 2] > 14)
FIT = dict(tips=0, chin=False, clamp=False, skin=None, noeye=False, splay=26, notch=0, eyes=(58, 130, 28, 24), flat=('glow', 'bolt', 'gearwing', 'armLcuff', 'armRcuff', 'gearchain', 'geargem'), still=('gearchain', 'gearwing', 'geargem'), targets=('gearascot',), layers=((('bodyhip', 'legL', 'legR', 'bodyvest'), ('bodycoat',)), (('bodyvest',), ('gearascot',))),
           rej=dict(armLcuff=lambda a, y, v: ~LIGHT(a), armRcuff=lambda a, y, v: ~LIGHT(a), collar=lambda a, y, v: ~LIGHT(a) | WOOD(a) & (a.max(2) < 170), nape=lambda a, y, v: ~WOOD(a), face=lambda a, y, v: (y > 122) & (a.min(2) > 130) | (a.max(2) < 40) & (y > 128), hand=lambda a, y, v: ~LIGHT(a), bodyvest=lambda a, y, v: LIGHT(a) & (y > 205) | WOOD(a) & (y < 150), bodycoat=lambda a, y, v: LIGHT(a) & ((y < 206) | (y > 244)) | WOOD(a), arm=lambda a, y, v: LIGHT(a), gearascot=lambda a, y, v: LIGHT(a), leg=lambda a, y, v: LIGHT(a)),
           far=FAR(2056.0, [] + TOE['30_butler'] + [(1022, 583)]))

def build(m, sh):
    ink = ((21, 20, 23), (34, 32, 36)); white = ((168, 166, 170), (208, 206, 210), (228, 226, 230)); m.skin = ((112, 92, 78), (146, 122, 104), (164, 140, 120)); m.dark = ink[0]
    m.joints = {'hips': (0, 495, -8), 'spine': (0, 425, -8), 'chest': (0, 325, -10), 'neck': (0, 154, -10), 'head': (0, 124, 0), 'upperArmR': (-116, 208, -46), 'lowerArmR': (-142, 362, -44), 'handR': (-152, 530, -4), 'upperLegR': (-56, 515, 6), 'lowerLegR': (-76, 715, -14), 'footR': (-96, 935, -30)}
    neck_(m, [(104, 23, 624, 664), (128, 24, 628, 672), (150, 26, 626, 682)], 'nape')
    with tag(m, 'collar'): body(m, [(121, 31, 616, 680), (134, 34, 610, 685), (150, 39, 606, 690)], W_NECK, P('fb'), k=5, n=20, tilt=17, cap0=False, cap1=False)
    with tag(m, 'gearwing'):
        for k in (1, -1): flat(m, [(k * 34, 121, 14), (k * 2, 147, 44), (k * 10, 152, 46), (k * 27, 151, 42), (k * 36, 138, 20)], 3, W_NECK, solid(*white[:2]), (k * .3, .1, 1))
    trunk(m, [(156, 48, 605, 688), (176, 64, 591, 694), (200, 75, 579, 700), (246, 80, 571, 706), (300, 76, 568, 704), (350, 74, 568, 700), (400, 79, 563, 700), (436, 84, 565, 700)], 'vest', k=12, n=24)
    with tag(m, 'gearascot'): cloth(m, [[(u * lerp(y, [146, 156, 166, 190, 226], [20, 17, 13, 20, 12]), y, lerp(y, [146, 166, 190, 226], [40, 56, 68, 78]) - 7 * u * u) for y in (146, 156, 166, 178, 192, 208, 226)] for u in np.linspace(-1, 1, 7)], W_CHEST, P('fb'), solid(*ink), lambda p: (p[0] * .02, 0, 1), 5)
    with tag(m, 'geargem'): cap(m, (0, 165, 55), (8.5, 9.5, 6), solid((104, 84, 44), (160, 134, 78)), rows=3, n=10, low=1.3); cap(m, (0, 165, 58), (5.6, 6.6, 6), solid((16, 78, 60), (36, 132, 100), (110, 196, 164)), rows=4, n=9, low=1.3)
    with tag(m, 'gearchain'): chain(m, [(-2, 322, 82), (5, 348, 83), (13, 370, 83), (26, 385, 82), (43, 387, 77)], 1.8, solid((120, 92, 38), (188, 150, 72), (214, 180, 104)), w_torso, 6)
    T = [(136, 38, 620, 690), (150, 54, 612, 698), (166, 78, 602, 707), (180, 97, 592, 716), (200, 104, 582, 723), (246, 100, 573, 726), (300, 92, 571, 724), (350, 86, 571, 720), (400, 90, 567, 715), (440, 100, 569, 713), (520, 114, 562, 722), (600, 132, 555, 743), (660, 140, 549, 754), (714, 145, 546, 760), (760, 149, 545, 763), (845, 156, 545, 767)]
    coat(m, T, lambda a: float(lerp(abs(a), [0, 40, 48, 74, 92, 122, 150, 180], [780, 790, 800, 726, 736, 842, 800, 734])), [(136, 30), (165, 36), (190, 41), (246, 37), (300, 34), (350, 37), (400, 45), (440, 59), (520, 90), (600, 112), (700, 126), (845, 138)], 'coat', ink, lambda p: w_torso(p) if p[1] < 430 else w_skirt(p), n=60, k=28)
    z = [(176, 666, 714), (200, 660, 727), (250, 658, 731), (300, 661, 731), (350, 655, 728), (400, 649, 726), (450, 643, 719), (490, 635, 710), (522, 627, 700)]
    sleeves(m, arm_rows(sh, [180, 194, 216, 246, 278, 310, 342, 374, 406, 438, 468, 496, 520], [(180, 90), (246, 96), (300, 95), (324, 97), (350, 102), (376, 108), (402, 114), (454, 122), (506, 129), (522, 131)], z), 'coat', ink, k=17, n=14, drop=0)
    sleeves(m, [(512, 60, 117, 626, 702), (525, 60, 117, 620, 702), (542, 63, 114, 622, 688)], 'cuff', white[:2], k=3, cap0=False, drop=0)
    pair(m, 540, 91, 622, 676, k=1.13, skin=white)
    trunk(m, [(426, 84, 566, 700), (470, 98, 564, 704), (520, 110, 560, 702), (562, 56, 578, 688)], 'hip', k=5)
    trousers(m, leg_rows(sh, [460, 500, 540, 580, 620, 660, 700, 735, 770, 800, 830, 860, 890, 918, 944], z=[(460, 563, 704), (540, 562, 698), (620, 577, 698), (700, 600, 703), (766, 615, 711), (818, 623, 719), (870, 631, 722), (922, 627, 727), (944, 622, 728)], over=[(460, 98, 0), (520, 111, 0), (560, 110, 4), (600, 108, 12), (660, 105, 28), (714, 102, 40), (750, 102, 45)], crotch=525), inside=ink, k=19, n=14)
    footwear(m, sh, 942, 990, 1010, z=(584, 729), ankle=(109, 173, 622, 728), toe=TOE['30_butler'], k=(.98, .95, .89, .82))
    head30(m, sh, -2, -10.5, -3)
