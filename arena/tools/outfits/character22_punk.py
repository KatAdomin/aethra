"""Punk: jaqueta de couro curta e larga, top de renda, saia ameixa de pregas com cinto, laço vermelho, corrente e coração, meia escura e botas de plataforma."""
from .heads import *
AXES = dict(CX=243., CB=1032., ZL=655.5, ZR=1404.5, GROUND=1001, SCALE=.0018, FACE=(136, 10, 214))
SK = lambda a: (a.min(2) > 118) & (a[..., 0] > a[..., 2] + 5)
PLUM = lambda a: (a[..., 0] > a[..., 1] + 26) & (a[..., 2] > a[..., 1] + 8)
RED = lambda a: (a[..., 0] > a[..., 1] + 55) & (a[..., 0] > a[..., 2] + 30)
LILY = lambda a: a.min(2) > 105
FIT = dict(tips=0, clamp=False, notch=0, marks='front', eyes=(94, 124, 36, 26), skin=SK, tone=HAIR22, splay=0, flat=('gearchain', 'gearheart', 'gearneck', 'gearbow', 'pin', 'gearstud', 'gearchoker', 'gearpend', 'gearzip'), still=('gearchain', 'gearheart', 'gearneck', 'gearbow', 'pin', 'gearstud', 'gearchoker', 'gearpend', 'gearzip'),
           layers=((('bodytee', 'bodyskin'), ('bodycoat',)), (('bodyhip', 'legLtight', 'legRtight', 'bodybelly'), ('bodyskirt',)), (('bodyskirt',), ('gearbelt',))),
           rej=dict(hair=lambda a, y, v: ndimage.binary_dilation(RED(a), iterations=3) | (a.max(2) < 62), bodycoat=lambda a, y, v: LILY(a) & SK(a) | PLUM(a) & (y > 330), arm=lambda a, y, v: SK(a) | PLUM(a), bodybelly=lambda a, y, v: ~SK(a), nape=lambda a, y, v: ~SK(a), bodyskirt=lambda a, y, v: RED(a) | SK(a) | (a.min(2) > 95), bodytee=lambda a, y, v: SK(a) & (y < 212), gearbelt=lambda a, y, v: PLUM(a) | RED(a) | SK(a), leg=lambda a, y, v: SK(a) | PLUM(a), collar=lambda a, y, v: SK(a) | (a.max(2) > 120), hand=lambda a, y, v: (a.max(2) < 100), face=lambda a, y, v: (a[..., 2] > a[..., 0] + 3) & (y < 92)),
           far=FAR(2060., [(560, 608), (610, 624), (636, 634), (662, 640), (688, 649), (714, 656), (740, 660), (792, 666), (818, 664), (850, 659), (885, 655)] + TOE['22_punk'] + [(1010, 585)]))

def build(m, sh):
    m.skin = ((206, 174, 178), (240, 218, 218), (250, 234, 232)); ink = ((27, 25, 31), (42, 39, 47)); plum = ((48, 24, 44), (78, 38, 70)); m.dark = ink[0]; steel = solid((78, 78, 88), (128, 128, 140), (172, 172, 184)); tight = ((62, 52, 58), (92, 78, 84)); red = solid((112, 24, 40), (170, 42, 62))
    m.joints = {'hips': (0, 440, -4), 'spine': (0, 370, 0), 'chest': (0, 290, 0), 'neck': (0, 170, -12), 'head': (0, 146, -6), 'upperArmR': (-86, 212, -30), 'lowerArmR': (-114, 370, -46), 'handR': (-142, 512, -38), 'upperLegR': (-44, 480, 0), 'lowerLegR': (-68, 690, -20), 'footR': (-94, 910, -28)}
    neck_(m, [(146, 22, 646, 688), (170, 24, 642, 694), (188, 34, 632, 700), (205, 48, 616, 700), (226, 54, 602, 698)], 'nape')
    trunk(m, [(212, 50, 608, 698), (228, 57, 594, 700), (250, 60, 584, 700), (272, 59, 578, 698), (300, 56, 583, 692), (330, 53, 588, 686), (354, 54, 592, 682)], 'tee', k=10)
    trunk(m, [(346, 53, 592, 682), (364, 56, 591, 684), (386, 63, 592, 692)], 'belly', k=4)
    T = [(160, 42, 646, 700), (174, 62, 636, 705), (190, 82, 624, 710), (215, 86, 606, 716), (248, 82, 586, 712), (285, 78, 580, 706), (318, 75, 583, 700), (346, 73, 588, 696)]
    coat(m, T, lambda a: float(lerp(abs(a), [0, 40, 180], [346, 344, 338])), [(160, 28), (200, 36), (240, 38), (290, 37), (346, 41)], 'coat', ink, n=44, k=16)
    with tag(m, 'collar'):
        C = [([(0, 146, -44), (0, 156, -52), (0, 176, -56)]), ([(24, 147, -40), (32, 158, -46), (46, 180, -50)]), ([(35, 152, -20), (50, 164, -24), (66, 188, -24)]), ([(36, 160, 2), (56, 172, 6), (76, 198, 14)]), ([(36, 176, 20), (56, 192, 32), (72, 216, 40)]), ([(37, 206, 42), (50, 222, 56), (58, 240, 62)])]
        for k in (1, -1): cloth(m, [[(k * x, y, z) for x, y, z in c] for c in C], W_CHEST, P('all'), solid(*ink), lambda p: (p[0], -26, p[2] * .6), 5)
    with tag(m, 'gearzip'):
        for k in (1, -1): rope(m, [(k * 38, 268, 70), (k * 38, 300, 68), (k * 41, 346, 63)], [1.6, 1.6, 2.4], steel, W_CHEST, n=6)
    with tag(m, 'gearchoker'): body(m, [(157, 26.5, 638, 692), (169, 28, 636, 697)], W_NECK, solid((22, 20, 24), (36, 33, 39)), k=2, n=18, tilt=4, cap0=False, cap1=False); torus(m, (0, 166, 21), 4.4, 1.3, W_NECK, steel, n=10, k=5)
    with tag(m, 'gearneck'):
        for k in (1, -1): chain(m, [(k * 31, 168, -4), (k * 28, 180, 18), (k * 14, 192, 34), (0, 197, 40)], 1.5, steel, W_CHEST, 6)
    with tag(m, 'gearpend'): flat(m, [(0, 195, 42), (6, 202, 43), (0, 213, 45), (-6, 202, 43)], 4, W_CHEST, solid((130, 24, 44), (196, 50, 74), (226, 110, 128)), (0, 0, 1))
    z = [(180, 652, 700), (204, 644, 716), (250, 652, 722), (300, 664, 728), (350, 667, 736), (402, 667, 742), (454, 666, 749), (480, 667, 750), (510, 670, 742)]
    sleeves(m, arm_rows(sh, [184, 198, 218, 246, 276, 308, 340, 372, 404, 436, 462, 486, 508], [(184, 72), (218, 82), (276, 78), (340, 68), (376, 76), (402, 84), (440, 98), (462, 112), (486, 118), (510, 122)], z), 'coat', ink, k=17, n=14, drop=0)
    pair(m, 510, 98, 672, 716, k=.96)
    trunk(m, [(384, 60, 596, 696), (430, 74, 590, 706), (480, 84, 588, 712), (512, 84, 588, 708), (540, 45, 600, 696)], 'hip', k=5)
    S = [(374, 62, 593, 694), (392, 70, 588, 704), (420, 80, 580, 720), (450, 90, 573, 736), (480, 100, 566, 748), (504, 108, 560, 755), (519, 111, 557, 757)]
    coat(m, S, lambda a: 517 + 2.5 * math.cos(math.radians(a * 12)), None, 'skirt', plum, w_skirt, n=60, k=14, pleat=5)
    with tag(m, 'gearbelt'): R = body(m, [(390, 73, 585, 708), (394, 76, 582, 712), (422, 83, 577, 724), (426, 81, 579, 722)], W_HIPS, P('all'), k=4, n=28, cap0=False, cap1=False)
    with tag(m, 'gearbow'):
        bow(m, (-56, 392, 66), [(2, 0, 2), (13, -13, 6), (25, -9, 2), (24, 8, 2), (12, 10, 5)], W_HIPS, red, knot=6)
        for a, b, y, z1 in ((-60, -82, 482, 74), (-52, -42, 494, 96)): panel(m, [(a, 398, 70), ((a + b) / 2 - 2, 440, 80), (b, y, z1)], [4, 6.5, 8], 3, W_HIPS, red, (-.4, 0, 1))
    with tag(m, 'gearchain'): chain(m, [(-36, 420, 78), (-18, 434, 84), (12, 450, 86), (44, 464, 80), (74, 468, 60), (96, 458, 28), (100, 440, 0), (92, 424, -24)], 2.7, steel, W_HIPS, 8)
    with tag(m, 'gearheart'): plane(m, (98, 448, 34), [(0, 19), (-9, 9), (-14, -2), (-12, -11), (-6, -13), (0, -8), (6, -13), (12, -11), (14, -2), (9, 9)], 5, W_HIPS, steel, (1, 0, .35)); plane(m, (100.5, 447, 35), [(0, 6), (-4, 0), (0, -5), (4, 0)], 5, W_HIPS, red, (1, 0, .35)); chain(m, [(84, 414, 32), (90, 424, 33), (97, 434, 34)], 2, steel, W_HIPS, 6)
    trousers(m, [(500, 243 - 92, 243 - 6, 586, 710)] + leg_rows(sh, [540, 575, 610, 645, 680, 715, 750, 785, 822], z=[(540, 582, 712), (575, 592, 702), (610, 622, 698), (645, 638, 698), (680, 648, 704), (715, 657, 716), (750, 661, 717), (785, 666, 711), (822, 667, 706)], crotch=510), 'tight', tight, k=18, n=14)
    trousers(m, [(812, 124, 174, 658, 710), (816, 122, 175, 656, 713), (842, 126, 173, 657, 714), (870, 129, 171, 657, 713), (900, 127, 171, 650, 716)], 'boot', ink, k=6, cap0=True)
    footwear(m, sh, 898, 950, 1001, z=(586, 731), ankle=(125, 172, 640, 716), toe=TOE['22_punk'], k=(.98, .96, .92, .86))
    head22(m, sh)
